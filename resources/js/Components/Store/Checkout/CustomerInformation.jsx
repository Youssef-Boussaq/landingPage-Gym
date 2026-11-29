import React from 'react';
import { BadgeCheck, Mail, UserRound } from 'lucide-react';

export default function CustomerInformation({
    isAuthenticated,
    user,
    data,
    setData,
    errors,
    emailRequired = false,
}) {
    const inputClass =
        'block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 transition focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/40';

    return (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-7">
            <div className="mb-6 flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950 font-archivo text-xs text-[var(--color-primary)]">
                        01
                    </span>
                    <div>
                        <h2 className="font-archivo text-base uppercase tracking-wide text-slate-950">
                            Coordonnées
                        </h2>
                        <p className="text-xs text-slate-500">
                            {emailRequired
                                ? 'Utilisées pour la réception de vos fichiers PDF et factures.'
                                : 'Identité du destinataire de la commande.'}
                        </p>
                    </div>
                </div>
                <UserRound className="h-5 w-5 text-slate-300" aria-hidden="true" />
            </div>

            {isAuthenticated ? (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-[#f7f8f4] p-4">
                    <div className="flex items-center gap-3.5">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-950 font-archivo text-sm text-[var(--color-primary)]">
                            {(user?.name?.[0] ?? 'F').toUpperCase()}
                        </span>
                        <div>
                            <p className="text-sm font-bold text-slate-950">{user?.name}</p>
                            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
                                <Mail className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                                {user?.email}
                            </p>
                        </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-primary)]/20 px-3 py-1 text-[11px] font-bold text-slate-900">
                        <BadgeCheck className="h-3.5 w-3.5 text-lime-700" aria-hidden="true" />
                        Compte connecté
                    </span>
                </div>
            ) : (
                <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                        <label htmlFor="checkout-name" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700">
                            Nom complet
                        </label>

                        <input
                            type="text"
                            id="checkout-name"
                            autoComplete="name"
                            required
                            placeholder="Ex. Youssef Alami"
                            value={data?.customer_name ?? ''}
                            onChange={(e) => setData('customer_name', e.target.value)}
                            className={inputClass}
                        />

                        {errors?.customer_name && (
                            <p role="alert" className="mt-1.5 text-xs font-semibold text-rose-600">
                                {errors.customer_name}
                            </p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="checkout-email" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700">
                            {emailRequired ? 'Adresse e-mail *' : 'Adresse e-mail (facultative)'}
                        </label>

                        <input
                            type="email"
                            id="checkout-email"
                            autoComplete="email"
                            required={emailRequired}
                            value={data?.customer_email ?? ''}
                            onChange={(e) => setData('customer_email', e.target.value)}
                            className={inputClass}
                            placeholder="nom@exemple.com"
                        />

                        {errors?.customer_email && (
                            <p role="alert" className="mt-1.5 text-xs font-semibold text-rose-600">
                                {errors.customer_email}
                            </p>
                        )}
                    </div>
                </div>
            )}
        </section>
    );
}
