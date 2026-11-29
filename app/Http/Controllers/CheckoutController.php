<?php

namespace App\Http\Controllers;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\ProductType;
use App\Http\Requests\CheckoutRequest;
use App\Models\AmeexCity;
use App\Models\Order;
use App\Support\DigitalDownloads;
use App\Services\Checkout\CheckoutService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use App\Models\Product;


class CheckoutController extends Controller
{
    use AuthorizesRequests;

    public function __construct(
        private CheckoutService $checkoutService
    ) {}


public function index(Request $request)
{
    $mode = $request->input('mode', 'cart');
    $ameexCities = AmeexCity::query()
        ->where('active', true)
        ->orderBy('name')
        ->get()
        ->map(fn ($city) => [
            'id' => $city->id,
            'name' => $city->name,
        ])
        ->values();

    /*
    |--------------------------------------------------------------------------
    | BUY NOW — lit depuis session('buy_now') uniquement
    |--------------------------------------------------------------------------
    */

    if ($mode === 'buy_now') {

        $buyNow = session('buy_now');

        if (!$buyNow) {
            return redirect()
                ->route('store.index')
                ->with('error', 'Aucun achat direct en cours.');
        }

        $product = Product::with('primaryImage')
            ->findOrFail($buyNow['product_id']);

        if (!$product->is_active) {
            session()->forget('buy_now');
            return redirect()
                ->route('store.index')
                ->with('error', "Ce produit n'est plus disponible.");
        }

        $quantity = (int) $buyNow['quantity'];

        if ($product->tracksStock()) {

            $availableStock = max(
                0,
                (int) $product->stock_quantity -
                (int) $product->reserved_quantity
            );

            if ($availableStock <= 0) {
                session()->forget('buy_now');
                return redirect()
                    ->route('store.products.show', $product->id)
                    ->with('error', "Ce produit n'est plus disponible.");
            }

            if ($quantity > $availableStock) {
                session()->forget('buy_now');
                return redirect()
                    ->route('store.products.show', $product->id)
                    ->with(
                        'error',
                        "Nous avons seulement {$availableStock} produit(s) disponible(s)."
                    );
            }
        }

        // Données UI uniquement — ne modifie PAS session('cart')
        return Inertia::render('Store/Checkout/Index', [
            'cart' => [[
                'key'        => $product->id,
                'product_id' => $product->id,
                'name'       => $product->title,
                'price'      => $product->sale_price ?? $product->price,
                'quantity'   => $quantity,
                'type'       => $product->type->value,
                'variant_id' => $buyNow['variant_id'] ?? null,
                'image'      => $product->primaryImage?->url,
            ]],

            'isAuthenticated' => auth()->check(),
            'user'            => auth()->user(),
            'ameexCities'     => $ameexCities,
            'checkoutMode'    => 'buy_now',
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | NORMAL CART
    |--------------------------------------------------------------------------
    */

    $cart = session('cart', []);

    if (empty($cart)) {
        return redirect()
            ->route('store.cart.index')
            ->with('error', 'Votre panier est vide.');
    }

    return Inertia::render('Store/Checkout/Index', [
        'cart' => collect($cart)
            ->map(fn ($item) => [
                'key'        => $item['id'],
                'product_id' => $item['id'],
                'name'       => $item['title'],
                'price'      => $item['price'],
                'quantity'   => (int) $item['quantity'],
                'type'       => $item['type'],
                'variant_id' => $item['variant_id'] ?? null,
                'image'      => $item['image'] ?? null,
            ])
            ->values(),

        'isAuthenticated' => auth()->check(),
        'user'            => auth()->user(),
        'ameexCities'     => $ameexCities,
        'checkoutMode'    => 'cart',
    ]);
}





    public function store(CheckoutRequest $request)
    {
        $validated = $request->validated();
        $checkoutMode = $validated['checkout_mode'];

        Log::info('[CHECKOUT] store() called', [
            'checkout_mode' => $checkoutMode,
            'cart_before'   => session('cart'),
            'buy_now_before'=> session('buy_now'),
        ]);

        try {
            $result = $this->checkoutService->process($request, $validated);
        } catch (\Stripe\Exception\ApiErrorException $exception) {
            report($exception);
            return back()->withErrors(['payment_method' => 'Le paiement est temporairement indisponible. Vous pouvez réessayer.']);
        }

        // ── Nettoyage de la bonne session selon le mode ──────────────────────
        // On mémorise le mode dans la session pour que success() puisse
        // savoir quelle session nettoyer (utile pour Stripe où success()
        // est appelé après redirect externe).
        session()->put('last_checkout_mode', $checkoutMode);

        // ── Snapshot du panier AVANT nettoyage (Stripe uniquement) ───────────
        // Si le client annule sur la page Stripe, on peut restaurer son panier.
        // Pour Cash, le paiement est immédiat et le snapshot est inutile.
        if ($result['type'] === 'stripe') {
            if ($checkoutMode === 'buy_now') {
                session()->put('stripe_cart_snapshot', [
                    'mode'     => 'buy_now',
                    'order_id' => $result['order']->id,
                    'buy_now'  => session('buy_now'),
                ]);
            } else {
                session()->put('stripe_cart_snapshot', [
                    'mode'     => 'cart',
                    'order_id' => $result['order']->id,
                    'cart'     => session('cart'),
                ]);
            }
        }

        if ($checkoutMode === 'buy_now') {
            Log::info('[CHECKOUT] buy_now: forgetting buy_now session, cart untouched', [
                'cart' => session('cart'),
            ]);
            session()->forget('buy_now');
            // session('cart') N'EST PAS SUPPRIMÉ
        } else {
            Log::info('[CHECKOUT] cart: forgetting cart session', [
                'cart' => session('cart'),
            ]);
            session()->forget('cart');
        }

        if ($result['type'] === 'cash') {
            return redirect()
                ->route('checkout.success', $result['order']);
        }

        return Inertia::location($result['session']->url);
    }

   public function success(Request $request, Order $order)
{
    /*
    |--------------------------------------------------------------------------
    | Authorization
    |--------------------------------------------------------------------------
    */

    $this->authorize('view', $order);

    /*
    |--------------------------------------------------------------------------
    | Stripe payment
    |--------------------------------------------------------------------------
    */

    $isStripe = $order->payment_method === 'stripe';

    if ($isStripe && $order->payment_status === PaymentStatus::PENDING && $request->filled('session_id')) {
        app(\App\Services\Stripe\StripeCheckoutService::class)
            ->syncPaidOrderFromSession($order, (string) $request->query('session_id'));
        $order->refresh();
    }

    /*
    |--------------------------------------------------------------------------
    | Stripe still waiting for webhook
    |--------------------------------------------------------------------------
    */

    if ($isStripe && $order->payment_status !== PaymentStatus::PAID) {
        return Inertia::render('Store/Checkout/Success', [
            'order'          => $order->load(['items.product.primaryImage']),
            'paymentPending' => $order->payment_status === PaymentStatus::PENDING,
            'paymentFailed' => $order->payment_status !== PaymentStatus::PENDING,
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Payment confirmed — nettoyage de la bonne session
    |--------------------------------------------------------------------------
    | last_checkout_mode est mis en session dans store() juste après
    | la création de l'Order. Pour Cash il arrive immédiatement.
    | Pour Stripe il persiste jusqu'au retour depuis la page Stripe.
    */

    $lastCheckoutMode = session()->pull('last_checkout_mode', 'cart');

    // ── Clear any pending cart snapshot — payment succeeded ──────────────
    session()->forget('stripe_cart_snapshot');

    Log::info('[CHECKOUT] success() session cleanup', [
        'order_id'          => $order->id,
        'last_checkout_mode'=> $lastCheckoutMode,
        'cart_before'       => session('cart'),
    ]);

    if ($lastCheckoutMode === 'buy_now') {
        // Buy Now : le Cart de l'utilisateur reste intact
        Log::info('[CHECKOUT] buy_now success: cart preserved', [
            'cart' => session('cart'),
        ]);
    } else {
        // Cart checkout : on vide le panier normalement
        session()->forget('cart');
    }

    return Inertia::render('Store/Checkout/Success', [
        'order'          => $order->load(['items.product.primaryImage']),
        'paymentPending' => false,
        'downloads' => DigitalDownloads::forOrder($order),
    ]);
}

    public function clearCartAfterSuccess(Order $order)
    {
        /*
        |--------------------------------------------------------------------------
        | Authorization
        |--------------------------------------------------------------------------
        */

        $this->authorize('view', $order);

        /*
        |--------------------------------------------------------------------------
        | Verify payment
        |--------------------------------------------------------------------------
        */

        if ($order->payment_status !== PaymentStatus::PAID) {
            return response()->json([
                'message' => 'Order is not paid.',
            ], 422);
        }

        /*
        |--------------------------------------------------------------------------
        | Clear cart
        |--------------------------------------------------------------------------
        */

        session()->forget('cart');

        return response()->json([
            'success' => true,
        ]);
    }


    public function status(Request $request, Order $order)
{
    /*
    |--------------------------------------------------------------------------
    | Authorization
    |--------------------------------------------------------------------------
    */

    $this->authorize('view', $order);

    if (
        $order->payment_method === 'stripe'
        && $order->payment_status === PaymentStatus::PENDING
        && $order->stripe_session_id
        && !app()->runningUnitTests()
    ) {
        app(\App\Services\Stripe\StripeCheckoutService::class)->syncPaidOrderFromSession($order);
        $order->refresh();
    }

    return response()->json([
        'paid' => $order->payment_status === PaymentStatus::PAID,
        'status' => $order->status->value,
        'payment_status' => $order->payment_status->value,
    ]);
}

    /**
     * Handle customer return when cancelling a Stripe checkout session.
     * Restores the cart/buy_now snapshot saved before the Stripe redirect,
     * so the customer's cart is not lost on cancellation.
     */
    public function cancel(Request $request, Order $order)
    {
        $this->authorize('view', $order);

        if (
            $order->payment_status === PaymentStatus::PAID
            || $order->status === OrderStatus::PAID
        ) {
            return redirect()->route('checkout.success', $order);
        }

        // ── Restore cart snapshot if it matches this order ───────────────────
        $snapshot = session('stripe_cart_snapshot');
        $cartRestored = false;

        if (
            is_array($snapshot)
            && ($snapshot['order_id'] ?? null) === $order->id
        ) {
            if (($snapshot['mode'] ?? null) === 'buy_now') {
                session()->put('buy_now', $snapshot['buy_now'] ?? []);
            } else {
                session()->put('cart', $snapshot['cart'] ?? []);
            }
            session()->forget('stripe_cart_snapshot');
            $cartRestored = true;

            Log::info('[CHECKOUT] cancel(): cart snapshot restored', [
                'order_id' => $order->id,
                'mode'     => $snapshot['mode'],
            ]);
        }

        $message = $cartRestored
            ? 'Le paiement a été annulé. Votre panier a été restauré.'
            : 'Le paiement a été annulé.';

        return redirect()
            ->route('store.index')
            ->with('error', $message);
    }


public function buyNow(Request $request)
{
    $validated = $request->validate([
        'product_id' => ['required', 'integer', 'exists:products,id'],
        'quantity'   => ['required', 'integer', 'min:1'],
        'variant_id' => ['nullable', 'integer'],
    ]);

    $product = Product::findOrFail($validated['product_id']);

    if (!$product->is_active || ($product->type === ProductType::DIGITAL && !$product->digitalDeliverable()->exists())) {
        return back()->withErrors([
            'product' => "Ce produit n'est plus disponible.",
        ]);
    }

    $quantity = (int) $validated['quantity'];

    if ($product->tracksStock()) {
        $availableStock = max(
            0,
            (int) $product->stock_quantity -
            (int) $product->reserved_quantity
        );

        if ($availableStock <= 0) {
            return back()->withErrors([
                'quantity' => "Ce produit n'est plus disponible.",
            ]);
        }

        if ($quantity > $availableStock) {
            return back()->withErrors([
                'quantity' => "Nous avons seulement {$availableStock} produit(s) disponible(s).",
            ]);
        }
    }

    // Stockage dans session dédiée — ne touche PAS session('cart')
    session()->put('buy_now', [
        'product_id' => $product->id,
        'quantity'   => $quantity,
        'variant_id' => $validated['variant_id'] ?? null,
    ]);

    // Redirect sans query params (product_id/quantity ne passent pas dans l'URL)
    return redirect()->route('checkout.index', [
        'mode' => 'buy_now',
    ]);
}


}
