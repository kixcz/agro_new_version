import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type Farm, type Farmer, type FarmParcel } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    Calendar,
    Camera,
    Compass,
    Crosshair,
    ExternalLink,
    FileText,
    History,
    Image as ImageIcon,
    LandPlot,
    Leaf,
    Loader2,
    LocateFixed,
    MapPin,
    Pencil,
    Phone,
    Plus,
    QrCode,
    Ruler,
    Shield,
    Trash2,
    Upload,
    User,
    X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useMemo, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RsbsaFormModal } from '@/components/rsbsa-form-modal';
import { FarmReportModal } from '@/components/farm-report-modal';
import { FarmerParcelsMap } from '@/components/farmer-parcels-map';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

type ExtendedFarm = Omit<Farm, 'farm_parcels'> & {
    photo_path?: string | null;
    location?: string | null;
    latitude?: number | string | null;
    longitude?: number | string | null;
    farmer: Farmer;
    farm_parcels: ExtendedParcel[];
};

type ExtendedParcel = FarmParcel & {
    photo_path?: string | null;
    location?: string | null;
    latitude?: number | string | null;
    longitude?: number | string | null;
    [key: string]: any;
};

function hasCoordinates(lat?: number | string | null, lng?: number | string | null): boolean {
    return lat !== null && lat !== undefined && lat !== '' && lng !== null && lng !== undefined && lng !== '';
}

function getMapsUrl(lat: number | string, lng: number | string): string {
    return `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}`;
}

