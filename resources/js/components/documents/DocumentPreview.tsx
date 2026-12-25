import { Download, FileWarning, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { useState } from 'react';

import ExcelViewer from '@/components/documents/ExcelViewer';
import PdfViewer from '@/components/documents/PdfViewer';
import WordViewer from '@/components/documents/WordViewer';
import { Button } from '@/components/ui/button';

export interface PreviewableDocument {
    id: number;
    name: string;
    mime_type?: string | null;
    original_filename?: string | null;
    preview_url: string;
    download_url: string;
}

function resolveKind(doc: PreviewableDocument): 'pdf' | 'excel' | 'docx' | 'doc-legacy' | 'image' | 'unsupported' {
    const mime = (doc.mime_type || '').toLowerCase();
    const ext = (doc.original_filename || doc.name || '').split('.').pop()?.toLowerCase() || '';

    if (mime === 'application/pdf' || ext === 'pdf') return 'pdf';
    if (
        mime.includes('spreadsheet') ||
        mime === 'application/vnd.ms-excel' ||
        mime === 'text/csv' ||
        ['xlsx', 'xls', 'csv', 'xlsm'].includes(ext)
    ) {
        return 'excel';
    }
    if (mime.includes('wordprocessingml') || ext === 'docx') return 'docx';
    if (mime === 'application/msword' || ext === 'doc') return 'doc-legacy';
    if (mime.startsWith('image/') || ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext)) return 'image';

    return 'unsupported';
}

function ImageViewer({ url, name }: { url: string; name: string }) {
    const [zoom, setZoom] = useState(1);

    return (
        <div className="flex h-full flex-col bg-muted/30">
            <div className="flex items-center justify-between border-b border-border/80 bg-card px-4 py-2 text-xs">
                <span className="font-medium text-muted-foreground">Image Preview</span>
                <div className="flex items-center gap-1.5">
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-7 w-7"
                        aria-label="Zoom out"
                        onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.2).toFixed(2))))}
                    >
                        <ZoomOut className="h-3.5 w-3.5" />
                    </Button>
                    <span className="min-w-12 text-center font-semibold tabular-nums">{Math.round(zoom * 100)}%</span>
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-7 w-7"
                        aria-label="Zoom in"
                        onClick={() => setZoom((z) => Math.min(3, Number((z + 0.2).toFixed(2))))}
                    >
                        <ZoomIn className="h-3.5 w-3.5" />
                    </Button>
                    <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => setZoom(1)}>
                        <RotateCcw className="h-3 w-3" />
                        Reset
                    </Button>
                </div>
            </div>
            <div className="flex flex-1 items-center justify-center overflow-auto p-6">
                <img
                    src={url}
                    alt={name}
                    style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
                    className="max-h-full max-w-full rounded-lg object-contain shadow-md transition-transform"
                />
            </div>
        </div>
    );
}

export default function DocumentPreview({ document }: { document: PreviewableDocument }) {
    const kind = resolveKind(document);

    if (kind === 'pdf') {
        return <PdfViewer url={document.preview_url} />;
    }
    if (kind === 'excel') {
        return <ExcelViewer url={document.preview_url} />;
    }
    if (kind === 'docx') {
        return <WordViewer url={document.preview_url} />;
    }
    if (kind === 'image') {
        return <ImageViewer url={document.preview_url} name={document.name} />;
    }

    return (
        <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600">
                <FileWarning className="h-6 w-6" />
            </div>
            <div className="max-w-sm space-y-1">
                <p className="text-sm font-semibold text-foreground">
                    {kind === 'doc-legacy'
                        ? 'Legacy Word (.doc) preview requires conversion'
                        : 'Inline preview is not available for this file type'}
                </p>
                <p className="text-xs text-muted-foreground">
                    You can download the original file to open it locally.
                </p>
            </div>
            <Button size="sm" asChild className="mt-1 gap-1.5">
                <a href={document.download_url}>
                    <Download className="h-3.5 w-3.5" />
                    Download Original File
                </a>
            </Button>
        </div>
    );
}
