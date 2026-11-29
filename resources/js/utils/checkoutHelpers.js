const SHIPPING_THRESHOLD_IN_CENTIMES = 25_000;

function toCentimes(amount) {
    return Math.round(Number(amount) * 100);
}

export function subtotalForItems(items) {
    return items.reduce(
        (total, item) => total + toCentimes(item.price ?? 0) * Number(item.quantity ?? 0),
        0,
    ) / 100;
}

export function shippingFeeForSubtotal(subtotal) {
    return toCentimes(subtotal) > SHIPPING_THRESHOLD_IN_CENTIMES ? 0 : 35;
}

export function amountUntilFreeShipping(subtotal) {
    return Math.max(0, SHIPPING_THRESHOLD_IN_CENTIMES + 1 - toCentimes(subtotal)) / 100;
}
