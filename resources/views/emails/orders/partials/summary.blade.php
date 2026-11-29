@php
    $order->loadMissing('items.product', 'items.digitalDeliverable');
@endphp

<table width="100%" cellpadding="0" cellspacing="0" style="margin: 18px 0; border: 1px solid #e2e8f0; border-radius: 14px; background: #f8fafc;">
    <tr>
        <td style="padding: 16px 18px;">
            <p style="margin: 0 0 10px; font-size: 11px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #64748b;">
                Détails de la commande · {{ $order->order_number }}
            </p>
            @foreach ($order->items as $item)
                <div style="padding: 8px 0; border-top: 1px solid #e2e8f0;">
                    <strong style="color: #0f172a;">{{ $item->product?->title ?? 'Produit Fit Youness' }}</strong>
                    <span style="color: #64748b;"> × {{ $item->quantity }}</span>
                    @if ($item->isDigital())
                        @php
                            $ext = $item->digitalDeliverable
                                ? strtoupper(pathinfo($item->digitalDeliverable->original_name, PATHINFO_EXTENSION))
                                : 'DIGITAL';
                        @endphp
                        <span style="display: inline-block; margin-left: 6px; padding: 2px 8px; border-radius: 999px; background: #0b0c0e; color: #9de500; font-size: 10px; font-weight: 700; text-transform: uppercase;">
                            {{ $ext }}
                        </span>
                    @endif
                    <div style="margin-top: 2px; font-size: 13px; color: #475569;">
                        {{ number_format((float) $item->unit_price * $item->quantity, 2) }} MAD
                    </div>
                </div>
            @endforeach
            @if ((float) $order->shipping_fee > 0)
                <div style="margin-top: 8px; padding-top: 8px; border-top: 1px solid #e2e8f0; font-size: 13px; color: #475569;">
                    Frais de livraison : <strong>{{ number_format((float) $order->shipping_fee, 2) }} MAD</strong>
                </div>
            @endif
            <div style="margin-top: 10px; padding-top: 10px; border-top: 2px solid #cbd5e1; font-size: 15px; font-weight: 800; color: #0b0c0e;">
                Total : {{ number_format((float) $order->total_amount, 2) }} MAD
            </div>
        </td>
    </tr>
</table>
