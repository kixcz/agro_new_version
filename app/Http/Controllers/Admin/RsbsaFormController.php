<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Farmer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\View\View;

class RsbsaFormController extends Controller
{
    /**
     * Return prefilled RSBSA 01-2024 form data and field-level change history for a farmer.
     */
    public function data(Farmer $farmer): JsonResponse
    {
        $formData = $this->buildFormData($farmer);
        $auditLogs = $this->getAuditHistory($farmer);

        return response()->json([
            'farmer_id' => $farmer->id,
            'farmer_name' => $this->getFarmerDisplayName($farmer),
            'form_data' => $formData,
            'audit_logs' => $auditLogs,
        ]);
    }

    /**
     * Save admin edits to RSBSA form parameters, persist to farmer profile,
     * and record exact field-level diffs (who changed what) in AuditLog.
     */
    public function save(Request $request, Farmer $farmer): JsonResponse
    {
        $incoming = $request->input('form_data', []);
        if (!is_array($incoming)) {
            return response()->json(['message' => 'Invalid form_data payload.'], 422);
        }

        $previous = $this->buildFormData($farmer);

        // Compute field-level diff across scalar fields and parcels
        [$oldDiff, $newDiff] = $this->computeDiff($previous, $incoming);

        DB::transaction(function () use ($farmer, $incoming) {
            // 1. Update core Farmer record
            if (array_key_exists('rsbsa_number', $incoming)) {
                $farmer->rsbsa_number = $incoming['rsbsa_number'] ?: null;
                $farmer->save();
            }

            // 2. Update FarmerProfile
            $profilePayload = array_filter([
                'last_name' => $incoming['surname'] ?? null,
                'first_name' => $incoming['first_name'] ?? null,
                'middle_name' => !empty($incoming['no_middle_name']) ? null : ($incoming['middle_name'] ?? null),
                'extension_name' => !empty($incoming['no_extension_name']) ? null : ($incoming['extension_name'] ?? null),
                'sex' => !empty($incoming['sex']) ? strtolower($incoming['sex']) : null,
                'date_of_birth' => !empty($incoming['date_of_birth']) ? $incoming['date_of_birth'] : null,
                'place_of_birth' => trim(implode(', ', array_filter([
                    $incoming['place_of_birth_city'] ?? '',
                    $incoming['place_of_birth_province'] ?? '',
                ]))) ?: null,
                'civil_status' => !empty($incoming['civil_status']) ? strtolower($incoming['civil_status']) : null,
                'religion' => $incoming['religion'] === 'Others'
                    ? ($incoming['religion_other'] ?? 'Others')
                    : ($incoming['religion'] ?? null),
                'is_pwd' => isset($incoming['is_pwd']) ? ($incoming['is_pwd'] === 'Yes' || $incoming['is_pwd'] === true) : null,
                'is_4ps_beneficiary' => isset($incoming['is_4ps']) ? ($incoming['is_4ps'] === 'Yes' || $incoming['is_4ps'] === true) : null,
                'is_ip' => isset($incoming['is_ip']) ? ($incoming['is_ip'] === 'Yes' || $incoming['is_ip'] === true) : null,
                'ip_group' => $incoming['ip_group'] ?? null,
            ], fn ($v) => $v !== null);

            if (!empty($profilePayload) && $farmer->profile) {
                $farmer->profile->update($profilePayload);
            }

            // 3. Update FarmerAddress
            $addressPayload = array_filter([
                'house_lot_bldg_no' => $incoming['house_lot_purok'] ?? null,
                'street_sitio_subdv' => $incoming['street_sitio_subdivision'] ?? null,
                'barangay' => $incoming['barangay'] ?? null,
                'municipality_city' => $incoming['municipality_city'] ?? null,
                'province' => $incoming['province'] ?? null,
                'region' => $incoming['region'] ?? null,
            ], fn ($v) => $v !== null);

            if (!empty($addressPayload) && $farmer->address) {
                $farmer->address->update($addressPayload);
            }

            // 4. Update FarmerContact
            if (isset($incoming['mobile_number']) && $farmer->contact) {
                $farmer->contact->update([
                    'mobile_number' => $incoming['mobile_number'],
                ]);
            }

            // 5. Update FarmerSpouse
            $spouseFullName = trim(implode(' ', array_filter([
                $incoming['spouse_first'] ?? '',
                $incoming['spouse_middle'] ?? '',
                $incoming['spouse_surname'] ?? '',
                $incoming['spouse_ext'] ?? '',
            ])));
            if ($spouseFullName !== '' && $farmer->spouse) {
                $farmer->spouse->update(['spouse_name' => $spouseFullName]);
            }

            // 6. Update FarmerEducation
            if (!empty($incoming['highest_formal_education']) && $farmer->education) {
                $farmer->education->update([
                    'highest_education' => $incoming['highest_formal_education'],
                ]);
            }

            // 7. Update FarmerMainLivelihood
            if (!empty($incoming['main_livelihood']) && $farmer->mainLivelihood) {
                $farmer->mainLivelihood->update([
                    'livelihood_type' => $incoming['main_livelihood'],
                ]);
            }
        });

        // Persist full RSBSA form configuration (including RSBSA-only fields like transaction code,
        // mother's maiden name, parcel remarks, and signatory names)
        $mergedConfig = array_merge($previous, $incoming);
        Storage::disk('local')->put(
            $this->configStoragePath($farmer->id),
            json_encode($mergedConfig, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE)
        );

        // Track exact changes in AuditLog
        $changedCount = count($newDiff);
        if ($changedCount > 0) {
            $user = $request->user();
            $userName = $user?->full_name ?? trim(($user?->first_name ?? '') . ' ' . ($user?->last_name ?? '')) ?: 'Admin';
            $farmerName = $this->getFarmerDisplayName($farmer->fresh(['profile']));
            $changedFieldNames = implode(', ', array_slice(array_keys($newDiff), 0, 5));
            if ($changedCount > 5) {
                $changedFieldNames .= ' +' . ($changedCount - 5) . ' more';
            }

            AuditLog::create([
                'user_id' => $user?->id,
                'user_type' => $user?->role?->name ?? 'admin',
                'event' => 'updated',
                'module' => 'rsbsa-form',
                'model_type' => Farmer::class,
                'model_id' => $farmer->id,
                'old_values' => $oldDiff,
                'new_values' => $newDiff,
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'description' => "{$userName} updated {$changedCount} RSBSA form field(s) ({$changedFieldNames}) for {$farmerName}",
            ]);
        }

        return response()->json([
            'message' => $changedCount > 0
                ? "Saved {$changedCount} change(s) and recorded in audit log."
                : 'No changes detected.',
            'changed_count' => $changedCount,
            'form_data' => $this->buildFormData($farmer->fresh()),
            'audit_logs' => $this->getAuditHistory($farmer),
        ]);
    }

