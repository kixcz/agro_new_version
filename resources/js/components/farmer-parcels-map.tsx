import { useEffect, useMemo, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Layers, LocateFixed, MapPin, X } from 'lucide-react';

export interface MapMarkerPoint {
    id: string;
    kind: 'farm' | 'parcel';
    label: string;
    code?: string | null;
    farmFid: string;
    location: string;
    areaHa?: number;
    latitude: number;
    longitude: number;
    photos: string[];
}

interface FarmerParcelsMapProps {
    farms: any[];
    heightClassName?: string;
    placementMode?: 'idle' | 'farm' | 'parcel';
    onMapClick?: (lat: number, lng: number) => void;
    onCancelPlacement?: () => void;
    draftPin?: { lat: number; lng: number; kind: 'farm' | 'parcel' } | null;
}

const DIGOS_CENTER: [number, number] = [6.7497, 125.3572];

function toCoord(val: unknown): number | null {
    if (val === null || val === undefined || val === '') return null;
    const n = Number(val);
    return Number.isFinite(n) ? n : null;
}

function escapeHtml(text: string): string {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function normalizePhotoUrl(path: string): string {
    if (path.startsWith('http') || path.startsWith('/storage/')) return path;
    return `/storage/${path}`;
}

export function collectEntityPhotos(entity: any): string[] {
    const out: string[] = [];
    if (Array.isArray(entity?.photos)) {
        for (const p of entity.photos) {
            if (typeof p === 'string' && p.trim() !== '' && !out.includes(p)) {
                out.push(p);
            }
        }
    }
    if (typeof entity?.photo_path === 'string' && entity.photo_path.trim() !== '' && !out.includes(entity.photo_path)) {
        out.unshift(entity.photo_path);
    }
    return out;
}

export function FarmerParcelsMap({
    farms,
    heightClassName = 'h-[340px]',
    placementMode = 'idle',
    onMapClick,
    onCancelPlacement,
    draftPin = null,
}: FarmerParcelsMapProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapInstanceRef = useRef<any>(null);
    const markersGroupRef = useRef<any>(null);
    const onMapClickRef = useRef(onMapClick);
    const placementModeRef = useRef(placementMode);
    const [mapStyle, setMapStyle] = useState<'street' | 'satellite'>('street');

    useEffect(() => {
        onMapClickRef.current = onMapClick;
    }, [onMapClick]);

    useEffect(() => {
        placementModeRef.current = placementMode;
        if (containerRef.current) {
            containerRef.current.style.cursor = placementMode !== 'idle' ? 'crosshair' : '';
        }
    }, [placementMode]);

    const { points, farmMarkerCount, parcelMarkerCount, totalParcels } = useMemo(() => {
        const list: MapMarkerPoint[] = [];
        let fMarkers = 0;
        let pMarkers = 0;
        let parcelTotal = 0;

        for (const farm of farms || []) {
            const farmFid = farm.fid || `FARM-${farm.id}`;
            const farmLat = toCoord(farm.latitude);
            const farmLng = toCoord(farm.longitude);
            const farmPhotos = collectEntityPhotos(farm);
            const parcels = farm.farm_parcels || farm.farmParcels || [];

            if (farmLat !== null && farmLng !== null) {
                fMarkers += 1;
                list.push({
                    id: `farm-${farm.id}`,
                    kind: 'farm',
                    label: `Farm ${farmFid}`,
                    code: farmFid,
                    farmFid,
                    location: farm.location || 'Digos City',
                    latitude: farmLat,
                    longitude: farmLng,
                    photos: farmPhotos,
                });
            }

            parcels.forEach((p: any, idx: number) => {
                parcelTotal += 1;
                const lat = toCoord(p.latitude);
                const lng = toCoord(p.longitude);
                if (lat !== null && lng !== null) {
                    pMarkers += 1;
                    const loc = [p.location, p.barangay, p.city_municipality].filter(Boolean).join(', ');
                    const pPhotos = collectEntityPhotos(p);
                    list.push({
                        id: `parcel-${p.id ?? `${farm.id}-${idx}`}`,
                        kind: 'parcel',
                        label: p.parcel_number || `Parcel #${idx + 1}`,
                        code: p.fpid,
                        farmFid,
                        location: loc || farm.location || 'Digos City',
                        areaHa: Number(p.total_farm_area ?? p.parcel_size ?? 0) || 0,
                        latitude: lat,
                        longitude: lng,
                        photos: pPhotos.length > 0 ? pPhotos : farmPhotos,
                    });
                }
            });
        }

        return {
            points: list,
            farmMarkerCount: fMarkers,
            parcelMarkerCount: pMarkers,
            totalParcels: parcelTotal,
        };
    }, [farms]);

    const fitAllMarkers = () => {
        const map = mapInstanceRef.current;
        const group = markersGroupRef.current;
        if (!map) return;

        if (group && points.length > 1) {
            const bounds = group.getBounds();
            if (bounds.isValid()) {
                map.fitBounds(bounds, { padding: [40, 40], maxZoom: 16 });
                return;
            }
        }
        if (points.length === 1) {
            map.setView([points[0].latitude, points[0].longitude], 15);
            return;
        }
        map.setView(DIGOS_CENTER, 12);
    };

    useEffect(() => {
        let cancelled = false;

        async function initMap() {
            if (!containerRef.current) return;
            const L = (await import('leaflet')).default;
            if (cancelled || !containerRef.current) return;

            if (mapInstanceRef.current) {
                mapInstanceRef.current.remove();
                mapInstanceRef.current = null;
            }

            const initialCenter: [number, number] = draftPin
                ? [draftPin.lat, draftPin.lng]
                : points.length > 0
                  ? [points[0].latitude, points[0].longitude]
                  : DIGOS_CENTER;

            const map = L.map(containerRef.current, {
                center: initialCenter,
                zoom: points.length === 1 || draftPin ? 15 : 12,
                zoomControl: true,
                scrollWheelZoom: false,
            });

            mapInstanceRef.current = map;

            const tileUrl =
                mapStyle === 'satellite'
                    ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
                    : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

            L.tileLayer(tileUrl, {
                attribution: mapStyle === 'satellite' ? 'Tiles &copy; Esri' : '&copy; OpenStreetMap contributors',
                maxZoom: 19,
            }).addTo(map);

            const group = L.featureGroup().addTo(map);
            markersGroupRef.current = group;

            let parcelIdx = 0;
            points.forEach((pt) => {
                const isFarm = pt.kind === 'farm';
                if (!isFarm) parcelIdx += 1;

                const icon = L.divIcon({
                    className: isFarm ? 'agro-farm-pin' : 'agro-parcel-pin',
                    html: isFarm
                        ? `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:10px;background:#2563eb;color:#ffffff;border:2.5px solid #ffffff;box-shadow:0 3px 10px rgba(0,0,0,0.32);font-size:11px;font-weight:800;">F</div>`
                        : `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9999px;background:#047857;color:#ffffff;border:2.5px solid #ffffff;box-shadow:0 3px 10px rgba(0,0,0,0.3);font-size:11px;font-weight:700;">${parcelIdx}</div>`,
                    iconSize: isFarm ? [30, 30] : [28, 28],
                    iconAnchor: isFarm ? [15, 15] : [14, 14],
                    popupAnchor: [0, -14],
                });

                const coverUrl = pt.photos.length > 0 ? normalizePhotoUrl(pt.photos[0]) : null;
                const extraCount = pt.photos.length > 1 ? pt.photos.length - 1 : 0;

                // Rich Hover Tooltip with Photo Preview
                const hoverHtml = `
                    <div style="width:190px;font-family:inherit;line-height:1.35;">
                        ${
                            coverUrl
                                ? `<div style="position:relative;width:100%;height:96px;border-radius:8px;overflow:hidden;margin-bottom:6px;background:#f1f5f9;">
                                        <img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(pt.label)}" style="width:100%;height:100%;object-fit:cover;display:block;" />
                                        ${
                                            extraCount > 0
                                                ? `<span style="position:absolute;bottom:4px;right:4px;background:rgba(15,23,42,0.8);color:#fff;font-size:10px;font-weight:700;padding:1px 6px;border-radius:9999px;">+${extraCount} more</span>`
                                                : ''
                                        }
                                   </div>`
                                : ''
                        }
                        <div style="font-weight:700;font-size:12px;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(pt.label)}</div>
                        ${pt.code ? `<div style="font-family:monospace;font-size:10px;font-weight:600;color:${isFarm ? '#1d4ed8' : '#047857'};">${escapeHtml(pt.code)}</div>` : ''}
                        <div style="font-size:10px;color:#475569;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(pt.location)}</div>
                        ${pt.areaHa && pt.areaHa > 0 ? `<div style="font-size:10px;font-weight:600;color:#047857;margin-top:2px;">${pt.areaHa.toFixed(2)} ha</div>` : ''}
                    </div>
                `;

                // Click Popup with Full Photo Gallery Strip
                const galleryHtml =
                    pt.photos.length > 0
                        ? `<div style="display:grid;grid-template-columns:${pt.photos.length === 1 ? '1fr' : 'repeat(2, 1fr)'};gap:4px;margin-bottom:8px;">
                                ${pt.photos
                                    .slice(0, 4)
                                    .map((p, i) => {
                                        const url = escapeHtml(normalizePhotoUrl(p));
                                        const isLastWithMore = i === 3 && pt.photos.length > 4;
                                        return `<a href="${url}" target="_blank" rel="noopener noreferrer" style="position:relative;display:block;height:${pt.photos.length === 1 ? '115px' : '68px'};border-radius:6px;overflow:hidden;background:#f1f5f9;">
                                            <img src="${url}" alt="Photo ${i + 1}" style="width:100%;height:100%;object-fit:cover;display:block;" />
                                            ${
                                                isLastWithMore
                                                    ? `<span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(15,23,42,0.65);color:#fff;font-size:12px;font-weight:700;">+${pt.photos.length - 4}</span>`
                                                    : ''
                                            }
                                        </a>`;
                                    })
                                    .join('')}
                           </div>`
                        : '';

                const mapsUrl = `https://www.google.com/maps?q=${encodeURIComponent(`${pt.latitude},${pt.longitude}`)}`;
                const popupHtml = `
                    <div style="width:220px;font-family:inherit;line-height:1.4;">
                        ${galleryHtml}
                        <div style="display:inline-block;font-size:10px;font-weight:700;text-transform:uppercase;padding:1px 6px;border-radius:9999px;background:${isFarm ? '#dbeafe' : '#d1fae5'};color:${isFarm ? '#1d4ed8' : '#047857'};margin-bottom:4px;">
                            ${isFarm ? 'Farm' : 'Farm Parcel'}
                        </div>
                        <div style="font-weight:700;font-size:13px;color:#0f172a;">${escapeHtml(pt.label)}</div>
                        ${pt.code ? `<div style="font-family:monospace;font-size:11px;color:${isFarm ? '#1d4ed8' : '#047857'};font-weight:600;margin-top:2px;">${escapeHtml(pt.code)}</div>` : ''}
                        ${!isFarm ? `<div style="font-size:11px;color:#475569;margin-top:4px;"><strong>Farm:</strong> ${escapeHtml(pt.farmFid)}</div>` : ''}
                        <div style="font-size:11px;color:#475569;"><strong>Location:</strong> ${escapeHtml(pt.location)}</div>
                        ${pt.areaHa && pt.areaHa > 0 ? `<div style="font-size:11px;color:#475569;"><strong>Area:</strong> ${pt.areaHa.toFixed(2)} ha</div>` : ''}
                        <div style="font-family:monospace;font-size:10px;color:#64748b;margin-top:4px;">${pt.latitude.toFixed(5)}, ${pt.longitude.toFixed(5)}</div>
                        <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:6px;font-size:11px;font-weight:600;color:#047857;text-decoration:underline;">Open in Google Maps &rarr;</a>
                    </div>
                `;

                L.marker([pt.latitude, pt.longitude], { icon })
                    .bindTooltip(hoverHtml, {
                        direction: 'top',
                        offset: [0, -16],
                        opacity: 1,
                    })
                    .bindPopup(popupHtml, { maxWidth: 260 })
                    .addTo(group);
            });

            if (draftPin) {
                const draftIcon = L.divIcon({
                    className: 'agro-draft-pin',
                    html: `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:#f59e0b;color:#ffffff;border:2.5px solid #ffffff;box-shadow:0 0 0 4px rgba(245,158,11,0.35);font-size:12px;font-weight:800;">+</div>`,
                    iconSize: [30, 30],
                    iconAnchor: [15, 15],
                });
                L.marker([draftPin.lat, draftPin.lng], { icon: draftIcon })
                    .bindPopup(`<strong>New ${draftPin.kind === 'farm' ? 'Farm' : 'Parcel'} Pin</strong><br/>${draftPin.lat.toFixed(6)}, ${draftPin.lng.toFixed(6)}`)
                    .addTo(group);
            }

            if (points.length > 1 && !draftPin) {
                const bounds = group.getBounds();
                if (bounds.isValid()) {
                    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 16 });
                }
            }

            map.on('click', (e: any) => {
                if (placementModeRef.current !== 'idle' && onMapClickRef.current) {
                    onMapClickRef.current(
                        Number(e.latlng.lat.toFixed(6)),
                        Number(e.latlng.lng.toFixed(6)),
                    );
                }
            });

            setTimeout(() => {
                map.invalidateSize();
            }, 120);
        }

        initMap();

        return () => {
            cancelled = true;
            if (mapInstanceRef.current) {
                mapInstanceRef.current.remove();
                mapInstanceRef.current = null;
            }
        };
    }, [points, mapStyle, draftPin]);

    return (
        <div
            className={`relative overflow-hidden rounded-xl border bg-muted/20 transition-all ${
                placementMode !== 'idle'
                    ? 'border-amber-500 ring-2 ring-amber-500/30'
                    : 'border-border/80'
            }`}
        >
            <div ref={containerRef} className={`z-0 w-full ${heightClassName}`} />

            {/* Active Pin Placement Banner */}
            {placementMode !== 'idle' && (
                <div className="pointer-events-none absolute inset-x-3 top-2.5 z-[450] flex items-center justify-center">
                    <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-amber-400 bg-amber-50/95 px-3.5 py-1.5 text-xs font-semibold text-amber-900 shadow-md backdrop-blur-xs dark:border-amber-700 dark:bg-amber-950/95 dark:text-amber-100">
                        <Crosshair className="h-3.5 w-3.5 animate-pulse text-amber-600 dark:text-amber-400" aria-hidden="true" />
                        <span>
                            Click anywhere on the map to drop a new{' '}
                            <strong>{placementMode === 'farm' ? 'Farm' : 'Parcel'}</strong> marker
                        </span>
                        {onCancelPlacement && (
                            <button
                                type="button"
                                onClick={onCancelPlacement}
                                className="ml-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-amber-200/80 text-amber-900 hover:bg-amber-300 dark:bg-amber-800 dark:text-amber-100"
                                aria-label="Cancel pin placement"
                            >
                                <X className="h-3 w-3" />
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* Top-Right Controls */}
            {placementMode === 'idle' && (
                <div className="absolute right-2.5 top-2.5 z-[400] flex flex-wrap items-center justify-end gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-lg border border-border/80 bg-background/95 px-2.5 py-1 text-[11px] font-semibold text-foreground shadow-xs backdrop-blur-xs tabular-nums">
                        <MapPin className="h-3 w-3 text-primary" aria-hidden="true" />
                        {farmMarkerCount}F • {parcelMarkerCount}/{totalParcels}P
                    </span>
                    <button
                        type="button"
                        onClick={() => setMapStyle((prev) => (prev === 'street' ? 'satellite' : 'street'))}
                        title={mapStyle === 'street' ? 'Switch to Satellite view' : 'Switch to Street view'}
                        className="inline-flex h-7 items-center gap-1 rounded-lg border border-border/80 bg-background/95 px-2 text-[11px] font-semibold text-foreground shadow-xs backdrop-blur-xs transition-colors hover:bg-muted"
                    >
                        <Layers className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                        <span>{mapStyle === 'street' ? 'Satellite' : 'Street'}</span>
                    </button>
                    <button
                        type="button"
                        onClick={fitAllMarkers}
                        title="Fit all markers"
                        aria-label="Fit all markers"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border/80 bg-background/95 text-foreground shadow-xs backdrop-blur-xs transition-colors hover:bg-muted"
                    >
                        <LocateFixed className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    </button>
                </div>
            )}

            {/* Legend */}
            {points.length > 0 && (
                <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-[400] flex items-center gap-3 rounded-lg border border-border/80 bg-background/90 px-2.5 py-1 text-[10px] font-semibold text-foreground shadow-2xs backdrop-blur-xs">
                    <span className="inline-flex items-center gap-1.5">
                        <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded bg-blue-600 text-[8px] font-bold text-white">
                            F
                        </span>
                        Farm
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <span className="inline-block h-3 w-3 rounded-full bg-emerald-700" />
                        Parcel
                    </span>
                </div>
            )}

            {points.length === 0 && placementMode === 'idle' && (
                <div className="pointer-events-none absolute inset-x-3 bottom-3 z-[400] flex items-center justify-center">
                    <div className="rounded-xl border border-border/80 bg-background/95 px-3.5 py-2 text-center text-xs text-muted-foreground shadow-sm backdrop-blur-xs">
                        No GPS coordinates recorded yet. Drop a pin on the map or add optional Lat/Lng when creating or editing a farm or parcel.
                    </div>
                </div>
            )}
        </div>
    );
}
