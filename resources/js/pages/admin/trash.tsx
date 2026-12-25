import { Head, router } from '@inertiajs/react';
import {
    AlertTriangle,
    Clock,
    Database,
    File,
    FileSpreadsheet,
    FileText,
    Folder,
    Image as ImageIcon,
    RotateCcw,
    Search,
    ShieldCheck,
    Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';

interface TrashItemRecord {
    id: number;
    deletion_batch_id: string;
    original_name: string;
    original_path: string | null;
    item_type: 'file' | 'folder' | string;
    mime_type: string | null;
    file_size: number | null;
    deleted_by_name: string;
    deleted_at: string | null;
    deleted_at_formatted: string | null;
    purge_at: string | null;
    purge_at_formatted: string | null;
    days_remaining: number;
}

interface TrashPageProps {
    trashItems: TrashItemRecord[];
    retentionDays: number;
    canEmptyTrash: boolean;
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Recycle Bin (Trash)', href: '/admin/trash' },
];

function formatBytes(bytes?: number | null): string {
    if (!bytes) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function ItemIcon({ item }: { item: TrashItemRecord }) {
    if (item.item_type === 'folder') {
        return <Folder className="h-5 w-5 text-amber-600 dark:text-amber-400" />;
    }
    if (item.item_type === 'record') {
        return <Database className="h-5 w-5 text-primary" />;
    }
    const mime = (item.mime_type || '').toLowerCase();
    if (mime.startsWith('image/')) return <ImageIcon className="h-5 w-5 text-sky-600 dark:text-sky-400" />;
    if (mime === 'application/pdf') return <FileText className="h-5 w-5 text-rose-600 dark:text-rose-400" />;
    if (mime.includes('spreadsheet') || mime.includes('excel') || mime.includes('csv')) {
        return <FileSpreadsheet className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />;
    }
    return <File className="h-5 w-5 text-blue-600 dark:text-blue-400" />;
}

export default function TrashPage({ trashItems, retentionDays = 30, canEmptyTrash = true }: TrashPageProps) {
    const [search, setSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState<'all' | 'file' | 'folder' | 'record'>('all');
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [confirmEmptyOpen, setConfirmEmptyOpen] = useState(false);
    const [confirmDeleteItem, setConfirmDeleteItem] = useState<TrashItemRecord | null>(null);
    const [busy, setBusy] = useState(false);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return trashItems.filter((item) => {
            if (typeFilter !== 'all' && item.item_type !== typeFilter) return false;
            if (!q) return true;
            return (
                item.original_name.toLowerCase().includes(q) ||
                (item.original_path || '').toLowerCase().includes(q) ||
                item.deleted_by_name.toLowerCase().includes(q)
            );
        });
    }, [trashItems, search, typeFilter]);

    const expiringSoonCount = useMemo(
        () => trashItems.filter((i) => i.days_remaining <= 7).length,
        [trashItems],
    );

    const totalSize = useMemo(
        () => trashItems.reduce((acc, i) => acc + (i.file_size || 0), 0),
        [trashItems],
    );

    const allFilteredSelected =
        filtered.length > 0 && filtered.every((item) => selectedIds.includes(item.id));

    const toggleSelectAll = () => {
        if (allFilteredSelected) {
            setSelectedIds([]);
        } else {
            setSelectedIds(filtered.map((i) => i.id));
        }
    };

    const toggleOne = (id: number) => {
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };

    const handleRestore = (item: TrashItemRecord) => {
        setBusy(true);
        router.post(
            route('admin.trash.restore', item.id),
            {},
            {
                preserveScroll: true,
                onFinish: () => setBusy(false),
            },
        );
    };

    const handlePermanentDelete = (item: TrashItemRecord) => {
        setBusy(true);
        router.delete(route('admin.trash.destroy', item.id), {
            preserveScroll: true,
            onSuccess: () => {
                setConfirmDeleteItem(null);
                setSelectedIds((prev) => prev.filter((x) => x !== item.id));
            },
            onFinish: () => setBusy(false),
        });
    };

    const handleBulkRestore = () => {
        if (selectedIds.length === 0) return;
        setBusy(true);
        router.post(
            route('admin.trash.bulk-restore'),
            { ids: selectedIds },
            {
                preserveScroll: true,
                onSuccess: () => setSelectedIds([]),
                onFinish: () => setBusy(false),
            },
        );
    };

    const handleBulkDelete = () => {
        if (selectedIds.length === 0) return;
        setBusy(true);
        router.post(
            route('admin.trash.bulk-destroy'),
            { ids: selectedIds },
            {
                preserveScroll: true,
                onSuccess: () => setSelectedIds([]),
                onFinish: () => setBusy(false),
            },
        );
    };

    const handleEmptyTrash = () => {
        setBusy(true);
        router.post(
            route('admin.trash.empty'),
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    setConfirmEmptyOpen(false);
                    setSelectedIds([]);
                },
                onFinish: () => setBusy(false),
            },
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Recycle Bin — Trash" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header Banner */}
                <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs md:p-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-start gap-3.5">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 ring-1 ring-rose-500/20 dark:text-rose-400">
                                <Trash2 className="h-6 w-6" />
                            </div>
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <h1 className="text-xl font-bold tracking-tight text-foreground">Recycle Bin (Trash)</h1>
                                    <Badge variant="secondary" className="rounded-full text-xs font-semibold">
                                        {retentionDays}-day retention
                                    </Badge>
                                </div>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                    Deleted files and folders are retained temporarily and automatically purged daily at 02:00 AM after {retentionDays} days.
                                </p>
                            </div>
                        </div>

                        {canEmptyTrash && trashItems.length > 0 && (
                            <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                className="h-9 gap-1.5 rounded-lg text-xs font-semibold"
                                disabled={busy}
                                onClick={() => setConfirmEmptyOpen(true)}
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                                Empty Trash ({trashItems.length})
                            </Button>
                        )}
                    </div>

                    {/* KPI Strip */}
                    <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
                        <div className="rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Deleted Items</p>
                            <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{trashItems.length}</p>
                        </div>
                        <div className="rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Expiring ≤ 7 Days</p>
                            <p className="mt-1 text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">{expiringSoonCount}</p>
                        </div>
                        <div className="rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Storage Held</p>
                            <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{formatBytes(totalSize)}</p>
                        </div>
                        <div className="rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Auto-Purge Schedule</p>
                            <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                                <ShieldCheck className="h-4 w-4" />
                                Daily · 02:00 AM
                            </p>
                        </div>
                    </div>
                </div>

                {/* Filter & Bulk Action Toolbar */}
                <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
                    <div className="flex flex-col gap-3 border-b border-border/70 bg-muted/20 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <div className="relative w-64">
                                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search deleted items or user..."
                                    className="h-8 rounded-lg bg-background pl-8 text-xs"
                                />
                            </div>
                            <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as 'all' | 'file' | 'folder' | 'record')}>
                                <SelectTrigger className="h-8 w-40 rounded-lg bg-background text-xs">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All types</SelectItem>
                                    <SelectItem value="file">Files only</SelectItem>
                                    <SelectItem value="folder">Folders only</SelectItem>
                                    <SelectItem value="record">Data records only</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {selectedIds.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-medium text-muted-foreground">
                                    {selectedIds.length} selected
                                </span>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    className="h-8 gap-1.5 text-xs"
                                    disabled={busy}
                                    onClick={handleBulkRestore}
                                >
                                    <RotateCcw className="h-3.5 w-3.5 text-primary" />
                                    Restore Selected
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="destructive"
                                    className="h-8 gap-1.5 text-xs"
                                    disabled={busy}
                                    onClick={handleBulkDelete}
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    Delete Permanently
                                </Button>
                            </div>
                        )}
                    </div>

                    {filtered.length === 0 ? (
                        <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                                <Trash2 className="h-6 w-6" />
                            </div>
                            <p className="text-sm font-semibold text-foreground">Trash is empty</p>
                            <p className="max-w-sm text-xs text-muted-foreground">
                                Deleted documents and folders will appear here and remain recoverable for {retentionDays} days.
                            </p>
                        </div>
                    ) : (
                        <div className="divide-y divide-border/70">
                            <div className="flex items-center gap-3 bg-muted/30 px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                <Checkbox checked={allFilteredSelected} onCheckedChange={toggleSelectAll} aria-label="Select all" />
                                <span className="flex-1">Item</span>
                                <span className="hidden sm:inline">Retention</span>
                                <span className="w-48 text-right">Actions</span>
                            </div>

                            {filtered.map((item) => {
                                const urgent = item.days_remaining <= 7;
                                return (
                                    <div
                                        key={item.id}
                                        className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-muted/20 sm:flex-row sm:items-center"
                                    >
                                        <div className="flex min-w-0 flex-1 items-start gap-3">
                                            <Checkbox
                                                checked={selectedIds.includes(item.id)}
                                                onCheckedChange={() => toggleOne(item.id)}
                                                aria-label={`Select ${item.original_name}`}
                                                className="mt-1"
                                            />
                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-muted/30">
                                                <ItemIcon item={item} />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <p className="truncate text-sm font-bold text-foreground">{item.original_name}</p>
                                                    <Badge variant="outline" className="rounded-full text-[10px] capitalize">
                                                        {item.item_type}
                                                    </Badge>
                                                    {item.file_size ? (
                                                        <span className="text-[11px] text-muted-foreground tabular-nums">
                                                            {formatBytes(item.file_size)}
                                                        </span>
                                                    ) : null}
                                                </div>
                                                {item.original_path && (
                                                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                                        Original location: {item.original_path}
                                                    </p>
                                                )}
                                                <p className="mt-0.5 text-[11px] text-muted-foreground">
                                                    Deleted by <strong className="text-foreground">{item.deleted_by_name}</strong> ·{' '}
                                                    {item.deleted_at_formatted}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between gap-3 sm:justify-end">
                                            <Badge
                                                variant="outline"
                                                className={`gap-1 rounded-full text-xs font-semibold tabular-nums ${
                                                    urgent
                                                        ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300'
                                                        : 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                                                }`}
                                            >
                                                <Clock className="h-3 w-3" />
                                                {item.days_remaining} {item.days_remaining === 1 ? 'day' : 'days'} left
                                            </Badge>

                                            <div className="flex items-center gap-1.5">
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    className="h-8 gap-1 text-xs"
                                                    disabled={busy}
                                                    onClick={() => handleRestore(item)}
                                                >
                                                    <RotateCcw className="h-3.5 w-3.5 text-primary" />
                                                    Restore
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="ghost"
                                                    className="h-8 gap-1 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                    disabled={busy}
                                                    onClick={() => setConfirmDeleteItem(item)}
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                    Delete permanently
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* Confirm Single Permanent Delete */}
            <Dialog open={!!confirmDeleteItem} onOpenChange={(o) => !o && setConfirmDeleteItem(null)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <div className="flex items-start gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                                <AlertTriangle className="h-5 w-5" />
                            </div>
                            <div>
                                <DialogTitle>Permanently Delete Item?</DialogTitle>
                                <DialogDescription className="mt-1 text-xs">
                                    <strong>{confirmDeleteItem?.original_name}</strong> will be permanently removed from storage and the database. This cannot be undone.
                                </DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>
                    <DialogFooter>
                        <Button type="button" variant="outline" size="sm" onClick={() => setConfirmDeleteItem(null)} disabled={busy}>
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            disabled={busy}
                            onClick={() => confirmDeleteItem && handlePermanentDelete(confirmDeleteItem)}
                        >
                            Delete Permanently
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Confirm Empty Trash */}
            <Dialog open={confirmEmptyOpen} onOpenChange={setConfirmEmptyOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <div className="flex items-start gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                                <AlertTriangle className="h-5 w-5" />
                            </div>
                            <div>
                                <DialogTitle>Empty Entire Recycle Bin?</DialogTitle>
                                <DialogDescription className="mt-1 text-xs">
                                    All <strong>{trashItems.length}</strong> item(s) in Trash will be permanently deleted from storage and database records. This action cannot be undone.
                                </DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>
                    <DialogFooter>
                        <Button type="button" variant="outline" size="sm" onClick={() => setConfirmEmptyOpen(false)} disabled={busy}>
                            Cancel
                        </Button>
                        <Button type="button" variant="destructive" size="sm" disabled={busy} onClick={handleEmptyTrash}>
                            Empty Trash Permanently
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
