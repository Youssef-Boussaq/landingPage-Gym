import { FileDown, ShoppingBag, Sparkles, Truck } from 'lucide-react';
import {
    amountUntilFreeShipping,
    shippingFeeForSubtotal,
    subtotalForItems,
} from '../../../utils/checkoutHelpers';

export default function OrderSummary({ cart = [] }) {
    const subtotal = subtotalForItems(cart);

    const physicalItems = cart.filter((item) => item.type !== 'digital');
    const physicalSubtotal = subtotalForItems(physicalItems);
    const shipping = physicalItems.length ? shippingFeeForSubtotal(physicalSubtotal) : 0;
    const totalAmount = subtotal + shipping;
    const amountForFreeShipping = amountUntilFreeShipping(physicalSubtotal);

    return (
        <aside className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
            <div className="flex items-center justify-between bg-[#0b0c0e] px-6 py-4 text-white">
                <div className="flex items-center gap-2.5">
                    <ShoppingBag className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                    <h2 className="font-archivo text-sm uppercase tracking-wider">Votre commande</h2>
                </div>
                <span className="rounded-full bg-[var(--color-primary)] px-2.5 py-0.5 text-[11px] font-black text-slate-950 tabular-nums">
                    {cart.length} article{cart.length > 1 ? 's' : ''}
                </span>
            </div>

            <div className="p-6">
                <div className="space-y-4">
                    {cart.map((item) => {
                        const itemTotal = Number(item.price ?? 0) * Number(item.quantity ?? 0);
                        const isDigital = item.type === 'digital';

                        return (
                            <div
                                key={item.key}
                                className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-slate-50/60 p-3"
                            >
                                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200/70 bg-white">
                                    {item.image ? (
                                        <img
                                            src={
                                                item.image.startsWith('/') || item.image.startsWith('http')
                                                    ? item.image
                                                    : `/storage/${item.image}`
                                            }
                                            alt={item.name}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-full items-center justify-center text-slate-400">
                                            {isDigital ? (
                                                <FileDown className="h-6 w-6 text-slate-700" aria-hidden="true" />
                                            ) : (
                                                <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                                            )}
                                        </div>
                                    )}

                                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-950 px-1 text-[10px] font-bold text-[var(--color-primary)]">
                                        {item.quantity}
                                    </span>
                                </div>

                                <div className="min-w-0 flex-1">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <h3 className="truncate text-sm font-bold text-slate-950">
                                                {item.name}
                                            </h3>
                                            <div className="mt-1 flex flex-wrap items-center gap-2">
                                                {isDigital && (
                                                    <span className="rounded-full bg-slate-950 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                                                        E-Product
                                                    </span>
                                                )}
                                                {item.variant_id && (
                                                    <span className="text-xs text-slate-500">
                                                        Variant #{item.variant_id}
                                                    </span>
                                                )}
                                                <span className="text-xs text-slate-500 tabular-nums">
                                                    {Number(item.price).toFixed(2)} DH
                                                </span>
                                            </div>
                                        </div>

                                        <p className="shrink-0 text-sm font-extrabold text-slate-950 tabular-nums">
                                            {itemTotal.toFixed(2)} DH
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Delivery or Instant Digital Banner */}
                {physicalItems.length > 0 ? (
                    <div className="mt-5 rounded-2xl border border-slate-200/70 bg-[#f7f8f4] p-4">
                        <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-[var(--color-primary)]">
                                <Truck className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <div className="min-w-0 flex-1">
                                {shipping === 0 ? (
                                    <p className="text-sm font-bold text-emerald-700">
                                        Livraison gratuite offerte !
                                    </p>
                                ) : (
                                    <>
                                        <p className="text-sm font-bold text-slate-950">
                                            Livraison : {shipping.toFixed(2)} DH
                                        </p>
                                        <p className="mt-0.5 text-xs text-slate-600">
                                            Ajoutez encore{' '}
                                            <strong className="text-slate-950">
                                                {amountForFreeShipping.toFixed(2)} DH
                                            </strong>{' '}
                                            pour débloquer la livraison gratuite.
                                        </p>
                                    </>
                                )}
                            </div>
                        </div>
                        {physicalSubtotal <= 250 && (
                            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                                <div
                                    className="h-full rounded-full bg-[var(--color-primary-dark)] transition-all duration-500"
                                    style={{ width: `${Math.min((physicalSubtotal / 250) * 100, 100)}%` }}
                                />
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[var(--color-primary)]/50 bg-[var(--color-primary)]/10 p-4">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-[var(--color-primary)]">
                            <Sparkles className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="text-xs leading-relaxed text-slate-800">
                            <p className="font-bold text-slate-950">Livraison numérique instantanée</p>
                            <p className="mt-0.5 text-slate-600">
                                Dès la validation Stripe, téléchargez votre PDF directement sur le site et dans votre boîte e-mail.
                            </p>
                        </div>
                    </div>
                )}

                <div className="my-5 border-t border-slate-100" />

                <div className="space-y-2.5 text-sm">
                    <div className="flex justify-between text-slate-500">
                        <span>Sous-total</span>
                        <span className="font-semibold text-slate-900 tabular-nums">
                            {subtotal.toFixed(2)} DH
                        </span>
                    </div>

                    {physicalItems.length > 0 ? (
                        <div className="flex justify-between text-slate-500">
                            <span>Livraison</span>
                            <span className="font-semibold text-slate-900 tabular-nums">
                                {shipping === 0 ? 'Offerte' : `${shipping.toFixed(2)} DH`}
                            </span>
                        </div>
                    ) : (
                        <div className="flex justify-between text-slate-500">
                            <span>Livraison numérique</span>
                            <span className="font-bold text-emerald-700">
                                Instantanée (0.00 DH)
                            </span>
                        </div>
                    )}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4">
                    <span className="font-archivo text-sm uppercase tracking-wider text-slate-950">
                        Total
                    </span>
                    <span className="rounded-xl bg-[var(--color-primary)] px-3.5 py-1.5 font-archivo text-lg text-slate-950 tabular-nums shadow-xs">
                        {totalAmount.toFixed(2)} DH
                    </span>
                </div>
            </div>
        </aside>
    );
}
