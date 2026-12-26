import { Link, router } from '@inertiajs/react';
import {
    Camera,
    Compass,
    Crosshair,
    ExternalLink,
    Eye,
    Image as ImageIcon,
    LandPlot,
    Loader2,
    LocateFixed,
    MapPin,
    MoreVertical,
    Pencil,
    Plus,
    Sprout,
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
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { FarmerParcelsMap, collectEntityPhotos } from '@/components/farmer-parcels-map';
import { MultiPhotoUploader } from '@/components/multi-photo-uploader';
import {
    FarmerRecordDetailModal,
    type ProfileAuditLog,
    type RecordDetailConfig,
} from '@/components/farmer-record-detail-modal';

interface FarmerFarmsParcelsTabProps {
    farmerId: number;
    farmerName: string;
    defaultBarangay?: string;
    defaultMunicipality?: string;
    farms: any[];
    auditLogs?: ProfileAuditLog[];
}

const OWNERSHIP_DOCUMENT_OPTIONS = [
    '1. Certificate of Land Transfer',
    '2. Emancipation Patent',
    '3. Individual Certificate of Land Ownership Award (CLOA)',
    '4. Collective CLOA',
    '5. Co-ownership CLOA',
    '6. Agricultural sales patent',
    '7. Homestead patent',
    '8. Free Patent',
    '9. Certificate of Title or Regular Title',
    '10. Certificate of Ancestral Domain Title',
    '11. Certificate of Ancestral Land Title',
    '12. Tax Declaration',
    '13. Others (e.g. Barangay Certification)',
];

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
    auditLogs = [],
}: FarmerFarmsParcelsTabProps) {
    const [detailRecord, setDetailRecord] = useState<RecordDetailConfig | null>(null);
    const [placementMode, setPlacementMode] = useState<'idle' | 'farm' | 'parcel'>('idle');
    const [draftPin, setDraftPin] = useState<{ lat: number; lng: number; kind: 'farm' | 'parcel' } | null>(null);
    const [locatingGps, setLocatingGps] = useState(false);

    // Farm Modal State (Create or Edit)
    const [farmModalOpen, setFarmModalOpen] = useState(false);
    const [editingFarm, setEditingFarm] = useState<any | null>(null);
    const [farmLocation, setFarmLocation] = useState('');
    const [farmLat, setFarmLat] = useState('');
    const [farmLng, setFarmLng] = useState('');
    const [farmPhotos, setFarmPhotos] = useState<File[]>([]);
    const [removedFarmPhotos, setRemovedFarmPhotos] = useState<string[]>([]);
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
    const [parcelCategory, setParcelCategory] = useState<'crop' | 'livestock_poultry'>('crop');
    const [animalType, setAnimalType] = useState('');
    const [animalVariety, setAnimalVariety] = useState('');
    const [livestockHeads, setLivestockHeads] = useState('');
    const [parcelOwnershipType, setParcelOwnershipType] = useState('registered_owner');
    const [parcelDocType, setParcelDocType] = useState('');
    const [ownershipDocFile, setOwnershipDocFile] = useState<File | null>(null);
    const [parcelOrganic, setParcelOrganic] = useState(false);
    const [parcelAncestral, setParcelAncestral] = useState(false);
    const [parcelArb, setParcelArb] = useState(false);
    const [parcelRemarks, setParcelRemarks] = useState('');
    const [parcelLat, setParcelLat] = useState('');
    const [parcelLng, setParcelLng] = useState('');
    const [parcelPhotos, setParcelPhotos] = useState<File[]>([]);
    const [removedParcelPhotos, setRemovedParcelPhotos] = useState<string[]>([]);
    const [savingParcel, setSavingParcel] = useState(false);

    const openCreateFarmModal = (prefillCoords?: { lat: number; lng: number }) => {
        setEditingFarm(null);
        setFarmLocation(defaultBarangay ? `Brgy. ${defaultBarangay}, ${defaultMunicipality}` : '');
        setFarmLat(prefillCoords ? String(prefillCoords.lat) : '');
        setFarmLng(prefillCoords ? String(prefillCoords.lng) : '');
        setFarmPhotos([]);
        setRemovedFarmPhotos([]);
        setFarmModalOpen(true);
    };

    const openEditFarmModal = (farm: any) => {
        setEditingFarm(farm);
        setFarmLocation(farm.location || '');
        setFarmLat(farm.latitude != null ? String(farm.latitude) : '');
        setFarmLng(farm.longitude != null ? String(farm.longitude) : '');
        setFarmPhotos([]);
        setRemovedFarmPhotos([]);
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
        setParcelCategory('crop');
        setAnimalType('');
        setAnimalVariety('');
        setLivestockHeads('');
        setParcelOwnershipType('registered_owner');
        setParcelDocType('');
        setOwnershipDocFile(null);
        setParcelOrganic(false);
        setParcelAncestral(false);
        setParcelArb(false);
        setParcelRemarks('');
        setParcelLat(prefillCoords ? String(prefillCoords.lat) : '');
        setParcelLng(prefillCoords ? String(prefillCoords.lng) : '');
        setParcelPhotos([]);
        setRemovedParcelPhotos([]);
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
        setParcelCategory((parcel.parcel_category as 'crop' | 'livestock_poultry') || 'crop');
        setAnimalType(parcel.animal_type || '');
        setAnimalVariety(parcel.animal_variety || '');
        setLivestockHeads(parcel.livestock_heads != null ? String(parcel.livestock_heads) : '');
        setParcelOwnershipType(parcel.ownership_type || 'registered_owner');
        setParcelDocType(parcel.ownership_document_type || '');
        setOwnershipDocFile(null);
        setParcelOrganic(Boolean(parcel.is_organic_practitioner));
        setParcelAncestral(Boolean(parcel.within_ancestral_domain));
        setParcelArb(Boolean(parcel.is_agrarian_reform_beneficiary));
        setParcelRemarks(parcel.remarks || '');
        setParcelLat(parcel.latitude != null ? String(parcel.latitude) : '');
        setParcelLng(parcel.longitude != null ? String(parcel.longitude) : '');
        setParcelPhotos([]);
        setRemovedParcelPhotos([]);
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
        farmPhotos.forEach((file) => formData.append('photos[]', file));

        setSavingFarm(true);
        if (editingFarm) {
            formData.append('_method', 'PUT');
            removedFarmPhotos.forEach((path) => formData.append('remove_photos[]', path));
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
        formData.append('parcel_category', parcelCategory);
        if (parcelCategory === 'livestock_poultry') {
            formData.append('animal_type', animalType.trim());
            formData.append('animal_variety', animalVariety.trim());
            if (livestockHeads.trim()) formData.append('livestock_heads', livestockHeads.trim());
        }
        if (ownershipDocFile) {
            formData.append('ownership_document_file', ownershipDocFile);
        }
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
        parcelPhotos.forEach((file) => formData.append('photos[]', file));

        setSavingParcel(true);
        if (editingParcel) {
            formData.append('_method', 'PUT');
            removedParcelPhotos.forEach((path) => formData.append('remove_photos[]', path));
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
                                <div
                                    className="flex cursor-pointer flex-col gap-3 border-b border-border/60 bg-muted/20 p-4 transition-colors hover:bg-muted/35 sm:flex-row sm:items-center sm:justify-between"
                                    onClick={() =>
                                        setDetailRecord({
                                            entityType: 'farm',
                                            entityId: farm.id,
                                            title: farmFid,
                                            subtitle: `Farm belonging to ${farmerName}`,
                                            badges: [
                                                { label: `${parcels.length} ${parcels.length === 1 ? 'parcel' : 'parcels'}` },
                                                { label: `${farmArea.toFixed(2)} ha` },
                                            ],
                                            photos: collectEntityPhotos(farm).map((p) => (p.startsWith('/storage/') ? p : `/storage/${p}`)),
                                            fields: [
                                                { label: 'Farm ID (FID)', value: farmFid, mono: true },
                                                { label: 'Location', value: farm.location },
                                                { label: 'Total Area (ha)', value: `${farmArea.toFixed(2)} ha` },
                                                { label: 'Parcels Count', value: parcels.length },
                                                { label: 'Latitude', value: farm.latitude, mono: true },
                                                { label: 'Longitude', value: farm.longitude, mono: true },
                                            ],
                                            onEdit: () => openEditFarmModal(farm),
                                        })
                                    }
                                >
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
                                                const commodityName = parcel.commodity?.name || parcel.commodity_name || null;
                                                const varietyName = parcel.variety?.name || parcel.variety_name || null;
                                                const openParcelDetail = () =>
                                                    setDetailRecord({
                                                        entityType: 'parcel',
                                                        entityId: parcel.id,
                                                        title: parcel.fpid || parcel.parcel_number || `Parcel ${pi + 1}`,
                                                        subtitle: `Parcel under ${farmFid}`,
                                                        badges: [
                                                            { label: `${area.toFixed(2)} ha` },
                                                            ...(commodityName ? [{ label: commodityName }] : []),
                                                            ...(parcel.farm_type ? [{ label: capWords(parcel.farm_type) }] : []),
                                                        ],
                                                        photos: collectEntityPhotos(parcel).map((p) => (p.startsWith('/storage/') ? p : `/storage/${p}`)),
                                                        fields: [
                                                            { label: 'Parcel ID (FPID)', value: parcel.fpid || parcel.parcel_number, mono: true },
                                                            { label: 'Farm FID', value: farmFid, mono: true },
                                                            { label: 'Production Category', value: parcel.parcel_category === 'livestock_poultry' ? 'Livestock & Poultry' : 'Crop / Commodity' },
                                                            ...(parcel.parcel_category === 'livestock_poultry'
                                                                ? [
                                                                      { label: 'Type of Animal', value: parcel.animal_type },
                                                                      { label: 'Animal Variety / Breed', value: parcel.animal_variety },
                                                                      { label: 'No. of Head', value: parcel.livestock_heads },
                                                                  ]
                                                                : [
                                                                      { label: 'Commodity', value: commodityName },
                                                                      { label: 'Variety', value: varietyName },
                                                                  ]),
                                                            { label: 'Area (ha)', value: `${area.toFixed(2)} ha` },
                                                            { label: 'Location', value: loc },
                                                            { label: 'Farm Type', value: capWords(parcel.farm_type) },
                                                            { label: 'Ownership / Tenure', value: capWords(parcel.ownership_type) },
                                                            { label: 'Ownership Document', value: parcel.ownership_document_type },
                                                            { label: 'Latitude', value: parcel.latitude, mono: true },
                                                            { label: 'Longitude', value: parcel.longitude, mono: true },
                                                        ],
                                                        notes: parcel.remarks,
                                                        fileUrl: parcel.ownership_document_path ? `/storage/${parcel.ownership_document_path}` : null,
                                                        onEdit: () => openEditParcelModal(farm, parcel),
                                                    });
                                                return (
                                                    <div
                                                        key={parcel.id || pi}
                                                        onClick={openParcelDetail}
                                                        className="flex cursor-pointer flex-col overflow-hidden rounded-xl border border-border/80 bg-muted/15 transition-colors hover:border-primary/40"
                                                    >
                                                        <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-border/60 bg-muted/35">
                                                            {parcel.photo_path ? (
                                                                <a
                                                                    href={`/storage/${parcel.photo_path}`}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    onClick={(e) => e.stopPropagation()}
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
                                                            <div
                                                                className="absolute right-2 top-2"
                                                                onClick={(e) => e.stopPropagation()}
                                                            >
                                                                <DropdownMenu>
                                                                    <DropdownMenuTrigger asChild>
                                                                        <Button
                                                                            type="button"
                                                                            size="icon"
                                                                            variant="secondary"
                                                                            aria-label={`Actions for parcel ${parcel.fpid || pi + 1}`}
                                                                            className="h-7 w-7 rounded-lg bg-background/90 shadow-xs backdrop-blur-xs hover:bg-background"
                                                                        >
                                                                            <MoreVertical className="h-4 w-4 text-foreground" aria-hidden="true" />
                                                                        </Button>
                                                                    </DropdownMenuTrigger>
                                                                    <DropdownMenuContent align="end" className="w-40">
                                                                        <DropdownMenuItem onClick={openParcelDetail}>
                                                                            <Eye className="mr-2 h-3.5 w-3.5" />
                                                                            View Details
                                                                        </DropdownMenuItem>
                                                                        <DropdownMenuItem onClick={() => openEditParcelModal(farm, parcel)}>
                                                                            <Pencil className="mr-2 h-3.5 w-3.5 text-primary" />
                                                                            Edit Parcel
                                                                        </DropdownMenuItem>
                                                                        <DropdownMenuSeparator />
                                                                        <DropdownMenuItem
                                                                            onClick={() => handleDeleteParcel(farm, parcel)}
                                                                            className="text-destructive focus:text-destructive"
                                                                        >
                                                                            <Trash2 className="mr-2 h-3.5 w-3.5" />
                                                                            Delete Parcel
                                                                        </DropdownMenuItem>
                                                                    </DropdownMenuContent>
                                                                </DropdownMenu>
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

                                                            {(commodityName || varietyName) && (
                                                                <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-2.5 py-1.5 text-[11px]">
                                                                    <Sprout className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                                                                    <span className="font-semibold text-foreground">
                                                                        {commodityName || 'Crop'}
                                                                    </span>
                                                                    {varietyName && (
                                                                        <span className="text-muted-foreground">• {varietyName}</span>
                                                                    )}
                                                                </div>
                                                            )}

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
                            {/* Photos */}
                            <MultiPhotoUploader
                                id="fp_farm_photos"
                                label="Farm Pictures"
                                existingPhotos={editingFarm ? collectEntityPhotos(editingFarm) : []}
                                removedPhotos={removedFarmPhotos}
                                onToggleRemoveExisting={(path) =>
                                    setRemovedFarmPhotos((prev) =>
                                        prev.includes(path) ? prev.filter((p) => p !== path) : [...prev, path],
                                    )
                                }
                                newFiles={farmPhotos}
                                onAddFiles={(files) => setFarmPhotos((prev) => [...prev, ...files])}
                                onRemoveNewFile={(index) =>
                                    setFarmPhotos((prev) => prev.filter((_, idx) => idx !== index))
                                }
                            />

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

                            {/* Photos */}
                            <MultiPhotoUploader
                                id="fp_parcel_photos"
                                label="Parcel Pictures"
                                existingPhotos={editingParcel ? collectEntityPhotos(editingParcel) : []}
                                removedPhotos={removedParcelPhotos}
                                onToggleRemoveExisting={(path) =>
                                    setRemovedParcelPhotos((prev) =>
                                        prev.includes(path) ? prev.filter((p) => p !== path) : [...prev, path],
                                    )
                                }
                                newFiles={parcelPhotos}
                                onAddFiles={(files) => setParcelPhotos((prev) => [...prev, ...files])}
                                onRemoveNewFile={(index) =>
                                    setParcelPhotos((prev) => prev.filter((_, idx) => idx !== index))
                                }
                            />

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

                            {/* Production Category: Crop/Commodity vs Livestock & Poultry */}
                            <div className="space-y-2 rounded-xl border border-border/70 bg-muted/20 p-3">
                                <Label className="text-xs font-semibold">Production Type *</Label>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setParcelCategory('crop')}
                                        className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                                            parcelCategory === 'crop'
                                                ? 'border-primary bg-primary text-primary-foreground shadow-2xs'
                                                : 'border-border bg-background text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        Crop / Commodity
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setParcelCategory('livestock_poultry')}
                                        className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                                            parcelCategory === 'livestock_poultry'
                                                ? 'border-primary bg-primary text-primary-foreground shadow-2xs'
                                                : 'border-border bg-background text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        Livestock &amp; Poultry
                                    </button>
                                </div>

                                {parcelCategory === 'livestock_poultry' && (
                                    <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-3">
                                        <div className="space-y-1">
                                            <Label htmlFor="fp_animal_type" className="text-xs font-medium">Type of Animal *</Label>
                                            <Input
                                                id="fp_animal_type"
                                                required
                                                value={animalType}
                                                onChange={(e) => setAnimalType(e.target.value)}
                                                placeholder="e.g., Cattle, Swine, Chicken"
                                                className="h-9 bg-background text-xs"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label htmlFor="fp_animal_var" className="text-xs font-medium">Variety / Breed</Label>
                                            <Input
                                                id="fp_animal_var"
                                                value={animalVariety}
                                                onChange={(e) => setAnimalVariety(e.target.value)}
                                                placeholder="e.g., Brahman, Native"
                                                className="h-9 bg-background text-xs"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label htmlFor="fp_heads" className="text-xs font-medium">No. of Head *</Label>
                                            <Input
                                                id="fp_heads"
                                                type="number"
                                                min="1"
                                                required
                                                value={livestockHeads}
                                                onChange={(e) => setLivestockHeads(e.target.value)}
                                                placeholder="e.g., 25"
                                                className="h-9 bg-background text-xs"
                                            />
                                        </div>
                                    </div>
                                )}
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
                                    <Label htmlFor="fp_parcel_own" className="text-xs font-medium">Ownership Type</Label>
                                    <Select value={parcelOwnershipType} onValueChange={setParcelOwnershipType}>
                                        <SelectTrigger id="fp_parcel_own" className="h-9 text-xs">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="registered_owner">Registered Owner</SelectItem>
                                            <SelectItem value="tenant">Tenant</SelectItem>
                                            <SelectItem value="lessee">Lessee</SelectItem>
                                            <SelectItem value="others">Others</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            {/* Ownership Document Type & Optional Supporting Document Attachment */}
                            <div className="space-y-2.5 rounded-xl border border-border/70 bg-muted/20 p-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="fp_own_doc_type" className="text-xs font-medium">
                                        Ownership Document (Optional)
                                    </Label>
                                    <Select value={parcelDocType || '__none__'} onValueChange={(v) => setParcelDocType(v === '__none__' ? '' : v)}>
                                        <SelectTrigger id="fp_own_doc_type" className="h-9 bg-background text-xs">
                                            <SelectValue placeholder="Select ownership document type..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="__none__">— None selected —</SelectItem>
                                            {OWNERSHIP_DOCUMENT_OPTIONS.map((opt) => (
                                                <SelectItem key={opt} value={opt} className="text-xs">
                                                    {opt}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="fp_own_doc_file" className="text-xs font-medium">
                                        Attach Supporting Document (Optional — PDF, JPG, PNG, DOC/DOCX)
                                    </Label>
                                    <Input
                                        id="fp_own_doc_file"
                                        type="file"
                                        accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
                                        onChange={(e) => setOwnershipDocFile(e.target.files?.[0] || null)}
                                        className="h-9 cursor-pointer bg-background text-xs file:mr-2 file:rounded file:border-0 file:bg-primary/10 file:px-2 file:py-1 file:text-xs file:font-semibold file:text-primary"
                                    />
                                    {editingParcel?.ownership_document_path && !ownershipDocFile && (
                                        <a
                                            href={`/storage/${editingParcel.ownership_document_path}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                                        >
                                            View currently attached document
                                        </a>
                                    )}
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
            <FarmerRecordDetailModal
                open={!!detailRecord}
                onOpenChange={(open) => !open && setDetailRecord(null)}
                record={detailRecord}
                auditLogs={auditLogs}
            />
        </div>
    );
}