    /**
     * Render the official printable/PDF RSBSA Enrollment Form (Revised Version: 01-2024)
     * and record the download event in AuditLog.
     */
    public function printForm(Request $request, Farmer $farmer)
    {
        $formData = $this->buildFormData($farmer);
        $user = $request->user();
        $userName = $user?->full_name ?? trim(($user?->first_name ?? '') . ' ' . ($user?->last_name ?? '')) ?: 'Admin';
        $farmerName = $this->getFarmerDisplayName($farmer);

        AuditLog::create([
            'user_id' => $user?->id,
            'user_type' => $user?->role?->name ?? 'admin',
            'event' => 'downloaded',
            'module' => 'rsbsa-form',
            'model_type' => Farmer::class,
            'model_id' => $farmer->id,
            'old_values' => null,
            'new_values' => [
                'rsbsa_number' => $formData['rsbsa_number'] ?? '',
                'format' => 'RSBSA-REGISTRATION-FORM-01-2024',
            ],
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'description' => "{$userName} downloaded/printed RSBSA Enrollment Form (01-2024) for {$farmerName}",
        ]);

        $pdf = \Barryvdh\DomPDF\Facade\Pdf::loadView('pdf.rsbsa-enrollment-form', [
            'farmer' => $farmer,
            'form' => $formData,
            'isPdf' => true,
        ])->setPaper([0, 0, 612, 936], 'portrait')->setOption('isRemoteEnabled', true);

        $safeName = preg_replace('/[^A-Za-z0-9_-]+/', '-', $farmerName);
        return $pdf->download("RSBSA-Form-01-2024-{$safeName}.pdf");
    }

