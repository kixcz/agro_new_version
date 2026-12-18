<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\DistributionRecordItem;
use App\Models\DistributionRecord;
use App\Models\AllocationPolicy;
use App\Models\Farmer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;
use Inertia\Inertia;

class DistributionRecordItemController extends Controller
{
    /**
     * Display all items for a specific distribution record.
     */
    public function index(DistributionRecord $distributionRecord): \Inertia\Response
    {
        $items = DistributionRecordItem::with(['allocationPolicy', 'acknowledgement', 'user', 'approver'])
            ->where('distribution_record_id', $distributionRecord->id)
            ->orderBy('farmer_lfid', 'asc')
            ->get();

        return Inertia::render('admin/distribution-records/items', [
            'distributionRecord' => $distributionRecord,
            'items' => $items,
            'allocationPolicies' => AllocationPolicy::orderBy('created_at', 'desc')->get(),
        ]);
    }

    /**
     * Store a new distribution record item.
     */
    public function store(Request $request): \Illuminate\Http\RedirectResponse
    {
        $validated = $request->validate([
            'distribution_record_id' => 'required|exists:distribution_records,id',
            'farmer_lfid' => 'required|string|max:255',
            'quantity_allocated' => 'required|numeric|min:0',
            'allocation_policy_id' => 'nullable|exists:allocation_policies,id',
            'status' => 'required|in:pending,received',
        ]);

        // Add the authenticated user ID
        $validated['user_id'] = auth()->id();

        $item = DistributionRecordItem::create($validated);

        // Update total quantity in parent distribution record
        $distributionRecord = DistributionRecord::find($validated['distribution_record_id']);
        if ($distributionRecord) {
            $totalQty = DistributionRecordItem::where('distribution_record_id', $distributionRecord->id)
                ->sum('quantity_allocated');
            $distributionRecord->update(['total_quantity' => $totalQty]);

            $this->logFolderAudit($request, $distributionRecord->id, 'created', [], [
                'farmer_lfid' => $item->farmer_lfid,
                'quantity_allocated' => $item->quantity_allocated,
                'status' => $item->status,
            ], "added beneficiary {$item->farmer_lfid} (Qty: {$item->quantity_allocated}) to {$distributionRecord->distribution_name}");
        }

        return back()->with('success', 'Distribution item added successfully.');
    }

    /**
     * Update an existing distribution record item.
     */
    public function update(Request $request, DistributionRecordItem $distributionRecordItem): \Illuminate\Http\RedirectResponse
    {
        $validated = $request->validate([
            'distribution_record_id' => 'required|exists:distribution_records,id',
            'farmer_lfid' => 'required|string|max:255',
            'quantity_allocated' => 'required|numeric|min:0',
            'allocation_policy_id' => 'nullable|exists:allocation_policies,id',
            'status' => 'required|in:pending,received',
        ]);

        $oldValues = [];
        $newValues = [];
        foreach (['farmer_lfid', 'quantity_allocated', 'status', 'allocation_policy_id'] as $field) {
            $prev = $distributionRecordItem->{$field};
            $next = $validated[$field] ?? null;
            if ((string) ($prev ?? '') !== (string) ($next ?? '')) {
                $oldValues[$field] = $prev ?? '';
                $newValues[$field] = $next ?? '';
            }
        }

        $distributionRecordItem->update($validated);

        // Update total quantity in parent distribution record
        $distributionRecord = DistributionRecord::find($validated['distribution_record_id']);
        if ($distributionRecord) {
            $totalQty = DistributionRecordItem::where('distribution_record_id', $distributionRecord->id)
                ->sum('quantity_allocated');
            $distributionRecord->update(['total_quantity' => $totalQty]);

            if (!empty($newValues)) {
                $fields = implode(', ', array_keys($newValues));
                $this->logFolderAudit(
                    $request,
                    $distributionRecord->id,
                    'updated',
                    $oldValues,
                    $newValues,
                    "updated beneficiary {$distributionRecordItem->farmer_lfid} ({$fields}) in {$distributionRecord->distribution_name}"
                );
            }
        }

        return back()->with('success', 'Distribution item updated successfully.');
    }

    /**
     * Delete a distribution record item.
     */
    public function destroy(Request $request, DistributionRecordItem $distributionRecordItem): \Illuminate\Http\RedirectResponse
    {
        $distributionRecordId = $distributionRecordItem->distribution_record_id;
        $deletedSnapshot = [
            'farmer_lfid' => $distributionRecordItem->farmer_lfid,
            'quantity_allocated' => $distributionRecordItem->quantity_allocated,
            'status' => $distributionRecordItem->status,
        ];
        $distributionRecordItem->delete();

        // Update total quantity in parent distribution record
        $distributionRecord = DistributionRecord::find($distributionRecordId);
        if ($distributionRecord) {
            $totalQty = DistributionRecordItem::where('distribution_record_id', $distributionRecordId)
                ->sum('quantity_allocated');
            $distributionRecord->update(['total_quantity' => $totalQty]);

            $this->logFolderAudit(
                $request,
                $distributionRecordId,
                'deleted',
                $deletedSnapshot,
                [],
                "removed beneficiary {$deletedSnapshot['farmer_lfid']} from {$distributionRecord->distribution_name}"
            );
        }

        return back()->with('success', 'Distribution item deleted successfully.');
    }

