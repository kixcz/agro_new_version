<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

use Illuminate\Database\Eloquent\SoftDeletes;

class CropDamageRecord extends Model
{
    use SoftDeletes;
    protected $primaryKey = 'crop_damage_record_id';

    protected $fillable = [
        'name',
        'damage_type_id',
        'recorded_date',
        'notes',
    ];

    protected $casts = [
        'recorded_date' => 'date',
    ];

    public function items(): HasMany
    {
        return $this->hasMany(CropDamageRecordItem::class, 'crop_damage_record_id', 'crop_damage_record_id');
    }

    public function damageType(): BelongsTo
    {
        return $this->belongsTo(DamageType::class, 'damage_type_id', 'damage_type_id');
    }
}
