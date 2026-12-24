@php
    $colCount = max(count($commodities), 1);
    $isPortrait = ($config['orientation'] ?? 'landscape') === 'portrait';
    $paperSize = $config['paper_size'] ?? ($colCount > 18 ? 'legal' : 'letter');
    // Effective density score (portrait is narrower; legal landscape is 27% wider than letter)
    $effectiveCols = $isPortrait ? (int) ceil($colCount * 1.45) : ($paperSize === 'legal' ? (int) ceil($colCount * 0.82) : $colCount);

    if ($effectiveCols <= 7) {
        $pageMargin = '0.55in';
        $thFont = '7.8pt';
        $tdFont = '8.2pt';
        $cellPad = '4.5px 5px';
        $brgyWidth = 20;
        $totalWidth = 7;
    } elseif ($effectiveCols <= 12) {
        $pageMargin = '0.5in';
        $thFont = '6.6pt';
        $tdFont = '7.2pt';
        $cellPad = '3.5px 3px';
        $brgyWidth = 16;
        $totalWidth = 6;
    } elseif ($effectiveCols <= 18) {
        $pageMargin = '0.45in';
        $thFont = '5.6pt';
        $tdFont = '6.4pt';
        $cellPad = '3px 2px';
        $brgyWidth = 13;
        $totalWidth = 5;
    } elseif ($effectiveCols <= 26) {
        $pageMargin = '0.42in';
        $thFont = '4.8pt';
        $tdFont = '5.8pt';
        $cellPad = '2.5px 1.5px';
        $brgyWidth = 11.5;
        $totalWidth = 4.2;
    } else {
        $pageMargin = '0.4in';
        $thFont = '4.2pt';
        $tdFont = '5.2pt';
        $cellPad = '2px 1px';
        $brgyWidth = 10.5;
        $totalWidth = 3.8;
    }

    $commWidth = round((100 - $brgyWidth - $totalWidth) / $colCount, 4);
