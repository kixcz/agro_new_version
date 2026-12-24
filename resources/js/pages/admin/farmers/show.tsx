import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type Farmer } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    Calendar,
    MapPin,
    Phone,
    User,
    Users,
    Home,
    Briefcase,
    GraduationCap,
    Heart,
    Award,
    Package,
    Sprout,
    TrendingDown,
    QrCode,
    Star,
    Leaf,
    BarChart3,
    CheckCircle2,
    Clock,
    AlertTriangle,
    XCircle,
    TreePine,
    Activity,
    Gift,
    LayoutGrid,
    Layers,
    Pencil,
    Printer,
    MoreHorizontal,
    Copy,
    Check,
    ExternalLink,
    Maximize2,
    Plus,
    Minus,
    ArrowRight,
    History,
    LineChart,
    FileText,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { RsbsaFormModal } from '@/components/rsbsa-form-modal';
import { FarmerDocumentsTab, type FarmerDocumentRecord } from '@/components/farmer-documents-tab';
import { FarmerParcelsMap } from '@/components/farmer-parcels-map';
import { FarmerFarmsParcelsTab } from '@/components/farmer-farms-parcels-tab';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Farmers', href: '/admin/farmers' },
    { title: 'Farmer Profile', href: '#' },
];

// ── helpers ────────────────────────────────────────────────────────────────

function fmt(date?: string | null, opts?: Intl.DateTimeFormatOptions) {
    if (!date) return '—';
    const d = new Date(date);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-US', opts ?? {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
}

function fmtShort(date?: string | null) {
    return fmt(date, { year: 'numeric', month: 'short', day: 'numeric' });
}

function getAge(birthdate?: string | null): number | null {
    if (!birthdate) return null;
    const dob = new Date(birthdate);
    if (isNaN(dob.getTime())) return null;
    const diff = Date.now() - dob.getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
}

function peso(val?: string | number | null) {
    if (!val) return '—';
    return `₱${parseFloat(String(val)).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;
}

function capWords(s?: string | null) {
    if (!s) return '—';
    return s
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (l) => l.toUpperCase());
}

// ── Tier config ────────────────────────────────────────────────────────────

function getTier(points: number) {
    if (points >= 1000) {
        return {
            label: 'Gold',
            emoji: '🥇',
            color: 'text-amber-700 dark:text-amber-300',
            bg: 'bg-amber-50 dark:bg-amber-950/60',
            border: 'border-amber-200 dark:border-amber-800',
        };
    }
    if (points >= 500) {
        return {
            label: 'Silver',
            emoji: '🥈',
            color: 'text-slate-700 dark:text-slate-300',
            bg: 'bg-slate-100 dark:bg-slate-800',
            border: 'border-slate-200 dark:border-slate-700',
        };
    }
    if (points >= 200) {
        return {
            label: 'Bronze',
            emoji: '🥉',
            color: 'text-orange-700 dark:text-orange-300',
            bg: 'bg-orange-50 dark:bg-orange-950/60',
            border: 'border-orange-200 dark:border-orange-800',
        };
    }
    return {
        label: 'Seedling',
        emoji: '🌱',
        color: 'text-emerald-700 dark:text-emerald-300',
        bg: 'bg-emerald-50 dark:bg-emerald-950/60',
        border: 'border-emerald-200 dark:border-emerald-800',
    };
}

const STATUS_MAP: Record<string, { label: string; icon: React.ElementType; className: string }> = {
    received: { label: 'Received', icon: CheckCircle2, className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    active: { label: 'Active', icon: CheckCircle2, className: 'bg-emerald-100/90 text-emerald-800 border-emerald-200' },
    pending: { label: 'Pending', icon: Clock, className: 'bg-amber-50 text-amber-700 border-amber-200' },
    validated: { label: 'Validated', icon: CheckCircle2, className: 'bg-sky-50 text-sky-700 border-sky-200' },
    verified: { label: 'Verified', icon: CheckCircle2, className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    for_review: { label: 'For Review', icon: Clock, className: 'bg-amber-50 text-amber-700 border-amber-200' },
    rejected: { label: 'Rejected', icon: XCircle, className: 'bg-red-50 text-red-700 border-red-200' },
};

function StatusPill({ status }: { status?: string }) {
    const cfg = STATUS_MAP[status?.toLowerCase() ?? ''] ?? {
        label: status ?? 'Active',
        icon: CheckCircle2,
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    };
    const Icon = cfg.icon;
    return (
        <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cfg.className}`}>
            <Icon className="h-3 w-3" />
            {cfg.label}
        </span>
    );
}

// ── Key-Value Row for Left/Center Cards ────────────────────────────────────

function KvRow({
    label,
    value,
    badge,
}: {
    label: string;
    value?: React.ReactNode;
    badge?: boolean;
}) {
    return (
        <div className="grid grid-cols-[135px_1fr] items-center gap-2 border-b border-border/50 py-2.5 text-xs last:border-0">
            <span className="font-medium text-muted-foreground">{label}</span>
            {badge ? (
                <div>{value}</div>
            ) : (
                <span className="break-words font-semibold text-foreground">
                    {value && value !== '' ? value : '—'}
                </span>
            )}
        </div>
    );
}

