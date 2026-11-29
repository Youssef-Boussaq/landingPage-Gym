
import { useForm } from '@inertiajs/react';
import { useState } from 'react';

export default function useCheckout(checkoutMode = 'cart') {
    const [checkoutToken] = useState(() => globalThis.crypto?.randomUUID?.() ?? null);
    const {
        data,
        setData,
        post,
        processing,
        errors,
        reset,
    } = useForm({
        checkout_mode: checkoutMode,
        checkout_token: checkoutToken,

        customer_name: '',
        customer_email: '',
        customer_phone: '',

        shipping_address: '',
        city: '',
        shipping_postal_code: '',

        payment_method: 'stripe',
    });

    const submit = (event) => {
        event.preventDefault();

        post(route('checkout.store'));
    };

    return {
        data,
        setData,
        errors,
        processing,
        reset,
        submit,
    };
}

