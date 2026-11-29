import DownloadList from '@/Components/Store/DownloadList';
import StoreLayout from '@/Layouts/StoreLayout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    CheckCircle2,
    Clock3,
    Download,
    MailCheck,
    ShoppingBag,
    Sparkles,
    UserRound,
} from 'lucide-react';
import { useEffect, useState } from 'react';

export default function Success({ order, paymentPending = false, paymentFailed = false, downloads = [] }) {
    const { auth } = usePage().props;
    const [expired, setExpired] = useState(false);

    useEffect(() => {
        if (!paymentPending) return;
        const controller = new AbortController();
        let timer;
        const deadline = setTimeout(() => {
            controller.abort();
            setExpired(true);
        }, 30000);

        async function check() {
            try {
                const response = await fetch(route('checkout.status', order.id), {
                    signal: controller.signal,
                    headers: { Accept: 'application/json' },
                });
                if (response.ok) {
                    const payment = await response.json();
                    if (payment.paid || ['failed', 'refunded'].includes(payment.payment_status)) {
                        clearTimeout(deadline);
                        router.reload();
                        return;
                    }
                }
            } catch {
                // A transient connection failure can be retried until the deadline.
            }
            if (!controller.signal.aborted) timer = setTimeout(check, 1500);
        }

        check();
        return () => {
            controller.abort();
            clearTimeout(timer);
            clearTimeout(deadline);
        };
    }, [order.id, paymentPending]);

    const items = order?.items ?? [];
    const hasDigital =
        downloads.length > 0 ||
        items.some((item) => item.product_type === 'digital' || item.product?.type === 'digital');
    const isDigitalOnly =
        items.length > 0 &&
        items.every((item) => item.product_type === 'digital' || item.product?.type === 'digital');

    const title = paymentPending
        ? 'Votre paiement est en cours de confirmation.'
        : paymentFailed
            ? 'Paiement non confirmé'
            : hasDigital
                ? 'Achat confirmé — Vos fichiers sont prêts'
                : 'Commande confirmée';

    const money = new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' });

    return (
        <StoreLayout>
            <Head title={title} />

            <div className="min-h-screen bg-[#f7f8f4] py-10 font-inter text-slate-950" lang="fr">
                <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6 lg:px-8">
                    {/* CONFIRMATION HERO CARD */}
                    {paymentPending || paymentFailed ? (
                        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                            <div className="flex items-start gap-4">
                                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
                                    <Clock3 size={24} aria-hidden="true" />
                                </span>
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
                                        Vérification Stripe
                                    </p>
                                    <h1 className="mt-1 font-archivo text-2xl uppercase tracking-tight text-slate-950 sm:text-3xl">
                                        {title}
                                    </h1>
                                    <p className="mt-2 text-sm text-slate-600">
                                        Commande <span className="font-bold text-slate-900">{order.order_number}</span>
                                    </p>
                                    {expired && (
                                        <p role="status" className="mt-3 text-sm text-slate-700">
                                            Vous pouvez consulter votre commande ou{' '}
                                            <button
                                                type="button"
                                                onClick={() => window.location.reload()}
                                                className="font-bold underline"
                                            >
                                                actualiser son état
                                            </button>
                                            .
                                        </p>
                                    )}
                                </div>
                            </div>
                        </section>
                    ) : (
                        <section className="relative overflow-hidden rounded-3xl bg-[#0b0c0e] p-6 text-white shadow-[0_20px_50px_rgba(11,12,14,0.18)] sm:p-9">
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-[var(--color-primary)]/20 blur-3xl"
                            />
                            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                                <div className="space-y-3">
                                    <span className="inline-flex items-center gap-2 rounded-full border border-[var(--color-primary)]/40 bg-[var(--color-primary)]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[var(--color-primary)]">
                                        {hasDigital ? (
                                            <>
                                                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                                                Accès numérique débloqué
                                            </>
                                        ) : (
                                            <>
                                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                                Commande enregistrée
                                            </>
                                        )}
                                    </span>

                                    <h1 className="font-archivo text-2xl uppercase tracking-tight text-white sm:text-4xl">
                                        {title}
                                    </h1>

                                    <p className="text-sm text-slate-300">
                                        Référence :{' '}
                                        <span className="font-bold text-white">{order.order_number}</span>
                                        {hasDigital && ' · Téléchargement immédiat disponible ci-dessous'}
                                    </p>
                                </div>

                                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-primary)] text-slate-950 shadow-[0_0_25px_color-mix(in_srgb,var(--color-primary)_40%,transparent)]">
                                    {hasDigital ? (
                                        <Download className="h-7 w-7" aria-hidden="true" />
                                    ) : (
                                        <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                                    )}
                                </span>
                            </div>

                            {hasDigital && order.customer_email && (
                                <div className="relative mt-6 flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.05] p-4 text-xs leading-relaxed text-slate-200 sm:text-sm">
                                    <MailCheck
                                        className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-primary)]"
                                        aria-hidden="true"
                                    />
                                    <p>
                                        Un e-mail de confirmation contenant votre récapitulatif, votre fichier{' '}
                                        <strong className="text-white">PDF</strong> en pièce jointe et votre lien de téléchargement a été envoyé à{' '}
                                        <strong className="text-[var(--color-primary)]">{order.customer_email}</strong>.
                                    </p>
                                </div>
                            )}
                        </section>
                    )}

                    {/* DIGITAL DOWNLOAD VAULT — PRIMARY ACTION RIGHT AFTER PAYMENT */}
                    {downloads.length > 0 && <DownloadList downloads={downloads} />}

                    {/* ORDER RECEIPT SUMMARY */}
                    <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-7">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                            <div className="flex items-center gap-3">
                                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950 text-[var(--color-primary)]">
                                    <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                                </span>
                                <h2 className="font-archivo text-lg uppercase tracking-wide text-slate-950">
                                    Récapitulatif de l’achat
                                </h2>
                            </div>
                            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                                {items.length} article{items.length > 1 ? 's' : ''}
                            </span>
                        </div>

                        <ul className="mt-4 divide-y divide-slate-100">
                            {items.map((item) => {
                                const isDigitalItem =
                                    item.product_type === 'digital' || item.product?.type === 'digital';
                                return (
                                    <li
                                        key={item.id}
                                        className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm"
                                    >
                                        <div className="flex items-center gap-2.5">
                                            <span className="font-semibold text-slate-900">
                                                {item.product?.title ?? 'Produit Fit Youness'} × {item.quantity}
                                            </span>
                                            {isDigitalItem && (
                                                <span className="rounded-full bg-slate-950 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                                                    Numérique
                                                </span>
                                            )}
                                        </div>
                                        <span className="font-bold text-slate-900 tabular-nums">
                                            {money.format(item.unit_price * item.quantity)}
                                        </span>
                                    </li>
                                );
                            })}
                        </ul>

                        <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
                            <div className="flex justify-between text-slate-500">
                                <span>Mode de remise</span>
                                <span className="font-semibold text-emerald-700">
                                    {isDigitalOnly
                                        ? 'Livraison numérique instantanée (0,00 MAD)'
                                        : Number(order.shipping_fee) > 0
                                            ? money.format(order.shipping_fee)
                                            : 'Inclus'}
                                </span>
                            </div>
                            <div className="flex items-center justify-between pt-2 text-base font-extrabold text-slate-950">
                                <span>Total payé</span>
                                <span className="rounded-xl bg-[var(--color-primary)] px-3.5 py-1 text-slate-950 tabular-nums">
                                    {money.format(order.total_amount)}
                                </span>
                            </div>
                        </div>
                    </section>

                    {/* NEXT ACTIONS */}
                    <nav aria-label="Suite de votre commande" className="flex flex-wrap items-center gap-3">
                        <Link
                            href={route('orders.show', order.id)}
                            className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-bold text-[var(--color-primary)] shadow-sm transition hover:bg-slate-800"
                        >
                            <span>Voir ma commande</span>
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        {auth?.user && hasDigital && (
                            <Link
                                href={route('profile.edit')}
                                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-800 shadow-xs transition hover:bg-slate-50"
                            >
                                <UserRound className="h-4 w-4 text-slate-500" aria-hidden="true" />
                                <span>Mes téléchargements (Profil)</span>
                            </Link>
                        )}
                        <Link
                            href={route('store.index')}
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
                        >
                            Retour à la boutique
                        </Link>
                    </nav>
                </div>
            </div>
        </StoreLayout>
    );
}
