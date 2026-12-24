@php
    $orientation = ($config['orientation'] ?? 'landscape') === 'portrait' ? 'portrait' : 'landscape';
    $isPortrait = $orientation === 'portrait';
    $columnLabels = [
        'observation_date' => 'Observation Date',
        'item_name' => 'Stage / Entry Title',
        'description' => 'Field Observation',
        'photo' => 'Photo',
        'weather_condition' => 'Weather',
        'temperature' => 'Temp',
        'humidity' => 'Humidity',
        'wind_speed' => 'Wind Speed',
        'weather_notes' => 'Weather Notes',
        'coordinates' => 'GPS Coordinates',
        'updated_by' => 'Logged By',
    ];
    $cols = array_values(array_filter($config['columns'] ?? array_keys($columnLabels), fn ($c) => isset($columnLabels[$c])));
    $colCount = count($cols) + 1;
    $tableFontSize = $isPortrait
        ? ($colCount >= 9 ? '6.2pt' : ($colCount >= 7 ? '7pt' : '7.8pt'))
        : ($colCount >= 10 ? '7pt' : '7.8pt');
    $headerFontSize = $isPortrait
        ? ($colCount >= 9 ? '5.8pt' : ($colCount >= 7 ? '6.6pt' : '7.2pt'))
        : ($colCount >= 10 ? '6.6pt' : '7.4pt');
    $cellPadding = $isPortrait && $colCount >= 8 ? '4px 4px' : '5px 6px';
    $daLogo = !empty($isPdf) ? public_path('da logo.jpg') : asset('da logo.jpg');
    $ocagLogo = !empty($isPdf) ? public_path('ocag logo.png') : asset('ocag logo.png');
