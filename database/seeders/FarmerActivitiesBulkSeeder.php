<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class FarmerActivitiesBulkSeeder extends Seeder
{
    public function run(): void
    {
        $adminUserId = DB::table('users')->value('id') ?? 1;

        $distRecordIds = DB::table('distribution_records')->pluck('id')->all();
        $monFolderIds = DB::table('crop_monitoring_folders')->pluck('crop_monitoring_folder_id')->all();
        $dmgRecords = DB::table('crop_damage_records')->select('crop_damage_record_id', 'damage_type_id')->get()->all();
        $damageTypes = DB::table('damage_types')->pluck('damage_type_id')->all();

        if (empty($distRecordIds) || empty($monFolderIds) || empty($dmgRecords) || empty($damageTypes)) {
            $this->command?->error('Missing parent records (distribution_records, crop_monitoring_folders, crop_damage_records, or damage_types).');
            return;
        }

        // Real existing storage proof images so every seeded card renders a crisp photo
        $allocPhotos = [
            'commodities/5D3THeET7KSOUISgoDC4RvdasxsOgWyk9hYihuIX.jpg',
            'commodities/Ieyej7YPozyx8UDZCXzLa4QNqPhOiSGNvAYFQ4EP.jpg',
            'commodities/RiKDzrnDCigF1s3jaRRc8tt3HD4AVwKACi4T5SkK.jpg',
        ];
        $monitoringPhotos = [
            'farm-parcels/2654/7zuzWq0AX2wLnfhhXQMs6zj7tFsCJnJH1Geqik0t.jpg',
            'farm-parcels/2654/Rw6Fgl0y5pmKrUSx6pRdwTTpk3RIg5K6FjsHjRc9.jpg',
            'farm-parcels/2815/dcoz1z36Dn70RbV0ugdvM3dTLQX5NTe13LOtnq4i.jpg',
        ];
        $damagePhotos = [
            'damage-images/TGIzCKYo83CmiInDPM3DWcg6JC3mGPfj1xvoggLd.jpg',
            'farm-parcels/2654/Rw6Fgl0y5pmKrUSx6pRdwTTpk3RIg5K6FjsHjRc9.jpg',
        ];

        // Load all farmers + their first farm
        $farmers = DB::table('farmers')
            ->select('id', 'lfid', 'first_name', 'last_name', 'barangay')
            ->orderBy('id')
            ->get();

        $firstFarmByFarmer = DB::table('farms')
            ->select('id', 'farmer_id', 'latitude', 'longitude')
            ->orderBy('id')
            ->get()
            ->unique('farmer_id')
            ->keyBy('farmer_id');

        // Existing coverage sets so we don't duplicate when re-run
        $existingAllocLfids = DB::table('distribution_record_items')
            ->whereNotNull('farmer_lfid')
            ->pluck('farmer_lfid')
            ->flip()
            ->all();

        $existingMonFarmerIds = DB::table('crop_monitoring_items')
            ->whereNotNull('farmer_id')
            ->pluck('farmer_id')
            ->flip()
            ->all();

        $existingDmgFarmerIds = DB::table('crop_damage_record_items')
            ->whereNotNull('farmer_id')
            ->pluck('farmer_id')
            ->flip()
            ->all();

        $existingDmgFarmIds = DB::table('crop_damage_record_items')
            ->whereNotNull('farm_id')
            ->pluck('farm_id')
            ->flip()
            ->all();

        $commodities = [
            ['Rice', 'PSB Rc82'],
            ['Rice', 'NSIC Rc222'],
            ['Corn', 'NK6410 BT'],
            ['Banana', 'Cavendish'],
            ['Banana', 'Lakatan'],
            ['Mango', 'Carabao'],
            ['Tomato', 'Diamante Max'],
            ['Eggplant', 'Morena F1'],
            ['Cabbage', 'Scorpio'],
            ['Coconut', 'Tall'],
        ];

        $cropStages = ['Land Preparation', 'Seedling', 'Vegetative', 'Flowering', 'Fruiting / Grain Filling', 'Maturing / Harvest Ready'];
        $weatherConditions = ['Sunny', 'Partly Cloudy', 'Light Rain', 'Overcast', 'Clear Skies'];
        $allocStatuses = ['received', 'received', 'received', 'pending'];
        $dmgSeverities = ['low', 'medium', 'medium', 'high'];
        $dmgStatuses = ['verified', 'verified', 'pending', 'closed'];
        $monStatuses = ['verified', 'verified', 'pending'];

        $allocBatch = [];
        $monBatch = [];
        $dmgBatch = [];

        $allocCount = 0;
        $monCount = 0;
        $dmgCount = 0;

        foreach ($farmers as $idx => $farmer) {
            $farm = $firstFarmByFarmer->get($farmer->id);
            $farmId = $farm?->id;
            $lat = $farm?->latitude ?? round(6.72 + (($idx % 120) / 1000), 6);
            $lng = $farm?->longitude ?? round(125.30 + (($idx % 90) / 1000), 6);

            $year = ($idx % 3 === 0) ? 2025 : 2026;
            $month = (($idx * 3) % 12) + 1;
            $day = (($idx * 5) % 27) + 1;
            $ts = sprintf('%04d-%02d-%02d %02d:%02d:00', $year, $month, $day, 8 + ($idx % 9), $idx % 60);
            $obsDate = sprintf('%04d-%02d-%02d', $year, $month, $day);

            [$cropName, $varietyName] = $commodities[$idx % count($commodities)];

            // 1. Allocation item (at least 1 per farmer)
            if ($farmer->lfid && !isset($existingAllocLfids[$farmer->lfid])) {
                $status = $allocStatuses[$idx % count($allocStatuses)];
                $allocBatch[] = [
                    'distribution_record_id' => $distRecordIds[$idx % count($distRecordIds)],
                    'farmer_lfid' => $farmer->lfid,
                    'quantity_allocated' => round(mt_rand(5, 50) + (mt_rand(0, 99) / 100), 2),
                    'user_id' => $adminUserId,
                    'approved_by' => $status !== 'pending' ? $adminUserId : null,
                    'status' => $status,
                    'photo_proof' => $allocPhotos[$idx % count($allocPhotos)],
                    'notes' => "Released allocation package for {$farmer->first_name} {$farmer->last_name} in Brgy. " . ($farmer->barangay ?: 'Digos City'),
                    'created_at' => $ts,
                    'updated_at' => $ts,
                ];
                $allocCount++;
            }

            // 2. Crop monitoring item (at least 1 per farmer)
            if (!isset($existingMonFarmerIds[$farmer->id])) {
                $stage = $cropStages[$idx % count($cropStages)];
                $monBatch[] = [
                    'folder_id' => $monFolderIds[$idx % count($monFolderIds)],
                    'farmer_id' => $farmer->id,
                    'farm_id' => $farmId,
                    'item_name' => "{$cropName} ({$varietyName}) — {$stage}",
                    'crop_stage' => $stage,
                    'status' => $monStatuses[$idx % count($monStatuses)],
                    'description' => "Field monitoring inspection for {$cropName} ({$varietyName}) at {$stage} stage. Canopy vigor and moisture levels recorded.",
                    'latitude' => $lat,
                    'longitude' => $lng,
                    'temperature' => round(mt_rand(250, 335) / 10, 1),
                    'weather_condition' => $weatherConditions[$idx % count($weatherConditions)],
                    'humidity' => mt_rand(60, 88),
                    'wind_speed' => round(mt_rand(30, 180) / 10, 1),
                    'weather_notes' => 'Normal field observation conditions.',
                    'media_path' => $monitoringPhotos[$idx % count($monitoringPhotos)],
                    'updated_by' => $adminUserId,
                    'observation_date' => $obsDate,
                    'created_at' => $ts,
                    'updated_at' => $ts,
                ];
                $monCount++;
            }

            // 3. Crop damage item (at least 1 per farmer with a farm)
            if ($farmId && !isset($existingDmgFarmerIds[$farmer->id]) && !isset($existingDmgFarmIds[$farmId])) {
                $dmgRec = $dmgRecords[$idx % count($dmgRecords)];
                $dmgTypeId = $dmgRec->damage_type_id ?: $damageTypes[$idx % count($damageTypes)];
                $severity = $dmgSeverities[$idx % count($dmgSeverities)];
                $dmgBatch[] = [
                    'crop_damage_record_id' => $dmgRec->crop_damage_record_id,
                    'logged_by' => $adminUserId,
                    'photo_path' => $damagePhotos[$idx % count($damagePhotos)],
                    'farm_id' => $farmId,
                    'farmer_id' => $farmer->id,
                    'commodity_name' => $cropName,
                    'variety_name' => $varietyName,
                    'damage_type_id' => $dmgTypeId,
                    'damage_severity' => $severity,
                    'status' => $dmgStatuses[$idx % count($dmgStatuses)],
                    'notes' => "Field assessment logged {$severity} severity impact on {$cropName} ({$varietyName}). Photo proof attached.",
                    'latitude' => $lat,
                    'longitude' => $lng,
                    'temperature' => round(mt_rand(250, 335) / 10, 1),
                    'humidity' => mt_rand(65, 92),
                    'weather_condition' => $weatherConditions[$idx % count($weatherConditions)],
                    'wind_speed' => round(mt_rand(40, 220) / 10, 1),
                    'created_at' => $ts,
                    'updated_at' => $ts,
                ];
                $dmgCount++;
            }

            if (count($allocBatch) >= 250) {
                DB::table('distribution_record_items')->insert($allocBatch);
                $allocBatch = [];
            }
            if (count($monBatch) >= 250) {
                DB::table('crop_monitoring_items')->insert($monBatch);
                $monBatch = [];
            }
            if (count($dmgBatch) >= 250) {
                DB::table('crop_damage_record_items')->insert($dmgBatch);
                $dmgBatch = [];
            }
        }

        if (!empty($allocBatch)) {
            DB::table('distribution_record_items')->insert($allocBatch);
        }
        if (!empty($monBatch)) {
            DB::table('crop_monitoring_items')->insert($monBatch);
        }
        if (!empty($dmgBatch)) {
            DB::table('crop_damage_record_items')->insert($dmgBatch);
        }

        $this->command?->info("Seeded {$allocCount} allocations, {$monCount} crop monitoring entries, and {$dmgCount} crop damage items.");
    }
}
