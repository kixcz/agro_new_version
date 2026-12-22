import { useEffect, useMemo, useRef, useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Dialog, DialogOverlay, DialogPortal } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import {
    CartesianGrid,
    Cell,
    Legend,
    Line,
    LineChart as RechartsLineChart,
    Pie,
    PieChart as RechartsPieChart,
    ResponsiveContainer,
    Tooltip as RechartsTooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { Link } from '@inertiajs/react';
import {
    ArrowRight,
    Calendar,
    ChevronDown,
    Filter,
    GraduationCap,
    HeartHandshake,
    RotateCcw,
    Search,
    ShieldCheck,
    TrendingUp,
    Users,
    X,
} from 'lucide-react';
import { FarmerGeoMap } from '@/components/farmer-geo-map';

interface AgeGenderGroup {
    group: string;
    men: number;
    women: number;
    total: number;
}

interface CountPctItem {
    name: string;
    count: number;
    pct: number;
}

interface RegistrationTrendPoint {
    month: string;
    new_registrations: number;
    verified: number;
    rejected: number;
    cumulative: number;
}

export interface FarmersAnalyticsProps {
    demographics: {
        total_farmers?: number;
        age_gender_pyramid?: {
            groups: AgeGenderGroup[];
            men_total: number;
            women_total: number;
            men_pct: number;
            women_pct: number;
        };
        gender_detailed?: CountPctItem[];
        education_detailed?: CountPctItem[];
        civil_status_detailed?: CountPctItem[];
        rsbsa_status?: CountPctItem[];
        religion_donut?: CountPctItem[];
        civil_status_donut?: CountPctItem[];
        ip_detailed?: CountPctItem[];
        pwd_status?: CountPctItem[];
        livelihood_pie?: CountPctItem[];
        registration_trend_detailed?: RegistrationTrendPoint[];
    };
}

function HorizontalBarList({
    items,
    barColor = '#0f766e',
    formatLabel,
}: {
    items: CountPctItem[];
    barColor?: string;
    formatLabel?: (item: CountPctItem) => string;
}) {
    const maxVal = Math.max(...items.map((i) => i.count), 1);

    return (
        <div className="space-y-3">
            {items.map((item) => {
                const widthPct = Math.max((item.count / maxVal) * 100, item.count > 0 ? 4 : 0);
                return (
                    <div key={item.name} className="grid grid-cols-[135px_1fr_76px] items-center gap-3 text-xs">
                        <span className="truncate text-right font-medium text-slate-700 dark:text-slate-300" title={item.name}>
                            {item.name}
                        </span>
                        <div className="h-6 w-full overflow-hidden rounded-md bg-slate-100 dark:bg-slate-800/80">
                            <div
                                className="h-full rounded-md transition-all duration-500"
                                style={{
                                    width: `${widthPct}%`,
                                    backgroundColor: barColor,
                                }}
                            />
                        </div>
                        <span className="text-left font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                            {formatLabel ? formatLabel(item) : `${item.count} / ${item.pct}%`}
                        </span>
                    </div>
                );
            })}
        </div>
    );
}

const RSBSA_COLORS = ['#003725', '#d8a12c'];
const PALETTE_COLORS = ['#003725', '#15803d', '#82b03a', '#d8a12c', '#0f766e', '#6366f1', '#ec4899', '#64748b'];

function PieDonutCard({
    title,
    subtitle,
    items,
    donut = true,
    colors = PALETTE_COLORS,
}: {
    title: string;
    subtitle: string;
    items: CountPctItem[];
    donut?: boolean;
    colors?: string[];
}) {
    const nonZero = items.filter((i) => i.count > 0);
    const chartData = nonZero.length > 0 ? nonZero : items;

    return (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-card">
            <div className="mb-3">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h4>
                <p className="text-xs text-muted-foreground">{subtitle}</p>
            </div>
            <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-2">
                <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <RechartsPieChart>
                            <Pie
                                data={chartData}
                                dataKey="count"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                innerRadius={donut ? 42 : 0}
                                outerRadius={70}
                                paddingAngle={donut ? 2 : 1}
                            >
                                {chartData.map((entry, idx) => (
                                    <Cell key={entry.name} fill={colors[idx % colors.length]} />
                                ))}
                            </Pie>
                            <RechartsTooltip />
                        </RechartsPieChart>
                    </ResponsiveContainer>
                </div>
                <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                    {items.map((item, idx) => (
                        <div
                            key={item.name}
                            className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-1.5 text-[11px] dark:border-slate-800 dark:bg-slate-900/40"
                        >
                            <div className="flex min-w-0 items-center gap-1.5">
                                <span
                                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                                    style={{ backgroundColor: colors[idx % colors.length] }}
                                />
                                <span className="truncate font-medium text-slate-700 dark:text-slate-200" title={item.name}>
                                    {item.name}
                                </span>
                            </div>
                            <span className="shrink-0 font-bold text-slate-900 dark:text-white tabular-nums">
                                {item.count} ({item.pct}%)
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

export function FarmersAnalyticsSection({ demographics: initialDemographics }: FarmersAnalyticsProps) {
    const [demographics, setDemographics] = useState(initialDemographics);
    const [allBarangays, setAllBarangays] = useState<string[]>([]);
    const [selectedBarangays, setSelectedBarangays] = useState<string[]>([]);
    const [brgyDropdownOpen, setBrgyDropdownOpen] = useState(false);
    const [brgyQuery, setBrgyQuery] = useState('');
    const brgyRef = useRef<HTMLDivElement>(null);

    const [dateStart, setDateStart] = useState('');
    const [dateEnd, setDateEnd] = useState('');
    const [isDateModalOpen, setIsDateModalOpen] = useState(false);
    const [draftDateStart, setDraftDateStart] = useState('');
    const [draftDateEnd, setDraftDateEnd] = useState('');
    const [isFiltering, setIsFiltering] = useState(false);

    useEffect(() => {
        setDemographics(initialDemographics);
    }, [initialDemographics]);

    useEffect(() => {
        const onClick = (e: MouseEvent) => {
            if (brgyRef.current && !brgyRef.current.contains(e.target as Node)) {
                setBrgyDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', onClick);
        return () => document.removeEventListener('mousedown', onClick);
    }, []);

    // Fetch barangay list on mount & re-fetch filtered demographics whenever barangays or date range change
    useEffect(() => {
        const controller = new AbortController();
        const params = new URLSearchParams();
        if (selectedBarangays.length > 0) params.set('barangays', selectedBarangays.join(','));
        if (dateStart && dateEnd) {
            params.set('date_start', dateStart);
            params.set('date_end', dateEnd);
        }

        const hasFilters = selectedBarangays.length > 0 || (dateStart !== '' && dateEnd !== '');
        if (hasFilters) setIsFiltering(true);

        fetch(`/dashboard/farmers-analytics/data?${params.toString()}`, {
            signal: controller.signal,
            headers: { Accept: 'application/json' },
        })
            .then((r) => r.json())
            .then((json) => {
                if (Array.isArray(json.barangays)) setAllBarangays(json.barangays);
                if (json.demographics) setDemographics(json.demographics);
            })
            .catch((err) => {
                if (err.name !== 'AbortError') console.error('Farmers analytics filter error:', err);
            })
            .finally(() => setIsFiltering(false));

        return () => controller.abort();
    }, [selectedBarangays, dateStart, dateEnd]);

    const filteredBarangayOptions = useMemo(() => {
        const q = brgyQuery.trim().toLowerCase();
        if (!q) return allBarangays;
        return allBarangays.filter((b) => b.toLowerCase().includes(q));
    }, [allBarangays, brgyQuery]);

    const toggleBarangay = (b: string) => {
        setSelectedBarangays((prev) =>
            prev.includes(b) ? prev.filter((item) => item !== b) : [...prev, b],
        );
    };

    const hasChartFilters = selectedBarangays.length > 0 || (dateStart !== '' && dateEnd !== '');

    const totalFarmers = demographics.total_farmers ?? 0;
    const pyramid = demographics.age_gender_pyramid ?? {
        groups: [],
        men_total: 0,
        women_total: 0,
        men_pct: 0,
        women_pct: 0,
    };
    const genderDetailed = demographics.gender_detailed ?? [];
    const educationDetailed = demographics.education_detailed ?? [];
    const civilStatusDetailed = demographics.civil_status_detailed ?? [];
    const rsbsaStatus = demographics.rsbsa_status ?? [];
    const religionDonut = demographics.religion_donut ?? [];
    const civilStatusDonut = demographics.civil_status_donut ?? [];
    const ipDetailed = demographics.ip_detailed ?? [];
    const pwdStatus = demographics.pwd_status ?? [];
    const livelihoodPie = demographics.livelihood_pie ?? [];
    const trendData = demographics.registration_trend_detailed ?? [];

    // Max single-side percentage for scaling the population pyramid symmetrically
    const maxPyramidPct = Math.max(
        ...pyramid.groups.flatMap((g) => [
            totalFarmers > 0 ? (g.men / totalFarmers) * 100 : 0,
            totalFarmers > 0 ? (g.women / totalFarmers) * 100 : 0,
        ]),
        10,
    );

    return (
        <div className="flex flex-col gap-5">
            {/* Header Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-6 py-4 shadow-xs dark:border-slate-800 dark:bg-card">
                <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        Farmer Demographics & Registration Analytics
                    </h3>
                    <p className="text-xs text-muted-foreground">
                        Age & gender pyramid, educational attainment, civil status, RSBSA registration standing, and monthly trends ({totalFarmers.toLocaleString()} farmers).
                    </p>
                </div>
                <Link
                    href="/admin/farmers"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#003725] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#004d34]"
                >
                    <span>Manage Farmers</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                </Link>
            </div>

            {/* Thematic Farmer Map (above Distribution of Gender / Ages) */}
            <FarmerGeoMap />

            {/* Filter Bar for All Demographic & Registration Charts Below */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-3.5 shadow-xs dark:border-slate-800 dark:bg-card">
                <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-[#003725] dark:text-emerald-400" />
                    <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                            Filter Demographic &amp; Registration Charts
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                            Applies to all 11 charts below ({totalFarmers.toLocaleString()} matched farmers)
                            {isFiltering ? ' · Updating…' : ''}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {/* Barangay Multi-Select Dropdown Checkbox */}
                    <div ref={brgyRef} className="relative">
                        <button
                            type="button"
                            onClick={() => setBrgyDropdownOpen((o) => !o)}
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
                            <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', brgyDropdownOpen && 'rotate-180')} />
                        </button>

                        {brgyDropdownOpen && (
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
                                            className="font-medium text-[#003725] hover:underline dark:text-emerald-400"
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
                                        <label
                                            key={b}
                                            className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                                        >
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

                    {/* Date Range Modal Button */}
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

                    {hasChartFilters && (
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

            {/* Compact Date Range Modal for Charts */}
            <Dialog open={isDateModalOpen} onOpenChange={setIsDateModalOpen}>
                <DialogPortal>
                    <DialogOverlay className="bg-black/50 backdrop-blur-[1px]" />
                    <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-2xl border bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between bg-[#003725] px-4 py-3 text-white">
                            <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-[#b2da80]" />
                                <DialogPrimitive.Title className="text-sm font-bold">
                                    Filter Charts by Date Range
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

            {/* 1. Age & Gender Distribution Pyramid */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-card">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                            Distribution of Gender / Ages
                        </h4>
                        <p className="text-xs text-muted-foreground">
                            Age composition of registered farmers split by gender across standard age groups.
                        </p>
                    </div>
                    <div className="flex items-center gap-4 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                            <span className="h-2.5 w-2.5 rounded-xs bg-indigo-500" />
                            Men
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
                            Women
                        </span>
                    </div>
                </div>

                {/* Top Men vs Women Percentage KPI Strip */}
                <div className="mb-6 grid grid-cols-2 divide-x rounded-xl border border-slate-200/80 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-900/40">
                    <div className="px-4 py-3">
                        <p className="text-xs text-slate-500">Percentage of all men</p>
                        <p className="mt-0.5 text-xl font-bold text-slate-900 dark:text-white">
                            {pyramid.men_pct}%{' '}
                            <span className="text-xs font-normal text-slate-500">({pyramid.men_total.toLocaleString()})</span>
                        </p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="text-xs text-slate-500">Percentage of all women</p>
                        <p className="mt-0.5 text-xl font-bold text-slate-900 dark:text-white">
                            {pyramid.women_pct}%{' '}
                            <span className="text-xs font-normal text-slate-500">({pyramid.women_total.toLocaleString()})</span>
                        </p>
                    </div>
                </div>

                {/* Diverging Horizontal Pyramid Bars */}
                <div className="space-y-3">
                    {pyramid.groups.map((g) => {
                        const menPct = totalFarmers > 0 ? Math.round((g.men / totalFarmers) * 1000) / 10 : 0;
                        const womenPct = totalFarmers > 0 ? Math.round((g.women / totalFarmers) * 1000) / 10 : 0;
                        const menWidth = Math.min((menPct / maxPyramidPct) * 100, 100);
                        const womenWidth = Math.min((womenPct / maxPyramidPct) * 100, 100);

                        return (
                            <div key={g.group} className="grid grid-cols-[78px_1fr_1fr] items-center gap-2 text-xs">
                                <span className="font-medium text-slate-600 dark:text-slate-300">{g.group}</span>

                                {/* Left side: Men (right-aligned) */}
                                <div className="flex items-center justify-end gap-2">
                                    <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400 tabular-nums">
                                        {menPct}% ({g.men})
                                    </span>
                                    <div className="flex h-5 w-full max-w-[320px] justify-end">
                                        <div
                                            className="h-full rounded-l-md bg-indigo-500 transition-all duration-500"
                                            style={{ width: `${menWidth}%` }}
                                        />
                                    </div>
                                </div>

                                {/* Right side: Women (left-aligned) */}
                                <div className="flex items-center justify-start gap-2">
                                    <div className="flex h-5 w-full max-w-[320px] justify-start">
                                        <div
                                            className="h-full rounded-r-md bg-emerald-500 transition-all duration-500"
                                            style={{ width: `${womenWidth}%` }}
                                        />
                                    </div>
                                    <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400 tabular-nums">
                                        {womenPct}% ({g.women})
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Row 2: 2. Gender Distribution + 5. RSBSA Registration Status Donut */}
            <div className="grid gap-5 lg:grid-cols-2">
                {/* 2. Gender Distribution */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-card">
                    <div className="mb-4 flex items-center gap-2">
                        <Users className="h-4 w-4 text-[#003725] dark:text-emerald-400" />
                        <div>
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white">Gender Distribution</h4>
                            <p className="text-xs text-muted-foreground">Number and percentage of registered farmers by gender.</p>
                        </div>
                    </div>
                    <HorizontalBarList items={genderDetailed} barColor="#15803d" />
                </div>

                {/* 5. Farmer Registration Status (RSBSA Donut) */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-card">
                    <div className="mb-3 flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-[#003725] dark:text-emerald-400" />
                        <div>
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                                Farmer Registration Status (RSBSA)
                            </h4>
                            <p className="text-xs text-muted-foreground">
                                Share of farmers registered in RSBSA vs not yet registered.
                            </p>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
                        <div className="h-48 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <RechartsPieChart>
                                    <Pie
                                        data={rsbsaStatus}
                                        dataKey="count"
                                        nameKey="name"
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={48}
                                        outerRadius={76}
                                        paddingAngle={3}
                                    >
                                        {rsbsaStatus.map((entry, idx) => (
                                            <Cell key={entry.name} fill={RSBSA_COLORS[idx % RSBSA_COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <RechartsTooltip />
                                </RechartsPieChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="space-y-3">
                            {rsbsaStatus.map((item, idx) => (
                                <div key={item.name} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900/40">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className="h-3 w-3 rounded-full"
                                            style={{ backgroundColor: RSBSA_COLORS[idx % RSBSA_COLORS.length] }}
                                        />
                                        <span className="font-medium text-slate-700 dark:text-slate-200">{item.name}</span>
                                    </div>
                                    <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                                        {item.count.toLocaleString()} ({item.pct}%)
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Row 3: 3. Educational Attainment + 4. Civil Status Distribution */}
            <div className="grid gap-5 lg:grid-cols-2">
                {/* 3. Educational Attainment */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-card">
                    <div className="mb-4 flex items-center gap-2">
                        <GraduationCap className="h-4 w-4 text-teal-700 dark:text-teal-400" />
                        <div>
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white">Educational Attainment</h4>
                            <p className="text-xs text-muted-foreground">Highest formal educational background of registered farmers.</p>
                        </div>
                    </div>
                    <HorizontalBarList items={educationDetailed} barColor="#0f766e" />
                </div>

                {/* 4. Civil Status Distribution */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-card">
                    <div className="mb-4 flex items-center gap-2">
                        <HeartHandshake className="h-4 w-4 text-[#003725] dark:text-emerald-400" />
                        <div>
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white">Civil Status Distribution</h4>
                            <p className="text-xs text-muted-foreground">Count and percentage breakdown across civil status categories.</p>
                        </div>
                    </div>
                    <HorizontalBarList items={civilStatusDetailed} barColor="#64748b" />
                </div>
            </div>

            {/* Row 4: Religion (Donut), Civil Status (Donut), IP Breakdown (Donut) */}
            <div className="grid gap-5 lg:grid-cols-3">
                <PieDonutCard
                    title="Religion"
                    subtitle="Christian, Islam, Others, None"
                    items={religionDonut}
                    donut={true}
                    colors={['#003725', '#15803d', '#d8a12c', '#94a3b8']}
                />
                <PieDonutCard
                    title="Civil Status (Donut)"
                    subtitle="Single, Married, Widow, Legally Separated"
                    items={civilStatusDonut}
                    donut={true}
                    colors={['#2563eb', '#15803d', '#d8a12c', '#dc2626']}
                />
                <PieDonutCard
                    title="Indigenous People (IP)"
                    subtitle="Non-IP vs specific IP group"
                    items={ipDetailed}
                    donut={true}
                    colors={['#003725', '#82b03a', '#d8a12c', '#0f766e', '#6366f1', '#ec4899']}
                />
            </div>

            {/* Row 5: PWD (Pie) + Main Livelihood (Pie) */}
            <div className="grid gap-5 lg:grid-cols-2">
                <PieDonutCard
                    title="PWD Status"
                    subtitle="Persons with Disability (Yes / No)"
                    items={pwdStatus}
                    donut={false}
                    colors={['#d8a12c', '#003725']}
                />
                <PieDonutCard
                    title="Main Livelihood"
                    subtitle="Farmer, Farm Worker, Fisher, Agri-Youth"
                    items={livelihoodPie}
                    donut={false}
                    colors={['#003725', '#82b03a', '#0284c7', '#d8a12c']}
                />
            </div>

            {/* 6. Registration Trend Multi-Series Line Chart */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-card">
                <div className="mb-4 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-[#003725] dark:text-emerald-400" />
                    <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">Registration Trend</h4>
                        <p className="text-xs text-muted-foreground">
                            Monthly new registrations, verified registrations, rejected applications, and cumulative registered farmers.
                        </p>
                    </div>
                </div>
                <div className="h-72 w-full">
                    {trendData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <RechartsLineChart data={trendData} margin={{ top: 8, right: 20, left: 0, bottom: 8 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                                <RechartsTooltip />
                                <Legend wrapperStyle={{ fontSize: '11px' }} />
                                <Line
                                    type="monotone"
                                    dataKey="new_registrations"
                                    name="New Registrations / Month"
                                    stroke="#2563eb"
                                    strokeWidth={2}
                                    dot={{ r: 3 }}
                                />
                                <Line
                                    type="monotone"
                                    dataKey="verified"
                                    name="Verified / Month"
                                    stroke="#16a34a"
                                    strokeWidth={2}
                                    dot={{ r: 3 }}
                                />
                                <Line
                                    type="monotone"
                                    dataKey="rejected"
                                    name="Rejected / Month"
                                    stroke="#dc2626"
                                    strokeWidth={2}
                                    dot={{ r: 3 }}
                                />
                                <Line
                                    type="monotone"
                                    dataKey="cumulative"
                                    name="Cumulative Registered"
                                    stroke="#003725"
                                    strokeWidth={2.5}
                                    strokeDasharray="4 2"
                                    dot={{ r: 3 }}
                                />
                            </RechartsLineChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                            No registration trend data available for the selected period.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
