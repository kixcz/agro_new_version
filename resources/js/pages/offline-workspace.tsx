import { useEffect, useState } from 'react';
import { Head, usePage } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
    offlineDb,
    type OfflineFarmer,
    type OfflineFarm,
    type OfflineTask,
    type SyncQueueItem,
} from '@/lib/offline-db';
import { pwaSyncManager } from '@/services/pwa-sync-manager';
import { type BreadcrumbItem, type SharedData } from '@/types';
import {
    HardDrive,
    Users,
    MapPin,
    ClipboardCheck,
    RefreshCw,
    Search,
    Pencil,
    Check,
    X,
    Clock,
} from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Offline Workspace', href: '/offline' },
];

export default function OfflineWorkspace() {
    const { auth } = usePage<SharedData>().props;
    const userId = auth?.user?.id ?? 0;

    const [activeTab, setActiveTab] = useState<'farmers' | 'farms' | 'tasks' | 'queue'>('farmers');
    const [search, setSearch] = useState('');
    const [farmers, setFarmers] = useState<OfflineFarmer[]>([]);
    const [farms, setFarms] = useState<OfflineFarm[]>([]);
    const [tasks, setTasks] = useState<OfflineTask[]>([]);
    const [queue, setQueue] = useState<SyncQueueItem[]>([]);
    const [editingFarmId, setEditingFarmId] = useState<number | null>(null);
    const [editFarmName, setEditFarmName] = useState('');
    const [syncing, setSyncing] = useState(false);

    const loadLocalRecords = async () => {
        if (!userId) return;
        const [fList, farmList, taskList, qList] = await Promise.all([
            offlineDb.farmers.where('user_scope_id').equals(userId).toArray(),
            offlineDb.farms.where('user_scope_id').equals(userId).toArray(),
            offlineDb.tasks.where('user_scope_id').equals(userId).toArray(),
            offlineDb.sync_queue.where('user_id').equals(userId).reverse().toArray(),
        ]);
        setFarmers(fList);
        setFarms(farmList);
        setTasks(taskList);
        setQueue(qList);
    };

    useEffect(() => {
        loadLocalRecords();
    }, [userId]);

    const handleRefreshCache = async () => {
        setSyncing(true);
        await pwaSyncManager.syncNow(true);
        await loadLocalRecords();
        setSyncing(false);
    };

    const handleSaveOfflineFarmEdit = async (farm: OfflineFarm) => {
        if (!editFarmName.trim() || editFarmName.trim() === farm.farm_name) {
            setEditingFarmId(null);
            return;
        }
        await pwaSyncManager.queueTransaction({
            entity_type: 'farm',
            entity_id: farm.id,
            action: 'update',
            payload: { farm_name: editFarmName.trim() },
            base_version: farm.updated_at,
        });
        setEditingFarmId(null);
        await loadLocalRecords();
    };

    const qLower = search.toLowerCase();
    const filteredFarmers = farmers.filter(
        (f) =>
            `${f.first_name} ${f.last_name}`.toLowerCase().includes(qLower) ||
            (f.lfid || '').toLowerCase().includes(qLower) ||
            (f.barangay || '').toLowerCase().includes(qLower),
    );
    const filteredFarms = farms.filter(
        (f) =>
            f.farm_name.toLowerCase().includes(qLower) ||
            f.farmer_name.toLowerCase().includes(qLower),
    );
    const filteredTasks = tasks.filter((t) => t.title.toLowerCase().includes(qLower));

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Offline Workspace" />
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                            <HardDrive className="h-6 w-6 text-[#003725]" />
                            Offline-Capable Workspace
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Access cached farmers, farms, and assigned tasks from IndexedDB even without internet. Offline edits queue automatically and sync when reconnected.
                        </p>
                    </div>
                    <Button
                        size="sm"
                        onClick={handleRefreshCache}
                        disabled={syncing}
                        className="gap-1.5 bg-[#003725] text-white hover:bg-[#004d34]"
                    >
                        <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
                        Sync &amp; Refresh Cache
                    </Button>
                </div>

                {/* Tabs & Search */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap gap-1.5">
                        {[
                            { id: 'farmers' as const, label: `Farmers (${farmers.length})`, icon: Users },
                            { id: 'farms' as const, label: `Farms (${farms.length})`, icon: MapPin },
                            { id: 'tasks' as const, label: `Tasks (${tasks.length})`, icon: ClipboardCheck },
                            { id: 'queue' as const, label: `Sync Queue (${queue.length})`, icon: Clock },
                        ].map((tab) => {
                            const Icon = tab.icon;
                            return (
                                <Button
                                    key={tab.id}
                                    size="sm"
                                    variant={activeTab === tab.id ? 'default' : 'outline'}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={activeTab === tab.id ? 'bg-[#003725] text-white hover:bg-[#004d34]' : ''}
                                >
                                    <Icon className="mr-1.5 h-3.5 w-3.5" />
                                    {tab.label}
                                </Button>
                            );
                        })}
                    </div>

                    <div className="relative w-full sm:w-72">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search cached records..."
                            className="h-9 pl-9 text-xs"
                        />
                    </div>
                </div>

                {/* Content */}
                <div className="rounded-2xl border bg-card p-4 shadow-xs">
                    {activeTab === 'farmers' && (
                        <div className="divide-y">
                            {filteredFarmers.length === 0 ? (
                                <p className="py-10 text-center text-sm text-muted-foreground">
                                    No cached farmers yet. Click &ldquo;Sync &amp; Refresh Cache&rdquo; while online.
                                </p>
                            ) : (
                                filteredFarmers.map((f) => (
                                    <div key={f.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                                        <div>
                                            <p className="text-sm font-bold">{f.last_name}, {f.first_name}</p>
                                            <p className="text-xs text-muted-foreground">
                                                LFID: {f.lfid} • RSBSA: {f.rsbsa_number || 'Unassigned'} • {f.barangay || '—'}
                                            </p>
                                        </div>
                                        <Badge variant="outline" className="capitalize">
                                            {f.registration_status || 'registered'}
                                        </Badge>
                                    </div>
                                ))
                            )}
                        </div>
                    )}

                    {activeTab === 'farms' && (
                        <div className="divide-y">
                            {filteredFarms.length === 0 ? (
                                <p className="py-10 text-center text-sm text-muted-foreground">
                                    No cached farms yet. Click &ldquo;Sync &amp; Refresh Cache&rdquo; while online.
                                </p>
                            ) : (
                                filteredFarms.map((farm) => (
                                    <div key={farm.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                                        <div className="flex-1">
                                            {editingFarmId === farm.id ? (
                                                <div className="flex items-center gap-2 max-w-md">
                                                    <Input
                                                        value={editFarmName}
                                                        onChange={(e) => setEditFarmName(e.target.value)}
                                                        className="h-8 text-xs"
                                                    />
                                                    <Button size="icon" className="h-8 w-8 bg-[#003725] text-white" onClick={() => handleSaveOfflineFarmEdit(farm)}>
                                                        <Check className="h-3.5 w-3.5" />
                                                    </Button>
                                                    <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => setEditingFarmId(null)}>
                                                        <X className="h-3.5 w-3.5" />
                                                    </Button>
                                                </div>
                                            ) : (
                                                <p className="text-sm font-bold">{farm.farm_name}</p>
                                            )}
                                            <p className="text-xs text-muted-foreground">
                                                Owner: {farm.farmer_name} • {farm.parcel_count} parcel(s) • {farm.total_area} ha
                                            </p>
                                        </div>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            className="h-8 gap-1 text-xs"
                                            onClick={() => {
                                                setEditingFarmId(farm.id);
                                                setEditFarmName(farm.farm_name);
                                            }}
                                        >
                                            <Pencil className="h-3 w-3" />
                                            Edit Offline
                                        </Button>
                                    </div>
                                ))
                            )}
                        </div>
                    )}

                    {activeTab === 'tasks' && (
                        <div className="divide-y">
                            {filteredTasks.length === 0 ? (
                                <p className="py-10 text-center text-sm text-muted-foreground">No cached tasks.</p>
                            ) : (
                                filteredTasks.map((t) => (
                                    <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                                        <div>
                                            <p className="text-sm font-bold">{t.title}</p>
                                            <p className="text-xs text-muted-foreground">
                                                Due: {t.due_date || '—'} • Assigned: {t.assigned_to_name || 'Unassigned'}
                                            </p>
                                        </div>
                                        <Badge variant="outline" className="capitalize">{t.status}</Badge>
                                    </div>
                                ))
                            )}
                        </div>
                    )}

                    {activeTab === 'queue' && (
                        <div className="divide-y">
                            {queue.length === 0 ? (
                                <p className="py-10 text-center text-sm text-muted-foreground">
                                    All transactions are synchronized. No pending offline changes.
                                </p>
                            ) : (
                                queue.map((item) => (
                                    <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                                        <div>
                                            <p className="text-sm font-bold capitalize">
                                                {item.action} {item.entity_type} #{item.entity_id}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                TX: {item.transaction_id.slice(0, 12)}... • Queued: {new Date(item.created_at).toLocaleString()}
                                            </p>
                                            {item.error_message && (
                                                <p className="text-xs font-medium text-rose-600 mt-0.5">{item.error_message}</p>
                                            )}
                                        </div>
                                        <Badge variant="outline" className="capitalize">{item.status}</Badge>
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
