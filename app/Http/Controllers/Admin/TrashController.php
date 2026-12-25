<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\TrashItem;
use App\Services\TrashService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TrashController extends Controller
{
    public function __construct(protected TrashService $trashService)
    {
    }

    /**
     * Display the 30-Day Recycle Bin (Trash) page.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $role = strtolower((string) ($user?->role?->name ?? 'admin'));
        $isAdmin = in_array($role, ['admin', 'super admin', 'super_admin'], true);

        $query = TrashItem::with('deletedBy:id,first_name,last_name,email')
            ->active()
            ->orderByDesc('deleted_at');

        if (!$isAdmin && $user) {
            $query->where('deleted_by', $user->id);
        }

        $items = $query->get()->map(function (TrashItem $item) use ($user) {
            $deleter = $item->deletedBy;
            $deleterName = $deleter
                ? ($deleter->id === $user?->id
                    ? 'You'
                    : (trim(($deleter->first_name ?? '') . ' ' . ($deleter->last_name ?? '')) ?: $deleter->email))
                : 'System';

            return [
                'id' => $item->id,
                'deletion_batch_id' => $item->deletion_batch_id,
                'original_name' => $item->original_name,
                'original_path' => $item->original_path,
                'item_type' => $item->item_type,
                'mime_type' => $item->mime_type,
                'file_size' => $item->file_size,
                'deleted_by_name' => $deleterName,
                'deleted_at' => $item->deleted_at?->toIso8601String(),
                'deleted_at_formatted' => $item->deleted_at?->format('F d, Y h:i A'),
                'purge_at' => $item->purge_at?->toIso8601String(),
                'purge_at_formatted' => $item->purge_at?->format('F d, Y'),
                'days_remaining' => $item->daysRemaining(),
            ];
        })->values();

        return Inertia::render('admin/trash', [
            'trashItems' => $items,
            'retentionDays' => TrashService::RETENTION_DAYS,
            'canEmptyTrash' => $isAdmin,
        ]);
    }

    /**
     * Restore a single item (or folder batch) from Trash.
     */
    public function restore(Request $request, TrashItem $trashItem): RedirectResponse
    {
        $this->authorizeItem($request, $trashItem);
        $this->trashService->restore($trashItem, $request->user()?->id);

        return back()->with('success', "\"{$trashItem->original_name}\" has been restored.");
    }

    /**
     * Permanently delete a single item (or folder batch) from Trash.
     */
    public function destroy(Request $request, TrashItem $trashItem): RedirectResponse
    {
        $this->authorizeItem($request, $trashItem);
        $this->trashService->permanentlyDelete($trashItem, $request->user()?->id, 'manual');

        return back()->with('success', "\"{$trashItem->original_name}\" was permanently deleted.");
    }

    /**
     * Bulk restore selected Trash items.
     */
    public function bulkRestore(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:trash_items,id',
        ]);

        $items = TrashItem::active()->whereIn('id', $validated['ids'])->get();
        $count = 0;
        foreach ($items as $item) {
            $this->authorizeItem($request, $item);
            $count += $this->trashService->restore($item, $request->user()?->id);
        }

        return back()->with('success', "Restored {$count} item(s) from Trash.");
    }

    /**
     * Bulk permanently delete selected Trash items.
     */
    public function bulkDestroy(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:trash_items,id',
        ]);

        $items = TrashItem::active()->whereIn('id', $validated['ids'])->get();
        $count = 0;
        foreach ($items as $item) {
            $this->authorizeItem($request, $item);
            $count += $this->trashService->permanentlyDelete($item, $request->user()?->id, 'bulk manual');
        }

        return back()->with('success', "Permanently deleted {$count} item(s).");
    }

    /**
     * Empty all active items in Trash within the user's authorized scope.
     */
    public function empty(Request $request): RedirectResponse
    {
        $user = $request->user();
        $role = strtolower((string) ($user?->role?->name ?? 'admin'));
        $isAdmin = in_array($role, ['admin', 'super admin', 'super_admin'], true);

        $query = TrashItem::active();
        if (!$isAdmin && $user) {
            $query->where('deleted_by', $user->id);
        }

        $items = $query->get();
        $count = 0;
        foreach ($items as $item) {
            $fresh = $item->fresh();
            if (!$fresh || $fresh->restored_at || $fresh->permanently_deleted_at) {
                continue;
            }
            $count += $this->trashService->permanentlyDelete($fresh, $user?->id, 'empty trash');
        }

        return back()->with('success', "Trash emptied ({$count} item(s) permanently deleted).");
    }

    protected function authorizeItem(Request $request, TrashItem $item): void
    {
        $user = $request->user();
        $role = strtolower((string) ($user?->role?->name ?? ''));
        $isAdmin = in_array($role, ['admin', 'super admin', 'super_admin'], true);

        if (!$isAdmin && $user && (int) $item->deleted_by !== (int) $user->id) {
            abort(403, 'You are not authorized to manage this Trash item.');
        }
    }
}
