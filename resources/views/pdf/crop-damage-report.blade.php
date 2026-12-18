<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $config['title'] }} - AgroProfiler</title>
    <style>
        @page {
            size: letter {{ $config['orientation'] }};
            margin: 0.45in;
        }
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }
        body {
            font-family: 'Segoe UI', Arial, Helvetica, sans-serif;
            font-size: 9pt;
            color: #111827;
            background: #e5e7eb;
            line-height: 1.4;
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
        .toolbar h1 { font-size: 13px; font-weight: 700; }
        .toolbar p { font-size: 11px; color: #b2da80; }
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
            width: {{ $config['orientation'] === 'landscape' ? '10.5in' : '8in' }};
            min-height: {{ $config['orientation'] === 'landscape' ? '7.6in' : '10.2in' }};
            background: #fff;
            margin: 20px auto;
            padding: 26px 30px;
            box-shadow: 0 4px 18px rgba(0,0,0,0.12);
        }
        @media print {
            body { background: #fff; }
            .toolbar { display: none !important; }
            .sheet { width: 100%; min-height: auto; margin: 0; padding: 0; box-shadow: none; }
        }
        .letterhead {
            display: flex;
            align-items: center;
            justify-content: space-between;
            border-bottom: 2.5px solid #003725;
            padding-bottom: 12px;
            margin-bottom: 14px;
        }
        .letterhead-left { display: flex; align-items: center; gap: 14px; }
        .letterhead-logo { width: 54px; height: 54px; object-fit: contain; }
        .republic {
            font-size: 8pt;
            text-transform: uppercase;
            letter-spacing: 0.8px;
            color: #4b5563;
            font-weight: 600;
        }
        .agency { font-size: 11pt; font-weight: 800; color: #003725; text-transform: uppercase; }
        .report-title { font-size: 13.5pt; font-weight: 800; color: #111827; margin-top: 2px; }
        .report-subtitle { font-size: 8.5pt; color: #4b5563; }
        .letterhead-meta { text-align: right; font-size: 8pt; color: #4b5563; }
        .letterhead-meta strong { color: #111827; }
        .summary-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 10px;
            margin-bottom: 16px;
        }
        .summary-box {
            border: 1px solid #d1d5db;
            border-left: 4px solid #003725;
            border-radius: 6px;
            padding: 7px 10px;
            background: #f9fafb;
        }
        .summary-label {
            font-size: 7pt;
            text-transform: uppercase;
            letter-spacing: 0.4px;
            color: #6b7280;
            font-weight: 700;
        }
        .summary-value { font-size: 13pt; font-weight: 800; color: #003725; margin-top: 2px; }
        table.report-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 24px;
            font-size: 8.2pt;
        }
        table.report-table thead th {
            background: #003725;
            color: #fff;
            font-weight: 700;
            text-align: left;
            padding: 7px 8px;
            border: 1px solid #003725;
            font-size: 7.6pt;
            text-transform: uppercase;
        }
        table.report-table tbody td {
            padding: 6px 8px;
            border: 1px solid #d1d5db;
            vertical-align: top;
        }
        table.report-table tbody tr:nth-child(even) { background: #f9fafb; }
        .signatories {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 28px;
            margin-top: 28px;
            page-break-inside: avoid;
        }
        .sig-block { font-size: 8.5pt; }
        .sig-label { color: #4b5563; font-size: 7.8pt; margin-bottom: 28px; }
        .sig-name {
            font-weight: 800;
            font-size: 9pt;
            text-transform: uppercase;
            border-bottom: 1px solid #111827;
            padding-bottom: 3px;
            display: inline-block;
            min-width: 185px;
        }
        .sig-role { font-size: 7.8pt; color: #4b5563; margin-top: 3px; }
        .doc-footer {
            margin-top: 24px;
            padding-top: 8px;
            border-top: 1px solid #e5e7eb;
            display: flex;
            justify-content: space-between;
            font-size: 7.5pt;
            color: #6b7280;
        }
    </style>
</head>
<body>
    @php
        $columnLabels = [
            'farm_name' => 'Farm Name',
            'farmer_name' => 'Farmer / Owner',
            'rsbsa_number' => 'RSBSA Number',
            'barangay' => 'Barangay',
            'commodity_name' => 'Commodity',
            'variety_name' => 'Variety',
            'damage_category' => 'Damage Category',
            'damage_type' => 'Damage Type',
            'damage_severity' => 'Severity',
            'status' => 'Status',
            'notes' => 'Assessment Notes',
            'created_at' => 'Date Logged',
        ];
        $cols = $config['columns'] ?? array_keys($columnLabels);
    @endphp

    @if (empty($isPdf))
    <div class="toolbar">
        <div>
            <h1>{{ $config['title'] }}</h1>
            <p>{{ count($rows) }} damage case(s) • {{ ucfirst($config['orientation']) }} Layout • Logged in Audit Trail</p>
        </div>
        <div class="toolbar-actions">
            <button type="button" class="btn btn-primary" onclick="window.print()">Print / Save as PDF</button>
            <button type="button" class="btn btn-secondary" onclick="window.close()">Close</button>
        </div>
    </div>
    @endif

    <div class="sheet">
        <div class="letterhead">
            <div class="letterhead-left">
                <img src="{{ !empty($isPdf) ? public_path('agroprofiler_logo.png') : asset('agroprofiler_logo.png') }}" alt="Logo" class="letterhead-logo">
                <div>
                    <div class="republic">Republic of the Philippines • Department of Agriculture</div>
                    <div class="agency">{{ $config['agency'] }}</div>
                    <div class="report-title">{{ $config['title'] }}</div>
                    @if (!empty($config['subtitle']))
                        <div class="report-subtitle">{{ $config['subtitle'] }}</div>
                    @endif
                </div>
            </div>
            <div class="letterhead-meta">
                <div><strong>Folder:</strong> {{ $folder->name }}</div>
                <div><strong>Recorded Date:</strong> {{ $folder->recorded_date ? $folder->recorded_date->format('F d, Y') : '—' }}</div>
                <div><strong>Date Generated:</strong> {{ $config['generated_at'] }}</div>
            </div>
        </div>

        <div class="summary-grid">
            <div class="summary-box">
                <div class="summary-label">Total Damage Cases</div>
                <div class="summary-value">{{ number_format($summary['total_cases']) }}</div>
            </div>
            <div class="summary-box" style="border-left-color:#be123c;">
                <div class="summary-label">High Severity</div>
                <div class="summary-value" style="color:#be123c;">{{ number_format($summary['high_severity']) }}</div>
            </div>
            <div class="summary-box">
                <div class="summary-label">Verified</div>
                <div class="summary-value">{{ number_format($summary['verified_count']) }}</div>
            </div>
            <div class="summary-box">
                <div class="summary-label">Pending Review</div>
                <div class="summary-value">{{ number_format($summary['pending_count']) }}</div>
            </div>
        </div>

        <table class="report-table">
            <thead>
                <tr>
                    <th style="width:30px; text-align:center;">#</th>
                    @foreach ($cols as $col)
                        @if (isset($columnLabels[$col]))
                            <th>{{ $columnLabels[$col] }}</th>
                        @endif
                    @endforeach
                </tr>
            </thead>
            <tbody>
                @forelse ($rows as $idx => $row)
                    <tr>
                        <td style="text-align:center; font-weight:700; color:#4b5563;">{{ $idx + 1 }}</td>
                        @foreach ($cols as $col)
                            @if (isset($columnLabels[$col]))
                                <td style="{{ $col === 'farm_name' ? 'font-weight:700; color:#003725;' : ($col === 'damage_severity' && ($row[$col] ?? '') === 'High' ? 'font-weight:700; color:#be123c;' : '') }}">
                                    {{ $row[$col] ?? '—' }}
                                </td>
                            @endif
                        @endforeach
                    </tr>
                @empty
                    <tr>
                        <td colspan="{{ count($cols) + 1 }}" style="text-align:center; padding:18px; color:#6b7280;">
                            No crop damage entries recorded in this folder.
                        </td>
                    </tr>
                @endforelse
            </tbody>
        </table>

        <div class="signatories">
            <div class="sig-block">
                <div class="sig-label">Prepared by:</div>
                <div class="sig-name">{{ $config['prepared_by'] }}</div>
                <div class="sig-role">{{ $config['prepared_by_title'] }}</div>
            </div>
            <div class="sig-block">
                <div class="sig-label">Reviewed / Validated by:</div>
                <div class="sig-name">{{ $config['reviewed_by'] }}</div>
                <div class="sig-role">{{ $config['reviewed_by_title'] }}</div>
            </div>
            <div class="sig-block">
                <div class="sig-label">Approved / Noted by:</div>
                <div class="sig-name">{{ $config['approved_by'] }}</div>
                <div class="sig-role">{{ $config['approved_by_title'] }}</div>
            </div>
        </div>

        <div class="doc-footer">
            <span>Generated via AgroProfiler Information System • Folder #{{ $folder->crop_damage_record_id }}</span>
            <span>Official Crop Damage Assessment Report • Printed {{ $config['generated_at'] }}</span>
        </div>
    </div>
</body>
</html>
