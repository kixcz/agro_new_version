import {
    offlineDb,
    generateTransactionId,
    type SyncQueueItem,
    type SyncHistoryItem,
} from '@/lib/offline-db';

export type ConnectivityState =
    | 'online'
    | 'offline'
    | 'synchronizing'
    | 'synced'
    | 'pending'
    | 'failed';

export interface SyncStatusSnapshot {
    isOnline: boolean;
    apiReachable: boolean;
    state: ConnectivityState;
    pendingCount: number;
    conflictCount: number;
    failedCount: number;
    lastSyncedAt: string | null;
    isSyncing: boolean;
    lastError: string | null;
}

type StatusListener = (snapshot: SyncStatusSnapshot) => void;

const MAX_RETRIES = 5;
const BATCH_SIZE = 20;

class PwaSyncManager {
    private userId: number | null = null;
    private isSyncing = false;
    private apiReachable = typeof navigator !== 'undefined' ? navigator.onLine : true;
    private lastError: string | null = null;
    private listeners = new Set<StatusListener>();
    private initialized = false;

    public init(userId: number | null) {
        this.userId = userId;
        if (this.initialized || typeof window === 'undefined') {
            this.notify();
            return;
        }
        this.initialized = true;

        window.addEventListener('online', () => {
            this.verifyConnectivityAndSync();
        });
        window.addEventListener('offline', () => {
            this.apiReachable = false;
            this.notify();
        });

        // Initial connectivity verification & bootstrap when app opens
        this.verifyConnectivityAndSync();
    }

    public setUser(userId: number | null) {
        this.userId = userId;
        this.notify();
    }

    public subscribe(listener: StatusListener): () => void {
        this.listeners.add(listener);
        this.notify();
        return () => {
            this.listeners.delete(listener);
        };
    }

