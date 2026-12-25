<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $tables = [
            'distribution_records',
            'crop_damage_record_items',
            'crop_monitoring_items',
            'farmers',
            'farms',
            'farm_parcels',
        ];

        foreach ($tables as $tbl) {
            if (!Schema::hasTable($tbl)) {
                continue;
            }
            Schema::table($tbl, function (Blueprint $table) use ($tbl) {
                if (!Schema::hasColumn($tbl, 'deleted_at')) {
                    $table->timestamp('deleted_at')->nullable()->index();
                }
                if (!Schema::hasColumn($tbl, 'deletion_batch_id')) {
                    $table->uuid('deletion_batch_id')->nullable()->index();
                }
                if (!Schema::hasColumn($tbl, 'deleted_by')) {
                    $table->foreignId('deleted_by')
                        ->nullable()
                        ->constrained('users')
                        ->nullOnDelete();
                }
            });
        }
    }

    public function down(): void
    {
        $tables = [
            'distribution_records',
            'crop_damage_record_items',
            'crop_monitoring_items',
            'farmers',
            'farms',
            'farm_parcels',
        ];

        foreach ($tables as $tbl) {
            if (!Schema::hasTable($tbl)) {
                continue;
            }
            Schema::table($tbl, function (Blueprint $table) use ($tbl) {
                if (Schema::hasColumn($tbl, 'deleted_by')) {
                    $table->dropConstrainedForeignId('deleted_by');
                }
                if (Schema::hasColumn($tbl, 'deletion_batch_id')) {
                    $table->dropColumn('deletion_batch_id');
                }
                if (Schema::hasColumn($tbl, 'deleted_at')) {
                    $table->dropColumn('deleted_at');
                }
            });
        }
    }
};
