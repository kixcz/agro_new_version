<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Str;

class GlobalSearchService
{
    /**
     * Return metadata for all categories the user is authorized to search.
     */
    public function accessibleCategories(?User $user): array
    {
        if (!$user) {
            return [];
        }

        $categories = [];
        foreach (config('global-search.modules', []) as $key => $module) {
            if ($this->canAccessModule($user, $key, $module)) {
                $categories[] = [
                    'key' => $key,
                    'label' => $module['label'],
                ];
            }
        }

        return $categories;
    }

    /**
     * Execute instant or full global search across authorized modules.
     *
     * @return array{results: array<int, array<string, mixed>>, counts: array<string, int>, total: int}
     */
    public function search(
        string $term,
        ?User $user,
        int $perCategoryLimit = 5,
        ?string $category = null
    ): array {
        if (!$user) {
            return ['results' => [], 'counts' => [], 'total' => 0];
        }

        $escaped = addcslashes($term, '\\%_');
        $like = '%' . $escaped . '%';

        $results = [];
        $counts = [];
        $total = 0;

        foreach (config('global-search.modules', []) as $key => $module) {
            if (!$this->canAccessModule($user, $key, $module)) {
                continue;
            }

            $modelClass = $module['model'] ?? null;
            if (!$modelClass || !class_exists($modelClass)) {
                continue;
            }

            $routeName = $this->resolveRouteName($user, $module);
            if (!$routeName || !Route::has($routeName)) {
                continue;
            }

            $query = $this->buildModuleQuery($modelClass, $key, $module, $user, $like);

            $categoryCount = (clone $query)->count();
            $counts[$key] = $categoryCount;
            $total += $categoryCount;

            if ($category && $category !== 'all' && $category !== $key) {
                continue;
            }

            if ($categoryCount === 0) {
                continue;
            }

            if (!empty($module['with'])) {
                $query->with($module['with']);
            }

            $records = $query->limit($perCategoryLimit)->get();

            foreach ($records as $record) {
                $results[] = $this->formatRecord($record, $key, $module, $user, $routeName);
            }
        }

        return [
            'results' => $results,
            'counts' => $counts,
            'total' => $total,
        ];
    }

    /**
     * Paginated search for the dedicated search results page.
     */
    public function searchPaginated(
        string $term,
        ?User $user,
        int $perPage = 15,
        int $page = 1,
        ?string $category = null
    ): array {
        if (!$user) {
            return [
                'results' => [],
                'counts' => [],
                'total' => 0,
                'filtered_total' => 0,
                'current_page' => 1,
                'last_page' => 1,
                'per_page' => $perPage,
            ];
        }

        $escaped = addcslashes($term, '\\%_');
        $like = '%' . $escaped . '%';

        $counts = [];
        $allTotal = 0;
        $activeCategory = ($category && $category !== 'all') ? $category : null;

        // First compute exact counts across all accessible categories for filter badges
        $queries = [];
        foreach (config('global-search.modules', []) as $key => $module) {
            if (!$this->canAccessModule($user, $key, $module)) {
                continue;
            }

            $modelClass = $module['model'] ?? null;
            if (!$modelClass || !class_exists($modelClass)) {
                continue;
            }

            $routeName = $this->resolveRouteName($user, $module);
            if (!$routeName || !Route::has($routeName)) {
                continue;
            }

            $query = $this->buildModuleQuery($modelClass, $key, $module, $user, $like);
            $count = (clone $query)->count();
            $counts[$key] = $count;
            $allTotal += $count;

            if ($count > 0 && (!$activeCategory || $activeCategory === $key)) {
                $queries[$key] = [
                    'query' => $query,
                    'count' => $count,
                    'module' => $module,
                    'route' => $routeName,
                ];
            }
        }

        $filteredTotal = $activeCategory ? ($counts[$activeCategory] ?? 0) : $allTotal;
        $lastPage = max(1, (int) ceil($filteredTotal / max(1, $perPage)));
        $currentPage = max(1, min($page, $lastPage));
        $offset = ($currentPage - 1) * $perPage;
        $remaining = $perPage;

        $results = [];
        $cursor = 0;

        foreach ($queries as $key => $entry) {
            $count = $entry['count'];

            if ($cursor + $count <= $offset) {
                $cursor += $count;
                continue;
            }

            if ($remaining <= 0) {
                break;
            }

            $localOffset = max(0, $offset - $cursor);
            $take = min($remaining, $count - $localOffset);

            $q = $entry['query'];
            if (!empty($entry['module']['with'])) {
                $q->with($entry['module']['with']);
            }

            $records = $q->skip($localOffset)->take($take)->get();
            foreach ($records as $record) {
                $results[] = $this->formatRecord($record, $key, $entry['module'], $user, $entry['route']);
            }

            $remaining -= $records->count();
            $cursor += $count;
        }

        return [
            'results' => $results,
            'counts' => $counts,
            'total' => $allTotal,
            'filtered_total' => $filteredTotal,
            'current_page' => $currentPage,
            'last_page' => $lastPage,
            'per_page' => $perPage,
        ];
    }

