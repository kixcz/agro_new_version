<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>{{ $config['title'] }} - AgroProfiler</title>
    <style>
        @page { size: letter {{ $config['orientation'] }}; margin: 0.55in 0.55in 0.55in 0.55in; }
        * { box-sizing: border-box; }
        body { margin: 0; padding: 0; font-family: Arial, Helvetica, sans-serif; font-size: 8pt; color: #111827; line-height: 1.28; }

        .letterhead { border-bottom: 2px solid #003725; padding-bottom: 7px; margin-bottom: 10px; }
        .republic { font-size: 7pt; text-transform: uppercase; letter-spacing: 0.7px; color: #4b5563; font-weight: 600; }
        .agency { font-size: 10.5pt; font-weight: 800; color: #003725; text-transform: uppercase; }
        .report-title { font-size: 12.5pt; font-weight: 800; color: #111827; margin-top: 2px; }
        .report-subtitle { font-size: 8pt; color: #4b5563; }

        .page-break { page-break-before: always; }

        /* Page 1: Side Filters + Map Layout */
        .map-page-layout {
            width: 100%;
            border-collapse: collapse;
        }
        .sidebar-cell {
            width: 28%;
            vertical-align: top;
            padding-right: 12px;
        }
        .map-cell {
            width: 72%;
            vertical-align: top;
        }

        .filters-box {
            background: #f8fafc;
            border: 1px solid #cbd5e1;
            border-top: 3px solid #003725;
            padding: 8px 10px;
            margin-bottom: 10px;
            font-size: 7.5pt;
        }
        .filters-title {
            font-size: 7.2pt;
            font-weight: 800;
            text-transform: uppercase;
            color: #003725;
            letter-spacing: 0.5px;
            margin-bottom: 6px;
            padding-bottom: 4px;
            border-bottom: 1px solid #e2e8f0;
        }
        .filter-item { margin-bottom: 6px; }
        .filter-label { font-size: 6.5pt; font-weight: 700; text-transform: uppercase; color: #64748b; }
        .filter-value { font-size: 7.6pt; font-weight: 600; color: #0f172a; margin-top: 1px; word-wrap: break-word; }

        .summary-box {
            background: #ecfdf5;
            border: 1px solid #a7f3d0;
            padding: 8px 10px;
            margin-bottom: 10px;
        }
        .summary-title {
            font-size: 7pt;
            font-weight: 800;
            text-transform: uppercase;
            color: #003725;
            margin-bottom: 5px;
        }
        .summary-row {
            width: 100%;
            border-collapse: collapse;
            font-size: 7.5pt;
        }
        .summary-row td { padding: 2px 0; }
        .summary-row td.val { text-align: right; font-weight: 800; color: #003725; }

        .legend-box {
            border: 1px solid #cbd5e1;
            background: #ffffff;
            padding: 7px 9px;
            font-size: 6.8pt;
            color: #334155;
        }
        .legend-title {
            font-size: 6.8pt;
            font-weight: 800;
            text-transform: uppercase;
            color: #003725;
            margin-bottom: 4px;
        }
        .legend-item { margin-bottom: 2.5px; }
        .legend-swatch {
            display: inline-block;
            width: 9px;
            height: 9px;
            border: 1px solid #cbd5e1;
            vertical-align: middle;
            margin-right: 5px;
        }

        .map-frame {
            border: 1px solid #cbd5e1;
            background: #f8fafc;
            padding: 8px;
        }
        .map-frame-title {
            font-size: 7.8pt;
            font-weight: 800;
            text-transform: uppercase;
            color: #003725;
            margin-bottom: 6px;
        }
        .map-img {
            width: 100%;
            height: auto;
            display: block;
            border: 1px solid #e2e8f0;
            background: #ffffff;
        }

        /* Page 2: Matrix / Data Table + Signatories */
        table.data-table {
            width: 99.5%;
            table-layout: fixed;
            border-collapse: collapse;
            margin-bottom: 14px;
            font-size: 7.3pt;
        }
        table.data-table thead { display: table-header-group; }
        table.data-table tfoot { display: table-row-group; }
        table.data-table tr { page-break-inside: avoid; }
        table.data-table th {
            background: #003725;
            color: #ffffff;
            font-weight: 700;
            padding: 4.5px 5px;
            border: 1px solid #003725;
            font-size: 6.8pt;
            text-transform: uppercase;
            text-align: left;
            word-wrap: break-word;
            overflow-wrap: break-word;
        }
        table.data-table th.num, table.data-table td.num { text-align: right; }
        table.data-table th.center, table.data-table td.center { text-align: center; }
        table.data-table td {
            padding: 3.5px 5px;
            border: 1px solid #d1d5db;
            vertical-align: top;
            word-wrap: break-word;
            overflow-wrap: break-word;
        }
        table.data-table tr:nth-child(even) td { background: #f9fafb; }
        table.data-table td.brgy { font-weight: 700; color: #003725; }
        table.data-table tfoot td {
            background: #ecfdf5;
            font-weight: 800;
            color: #003725;
            border-top: 2px solid #003725;
        }
        .delta-pos { color: #047857; font-weight: 700; }
        .delta-neg { color: #be123c; font-weight: 700; }

        .sig-table { width: 100%; margin-top: 20px; border-collapse: collapse; page-break-inside: avoid; }
        .sig-table td { width: 33.3%; vertical-align: top; padding-right: 16px; font-size: 8pt; }
        .sig-line { margin-top: 26px; border-bottom: 1px solid #111827; font-weight: 800; text-transform: uppercase; padding-bottom: 2px; }
        .sig-role { font-size: 7.3pt; color: #4b5563; margin-top: 2px; }
        .doc-footer { margin-top: 14px; padding-top: 5px; border-top: 1px solid #e5e7eb; font-size: 6.8pt; color: #6b7280; }
    </style>
</head>
<body>
    @php
        $deltaTotal = $comparison !== null
            ? (($comparison['total_count'] ?? 0) - ($primary['total_count'] ?? 0))
            : null;
    @endphp

    {{-- ═══════════════════════════════════════════════════════════════
         PAGE 1: CONFIGURABLE HEADING + SIDE FILTERS + DIGOS CITY MAP
    ═══════════════════════════════════════════════════════════════ --}}
    <div class="letterhead">
        <table style="width:100%; border-collapse:collapse;">
            <tr>
                <td style="width:104px; vertical-align:middle; white-space:nowrap;">
                    <img src="{{ public_path('da logo.jpg') }}" alt="DA Logo" style="width:44px; height:44px; vertical-align:middle; margin-right:6px;">
                    <img src="{{ public_path('ocag logo.png') }}" alt="OCAG Logo" style="width:44px; height:44px; vertical-align:middle;">
                </td>
                <td style="vertical-align:middle;">
                    <div class="republic">Republic of the Philippines • Department of Agriculture</div>
                    <div class="agency">{{ $config['agency'] }}</div>
                    <div class="report-title">{{ $config['title'] }}</div>
                    @if (!empty($config['subtitle']))
                        <div class="report-subtitle">{{ $config['subtitle'] }}</div>
                    @endif
                </td>
                <td style="text-align:right; vertical-align:top; font-size:7.3pt; color:#4b5563; width:165px;">
                    <div><strong>Generated:</strong> {{ $config['generated_at'] }}</div>
                    <div><strong>Municipality:</strong> Digos City</div>
                    <div><strong>Page 1:</strong> Geospatial Map</div>
                </td>
            </tr>
        </table>
    </div>

    <table class="map-page-layout">
        <tr>
            {{-- Left Column: Selected Filters + Summary + Legend --}}
            <td class="sidebar-cell">
                <div class="filters-box">
                    <div class="filters-title">Selected Filters</div>
                    @foreach ($appliedFilters as $label => $val)
                        <div class="filter-item">
                            <div class="filter-label">{{ $label }}</div>
                            <div class="filter-value">{{ $val }}</div>
                        </div>
                    @endforeach
                </div>

                <div class="summary-box">
                    <div class="summary-title">{{ !empty($periodMaps) || $comparison !== null ? 'Comparison Summary' : 'Filtered Summary' }}</div>
                    <table class="summary-row">
                        @if (!empty($periodMaps) && count($periodMaps) >= 2)
                            @foreach ($periodMaps as $pm)
                                <tr>
                                    <td>{{ $pm['label'] }}:</td>
                                    <td class="val">{{ number_format($pm['total_count']) }}</td>
                                </tr>
                            @endforeach
                        @elseif ($comparison !== null)
                            <tr>
                                <td>{{ $config['period_a_label'] }}:</td>
                                <td class="val">{{ number_format($primary['total_count'] ?? 0) }}</td>
                            </tr>
                            <tr>
                                <td>{{ $config['period_b_label'] }}:</td>
                                <td class="val">{{ number_format($comparison['total_count'] ?? 0) }}</td>
                            </tr>
                            <tr>
                                <td>Net Change:</td>
                                <td class="val">{{ $deltaTotal > 0 ? '+' . number_format($deltaTotal) : number_format($deltaTotal) }}</td>
                            </tr>
                        @else
                            <tr>
                                <td>Total Parcels:</td>
                                <td class="val">{{ number_format($primary['total_count'] ?? 0) }}</td>
                            </tr>
                            <tr>
                                <td>Active Barangays:</td>
                                <td class="val">{{ number_format($primary['active_barangays'] ?? 0) }}</td>
                            </tr>
                            <tr>
                                <td>Total Area:</td>
                                <td class="val">{{ number_format($primary['total_area'] ?? 0, 2) }} ha</td>
                            </tr>
                        @endif
                    </table>
                </div>

                <div class="legend-box">
                    <div class="legend-title">Intensity Legend</div>
                    <div class="legend-item"><span class="legend-swatch" style="background:#003725;"></span>Highest (≥85%)</div>
                    <div class="legend-item"><span class="legend-swatch" style="background:#15803d;"></span>High (65–84%)</div>
                    <div class="legend-item"><span class="legend-swatch" style="background:#22c55e;"></span>Moderate (45–64%)</div>
                    <div class="legend-item"><span class="legend-swatch" style="background:#82b03a;"></span>Low (25–44%)</div>
                    <div class="legend-item"><span class="legend-swatch" style="background:#b2da80;"></span>Minimal (&gt;0)</div>
                    <div class="legend-item"><span class="legend-swatch" style="background:#f1f5f9;"></span>No Records (0)</div>
                </div>
            </td>

            {{-- Right Column: Digos City Map(s) --}}
            <td class="map-cell">
                @if (!empty($periodMaps) && count($periodMaps) >= 2)
                    @foreach (array_chunk($periodMaps, 2) as $pair)
                        <table style="width:100%; border-collapse:separate; border-spacing:6px 0; margin:0 -6px 8px -6px;">
                            <tr>
                                @foreach ($pair as $pm)
                                    <td style="width:50%; vertical-align:top;">
                                        <div class="map-frame">
                                            <div class="map-frame-title">{{ $pm['label'] }} ({{ number_format($pm['total_count']) }})</div>
                                            @if (!empty($pm['svg']))
                                                <img src="{{ $pm['svg'] }}" alt="{{ $pm['label'] }} Map" class="map-img">
                                            @endif
                                        </div>
                                    </td>
                                @endforeach
                                @if (count($pair) === 1)
                                    <td style="width:50%;"></td>
                                @endif
                            </tr>
                        </table>
                    @endforeach
                @elseif ($comparison !== null && !empty($primaryMapSvg) && !empty($comparisonMapSvg))
                    <table style="width:100%; border-collapse:separate; border-spacing:6px 0; margin:0 -6px;">
                        <tr>
                            <td style="width:50%; vertical-align:top;">
                                <div class="map-frame">
                                    <div class="map-frame-title">Period A: {{ $config['period_a_label'] }}</div>
                                    <img src="{{ $primaryMapSvg }}" alt="Period A Digos City Map" class="map-img">
                                </div>
                            </td>
                            <td style="width:50%; vertical-align:top;">
                                <div class="map-frame">
                                    <div class="map-frame-title">Period B: {{ $config['period_b_label'] }}</div>
                                    <img src="{{ $comparisonMapSvg }}" alt="Period B Digos City Map" class="map-img">
                                </div>
                            </td>
                        </tr>
                    </table>
                @elseif (!empty($primaryMapSvg))
                    <div class="map-frame">
                        <div class="map-frame-title">Digos City Commodity Distribution Map ({{ $config['period_a_label'] }})</div>
                        <img src="{{ $primaryMapSvg }}" alt="Digos City Commodity Map" class="map-img">
                    </div>
                @endif
            </td>
        </tr>
    </table>

    <div class="doc-footer">
        Generated via AgroProfiler Information System • Digos City Commodity Map Report (Page 1 — Geospatial View) • {{ $config['generated_at'] }}
    </div>

    {{-- ═══════════════════════════════════════════════════════════════
         PAGE 2: FILTERED BARANGAY MATRIX / BREAKDOWN + SIGNATORIES
    ═══════════════════════════════════════════════════════════════ --}}
    <div class="page-break"></div>

    <div class="letterhead">
        <table style="width:100%; border-collapse:collapse;">
            <tr>
                <td style="width:104px; vertical-align:middle; white-space:nowrap;">
                    <img src="{{ public_path('da logo.jpg') }}" alt="DA Logo" style="width:44px; height:44px; vertical-align:middle; margin-right:6px;">
                    <img src="{{ public_path('ocag logo.png') }}" alt="OCAG Logo" style="width:44px; height:44px; vertical-align:middle;">
                </td>
                <td style="vertical-align:middle;">
                    <div class="republic">Republic of the Philippines • Department of Agriculture</div>
                    <div class="agency">{{ $config['agency'] }}</div>
                    <div class="report-title">{{ $config['title'] }} — Barangay Matrix</div>
                    @if (!empty($config['subtitle']))
                        <div class="report-subtitle">{{ $config['subtitle'] }}</div>
                    @endif
                </td>
                <td style="text-align:right; vertical-align:top; font-size:7.3pt; color:#4b5563; width:165px;">
                    <div><strong>Generated:</strong> {{ $config['generated_at'] }}</div>
                    <div><strong>Period:</strong> {{ $appliedFilters['Period'] ?? '' }}</div>
                    <div><strong>Page 2:</strong> Data Matrix</div>
                </td>
            </tr>
        </table>
    </div>

    @if (!empty($periodMaps) && count($periodMaps) >= 2)
        <table class="data-table">
            <thead>
                <tr>
                    <th>Barangay</th>
                    @foreach ($periodMaps as $pm)
                        <th class="num">{{ $pm['label'] }}</th>
                    @endforeach
                    <th class="num">Net Change</th>
                </tr>
            </thead>
            <tbody>
                @forelse ($multiPeriodRows as $row)
                    <tr>
                        <td class="brgy">{{ $row['barangay'] }}</td>
                        @foreach ($row['counts'] as $cnt)
                            <td class="num">{{ number_format($cnt) }}</td>
                        @endforeach
                        <td class="num {{ $row['delta'] > 0 ? 'delta-pos' : ($row['delta'] < 0 ? 'delta-neg' : '') }}">
                            {{ $row['delta'] > 0 ? '+' . $row['delta'] : $row['delta'] }}
                        </td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="{{ count($periodMaps) + 2 }}" class="center" style="padding:14px; color:#6b7280;">No matching records found for the selected filters.</td>
                    </tr>
                @endforelse
            </tbody>
            @if (count($multiPeriodRows) > 0)
                <tfoot>
                    <tr>
                        <td>GRAND TOTAL</td>
                        @foreach ($periodMaps as $pm)
                            <td class="num">{{ number_format($pm['total_count']) }}</td>
                        @endforeach
                        @php $netDelta = $periodMaps[count($periodMaps) - 1]['total_count'] - $periodMaps[0]['total_count']; @endphp
                        <td class="num">{{ $netDelta > 0 ? '+' . number_format($netDelta) : number_format($netDelta) }}</td>
                    </tr>
                </tfoot>
            @endif
        </table>
    @elseif ($comparison !== null)
        <table class="data-table">
            <colgroup>
                <col style="width: 24%;">
                <col style="width: 15%;">
                <col style="width: 15%;">
                <col style="width: 15%;">
                <col style="width: 15%;">
                <col style="width: 16%;">
            </colgroup>
            <thead>
                <tr>
                    <th>Barangay</th>
                    <th class="num">{{ $config['period_a_label'] }} (Count)</th>
                    <th class="num">{{ $config['period_a_label'] }} (ha)</th>
                    <th class="num">{{ $config['period_b_label'] }} (Count)</th>
                    <th class="num">{{ $config['period_b_label'] }} (ha)</th>
                    <th class="num">Difference</th>
                </tr>
            </thead>
            <tbody>
                @forelse ($comparisonRows as $row)
                    <tr>
                        <td class="brgy">{{ $row['barangay'] }}</td>
                        <td class="num">{{ number_format($row['count_a']) }}</td>
                        <td class="num">{{ number_format($row['area_a'], 2) }}</td>
                        <td class="num">{{ number_format($row['count_b']) }}</td>
                        <td class="num">{{ number_format($row['area_b'], 2) }}</td>
                        <td class="num {{ $row['delta_count'] > 0 ? 'delta-pos' : ($row['delta_count'] < 0 ? 'delta-neg' : '') }}">
                            {{ $row['delta_count'] > 0 ? '+' . $row['delta_count'] : $row['delta_count'] }}
                        </td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="6" class="center" style="padding:14px; color:#6b7280;">No matching records found for the selected filters.</td>
                    </tr>
                @endforelse
            </tbody>
            @if (count($comparisonRows) > 0)
                <tfoot>
                    <tr>
                        <td>GRAND TOTAL</td>
                        <td class="num">{{ number_format($primary['total_count'] ?? 0) }}</td>
                        <td class="num">{{ number_format($primary['total_area'] ?? 0, 2) }}</td>
                        <td class="num">{{ number_format($comparison['total_count'] ?? 0) }}</td>
                        <td class="num">{{ number_format($comparison['total_area'] ?? 0, 2) }}</td>
                        <td class="num">{{ $deltaTotal > 0 ? '+' . number_format($deltaTotal) : number_format($deltaTotal) }}</td>
                    </tr>
                </tfoot>
            @endif
        </table>
    @else
        <table class="data-table">
            <colgroup>
                <col style="width: 24%;">
                <col style="width: 14%;">
                <col style="width: 16%;">
                <col style="width: 46%;">
            </colgroup>
            <thead>
                <tr>
                    <th>Barangay</th>
                    <th class="num">Parcel Count</th>
                    <th class="num">Total Area (ha)</th>
                    <th>Top Commodities Breakdown</th>
                </tr>
            </thead>
            <tbody>
                @forelse ($primary['by_barangay'] ?? [] as $row)
                    <tr>
                        <td class="brgy">{{ $row['barangay'] }}</td>
                        <td class="num">{{ number_format($row['count']) }}</td>
                        <td class="num">{{ number_format($row['total_area'], 2) }}</td>
                        <td>
                            @if (!empty($row['top_commodities']))
                                {{ collect($row['top_commodities'])->map(fn ($c) => $c['name'] . ' (' . $c['count'] . ')')->implode(', ') }}
                            @else
                                —
                            @endif
                        </td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="4" class="center" style="padding:14px; color:#6b7280;">No matching records found for the selected filters.</td>
                    </tr>
                @endforelse
            </tbody>
            @if (count($primary['by_barangay'] ?? []) > 0)
                <tfoot>
                    <tr>
                        <td>GRAND TOTAL</td>
                        <td class="num">{{ number_format($primary['total_count'] ?? 0) }}</td>
                        <td class="num">{{ number_format($primary['total_area'] ?? 0, 2) }}</td>
                        <td>{{ count($primary['by_barangay'] ?? []) }} Barangay(s)</td>
                    </tr>
                </tfoot>
            @endif
        </table>
    @endif

    <table class="sig-table">
        <tr>
            <td>
                <div>Prepared by:</div>
                <div class="sig-line">{{ $config['prepared_by'] }}</div>
                <div class="sig-role">{{ $config['prepared_by_title'] }}</div>
            </td>
            <td>
                <div>Reviewed / Verified by:</div>
                <div class="sig-line">{{ $config['reviewed_by'] }}</div>
                <div class="sig-role">{{ $config['reviewed_by_title'] }}</div>
            </td>
            <td>
                <div>Approved / Noted by:</div>
                <div class="sig-line">{{ $config['approved_by'] }}</div>
                <div class="sig-role">{{ $config['approved_by_title'] }}</div>
            </td>
        </tr>
    </table>

    <div class="doc-footer">
        Generated via AgroProfiler Information System • Digos City Commodity Map Report (Page 2 — Data Matrix) • {{ $config['generated_at'] }}
    </div>
</body>
</html>
