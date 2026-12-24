<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Farm;
use App\Models\FarmParcel;
use App\Models\Farmer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;
use Inertia\Inertia;

class FarmController extends Controller
{
    /**
     * Display a listing of farms.
     */
    public function index(Request $request)
    {
        $query = Farm::with(['farmer', 'farmParcels']);

        // Search filter
        if ($search = $request->get('search')) {
            $query->where(function($q) use ($search) {
                $q->where('farm_name', 'like', "%{$search}%")
                  ->orWhereHas('farmer', function($q) use ($search) {
                      $q->where('first_name', 'like', "%{$search}%")
                        ->orWhere('last_name', 'like', "%{$search}%");
                  });
            });
        }

        // Farmer filter
        if ($farmerId = $request->get('farmer_id')) {
            $query->where('farmer_id', $farmerId);
        }

        // Sorting
        $sortField = $request->get('sort', 'farm_name');
        $sortOrder = $request->get('order', 'asc');
        
        if (in_array($sortField, ['farm_name', 'created_at'])) {
            $query->orderBy($sortField, $sortOrder);
        } elseif ($sortField === 'farmer_name') {
            $query->join('farmers', 'farms.farmer_id', '=', 'farmers.id')
                  ->orderByRaw("CONCAT(farmers.first_name, ' ', farmers.last_name) {$sortOrder}")
                  ->select('farms.*');
        }

        $perPage = in_array((int) $request->get('per_page'), [10, 12, 24, 50], true)
            ? (int) $request->get('per_page')
            : 10;

        $farms = $query->paginate($perPage)->withQueryString();

        // Add farm parcels count
        $farms->getCollection()->transform(function($farm) {
            $farm->farm_parcels_count = $farm->farmParcels ? $farm->farmParcels->count() : 0;
            return $farm;
        });

        // ── Analytics Data ──────────────────────────────────────────
        $dateStart = $request->get('date_start');
        $dateEnd = $request->get('date_end');

        $farmQuery = Farm::query();
        if ($dateStart && $dateEnd) {
            $farmQuery->whereDate('created_at', '>=', $dateStart)
                      ->whereDate('created_at', '<=', $dateEnd);
        }

        $filteredFarmIds = $farmQuery->pluck('id');
        $parcels = FarmParcel::whereIn('farm_id', $filteredFarmIds)->get();

        $totalFarms = $filteredFarmIds->count();
        $totalParcels = $parcels->count();
        $totalArea = round($parcels->sum('total_farm_area'), 2);
        $uniqueFarmers = Farm::whereIn('id', $filteredFarmIds)->distinct('farmer_id')->count('farmer_id');

        // Parcel count distribution (parcels per farm)
        $parcelsPerFarm = $parcels->groupBy('farm_id')->map->count();
        $parcelCountDist = [
            ['name' => '1 Parcel', 'count' => $parcelsPerFarm->filter(fn($c) => $c === 1)->count()],
            ['name' => '2 Parcels', 'count' => $parcelsPerFarm->filter(fn($c) => $c === 2)->count()],
            ['name' => '3 Parcels', 'count' => $parcelsPerFarm->filter(fn($c) => $c === 3)->count()],
            ['name' => '4+ Parcels', 'count' => $parcelsPerFarm->filter(fn($c) => $c >= 4)->count()],
        ];

        // Area size distribution
        $small = $parcels->filter(fn($p) => ($p->total_farm_area ?? 0) < 2)->count();
        $medium = $parcels->filter(fn($p) => ($p->total_farm_area ?? 0) >= 2 && ($p->total_farm_area ?? 0) < 5)->count();
        $large = $parcels->filter(fn($p) => ($p->total_farm_area ?? 0) >= 5)->count();
        $areaSizeDist = [
            ['name' => 'Small (<2 ha)', 'count' => $small],
            ['name' => 'Medium (2-5 ha)', 'count' => $medium],
            ['name' => 'Large (>5 ha)', 'count' => $large],
        ];

        // Barangay distribution
        $barangayDist = $parcels->groupBy('barangay')
            ->map->count()
            ->sortDesc()
            ->take(10)
            ->map(fn($count, $name) => ['name' => $name ?: 'Unknown', 'count' => $count])
            ->values()
            ->toArray();

        // Ownership type distribution
        $ownershipDist = $parcels->groupBy('ownership_type')
            ->map->count()
            ->map(fn($count, $name) => ['name' => $name ?: 'Not specified', 'count' => $count])
            ->values()
            ->toArray();

        // Farm type distribution
        $farmTypeDist = $parcels->groupBy('farm_type')
            ->map->count()
            ->map(fn($count, $name) => ['name' => $name ?: 'Not specified', 'count' => $count])
            ->values()
            ->toArray();

        // Organic vs non-organic
        $organicDist = [
            ['name' => 'Organic', 'count' => $parcels->where('is_organic_practitioner', true)->count()],
            ['name' => 'Non-Organic', 'count' => $parcels->where('is_organic_practitioner', false)->count()],
        ];

        // Ancestral domain
        $ancestralDist = [
            ['name' => 'Within Ancestral Domain', 'count' => $parcels->where('within_ancestral_domain', true)->count()],
            ['name' => 'Outside', 'count' => $parcels->where('within_ancestral_domain', false)->count()],
        ];

        // Ownership document type
        $docTypeDist = $parcels->groupBy('ownership_document_type')
            ->map->count()
            ->map(fn($count, $name) => ['name' => $name ?: 'No Document', 'count' => $count])
            ->values()
            ->toArray();

        // Narrative
        $avgArea = $totalParcels > 0 ? round($totalArea / $totalParcels, 2) : 0;
        $organicCount = $parcels->where('is_organic_practitioner', true)->count();
        $ancestralCount = $parcels->where('within_ancestral_domain', true)->count();
        $topBarangay = $barangayDist[0] ?? null;

        $narrative = "The farms module covers {$totalFarms} farms with {$totalParcels} parcels, ";
        $narrative .= "spanning a total of {$totalArea} hectares across {$uniqueFarmers} unique farmers. ";
        $narrative .= "The average parcel size is {$avgArea} hectares. ";
        if ($topBarangay) {
            $narrative .= "The top barangay by parcel count is {$topBarangay['name']} with {$topBarangay['count']} parcels. ";
        }
        if ($organicCount > 0) {
            $narrative .= "{$organicCount} parcels practice organic farming. ";
        }
        if ($ancestralCount > 0) {
            $narrative .= "{$ancestralCount} parcels are within ancestral domains.";
        }

        $analytics = [
            'total_farms' => $totalFarms,
            'total_parcels' => $totalParcels,
            'total_area' => $totalArea,
            'unique_farmers' => $uniqueFarmers,
            'avg_parcel_area' => $avgArea,
            'parcel_count_dist' => $parcelCountDist,
            'area_size_dist' => $areaSizeDist,
            'barangay_dist' => $barangayDist,
            'ownership_dist' => $ownershipDist,
            'farm_type_dist' => $farmTypeDist,
            'organic_dist' => $organicDist,
            'ancestral_dist' => $ancestralDist,
            'doc_type_dist' => $docTypeDist,
            'narrative' => $narrative,
            'date_range' => ($dateStart && $dateEnd) ? ['start' => $dateStart, 'end' => $dateEnd] : null,
        ];

        return Inertia::render('admin/farms/index', [
            'farms' => $farms,
            'analytics' => $analytics,
        ]);
    }

