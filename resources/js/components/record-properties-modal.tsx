import { useEffect, useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Dialog, DialogOverlay, DialogPortal } from '@/components/ui/dialog';
import { Info, X, LoaderCircle, UserPlus, Pencil, Clock, ArrowRight, History } from 'lucide-react';
import { cn } from '@/lib/utils';

export type RecordPropertyType =
    | 'farmer'
    | 'farm'
    | 'distribution-record'
    | 'crop-damage-record'
    | 'monitoring-folder';

interface RecordPropertiesModalProps {
    type: RecordPropertyType;
    recordId: number | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function RecordPropertiesModal({
    type,
    recordId,
    open,
    onOpenChange,
}: RecordPropertiesModalProps) {
    const [loading, setLoading] = useState(false);
    const [record, setRecord] = useState<any>(null);
    const [auditLogs, setAuditLogs] = useState<any[]>([]);

    useEffect(() => {
        if (!open || !recordId) return;
        setLoading(true);
        fetch(`/admin/record-properties/${type}/${recordId}`, {
            headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        })
            .then((res) => (res.ok ? res.json() : null))
            .then((json) => {
                if (json) {
                    setRecord(json.record);
                    setAuditLogs(json.audit_logs || []);
                }
            })
            .catch(console.error)
            .finally(() => setLoading(false));
    }, [open, type, recordId]);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogPortal>
                <DialogOverlay className="bg-black/55 backdrop-blur-[1px]" />
                <DialogPrimitive.Content className="fixed left-[50%] top-[50%] z-50 flex max-h-[85vh] w-[95vw] max-w-2xl translate-x-[-50%] translate-y-[-50%] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-slate-200 bg-gradient-to-r from-[#003725] to-[#155e3b] px-5 py-4 text-white dark:border-slate-800">
                        <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                                <Info className="h-5 w-5 text-[#b2da80]" />
                            </div>
                            <div>
                                <DialogPrimitive.Title className="text-sm font-bold">
                                    {record?.title || 'Record Properties'}
                                </DialogPrimitive.Title>
                                <DialogPrimitive.Description className="text-[11px] text-[#b2da80]">
                                    {record ? `${record.type_label} #${record.id} • ${record.subtitle}` : 'Loading properties & audit history...'}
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
                    <div className="flex-1 overflow-y-auto p-5 space-y-4">
                        {loading || !record ? (
                            <div className="flex h-48 flex-col items-center justify-center gap-2 text-slate-500">
                                <LoaderCircle className="h-6 w-6 animate-spin text-[#003725]" />
                                <p className="text-xs">Loading record properties...</p>
                            </div>
                        ) : (
                            <>
                                {/* Properties Summary Grid */}
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40">
                                        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                            <UserPlus className="h-3.5 w-3.5 text-emerald-600" />
                                            <span>Added By</span>
                                        </div>
                                        <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                                            {record.added_by}
                                        </p>
                                        <p className="text-[11px] text-slate-500">
                                            {record.created_at}
                                        </p>
                                    </div>

                                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40">
                                        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                            <Pencil className="h-3.5 w-3.5 text-amber-600" />
                                            <span>Last Edited By</span>
                                        </div>
                                        <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                                            {record.last_edited_by}
                                        </p>
                                        <p className="text-[11px] text-slate-500">
                                            {record.last_edited_at} ({record.total_edits} edit{record.total_edits === 1 ? '' : 's'})
                                        </p>
                                    </div>
                                </div>

                                {/* Detailed Change & Download History */}
                                <div>
                                    <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#003725] dark:text-emerald-400">
                                        <History className="h-3.5 w-3.5" />
                                        Audit History ({auditLogs.length})
                                    </h4>
                                    {auditLogs.length === 0 ? (
                                        <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500 dark:border-slate-800">
                                            No audit events recorded for this item yet. Future edits and report downloads will appear here.
                                        </div>
                                    ) : (
                                        <div className="space-y-2.5">
                                            {auditLogs.map((log) => (
                                                <div
                                                    key={log.id}
                                                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-950/30"
                                                >
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <div className="flex items-center gap-2">
                                                            <span
                                                                className={cn(
                                                                    'rounded-full px-2 py-0.5 text-[10px] font-bold uppercase',
                                                                    log.event === 'updated'
                                                                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                                                        : log.event === 'deleted'
                                                                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                                                                          : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
                                                                )}
                                                            >
                                                                {log.event}
                                                            </span>
                                                            <span className="text-xs font-bold text-slate-900 dark:text-white">
                                                                {log.user_name}
                                                            </span>
                                                            <span className="text-[10px] capitalize text-slate-500">
                                                                ({log.user_role})
                                                            </span>
                                                        </div>
                                                        <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
                                                            <Clock className="h-3 w-3" />
                                                            {log.created_at}
                                                        </span>
                                                    </div>
                                                    <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                                                        {log.description}
                                                    </p>
                                                    {log.event === 'updated' && log.new_values && Object.keys(log.new_values).length > 0 && (
                                                        <div className="mt-2 space-y-1 rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900">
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
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                </DialogPrimitive.Content>
            </DialogPortal>
        </Dialog>
    );
}
