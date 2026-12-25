import { router, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    Calendar,
    Download,
    ExternalLink,
    Eye,
    File,
    FileCheck2,
    FileImage,
    FileText,
    FolderArchive,
    Loader2,
    Plus,
    Search,
    Trash2,
    Upload,
    User,
    X,
} from 'lucide-react';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

export interface FarmerDocumentRecord {
    id: number;
    farmer_id: number;
    id_type: string;
    document_name?: string | null;
    id_number?: string | null;
    file_path: string;
    original_filename?: string | null;
    mime_type?: string | null;
    file_size?: number | null;
    notes?: string | null;
    uploaded_by?: number | null;
    uploaded_by_user?: { first_name?: string; last_name?: string; email?: string } | null;
    uploadedBy?: { first_name?: string; last_name?: string; email?: string } | null;
    created_at: string;
    updated_at?: string;
}

const DOCUMENT_TYPES = [
    { value: 'Proof of Ownership', label: 'Proof of Ownership' },
    { value: 'Land Title (TCT / OCT)', label: 'Land Title (TCT / OCT)' },
    { value: 'Tax Declaration', label: 'Tax Declaration' },
    { value: 'Lease / Tenancy Agreement', label: 'Lease / Tenancy Agreement' },
    { value: 'Government ID', label: 'Government ID' },
    { value: 'RSBSA Enrollment Form', label: 'RSBSA Enrollment Form' },
    { value: 'Barangay Certification', label: 'Barangay Certification' },
    { value: 'Farm Sketch / Survey Map', label: 'Farm Sketch / Survey Map' },
    { value: 'Other Document', label: 'Other Document' },
];

