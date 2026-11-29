import React from 'react';
import { Head } from '@inertiajs/react';
import StoreLayout from '@/Layouts/StoreLayout';
import Footer from '@/Components/Landing/Footer';
import ProductDetail from '@/Components/Store/DetailProduct/ProductDetail';
import ProductCard from '@/Components/Store/ProductCard';

export default function ProductShow({ product = {}, relatedProducts = [] }) {
    return (
        <StoreLayout>
            <Head title={product.title || 'Produit'} />

            <ProductDetail product={product} />

            {Array.isArray(relatedProducts) && relatedProducts.length > 0 && (
                <section aria-labelledby="related-products-heading" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 border-t border-slate-100">
                    <h2 id="related-products-heading" className="font-archivo text-xl sm:text-2xl uppercase tracking-tight text-slate-900 mb-6">
                        Produits similaires
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {relatedProducts.map((item) => (
                            <ProductCard key={item.id} product={item} />
                        ))}
                    </div>
                </section>
            )}

            <Footer />
        </StoreLayout>
    );
}
