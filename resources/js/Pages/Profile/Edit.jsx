import AdminStatusBadge from '@/Components/Admin/AdminStatusBadge';
import DownloadList from '@/Components/Store/DownloadList';
import StoreLayout from '@/Layouts/StoreLayout';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowUpRight,
    BadgeCheck,
    Calendar,
    ChevronLeft,
    ChevronRight,
    Download,
    LayoutDashboard,
    LogOut,
    Package,
    ShieldCheck,
    ShoppingBag,
    Sparkles,
    Store,
    UserRound,
} from 'lucide-react';
import { useState } from 'react';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';

const orderLabels = {
    pending: 'En attente',
    paid: 'Payée',
    confirmed: 'Confirmée',
    processing: 'En préparation',
    shipped: 'Expédiée',
    out_for_delivery: 'En livraison',
    delivered: 'Livrée',
    returned: 'Retournée',
    cancelled: 'Annulée',
};

const paymentLabels = {
    pending: 'En attente',
    paid: 'Payé',
    failed: 'Échec',
    refunded: 'Remboursé',
};

const currency = new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' });
const dateFormat = new Intl.DateTimeFormat('fr-MA', { dateStyle: 'medium', timeZone: 'UTC' });

function getInitials(name = '') {
    return (
        name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase() ?? '')
            .join('') || 'FY'
    );
}

const tabs = [
    { id: 'all', label: 'Vue d’ensemble', icon: Sparkles },
    { id: 'orders', label: 'Commandes', icon: ShoppingBag },
    { id: 'downloads', label: 'Téléchargements', icon: Download },
    { id: 'settings', label: 'Profil & Sécurité', icon: ShieldCheck },
];

