import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type Farm, type Farmer, type FarmParcel } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    Calendar,
    ExternalLink,
    FileText,
    History,
    LandPlot,
    Leaf,
    MapPin,
    Phone,
    QrCode,
    Ruler,
    Shield,
    User,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useMemo, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { RsbsaFormModal } from '@/components/rsbsa-form-modal';
import { FarmReportModal } from '@/components/farm-report-modal';

export default function FarmProfile() {
    const { farm } = usePage<{
        farm: Farm & {
            farmer: Farmer;
            farm_parcels: (FarmParcel & Record<string, any>)[];
        };
    }>().props;

    const farmFid = farm.fid || `FARM-${farm.id}`;

    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'Farms',
            href: '/admin/farms',
        },
        {
            title: farmFid,
            href: `/admin/farms/${farm.id}`,
        },
    ];

    const [qrTarget, setQrTarget] = useState<{ type: 'farm' | 'parcel'; code: string; label: string; url: string } | null>(null);
    const [isRsbsaModalOpen, setIsRsbsaModalOpen] = useState(false);
    const [isFarmReportOpen, setIsFarmReportOpen] = useState(false);
    const [farmReportTab, setFarmReportTab] = useState<'config' | 'history'>('config');

    const parcels = farm.farm_parcels || [];

    const stats = useMemo(() => {
        let totalArea = 0;
        let organicCount = 0;
        let ancestralCount = 0;
        let agrarianCount = 0;

        for (const p of parcels) {
            totalArea += Number(p.total_farm_area ?? p.parcel_size ?? 0) || 0;
            if (p.is_organic_practitioner) organicCount += 1;
            if (p.within_ancestral_domain) ancestralCount += 1;
            if (p.is_agrarian_reform_beneficiary) agrarianCount += 1;
        }

        return {
            parcelCount: parcels.length,
            totalArea,
            organicCount,
            ancestralCount,
            agrarianCount,
        };
    }, [parcels]);

    const farmerFullName = farm.farmer
        ? `${farm.farmer.first_name ?? ''} ${farm.farmer.last_name ?? ''}`.trim() || 'Unnamed Farmer'
        : 'Unassigned';
    const farmerInitials = farm.farmer
        ? `${farm.farmer.first_name?.[0] ?? ''}${farm.farmer.last_name?.[0] ?? ''}`.toUpperCase() || 'FM'
        : 'FM';
    const farmerLocation = [farm.farmer?.barangay, farm.farmer?.municipality_city].filter(Boolean).join(', ');

    const openFarmQr = () => {
        if (!farm.fid) return;
        setQrTarget({
            type: 'farm',
            code: farm.fid,
            label: `Farm ${farm.fid}`,
            url: `${window.location.origin}/farm/profile/${farm.fid}`,
        });
    };

    const openParcelQr = (parcel: FarmParcel, index: number) => {
        if (!parcel.fpid) return;
        setQrTarget({
            type: 'parcel',
            code: parcel.fpid,
            label: `Parcel #${parcel.parcel_number || index + 1}`,
            url: `${window.location.origin}/farm-parcel/profile/${parcel.fpid}`,
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`${farmFid} - Farm Profile`} />

            <div className="flex h-full flex-1 flex-col gap-6 rounded-xl p-4 md:p-6">
                {/* Elevated Page Header & Bento KPI Strip */}
                <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs md:p-6">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="flex items-start gap-3.5">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
                                <LandPlot className="h-6 w-6" aria-hidden="true" />
                            </div>
                            <div className="min-w-0 space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h1 className="font-mono text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                                        {farmFid}
                                    </h1>
                                    <Badge variant="outline" className="rounded-full border-primary/25 bg-primary/5 px-2.5 py-0.5 text-xs font-semibold text-primary">
                                        Farm ID #{farm.id}
                                    </Badge>
                                    <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground tabular-nums">
                                        {stats.parcelCount} {stats.parcelCount === 1 ? 'Parcel' : 'Parcels'}
                                    </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                                    <span className="inline-flex items-center gap-1.5">
                                        <User className="h-3.5 w-3.5 text-primary/70" aria-hidden="true" />
                                        Owner: <span className="font-medium text-foreground">{farmerFullName}</span>
                                    </span>
                                    <span className="inline-flex items-center gap-1.5">
                                        <Calendar className="h-3.5 w-3.5 text-primary/70" aria-hidden="true" />
                                        Registered {new Date(farm.created_at).toLocaleDateString(undefined, {
                                            year: 'numeric',
                                            month: 'short',
                                            day: 'numeric',
                                        })}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <Button variant="outline" size="sm" className="h-9 gap-1.5 rounded-lg" asChild>
                                <Link href="/admin/farms">
                                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                                    <span>Back</span>
                                </Link>
                            </Button>
                            {farm.fid && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={openFarmQr}
                                    className="h-9 gap-1.5 rounded-lg"
                                >
                                    <QrCode className="h-4 w-4" aria-hidden="true" />
                                    <span>Farm QR</span>
                                </Button>
                            )}
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setFarmReportTab('history');
                                    setIsFarmReportOpen(true);
                                }}
                                className="h-9 gap-1.5 rounded-lg"
                            >
                                <History className="h-4 w-4" aria-hidden="true" />
                                <span>History</span>
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setFarmReportTab('config');
                                    setIsFarmReportOpen(true);
                                }}
                                className="h-9 gap-1.5 rounded-lg border-primary/30 text-primary hover:bg-primary/10 hover:text-primary"
                            >
                                <FileText className="h-4 w-4" aria-hidden="true" />
                                <span>Farm Report</span>
                            </Button>
                            {farm.farmer?.id && (
                                <Button
                                    size="sm"
                                    onClick={() => setIsRsbsaModalOpen(true)}
                                    className="h-9 gap-1.5 rounded-lg bg-[#003725] text-white shadow-2xs hover:bg-[#004d34]"
                                >
                                    <FileText className="h-4 w-4" aria-hidden="true" />
                                    <span>RSBSA Form</span>
                                </Button>
                            )}
                        </div>
                    </div>

                    {/* Bento KPI Strip */}
                    <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border/60 pt-5 lg:grid-cols-4">
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Total Parcels</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                                    {stats.parcelCount.toLocaleString()}
                                </p>
                            </div>
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                <LandPlot className="h-5 w-5" aria-hidden="true" />
                            </div>
                        </div>

                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Total Area</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                                    {stats.totalArea.toFixed(2)}{' '}
                                    <span className="text-xs font-medium text-muted-foreground">ha</span>
                                </p>
                            </div>
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                <Ruler className="h-5 w-5" aria-hidden="true" />
                            </div>
                        </div>

                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Organic Parcels</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                                    {stats.organicCount.toLocaleString()}
                                </p>
                            </div>
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-lime-500/10 text-lime-700 dark:text-lime-400">
                                <Leaf className="h-5 w-5" aria-hidden="true" />
                            </div>
                        </div>

                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Ancestral / ARB</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                                    {stats.ancestralCount} / {stats.agrarianCount}
                                </p>
                            </div>
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                <Shield className="h-5 w-5" aria-hidden="true" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main Split Layout */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* Left Sidebar: Farmer Owner & Registry Metadata */}
                    <div className="space-y-5 lg:col-span-4">
                        {/* Farmer Owner Card */}
                        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
                            <div className="flex items-center gap-2.5 border-b border-border/60 bg-muted/20 px-5 py-3.5">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    <User className="h-4 w-4" aria-hidden="true" />
                                </div>
                                <h2 className="text-sm font-bold tracking-tight text-foreground">Farmer Owner</h2>
                            </div>
                            <div className="space-y-4 p-5">
                                <div className="flex items-center gap-3.5">
                                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-bold text-primary ring-1 ring-primary/20">
                                        {farmerInitials}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-bold text-foreground">{farmerFullName}</p>
                                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                            <Badge variant="secondary" className="font-mono text-[10px]">
                                                RSBSA: {farm.farmer?.rsbsa_number || 'Unassigned'}
                                            </Badge>
                                            {farm.farmer?.lfid && (
                                                <Badge variant="outline" className="font-mono text-[10px]">
                                                    {farm.farmer.lfid}
                                                </Badge>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <dl className="space-y-2.5 rounded-xl border border-border/60 bg-muted/25 p-3.5 text-xs">
                                    <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-2">
                                        <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                                            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                                            Contact
                                        </dt>
                                        <dd className="font-medium text-foreground">
                                            {farm.farmer?.contact_number || 'Not provided'}
                                        </dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                        <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                                            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                                            Location
                                        </dt>
                                        <dd className="text-right font-medium text-foreground">
                                            {farmerLocation || 'Not provided'}
                                        </dd>
                                    </div>
                                </dl>

                                {farm.farmer?.id && (
                                    <Button variant="outline" size="sm" className="h-9 w-full gap-1.5 rounded-lg font-medium" asChild>
                                        <Link href={`/admin/farmers/${farm.farmer.id}`}>
                                            <span>View Farmer Profile</span>
                                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                        </Link>
                                    </Button>
                                )}
                            </div>
                        </div>

                        {/* Registry Metadata Card */}
                        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
                            <div className="flex items-center gap-2.5 border-b border-border/60 bg-muted/20 px-5 py-3.5">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    <Calendar className="h-4 w-4" aria-hidden="true" />
                                </div>
                                <h2 className="text-sm font-bold tracking-tight text-foreground">Registry Metadata</h2>
                            </div>
                            <div className="p-5">
                                <dl className="space-y-2.5 text-xs">
                                    <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-2">
                                        <dt className="text-muted-foreground">Farm Identifier (FID)</dt>
                                        <dd className="font-mono font-semibold text-foreground">{farmFid}</dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-2">
                                        <dt className="text-muted-foreground">Internal ID</dt>
                                        <dd className="font-mono font-medium text-foreground">#{farm.id}</dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-2">
                                        <dt className="text-muted-foreground">Created</dt>
                                        <dd className="font-medium text-foreground tabular-nums">
                                            {new Date(farm.created_at).toLocaleDateString()}
                                        </dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                        <dt className="text-muted-foreground">Last Updated</dt>
                                        <dd className="font-medium text-foreground tabular-nums">
                                            {new Date(farm.updated_at).toLocaleDateString()}
                                        </dd>
                                    </div>
                                </dl>
                            </div>
                        </div>
                    </div>

                    {/* Right Content: Farm Parcels Directory */}
                    <div className="lg:col-span-8">
                        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 bg-muted/20 px-5 py-3.5">
                                <div className="flex items-center gap-2.5">
                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                        <MapPin className="h-4 w-4" aria-hidden="true" />
                                    </div>
                                    <div>
                                        <h2 className="text-sm font-bold tracking-tight text-foreground">
                                            Registered Farm Parcels
                                        </h2>
                                        <p className="text-xs text-muted-foreground">
                                            {stats.parcelCount} {stats.parcelCount === 1 ? 'parcel' : 'parcels'} totaling{' '}
                                            {stats.totalArea.toFixed(2)} hectares
                                        </p>
                                    </div>
                                </div>
                                <Badge variant="secondary" className="rounded-full font-semibold tabular-nums">
                                    {stats.parcelCount} Total
                                </Badge>
                            </div>

                            <div className="p-5">
                                {parcels.length > 0 ? (
                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                        {parcels.map((parcel, index) => {
                                            const parcelArea = Number(parcel.total_farm_area ?? parcel.parcel_size ?? 0);
                                            const parcelLoc = [parcel.barangay, parcel.city_municipality].filter(Boolean).join(', ');
                                            return (
                                                <div
                                                    key={parcel.id}
                                                    className="flex flex-col justify-between rounded-2xl border border-border/80 bg-muted/15 p-4 transition-colors hover:border-primary/35 hover:bg-muted/25"
                                                >
                                                    <div>
                                                        <div className="flex items-start justify-between gap-2">
                                                            <div className="min-w-0">
                                                                <h3 className="text-sm font-bold text-foreground">
                                                                    Parcel #{parcel.parcel_number || index + 1}
                                                                </h3>
                                                                {parcel.fpid && (
                                                                    <p className="mt-0.5 font-mono text-[11px] font-medium text-primary">
                                                                        {parcel.fpid}
                                                                    </p>
                                                                )}
                                                            </div>
                                                            <div className="flex items-center gap-1.5">
                                                                <Badge variant="outline" className="rounded-full text-[11px] capitalize">
                                                                    {parcel.farm_type ? parcel.farm_type.replace(/_/g, ' ') : 'Unspecified'}
                                                                </Badge>
                                                                {parcel.fpid && (
                                                                    <Button
                                                                        type="button"
                                                                        variant="outline"
                                                                        size="sm"
                                                                        aria-label={`View QR code for parcel ${parcel.parcel_number || index + 1}`}
                                                                        className="h-7 w-7 rounded-lg bg-background p-0"
                                                                        onClick={() => openParcelQr(parcel, index)}
                                                                    >
                                                                        <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                                                                    </Button>
                                                                )}
                                                            </div>
                                                        </div>

                                                        <div className="mt-3.5 grid grid-cols-2 gap-2.5 rounded-xl border border-border/60 bg-background/80 p-3 text-xs">
                                                            <div>
                                                                <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                                                                    Location
                                                                </span>
                                                                <p className="mt-0.5 font-medium text-foreground">
                                                                    {parcelLoc || 'Not specified'}
                                                                </p>
                                                            </div>
                                                            <div>
                                                                <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                                                                    Area Size
                                                                </span>
                                                                <p className="mt-0.5 font-semibold text-primary tabular-nums">
                                                                    {parcelArea > 0 ? `${parcelArea.toFixed(2)} ha` : '—'}
                                                                </p>
                                                            </div>
                                                            {parcel.ownership_type && (
                                                                <div>
                                                                    <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                                                                        Ownership
                                                                    </span>
                                                                    <p className="mt-0.5 capitalize font-medium text-foreground">
                                                                        {String(parcel.ownership_type).replace(/_/g, ' ')}
                                                                    </p>
                                                                </div>
                                                            )}
                                                            {parcel.ownership_document_type && (
                                                                <div>
                                                                    <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                                                                        Document
                                                                    </span>
                                                                    <p className="mt-0.5 capitalize font-medium text-foreground">
                                                                        {String(parcel.ownership_document_type).replace(/_/g, ' ')}
                                                                    </p>
                                                                </div>
                                                            )}
                                                        </div>

                                                        {(parcel.within_ancestral_domain ||
                                                            parcel.is_agrarian_reform_beneficiary ||
                                                            parcel.is_organic_practitioner) && (
                                                            <div className="mt-3 flex flex-wrap gap-1.5">
                                                                {parcel.is_organic_practitioner && (
                                                                    <Badge variant="secondary" className="rounded-full bg-emerald-500/10 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                                                                        Organic Practitioner
                                                                    </Badge>
                                                                )}
                                                                {parcel.within_ancestral_domain && (
                                                                    <Badge variant="secondary" className="rounded-full bg-amber-500/10 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                                                                        Ancestral Domain
                                                                    </Badge>
                                                                )}
                                                                {parcel.is_agrarian_reform_beneficiary && (
                                                                    <Badge variant="secondary" className="rounded-full bg-sky-500/10 text-[11px] font-medium text-sky-700 dark:text-sky-300">
                                                                        Agrarian Reform
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                        )}

                                                        {parcel.remarks && (
                                                            <p className="mt-3 rounded-lg border border-border/50 bg-background/60 px-3 py-2 text-xs text-muted-foreground">
                                                                <span className="font-semibold text-foreground">Remarks:</span> {parcel.remarks}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center py-14 text-center">
                                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                                            <MapPin className="h-6 w-6" aria-hidden="true" />
                                        </div>
                                        <h3 className="mt-3 text-sm font-semibold text-foreground">
                                            No farm parcels registered yet
                                        </h3>
                                        <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                                            Add farm parcels under the farmer profile to display detailed land area, location, and ownership records.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <FarmReportModal
                open={isFarmReportOpen}
                onOpenChange={setIsFarmReportOpen}
                farmId={farm.id}
                defaultTab={farmReportTab}
            />

            {farm.farmer?.id && (
                <RsbsaFormModal
                    farmerId={farm.farmer.id}
                    open={isRsbsaModalOpen}
                    onOpenChange={setIsRsbsaModalOpen}
                />
            )}

            {/* QR Code Modal (Farm or Parcel) */}
            <Dialog open={qrTarget !== null} onOpenChange={(open) => !open && setQrTarget(null)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <QrCode className="h-5 w-5 text-primary" aria-hidden="true" />
                            {qrTarget?.type === 'farm' ? 'Farm QR Code' : 'Farm Parcel QR Code'}
                        </DialogTitle>
                        <DialogDescription>
                            Scan this QR code to open the public {qrTarget?.type === 'farm' ? 'farm' : 'farm parcel'} profile.
                        </DialogDescription>
                    </DialogHeader>
                    {qrTarget && (
                        <div className="flex flex-col items-center gap-4 py-4">
                            <div className="rounded-xl border border-border bg-white p-5 shadow-xs">
                                <QRCodeSVG value={qrTarget.url} size={232} level="H" />
                            </div>
                            <div className="space-y-1 text-center">
                                <p className="text-base font-bold text-foreground">{qrTarget.label}</p>
                                <p className="font-mono text-xs font-semibold text-primary">
                                    {qrTarget.type === 'farm' ? 'FID' : 'FPID'}: {qrTarget.code}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    Farm FID: {farmFid} • Owner: {farmerFullName}
                                </p>
                            </div>
                            <Button
                                variant="outline"
                                className="w-full gap-2"
                                onClick={() => window.open(qrTarget.url, '_blank', 'noopener,noreferrer')}
                            >
                                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                                Open Public Profile
                            </Button>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
