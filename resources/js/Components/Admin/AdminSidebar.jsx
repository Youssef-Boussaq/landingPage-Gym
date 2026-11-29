import { Link, usePage } from '@inertiajs/react';
import {
    Bell,
    ChevronDown,
    Dumbbell,
    FolderTree,
    Image,
    Images,
    LayoutDashboard,
    LogOut,
    Megaphone,
    MessageSquareQuote,
    Package,
    PanelsTopLeft,
    Settings,
    ShoppingBag,
    Star,
    UserCog,
    UserRound,
    Users,
    X,
} from 'lucide-react';
import { useState } from 'react';

const sections = [
    {
        label: 'Vue d’ensemble',
        items: [{ label: 'Tableau de bord', href: 'admin.dashboard', icon: LayoutDashboard }],
    },
    {
        label: 'Commerce',
        items: [
            { label: 'Commandes', href: 'admin.orders.index', icon: ShoppingBag, badge: 'pendingOrdersCount', match: 'admin.orders.*' },
            { label: 'Produits', href: 'admin.products.index', icon: Package, badge: 'lowStockCount', match: 'admin.products.*' },
            { label: 'Catégories', href: 'admin.categories.index', icon: FolderTree, match: 'admin.categories.*' },
            { label: 'Clients', href: 'admin.customers.index', icon: Users, match: 'admin.customers.*' },
        ],
    },
    {
        label: 'Marketing',
        items: [
            { label: 'Promotions', href: 'admin.store-promotions.index', icon: Megaphone, match: 'admin.store-promotions.*' },
            { label: 'Avis produits', href: 'admin.product-reviews.index', icon: MessageSquareQuote, badge: 'pendingProductReviewsCount', match: 'admin.product-reviews.*' },
        ],
    },
    {
        label: 'Contenu',
        items: [
            { label: 'Page d’accueil', href: 'admin.hero.edit', icon: Image, match: 'admin.hero.*' },
            { label: 'À propos', href: 'admin.about.edit', icon: UserRound, match: 'admin.about.*' },
            { label: 'Services', href: 'admin.services.index', icon: Dumbbell, match: 'admin.services.*' },
            { label: 'Programmes', href: 'admin.programs.index', icon: PanelsTopLeft, match: 'admin.programs.*' },
            { label: 'Témoignages', href: 'admin.reviews.index', icon: Star, match: 'admin.reviews.*' },
            { label: 'Transformations', href: 'admin.transformations.index', icon: Images, match: 'admin.transformations.*' },
        ],
    },
    {
        label: 'Administration',
        items: [
            { label: 'Notifications', href: 'admin.notifications.index', icon: Bell, badge: 'unreadNotificationsCount', match: 'admin.notifications.*' },
            { label: 'Paramètres', href: 'admin.settings', icon: Settings, match: 'admin.settings*' },
        ],
    },
];

function getInitials(name = '') {
    return (
        name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase() ?? '')
            .join('') || 'AD'
    );
}