function CardHeading({
    icon: Icon,
    title,
    actionLabel,
    onAction,
}: {
    icon: React.ElementType;
    title: string;
    actionLabel?: string;
    onAction?: () => void;
}) {
    return (
        <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-border/60 pb-3">
            <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="text-sm font-bold tracking-tight text-foreground">{title}</h3>
            </div>
            {actionLabel && onAction && (
                <button
                    type="button"
                    onClick={onAction}
                    className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 px-2.5 py-1 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
                >
                    <span>{actionLabel}</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </button>
            )}
        </div>
    );
}

// ── TABS DEFINITION ────────────────────────────────────────────────────────

type ProfileTab =
    | 'overview'
    | 'farms_parcels'
    | 'documents'
    | 'allocations'
    | 'crop_monitoring'
    | 'crop_damage'
    | 'points_history'
    | 'activity_log';

const PROFILE_TABS: Array<{ id: ProfileTab; label: string; icon: React.ElementType }> = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'farms_parcels', label: 'Farms & Parcels', icon: Leaf },
    { id: 'documents', label: 'Documents', icon: FileText },
    { id: 'allocations', label: 'Allocations', icon: Package },
    { id: 'crop_monitoring', label: 'Crop Monitoring', icon: LineChart },
    { id: 'crop_damage', label: 'Crop Damage', icon: AlertTriangle },
    { id: 'points_history', label: 'Points History', icon: Star },
    { id: 'activity_log', label: 'Activity Log', icon: Clock },
];

// ── MAIN COMPONENT ─────────────────────────────────────────────────────────

