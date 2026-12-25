<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('crop_damage_record_items', 'photos')) {
            Schema::table('crop_damage_record_items', function (Blueprint $table) {
                $table->json('photos')->nullable()->after('photo_path');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('crop_damage_record_items', 'photos')) {
            Schema::table('crop_damage_record_items', function (Blueprint $table) {
                $table->dropColumn('photos');
            });
        }
    }
};
