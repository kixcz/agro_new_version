<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('farm_parcels', function (Blueprint $table) {
            if (!Schema::hasColumn('farm_parcels', 'parcel_category')) {
                $table->string('parcel_category', 32)->default('crop')->after('farm_type');
            }
            if (!Schema::hasColumn('farm_parcels', 'animal_type')) {
                $table->string('animal_type', 150)->nullable()->after('parcel_category');
            }
            if (!Schema::hasColumn('farm_parcels', 'animal_variety')) {
                $table->string('animal_variety', 150)->nullable()->after('animal_type');
            }
            if (!Schema::hasColumn('farm_parcels', 'livestock_heads')) {
                $table->unsignedInteger('livestock_heads')->nullable()->after('animal_variety');
            }
            if (!Schema::hasColumn('farm_parcels', 'ownership_document_path')) {
                $table->string('ownership_document_path')->nullable()->after('ownership_document_type');
            }
        });
    }

    public function down(): void
    {
        Schema::table('farm_parcels', function (Blueprint $table) {
            foreach (['ownership_document_path', 'livestock_heads', 'animal_variety', 'animal_type', 'parcel_category'] as $col) {
                if (Schema::hasColumn('farm_parcels', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
