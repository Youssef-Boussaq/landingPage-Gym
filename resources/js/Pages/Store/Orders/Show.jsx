import React from 'react';
import { Head, Link } from '@inertiajs/react';
import StoreLayout from '@/Layouts/StoreLayout';
import DownloadList from '@/Components/Store/DownloadList';
import {
    Package,
    CreditCard,
    User,
    MapPin,
    CheckCircle2,
    Clock,
    Truck,
    ShieldCheck,
    Printer,
    Download,
    MailCheck,
    Sparkles,
    ArrowLeft,
} from 'lucide-react';

export default function Show({ order, downloads = [], requiresShipping = true }) {
    const formattedDate = new Date(order.created_at).toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });

    const isDigitalOnly = !requiresShipping;
    const isPaid = order.payment_status === 'paid';

    // Physical delivery stepper (only shown when order contains physical items)
    const physicalSteps = [
        { key: 'created', label: 'Commande reçue', icon: Clock },
        { key: 'confirmed', label: 'Confirmée', icon: CheckCircle2 },
        { key: 'shipped', label: "En cours d'expédition", icon: Truck },
        { key: 'delivered', label: 'Livrée', icon: Package },
    ];

    // Digital access stepper (shown for digital-only orders)
    const digitalSteps = [
        { key: 'created', label: 'Commande créée', done: true, icon: Clock },
        { key: 'paid', label: 'Paiement vérifié', done: isPaid, icon: CreditCard },
        { key: 'unlocked', label: 'Fichiers débloqués & envoyés', done: isPaid && downloads.length > 0, icon: Download },
    ];

    const getStepStatus = (stepKey) => {
        const orderStatuses = ['created', 'confirmed', 'shipped', 'delivered'];
        const currentIndex = orderStatuses.indexOf(order.status?.toLowerCase() || 'created');
        const stepIndex = orderStatuses.indexOf(stepKey);

        if (stepIndex < currentIndex) return 'completed';
        if (stepIndex === currentIndex) return 'current';
        return 'upcoming';
    };

    return (
        <StoreLayout>
            <Head title={`Commande ${order.order_number}`} />

            <div className="font-inter min-h-screen bg-[#f7f8f4] py-10">
                <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
                    {/* EN-TÊTE DE LA PAGE */}
                    <div className="mb-8 flex flex-col items-start justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
                        <div>
                            <div className="flex flex-wrap items-center gap-2.5">
                                <span className="font-archivo text-xs uppercase tracking-widest text-slate-500">
                                    {isDigitalOnly ? 'Accès Numérique Officiel' : 'Récapitulatif Officiel'}
                                </span>
                                <span className="inline-flex items-center rounded-full bg-slate-950 px-3 py-0.5 text-[11px] font-black uppercase text-[var(--color-primary)]">
                                    {isDigitalOnly && isPaid ? 'ACCÈS ACTIF' : order.status}
                                </span>
                            </div>
                            <h1 className="font-archivo mt-1.5 text-2xl font-black uppercase tracking-tight text-slate-950 sm:text-3xl">
                                Commande #{order.order_number}
                            </h1>
                            <p className="mt-1 text-xs text-slate-500">
                                Effectuée le <span className="font-medium text-slate-700">{formattedDate}</span>
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            <Link
                                href={route('store.index')}
                                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50"
                            >
                                <ArrowLeft className="h-4 w-4 text-slate-500" />
                                Boutique
                            </Link>
                            <button
                                type="button"
                                onClick={() => window.print()}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50"
                            >
                                <Printer className="h-4 w-4 text-slate-500" />
                                Imprimer
                            </button>
                        </div>
                    </div>

                    {/* DOWNLOAD INTERFACE AT TOP FOR PAID DIGITAL / MIXED ORDERS */}
                    {downloads.length > 0 && (
                        <div className="mb-8 space-y-4">
                            <DownloadList downloads={downloads} />
                            {order.customer_email && (
                                <div className="flex items-center gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
                                    <MailCheck className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                                    <span>
                                        Vos fichiers PDF et liens d’accès ont également été envoyés à{' '}
                                        <strong>{order.customer_email}</strong>.
                                    </span>
                                </div>
                            )}
                        </div>
                    )}

                    {/* DIGITAL ACCESS STEPPER VS PHYSICAL SHIPPING STEPPER */}
                    {isDigitalOnly ? (
                        <div className="mb-8 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                            <div className="mb-6 flex items-center justify-between gap-3">
                                <h2 className="font-archivo flex items-center gap-2 text-xs uppercase tracking-wider text-slate-500">
                                    <Sparkles className="h-4 w-4 text-[var(--color-primary-dark)]" aria-hidden="true" />
                                    Statut de livraison numérique
                                </h2>
                                <span className="rounded-full bg-[var(--color-primary)]/20 px-3 py-0.5 text-[11px] font-bold text-slate-900">
                                    Aucune expédition physique
                                </span>
                            </div>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                {digitalSteps.map((step) => {
                                    const StepIcon = step.icon;
                                    return (
                                        <div
                                            key={step.key}
                                            className={`flex items-center gap-3.5 rounded-2xl border p-4 ${
                                                step.done
                                                    ? 'border-[var(--color-primary)]/60 bg-[var(--color-primary)]/10'
                                                    : 'border-slate-100 bg-slate-50'
                                            }`}
                                        >
                                            <div
                                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                                    step.done
                                                        ? 'bg-slate-950 text-[var(--color-primary)]'
                                                        : 'bg-slate-200 text-slate-400'
                                                }`}
                                            >
                                                <StepIcon className="h-5 w-5" />
                                            </div>
                                            <span
                                                className={`text-xs font-bold ${
                                                    step.done ? 'text-slate-950' : 'text-slate-500'
                                                }`}
                                            >
                                                {step.label}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ) : (
                        <div className="mb-8 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                            <h2 className="font-archivo mb-6 text-xs uppercase tracking-wider text-slate-400">
                                État d'avancement
                            </h2>
                            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                                {physicalSteps.map((step) => {
                                    const status = getStepStatus(step.key);
                                    const StepIcon = step.icon;

                                    return (
                                        <div key={step.key} className="flex flex-col items-center text-center">
                                            <div
                                                className={`flex h-10 w-10 items-center justify-center rounded-full transition-all ${
                                                    status === 'completed'
                                                        ? 'bg-slate-900 text-[var(--color-primary)]'
                                                        : status === 'current'
                                                            ? 'bg-[var(--color-primary)] text-slate-950 ring-4 ring-[var(--color-primary)]/20'
                                                            : 'bg-slate-100 text-slate-300'
                                                }`}
                                            >
                                                <StepIcon className="h-5 w-5" />
                                            </div>
                                            <span
                                                className={`mt-3 text-xs ${
                                                    status === 'current'
                                                        ? 'font-bold text-slate-900'
                                                        : 'font-medium text-slate-500'
                                                }`}
                                            >
                                                {step.label}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* CONTENU PRINCIPAL */}
                    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
                        {/* COLONNE GAUCHE : LISTE DES PRODUITS & TOTAL */}
                        <div className="space-y-6 lg:col-span-2">
                            <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
                                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/50 px-6 py-4">
                                    <h2 className="font-archivo flex items-center gap-2 text-xs uppercase tracking-wider text-slate-900">
                                        <Package className="h-4 w-4 text-slate-500" />
                                        Articles commandés ({order.items.length})
                                    </h2>
                                </div>

                                <ul className="divide-y divide-slate-100">
                                    {order.items.map((item) => {
                                        const isDigitalItem =
                                            item.product_type === 'digital' || item.product?.type === 'digital';
                                        return (
                                            <li key={item.id} className="p-6 sm:flex sm:items-center sm:gap-6">
                                                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                                                    {item.product?.primary_image ? (
                                                        <img
                                                            src={`/storage/${item.product.primary_image.path}`}
                                                            alt={item.product.title}
                                                            className="h-full w-full object-cover object-center"
                                                        />
                                                    ) : (
                                                        <div className="flex h-full w-full items-center justify-center text-slate-300">
                                                            <Package className="h-8 w-8" />
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="mt-4 flex-1 sm:mt-0">
                                                    <div className="flex justify-between gap-4">
                                                        <div>
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <h3 className="text-sm font-semibold text-slate-900">
                                                                    {item.product?.title || 'Produit sans titre'}
                                                                </h3>
                                                                {isDigitalItem && (
                                                                    <span className="rounded-full bg-slate-950 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                                                                        Numérique
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="mt-0.5 text-xs text-slate-500">
                                                                Prix unitaire :{' '}
                                                                <span className="font-medium text-slate-700">
                                                                    {item.unit_price} MAD
                                                                </span>
                                                            </p>
                                                        </div>
                                                        <p className="text-sm font-bold text-slate-900 tabular-nums">
                                                            {(item.unit_price * item.quantity).toFixed(2)} MAD
                                                        </p>
                                                    </div>
                                                    <div className="mt-3 flex items-center text-xs text-slate-500">
                                                        <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                                                            Qté : {item.quantity}
                                                        </span>
                                                    </div>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>

                                {/* Récapitulatif financier */}
                                <div className="space-y-3 border-t border-slate-100 bg-slate-50/50 p-6">
                                    <div className="flex justify-between text-xs text-slate-500">
                                        <span>Sous-total</span>
                                        <span className="font-medium text-slate-700">{order.total_amount} MAD</span>
                                    </div>
                                    <div className="flex justify-between text-xs text-slate-500">
                                        <span>{isDigitalOnly ? 'Mode de remise' : 'Frais de livraison'}</span>
                                        <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                                            {isDigitalOnly
                                                ? 'Accès numérique instantané (0.00 MAD)'
                                                : Number(order.shipping_fee) > 0
                                                    ? `${order.shipping_fee} MAD`
                                                    : 'Inclus / Gratuit'}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                                        <p className="font-archivo text-xs uppercase tracking-wider text-slate-900">
                                            Montant Total
                                        </p>
                                        <span className="rounded-xl bg-[var(--color-primary)] px-3.5 py-1 text-xl font-black text-slate-950 shadow-xs">
                                            {order.total_amount} MAD
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Badge de garantie */}
                            <div className="flex items-center gap-3 rounded-2xl border border-slate-200/60 bg-white p-4 text-xs text-slate-600 shadow-xs">
                                <ShieldCheck className="h-5 w-5 shrink-0 text-slate-900" />
                                <span>
                                    Achat protégé et vérifié par notre service client. Pour toute assistance, munissez-vous du numéro de commande.
                                </span>
                            </div>
                        </div>

                        {/* COLONNE DROITE : INFOS CLIENT, LIVRAISON (SI PHYSIQUE), PAIEMENT */}
                        <div className="space-y-6">
                            {/* CLIENT */}
                            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                                <h2 className="font-archivo mb-4 flex items-center gap-2 border-b border-slate-100 pb-2 text-xs uppercase tracking-wider text-slate-900">
                                    <User className="h-4 w-4 text-slate-400" />
                                    Informations Client
                                </h2>
                                <dl className="space-y-3 text-xs">
                                    <div>
                                        <dt className="text-slate-400">Nom complet</dt>
                                        <dd className="mt-0.5 font-semibold text-slate-900">{order.customer_name}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-slate-400">Email</dt>
                                        <dd className="mt-0.5 font-medium text-slate-900">{order.customer_email}</dd>
                                    </div>
                                    {order.customer_phone && (
                                        <div>
                                            <dt className="text-slate-400">Téléphone</dt>
                                            <dd className="mt-0.5 font-medium text-slate-900">
                                                {order.customer_phone}
                                            </dd>
                                        </div>
                                    )}
                                </dl>
                            </div>

                            {requiresShipping && (
                                <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                                    <h2 className="font-archivo mb-4 flex items-center gap-2 border-b border-slate-100 pb-2 text-xs uppercase tracking-wider text-slate-900">
                                        <MapPin className="h-4 w-4 text-slate-400" />
                                        Adresse de Livraison
                                    </h2>
                                    <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs font-medium leading-relaxed text-slate-800">
                                        {order.shipping_address}
                                        <br />
                                        {order.postal_code && `${order.postal_code}, `}
                                        {order.city}
                                    </div>
                                </div>
                            )}

                            {/* PAIEMENT */}
                            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                                <h2 className="font-archivo mb-4 flex items-center gap-2 border-b border-slate-100 pb-2 text-xs uppercase tracking-wider text-slate-900">
                                    <CreditCard className="h-4 w-4 text-slate-400" />
                                    Paiement
                                </h2>
                                <dl className="space-y-3 text-xs">
                                    <div className="flex items-center justify-between">
                                        <dt className="text-slate-400">Méthode</dt>
                                        <dd className="rounded bg-slate-100 px-2 py-0.5 font-bold capitalize text-slate-900">
                                            {order.payment_method}
                                        </dd>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <dt className="text-slate-400">Statut</dt>
                                        <dd>
                                            <span
                                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                                    order.payment_status === 'paid'
                                                        ? 'bg-[var(--color-primary)] text-slate-950'
                                                        : 'bg-amber-100 text-amber-800'
                                                }`}
                                            >
                                                {order.payment_status?.toUpperCase()}
                                            </span>
                                        </dd>
                                    </div>
                                    {order.transaction_id && order.payment_method !== 'cash' && (
                                        <div className="border-t border-slate-100 pt-2">
                                            <dt className="mb-1 text-slate-400">ID de Transaction</dt>
                                            <dd className="break-all rounded-lg bg-slate-100 p-2 font-mono text-[10px] text-slate-700">
                                                {order.transaction_id}
                                            </dd>
                                        </div>
                                    )}
                                </dl>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </StoreLayout>
    );
}
