import React from 'react';
import { ArrowRight, LoaderCircle, Lock, ShieldCheck } from 'lucide-react';

export default function CheckoutSubmit({
    processing,
    unavailable,
    stripe,
}) {
    return (
        <div className="space-y-3">
            <button
                type="submit"
                disabled={processing || unavailable}
                className="flex min-h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-[var(--color-primary)] px-6 py-4 font-archivo text-sm uppercase tracking-wider text-slate-950 shadow-[0_12px_30px_color-mix(in_srgb,var(--color-primary)_35%,transparent)] transition hover:bg-[var(--color-primary-hover)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
            >
                {processing ? (
                    <>
                        <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
                        <span>Traitement en cours…</span>
                    </>
                ) : (
                    <>
                        <Lock className="h-4 w-4" aria-hidden="true" />
                        <span>{stripe ? 'Payer avec Stripe' : 'Valider ma commande'}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                )}
            </button>

            <p className="flex items-center justify-center gap-2 text-xs text-slate-500">
                <ShieldCheck className="h-4 w-4 text-slate-700" aria-hidden="true" />
                <span>Transaction chiffrée et protégée · Confirmation immédiate</span>
            </p>
        </div>
    );
}
