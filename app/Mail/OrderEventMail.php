<?php

namespace App\Mail;

use App\Models\Order;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Storage;

class OrderEventMail extends Mailable
{
    use Queueable, SerializesModels;

    private const MAX_ATTACHMENT_BYTES = 15728640; // 15 MB

    public function __construct(
        public Order $order,
        public string $emailView,
        public string $emailSubject,
        public bool $customerMessage = false,
    ) {
    }

    public function build()
    {
        $this->order->loadMissing('items.product', 'items.digitalDeliverable');

        $mail = $this
            ->subject($this->emailSubject)
            ->view($this->emailView);

        if (
            $this->emailView === 'emails.orders.payment-successful'
            && $this->customerMessage
            && $this->order->allowsDigitalDownloads()
        ) {
            $disk = Storage::disk('digital');
            $attachedIds = [];

            foreach ($this->order->items as $item) {
                $file = $item->digitalDeliverable;
                if (!$item->isDigital() || !$file || in_array($file->id, $attachedIds, true)) {
                    continue;
                }

                if ($disk->exists($file->path) && $disk->size($file->path) <= self::MAX_ATTACHMENT_BYTES) {
                    $attachedIds[] = $file->id;
                    $mail->attachFromStorageDisk(
                        'digital',
                        $file->path,
                        $file->original_name,
                        ['mime' => $file->mime_type ?: 'application/pdf']
                    );
                }
            }
        }

        return $mail;
    }
}
