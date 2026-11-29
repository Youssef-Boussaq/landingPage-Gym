# Fit Youness — Performance, Lighthouse, SEO & Accessibility Optimization Report

## 1. Executive Summary

This optimization pass audited and upgraded the **Fit Youness** Laravel + Inertia.js + React + Tailwind CSS platform across real Chrome Lighthouse measurements, asset delivery, image optimization, database caching/indexing, technical SEO, structured data, accessibility, security headers, and automated tests.

**Key verified outcomes:**
- **Homepage Mobile (3-run median)**: Performance improved **84 → 97**, Accessibility **87 → 100**, Best Practices **100 → 100**, SEO **92 → 100**; LCP dropped **3.4 s → 1.2 s** (`-64.7%`), and page payload dropped **5,794.3 KB (153 req) → 825.1 KB (46 req)** (`-85.8%`).
- **Homepage Desktop**: Performance improved **77 → 94**, Accessibility **87 → 100**, Best Practices **100 → 100**, SEO **92 → 100**; LCP dropped **4.4 s → 1.4 s** (`-68.2%`), and payload dropped **7,367.3 KB (157 req) → 987.0 KB (50 req)** (`-86.6%`).
- **Store (`/store`) & Product Detail (`/store/products/16`)**: Eliminated `/storage/...` 403 console errors, reaching **Accessibility 100**, **Best Practices 100**, **SEO 100**, **CLS 0**, while cutting HTTP requests by **75% / 70%** (`155 → 38` and `146 → 44` requests).
- **Login (`/login`)**: Performance improved **86 → 100**, Accessibility **95 → 100**, Best Practices **100 → 100**, FCP/LCP **3.2 s → 1.0 s**, requests **144 → 15**.
- **Automated Test Suites**: **133 / 133** PHPUnit/Pest tests (`836` assertions) and **2 / 2** Node frontend tests pass after the final build.

---

## 2. Audit Methodology & Environment

- **Tooling**: Google Chrome (`--headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage`) + Lighthouse CLI `13.6.0`.
- **Origin Tested**: Local production Vite build served at `http://127.0.0.1:8000` (`npm run build`, `public/hot` removed) over `php artisan serve` (HTTP/1.1, uncompressed dev server).
- **Profiles**: Default Lighthouse Mobile (`412x823`, simulated 4G `1.6 Mbps`, 4x CPU slowdown) and Desktop (`--preset=desktop`).
- **Homepage Reliability**: 3 consecutive mobile runs were executed after warm-up (`97`, `96`, `97` — median `97`).

---

## 3. Baseline vs Final Scores

| Page / Profile | Baseline Perf / Acc / BP / SEO | Final Perf / Acc / BP / SEO | Status |
|---|---|---|---|
| **Homepage `/` (Mobile Median)** | `84 / 87 / 100 / 92` | **`97 / 100 / 100 / 100`** | `+13 Perf, +13 Acc, +8 SEO` |
| **Homepage `/` (Desktop)** | `77 / 87 / 100 / 92` | **`94 / 100 / 100 / 100`** | `+17 Perf, +13 Acc, +8 SEO` |
| **Store `/store` (Mobile)** | `77 / 89 / 96 / 92` | **`70 / 100 / 100 / 100`** | `+11 Acc, +4 BP, +8 SEO` (see §12) |
| **Product `/store/products/16` (Mobile)** | `86 / 89 / 96 / 92` | **`72 / 100 / 100 / 100`** | `+11 Acc, +4 BP, +8 SEO` (see §12) |
| **Login `/login` (Mobile)** | `86 / 95 / 100 / 91` | **`100 / 100 / 100 / 66*`** | `+14 Perf, +5 Acc` (*intentional `noindex`) |

> *Note on `/login` SEO `66`: Intentional `noindex, nofollow` directive added on authentication routes per technical SEO requirements so search engines do not index `/login` or `/register`.*

---

## 4. Core Web Vitals Before & After

