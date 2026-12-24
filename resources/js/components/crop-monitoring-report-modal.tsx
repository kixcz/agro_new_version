import { useEffect, useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Dialog, DialogOverlay, DialogPortal } from '@/components/ui/dialog';
import { ReportDownloadProgressModal, useReportDownload } from '@/components/report-download-progress-modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
    FileText,
    Download,
    History,
    SlidersHorizontal,
    X,
    LoaderCircle,
    Clock,
    ArrowRight,
    Eye,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface MonitoringReportRow {
    id: number;
    observation_date: string;
    item_name: string;
    description: string;
    photo: string | null;
    weather_condition: string;
    temperature: string;
    humidity: string;
    wind_speed: string;
    weather_notes: string;
    coordinates: string;
    updated_by: string;
}

interface MonitoringAuditEntry {
    id: number;
    event: string;
    user_name: string;
    user_role: string;
    description: string;
    old_values: Record<string, any>;
    new_values: Record<string, any>;
    created_at: string;
}

interface CropMonitoringReportModalProps {
    folderId: number;
    folderName: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    defaultTab?: 'config' | 'history';
}

const ALL_COLUMNS: Array<{ key: keyof MonitoringReportRow; label: string }> = [
    { key: 'observation_date', label: 'Observation Date' },
    { key: 'item_name', label: 'Stage / Entry Title' },
    { key: 'description', label: 'Field Observation' },
    { key: 'photo', label: 'Photo' },
    { key: 'weather_condition', label: 'Weather' },
    { key: 'temperature', label: 'Temp' },
    { key: 'humidity', label: 'Humidity' },
    { key: 'wind_speed', label: 'Wind Speed' },
    { key: 'weather_notes', label: 'Weather Notes' },
    { key: 'coordinates', label: 'GPS Coordinates' },
    { key: 'updated_by', label: 'Logged By' },
];

