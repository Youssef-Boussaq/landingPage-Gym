import { lazy, Suspense } from 'react';
import { usePage } from '@inertiajs/react';

import { CartProvider, useCart } from '@/context/CartContext';

import Header from '@/Components/Store/Header';

const CartDrawer = lazy(() => import('@/Components/Store/Cart/CartDrawer'));



function StoreLayoutContent({ children }) {
    const { auth, flash } = usePage().props;

    const user = auth?.user ?? null;

    const {
        isCartOpen,
        cartItems,
        cartCount,
        openCart,
        closeCart,
    } = useCart();

    return (
        <div className="min-h-screen bg-white">
            <Header
                user={user}
                onOpenCart={openCart}
            />

            {/* ── Flash messages ───────────────────────────────────────────── */}
            {flash?.error && (
                <div
                    role="alert"
                    className="border-b border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                >
                    <div className="mx-auto max-w-7xl">
                        {flash.error}
                    </div>
                </div>
            )}
            {flash?.success && (
                <div
                    role="status"
                    className="border-b border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
                >
                    <div className="mx-auto max-w-7xl">
                        {flash.success}
                    </div>
                </div>
            )}

            <main>
                {children}
            </main>

            {isCartOpen && (
                <Suspense fallback={null}>
                    <CartDrawer
                        isOpen={isCartOpen}
                        items={cartItems}
                        count={cartCount}
                        onClose={closeCart}
                    />
                </Suspense>
            )}



        </div>
    );
}

export default function StoreLayout({ children }) {
    return (
        <CartProvider>
            <StoreLayoutContent>
                {children}
            </StoreLayoutContent>
        </CartProvider>
    );
}