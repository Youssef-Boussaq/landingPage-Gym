import React from 'react';
import { Link } from '@inertiajs/react';

export default function ProductBreadcrumb({ productName, category }) {
    return (
        <nav
            className="flex text-sm text-slate-600 font-inter mb-8"
            aria-label="Breadcrumb"
        >
            <ol className="inline-flex flex-wrap items-center gap-1 md:gap-2">

                <li className="inline-flex items-center">
                    <Link
                        href={route('store.index')}
                        className="hover:text-[var(--color-primary-text)] transition-colors"
                    >
                        Boutique
                    </Link>
                </li>

                <li>
                    <div className="flex items-center">
                        <span className="mx-1.5 text-slate-500" aria-hidden="true">/</span>

                        <Link
                            href={category?.slug ? route('store.index', { category: category.slug }) : route('store.index')}
                            className="hover:text-[var(--color-primary-text)] transition-colors"
                        >
                            {category?.name || 'Produits'}
                        </Link>
                    </div>
                </li>

                <li aria-current="page">
                    <div className="flex items-center">
                        <span className="mx-1.5 text-slate-500" aria-hidden="true">/</span>

                        <span className="text-slate-900 font-medium truncate max-w-[200px] sm:max-w-xs">
                            {productName}
                        </span>
                    </div>
                </li>

            </ol>
        </nav>
    );
}