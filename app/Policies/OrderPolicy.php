<?php

namespace App\Policies;

use App\Models\Order;
use App\Models\User;
use App\Support\CustomerIdentity;

class OrderPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isAdmin();
    }

    /**
     * Determine whether the user can view the model.
     */
    public function view(?User $user, Order $order): bool
    {
        if ($user?->isAdmin()) {
            return true;
        }

        $request = request();
        $identity = CustomerIdentity::resolve($request);

        if ($order->user_id === null && $this->hasGuestOrderAccess($order)) {
            return true;
        }

        if ($identity->isAuthenticated()) {
            if ($order->user_id !== null) {
                return (int) $order->user_id === $identity->userId();
            }

            // Fallback for newly authenticated users before/without guest order claiming.
            return $this->matchesGuestToken($order, $request->cookie('guest_token'));
        }

        if ($identity->isGuest()) {
            return $order->user_id === null
                && $this->matchesGuestToken($order, $identity->guestToken());
        }

        return false;
    }

    private function matchesGuestToken(Order $order, mixed $guestToken): bool
    {
        if (
            !is_string($order->guest_token)
            || $order->guest_token === ''
            || !is_string($guestToken)
            || $guestToken === ''
        ) {
            return false;
        }

        return hash_equals($order->guest_token, $guestToken);
    }

    public function updateStatus(User $user, Order $order): bool
    {
        return $user->isAdmin();
    }

    public function download(?User $user, Order $order): bool
    {
        if ($user?->isAdmin() && (int) $order->user_id !== $user->id) {
            return $order->user_id === null && (
                $this->hasGuestOrderAccess($order) || $this->matchesGuestToken($order, request()->cookie('guest_token'))
            );
        }

        return $this->view($user, $order);
    }

    private function hasGuestOrderAccess(Order $order): bool
    {
        return (int) request()->session()->get('guest_order_access.'.$order->id, 0) >= now()->timestamp;
    }
}
