import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    Calendar,
    Check,
    CheckCircle2,
    ClipboardList,
    Clock,
    Download,
    Edit,
    MapPin,
    Paperclip,
    User,
    XCircle,
} from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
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

interface Attachment {
    id: number;
    file_path: string;
    file_type: string;
    uploaded_by: string;
    created_at: string;
}

interface TaskDetailProps {
    task: {
        id: number;
        title: string;
        description: string | null;
        task_type: string;
        status: string;
        priority: string;
        due_date: string;
        completed_at: string | null;
        remarks: string | null;
        is_overdue: boolean;
        target_barangay: string[] | null;
        assigned_to: {
            id: number;
            full_name: string;
            email: string;
        };
        assigned_by: {
            id: number;
            full_name: string;
        };
        attachments: Attachment[];
        created_at: string;
        updated_at: string;
    };
}

const STATUS_STYLES: Record<string, { label: string; className: string }> = {
    pending: {
        label: 'Pending',
        className: 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300',
    },
    assigned: {
        label: 'Assigned',
        className: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300',
    },
    in_progress: {
        label: 'In Progress',
        className: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300',
    },
    submitted: {
        label: 'Submitted',
        className: 'border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-900/60 dark:bg-purple-950/40 dark:text-purple-300',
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

const PRIORITY_STYLES: Record<string, { label: string; className: string; dot: string }> = {
    high: {
        label: 'High Priority',
        className: 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300',
        dot: 'bg-red-500',
    },
    medium: {
        label: 'Medium Priority',
        className: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300',
        dot: 'bg-amber-500',
    },
    low: {
        label: 'Low Priority',
        className: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300',
        dot: 'bg-sky-500',
    },
};

const TASK_TYPE_LABELS: Record<string, string> = {
    monitor_crops: 'Monitor Crops',
    verify_farmers: 'Verify Farmers',
    distribute_allocation: 'Distribute Allocation',
    register_farmers: 'Register Farmers',
    crop_damage_assessment: 'Crop Damage Assessment',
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

export default function TaskDetail({ task }: TaskDetailProps) {
    const [verifyDialogOpen, setVerifyDialogOpen] = useState(false);
    const [rejectDialogOpen, setRejectDialogOpen] = useState(false);

    const verifyForm = useForm({ remarks: '' });
    const rejectForm = useForm({ remarks: '' });

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Task Management', href: '/admin/tasks' },
        { title: task.title, href: `/admin/tasks/${task.id}` },
    ];

    const handleVerify = (e: React.FormEvent) => {
        e.preventDefault();
        router.post(route('admin.tasks.verify', task.id), verifyForm.data, {
            onSuccess: () => setVerifyDialogOpen(false),
        });
    };

    const handleReject = (e: React.FormEvent) => {
        e.preventDefault();
        router.post(route('admin.tasks.reject', task.id), rejectForm.data, {
            onSuccess: () => setRejectDialogOpen(false),
        });
    };

    const timeline = [
        { label: 'Task Created', date: task.created_at, completed: true },
        { label: 'Assigned to Technician', date: task.created_at, completed: true },
        {
            label: 'In Progress',
            date: null,
            completed: ['in_progress', 'submitted', 'verified', 'rejected'].includes(task.status),
        },
        {
            label: 'Submitted by Technician',
            date: task.completed_at,
            completed: ['submitted', 'verified', 'rejected'].includes(task.status),
        },
        {
            label:
                task.status === 'verified'
                    ? 'Verified'
                    : task.status === 'rejected'
                      ? 'Rejected'
                      : 'Pending Review',
            date: ['verified', 'rejected'].includes(task.status) ? task.updated_at : null,
            completed: ['verified', 'rejected'].includes(task.status),
            isRejected: task.status === 'rejected',
        },
    ];

    const canVerify = ['submitted', 'in_progress'].includes(task.status);
    const status = STATUS_STYLES[task.status] || STATUS_STYLES.pending;
    const priority = PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.low;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Task: ${task.title}`} />
            <div className="flex h-full flex-1 flex-col gap-6 rounded-xl p-4 md:p-6">
                {/* Elevated Header Card */}
                <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs md:p-6">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="flex items-start gap-3.5">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
                                <ClipboardList className="h-6 w-6" aria-hidden="true" />
                            </div>
                            <div className="min-w-0 space-y-2">
                                <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                                    {task.title}
                                </h1>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Badge
                                        variant="outline"
                                        className={`${status.className} rounded-full px-2.5 py-0.5 text-xs font-semibold`}
                                    >
                                        {status.label}
                                    </Badge>
                                    <Badge
                                        variant="outline"
                                        className={`${priority.className} gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold`}
                                    >
                                        <span className={`h-1.5 w-1.5 rounded-full ${priority.dot}`} aria-hidden="true" />
                                        {priority.label}
                                    </Badge>
                                    <Badge variant="outline" className="rounded-full text-xs">
                                        {TASK_TYPE_LABELS[task.task_type] || task.task_type}
                                    </Badge>
                                    {task.is_overdue && (
                                        <Badge
                                            variant="outline"
                                            className="gap-1 rounded-full border-red-300 bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300"
                                        >
                                            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                                            Overdue
                                        </Badge>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <Button variant="outline" size="sm" className="h-9 gap-1.5 rounded-lg" asChild>
                                <Link href={route('admin.tasks')}>
                                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                                    <span>Back</span>
                                </Link>
                            </Button>
                            <Button variant="outline" size="sm" className="h-9 gap-1.5 rounded-lg" asChild>
                                <Link href={route('admin.tasks.edit', task.id)}>
                                    <Edit className="h-4 w-4" aria-hidden="true" />
                                    <span>Edit</span>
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
                                        <span>Reject</span>
                                    </Button>
                                    <Button
                                        size="sm"
                                        className="h-9 gap-1.5 rounded-lg font-semibold shadow-2xs"
                                        onClick={() => setVerifyDialogOpen(true)}
                                    >
                                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                                        <span>Verify Task</span>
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
                        {/* Task Overview Card */}
                        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
                            <div className="flex items-center gap-2.5 border-b border-border/60 bg-muted/20 px-5 py-3.5">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    <ClipboardList className="h-4 w-4" aria-hidden="true" />
                                </div>
                                <h2 className="text-sm font-bold text-foreground">Task Scope &amp; Details</h2>
                            </div>
                            <div className="space-y-5 p-5">
                                <div>
                                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                        Description
                                    </h3>
                                    <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                                        {task.description || (
                                            <span className="italic text-muted-foreground">No description provided.</span>
                                        )}
                                    </p>
                                </div>

                                {task.target_barangay && task.target_barangay.length > 0 && (
                                    <div>
                                        <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                            <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                                            Target Barangays ({task.target_barangay.length})
                                        </h3>
                                        <div className="flex flex-wrap gap-1.5">
                                            {task.target_barangay.map((brgy, idx) => (
                                                <Badge key={idx} variant="secondary" className="rounded-full px-3 py-0.5 text-xs font-medium">
                                                    {brgy}
                                                </Badge>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {task.remarks && (
                                    <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                                        <h3 className="text-xs font-semibold uppercase tracking-wider text-primary">
                                            Review Remarks
                                        </h3>
                                        <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">{task.remarks}</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Progress Timeline */}
                        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
                            <div className="flex items-center gap-2.5 border-b border-border/60 bg-muted/20 px-5 py-3.5">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    <Clock className="h-4 w-4" aria-hidden="true" />
                                </div>
                                <h2 className="text-sm font-bold text-foreground">Progress Timeline</h2>
                            </div>
                            <div className="p-5">
                                <ol className="space-y-0">
                                    {timeline.map((step, idx) => (
                                        <li key={idx} className="flex items-start gap-3.5">
                                            <div className="flex flex-col items-center">
                                                <div
                                                    className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                                                        step.isRejected
                                                            ? 'border-red-500 bg-red-500 text-white'
                                                            : step.completed
                                                              ? 'border-primary bg-primary text-primary-foreground'
                                                              : 'border-border bg-muted text-muted-foreground'
                                                    }`}
                                                >
                                                    {step.completed && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                                                </div>
                                                {idx < timeline.length - 1 && (
                                                    <div
                                                        className={`h-9 w-0.5 ${
                                                            step.completed ? 'bg-primary/60' : 'bg-border'
                                                        }`}
                                                    />
                                                )}
                                            </div>
                                            <div className="flex-1 pb-5">
                                                <p className="text-sm font-semibold text-foreground">{step.label}</p>
                                                {step.date && (
                                                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                                                        {new Date(step.date).toLocaleString()}
                                                    </p>
                                                )}
                                            </div>
                                        </li>
                                    ))}
                                </ol>
                            </div>
                        </div>

                        {/* Attachments */}
                        {task.attachments && task.attachments.length > 0 && (
                            <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
                                <div className="flex items-center justify-between border-b border-border/60 bg-muted/20 px-5 py-3.5">
                                    <div className="flex items-center gap-2.5">
                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                            <Paperclip className="h-4 w-4" aria-hidden="true" />
                                        </div>
                                        <div>
                                            <h2 className="text-sm font-bold text-foreground">Attachments &amp; Evidence</h2>
                                            <p className="text-xs text-muted-foreground">
                                                {task.attachments.length} file{task.attachments.length !== 1 ? 's' : ''} uploaded
                                            </p>
                                        </div>
                                    </div>
                                </div>
                                <div className="grid gap-3 p-5">
                                    {task.attachments.map((attachment) => {
                                        const fileName = attachment.file_path.split('/').pop() || 'Attachment';
                                        const fileUrl =
                                            attachment.file_path.startsWith('http') || attachment.file_path.startsWith('/storage/')
                                                ? attachment.file_path
                                                : `/storage/${attachment.file_path}`;
                                        return (
                                            <div
                                                key={attachment.id}
                                                className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/20 p-3"
                                            >
                                                <div className="flex min-w-0 items-center gap-3">
                                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-background text-primary ring-1 ring-border">
                                                        <Paperclip className="h-4 w-4" aria-hidden="true" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="truncate text-sm font-medium text-foreground">{fileName}</p>
                                                        <p className="text-xs text-muted-foreground">
                                                            Uploaded by {attachment.uploaded_by} •{' '}
                                                            {new Date(attachment.created_at).toLocaleDateString()}
                                                        </p>
                                                    </div>
                                                </div>
                                                <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1.5 text-xs" asChild>
                                                    <a href={fileUrl} download={fileName} target="_blank" rel="noopener noreferrer">
                                                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                                        Download
                                                    </a>
                                                </Button>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Right Sidebar */}
                    <div className="space-y-6 lg:col-span-4">
                        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
                            <div className="flex items-center gap-2.5 border-b border-border/60 bg-muted/20 px-5 py-3.5">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    <User className="h-4 w-4" aria-hidden="true" />
                                </div>
                                <h2 className="text-sm font-bold text-foreground">Assignment Details</h2>
                            </div>
                            <div className="space-y-4 p-5">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-xs font-bold text-primary ring-1 ring-primary/20">
                                        {getInitials(task.assigned_to.full_name)}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                                            Assigned Technician
                                        </p>
                                        <p className="truncate text-sm font-bold text-foreground">{task.assigned_to.full_name}</p>
                                        <p className="truncate text-xs text-muted-foreground">{task.assigned_to.email}</p>
                                    </div>
                                </div>

                                <dl className="space-y-2.5 rounded-xl border border-border/60 bg-muted/25 p-3.5 text-xs">
                                    <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-2">
                                        <dt className="text-muted-foreground">Assigned By</dt>
                                        <dd className="font-semibold text-foreground">{task.assigned_by.full_name}</dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-2">
                                        <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                                            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                                            Due Date
                                        </dt>
                                        <dd
                                            className={`font-semibold tabular-nums ${
                                                task.is_overdue ? 'text-red-600 dark:text-red-400' : 'text-foreground'
                                            }`}
                                        >
                                            {new Date(task.due_date).toLocaleDateString()}
                                        </dd>
                                    </div>
                                    {task.completed_at && (
                                        <div className="flex items-center justify-between gap-2">
                                            <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                                                Completed
                                            </dt>
                                            <dd className="font-semibold text-foreground tabular-nums">
                                                {new Date(task.completed_at).toLocaleString()}
                                            </dd>
                                        </div>
                                    )}
                                </dl>
                            </div>
                        </div>

                        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
                            <div className="flex items-center gap-2.5 border-b border-border/60 bg-muted/20 px-5 py-3.5">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    <ClipboardList className="h-4 w-4" aria-hidden="true" />
                                </div>
                                <h2 className="text-sm font-bold text-foreground">Task Metadata</h2>
                            </div>
                            <div className="p-5">
                                <dl className="space-y-2.5 text-xs">
                                    <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-2">
                                        <dt className="text-muted-foreground">Task ID</dt>
                                        <dd className="font-mono font-semibold text-foreground">#{task.id}</dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-2">
                                        <dt className="text-muted-foreground">Created</dt>
                                        <dd className="font-medium text-foreground tabular-nums">
                                            {new Date(task.created_at).toLocaleString()}
                                        </dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                        <dt className="text-muted-foreground">Last Updated</dt>
                                        <dd className="font-medium text-foreground tabular-nums">
                                            {new Date(task.updated_at).toLocaleString()}
                                        </dd>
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
                                    Verify Task
                                </DialogTitle>
                                <DialogDescription>
                                    Confirm that this task has been completed satisfactorily by the technician.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="grid gap-4 py-4">
                                <div className="grid gap-2">
                                    <Label htmlFor="verify-remarks">Remarks (Optional)</Label>
                                    <Textarea
                                        id="verify-remarks"
                                        value={verifyForm.data.remarks}
                                        onChange={(e) => verifyForm.setData('remarks', e.target.value)}
                                        placeholder="Add any additional verification comments..."
                                        rows={3}
                                    />
                                </div>
                            </div>
                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={() => setVerifyDialogOpen(false)}>
                                    Cancel
                                </Button>
                                <Button type="submit">Verify Task</Button>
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
                                    Reject Task
                                </DialogTitle>
                                <DialogDescription>
                                    This task will be returned to the technician for revision. Please state the reason.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="grid gap-4 py-4">
                                <div className="grid gap-2">
                                    <Label htmlFor="reject-remarks">
                                        Rejection Remarks <span className="text-destructive">*</span>
                                    </Label>
                                    <Textarea
                                        id="reject-remarks"
                                        value={rejectForm.data.remarks}
                                        onChange={(e) => rejectForm.setData('remarks', e.target.value)}
                                        placeholder="Explain why this task is being rejected..."
                                        rows={4}
                                        required
                                    />
                                    {rejectForm.errors.remarks && (
                                        <p className="text-xs text-destructive">{rejectForm.errors.remarks}</p>
                                    )}
                                </div>
                            </div>
                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={() => setRejectDialogOpen(false)}>
                                    Cancel
                                </Button>
                                <Button type="submit" variant="destructive">
                                    Reject Task
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>
        </AppLayout>
    );
}
