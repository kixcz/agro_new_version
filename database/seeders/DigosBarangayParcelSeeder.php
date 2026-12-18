<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DigosBarangayParcelSeeder extends Seeder
{
    /**
     * Map farm_parcels across all 26 official Digos City barangays from
     * public/Digos_City.geojson and spread created_at across 2025 & 2026
     * so both the map choropleth and period comparison show rich data per boundary.
     */
    public function run(): void
    {
        $geoPath = public_path('Digos_City.geojson');
        if (!file_exists($geoPath)) {
            $this->command?->error('public/Digos_City.geojson not found.');
            return;
        }

        $geo = json_decode(file_get_contents($geoPath), true);
        $barangays = collect($geo['features'] ?? [])
            ->map(fn ($f) => $f['properties']['NAME_2'] ?? null)
            ->filter()
            ->unique()
            ->sort()
            ->values()
            ->all();

        if (empty($barangays)) {
            $this->command?->error('No NAME_2 barangays found in Digos_City.geojson.');
            return;
        }

        // Weighted barangays so the choropleth has natural high/medium/low variation
        $weightedBarangays = [];
        $highDensity = ['Kapatagan' => 4, 'San Jose' => 4, 'Aplaya' => 3, 'Matti' => 3, 'Tres de Mayo' => 3, 'Kiagot' => 3, 'Igpit' => 3, 'Colorado' => 2, 'Binaton' => 2, 'Ruparan' => 2, 'Sinawilan' => 2, 'San Miguel' => 2];
        foreach ($barangays as $b) {
            $w = $highDensity[$b] ?? 1;
            for ($i = 0; $i < $w; $i++) {
                $weightedBarangays[] = $b;
            }
        }

        $parcels = DB::table('farm_parcels')->select('id')->orderBy('id')->get();
        $totalWeighted = count($weightedBarangays);
        $totalBrgys = count($barangays);

        foreach ($parcels as $idx => $parcel) {
            // Guarantee every single one of the 26 barangays gets parcels first, then use weighted spread
            $barangay = $idx < $totalBrgys
                ? $barangays[$idx]
                : $weightedBarangays[($parcel->id * 5 + $idx * 3) % $totalWeighted];

            // Spread created_at across 2025 (40%) and 2026 (60%) across months 1..12
            $year = ($parcel->id % 5 < 2) ? 2025 : 2026;
            $month = (($parcel->id * 3 + $idx) % 12) + 1;
            $day = (($parcel->id * 7) % 27) + 1;
            $timestamp = sprintf('%04d-%02d-%02d 09:00:00', $year, $month, $day);

            DB::table('farm_parcels')
                ->where('id', $parcel->id)
                ->update([
                    'barangay' => $barangay,
                    'city_municipality' => 'Digos City',
                    'created_at' => $timestamp,
                ]);
        }

        $this->command?->info(
            'Mapped ' . $parcels->count() . ' farm parcels across all ' . $totalBrgys . ' Digos City GeoJSON barangays (2025–2026).'
        );
    }
}
