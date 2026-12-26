<?php

namespace App\Http\Controllers\Admin;

use App\Events\FarmerCreated;
use App\Events\FarmerUpdated;
use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Category;
use App\Models\Commodity;
use App\Models\Farmer;
use App\Models\FarmerDocument;
use App\Models\Farm;
use App\Models\Organization;
use App\Models\Program;
use App\Models\Variety;
use App\Services\LfidGenerator;
use App\Services\QrCodeGenerator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\View\View;
use Inertia\Inertia;
use Inertia\Response;

class FarmerController extends Controller
{
    /**
     * Display farmers page.
     */
    public function index(): Response
    {
        $farmers = Farmer::with([
            'profile',
            'address',
            'contact',
            'spouse',
            'household',
            'education',
            'emergencyContact',
            'mainLivelihood',
            'farmingActivities.commodity',
            'farmingActivities.variety',
            'farmworkerLivelihood',
            'fisherfolkLivelihood',
            'agriYouthLivelihood',
            'income',
            'farms',
            'documents',
            'memberships.organization',
            'cropRotations',
            'farmerAssignments',
            'organizationMemberships'
        ])
            ->orderBy('last_name', 'asc')
            ->orderBy('first_name', 'asc')
            ->get();

        $commodities = Commodity::orderBy('name', 'asc')->get(['id', 'name', 'category_id']);
        $varieties = Variety::orderBy('name', 'asc')->get(['id', 'name', 'commodity_id']);
        $categories = Category::orderBy('name', 'asc')->get(['id', 'name']);
        $organizations = Organization::orderBy('name', 'asc')->get(['id', 'name', 'type']);
        $programs = Program::orderBy('program_name', 'asc')->get(['id', 'program_name']);

        return Inertia::render('admin/farmers', [
            'farmers' => $farmers,
            'categories' => $categories,
            'commodities' => $commodities,
            'varieties' => $varieties,
            'organizations' => $organizations,
            'programs' => $programs,
        ]);
    }

    /**
     * Display farmer profile.
     */
    public function show(Farmer $farmer): Response
    {
        $farmer->load([
            'profile',
            'address',
            'contact',
            'spouse',
            'household',
            'education',
            'emergencyContact',
            'mainLivelihood',
            'farmingActivities.commodity',
            'farmingActivities.variety',
            'farmworkerLivelihood',
            'fisherfolkLivelihood',
            'agriYouthLivelihood',
            'income',
            'farms.farmParcels.commodity',
            'farms.farmParcels.variety',
            'documents.uploadedBy',
            'memberships.organization',
            'cropRotations',
            'farmerAssignments',
            'organizationMemberships'
        ]);

        // Calculate household members count from household table
        $householdMembersCount = 0;
        if ($farmer->household) {
            $householdMembersCount = $farmer->household->no_living_household_members;
        }

        // Get crops planted from farming activities
        $cropsPlanted = [];
        if ($farmer->farmingActivities && $farmer->farmingActivities->isNotEmpty()) {
            $cropsPlanted = $farmer->farmingActivities
                ->filter(fn($activity) => $activity->commodity)
                ->unique('commodity_id')
                ->pluck('commodity.name')
                ->filter()
                ->values()
                ->toArray();
        }

        // Get allocation history - all distribution items for this farmer
        $allocationHistory = \App\Models\DistributionRecordItem::with([
            'distributionRecord.allocationType.program',
            'distributionRecord.allocationType.unitOfMeasurement',
            'acknowledgement'
        ])
            ->where('farmer_lfid', $farmer->lfid)
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function($item) {
                return [
                    'id' => $item->id,
                    'distribution_record_id' => $item->distribution_record_id,
                    'distribution_name' => $item->distributionRecord->distribution_name ?? 'N/A',
                    'allocation_type' => $item->distributionRecord->allocationType->name ?? 'N/A',
                    'program_name' => $item->distributionRecord->allocationType->program->program_name ?? 'N/A',
                    'quantity_allocated' => $item->quantity_allocated,
                    'unit' => $item->distributionRecord->allocationType->unitOfMeasurement->name ?? 'units',
                    'status' => $item->status,
                    'photo_proof' => $item->photo_proof ?: $item->acknowledgement?->photo_proof,
                    'notes' => $item->notes ?: $item->acknowledgement?->notes,
                    'release_date' => $item->distributionRecord->release_date,
                    'received_at' => $item->acknowledgement?->received_at,
                    'received_by' => $item->acknowledgement?->received_by,
                    'created_at' => $item->created_at,
                ];
            });

        // Get farm IDs for this farmer
        $farmIds = $farmer->farms->pluck('id')->toArray();

        // Get crop monitoring history - linked via farmer_id or farm_id
        $cropMonitoringReports = \App\Models\CropMonitoringItem::with(['folder', 'farm'])
            ->where(function ($q) use ($farmer, $farmIds) {
                $q->where('farmer_id', $farmer->id);
                if (!empty($farmIds)) {
                    $q->orWhereIn('farm_id', $farmIds);
                }
            })
            ->orderByDesc('observation_date')
            ->orderByDesc('created_at')
            ->get()
            ->map(function ($item) {
                return [
                    'id' => $item->crop_monitoring_item_id,
                    'folder_id' => $item->folder_id,
                    'folder_name' => $item->folder?->folder_name ?? 'Monitoring Folder',
                    'farm_id' => $item->farm_id,
                    'farm_fid' => $item->farm?->fid ?? null,
                    'item_name' => $item->item_name,
                    'crop_stage' => $item->crop_stage ?? 'Field Inspection',
                    'status' => $item->status ?? 'verified',
                    'description' => $item->description,
                    'observation_date' => $item->observation_date ?? $item->created_at,
                    'temperature' => $item->temperature,
                    'humidity' => $item->humidity,
                    'weather_condition' => $item->weather_condition,
                    'media_path' => $item->media_path,
                    'created_at' => $item->created_at,
                ];
            });

