# FIT YOUNESS Architecture

## Overview

FIT YOUNESS is a Laravel e-commerce application for fitness products and digital content. Laravel provides HTTP routing, authentication, validation, business services, persistence, queues, mail, payment integration, and carrier integration. React renders the customer storefront and administration screens through Inertia.js.

The application uses MySQL or MariaDB in local and production environments. The test suite can use an isolated SQLite database or an isolated MySQL schema. The frontend is built with Vite, React 18, Inertia.js, Tailwind CSS, and reusable UI components.

## System map

```mermaid
flowchart TD
    Browser[Customer or admin browser]
    Vite[Vite asset pipeline]
    Inertia[Inertia responses]
    Routes[Laravel routes]
    Controllers[HTTP controllers]
    Requests[Form requests and validation]
    Services[Application services]
    Models[Eloquent models]
    DB[(MySQL or MariaDB)]
    Queue[Laravel queue]
    Mail[Mail and notifications]
    Stripe[Stripe]
    Ameex[AMEEX]

    Browser --> Vite
    Browser --> Routes
    Routes --> Controllers
    Controllers --> Requests
    Controllers --> Services
    Services --> Models
    Models --> DB
    Services --> Queue
    Queue --> Mail
    Services --> Stripe
    Services --> Ameex
    Stripe --> Routes
    Ameex --> Routes
    Controllers --> Inertia
    Inertia --> Browser
```

## Application layers

### Entry points

- `public/index.php` boots Laravel for web requests.
- `artisan` provides CLI commands.
- `resources/js/app.jsx` boots the Inertia React application and lazy-loads page components.
- `vite.config.js` builds and serves frontend assets.

### Routing

- `routes/web.php` contains storefront, cart, checkout, order, notification, admin, Stripe webhook, and AMEEX webhook routes.
- `routes/auth.php` contains authentication and email-verification routes.
- `routes/console.php` contains console commands. Scheduled cleanup and reconciliation commands are not currently defined.
- `bootstrap/app.php` configures middleware aliases and webhook CSRF exclusions.

Important route groups include:

| Area | Main routes | Protection |
| --- | --- | --- |
| Storefront | `/`, `/store`, `/store/products/{id}` | Public |
| Cart | `/store/cart`, `/cart/add`, `/cart/update`, `/cart/remove` | Session-backed |
| Checkout | `/checkout`, `/checkout/buy-now`, success and cancel routes | Owner checks on order responses |
| Orders | `/orders/{order}` | Order policy and guest token checks |
| Admin | `/admin/*` | `auth` and `admin` middleware |
| Order CSV | `GET /admin/orders/export?period=7` | Administrator middleware |
| Downloads | `GET /orders/{order}/downloads/{item}` | Scoped order item, owner or permitted guest, paid Stripe order |
| Guest order access | `GET /orders/{order}/guest-access` | Expiring signed email link, guest order only |
| Stripe | `/stripe/webhook` | Stripe signature verification |
| AMEEX | `/webhooks/ameex` | AMEEX signature verification |

### HTTP controllers and requests

Controllers translate HTTP requests into application operations and Inertia page responses. Form request classes validate and normalize input before business services use it.

Key controllers include:

- `HomeController` for the landing page and published CMS content.
- `ProductController` for catalog and product details.
- `CartController` for session cart operations.
- `CheckoutController` for cart and Buy Now checkout flows.
- `OrderController` for customer order details.
- `StripeWebhookController` and `AmeexWebhookController` for external callbacks.
- `Admin/*Controller` classes for dashboard, products, categories, orders, customers, settings, reviews, promotions, and landing content.

Key request classes include `CheckoutRequest`, `AdminProductRequest`, `AdminOrderStatusRequest`, `StoreProductReviewRequest`, and profile and authentication requests.

## Domain services

### Catalog and cart

