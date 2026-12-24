<?php

namespace App\Http\Controllers\Admin;

use App\Events\CropDamageRecordCreated;
use App\Http\Controllers\Controller;
use App\Models\CropDamageRecord;
use App\Models\CropDamageRecordItem;
use App\Models\DamageType;
use App\Models\Farm;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class CropDamageRecordController extends Controller
{
    /**
     * Display crop damage records (folders) page.
     */
    public function index(): Response
    {
        $cropDamageRecords = CropDamageRecord::withCount('items')
            ->orderBy('recorded_date', 'desc')
            ->get();

        return Inertia::render('admin/crop-damage-records', [
            'cropDamageRecords' => $cropDamageRecords,
        ]);
    }

    /**
     * Show items inside a specific crop damage record (folder).
     */
    public function show(CropDamageRecord $cropDamageRecord): Response
    {
        $cropDamageRecord->load([
            'items.farm.farmer',
            'items.damageType.damageCategory',
            'items.loggedByUser:id,first_name,last_name,email',
        ]);

        $farms = Farm::with('farmer:id,lfid')
            ->select('id', 'fid', 'farm_name', 'farmer_id')
            ->orderBy('fid')
            ->get();

        $damageTypes = DamageType::with('damageCategory:damage_category_id,damage_category_name')
            ->select('damage_type_id', 'damage_type_name', 'damage_category_id')
            ->orderBy('damage_type_name')
            ->get();

        return Inertia::render('admin/crop-damage-record-detail', [
            'cropDamageRecord' => $cropDamageRecord,
            'cropDamageRecordItems' => $cropDamageRecord->items,
            'farms' => $farms,
            'damageTypes' => $damageTypes,
        ]);
    }

    /**
     * Store a new crop damage record (folder).
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'recorded_date' => 'required|date',
            'notes' => 'nullable|string|max:1000',
        ]);

        $cropDamageRecord = CropDamageRecord::create($validated);

        // Broadcast real-time event
        event(new CropDamageRecordCreated($cropDamageRecord));

        return redirect()->back()->with('success', 'Crop damage record folder created successfully.');
    }

    /**
     * Update crop damage record (folder).
     */
    public function update(Request $request, CropDamageRecord $cropDamageRecord)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'recorded_date' => 'required|date',
            'notes' => 'nullable|string|max:1000',
        ]);

        $cropDamageRecord->update($validated);

        return redirect()->back()->with('success', 'Crop damage record folder updated successfully.');
    }

    /**
     * Delete crop damage record (folder) and all its items.
     */
    public function destroy(CropDamageRecord $cropDamageRecord)
    {
        // Delete all item photos first
        foreach ($cropDamageRecord->items as $item) {
            if ($item->photo_path) {
                Storage::disk('public')->delete($item->photo_path);
            }
        }

        $cropDamageRecord->delete(); // This will cascade delete items

        return redirect()->back()->with('success', 'Crop damage record folder and all items deleted successfully.');
    }
}
