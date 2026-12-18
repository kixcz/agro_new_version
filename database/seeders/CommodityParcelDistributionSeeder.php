<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Commodity;
use App\Models\User;
use App\Models\Variety;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class CommodityParcelDistributionSeeder extends Seeder
{
    /**
     * Non-destructively seed additional commodity categories, commodities,
     * varieties, and assign commodities to farm parcels that have none.
     */
    public function run(): void
    {
        $adminUser = User::whereHas('role', function ($q) {
            $q->whereIn('name', ['admin', 'super_admin']);
        })->first() ?? User::first();

        $userId = $adminUser?->id;

        $catalog = [
            'Vegetable' => [
                'description' => 'Fresh vegetables and leafy greens for local markets',
                'commodities' => [
                    'Eggplant' => ['desc' => 'Purple elongated eggplants widely grown in lowland farms', 'varieties' => ['Morena F1', 'Casino 901']],
                    'Cabbage' => ['desc' => 'Crisp highland and mid-elevation cabbage heads', 'varieties' => ['Scorpio', 'Rareball']],
                    'Squash' => ['desc' => 'Nutrient-dense kalabasa grown year-round', 'varieties' => ['Suprema F1', 'Rizalina']],
                ],
            ],
            'Fruit' => [
                'description' => 'Sweet and nutritious tropical fruits from local farms',
                'commodities' => [
                    'Pineapple' => ['desc' => 'Sweet tropical pineapples suited for warm uplands', 'varieties' => ['Queen', 'MD2']],
                    'Durian' => ['desc' => 'High-value Davao region specialty fruit', 'varieties' => ['Puyat', 'Duyaya']],
                    'Calamansi' => ['desc' => 'Philippine lime widely used in culinary and beverage processing', 'varieties' => ['Native Calamansi']],
                ],
            ],
            'Grain' => [
                'description' => 'Essential grains and cereals for daily consumption',
                'commodities' => [
                    'Sorghum' => ['desc' => 'Drought-tolerant cereal grain for food and feed', 'varieties' => ['Sweet Sorghum']],
                ],
            ],
            'Legume' => [
                'description' => 'Protein-rich beans, peas, and lentils',
                'commodities' => [
                    'Peanut' => ['desc' => 'Groundnut legume ideal for crop rotation', 'varieties' => ['NSIC Pn 15', 'Biyaya']],
                    'String Beans' => ['desc' => 'Yardlong sitao grown across smallholder farms', 'varieties' => ['Sandigan', 'Negro Star']],
                ],
            ],
            'Root Crop' => [
                'description' => 'Underground vegetables and tubers',
                'commodities' => [
                    'Taro (Gabi)' => ['desc' => 'Starchy root crop thriving in moist soils', 'varieties' => ['VG-9', 'San Fernando']],
                    'Ube (Purple Yam)' => ['desc' => 'High-value purple tuber for food processing', 'varieties' => ['Kinampay', 'VU-2']],
                ],
            ],
            'Industrial & Commercial Crop' => [
                'description' => 'High-value plantation and commercial crops',
                'commodities' => [
                    'Coconut' => ['desc' => 'Major plantation crop for copra, oil, and coco sugar', 'varieties' => ['Laguna Tall', 'Tacunan Dwarf']],
                    'Cacao' => ['desc' => 'Fine flavor cacao beans for chocolate production', 'varieties' => ['UF18', 'BR25']],
                    'Coffee' => ['desc' => 'Upland coffee beans grown in cool elevations', 'varieties' => ['Robusta', 'Arabica']],
                    'Sugarcane' => ['desc' => 'Commercial cane crop for sugar and muscovado', 'varieties' => ['Phil 8013', 'VMC 84-524']],
                ],
            ],
            'Spices & Herbs' => [
                'description' => 'Aromatic spices, bulbs, and culinary herbs',
                'commodities' => [
                    'Ginger' => ['desc' => 'Aromatic rhizome crop for fresh and powdered markets', 'varieties' => ['Native Ginger', 'Hawaiian']],
                    'Red Onion' => ['desc' => 'High-demand bulb crop for domestic markets', 'varieties' => ['Red Pinoy', 'Super Pinoy']],
                    'Chili Pepper' => ['desc' => 'Siling labuyo and panigang varieties', 'varieties' => ['Siling Labuyo', 'Django F1']],
                ],
            ],
        ];

        foreach ($catalog as $categoryName => $categoryData) {
            $category = Category::firstOrCreate(
                ['name' => $categoryName],
                [
                    'description' => $categoryData['description'],
                    'user_id' => $userId,
                ]
            );

            foreach ($categoryData['commodities'] as $commodityName => $commodityInfo) {
                $commodity = Commodity::firstOrCreate(
                    ['name' => $commodityName],
                    [
                        'user_id' => $userId,
                        'category_id' => $category->id,
                        'description' => $commodityInfo['desc'],
                        'image_path' => null,
                    ]
                );

                foreach ($commodityInfo['varieties'] as $varietyName) {
                    Variety::firstOrCreate(
                        [
                            'commodity_id' => $commodity->id,
                            'name' => $varietyName,
                        ],
                        [
                            'description' => "{$varietyName} variety of {$commodityName}",
                        ]
                    );
                }
            }
        }

        // Assign realistic commodities & categories to farm_parcels that have no commodity_id yet
        $allCommodities = Commodity::with('varieties')->get();
        if ($allCommodities->isEmpty()) {
            return;
        }

        // Weight major crops slightly higher for realistic agricultural distribution
        $weighted = [];
        $majorCrops = ['Rice' => 5, 'Corn' => 4, 'Banana' => 4, 'Coconut' => 4, 'Mango' => 3, 'Cacao' => 3, 'Coffee' => 2, 'Tomato' => 2, 'Eggplant' => 2, 'Cassava' => 2];
        foreach ($allCommodities as $c) {
            $weight = $majorCrops[$c->name] ?? 1;
            for ($i = 0; $i < $weight; $i++) {
                $weighted[] = $c;
            }
        }

        $unassignedParcels = DB::table('farm_parcels')
            ->whereNull('commodity_id')
            ->select('id')
            ->get();

        $totalWeighted = count($weighted);
        foreach ($unassignedParcels as $idx => $parcel) {
            // Deterministic pseudo-random spread across commodities
            $picked = $weighted[($parcel->id * 7 + $idx * 3) % $totalWeighted];
            $variety = $picked->varieties->isNotEmpty()
                ? $picked->varieties[$parcel->id % $picked->varieties->count()]
                : null;

            DB::table('farm_parcels')
                ->where('id', $parcel->id)
                ->update([
                    'commodity_category_id' => $picked->category_id,
                    'commodity_id' => $picked->id,
                    'variety_id' => $variety?->id,
                ]);
        }

        $this->command?->info(
            'Seeded categories, commodities, varieties, and assigned commodities to ' . $unassignedParcels->count() . ' farm parcels.'
        );
    }
}
