<?php

namespace App\Console\Commands;

use App\Services\TrashService;
use Illuminate\Console\Command;

class PurgeExpiredTrash extends Command
{
    protected $signature = 'trash:purge-expired';

    protected $description = 'Permanently delete items in Trash whose 30-day retention period has expired';

    public function handle(TrashService $trashService): int
    {
        $count = $trashService->purgeExpired();
        $this->info("Purged {$count} expired trash item(s).");

        return self::SUCCESS;
    }
}
