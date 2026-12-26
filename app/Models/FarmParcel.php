<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

use Illuminate\Database\Eloquent\SoftDeletes;

class FarmParcel extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'farm_id',
        'parcel_number',
        'barangay',
        'city_municipality',
        'total_farm_area',
        'within_ancestral_domain',
        'ownership_document_type',
        'ownership_document_number',
        'ownership_document_path',
        'agrarian_reform_beneficiary',
        'ownership_type',
        'landowner_name',
        'landowner_contact',
        'parcel_size',
        'commodity_id',
        'variety_id',
        'parcel_category',
        'animal_type',
        'animal_variety',
        'livestock_heads',
        'livestock_count',
        'farm_type',
        'is_organic_practitioner',
        'remarks',
        'fpid',
        'qr_code',
        'photo_path',
        'photos',
        'location',
        'latitude',
        'longitude',
    ];

    protected $casts = [
        'within_ancestral_domain' => 'boolean',
        'agrarian_reform_beneficiary' => 'boolean',
        'is_organic_practitioner' => 'boolean',
        'total_farm_area' => 'decimal:2',
        'parcel_size' => 'decimal:2',
        'photos' => 'array',
        'latitude' => 'float',
        'longitude' => 'float',
    ];

    public function farm()
    {
        return $this->belongsTo(Farm::class);
    }

    /**
     * Generate FPID (Farm Parcel ID) for this parcel
     * Format: [LFID]-FO[farm_number]-PO[parcel_number]
     * Example: DCAG-26-ZN1-0001-FO1-PO1
     */
    public function generateFpid()
    {
        if ($this->fpid) {
            return $this->fpid; // Already has FPID
        }

        $farm = $this->farm;
        if (!$farm) {
            return null; // Can't generate without farm
        }

        // Ensure farm has FID
        if (!$farm->fid) {
            $farm->generateFid();
        }

        // Count how many parcels this farm already has (including this one)
        $parcelNumber = $farm->farmParcels()->where('id', '<=', $this->id)->count();
        
        // Extract farm number from FID (e.g., "DCAG-26-ZN1-0001-FO1" -> "1")
        preg_match('/-FO(\d+)$/', $farm->fid, $matches);
        $farmNumber = $matches[1] ?? '1';
        
        $this->fpid = $farm->fid . '-PO' . $parcelNumber;
        $this->save();
        
        return $this->fpid;
    }

    public function commodity()
    {
        return $this->belongsTo(\App\Models\Commodity::class, 'commodity_id');
    }

    public function variety()
    {
        return $this->belongsTo(\App\Models\Variety::class, 'variety_id');
    }

    public function category()
    {
        return $this->belongsTo(\App\Models\Category::class, 'commodity_category_id');
    }

    /**
     * Boot the model and auto-generate FPID and QR code on creation
     */
    protected static function boot()
    {
        parent::boot();

        static::created(function ($parcel) {
            $parcel->generateFpid();
            
            // Generate QR code if FPID exists
            if ($parcel->fpid) {
                try {
                    $qrCodeGenerator = new \App\Services\FarmParcelQrCodeGenerator();
                    $qrCodePath = $qrCodeGenerator->generate($parcel);
                    $parcel->update(['qr_code' => $qrCodePath]);
                } catch (\Exception $e) {
                    \Log::warning('Failed to generate QR code for farm parcel: ' . $parcel->id . ' - ' . $e->getMessage());
                }
            }
        });
    }
}
