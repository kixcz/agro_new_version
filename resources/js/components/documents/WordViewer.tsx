import { renderAsync } from 'docx-preview';
import { AlertCircle, Loader2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';

export default function WordViewer({ url }: { url: string }) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [zoom, setZoom] = useState(1);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError(null);

        async function loadDocument() {
            const response = await fetch(url, { credentials: 'same-origin' });
            if (!response.ok) {
                throw new Error(`HTTP ${response.status} — unable to load Word document.`);
            }
            const buffer = await response.arrayBuffer();
            if (cancelled || !containerRef.current) return;
            containerRef.current.innerHTML = '';
            await renderAsync(buffer, containerRef.current, undefined, {
                className: 'docx-preview-wrapper',
                inWrapper: true,
                ignoreWidth: false,
                ignoreHeight: false,
            });
        }

        loadDocument()
            .catch((err) => {
                if (!cancelled) setError(err?.message || 'Unable to render Word (.docx) document.');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [url]);

    return (
        <div className="flex h-full flex-col bg-muted/30">
            {/* Toolbar */}
            <div className="flex items-center justify-between border-b border-border/80 bg-card px-4 py-2 text-xs">
                <span className="font-medium text-muted-foreground">Word Document Preview (.docx)</span>
                <div className="flex items-center gap-1.5">
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-7 w-7"
                        aria-label="Zoom out"
                        onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.1).toFixed(2))))}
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
                        onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.1).toFixed(2))))}
                    >
                        <ZoomIn className="h-3.5 w-3.5" />
                    </Button>
                    <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => setZoom(1)}>
                        <RotateCcw className="h-3 w-3" />
                        Reset
                    </Button>
                </div>
            </div>

            {/* Document Body */}
            <div className="flex-1 overflow-auto p-4 sm:p-6">
                {loading && (
                    <div className="flex items-center justify-center gap-2 py-16 text-xs text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin text-primary" />
                        Rendering Word document...
                    </div>
                )}
                {error && (
                    <div className="mx-auto flex max-w-md flex-col items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center text-xs text-destructive">
                        <AlertCircle className="h-6 w-6" />
                        <p className="font-semibold">Unable to render Word preview</p>
                        <p className="text-muted-foreground">{error}</p>
                    </div>
                )}
                <div
                    ref={containerRef}
                    style={{ transform: `scale(${zoom})`, transformOrigin: 'top center' }}
                    className={`mx-auto max-w-5xl rounded-lg bg-white shadow-md ${loading || error ? 'hidden' : ''}`}
                />
            </div>
        </div>
    );
}
