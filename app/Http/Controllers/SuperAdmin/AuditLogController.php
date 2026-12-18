<?php

namespace App\Http\Controllers\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\User;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AuditLogController extends Controller
{
    /**
     * Display audit logs page.
     */
    public function index(Request $request): Response
    {
        $query = AuditLog::with('user:id,first_name,last_name,email,avatar')
            ->orderBy('created_at', 'desc');

        // Filter by event type
        if ($request->filled('event')) {
            $query->where('event', $request->event);
        }

        // Filter by module
        if ($request->filled('module')) {
            $query->where('module', $request->module);
        }

        // Filter by user
        if ($request->filled('user_id')) {
            $query->where('user_id', $request->user_id);
        }

        // Filter by date range
        if ($request->filled('start_date')) {
            $query->whereDate('created_at', '>=', $request->start_date);
        }
        if ($request->filled('end_date')) {
            $query->whereDate('created_at', '<=', $request->end_date);
        }

        // Search
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('description', 'like', "%{$search}%")
                  ->orWhere('module', 'like', "%{$search}%")
                  ->orWhere('event', 'like', "%{$search}%");
            });
        }

        $auditLogs = $query->paginate(20)->withQueryString();

        // Transform data
        $auditLogs->getCollection()->transform(function ($log) {
            return [
                'id' => $log->id,
                'user_id' => $log->user_id,
                'user_type' => $log->user_type,
                'event' => $log->event,
                'module' => $log->module,
                'model_type' => $log->model_type,
                'model_id' => $log->model_id,
                'old_values' => $log->old_values,
                'new_values' => $log->new_values,
                'ip_address' => $log->ip_address,
                'user_agent' => $log->user_agent,
                'description' => $log->formatted_description,
                'created_at' => $log->created_at,
                'user' => $log->user ? [
                    'id' => $log->user->id,
                    'full_name' => $log->user->full_name,
                    'email' => $log->user->email,
                    'avatar' => $log->user->avatar,
                ] : null,
            ];
        });

        // Get unique modules and events for filters
        $modules = AuditLog::distinct()->pluck('module')->sort()->values();
        $events = AuditLog::distinct()->pluck('event')->sort()->values();
        $users = User::orderBy('first_name')->get(['id', 'first_name', 'last_name', 'email']);

        return Inertia::render('super_admin/audit-logs', [
            'auditLogs' => $auditLogs,
            'modules' => $modules,
            'events' => $events,
            'users' => $users,
            'filters' => $request->only(['event', 'module', 'user_id', 'start_date', 'end_date', 'search']),
        ]);
    }

    /**
     * Get audit log details.
     */
    public function show(AuditLog $auditLog): array
    {
        $auditLog->load('user:id,first_name,last_name,email,avatar');
        
        return [
            'id' => $auditLog->id,
            'user_id' => $auditLog->user_id,
            'user_type' => $auditLog->user_type,
            'event' => $auditLog->event,
            'module' => $auditLog->module,
            'model_type' => $auditLog->model_type,
            'model_id' => $auditLog->model_id,
            'old_values' => $auditLog->old_values,
            'new_values' => $auditLog->new_values,
            'ip_address' => $auditLog->ip_address,
            'user_agent' => $auditLog->user_agent,
            'description' => $auditLog->formatted_description,
            'created_at' => $auditLog->created_at,
            'user' => $auditLog->user ? [
                'id' => $auditLog->user->id,
                'full_name' => $auditLog->user->full_name,
                'email' => $auditLog->user->email,
                'avatar' => $auditLog->user->avatar,
                'role' => $auditLog->user->role,
            ] : null,
        ];
    }

    /**
     * Return filtered audit log rows for live Report Configurator preview.
     */
    public function reportPreview(Request $request): JsonResponse
    {
        $rows = $this->buildFilteredReportRows($request);

        return response()->json([
            'rows' => $rows,
            'summary' => [
                'total_logs' => count($rows),
                'unique_users' => collect($rows)->pluck('user_name')->unique()->count(),
                'unique_modules' => collect($rows)->pluck('module')->unique()->count(),
            ],
        ]);
    }

    /**
     * Export configurable Audit Logs formal report as PDF, DOCX (Word), or CSV.
     */
    public function exportReport(Request $request)
    {
        $rows = $this->buildFilteredReportRows($request);
        $format = strtolower((string) $request->get('format', 'pdf'));
        if (!in_array($format, ['pdf', 'docx', 'csv'], true)) {
            $format = 'pdf';
        }

        $defaultColumns = ['created_at', 'user_name', 'user_type', 'event', 'module', 'description', 'ip_address'];
        $columnsParam = $request->get('columns');
        $selectedColumns = is_string($columnsParam) && trim($columnsParam) !== ''
            ? array_values(array_filter(explode(',', $columnsParam)))
            : $defaultColumns;

        $config = [
            'agency' => $request->get('agency', 'Office of the City Agriculturist'),
            'title' => $request->get('title', 'Official System Audit Logs Report'),
            'subtitle' => $request->get('subtitle', 'AgroProfiler Security, Activity & Data Change Trail'),
            'orientation' => $request->get('orientation', 'landscape') === 'portrait' ? 'portrait' : 'landscape',
            'prepared_by' => $request->get('prepared_by', trim(($request->user()?->first_name ?? '') . ' ' . ($request->user()?->last_name ?? '')) ?: 'Super Administrator'),
            'prepared_by_title' => $request->get('prepared_by_title', 'System Administrator'),
            'reviewed_by' => $request->get('reviewed_by', 'Information Security / Audit Officer'),
            'reviewed_by_title' => $request->get('reviewed_by_title', 'Reviewed / Verified By'),
            'approved_by' => $request->get('approved_by', 'City / Municipal Agriculturist'),
            'approved_by_title' => $request->get('approved_by_title', 'Approved / Noted By'),
            'columns' => $selectedColumns,
            'generated_at' => now()->format('F d, Y h:i A'),
        ];

        $actor = $request->user();
        $actorName = $actor?->full_name ?? trim(($actor?->first_name ?? '') . ' ' . ($actor?->last_name ?? '')) ?: 'Super Admin';

        AuditLog::create([
            'user_id' => $actor?->id,
            'user_type' => $actor?->role?->name ?? 'super admin',
            'event' => 'downloaded',
            'module' => 'audit-logs',
            'model_type' => AuditLog::class,
            'model_id' => 0,
            'old_values' => null,
            'new_values' => [
                'format' => strtoupper($format),
                'report_title' => $config['title'],
                'columns' => implode(', ', $selectedColumns),
                'records_count' => count($rows),
            ],
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'description' => "{$actorName} exported Audit Logs report as " . strtoupper($format) . " (\"{$config['title']}\")",
        ]);

        $timestamp = now()->format('Ymd-His');

        if ($format === 'csv') {
            $columnLabels = [
                'created_at' => 'Timestamp',
                'user_name' => 'User',
                'user_type' => 'Role',
                'event' => 'Event',
                'module' => 'Module',
                'description' => 'Description',
                'ip_address' => 'IP Address',
            ];

            return response()->streamDownload(function () use ($rows, $selectedColumns, $columnLabels) {
                $out = fopen('php://output', 'w');
                fputcsv($out, array_map(fn ($c) => $columnLabels[$c] ?? $c, $selectedColumns));
                foreach ($rows as $row) {
                    fputcsv($out, array_map(fn ($c) => $row[$c] ?? '', $selectedColumns));
                }
                fclose($out);
            }, "audit-logs-report-{$timestamp}.csv", [
                'Content-Type' => 'text/csv; charset=UTF-8',
            ]);
        }

        $viewData = [
            'rows' => $rows,
            'config' => $config,
            'isPdf' => $format === 'pdf',
            'isDocx' => $format === 'docx',
            'summary' => [
                'total_logs' => count($rows),
                'unique_users' => collect($rows)->pluck('user_name')->unique()->count(),
                'unique_modules' => collect($rows)->pluck('module')->unique()->count(),
            ],
        ];

        if ($format === 'docx') {
            $html = view('pdf.audit-logs-report', $viewData)->render();
            return response($html, 200, [
                'Content-Type' => 'application/vnd.ms-word; charset=UTF-8',
                'Content-Disposition' => "attachment; filename=\"audit-logs-report-{$timestamp}.doc\"",
            ]);
        }

        $pdf = Pdf::loadView('pdf.audit-logs-report', $viewData)
            ->setPaper('letter', $config['orientation'])
            ->setOption('isRemoteEnabled', false);

        return $pdf->download("audit-logs-report-{$timestamp}.pdf");
    }

    protected function buildFilteredReportRows(Request $request): array
    {
        $query = AuditLog::with('user:id,first_name,last_name,email')
            ->orderBy('created_at', 'desc');

        if ($request->filled('event') && $request->event !== 'all') {
            $query->where('event', $request->event);
        }
        if ($request->filled('module') && $request->module !== 'all') {
            $query->where('module', $request->module);
        }
        if ($request->filled('user_id') && $request->user_id !== 'all') {
            $query->where('user_id', $request->user_id);
        }
        if ($request->filled('start_date')) {
            $query->whereDate('created_at', '>=', $request->start_date);
        }
        if ($request->filled('end_date')) {
            $query->whereDate('created_at', '<=', $request->end_date);
        }
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('description', 'like', "%{$search}%")
                  ->orWhere('module', 'like', "%{$search}%")
                  ->orWhere('event', 'like', "%{$search}%");
            });
        }

        return $query->limit(500)->get()->map(function (AuditLog $log) {
            $userName = $log->user
                ? trim(($log->user->first_name ?? '') . ' ' . ($log->user->last_name ?? '')) ?: $log->user->email
                : 'System';

            return [
                'id' => $log->id,
                'created_at' => $log->created_at?->format('M d, Y h:i A') ?? '—',
                'user_name' => $userName,
                'user_type' => ucfirst($log->user_type ?? 'system'),
                'event' => ucfirst($log->event ?? 'action'),
                'module' => ucfirst(str_replace('-', ' ', $log->module ?? 'general')),
                'description' => $log->formatted_description,
                'ip_address' => $log->ip_address ?: '—',
            ];
        })->values()->toArray();
    }
}
