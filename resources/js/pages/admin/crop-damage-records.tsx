import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type CropDamageRecord, type DamageType } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Calendar,
    FileText,
    MoreVertical,
    Pencil,
    Plus,
    Search,
    Trash2,
    FolderOpen,
    Filter,
    X,
    List,
    LayoutGrid,
    ArrowUpDown,
    ClipboardList,
    AlertTriangle,
    Layers,
    Info,
    History,
} from 'lucide-react';
import { useState, useMemo } from 'react';
import { RecordPropertiesModal } from '@/components/record-properties-modal';
import { DamageTypeSelector } from '@/components/damage-type-selector';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
import { KpiCard } from '@/components/agro-profiler/kpi-card';
import { Pagination } from '@/components/agro-profiler/pagination';
import { ExportButtons } from '@/components/agro-profiler/export-buttons';
import { exportToCsv, exportToPdf } from '@/lib/export';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Crop Damage Records',
        href: '/admin/crop-damage-records',
    },
];

interface CropDamageRecordsProps {
    cropDamageRecords: CropDamageRecord[];
    damageTypes?: DamageType[];
}

export default function CropDamageRecords({ cropDamageRecords, damageTypes = [] }: CropDamageRecordsProps) {
    const { errors } = usePage<{ errors: Record<string, string> }>().props;
    const [searchTerm, setSearchTerm] = useState('');
    const [viewMode, setViewMode] = useState<'card' | 'list'>('card');
    const [sortField, setSortField] = useState<'name' | 'recorded_date'>('recorded_date');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = viewMode === 'card' ? 12 : 10;
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [propertiesRecordId, setPropertiesRecordId] = useState<number | null>(null);
    const [selectedRecord, setSelectedRecord] = useState<CropDamageRecord | null>(null);
    const [formData, setFormData] = useState({
        name: '',
        damage_type_id: '',
        recorded_date: new Date().toISOString().split('T')[0],
        notes: '',
    });

    const filteredRecords = useMemo(() => {
        let result = [...cropDamageRecords];

        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            result = result.filter(
                (record) =>
                    record.name.toLowerCase().includes(term) ||
                    record.notes?.toLowerCase().includes(term),
            );
        }

        result.sort((a, b) => {
            let comparison = 0;
            switch (sortField) {
                case 'name':
                    comparison = a.name.localeCompare(b.name);
                    break;
                case 'recorded_date':
                    comparison = new Date(a.recorded_date).getTime() - new Date(b.recorded_date).getTime();
                    break;
            }
            return sortOrder === 'asc' ? comparison : -comparison;
        });

        return result;
    }, [cropDamageRecords, searchTerm, sortField, sortOrder]);

    const paginatedRecords = useMemo(() => {
        const start = (currentPage - 1) * itemsPerPage;
        const end = start + itemsPerPage;
        return filteredRecords.slice(start, end);
    }, [filteredRecords, currentPage]);

    const totalPages = Math.ceil(filteredRecords.length / itemsPerPage);

    // KPI computations
    const totalRecords = cropDamageRecords.length;
    const totalItems = cropDamageRecords.reduce((sum, r) => sum + (r.items_count || 0), 0);
    const thisMonth = cropDamageRecords.filter((r) => {
        const d = new Date(r.recorded_date);
        const now = new Date();
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length;
    const recentRecords = cropDamageRecords.filter((r) => {
        const daysDiff = (Date.now() - new Date(r.recorded_date).getTime()) / (1000 * 60 * 60 * 24);
        return daysDiff <= 30;
    }).length;

    const handleSort = (field: typeof sortField) => {
        if (sortField === field) {
            setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
        } else {
            setSortField(field);
            setSortOrder('asc');
        }
    };

    const handleCreate = () => {
        router.post(route('admin.crop-damage-records.store'), formData, {
            onSuccess: () => {
                setIsCreateModalOpen(false);
                setFormData({
                    name: '',
                    damage_type_id: '',
                    recorded_date: new Date().toISOString().split('T')[0],
                    notes: '',
                });
            },
        });
    };

    const handleEdit = () => {
        if (!selectedRecord) return;
        router.put(route('admin.crop-damage-records.update', selectedRecord.crop_damage_record_id), formData, {
            onSuccess: () => {
                setIsEditModalOpen(false);
                setSelectedRecord(null);
                setFormData({
                    name: '',
                    damage_type_id: '',
                    recorded_date: new Date().toISOString().split('T')[0],
                    notes: '',
                });
            },
        });
    };

    const handleDelete = () => {
        if (!selectedRecord) return;
        router.delete(route('admin.crop-damage-records.destroy', selectedRecord.crop_damage_record_id), {
            onSuccess: () => {
                setIsDeleteModalOpen(false);
                setSelectedRecord(null);
            },
        });
    };

    const openEditModal = (record: CropDamageRecord) => {
        setSelectedRecord(record);
        setFormData({
            name: record.name,
            damage_type_id: record.damage_type_id ? record.damage_type_id.toString() : '',
            recorded_date: record.recorded_date,
            notes: record.notes || '',
        });
        setIsEditModalOpen(true);
    };

    const openDeleteModal = (record: CropDamageRecord) => {
        setSelectedRecord(record);
        setIsDeleteModalOpen(true);
    };

    const handleExportCsv = () => {
        const headers = ['ID', 'Name', 'Date Recorded', 'Notes', 'Items Count'];
        const rows = filteredRecords.map((r) => [
            r.crop_damage_record_id,
            r.name,
            r.recorded_date,
            r.notes || '',
            r.items_count || 0,
        ]);
        exportToCsv('crop-damage-records', headers, rows);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Crop Damage Records" />

            <div className="flex h-full flex-1 flex-col gap-6 rounded-xl p-4 md:p-6">
                {/* Elevated Page Header & Bento KPI Strip */}
                <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs md:p-6">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex items-start gap-3.5">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
                                <AlertTriangle className="h-6 w-6" />
                            </div>
                            <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2.5">
                                    <h1 className="text-2xl font-bold tracking-tight text-foreground">Crop Damage Records</h1>
                                    <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                                        {totalRecords.toLocaleString()} Folders
                                    </span>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    Manage crop damage incident folders, field assessments, and formal damage reports.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <ExportButtons onExportCsv={handleExportCsv} onExportPdf={exportToPdf} />
                            <Button onClick={() => setIsCreateModalOpen(true)} size="sm" className="h-9 gap-1.5 rounded-lg font-semibold shadow-2xs">
                                <Plus className="h-4 w-4" />
                                New Record Folder
                            </Button>
                        </div>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border/60 pt-5 lg:grid-cols-4">
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Total Folders</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{totalRecords.toLocaleString()}</p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                <ClipboardList className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Total Damage Cases</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">{totalItems.toLocaleString()}</p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
                                <Layers className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">This Month</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">{thisMonth.toLocaleString()}</p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                <Calendar className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Last 30 Days</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{recentRecords.toLocaleString()}</p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                <AlertTriangle className="h-5 w-5" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main Table/Card Container */}
                <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
                    {/* Filters & View Toggle */}
                    <div className="space-y-3 border-b border-border/70 bg-muted/20 p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="relative max-w-sm flex-1">
                                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    placeholder="Search damage folders or notes..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="h-9 rounded-lg bg-background pl-9 text-xs"
                                />
                            </div>
                            <div className="inline-flex w-fit items-center rounded-lg border border-border bg-background p-0.5">
                                <button
                                    type="button"
                                    onClick={() => { setViewMode('card'); setCurrentPage(1); }}
                                    className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors ${
                                        viewMode === 'card'
                                            ? 'bg-primary text-primary-foreground shadow-2xs'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    <LayoutGrid className="h-3.5 w-3.5" />
                                    <span>Grid</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => { setViewMode('list'); setCurrentPage(1); }}
                                    className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors ${
                                        viewMode === 'list'
                                            ? 'bg-primary text-primary-foreground shadow-2xs'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    <List className="h-3.5 w-3.5" />
                                    <span>List</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Card View */}
                    {viewMode === 'card' && (
                        <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {paginatedRecords.length === 0 ? (
                                <div className="col-span-full flex flex-col items-center justify-center py-12 text-center">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                                        <FileText className="h-6 w-6" />
                                    </div>
                                    <h3 className="mt-3 text-sm font-semibold text-foreground">No records found</h3>
                                    <p className="mt-1 text-xs text-muted-foreground">Create your first crop damage record folder.</p>
                                    <Button size="sm" className="mt-4 gap-1.5" onClick={() => setIsCreateModalOpen(true)}>
                                        <Plus className="h-3.5 w-3.5" />
                                        New Record Folder
                                    </Button>
                                </div>
                            ) : (
                                paginatedRecords.map((record) => (
                                    <div
                                        key={record.crop_damage_record_id}
                                        className="group flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-border/80 bg-card transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                                        onClick={() => router.visit(route('admin.crop-damage-records.show', record.crop_damage_record_id))}
                                    >
                                        <div className="p-4">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="flex min-w-0 flex-1 items-center gap-3">
                                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                                        <FolderOpen className="h-5 w-5" />
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <h3 className="line-clamp-1 text-sm font-bold text-foreground transition-colors group-hover:text-primary">
                                                            {record.name}
                                                        </h3>
                                                        <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                                                            <Calendar className="h-3 w-3" />
                                                            {new Date(record.recorded_date).toLocaleDateString()}
                                                        </p>
                                                        {record.damage_type?.damage_type_name && (
                                                            <div className="mt-1">
                                                                <Badge variant="outline" className="text-[10px] font-medium">
                                                                    {record.damage_type.damage_type_name}
                                                                </Badge>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-7 w-7 shrink-0 rounded-lg p-0 text-muted-foreground hover:bg-muted hover:text-foreground"
                                                            onClick={(e) => e.stopPropagation()}
                                                        >
                                                            <MoreVertical className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem onClick={(e) => {
                                                            e.stopPropagation();
                                                            router.visit(route('admin.crop-damage-records.show', record.crop_damage_record_id));
                                                        }}>
                                                            <FolderOpen className="mr-2 h-4 w-4" />
                                                            Open Folder
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem onClick={(e) => {
                                                            e.stopPropagation();
                                                            setPropertiesRecordId(record.crop_damage_record_id);
                                                        }}>
                                                            <Info className="mr-2 h-4 w-4" />
                                                            Properties
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem onClick={(e) => {
                                                            e.stopPropagation();
                                                            openEditModal(record);
                                                        }}>
                                                            <Pencil className="mr-2 h-4 w-4" />
                                                            Edit
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                openDeleteModal(record);
                                                            }}
                                                            className="text-destructive focus:text-destructive"
                                                        >
                                                            <Trash2 className="mr-2 h-4 w-4" />
                                                            Delete
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>

                                            <div className="mt-4 rounded-xl border border-border/60 bg-muted/25 p-3 text-xs">
                                                <p className="line-clamp-2 text-muted-foreground">
                                                    {record.notes || 'No assessment notes recorded for this folder.'}
                                                </p>
                                                <div className="mt-2.5 flex items-center justify-between border-t border-border/50 pt-2">
                                                    <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Logged Cases</span>
                                                    <Badge variant="secondary" className="rounded-full text-[11px] font-semibold">
                                                        {record.items_count || 0} {record.items_count === 1 ? 'case' : 'cases'}
                                                    </Badge>
                                                </div>
                                                <div className="mt-2 flex items-center justify-between border-t border-border/50 pt-2">
                                                    <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Updated By</span>
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setPropertiesRecordId(record.crop_damage_record_id);
                                                        }}
                                                        title="View folder edit logs"
                                                        className="inline-flex items-center gap-2 rounded-full py-0.5 pl-1 pr-2 transition-colors hover:bg-primary/10"
                                                    >
                                                        {record.editors && record.editors.length > 0 ? (
                                                            <div className="flex -space-x-2">
                                                                {record.editors.slice(0, 4).map((editor) => (
                                                                    <Avatar
                                                                        key={editor.id}
                                                                        title={`${editor.name}${editor.last_edited_at ? ` (${editor.last_edited_at})` : ''}`}
                                                                        className="h-6 w-6 border-2 border-card ring-1 ring-border/60"
                                                                    >
                                                                        {editor.avatar && (
                                                                            <AvatarImage src={editor.avatar} alt={editor.name} />
                                                                        )}
                                                                        <AvatarFallback className="bg-primary/15 text-[10px] font-semibold text-primary">
                                                                            {editor.initials}
                                                                        </AvatarFallback>
                                                                    </Avatar>
                                                                ))}
                                                                {record.editors.length > 4 && (
                                                                    <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-card bg-muted text-[10px] font-semibold text-muted-foreground ring-1 ring-border/60">
                                                                        +{record.editors.length - 4}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <span className="text-[11px] text-muted-foreground">No edits yet</span>
                                                        )}
                                                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-primary">
                                                            <History className="h-3 w-3" />
                                                            {record.edit_logs_count || 0}
                                                        </span>
                                                    </button>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2 border-t border-border/60 bg-muted/15 px-4 py-3">
                                            <Button
                                                size="sm"
                                                variant="default"
                                                className="h-8 flex-1 gap-1.5 rounded-lg text-xs font-semibold"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    router.visit(route('admin.crop-damage-records.show', record.crop_damage_record_id));
                                                }}
                                            >
                                                <FolderOpen className="h-3.5 w-3.5" />
                                                Open Folder
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-8 gap-1 rounded-lg bg-background px-2.5 text-xs"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    openEditModal(record);
                                                }}
                                            >
                                                <Pencil className="h-3.5 w-3.5" />
                                                Edit
                                            </Button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}

                    {/* List View */}
                    {viewMode === 'list' && (
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                                        <TableHead className="pl-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Folder Name</TableHead>
                                        <TableHead>
                                            <Button variant="ghost" size="sm" onClick={() => handleSort('recorded_date')} className="-ml-3 h-8 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground">
                                                Date Recorded
                                                <ArrowUpDown className="ml-1.5 h-3.5 w-3.5" />
                                            </Button>
                                        </TableHead>
                                        <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Notes</TableHead>
                                        <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Cases</TableHead>
                                        <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Updated By</TableHead>
                                        <TableHead className="pr-4 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {paginatedRecords.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                                                No records found.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        paginatedRecords.map((record) => (
                                            <TableRow
                                                key={record.crop_damage_record_id}
                                                className="group cursor-pointer transition-colors hover:bg-muted/40"
                                                onClick={() => router.visit(route('admin.crop-damage-records.show', record.crop_damage_record_id))}
                                            >
                                                <TableCell className="pl-4 font-semibold">
                                                    <div className="flex items-center gap-2.5">
                                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                                            <FolderOpen className="h-4 w-4" />
                                                        </div>
                                                        <span className="group-hover:text-primary">{record.name}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-xs text-muted-foreground">
                                                    {new Date(record.recorded_date).toLocaleDateString()}
                                                </TableCell>
                                                <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                                                    {record.notes || '—'}
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant="secondary" className="rounded-full text-[11px] font-semibold">
                                                        {record.items_count || 0} {record.items_count === 1 ? 'case' : 'cases'}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell onClick={(e) => e.stopPropagation()}>
                                                    <button
                                                        type="button"
                                                        onClick={() => setPropertiesRecordId(record.crop_damage_record_id)}
                                                        title="View folder edit logs"
                                                        className="inline-flex items-center gap-2 rounded-full py-0.5 pl-1 pr-2 transition-colors hover:bg-primary/10"
                                                    >
                                                        {record.editors && record.editors.length > 0 ? (
                                                            <div className="flex -space-x-2">
                                                                {record.editors.slice(0, 4).map((editor) => (
                                                                    <Avatar
                                                                        key={editor.id}
                                                                        title={`${editor.name}${editor.last_edited_at ? ` (${editor.last_edited_at})` : ''}`}
                                                                        className="h-6 w-6 border-2 border-card ring-1 ring-border/60"
                                                                    >
                                                                        {editor.avatar && (
                                                                            <AvatarImage src={editor.avatar} alt={editor.name} />
                                                                        )}
                                                                        <AvatarFallback className="bg-primary/15 text-[10px] font-semibold text-primary">
                                                                            {editor.initials}
                                                                        </AvatarFallback>
                                                                    </Avatar>
                                                                ))}
                                                                {record.editors.length > 4 && (
                                                                    <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-card bg-muted text-[10px] font-semibold text-muted-foreground ring-1 ring-border/60">
                                                                        +{record.editors.length - 4}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <span className="text-xs text-muted-foreground">—</span>
                                                        )}
                                                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary">
                                                            <History className="h-3 w-3" />
                                                            {record.edit_logs_count || 0}
                                                        </span>
                                                    </button>
                                                </TableCell>
                                                <TableCell className="pr-4 text-right" onClick={(e) => e.stopPropagation()}>
                                                    <div className="inline-flex items-center justify-end gap-1">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-8 px-2.5 text-xs font-medium text-primary hover:bg-primary/10 hover:text-primary"
                                                            onClick={() => router.visit(route('admin.crop-damage-records.show', record.crop_damage_record_id))}
                                                        >
                                                            Open
                                                        </Button>
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    className="h-8 w-8 rounded-lg p-0 text-muted-foreground hover:bg-muted hover:text-foreground"
                                                                >
                                                                    <MoreVertical className="h-4 w-4" />
                                                                </Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="end">
                                                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                                <DropdownMenuSeparator />
                                                                <DropdownMenuItem onClick={() => router.visit(route('admin.crop-damage-records.show', record.crop_damage_record_id))}>
                                                                    <FolderOpen className="mr-2 h-4 w-4" />
                                                                    Open Folder
                                                                </DropdownMenuItem>
                                                                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setPropertiesRecordId(record.crop_damage_record_id); }}>
                                                                    <Info className="mr-2 h-4 w-4" />
                                                                    Properties
                                                                </DropdownMenuItem>
                                                                <DropdownMenuItem onClick={() => openEditModal(record)}>
                                                                    <Pencil className="mr-2 h-4 w-4" />
                                                                    Edit
                                                                </DropdownMenuItem>
                                                                <DropdownMenuSeparator />
                                                                <DropdownMenuItem
                                                                    onClick={() => openDeleteModal(record)}
                                                                    className="text-destructive focus:text-destructive"
                                                                >
                                                                    <Trash2 className="mr-2 h-4 w-4" />
                                                                    Delete
                                                                </DropdownMenuItem>
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    )}

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="border-t p-4">
                            <Pagination
                                currentPage={currentPage}
                                lastPage={totalPages}
                                total={filteredRecords.length}
                                perPage={itemsPerPage}
                                onPageChange={setCurrentPage}
                            />
                        </div>
                    )}
                </div>
            </div>

            {/* Create Modal */}
            <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Create Crop Damage Record Folder</DialogTitle>
                        <DialogDescription>
                            Create a new folder to organize crop damage record items.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="name">Name</Label>
                            <Input
                                id="name"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                placeholder="e.g., Rice Blast Outbreak 2024"
                            />
                            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="folder-damage-type">
                                Crop Damage Type <span className="text-destructive">*</span>
                            </Label>
                            <DamageTypeSelector
                                id="folder-damage-type"
                                damageTypes={damageTypes}
                                value={formData.damage_type_id}
                                onChange={(val) => setFormData({ ...formData, damage_type_id: val })}
                                placeholder="Select crop damage type for this folder..."
                            />
                            {errors.damage_type_id && <p className="text-xs text-destructive">{errors.damage_type_id}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="recorded_date">Date Recorded</Label>
                            <Input
                                id="recorded_date"
                                type="date"
                                value={formData.recorded_date}
                                onChange={(e) => setFormData({ ...formData, recorded_date: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="notes">Notes</Label>
                            <Textarea
                                id="notes"
                                value={formData.notes}
                                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                placeholder="General notes about this crop damage record..."
                                rows={4}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleCreate}>
                            Create Folder
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Edit Modal */}
            <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Edit Crop Damage Record Folder</DialogTitle>
                        <DialogDescription>
                            Update the crop damage record folder details.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="edit-name">Name</Label>
                            <Input
                                id="edit-name"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            />
                            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="edit-folder-damage-type">Crop Damage Type</Label>
                            <DamageTypeSelector
                                id="edit-folder-damage-type"
                                damageTypes={damageTypes}
                                value={formData.damage_type_id}
                                onChange={(val) => setFormData({ ...formData, damage_type_id: val })}
                                placeholder="Select crop damage type for this folder..."
                            />
                            {errors.damage_type_id && <p className="text-xs text-destructive">{errors.damage_type_id}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="edit-recorded_date">Date Recorded</Label>
                            <Input
                                id="edit-recorded_date"
                                type="date"
                                value={formData.recorded_date}
                                onChange={(e) => setFormData({ ...formData, recorded_date: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="edit-notes">Notes</Label>
                            <Textarea
                                id="edit-notes"
                                value={formData.notes}
                                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                rows={4}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsEditModalOpen(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleEdit}>
                            Save Changes
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Modal */}
            <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Crop Damage Record Folder</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete "{selectedRecord?.name}"? This will also delete all {selectedRecord?.items_count || 0} items inside this folder. This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsDeleteModalOpen(false)}>
                            Cancel
                        </Button>
                        <Button variant="destructive" onClick={handleDelete}>
                            Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <RecordPropertiesModal
                type="crop-damage-record"
                recordId={propertiesRecordId}
                open={propertiesRecordId !== null}
                onOpenChange={(open) => {
                    if (!open) setPropertiesRecordId(null);
                }}
            />
        </AppLayout>
    );
}
