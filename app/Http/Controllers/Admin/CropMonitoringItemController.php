<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\CropMonitoringFolder;
use App\Models\CropMonitoringItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;

class CropMonitoringItemController extends Controller
{
    public function store(Request $request, CropMonitoringFolder $folder)
    {
        $validated = $request->validate([
            'item_name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'latitude' => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            'temperature' => 'nullable|numeric|between:-50,60',
            'weather_condition' => 'nullable|string|max:100',
            'humidity' => 'nullable|integer|between:0,100',
            'wind_speed' => 'nullable|numeric|min:0',
            'weather_notes' => 'nullable|string',
            'media_path' => 'nullable|string',
            'observation_date' => 'required|date',
        ]);

        if (!auth()->check()) {
            return back()->withErrors(['error' => 'User not authenticated']);
        }

        $validated['folder_id'] = $folder->crop_monitoring_folder_id;
        $validated['updated_by'] = auth()->id();

        // Handle file upload if present
        if ($request->hasFile('media')) {
            $path = $request->file('media')->store('monitoring/media', 'public');
            $validated['media_path'] = $path;
        }

        $item = CropMonitoringItem::create($validated);

        // Track folder updater
        \App\Models\CropMonitoringUpdater::create([
            'folder_id' => $folder->crop_monitoring_folder_id,
            'user_id' => auth()->id(),
            'updated_at' => now(),
        ]);

        $this->logFolderAudit($request, $folder->crop_monitoring_folder_id, 'created', [], [
            'item_name' => $item->item_name,
            'observation_date' => $item->observation_date?->format('Y-m-d'),
            'weather_condition' => $item->weather_condition ?? '',
        ], "added monitoring entry \"{$item->item_name}\" to {$folder->folder_name}");

        return redirect()->route('admin.monitoring-folders.show', $folder)
            ->with('success', 'Timeline entry added successfully');
    }

    public function update(Request $request, CropMonitoringItem $item)
    {
        $validated = $request->validate([
            'item_name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'latitude' => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            'temperature' => 'nullable|numeric|between:-50,60',
            'weather_condition' => 'nullable|string|max:100',
            'humidity' => 'nullable|integer|between:0,100',
            'wind_speed' => 'nullable|numeric|min:0',
            'weather_notes' => 'nullable|string',
            'observation_date' => 'required|date',
        ]);

        if ($request->hasFile('media')) {
            $path = $request->file('media')->store('monitoring/media', 'public');
            $validated['media_path'] = $path;
        }

        $oldValues = [];
        $newValues = [];
        foreach (['item_name', 'description', 'observation_date', 'weather_condition', 'temperature', 'humidity', 'wind_speed', 'weather_notes'] as $field) {
            $prev = $field === 'observation_date' ? $item->observation_date?->format('Y-m-d') : $item->{$field};
            $next = $validated[$field] ?? null;
            if ((string) ($prev ?? '') !== (string) ($next ?? '')) {
                $oldValues[$field] = $prev ?? '';
                $newValues[$field] = $next ?? '';
            }
        }

        $item->update($validated);

        if (auth()->check()) {
            \App\Models\CropMonitoringUpdater::create([
                'folder_id' => $item->folder_id,
                'user_id' => auth()->id(),
                'updated_at' => now(),
            ]);
        }

        if (!empty($newValues)) {
            $fields = implode(', ', array_keys($newValues));
            $this->logFolderAudit(
                $request,
                $item->folder_id,
                'updated',
                $oldValues,
                $newValues,
                "updated monitoring entry \"{$item->item_name}\" ({$fields})"
            );
        }

        return redirect()->route('admin.monitoring-folders.show', $item->folder_id)
            ->with('success', 'Timeline entry updated successfully');
    }