@endphp
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>{{ $config['title'] }} - AgroProfiler</title>
    <style>
        @page { size: {{ $paperSize }} {{ $config['orientation'] }}; margin: {{ $pageMargin }}; }
        * { box-sizing: border-box; }
        body { margin: 0; padding: 0; font-family: Arial, Helvetica, sans-serif; font-size: 8.5pt; color: #111827; line-height: 1.25; }
        .letterhead { border-bottom: 2px solid #003725; padding-bottom: 6px; margin-bottom: 8px; }
        .republic { font-size: 7pt; text-transform: uppercase; letter-spacing: 0.6px; color: #4b5563; font-weight: 600; }
        .agency { font-size: 10pt; font-weight: 800; color: #003725; text-transform: uppercase; }
        .report-title { font-size: 11.5pt; font-weight: 800; color: #111827; margin-top: 1px; }
        .report-subtitle { font-size: 7.5pt; color: #4b5563; }
        table.matrix-table {
            width: 99.5%;
            table-layout: fixed;
            border-collapse: collapse;
            margin-top: 6px;
            margin-bottom: 12px;
            font-size: {{ $tdFont }};
        }
        table.matrix-table th {
            background: #003725;
            color: #ffffff;
            font-weight: 700;
            text-align: center;
            vertical-align: middle;
            padding: {{ $cellPad }};
            border: 1px solid #003725;
            font-size: {{ $thFont }};
            line-height: 1.15;
            letter-spacing: -0.1px;
            text-transform: uppercase;
            word-wrap: break-word;
            overflow-wrap: break-word;
            white-space: normal;
        }
        table.matrix-table th.left { text-align: left; white-space: nowrap; }
        table.matrix-table td {
            padding: {{ $cellPad }};
            border: 1px solid #d1d5db;
            text-align: center;
            vertical-align: middle;
            word-wrap: break-word;
            overflow-wrap: break-word;
        }
        table.matrix-table td.left { text-align: left; font-weight: 700; color: #003725; white-space: nowrap; }
        table.matrix-table tr:nth-child(even) td { background: #f9fafb; }
        table.matrix-table tfoot td { background: #ecfdf5; font-weight: 800; color: #003725; border-top: 2px solid #003725; }
        .sig-table { width: 100%; margin-top: 12px; border-collapse: collapse; page-break-inside: avoid; }
        .sig-table td { width: 33.3%; vertical-align: top; padding-right: 16px; font-size: 7.5pt; }
        .sig-line { margin-top: 18px; border-bottom: 1px solid #111827; font-weight: 800; text-transform: uppercase; padding-bottom: 2px; }
        .sig-role { font-size: 7pt; color: #4b5563; margin-top: 2px; }
        .doc-footer { margin-top: 10px; padding-top: 4px; border-top: 1px solid #e5e7eb; font-size: 6.5pt; color: #6b7280; }
    </style>
</head>
<body>
    <div class="letterhead">
        <table style="width:100%; border-collapse:collapse;">
            <tr>
                <td style="width:112px; vertical-align:middle; white-space:nowrap;">
                    <img src="{{ public_path('da logo.jpg') }}" alt="DA Logo" style="width:48px; height:48px; vertical-align:middle; margin-right:6px;">
                    <img src="{{ public_path('ocag logo.png') }}" alt="OCAG Logo" style="width:48px; height:48px; vertical-align:middle;">
                </td>
                <td style="vertical-align:middle;">
                    <div class="republic">Republic of the Philippines • Department of Agriculture</div>
                    <div class="agency">{{ $config['agency'] }}</div>
                    <div class="report-title">{{ $config['title'] }}</div>
                    @if (!empty($config['subtitle']))
                        <div class="report-subtitle">{{ $config['subtitle'] }}</div>
                    @endif
                </td>
                <td style="text-align:right; vertical-align:top; font-size:7.5pt; color:#4b5563;">
                    <div><strong>Generated:</strong> {{ $config['generated_at'] }}</div>
                    <div><strong>Barangays:</strong> {{ count($matrixRows) }}</div>
                    <div><strong>Grand Total:</strong> {{ number_format($grandTotal) }}</div>
                </td>
            </tr>
        </table>
    </div>

    <table class="matrix-table">
        <colgroup>
            <col style="width: {{ $brgyWidth }}%;">
            @foreach ($commodities as $commodity)
                <col style="width: {{ $commWidth }}%;">
            @endforeach
            <col style="width: {{ $totalWidth }}%;">
        </colgroup>
        <thead>
            <tr>
                <th class="left">Barangay</th>
                @foreach ($commodities as $commodity)
                    <th>{{ $commodity }}</th>
                @endforeach
                <th>Total</th>
            </tr>
        </thead>
        <tbody>
            @forelse ($matrixRows as $row)
                <tr>
                    <td class="left">{{ $row['barangay'] }}</td>
                    @foreach ($commodities as $commodity)
                        <td>{{ $row['counts'][$commodity] ?? 0 }}</td>
                    @endforeach
                    <td style="font-weight:700;">{{ $row['total'] }}</td>
                </tr>
            @empty
                <tr>
                    <td colspan="{{ count($commodities) + 2 }}" style="padding:16px; color:#6b7280;">
                        No barangay commodity records available for the selected period.
                    </td>
                </tr>
            @endforelse
        </tbody>
        @if (count($matrixRows) > 0)
            <tfoot>
                <tr>
                    <td class="left">GRAND TOTAL</td>
                    @foreach ($commodities as $commodity)
                        <td>{{ $colTotals[$commodity] ?? 0 }}</td>
                    @endforeach
                    <td>{{ $grandTotal }}</td>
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
        Generated via AgroProfiler Information System • Barangay Commodity Matrix • {{ $config['generated_at'] }}
    </div>
</body>
</html>