function formatFileSize(bytes?: number | null): string {
    if (!bytes || bytes <= 0) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isImageDoc(doc: FarmerDocumentRecord): boolean {
    if (doc.mime_type?.startsWith('image/')) return true;
    return /\.(jpg|jpeg|png|webp|gif)$/i.test(doc.file_path || '');
}

function isPdfDoc(doc: FarmerDocumentRecord): boolean {
    if (doc.mime_type === 'application/pdf') return true;
    return /\.pdf$/i.test(doc.file_path || '');
}

function getFileUrl(filePath: string): string {
    if (!filePath) return '';
    if (filePath.startsWith('http') || filePath.startsWith('/storage/')) return filePath;
    return `/storage/${filePath}`;
}

function getUploaderName(doc: FarmerDocumentRecord): string {
    const u = doc.uploaded_by_user || doc.uploadedBy;
    if (!u) return 'System';
    const full = `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim();
    return full || u.email || 'Admin';
}

import DocumentPreview from '@/components/documents/DocumentPreview';
import {
    FarmerRecordDetailModal,
    type ProfileAuditLog,
    type RecordDetailConfig,
} from '@/components/farmer-record-detail-modal';

interface FarmerDocumentsTabProps {
    farmerId: number;
    farmerName: string;
    documents: FarmerDocumentRecord[];
    auditLogs?: ProfileAuditLog[];
}

export function FarmerDocumentsTab({ farmerId, farmerName, documents, auditLogs = [] }: FarmerDocumentsTabProps) {
    const { errors } = usePage<{ errors: Record<string, string> }>().props;
    const [detailRecord, setDetailRecord] = useState<RecordDetailConfig | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedType, setSelectedType] = useState<string>('all');
    const [isUploadOpen, setIsUploadOpen] = useState(false);
    const [previewDoc, setPreviewDoc] = useState<FarmerDocumentRecord | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<FarmerDocumentRecord | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);

    const [formData, setFormData] = useState({
        id_type: 'Proof of Ownership',
        document_name: '',
        id_number: '',
        notes: '',
        file: null as File | null,
    });

    useEffect(() => {
        if (!formData.file || !formData.file.type.startsWith('image/')) {
            setFilePreviewUrl(null);
            return;
        }
        const url = URL.createObjectURL(formData.file);
        setFilePreviewUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [formData.file]);

    const resetForm = () => {
        setFormData({
            id_type: 'Proof of Ownership',
            document_name: '',
            id_number: '',
            notes: '',
            file: null,
        });
    };

    const availableTypes = useMemo(() => {
        const counts = new Map<string, number>();
        for (const doc of documents) {
            const t = doc.id_type || 'Other Document';
            counts.set(t, (counts.get(t) || 0) + 1);
        }
        return Array.from(counts.entries());
    }, [documents]);

    const filteredDocuments = useMemo(() => {
        const term = searchTerm.trim().toLowerCase();
        return documents.filter((doc) => {
            const matchesType = selectedType === 'all' || doc.id_type === selectedType;
            const matchesSearch =
                term === '' ||
                (doc.document_name || '').toLowerCase().includes(term) ||
                (doc.id_type || '').toLowerCase().includes(term) ||
                (doc.id_number || '').toLowerCase().includes(term) ||
                (doc.original_filename || '').toLowerCase().includes(term) ||
                (doc.notes || '').toLowerCase().includes(term);
            return matchesType && matchesSearch;
        });
    }, [documents, searchTerm, selectedType]);

    const handleUploadSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.file || !formData.document_name.trim()) return;

        const payload = new FormData();
        payload.append('id_type', formData.id_type);
        payload.append('document_name', formData.document_name.trim());
        if (formData.id_number.trim()) payload.append('id_number', formData.id_number.trim());
        if (formData.notes.trim()) payload.append('notes', formData.notes.trim());
        payload.append('file', formData.file);

        setIsSubmitting(true);
        router.post(route('admin.farmers.documents.store', farmerId), payload, {
            preserveScroll: true,
            onSuccess: () => {
                setIsUploadOpen(false);
                resetForm();
            },
            onFinish: () => setIsSubmitting(false),
        });
    };

    const handleDelete = () => {
        if (!deleteTarget) return;
        setIsDeleting(true);
        router.delete(route('admin.farmers.documents.destroy', { farmer: farmerId, document: deleteTarget.id }), {
            preserveScroll: true,
            onSuccess: () => {
                setDeleteTarget(null);
            },
            onFinish: () => setIsDeleting(false),
        });
    };

    return (
        <div className="space-y-5">
            {/* Main Documents Vault Card */}
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-card">
                {/* Header */}
                <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/50 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-muted/20">
                    <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70 dark:bg-emerald-950/70 dark:text-emerald-300 dark:ring-emerald-900">
                            <FolderArchive className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                                    Farmer Documents &amp; Soft Copies
                                </h2>
                                <Badge variant="secondary" className="rounded-full text-[11px] font-semibold tabular-nums">
                                    {documents.length} {documents.length === 1 ? 'File' : 'Files'}
                                </Badge>
                            </div>
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                Scanned copies of proof of ownership, land titles, tax declarations, valid IDs, and supporting documents.
                            </p>
                        </div>
                    </div>

                    <Button
                        type="button"
                        size="sm"
                        className="h-9 gap-1.5 rounded-lg font-semibold shadow-2xs"
                        onClick={() => {
                            resetForm();
                            setIsUploadOpen(true);
                        }}
                    >
                        <Upload className="h-4 w-4" aria-hidden="true" />
                        <span>Upload Document</span>
                    </Button>
                </div>

                {/* Filter & Search Bar */}
                <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-3.5 md:flex-row md:items-center md:justify-between dark:border-slate-800">
                    <div className="relative max-w-sm flex-1">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                        <Input
                            aria-label="Search farmer documents"
                            placeholder="Search document title, type, reference #, or notes..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="h-9 rounded-lg bg-background pl-9 pr-8 text-xs"
                        />
                        {searchTerm && (
                            <button
                                type="button"
                                aria-label="Clear search"
                                onClick={() => setSearchTerm('')}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => setSelectedType('all')}
                            aria-pressed={selectedType === 'all'}
                            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                                selectedType === 'all'
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            All ({documents.length})
                        </button>
                        {availableTypes.map(([type, count]) => (
                            <button
                                key={type}
                                type="button"
                                onClick={() => setSelectedType(type)}
                                aria-pressed={selectedType === type}
                                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                                    selectedType === type
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'border-border bg-background text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                {type} ({count})
                            </button>
                        ))}
                    </div>
                </div>

                {/* Documents Grid */}
                <div className="p-5">
                    {filteredDocuments.length === 0 ? (
                        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 py-14 text-center dark:border-slate-800">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                                <FileCheck2 className="h-6 w-6" aria-hidden="true" />
                            </div>
                            <h3 className="mt-3 text-sm font-semibold text-foreground">
                                {documents.length === 0 ? 'No documents uploaded yet' : 'No matching documents'}
                            </h3>
                            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                                {documents.length === 0
                                    ? `Upload scanned or soft copies of proof of ownership, land titles, valid IDs, or certificates for ${farmerName}.`
                                    : 'Try a different search keyword or select another document category.'}
                            </p>
                            {documents.length === 0 && (
                                <Button
                                    type="button"
                                    size="sm"
                                    className="mt-4 gap-1.5"
                                    onClick={() => {
                                        resetForm();
                                        setIsUploadOpen(true);
                                    }}
                                >
                                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                    Upload First Document
                                </Button>
                            )}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {filteredDocuments.map((doc) => {
                                const fileUrl = getFileUrl(doc.file_path);
                                const isImg = isImageDoc(doc);
                                const isPdf = isPdfDoc(doc);
                                const displayTitle = doc.document_name || doc.original_filename || doc.id_type;

                                return (
                                    <article
                                        key={doc.id}
                                        onClick={() =>
                                            setDetailRecord({
                                                entityType: 'document',
                                                entityId: doc.id,
                                                title: displayTitle,
                                                subtitle: `Uploaded for ${farmerName}`,
                                                badges: [{ label: doc.id_type }],
                                                photos: isImg ? [fileUrl] : [],
                                                fields: [
                                                    { label: 'Document Type', value: doc.id_type },
                                                    { label: 'Document Name', value: displayTitle },
                                                    { label: 'Reference / ID Number', value: doc.id_number, mono: true },
                                                    { label: 'Uploaded By', value: getUploaderName(doc) },
                                                    { label: 'Uploaded At', value: doc.created_at ? new Date(doc.created_at).toLocaleString() : '—' },
                                                    { label: 'File Name', value: doc.original_filename },
                                                ],
                                                notes: doc.notes,
                                                fileUrl,
                                            })
                                        }
                                        className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-border/80 bg-card transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                                    >
                                        {/* Preview Banner */}
                                        <div
                                            className="relative flex aspect-[16/9] cursor-pointer items-center justify-center overflow-hidden border-b border-border/60 bg-muted/35"
                                            onClick={(e) => {
    e.stopPropagation();
    setPreviewDoc(doc);
}}
                                        >
                                            {isImg ? (
                                                <img
                                                    src={fileUrl}
                                                    alt={displayTitle}
                                                    loading="lazy"
                                                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                                                />
                                            ) : isPdf ? (
                                                <div className="flex flex-col items-center gap-1.5 text-rose-600 dark:text-rose-400">
                                                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/10 ring-1 ring-rose-500/20">
                                                        <FileText className="h-6 w-6" aria-hidden="true" />
                                                    </div>
                                                    <span className="text-[11px] font-semibold uppercase tracking-wider">PDF Document</span>
                                                </div>
                                            ) : (
                                                <div className="flex flex-col items-center gap-1.5 text-sky-600 dark:text-sky-400">
                                                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-500/10 ring-1 ring-sky-500/20">
                                                        <File className="h-6 w-6" aria-hidden="true" />
                                                    </div>
                                                    <span className="text-[11px] font-semibold uppercase tracking-wider">Soft Copy</span>
                                                </div>
                                            )}

                                            <div className="pointer-events-none absolute left-2.5 top-2.5">
                                                <Badge
                                                    variant="secondary"
                                                    className="rounded-full bg-background/90 px-2.5 py-0.5 text-[10px] font-semibold text-foreground shadow-2xs backdrop-blur-xs"
                                                >
                                                    {doc.id_type}
                                                </Badge>
                                            </div>
                                        </div>

                                        {/* Document Details */}
                                        <div className="flex flex-1 flex-col p-4">
                                            <h3 className="line-clamp-1 text-sm font-bold text-foreground" title={displayTitle}>
                                                {displayTitle}
                                            </h3>
                                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                                                {doc.id_number && (
                                                    <span className="font-mono font-medium text-primary">Ref: {doc.id_number}</span>
                                                )}
                                                {doc.file_size ? (
                                                    <span className="tabular-nums">{formatFileSize(doc.file_size)}</span>
                                                ) : null}
                                            </div>

                                            {doc.notes && (
                                                <p className="mt-2.5 line-clamp-2 rounded-lg border border-border/60 bg-muted/25 px-2.5 py-2 text-xs text-muted-foreground">
                                                    {doc.notes}
                                                </p>
                                            )}

                                            <div className="mt-auto flex items-center justify-between gap-2 pt-3 text-[11px] text-muted-foreground">
                                                <span className="inline-flex min-w-0 items-center gap-1">
                                                    <User className="h-3 w-3 shrink-0" aria-hidden="true" />
                                                    <span className="truncate">{getUploaderName(doc)}</span>
                                                </span>
                                                <span className="inline-flex shrink-0 items-center gap-1 tabular-nums">
                                                    <Calendar className="h-3 w-3" aria-hidden="true" />
                                                    {new Date(doc.created_at).toLocaleDateString()}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Footer Actions */}
                                        <div className="flex items-center gap-1.5 border-t border-border/60 bg-muted/15 px-3.5 py-2.5">
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="secondary"
                                                className="h-8 flex-1 gap-1.5 rounded-lg text-xs font-semibold"
                                                onClick={(e) => {
    e.stopPropagation();
    setPreviewDoc(doc);
}}
                                            >
                                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                                Preview
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                className="h-8 w-8 rounded-lg bg-background p-0"
                                                aria-label={`Download ${displayTitle}`}
                                                asChild
                                            >
                                                <a href={fileUrl} download={doc.original_filename || displayTitle}>
                                                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                                </a>
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                className="h-8 w-8 rounded-lg bg-background p-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                aria-label={`Delete ${displayTitle}`}
                                                onClick={() => setDeleteTarget(doc)}
                                            >
                                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                            </Button>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* Upload Document Modal */}
            <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
                <DialogContent className="flex max-h-[90vh] max-w-lg flex-col gap-0 overflow-hidden p-0">
                    <DialogHeader className="border-b border-border/70 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent px-6 py-4 text-left">
                        <DialogTitle className="flex items-center gap-2 text-lg font-bold">
                            <Upload className="h-5 w-5 text-primary" aria-hidden="true" />
                            Upload Farmer Document
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            Store a scanned or soft-copy document for <span className="font-semibold text-foreground">{farmerName}</span>.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleUploadSubmit} className="flex flex-1 flex-col overflow-hidden">
                        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
                            <div className="space-y-1.5">
                                <Label htmlFor="doc_type" className="text-xs font-medium">
                                    Document Category <span className="text-destructive">*</span>
                                </Label>
                                <Select
                                    value={formData.id_type}
                                    onValueChange={(val) => setFormData((prev) => ({ ...prev, id_type: val }))}
                                >
                                    <SelectTrigger id="doc_type" className="h-10">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {DOCUMENT_TYPES.map((opt) => (
                                            <SelectItem key={opt.value} value={opt.value}>
                                                {opt.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {errors.id_type && <p className="text-xs text-destructive">{errors.id_type}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="doc_name" className="text-xs font-medium">
                                    Document Title <span className="text-destructive">*</span>
                                </Label>
                                <Input
                                    id="doc_name"
                                    required
                                    value={formData.document_name}
                                    onChange={(e) => setFormData((prev) => ({ ...prev, document_name: e.target.value }))}
                                    placeholder="e.g., Proof of Ownership — Parcel 1"
                                    className="h-10"
                                />
                                {errors.document_name && <p className="text-xs text-destructive">{errors.document_name}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="doc_number" className="text-xs font-medium">
                                    Reference / Document Number (Optional)
                                </Label>
                                <Input
                                    id="doc_number"
                                    value={formData.id_number}
                                    onChange={(e) => setFormData((prev) => ({ ...prev, id_number: e.target.value }))}
                                    placeholder="e.g., TCT-2024-00123 or PhilSys ID #"
                                    className="h-10"
                                />
                                {errors.id_number && <p className="text-xs text-destructive">{errors.id_number}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="doc_file" className="text-xs font-medium">
                                    Scanned / Soft-Copy File <span className="text-destructive">*</span>
                                </Label>
                                <div className="rounded-xl border border-dashed border-border/80 bg-muted/20 p-4 transition-colors hover:border-primary/40">
                                    {formData.file ? (
                                        <div className="space-y-2.5">
                                            {filePreviewUrl ? (
                                                <div className="relative overflow-hidden rounded-lg border border-border/60 bg-background">
                                                    <img
                                                        src={filePreviewUrl}
                                                        alt="Selected file preview"
                                                        className="mx-auto max-h-40 w-full object-contain"
                                                    />
                                                </div>
                                            ) : null}
                                            <div className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-background px-3 py-2 text-xs">
                                                <div className="flex min-w-0 items-center gap-2">
                                                    {formData.file.type.startsWith('image/') ? (
                                                        <FileImage className="h-4 w-4 shrink-0 text-primary" />
                                                    ) : (
                                                        <FileText className="h-4 w-4 shrink-0 text-primary" />
                                                    )}
                                                    <span className="truncate font-medium text-foreground">{formData.file.name}</span>
                                                    <span className="shrink-0 text-muted-foreground">
                                                        ({formatFileSize(formData.file.size)})
                                                    </span>
                                                </div>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-6 w-6 shrink-0"
                                                    onClick={() => setFormData((prev) => ({ ...prev, file: null }))}
                                                >
                                                    <X className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                        </div>
                                    ) : (
                                        <label
                                            htmlFor="doc_file"
                                            className="flex cursor-pointer flex-col items-center justify-center gap-1.5 py-3 text-center"
                                        >
                                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                                                <Upload className="h-5 w-5" aria-hidden="true" />
                                            </div>
                                            <p className="text-sm font-medium text-foreground">Click to choose a file</p>
                                            <p className="text-xs text-muted-foreground">
                                                PDF, Excel (XLSX, XLS, CSV), Word (DOCX, DOC), or Images up to 15MB
                                            </p>
                                        </label>
                                    )}
                                    <Input
                                        id="doc_file"
                                        type="file"
                                        accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xlsx,.xls,.csv"
                                        onChange={(e) => {
                                            const picked = e.target.files?.[0] || null;
                                            setFormData((prev) => ({
                                                ...prev,
                                                file: picked,
                                                document_name:
                                                    prev.document_name || (picked ? picked.name.replace(/\.[^/.]+$/, '') : ''),
                                            }));
                                        }}
                                        className="sr-only"
                                    />
                                </div>
                                {errors.file && <p className="text-xs text-destructive">{errors.file}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="doc_notes" className="text-xs font-medium">
                                    Notes / Remarks (Optional)
                                </Label>
                                <Textarea
                                    id="doc_notes"
                                    rows={2}
                                    value={formData.notes}
                                    onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
                                    placeholder="Additional verification notes or parcel reference..."
                                    className="resize-none"
                                />
                            </div>
                        </div>

                        <DialogFooter className="border-t border-border/70 bg-muted/20 px-6 py-3.5">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsUploadOpen(false)}
                                disabled={isSubmitting}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={isSubmitting || !formData.file || !formData.document_name.trim()}
                                className="gap-2"
                            >
                                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                                {isSubmitting ? 'Uploading...' : 'Upload Document'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Unified Full-Screen Document Preview Modal (PDF, Excel, Word, Images) */}
            <Dialog open={previewDoc !== null} onOpenChange={(open) => !open && setPreviewDoc(null)}>
                <DialogContent className="flex h-[92vh] max-h-[92vh] w-[96vw] max-w-7xl flex-col gap-0 overflow-hidden p-0">
                    {previewDoc && (() => {
                        const previewUrl = `/admin/farmers/${farmerId}/documents/${previewDoc.id}/preview`;
                        const downloadUrl = `/admin/farmers/${farmerId}/documents/${previewDoc.id}/download`;
                        const displayName = previewDoc.document_name || previewDoc.original_filename || previewDoc.id_type;
                        return (
                            <>
                                <DialogHeader className="shrink-0 border-b border-border/70 bg-muted/20 px-6 py-3.5 text-left">
                                    <div className="flex flex-wrap items-center justify-between gap-2 pr-8">
                                        <div className="min-w-0">
                                            <DialogTitle className="truncate text-base font-bold">{displayName}</DialogTitle>
                                            <DialogDescription className="text-xs">
                                                {previewDoc.id_type}
                                                {previewDoc.id_number ? ` • Ref: ${previewDoc.id_number}` : ''}
                                                {previewDoc.file_size ? ` • ${formatFileSize(previewDoc.file_size)}` : ''}
                                            </DialogDescription>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs" asChild>
                                                <a href={previewUrl} target="_blank" rel="noopener noreferrer">
                                                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                                    Open in New Tab
                                                </a>
                                            </Button>
                                            <Button size="sm" className="h-8 gap-1.5 text-xs" asChild>
                                                <a href={downloadUrl}>
                                                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                                    Download
                                                </a>
                                            </Button>
                                        </div>
                                    </div>
                                </DialogHeader>

                                <div className="min-h-0 flex-1 overflow-hidden">
                                    <DocumentPreview
                                        document={{
                                            id: previewDoc.id,
                                            name: displayName,
                                            mime_type: previewDoc.mime_type,
                                            original_filename: previewDoc.original_filename,
                                            preview_url: previewUrl,
                                            download_url: downloadUrl,
                                        }}
                                    />
                                </div>

                                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-muted/20 px-6 py-2.5 text-xs text-muted-foreground">
                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                                        <span>
                                            Uploaded by <strong className="text-foreground">{getUploaderName(previewDoc)}</strong>
                                        </span>
                                        {previewDoc.created_at && (
                                            <span>
                                                Date:{' '}
                                                <strong className="text-foreground">
                                                    {new Date(previewDoc.created_at).toLocaleDateString(undefined, {
                                                        year: 'numeric',
                                                        month: 'short',
                                                        day: 'numeric',
                                                    })}
                                                </strong>
                                            </span>
                                        )}
                                        <span>
                                            Category: <strong className="text-foreground">{previewDoc.id_type}</strong>
                                        </span>
                                    </div>
                                    {previewDoc.notes && (
                                        <span className="max-w-md truncate">
                                            <strong className="text-foreground">Notes:</strong> {previewDoc.notes}
                                        </span>
                                    )}
                                </div>
                            </>
                        );
                    })()}
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Modal */}
            <Dialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <div className="flex items-start gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                            </div>
                            <div className="space-y-1">
                                <DialogTitle>Delete Document</DialogTitle>
                                <DialogDescription>
                                    Are you sure you want to permanently delete this stored document?
                                </DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>
                    {deleteTarget && (
                        <div className="rounded-xl border border-border/70 bg-muted/30 p-3 text-xs">
                            <p className="font-semibold text-foreground">
                                {deleteTarget.document_name || deleteTarget.original_filename || deleteTarget.id_type}
                            </p>
                            <p className="mt-0.5 text-muted-foreground">{deleteTarget.id_type}</p>
                        </div>
                    )}
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={isDeleting}>
                            Cancel
                        </Button>
                        <Button variant="destructive" onClick={handleDelete} disabled={isDeleting} className="gap-1.5">
                            {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                            Delete Document
                        </Button>
                    </DialogFooter>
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
