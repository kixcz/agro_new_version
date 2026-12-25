import { router } from '@inertiajs/react';
import {
    AlertTriangle,
    Calendar,
    Camera,
    CloudSun,
    ExternalLink,
    Image as ImageIcon,
    LayoutGrid,
    LineChart,
    List,
    Loader2,
    Package,
    Pencil,
    Plus,
    Search,
    Thermometer,
    Upload,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import {
    FarmerRecordDetailModal,
    type ProfileAuditLog,
    type RecordDetailConfig,
} from '@/components/farmer-record-detail-modal';

export interface ProfileLookups {
    distributionRecords: { id: number; distribution_name: string; release_date?: string }[];
    monitoringFolders: { id: number; folder_name: string }[];
    damageRecords: { id: number; name: string; damage_type_id?: number }[];
    damageTypes: { id: number; name: string }[];
}

function photoUrl(path?: string | null): string | null {
    if (!path) return null;
    if (path.startsWith('http') || path.startsWith('/storage/')) return path;
    return `/storage/${path}`;
}

function fmtDate(d?: string | null): string {
    if (!d) return '—';
    const dt = new Date(d);
    if (isNaN(dt.getTime())) return '—';
    return dt.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function ViewToggle({ viewMode, setViewMode }: { viewMode: 'grid' | 'list'; setViewMode: (m: 'grid' | 'list') => void }) {
    return (
        <div role="group" aria-label="View layout" className="inline-flex items-center rounded-lg border border-border bg-background p-0.5">
            <button
                type="button"
                aria-pressed={viewMode === 'grid'}
                onClick={() => setViewMode('grid')}
                className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors ${
                    viewMode === 'grid'
                        ? 'bg-primary text-primary-foreground shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                }`}
            >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Grid</span>
            </button>
            <button
                type="button"
                aria-pressed={viewMode === 'list'}
                onClick={() => setViewMode('list')}
                className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors ${
                    viewMode === 'list'
                        ? 'bg-primary text-primary-foreground shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                }`}
            >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
                <span>List</span>
            </button>
        </div>
    );
}

function ProofImageField({
    id,
    label,
    existingUrl,
    file,
    onChange,
}: {
    id: string;
    label: string;
    existingUrl: string | null;
    file: File | null;
    onChange: (file: File | null) => void;
}) {
    const [preview, setPreview] = useState<string | null>(null);

    useEffect(() => {
        if (!file) {
            setPreview(null);
            return;
        }
        const url = URL.createObjectURL(file);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [file]);

    return (
        <div className="space-y-1.5">
            <Label htmlFor={id} className="text-xs font-medium">
                {label}
            </Label>
            <div className="rounded-xl border border-dashed border-border/80 bg-muted/20 p-3">
                {preview ? (
                    <div className="relative overflow-hidden rounded-lg border border-border/60 bg-background">
                        <img src={preview} alt="Selected proof" className="mx-auto max-h-40 w-full object-contain" />
                        <Button
                            type="button"
                            variant="destructive"
                            size="icon"
                            className="absolute right-2 top-2 h-7 w-7 rounded-full"
                            onClick={() => onChange(null)}
                        >
                            <X className="h-3.5 w-3.5" />
                        </Button>
                    </div>
                ) : existingUrl ? (
                    <div className="space-y-2">
                        <img src={existingUrl} alt="Current proof" className="mx-auto max-h-36 w-full rounded-lg object-contain" />
                        <div className="flex justify-center">
                            <label
                                htmlFor={id}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted"
                            >
                                <Upload className="h-3.5 w-3.5 text-primary" />
                                Replace Photo Proof
                            </label>
                        </div>
                    </div>
                ) : (
                    <label htmlFor={id} className="flex cursor-pointer flex-col items-center gap-1 py-3 text-center">
                        <Camera className="h-5 w-5 text-primary" />
                        <span className="text-xs font-semibold text-foreground">Click to upload photo proof</span>
                        <span className="text-[11px] text-muted-foreground">JPG, PNG, or WEBP up to 5MB</span>
                    </label>
                )}
                <Input
                    id={id}
                    type="file"
                    accept="image/*"
                    onChange={(e) => onChange(e.target.files?.[0] || null)}
                    className="sr-only"
                />
            </div>
        </div>
    );
}

// ═════════════════════════════════════════════════════════════════════════════
// 1. ALLOCATIONS TAB
// ═════════════════════════════════════════════════════════════════════════════

export function FarmerAllocationsTab({
    farmerId,
    allocations,
    distributionRecords,
    auditLogs = [],
}: {
    farmerId: number;
    allocations: any[];
    distributionRecords: ProfileLookups['distributionRecords'];
    auditLogs?: ProfileAuditLog[];
}) {
    const [detailRecord, setDetailRecord] = useState<RecordDetailConfig | null>(null);
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [search, setSearch] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<any | null>(null);
    const [distRecordId, setDistRecordId] = useState('');
    const [quantity, setQuantity] = useState('');
    const [status, setStatus] = useState<'pending' | 'received'>('received');
    const [notes, setNotes] = useState('');
    const [photoFile, setPhotoFile] = useState<File | null>(null);
    const [saving, setSaving] = useState(false);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return allocations;
        return allocations.filter(
            (a) =>
                (a.distribution_name || '').toLowerCase().includes(q) ||
                (a.allocation_type || '').toLowerCase().includes(q) ||
                (a.program_name || '').toLowerCase().includes(q) ||
                (a.notes || '').toLowerCase().includes(q),
        );
    }, [allocations, search]);

    const openAdd = () => {
        setEditing(null);
        setDistRecordId(distributionRecords[0]?.id ? String(distributionRecords[0].id) : '');
        setQuantity('10');
        setStatus('received');
        setNotes('');
        setPhotoFile(null);
        setModalOpen(true);
    };

    const openEdit = (item: any) => {
        setEditing(item);
        setDistRecordId(item.distribution_record_id ? String(item.distribution_record_id) : '');
        setQuantity(String(item.quantity_allocated ?? ''));
        setStatus(item.status === 'pending' ? 'pending' : 'received');
        setNotes(item.notes || '');
        setPhotoFile(null);
        setModalOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!distRecordId || !quantity) return;
        const fd = new FormData();
        fd.append('distribution_record_id', distRecordId);
        fd.append('quantity_allocated', quantity);
        fd.append('status', status);
        fd.append('notes', notes.trim());
        if (photoFile) fd.append('photo_proof', photoFile);

        setSaving(true);
        if (editing) {
            fd.append('_method', 'PUT');
            router.post(route('admin.farmers.allocations.update', { farmer: farmerId, itemId: editing.id }), fd, {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
                onFinish: () => setSaving(false),
            });
        } else {
            router.post(route('admin.farmers.allocations.store', farmerId), fd, {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
                onFinish: () => setSaving(false),
            });
        }
    };

    return (
        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
            <div className="flex flex-col gap-3 border-b border-border/70 bg-muted/20 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
                        <Package className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                        <h2 className="text-base font-bold text-foreground">
                            Allocation History ({allocations.length})
                        </h2>
                        <p className="text-xs text-muted-foreground">
                            Released assistance packages, quantities, and photo proofs of receipt.
                        </p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <div className="relative w-52">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            aria-label="Search allocations"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search allocations..."
                            className="h-8 rounded-lg bg-background pl-8 text-xs"
                        />
                    </div>
                    <ViewToggle viewMode={viewMode} setViewMode={setViewMode} />
                    <Button type="button" size="sm" className="h-8 gap-1.5 rounded-lg text-xs font-semibold" onClick={openAdd}>
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Add Allocation
                    </Button>
                </div>
            </div>

            {filtered.length === 0 ? (
                <div className="py-14 text-center text-xs text-muted-foreground">No allocation records found.</div>
            ) : viewMode === 'grid' ? (
                <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
                    {filtered.map((a: any) => {
                        const img = photoUrl(a.photo_proof);
                        return (
                            <article
                                key={a.id}
                                onClick={() =>
                                    setDetailRecord({
                                        entityType: 'allocation',
                                        entityId: a.id,
                                        title: a.distribution_name || a.allocation_type || 'Allocation',
                                        subtitle: a.program_name || 'Program Allocation',
                                        badges: [{ label: a.status || 'received' }],
                                        photos: img ? [img] : [],
                                        fields: [
                                            { label: 'Distribution', value: a.distribution_name },
                                            { label: 'Allocation Type', value: a.allocation_type },
                                            { label: 'Program', value: a.program_name },
                                            { label: 'Quantity', value: `${a.quantity_allocated ?? 0} ${a.unit || ''}`.trim() },
                                            { label: 'Status', value: a.status },
                                            { label: 'Date', value: fmtDate(a.release_date || a.created_at) },
                                        ],
                                        notes: a.notes,
                                        onEdit: () => openEdit(a),
                                    })
                                }
                                className="flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-border/80 bg-card transition-all hover:border-primary/40 hover:shadow-sm"
                            >
                                <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-border/60 bg-muted/30">
                                    {img ? (
                                        <a href={img} target="_blank" rel="noopener noreferrer" className="block h-full w-full">
                                            <img src={img} alt={a.distribution_name} loading="lazy" className="h-full w-full object-cover" />
                                        </a>
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center text-muted-foreground/50">
                                            <ImageIcon className="h-7 w-7" />
                                        </div>
                                    )}
                                    <div className="absolute left-2.5 top-2.5">
                                        <Badge
                                            variant="outline"
                                            className={`rounded-full text-[10px] font-semibold capitalize backdrop-blur-xs ${
                                                a.status === 'received'
                                                    ? 'border-emerald-200 bg-emerald-50/95 text-emerald-700'
                                                    : 'border-amber-200 bg-amber-50/95 text-amber-700'
                                            }`}
                                        >
                                            {a.status}
                                        </Badge>
                                    </div>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="secondary"
                                        className="absolute right-2 top-2 h-7 gap-1 rounded-lg bg-background/90 px-2 text-[11px] shadow-xs backdrop-blur-xs"
                                        onClick={() => openEdit(a)}
                                    >
                                        <Pencil className="h-3 w-3 text-primary" />
                                        Edit
                                    </Button>
                                </div>
                                <div className="flex flex-1 flex-col gap-2 p-4 text-xs">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <h3 className="line-clamp-1 text-sm font-bold text-foreground">{a.distribution_name}</h3>
                                            <p className="mt-0.5 text-muted-foreground">
                                                {a.program_name} • {a.allocation_type}
                                            </p>
                                        </div>
                                        <div className="shrink-0 text-right">
                                            <span className="text-lg font-extrabold text-primary tabular-nums">
                                                {parseFloat(a.quantity_allocated || 0).toLocaleString()}
                                            </span>
                                            <p className="text-[10px] text-muted-foreground">{a.unit}</p>
                                        </div>
                                    </div>
                                    {a.notes && <p className="line-clamp-2 rounded-lg bg-muted/30 p-2 text-muted-foreground">{a.notes}</p>}
                                    <div className="mt-auto flex items-center justify-between pt-2 text-[11px] text-muted-foreground">
                                        <span className="inline-flex items-center gap-1">
                                            <Calendar className="h-3 w-3" />
                                            {fmtDate(a.release_date || a.created_at)}
                                        </span>
                                        {img && (
                                            <a href={img} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                                                Proof <ExternalLink className="h-3 w-3" />
                                            </a>
                                        )}
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-muted/40">
                                <TableHead className="pl-4 text-xs font-semibold uppercase text-muted-foreground">Proof</TableHead>
                                <TableHead className="text-xs font-semibold uppercase text-muted-foreground">Distribution</TableHead>
                                <TableHead className="text-xs font-semibold uppercase text-muted-foreground">Quantity</TableHead>
                                <TableHead className="text-xs font-semibold uppercase text-muted-foreground">Status</TableHead>
                                <TableHead className="text-xs font-semibold uppercase text-muted-foreground">Release Date</TableHead>
                                <TableHead className="pr-4 text-right text-xs font-semibold uppercase text-muted-foreground">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filtered.map((a: any) => {
                                const img = photoUrl(a.photo_proof);
                                return (
                                    <TableRow
                                        key={a.id}
                                        className="cursor-pointer hover:bg-muted/35"
                                        onClick={() =>
                                            setDetailRecord({
                                                entityType: 'allocation',
                                                entityId: a.id,
                                                title: a.distribution_name || a.allocation_type || 'Allocation',
                                                subtitle: a.program_name || 'Program Allocation',
                                                badges: [{ label: a.status || 'received' }],
                                                photos: img ? [img] : [],
                                                fields: [
                                                    { label: 'Distribution', value: a.distribution_name },
                                                    { label: 'Allocation Type', value: a.allocation_type },
                                                    { label: 'Program', value: a.program_name },
                                                    { label: 'Quantity', value: `${a.quantity_allocated ?? 0} ${a.unit || ''}`.trim() },
                                                    { label: 'Status', value: a.status },
                                                    { label: 'Date', value: fmtDate(a.release_date || a.created_at) },
                                                ],
                                                notes: a.notes,
                                                onEdit: () => openEdit(a),
                                            })
                                        }
                                    >
                                        <TableCell className="pl-4">
                                            {img ? (
                                                <a href={img} target="_blank" rel="noopener noreferrer" className="block h-10 w-10 overflow-hidden rounded-lg border border-border/70">
                                                    <img src={img} alt="Proof" className="h-full w-full object-cover" />
                                                </a>
                                            ) : (
                                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                                                    <ImageIcon className="h-4 w-4" />
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <p className="text-sm font-semibold text-foreground">{a.distribution_name}</p>
                                            <p className="text-xs text-muted-foreground">{a.program_name} • {a.allocation_type}</p>
                                        </TableCell>
                                        <TableCell className="font-bold text-primary tabular-nums">
                                            {parseFloat(a.quantity_allocated || 0).toLocaleString()} <span className="text-xs font-normal text-muted-foreground">{a.unit}</span>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className="rounded-full capitalize">{a.status}</Badge>
                                        </TableCell>
                                        <TableCell className="text-xs text-muted-foreground tabular-nums">{fmtDate(a.release_date || a.created_at)}</TableCell>
                                        <TableCell className="pr-4 text-right">
                                            <Button type="button" size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => openEdit(a)}>
                                                <Pencil className="h-3 w-3" /> Edit
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </div>
            )}

            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>{editing ? 'Edit Allocation' : 'Add Allocation'}</DialogTitle>
                        <DialogDescription>Record or update an assistance allocation and photo proof for this farmer.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="alloc_dist" className="text-xs font-medium">Distribution Record *</Label>
                            <Select value={distRecordId} onValueChange={setDistRecordId}>
                                <SelectTrigger id="alloc_dist" className="h-9 text-xs">
                                    <SelectValue placeholder="Select distribution..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {distributionRecords.map((r) => (
                                        <SelectItem key={r.id} value={String(r.id)}>
                                            {r.distribution_name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="alloc_qty" className="text-xs font-medium">Quantity *</Label>
                                <Input id="alloc_qty" type="number" step="0.01" min="0.01" required value={quantity} onChange={(e) => setQuantity(e.target.value)} className="h-9" />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="alloc_status" className="text-xs font-medium">Status *</Label>
                                <Select value={status} onValueChange={(v) => setStatus(v as 'pending' | 'received')}>
                                    <SelectTrigger id="alloc_status" className="h-9 text-xs">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="received">Received</SelectItem>
                                        <SelectItem value="pending">Pending</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <ProofImageField
                            id="alloc_proof_file"
                            label="Photo Proof of Receipt"
                            existingUrl={editing ? photoUrl(editing.photo_proof) : null}
                            file={photoFile}
                            onChange={setPhotoFile}
                        />
                        <div className="space-y-1.5">
                            <Label htmlFor="alloc_notes" className="text-xs font-medium">Notes</Label>
                            <Textarea id="alloc_notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="resize-none" />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</Button>
                            <Button type="submit" disabled={saving} className="gap-1.5">
                                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                                {editing ? 'Save Changes' : 'Add Allocation'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
            <FarmerRecordDetailModal
                open={!!detailRecord}
                onOpenChange={(open) => !open && setDetailRecord(null)}
                record={detailRecord}
                auditLogs={auditLogs}
            />
        </div>
    );
}

// ═════════════════════════════════════════════════════════════════════════════
// 2. CROP MONITORING TAB
// ═════════════════════════════════════════════════════════════════════════════

export function FarmerMonitoringTab({
    farmerId,
    farms,
    reports,
    monitoringFolders,
    auditLogs = [],
}: {
    farmerId: number;
    farms: any[];
    reports: any[];
    monitoringFolders: ProfileLookups['monitoringFolders'];
    auditLogs?: ProfileAuditLog[];
}) {
    const [detailRecord, setDetailRecord] = useState<RecordDetailConfig | null>(null);
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [search, setSearch] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<any | null>(null);
    const [folderId, setFolderId] = useState('');
    const [farmId, setFarmId] = useState('');
    const [itemName, setItemName] = useState('');
    const [cropStage, setCropStage] = useState('Vegetative');
    const [status, setStatus] = useState<'pending' | 'verified'>('verified');
    const [obsDate, setObsDate] = useState(new Date().toISOString().split('T')[0]);
    const [weather, setWeather] = useState('Sunny');
    const [temperature, setTemperature] = useState('');
    const [humidity, setHumidity] = useState('');
    const [description, setDescription] = useState('');
    const [mediaFile, setMediaFile] = useState<File | null>(null);
    const [saving, setSaving] = useState(false);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return reports;
        return reports.filter(
            (r) =>
                (r.item_name || '').toLowerCase().includes(q) ||
                (r.crop_stage || '').toLowerCase().includes(q) ||
                (r.folder_name || '').toLowerCase().includes(q) ||
                (r.description || '').toLowerCase().includes(q),
        );
    }, [reports, search]);

    const openAdd = () => {
        setEditing(null);
        setFolderId(monitoringFolders[0]?.id ? String(monitoringFolders[0].id) : '');
        setFarmId(farms[0]?.id ? String(farms[0].id) : '');
        setItemName('');
        setCropStage('Vegetative');
        setStatus('verified');
        setObsDate(new Date().toISOString().split('T')[0]);
        setWeather('Sunny');
        setTemperature('29.5');
        setHumidity('72');
        setDescription('');
        setMediaFile(null);
        setModalOpen(true);
    };

    const openEdit = (item: any) => {
        setEditing(item);
        setFolderId(item.folder_id ? String(item.folder_id) : '');
        setFarmId(item.farm_id ? String(item.farm_id) : '');
        setItemName(item.item_name || '');
        setCropStage(item.crop_stage || 'Field Inspection');
        setStatus(item.status === 'pending' ? 'pending' : 'verified');
        setObsDate(item.observation_date ? String(item.observation_date).slice(0, 10) : new Date().toISOString().split('T')[0]);
        setWeather(item.weather_condition || '');
        setTemperature(item.temperature != null ? String(item.temperature) : '');
        setHumidity(item.humidity != null ? String(item.humidity) : '');
        setDescription(item.description || '');
        setMediaFile(null);
        setModalOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!folderId || !itemName.trim()) return;
        const fd = new FormData();
        fd.append('folder_id', folderId);
        if (farmId) fd.append('farm_id', farmId);
        fd.append('item_name', itemName.trim());
        fd.append('crop_stage', cropStage.trim());
        fd.append('status', status);
        fd.append('observation_date', obsDate);
        fd.append('weather_condition', weather.trim());
        if (temperature) fd.append('temperature', temperature);
        if (humidity) fd.append('humidity', humidity);
        fd.append('description', description.trim());
        if (mediaFile) fd.append('media', mediaFile);

        setSaving(true);
        if (editing) {
            fd.append('_method', 'PUT');
            router.post(route('admin.farmers.monitoring.update', { farmer: farmerId, itemId: editing.id }), fd, {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
                onFinish: () => setSaving(false),
            });
        } else {
            router.post(route('admin.farmers.monitoring.store', farmerId), fd, {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
                onFinish: () => setSaving(false),
            });
        }
    };

    return (
        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
            <div className="flex flex-col gap-3 border-b border-border/70 bg-muted/20 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
                        <LineChart className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                        <h2 className="text-base font-bold text-foreground">
                            Crop Monitoring Reports ({reports.length})
                        </h2>
                        <p className="text-xs text-muted-foreground">
                            Field inspections, crop growth stages, weather observations, and photo evidence.
                        </p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <div className="relative w-52">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            aria-label="Search crop monitoring"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search monitoring..."
                            className="h-8 rounded-lg bg-background pl-8 text-xs"
                        />
                    </div>
                    <ViewToggle viewMode={viewMode} setViewMode={setViewMode} />
                    <Button type="button" size="sm" className="h-8 gap-1.5 rounded-lg text-xs font-semibold" onClick={openAdd}>
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Add Monitoring
                    </Button>
                </div>
            </div>

            {filtered.length === 0 ? (
                <div className="py-14 text-center text-xs text-muted-foreground">No crop monitoring entries found.</div>
            ) : viewMode === 'grid' ? (
                <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
                    {filtered.map((r: any) => {
                        const img = photoUrl(r.media_path);
                        return (
                            <article
                                key={r.id}
                                onClick={() =>
                                    setDetailRecord({
                                        entityType: 'monitoring',
                                        entityId: r.id,
                                        title: r.item_name || 'Crop Monitoring',
                                        subtitle: `${r.folder_name || 'Monitoring Folder'}${r.farm_fid ? ` • ${r.farm_fid}` : ''}`,
                                        badges: [
                                            { label: r.crop_stage || 'Inspection' },
                                            { label: r.status || 'verified' },
                                        ],
                                        photos: img ? [img] : [],
                                        fields: [
                                            { label: 'Observation', value: r.item_name },
                                            { label: 'Folder', value: r.folder_name },
                                            { label: 'Farm FID', value: r.farm_fid, mono: true },
                                            { label: 'Crop Stage', value: r.crop_stage },
                                            { label: 'Weather', value: r.weather_condition },
                                            { label: 'Temp / Humidity', value: [r.temperature != null ? `${r.temperature}°C` : null, r.humidity != null ? `${r.humidity}%` : null].filter(Boolean).join(' • ') },
                                            { label: 'Date', value: fmtDate(r.observation_date || r.created_at) },
                                            { label: 'Status', value: r.status },
                                        ],
                                        notes: r.description,
                                        onEdit: () => openEdit(r),
                                    })
                                }
                                className="flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-border/80 bg-card transition-all hover:border-primary/40 hover:shadow-sm"
                            >
                                <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-border/60 bg-muted/30">
                                    {img ? (
                                        <a href={img} target="_blank" rel="noopener noreferrer" className="block h-full w-full">
                                            <img src={img} alt={r.item_name} loading="lazy" className="h-full w-full object-cover" />
                                        </a>
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center text-muted-foreground/50">
                                            <ImageIcon className="h-7 w-7" />
                                        </div>
                                    )}
                                    <div className="absolute left-2.5 top-2.5 flex gap-1.5">
                                        <Badge variant="secondary" className="rounded-full bg-background/90 text-[10px] font-semibold backdrop-blur-xs">
                                            {r.crop_stage || 'Inspection'}
                                        </Badge>
                                    </div>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="secondary"
                                        className="absolute right-2 top-2 h-7 gap-1 rounded-lg bg-background/90 px-2 text-[11px] shadow-xs backdrop-blur-xs"
                                        onClick={() => openEdit(r)}
                                    >
                                        <Pencil className="h-3 w-3 text-primary" />
                                        Edit
                                    </Button>
                                </div>
                                <div className="flex flex-1 flex-col gap-2 p-4 text-xs">
                                    <div>
                                        <h3 className="line-clamp-1 text-sm font-bold text-foreground">{r.item_name}</h3>
                                        <p className="mt-0.5 text-muted-foreground">
                                            {r.folder_name} {r.farm_fid ? `• ${r.farm_fid}` : ''}
                                        </p>
                                    </div>
                                    {(r.weather_condition || r.temperature != null) && (
                                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                                            {r.weather_condition && (
                                                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5">
                                                    <CloudSun className="h-3 w-3 text-primary" />
                                                    {r.weather_condition}
                                                </span>
                                            )}
                                            {r.temperature != null && (
                                                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 tabular-nums">
                                                    <Thermometer className="h-3 w-3 text-amber-500" />
                                                    {r.temperature}°C
                                                </span>
                                            )}
                                        </div>
                                    )}
                                    {r.description && <p className="line-clamp-2 rounded-lg bg-muted/30 p-2 text-muted-foreground">{r.description}</p>}
                                    <div className="mt-auto flex items-center justify-between pt-2 text-[11px] text-muted-foreground">
                                        <span className="inline-flex items-center gap-1">
                                            <Calendar className="h-3 w-3" />
                                            {fmtDate(r.observation_date || r.created_at)}
                                        </span>
                                        <Badge variant="outline" className="rounded-full text-[10px] capitalize">{r.status || 'verified'}</Badge>
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-muted/40">
                                <TableHead className="pl-4 text-xs font-semibold uppercase text-muted-foreground">Photo</TableHead>
                                <TableHead className="text-xs font-semibold uppercase text-muted-foreground">Monitoring Entry</TableHead>
                                <TableHead className="text-xs font-semibold uppercase text-muted-foreground">Stage</TableHead>
                                <TableHead className="text-xs font-semibold uppercase text-muted-foreground">Weather</TableHead>
                                <TableHead className="text-xs font-semibold uppercase text-muted-foreground">Date</TableHead>
                                <TableHead className="pr-4 text-right text-xs font-semibold uppercase text-muted-foreground">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filtered.map((r: any) => {
                                const img = photoUrl(r.media_path);
                                return (
                                    <TableRow
                                        key={r.id}
                                        className="cursor-pointer hover:bg-muted/35"
                                        onClick={() =>
                                            setDetailRecord({
                                                entityType: 'monitoring',
                                                entityId: r.id,
                                                title: r.item_name || 'Crop Monitoring',
                                                subtitle: `${r.folder_name || 'Monitoring Folder'}${r.farm_fid ? ` • ${r.farm_fid}` : ''}`,
                                                badges: [
                                                    { label: r.crop_stage || 'Inspection' },
                                                    { label: r.status || 'verified' },
                                                ],
                                                photos: img ? [img] : [],
                                                fields: [
                                                    { label: 'Observation', value: r.item_name },
                                                    { label: 'Folder', value: r.folder_name },
                                                    { label: 'Farm FID', value: r.farm_fid, mono: true },
                                                    { label: 'Crop Stage', value: r.crop_stage },
                                                    { label: 'Weather', value: r.weather_condition },
                                                    { label: 'Temp / Humidity', value: [r.temperature != null ? `${r.temperature}°C` : null, r.humidity != null ? `${r.humidity}%` : null].filter(Boolean).join(' • ') },
                                                    { label: 'Date', value: fmtDate(r.observation_date || r.created_at) },
                                                    { label: 'Status', value: r.status },
                                                ],
                                                notes: r.description,
                                                onEdit: () => openEdit(r),
                                            })
                                        }
                                    >
                                        <TableCell className="pl-4">
                                            {img ? (
                                                <a href={img} target="_blank" rel="noopener noreferrer" className="block h-10 w-10 overflow-hidden rounded-lg border border-border/70">
                                                    <img src={img} alt="Monitoring" className="h-full w-full object-cover" />
                                                </a>
                                            ) : (
                                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                                                    <ImageIcon className="h-4 w-4" />
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <p className="text-sm font-semibold text-foreground">{r.item_name}</p>
                                            <p className="text-xs text-muted-foreground">{r.folder_name} {r.farm_fid ? `• ${r.farm_fid}` : ''}</p>
                                        </TableCell>
                                        <TableCell><Badge variant="secondary" className="rounded-full text-xs">{r.crop_stage || '—'}</Badge></TableCell>
                                        <TableCell className="text-xs text-muted-foreground">
                                            {[r.weather_condition, r.temperature != null ? `${r.temperature}°C` : null].filter(Boolean).join(' • ') || '—'}
                                        </TableCell>
                                        <TableCell className="text-xs text-muted-foreground tabular-nums">{fmtDate(r.observation_date || r.created_at)}</TableCell>
                                        <TableCell className="pr-4 text-right">
                                            <Button type="button" size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => openEdit(r)}>
                                                <Pencil className="h-3 w-3" /> Edit
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </div>
            )}

            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="flex max-h-[90vh] max-w-lg flex-col gap-0 overflow-hidden p-0">
                    <DialogHeader className="border-b border-border/70 px-6 py-4 text-left">
                        <DialogTitle>{editing ? 'Edit Crop Monitoring' : 'Add Crop Monitoring'}</DialogTitle>
                        <DialogDescription>Log field observation details and attach a photo proof.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
                        <div className="flex-1 space-y-3.5 overflow-y-auto px-6 py-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="mon_folder" className="text-xs font-medium">Folder *</Label>
                                    <Select value={folderId} onValueChange={setFolderId}>
                                        <SelectTrigger id="mon_folder" className="h-9 text-xs"><SelectValue placeholder="Folder..." /></SelectTrigger>
                                        <SelectContent>
                                            {monitoringFolders.map((f) => (
                                                <SelectItem key={f.id} value={String(f.id)}>{f.folder_name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="mon_farm" className="text-xs font-medium">Farm (FID)</Label>
                                    <Select value={farmId} onValueChange={setFarmId}>
                                        <SelectTrigger id="mon_farm" className="h-9 font-mono text-xs"><SelectValue placeholder="Select farm..." /></SelectTrigger>
                                        <SelectContent>
                                            {farms.map((f: any) => (
                                                <SelectItem key={f.id} value={String(f.id)}>{f.fid || `FARM-${f.id}`}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="mon_title" className="text-xs font-medium">Observation Title *</Label>
                                <Input id="mon_title" required value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="e.g., Rice (PSB Rc82) — Vegetative" className="h-9" />
                            </div>
                            <div className="grid grid-cols-3 gap-2.5">
                                <div className="space-y-1.5">
                                    <Label htmlFor="mon_stage" className="text-xs font-medium">Crop Stage</Label>
                                    <Input id="mon_stage" value={cropStage} onChange={(e) => setCropStage(e.target.value)} className="h-9 text-xs" />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="mon_date" className="text-xs font-medium">Date *</Label>
                                    <Input id="mon_date" type="date" required value={obsDate} onChange={(e) => setObsDate(e.target.value)} className="h-9 text-xs" />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="mon_status" className="text-xs font-medium">Status</Label>
                                    <Select value={status} onValueChange={(v) => setStatus(v as 'pending' | 'verified')}>
                                        <SelectTrigger id="mon_status" className="h-9 text-xs"><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="verified">Verified</SelectItem>
                                            <SelectItem value="pending">Pending</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <div className="grid grid-cols-3 gap-2.5">
                                <div className="space-y-1.5">
                                    <Label htmlFor="mon_weather" className="text-xs font-medium">Weather</Label>
                                    <Input id="mon_weather" value={weather} onChange={(e) => setWeather(e.target.value)} placeholder="Sunny" className="h-9 text-xs" />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="mon_temp" className="text-xs font-medium">Temp (°C)</Label>
                                    <Input id="mon_temp" type="number" step="0.1" value={temperature} onChange={(e) => setTemperature(e.target.value)} className="h-9 text-xs" />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="mon_hum" className="text-xs font-medium">Humidity (%)</Label>
                                    <Input id="mon_hum" type="number" step="1" value={humidity} onChange={(e) => setHumidity(e.target.value)} className="h-9 text-xs" />
                                </div>
                            </div>
                            <ProofImageField
                                id="mon_media_file"
                                label="Field Monitoring Photo"
                                existingUrl={editing ? photoUrl(editing.media_path) : null}
                                file={mediaFile}
                                onChange={setMediaFile}
                            />
                            <div className="space-y-1.5">
                                <Label htmlFor="mon_desc" className="text-xs font-medium">Observations / Notes</Label>
                                <Textarea id="mon_desc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="resize-none" />
                            </div>
                        </div>
                        <DialogFooter className="border-t border-border/70 bg-muted/20 px-6 py-3.5">
                            <Button type="button" variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</Button>
                            <Button type="submit" disabled={saving} className="gap-1.5">
                                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                                {editing ? 'Save Changes' : 'Add Monitoring'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
            <FarmerRecordDetailModal
                open={!!detailRecord}
                onOpenChange={(open) => !open && setDetailRecord(null)}
                record={detailRecord}
                auditLogs={auditLogs}
            />
        </div>
    );
}

function damagePhotos(d: any): string[] {
    const raw: string[] = [];
    if (Array.isArray(d?.photos)) {
        for (const p of d.photos) {
            if (typeof p === 'string' && p.trim()) raw.push(p);
        }
    }
    if (typeof d?.photo_path === 'string' && d.photo_path.trim() && !raw.includes(d.photo_path)) {
        raw.unshift(d.photo_path);
    }
    return raw;
}

function MultiProofImagesField({
    id,
    label,
    existingPaths,
    removedPaths,
    onToggleRemove,
    files,
    onAddFiles,
    onRemoveFile,
}: {
    id: string;
    label: string;
    existingPaths: string[];
    removedPaths: string[];
    onToggleRemove: (path: string) => void;
    files: File[];
    onAddFiles: (newFiles: File[]) => void;
    onRemoveFile: (index: number) => void;
}) {
    const [previews, setPreviews] = useState<string[]>([]);

    useEffect(() => {
        const urls = files.map((f) => URL.createObjectURL(f));
        setPreviews(urls);
        return () => urls.forEach((u) => URL.revokeObjectURL(u));
    }, [files]);

    const visibleExisting = existingPaths.filter((p) => !removedPaths.includes(p));

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <Label htmlFor={id} className="text-xs font-medium">
                    {label} ({visibleExisting.length + files.length})
                </Label>
                <span className="text-[11px] text-muted-foreground">Multiple photos supported</span>
            </div>
            <div className="space-y-3 rounded-xl border border-dashed border-border/80 bg-muted/20 p-3">
                {(visibleExisting.length > 0 || previews.length > 0) && (
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                        {visibleExisting.map((path) => {
                            const url = photoUrl(path);
                            return (
                                <div key={path} className="group relative aspect-square overflow-hidden rounded-lg border border-border/70 bg-background">
                                    {url && <img src={url} alt="Existing proof" className="h-full w-full object-cover" />}
                                    <button
                                        type="button"
                                        onClick={() => onToggleRemove(path)}
                                        title="Remove photo"
                                        className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-xs transition-opacity hover:bg-destructive/90"
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </div>
                            );
                        })}
                        {previews.map((url, idx) => (
                            <div key={`${url}-${idx}`} className="group relative aspect-square overflow-hidden rounded-lg border-2 border-primary/50 bg-background">
                                <img src={url} alt={`New proof ${idx + 1}`} className="h-full w-full object-cover" />
                                <span className="absolute bottom-1 left-1 rounded bg-primary/90 px-1 py-0.5 text-[9px] font-semibold text-primary-foreground">
                                    New
                                </span>
                                <button
                                    type="button"
                                    onClick={() => onRemoveFile(idx)}
                                    title="Remove selected photo"
                                    className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-xs hover:bg-destructive/90"
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </div>
                        ))}
                    </div>
                )}
                <label
                    htmlFor={id}
                    className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border/70 bg-background/60 py-3 text-center transition-colors hover:border-primary/50 hover:bg-background"
                >
                    <Upload className="h-4 w-4 text-primary" />
                    <span className="text-xs font-medium text-foreground">
                        {visibleExisting.length + files.length > 0 ? 'Add more photo proofs' : 'Click to upload photo proofs'}
                    </span>
                    <span className="text-[11px] text-muted-foreground">Select one or multiple images (JPG, PNG, WEBP up to 5MB each)</span>
                </label>
                <input
                    id={id}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                        const selected = Array.from(e.target.files || []);
                        if (selected.length > 0) onAddFiles(selected);
                        e.target.value = '';
                    }}
                />
            </div>
        </div>
    );
}

// ═════════════════════════════════════════════════════════════════════════════
// 3. CROP DAMAGE TAB
// ═════════════════════════════════════════════════════════════════════════════

export function FarmerDamageTab({
    farmerId,
    farms,
    damages,
    damageRecords,
    damageTypes,
    auditLogs = [],
}: {
    farmerId: number;
    farms: any[];
    damages: any[];
    damageRecords: ProfileLookups['damageRecords'];
    damageTypes: ProfileLookups['damageTypes'];
    auditLogs?: ProfileAuditLog[];
}) {
    const [detailRecord, setDetailRecord] = useState<RecordDetailConfig | null>(null);
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [search, setSearch] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<any | null>(null);
    const [recordId, setRecordId] = useState('');
    const [farmId, setFarmId] = useState('');
    const [commodity, setCommodity] = useState('');
    const [variety, setVariety] = useState('');
    const [damageTypeId, setDamageTypeId] = useState('');
    const [severity, setSeverity] = useState<'low' | 'medium' | 'high'>('medium');
    const [status, setStatus] = useState<'pending' | 'verified' | 'closed'>('verified');
    const [notes, setNotes] = useState('');
    const [photoFiles, setPhotoFiles] = useState<File[]>([]);
    const [existingPhotos, setExistingPhotos] = useState<string[]>([]);
    const [removedPhotos, setRemovedPhotos] = useState<string[]>([]);
    const [saving, setSaving] = useState(false);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return damages;
        return damages.filter(
            (d) =>
                (d.commodity_name || '').toLowerCase().includes(q) ||
                (d.variety_name || '').toLowerCase().includes(q) ||
                (d.damage_type || '').toLowerCase().includes(q) ||
                (d.notes || '').toLowerCase().includes(q),
        );
    }, [damages, search]);

    const openAdd = () => {
        setEditing(null);
        setRecordId(damageRecords[0]?.id ? String(damageRecords[0].id) : '');
        setFarmId(farms[0]?.id ? String(farms[0].id) : '');
        setCommodity('');
        setVariety('');
        setDamageTypeId(damageTypes[0]?.id ? String(damageTypes[0].id) : '');
        setSeverity('medium');
        setStatus('verified');
        setNotes('');
        setPhotoFiles([]);
        setExistingPhotos([]);
        setRemovedPhotos([]);
        setModalOpen(true);
    };

    const openEdit = (item: any) => {
        setEditing(item);
        setRecordId(item.damage_record_id ? String(item.damage_record_id) : '');
        setFarmId(item.farm_id ? String(item.farm_id) : farms[0]?.id ? String(farms[0].id) : '');
        setCommodity(item.commodity_name || '');
        setVariety(item.variety_name || '');
        setDamageTypeId(item.damage_type_id ? String(item.damage_type_id) : '');
        setSeverity((item.severity as 'low' | 'medium' | 'high') || 'medium');
        setStatus((item.status as 'pending' | 'verified' | 'closed') || 'verified');
        setNotes(item.notes || '');
        setPhotoFiles([]);
        setExistingPhotos(damagePhotos(item));
        setRemovedPhotos([]);
        setModalOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!recordId || !farmId || !commodity.trim() || !variety.trim() || !damageTypeId) return;
        const fd = new FormData();
        fd.append('crop_damage_record_id', recordId);
        fd.append('farm_id', farmId);
        fd.append('commodity_name', commodity.trim());
        fd.append('variety_name', variety.trim());
        fd.append('damage_type_id', damageTypeId);
        fd.append('damage_severity', severity);
        fd.append('status', status);
        fd.append('notes', notes.trim());
        photoFiles.forEach((f) => fd.append('photos[]', f));
        removedPhotos.forEach((p) => fd.append('remove_photos[]', p));

        setSaving(true);
        if (editing) {
            fd.append('_method', 'PUT');
            router.post(route('admin.farmers.damage.update', { farmer: farmerId, itemId: editing.id }), fd, {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
                onFinish: () => setSaving(false),
            });
        } else {
            router.post(route('admin.farmers.damage.store', farmerId), fd, {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
                onFinish: () => setSaving(false),
            });
        }
    };

    const severityStyle = (s?: string) =>
        s === 'high'
            ? 'border-red-200 bg-red-50/95 text-red-700'
            : s === 'medium'
              ? 'border-amber-200 bg-amber-50/95 text-amber-700'
              : 'border-emerald-200 bg-emerald-50/95 text-emerald-700';

    return (
        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
            <div className="flex flex-col gap-3 border-b border-border/70 bg-muted/20 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 ring-1 ring-rose-500/20 dark:text-rose-400">
                        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                        <h2 className="text-base font-bold text-foreground">
                            Crop Damage Reports ({damages.length})
                        </h2>
                        <p className="text-xs text-muted-foreground">
                            Reported crop damage incidents, severity classifications, and photo evidence.
                        </p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <div className="relative w-52">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            aria-label="Search crop damage"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search damage..."
                            className="h-8 rounded-lg bg-background pl-8 text-xs"
                        />
                    </div>
                    <ViewToggle viewMode={viewMode} setViewMode={setViewMode} />
                    {farms.length > 0 && (
                        <Button type="button" size="sm" className="h-8 gap-1.5 rounded-lg text-xs font-semibold" onClick={openAdd}>
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Add Damage
                        </Button>
                    )}
                </div>
            </div>

            {filtered.length === 0 ? (
                <div className="py-14 text-center text-xs text-muted-foreground">No crop damage incidents found.</div>
            ) : viewMode === 'grid' ? (
                <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
                    {filtered.map((d: any) => {
                        const paths = damagePhotos(d);
                        const urls = paths.map((p) => photoUrl(p)).filter(Boolean) as string[];
                        const img = urls[0] ?? null;
                        return (
                            <article
                                key={d.id}
                                onClick={() =>
                                    setDetailRecord({
                                        entityType: 'damage',
                                        entityId: d.id,
                                        title: `${d.commodity_name} — ${d.variety_name}`,
                                        subtitle: `${d.damage_type || 'Crop Damage'}${d.farm_fid ? ` • ${d.farm_fid}` : ''}`,
                                        badges: [
                                            { label: d.severity || 'medium' },
                                            { label: d.status || 'verified' },
                                        ],
                                        photos: urls,
                                        fields: [
                                            { label: 'Commodity', value: d.commodity_name },
                                            { label: 'Variety', value: d.variety_name },
                                            { label: 'Damage Type', value: d.damage_type },
                                            { label: 'Farm FID', value: d.farm_fid, mono: true },
                                            { label: 'Severity', value: d.severity },
                                            { label: 'Status', value: d.status },
                                            { label: 'Date Reported', value: fmtDate(d.date_reported || d.created_at) },
                                            { label: 'Damage Record', value: d.record_name },
                                        ],
                                        notes: d.notes,
                                        onEdit: () => openEdit(d),
                                    })
                                }
                                className="flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-border/80 bg-card transition-all hover:border-primary/40 hover:shadow-sm"
                            >
                                <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-border/60 bg-muted/30">
                                    {img ? (
                                        <a href={img} target="_blank" rel="noopener noreferrer" className="block h-full w-full">
                                            <img src={img} alt={d.commodity_name} loading="lazy" className="h-full w-full object-cover" />
                                        </a>
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center text-muted-foreground/50">
                                            <ImageIcon className="h-7 w-7" />
                                        </div>
                                    )}
                                    <div className="absolute left-2.5 top-2.5 flex gap-1.5">
                                        <Badge variant="outline" className={`rounded-full text-[10px] font-semibold capitalize backdrop-blur-xs ${severityStyle(d.severity)}`}>
                                            {d.severity}
                                        </Badge>
                                        <Badge variant="secondary" className="rounded-full bg-background/90 text-[10px] font-semibold capitalize backdrop-blur-xs">
                                            {d.status}
                                        </Badge>
                                    </div>
                                    {urls.length > 1 && (
                                        <Badge variant="secondary" className="absolute bottom-2 right-2 gap-1 rounded-full bg-background/90 text-[10px] font-semibold backdrop-blur-xs">
                                            <Camera className="h-3 w-3 text-primary" />
                                            {urls.length} photos
                                        </Badge>
                                    )}
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="secondary"
                                        className="absolute right-2 top-2 h-7 gap-1 rounded-lg bg-background/90 px-2 text-[11px] shadow-xs backdrop-blur-xs"
                                        onClick={() => openEdit(d)}
                                    >
                                        <Pencil className="h-3 w-3 text-primary" />
                                        Edit
                                    </Button>
                                </div>
                                {urls.length > 1 && (
                                    <div className="flex items-center gap-1.5 overflow-x-auto border-b border-border/60 bg-muted/20 px-3 py-2">
                                        {urls.map((u, idx) => (
                                            <a
                                                key={`${d.id}-thumb-${idx}`}
                                                href={u}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="h-9 w-9 shrink-0 overflow-hidden rounded-md border border-border/70 transition-opacity hover:opacity-80"
                                            >
                                                <img src={u} alt={`Proof ${idx + 1}`} className="h-full w-full object-cover" />
                                            </a>
                                        ))}
                                    </div>
                                )}
                                <div className="flex flex-1 flex-col gap-2 p-4 text-xs">
                                    <div>
                                        <h3 className="line-clamp-1 text-sm font-bold text-foreground">
                                            {d.commodity_name} — {d.variety_name}
                                        </h3>
                                        <p className="mt-0.5 text-muted-foreground">
                                            {d.damage_type} {d.farm_fid ? `• ${d.farm_fid}` : ''}
                                        </p>
                                    </div>
                                    {d.notes && <p className="line-clamp-2 rounded-lg bg-muted/30 p-2 text-muted-foreground">{d.notes}</p>}
                                    <div className="mt-auto flex items-center justify-between pt-2 text-[11px] text-muted-foreground">
                                        <span className="inline-flex items-center gap-1">
                                            <Calendar className="h-3 w-3" />
                                            {fmtDate(d.date_reported || d.created_at)}
                                        </span>
                                        {img && (
                                            <a href={img} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                                                {urls.length > 1 ? `${urls.length} Proofs` : 'Proof'} <ExternalLink className="h-3 w-3" />
                                            </a>
                                        )}
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-muted/40">
                                <TableHead className="pl-4 text-xs font-semibold uppercase text-muted-foreground">Proof</TableHead>
                                <TableHead className="text-xs font-semibold uppercase text-muted-foreground">Crop &amp; Variety</TableHead>
                                <TableHead className="text-xs font-semibold uppercase text-muted-foreground">Damage Type</TableHead>
                                <TableHead className="text-xs font-semibold uppercase text-muted-foreground">Severity</TableHead>
                                <TableHead className="text-xs font-semibold uppercase text-muted-foreground">Status</TableHead>
                                <TableHead className="text-xs font-semibold uppercase text-muted-foreground">Reported</TableHead>
                                <TableHead className="pr-4 text-right text-xs font-semibold uppercase text-muted-foreground">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filtered.map((d: any) => {
                                const urls = damagePhotos(d).map((p) => photoUrl(p)).filter(Boolean) as string[];
                                return (
                                    <TableRow
                                        key={d.id}
                                        className="cursor-pointer hover:bg-muted/35"
                                        onClick={() =>
                                            setDetailRecord({
                                                entityType: 'damage',
                                                entityId: d.id,
                                                title: `${d.commodity_name} — ${d.variety_name}`,
                                                subtitle: `${d.damage_type || 'Crop Damage'}${d.farm_fid ? ` • ${d.farm_fid}` : ''}`,
                                                badges: [
                                                    { label: d.severity || 'medium' },
                                                    { label: d.status || 'verified' },
                                                ],
                                                photos: urls,
                                                fields: [
                                                    { label: 'Commodity', value: d.commodity_name },
                                                    { label: 'Variety', value: d.variety_name },
                                                    { label: 'Damage Type', value: d.damage_type },
                                                    { label: 'Farm FID', value: d.farm_fid, mono: true },
                                                    { label: 'Severity', value: d.severity },
                                                    { label: 'Status', value: d.status },
                                                    { label: 'Date Reported', value: fmtDate(d.date_reported || d.created_at) },
                                                    { label: 'Damage Record', value: d.record_name },
                                                ],
                                                notes: d.notes,
                                                onEdit: () => openEdit(d),
                                            })
                                        }
                                    >
                                        <TableCell className="pl-4">
                                            {urls.length > 0 ? (
                                                <div className="flex items-center gap-1">
                                                    {urls.slice(0, 2).map((u, idx) => (
                                                        <a
                                                            key={`${d.id}-list-${idx}`}
                                                            href={u}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="block h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-border/70"
                                                        >
                                                            <img src={u} alt={`Damage ${idx + 1}`} className="h-full w-full object-cover" />
                                                        </a>
                                                    ))}
                                                    {urls.length > 2 && (
                                                        <span className="inline-flex h-10 min-w-8 items-center justify-center rounded-lg border border-border/70 bg-muted px-1.5 text-[11px] font-semibold text-muted-foreground">
                                                            +{urls.length - 2}
                                                        </span>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                                                    <ImageIcon className="h-4 w-4" />
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <p className="text-sm font-semibold text-foreground">{d.commodity_name}</p>
                                            <p className="text-xs text-muted-foreground">{d.variety_name} {d.farm_fid ? `• ${d.farm_fid}` : ''}</p>
                                        </TableCell>
                                        <TableCell className="text-xs">{d.damage_type}</TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className={`rounded-full text-xs capitalize ${severityStyle(d.severity)}`}>
                                                {d.severity}
                                            </Badge>
                                        </TableCell>
                                        <TableCell><Badge variant="secondary" className="rounded-full text-xs capitalize">{d.status}</Badge></TableCell>
                                        <TableCell className="text-xs text-muted-foreground tabular-nums">{fmtDate(d.date_reported || d.created_at)}</TableCell>
                                        <TableCell className="pr-4 text-right">
                                            <Button type="button" size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => openEdit(d)}>
                                                <Pencil className="h-3 w-3" /> Edit
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </div>
            )}

            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="flex max-h-[90vh] max-w-lg flex-col gap-0 overflow-hidden p-0">
                    <DialogHeader className="border-b border-border/70 px-6 py-4 text-left">
                        <DialogTitle>{editing ? 'Edit Crop Damage' : 'Add Crop Damage'}</DialogTitle>
                        <DialogDescription>Log or update a crop damage incident and supporting photo proof.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
                        <div className="flex-1 space-y-3.5 overflow-y-auto px-6 py-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="dmg_rec" className="text-xs font-medium">Damage Record *</Label>
                                    <Select value={recordId} onValueChange={setRecordId}>
                                        <SelectTrigger id="dmg_rec" className="h-9 text-xs"><SelectValue placeholder="Record..." /></SelectTrigger>
                                        <SelectContent>
                                            {damageRecords.map((r) => (
                                                <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="dmg_farm" className="text-xs font-medium">Farm (FID) *</Label>
                                    <Select value={farmId} onValueChange={setFarmId}>
                                        <SelectTrigger id="dmg_farm" className="h-9 font-mono text-xs"><SelectValue placeholder="Farm..." /></SelectTrigger>
                                        <SelectContent>
                                            {farms.map((f: any) => (
                                                <SelectItem key={f.id} value={String(f.id)}>{f.fid || `FARM-${f.id}`}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="dmg_comm" className="text-xs font-medium">Commodity *</Label>
                                    <Input id="dmg_comm" required value={commodity} onChange={(e) => setCommodity(e.target.value)} placeholder="e.g., Rice" className="h-9" />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="dmg_var" className="text-xs font-medium">Variety *</Label>
                                    <Input id="dmg_var" required value={variety} onChange={(e) => setVariety(e.target.value)} placeholder="e.g., PSB Rc82" className="h-9" />
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="dmg_type" className="text-xs font-medium">Damage Type *</Label>
                                <Select value={damageTypeId} onValueChange={setDamageTypeId}>
                                    <SelectTrigger id="dmg_type" className="h-9 text-xs"><SelectValue placeholder="Select damage type..." /></SelectTrigger>
                                    <SelectContent>
                                        {damageTypes.map((t) => (
                                            <SelectItem key={t.id} value={String(t.id)}>{t.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="dmg_sev" className="text-xs font-medium">Severity *</Label>
                                    <Select value={severity} onValueChange={(v) => setSeverity(v as 'low' | 'medium' | 'high')}>
                                        <SelectTrigger id="dmg_sev" className="h-9 text-xs"><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="low">Low</SelectItem>
                                            <SelectItem value="medium">Medium</SelectItem>
                                            <SelectItem value="high">High</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="dmg_stat" className="text-xs font-medium">Status *</Label>
                                    <Select value={status} onValueChange={(v) => setStatus(v as 'pending' | 'verified' | 'closed')}>
                                        <SelectTrigger id="dmg_stat" className="h-9 text-xs"><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="pending">Pending</SelectItem>
                                            <SelectItem value="verified">Verified</SelectItem>
                                            <SelectItem value="closed">Closed</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <MultiProofImagesField
                                id="dmg_photo_files"
                                label="Damage Photo Proofs"
                                existingPaths={existingPhotos}
                                removedPaths={removedPhotos}
                                onToggleRemove={(path) => setRemovedPhotos((prev) => [...prev, path])}
                                files={photoFiles}
                                onAddFiles={(newFiles) => setPhotoFiles((prev) => [...prev, ...newFiles])}
                                onRemoveFile={(idx) => setPhotoFiles((prev) => prev.filter((_, i) => i !== idx))}
                            />
                            <div className="space-y-1.5">
                                <Label htmlFor="dmg_notes" className="text-xs font-medium">Notes &amp; Remarks</Label>
                                <Textarea id="dmg_notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="resize-none" />
                            </div>
                        </div>
                        <DialogFooter className="border-t border-border/70 bg-muted/20 px-6 py-3.5">
                            <Button type="button" variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</Button>
                            <Button type="submit" disabled={saving} className="gap-1.5">
                                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                                {editing ? 'Save Changes' : 'Add Damage'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <FarmerRecordDetailModal
                open={!!detailRecord}
                onOpenChange={(open) => !open && setDetailRecord(null)}
                record={detailRecord}
                auditLogs={auditLogs}
            />
        </div>
    );
}
