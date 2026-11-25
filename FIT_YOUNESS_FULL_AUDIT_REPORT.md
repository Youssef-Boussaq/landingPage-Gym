# FIT YOUNESS — COMPREHENSIVE NOTIFICATION SYSTEM & ADMIN PANEL TECHNICAL & UI/UX AUDIT REPORT

**Date:** November 23, 2026  
**Auditor Roles:** Senior Laravel Architect, Senior Full-Stack Engineer, QA Engineer, Professional UI/UX Designer  
**Project:** Fit Youness — E-Commerce Platform  
**Technology Stack:** Laravel 13.8 (PHP 8.3), React 18.2, Inertia.js 2.0, MySQL, Tailwind CSS 3.2 / 4.0, Vite 8.2, Lucide React  
**Audit Scope:** Notification System (Backend + Frontend + Security), Admin Panel (UI/UX, Modules, Dashboard, Design System), Architecture & Technical Quality  

---

## 1. Executive Summary

This audit represents an exhaustive technical, architectural, and user-experience inspection of the **Fit Youness** e-commerce platform. Over 100 backend and frontend files were systematically inspected, covering routing, database schemas, events, listeners, queued jobs, controllers, policies, shared Inertia middleware, and React components.

### Key Takeaways

1. **Critical Transaction & Routing Bugs (P0):**
   - **Stripe Checkout Cancel Route Crashes (P0):** When a customer cancels a Stripe checkout session, Stripe redirects to `route('checkout.cancel', $order)`, which resolves to `[CheckoutController::class, 'cancel']`. The `cancel` method **does not exist** in `CheckoutController`, throwing an unhandled `BadMethodCallException` (500 Server Error).
   - **Checkout Polling Route Missing (P0):** On the checkout success page for Stripe (`Store/Checkout/Success.jsx`), the frontend polls `/checkout/success/${order.id}/status` every second. This route was never registered in `routes/web.php`, causing consecutive 404 responses that lock the customer into an infinite loading spinner ("Paiement en cours de confirmation").
   - **Post-Registration Customer 403 Lockout (P0):** In `OrderPolicy.php` and `CheckoutController.php`, orders placed by guests have `user_id = null`. If a guest creates an account or logs in immediately following checkout, `CustomerIdentity::resolve()` resets `guestToken` to `null`. The policy and controller then compare `$order->user_id === auth()->id()`, resulting in `false` and throwing a `403 Forbidden` error on both the order details page and success page.

2. **Notification System Deficiencies (P1):**
   - **Identifier Collision in Notifications:** `BuildsOrderNotificationData.php` hardcodes the notification payload ID to the order's primary key (`$this->order->id`). For guest notifications stored in cache, every notification for a given order shares the same ID. Marking one notification as read marks all notifications for that order as read, and React throws duplicate key errors.
   - **Notification Payload Stripping:** Both `Admin\NotificationController::index` and `HandleInertiaRequests::share` whitelist only `order_id` and `order_number`. Other notification types (such as `ProductReviewSubmittedNotification`) have their critical fields (`review_id`, `product_id`, `rating`, `reviewer`) silently dropped. Furthermore, `NotificationItem.jsx` only handles order redirects and cannot navigate to review moderation.
   - **Synchronous Notification Bottlenecks:** Order notification listeners (`SendOrderCreatedNotification`, `SendOrderConfirmedNotification`, `SendOrderShippedNotification`, `SendOrderDeliveredNotification`, `SendOrderCancelledNotification`) do **not** implement `ShouldQueue`. They execute synchronously, querying all admin users in the database and triggering notifications directly inside the customer checkout and order status HTTP requests.
   - **Contradictory / Duplicate Notifications on Payment Failure:** When Stripe payment fails in `OrderPaymentService::markFailed()`, the order is marked cancelled (triggering `OrderCancelled` event and notifications) and immediately after fires `PaymentFailed` event (triggering `PaymentFailed` notifications), sending customers and admins duplicate contradictory notifications and emails.
   - **Silent Gaps for Key Events:** No notifications exist for Low Stock, Out of Stock, Customer Sign-up, Customer Contact, Order In Preparation (`processing`), Out for Delivery (`out_for_delivery`), Order Returned (`returned`), Order Refunded, or Admin Review Replies.

3. **Admin Panel UI/UX Inconsistencies (P2):**
   - **Severe "Franglais" Language Fragmentation:** Headings, breadcrumbs, filters, table headers, actions, and empty states mix French and English indiscriminately across all modules (e.g., French filters with English table headers and "View" links in Orders; 100% English in Categories; mixed in Products and Customers).
   - **Design Token & Palette Inconsistencies:** The Admin Layout and Sidebar use Tailwind `slate-950` / `slate-50`, the Dashboard uses Tailwind `stone` and `lime`, Order Show uses custom hardcoded hex codes (`#f6f8f2`, `#697263`, `border-black/[0.07]`), and Settings uses `#f7f9f4`.
   - **Monolithic Dashboard:** `resources/js/Pages/Admin/Dashboard.jsx` is an oversized 923-line component (59.5 KB) containing hand-rolled SVG charts, duplicate status dictionaries, and inline tables that should be split into dedicated subcomponents.
   - **Admin Settings Misnomer:** The "Settings" module in the admin panel only manages 4 CSS hex color codes (`appearance.*`). No settings exist for currency, store info, low-stock threshold, admin notification email, Stripe modes, or shipping configuration.

---

## 2. Existing Architecture Overview

```mermaid
flowchart TD
    subgraph Client ["Frontend (React 18 + Inertia.js 2)"]
        UI_Store["Storefront Pages & Components"]
        UI_Admin["Admin Panel Pages & Components"]
        UI_Notif["Notification Bell, Dropdown & Index"]
    end

    subgraph Middleware ["Inertia & Web Pipeline"]
        MW_Inertia["HandleInertiaRequests (Shared Props)"]
        MW_Guest["EnsureGuestToken (Cookie: guest_token)"]
        MW_Admin["EnsureUserIsAdmin (Role: admin)"]
    end

    subgraph Backend ["Laravel 13 Architecture"]
        Controllers_Admin["Admin Controllers (Order, Product, Category, Review, Setting)"]
        Controllers_Store["Store Controllers (Cart, Checkout, Order, Review)"]
        Services_Orders["Order & Inventory Services (InventoryService, OrderStockService)"]
        Services_Payments["Payment & Webhook Services (Stripe, Ameex)"]
        Event_System["Events & Listeners (Synchronous vs Queued)"]
    end

    subgraph StorageLayer ["Data & Cache Storage"]
        DB_MySQL[("MySQL Database (Orders, Products, Notifications, Reviews)")]
        Cache_Redis[("Cache Layer (guest_notifications_{token})")]
    end

    UI_Store --> MW_Guest --> MW_Inertia --> Controllers_Store
    UI_Admin --> MW_Admin --> MW_Inertia --> Controllers_Admin
    Controllers_Store --> Services_Orders --> Event_System
    Controllers_Store --> Services_Payments
    Event_System --> DB_MySQL
    Event_System --> Cache_Redis
    MW_Inertia -.->|Cart Sync on EVERY request| DB_MySQL
```

### Component Inventory