    public function destroy(Request $request, CropMonitoringItem $item)
    {
        $folderId = $item->folder_id;
        $snapshot = [
            'item_name' => $item->item_name,
            'observation_date' => $item->observation_date?->format('Y-m-d'),
            'weather_condition' => $item->weather_condition ?? '',
        ];
        $folderName = $item->folder?->folder_name ?? "Folder #{$folderId}";

        app(\App\Services\TrashService::class)->moveToTrash(
            $item,
            $request->user()?->id,
            null,
            [
                'original_name' => $item->item_name ?: "Monitoring Entry #{$item->crop_monitoring_item_id}",
                'original_path' => "Crop Monitoring / {$folderName}",
                'item_type' => 'record',
            ]
        );

        $this->logFolderAudit(
            $request,
            $folderId,
            'deleted',
            $snapshot,
            [],
            "removed monitoring entry \"{$snapshot['item_name']}\""
        );

        return redirect()->route('admin.monitoring-folders.show', $folderId)
            ->with('success', 'Timeline entry deleted successfully');
    }

    /**
     * Return audit & download history for a specific crop monitoring folder.
     */
    public function auditLogs(CropMonitoringFolder $cropMonitoringFolder): JsonResponse
    {
        return response()->json([
            'audit_logs' => $this->fetchFolderAuditLogs($cropMonitoringFolder->crop_monitoring_folder_id),
        ]);
    }

    /**
     * Return formatted timeline entries for the live Report Configurator preview.
     */
    public function reportPreview(CropMonitoringFolder $cropMonitoringFolder): JsonResponse
    {
        $cropMonitoringFolder->loadMissing(['category', 'commodity', 'variety']);
        $rows = $this->buildReportRows($cropMonitoringFolder);

        return response()->json([
            'folder' => [
                'id' => $cropMonitoringFolder->crop_monitoring_folder_id,
                'name' => $cropMonitoringFolder->folder_name,
                'category' => $cropMonitoringFolder->category?->category_name ?? 'General',
                'commodity' => $cropMonitoringFolder->commodity?->name ?? '—',
                'variety' => $cropMonitoringFolder->variety?->name ?? '—',
            ],
            'rows' => $rows,
            'summary' => [
                'total_entries' => count($rows),
                'avg_temp' => collect($rows)->filter(fn ($r) => $r['temp_raw'] !== null)->avg('temp_raw'),
                'avg_humidity' => collect($rows)->filter(fn ($r) => $r['humidity_raw'] !== null)->avg('humidity_raw'),
                'latest_date' => $rows[0]['observation_date'] ?? '—',
            ],
        ]);
    }

    /**
     * Render the formal printable/PDF Crop Monitoring Report with configurable heading,
     * columns, layout orientation, and signatories, and log the download in AuditLog.
     */
    public function printReport(Request $request, CropMonitoringFolder $cropMonitoringFolder)
    {
        $cropMonitoringFolder->loadMissing(['category', 'commodity', 'variety']);
        $rows = $this->buildReportRows($cropMonitoringFolder);

        $defaultColumns = ['observation_date', 'item_name', 'description', 'weather_condition', 'temperature', 'humidity', 'updated_by'];
        $columnsParam = $request->get('columns');
        $selectedColumns = is_string($columnsParam) && trim($columnsParam) !== ''
            ? array_values(array_filter(explode(',', $columnsParam)))
            : $defaultColumns;

        $config = [
            'agency' => $request->get('agency', 'Office of the City Agriculturist'),
            'title' => $request->get('title', $cropMonitoringFolder->folder_name . ' — Crop Monitoring Report'),
            'subtitle' => $request->get('subtitle', 'Official Field Crop Observation & Agro-Climatic Timeline Report'),
            'orientation' => $request->get('orientation', 'landscape') === 'portrait' ? 'portrait' : 'landscape',
            'prepared_by' => $request->get('prepared_by', trim(($request->user()?->first_name ?? '') . ' ' . ($request->user()?->last_name ?? '')) ?: 'System Administrator'),
            'prepared_by_title' => $request->get('prepared_by_title', 'Field Monitoring Officer'),
            'reviewed_by' => $request->get('reviewed_by', 'Senior Agricultural Technologist'),
            'reviewed_by_title' => $request->get('reviewed_by_title', 'Reviewed / Verified By'),
            'approved_by' => $request->get('approved_by', 'City / Municipal Agriculturist'),
            'approved_by_title' => $request->get('approved_by_title', 'Approved / Noted By'),
            'columns' => $selectedColumns,
            'generated_at' => now()->format('F d, Y h:i A'),
        ];

        $this->logFolderAudit(
            $request,
            $cropMonitoringFolder->crop_monitoring_folder_id,
            'downloaded',
            [],
            [
                'report_title' => $config['title'],
                'orientation' => $config['orientation'],
                'columns' => implode(', ', $selectedColumns),
                'total_entries' => count($rows),
            ],
            "downloaded formal crop monitoring report \"{$config['title']}\" ({$config['orientation']})"
        );

        $avgTemp = collect($rows)->filter(fn ($r) => $r['temp_raw'] !== null)->avg('temp_raw');
        $avgHumidity = collect($rows)->filter(fn ($r) => $r['humidity_raw'] !== null)->avg('humidity_raw');

        $pdf = \Barryvdh\DomPDF\Facade\Pdf::loadView('pdf.crop-monitoring-report', [
            'folder' => $cropMonitoringFolder,
            'rows' => $rows,
            'config' => $config,
            'isPdf' => true,
            'summary' => [
                'total_entries' => count($rows),
                'avg_temp' => $avgTemp !== null ? number_format((float) $avgTemp, 1) . ' °C' : '—',
                'avg_humidity' => $avgHumidity !== null ? round((float) $avgHumidity) . '%' : '—',
                'latest_date' => $rows[0]['observation_date'] ?? '—',
            ],
        ])->setPaper('letter', $config['orientation'])->setOption('isRemoteEnabled', true);

        return $pdf->download('crop-monitoring-report-' . $cropMonitoringFolder->crop_monitoring_folder_id . '-' . now()->format('Ymd-His') . '.pdf');
    }

