import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type CropDamageRecord, type CropDamageRecordItem, type DamageType, type Farm } from '@/types';
import { Head, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    AlertTriangle,
    Archive,
    ArrowLeft,
    Calendar,
    CheckCircle2,
    Clock,
    ExternalLink,
    Eye,
    FileText,
    FolderOpen,
    History,
    Image as ImageIcon,
    LayoutGrid,
    List,
    Loader2,
    MapPin,
    MoreHorizontal,
    MoreVertical,
    Pencil,
    Plus,
    RotateCcw,
    Search,
    ShieldAlert,
    Sprout,
    Trash2,
    Upload,
    User,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CropDamageReportModal } from '@/components/crop-damage-report-modal';
import { FarmFidSelector } from '@/components/farm-fid-selector';
import { DamageTypeSelector } from '@/components/damage-type-selector';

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
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Crop Damage Records',
        href: '/admin/crop-damage-records',
    },
    {
        title: 'Record Details',
        href: '#',
    },
];

interface CropDamageRecordDetailProps {
    cropDamageRecord: CropDamageRecord;
    cropDamageRecordItems: CropDamageRecordItem[];
    farms?: Farm[];
    damageTypes?: DamageType[];
}

export default function CropDamageRecordDetail({
    cropDamageRecord,
    cropDamageRecordItems,
    farms = [],
    damageTypes = [],
}: CropDamageRecordDetailProps) {
    const { errors } = usePage<{ errors: Record<string, string> }>().props;
    const [searchTerm, setSearchTerm] = useState('');
    const [filterSeverity, setFilterSeverity] = useState<string>('all');
    const [filterStatus, setFilterStatus] = useState<string>('all');
    const [filterDamageType, setFilterDamageType] = useState<string>('all');
    const [filterCommodity, setFilterCommodity] = useState<string>('all');
    const [sortBy, setSortBy] = useState<string>('newest');
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [pageSize, setPageSize] = useState<number>(12);
    const [viewMode, setViewMode] = useState<'card' | 'list'>('list');
    const [isCreateItemModalOpen, setIsCreateItemModalOpen] = useState(false);
    const [isEditItemModalOpen, setIsEditItemModalOpen] = useState(false);
    const [isDeleteItemModalOpen, setIsDeleteItemModalOpen] = useState(false);
    const [isViewModalOpen, setIsViewModalOpen] = useState(false);
    const [isFormalReportOpen, setIsFormalReportOpen] = useState(false);
    const [formalReportTab, setFormalReportTab] = useState<'config' | 'history'>('config');
    const [selectedItem, setSelectedItem] = useState<CropDamageRecordItem | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [photoFiles, setPhotoFiles] = useState<File[]>([]);
    const [photoPreviewUrls, setPhotoPreviewUrls] = useState<string[]>([]);
    const [existingPhotos, setExistingPhotos] = useState<string[]>([]);
    const [removedPhotos, setRemovedPhotos] = useState<string[]>([]);
    const [activeViewPhotoIdx, setActiveViewPhotoIdx] = useState(0);
    const [itemFormData, setItemFormData] = useState({
        farm_id: '',
        commodity_name: '',
        variety_name: '',
        damage_type_id: cropDamageRecord.damage_type_id ? cropDamageRecord.damage_type_id.toString() : '',
        damage_severity: 'low' as 'low' | 'medium' | 'high',
        status: 'verified' as 'pending' | 'verified' | 'closed',
        notes: '',
    });

    const getItemPhotos = (item?: CropDamageRecordItem | null): string[] => {
        if (!item) return [];
        const raw: string[] = [];
        const photosArr = (item as unknown as { photos?: string[] | null }).photos;
        if (Array.isArray(photosArr)) {
            for (const p of photosArr) {
                if (typeof p === 'string' && p.trim()) raw.push(p);
            }
        }
        if (typeof item.photo_path === 'string' && item.photo_path.trim() && !raw.includes(item.photo_path)) {
            raw.unshift(item.photo_path);
        }
        return raw;
    };

    useEffect(() => {
        const urls = photoFiles.map((f) => URL.createObjectURL(f));
        setPhotoPreviewUrls(urls);
        return () => urls.forEach((u) => URL.revokeObjectURL(u));
    }, [photoFiles]);

    const resetFormData = () => {
        setPhotoFiles([]);
        setExistingPhotos([]);
        setRemovedPhotos([]);
        setItemFormData({
            farm_id: '',
            commodity_name: '',
            variety_name: '',
            damage_type_id: cropDamageRecord.damage_type_id ? cropDamageRecord.damage_type_id.toString() : '',
            damage_severity: 'low',
            status: 'verified',
            notes: '',
        });
    };

    const selectedFormFarm = farms.find((f) => f.id.toString() === itemFormData.farm_id) || null;

    const handleFarmSelect = (farmId: string) => {
        const farm = farms.find((f) => f.id.toString() === farmId);
        const parcels = farm?.farm_parcels || [];
        const primaryParcel =
            parcels.find((p) => (p as unknown as { commodity?: { name?: string }; variety?: { name?: string } }).commodity?.name || (p as unknown as { variety?: { name?: string } }).variety?.name) ||
            parcels[0];

        const parcelCommodity = (primaryParcel as unknown as { commodity?: { name?: string } })?.commodity?.name || '';
        const parcelVariety = (primaryParcel as unknown as { variety?: { name?: string } })?.variety?.name || '';

        setItemFormData((prev) => ({
            ...prev,
            farm_id: farmId,
            commodity_name: parcelCommodity || prev.commodity_name,
            variety_name: parcelVariety || prev.variety_name,
        }));
    };

    const getLoggedByName = (item: CropDamageRecordItem | null) => {
        if (!item?.logged_by_user) return '—';
        const fullName = `${item.logged_by_user.first_name ?? ''} ${item.logged_by_user.last_name ?? ''}`.trim();
        return fullName || item.logged_by_user.email || '—';
    };

    const getSeverityBadge = (severity?: string) => {
        switch (severity) {
            case 'high':
                return {
                    label: 'High',
                    className: 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300',
                    dotClassName: 'bg-red-500',
                };
            case 'medium':
                return {
                    label: 'Medium',
                    className: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300',
                    dotClassName: 'bg-amber-500',
                };
            case 'low':
                return {
                    label: 'Low',
                    className: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300',
                    dotClassName: 'bg-emerald-500',
                };
            default:
                return {
                    label: severity || 'N/A',
                    className: 'border-border bg-muted text-muted-foreground',
                    dotClassName: 'bg-muted-foreground',
                };
        }
    };

    const getStatusBadge = (status?: string) => {
        switch (status) {
            case 'verified':
                return {
                    label: 'Verified',
                    className: 'border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-900/60 dark:bg-purple-950/40 dark:text-purple-300',
                };
            case 'closed':
                return {
                    label: 'Closed',
                    className: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300',
                };
            case 'pending':
                return {
                    label: 'Pending',
                    className: 'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-300',
                };
            default:
                return {
                    label: status || 'N/A',
                    className: 'border-border bg-muted text-muted-foreground',
                };
        }
    };

    const kpiStats = useMemo(() => {
        let verified = 0;
        let pending = 0;
        let closed = 0;
        let highSeverity = 0;

        for (const item of cropDamageRecordItems) {
            if (item.status === 'verified') verified += 1;
            else if (item.status === 'pending') pending += 1;
            else if (item.status === 'closed') closed += 1;

            if (item.damage_severity === 'high') highSeverity += 1;
        }

        return {
            total: cropDamageRecordItems.length,
            verified,
            pending,
            closed,
            highSeverity,
        };
    }, [cropDamageRecordItems]);

    const hasActiveFilters =
        searchTerm.trim() !== '' ||
        filterSeverity !== 'all' ||
        filterStatus !== 'all' ||
        filterDamageType !== 'all' ||
        filterCommodity !== 'all';

    const clearFilters = () => {
        setSearchTerm('');
        setFilterSeverity('all');
        setFilterStatus('all');
        setFilterDamageType('all');
        setFilterCommodity('all');
        setSortBy('newest');
        setCurrentPage(1);
    };

    const toggleStatusFilter = (status: 'all' | 'verified' | 'pending' | 'closed') => {
        setFilterStatus((prev) => (prev === status ? 'all' : status));
    };

    const availableCommodities = useMemo(() => {
        const set = new Set<string>();
        cropDamageRecordItems.forEach((item) => {
            if (item.commodity_name?.trim()) set.add(item.commodity_name.trim());
        });
        return Array.from(set).sort((a, b) => a.localeCompare(b));
    }, [cropDamageRecordItems]);

    const availableDamageTypes = useMemo(() => {
        const map = new Map<string, string>();
        cropDamageRecordItems.forEach((item) => {
            const id = String(item.damage_type_id);
            const name = item.damage_type?.damage_type_name || `Type #${id}`;
            map.set(id, name);
        });
        return Array.from(map.entries())
            .map(([id, name]) => ({ id, name }))
            .sort((a, b) => a.name.localeCompare(b.name));
    }, [cropDamageRecordItems]);

    const filteredItems = useMemo(() => {
        const term = searchTerm.trim().toLowerCase();
        const filtered = cropDamageRecordItems.filter((item) => {
            const loggedByName = getLoggedByName(item).toLowerCase();
            const matchesSearch =
                term === '' ||
                item.commodity_name.toLowerCase().includes(term) ||
                item.variety_name.toLowerCase().includes(term) ||
                item.farm?.fid?.toLowerCase().includes(term) ||
                item.farm?.farm_name?.toLowerCase().includes(term) ||
                item.damage_type?.damage_type_name?.toLowerCase().includes(term) ||
                loggedByName.includes(term) ||
                item.notes?.toLowerCase().includes(term);

            const matchesSeverity = filterSeverity === 'all' || item.damage_severity === filterSeverity;
            const matchesStatus = filterStatus === 'all' || item.status === filterStatus;
            const matchesDamageType = filterDamageType === 'all' || String(item.damage_type_id) === filterDamageType;
            const matchesCommodity =
                filterCommodity === 'all' ||
                (item.commodity_name || '').trim().toLowerCase() === filterCommodity.toLowerCase();

            return matchesSearch && matchesSeverity && matchesStatus && matchesDamageType && matchesCommodity;
        });

        const sevRank: Record<string, number> = { high: 3, medium: 2, low: 1 };
        return [...filtered].sort((a, b) => {
            switch (sortBy) {
                case 'oldest':
                    return new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
                case 'severity_desc':
                    return (sevRank[b.damage_severity] || 0) - (sevRank[a.damage_severity] || 0);
                case 'severity_asc':
                    return (sevRank[a.damage_severity] || 0) - (sevRank[b.damage_severity] || 0);
                case 'commodity_asc':
                    return (a.commodity_name || '').localeCompare(b.commodity_name || '');
                case 'fid_asc':
                    return (a.farm?.fid || '').localeCompare(b.farm?.fid || '');
                case 'status_asc':
                    return (a.status || '').localeCompare(b.status || '');
                case 'newest':
                default:
                    return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
            }
        });
    }, [cropDamageRecordItems, searchTerm, filterSeverity, filterStatus, filterDamageType, filterCommodity, sortBy]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, filterSeverity, filterStatus, filterDamageType, filterCommodity, sortBy, pageSize]);

    const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
    const safePage = Math.min(currentPage, totalPages);
    const startIdx = (safePage - 1) * pageSize;
    const paginatedItems = useMemo(
        () => filteredItems.slice(startIdx, startIdx + pageSize),
        [filteredItems, startIdx, pageSize],
    );

    const handleCreateItem = () => {
        const formDataObj = new FormData();
        Object.entries(itemFormData).forEach(([key, value]) => {
            if (value !== null && value !== '') {
                formDataObj.append(key, value as string | Blob);
            }
        });
        photoFiles.forEach((file) => formDataObj.append('photos[]', file));

        setIsSubmitting(true);
        router.post(route('admin.crop-damage-record-items.store', cropDamageRecord.crop_damage_record_id), formDataObj, {
            onSuccess: () => {
                setIsCreateItemModalOpen(false);
                resetFormData();
            },
            onFinish: () => setIsSubmitting(false),
        });
    };

    const handleEditItem = () => {
        if (!selectedItem) return;
        
        const formDataObj = new FormData();
        formDataObj.append('_method', 'PUT');
        Object.entries(itemFormData).forEach(([key, value]) => {
            if (value !== null && value !== '') {
                formDataObj.append(key, value as string | Blob);
            }
        });
        photoFiles.forEach((file) => formDataObj.append('photos[]', file));
        removedPhotos.forEach((path) => formDataObj.append('remove_photos[]', path));

        setIsSubmitting(true);
        router.post(route('admin.crop-damage-record-items.update', selectedItem.crop_damage_record_item_id), formDataObj, {
            onSuccess: () => {
                setIsEditItemModalOpen(false);
                setSelectedItem(null);
                resetFormData();
            },
            onFinish: () => setIsSubmitting(false),
        });
    };

    const handleDeleteItem = () => {
        if (!selectedItem) return;
        
        router.delete(route('admin.crop-damage-record-items.destroy', selectedItem.crop_damage_record_item_id), {
            onSuccess: () => {
                setIsDeleteItemModalOpen(false);
                setSelectedItem(null);
            },
        });
    };

    const openEditItemModal = (item: CropDamageRecordItem) => {
        setSelectedItem(item);
        setPhotoFiles([]);
        setExistingPhotos(getItemPhotos(item));
        setRemovedPhotos([]);
        setItemFormData({
            farm_id: item.farm_id.toString(),
            commodity_name: item.commodity_name,
            variety_name: item.variety_name,
            damage_type_id: item.damage_type_id.toString(),
            damage_severity: item.damage_severity,
            status: item.status,
            notes: item.notes || '',
        });
        setIsEditItemModalOpen(true);
    };

    const openViewItemModal = (item: CropDamageRecordItem) => {
        setSelectedItem(item);
        setActiveViewPhotoIdx(0);
        setIsViewModalOpen(true);
    };

    const openDeleteItemModal = (item: CropDamageRecordItem) => {
        setSelectedItem(item);
        setIsDeleteItemModalOpen(true);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`${cropDamageRecord.name} - Items`} />
            
            <div className="flex h-full flex-1 flex-col gap-6 rounded-xl p-4 md:p-6">
                {/* Elevated Page Header & Bento KPI Strip */}
                <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs md:p-6">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="flex items-start gap-3.5">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
                                <FolderOpen className="h-6 w-6" aria-hidden="true" />
                            </div>
                            <div className="min-w-0 space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                                        {cropDamageRecord.name}
                                    </h1>
                                    {cropDamageRecord.damage_type?.damage_type_name && (
                                        <Badge variant="outline" className="rounded-full border-primary/25 bg-primary/5 px-2.5 py-0.5 text-xs font-semibold text-primary">
                                            {cropDamageRecord.damage_type.damage_type_name}
                                        </Badge>
                                    )}
                                    <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground tabular-nums">
                                        {kpiStats.total.toLocaleString()} {kpiStats.total === 1 ? 'Item' : 'Items'}
                                    </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                                    <span className="inline-flex items-center gap-1.5">
                                        <Calendar className="h-3.5 w-3.5 text-primary/70" aria-hidden="true" />
                                        Recorded {new Date(cropDamageRecord.recorded_date).toLocaleDateString(undefined, {
                                            year: 'numeric',
                                            month: 'short',
                                            day: 'numeric',
                                        })}
                                    </span>
                                    {kpiStats.highSeverity > 0 && (
                                        <span className="inline-flex items-center gap-1.5 font-medium text-red-600 dark:text-red-400">
                                            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                                            {kpiStats.highSeverity} high severity {kpiStats.highSeverity === 1 ? 'case' : 'cases'}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                className="h-9 gap-1.5 rounded-lg"
                                onClick={() => router.visit(route('admin.crop-damage-records'))}
                            >
                                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                                <span>Back</span>
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setFormalReportTab('history');
                                    setIsFormalReportOpen(true);
                                }}
                                className="h-9 gap-1.5 rounded-lg"
                            >
                                <History className="h-4 w-4" aria-hidden="true" />
                                <span>Audit History</span>
                            </Button>
                            <Button
                                size="sm"
                                onClick={() => {
                                    setFormalReportTab('config');
                                    setIsFormalReportOpen(true);
                                }}
                                className="h-9 gap-1.5 rounded-lg bg-[#003725] text-white shadow-2xs hover:bg-[#004d34]"
                            >
                                <FileText className="h-4 w-4" aria-hidden="true" />
                                <span>Formal Report</span>
                            </Button>
                            <Button
                                size="sm"
                                className="h-9 gap-1.5 rounded-lg font-semibold shadow-2xs"
                                onClick={() => {
                                    resetFormData();
                                    setIsCreateItemModalOpen(true);
                                }}
                            >
                                <Plus className="h-4 w-4" aria-hidden="true" />
                                <span>Add Item</span>
                            </Button>
                        </div>
                    </div>

                    {cropDamageRecord.notes && (
                        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-border/60 bg-muted/25 px-3.5 py-2.5">
                            <FileText className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                                {cropDamageRecord.notes}
                            </p>
                        </div>
                    )}

                    {/* Interactive Bento KPI Strip */}
                    <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border/60 pt-5 lg:grid-cols-4">
                        <button
                            type="button"
                            onClick={() => setFilterStatus('all')}
                            aria-pressed={filterStatus === 'all'}
                            className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-all ${
                                filterStatus === 'all'
                                    ? 'border-primary/40 bg-primary/5 ring-1 ring-primary/20'
                                    : 'border-border/70 bg-muted/25 hover:border-border hover:bg-muted/40'
                            }`}
                        >
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Total Items</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                                    {kpiStats.total.toLocaleString()}
                                </p>
                            </div>
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                <FolderOpen className="h-5 w-5" aria-hidden="true" />
                            </div>
                        </button>

                        <button
                            type="button"
                            onClick={() => toggleStatusFilter('verified')}
                            aria-pressed={filterStatus === 'verified'}
                            className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-all ${
                                filterStatus === 'verified'
                                    ? 'border-purple-400/60 bg-purple-500/10 ring-1 ring-purple-500/25'
                                    : 'border-border/70 bg-muted/25 hover:border-border hover:bg-muted/40'
                            }`}
                        >
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Verified</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-purple-600 dark:text-purple-400">
                                    {kpiStats.verified.toLocaleString()}
                                </p>
                            </div>
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
                                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                            </div>
                        </button>

                        <button
                            type="button"
                            onClick={() => toggleStatusFilter('pending')}
                            aria-pressed={filterStatus === 'pending'}
                            className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-all ${
                                filterStatus === 'pending'
                                    ? 'border-orange-400/60 bg-orange-500/10 ring-1 ring-orange-500/25'
                                    : 'border-border/70 bg-muted/25 hover:border-border hover:bg-muted/40'
                            }`}
                        >
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Pending</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-orange-600 dark:text-orange-400">
                                    {kpiStats.pending.toLocaleString()}
                                </p>
                            </div>
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400">
                                <Clock className="h-5 w-5" aria-hidden="true" />
                            </div>
                        </button>

                        <button
                            type="button"
                            onClick={() => toggleStatusFilter('closed')}
                            aria-pressed={filterStatus === 'closed'}
                            className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-all ${
                                filterStatus === 'closed'
                                    ? 'border-sky-400/60 bg-sky-500/10 ring-1 ring-sky-500/25'
                                    : 'border-border/70 bg-muted/25 hover:border-border hover:bg-muted/40'
                            }`}
                        >
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Closed</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-sky-600 dark:text-sky-400">
                                    {kpiStats.closed.toLocaleString()}
                                </p>
                            </div>
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
                                <Archive className="h-5 w-5" aria-hidden="true" />
                            </div>
                        </button>
                    </div>
                </div>

                <CropDamageReportModal
                    recordId={cropDamageRecord.crop_damage_record_id}
                    recordName={cropDamageRecord.name}
                    open={isFormalReportOpen}
                    onOpenChange={setIsFormalReportOpen}
                    defaultTab={formalReportTab}
                />

                {/* Main Unified Table / Grid Container */}
                <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
                    {/* Integrated Filter & View Toolbar */}
                    <div className="border-b border-border/70 bg-muted/20 p-4">
                        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                            <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                                <div className="relative sm:col-span-2">
                                    <Search
                                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                                        aria-hidden="true"
                                    />
                                    <Input
                                        aria-label="Search crop damage items"
                                        placeholder="Search farm FID, commodity, variety, reporter, or notes..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="h-9 rounded-lg bg-background pl-9 pr-8 text-xs"
                                    />
                                    {searchTerm && (
                                        <button
                                            type="button"
                                            onClick={() => setSearchTerm('')}
                                            aria-label="Clear search"
                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
                                        >
                                            <X className="h-3.5 w-3.5" />
                                        </button>
                                    )}
                                </div>
                                <Select value={filterSeverity} onValueChange={setFilterSeverity}>
                                    <SelectTrigger aria-label="Filter by severity" className="h-9 rounded-lg bg-background text-xs">
                                        <SelectValue placeholder="All Severities" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Severities</SelectItem>
                                        <SelectItem value="high">High Severity</SelectItem>
                                        <SelectItem value="medium">Medium Severity</SelectItem>
                                        <SelectItem value="low">Low Severity</SelectItem>
                                    </SelectContent>
                                </Select>
                                <Select value={filterStatus} onValueChange={setFilterStatus}>
                                    <SelectTrigger aria-label="Filter by status" className="h-9 rounded-lg bg-background text-xs">
                                        <SelectValue placeholder="All Statuses" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Statuses</SelectItem>
                                        <SelectItem value="pending">Pending</SelectItem>
                                        <SelectItem value="verified">Verified</SelectItem>
                                        <SelectItem value="closed">Closed</SelectItem>
                                    </SelectContent>
                                </Select>
                                <Select value={filterDamageType} onValueChange={setFilterDamageType}>
                                    <SelectTrigger aria-label="Filter by damage type" className="h-9 rounded-lg bg-background text-xs">
                                        <SelectValue placeholder="All Damage Types" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Damage Types</SelectItem>
                                        {availableDamageTypes.map((dt) => (
                                            <SelectItem key={dt.id} value={dt.id}>
                                                {dt.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <Select value={filterCommodity} onValueChange={setFilterCommodity}>
                                    <SelectTrigger aria-label="Filter by commodity" className="h-9 rounded-lg bg-background text-xs">
                                        <SelectValue placeholder="All Commodities" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Commodities</SelectItem>
                                        {availableCommodities.map((c) => (
                                            <SelectItem key={c} value={c}>
                                                {c}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <Select value={sortBy} onValueChange={setSortBy}>
                                    <SelectTrigger aria-label="Sort items" className="h-9 rounded-lg bg-background text-xs">
                                        <SelectValue placeholder="Sort by" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="newest">Sort: Newest First</SelectItem>
                                        <SelectItem value="oldest">Sort: Oldest First</SelectItem>
                                        <SelectItem value="severity_desc">Sort: Severity (High → Low)</SelectItem>
                                        <SelectItem value="severity_asc">Sort: Severity (Low → High)</SelectItem>
                                        <SelectItem value="commodity_asc">Sort: Commodity (A → Z)</SelectItem>
                                        <SelectItem value="fid_asc">Sort: Farm FID (A → Z)</SelectItem>
                                        <SelectItem value="status_asc">Sort: Status (A → Z)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2.5 xl:justify-end">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-muted-foreground tabular-nums">
                                        Showing <span className="font-semibold text-foreground">{filteredItems.length}</span> of{' '}
                                        <span className="font-semibold text-foreground">{kpiStats.total}</span>
                                    </span>
                                    {hasActiveFilters && (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={clearFilters}
                                            className="h-8 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
                                        >
                                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                            Reset
                                        </Button>
                                    )}
                                </div>

                                <div
                                    role="group"
                                    aria-label="View layout"
                                    className="inline-flex w-fit items-center rounded-lg border border-border bg-background p-0.5"
                                >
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
                                    <button
                                        type="button"
                                        aria-pressed={viewMode === 'card'}
                                        onClick={() => setViewMode('card')}
                                        className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors ${
                                            viewMode === 'card'
                                                ? 'bg-primary text-primary-foreground shadow-2xs'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>Grid</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Card Grid View */}
                    {viewMode === 'card' && (
                        <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {filteredItems.length === 0 ? (
                                <div className="col-span-full flex flex-col items-center justify-center py-14 text-center">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                                        <FileText className="h-6 w-6" aria-hidden="true" />
                                    </div>
                                    <h2 className="mt-3 text-sm font-semibold text-foreground">
                                        {hasActiveFilters ? 'No matching items found' : 'No crop damage items yet'}
                                    </h2>
                                    <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                                        {hasActiveFilters
                                            ? 'Try adjusting your search keywords or clearing active severity and status filters.'
                                            : 'Log your first farm crop damage incident inside this record folder.'}
                                    </p>
                                    {hasActiveFilters ? (
                                        <Button size="sm" variant="outline" className="mt-4 gap-1.5" onClick={clearFilters}>
                                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                            Clear Filters
                                        </Button>
                                    ) : (
                                        <Button
                                            size="sm"
                                            className="mt-4 gap-1.5"
                                            onClick={() => {
                                                resetFormData();
                                                setIsCreateItemModalOpen(true);
                                            }}
                                        >
                                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                            Add First Item
                                        </Button>
                                    )}
                                </div>
                            ) : (
                                paginatedItems.map((item) => {
                                    const severity = getSeverityBadge(item.damage_severity);
                                    const status = getStatusBadge(item.status);
                                    return (
                                        <article
                                            key={item.crop_damage_record_item_id}
                                            className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-border/80 bg-card transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                                            onClick={() => openViewItemModal(item)}
                                        >
                                            {/* Media Preview Header */}
                                            <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-border/60 bg-muted/40">
                                                {item.photo_path ? (
                                                    <img
                                                        src={`/storage/${item.photo_path}`}
                                                        alt={`${item.commodity_name} ${item.variety_name} damage proof`}
                                                        loading="lazy"
                                                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                                                    />
                                                ) : (
                                                    <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-muted-foreground/70">
                                                        <ImageIcon className="h-8 w-8" aria-hidden="true" />
                                                        <span className="text-[11px] font-medium">No photo attached</span>
                                                    </div>
                                                )}
                                                {getItemPhotos(item).length > 1 && (
                                                    <Badge
                                                        variant="secondary"
                                                        className="pointer-events-none absolute bottom-2 right-2 gap-1 rounded-full bg-background/90 px-2 py-0.5 text-[10px] font-semibold shadow-2xs backdrop-blur-xs"
                                                    >
                                                        <ImageIcon className="h-3 w-3 text-primary" />
                                                        {getItemPhotos(item).length} photos
                                                    </Badge>
                                                )}
                                                <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
                                                    <Badge
                                                        variant="outline"
                                                        className={`${severity.className} gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-2xs backdrop-blur-xs`}
                                                    >
                                                        <span className={`h-1.5 w-1.5 rounded-full ${severity.dotClassName}`} aria-hidden="true" />
                                                        {severity.label}
                                                    </Badge>
                                                    <Badge
                                                        variant="outline"
                                                        className={`${status.className} rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-2xs backdrop-blur-xs`}
                                                    >
                                                        {status.label}
                                                    </Badge>
                                                </div>
                                            </div>

                                            {/* Card Body */}
                                            <div className="flex flex-1 flex-col p-4">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="min-w-0 flex-1">
                                                        <span className="inline-block rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
                                                            {item.farm?.fid || 'No FID'}
                                                        </span>
                                                        <h3 className="mt-1.5 line-clamp-1 text-sm font-bold text-foreground transition-colors group-hover:text-primary">
                                                            {item.commodity_name}
                                                            {item.variety_name ? ` — ${item.variety_name}` : ''}
                                                        </h3>
                                                        {item.farm?.farm_name && (
                                                            <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                                                                {item.farm.farm_name}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                                                    <Badge variant="outline" className="rounded-md text-[11px] font-medium">
                                                        {item.damage_type?.damage_type_name || `Type #${item.damage_type_id}`}
                                                    </Badge>
                                                </div>

                                                <div className="mt-3 flex-1 rounded-xl border border-border/60 bg-muted/25 p-2.5">
                                                    <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                                                        {item.notes || 'No field remarks recorded.'}
                                                    </p>
                                                </div>

                                                <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                                                    <span className="inline-flex min-w-0 items-center gap-1.5">
                                                        <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                                        <span className="truncate">{getLoggedByName(item)}</span>
                                                    </span>
                                                    <span className="shrink-0 tabular-nums">
                                                        {new Date(item.created_at).toLocaleDateString()}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Card Footer Actions */}
                                            <div className="flex items-center gap-2 border-t border-border/60 bg-muted/15 px-4 py-2.5">
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="secondary"
                                                    className="h-8 flex-1 gap-1.5 rounded-lg text-xs font-semibold"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        openViewItemModal(item);
                                                    }}
                                                >
                                                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                                    Details
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    className="h-8 gap-1 rounded-lg bg-background px-2.5 text-xs"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        openEditItemModal(item);
                                                    }}
                                                >
                                                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                                    Edit
                                                </Button>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="sm"
                                                            aria-label={`More actions for ${item.commodity_name}`}
                                                            className="h-8 w-8 shrink-0 rounded-lg p-0 text-muted-foreground hover:bg-muted hover:text-foreground"
                                                        >
                                                            <MoreVertical className="h-4 w-4" aria-hidden="true" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem onClick={() => openViewItemModal(item)}>
                                                            <Eye className="mr-2 h-4 w-4" />
                                                            View Details
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => openEditItemModal(item)}>
                                                            <Pencil className="mr-2 h-4 w-4" />
                                                            Edit Item
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem
                                                            onClick={() => openDeleteItemModal(item)}
                                                            className="text-destructive focus:text-destructive"
                                                        >
                                                            <Trash2 className="mr-2 h-4 w-4" />
                                                            Delete
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </article>
                                    );
                                })
                            )}
                        </div>
                    )}

                    {/* List Table View */}
                    {viewMode === 'list' && (
                        <div className="overflow-x-auto">
                            <Table>
                                <caption className="sr-only">
                                    Crop damage record items for {cropDamageRecord.name}
                                </caption>
                                <TableHeader>
                                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                                        <TableHead scope="col" className="w-[68px] pl-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                            Photo
                                        </TableHead>
                                        <TableHead scope="col" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                            Farm (FID)
                                        </TableHead>
                                        <TableHead scope="col" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                            Crop &amp; Variety
                                        </TableHead>
                                        <TableHead scope="col" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                            Damage Type
                                        </TableHead>
                                        <TableHead scope="col" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                            Severity
                                        </TableHead>
                                        <TableHead scope="col" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                            Status
                                        </TableHead>
                                        <TableHead scope="col" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                            Logged By
                                        </TableHead>
                                        <TableHead scope="col" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                            Notes
                                        </TableHead>
                                        <TableHead scope="col" className="w-[84px] pr-4 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                            Actions
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredItems.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={9} className="py-14 text-center">
                                                <div className="flex flex-col items-center justify-center">
                                                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                                                        <FileText className="h-5 w-5" aria-hidden="true" />
                                                    </div>
                                                    <p className="mt-3 text-sm font-semibold text-foreground">
                                                        {hasActiveFilters ? 'No matching items found' : 'No crop damage items yet'}
                                                    </p>
                                                    <p className="mt-1 text-xs text-muted-foreground">
                                                        {hasActiveFilters
                                                            ? 'Adjust your search or clear active filters to view all items.'
                                                            : 'Add your first item to this crop damage record folder.'}
                                                    </p>
                                                    {hasActiveFilters ? (
                                                        <Button size="sm" variant="outline" className="mt-3.5 gap-1.5" onClick={clearFilters}>
                                                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                                            Clear Filters
                                                        </Button>
                                                    ) : (
                                                        <Button
                                                            size="sm"
                                                            className="mt-3.5 gap-1.5"
                                                            onClick={() => {
                                                                resetFormData();
                                                                setIsCreateItemModalOpen(true);
                                                            }}
                                                        >
                                                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                            Add First Item
                                                        </Button>
                                                    )}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        paginatedItems.map((item) => {
                                            const severity = getSeverityBadge(item.damage_severity);
                                            const status = getStatusBadge(item.status);
                                            return (
                                                <TableRow
                                                    key={item.crop_damage_record_item_id}
                                                    className="group cursor-pointer transition-colors hover:bg-muted/40"
                                                    onClick={() => openViewItemModal(item)}
                                                >
                                                    <TableCell className="pl-4">
                                                        {item.photo_path ? (
                                                            <div className="relative h-11 w-11 overflow-hidden rounded-lg border border-border/60 bg-muted/40">
                                                                <img
                                                                    src={`/storage/${item.photo_path}`}
                                                                    alt={`${item.commodity_name} damage proof`}
                                                                    loading="lazy"
                                                                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                                                                />
                                                                {getItemPhotos(item).length > 1 && (
                                                                    <span className="absolute bottom-0 right-0 rounded-tl bg-black/75 px-1 text-[9px] font-bold text-white">
                                                                        +{getItemPhotos(item).length - 1}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-dashed border-border/70 bg-muted/40 text-muted-foreground">
                                                                <ImageIcon className="h-4 w-4" aria-hidden="true" />
                                                            </div>
                                                        )}
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="flex flex-col">
                                                            <span className="font-mono text-xs font-semibold text-foreground group-hover:text-primary">
                                                                {item.farm?.fid || 'No FID'}
                                                            </span>
                                                            {item.farm?.farm_name && (
                                                                <span className="max-w-[180px] truncate text-xs text-muted-foreground">
                                                                    {item.farm.farm_name}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="flex flex-col">
                                                            <span className="text-sm font-semibold text-foreground">
                                                                {item.commodity_name}
                                                            </span>
                                                            <span className="text-xs text-muted-foreground">
                                                                {item.variety_name || '—'}
                                                            </span>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant="outline" className="rounded-md font-medium">
                                                            {item.damage_type?.damage_type_name || `Type #${item.damage_type_id}`}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge
                                                            variant="outline"
                                                            className={`${severity.className} gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold`}
                                                        >
                                                            <span className={`h-1.5 w-1.5 rounded-full ${severity.dotClassName}`} aria-hidden="true" />
                                                            {severity.label}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge
                                                            variant="outline"
                                                            className={`${status.className} rounded-full px-2.5 py-0.5 text-xs font-semibold`}
                                                        >
                                                            {status.label}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="flex items-center gap-1.5 text-xs text-foreground">
                                                            <User className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                                                            <span className="max-w-[140px] truncate">{getLoggedByName(item)}</span>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="max-w-[200px]">
                                                        <span
                                                            title={item.notes || undefined}
                                                            className="block truncate text-xs text-muted-foreground"
                                                        >
                                                            {item.notes || '—'}
                                                        </span>
                                                    </TableCell>
                                                    <TableCell className="pr-4 text-right" onClick={(e) => e.stopPropagation()}>
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <Button
                                                                    type="button"
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    aria-label={`Actions for ${item.farm?.fid || item.commodity_name}`}
                                                                    className="h-8 w-8 rounded-lg p-0 text-muted-foreground hover:bg-muted hover:text-foreground"
                                                                >
                                                                    <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                                                                </Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="end">
                                                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                                <DropdownMenuSeparator />
                                                                <DropdownMenuItem onClick={() => openViewItemModal(item)}>
                                                                    <Eye className="mr-2 h-4 w-4" />
                                                                    View Details
                                                                </DropdownMenuItem>
                                                                <DropdownMenuItem onClick={() => openEditItemModal(item)}>
                                                                    <Pencil className="mr-2 h-4 w-4" />
                                                                    Edit Item
                                                                </DropdownMenuItem>
                                                                <DropdownMenuSeparator />
                                                                <DropdownMenuItem
                                                                    onClick={() => openDeleteItemModal(item)}
                                                                    className="text-destructive focus:text-destructive"
                                                                >
                                                                    <Trash2 className="mr-2 h-4 w-4" />
                                                                    Delete
                                                                </DropdownMenuItem>
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    )}

                    {/* Pagination Footer */}
                    {filteredItems.length > 0 && (
                        <div className="flex flex-col gap-3 border-t border-border/70 bg-muted/20 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                                <span className="tabular-nums">
                                    Showing <strong className="text-foreground">{startIdx + 1}</strong>–
                                    <strong className="text-foreground">{Math.min(startIdx + pageSize, filteredItems.length)}</strong> of{' '}
                                    <strong className="text-foreground">{filteredItems.length}</strong> entries
                                </span>
                                <div className="flex items-center gap-1.5">
                                    <span>Rows:</span>
                                    <Select value={String(pageSize)} onValueChange={(v) => setPageSize(Number(v))}>
                                        <SelectTrigger className="h-7 w-16 rounded-md bg-background text-xs">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="12">12</SelectItem>
                                            <SelectItem value="24">24</SelectItem>
                                            <SelectItem value="48">48</SelectItem>
                                            <SelectItem value="100">100</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="flex items-center gap-1.5">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-7 px-2 text-xs"
                                    disabled={safePage <= 1}
                                    onClick={() => setCurrentPage(1)}
                                >
                                    First
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-7 px-2.5 text-xs"
                                    disabled={safePage <= 1}
                                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                >
                                    Prev
                                </Button>
                                <span className="min-w-20 text-center text-xs font-medium tabular-nums text-foreground">
                                    Page {safePage} / {totalPages}
                                </span>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-7 px-2.5 text-xs"
                                    disabled={safePage >= totalPages}
                                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                >
                                    Next
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-7 px-2 text-xs"
                                    disabled={safePage >= totalPages}
                                    onClick={() => setCurrentPage(totalPages)}
                                >
                                    Last
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Create Item Modal */}
            <Dialog open={isCreateItemModalOpen} onOpenChange={setIsCreateItemModalOpen}>
                <DialogContent className="flex max-h-[90vh] max-w-2xl flex-col gap-0 overflow-hidden p-0">
                    {/* Branded Header */}
                    <DialogHeader className="border-b border-border/70 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent px-6 py-4 text-left">
                        <div className="flex items-center gap-3.5">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-white p-1.5 shadow-2xs dark:bg-slate-900">
                                <img
                                    src="/agroprofiler_logo.png"
                                    alt="AgroProfiler"
                                    className="h-full w-full object-contain"
                                />
                            </div>
                            <div className="min-w-0 flex-1">
                                <DialogTitle className="text-lg font-bold tracking-tight">
                                    Add Crop Damage Record Item
                                </DialogTitle>
                                <DialogDescription className="truncate text-xs text-muted-foreground">
                                    Log a new crop damage incident under <span className="font-medium text-foreground">{cropDamageRecord.name}</span>
                                </DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>

                    {/* Scrollable Form Body */}
                    <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                        {/* Photo Evidence Section */}
                        <div className="space-y-2.5">
                            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                <span className="inline-flex items-center gap-2">
                                    <ImageIcon className="h-3.5 w-3.5 text-primary" />
                                    <span>Photo Evidence ({photoFiles.length})</span>
                                </span>
                                <span className="text-[10px] font-normal normal-case text-muted-foreground">Multiple photos supported</span>
                            </div>
                            <div className="space-y-3 rounded-xl border border-dashed border-border/80 bg-muted/20 p-4 transition-colors hover:border-primary/40">
                                {photoPreviewUrls.length > 0 && (
                                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                                        {photoPreviewUrls.map((url, idx) => (
                                            <div key={`${url}-${idx}`} className="relative aspect-square overflow-hidden rounded-lg border border-border/60 bg-background">
                                                <img
                                                    src={url}
                                                    alt={`Selected damage proof ${idx + 1}`}
                                                    className="h-full w-full object-cover"
                                                />
                                                <Button
                                                    type="button"
                                                    variant="destructive"
                                                    size="icon"
                                                    className="absolute right-1 top-1 h-5 w-5 rounded-full shadow-sm"
                                                    onClick={() => setPhotoFiles((prev) => prev.filter((_, i) => i !== idx))}
                                                >
                                                    <X className="h-3 w-3" />
                                                </Button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                <label
                                    htmlFor="photo"
                                    className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border/70 bg-background/60 py-3 text-center transition-colors hover:border-primary/50 hover:bg-background"
                                >
                                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary">
                                        <Upload className="h-4 w-4" />
                                    </div>
                                    <div className="space-y-0.5">
                                        <p className="text-xs font-medium text-foreground">
                                            {photoFiles.length > 0 ? 'Add more photo proofs' : 'Click to upload photo proofs'}
                                        </p>
                                        <p className="text-[11px] text-muted-foreground">Select one or multiple images (PNG, JPG, WEBP up to 5MB each)</p>
                                    </div>
                                </label>
                                <Input
                                    id="photo"
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    onChange={(e) => {
                                        const selected = Array.from(e.target.files || []);
                                        if (selected.length > 0) setPhotoFiles((prev) => [...prev, ...selected]);
                                        e.target.value = '';
                                    }}
                                    className="sr-only"
                                />
                            </div>
                            {(errors.photo || errors.photos) && <p className="text-xs text-destructive">{errors.photo || errors.photos}</p>}
                        </div>

                        <Separator />

                        {/* Farm & Crop Section */}
                        <div className="space-y-3.5">
                            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                <MapPin className="h-3.5 w-3.5 text-primary" />
                                <span>Farm &amp; Crop Details</span>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="farm_id" className="text-xs font-medium">
                                    Farm (FID) <span className="text-destructive">*</span>
                                </Label>
                                <FarmFidSelector
                                    id="farm_id"
                                    farms={farms}
                                    value={itemFormData.farm_id}
                                    onChange={handleFarmSelect}
                                    placeholder="Select farm by FID..."
                                />
                                {errors.farm_id && <p className="text-xs text-destructive">{errors.farm_id}</p>}
                            </div>

                            {selectedFormFarm && (
                                <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-xs space-y-2">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="font-semibold text-foreground">
                                            {selectedFormFarm.farm_name || 'Unnamed Farm'}
                                        </span>
                                        {selectedFormFarm.farmer?.lfid && (
                                            <Badge variant="secondary" className="font-mono text-[10px]">
                                                LFID: {selectedFormFarm.farmer.lfid}
                                            </Badge>
                                        )}
                                    </div>
                                    {selectedFormFarm.farm_parcels && selectedFormFarm.farm_parcels.length > 0 && (
                                        <div className="space-y-1.5">
                                            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                                                {selectedFormFarm.farm_parcels[0].barangay && (
                                                    <span>
                                                        Location: {selectedFormFarm.farm_parcels[0].barangay}
                                                        {selectedFormFarm.farm_parcels[0].city_municipality
                                                            ? `, ${selectedFormFarm.farm_parcels[0].city_municipality}`
                                                            : ''}
                                                    </span>
                                                )}
                                                {selectedFormFarm.farm_parcels[0].total_farm_area && (
                                                    <span>Area: {selectedFormFarm.farm_parcels[0].total_farm_area} ha</span>
                                                )}
                                                {selectedFormFarm.farm_parcels[0].farm_type && (
                                                    <span>Type: {selectedFormFarm.farm_parcels[0].farm_type}</span>
                                                )}
                                            </div>
                                            {selectedFormFarm.farm_parcels.length > 1 && (
                                                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                                    <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                                                        Parcels:
                                                    </span>
                                                    {selectedFormFarm.farm_parcels.map((parcel, idx) => {
                                                        const pCommodity = (parcel as unknown as { commodity?: { name?: string } }).commodity?.name || '';
                                                        const pVariety = (parcel as unknown as { variety?: { name?: string } }).variety?.name || '';
                                                        return (
                                                            <button
                                                                key={parcel.id}
                                                                type="button"
                                                                onClick={() =>
                                                                    setItemFormData((prev) => ({
                                                                        ...prev,
                                                                        commodity_name: pCommodity || prev.commodity_name,
                                                                        variety_name: pVariety || prev.variety_name,
                                                                    }))
                                                                }
                                                                className="rounded-md border border-border bg-background px-2 py-0.5 text-[11px] font-medium transition-colors hover:border-primary/50 hover:bg-primary/10"
                                                            >
                                                                {parcel.fpid || `Parcel #${idx + 1}`}
                                                                {pCommodity ? ` • ${pCommodity}` : ''}
                                                                {pVariety ? ` (${pVariety})` : ''}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="commodity_name" className="text-xs font-medium">
                                        Commodity <span className="text-destructive">*</span>
                                    </Label>
                                    <Input
                                        id="commodity_name"
                                        value={itemFormData.commodity_name}
                                        onChange={(e) => setItemFormData({ ...itemFormData, commodity_name: e.target.value })}
                                        placeholder="e.g., Rice, Corn, Banana"
                                        className="h-10"
                                    />
                                    {errors.commodity_name && <p className="text-xs text-destructive">{errors.commodity_name}</p>}
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="variety_name" className="text-xs font-medium">
                                        Variety <span className="text-destructive">*</span>
                                    </Label>
                                    <Input
                                        id="variety_name"
                                        value={itemFormData.variety_name}
                                        onChange={(e) => setItemFormData({ ...itemFormData, variety_name: e.target.value })}
                                        placeholder="e.g., PSB Rc82"
                                        className="h-10"
                                    />
                                    {errors.variety_name && <p className="text-xs text-destructive">{errors.variety_name}</p>}
                                </div>
                            </div>
                        </div>

                        <Separator />

                        {/* Damage Classification Section */}
                        <div className="space-y-3.5">
                            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                <ShieldAlert className="h-3.5 w-3.5 text-primary" />
                                <span>Damage Classification</span>
                            </div>

                            {cropDamageRecord.damage_type?.damage_type_name ? (
                                <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-3.5 py-2.5 text-xs">
                                    <span className="text-muted-foreground">Folder Damage Type</span>
                                    <Badge variant="secondary" className="font-semibold">
                                        {cropDamageRecord.damage_type.damage_type_name}
                                        {cropDamageRecord.damage_type.damage_category?.damage_category_name
                                            ? ` (${cropDamageRecord.damage_type.damage_category.damage_category_name})`
                                            : ''}
                                    </Badge>
                                </div>
                            ) : (
                                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                                    No damage type is assigned to this folder yet. Edit the folder first to set its crop damage type.
                                </p>
                            )}
                            {errors.damage_type_id && <p className="text-xs text-destructive">{errors.damage_type_id}</p>}

                            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="damage_severity" className="text-xs font-medium">
                                        Damage Severity <span className="text-destructive">*</span>
                                    </Label>
                                    <Select
                                        value={itemFormData.damage_severity}
                                        onValueChange={(val) => setItemFormData({ ...itemFormData, damage_severity: val as 'low' | 'medium' | 'high' })}
                                    >
                                        <SelectTrigger id="damage_severity" className="h-10">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="low">Low</SelectItem>
                                            <SelectItem value="medium">Medium</SelectItem>
                                            <SelectItem value="high">High</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    {errors.damage_severity && <p className="text-xs text-destructive">{errors.damage_severity}</p>}
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-xs font-medium">Status</Label>
                                    <div className="flex h-10 items-center justify-between rounded-md border border-purple-200 bg-purple-50/70 px-3 text-xs font-medium text-purple-800 dark:border-purple-900/60 dark:bg-purple-950/30 dark:text-purple-300">
                                        <span>Verified</span>
                                        <span className="text-[10px] opacity-80">Auto-set by Admin</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <Separator />

                        {/* Notes Section */}
                        <div className="space-y-1.5">
                            <Label htmlFor="notes" className="text-xs font-medium">
                                Notes &amp; Remarks
                            </Label>
                            <Textarea
                                id="notes"
                                value={itemFormData.notes}
                                onChange={(e) => setItemFormData({ ...itemFormData, notes: e.target.value })}
                                placeholder="Detailed field observations, estimated affected area, or remarks..."
                                rows={3}
                                className="resize-none"
                            />
                            {errors.notes && <p className="text-xs text-destructive">{errors.notes}</p>}
                        </div>
                    </div>

                    {/* Footer */}
                    <DialogFooter className="border-t border-border/70 bg-muted/20 px-6 py-3.5">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsCreateItemModalOpen(false)}
                            disabled={isSubmitting}
                        >
                            Cancel
                        </Button>
                        <Button type="button" onClick={handleCreateItem} disabled={isSubmitting} className="gap-2">
                            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                            {isSubmitting ? 'Saving...' : 'Add Item'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Edit Item Modal */}
            <Dialog open={isEditItemModalOpen} onOpenChange={setIsEditItemModalOpen}>
                <DialogContent className="flex max-h-[90vh] max-w-2xl flex-col gap-0 overflow-hidden p-0">
                    {/* Branded Header */}
                    <DialogHeader className="border-b border-border/70 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent px-6 py-4 text-left">
                        <div className="flex items-center gap-3.5">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-white p-1.5 shadow-2xs dark:bg-slate-900">
                                <img
                                    src="/agroprofiler_logo.png"
                                    alt="AgroProfiler"
                                    className="h-full w-full object-contain"
                                />
                            </div>
                            <div className="min-w-0 flex-1">
                                <DialogTitle className="text-lg font-bold tracking-tight">
                                    Edit Crop Damage Record Item
                                </DialogTitle>
                                <DialogDescription className="truncate text-xs text-muted-foreground">
                                    Update incident details for{' '}
                                    <span className="font-mono font-medium text-foreground">
                                        {selectedItem?.farm?.fid || 'Selected Farm'}
                                    </span>
                                </DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>

                    {/* Scrollable Form Body */}
                    <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                        {/* Photo Evidence Section */}
                        <div className="space-y-2.5">
                            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                <span className="inline-flex items-center gap-2">
                                    <ImageIcon className="h-3.5 w-3.5 text-primary" />
                                    <span>
                                        Photo Evidence ({existingPhotos.filter((p) => !removedPhotos.includes(p)).length + photoFiles.length})
                                    </span>
                                </span>
                                <span className="text-[10px] font-normal normal-case text-muted-foreground">Multiple photos supported</span>
                            </div>
                            <div className="space-y-3 rounded-xl border border-dashed border-border/80 bg-muted/20 p-4 transition-colors hover:border-primary/40">
                                {(existingPhotos.filter((p) => !removedPhotos.includes(p)).length > 0 || photoPreviewUrls.length > 0) && (
                                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                                        {existingPhotos
                                            .filter((p) => !removedPhotos.includes(p))
                                            .map((path) => (
                                                <div key={path} className="relative aspect-square overflow-hidden rounded-lg border border-border/60 bg-background">
                                                    <img
                                                        src={`/storage/${path}`}
                                                        alt="Current damage proof"
                                                        className="h-full w-full object-cover"
                                                    />
                                                    <Button
                                                        type="button"
                                                        variant="destructive"
                                                        size="icon"
                                                        className="absolute right-1 top-1 h-5 w-5 rounded-full shadow-sm"
                                                        onClick={() => setRemovedPhotos((prev) => [...prev, path])}
                                                    >
                                                        <X className="h-3 w-3" />
                                                    </Button>
                                                </div>
                                            ))}
                                        {photoPreviewUrls.map((url, idx) => (
                                            <div key={`${url}-${idx}`} className="relative aspect-square overflow-hidden rounded-lg border-2 border-primary/50 bg-background">
                                                <img
                                                    src={url}
                                                    alt={`New damage proof ${idx + 1}`}
                                                    className="h-full w-full object-cover"
                                                />
                                                <span className="absolute bottom-1 left-1 rounded bg-primary/90 px-1 py-0.5 text-[9px] font-semibold text-primary-foreground">
                                                    New
                                                </span>
                                                <Button
                                                    type="button"
                                                    variant="destructive"
                                                    size="icon"
                                                    className="absolute right-1 top-1 h-5 w-5 rounded-full shadow-sm"
                                                    onClick={() => setPhotoFiles((prev) => prev.filter((_, i) => i !== idx))}
                                                >
                                                    <X className="h-3 w-3" />
                                                </Button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                <label
                                    htmlFor="edit-photo"
                                    className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border/70 bg-background/60 py-3 text-center transition-colors hover:border-primary/50 hover:bg-background"
                                >
                                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary">
                                        <Upload className="h-4 w-4" />
                                    </div>
                                    <div className="space-y-0.5">
                                        <p className="text-xs font-medium text-foreground">Add more photo proofs</p>
                                        <p className="text-[11px] text-muted-foreground">Select one or multiple images (PNG, JPG, WEBP up to 5MB each)</p>
                                    </div>
                                </label>
                                <Input
                                    id="edit-photo"
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    onChange={(e) => {
                                        const selected = Array.from(e.target.files || []);
                                        if (selected.length > 0) setPhotoFiles((prev) => [...prev, ...selected]);
                                        e.target.value = '';
                                    }}
                                    className="sr-only"
                                />
                            </div>
                            {(errors.photo || errors.photos) && <p className="text-xs text-destructive">{errors.photo || errors.photos}</p>}
                        </div>

                        <Separator />

                        {/* Farm & Crop Section */}
                        <div className="space-y-3.5">
                            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                <MapPin className="h-3.5 w-3.5 text-primary" />
                                <span>Farm &amp; Crop Details</span>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="edit-farm_id" className="text-xs font-medium">
                                    Farm (FID) <span className="text-destructive">*</span>
                                </Label>
                                <FarmFidSelector
                                    id="edit-farm_id"
                                    farms={farms}
                                    value={itemFormData.farm_id}
                                    onChange={handleFarmSelect}
                                    placeholder="Select farm by FID..."
                                />
                                {errors.farm_id && <p className="text-xs text-destructive">{errors.farm_id}</p>}
                            </div>

                            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="edit-commodity_name" className="text-xs font-medium">
                                        Commodity <span className="text-destructive">*</span>
                                    </Label>
                                    <Input
                                        id="edit-commodity_name"
                                        value={itemFormData.commodity_name}
                                        onChange={(e) => setItemFormData({ ...itemFormData, commodity_name: e.target.value })}
                                        className="h-10"
                                    />
                                    {errors.commodity_name && <p className="text-xs text-destructive">{errors.commodity_name}</p>}
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="edit-variety_name" className="text-xs font-medium">
                                        Variety <span className="text-destructive">*</span>
                                    </Label>
                                    <Input
                                        id="edit-variety_name"
                                        value={itemFormData.variety_name}
                                        onChange={(e) => setItemFormData({ ...itemFormData, variety_name: e.target.value })}
                                        className="h-10"
                                    />
                                    {errors.variety_name && <p className="text-xs text-destructive">{errors.variety_name}</p>}
                                </div>
                            </div>
                        </div>

                        <Separator />

                        {/* Damage Classification Section */}
                        <div className="space-y-3.5">
                            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                <ShieldAlert className="h-3.5 w-3.5 text-primary" />
                                <span>Damage Classification</span>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="edit-damage_type_id" className="text-xs font-medium">
                                    Damage Type <span className="text-destructive">*</span>
                                </Label>
                                <DamageTypeSelector
                                    id="edit-damage_type_id"
                                    damageTypes={damageTypes}
                                    value={itemFormData.damage_type_id}
                                    onChange={(val) => setItemFormData({ ...itemFormData, damage_type_id: val })}
                                    placeholder="Select damage type..."
                                />
                                {errors.damage_type_id && <p className="text-xs text-destructive">{errors.damage_type_id}</p>}
                            </div>

                            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="edit-damage_severity" className="text-xs font-medium">
                                        Damage Severity <span className="text-destructive">*</span>
                                    </Label>
                                    <Select
                                        value={itemFormData.damage_severity}
                                        onValueChange={(val) => setItemFormData({ ...itemFormData, damage_severity: val as 'low' | 'medium' | 'high' })}
                                    >
                                        <SelectTrigger id="edit-damage_severity" className="h-10">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="low">Low</SelectItem>
                                            <SelectItem value="medium">Medium</SelectItem>
                                            <SelectItem value="high">High</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    {errors.damage_severity && <p className="text-xs text-destructive">{errors.damage_severity}</p>}
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="edit-status" className="text-xs font-medium">
                                        Status <span className="text-destructive">*</span>
                                    </Label>
                                    <Select
                                        value={itemFormData.status}
                                        onValueChange={(val) => setItemFormData({ ...itemFormData, status: val as 'pending' | 'verified' | 'closed' })}
                                    >
                                        <SelectTrigger id="edit-status" className="h-10">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="pending">Pending</SelectItem>
                                            <SelectItem value="verified">Verified</SelectItem>
                                            <SelectItem value="closed">Closed</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    {errors.status && <p className="text-xs text-destructive">{errors.status}</p>}
                                </div>
                            </div>
                        </div>

                        <Separator />

                        {/* Notes Section */}
                        <div className="space-y-1.5">
                            <Label htmlFor="edit-notes" className="text-xs font-medium">
                                Notes &amp; Remarks
                            </Label>
                            <Textarea
                                id="edit-notes"
                                value={itemFormData.notes}
                                onChange={(e) => setItemFormData({ ...itemFormData, notes: e.target.value })}
                                placeholder="Detailed field observations, estimated affected area, or remarks..."
                                rows={3}
                                className="resize-none"
                            />
                            {errors.notes && <p className="text-xs text-destructive">{errors.notes}</p>}
                        </div>
                    </div>

                    {/* Footer */}
                    <DialogFooter className="border-t border-border/70 bg-muted/20 px-6 py-3.5">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsEditItemModalOpen(false)}
                            disabled={isSubmitting}
                        >
                            Cancel
                        </Button>
                        <Button type="button" onClick={handleEditItem} disabled={isSubmitting} className="gap-2">
                            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Pencil className="h-4 w-4" />}
                            {isSubmitting ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* View Item Modal */}
            <Dialog open={isViewModalOpen} onOpenChange={setIsViewModalOpen}>
                <DialogContent className="flex max-h-[90vh] max-w-4xl flex-col gap-0 overflow-hidden p-0">
                    {/* Branded Header */}
                    <DialogHeader className="border-b border-border/70 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent px-6 py-4 text-left">
                        <div className="flex flex-wrap items-center justify-between gap-3 pr-6">
                            <div className="flex min-w-0 items-center gap-3.5">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-white p-1.5 shadow-2xs dark:bg-slate-900">
                                    <img
                                        src="/agroprofiler_logo.png"
                                        alt="AgroProfiler"
                                        className="h-full w-full object-contain"
                                    />
                                </div>
                                <div className="min-w-0">
                                    <DialogTitle className="truncate text-lg font-bold tracking-tight">
                                        {selectedItem?.commodity_name || 'Crop Damage Incident'}
                                        {selectedItem?.variety_name ? ` — ${selectedItem.variety_name}` : ''}
                                    </DialogTitle>
                                    <DialogDescription className="truncate text-xs text-muted-foreground">
                                        Farm FID:{' '}
                                        <span className="font-mono font-semibold text-foreground">
                                            {selectedItem?.farm?.fid || 'No FID'}
                                        </span>
                                        {selectedItem?.farm?.farm_name ? ` • ${selectedItem.farm.farm_name}` : ''}
                                    </DialogDescription>
                                </div>
                            </div>

                            {selectedItem && (
                                <div className="flex flex-wrap items-center gap-2">
                                    {(() => {
                                        const severity = getSeverityBadge(selectedItem.damage_severity);
                                        const status = getStatusBadge(selectedItem.status);
                                        return (
                                            <>
                                                <Badge
                                                    variant="outline"
                                                    className={`${severity.className} gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold`}
                                                >
                                                    <span className={`h-1.5 w-1.5 rounded-full ${severity.dotClassName}`} aria-hidden="true" />
                                                    {severity.label} Severity
                                                </Badge>
                                                <Badge
                                                    variant="outline"
                                                    className={`${status.className} rounded-full px-2.5 py-0.5 text-xs font-semibold`}
                                                >
                                                    {status.label}
                                                </Badge>
                                            </>
                                        );
                                    })()}
                                </div>
                            )}
                        </div>
                    </DialogHeader>

                    {/* Scrollable Split Body */}
                    <div className="flex-1 overflow-y-auto p-6">
                        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                            {/* Left Column: Photo Evidence + Record Metadata */}
                            <div className="space-y-4 lg:col-span-5">
                                {(() => {
                                    const viewPhotos = getItemPhotos(selectedItem);
                                    const activePhoto = viewPhotos[activeViewPhotoIdx] ?? viewPhotos[0] ?? null;
                                    return (
                                        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card">
                                            <div className="flex items-center justify-between border-b border-border/60 bg-muted/25 px-4 py-2.5">
                                                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                                    <ImageIcon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                                                    <span>Photo Evidence ({viewPhotos.length})</span>
                                                </div>
                                                {activePhoto && (
                                                    <a
                                                        href={`/storage/${activePhoto}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                                                    >
                                                        <span>Full size</span>
                                                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                                    </a>
                                                )}
                                            </div>
                                            <div className="space-y-2.5 p-3">
                                                {activePhoto ? (
                                                    <>
                                                        <div className="overflow-hidden rounded-xl border border-border/60 bg-muted/30">
                                                            <img
                                                                src={`/storage/${activePhoto}`}
                                                                alt={`${selectedItem?.commodity_name || 'Crop'} damage proof`}
                                                                className="mx-auto max-h-72 w-full object-contain"
                                                            />
                                                        </div>
                                                        {viewPhotos.length > 1 && (
                                                            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                                                                {viewPhotos.map((p, idx) => (
                                                                    <button
                                                                        key={`${p}-${idx}`}
                                                                        type="button"
                                                                        onClick={() => setActiveViewPhotoIdx(idx)}
                                                                        className={`h-12 w-12 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                                                                            idx === activeViewPhotoIdx
                                                                                ? 'border-primary ring-2 ring-primary/25'
                                                                                : 'border-border/70 opacity-75 hover:opacity-100'
                                                                        }`}
                                                                    >
                                                                        <img src={`/storage/${p}`} alt={`Proof ${idx + 1}`} className="h-full w-full object-cover" />
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </>
                                                ) : (
                                                    <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-muted/20 text-center">
                                                        <ImageIcon className="mb-2 h-9 w-9 text-muted-foreground/60" aria-hidden="true" />
                                                        <p className="text-xs font-medium text-muted-foreground">No photo uploaded</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })()}

                                <div className="rounded-2xl border border-border/80 bg-card p-4">
                                    <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                        <Calendar className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                                        <span>Audit Metadata</span>
                                    </div>
                                    <dl className="space-y-2.5 text-xs">
                                        <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-2">
                                            <dt className="text-muted-foreground">Logged By</dt>
                                            <dd className="inline-flex items-center gap-1.5 font-medium text-foreground">
                                                <User className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                                                <span>{getLoggedByName(selectedItem)}</span>
                                            </dd>
                                        </div>
                                        <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-2">
                                            <dt className="text-muted-foreground">Recorded At</dt>
                                            <dd className="font-medium text-foreground tabular-nums">
                                                {selectedItem ? new Date(selectedItem.created_at).toLocaleString() : 'N/A'}
                                            </dd>
                                        </div>
                                        <div className="flex items-center justify-between gap-2">
                                            <dt className="text-muted-foreground">Last Updated</dt>
                                            <dd className="font-medium text-foreground tabular-nums">
                                                {selectedItem ? new Date(selectedItem.updated_at).toLocaleString() : 'N/A'}
                                            </dd>
                                        </div>
                                    </dl>
                                </div>
                            </div>

                            {/* Right Column: Farm, Classification, Notes */}
                            <div className="space-y-4 lg:col-span-7">
                                {/* Farm & Crop Details */}
                                <div className="rounded-2xl border border-border/80 bg-card p-4">
                                    <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                        <Sprout className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                                        <span>Farm &amp; Crop Details</span>
                                    </div>
                                    <div className="space-y-3">
                                        <div className="rounded-xl border border-border/60 bg-muted/25 p-3">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <span className="font-mono text-sm font-semibold text-primary">
                                                    {selectedItem?.farm?.fid || 'No FID'}
                                                </span>
                                                {selectedItem?.farm?.farmer?.lfid && (
                                                    <Badge variant="secondary" className="font-mono text-[10px]">
                                                        LFID: {selectedItem.farm.farmer.lfid}
                                                    </Badge>
                                                )}
                                            </div>
                                            <p className="mt-1 text-sm font-medium text-foreground">
                                                {selectedItem?.farm?.farm_name || 'Unnamed Farm'}
                                            </p>
                                        </div>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2.5">
                                                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                                                    Commodity
                                                </p>
                                                <p className="mt-0.5 text-sm font-semibold text-foreground">
                                                    {selectedItem?.commodity_name || 'N/A'}
                                                </p>
                                            </div>
                                            <div className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2.5">
                                                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                                                    Variety
                                                </p>
                                                <p className="mt-0.5 text-sm font-semibold text-foreground">
                                                    {selectedItem?.variety_name || 'N/A'}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Damage Classification */}
                                <div className="rounded-2xl border border-border/80 bg-card p-4">
                                    <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                        <AlertCircle className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                                        <span>Damage Classification</span>
                                    </div>
                                    <div className="rounded-xl border border-border/60 bg-muted/25 p-3">
                                        <p className="text-sm font-semibold text-foreground">
                                            {selectedItem?.damage_type?.damage_type_name || `Type ID: ${selectedItem?.damage_type_id}`}
                                        </p>
                                        {selectedItem?.damage_type?.damage_category?.damage_category_name && (
                                            <p className="mt-0.5 text-xs text-muted-foreground">
                                                Category: {selectedItem.damage_type.damage_category.damage_category_name}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* Notes & Remarks */}
                                <div className="rounded-2xl border border-border/80 bg-card p-4">
                                    <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                        <FileText className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                                        <span>Notes &amp; Remarks</span>
                                    </div>
                                    <div className="rounded-xl border border-border/60 bg-muted/25 p-3.5">
                                        <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                                            {selectedItem?.notes || (
                                                <span className="italic text-muted-foreground">No remarks recorded for this incident.</span>
                                            )}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <DialogFooter className="flex-row items-center justify-between border-t border-border/70 bg-muted/20 px-6 py-3.5 sm:justify-between">
                        <Button
                            type="button"
                            variant="ghost"
                            className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => {
                                if (!selectedItem) return;
                                setIsViewModalOpen(false);
                                openDeleteItemModal(selectedItem);
                            }}
                        >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                            Delete
                        </Button>
                        <div className="flex items-center gap-2">
                            <Button type="button" variant="outline" onClick={() => setIsViewModalOpen(false)}>
                                Close
                            </Button>
                            <Button
                                type="button"
                                onClick={() => {
                                    if (!selectedItem) return;
                                    setIsViewModalOpen(false);
                                    openEditItemModal(selectedItem);
                                }}
                                className="gap-2"
                            >
                                <Pencil className="h-4 w-4" aria-hidden="true" />
                                Edit Item
                            </Button>
                        </div>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Modal */}
            <Dialog open={isDeleteItemModalOpen} onOpenChange={setIsDeleteItemModalOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <div className="flex items-start gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                            </div>
                            <div className="space-y-1">
                                <DialogTitle>Delete Crop Damage Item</DialogTitle>
                                <DialogDescription>
                                    Are you sure you want to delete this item? This action cannot be undone.
                                </DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>
                    {selectedItem && (
                        <div className="rounded-xl border border-border/70 bg-muted/30 p-3 text-xs">
                            <p className="font-semibold text-foreground">
                                {selectedItem.commodity_name}
                                {selectedItem.variety_name ? ` — ${selectedItem.variety_name}` : ''}
                            </p>
                            <p className="mt-0.5 font-mono text-muted-foreground">
                                FID: {selectedItem.farm?.fid || 'No FID'}
                                {selectedItem.farm?.farm_name ? ` • ${selectedItem.farm.farm_name}` : ''}
                            </p>
                        </div>
                    )}
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsDeleteItemModalOpen(false)}>
                            Cancel
                        </Button>
                        <Button variant="destructive" onClick={handleDeleteItem} className="gap-1.5">
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                            Delete Item
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
