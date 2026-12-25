import { Calendar, Clock, ExternalLink, History, Image as ImageIcon, Pencil, User } from 'lucide-react';
import { useState } from 'react';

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

export interface ProfileAuditLog {
    id: number;
    event: string;
    module: string;
    user_name: string;
    user_role?: string;
    description: string;
    old_values?: Record<string, any>;
    new_values?: Record<string, any>;
    created_at?: string;
}

export interface DetailField {
    label: string;
    value: string | number | null | undefined;
    mono?: boolean;
}

export interface RecordDetailConfig {
    entityType: 'farm' | 'parcel' | 'document' | 'allocation' | 'monitoring' | 'damage';
    entityId: number;
    title: string;
    subtitle?: string;
    badges?: { label: string; className?: string }[];
    photos?: string[];
    fields: DetailField[];
    notes?: string | null;
    fileUrl?: string | null;
    onEdit?: () => void;
}

export function FarmerRecordDetailModal({
    open,
    onOpenChange,
    record,
    auditLogs = [],
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    record: RecordDetailConfig | null;
    auditLogs?: ProfileAuditLog[];
}) {
    const [activePhotoIdx, setActivePhotoIdx] = useState(0);

    if (!record) return null;

    const photos = (record.photos || []).filter(Boolean);
    const activePhoto = photos[activePhotoIdx] ?? photos[0] ?? null;

    const itemLogs = auditLogs.filter((log) => {
        const nv = log.new_values || {};
        if (nv.entity_type === record.entityType && Number(nv.entity_id) === Number(record.entityId)) {
            return true;
        }
        if (record.entityType === 'document' && Number(nv.document_id) === Number(record.entityId)) {
            return true;
        }
        return false;
    });

    const lastEdit = itemLogs.find((l) => l.event === 'updated') ?? itemLogs[0] ?? null;

    return (
        <Dialog
            open={open}
            onOpenChange={(v) => {
                if (!v) setActivePhotoIdx(0);
                onOpenChange(v);
            }}
        >
            <DialogContent className="flex max-h-[90vh] max-w-2xl flex-col gap-0 overflow-hidden p-0">
                <DialogHeader className="border-b border-border/70 bg-muted/20 px-6 py-4 text-left">
                    <div className="flex flex-wrap items-center gap-2">
                        <DialogTitle className="text-base font-bold text-foreground">{record.title}</DialogTitle>
                        {record.badges?.map((b, i) => (
                            <Badge key={i} variant="secondary" className={`rounded-full text-[11px] capitalize ${b.className || ''}`}>
                                {b.label}
                            </Badge>
                        ))}
                    </div>
                    {record.subtitle && <DialogDescription className="text-xs">{record.subtitle}</DialogDescription>}
                </DialogHeader>

                <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                    {/* Photo / Proof Gallery */}
                    {photos.length > 0 && (
                        <div className="overflow-hidden rounded-xl border border-border/80 bg-muted/20">
                            <div className="flex items-center justify-between border-b border-border/60 bg-muted/30 px-3.5 py-2">
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                                    <ImageIcon className="h-3.5 w-3.5 text-primary" />
                                    Photos &amp; Proofs ({photos.length})
                                </span>
                                {activePhoto && (
                                    <a
                                        href={activePhoto}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                                    >
                                        Open full size <ExternalLink className="h-3 w-3" />
                                    </a>
                                )}
                            </div>
                            <div className="p-3">
                                {activePhoto && (
                                    <img
                                        src={activePhoto}
                                        alt={record.title}
                                        className="mx-auto max-h-64 w-full rounded-lg object-contain bg-background"
                                    />
                                )}
                                {photos.length > 1 && (
                                    <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
                                        {photos.map((url, idx) => (
                                            <button
                                                key={`${url}-${idx}`}
                                                type="button"
                                                onClick={() => setActivePhotoIdx(idx)}
                                                className={`h-12 w-12 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                                                    idx === activePhotoIdx
                                                        ? 'border-primary ring-2 ring-primary/25'
                                                        : 'border-border/70 opacity-75 hover:opacity-100'
                                                }`}
                                            >
                                                <img src={url} alt={`Photo ${idx + 1}`} className="h-full w-full object-cover" />
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Structured Details */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {record.fields.map((f, idx) => (
                            <div key={idx} className="rounded-xl border border-border/70 bg-muted/15 px-3.5 py-2.5">
                                <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                                    {f.label}
                                </div>
                                <div className={`mt-0.5 text-sm font-semibold text-foreground ${f.mono ? 'font-mono' : ''}`}>
                                    {f.value !== null && f.value !== undefined && String(f.value).trim() !== ''
                                        ? String(f.value)
                                        : '—'}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Notes */}
                    {record.notes && (
                        <div className="rounded-xl border border-border/70 bg-muted/20 p-3.5">
                            <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                Notes / Remarks
                            </div>
                            <p className="mt-1 whitespace-pre-wrap text-xs text-foreground">{record.notes}</p>
                        </div>
                    )}

                    {/* Edit & Activity History (Who & When) */}
                    <div className="rounded-xl border border-border/80 bg-card">
                        <div className="flex items-center justify-between border-b border-border/70 bg-muted/25 px-4 py-2.5">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                                <History className="h-3.5 w-3.5 text-primary" />
                                Edit &amp; Activity History ({itemLogs.length})
                            </span>
                            {lastEdit && (
                                <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                                    <Clock className="h-3 w-3" />
                                    Last {lastEdit.event}: {lastEdit.created_at}
                                </span>
                            )}
                        </div>
                        {itemLogs.length === 0 ? (
                            <div className="px-4 py-4 text-xs text-muted-foreground">
                                No edits recorded yet for this item. Any future edits will be logged here with editor name and timestamp.
                            </div>
                        ) : (
                            <div className="divide-y divide-border/60">
                                {itemLogs.map((log) => (
                                    <div key={log.id} className="flex items-start justify-between gap-3 px-4 py-2.5 text-xs">
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <Badge variant="outline" className="rounded-full px-2 py-0 text-[10px] capitalize">
                                                    {log.event}
                                                </Badge>
                                                <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                                                    <User className="h-3 w-3 text-primary" />
                                                    {log.user_name}
                                                </span>
                                            </div>
                                            <p className="mt-0.5 text-muted-foreground">{log.description}</p>
                                        </div>
                                        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-muted-foreground tabular-nums">
                                            <Calendar className="h-3 w-3" />
                                            {log.created_at}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <DialogFooter className="border-t border-border/70 bg-muted/20 px-6 py-3.5">
                    {record.fileUrl && (
                        <Button type="button" variant="outline" size="sm" asChild className="gap-1.5">
                            <a href={record.fileUrl} target="_blank" rel="noopener noreferrer">
                                <ExternalLink className="h-3.5 w-3.5" />
                                Open File
                            </a>
                        </Button>
                    )}
                    {record.onEdit && (
                        <Button
                            type="button"
                            size="sm"
                            className="gap-1.5"
                            onClick={() => {
                                onOpenChange(false);
                                record.onEdit?.();
                            }}
                        >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                        </Button>
                    )}
                    <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
                        Close
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