    /**
     * Build the complete RSBSA 01-2024 form dataset from the Farmer's profile
     * merged with any saved RSBSA-specific overrides.
     */
    protected function buildFormData(Farmer $farmer): array
    {
        $farmer->loadMissing([
            'profile',
            'address',
            'contact',
            'spouse',
            'household',
            'education',
            'mainLivelihood',
            'memberships',
            'documents',
            'farms.farmParcels',
        ]);

        $profile = $farmer->profile;
        $address = $farmer->address;
        $contact = $farmer->contact;
        $spouse = $farmer->spouse;
        $education = $farmer->education;
        $livelihood = $farmer->mainLivelihood;

        $pobParts = array_map('trim', explode(',', (string) ($profile?->place_of_birth ?? '')));
        $spouseParts = preg_split('/\s+/', trim((string) ($spouse?->spouse_name ?? '')), -1, PREG_SPLIT_NO_EMPTY) ?: [];

        $memberships = $farmer->memberships?->pluck('organization_name')->filter()->values()->toArray() ?? [];
        $firstDoc = $farmer->documents?->first();

        // Build up to 3 farm parcels from the farmer's farms
        $parcels = [];
        $allParcels = $farmer->farms?->flatMap(fn ($farm) => $farm->farmParcels ?? collect()) ?? collect();
        foreach ($allParcels->take(3) as $parcel) {
            $parcels[] = [
                'barangay' => $parcel->barangay ?? $address?->barangay ?? '',
                'municipality_province' => trim(implode(', ', array_filter([
                    $parcel->municipality ?? $address?->municipality_city ?? '',
                    $parcel->province ?? $address?->province ?? '',
                ]))),
                'total_area_ha' => (string) ($parcel->total_farm_area ?? $parcel->area_ha ?? ''),
                'within_ancestral_domain' => !empty($parcel->within_ancestral_domain) ? 'Yes' : 'No',
                'is_arb' => !empty($parcel->is_arb) ? 'Yes' : 'No',
                'ownership_doc_code' => $parcel->ownership_document_no ?? '',
                'ownership_type' => $parcel->ownership_type ?? 'Registered Owner',
                'land_owner_name' => $parcel->land_owner_name ?? '',
                'owner_rsbsa_number' => $farmer->rsbsa_number ?? '',
                'rotational_tiller_name' => '',
                'rotational_tiller_rsbsa' => '',
                'remarks' => $parcel->remarks ?? '',
                'cropping_schedule' => '',
                'commodity' => $parcel->commodity_name ?? '',
                'size_ha' => (string) ($parcel->total_farm_area ?? $parcel->area_ha ?? ''),
                'no_of_heads_trees' => '',
                'farm_type' => $parcel->farm_type ?? '1',
                'organic_agri' => !empty($parcel->is_organic) ? 'Y' : 'N',
            ];
        }

        while (count($parcels) < 3) {
            $parcels[] = [
                'barangay' => '',
                'municipality_province' => '',
                'total_area_ha' => '',
                'within_ancestral_domain' => '',
                'is_arb' => '',
                'ownership_doc_code' => '',
                'ownership_type' => '',
                'land_owner_name' => '',
                'owner_rsbsa_number' => '',
                'rotational_tiller_name' => '',
                'rotational_tiller_rsbsa' => '',
                'remarks' => '',
                'cropping_schedule' => '',
                'commodity' => '',
                'size_ha' => '',
                'no_of_heads_trees' => '',
                'farm_type' => '',
                'organic_agri' => '',
            ];
        }

        $defaults = [
            // Header
            'transaction_code_type' => 'pcn',
            'transaction_code' => '',
            'rsbsa_number' => $farmer->rsbsa_number ?? '',

            // Part 1: Personal Information
            'surname' => $profile?->last_name ?? '',
            'first_name' => $profile?->first_name ?? '',
            'middle_name' => $profile?->middle_name ?? '',
            'no_middle_name' => empty($profile?->middle_name),
            'extension_name' => $profile?->extension_name ?? '',
            'no_extension_name' => empty($profile?->extension_name),
            'sex' => $profile?->sex ? ucfirst(strtolower($profile->sex)) : '',

            // Permanent Address
            'house_lot_purok' => $address?->house_lot_bldg_no ?? '',
            'street_sitio_subdivision' => $address?->street_sitio_subdv ?? '',
            'barangay' => $address?->barangay ?? '',
            'municipality_city' => $address?->municipality_city ?? '',
            'province' => $address?->province ?? '',
            'region' => $address?->region ?? '',

            // Provincial Address (if NCR)
            'prov_house_lot_purok' => '',
            'prov_street_sitio_subdivision' => '',
            'prov_barangay' => '',
            'prov_municipality_city' => '',
            'prov_province' => '',
            'prov_region' => '',

            // Birth & Contact
            'date_of_birth' => $profile?->date_of_birth ? date('Y-m-d', strtotime($profile->date_of_birth)) : '',
            'place_of_birth_city' => $pobParts[0] ?? '',
            'place_of_birth_province' => $pobParts[1] ?? '',
            'mobile_number' => $contact?->mobile_number ?? '',
            'owns_mobile' => 'Yes',
            'mobile_owner_name' => '',
            'mobile_owner_relationship' => '',

            // Mother's Maiden Name
            'mothers_maiden_first' => '',
            'mothers_maiden_middle' => '',
            'mothers_maiden_surname' => '',
            'mothers_maiden_ext' => '',

            // Civil Status & Spouse
            'civil_status' => $profile?->civil_status ? ucfirst(strtolower($profile->civil_status)) : '',
            'spouse_first' => $spouseParts[0] ?? '',
            'spouse_middle' => count($spouseParts) > 2 ? $spouseParts[1] : '',
            'spouse_surname' => count($spouseParts) > 1 ? $spouseParts[count($spouseParts) - 1] : '',
            'spouse_ext' => '',

            // Education, ID, Religion
            'highest_formal_education' => $education?->highest_education ?? '',
            'valid_id_type' => $firstDoc?->document_type ?? '',
            'valid_id_number' => $firstDoc?->document_number ?? '',
            'religion' => $profile?->religion ?? '',
            'religion_other' => '',

            // Special Classifications
            'is_ip' => !empty($profile?->is_ip) ? 'Yes' : 'No',
            'ip_group' => $profile?->ip_group ?? '',
            'is_pwd' => !empty($profile?->is_pwd) ? 'Yes' : 'No',
            'is_4ps' => !empty($profile?->is_4ps_beneficiary) ? 'Yes' : 'No',

            // Organizations (1-3)
            'org_1' => $memberships[0] ?? '',
            'org_2' => $memberships[1] ?? '',
            'org_3' => $memberships[2] ?? '',

            // Part 2: Livelihood Profile
            'main_livelihood' => $livelihood?->livelihood_type ?? 'farmer',

            // Part 3: Farm Parcels (1-3)
            'parcels' => $parcels,

            // Part 4: Consent & Signatories
            'date_signed' => now()->format('Y-m-d'),
            'barangay_chairperson' => '',
            'cafc_mafc_chairperson' => '',
            'city_municipal_agriculturist' => '',
            'enumerator' => '',
        ];

        // Merge saved RSBSA-specific overrides if present
        $path = $this->configStoragePath($farmer->id);
        if (Storage::disk('local')->exists($path)) {
            $saved = json_decode(Storage::disk('local')->get($path), true);
            if (is_array($saved)) {
                return array_replace_recursive($defaults, $saved);
            }
        }

        return $defaults;
    }