- `Product` stores product type, price, sale price, stock settings, descriptions, and publication state.
- `Category`, `ProductImage`, and `CategoryMedia` support catalog organization and media.
- `CartController` stores guest and authenticated cart lines in the session.
- `CartSynchronizer` and `CartCalculator` reconcile session lines with current product data.
- Server-side checkout calculations use current catalog prices and current sellable stock.

### Checkout and orders

The checkout flow is:

1. The browser requests cart or Buy Now checkout.
2. Laravel loads active AMEEX cities and current product information.
3. `CheckoutRequest` validates customer, shipping, checkout mode, and payment fields.
4. `CheckoutService` selects the cart source and resolves guest or authenticated identity.
5. `CartCalculator` recalculates prices, subtotal, shipping, and total.
6. `OrderCreator` creates the order and order items.
7. COD checkout reserves stock immediately.
8. Stripe checkout creates a Stripe session and records Stripe identifiers.
9. Success, cancellation, and polling endpoints authorize access using the order policy and guest token.

The server loads catalog records for both Cart and Buy Now. Any order containing a digital
item requires Stripe. Digital-only orders use no delivery details and no shipping fee.
Mixed orders request delivery details and calculate shipping using the physical subtotal.
Checkout persists the item type and the purchased version of each digital file. Checkout
attempts are keyed to their owner and request data so a provider connection failure can be retried.

Orders use `OrderStatus` for fulfillment state and `PaymentStatus` for payment state. `OrderStatusTransition` controls allowed fulfillment changes. `OrderPaymentService` handles Stripe payment success and failure. `OrderStockService` and `InventoryService` record stock changes and inventory movements.

### Payments

- `StripeCheckoutService` creates Checkout Sessions from server-calculated order items and shipping.
- `StripeWebhookController` verifies signed Stripe events and stores unique webhook records.
- `ProcessStripeWebhook` sends recorded events to the queue.
- `StripeWebhookService` routes supported Stripe events to payment handling.
- `StripeRefundService` handles refunds when a payment cannot be fulfilled.

Before recording payment, the application verifies the Stripe checkout session, payment
intent, paid status, currency and total in centimes. Fully refunded orders lose digital
download access. A digital-only order moves to delivered after confirmed payment. The
physical items in a mixed order retain their separate shipping lifecycle.

### Digital product files

- The `digital` filesystem disk stores PDF, ZIP and EPUB uploads under
  `storage/app/private/digital`. `DIGITAL_FILE_MAX_KB` sets the file limit.
- Replacing a file creates another version in `digital_deliverables`. An order item
  keeps its original file reference after product edits or unpublishing.
- The download controller streams attachments after validating ownership, item scope,
  payment status and private file availability. Links generated in the UI expire after
  30 minutes and can be refreshed by reopening the page.
- A guest payment confirmation email can grant order-scoped session access through a
  signed link valid for seven days. Payment status is checked again for each download.

### Shipping and AMEEX

- `AmeexClient` wraps authenticated AMEEX HTTP requests.
- `AmeexCityService` synchronizes the 600 local delivery-city records currently present in the local database.
- `AmeexShipmentService` creates shipments and builds carrier payloads.
- `AmeexWebhookService` validates AMEEX signatures, records shipment events, and maps carrier statuses to order statuses.
- `AmeexShipment` and `AmeexEvent` store local shipment state and carrier event history.

AMEEX shipment creation requires physical items and a confirmed payment for Stripe orders.
The carrier payload lists physical items. Digital items do not reserve, deduct or restore stock.

### Notifications and mail

Order and payment events dispatch notifications and queued mail listeners. Notification records support customer and admin views. `OrderMailer` sends customer and administrator order messages.

## Data model

The database is created through migrations in `database/migrations`.

Main relationships:

