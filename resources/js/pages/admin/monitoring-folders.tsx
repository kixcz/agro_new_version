import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type CropMonitoringFolder, type CropMonitoringCategory, type Commodity, type Variety } from '@/types';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
    Plus,
    FolderOpen,
    LayoutGrid,
    List,
    Info,
    Search,
    Calendar,
    Users,
    Pencil,
    Eye,
    MoreVertical,
    PictureInPicture,
    ClipboardList,
    Layers,
    FolderTree,
    RefreshCw,
    Trash2
} from 'lucide-react';
import { useState, useMemo } from 'react';
import { KpiCard } from '@/components/agro-profiler/kpi-card';
import { RecordPropertiesModal } from '@/components/record-properties-modal';
import { Pagination } from '@/components/agro-profiler/pagination';
import { ExportButtons } from '@/components/agro-profiler/export-buttons';
import { exportToCsv, exportToPdf } from '@/lib/export';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Monitoring Folders',
        href: '/admin/monitoring-folders',
    },
];

interface Props {
    folders: {
        data: CropMonitoringFolder[];
        links: any[];
        current_page: number;
        last_page: number;
        total?: number;
    };
    categories: CropMonitoringCategory[];
    commodities: Commodity[];
    filters: {
        category_id?: string;
        commodity_id?: string;
        search?: string;
    };
}

