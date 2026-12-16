import Dexie, { type Table } from 'dexie';

export interface OfflineFarmer {
    id: number;
    user_scope_id: number;
    lfid: string;
    rsbsa_number: string | null;
    first_name: string;
    middle_name: string | null;
    last_name: string;
    sex: string | null;
    barangay: string | null;
    municipality_city: string | null;
    contact_number: string | null;
    registration_status: string | null;
    updated_at: string;
}

export interface OfflineFarm {
    id: number;
    user_scope_id: number;
    farmer_id: number;
    farm_name: string;
    farmer_name: string;
    parcel_count: number;
    total_area: number;
    barangay: string | null;
    updated_at: string;
}

export interface OfflineTask {
    id: number;
    user_scope_id: number;
    title: string;
    task_type: string | null;
    status: string;
    priority: string | null;
    due_date: string | null;
    assigned_to_name: string | null;
    updated_at: string;
}

export interface OfflineReferenceItem {
    key: string; // e.g. "commodities", "damage_types"
    user_scope_id: number;
    items: any[];
    updated_at: string;
}

export type SyncQueueStatus = 'pending' | 'syncing' | 'synced' | 'conflict' | 'failed';

export interface SyncQueueItem {
    id?: number;
    transaction_id: string;
    user_id: number;
    entity_type: 'farmer' | 'farm' | 'task';
    entity_id: number | null;
    action: 'create' | 'update' | 'delete';
    payload: Record<string, any>;
    base_version: string | null;
    force_overwrite?: boolean;
    status: SyncQueueStatus;
    retry_count: number;
    next_retry_at: number | null;
    server_snapshot?: Record<string, any> | null;
    error_message?: string | null;
    created_at: string;
    updated_at: string;
}

export interface SyncHistoryItem {
    id?: number;
    user_id: number;
    transaction_id: string;
    entity_type: string;
    action: string;
    status: 'synced' | 'conflict' | 'failed' | 'resolved';
    message: string;
    synced_at: string;
}

export interface OfflineMeta {
    key: string;
    value: any;
}

class AgroProfilerOfflineDB extends Dexie {
    farmers!: Table<OfflineFarmer, [number, number]>;
    farms!: Table<OfflineFarm, [number, number]>;
    tasks!: Table<OfflineTask, [number, number]>;
    reference_data!: Table<OfflineReferenceItem, [string, number]>;
    sync_queue!: Table<SyncQueueItem, number>;
    sync_history!: Table<SyncHistoryItem, number>;
    meta!: Table<OfflineMeta, string>;

    constructor() {
        super('AgroProfilerOfflineDB');

        this.version(1).stores({
            farmers: '[id+user_scope_id], user_scope_id, lfid, last_name, barangay',
            farms: '[id+user_scope_id], user_scope_id, farmer_id, farm_name',
            tasks: '[id+user_scope_id], user_scope_id, status, due_date',
            reference_data: '[key+user_scope_id], user_scope_id',
            sync_queue: '++id, &transaction_id, user_id, status, entity_type, next_retry_at, created_at',
            sync_history: '++id, user_id, transaction_id, status, synced_at',
            meta: '&key',
        });
    }
}

export const offlineDb = new AgroProfilerOfflineDB();

/**
 * Generate a collision-free transaction UUID for idempotent sync.
 */
export function generateTransactionId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `tx-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

/**
 * Controlled removal of locally stored records for a specific user (e.g. on logout or shared PC).
 */
export async function clearUserOfflineData(userId: number): Promise<void> {
    await offlineDb.transaction(
        'rw',
        [
            offlineDb.farmers,
            offlineDb.farms,
            offlineDb.tasks,
            offlineDb.reference_data,
            offlineDb.sync_queue,
            offlineDb.sync_history,
            offlineDb.meta,
        ],
        async () => {
            await offlineDb.farmers.where('user_scope_id').equals(userId).delete();
            await offlineDb.farms.where('user_scope_id').equals(userId).delete();
            await offlineDb.tasks.where('user_scope_id').equals(userId).delete();
            await offlineDb.reference_data.where('user_scope_id').equals(userId).delete();
            await offlineDb.sync_queue.where('user_id').equals(userId).delete();
            await offlineDb.sync_history.where('user_id').equals(userId).delete();
            await offlineDb.meta.delete(`last_synced_at_${userId}`);
        },
    );
}
