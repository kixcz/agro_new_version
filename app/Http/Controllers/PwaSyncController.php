<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\Commodity;
use App\Models\DamageType;
use App\Models\Farm;
use App\Models\Farmer;
use App\Models\Task;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Inertia\Response;

class PwaSyncController extends Controller
{
    /**
     * Lightweight API availability check (used by PwaSyncManager to verify real backend reachability).
     */
    public function health(): JsonResponse
    {
        return response()->json([
            'status' => 'ok',
            'server_time' => now()->toIso8601String(),
        ]);
    }

    /**
     * Render the dedicated offline-compatible React Workspace page.
     */
    public function offlineWorkspace(): Response
    {
        return Inertia::render('offline-workspace');
    }

    /**
     * Return role-authorized offline dataset for caching in Dexie IndexedDB.
     */
    public function bootstrap(Request $request): JsonResponse
    {
        $user = $request->user();
        $role = strtolower($user?->role?->name ?? '');

        $isAdmin = in_array($role, ['admin', 'super admin'], true);
        $isTechnician = $role === 'technician';

        // Farmers (role-scoped: admins & technicians get authorized registry; farmers get own profile)
        $farmersQuery = Farmer::query()->orderBy('last_name');
        if (!$isAdmin && !$isTechnician) {
            $farmersQuery->where('user_id', $user->id);
        }
        $farmers = $farmersQuery->limit(500)->get()->map(fn (Farmer $f) => [
            'id' => $f->id,
            'lfid' => $f->lfid ?? '',
            'rsbsa_number' => $f->rsbsa_number,
            'first_name' => $f->first_name ?? '',
            'middle_name' => $f->middle_name,
            'last_name' => $f->last_name ?? '',
            'sex' => $f->sex,
            'barangay' => $f->barangay,
            'municipality_city' => $f->municipality_city,
            'contact_number' => $f->contact_number,
            'registration_status' => $f->registration_status,
            'updated_at' => $f->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ])->values();

        // Farms
        $farmsQuery = Farm::with(['farmer', 'farmParcels'])->orderBy('farm_name');
        if (!$isAdmin && !$isTechnician) {
            $farmerIds = $farmers->pluck('id')->all();
            $farmsQuery->whereIn('farmer_id', $farmerIds);
        }
        $farms = $farmsQuery->limit(500)->get()->map(function (Farm $farm) {
            $parcels = $farm->farmParcels ?? collect();
            return [
                'id' => $farm->id,
                'farmer_id' => $farm->farmer_id,
                'farm_name' => $farm->farm_name ?? '',
                'farmer_name' => trim(($farm->farmer?->first_name ?? '') . ' ' . ($farm->farmer?->last_name ?? '')) ?: 'Unassigned',
                'parcel_count' => $parcels->count(),
                'total_area' => round((float) $parcels->sum('total_farm_area'), 2),
                'barangay' => $parcels->pluck('barangay')->filter()->first() ?? $farm->farmer?->barangay,
                'updated_at' => $farm->updated_at?->toIso8601String() ?? now()->toIso8601String(),
            ];
        })->values();

        // Tasks (technicians see assigned tasks; admins see recent tasks)
        $tasksQuery = Task::with('assignedTo')->orderByDesc('due_date');
        if ($isTechnician) {
            $tasksQuery->where('assigned_to', $user->id);
        } elseif (!$isAdmin) {
            $tasksQuery->whereRaw('1 = 0');
        }
        $tasks = $tasksQuery->limit(200)->get()->map(fn (Task $t) => [
            'id' => $t->id,
            'title' => $t->title,
            'task_type' => $t->task_type,
            'status' => $t->status ?? 'pending',
            'priority' => $t->priority,
            'due_date' => $t->due_date?->format('Y-m-d'),
            'assigned_to_name' => $t->assignedTo?->full_name ?? 'Unassigned',
            'updated_at' => $t->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ])->values();

        // Permitted reference datasets
        $referenceData = [
            'commodities' => Commodity::select('id', 'name')->orderBy('name')->get()->toArray(),
            'damage_types' => DamageType::select('damage_type_id as id', 'name')->orderBy('name')->get()->toArray(),
        ];

        return response()->json([
            'user_id' => $user->id,
            'role' => $role,
            'synced_at' => now()->toIso8601String(),
            'farmers' => $farmers,
            'farms' => $farms,
            'tasks' => $tasks,
            'reference_data' => $referenceData,
        ]);
    }

