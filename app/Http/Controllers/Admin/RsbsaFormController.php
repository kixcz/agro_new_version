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
            // 1. Update core Farmer record directly (primary storage for farmer fields)
            $farmerDirect = [];
            if (array_key_exists('rsbsa_number', $incoming)) $farmerDirect['rsbsa_number'] = $incoming['rsbsa_number'] ?: null;
            if (!empty($incoming['surname'])) $farmerDirect['last_name'] = $incoming['surname'];
            if (!empty($incoming['first_name'])) $farmerDirect['first_name'] = $incoming['first_name'];
            if (array_key_exists('middle_name', $incoming)) $farmerDirect['middle_name'] = !empty($incoming['no_middle_name']) ? null : ($incoming['middle_name'] ?: null);
            if (array_key_exists('extension_name', $incoming)) $farmerDirect['extension_name'] = !empty($incoming['no_extension_name']) ? null : ($incoming['extension_name'] ?: null);
            if (!empty($incoming['sex'])) $farmerDirect['sex'] = $incoming['sex'];
            if (!empty($incoming['date_of_birth'])) $farmerDirect['birthdate'] = $incoming['date_of_birth'];
            if (array_key_exists('place_of_birth_city', $incoming)) $farmerDirect['place_of_birth_municipality'] = $incoming['place_of_birth_city'] ?: null;
            if (array_key_exists('place_of_birth_province', $incoming)) $farmerDirect['place_of_birth_province'] = $incoming['place_of_birth_province'] ?: null;
            if (!empty($incoming['civil_status'])) $farmerDirect['civil_status'] = strtolower($incoming['civil_status']);
            if (!empty($incoming['religion'])) {
                $farmerDirect['religion'] = $incoming['religion'] === 'Others'
                    ? ($incoming['religion_other'] ?: 'Others')
                    : $incoming['religion'];
            }
            if (array_key_exists('house_lot_purok', $incoming)) $farmerDirect['house_lot_bldg_no_purok'] = $incoming['house_lot_purok'] ?: null;
            if (array_key_exists('street_sitio_subdivision', $incoming)) $farmerDirect['street_sitio_subdv'] = $incoming['street_sitio_subdivision'] ?: null;
            if (array_key_exists('barangay', $incoming)) $farmerDirect['barangay'] = $incoming['barangay'] ?: null;
            if (array_key_exists('municipality_city', $incoming)) $farmerDirect['municipality_city'] = $incoming['municipality_city'] ?: null;
            if (array_key_exists('province', $incoming)) $farmerDirect['province'] = $incoming['province'] ?: null;
            if (array_key_exists('region', $incoming)) $farmerDirect['region'] = $incoming['region'] ?: null;
            if (array_key_exists('mobile_number', $incoming)) $farmerDirect['contact_number'] = $incoming['mobile_number'] ?: null;
            if (array_key_exists('spouse_first', $incoming)) $farmerDirect['spouse_first_name'] = $incoming['spouse_first'] ?: null;
            if (array_key_exists('spouse_middle', $incoming)) $farmerDirect['spouse_middle_name'] = $incoming['spouse_middle'] ?: null;
            if (array_key_exists('spouse_surname', $incoming)) $farmerDirect['spouse_surname'] = $incoming['spouse_surname'] ?: null;
            if (array_key_exists('spouse_ext', $incoming)) $farmerDirect['spouse_extension_name'] = $incoming['spouse_ext'] ?: null;
            if (!empty($incoming['highest_formal_education'])) $farmerDirect['highest_formal_education'] = $incoming['highest_formal_education'];
            if (array_key_exists('valid_id_type', $incoming)) $farmerDirect['government_id_type'] = $incoming['valid_id_type'] ?: null;
            if (array_key_exists('valid_id_number', $incoming)) $farmerDirect['government_id_number'] = $incoming['valid_id_number'] ?: null;
            if (isset($incoming['is_pwd'])) $farmerDirect['is_pwd'] = ($incoming['is_pwd'] === 'Yes' || $incoming['is_pwd'] === true) ? 1 : 0;
            if (isset($incoming['is_4ps'])) $farmerDirect['is_4ps_beneficiary'] = ($incoming['is_4ps'] === 'Yes' || $incoming['is_4ps'] === true) ? 1 : 0;
            if (isset($incoming['is_ip'])) $farmerDirect['is_ip'] = ($incoming['is_ip'] === 'Yes' || $incoming['is_ip'] === true) ? 1 : 0;
            if (array_key_exists('ip_group', $incoming)) $farmerDirect['ip_specify'] = $incoming['ip_group'] ?: null;
            if (!empty($incoming['main_livelihood'])) $farmerDirect['main_livelihood_type'] = $incoming['main_livelihood'];

            if (!empty($farmerDirect)) {
                $farmer->fill($farmerDirect);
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
        ])->setPaper([0, 0, 612, 936], 'portrait')->setOption('isRemoteEnabled', false);

        $safeName = preg_replace('/[^A-Za-z0-9_-]+/', '-', $farmerName);
        $filename = "RSBSA-Form-03-2021-{$safeName}.pdf";

        if ($request->boolean('preview')) {
            return $pdf->stream($filename);
        }

        return $pdf->download($filename);
    }

    /**
     * Download the RSBSA Enrollment Form (01-2024) as a Word (.docx) document.
     */
    public function exportDocx(Request $request, Farmer $farmer)
    {
        $formData = $this->buildFormData($farmer);
        $user = $request->user();
        $userName = $user ? trim(($user->first_name ?? '') . ' ' . ($user->last_name ?? '')) : 'System';
        $farmerName = $this->getFarmerDisplayName($farmer);

        AuditLog::create([
            'user_id' => $user?->id,
            'event' => 'rsbsa_form_downloaded',
            'auditable_type' => Farmer::class,
            'auditable_id' => $farmer->id,
            'old_values' => [],
            'new_values' => ['action' => 'downloaded_rsbsa_01_2024_docx', 'farmer' => $farmerName],
            'url' => $request->fullUrl(),
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'description' => "{$userName} downloaded RSBSA Enrollment Form (01-2024) DOCX for {$farmerName}",
        ]);

        $html = view('pdf.rsbsa-enrollment-form', [
            'farmer' => $farmer,
            'form' => $formData,
            'isPdf' => true,
        ])->render();

        $wordHtml = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">'
            . '<head><meta charset="utf-8"><title>RSBSA Enrollment Form (01-2024)</title></head><body>'
            . $html
            . '</body></html>';

        $safeName = preg_replace('/[^A-Za-z0-9_-]+/', '-', $farmerName);
        $filename = "RSBSA-Form-01-2024-{$safeName}.docx";

        return response($wordHtml, 200, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'Content-Disposition' => 'attachment; filename="' . $filename . '"',
        ]);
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
            'farms.farmParcels.commodity',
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
            $landownerFull = trim(implode(' ', array_filter([
                $parcel->landowner_first_name ?? '',
                $parcel->landowner_middle_name ?? '',
                $parcel->landowner_surname ?? '',
                $parcel->landowner_extension_name ?? '',
            ])));

            $parcels[] = [
                'barangay' => $parcel->barangay ?? $address?->barangay ?? $farmer->barangay ?? '',
                'municipality_province' => trim(implode(', ', array_filter([
                    $parcel->city_municipality ?? $parcel->municipality ?? $address?->municipality_city ?? $farmer->municipality_city ?? '',
                    $parcel->province ?? $address?->province ?? $farmer->province ?? '',
                ]))),
                'total_area_ha' => (string) ($parcel->total_farm_area ?? $parcel->parcel_size ?? $parcel->area_ha ?? ''),
                'within_ancestral_domain' => !empty($parcel->within_ancestral_domain) ? 'Yes' : 'No',
                'is_arb' => (!empty($parcel->is_agrarian_reform_beneficiary) || !empty($parcel->is_arb)) ? 'Yes' : 'No',
                'ownership_doc_code' => $parcel->ownership_document_type ?? $parcel->ownership_document_no ?? '',
                'ownership_type' => $parcel->ownership_type ?? 'Registered Owner',
                'land_owner_name' => $landownerFull ?: ($parcel->land_owner_name ?? ''),
                'owner_rsbsa_number' => $farmer->rsbsa_number ?? '',
                'rotational_tiller_name' => '',
                'rotational_tiller_rsbsa' => '',
                'remarks' => $parcel->remarks ?? '',
                'cropping_schedule' => '',
                'commodity' => $parcel->commodity?->name ?? $parcel->commodity_name ?? '',
                'size_ha' => (string) ($parcel->parcel_size ?? $parcel->total_farm_area ?? $parcel->area_ha ?? ''),
                'no_of_heads_trees' => (string) ($parcel->livestock_heads ?? ''),
                'farm_type' => $parcel->farm_type ?? '1',
                'organic_agri' => (!empty($parcel->is_organic_practitioner) || !empty($parcel->is_organic)) ? 'Y' : 'N',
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

        $rawDob = $profile?->date_of_birth ?? $farmer->birthdate ?? null;
        $rawSex = $profile?->sex ?? $farmer->sex ?? '';
        $rawCivil = $profile?->civil_status ?? $farmer->civil_status ?? '';
        $rawMiddle = $profile?->middle_name ?? $farmer->middle_name ?? '';
        $rawExt = $profile?->extension_name ?? $farmer->extension_name ?? '';

        $defaults = [
            // Header
            'transaction_code_type' => 'pcn',
            'transaction_code' => '',
            'rsbsa_number' => $farmer->rsbsa_number ?? '',

            // Part 1: Personal Information
            'surname' => $profile?->last_name ?? $farmer->last_name ?? '',
            'first_name' => $profile?->first_name ?? $farmer->first_name ?? '',
            'middle_name' => $rawMiddle,
            'no_middle_name' => empty($rawMiddle),
            'extension_name' => $rawExt,
            'no_extension_name' => empty($rawExt),
            'sex' => $rawSex ? ucfirst(strtolower($rawSex)) : '',

            // Permanent Address
            'house_lot_purok' => $address?->house_lot_bldg_no ?? $farmer->house_lot_bldg_no_purok ?? '',
            'street_sitio_subdivision' => $address?->street_sitio_subdv ?? $farmer->street_sitio_subdv ?? '',
            'barangay' => $address?->barangay ?? $farmer->barangay ?? '',
            'municipality_city' => $address?->municipality_city ?? $farmer->municipality_city ?? '',
            'province' => $address?->province ?? $farmer->province ?? '',
            'region' => $address?->region ?? $farmer->region ?? '',

            // Provincial Address (if NCR)
            'prov_house_lot_purok' => '',
            'prov_street_sitio_subdivision' => '',
            'prov_barangay' => '',
            'prov_municipality_city' => '',
            'prov_province' => '',
            'prov_region' => '',

            // Birth & Contact
            'date_of_birth' => $rawDob ? date('Y-m-d', strtotime((string) $rawDob)) : '',
            'place_of_birth_city' => ($pobParts[0] ?? '') ?: ($farmer->place_of_birth_municipality ?? ''),
            'place_of_birth_province' => ($pobParts[1] ?? '') ?: ($farmer->place_of_birth_province ?? ''),
            'mobile_number' => $contact?->mobile_number ?? $farmer->contact_number ?? '',
            'owns_mobile' => 'Yes',
            'mobile_owner_name' => '',
            'mobile_owner_relationship' => '',

            // Mother's Maiden Name
            'mothers_maiden_first' => '',
            'mothers_maiden_middle' => '',
            'mothers_maiden_surname' => '',
            'mothers_maiden_ext' => '',

            // Civil Status & Spouse
            'civil_status' => $rawCivil ? ucfirst(strtolower($rawCivil)) : '',
            'spouse_first' => ($spouseParts[0] ?? '') ?: ($farmer->spouse_first_name ?? ''),
            'spouse_middle' => (count($spouseParts) > 2 ? $spouseParts[1] : '') ?: ($farmer->spouse_middle_name ?? ''),
            'spouse_surname' => (count($spouseParts) > 1 ? $spouseParts[count($spouseParts) - 1] : '') ?: ($farmer->spouse_surname ?? ''),
            'spouse_ext' => $farmer->spouse_extension_name ?? '',

            // Education, ID, Religion
            'highest_formal_education' => $education?->highest_education ?? $farmer->highest_formal_education ?? '',
            'valid_id_type' => $firstDoc?->document_type ?? $farmer->government_id_type ?? '',
            'valid_id_number' => $firstDoc?->document_number ?? $farmer->government_id_number ?? '',
            'religion' => $profile?->religion ?? $farmer->religion ?? '',
            'religion_other' => '',

            // Special Classifications
            'is_ip' => (!empty($profile?->is_ip) || !empty($farmer->is_ip)) ? 'Yes' : 'No',
            'ip_group' => $profile?->ip_group ?? $farmer->ip_specify ?? '',
            'is_pwd' => (!empty($profile?->is_pwd) || !empty($farmer->is_pwd)) ? 'Yes' : 'No',
            'is_4ps' => (!empty($profile?->is_4ps_beneficiary) || !empty($farmer->is_4ps_beneficiary)) ? 'Yes' : 'No',

            // Organizations (1-3)
            'org_1' => $memberships[0] ?? '',
            'org_2' => $memberships[1] ?? '',
            'org_3' => $memberships[2] ?? '',

            // Part 2: Livelihood Profile
            'main_livelihood' => $livelihood?->main_livelihood ?? $livelihood?->livelihood_type ?? $farmer->main_livelihood_type ?? 'farmer',

            // Part 3: Farm Parcels (1-3)
            'parcels' => $parcels,

            // Part 4: Consent & Signatories
            'date_signed' => now()->format('Y-m-d'),
            'barangay_chairperson' => '',
            'cafc_mafc_chairperson' => '',
            'city_municipal_agriculturist' => '',
            'enumerator' => '',
        ];

        // Merge saved RSBSA-specific overrides if present (do not overwrite populated defaults with empty strings)
        $path = $this->configStoragePath($farmer->id);
        if (Storage::disk('local')->exists($path)) {
            $saved = json_decode(Storage::disk('local')->get($path), true);
            if (is_array($saved)) {
                foreach ($saved as $k => $v) {
                    if ($k === 'parcels' && is_array($v)) {
                        foreach ($v as $idx => $pSaved) {
                            if (is_array($pSaved) && isset($defaults['parcels'][$idx])) {
                                foreach ($pSaved as $pk => $pv) {
                                    if ($pv !== '' && $pv !== null) {
                                        $defaults['parcels'][$idx][$pk] = $pv;
                                    }
                                }
                            }
                        }
                    } elseif ($v !== '' && $v !== null) {
                        $defaults[$k] = $v;
                    }
                }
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
