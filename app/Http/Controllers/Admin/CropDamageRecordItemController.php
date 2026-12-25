<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\CropDamageRecord;
use App\Models\CropDamageRecordItem;
use App\Models\DamageType;
use App\Models\Farm;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\View\View;
use Inertia\Inertia;
use Inertia\Response;

class CropDamageRecordItemController extends Controller
{
    /**
     * Store a new crop damage record item.
     */
    public function store(Request $request, CropDamageRecord $cropDamageRecord)
    {
        $validated = $request->validate([
            'photo' => 'nullable|image|mimes:jpeg,png,jpg,gif,webp|max:5120',
            'photos' => 'nullable|array',
            'photos.*' => 'image|mimes:jpeg,png,jpg,gif,webp|max:5120',
            'farm_id' => 'required|exists:farms,id',
            'commodity_name' => 'required|string|max:255',
            'variety_name' => 'required|string|max:255',
            'damage_type_id' => 'nullable|exists:damage_types,damage_type_id',
            'damage_severity' => 'required|in:low,medium,high',
            'status' => 'nullable|in:pending,verified,closed',
            'notes' => 'nullable|string|max:1000',
        ]);

        $damageTypeId = $validated['damage_type_id'] ?? $cropDamageRecord->damage_type_id;
        if (!$damageTypeId) {
            return redirect()->back()->withErrors([
                'damage_type_id' => 'This folder does not have a crop damage type assigned yet. Please edit the folder to select a damage type first.',
            ]);
        }

        $storedPhotos = [];
        if ($request->hasFile('photos')) {
            foreach ($request->file('photos') as $file) {
                $storedPhotos[] = $file->store('crop-damage-item-photos', 'public');
            }
        }
        if ($request->hasFile('photo')) {
            $storedPhotos[] = $request->file('photo')->store('crop-damage-item-photos', 'public');
        }

        $storedPhotos = array_values(array_unique($storedPhotos));
        if (!empty($storedPhotos)) {
            $validated['photos'] = $storedPhotos;
            $validated['photo_path'] = $storedPhotos[0];
        }
        unset($validated['photo']);

        $validated['crop_damage_record_id'] = $cropDamageRecord->crop_damage_record_id;
        $validated['damage_type_id'] = $damageTypeId;
        $validated['status'] = 'verified';
        $validated['logged_by'] = $request->user()?->id;

        $item = CropDamageRecordItem::create($validated);

        $this->logFolderAudit($request, $cropDamageRecord->crop_damage_record_id, 'created', [], [
            'commodity_name' => $item->commodity_name,
            'variety_name' => $item->variety_name,
            'damage_severity' => $item->damage_severity,
            'status' => $item->status,
        ], "added damage entry ({$item->commodity_name} - {$item->damage_severity}) to {$cropDamageRecord->name}");

        return redirect()->back()->with('success', 'Crop damage record item created successfully.');
    }

    /**
     * Update crop damage record item.
     */
    public function update(Request $request, CropDamageRecordItem $cropDamageRecordItem)
    {
        $validated = $request->validate([
            'photo' => 'nullable|image|mimes:jpeg,png,jpg,gif,webp|max:5120',
            'photos' => 'nullable|array',
            'photos.*' => 'image|mimes:jpeg,png,jpg,gif,webp|max:5120',
            'remove_photos' => 'nullable|array',
            'remove_photos.*' => 'string',
            'farm_id' => 'required|exists:farms,id',
            'commodity_name' => 'required|string|max:255',
            'variety_name' => 'required|string|max:255',
            'damage_type_id' => 'required|exists:damage_types,damage_type_id',
            'damage_severity' => 'required|in:low,medium,high',
            'status' => 'required|in:pending,verified,closed',
            'notes' => 'nullable|string|max:1000',
        ]);

        $existingPhotos = $cropDamageRecordItem->allPhotoPaths();
        $toRemove = $validated['remove_photos'] ?? [];
        if (!empty($toRemove)) {
            foreach ($toRemove as $rmPath) {
                if (in_array($rmPath, $existingPhotos, true) && Storage::disk('public')->exists($rmPath)) {
                    Storage::disk('public')->delete($rmPath);
                }
            }
            $existingPhotos = array_values(array_filter($existingPhotos, fn ($p) => !in_array($p, $toRemove, true)));
        }

        if ($request->hasFile('photos')) {
            foreach ($request->file('photos') as $file) {
                $existingPhotos[] = $file->store('crop-damage-item-photos', 'public');
            }
        }
        if ($request->hasFile('photo')) {
            $existingPhotos[] = $request->file('photo')->store('crop-damage-item-photos', 'public');
        }

        $existingPhotos = array_values(array_unique($existingPhotos));
        $validated['photos'] = !empty($existingPhotos) ? $existingPhotos : null;
        $validated['photo_path'] = $existingPhotos[0] ?? null;
        unset($validated['photo'], $validated['remove_photos']);

        $oldValues = [];
        $newValues = [];
        foreach (['farm_id', 'commodity_name', 'variety_name', 'damage_type_id', 'damage_severity', 'status', 'notes'] as $field) {
            $prev = $cropDamageRecordItem->{$field};
            $next = $validated[$field] ?? null;
            if ((string) ($prev ?? '') !== (string) ($next ?? '')) {
                $oldValues[$field] = $prev ?? '';
                $newValues[$field] = $next ?? '';
            }
        }

        $cropDamageRecordItem->update($validated);

        if (!empty($newValues)) {
            $fields = implode(', ', array_keys($newValues));
            $this->logFolderAudit(
                $request,
                $cropDamageRecordItem->crop_damage_record_id,
                'updated',
                $oldValues,
                $newValues,
                "updated damage entry #{$cropDamageRecordItem->crop_damage_record_item_id} ({$fields})"
            );
        }

        return redirect()->back()->with('success', 'Crop damage record item updated successfully.');
    }