    /**
     * Idempotent batch synchronization endpoint with server-side validation,
     * duplicate prevention, optimistic version conflict detection, and AuditLog recording.
     */
    public function sync(Request $request): JsonResponse
    {
        $request->validate([
            'transactions' => 'required|array|max:50',
            'transactions.*.transaction_id' => 'required|string|max:100',
            'transactions.*.entity_type' => 'required|in:farmer,farm,task',
            'transactions.*.entity_id' => 'nullable|integer',
            'transactions.*.action' => 'required|in:create,update,delete',
            'transactions.*.payload' => 'required|array',
            'transactions.*.base_version' => 'nullable|string',
            'transactions.*.force_overwrite' => 'nullable|boolean',
        ]);

        $user = $request->user();
        $userName = $user?->full_name ?? trim(($user?->first_name ?? '') . ' ' . ($user?->last_name ?? '')) ?: 'User';
        $role = strtolower($user?->role?->name ?? '');
        $canWrite = in_array($role, ['admin', 'super admin', 'technician'], true);

        $results = [];

        foreach ($request->input('transactions', []) as $tx) {
            $txId = $tx['transaction_id'];
            $cacheKey = "pwa_tx_processed:{$user->id}:{$txId}";

            // Idempotency guard: if already processed, return synced without duplicating
            if (Cache::has($cacheKey)) {
                $results[] = [
                    'transaction_id' => $txId,
                    'status' => 'synced',
                    'message' => 'Already synchronized (idempotent duplicate skipped).',
                ];
                continue;
            }

            if (!$canWrite) {
                $results[] = [
                    'transaction_id' => $txId,
                    'status' => 'failed',
                    'message' => 'Your role does not have permission to synchronize offline edits.',
                ];
                continue;
            }

            try {
                $outcome = match ($tx['entity_type']) {
                    'farm' => $this->processFarmTransaction($request, $userName, $tx),
                    'farmer' => $this->processFarmerTransaction($request, $userName, $tx),
                    'task' => $this->processTaskTransaction($request, $userName, $tx),
                    default => ['status' => 'failed', 'message' => 'Unsupported entity type.'],
                };

                if ($outcome['status'] === 'synced') {
                    Cache::put($cacheKey, true, now()->addDays(7));
                }

                $results[] = array_merge(['transaction_id' => $txId], $outcome);
            } catch (\Throwable $e) {
                $results[] = [
                    'transaction_id' => $txId,
                    'status' => 'failed',
                    'message' => $e->getMessage(),
                ];
            }
        }

        return response()->json([
            'synced_at' => now()->toIso8601String(),
            'results' => $results,
        ]);
    }

