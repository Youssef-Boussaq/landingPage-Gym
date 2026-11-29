import React from 'react';

import CustomerInformation from './CustomerInformation';
import ShippingInformation from './ShippingInformation';
import PaymentMethod from './PaymentMethod';
import CheckoutSubmit from './CheckoutSubmit';

import useCheckout from '../../../hooks/Store/Checkout/useCheckout';

export default function CheckoutForm({
    isAuthenticated,
    user,
    ameexCities = [],
    checkoutMode = 'cart',
    requiresShipping = true,
    requiresStripe = false,
}) {
    const checkout = useCheckout(checkoutMode);

    return (
        <form onSubmit={checkout.submit} className="space-y-6">
            <CustomerInformation
                isAuthenticated={isAuthenticated}
                user={user}
                data={checkout.data}
                setData={checkout.setData}
                errors={checkout.errors}
                emailRequired={requiresStripe}
            />

            {requiresShipping && (
                <ShippingInformation
                    data={checkout.data}
                    setData={checkout.setData}
                    errors={checkout.errors}
                    ameexCities={ameexCities}
                />
            )}

            <PaymentMethod
                stepNumber={requiresShipping ? '03' : '02'}
                value={checkout.data.payment_method}
                onChange={(value) => checkout.setData('payment_method', value)}
                error={checkout.errors.payment_method}
                stripeOnly={requiresStripe}
            />

            {checkout.errors.cart && (
                <p
                    role="alert"
                    className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
                >
                    {checkout.errors.cart}
                </p>
            )}

            <CheckoutSubmit
                processing={checkout.processing}
                unavailable={requiresShipping && ameexCities.length === 0}
                stripe={requiresStripe}
            />
        </form>
    );
}
