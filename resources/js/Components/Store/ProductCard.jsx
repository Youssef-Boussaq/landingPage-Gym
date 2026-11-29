import { Link } from '@inertiajs/react';
import { ShoppingBag, ArrowUpRight, Star, MessageSquare } from 'lucide-react';
import { PLACEHOLDER_IMAGE } from '@/lib/image';

export default function ProductCard({ product, preview = false, priority = false }) {
    // Safe image fallback
    const primaryImage =
        product.images?.find((image) => image.is_primary) ??
        product.images?.[0];

    const imageUrl =
        primaryImage?.url ??
        PLACEHOLDER_IMAGE;

    const imageAlt =
        primaryImage?.alt_text ??
        product.title;

    // Format categories
    const categoriesText = Array.isArray(product.categories)
        ? product.categories.map((c) => c.name).join(' • ')
        : 'Store';

    const inner = (
        <>
            {/* FULL-WIDTH IMAGE CONTAINER (Matches card width) */}
            <div className="relative w-full aspect-square overflow-hidden bg-slate-100">
                <img
                    src={imageUrl}
                    alt={imageAlt}
                    width={400}
                    height={400}
                    loading={priority ? 'eager' : 'lazy'}
                    fetchPriority={priority ? 'high' : undefined}
                    decoding="async"
                    className="h-full w-full object-cover"
                />

                {/* Floating Action Badge */}
                <div className="absolute top-3 right-3 p-2 rounded-full bg-white/90 backdrop-blur-md text-slate-900 shadow-md transition-all duration-300 group-hover:bg-[var(--color-primary)] group-hover:scale-110" aria-hidden="true">
                    <ArrowUpRight className="w-4 h-4" />
                </div>
            </div>

            {/* CARD CONTENT (Padded inside) */}
            <div className="flex flex-col flex-1 p-5 justify-between bg-white">
                <div>
                    {/* Category Tag */}
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 block mb-1">
                        {categoriesText}
                    </span>

                    {/* Title */}
                    <h3 className="text-base font-bold text-slate-900 transition-colors group-hover:text-slate-950 line-clamp-1">
                        {product.title}
                    </h3>

                    {/* Ratings & Customer Feedback indicator (only when actual feedback exists) */}
                    {product.ratings_count > 0 && product.average_rating > 0 ? (
                        <div className="flex items-center gap-1.5 mt-1 text-xs">
                            <span className="flex items-center text-amber-700 font-bold">
                                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500 mr-0.5" aria-hidden="true" />
                                {Number(product.average_rating).toFixed(1)}
                            </span>
                            <span className="text-slate-600">
                                ({product.reviews_count})
                            </span>
                        </div>
                    ) : product.reviews_count > 0 ? (
                        <div className="flex items-center gap-1 mt-1 text-xs text-slate-600">
                            <MessageSquare className="w-3 h-3 text-lime-700" aria-hidden="true" />
                            <span>{product.reviews_count} avis</span>
                        </div>
                    ) : null}
                </div>

                {/* Price & Cart CTA Row */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div>
                        <span className="text-[11px] text-slate-600 block font-medium uppercase tracking-wider">Prix</span>
                        <span className="text-lg font-extrabold text-slate-900">
                            {product.sale_price ?? product.price} <span className="text-sm font-semibold text-slate-600">MAD</span>
                        </span>
                        {product.sale_price && (
                            <span className="ml-2 text-sm text-slate-500 line-through">
                                {product.price} MAD
                            </span>
                        )}
                    </div>

                    {/* Icon CTA Button */}
                    <div className="inline-flex items-center justify-center p-2.5 rounded-xl bg-slate-900 text-[var(--color-primary)] transition-colors duration-300 group-hover:bg-[var(--color-primary)] group-hover:text-slate-950 shadow-sm" aria-hidden="true">
                        <ShoppingBag className="w-4 h-4" />
                    </div>
                </div>
            </div>
        </>
    );

    const cardClassName =
        'group flex flex-col w-full overflow-hidden rounded-2xl bg-white border border-slate-200/80 shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-slate-200/60 hover:border-primary/60';

    if (preview) {
        return <div className={cardClassName}>{inner}</div>;
    }

    return (
        <Link
            href={route('store.products.show', product.id)}
            className={cardClassName}
        >
            {inner}
        </Link>
    );
}