```mermaid
erDiagram
    USERS ||--o{ ORDERS : places
    ORDERS ||--|{ ORDER_ITEMS : contains
    PRODUCTS ||--o{ ORDER_ITEMS : appears_in
    PRODUCTS }o--o{ CATEGORIES : belongs_to
    PRODUCTS ||--o{ PRODUCT_IMAGES : has
    PRODUCTS ||--o{ PRODUCT_REVIEWS : receives
    PRODUCTS ||--o{ DIGITAL_DELIVERABLES : versions
    DIGITAL_DELIVERABLES o|--o{ ORDER_ITEMS : snapshots
    ORDERS ||--o| AMEEX_SHIPMENTS : ships_as
    AMEEX_SHIPMENTS ||--o{ AMEEX_EVENTS : records
    ORDERS ||--o{ INVENTORY_MOVEMENTS : creates
    ORDERS ||--o| ORDER_ATTRIBUTIONS : tracks
    STRIPE_WEBHOOK_EVENTS {
        string stripe_event_id UK
        string event_type
        string status
    }
```

Important tables include users, products, categories, product images, orders, order items, digital deliverables, order attributions, inventory movements, AMEEX cities, AMEEX shipments, AMEEX events, Stripe webhook events, notifications, promotions, reviews, settings, and landing-page CMS tables.

Migration `2026_11_29_000001_create_digital_deliverables_table.php` creates the
deliverable version table, adds the item type and version reference to order items,
and adds a unique nullable checkout key to orders.

## Frontend structure

The frontend is organized under `resources/js`.

- `Pages/` contains Inertia page components.
- `Layouts/` contains public, store, admin, and authentication layouts.
- `Components/Store/` contains catalog, cart, checkout, product, order, and navigation components.
- `Components/Landing/` contains landing-page sections.
- `Components/Admin/` contains admin-specific UI.
- `hooks/` contains reusable state and checkout behavior.
- `utils/` contains shared calculations such as shipping totals.
- `context/` contains shared cart and appearance state.
- `css/app.css` contains global styles and design tokens.

Page resolution is convention-based. An Inertia component name such as `Store/Checkout/Index` resolves to `resources/js/Pages/Store/Checkout/Index.jsx`.

## Authentication and authorization

Laravel authentication uses the standard user model and session guard. Admin access is enforced by the `admin` middleware. Order ownership is enforced through `OrderPolicy`, which supports authenticated owners, administrators, and guest tokens. CSRF protection covers normal web requests. Stripe and AMEEX webhook routes are exempt from CSRF because they authenticate with provider signatures.

Authentication falls back to `admin.dashboard` for administrators and `store.index` for
customers. A saved checkout destination survives login. Customer login clears intended
administration destinations. `/profile` shows the current customer's paginated orders
and purchased files, and hosts the information, password and deletion forms.

## Administration and export

The shared administration layout supplies the compact desktop sidebar, mobile drawer,
page title, breadcrumbs and account menu. The analytics page reports paid revenue and
paid physical and digital item quantities from persisted orders.

The export button streams one row per order. The CSV includes order creation dates in the
application timezone, selected customer contact fields, line-item descriptions and totals.
The 7-, 15- and 30-day ranges include today. A UTF-8 BOM preserves French headings.
Values that spreadsheet applications could read as formulas are escaped.

## Background work

Queued listeners handle mail and notifications. Stripe webhook processing is represented by `ProcessStripeWebhook`. Local tests use synchronous queues and array mail. Production-like operation should use a persistent queue worker, retry handling, and monitoring for failed webhook, mail, refund, and shipment jobs.

## Configuration and environments

Environment values are loaded from `.env` and represented in `.env.example`.

Important configuration groups include:

- Application URL, key, locale, and debug mode.
- MySQL or MariaDB connection settings.
- Session, cache, queue, and mail drivers.
- Stripe keys and webhook secret.
- AMEEX API endpoint, API ID, API key, and webhook secret.
- Filesystem and public media storage.

Never commit real provider credentials. Use isolated credentials and databases for automated tests.

## Testing architecture