export default function Edit({ mustVerifyEmail, status, orders, downloads }) {
    const { auth } = usePage().props;
    const user = auth.user;
    const [activeTab, setActiveTab] = useState('all');

    const totalOrders = orders?.total ?? orders?.data?.length ?? 0;
    const totalDownloads = downloads?.total ?? downloads?.data?.length ?? 0;
    const isAdmin = user?.role === 'admin';
    const isVerified = Boolean(user?.email_verified_at);

    const showOrders = activeTab === 'all' || activeTab === 'orders';
    const showDownloads = activeTab === 'all' || activeTab === 'downloads';
    const showSettings = activeTab === 'all' || activeTab === 'settings';

    return (
        <StoreLayout>
            <Head title="Mon compte" />

            <div className="min-h-screen bg-[#f7f8f4] pb-16 pt-8 font-inter text-slate-900" lang="fr">
                <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6 lg:px-8">
                    {/* HERO / MEMBER IDENTITY BANNER */}
                    <section
                        aria-label="Profil utilisateur"
                        className="relative overflow-hidden rounded-3xl bg-[#0b0c0e] p-6 text-white shadow-[0_20px_50px_rgba(11,12,14,0.18)] sm:p-8 lg:p-10"
                    >
                        {/* Subtle ambient lime glow */}
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[var(--color-primary)]/15 blur-3xl"
                        />
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-[var(--color-primary)]/10 blur-3xl"
                        />

                        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
                                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-primary)] font-archivo text-xl text-slate-950 shadow-[0_0_25px_color-mix(in_srgb,var(--color-primary)_40%,transparent)] sm:h-20 sm:w-20 sm:text-2xl">
                                    {getInitials(user?.name)}
                                </div>

                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                                            <UserRound className="h-3 w-3" aria-hidden="true" />
                                            {isAdmin ? 'Administrateur' : 'Membre Fit Youness'}
                                        </span>
                                        <span
                                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                                isVerified
                                                    ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300'
                                                    : 'border-amber-400/30 bg-amber-400/10 text-amber-300'
                                            }`}
                                        >
                                            <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                                            {isVerified ? 'Compte vérifié' : 'Vérification en attente'}
                                        </span>
                                    </div>

                                    <h1 className="mt-2 truncate font-archivo text-2xl uppercase tracking-tight text-white sm:text-3xl lg:text-4xl">
                                        {user?.name || 'Mon compte'}
                                    </h1>
                                    <p className="mt-1 truncate text-sm text-slate-300">{user?.email}</p>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5">
                                {isAdmin && (
                                    <Link
                                        href={route('admin.dashboard')}
                                        className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-[var(--color-primary-hover)] active:scale-[0.98]"
                                    >
                                        <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                                        Administration
                                    </Link>
                                )}
                                <Link
                                    href={route('store.index')}
                                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:border-white/30 hover:bg-white/10"
                                >
                                    <Store className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                                    Boutique
                                </Link>
                                <Link
                                    href={route('logout')}
                                    method="post"
                                    as="button"
                                    className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm font-semibold text-rose-200 transition hover:bg-rose-500/20 hover:text-white"
                                >
                                    <LogOut className="h-4 w-4" aria-hidden="true" />
                                    Se déconnecter
                                </Link>
                            </div>
                        </div>

                        {/* QUICK KPI METRICS */}
                        <div className="relative mt-7 grid grid-cols-1 gap-3 border-t border-white/10 pt-6 sm:grid-cols-3">
                            <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3.5">
                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                        Commandes passées
                                    </p>
                                    <p className="mt-1 font-archivo text-2xl text-white tabular-nums">{totalOrders}</p>
                                </div>
                                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-primary)]/15 text-[var(--color-primary)]">
                                    <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                                </span>
                            </div>

                            <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3.5">
                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                        Bibliothèque digitale
                                    </p>
                                    <p className="mt-1 font-archivo text-2xl text-white tabular-nums">{totalDownloads}</p>
                                </div>
                                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-primary)]/15 text-[var(--color-primary)]">
                                    <Download className="h-5 w-5" aria-hidden="true" />
                                </span>
                            </div>

                            <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3.5">
                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                        Accès espace client
                                    </p>
                                    <p className="mt-1 font-archivo text-lg uppercase text-[var(--color-primary)]">
                                        {isAdmin ? 'Admin Pro' : 'Actif'}
                                    </p>
                                </div>
                                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-primary)]/15 text-[var(--color-primary)]">
                                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                                </span>
                            </div>
                        </div>
                    </section>

                    {/* SECTION TABS */}
                    <nav
                        aria-label="Sections du compte"
                        className="flex w-full gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-sm sm:w-fit"
                    >
                        {tabs.map((tab) => {
                            const Icon = tab.icon;
                            const active = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setActiveTab(tab.id)}
                                    aria-pressed={active}
                                    className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold uppercase tracking-wide transition sm:text-sm sm:normal-case sm:tracking-normal ${
                                        active
                                            ? 'bg-slate-950 text-[var(--color-primary)] shadow-sm'
                                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
                                    }`}
                                >
                                    <Icon className="h-4 w-4" aria-hidden="true" />
                                    <span>{tab.label}</span>
                                </button>
                            );
                        })}
                    </nav>

                    {/* MAIN CONTENT GRID */}
                    <div
                        className={`grid gap-6 ${
                            activeTab === 'all' ? 'lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]' : 'grid-cols-1'
                        }`}
                    >
                        {(showOrders || showDownloads) && (
                            <div className="space-y-6">
                                {showOrders && (
                                    <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-7">
                                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
                                            <div className="flex items-center gap-3">
                                                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-[var(--color-primary)]">
                                                    <Package className="h-5 w-5" aria-hidden="true" />
                                                </span>
                                                <div>
                                                    <h2 className="font-archivo text-lg uppercase tracking-wide text-slate-950">
                                                        Mes commandes
                                                    </h2>
                                                    <p className="text-xs text-slate-500">
                                                        Suivez l’état de préparation et de paiement de vos achats.
                                                    </p>
                                                </div>
                                            </div>
                                            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700 tabular-nums">
                                                {totalOrders} commande{totalOrders > 1 ? 's' : ''}
                                            </span>
                                        </div>

                                        {orders.data.length === 0 ? (
                                            <div className="py-10 text-center">
                                                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                                                    <ShoppingBag className="h-6 w-6" aria-hidden="true" />
                                                </div>
                                                <p className="mt-4 text-sm font-semibold text-slate-800">
                                                    Vous n’avez pas encore passé de commande.
                                                </p>
                                                <p className="mt-1 text-xs text-slate-500">
                                                    Découvrez nos programmes digitaux, équipements et suppléments.
                                                </p>
                                                <Link
                                                    href={route('store.index')}
                                                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-[var(--color-primary-hover)]"
                                                >
                                                    Découvrir la boutique
                                                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                                                </Link>
                                            </div>
                                        ) : (
                                            <ul className="mt-5 space-y-3">
                                                {orders.data.map((order) => (
                                                    <li
                                                        key={order.id}
                                                        className="group rounded-2xl border border-slate-200/80 bg-slate-50/40 p-4 transition-all hover:border-[var(--color-primary)]/70 hover:bg-white hover:shadow-md"
                                                    >
                                                        <div className="flex flex-wrap items-center justify-between gap-4">
                                                            <div className="min-w-0">
                                                                <div className="flex flex-wrap items-center gap-2.5">
                                                                    <Link
                                                                        href={route('orders.show', order.id)}
                                                                        className="font-archivo text-sm tracking-wide text-slate-950 transition group-hover:text-slate-700 hover:underline"
                                                                    >
                                                                        {order.order_number}
                                                                    </Link>
                                                                    <AdminStatusBadge
                                                                        status={order.status}
                                                                        label={orderLabels[order.status] ?? 'À vérifier'}
                                                                    />
                                                                    <AdminStatusBadge
                                                                        status={order.payment_status}
                                                                        label={paymentLabels[order.payment_status] ?? 'À vérifier'}
                                                                    />
                                                                </div>
                                                                <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500">
                                                                    <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                                                                    {dateFormat.format(new Date(order.date))}
                                                                </p>
                                                            </div>

                                                            <div className="flex items-center gap-4">
                                                                <p className="text-base font-extrabold text-slate-950 tabular-nums">
                                                                    {currency.format(order.total)}
                                                                </p>
                                                                <Link
                                                                    href={route('orders.show', order.id)}
                                                                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 shadow-xs transition hover:border-slate-950 hover:bg-slate-950 hover:text-[var(--color-primary)]"
                                                                >
                                                                    Détails
                                                                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                                                                </Link>
                                                            </div>
                                                        </div>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}

                                        {(orders.prev_page_url || orders.next_page_url) && (
                                            <nav
                                                aria-label="Pages de commandes"
                                                className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs font-semibold text-slate-600"
                                            >
                                                {orders.prev_page_url ? (
                                                    <Link
                                                        href={orders.prev_page_url}
                                                        preserveScroll
                                                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 hover:bg-slate-50"
                                                    >
                                                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                                                        Précédent
                                                    </Link>
                                                ) : (
                                                    <span />
                                                )}
                                                <span>
                                                    Page {orders.current_page} sur {orders.last_page}
                                                </span>
                                                {orders.next_page_url ? (
                                                    <Link
                                                        href={orders.next_page_url}
                                                        preserveScroll
                                                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 hover:bg-slate-50"
                                                    >
                                                        Suivant
                                                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                                                    </Link>
                                                ) : (
                                                    <span />
                                                )}
                                            </nav>
                                        )}
                                    </section>
                                )}

                                {showDownloads && (
                                    <div className="space-y-4">
                                        <DownloadList downloads={downloads.data} />
                                        {(downloads.prev_page_url || downloads.next_page_url) && (
                                            <nav
                                                aria-label="Pages de téléchargements"
                                                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-xs font-semibold text-slate-600"
                                            >
                                                {downloads.prev_page_url ? (
                                                    <Link
                                                        href={downloads.prev_page_url}
                                                        preserveScroll
                                                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-slate-800 hover:bg-slate-50"
                                                    >
                                                        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                                                        Précédent
                                                    </Link>
                                                ) : (
                                                    <span />
                                                )}
                                                <span>
                                                    Page {downloads.current_page} sur {downloads.last_page}
                                                </span>
                                                {downloads.next_page_url ? (
                                                    <Link
                                                        href={downloads.next_page_url}
                                                        preserveScroll
                                                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-slate-800 hover:bg-slate-50"
                                                    >
                                                        Suivant
                                                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                                                    </Link>
                                                ) : (
                                                    <span />
                                                )}
                                            </nav>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}

                        {showSettings && (
                            <div className="space-y-6">
                                <UpdateProfileInformationForm
                                    mustVerifyEmail={mustVerifyEmail}
                                    status={status}
                                    className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-7"
                                />
                                <UpdatePasswordForm className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-7" />
                                <DeleteUserForm className="rounded-3xl border border-rose-200/80 bg-white p-6 shadow-sm sm:p-7" />
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </StoreLayout>
    );
}
