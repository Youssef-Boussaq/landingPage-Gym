<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use App\Models\AmeexShipment;


class Order extends Model
{
    use HasFactory;

    protected $fillable = [
    'user_id',
    'guest_token',
    'order_number',
    'status',
    'payment_status',
    'total_amount',
    'shipping_fee',
    'payment_method',
    'checkout_key',
    'transaction_id',
    'stripe_session_id',
    'stripe_payment_intent_id',

    'customer_name',
    'customer_email',
    'customer_phone',

    'shipping_address',
    'city',
    'postal_code',
    
    'shipped_at',
    'delivered_at',
    'returned_at',
    'cancelled_at',
];

    protected $hidden = ['checkout_key', 'guest_token', 'stripe_session_id', 'stripe_payment_intent_id'];

    protected function casts(): array
{
    return [
        'status' => \App\Enums\OrderStatus::class,
        'payment_status' => \App\Enums\PaymentStatus::class,
        'total_amount' => 'decimal:2',
        'shipped_at' => 'datetime',
        'delivered_at' => 'datetime',
        'returned_at' => 'datetime',
        'cancelled_at' => 'datetime',
    ];
}

    // Client ayant passé la commande
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Attach unclaimed guest orders matching the browser guest token to the given user.
     */
    public static function claimGuestOrders(User $user, ?string $guestToken): int
    {
        if (!is_string($guestToken) || $guestToken === '') {
            return 0;
        }

        return static::query()
            ->whereNull('user_id')
            ->where('guest_token', $guestToken)
            ->update(['user_id' => $user->id]);
    }

    // Lignes de commande
    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function allowsDigitalDownloads(): bool
    {
        return $this->payment_method === 'stripe' && $this->payment_status === PaymentStatus::PAID;
    }

    public function fulfillmentType(): string
    {
        $this->loadMissing('items.product');
        $digital = $this->items->filter(fn (OrderItem $item) => $item->isDigital())->count();

        return match (true) {
            $digital === 0 => 'physical',
            $digital === $this->items->count() => 'digital',
            default => 'mixed',
        };
    }

    public function orderItems(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    // Métadonnées d'attribution marketing
    public function attribution(): HasOne
    {
        return $this->hasOne(OrderAttribution::class);
    }

    protected static function booted()
    {
        static::updated(function ($order) {
            if ($order->wasChanged('status')) {
                switch ($order->status) {
                    case \App\Enums\OrderStatus::CONFIRMED:
                        event(new \App\Events\OrderConfirmed($order));
                        break;
                    case \App\Enums\OrderStatus::SHIPPED:
                        event(new \App\Events\OrderShipped($order));
                        break;
                    case \App\Enums\OrderStatus::DELIVERED:
                        event(new \App\Events\OrderDelivered($order));
                        break;
                    case \App\Enums\OrderStatus::CANCELLED:
                        event(new \App\Events\OrderCancelled($order));
                        break;
                }
            }
        });
    }

   public function ameexShipment(): HasOne
{
    return $this->hasOne(
        AmeexShipment::class,
        'order_id',
        'id'
    );
}

    public function productReviews(): HasMany
    {
        return $this->hasMany(ProductReview::class);
    }
}
