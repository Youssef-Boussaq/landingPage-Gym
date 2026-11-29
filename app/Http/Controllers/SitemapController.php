<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Http\Response;

class SitemapController extends Controller
{
    public function index(): Response
    {
        $urls = [];

        $urls[] = [
            'loc'        => route('home'),
            'lastmod'    => now()->toAtomString(),
            'changefreq' => 'weekly',
            'priority'   => '1.0',
        ];

        $urls[] = [
            'loc'        => route('store.index'),
            'lastmod'    => now()->toAtomString(),
            'changefreq' => 'daily',
            'priority'   => '0.9',
        ];

        $categories = Category::query()
            ->whereNotNull('slug')
            ->orderBy('name')
            ->get(['slug', 'updated_at']);

        foreach ($categories as $category) {
            $urls[] = [
                'loc'        => route('store.index', ['category' => $category->slug]),
                'lastmod'    => ($category->updated_at ?? now())->toAtomString(),
                'changefreq' => 'weekly',
                'priority'   => '0.7',
            ];
        }

        $products = Product::query()
            ->where('is_active', true)
            ->orderByDesc('updated_at')
            ->get(['id', 'updated_at']);

        foreach ($products as $product) {
            $urls[] = [
                'loc'        => route('store.products.show', $product->id),
                'lastmod'    => ($product->updated_at ?? now())->toAtomString(),
                'changefreq' => 'weekly',
                'priority'   => '0.8',
            ];
        }

        $xml = view('sitemap', ['urls' => $urls])->render();

        return response($xml, 200, [
            'Content-Type'  => 'application/xml; charset=UTF-8',
            'Cache-Control' => 'public, max-age=3600',
        ]);
    }
}