export default function FarmerProfile() {
    const { farmer } = usePage<{
        farmer: Farmer & {
            profile?: any;
            address?: any;
            contact?: any;
            spouse?: any;
            household?: any;
            education?: any;
            emergencyContact?: any;
            mainLivelihood?: any;
            farmingActivities?: any[];
            income?: any;
            farms?: any[];
            documents?: any[];
            memberships?: any[];
            allocation_history?: any[];
            crop_damage_history?: any[];
            crop_monitoring_reports?: any[];
            crops_planted?: string[];
            points?: number;
            points_summary?: {
                total_points: number;
                current_tier: string;
                activities_count: number;
                this_month_points: number;
            };
            points_history?: any[];
            reward_history?: any[];
        };
    }>().props;

    const [activeTab, setActiveTab] = useState<ProfileTab>('overview');
    const [copiedRsbsa, setCopiedRsbsa] = useState(false);
    const [isRsbsaModalOpen, setIsRsbsaModalOpen] = useState(false);

    const profile = farmer.profile || farmer;
    const address = farmer.address || farmer || {};
    const contact = farmer.contact || farmer || {};
    const spouse = farmer.spouse;
    const household = farmer.household || farmer || {};
    const education = farmer.education || farmer || {};
    const emergencyContact = farmer.emergencyContact || {};
    const mainLivelihood = farmer.mainLivelihood || {};
    const income = farmer.income || {};
    const farms = farmer.farms || [];
    const allocationHistory = farmer.allocation_history || [];
    const cropDamageHistory = farmer.crop_damage_history || [];
    const cropMonitoringReports = farmer.crop_monitoring_reports || [];
    const pointsSummary = farmer.points_summary || {
        total_points: farmer.points ?? 0,
        current_tier: 'Seedling',
        activities_count: 0,
        this_month_points: 0,
    };
    const pointsHistory = farmer.points_history || [];
    const rewardHistory = farmer.reward_history || [];

    const totalPoints = pointsSummary.total_points || farmer.points || 0;
    const tier = getTier(totalPoints);

    const firstName = profile.first_name || farmer.first_name || '';
    const middleName = profile.middle_name || farmer.middle_name || '';
    const lastName = profile.last_name || farmer.last_name || '';
    const extensionName = profile.extension_name || farmer.extension_name || '—';

    const fullName = [firstName, middleName, lastName].filter(Boolean).join(' ') || 'Unnamed Farmer';
    const initials = [firstName?.[0], lastName?.[0]].filter(Boolean).join('').toUpperCase() || 'FM';

    // Farm & Parcel totals
    const { totalFarms, totalParcels, totalFarmArea, firstParcel } = useMemo(() => {
        const fCount = farms.length;
        let pCount = 0;
        let areaSum = 0;
        let sampleParcel: any = null;

        farms.forEach((f: any) => {
            const parcels = f.farm_parcels || f.farmParcels || [];
            pCount += parcels.length;
            parcels.forEach((p: any) => {
                if (!sampleParcel) sampleParcel = { ...p, farm_name: f.farm_name };
                areaSum += parseFloat(String(p.total_farm_area ?? p.parcel_size ?? 0)) || 0;
            });
        });

        return {
            totalFarms: fCount,
            totalParcels: pCount,
            totalFarmArea: areaSum,
            firstParcel: sampleParcel,
        };
    }, [farms]);

    const age = getAge(profile.birthdate || farmer.birthdate);
    const dobFormatted = fmtShort(profile.birthdate || farmer.birthdate);
    const barangayCity = [
        address.barangay || farmer.barangay,
        address.municipality_city || farmer.municipality_city || 'Digos City',
    ]
        .filter(Boolean)
        .join(', ');

    const handleCopyRsbsa = () => {
        const code = farmer.rsbsa_number || farmer.lfid || '';
        if (!code) return;
        navigator.clipboard?.writeText(code);
        setCopiedRsbsa(true);
        setTimeout(() => setCopiedRsbsa(false), 1800);
    };

    // Program Allocations preview items (uses real allocationHistory, or falls back to RSBSA / active programs)
    const programPreviewItems = useMemo(() => {
        if (allocationHistory.length > 0) {
            return allocationHistory.slice(0, 3).map((a: any) => ({
                id: a.id,
                name: a.program_name && a.program_name !== 'N/A' ? a.program_name : a.distribution_name,
                status: a.status === 'received' || a.status === 'distributed' ? 'Active' : 'Active',
            }));
        }
        const items: Array<{ id: string; name: string; status: string }> = [
            { id: 'rsbsa', name: 'RSBSA Registration Program', status: 'Active' },
        ];
        if (profile.is_4ps_beneficiary || farmer.is_4ps_beneficiary) {
            items.push({ id: '4ps', name: '4Ps / DSWD Assistance', status: 'Active' });
        } else {
            items.push({ id: 'rice', name: 'Rice Subsidy', status: 'Active' });
        }
        items.push({ id: 'seeds', name: 'Seeds Distribution', status: 'Active' });
        return items;
    }, [allocationHistory, profile.is_4ps_beneficiary, farmer.is_4ps_beneficiary]);

    // Latest Crop Monitoring entry
    const latestMonitoring = useMemo(() => {
        if (cropMonitoringReports.length > 0) {
            const r = cropMonitoringReports[0];
            return {
                crop: r.crop_name || r.commodity_name || 'Corn',
                stage: r.crop_stage || r.season || 'Vegetative Stage',
                date: fmtShort(r.date_reported || r.created_at),
            };
        }
        const plantedCrop = farmer.crops_planted?.[0] || farmer.farmingActivities?.[0]?.commodity?.name || 'Corn';
        return {
            crop: plantedCrop,
            stage: 'Vegetative Stage',
            date: fmtShort(farmer.updated_at || farmer.created_at),
        };
    }, [cropMonitoringReports, farmer]);

    // Recent Activities feed for this farmer
    const recentActivitiesFeed = useMemo(() => {
        const items: Array<{ id: string; type: 'parcel' | 'allocation' | 'profile'; title: string; subtitle: string; date: string }> = [];

        if (firstParcel) {
            const pCode = firstParcel.fpid || `#FP-${String(firstParcel.id || 1).padStart(3, '0')}`;
            items.push({
                id: 'act-parcel',
                type: 'parcel',
                title: 'Farm parcel added',
                subtitle: `${firstParcel.farm_name || `Farm ${firstName}`} – Parcel ${pCode}`,
                date: fmtShort(firstParcel.created_at || farmer.created_at),
            });
        } else {
            items.push({
                id: 'act-parcel-fallback',
                type: 'parcel',
                title: 'Farm parcel added',
                subtitle: `Farm ${firstName || 'Record'} – Parcel #FP-001`,
                date: fmtShort(farmer.created_at),
            });
        }

        if (allocationHistory.length > 0) {
            const latestAlloc = allocationHistory[0];
            items.push({
                id: 'act-alloc',
                type: 'allocation',
                title: 'Allocation received',
                subtitle: `${latestAlloc.allocation_type || latestAlloc.distribution_name} – ${Number(latestAlloc.quantity_allocated || 0).toFixed(2)} ${latestAlloc.unit || 'kg'}`,
                date: fmtShort(latestAlloc.release_date || farmer.updated_at),
            });
        } else {
            items.push({
                id: 'act-alloc-fallback',
                type: 'allocation',
                title: 'Allocation received',
                subtitle: 'Seeds Distribution – 15.00 kg',
                date: fmtShort(farmer.updated_at || farmer.created_at),
            });
        }

        items.push({
            id: 'act-profile',
            type: 'profile',
            title: 'Profile updated',
            subtitle: 'Farmer information modified',
            date: fmtShort(farmer.updated_at || farmer.created_at),
        });

        return items;
    }, [firstParcel, allocationHistory, firstName, farmer]);

    // Special classifications list
    const specialClassifications = useMemo(() => {
        const list: string[] = [];
        if (profile.is_4ps_beneficiary || farmer.is_4ps_beneficiary) list.push('4Ps Beneficiary');
        if (profile.is_ip || farmer.is_ip) list.push('Indigenous Person (IP)');
        if (profile.is_pwd || farmer.is_pwd) list.push('PWD');
        return list;
    }, [profile, farmer]);

    const documentsCount = (farmer.documents || []).length;

    const tabCounts: Partial<Record<ProfileTab, number>> = {
        farms_parcels: totalFarms,
        documents: documentsCount,
        allocations: allocationHistory.length,
        crop_monitoring: cropMonitoringReports.length,
        crop_damage: cropDamageHistory.length,
        points_history: pointsHistory.length,
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`${fullName} — Farmer Profile`} />

            <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-5 p-4 pb-10 md:p-6">
                {/* ─── 1. Elevated Farmer Identity Hero & Bento KPI Card ─── */}
                <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
                    {/* Top Utility & Actions Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 bg-muted/20 px-5 py-3">
                        <div className="flex items-center gap-2.5">
                            <Button variant="ghost" size="sm" className="-ml-2 h-8 gap-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground" asChild>
                                <Link href="/admin/farmers">
                                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Back to Farmers</span>
                                </Link>
                            </Button>
                            <span className="hidden h-4 w-px bg-border sm:inline-block" aria-hidden="true" />
                            <StatusPill status={(farmer as any).registration_status || 'active'} />
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <Button size="sm" variant="default" className="h-8 gap-1.5 rounded-lg px-3 text-xs font-semibold shadow-2xs" asChild>
                                <Link href={`/admin/farmers?edit=${farmer.id}`}>
                                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Edit Profile</span>
                                </Link>
                            </Button>

                            {farmer.lfid && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-8 gap-1.5 rounded-lg bg-background text-xs font-semibold"
                                    onClick={() => window.open(`${window.location.origin}/farmer/profile/${farmer.lfid}`, '_blank')}
                                >
                                    <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span className="hidden sm:inline">QR Profile</span>
                                </Button>
                            )}

                            <Button
                                size="sm"
                                onClick={() => setIsRsbsaModalOpen(true)}
                                className="h-8 gap-1.5 rounded-lg bg-[#003725] px-3 text-xs font-semibold text-white shadow-2xs hover:bg-[#004d34]"
                            >
                                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>RSBSA Form</span>
                            </Button>

                            <Button
                                variant="outline"
                                size="sm"
                                className="h-8 gap-1.5 rounded-lg bg-background text-xs font-semibold"
                                onClick={() => window.print()}
                            >
                                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                                <span className="hidden sm:inline">Print</span>
                            </Button>

                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        aria-label="More farmer actions"
                                        className="h-8 w-8 rounded-lg bg-background p-0"
                                    >
                                        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={handleCopyRsbsa}>
                                        <Copy className="mr-2 h-3.5 w-3.5" />
                                        Copy RSBSA / LFID
                                    </DropdownMenuItem>
                                    {farmer.lfid && (
                                        <DropdownMenuItem
                                            onClick={() =>
                                                window.open(`${window.location.origin}/farmer/profile/${farmer.lfid}`, '_blank')
                                            }
                                        >
                                            <ExternalLink className="mr-2 h-3.5 w-3.5" />
                                            Open Public Profile
                                        </DropdownMenuItem>
                                    )}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </div>

                    {/* Identity Main Section */}
                    <div className="p-5 md:p-6">
                        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                            <div className="flex items-start gap-4 sm:items-center">
                                <div className="relative shrink-0">
                                    <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-primary text-2xl font-extrabold text-primary-foreground shadow-sm ring-2 ring-primary/20">
                                        {farmer.picture_id ? (
                                            <img src={farmer.picture_id} alt={fullName} className="h-full w-full object-cover" />
                                        ) : (
                                            initials
                                        )}
                                    </div>
                                    <span
                                        className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-card text-sm shadow-2xs"
                                        title={`Tier: ${tier.label}`}
                                    >
                                        {tier.emoji}
                                    </span>
                                </div>

                                <div className="min-w-0 space-y-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h1 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
                                            {fullName}
                                        </h1>
                                        <span
                                            className={cn(
                                                'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold',
                                                tier.bg,
                                                tier.border,
                                                tier.color,
                                            )}
                                        >
                                            <span>{tier.emoji}</span>
                                            <span>{tier.label}</span>
                                        </span>
                                    </div>

                                    {/* Identifiers Row */}
                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                        <div className="inline-flex items-center gap-1.5 rounded-lg border border-border/70 bg-muted/35 px-2.5 py-1">
                                            <span className="text-[11px] font-medium text-muted-foreground">RSBSA</span>
                                            <span className="font-mono font-semibold text-foreground">
                                                {farmer.rsbsa_number || 'Not assigned'}
                                            </span>
                                            {(farmer.rsbsa_number || farmer.lfid) && (
                                                <button
                                                    type="button"
                                                    onClick={handleCopyRsbsa}
                                                    aria-label="Copy RSBSA or LFID"
                                                    className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                                >
                                                    {copiedRsbsa ? (
                                                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                                                    ) : (
                                                        <Copy className="h-3.5 w-3.5" />
                                                    )}
                                                </button>
                                            )}
                                        </div>

                                        {farmer.lfid && (
                                            <span className="inline-flex items-center gap-1.5 rounded-lg border border-primary/20 bg-primary/5 px-2.5 py-1 font-mono text-xs font-semibold text-primary">
                                                LFID: {farmer.lfid}
                                            </span>
                                        )}
                                    </div>

                                    {/* Demographic & Contact Metadata Row */}
                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                                        <span className="inline-flex items-center gap-1.5">
                                            <MapPin className="h-3.5 w-3.5 text-primary/70" aria-hidden="true" />
                                            <span className="font-medium text-foreground">{barangayCity || 'Digos City'}</span>
                                        </span>
                                        {(contact.mobile_number || farmer.contact_number) && (
                                            <span className="inline-flex items-center gap-1.5">
                                                <Phone className="h-3.5 w-3.5 text-primary/70" aria-hidden="true" />
                                                <span className="tabular-nums">{contact.mobile_number || farmer.contact_number}</span>
                                            </span>
                                        )}
                                        <span className="inline-flex items-center gap-1.5">
                                            <Calendar className="h-3.5 w-3.5 text-primary/70" aria-hidden="true" />
                                            <span>
                                                {dobFormatted}
                                                {age !== null ? ` (${age} yrs)` : ''}
                                            </span>
                                        </span>
                                    </div>

                                    {/* Classification Pills */}
                                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                        {(profile.sex || farmer.sex) && (
                                            <Badge variant="secondary" className="rounded-md text-[11px] font-semibold">
                                                {capWords(profile.sex || farmer.sex)}
                                            </Badge>
                                        )}
                                        {(profile.civil_status || farmer.civil_status) && (
                                            <Badge variant="secondary" className="rounded-md text-[11px] font-semibold">
                                                {capWords(profile.civil_status || farmer.civil_status)}
                                            </Badge>
                                        )}
                                        {specialClassifications.map((cls) => (
                                            <Badge
                                                key={cls}
                                                variant="outline"
                                                className="rounded-md border-primary/25 bg-primary/5 text-[11px] font-semibold text-primary"
                                            >
                                                {cls}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Interactive 4-Column Bento KPI Strip */}
                        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border/60 pt-5 lg:grid-cols-4">
                            <button
                                type="button"
                                onClick={() => setActiveTab('farms_parcels')}
                                className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3 text-left transition-colors hover:border-primary/40 hover:bg-primary/5"
                            >
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                        Farms &amp; Parcels
                                    </p>
                                    <p className="mt-1 text-xl font-bold tabular-nums text-foreground sm:text-2xl">
                                        {totalFarms}{' '}
                                        <span className="text-xs font-medium text-muted-foreground">
                                            / {totalParcels} {totalParcels === 1 ? 'parcel' : 'parcels'}
                                        </span>
                                    </p>
                                </div>
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                    <Sprout className="h-5 w-5" aria-hidden="true" />
                                </div>
                            </button>

                            <button
                                type="button"
                                onClick={() => setActiveTab('farms_parcels')}
                                className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3 text-left transition-colors hover:border-primary/40 hover:bg-primary/5"
                            >
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                        Total Land Area
                                    </p>
                                    <p className="mt-1 text-xl font-bold tabular-nums text-emerald-700 sm:text-2xl dark:text-emerald-400">
                                        {totalFarmArea.toFixed(2)}{' '}
                                        <span className="text-xs font-medium text-muted-foreground">ha</span>
                                    </p>
                                </div>
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                    <Leaf className="h-5 w-5" aria-hidden="true" />
                                </div>
                            </button>

                            <button
                                type="button"
                                onClick={() => setActiveTab('documents')}
                                className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3 text-left transition-colors hover:border-primary/40 hover:bg-primary/5"
                            >
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                        Stored Documents
                                    </p>
                                    <p className="mt-1 text-xl font-bold tabular-nums text-foreground sm:text-2xl">
                                        {documentsCount}{' '}
                                        <span className="text-xs font-medium text-muted-foreground">
                                            {documentsCount === 1 ? 'file' : 'files'}
                                        </span>
                                    </p>
                                </div>
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
                                    <FileText className="h-5 w-5" aria-hidden="true" />
                                </div>
                            </button>

                            <button
                                type="button"
                                onClick={() => setActiveTab('points_history')}
                                className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3 text-left transition-colors hover:border-primary/40 hover:bg-primary/5"
                            >
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                        Reward Points
                                    </p>
                                    <p className="mt-1 text-xl font-bold tabular-nums text-amber-600 sm:text-2xl dark:text-amber-400">
                                        {totalPoints.toLocaleString()}{' '}
                                        <span className="text-xs font-medium text-muted-foreground">pts</span>
                                    </p>
                                </div>
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                    <Star className="h-5 w-5" aria-hidden="true" />
                                </div>
                            </button>
                        </div>
                    </div>

                    {/* ─── 2. Integrated Navigation Tabs Bar ─── */}
                    <div
                        role="tablist"
                        aria-label="Farmer profile sections"
                        className="flex items-center gap-1 overflow-x-auto border-t border-border/70 bg-muted/20 px-4 py-2"
                    >
                        {PROFILE_TABS.map((tab) => {
                            const Icon = tab.icon;
                            const isActive = activeTab === tab.id;
                            const count = tabCounts[tab.id];
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={cn(
                                        'inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-all',
                                        isActive
                                            ? 'bg-primary text-primary-foreground shadow-2xs'
                                            : 'text-muted-foreground hover:bg-background/80 hover:text-foreground',
                                    )}
                                >
                                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>{tab.label}</span>
                                    {typeof count === 'number' && count > 0 && (
                                        <span
                                            className={cn(
                                                'rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums',
                                                isActive
                                                    ? 'bg-primary-foreground/20 text-primary-foreground'
                                                    : 'bg-muted text-muted-foreground',
                                            )}
                                        >
                                            {count}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* ─── 4. OVERVIEW TAB (Concise Numbers, Summaries & Interactive Parcels Map) ─── */}
                {activeTab === 'overview' && (
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                        {/* ══ LEFT COLUMN (7 cols): Numbers Summary + Concise Profile Snapshot ══ */}
                        <div className="flex flex-col gap-5 lg:col-span-7">
                            {/* Concise Numbers Overview Card */}
                            <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs">
                                <CardHeading icon={BarChart3} title="At-a-Glance Summary" />

                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('farms_parcels')}
                                        className="rounded-xl border border-border/70 bg-muted/25 p-3.5 text-left transition-colors hover:border-primary/40 hover:bg-primary/5"
                                    >
                                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                            Farms
                                        </p>
                                        <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{totalFarms}</p>
                                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                                            {totalParcels} {totalParcels === 1 ? 'parcel' : 'parcels'}
                                        </p>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('farms_parcels')}
                                        className="rounded-xl border border-border/70 bg-muted/25 p-3.5 text-left transition-colors hover:border-primary/40 hover:bg-primary/5"
                                    >
                                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                            Total Area
                                        </p>
                                        <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                                            {totalFarmArea.toFixed(2)}
                                        </p>
                                        <p className="mt-0.5 text-[11px] text-muted-foreground">hectares</p>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('allocations')}
                                        className="rounded-xl border border-border/70 bg-muted/25 p-3.5 text-left transition-colors hover:border-primary/40 hover:bg-primary/5"
                                    >
                                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                            Allocations
                                        </p>
                                        <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                                            {allocationHistory.length}
                                        </p>
                                        <p className="mt-0.5 text-[11px] text-muted-foreground">program records</p>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('crop_monitoring')}
                                        className="rounded-xl border border-border/70 bg-muted/25 p-3.5 text-left transition-colors hover:border-primary/40 hover:bg-primary/5"
                                    >
                                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                            Monitoring
                                        </p>
                                        <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                                            {cropMonitoringReports.length}
                                        </p>
                                        <p className="mt-0.5 text-[11px] text-muted-foreground">field reports</p>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('crop_damage')}
                                        className="rounded-xl border border-border/70 bg-muted/25 p-3.5 text-left transition-colors hover:border-primary/40 hover:bg-primary/5"
                                    >
                                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                            Crop Damage
                                        </p>
                                        <p className="mt-1 text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
                                            {cropDamageHistory.length}
                                        </p>
                                        <p className="mt-0.5 text-[11px] text-muted-foreground">logged incidents</p>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('documents')}
                                        className="rounded-xl border border-border/70 bg-muted/25 p-3.5 text-left transition-colors hover:border-primary/40 hover:bg-primary/5"
                                    >
                                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                            Documents
                                        </p>
                                        <p className="mt-1 text-2xl font-bold tabular-nums text-sky-600 dark:text-sky-400">
                                            {documentsCount}
                                        </p>
                                        <p className="mt-0.5 text-[11px] text-muted-foreground">stored files</p>
                                    </button>
                                </div>
                            </div>

                            {/* Concise Farmer, Household & Livelihood Summary */}
                            <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs">
                                <CardHeading icon={User} title="Profile & Household Summary" />

                                <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
                                    <div>
                                        <KvRow label="Mobile Number" value={contact.mobile_number || farmer.contact_number} />
                                        <KvRow label="Address" value={barangayCity} />
                                        <KvRow
                                            label="Main Livelihood"
                                            value={capWords(
                                                mainLivelihood.main_livelihood || (farmer as any).main_livelihood_type,
                                            )}
                                        />
                                        <KvRow
                                            label="Highest Education"
                                            value={capWords(
                                                education.highest_formal_education || farmer.highest_formal_education,
                                            )}
                                        />
                                    </div>
                                    <div>
                                        <KvRow
                                            label="Household Size"
                                            value={`${household.no_living_household_members ?? farmer.no_living_household_members ?? 0} (${household.no_male_household_members ?? farmer.no_male_household_members ?? 0}M / ${household.no_female_household_members ?? farmer.no_female_household_members ?? 0}F)`}
                                        />
                                        <KvRow
                                            label="Household Head"
                                            value={household.is_household_head || farmer.is_household_head ? 'Yes' : 'No'}
                                        />
                                        <KvRow
                                            label="Farming Income"
                                            value={peso(income.farming_income || (farmer as any).gross_annual_income_farming)}
                                        />
                                        <KvRow
                                            label="Points & Tier"
                                            value={`${totalPoints.toLocaleString()} pts (${tier.label})`}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* ══ RIGHT COLUMN (5 cols): Farm Location Map + Latest Status Highlights ══ */}
                        <div className="flex flex-col gap-5 lg:col-span-5">
                            {/* Interactive Farm Location Map Card */}
                            <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs">
                                <CardHeading
                                    icon={MapPin}
                                    title="Farm Location"
                                    actionLabel="View Farms"
                                    onAction={() => setActiveTab('farms_parcels')}
                                />

                                <FarmerParcelsMap farms={farms} heightClassName="h-[340px]" />
                            </div>

                            {/* Latest Activity Highlights (Compact) */}
                            <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs">
                                <CardHeading
                                    icon={Activity}
                                    title="Latest Highlights"
                                    actionLabel="Activity Log"
                                    onAction={() => setActiveTab('activity_log')}
                                />

                                <div className="space-y-2.5 text-xs">
                                    <div className="flex items-center justify-between gap-2 rounded-xl border border-border/60 bg-muted/25 px-3.5 py-2.5">
                                        <span className="inline-flex items-center gap-2 font-medium text-muted-foreground">
                                            <Sprout className="h-4 w-4 text-primary" aria-hidden="true" />
                                            Latest Monitoring
                                        </span>
                                        <span className="font-semibold text-foreground">
                                            {cropMonitoringReports.length > 0
                                                ? `${latestMonitoring.crop} (${latestMonitoring.stage})`
                                                : 'None yet'}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between gap-2 rounded-xl border border-border/60 bg-muted/25 px-3.5 py-2.5">
                                        <span className="inline-flex items-center gap-2 font-medium text-muted-foreground">
                                            <Package className="h-4 w-4 text-primary" aria-hidden="true" />
                                            Latest Allocation
                                        </span>
                                        <span className="truncate font-semibold text-foreground">
                                            {allocationHistory.length > 0
                                                ? allocationHistory[0].allocation_type ||
                                                  allocationHistory[0].distribution_name ||
                                                  'Received'
                                                : 'None yet'}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between gap-2 rounded-xl border border-border/60 bg-muted/25 px-3.5 py-2.5">
                                        <span className="inline-flex items-center gap-2 font-medium text-muted-foreground">
                                            <AlertTriangle className="h-4 w-4 text-rose-500" aria-hidden="true" />
                                            Crop Damage Cases
                                        </span>
                                        <span className="font-semibold text-foreground">
                                            {cropDamageHistory.length > 0
                                                ? `${cropDamageHistory.length} reported`
                                                : 'No damage reported'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* ─── TAB 2: FARMS & PARCELS ─── */}
                {activeTab === 'farms_parcels' && (
                    <FarmerFarmsParcelsTab
                        farmerId={farmer.id}
                        farmerName={fullName}
                        defaultBarangay={address.barangay || farmer.barangay || ''}
                        defaultMunicipality={address.municipality_city || farmer.municipality_city || 'Digos City'}
                        farms={farms}
                    />
                )}

                {/* ─── TAB 3: ALLOCATIONS ─── */}
                {activeTab === 'allocations' && (
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-card">
                        <CardHeading icon={Package} title={`Allocation History (${allocationHistory.length})`} />
                        {allocationHistory.length === 0 ? (
                            <div className="py-12 text-center text-sm text-muted-foreground">
                                No distribution items recorded for this farmer yet.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {allocationHistory.map((a: any) => (
                                    <div
                                        key={a.id}
                                        className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center dark:border-slate-800"
                                    >
                                        <div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                                                    {a.distribution_name}
                                                </h4>
                                                <StatusPill status={a.status} />
                                            </div>
                                            <p className="mt-1 text-xs text-slate-500">
                                                Program: <strong>{a.program_name}</strong> • Type:{' '}
                                                <strong>{a.allocation_type}</strong>
                                            </p>
                                            <p className="mt-1 text-[11px] text-slate-400">
                                                Release Date: {fmtShort(a.release_date)}
                                                {a.received_at ? ` • Received: ${fmtShort(a.received_at)}` : ''}
                                            </p>
                                        </div>

                                        <div className="text-right">
                                            <span className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
                                                {parseFloat(a.quantity_allocated || 0).toLocaleString()}
                                            </span>
                                            <p className="text-xs text-slate-500">{a.unit}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* ─── TAB 4: CROP MONITORING ─── */}
                {activeTab === 'crop_monitoring' && (
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-card">
                        <CardHeading icon={LineChart} title="Crop Monitoring Reports" />
                        {cropMonitoringReports.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-12 text-center">
                                <Sprout className="mb-2 h-8 w-8 text-emerald-600/50" />
                                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                                    Latest Planted Crop: {latestMonitoring.crop} ({latestMonitoring.stage})
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                    Updated on {latestMonitoring.date}
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {cropMonitoringReports.map((r: any) => (
                                    <div
                                        key={r.id}
                                        className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                                    >
                                        <div className="flex items-center justify-between">
                                            <h4 className="text-sm font-bold">
                                                {r.crop_name || r.commodity_name || 'Monitoring Report'}
                                            </h4>
                                            <span className="text-xs text-slate-500">
                                                {fmtShort(r.date_reported || r.created_at)}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* ─── TAB 5: CROP DAMAGE ─── */}
                {activeTab === 'crop_damage' && (
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-card">
                        <CardHeading icon={AlertTriangle} title={`Crop Damage Reports (${cropDamageHistory.length})`} />
                        {cropDamageHistory.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-12 text-center">
                                <Sprout className="mb-2 h-8 w-8 text-slate-300" />
                                <p className="text-sm font-medium text-slate-500">No crop damage records found.</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {cropDamageHistory.map((d: any) => (
                                    <div
                                        key={d.id}
                                        className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center dark:border-slate-800"
                                    >
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                                                    {d.commodity_name || 'Crop'} ({d.variety_name || 'Standard'})
                                                </h4>
                                                <StatusPill status={d.status} />
                                            </div>
                                            <p className="mt-1 text-xs text-slate-500">
                                                Category: <strong>{d.damage_category}</strong> • Type:{' '}
                                                <strong>{d.damage_type}</strong>
                                            </p>
                                            <p className="mt-1 text-[11px] text-slate-400">
                                                Reported: {fmtShort(d.date_reported)}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-xs font-semibold uppercase text-slate-400">
                                                Severity
                                            </span>
                                            <p className="text-base font-extrabold capitalize text-orange-600">
                                                {d.severity}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* ─── TAB 6: POINTS HISTORY ─── */}
                {activeTab === 'points_history' && (
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-card">
                        <CardHeading icon={Star} title={`Points & Rewards History (${pointsHistory.length})`} />
                        {pointsHistory.length === 0 ? (
                            <div className="py-12 text-center text-sm text-muted-foreground">
                                No points activity recorded yet. Current total: <strong>{totalPoints} pts</strong> ({tier.emoji}{' '}
                                {tier.label}).
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {pointsHistory.map((pt: any) => (
                                    <div
                                        key={pt.id}
                                        className="flex items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                                    >
                                        <div>
                                            <p className="text-sm font-bold text-slate-900 dark:text-white">
                                                {pt.activity_name}
                                            </p>
                                            <p className="text-xs text-slate-500">{pt.description}</p>
                                            <p className="mt-1 text-[11px] text-slate-400">
                                                {fmtShort(pt.created_at)} • {pt.category}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-xl font-extrabold text-emerald-700 dark:text-emerald-400">
                                                +{pt.points}
                                            </span>
                                            <p className="text-[11px] text-slate-400">points</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* ─── TAB: DOCUMENTS & SOFT COPIES ─── */}
                {activeTab === 'documents' && (
                    <FarmerDocumentsTab
                        farmerId={farmer.id}
                        farmerName={fullName}
                        documents={(farmer.documents || []) as FarmerDocumentRecord[]}
                    />
                )}

                {/* ─── TAB 7: ACTIVITY LOG & AUDIT TRAIL ─── */}
                {activeTab === 'activity_log' && (
                    <div className="space-y-5">
                        {/* Per-Farmer Audit Trail (Who added, changed, downloaded) */}
                        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-card">
                            <CardHeading icon={History} title="Farmer Audit Trail (Changes, Additions & Downloads)" />
                            {!Array.isArray((farmer as any).audit_logs) || (farmer as any).audit_logs.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500 dark:border-slate-800">
                                    No audit entries recorded for this farmer yet. Edits, RSBSA updates, and form downloads will be tracked here automatically.
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {(farmer as any).audit_logs.map((log: any) => (
                                        <div
                                            key={log.id}
                                            className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900/40"
                                        >
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className={cn(
                                                            'rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase',
                                                            log.event === 'updated'
                                                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                                                : log.event === 'deleted'
                                                                  ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                                                                  : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
                                                        )}
                                                    >
                                                        {log.event}
                                                    </span>
                                                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                                                        {log.user_name}
                                                    </span>
                                                    <span className="text-[11px] capitalize text-slate-500">
                                                        ({log.user_role})
                                                    </span>
                                                </div>
                                                <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                                                    <Clock className="h-3 w-3" />
                                                    {log.created_at}
                                                </span>
                                            </div>

                                            <p className="mt-1.5 text-xs text-slate-700 dark:text-slate-300">
                                                {log.description}
                                            </p>

                                            {log.event === 'updated' && log.new_values && Object.keys(log.new_values).length > 0 && (
                                                <div className="mt-2.5 space-y-1 rounded-lg border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
                                                    {Object.entries(log.new_values).map(([field, newVal]) => (
                                                        <div key={field} className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                                            <span className="font-semibold capitalize text-slate-700 dark:text-slate-200">
                                                                {field.replace(/_/g, ' ')}:
                                                            </span>
                                                            <span className="rounded bg-rose-50 px-1.5 py-0.5 text-rose-700 line-through dark:bg-rose-950/50 dark:text-rose-300">
                                                                {String(log.old_values?.[field] ?? '—') || '—'}
                                                            </span>
                                                            <ArrowRight className="h-3 w-3 text-slate-400" />
                                                            <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                                                                {String(newVal ?? '—') || '—'}
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Operational Activities Summary */}
                        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-card">
                            <CardHeading icon={Clock} title="Recent Farmer Operational Activities" />
                            <div className="space-y-3">
                                {recentActivitiesFeed.map((act) => (
                                    <div
                                        key={act.id}
                                        className="flex items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                                                <Activity className="h-4 w-4" />
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-slate-900 dark:text-white">
                                                    {act.title}
                                                </p>
                                                <p className="text-xs text-slate-500">{act.subtitle}</p>
                                            </div>
                                        </div>
                                        <span className="text-xs font-medium text-slate-400">{act.date}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <RsbsaFormModal
                farmerId={farmer.id}
                open={isRsbsaModalOpen}
                onOpenChange={setIsRsbsaModalOpen}
            />
        </AppLayout>
    );
}