    protected function buildReportRows(CropMonitoringFolder $folder): array
    {
        $items = CropMonitoringItem::with(['updater'])
            ->where('folder_id', $folder->crop_monitoring_folder_id)
            ->orderByDesc('observation_date')
            ->get();

        return $items->map(function (CropMonitoringItem $item) {
            $updaterName = $item->updater
                ? trim(($item->updater->first_name ?? '') . ' ' . ($item->updater->last_name ?? '')) ?: $item->updater->email
                : 'Office Staff';

            $coords = ($item->latitude && $item->longitude)
                ? number_format((float) $item->latitude, 5) . ', ' . number_format((float) $item->longitude, 5)
                : '—';

            $isImage = !empty($item->media_path) && (bool) preg_match('/\.(jpg|jpeg|png|gif|webp)$/i', $item->media_path);
            $photoUrl = $isImage ? '/storage/' . ltrim($item->media_path, '/') : null;
            $localPhotoPath = $isImage ? storage_path('app/public/' . ltrim($item->media_path, '/')) : null;
            if ($localPhotoPath && !file_exists($localPhotoPath)) {
                $altPublicPath = public_path('storage/' . ltrim($item->media_path, '/'));
                $localPhotoPath = file_exists($altPublicPath) ? $altPublicPath : null;
            }

            return [
                'id' => $item->crop_monitoring_item_id,
                'observation_date' => $item->observation_date?->format('M d, Y') ?? '—',
                'item_name' => $item->item_name ?? '—',
                'description' => $item->description ?: '—',
                'photo' => $photoUrl,
                'photo_path' => $localPhotoPath,
                'weather_condition' => $item->weather_condition ?: '—',
                'temp_raw' => $item->temperature !== null ? (float) $item->temperature : null,
                'temperature' => $item->temperature !== null ? number_format((float) $item->temperature, 1) . ' °C' : '—',
                'humidity_raw' => $item->humidity !== null ? (int) $item->humidity : null,
                'humidity' => $item->humidity !== null ? $item->humidity . '%' : '—',
                'wind_speed' => $item->wind_speed !== null ? number_format((float) $item->wind_speed, 1) . ' km/h' : '—',
                'weather_notes' => $item->weather_notes ?: '—',
                'coordinates' => $coords,
                'updated_by' => $updaterName,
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
            'module' => 'crop-monitoring',
            'model_type' => CropMonitoringFolder::class,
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
            ->where('module', 'crop-monitoring')
            ->where('model_type', CropMonitoringFolder::class)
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
