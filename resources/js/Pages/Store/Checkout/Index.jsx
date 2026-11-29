import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Lock, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import StoreLayout from '@/Layouts/StoreLayout';
import CheckoutForm from '@/Components/Store/Checkout/CheckoutForm';
import OrderSummary from '@/Components/Store/Checkout/OrderSummary';

export default function Index({
    cart = [],
    isAuthenticated,
    user,
    ameexCities = [],
    checkoutMode = 'cart',
}) {
    const requiresShipping = cart.some((item) => item.type !== 'digital');
    const requiresStripe = cart.some((item) => item.type === 'digital');

    return (
        <StoreLayout>
            <Head title="Finaliser ma commande" />

            <div className="min-h-screen bg-[#f7f8f4] pb-16 pt-8 font-inter text-slate-950" lang="fr">
                <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
                    {/* DARK OBSIDIAN CHECKOUT HERO */}
                    <section className="relative overflow-hidden rounded-3xl bg-[#0b0c0e] p-6 text-white shadow-[0_20px_50px_rgba(11,12,14,0.16)] sm:p-8">
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[var(--color-primary)]/15 blur-3xl"
                        />
                        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
                            <div className="space-y-2.5">
                                <div className="flex flex-wrap items-center gap-2.5">
                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-primary)]/40 bg-[var(--color-primary)]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                                        <Lock className="h-3 w-3" aria-hidden="true" />
                                        Paiement sécurisé
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-200">
                                        {requiresShipping ? (
                                            <>
                                                <Truck className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
                                                Livraison partout au Maroc
                                            </>
                                        ) : (
                                            <>
                                                <Sparkles className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
                                                Accès numérique immédiat (E-mail &amp; PDF)
                                            </>
                                        )}
                                    </span>
                                </div>

                                <h1 className="font-archivo text-2xl uppercase tracking-tight text-white sm:text-3xl lg:text-4xl">
                                    Finaliser ma commande
                                </h1>
                                <p className="text-sm text-slate-300">
                                    {requiresShipping
                                        ? 'Renseignez vos coordonnées de livraison et choisissez votre mode de paiement.'
                                        : 'Saisissez votre adresse e-mail pour recevoir instantanément votre PDF et votre accès en ligne.'}
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                                <Link
                                    href={route('store.index')}
                                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:border-white/30 hover:bg-white/10"
                                >
                                    <ArrowLeft className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                                    Retour à la boutique
                                </Link>
                            </div>
                        </div>

                        {/* Step Indicator */}
                        <div className="relative mt-6 flex flex-wrap items-center gap-3 border-t border-white/10 pt-5 text-xs">
                            <span className="inline-flex items-center gap-2 font-bold text-white">
                                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--color-primary)] text-[11px] font-black text-slate-950">
                                    01
                                </span>
                                Coordonnées
                            </span>
                            <span aria-hidden="true" className="text-slate-600">→</span>
                            {requiresShipping && (
                                <>
                                    <span className="inline-flex items-center gap-2 font-bold text-white">
                                        <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/10 text-[11px] font-bold text-[var(--color-primary)]">
                                            02
                                        </span>
                                        Livraison
                                    </span>
                                    <span aria-hidden="true" className="text-slate-600">→</span>
                                </>
                            )}
                            <span className="inline-flex items-center gap-2 font-bold text-white">
                                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/10 text-[11px] font-bold text-[var(--color-primary)]">
                                    {requiresShipping ? '03' : '02'}
                                </span>
                                {requiresStripe ? 'Paiement sécurisé Stripe' : 'Paiement & validation'}
                            </span>
                            <span className="ml-auto hidden items-center gap-1.5 text-[11px] text-slate-400 sm:inline-flex">
                                <ShieldCheck className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                                Données protégées SSL
                            </span>
                        </div>
                    </section>

                    {/* TWO-COLUMN CHECKOUT WORKSPACE */}
                    <div className="grid items-start gap-8 lg:grid-cols-12">
                        <div className="lg:col-span-7">
                            <CheckoutForm
                                isAuthenticated={isAuthenticated}
                                user={user}
                                ameexCities={ameexCities}
                                checkoutMode={checkoutMode}
                                requiresShipping={requiresShipping}
                                requiresStripe={requiresStripe}
                            />
                        </div>

                        <div className="lg:sticky lg:top-24 lg:col-span-5">
                            <OrderSummary cart={cart} />
                        </div>
                    </div>
                </div>
            </div>
        </StoreLayout>
    );
}
