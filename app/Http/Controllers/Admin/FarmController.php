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
use Illuminate\Support\Facades\Storage;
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
                $q->where('fid', 'like', "%{$search}%")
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
        $sortField = $request->get('sort', 'fid');
        $sortOrder = $request->get('order', 'asc');
        
        if (in_array($sortField, ['fid', 'created_at'])) {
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
     * Update farm details (photo, location, optional lat/lng) and record changes in AuditLog.
     */
    public function update(Request $request, Farm $farm): RedirectResponse
    {
        $validated = $request->validate([
            'farm_name' => 'nullable|string|max:255',
            'location' => 'nullable|string|max:255',
            'latitude' => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            'photo' => 'nullable|image|mimes:jpg,jpeg,png,webp,gif|max:5120',
            'photos' => 'nullable|array|max:12',
            'photos.*' => 'image|mimes:jpg,jpeg,png,webp,gif|max:5120',
            'remove_photo' => 'nullable|boolean',
            'remove_photos' => 'nullable|array',
            'remove_photos.*' => 'string',
        ]);

        $updateData = [];
        foreach (['farm_name', 'location', 'latitude', 'longitude'] as $field) {
            if ($request->has($field)) {
                $val = $validated[$field] ?? null;
                $updateData[$field] = ($val === '' || $val === null) ? null : $val;
            }
        }

        $photoUpdates = $this->syncModelPhotos($request, $farm->photo_path, $farm->photos, "farms/{$farm->id}");
        if ($photoUpdates !== null) {
            $updateData = array_merge($updateData, $photoUpdates);
        }

        $oldValues = [];
        $newValues = [];
        foreach ($updateData as $key => $val) {
            $prev = $farm->{$key};
            $prevCmp = is_array($prev) ? json_encode($prev) : (string) ($prev ?? '');
            $valCmp = is_array($val) ? json_encode($val) : (string) ($val ?? '');
            if ($prevCmp !== $valCmp) {
                $oldValues[$key] = $prev ?? '';
                $newValues[$key] = $val ?? '';
            }
        }

        if (!empty($updateData)) {
            $farm->update($updateData);
        }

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
                'description' => "{$userName} updated farm " . ($farm->fid ?: "#{$farm->id}") . " ({$fields})",
            ]);
        }

        $user = $request->user();
        $userName = $user?->full_name ?? trim(($user?->first_name ?? '') . ' ' . ($user?->last_name ?? '')) ?: 'Admin';
        \App\Models\AuditLog::create([
            'user_id' => $user?->id,
            'user_type' => $user?->role?->name ?? 'admin',
            'event' => 'updated',
            'module' => 'farmers',
            'model_type' => \App\Models\Farmer::class,
            'model_id' => $farm->farmer_id,
            'new_values' => ['entity_type' => 'farm', 'entity_id' => $farm->id, 'fid' => $farm->fid],
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'description' => "{$userName} updated farm {$farm->fid}",
        ]);

        return back()->with('success', 'Farm details updated.');
    }

    /**
     * Create a new farm for a farmer (FID-based, with optional photo, location, and lat/lng).
     */
    public function store(Request $request, Farmer $farmer): RedirectResponse
    {
        $validated = $request->validate([
            'location' => 'nullable|string|max:255',
            'latitude' => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            'photo' => 'nullable|image|mimes:jpg,jpeg,png,webp,gif|max:5120',
            'photos' => 'nullable|array|max:12',
            'photos.*' => 'image|mimes:jpg,jpeg,png,webp,gif|max:5120',
        ]);

        $farm = Farm::create([
            'farmer_id' => $farmer->id,
            'farm_name' => 'FARM-' . ($farmer->farms()->count() + 1),
            'location' => ($validated['location'] ?? '') !== '' ? $validated['location'] : null,
            'latitude' => ($validated['latitude'] ?? '') !== '' ? $validated['latitude'] : null,
            'longitude' => ($validated['longitude'] ?? '') !== '' ? $validated['longitude'] : null,
        ]);

        if ($farm->fid && $farm->farm_name !== $farm->fid) {
            $farm->update(['farm_name' => $farm->fid]);
        }

        $photoUpdates = $this->syncModelPhotos($request, null, null, "farms/{$farm->id}");
        if ($photoUpdates !== null) {
            $farm->update($photoUpdates);
        }

        $user = $request->user();
        $userName = $user?->full_name ?? trim(($user?->first_name ?? '') . ' ' . ($user?->last_name ?? '')) ?: 'Admin';

        AuditLog::create([
            'user_id' => $user?->id,
            'user_type' => $user?->role?->name ?? 'admin',
            'event' => 'created',
            'module' => 'farms',
            'model_type' => Farm::class,
            'model_id' => $farm->id,
            'old_values' => null,
            'new_values' => [
                'fid' => $farm->fid,
                'location' => $farm->location,
                'latitude' => $farm->latitude,
                'longitude' => $farm->longitude,
            ],
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'description' => "{$userName} added farm " . ($farm->fid ?: "#{$farm->id}") . " for farmer #{$farmer->id}",
        ]);

        $user = $request->user();
        $userName = $user?->full_name ?? trim(($user?->first_name ?? '') . ' ' . ($user?->last_name ?? '')) ?: 'Admin';
        \App\Models\AuditLog::create([
            'user_id' => $user?->id,
            'user_type' => $user?->role?->name ?? 'admin',
            'event' => 'created',
            'module' => 'farmers',
            'model_type' => \App\Models\Farmer::class,
            'model_id' => $farmer->id,
            'new_values' => ['entity_type' => 'farm', 'entity_id' => $farm->id, 'fid' => $farm->fid],
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'description' => "{$userName} added farm {$farm->fid}",
        ]);

        return back()->with('success', 'Farm added successfully.');
    }

    /**
     * Delete a farm and its parcels.
     */
    public function destroy(Request $request, Farm $farm): RedirectResponse
    {
        $fid = $farm->fid ?: "#{$farm->id}";

        $farmId = $farm->id;
        $trash = app(\App\Services\TrashService::class);
        $userId = $request->user()?->id;

        $batchId = $trash->moveToTrash($farm, $userId, null, [
            'original_name' => "Farm {$fid}",
            'original_path' => 'Farmer Records / Farms',
            'item_type' => 'folder',
        ]);

        foreach ($farm->farmParcels as $parcel) {
            $trash->moveToTrash($parcel, $userId, $batchId, [
                'original_name' => 'Parcel ' . ($parcel->fpid ?: "#{$parcel->id}"),
                'original_path' => "Farmer Records / Farms / {$fid}",
                'item_type' => 'record',
            ]);
        }

        $user = $request->user();
        $userName = $user?->full_name ?? trim(($user?->first_name ?? '') . ' ' . ($user?->last_name ?? '')) ?: 'Admin';

        AuditLog::create([
            'user_id' => $user?->id,
            'user_type' => $user?->role?->name ?? 'admin',
            'event' => 'deleted',
            'module' => 'farms',
            'model_type' => Farm::class,
            'model_id' => $farmId,
            'old_values' => ['fid' => $fid],
            'new_values' => null,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'description' => "{$userName} deleted farm {$fid}",
        ]);

        return back()->with('success', 'Farm deleted successfully.');
    }

    /**
     * Create a new parcel under a farm (with optional photo, location, and lat/lng).
     */
    public function storeParcel(Request $request, Farm $farm): RedirectResponse
    {
        $validated = $request->validate([
            'parcel_number' => 'nullable|string|max:100',
            'location' => 'nullable|string|max:255',
            'barangay' => 'nullable|string|max:255',
            'city_municipality' => 'nullable|string|max:255',
            'total_farm_area' => 'nullable|numeric|min:0',
            'farm_type' => 'nullable|string|max:100',
            'parcel_category' => 'nullable|in:crop,livestock_poultry',
            'animal_type' => 'nullable|required_if:parcel_category,livestock_poultry|string|max:150',
            'animal_variety' => 'nullable|string|max:150',
            'livestock_heads' => 'nullable|required_if:parcel_category,livestock_poultry|integer|min:1',
            'ownership_type' => 'nullable|string|max:100',
            'ownership_document_type' => 'nullable|string|max:200',
            'ownership_document_file' => 'nullable|file|mimes:pdf,jpg,jpeg,png,webp,doc,docx|max:10240',
            'is_organic_practitioner' => 'nullable|boolean',
            'within_ancestral_domain' => 'nullable|boolean',
            'is_agrarian_reform_beneficiary' => 'nullable|boolean',
            'remarks' => 'nullable|string|max:1000',
            'latitude' => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            'photo' => 'nullable|image|mimes:jpg,jpeg,png,webp,gif|max:5120',
            'photos' => 'nullable|array|max:12',
            'photos.*' => 'image|mimes:jpg,jpeg,png,webp,gif|max:5120',
        ]);

        $nextNum = $farm->farmParcels()->count() + 1;
        $area = isset($validated['total_farm_area']) && $validated['total_farm_area'] !== ''
            ? (float) $validated['total_farm_area']
            : 0;

        $ownershipDocPath = $request->hasFile('ownership_document_file')
            ? $request->file('ownership_document_file')->store("parcel-ownership-docs/{$farm->id}", 'public')
            : null;

        $parcel = FarmParcel::create([
            'farm_id' => $farm->id,
            'parcel_number' => !empty($validated['parcel_number']) ? $validated['parcel_number'] : "Parcel {$nextNum}",
            'location' => ($validated['location'] ?? '') !== '' ? $validated['location'] : null,
            'barangay' => ($validated['barangay'] ?? '') !== '' ? $validated['barangay'] : ($farm->farmer?->barangay ?: null),
            'city_municipality' => ($validated['city_municipality'] ?? '') !== '' ? $validated['city_municipality'] : ($farm->farmer?->municipality_city ?: 'Digos City'),
            'total_farm_area' => $area,
            'parcel_size' => $area,
            'farm_type' => ($validated['farm_type'] ?? '') !== '' ? $validated['farm_type'] : 'irrigated',
            'parcel_category' => $validated['parcel_category'] ?? 'crop',
            'animal_type' => ($validated['parcel_category'] ?? 'crop') === 'livestock_poultry' ? ($validated['animal_type'] ?? null) : null,
            'animal_variety' => ($validated['parcel_category'] ?? 'crop') === 'livestock_poultry' ? ($validated['animal_variety'] ?? null) : null,
            'livestock_heads' => ($validated['parcel_category'] ?? 'crop') === 'livestock_poultry' ? ($validated['livestock_heads'] ?? null) : null,
            'ownership_type' => ($validated['ownership_type'] ?? '') !== '' ? $validated['ownership_type'] : 'registered_owner',
            'ownership_document_type' => ($validated['ownership_document_type'] ?? '') !== '' ? $validated['ownership_document_type'] : null,
            'ownership_document_path' => $ownershipDocPath,
            'is_organic_practitioner' => $request->boolean('is_organic_practitioner'),
            'within_ancestral_domain' => $request->boolean('within_ancestral_domain'),
            'is_agrarian_reform_beneficiary' => $request->boolean('is_agrarian_reform_beneficiary'),
            'remarks' => ($validated['remarks'] ?? '') !== '' ? $validated['remarks'] : null,
            'latitude' => ($validated['latitude'] ?? '') !== '' ? $validated['latitude'] : null,
            'longitude' => ($validated['longitude'] ?? '') !== '' ? $validated['longitude'] : null,
        ]);

        $photoUpdates = $this->syncModelPhotos($request, null, null, "farm-parcels/{$parcel->id}");
        if ($photoUpdates !== null) {
            $parcel->update($photoUpdates);
        }

        $user = $request->user();
        $userName = $user?->full_name ?? trim(($user?->first_name ?? '') . ' ' . ($user?->last_name ?? '')) ?: 'Admin';

        AuditLog::create([
            'user_id' => $user?->id,
            'user_type' => $user?->role?->name ?? 'admin',
            'event' => 'created',
            'module' => 'farms',
            'model_type' => Farm::class,
            'model_id' => $farm->id,
            'old_values' => null,
            'new_values' => [
                'parcel_id' => $parcel->id,
                'fpid' => $parcel->fpid,
                'location' => $parcel->location,
                'latitude' => $parcel->latitude,
                'longitude' => $parcel->longitude,
            ],
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'description' => "{$userName} added parcel " . ($parcel->fpid ?: "#{$parcel->id}") . " to farm " . ($farm->fid ?: "#{$farm->id}"),
        ]);

        $user = $request->user();
        $userName = $user?->full_name ?? trim(($user?->first_name ?? '') . ' ' . ($user?->last_name ?? '')) ?: 'Admin';
        \App\Models\AuditLog::create([
            'user_id' => $user?->id,
            'user_type' => $user?->role?->name ?? 'admin',
            'event' => 'created',
            'module' => 'farmers',
            'model_type' => \App\Models\Farmer::class,
            'model_id' => $farm->farmer_id,
            'new_values' => ['entity_type' => 'parcel', 'entity_id' => $parcel->id, 'fpid' => $parcel->fpid ?? null],
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'description' => "{$userName} added parcel " . ($parcel->fpid ?: "#{$parcel->id}") . " to farm {$farm->fid}",
        ]);

        return back()->with('success', 'Farm parcel added successfully.');
    }

    /**
     * Update a farm parcel's details, photo, location, and optional lat/lng coordinates.
     */
    public function updateParcel(Request $request, Farm $farm, FarmParcel $parcel): RedirectResponse
    {
        if ((int) $parcel->farm_id !== (int) $farm->id) {
            abort(404);
        }

        $validated = $request->validate([
            'parcel_number' => 'nullable|string|max:100',
            'location' => 'nullable|string|max:255',
            'barangay' => 'nullable|string|max:255',
            'city_municipality' => 'nullable|string|max:255',
            'total_farm_area' => 'nullable|numeric|min:0',
            'farm_type' => 'nullable|string|max:100',
            'parcel_category' => 'nullable|in:crop,livestock_poultry',
            'animal_type' => 'nullable|required_if:parcel_category,livestock_poultry|string|max:150',
            'animal_variety' => 'nullable|string|max:150',
            'livestock_heads' => 'nullable|required_if:parcel_category,livestock_poultry|integer|min:1',
            'ownership_type' => 'nullable|string|max:100',
            'ownership_document_type' => 'nullable|string|max:200',
            'ownership_document_file' => 'nullable|file|mimes:pdf,jpg,jpeg,png,webp,doc,docx|max:10240',
            'is_organic_practitioner' => 'nullable|boolean',
            'within_ancestral_domain' => 'nullable|boolean',
            'is_agrarian_reform_beneficiary' => 'nullable|boolean',
            'remarks' => 'nullable|string|max:1000',
            'latitude' => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            'photo' => 'nullable|image|mimes:jpg,jpeg,png,webp,gif|max:5120',
            'photos' => 'nullable|array|max:12',
            'photos.*' => 'image|mimes:jpg,jpeg,png,webp,gif|max:5120',
            'remove_photo' => 'nullable|boolean',
            'remove_photos' => 'nullable|array',
            'remove_photos.*' => 'string',
        ]);

        $updateData = [];
        foreach (['parcel_number', 'location', 'barangay', 'city_municipality', 'total_farm_area', 'farm_type', 'parcel_category', 'animal_type', 'animal_variety', 'livestock_heads', 'ownership_type', 'ownership_document_type', 'remarks', 'latitude', 'longitude'] as $field) {
            if ($request->has($field)) {
                $val = $validated[$field] ?? null;
                $updateData[$field] = ($val === '' || $val === null) ? null : $val;
            }
        }
        if ($request->hasFile('ownership_document_file')) {
            if ($parcel->ownership_document_path && Storage::disk('public')->exists($parcel->ownership_document_path)) {
                Storage::disk('public')->delete($parcel->ownership_document_path);
            }
            $updateData['ownership_document_path'] = $request->file('ownership_document_file')->store("parcel-ownership-docs/{$farm->id}", 'public');
        }
        if (array_key_exists('total_farm_area', $updateData) && $updateData['total_farm_area'] !== null) {
            $updateData['parcel_size'] = $updateData['total_farm_area'];
        }
        foreach (['is_organic_practitioner', 'within_ancestral_domain', 'is_agrarian_reform_beneficiary'] as $boolField) {
            if ($request->has($boolField)) {
                $updateData[$boolField] = $request->boolean($boolField);
            }
        }

        $photoUpdates = $this->syncModelPhotos($request, $parcel->photo_path, $parcel->photos, "farm-parcels/{$parcel->id}");
        if ($photoUpdates !== null) {
            $updateData = array_merge($updateData, $photoUpdates);
        }

        if (!empty($updateData)) {
            $parcel->update($updateData);

            $user = $request->user();
            $userName = $user?->full_name ?? trim(($user?->first_name ?? '') . ' ' . ($user?->last_name ?? '')) ?: 'Admin';
            $fields = implode(', ', array_keys($updateData));

            AuditLog::create([
                'user_id' => $user?->id,
                'user_type' => $user?->role?->name ?? 'admin',
                'event' => 'updated',
                'module' => 'farms',
                'model_type' => Farm::class,
                'model_id' => $farm->id,
                'old_values' => null,
                'new_values' => array_merge(['parcel_id' => $parcel->id], $updateData),
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'description' => "{$userName} updated parcel " . ($parcel->fpid ?: "#{$parcel->id}") . " ({$fields})",
            ]);
        }

        $user = $request->user();
        $userName = $user?->full_name ?? trim(($user?->first_name ?? '') . ' ' . ($user?->last_name ?? '')) ?: 'Admin';
        \App\Models\AuditLog::create([
            'user_id' => $user?->id,
            'user_type' => $user?->role?->name ?? 'admin',
            'event' => 'updated',
            'module' => 'farmers',
            'model_type' => \App\Models\Farmer::class,
            'model_id' => $farm->farmer_id,
            'new_values' => ['entity_type' => 'parcel', 'entity_id' => $parcel->id, 'fpid' => $parcel->fpid ?? null],
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'description' => "{$userName} updated parcel " . ($parcel->fpid ?: "#{$parcel->id}") . " on farm {$farm->fid}",
        ]);

        return back()->with('success', 'Farm parcel updated.');
    }

    /**
     * Delete a farm parcel.
     */
    public function destroyParcel(Request $request, Farm $farm, FarmParcel $parcel): RedirectResponse
    {
        if ((int) $parcel->farm_id !== (int) $farm->id) {
            abort(404);
        }

        $fpid = $parcel->fpid ?: "#{$parcel->id}";

        $parcelId = $parcel->id;

        app(\App\Services\TrashService::class)->moveToTrash(
            $parcel,
            $request->user()?->id,
            null,
            [
                'original_name' => "Parcel {$fpid}",
                'original_path' => 'Farmer Records / Farms / ' . ($farm->fid ?: "#{$farm->id}"),
                'item_type' => 'record',
            ]
        );

        $user = $request->user();
        $userName = $user?->full_name ?? trim(($user?->first_name ?? '') . ' ' . ($user?->last_name ?? '')) ?: 'Admin';

        AuditLog::create([
            'user_id' => $user?->id,
            'user_type' => $user?->role?->name ?? 'admin',
            'event' => 'deleted',
            'module' => 'farms',
            'model_type' => Farm::class,
            'model_id' => $farm->id,
            'old_values' => ['parcel_id' => $parcelId, 'fpid' => $fpid],
            'new_values' => null,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'description' => "{$userName} deleted parcel {$fpid} from farm " . ($farm->fid ?: "#{$farm->id}"),
        ]);

        return back()->with('success', 'Farm parcel deleted.');
    }

    /**
     * Merge existing photos, handle removals, store newly uploaded photos, and keep photo_path synced.
     */
    protected function syncModelPhotos(Request $request, ?string $currentPhotoPath, ?array $currentPhotos, string $directory): ?array
    {
        $hasPhotoChanges =
            $request->boolean('remove_photo') ||
            !empty($request->input('remove_photos')) ||
            $request->hasFile('photo') ||
            $request->hasFile('photos');

        if (!$hasPhotoChanges) {
            return null;
        }

        $photos = [];
        if (is_array($currentPhotos)) {
            foreach ($currentPhotos as $p) {
                if (is_string($p) && $p !== '' && !in_array($p, $photos, true)) {
                    $photos[] = $p;
                }
            }
        }
        if ($currentPhotoPath && !in_array($currentPhotoPath, $photos, true)) {
            array_unshift($photos, $currentPhotoPath);
        }

        if ($request->boolean('remove_photo')) {
            foreach ($photos as $p) {
                if (Storage::disk('public')->exists($p)) {
                    Storage::disk('public')->delete($p);
                }
            }
            $photos = [];
        }

        $toRemove = $request->input('remove_photos', []);
        if (is_array($toRemove) && !empty($toRemove)) {
            foreach ($toRemove as $rmPath) {
                if (!is_string($rmPath)) {
                    continue;
                }
                if (in_array($rmPath, $photos, true) && Storage::disk('public')->exists($rmPath)) {
                    Storage::disk('public')->delete($rmPath);
                }
                $photos = array_values(array_filter($photos, fn ($p) => $p !== $rmPath));
            }
        }

        if ($request->hasFile('photo')) {
            $photos[] = $request->file('photo')->store($directory, 'public');
        }

        if ($request->hasFile('photos')) {
            foreach ((array) $request->file('photos') as $file) {
                if ($file) {
                    $photos[] = $file->store($directory, 'public');
                }
            }
        }

        $photos = array_values(array_unique($photos));

        return [
            'photos' => empty($photos) ? null : $photos,
            'photo_path' => $photos[0] ?? null,
        ];
    }

    protected function deleteStoredPhotos(?string $photoPath, ?array $photos): void
    {
        $all = is_array($photos) ? $photos : [];
        if ($photoPath && !in_array($photoPath, $all, true)) {
            $all[] = $photoPath;
        }
        foreach ($all as $path) {
            if (is_string($path) && $path !== '' && Storage::disk('public')->exists($path)) {
                Storage::disk('public')->delete($path);
            }
        }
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

        $defaultColumns = ['fid', 'farmer_name', 'rsbsa_number', 'location', 'parcel_count', 'total_area', 'ownership_type'];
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
        $query = Farm::with(['farmer', 'farmParcels'])->orderBy('fid');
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
