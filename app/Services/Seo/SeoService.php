<?php

namespace App\Services\Seo;

use Illuminate\Http\Request;
use Illuminate\Support\Str;

class SeoService
{
    private const SITE_NAME = 'Fit Youness';

    /**
     * Build technical SEO, Open Graph, Twitter Card, preload, and JSON-LD metadata
     * for the current Inertia server-rendered response.
     */
    public function forPage(array $page, Request $request): array
    {
        $component = (string) ($page['component'] ?? '');
        $props     = is_array($page['props'] ?? null) ? $page['props'] : [];

        $siteUrl      = rtrim((string) config('app.url', url('/')), '/');
        $defaultImage = asset('images/2.webp');

        $title       = self::SITE_NAME . ' — Coaching Fitness Personnalisé & Boutique Sportive';
        $description = 'Transformez votre physique avec Fit Youness : coaching sportif personnalisé, programmes de nutrition, suppléments et équipements fitness au Maroc.';
        $robots      = 'index, follow';
        $canonical   = $this->resolveCanonical($request, $component, $props);
        $ogType      = 'website';
        $ogImage     = $defaultImage;
        $preloadImg  = null;
        $jsonLd      = [];

        if ($component === 'Welcome') {
            $heroImg = $props['heroConfig']['coachImage'] ?? $defaultImage;
            $preloadImg = $heroImg;
            $ogImage    = $heroImg;
            $jsonLd[]   = $this->organizationSchema($siteUrl, $defaultImage);
            $jsonLd[]   = $this->websiteSchema($siteUrl);
        } elseif ($component === 'Store/Index') {
            $selected = $props['selectedCategory'] ?? null;
            if ($selected) {
                $catName     = Str::headline(str_replace('-', ' ', (string) $selected));
                $title       = "{$catName} — Boutique " . self::SITE_NAME;
                $description = "Découvrez notre sélection {$catName} sur la boutique " . self::SITE_NAME . " : qualité premium, livraison rapide partout au Maroc.";
            } else {
                $title       = 'Boutique Sportive, Suppléments & Programmes — ' . self::SITE_NAME;
                $description = 'Commandez vos protéines, créatine, accessoires de musculation et programmes digitaux sur la boutique officielle Fit Youness.';
                $preloadImg  = $this->resolveStoreLcpImage($props);
            }

            $jsonLd[] = [
                '@context'    => 'https://schema.org',
                '@type'       => 'CollectionPage',
                'name'        => $title,
                'description' => $description,
                'url'         => $canonical,
                'isPartOf'    => ['@id' => $siteUrl . '/#website'],
            ];

            $crumbs = [
                ['name' => 'Accueil', 'url' => url('/')],
                ['name' => 'Boutique', 'url' => route('store.index')],
            ];
            if ($selected) {
                $crumbs[] = ['name' => Str::headline(str_replace('-', ' ', (string) $selected)), 'url' => $canonical];
            }
            $jsonLd[] = $this->breadcrumbSchema($crumbs);
        } elseif ($component === 'Store/Products/Show') {
            $product      = is_array($props['product'] ?? null) ? $props['product'] : [];
            $productTitle = trim((string) ($product['title'] ?? 'Produit'));
            $rawDesc      = strip_tags((string) ($product['description'] ?? ''));
            $cleanDesc    = trim(preg_replace('/\s+/', ' ', $rawDesc) ?: '');

            $title       = $productTitle . ' — ' . self::SITE_NAME;
            $description = $cleanDesc !== ''
                ? Str::limit($cleanDesc, 155, '...')
                : "Commandez {$productTitle} sur la boutique Fit Youness au meilleur prix avec livraison rapide ou téléchargement instantané.";
            $ogType = 'product';

            $primaryImg = $this->resolvePrimaryProductImage($product, $defaultImage);
            $ogImage    = $primaryImg;
            $preloadImg = $primaryImg;

            $jsonLd[] = $this->productSchema($product, $canonical, $primaryImg, $cleanDesc ?: $description);
            $jsonLd[] = $this->breadcrumbSchema($this->productBreadcrumbs($product, $canonical, $productTitle));
        } elseif (str_starts_with($component, 'Auth/')) {
            $robots = 'noindex, nofollow';
            if ($component === 'Auth/Login') {
                $title       = 'Connexion — ' . self::SITE_NAME;
                $description = 'Connectez-vous à votre espace client Fit Youness pour suivre vos commandes et accéder à vos programmes.';
            } elseif ($component === 'Auth/Register') {
                $title       = 'Créer un compte — ' . self::SITE_NAME;
                $description = 'Inscrivez-vous sur Fit Youness pour commander plus rapidement et retrouver tous vos téléchargements.';
            } else {
                $title       = 'Espace Compte — ' . self::SITE_NAME;
                $description = 'Gestion sécurisée de votre compte et mot de passe Fit Youness.';
            }
        } elseif ($this->isNoIndexComponent($component, $request)) {
            $robots      = 'noindex, nofollow';
            $description = 'Espace client et gestion sécurisée Fit Youness.';
        }

        return [
            'title'        => $title,
            'description'  => $description,
            'robots'       => $robots,
            'canonical'    => $canonical,
            'ogType'       => $ogType,
            'ogImage'      => $ogImage,
            'siteName'     => self::SITE_NAME,
            'preloadImage' => $preloadImg,
            'jsonLd'       => $jsonLd,
        ];
    }

