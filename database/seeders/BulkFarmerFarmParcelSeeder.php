<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class BulkFarmerFarmParcelSeeder extends Seeder
{
    public function run(): void
    {
        $targetFarmers = 2000;
        $existingFarmers = DB::table('farmers')->count();
        $toCreate = max(0, $targetFarmers - $existingFarmers);

        if ($toCreate === 0) {
            $this->command?->info("Database already has {$existingFarmers} farmers. Nothing to seed.");
            return;
        }

        // Load official Digos City barangays from GeoJSON if available
        $barangays = [
            'Aplaya', 'Balabag', 'Binaton', 'Cogon', 'Colorado', 'Dawis', 'Dulangan',
            'Goma', 'Igpit', 'Kapatagan', 'Kiagot', 'Lungag', 'Mahayahay', 'Matti',
            'Ruparan', 'San Agustin', 'San Jose', 'San Miguel', 'San Roque', 'Sinawilan',
            'Soong', 'Tiguman', 'Tres de Mayo', 'Zone 1', 'Zone 2', 'Zone 3',
        ];

        $geoPath = public_path('Digos_City.geojson');
        if (file_exists($geoPath)) {
            $geo = json_decode(file_get_contents($geoPath), true);
            $geoBarangays = collect($geo['features'] ?? [])
                ->map(fn ($f) => $f['properties']['NAME_2'] ?? null)
                ->filter()
                ->unique()
                ->values()
                ->all();
            if (!empty($geoBarangays)) {
                $barangays = $geoBarangays;
            }
        }

        // Load commodities and varieties
        $commodities = DB::table('commodities')->select('id', 'name', 'category_id')->get()->all();
        $varietiesByCommodity = DB::table('varieties')
            ->select('id', 'name', 'commodity_id')
            ->get()
            ->groupBy('commodity_id');

        $firstNamesMale = [
            'Juan', 'Jose', 'Pedro', 'Carlos', 'Miguel', 'Antonio', 'Roberto', 'Fernando',
            'Ricardo', 'Eduardo', 'Ramon', 'Manuel', 'Danilo', 'Rodrigo', 'Ernesto', 'Reynaldo',
            'Arturo', 'Rolando', 'Mario', 'Alfredo', 'Nestor', 'Victor', 'Jaime', 'Renato',
            'Armando', 'Cesar', 'Romeo', 'Efren', 'Virgilio', 'Noel', 'Joel', 'Alvin',
        ];
        $firstNamesFemale = [
            'Maria', 'Rosa', 'Ana', 'Teresa', 'Elena', 'Sofia', 'Carmen', 'Luz',
            'Teresita', 'Lourdes', 'Marites', 'Evelyn', 'Natividad', 'Erlinda', 'Lorna', 'Marilou',
            'Merlinda', 'Rosario', 'Virginia', 'Gloria', 'Norma', 'Josephine', 'Rowena', 'Grace',
            'Aileen', 'Gina', 'Analyn', 'Jocelyn', 'Myrna', 'Celia', 'Imelda', 'Milagros',
        ];
        $lastNames = [
            'Dela Cruz', 'Santos', 'Reyes', 'Garcia', 'Lopez', 'Gonzales', 'Martinez', 'Perez',
            'Rodriguez', 'Fernandez', 'Mendoza', 'Villanueva', 'Ramos', 'Castillo', 'Rivera', 'Aquino',
            'Bautista', 'Torres', 'Flores', 'Morales', 'Navarro', 'Ocampo', 'Pascual', 'Salazar',
            'Soriano', 'Tolentino', 'Valdez', 'Diaz', 'Alvarez', 'Castro', 'De Leon', 'Magno',
            'Panal', 'Caballero', 'Ortega', 'Enriquez', 'Sarmiento', 'Manalo', 'Padilla', 'Mercado',
        ];

        $civilStatuses = ['single', 'married', 'widowed', 'separated'];
        $religions = ['christianity', 'islam', 'others'];
        $educations = ['elementary', 'high_school_non_k12', 'junior_hs_k12', 'senior_hs_k12', 'college', 'vocational', 'none'];
        $idTypes = ['PhilSys', 'UMID', 'Drivers License', 'Voters ID', 'Postal ID'];
        $regStatuses = ['verified', 'verified', 'verified', 'submitted_to_da', 'for_submission', 'not_registered'];
        $livelihoodTypes = ['farmer', 'farmer', 'farmer', 'farmworker', 'agri_youth'];
        $ownershipTypes = ['registered_owner', 'registered_owner', 'tenant', 'lessee'];
        $farmTypes = ['irrigated', 'rainfed_upland', 'rainfed_lowland'];
        $docTypes = ['Titled Land', 'Tax Declaration', 'Free Patent', 'Homestead Patent', 'Lease Agreement'];
        $livestockTypes = ['Poultry', 'Cattle', 'Swine', 'Goat', 'Carabao'];

        $maxFarmerId = (int) (DB::table('farmers')->max('id') ?? 0);
        $baseSeq = $maxFarmerId + 1;

        $this->command?->info("Seeding {$toCreate} farmers, farms, and farm parcels in bulk chunks...");

        $chunkSize = 250;
        $createdFarmers = 0;
        $createdFarms = 0;
        $createdParcels = 0;

        for ($offset = 0; $offset < $toCreate; $offset += $chunkSize) {
            $batchCount = min($chunkSize, $toCreate - $offset);
            $farmerRows = [];
            $farmerMeta = [];

            for ($i = 0; $i < $batchCount; $i++) {
                $seq = $baseSeq + $offset + $i;
                $isMale = ($seq % 2 === 0);
                $firstName = $isMale
                    ? $firstNamesMale[array_rand($firstNamesMale)]
                    : $firstNamesFemale[array_rand($firstNamesFemale)];
                $lastName = $lastNames[array_rand($lastNames)];
                $middleName = $lastNames[array_rand($lastNames)];
                $barangay = $barangays[$seq % count($barangays)];
                $brgyCode = strtoupper(substr(preg_replace('/[^A-Za-z0-9]/', '', $barangay), 0, 3));
                $lfid = sprintf('DCAG-26-%s-%05d', $brgyCode ?: 'DGS', $seq);
                $rsbsa = sprintf('11-24-03-%03d-%06d', ($seq % 26) + 1, $seq);

                // Spread dates across 2025 & 2026
                $year = ($seq % 5 < 2) ? 2025 : 2026;
                $month = (($seq * 3) % 12) + 1;
                $day = (($seq * 7) % 27) + 1;
                $createdAt = sprintf('%04d-%02d-%02d %02d:%02d:00', $year, $month, $day, 8 + ($seq % 9), $seq % 60);

                $birthYear = rand(1958, 2003);
                $birthdate = sprintf('%04d-%02d-%02d', $birthYear, rand(1, 12), rand(1, 28));
                $purok = 'Purok ' . rand(1, 12);
                $regStatus = $regStatuses[array_rand($regStatuses)];

                $farmerRows[] = [
                    'lfid' => $lfid,
                    'registration_status' => $regStatus,
                    'enrollment_type' => ($seq % 3 === 0) ? 'updating' : 'new',
                    'enrollment_updated_at' => $createdAt,
                    'rsbsa_number' => $rsbsa,
                    'first_name' => $firstName,
                    'last_name' => $lastName,
                    'middle_name' => $middleName,
                    'extension_name' => ($isMale && $seq % 11 === 0) ? 'Jr.' : null,
                    'sex' => $isMale ? 'Male' : 'Female',
                    'birthdate' => $birthdate,
                    'place_of_birth_municipality' => 'Digos City',
                    'place_of_birth_province' => 'Davao del Sur',
                    'place_of_birth_country' => 'Philippines',
                    'religion' => $religions[array_rand($religions)],
                    'civil_status' => $civilStatuses[array_rand($civilStatuses)],
                    'main_livelihood_type' => $livelihoodTypes[array_rand($livelihoodTypes)],
                    'gross_annual_income_farming' => rand(35000, 380000),
                    'gross_annual_income_non_farming' => ($seq % 3 === 0) ? rand(10000, 120000) : 0,
                    'is_household_head' => ($seq % 10 < 7) ? 1 : 0,
                    'no_living_household_members' => rand(2, 8),
                    'no_male_household_members' => rand(1, 4),
                    'no_female_household_members' => rand(1, 4),
                    'highest_formal_education' => $educations[array_rand($educations)],
                    'is_pwd' => ($seq % 15 === 0) ? 1 : 0,
                    'is_4ps_beneficiary' => ($seq % 4 === 0) ? 1 : 0,
                    'is_ip' => ($seq % 7 === 0) ? 1 : 0,
                    'ip_specify' => ($seq % 7 === 0) ? 'Bagobo-Tagabawa' : null,
                    'government_id_type' => $idTypes[array_rand($idTypes)],
                    'government_id_number' => sprintf('ID-%04d-%06d', rand(1000, 9999), $seq),
                    'contact_number' => sprintf('09%09d', rand(100000000, 999999999)),
                    'house_lot_bldg_no_purok' => $purok,
                    'street_sitio_subdv' => "Sitio {$barangay}",
                    'barangay' => $barangay,
                    'municipality_city' => 'Digos City',
                    'province' => 'Davao del Sur',
                    'region' => 'Region XI',
                    'created_at' => $createdAt,
                    'updated_at' => $createdAt,
                ];

                $farmerMeta[] = [
                    'lfid' => $lfid,
                    'first_name' => $firstName,
                    'last_name' => $lastName,
                    'barangay' => $barangay,
                    'purok' => $purok,
                    'created_at' => $createdAt,
                    'seq' => $seq,
                ];
            }

            DB::transaction(function () use (
                $farmerRows,
                $farmerMeta,
                $commodities,
                $varietiesByCommodity,
                $ownershipTypes,
                $farmTypes,
                $docTypes,
                $livestockTypes,
                $firstNamesMale,
                $lastNames,
                &$createdFarmers,
                &$createdFarms,
                &$createdParcels
            ) {
                DB::table('farmers')->insert($farmerRows);
                $createdFarmers += count($farmerRows);

                $lfids = array_column($farmerMeta, 'lfid');
                $insertedFarmers = DB::table('farmers')
                    ->whereIn('lfid', $lfids)
                    ->pluck('id', 'lfid')
                    ->all();

                $addressRows = [];
                $farmRows = [];
                $farmMeta = [];

                foreach ($farmerMeta as $meta) {
                    $farmerId = $insertedFarmers[$meta['lfid']] ?? null;
                    if (!$farmerId) {
                        continue;
                    }

                    $addressRows[] = [
                        'farmer_id' => $farmerId,
                        'house_lot_bldg_no_purok' => $meta['purok'],
                        'street_sitio_subdv' => "Sitio {$meta['barangay']}",
                        'barangay' => $meta['barangay'],
                        'municipality_city' => 'Digos City',
                        'province' => 'Davao del Sur',
                        'region' => 'Region XI',
                        'created_at' => $meta['created_at'],
                        'updated_at' => $meta['created_at'],
                    ];

                    // Optional GPS coordinates around Digos City (lat 6.68..6.90, lng 125.25..125.42)
                    $hasGps = ($meta['seq'] % 4 !== 0);
                    $lat = $hasGps ? round(6.68 + (mt_rand(0, 22000) / 100000), 6) : null;
                    $lng = $hasGps ? round(125.25 + (mt_rand(0, 17000) / 100000), 6) : null;

                    $fid = $meta['lfid'] . '-FO1';
                    $farmRows[] = [
                        'farmer_id' => $farmerId,
                        'farm_name' => $fid,
                        'fid' => $fid,
                        'location' => "{$meta['purok']}, Brgy. {$meta['barangay']}, Digos City",
                        'latitude' => $lat,
                        'longitude' => $lng,
                        'created_at' => $meta['created_at'],
                        'updated_at' => $meta['created_at'],
                    ];

                    $farmMeta[$fid] = [
                        'barangay' => $meta['barangay'],
                        'purok' => $meta['purok'],
                        'lat' => $lat,
                        'lng' => $lng,
                        'created_at' => $meta['created_at'],
                        'seq' => $meta['seq'],
                    ];
                }

                if (!empty($addressRows)) {
                    DB::table('farmer_addresses')->insert($addressRows);
                }

                if (!empty($farmRows)) {
                    DB::table('farms')->insert($farmRows);
                    $createdFarms += count($farmRows);

                    $fids = array_keys($farmMeta);
                    $insertedFarms = DB::table('farms')
                        ->whereIn('fid', $fids)
                        ->pluck('id', 'fid')
                        ->all();

                    $parcelRows = [];
                    foreach ($farmMeta as $fid => $fMeta) {
                        $farmId = $insertedFarms[$fid] ?? null;
                        if (!$farmId) {
                            continue;
                        }

                        // ~80% have 1 parcel, ~20% have 2 parcels (~2,376 parcels total)
                        $parcelCount = ($fMeta['seq'] % 5 === 0) ? 2 : 1;

                        for ($p = 1; $p <= $parcelCount; $p++) {
                            $ownershipType = $ownershipTypes[array_rand($ownershipTypes)];
                            $farmType = $farmTypes[array_rand($farmTypes)];
                            $area = round(mt_rand(50, 850) / 100, 2);

                            $commodity = !empty($commodities) ? $commodities[array_rand($commodities)] : null;
                            $commodityId = $commodity?->id;
                            $categoryId = $commodity?->category_id;
                            $varietyId = null;
                            if ($commodityId && isset($varietiesByCommodity[$commodityId]) && $varietiesByCommodity[$commodityId]->isNotEmpty()) {
                                $varietyId = $varietiesByCommodity[$commodityId]->random()->id;
                            }

                            $pLat = $fMeta['lat'] !== null ? round($fMeta['lat'] + (mt_rand(-80, 80) / 100000), 6) : null;
                            $pLng = $fMeta['lng'] !== null ? round($fMeta['lng'] + (mt_rand(-80, 80) / 100000), 6) : null;

                            $parcelRows[] = [
                                'farm_id' => $farmId,
                                'fpid' => "{$fid}-PO{$p}",
                                'parcel_number' => "Parcel {$p}",
                                'location' => "{$fMeta['purok']}, Sitio {$fMeta['barangay']}",
                                'barangay' => $fMeta['barangay'],
                                'city_municipality' => 'Digos City',
                                'latitude' => $pLat,
                                'longitude' => $pLng,
                                'total_farm_area' => $area,
                                'parcel_size' => $area,
                                'within_ancestral_domain' => ($fMeta['seq'] % 9 === 0) ? 1 : 0,
                                'ownership_document_type' => $docTypes[array_rand($docTypes)],
                                'is_agrarian_reform_beneficiary' => ($fMeta['seq'] % 6 === 0) ? 1 : 0,
                                'ownership_type' => $ownershipType,
                                'landowner_first_name' => $ownershipType !== 'registered_owner' ? $firstNamesMale[array_rand($firstNamesMale)] : null,
                                'landowner_surname' => $ownershipType !== 'registered_owner' ? $lastNames[array_rand($lastNames)] : null,
                                'commodity_id' => $commodityId,
                                'variety_id' => $varietyId,
                                'commodity_category_id' => $categoryId,
                                'livestock_heads' => ($fMeta['seq'] % 4 === 0) ? rand(5, 60) : null,
                                'livestock_type' => ($fMeta['seq'] % 4 === 0) ? $livestockTypes[array_rand($livestockTypes)] : null,
                                'farm_type' => $farmType,
                                'is_organic_practitioner' => ($fMeta['seq'] % 4 === 0) ? 1 : 0,
                                'remarks' => "Active agricultural parcel in Brgy. {$fMeta['barangay']}, Digos City",
                                'created_at' => $fMeta['created_at'],
                                'updated_at' => $fMeta['created_at'],
                            ];
                        }
                    }

                    foreach (array_chunk($parcelRows, 250) as $pChunk) {
                        DB::table('farm_parcels')->insert($pChunk);
                    }
                    $createdParcels += count($parcelRows);
                }
            });
        }

        $this->command?->info(
            "Seeded {$createdFarmers} farmers, {$createdFarms} farms, and {$createdParcels} farm parcels."
        );
    }
}
