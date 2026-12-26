import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type DistributionRecord, type AllocationType, type AllocationPolicy } from '@/types';
import { Head, router, usePage } from '@inertiajs/react';
import { FileText, Plus, Search, MoreVertical, Pencil, Trash2, Calendar, Package, Truck, List, LayoutGrid, ArrowUpDown, Boxes, TrendingUp, Clock, Info, FolderOpen } from 'lucide-react';
import { useMemo, useState } from 'react';
import { RecordPropertiesModal } from '@/components/record-properties-modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage, AvatarGroup } from '@/components/ui/avatar';
import { KpiCard } from '@/components/agro-profiler/kpi-card';
import { Pagination } from '@/components/agro-profiler/pagination';
import { ExportButtons } from '@/components/agro-profiler/export-buttons';
import { exportToCsv, exportToPdf } from '@/lib/export';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Distribution Records', href: '/admin/distribution-records' }];

export default function DistributionRecordsIndex() {
    const { distributionRecords, allocationTypes, allocationPolicies } = usePage<{ 
        distributionRecords: DistributionRecord[]; 
        allocationTypes: AllocationType[];
        allocationPolicies: AllocationPolicy[];
    }>().props;

    const [viewMode, setViewMode] = useState<'card' | 'list'>('card');
    const [searchTerm, setSearchTerm] = useState('');
    const [sortField, setSortField] = useState<'distribution_name' | 'release_date' | 'source_type'>('release_date');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
    const [filterSourceType, setFilterSourceType] = useState<'all' | 'dss_generated' | 'manual'>('all');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = viewMode === 'card' ? 12 : 10;
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [propertiesRecordId, setPropertiesRecordId] = useState<number | null>(null);
    const [selectedRecord, setSelectedRecord] = useState<DistributionRecord | null>(null);
    const [formData, setFormData] = useState({
        distribution_name: '',
        allocation_type_id: 0,
        source_type: 'manual' as 'dss_generated' | 'manual',
        total_quantity: 0,
        release_date: new Date().toISOString().split('T')[0],
        note: '',
        allocation_policy_id: 0,
    });

    const filteredRecords = useMemo(() => {
        let result = [...distributionRecords];
        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            result = result.filter((r) => 
                r.distribution_name.toLowerCase().includes(term) || 
                r.allocation_type?.name.toLowerCase().includes(term)
            );
        }
        if (filterSourceType !== 'all') {
            result = result.filter((r) => r.source_type === filterSourceType);
        }
        result.sort((a, b) => {
            let comparison = 0;
            if (sortField === 'distribution_name') comparison = a.distribution_name.localeCompare(b.distribution_name);
            else if (sortField === 'release_date') comparison = new Date(a.release_date).getTime() - new Date(b.release_date).getTime();
            else if (sortField === 'source_type') comparison = a.source_type.localeCompare(b.source_type);
            return sortDirection === 'asc' ? comparison : -comparison;
        });
        return result;
    }, [distributionRecords, searchTerm, sortField, sortDirection, filterSourceType]);
    
    const totalPages = Math.ceil(filteredRecords.length / itemsPerPage);
    const paginatedRecords = filteredRecords.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    // KPI counts
    const kpiCounts = useMemo(() => {
        const total = distributionRecords.length;
        const totalQuantity = distributionRecords.reduce((sum, r) => sum + Number(r.total_quantity || 0), 0);
        const dssGenerated = distributionRecords.filter(r => r.source_type === 'dss_generated').length;
        const manual = distributionRecords.filter(r => r.source_type === 'manual').length;
        return { total, totalQuantity, dssGenerated, manual };
    }, [distributionRecords]);
    
    const handleSort = (field: 'distribution_name' | 'release_date' | 'source_type') => {
        if (sortField === field) setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
        else { setSortField(field); setSortDirection('asc'); }
    };

    const handleCreate = () => {
        const payload = {
            ...formData,
            allocation_policy_id: formData.allocation_policy_id ? formData.allocation_policy_id : null,
        };
        router.post('/admin/distribution-records', payload, {
            preserveScroll: false,
            onSuccess: () => { setIsCreateModalOpen(false); resetForm(); setCurrentPage(1); },
        });
    };

    const handleUpdate = () => {
        if (!selectedRecord) return;
        const payload = {
            ...formData,
            allocation_policy_id: formData.allocation_policy_id ? formData.allocation_policy_id : null,
        };
        router.put(`/admin/distribution-records/${selectedRecord.id}`, payload, {
            preserveScroll: false,
            onSuccess: () => { setIsEditModalOpen(false); resetForm(); setCurrentPage(1); },
        });
    };

    const handleDelete = () => {
        if (!selectedRecord) return;
        router.delete(`/admin/distribution-records/${selectedRecord.id}`, {
            preserveScroll: false,
            onSuccess: () => { setIsDeleteModalOpen(false); setSelectedRecord(null); if (filteredRecords.length <= itemsPerPage && currentPage > 1) setCurrentPage(currentPage - 1); },
        });
    };

    const openEditModal = (record: DistributionRecord) => {
        setSelectedRecord(record);
        setFormData({
            distribution_name: record.distribution_name,
            allocation_type_id: record.allocation_type_id,
            source_type: record.source_type,
            total_quantity: Number(record.total_quantity),
            release_date: record.release_date,
            note: record.note || '',
            allocation_policy_id: record.allocation_policy_id || 0,
        });
        setIsEditModalOpen(true);
    };

    const resetForm = () => {
        setFormData({ distribution_name: '', allocation_type_id: 0, source_type: 'manual', total_quantity: 0, release_date: new Date().toISOString().split('T')[0], note: '', allocation_policy_id: 0 });
        setSelectedRecord(null);
    };

    const getSourceTypeBadge = (type: string) => {
        const variants: any = { dss_generated: 'default', manual: 'secondary' };
        return (
            <Badge variant={variants[type] || 'secondary'} className="flex items-center gap-1">
                {type === 'dss_generated' ? <Truck className="h-3 w-3" /> : <Package className="h-3 w-3" />}
                {type === 'dss_generated' ? 'DSS Generated' : 'Manual'}
            </Badge>
        );
    };

    const handleExportCsv = () => {
        const headers = ['Name', 'Release Date', 'Allocation Type', 'Source', 'Quantity', 'Note'];
        const rows = filteredRecords.map(r => [
            r.distribution_name, new Date(r.release_date).toLocaleDateString(),
            r.allocation_type?.name || '', r.source_type, Number(r.total_quantity).toFixed(2), r.note || '',
        ]);
        exportToCsv('distribution-records', headers, rows);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Distribution Records" />
            <div className="flex h-full flex-1 flex-col gap-6 rounded-xl p-4 md:p-6">
                {/* Elevated Page Header & Bento KPI Strip */}
                <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs md:p-6">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex items-start gap-3.5">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
                                <Boxes className="h-6 w-6" />
                            </div>
                            <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2.5">
                                    <h1 className="text-2xl font-bold tracking-tight text-foreground">Distribution Records</h1>
                                    <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                                        {kpiCounts.total.toLocaleString()} Folders
                                    </span>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    Manage agricultural input distribution folders, allocations, and beneficiary releases.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <ExportButtons onExportCsv={handleExportCsv} onExportPdf={exportToPdf} />
                            <Button
                                size="sm"
                                onClick={() => setIsCreateModalOpen(true)}
                                className="h-9 gap-1.5 rounded-lg font-semibold shadow-2xs"
                            >
                                <Plus className="h-4 w-4" />
                                New Distribution
                            </Button>
                        </div>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border/60 pt-5 lg:grid-cols-4">
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Total Distributions</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{kpiCounts.total.toLocaleString()}</p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                <Boxes className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Total Quantity</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                                    {kpiCounts.totalQuantity.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                                </p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                <TrendingUp className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">DSS Generated</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-sky-600 dark:text-sky-400">{kpiCounts.dssGenerated.toLocaleString()}</p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
                                <Truck className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Manual Entries</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">{kpiCounts.manual.toLocaleString()}</p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                <Clock className="h-5 w-5" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main Card */}
                <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
                    <div className="space-y-3 border-b border-border/70 bg-muted/20 p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="relative max-w-sm flex-1">
                                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    placeholder="Search distribution folders or allocation types..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="h-9 rounded-lg bg-background pl-9 text-xs"
                                />
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Select value={filterSourceType} onValueChange={(value: any) => { setFilterSourceType(value); setCurrentPage(1); }}>
                                    <SelectTrigger className="h-9 w-[165px] rounded-lg bg-background text-xs"><SelectValue placeholder="Source" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Sources</SelectItem>
                                        <SelectItem value="dss_generated">DSS Generated</SelectItem>
                                        <SelectItem value="manual">Manual</SelectItem>
                                    </SelectContent>
                                </Select>
                                <div className="inline-flex items-center rounded-lg border border-border bg-background p-0.5">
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
                    </div>

                    {/* Card View */}
                    {viewMode === 'card' && (
                        <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {paginatedRecords.length === 0 ? (
                                <div className="col-span-full flex flex-col items-center justify-center py-12 text-center">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                                        <Boxes className="h-6 w-6" />
                                    </div>
                                    <h3 className="mt-3 text-sm font-semibold text-foreground">No distribution records found</h3>
                                    <p className="mt-1 text-xs text-muted-foreground">Create your first distribution folder to get started.</p>
                                    <Button size="sm" className="mt-4 gap-1.5" onClick={() => setIsCreateModalOpen(true)}>
                                        <Plus className="h-3.5 w-3.5" />
                                        New Distribution
                                    </Button>
                                </div>
                            ) : (
                                paginatedRecords.map((record) => (
                                    <div
                                        key={record.id}
                                        className="group flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-border/80 bg-card transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                                        onClick={() => router.get(`/admin/distribution-records/${record.id}/items`)}
                                    >
                                        <div className="p-4">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="flex min-w-0 flex-1 items-center gap-3">
                                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                                        <FolderOpen className="h-5 w-5" />
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <h3 className="line-clamp-1 text-sm font-bold text-foreground transition-colors group-hover:text-primary">
                                                            {record.distribution_name}
                                                        </h3>
                                                        <div className="mt-1">{getSourceTypeBadge(record.source_type)}</div>
                                                    </div>
                                                </div>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-7 w-7 shrink-0 rounded-lg p-0 text-muted-foreground hover:bg-muted hover:text-foreground"
                                                            onClick={(e) => e.stopPropagation()}
                                                        >
                                                            <MoreVertical className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                                                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); router.get(`/admin/distribution-records/${record.id}/items`); }}><Package className="mr-2 h-4 w-4" />View Items</DropdownMenuItem>
                                                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setPropertiesRecordId(record.id); }}><Info className="mr-2 h-4 w-4" />Properties</DropdownMenuItem>
                                                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); openEditModal(record); }}><Pencil className="mr-2 h-4 w-4" />Edit</DropdownMenuItem>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setSelectedRecord(record); setIsDeleteModalOpen(true); }} className="text-destructive focus:text-destructive"><Trash2 className="mr-2 h-4 w-4" />Delete</DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>

                                            <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2.5 rounded-xl border border-border/60 bg-muted/25 p-3 text-xs">
                                                <div className="min-w-0">
                                                    <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Allocation</span>
                                                    <p className="mt-0.5 truncate font-semibold text-foreground">{record.allocation_type?.name || 'General'}</p>
                                                </div>
                                                <div className="min-w-0">
                                                    <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Quantity</span>
                                                    <p className="mt-0.5 truncate font-semibold text-primary">{Number(record.total_quantity).toLocaleString(undefined, { maximumFractionDigits: 2 })} units</p>
                                                </div>
                                                <div className="col-span-2 flex items-center justify-between border-t border-border/50 pt-2 text-[11px] text-muted-foreground">
                                                    <span className="inline-flex items-center gap-1">
                                                        <Calendar className="h-3 w-3" />
                                                        {new Date(record.release_date).toLocaleDateString()}
                                                    </span>
                                                    {record.items && record.items.length > 0 && (
                                                        <AvatarGroup>
                                                            {(() => {
                                                                const uniqueUsers = Array.from(new Map(record.items.filter(item => item.user_id && item.user).map(item => [item.user!.id, item.user])).values());
                                                                if (uniqueUsers.length === 0) return null;
                                                                const displayUsers = uniqueUsers.slice(0, 3);
                                                                const remainingCount = uniqueUsers.length - 3;
                                                                return (<>
                                                                    {displayUsers.map((user: any) => (<Avatar key={user.id} className="h-5 w-5 border border-background"><AvatarImage src={user.avatar ? `/storage/${user.avatar}` : undefined} /><AvatarFallback className="text-[9px]">{user.first_name && user.last_name ? `${user.first_name[0]}${user.last_name[0]}`.toUpperCase() : 'U'}</AvatarFallback></Avatar>))}
                                                                    {remainingCount > 0 && (<div className="flex h-5 w-5 items-center justify-center rounded-full border border-background bg-muted text-[9px] font-medium">+{remainingCount}</div>)}
                                                                </>);
                                                            })()}
                                                        </AvatarGroup>
                                                    )}
                                                </div>
                                            </div>

                                            {record.note && <p className="mt-2.5 line-clamp-2 text-xs text-muted-foreground">{record.note}</p>}
                                        </div>

                                        <div className="flex items-center gap-2 border-t border-border/60 bg-muted/15 px-4 py-3">
                                            <Button
                                                size="sm"
                                                variant="default"
                                                className="h-8 flex-1 gap-1.5 rounded-lg text-xs font-semibold"
                                                onClick={(e) => { e.stopPropagation(); router.get(`/admin/distribution-records/${record.id}/items`); }}
                                            >
                                                <FolderOpen className="h-3.5 w-3.5" />
                                                Open Folder
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-8 gap-1 rounded-lg bg-background px-2.5 text-xs"
                                                onClick={(e) => { e.stopPropagation(); openEditModal(record); }}
                                            >
                                                <Pencil className="h-3.5 w-3.5" />
                                                Edit
                                            </Button>
                                        </div>
                                    </div>
                                )))
                            }
                        </div>
                    )}

                    {/* List View */}
                    {viewMode === 'list' && (
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                                        <TableHead className="cursor-pointer pl-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground" onClick={() => handleSort('distribution_name')}>
                                            <div className="flex items-center gap-1.5">Folder Name<ArrowUpDown className="h-3.5 w-3.5" /></div>
                                        </TableHead>
                                        <TableHead className="cursor-pointer text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground" onClick={() => handleSort('release_date')}>
                                            <div className="flex items-center gap-1.5">Release Date<ArrowUpDown className="h-3.5 w-3.5" /></div>
                                        </TableHead>
                                        <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Allocation Type</TableHead>
                                        <TableHead className="cursor-pointer text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground" onClick={() => handleSort('source_type')}>
                                            <div className="flex items-center gap-1.5">Source<ArrowUpDown className="h-3.5 w-3.5" /></div>
                                        </TableHead>
                                        <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">Quantity</TableHead>
                                        <TableHead className="pr-4 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {paginatedRecords.length === 0 ? (
                                        <TableRow><TableCell colSpan={6} className="h-32 text-center text-muted-foreground">No records found</TableCell></TableRow>
                                    ) : (
                                        paginatedRecords.map((record) => (
                                            <TableRow key={record.id} className="group cursor-pointer transition-colors hover:bg-muted/40" onClick={() => router.get(`/admin/distribution-records/${record.id}/items`)}>
                                                <TableCell className="pl-4 font-semibold">
                                                    <div className="flex items-center gap-2.5">
                                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                                            <FolderOpen className="h-4 w-4" />
                                                        </div>
                                                        <span className="group-hover:text-primary">{record.distribution_name}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-xs text-muted-foreground"><div className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" />{new Date(record.release_date).toLocaleDateString()}</div></TableCell>
                                                <TableCell className="text-xs font-medium">{record.allocation_type?.name || 'Unknown'}</TableCell>
                                                <TableCell>{getSourceTypeBadge(record.source_type)}</TableCell>
                                                <TableCell className="text-right text-xs font-semibold tabular-nums">{Number(record.total_quantity).toLocaleString(undefined, { maximumFractionDigits: 2 })}</TableCell>
                                                <TableCell className="pr-4 text-right" onClick={(e) => e.stopPropagation()}>
                                                    <div className="inline-flex items-center justify-end gap-1">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-8 px-2.5 text-xs font-medium text-primary hover:bg-primary/10 hover:text-primary"
                                                            onClick={() => router.get(`/admin/distribution-records/${record.id}/items`)}
                                                        >
                                                            Open
                                                        </Button>
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <Button variant="ghost" size="sm" className="h-8 w-8 rounded-lg p-0 text-muted-foreground hover:bg-muted hover:text-foreground" onClick={(e) => e.stopPropagation()}><MoreVertical className="h-4 w-4" /></Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                                                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                                <DropdownMenuSeparator />
                                                                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); router.get(`/admin/distribution-records/${record.id}/items`); }}><Package className="mr-2 h-4 w-4" />View Items</DropdownMenuItem>
                                                                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setPropertiesRecordId(record.id); }}><Info className="mr-2 h-4 w-4" />Properties</DropdownMenuItem>
                                                                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); openEditModal(record); }}><Pencil className="mr-2 h-4 w-4" />Edit</DropdownMenuItem>
                                                                <DropdownMenuSeparator />
                                                                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setSelectedRecord(record); setIsDeleteModalOpen(true); }} className="text-destructive focus:text-destructive"><Trash2 className="mr-2 h-4 w-4" />Delete</DropdownMenuItem>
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

                    {totalPages > 1 && (
                        <div className="border-t p-4">
                            <Pagination currentPage={currentPage} lastPage={totalPages} total={filteredRecords.length} perPage={itemsPerPage} onPageChange={setCurrentPage} />
                        </div>
                    )}
                </div>
            </div>

            {/* Create Modal */}
            <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Create Distribution Record</DialogTitle>
                        <DialogDescription>Add a new distribution list.</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2"><Label>Distribution Name</Label><Input value={formData.distribution_name} onChange={(e) => setFormData({ ...formData, distribution_name: e.target.value })} placeholder="e.g., Fertilizer Distribution Q1 2026" /></div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2"><Label>Allocation Type</Label><Select value={formData.allocation_type_id.toString()} onValueChange={(value) => setFormData({ ...formData, allocation_type_id: parseInt(value) })}><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger><SelectContent>{(allocationTypes || []).map((t) => (<SelectItem key={t.id} value={t.id.toString()}>{t.name}</SelectItem>))}</SelectContent></Select></div>
                            <div className="grid gap-2"><Label>Source Type</Label><Select value={formData.source_type} onValueChange={(value: any) => setFormData({ ...formData, source_type: value })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="manual">Manual</SelectItem><SelectItem value="dss_generated">DSS Generated</SelectItem></SelectContent></Select></div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2"><Label>Total Quantity</Label><Input type="number" min="0" step="0.01" value={formData.total_quantity} onChange={(e) => setFormData({ ...formData, total_quantity: parseFloat(e.target.value) || 0 })} /></div>
                            <div className="grid gap-2"><Label>Release Date</Label><Input type="date" value={formData.release_date} onChange={(e) => setFormData({ ...formData, release_date: e.target.value })} /></div>
                        </div>
                        {formData.source_type === 'dss_generated' && (<div className="grid gap-2"><Label>Allocation Policy (Optional)</Label><Select value={formData.allocation_policy_id.toString()} onValueChange={(value) => setFormData({ ...formData, allocation_policy_id: parseInt(value) })}><SelectTrigger><SelectValue placeholder="Select policy" /></SelectTrigger><SelectContent><SelectItem value="0">None</SelectItem>{(allocationPolicies || []).map((p) => (<SelectItem key={p.id} value={p.id.toString()}>{p.allocation_type?.name || 'Policy'}</SelectItem>))}</SelectContent></Select></div>)}
                        <div className="grid gap-2"><Label>Notes</Label><Input value={formData.note} onChange={(e) => setFormData({ ...formData, note: e.target.value })} placeholder="Optional notes" /></div>
                    </div>
                    <DialogFooter><Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>Cancel</Button><Button onClick={handleCreate}>Create Distribution</Button></DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Edit Modal */}
            <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Edit Distribution Record</DialogTitle>
                        <DialogDescription>Update distribution information.</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2"><Label>Distribution Name</Label><Input value={formData.distribution_name} onChange={(e) => setFormData({ ...formData, distribution_name: e.target.value })} /></div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2"><Label>Allocation Type</Label><Select value={formData.allocation_type_id.toString()} onValueChange={(value) => setFormData({ ...formData, allocation_type_id: parseInt(value) })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{(allocationTypes || []).map((t) => (<SelectItem key={t.id} value={t.id.toString()}>{t.name}</SelectItem>))}</SelectContent></Select></div>
                            <div className="grid gap-2"><Label>Source Type</Label><Select value={formData.source_type} onValueChange={(value: any) => setFormData({ ...formData, source_type: value })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="manual">Manual</SelectItem><SelectItem value="dss_generated">DSS Generated</SelectItem></SelectContent></Select></div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2"><Label>Total Quantity</Label><Input type="number" min="0" step="0.01" value={formData.total_quantity} onChange={(e) => setFormData({ ...formData, total_quantity: parseFloat(e.target.value) || 0 })} /></div>
                            <div className="grid gap-2"><Label>Release Date</Label><Input type="date" value={formData.release_date} onChange={(e) => setFormData({ ...formData, release_date: e.target.value })} /></div>
                        </div>
                        {formData.source_type === 'dss_generated' && (<div className="grid gap-2"><Label>Allocation Policy (Optional)</Label><Select value={formData.allocation_policy_id.toString()} onValueChange={(value) => setFormData({ ...formData, allocation_policy_id: parseInt(value) })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="0">None</SelectItem>{(allocationPolicies || []).map((p) => (<SelectItem key={p.id} value={p.id.toString()}>{p.allocation_type?.name || 'Policy'}</SelectItem>))}</SelectContent></Select></div>)}
                        <div className="grid gap-2"><Label>Notes</Label><Input value={formData.note} onChange={(e) => setFormData({ ...formData, note: e.target.value })} /></div>
                    </div>
                    <DialogFooter><Button variant="outline" onClick={() => setIsEditModalOpen(false)}>Cancel</Button><Button onClick={handleUpdate}>Update</Button></DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Modal */}
            <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Distribution Record</DialogTitle>
                        <DialogDescription>Are you sure you want to delete "{selectedRecord?.distribution_name}"? This action cannot be undone.</DialogDescription>
                    </DialogHeader>
                    <DialogFooter><Button variant="outline" onClick={() => setIsDeleteModalOpen(false)}>Cancel</Button><Button variant="destructive" onClick={handleDelete}>Delete</Button></DialogFooter>
                </DialogContent>
            </Dialog>

            <RecordPropertiesModal
                type="distribution-record"
                recordId={propertiesRecordId}
                open={propertiesRecordId !== null}
                onOpenChange={(open) => {
                    if (!open) setPropertiesRecordId(null);
                }}
            />
        </AppLayout>
    );
}