    private function resolveCanonical(Request $request, string $component, array $props): string
    {
        if ($component === 'Store/Index') {
            $category = $props['selectedCategory'] ?? $request->query('category');
            return $category
                ? route('store.index', ['category' => $category])
                : route('store.index');
        }

        if ($component === 'Store/Products/Show' && !empty($props['product']['id'])) {
            return route('store.products.show', $props['product']['id']);
        }

        return $request->url();
    }

    private function isNoIndexComponent(string $component, Request $request): bool
    {
        if (str_starts_with($component, 'Admin/')
            || str_starts_with($component, 'Profile/')
            || str_starts_with($component, 'Store/Checkout/')
            || str_starts_with($component, 'Store/Orders/')
            || $component === 'Store/Cart/Index') {
            return true;
        }

        return $request->is('admin', 'admin/*', 'checkout', 'checkout/*', 'profile', 'profile/*', 'orders', 'orders/*', 'store/cart');
    }

    private function resolvePrimaryProductImage(array $product, string $fallback): string
    {
        $images = $product['images'] ?? [];
        if (!is_array($images) || count($images) === 0) {
            return $fallback;
        }

        foreach ($images as $img) {
            if (!empty($img['is_primary']) && !empty($img['url'])) {
                return (string) $img['url'];
            }
        }

        return (string) ($images[0]['url'] ?? $fallback);
    }

    private function resolveStoreLcpImage(array $props): ?string
    {
        $categories = $props['categories'] ?? [];
        if (!is_array($categories)) {
            return null;
        }

        foreach ($categories as $category) {
            foreach ($category['children'] ?? [] as $child) {
                foreach ($child['products'] ?? [] as $product) {
                    $img = $this->resolvePrimaryProductImage($product, '');
                    if ($img !== '') {
                        return $img;
                    }
                }
            }
        }

        return null;
    }

    private function organizationSchema(string $siteUrl, string $logoUrl): array
    {
        return [
            '@context'    => 'https://schema.org',
            '@type'       => 'Organization',
            '@id'         => $siteUrl . '/#organization',
            'name'        => self::SITE_NAME,
            'url'         => $siteUrl,
            'logo'        => $logoUrl,
            'description' => 'Coaching fitness personnalisé et boutique officielle Fit Youness au Maroc.',
        ];
    }

    private function websiteSchema(string $siteUrl): array
    {
        return [
            '@context'  => 'https://schema.org',
            '@type'     => 'WebSite',
            '@id'       => $siteUrl . '/#website',
            'name'      => self::SITE_NAME,
            'url'       => $siteUrl,
            'publisher' => ['@id' => $siteUrl . '/#organization'],
            'inLanguage'=> 'fr-FR',
        ];
    }

    private function productSchema(array $product, string $canonical, string $imageUrl, string $description): array
    {
        $price = $product['sale_price'] ?? $product['price'] ?? 0;
        $isDigital = (($product['type'] ?? '') === 'digital');
        $inStock = $isDigital
            || empty($product['manage_stock'])
            || (int) ($product['stock_quantity'] ?? 0) > 0;

        $schema = [
            '@context'    => 'https://schema.org',
            '@type'       => 'Product',
            'name'        => (string) ($product['title'] ?? 'Produit'),
            'description' => $description,
            'image'       => [$imageUrl],
            'brand'       => [
                '@type' => 'Brand',
                'name'  => self::SITE_NAME,
            ],
            'offers' => [
                '@type'         => 'Offer',
                'url'           => $canonical,
                'priceCurrency' => 'MAD',
                'price'         => number_format((float) $price, 2, '.', ''),
                'availability'  => $inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
                'itemCondition' => 'https://schema.org/NewCondition',
            ],
        ];

        $ratingsCount = (int) ($product['ratings_count'] ?? 0);
        $avgRating    = (float) ($product['average_rating'] ?? 0);
        if ($ratingsCount > 0 && $avgRating > 0) {
            $schema['aggregateRating'] = [
                '@type'       => 'AggregateRating',
                'ratingValue' => number_format($avgRating, 1, '.', ''),
                'reviewCount' => $ratingsCount,
                'bestRating'  => '5',
                'worstRating' => '1',
            ];
        }

        return $schema;
    }

    private function productBreadcrumbs(array $product, string $canonical, string $productTitle): array
    {
        $crumbs = [
            ['name' => 'Accueil', 'url' => url('/')],
            ['name' => 'Boutique', 'url' => route('store.index')],
        ];

        $category = $product['categories'][0] ?? null;
        if (is_array($category) && !empty($category['name']) && !empty($category['slug'])) {
            $crumbs[] = [
                'name' => (string) $category['name'],
                'url'  => route('store.index', ['category' => $category['slug']]),
            ];
        }

        $crumbs[] = [
            'name' => $productTitle,
            'url'  => $canonical,
        ];

        return $crumbs;
    }

    private function breadcrumbSchema(array $items): array
    {
        $listItems = [];
        foreach (array_values($items) as $index => $item) {
            $listItems[] = [
                '@type'    => 'ListItem',
                'position' => $index + 1,
                'name'     => $item['name'],
                'item'     => $item['url'],
            ];
        }

        return [
            '@context'        => 'https://schema.org',
            '@type'           => 'BreadcrumbList',
            'itemListElement' => $listItems,
        ];
    }
}
