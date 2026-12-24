import { Button } from '@/components/ui/button';
import { Dialog, DialogOverlay, DialogPortal } from '@/components/ui/dialog';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { AlertCircle, CheckCircle2, Download, FileText, Loader2, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

export type DownloadStatus = 'idle' | 'preparing' | 'generating' | 'downloading' | 'complete' | 'error';

export interface ReportDownloadState {
    open: boolean;
    status: DownloadStatus;
    progress: number;
    reportTitle: string;
    filename: string;
    message: string;
    error: string | null;
}

interface StartDownloadOptions {
    url: string;
    reportTitle: string;
    fallbackFilename: string;
    onComplete?: () => void;
}

function extractFilename(contentDisposition: string | null, fallback: string): string {
    if (!contentDisposition) return fallback;
    const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;\n]+)/i);
    if (utf8Match?.[1]) {
        try {
            return decodeURIComponent(utf8Match[1].replace(/["']/g, ''));
        } catch {
            // fallback below
        }
    }
    const simpleMatch = contentDisposition.match(/filename="?([^";\n]+)"?/i);
    return simpleMatch?.[1] || fallback;
}

export function useReportDownload() {
    const [state, setState] = useState<ReportDownloadState>({
        open: false,
        status: 'idle',
        progress: 0,
        reportTitle: '',
        filename: '',
        message: '',
        error: null,
    });

    const abortRef = useRef<AbortController | null>(null);
    const timerRef = useRef<number | null>(null);
    const autoCloseRef = useRef<number | null>(null);

    const clearTimers = () => {
        if (timerRef.current !== null) {
            window.clearInterval(timerRef.current);
            timerRef.current = null;
        }
        if (autoCloseRef.current !== null) {
            window.clearTimeout(autoCloseRef.current);
            autoCloseRef.current = null;
        }
    };

    useEffect(() => {
        return () => {
            clearTimers();
            abortRef.current?.abort();
        };
    }, []);

    const closeModal = useCallback(() => {
        clearTimers();
        abortRef.current?.abort();
        abortRef.current = null;
        setState((prev) => ({ ...prev, open: false }));
    }, []);

    const startDownload = useCallback(async ({ url, reportTitle, fallbackFilename, onComplete }: StartDownloadOptions) => {
        clearTimers();
        abortRef.current?.abort();

        const controller = new AbortController();
        abortRef.current = controller;

        setState({
            open: true,
            status: 'preparing',
            progress: 12,
            reportTitle,
            filename: fallbackFilename,
            message: 'Preparing report configuration and records...',
            error: null,
        });

        // Smooth staged progress while server generates the PDF
        let currentProgress = 12;
        timerRef.current = window.setInterval(() => {
            currentProgress = Math.min(currentProgress + (currentProgress < 50 ? 9 : 4), 78);
            setState((prev) => {
                if (prev.status === 'complete' || prev.status === 'error') return prev;
                return {
                    ...prev,
                    status: currentProgress >= 30 ? 'generating' : 'preparing',
                    progress: Math.max(prev.progress, currentProgress),
                    message:
                        currentProgress >= 30
                            ? 'Generating formal PDF document on server...'
                            : 'Preparing report configuration and records...',
                };
            });
        }, 280);

        try {
            const response = await fetch(url, {
                method: 'GET',
                credentials: 'same-origin',
                headers: {
                    Accept: 'application/pdf, application/octet-stream, */*',
                },
                signal: controller.signal,
            });

            if (!response.ok) {
                throw new Error(`Failed to generate report (HTTP ${response.status}).`);
            }

            const resolvedFilename = extractFilename(
                response.headers.get('content-disposition'),
                fallbackFilename,
            );

            clearTimers();
            setState((prev) => ({
                ...prev,
                status: 'downloading',
                progress: Math.max(prev.progress, 82),
                filename: resolvedFilename,
                message: 'Receiving PDF file...',
            }));

            let blob: Blob;
            const contentLength = Number(response.headers.get('content-length') || 0);
            if (response.body && contentLength > 0) {
                const reader = response.body.getReader();
                const chunks: Uint8Array[] = [];
                let received = 0;

                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    if (value) {
                        chunks.push(value);
                        received += value.length;
                        const pct = Math.min(98, 82 + Math.round((received / contentLength) * 16));
                        setState((prev) => ({ ...prev, progress: Math.max(prev.progress, pct) }));
                    }
                }
                blob = new Blob(chunks as BlobPart[], { type: response.headers.get('content-type') || 'application/pdf' });
            } else {
                blob = await response.blob();
            }

            // Trigger browser download
            const objectUrl = URL.createObjectURL(blob);
            const anchor = document.createElement('a');
            anchor.href = objectUrl;
            anchor.download = resolvedFilename;
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
            window.setTimeout(() => URL.revokeObjectURL(objectUrl), 5000);

            setState({
                open: true,
                status: 'complete',
                progress: 100,
                reportTitle,
                filename: resolvedFilename,
                message: 'Report downloaded successfully.',
                error: null,
            });

            if (onComplete) {
                window.setTimeout(onComplete, 500);
            }

            autoCloseRef.current = window.setTimeout(() => {
                setState((prev) => (prev.status === 'complete' ? { ...prev, open: false } : prev));
            }, 1800);
        } catch (err: unknown) {
            clearTimers();
            if (err instanceof DOMException && err.name === 'AbortError') {
                return;
            }
            const message = err instanceof Error ? err.message : 'An unexpected error occurred while downloading the report.';
            setState((prev) => ({
                ...prev,
                open: true,
                status: 'error',
                message: 'Download failed.',
                error: message,
            }));
        }
    }, []);

    return {
        downloadState: state,
        isDownloading: state.open && !['complete', 'error', 'idle'].includes(state.status),
        startDownload,
        closeDownloadModal: closeModal,
    };
}