| Layer | Implementation | Notes |
| :--- | :--- | :--- |
| **Framework** | Laravel 13.8, PHP 8.3 | Minimum stability stable, utilizes Laravel 11/12/13 conventions |
| **Frontend** | React 18.2, Inertia.js 2.0, Vite 8.2 | SSR disabled, client-side routing via Ziggy 2.0 |
| **Styling** | Tailwind CSS 3.2.1 / 4.0, Lucide React 1.28 | Mixed usage of CSS variables, Tailwind classes, and hardcoded hex styles |
| **Database** | MySQL (38 migration files) | Standard Eloquent models with selective index coverage |
| **Authentication** | Laravel Breeze + Custom `EnsureUserIsAdmin` | Role attribute on `users` table (`customer` vs `admin`) |
| **Session & Guest** | Custom `guest_token` cookie (UUID, 30 days) | Encrypted cookie resolved by `CustomerIdentity` |
| **Payment Gateway** | Stripe Checkout (Session + Webhooks) | Webhook idempotency via `stripe_webhook_events` table |
| **Shipping** | Ameex Logistics API | Webhook HMAC verification, city mapping, tracking events |

---

## 3. Notification System Audit

### Supported Notification Types (Actual Codebase Inspection)

| Notification Class | Event | Recipient | Channel | Queued? | Payload Type |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `OrderCreatedNotification` | `OrderCreated` | Customer + Admins | Database / Cache | ❌ No (Sync) | `order_created` |
| `OrderConfirmedNotification` | `OrderConfirmed` | Customer + Admins | Database / Cache | ❌ No (Sync) | `order_confirmed` |
| `OrderShippedNotification` | `OrderShipped` | Customer + Admins | Database / Cache | ❌ No (Sync) | `order_shipped` |
| `OrderDeliveredNotification` | `OrderDelivered` | Customer + Admins | Database / Cache | ❌ No (Sync) | `order_delivered` |
| `OrderCancelledNotification` | `OrderCancelled` | Customer + Admins | Database / Cache | ❌ No (Sync) | `order_cancelled` |
| `PaymentSuccessfulNotification` | `PaymentSuccessful` | Customer + Admins | Database / Cache | ✅ Yes (`ShouldQueue`) | `payment_successful` |
| `PaymentFailedNotification` | `PaymentFailed` | Customer + Admins | Database / Cache | ✅ Yes (`ShouldQueue`) | `payment_failed` |
| `ProductReviewSubmittedNotification` | None (Direct) | Admins Only | Database | ❌ No (Sync) | `product_review_submitted` |

### Business Event Trigger Matrix

| Business Event | Expected | Implemented? | Trigger Point | Findings |
| :--- | :--- | :--- | :--- | :--- |
| **New order created** | Customer & Admin alert | ✅ Yes | `CheckoutService.php:163` | Synchronous execution; fires before Stripe payment session verification |
| **Order status: Confirmed** | Customer alert | ✅ Yes | `Order::booted()` updated hook | Dispatched on model update |
| **Order status: In Preparation** | Customer alert | ❌ Missing | None | `OrderStatus::PROCESSING` transition triggers **no event** and **no notification** |
| **Order status: Shipped** | Customer alert | ✅ Yes | `OrderStatusTransition::finalizeShipment()` | Dispatched on Ameex shipment creation |
| **Order status: Out for Delivery** | Customer alert | ❌ Missing | `AmeexWebhookService.php:127` | Ameex changes status to `out_for_delivery`, but **no event** is dispatched |
| **Order status: Delivered** | Customer alert | ✅ Yes | `AmeexWebhookService.php:167` | Triggers `OrderDelivered` event |
| **Order status: Returned** | Admin & Customer alert | ❌ Missing | `AmeexWebhookService.php:171` | Ameex changes status to `returned`, but **no event** is dispatched |
| **Payment received (Stripe)** | Customer & Admin alert | ✅ Yes | `OrderPaymentService.php:83` | Queued notification dispatched |
| **Payment failed (Stripe)** | Customer & Admin alert | ⚠️ Flawed | `OrderPaymentService.php:122` | Triggers **two conflicting notifications**: Order Cancelled AND Payment Failed |
| **COD order placed** | Customer COD confirmation | ⚠️ Generic | `CheckoutService.php:163` | Uses generic `order_created` message; no COD payment instructions provided |
| **Stock running low** | Admin alert | ❌ Missing | None | No notification class; only an unnotified badge count in sidebar |
| **Product out of stock** | Admin alert | ❌ Missing | None | No notification generated when `stock_quantity <= 0` |
| **New customer registration** | Admin alert / Welcome | ❌ Missing | None | Only Laravel's default email verification event |
| **New product review** | Admin moderation alert | ⚠️ Flawed | `ProductReviewService.php:104` | Dispatched to Admin, but payload fields are stripped by Inertia share & controller |
| **Customer message / Contact** | Admin alert | ❌ Missing | None | No customer contact messaging feature or notification exists |
| **Order refunded** | Customer & Admin alert | ❌ Missing | `StripeRefundService.php` | Automatically refunds on stock issue, but **no notification** is sent to either party |
| **Admin review reply** | Customer alert | ❌ Missing | `ProductReviewController.php:131` | Admin replies to review, but customer is never notified |

---

## 4. Notification Backend Findings

