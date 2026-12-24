import { useMemo, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    AlertTriangle,
    BarChart3,
    Calendar,
    CheckCircle2,
    ClipboardList,
    Clock,
    Edit,
    Eye,
    LayoutGrid,
    List,
    MapPin,
    MoreHorizontal,
    Plus,
    RotateCcw,
    Search,
    Users,
    X,
} from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { BreadcrumbItem } from '@/types';
import { NarrativeCard } from '@/components/agro-profiler/narrative-card';
import BarChart from '@/components/charts/BarChart';
import PieChart from '@/components/charts/PieChart';

interface Technician {
    id: number;
    full_name: string;
    email: string;
}

interface Task {
    id: number;
    title: string;
    task_type: string;
    status: string;
    priority: string;
    due_date: string;
    is_overdue: boolean;
    assigned_to: {
        id: number;
        full_name: string;
    };
    assigned_by: {
        id: number;
        full_name: string;
    };
    target_barangay: string[] | null;
}

interface PaginatedTasks {
    data: Task[];
    links: { url: string | null; label: string; active: boolean }[];
    current_page: number;
    last_page: number;
}

interface Productivity {
    total: number;
    status_dist: { name: string; count: number }[];
    type_dist: { name: string; count: number }[];
    priority_dist: { name: string; count: number }[];
    tech_productivity: { technician_id: number; technician_name: string; total: number; completed: number }[];
    overdue_count: number;
    completion_rate: number;
    narrative: string;
}

interface TasksProps {
    tasks: PaginatedTasks;
    technicians: Technician[];
    filters: {
        status?: string;
        technician_id?: string;
        priority?: string;
    };
    productivity: Productivity;
}

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Task Management',
        href: '/admin/tasks',
    },
];

const TASK_TYPE_LABELS: Record<string, string> = {
    monitor_crops: 'Monitor Crops',
    verify_farmers: 'Verify Farmers',
    distribute_allocation: 'Distribute Allocation',
    register_farmers: 'Register Farmers',
    crop_damage_assessment: 'Crop Damage Assessment',
};

const STATUS_STYLES: Record<string, { label: string; className: string }> = {
    pending: {
        label: 'Pending',
        className: 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300',
    },
    assigned: {
        label: 'Assigned',
        className: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300',
    },
    in_progress: {
        label: 'In Progress',
        className: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300',
    },
    submitted: {
        label: 'Submitted',
        className: 'border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-900/60 dark:bg-purple-950/40 dark:text-purple-300',
    },
    verified: {
        label: 'Verified',
        className: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300',
    },
    rejected: {
        label: 'Rejected',
        className: 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300',
    },
};

const PRIORITY_STYLES: Record<string, { label: string; className: string; dot: string }> = {
    high: {
        label: 'High',
        className: 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300',
        dot: 'bg-red-500',
    },
    medium: {
        label: 'Medium',
        className: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300',
        dot: 'bg-amber-500',
    },
    low: {
        label: 'Low',
        className: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300',
        dot: 'bg-sky-500',
    },
};

function getInitials(name: string): string {
    return name
        .split(' ')
        .filter(Boolean)
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
}

