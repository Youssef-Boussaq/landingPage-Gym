import React from 'react';

export default function ShippingInformation({
    data,
    setData,
    errors,
    ameexCities = [],
}) {
    return (
        <section className="mt-6 rounded-2xl border p-6">
            <h2 className="mb-6 text-xl font-semibold">Shipping Information</h2>

            <div className="space-y-5">
                <label className="block text-sm font-medium">
                    Phone
                    <input
                        type="tel"
                        value={data.customer_phone}
                        required
                        aria-invalid={Boolean(errors?.customer_phone)}
                        onChange={(event) =>
                            setData('customer_phone', event.target.value)
                        }
                        placeholder="Phone"
                        className="mt-2 w-full rounded-lg border p-3"
                    />
                    {errors?.customer_phone && (
                        <p className="mt-1 text-sm text-red-500">
                            {errors.customer_phone}
                        </p>
                    )}
                </label>

                <label className="block text-sm font-medium">
                    Address
                    <textarea
                        value={data.shipping_address}
                        required
                        aria-invalid={Boolean(errors?.shipping_address)}
                        onChange={(event) =>
                            setData('shipping_address', event.target.value)
                        }
                        placeholder="Address"
                        className="mt-2 w-full rounded-lg border p-3"
                    />
                    {errors?.shipping_address && (
                        <p className="mt-1 text-sm text-red-500">
                            {errors.shipping_address}
                        </p>
                    )}
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-sm font-medium">
                        City
                        <select
                            value={data.city}
                            required
                            disabled={ameexCities.length === 0}
                            aria-invalid={Boolean(errors?.city)}
                            onChange={(event) =>
                                setData('city', event.target.value)
                            }
                            className="mt-2 w-full rounded-lg border p-3"
                        >
                            <option value="">Select a delivery city</option>
                            {ameexCities.map((city) => (
                                <option key={city.id} value={city.id}>
                                    {city.name}
                                </option>
                            ))}
                        </select>
                        {ameexCities.length === 0 && (
                            <span role="status" className="mt-1 block text-sm text-slate-600">
                                Delivery cities are unavailable. Refresh the page to try again.
                            </span>
                        )}
                        {errors?.city && (
                            <p className="mt-1 text-sm text-red-500">
                                {errors.city}
                            </p>
                        )}
                    </label>

                    <label className="block text-sm font-medium">
                        Postal Code (optional)
                        <input
                            type="text"
                            value={data.shipping_postal_code}
                            aria-invalid={Boolean(errors?.shipping_postal_code)}
                            onChange={(event) =>
                                setData(
                                    'shipping_postal_code',
                                    event.target.value,
                                )
                            }
                            placeholder="Postal Code"
                            className="mt-2 w-full rounded-lg border p-3"
                        />
                        {errors?.shipping_postal_code && (
                            <p className="mt-1 text-sm text-red-500">
                                {errors.shipping_postal_code}
                            </p>
                        )}
                    </label>
                </div>
            </div>
        </section>
    );
}
