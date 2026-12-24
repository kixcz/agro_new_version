import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { router } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    CalendarDays,
    ClipboardList,
    FileText,
    FolderKanban,
    Layers,
    Loader2,
    MapPin,
    Package,
    Search,
    Sprout,
    Tractor,
    Users,
    Wrench,
    X,
} from 'lucide-react';
import { type ComponentType, type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';

export interface SearchResult {
    id: number | string;
    category: string;
    category_label: string;
    title: string;
    subtitle: string | null;
    badge?: string | null;
    url: string;
}

interface GlobalSearchDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export const SEARCH_CATEGORY_ICONS: Record<string, ComponentType<{ className?: string }>> = {
    farmers: Users,
    farms: Tractor,
    crops: Sprout,
    technicians: Wrench,
    distributions: Package,
    crop_damage: AlertTriangle,
    monitoring: FolderKanban,
    tasks: CalendarDays,
    reports: FileText,
    programs: Layers,
    locations: MapPin,
    operations: ClipboardList,
};

export default function GlobalSearchDialog({ open, onOpenChange }: GlobalSearchDialogProps) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<SearchResult[]>([]);
    const [totalMatches, setTotalMatches] = useState(0);
    const [loading, setLoading] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);
    const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

    useEffect(() => {
        if (open) {
            const id = window.setTimeout(() => inputRef.current?.focus(), 40);
            return () => window.clearTimeout(id);
        } else {
            setQuery('');
            setResults([]);
            setTotalMatches(0);
            setSelectedIndex(0);
            setLoading(false);
        }
    }, [open]);

    useEffect(() => {
        const term = query.trim();

        if (term.length < 2) {
            setResults([]);
            setTotalMatches(0);
            setLoading(false);
            return;
        }

        let cancelled = false;
        const controller = new AbortController();

        const timer = window.setTimeout(async () => {
            setLoading(true);
            try {
                const params = new URLSearchParams({ q: term });
                const response = await fetch(`/global-search?${params.toString()}`, {
                    method: 'GET',
                    headers: {
                        Accept: 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                    credentials: 'same-origin',
                    signal: controller.signal,
                });

                if (!response.ok) {
                    throw new Error(`Search failed (${response.status})`);
                }

                const data = await response.json();
                if (!cancelled) {
                    setResults(Array.isArray(data.results) ? data.results : []);
                    setTotalMatches(typeof data.total === 'number' ? data.total : 0);
                    setSelectedIndex(0);
                }
            } catch (error: unknown) {
                const isAbort = error instanceof DOMException && error.name === 'AbortError';
                if (!cancelled && !isAbort) {
                    setResults([]);
                    setTotalMatches(0);
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }, 250);

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [query]);

    useEffect(() => {
        const activeEl = itemRefs.current[selectedIndex];
        if (activeEl) {
            activeEl.scrollIntoView({ block: 'nearest' });
        }
    }, [selectedIndex]);

    const groupedResults = useMemo(() => {
        return results.reduce<Record<string, SearchResult[]>>((groups, item) => {
            if (!groups[item.category]) {
                groups[item.category] = [];
            }
            groups[item.category].push(item);
            return groups;
        }, {});
    }, [results]);

    const navigateToResult = (result: SearchResult) => {
        onOpenChange(false);
        router.visit(result.url);
    };

    const navigateToAllResults = () => {
        const term = query.trim();
        onOpenChange(false);
        router.visit(term ? `/search?q=${encodeURIComponent(term)}` : '/search');
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            if (results.length > 0) {
                setSelectedIndex((current) => Math.min(current + 1, results.length - 1));
            }
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            if (results.length > 0) {
                setSelectedIndex((current) => Math.max(current - 1, 0));
            }
        } else if (event.key === 'Enter') {
            event.preventDefault();
            if (results[selectedIndex]) {
                navigateToResult(results[selectedIndex]);
            } else if (query.trim().length >= 2) {
                navigateToAllResults();
            }
        } else if (event.key === 'Escape') {
            onOpenChange(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="top-[14%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-2xl [&>button]:hidden">
                <DialogTitle className="sr-only">Global Search</DialogTitle>
                <DialogDescription className="sr-only">
                    Search across accessible AgroProfiler records and modules.
                </DialogDescription>

                {/* Search Input Header */}
                <div className="flex items-center gap-3 border-b border-border px-4">
                    <Search className="size-4 shrink-0 text-muted-foreground" />
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Search farmers, farms, commodities, distributions, tasks, locations..."
                        className="h-14 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                        autoComplete="off"
                    />
                    {loading && <Loader2 className="size-4 shrink-0 animate-spin text-primary" />}
                    {query && !loading && (
                        <button
                            type="button"
                            onClick={() => {
                                setQuery('');
                                inputRef.current?.focus();
                            }}
                            className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            aria-label="Clear search"
                        >
                            <X className="size-4" />
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => onOpenChange(false)}
                        className="rounded-md border border-border bg-muted/50 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-muted"
                    >
                        ESC
                    </button>
                </div>

                {/* Live Results Container */}
                <div className="max-h-[420px] overflow-y-auto p-3">
                    {query.trim().length < 2 && (
                        <div className="py-10 text-center">
                            <Search className="mx-auto size-8 text-muted-foreground/40" />
                            <p className="mt-2.5 text-sm font-medium text-foreground">
                                Search across AgroProfiler
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Type at least 2 characters to search farmers, farms, commodities, tasks, reports, or barangays.
                            </p>
                        </div>
                    )}

                    {query.trim().length >= 2 && !loading && results.length === 0 && (
                        <div className="py-10 text-center">
                            <Search className="mx-auto size-8 text-muted-foreground/40" />
                            <p className="mt-2.5 text-sm font-medium text-foreground">No matching records found</p>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Try searching by full name, LFID, RSBSA number, FID, commodity, or barangay.
                            </p>
                        </div>
                    )}

                    {Object.entries(groupedResults).map(([category, items]) => {
                        const Icon = SEARCH_CATEGORY_ICONS[category] || Search;

                        return (
                            <div key={category} className="mb-3 last:mb-0">
                                <div className="flex items-center justify-between px-2.5 py-1.5">
                                    <div className="flex items-center gap-2">
                                        <Icon className="size-3.5 text-primary" />
                                        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                            {items[0].category_label}
                                        </span>
                                    </div>
                                    <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                                        {items.length}
                                    </span>
                                </div>

                                <div className="space-y-0.5">
                                    {items.map((result) => {
                                        const flatIndex = results.indexOf(result);
                                        const active = flatIndex === selectedIndex;

                                        return (
                                            <button
                                                key={`${category}-${result.id}`}
                                                ref={(el) => {
                                                    itemRefs.current[flatIndex] = el;
                                                }}
                                                type="button"
                                                onMouseEnter={() => setSelectedIndex(flatIndex)}
                                                onClick={() => navigateToResult(result)}
                                                className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                                                    active
                                                        ? 'bg-primary/10 text-foreground ring-1 ring-primary/25'
                                                        : 'hover:bg-accent/60'
                                                }`}
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center gap-2">
                                                        <p className="truncate text-sm font-medium text-foreground">
                                                            {result.title}
                                                        </p>
                                                        {result.badge && (
                                                            <span className="shrink-0 rounded-full border border-border bg-background px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                                                                {result.badge}
                                                            </span>
                                                        )}
                                                    </div>
                                                    {result.subtitle && (
                                                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                                            {result.subtitle}
                                                        </p>
                                                    )}
                                                </div>
                                                <ArrowRight
                                                    className={`size-4 shrink-0 transition-transform ${
                                                        active ? 'translate-x-0.5 text-primary' : 'text-muted-foreground/60'
                                                    }`}
                                                />
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Footer Action Bar */}
                <div className="flex items-center justify-between border-t border-border bg-muted/30 px-4 py-2.5 text-xs text-muted-foreground">
                    <div className="hidden items-center gap-3 sm:flex">
                        <span className="flex items-center gap-1">
                            <kbd className="rounded border border-border bg-background px-1.5 py-0.5 text-[10px]">↑↓</kbd>
                            Navigate
                        </span>
                        <span className="flex items-center gap-1">
                            <kbd className="rounded border border-border bg-background px-1.5 py-0.5 text-[10px]">↵</kbd>
                            Open
                        </span>
                    </div>

                    {query.trim().length >= 2 ? (
                        <button
                            type="button"
                            onClick={navigateToAllResults}
                            className="ml-auto flex items-center gap-1.5 font-medium text-primary transition-colors hover:underline"
                        >
                            <span>
                                View all results{totalMatches > 0 ? ` (${totalMatches})` : ''}
                            </span>
                            <ArrowRight className="size-3.5" />
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={navigateToAllResults}
                            className="ml-auto flex items-center gap-1.5 font-medium text-muted-foreground transition-colors hover:text-foreground"
                        >
                            <span>Open full search page</span>
                            <ArrowRight className="size-3.5" />
                        </button>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