    /**
     * Check role and permission access for a module.
     */
    private function canAccessModule(User $user, string $key, array $module): bool
    {
        $roleName = strtolower((string) ($user->role?->name ?? ''));

        if (!empty($module['roles']) && !in_array($roleName, $module['roles'], true)) {
            return false;
        }

        // Farmer role has strict self-scoped access to farmers & farms only
        if ($roleName === 'farmer') {
            return in_array($key, ['farmers', 'farms'], true) && !empty($user->lfid);
        }

        $permission = $module['permission'] ?? null;
        if ($permission && !$user->hasPermission($permission)) {
            return false;
        }

        return true;
    }

    /**
     * Build the authorized, scoped Eloquent query for a module.
     */
    private function buildModuleQuery(
        string $modelClass,
        string $key,
        array $module,
        User $user,
        string $like
    ): Builder {
        /** @var Builder $query */
        $query = $modelClass::query();

        // Apply record-level authorization scoping
        $this->applyRecordScope($query, $key, $module, $user);

        // Apply explicit column + full-name + relationship search
        $query->where(function (Builder $builder) use ($module, $like) {
            foreach ($module['columns'] ?? [] as $column) {
                $builder->orWhere($column, 'LIKE', $like);
            }

            if (!empty($module['full_name_columns'])) {
                $cols = implode(', ', $module['full_name_columns']);
                $builder->orWhereRaw("CONCAT_WS(' ', {$cols}) LIKE ?", [$like]);
            }

            foreach ($module['relations'] ?? [] as $relation => $relColumns) {
                $builder->orWhereHas($relation, function (Builder $relQuery) use ($relColumns, $like) {
                    $relQuery->where(function (Builder $inner) use ($relColumns, $like) {
                        foreach ($relColumns as $col) {
                            $inner->orWhere($col, 'LIKE', $like);
                        }
                    });
                });
            }
        });

        // Deterministic ordering
        $primaryKey = (new $modelClass())->getKeyName();
        $query->orderByDesc($primaryKey);

        return $query;
    }

    /**
     * Enforce record-level scopes (farmer self-only, technician barangay territory & own reports).
     */
    private function applyRecordScope(Builder $query, string $key, array $module, User $user): void
    {
        $roleName = strtolower((string) ($user->role?->name ?? ''));

        if ($roleName === 'farmer') {
            if ($key === 'farmers') {
                $query->where('lfid', $user->lfid);
            } elseif ($key === 'farms') {
                $query->whereHas('farmer', fn (Builder $q) => $q->where('lfid', $user->lfid));
            }
            return;
        }

        if ($roleName === 'technician') {
            $assignedBarangays = is_array($user->assigned_barangays)
                ? array_values(array_filter($user->assigned_barangays))
                : [];

            if ($key === 'reports') {
                $query->where('technician_id', $user->id);
            } elseif ($key === 'tasks') {
                $query->where(function (Builder $q) use ($user, $assignedBarangays) {
                    $q->where('assigned_to', $user->id);
                    if (!empty($assignedBarangays)) {
                        foreach ($assignedBarangays as $brgy) {
                            $q->orWhere('target_barangay', 'LIKE', '%' . addcslashes($brgy, '\\%_') . '%');
                        }
                    }
                });
            } elseif (!empty($assignedBarangays)) {
                if (!empty($module['barangay_column'])) {
                    $query->whereIn($module['barangay_column'], $assignedBarangays);
                } elseif ($key === 'farms') {
                    $query->where(function (Builder $q) use ($assignedBarangays) {
                        $q->whereHas('farmer', fn (Builder $fq) => $fq->whereIn('barangay', $assignedBarangays))
                            ->orWhereHas('farmParcels', fn (Builder $pq) => $pq->whereIn('barangay', $assignedBarangays));
                    });
                } elseif ($key === 'locations') {
                    $query->whereIn('name', $assignedBarangays);
                }
            }
        }
    }

    /**
     * Resolve the destination route name based on user role.
     */
    private function resolveRouteName(User $user, array $module): ?string
    {
        $roleName = strtolower((string) ($user->role?->name ?? ''));

        if ($roleName === 'farmer' && !empty($module['farmer_route'])) {
            return $module['farmer_route'];
        }

        if ($roleName === 'super admin' && !empty($module['super_admin_route'])) {
            return $module['super_admin_route'];
        }

        return $module['route'] ?? null;
    }

