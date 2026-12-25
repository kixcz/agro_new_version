<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\TrashItem;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class TrashService
{
    public const RETENTION_DAYS = 30;

    /**
     * Move a file or folder model into the 30-day Recycle Bin (soft delete + trash_items queue).
     */
    public function moveToTrash(
        Model $model,
        ?int $userId = null,
        ?string $batchId = null,
        array $meta = []
    ): string {
        return DB::transaction(function () use ($model, $userId, $batchId, $meta) {
            $batchId ??= (string) Str::uuid();
            $deletedAt = now();
            $purgeAt = $deletedAt->copy()->addDays(self::RETENTION_DAYS);

            $model->forceFill([
                'deleted_at' => $deletedAt,
                'deleted_by' => $userId,
                'deletion_batch_id' => $batchId,
            ])->save();

            $originalName = $meta['original_name']
                ?? $model->document_name
                ?? $model->folder_name
                ?? $model->name
                ?? ('Item #' . $model->getKey());

            $originalPath = $meta['original_path']
                ?? $model->original_filename
                ?? null;

            TrashItem::create([
                'deletion_batch_id' => $batchId,
                'trashable_type' => $model->getMorphClass(),
                'trashable_id' => $model->getKey(),
                'deleted_by' => $userId,
                'original_name' => $originalName,
                'original_path' => $originalPath,
                'item_type' => $meta['item_type'] ?? 'file',
                'mime_type' => $meta['mime_type'] ?? ($model->mime_type ?? null),
                'file_size' => $meta['file_size'] ?? ($model->file_size ?? null),
                'deleted_at' => $deletedAt,
                'purge_at' => $purgeAt,
            ]);

            AuditLog::create([
                'user_id' => $userId,
                'user_type' => 'admin',
                'event' => 'trashed',
                'module' => 'trash',
                'model_type' => $model->getMorphClass(),
                'model_id' => $model->getKey(),
                'new_values' => [
                    'deletion_batch_id' => $batchId,
                    'original_name' => $originalName,
                    'purge_at' => $purgeAt->toDateTimeString(),
                ],
                'description' => "Moved \"{$originalName}\" to Trash (30-day retention until {$purgeAt->format('M d, Y')})",
            ]);

            return $batchId;
        });
    }

    /**
     * Restore a trash item (and any sibling items in the same folder deletion batch).
     */
    public function restore(TrashItem $item, ?int $userId = null): int
    {
        return DB::transaction(function () use ($item, $userId) {
            abort_if(
                $item->restored_at || $item->permanently_deleted_at,
                422,
                'This item is no longer restorable.'
            );

            $items = $item->item_type === 'folder'
                ? TrashItem::active()->where('deletion_batch_id', $item->deletion_batch_id)->get()
                : collect([$item]);

            $restoredCount = 0;
            $now = now();

            foreach ($items as $entry) {
                $model = $entry->trashable;
                if ($model) {
                    $model->forceFill([
                        'deleted_at' => null,
                        'deleted_by' => null,
                        'deletion_batch_id' => null,
                    ])->save();
                }

                $entry->update(['restored_at' => $now]);
                $restoredCount++;
            }

            AuditLog::create([
                'user_id' => $userId,
                'user_type' => 'admin',
                'event' => 'restored',
                'module' => 'trash',
                'model_type' => $item->trashable_type,
                'model_id' => $item->trashable_id,
                'new_values' => [
                    'deletion_batch_id' => $item->deletion_batch_id,
                    'original_name' => $item->original_name,
                    'restored_count' => $restoredCount,
                ],
                'description' => "Restored \"{$item->original_name}\" from Trash",
            ]);

            return $restoredCount;
        });
    }

    /**
     * Permanently delete a trash item (and its batch if folder): removes physical files and DB rows.
     */
    public function permanentlyDelete(TrashItem $item, ?int $userId = null, string $reason = 'manual'): int
    {
        abort_if(
            $item->restored_at || $item->permanently_deleted_at,
            422,
            'This item has already been processed.'
        );

        $items = $item->item_type === 'folder'
            ? TrashItem::active()->where('deletion_batch_id', $item->deletion_batch_id)->get()
            : collect([$item]);

        $pathsToDelete = [];
        $deletedCount = 0;

        DB::transaction(function () use ($items, &$pathsToDelete, &$deletedCount) {
            $now = now();
            foreach ($items as $entry) {
                $model = $entry->trashable;
                if ($model) {
                    if (!empty($model->file_path)) {
                        $pathsToDelete[] = $model->file_path;
                    }
                    if (!empty($model->photo_path)) {
                        $pathsToDelete[] = $model->photo_path;
                    }
                    if (!empty($model->media_path)) {
                        $pathsToDelete[] = $model->media_path;
                    }
                    if (is_array($model->photos ?? null)) {
                        foreach ($model->photos as $p) {
                            if (is_string($p) && $p !== '') {
                                $pathsToDelete[] = $p;
                            }
                        }
                    }
                    if (method_exists($model, 'forceDelete')) {
                        $model->forceDelete();
                    } else {
                        $model->delete();
                    }
                }
                $entry->update(['permanently_deleted_at' => $now]);
                $deletedCount++;
            }
        });

        // Remove physical files after DB commit succeeds
        foreach (array_unique($pathsToDelete) as $path) {
            foreach (['public', 'local'] as $disk) {
                if (Storage::disk($disk)->exists($path)) {
                    Storage::disk($disk)->delete($path);
                }
            }
        }

        AuditLog::create([
            'user_id' => $userId,
            'user_type' => $userId ? 'admin' : 'system',
            'event' => 'permanently_deleted',
            'module' => 'trash',
            'model_type' => $item->trashable_type,
            'model_id' => $item->trashable_id,
            'new_values' => [
                'deletion_batch_id' => $item->deletion_batch_id,
                'original_name' => $item->original_name,
                'reason' => $reason,
                'deleted_count' => $deletedCount,
            ],
            'description' => "Permanently deleted \"{$item->original_name}\" ({$reason})",
        ]);

        return $deletedCount;
    }

    /**
     * Purge all expired items whose 30-day retention window has elapsed.
     */
    public function purgeExpired(): int
    {
        $expired = TrashItem::expired()->get();
        $total = 0;

        foreach ($expired as $item) {
            $fresh = $item->fresh();
            if (!$fresh || $fresh->restored_at || $fresh->permanently_deleted_at) {
                continue;
            }
            $total += $this->permanentlyDelete($fresh, null, '30-day expiry');
        }

        return $total;
    }
}
