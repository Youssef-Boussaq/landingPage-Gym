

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
}) {
    const checkout = useCheckout(checkoutMode);

    return (
        <form onSubmit={checkout.submit}>

            <CustomerInformation
                isAuthenticated={isAuthenticated}
                user={user}
                data={checkout.data}
                setData={checkout.setData}
                errors={checkout.errors}
            />

            <ShippingInformation
                data={checkout.data}
                setData={checkout.setData}
                errors={checkout.errors}
                ameexCities={ameexCities}
            />

            <PaymentMethod
                value={checkout.data.payment_method}
                onChange={(value) =>
                    checkout.setData(
                        'payment_method',
                        value
                    )
                }
                error={checkout.errors.payment_method}
            />

            <CheckoutSubmit
                processing={checkout.processing}
                unavailable={ameexCities.length === 0}
            />

        </form>
    )

}
