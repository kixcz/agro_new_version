<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\CropDamageRecord;
use App\Models\CropMonitoringFolder;
use App\Models\DistributionRecord;
use App\Models\Farm;
use App\Models\Farmer;
use Illuminate\Http\JsonResponse;

class RecordPropertiesController extends Controller
{
    /**
     * Return creation metadata, last-edited metadata, and full audit history
     * for any specific record across Farmers, Farms, Distribution, Crop Damage, and Monitoring Folders.
     */
    public function show(string $type, int $id): JsonResponse
    {
        $resolved = match ($type) {
            'farmer' => $this->resolveFarmer($id),
            'farm' => $this->resolveFarm($id),
            'distribution-record' => $this->resolveDistributionRecord($id),
            'crop-damage-record' => $this->resolveCropDamageRecord($id),
            'monitoring-folder' => $this->resolveMonitoringFolder($id),
            default => null,
        };

        if (!$resolved) {
            return response()->json(['message' => 'Record not found.'], 404);
        }

        $logs = AuditLog::with('user')
            ->where('model_type', $resolved['model_type'])
            ->where('model_id', $id)
            ->latest()
            ->limit(60)
            ->get();

        $createdLog = $logs->firstWhere('event', 'created');
        $lastEditedLog = $logs->firstWhere('event', 'updated');

        $formatUser = function (?AuditLog $log): array {
            if (!$log || !$log->user) {
                return ['name' => 'System / Initial Import', 'role' => 'system'];
            }
            $name = trim(($log->user->first_name ?? '') . ' ' . ($log->user->last_name ?? '')) ?: $log->user->email;
            return ['name' => $name, 'role' => $log->user_type ?? $log->user->role?->name ?? 'admin'];
        };

        $creator = $formatUser($createdLog);
        $editor = $lastEditedLog ? $formatUser($lastEditedLog) : $creator;

        return response()->json([
            'record' => [
                'type_label' => $resolved['type_label'],
                'id' => $id,
                'title' => $resolved['title'],
                'subtitle' => $resolved['subtitle'],
                'created_at' => $resolved['created_at']?->format('M d, Y h:i A') ?? '—',
                'updated_at' => $resolved['updated_at']?->format('M d, Y h:i A') ?? '—',
                'added_by' => $creator['name'],
                'added_by_role' => $creator['role'],
                'last_edited_by' => $lastEditedLog ? $editor['name'] : 'Not yet edited',
                'last_edited_by_role' => $lastEditedLog ? $editor['role'] : '',
                'last_edited_at' => $lastEditedLog?->created_at?->format('M d, Y h:i A') ?? ($resolved['updated_at']?->format('M d, Y h:i A') ?? '—'),
                'total_edits' => $logs->where('event', 'updated')->count(),
                'total_downloads' => $logs->where('event', 'downloaded')->count(),
            ],
            'audit_logs' => $logs->map(function (AuditLog $log) {
                $userName = $log->user
                    ? trim(($log->user->first_name ?? '') . ' ' . ($log->user->last_name ?? '')) ?: $log->user->email
                    : 'System';

                return [
                    'id' => $log->id,
                    'event' => $log->event,
                    'module' => $log->module,
                    'user_name' => $userName,
                    'user_role' => $log->user_type ?? 'admin',
                    'description' => $log->description,
                    'old_values' => $log->old_values ?? [],
                    'new_values' => $log->new_values ?? [],
                    'created_at' => $log->created_at?->format('M d, Y h:i A'),
                ];
            })->values(),
        ]);
    }

    protected function resolveFarmer(int $id): ?array
    {
        $farmer = Farmer::find($id);
        if (!$farmer) return null;
        return [
            'model_type' => Farmer::class,
            'type_label' => 'Farmer Record',
            'title' => trim("{$farmer->first_name} {$farmer->last_name}") ?: "Farmer #{$id}",
            'subtitle' => "LFID: " . ($farmer->lfid ?: '—') . " • RSBSA: " . ($farmer->rsbsa_number ?: 'Unassigned'),
            'created_at' => $farmer->created_at,
            'updated_at' => $farmer->updated_at,
        ];
    }

    protected function resolveFarm(int $id): ?array
    {
        $farm = Farm::with('farmer')->find($id);
        if (!$farm) return null;
        $owner = $farm->farmer ? trim("{$farm->farmer->first_name} {$farm->farmer->last_name}") : 'Unassigned';
        return [
            'model_type' => Farm::class,
            'type_label' => 'Farm Record',
            'title' => $farm->farm_name ?: "Farm #{$id}",
            'subtitle' => "Owner: {$owner}",
            'created_at' => $farm->created_at,
            'updated_at' => $farm->updated_at,
        ];
    }

    protected function resolveDistributionRecord(int $id): ?array
    {
        $rec = DistributionRecord::find($id);
        if (!$rec) return null;
        return [
            'model_type' => DistributionRecord::class,
            'type_label' => 'Distribution Record Folder',
            'title' => $rec->distribution_name ?: "Distribution #{$id}",
            'subtitle' => 'Release Date: ' . ($rec->release_date ? $rec->release_date->format('M d, Y') : '—'),
            'created_at' => $rec->created_at,
            'updated_at' => $rec->updated_at,
        ];
    }

    protected function resolveCropDamageRecord(int $id): ?array
    {
        $rec = CropDamageRecord::find($id);
        if (!$rec) return null;
        return [
            'model_type' => CropDamageRecord::class,
            'type_label' => 'Crop Damage Record Folder',
            'title' => $rec->name ?: "Damage Record #{$id}",
            'subtitle' => 'Recorded Date: ' . ($rec->recorded_date ? $rec->recorded_date->format('M d, Y') : '—'),
            'created_at' => $rec->created_at,
            'updated_at' => $rec->updated_at,
        ];
    }

    protected function resolveMonitoringFolder(int $id): ?array
    {
        $folder = CropMonitoringFolder::find($id);
        if (!$folder) return null;
        return [
            'model_type' => CropMonitoringFolder::class,
            'type_label' => 'Crop Monitoring Folder',
            'title' => $folder->folder_name ?: "Monitoring Folder #{$id}",
            'subtitle' => $folder->description ?: 'Crop Monitoring Timeline Folder',
            'created_at' => $folder->created_at,
            'updated_at' => $folder->updated_at,
        ];
    }
}
