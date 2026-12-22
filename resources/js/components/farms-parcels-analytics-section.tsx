import { useEffect, useMemo, useRef, useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Dialog, DialogOverlay, DialogPortal } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import {
    Bar,
    BarChart as RechartsBarChart,
    CartesianGrid,
    Cell,
    Legend,
    Pie,
    PieChart as RechartsPieChart,
    ResponsiveContainer,
    Tooltip as RechartsTooltip,
    XAxis,
    YAxis,
} from 'recharts';
import {
    Calendar,
    ChevronDown,
    Download,
    FileCheck2,
    Filter,
    Leaf,
    RotateCcw,
    Search,
    Sprout,
    X,
} from 'lucide-react';

interface FarmsParcelsPayload {
    barangays: string[];
    total_parcels: number;
    total_area: number;
    land_area_by_barangay: Array<{ barangay: string; area: number }>;
    tenure_distribution: Array<{ name: string; count: number; pct: number }>;
    classification_comparison: Array<{ name: string; Yes: number; No: number }>;
    organic_distribution: Array<{ name: string; count: number; pct: number }>;
    commodity_area_distribution: Array<{ commodity: string; category: string; area: number; parcels: number }>;
    cropping_heatmap: Array<{ commodity: string; months: number[]; total: number }>;
    monthly_cropping: Array<{ month: string; count: number }>;
    intercropping_summary: { intercropped_farms: number; monocrop_farms: number; total_farms: number };
    documentation_compliance: Array<{ name: string; count: number; pct: number }>;
    tenure_area_by_barangay: Array<{ barangay: string; Owner: number; Tenant: number; Lessee: number; Others: number }>;
}

const MONTHS_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const TENURE_COLORS = ['#003725', '#82b03a', '#d8a12c', '#64748b'];
const ORGANIC_COLORS = ['#15803d', '#94a3b8'];
const DOC_COLORS = ['#003725', '#dc2626'];

const RECOMMENDED_REPORTS = [
    { id: 'calendar', label: 'Commodity Cropping Calendar' },
    { id: 'monthly', label: 'Monthly Cropping Schedule Distribution' },
    { id: 'barangay', label: 'Cropping Schedule by Barangay' },
    { id: 'comparison', label: 'Commodity Cropping Period Comparison' },
    { id: 'intercropping', label: 'Simultaneous Cropping & Intercropping' },
];

