<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('farmer_documents', function (Blueprint $table) {
            $table->string('id_number')->nullable()->change();
            $table->string('document_name')->nullable()->after('id_type');
            $table->string('original_filename')->nullable()->after('file_path');
            $table->string('mime_type', 120)->nullable()->after('original_filename');
            $table->unsignedBigInteger('file_size')->nullable()->after('mime_type');
            $table->text('notes')->nullable()->after('file_size');
            $table->foreignId('uploaded_by')->nullable()->after('notes')->constrained('users')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('farmer_documents', function (Blueprint $table) {
            $table->dropForeign(['uploaded_by']);
            $table->dropColumn([
                'document_name',
                'original_filename',
                'mime_type',
                'file_size',
                'notes',
                'uploaded_by',
            ]);
            $table->string('id_number')->nullable(false)->change();
        });
    }
};
