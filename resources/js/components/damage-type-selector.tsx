import { useEffect, useMemo, useState } from 'react';
import { type DamageType } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Check, ChevronLeft, ChevronRight, ChevronsUpDown, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DamageTypeSelectorProps {
    damageTypes: DamageType[];
    value: string;
    onChange: (damageTypeId: string) => void;
    placeholder?: string;
    id?: string;
    pageSize?: number;
}

export function DamageTypeSelector({
    damageTypes,
    value,
    onChange,
    placeholder = 'Select damage type...',
    id,
    pageSize = 8,
}: DamageTypeSelectorProps) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);

    const selectedType = useMemo(
        () => damageTypes.find((dt) => dt.damage_type_id.toString() === value) || null,
        [damageTypes, value],
    );

    const filteredTypes = useMemo(() => {
        const term = search.trim().toLowerCase();
        if (!term) return damageTypes;
        return damageTypes.filter(
            (dt) =>
                dt.damage_type_name?.toLowerCase().includes(term) ||
                dt.damage_category?.damage_category_name?.toLowerCase().includes(term),
        );
    }, [damageTypes, search]);

    const totalPages = Math.max(1, Math.ceil(filteredTypes.length / pageSize));

    useEffect(() => {
        setPage(1);
    }, [search]);

    useEffect(() => {
        if (page > totalPages) {
            setPage(totalPages);
        }
    }, [page, totalPages]);

    const paginatedTypes = useMemo(() => {
        const start = (page - 1) * pageSize;
        return filteredTypes.slice(start, start + pageSize);
    }, [filteredTypes, page, pageSize]);

    const startIndex = filteredTypes.length === 0 ? 0 : (page - 1) * pageSize + 1;
    const endIndex = Math.min(page * pageSize, filteredTypes.length);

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
                        {selectedType ? (
                            <>
                                <span className="font-medium">{selectedType.damage_type_name}</span>
                                {selectedType.damage_category?.damage_category_name ? (
                                    <span className="text-muted-foreground">
                                        {' '}
                                        ({selectedType.damage_category.damage_category_name})
                                    </span>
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
                        placeholder="Search by damage type or category..."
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
                    {paginatedTypes.length === 0 ? (
                        <div className="py-6 text-center text-xs text-muted-foreground">
                            No damage types found matching &ldquo;{search}&rdquo;.
                        </div>
                    ) : (
                        paginatedTypes.map((dt) => {
                            const isSelected = dt.damage_type_id.toString() === value;
                            return (
                                <button
                                    key={dt.damage_type_id}
                                    type="button"
                                    onClick={() => {
                                        onChange(dt.damage_type_id.toString());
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
                                        <div className="truncate font-medium">
                                            {dt.damage_type_name}
                                        </div>
                                        {dt.damage_category?.damage_category_name && (
                                            <div className="truncate text-[11px] text-muted-foreground">
                                                Category: {dt.damage_category.damage_category_name}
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
                        {startIndex}–{endIndex} of {filteredTypes.length}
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