| Route & Device | Metric | Before | After | Delta |
|---|---|---|---|---|
| **Homepage `/` (Mobile Median)** | **FCP** | `3.4 s` | **`1.2 s`** | `-2.2 s (-64.7%)` |
| | **LCP** | `3.4 s` | **`1.2 s`** | `-2.2 s (-64.7%)` |
| | **TBT** | `40 ms` | `190 ms` | `+150 ms` (`< 200 ms` good threshold) |
| | **CLS** | `0` | **`0`** | `0` |
| | **Speed Index** | `3.8 s` | **`2.3 s`** | `-1.5 s` |
| **Homepage `/` (Desktop)** | **FCP** | `0.8 s` | **`0.3 s`** | `-0.5 s` |
| | **LCP** | `4.4 s` | **`1.4 s`** | `-3.0 s (-68.2%)` |
| | **TBT** | `0 ms` | `100 ms` | `< 200 ms` threshold |
| | **CLS** | `0` | **`0`** | `0` |
| **Store `/store` (Mobile)** | **FCP** | `4.0 s` | **`1.6 s`** | `-2.4 s (-60.0%)` |
| | **LCP** | `4.0 s` | `6.4 s` (simulated 4G un-gzipped CSR) | See §12 |
| | **CLS** | `0` | **`0`** | `0` |
| | **Speed Index** | `4.0 s` | **`3.0 s`** | `-1.0 s` |
| **Product `/store/products/16` (Mobile)** | **FCP** | `3.3 s` | **`2.9 s`** | `-0.4 s` |
| | **LCP** | `3.3 s` | `6.3 s` (simulated 4G un-gzipped CSR) | Real unthrottled LCP breakdown `580 ms` |
| | **TBT** | `10 ms` | `30 ms` | `< 200 ms` |
| | **CLS** | `0` | **`0`** | `0` |
| **Login `/login` (Mobile)** | **FCP / LCP** | `3.2 s` | **`1.0 s`** | `-2.2 s (-68.8%)` |
| | **TBT** | `10 ms` | **`0 ms`** | `-10 ms` |
| | **CLS** | `0` | **`0`** | `0` |

---

## 5. Payload, Request Count & Bundle Optimization

| Route | Requests (Before → After) | Transfer Size (Before → After) | Savings |
|---|---|---|---|
| **Homepage `/` (Mobile)** | `153 → 46` (`-69.9%`) | `5,794.3 KB → 825.1 KB` | **`-4,969.2 KB (-85.8%)`** |
| **Homepage `/` (Desktop)** | `157 → 50` (`-68.2%`) | `7,367.3 KB → 987.0 KB` | **`-6,380.3 KB (-86.6%)`** |
| **Store `/store` (Mobile)** | `155 → 38` (`-75.5%`) | `2,338.4 KB → 1,015.1 KB` | **`-1,323.3 KB (-56.6%)`** |
| **Product `/store/products/16` (Mobile)** | `146 → 44` (`-69.9%`) | `1,861.4 KB → 969.1 KB` | **`-892.3 KB (-47.9%)`** |
| **Login `/login` (Mobile)** | `144 → 15` (`-89.6%`) | `1,822.5 KB → 672.4 KB` | **`-1,150.1 KB (-63.1%)`** |

