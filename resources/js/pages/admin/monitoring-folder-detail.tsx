import { CropMonitoringReportModal } from '@/components/crop-monitoring-report-modal';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type CropMonitoringFolder, type CropMonitoringItem } from '@/types';
import { Head, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowUpDown,
    Calendar,
    ClipboardList,
    Cloud,
    CloudRain,
    Droplets,
    ExternalLink,
    FileText,
    FolderOpen,
    History,
    Image as ImageIcon,
    LayoutGrid,
    ListOrdered,
    MapPin,
    MoreVertical,
    Plus,
    Search,
    Sun,
    Thermometer,
    Trash2,
    Video,
    Wind,
} from 'lucide-react';
import { useMemo, useState } from 'react';

const getWeatherIcon = (condition?: string) => {
    if (!condition) return <Cloud className="h-4 w-4 text-muted-foreground" />;
    const lower = condition.toLowerCase();
    if (lower.includes('sun') || lower.includes('clear')) return <Sun className="h-4 w-4 text-amber-500" />;
    if (lower.includes('rain') || lower.includes('storm') || lower.includes('shower')) return <CloudRain className="h-4 w-4 text-sky-500" />;
    return <Cloud className="h-4 w-4 text-slate-500" />;
};

interface Props {
    folder: CropMonitoringFolder;
    items: CropMonitoringItem[];
}

interface ObservationCardProps {
    item: CropMonitoringItem;
    isLatest: boolean;
    fullDate: string;
    compact?: boolean;
    setEnlargedImage: (url: string | null) => void;
    openMap: (lat: number, lng: number) => void;
    handleDelete: (id: number) => void;
}

