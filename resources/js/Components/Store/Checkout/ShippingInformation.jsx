import React from 'react';
import { MapPin } from 'lucide-react';

export default function ShippingInformation({
    data,
    setData,
    errors,
    ameexCities = [],
}) {
    const inputClass =
        'mt-1.5 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 transition focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/40';

    return (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-7">
            <div className="mb-6 flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950 font-archivo text-xs text-[var(--color-primary)]">
                        02
                    </span>
                    <div>
                        <h2 className="font-archivo text-base uppercase tracking-wide text-slate-950">
                            Adresse de livraison
                        </h2>
                        <p className="text-xs text-slate-500">
                            Expédition rapide via AMEEX Express partout au Maroc.
                        </p>
                    </div>
                </div>
                <MapPin className="h-5 w-5 text-slate-300" aria-hidden="true" />
            </div>

            <div className="space-y-5">
                <label className="block text-xs font-bold uppercase tracking-wide text-slate-700">
                    Téléphone
                    <input
                        type="tel"
                        autoComplete="tel"
                        placeholder="06 00 00 00 00"
                        value={data.customer_phone}
                        required
                        aria-invalid={Boolean(errors?.customer_phone)}
                        onChange={(event) => setData('customer_phone', event.target.value)}
                        className={inputClass}
                    />
                    {errors?.customer_phone && (
                        <p role="alert" className="mt-1.5 text-xs font-semibold normal-case text-rose-600">
                            {errors.customer_phone}
                        </p>
                    )}
                </label>

                <label className="block text-xs font-bold uppercase tracking-wide text-slate-700">
                    Adresse
                    <textarea
                        rows={2}
                        autoComplete="street-address"
                        placeholder="Numéro, rue, quartier..."
                        value={data.shipping_address}
                        required
                        aria-invalid={Boolean(errors?.shipping_address)}
                        onChange={(event) => setData('shipping_address', event.target.value)}
                        className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-950 transition focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/40"
                    />
                    {errors?.shipping_address && (
                        <p role="alert" className="mt-1.5 text-xs font-semibold normal-case text-rose-600">
                            {errors.shipping_address}
                        </p>
                    )}
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-xs font-bold uppercase tracking-wide text-slate-700">
                        Ville
                        <select
                            value={data.city}
                            required
                            disabled={ameexCities.length === 0}
                            aria-invalid={Boolean(errors?.city)}
                            onChange={(event) => setData('city', event.target.value)}
                            className={`${inputClass} font-normal`}
                        >
                            <option value="">Sélectionnez une ville</option>
                            {ameexCities.map((city) => (
                                <option key={city.id} value={city.id}>
                                    {city.name}
                                </option>
                            ))}
                        </select>
                        {ameexCities.length === 0 && (
                            <span role="status" className="mt-1.5 block text-xs font-normal normal-case text-slate-600">
                                Les villes de livraison sont indisponibles. Actualisez la page pour réessayer.
                            </span>
                        )}
                        {errors?.city && (
                            <p role="alert" className="mt-1.5 text-xs font-semibold normal-case text-rose-600">
                                {errors.city}
                            </p>
                        )}
                    </label>

                    <label className="block text-xs font-bold uppercase tracking-wide text-slate-700">
                        Code postal (facultatif)
                        <input
                            type="text"
                            value={data.shipping_postal_code}
                            aria-invalid={Boolean(errors?.shipping_postal_code)}
                            onChange={(event) => setData('shipping_postal_code', event.target.value)}
                            autoComplete="postal-code"
                            placeholder="Ex. 20000"
                            className={`${inputClass} font-normal`}
                        />
                        {errors?.shipping_postal_code && (
                            <p role="alert" className="mt-1.5 text-xs font-semibold normal-case text-rose-600">
                                {errors.shipping_postal_code}
                            </p>
                        )}
                    </label>
                </div>
            </div>
        </section>
    );
}