    /**
     * Compute field-level diffs between old and new RSBSA form arrays.
     */
    protected function computeDiff(array $old, array $new): array
    {
        $oldDiff = [];
        $newDiff = [];

        foreach ($new as $key => $value) {
            if ($key === 'parcels' && is_array($value)) {
                $oldParcels = $old['parcels'] ?? [];
                foreach ($value as $idx => $parcel) {
                    if (!is_array($parcel)) {
                        continue;
                    }
                    $oldParcel = $oldParcels[$idx] ?? [];
                    foreach ($parcel as $pKey => $pVal) {
                        $prevVal = $oldParcel[$pKey] ?? '';
                        if ((string) $prevVal !== (string) $pVal) {
                            $label = 'parcel_' . ($idx + 1) . '.' . $pKey;
                            $oldDiff[$label] = $prevVal;
                            $newDiff[$label] = $pVal;
                        }
                    }
                }
                continue;
            }

            $prevVal = $old[$key] ?? null;
            if (is_bool($value) || is_bool($prevVal)) {
                if ((bool) $prevVal !== (bool) $value) {
                    $oldDiff[$key] = (bool) $prevVal;
                    $newDiff[$key] = (bool) $value;
                }
            } elseif ((string) ($prevVal ?? '') !== (string) ($value ?? '')) {
                $oldDiff[$key] = $prevVal ?? '';
                $newDiff[$key] = $value ?? '';
            }
        }

        return [$oldDiff, $newDiff];
    }

    protected function getAuditHistory(Farmer $farmer): array
    {
        return AuditLog::with('user')
            ->where('module', 'rsbsa-form')
            ->where('model_type', Farmer::class)
            ->where('model_id', $farmer->id)
            ->latest()
            ->limit(50)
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
                    'created_at_human' => $log->created_at?->diffForHumans(),
                ];
            })
            ->values()
            ->toArray();
    }

    protected function getFarmerDisplayName(Farmer $farmer): string
    {
        $p = $farmer->profile;
        if ($p) {
            return trim(implode(' ', array_filter([$p->first_name, $p->middle_name, $p->last_name]))) ?: "Farmer #{$farmer->id}";
        }
        return "Farmer #{$farmer->id}";
    }

    protected function configStoragePath(int $farmerId): string
    {
        return "rsbsa_configs/farmer_{$farmerId}.json";
    }
}
