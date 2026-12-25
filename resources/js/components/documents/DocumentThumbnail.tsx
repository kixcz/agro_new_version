import { renderAsync } from 'docx-preview';
import { File, FileSpreadsheet, FileText } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Document, Page } from 'react-pdf';
import * as XLSX from 'xlsx';

interface DocumentThumbnailProps {
    previewUrl: string;
    mimeType?: string | null;
    filename?: string | null;
    title: string;
}

function getThumbKind(mimeType?: string | null, filename?: string | null) {
    const mime = (mimeType || '').toLowerCase();
    const ext = (filename || '').split('.').pop()?.toLowerCase() || '';

    if (mime.startsWith('image/') || ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext)) return 'image';
    if (mime === 'application/pdf' || ext === 'pdf') return 'pdf';
    if (mime.includes('wordprocessingml') || ext === 'docx') return 'docx';
    if (
        mime.includes('spreadsheet') ||
        mime === 'application/vnd.ms-excel' ||
        mime === 'text/csv' ||
        ['xlsx', 'xls', 'csv', 'xlsm'].includes(ext)
    ) {
        return 'excel';
    }
    return 'other';
}

function DocxThumb({ url }: { url: string }) {
    const ref = useRef<HTMLDivElement>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let cancelled = false;
        fetch(url, { credentials: 'same-origin' })
            .then((r) => {
                if (!r.ok) throw new Error('Failed');
                return r.arrayBuffer();
            })
            .then(async (buf) => {
                if (cancelled || !ref.current) return;
                ref.current.innerHTML = '';
                await renderAsync(buf, ref.current, undefined, {
                    inWrapper: false,
                    ignoreWidth: false,
                    ignoreHeight: false,
                });
            })
            .catch(() => {
                if (!cancelled) setFailed(true);
            });
        return () => {
            cancelled = true;
        };
    }, [url]);

    if (failed) {
        return (
            <div className="flex flex-col items-center gap-1.5 text-blue-600 dark:text-blue-400">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 ring-1 ring-blue-500/20">
                    <FileText className="h-6 w-6" />
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-wider">Word Document</span>
            </div>
        );
    }

    return (
        <div className="pointer-events-none relative h-full w-full overflow-hidden bg-white">
            <div
                ref={ref}
                style={{
                    transform: 'scale(0.36)',
                    transformOrigin: 'top left',
                    width: '278%',
                }}
                className="bg-white p-2 text-black"
            />
            <span className="absolute bottom-2 right-2 rounded bg-blue-600/90 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white shadow-xs">
                DOCX
            </span>
        </div>
    );
}

function ExcelThumb({ url }: { url: string }) {
    const [rows, setRows] = useState<unknown[][] | null>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let cancelled = false;
        fetch(url, { credentials: 'same-origin' })
            .then((r) => {
                if (!r.ok) throw new Error('Failed');
                return r.arrayBuffer();
            })
            .then((buf) => {
                if (cancelled) return;
                const wb = XLSX.read(buf, { type: 'array' });
                const first = wb.Sheets[wb.SheetNames[0]];
                const parsed = XLSX.utils.sheet_to_json(first, { header: 1, defval: '' }) as unknown[][];
                setRows(parsed.slice(0, 7).map((r) => r.slice(0, 5)));
            })
            .catch(() => {
                if (!cancelled) setFailed(true);
            });
        return () => {
            cancelled = true;
        };
    }, [url]);

    if (failed || !rows) {
        return (
            <div className="flex flex-col items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 ring-1 ring-emerald-500/20">
                    <FileSpreadsheet className="h-6 w-6" />
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-wider">Spreadsheet</span>
            </div>
        );
    }

    return (
        <div className="pointer-events-none relative h-full w-full overflow-hidden bg-white p-2 text-[9px] text-slate-800">
            <table className="w-full border-collapse">
                <tbody>
                    {rows.map((row, ri) => (
                        <tr key={ri} className={ri === 0 ? 'bg-emerald-50 font-semibold' : ''}>
                            {row.map((cell, ci) => (
                                <td key={ci} className="max-w-[70px] truncate border border-slate-200 px-1 py-0.5">
                                    {String(cell ?? '')}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
            <span className="absolute bottom-2 right-2 rounded bg-emerald-600/90 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white shadow-xs">
                XLSX
            </span>
        </div>
    );
}

function PdfThumb({ url }: { url: string }) {
    const [failed, setFailed] = useState(false);

    if (failed) {
        return (
            <div className="flex flex-col items-center gap-1.5 text-rose-600 dark:text-rose-400">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/10 ring-1 ring-rose-500/20">
                    <FileText className="h-6 w-6" />
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-wider">PDF Document</span>
            </div>
        );
    }

    return (
        <div className="pointer-events-none relative flex h-full w-full items-start justify-center overflow-hidden bg-white">
            <Document
                file={url}
                onLoadError={() => setFailed(true)}
                loading={
                    <div className="flex h-full items-center justify-center text-[11px] text-muted-foreground">
                        Loading PDF...
                    </div>
                }
            >
                <Page pageNumber={1} width={320} renderTextLayer={false} renderAnnotationLayer={false} />
            </Document>
            <span className="absolute bottom-2 right-2 rounded bg-rose-600/90 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white shadow-xs">
                PDF
            </span>
        </div>
    );
}

export default function DocumentThumbnail({ previewUrl, mimeType, filename, title }: DocumentThumbnailProps) {
    const kind = getThumbKind(mimeType, filename);

    if (kind === 'image') {
        return (
            <img
                src={previewUrl}
                alt={title}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
        );
    }

    if (kind === 'pdf') return <PdfThumb url={previewUrl} />;
    if (kind === 'docx') return <DocxThumb url={previewUrl} />;
    if (kind === 'excel') return <ExcelThumb url={previewUrl} />;

    return (
        <div className="flex flex-col items-center gap-1.5 text-sky-600 dark:text-sky-400">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-500/10 ring-1 ring-sky-500/20">
                <File className="h-6 w-6" aria-hidden="true" />
            </div>
            <span className="text-[11px] font-semibold uppercase tracking-wider">Soft Copy</span>
        </div>
    );
}
