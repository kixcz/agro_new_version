import { useEffect, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { Workbox } from 'workbox-window';
import {
    Wifi,
    WifiOff,
    RefreshCw,
    CheckCircle2,
    AlertTriangle,
    Download,
    Clock,
    Database,
    Trash2,
    ArrowUpCircle,
    HardDrive,
} from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { pwaSyncManager, type SyncStatusSnapshot } from '@/services/pwa-sync-manager';
import { clearUserOfflineData, type SyncHistoryItem, type SyncQueueItem } from '@/lib/offline-db';
import { type SharedData } from '@/types';
import { cn } from '@/lib/utils';

interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PwaHeaderControls() {
    const { auth } = usePage<SharedData>().props;
    const userId = auth?.user?.id ?? null;

    const [status, setStatus] = useState<SyncStatusSnapshot>({
        isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
        apiReachable: true,
        state: 'online',
        pendingCount: 0,
        conflictCount: 0,
        failedCount: 0,
        lastSyncedAt: null,
        isSyncing: false,
        lastError: null,
    });
    const [popoverOpen, setPopoverOpen] = useState(false);
    const [queue, setQueue] = useState<SyncQueueItem[]>([]);
    const [history, setHistory] = useState<SyncHistoryItem[]>([]);
    const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
    const [updateAvailable, setUpdateAvailable] = useState(false);
    const [wbInstance, setWbInstance] = useState<Workbox | null>(null);

    // Initialize Sync Manager for the authenticated user
    useEffect(() => {
        pwaSyncManager.init(userId);
        const unsub = pwaSyncManager.subscribe((snap) => {
            setStatus(snap);
        });
        return unsub;
    }, [userId]);

    // Load queue & history whenever popover opens
    useEffect(() => {
        if (popoverOpen) {
            pwaSyncManager.getQueueAndHistory().then(({ queue: q, history: h }) => {
                setQueue(q);
                setHistory(h);
            });
        }
    }, [popoverOpen, status.pendingCount, status.conflictCount, status.failedCount, status.lastSyncedAt]);

    // Listen for Chrome/Edge PWA install prompt
    useEffect(() => {
        const handler = (e: Event) => {
            e.preventDefault();
            setInstallPrompt(e as BeforeInstallPromptEvent);
        };
        const installedHandler = () => {
            setInstallPrompt(null);
        };
        window.addEventListener('beforeinstallprompt', handler);
        window.addEventListener('appinstalled', installedHandler);
        return () => {
            window.removeEventListener('beforeinstallprompt', handler);
            window.removeEventListener('appinstalled', installedHandler);
        };
    }, []);

    // Register root Service Worker (/sw.js) with safe update notification
    useEffect(() => {
        if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
        if (window.location.hostname === 'localhost' && import.meta.env.DEV) return;

        const wb = new Workbox('/sw.js', { scope: '/' });
        wb.addEventListener('waiting', () => {
            setUpdateAvailable(true);
        });
        wb.addEventListener('controlling', () => {
            window.location.reload();
        });
        wb.register().catch(() => {
            // Silently ignore if sw.js is not yet built in dev mode
        });
        setWbInstance(wb);
    }, []);

    const handleInstallClick = async () => {
        if (!installPrompt) return;
        await installPrompt.prompt();
        const choice = await installPrompt.userChoice;
        if (choice.outcome === 'accepted') {
            setInstallPrompt(null);
        }
    };

    const handleApplyUpdate = () => {
        if (!wbInstance) return;
        if (status.pendingCount > 0 || status.conflictCount > 0) {
            const proceed = confirm(
                `You have ${status.pendingCount + status.conflictCount} unsynchronized local item(s). Your offline data is safely stored in IndexedDB and will not be deleted. Reload now to apply the update?`,
            );
            if (!proceed) return;
        }
        wbInstance.messageSkipWaiting();
    };

    const handleClearLocalData = async () => {
        if (!userId) return;
        if (
            !confirm(
                'Clear locally cached offline records and pending queue for your account on this device? Recommended on shared computers.',
            )
        ) {
            return;
        }
        await clearUserOfflineData(userId);
        setQueue([]);
        setHistory([]);
        pwaSyncManager.setUser(userId);
    };

    const badgeConfig = {
        online: {
            label: 'Online',
            icon: Wifi,
            className: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300',
        },
        synced: {
            label: 'Synced',
            icon: CheckCircle2,
            className: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300',
        },
        offline: {
            label: 'Offline',
            icon: WifiOff,
            className: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300',
        },
        synchronizing: {
            label: 'Synchronizing',
            icon: RefreshCw,
            className: 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-300',
        },
        pending: {
            label: `Pending (${status.pendingCount})`,
            icon: Clock,
            className: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300',
        },
        failed: {
            label: status.conflictCount > 0 ? `Conflict (${status.conflictCount})` : 'Sync Failed',
            icon: AlertTriangle,
            className: 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300',
        },
    }[status.state];

    const StatusIcon = badgeConfig.icon;
    const conflicts = queue.filter((q) => q.status === 'conflict');

    return (
        <div className="flex items-center gap-1.5">
            {/* Safe App Update Prompt */}
            {updateAvailable && (
                <button
                    type="button"
                    onClick={handleApplyUpdate}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 text-[11px] font-bold text-amber-800 transition-colors hover:bg-amber-100"
                    title="A new version of Agroprofiler is ready"
                >
                    <ArrowUpCircle className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Update Ready</span>
                </button>
            )}

            {/* Optional Install Agroprofiler Button (only shown when browser install is available) */}
            {installPrompt && (
                <button
                    type="button"
                    onClick={handleInstallClick}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#003725] px-3 text-[11px] font-semibold text-white shadow-2xs transition-colors hover:bg-[#004d34]"
                    title="Install Agroprofiler as a standalone desktop/mobile app"
                >
                    <Download className="h-3.5 w-3.5 text-[#b2da80]" />
                    <span className="hidden md:inline">Install Agroprofiler</span>
                </button>
            )}

            {/* Compact Connectivity & Synchronization Indicator */}
            <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                <PopoverTrigger asChild>
                    <button
                        type="button"
                        className={cn(
                            'inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold transition-colors hover:opacity-90',
                            badgeConfig.className,
                        )}
                        aria-label="Connectivity and Synchronization Status"
                    >
                        <StatusIcon className={cn('h-3.5 w-3.5 shrink-0', status.isSyncing && 'animate-spin')} />
                        <span className="hidden sm:inline">{badgeConfig.label}</span>
                    </button>
                </PopoverTrigger>

                <PopoverContent align="end" className="w-80 p-0 overflow-hidden rounded-2xl shadow-xl">
                    {/* Popover Header */}
                    <div className="border-b border-border bg-muted/30 px-4 py-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-foreground">Offline &amp; Sync Status</span>
                            <span className={cn('rounded-full border px-2 py-0.5 text-[10px] font-bold', badgeConfig.className)}>
                                {badgeConfig.label}
                            </span>
                        </div>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                            Last synced:{' '}
                            {status.lastSyncedAt
                                ? new Date(status.lastSyncedAt).toLocaleString()
                                : 'Not yet synced'}
                        </p>
                        {status.lastError && (
                            <p className="mt-1 text-[11px] font-medium text-rose-600">{status.lastError}</p>
                        )}
                    </div>

                    {/* Quick Stats & Actions */}
                    <div className="p-3.5 space-y-3">
                        <div className="grid grid-cols-3 gap-2 text-center">
                            <div className="rounded-lg border bg-muted/20 p-2">
                                <div className="text-sm font-extrabold text-foreground">{status.pendingCount}</div>
                                <div className="text-[10px] text-muted-foreground">Pending</div>
                            </div>
                            <div className="rounded-lg border bg-muted/20 p-2">
                                <div className="text-sm font-extrabold text-amber-600">{status.conflictCount}</div>
                                <div className="text-[10px] text-muted-foreground">Conflicts</div>
                            </div>
                            <div className="rounded-lg border bg-muted/20 p-2">
                                <div className="text-sm font-extrabold text-rose-600">{status.failedCount}</div>
                                <div className="text-[10px] text-muted-foreground">Failed</div>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <Button
                                type="button"
                                size="sm"
                                disabled={!status.isOnline || status.isSyncing}
                                onClick={() => pwaSyncManager.syncNow(true)}
                                className="h-8 flex-1 gap-1.5 bg-[#003725] text-xs text-white hover:bg-[#004d34]"
                            >
                                <RefreshCw className={cn('h-3.5 w-3.5', status.isSyncing && 'animate-spin')} />
                                Sync Now
                            </Button>
                            <Link href="/offline" onClick={() => setPopoverOpen(false)} className="flex-1">
                                <Button type="button" variant="outline" size="sm" className="h-8 w-full gap-1.5 text-xs">
                                    <HardDrive className="h-3.5 w-3.5" />
                                    Offline Mode
                                </Button>
                            </Link>
                        </div>

                        {/* Conflict Resolution Cards */}
                        {conflicts.length > 0 && (
                            <div className="space-y-2 border-t pt-2.5">
                                <p className="text-[11px] font-bold text-rose-600">Action Required: Version Conflicts</p>
                                {conflicts.map((c) => (
                                    <div key={c.id} className="rounded-lg border border-rose-200 bg-rose-50/60 p-2.5 text-[11px] space-y-1.5">
                                        <p className="font-semibold text-rose-800">{c.error_message}</p>
                                        <div className="flex gap-1.5">
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                className="h-7 flex-1 text-[10px]"
                                                onClick={() => c.id && pwaSyncManager.resolveConflict(c.id, 'use_server')}
                                            >
                                                Use Server
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                className="h-7 flex-1 bg-rose-600 text-[10px] text-white hover:bg-rose-700"
                                                onClick={() => c.id && pwaSyncManager.resolveConflict(c.id, 'keep_local')}
                                            >
                                                Keep Mine
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Recent Sync History */}
                        {history.length > 0 && (
                            <div className="space-y-1.5 border-t pt-2.5">
                                <p className="text-[11px] font-bold text-muted-foreground">Recent Sync History</p>
                                <div className="max-h-32 space-y-1 overflow-y-auto">
                                    {history.slice(0, 6).map((h) => (
                                        <div key={h.id} className="flex items-start justify-between gap-2 rounded-md bg-muted/30 px-2 py-1 text-[10px]">
                                            <span className="truncate text-foreground">{h.message}</span>
                                            <span className="shrink-0 capitalize font-semibold text-emerald-700">{h.status}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Footer: Clear Local Data (Shared PC protection) */}
                    <div className="flex items-center justify-between border-t border-border bg-muted/20 px-3.5 py-2">
                        <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                            <Database className="h-3 w-3" />
                            IndexedDB Local Store
                        </span>
                        <button
                            type="button"
                            onClick={handleClearLocalData}
                            className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-600 hover:underline"
                        >
                            <Trash2 className="h-3 w-3" />
                            Clear Local Data
                        </button>
                    </div>
                </PopoverContent>
            </Popover>
        </div>
    );
}
