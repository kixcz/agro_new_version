<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('farms', function (Blueprint $table) {
            $table->string('photo_path')->nullable()->after('qr_code');
            $table->string('location')->nullable()->after('photo_path');
            $table->decimal('latitude', 10, 7)->nullable()->after('location');
            $table->decimal('longitude', 10, 7)->nullable()->after('latitude');
        });

        Schema::table('farm_parcels', function (Blueprint $table) {
            $table->string('photo_path')->nullable()->after('qr_code');
            $table->string('location')->nullable()->after('photo_path');
            $table->decimal('latitude', 10, 7)->nullable()->after('location');
            $table->decimal('longitude', 10, 7)->nullable()->after('latitude');
        });
    }

    public function down(): void
    {
        Schema::table('farms', function (Blueprint $table) {
            $table->dropColumn(['photo_path', 'location', 'latitude', 'longitude']);
        });

        Schema::table('farm_parcels', function (Blueprint $table) {
            $table->dropColumn(['photo_path', 'location', 'latitude', 'longitude']);
        });
    }
};
