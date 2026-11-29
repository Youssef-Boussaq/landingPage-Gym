import { Head, Link, router } from '@inertiajs/react';

import CartItem from '@/Components/Store/Cart/CartItem';
import CartSummary from '@/Components/Store/Cart/CartSummary';
import StoreLayout from '@/Layouts/StoreLayout';

export default function Index({ cart = {}, errors = {} }) {
    const items = Object.values(cart);

    function updateQuantity(item, quantity) {
        router.patch(route('cart.update'), {
            product_id: item.id,
            variant_id: item.variant_id,
            quantity,
        }, { preserveScroll: true });
    }

    function removeItem(item) {
        router.delete(route('cart.remove'), {
            data: { product_id: item.id, variant_id: item.variant_id },
            preserveScroll: true,
        });
    }

    return (
        <StoreLayout>
            <Head title="Panier" />
            <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
                <h1 className="mb-6 text-3xl font-bold text-slate-900">Votre panier</h1>
                {(errors.quantity || errors.cart) && (
                    <p role="alert" className="mb-4 text-sm text-rose-800">
                        {errors.quantity || errors.cart}
                    </p>
                )}
                {items.length === 0 ? (
                    <div className="space-y-4 border border-slate-200 p-6">
                        <p>Votre panier est vide.</p>
                        <Link href={route('store.index')} className="font-semibold underline">
                            Découvrir la boutique
                        </Link>
                    </div>
                ) : (
                    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
                        <div className="rounded-lg border border-slate-200">
                            {items.map((item) => (
                                <CartItem
                                    key={item.id}
                                    item={item}
                                    onQuantityChange={updateQuantity}
                                    onDelete={removeItem}
                                />
                            ))}
                        </div>
                        <aside className="self-start overflow-hidden rounded-lg border border-slate-200">
                            <CartSummary items={items} />
                        </aside>
                    </div>
                )}
            </section>
        </StoreLayout>
    );
}
