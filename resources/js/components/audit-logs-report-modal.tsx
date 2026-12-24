import { useEffect, useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Dialog, DialogOverlay, DialogPortal } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { FileText, Download, X, LoaderCircle, Eye, FileSpreadsheet, FileType2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AuditRow {
    id: number;
    created_at: string;
    user_name: string;
    user_type: string;
    event: string;
    module: string;
    description: string;
    ip_address: string;
}

interface AuditLogsReportModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    filters: {
        event?: string;
        module?: string;
        user_id?: string;
        start_date?: string;
        end_date?: string;
        search?: string;
    };
}

const ALL_COLUMNS: Array<{ key: keyof AuditRow; label: string }> = [
    { key: 'created_at', label: 'Timestamp' },
    { key: 'user_name', label: 'User' },
    { key: 'user_type', label: 'Role' },
    { key: 'event', label: 'Event' },
    { key: 'module', label: 'Module' },
    { key: 'description', label: 'Description' },
    { key: 'ip_address', label: 'IP Address' },
];

export function AuditLogsReportModal({ open, onOpenChange, filters }: AuditLogsReportModalProps) {
    const [loading, setLoading] = useState(false);
    const [rows, setRows] = useState<AuditRow[]>([]);
    const [summary, setSummary] = useState({ total_logs: 0, unique_users: 0, unique_modules: 0 });

    const [agency, setAgency] = useState('Office of the City Agriculturist');
    const [title, setTitle] = useState('Official System Audit Logs Report');
    const [subtitle, setSubtitle] = useState('AgroProfiler Security, Activity & Data Change Trail');
    const [orientation, setOrientation] = useState<'landscape' | 'portrait'>('landscape');
    const [preparedBy, setPreparedBy] = useState('Super Administrator');
    const [preparedByTitle, setPreparedByTitle] = useState('System Administrator');
    const [reviewedBy, setReviewedBy] = useState('Information Security / Audit Officer');
    const [reviewedByTitle, setReviewedByTitle] = useState('Reviewed / Verified By');
    const [approvedBy, setApprovedBy] = useState('City / Municipal Agriculturist');
    const [approvedByTitle, setApprovedByTitle] = useState('Approved / Noted By');
    const [selectedColumns, setSelectedColumns] = useState<Array<keyof AuditRow>>([
        'created_at',
        'user_name',
        'user_type',
        'event',
        'module',
        'description',
        'ip_address',
    ]);

    const buildFilterQuery = () => {
        const params = new URLSearchParams();
        if (filters.event && filters.event !== 'all') params.set('event', filters.event);
        if (filters.module && filters.module !== 'all') params.set('module', filters.module);
        if (filters.user_id && filters.user_id !== 'all') params.set('user_id', filters.user_id);
        if (filters.start_date) params.set('start_date', filters.start_date);
        if (filters.end_date) params.set('end_date', filters.end_date);
        if (filters.search) params.set('search', filters.search);
        return params;
    };

    useEffect(() => {
        if (!open) return;
        setLoading(true);
        const params = buildFilterQuery();
        fetch(`/super-admin/audit-logs/report/preview?${params.toString()}`, {
            headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        })
            .then((res) => (res.ok ? res.json() : null))
            .then((json) => {
                if (json) {
                    setRows(json.rows || []);
                    if (json.summary) setSummary(json.summary);
                }
            })
            .catch(console.error)
            .finally(() => setLoading(false));
    }, [open]);

    const toggleColumn = (key: keyof AuditRow) => {
        setSelectedColumns((prev) =>
            prev.includes(key)
                ? prev.length > 1
                    ? prev.filter((k) => k !== key)
                    : prev
                : [...prev, key],
        );
    };

    const handleDownload = (format: 'pdf' | 'docx' | 'csv') => {
        const params = buildFilterQuery();
        params.set('format', format);
        params.set('agency', agency);
        params.set('title', title);
        params.set('subtitle', subtitle);
        params.set('orientation', orientation);
        params.set('prepared_by', preparedBy);
        params.set('prepared_by_title', preparedByTitle);
        params.set('reviewed_by', reviewedBy);
        params.set('reviewed_by_title', reviewedByTitle);
        params.set('approved_by', approvedBy);
        params.set('approved_by_title', approvedByTitle);
        params.set('columns', selectedColumns.join(','));

        window.open(`/super-admin/audit-logs/report/export?${params.toString()}`, '_blank', 'noopener,noreferrer');
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogPortal>
                <DialogOverlay className="bg-black/55 backdrop-blur-[1px]" />
                <DialogPrimitive.Content className="fixed left-[50%] top-[50%] z-50 flex max-h-[90vh] w-[96vw] max-w-6xl translate-x-[-50%] translate-y-[-50%] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-slate-200 bg-gradient-to-r from-[#003725] to-[#155e3b] px-6 py-4 text-white dark:border-slate-800">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
                                <FileText className="h-5 w-5 text-[#b2da80]" />
                            </div>
                            <div>
                                <DialogPrimitive.Title className="text-base font-bold">
                                    Audit Logs Professional Report Export (PDF / DOCX / CSV)
                                </DialogPrimitive.Title>
                                <DialogPrimitive.Description className="text-xs text-[#b2da80]">
                                    Configure heading, layout, columns &amp; signatories with live preview before downloading
                                </DialogPrimitive.Description>
                            </div>
                        </div>
                        <DialogPrimitive.Close
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
                            aria-label="Close"
                        >
                            <X className="h-4 w-4" />
                        </DialogPrimitive.Close>
                    </div>

                    {/* Body */}
                    <div className="flex-1 overflow-y-auto">
                        {loading ? (
                            <div className="flex h-72 flex-col items-center justify-center gap-2 text-slate-500">
                                <LoaderCircle className="h-6 w-6 animate-spin text-[#003725]" />
                                <p className="text-xs">Loading audit logs preview...</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 lg:grid-cols-12">
                                {/* Left Configurator */}
                                <div className="lg:col-span-4 space-y-4 border-b lg:border-b-0 lg:border-r border-slate-200 p-5 dark:border-slate-800">
                                    <div className="space-y-2.5">
                                        <h4 className="text-xs font-bold uppercase tracking-wider text-[#003725] dark:text-emerald-400">
                                            Document Heading &amp; Layout
                                        </h4>
                                        <div>
                                            <Label className="text-xs">Office / Agency Name</Label>
                                            <Input value={agency} onChange={(e) => setAgency(e.target.value)} className="mt-1 h-8 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-xs">Report Title</Label>
                                            <Input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 h-8 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-xs">Subtitle</Label>
                                            <Input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className="mt-1 h-8 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-xs">Page Layout</Label>
                                            <div className="mt-1 grid grid-cols-2 gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setOrientation('landscape')}
                                                    className={cn(
                                                        'flex items-center justify-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-semibold',
                                                        orientation === 'landscape'
                                                            ? 'border-[#003725] bg-[#003725] text-white'
                                                            : 'border-slate-200 bg-white text-slate-700',
                                                    )}
                                                >
                                                    Landscape
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setOrientation('portrait')}
                                                    className={cn(
                                                        'flex items-center justify-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-semibold',
                                                        orientation === 'portrait'
                                                            ? 'border-[#003725] bg-[#003725] text-white'
                                                            : 'border-slate-200 bg-white text-slate-700',
                                                    )}
                                                >
                                                    Portrait
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                                        <h4 className="text-xs font-bold uppercase tracking-wider text-[#003725] dark:text-emerald-400">
                                            Signatories
                                        </h4>
                                        <div className="grid grid-cols-2 gap-2">
                                            <div>
                                                <Label className="text-[11px]">Prepared By</Label>
                                                <Input value={preparedBy} onChange={(e) => setPreparedBy(e.target.value)} className="mt-0.5 h-8 text-xs" />
                                            </div>
                                            <div>
                                                <Label className="text-[11px]">Title</Label>
                                                <Input value={preparedByTitle} onChange={(e) => setPreparedByTitle(e.target.value)} className="mt-0.5 h-8 text-xs" />
                                            </div>
                                            <div>
                                                <Label className="text-[11px]">Reviewed By</Label>
                                                <Input value={reviewedBy} onChange={(e) => setReviewedBy(e.target.value)} className="mt-0.5 h-8 text-xs" />
                                            </div>
                                            <div>
                                                <Label className="text-[11px]">Title</Label>
                                                <Input value={reviewedByTitle} onChange={(e) => setReviewedByTitle(e.target.value)} className="mt-0.5 h-8 text-xs" />
                                            </div>
                                            <div>
                                                <Label className="text-[11px]">Approved By</Label>
                                                <Input value={approvedBy} onChange={(e) => setApprovedBy(e.target.value)} className="mt-0.5 h-8 text-xs" />
                                            </div>
                                            <div>
                                                <Label className="text-[11px]">Title</Label>
                                                <Input value={approvedByTitle} onChange={(e) => setApprovedByTitle(e.target.value)} className="mt-0.5 h-8 text-xs" />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                                        <h4 className="text-xs font-bold uppercase tracking-wider text-[#003725] dark:text-emerald-400">
                                            Visible Columns ({selectedColumns.length})
                                        </h4>
                                        <div className="grid grid-cols-2 gap-1.5">
                                            {ALL_COLUMNS.map((col) => (
                                                <label
                                                    key={col.key}
                                                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-2 py-1.5 text-xs hover:bg-slate-50"
                                                >
                                                    <Checkbox
                                                        checked={selectedColumns.includes(col.key)}
                                                        onCheckedChange={() => toggleColumn(col.key)}
                                                        className="data-[state=checked]:border-[#003725] data-[state=checked]:bg-[#003725]"
                                                    />
                                                    <span className="truncate font-medium">{col.label}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* Right Live Preview */}
                                <div className="lg:col-span-8 bg-slate-100 p-5 dark:bg-slate-950/60">
                                    <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
                                        <span className="inline-flex items-center gap-1.5 font-semibold">
                                            <Eye className="h-3.5 w-3.5 text-[#003725]" />
                                            Live Formal Document Preview ({orientation})
                                        </span>
                                        <span>Showing up to 8 preview rows (all {rows.length} included on export)</span>
                                    </div>

                                    <div
                                        className={cn(
                                            'mx-auto rounded-xl border border-slate-300 bg-white p-5 text-slate-900 shadow-sm',
                                            orientation === 'portrait' ? 'max-w-[480px]' : 'w-full',
                                        )}
                                    >
                                        <div className="mb-4 flex items-start justify-between border-b-2 border-[#003725] pb-3">
                                            <div className="flex items-center gap-3">
                                                <div className="flex shrink-0 items-center gap-1.5">
                                                    <img src="/da%20logo.jpg" alt="DA Logo" className="h-10 w-10 object-contain" />
                                                    <img src="/ocag%20logo.png" alt="OCAG Logo" className="h-10 w-10 object-contain" />
                                                </div>
                                                <div>
                                                    <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">
                                                        Republic of the Philippines • Department of Agriculture
                                                    </p>
                                                    <p className="text-xs font-extrabold uppercase text-[#003725]">{agency}</p>
                                                    <p className="text-sm font-extrabold text-slate-900">{title}</p>
                                                    {subtitle && <p className="text-[10px] text-slate-500">{subtitle}</p>}
                                                </div>
                                            </div>
                                            <div className="text-right text-[10px] text-slate-500">
                                                <p><strong>Entries:</strong> {summary.total_logs}</p>
                                                <p><strong>Users:</strong> {summary.unique_users}</p>
                                            </div>
                                        </div>

                                        <div className="overflow-x-auto">
                                            <table className="w-full border-collapse text-[10px]">
                                                <thead>
                                                    <tr className="bg-[#003725] text-white">
                                                        <th className="border border-[#003725] px-2 py-1.5 text-center">#</th>
                                                        {selectedColumns.map((colKey) => (
                                                            <th key={colKey} className="border border-[#003725] px-2 py-1.5 text-left uppercase">
                                                                {ALL_COLUMNS.find((c) => c.key === colKey)?.label}
                                                            </th>
                                                        ))}
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {rows.slice(0, 8).map((row, idx) => (
                                                        <tr key={row.id} className={idx % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                                                            <td className="border border-slate-200 px-2 py-1 text-center font-semibold">
                                                                {idx + 1}
                                                            </td>
                                                            {selectedColumns.map((colKey) => (
                                                                <td key={colKey} className="border border-slate-200 px-2 py-1">
                                                                    {String(row[colKey] ?? '—')}
                                                                </td>
                                                            ))}
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Footer: PDF / DOCX / CSV Download Buttons */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                        <span className="text-xs text-slate-500">
                            Choose your export format — all exports are recorded in Audit Logs.
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => handleDownload('csv')}
                                disabled={loading || selectedColumns.length === 0}
                                className="gap-1.5"
                            >
                                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
                                Export CSV
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => handleDownload('docx')}
                                disabled={loading || selectedColumns.length === 0}
                                className="gap-1.5"
                            >
                                <FileType2 className="h-3.5 w-3.5 text-blue-700" />
                                Export DOCX
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                onClick={() => handleDownload('pdf')}
                                disabled={loading || selectedColumns.length === 0}
                                className="gap-1.5 bg-[#003725] text-white hover:bg-[#004d34]"
                            >
                                <Download className="h-3.5 w-3.5" />
                                Download PDF
                            </Button>
                        </div>
                    </div>
                </DialogPrimitive.Content>
            </DialogPortal>
        </Dialog>
    );
}