    /**
     * Delete crop damage record item.
     */
    public function destroy(Request $request, CropDamageRecordItem $cropDamageRecordItem)
    {
        $folderId = $cropDamageRecordItem->crop_damage_record_id;
        $snapshot = [
            'commodity_name' => $cropDamageRecordItem->commodity_name,
            'variety_name' => $cropDamageRecordItem->variety_name,
            'damage_severity' => $cropDamageRecordItem->damage_severity,
            'status' => $cropDamageRecordItem->status,
        ];

        $folderName = $cropDamageRecordItem->cropDamageRecord?->name ?? "Folder #{$folderId}";

        app(\App\Services\TrashService::class)->moveToTrash(
            $cropDamageRecordItem,
            $request->user()?->id,
            null,
            [
                'original_name' => trim("{$cropDamageRecordItem->commodity_name} — {$cropDamageRecordItem->variety_name}"),
                'original_path' => "Crop Damage / {$folderName}",
                'item_type' => 'record',
            ]
        );

        $this->logFolderAudit(
            $request,
            $folderId,
            'deleted',
            $snapshot,
            [],
            "removed damage entry ({$snapshot['commodity_name']} - {$snapshot['damage_severity']})"
        );

        return redirect()->back()->with('success', 'Crop damage record item deleted successfully.');
    }

    /**
     * Return audit & download history for a specific crop damage folder.
     */
    public function auditLogs(CropDamageRecord $cropDamageRecord): JsonResponse
    {
        return response()->json([
            'audit_logs' => $this->fetchFolderAuditLogs($cropDamageRecord->crop_damage_record_id),
        ]);
    }

    /**
     * Return formatted damage rows for the live Report Configurator preview.
     */
    public function reportPreview(CropDamageRecord $cropDamageRecord): JsonResponse
    {
        $rows = $this->buildReportRows($cropDamageRecord);

        return response()->json([
            'folder' => [
                'id' => $cropDamageRecord->crop_damage_record_id,
                'name' => $cropDamageRecord->name,
                'recorded_date' => $cropDamageRecord->recorded_date ? $cropDamageRecord->recorded_date->format('F d, Y') : '—',
                'notes' => $cropDamageRecord->notes,
            ],
            'rows' => $rows,
            'summary' => [
                'total_cases' => count($rows),
                'high_severity' => collect($rows)->where('damage_severity', 'High')->count(),
                'verified_count' => collect($rows)->where('status', 'Verified')->count(),
                'pending_count' => collect($rows)->where('status', 'Pending')->count(),
            ],
        ]);
    }

