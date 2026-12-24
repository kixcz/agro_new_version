import { useEffect, useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Dialog, DialogOverlay, DialogPortal } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    FileText,
    Download,
    Eye,
    ExternalLink,
    Maximize2,
    Save,
    History,
    User,
    Tractor,
    ClipboardCheck,
    X,
    LoaderCircle,
    CheckCircle2,
    ArrowRight,
    Clock,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface RsbsaParcel {
    barangay: string;
    municipality_province: string;
    total_area_ha: string;
    within_ancestral_domain: string;
    is_arb: string;
    ownership_doc_code: string;
    ownership_type: string;
    land_owner_name: string;
    owner_rsbsa_number: string;
    rotational_tiller_name: string;
    rotational_tiller_rsbsa: string;
    remarks: string;
    cropping_schedule: string;
    commodity: string;
    size_ha: string;
    no_of_heads_trees: string;
    farm_type: string;
    organic_agri: string;
}

interface RsbsaFormData {
    transaction_code_type: string;
    transaction_code: string;
    rsbsa_number: string;
    surname: string;
    first_name: string;
    middle_name: string;
    no_middle_name: boolean;
    extension_name: string;
    no_extension_name: boolean;
    sex: string;
    house_lot_purok: string;
    street_sitio_subdivision: string;
    barangay: string;
    municipality_city: string;
    province: string;
    region: string;
    date_of_birth: string;
    place_of_birth_city: string;
    place_of_birth_province: string;
    mobile_number: string;
    owns_mobile: string;
    mobile_owner_name: string;
    mobile_owner_relationship: string;
    mothers_maiden_first: string;
    mothers_maiden_middle: string;
    mothers_maiden_surname: string;
    mothers_maiden_ext: string;
    civil_status: string;
    spouse_first: string;
    spouse_middle: string;
    spouse_surname: string;
    spouse_ext: string;
    highest_formal_education: string;
    valid_id_type: string;
    valid_id_number: string;
    religion: string;
    religion_other: string;
    is_ip: string;
    ip_group: string;
    is_pwd: string;
    is_4ps: string;
    org_1: string;
    org_2: string;
    org_3: string;
    main_livelihood: string;
    parcels: RsbsaParcel[];
    date_signed: string;
    barangay_chairperson: string;
    cafc_mafc_chairperson: string;
    city_municipal_agriculturist: string;
    enumerator: string;
}

interface AuditEntry {
    id: number;
    event: string;
    user_name: string;
    user_role: string;
    description: string;
    old_values: Record<string, any>;
    new_values: Record<string, any>;
    created_at: string;
    created_at_human: string;
}

