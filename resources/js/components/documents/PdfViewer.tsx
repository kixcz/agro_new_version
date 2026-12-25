import { AlertCircle, ChevronLeft, ChevronRight, Loader2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

import { Button } from '@/components/ui/button';

pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();

export default function PdfViewer({ url }: { url: string }) {
    const [numPages, setNumPages] = useState(0);
    const [page, setPage] = useState(1);
    const [scale, setScale] = useState(1.1);
    const [error, setError] = useState<string | null>(null);

    return (
        <div className="flex h-full flex-col bg-muted/30">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-card px-4 py-2 text-xs">
                <div className="flex items-center gap-1.5">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 gap-1 px-2 text-xs"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        Prev
                    </Button>
                    <span className="min-w-20 text-center font-medium tabular-nums text-foreground">
                        Page {page} of {numPages || '—'}
                    </span>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 gap-1 px-2 text-xs"
                        disabled={numPages === 0 || page >= numPages}
                        onClick={() => setPage((p) => Math.min(numPages, p + 1))}
                    >
                        Next
                        <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                </div>

                <div className="flex items-center gap-1.5">
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-7 w-7"
                        aria-label="Zoom out"
                        onClick={() => setScale((s) => Math.max(0.5, Number((s - 0.15).toFixed(2))))}
                    >
                        <ZoomOut className="h-3.5 w-3.5" />
                    </Button>
                    <span className="min-w-12 text-center font-semibold tabular-nums text-foreground">
                        {Math.round(scale * 100)}%
                    </span>
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-7 w-7"
                        aria-label="Zoom in"
                        onClick={() => setScale((s) => Math.min(2.2, Number((s + 0.15).toFixed(2))))}
                    >
                        <ZoomIn className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 gap-1 px-2 text-xs"
                        onClick={() => setScale(1.1)}
                    >
                        <RotateCcw className="h-3 w-3" />
                        Reset
                    </Button>
                </div>
            </div>

            {/* Canvas */}
            <div className="flex-1 overflow-auto p-4 sm:p-6">
                {error ? (
                    <div className="mx-auto flex max-w-md flex-col items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center text-xs text-destructive">
                        <AlertCircle className="h-6 w-6" />
                        <p className="font-semibold">Unable to render PDF preview</p>
                        <p className="text-muted-foreground">{error}</p>
                    </div>
                ) : (
                    <div className="flex justify-center">
                        <Document
                            file={url}
                            onLoadSuccess={({ numPages: total }) => {
                                setError(null);
                                setNumPages(total);
                                setPage(1);
                            }}
                            onLoadError={(err) => setError(err?.message || 'Failed to load PDF file.')}
                            loading={
                                <div className="flex items-center gap-2 py-16 text-xs text-muted-foreground">
                                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                                    Loading PDF document...
                                </div>
                            }
                        >
                            <div className="overflow-hidden rounded-lg border border-border/70 bg-white shadow-md">
                                <Page
                                    pageNumber={page}
                                    scale={scale}
                                    renderTextLayer
                                    renderAnnotationLayer
                                />
                            </div>
                        </Document>
                    </div>
                )}
            </div>
        </div>
    );
}