function ObservationCard({
    item,
    isLatest,
    fullDate,
    compact = false,
    setEnlargedImage,
    openMap,
    handleDelete,
}: ObservationCardProps) {
    const hasWeather = Boolean(item.temperature || item.weather_condition || item.humidity || item.wind_speed);
    const hasCoords = Boolean(item.latitude && item.longitude);
    const isImage = Boolean(item.media_path && item.media_path.match(/\.(jpg|jpeg|png|gif|webp)$/i));

    return (
        <div className="group flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs transition-all duration-150 hover:border-primary/40 hover:shadow-md">
            <div className={compact ? 'p-4' : 'p-5'}>
                {/* Entry Header */}
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-bold text-foreground transition-colors group-hover:text-primary">
                                {item.item_name}
                            </h3>
                            {isLatest && (
                                <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">
                                    Latest Update
                                </span>
                            )}
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            <Avatar className="h-6 w-6 border border-border">
                                <AvatarImage src={item.updater?.avatar || undefined} />
                                <AvatarFallback className="bg-primary/10 text-[10px] font-bold text-primary">
                                    {item.updater?.first_name?.[0]}
                                    {item.updater?.last_name?.[0]}
                                </AvatarFallback>
                            </Avatar>
                            <span className="font-medium text-foreground">
                                {item.updater ? `${item.updater.first_name} ${item.updater.last_name}` : 'Unknown User'}
                            </span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {fullDate}
                            </span>
                        </div>
                    </div>

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 shrink-0 rounded-lg p-0 text-muted-foreground hover:bg-muted hover:text-foreground"
                            >
                                <MoreVertical className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            {item.media_path && (
                                <DropdownMenuItem onClick={() => setEnlargedImage(`/storage/${item.media_path}`)}>
                                    <ImageIcon className="mr-2 h-4 w-4" />
                                    View Attachment
                                </DropdownMenuItem>
                            )}
                            {hasCoords && (
                                <DropdownMenuItem onClick={() => openMap(Number(item.latitude), Number(item.longitude))}>
                                    <MapPin className="mr-2 h-4 w-4" />
                                    View on Map
                                </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                                onClick={() => handleDelete(item.crop_monitoring_item_id)}
                                className="text-destructive focus:text-destructive"
                            >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete Entry
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>

                {/* Observation Content */}
                <div className={`mt-4 grid gap-4 ${!compact && item.media_path ? 'lg:grid-cols-12' : ''}`}>
                    <div className={!compact && item.media_path ? 'space-y-4 lg:col-span-7' : 'space-y-3'}>
                        {item.description && (
                            <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                                {item.description}
                            </p>
                        )}

                        {hasWeather && (
                            <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-border/60 bg-muted/25 p-3 sm:grid-cols-4">
                                {item.temperature && (
                                    <div className="flex items-center gap-2">
                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400">
                                            <Thermometer className="h-4 w-4" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Temp</p>
                                            <p className="truncate text-xs font-bold text-foreground">{Number(item.temperature).toFixed(1)}°C</p>
                                        </div>
                                    </div>
                                )}
                                {item.weather_condition && (
                                    <div className="flex items-center gap-2">
                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/10">
                                            {getWeatherIcon(item.weather_condition)}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Weather</p>
                                            <p className="truncate text-xs font-bold text-foreground">{item.weather_condition}</p>
                                        </div>
                                    </div>
                                )}
                                {item.humidity && (
                                    <div className="flex items-center gap-2">
                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
                                            <Droplets className="h-4 w-4" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Humidity</p>
                                            <p className="truncate text-xs font-bold text-foreground">{item.humidity}%</p>
                                        </div>
                                    </div>
                                )}
                                {item.wind_speed && (
                                    <div className="flex items-center gap-2">
                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400">
                                            <Wind className="h-4 w-4" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Wind</p>
                                            <p className="truncate text-xs font-bold text-foreground">{Number(item.wind_speed).toFixed(1)} km/h</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {item.weather_notes && (
                            <p className="rounded-lg border border-border/50 bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
                                <span className="font-semibold text-foreground">Weather Note:</span> {item.weather_notes}
                            </p>
                        )}
                    </div>

                    {item.media_path && (
                        <div className={!compact ? 'lg:col-span-5' : ''}>
                            <div
                                className="group/img relative h-48 w-full cursor-pointer overflow-hidden rounded-xl border border-border bg-muted"
                                onClick={() => setEnlargedImage(`/storage/${item.media_path}`)}
                            >
                                {isImage ? (
                                    <>
                                        <img
                                            src={`/storage/${item.media_path}`}
                                            alt={item.item_name}
                                            className="h-full w-full object-cover transition-transform duration-300 group-hover/img:scale-105"
                                        />
                                        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/70 to-transparent px-3 py-2 text-[11px] font-medium text-white opacity-0 transition-opacity group-hover/img:opacity-100">
                                            <span>Field Photo</span>
                                            <span>Click to enlarge</span>
                                        </div>
                                    </>
                                ) : (
                                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground">
                                        <Video className="h-10 w-10" />
                                        <span className="text-xs font-medium">Click to view video</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Footer Bar (GPS Coordinates) */}
            {hasCoords && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 bg-muted/15 px-5 py-2.5 text-xs">
                    <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5 text-primary" />
                        <span>
                            {Number(item.latitude).toFixed(6)}, {Number(item.longitude).toFixed(6)}
                        </span>
                    </div>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 gap-1 px-2.5 text-xs font-medium text-primary hover:bg-primary/10 hover:text-primary"
                        onClick={() => openMap(Number(item.latitude), Number(item.longitude))}
                    >
                        <ExternalLink className="h-3 w-3" />
                        View on Map
                    </Button>
                </div>
            )}
        </div>
    );
}

export default function MonitoringFolderDetail({ folder, items }: Props) {
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [isFormalReportOpen, setIsFormalReportOpen] = useState(false);
    const [formalReportTab, setFormalReportTab] = useState<'config' | 'history'>('config');
    const [enlargedImage, setEnlargedImage] = useState<string | null>(null);
    const [selectedCoords, setSelectedCoords] = useState<{ lat: number; lng: number } | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
    const [viewMode, setViewMode] = useState<'timeline' | 'grid'>('timeline');

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Monitoring Folders', href: '/admin/monitoring-folders' },
        { title: folder.folder_name, href: `/admin/monitoring-folders/${folder.crop_monitoring_folder_id}` },
    ];

    const addForm = useForm({
        item_name: '',
        description: '',
        latitude: '',
        longitude: '',
        temperature: '',
        weather_condition: '',
        humidity: '',
        wind_speed: '',
        weather_notes: '',
        observation_date: new Date().toISOString().split('T')[0],
        media: null as File | null,
    });

    const handleAdd = () => {
        const formData = new FormData();
        formData.append('item_name', addForm.data.item_name);
        formData.append('description', addForm.data.description || '');
        if (addForm.data.latitude) formData.append('latitude', addForm.data.latitude);
        if (addForm.data.longitude) formData.append('longitude', addForm.data.longitude);
        if (addForm.data.temperature) formData.append('temperature', addForm.data.temperature);
        if (addForm.data.weather_condition) formData.append('weather_condition', addForm.data.weather_condition);
        if (addForm.data.humidity) formData.append('humidity', addForm.data.humidity);
        if (addForm.data.wind_speed) formData.append('wind_speed', addForm.data.wind_speed);
        if (addForm.data.weather_notes) formData.append('weather_notes', addForm.data.weather_notes);
        formData.append('observation_date', addForm.data.observation_date);
        if (addForm.data.media) formData.append('media', addForm.data.media);

        router.post(route('admin.monitoring-items.store', folder.crop_monitoring_folder_id), formData, {
            onSuccess: () => {
                addForm.reset();
                setIsAddOpen(false);
            },
            forceFormData: true,
        });
    };

    const handleDelete = (itemId: number) => {
        if (confirm('Are you sure you want to delete this timeline entry?')) {
            router.delete(route('admin.monitoring-items.destroy', itemId));
        }
    };

    const openMap = (lat: number, lng: number) => {
        setSelectedCoords({ lat, lng });
    };

    const newestItemId = useMemo(() => {
        if (items.length === 0) return null;
        const newest = [...items].sort(
            (a, b) => new Date(b.observation_date).getTime() - new Date(a.observation_date).getTime(),
        )[0];
        return newest?.crop_monitoring_item_id ?? null;
    }, [items]);

    const filteredItems = useMemo(() => {
        let list = [...items];
        if (searchTerm.trim()) {
            const q = searchTerm.toLowerCase();
            list = list.filter(
                (item) =>
                    item.item_name.toLowerCase().includes(q) ||
                    item.description?.toLowerCase().includes(q) ||
                    item.weather_condition?.toLowerCase().includes(q) ||
                    `${item.updater?.first_name ?? ''} ${item.updater?.last_name ?? ''}`.toLowerCase().includes(q),
            );
        }
        list.sort((a, b) => {
            const diff = new Date(b.observation_date).getTime() - new Date(a.observation_date).getTime();
            return sortOrder === 'desc' ? diff : -diff;
        });
        return list;
    }, [items, searchTerm, sortOrder]);

    const stats = useMemo(() => {
        const temps = items.map((i) => Number(i.temperature)).filter((n) => !Number.isNaN(n) && n > 0);
        const hums = items.map((i) => Number(i.humidity)).filter((n) => !Number.isNaN(n) && n > 0);
        const avgTemp = temps.length > 0 ? `${(temps.reduce((a, b) => a + b, 0) / temps.length).toFixed(1)}°C` : '—';
        const avgHum = hums.length > 0 ? `${Math.round(hums.reduce((a, b) => a + b, 0) / hums.length)}%` : '—';
        const latestDate =
            items.length > 0
                ? new Date(
                      [...items].sort(
                          (a, b) => new Date(b.observation_date).getTime() - new Date(a.observation_date).getTime(),
                      )[0].observation_date,
                  ).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                : 'No entries';
        return { avgTemp, avgHum, latestDate };
    }, [items]);

    const formatDateBadge = (dateString: string) => {
        const date = new Date(dateString);
        return {
            month: date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase(),
            day: date.getDate(),
            year: date.getFullYear(),
            fullDate: date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
        };
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={folder.folder_name} />

            <div className="flex h-full flex-1 flex-col gap-6 rounded-xl p-4 md:p-6">
                {/* Back Link */}
                <div>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => router.visit(route('admin.monitoring-folders.index'))}
                        className="-ml-2 h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Back to Monitoring Folders
                    </Button>
                </div>

                {/* Elevated Folder Header Card + Bento KPI Strip */}
                <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs md:p-6">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="flex items-start gap-3.5">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
                                <FolderOpen className="h-6 w-6" />
                            </div>
                            <div className="space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h1 className="text-2xl font-bold tracking-tight text-foreground">{folder.folder_name}</h1>
                                    <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                                        {items.length} {items.length === 1 ? 'Observation' : 'Observations'}
                                    </span>
                                </div>
                                {folder.description && (
                                    <p className="max-w-2xl text-sm text-muted-foreground">{folder.description}</p>
                                )}
                                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                    {folder.category && (
                                        <Badge variant="default" className="rounded-full text-[11px]">
                                            {folder.category.category_name}
                                        </Badge>
                                    )}
                                    {folder.commodity && (
                                        <Badge variant="secondary" className="rounded-full text-[11px]">
                                            {folder.commodity.name}
                                        </Badge>
                                    )}
                                    {folder.variety && (
                                        <Badge variant="outline" className="rounded-full text-[11px]">
                                            {folder.variety.name}
                                        </Badge>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setFormalReportTab('history');
                                    setIsFormalReportOpen(true);
                                }}
                                className="h-9 gap-1.5 rounded-lg"
                            >
                                <History className="h-4 w-4" />
                                <span className="hidden sm:inline">Audit History</span>
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setFormalReportTab('config');
                                    setIsFormalReportOpen(true);
                                }}
                                className="h-9 gap-1.5 rounded-lg border-primary/30 text-primary hover:bg-primary/10 hover:text-primary"
                            >
                                <FileText className="h-4 w-4" />
                                Formal Report
                            </Button>

                            <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
                                <DialogTrigger asChild>
                                    <Button size="sm" className="h-9 gap-1.5 rounded-lg font-semibold shadow-2xs">
                                        <Plus className="h-4 w-4" />
                                        Add Update
                                    </Button>
                                </DialogTrigger>
                                <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
                                    <DialogHeader>
                                        <DialogTitle>Add Timeline Entry</DialogTitle>
                                        <DialogDescription>Record a new field observation or monitoring update.</DialogDescription>
                                    </DialogHeader>
                                    <div className="grid gap-4 py-4">
                                        <div className="grid gap-2">
                                            <Label htmlFor="item-name">Entry Name</Label>
                                            <Input
                                                id="item-name"
                                                value={addForm.data.item_name}
                                                onChange={(e) => addForm.setData('item_name', e.target.value)}
                                                placeholder="e.g., Week 1 Observation"
                                            />
                                        </div>
                                        <div className="grid gap-2">
                                            <Label htmlFor="description">Description / Remarks</Label>
                                            <Textarea
                                                id="description"
                                                value={addForm.data.description}
                                                onChange={(e) => addForm.setData('description', e.target.value)}
                                                placeholder="Detailed observations..."
                                                rows={4}
                                            />
                                        </div>

                                        {/* Weather Details Section */}
                                        <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-4">
                                            <h4 className="text-sm font-semibold">Weather Conditions</h4>
                                            <div className="grid grid-cols-2 gap-3">
                                                <div className="grid gap-1.5">
                                                    <Label htmlFor="temperature">Temperature (°C)</Label>
                                                    <Input
                                                        id="temperature"
                                                        type="number"
                                                        step="0.1"
                                                        value={addForm.data.temperature}
                                                        onChange={(e) => addForm.setData('temperature', e.target.value)}
                                                        placeholder="28.5"
                                                    />
                                                </div>
                                                <div className="grid gap-1.5">
                                                    <Label htmlFor="weather-condition">Condition</Label>
                                                    <Input
                                                        id="weather-condition"
                                                        value={addForm.data.weather_condition}
                                                        onChange={(e) => addForm.setData('weather_condition', e.target.value)}
                                                        placeholder="Sunny, Rainy, etc."
                                                    />
                                                </div>
                                                <div className="grid gap-1.5">
                                                    <Label htmlFor="humidity">Humidity (%)</Label>
                                                    <Input
                                                        id="humidity"
                                                        type="number"
                                                        min="0"
                                                        max="100"
                                                        value={addForm.data.humidity}
                                                        onChange={(e) => addForm.setData('humidity', e.target.value)}
                                                        placeholder="75"
                                                    />
                                                </div>
                                                <div className="grid gap-1.5">
                                                    <Label htmlFor="wind-speed">Wind Speed (km/h)</Label>
                                                    <Input
                                                        id="wind-speed"
                                                        type="number"
                                                        step="0.1"
                                                        value={addForm.data.wind_speed}
                                                        onChange={(e) => addForm.setData('wind_speed', e.target.value)}
                                                        placeholder="12.5"
                                                    />
                                                </div>
                                            </div>
                                            <div className="grid gap-1.5">
                                                <Label htmlFor="weather-notes">Weather Notes</Label>
                                                <Textarea
                                                    id="weather-notes"
                                                    value={addForm.data.weather_notes}
                                                    onChange={(e) => addForm.setData('weather_notes', e.target.value)}
                                                    placeholder="Additional weather observations..."
                                                    rows={2}
                                                />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="grid gap-1.5">
                                                <Label htmlFor="latitude">Latitude</Label>
                                                <Input
                                                    id="latitude"
                                                    type="number"
                                                    step="0.0000001"
                                                    value={addForm.data.latitude}
                                                    onChange={(e) => addForm.setData('latitude', e.target.value)}
                                                    placeholder="6.7354"
                                                />
                                            </div>
                                            <div className="grid gap-1.5">
                                                <Label htmlFor="longitude">Longitude</Label>
                                                <Input
                                                    id="longitude"
                                                    type="number"
                                                    step="0.0000001"
                                                    value={addForm.data.longitude}
                                                    onChange={(e) => addForm.setData('longitude', e.target.value)}
                                                    placeholder="125.3589"
                                                />
                                            </div>
                                        </div>
                                        <div className="grid gap-1.5">
                                            <Label htmlFor="observation-date">Observation Date</Label>
                                            <Input
                                                id="observation-date"
                                                type="date"
                                                value={addForm.data.observation_date}
                                                onChange={(e) => addForm.setData('observation_date', e.target.value)}
                                            />
                                        </div>
                                        <div className="grid gap-1.5">
                                            <Label htmlFor="media">Photo / Video</Label>
                                            <Input
                                                id="media"
                                                type="file"
                                                accept="image/*,video/*"
                                                onChange={(e) => {
                                                    const file = e.target.files?.[0];
                                                    if (file) addForm.setData('media', file);
                                                }}
                                            />
                                        </div>
                                    </div>
                                    <DialogFooter>
                                        <Button variant="outline" onClick={() => setIsAddOpen(false)}>
                                            Cancel
                                        </Button>
                                        <Button onClick={handleAdd}>Add Entry</Button>
                                    </DialogFooter>
                                </DialogContent>
                            </Dialog>
                        </div>
                    </div>

                    {/* Compact Bento Stats Strip */}
                    <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border/60 pt-5 lg:grid-cols-4">
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Total Entries</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{items.length}</p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                <ClipboardList className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Avg Temperature</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-orange-600 dark:text-orange-400">{stats.avgTemp}</p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400">
                                <Thermometer className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Avg Humidity</p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-sky-600 dark:text-sky-400">{stats.avgHum}</p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
                                <Droplets className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/25 px-4 py-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Latest Update</p>
                                <p className="mt-1 text-base font-bold text-foreground">{stats.latestDate}</p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                <Calendar className="h-5 w-5" />
                            </div>
                        </div>
                    </div>
                </div>

                <CropMonitoringReportModal
                    folderId={folder.crop_monitoring_folder_id}
                    folderName={folder.folder_name}
                    open={isFormalReportOpen}
                    onOpenChange={setIsFormalReportOpen}
                    defaultTab={formalReportTab}
                />

                {/* Toolbar: Search, Sort, View Switcher */}
                <div className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-card p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
                    <div className="relative max-w-sm flex-1">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Search observations, weather, or observer..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="h-9 rounded-lg bg-background pl-9 text-xs"
                        />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
                            className="h-9 gap-1.5 rounded-lg text-xs"
                        >
                            <ArrowUpDown className="h-3.5 w-3.5" />
                            {sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}
                        </Button>

                        <div className="inline-flex items-center rounded-lg border border-border bg-background p-0.5">
                            <button
                                type="button"
                                onClick={() => setViewMode('timeline')}
                                className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors ${
                                    viewMode === 'timeline'
                                        ? 'bg-primary text-primary-foreground shadow-2xs'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <ListOrdered className="h-3.5 w-3.5" />
                                <span>Timeline</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('grid')}
                                className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors ${
                                    viewMode === 'grid'
                                        ? 'bg-primary text-primary-foreground shadow-2xs'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <LayoutGrid className="h-3.5 w-3.5" />
                                <span>Grid</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Observations Body */}
                {filteredItems.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 py-16 text-center">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                            <FileText className="h-7 w-7" />
                        </div>
                        <h3 className="mt-4 text-base font-semibold text-foreground">
                            {items.length === 0 ? 'No timeline entries yet' : 'No matching observations'}
                        </h3>
                        <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                            {items.length === 0
                                ? 'Start tracking crop progress by logging your first field observation.'
                                : 'Try clearing or adjusting your search query.'}
                        </p>
                        {items.length === 0 && (
                            <Button size="sm" className="mt-4 gap-1.5" onClick={() => setIsAddOpen(true)}>
                                <Plus className="h-4 w-4" />
                                Add First Entry
                            </Button>
                        )}
                    </div>
                ) : viewMode === 'timeline' ? (
                    /* Clean Responsive Vertical Timeline */
                    <div className="relative space-y-6 before:absolute before:top-4 before:bottom-4 before:left-[31px] before:hidden before:w-0.5 before:bg-border sm:before:block">
                        {filteredItems.map((item) => {
                            const dateInfo = formatDateBadge(item.observation_date);
                            const isLatest = item.crop_monitoring_item_id === newestItemId;

                            return (
                                <div key={item.crop_monitoring_item_id} className="relative flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-5">
                                    {/* Date Node */}
                                    <div className="relative z-10 flex shrink-0 items-center gap-3 sm:flex-col">
                                        <div
                                            className={`flex h-16 w-16 flex-col items-center justify-center rounded-2xl border-2 shadow-xs ${
                                                isLatest
                                                    ? 'border-primary bg-primary text-primary-foreground'
                                                    : 'border-border bg-card text-foreground'
                                            }`}
                                        >
                                            <span
                                                className={`text-[10px] font-bold tracking-wider ${
                                                    isLatest ? 'text-primary-foreground/80' : 'text-muted-foreground'
                                                }`}
                                            >
                                                {dateInfo.month}
                                            </span>
                                            <span className="text-xl leading-none font-extrabold">{dateInfo.day}</span>
                                            <span
                                                className={`mt-0.5 text-[9px] font-medium ${
                                                    isLatest ? 'text-primary-foreground/75' : 'text-muted-foreground'
                                                }`}
                                            >
                                                {dateInfo.year}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Observation Card */}
                                    <div className="min-w-0 flex-1">
                                        <ObservationCard
                                            item={item}
                                            isLatest={isLatest}
                                            fullDate={dateInfo.fullDate}
                                            setEnlargedImage={setEnlargedImage}
                                            openMap={openMap}
                                            handleDelete={handleDelete}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    /* Grid View */
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {filteredItems.map((item) => {
                            const dateInfo = formatDateBadge(item.observation_date);
                            const isLatest = item.crop_monitoring_item_id === newestItemId;

                            return (
                                <ObservationCard
                                    key={item.crop_monitoring_item_id}
                                    item={item}
                                    isLatest={isLatest}
                                    fullDate={dateInfo.fullDate}
                                    compact
                                    setEnlargedImage={setEnlargedImage}
                                    openMap={openMap}
                                    handleDelete={handleDelete}
                                />
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Enlarged Image Dialog */}
            <Dialog open={!!enlargedImage} onOpenChange={() => setEnlargedImage(null)}>
                <DialogContent className="max-w-4xl">
                    <DialogHeader>
                        <DialogTitle>Observation Photo</DialogTitle>
                    </DialogHeader>
                    {enlargedImage && (
                        <div className="overflow-hidden rounded-xl border border-border bg-muted/30">
                            <img
                                src={enlargedImage}
                                alt="Enlarged observation"
                                className="max-h-[72vh] w-full object-contain"
                            />
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Map View Dialog */}
            <Dialog open={!!selectedCoords} onOpenChange={() => setSelectedCoords(null)}>
                <DialogContent className="max-w-4xl">
                    <DialogHeader>
                        <DialogTitle>Observation Location</DialogTitle>
                        {selectedCoords && (
                            <DialogDescription className="font-mono text-xs">
                                {selectedCoords.lat.toFixed(6)}, {selectedCoords.lng.toFixed(6)}
                            </DialogDescription>
                        )}
                    </DialogHeader>
                    {selectedCoords && (
                        <div className="overflow-hidden rounded-xl border border-border">
                            <iframe
                                width="100%"
                                height="400"
                                style={{ border: 0 }}
                                loading="lazy"
                                allowFullScreen
                                referrerPolicy="no-referrer-when-downgrade"
                                src={`https://maps.google.com/maps?q=${selectedCoords.lat},${selectedCoords.lng}&z=15&output=embed`}
                            />
                        </div>
                    )}
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => {
                                if (selectedCoords) {
                                    window.open(`https://www.google.com/maps?q=${selectedCoords.lat},${selectedCoords.lng}`, '_blank');
                                }
                            }}
                        >
                            <ExternalLink className="mr-2 h-4 w-4" />
                            Open in Google Maps
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
