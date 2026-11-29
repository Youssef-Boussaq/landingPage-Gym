const SHIPPING_THRESHOLD = 250;
const FIRST_FREE_SHIPPING_SUBTOTAL = 250.01;

export function shippingFeeForSubtotal(subtotal) {
    return Number(subtotal) > SHIPPING_THRESHOLD ? 0 : 35;
}

export function amountUntilFreeShipping(subtotal) {
    return Math.max(0, FIRST_FREE_SHIPPING_SUBTOTAL - Number(subtotal));
}
