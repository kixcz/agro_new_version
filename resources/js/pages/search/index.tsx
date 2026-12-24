import { SEARCH_CATEGORY_ICONS, type SearchResult } from '@/components/global-search/global-search-dialog';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { ArrowRight, ChevronLeft, ChevronRight, Search, SlidersHorizontal } from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';

interface CategoryMeta {
    key: string;
    label: string;
}

interface PaginationMeta {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
}

interface SearchIndexProps {
    query: string;
    category: string;
    categories: CategoryMeta[];
    results: SearchResult[];
    counts: Record<string, number>;
    total: number;
    filteredTotal: number;
    pagination: PaginationMeta;
}

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Global Search',
        href: '/search',
    },
];

export default function SearchIndex({
    query,
    category,
    categories,
    results,
    counts,
    total,
    filteredTotal,
    pagination,
}: SearchIndexProps) {
    const [searchInput, setSearchInput] = useState(query);

    const grouped = useMemo(() => {
        return results.reduce<Record<string, SearchResult[]>>((groups, item) => {
            if (!groups[item.category]) {
                groups[item.category] = [];
            }
            groups[item.category].push(item);
            return groups;
        }, {});
    }, [results]);

    const runSearch = (nextQuery: string, nextCategory: string, nextPage = 1) => {
        const params: Record<string, string | number> = {};
        const trimmed = nextQuery.trim();
        if (trimmed) {
            params.q = trimmed;
        }
        if (nextCategory && nextCategory !== 'all') {
            params.category = nextCategory;
        }
        if (nextPage > 1) {
            params.page = nextPage;
        }

        router.get('/search', params, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        runSearch(searchInput, category, 1);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={query ? `Search: ${query}` : 'Global Search'} />

            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                {/* Header & Search Bar Card */}
                <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs md:p-6">
                    <div className="flex flex-col gap-1">
                        <h1 className="text-xl font-bold tracking-tight text-foreground md:text-2xl">
                            Global Search
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Search across all AgroProfiler modules and records you are authorized to access.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                            <input
                                name="q"
                                type="text"
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                placeholder="Search farmers, LFID, RSBSA, farms, commodities, tasks, reports, barangays..."
                                className="h-11 w-full rounded-xl border border-input bg-background pr-4 pl-10 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
                            />
                        </div>
                        <button
                            type="submit"
                            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-medium text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
                        >
                            <Search className="size-4" />
                            Search
                        </button>
                    </form>

                    {/* Category Filter Pills */}
                    <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
                        <span className="mr-1 inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-muted-foreground">
                            <SlidersHorizontal className="size-3.5" />
                            Filter:
                        </span>

                        <button
                            type="button"
                            onClick={() => runSearch(searchInput, 'all', 1)}
                            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                                category === 'all'
                                    ? 'border-primary bg-primary text-primary-foreground shadow-2xs'
                                    : 'border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground'
                            }`}
                        >
                            <Search className="size-3.5" />
                            <span>All results</span>
                            {query.length >= 2 && (
                                <span
                                    className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                                        category === 'all'
                                            ? 'bg-primary-foreground/20 text-primary-foreground'
                                            : 'bg-muted text-muted-foreground'
                                    }`}
                                >
                                    {total}
                                </span>
                            )}
                        </button>

                        {categories.map((item) => {
                            const Icon = SEARCH_CATEGORY_ICONS[item.key] || Search;
                            const count = counts[item.key] ?? 0;
                            const active = category === item.key;

                            return (
                                <button
                                    key={item.key}
                                    type="button"
                                    onClick={() => runSearch(searchInput, item.key, 1)}
                                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                                        active
                                            ? 'border-primary bg-primary text-primary-foreground shadow-2xs'
                                            : 'border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground'
                                    }`}
                                >
                                    <Icon className="size-3.5" />
                                    <span>{item.label}</span>
                                    {query.length >= 2 && (
                                        <span
                                            className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                                                active
                                                    ? 'bg-primary-foreground/20 text-primary-foreground'
                                                    : 'bg-muted text-muted-foreground'
                                            }`}
                                        >
                                            {count}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Result Count Summary */}
                {query.length >= 2 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                        <div>
                            Showing{' '}
                            <strong className="font-semibold text-foreground">{results.length}</strong> of{' '}
                            <strong className="font-semibold text-foreground">{filteredTotal}</strong> matching{' '}
                            {filteredTotal === 1 ? 'record' : 'records'} for{' '}
                            <strong className="font-semibold text-foreground">"{query}"</strong>
                        </div>
                        {pagination.last_page > 1 && (
                            <span className="text-xs">
                                Page {pagination.current_page} of {pagination.last_page}
                            </span>
                        )}
                    </div>
                )}

                {/* Grouped Result Cards */}
                <div className="space-y-4">
                    {Object.entries(grouped).map(([key, items]) => {
                        const Icon = SEARCH_CATEGORY_ICONS[key] || Search;

                        return (
                            <section
                                key={key}
                                className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs"
                            >
                                <div className="flex items-center justify-between border-b border-border/70 bg-muted/30 px-5 py-3.5">
                                    <div className="flex items-center gap-2.5">
                                        <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                            <Icon className="size-4" />
                                        </div>
                                        <h2 className="text-sm font-semibold text-foreground">
                                            {items[0].category_label}
                                        </h2>
                                    </div>
                                    <span className="rounded-full bg-background px-2.5 py-0.5 text-xs font-medium text-muted-foreground ring-1 ring-border">
                                        {counts[key] ?? items.length} total
                                    </span>
                                </div>

                                <div className="divide-y divide-border/60">
                                    {items.map((item) => (
                                        <Link
                                            key={`${key}-${item.id}`}
                                            href={item.url}
                                            className="group flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-accent/50"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-2">
                                                    <p className="truncate text-sm font-medium text-foreground group-hover:text-primary">
                                                        {item.title}
                                                    </p>
                                                    {item.badge && (
                                                        <span className="shrink-0 rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                                                            {item.badge}
                                                        </span>
                                                    )}
                                                </div>
                                                {item.subtitle && (
                                                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                                        {item.subtitle}
                                                    </p>
                                                )}
                                            </div>
                                            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground transition-colors group-hover:text-primary">
                                                View record
                                                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                                            </span>
                                        </Link>
                                    ))}
                                </div>
                            </section>
                        );
                    })}
                </div>

                {/* Pagination Bar */}
                {query.length >= 2 && pagination.last_page > 1 && (
                    <div className="flex items-center justify-between rounded-xl border border-border/80 bg-card px-4 py-3">
                        <button
                            type="button"
                            disabled={pagination.current_page <= 1}
                            onClick={() => runSearch(query, category, pagination.current_page - 1)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-accent disabled:pointer-events-none disabled:opacity-40"
                        >
                            <ChevronLeft className="size-3.5" />
                            Previous
                        </button>

                        <span className="text-xs font-medium text-muted-foreground">
                            Page {pagination.current_page} of {pagination.last_page}
                        </span>

                        <button
                            type="button"
                            disabled={pagination.current_page >= pagination.last_page}
                            onClick={() => runSearch(query, category, pagination.current_page + 1)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-accent disabled:pointer-events-none disabled:opacity-40"
                        >
                            Next
                            <ChevronRight className="size-3.5" />
                        </button>
                    </div>
                )}

                {/* Empty / Initial States */}
                {query.length >= 2 && results.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-border bg-card/50 p-12 text-center">
                        <Search className="mx-auto size-9 text-muted-foreground/50" />
                        <h3 className="mt-3 text-base font-semibold text-foreground">No records found</h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Try another farmer name, LFID, RSBSA number, commodity, or barangay.
                        </p>
                    </div>
                )}

                {query.length < 2 && (
                    <div className="rounded-2xl border border-dashed border-border bg-card/50 p-12 text-center">
                        <Search className="mx-auto size-9 text-muted-foreground/50" />
                        <h3 className="mt-3 text-base font-semibold text-foreground">Start a Global Search</h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Enter at least 2 characters above, or press{' '}
                            <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-xs font-medium text-foreground">
                                Ctrl K
                            </kbd>{' '}
                            from anywhere in AgroProfiler.
                        </p>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
