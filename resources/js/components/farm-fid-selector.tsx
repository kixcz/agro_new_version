import { useEffect, useMemo, useState } from 'react';
import { type Farm } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Check, ChevronLeft, ChevronRight, ChevronsUpDown, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FarmFidSelectorProps {
    farms: Farm[];
    value: string;
    onChange: (farmId: string) => void;
    placeholder?: string;
    id?: string;
    pageSize?: number;
}

export function FarmFidSelector({
    farms,
    value,
    onChange,
    placeholder = 'Select farm by FID...',
    id,
    pageSize = 8,
}: FarmFidSelectorProps) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);

    const selectedFarm = useMemo(
        () => farms.find((farm) => farm.id.toString() === value) || null,
        [farms, value],
    );

    const filteredFarms = useMemo(() => {
        const term = search.trim().toLowerCase();
        if (!term) return farms;
        return farms.filter(
            (farm) =>
                farm.fid?.toLowerCase().includes(term) ||
                farm.farm_name?.toLowerCase().includes(term) ||
                farm.farmer?.lfid?.toLowerCase().includes(term),
        );
    }, [farms, search]);

    const totalPages = Math.max(1, Math.ceil(filteredFarms.length / pageSize));

    useEffect(() => {
        setPage(1);
    }, [search]);

    useEffect(() => {
        if (page > totalPages) {
            setPage(totalPages);
        }
    }, [page, totalPages]);

    const paginatedFarms = useMemo(() => {
        const start = (page - 1) * pageSize;
        return filteredFarms.slice(start, start + pageSize);
    }, [filteredFarms, page, pageSize]);

    const startIndex = filteredFarms.length === 0 ? 0 : (page - 1) * pageSize + 1;
    const endIndex = Math.min(page * pageSize, filteredFarms.length);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    id={id}
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className="h-10 w-full justify-between px-3 font-normal"
                >
                    <span className="truncate text-left">
                        {selectedFarm ? (
                            <>
                                <span className="font-mono font-semibold">{selectedFarm.fid || 'No FID'}</span>
                                {selectedFarm.farm_name ? (
                                    <span className="text-muted-foreground"> — {selectedFarm.farm_name}</span>
                                ) : null}
                            </>
                        ) : (
                            <span className="text-muted-foreground">{placeholder}</span>
                        )}
                    </span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent
                className="w-[var(--radix-popover-trigger-width)] p-0"
                align="start"
                onOpenAutoFocus={(e) => e.preventDefault()}
            >
                {/* Search Input */}
                <div className="flex items-center border-b border-border/70 px-3 py-2">
                    <Search className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" />
                    <Input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by FID, farm name, or LFID..."
                        className="h-8 border-0 bg-transparent px-0 text-xs shadow-none focus-visible:ring-0"
                        autoFocus
                    />
                    {search && (
                        <button
                            type="button"
                            onClick={() => setSearch('')}
                            className="ml-1 rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
                            aria-label="Clear search"
                        >
                            <X className="h-3.5 w-3.5" />
                        </button>
                    )}
                </div>

                {/* Options List */}
                <div className="max-h-60 overflow-y-auto p-1">
                    {paginatedFarms.length === 0 ? (
                        <div className="py-6 text-center text-xs text-muted-foreground">
                            No farms found matching &ldquo;{search}&rdquo;.
                        </div>
                    ) : (
                        paginatedFarms.map((farm) => {
                            const isSelected = farm.id.toString() === value;
                            return (
                                <button
                                    key={farm.id}
                                    type="button"
                                    onClick={() => {
                                        onChange(farm.id.toString());
                                        setOpen(false);
                                    }}
                                    className={cn(
                                        'flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs transition-colors hover:bg-accent hover:text-accent-foreground',
                                        isSelected && 'bg-primary/10 text-primary',
                                    )}
                                >
                                    <Check
                                        className={cn(
                                            'h-3.5 w-3.5 shrink-0',
                                            isSelected ? 'opacity-100' : 'opacity-0',
                                        )}
                                    />
                                    <div className="min-w-0 flex-1">
                                        <div className="truncate font-mono font-semibold">
                                            {farm.fid || 'No FID'}
                                        </div>
                                        {(farm.farm_name || farm.farmer?.lfid) && (
                                            <div className="truncate text-[11px] text-muted-foreground">
                                                {farm.farm_name || 'Unnamed Farm'}
                                                {farm.farmer?.lfid ? ` • LFID: ${farm.farmer.lfid}` : ''}
                                            </div>
                                        )}
                                    </div>
                                </button>
                            );
                        })
                    )}
                </div>

                {/* Pagination Footer */}
                <div className="flex items-center justify-between border-t border-border/70 bg-muted/25 px-3 py-2 text-[11px] text-muted-foreground">
                    <span>
                        {startIndex}–{endIndex} of {filteredFarms.length}
                    </span>
                    <div className="flex items-center gap-1">
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-6 w-6"
                            disabled={page <= 1}
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            aria-label="Previous page"
                        >
                            <ChevronLeft className="h-3.5 w-3.5" />
                        </Button>
                        <span className="px-1.5 font-medium tabular-nums text-foreground">
                            {page} / {totalPages}
                        </span>
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-6 w-6"
                            disabled={page >= totalPages}
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                            aria-label="Next page"
                        >
                            <ChevronRight className="h-3.5 w-3.5" />
                        </Button>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
}
