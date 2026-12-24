<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="en">
<head>
    <meta charset="UTF-8">
    <title>{{ $config['title'] }} - AgroProfiler</title>
    <style>
        @page {
            size: letter {{ $config['orientation'] }};
            margin: 0.45in;
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: Arial, Helvetica, sans-serif;
            font-size: 8.5pt;
            color: #111827;
            line-height: 1.35;
        }
        .letterhead {
            border-bottom: 2.5px solid #003725;
            padding-bottom: 10px;
            margin-bottom: 14px;
        }
        .republic { font-size: 7.5pt; text-transform: uppercase; letter-spacing: 0.8px; color: #4b5563; font-weight: 600; }
        .agency { font-size: 11pt; font-weight: 800; color: #003725; text-transform: uppercase; }
        .report-title { font-size: 13pt; font-weight: 800; color: #111827; margin-top: 2px; }
        .report-subtitle { font-size: 8pt; color: #4b5563; }
        table.report-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 10px;
            margin-bottom: 22px;
            font-size: 8pt;
        }
        table.report-table th {
            background: #003725;
            color: #ffffff;
            font-weight: 700;
            text-align: left;
            padding: 6px 7px;
            border: 1px solid #003725;
            text-transform: uppercase;
            font-size: 7.4pt;
        }
        table.report-table td {
            padding: 5px 7px;
            border: 1px solid #d1d5db;
            vertical-align: top;
        }
        table.report-table tr:nth-child(even) td { background: #f9fafb; }
        .sig-table { width: 100%; margin-top: 24px; border-collapse: collapse; }
        .sig-table td { width: 33.3%; vertical-align: top; padding-right: 16px; font-size: 8pt; }
        .sig-line { margin-top: 26px; border-bottom: 1px solid #111827; font-weight: 800; text-transform: uppercase; padding-bottom: 2px; }
        .sig-role { font-size: 7.5pt; color: #4b5563; margin-top: 2px; }
        .doc-footer { margin-top: 18px; padding-top: 6px; border-top: 1px solid #e5e7eb; font-size: 7pt; color: #6b7280; }
    </style>
</head>
<body>
    @php
        $columnLabels = [
            'created_at' => 'Timestamp',
            'user_name' => 'User',
            'user_type' => 'Role',
            'event' => 'Event',
            'module' => 'Module',
            'description' => 'Description',
            'ip_address' => 'IP Address',
        ];
        $cols = $config['columns'] ?? array_keys($columnLabels);
    @endphp

    <div class="letterhead">
        <table style="width:100%; border-collapse:collapse;">
            <tr>
                <td style="width:112px; vertical-align:middle; white-space:nowrap;">
                    @if (!empty($isPdf))
                        <img src="{{ public_path('da logo.jpg') }}" alt="DA Logo" style="width:48px; height:48px; vertical-align:middle; margin-right:6px;">
                        <img src="{{ public_path('ocag logo.png') }}" alt="OCAG Logo" style="width:48px; height:48px; vertical-align:middle;">
                    @endif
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
                    <div><strong>Total Entries:</strong> {{ $summary['total_logs'] }}</div>
                    <div><strong>Unique Users:</strong> {{ $summary['unique_users'] }}</div>
                </td>
            </tr>
        </table>
    </div>

    <table class="report-table">
        <thead>
            <tr>
                <th style="width:28px; text-align:center;">#</th>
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
                    <td style="text-align:center; font-weight:700;">{{ $idx + 1 }}</td>
                    @foreach ($cols as $col)
                        @if (isset($columnLabels[$col]))
                            <td>{{ $row[$col] ?? '—' }}</td>
                        @endif
                    @endforeach
                </tr>
            @empty
                <tr>
                    <td colspan="{{ count($cols) + 1 }}" style="text-align:center; padding:16px; color:#6b7280;">
                        No audit log entries match the selected filters.
                    </td>
                </tr>
            @endforelse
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
        Generated via AgroProfiler Information System • Official System Audit Trail • {{ $config['generated_at'] }}
    </div>
</body>
</html>
