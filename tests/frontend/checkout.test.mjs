import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import {
    amountUntilFreeShipping,
    shippingFeeForSubtotal,
    subtotalForItems,
} from '../../resources/js/utils/checkoutHelpers.js';

test('checkout totals preserve the free-delivery boundary in centimes', () => {
    const subtotal = subtotalForItems([
        { price: 32.13, quantity: 3 },
        { price: 153.61, quantity: 1 },
    ]);

    assert.equal(subtotal, 250);
    assert.equal(shippingFeeForSubtotal(249.99), 35);
    assert.equal(shippingFeeForSubtotal(subtotal), 35);
    assert.equal(shippingFeeForSubtotal(250.01), 0);
    assert.equal(amountUntilFreeShipping(subtotal), 0.01);
});

test('checkout renders delivery cities in both modes and handles an empty list', async () => {
    const fixtureId = '\0fixture:checkout-state';
    const server = await createServer({
        configFile: false,
        oxc: { jsx: { runtime: 'automatic' } },
        optimizeDeps: { noDiscovery: true },
        server: { middlewareMode: true, ws: false },
        plugins: [{
            name: 'fixture-checkout-state',
            resolveId(id) {
                if (id.endsWith('/hooks/Store/Checkout/useCheckout')) {
                    return fixtureId;
                }
            },
            load(id) {
                if (id === fixtureId) {
                    return `export default () => ({
                        data: { city: '', customer_phone: '', shipping_address: '', shipping_postal_code: '' },
                        setData() {}, submit() {}, errors: {}, processing: false,
                    });`;
                }
            },
        }],
    });

    try {
        const { default: CheckoutForm } = await server.ssrLoadModule(
            '/resources/js/Components/Store/Checkout/CheckoutForm.jsx',
        );
        const cities = [{ id: 42, name: 'Test City' }];

        for (const checkoutMode of ['cart', 'buy_now']) {
            const markup = renderToStaticMarkup(React.createElement(
                CheckoutForm,
                { ameexCities: cities, checkoutMode },
            ));
            assert.match(markup, /<option value="42">Test City<\/option>/);
            assert.doesNotMatch(markup, /<button[^>]*type="submit"[^>]* disabled=""/);
        }

        const unavailable = renderToStaticMarkup(React.createElement(CheckoutForm));
        assert.match(unavailable, /Les villes de livraison sont indisponibles/);
        assert.match(unavailable, /<button[^>]*type="submit"[^>]* disabled=""/);
        const digital = renderToStaticMarkup(React.createElement(CheckoutForm, { requiresShipping: false, requiresStripe: true }));
        assert.doesNotMatch(digital, /<select|value="cash"/);
        assert.match(digital, /Payer avec Stripe/);
        assert.doesNotMatch(digital, /<button[^>]*type="submit"[^>]* disabled=""/);
    } finally {
        await server.close();
    }
});
