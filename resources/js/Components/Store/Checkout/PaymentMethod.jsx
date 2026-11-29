import React from 'react';
import { Banknote, Check, CreditCard, ShieldCheck } from 'lucide-react';

export default function PaymentMethod({
    stepNumber = '03',
    value,
    onChange,
    error,
    stripeOnly = false,
}) {
    const selectedStripe = value === 'stripe';
    const selectedCash = value === 'cash';

    return (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-7">
            <div className="mb-6 flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950 font-archivo text-xs text-[var(--color-primary)]">
                        {stepNumber}
                    </span>
                    <div>
                        <h2 className="font-archivo text-base uppercase tracking-wide text-slate-950">
                            Mode de paiement
                        </h2>
                        <p className="text-xs text-slate-500">
                            {stripeOnly
                                ? 'Paiement en ligne requis pour débloquer l’accès numérique instantané.'
                                : 'Choisissez votre méthode de règlement préférée.'}
                        </p>
                    </div>
                </div>
                <ShieldCheck className="h-5 w-5 text-slate-300" aria-hidden="true" />
            </div>

            <div className="space-y-3">
                {/* Stripe */}
                <label
                    className={`group flex cursor-pointer items-center justify-between gap-4 rounded-2xl border p-4 transition-all ${
                        selectedStripe
                            ? 'border-slate-950 bg-[var(--color-primary)]/10 shadow-xs'
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                    }`}
                >
                    <div className="flex items-center gap-3.5">
                        <input
                            type="radio"
                            name="payment_method"
                            value="stripe"
                            checked={selectedStripe}
                            onChange={(e) => onChange(e.target.value)}
                            className="sr-only"
                        />
                        <span
                            aria-hidden="true"
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                                selectedStripe
                                    ? 'border-slate-950 bg-slate-950 text-[var(--color-primary)]'
                                    : 'border-slate-300 bg-white'
                            }`}
                        >
                            {selectedStripe && <Check className="h-3 w-3" strokeWidth={3} />}
                        </span>
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-[var(--color-primary)]">
                            <CreditCard className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div>
                            <p className="text-sm font-bold text-slate-950">Payer par carte</p>
                            <p className="text-xs text-slate-500">
                                Paiement sécurisé par Stripe · Visa, Mastercard
                            </p>
                        </div>
                    </div>

                    <span className="hidden rounded-full bg-slate-950 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--color-primary)] sm:inline-block">
                        Instantané
                    </span>
                </label>

                {!stripeOnly && (
                    <label
                        className={`group flex cursor-pointer items-center justify-between gap-4 rounded-2xl border p-4 transition-all ${
                            selectedCash
                                ? 'border-slate-950 bg-[var(--color-primary)]/10 shadow-xs'
                                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                        }`}
                    >
                        <div className="flex items-center gap-3.5">
                            <input
                                type="radio"
                                name="payment_method"
                                value="cash"
                                checked={selectedCash}
                                onChange={(e) => onChange(e.target.value)}
                                className="sr-only"
                            />
                            <span
                                aria-hidden="true"
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                                    selectedCash
                                        ? 'border-slate-950 bg-slate-950 text-[var(--color-primary)]'
                                        : 'border-slate-300 bg-white'
                                }`}
                            >
                                {selectedCash && <Check className="h-3 w-3" strokeWidth={3} />}
                            </span>
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-800">
                                <Banknote className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <div>
                                <p className="text-sm font-bold text-slate-950">Paiement à la livraison</p>
                                <p className="text-xs text-slate-500">
                                    Réglez en espèces à la réception de votre commande
                                </p>
                            </div>
                        </div>

                        <span className="hidden rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-600 sm:inline-block">
                            Cash COD
                        </span>
                    </label>
                )}
            </div>

            {error && (
                <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                    {error}
                </p>
            )}
        </section>
    );
}
