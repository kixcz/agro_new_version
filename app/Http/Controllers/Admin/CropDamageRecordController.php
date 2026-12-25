<?php

namespace App\Http\Controllers\Admin;

use App\Events\CropDamageRecordCreated;
use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\CropDamageRecord;
use App\Models\CropDamageRecordItem;
use App\Models\DamageType;
use App\Models\Farm;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class CropDamageRecordController extends Controller
{
    /**
     * Display crop damage records (folders) page.
     */
    public function index(): Response
    {
        $cropDamageRecords = CropDamageRecord::with('damageType.damageCategory')
            ->withCount('items')
            ->orderBy('recorded_date', 'desc')
            ->get();

        $folderIds = $cropDamageRecords->pluck('crop_damage_record_id')->all();

        $logsByFolder = AuditLog::with('user:id,first_name,last_name,email,avatar')
            ->where('module', 'crop-damage-records')
            ->where('model_type', CropDamageRecord::class)
            ->whereIn('model_id', $folderIds)
            ->whereNotNull('user_id')
            ->latest()
            ->get()
            ->groupBy('model_id');

        $cropDamageRecords->each(function (CropDamageRecord $record) use ($logsByFolder) {
            $logs = $logsByFolder->get($record->crop_damage_record_id, collect());

            $editors = $logs
                ->filter(fn (AuditLog $log) => $log->user !== null)
                ->unique('user_id')
                ->map(function (AuditLog $log) {
                    $user = $log->user;
                    $first = trim((string) ($user->first_name ?? ''));
                    $last = trim((string) ($user->last_name ?? ''));
                    $name = trim("{$first} {$last}") ?: ($user->email ?? 'User');
                    $initials = strtoupper(
                        ($first !== '' ? substr($first, 0, 1) : '') .
                        ($last !== '' ? substr($last, 0, 1) : '')
                    ) ?: strtoupper(substr($name, 0, 2));

                    $avatar = $user->avatar;
                    if ($avatar && !str_starts_with($avatar, 'http') && !str_starts_with($avatar, '/')) {
                        $avatar = '/storage/' . ltrim($avatar, '/');
                    }

                    return [
                        'id' => $user->id,
                        'name' => $name,
                        'initials' => $initials,
                        'avatar' => $avatar,
                        'last_edited_at' => $log->created_at?->format('M d, Y h:i A'),
                    ];
                })
                ->values()
                ->all();

            $record->setAttribute('editors', $editors);
            $record->setAttribute('edit_logs_count', $logs->count());
        });

        $damageTypes = DamageType::with('damageCategory:damage_category_id,damage_category_name')
            ->select('damage_type_id', 'damage_type_name', 'damage_category_id')
            ->orderBy('damage_type_name')
            ->get();

        return Inertia::render('admin/crop-damage-records', [
            'cropDamageRecords' => $cropDamageRecords,
            'damageTypes' => $damageTypes,
        ]);
    }

    /**
     * Show items inside a specific crop damage record (folder).
     */
    public function show(CropDamageRecord $cropDamageRecord): Response
    {
        $cropDamageRecord->load([
            'damageType.damageCategory',
            'items.farm.farmer',
            'items.damageType.damageCategory',
            'items.loggedByUser:id,first_name,last_name,email',
        ]);

        $farms = Farm::with([
                'farmer:id,lfid,rsbsa_number',
                'farmParcels:id,farm_id,fpid,barangay,city_municipality,parcel_size,total_farm_area,farm_type,commodity_id,variety_id',
                'farmParcels.commodity:id,name',
                'farmParcels.variety:id,name',
            ])
            ->select('id', 'fid', 'farm_name', 'farmer_id')
            ->orderBy('fid')
            ->get();

        $damageTypes = DamageType::with('damageCategory:damage_category_id,damage_category_name')
            ->select('damage_type_id', 'damage_type_name', 'damage_category_id')
            ->orderBy('damage_type_name')
            ->get();

        return Inertia::render('admin/crop-damage-record-detail', [
            'cropDamageRecord' => $cropDamageRecord,
            'cropDamageRecordItems' => $cropDamageRecord->items,
            'farms' => $farms,
            'damageTypes' => $damageTypes,
        ]);
    }

    /**
     * Store a new crop damage record (folder).
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'damage_type_id' => 'required|exists:damage_types,damage_type_id',
            'recorded_date' => 'required|date',
            'notes' => 'nullable|string|max:1000',
        ]);

        $cropDamageRecord = CropDamageRecord::create($validated);

        $this->logFolderAudit(
            $request,
            $cropDamageRecord->crop_damage_record_id,
            'created',
            [],
            [
                'name' => $cropDamageRecord->name,
                'recorded_date' => $cropDamageRecord->recorded_date?->format('Y-m-d') ?? $validated['recorded_date'],
                'notes' => $cropDamageRecord->notes ?? '',
            ],
            "created crop damage folder \"{$cropDamageRecord->name}\""
        );

        // Broadcast real-time event
        event(new CropDamageRecordCreated($cropDamageRecord));

        return redirect()->back()->with('success', 'Crop damage record folder created successfully.');
    }

    /**
     * Update crop damage record (folder).
     */
    public function update(Request $request, CropDamageRecord $cropDamageRecord)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'damage_type_id' => 'nullable|exists:damage_types,damage_type_id',
            'recorded_date' => 'required|date',
            'notes' => 'nullable|string|max:1000',
        ]);

        $oldValues = [];
        $newValues = [];
        foreach (['name', 'damage_type_id', 'recorded_date', 'notes'] as $field) {
            $prev = $field === 'recorded_date' && $cropDamageRecord->recorded_date
                ? $cropDamageRecord->recorded_date->format('Y-m-d')
                : ($cropDamageRecord->{$field} ?? '');
            $next = $validated[$field] ?? '';
            if ((string) $prev !== (string) $next) {
                $oldValues[$field] = $prev;
                $newValues[$field] = $next;
            }
        }

        $cropDamageRecord->update($validated);

        if (!empty($newValues)) {
            $fields = implode(', ', array_keys($newValues));
            $this->logFolderAudit(
                $request,
                $cropDamageRecord->crop_damage_record_id,
                'updated',
                $oldValues,
                $newValues,
                "updated folder details ({$fields})"
            );
        }

        return redirect()->back()->with('success', 'Crop damage record folder updated successfully.');
    }

    protected function logFolderAudit(Request $request, int $folderId, string $event, array $oldValues, array $newValues, string $actionText): void
    {
        $user = $request->user();
        $userName = trim(($user?->first_name ?? '') . ' ' . ($user?->last_name ?? '')) ?: ($user?->email ?? 'Admin');

        AuditLog::create([
            'user_id' => $user?->id,
            'user_type' => $user?->role?->name ?? 'admin',
            'event' => $event,
            'module' => 'crop-damage-records',
            'model_type' => CropDamageRecord::class,
            'model_id' => $folderId,
            'old_values' => !empty($oldValues) ? $oldValues : null,
            'new_values' => !empty($newValues) ? $newValues : null,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'description' => "{$userName} {$actionText}",
        ]);
    }

    /**
     * Move crop damage record (folder) and all its items to the 30-day Recycle Bin.
     */
    public function destroy(Request $request, CropDamageRecord $cropDamageRecord)
    {
        $trash = app(\App\Services\TrashService::class);
        $userId = $request->user()?->id;

        $batchId = $trash->moveToTrash($cropDamageRecord, $userId, null, [
            'original_name' => $cropDamageRecord->name ?: "Damage Record #{$cropDamageRecord->crop_damage_record_id}",
            'original_path' => 'Damage Logs / Crop Damage Records',
            'item_type' => 'folder',
        ]);

        foreach ($cropDamageRecord->items as $item) {
            $trash->moveToTrash($item, $userId, $batchId, [
                'original_name' => trim("{$item->commodity_name} ({$item->variety_name})"),
                'original_path' => "Damage Logs / {$cropDamageRecord->name}",
                'item_type' => 'record',
            ]);
        }

        return redirect()->back()->with('success', 'Crop damage record folder moved to Recycle Bin (recoverable for 30 days).');
    }
}
