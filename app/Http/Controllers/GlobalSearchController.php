<?php

namespace App\Http\Controllers;

use App\Services\GlobalSearchService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class GlobalSearchController extends Controller
{
    public function __construct(
        private GlobalSearchService $searchService
    ) {}

    /**
     * Instant search JSON endpoint for the Ctrl+K dialog.
     */
    public function search(Request $request): JsonResponse
    {
        $allowedCategories = array_merge(['all'], array_keys(config('global-search.modules', [])));

        $validated = $request->validate([
            'q' => ['required', 'string', 'max:100'],
            'category' => ['nullable', 'string', Rule::in($allowedCategories)],
        ]);

        $term = trim($validated['q']);
        $minChars = (int) config('global-search.minimum_characters', 2);

        if (mb_strlen($term) < $minChars) {
            return response()->json([
                'results' => [],
                'counts' => [],
                'total' => 0,
            ]);
        }

        $payload = $this->searchService->search(
            $term,
            $request->user(),
            (int) config('global-search.per_category_limit', 5),
            $validated['category'] ?? null
        );

        return response()->json($payload);
    }

    /**
     * Dedicated paginated Global Search results page.
     */
    public function index(Request $request): Response
    {
        $allowedCategories = array_merge(['all'], array_keys(config('global-search.modules', [])));

        $validated = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'category' => ['nullable', 'string', Rule::in($allowedCategories)],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $term = trim((string) ($validated['q'] ?? ''));
        $category = $validated['category'] ?? 'all';
        $page = (int) ($validated['page'] ?? 1);
        $minChars = (int) config('global-search.minimum_characters', 2);
        $perPage = (int) config('global-search.results_per_page', 15);

        $accessibleCategories = $this->searchService->accessibleCategories($request->user());

        $data = [
            'results' => [],
            'counts' => [],
            'total' => 0,
            'filtered_total' => 0,
            'current_page' => 1,
            'last_page' => 1,
            'per_page' => $perPage,
        ];

        if (mb_strlen($term) >= $minChars) {
            $data = $this->searchService->searchPaginated(
                $term,
                $request->user(),
                $perPage,
                $page,
                $category === 'all' ? null : $category
            );
        }

        return Inertia::render('search/index', [
            'query' => $term,
            'category' => $category,
            'categories' => $accessibleCategories,
            'results' => $data['results'],
            'counts' => $data['counts'],
            'total' => $data['total'],
            'filteredTotal' => $data['filtered_total'],
            'pagination' => [
                'current_page' => $data['current_page'],
                'last_page' => $data['last_page'],
                'per_page' => $data['per_page'],
                'total' => $data['filtered_total'],
            ],
        ]);
    }
}
