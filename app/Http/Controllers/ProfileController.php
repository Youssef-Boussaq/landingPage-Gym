<?php

namespace App\Http\Controllers;

use App\Http\Requests\ProfileUpdateRequest;
use App\Models\OrderItem;
use App\Support\DigitalDownloads;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Redirect;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Display the user's profile form.
     */
    public function edit(Request $request): Response
    {
        $user = $request->user();
        $orders = $user->orders()->latest('id')->paginate(
            10,
            ['id', 'order_number', 'total_amount', 'status', 'payment_status', 'created_at'],
            'commandes',
        )->through(fn ($order) => [
            'id' => $order->id,
            'order_number' => $order->order_number,
            'total' => $order->total_amount,
            'status' => $order->status->value,
            'payment_status' => $order->payment_status->value,
            'date' => $order->created_at->toDateString(),
        ]);

        return Inertia::render('Profile/Edit', [
            'mustVerifyEmail' => $user instanceof MustVerifyEmail,
            'status' => session('status'),
            'orders' => $orders,
            'downloads' => OrderItem::query()->whereNotNull('digital_deliverable_id')
                ->whereHas('order', fn ($query) => $query->where('user_id', $user->id))
                ->with(['order', 'digitalDeliverable', 'product.primaryImage'])
                ->latest('id')->paginate(10, pageName: 'telechargements')->withQueryString()
                ->through(fn (OrderItem $item) => DigitalDownloads::present($item, $item->order)),
        ]);
    }

    /**
     * Update the user's profile information.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $request->user()->fill($request->validated());

        if ($request->user()->isDirty('email')) {
            $request->user()->email_verified_at = null;
        }

        $request->user()->save();

        return Redirect::route('profile.edit');
    }

    /**
     * Delete the user's account.
     */
    public function destroy(Request $request): RedirectResponse
    {
        $request->validate([
            'password' => ['required', 'current_password'],
        ]);

        $user = $request->user();

        Auth::logout();

        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return Redirect::to('/');
    }
}