    /**
     * Display the specified farm with its details.
     */
    public function show(Farm $farm)
    {
        $farm->load(['farmer', 'farmParcels']);

        return Inertia::render('admin/farms/show', [
            'farm' => $farm,
            'auditLogs' => $this->fetchFarmAuditLogs($farm->id),
        ]);
    }

    /**
     * Update farm details and record exact field-level changes in AuditLog.
     */
    public function update(Request $request, Farm $farm): RedirectResponse
    {
        $validated = $request->validate([
            'farm_name' => 'required|string|max:255',
        ]);

        $oldValues = [];
        $newValues = [];
        foreach ($validated as $key => $val) {
            $prev = $farm->{$key};
            if ((string) ($prev ?? '') !== (string) ($val ?? '')) {
                $oldValues[$key] = $prev ?? '';
                $newValues[$key] = $val ?? '';
            }
        }

        $farm->update($validated);

        if (!empty($newValues)) {
            $user = $request->user();
            $userName = $user?->full_name ?? trim(($user?->first_name ?? '') . ' ' . ($user?->last_name ?? '')) ?: 'Admin';
            $fields = implode(', ', array_keys($newValues));

            AuditLog::create([
                'user_id' => $user?->id,
                'user_type' => $user?->role?->name ?? 'admin',
                'event' => 'updated',
                'module' => 'farms',
                'model_type' => Farm::class,
                'model_id' => $farm->id,
                'old_values' => $oldValues,
                'new_values' => $newValues,
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'description' => "{$userName} updated farm #{$farm->id} ({$fields})",
            ]);
        }

        return back()->with('success', 'Farm details updated and change recorded.');
    }

    /**
     * Return farm audit & download history (optionally scoped to a single farm).
     */
    public function auditLogs(Request $request): JsonResponse
    {
        $farmId = $request->integer('farm_id') ?: null;

        return response()->json([
            'audit_logs' => $this->fetchFarmAuditLogs($farmId),
        ]);
    }

    /**
     * Return structured farm rows for the live Report Configurator preview.
     */
    public function reportPreview(Request $request): JsonResponse
    {
        $farmId = $request->integer('farm_id') ?: null;
        $rows = $this->buildFarmReportRows($farmId);

        return response()->json([
            'rows' => $rows,
            'total_farms' => count($rows),
            'total_parcels' => collect($rows)->sum('parcel_count'),
            'total_area' => round(collect($rows)->sum('total_area_raw'), 2),
        ]);
    }

