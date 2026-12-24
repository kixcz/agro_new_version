<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('crop_monitoring_items', function (Blueprint $table) {
            if (!Schema::hasColumn('crop_monitoring_items', 'farmer_id')) {
                $table->foreignId('farmer_id')->nullable()->after('folder_id')->constrained('farmers')->nullOnDelete();
            }
            if (!Schema::hasColumn('crop_monitoring_items', 'farm_id')) {
                $table->foreignId('farm_id')->nullable()->after('farmer_id')->constrained('farms')->nullOnDelete();
            }
            if (!Schema::hasColumn('crop_monitoring_items', 'crop_stage')) {
                $table->string('crop_stage', 100)->nullable()->after('item_name');
            }
            if (!Schema::hasColumn('crop_monitoring_items', 'status')) {
                $table->string('status', 50)->default('verified')->after('crop_stage');
            }
        });

        Schema::table('distribution_record_items', function (Blueprint $table) {
            if (!Schema::hasColumn('distribution_record_items', 'photo_proof')) {
                $table->string('photo_proof')->nullable()->after('status');
            }
            if (!Schema::hasColumn('distribution_record_items', 'notes')) {
                $table->text('notes')->nullable()->after('photo_proof');
            }
        });
    }

    public function down(): void
    {
        Schema::table('crop_monitoring_items', function (Blueprint $table) {
            if (Schema::hasColumn('crop_monitoring_items', 'farm_id')) {
                $table->dropForeign(['farm_id']);
                $table->dropColumn('farm_id');
            }
            if (Schema::hasColumn('crop_monitoring_items', 'farmer_id')) {
                $table->dropForeign(['farmer_id']);
                $table->dropColumn('farmer_id');
            }
            foreach (['crop_stage', 'status'] as $col) {
                if (Schema::hasColumn('crop_monitoring_items', $col)) {
                    $table->dropColumn($col);
                }
            }
        });

        Schema::table('distribution_record_items', function (Blueprint $table) {
            foreach (['photo_proof', 'notes'] as $col) {
                if (Schema::hasColumn('distribution_record_items', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
