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
        Schema::table('crop_damage_record_items', function (Blueprint $table) {
            $table->foreignId('logged_by')
                ->nullable()
                ->after('crop_damage_record_id')
                ->constrained('users')
                ->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('crop_damage_record_items', function (Blueprint $table) {
            $table->dropForeign(['logged_by']);
            $table->dropColumn('logged_by');
        });
    }
};
