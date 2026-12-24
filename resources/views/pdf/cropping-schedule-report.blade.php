<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>{{ $config['title'] }} - AgroProfiler</title>
    <style>
        @page { size: letter landscape; margin: 0.5in; }
        * { box-sizing: border-box; }
        body { margin: 0; padding: 0; font-family: Arial, Helvetica, sans-serif; font-size: 8pt; color: #111827; line-height: 1.3; }
        .letterhead { border-bottom: 2px solid #003725; padding-bottom: 7px; margin-bottom: 10px; }
        .republic { font-size: 7pt; text-transform: uppercase; letter-spacing: 0.7px; color: #4b5563; font-weight: 600; }
        .agency { font-size: 10.5pt; font-weight: 800; color: #003725; text-transform: uppercase; }
        .report-title { font-size: 12pt; font-weight: 800; color: #111827; margin-top: 2px; }
        .report-subtitle { font-size: 7.8pt; color: #4b5563; }

        .meta-bar { background: #f8fafc; border: 1px solid #cbd5e1; border-left: 3px solid #003725; padding: 6px 10px; margin-bottom: 10px; font-size: 7.4pt; }
        table.cal-table { width: 99.5%; table-layout: fixed; border-collapse: collapse; margin-bottom: 14px; font-size: 7.2pt; }
        table.cal-table thead { display: table-header-group; }
        table.cal-table tr { page-break-inside: avoid; }
        table.cal-table th {
            background: #003725;
            color: #ffffff;
            font-weight: 700;
            padding: 4.5px 4px;
            border: 1px solid #003725;
            text-align: center;
            font-size: 6.8pt;
            text-transform: uppercase;
        }
        table.cal-table th.left, table.cal-table td.left { text-align: left; }
        table.cal-table td { padding: 3.5px 4px; border: 1px solid #d1d5db; text-align: center; }
        table.cal-table td.left { font-weight: 700; color: #003725; }
        table.cal-table tfoot td { background: #ecfdf5; font-weight: 800; color: #003725; border-top: 2px solid #003725; }

        .sig-table { width: 100%; margin-top: 16px; border-collapse: collapse; page-break-inside: avoid; }
        .sig-table td { width: 33.3%; vertical-align: top; padding-right: 16px; font-size: 7.8pt; }
        .sig-line { margin-top: 22px; border-bottom: 1px solid #111827; font-weight: 800; text-transform: uppercase; padding-bottom: 2px; }
        .sig-role { font-size: 7pt; color: #4b5563; margin-top: 2px; }
        .doc-footer { margin-top: 10px; padding-top: 4px; border-top: 1px solid #e5e7eb; font-size: 6.6pt; color: #6b7280; }
    </style>
</head>
<body>
    @php
        $months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
        $heatmap = $data['cropping_heatmap'] ?? [];
        $monthly = $data['monthly_cropping'] ?? [];
        $inter = $data['intercropping_summary'] ?? ['intercropped_farms' => 0, 'monocrop_farms' => 0, 'total_farms' => 0];
        $maxCell = 1;
        foreach ($heatmap as $row) {
            foreach ($row['months'] ?? [] as $v) {
                if ($v > $maxCell) $maxCell = $v;
            }
        }
        $cellBg = static function (int $val) use ($maxCell): string {
            if ($val <= 0) return '#ffffff';
            $r = $val / $maxCell;
            if ($r >= 0.75) return '#003725; color:#ffffff; font-weight:700;';
            if ($r >= 0.45) return '#22c55e; color:#ffffff; font-weight:700;';
            return '#dcfce7; color:#003725; font-weight:700;';
        };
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
                <td style="text-align:right; vertical-align:top; font-size:7pt; color:#4b5563; width:175px;">
                    <div><strong>Generated:</strong> {{ $config['generated_at'] }}</div>
                    <div><strong>Total Parcels:</strong> {{ number_format($data['total_parcels'] ?? 0) }}</div>
                    <div><strong>Total Area:</strong> {{ number_format($data['total_area'] ?? 0, 2) }} ha</div>
                </td>
            </tr>
        </table>
    </div>

    <div class="meta-bar">
        <strong>Barangays:</strong> {{ $config['barangays_label'] }} &nbsp;|&nbsp;
        <strong>Date Range:</strong> {{ $config['period_label'] }} &nbsp;|&nbsp;
        <strong>Intercropped Farms:</strong> {{ number_format($inter['intercropped_farms']) }} / {{ number_format($inter['total_farms']) }}
    </div>

    <table class="cal-table">
        <colgroup>
            <col style="width: 18%;">
            @for ($i = 0; $i < 12; $i++)
                <col style="width: 6.2%;">
            @endfor
            <col style="width: 7.6%;">
        </colgroup>
        <thead>
            <tr>
                <th class="left">Commodity</th>
                @foreach ($months as $m)
                    <th>{{ $m }}</th>
                @endforeach
                <th>Total</th>
            </tr>
        </thead>
        <tbody>
            @forelse ($heatmap as $row)
                <tr>
                    <td class="left">{{ $row['commodity'] }}</td>
                    @foreach ($row['months'] as $v)
                        <td style="background:{{ $cellBg((int)$v) }}">{{ $v > 0 ? $v : '—' }}</td>
                    @endforeach
                    <td style="font-weight:700; background:#f8fafc;">{{ $row['total'] }}</td>
                </tr>
            @empty
                <tr>
                    <td colspan="14" style="padding:14px; color:#6b7280;">No cropping schedule records found for the selected filters.</td>
                </tr>
            @endforelse
        </tbody>
        @if (count($heatmap) > 0)
            <tfoot>
                <tr>
                    <td class="left">MONTHLY TOTAL</td>
                    @foreach ($monthly as $m)
                        <td>{{ $m['count'] }}</td>
                    @endforeach
                    <td>{{ number_format($data['total_parcels'] ?? 0) }}</td>
                </tr>
            </tfoot>
        @endif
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
        Generated via AgroProfiler Information System • {{ $config['title'] }} • {{ $config['generated_at'] }}
    </div>
</body>
</html>
