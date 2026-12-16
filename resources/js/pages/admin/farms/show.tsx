import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type Farm, type Farmer, type FarmParcel } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, User, MapPin, Award, FileText, QrCode, Pencil, History } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { useState } from 'react';
import { RsbsaFormModal } from '@/components/rsbsa-form-modal';
import { FarmReportModal } from '@/components/farm-report-modal';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Farms',
        href: '/admin/farms',
    },
];

export default function FarmProfile() {
    const { farm } = usePage<{
        farm: Farm & {
            farmer: Farmer;
            farm_parcels: (FarmParcel & {})[];
        };
    }>().props;

    const [isQrModalOpen, setIsQrModalOpen] = useState(false);
    const [isRsbsaModalOpen, setIsRsbsaModalOpen] = useState(false);
    const [isFarmReportOpen, setIsFarmReportOpen] = useState(false);
    const [farmReportTab, setFarmReportTab] = useState<'config' | 'history'>('config');
    const [isEditFarmOpen, setIsEditFarmOpen] = useState(false);
    const [editFarmName, setEditFarmName] = useState(farm.farm_name || '');
    const [savingFarm, setSavingFarm] = useState(false);
    const [selectedParcel, setSelectedParcel] = useState<any>(null);

    const handleSaveFarmDetails = () => {
        if (!editFarmName.trim()) return;
        setSavingFarm(true);
        router.put(
            `/admin/farms/${farm.id}`,
            { farm_name: editFarmName.trim() },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setIsEditFarmOpen(false);
                },
                onFinish: () => setSavingFarm(false),
            },
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`${farm.farm_name} - Farm Profile`} />
            <div className="flex h-full flex-1 flex-col gap-5 rounded-xl p-4 md:p-6">
                {/* Back Button */}
                <div>
                    <Link href="/admin/farms">
                        <Button variant="ghost" size="sm" className="gap-2">
                            <ArrowLeft className="h-4 w-4" />
                            Back to Farms
                        </Button>
                    </Link>
                </div>

                <div className="glass-card rounded-2xl shadow-sm">
                    {/* Header Section */}
                    <div className="border-b p-6">
                        <div className="flex items-start justify-between">
                            <div className="flex items-center gap-4">
                                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary text-primary-foreground overflow-hidden">
                                    <Award className="h-10 w-10" />
                                </div>
                                <div>
                                    <h1 className="text-3xl font-bold">{farm.farm_name}</h1>
                                    <p className="text-muted-foreground">
                                        Farm ID: #{farm.id}
                                    </p>
                                    <div className="mt-2 flex gap-2">
                                        <Badge variant="outline">
                                            {farm.farm_parcels?.length || 0} Parcel{(farm.farm_parcels?.length || 0) !== 1 ? 's' : ''}
                                        </Badge>
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        setEditFarmName(farm.farm_name || '');
                                        setIsEditFarmOpen(true);
                                    }}
                                    className="gap-1.5"
                                >
                                    <Pencil className="h-3.5 w-3.5" />
                                    Edit Farm
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        setFarmReportTab('history');
                                        setIsFarmReportOpen(true);
                                    }}
                                    className="gap-1.5"
                                >
                                    <History className="h-3.5 w-3.5" />
                                    History
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        setFarmReportTab('config');
                                        setIsFarmReportOpen(true);
                                    }}
                                    className="gap-1.5"
                                >
                                    <FileText className="h-3.5 w-3.5" />
                                    Farm Report
                                </Button>
                                {farm.farmer?.id && (
                                    <Button
                                        size="sm"
                                        onClick={() => setIsRsbsaModalOpen(true)}
                                        className="gap-1.5 bg-[#003725] text-white hover:bg-[#004d34]"
                                    >
                                        <FileText className="h-3.5 w-3.5" />
                                        RSBSA Form
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>

                    <FarmReportModal
                        open={isFarmReportOpen}
                        onOpenChange={setIsFarmReportOpen}
                        farmId={farm.id}
                        defaultTab={farmReportTab}
                    />

                    <Dialog open={isEditFarmOpen} onOpenChange={setIsEditFarmOpen}>
                        <DialogContent className="sm:max-w-md">
                            <DialogHeader>
                                <DialogTitle>Edit Farm Details</DialogTitle>
                                <DialogDescription>
                                    Changes are automatically tracked in the farm audit log with your user name and timestamp.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4 py-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="edit_farm_name">Farm Name</Label>
                                    <Input
                                        id="edit_farm_name"
                                        value={editFarmName}
                                        onChange={(e) => setEditFarmName(e.target.value)}
                                        placeholder="Enter farm name"
                                    />
                                </div>
                                <div className="flex justify-end gap-2">
                                    <Button variant="outline" size="sm" onClick={() => setIsEditFarmOpen(false)}>
                                        Cancel
                                    </Button>
                                    <Button
                                        size="sm"
                                        disabled={savingFarm || !editFarmName.trim()}
                                        onClick={handleSaveFarmDetails}
                                        className="bg-[#003725] text-white hover:bg-[#004d34]"
                                    >
                                        {savingFarm ? 'Saving...' : 'Save Changes'}
                                    </Button>
                                </div>
                            </div>
                        </DialogContent>
                    </Dialog>

                    {farm.farmer?.id && (
                        <RsbsaFormModal
                            farmerId={farm.farmer.id}
                            open={isRsbsaModalOpen}
                            onOpenChange={setIsRsbsaModalOpen}
                        />
                    )}

                    <div className="grid gap-6 p-6 md:grid-cols-2">
                        {/* Farmer Information */}
                        <div className="glass-card rounded-2xl overflow-hidden">
                            <div className="p-5 space-y-3">
                                <div className="flex items-center gap-2.5 mb-2">
                                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20 flex-shrink-0">
                                        <User className="h-4 w-4" />
                                    </div>
                                    <h2 className="text-base font-bold tracking-tight">Farmer Information</h2>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-semibold">
                                        {farm.farmer.first_name[0]}{farm.farmer.last_name[0]}
                                    </div>
                                    <div>
                                        <p className="font-medium">
                                            {farm.farmer.first_name} {farm.farmer.last_name}
                                        </p>
                                        <p className="text-sm text-muted-foreground">
                                            RSBSA #{farm.farmer.rsbsa_number || 'Not assigned'}
                                        </p>
                                    </div>
                                </div>
                                <Separator />
                                <div className="space-y-2">
                                    <div className="flex justify-between">
                                        <span className="text-sm text-muted-foreground">Contact:</span>
                                        <span className="text-sm font-medium">{farm.farmer.contact_number || 'Not provided'}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-sm text-muted-foreground">Location:</span>
                                        <span className="text-sm font-medium">
                                            {[farm.farmer.barangay, farm.farmer.municipality_city].filter(Boolean).join(', ') || 'Not provided'}
                                        </span>
                                    </div>
                                </div>
                                <Button variant="outline" size="sm" className="w-full mt-2" asChild>
                                    <Link href={`/admin/farmers/${farm.farmer.id}`}>View Farmer Profile</Link>
                                </Button>
                            </div>
                        </div>

                        {/* Farm Statistics */}
                        <div className="glass-card rounded-2xl overflow-hidden">
                            <div className="p-5 space-y-3">
                                <div className="flex items-center gap-2.5 mb-2">
                                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20 flex-shrink-0">
                                        <FileText className="h-4 w-4" />
                                    </div>
                                    <h2 className="text-base font-bold tracking-tight">Farm Statistics</h2>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="glass-surface rounded-xl p-3 text-center">
                                        <p className="text-2xl font-bold text-primary">{farm.farm_parcels?.length || 0}</p>
                                        <p className="text-xs text-muted-foreground">Total Parcels</p>
                                    </div>
                                    <div className="glass-surface rounded-xl p-3 text-center">
                                        <p className="text-2xl font-bold text-primary">
                                            {farm.farm_parcels?.reduce((sum, parcel) => sum + (Number(parcel.parcel_size) || 0), 0).toFixed(2) || '0.00'}
                                        </p>
                                        <p className="text-xs text-muted-foreground">Total Area (ha)</p>
                                    </div>
                                </div>
                                <Separator />
                                <div className="space-y-2">
                                    <div className="flex justify-between">
                                        <span className="text-sm text-muted-foreground">Created:</span>
                                        <span className="text-sm font-medium">
                                            {new Date(farm.created_at).toLocaleDateString()}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-sm text-muted-foreground">Last Updated:</span>
                                        <span className="text-sm font-medium">
                                            {new Date(farm.updated_at).toLocaleDateString()}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Farm Parcels */}
                        <div className="glass-card rounded-2xl overflow-hidden md:col-span-2">
                            <div className="p-5">
                                <div className="flex items-center gap-2.5 mb-4">
                                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20 flex-shrink-0">
                                        <MapPin className="h-4 w-4" />
                                    </div>
                                    <h2 className="text-base font-bold tracking-tight">Farm Parcels ({farm.farm_parcels?.length || 0})</h2>
                                </div>
                                {farm.farm_parcels && farm.farm_parcels.length > 0 ? (
                                    <div className="grid gap-4 md:grid-cols-2">
                                        {farm.farm_parcels.map((parcel, index) => (
                                            <div key={parcel.id} className="glass-surface rounded-xl p-4 space-y-2">
                                                <div className="flex items-center justify-between mb-2">
                                                    <h4 className="font-semibold">
                                                        Parcel #{parcel.parcel_number || index + 1}
                                                    </h4>
                                                    <div className="flex items-center gap-2">
                                                        <Badge variant="outline">
                                                            {parcel.farm_type ? parcel.farm_type.replace(/_/g, ' ') : 'Not specified'}
                                                        </Badge>
                                                        {parcel.fpid && (
                                                            <Button 
                                                                variant="ghost" 
                                                                size="sm" 
                                                                className="h-7 w-7 p-0"
                                                                onClick={() => {
                                                                    setSelectedParcel(parcel);
                                                                    setIsQrModalOpen(true);
                                                                }}
                                                            >
                                                                <QrCode className="h-4 w-4" />
                                                            </Button>
                                                        )}
                                                    </div>
                                                </div>
                                                
                                                <div className="space-y-1 text-sm">
                                                    {(parcel.barangay || parcel.city_municipality) && (
                                                        <div className="flex items-center gap-2 text-muted-foreground">
                                                            <MapPin className="h-4 w-4" />
                                                            <span>
                                                                {[parcel.barangay, parcel.city_municipality].filter(Boolean).join(', ')}
                                                            </span>
                                                        </div>
                                                    )}
                                                    
                                                    {parcel.parcel_size && (
                                                        <div className="flex items-center gap-2 text-muted-foreground">
                                                            <FileText className="h-4 w-4" />
                                                            <span>{parcel.parcel_size} hectares</span>
                                                        </div>
                                                    )}

                                                    {parcel.total_farm_area && (
                                                        <div className="flex items-center gap-2 text-muted-foreground">
                                                            <Award className="h-4 w-4" />
                                                            <span>Total Area: {parcel.total_farm_area} hectares</span>
                                                        </div>
                                                    )}
                                                </div>

                                                {(parcel.within_ancestral_domain || parcel.is_agrarian_reform_beneficiary || parcel.is_organic_practitioner) && (
                                                    <div className="flex flex-wrap gap-1 pt-2">
                                                        {parcel.within_ancestral_domain && (
                                                            <Badge variant="secondary" className="text-xs">Ancestral Domain</Badge>
                                                        )}
                                                        {parcel.is_agrarian_reform_beneficiary && (
                                                            <Badge variant="secondary" className="text-xs">Agrarian Reform</Badge>
                                                        )}
                                                        {parcel.is_organic_practitioner && (
                                                            <Badge variant="secondary" className="text-xs">Organic</Badge>
                                                        )}
                                                    </div>
                                                )}

                                                {parcel.remarks && (
                                                    <div className="pt-2 text-xs text-muted-foreground">
                                                        <p><strong>Remarks:</strong> {parcel.remarks}</p>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center gap-2 py-10 text-muted-foreground">
                                        <MapPin className="h-8 w-8 opacity-20" />
                                        <p className="text-sm font-medium">No farm parcels registered yet</p>
                                        <p className="text-xs text-center">Add farm parcels to provide detailed land information</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* QR Code Modal */}
            <Dialog open={isQrModalOpen} onOpenChange={setIsQrModalOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <QrCode className="h-5 w-5" />
                            Farm Parcel QR Code
                        </DialogTitle>
                        <DialogDescription>
                            Scan this QR code to view the farm parcel's public profile
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col items-center gap-4 py-6">
                        {selectedParcel?.fpid && (
                            <>
                                <div className="bg-white p-6 rounded-lg border-2 border-muted shadow-sm">
                                    <QRCodeSVG 
                                        value={`${window.location.origin}/farm-parcel/profile/${selectedParcel.fpid}`}
                                        size={256}
                                        level="H"
                                    />
                                </div>
                                <div className="text-center space-y-2">
                                    <p className="font-semibold text-lg">
                                        Parcel #{selectedParcel.parcel_number || 'N/A'}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        FPID: {selectedParcel.fpid}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        Farm: {farm.farm_name}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        Owner: {farm.farmer.first_name} {farm.farmer.last_name}
                                    </p>
                                </div>
                                <Button 
                                    variant="outline" 
                                    className="w-full"
                                    onClick={() => {
                                        const url = `${window.location.origin}/farm-parcel/profile/${selectedParcel.fpid}`;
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
