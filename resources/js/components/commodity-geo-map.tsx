import { useEffect, useMemo, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Dialog, DialogOverlay, DialogPortal } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
    Calendar,
    ChevronDown,
    Download,
    ExternalLink,
    Eye,
    FileText,
    Filter,
    GitCompareArrows,
    MapPin,
    Maximize2,
    Plus,
    RotateCcw,
    Search,
    Trash2,
    X,
} from 'lucide-react';

interface BarangayMapDatum {
    barangay: string;
    count: number;
    total_area: number;
    top_commodities: Array<{ name: string; count: number }>;
    top_categories?: Array<{ name: string; count: number }>;
    top_varieties?: Array<{ name: string; count: number }>;
}

interface PeriodMapData {
    by_barangay: BarangayMapDatum[];
    total_count: number;
    total_area: number;
    active_barangays: number;
}

interface MapFiltersMeta {
    barangays: string[];
    categories: Array<{ id: number; name: string }>;
    commodities: Array<{ id: number; name: string; category_id: number | null }>;
    varieties: Array<{ id: number; name: string; commodity_id: number | null }>;
}

interface MultiSelectOption {
    value: string;
    label: string;
}

function MultiSelectDropdown({
    label,
    placeholder,
    options,
    selected,
    onChange,
}: {
    label: string;
    placeholder: string;
    options: MultiSelectOption[];
    selected: string[];
    onChange: (next: string[]) => void;
}) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) {
                setOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return options;
        return options.filter((o) => o.label.toLowerCase().includes(q));
    }, [options, query]);

    const toggle = (val: string) => {
        onChange(
            selected.includes(val)
                ? selected.filter((v) => v !== val)
                : [...selected, val],
        );
    };

    const summaryText =
        selected.length === 0
            ? placeholder
            : selected.length === 1
              ? options.find((o) => o.value === selected[0])?.label || '1 selected'
              : `${selected.length} selected`;

    return (
        <div ref={ref} className="relative">
            <Label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                {label}
            </Label>
            <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                className={cn(
                    'flex h-9 w-full items-center justify-between rounded-lg border bg-background px-3 text-left text-xs transition-colors hover:border-[#003725]/50',
                    selected.length > 0
                        ? 'border-[#003725]/60 font-medium text-[#003725] dark:text-emerald-400'
                        : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300',
                )}
            >
                <span className="truncate">{summaryText}</span>
                <div className="flex items-center gap-1.5">
                    {selected.length > 0 && (
                        <span className="rounded-full bg-[#003725] px-1.5 py-0.5 text-[10px] font-bold text-white">
                            {selected.length}
                        </span>
                    )}
                    <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')} />
                </div>
            </button>

            {open && (
                <div className="absolute left-0 right-0 z-30 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
                    <div className="border-b p-2">
                        <div className="relative">
                            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                            <Input
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder={`Search ${label.toLowerCase()}…`}
                                className="h-7 pl-8 text-xs"
                            />
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-[11px]">
                            <button
                                type="button"
                                onClick={() => onChange(filtered.map((o) => o.value))}
                                className="font-medium text-[#003725] hover:underline dark:text-emerald-400"
                            >
                                Select all ({filtered.length})
                            </button>
                            {selected.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() => onChange([])}
                                    className="font-medium text-rose-600 hover:underline"
                                >
                                    Clear
                                </button>
                            )}
                        </div>
                    </div>
                    <div className="max-h-48 overflow-y-auto p-1.5 space-y-0.5">
                        {filtered.length === 0 ? (
                            <p className="py-3 text-center text-xs text-slate-400">No matches</p>
                        ) : (
                            filtered.map((opt) => (
                                <label
                                    key={opt.value}
                                    className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                                >
                                    <Checkbox
                                        checked={selected.includes(opt.value)}
                                        onCheckedChange={() => toggle(opt.value)}
                                        className="data-[state=checked]:border-[#003725] data-[state=checked]:bg-[#003725]"
                                    />
                                    <span className="truncate">{opt.label}</span>
                                </label>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

const TOOLTIP_DONUT_COLORS = ['#003725', '#15803d', '#82b03a', '#d8a12c', '#0f766e', '#6366f1'];

function buildTooltipDonutHtml(title: string, items: Array<{ name: string; count: number }>): string {
    if (!items || items.length === 0) return '';
    const total = items.reduce((s, i) => s + i.count, 0);
    if (total <= 0) return '';

    const r = 18;
    const cx = 24;
    const cy = 24;
    const circumference = 2 * Math.PI * r;
    let offset = 0;

    const slices = items
        .map((item, idx) => {
            const pct = item.count / total;
            const dash = pct * circumference;
            const color = TOOLTIP_DONUT_COLORS[idx % TOOLTIP_DONUT_COLORS.length];
            const circle = `<circle r="${r}" cx="${cx}" cy="${cy}" fill="transparent" stroke="${color}" stroke-width="8" stroke-dasharray="${dash.toFixed(2)} ${(circumference - dash).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})" />`;
            offset += dash;
            return circle;
        })
        .join('');

    const legend = items
        .slice(0, 3)
        .map((item, idx) => {
            const pct = Math.round((item.count / total) * 100);
            const color = TOOLTIP_DONUT_COLORS[idx % TOOLTIP_DONUT_COLORS.length];
            return `<div style="display:flex;align-items:center;justify-content:space-between;gap:4px;font-size:9px;line-height:1.25;">
                <span style="display:inline-flex;align-items:center;gap:3px;max-width:78px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                    <span style="display:inline-block;width:5px;height:5px;border-radius:50%;background:${color};flex-shrink:0;"></span>
                    ${item.name}
                </span>
                <b style="color:#0f172a;">${item.count} (${pct}%)</b>
            </div>`;
        })
        .join('');

    return `<div style="border:1px solid #e2e8f0;border-radius:6px;padding:4px 5px;background:#f8fafc;min-width:130px;">
        <div style="font-size:8.5px;font-weight:700;text-transform:uppercase;color:#003725;margin-bottom:2px;">${title}</div>
        <div style="display:flex;align-items:center;gap:5px;">
            <svg width="38" height="38" viewBox="0 0 48 48" style="flex-shrink:0;">
                ${slices}
                <text x="${cx}" y="${cy + 3}" text-anchor="middle" font-size="9" font-weight="700" fill="#003725">${total}</text>
            </svg>
            <div style="flex:1;min-width:85px;">${legend}</div>
        </div>
    </div>`;
}

function DigosChoroplethPane({
    geoJsonData,
    leafletMods,
    data,
    title,
    subtitle,
    heightClass,
    highlightBarangays,
}: {
    geoJsonData: any;
    leafletMods: { MapContainer: any; TileLayer: any; GeoJSON: any } | null;
    data: PeriodMapData | null;
    title?: string;
    subtitle?: string;
    heightClass: string;
    highlightBarangays: string[];
}) {
    const byBarangay = data?.by_barangay || [];
    const maxCount = useMemo(
        () => Math.max(...byBarangay.map((b) => b.count), 1),
        [byBarangay],
    );

    const getColor = (value: number) => {
        if (value <= 0) return '#f1f5f9';
        const ratio = value / maxCount;
        if (ratio >= 0.85) return '#003725';
        if (ratio >= 0.65) return '#15803d';
        if (ratio >= 0.45) return '#22c55e';
        if (ratio >= 0.25) return '#82b03a';
        return '#b2da80';
    };

    const dataKey = useMemo(
        () =>
            JSON.stringify(byBarangay.map((b) => `${b.barangay}:${b.count}`)) +
            '|' +
            highlightBarangays.join(','),
        [byBarangay, highlightBarangays],
    );

    const style = (feature: any) => {
        const barangayName = feature.properties.NAME_2 || feature.properties.BRGY_NAME || feature.properties.name || '';
        const match = byBarangay.find(
            (b) => b.barangay?.toLowerCase() === barangayName?.toLowerCase(),
        );
        const val = match?.count || 0;
        const isHighlighted =
            highlightBarangays.length > 0 &&
            highlightBarangays.some((hb) => hb.toLowerCase() === barangayName.toLowerCase());

        return {
            fillColor: getColor(val),
            weight: isHighlighted ? 2.5 : 1.2,
            opacity: 1,
            color: isHighlighted ? '#d8a12c' : '#ffffff',
            fillOpacity: val > 0 ? 0.88 : 0.45,
        };
    };

    const onEachFeature = (feature: any, layer: any) => {
        const barangayName = feature.properties.NAME_2 || feature.properties.BRGY_NAME || feature.properties.name || 'Unknown';
        const match = byBarangay.find(
            (b) => b.barangay?.toLowerCase() === barangayName?.toLowerCase(),
        );
        const count = match?.count || 0;
        const area = match?.total_area || 0;

        const commodityDonut = match ? buildTooltipDonutHtml('By Commodity', match.top_commodities || []) : '';
        const categoryDonut = match ? buildTooltipDonutHtml('By Category', match.top_categories || []) : '';
        const varietyDonut = match ? buildTooltipDonutHtml('By Variety', match.top_varieties || []) : '';

        if (layer.bindTooltip) {
            layer.bindTooltip(
                `<div style="font-family:Poppins,sans-serif;font-size:11px;min-width:210px;">
                    <div style="display:flex;align-items:baseline;justify-content:space-between;gap:10px;border-bottom:1px solid #e2e8f0;padding-bottom:3px;margin-bottom:5px;">
                        <span style="font-weight:700;color:#003725;font-size:12px;">${barangayName}</span>
                        <span style="font-size:10px;color:#334155;"><b>${count.toLocaleString()}</b> parcels · <b>${area.toLocaleString()} ha</b></span>
                    </div>
                    <div style="display:flex;gap:5px;flex-wrap:wrap;">
                        ${commodityDonut}
                        ${categoryDonut}
                        ${varietyDonut}
                    </div>
                </div>`,
                { sticky: true, direction: 'auto', offset: [12, 0] },
            );
        }

        layer.on({
            mouseover: (e: any) => {
                e.target.setStyle({ weight: 2.5, color: '#003725', fillOpacity: 0.96 });
            },
            mouseout: (e: any) => {
                e.target.setStyle(style(feature));
            },
        });
    };

    if (!leafletMods || !geoJsonData) {
        return (
            <div className={cn('flex items-center justify-center rounded-xl border bg-slate-50 text-xs text-slate-500', heightClass)}>
                Loading Digos City map…
            </div>
        );
    }

    const { MapContainer, TileLayer, GeoJSON } = leafletMods;

    return (
        <div className="flex flex-col rounded-xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-card">
            {(title || subtitle) && (
                <div className="flex items-center justify-between border-b bg-slate-50/80 px-3.5 py-2 dark:bg-slate-900/60">
                    <div>
                        {title && <p className="text-xs font-bold text-[#003725] dark:text-emerald-400">{title}</p>}
                        {subtitle && <p className="text-[11px] text-slate-500">{subtitle}</p>}
                    </div>
                    {data && (
                        <div className="flex items-center gap-2 text-[11px]">
                            <Badge variant="secondary" className="bg-emerald-50 text-[#003725] dark:bg-emerald-950 dark:text-emerald-300">
                                {data.total_count.toLocaleString()} parcels
                            </Badge>
                            <Badge variant="outline" className="text-slate-600">
                                {data.total_area.toLocaleString()} ha
                            </Badge>
                        </div>
                    )}
                </div>
            )}
            <div className={cn('relative w-full', heightClass)}>
                <MapContainer
                    center={[6.752, 125.355]}
                    zoom={12}
                    scrollWheelZoom={true}
                    style={{ height: '100%', width: '100%', zIndex: 1 }}
                >
                    {/* <TileLayer
                        attribution="&copy; OpenStreetMap"
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    /> */}
                    <GeoJSON
                        key={dataKey}
                        data={geoJsonData}
                        style={style}
                        onEachFeature={onEachFeature}
                    />
                </MapContainer>

                {/* Compact Legend */}
                <div className="pointer-events-none absolute bottom-3 right-3 z-[400] rounded-lg border border-slate-200/90 bg-white/95 p-2 shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
                    <p className="mb-1 text-[10px] font-bold text-slate-700 dark:text-slate-200">Commodity Count</p>
                    <div className="space-y-0.5 text-[10px] text-slate-600 dark:text-slate-300">
                        {[
                            { color: '#003725', label: 'Highest (≥85%)' },
                            { color: '#15803d', label: 'High (65–84%)' },
                            { color: '#22c55e', label: 'Moderate (45–64%)' },
                            { color: '#82b03a', label: 'Low (25–44%)' },
                            { color: '#b2da80', label: 'Minimal (>0)' },
                            { color: '#f1f5f9', label: 'No records (0)' },
                        ].map((item) => (
                            <div key={item.label} className="flex items-center gap-1.5">
                                <span
                                    className="inline-block h-2.5 w-2.5 rounded-xs border border-slate-300/60"
                                    style={{ backgroundColor: item.color }}
                                />
                                <span>{item.label}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

const MONTHS = [
    { value: '01', label: 'January' },
    { value: '02', label: 'February' },
    { value: '03', label: 'March' },
    { value: '04', label: 'April' },
    { value: '05', label: 'May' },
    { value: '06', label: 'June' },
    { value: '07', label: 'July' },
    { value: '08', label: 'August' },
    { value: '09', label: 'September' },
    { value: '10', label: 'October' },
    { value: '11', label: 'November' },
    { value: '12', label: 'December' },
];

export function CommodityGeoMap() {
    const [geoJsonData, setGeoJsonData] = useState<any>(null);
    const [leafletMods, setLeafletMods] = useState<{
        MapContainer: any;
        TileLayer: any;
        GeoJSON: any;
    } | null>(null);

    const [filtersMeta, setFiltersMeta] = useState<MapFiltersMeta>({
        barangays: [],
        categories: [],
        commodities: [],
        varieties: [],
    });

    // Selected multi-checkbox filters
    const [selectedBarangays, setSelectedBarangays] = useState<string[]>([]);
    const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
    const [selectedCommodities, setSelectedCommodities] = useState<string[]>([]);
    const [selectedVarieties, setSelectedVarieties] = useState<string[]>([]);

    // Date range state
    const [dateStart, setDateStart] = useState<string>('');
    const [dateEnd, setDateEnd] = useState<string>('');
    const [isDateModalOpen, setIsDateModalOpen] = useState(false);
    const [draftDateStart, setDraftDateStart] = useState<string>('');
    const [draftDateEnd, setDraftDateEnd] = useState<string>('');

    // Dynamic N-Period Comparison state
    const [isCompareActive, setIsCompareActive] = useState(false);
    const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
    const [comparePeriods, setComparePeriods] = useState<Array<{ id: string; label: string; start: string; end: string }>>([
        { id: 'p1', label: 'Year 2025', start: '2025-01-01', end: '2025-12-31' },
        { id: 'p2', label: 'Year 2026', start: '2026-01-01', end: '2026-12-31' },
    ]);
    const [draftComparePeriods, setDraftComparePeriods] = useState<Array<{ id: string; label: string; start: string; end: string }>>([
        { id: 'p1', label: 'Year 2025', start: '2025-01-01', end: '2025-12-31' },
        { id: 'p2', label: 'Year 2026', start: '2026-01-01', end: '2026-12-31' },
    ]);
    const [periodsResult, setPeriodsResult] = useState<Array<{ label: string; start: string; end: string; data: PeriodMapData }>>([]);

    // Full View modal
    const [isFullViewOpen, setIsFullViewOpen] = useState(false);

    // Map PDF Report Configurator & Preview state
    const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
    const [isFullPdfPreviewOpen, setIsFullPdfPreviewOpen] = useState(false);
    const [pdfAgency, setPdfAgency] = useState('Office of the City Agriculturist');
    const [pdfTitle, setPdfTitle] = useState('Digos City Commodity Distribution Report');
    const [pdfSubtitle, setPdfSubtitle] = useState('Geospatial & Barangay-Level Commodity Summary (AgroProfiler)');
    const [pdfOrientation, setPdfOrientation] = useState<'portrait' | 'landscape'>('portrait');
    const [pdfPreparedBy, setPdfPreparedBy] = useState('System Administrator');
    const [pdfPreparedByTitle, setPdfPreparedByTitle] = useState('Agricultural Data Officer');
    const [pdfReviewedBy, setPdfReviewedBy] = useState('Agricultural Program Coordinator');
    const [pdfReviewedByTitle, setPdfReviewedByTitle] = useState('Reviewed / Verified By');
    const [pdfApprovedBy, setPdfApprovedBy] = useState('City / Municipal Agriculturist');
    const [pdfApprovedByTitle, setPdfApprovedByTitle] = useState('Approved / Noted By');
    const [debouncedPdfPreviewUrl, setDebouncedPdfPreviewUrl] = useState('');

    // Map data
    const [primaryData, setPrimaryData] = useState<PeriodMapData | null>(null);
    const [comparisonData, setComparisonData] = useState<PeriodMapData | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        import('react-leaflet').then((mod) => {
            setLeafletMods({
                MapContainer: mod.MapContainer,
                TileLayer: mod.TileLayer,
                GeoJSON: mod.GeoJSON,
            });
        });

        fetch('/Digos_City.geojson')
            .then((r) => r.json())
            .then((g) => setGeoJsonData(g))
            .catch((err) => console.error('Failed to load Digos_City.geojson:', err));
    }, []);

    // Cascade available commodities & varieties based on parent selections
    const availableCommodities = useMemo(() => {
        if (selectedCategories.length === 0) return filtersMeta.commodities;
        const catSet = new Set(selectedCategories);
        return filtersMeta.commodities.filter((c) => c.category_id && catSet.has(String(c.category_id)));
    }, [filtersMeta.commodities, selectedCategories]);

    const availableVarieties = useMemo(() => {
        if (selectedCommodities.length === 0) return filtersMeta.varieties;
        const commSet = new Set(selectedCommodities);
        return filtersMeta.varieties.filter((v) => v.commodity_id && commSet.has(String(v.commodity_id)));
    }, [filtersMeta.varieties, selectedCommodities]);

    // Fetch filtered map data
    useEffect(() => {
        const controller = new AbortController();
        const params = new URLSearchParams();
        if (selectedBarangays.length > 0) params.set('barangays', selectedBarangays.join(','));
        if (selectedCategories.length > 0) params.set('categories', selectedCategories.join(','));
        if (selectedCommodities.length > 0) params.set('commodities', selectedCommodities.join(','));
        if (selectedVarieties.length > 0) params.set('varieties', selectedVarieties.join(','));

        if (isCompareActive && comparePeriods.length >= 2) {
            params.set('periods', JSON.stringify(comparePeriods.map(({ label, start, end }) => ({ label, start, end }))));
        } else {
            if (dateStart && dateEnd) {
                params.set('date_start', dateStart);
                params.set('date_end', dateEnd);
            }
        }

        setIsLoading(true);
        fetch(`/dashboard/commodities-map/data?${params.toString()}`, {
            signal: controller.signal,
            headers: { Accept: 'application/json' },
        })
            .then((r) => r.json())
            .then((json) => {
                if (json.filters) setFiltersMeta(json.filters);
                setPrimaryData(json.primary || null);
                setComparisonData(json.comparison || null);
                setPeriodsResult(Array.isArray(json.periods) ? json.periods : []);
            })
            .catch((err) => {
                if (err.name !== 'AbortError') console.error('Map data fetch error:', err);
            })
            .finally(() => setIsLoading(false));

        return () => controller.abort();
    }, [
        selectedBarangays,
        selectedCategories,
        selectedCommodities,
        selectedVarieties,
        dateStart,
        dateEnd,
        isCompareActive,
        comparePeriods,
    ]);

    const hasActiveFilters =
        selectedBarangays.length > 0 ||
        selectedCategories.length > 0 ||
        selectedCommodities.length > 0 ||
        selectedVarieties.length > 0 ||
        (dateStart !== '' && dateEnd !== '');

    const resetAllFilters = () => {
        setSelectedBarangays([]);
        setSelectedCategories([]);
        setSelectedCommodities([]);
        setSelectedVarieties([]);
        setDateStart('');
        setDateEnd('');
        setIsCompareActive(false);
    };

    const applyDateModal = () => {
        setDateStart(draftDateStart);
        setDateEnd(draftDateEnd);
        setIsCompareActive(false);
        setIsDateModalOpen(false);
    };

    const applyCompareModal = () => {
        const valid = draftComparePeriods.filter((p) => p.start && p.end);
        if (valid.length < 2) return;
        setComparePeriods(valid);
        setIsCompareActive(true);
        setIsCompareModalOpen(false);
    };

    const openCompareModal = () => {
        setDraftComparePeriods(comparePeriods.map((p) => ({ ...p })));
        setIsCompareModalOpen(true);
    };

    const addDraftPeriod = () => {
        const idx = draftComparePeriods.length + 1;
        setDraftComparePeriods((prev) => [
            ...prev,
            {
                id: `p_${Date.now()}_${idx}`,
                label: `Period ${idx}`,
                start: '2026-01-01',
                end: '2026-12-31',
            },
        ]);
    };

    const removeDraftPeriod = (id: string) => {
        setDraftComparePeriods((prev) => (prev.length > 2 ? prev.filter((p) => p.id !== id) : prev));
    };

    const updateDraftPeriod = (id: string, field: 'label' | 'start' | 'end', value: string) => {
        setDraftComparePeriods((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
    };

    const deltaCount =
        isCompareActive && periodsResult.length >= 2
            ? periodsResult[periodsResult.length - 1].data.total_count - periodsResult[0].data.total_count
            : null;

    const compareSummaryLabel =
        comparePeriods.length > 2
            ? `${comparePeriods.length} Periods`
            : comparePeriods.map((p) => p.label).join(' vs ');

    const buildMapPdfUrl = (preview = false) => {
        const params = new URLSearchParams({
            agency: pdfAgency,
            title: pdfTitle,
            subtitle: pdfSubtitle,
            orientation: pdfOrientation,
            prepared_by: pdfPreparedBy,
            prepared_by_title: pdfPreparedByTitle,
            reviewed_by: pdfReviewedBy,
            reviewed_by_title: pdfReviewedByTitle,
            approved_by: pdfApprovedBy,
            approved_by_title: pdfApprovedByTitle,
        });
        if (selectedBarangays.length > 0) params.set('barangays', selectedBarangays.join(','));
        if (selectedCategories.length > 0) params.set('categories', selectedCategories.join(','));
        if (selectedCommodities.length > 0) params.set('commodities', selectedCommodities.join(','));
        if (selectedVarieties.length > 0) params.set('varieties', selectedVarieties.join(','));

        if (isCompareActive && comparePeriods.length >= 2) {
            params.set('periods', JSON.stringify(comparePeriods.map(({ label, start, end }) => ({ label, start, end }))));
            params.set('date_start', comparePeriods[0].start);
            params.set('date_end', comparePeriods[0].end);
            params.set('compare_start', comparePeriods[1].start);
            params.set('compare_end', comparePeriods[1].end);
            params.set('period_a_label', comparePeriods[0].label);
            params.set('period_b_label', comparePeriods[1].label);
        } else if (dateStart && dateEnd) {
            params.set('date_start', dateStart);
            params.set('date_end', dateEnd);
            params.set('period_a_label', `${dateStart} to ${dateEnd}`);
        }
        if (preview) params.set('preview', '1');

        return `/dashboard/commodities-map/pdf?${params.toString()}`;
    };

    const currentMapPdfPreviewUrl = useMemo(
        () => buildMapPdfUrl(true),
        [
            pdfAgency,
            pdfTitle,
            pdfSubtitle,
            pdfOrientation,
            pdfPreparedBy,
            pdfPreparedByTitle,
            pdfReviewedBy,
            pdfReviewedByTitle,
            pdfApprovedBy,
            pdfApprovedByTitle,
            selectedBarangays.join(','),
            selectedCategories.join(','),
            selectedCommodities.join(','),
            selectedVarieties.join(','),
            dateStart,
            dateEnd,
            isCompareActive,
            comparePeriods,
        ],
    );

    useEffect(() => {
        if (!isPdfModalOpen) return;
        const timer = setTimeout(() => {
            setDebouncedPdfPreviewUrl(currentMapPdfPreviewUrl);
        }, 450);
        return () => clearTimeout(timer);
    }, [isPdfModalOpen, currentMapPdfPreviewUrl]);

    const renderFilterSidebar = () => (
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/50">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-2 dark:border-slate-800">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#003725] dark:text-emerald-400">
                    <Filter className="h-3.5 w-3.5" />
                    Map Filters
                </div>
                {hasActiveFilters && (
                    <button
                        type="button"
                        onClick={resetAllFilters}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600 hover:underline"
                    >
                        <RotateCcw className="h-3 w-3" />
                        Reset
                    </button>
                )}
            </div>

            <MultiSelectDropdown
                label="Barangay"
                placeholder="All Barangays"
                options={filtersMeta.barangays.map((b) => ({ value: b, label: b }))}
                selected={selectedBarangays}
                onChange={setSelectedBarangays}
            />

            <MultiSelectDropdown
                label="Categories"
                placeholder="All Categories"
                options={filtersMeta.categories.map((c) => ({ value: String(c.id), label: c.name }))}
                selected={selectedCategories}
                onChange={(next) => {
                    setSelectedCategories(next);
                    setSelectedCommodities([]);
                    setSelectedVarieties([]);
                }}
            />

            <MultiSelectDropdown
                label="Commodity"
                placeholder="All Commodities"
                options={availableCommodities.map((c) => ({ value: String(c.id), label: c.name }))}
                selected={selectedCommodities}
                onChange={(next) => {
                    setSelectedCommodities(next);
                    setSelectedVarieties([]);
                }}
            />

            <MultiSelectDropdown
                label="Varieties"
                placeholder="All Varieties"
                options={availableVarieties.map((v) => ({ value: String(v.id), label: v.name }))}
                selected={selectedVarieties}
                onChange={setSelectedVarieties}
            />

            {/* Live Summary Box */}
            <div className="mt-auto rounded-lg border border-emerald-200/70 bg-emerald-50/60 p-3 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/30">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#003725] dark:text-emerald-400">
                    {isCompareActive ? 'Comparison Summary' : 'Filtered Summary'}
                </p>
                {isCompareActive ? (
                    <div className="mt-1.5 space-y-1 text-[11px]">
                        {periodsResult.map((p) => (
                            <div key={p.label} className="flex justify-between gap-2">
                                <span className="truncate text-slate-600 dark:text-slate-400">{p.label}:</span>
                                <span className="font-bold">{p.data.total_count.toLocaleString()}</span>
                            </div>
                        ))}
                        {deltaCount !== null && (
                            <div className="flex justify-between border-t border-emerald-200/70 pt-1">
                                <span className="text-slate-600 dark:text-slate-400">Net Change:</span>
                                <span
                                    className={cn(
                                        'font-bold',
                                        deltaCount > 0 ? 'text-emerald-700' : deltaCount < 0 ? 'text-rose-600' : 'text-slate-600',
                                    )}
                                >
                                    {deltaCount > 0 ? `+${deltaCount}` : deltaCount}
                                </span>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="mt-1.5 grid grid-cols-2 gap-2 text-[11px]">
                        <div>
                            <p className="text-slate-500">Parcels</p>
                            <p className="text-sm font-bold text-[#003725] dark:text-emerald-300">
                                {primaryData?.total_count.toLocaleString() ?? 0}
                            </p>
                        </div>
                        <div>
                            <p className="text-slate-500">Active Brgys</p>
                            <p className="text-sm font-bold text-[#003725] dark:text-emerald-300">
                                {primaryData?.active_barangays ?? 0}
                            </p>
                        </div>
                        <div className="col-span-2">
                            <p className="text-slate-500">Total Area</p>
                            <p className="text-sm font-bold text-[#003725] dark:text-emerald-300">
                                {(primaryData?.total_area ?? 0).toLocaleString()} ha
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );

    const renderMapArea = (fullMode = false) => {
        const heightClass = fullMode ? 'h-[calc(100vh-195px)] min-h-[380px]' : 'h-[430px]';
        if (isCompareActive && periodsResult.length >= 2) {
            return (
                <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                    {periodsResult.map((p, idx) => (
                        <DigosChoroplethPane
                            key={`${p.label}-${idx}`}
                            geoJsonData={geoJsonData}
                            leafletMods={leafletMods}
                            data={p.data}
                            title={`Period ${idx + 1}: ${p.label}`}
                            subtitle={`${p.start} → ${p.end}`}
                            heightClass={periodsResult.length > 2 ? 'h-[340px]' : heightClass}
                            highlightBarangays={selectedBarangays}
                        />
                    ))}
                </div>
            );
        }

        return (
            <DigosChoroplethPane
                geoJsonData={geoJsonData}
                leafletMods={leafletMods}
                data={primaryData}
                heightClass={heightClass}
                highlightBarangays={selectedBarangays}
            />
        );
    };

    return (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-card">
            {/* Top Bar: Title + Date Range Modal Trigger + Compare Periods + Full View */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-[#003725] dark:bg-emerald-950/60 dark:text-emerald-400">
                        <MapPin className="h-4.5 w-4.5" />
                    </div>
                    <div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                            Digos City Commodity Distribution Map
                        </h3>
                        <p className="text-xs text-muted-foreground">
                            Interactive geospatial view across barangays with category, commodity, variety, and period comparison filters.
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {/* Date Range Modal Trigger */}
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                            setDraftDateStart(dateStart);
                            setDraftDateEnd(dateEnd);
                            setIsDateModalOpen(true);
                        }}
                        className={cn(
                            'h-8 gap-1.5 text-xs',
                            dateStart && dateEnd && !isCompareActive
                                ? 'border-[#003725] bg-emerald-50/70 text-[#003725]'
                                : '',
                        )}
                    >
                        <Calendar className="h-3.5 w-3.5" />
                        {dateStart && dateEnd && !isCompareActive
                            ? `${dateStart} → ${dateEnd}`
                            : 'Date Range'}
                    </Button>

                    {/* Compare Periods Button */}
                    <Button
                        type="button"
                        variant={isCompareActive ? 'default' : 'outline'}
                        size="sm"
                        onClick={openCompareModal}
                        className={cn(
                            'h-8 gap-1.5 text-xs',
                            isCompareActive
                                ? 'bg-[#003725] text-white hover:bg-[#004d34]'
                                : 'border-[#003725]/30 text-[#003725] hover:bg-emerald-50 dark:text-emerald-400',
                        )}
                    >
                        <GitCompareArrows className="h-3.5 w-3.5" />
                        {isCompareActive ? `Comparing: ${compareSummaryLabel}` : 'Compare Periods'}
                    </Button>

                    {isCompareActive && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setIsCompareActive(false)}
                            className="h-8 px-2 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        >
                            Exit Compare
                        </Button>
                    )}

                    {/* Full View Button */}
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setIsFullViewOpen(true)}
                        className="h-8 gap-1.5 text-xs"
                    >
                        <Maximize2 className="h-3.5 w-3.5" />
                        Full View
                    </Button>

                    {/* Download Map Report PDF Button */}
                    <Button
                        type="button"
                        size="sm"
                        onClick={() => setIsPdfModalOpen(true)}
                        className="h-8 gap-1.5 bg-[#003725] text-xs text-white hover:bg-[#004d34]"
                    >
                        <Download className="h-3.5 w-3.5" />
                        Download PDF
                    </Button>
                </div>
            </div>

            {/* Main Split: Side Filters + Map(s) */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_1fr]">
                {renderFilterSidebar()}
                <div className="relative">
                    {isLoading && (
                        <div className="pointer-events-none absolute right-3 top-3 z-[450] rounded-md bg-[#003725]/90 px-2.5 py-1 text-[11px] font-medium text-white shadow">
                            Updating map…
                        </div>
                    )}
                    {renderMapArea(false)}
                </div>
            </div>

            {/* Compact Date Range Modal */}
            <Dialog open={isDateModalOpen} onOpenChange={setIsDateModalOpen}>
                <DialogPortal>
                    <DialogOverlay className="bg-black/50 backdrop-blur-[1px]" />
                    <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-[60] w-[92vw] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-2xl border bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between bg-[#003725] px-4 py-3 text-white">
                            <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-[#b2da80]" />
                                <DialogPrimitive.Title className="text-sm font-bold">
                                    Select Date Range
                                </DialogPrimitive.Title>
                            </div>
                            <DialogPrimitive.Close className="rounded-full p-1 text-white/80 hover:bg-white/15">
                                <X className="h-4 w-4" />
                            </DialogPrimitive.Close>
                        </div>

                        <div className="space-y-3 p-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label className="text-xs">From Date</Label>
                                    <Input
                                        type="date"
                                        value={draftDateStart}
                                        onChange={(e) => setDraftDateStart(e.target.value)}
                                        className="mt-1 h-8 text-xs"
                                    />
                                </div>
                                <div>
                                    <Label className="text-xs">To Date</Label>
                                    <Input
                                        type="date"
                                        value={draftDateEnd}
                                        onChange={(e) => setDraftDateEnd(e.target.value)}
                                        className="mt-1 h-8 text-xs"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-wrap gap-1.5 pt-1">
                                {[
                                    { label: 'Year 2026', s: '2026-01-01', e: '2026-12-31' },
                                    { label: 'Year 2025', s: '2025-01-01', e: '2025-12-31' },
                                    { label: 'All Dates', s: '', e: '' },
                                ].map((p) => (
                                    <button
                                        key={p.label}
                                        type="button"
                                        onClick={() => {
                                            setDraftDateStart(p.s);
                                            setDraftDateEnd(p.e);
                                        }}
                                        className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                                    >
                                        {p.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 border-t bg-slate-50 px-4 py-2.5 dark:bg-slate-950/60">
                            <Button variant="outline" size="sm" onClick={() => setIsDateModalOpen(false)}>
                                Cancel
                            </Button>
                            <Button
                                size="sm"
                                onClick={applyDateModal}
                                className="bg-[#003725] text-white hover:bg-[#004d34]"
                            >
                                Apply Range
                            </Button>
                        </div>
                    </DialogPrimitive.Content>
                </DialogPortal>
            </Dialog>

            {/* Dynamic N-Period Compare Modal */}
            <Dialog open={isCompareModalOpen} onOpenChange={setIsCompareModalOpen}>
                <DialogPortal>
                    <DialogOverlay className="bg-black/50 backdrop-blur-[1px]" />
                    <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-[60] flex max-h-[86vh] w-[94vw] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between bg-[#003725] px-4 py-3 text-white">
                            <div className="flex items-center gap-2">
                                <GitCompareArrows className="h-4 w-4 text-[#b2da80]" />
                                <DialogPrimitive.Title className="text-sm font-bold">
                                    Compare Multiple Periods
                                </DialogPrimitive.Title>
                            </div>
                            <DialogPrimitive.Close className="rounded-full p-1 text-white/80 hover:bg-white/15">
                                <X className="h-4 w-4" />
                            </DialogPrimitive.Close>
                        </div>

                        <div className="flex-1 overflow-y-auto space-y-3 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                                    Quick Presets:
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setDraftComparePeriods([
                                                { id: 'y24', label: 'Year 2024', start: '2024-01-01', end: '2024-12-31' },
                                                { id: 'y25', label: 'Year 2025', start: '2025-01-01', end: '2025-12-31' },
                                                { id: 'y26', label: 'Year 2026', start: '2026-01-01', end: '2026-12-31' },
                                            ])
                                        }
                                        className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium hover:bg-slate-100 dark:border-slate-700"
                                    >
                                        3 Years (2024–2026)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setDraftComparePeriods([
                                                { id: 'q1', label: 'Q1 2026', start: '2026-01-01', end: '2026-03-31' },
                                                { id: 'q2', label: 'Q2 2026', start: '2026-04-01', end: '2026-06-30' },
                                                { id: 'q3', label: 'Q3 2026', start: '2026-07-01', end: '2026-09-30' },
                                                { id: 'q4', label: 'Q4 2026', start: '2026-10-01', end: '2026-12-31' },
                                            ])
                                        }
                                        className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium hover:bg-slate-100 dark:border-slate-700"
                                    >
                                        Q1–Q4 2026
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-2.5">
                                {draftComparePeriods.map((p, idx) => (
                                    <div key={p.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                                        <div className="mb-2 flex items-center justify-between gap-2">
                                            <Input
                                                value={p.label}
                                                onChange={(e) => updateDraftPeriod(p.id, 'label', e.target.value)}
                                                placeholder={`Period ${idx + 1} label`}
                                                className="h-7 text-xs font-semibold"
                                            />
                                            {draftComparePeriods.length > 2 && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeDraftPeriod(p.id)}
                                                    className="rounded-md p-1 text-rose-600 hover:bg-rose-50"
                                                    title="Remove period"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </button>
                                            )}
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                            <div>
                                                <Label className="text-[10px]">From</Label>
                                                <Input
                                                    type="date"
                                                    value={p.start}
                                                    onChange={(e) => updateDraftPeriod(p.id, 'start', e.target.value)}
                                                    className="mt-0.5 h-8 text-xs"
                                                />
                                            </div>
                                            <div>
                                                <Label className="text-[10px]">To</Label>
                                                <Input
                                                    type="date"
                                                    value={p.end}
                                                    onChange={(e) => updateDraftPeriod(p.id, 'end', e.target.value)}
                                                    className="mt-0.5 h-8 text-xs"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={addDraftPeriod}
                                className="w-full gap-1.5 border-dashed border-[#003725]/40 text-xs text-[#003725] hover:bg-emerald-50"
                            >
                                <Plus className="h-3.5 w-3.5" />
                                Add Another Period
                            </Button>
                        </div>

                        <div className="flex justify-end gap-2 border-t bg-slate-50 px-4 py-2.5 dark:bg-slate-950/60">
                            <Button variant="outline" size="sm" onClick={() => setIsCompareModalOpen(false)}>
                                Cancel
                            </Button>
                            <Button
                                size="sm"
                                onClick={applyCompareModal}
                                className="bg-[#003725] text-white hover:bg-[#004d34]"
                            >
                                Compare {draftComparePeriods.length} Periods
                            </Button>
                        </div>
                    </DialogPrimitive.Content>
                </DialogPortal>
            </Dialog>

            {/* Full View Map Modal */}
            <Dialog open={isFullViewOpen} onOpenChange={setIsFullViewOpen}>
                <DialogPortal>
                    <DialogOverlay className="bg-black/75 backdrop-blur-xs" />
                    <DialogPrimitive.Content className="fixed inset-3 z-50 flex flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl">
                        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#003725] px-5 py-3 text-white">
                            <div className="flex items-center gap-2.5">
                                <MapPin className="h-4 w-4 text-[#b2da80]" />
                                <div>
                                    <DialogPrimitive.Title className="text-sm font-bold">
                                        Digos City Commodity Distribution — Full View
                                    </DialogPrimitive.Title>
                                    <p className="text-[11px] text-white/75">
                                        {isCompareActive
                                            ? `Comparing ${compareSummaryLabel}`
                                            : dateStart && dateEnd
                                              ? `${dateStart} → ${dateEnd}`
                                              : 'All Recorded Dates'}
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => {
                                        setDraftDateStart(dateStart);
                                        setDraftDateEnd(dateEnd);
                                        setIsDateModalOpen(true);
                                    }}
                                    className="h-8 gap-1.5 bg-white/15 text-xs text-white hover:bg-white/25"
                                >
                                    <Calendar className="h-3.5 w-3.5" />
                                    {dateStart && dateEnd && !isCompareActive ? `${dateStart} → ${dateEnd}` : 'Date Range'}
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => setIsCompareModalOpen(true)}
                                    className="h-8 gap-1.5 bg-white/15 text-xs text-white hover:bg-white/25"
                                >
                                    <GitCompareArrows className="h-3.5 w-3.5" />
                                    {isCompareActive ? 'Change Compare' : 'Compare Periods'}
                                </Button>
                                {isCompareActive && (
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="secondary"
                                        onClick={() => setIsCompareActive(false)}
                                        className="h-8 bg-rose-500/80 px-2.5 text-xs text-white hover:bg-rose-500"
                                    >
                                        Exit Compare
                                    </Button>
                                )}
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={() => setIsPdfModalOpen(true)}
                                    className="h-8 gap-1.5 bg-[#82b03a] text-xs font-semibold text-white hover:bg-[#6f9a2f]"
                                >
                                    <Download className="h-3.5 w-3.5" />
                                    Download PDF
                                </Button>
                                <button
                                    type="button"
                                    onClick={() => setIsFullViewOpen(false)}
                                    className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
                                    aria-label="Close full view"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        <div className="grid flex-1 min-h-0 grid-cols-1 gap-4 overflow-y-auto p-4 lg:grid-cols-[270px_1fr]">
                            {renderFilterSidebar()}
                            <div>{renderMapArea(true)}</div>
                        </div>
                    </DialogPrimitive.Content>
                </DialogPortal>
            </Dialog>

            {/* Map Report PDF Configurator + Live Side-by-Side Preview Modal */}
            <Dialog open={isPdfModalOpen} onOpenChange={setIsPdfModalOpen}>
                <DialogPortal>
                    <DialogOverlay className="bg-black/55 backdrop-blur-[1px]" />
                    <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-[60] flex h-[88vh] w-[96vw] max-w-6xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between border-b bg-gradient-to-r from-[#003725] to-[#155e3b] px-5 py-3.5 text-white">
                            <div className="flex items-center gap-2.5">
                                <FileText className="h-5 w-5 text-[#b2da80]" />
                                <div>
                                    <DialogPrimitive.Title className="text-sm font-bold">
                                        Configure Digos City Commodity Map PDF Report
                                    </DialogPrimitive.Title>
                                    <DialogPrimitive.Description className="text-[11px] text-[#b2da80]">
                                        Includes all currently selected map filters, date range / comparison, custom heading, and signatories
                                    </DialogPrimitive.Description>
                                </div>
                            </div>
                            <DialogPrimitive.Close className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20">
                                <X className="h-4 w-4" />
                            </DialogPrimitive.Close>
                        </div>

                        <div className="grid flex-1 min-h-0 grid-cols-1 lg:grid-cols-[400px_1fr]">
                            {/* Left Pane: Configuration */}
                            <div className="overflow-y-auto border-b p-5 space-y-4 lg:border-b-0 lg:border-r">
                                {/* Active Filters Badge Summary */}
                                <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/60 p-3 text-[11px] dark:border-emerald-900/50 dark:bg-emerald-950/30">
                                    <p className="mb-1 font-bold uppercase text-[#003725] dark:text-emerald-400">
                                        Active Map Filters Included
                                    </p>
                                    <div className="space-y-0.5 text-slate-700 dark:text-slate-300">
                                        <div><strong>Barangays:</strong> {selectedBarangays.length > 0 ? `${selectedBarangays.length} selected` : 'All'}</div>
                                        <div><strong>Categories:</strong> {selectedCategories.length > 0 ? `${selectedCategories.length} selected` : 'All'}</div>
                                        <div><strong>Commodities:</strong> {selectedCommodities.length > 0 ? `${selectedCommodities.length} selected` : 'All'}</div>
                                        <div><strong>Varieties:</strong> {selectedVarieties.length > 0 ? `${selectedVarieties.length} selected` : 'All'}</div>
                                        <div>
                                            <strong>Period:</strong>{' '}
                                            {isCompareActive
                                                ? compareSummaryLabel
                                                : dateStart && dateEnd
                                                  ? `${dateStart} → ${dateEnd}`
                                                  : 'All Recorded Dates'}
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div>
                                        <Label className="text-xs">Office / Agency Name</Label>
                                        <Input value={pdfAgency} onChange={(e) => setPdfAgency(e.target.value)} className="mt-1 h-8 text-xs" />
                                    </div>
                                    <div>
                                        <Label className="text-xs">Page Layout</Label>
                                        <div className="mt-1 grid grid-cols-2 gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setPdfOrientation('portrait')}
                                                className={cn(
                                                    'rounded-lg border py-1.5 text-xs font-semibold',
                                                    pdfOrientation === 'portrait' ? 'border-[#003725] bg-[#003725] text-white' : 'border-slate-200',
                                                )}
                                            >
                                                Portrait
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setPdfOrientation('landscape')}
                                                className={cn(
                                                    'rounded-lg border py-1.5 text-xs font-semibold',
                                                    pdfOrientation === 'landscape' ? 'border-[#003725] bg-[#003725] text-white' : 'border-slate-200',
                                                )}
                                            >
                                                Landscape
                                            </button>
                                        </div>
                                    </div>
                                    <div className="sm:col-span-2">
                                        <Label className="text-xs">Report Title</Label>
                                        <Input value={pdfTitle} onChange={(e) => setPdfTitle(e.target.value)} className="mt-1 h-8 text-xs" />
                                    </div>
                                    <div className="sm:col-span-2">
                                        <Label className="text-xs">Report Subtitle</Label>
                                        <Input value={pdfSubtitle} onChange={(e) => setPdfSubtitle(e.target.value)} className="mt-1 h-8 text-xs" />
                                    </div>
                                </div>

                                <div className="border-t pt-3 space-y-2">
                                    <Label className="text-xs font-bold uppercase text-[#003725]">Signatories</Label>
                                    <div className="grid grid-cols-2 gap-2">
                                        <div>
                                            <Label className="text-[11px]">Prepared By</Label>
                                            <Input value={pdfPreparedBy} onChange={(e) => setPdfPreparedBy(e.target.value)} className="mt-0.5 h-8 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-[11px]">Title / Role</Label>
                                            <Input value={pdfPreparedByTitle} onChange={(e) => setPdfPreparedByTitle(e.target.value)} className="mt-0.5 h-8 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-[11px]">Reviewed By</Label>
                                            <Input value={pdfReviewedBy} onChange={(e) => setPdfReviewedBy(e.target.value)} className="mt-0.5 h-8 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-[11px]">Title / Role</Label>
                                            <Input value={pdfReviewedByTitle} onChange={(e) => setPdfReviewedByTitle(e.target.value)} className="mt-0.5 h-8 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-[11px]">Approved By</Label>
                                            <Input value={pdfApprovedBy} onChange={(e) => setPdfApprovedBy(e.target.value)} className="mt-0.5 h-8 text-xs" />
                                        </div>
                                        <div>
                                            <Label className="text-[11px]">Title / Role</Label>
                                            <Input value={pdfApprovedByTitle} onChange={(e) => setPdfApprovedByTitle(e.target.value)} className="mt-0.5 h-8 text-xs" />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Right Pane: Live PDF Preview */}
                            <div className="flex min-h-[340px] flex-col bg-slate-800 lg:min-h-0">
                                <div className="flex items-center justify-between border-b border-slate-700 bg-slate-900 px-3.5 py-2 text-xs text-slate-200">
                                    <div className="flex items-center gap-2">
                                        <Eye className="h-3.5 w-3.5 text-[#b2da80]" />
                                        <span className="font-semibold">Live PDF Preview</span>
                                        <span className="text-[11px] text-slate-400">
                                            ({pdfOrientation === 'landscape' ? 'Landscape' : 'Portrait'})
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="ghost"
                                            onClick={() => setIsFullPdfPreviewOpen(true)}
                                            className="h-7 gap-1 px-2 text-[11px] text-slate-200 hover:bg-slate-800 hover:text-white"
                                        >
                                            <Maximize2 className="h-3 w-3" />
                                            Full Mode
                                        </Button>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="ghost"
                                            onClick={() => window.open(currentMapPdfPreviewUrl, '_blank', 'noopener,noreferrer')}
                                            className="h-7 gap-1 px-2 text-[11px] text-slate-200 hover:bg-slate-800 hover:text-white"
                                        >
                                            <ExternalLink className="h-3 w-3" />
                                            New Tab
                                        </Button>
                                    </div>
                                </div>
                                <div className="flex-1 bg-slate-800">
                                    {debouncedPdfPreviewUrl ? (
                                        <iframe
                                            src={debouncedPdfPreviewUrl}
                                            title="Live Commodity Map PDF Preview"
                                            className="h-full w-full border-0"
                                        />
                                    ) : (
                                        <div className="flex h-full items-center justify-center text-xs text-slate-400">
                                            Loading PDF preview…
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-slate-50 px-5 py-3 dark:bg-slate-950/60">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setIsFullPdfPreviewOpen(true)}
                                className="gap-1.5 border-[#003725]/30 text-[#003725] hover:bg-emerald-50 dark:text-emerald-400"
                            >
                                <Maximize2 className="h-3.5 w-3.5" />
                                Full PDF Preview
                            </Button>
                            <div className="flex items-center gap-2">
                                <Button variant="outline" size="sm" onClick={() => setIsPdfModalOpen(false)}>
                                    Cancel
                                </Button>
                                <Button
                                    size="sm"
                                    onClick={() => window.open(buildMapPdfUrl(false), '_blank', 'noopener,noreferrer')}
                                    className="gap-1.5 bg-[#003725] text-white hover:bg-[#004d34]"
                                >
                                    <Download className="h-3.5 w-3.5" />
                                    Download PDF
                                </Button>
                            </div>
                        </div>
                    </DialogPrimitive.Content>
                </DialogPortal>
            </Dialog>

            {/* Full-Screen PDF Preview Modal */}
            <Dialog open={isFullPdfPreviewOpen} onOpenChange={setIsFullPdfPreviewOpen}>
                <DialogPortal>
                    <DialogOverlay className="bg-black/75 backdrop-blur-xs" />
                    <DialogPrimitive.Content className="fixed inset-3 z-50 flex flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl">
                        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#003725] px-5 py-3 text-white">
                            <div className="flex items-center gap-2.5">
                                <Eye className="h-4 w-4 text-[#b2da80]" />
                                <div>
                                    <DialogPrimitive.Title className="text-sm font-bold leading-tight">
                                        Full PDF Preview — {pdfTitle}
                                    </DialogPrimitive.Title>
                                    <p className="text-[11px] text-white/75">
                                        {pdfOrientation === 'landscape' ? 'Landscape' : 'Portrait'} · Filtered Digos City Map Report
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => window.open(currentMapPdfPreviewUrl, '_blank', 'noopener,noreferrer')}
                                    className="h-8 gap-1.5 bg-white/15 text-xs text-white hover:bg-white/25"
                                >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                    New Tab
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={() => window.open(buildMapPdfUrl(false), '_blank', 'noopener,noreferrer')}
                                    className="h-8 gap-1.5 bg-[#82b03a] text-xs font-semibold text-white hover:bg-[#6f9a2f]"
                                >
                                    <Download className="h-3.5 w-3.5" />
                                    Download PDF
                                </Button>
                                <button
                                    type="button"
                                    onClick={() => setIsFullPdfPreviewOpen(false)}
                                    className="ml-1 rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
                                    aria-label="Close full preview"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        <div className="flex-1 bg-slate-800">
                            {isFullPdfPreviewOpen && (
                                <iframe
                                    src={currentMapPdfPreviewUrl}
                                    title="Full Commodity Map PDF Preview"
                                    className="h-full w-full border-0"
                                />
                            )}
                        </div>
                    </DialogPrimitive.Content>
                </DialogPortal>
            </Dialog>
        </div>
    );
}
