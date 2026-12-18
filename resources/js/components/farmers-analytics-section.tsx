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
import { ArrowRight, GraduationCap, HeartHandshake, ShieldCheck, TrendingUp, Users } from 'lucide-react';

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

export function FarmersAnalyticsSection({ demographics }: FarmersAnalyticsProps) {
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