interface ReportDownloadProgressModalProps {
    state: ReportDownloadState;
    onClose: () => void;
}

export function ReportDownloadProgressModal({ state, onClose }: ReportDownloadProgressModalProps) {
    const isWorking = state.status === 'preparing' || state.status === 'generating' || state.status === 'downloading';

    const steps = [
        { label: 'Prepare', active: state.progress >= 10, done: state.progress >= 30 },
        { label: 'Generate PDF', active: state.progress >= 30, done: state.progress >= 82 },
        { label: 'Save File', active: state.progress >= 82, done: state.status === 'complete' },
    ];

    return (
        <Dialog open={state.open} onOpenChange={(next) => !next && onClose()}>
            <DialogPortal>
                <DialogOverlay className="z-[60] bg-black/50 backdrop-blur-[2px]" />
                <DialogPrimitive.Content className="fixed top-[50%] left-[50%] z-[70] w-[92vw] max-w-md translate-x-[-50%] translate-y-[-50%] overflow-hidden rounded-2xl border border-border bg-background p-6 shadow-2xl">
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div
                                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                                    state.status === 'complete'
                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                        : state.status === 'error'
                                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                                          : 'bg-primary/10 text-primary'
                                }`}
                            >
                                {state.status === 'complete' ? (
                                    <CheckCircle2 className="h-5 w-5" />
                                ) : state.status === 'error' ? (
                                    <AlertCircle className="h-5 w-5" />
                                ) : (
                                    <Loader2 className="h-5 w-5 animate-spin" />
                                )}
                            </div>
                            <div className="min-w-0">
                                <DialogPrimitive.Title className="text-sm font-bold text-foreground">
                                    {state.status === 'complete'
                                        ? 'Download Complete'
                                        : state.status === 'error'
                                          ? 'Download Failed'
                                          : 'Downloading Formal Report'}
                                </DialogPrimitive.Title>
                                <DialogPrimitive.Description className="truncate text-xs text-muted-foreground">
                                    {state.reportTitle || 'Formal PDF Document'}
                                </DialogPrimitive.Description>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-lg p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            aria-label="Close download progress"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-5 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-foreground">{state.message}</span>
                            <span className="font-bold tabular-nums text-primary">{state.progress}%</span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                            <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                    state.status === 'complete'
                                        ? 'bg-emerald-600'
                                        : state.status === 'error'
                                          ? 'bg-rose-600'
                                          : 'bg-primary'
                                }`}
                                style={{ width: `${state.progress}%` }}
                            />
                        </div>
                    </div>

                    {/* Stage Indicators */}
                    <div className="mt-4 grid grid-cols-3 gap-2">
                        {steps.map((step) => (
                            <div
                                key={step.label}
                                className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                                    step.done
                                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300'
                                        : step.active
                                          ? 'border-primary/40 bg-primary/10 text-primary'
                                          : 'border-border bg-muted/40 text-muted-foreground'
                                }`}
                            >
                                {step.done ? (
                                    <CheckCircle2 className="h-3 w-3 shrink-0" />
                                ) : (
                                    <FileText className="h-3 w-3 shrink-0" />
                                )}
                                <span className="truncate">{step.label}</span>
                            </div>
                        ))}
                    </div>

                    {/* Filename or Error Box */}
                    {state.error ? (
                        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
                            {state.error}
                        </div>
                    ) : (
                        <div className="mt-4 flex items-center gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                            <Download className="h-3.5 w-3.5 shrink-0 text-primary" />
                            <span className="truncate font-mono text-[11px]">{state.filename}</span>
                        </div>
                    )}

                    {/* Action Footer */}
                    <div className="mt-5 flex justify-end gap-2">
                        {isWorking ? (
                            <Button type="button" variant="outline" size="sm" onClick={onClose}>
                                Cancel
                            </Button>
                        ) : (
                            <Button type="button" size="sm" onClick={onClose}>
                                {state.status === 'complete' ? 'Done' : 'Close'}
                            </Button>
                        )}
                    </div>
                </DialogPrimitive.Content>
            </DialogPortal>
        </Dialog>
    );
}