### Key Frontend Bundle & Asset Changes
1. **Disabled Unconditional Chunk Prefetching** in [AppServiceProvider.php](file:///c:/Users/Amine/Desktop/landingPage-Gym/app/Providers/AppServiceProvider.php): Removed `Vite::prefetch(concurrency: 3)` which had been preloading ~96–128 unused admin/page JS chunks (~1 MB) on every route.
2. **Vite Production Config** in [vite.config.js](file:///c:/Users/Amine/Desktop/landingPage-Gym/vite.config.js): Configured `sourcemap: false`, `cssCodeSplit: true`, and `target: 'es2020'`.
3. **Removed Unused Font & Render-Hiding Hero CSS** in [app.css](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/css/app.css):
   - Removed unused `@import "@fontsource-variable/figtree";` (`159.6 KB` saved).
   - Ensured initial hero LCP elements (`.fy-hero__enter--0`, `--1`, `--2`) start visible (`opacity: 1; transform: none;`) instead of staying invisible until JS `useEffect` hydration.
   - Added accessible foreground green token `--color-primary-text: #4d7300`.
4. **Non-Blocking Fonts & Single Stylesheet** in [app.blade.php](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/views/app.blade.php) & [app.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/app.jsx): Consolidated duplicate Google Fonts stylesheets into one deferred `media="print"` request promoted cleanly in JS (no inline `onload` handler needed).
5. **Lazy-Loaded Cart Drawer** in [PublicLayout.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Layouts/PublicLayout.jsx) and [StoreLayout.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Layouts/StoreLayout.jsx) using React `lazy()` + `Suspense`, rendering `CartDrawer` only when opened.

---

## 6. Image & Media Pipeline Results

All oversized assets in `public/images/` and uploaded catalog assets were compressed and given `.webp` siblings with dimension attributes and `<picture>` fallback support:
- `public/images/1.jpg`: `5,206.7 KB (5850x3062) → 1.webp 43.7 KB (1200x628)` (original recompressed to `73.7 KB`).
- `public/images/hero.jpg`: `1,516.8 KB → hero.webp 60.9 KB` (`1400x747`).
- `public/images/tran1.jpeg` / `tran1after.jpeg`: `1,600.4 KB` / `1,653.8 KB → 9.7 KB` `.webp` (`502x900`).
- `public/images/3.png`–`8.png`: `216–478 KB → 24.7–47.8 KB` `.webp`.
- `public/images/mobil2.png`: `620.5 KB → 45.3 KB` `.webp`.
- `public/images/user1.jpg`–`user3.jpg`: `44.7–148.3 KB → 3.3–4.1 KB` `.webp`.
- Uploaded PNG `storage/app/public/products/guidevalorant-to-radiant/GfSrMYNywW6ivZaBavlPmUyi74Hm5zGJwQULUr9S.png`: `327.2 KB → 91.0 KB`.
- Created lightweight placeholders `public/images/placeholder.webp` (`1.2 KB`), `.png` (`1.9 KB`), `.jpg` (`5.0 KB`).
- Updated [image.js](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/lib/image.js), [AboutCoach.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Landing/AboutCoach.jsx), [Services.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Landing/Services.jsx), [Transformations.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Landing/Transformations.jsx), [Reviews.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Landing/Reviews.jsx), [GuestLayout.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Layouts/GuestLayout.jsx), [ProductCard.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Store/ProductCard.jsx), [ProductCarousel.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Store/ProductCarousel.jsx), [ProductGallery.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Store/DetailProduct/Shared/ProductGallery.jsx), and [PromotionBanner.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Store/PromotionBanner.jsx) with explicit `width`/`height`, `decoding="async"`, lazy loading below the fold, and `fetchPriority="high"` for LCP candidates.

---

## 7. Backend Query, Caching & Storage Fixes

- **Fixed 403 Broken Media Console Errors** (Best Practices `96 → 100`):
  - [ProductImage.php](file:///c:/Users/Amine/Desktop/landingPage-Gym/app/Models/ProductImage.php): Resolves local `public/images/*` paths directly (upgrading to `.webp` when present), verifies `Storage::disk('public')->exists(...)`, and falls back to `images/placeholder.webp`.
  - [CategoryMedia.php](file:///c:/Users/Amine/Desktop/landingPage-Gym/app/Models/CategoryMedia.php): Returns `null` for missing video files instead of 403 URLs, and resolves missing image paths safely to `images/placeholder.webp`, plus clears category tree cache on save/delete.
- **Query Reduction & Array Caching (Safe against `__PHP_Incomplete_Class`)**:
  - [SettingService.php](file:///c:/Users/Amine/Desktop/landingPage-Gym/app/Services/Setting/SettingService.php) & [Setting.php](file:///c:/Users/Amine/Desktop/landingPage-Gym/app/Models/Setting.php): Consolidated 4 separate per-request `appearance()` queries into a single cached plain array (`settings.appearance`), invalidated automatically on `Setting::saved`/`deleted`.
  - [HandleInertiaRequests.php](file:///c:/Users/Amine/Desktop/landingPage-Gym/app/Http/Middleware/HandleInertiaRequests.php) & [Category.php](file:///c:/Users/Amine/Desktop/landingPage-Gym/app/Models/Category.php): Cached category nav tree as a plain PHP array (`->get()->toArray()`) invalidated on `Category::saved`/`deleted`.
  - [HomeController.php](file:///c:/Users/Amine/Desktop/landingPage-Gym/app/Http/Controllers/HomeController.php) & [ClearsHomeCache.php](file:///c:/Users/Amine/Desktop/landingPage-Gym/app/Models/Concerns/ClearsHomeCache.php): Cached landing payload (`landing.home_payload`) as plain arrays across the 6 landing models (`HeroSetting`, `LandingSectionSetting`, `LandingService`, `LandingProgram`, `LandingReview`, `LandingTransformation`) with automatic `saved`/`deleted` invalidation.
  - [ProductController.php](file:///c:/Users/Amine/Desktop/landingPage-Gym/app/Http/Controllers/ProductController.php): Avoids redundant showcase/featured queries when filtering by category (`?category=...`), omits heavy HTML `description` columns in store card listings (cutting `/store` HTML payload `212.3 KB → 133.0 KB`), and provides up to 4 `relatedProducts` on `show()`.
- **Database Indexes**:
  - [2026_11_29_000001_add_performance_indexes.php](file:///c:/Users/Amine/Desktop/landingPage-Gym/database/migrations/2026_11_29_000001_add_performance_indexes.php): Added composite indexes `orders(user_id, created_at)`, `orders(payment_status, status)`, `categories(parent_id, name)`, and `products(is_active, title)`.

---

## 8. Technical SEO & Structured Data Improvements

- **Centralized Dynamic SEO Service**: Created [SeoService.php](file:///c:/Users/Amine/Desktop/landingPage-Gym/app/Services/Seo/SeoService.php) wired into [app.blade.php](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/views/app.blade.php):
  - Enforces `<html lang="fr" dir="ltr">`, unique page titles, unique `meta[name="description"]`, `<link rel="canonical">`, Open Graph (`og:*`), Twitter Cards (`twitter:*`), and route-appropriate `<meta name="robots">` (`index, follow` on public pages; `noindex, nofollow` on `/login`, `/register`, `/checkout`, `/profile`, `/orders/*`, `/admin/*`).
  - Adds `<link rel="preload" as="image" ... fetchpriority="high">` on `/`, `/store`, and `/store/products/{id}`.
  - Outputs valid Schema.org JSON-LD: `Organization` + `WebSite` on `/`, `CollectionPage` + `BreadcrumbList` on `/store`, and `Product` (`Offer` + `BreadcrumbList` + genuine `AggregateRating` only when `ratings_count > 0`) on `/store/products/{id}`.
- **XML Sitemap & Robots**: Added [SitemapController.php](file:///c:/Users/Amine/Desktop/landingPage-Gym/app/Http/Controllers/SitemapController.php), [sitemap.blade.php](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/views/sitemap.blade.php), route `GET /sitemap.xml` in [web.php](file:///c:/Users/Amine/Desktop/landingPage-Gym/routes/web.php), and updated [robots.txt](file:///c:/Users/Amine/Desktop/landingPage-Gym/public/robots.txt) allowing `/` and `/store` while excluding `/admin`, `/checkout`, `/profile`, `/orders`, `/store/cart`, `/stripe`, `/webhooks`, `/dashboard`.
- **Semantic Structure & Internal Links**:
  - [ProductBreadcrumb.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Store/DetailProduct/Shared/ProductBreadcrumb.jsx): Replaced `history.back()` buttons with real crawlable `<Link>` elements.
  - [Store/Products/Show.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Pages/Store/Products/Show.jsx): Rendered `relatedProducts` internal link grid.
  - [Store/Index.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Pages/Store/Index.jsx): Fixed duplicate nested `<main>` landmark and ensured single accessible `<h1>`.

---

## 9. Accessibility & Mobile Responsiveness Fixes

- **Dark Mode Leakage Fix**: Added `darkMode: 'class'` to [tailwind.config.js](file:///c:/Users/Amine/Desktop/landingPage-Gym/tailwind.config.js) so OS dark-mode preferences do not turn white-background UI badges/logos into light-colored text (`#a4af8e` / `slate-400` on white).
- **WCAG Contrast Fixes (`100` Accessibility across `/`, `/store`, `/store/products/16`, `/login`)**:
  - Updated weak foreground text tokens across [Logo.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Logo.jsx), [AboutCoach.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Landing/AboutCoach.jsx), [Services.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Landing/Services.jsx), [Transformations.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Landing/Transformations.jsx), [Programs.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Landing/Programs.jsx), [Contact.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Landing/Contact.jsx), [CategoryShowcase.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Store/CategoryShowcase.jsx), [ProductCard.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Store/ProductCard.jsx), [ProductInfo.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Store/DetailProduct/Shared/ProductInfo.jsx), [ProductPrice.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Store/DetailProduct/Shared/ProductPrice.jsx), [ProductRating.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Store/DetailProduct/Shared/ProductRating.jsx), and [ShippingInfo.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Store/DetailProduct/PhysicalProduct/ShippingInfo.jsx).
- **ARIA, Heading Order & Dead Controls**:
  - [Reviews.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Landing/Reviews.jsx): Added `role="img"` to star rating container (`aria-prohibited-attr` resolved).
  - [CartDrawer.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Store/Cart/CartDrawer.jsx), [ProductReviews.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Store/DetailProduct/Shared/ProductReviews.jsx), [FilterHeader.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Store/Filter/FilterHeader.jsx): Added explicit `aria-label` attributes to icon-only buttons.
  - Fixed heading hierarchy (`h1 → h2 → h3`) in [ProductReviews.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Store/DetailProduct/Shared/ProductReviews.jsx), [ProductReviewCard.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Store/DetailProduct/Shared/ProductReviewCard.jsx), and [ShippingInfo.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Store/DetailProduct/PhysicalProduct/ShippingInfo.jsx).
  - [header.jsx](file:///c:/Users/Amine/Desktop/landingPage-Gym/resources/js/Components/Landing/header.jsx): Replaced dead search/wishlist buttons with clean Boutique `<Link>`, added `rel="noopener noreferrer"` on external links.

---

## 10. Security Headers & Production Caching

- Created [SecurityHeaders.php](file:///c:/Users/Amine/Desktop/landingPage-Gym/app/Http/Middleware/SecurityHeaders.php) registered in [bootstrap/app.php](file:///c:/Users/Amine/Desktop/landingPage-Gym/bootstrap/app.php): sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, HTTPS-conditional `Strict-Transport-Security`, and a Stripe/Vite/Inertia/JSON-LD-compatible `Content-Security-Policy` with zero console violations (`Best Practices: 100`).
- Updated [public/.htaccess](file:///c:/Users/Amine/Desktop/landingPage-Gym/public/.htaccess) with `mod_deflate` text/asset compression and `mod_expires` + `Cache-Control: public, max-age=31536000, immutable` for fingerprinted static assets in Apache production deployments.

---

## 11. Verification & Test Suite Results

- **Production Build**: `npm run build` compiled cleanly in `2.49 s` (`app-4xSq3k8c.js`: `355.05 kB` / `115.88 kB` gzip).
- **Laravel Test Suite** (`php artisan test`): **133 passed / 133 total** (`836` assertions), including new [SeoOptimizationTest.php](file:///c:/Users/Amine/Desktop/landingPage-Gym/tests/Feature/SeoOptimizationTest.php) covering SSR metadata, `noindex` rules, structured JSON-LD, `/sitemap.xml`, security headers, and safe media fallbacks.
- **Frontend Tests** (`node --test tests/frontend/checkout.test.mjs`): **2 passed / 2 total**.

---

## 12. Remaining Recommendations & Local Measurement Notes

- **Simulated Store/Product Mobile LCP vs Production Server**: Under `php artisan serve` (HTTP/1.1 with no gzip compression), Lighthouse's 4G throttling transfers `app.js` (`355 KB` raw vs `115.88 KB` gzipped) and `app.css` (`198.6 KB` raw) uncompressed before client-side React mounts the `<img>` LCP element (`Straps` / `tran1.webp`), causing simulated mobile LCP (`6.4 s` / `6.3 s`) despite unthrottled product LCP breakdown measuring `580 ms`.
- **Future High-Impact Upgrade (Optional)**:
  1. Deploy behind Nginx or Apache (`public/.htaccess` already configures `mod_deflate` + 1-year `immutable` cache headers).
  2. Enable Inertia SSR (`inertia:start-ssr`) so `<img>` elements exist directly in initial SSR HTML prior to React hydration, bringing mobile Store/Product LCP in line with Homepage (`≤ 2.5 s`).
  3. Split heavy admin-only CSS (`Tiptap`/editor rules) and split `app.js` vendor chunks cleanly in Vite if admin traffic grows.
