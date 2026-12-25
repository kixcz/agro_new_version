<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

use Illuminate\Database\Eloquent\SoftDeletes;

class CropMonitoringItem extends Model
{
    use SoftDeletes;
    protected $primaryKey = 'crop_monitoring_item_id';

    protected $fillable = [
        'folder_id',
        'farmer_id',
        'farm_id',
        'crop_stage',
        'status',
        'item_name',
        'description',
        'latitude',
        'longitude',
        'temperature',
        'weather_condition',
        'humidity',
        'wind_speed',
        'weather_notes',
        'media_path',
        'updated_by',
        'observation_date',
    ];

    protected $casts = [
        'observation_date' => 'datetime',
        'latitude' => 'decimal:7',
        'longitude' => 'decimal:7',
        'temperature' => 'decimal:2',
        'humidity' => 'integer',
        'wind_speed' => 'decimal:2',
    ];

    public function folder(): BelongsTo
    {
        return $this->belongsTo(CropMonitoringFolder::class, 'folder_id', 'crop_monitoring_folder_id');
    }

    public function farmer(): BelongsTo
    {
        return $this->belongsTo(Farmer::class, 'farmer_id');
    }

    public function farm(): BelongsTo
    {
        return $this->belongsTo(Farm::class, 'farm_id');
    }

    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }
}