export default function AdminSidebar({ onNavigate, onClose, mobile = false, compact = false }) {
    const { adminNav, auth } = usePage().props;
    const [websiteOpen, setWebsiteOpen] = useState(
        sections[3].items.some((item) => route().current(item.match)),
    );

    const renderLink = (item) => {
        const Icon = item.icon;
        const active = route().current(item.match || item.href);
        const count = item.badge ? Number(adminNav?.[item.badge] || 0) : 0;

        return (
            <Link
                key={item.label}
                href={route(item.href)}
                onClick={onNavigate}
                aria-label={compact ? item.label : undefined}
                title={compact ? item.label : undefined}
                aria-current={active ? 'page' : undefined}
                className={`group relative flex min-h-10 items-center justify-between rounded-xl px-3 py-2 text-[13px] font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                    compact ? 'justify-center px-0' : ''
                } ${
                    active
                        ? 'bg-white/[0.09] text-white font-semibold ring-1 ring-white/10 shadow-sm'
                        : 'text-slate-400 hover:bg-white/[0.05] hover:text-slate-100'
                }`}
            >
                {active && !compact && (
                    <span
                        aria-hidden="true"
                        className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[var(--color-primary)]"
                    />
                )}
                <span className={`inline-flex items-center gap-3 ${compact ? 'justify-center' : 'min-w-0'}`}>
                    <Icon
                        aria-hidden="true"
                        className={`h-4 w-4 shrink-0 transition-colors ${
                            active
                                ? 'text-[var(--color-primary)]'
                                : 'text-slate-400 group-hover:text-white'
                        }`}
                    />
                    {!compact && <span className="truncate">{item.label}</span>}
                </span>
                {!compact && count > 0 && (
                    <span className="ml-2 shrink-0 rounded-full bg-[var(--color-primary)] px-2 py-0.5 text-[10px] font-extrabold text-slate-950 tabular-nums">
                        {count > 99 ? '99+' : count}
                    </span>
                )}
                {compact && count > 0 && (
                    <span
                        aria-hidden="true"
                        className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[var(--color-primary)] ring-2 ring-[#0b0c0e]"
                    />
                )}
            </Link>
        );
    };

    return (
        <nav
            aria-label="Navigation de l’administration"
            className={`no-scrollbar flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pb-4 pt-2 ${
                compact ? 'px-2' : 'px-3.5'
            }`}
        >
            {mobile && (
                <div className="flex items-center justify-between border-b border-white/10 pb-3 pt-1">
                    <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--color-primary)]">
                        Menu Admin
                    </span>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Fermer le menu"
                        className="rounded-xl p-2 text-slate-300 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                    >
                        <X aria-hidden="true" className="h-5 w-5" />
                    </button>
                </div>
            )}

            <div className="space-y-4">
                {sections.map((section) => {
                    const isWebsite = section.label === 'Contenu' && !compact;
                    const expanded = !isWebsite || websiteOpen;

                    return (
                        <section key={section.label} aria-label={section.label}>
                            {isWebsite ? (
                                <button
                                    type="button"
                                    onClick={() => setWebsiteOpen((open) => !open)}
                                    aria-expanded={websiteOpen}
                                    className="mb-1.5 flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                                >
                                    <span>{section.label}</span>
                                    <ChevronDown
                                        aria-hidden="true"
                                        className={`h-3.5 w-3.5 transition-transform duration-200 ${
                                            websiteOpen ? 'rotate-180 text-[var(--color-primary)]' : ''
                                        }`}
                                    />
                                </button>
                            ) : (
                                <h2
                                    className={
                                        compact
                                            ? 'sr-only'
                                            : 'mb-1.5 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500'
                                    }
                                >
                                    {section.label}
                                </h2>
                            )}
                            {expanded && (
                                <div
                                    className={`space-y-1 ${
                                        isWebsite ? 'ml-2 border-l border-white/10 pl-2' : ''
                                    }`}
                                >
                                    {section.items.map(renderLink)}
                                </div>
                            )}
                        </section>
                    );
                })}
            </div>

            {compact ? (
                <div className="mt-auto flex flex-col items-center gap-2 border-t border-white/10 pt-3">
                    <Link
                        href={route('profile.edit')}
                        onClick={onNavigate}
                        title="Mon profil"
                        aria-label="Mon profil"
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/15 text-xs font-extrabold text-[var(--color-primary)] transition hover:bg-[var(--color-primary)] hover:text-slate-950"
                    >
                        {getInitials(auth?.user?.name)}
                    </Link>
                    <Link
                        href={route('logout')}
                        method="post"
                        as="button"
                        title="Déconnexion"
                        aria-label="Déconnexion"
                        className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300"
                    >
                        <LogOut aria-hidden="true" className="h-4 w-4" />
                    </Link>
                </div>
            ) : (
                <div className="mt-auto rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                    <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/15 font-archivo text-xs text-[var(--color-primary)]">
                            {getInitials(auth?.user?.name)}
                        </span>
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-white">{auth?.user?.name}</p>
                            <p className="truncate text-[10px] font-medium uppercase tracking-wider text-slate-400">
                                Administrateur
                            </p>
                        </div>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-1.5 border-t border-white/10 pt-2.5">
                        <Link
                            href={route('profile.edit')}
                            onClick={onNavigate}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white/[0.06] px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:bg-white/15 hover:text-white"
                        >
                            <UserCog aria-hidden="true" className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                            <span>Mon profil</span>
                        </Link>
                        <Link
                            href={route('logout')}
                            method="post"
                            as="button"
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300 transition hover:bg-rose-500/20 hover:text-rose-200"
                        >
                            <LogOut aria-hidden="true" className="h-3.5 w-3.5" />
                            <span>Déconnexion</span>
                        </Link>
                    </div>
                </div>
            )}
        </nav>
    );
}