### [P1] Missing Queue Implementation on Order Notification Listeners
- **File:** [SendOrderCreatedNotification.php](file:///d:/BOUSSQ%20youssef/landingPage-Gym/app/Listeners/SendOrderCreatedNotification.php#L8-L16)
- **Also Affected:** `SendOrderConfirmedNotification.php`, `SendOrderShippedNotification.php`, `SendOrderDeliveredNotification.php`, `SendOrderCancelledNotification.php`
- **Class / Method:** `handle(OrderCreated $event)`
- **Description:** While the corresponding email listeners (e.g., `SendOrderCreatedEmail`) implement `ShouldQueue`, the notification listeners do **not** implement `ShouldQueue`.
- **Root Cause:** Missing `implements ShouldQueue` interface on the listener class.
- **Business Impact:** In `NotificationService::send()`, the application queries all administrators (`User::where('role', 'admin')->get()`) and sequentially inserts database notifications. If there are multiple administrators or database contention, checkout and status updates suffer noticeable latency or risk timeout.
- **Recommended Fix:** Add `implements ShouldQueue` to all order notification listener classes.

### [P1] Identifier Collision in `BuildsOrderNotificationData`
- **File:** [BuildsOrderNotificationData.php](file:///d:/BOUSSQ%20youssef/landingPage-Gym/app/Notifications/Concerns/BuildsOrderNotificationData.php#L22-L30)
- **Class / Method:** `BuildsOrderNotificationData::payload()`
- **Description:** Line 23 sets `'id' => (string) $this->order->id`. When notifications are converted for guest storage in `NotificationService::storeGuestNotification()`:
  ```php
  if (!isset($notification['id'])) {
      $notification['id'] = (string) Str::uuid();
  }
  ```
  Because `$notification['id']` is already set to the order's ID, every notification for Order #4 receives `id = "4"`.
- **Reproduction Scenario:**
  1. A guest places Order #4 (`OrderCreatedNotification` generated with `id = 4`).
  2. Order is confirmed (`OrderConfirmedNotification` generated with `id = 4`).
  3. Guest clicks "Mark as read" on the first notification.
- **Root Cause:** Hardcoding `'id' => (string) $this->order->id` in the data payload instead of generating a unique notification UUID.
- **Business Impact:** Calling `markAsRead("4")` marks **all** notifications for that order as read simultaneously in the guest cache. React also throws duplicate DOM key warnings (`key={notification.id}`).
- **Recommended Fix:** Remove `'id'` from `BuildsOrderNotificationData::payload()`, allowing `NotificationService::storeGuestNotification()` to assign a unique UUID to each notification item.

### [P1] Discarded Payload Fields in Admin & Shared Inertia Props
- **File:** [NotificationController.php](file:///d:/BOUSSQ%20youssef/landingPage-Gym/app/Http/Controllers/Admin/NotificationController.php#L20-L31) and [HandleInertiaRequests.php](file:///d:/BOUSSQ%20youssef/landingPage-Gym/app/Http/Middleware/HandleInertiaRequests.php#L111-L122)
- **Class / Method:** `Admin\NotificationController::index()` & `HandleInertiaRequests::share()`
- **Description:** Both files explicitly transform notifications by picking only:
  ```php
  [
      'id' => $notification->id,
      'type' => $notification->data['type'] ?? null,
      'title' => $notification->data['title'] ?? null,
      'message' => $notification->data['message'] ?? null,
      'order_id' => $notification->data['order_id'] ?? null,
      'order_number' => $notification->data['order_number'] ?? null,
      'created_at' => $notification->created_at,
      'read_at' => $notification->read_at,
  ]
  ```
  `ProductReviewSubmittedNotification` emits:
  ```php
  [
      'type' => 'product_review_submitted',
      'title' => 'Nouvel avis produit',
      'message' => '...',
      'review_id' => $this->review->id,
      'product_id' => $this->review->product_id,
      'rating' => $this->review->rating,
      'reviewer' => $this->review->reviewer_name,
  ]
  ```
- **Root Cause:** Rigid mapping that assumes all notifications are order-based.
- **Business Impact:** Administrators receive new review notifications, but all review metadata (`review_id`, `product_id`, `rating`, `reviewer`) is stripped out. In the UI, the notification is an unclickable dead-end with no link to moderate the review.
- **Recommended Fix:** Pass through all data payload fields (`'data' => $notification->data`) or dynamically merge custom attributes.

### [P2] In-Memory Cache Volatility vs Unused Database Migration for Guests
- **File:** [2026_08_19_185250_add_guest_token_to_notifications_table.php](file:///d:/BOUSSQ%20youssef/landingPage-Gym/database/migrations/2026_08_19_185250_add_guest_token_to_notifications_table.php#L11-L16) and [NotificationService.php](file:///d:/BOUSSQ%20youssef/landingPage-Gym/app/Support/NotificationService.php#L118-L156)
- **Description:** The migration added a `guest_token` column to the `notifications` database table. However, `NotificationService` stores guest notifications in `Cache::put("guest_notifications_{$guestToken}", ..., 7 days)`.
- **Root Cause:** Incomplete architectural transition from cache to database persistence.
- **Business Impact:** If `cache:clear` is run during deployment or maintenance, or if cache keys expire after 7 days, all guest customer notifications are permanently erased. Meanwhile, an indexed column in MySQL remains completely unused.
- **Recommended Fix:** Either utilize the database `notifications` table by creating morphable guest notification records using `guest_token`, or remove the unused database column.

### [P2] Missing Composite Database Index on `notifications`
- **File:** [2026_08_19_104931_create_notifications_table.php](file:///d:/BOUSSQ%20youssef/landingPage-Gym/database/migrations/2026_08_19_104931_create_notifications_table.php#L14-L21)
- **Description:** The `notifications` table only indexes `notifiable_type`, `notifiable_id`, and `guest_token`. The `read_at` timestamp is unindexed.
- **Root Cause:** Standard Laravel notification migration was published without optimizing for frequent unread count queries.
- **Business Impact:** `HandleInertiaRequests` executes `$user->unreadNotifications()->count()` on every authenticated admin request. As notifications accumulate, this requires scanning all notifications for the user.
- **Recommended Fix:** Add a composite index on `['notifiable_type', 'notifiable_id', 'read_at']`.

---

## 5. Notification Frontend Findings

### [P1] Broken Non-Order Notification Navigation in React
- **File:** [NotificationItem.jsx](file:///d:/BOUSSQ%20youssef/landingPage-Gym/resources/js/Components/Notification/NotificationItem.jsx#L26-L45)
- **Component:** `NotificationItem`
- **Description:** `NotificationItem` hardcodes the destination to order routes:
  ```javascript
  const orderRoute = user?.role === 'admin'
      ? route('admin.orders.show', { order: notification.order_id })
      : route('orders.show', { order: notification.order_id });
  ```
  The "Voir les détails" action button is conditionally rendered only if `notification.order_id` exists (`notification.order_id && (...)`).
- **Root Cause:** Assumption that every notification belongs to an order.
- **Business Impact:** Any non-order notification (such as product reviews, low-stock warnings, system alerts) renders with no link or action button.
- **Recommended Fix:** Implement polymorphic routing based on `notification.type`:
  - `product_review_submitted` -> `route('admin.product-reviews.index', { search: notification.reviewer })`
  - `low_stock` -> `route('admin.products.edit', notification.product_id)`
  - `order_*` -> `route('admin.orders.show', notification.order_id)`

### [P2] Inefficient Sequential Network Requests on Notification Click
- **File:** [NotificationItem.jsx](file:///d:/BOUSSQ%20youssef/landingPage-Gym/resources/js/Components/Notification/NotificationItem.jsx#L34-L44)
- **Component:** `NotificationItem::handleOrderClick()`
- **Description:** When clicking "Voir les détails", the component executes a `POST` request to mark the notification as read, and then in the `onSuccess` callback executes a second `router.visit(orderRoute)`:
  ```javascript
  router.post(readRoute, {}, {
      preserveScroll: true,
      preserveState: true,
      onSuccess: () => {
          router.visit(orderRoute);
      },
  });
  ```
  Furthermore, if `notification.read_at` is already populated, it **still** performs the `POST` request to `readRoute`.
- **Business Impact:** Sluggish navigation (two round-trips to the server) and unnecessary database writes.
- **Recommended Fix:** If already read, navigate directly via `router.visit(orderRoute)`. If unread, mark read optimistically on the client or navigate directly to the target URL and have the target page mark it read, or execute `router.post` with an immediate visit.

### [P2] Dynamic Import Inside Event Handler in Notification Dropdown
- **File:** [NotificationDropdown.jsx](file:///d:/BOUSSQ%20youssef/landingPage-Gym/resources/js/Components/Notification/NotificationDropdown.jsx#L22-L24)
- **Component:** `NotificationDropdown`
- **Description:** The "Tout marquer comme lu" button uses a dynamic import inside an inline click handler:
  ```javascript
  onClick={(e) => {
      e.preventDefault();
      import('@inertiajs/react').then(({ router }) => {
          router.post(route('notifications.read-all'), {}, { preserveScroll: true });
      });
  }}
  ```
- **Root Cause:** Leftover development shortcut.
- **Business Impact:** Unnecessary asynchronous module resolution on user interaction; inconsistent with standard React/Inertia imports.
- **Recommended Fix:** Import `router` at the top of the file: `import { router } from '@inertiajs/react';`.

### [P2] Contrast Failure in `NotificationBell` on Dark Headers
- **File:** [NotificationBell.jsx](file:///d:/BOUSSQ%20youssef/landingPage-Gym/resources/js/Components/Notification/NotificationBell.jsx#L26-L28)
- **Component:** `NotificationBell`
- **Description:** Line 26 applies `text-black` even when `variant === 'dark'`:
  ```javascript
  const bellClass = variant === 'dark'
      ? 'text-black hover:bg-white/10 group-hover:text-slate-700'
      : 'text-black hover:bg-slate-100 hover:text-slate-950';
  ```
- **Root Cause:** Defective ternary logic where `text-black` was hardcoded into both branches.
- **Business Impact:** On dark backgrounds (such as the landing hero and mobile dark navigation bar), the notification bell icon is black on black, rendering it virtually invisible to users.
- **Recommended Fix:** Replace `text-black` with `text-white hover:text-slate-200` in the `'dark'` branch.

### [P2] Missing Admin Features in Notifications Index
- **File:** [Index.jsx](file:///d:/BOUSSQ%20youssef/landingPage-Gym/resources/js/Pages/Admin/Notifications/Index.jsx#L12-L43)
- **Component:** `Admin/Notifications/Index`
- **Description:** The Admin Notifications Index page displays a bare list with pagination, but is missing:
  1. "Mark all as read" button (admin must open storefront header dropdown to mark all read).
  2. "Delete notification" or "Clear all" actions.
  3. Filter tabs (All, Unread, Orders, Reviews).
  4. Proper interactive row styling: clicking anywhere on a row triggers a `POST` to mark as read, but does not open the associated resource.

---

## 6. Notification Security Findings

### [P2] Unthrottled Public Read Endpoints
- **File:** [web.php](file:///d:/BOUSSQ%20youssef/landingPage-Gym/routes/web.php#L97-L105)
- **Routes:** `POST /notifications/{notification}/read`, `POST /notifications/read-all`
- **Description:** These routes are placed outside any authentication or rate-limiting middleware:
  ```php
  Route::post('/notifications/{notification}/read', [NotificationController::class, 'markAsRead'])->name('notifications.read');
  Route::post('/notifications/read-all', [NotificationController::class, 'markAllAsRead'])->name('notifications.read-all');
  ```
- **Security Assessment:**
  - **IDOR Check:** Authenticated users are scoped via `$request->user()->notifications()->where('id', $notification)->firstOrFail()`. An authenticated user cannot mark another user's database notification as read.
  - **Rate Limiting:** Unauthenticated guests can flood these endpoints with arbitrary notification IDs without triggering any `throttle` middleware, causing unnecessary cache read/write cycles.
- **Recommended Fix:** Apply `middleware('throttle:60,1')` to public notification routes, and validate `{notification}` as a UUID.

---

## 7. Admin UI/UX Audit

### Global Layout & Design Architecture

```mermaid
flowchart LR
    subgraph ColorTokens ["Conflicting Color Palettes"]
        SlateTokens["AdminLayout & Sidebar: Slate (slate-950 / slate-50)"]
        StoneTokens["Dashboard: Stone & Lime (stone-950 / lime-500)"]
        HexOrderTokens["Order Show: Hex Colors (#f6f8f2 / #697263)"]
        HexSettingTokens["Settings: Hex Colors (#f7f9f4 / var(--color-black))"]
    end
    SlateTokens -.->|Inconsistent| StoneTokens
    StoneTokens -.->|Inconsistent| HexOrderTokens
    HexOrderTokens -.->|Inconsistent| HexSettingTokens
```

### [P2] Widespread French/English "Franglais" Language Fragmentation
Across every administrative module, English and French are mixed interchangeably:

| Module | French Elements | English Elements |
| :--- | :--- | :--- |
| **Orders Index** | Page Title "Commandes", Search "N° commande, nom, email…", Filters "Tous les statuts", "Tous les paiements", "Client / Guest" | Heading "Orders", Breadcrumbs "Orders", Table Headers ("Order number", "Customer", "Total", "Payment method", "Created at"), Action "View", Empty State "No orders found." |
| **Products Index** | Action button "Nouveau produit", Filters "Toutes les catégories", "Actifs / inactifs", "Stock", Actions "Voir", "Éditer", "Supprimer", "Restaurer" | Heading "Products", Breadcrumbs "Products", Table Headers ("Image", "Title", "Category", "Price", "Sale", "Stock", "Status"), Empty State "No products found." |
| **Categories Index** | None (entirely English) | "Categories", "New category", "roots", "children", "total", "Category", "No media", "View", "Edit", "Delete", "No categories found." |
| **Customers Index** | Page Title "Clients", Filter "Tous les rôles" | Heading "Customers", Breadcrumbs "Customers", Role options "customer" / "admin", Table Headers ("Name", "Email", "Role", "Orders", "Total spent", "Created at"), Action "View", Empty State "No customers found." |
| **Customer Show** | Empty State "Aucune commande" | Breadcrumbs "Customers", Section Headings "Profile", "Order history", Table Headers "Order", "Total", "Payment", "Status", Action "View" |
| **Notifications** | Subtitle "X non lue(s)" | Heading "Notifications", Breadcrumbs "Notifications", Empty State "No notifications." |

**Recommendation:** Adopt a single, unified language for the entire admin panel. Standardize on **French** (matching the storefront and customer base) or provide a localized i18n dictionary.

---

## 8. Dashboard Analysis

### [P2] Monolithic Component & Maintainability Risk
- **File:** [Dashboard.jsx](file:///d:/BOUSSQ%20youssef/landingPage-Gym/resources/js/Pages/Admin/Dashboard.jsx#L1-L923) (59.5 KB, 923 lines)
- **Description:** The dashboard contains multiple distinct domain widgets bundled into a single file:
  - MetricCard definitions (lines 58-92)
  - Custom SVG line and area chart with dynamic geometry (lines 94-205)
  - Order status distribution list (lines 450-499)
  - Payment status distribution list (lines 500-532)
  - Top products table with inline CSS bar share (lines 535-601)
  - Operational alerts widget (lines 603-646)
  - Low stock warning list (lines 648-700)
  - Recent orders table (lines 750-890)
  - Filter bar integration
- **Business Impact:** Hard to test, maintain, or update individual widgets without risking regressions in unrelated dashboard metrics.
- **Recommended Fix:** Extract widgets into modular components under `resources/js/Components/Admin/Dashboard/`:
  - `DashboardMetricCards.jsx`
  - `DashboardTrendChart.jsx`
  - `DashboardStatusBreakdown.jsx`
  - `DashboardTopProducts.jsx`
  - `DashboardRecentOrders.jsx`
  - `DashboardOperationalAlerts.jsx`

### [P2] Stock Reservation Blindspot in Low Stock Widget
- **File:** [DashboardAnalytics.php](file:///d:/BOUSSQ%20youssef/landingPage-Gym/app/Services/Admin/DashboardAnalytics.php#L234-L249)
- **Class / Method:** `DashboardAnalytics::lowStockProducts()`
- **Description:** The query filters on physical stock:
  ```php
  where('manage_stock', true)
      ->whereNotNull('stock_quantity')
      ->where('stock_quantity', '<', $threshold)
  ```
- **Root Cause:** Ignores `reserved_quantity`.
- **Business Impact:** If a product has `stock_quantity = 15` and `reserved_quantity = 14`, the actual available stock is `1` (critically low). The dashboard fails to flag this product because `stock_quantity` (15) is greater than the threshold (10).
- **Recommended Fix:** Filter by available stock:
  ```php
  whereRaw('(stock_quantity - COALESCE(reserved_quantity, 0)) < ?', [$threshold])
  ```

### [P2] Timezone Mismatch in Daily Trend Graph
- **File:** [DashboardAnalytics.php](file:///d:/BOUSSQ%20youssef/landingPage-Gym/app/Services/Admin/DashboardAnalytics.php#L130-L165)
- **Class / Method:** `DashboardAnalytics::trend()`
- **Description:** Line 130 groups orders by `DATE(created_at)`. In MySQL, `DATE()` is evaluated in the MySQL session timezone. Line 156 then parses the resulting date string with `CarbonImmutable::parse($row->date, config('app.timezone'))`.
- **Root Cause:** Discrepancy between MySQL session timezone (UTC) and application timezone (e.g., Africa/Casablanca or Europe/Paris, UTC+1).
- **Business Impact:** Orders placed between 23:00 and 00:00 local time can be shifted to the following day or grouped into missing date buckets.
- **Recommended Fix:** Align the MySQL timezone conversion: `DB::raw("DATE(CONVERT_TZ(created_at, '+00:00', '" . now()->format('P') . "')) as date")` or ensure MySQL session matches application timezone.

---

## 9. Admin Modules Analysis

### Module 1: Orders (`Admin/Orders`)
- **Visual & Usability:** Clean layout, but lacks sorting indicators on column headers.
- **Filtering & Search:** Good search coverage (number, name, email) and dropdown filters for status, payment status, and customer type.
- **Order Details (`OrderShow.jsx`):** Rich details (Customer card, Shipping card, Payment card, WhatsApp link, Ameex tracking timeline, Item breakdown, Attribution).
- **Defects:**
  - Status stepper is completely misaligned with `OrderStatus` enum values on the storefront order view.
  - Hardcoded background `#f6f8f2` creates visual clashes with the main layout background `bg-slate-50`.
  - No bulk order export (CSV/Excel).
  - No ability to edit shipping address if customer made a typo before shipment.

### Module 2: Products (`Admin/Products`)
- **Visual & Usability:** Well-structured index with image thumbnail, category pills, price, sale price, stock count, and active badge.
- **Create / Edit (`ProductForm.jsx`):** Strong features: TipTap RichTextEditor with image upload, live `AdminProductPreview`, multi-image upload with primary image toggle, and quick category creation modal.
- **Product Details (`ProductShow.jsx`):** Very sparse; only displays a 320px preview and a 6-item `<dl>` list. Missing sales statistics, related orders, stock movement history, and customer reviews for that product.
- **Defects:**
  - Action buttons in table are unstyled plain text (`text-xs font-bold underline`).
  - No bulk actions (bulk delete, bulk category assign, bulk status toggle).

### Module 3: Categories (`Admin/Categories`)
- **Visual & Usability:** Clean tree view with indentation, root/child badges, media preview, and product counts.
- **Defects:**
  - **No search bar:** Administrators cannot search for categories by name or slug.
  - Completely in English ("Categories", "New category", "roots", "children", "No categories found").
  - Index query only eager-loads 1 level of children (`with('children')`), causing lazy-loading queries if categories have deeper nesting.

### Module 4: Customers (`Admin/Customers`)
- **Visual & Usability:** Minimalist table showing name, email, role, orders count, total spent, and creation date.
- **Customer Details (`CustomerShow.jsx`):** Basic profile `<dl>` on the left and order history table on the right.
- **Defects:**
  - **Excludes Guest Customers:** Customers who check out as guests do not appear in the Customers index.
  - Cannot edit customer details, manage roles, or ban/deactivate users from this module.
  - Redundant database queries executed in `CustomerController::show()`.

### Module 5: Product Reviews (`Admin/ProductReviews`)
- **Visual & Usability:** Comprehensive moderation panel with metric cards (Total, Pending, Approved, Rejected, Average rating), status pills, star rating filter, verified purchase filter, and product filter.
- **Actions:** Quick status toggle (Approve / Reject), reply modal with character counter, delete confirmation dialog.
- **Defects:**
  - Answering a review via `reply()` does **not** notify the customer.
  - `ProductReviewController::index` executes 7 separate aggregate database queries on every page load.
  - No policy authorization used in `ProductReviewController` (relies solely on route middleware).

### Module 6: Store Promotions (`Admin/StorePromotions`)
- **Visual & Usability:** Basic table listing promotional banners, thumbnail, title, sort order, and active status.
- **Defects:**
  - **Misleading Title:** The module only manages visual image banners (`StorePromotion`), not discount coupon codes, percentage discounts, or voucher rules.
  - No pagination (loads all records via `get()`).
  - No drag-and-drop reordering; admin must manually type numeric sort values.

### Module 7: Settings (`Admin/Settings`)
- **Visual & Usability:** Interactive 4-color palette picker with live preview buttons.
- **Defects:**
  - **Severe Functional Void:** The entire Settings module **only** manages 4 CSS hex color codes (`appearance.primary`, `appearance.primary_hover`, `appearance.primary_dark`, `appearance.primary_light`).
  - Missing all essential e-commerce settings: Store currency, shipping fee rules, low-stock threshold, admin notification email, payment gateway toggle (Stripe sandbox/live), and Ameex credentials.

### Module 8: Notifications (`Admin/Notifications`)
- **Defects:**
  - No "Mark all as read" button.
  - No single or bulk delete.
  - No type filtering.
  - Click row marks read but does not navigate.
  - Strips all non-order payload fields.

---

## 10. Design System Analysis

| UI Element | Existing Implementation | Issues & Deficiencies | Recommendation |
| :--- | :--- | :--- | :--- |
| **Color Tokens** | Mixed CSS vars (`--color-primary`), Tailwind colors (`slate-*`, `stone-*`, `lime-*`), and raw hex (`#f6f8f2`, `#f7f9f4`) | Lack of a unified palette. Layout is Slate, Dashboard is Stone, Detail pages use custom hex shades. | Standardize on Tailwind's semantic slate/zinc palette + CSS primary variable. |
| **Buttons** | Multiple implementations: `PrimaryButton.jsx`, `SecondaryButton.jsx`, `DangerButton.jsx`, `ui/button.jsx`, and custom inline buttons | Fragmentation: `AdminHeader` uses raw buttons, `ProductForm` uses inline styling, `AdminConfirmDialog` uses Breeze buttons. | Unify on a single button component library (e.g. CVA-based `ui/button.jsx`). |
| **Tables** | Inline `<table>` tags across `Orders/Index`, `Products/Index`, `Categories/Index`, `Customers/Index` | No sticky headers, missing row hover transitions in some views, no sortable header triggers, no column density toggles. | Create a reusable `AdminTable`, `AdminTableHeader`, `AdminTableRow` component set. |
| **Status Badges** | `AdminStatusBadge.jsx` vs `STATUS_COLORS` in `Dashboard.jsx` | `AdminStatusBadge` is missing `processing`, `out_for_delivery`, and `returned` (falls back to gray). Dashboard uses different classes. | Consolidate all order and payment status styling into a single canonical badge component. |
| **Alerts & Toasts** | Static banner alerts in `AdminLayout.jsx` (`flash.success` / `flash.error`) | No floating toast system; no auto-dismissal; alerts push page content down. | Implement a modern toast notification system (e.g., Sonner or Headless Toast) for non-blocking feedback. |
| **Modal / Dialogs** | `Modal.jsx` + `AdminConfirmDialog.jsx` | Functional, but lacks transition variety and keyboard escape traps in some custom modals. | Keep `AdminConfirmDialog` as standard and use Headless UI Dialog consistently. |
| **Empty States** | `AdminEmptyState.jsx` | Clean, but uses generic icon without module-specific illustrations or direct action links. | Enhance `AdminEmptyState` to accept primary action buttons (e.g., "Créer un produit"). |

---

## 11. Performance Findings

### [P2] Inefficient Shared Props in Middleware on Every Request
- **File:** [HandleInertiaRequests.php](file:///d:/BOUSSQ%20youssef/landingPage-Gym/app/Http/Middleware/HandleInertiaRequests.php#L48-L93)
- **Class / Method:** `HandleInertiaRequests::share()`
- **Description:** On **every single Inertia request** (including all Admin routes), the middleware executes:
  1. `app(CartSynchronizer::class)->synchronize()`: Loads session cart items, verifies database product prices and stock, adjusts quantities, and saves session.
  2. `Category::with('children.children')->whereNull('parent_id')->orderBy('name', 'asc')->get()`: Deep query of the entire storefront category tree.
  3. `app(SettingService::class)->appearance()`: Database query on the `settings` table.
- **Root Cause:** Global shared props configured for the storefront are applied indiscriminately to all admin routes.
- **Business Impact:** Every admin click (e.g., viewing an order, navigating products, updating settings) executes unnecessary cart synchronization and storefront category fetching, adding 30–60ms of database latency per request.
- **Recommended Fix:** Scope cart synchronization and storefront category sharing to storefront routes (`!$request->is('admin*')`).

### [P2] Query Burst on Admin Dashboard Analytics
- **File:** [DashboardAnalytics.php](file:///d:/BOUSSQ%20youssef/landingPage-Gym/app/Services/Admin/DashboardAnalytics.php#L18-L65)
- **Class / Method:** `DashboardAnalytics::build()`
- **Description:** Loading the dashboard triggers 15–20 aggregate database queries in a single request:
  - Current period stats (orders count, revenue sum, paid orders, pending orders, cancelled orders, distinct users)
  - Previous period stats (all the above repeated for comparative percentage changes)
  - Category-filtered item revenue sum
  - Category-filtered units sold sum
  - Daily trend aggregation query
  - Category-filtered daily trend join query
  - Top products query with product, primaryImage, and categories eager loading
  - Low stock products query
  - Total products count query
  - Low stock products count query
- **Business Impact:** High CPU and I/O load on MySQL under concurrent admin usage.
- **Recommended Fix:** Cache analytics calculations with tagged keys (e.g., `admin_dashboard_stats_{start}_{end}`) invalidated upon order status transitions or payment webhooks.

### [P2] Redundant Queries in Customer Details
- **File:** [CustomerController.php](file:///d:/BOUSSQ%20youssef/landingPage-Gym/app/Http/Controllers/Admin/CustomerController.php#L68-L87)
- **Class / Method:** `CustomerController::show()`
- **Description:** After executing `$orders = $user->orders()->latest()->limit(50)->get()`, lines 84–86 perform three separate database roundtrips:
  ```php
  'orders_count' => $user->orders()->count(),
  'total_spent' => (float) $paidOrders->sum('total_amount'),
  'last_order_at' => $user->orders()->latest()->value('created_at'),
  ```
- **Recommended Fix:** Combine these metrics into a single query using `selectRaw('COUNT(*) as orders_count, SUM(...) as total_spent, MAX(created_at) as last_order_at')`.

---

## 12. Security Findings

### [P0] Critical Customer Order Viewing Lockout on Account Creation
- **File:** [OrderPolicy.php](file:///d:/BOUSSQ%20youssef/landingPage-Gym/app/Policies/OrderPolicy.php#L25-L35) and [CheckoutController.php](file:///d:/BOUSSQ%20youssef/landingPage-Gym/app/Http/Controllers/CheckoutController.php#L188-L199)
- **Description:** Orders placed by guests have `user_id = null` and a signed `guest_token`. If a customer creates an account or logs in after checkout:
  ```php
  $identity = CustomerIdentity::resolve(request());
  if ($identity->isAuthenticated()) {
      return $identity->userId() === $order->user_id; // null === 1 -> FALSE (403)
  }
  ```
  `CheckoutController::success()` executes the exact same check:
  ```php
  if (auth()->check()) {
      if ($order->user_id !== auth()->id()) {
          abort(403);
      }
  }
  ```
- **Security & Functional Impact:** A legitimate customer who just paid for an order and subsequently registers an account is blocked with an HTTP 403 error from viewing their order summary and order tracking page.
- **Recommended Fix:** Allow viewing if `$identity->isAuthenticated() && ($order->user_id === $identity->userId() || ($order->user_id === null && $order->guest_token === request()->cookie('guest_token')))`. When a user registers after checkout, attach the guest order to their new account (`$order->update(['user_id' => $user->id])`).

### [P2] Mass Assignment Exposure on User Role
- **File:** [User.php](file:///d:/BOUSSQ%20youssef/landingPage-Gym/app/Models/User.php#L14)
- **Attribute:** `#[Fillable(['name', 'email', 'password', 'role'])]`
- **Description:** The `'role'` attribute is listed in the `$fillable` array. While `RegisteredUserController` currently specifies fields explicitly, any future controller using `$request->validated()` with an un-scoped form request could allow users to self-promote to `role = 'admin'`.
- **Recommended Fix:** Remove `'role'` from `$fillable` and assign it explicitly using `$user->role = 'admin'` or via a protected administrative service.

---

## 13. Bugs and Functional Problems

### [P0] Missing `cancel` Method in `CheckoutController`
- **File:** [CheckoutController.php](file:///d:/BOUSSQ%20youssef/landingPage-Gym/app/Http/Controllers/CheckoutController.php) & [web.php](file:///d:/BOUSSQ%20youssef/landingPage-Gym/routes/web.php#L78) & [StripeCheckoutService.php](file:///d:/BOUSSQ%20youssef/landingPage-Gym/app/Services/Stripe/StripeCheckoutService.php#L46)
- **Root Cause:** Route `Route::get('/checkout/cancel/{order}', [CheckoutController::class, 'cancel'])` points to a method that was never created in `CheckoutController`.
- **Reproduction Scenario:**
  1. Customer selects Stripe at checkout.
  2. Customer is redirected to Stripe Checkout page.
  3. Customer clicks "Cancel and return to Fit Youness".
  4. Application throws 500 `BadMethodCallException: Method App\Http\Controllers\CheckoutController::cancel does not exist`.
- **Recommended Fix:** Add the `cancel` method to `CheckoutController`:
  ```php
  public function cancel(Request $request, Order $order)
  {
      return redirect()->route('checkout.index')->with('error', 'Le paiement a été annulé.');
  }
  ```

### [P0] Missing Route for Stripe Polling Status
- **File:** [Success.jsx](file:///d:/BOUSSQ%20youssef/landingPage-Gym/resources/js/Pages/Store/Checkout/Success.jsx#L24-L34) & [CheckoutController.php](file:///d:/BOUSSQ%20youssef/landingPage-Gym/app/Http/Controllers/CheckoutController.php#L302-L328)
- **Root Cause:** The `status()` method exists in `CheckoutController.php`, and `Success.jsx` polls `/checkout/success/${order.id}/status`, but no route is registered in `routes/web.php`.
- **Reproduction Scenario:**
  1. Complete a Stripe checkout.
  2. If the webhook has not finished processing when customer is redirected back, `paymentPending = true`.
  3. `Success.jsx` polls `/checkout/success/{id}/status`.
  4. Polling returns 404 Not Found every second for 30 seconds.
  5. Page stays on the infinite spinner forever.
- **Recommended Fix:** Register the route in `routes/web.php`:
  ```php
  Route::get('/checkout/success/{order}/status', [CheckoutController::class, 'status'])->name('checkout.status');
  ```

### [P1] Broken Order Tracking Stepper on Customer Order Show
- **File:** [Show.jsx](file:///d:/BOUSSQ%20youssef/landingPage-Gym/resources/js/Pages/Store/Orders/Show.jsx#L34-L42)
- **Root Cause:** `orderStatuses` array is defined as `['created', 'confirmed', 'shipped', 'delivered']`. `OrderStatus` enum values are `pending`, `paid`, `confirmed`, `processing`, `shipped`, `out_for_delivery`, `delivered`, `returned`, `cancelled`. Orders with `pending` or `paid` status return `-1` for `indexOf`, marking all steps as "upcoming".
- **Recommended Fix:** Update the stepper mapping to recognize `pending`, `paid`, and `processing`:
  ```javascript
  const stepMap = {
      pending: 0,
      paid: 0,
      confirmed: 1,
      processing: 1,
      shipped: 2,
      out_for_delivery: 2,
      delivered: 3,
  };
  ```

---

## 14. Duplicated Code and Technical Debt

| Item | Location | Issue | Recommended Resolution |
| :--- | :--- | :--- | :--- |
| **Empty Model File** | `app/Models/Product_images.php` | 0 bytes empty file. Actual model is `app/Models/ProductImage.php`. | Delete `Product_images.php`. |
| **Backup File in Repo** | `resources/js/Pages/Admin/Dashboard.jsx.bak` | 13.5 KB legacy backup file left in production source tree. | Delete `Dashboard.jsx.bak`. |
| **Dead Settings View** | `resources/js/Pages/Admin/Settings.jsx` | 1.6 KB orphaned component. Active view is `Admin/Settings/Index.jsx`. | Delete `Settings.jsx`. |
| **Dead Controller** | `app/Http/Controllers/Admin/SettingsController.php` | 21-line controller superseded by `SettingController.php`. | Delete `SettingsController.php`. |
| **Duplicate Provider** | `resources/js/Components/Appearance.jsx` and `AppearanceProvider.jsx` | Exact duplicate 844-byte files defining the same `AppearanceProvider`. | Delete `Appearance.jsx` and keep `AppearanceProvider.jsx`. |
| **Misspelled Directory** | `resources/js/Components/Nafication` | Contains `Navbar.jsx`. Misspelled folder name. | Consolidate or delete. |
| **Duplicated Slug Logic** | `ProductController.php` and `CategoryController.php` | Identical private `uniqueSlug()` implementation in both controllers. | Extract to `App\Support\SlugGenerator` helper or Eloquent Sluggable trait. |
| **Orphaned Method** | `CheckoutController.php:255` (`clearCartAfterSuccess`) | Dead method with no matching route. | Remove method. |
| **Sidebar Route Leak** | `AdminSidebar.jsx:66` | `sections[2]` (Marketing) triggers `websiteOpen` collapse state. | Remove `sections[2]` from `websiteOpen` logic. |

---

## 15. Missing Features

1. **Admin Store Configuration:**
   - Currency symbol and position configuration.
   - Dynamic low-stock threshold setting (currently hardcoded to 10 in `config/store.php`).
   - Admin notification email setting.
   - Stripe Live/Sandbox API key and webhook secret management.
   - Free shipping threshold and standard delivery fees.
2. **Notification Features:**
   - Low stock and out of stock administrative notifications.
   - Customer welcome and account creation notifications.
   - Customer email notification on admin review reply.
   - Administrative notification for customer returns and order cancellations.
   - "Mark all as read" in Admin Notifications index.
   - Real-time notification updates (Laravel Reverb / WebSockets).
3. **Admin Usability Features:**
   - Table column sorting on Orders, Products, and Customers.
   - CSV / Excel export for Orders and Customers.
   - Search functionality in Categories.
   - Customer management (view/edit profile, ban user, reset password).
   - Guest customer overview in Customers module.

---

## 16. Prioritized Recommendations

### Summary Table

| ID | Issue | Module | Severity | File | Recommended Fix |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **BUG-01** | Stripe cancel route calls non-existent `cancel` method | Checkout | **P0** | `app/Http/Controllers/CheckoutController.php` | Add `cancel()` method to handle Stripe redirection |
| **BUG-02** | Polling status route missing for Stripe confirmation | Checkout | **P0** | `routes/web.php` | Add `Route::get('/checkout/success/{order}/status')` |
| **BUG-03** | Logged-in customer 403 lockout on guest orders | Orders | **P0** | `app/Policies/OrderPolicy.php` | Check cookie token fallback and link order on registration |
| **BUG-04** | Notification ID collision in `BuildsOrderNotificationData` | Notifications | **P1** | `app/Notifications/Concerns/BuildsOrderNotificationData.php` | Remove hardcoded order ID; generate unique notification UUID |
| **BUG-05** | Notification payload stripped for non-order notifications | Notifications | **P1** | `app/Http/Controllers/Admin/NotificationController.php` | Pass full payload data and support polymorphic redirect |
| **BUG-06** | Order tracking stepper broken for pending/paid statuses | Storefront | **P1** | `resources/js/Pages/Store/Orders/Show.jsx` | Align stepper status keys with `OrderStatus` enum values |
| **BUG-07** | Duplicate conflicting notifications on payment failure | Notifications | **P1** | `app/Services/Orders/OrderPaymentService.php` | Prevent `OrderCancelled` event when status is `FAILED` |
| **NOTIF-01** | Order notification listeners run synchronously | Notifications | **P1** | `app/Listeners/SendOrder*Notification.php` | Add `implements ShouldQueue` to listeners |
| **NOTIF-02** | Missing notifications for low stock, reviews, replies | Notifications | **P2** | `app/Notifications/` | Create `LowStockNotification`, `ReviewReplyNotification` |
| **NOTIF-03** | Guest notifications stored in cache instead of DB | Notifications | **P2** | `app/Support/NotificationService.php` | Unify notification storage using database table |
| **NOTIF-04** | No "Mark all read" or delete in Admin Notifications | Notifications | **P2** | `resources/js/Pages/Admin/Notifications/Index.jsx` | Add bulk read, delete, and filter controls |
| **UIUX-01** | Inconsistent French/English "Franglais" language | Admin UI | **P2** | All `resources/js/Pages/Admin/` views | Standardize on French across all admin modules |
| **UIUX-02** | Fragmented color tokens and styles (Slate vs Stone vs Hex) | Design System | **P2** | `AdminLayout.jsx`, `Dashboard.jsx`, `Show.jsx` | Unify layout and components using standard Slate palette |
| **UIUX-03** | Monolithic Dashboard component (923 lines, 59.5 KB) | Dashboard | **P2** | `resources/js/Pages/Admin/Dashboard.jsx` | Break down into modular widget components |
| **UIUX-04** | Missing column sorting & search in Categories | Admin UI | **P2** | `Orders/Index.jsx`, `Categories/Index.jsx` | Add sortable headers and category search bar |
| **UIUX-05** | Settings module only manages 4 colors | Settings | **P2** | `Admin/Settings/Index.jsx` | Add Store, Shipping, Threshold, and Email settings |
| **PERF-01** | Cart sync and categories fetched on every admin request | Performance | **P2** | `app/Http/Middleware/HandleInertiaRequests.php` | Exclude cart sync and storefront props on admin routes |
| **PERF-02** | 15–20 aggregate queries on dashboard visit | Performance | **P2** | `app/Services/Admin/DashboardAnalytics.php` | Implement tagged caching for dashboard analytics |
| **DEBT-01** | Orphaned and duplicate files in repository | Tech Debt | **P3** | Root / Resources / App | Remove `.bak`, empty models, and duplicate providers |

---

## 17. Implementation Roadmap

```mermaid
flowchart LR
    Phase1["Phase 1: Critical Bug Fixes (P0)"] --> Phase2["Phase 2: Notification System Reliability (P1)"]
    Phase2 --> Phase3["Phase 3: Admin UI/UX Modernization (P2)"]
    Phase3 --> Phase4["Phase 4: Performance & Optimization (P2)"]
    Phase4 --> Phase5["Phase 5: Automated Testing & QA (P2)"]
```

### Phase 1: Critical Bug Fixes (P0)
- **Step 1.1:** Add `cancel()` method to `CheckoutController.php` to prevent 500 error on Stripe cancellation.
- **Step 1.2:** Add `/checkout/success/{order}/status` route to `routes/web.php` to fix Stripe payment polling.
- **Step 1.3:** Fix `OrderPolicy::view` and `CheckoutController::success` to recognize guest tokens for newly authenticated users and link guest orders to registered accounts.

### Phase 2: Notification System Reliability (P1)
- **Step 2.1:** Fix `BuildsOrderNotificationData.php` to remove hardcoded order IDs and assign unique UUIDs.
- **Step 2.2:** Add `implements ShouldQueue` to all synchronous notification listeners.
- **Step 2.3:** Update `Admin\NotificationController::index` and `HandleInertiaRequests::share` to preserve complete notification data payloads.
- **Step 2.4:** Update `NotificationItem.jsx` to dynamically route based on `notification.type`.
- **Step 2.5:** Fix `OrderPaymentService::markFailed` to prevent duplicate conflicting notifications on payment failure.
- **Step 2.6:** Fix `Store/Orders/Show.jsx` stepper mapping to support `pending`, `paid`, and `processing` statuses.

### Phase 3: Admin UI/UX Modernization (P2)
- **Step 3.1:** Unify admin language to French across all modules (Orders, Products, Categories, Customers, Notifications).
- **Step 3.2:** Refactor `resources/js/Pages/Admin/Dashboard.jsx` into modular components.
- **Step 3.3:** Unify color tokens to standard Slate palette across Dashboard, Order Show, and Settings.
- **Step 3.4:** Add "Mark all as read" button and filter tabs to Admin Notifications index.
- **Step 3.5:** Expand Admin Settings to include Store, Shipping, and Email configuration tabs.
- **Step 3.6:** Add search bar to Categories module and sortable column headers to Orders and Customers.

### Phase 4: Performance & Optimization (P2 & P3)
- **Step 4.1:** Optimize `HandleInertiaRequests.php` to bypass CartSynchronizer and storefront category tree loading on `admin*` routes.
- **Step 4.2:** Add composite database index on `notifications(notifiable_type, notifiable_id, read_at)`.
- **Step 4.3:** Add query caching for `DashboardAnalytics.php`.
- **Step 4.4:** Consolidate multiple aggregate queries in `CustomerController::show` and `ProductReviewController::index`.
- **Step 4.5:** Delete dead repository files (`Dashboard.jsx.bak`, `Product_images.php`, `SettingsController.php`, `Appearance.jsx`, `Nafication/`).

### Phase 5: Testing & Quality Assurance
- **Step 5.1:** Author feature tests for notification dispatches across all order status transitions.
- **Step 5.2:** Author tests for guest checkout, Stripe webhook processing, and post-checkout user registration.
- **Step 5.3:** Author tests for admin moderation and status transitions.

---

## 18. Testing Strategy

### Automated Test Specifications to Add

```
tests/
├── Feature/
│   ├── Checkout/
│   │   ├── StripeCheckoutCancelTest.php      # Asserts cancel() redirects gracefully
│   │   ├── StripePollingStatusTest.php       # Asserts status() returns JSON with correct payment status
│   │   └── GuestOrderClaimTest.php           # Asserts customer can view order after registering
│   ├── Notifications/
│   │   ├── OrderNotificationQueueTest.php    # Asserts notification listeners are pushed to queue
│   │   ├── NotificationPayloadTest.php       # Asserts review notifications retain all metadata
│   │   └── GuestNotificationTest.php         # Asserts guest notifications have unique UUIDs
│   └── Admin/
│       ├── DashboardAnalyticsTest.php        # Asserts accurate stats and low stock calculations
│       └── OrderStatusTransitionTest.php     # Asserts correct event dispatches and stock adjustments
```

### Manual QA Verification Checklist
1. **Stripe Cancellation:** Initiate Stripe checkout, click cancel on Stripe page -> verify graceful return to checkout with flash message.
2. **Stripe Confirmation:** Simulate webhook delay -> verify polling route returns JSON and page auto-reloads to confirmed order.
3. **Guest to User Flow:** Place order as guest, copy URL, register new account on same browser, revisit URL -> verify order is visible (no 403).
4. **Notification Click:** Submit product review -> verify admin notification displays reviewer name and navigates to review moderation.
5. **Customer Stepper:** View newly placed cash order -> verify "Commande reçue" step is highlighted as active.

