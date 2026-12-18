<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class UserProfileUpdatedByAdmin extends Notification
{
    use Queueable;

    public function __construct(
        public string $updatedBy,
        public array $changedFields,
    ) {}

    public function via(object $notifiable): array
    {
        return ['database'];
    }

    public function toArray(object $notifiable): array
    {
        $fieldsText = implode(', ', array_map(
            fn ($f) => ucfirst(str_replace('_', ' ', $f)),
            $this->changedFields
        ));

        return [
            'title' => 'Profile Updated by Administrator',
            'message' => "{$this->updatedBy} updated your profile details ({$fieldsText}).",
            'updated_by' => $this->updatedBy,
            'changed_fields' => $this->changedFields,
            'updated_at' => now()->toIso8601String(),
        ];
    }
}
