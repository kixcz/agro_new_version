<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

use Illuminate\Database\Eloquent\SoftDeletes;

class CropDamageRecordItem extends Model
{
    use SoftDeletes;
    protected $primaryKey = 'crop_damage_record_item_id';

    protected $fillable = [
        'crop_damage_record_id',
        'logged_by',
        'farmer_id',
        'farm_id',
        'photo_path',
        'photos',
        'commodity_name',
        'variety_name',
        'damage_type_id',
        'damage_severity',
        'status',
        'latitude',
        'longitude',
        'temperature',
        'humidity',
        'weather_condition',
        'wind_speed',
        'notes',
    ];

    protected $casts = [
        'photos' => 'array',
        'latitude' => 'decimal:8',
        'longitude' => 'decimal:8',
        'temperature' => 'decimal:2',
        'humidity' => 'decimal:2',
        'wind_speed' => 'decimal:2',
    ];

    public function cropDamageRecord(): BelongsTo
    {
        return $this->belongsTo(CropDamageRecord::class, 'crop_damage_record_id', 'crop_damage_record_id');
    }

    public function farm(): BelongsTo
    {
        return $this->belongsTo(Farm::class);
    }

    public function damageType(): BelongsTo
    {
        return $this->belongsTo(DamageType::class, 'damage_type_id', 'damage_type_id');
    }

    public function farmer(): BelongsTo
    {
        return $this->belongsTo(Farmer::class);
    }

    public function loggedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'logged_by');
    }

    /**
     * Return all unique photo paths (merging legacy photo_path and photos array).
     *
     * @return array<int, string>
     */
    public function allPhotoPaths(): array
    {
        $list = [];
        if (is_array($this->photos)) {
            foreach ($this->photos as $p) {
                if (is_string($p) && trim($p) !== '') {
                    $list[] = $p;
                }
            }
        }
        if (is_string($this->photo_path) && trim($this->photo_path) !== '' && !in_array($this->photo_path, $list, true)) {
            array_unshift($list, $this->photo_path);
        }

        return array_values(array_unique($list));
    }
}