    /**
     * Format a single Eloquent record into a normalized search result item.
     */
    private function formatRecord($record, string $key, array $module, User $user, string $routeName): array
    {
        $routeKey = $module['route_key'] ?? $record->getKeyName();
        $id = $record->{$routeKey} ?? $record->getKey();

        $title = $this->resolveTitle($record, $key, $module);
        $subtitle = $this->resolveSubtitle($record, $key, $module);
        $badge = $this->resolveBadge($record, $key);
        $url = $this->resolveUrl($record, $key, $module, $user, $routeName, $id);

        return [
            'id' => $id,
            'category' => $key,
            'category_label' => $module['label'],
            'title' => $title,
            'subtitle' => $subtitle,
            'badge' => $badge,
            'url' => $url,
        ];
    }

    private function resolveTitle($record, string $key, array $module): string
    {
        $field = $module['title'] ?? 'id';

        if ($field === 'full_name') {
            $parts = array_filter([
                $record->first_name ?? null,
                $record->middle_name ?? null,
                $record->last_name ?? null,
                $record->extension_name ?? null,
            ]);
            $name = trim(implode(' ', $parts));
            if ($name !== '') {
                return $name;
            }
        }

        if ($key === 'reports') {
            $type = Str::headline((string) ($record->report_type ?? 'Report'));
            return "{$type} Report #{$record->getKey()}";
        }

        $value = data_get($record, $field);
        if ($value !== null && trim((string) $value) !== '') {
            return (string) $value;
        }

        if (!empty($module['fallback_title'])) {
            $fallback = data_get($record, $module['fallback_title']);
            if ($fallback !== null && trim((string) $fallback) !== '') {
                return (string) $fallback;
            }
        }

        return $module['label'] . ' #' . $record->getKey();
    }

    private function resolveSubtitle($record, string $key, array $module): ?string
    {
        if ($key === 'farms') {
            $parts = array_filter([
                $record->fid ? "FID: {$record->fid}" : null,
                $record->farmer ? trim("{$record->farmer->first_name} {$record->farmer->last_name}") : null,
                $record->farmParcels?->pluck('barangay')->filter()->unique()->take(2)->implode(', ') ?: null,
            ]);
            return $parts ? implode(' · ', $parts) : null;
        }

        if ($key === 'crops') {
            $categoryName = $record->category?->name;
            $varietyCount = $record->varieties?->count() ?? 0;
            $parts = array_filter([
                $categoryName ? "Category: {$categoryName}" : null,
                $varietyCount > 0 ? "{$varietyCount} " . Str::plural('variety', $varietyCount) : null,
            ]);
            return $parts ? implode(' · ', $parts) : ($record->description ? Str::limit($record->description, 70) : null);
        }

        if ($key === 'technicians') {
            $role = $record->role?->name ? Str::title($record->role->name) : null;
            $parts = array_filter([$role, $record->email ?? null, $record->barangay ?? null]);
            return $parts ? implode(' · ', $parts) : null;
        }

        if ($key === 'monitoring') {
            $parts = array_filter([
                $record->commodity?->name,
                $record->category?->category_name,
            ]);
            return $parts ? implode(' · ', $parts) : ($record->description ? Str::limit($record->description, 70) : null);
        }

        if ($key === 'reports') {
            $techName = $record->technician
                ? trim("{$record->technician->first_name} {$record->technician->last_name}")
                : null;
            $parts = array_filter([
                $techName ? "By {$techName}" : null,
                $record->status ? Str::headline($record->status) : null,
            ]);
            return $parts ? implode(' · ', $parts) : null;
        }

        if ($key === 'locations') {
            return $record->description ? Str::limit($record->description, 70) : 'Barangay · Digos City';
        }

        if (!empty($module['subtitle_fields'])) {
            $parts = [];
            foreach ($module['subtitle_fields'] as $field) {
                $val = data_get($record, $field);
                if ($val instanceof \DateTimeInterface) {
                    $val = $val->format('M d, Y');
                } elseif (is_array($val)) {
                    $val = implode(', ', array_filter(array_map('strval', $val)));
                }
                if ($val !== null && trim((string) $val) !== '') {
                    $parts[] = (string) $val;
                }
            }
            return $parts ? implode(' · ', $parts) : null;
        }

        return null;
    }

    private function resolveBadge($record, string $key): ?string
    {
        return match ($key) {
            'farmers' => $record->registration_status ? Str::headline($record->registration_status) : null,
            'tasks', 'reports' => $record->status ? Str::headline($record->status) : null,
            'technicians' => $record->role?->name ? Str::title($record->role->name) : null,
            default => null,
        };
    }

    private function resolveUrl($record, string $key, array $module, User $user, string $routeName, $id): string
    {
        $roleName = strtolower((string) ($user->role?->name ?? ''));

        if ($roleName === 'farmer' && $key === 'farmers') {
            return route($routeName);
        }

        if (!empty($module['route_is_barangay_filter'])) {
            return route($routeName, ['search' => $record->name]);
        }

        if (!empty($module['route_is_index'])) {
            return route($routeName, ['search' => $this->resolveTitle($record, $key, $module)]);
        }

        return route($routeName, [$id]);
    }
}