- Pest and PHPUnit tests live under `tests/Feature` and `tests/Unit`.
- `tests/Pest.php` applies `RefreshDatabase` to feature tests.
- `phpunit.xml` defaults to an isolated in-memory SQLite database.
- MySQL verification can run against a separate disposable schema.
- `tests/frontend/checkout.test.mjs` covers frontend shipping arithmetic and rendered checkout-city behavior.
- Provider integrations should use signed fixtures and mocked HTTP clients.

Recommended verification layers are PHP syntax checks, focused Pest tests, the full Pest suite, frontend tests, Vite production builds, browser smoke tests, and `git diff --check`.

## Current operational notes

- The local `landingpage_gym` database currently contains 600 active AMEEX cities.
- The local app runs through Laravel at `http://127.0.0.1:8000`.
- Vite development assets run at `http://127.0.0.1:5173`.
- The feature branch is `feature/phase-1-checkout-shipping`.
- Checkout and admin regression tests have been verified on isolated MySQL.
- Stripe live transactions and AMEEX production behavior have not been exercised by automated tests.

## Run locally

Start XAMPP MySQL and configure `.env` with an existing local database. Run the following
commands in the project directory. Use a separate terminal for each long-running command.

```powershell
composer install
npm ci
php artisan migrate
php artisan serve --host=127.0.0.1 --port=8000
npm run dev -- --host 127.0.0.1
php artisan queue:work --timeout=60
```

Set `STRIPE_KEY` and `STRIPE_SECRET` to test-mode keys. Use the Stripe CLI for local
webhook forwarding and set `STRIPE_WEBHOOK_SECRET` to the signing secret it reports.

```powershell
stripe login
stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed,checkout.session.expired,charge.refunded --forward-to http://127.0.0.1:8000/stripe/webhook
```

Keep the queue worker active for webhook processing and queued messages. Restart workers
after code or credential changes. Set PHP's file and request size limits high enough for
the configured digital file limit plus the rest of the multipart product form.

For automated verification, use a dedicated test schema with mocked provider calls.

```powershell
php artisan test
node --test tests/frontend/checkout.test.mjs
npm run build
git diff --check
```

## Verification and handoff

The local XAMPP application database received the additive migration. Application tests
ran on the separate `landingpage_gym_phase2a_test_6b5f` schema with provider fixtures.
Chrome verified the login at 390 px and 1440 px, administrator redirection, the compact
and mobile admin navigation, all 15 admin navigation destinations, the mobile profile,
the 15-day CSV saved from the export dialog, and Stripe-only Buy Now for a digital product
at 390 px.

The final regression run passed 124 Pest tests with 772 assertions on MySQL.
The two frontend tests, Vite production build, PHP syntax and Git whitespace checks passed.

Manual checks against the running app:

1. Open `http://127.0.0.1:8000/login`. Sign in as a customer and as an
   administrator in separate sessions. Verify storefront and admin destinations and
   repeat sign-in from an intended checkout URL.
2. Open `/profile` as a customer. Verify profile edits, password changes,
   owned order history and download availability.
3. In the admin dashboard, choose **Exporter**, select each period and open the CSV.
   Compare its order references and totals with the database for that period.
4. Create a digital product with a PDF, ZIP or EPUB, then replace it. In Stripe test
   mode, purchase a digital item and a mixed cart. Confirm zero shipping for the
   digital-only purchase and a physical-only shipping subtotal for the mixed cart.
5. After the webhook worker confirms payment, download from the success screen and
   account. For a guest, open the signed order link from the confirmation email.
   In Stripe test mode, issue a full refund and confirm the download is unavailable.

The signed webhook, private files, order access and refunds were checked with automated
fixtures. A hosted Stripe test-mode transaction and delivery of real email still need
environment-level verification. Existing digital catalog entries without a private
file require a valid upload before purchase. The CSS build retains existing warnings
for directives compiled by the current Tailwind setup.

<details>
<summary>Created, modified and removed files</summary>

