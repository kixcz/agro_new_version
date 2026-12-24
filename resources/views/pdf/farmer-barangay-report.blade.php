<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>{{ $config['title'] }} - AgroProfiler</title>
    <style>
        @page { size: letter {{ $config['orientation'] ?? 'portrait' }}; margin: 0.55in; }
        * { box-sizing: border-box; }
        body { margin: 0; padding: 0; font-family: Arial, Helvetica, sans-serif; font-size: 8pt; color: #111827; line-height: 1.3; }
        .letterhead { border-bottom: 2px solid #003725; padding-bottom: 7px; margin-bottom: 10px; }
        .republic { font-size: 7pt; text-transform: uppercase; letter-spacing: 0.7px; color: #4b5563; font-weight: 600; }
        .agency { font-size: 10.5pt; font-weight: 800; color: #003725; text-transform: uppercase; }
        .report-title { font-size: 12pt; font-weight: 800; color: #111827; margin-top: 2px; }
        .report-subtitle { font-size: 7.8pt; color: #4b5563; }

        .top-grid { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
        .kpi-col { width: 34%; vertical-align: top; padding-right: 10px; }
        .map-col { width: 66%; vertical-align: top; }

        .kpi-card {
            background: #ecfdf5;
            border: 1px solid #a7f3d0;
            border-left: 3px solid #003725;
            padding: 6px 9px;
            margin-bottom: 6px;
        }
        .kpi-label { font-size: 6.6pt; text-transform: uppercase; font-weight: 700; color: #065f46; }
        .kpi-val { font-size: 11.5pt; font-weight: 800; color: #003725; }

        .map-frame { border: 1px solid #cbd5e1; background: #f8fafc; padding: 6px; }
        .map-frame-title { font-size: 7pt; font-weight: 800; text-transform: uppercase; color: #003725; margin-bottom: 4px; }
        .map-img { width: 100%; height: auto; display: block; border: 1px solid #e2e8f0; background: #ffffff; }

        table.matrix-table {
            width: 99.5%;
            table-layout: fixed;
            border-collapse: collapse;
            margin-bottom: 14px;
            font-size: 7.5pt;
        }
        table.matrix-table thead { display: table-header-group; }
        table.matrix-table tr { page-break-inside: avoid; }
        table.matrix-table th {
            background: #003725;
            color: #ffffff;
            font-weight: 700;
            padding: 4.5px 6px;
            border: 1px solid #003725;
            font-size: 7pt;
            text-transform: uppercase;
            text-align: left;
        }
        table.matrix-table th.num, table.matrix-table td.num { text-align: right; }
        table.matrix-table td {
            padding: 3.5px 6px;
            border: 1px solid #d1d5db;
            vertical-align: middle;
        }
        table.matrix-table tr.section-row td {
            background: #ecfdf5;
            font-weight: 800;
            color: #003725;
            font-size: 7.3pt;
            text-transform: uppercase;
        }
        table.matrix-table tr:nth-child(even) td { background: #f9fafb; }
        table.matrix-table tr.section-row:nth-child(even) td { background: #ecfdf5; }

        .sig-table { width: 100%; margin-top: 18px; border-collapse: collapse; page-break-inside: avoid; }
        .sig-table td { width: 33.3%; vertical-align: top; padding-right: 16px; font-size: 7.8pt; }
        .sig-line { margin-top: 24px; border-bottom: 1px solid #111827; font-weight: 800; text-transform: uppercase; padding-bottom: 2px; }
        .sig-role { font-size: 7pt; color: #4b5563; margin-top: 2px; }
        .doc-footer { margin-top: 12px; padding-top: 5px; border-top: 1px solid #e5e7eb; font-size: 6.6pt; color: #6b7280; }
    </style>
</head>
<body>
    @php
        $total = max((int) ($brgy['count'] ?? 0), 0);
    @endphp

    <div class="letterhead">
        <table style="width:100%; border-collapse:collapse;">
            <tr>
                <td style="width:102px; vertical-align:middle; white-space:nowrap;">
                    <img src="{{ public_path('da logo.jpg') }}" alt="DA Logo" style="width:42px; height:42px; vertical-align:middle; margin-right:6px;">
                    <img src="{{ public_path('ocag logo.png') }}" alt="OCAG Logo" style="width:42px; height:42px; vertical-align:middle;">
                </td>
                <td style="vertical-align:middle;">
                    <div class="republic">Republic of the Philippines • Department of Agriculture</div>
                    <div class="agency">{{ $config['agency'] }}</div>
                    <div class="report-title">{{ $config['title'] }}</div>
                    <div class="report-subtitle">{{ $config['subtitle'] }}</div>
                </td>
                <td style="text-align:right; vertical-align:top; font-size:7pt; color:#4b5563; width:155px;">
                    <div><strong>Generated:</strong> {{ $config['generated_at'] }}</div>
                    <div><strong>Period:</strong> {{ $config['period_label'] }}</div>
                </td>
            </tr>
        </table>
    </div>

    <table class="top-grid">
        <tr>
            <td class="kpi-col">
                <div class="kpi-card">
                    <div class="kpi-label">Total Matched Farmers</div>
                    <div class="kpi-val">{{ number_format($total) }}</div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-label">RSBSA Registered</div>
                    <div class="kpi-val">{{ number_format($brgy['rsbsa_count'] ?? 0) }}</div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-label">Male / Female</div>
                    <div class="kpi-val">{{ number_format($brgy['male_count'] ?? 0) }} / {{ number_format($brgy['female_count'] ?? 0) }}</div>
                </div>
            </td>
            <td class="map-col">
                @if (!empty($mapSvg))
                    <div class="map-frame">
                        <div class="map-frame-title">Highlighted Boundary: Barangay {{ $brgy['barangay'] ?? '' }}</div>
                        <img src="{{ $mapSvg }}" alt="Barangay Map" class="map-img">
                    </div>
                @endif
            </td>
        </tr>
    </table>

    <table class="matrix-table">
        <colgroup>
            <col style="width: 34%;">
            <col style="width: 36%;">
            <col style="width: 15%;">
            <col style="width: 15%;">
        </colgroup>
        <thead>
            <tr>
                <th>Demographic Category</th>
                <th>Classification / Group</th>
                <th class="num">Farmer Count</th>
                <th class="num">Share (%)</th>
            </tr>
        </thead>
        <tbody>
            @foreach ($sections as $sectionTitle => $items)
                <tr class="section-row">
                    <td colspan="4">{{ $sectionTitle }}</td>
                </tr>
                @forelse ($items as $item)
                    @php
                        $cnt = (int) ($item['count'] ?? 0);
                        $pct = $total > 0 ? round(($cnt / $total) * 100, 1) : 0;
                    @endphp
                    <tr>
                        <td style="color:#64748b;">{{ $sectionTitle }}</td>
                        <td style="font-weight:600;">{{ $item['name'] ?? '—' }}</td>
                        <td class="num">{{ number_format($cnt) }}</td>
                        <td class="num">{{ number_format($pct, 1) }}%</td>
                    </tr>
                @empty
                    <tr>
                        <td style="color:#64748b;">{{ $sectionTitle }}</td>
                        <td colspan="3" style="color:#94a3b8;">No records</td>
                    </tr>
                @endforelse
            @endforeach
        </tbody>
    </table>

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
        Generated via AgroProfiler Information System • Barangay {{ $brgy['barangay'] ?? '' }} Farmer Demographic Report • {{ $config['generated_at'] }}
    </div>
</body>
</html>
