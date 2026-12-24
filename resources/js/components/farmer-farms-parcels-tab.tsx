import { Link, router } from '@inertiajs/react';
import {
    Camera,
    Compass,
    Crosshair,
    ExternalLink,
    Image as ImageIcon,
    LandPlot,
    Loader2,
    LocateFixed,
    MapPin,
    Pencil,
    Plus,
    Trash2,
    Upload,
    X,
} from 'lucide-react';
import { useEffect, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { FarmerParcelsMap } from '@/components/farmer-parcels-map';

interface FarmerFarmsParcelsTabProps {
    farmerId: number;
    farmerName: string;
    defaultBarangay?: string;
    defaultMunicipality?: string;
    farms: any[];
}

function hasGps(lat?: unknown, lng?: unknown): boolean {
    return lat !== null && lat !== undefined && lat !== '' && lng !== null && lng !== undefined && lng !== '';
}

function capWords(s?: string | null): string {
    if (!s) return '—';
    return s.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
}

export function FarmerFarmsParcelsTab({
    farmerId,
    farmerName,
    defaultBarangay = '',
    defaultMunicipality = 'Digos City',
    farms,
}: FarmerFarmsParcelsTabProps) {
    const [placementMode, setPlacementMode] = useState<'idle' | 'farm' | 'parcel'>('idle');
    const [draftPin, setDraftPin] = useState<{ lat: number; lng: number; kind: 'farm' | 'parcel' } | null>(null);
    const [locatingGps, setLocatingGps] = useState(false);

    // Farm Modal State (Create or Edit)
    const [farmModalOpen, setFarmModalOpen] = useState(false);
    const [editingFarm, setEditingFarm] = useState<any | null>(null);
    const [farmLocation, setFarmLocation] = useState('');
    const [farmLat, setFarmLat] = useState('');
    const [farmLng, setFarmLng] = useState('');
    const [farmPhoto, setFarmPhoto] = useState<File | null>(null);
    const [farmPhotoPreview, setFarmPhotoPreview] = useState<string | null>(null);
    const [removeFarmPhoto, setRemoveFarmPhoto] = useState(false);
    const [savingFarm, setSavingFarm] = useState(false);

    // Parcel Modal State (Create or Edit)
    const [parcelModalOpen, setParcelModalOpen] = useState(false);
    const [editingParcel, setEditingParcel] = useState<any | null>(null);
    const [parcelFarmId, setParcelFarmId] = useState<string>('');
    const [parcelNumber, setParcelNumber] = useState('');
    const [parcelLocation, setParcelLocation] = useState('');
    const [parcelBarangay, setParcelBarangay] = useState('');
    const [parcelCity, setParcelCity] = useState('');
    const [parcelArea, setParcelArea] = useState('');
    const [parcelFarmType, setParcelFarmType] = useState('irrigated');
    const [parcelOwnershipType, setParcelOwnershipType] = useState('registered_owner');
    const [parcelDocType, setParcelDocType] = useState('');
    const [parcelOrganic, setParcelOrganic] = useState(false);
    const [parcelAncestral, setParcelAncestral] = useState(false);
    const [parcelArb, setParcelArb] = useState(false);
    const [parcelRemarks, setParcelRemarks] = useState('');
    const [parcelLat, setParcelLat] = useState('');
    const [parcelLng, setParcelLng] = useState('');
    const [parcelPhoto, setParcelPhoto] = useState<File | null>(null);
    const [parcelPhotoPreview, setParcelPhotoPreview] = useState<string | null>(null);
    const [removeParcelPhoto, setRemoveParcelPhoto] = useState(false);
    const [savingParcel, setSavingParcel] = useState(false);

    useEffect(() => {
        if (!farmPhoto) {
            setFarmPhotoPreview(null);
            return;
        }
        const url = URL.createObjectURL(farmPhoto);
        setFarmPhotoPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [farmPhoto]);

    useEffect(() => {
        if (!parcelPhoto) {
            setParcelPhotoPreview(null);
            return;
        }
        const url = URL.createObjectURL(parcelPhoto);
        setParcelPhotoPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [parcelPhoto]);

    const openCreateFarmModal = (prefillCoords?: { lat: number; lng: number }) => {
        setEditingFarm(null);
        setFarmLocation(defaultBarangay ? `Brgy. ${defaultBarangay}, ${defaultMunicipality}` : '');
        setFarmLat(prefillCoords ? String(prefillCoords.lat) : '');
        setFarmLng(prefillCoords ? String(prefillCoords.lng) : '');
        setFarmPhoto(null);
        setRemoveFarmPhoto(false);
        setFarmModalOpen(true);
    };

    const openEditFarmModal = (farm: any) => {
        setEditingFarm(farm);
        setFarmLocation(farm.location || '');
        setFarmLat(farm.latitude != null ? String(farm.latitude) : '');
        setFarmLng(farm.longitude != null ? String(farm.longitude) : '');
        setFarmPhoto(null);
        setRemoveFarmPhoto(false);
        setFarmModalOpen(true);
    };

    const openCreateParcelModal = (targetFarmId?: number, prefillCoords?: { lat: number; lng: number }) => {
        const chosenFarmId = targetFarmId ?? farms[0]?.id;
        setEditingParcel(null);
        setParcelFarmId(chosenFarmId ? String(chosenFarmId) : '');
        setParcelNumber('');
        setParcelLocation('');
        setParcelBarangay(defaultBarangay);
        setParcelCity(defaultMunicipality);
        setParcelArea('');
        setParcelFarmType('irrigated');
        setParcelOwnershipType('registered_owner');
        setParcelDocType('');
        setParcelOrganic(false);
        setParcelAncestral(false);
        setParcelArb(false);
        setParcelRemarks('');
        setParcelLat(prefillCoords ? String(prefillCoords.lat) : '');
        setParcelLng(prefillCoords ? String(prefillCoords.lng) : '');
        setParcelPhoto(null);
        setRemoveParcelPhoto(false);
        setParcelModalOpen(true);
    };

    const openEditParcelModal = (farm: any, parcel: any) => {
        setEditingParcel(parcel);
        setParcelFarmId(String(farm.id));
        setParcelNumber(parcel.parcel_number || '');
        setParcelLocation(parcel.location || '');
        setParcelBarangay(parcel.barangay || '');
        setParcelCity(parcel.city_municipality || '');
        setParcelArea(
            parcel.total_farm_area != null
                ? String(parcel.total_farm_area)
                : parcel.parcel_size != null
                  ? String(parcel.parcel_size)
                  : '',
        );
        setParcelFarmType(parcel.farm_type || 'irrigated');
        setParcelOwnershipType(parcel.ownership_type || 'registered_owner');
        setParcelDocType(parcel.ownership_document_type || '');
        setParcelOrganic(Boolean(parcel.is_organic_practitioner));
        setParcelAncestral(Boolean(parcel.within_ancestral_domain));
        setParcelArb(Boolean(parcel.is_agrarian_reform_beneficiary));
        setParcelRemarks(parcel.remarks || '');
        setParcelLat(parcel.latitude != null ? String(parcel.latitude) : '');
        setParcelLng(parcel.longitude != null ? String(parcel.longitude) : '');
        setParcelPhoto(null);
        setRemoveParcelPhoto(false);
        setParcelModalOpen(true);
    };

    const handleMapClick = (lat: number, lng: number) => {
        if (placementMode === 'farm') {
            setDraftPin({ lat, lng, kind: 'farm' });
            setPlacementMode('idle');
            openCreateFarmModal({ lat, lng });
        } else if (placementMode === 'parcel') {
            setDraftPin({ lat, lng, kind: 'parcel' });
            setPlacementMode('idle');
            openCreateParcelModal(farms[0]?.id, { lat, lng });
        }
    };

    const captureGps = (onResult: (lat: string, lng: string) => void) => {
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
                alert('Unable to retrieve GPS location. Please click on the map or enter coordinates manually.');
            },
            { enableHighAccuracy: true, timeout: 10000 },
        );
    };

    const handleSaveFarm = (e: React.FormEvent) => {
        e.preventDefault();
        const formData = new FormData();
        formData.append('location', farmLocation.trim());
        formData.append('latitude', farmLat.trim());
        formData.append('longitude', farmLng.trim());
        if (farmPhoto) formData.append('photo', farmPhoto);

        setSavingFarm(true);
        if (editingFarm) {
            formData.append('_method', 'PUT');
            if (removeFarmPhoto) formData.append('remove_photo', '1');
            router.post(`/admin/farms/${editingFarm.id}`, formData, {
                preserveScroll: true,
                onSuccess: () => {
                    setFarmModalOpen(false);
                    setDraftPin(null);
                },
                onFinish: () => setSavingFarm(false),
            });
        } else {
            router.post(route('admin.farmers.farms.store', farmerId), formData, {
                preserveScroll: true,
                onSuccess: () => {
                    setFarmModalOpen(false);
                    setDraftPin(null);
                },
                onFinish: () => setSavingFarm(false),
            });
        }
    };

    const handleDeleteFarm = (farm: any) => {
        if (!confirm(`Delete farm ${farm.fid || `#${farm.id}`} and all its parcels?`)) return;
        router.delete(route('admin.farms.destroy', farm.id), { preserveScroll: true });
    };

    const handleSaveParcel = (e: React.FormEvent) => {
        e.preventDefault();
        if (!parcelFarmId) return;

        const formData = new FormData();
        formData.append('parcel_number', parcelNumber.trim());
        formData.append('location', parcelLocation.trim());
        formData.append('barangay', parcelBarangay.trim());
        formData.append('city_municipality', parcelCity.trim());
        formData.append('total_farm_area', parcelArea.trim());
        formData.append('farm_type', parcelFarmType);
        formData.append('ownership_type', parcelOwnershipType);
        formData.append('ownership_document_type', parcelDocType.trim());
        formData.append('is_organic_practitioner', parcelOrganic ? '1' : '0');
        formData.append('within_ancestral_domain', parcelAncestral ? '1' : '0');
        formData.append('is_agrarian_reform_beneficiary', parcelArb ? '1' : '0');
        formData.append('remarks', parcelRemarks.trim());
        formData.append('latitude', parcelLat.trim());
        formData.append('longitude', parcelLng.trim());
        if (parcelPhoto) formData.append('photo', parcelPhoto);

        setSavingParcel(true);
        if (editingParcel) {
            formData.append('_method', 'PUT');
            if (removeParcelPhoto) formData.append('remove_photo', '1');
            router.post(
                route('admin.farms.parcels.update', { farm: parcelFarmId, parcel: editingParcel.id }),
                formData,
                {
                    preserveScroll: true,
                    onSuccess: () => {
                        setParcelModalOpen(false);
                        setDraftPin(null);
                    },
                    onFinish: () => setSavingParcel(false),
                },
            );
        } else {
            router.post(route('admin.farms.parcels.store', parcelFarmId), formData, {
                preserveScroll: true,
                onSuccess: () => {
                    setParcelModalOpen(false);
                    setDraftPin(null);
                },
                onFinish: () => setSavingParcel(false),
            });
        }
    };

    const handleDeleteParcel = (farm: any, parcel: any) => {
        if (!confirm(`Delete parcel ${parcel.fpid || parcel.parcel_number || `#${parcel.id}`}?`)) return;
        router.delete(route('admin.farms.parcels.destroy', { farm: farm.id, parcel: parcel.id }), {
            preserveScroll: true,
        });
    };

    return (
        <div className="space-y-5">
            {/* Interactive Farm & Parcels Location Map Card */}
            <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
                <div className="flex flex-col gap-3 border-b border-border/60 bg-muted/20 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
                            <MapPin className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div>
                            <h2 className="text-base font-bold text-foreground">Farm &amp; Parcels Location Map</h2>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                View all pinned farms and parcels, or drop a new marker directly on the map.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            size="sm"
                            variant={placementMode === 'farm' ? 'default' : 'outline'}
                            className="h-8 gap-1.5 rounded-lg text-xs font-semibold"
                            onClick={() => setPlacementMode((m) => (m === 'farm' ? 'idle' : 'farm'))}
                        >
                            <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{placementMode === 'farm' ? 'Cancel Pin' : 'Drop Farm Pin'}</span>
                        </Button>
                        {farms.length > 0 && (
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
                        )}
                        <Button
                            type="button"
                            size="sm"
                            className="h-8 gap-1.5 rounded-lg text-xs font-semibold shadow-2xs"
                            onClick={() => openCreateFarmModal()}
                        >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Add Farm</span>
                        </Button>
                    </div>
                </div>

                <div className="p-4">
                    <FarmerParcelsMap
                        farms={farms}
                        heightClassName="h-[360px]"
                        placementMode={placementMode}
                        onMapClick={handleMapClick}
                        onCancelPlacement={() => setPlacementMode('idle')}
                        draftPin={draftPin}
                    />
                </div>
            </div>

            {/* Farms & Parcels Directory */}
            <div className="space-y-4">
                {farms.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card py-14 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                            <LandPlot className="h-6 w-6" aria-hidden="true" />
                        </div>
                        <h3 className="mt-3 text-sm font-semibold text-foreground">No farms registered yet</h3>
                        <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                            Add a farm manually or click &ldquo;Drop Farm Pin&rdquo; on the map above to pin a new farm for {farmerName}.
                        </p>
                        <Button type="button" size="sm" className="mt-4 gap-1.5" onClick={() => openCreateFarmModal()}>
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Add First Farm
                        </Button>
                    </div>
                ) : (
                    farms.map((farm: any, fi: number) => {
                        const parcels = farm.farm_parcels || farm.farmParcels || [];
                        const farmFid = farm.fid || `FARM-${farm.id}`;
                        const farmArea = parcels.reduce(
                            (sum: number, p: any) => sum + (Number(p.total_farm_area ?? p.parcel_size ?? 0) || 0),
                            0,
                        );
                        return (
                            <div
                                key={farm.id || fi}
                                className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs"
                            >
                                {/* Farm Header */}
                                <div className="flex flex-col gap-3 border-b border-border/60 bg-muted/20 p-4 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex items-center gap-3">
                                        {farm.photo_path ? (
                                            <a
                                                href={`/storage/${farm.photo_path}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-border/70 bg-muted"
                                            >
                                                <img
                                                    src={`/storage/${farm.photo_path}`}
                                                    alt={farmFid}
                                                    className="h-full w-full object-cover"
                                                />
                                            </a>
                                        ) : (
                                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
                                                <LandPlot className="h-5 w-5" aria-hidden="true" />
                                            </div>
                                        )}
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Link
                                                    href={`/admin/farms/${farm.id}`}
                                                    className="font-mono text-sm font-bold text-foreground hover:text-primary hover:underline"
                                                >
                                                    {farmFid}
                                                </Link>
                                                <Badge variant="secondary" className="rounded-full text-[11px] font-semibold">
                                                    {parcels.length} {parcels.length === 1 ? 'parcel' : 'parcels'} • {farmArea.toFixed(2)} ha
                                                </Badge>
                                            </div>
                                            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                                                {farm.location && (
                                                    <span className="inline-flex items-center gap-1">
                                                        <MapPin className="h-3 w-3 text-primary/70" aria-hidden="true" />
                                                        {farm.location}
                                                    </span>
                                                )}
                                                {hasGps(farm.latitude, farm.longitude) && (
                                                    <a
                                                        href={`https://www.google.com/maps?q=${farm.latitude},${farm.longitude}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-primary hover:underline"
                                                    >
                                                        <Compass className="h-3 w-3" aria-hidden="true" />
                                                        {Number(farm.latitude).toFixed(4)}, {Number(farm.longitude).toFixed(4)}
                                                    </a>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            className="h-8 gap-1 rounded-lg bg-background text-xs"
                                            onClick={() => openCreateParcelModal(farm.id)}
                                        >
                                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                            Add Parcel
                                        </Button>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            className="h-8 gap-1 rounded-lg bg-background text-xs"
                                            onClick={() => openEditFarmModal(farm)}
                                        >
                                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                            Edit Farm
                                        </Button>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            className="h-8 gap-1 rounded-lg bg-background text-xs"
                                            asChild
                                        >
                                            <Link href={`/admin/farms/${farm.id}`}>
                                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                                Profile
                                            </Link>
                                        </Button>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="ghost"
                                            aria-label={`Delete farm ${farmFid}`}
                                            className="h-8 w-8 rounded-lg p-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                            onClick={() => handleDeleteFarm(farm)}
                                        >
                                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                        </Button>
                                    </div>
                                </div>

                                {/* Parcels Grid */}
                                <div className="p-4">
                                    {parcels.length === 0 ? (
                                        <div className="flex items-center justify-between rounded-xl border border-dashed border-border/80 bg-muted/15 px-4 py-4 text-xs text-muted-foreground">
                                            <span>No parcels recorded for this farm yet.</span>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                className="h-7 gap-1 text-xs"
                                                onClick={() => openCreateParcelModal(farm.id)}
                                            >
                                                <Plus className="h-3 w-3" />
                                                Add Parcel
                                            </Button>
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
                                            {parcels.map((parcel: any, pi: number) => {
                                                const area = Number(parcel.total_farm_area ?? parcel.parcel_size ?? 0);
                                                const loc = [parcel.location, parcel.barangay, parcel.city_municipality]
                                                    .filter(Boolean)
                                                    .join(', ');
                                                return (
                                                    <div
                                                        key={parcel.id || pi}
                                                        className="flex flex-col overflow-hidden rounded-xl border border-border/80 bg-muted/15 transition-colors hover:border-primary/40"
                                                    >
                                                        <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-border/60 bg-muted/35">
                                                            {parcel.photo_path ? (
                                                                <a
                                                                    href={`/storage/${parcel.photo_path}`}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="block h-full w-full"
                                                                >
                                                                    <img
                                                                        src={`/storage/${parcel.photo_path}`}
                                                                        alt={parcel.parcel_number || `Parcel ${pi + 1}`}
                                                                        loading="lazy"
                                                                        className="h-full w-full object-cover"
                                                                    />
                                                                </a>
                                                            ) : (
                                                                <div className="flex h-full w-full items-center justify-center text-muted-foreground/50">
                                                                    <ImageIcon className="h-6 w-6" aria-hidden="true" />
                                                                </div>
                                                            )}
                                                            <div className="absolute right-2 top-2 flex items-center gap-1">
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="secondary"
                                                                    className="h-7 gap-1 rounded-lg bg-background/90 px-2 text-[11px] shadow-xs backdrop-blur-xs"
                                                                    onClick={() => openEditParcelModal(farm, parcel)}
                                                                >
                                                                    <Pencil className="h-3 w-3 text-primary" aria-hidden="true" />
                                                                    Edit
                                                                </Button>
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="secondary"
                                                                    aria-label={`Delete parcel ${parcel.fpid || pi + 1}`}
                                                                    className="h-7 w-7 rounded-lg bg-background/90 p-0 text-destructive shadow-xs backdrop-blur-xs hover:bg-destructive/10"
                                                                    onClick={() => handleDeleteParcel(farm, parcel)}
                                                                >
                                                                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                                                                </Button>
                                                            </div>
                                                        </div>

                                                        <div className="flex flex-1 flex-col gap-2 p-3.5 text-xs">
                                                            <div className="flex items-start justify-between gap-2">
                                                                <div>
                                                                    <p className="font-bold text-foreground">
                                                                        {parcel.parcel_number || `Parcel #${pi + 1}`}
                                                                    </p>
                                                                    {parcel.fpid && (
                                                                        <p className="font-mono text-[11px] font-semibold text-primary">
                                                                            {parcel.fpid}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                                <Badge variant="outline" className="rounded-full text-[10px] font-semibold tabular-nums">
                                                                    {area.toFixed(2)} ha
                                                                </Badge>
                                                            </div>

                                                            <p className="line-clamp-1 text-muted-foreground">
                                                                <MapPin className="mr-1 inline h-3 w-3 text-primary/70" aria-hidden="true" />
                                                                {loc || 'Location not set'}
                                                            </p>

                                                            <div className="flex flex-wrap items-center gap-1.5">
                                                                {parcel.farm_type && (
                                                                    <Badge variant="secondary" className="text-[10px]">
                                                                        {capWords(parcel.farm_type)}
                                                                    </Badge>
                                                                )}
                                                                {parcel.ownership_type && (
                                                                    <Badge variant="outline" className="text-[10px]">
                                                                        {capWords(parcel.ownership_type)}
                                                                    </Badge>
                                                                )}
                                                                {hasGps(parcel.latitude, parcel.longitude) && (
                                                                    <a
                                                                        href={`https://www.google.com/maps?q=${parcel.latitude},${parcel.longitude}`}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/5 px-2 py-0.5 font-mono text-[10px] font-semibold text-primary hover:underline"
                                                                    >
                                                                        {Number(parcel.latitude).toFixed(4)}, {Number(parcel.longitude).toFixed(4)}
                                                                    </a>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {/* Add / Edit Farm Modal */}
            <Dialog
                open={farmModalOpen}
                onOpenChange={(open) => {
                    setFarmModalOpen(open);
                    if (!open) setDraftPin(null);
                }}
            >
                <DialogContent className="flex max-h-[90vh] max-w-lg flex-col gap-0 overflow-hidden p-0">
                    <DialogHeader className="border-b border-border/70 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent px-6 py-4 text-left">
                        <DialogTitle className="flex items-center gap-2 text-base font-bold">
                            <LandPlot className="h-5 w-5 text-primary" aria-hidden="true" />
                            {editingFarm ? `Edit Farm ${editingFarm.fid || `#${editingFarm.id}`}` : 'Add New Farm'}
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            {editingFarm
                                ? 'Update farm photo, location, and optional GPS coordinates.'
                                : `Create a new farm (FID auto-generated) for ${farmerName}.`}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSaveFarm} className="flex flex-1 flex-col overflow-hidden">
                        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
                            {/* Photo */}
                            <div className="space-y-1.5">
                                <Label htmlFor="fp_farm_photo" className="text-xs font-medium">
                                    Farm Picture (Optional)
                                </Label>
                                <div className="rounded-xl border border-dashed border-border/80 bg-muted/20 p-3.5">
                                    {farmPhotoPreview ? (
                                        <div className="relative overflow-hidden rounded-lg border border-border/60 bg-background">
                                            <img src={farmPhotoPreview} alt="Farm preview" className="mx-auto max-h-40 w-full object-contain" />
                                            <Button
                                                type="button"
                                                variant="destructive"
                                                size="icon"
                                                className="absolute right-2 top-2 h-7 w-7 rounded-full"
                                                onClick={() => setFarmPhoto(null)}
                                            >
                                                <X className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    ) : editingFarm?.photo_path && !removeFarmPhoto ? (
                                        <div className="space-y-2.5">
                                            <img
                                                src={`/storage/${editingFarm.photo_path}`}
                                                alt="Current farm"
                                                className="mx-auto max-h-36 w-full rounded-lg object-contain"
                                            />
                                            <div className="flex items-center justify-center gap-2">
                                                <label
                                                    htmlFor="fp_farm_photo"
                                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted"
                                                >
                                                    <Upload className="h-3.5 w-3.5 text-primary" />
                                                    Replace
                                                </label>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-7 text-xs text-destructive"
                                                    onClick={() => setRemoveFarmPhoto(true)}
                                                >
                                                    Remove
                                                </Button>
                                            </div>
                                        </div>
                                    ) : (
                                        <label htmlFor="fp_farm_photo" className="flex cursor-pointer flex-col items-center gap-1.5 py-3 text-center">
                                            <Camera className="h-6 w-6 text-primary" />
                                            <span className="text-xs font-semibold text-foreground">Click to upload farm photo</span>
                                            <span className="text-[11px] text-muted-foreground">JPG, PNG, or WEBP up to 5MB</span>
                                        </label>
                                    )}
                                    <Input
                                        id="fp_farm_photo"
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => {
                                            setFarmPhoto(e.target.files?.[0] || null);
                                            setRemoveFarmPhoto(false);
                                        }}
                                        className="sr-only"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="fp_farm_loc" className="text-xs font-medium">
                                    Location / Address
                                </Label>
                                <Input
                                    id="fp_farm_loc"
                                    value={farmLocation}
                                    onChange={(e) => setFarmLocation(e.target.value)}
                                    placeholder="e.g., Purok 4, Brgy. Kapatagan, Digos City"
                                    className="h-10"
                                />
                            </div>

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
                                            captureGps((lat, lng) => {
                                                setFarmLat(lat);
                                                setFarmLng(lng);
                                            })
                                        }
                                        className="h-7 gap-1.5 rounded-lg bg-background px-2.5 text-[11px]"
                                    >
                                        {locatingGps ? <Loader2 className="h-3 w-3 animate-spin" /> : <LocateFixed className="h-3 w-3 text-primary" />}
                                        Use Current GPS
                                    </Button>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1">
                                        <Label htmlFor="fp_farm_lat" className="text-[11px] text-muted-foreground">Latitude</Label>
                                        <Input
                                            id="fp_farm_lat"
                                            type="number"
                                            step="any"
                                            value={farmLat}
                                            onChange={(e) => setFarmLat(e.target.value)}
                                            placeholder="6.7497"
                                            className="h-9 bg-background font-mono text-xs"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor="fp_farm_lng" className="text-[11px] text-muted-foreground">Longitude</Label>
                                        <Input
                                            id="fp_farm_lng"
                                            type="number"
                                            step="any"
                                            value={farmLng}
                                            onChange={(e) => setFarmLng(e.target.value)}
                                            placeholder="125.3572"
                                            className="h-9 bg-background font-mono text-xs"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <DialogFooter className="border-t border-border/70 bg-muted/20 px-6 py-3.5">
                            <Button type="button" variant="outline" onClick={() => setFarmModalOpen(false)} disabled={savingFarm}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={savingFarm} className="gap-2">
                                {savingFarm && <Loader2 className="h-4 w-4 animate-spin" />}
                                {editingFarm ? 'Save Farm' : 'Create Farm'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Add / Edit Parcel Modal */}
            <Dialog
                open={parcelModalOpen}
                onOpenChange={(open) => {
                    setParcelModalOpen(open);
                    if (!open) setDraftPin(null);
                }}
            >
                <DialogContent className="flex max-h-[90vh] max-w-xl flex-col gap-0 overflow-hidden p-0">
                    <DialogHeader className="border-b border-border/70 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent px-6 py-4 text-left">
                        <DialogTitle className="flex items-center gap-2 text-base font-bold">
                            <MapPin className="h-5 w-5 text-primary" aria-hidden="true" />
                            {editingParcel ? `Edit Parcel ${editingParcel.fpid || ''}` : 'Add New Farm Parcel'}
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            Configure parcel details, photo, location, and optional GPS coordinates.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSaveParcel} className="flex flex-1 flex-col overflow-hidden">
                        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
                            {!editingParcel && farms.length > 0 && (
                                <div className="space-y-1.5">
                                    <Label htmlFor="fp_parcel_farm" className="text-xs font-medium">
                                        Parent Farm (FID) <span className="text-destructive">*</span>
                                    </Label>
                                    <Select value={parcelFarmId} onValueChange={setParcelFarmId}>
                                        <SelectTrigger id="fp_parcel_farm" className="h-10 font-mono text-xs">
                                            <SelectValue placeholder="Select farm..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {farms.map((f: any) => (
                                                <SelectItem key={f.id} value={String(f.id)}>
                                                    {f.fid || `FARM-${f.id}`} {f.location ? `— ${f.location}` : ''}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}

                            {/* Photo */}
                            <div className="space-y-1.5">
                                <Label htmlFor="fp_parcel_photo" className="text-xs font-medium">
                                    Parcel Picture (Optional)
                                </Label>
                                <div className="rounded-xl border border-dashed border-border/80 bg-muted/20 p-3">
                                    {parcelPhotoPreview ? (
                                        <div className="relative overflow-hidden rounded-lg border border-border/60 bg-background">
                                            <img src={parcelPhotoPreview} alt="Parcel preview" className="mx-auto max-h-36 w-full object-contain" />
                                            <Button
                                                type="button"
                                                variant="destructive"
                                                size="icon"
                                                className="absolute right-2 top-2 h-7 w-7 rounded-full"
                                                onClick={() => setParcelPhoto(null)}
                                            >
                                                <X className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    ) : editingParcel?.photo_path && !removeParcelPhoto ? (
                                        <div className="space-y-2">
                                            <img
                                                src={`/storage/${editingParcel.photo_path}`}
                                                alt="Current parcel"
                                                className="mx-auto max-h-32 w-full rounded-lg object-contain"
                                            />
                                            <div className="flex justify-center gap-2">
                                                <label
                                                    htmlFor="fp_parcel_photo"
                                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium hover:bg-muted"
                                                >
                                                    <Upload className="h-3 w-3 text-primary" />
                                                    Replace
                                                </label>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-7 text-xs text-destructive"
                                                    onClick={() => setRemoveParcelPhoto(true)}
                                                >
                                                    Remove
                                                </Button>
                                            </div>
                                        </div>
                                    ) : (
                                        <label htmlFor="fp_parcel_photo" className="flex cursor-pointer flex-col items-center gap-1 py-2.5 text-center">
                                            <Camera className="h-5 w-5 text-primary" />
                                            <span className="text-xs font-semibold text-foreground">Click to upload parcel photo</span>
                                        </label>
                                    )}
                                    <Input
                                        id="fp_parcel_photo"
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => {
                                            setParcelPhoto(e.target.files?.[0] || null);
                                            setRemoveParcelPhoto(false);
                                        }}
                                        className="sr-only"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="fp_parcel_num" className="text-xs font-medium">Parcel Label</Label>
                                    <Input
                                        id="fp_parcel_num"
                                        value={parcelNumber}
                                        onChange={(e) => setParcelNumber(e.target.value)}
                                        placeholder="e.g., Parcel 1"
                                        className="h-9"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="fp_parcel_area" className="text-xs font-medium">Area (hectares)</Label>
                                    <Input
                                        id="fp_parcel_area"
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
                                    <Label htmlFor="fp_parcel_type" className="text-xs font-medium">Farm Type</Label>
                                    <Select value={parcelFarmType} onValueChange={setParcelFarmType}>
                                        <SelectTrigger id="fp_parcel_type" className="h-9 text-xs">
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
                                    <Label htmlFor="fp_parcel_own" className="text-xs font-medium">Ownership</Label>
                                    <Select value={parcelOwnershipType} onValueChange={setParcelOwnershipType}>
                                        <SelectTrigger id="fp_parcel_own" className="h-9 text-xs">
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

                            <div className="space-y-1.5">
                                <Label htmlFor="fp_parcel_loc" className="text-xs font-medium">Specific Location / Landmark</Label>
                                <Input
                                    id="fp_parcel_loc"
                                    value={parcelLocation}
                                    onChange={(e) => setParcelLocation(e.target.value)}
                                    placeholder="e.g., Purok 3, Sitio Upper"
                                    className="h-9"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="fp_parcel_brgy" className="text-xs font-medium">Barangay</Label>
                                    <Input
                                        id="fp_parcel_brgy"
                                        value={parcelBarangay}
                                        onChange={(e) => setParcelBarangay(e.target.value)}
                                        placeholder="Barangay"
                                        className="h-9"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="fp_parcel_city" className="text-xs font-medium">City / Municipality</Label>
                                    <Input
                                        id="fp_parcel_city"
                                        value={parcelCity}
                                        onChange={(e) => setParcelCity(e.target.value)}
                                        placeholder="Digos City"
                                        className="h-9"
                                    />
                                </div>
                            </div>

                            {/* Optional GPS */}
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
                                            captureGps((lat, lng) => {
                                                setParcelLat(lat);
                                                setParcelLng(lng);
                                            })
                                        }
                                        className="h-7 gap-1.5 rounded-lg bg-background px-2.5 text-[11px]"
                                    >
                                        {locatingGps ? <Loader2 className="h-3 w-3 animate-spin" /> : <LocateFixed className="h-3 w-3 text-primary" />}
                                        Use Current GPS
                                    </Button>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <Input
                                        aria-label="Parcel Latitude"
                                        type="number"
                                        step="any"
                                        value={parcelLat}
                                        onChange={(e) => setParcelLat(e.target.value)}
                                        placeholder="Latitude (e.g. 6.7497)"
                                        className="h-9 bg-background font-mono text-xs"
                                    />
                                    <Input
                                        aria-label="Parcel Longitude"
                                        type="number"
                                        step="any"
                                        value={parcelLng}
                                        onChange={(e) => setParcelLng(e.target.value)}
                                        placeholder="Longitude (e.g. 125.3572)"
                                        className="h-9 bg-background font-mono text-xs"
                                    />
                                </div>
                            </div>

                            {/* Flags */}
                            <div className="flex flex-wrap gap-4 pt-1 text-xs">
                                <label className="inline-flex cursor-pointer items-center gap-2">
                                    <Checkbox checked={parcelOrganic} onCheckedChange={(v) => setParcelOrganic(Boolean(v))} />
                                    <span>Organic Practitioner</span>
                                </label>
                                <label className="inline-flex cursor-pointer items-center gap-2">
                                    <Checkbox checked={parcelAncestral} onCheckedChange={(v) => setParcelAncestral(Boolean(v))} />
                                    <span>Ancestral Domain</span>
                                </label>
                                <label className="inline-flex cursor-pointer items-center gap-2">
                                    <Checkbox checked={parcelArb} onCheckedChange={(v) => setParcelArb(Boolean(v))} />
                                    <span>Agrarian Reform</span>
                                </label>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="fp_parcel_remarks" className="text-xs font-medium">Remarks (Optional)</Label>
                                <Textarea
                                    id="fp_parcel_remarks"
                                    rows={2}
                                    value={parcelRemarks}
                                    onChange={(e) => setParcelRemarks(e.target.value)}
                                    placeholder="Additional land notes..."
                                    className="resize-none"
                                />
                            </div>
                        </div>

                        <DialogFooter className="border-t border-border/70 bg-muted/20 px-6 py-3.5">
                            <Button type="button" variant="outline" onClick={() => setParcelModalOpen(false)} disabled={savingParcel}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={savingParcel || !parcelFarmId} className="gap-2">
                                {savingParcel && <Loader2 className="h-4 w-4 animate-spin" />}
                                {editingParcel ? 'Save Parcel' : 'Add Parcel'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
