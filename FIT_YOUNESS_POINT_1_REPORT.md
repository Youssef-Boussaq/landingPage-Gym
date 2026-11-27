# FIT YOUNESS — POINT 1 REPORT (P0 CHECKOUT FIXES)

**Scope:** Point 1 Only — P0 Checkout & Order Ownership Fixes  
**Status:** Completed & Tested (Stopped before Point 2)

---

## 1. Verification & Root Cause Findings

All three P0 issues reported in `FIT_YOUNESS_FULL_AUDIT_REPORT.md` were confirmed present in the codebase prior to editing:

1. **Missing `CheckoutController::cancel()` method (Confirmed)**
   - **Evidence:** `routes/web.php` (`checkout.cancel` on `GET /checkout/cancel/{order}`) and `app/Services/Stripe/StripeCheckoutService.php` (`'cancel_url' => route('checkout.cancel', $order)`) reference `[CheckoutController::class, 'cancel']`, but `app/Http/Controllers/CheckoutController.php` did not define `cancel()`.
   - **Root Cause:** The route and Stripe session `cancel_url` were configured without implementing the controller action, causing an unhandled `BadMethodCallException` (HTTP 500) whenever a customer cancelled on Stripe Checkout.
   - **Additional Observation:** `CheckoutController::store()` clears `session('cart')` / `session('buy_now')` before redirecting to Stripe, and `CheckoutController::index()` redirects empty carts to `route('store.cart.index')`, which renders `Inertia::render('Store/Cart/Index')` (a page component that does not exist in `resources/js/Pages/Store/`). Redirecting `cancel()` to `route('checkout.index')` would therefore overwrite the cancellation flash message and hit a missing Inertia view. Redirecting to `route('store.index')` (or `route('checkout.success', $order)` if the order is already paid) avoids that failure while preserving existing checkout/order state logic.

2. **Missing Backend Route for Stripe Polling Status (Confirmed)**
   - **Evidence:** `resources/js/Pages/Store/Checkout/Success.jsx` polls `fetch(\`/checkout/success/${order.id}/status\`, { credentials: 'same-origin' })` every second when `paymentPending` is true, and `CheckoutController::status(Request $request, Order $order)` already existed in `app/Http/Controllers/CheckoutController.php`. However, no matching route was registered in `routes/web.php`.
   - **Root Cause:** The `GET /checkout/success/{order}/status` route was omitted from `routes/web.php`, causing every poll request to return `404 Not Found`.

3. **Guest Orders Inaccessible After Registration or Login (Confirmed)**
   - **Evidence:** `app/Support/CustomerIdentity.php` returns `guestToken: null` whenever a user is authenticated (`$request->user()` is non-null). Both `app/Policies/OrderPolicy.php` (`view()`) and inline checks in `CheckoutController` (`success()`, `clearCartAfterSuccess()`, `status()`) checked only `$order->user_id === auth()->id()` once authenticated. Meanwhile, neither `RegisteredUserController::store()` nor `AuthenticatedSessionController::store()` attached existing guest orders matching the browser's `guest_token` cookie to the user.
   - **Root Cause:** Unclaimed guest orders have `user_id = null` and `guest_token = <cookie_uuid>`. After registering or logging in, `auth()->id()` is non-null while `$order->user_id` remained `null`, and the `guest_token` cookie fallback was ignored for authenticated users, producing `403 Forbidden` on `/orders/{order}`, `/checkout/success/{order}`, and `/checkout/success/{order}/status`.

---

## 2. Changes Implemented

No database schema changes or migrations were created, and no new packages were added.

| File | Summary of Change |
| :--- | :--- |
| `routes/web.php` | Registered `GET /checkout/success/{order}/status` (`checkout.status`) pointing to `CheckoutController::status`. |
| `app/Models/Order.php` | Added `Order::claimGuestOrders(User $user, ?string $guestToken): int` to attach unclaimed guest orders (`whereNull('user_id')` and matching `guest_token`) to the authenticated user. |
| `app/Policies/OrderPolicy.php` | Updated `view()` to allow an authenticated user to view unclaimed orders (`$order->user_id === null`) when the request's `guest_token` cookie matches `$order->guest_token` via `hash_equals()`, while keeping strict `user_id` isolation for claimed orders and `user_id === null` isolation for guests. |
| `app/Http/Controllers/CheckoutController.php` | Added `AuthorizesRequests` and unified `success()`, `clearCartAfterSuccess()`, and `status()` to authorize via `$this->authorize('view', $order)` (removing duplicated inline checks). Added `cancel(Request $request, Order $order)` with `$this->authorize('view', $order)`, redirecting paid orders to `checkout.success` and unpaid cancellations to `store.index` with `error` flash `'Le paiement a été annulé.'`. |
| `app/Http/Controllers/Auth/RegisteredUserController.php` | Called `Order::claimGuestOrders($user, $request->cookie('guest_token'))` after `Auth::login($user)`. |
| `app/Http/Controllers/Auth/AuthenticatedSessionController.php` | Called `Order::claimGuestOrders($user, $request->cookie('guest_token'))` after authentication and session regeneration. |

