import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type Farmer, type Farm } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { ArrowUpDown, MoreVertical, Pencil, Plus, Search, Filter, Trash2, Eye, QrCode, MapPin, LandPlot, Users, CalendarDays, BarChart3, PieChartIcon, Ruler, Leaf, Shield, FileText, History, Info, LayoutGrid, List, Check } from 'lucide-react';
import { useState, useMemo } from 'react';
import { FarmReportModal } from '@/components/farm-report-modal';
import { RecordPropertiesModal } from '@/components/record-properties-modal';
import { QRCodeSVG } from 'qrcode.react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { KpiCard } from '@/components/agro-profiler/kpi-card';
import { Pagination } from '@/components/agro-profiler/pagination';
import { ExportButtons } from '@/components/agro-profiler/export-buttons';
import { NarrativeCard } from '@/components/agro-profiler/narrative-card';
import { DashboardDateFilter, type DateRange } from '@/components/agro-profiler/dashboard-date-filter';
import { exportToCsv, exportToPdf } from '@/lib/export';
import BarChart from '@/components/charts/BarChart';
import PieChart from '@/components/charts/PieChart';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Farms',
        href: '/admin/farms',
    },
];

type SortField = 'fid' | 'farmer_name' | 'parcel_count' | 'created_at';
type SortOrder = 'asc' | 'desc';

interface FarmAnalytics {
    total_farms: number;
    total_parcels: number;
    total_area: number;
    unique_farmers: number;
    avg_parcel_area: number;
    parcel_count_dist: { name: string; count: number }[];
    area_size_dist: { name: string; count: number }[];
    barangay_dist: { name: string; count: number }[];
    ownership_dist: { name: string; count: number }[];
    farm_type_dist: { name: string; count: number }[];
    organic_dist: { name: string; count: number }[];
    ancestral_dist: { name: string; count: number }[];
    doc_type_dist: { name: string; count: number }[];
    narrative: string;
    date_range: DateRange | null;
}

interface FarmsProps {
    farms: any; // Laravel paginator with data property
    analytics: FarmAnalytics;
}