export default function Tasks({ tasks, technicians, filters, productivity }: TasksProps) {
    const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
    const [searchQuery, setSearchQuery] = useState('');

    const handleFilter = (key: string, value: string) => {
        const params = new URLSearchParams();
        if (value && value !== 'all') {
            params.set(key, value);
        }
        if (filters.status && key !== 'status') params.set('status', filters.status);
        if (filters.technician_id && key !== 'technician_id') params.set('technician_id', filters.technician_id);
        if (filters.priority && key !== 'priority') params.set('priority', filters.priority);

        router.get(route('admin.tasks'), Object.fromEntries(params), {
            preserveState: true,
            replace: true,
        });
    };

    const hasActiveFilters = Boolean(
        searchQuery.trim() ||
            (filters.status && filters.status !== 'all') ||
            (filters.technician_id && filters.technician_id !== 'all') ||
            (filters.priority && filters.priority !== 'all'),
    );

    const clearAllFilters = () => {
        setSearchQuery('');
        router.get(route('admin.tasks'), {}, { preserveState: true, replace: true });
    };

    const handlePageChange = (url: string | null) => {
        if (url) {
            router.get(url, {}, { preserveState: true });
        }
    };

    const filteredTasks = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return tasks.data;
        return tasks.data.filter(
            (task) =>
                task.title.toLowerCase().includes(q) ||
                (TASK_TYPE_LABELS[task.task_type] || task.task_type).toLowerCase().includes(q) ||
                task.assigned_to.full_name.toLowerCase().includes(q) ||
                (task.target_barangay || []).some((b) => b.toLowerCase().includes(q)),
        );
    }, [tasks.data, searchQuery]);

    const verifiedCount = productivity.status_dist.find((s) => s.name === 'Verified')?.count ?? 0;
    const inProgressCount = productivity.status_dist.find((s) => s.name === 'In Progress')?.count ?? 0;

    const statusChartData = productivity.status_dist.map((s) => ({ name: s.name, count: s.count }));
    const typeChartData = productivity.type_dist.map((t) => ({
        name: TASK_TYPE_LABELS[t.name] || t.name,
        count: t.count,
    }));
    const priorityChartData = productivity.priority_dist.map((p) => ({ name: p.name, count: p.count }));
    const techChartData = productivity.tech_productivity.map((t) => ({
        name: t.technician_name.split(' ')[0],
        count: t.total,
    }));

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Task Management" />
            <div className="flex h-full flex-1 flex-col gap-6 rounded-xl p-4 md:p-6">
                {/* Elevated Page Header & Bento KPI Strip */}
                <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs md:p-6">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex items-start gap-3.5">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
                                <ClipboardList className="h-6 w-6" aria-hidden="true" />
                            </div>
                            <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2.5">
                                    <h1 className="text-2xl font-bold tracking-tight text-foreground">
                                        Task Management
                                    </h1>
                                    <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary tabular-nums">
                                        {productivity.completion_rate}% Completion
                                    </span>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    Assign, track, and verify field operations and technician deliverables.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <Button size="sm" className="h-9 gap-1.5 rounded-lg font-semibold shadow-2xs" asChild>
                                <Link href={route('admin.tasks.create')}>
                                    <Plus className="h-4 w-4" aria-hidden="true" />
                                    <span>Create Task</span>
                                </Link>
                            </Button>
                        </div>
                    </div>

                    {/* Bento KPI Strip */}
                    <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border/60 pt-5 lg:grid-cols-4">
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                    Total Tasks
                                </p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                                    {productivity.total.toLocaleString()}
                                </p>
                            </div>
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                <ClipboardList className="h-5 w-5" aria-hidden="true" />
                            </div>
                        </div>

                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                    Verified
                                </p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                                    {verifiedCount.toLocaleString()}
                                </p>
                            </div>
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                            </div>
                        </div>

                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                    In Progress
                                </p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
                                    {inProgressCount.toLocaleString()}
                                </p>
                            </div>
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                <Clock className="h-5 w-5" aria-hidden="true" />
                            </div>
                        </div>

                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                    Overdue
                                </p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
                                    {productivity.overdue_count.toLocaleString()}
                                </p>
                            </div>
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
                                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Tabs */}
                <Tabs defaultValue="tasks" className="flex flex-col gap-5">
                    <TabsList className="h-auto w-fit gap-1 rounded-xl border border-border/80 bg-muted/40 p-1">
                        <TabsTrigger
                            value="tasks"
                            className="gap-2 rounded-lg px-4 py-2 text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-xs"
                        >
                            <ClipboardList className="h-4 w-4" aria-hidden="true" />
                            <span>Tasks Directory</span>
                            <span className="rounded-full bg-background/20 px-1.5 py-0.5 text-[10px] tabular-nums">
                                {productivity.total}
                            </span>
                        </TabsTrigger>
                        <TabsTrigger
                            value="productivity"
                            className="gap-2 rounded-lg px-4 py-2 text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-xs"
                        >
                            <BarChart3 className="h-4 w-4" aria-hidden="true" />
                            <span>Productivity &amp; Analytics</span>
                        </TabsTrigger>
                    </TabsList>

                    {/* Tasks Tab */}
                    <TabsContent value="tasks" className="space-y-4">
                        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
                            {/* Integrated Filter & View Toolbar */}
                            <div className="border-b border-border/70 bg-muted/20 p-4">
                                <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                                    <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                                        <div className="relative">
                                            <Search
                                                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                                                aria-hidden="true"
                                            />
                                            <Input
                                                aria-label="Search tasks"
                                                placeholder="Search title, type, technician..."
                                                value={searchQuery}
                                                onChange={(e) => setSearchQuery(e.target.value)}
                                                className="h-9 rounded-lg bg-background pl-9 pr-8 text-xs"
                                            />
                                            {searchQuery && (
                                                <button
                                                    type="button"
                                                    aria-label="Clear search"
                                                    onClick={() => setSearchQuery('')}
                                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                                >
                                                    <X className="h-3.5 w-3.5" />
                                                </button>
                                            )}
                                        </div>

                                        <Select
                                            value={filters.status || 'all'}
                                            onValueChange={(value) => handleFilter('status', value)}
                                        >
                                            <SelectTrigger aria-label="Filter by status" className="h-9 rounded-lg bg-background text-xs">
                                                <SelectValue placeholder="All Statuses" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">All Statuses</SelectItem>
                                                <SelectItem value="pending">Pending</SelectItem>
                                                <SelectItem value="assigned">Assigned</SelectItem>
                                                <SelectItem value="in_progress">In Progress</SelectItem>
                                                <SelectItem value="submitted">Submitted</SelectItem>
                                                <SelectItem value="verified">Verified</SelectItem>
                                                <SelectItem value="rejected">Rejected</SelectItem>
                                            </SelectContent>
                                        </Select>

                                        <Select
                                            value={filters.technician_id || 'all'}
                                            onValueChange={(value) => handleFilter('technician_id', value)}
                                        >
                                            <SelectTrigger aria-label="Filter by technician" className="h-9 rounded-lg bg-background text-xs">
                                                <SelectValue placeholder="All Technicians" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">All Technicians</SelectItem>
                                                {technicians.map((tech) => (
                                                    <SelectItem key={tech.id} value={tech.id.toString()}>
                                                        {tech.full_name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>

                                        <Select
                                            value={filters.priority || 'all'}
                                            onValueChange={(value) => handleFilter('priority', value)}
                                        >
                                            <SelectTrigger aria-label="Filter by priority" className="h-9 rounded-lg bg-background text-xs">
                                                <SelectValue placeholder="All Priorities" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">All Priorities</SelectItem>
                                                <SelectItem value="high">High Priority</SelectItem>
                                                <SelectItem value="medium">Medium Priority</SelectItem>
                                                <SelectItem value="low">Low Priority</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-2.5 xl:justify-end">
                                        {hasActiveFilters && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={clearAllFilters}
                                                className="h-8 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
                                            >
                                                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                                Reset
                                            </Button>
                                        )}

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
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {filteredTasks.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-14 text-center">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                                        <ClipboardList className="h-6 w-6" aria-hidden="true" />
                                    </div>
                                    <h3 className="mt-3 text-sm font-semibold text-foreground">No tasks found</h3>
                                    <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                                        {hasActiveFilters
                                            ? 'Try adjusting or clearing your active filters.'
                                            : 'Create your first field task to assign work to technicians.'}
                                    </p>
                                    {hasActiveFilters ? (
                                        <Button size="sm" variant="outline" className="mt-4 gap-1.5" onClick={clearAllFilters}>
                                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                            Clear Filters
                                        </Button>
                                    ) : (
                                        <Button size="sm" className="mt-4 gap-1.5" asChild>
                                            <Link href={route('admin.tasks.create')}>
                                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                Create Task
                                            </Link>
                                        </Button>
                                    )}
                                </div>
                            ) : viewMode === 'list' ? (
                                <div className="overflow-x-auto">
                                    <Table>
                                        <caption className="sr-only">Assigned field tasks directory</caption>
                                        <TableHeader>
                                            <TableRow className="bg-muted/40 hover:bg-muted/40">
                                                <TableHead scope="col" className="pl-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                                    Task
                                                </TableHead>
                                                <TableHead scope="col" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                                    Type
                                                </TableHead>
                                                <TableHead scope="col" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                                    Assigned To
                                                </TableHead>
                                                <TableHead scope="col" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                                    Due Date
                                                </TableHead>
                                                <TableHead scope="col" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                                    Priority
                                                </TableHead>
                                                <TableHead scope="col" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                                    Status
                                                </TableHead>
                                                <TableHead scope="col" className="pr-4 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                                    Actions
                                                </TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {filteredTasks.map((task) => {
                                                const priority = PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.low;
                                                const status = STATUS_STYLES[task.status] || STATUS_STYLES.pending;
                                                return (
                                                    <TableRow
                                                        key={task.id}
                                                        className={`group cursor-pointer transition-colors hover:bg-muted/40 ${
                                                            task.is_overdue ? 'bg-red-50/40 dark:bg-red-950/15' : ''
                                                        }`}
                                                        onClick={() => router.visit(route('admin.tasks.show', task.id))}
                                                    >
                                                        <TableCell className="pl-4">
                                                            <div className="flex flex-col">
                                                                <div className="flex items-center gap-2">
                                                                    <span className="text-sm font-semibold text-foreground group-hover:text-primary">
                                                                        {task.title}
                                                                    </span>
                                                                    {task.is_overdue && (
                                                                        <Badge
                                                                            variant="outline"
                                                                            className="rounded-full border-red-300 bg-red-100/80 px-2 py-0 text-[10px] font-bold text-red-700 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300"
                                                                        >
                                                                            Overdue
                                                                        </Badge>
                                                                    )}
                                                                </div>
                                                                {task.target_barangay && task.target_barangay.length > 0 && (
                                                                    <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                                                                        <MapPin className="h-3 w-3" aria-hidden="true" />
                                                                        {task.target_barangay.slice(0, 2).join(', ')}
                                                                        {task.target_barangay.length > 2
                                                                            ? ` +${task.target_barangay.length - 2}`
                                                                            : ''}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </TableCell>
                                                        <TableCell>
                                                            <Badge variant="outline" className="rounded-md font-medium">
                                                                {TASK_TYPE_LABELS[task.task_type] || task.task_type}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell>
                                                            <div className="flex items-center gap-2">
                                                                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">
                                                                    {getInitials(task.assigned_to.full_name)}
                                                                </div>
                                                                <span className="text-xs font-medium text-foreground">
                                                                    {task.assigned_to.full_name}
                                                                </span>
                                                            </div>
                                                        </TableCell>
                                                        <TableCell>
                                                            <span
                                                                className={`inline-flex items-center gap-1.5 text-xs tabular-nums ${
                                                                    task.is_overdue
                                                                        ? 'font-semibold text-red-600 dark:text-red-400'
                                                                        : 'text-muted-foreground'
                                                                }`}
                                                            >
                                                                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                                                                {new Date(task.due_date).toLocaleDateString()}
                                                            </span>
                                                        </TableCell>
                                                        <TableCell>
                                                            <Badge
                                                                variant="outline"
                                                                className={`${priority.className} gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold`}
                                                            >
                                                                <span className={`h-1.5 w-1.5 rounded-full ${priority.dot}`} aria-hidden="true" />
                                                                {priority.label}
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
                                                        <TableCell className="pr-4 text-right" onClick={(e) => e.stopPropagation()}>
                                                            <DropdownMenu>
                                                                <DropdownMenuTrigger asChild>
                                                                    <Button
                                                                        variant="ghost"
                                                                        size="sm"
                                                                        aria-label={`Actions for ${task.title}`}
                                                                        className="h-8 w-8 rounded-lg p-0 text-muted-foreground hover:bg-muted hover:text-foreground"
                                                                    >
                                                                        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                                                                    </Button>
                                                                </DropdownMenuTrigger>
                                                                <DropdownMenuContent align="end">
                                                                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                                    <DropdownMenuSeparator />
                                                                    <DropdownMenuItem asChild>
                                                                        <Link href={route('admin.tasks.show', task.id)}>
                                                                            <Eye className="mr-2 h-4 w-4" />
                                                                            View Details
                                                                        </Link>
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem asChild>
                                                                        <Link href={route('admin.tasks.edit', task.id)}>
                                                                            <Edit className="mr-2 h-4 w-4" />
                                                                            Edit Task
                                                                        </Link>
                                                                    </DropdownMenuItem>
                                                                </DropdownMenuContent>
                                                            </DropdownMenu>
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })}
                                        </TableBody>
                                    </Table>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
                                    {filteredTasks.map((task) => {
                                        const priority = PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.low;
                                        const status = STATUS_STYLES[task.status] || STATUS_STYLES.pending;
                                        return (
                                            <article
                                                key={`grid-${task.id}`}
                                                onClick={() => router.visit(route('admin.tasks.show', task.id))}
                                                className={`group flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border bg-card transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md ${
                                                    task.is_overdue
                                                        ? 'border-red-300/80 hover:border-red-400 dark:border-red-900/70'
                                                        : 'border-border/80 hover:border-primary/40'
                                                }`}
                                            >
                                                <div className="p-4">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <Badge
                                                            variant="outline"
                                                            className={`${priority.className} gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold`}
                                                        >
                                                            <span className={`h-1.5 w-1.5 rounded-full ${priority.dot}`} aria-hidden="true" />
                                                            {priority.label}
                                                        </Badge>
                                                        <Badge
                                                            variant="outline"
                                                            className={`${status.className} rounded-full px-2.5 py-0.5 text-[11px] font-semibold`}
                                                        >
                                                            {status.label}
                                                        </Badge>
                                                    </div>

                                                    <h3 className="mt-3 line-clamp-2 text-sm font-bold text-foreground transition-colors group-hover:text-primary">
                                                        {task.title}
                                                    </h3>
                                                    <p className="mt-1 text-xs text-muted-foreground">
                                                        {TASK_TYPE_LABELS[task.task_type] || task.task_type}
                                                    </p>

                                                    <div className="mt-3.5 space-y-2 rounded-xl border border-border/60 bg-muted/25 p-3 text-xs">
                                                        <div className="flex items-center justify-between gap-2">
                                                            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                                                                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                                                                Technician
                                                            </span>
                                                            <span className="truncate font-semibold text-foreground">
                                                                {task.assigned_to.full_name}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center justify-between gap-2">
                                                            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                                                                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                                                                Due Date
                                                            </span>
                                                            <span
                                                                className={`font-semibold tabular-nums ${
                                                                    task.is_overdue
                                                                        ? 'text-red-600 dark:text-red-400'
                                                                        : 'text-foreground'
                                                                }`}
                                                            >
                                                                {new Date(task.due_date).toLocaleDateString()}
                                                                {task.is_overdue ? ' (Overdue)' : ''}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-2 border-t border-border/60 bg-muted/15 px-4 py-2.5">
                                                    <Button
                                                        size="sm"
                                                        variant="secondary"
                                                        className="h-8 flex-1 gap-1.5 rounded-lg text-xs font-semibold"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            router.visit(route('admin.tasks.show', task.id));
                                                        }}
                                                    >
                                                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                                        View Details
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        className="h-8 gap-1 rounded-lg bg-background px-2.5 text-xs"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            router.visit(route('admin.tasks.edit', task.id));
                                                        }}
                                                    >
                                                        <Edit className="h-3.5 w-3.5" aria-hidden="true" />
                                                        Edit
                                                    </Button>
                                                </div>
                                            </article>
                                        );
                                    })}
                                </div>
                            )}

                            {/* Pagination */}
                            {tasks.links.length > 3 && (
                                <div className="flex flex-wrap items-center justify-center gap-1.5 border-t border-border/60 bg-muted/10 px-4 py-3">
                                    {tasks.links.map((link, index) => (
                                        <Button
                                            key={index}
                                            variant={link.active ? 'default' : 'outline'}
                                            size="sm"
                                            className="h-8 rounded-lg text-xs"
                                            onClick={() => handlePageChange(link.url)}
                                            disabled={!link.url}
                                            dangerouslySetInnerHTML={{ __html: link.label }}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                    </TabsContent>

                    {/* Productivity Tab */}
                    <TabsContent value="productivity" className="space-y-5">
                        <NarrativeCard
                            title="Task Productivity Insights"
                            narrative={productivity.narrative}
                            highlights={[
                                { text: 'Completion Rate', value: `${productivity.completion_rate}%` },
                                { text: 'Total Tasks', value: productivity.total },
                                { text: 'Overdue', value: productivity.overdue_count },
                            ]}
                        />

                        <div className="grid gap-5 md:grid-cols-2">
                            <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs">
                                <h3 className="mb-4 text-sm font-bold text-foreground">Status Distribution</h3>
                                {statusChartData.length > 0 ? (
                                    <PieChart data={statusChartData} />
                                ) : (
                                    <p className="py-8 text-center text-sm text-muted-foreground">No data available</p>
                                )}
                            </div>
                            <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs">
                                <h3 className="mb-4 text-sm font-bold text-foreground">Task Type Distribution</h3>
                                {typeChartData.length > 0 ? (
                                    <PieChart data={typeChartData} />
                                ) : (
                                    <p className="py-8 text-center text-sm text-muted-foreground">No data available</p>
                                )}
                            </div>
                        </div>

                        <div className="grid gap-5 md:grid-cols-2">
                            <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs">
                                <h3 className="mb-4 text-sm font-bold text-foreground">Priority Distribution</h3>
                                {priorityChartData.length > 0 ? (
                                    <PieChart data={priorityChartData} />
                                ) : (
                                    <p className="py-8 text-center text-sm text-muted-foreground">No data available</p>
                                )}
                            </div>
                            <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs">
                                <h3 className="mb-4 text-sm font-bold text-foreground">Technician Workload</h3>
                                {techChartData.length > 0 ? (
                                    <BarChart data={techChartData} />
                                ) : (
                                    <p className="py-8 text-center text-sm text-muted-foreground">No data available</p>
                                )}
                            </div>
                        </div>
                    </TabsContent>
                </Tabs>
            </div>
        </AppLayout>
    );
}