    /**
     * Return audit & download history for a specific distribution record folder.
     */
    public function auditLogs(DistributionRecord $distributionRecord): JsonResponse
    {
        return response()->json([
            'audit_logs' => $this->fetchFolderAuditLogs($distributionRecord->id),
        ]);
    }

    /**
     * Return formatted beneficiary rows for the live Distribution Report preview.
     */
    public function reportPreview(DistributionRecord $distributionRecord): JsonResponse
    {
        $distributionRecord->loadMissing('allocationType');
        $rows = $this->buildReportRows($distributionRecord);

        return response()->json([
            'folder' => [
                'id' => $distributionRecord->id,
                'name' => $distributionRecord->distribution_name,
                'allocation_type' => $distributionRecord->allocationType?->name ?? 'General Allocation',
                'release_date' => $distributionRecord->release_date ? $distributionRecord->release_date->format('F d, Y') : '—',
                'total_quantity' => round((float) $distributionRecord->total_quantity, 2),
            ],
            'rows' => $rows,
            'summary' => [
                'total_beneficiaries' => count($rows),
                'received_count' => collect($rows)->where('status', 'Received')->count(),
                'pending_count' => collect($rows)->where('status', 'Pending')->count(),
                'total_quantity' => round(collect($rows)->sum('quantity_raw'), 2),
            ],
        ]);
    }

    /**
     * Render the formal printable/PDF Distribution Report with configurable heading,
     * columns, layout orientation, and signatories, and log the download in AuditLog.
     */
    public function printReport(Request $request, DistributionRecord $distributionRecord)
    {
        $distributionRecord->loadMissing('allocationType');
        $rows = $this->buildReportRows($distributionRecord);

        $defaultColumns = ['farmer_lfid', 'farmer_name', 'barangay', 'quantity_allocated', 'status', 'acknowledgement_status', 'signature_blank'];
        $columnsParam = $request->get('columns');
        $selectedColumns = is_string($columnsParam) && trim($columnsParam) !== ''
            ? array_values(array_filter(explode(',', $columnsParam)))
            : $defaultColumns;

        $config = [
            'agency' => $request->get('agency', 'Office of the City Agriculturist'),
            'title' => $request->get('title', $distributionRecord->distribution_name . ' — Distribution Report'),
            'subtitle' => $request->get('subtitle', 'Official Agricultural Input Distribution Masterlist'),
            'orientation' => $request->get('orientation', 'landscape') === 'portrait' ? 'portrait' : 'landscape',
            'prepared_by' => $request->get('prepared_by', trim(($request->user()?->first_name ?? '') . ' ' . ($request->user()?->last_name ?? '')) ?: 'System Administrator'),
            'prepared_by_title' => $request->get('prepared_by_title', 'Distribution Officer / Encoder'),
            'reviewed_by' => $request->get('reviewed_by', 'Agricultural Program Coordinator'),
            'reviewed_by_title' => $request->get('reviewed_by_title', 'Reviewed / Verified By'),
            'approved_by' => $request->get('approved_by', 'City / Municipal Agriculturist'),
            'approved_by_title' => $request->get('approved_by_title', 'Approved / Noted By'),
            'columns' => $selectedColumns,
            'generated_at' => now()->format('F d, Y h:i A'),
        ];

        $this->logFolderAudit(
            $request,
            $distributionRecord->id,
            'downloaded',
            [],
            [
                'report_title' => $config['title'],
                'orientation' => $config['orientation'],
                'columns' => implode(', ', $selectedColumns),
                'beneficiaries' => count($rows),
            ],
            "downloaded formal distribution report \"{$config['title']}\" ({$config['orientation']})"
        );

        $pdf = \Barryvdh\DomPDF\Facade\Pdf::loadView('pdf.distribution-report', [
            'folder' => $distributionRecord,
            'rows' => $rows,
            'config' => $config,
            'isPdf' => true,
            'summary' => [
                'total_beneficiaries' => count($rows),
                'received_count' => collect($rows)->where('status', 'Received')->count(),
                'pending_count' => collect($rows)->where('status', 'Pending')->count(),
                'total_quantity' => round(collect($rows)->sum('quantity_raw'), 2),
            ],
        ])->setPaper('letter', $config['orientation'])->setOption('isRemoteEnabled', true);

        return $pdf->download('distribution-report-' . $distributionRecord->id . '-' . now()->format('Ymd-His') . '.pdf');
    }