export default function FarmsIndex({ farms, analytics }: FarmsProps) {
    const [dateRange, setDateRange] = useState<DateRange | null>(analytics.date_range);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortField, setSortField] = useState<SortField>('fid');
    const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
    const [filterFarmer, setFilterFarmer] = useState<string>('all');
    const [isQrModalOpen, setIsQrModalOpen] = useState(false);
    const [isReportModalOpen, setIsReportModalOpen] = useState(false);
    const [reportModalTab, setReportModalTab] = useState<'config' | 'history'>('config');
    const [propertiesFarmId, setPropertiesFarmId] = useState<number | null>(null);
    const [selectedFarm, setSelectedFarm] = useState<any>(null);
    const [currentPage, setCurrentPage] = useState(farms.current_page || 1);
    const [selectedFarmIds, setSelectedFarmIds] = useState<number[]>([]);
    const [viewMode, setViewMode] = useState<'list' | 'card'>(() => {
        if (typeof window !== 'undefined') {
            return (localStorage.getItem('farmViewMode') as 'list' | 'card') || 'list';
        }
        return 'list';
    });

    const toggleSelectFarm = (id: number) => {
        setSelectedFarmIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
        );
    };

    const switchViewMode = (mode: 'list' | 'card') => {
        setViewMode(mode);
        if (typeof window !== 'undefined') {
            localStorage.setItem('farmViewMode', mode);
        }
        const perPage = mode === 'card' ? 12 : 10;
        router.get(
            '/admin/farms',
            {
                page: 1,
                per_page: perPage,
                search: searchTerm || undefined,
                farmer_id: filterFarmer !== 'all' ? filterFarmer : undefined,
                sort: sortField,
                order: sortOrder,
                ...(dateRange ? { date_start: dateRange.start, date_end: dateRange.end } : {}),
            },
            { preserveState: true, preserveScroll: true },
        );
    };

    useEffect(() => {
        const expected = viewMode === 'card' ? 12 : 10;
        if (farms.per_page && farms.per_page !== expected) {
            router.get(
                '/admin/farms',
                {
                    page: 1,
                    per_page: expected,
                    search: searchTerm || undefined,
                    farmer_id: filterFarmer !== 'all' ? filterFarmer : undefined,
                    sort: sortField,
                    order: sortOrder,
                    ...(dateRange ? { date_start: dateRange.start, date_end: dateRange.end } : {}),
                },
                { preserveState: true, preserveScroll: true, replace: true },
            );
        }
    }, []);

    // Convert farms.data to array (Laravel pagination)
    const farmsArray = farms.data || [];

    // Get unique farmers for filter
    const uniqueFarmers = useMemo(() => {
        const farmerMap = new Map();
        farmsArray.forEach((farm: any) => {
            if (!farmerMap.has(farm.farmer.id)) {
                farmerMap.set(farm.farmer.id, farm.farmer);
            }
        });
        return Array.from(farmerMap.values());
    }, [farms]);

    // Filter and sort farms (client-side filtering/sorting on current page)
    const filteredFarms = useMemo(() => {
        let result = [...farmsArray];

        // Search filter
        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            result = result.filter(
                (farm) =>
                    (farm.fid || '').toLowerCase().includes(term) ||
                    farm.farmer.first_name.toLowerCase().includes(term) ||
                    farm.farmer.last_name.toLowerCase().includes(term)
            );
        }

        // Farmer filter
        if (filterFarmer !== 'all') {
            result = result.filter((farm) => farm.farmer.id.toString() === filterFarmer);
        }

        // Sort
        result.sort((a, b) => {
            let comparison = 0;
            
            switch (sortField) {
                case 'fid':
                    comparison = (a.fid || `FARM-${a.id}`).localeCompare(b.fid || `FARM-${b.id}`);
                    break;
                case 'farmer_name':
                    const aName = `${a.farmer.first_name} ${a.farmer.last_name}`;
                    const bName = `${b.farmer.first_name} ${b.farmer.last_name}`;
                    comparison = aName.localeCompare(bName);
                    break;
                case 'parcel_count':
                    comparison = (a.farm_parcels_count || 0) - (b.farm_parcels_count || 0);
                    break;
                case 'created_at':
                    comparison = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
                    break;
            }
            
            return sortOrder === 'asc' ? comparison : -comparison;
        });

        return result;
    }, [farmsArray, searchTerm, sortField, sortOrder, filterFarmer]);

    const handleSort = (field: SortField) => {
        if (sortField === field) {
            setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
        } else {
            setSortField(field);
            setSortOrder('asc');
        }
        router.get('/admin/farms', { page: 1, search: searchTerm || undefined, farmer_id: filterFarmer !== 'all' ? filterFarmer : undefined, sort: field, order: sortOrder === 'asc' ? 'desc' : 'asc' }, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const resetFilters = () => {
        setSearchTerm('');
        setFilterFarmer('all');
        router.get('/admin/farms', { page: 1 }, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleDelete = (farmId: number) => {
        if (confirm('Are you sure you want to delete this farm? This action cannot be undone.')) {
            router.delete(`/admin/farms/${farmId}`, {
                preserveScroll: false,
            });
        }
    };

    const handleSearch = (value: string) => {
        setSearchTerm(value);
        setTimeout(() => {
            router.get('/admin/farms', { page: 1, search: value || undefined, farmer_id: filterFarmer !== 'all' ? filterFarmer : undefined, sort: sortField, order: sortOrder }, {
                preserveState: true,
                preserveScroll: true,
            });
        }, 300);
    };

    const handleFarmerFilter = (value: string) => {
        setFilterFarmer(value);
        router.get('/admin/farms', { page: 1, search: searchTerm || undefined, farmer_id: value !== 'all' ? value : undefined, sort: sortField, order: sortOrder }, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    // KPI counts
    const totalParcels = farmsArray.reduce((sum: number, f: any) => sum + (f.farm_parcels_count || 0), 0);

    const handleDateFilterChange = (range: DateRange | null) => {
        setDateRange(range);
        const params: Record<string, string> = {};
        if (range) {
            params.date_start = range.start;
            params.date_end = range.end;
        }
        router.get('/admin/farms', params, { preserveState: true, replace: true });
    };

    const handleExportCsv = () => {
        const headers = ['ID', 'FID', 'Farmer', 'Parcels', 'Created'];
        const rows = filteredFarms.map((f: any) => [
            f.id, f.fid || `FARM-${f.id}`, `${f.farmer.first_name} ${f.farmer.last_name}`,
            f.farm_parcels_count || 0, new Date(f.created_at).toLocaleDateString(),
        ]);
        exportToCsv('farms', headers, rows);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Farms" />
            <div className="flex h-full flex-1 flex-col gap-6 rounded-xl p-4 md:p-6">
                {/* Elevated Page Header & Bento KPI Strip */}
                <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs md:p-6">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex items-start gap-3.5">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
                                <LandPlot className="h-6 w-6" />
                            </div>
                            <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2.5">
                                    <h1 className="text-2xl font-bold tracking-tight text-foreground">Farms Registry</h1>
                                    <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                                        {(farms.total || farmsArray.length).toLocaleString()} Registered
                                    </span>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    Manage farm profiles, land parcels, ownership records, and formal reports.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <ExportButtons onExportCsv={handleExportCsv} onExportPdf={exportToPdf} />
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setReportModalTab('history');
                                    setIsReportModalOpen(true);
                                }}
                                className="h-9 gap-1.5 rounded-lg"
                            >
                                <History className="h-4 w-4" />
                                <span className="hidden sm:inline">Audit History</span>
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setReportModalTab('config');
                                    setIsReportModalOpen(true);
                                }}
                                className="h-9 gap-1.5 rounded-lg border-primary/30 text-primary hover:bg-primary/10 hover:text-primary"
                            >
                                <FileText className="h-4 w-4" />
                                Formal Report
                            </Button>
                            <Button
                                size="sm"
                                onClick={() => router.visit('/admin/farmers')}
                                className="h-9 gap-1.5 rounded-lg font-semibold shadow-2xs"
                            >
                                <Plus className="h-4 w-4" />
                                Add Farm via Farmer
                            </Button>
                        </div>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border/60 pt-5 lg:grid-cols-4">
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Total Farms</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{(farms.total || farmsArray.length).toLocaleString()}</p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                <MapPin className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Total Parcels</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                                    {(analytics.total_parcels ?? totalParcels).toLocaleString()}
                                </p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                <LandPlot className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Unique Farmers</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                                    {(analytics.unique_farmers ?? uniqueFarmers.length).toLocaleString()}
                                </p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
                                <Users className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Total Area</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                                    {Number(analytics.total_area || 0).toLocaleString(undefined, { maximumFractionDigits: 1 })} <span className="text-xs font-medium text-muted-foreground">ha</span>
                                </p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                <Ruler className="h-5 w-5" />
                            </div>
                        </div>
                    </div>
                </div>

                <FarmReportModal
                    open={isReportModalOpen}
                    onOpenChange={setIsReportModalOpen}
                    defaultTab={reportModalTab}
                />

                <RecordPropertiesModal
                    type="farm"
                    recordId={propertiesFarmId}
                    open={propertiesFarmId !== null}
                    onOpenChange={(open) => {
                        if (!open) setPropertiesFarmId(null);
                    }}
                />

                {/* Tabs */}
                <Tabs defaultValue="farms" className="flex flex-col gap-5">
                    <TabsList className="h-auto w-fit gap-1 rounded-xl border border-border/80 bg-muted/40 p-1">
                        <TabsTrigger
                            value="farms"
                            className="gap-2 rounded-lg px-4 py-2 text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-xs"
                        >
                            <MapPin className="h-4 w-4" />
                            Farms Directory
                            <span className="rounded-full bg-background/20 px-1.5 py-0.5 text-[10px]">
                                {farms.total || farmsArray.length}
                            </span>
                        </TabsTrigger>
                        <TabsTrigger
                            value="analytics"
                            className="gap-2 rounded-lg px-4 py-2 text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-xs"
                        >
                            <BarChart3 className="h-4 w-4" />
                            Reports & Analytics
                        </TabsTrigger>
                    </TabsList>

                    {/* ─── Farms Tab ─────────────────────────────────────── */}
                    <TabsContent value="farms" className="flex flex-col gap-5">
                {/* Main Table Card */}
                <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
                    <div className="space-y-3 border-b border-border/70 bg-muted/20 p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="relative max-w-sm flex-1">
                                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    placeholder="Search FID or farmer..."
                                    value={searchTerm}
                                    onChange={(e) => handleSearch(e.target.value)}
                                    className="h-9 rounded-lg bg-background pl-9 text-xs"
                                />
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Select value={filterFarmer} onValueChange={handleFarmerFilter}>
                                    <SelectTrigger className="h-9 w-[210px] rounded-lg bg-background text-xs">
                                        <Filter className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                                        <SelectValue placeholder="Filter by farmer" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Farmers</SelectItem>
                                        {uniqueFarmers.map((farmer) => (
                                            <SelectItem key={farmer.id} value={farmer.id.toString()}>
                                                {`${farmer.first_name} ${farmer.last_name}`}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>

                                {(searchTerm || filterFarmer !== 'all') && (
                                    <Button variant="ghost" size="sm" onClick={resetFilters} className="h-9 rounded-lg text-xs">
                                        Clear
                                    </Button>
                                )}

                                <div className="inline-flex items-center rounded-lg border border-border bg-background p-0.5">
                                    <button
                                        type="button"
                                        onClick={() => switchViewMode('card')}
                                        className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors ${
                                            viewMode === 'card'
                                                ? 'bg-primary text-primary-foreground shadow-2xs'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                        title="Grid view (12 per page)"
                                    >
                                        <LayoutGrid className="h-3.5 w-3.5" />
                                        <span>Grid</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => switchViewMode('list')}
                                        className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors ${
                                            viewMode === 'list'
                                                ? 'bg-primary text-primary-foreground shadow-2xs'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                        title="List view (10 per page)"
                                    >
                                        <List className="h-3.5 w-3.5" />
                                        <span>List</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                        {selectedFarmIds.length > 0 && (
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/10 px-3.5 py-2 text-xs">
                                <div className="flex items-center gap-2 font-semibold text-foreground">
                                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                                        {selectedFarmIds.length}
                                    </span>
                                    <span>farm{selectedFarmIds.length === 1 ? '' : 's'} selected</span>
                                </div>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setSelectedFarmIds([])}
                                    className="h-7 rounded-lg text-xs"
                                >
                                    Clear Selection
                                </Button>
                            </div>
                        )}
                    </div>

                    {viewMode === 'card' && (
                        <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {filteredFarms.length === 0 ? (
                                <div className="col-span-full flex flex-col items-center justify-center py-12 text-center">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                                        <MapPin className="h-6 w-6" />
                                    </div>
                                    <h3 className="mt-3 text-sm font-semibold text-foreground">No farms found</h3>
                                    <p className="mt-1 text-xs text-muted-foreground">Try adjusting your search or filter criteria.</p>
                                </div>
                            ) : (
                                filteredFarms.map((farm: any) => {
                                    const isSelected = selectedFarmIds.includes(farm.id);
                                    const farmArea = (farm.farm_parcels || farm.farmParcels || []).reduce(
                                        (sum: number, p: any) => sum + Number(p.total_farm_area || 0),
                                        0,
                                    );
                                    return (
                                        <div
                                            key={farm.id}
                                            role="checkbox"
                                            aria-checked={isSelected}
                                            onClick={() => toggleSelectFarm(farm.id)}
                                            className={`group relative flex cursor-pointer select-none flex-col justify-between overflow-hidden rounded-2xl border bg-card transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md ${
                                                isSelected
                                                    ? 'border-2 border-primary bg-primary/10 ring-2 ring-primary/25 shadow-sm dark:bg-primary/15'
                                                    : 'border-border/80 hover:border-primary/40'
                                            }`}
                                        >
                                            {isSelected && (
                                                <div className="pointer-events-none absolute right-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground shadow-xs">
                                                    <Check className="h-2.5 w-2.5" />
                                                    Selected
                                                </div>
                                            )}
                                            {/* Farm Photo Banner */}
                                            <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-border/60 bg-muted/35">
                                                {farm.photo_path ? (
                                                    <img
                                                        src={`/storage/${farm.photo_path}`}
                                                        alt={`Farm ${farm.fid || farm.id}`}
                                                        loading="lazy"
                                                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                                                    />
                                                ) : (
                                                    <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-muted-foreground/60">
                                                        <LandPlot className="h-7 w-7" aria-hidden="true" />
                                                        <span className="text-[10px] font-medium">No farm photo</span>
                                                    </div>
                                                )}
                                                {farm.latitude != null && farm.longitude != null && (
                                                    <div className="pointer-events-none absolute bottom-2 left-2">
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-background/90 px-2 py-0.5 font-mono text-[10px] font-semibold text-foreground shadow-2xs backdrop-blur-xs">
                                                            <MapPin className="h-2.5 w-2.5 text-primary" aria-hidden="true" />
                                                            {Number(farm.latitude).toFixed(4)}, {Number(farm.longitude).toFixed(4)}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="p-4">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="flex min-w-0 flex-1 items-center gap-3">
                                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                                            <LandPlot className="h-5 w-5" />
                                                        </div>
                                                        <div className="min-w-0 flex-1">
                                                            <h3 className="truncate font-mono text-sm font-bold text-foreground transition-colors group-hover:text-primary">
                                                                {farm.fid || `FARM-${farm.id}`}
                                                            </h3>
                                                            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                                                                {farm.location || `Farm ID #${farm.id}`}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className={`h-7 w-7 shrink-0 rounded-lg p-0 text-muted-foreground hover:text-foreground ${isSelected ? 'mt-5' : ''}`}
                                                            >
                                                                <MoreVertical className="h-4 w-4" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end">
                                                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); router.get(`/admin/farms/${farm.id}`); }}>
                                                                <Eye className="mr-2 h-4 w-4" />
                                                                View Farm
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setPropertiesFarmId(farm.id); }}>
                                                                <Info className="mr-2 h-4 w-4" />
                                                                Properties
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); router.get(`/admin/farms/${farm.id}/edit`); }}>
                                                                <Pencil className="mr-2 h-4 w-4" />
                                                                Edit
                                                            </DropdownMenuItem>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    if (confirm('Delete this farm?')) {
                                                                        router.delete(`/admin/farms/${farm.id}`);
                                                                    }
                                                                }}
                                                                className="text-destructive focus:text-destructive"
                                                            >
                                                                <Trash2 className="mr-2 h-4 w-4" />
                                                                Delete
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>

                                                <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2.5 rounded-xl border border-border/60 bg-muted/25 p-3 text-xs">
                                                    <div className="min-w-0">
                                                        <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Farmer</span>
                                                        <p className="mt-0.5 truncate font-semibold text-foreground">
                                                            {farm.farmer ? `${farm.farmer.first_name} ${farm.farmer.last_name}` : '—'}
                                                        </p>
                                                    </div>
                                                    <div className="min-w-0">
                                                        <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Parcels</span>
                                                        <p className="mt-0.5 truncate font-semibold text-primary">
                                                            {farm.farm_parcels_count ?? 0} ({farmArea.toFixed(2)} ha)
                                                        </p>
                                                    </div>
                                                    <div className="col-span-2 flex items-center justify-between border-t border-border/50 pt-2 text-[11px] text-muted-foreground">
                                                        <span className="inline-flex items-center gap-1">
                                                            <CalendarDays className="h-3 w-3" />
                                                            {new Date(farm.created_at).toLocaleDateString()}
                                                        </span>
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
                                                        router.get(`/admin/farms/${farm.id}`);
                                                    }}
                                                >
                                                    <Eye className="h-3.5 w-3.5" />
                                                    View Farm
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    className="h-8 w-8 rounded-lg bg-background p-0"
                                                    title="View QR Code"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setSelectedFarm(farm);
                                                        setIsQrModalOpen(true);
                                                    }}
                                                >
                                                    <QrCode className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    )}

                    {viewMode === 'list' && (
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow className="bg-muted/40 hover:bg-muted/40">
                                    <TableHead className="pl-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                        <Button variant="ghost" size="sm" onClick={() => handleSort('fid')} className="-ml-3 h-8 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground">
                                            Farm (FID)
                                            <ArrowUpDown className="ml-1.5 h-3.5 w-3.5" />
                                        </Button>
                                    </TableHead>
                                    <TableHead>
                                        <Button variant="ghost" size="sm" onClick={() => handleSort('farmer_name')} className="-ml-3 h-8 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground">
                                            Farmer
                                            <ArrowUpDown className="ml-1.5 h-3.5 w-3.5" />
                                        </Button>
                                    </TableHead>
                                    <TableHead>
                                        <Button variant="ghost" size="sm" onClick={() => handleSort('parcel_count')} className="-ml-3 h-8 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground">
                                            Parcels
                                            <ArrowUpDown className="ml-1.5 h-3.5 w-3.5" />
                                        </Button>
                                    </TableHead>
                                    <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Created</TableHead>
                                    <TableHead className="pr-4 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredFarms.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-36 text-center">
                                            <div className="flex flex-col items-center gap-2 text-muted-foreground">
                                                <MapPin className="h-7 w-7 opacity-50" />
                                                <p className="text-sm font-semibold text-foreground">No farms found</p>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredFarms.map((farm) => (
                                        <TableRow
                                            key={farm.id}
                                            className="group cursor-pointer transition-colors hover:bg-muted/40"
                                            onClick={() => router.visit(`/admin/farms/${farm.id}`)}
                                        >
                                            <TableCell className="pl-4">
                                                <div className="flex items-center gap-3">
                                                    {farm.photo_path ? (
                                                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-border/60 bg-muted/40">
                                                            <img
                                                                src={`/storage/${farm.photo_path}`}
                                                                alt={`Farm ${farm.fid || farm.id}`}
                                                                loading="lazy"
                                                                className="h-full w-full object-cover"
                                                            />
                                                        </div>
                                                    ) : (
                                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                                            <LandPlot className="h-4 w-4" />
                                                        </div>
                                                    )}
                                                    <div className="min-w-0">
                                                        <p className="truncate font-mono text-sm font-semibold text-foreground group-hover:text-primary">{farm.fid || `FARM-${farm.id}`}</p>
                                                        <p className="truncate text-[11px] text-muted-foreground">
                                                            {farm.location || `Farm ID #${farm.id}`}
                                                            {farm.latitude != null && farm.longitude != null
                                                                ? ` • ${Number(farm.latitude).toFixed(4)}, ${Number(farm.longitude).toFixed(4)}`
                                                                : ''}
                                                        </p>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2.5">
                                                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">
                                                        {farm.farmer.first_name[0]}{farm.farmer.last_name[0]}
                                                    </div>
                                                    <span className="text-xs font-medium text-foreground">{farm.farmer.first_name} {farm.farmer.last_name}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className="rounded-full text-[11px] font-semibold">
                                                    {farm.farm_parcels_count || 0} parcel{(farm.farm_parcels_count || 0) !== 1 ? 's' : ''}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-xs text-muted-foreground">
                                                {new Date(farm.created_at).toLocaleDateString()}
                                            </TableCell>
                                            <TableCell className="pr-4 text-right" onClick={(e) => e.stopPropagation()}>
                                                <div className="inline-flex items-center justify-end gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-8 px-2.5 text-xs font-medium text-primary hover:bg-primary/10 hover:text-primary"
                                                        onClick={() => router.visit(`/admin/farms/${farm.id}`)}
                                                    >
                                                        View
                                                    </Button>
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="h-8 w-8 rounded-lg p-0 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                                            >
                                                                <MoreVertical className="h-4 w-4" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end">
                                                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem onClick={() => router.visit(`/admin/farms/${farm.id}`)}>
                                                                <Eye className="mr-2 h-4 w-4" />
                                                                <span>View</span>
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => setPropertiesFarmId(farm.id)}>
                                                                <Info className="mr-2 h-4 w-4" />
                                                                <span>Properties</span>
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => router.visit(`/admin/farms/${farm.id}/edit`)}>
                                                                <Pencil className="mr-2 h-4 w-4" />
                                                                <span>Edit</span>
                                                            </DropdownMenuItem>
                                                            {farm.fid && (
                                                                <DropdownMenuItem onClick={() => {
                                                                    setSelectedFarm(farm);
                                                                    setIsQrModalOpen(true);
                                                                }}>
                                                                    <QrCode className="mr-2 h-4 w-4" />
                                                                    <span>View QR</span>
                                                                </DropdownMenuItem>
                                                            )}
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem
                                                                onClick={() => handleDelete(farm.id)}
                                                                className="text-destructive focus:text-destructive"
                                                            >
                                                                <Trash2 className="mr-2 h-4 w-4" />
                                                                <span>Delete</span>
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

                    {farms.last_page > 1 && (
                        <div className="border-t p-4">
                            <Pagination
                                currentPage={farms.current_page}
                                lastPage={farms.last_page}
                                total={farms.total}
                                perPage={farms.per_page || (viewMode === 'card' ? 12 : 10)}
                                onPageChange={(page) => {
                                    setCurrentPage(page);
                                    router.get('/admin/farms', { page, per_page: viewMode === 'card' ? 12 : 10, search: searchTerm || undefined, farmer_id: filterFarmer !== 'all' ? filterFarmer : undefined, sort: sortField, order: sortOrder }, {
                                        preserveState: true,
                                        preserveScroll: true,
                                    });
                                }}
                            />
                        </div>
                    )}
                </div>
                    </TabsContent>

                    {/* ─── Reports & Analytics Tab ──────────────────────── */}
                    <TabsContent value="analytics" className="flex flex-col gap-5">
                        {/* Analytics Date Filter */}
                        <div className="flex items-center justify-between">
                            <p className="text-sm text-muted-foreground">
                                {dateRange
                                    ? `Showing data for ${analytics.total_farms} farms in selected period`
                                    : `Showing all ${analytics.total_farms} farms`}
                            </p>
                            <DashboardDateFilter
                                dateRange={dateRange}
                                onApply={handleDateFilterChange}
                            />
                        </div>

                        <NarrativeCard
                            narrative={analytics.narrative}
                            highlights={[
                                { text: 'farms', value: analytics.total_farms.toLocaleString() },
                                { text: 'parcels', value: analytics.total_parcels.toLocaleString() },
                                { text: 'area', value: `${analytics.total_area} ha` },
                            ]}
                        />

                        {/* KPI Summary Cards */}
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <KpiCard label="Total Farms" value={analytics.total_farms} icon={MapPin} />
                            <KpiCard label="Total Parcels" value={analytics.total_parcels} icon={LandPlot} />
                            <KpiCard label="Total Area" value={`${analytics.total_area} ha`} icon={Ruler} />
                            <KpiCard label="Unique Farmers" value={analytics.unique_farmers} icon={Users} />
                        </div>

                        {/* Parcel Distribution */}
                        <div className="glass-card rounded-2xl p-6">
                            <h2 className="mb-4 text-lg font-semibold">Parcel Distribution</h2>
                            <div className="grid gap-4 md:grid-cols-2">
                                <BarChart data={analytics.parcel_count_dist} title="Parcels per Farm" />
                                <BarChart data={analytics.area_size_dist} title="Area Size Categories" />
                            </div>
                        </div>

                        {/* Geographic & Ownership */}
                        <div className="glass-card rounded-2xl p-6">
                            <h2 className="mb-4 text-lg font-semibold">Geographic & Ownership Insights</h2>
                            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                                <BarChart data={analytics.barangay_dist} title="Top 10 Barangays" />
                                <PieChart data={analytics.ownership_dist} title="Ownership Type" />
                                <PieChart data={analytics.doc_type_dist} title="Document Type" />
                            </div>
                        </div>

                        {/* Farm Characteristics */}
                        <div className="glass-card rounded-2xl p-6">
                            <h2 className="mb-4 text-lg font-semibold">Farm Characteristics</h2>
                            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                                <PieChart data={analytics.farm_type_dist} title="Farm Type" />
                                <PieChart data={analytics.organic_dist} title="Organic Practices" />
                                <PieChart data={analytics.ancestral_dist} title="Ancestral Domain" />
                            </div>
                        </div>

                        {/* Summary Cards */}
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <div className="glass-surface rounded-xl p-4 text-center">
                                <Leaf className="mx-auto mb-2 h-5 w-5 text-primary" />
                                <p className="text-2xl font-bold text-primary">{analytics.organic_dist[0]?.count || 0}</p>
                                <p className="text-xs text-muted-foreground">Organic Parcels</p>
                            </div>
                            <div className="glass-surface rounded-xl p-4 text-center">
                                <Shield className="mx-auto mb-2 h-5 w-5 text-primary" />
                                <p className="text-2xl font-bold text-primary">{analytics.ancestral_dist[0]?.count || 0}</p>
                                <p className="text-xs text-muted-foreground">Within Ancestral Domain</p>
                            </div>
                            <div className="glass-surface rounded-xl p-4 text-center">
                                <Ruler className="mx-auto mb-2 h-5 w-5 text-primary" />
                                <p className="text-2xl font-bold text-primary">{analytics.avg_parcel_area} ha</p>
                                <p className="text-xs text-muted-foreground">Avg. Parcel Size</p>
                            </div>
                            <div className="glass-surface rounded-xl p-4 text-center">
                                <FileText className="mx-auto mb-2 h-5 w-5 text-primary" />
                                <p className="text-2xl font-bold text-primary">{analytics.ownership_dist.length}</p>
                                <p className="text-xs text-muted-foreground">Ownership Types</p>
                            </div>
                        </div>
                    </TabsContent>
                </Tabs>
            </div>

            {/* QR Code Modal */}
            <Dialog open={isQrModalOpen} onOpenChange={setIsQrModalOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <QrCode className="h-5 w-5" />
                            Farm QR Code
                        </DialogTitle>
                        <DialogDescription>
                            Scan this QR code to view the farm's public profile
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col items-center gap-4 py-6">
                        {selectedFarm?.fid && (
                            <>
                                <div className="bg-white p-6 rounded-lg border-2 border-muted shadow-sm">
                                    <QRCodeSVG 
                                        value={`${window.location.origin}/farm/profile/${selectedFarm.fid}`}
                                        size={256}
                                        level="H"
                                    />
                                </div>
                                <div className="text-center space-y-2">
                                    <p className="font-mono font-semibold text-lg">
                                        {selectedFarm.fid}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        Owner: {selectedFarm.farmer.first_name} {selectedFarm.farmer.last_name}
                                    </p>
                                </div>
                                <Button 
                                    variant="outline" 
                                    className="w-full"
                                    onClick={() => {
                                        const url = `${window.location.origin}/farm/profile/${selectedFarm.fid}`;
                                        window.open(url, '_blank');
                                    }}
                                >
                                    <QrCode className="h-4 w-4 mr-2" />
                                    Open Public Profile
                                </Button>
                            </>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