    /**
     * Verify actual Laravel API availability (not just navigator.onLine).
     */
    public async checkApiHealth(): Promise<boolean> {
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
            this.apiReachable = false;
            return false;
        }
        try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 4000);
            const res = await fetch('/pwa/health', {
                method: 'GET',
                cache: 'no-store',
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            });
            clearTimeout(timeout);
            this.apiReachable = res.ok;
            return res.ok;
        } catch {
            this.apiReachable = false;
            return false;
        }
    }

    /**
     * Pull role-authorized offline dataset into Dexie IndexedDB.
     */
    public async bootstrapOfflineData(): Promise<boolean> {
        if (!this.userId) return false;
        const reachable = await this.checkApiHealth();
        if (!reachable) return false;

        try {
            const res = await fetch('/pwa/bootstrap', {
                method: 'GET',
                headers: {
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });
            if (!res.ok) return false;

            const data = await res.json();
            const uid = this.userId;

            await offlineDb.transaction(
                'rw',
                [offlineDb.farmers, offlineDb.farms, offlineDb.tasks, offlineDb.reference_data, offlineDb.meta],
                async () => {
                    if (Array.isArray(data.farmers)) {
                        await offlineDb.farmers.where('user_scope_id').equals(uid).delete();
                        await offlineDb.farmers.bulkPut(
                            data.farmers.map((f: any) => ({ ...f, user_scope_id: uid })),
                        );
                    }
                    if (Array.isArray(data.farms)) {
                        await offlineDb.farms.where('user_scope_id').equals(uid).delete();
                        await offlineDb.farms.bulkPut(
                            data.farms.map((f: any) => ({ ...f, user_scope_id: uid })),
                        );
                    }
                    if (Array.isArray(data.tasks)) {
                        await offlineDb.tasks.where('user_scope_id').equals(uid).delete();
                        await offlineDb.tasks.bulkPut(
                            data.tasks.map((t: any) => ({ ...t, user_scope_id: uid })),
                        );
                    }
                    if (data.reference_data && typeof data.reference_data === 'object') {
                        const now = new Date().toISOString();
                        for (const [key, items] of Object.entries(data.reference_data)) {
                            await offlineDb.reference_data.put({
                                key,
                                user_scope_id: uid,
                                items: Array.isArray(items) ? items : [],
                                updated_at: now,
                            });
                        }
                    }
                    await offlineDb.meta.put({
                        key: `last_synced_at_${uid}`,
                        value: new Date().toISOString(),
                    });
                },
            );

            this.lastError = null;
            await this.notify();
            return true;
        } catch (err) {
            console.error('PWA bootstrap failed:', err);
            return false;
        }
    }

    /**
     * Queue an offline transaction with unique UUID, local timestamp, and base_version.
     */
    public async queueTransaction(params: {
        entity_type: 'farmer' | 'farm' | 'task';
        entity_id: number | null;
        action: 'create' | 'update' | 'delete';
        payload: Record<string, any>;
        base_version: string | null;
    }): Promise<SyncQueueItem> {
        if (!this.userId) {
            throw new Error('Cannot queue offline transaction without an authenticated user.');
        }

        const now = new Date().toISOString();
        const item: SyncQueueItem = {
            transaction_id: generateTransactionId(),
            user_id: this.userId,
            entity_type: params.entity_type,
            entity_id: params.entity_id,
            action: params.action,
            payload: params.payload,
            base_version: params.base_version,
            status: 'pending',
            retry_count: 0,
            next_retry_at: null,
            created_at: now,
            updated_at: now,
        };

        const id = await offlineDb.sync_queue.add(item);
        item.id = id;

        // Optimistically update local IndexedDB table so UI reflects changes immediately offline
        if (params.entity_type === 'farm' && params.action === 'update' && params.entity_id) {
            const existing = await offlineDb.farms.get([params.entity_id, this.userId]);
            if (existing) {
                await offlineDb.farms.put({
                    ...existing,
                    ...params.payload,
                });
            }
        } else if (params.entity_type === 'farmer' && params.action === 'update' && params.entity_id) {
            const existing = await offlineDb.farmers.get([params.entity_id, this.userId]);
            if (existing) {
                await offlineDb.farmers.put({
                    ...existing,
                    ...params.payload,
                });
            }
        }

        await this.notify();

        // Attempt immediate sync if online
        if (await this.checkApiHealth()) {
            this.syncNow();
        }

        return item;
    }

    /**
     * Synchronize pending queue in batches with exponential backoff, idempotency,
     * and explicit conflict detection.
     */
    public async syncNow(forceRetryFailed = false): Promise<void> {
        if (this.isSyncing || !this.userId) return;

        const reachable = await this.checkApiHealth();
        if (!reachable) {
            await this.notify();
            return;
        }

        this.isSyncing = true;
        this.lastError = null;
        await this.notify();

        try {
            const nowMs = Date.now();
            const uid = this.userId;
            const candidates = await offlineDb.sync_queue
                .where('user_id')
                .equals(uid)
                .filter((item) => {
                    if (item.status === 'pending') return true;
                    if (item.status === 'failed') {
                        if (forceRetryFailed) return true;
                        return item.retry_count < MAX_RETRIES && (!item.next_retry_at || item.next_retry_at <= nowMs);
                    }
                    return false;
                })
                .limit(BATCH_SIZE)
                .toArray();

            if (candidates.length > 0) {
                const csrfToken =
                    document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content || '';

                const res = await fetch('/pwa/sync', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': csrfToken,
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                    body: JSON.stringify({
                        transactions: candidates.map((c) => ({
                            transaction_id: c.transaction_id,
                            entity_type: c.entity_type,
                            entity_id: c.entity_id,
                            action: c.action,
                            payload: c.payload,
                            base_version: c.base_version,
                            force_overwrite: !!c.force_overwrite,
                            created_at: c.created_at,
                        })),
                    }),
                });

                if (res.status === 401 || res.status === 419) {
                    this.lastError = 'Session expired. Please sign in again to synchronize.';
                    return;
                }

                if (!res.ok) {
                    throw new Error(`Sync endpoint returned HTTP ${res.status}`);
                }

                const json = await res.json();
                const results: Array<{
                    transaction_id: string;
                    status: 'synced' | 'conflict' | 'failed';
                    message: string;
                    server_snapshot?: Record<string, any> | null;
                }> = json.results || [];

                for (const result of results) {
                    const localItem = candidates.find((c) => c.transaction_id === result.transaction_id);
                    if (!localItem || !localItem.id) continue;

                    const syncedAt = new Date().toISOString();

                    if (result.status === 'synced') {
                        await offlineDb.sync_queue.delete(localItem.id);
                        await offlineDb.sync_history.add({
                            user_id: uid,
                            transaction_id: localItem.transaction_id,
                            entity_type: localItem.entity_type,
                            action: localItem.action,
                            status: 'synced',
                            message: result.message || 'Synchronized successfully.',
                            synced_at: syncedAt,
                        });
                    } else if (result.status === 'conflict') {
                        await offlineDb.sync_queue.update(localItem.id, {
                            status: 'conflict',
                            server_snapshot: result.server_snapshot || null,
                            error_message: result.message || 'Server record is newer than local version.',
                            updated_at: syncedAt,
                        });
                        await offlineDb.sync_history.add({
                            user_id: uid,
                            transaction_id: localItem.transaction_id,
                            entity_type: localItem.entity_type,
                            action: localItem.action,
                            status: 'conflict',
                            message: result.message || 'Version conflict detected.',
                            synced_at: syncedAt,
                        });
                    } else {
                        const nextRetry = localItem.retry_count + 1;
                        const backoffMs = Math.min(60000, Math.pow(2, nextRetry) * 1000);
                        await offlineDb.sync_queue.update(localItem.id, {
                            status: 'failed',
                            retry_count: nextRetry,
                            next_retry_at: Date.now() + backoffMs,
                            error_message: result.message || 'Sync failed.',
                            updated_at: syncedAt,
                        });
                        this.lastError = result.message || 'Some transactions failed to synchronize.';
                    }
                }
            }

            // Refresh local offline snapshot after pushing changes
            await this.bootstrapOfflineData();
        } catch (err: any) {
            this.lastError = err?.message || 'Synchronization failed.';
        } finally {
            this.isSyncing = false;
            await this.notify();
        }
    }

    /**
     * Explicit conflict resolution: keep local changes (force overwrite) or adopt server version.
     */
    public async resolveConflict(
        queueId: number,
        resolution: 'keep_local' | 'use_server',
    ): Promise<void> {
        const item = await offlineDb.sync_queue.get(queueId);
        if (!item || !this.userId) return;

        if (resolution === 'use_server') {
            await offlineDb.sync_queue.delete(queueId);
            await offlineDb.sync_history.add({
                user_id: this.userId,
                transaction_id: item.transaction_id,
                entity_type: item.entity_type,
                action: item.action,
                status: 'resolved',
                message: 'Conflict resolved: kept server version.',
                synced_at: new Date().toISOString(),
            });
            await this.bootstrapOfflineData();
        } else {
            await offlineDb.sync_queue.update(queueId, {
                status: 'pending',
                force_overwrite: true,
                retry_count: 0,
                next_retry_at: null,
                error_message: null,
                updated_at: new Date().toISOString(),
            });
            await this.syncNow(true);
        }
        await this.notify();
    }

    public async getSnapshot(): Promise<SyncStatusSnapshot> {
        const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
        if (!this.userId) {
            return {
                isOnline,
                apiReachable: this.apiReachable,
                state: isOnline ? 'online' : 'offline',
                pendingCount: 0,
                conflictCount: 0,
                failedCount: 0,
                lastSyncedAt: null,
                isSyncing: this.isSyncing,
                lastError: this.lastError,
            };
        }

        const queue = await offlineDb.sync_queue.where('user_id').equals(this.userId).toArray();
        const pendingCount = queue.filter((q) => q.status === 'pending' || q.status === 'syncing').length;
        const conflictCount = queue.filter((q) => q.status === 'conflict').length;
        const failedCount = queue.filter((q) => q.status === 'failed').length;
        const meta = await offlineDb.meta.get(`last_synced_at_${this.userId}`);
        const lastSyncedAt = meta?.value ?? null;

        let state: ConnectivityState = 'online';
        if (!isOnline || !this.apiReachable) {
            state = 'offline';
        } else if (this.isSyncing) {
            state = 'synchronizing';
        } else if (failedCount > 0 || conflictCount > 0 || this.lastError) {
            state = 'failed';
        } else if (pendingCount > 0) {
            state = 'pending';
        } else if (lastSyncedAt) {
            state = 'synced';
        }

        return {
            isOnline,
            apiReachable: this.apiReachable,
            state,
            pendingCount,
            conflictCount,
            failedCount,
            lastSyncedAt,
            isSyncing: this.isSyncing,
            lastError: this.lastError,
        };
    }

    public async getQueueAndHistory(): Promise<{
        queue: SyncQueueItem[];
        history: SyncHistoryItem[];
    }> {
        if (!this.userId) return { queue: [], history: [] };
        const [queue, history] = await Promise.all([
            offlineDb.sync_queue.where('user_id').equals(this.userId).reverse().toArray(),
            offlineDb.sync_history.where('user_id').equals(this.userId).reverse().limit(40).toArray(),
        ]);
        return { queue, history };
    }

    private async verifyConnectivityAndSync() {
        const ok = await this.checkApiHealth();
        await this.notify();
        if (ok && this.userId) {
            await this.syncNow();
        }
    }

    private async notify() {
        const snapshot = await this.getSnapshot();
        this.listeners.forEach((fn) => fn(snapshot));
    }
}

export const pwaSyncManager = new PwaSyncManager();