export function CropMonitoringReportModal({
    folderId,
    folderName,
    open,
    onOpenChange,
    defaultTab = 'config',
}: CropMonitoringReportModalProps) {
    const [activeTab, setActiveTab] = useState<'config' | 'history'>(defaultTab);
    const [loading, setLoading] = useState(false);
    const { downloadState, isDownloading, startDownload, closeDownloadModal } = useReportDownload();
    const [rows, setRows] = useState<MonitoringReportRow[]>([]);
    const [summary, setSummary] = useState({
        total_entries: 0,
        latest_date: '—',
    });
    const [auditLogs, setAuditLogs] = useState<MonitoringAuditEntry[]>([]);

    const [agency, setAgency] = useState('Office of the City Agriculturist');
    const [title, setTitle] = useState(`${folderName} — Crop Monitoring Report`);
    const [subtitle, setSubtitle] = useState('Official Field Crop Observation & Agro-Climatic Timeline Report');
    const [orientation, setOrientation] = useState<'landscape' | 'portrait'>('landscape');
    const [preparedBy, setPreparedBy] = useState('System Administrator');
    const [preparedByTitle, setPreparedByTitle] = useState('Field Monitoring Officer');
    const [reviewedBy, setReviewedBy] = useState('Senior Agricultural Technologist');
    const [reviewedByTitle, setReviewedByTitle] = useState('Reviewed / Verified By');
    const [approvedBy, setApprovedBy] = useState('City / Municipal Agriculturist');
    const [approvedByTitle, setApprovedByTitle] = useState('Approved / Noted By');
    const [selectedColumns, setSelectedColumns] = useState<Array<keyof MonitoringReportRow>>([
        'observation_date',
        'item_name',
        'description',
        'weather_condition',
        'temperature',
        'humidity',
        'updated_by',
    ]);

    useEffect(() => {
        setActiveTab(defaultTab);
        setTitle(`${folderName} — Crop Monitoring Report`);
    }, [defaultTab, open, folderName]);

    const loadData = async () => {
        setLoading(true);
        try {
            const [previewRes, logsRes] = await Promise.all([
                fetch(`/admin/monitoring-folders/${folderId}/report/preview`, {
                    headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                }),
                fetch(`/admin/monitoring-folders/${folderId}/audit-logs`, {
                    headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                }),
            ]);

            if (previewRes.ok) {
                const pJson = await previewRes.json();
                setRows(pJson.rows || []);
                if (pJson.summary) {
                    setSummary({
                        total_entries: pJson.summary.total_entries || 0,
                        latest_date: pJson.summary.latest_date || '—',
                    });
                }
            }
            if (logsRes.ok) {
                const lJson = await logsRes.json();
                setAuditLogs(lJson.audit_logs || []);
            }
        } catch (err) {
            console.error('Failed to load crop monitoring report data:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (open && folderId) {
            loadData();
        }
    }, [open, folderId]);

    const toggleColumn = (key: keyof MonitoringReportRow) => {
        setSelectedColumns((prev) =>
            prev.includes(key)
                ? prev.length > 1
                    ? prev.filter((k) => k !== key)
                    : prev
                : [...prev, key],
        );
    };

    const handleDownloadReport = () => {
        const params = new URLSearchParams({
            agency,
            title,
            subtitle,
            orientation,
            prepared_by: preparedBy,
            prepared_by_title: preparedByTitle,
            reviewed_by: reviewedBy,
            reviewed_by_title: reviewedByTitle,
            approved_by: approvedBy,
            approved_by_title: approvedByTitle,
            columns: selectedColumns.join(','),
        });

        startDownload({
            url: `/admin/monitoring-folders/${folderId}/report/print?${params.toString()}`,
            reportTitle: title || 'Crop Monitoring Report',
            fallbackFilename: `Crop_Monitoring_Report_${folderId}_${new Date().toISOString().slice(0, 10)}.pdf`,
            onComplete: () => loadData(),
        });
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
                                    Crop Monitoring Formal Report &amp; Audit Trail
                                </DialogPrimitive.Title>
                                <DialogPrimitive.Description className="text-xs text-[#b2da80]">
                                    {folderName} • Configure heading, layout, columns &amp; signatories before downloading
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
                    <div className="flex items-center gap-1.5 border-b border-slate-200 bg-slate-50 px-6 py-2 dark:border-slate-800 dark:bg-slate-950/50">
                        <button
                            type="button"
                            onClick={() => setActiveTab('config')}
                            className={cn(
                                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                                activeTab === 'config'
                                    ? 'bg-[#003725] text-white shadow-xs'
                                    : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800',
                            )}
                        >
                            <SlidersHorizontal className="h-3.5 w-3.5" />
                            <span>Configure Report &amp; Live Preview</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('history')}
                            className={cn(
                                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                                activeTab === 'history'
                                    ? 'bg-[#003725] text-white shadow-xs'
                                    : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800',
                            )}
                        >
                            <History className="h-3.5 w-3.5" />
                            <span>Change &amp; Download History ({auditLogs.length})</span>
                        </button>
                    </div>

                    {/* Body */}
                    <div className="flex-1 overflow-y-auto">
                        {loading ? (
                            <div className="flex h-72 flex-col items-center justify-center gap-2 text-slate-500">
                                <LoaderCircle className="h-6 w-6 animate-spin text-[#003725]" />
                                <p className="text-xs font-medium">Loading monitoring timeline &amp; audit trail...</p>
                            </div>
                        ) : activeTab === 'config' ? (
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
                                            <Label className="text-xs">Page Layout / Orientation</Label>
                                            <div className="mt-1 grid grid-cols-2 gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setOrientation('landscape')}
                                                    className={cn(
                                                        'flex items-center justify-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all',
                                                        orientation === 'landscape'
                                                            ? 'border-[#003725] bg-[#003725] text-white shadow-xs'
                                                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300',
                                                    )}
                                                >
                                                    <span className="inline-block h-3 w-4 rounded-[2px] border-2 border-current" />
                                                    <span>Landscape</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setOrientation('portrait')}
                                                    className={cn(
                                                        'flex items-center justify-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all',
                                                        orientation === 'portrait'
                                                            ? 'border-[#003725] bg-[#003725] text-white shadow-xs'
                                                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300',
                                                    )}
                                                >
                                                    <span className="inline-block h-4 w-3 rounded-[2px] border-2 border-current" />
                                                    <span>Portrait</span>
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                                        <h4 className="text-xs font-bold uppercase tracking-wider text-[#003725] dark:text-emerald-400">
                                            Signatories (Names &amp; Titles)
                                        </h4>
                                        <div className="grid grid-cols-2 gap-2">
                                            <div>
                                                <Label className="text-[11px]">Prepared By</Label>
                                                <Input value={preparedBy} onChange={(e) => setPreparedBy(e.target.value)} className="mt-0.5 h-8 text-xs" />
                                            </div>
                                            <div>
                                                <Label className="text-[11px]">Title / Role</Label>
                                                <Input value={preparedByTitle} onChange={(e) => setPreparedByTitle(e.target.value)} className="mt-0.5 h-8 text-xs" />
                                            </div>
                                            <div>
                                                <Label className="text-[11px]">Reviewed By</Label>
                                                <Input value={reviewedBy} onChange={(e) => setReviewedBy(e.target.value)} className="mt-0.5 h-8 text-xs" />
                                            </div>
                                            <div>
                                                <Label className="text-[11px]">Title / Role</Label>
                                                <Input value={reviewedByTitle} onChange={(e) => setReviewedByTitle(e.target.value)} className="mt-0.5 h-8 text-xs" />
                                            </div>
                                            <div>
                                                <Label className="text-[11px]">Approved / Noted By</Label>
                                                <Input value={approvedBy} onChange={(e) => setApprovedBy(e.target.value)} className="mt-0.5 h-8 text-xs" />
                                            </div>
                                            <div>
                                                <Label className="text-[11px]">Title / Role</Label>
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
                                                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-2 py-1.5 text-xs hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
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
                                            Live Formal Document Preview ({orientation === 'landscape' ? 'Landscape / Horizontal' : 'Portrait / Vertical'})
                                        </span>
                                        <span>Showing up to 8 preview rows (all {rows.length} included on download)</span>
                                    </div>

                                    <div
                                        className={cn(
                                            'mx-auto rounded-xl border border-slate-300 bg-white p-7 text-slate-900 shadow-sm transition-all duration-200',
                                            orientation === 'portrait' ? 'max-w-[540px]' : 'w-full',
                                        )}
                                    >
                                        <div className="mb-3 flex items-center justify-between gap-3 border-b-2 border-[#003725] pb-3">
                                            <img src="/da%20logo.jpg" alt="DA Logo" className="h-12 w-12 shrink-0 object-contain" />
                                            <div className="flex-1 text-center">
                                                <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">
                                                    Republic of the Philippines • Department of Agriculture
                                                </p>
                                                <p className="text-xs font-extrabold uppercase text-[#003725]">{agency}</p>
                                                <p className="mt-0.5 text-sm font-extrabold uppercase text-slate-900">{title}</p>
                                                {subtitle && <p className="text-[10px] text-slate-500">{subtitle}</p>}
                                            </div>
                                            <img src="/ocag%20logo.png" alt="OCAG Logo" className="h-12 w-12 shrink-0 object-contain" />
                                        </div>

                                        <div className="mb-3 flex items-center justify-between text-[10px] text-slate-600">
                                            <span><strong>Total Observations:</strong> {rows.length}</span>
                                            <span><strong>Layout:</strong> {orientation === 'landscape' ? 'Landscape' : 'Portrait'}</span>
                                        </div>

                                        <div className="overflow-x-auto">
                                            <table className={cn('w-full table-fixed border-collapse', orientation === 'portrait' ? 'text-[8.5px]' : 'text-[10px]')}>
                                                <thead>
                                                    <tr className="bg-[#003725] text-white">
                                                        <th className="w-7 border border-[#003725] px-1.5 py-1.5 text-center">#</th>
                                                        {selectedColumns.map((colKey) => {
                                                            const colDef = ALL_COLUMNS.find((c) => c.key === colKey);
                                                            return (
                                                                <th key={colKey} className="break-words border border-[#003725] px-1.5 py-1.5 text-left uppercase">
                                                                    {colDef?.label}
                                                                </th>
                                                            );
                                                        })}
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {rows.slice(0, 8).map((row, idx) => (
                                                        <tr key={row.id} className={idx % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                                                            <td className="border border-slate-200 px-1.5 py-1 text-center font-semibold">
                                                                {idx + 1}
                                                            </td>
                                                            {selectedColumns.map((colKey) => (
                                                                <td
                                                                    key={colKey}
                                                                    className={cn(
                                                                        'break-words border border-slate-200 px-1.5 py-1',
                                                                        colKey === 'item_name' && 'font-bold text-[#003725]',
                                                                        colKey === 'photo' && 'text-center',
                                                                    )}
                                                                >
                                                                    {colKey === 'photo' ? (
                                                                        row.photo ? (
                                                                            <img
                                                                                src={row.photo}
                                                                                alt={row.item_name}
                                                                                className="mx-auto h-10 w-14 rounded border border-slate-200 object-cover"
                                                                            />
                                                                        ) : (
                                                                            <span className="text-slate-400">—</span>
                                                                        )
                                                                    ) : (
                                                                        String(row[colKey] ?? '—')
                                                                    )}
                                                                </td>
                                                            ))}
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>

                                        <div className="mt-6 grid grid-cols-3 gap-5 border-t border-slate-200 pt-4 text-[9.5px]">
                                            <div className="text-center">
                                                <p className="text-left text-slate-500">Prepared by:</p>
                                                <p className="mt-4 border-b border-slate-900 pb-0.5 font-bold uppercase">{preparedBy}</p>
                                                <p className="mt-0.5 text-slate-500">{preparedByTitle}</p>
                                            </div>
                                            <div className="text-center">
                                                <p className="text-left text-slate-500">Reviewed / Verified by:</p>
                                                <p className="mt-4 border-b border-slate-900 pb-0.5 font-bold uppercase">{reviewedBy}</p>
                                                <p className="mt-0.5 text-slate-500">{reviewedByTitle}</p>
                                            </div>
                                            <div className="text-center">
                                                <p className="text-left text-slate-500">Approved / Noted by:</p>
                                                <p className="mt-4 border-b border-slate-900 pb-0.5 font-bold uppercase">{approvedBy}</p>
                                                <p className="mt-0.5 text-slate-500">{approvedByTitle}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-3 p-6">
                                {auditLogs.length === 0 ? (
                                    <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 text-center text-slate-500">
                                        <History className="mb-2 h-6 w-6 opacity-50" />
                                        <p className="text-sm font-semibold">No changes or downloads recorded for this folder yet</p>
                                        <p className="text-xs">Timeline entry additions, updates, deletions, and report downloads will appear here.</p>
                                    </div>
                                ) : (
                                    auditLogs.map((log) => (
                                        <div key={log.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className={cn(
                                                            'rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase',
                                                            log.event === 'updated'
                                                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                                                : log.event === 'deleted'
                                                                  ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                                                                  : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
                                                        )}
                                                    >
                                                        {log.event}
                                                    </span>
                                                    <span className="text-xs font-bold text-slate-900 dark:text-white">{log.user_name}</span>
                                                    <span className="text-[11px] capitalize text-slate-500">({log.user_role})</span>
                                                </div>
                                                <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                                                    <Clock className="h-3 w-3" />
                                                    {log.created_at}
                                                </span>
                                            </div>
                                            <p className="mt-1.5 text-xs text-slate-700 dark:text-slate-300">{log.description}</p>

                                            {log.event === 'updated' && log.new_values && Object.keys(log.new_values).length > 0 && (
                                                <div className="mt-2.5 space-y-1 rounded-lg border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
                                                    {Object.entries(log.new_values).map(([field, newVal]) => (
                                                        <div key={field} className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                                            <span className="font-semibold capitalize text-slate-700 dark:text-slate-200">
                                                                {field.replace(/_/g, ' ')}:
                                                            </span>
                                                            <span className="rounded bg-rose-50 px-1.5 py-0.5 text-rose-700 line-through">
                                                                {String(log.old_values?.[field] ?? '—') || '—'}
                                                            </span>
                                                            <ArrowRight className="h-3 w-3 text-slate-400" />
                                                            <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-700">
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
                        )}
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                        <span className="text-xs text-slate-500">
                            Downloading this report automatically logs your name, timestamp, layout, and columns in the audit trail.
                        </span>
                        <Button
                            type="button"
                            size="sm"
                            onClick={handleDownloadReport}
                            disabled={loading || isDownloading || selectedColumns.length === 0}
                            className="gap-1.5 bg-[#003725] text-white hover:bg-[#004d34]"
                        >
                            {isDownloading ? (
                                <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                                <Download className="h-3.5 w-3.5" />
                            )}
                            {isDownloading ? 'Downloading...' : 'Download Formal Report'}
                        </Button>
                    </div>
                </DialogPrimitive.Content>
            </DialogPortal>
            <ReportDownloadProgressModal state={downloadState} onClose={closeDownloadModal} />
        </Dialog>
    );
}