export function FarmsParcelsAnalyticsSection() {
    const [data, setData] = useState<FarmsParcelsPayload | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    // Filters
    const [selectedBarangays, setSelectedBarangays] = useState<string[]>([]);
    const [brgyOpen, setBrgyOpen] = useState(false);
    const [brgyQuery, setBrgyQuery] = useState('');
    const brgyRef = useRef<HTMLDivElement>(null);

    const [dateStart, setDateStart] = useState('');
    const [dateEnd, setDateEnd] = useState('');
    const [isDateModalOpen, setIsDateModalOpen] = useState(false);
    const [draftDateStart, setDraftDateStart] = useState('');
    const [draftDateEnd, setDraftDateEnd] = useState('');

    // Commodity Area Distribution local search & category filter
    const [commSearch, setCommSearch] = useState('');
    const [commCategoryFilter, setCommCategoryFilter] = useState('all');

    useEffect(() => {
        const onClick = (e: MouseEvent) => {
            if (brgyRef.current && !brgyRef.current.contains(e.target as Node)) setBrgyOpen(false);
        };
        document.addEventListener('mousedown', onClick);
        return () => document.removeEventListener('mousedown', onClick);
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        const params = new URLSearchParams();
        if (selectedBarangays.length > 0) params.set('barangays', selectedBarangays.join(','));
        if (dateStart && dateEnd) {
            params.set('date_start', dateStart);
            params.set('date_end', dateEnd);
        }

        setIsLoading(true);
        fetch(`/dashboard/farms-parcels/data?${params.toString()}`, {
            signal: controller.signal,
            headers: { Accept: 'application/json' },
        })
            .then((r) => r.json())
            .then((json) => setData(json))
            .catch((err) => {
                if (err.name !== 'AbortError') console.error('Farms & Parcels analytics error:', err);
            })
            .finally(() => setIsLoading(false));

        return () => controller.abort();
    }, [selectedBarangays, dateStart, dateEnd]);

    const allBarangays = data?.barangays || [];
    const filteredBarangayOptions = useMemo(() => {
        const q = brgyQuery.trim().toLowerCase();
        return q ? allBarangays.filter((b) => b.toLowerCase().includes(q)) : allBarangays;
    }, [allBarangays, brgyQuery]);

    const toggleBarangay = (b: string) => {
        setSelectedBarangays((prev) => (prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]));
    };

    const categoriesList = useMemo(() => {
        const set = new Set<string>();
        (data?.commodity_area_distribution || []).forEach((c) => set.add(c.category));
        return Array.from(set).sort();
    }, [data?.commodity_area_distribution]);

    const filteredCommodityAreas = useMemo(() => {
        const q = commSearch.trim().toLowerCase();
        return (data?.commodity_area_distribution || []).filter((item) => {
            if (commCategoryFilter !== 'all' && item.category !== commCategoryFilter) return false;
            if (q && !item.commodity.toLowerCase().includes(q) && !item.category.toLowerCase().includes(q)) return false;
            return true;
        });
    }, [data?.commodity_area_distribution, commSearch, commCategoryFilter]);

    const maxCommodityArea = useMemo(
        () => Math.max(...filteredCommodityAreas.map((c) => c.area), 1),
        [filteredCommodityAreas],
    );

    const maxHeatCell = useMemo(() => {
        let m = 1;
        (data?.cropping_heatmap || []).forEach((r) => {
            r.months.forEach((v) => {
                if (v > m) m = v;
            });
        });
        return m;
    }, [data?.cropping_heatmap]);

    const getHeatColor = (val: number) => {
        if (val <= 0) return 'bg-slate-50 text-slate-300 dark:bg-slate-900/40 dark:text-slate-700';
        const r = val / maxHeatCell;
        if (r >= 0.75) return 'bg-[#003725] text-white font-bold';
        if (r >= 0.45) return 'bg-emerald-600 text-white font-semibold';
        if (r >= 0.2) return 'bg-emerald-300 text-[#003725] font-semibold';
        return 'bg-emerald-100 text-[#003725] font-medium';
    };

    const buildCroppingPdfUrl = (reportType: string) => {
        const params = new URLSearchParams({ report_type: reportType });
        if (selectedBarangays.length > 0) params.set('barangays', selectedBarangays.join(','));
        if (dateStart && dateEnd) {
            params.set('date_start', dateStart);
            params.set('date_end', dateEnd);
        }
        return `/dashboard/farms-parcels/cropping-pdf?${params.toString()}`;
    };

    const hasFilters = selectedBarangays.length > 0 || (dateStart !== '' && dateEnd !== '');

    return (
        <div className="flex flex-col gap-5">
            {/* Top Filter Bar (Barangay Dropdown Checkbox + Date Range Modal) */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-3.5 shadow-xs dark:border-slate-800 dark:bg-card">
                <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-[#003725] dark:text-emerald-400" />
                    <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            Farms, Parcels &amp; Cropping Schedule Analytics
                        </h3>
                        <p className="text-[11px] text-muted-foreground">
                            {(data?.total_parcels ?? 0).toLocaleString()} parcels · {(data?.total_area ?? 0).toLocaleString()} ha
                            {isLoading ? ' · Loading…' : ''}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {/* Barangay Dropdown Checkbox */}
                    <div ref={brgyRef} className="relative">
                        <button
                            type="button"
                            onClick={() => setBrgyOpen((o) => !o)}
                            className={cn(
                                'flex h-8 min-w-[180px] items-center justify-between gap-2 rounded-lg border bg-background px-3 text-xs transition-colors hover:border-[#003725]/50',
                                selectedBarangays.length > 0
                                    ? 'border-[#003725] bg-emerald-50/70 font-semibold text-[#003725]'
                                    : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300',
                            )}
                        >
                            <span className="truncate">
                                {selectedBarangays.length === 0
                                    ? 'All Barangays'
                                    : selectedBarangays.length === 1
                                      ? selectedBarangays[0]
                                      : `${selectedBarangays.length} Barangays`}
                            </span>
                            <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', brgyOpen && 'rotate-180')} />
                        </button>

                        {brgyOpen && (
                            <div className="absolute right-0 z-40 mt-1 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
                                <div className="border-b p-2">
                                    <div className="relative">
                                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                                        <Input
                                            value={brgyQuery}
                                            onChange={(e) => setBrgyQuery(e.target.value)}
                                            placeholder="Search barangay…"
                                            className="h-7 pl-8 text-xs"
                                        />
                                    </div>
                                    <div className="mt-1.5 flex items-center justify-between text-[11px]">
                                        <button
                                            type="button"
                                            onClick={() => setSelectedBarangays([...filteredBarangayOptions])}
                                            className="font-medium text-[#003725] hover:underline"
                                        >
                                            Select all ({filteredBarangayOptions.length})
                                        </button>
                                        {selectedBarangays.length > 0 && (
                                            <button
                                                type="button"
                                                onClick={() => setSelectedBarangays([])}
                                                className="font-medium text-rose-600 hover:underline"
                                            >
                                                Clear
                                            </button>
                                        )}
                                    </div>
                                </div>
                                <div className="max-h-52 overflow-y-auto p-1.5 space-y-0.5">
                                    {filteredBarangayOptions.map((b) => (
                                        <label key={b} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-xs hover:bg-slate-100 dark:hover:bg-slate-800">
                                            <Checkbox
                                                checked={selectedBarangays.includes(b)}
                                                onCheckedChange={() => toggleBarangay(b)}
                                                className="data-[state=checked]:border-[#003725] data-[state=checked]:bg-[#003725]"
                                            />
                                            <span className="truncate">{b}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Date Range Modal Trigger */}
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                            setDraftDateStart(dateStart);
                            setDraftDateEnd(dateEnd);
                            setIsDateModalOpen(true);
                        }}
                        className={cn(
                            'h-8 gap-1.5 text-xs',
                            dateStart && dateEnd ? 'border-[#003725] bg-emerald-50/70 text-[#003725]' : '',
                        )}
                    >
                        <Calendar className="h-3.5 w-3.5" />
                        {dateStart && dateEnd ? `${dateStart} → ${dateEnd}` : 'Date Range'}
                    </Button>

                    {hasFilters && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                                setSelectedBarangays([]);
                                setDateStart('');
                                setDateEnd('');
                            }}
                            className="h-8 gap-1 px-2 text-xs text-rose-600 hover:bg-rose-50"
                        >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Reset
                        </Button>
                    )}
                </div>
            </div>

            {/* 1. Land Area by Barangay (Bar Chart) */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-card">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">1. Land Area by Barangay (ha)</h4>
                <p className="mb-4 text-xs text-muted-foreground">Total agricultural landholding area across Digos City barangays.</p>
                <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <RechartsBarChart data={data?.land_area_by_barangay || []} margin={{ top: 8, right: 16, left: 0, bottom: 48 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="barangay" angle={-35} textAnchor="end" interval={0} tick={{ fontSize: 10 }} height={60} />
                            <YAxis tick={{ fontSize: 11 }} />
                            <RechartsTooltip formatter={(v: any) => [`${Number(v).toLocaleString()} ha`, 'Land Area']} />
                            <Bar dataKey="area" fill="#003725" radius={[4, 4, 0, 0]} />
                        </RechartsBarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* 2. Farm Tenure Distribution (Pie) + 4. Organic Participation (Pie) */}
            <div className="grid gap-5 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-card">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">2. Farm Tenure Distribution</h4>
                    <p className="mb-3 text-xs text-muted-foreground">Owner, Tenant, Lessee, and Others.</p>
                    <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-2">
                        <div className="h-48 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <RechartsPieChart>
                                    <Pie data={data?.tenure_distribution || []} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={72}>
                                        {(data?.tenure_distribution || []).map((entry, idx) => (
                                            <Cell key={entry.name} fill={TENURE_COLORS[idx % TENURE_COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <RechartsTooltip />
                                </RechartsPieChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="space-y-2">
                            {(data?.tenure_distribution || []).map((item, idx) => (
                                <div key={item.name} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-xs dark:bg-slate-900/50">
                                    <span className="flex items-center gap-2 font-medium">
                                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: TENURE_COLORS[idx % TENURE_COLORS.length] }} />
                                        {item.name}
                                    </span>
                                    <span className="font-bold tabular-nums">{item.count} ({item.pct}%)</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-card">
                    <div className="mb-3 flex items-center gap-2">
                        <Leaf className="h-4 w-4 text-emerald-700" />
                        <div>
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white">4. Organic Agriculture Participation</h4>
                            <p className="text-xs text-muted-foreground">Organic vs. Non-Organic farm parcels.</p>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-2">
                        <div className="h-48 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <RechartsPieChart>
                                    <Pie data={data?.organic_distribution || []} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={72}>
                                        {(data?.organic_distribution || []).map((entry, idx) => (
                                            <Cell key={entry.name} fill={ORGANIC_COLORS[idx % ORGANIC_COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <RechartsTooltip />
                                </RechartsPieChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="space-y-2">
                            {(data?.organic_distribution || []).map((item, idx) => (
                                <div key={item.name} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-xs dark:bg-slate-900/50">
                                    <span className="flex items-center gap-2 font-medium">
                                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: ORGANIC_COLORS[idx % ORGANIC_COLORS.length] }} />
                                        {item.name}
                                    </span>
                                    <span className="font-bold tabular-nums">{item.count} ({item.pct}%)</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* 3. Ancestral Domain & ARB Classification (Grouped Bar Chart) */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-card">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    3. Within Ancestral Domain &amp; Agrarian Reform Beneficiary (ARB) Classification
                </h4>
                <p className="mb-4 text-xs text-muted-foreground">Number of farm parcel records by classification (Yes vs. No).</p>
                <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <RechartsBarChart data={data?.classification_comparison || []} margin={{ top: 10, right: 24, left: 0, bottom: 8 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="name" tick={{ fontSize: 12, fontWeight: 600 }} />
                            <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                            <RechartsTooltip />
                            <Legend />
                            <Bar dataKey="Yes" fill="#a8557f" radius={[6, 6, 0, 0]} maxBarSize={90} />
                            <Bar dataKey="No" fill="#1d4e89" radius={[6, 6, 0, 0]} maxBarSize={90} />
                        </RechartsBarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* 5. Commodity Area Distribution (Searchable & Category-Filtered Horizontal Ranking) */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-card">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">5. Commodity Area Distribution (ha)</h4>
                        <p className="text-xs text-muted-foreground">
                            Ranked commodity land area based on individual parcel size entries ({filteredCommodityAreas.length} commodities).
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="relative">
                            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                            <Input
                                value={commSearch}
                                onChange={(e) => setCommSearch(e.target.value)}
                                placeholder="Search commodity…"
                                className="h-8 w-44 pl-8 text-xs"
                            />
                        </div>
                        <select
                            value={commCategoryFilter}
                            onChange={(e) => setCommCategoryFilter(e.target.value)}
                            className="h-8 rounded-lg border border-slate-200 bg-background px-2.5 text-xs dark:border-slate-700"
                        >
                            <option value="all">All Categories</option>
                            {categoriesList.map((cat) => (
                                <option key={cat} value={cat}>{cat}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="max-h-80 space-y-2.5 overflow-y-auto pr-2">
                    {filteredCommodityAreas.map((item) => {
                        const widthPct = Math.max((item.area / maxCommodityArea) * 100, item.area > 0 ? 3 : 0);
                        return (
                            <div key={item.commodity} className="grid grid-cols-[150px_1fr_135px] items-center gap-3 text-xs">
                                <div className="truncate text-right">
                                    <span className="font-semibold text-slate-800 dark:text-slate-200">{item.commodity}</span>
                                    <span className="block text-[10px] text-slate-400">{item.category}</span>
                                </div>
                                <div className="h-5 w-full overflow-hidden rounded-md bg-slate-100 dark:bg-slate-800">
                                    <div className="h-full rounded-md bg-[#003725]" style={{ width: `${widthPct}%` }} />
                                </div>
                                <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                                    {item.area.toLocaleString()} ha ({item.parcels})
                                </span>
                            </div>
                        );
                    })}
                    {filteredCommodityAreas.length === 0 && (
                        <p className="py-6 text-center text-xs text-muted-foreground">No matching commodities.</p>
                    )}
                </div>
            </div>

            {/* 6. Crop Schedule Analytics & Jan–Dec Cropping Calendar Heatmap */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-card">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <Sprout className="h-4.5 w-4.5 text-[#003725] dark:text-emerald-400" />
                        <div>
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                                6. Crop Schedule Analytics &amp; Cropping Calendar Heatmap (Jan–Dec)
                            </h4>
                            <p className="text-xs text-muted-foreground">
                                Recorded cropping periods by commodity across January–December, plus intercropping insights and downloadable reports.
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                        <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-semibold text-[#003725] dark:bg-emerald-950/60 dark:text-emerald-300">
                            Intercropped Farms: {data?.intercropping_summary.intercropped_farms ?? 0} / {data?.intercropping_summary.total_farms ?? 0}
                        </span>
                    </div>
                </div>

                {/* Jan-Dec Heatmap Table */}
                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full border-collapse text-xs">
                        <thead>
                            <tr className="bg-[#003725] text-white">
                                <th className="sticky left-0 z-10 bg-[#003725] px-3 py-2 text-left font-semibold">Commodity</th>
                                {MONTHS_SHORT.map((m, idx) => (
                                    <th
                                        key={m}
                                        className={cn(
                                            'px-2 py-2 text-center font-semibold',
                                            idx <= 2 || idx >= 10 ? 'bg-[#004d34]' : '',
                                        )}
                                    >
                                        {m}
                                    </th>
                                ))}
                                <th className="px-3 py-2 text-right font-semibold">Total</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {(data?.cropping_heatmap || []).slice(0, 18).map((row) => (
                                <tr key={row.commodity}>
                                    <td className="sticky left-0 bg-white px-3 py-1.5 font-semibold text-slate-800 dark:bg-card dark:text-slate-200">
                                        {row.commodity}
                                    </td>
                                    {row.months.map((val, mIdx) => (
                                        <td key={mIdx} className={cn('border-l border-slate-100 px-2 py-1.5 text-center tabular-nums dark:border-slate-800', getHeatColor(val))}>
                                            {val > 0 ? val : '–'}
                                        </td>
                                    ))}
                                    <td className="bg-slate-50 px-3 py-1.5 text-right font-bold tabular-nums dark:bg-slate-900/40">
                                        {row.total}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Recommended Cropping Reports Bar */}
                <div className="mt-4 rounded-xl border border-emerald-200/70 bg-emerald-50/50 p-3.5 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#003725] dark:text-emerald-400">
                        Download Recommended Cropping Reports (PDF)
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {RECOMMENDED_REPORTS.map((rep) => (
                            <Button
                                key={rep.id}
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => window.open(buildCroppingPdfUrl(rep.id), '_blank', 'noopener,noreferrer')}
                                className="h-8 gap-1.5 border-[#003725]/30 bg-white text-xs text-[#003725] hover:bg-emerald-50 dark:bg-slate-900 dark:text-emerald-300"
                            >
                                <Download className="h-3.5 w-3.5" />
                                {rep.label}
                            </Button>
                        ))}
                    </div>
                </div>
            </div>

            {/* 7. Land Documentation Compliance + Stacked Landholding Area by Tenure per Barangay */}
            <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-card">
                    <div className="mb-3 flex items-center gap-2">
                        <FileCheck2 className="h-4 w-4 text-[#003725] dark:text-emerald-400" />
                        <div>
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white">7a. Land Documentation Compliance</h4>
                            <p className="text-xs text-muted-foreground">Submitted proof vs. missing documentation.</p>
                        </div>
                    </div>
                    <div className="h-48 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <RechartsPieChart>
                                <Pie data={data?.documentation_compliance || []} dataKey="count" nameKey="name" cx="50%" cy="50%" innerRadius={42} outerRadius={70}>
                                    {(data?.documentation_compliance || []).map((entry, idx) => (
                                        <Cell key={entry.name} fill={DOC_COLORS[idx % DOC_COLORS.length]} />
                                    ))}
                                </Pie>
                                <RechartsTooltip />
                            </RechartsPieChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="mt-2 space-y-2">
                        {(data?.documentation_compliance || []).map((item, idx) => (
                            <div key={item.name} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-xs dark:bg-slate-900/50">
                                <span className="flex items-center gap-2 font-medium">
                                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: DOC_COLORS[idx % DOC_COLORS.length] }} />
                                    {item.name}
                                </span>
                                <span className="font-bold tabular-nums">{item.count} ({item.pct}%)</span>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-card">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        7b. Landholding Area by Tenure per Barangay (Stacked ha)
                    </h4>
                    <p className="mb-4 text-xs text-muted-foreground">
                        Land tenure composition (Owner, Tenant, Lessee, Others) across top barangays.
                    </p>
                    <div className="h-72 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <RechartsBarChart data={data?.tenure_area_by_barangay || []} margin={{ top: 8, right: 16, left: 0, bottom: 48 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="barangay" angle={-35} textAnchor="end" interval={0} tick={{ fontSize: 10 }} height={60} />
                                <YAxis tick={{ fontSize: 11 }} />
                                <RechartsTooltip />
                                <Legend wrapperStyle={{ fontSize: '11px' }} />
                                <Bar dataKey="Owner" stackId="a" fill="#003725" />
                                <Bar dataKey="Tenant" stackId="a" fill="#82b03a" />
                                <Bar dataKey="Lessee" stackId="a" fill="#d8a12c" />
                                <Bar dataKey="Others" stackId="a" fill="#64748b" />
                            </RechartsBarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Compact Date Range Modal */}
            <Dialog open={isDateModalOpen} onOpenChange={setIsDateModalOpen}>
                <DialogPortal>
                    <DialogOverlay className="bg-black/50 backdrop-blur-[1px]" />
                    <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-2xl border bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between bg-[#003725] px-4 py-3 text-white">
                            <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-[#b2da80]" />
                                <DialogPrimitive.Title className="text-sm font-bold">
                                    Filter Farms &amp; Parcels by Date
                                </DialogPrimitive.Title>
                            </div>
                            <DialogPrimitive.Close className="rounded-full p-1 text-white/80 hover:bg-white/15">
                                <X className="h-4 w-4" />
                            </DialogPrimitive.Close>
                        </div>
                        <div className="space-y-3 p-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label className="text-xs">From Date</Label>
                                    <Input type="date" value={draftDateStart} onChange={(e) => setDraftDateStart(e.target.value)} className="mt-1 h-8 text-xs" />
                                </div>
                                <div>
                                    <Label className="text-xs">To Date</Label>
                                    <Input type="date" value={draftDateEnd} onChange={(e) => setDraftDateEnd(e.target.value)} className="mt-1 h-8 text-xs" />
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {[
                                    { label: 'Year 2026', s: '2026-01-01', e: '2026-12-31' },
                                    { label: 'Year 2025', s: '2025-01-01', e: '2025-12-31' },
                                    { label: 'All Dates', s: '', e: '' },
                                ].map((p) => (
                                    <button
                                        key={p.label}
                                        type="button"
                                        onClick={() => {
                                            setDraftDateStart(p.s);
                                            setDraftDateEnd(p.e);
                                        }}
                                        className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium hover:bg-slate-100 dark:border-slate-700"
                                    >
                                        {p.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="flex justify-end gap-2 border-t bg-slate-50 px-4 py-2.5 dark:bg-slate-950/60">
                            <Button variant="outline" size="sm" onClick={() => setIsDateModalOpen(false)}>Cancel</Button>
                            <Button
                                size="sm"
                                onClick={() => {
                                    setDateStart(draftDateStart);
                                    setDateEnd(draftDateEnd);
                                    setIsDateModalOpen(false);
                                }}
                                className="bg-[#003725] text-white hover:bg-[#004d34]"
                            >
                                Apply Range
                            </Button>
                        </div>
                    </DialogPrimitive.Content>
                </DialogPortal>
            </Dialog>
        </div>
    );
}