---

## 3. Tests Added & Execution Results

### New Test Files
- `tests/Feature/Checkout/StripeCheckoutCancelTest.php` (4 tests)
  - Authenticated owner cancellation redirects to `store.index` with `'Le paiement a été annulé.'`.
  - Guest owner with matching `guest_token` cookie cancellation redirects to `store.index` with `'Le paiement a été annulé.'`.
  - Visiting `checkout.cancel` for an already-paid order redirects to `checkout.success`.
  - Unauthorized users and mismatched `guest_token` cookies receive `403 Forbidden`.
- `tests/Feature/Checkout/StripePollingStatusTest.php` (3 tests)
  - `/checkout/success/{order}/status` returns JSON `paid: false` for pending authenticated orders.
  - `checkout.status` returns JSON `paid: true` for paid guest orders with matching `guest_token` cookie.
  - Unauthorized users and mismatched `guest_token` cookies receive `403 Forbidden`.
- `tests/Feature/Checkout/GuestOrderAccessTest.php` (4 tests)
  - Guest orders are claimed on registration (`POST /register`) and remain accessible on `orders.show`, `checkout.success`, and `checkout.status`; unrelated guest orders are untouched.
  - Guest orders are claimed on login (`POST /login`) and remain accessible across all three endpoints.
  - Authenticated user with matching `guest_token` cookie can access an unclaimed guest order (`user_id === null`) via fallback policy check.
  - Another authenticated user cannot access an already-claimed order (`user_id !== null`) even with a matching `guest_token` cookie.

### Command Results
- **Targeted Point 1 + Auth Suite:**  
  `php artisan test tests/Feature/Checkout tests/Feature/Auth`  
  **Result:** **29 passed, 0 failed** (100 assertions, 3915 ms).
- **Route Verification:**  
  `php artisan route:list --path=checkout`  
  **Result:** All 6 checkout routes registered, including `checkout.cancel` and `checkout.status`.
- **Baseline Full Suite Note (Pre-existing Unrelated Failures):**  
  Before edits, `php artisan test` ran 75 tests: 73 passed, with 2 pre-existing failures in `tests/Feature/AdminDashboardTest.php` (unrelated to Point 1 and untouched).

---

## 4. Remaining Risks & Observations (Out of Point 1 Scope)

1. **Missing `Store/Cart/Index.jsx` Page & Pre-Stripe Cart Clearing:** `CheckoutController::store()` clears `session('cart')` / `session('buy_now')` before redirecting to Stripe, and `CartController::index()` renders `'Store/Cart/Index'`, which does not exist in `resources/js/Pages/Store/`. While `cancel()` safely avoids that route by redirecting to `store.index`, storefront cart-page rendering and pre-Stripe vs post-Stripe cart clearing remain open if customers expect to resume checkout with their prior cart after cancelling on Stripe.
2. **Storefront Flash Error Visibility:** `StoreLayout.jsx` and `Store/Index.jsx` do not currently display `flash.error` banners (unlike `AdminLayout.jsx` and `ProductReviews.jsx`), so the `'Le paiement a été annulé.'` flash message is present in Inertia props but not yet rendered visually on `/store`.
3. **Guest Notifications After Claiming Orders:** Guest order claiming attaches `Order.user_id` to the user account, which ensures *future* order notifications go to the database user, while previously cached `guest_notifications_{guest_token}` entries remain governed by the notification architecture (Point 2 scope).
4. **Pending Cancelled Stripe Order Status:** Consistent with preserving existing payment/notification logic, `CheckoutController::cancel()` does not mutate the `Order` status to `cancelled` (which would trigger `OrderCancelled` emails/notifications synchronously) and leaves Stripe session expiration / payment failure handling as-is.
5. **Client-Side Build / Browser E2E:** Verified backend routes, JSON status polling response, Inertia responses, and cookie handling via Pest feature tests (`withoutVite()`); live Stripe Checkout UI redirect and browser polling loop were not executed against Stripe servers.

