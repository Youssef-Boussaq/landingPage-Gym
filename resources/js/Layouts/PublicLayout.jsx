import { lazy, Suspense } from 'react';
import { usePage } from '@inertiajs/react';
import Navbar from '@/Components/Nafication/Navbar';
import Header from '@/Components/Landing/header';
import MobileHeader from '@/Components/Landing/MobileHeader';

const CartDrawer = lazy(() => import('@/Components/Store/Cart/CartDrawer'));

import {
    CartProvider,
    useCart,
} from '@/context/CartContext';

import { useIsDesktop } from '@/hooks/useIsDesktop';

function PublicLayoutContent({ children }) {
    const { auth } = usePage().props;
    const user = auth?.user ?? null;

    const {
        isCartOpen,
        cartItems,
        cartCount,
        openCart,
        closeCart,
    } = useCart();

    const isDesktop = useIsDesktop();

    return (
        <div>
            <Navbar />

            {isDesktop ? (
                <Header
                    user={user}
                    onOpenCart={openCart}
                />
            ) : (
                <MobileHeader
                    user={user}
                    cartCount={cartCount}
                    onOpenCart={openCart}
                />
            )}

            {children}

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

export default function PublicLayout({ children }) {
    return (
        <CartProvider>
            <PublicLayoutContent>
                {children}
            </PublicLayoutContent>
        </CartProvider>
    );
}
