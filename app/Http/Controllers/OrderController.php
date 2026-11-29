<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Order;
use App\Support\DigitalDownloads;
use Inertia\Inertia;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\RedirectResponse;

class OrderController extends Controller
{
    use AuthorizesRequests;

    public function guestAccess(Request $request, Order $order): RedirectResponse
    {
        abort_unless($order->user_id === null && $order->allowsDigitalDownloads(), 403);
        $request->session()->put('guest_order_access.'.$order->id, (int) $request->query('expires'));

        return redirect()->route('orders.show', $order);
    }

    public function show(Request $request, Order $order)
    {
        $this->authorize('view', $order);

        $order->load([
            'items.product',
            'items.product.primaryImage',
            'attribution',
        ]);

        return Inertia::render('Store/Orders/Show', [
            'order' => $order,
            'downloads' => DigitalDownloads::forOrder($order),
            'requiresShipping' => $order->fulfillmentType() !== 'digital',
        ]);
    }
}
