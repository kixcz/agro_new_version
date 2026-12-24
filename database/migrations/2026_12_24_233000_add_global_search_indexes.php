<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('farmers', function (Blueprint $table) {
            $table->index('first_name', 'idx_farmers_first_name');
            $table->index('last_name', 'idx_farmers_last_name');
            $table->index('contact_number', 'idx_farmers_contact_number');
            $table->index('barangay', 'idx_farmers_barangay');
        });

        Schema::table('farms', function (Blueprint $table) {
            $table->index('farm_name', 'idx_farms_farm_name');
        });

        Schema::table('farm_parcels', function (Blueprint $table) {
            $table->index('barangay', 'idx_farm_parcels_barangay');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->index('first_name', 'idx_users_first_name');
            $table->index('last_name', 'idx_users_last_name');
        });

        Schema::table('tasks', function (Blueprint $table) {
            $table->index('title', 'idx_tasks_title');
            $table->index('target_barangay', 'idx_tasks_target_barangay');
        });

        Schema::table('distribution_records', function (Blueprint $table) {
            $table->index('distribution_name', 'idx_distribution_records_name');
        });

        Schema::table('crop_damage_records', function (Blueprint $table) {
            $table->index('name', 'idx_crop_damage_records_name');
        });

        Schema::table('crop_monitoring_folders', function (Blueprint $table) {
            $table->index('folder_name', 'idx_crop_monitoring_folders_name');
        });
    }

    public function down(): void
    {
        Schema::table('farmers', function (Blueprint $table) {
            $table->dropIndex('idx_farmers_first_name');
            $table->dropIndex('idx_farmers_last_name');
            $table->dropIndex('idx_farmers_contact_number');
            $table->dropIndex('idx_farmers_barangay');
        });

        Schema::table('farms', function (Blueprint $table) {
            $table->dropIndex('idx_farms_farm_name');
        });

        Schema::table('farm_parcels', function (Blueprint $table) {
            $table->dropIndex('idx_farm_parcels_barangay');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex('idx_users_first_name');
            $table->dropIndex('idx_users_last_name');
        });

        Schema::table('tasks', function (Blueprint $table) {
            $table->dropIndex('idx_tasks_title');
            $table->dropIndex('idx_tasks_target_barangay');
        });

        Schema::table('distribution_records', function (Blueprint $table) {
            $table->dropIndex('idx_distribution_records_name');
        });

        Schema::table('crop_damage_records', function (Blueprint $table) {
            $table->dropIndex('idx_crop_damage_records_name');
        });

        Schema::table('crop_monitoring_folders', function (Blueprint $table) {
            $table->dropIndex('idx_crop_monitoring_folders_name');
        });
    }
};