@endphp
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $config['title'] }} - AgroProfiler</title>
    <style>
        @page {
            size: letter {{ $orientation }};
            margin: 0.6in 0.55in 0.6in 0.55in;
        }
        body {
            margin: 0;
            padding: 0;
            font-family: Arial, Helvetica, sans-serif;
            font-size: 9pt;
            color: #111827;
            background: {{ !empty($isPdf) ? '#ffffff' : '#e5e7eb' }};
            line-height: 1.35;
        }
        .toolbar {
            position: sticky;
            top: 0;
            z-index: 50;
            background: #003725;
            color: #fff;
            padding: 10px 24px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            box-shadow: 0 2px 8px rgba(0,0,0,0.2);
        }
        .toolbar h1 { font-size: 13px; font-weight: 700; margin: 0; }
        .toolbar p { font-size: 11px; color: #b2da80; margin: 2px 0 0; }
        .toolbar-actions { display: flex; gap: 8px; }
        .btn {
            border: none;
            border-radius: 6px;
            padding: 7px 14px;
            font-size: 12px;
            font-weight: 700;
            cursor: pointer;
        }
        .btn-primary { background: #82b03a; color: #fff; }
        .btn-secondary { background: rgba(255,255,255,0.15); color: #fff; }
        .sheet {
            width: {{ !empty($isPdf) ? '100%' : ($isPortrait ? '8.5in' : '11in') }};
            background: #ffffff;
            margin: {{ !empty($isPdf) ? '0' : '20px auto' }};
            padding: {{ !empty($isPdf) ? '0' : '0.55in' }};
            box-sizing: border-box;
            box-shadow: {{ !empty($isPdf) ? 'none' : '0 4px 18px rgba(0,0,0,0.12)' }};
        }
        @media print {
            body { background: #ffffff; }
            .toolbar { display: none !important; }
            .sheet { width: 100%; margin: 0; padding: 0; box-shadow: none; }
        }

        /* Centered Official Government Letterhead */
        .letterhead-table {
            width: 100%;
            border-collapse: collapse;
            border-bottom: 2.5px solid #003725;
            margin-bottom: 10px;
        }
        .letterhead-table td {
            vertical-align: middle;
            padding-bottom: 10px;
        }
        .logo-cell { width: 68px; }
        .logo-img { width: 54px; height: 54px; }
        .header-center {
            text-align: center;
            padding: 0 10px 10px 10px;
        }
        .republic {
            font-size: 7.8pt;
            text-transform: uppercase;
            letter-spacing: 0.7px;
            color: #4b5563;
            font-weight: 600;
        }
        .agency {
            font-size: 10.5pt;
            font-weight: 800;
            color: #003725;
            text-transform: uppercase;
            margin-top: 2px;
        }
        .report-title {
            font-size: 13pt;
            font-weight: 800;
            color: #111827;
            margin-top: 4px;
            text-transform: uppercase;
        }
        .report-subtitle {
            font-size: 8.2pt;
            color: #4b5563;
            margin-top: 2px;
        }

        /* Compact Metadata Row (No KPI Cards) */
        .meta-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 12px;
            font-size: 7.8pt;
            color: #374151;
        }
        .meta-table td { padding: 2px 0; }

        /* Flexible Data Table */
        table.report-table {
            width: 100%;
            border-collapse: collapse;
            table-layout: fixed;
            margin-bottom: 22px;
            font-size: {{ $tableFontSize }};
        }
        table.report-table thead th {
            background: #003725;
            color: #ffffff;
            font-weight: 700;
            text-align: left;
            padding: {{ $cellPadding }};
            border: 1px solid #003725;
            font-size: {{ $headerFontSize }};
            text-transform: uppercase;
            word-wrap: break-word;
            overflow-wrap: break-word;
        }
        table.report-table tbody td {
            padding: {{ $cellPadding }};
            border: 1px solid #d1d5db;
            vertical-align: top;
            word-wrap: break-word;
            overflow-wrap: break-word;
        }
        table.report-table tbody tr:nth-child(even) { background: #f9fafb; }

        /* Horizontal Signatories Table (DomPDF-safe) */
        table.signatories-table {
            width: 100%;
            border-collapse: collapse;
            table-layout: fixed;
            margin-top: 26px;
            page-break-inside: avoid;
        }
        table.signatories-table td {
            width: 33.33%;
            vertical-align: top;
            padding: 0 12px;
            text-align: center;
        }
        .sig-label {
            color: #4b5563;
            font-size: 7.8pt;
            margin-bottom: 28px;
            text-align: left;
        }
        .sig-name {
            font-weight: 800;
            font-size: 8.6pt;
            text-transform: uppercase;
            border-bottom: 1px solid #111827;
            padding-bottom: 3px;
            width: 90%;
            margin: 0 auto;
        }
        .sig-role {
            font-size: 7.5pt;
            color: #4b5563;
            margin-top: 4px;
        }

        /* Footer Table */
        table.footer-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 22px;
            border-top: 1px solid #e5e7eb;
            font-size: 7.2pt;
            color: #6b7280;
        }
        table.footer-table td { padding-top: 7px; }
    </style>
</head>
<body>
    @if (empty($isPdf))
    <div class="toolbar">
        <div>
            <h1>{{ $config['title'] }}</h1>
            <p>{{ count($rows) }} timeline entry(ies) • {{ ucfirst($orientation) }} Layout • Logged in Audit Trail</p>
        </div>
        <div class="toolbar-actions">
            <button type="button" class="btn btn-primary" onclick="window.print()">Print / Save as PDF</button>
            <button type="button" class="btn btn-secondary" onclick="window.close()">Close</button>
        </div>
    </div>
    @endif

    <div class="sheet">
        <table class="letterhead-table">
            <tr>
                <td class="logo-cell" style="text-align:left;">
                    <img src="{{ $daLogo }}" alt="DA Logo" class="logo-img">
                </td>
                <td class="header-center">
                    <div class="republic">Republic of the Philippines • Department of Agriculture</div>
                    <div class="agency">{{ $config['agency'] }}</div>
                    <div class="report-title">{{ $config['title'] }}</div>
                    @if (!empty($config['subtitle']))
                        <div class="report-subtitle">{{ $config['subtitle'] }}</div>
                    @endif
                </td>
                <td class="logo-cell" style="text-align:right;">
                    <img src="{{ $ocagLogo }}" alt="OCAG Logo" class="logo-img">
                </td>
            </tr>
        </table>

        <table class="meta-table">
            <tr>
                <td style="text-align:left;">
                    <strong>Commodity:</strong> {{ $folder->commodity?->name ?? '—' }}{{ $folder->variety?->name ? ' (' . $folder->variety->name . ')' : '' }} &nbsp;|&nbsp;
                    <strong>Category:</strong> {{ $folder->category?->category_name ?? 'General' }}
                </td>
                <td style="text-align:right;">
                    <strong>Entries:</strong> {{ number_format(count($rows)) }} &nbsp;|&nbsp;
                    <strong>Generated:</strong> {{ $config['generated_at'] }}
                </td>
            </tr>
        </table>

        <table class="report-table">
            <thead>
                <tr>
                    <th style="width:26px; text-align:center;">#</th>
                    @foreach ($cols as $col)
                        <th>{{ $columnLabels[$col] }}</th>
                    @endforeach
                </tr>
            </thead>
            <tbody>
                @forelse ($rows as $idx => $row)
                    <tr>
                        <td style="text-align:center; font-weight:700; color:#4b5563;">{{ $idx + 1 }}</td>
                        @foreach ($cols as $col)
                            @if ($col === 'photo')
                                @php
                                    $imgSrc = !empty($isPdf) ? ($row['photo_path'] ?? null) : ($row['photo'] ?? null);
                                @endphp
                                <td style="text-align:center; vertical-align:middle;">
                                    @if ($imgSrc)
                                        <img src="{{ $imgSrc }}" alt="Observation Photo" style="width:54px; height:40px; object-fit:cover; border:1px solid #d1d5db; border-radius:2px;">
                                    @else
                                        —
                                    @endif
                                </td>
                            @else
                                <td style="{{ $col === 'item_name' ? 'font-weight:700; color:#003725;' : '' }}">
                                    {{ $row[$col] ?? '—' }}
                                </td>
                            @endif
                        @endforeach
                    </tr>
                @empty
                    <tr>
                        <td colspan="{{ count($cols) + 1 }}" style="text-align:center; padding:18px; color:#6b7280;">
                            No crop monitoring observations recorded in this folder.
                        </td>
                    </tr>
                @endforelse
            </tbody>
        </table>

        <table class="signatories-table">
            <tr>
                <td>
                    <div class="sig-label">Prepared by:</div>
                    <div class="sig-name">{{ $config['prepared_by'] }}</div>
                    <div class="sig-role">{{ $config['prepared_by_title'] }}</div>
                </td>
                <td>
                    <div class="sig-label">Reviewed / Verified by:</div>
                    <div class="sig-name">{{ $config['reviewed_by'] }}</div>
                    <div class="sig-role">{{ $config['reviewed_by_title'] }}</div>
                </td>
                <td>
                    <div class="sig-label">Approved / Noted by:</div>
                    <div class="sig-name">{{ $config['approved_by'] }}</div>
                    <div class="sig-role">{{ $config['approved_by_title'] }}</div>
                </td>
            </tr>
        </table>

        <table class="footer-table">
            <tr>
                <td style="text-align:left;">Office of the City Agriculturist • Monitoring Folder #{{ $folder->crop_monitoring_folder_id }}</td>
                <td style="text-align:right;">Official Crop Monitoring Report • Printed {{ $config['generated_at'] }}</td>
            </tr>
        </table>
    </div>
</body>
</html>
