<?php

namespace Tests\Feature;

use App\Enums\ProductType;
use App\Models\Category;
use App\Models\CategoryMedia;
use App\Models\Product;
use App\Models\ProductImage;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SeoOptimizationTest extends TestCase
{
    use RefreshDatabase;

    public function test_homepage_renders_technical_seo_json_ld_and_security_headers(): void
    {
        $response = $this->get('/');

        $response->assertStatus(200);
        $response->assertHeader('X-Content-Type-Options', 'nosniff');
        $response->assertHeader('X-Frame-Options', 'SAMEORIGIN');
        $response->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->assertHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

        $html = $response->getContent();
        $this->assertStringContainsString('<html lang="fr" dir="ltr">', $html);
        $this->assertStringContainsString('<meta name="description"', $html);
        $this->assertStringContainsString('<meta name="robots" content="index, follow">', $html);
        $this->assertStringContainsString('<link rel="canonical"', $html);
        $this->assertStringContainsString('property="og:title"', $html);
        $this->assertStringContainsString('application/ld+json', $html);
        $this->assertStringContainsString('"@type":"Organization"', $html);
        $this->assertStringContainsString('"@type":"WebSite"', $html);
    }

    public function test_login_page_sets_noindex_robots_meta(): void
    {
        $response = $this->get('/login');

        $response->assertStatus(200);
        $html = $response->getContent();
        $this->assertStringContainsString('<meta name="robots" content="noindex, nofollow">', $html);
    }

    public function test_store_and_product_detail_render_structured_data_and_related_products(): void
    {
        $category = Category::create([
            'name' => 'Suppléments',
            'slug' => 'supplements',
        ]);

        $product = Product::create([
            'title'       => 'Whey Isolate Pro',
            'slug'        => 'whey-isolate-pro',
            'description' => 'Protéine pure de haute qualité pour la récupération musculaire.',
            'type'        => ProductType::PHYSICAL->value,
            'price'       => 599.00,
            'manage_stock'=> true,
            'stock_quantity' => 10,
            'is_active'   => true,
        ]);
        $product->categories()->attach($category->id);

        $related = Product::create([
            'title'       => 'Créatine Monohydrate',
            'slug'        => 'creatine-monohydrate',
            'description' => 'Force et performance.',
            'type'        => ProductType::PHYSICAL->value,
            'price'       => 249.00,
            'manage_stock'=> true,
            'stock_quantity' => 5,
            'is_active'   => true,
        ]);
        $related->categories()->attach($category->id);

        $storeResp = $this->get('/store');
        $storeResp->assertStatus(200);
        $this->assertStringContainsString('"@type":"CollectionPage"', $storeResp->getContent());

        $productResp = $this->get(route('store.products.show', $product->id));
        $productResp->assertStatus(200);
        $html = $productResp->getContent();
        $this->assertStringContainsString('"@type":"Product"', $html);
        $this->assertStringContainsString('"@type":"BreadcrumbList"', $html);
        $this->assertStringContainsString('Whey Isolate Pro', $html);
        $this->assertStringContainsString('relatedProducts', $html);
    }

    public function test_sitemap_xml_contains_public_pages_categories_and_active_products(): void
    {
        $category = Category::create(['name' => 'Équipements', 'slug' => 'equipements']);
        $activeProduct = Product::create([
            'title' => 'Ceinture Force',
            'slug' => 'ceinture-force',
            'type' => ProductType::PHYSICAL->value,
            'price' => 300,
            'manage_stock' => false,
            'is_active' => true,
        ]);
        $inactiveProduct = Product::create([
            'title' => 'Produit Caché',
            'slug' => 'produit-cache',
            'type' => ProductType::PHYSICAL->value,
            'price' => 100,
            'manage_stock' => false,
            'is_active' => false,
        ]);

        $response = $this->get('/sitemap.xml');

        $response->assertStatus(200);
        $this->assertStringContainsString('application/xml', $response->headers->get('Content-Type'));
        $xml = $response->getContent();
        $this->assertStringContainsString(route('home'), $xml);
        $this->assertStringContainsString(route('store.index'), $xml);
        $this->assertStringContainsString('category=equipements', $xml);
        $this->assertStringContainsString(route('store.products.show', $activeProduct->id), $xml);
        $this->assertStringNotContainsString(route('store.products.show', $inactiveProduct->id), $xml);
    }

    public function test_missing_media_and_local_image_paths_resolve_safely_without_403_urls(): void
    {
        $localImg = new ProductImage(['path' => 'images/tran1.jpeg']);
        $this->assertStringEndsWith('/images/tran1.webp', $localImg->url);

        $missingImg = new ProductImage(['path' => 'products/missing/nonexistent.webp']);
        $this->assertStringEndsWith('/images/placeholder.webp', $missingImg->url);

        $missingVideo = new CategoryMedia(['type' => 'video', 'path' => 'categories/supplements/video.mp4']);
        $this->assertNull($missingVideo->url);

        $missingCatImg = new CategoryMedia(['type' => 'image', 'path' => 'categories/missing/cover.webp']);
        $this->assertStringEndsWith('/images/placeholder.webp', $missingCatImg->url);
    }
}
