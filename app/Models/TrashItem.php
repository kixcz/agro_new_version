<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class TrashItem extends Model
{
    protected $fillable = [
        'deletion_batch_id',
        'trashable_type',
        'trashable_id',
        'deleted_by',
        'original_name',
        'original_path',
        'item_type',
        'mime_type',
        'file_size',
        'deleted_at',
        'purge_at',
        'restored_at',
        'permanently_deleted_at',
    ];

    protected $casts = [
        'deleted_at' => 'datetime',
        'purge_at' => 'datetime',
        'restored_at' => 'datetime',
        'permanently_deleted_at' => 'datetime',
        'file_size' => 'integer',
    ];

    public function trashable(): MorphTo
    {
        return $this->morphTo()->withTrashed();
    }

    public function deletedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'deleted_by');
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->whereNull('restored_at')->whereNull('permanently_deleted_at');
    }

    public function scopeExpired(Builder $query): Builder
    {
        return $query->active()->where('purge_at', '<=', now());
    }

    public function daysRemaining(): int
    {
        if (!$this->purge_at) {
            return 0;
        }
        $diff = now()->diffInDays($this->purge_at, false);

        return max(0, (int) ceil($diff));
    }
}
