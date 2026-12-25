<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class FarmerDocument extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'farmer_id',
        'id_type',
        'document_name',
        'id_number',
        'file_path',
        'original_filename',
        'mime_type',
        'file_size',
        'notes',
        'uploaded_by',
        'deleted_by',
        'deletion_batch_id',
    ];

    public function farmer()
    {
        return $this->belongsTo(Farmer::class);
    }

    public function uploadedBy()
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    public function trashItems(): MorphMany
    {
        return $this->morphMany(TrashItem::class, 'trashable');
    }
}