```text
 M .env.example
 M app/Enums/PaymentStatus.php
 M app/Http/Controllers/Admin/OrderController.php
 M app/Http/Controllers/Admin/ProductController.php
 M app/Http/Controllers/Admin/StorePromotionController.php
 M app/Http/Controllers/Auth/AuthenticatedSessionController.php
 M app/Http/Controllers/Auth/ConfirmablePasswordController.php
 M app/Http/Controllers/Auth/EmailVerificationNotificationController.php
 M app/Http/Controllers/Auth/EmailVerificationPromptController.php
 M app/Http/Controllers/Auth/RegisteredUserController.php
 M app/Http/Controllers/Auth/VerifyEmailController.php
 M app/Http/Controllers/CartController.php
 M app/Http/Controllers/CheckoutController.php
 M app/Http/Controllers/OrderController.php
 M app/Http/Controllers/ProductController.php
 M app/Http/Controllers/ProfileController.php
 M app/Http/Controllers/StripeWebhookController.php
 M app/Http/Middleware/EnsureGuestToken.php
 M app/Http/Requests/Admin/AdminProductRequest.php
 M app/Http/Requests/Admin/AdminOrderStatusRequest.php
 M app/Http/Requests/CheckoutRequest.php
 M app/Jobs/ProcessStripeWebhook.php
 M app/Mail/OrderEventMail.php
 M app/Models/Order.php
 M app/Models/OrderItem.php
 M app/Models/Product.php
 M app/Models/User.php
 M app/Policies/OrderPolicy.php
 M app/Services/Admin/DashboardAnalytics.php
 M app/Services/Ameex/AmeexShipmentService.php
 M app/Services/Cart/CartSynchronizer.php
 M app/Services/Checkout/CartCalculator.php
 M app/Services/Checkout/CheckoutService.php
 M app/Services/Checkout/OrderCreator.php
 M app/Services/Orders/InventoryService.php
 M app/Services/Orders/OrderPaymentService.php
 M app/Services/Orders/OrderStockService.php
 M app/Services/Stripe/StripeCheckoutService.php
 M app/Services/Stripe/StripeRefundService.php
 M app/Services/Stripe/StripeWebhookService.php
 M app/Support/AdminOrderPresenter.php
 M app/Support/OrderMailer.php
 M app/Support/OrderStatusTransition.php
 M bootstrap/app.php
 M config/filesystems.php
 M config/store.php
 M resources/js/Components/Admin/AdminHeader.jsx
 M resources/js/Components/Admin/AdminSidebar.jsx
 M resources/js/Components/Admin/AdminStatusBadge.jsx
 M resources/js/Components/Logo.jsx
 M resources/js/Components/Store/Cart/CartItem.jsx
 M resources/js/Components/Store/CategoryShowcase.jsx
 M resources/js/Components/Store/Cart/CartSummary.jsx
 M resources/js/Components/Store/Checkout/CheckoutForm.jsx
 M resources/js/Components/Store/Checkout/CheckoutSubmit.jsx
 M resources/js/Components/Store/Checkout/CustomerInformation.jsx
 M resources/js/Components/Store/Checkout/OrderSummary.jsx
 M resources/js/Components/Store/Checkout/PaymentMethod.jsx
 M resources/js/Components/Store/Checkout/ShippingInformation.jsx
 M resources/js/Components/Store/DetailProduct/DigitalProduct/DigitalProductDetails.jsx
 M resources/js/Components/Store/DetailProduct/DigitalProduct/DigitalProductActions.jsx
 M resources/js/Layouts/AdminLayout.jsx
 M resources/js/Layouts/AuthenticatedLayout.jsx
 M resources/js/Layouts/GuestLayout.jsx
 M resources/js/Pages/Admin/About/Edit.jsx
 M resources/js/Pages/Admin/Categories/CategoryForm.jsx
 M resources/js/Pages/Admin/Categories/Create.jsx
 M resources/js/Pages/Admin/Categories/Edit.jsx
 M resources/js/Pages/Admin/Categories/Index.jsx
 M resources/js/Pages/Admin/Categories/Show.jsx
 M resources/js/Pages/Admin/Customers/Index.jsx
 M resources/js/Pages/Admin/Customers/Show.jsx
 M resources/js/Pages/Admin/Dashboard.jsx
 M resources/js/Pages/Admin/Hero/Edit.jsx
 M resources/js/Pages/Admin/Notifications/Index.jsx
 M resources/js/Pages/Admin/Orders/Index.jsx
 M resources/js/Pages/Admin/Orders/Show.jsx
 M resources/js/Pages/Admin/ProductReviews/Index.jsx
 M resources/js/Pages/Admin/Products/Create.jsx
 M resources/js/Pages/Admin/Products/Edit.jsx
 M resources/js/Pages/Admin/Products/Index.jsx
 M resources/js/Pages/Admin/Products/ProductForm.jsx
 M resources/js/Pages/Admin/Products/Show.jsx
 M resources/js/Pages/Admin/Programs/Index.jsx
 M resources/js/Pages/Admin/Reviews/Index.jsx
 M resources/js/Pages/Admin/Services/Index.jsx
 M resources/js/Pages/Admin/Settings.jsx
 M resources/js/Pages/Admin/StorePromotions/Create.jsx
 M resources/js/Pages/Admin/StorePromotions/Edit.jsx
 M resources/js/Pages/Admin/StorePromotions/Index.jsx
 M resources/js/Pages/Admin/Transformations/Index.jsx
 M resources/js/Pages/Auth/ConfirmPassword.jsx
 M resources/js/Pages/Auth/ForgotPassword.jsx
 M resources/js/Pages/Auth/Login.jsx
 M resources/js/Pages/Auth/Register.jsx
 M resources/js/Pages/Auth/ResetPassword.jsx
 M resources/js/Pages/Auth/VerifyEmail.jsx
 D resources/js/Pages/Dashboard.jsx
 M resources/js/Pages/Profile/Edit.jsx
 M resources/js/Pages/Profile/Partials/DeleteUserForm.jsx
 M resources/js/Pages/Profile/Partials/UpdatePasswordForm.jsx
 M resources/js/Pages/Profile/Partials/UpdateProfileInformationForm.jsx
 M resources/js/Pages/Store/Checkout/Index.jsx
 M resources/js/Pages/Store/Checkout/Success.jsx
 M resources/js/Pages/Store/Orders/Show.jsx
 M resources/js/hooks/Store/Checkout/useCheckout.js
 M resources/views/emails/orders/payment-successful.blade.php
 M routes/web.php
 M tests/Feature/AdminDashboardTest.php
 M tests/Feature/Auth/AuthenticationTest.php
 M tests/Feature/Auth/EmailVerificationTest.php
 M tests/Feature/Auth/RegistrationTest.php
 M tests/Feature/Checkout/GuestOrderAccessTest.php
 M tests/Feature/ProfileTest.php
 M tests/frontend/checkout.test.mjs
ARCHITECTURE.md
app/Http/Controllers/Admin/OrderExportController.php
app/Http/Controllers/DigitalDownloadController.php
app/Models/DigitalDeliverable.php
app/Support/AuthRedirect.php
app/Support/DigitalDownloads.php
database/migrations/2026_11_29_000001_create_digital_deliverables_table.php
resources/js/Components/Admin/AdminTable.jsx
resources/js/Components/Admin/OrderExport.jsx
resources/js/Components/Admin/Orders/OrderTypeBadge.jsx
resources/js/Components/Admin/Product/DigitalFileField.jsx
resources/js/Components/Auth/AuthForm.jsx
resources/js/Components/Store/DownloadList.jsx
tests/Feature/Admin/DigitalProductTest.php
tests/Feature/Admin/OrderExportTest.php
tests/Feature/Checkout/DigitalCheckoutTest.php
tests/Feature/Checkout/DigitalDeliveryTest.php
```

</details>