        // Get crop damage history - linked via farmer_id or farm_id
        $cropDamageHistory = \App\Models\CropDamageRecordItem::with([
            'cropDamageRecord',
            'farm',
            'damageType.damageCategory'
        ])
            ->where(function ($q) use ($farmer, $farmIds) {
                $q->where('farmer_id', $farmer->id);
                if (!empty($farmIds)) {
                    $q->orWhereIn('farm_id', $farmIds);
                }
            })
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function($item) {
                return [
                    'id' => $item->crop_damage_record_item_id,
                    'damage_record_id' => $item->crop_damage_record_id,
                    'record_name' => $item->cropDamageRecord?->name ?? 'Damage Record',
                    'farm_id' => $item->farm_id,
                    'farm_fid' => $item->farm?->fid ?? null,
                    'commodity_name' => $item->commodity_name,
                    'variety_name' => $item->variety_name,
                    'damage_type_id' => $item->damage_type_id,
                    'damage_type' => $item->damageType?->damage_type_name ?? 'N/A',
                    'damage_category' => $item->damageType?->damageCategory?->damage_category_name ?? 'N/A',
                    'severity' => $item->damage_severity,
                    'status' => $item->status,
                    'photo_path' => $item->photo_path,
                    'photos' => $item->allPhotoPaths(),
                    'notes' => $item->notes,
                    'date_reported' => $item->cropDamageRecord?->recorded_date ?? $item->created_at,
                    'created_at' => $item->created_at,
                ];
            });

        // Get points summary
        $totalPoints = $farmer->farmerPoints()->verified()->sum('points');
        $activitiesCount = $farmer->farmerPoints()->verified()->count();
        $thisMonthPoints = $farmer->farmerPoints()->verified()->thisMonth()->sum('points');
        
        // Determine tier based on total points
        $currentTier = 'Seedling';
        if ($totalPoints >= 1000) {
            $currentTier = 'Gold';
        } elseif ($totalPoints >= 500) {
            $currentTier = 'Silver';
        } elseif ($totalPoints >= 200) {
            $currentTier = 'Bronze';
        }

        $pointsSummary = [
            'total_points' => $totalPoints,
            'current_tier' => $currentTier,
            'activities_count' => $activitiesCount,
            'this_month_points' => $thisMonthPoints,
        ];

        // Get points history
        $pointsHistory = $farmer->farmerPoints()
            ->with('farmer')
            ->orderBy('created_at', 'desc')
            ->limit(50)
            ->get()
            ->map(function($point) {
                return [
                    'id' => $point->id,
                    'activity_name' => $point->activity_name,
                    'description' => $point->description,
                    'category' => $point->category,
                    'points' => $point->points,
                    'status' => $point->status,
                    'icon' => $point->icon,
                    'is_manual' => $point->is_manual,
                    'created_at' => $point->created_at,
                ];
            });

        // Get reward redemption history
        $rewardHistory = $farmer->rewardRedemptions()
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function($redemption) {
                return [
                    'id' => $redemption->id,
                    'reward_type' => $redemption->reward_type,
                    'reward_name' => $redemption->reward_name,
                    'points_cost' => $redemption->points_cost,
                    'status' => $redemption->status,
                    'voucher_code' => $redemption->voucher_code,
                    'valid_until' => $redemption->valid_until,
                    'approved_at' => $redemption->approved_at,
                    'created_at' => $redemption->created_at,
                ];
            });

        // Get per-farmer audit trail (who added, updated, deleted, or downloaded RSBSA form)
        $auditLogs = AuditLog::with('user')
            ->whereIn('module', ['farmers', 'rsbsa-form'])
            ->where('model_type', Farmer::class)
            ->where('model_id', $farmer->id)
            ->latest()
            ->limit(150)
            ->get()
            ->map(function (AuditLog $log) {
                $userName = $log->user
                    ? trim(($log->user->first_name ?? '') . ' ' . ($log->user->last_name ?? '')) ?: $log->user->email
                    : 'System';

                return [
                    'id' => $log->id,
                    'event' => $log->event,
                    'module' => $log->module,
                    'user_name' => $userName,
                    'user_role' => $log->user_type ?? 'admin',
                    'description' => $log->description,
                    'old_values' => $log->old_values ?? [],
                    'new_values' => $log->new_values ?? [],
                    'created_at' => $log->created_at?->format('M d, Y h:i A'),
                ];
            })
            ->values();

        $distributionRecords = \Illuminate\Support\Facades\DB::table('distribution_records')
            ->select('id', 'distribution_name', 'release_date')
            ->orderByDesc('release_date')
            ->limit(100)
            ->get();

        $monitoringFolders = \Illuminate\Support\Facades\DB::table('crop_monitoring_folders')
            ->select('crop_monitoring_folder_id as id', 'folder_name')
            ->orderBy('folder_name')
            ->limit(100)
            ->get();

        $damageRecords = \Illuminate\Support\Facades\DB::table('crop_damage_records')
            ->select('crop_damage_record_id as id', 'name', 'damage_type_id')
            ->orderByDesc('recorded_date')
            ->limit(100)
            ->get();

        $damageTypes = \Illuminate\Support\Facades\DB::table('damage_types')
            ->select('damage_type_id as id', 'damage_type_name as name')
            ->orderBy('damage_type_name')
            ->get();

        return Inertia::render('admin/farmers/show', [
            'farmer' => array_merge($farmer->toArray(), [
                'household_members_count' => $householdMembersCount,
                'crops_planted' => $cropsPlanted,
                'allocation_history' => $allocationHistory,
                'crop_monitoring_reports' => $cropMonitoringReports,
                'crop_damage_history' => $cropDamageHistory,
                'points_summary' => $pointsSummary,
                'points_history' => $pointsHistory,
                'reward_history' => $rewardHistory,
                'audit_logs' => $auditLogs,
            ]),
            'profileLookups' => [
                'distributionRecords' => $distributionRecords,
                'monitoringFolders' => $monitoringFolders,
                'damageRecords' => $damageRecords,
                'damageTypes' => $damageTypes,
            ],
        ]);
    }

    /**
     * Store a new farmer.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate($this->getValidationRules(), [
            'rsbsa_number.unique' => 'This RSBSA number is already registered.',
        ]);

        // Handle enrollment updated timestamp
        if (isset($validated['enrollment_type']) && $validated['enrollment_type'] === 'updating') {
            $validated['enrollment_updated_at'] = now();
        }

        $farmer = Farmer::create($validated);

        // Generate LFID after farmer creation
        if ($farmer) {
            $lfidGenerator = new LfidGenerator();
            $lfid = $lfidGenerator->generate($farmer->id);
            
            if ($lfid) {
                $farmer->update(['lfid' => $lfid]);
                
                // Generate QR code after LFID is created
                $qrCodeGenerator = new QrCodeGenerator();
                $qrCodePath = $qrCodeGenerator->generate($farmer);
                $farmer->update(['qr_code' => $qrCodePath]);
            }

            $this->logFarmerAudit(
                $request,
                $farmer->id,
                'created',
                [],
                [
                    'lfid' => $farmer->lfid,
                    'name' => trim("{$farmer->first_name} {$farmer->last_name}"),
                    'rsbsa_number' => $farmer->rsbsa_number,
                ],
                "added farmer {$farmer->first_name} {$farmer->last_name} ({$farmer->lfid})"
            );
        }

        // Broadcast real-time event
        event(new FarmerCreated($farmer));

        return back()->with('success', 'Farmer created successfully.');
    }

    /**
     * Update an existing farmer.
     */
    public function update(Request $request, Farmer $farmer): RedirectResponse
    {
        $validated = $request->validate($this->getValidationRules($farmer->id), [
            'rsbsa_number.unique' => 'This RSBSA number is already registered.',
        ]);

        // Handle enrollment updated timestamp
        if (isset($validated['enrollment_type']) && $validated['enrollment_type'] === 'updating') {
            $validated['enrollment_updated_at'] = now();
        }

        // Handle 2x2 farmer profile picture upload
        if ($request->hasFile('profile_picture')) {
            if ($farmer->picture_id && str_starts_with($farmer->picture_id, '/storage/')) {
                \Illuminate\Support\Facades\Storage::disk('public')->delete(str_replace('/storage/', '', $farmer->picture_id));
            }
            $path = $request->file('profile_picture')->store('farmer-pictures', 'public');
            $validated['picture_id'] = '/storage/' . $path;
        }
        unset($validated['profile_picture']);

        $oldValues = [];
        $newValues = [];
        foreach ($validated as $key => $val) {
            if (is_array($val)) {
                continue;
            }
            $prev = $farmer->{$key};
            if ((string) ($prev ?? '') !== (string) ($val ?? '')) {
                $oldValues[$key] = $prev ?? '';
                $newValues[$key] = $val ?? '';
            }
        }

        $farmer->update($validated);

        if (!empty($newValues)) {
            $fields = implode(', ', array_slice(array_keys($newValues), 0, 5));
            if (count($newValues) > 5) {
                $fields .= ' +' . (count($newValues) - 5) . ' more';
            }
            $this->logFarmerAudit(
                $request,
                $farmer->id,
                'updated',
                $oldValues,
                $newValues,
                "updated farmer {$farmer->first_name} {$farmer->last_name} ({$fields})"
            );
        }

        // Broadcast real-time event
        event(new FarmerUpdated($farmer));

        return back()->with('success', 'Farmer updated successfully.');
    }

    /**
     * Delete a farmer.
     */
    public function destroy(Request $request, Farmer $farmer): RedirectResponse
    {
        $snapshot = [
            'lfid' => $farmer->lfid,
            'name' => trim("{$farmer->first_name} {$farmer->last_name}"),
            'rsbsa_number' => $farmer->rsbsa_number,
        ];
        $farmerId = $farmer->id;

        app(\App\Services\TrashService::class)->moveToTrash(
            $farmer,
            $request->user()?->id,
            null,
            [
                'original_name' => "{$snapshot['name']} ({$snapshot['lfid']})",
                'original_path' => 'Farmer Records / Farmers',
                'item_type' => 'record',
            ]
        );

        $this->logFarmerAudit(
            $request,
            $farmerId,
            'deleted',
            $snapshot,
            [],
            "deleted farmer {$snapshot['name']} ({$snapshot['lfid']})"
        );

        return back()->with('success', 'Farmer deleted successfully.');
    }

    /**
     * Bulk delete multiple selected farmers and record in AuditLog.
     */
    public function bulkDestroy(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:farmers,id',
        ]);

        $ids = $validated['ids'];
        $farmers = Farmer::whereIn('id', $ids)->get();
        $deletedNames = $farmers->map(fn (Farmer $f) => trim("{$f->first_name} {$f->last_name}"))->values()->toArray();

        $trash = app(\App\Services\TrashService::class);
        $userId = $request->user()?->id;
        $batchId = (string) \Illuminate\Support\Str::uuid();

        foreach ($farmers as $f) {
            $fName = trim("{$f->first_name} {$f->last_name}");
            $trash->moveToTrash($f, $userId, $batchId, [
                'original_name' => "{$fName} ({$f->lfid})",
                'original_path' => 'Farmer Records / Farmers',
                'item_type' => 'record',
            ]);
        }

        $this->logFarmerAudit(
            $request,
            0,
            'deleted',
            ['deleted_ids' => $ids, 'deleted_names' => implode(', ', array_slice($deletedNames, 0, 10))],
            [],
            'bulk deleted ' . count($ids) . ' farmer record(s)'
        );

        return back()->with('success', count($ids) . ' farmer(s) deleted successfully.');
    }

    /**
     * Return farmer module audit & download history.
     */
    public function auditLogs(): JsonResponse
    {
        return response()->json([
            'audit_logs' => AuditLog::with('user')
                ->whereIn('module', ['farmers', 'rsbsa-form'])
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
                ->toArray(),
        ]);
    }

    /**
     * Return formatted farmer rows for the live Report Configurator preview.
     */
    public function reportPreview(Request $request): JsonResponse
    {
        $ids = $this->parseIdsParam($request->get('ids'));
        $rows = $this->buildFarmerReportRows($ids);

        return response()->json([
            'rows' => $rows,
            'summary' => [
                'total_farmers' => count($rows),
                'verified_count' => collect($rows)->where('registration_status', 'Verified')->count(),
                'rsbsa_count' => collect($rows)->filter(fn ($r) => $r['rsbsa_number'] !== '—')->count(),
                'total_farms' => collect($rows)->sum('farms_count'),
            ],
        ]);
    }

    /**
     * Render the formal printable/PDF Farmers Masterlist Report with configurable heading,
     * columns, layout orientation, and signatories, and log the download in AuditLog.
     */
    public function printReport(Request $request)
    {
        $ids = $this->parseIdsParam($request->get('ids'));
        $rows = $this->buildFarmerReportRows($ids);

        $defaultColumns = ['lfid', 'full_name', 'rsbsa_number', 'sex', 'barangay', 'contact_number', 'farms_count', 'registration_status'];
        $columnsParam = $request->get('columns');
        $selectedColumns = is_string($columnsParam) && trim($columnsParam) !== ''
            ? array_values(array_filter(explode(',', $columnsParam)))
            : $defaultColumns;

        $config = [
            'agency' => $request->get('agency', 'Office of the City Agriculturist'),
            'title' => $request->get('title', 'Official Master Registry of Farmers Report'),
            'subtitle' => $request->get('subtitle', 'Registry System for Basic Sectors in Agriculture (AgroProfiler)'),
            'orientation' => $request->get('orientation', 'landscape') === 'portrait' ? 'portrait' : 'landscape',
            'prepared_by' => $request->get('prepared_by', trim(($request->user()?->first_name ?? '') . ' ' . ($request->user()?->last_name ?? '')) ?: 'System Administrator'),
            'prepared_by_title' => $request->get('prepared_by_title', 'RSBSA Registry Officer'),
            'reviewed_by' => $request->get('reviewed_by', 'Agricultural Program Coordinator'),
            'reviewed_by_title' => $request->get('reviewed_by_title', 'Reviewed / Verified By'),
            'approved_by' => $request->get('approved_by', 'City / Municipal Agriculturist'),
            'approved_by_title' => $request->get('approved_by_title', 'Approved / Noted By'),
            'columns' => $selectedColumns,
            'generated_at' => now()->format('F d, Y h:i A'),
        ];

        $this->logFarmerAudit(
            $request,
            0,
            'downloaded',
            [],
            [
                'report_title' => $config['title'],
                'orientation' => $config['orientation'],
                'columns' => implode(', ', $selectedColumns),
                'total_farmers' => count($rows),
            ],
            "downloaded formal farmers PDF report \"{$config['title']}\" ({$config['orientation']}, " . count($rows) . " farmers)"
        );

        $pdf = \Barryvdh\DomPDF\Facade\Pdf::loadView('pdf.farmers-report', [
            'rows' => $rows,
            'config' => $config,
            'isPdf' => true,
            'summary' => [
                'total_farmers' => count($rows),
                'verified_count' => collect($rows)->where('registration_status', 'Verified')->count(),
                'rsbsa_count' => collect($rows)->filter(fn ($r) => $r['rsbsa_number'] !== '—')->count(),
                'total_farms' => collect($rows)->sum('farms_count'),
            ],
        ])->setPaper('letter', $config['orientation'])->setOption('isRemoteEnabled', true);

        return $pdf->download('farmers-masterlist-report-' . now()->format('Ymd-His') . '.pdf');
    }

    protected function parseIdsParam(mixed $raw): ?array
    {
        if (!is_string($raw) || trim($raw) === '') {
            return null;
        }
        $ids = array_values(array_filter(array_map('intval', explode(',', $raw))));
        return !empty($ids) ? $ids : null;
    }

    protected function buildFarmerReportRows(?array $ids = null): array
    {
        $query = Farmer::withCount('farms')
            ->orderBy('last_name')
            ->orderBy('first_name');

        if (!empty($ids)) {
            $query->whereIn('id', $ids);
        }

        return $query->get()
            ->map(function (Farmer $farmer) {
                $fullName = trim(implode(' ', array_filter([
                    $farmer->last_name ? $farmer->last_name . ',' : '',
                    $farmer->first_name,
                    $farmer->middle_name,
                    $farmer->extension_name,
                ])));

                return [
                    'id' => $farmer->id,
                    'lfid' => $farmer->lfid ?: '—',
                    'full_name' => $fullName ?: '—',
                    'rsbsa_number' => $farmer->rsbsa_number ?: '—',
                    'sex' => $farmer->sex ?: '—',
                    'civil_status' => $farmer->civil_status ? ucfirst($farmer->civil_status) : '—',
                    'barangay' => $farmer->barangay ?: '—',
                    'municipality_city' => $farmer->municipality_city ?: '—',
                    'contact_number' => $farmer->contact_number ?: '—',
                    'farms_count' => $farmer->farms_count ?? 0,
                    'registration_status' => ucfirst(str_replace('_', ' ', $farmer->registration_status ?: 'registered')),
                    'created_at' => $farmer->created_at?->format('M d, Y') ?? '—',
                ];
            })
            ->values()
            ->toArray();
    }

    protected function logFarmerAudit(Request $request, int $farmerId, string $event, array $oldValues, array $newValues, string $actionText): void
    {
        $user = $request->user();
        $userName = $user?->full_name ?? trim(($user?->first_name ?? '') . ' ' . ($user?->last_name ?? '')) ?: 'Admin';

        AuditLog::create([
            'user_id' => $user?->id,
            'user_type' => $user?->role?->name ?? 'admin',
            'event' => $event,
            'module' => 'farmers',
            'model_type' => Farmer::class,
            'model_id' => $farmerId,
            'old_values' => !empty($oldValues) ? $oldValues : null,
            'new_values' => !empty($newValues) ? $newValues : null,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'description' => "{$userName} {$actionText}",
        ]);
    }

    /**
     * Get validation rules for farmer data.
     */
    private function getValidationRules(?int $farmerId = null): array
    {
        $uniqueRsbsa = $farmerId 
            ? 'nullable|string|max:255|unique:farmers,rsbsa_number,' . $farmerId
            : 'nullable|string|max:255|unique:farmers,rsbsa_number';

        return [
            // Basic Information (Required)
            'rsbsa_number' => $uniqueRsbsa,
            'first_name' => 'required|string|max:255',
            'last_name' => 'required|string|max:255',
            'middle_name' => 'nullable|string|max:255',
            'extension_name' => 'nullable|string|max:255',
            'sex' => 'required|in:Male,Female,Other',
            'birthdate' => 'nullable|date',
            'picture_id' => 'nullable|string|max:255',
            'profile_picture' => 'nullable|image|mimes:jpeg,png,jpg,webp|max:5120',
            
            // Enrollment
            'enrollment_type' => 'nullable|in:new,updating',
            'enrollment_updated_at' => 'nullable|date',
            
            // Contact Information
            'contact_number' => 'nullable|string|max:20',
            'landline_number' => 'nullable|string|max:20',
            
            // Civil Status & Spouse
            'civil_status' => 'nullable|in:single,married,widowed,separated',
            'spouse_first_name' => 'nullable|string|max:255',
            'spouse_middle_name' => 'nullable|string|max:255',
            'spouse_surname' => 'nullable|string|max:255',
            'spouse_extension_name' => 'nullable|string|max:255',
            
            // Address
            'house_lot_bldg_no_purok' => 'nullable|string|max:255',
            'street_sitio_subdv' => 'nullable|string|max:255',
            'barangay' => 'nullable|string|max:255',
            'municipality_city' => 'nullable|string|max:255',
            'province' => 'nullable|string|max:255',
            'region' => 'nullable|string|max:255',
            
            // Birthplace & Religion
            'place_of_birth_municipality' => 'nullable|string|max:255',
            'place_of_birth_province' => 'nullable|string|max:255',
            'place_of_birth_country' => 'nullable|string|max:255',
            'religion' => 'nullable|in:christianity,islam,others',
            
            // Household Information
            'is_household_head' => 'nullable|boolean',
            'household_head_first_name' => 'nullable|string|max:255',
            'household_head_middle_name' => 'nullable|string|max:255',
            'household_head_surname' => 'nullable|string|max:255',
            'household_head_extension_name' => 'nullable|string|max:255',
            'relationship_to_household_head' => 'nullable|string|max:255',
            'no_living_household_members' => 'nullable|integer|min:0',
            'no_male_household_members' => 'nullable|integer|min:0',
            'no_female_household_members' => 'nullable|integer|min:0',
            
            // Education
            'highest_formal_education' => 'nullable|in:pre_school,elementary,high_school_non_k12,junior_hs_k12,senior_hs_k12,college,vocational,post_graduate,none',
            
            // Special Fields
            'is_pwd' => 'nullable|boolean',
            'is_4ps_beneficiary' => 'nullable|boolean',
            'is_ip' => 'nullable|boolean',
            'ip_specify' => 'nullable|string|max:255',
            
            // Government ID
            'government_id_type' => 'nullable|string|max:255',
            'government_id_number' => 'nullable|string|max:255',
            
            // Emergency Contact
            'emergency_contact_first_name' => 'nullable|string|max:255',
            'emergency_contact_middle_name' => 'nullable|string|max:255',
            'emergency_contact_last_name' => 'nullable|string|max:255',
            'emergency_contact_extension_name' => 'nullable|string|max:255',
            'emergency_contact_number' => 'nullable|string|max:20',
        ];
    }

    /**
     * Store a scanned or soft-copy document for a farmer.
     */
    public function storeDocument(Request $request, Farmer $farmer): RedirectResponse
    {
        $validated = $request->validate([
            'id_type' => 'required|string|max:120',
            'document_name' => 'required|string|max:255',
            'id_number' => 'nullable|string|max:120',
            'notes' => 'nullable|string|max:1000',
            'file' => 'required|file|mimes:pdf,jpg,jpeg,png,webp,doc,docx,xlsx,xls,csv|max:15360',
        ]);

        $file = $request->file('file');
        $path = $file->store("farmer-documents/{$farmer->id}", 'public');

        $document = FarmerDocument::create([
            'farmer_id' => $farmer->id,
            'id_type' => $validated['id_type'],
            'document_name' => $validated['document_name'],
            'id_number' => $validated['id_number'] ?? null,
            'file_path' => $path,
            'original_filename' => $file->getClientOriginalName(),
            'mime_type' => $file->getMimeType(),
            'file_size' => $file->getSize(),
            'notes' => $validated['notes'] ?? null,
            'uploaded_by' => $request->user()?->id,
        ]);

        $user = $request->user();
        $userName = $user?->full_name ?? trim(($user?->first_name ?? '') . ' ' . ($user?->last_name ?? '')) ?: 'Admin';

        AuditLog::create([
            'user_id' => $user?->id,
            'user_type' => $user?->role?->name ?? 'admin',
            'event' => 'created',
            'module' => 'farmers',
            'model_type' => Farmer::class,
            'model_id' => $farmer->id,
            'old_values' => null,
            'new_values' => [
                'entity_type' => 'document',
                'entity_id' => $document->id,
                'document_id' => $document->id,
                'document_type' => $document->id_type,
                'document_name' => $document->document_name,
            ],
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'description' => "{$userName} uploaded document \"{$document->document_name}\" ({$document->id_type}) for farmer #{$farmer->id}",
        ]);

        return back()->with('success', 'Document uploaded successfully.');
    }

    /**
     * Move a farmer's stored document into the 30-day Recycle Bin (soft delete).
     */
    public function destroyDocument(Request $request, Farmer $farmer, FarmerDocument $document): RedirectResponse
    {
        if ((int) $document->farmer_id !== (int) $farmer->id) {
            abort(404);
        }

        $docName = $document->document_name ?: $document->original_filename ?: $document->id_type;
        $docType = $document->id_type;
        $farmerFullName = trim(($farmer->first_name ?? '') . ' ' . ($farmer->last_name ?? '')) ?: "Farmer #{$farmer->id}";

        app(\App\Services\TrashService::class)->moveToTrash(
            $document,
            $request->user()?->id,
            null,
            [
                'original_name' => $docName,
                'original_path' => "Farmers / {$farmerFullName} / Documents ({$docType})",
                'item_type' => 'file',
                'mime_type' => $document->mime_type,
                'file_size' => $document->file_size,
            ]
        );

        $user = $request->user();
        $userName = $user?->full_name ?? trim(($user?->first_name ?? '') . ' ' . ($user?->last_name ?? '')) ?: 'Admin';

        AuditLog::create([
            'user_id' => $user?->id,
            'user_type' => $user?->role?->name ?? 'admin',
            'event' => 'deleted',
            'module' => 'farmers',
            'model_type' => Farmer::class,
            'model_id' => $farmer->id,
            'old_values' => [
                'entity_type' => 'document',
                'entity_id' => $document->id,
                'document_type' => $docType,
                'document_name' => $docName,
            ],
            'new_values' => ['moved_to_trash' => true, 'retention_days' => 30],
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'description' => "{$userName} moved document \"{$docName}\" ({$docType}) to Recycle Bin (30-day retention)",
        ]);

        return back()->with('success', 'Document moved to Recycle Bin (recoverable for 30 days).');
    }

    /**
     * Stream an authenticated inline preview of a farmer document (PDF, Excel, Word, Image).
     */
    public function previewDocument(Request $request, Farmer $farmer, FarmerDocument $document)
    {
        abort_unless((int) $document->farmer_id === (int) $farmer->id, 404);

        $path = $document->file_path;
        $disk = Storage::disk('public')->exists($path)
            ? 'public'
            : (Storage::disk('local')->exists($path) ? 'local' : null);

        abort_unless($disk !== null, 404);

        $mime = Storage::disk($disk)->mimeType($path) ?: ($document->mime_type ?: 'application/octet-stream');
        $allowed = [
            'application/pdf',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'application/vnd.ms-excel',
            'application/zip',
            'text/csv',
            'text/plain',
            'image/jpeg',
            'image/png',
            'image/webp',
            'image/gif',
        ];

        abort_unless(in_array($mime, $allowed, true), 415);

        $filename = $document->original_filename ?: basename($path);
        $responseMime = $mime === 'application/zip' && $document->mime_type ? $document->mime_type : $mime;

        return Storage::disk($disk)->response($path, $filename, [
            'Content-Type' => $responseMime,
            'Content-Disposition' => 'inline; filename="' . addslashes($filename) . '"',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store',
        ]);
    }

    /**
     * Authenticated download of a farmer document with audit logging.
     */
    public function downloadDocument(Request $request, Farmer $farmer, FarmerDocument $document)
    {
        abort_unless((int) $document->farmer_id === (int) $farmer->id, 404);

        $path = $document->file_path;
        $disk = Storage::disk('public')->exists($path)
            ? 'public'
            : (Storage::disk('local')->exists($path) ? 'local' : null);

        abort_unless($disk !== null, 404);

        $filename = $document->original_filename ?: basename($path);
        $this->logProfileEntityAudit(
            $request,
            $farmer,
            'downloaded',
            'document',
            $document->id,
            "downloaded document \"{$document->document_name}\""
        );

        return Storage::disk($disk)->download($path, $filename, [
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store',
        ]);
    }

    /**
     * Add an allocation record directly from the Farmer Profile.
     */
    public function storeAllocation(Request $request, Farmer $farmer): RedirectResponse
    {
        $validated = $request->validate([
            'distribution_record_id' => 'required|integer|exists:distribution_records,id',
            'quantity_allocated' => 'required|numeric|min:0.01',
            'status' => 'required|in:pending,received',
            'notes' => 'nullable|string|max:1000',
            'photo_proof' => 'nullable|image|mimes:jpg,jpeg,png,webp,gif|max:5120',
        ]);

        $photoPath = $request->hasFile('photo_proof')
            ? $request->file('photo_proof')->store("allocation-proofs/{$farmer->id}", 'public')
            : null;

        $id = \Illuminate\Support\Facades\DB::table('distribution_record_items')->insertGetId([
            'distribution_record_id' => $validated['distribution_record_id'],
            'farmer_lfid' => $farmer->lfid,
            'quantity_allocated' => $validated['quantity_allocated'],
            'user_id' => $request->user()?->id ?? 1,
            'approved_by' => $validated['status'] === 'received' ? ($request->user()?->id ?? 1) : null,
            'status' => $validated['status'],
            'photo_proof' => $photoPath,
            'notes' => $validated['notes'] ?? null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->logProfileEntityAudit($request, $farmer, 'created', 'allocation', (int) $id, "added allocation (qty: {$validated['quantity_allocated']}, status: {$validated['status']})");

        return back()->with('success', 'Allocation added to farmer profile.');
    }

    /**
     * Update an allocation record directly from the Farmer Profile.
     */
    public function updateAllocation(Request $request, Farmer $farmer, int $itemId): RedirectResponse
    {
        $item = \Illuminate\Support\Facades\DB::table('distribution_record_items')
            ->where('id', $itemId)
            ->where('farmer_lfid', $farmer->lfid)
            ->first();

        if (!$item) {
            abort(404);
        }

        $validated = $request->validate([
            'distribution_record_id' => 'required|integer|exists:distribution_records,id',
            'quantity_allocated' => 'required|numeric|min:0.01',
            'status' => 'required|in:pending,received',
            'notes' => 'nullable|string|max:1000',
            'photo_proof' => 'nullable|image|mimes:jpg,jpeg,png,webp,gif|max:5120',
        ]);

        $update = [
            'distribution_record_id' => $validated['distribution_record_id'],
            'quantity_allocated' => $validated['quantity_allocated'],
            'status' => $validated['status'],
            'notes' => $validated['notes'] ?? null,
            'updated_at' => now(),
        ];

        if ($request->hasFile('photo_proof')) {
            if ($item->photo_proof && Storage::disk('public')->exists($item->photo_proof)) {
                Storage::disk('public')->delete($item->photo_proof);
            }
            $update['photo_proof'] = $request->file('photo_proof')->store("allocation-proofs/{$farmer->id}", 'public');
        }

        \Illuminate\Support\Facades\DB::table('distribution_record_items')
            ->where('id', $itemId)
            ->update($update);

        $this->logProfileEntityAudit($request, $farmer, 'updated', 'allocation', $itemId, "updated allocation #{$itemId} (qty: {$validated['quantity_allocated']}, status: {$validated['status']})");

        return back()->with('success', 'Allocation updated.');
    }

    /**
     * Add a crop monitoring entry directly from the Farmer Profile.
     */
    public function storeMonitoring(Request $request, Farmer $farmer): RedirectResponse
    {
        $validated = $request->validate([
            'folder_id' => 'required|integer|exists:crop_monitoring_folders,crop_monitoring_folder_id',
            'farm_id' => 'nullable|integer|exists:farms,id',
            'item_name' => 'required|string|max:255',
            'crop_stage' => 'nullable|string|max:100',
            'status' => 'required|in:pending,verified',
            'observation_date' => 'required|date',
            'weather_condition' => 'nullable|string|max:100',
            'temperature' => 'nullable|numeric',
            'humidity' => 'nullable|numeric',
            'description' => 'nullable|string|max:2000',
            'media' => 'nullable|image|mimes:jpg,jpeg,png,webp,gif|max:5120',
        ]);

        $mediaPath = $request->hasFile('media')
            ? $request->file('media')->store("crop-monitoring/{$farmer->id}", 'public')
            : null;

        $id = \Illuminate\Support\Facades\DB::table('crop_monitoring_items')->insertGetId([
            'folder_id' => $validated['folder_id'],
            'farmer_id' => $farmer->id,
            'farm_id' => $validated['farm_id'] ?? $farmer->farms()->value('id'),
            'item_name' => $validated['item_name'],
            'crop_stage' => $validated['crop_stage'] ?? 'Field Inspection',
            'status' => $validated['status'],
            'observation_date' => $validated['observation_date'],
            'weather_condition' => $validated['weather_condition'] ?? null,
            'temperature' => $validated['temperature'] ?? null,
            'humidity' => $validated['humidity'] ?? null,
            'description' => $validated['description'] ?? null,
            'media_path' => $mediaPath,
            'updated_by' => $request->user()?->id ?? 1,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->logProfileEntityAudit($request, $farmer, 'created', 'monitoring', (int) $id, "added crop monitoring \"{$validated['item_name']}\"");

        return back()->with('success', 'Crop monitoring entry added.');
    }

    /**
     * Update a crop monitoring entry directly from the Farmer Profile.
     */
    public function updateMonitoring(Request $request, Farmer $farmer, int $itemId): RedirectResponse
    {
        $item = \Illuminate\Support\Facades\DB::table('crop_monitoring_items')
            ->where('crop_monitoring_item_id', $itemId)
            ->first();

        if (!$item) {
            abort(404);
        }

        $validated = $request->validate([
            'folder_id' => 'required|integer|exists:crop_monitoring_folders,crop_monitoring_folder_id',
            'farm_id' => 'nullable|integer|exists:farms,id',
            'item_name' => 'required|string|max:255',
            'crop_stage' => 'nullable|string|max:100',
            'status' => 'required|in:pending,verified',
            'observation_date' => 'required|date',
            'weather_condition' => 'nullable|string|max:100',
            'temperature' => 'nullable|numeric',
            'humidity' => 'nullable|numeric',
            'description' => 'nullable|string|max:2000',
            'media' => 'nullable|image|mimes:jpg,jpeg,png,webp,gif|max:5120',
        ]);

        $update = [
            'folder_id' => $validated['folder_id'],
            'farmer_id' => $farmer->id,
            'farm_id' => $validated['farm_id'] ?? $item->farm_id,
            'item_name' => $validated['item_name'],
            'crop_stage' => $validated['crop_stage'] ?? 'Field Inspection',
            'status' => $validated['status'],
            'observation_date' => $validated['observation_date'],
            'weather_condition' => $validated['weather_condition'] ?? null,
            'temperature' => $validated['temperature'] ?? null,
            'humidity' => $validated['humidity'] ?? null,
            'description' => $validated['description'] ?? null,
            'updated_by' => $request->user()?->id ?? 1,
            'updated_at' => now(),
        ];

        if ($request->hasFile('media')) {
            if ($item->media_path && Storage::disk('public')->exists($item->media_path)) {
                Storage::disk('public')->delete($item->media_path);
            }
            $update['media_path'] = $request->file('media')->store("crop-monitoring/{$farmer->id}", 'public');
        }

        \Illuminate\Support\Facades\DB::table('crop_monitoring_items')
            ->where('crop_monitoring_item_id', $itemId)
            ->update($update);

        $this->logProfileEntityAudit($request, $farmer, 'updated', 'monitoring', $itemId, "updated crop monitoring \"{$validated['item_name']}\"");

        return back()->with('success', 'Crop monitoring entry updated.');
    }

    /**
     * Add a crop damage entry directly from the Farmer Profile.
     */
    public function storeDamage(Request $request, Farmer $farmer): RedirectResponse
    {
        $validated = $request->validate([
            'crop_damage_record_id' => 'required|integer|exists:crop_damage_records,crop_damage_record_id',
            'farm_id' => 'required|integer|exists:farms,id',
            'commodity_name' => 'required|string|max:255',
            'variety_name' => 'required|string|max:255',
            'damage_type_id' => 'required|integer|exists:damage_types,damage_type_id',
            'damage_severity' => 'required|in:low,medium,high',
            'status' => 'required|in:pending,verified,closed',
            'notes' => 'nullable|string|max:2000',
            'photo' => 'nullable|image|mimes:jpg,jpeg,png,webp,gif|max:5120',
            'photos' => 'nullable|array',
            'photos.*' => 'image|mimes:jpg,jpeg,png,webp,gif|max:5120',
        ]);

        $storedPhotos = [];
        if ($request->hasFile('photos')) {
            foreach ($request->file('photos') as $file) {
                $storedPhotos[] = $file->store("damage-images/{$farmer->id}", 'public');
            }
        }
        if ($request->hasFile('photo')) {
            $storedPhotos[] = $request->file('photo')->store("damage-images/{$farmer->id}", 'public');
        }
        $storedPhotos = array_values(array_unique($storedPhotos));

        $id = \Illuminate\Support\Facades\DB::table('crop_damage_record_items')->insertGetId([
            'crop_damage_record_id' => $validated['crop_damage_record_id'],
            'farm_id' => $validated['farm_id'],
            'farmer_id' => $farmer->id,
            'logged_by' => $request->user()?->id ?? 1,
            'commodity_name' => $validated['commodity_name'],
            'variety_name' => $validated['variety_name'],
            'damage_type_id' => $validated['damage_type_id'],
            'damage_severity' => $validated['damage_severity'],
            'status' => $validated['status'],
            'notes' => $validated['notes'] ?? null,
            'photo_path' => $storedPhotos[0] ?? null,
            'photos' => !empty($storedPhotos) ? json_encode($storedPhotos) : null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->logProfileEntityAudit($request, $farmer, 'created', 'damage', (int) $id, "added crop damage ({$validated['commodity_name']} - {$validated['damage_severity']})");

        return back()->with('success', 'Crop damage incident added.');
    }

    /**
     * Update a crop damage entry directly from the Farmer Profile.
     */
    public function updateDamage(Request $request, Farmer $farmer, int $itemId): RedirectResponse
    {
        $item = \Illuminate\Support\Facades\DB::table('crop_damage_record_items')
            ->where('crop_damage_record_item_id', $itemId)
            ->first();

        if (!$item) {
            abort(404);
        }

        $validated = $request->validate([
            'crop_damage_record_id' => 'required|integer|exists:crop_damage_records,crop_damage_record_id',
            'farm_id' => 'required|integer|exists:farms,id',
            'commodity_name' => 'required|string|max:255',
            'variety_name' => 'required|string|max:255',
            'damage_type_id' => 'required|integer|exists:damage_types,damage_type_id',
            'damage_severity' => 'required|in:low,medium,high',
            'status' => 'required|in:pending,verified,closed',
            'notes' => 'nullable|string|max:2000',
            'photo' => 'nullable|image|mimes:jpg,jpeg,png,webp,gif|max:5120',
            'photos' => 'nullable|array',
            'photos.*' => 'image|mimes:jpg,jpeg,png,webp,gif|max:5120',
            'remove_photos' => 'nullable|array',
            'remove_photos.*' => 'string',
        ]);

        $existingPhotos = [];
        if (!empty($item->photos)) {
            $decoded = is_string($item->photos) ? json_decode($item->photos, true) : $item->photos;
            if (is_array($decoded)) {
                $existingPhotos = array_values(array_filter($decoded, fn ($p) => is_string($p) && trim($p) !== ''));
            }
        }
        if (!empty($item->photo_path) && !in_array($item->photo_path, $existingPhotos, true)) {
            array_unshift($existingPhotos, $item->photo_path);
        }

        $toRemove = $validated['remove_photos'] ?? [];
        if (!empty($toRemove)) {
            foreach ($toRemove as $rmPath) {
                if (in_array($rmPath, $existingPhotos, true) && Storage::disk('public')->exists($rmPath)) {
                    Storage::disk('public')->delete($rmPath);
                }
            }
            $existingPhotos = array_values(array_filter($existingPhotos, fn ($p) => !in_array($p, $toRemove, true)));
        }

        if ($request->hasFile('photos')) {
            foreach ($request->file('photos') as $file) {
                $existingPhotos[] = $file->store("damage-images/{$farmer->id}", 'public');
            }
        }
        if ($request->hasFile('photo')) {
            $existingPhotos[] = $request->file('photo')->store("damage-images/{$farmer->id}", 'public');
        }
        $existingPhotos = array_values(array_unique($existingPhotos));

        $update = [
            'crop_damage_record_id' => $validated['crop_damage_record_id'],
            'farm_id' => $validated['farm_id'],
            'farmer_id' => $farmer->id,
            'commodity_name' => $validated['commodity_name'],
            'variety_name' => $validated['variety_name'],
            'damage_type_id' => $validated['damage_type_id'],
            'damage_severity' => $validated['damage_severity'],
            'status' => $validated['status'],
            'notes' => $validated['notes'] ?? null,
            'photo_path' => $existingPhotos[0] ?? null,
            'photos' => !empty($existingPhotos) ? json_encode($existingPhotos) : null,
            'updated_at' => now(),
        ];

        \Illuminate\Support\Facades\DB::table('crop_damage_record_items')
            ->where('crop_damage_record_item_id', $itemId)
            ->update($update);

        $this->logProfileEntityAudit($request, $farmer, 'updated', 'damage', $itemId, "updated crop damage #{$itemId} ({$validated['commodity_name']} - {$validated['damage_severity']})");

        return back()->with('success', 'Crop damage incident updated.');
    }

    /**
     * Record a per-item audit log entry attached to a farmer profile so detail modals
     * can display who created/edited each farm, parcel, document, allocation, monitoring, or damage record and when.
     */
    protected function logProfileEntityAudit(
        Request $request,
        Farmer $farmer,
        string $event,
        string $entityType,
        int $entityId,
        string $actionText
    ): void {
        $user = $request->user();
        $userName = $user?->full_name ?? trim(($user?->first_name ?? '') . ' ' . ($user?->last_name ?? '')) ?: 'Admin';

        AuditLog::create([
            'user_id' => $user?->id,
            'user_type' => $user?->role?->name ?? 'admin',
            'event' => $event,
            'module' => 'farmers',
            'model_type' => Farmer::class,
            'model_id' => $farmer->id,
            'old_values' => null,
            'new_values' => [
                'entity_type' => $entityType,
                'entity_id' => $entityId,
            ],
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'description' => "{$userName} {$actionText}",
        ]);
    }
}
