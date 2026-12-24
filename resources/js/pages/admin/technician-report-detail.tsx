import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    Calendar,
    Camera,
    CheckCircle2,
    ClipboardList,
    ExternalLink,
    FileText,
    MapPin,
    ShieldCheck,
    User,
    XCircle,
} from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type { BreadcrumbItem } from '@/types';
import { useState } from 'react';

interface ReportDetailProps {
    report: {
        id: number;
        report_type: string;
        status: string;
        evidence_data: Record<string, any> | null;
        rejection_remarks: string | null;
        technician: {
            id: number;
            full_name: string;
            email: string;
        };
        verified_by: {
            id: number;
            full_name: string;
        } | null;
        reference_model: {
            type: string;
            id: number;
        } | null;
        submitted_at: string;
        verified_at: string | null;
    };
}

const STATUS_STYLES: Record<string, { label: string; className: string }> = {
    pending: {
        label: 'Pending',
        className: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300',
    },
    submitted: {
        label: 'Submitted',
        className: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300',
    },
    verified: {
        label: 'Verified',
        className: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300',
    },
    rejected: {
        label: 'Rejected',
        className: 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300',
    },
};

function getInitials(name: string): string {
    return name
        .split(' ')
        .filter(Boolean)
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
}

export default function TechnicianReportDetail({ report }: ReportDetailProps) {
    const [verifyDialogOpen, setVerifyDialogOpen] = useState(false);
    const [rejectDialogOpen, setRejectDialogOpen] = useState(false);

    const verifyForm = useForm({ remarks: '' });
    const rejectForm = useForm({ rejection_remarks: '' });

    const getReportTypeLabel = (type: string) => {
        const labels: Record<string, string> = {
            farmer_registration: 'Farmer Registration',
            farm_creation: 'Farm Creation',
            crop_monitoring: 'Crop Monitoring',
            crop_damage: 'Crop Damage',
            distribution_record: 'Distribution Record',
        };
        return labels[type] || type;
    };

    const getReferenceModelLabel = (type: string) => {
        const labels: Record<string, string> = {
            'App\\Models\\Farmer': 'Farmer',
            'App\\Models\\Farm': 'Farm',
            'App\\Models\\CropMonitoringItem': 'Crop Monitoring Entry',
            'App\\Models\\CropDamageRecord': 'Crop Damage Record',
            'App\\Models\\DistributionRecord': 'Distribution Record',
        };
        return labels[type] || 'Unknown';
    };

    const handleVerify = (e: React.FormEvent) => {
        e.preventDefault();
        router.post(route('admin.technician-reports.verify', report.id), verifyForm.data, {
            onSuccess: () => setVerifyDialogOpen(false),
        });
    };

    const handleReject = (e: React.FormEvent) => {
        e.preventDefault();
        router.post(route('admin.technician-reports.reject', report.id), rejectForm.data, {
            onSuccess: () => setRejectDialogOpen(false),
        });
    };

    const canVerify = ['submitted', 'pending'].includes(report.status);
    const status = STATUS_STYLES[report.status] || STATUS_STYLES.pending;
    const reportTitle = getReportTypeLabel(report.report_type);

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Technician Reports', href: '/admin/technician-reports' },
        { title: `${reportTitle} #${report.id}`, href: `/admin/technician-reports/${report.id}` },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Report: ${reportTitle}`} />
            <div className="flex h-full flex-1 flex-col gap-6 rounded-xl p-4 md:p-6">
                {/* Elevated Page Header Card */}
                <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs md:p-6">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="flex items-start gap-3.5">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
                                <ClipboardList className="h-6 w-6" aria-hidden="true" />
                            </div>
                            <div className="min-w-0 space-y-2">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                                        {reportTitle}
                                    </h1>
                                    <Badge variant="outline" className="rounded-full font-mono text-xs">
                                        Report #{report.id}
                                    </Badge>
                                    <Badge
                                        variant="outline"
                                        className={`${status.className} rounded-full px-2.5 py-0.5 text-xs font-semibold`}
                                    >
                                        {status.label}
                                    </Badge>
                                </div>
                                <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                                    <Calendar className="h-3.5 w-3.5 text-primary/70" aria-hidden="true" />
                                    Submitted {new Date(report.submitted_at).toLocaleString()} by{' '}
                                    <span className="font-semibold text-foreground">{report.technician.full_name}</span>
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <Button variant="outline" size="sm" className="h-9 gap-1.5 rounded-lg" asChild>
                                <Link href={route('admin.technician-reports')}>
                                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                                    <span>Back</span>
                                </Link>
                            </Button>
                            {canVerify && (
                                <>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-9 gap-1.5 rounded-lg border-red-300 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/40"
                                        onClick={() => setRejectDialogOpen(true)}
                                    >
                                        <XCircle className="h-4 w-4" aria-hidden="true" />
                                        <span>Reject Report</span>
                                    </Button>
                                    <Button
                                        size="sm"
                                        className="h-9 gap-1.5 rounded-lg font-semibold shadow-2xs"
                                        onClick={() => setVerifyDialogOpen(true)}
                                    >
                                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                                        <span>Verify Report</span>
                                    </Button>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                {/* Main Split Content */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* Left Column */}
                    <div className="space-y-6 lg:col-span-8">
                        {/* Reference Record & Rejection Banner */}
                        {(report.reference_model || report.rejection_remarks) && (
                            <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
                                <div className="flex items-center gap-2.5 border-b border-border/60 bg-muted/20 px-5 py-3.5">
                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                        <FileText className="h-4 w-4" aria-hidden="true" />
                                    </div>
                                    <h2 className="text-sm font-bold text-foreground">Report Context</h2>
                                </div>
                                <div className="space-y-4 p-5">
                                    {report.reference_model && (
                                        <div className="grid grid-cols-1 gap-3 rounded-xl border border-border/70 bg-muted/25 p-4 sm:grid-cols-2">
                                            <div>
                                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                                    Reference Record Type
                                                </p>
                                                <p className="mt-1 text-sm font-semibold text-foreground">
                                                    {getReferenceModelLabel(report.reference_model.type)}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                                    Record ID
                                                </p>
                                                <p className="mt-1 font-mono text-sm font-semibold text-primary">
                                                    #{report.reference_model.id}
                                                </p>
                                            </div>
                                        </div>
                                    )}

                                    {report.rejection_remarks && (
                                        <div className="rounded-xl border border-red-200 bg-red-50/70 p-4 dark:border-red-900/60 dark:bg-red-950/30">
                                            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-red-700 dark:text-red-300">
                                                <XCircle className="h-4 w-4" aria-hidden="true" />
                                                Rejection Remarks
                                            </h3>
                                            <p className="mt-1.5 text-sm leading-relaxed text-red-800 dark:text-red-200">
                                                {report.rejection_remarks}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Evidence & Activity Data */}
                        {report.evidence_data && Object.keys(report.evidence_data).length > 0 && (
                            <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
                                <div className="flex items-center gap-2.5 border-b border-border/60 bg-muted/20 px-5 py-3.5">
                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                        <Camera className="h-4 w-4" aria-hidden="true" />
                                    </div>
                                    <div>
                                        <h2 className="text-sm font-bold text-foreground">Evidence &amp; Activity Data</h2>
                                        <p className="text-xs text-muted-foreground">
                                            GPS telemetry, spatial boundary verification, SHA-256 hashes, and captured media
                                        </p>
                                    </div>
                                </div>

                                <div className="space-y-5 p-5">
                                    {/* GPS & Spatial Verification */}
                                    {report.evidence_data.gps && (
                                        <div className="rounded-xl border border-border/70 bg-muted/20 p-4">
                                            <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
                                                <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
                                                GPS Location &amp; Spatial Verification
                                            </div>
                                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                                <div className="rounded-lg border border-border/60 bg-background px-3 py-2">
                                                    <p className="text-[10px] font-semibold uppercase text-muted-foreground">Latitude</p>
                                                    <p className="mt-0.5 font-mono text-xs font-semibold text-foreground">
                                                        {report.evidence_data.gps.lat}
                                                    </p>
                                                </div>
                                                <div className="rounded-lg border border-border/60 bg-background px-3 py-2">
                                                    <p className="text-[10px] font-semibold uppercase text-muted-foreground">Longitude</p>
                                                    <p className="mt-0.5 font-mono text-xs font-semibold text-foreground">
                                                        {report.evidence_data.gps.lng}
                                                    </p>
                                                </div>
                                                {report.evidence_data.gps.accuracy && (
                                                    <div className="rounded-lg border border-border/60 bg-background px-3 py-2">
                                                        <p className="text-[10px] font-semibold uppercase text-muted-foreground">Accuracy</p>
                                                        <p className="mt-0.5 font-mono text-xs font-semibold text-foreground">
                                                            ±{report.evidence_data.gps.accuracy}m
                                                        </p>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="mt-3 flex flex-wrap gap-2">
                                                {report.evidence_data.detected_barangay && (
                                                    <Badge
                                                        variant="outline"
                                                        className={
                                                            report.evidence_data.barangay_verified
                                                                ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300'
                                                                : 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300'
                                                        }
                                                    >
                                                        Brgy. {report.evidence_data.detected_barangay} (
                                                        {report.evidence_data.barangay_verified
                                                            ? 'Spatial Boundary Verified'
                                                            : 'Unverified Boundary'}
                                                        )
                                                    </Badge>
                                                )}
                                                {report.evidence_data.is_mock_location && (
                                                    <Badge variant="destructive">OS Mock Location Flagged</Badge>
                                                )}
                                                {report.evidence_data.is_stale_location && (
                                                    <Badge className="bg-amber-600 text-white">Stale GPS Coordinate</Badge>
                                                )}
                                            </div>

                                            {report.evidence_data.gps_exception_reason && (
                                                <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                                                    <strong>Documented GPS Exception:</strong>{' '}
                                                    {report.evidence_data.gps_exception_reason}
                                                    {report.evidence_data.gps_exception_notes &&
                                                        ` — ${report.evidence_data.gps_exception_notes}`}
                                                </div>
                                            )}

                                            {report.evidence_data.file_hash_sha256 && (
                                                <div className="mt-3 rounded-lg border border-border/60 bg-background px-3 py-2 font-mono text-[11px] text-muted-foreground break-all">
                                                    <span className="font-sans font-semibold text-foreground">SHA-256: </span>
                                                    {report.evidence_data.file_hash_sha256}
                                                </div>
                                            )}

                                            {report.evidence_data.server_receipt_at && (
                                                <p className="mt-2 text-xs text-muted-foreground tabular-nums">
                                                    Server Receipt: {new Date(report.evidence_data.server_receipt_at).toLocaleString()}
                                                </p>
                                            )}
                                        </div>
                                    )}

                                    {/* Activity Timestamp */}
                                    {report.evidence_data.timestamp && (
                                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/20 px-4 py-3 text-xs">
                                            <span className="inline-flex items-center gap-2 font-semibold text-muted-foreground">
                                                <Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
                                                Activity Timestamp
                                            </span>
                                            <span className="font-semibold text-foreground tabular-nums">
                                                {new Date(report.evidence_data.timestamp).toLocaleString()}
                                            </span>
                                        </div>
                                    )}

                                    {/* Photos Gallery */}
                                    {report.evidence_data.photos && report.evidence_data.photos.length > 0 && (
                                        <div>
                                            <h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                                <Camera className="h-4 w-4 text-primary" aria-hidden="true" />
                                                Captured Photos ({report.evidence_data.photos.length})
                                            </h3>
                                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                                {report.evidence_data.photos.map((photo: string, idx: number) => {
                                                    const photoUrl =
                                                        photo.startsWith('http') || photo.startsWith('/storage/')
                                                            ? photo
                                                            : `/storage/${photo}`;

                                                    return (
                                                        <a
                                                            key={idx}
                                                            href={photoUrl}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="group relative aspect-square overflow-hidden rounded-xl border border-border/80 bg-muted/30"
                                                        >
                                                            <img
                                                                src={photoUrl}
                                                                alt={`Evidence photo ${idx + 1}`}
                                                                loading="lazy"
                                                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                                            />
                                                            <span className="absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-lg bg-background/85 text-foreground opacity-0 shadow-xs backdrop-blur-xs transition-opacity group-hover:opacity-100">
                                                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                                            </span>
                                                        </a>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}

                                    {/* Farmer Signature */}
                                    {report.evidence_data.signature && (
                                        <div>
                                            <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                                Farmer Signature
                                            </h3>
                                            <div className="rounded-xl border border-border/70 bg-white p-4">
                                                {(() => {
                                                    const signatureUrl =
                                                        report.evidence_data.signature.startsWith('http') ||
                                                        report.evidence_data.signature.startsWith('/storage/')
                                                            ? report.evidence_data.signature
                                                            : `/storage/${report.evidence_data.signature}`;

                                                    return (
                                                        <img
                                                            src={signatureUrl}
                                                            alt="Farmer signature"
                                                            className="mx-auto max-h-40 w-auto object-contain"
                                                            onError={(e) => {
                                                                (e.target as HTMLImageElement).style.display = 'none';
                                                            }}
                                                        />
                                                    );
                                                })()}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Right Sidebar */}
                    <div className="space-y-6 lg:col-span-4">
                        {/* Technician Card */}
                        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
                            <div className="flex items-center gap-2.5 border-b border-border/60 bg-muted/20 px-5 py-3.5">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    <User className="h-4 w-4" aria-hidden="true" />
                                </div>
                                <h2 className="text-sm font-bold text-foreground">Technician Information</h2>
                            </div>
                            <div className="space-y-4 p-5">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-xs font-bold text-primary ring-1 ring-primary/20">
                                        {getInitials(report.technician.full_name)}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-bold text-foreground">{report.technician.full_name}</p>
                                        <p className="truncate text-xs text-muted-foreground">{report.technician.email}</p>
                                    </div>
                                </div>

                                <dl className="space-y-2.5 rounded-xl border border-border/60 bg-muted/25 p-3.5 text-xs">
                                    <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-2">
                                        <dt className="text-muted-foreground">Submitted</dt>
                                        <dd className="font-medium text-foreground tabular-nums">
                                            {new Date(report.submitted_at).toLocaleString()}
                                        </dd>
                                    </div>
                                    {report.verified_at && (
                                        <div className="flex items-center justify-between gap-2">
                                            <dt className="text-muted-foreground">Verified</dt>
                                            <dd className="font-medium text-emerald-600 tabular-nums dark:text-emerald-400">
                                                {new Date(report.verified_at).toLocaleString()}
                                            </dd>
                                        </div>
                                    )}
                                </dl>
                            </div>
                        </div>

                        {report.verified_by && (
                            <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
                                <div className="flex items-center gap-2.5 border-b border-border/60 bg-muted/20 px-5 py-3.5">
                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                                    </div>
                                    <h2 className="text-sm font-bold text-foreground">Verification Details</h2>
                                </div>
                                <div className="p-5">
                                    <dl className="space-y-2.5 text-xs">
                                        <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-2">
                                            <dt className="text-muted-foreground">Verified By</dt>
                                            <dd className="font-semibold text-foreground">{report.verified_by.full_name}</dd>
                                        </div>
                                        <div className="flex items-center justify-between gap-2">
                                            <dt className="text-muted-foreground">Date</dt>
                                            <dd className="font-medium text-foreground tabular-nums">
                                                {report.verified_at ? new Date(report.verified_at).toLocaleString() : '—'}
                                            </dd>
                                        </div>
                                    </dl>
                                </div>
                            </div>
                        )}

                        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
                            <div className="flex items-center gap-2.5 border-b border-border/60 bg-muted/20 px-5 py-3.5">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    <FileText className="h-4 w-4" aria-hidden="true" />
                                </div>
                                <h2 className="text-sm font-bold text-foreground">Report Metadata</h2>
                            </div>
                            <div className="p-5">
                                <dl className="space-y-2.5 text-xs">
                                    <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-2">
                                        <dt className="text-muted-foreground">Report ID</dt>
                                        <dd className="font-mono font-semibold text-foreground">#{report.id}</dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-2">
                                        <dt className="text-muted-foreground">Type</dt>
                                        <dd className="font-medium text-foreground">{reportTitle}</dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                        <dt className="text-muted-foreground">Status</dt>
                                        <dd>{status.label}</dd>
                                    </div>
                                </dl>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Verify Dialog */}
                <Dialog open={verifyDialogOpen} onOpenChange={setVerifyDialogOpen}>
                    <DialogContent className="max-w-md">
                        <form onSubmit={handleVerify}>
                            <DialogHeader>
                                <DialogTitle className="flex items-center gap-2">
                                    <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                                    Verify Report
                                </DialogTitle>
                                <DialogDescription>
                                    Mark this report as verified to confirm the field activity meets quality standards.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="grid gap-4 py-4">
                                <div className="grid gap-2">
                                    <Label htmlFor="verify-remarks">Remarks (Optional)</Label>
                                    <Textarea
                                        id="verify-remarks"
                                        value={verifyForm.data.remarks}
                                        onChange={(e) => verifyForm.setData('remarks', e.target.value)}
                                        placeholder="Add any verification comments..."
                                        rows={3}
                                    />
                                </div>
                            </div>
                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={() => setVerifyDialogOpen(false)}>
                                    Cancel
                                </Button>
                                <Button type="submit">Verify Report</Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>

                {/* Reject Dialog */}
                <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
                    <DialogContent className="max-w-md">
                        <form onSubmit={handleReject}>
                            <DialogHeader>
                                <DialogTitle className="flex items-center gap-2 text-destructive">
                                    <XCircle className="h-5 w-5" aria-hidden="true" />
                                    Reject Report
                                </DialogTitle>
                                <DialogDescription>
                                    This report will be sent back to the technician for correction. Please provide detailed reasons.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="grid gap-4 py-4">
                                <div className="grid gap-2">
                                    <Label htmlFor="reject-remarks">
                                        Rejection Remarks <span className="text-destructive">*</span>
                                    </Label>
                                    <Textarea
                                        id="reject-remarks"
                                        value={rejectForm.data.rejection_remarks}
                                        onChange={(e) => rejectForm.setData('rejection_remarks', e.target.value)}
                                        placeholder="Explain why this report is being rejected..."
                                        rows={4}
                                        required
                                    />
                                    {rejectForm.errors.rejection_remarks && (
                                        <p className="text-xs text-destructive">{rejectForm.errors.rejection_remarks}</p>
                                    )}
                                </div>
                            </div>
                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={() => setRejectDialogOpen(false)}>
                                    Cancel
                                </Button>
                                <Button type="submit" variant="destructive">
                                    Reject Report
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>
        </AppLayout>
    );
}
