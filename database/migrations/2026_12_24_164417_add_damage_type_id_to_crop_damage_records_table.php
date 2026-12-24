<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('crop_damage_records', function (Blueprint $table) {
            $table->unsignedBigInteger('damage_type_id')->nullable()->after('name');
            $table->foreign('damage_type_id')
                ->references('damage_type_id')
                ->on('damage_types')
                ->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('crop_damage_records', function (Blueprint $table) {
            $table->dropForeign(['damage_type_id']);
            $table->dropColumn('damage_type_id');
        });
    }
};
