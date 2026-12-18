import { useMemo, useState, useEffect } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Dialog, DialogOverlay, DialogPortal } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Download, Eye, ExternalLink, FileText, Maximize2, Table as TableIcon, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PerBarangayItem {
    barangay: string;
    commodity: string;
    count: number;
}

interface CommodityMatrixSectionProps {
    perBarangay: PerBarangayItem[];
    byCommodity?: Array<{ name: string; count: number }>;
    registeredCommodities?: string[];
    dateStart?: string | null;
    dateEnd?: string | null;
}

export function CommodityMatrixSection({
    perBarangay,
    byCommodity = [],
    registeredCommodities = [],
    dateStart,
    dateEnd,
}: CommodityMatrixSectionProps) {
    const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
    const [isFullPreviewOpen, setIsFullPreviewOpen] = useState(false);
    const [debouncedPreviewUrl, setDebouncedPreviewUrl] = useState('');

    // Derive unique sorted commodities (merge perBarangay, byCommodity, and registeredCommodities)
    const allCommodities = useMemo(() => {
        const set = new Set<string>();
        perBarangay.forEach((r) => {
            if (r.commodity) set.add(r.commodity);
        });
        byCommodity.forEach((r) => {
            if (r.name) set.add(r.name);
        });
        registeredCommodities.forEach((name) => {
            if (name) set.add(name);
        });
        return Array.from(set).sort();
    }, [perBarangay, byCommodity, registeredCommodities]);

    const barangays = useMemo(() => {
        return Array.from(new Set(perBarangay.map((r) => r.barangay).filter(Boolean))).sort();
    }, [perBarangay]);

    const [selectedCommodities, setSelectedCommodities] = useState<string[]>(allCommodities);
    useEffect(() => {
        setSelectedCommodities(allCommodities);
    }, [allCommodities.join('|')]);

    // PDF Configurator State
    const [agency, setAgency] = useState('Office of the City Agriculturist');
    const [title, setTitle] = useState('Barangay Commodity Count Matrix Report');
    const [subtitle, setSubtitle] = useState('Distribution of Registered Commodities per Barangay (AgroProfiler)');
    const [orientation, setOrientation] = useState<'landscape' | 'portrait'>('landscape');
    const [preparedBy, setPreparedBy] = useState('System Administrator');
    const [preparedByTitle, setPreparedByTitle] = useState('Agricultural Data Officer');
    const [reviewedBy, setReviewedBy] = useState('Agricultural Program Coordinator');
    const [reviewedByTitle, setReviewedByTitle] = useState('Reviewed / Verified By');
    const [approvedBy, setApprovedBy] = useState('City / Municipal Agriculturist');
    const [approvedByTitle, setApprovedByTitle] = useState('Approved / Noted By');

    const lookup = useMemo(() => {
        const map: Record<string, Record<string, number>> = {};
        perBarangay.forEach((row) => {
            if (!map[row.barangay]) map[row.barangay] = {};
            map[row.barangay][row.commodity] = (map[row.barangay][row.commodity] || 0) + Number(row.count || 0);
        });
        return map;
    }, [perBarangay]);

    const colTotals = useMemo(() => {
        const totals: Record<string, number> = {};
        allCommodities.forEach((c) => {
            totals[c] = barangays.reduce((sum, b) => sum + (lookup[b]?.[c] || 0), 0);
        });
        return totals;
    }, [allCommodities, barangays, lookup]);

    const grandTotal = useMemo(
        () => Object.values(colTotals).reduce((s, v) => s + v, 0),
        [colTotals],
    );

    const toggleCommodity = (name: string) => {
        setSelectedCommodities((prev) =>
            prev.includes(name)
                ? prev.length > 1
                    ? prev.filter((c) => c !== name)
                    : prev
                : [...prev, name],
        );
    };

    const buildPdfUrl = (preview = false) => {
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
            columns: selectedCommodities.join(','),
        });
        if (dateStart) params.set('date_start', dateStart);
        if (dateEnd) params.set('date_end', dateEnd);
        if (preview) params.set('preview', '1');

        return `/dashboard/commodities-matrix/pdf?${params.toString()}`;
    };

    const handleDownloadPdf = () => {
        window.open(buildPdfUrl(false), '_blank', 'noopener,noreferrer');
    };

    const handleOpenFullPreview = () => {
        setIsFullPreviewOpen(true);
    };

    const currentPreviewUrl = useMemo(
        () => buildPdfUrl(true),
        [
            agency,
            title,
            subtitle,
            orientation,
            preparedBy,
            preparedByTitle,
            reviewedBy,
            reviewedByTitle,
            approvedBy,
            approvedByTitle,
            selectedCommodities.join(','),
            dateStart,
            dateEnd,
        ],
    );

    useEffect(() => {
        if (!isPdfModalOpen) return;
        const timer = setTimeout(() => {
            setDebouncedPreviewUrl(currentPreviewUrl);
        }, 450);
        return () => clearTimeout(timer);
    }, [isPdfModalOpen, currentPreviewUrl]);

    return (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-card">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-[#003725] dark:bg-emerald-950/60 dark:text-emerald-400">
                        <TableIcon className="h-4 w-4" />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            Barangay × Commodity Count Matrix
                        </h3>
                        <p className="text-xs text-slate-500">
                            Cross-tabulated count of registered commodities per barangay ({barangays.length} barangays • {allCommodities.length} commodities)
                        </p>
                    </div>
                </div>

                <Button
                    type="button"
                    size="sm"
                    onClick={() => setIsPdfModalOpen(true)}
                    className="h-8 gap-1.5 bg-[#003725] text-xs font-semibold text-white hover:bg-[#004d34]"
                >
                    <Download className="h-3.5 w-3.5" />
                    Download Matrix PDF
                </Button>
            </div>

            {barangays.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-500 dark:border-slate-800">
                    No barangay-level commodity records available for the selected period.
                </div>
            ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full border-collapse text-xs">
                        <thead>
                            <tr className="bg-[#003725] text-white">
                                <th className="border-r border-white/15 px-3 py-2.5 text-left font-bold uppercase tracking-wider">
                                    Barangay
                                </th>
                                {allCommodities.map((c) => (
                                    <th
                                        key={c}
                                        className="border-r border-white/15 px-3 py-2.5 text-center font-bold uppercase tracking-wider"
                                    >
                                        {c}
                                    </th>
                                ))}
                                <th className="px-3 py-2.5 text-center font-bold uppercase tracking-wider bg-[#004d34]">
                                    Total
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                            {barangays.map((b, idx) => {
                                const rowTotal = allCommodities.reduce((sum, c) => sum + (lookup[b]?.[c] || 0), 0);
                                return (
                                    <tr
                                        key={b}
                                        className={idx % 2 === 1 ? 'bg-slate-50/70 dark:bg-slate-900/40' : 'bg-white dark:bg-card'}
                                    >
                                        <td className="border-r border-slate-200 px-3 py-2 font-bold text-[#003725] dark:border-slate-800 dark:text-emerald-400">
                                            {b}
                                        </td>
                                        {allCommodities.map((c) => {
                                            const val = lookup[b]?.[c] || 0;
                                            return (
                                                <td
                                                    key={c}
                                                    className={cn(
                                                        'border-r border-slate-200 px-3 py-2 text-center dark:border-slate-800',
                                                        val > 0 ? 'font-semibold text-slate-900 dark:text-white' : 'text-slate-300 dark:text-slate-600',
                                                    )}
                                                >
                                                    {val}
                                                </td>
                                            );
                                        })}
                                        <td className="px-3 py-2 text-center font-extrabold text-slate-900 dark:text-white">
                                            {rowTotal}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                        <tfoot>
                            <tr className="border-t-2 border-[#003725] bg-emerald-50/80 font-extrabold text-[#003725] dark:bg-emerald-950/40 dark:text-emerald-300">
                                <td className="border-r border-emerald-200 px-3 py-2.5 dark:border-emerald-900">
                                    GRAND TOTAL
                                </td>
                                {allCommodities.map((c) => (
                                    <td key={c} className="border-r border-emerald-200 px-3 py-2.5 text-center dark:border-emerald-900">
                                        {colTotals[c] || 0}
                                    </td>
                                ))}
                                <td className="px-3 py-2.5 text-center">{grandTotal}</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            )}

            {/* PDF Configurator Modal */}
            <Dialog open={isPdfModalOpen} onOpenChange={setIsPdfModalOpen}>
                <DialogPortal>
                    <DialogOverlay className="bg-black/55 backdrop-blur-[1px]" />
                    <DialogPrimitive.Content className="fixed left-[50%] top-[50%] z-50 flex h-[88vh] w-[96vw] max-w-6xl translate-x-[-50%] translate-y-[-50%] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between border-b bg-gradient-to-r from-[#003725] to-[#155e3b] px-5 py-3.5 text-white">
                            <div className="flex items-center gap-2.5">
                                <FileText className="h-5 w-5 text-[#b2da80]" />
                                <div>
                                    <DialogPrimitive.Title className="text-sm font-bold">
                                        Configure Barangay Commodity Matrix PDF
                                    </DialogPrimitive.Title>
                                    <DialogPrimitive.Description className="text-[11px] text-[#b2da80]">
                                        Customize heading, layout, commodity columns, and signatories with live PDF preview
                                    </DialogPrimitive.Description>
                                </div>
                            </div>
                            <DialogPrimitive.Close className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20">
                                <X className="h-4 w-4" />
                            </DialogPrimitive.Close>
                        </div>

                        <div className="grid flex-1 min-h-0 grid-cols-1 lg:grid-cols-[400px_1fr]">
                        <div className="overflow-y-auto border-b p-5 space-y-4 lg:border-b-0 lg:border-r">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                    <Label className="text-xs">Office / Agency Name</Label>
                                    <Input value={agency} onChange={(e) => setAgency(e.target.value)} className="mt-1 h-8 text-xs" />
                                </div>
                                <div>
                                    <Label className="text-xs">Page Layout</Label>
                                    <div className="mt-1 grid grid-cols-2 gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setOrientation('landscape')}
                                            className={cn(
                                                'rounded-lg border py-1.5 text-xs font-semibold',
                                                orientation === 'landscape' ? 'border-[#003725] bg-[#003725] text-white' : 'border-slate-200',
                                            )}
                                        >
                                            Landscape
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setOrientation('portrait')}
                                            className={cn(
                                                'rounded-lg border py-1.5 text-xs font-semibold',
                                                orientation === 'portrait' ? 'border-[#003725] bg-[#003725] text-white' : 'border-slate-200',
                                            )}
                                        >
                                            Portrait
                                        </button>
                                    </div>
                                </div>
                                <div className="sm:col-span-2">
                                    <Label className="text-xs">Report Title</Label>
                                    <Input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 h-8 text-xs" />
                                </div>
                                <div className="sm:col-span-2">
                                    <Label className="text-xs">Subtitle</Label>
                                    <Input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className="mt-1 h-8 text-xs" />
                                </div>
                            </div>

                            <div className="border-t pt-3 space-y-2">
                                <Label className="text-xs font-bold uppercase text-[#003725]">
                                    Commodity Columns ({selectedCommodities.length} selected)
                                </Label>
                                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                                    {allCommodities.map((c) => (
                                        <label
                                            key={c}
                                            className="flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs hover:bg-slate-50"
                                        >
                                            <Checkbox
                                                checked={selectedCommodities.includes(c)}
                                                onCheckedChange={() => toggleCommodity(c)}
                                                className="data-[state=checked]:border-[#003725] data-[state=checked]:bg-[#003725]"
                                            />
                                            <span className="truncate font-medium">{c}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            <div className="border-t pt-3 space-y-2">
                                <Label className="text-xs font-bold uppercase text-[#003725]">Signatories</Label>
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
                                        <Label className="text-[11px]">Approved By</Label>
                                        <Input value={approvedBy} onChange={(e) => setApprovedBy(e.target.value)} className="mt-0.5 h-8 text-xs" />
                                    </div>
                                    <div>
                                        <Label className="text-[11px]">Title / Role</Label>
                                        <Input value={approvedByTitle} onChange={(e) => setApprovedByTitle(e.target.value)} className="mt-0.5 h-8 text-xs" />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Right Pane: Live PDF Preview */}
                        <div className="flex min-h-[340px] flex-col bg-slate-800 lg:min-h-0">
                            <div className="flex items-center justify-between border-b border-slate-700 bg-slate-900 px-3.5 py-2 text-xs text-slate-200">
                                <div className="flex items-center gap-2">
                                    <Eye className="h-3.5 w-3.5 text-[#b2da80]" />
                                    <span className="font-semibold">Live PDF Preview</span>
                                    <span className="text-[11px] text-slate-400">
                                        ({orientation === 'landscape' ? 'Landscape' : 'Portrait'})
                                    </span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        onClick={handleOpenFullPreview}
                                        className="h-7 gap-1 px-2 text-[11px] text-slate-200 hover:bg-slate-800 hover:text-white"
                                    >
                                        <Maximize2 className="h-3 w-3" />
                                        Full Mode
                                    </Button>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => window.open(currentPreviewUrl, '_blank', 'noopener,noreferrer')}
                                        className="h-7 gap-1 px-2 text-[11px] text-slate-200 hover:bg-slate-800 hover:text-white"
                                    >
                                        <ExternalLink className="h-3 w-3" />
                                        New Tab
                                    </Button>
                                </div>
                            </div>
                            <div className="flex-1 bg-slate-800">
                                {debouncedPreviewUrl ? (
                                    <iframe
                                        src={debouncedPreviewUrl}
                                        title="Live Barangay Commodity Matrix PDF Preview"
                                        className="h-full w-full border-0"
                                    />
                                ) : (
                                    <div className="flex h-full items-center justify-center text-xs text-slate-400">
                                        Loading PDF preview…
                                    </div>
                                )}
                            </div>
                        </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-slate-50 px-5 py-3 dark:bg-slate-950/60">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleOpenFullPreview}
                                className="gap-1.5 border-[#003725]/30 text-[#003725] hover:bg-emerald-50 dark:text-emerald-400"
                            >
                                <Maximize2 className="h-3.5 w-3.5" />
                                Full PDF Preview
                            </Button>
                            <div className="flex items-center gap-2">
                                <Button variant="outline" size="sm" onClick={() => setIsPdfModalOpen(false)}>
                                    Cancel
                                </Button>
                                <Button
                                    size="sm"
                                    onClick={handleDownloadPdf}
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

            {/* Full-Screen PDF Preview Modal */}
            <Dialog open={isFullPreviewOpen} onOpenChange={setIsFullPreviewOpen}>
                <DialogPortal>
                    <DialogOverlay className="bg-black/75 backdrop-blur-xs" />
                    <DialogPrimitive.Content className="fixed inset-3 z-50 flex flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl">
                        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#003725] px-5 py-3 text-white">
                            <div className="flex items-center gap-2.5">
                                <Eye className="h-4 w-4 text-[#b2da80]" />
                                <div>
                                    <DialogPrimitive.Title className="text-sm font-bold leading-tight">
                                        Full PDF Preview — {title}
                                    </DialogPrimitive.Title>
                                    <p className="text-[11px] text-white/75">
                                        {orientation === 'landscape' ? 'Landscape' : 'Portrait'} · {selectedCommodities.length} commodity column(s)
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => window.open(buildPdfUrl(true), '_blank', 'noopener,noreferrer')}
                                    className="h-8 gap-1.5 bg-white/15 text-xs text-white hover:bg-white/25"
                                >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                    New Tab
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={handleDownloadPdf}
                                    className="h-8 gap-1.5 bg-[#82b03a] text-xs font-semibold text-white hover:bg-[#6f9a2f]"
                                >
                                    <Download className="h-3.5 w-3.5" />
                                    Download PDF
                                </Button>
                                <button
                                    type="button"
                                    onClick={() => setIsFullPreviewOpen(false)}
                                    className="ml-1 rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
                                    aria-label="Close full preview"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        <div className="flex-1 bg-slate-800">
                            {isFullPreviewOpen && (
                                <iframe
                                    src={buildPdfUrl(true)}
                                    title="Barangay Commodity Matrix PDF Preview"
                                    className="h-full w-full border-0"
                                />
                            )}
                        </div>
                    </DialogPrimitive.Content>
                </DialogPortal>
            </Dialog>
        </div>
    );
}