export default function FarmProfile() {
    const { farm, errors } = usePage<{
        farm: ExtendedFarm;
        errors: Record<string, string>;
    }>().props;

    const farmFid = farm.fid || `FARM-${farm.id}`;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Farms', href: '/admin/farms' },
        { title: farmFid, href: `/admin/farms/${farm.id}` },
    ];

    const [qrTarget, setQrTarget] = useState<{ type: 'farm' | 'parcel'; code: string; label: string; url: string } | null>(null);
    const [isRsbsaModalOpen, setIsRsbsaModalOpen] = useState(false);
    const [isFarmReportOpen, setIsFarmReportOpen] = useState(false);
    const [farmReportTab, setFarmReportTab] = useState<'config' | 'history'>('config');

    // Edit Farm Photo & Location state
    const [isEditFarmOpen, setIsEditFarmOpen] = useState(false);
    const [farmLocation, setFarmLocation] = useState(farm.location || '');
    const [farmLat, setFarmLat] = useState(farm.latitude != null ? String(farm.latitude) : '');
    const [farmLng, setFarmLng] = useState(farm.longitude != null ? String(farm.longitude) : '');
    const [farmPhotoFile, setFarmPhotoFile] = useState<File | null>(null);
    const [farmPhotoPreview, setFarmPhotoPreview] = useState<string | null>(null);
    const [removeFarmPhoto, setRemoveFarmPhoto] = useState(false);
    const [savingFarm, setSavingFarm] = useState(false);

    // Edit Parcel Photo & Location state
    const [parcelModalOpen, setParcelModalOpen] = useState(false);
    const [editingParcel, setEditingParcel] = useState<ExtendedParcel | null>(null);
    const [parcelNumber, setParcelNumber] = useState('');
    const [parcelArea, setParcelArea] = useState('');
    const [parcelFarmType, setParcelFarmType] = useState('irrigated');
    const [parcelOwnershipType, setParcelOwnershipType] = useState('registered_owner');
    const [parcelLocation, setParcelLocation] = useState('');
    const [parcelBarangay, setParcelBarangay] = useState('');
    const [parcelCity, setParcelCity] = useState('');
    const [parcelLat, setParcelLat] = useState('');
    const [parcelLng, setParcelLng] = useState('');
    const [parcelPhotoFile, setParcelPhotoFile] = useState<File | null>(null);
    const [parcelPhotoPreview, setParcelPhotoPreview] = useState<string | null>(null);
    const [removeParcelPhoto, setRemoveParcelPhoto] = useState(false);
    const [savingParcel, setSavingParcel] = useState(false);

    // Map dynamic pin placement state
    const [placementMode, setPlacementMode] = useState<'idle' | 'farm' | 'parcel'>('idle');
    const [draftPin, setDraftPin] = useState<{ lat: number; lng: number; kind: 'farm' | 'parcel' } | null>(null);

    const [locatingGps, setLocatingGps] = useState(false);

    useEffect(() => {
        if (!farmPhotoFile) {
            setFarmPhotoPreview(null);
            return;
        }
        const url = URL.createObjectURL(farmPhotoFile);
        setFarmPhotoPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [farmPhotoFile]);

    useEffect(() => {
        if (!parcelPhotoFile) {
            setParcelPhotoPreview(null);
            return;
        }
        const url = URL.createObjectURL(parcelPhotoFile);
        setParcelPhotoPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [parcelPhotoFile]);

    const openEditFarmModal = (prefillCoords?: { lat: number; lng: number }) => {
        setFarmLocation(farm.location || '');
        setFarmLat(prefillCoords ? String(prefillCoords.lat) : farm.latitude != null ? String(farm.latitude) : '');
        setFarmLng(prefillCoords ? String(prefillCoords.lng) : farm.longitude != null ? String(farm.longitude) : '');
        setFarmPhotoFile(null);
        setRemoveFarmPhoto(false);
        setIsEditFarmOpen(true);
    };

    const openCreateParcelModal = (prefillCoords?: { lat: number; lng: number }) => {
        setEditingParcel(null);
        setParcelNumber('');
        setParcelArea('');
        setParcelFarmType('irrigated');
        setParcelOwnershipType('registered_owner');
        setParcelLocation('');
        setParcelBarangay(farm.farmer?.barangay || '');
        setParcelCity(farm.farmer?.municipality_city || 'Digos City');
        setParcelLat(prefillCoords ? String(prefillCoords.lat) : '');
        setParcelLng(prefillCoords ? String(prefillCoords.lng) : '');
        setParcelPhotoFile(null);
        setRemoveParcelPhoto(false);
        setParcelModalOpen(true);
    };

    const openEditParcelModal = (parcel: ExtendedParcel) => {
        setEditingParcel(parcel);
        setParcelNumber(parcel.parcel_number || '');
        setParcelArea(
            parcel.total_farm_area != null
                ? String(parcel.total_farm_area)
                : parcel.parcel_size != null
                  ? String(parcel.parcel_size)
                  : '',
        );
        setParcelFarmType(parcel.farm_type || 'irrigated');
        setParcelOwnershipType(parcel.ownership_type || 'registered_owner');
        setParcelLocation(parcel.location || '');
        setParcelBarangay(parcel.barangay || '');
        setParcelCity(parcel.city_municipality || '');
        setParcelLat(parcel.latitude != null ? String(parcel.latitude) : '');
        setParcelLng(parcel.longitude != null ? String(parcel.longitude) : '');
        setParcelPhotoFile(null);
        setRemoveParcelPhoto(false);
        setParcelModalOpen(true);
    };

    const handleMapClick = (lat: number, lng: number) => {
        if (placementMode === 'farm') {
            setDraftPin({ lat, lng, kind: 'farm' });
            setPlacementMode('idle');
            openEditFarmModal({ lat, lng });
        } else if (placementMode === 'parcel') {
            setDraftPin({ lat, lng, kind: 'parcel' });
            setPlacementMode('idle');
            openCreateParcelModal({ lat, lng });
        }
    };

    const handleDeleteParcel = (parcel: ExtendedParcel) => {
        if (!confirm(`Delete parcel ${parcel.fpid || parcel.parcel_number || `#${parcel.id}`}?`)) return;
        router.delete(`/admin/farms/${farm.id}/parcels/${parcel.id}`, { preserveScroll: true });
    };

    const captureCurrentGps = (onResult: (lat: string, lng: string) => void) => {
        if (typeof navigator === 'undefined' || !navigator.geolocation) {
            alert('Geolocation is not supported by your browser.');
            return;
        }
        setLocatingGps(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                onResult(pos.coords.latitude.toFixed(6), pos.coords.longitude.toFixed(6));
                setLocatingGps(false);
            },
            () => {
                setLocatingGps(false);
                alert('Unable to retrieve your current GPS location. Please enter coordinates manually or leave blank.');
            },
            { enableHighAccuracy: true, timeout: 10000 },
        );
    };

    const handleSaveFarmMedia = (e: React.FormEvent) => {
        e.preventDefault();
        const formData = new FormData();
        formData.append('_method', 'PUT');
        formData.append('location', farmLocation.trim());
        formData.append('latitude', farmLat.trim());
        formData.append('longitude', farmLng.trim());
        if (removeFarmPhoto) formData.append('remove_photo', '1');
        if (farmPhotoFile) formData.append('photo', farmPhotoFile);

        setSavingFarm(true);
        router.post(`/admin/farms/${farm.id}`, formData, {
            preserveScroll: true,
            onSuccess: () => {
                setIsEditFarmOpen(false);
                setFarmPhotoFile(null);
                setRemoveFarmPhoto(false);
            },
            onFinish: () => setSavingFarm(false),
        });
    };

    const handleSaveParcelMedia = (e: React.FormEvent) => {
        e.preventDefault();

        const formData = new FormData();
        formData.append('parcel_number', parcelNumber.trim());
        formData.append('total_farm_area', parcelArea.trim());
        formData.append('farm_type', parcelFarmType);
        formData.append('ownership_type', parcelOwnershipType);
        formData.append('location', parcelLocation.trim());
        formData.append('barangay', parcelBarangay.trim());
        formData.append('city_municipality', parcelCity.trim());
        formData.append('latitude', parcelLat.trim());
        formData.append('longitude', parcelLng.trim());
        if (parcelPhotoFile) formData.append('photo', parcelPhotoFile);

        setSavingParcel(true);
        if (editingParcel) {
            formData.append('_method', 'PUT');
            if (removeParcelPhoto) formData.append('remove_photo', '1');
            router.post(`/admin/farms/${farm.id}/parcels/${editingParcel.id}`, formData, {
                preserveScroll: true,
                onSuccess: () => {
                    setParcelModalOpen(false);
                    setEditingParcel(null);
                    setParcelPhotoFile(null);
                    setRemoveParcelPhoto(false);
                    setDraftPin(null);
                },
                onFinish: () => setSavingParcel(false),
            });
        } else {
            router.post(`/admin/farms/${farm.id}/parcels`, formData, {
                preserveScroll: true,
                onSuccess: () => {
                    setParcelModalOpen(false);
                    setParcelPhotoFile(null);
                    setDraftPin(null);
                },
                onFinish: () => setSavingParcel(false),
            });
        }
    };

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

    const openParcelQr = (parcel: ExtendedParcel, index: number) => {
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
                                    {farm.location && (
                                        <span className="inline-flex items-center gap-1.5">
                                            <MapPin className="h-3.5 w-3.5 text-primary/70" aria-hidden="true" />
                                            <span>{farm.location}</span>
                                        </span>
                                    )}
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
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openEditFarmModal()}
                                className="h-9 gap-1.5 rounded-lg"
                            >
                                <Camera className="h-4 w-4" aria-hidden="true" />
                                <span>Photo &amp; Location</span>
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
                    {/* Left Sidebar: Farm Photo & Location, Farmer Owner, Metadata */}
                    <div className="space-y-5 lg:col-span-4">
                        {/* Farm Photo & Location Card */}
                        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
                            <div className="flex items-center justify-between border-b border-border/60 bg-muted/20 px-5 py-3.5">
                                <div className="flex items-center gap-2.5">
                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                        <Camera className="h-4 w-4" aria-hidden="true" />
                                    </div>
                                    <h2 className="text-sm font-bold tracking-tight text-foreground">Farm Photo &amp; Location</h2>
                                </div>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => openEditFarmModal()}
                                    className="h-7 gap-1 rounded-lg px-2 text-xs text-primary hover:bg-primary/10 hover:text-primary"
                                >
                                    <Pencil className="h-3 w-3" aria-hidden="true" />
                                    Edit
                                </Button>
                            </div>

                            <div className="space-y-3.5 p-4">
                                {farm.photo_path ? (
                                    <a
                                        href={`/storage/${farm.photo_path}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="group relative block aspect-[16/10] overflow-hidden rounded-xl border border-border/70 bg-muted/30"
                                    >
                                        <img
                                            src={`/storage/${farm.photo_path}`}
                                            alt={`Farm ${farmFid}`}
                                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                                        />
                                        <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-lg bg-background/85 px-2 py-1 text-[11px] font-medium text-foreground shadow-xs backdrop-blur-xs">
                                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                            Full size
                                        </span>
                                    </a>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => openEditFarmModal()}
                                        className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border/80 bg-muted/20 text-center transition-colors hover:border-primary/50 hover:bg-primary/5"
                                    >
                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                                            <Upload className="h-5 w-5" aria-hidden="true" />
                                        </div>
                                        <p className="text-xs font-semibold text-foreground">Upload Farm Picture</p>
                                        <p className="text-[11px] text-muted-foreground">Click to add farm photo &amp; coordinates</p>
                                    </button>
                                )}

                                <dl className="space-y-2.5 rounded-xl border border-border/60 bg-muted/25 p-3.5 text-xs">
                                    <div className="flex items-start justify-between gap-2 border-b border-border/50 pb-2">
                                        <dt className="inline-flex shrink-0 items-center gap-1.5 text-muted-foreground">
                                            <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                                            Location
                                        </dt>
                                        <dd className="text-right font-medium text-foreground">
                                            {farm.location || <span className="italic text-muted-foreground">Not set</span>}
                                        </dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                        <dt className="inline-flex shrink-0 items-center gap-1.5 text-muted-foreground">
                                            <Compass className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                                            Coordinates
                                        </dt>
                                        <dd className="text-right">
                                            {hasCoordinates(farm.latitude, farm.longitude) ? (
                                                <a
                                                    href={getMapsUrl(farm.latitude!, farm.longitude!)}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1 font-mono font-semibold text-primary hover:underline"
                                                >
                                                    <span>
                                                        {Number(farm.latitude).toFixed(5)}, {Number(farm.longitude).toFixed(5)}
                                                    </span>
                                                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                                </a>
                                            ) : (
                                                <span className="italic text-muted-foreground">Optional (not set)</span>
                                            )}
                                        </dd>
                                    </div>
                                </dl>
                            </div>
                        </div>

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
                                            Address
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

                    {/* Right Content: Interactive Map + Farm Parcels Directory */}
                    <div className="space-y-6 lg:col-span-8">
                        {/* Interactive Farm & Parcels Map Card */}
                        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 bg-muted/20 px-5 py-3.5">
                                <div className="flex items-center gap-2.5">
                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                        <Compass className="h-4 w-4" aria-hidden="true" />
                                    </div>
                                    <div>
                                        <h2 className="text-sm font-bold tracking-tight text-foreground">
                                            Farm &amp; Parcels Location Map
                                        </h2>
                                        <p className="text-xs text-muted-foreground">
                                            Click a marker for details, or drop a pin dynamically to set coordinates
                                        </p>
                                    </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant={placementMode === 'farm' ? 'default' : 'outline'}
                                        className="h-8 gap-1.5 rounded-lg text-xs font-semibold"
                                        onClick={() => setPlacementMode((m) => (m === 'farm' ? 'idle' : 'farm'))}
                                    >
                                        <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>{placementMode === 'farm' ? 'Cancel Pin' : 'Pin Farm'}</span>
                                    </Button>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant={placementMode === 'parcel' ? 'default' : 'outline'}
                                        className="h-8 gap-1.5 rounded-lg text-xs font-semibold"
                                        onClick={() => setPlacementMode((m) => (m === 'parcel' ? 'idle' : 'parcel'))}
                                    >
                                        <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>{placementMode === 'parcel' ? 'Cancel Pin' : 'Drop Parcel Pin'}</span>
                                    </Button>
                                </div>
                            </div>
                            <div className="p-4">
                                <FarmerParcelsMap
                                    farms={[farm]}
                                    heightClassName="h-[320px]"
                                    placementMode={placementMode}
                                    onMapClick={handleMapClick}
                                    onCancelPlacement={() => setPlacementMode('idle')}
                                    draftPin={draftPin}
                                />
                            </div>
                        </div>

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
                                <div className="flex items-center gap-2">
                                    <Badge variant="secondary" className="rounded-full font-semibold tabular-nums">
                                        {stats.parcelCount} Total
                                    </Badge>
                                    <Button
                                        type="button"
                                        size="sm"
                                        className="h-8 gap-1.5 rounded-lg text-xs font-semibold"
                                        onClick={() => openCreateParcelModal()}
                                    >
                                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                        Add Parcel
                                    </Button>
                                </div>
                            </div>

                            <div className="p-5">
                                {parcels.length > 0 ? (
                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                        {parcels.map((parcel, index) => {
                                            const parcelArea = Number(parcel.total_farm_area ?? parcel.parcel_size ?? 0);
                                            const parcelLoc = [parcel.location, parcel.barangay, parcel.city_municipality]
                                                .filter(Boolean)
                                                .join(', ');
                                            const parcelHasGps = hasCoordinates(parcel.latitude, parcel.longitude);

                                            return (
                                                <div
                                                    key={parcel.id}
                                                    className="flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-card transition-colors hover:border-primary/40"
                                                >
                                                    {/* Parcel Photo Header */}
                                                    <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-border/60 bg-muted/30">
                                                        {parcel.photo_path ? (
                                                            <a
                                                                href={`/storage/${parcel.photo_path}`}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="block h-full w-full"
                                                            >
                                                                <img
                                                                    src={`/storage/${parcel.photo_path}`}
                                                                    alt={`Parcel #${parcel.parcel_number || index + 1}`}
                                                                    loading="lazy"
                                                                    className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                                                                />
                                                            </a>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                onClick={() => openEditParcelModal(parcel)}
                                                                className="flex h-full w-full flex-col items-center justify-center gap-1 text-muted-foreground/70 transition-colors hover:bg-primary/5 hover:text-primary"
                                                            >
                                                                <ImageIcon className="h-6 w-6" aria-hidden="true" />
                                                                <span className="text-[11px] font-medium">Add parcel photo</span>
                                                            </button>
                                                        )}

                                                        <div className="absolute right-2 top-2 flex items-center gap-1.5">
                                                            <Button
                                                                type="button"
                                                                variant="secondary"
                                                                size="sm"
                                                                onClick={() => openEditParcelModal(parcel)}
                                                                className="h-7 gap-1 rounded-lg bg-background/90 px-2 text-[11px] font-medium shadow-xs backdrop-blur-xs hover:bg-background"
                                                            >
                                                                <Camera className="h-3 w-3 text-primary" aria-hidden="true" />
                                                                Edit
                                                            </Button>
                                                            {parcel.fpid && (
                                                                <Button
                                                                    type="button"
                                                                    variant="secondary"
                                                                    size="sm"
                                                                    aria-label={`View QR code for parcel ${parcel.parcel_number || index + 1}`}
                                                                    className="h-7 w-7 rounded-lg bg-background/90 p-0 shadow-xs backdrop-blur-xs hover:bg-background"
                                                                    onClick={() => openParcelQr(parcel, index)}
                                                                >
                                                                    <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                                                                </Button>
                                                            )}
                                                            <Button
                                                                type="button"
                                                                variant="secondary"
                                                                size="sm"
                                                                aria-label={`Delete parcel ${parcel.parcel_number || index + 1}`}
                                                                className="h-7 w-7 rounded-lg bg-background/90 p-0 text-destructive shadow-xs backdrop-blur-xs hover:bg-destructive/10"
                                                                onClick={() => handleDeleteParcel(parcel)}
                                                            >
                                                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                                            </Button>
                                                        </div>
                                                    </div>

                                                    {/* Parcel Details */}
                                                    <div className="flex flex-1 flex-col p-4">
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
                                                            <Badge variant="outline" className="rounded-full text-[11px] capitalize">
                                                                {parcel.farm_type ? parcel.farm_type.replace(/_/g, ' ') : 'Unspecified'}
                                                            </Badge>
                                                        </div>

                                                        <div className="mt-3 grid grid-cols-2 gap-2.5 rounded-xl border border-border/60 bg-muted/25 p-3 text-xs">
                                                            <div className="col-span-2">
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
                                                            <div>
                                                                <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                                                                    GPS (Lat, Lng)
                                                                </span>
                                                                <p className="mt-0.5">
                                                                    {parcelHasGps ? (
                                                                        <a
                                                                            href={getMapsUrl(parcel.latitude!, parcel.longitude!)}
                                                                            target="_blank"
                                                                            rel="noopener noreferrer"
                                                                            className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-primary hover:underline"
                                                                        >
                                                                            <span>
                                                                                {Number(parcel.latitude).toFixed(4)}, {Number(parcel.longitude).toFixed(4)}
                                                                            </span>
                                                                            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                                                                        </a>
                                                                    ) : (
                                                                        <span className="text-[11px] italic text-muted-foreground">Optional</span>
                                                                    )}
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
                                                            <p className="mt-3 rounded-lg border border-border/50 bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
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
                                            Add farm parcels under the farmer profile to display detailed land area, photos, location, and ownership records.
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

            {/* Edit Farm Photo & Location Modal */}
            <Dialog open={isEditFarmOpen} onOpenChange={setIsEditFarmOpen}>
                <DialogContent className="flex max-h-[90vh] max-w-lg flex-col gap-0 overflow-hidden p-0">
                    <DialogHeader className="border-b border-border/70 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent px-6 py-4 text-left">
                        <DialogTitle className="flex items-center gap-2 text-base font-bold">
                            <Camera className="h-5 w-5 text-primary" aria-hidden="true" />
                            Update Farm Photo &amp; Location
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            Manage picture and geographic location for <span className="font-mono font-semibold text-foreground">{farmFid}</span>.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSaveFarmMedia} className="flex flex-1 flex-col overflow-hidden">
                        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
                            {/* Photo Upload */}
                            <div className="space-y-1.5">
                                <Label htmlFor="farm_photo_input" className="text-xs font-medium">
                                    Farm Picture
                                </Label>
                                <div className="rounded-xl border border-dashed border-border/80 bg-muted/20 p-3.5">
                                    {farmPhotoPreview ? (
                                        <div className="relative overflow-hidden rounded-lg border border-border/60 bg-background">
                                            <img src={farmPhotoPreview} alt="New farm preview" className="mx-auto max-h-44 w-full object-contain" />
                                            <Button
                                                type="button"
                                                variant="destructive"
                                                size="icon"
                                                className="absolute right-2 top-2 h-7 w-7 rounded-full"
                                                onClick={() => setFarmPhotoFile(null)}
                                            >
                                                <X className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    ) : farm.photo_path && !removeFarmPhoto ? (
                                        <div className="space-y-2.5">
                                            <div className="overflow-hidden rounded-lg border border-border/60 bg-background">
                                                <img src={`/storage/${farm.photo_path}`} alt="Current farm" className="mx-auto max-h-40 w-full object-contain" />
                                            </div>
                                            <div className="flex items-center justify-center gap-2">
                                                <label
                                                    htmlFor="farm_photo_input"
                                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted"
                                                >
                                                    <Upload className="h-3.5 w-3.5 text-primary" />
                                                    Replace Photo
                                                </label>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-7 gap-1 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                    onClick={() => setRemoveFarmPhoto(true)}
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                    Remove
                                                </Button>
                                            </div>
                                        </div>
                                    ) : (
                                        <label
                                            htmlFor="farm_photo_input"
                                            className="flex cursor-pointer flex-col items-center justify-center gap-1.5 py-4 text-center"
                                        >
                                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                                                <Upload className="h-5 w-5" />
                                            </div>
                                            <p className="text-xs font-semibold text-foreground">Click to upload farm photo</p>
                                            <p className="text-[11px] text-muted-foreground">JPG, PNG, or WEBP up to 5MB</p>
                                        </label>
                                    )}
                                    <Input
                                        id="farm_photo_input"
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => {
                                            setFarmPhotoFile(e.target.files?.[0] || null);
                                            setRemoveFarmPhoto(false);
                                        }}
                                        className="sr-only"
                                    />
                                </div>
                                {errors.photo && <p className="text-xs text-destructive">{errors.photo}</p>}
                            </div>

                            {/* Location */}
                            <div className="space-y-1.5">
                                <Label htmlFor="farm_location_input" className="text-xs font-medium">
                                    Location / Address
                                </Label>
                                <Input
                                    id="farm_location_input"
                                    value={farmLocation}
                                    onChange={(e) => setFarmLocation(e.target.value)}
                                    placeholder="e.g., Purok 4, Brgy. Kapatagan, Digos City"
                                    className="h-10"
                                />
                                {errors.location && <p className="text-xs text-destructive">{errors.location}</p>}
                            </div>

                            {/* Optional Lat/Long */}
                            <div className="space-y-2 rounded-xl border border-border/70 bg-muted/20 p-3.5">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-foreground">
                                        GPS Coordinates <span className="font-normal text-muted-foreground">(Optional)</span>
                                    </span>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={locatingGps}
                                        onClick={() =>
                                            captureCurrentGps((lat, lng) => {
                                                setFarmLat(lat);
                                                setFarmLng(lng);
                                            })
                                        }
                                        className="h-7 gap-1.5 rounded-lg bg-background px-2.5 text-[11px]"
                                    >
                                        {locatingGps ? (
                                            <Loader2 className="h-3 w-3 animate-spin" />
                                        ) : (
                                            <LocateFixed className="h-3 w-3 text-primary" />
                                        )}
                                        Use Current GPS
                                    </Button>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1">
                                        <Label htmlFor="farm_lat_input" className="text-[11px] text-muted-foreground">
                                            Latitude
                                        </Label>
                                        <Input
                                            id="farm_lat_input"
                                            type="number"
                                            step="any"
                                            value={farmLat}
                                            onChange={(e) => setFarmLat(e.target.value)}
                                            placeholder="e.g., 6.7497"
                                            className="h-9 bg-background font-mono text-xs"
                                        />
                                        {errors.latitude && <p className="text-xs text-destructive">{errors.latitude}</p>}
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor="farm_lng_input" className="text-[11px] text-muted-foreground">
                                            Longitude
                                        </Label>
                                        <Input
                                            id="farm_lng_input"
                                            type="number"
                                            step="any"
                                            value={farmLng}
                                            onChange={(e) => setFarmLng(e.target.value)}
                                            placeholder="e.g., 125.3572"
                                            className="h-9 bg-background font-mono text-xs"
                                        />
                                        {errors.longitude && <p className="text-xs text-destructive">{errors.longitude}</p>}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <DialogFooter className="border-t border-border/70 bg-muted/20 px-6 py-3.5">
                            <Button type="button" variant="outline" onClick={() => setIsEditFarmOpen(false)} disabled={savingFarm}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={savingFarm} className="gap-2">
                                {savingFarm && <Loader2 className="h-4 w-4 animate-spin" />}
                                Save Changes
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Add / Edit Parcel Photo & Location Modal */}
            <Dialog
                open={parcelModalOpen}
                onOpenChange={(open) => {
                    setParcelModalOpen(open);
                    if (!open) {
                        setEditingParcel(null);
                        setDraftPin(null);
                    }
                }}
            >
                <DialogContent className="flex max-h-[90vh] max-w-lg flex-col gap-0 overflow-hidden p-0">
                    <DialogHeader className="border-b border-border/70 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent px-6 py-4 text-left">
                        <DialogTitle className="flex items-center gap-2 text-base font-bold">
                            <Camera className="h-5 w-5 text-primary" aria-hidden="true" />
                            {editingParcel ? 'Update Parcel Photo & Location' : 'Add New Farm Parcel'}
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            {editingParcel ? (
                                editingParcel.fpid ? (
                                    <span className="font-mono font-semibold text-foreground">{editingParcel.fpid}</span>
                                ) : (
                                    `Parcel #${editingParcel.parcel_number || editingParcel.id}`
                                )
                            ) : (
                                `Create a new parcel under ${farmFid}`
                            )}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSaveParcelMedia} className="flex flex-1 flex-col overflow-hidden">
                        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="parcel_num_input" className="text-xs font-medium">Parcel Label</Label>
                                    <Input
                                        id="parcel_num_input"
                                        value={parcelNumber}
                                        onChange={(e) => setParcelNumber(e.target.value)}
                                        placeholder="e.g., Parcel 1"
                                        className="h-9"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="parcel_area_input" className="text-xs font-medium">Area (ha)</Label>
                                    <Input
                                        id="parcel_area_input"
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={parcelArea}
                                        onChange={(e) => setParcelArea(e.target.value)}
                                        placeholder="e.g., 2.50"
                                        className="h-9"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="parcel_farm_type_input" className="text-xs font-medium">Farm Type</Label>
                                    <Select value={parcelFarmType} onValueChange={setParcelFarmType}>
                                        <SelectTrigger id="parcel_farm_type_input" className="h-9 text-xs">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="irrigated">Irrigated</SelectItem>
                                            <SelectItem value="rainfed_upland">Rainfed Upland</SelectItem>
                                            <SelectItem value="rainfed_lowland">Rainfed Lowland</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="parcel_own_type_input" className="text-xs font-medium">Ownership</Label>
                                    <Select value={parcelOwnershipType} onValueChange={setParcelOwnershipType}>
                                        <SelectTrigger id="parcel_own_type_input" className="h-9 text-xs">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="registered_owner">Registered Owner</SelectItem>
                                            <SelectItem value="tenant">Tenant</SelectItem>
                                            <SelectItem value="lessee">Lessee</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            {/* Parcel Photo Upload */}
                            <div className="space-y-1.5">
                                <Label htmlFor="parcel_photo_input" className="text-xs font-medium">
                                    Parcel Picture
                                </Label>
                                <div className="rounded-xl border border-dashed border-border/80 bg-muted/20 p-3.5">
                                    {parcelPhotoPreview ? (
                                        <div className="relative overflow-hidden rounded-lg border border-border/60 bg-background">
                                            <img src={parcelPhotoPreview} alt="New parcel preview" className="mx-auto max-h-44 w-full object-contain" />
                                            <Button
                                                type="button"
                                                variant="destructive"
                                                size="icon"
                                                className="absolute right-2 top-2 h-7 w-7 rounded-full"
                                                onClick={() => setParcelPhotoFile(null)}
                                            >
                                                <X className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    ) : editingParcel?.photo_path && !removeParcelPhoto ? (
                                        <div className="space-y-2.5">
                                            <div className="overflow-hidden rounded-lg border border-border/60 bg-background">
                                                <img
                                                    src={`/storage/${editingParcel.photo_path}`}
                                                    alt="Current parcel"
                                                    className="mx-auto max-h-40 w-full object-contain"
                                                />
                                            </div>
                                            <div className="flex items-center justify-center gap-2">
                                                <label
                                                    htmlFor="parcel_photo_input"
                                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted"
                                                >
                                                    <Upload className="h-3.5 w-3.5 text-primary" />
                                                    Replace Photo
                                                </label>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-7 gap-1 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                    onClick={() => setRemoveParcelPhoto(true)}
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                    Remove
                                                </Button>
                                            </div>
                                        </div>
                                    ) : (
                                        <label
                                            htmlFor="parcel_photo_input"
                                            className="flex cursor-pointer flex-col items-center justify-center gap-1.5 py-4 text-center"
                                        >
                                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                                                <Upload className="h-5 w-5" />
                                            </div>
                                            <p className="text-xs font-semibold text-foreground">Click to upload parcel photo</p>
                                            <p className="text-[11px] text-muted-foreground">JPG, PNG, or WEBP up to 5MB</p>
                                        </label>
                                    )}
                                    <Input
                                        id="parcel_photo_input"
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => {
                                            setParcelPhotoFile(e.target.files?.[0] || null);
                                            setRemoveParcelPhoto(false);
                                        }}
                                        className="sr-only"
                                    />
                                </div>
                            </div>

                            {/* Location / Sitio / Landmark */}
                            <div className="space-y-1.5">
                                <Label htmlFor="parcel_location_input" className="text-xs font-medium">
                                    Specific Location / Purok / Landmark
                                </Label>
                                <Input
                                    id="parcel_location_input"
                                    value={parcelLocation}
                                    onChange={(e) => setParcelLocation(e.target.value)}
                                    placeholder="e.g., Sitio Upper, near irrigation canal"
                                    className="h-9"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="parcel_barangay_input" className="text-xs font-medium">
                                        Barangay
                                    </Label>
                                    <Input
                                        id="parcel_barangay_input"
                                        value={parcelBarangay}
                                        onChange={(e) => setParcelBarangay(e.target.value)}
                                        placeholder="Barangay"
                                        className="h-9"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="parcel_city_input" className="text-xs font-medium">
                                        City / Municipality
                                    </Label>
                                    <Input
                                        id="parcel_city_input"
                                        value={parcelCity}
                                        onChange={(e) => setParcelCity(e.target.value)}
                                        placeholder="City / Municipality"
                                        className="h-9"
                                    />
                                </div>
                            </div>

                            {/* Optional Lat/Long */}
                            <div className="space-y-2 rounded-xl border border-border/70 bg-muted/20 p-3.5">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-foreground">
                                        GPS Coordinates <span className="font-normal text-muted-foreground">(Optional)</span>
                                    </span>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={locatingGps}
                                        onClick={() =>
                                            captureCurrentGps((lat, lng) => {
                                                setParcelLat(lat);
                                                setParcelLng(lng);
                                            })
                                        }
                                        className="h-7 gap-1.5 rounded-lg bg-background px-2.5 text-[11px]"
                                    >
                                        {locatingGps ? (
                                            <Loader2 className="h-3 w-3 animate-spin" />
                                        ) : (
                                            <LocateFixed className="h-3 w-3 text-primary" />
                                        )}
                                        Use Current GPS
                                    </Button>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1">
                                        <Label htmlFor="parcel_lat_input" className="text-[11px] text-muted-foreground">
                                            Latitude
                                        </Label>
                                        <Input
                                            id="parcel_lat_input"
                                            type="number"
                                            step="any"
                                            value={parcelLat}
                                            onChange={(e) => setParcelLat(e.target.value)}
                                            placeholder="e.g., 6.7497"
                                            className="h-9 bg-background font-mono text-xs"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor="parcel_lng_input" className="text-[11px] text-muted-foreground">
                                            Longitude
                                        </Label>
                                        <Input
                                            id="parcel_lng_input"
                                            type="number"
                                            step="any"
                                            value={parcelLng}
                                            onChange={(e) => setParcelLng(e.target.value)}
                                            placeholder="e.g., 125.3572"
                                            className="h-9 bg-background font-mono text-xs"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <DialogFooter className="border-t border-border/70 bg-muted/20 px-6 py-3.5">
                            <Button type="button" variant="outline" onClick={() => setParcelModalOpen(false)} disabled={savingParcel}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={savingParcel} className="gap-2">
                                {savingParcel && <Loader2 className="h-4 w-4 animate-spin" />}
                                {editingParcel ? 'Save Parcel' : 'Add Parcel'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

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