    protected function processFarmTransaction(Request $request, string $userName, array $tx): array
    {
        if ($tx['action'] !== 'update' || empty($tx['entity_id'])) {
            return ['status' => 'failed', 'message' => 'Only farm updates are supported offline.'];
        }

        $farm = Farm::find($tx['entity_id']);
        if (!$farm) {
            return ['status' => 'failed', 'message' => "Farm #{$tx['entity_id']} no longer exists."];
        }

        $serverVersion = $farm->updated_at?->toIso8601String();
        $baseVersion = $tx['base_version'] ?? null;
        $force = !empty($tx['force_overwrite']);

        if (!$force && $baseVersion && $serverVersion && $serverVersion !== $baseVersion) {
            return [
                'status' => 'conflict',
                'message' => "Farm \"{$farm->farm_name}\" was modified on the server after your offline edit.",
                'server_snapshot' => [
                    'farm_name' => $farm->farm_name,
                    'updated_at' => $serverVersion,
                ],
            ];
        }

        $newName = trim((string) ($tx['payload']['farm_name'] ?? ''));
        if ($newName === '') {
            return ['status' => 'failed', 'message' => 'Farm name cannot be empty.'];
        }

        $oldName = $farm->farm_name;
        $farm->update(['farm_name' => $newName]);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'user_type' => $request->user()->role?->name ?? 'admin',
            'event' => 'updated',
            'module' => 'farms',
            'model_type' => Farm::class,
            'model_id' => $farm->id,
            'old_values' => ['farm_name' => $oldName],
            'new_values' => ['farm_name' => $newName],
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'description' => "{$userName} synced offline farm edit #{$farm->id} (farm_name)",
        ]);

        return ['status' => 'synced', 'message' => "Farm \"{$newName}\" synchronized."];
    }

    protected function processFarmerTransaction(Request $request, string $userName, array $tx): array
    {
        if ($tx['action'] !== 'update' || empty($tx['entity_id'])) {
            return ['status' => 'failed', 'message' => 'Only farmer contact/address updates are supported offline.'];
        }

        $farmer = Farmer::find($tx['entity_id']);
        if (!$farmer) {
            return ['status' => 'failed', 'message' => "Farmer #{$tx['entity_id']} no longer exists."];
        }

        $serverVersion = $farmer->updated_at?->toIso8601String();
        $baseVersion = $tx['base_version'] ?? null;
        $force = !empty($tx['force_overwrite']);

        if (!$force && $baseVersion && $serverVersion && $serverVersion !== $baseVersion) {
            return [
                'status' => 'conflict',
                'message' => "Farmer {$farmer->first_name} {$farmer->last_name} was modified on the server.",
                'server_snapshot' => [
                    'contact_number' => $farmer->contact_number,
                    'barangay' => $farmer->barangay,
                    'updated_at' => $serverVersion,
                ],
            ];
        }

        $allowed = array_intersect_key($tx['payload'], array_flip(['contact_number', 'barangay', 'municipality_city']));
        if (empty($allowed)) {
            return ['status' => 'failed', 'message' => 'No valid farmer fields provided.'];
        }

        $oldValues = [];
        foreach (array_keys($allowed) as $k) {
            $oldValues[$k] = $farmer->{$k};
        }

        $farmer->update($allowed);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'user_type' => $request->user()->role?->name ?? 'admin',
            'event' => 'updated',
            'module' => 'farmers',
            'model_type' => Farmer::class,
            'model_id' => $farmer->id,
            'old_values' => $oldValues,
            'new_values' => $allowed,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'description' => "{$userName} synced offline farmer update for {$farmer->first_name} {$farmer->last_name}",
        ]);

        return ['status' => 'synced', 'message' => "Farmer {$farmer->first_name} {$farmer->last_name} synchronized."];
    }

    protected function processTaskTransaction(Request $request, string $userName, array $tx): array
    {
        if ($tx['action'] !== 'update' || empty($tx['entity_id'])) {
            return ['status' => 'failed', 'message' => 'Only task status updates are supported offline.'];
        }

        $task = Task::find($tx['entity_id']);
        if (!$task) {
            return ['status' => 'failed', 'message' => "Task #{$tx['entity_id']} no longer exists."];
        }

        // Prevent silently overwriting already verified/approved tasks
        $force = !empty($tx['force_overwrite']);
        if (!$force && $task->status === 'verified') {
            return [
                'status' => 'conflict',
                'message' => "Task \"{$task->title}\" is already verified on the server.",
                'server_snapshot' => [
                    'status' => $task->status,
                    'updated_at' => $task->updated_at?->toIso8601String(),
                ],
            ];
        }

        $newStatus = (string) ($tx['payload']['status'] ?? '');
        if (!in_array($newStatus, ['pending', 'assigned', 'in_progress', 'submitted'], true)) {
            return ['status' => 'failed', 'message' => 'Invalid task status value.'];
        }

        $oldStatus = $task->status;
        $task->update(['status' => $newStatus]);

        AuditLog::create([
            'user_id' => $request->user()->id,
            'user_type' => $request->user()->role?->name ?? 'admin',
            'event' => 'updated',
            'module' => 'tasks',
            'model_type' => Task::class,
            'model_id' => $task->id,
            'old_values' => ['status' => $oldStatus],
            'new_values' => ['status' => $newStatus],
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'description' => "{$userName} synced offline task status update for \"{$task->title}\"",
        ]);

        return ['status' => 'synced', 'message' => "Task \"{$task->title}\" updated to {$newStatus}."];
    }
}
