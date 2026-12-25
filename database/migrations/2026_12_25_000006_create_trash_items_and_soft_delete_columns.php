<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('trash_items')) {
            Schema::create('trash_items', function (Blueprint $table) {
                $table->id();
                $table->uuid('deletion_batch_id')->index();
                $table->morphs('trashable');
                $table->foreignId('deleted_by')
                    ->nullable()
                    ->constrained('users')
                    ->nullOnDelete();
                $table->string('original_name');
                $table->string('original_path')->nullable();
                $table->string('item_type', 32)->default('file'); // file | folder
                $table->string('mime_type', 150)->nullable();
                $table->unsignedBigInteger('file_size')->nullable();
                $table->timestamp('deleted_at')->nullable();
                $table->timestamp('purge_at')->nullable()->index();
                $table->timestamp('restored_at')->nullable();
                $table->timestamp('permanently_deleted_at')->nullable();
                $table->timestamps();
            });
        }

        $tables = [
            'farmer_documents',
            'crop_monitoring_folders',
            'crop_damage_records',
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
            'farmer_documents',
            'crop_monitoring_folders',
            'crop_damage_records',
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

        Schema::dropIfExists('trash_items');
    }
};
