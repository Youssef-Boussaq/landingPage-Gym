<?php

namespace App\Jobs;

use App\Services\Stripe\StripeWebhookService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\Middleware\WithoutOverlapping;

class ProcessStripeWebhook implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public int $webhookEventId
    ) {}

    public int $tries = 8;

    public array $backoff = [10, 30, 90, 180];

    public function middleware(): array
    {
        return [(new WithoutOverlapping('stripe-webhook-'.$this->webhookEventId))->releaseAfter(10)->expireAfter(120)];
    }

    public function handle(
        StripeWebhookService $service
    ): void {
        $service->process($this->webhookEventId);
    }
}