interface RsbsaFormModalProps {
    farmerId: number;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

type ModalTab = 'personal' | 'parcels' | 'livelihood' | 'preview' | 'history';

function formatFieldLabel(key: string): string {
    return key
        .replace(/^parcel_(\d+)\./, 'Parcel $1 • ')
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function RsbsaFormModal({ farmerId, open, onOpenChange }: RsbsaFormModalProps) {
    const [activeTab, setActiveTab] = useState<ModalTab>('personal');
    const [previewVersion, setPreviewVersion] = useState(0);
    const [isFullPreviewOpen, setIsFullPreviewOpen] = useState(false);

    const handleDownloadDocx = async () => {
        if (dirty) {
            await saveChanges();
        }
        window.open(`/admin/farmers/${farmerId}/rsbsa-form/docx`, '_blank', 'noopener,noreferrer');
    };

    const handleOpenPreviewTab = async () => {
        if (dirty) {
            await saveChanges();
        }
        setPreviewVersion((v) => v + 1);
        setActiveTab('preview');
    };
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [farmerName, setFarmerName] = useState('');
    const [form, setForm] = useState<RsbsaFormData | null>(null);
    const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
    const [feedback, setFeedback] = useState<string | null>(null);
    const [dirty, setDirty] = useState(false);

    const loadData = async () => {
        setLoading(true);
        setFeedback(null);
        try {
            const res = await fetch(`/admin/farmers/${farmerId}/rsbsa-form`, {
                headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
            });
            if (res.ok) {
                const json = await res.json();
                setFarmerName(json.farmer_name || '');
                setForm(json.form_data);
                setAuditLogs(json.audit_logs || []);
                setDirty(false);
            }
        } catch (err) {
            console.error('Failed to load RSBSA form data:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (open && farmerId) {
            loadData();
        }
    }, [open, farmerId]);

    const updateField = <K extends keyof RsbsaFormData>(key: K, value: RsbsaFormData[K]) => {
        setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
        setDirty(true);
    };

    const updateParcel = (index: number, key: keyof RsbsaParcel, value: string) => {
        setForm((prev) => {
            if (!prev) return prev;
            const nextParcels = [...prev.parcels];
            nextParcels[index] = { ...nextParcels[index], [key]: value };
            return { ...prev, parcels: nextParcels };
        });
        setDirty(true);
    };

    const saveChanges = async (): Promise<boolean> => {
        if (!form) return false;
        setSaving(true);
        setFeedback(null);
        try {
            const csrfToken =
                document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content || '';
            const res = await fetch(`/admin/farmers/${farmerId}/rsbsa-form`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: JSON.stringify({ form_data: form }),
            });
            if (res.ok) {
                const json = await res.json();
                setForm(json.form_data);
                setAuditLogs(json.audit_logs || []);
                setDirty(false);
                setFeedback(json.message || 'Changes saved and tracked.');
                return true;
            }
        } catch (err) {
            console.error('Failed to save RSBSA form:', err);
        } finally {
            setSaving(false);
        }
        return false;
    };

    const handleDownload = async () => {
        if (dirty) {
            await saveChanges();
        }
        window.open(`/admin/farmers/${farmerId}/rsbsa-form/print`, '_blank', 'noopener,noreferrer');
        // Refresh audit logs shortly after opening print view so the download event shows up
        setTimeout(() => {
            loadData();
        }, 800);
    };

    return (
        <>
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogPortal>
                <DialogOverlay className="bg-black/55 backdrop-blur-[1px]" />
                <DialogPrimitive.Content className="fixed left-[50%] top-[50%] z-50 flex max-h-[90vh] w-[96vw] max-w-5xl translate-x-[-50%] translate-y-[-50%] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-slate-200 bg-gradient-to-r from-[#003725] to-[#155e3b] px-6 py-4 text-white dark:border-slate-800">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
                                <FileText className="h-5 w-5 text-[#b2da80]" />
                            </div>
                            <div>
                                <DialogPrimitive.Title className="text-base font-bold">
                                    RSBSA Enrollment Form (Revised 01-2024)
                                </DialogPrimitive.Title>
                                <DialogPrimitive.Description className="text-xs text-[#b2da80]">
                                    Configure parameters for {farmerName || `Farmer #${farmerId}`} • Every saved change is tracked in the audit log
                                </DialogPrimitive.Description>
                            </div>
                        </div>
                        <DialogPrimitive.Close
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
                            aria-label="Close"
                        >
                            <X className="h-4 w-4" />
                        </DialogPrimitive.Close>
                    </div>

                    {/* Tabs */}
                    <div className="flex items-center gap-1 border-b border-slate-200 bg-slate-50 px-6 py-2 dark:border-slate-800 dark:bg-slate-950/50 overflow-x-auto">
                        {[
                            { id: 'personal' as ModalTab, label: 'Part 1: Personal Info', icon: User },
                            { id: 'parcels' as ModalTab, label: 'Part 3: Farm Parcels', icon: Tractor },
                            { id: 'livelihood' as ModalTab, label: 'Part 2 & 4: Livelihood & Signatories', icon: ClipboardCheck },
                            { id: 'preview' as ModalTab, label: 'Preview Form', icon: Eye },
                            { id: 'history' as ModalTab, label: `Change History (${auditLogs.length})`, icon: History },
                        ].map((tab) => {
                            const Icon = tab.icon;
                            const isActive = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => (tab.id === 'preview' ? handleOpenPreviewTab() : setActiveTab(tab.id))}
                                    className={cn(
                                        'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                                        isActive
                                            ? 'bg-[#003725] text-white shadow-xs'
                                            : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800',
                                    )}
                                >
                                    <Icon className="h-3.5 w-3.5" />
                                    <span>{tab.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Feedback Banner */}
                    {feedback && (
                        <div className="flex items-center gap-2 border-b border-emerald-200 bg-emerald-50 px-6 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300">
                            <CheckCircle2 className="h-4 w-4 shrink-0" />
                            <span>{feedback}</span>
                        </div>
                    )}

                    {/* Body */}
                    <div className="flex-1 overflow-y-auto p-6">
                        {loading || !form ? (
                            <div className="flex h-64 flex-col items-center justify-center gap-2 text-slate-500">
                                <LoaderCircle className="h-6 w-6 animate-spin text-[#003725]" />
                                <p className="text-xs font-medium">Loading farmer RSBSA parameters...</p>
                            </div>
                        ) : activeTab === 'personal' ? (
                            <div className="space-y-5">
                                {/* Header & Transaction Code */}
                                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                                    <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#003725] dark:text-emerald-400">
                                        Transaction &amp; RSBSA Identification
                                    </h4>
                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                                        <div>
                                            <Label className="text-xs">RSBSA Number</Label>
                                            <Input
                                                value={form.rsbsa_number}
                                                onChange={(e) => updateField('rsbsa_number', e.target.value)}
                                                placeholder="e.g. 11-24-03-001-000123"
                                                className="mt-1 h-9 text-xs"
                                            />
                                        </div>
                                        <div>
                                            <Label className="text-xs">Transaction Code Type</Label>
                                            <select
                                                value={form.transaction_code_type}
                                                onChange={(e) => updateField('transaction_code_type', e.target.value)}
                                                className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                                            >
                                                <option value="pcn">With PhilID / ePhilID (PCN)</option>
                                                <option value="trn">No PhilID / ePhilID (TRN)</option>
                                            </select>
                                        </div>
                                        <div>
                                            <Label className="text-xs">PCN / TRN Code</Label>
                                            <Input
                                                value={form.transaction_code}
                                                onChange={(e) => updateField('transaction_code', e.target.value)}
                                                placeholder="16-digit code"
                                                className="mt-1 h-9 text-xs"
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Name & Sex */}
                                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                                    <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#003725] dark:text-emerald-400">
                                        Full Name &amp; Sex
                                    </h4>
                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
                                        <div>
                                            <Label className="text-xs">Surname</Label>
                                            <Input value={form.surname} onChange={(e) => updateField('surname', e.target.value)} className="mt-1 h-9 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-xs">First Name</Label>
                                            <Input value={form.first_name} onChange={(e) => updateField('first_name', e.target.value)} className="mt-1 h-9 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-xs">Middle Name</Label>
                                            <Input value={form.middle_name} onChange={(e) => updateField('middle_name', e.target.value)} className="mt-1 h-9 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-xs">Extension Name</Label>
                                            <Input value={form.extension_name} onChange={(e) => updateField('extension_name', e.target.value)} placeholder="Jr., Sr., III" className="mt-1 h-9 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-xs">Sex</Label>
                                            <select
                                                value={form.sex}
                                                onChange={(e) => updateField('sex', e.target.value)}
                                                className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                                            >
                                                <option value="">Select</option>
                                                <option value="Male">Male</option>
                                                <option value="Female">Female</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                {/* Permanent Address */}
                                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                                    <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#003725] dark:text-emerald-400">
                                        Permanent Address
                                    </h4>
                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                                        <div>
                                            <Label className="text-xs">House/Lot/Bldg No./Purok</Label>
                                            <Input value={form.house_lot_purok} onChange={(e) => updateField('house_lot_purok', e.target.value)} className="mt-1 h-9 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-xs">Street/Sitio/Subdivision</Label>
                                            <Input value={form.street_sitio_subdivision} onChange={(e) => updateField('street_sitio_subdivision', e.target.value)} className="mt-1 h-9 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-xs">Barangay</Label>
                                            <Input value={form.barangay} onChange={(e) => updateField('barangay', e.target.value)} className="mt-1 h-9 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-xs">City / Municipality</Label>
                                            <Input value={form.municipality_city} onChange={(e) => updateField('municipality_city', e.target.value)} className="mt-1 h-9 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-xs">Province</Label>
                                            <Input value={form.province} onChange={(e) => updateField('province', e.target.value)} className="mt-1 h-9 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-xs">Region</Label>
                                            <Input value={form.region} onChange={(e) => updateField('region', e.target.value)} className="mt-1 h-9 text-xs" />
                                        </div>
                                    </div>
                                </div>

                                {/* Birth, Contact, Civil Status, Education, ID, Special Classifications */}
                                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                                    <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#003725] dark:text-emerald-400">
                                        Personal Details, Contact &amp; Classifications
                                    </h4>
                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                                        <div>
                                            <Label className="text-xs">Date of Birth</Label>
                                            <Input type="date" value={form.date_of_birth} onChange={(e) => updateField('date_of_birth', e.target.value)} className="mt-1 h-9 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-xs">Place of Birth (City/Mun)</Label>
                                            <Input value={form.place_of_birth_city} onChange={(e) => updateField('place_of_birth_city', e.target.value)} className="mt-1 h-9 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-xs">Mobile Number</Label>
                                            <Input value={form.mobile_number} onChange={(e) => updateField('mobile_number', e.target.value)} className="mt-1 h-9 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-xs">Civil Status</Label>
                                            <select
                                                value={form.civil_status}
                                                onChange={(e) => updateField('civil_status', e.target.value)}
                                                className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                                            >
                                                <option value="">Select</option>
                                                <option value="Single">Single</option>
                                                <option value="Married">Married</option>
                                                <option value="Widow/er">Widow/er</option>
                                                <option value="Legally Separated">Legally Separated</option>
                                            </select>
                                        </div>
                                        <div>
                                            <Label className="text-xs">Highest Formal Education</Label>
                                            <Input value={form.highest_formal_education} onChange={(e) => updateField('highest_formal_education', e.target.value)} className="mt-1 h-9 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-xs">Religion</Label>
                                            <Input value={form.religion} onChange={(e) => updateField('religion', e.target.value)} className="mt-1 h-9 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-xs">Valid ID Type</Label>
                                            <Input value={form.valid_id_type} onChange={(e) => updateField('valid_id_type', e.target.value)} placeholder="PhilID, Voter's ID..." className="mt-1 h-9 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-xs">Valid ID Number</Label>
                                            <Input value={form.valid_id_number} onChange={(e) => updateField('valid_id_number', e.target.value)} className="mt-1 h-9 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-xs">Indigenous Peoples (IP)?</Label>
                                            <select value={form.is_ip} onChange={(e) => updateField('is_ip', e.target.value)} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs">
                                                <option value="No">No</option>
                                                <option value="Yes">Yes</option>
                                            </select>
                                        </div>
                                        <div>
                                            <Label className="text-xs">ICC/IP Group Name</Label>
                                            <Input value={form.ip_group} onChange={(e) => updateField('ip_group', e.target.value)} className="mt-1 h-9 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-xs">PWD?</Label>
                                            <select value={form.is_pwd} onChange={(e) => updateField('is_pwd', e.target.value)} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs">
                                                <option value="No">No</option>
                                                <option value="Yes">Yes</option>
                                            </select>
                                        </div>
                                        <div>
                                            <Label className="text-xs">4Ps Beneficiary?</Label>
                                            <select value={form.is_4ps} onChange={(e) => updateField('is_4ps', e.target.value)} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs">
                                                <option value="No">No</option>
                                                <option value="Yes">Yes</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                {/* Organizations */}
                                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                                    <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#003725] dark:text-emerald-400">
                                        FCA / IA / Cooperative / Organization Memberships
                                    </h4>
                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                                        <div>
                                            <Label className="text-xs">Organization 1</Label>
                                            <Input value={form.org_1} onChange={(e) => updateField('org_1', e.target.value)} className="mt-1 h-9 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-xs">Organization 2</Label>
                                            <Input value={form.org_2} onChange={(e) => updateField('org_2', e.target.value)} className="mt-1 h-9 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-xs">Organization 3</Label>
                                            <Input value={form.org_3} onChange={(e) => updateField('org_3', e.target.value)} className="mt-1 h-9 text-xs" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : activeTab === 'parcels' ? (
                            <div className="space-y-4">
                                {form.parcels.map((parcel, idx) => (
                                    <div key={idx} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                                        <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#003725] dark:text-emerald-400">
                                            Farm Parcel #{idx + 1}
                                        </h4>
                                        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                                            <div>
                                                <Label className="text-xs">Barangay</Label>
                                                <Input value={parcel.barangay} onChange={(e) => updateParcel(idx, 'barangay', e.target.value)} className="mt-1 h-9 text-xs" />
                                            </div>
                                            <div>
                                                <Label className="text-xs">City/Mun, Province</Label>
                                                <Input value={parcel.municipality_province} onChange={(e) => updateParcel(idx, 'municipality_province', e.target.value)} className="mt-1 h-9 text-xs" />
                                            </div>
                                            <div>
                                                <Label className="text-xs">Total Parcel Area (Ha)</Label>
                                                <Input value={parcel.total_area_ha} onChange={(e) => updateParcel(idx, 'total_area_ha', e.target.value)} className="mt-1 h-9 text-xs" />
                                            </div>
                                            <div>
                                                <Label className="text-xs">Ownership / Tenure</Label>
                                                <select
                                                    value={parcel.ownership_type}
                                                    onChange={(e) => updateParcel(idx, 'ownership_type', e.target.value)}
                                                    className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                                                >
                                                    <option value="">Select</option>
                                                    <option value="Registered Owner">Registered Owner</option>
                                                    <option value="Tenant">Tenant</option>
                                                    <option value="Lessee">Lessee</option>
                                                    <option value="Others">Others</option>
                                                </select>
                                            </div>
                                            <div>
                                                <Label className="text-xs">Commodity</Label>
                                                <Input value={parcel.commodity} onChange={(e) => updateParcel(idx, 'commodity', e.target.value)} className="mt-1 h-9 text-xs" />
                                            </div>
                                            <div>
                                                <Label className="text-xs">Cropping Schedule</Label>
                                                <Input value={parcel.cropping_schedule} onChange={(e) => updateParcel(idx, 'cropping_schedule', e.target.value)} placeholder="Ex: Jan-Mar" className="mt-1 h-9 text-xs" />
                                            </div>
                                            <div>
                                                <Label className="text-xs">Farm Type (1-4 / N/A)</Label>
                                                <select
                                                    value={parcel.farm_type}
                                                    onChange={(e) => updateParcel(idx, 'farm_type', e.target.value)}
                                                    className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                                                >
                                                    <option value="">Select</option>
                                                    <option value="1">1 - Irrigated</option>
                                                    <option value="2">2 - Rainfed Upland</option>
                                                    <option value="3">3 - Rainfed Lowland</option>
                                                    <option value="4">4 - Urban/Peri-Urban</option>
                                                    <option value="N/A">N/A - Fisheries</option>
                                                </select>
                                            </div>
                                            <div>
                                                <Label className="text-xs">Organic Agri? (Y/N)</Label>
                                                <select
                                                    value={parcel.organic_agri}
                                                    onChange={(e) => updateParcel(idx, 'organic_agri', e.target.value)}
                                                    className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                                                >
                                                    <option value="">Select</option>
                                                    <option value="Y">Yes (Y)</option>
                                                    <option value="N">No (N)</option>
                                                </select>
                                            </div>
                                            <div>
                                                <Label className="text-xs">Land Owner Name</Label>
                                                <Input value={parcel.land_owner_name} onChange={(e) => updateParcel(idx, 'land_owner_name', e.target.value)} className="mt-1 h-9 text-xs" />
                                            </div>
                                            <div>
                                                <Label className="text-xs">Proof of Ownership Code (a-m)</Label>
                                                <Input value={parcel.ownership_doc_code} onChange={(e) => updateParcel(idx, 'ownership_doc_code', e.target.value)} placeholder="e.g. (i) Title" className="mt-1 h-9 text-xs" />
                                            </div>
                                            <div className="md:col-span-2">
                                                <Label className="text-xs">Remarks</Label>
                                                <Input value={parcel.remarks} onChange={(e) => updateParcel(idx, 'remarks', e.target.value)} className="mt-1 h-9 text-xs" />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : activeTab === 'livelihood' ? (
                            <div className="space-y-5">
                                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                                    <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#003725] dark:text-emerald-400">
                                        Part 2: Main Livelihood Profile
                                    </h4>
                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                        <div>
                                            <Label className="text-xs">Main Livelihood</Label>
                                            <select
                                                value={form.main_livelihood}
                                                onChange={(e) => updateField('main_livelihood', e.target.value)}
                                                className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                                            >
                                                <option value="farmer">Farmer (Magsasaka)</option>
                                                <option value="farm_worker">Farm Worker (Manggagawa sa Sakahan)</option>
                                                <option value="fisher">Fisher (Mangingisda)</option>
                                                <option value="agri_youth">Agri-Youth</option>
                                            </select>
                                        </div>
                                        <div>
                                            <Label className="text-xs">Date Signed</Label>
                                            <Input type="date" value={form.date_signed} onChange={(e) => updateField('date_signed', e.target.value)} className="mt-1 h-9 text-xs" />
                                        </div>
                                    </div>
                                </div>

                                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                                    <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#003725] dark:text-emerald-400">
                                        Part 4: Verification Signatories
                                    </h4>
                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                        <div>
                                            <Label className="text-xs">Barangay Chairperson / ICC/IPS Leader</Label>
                                            <Input value={form.barangay_chairperson} onChange={(e) => updateField('barangay_chairperson', e.target.value)} className="mt-1 h-9 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-xs">C/MAFC Chairperson</Label>
                                            <Input value={form.cafc_mafc_chairperson} onChange={(e) => updateField('cafc_mafc_chairperson', e.target.value)} className="mt-1 h-9 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-xs">City/Municipal Agriculturist (C/MA)</Label>
                                            <Input value={form.city_municipal_agriculturist} onChange={(e) => updateField('city_municipal_agriculturist', e.target.value)} className="mt-1 h-9 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-xs">Enumerator</Label>
                                            <Input value={form.enumerator} onChange={(e) => updateField('enumerator', e.target.value)} className="mt-1 h-9 text-xs" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : activeTab === 'history' ? (
                            /* Change History (Audit Log) Tab */
                            <div className="space-y-3">
                                {auditLogs.length === 0 ? (
                                    <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 text-center text-slate-500">
                                        <History className="mb-2 h-6 w-6 opacity-50" />
                                        <p className="text-sm font-semibold">No RSBSA changes recorded yet</p>
                                        <p className="text-xs">Edits and form downloads will appear here with user attribution and field diffs.</p>
                                    </div>
                                ) : (
                                    auditLogs.map((log) => (
                                        <div key={log.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/40">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className={cn(
                                                            'rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase',
                                                            log.event === 'updated'
                                                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                                                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
                                                        )}
                                                    >
                                                        {log.event}
                                                    </span>
                                                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                                                        {log.user_name}
                                                    </span>
                                                    <span className="text-[11px] capitalize text-slate-500">({log.user_role})</span>
                                                </div>
                                                <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                                                    <Clock className="h-3 w-3" />
                                                    {log.created_at}
                                                </span>
                                            </div>
                                            <p className="mt-1.5 text-xs text-slate-700 dark:text-slate-300">{log.description}</p>

                                            {log.event === 'updated' && log.new_values && Object.keys(log.new_values).length > 0 && (
                                                <div className="mt-3 space-y-1.5 rounded-lg border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
                                                    {Object.entries(log.new_values).map(([field, newVal]) => (
                                                        <div key={field} className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                                            <span className="font-semibold text-slate-700 dark:text-slate-200">
                                                                {formatFieldLabel(field)}:
                                                            </span>
                                                            <span className="rounded bg-rose-50 px-1.5 py-0.5 text-rose-700 line-through dark:bg-rose-950/60 dark:text-rose-300">
                                                                {String(log.old_values?.[field] ?? '—') || '—'}
                                                            </span>
                                                            <ArrowRight className="h-3 w-3 text-slate-400" />
                                                            <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                                                {String(newVal ?? '—') || '—'}
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    ))
                                )}
                            </div>
                        ) : activeTab === 'preview' ? (
                            <div className="flex h-[58vh] flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-800 dark:border-slate-800">
                                <div className="flex items-center justify-between border-b border-slate-700 bg-slate-900 px-3.5 py-2 text-xs text-slate-200">
                                    <span className="font-semibold">Live RSBSA Enrollment Form (01-2024) Preview</span>
                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => setPreviewVersion((v) => v + 1)}
                                            className="rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white/20"
                                        >
                                            Refresh
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setIsFullPreviewOpen(true)}
                                            className="inline-flex items-center gap-1 rounded-md bg-[#82b03a] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#6f9a2f]"
                                        >
                                            <Maximize2 className="h-3 w-3" />
                                            Full Preview
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => window.open(`/admin/farmers/${farmerId}/rsbsa-form/print?preview=1&v=${previewVersion}`, '_blank', 'noopener,noreferrer')}
                                            className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white/20"
                                        >
                                            <ExternalLink className="h-3 w-3" />
                                            New Tab
                                        </button>
                                    </div>
                                </div>
                                <iframe
                                    key={previewVersion}
                                    src={`/admin/farmers/${farmerId}/rsbsa-form/print?preview=1&v=${previewVersion}`}
                                    title="RSBSA Enrollment Form Preview"
                                    className="h-full w-full flex-1 border-0"
                                />
                            </div>
                        ) : null}
                    </div>

                    {/* Footer Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                        <div className="text-xs text-slate-500">
                            {dirty ? (
                                <span className="font-semibold text-amber-600 dark:text-amber-400">
                                    You have unsaved changes — saving will log your edits.
                                </span>
                            ) : (
                                <span>All parameters synced with farmer profile.</span>
                            )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleOpenPreviewTab}
                                disabled={saving || loading}
                                className="gap-1.5"
                            >
                                <Eye className="h-3.5 w-3.5" />
                                Preview
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={saveChanges}
                                disabled={saving || loading || !dirty}
                                className="gap-1.5"
                            >
                                {saving ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                                Save Changes
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleDownloadDocx}
                                disabled={saving || loading}
                                className="gap-1.5 border-[#003725]/40 text-[#003725] hover:bg-emerald-50"
                            >
                                <FileText className="h-3.5 w-3.5" />
                                Download DOCX
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                onClick={handleDownload}
                                disabled={saving || loading}
                                className="gap-1.5 bg-[#003725] text-white hover:bg-[#004d34]"
                            >
                                <Download className="h-3.5 w-3.5" />
                                {dirty ? 'Save & Download PDF' : 'Download PDF'}
                            </Button>
                        </div>
                    </div>
                </DialogPrimitive.Content>
            </DialogPortal>
        </Dialog>

        {/* Full-Screen RSBSA Form Preview Modal */}
        <Dialog open={isFullPreviewOpen} onOpenChange={setIsFullPreviewOpen}>
            <DialogPortal>
                <DialogOverlay className="bg-black/75 backdrop-blur-xs" />
                <DialogPrimitive.Content className="fixed inset-3 z-[70] flex flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl">
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-[#003725] px-5 py-3 text-white">
                        <div className="flex items-center gap-2">
                            <Eye className="h-4 w-4 text-[#b2da80]" />
                            <DialogPrimitive.Title className="text-sm font-bold">
                                Full Preview — RSBSA Enrollment Form (01-2024)
                            </DialogPrimitive.Title>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                onClick={handleDownloadDocx}
                                className="h-8 gap-1.5 bg-white/15 text-xs text-white hover:bg-white/25"
                            >
                                <FileText className="h-3.5 w-3.5" />
                                Download DOCX
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                onClick={handleDownload}
                                className="h-8 gap-1.5 bg-[#82b03a] text-xs font-semibold text-white hover:bg-[#6f9a2f]"
                            >
                                <Download className="h-3.5 w-3.5" />
                                Download PDF
                            </Button>
                            <button
                                type="button"
                                onClick={() => setIsFullPreviewOpen(false)}
                                className="ml-1 rounded-lg p-1.5 text-white/80 hover:bg-white/15"
                                aria-label="Close full preview"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                    <div className="flex-1 bg-slate-800">
                        {isFullPreviewOpen && (
                            <iframe
                                src={`/admin/farmers/${farmerId}/rsbsa-form/print?preview=1&v=${previewVersion}`}
                                title="Full RSBSA Enrollment Form Preview"
                                className="h-full w-full border-0"
                            />
                        )}
                    </div>
                </DialogPrimitive.Content>
            </DialogPortal>
        </Dialog>
        </>
    );
}