    /**
     * Render the formal printable/PDF Farm Report with configurable heading & columns,
     * and record who downloaded what in AuditLog.
     */
    public function printReport(Request $request)
    {
        $farmId = $request->integer('farm_id') ?: null;
        $rows = $this->buildFarmReportRows($farmId);

        $defaultColumns = ['fid', 'farm_name', 'farmer_name', 'rsbsa_number', 'location', 'parcel_count', 'total_area', 'ownership_type'];
        $columnsParam = $request->get('columns');
        $selectedColumns = is_string($columnsParam) && trim($columnsParam) !== ''
            ? array_values(array_filter(explode(',', $columnsParam)))
            : $defaultColumns;

        $config = [
            'agency' => $request->get('agency', 'Office of the City Agriculturist'),
            'title' => $request->get('title', $farmId ? 'Official Farm Profile & Parcel Report' : 'Master Registry of Farms Report'),
            'subtitle' => $request->get('subtitle', 'Registry System for Basic Sectors in Agriculture (AgroProfiler)'),
            'orientation' => $request->get('orientation', 'landscape') === 'portrait' ? 'portrait' : 'landscape',
            'prepared_by' => $request->get('prepared_by', trim(($request->user()?->first_name ?? '') . ' ' . ($request->user()?->last_name ?? '')) ?: 'System Administrator'),
            'noted_by' => $request->get('noted_by', 'City / Municipal Agriculturist'),
            'columns' => $selectedColumns,
            'generated_at' => now()->format('F d, Y h:i A'),
        ];

        $user = $request->user();
        $userName = $user?->full_name ?? trim(($user?->first_name ?? '') . ' ' . ($user?->last_name ?? '')) ?: 'Admin';
        $scopeLabel = $farmId ? "Farm #{$farmId} Report" : "All Farms Report (" . count($rows) . " farms)";

        AuditLog::create([
            'user_id' => $user?->id,
            'user_type' => $user?->role?->name ?? 'admin',
            'event' => 'downloaded',
            'module' => 'farms',
            'model_type' => Farm::class,
            'model_id' => $farmId ?? 0,
            'old_values' => null,
            'new_values' => [
                'report_title' => $config['title'],
                'scope' => $scopeLabel,
                'columns' => implode(', ', $selectedColumns),
                'orientation' => $config['orientation'],
            ],
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'description' => "{$userName} downloaded {$scopeLabel}: \"{$config['title']}\"",
        ]);

        $pdf = \Barryvdh\DomPDF\Facade\Pdf::loadView('pdf.farm-report', [
            'rows' => $rows,
            'config' => $config,
            'isPdf' => true,
            'summary' => [
                'total_farms' => count($rows),
                'total_parcels' => collect($rows)->sum('parcel_count'),
                'total_area' => round(collect($rows)->sum('total_area_raw'), 2),
            ],
        ])->setPaper('letter', $config['orientation'])->setOption('isRemoteEnabled', true);

        return $pdf->download('farms-report-' . now()->format('Ymd-His') . '.pdf');
    }

    protected function buildFarmReportRows(?int $farmId = null): array
    {
        $query = Farm::with(['farmer', 'farmParcels'])->orderBy('farm_name');
        if ($farmId) {
            $query->where('id', $farmId);
        }

        return $query->get()->map(function (Farm $farm) {
            $parcels = $farm->farmParcels ?? collect();
            $totalArea = round((float) $parcels->sum('total_farm_area'), 2);
            $barangays = $parcels->pluck('barangay')->filter()->unique()->implode(', ');
            $farmTypes = $parcels->pluck('farm_type')->filter()->unique()->implode(', ');
            $ownershipTypes = $parcels->pluck('ownership_type')->filter()->unique()->implode(', ');
            $hasOrganic = $parcels->where('is_organic_practitioner', true)->count() > 0;

            return [
                'id' => $farm->id,
                'fid' => $farm->fid ?? ('FARM-' . str_pad((string) $farm->id, 4, '0', STR_PAD_LEFT)),
                'farm_name' => $farm->farm_name,
                'farmer_name' => trim(($farm->farmer?->first_name ?? '') . ' ' . ($farm->farmer?->last_name ?? '')) ?: 'Unassigned',
                'rsbsa_number' => $farm->farmer?->rsbsa_number ?: '—',
                'location' => $barangays ?: ($farm->farmer?->barangay ?: '—'),
                'parcel_count' => $parcels->count(),
                'total_area_raw' => $totalArea,
                'total_area' => number_format($totalArea, 2) . ' ha',
                'farm_type' => $farmTypes ?: '—',
                'ownership_type' => $ownershipTypes ?: '—',
                'organic_status' => $hasOrganic ? 'Organic' : 'Conventional',
                'created_at' => $farm->created_at ? $farm->created_at->format('M d, Y') : '—',
            ];
        })->values()->toArray();
    }

    protected function fetchFarmAuditLogs(?int $farmId = null): array
    {
        $query = AuditLog::with('user')
            ->where('module', 'farms')
            ->latest()
            ->limit(60);

        if ($farmId) {
            $query->where(function ($q) use ($farmId) {
                $q->where('model_id', $farmId)
                  ->orWhere('model_id', 0);
            });
        }

        return $query->get()->map(function (AuditLog $log) {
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
                'created_at_human' => $log->created_at?->diffForHumans(),
            ];
        })->values()->toArray();
    }
}
