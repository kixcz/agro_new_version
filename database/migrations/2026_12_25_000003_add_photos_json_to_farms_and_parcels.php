<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('farms', function (Blueprint $table) {
            $table->json('photos')->nullable()->after('photo_path');
        });

        Schema::table('farm_parcels', function (Blueprint $table) {
            $table->json('photos')->nullable()->after('photo_path');
        });
    }

    public function down(): void
    {
        Schema::table('farms', function (Blueprint $table) {
            $table->dropColumn('photos');
        });

        Schema::table('farm_parcels', function (Blueprint $table) {
            $table->dropColumn('photos');
        });
    }
};