export default function MonitoringFolders({ folders, categories, commodities, filters }: Props) {
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [propertiesFolderId, setPropertiesFolderId] = useState<number | null>(null);
    const [selectedFolder, setSelectedFolder] = useState<CropMonitoringFolder | null>(null);
    const [viewMode, setViewMode] = useState<'card' | 'list'>('card');
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [selectedCategory, setSelectedCategory] = useState(filters.category_id || '');
    const [selectedCommodity, setSelectedCommodity] = useState(filters.commodity_id || '');

    const createForm = useForm({
        folder_name: '',
        description: '',
        category_id: '',
        commodity_id: '',
        variety_id: '',
    });

    const editForm = useForm({
        folder_name: '',
        description: '',
        category_id: '',
        commodity_id: '',
        variety_id: '',
    });

    // KPI computations
    const totalFolders = folders.total || folders.data.length;
    const totalUpdates = folders.data.reduce((sum, f) => sum + (f.items_count || 0), 0);
    const uniqueCategories = new Set(folders.data.map((f) => f.category_id)).size;
    const totalPages = folders.last_page || 1;

    const handleFilter = () => {
        router.get(route('admin.monitoring-folders.index'), {
            search: searchTerm,
            category_id: selectedCategory,
            commodity_id: selectedCommodity,
        }, {
            preserveState: false,
            replace: true,
        });
    };

    const handleCreate = () => {
        createForm.post(route('admin.monitoring-folders.store'), {
            onSuccess: () => {
                createForm.reset();
                setIsCreateOpen(false);
            },
        });
    };

    const handleEdit = (folder: CropMonitoringFolder) => {
        setSelectedFolder(folder);
        editForm.setData({
            folder_name: folder.folder_name,
            description: folder.description || '',
            category_id: String(folder.category_id),
            commodity_id: String(folder.commodity_id),
            variety_id: String(folder.variety_id),
        });
        setIsEditOpen(true);
    };

    const handleUpdate = () => {
        if (!selectedFolder) return;
        editForm.put(route('admin.monitoring-folders.update', selectedFolder.crop_monitoring_folder_id), {
            onSuccess: () => {
                editForm.reset();
                setIsEditOpen(false);
                setSelectedFolder(null);
            },
        });
    };

    const handleDelete = (id: number) => {
        if (confirm('Are you sure you want to delete this folder? All timeline items will be deleted.')) {
            router.delete(route('admin.monitoring-folders.destroy', id));
        }
    };

    const handleRefresh = () => router.reload();

    const handleExportCsv = () => {
        const headers = ['ID', 'Folder Name', 'Category', 'Commodity', 'Updates', 'Last Updated'];
        const rows = folders.data.map((f) => [
            f.crop_monitoring_folder_id,
            f.folder_name,
            f.category?.category_name || '-',
            f.commodity?.name || '-',
            f.items_count || 0,
            new Date(f.updated_at).toLocaleDateString(),
        ]);
        exportToCsv('monitoring-folders', headers, rows);
    };

    const handlePageChange = (page: number) => {
        router.get(route('admin.monitoring-folders.index'), {
            page: page,
            search: searchTerm,
            category_id: selectedCategory,
            commodity_id: selectedCommodity,
        }, {
            preserveState: true,
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Monitoring Folders" />

            <div className="flex h-full flex-1 flex-col gap-6 rounded-xl p-4 md:p-6">
                {/* Elevated Page Header & Bento KPI Strip */}
                <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs md:p-6">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex items-start gap-3.5">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
                                <FolderTree className="h-6 w-6" />
                            </div>
                            <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2.5">
                                    <h1 className="text-2xl font-bold tracking-tight text-foreground">Monitoring Folders</h1>
                                    <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                                        {totalFolders.toLocaleString()} Folders
                                    </span>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    Organize and track crop monitoring timelines, field observations, and formal reports.
                                </p>
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <ExportButtons onExportCsv={handleExportCsv} onExportPdf={exportToPdf} />
                            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                                <DialogTrigger asChild>
                                    <Button size="sm" className="h-9 gap-1.5 rounded-lg font-semibold shadow-2xs">
                                        <Plus className="h-4 w-4" />
                                        New Folder
                                    </Button>
                                </DialogTrigger>
                            <DialogContent className="max-w-2xl">
                                <DialogHeader>
                                    <DialogTitle>Create Monitoring Folder</DialogTitle>
                                    <DialogDescription>Start a new crop monitoring project</DialogDescription>
                                </DialogHeader>
                                <div className="grid gap-4 py-4">
                                    <div className="grid gap-2">
                                        <Label htmlFor="folder-name">Folder Name</Label>
                                        <Input
                                            id="folder-name"
                                            value={createForm.data.folder_name}
                                            onChange={(e) => createForm.setData('folder_name', e.target.value)}
                                            placeholder="e.g., Rice Blast Monitoring - Field A"
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="description">Description</Label>
                                        <Textarea
                                            id="description"
                                            value={createForm.data.description}
                                            onChange={(e) => createForm.setData('description', e.target.value)}
                                            placeholder="Describe the monitoring purpose..."
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="grid gap-2">
                                            <Label>Category</Label>
                                            <Select
                                                value={createForm.data.category_id}
                                                onValueChange={(value) => createForm.setData('category_id', value)}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select category" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {categories.map((cat) => (
                                                        <SelectItem key={cat.crop_monitoring_category_id} value={String(cat.crop_monitoring_category_id)}>
                                                            {cat.category_name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="grid gap-2">
                                            <Label>Commodity</Label>
                                            <Select
                                                value={createForm.data.commodity_id}
                                                onValueChange={(value) => createForm.setData('commodity_id', value)}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select commodity" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {commodities.map((comm) => (
                                                        <SelectItem key={comm.id} value={String(comm.id)}>
                                                            {comm.name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                    <div className="grid gap-2">
                                        <Label>Variety</Label>
                                        <Select
                                            value={createForm.data.variety_id}
                                            onValueChange={(value) => createForm.setData('variety_id', value)}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select variety" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="1">Sample Variety 1</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                <DialogFooter>
                                    <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
                                    <Button onClick={handleCreate} disabled={createForm.processing}>Create Folder</Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    </div>
                </div>

                    <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border/60 pt-5 lg:grid-cols-4">
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Total Folders</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{totalFolders.toLocaleString()}</p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                <FolderTree className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Total Updates</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{totalUpdates.toLocaleString()}</p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                <PictureInPicture className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Categories</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-sky-600 dark:text-sky-400">{uniqueCategories.toLocaleString()}</p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
                                <Layers className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">This Page</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{folders.data.length.toLocaleString()}</p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                <ClipboardList className="h-5 w-5" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main Container */}
                <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
                    {/* Filters */}
                    <div className="space-y-3 border-b border-border/70 bg-muted/20 p-4">
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                            <div className="grid flex-1 gap-2.5 sm:grid-cols-3">
                                <div className="relative">
                                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        placeholder="Search folders..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleFilter()}
                                        className="h-9 rounded-lg bg-background pl-9 text-xs"
                                    />
                                </div>
                                <Select value={selectedCategory || 'all'} onValueChange={(value) => setSelectedCategory(value === 'all' ? '' : value)}>
                                    <SelectTrigger className="h-9 rounded-lg bg-background text-xs">
                                        <SelectValue placeholder="All Categories" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Categories</SelectItem>
                                        {categories.map((cat) => (
                                            <SelectItem key={cat.crop_monitoring_category_id} value={String(cat.crop_monitoring_category_id)}>
                                                {cat.category_name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <Select value={selectedCommodity || 'all'} onValueChange={(value) => setSelectedCommodity(value === 'all' ? '' : value)}>
                                    <SelectTrigger className="h-9 rounded-lg bg-background text-xs">
                                        <SelectValue placeholder="All Commodities" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Commodities</SelectItem>
                                        {commodities.map((comm) => (
                                            <SelectItem key={comm.id} value={String(comm.id)}>
                                                {comm.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="flex items-center gap-2">
                                <Button size="sm" onClick={handleFilter} className="h-9 rounded-lg px-4 text-xs font-semibold">Apply Filters</Button>
                                <div className="inline-flex items-center rounded-lg border border-border bg-background p-0.5">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setViewMode('card');
                                            router.get('/admin/monitoring-folders', { ...filters, page: 1, per_page: 12 }, { preserveState: true, preserveScroll: true, replace: true });
                                        }}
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
                                        onClick={() => {
                                            setViewMode('list');
                                            router.get('/admin/monitoring-folders', { ...filters, page: 1, per_page: 10 }, { preserveState: true, preserveScroll: true, replace: true });
                                        }}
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
                        folders.data.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-12 text-center">
                                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                                    <FolderTree className="h-6 w-6" />
                                </div>
                                <h3 className="mt-3 text-sm font-semibold text-foreground">No monitoring folders found</h3>
                                <p className="mt-1 text-xs text-muted-foreground">Create a new folder or adjust your filters.</p>
                            </div>
                        ) : (
                        <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {folders.data.map((folder) => (
                                <div
                                    key={folder.crop_monitoring_folder_id}
                                    className="group flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-border/80 bg-card transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                                    onClick={() => router.visit(route('admin.monitoring-folders.show', folder.crop_monitoring_folder_id))}
                                >
                                    <div className="p-4">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex min-w-0 flex-1 items-center gap-3">
                                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                                    <FolderOpen className="h-5 w-5" />
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <h3 className="line-clamp-1 text-sm font-bold text-foreground transition-colors group-hover:text-primary">
                                                        {folder.folder_name}
                                                    </h3>
                                                    <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                                                        <Calendar className="h-3 w-3" />
                                                        {new Date(folder.updated_at).toLocaleDateString()}
                                                    </p>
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
                                                        router.visit(route('admin.monitoring-folders.show', folder.crop_monitoring_folder_id));
                                                    }}>
                                                        <Eye className="mr-2 h-4 w-4" />
                                                        View Folder
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onClick={(e) => {
                                                        e.stopPropagation();
                                                        setPropertiesFolderId(folder.crop_monitoring_folder_id);
                                                    }}>
                                                        <Info className="mr-2 h-4 w-4" />
                                                        Properties
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleEdit(folder);
                                                    }}>
                                                        <Pencil className="mr-2 h-4 w-4" />
                                                        Edit
                                                    </DropdownMenuItem>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleDelete(folder.crop_monitoring_folder_id);
                                                        }}
                                                        className="text-destructive focus:text-destructive"
                                                    >
                                                        <Trash2 className="mr-2 h-4 w-4" />
                                                        Delete Folder
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </div>

                                        <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">
                                            {folder.description || 'No monitoring description provided.'}
                                        </p>

                                        <div className="mt-3 flex flex-wrap gap-1.5">
                                            {folder.category && (
                                                <Badge variant="outline" className="rounded-full text-[10px] font-medium">{folder.category.category_name}</Badge>
                                            )}
                                            {folder.commodity && (
                                                <Badge variant="secondary" className="rounded-full text-[10px] font-medium">{folder.commodity.name}</Badge>
                                            )}
                                        </div>

                                        <div className="mt-3.5 flex items-center justify-between rounded-xl border border-border/60 bg-muted/25 px-3 py-2 text-xs">
                                            <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                                                <PictureInPicture className="h-3.5 w-3.5 text-primary" />
                                                {folder.items_count || 0} {folder.items_count === 1 ? 'update' : 'updates'}
                                            </span>
                                            {folder.updaters && folder.updaters.length > 0 && (
                                                <AvatarGroup>
                                                    {folder.updaters.slice(0, 3).map((updater, idx) => (
                                                        <Avatar key={idx} className="h-6 w-6 border border-background">
                                                            <AvatarImage
                                                                src={updater.user.avatar || undefined}
                                                                alt={`${updater.user.first_name} ${updater.user.last_name}`}
                                                            />
                                                            <AvatarFallback className="text-[9px]">
                                                                {updater.user.first_name[0]}{updater.user.last_name[0]}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                    ))}
                                                    {folder.updaters.length > 3 && (
                                                        <AvatarGroupCount users={folder.updaters}>
                                                            +{folder.updaters.length - 3}
                                                        </AvatarGroupCount>
                                                    )}
                                                </AvatarGroup>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 border-t border-border/60 bg-muted/15 px-4 py-3">
                                        <Button
                                            size="sm"
                                            variant="default"
                                            className="h-8 flex-1 gap-1.5 rounded-lg text-xs font-semibold"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                router.visit(route('admin.monitoring-folders.show', folder.crop_monitoring_folder_id));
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
                                                handleEdit(folder);
                                            }}
                                        >
                                            <Pencil className="h-3.5 w-3.5" />
                                            Edit
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                        )
                    )}

                    {/* List View */}
                    {viewMode === 'list' && (
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                                        <TableHead className="pl-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Folder Name</TableHead>
                                        <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Category</TableHead>
                                        <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Commodity / Variety</TableHead>
                                        <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Updates</TableHead>
                                        <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Last Updated</TableHead>
                                        <TableHead className="pr-4 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {folders.data.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                                                No monitoring folders found.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                    folders.data.map((folder) => (
                                        <TableRow
                                            key={folder.crop_monitoring_folder_id}
                                            className="group cursor-pointer transition-colors hover:bg-muted/40"
                                            onClick={() => router.visit(route('admin.monitoring-folders.show', folder.crop_monitoring_folder_id))}
                                        >
                                            <TableCell className="pl-4 font-semibold">
                                                <div className="flex items-center gap-2.5">
                                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                                        <FolderOpen className="h-4 w-4" />
                                                    </div>
                                                    <span className="group-hover:text-primary">{folder.folder_name}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                {folder.category ? (
                                                    <Badge variant="outline" className="rounded-full text-[11px] font-medium">{folder.category.category_name}</Badge>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground">—</span>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-xs font-medium">
                                                {folder.commodity?.name || '—'}
                                                {folder.variety && <span className="text-muted-foreground"> / {folder.variety.name}</span>}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="secondary" className="rounded-full text-[11px] font-semibold">{folder.items_count || 0}</Badge>
                                            </TableCell>
                                            <TableCell className="text-xs text-muted-foreground">{new Date(folder.updated_at).toLocaleDateString()}</TableCell>
                                            <TableCell className="pr-4 text-right" onClick={(e) => e.stopPropagation()}>
                                                <div className="inline-flex items-center justify-end gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-8 px-2.5 text-xs font-medium text-primary hover:bg-primary/10 hover:text-primary"
                                                        onClick={() => router.visit(route('admin.monitoring-folders.show', folder.crop_monitoring_folder_id))}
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
                                                            <DropdownMenuItem onClick={() => {
                                                                router.visit(route('admin.monitoring-folders.show', folder.crop_monitoring_folder_id));
                                                            }}>
                                                                <Eye className="mr-2 h-4 w-4" />
                                                                View Folder
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setPropertiesFolderId(folder.crop_monitoring_folder_id); }}>
                                                                <Info className="mr-2 h-4 w-4" />
                                                                Properties
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => handleEdit(folder)}>
                                                                <Pencil className="mr-2 h-4 w-4" />
                                                                Edit
                                                            </DropdownMenuItem>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem
                                                                onClick={() => handleDelete(folder.crop_monitoring_folder_id)}
                                                                className="text-destructive focus:text-destructive"
                                                            >
                                                                <Trash2 className="mr-2 h-4 w-4" />
                                                                Delete Folder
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
                                currentPage={folders.current_page}
                                lastPage={totalPages}
                                total={folders.total || folders.data.length}
                                perPage={folders.data.length}
                                onPageChange={handlePageChange}
                            />
                        </div>
                    )}
                </div>
            </div>

            {/* Edit Dialog */}
            <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Edit Monitoring Folder</DialogTitle>
                        <DialogDescription>Update folder information</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="edit-folder-name">Folder Name</Label>
                            <Input
                                id="edit-folder-name"
                                value={editForm.data.folder_name}
                                onChange={(e) => editForm.setData('folder_name', e.target.value)}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="edit-description">Description</Label>
                            <Textarea
                                id="edit-description"
                                value={editForm.data.description}
                                onChange={(e) => editForm.setData('description', e.target.value)}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label>Category</Label>
                                <Select
                                    value={editForm.data.category_id}
                                    onValueChange={(value) => editForm.setData('category_id', value)}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select category" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {categories.map((cat) => (
                                            <SelectItem key={cat.crop_monitoring_category_id} value={String(cat.crop_monitoring_category_id)}>
                                                {cat.category_name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-2">
                                <Label>Commodity</Label>
                                <Select
                                    value={editForm.data.commodity_id}
                                    onValueChange={(value) => editForm.setData('commodity_id', value)}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select commodity" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {commodities.map((comm) => (
                                            <SelectItem key={comm.id} value={String(comm.id)}>
                                                {comm.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="grid gap-2">
                            <Label>Variety</Label>
                            <Select
                                value={editForm.data.variety_id}
                                onValueChange={(value) => editForm.setData('variety_id', value)}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select variety" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="1">Sample Variety 1</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
                        <Button onClick={handleUpdate} disabled={editForm.processing}>Update</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <RecordPropertiesModal
                type="monitoring-folder"
                recordId={propertiesFolderId}
                open={propertiesFolderId !== null}
                onOpenChange={(open) => {
                    if (!open) setPropertiesFolderId(null);
                }}
            />
        </AppLayout>
    );
}