    /**
     * Render the formal printable/PDF Crop Damage Report with configurable heading,
     * columns, layout orientation, and signatories, and record the download in AuditLog.
     */
    public function printReport(Request $request, CropDamageRecord $cropDamageRecord)
    {
        $rows = $this->buildReportRows($cropDamageRecord);

        $defaultColumns = ['farm_name', 'farmer_name', 'barangay', 'commodity_name', 'variety_name', 'damage_type', 'damage_severity', 'status'];
        $columnsParam = $request->get('columns');
        $selectedColumns = is_string($columnsParam) && trim($columnsParam) !== ''
            ? array_values(array_filter(explode(',', $columnsParam)))
            : $defaultColumns;

        $config = [
            'agency' => $request->get('agency', 'Office of the City Agriculturist'),
            'title' => $request->get('title', $cropDamageRecord->name . ' — Crop Damage Assessment Report'),
            'subtitle' => $request->get('subtitle', 'Official Agricultural Crop Damage & Loss Validation Summary'),
            'orientation' => $request->get('orientation', 'landscape') === 'portrait' ? 'portrait' : 'landscape',
            'prepared_by' => $request->get('prepared_by', trim(($request->user()?->first_name ?? '') . ' ' . ($request->user()?->last_name ?? '')) ?: 'System Administrator'),
            'prepared_by_title' => $request->get('prepared_by_title', 'Damage Assessment Officer'),
            'reviewed_by' => $request->get('reviewed_by', 'Agricultural Technologist / Coordinator'),
            'reviewed_by_title' => $request->get('reviewed_by_title', 'Reviewed / Validated By'),
            'approved_by' => $request->get('approved_by', 'City / Municipal Agriculturist'),
            'approved_by_title' => $request->get('approved_by_title', 'Approved / Noted By'),
            'columns' => $selectedColumns,
            'generated_at' => now()->format('F d, Y h:i A'),
        ];

        $this->logFolderAudit(
            $request,
            $cropDamageRecord->crop_damage_record_id,
            'downloaded',
            [],
            [
                'report_title' => $config['title'],
                'orientation' => $config['orientation'],
                'columns' => implode(', ', $selectedColumns),
                'total_cases' => count($rows),
            ],
            "downloaded formal crop damage report \"{$config['title']}\" ({$config['orientation']})"
        );

        $pdf = \Barryvdh\DomPDF\Facade\Pdf::loadView('pdf.crop-damage-report', [
            'folder' => $cropDamageRecord,
            'rows' => $rows,
            'config' => $config,
            'isPdf' => true,
            'summary' => [
                'total_cases' => count($rows),
                'high_severity' => collect($rows)->where('damage_severity', 'High')->count(),
                'verified_count' => collect($rows)->where('status', 'Verified')->count(),
                'pending_count' => collect($rows)->where('status', 'Pending')->count(),
            ],
        ])->setPaper('letter', $config['orientation'])->setOption('isRemoteEnabled', true);

        return $pdf->download('crop-damage-report-' . $cropDamageRecord->crop_damage_record_id . '-' . now()->format('Ymd-His') . '.pdf');
    }

    protected function buildReportRows(CropDamageRecord $cropDamageRecord): array
    {
        $items = CropDamageRecordItem::with(['farm.farmer', 'damageType.damageCategory'])
            ->where('crop_damage_record_id', $cropDamageRecord->crop_damage_record_id)
            ->orderByDesc('created_at')
            ->get();

        return $items->map(function (CropDamageRecordItem $item) {
            $farmer = $item->farm?->farmer;
            $farmerName = $farmer
                ? trim(($farmer->first_name ?? '') . ' ' . ($farmer->last_name ?? ''))
                : '—';

            return [
                'id' => $item->crop_damage_record_item_id,
                'farm_name' => $item->farm?->farm_name ?? '—',
                'farmer_name' => $farmerName ?: '—',
                'rsbsa_number' => $farmer?->rsbsa_number ?? '—',
                'barangay' => $farmer?->barangay ?? '—',
                'commodity_name' => $item->commodity_name ?? '—',
                'variety_name' => $item->variety_name ?? '—',
                'damage_category' => $item->damageType?->damageCategory?->name ?? '—',
                'damage_type' => $item->damageType?->name ?? '—',
                'damage_severity' => ucfirst($item->damage_severity ?? 'low'),
                'status' => ucfirst($item->status ?? 'pending'),
                'notes' => $item->notes ?: '—',
                'created_at' => $item->created_at?->format('M d, Y') ?? '—',
            ];
        })->values()->toArray();
    }

    protected function logFolderAudit(Request $request, int $folderId, string $event, array $oldValues, array $newValues, string $actionText): void
    {
        $user = $request->user();
        $userName = $user?->full_name ?? trim(($user?->first_name ?? '') . ' ' . ($user?->last_name ?? '')) ?: 'Admin';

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

    protected function fetchFolderAuditLogs(int $folderId): array
    {
        return AuditLog::with('user')
            ->where('module', 'crop-damage-records')
            ->where('model_type', CropDamageRecord::class)
            ->where('model_id', $folderId)
            ->latest()
            ->limit(60)
            ->get()
            ->map(function (AuditLog $log) {
                $userName = $log->user
                    ? trim(($log->user->first_name ?? '') . ' ' . ($log->user->last_name ?? '')) ?: $log->user->email
                    : 'System';

                return [
                    'id' => $log->id,
                    'event' => $log->event,
                    'user_name' => $userName,
                    'user_role' => $log->user_type ?? 'admin',
                    'description' => $log->description,
                    'old_values' => $log->old_values ?? [],
                    'new_values' => $log->new_values ?? [],
                    'created_at' => $log->created_at?->format('M d, Y h:i A'),
                ];
            })
            ->values()
            ->toArray();
    }
}
