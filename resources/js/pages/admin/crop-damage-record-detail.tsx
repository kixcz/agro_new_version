import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type CropDamageRecord, type CropDamageRecordItem, type DamageType, type Farm } from '@/types';
import { Head, router, usePage } from '@inertiajs/react';
import { 
    ArrowLeft, 
    Calendar, 
    FileText, 
    Image as ImageIcon, 
    Trash2,
    Plus,
    MoreHorizontal,
    Search,
    Eye,
    Pencil,
    X,
    Upload,
    FolderOpen,
    LayoutGrid,
    List,
    Sprout,
    AlertCircle,
    History,
    Loader2,
    MapPin,
    ShieldAlert,
    User,
} from 'lucide-react';
import { useEffect, useState } from 'react';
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
import { KpiCard } from '@/components/agro-profiler/kpi-card';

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
    const [viewMode, setViewMode] = useState<'card' | 'list'>('list');
    const [isCreateItemModalOpen, setIsCreateItemModalOpen] = useState(false);
    const [isEditItemModalOpen, setIsEditItemModalOpen] = useState(false);
    const [isDeleteItemModalOpen, setIsDeleteItemModalOpen] = useState(false);
    const [isViewModalOpen, setIsViewModalOpen] = useState(false);
    const [isFormalReportOpen, setIsFormalReportOpen] = useState(false);
    const [formalReportTab, setFormalReportTab] = useState<'config' | 'history'>('config');
    const [selectedItem, setSelectedItem] = useState<CropDamageRecordItem | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
    const [itemFormData, setItemFormData] = useState({
        photo: null as File | null,
        farm_id: '',
        commodity_name: '',
        variety_name: '',
        damage_type_id: cropDamageRecord.damage_type_id ? cropDamageRecord.damage_type_id.toString() : '',
        damage_severity: 'low' as 'low' | 'medium' | 'high',
        status: 'verified' as 'pending' | 'verified' | 'closed',
        notes: '',
    });

    useEffect(() => {
        if (!itemFormData.photo) {
            setPhotoPreviewUrl(null);
            return;
        }
        const objectUrl = URL.createObjectURL(itemFormData.photo);
        setPhotoPreviewUrl(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [itemFormData.photo]);

    const resetFormData = () => {
        setItemFormData({
            photo: null,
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

    const filteredItems = cropDamageRecordItems.filter((item) => {
        const term = searchTerm.toLowerCase();
        const loggedByName = getLoggedByName(item).toLowerCase();
        const matchesSearch = searchTerm === '' || 
            item.commodity_name.toLowerCase().includes(term) ||
            item.variety_name.toLowerCase().includes(term) ||
            item.farm?.fid?.toLowerCase().includes(term) ||
            item.farm?.farm_name?.toLowerCase().includes(term) ||
            item.damage_type?.damage_type_name?.toLowerCase().includes(term) ||
            loggedByName.includes(term) ||
            item.notes?.toLowerCase().includes(term);
        
        const matchesSeverity = filterSeverity === 'all' || item.damage_severity === filterSeverity;
        const matchesStatus = filterStatus === 'all' || item.status === filterStatus;
        
        return matchesSearch && matchesSeverity && matchesStatus;
    });

    const handleCreateItem = () => {
        const formDataObj = new FormData();
        Object.entries(itemFormData).forEach(([key, value]) => {
            if (value !== null && value !== '') {
                formDataObj.append(key, value as string | Blob);
            }
        });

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
        setItemFormData({
            photo: null,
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
        setIsViewModalOpen(true);
    };

    const openDeleteItemModal = (item: CropDamageRecordItem) => {
        setSelectedItem(item);
        setIsDeleteItemModalOpen(true);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`${cropDamageRecord.name} - Items`} />
            
            <div className="flex h-full flex-1 flex-col gap-5 rounded-xl p-4 md:p-6">
                {/* Header */}
                <div className="space-y-1">
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="flex flex-wrap items-center gap-2.5">
                                <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{cropDamageRecord.name}</h1>
                                {cropDamageRecord.damage_type?.damage_type_name && (
                                    <Badge variant="outline" className="text-xs font-semibold">
                                        {cropDamageRecord.damage_type.damage_type_name}
                                    </Badge>
                                )}
                            </div>
                            <p className="mt-1 text-sm text-muted-foreground">
                                <span className="flex items-center gap-1">
                                    <Calendar className="h-4 w-4" />
                                    Recorded: {new Date(cropDamageRecord.recorded_date).toLocaleDateString()}
                                </span>
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <Button variant="outline" size="sm" onClick={() => router.visit(route('admin.crop-damage-records'))}>
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Back
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setFormalReportTab('history');
                                    setIsFormalReportOpen(true);
                                }}
                                className="gap-1.5"
                            >
                                <History className="h-4 w-4" />
                                Audit History
                            </Button>
                            <Button
                                size="sm"
                                onClick={() => {
                                    setFormalReportTab('config');
                                    setIsFormalReportOpen(true);
                                }}
                                className="gap-1.5 bg-[#003725] text-white hover:bg-[#004d34]"
                            >
                                <FileText className="h-4 w-4" />
                                Formal Report
                            </Button>
                            <Button
                                size="sm"
                                onClick={() => {
                                    resetFormData();
                                    setIsCreateItemModalOpen(true);
                                }}
                            >
                                <Plus className="mr-2 h-4 w-4" />
                                Add Item
                            </Button>
                        </div>
                    </div>

                    <CropDamageReportModal
                        recordId={cropDamageRecord.crop_damage_record_id}
                        recordName={cropDamageRecord.name}
                        open={isFormalReportOpen}
                        onOpenChange={setIsFormalReportOpen}
                        defaultTab={formalReportTab}
                    />
                    {cropDamageRecord.notes && (
                        <div className="glass-card rounded-2xl p-4 mt-3">
                            <p className="text-sm text-muted-foreground leading-relaxed">{cropDamageRecord.notes}</p>
                        </div>
                    )}
                </div>

                {/* KPI Cards */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <KpiCard label="Total Items" value={cropDamageRecordItems.length} icon={FolderOpen} />
                    <KpiCard label="Verified" value={cropDamageRecordItems.filter(i => i.status === 'verified').length} icon={Eye} />
                    <KpiCard label="Pending" value={cropDamageRecordItems.filter(i => i.status === 'pending').length} icon={AlertCircle} />
                    <KpiCard label="Closed" value={cropDamageRecordItems.filter(i => i.status === 'closed').length} icon={FileText} />
                </div>

                {/* Filters */}
                <div className="glass-card rounded-2xl p-4">
                    <div className="flex items-center justify-between gap-4">
                        <div className="grid gap-4 md:grid-cols-3 flex-1">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    placeholder="Search items..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="pl-9"
                                />
                            </div>
                            <Select value={filterSeverity} onValueChange={setFilterSeverity}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Filter by severity" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Severities</SelectItem>
                                    <SelectItem value="low">Low</SelectItem>
                                    <SelectItem value="medium">Medium</SelectItem>
                                    <SelectItem value="high">High</SelectItem>
                                </SelectContent>
                            </Select>
                            <Select value={filterStatus} onValueChange={setFilterStatus}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Filter by status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Statuses</SelectItem>
                                    <SelectItem value="pending">Pending</SelectItem>
                                    <SelectItem value="verified">Verified</SelectItem>
                                    <SelectItem value="closed">Closed</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        
                        <div className="flex items-center gap-2">
                            <Button
                                variant={viewMode === 'card' ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => setViewMode('card')}
                            >
                                <LayoutGrid className="h-4 w-4" />
                            </Button>
                            <Button
                                variant={viewMode === 'list' ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => setViewMode('list')}
                            >
                                <List className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Items Section */}
                {viewMode === 'card' && (
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {filteredItems.length === 0 ? (
                            <div className="col-span-full flex h-64 items-center justify-center">
                                <div className="glass-card rounded-2xl p-8 text-center">
                                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/20">
                                        <FileText className="h-6 w-6" />
                                    </div>
                                    <h3 className="mt-4 text-lg font-semibold">No items found</h3>
                                    <p className="text-muted-foreground">Add your first item to this crop damage record</p>
                                </div>
                            </div>
                        ) : (
                            filteredItems.map((item) => (
                                <div 
                                    key={item.crop_damage_record_item_id}
                                    className="glass-card rounded-2xl p-4 cursor-pointer hover:shadow-lg transition-shadow"
                                    onClick={() => openViewItemModal(item)}
                                >
                                    <div className="flex items-start justify-between">
                                        <div className="relative h-20 w-20 overflow-hidden rounded-lg">
                                            {item.photo_path ? (
                                                <img
                                                    src={`/storage/${item.photo_path}`}
                                                    alt="Damage proof"
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center glass-surface rounded-lg">
                                                    <ImageIcon className="h-8 w-8 text-muted-foreground" />
                                                </div>
                                            )}
                                        </div>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                                                <Button variant="ghost" size="sm">
                                                    <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem onClick={() => openViewItemModal(item)}>
                                                    <Eye className="mr-2 h-4 w-4" />
                                                    View
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => openEditItemModal(item)}>
                                                    <Pencil className="mr-2 h-4 w-4" />
                                                    Edit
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
                                    <h3 className="mt-3 font-semibold line-clamp-2">
                                        {item.commodity_name} - {item.variety_name}
                                    </h3>
                                    <p className="text-sm text-muted-foreground line-clamp-2">
                                        FID: {item.farm?.fid || 'No FID'} • {item.damage_type?.damage_type_name || `Type #${item.damage_type_id}`}
                                    </p>
                                    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                                        <User className="h-3.5 w-3.5 shrink-0" />
                                        <span className="truncate">Logged by: {getLoggedByName(item)}</span>
                                    </p>
                                    <div className="mt-3 flex items-center justify-between">
                                        <Badge 
                                            className={
                                                item.damage_severity === 'high' 
                                                    ? 'bg-red-100 text-red-800' 
                                                    : item.damage_severity === 'medium'
                                                    ? 'bg-yellow-100 text-yellow-800'
                                                    : 'bg-green-100 text-green-800'
                                            }
                                        >
                                            {item.damage_severity}
                                        </Badge>
                                        <Badge 
                                            className={
                                                item.status === 'closed' 
                                                    ? 'bg-blue-100 text-blue-800' 
                                                    : item.status === 'verified'
                                                    ? 'bg-purple-100 text-purple-800'
                                                    : 'bg-orange-100 text-orange-800'
                                            }
                                        >
                                            {item.status}
                                        </Badge>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}

                {/* List View */}
                {viewMode === 'list' && (
                    <div className="glass-card rounded-2xl overflow-hidden">
                        <div className="p-4 pb-3">
                            <div className="flex items-center gap-3">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20">
                                    <List className="h-4 w-4" />
                                </div>
                                <div>
                                    <h2 className="text-sm font-semibold">Crop Damage Record Items</h2>
                                    <p className="text-xs text-muted-foreground">Detailed list of all crop damage incidents in this folder</p>
                                </div>
                            </div>
                        </div>
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Photo</TableHead>
                                        <TableHead>Farm (FID)</TableHead>
                                        <TableHead>Commodity</TableHead>
                                        <TableHead>Variety</TableHead>
                                        <TableHead>Damage Type</TableHead>
                                        <TableHead>Severity</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Logged By</TableHead>
                                        <TableHead>Notes</TableHead>
                                        <TableHead className="w-[100px]">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredItems.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={10} className="h-24 text-center">
                                                No items found. Add your first item to this crop damage record.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        filteredItems.map((item) => (
                                            <TableRow 
                                                key={item.crop_damage_record_item_id}
                                                className="cursor-pointer hover:bg-muted/50"
                                                onClick={() => openViewItemModal(item)}
                                            >
                                                <TableCell>
                                                    {item.photo_path ? (
                                                        <div className="relative h-12 w-12 overflow-hidden rounded-md">
                                                            <img
                                                                src={`/storage/${item.photo_path}`}
                                                                alt="Damage proof"
                                                                className="h-full w-full object-cover"
                                                            />
                                                        </div>
                                                    ) : (
                                                        <div className="flex h-12 w-12 items-center justify-center rounded-md bg-muted">
                                                            <ImageIcon className="h-6 w-6 text-muted-foreground" />
                                                        </div>
                                                    )}
                                                </TableCell>
                                                <TableCell className="font-medium">
                                                    <div className="flex flex-col">
                                                        <span className="font-mono text-xs font-semibold text-foreground">
                                                            {item.farm?.fid || 'No FID'}
                                                        </span>
                                                        {item.farm?.farm_name && (
                                                            <span className="text-xs text-muted-foreground">
                                                                {item.farm.farm_name}
                                                            </span>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell>{item.commodity_name}</TableCell>
                                                <TableCell>{item.variety_name}</TableCell>
                                                <TableCell>
                                                    <Badge variant="outline">
                                                        {item.damage_type?.damage_type_name || `Type #${item.damage_type_id}`}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell>
                                                    <Badge 
                                                        variant="outline"
                                                        className={
                                                            item.damage_severity === 'high' 
                                                                ? 'bg-red-100 text-red-800' 
                                                                : item.damage_severity === 'medium'
                                                                ? 'bg-yellow-100 text-yellow-800'
                                                                : 'bg-green-100 text-green-800'
                                                        }
                                                    >
                                                        {item.damage_severity}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell>
                                                    <Badge 
                                                        variant="outline"
                                                        className={
                                                            item.status === 'closed' 
                                                                ? 'bg-blue-100 text-blue-800' 
                                                                : item.status === 'verified'
                                                                ? 'bg-purple-100 text-purple-800'
                                                                : 'bg-orange-100 text-orange-800'
                                                        }
                                                    >
                                                        {item.status}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-1.5 text-xs text-foreground">
                                                        <User className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                                        <span className="max-w-[140px] truncate">{getLoggedByName(item)}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="max-w-xs truncate">
                                                    {item.notes || '-'}
                                                </TableCell>
                                                <TableCell onClick={(e) => e.stopPropagation()}>
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="sm">
                                                                <MoreHorizontal className="h-4 w-4" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end">
                                                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem onClick={() => openViewItemModal(item)}>
                                                                <Eye className="mr-2 h-4 w-4" />
                                                                View
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => openEditItemModal(item)}>
                                                                <Pencil className="mr-2 h-4 w-4" />
                                                                Edit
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
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </div>
                )}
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
                            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                <ImageIcon className="h-3.5 w-3.5 text-primary" />
                                <span>Photo Evidence</span>
                            </div>
                            <div className="rounded-xl border border-dashed border-border/80 bg-muted/20 p-4 transition-colors hover:border-primary/40">
                                {photoPreviewUrl ? (
                                    <div className="relative overflow-hidden rounded-lg border border-border/60 bg-background">
                                        <img
                                            src={photoPreviewUrl}
                                            alt="Selected damage proof"
                                            className="mx-auto max-h-48 w-full object-contain"
                                        />
                                        <Button
                                            type="button"
                                            variant="destructive"
                                            size="icon"
                                            className="absolute right-2 top-2 h-7 w-7 rounded-full shadow-sm"
                                            onClick={() => setItemFormData({ ...itemFormData, photo: null })}
                                        >
                                            <X className="h-3.5 w-3.5" />
                                        </Button>
                                    </div>
                                ) : (
                                    <label
                                        htmlFor="photo"
                                        className="flex cursor-pointer flex-col items-center justify-center gap-2 py-3 text-center"
                                    >
                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                                            <Upload className="h-5 w-5" />
                                        </div>
                                        <div className="space-y-0.5">
                                            <p className="text-sm font-medium text-foreground">Click to upload photo proof</p>
                                            <p className="text-xs text-muted-foreground">PNG, JPG, JPEG, or GIF up to 2MB</p>
                                        </div>
                                    </label>
                                )}
                                <Input
                                    id="photo"
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => setItemFormData({ ...itemFormData, photo: e.target.files?.[0] || null })}
                                    className="sr-only"
                                />
                            </div>
                            {errors.photo && <p className="text-xs text-destructive">{errors.photo}</p>}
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
                            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                <ImageIcon className="h-3.5 w-3.5 text-primary" />
                                <span>Photo Evidence</span>
                            </div>
                            <div className="rounded-xl border border-dashed border-border/80 bg-muted/20 p-4 transition-colors hover:border-primary/40">
                                {photoPreviewUrl ? (
                                    <div className="relative overflow-hidden rounded-lg border border-border/60 bg-background">
                                        <img
                                            src={photoPreviewUrl}
                                            alt="New damage proof preview"
                                            className="mx-auto max-h-48 w-full object-contain"
                                        />
                                        <Button
                                            type="button"
                                            variant="destructive"
                                            size="icon"
                                            className="absolute right-2 top-2 h-7 w-7 rounded-full shadow-sm"
                                            onClick={() => setItemFormData({ ...itemFormData, photo: null })}
                                        >
                                            <X className="h-3.5 w-3.5" />
                                        </Button>
                                    </div>
                                ) : selectedItem?.photo_path ? (
                                    <div className="space-y-3">
                                        <div className="overflow-hidden rounded-lg border border-border/60 bg-background">
                                            <img
                                                src={`/storage/${selectedItem.photo_path}`}
                                                alt="Current damage proof"
                                                className="mx-auto max-h-44 w-full object-contain"
                                            />
                                        </div>
                                        <div className="flex justify-center">
                                            <label
                                                htmlFor="edit-photo"
                                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground shadow-2xs transition-colors hover:bg-muted"
                                            >
                                                <Upload className="h-3.5 w-3.5 text-primary" />
                                                Replace Photo
                                            </label>
                                        </div>
                                    </div>
                                ) : (
                                    <label
                                        htmlFor="edit-photo"
                                        className="flex cursor-pointer flex-col items-center justify-center gap-2 py-3 text-center"
                                    >
                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                                            <Upload className="h-5 w-5" />
                                        </div>
                                        <div className="space-y-0.5">
                                            <p className="text-sm font-medium text-foreground">Click to upload photo proof</p>
                                            <p className="text-xs text-muted-foreground">PNG, JPG, JPEG, or GIF up to 2MB</p>
                                        </div>
                                    </label>
                                )}
                                <Input
                                    id="edit-photo"
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => setItemFormData({ ...itemFormData, photo: e.target.files?.[0] || null })}
                                    className="sr-only"
                                />
                            </div>
                            {errors.photo && <p className="text-xs text-destructive">{errors.photo}</p>}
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
                <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="text-2xl font-bold">Crop Damage Record Item Details</DialogTitle>
                        <DialogDescription>
                            Comprehensive view of crop damage incident and supporting documentation
                        </DialogDescription>
                    </DialogHeader>
                    
                    <div className="grid gap-6 py-4">
                        {/* Photo Section - Full Width at Top */}
                        <div className="glass-card rounded-2xl overflow-hidden">
                            <div className="p-4 pb-3">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20">
                                        <ImageIcon className="h-4 w-4" />
                                    </div>
                                    <h2 className="text-sm font-semibold">Photo Evidence</h2>
                                </div>
                            </div>
                            {selectedItem?.photo_path ? (
                                <div className="px-4 pb-4">
                                    <div className="relative w-full rounded-xl overflow-hidden glass-surface">
                                        <img
                                            src={`/storage/${selectedItem.photo_path}`}
                                            alt="Damage proof"
                                            className="w-full h-auto object-contain max-h-[500px] mx-auto"
                                        />
                                    </div>
                                </div>
                            ) : (
                                <div className="px-4 pb-4">
                                    <div className="flex items-center justify-center h-48 rounded-xl glass-surface border-2 border-dashed">
                                        <div className="text-center">
                                            <ImageIcon className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                                            <p className="text-muted-foreground">No photo uploaded</p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Two Column Layout for Details */}
                        <div className="grid md:grid-cols-2 gap-6">
                            {/* Left Column - Farm & Crop Information */}
                            <div className="glass-card rounded-2xl overflow-hidden">
                                <div className="p-4 pb-3">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20">
                                            <Sprout className="h-4 w-4" />
                                        </div>
                                        <h2 className="text-sm font-semibold">Farm & Crop Information</h2>
                                    </div>
                                </div>
                                <div className="p-4 pt-0 space-y-4">
                                    <div>
                                        <Label className="text-xs text-muted-foreground uppercase tracking-wide">Farm &amp; FID</Label>
                                        <div className="mt-1 p-3 rounded-xl glass-surface space-y-1">
                                            <p className="font-mono font-semibold text-sm text-primary">
                                                {selectedItem?.farm?.fid || 'No FID'}
                                            </p>
                                            <p className="text-sm font-medium text-foreground">
                                                {selectedItem?.farm?.farm_name || 'Unnamed Farm'}
                                            </p>
                                            {selectedItem?.farm?.farmer?.lfid && (
                                                <p className="text-xs text-muted-foreground">
                                                    Farmer LFID: {selectedItem.farm.farmer.lfid}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <Label className="text-xs text-muted-foreground uppercase tracking-wide">Commodity</Label>
                                            <p className="font-medium mt-1 text-sm">{selectedItem?.commodity_name || 'N/A'}</p>
                                        </div>
                                        <div>
                                            <Label className="text-xs text-muted-foreground uppercase tracking-wide">Variety</Label>
                                            <p className="font-medium mt-1 text-sm">{selectedItem?.variety_name || 'N/A'}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Right Column - Damage Classification */}
                            <div className="glass-card rounded-2xl overflow-hidden">
                                <div className="p-4 pb-3">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20">
                                            <AlertCircle className="h-4 w-4" />
                                        </div>
                                        <h2 className="text-sm font-semibold">Damage Classification</h2>
                                    </div>
                                </div>
                                <div className="p-4 pt-0 space-y-4">
                                    <div>
                                        <Label className="text-xs text-muted-foreground uppercase tracking-wide">Damage Type</Label>
                                        <div className="mt-1 p-3 rounded-xl glass-surface">
                                            <p className="font-semibold text-sm">
                                                {selectedItem?.damage_type?.damage_type_name || `Type ID: ${selectedItem?.damage_type_id}`}
                                            </p>
                                            {selectedItem?.damage_type?.damage_category?.damage_category_name && (
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    Category: {selectedItem.damage_type.damage_category.damage_category_name}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <Label className="text-xs text-muted-foreground uppercase tracking-wide">Severity</Label>
                                            <div className="mt-1">
                                                <Badge 
                                                    className={`${
                                                        selectedItem?.damage_severity === 'high' 
                                                            ? 'bg-red-100 text-red-800 border-red-200' 
                                                            : selectedItem?.damage_severity === 'medium'
                                                            ? 'bg-yellow-100 text-yellow-800 border-yellow-200'
                                                            : 'bg-green-100 text-green-800 border-green-200'
                                                    } text-xs px-3 py-1`}
                                                >
                                                    {selectedItem?.damage_severity || 'N/A'}
                                                </Badge>
                                            </div>
                                        </div>
                                        <div>
                                            <Label className="text-xs text-muted-foreground uppercase tracking-wide">Status</Label>
                                            <div className="mt-1">
                                                <Badge 
                                                    className={`${
                                                        selectedItem?.status === 'closed' 
                                                            ? 'bg-blue-100 text-blue-800 border-blue-200' 
                                                            : selectedItem?.status === 'verified'
                                                            ? 'bg-purple-100 text-purple-800 border-purple-200'
                                                            : 'bg-orange-100 text-orange-800 border-orange-200'
                                                    } text-xs px-3 py-1`}
                                                >
                                                    {selectedItem?.status || 'N/A'}
                                                </Badge>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Notes Section - Full Width */}
                        {selectedItem?.notes && (
                            <div className="glass-card rounded-2xl overflow-hidden">
                                <div className="p-4 pb-3">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20">
                                            <FileText className="h-4 w-4" />
                                        </div>
                                        <h2 className="text-sm font-semibold">Notes & Remarks</h2>
                                    </div>
                                </div>
                                <div className="p-4 pt-0">
                                    <div className="p-4 rounded-xl glass-surface">
                                        <p className="text-sm whitespace-pre-wrap leading-relaxed">{selectedItem.notes}</p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Metadata Section - Compact */}
                        <div className="glass-card rounded-2xl overflow-hidden">
                            <div className="p-4 pb-3">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20">
                                        <Calendar className="h-4 w-4" />
                                    </div>
                                    <h2 className="text-sm font-semibold">Record Metadata</h2>
                                </div>
                            </div>
                            <div className="p-4 pt-0">
                                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                                    <div>
                                        <Label className="text-xs text-muted-foreground uppercase tracking-wide">Logged By</Label>
                                        <p className="font-medium mt-1 text-sm flex items-center gap-1.5">
                                            <User className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                            <span>{getLoggedByName(selectedItem)}</span>
                                        </p>
                                    </div>
                                    <div>
                                        <Label className="text-xs text-muted-foreground uppercase tracking-wide">Recorded</Label>
                                        <p className="font-medium mt-1 text-sm">
                                            {selectedItem ? new Date(selectedItem.created_at).toLocaleDateString() : 'N/A'}
                                        </p>
                                    </div>
                                    <div>
                                        <Label className="text-xs text-muted-foreground uppercase tracking-wide">Last Updated</Label>
                                        <p className="font-medium mt-1 text-sm">
                                            {selectedItem ? new Date(selectedItem.updated_at).toLocaleDateString() : 'N/A'}
                                        </p>
                                    </div>
                                    <div>
                                        <Label className="text-xs text-muted-foreground uppercase tracking-wide">Created At</Label>
                                        <p className="font-medium mt-1 text-sm">
                                            {selectedItem ? new Date(selectedItem.created_at).toLocaleString() : 'N/A'}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <DialogFooter className="gap-2">
                        <Button variant="outline" onClick={() => setIsViewModalOpen(false)}>
                            Close
                        </Button>
                        <Button 
                            onClick={() => {
                                setIsViewModalOpen(false);
                                openEditItemModal(selectedItem!);
                            }}
                            className="gap-2"
                        >
                            <Pencil className="h-4 w-4" />
                            Edit Item
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Modal */}
            <Dialog open={isDeleteItemModalOpen} onOpenChange={setIsDeleteItemModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Crop Damage Record Item</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete this crop damage record item? This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsDeleteItemModalOpen(false)}>
                            Cancel
                        </Button>
                        <Button variant="destructive" onClick={handleDeleteItem}>
                            Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
