<?php

use App\Models\Barangay;
use App\Models\Commodity;
use App\Models\CropDamageRecord;
use App\Models\CropMonitoringFolder;
use App\Models\DistributionRecord;
use App\Models\Farm;
use App\Models\Farmer;
use App\Models\Program;
use App\Models\Task;
use App\Models\TechnicianReport;
use App\Models\User;

return [
    'minimum_characters' => 2,
    'per_category_limit' => 5,
    'results_per_page' => 15,

    'modules' => [
        'farmers' => [
            'label' => 'Farmers',
            'model' => Farmer::class,
            'permission' => 'farmers.view',
            'roles' => ['super admin', 'admin', 'technician', 'farmer'],
            'columns' => [
                'first_name',
                'middle_name',
                'last_name',
                'lfid',
                'rsbsa_number',
                'contact_number',
                'barangay',
                'municipality_city',
            ],
            'full_name_columns' => ['first_name', 'middle_name', 'last_name'],
            'title' => 'full_name',
            'subtitle_fields' => ['lfid', 'rsbsa_number', 'barangay'],
            'route' => 'admin.farmers.show',
            'farmer_route' => 'farmer.profile',
            'route_key' => 'id',
            'barangay_column' => 'barangay',
        ],

        'farms' => [
            'label' => 'Farms & Parcels',
            'model' => Farm::class,
            'permission' => 'farms.view',
            'roles' => ['super admin', 'admin', 'technician', 'farmer'],
            'columns' => [
                'farm_name',
                'fid',
            ],
            'relations' => [
                'farmer' => ['first_name', 'last_name', 'lfid', 'barangay'],
                'farmParcels' => ['fpid', 'barangay', 'city_municipality'],
            ],
            'with' => ['farmer:id,first_name,middle_name,last_name,lfid,barangay', 'farmParcels:id,farm_id,fpid,barangay'],
            'title' => 'farm_name',
            'fallback_title' => 'fid',
            'route' => 'admin.farms.show',
            'farmer_route' => 'farmer.farms.show',
            'route_key' => 'id',
        ],

        'crops' => [
            'label' => 'Commodities',
            'model' => Commodity::class,
            'permission' => 'crop_monitoring.view',
            'roles' => ['super admin', 'admin', 'technician'],
            'columns' => [
                'name',
                'description',
            ],
            'relations' => [
                'category' => ['name'],
                'varieties' => ['name'],
            ],
            'with' => ['category:id,name', 'varieties:id,commodity_id,name'],
            'title' => 'name',
            'route' => 'admin.commodities',
            'super_admin_route' => 'super-admin.commodities',
            'route_is_index' => true,
            'route_key' => 'id',
        ],

        'technicians' => [
            'label' => 'Users & Technicians',
            'model' => User::class,
            'permission' => 'users.view',
            'roles' => ['super admin'],
            'columns' => [
                'first_name',
                'middle_name',
                'last_name',
                'email',
                'contact_number',
                'barangay',
                'lfid',
            ],
            'full_name_columns' => ['first_name', 'middle_name', 'last_name'],
            'with' => ['role:id,name'],
            'title' => 'full_name',
            'route' => 'super-admin.users.show',
            'route_key' => 'id',
        ],

        'distributions' => [
            'label' => 'Distribution Records',
            'model' => DistributionRecord::class,
            'permission' => 'distribution.view',
            'roles' => ['super admin', 'admin', 'technician'],
            'columns' => [
                'distribution_name',
                'source_type',
                'note',
            ],
            'title' => 'distribution_name',
            'subtitle_fields' => ['source_type', 'release_date'],
            'route' => 'admin.distribution-records.items',
            'route_key' => 'id',
        ],

        'crop_damage' => [
            'label' => 'Crop Damage',
            'model' => CropDamageRecord::class,
            'permission' => 'crop_damage.view',
            'roles' => ['super admin', 'admin', 'technician'],
            'columns' => [
                'name',
                'notes',
            ],
            'title' => 'name',
            'subtitle_fields' => ['recorded_date'],
            'route' => 'admin.crop-damage-records.show',
            'route_key' => 'crop_damage_record_id',
        ],

        'monitoring' => [
            'label' => 'Monitoring Folders',
            'model' => CropMonitoringFolder::class,
            'permission' => 'crop_monitoring.view',
            'roles' => ['super admin', 'admin', 'technician'],
            'columns' => [
                'folder_name',
                'description',
            ],
            'relations' => [
                'commodity' => ['name'],
                'category' => ['category_name'],
            ],
            'with' => ['commodity:id,name', 'category'],
            'title' => 'folder_name',
            'route' => 'admin.monitoring-folders.show',
            'route_key' => 'crop_monitoring_folder_id',
        ],

        'tasks' => [
            'label' => 'Tasks & Schedules',
            'model' => Task::class,
            'permission' => 'tasks.view',
            'roles' => ['super admin', 'admin', 'technician'],
            'columns' => [
                'title',
                'description',
                'task_type',
                'target_barangay',
                'status',
                'priority',
            ],
            'title' => 'title',
            'subtitle_fields' => ['target_barangay', 'status', 'priority'],
            'route' => 'admin.tasks.show',
            'route_key' => 'id',
            'barangay_column' => 'target_barangay',
        ],

        'reports' => [
            'label' => 'Technician Reports',
            'model' => TechnicianReport::class,
            'permission' => 'reports.view',
            'roles' => ['super admin', 'admin', 'technician'],
            'columns' => [
                'report_type',
                'status',
                'rejection_remarks',
            ],
            'relations' => [
                'technician' => ['first_name', 'last_name', 'email'],
            ],
            'with' => ['technician:id,first_name,middle_name,last_name'],
            'title' => 'report_type',
            'route' => 'admin.technician-reports.show',
            'route_key' => 'id',
        ],

        'programs' => [
            'label' => 'Programs',
            'model' => Program::class,
            'permission' => 'allocations.view',
            'roles' => ['super admin', 'admin'],
            'columns' => [
                'program_name',
                'program_description',
            ],
            'title' => 'program_name',
            'subtitle_fields' => ['start_date', 'end_date'],
            'route' => 'admin.programs',
            'super_admin_route' => 'super-admin.programs',
            'route_is_index' => true,
            'route_key' => 'id',
        ],

        'locations' => [
            'label' => 'Locations',
            'model' => Barangay::class,
            'permission' => 'farmers.view',
            'roles' => ['super admin', 'admin', 'technician'],
            'columns' => [
                'name',
                'description',
            ],
            'title' => 'name',
            'route' => 'admin.farmers',
            'route_is_barangay_filter' => true,
            'route_key' => 'id',
        ],
    ],
];