    protected function buildReportRows(DistributionRecord $distributionRecord): array
    {
        $items = DistributionRecordItem::with(['allocationPolicy', 'acknowledgement', 'user'])
            ->where('distribution_record_id', $distributionRecord->id)
            ->orderBy('farmer_lfid', 'asc')
            ->get();

        $lfids = $items->pluck('farmer_lfid')->filter()->unique()->values();
        $farmersByLfid = Farmer::with(['profile', 'address'])
            ->whereIn('lfid', $lfids)
            ->get()
            ->keyBy('lfid');

        return $items->map(function (DistributionRecordItem $item) use ($farmersByLfid) {
            $farmer = $farmersByLfid->get($item->farmer_lfid);
            $farmerName = $farmer
                ? trim(($farmer->first_name ?? $farmer->profile?->first_name ?? '') . ' ' . ($farmer->last_name ?? $farmer->profile?->last_name ?? ''))
                : '—';
            $barangay = $farmer?->barangay ?? $farmer?->address?->barangay ?? '—';
            $rsbsa = $farmer?->rsbsa_number ?? '—';

            return [
                'id' => $item->id,
                'farmer_lfid' => $item->farmer_lfid,
                'farmer_name' => $farmerName ?: '—',
                'rsbsa_number' => $rsbsa,
                'barangay' => $barangay,
                'quantity_raw' => (float) $item->quantity_allocated,
                'quantity_allocated' => number_format((float) $item->quantity_allocated, 2),
                'status' => ucfirst($item->status ?? 'pending'),
                'policy' => $item->allocationPolicy?->name ?? 'Manual',
                'acknowledgement_status' => $item->acknowledgement ? 'Acknowledged' : 'Pending',
                'received_date' => $item->acknowledgement?->created_at?->format('M d, Y') ?? '—',
                'signature_blank' => '',
            ];
        })->values()->toArray();
    }

    protected function logFolderAudit(Request $request, int $folderId, string $event, array $oldValues, array $newValues, string $actionText): void
    {
        $user = $request->user();
        $userName = $user?->full_name ?? trim(($user?->first_name ?? '') . ' ' . ($user?->last_name ?? '')) ?: 'Admin';

        AuditLog::create([
            'user_id' => $user?->id,
            'user_type' => $user?->role?->name ?? 'admin',
            'event' => $event,
            'module' => 'distribution-records',
            'model_type' => DistributionRecord::class,
            'model_id' => $folderId,
            'old_values' => !empty($oldValues) ? $oldValues : null,
            'new_values' => !empty($newValues) ? $newValues : null,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'description' => "{$userName} {$actionText}",
        ]);
    }

    protected function fetchFolderAuditLogs(int $folderId): array
    {
        return AuditLog::with('user')
            ->where('module', 'distribution-records')
            ->where('model_type', DistributionRecord::class)
            ->where('model_id', $folderId)
            ->latest()
            ->limit(60)
            ->get()
            ->map(function (AuditLog $log) {
                $userName = $log->user
                    ? trim(($log->user->first_name ?? '') . ' ' . ($log->user->last_name ?? '')) ?: $log->user->email
                    : 'System';

                return [
                    'id' => $log->id,
                    'event' => $log->event,
                    'user_name' => $userName,
                    'user_role' => $log->user_type ?? 'admin',
                    'description' => $log->description,
                    'old_values' => $log->old_values ?? [],
                    'new_values' => $log->new_values ?? [],
                    'created_at' => $log->created_at?->format('M d, Y h:i A'),
                ];
            })
            ->values()
            ->toArray();
    }

    /**
     * Export distribution items to CSV.
     */
    public function exportCsv(DistributionRecord $distributionRecord)
    {
        $items = DistributionRecordItem::with(['allocationPolicy', 'acknowledgement'])
            ->where('distribution_record_id', $distributionRecord->id)
            ->orderBy('farmer_lfid', 'asc')
            ->get();

        $filename = 'distribution_' . str_replace(' ', '_', $distributionRecord->distribution_name) . '_' . date('Y-m-d_His') . '.csv';

        header('Content-Type: text/csv');
        header('Content-Disposition: attachment; filename="' . $filename . '"');

        $output = fopen('php://output', 'w');
        
        // CSV Header
        fputcsv($output, [
            'Farmer LFID',
            'Quantity Allocated',
            'Status',
            'Allocation Policy',
            'Acknowledged',
            'Received At',
            'Notes'
        ]);

        // CSV Data
        foreach ($items as $item) {
            fputcsv($output, [
                $item->farmer_lfid,
                $item->quantity_allocated,
                $item->status,
                $item->allocationPolicy?->name ?? '-',
                $item->acknowledgement ? 'Yes' : 'No',
                $item->acknowledgement?->received_at?->format('Y-m-d H:i') ?? '-',
                $item->acknowledgement?->notes ?? '-'
            ]);
        }

        fclose($output);
        exit;
    }
}
