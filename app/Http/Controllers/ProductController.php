<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Product;
use App\Models\StorePromotion;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    public function index(Request $request): Response
    {
        $categorySlug = $request->query('category');
        $isCategoryFiltered = is_string($categorySlug) && $categorySlug !== '';
        $cardColumns = [
            'products.id',
            'products.title',
            'products.slug',
            'products.type',
            'products.price',
            'products.sale_price',
            'products.manage_stock',
            'products.stock_quantity',
            'products.is_active',
            'products.created_at',
        ];

        $categories = $isCategoryFiltered
            ? collect()
            : Category::query()
                ->whereNull('parent_id')
                ->with([
                    'media',
                    'children.products' => function ($query) use ($cardColumns) {
                        $query
                            ->select($cardColumns)
                            ->where('is_active', true)
                            ->with([
                                'images',
                                'categories',
                            ])
                            ->orderBy('title');
                    },
                ])
                ->orderBy('name')
                ->get();

        /*
        |--------------------------------------------------------------------------
        | Products
        |--------------------------------------------------------------------------
        |
        | /store
        |     → all active products
        |
        | /store?category=protein
        |     → products of Protein
        |
        | /store?category=supplements
        |     → products of all children of Supplements
        |
        */

        $withReviewStats = function ($query) {
            $query->withCount([
                'approvedReviews as reviews_count',
                'approvedRatings as ratings_count',
            ])->withAvg('approvedRatings as average_rating', 'rating');
        };

        $products = collect();

        if ($categorySlug) {
            $productsQuery = Product::query()
                ->select($cardColumns)
                ->where('is_active', true)
                ->with([
                    'categories',
                    'images',
                ]);
            $withReviewStats($productsQuery);

            $category = Category::query()
                ->with('children')
                ->where('slug', $categorySlug)
                ->firstOrFail();

            if ($category->parent_id === null) {
                $childIds = $category->children->pluck('id');

                $productsQuery->whereHas(
                    'categories',
                    function ($query) use ($childIds) {
                        $query->whereIn(
                            'categories.id',
                            $childIds
                        );
                    }
                );
            } else {
                $productsQuery->whereHas(
                    'categories',
                    function ($query) use ($category) {
                        $query->where(
                            'categories.id',
                            $category->id
                        );
                    }
                );
            }

            $products = $productsQuery
                ->orderBy('title')
                ->get();
        }

        if ($isCategoryFiltered) {
            $offers = collect();
            $bestSellers = collect();
            $trendingProducts = collect();
        } else {
            $offersQuery = Product::query()
                ->select($cardColumns)
                ->where('is_active', true)
                ->whereNotNull('sale_price')
                ->whereColumn('sale_price', '<', 'price')
                ->with([
                    'categories',
                    'images',
                ])
                ->orderBy('sale_price');
            $withReviewStats($offersQuery);
            $offers = $offersQuery->get();

            $bestSellersQuery = Product::query()
                ->select($cardColumns)
                ->where('is_active', true)
                ->with([
                    'categories',
                    'images',
                ])
                ->withSum('orderItems', 'quantity')
                ->orderByDesc('order_items_sum_quantity')
                ->take(10);
            $withReviewStats($bestSellersQuery);
            $bestSellers = $bestSellersQuery->get();

            $trendingProductsQuery = Product::query()
                ->select($cardColumns)
                ->where('is_active', true)
                ->with([
                    'categories',
                    'images',
                ])
                ->latest()
                ->take(10);
            $withReviewStats($trendingProductsQuery);
            $trendingProducts = $trendingProductsQuery->get();
        }

        /*
        |--------------------------------------------------------------------------
        | Store Promotion
        |--------------------------------------------------------------------------
        */

        $storePromotion = StorePromotion::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->first();

        /*
        |--------------------------------------------------------------------------
        | Inertia
        |--------------------------------------------------------------------------
        */

        return Inertia::render('Store/Index', [
            'categories' => $categories,
            'products' => $products,
            'selectedCategory' => $categorySlug,

            'trendingProducts' => $trendingProducts,
            'bestSellers' => $bestSellers,
            'offers' => $offers,
            'storePromotion' => $storePromotion,
        ]);
    }


    public function show($id): Response
    {
        $product = Product::with([
            'categories',
            'images',
            'approvedReviews' => function ($q) {
                $q->latest('created_at');
            },
        ])->findOrFail($id);

        $reviewStats = $product->review_stats;

        $reviews = $product->approvedReviews->map(function ($review) {
            return [
                'id'                   => $review->id,
                'author'               => $review->reviewer_name,
                'rating'               => $review->rating,
                'title'                => $review->title,
                'content'              => $review->comment,
                'date'                 => $review->created_at?->diffForHumans() ?? '',
                'created_at'           => $review->created_at?->toIso8601String(),
                'is_verified_purchase' => (bool) $review->is_verified_purchase,
                'admin_reply'          => $review->admin_reply,
                'admin_replied_at'     => $review->admin_replied_at?->diffForHumans(),
            ];
        })->values();

        $productData = $product->withoutRelation('approvedReviews')->toArray();
        if ($product->type === \App\Enums\ProductType::DIGITAL) {
            $file = $product->digitalDeliverable;
            $productData['digital_file'] = $file ? [
                'format' => strtoupper(pathinfo($file->original_name, PATHINFO_EXTENSION)),
                'size' => $file->size,
            ] : null;
        }
        $productData['reviews'] = $reviews;
        $productData['review_stats'] = $reviewStats;
        $productData['average_rating'] = $reviewStats['average_rating'];
        $productData['reviews_count'] = $reviewStats['total_reviews'];
        $productData['ratings_count'] = $reviewStats['ratings_count'];

        $categoryIds = $product->categories->pluck('id');
        $relatedQuery = Product::query()
            ->where('is_active', true)
            ->where('id', '!=', $product->id)
            ->when($categoryIds->isNotEmpty(), function ($query) use ($categoryIds) {
                $query->whereHas('categories', fn ($q) => $q->whereIn('categories.id', $categoryIds));
            })
            ->with(['categories', 'images'])
            ->withCount([
                'approvedReviews as reviews_count',
                'approvedRatings as ratings_count',
            ])
            ->withAvg('approvedRatings as average_rating', 'rating')
            ->limit(4);

        $relatedProducts = $relatedQuery->get();

        return Inertia::render('Store/Products/Show', [
            'product' => $productData,
            'relatedProducts' => $relatedProducts,
        ]);
    }
}
