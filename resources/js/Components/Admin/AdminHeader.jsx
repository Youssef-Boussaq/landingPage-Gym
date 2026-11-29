import Dropdown from '@/Components/Dropdown';
import { Link, usePage } from '@inertiajs/react';
import {
    Bell,
    ChevronDown,
    ExternalLink,
    Globe,
    LayoutDashboard,
    LogOut,
    Menu,
    PanelLeftClose,
    PanelLeftOpen,
    Settings,
    Store,
    UserRound,
} from 'lucide-react';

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

export default function AdminHeader({ title, onMenuClick, menuExpanded = false, compact, onToggleCompact }) {
    const { auth, adminNav } = usePage().props;
    const user = auth?.user;
    const unreadCount = Number(adminNav?.unreadNotificationsCount || 0);

    return (
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md lg:px-8">
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                <button
                    type="button"
                    onClick={onMenuClick}
                    aria-expanded={menuExpanded}
                    aria-controls="admin-mobile-navigation"
                    className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] lg:hidden"
                    aria-label="Ouvrir le menu"
                >
                    <Menu className="h-5 w-5" />
                </button>
                <button
                    type="button"
                    onClick={onToggleCompact}
                    aria-expanded={!compact}
                    aria-controls="admin-desktop-navigation"
                    aria-label={compact ? 'Développer le menu' : 'Réduire le menu'}
                    className="hidden rounded-xl border border-slate-200/80 bg-white p-2 text-slate-700 shadow-xs transition hover:bg-slate-100 hover:text-slate-950 lg:inline-flex"
                >
                    {compact ? (
                        <PanelLeftOpen size={18} aria-hidden="true" />
                    ) : (
                        <PanelLeftClose size={18} aria-hidden="true" />
                    )}
                </button>

                <nav aria-label="Fil d’Ariane" className="flex min-w-0 items-center gap-2 text-sm">
                    <Link
                        href={route('admin.dashboard')}
                        className="hidden items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold uppercase tracking-wider text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 sm:inline-flex"
                    >
                        Administration
                    </Link>
                    <span aria-hidden="true" className="hidden text-slate-300 sm:inline">
                        /
                    </span>
                    <span aria-current="page" className="truncate font-bold text-slate-950">
                        {title || 'Tableau de bord'}
                    </span>
                </nav>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5">
                <Link
                    href={route('admin.notifications.index')}
                    aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} non lue(s)` : 'Notifications'}
                    className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-700 shadow-xs transition hover:bg-slate-50 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                >
                    <Bell aria-hidden="true" className="h-4 w-4" />
                    {unreadCount > 0 && (
                        <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow-xs">
                            {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                    )}
                </Link>

                <Link
                    href="/"
                    className="hidden items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 hover:text-slate-950 md:inline-flex"
                    title="Accueil du site"
                >
                    <Globe className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                    <span>Site</span>
                </Link>

                <Link
                    href={route('store.index')}
                    className="hidden items-center gap-1.5 rounded-xl bg-slate-950 px-3 py-2 text-xs font-bold text-[var(--color-primary)] shadow-xs transition hover:bg-slate-800 sm:inline-flex"
                >
                    <Store className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Voir la boutique</span>
                    <ExternalLink className="h-3 w-3 opacity-75" aria-hidden="true" />
                </Link>

                <Dropdown>
                    <Dropdown.Trigger>
                        <button
                            type="button"
                            aria-label={`Compte utilisateur : ${user?.name || 'Admin'}`}
                            className="inline-flex max-w-[44vw] items-center gap-2 rounded-xl border border-slate-200/80 bg-white py-1.5 pl-1.5 pr-2.5 text-sm font-semibold text-slate-800 shadow-xs transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                        >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-950 font-archivo text-[11px] text-[var(--color-primary)]">
                                {getInitials(user?.name)}
                            </span>
                            <span className="hidden truncate sm:inline">{user?.name || 'Admin'}</span>
                            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                        </button>
                    </Dropdown.Trigger>
                    <Dropdown.Content>
                        <div className="border-b border-slate-100 px-4 py-2.5">
                            <p className="truncate text-xs font-bold text-slate-900">{user?.name || 'Admin'}</p>
                            <p className="truncate text-[11px] text-slate-500">{user?.email}</p>
                        </div>
                        <Dropdown.Link href={route('admin.dashboard')} className="flex items-center gap-2">
                            <LayoutDashboard className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                            Tableau de bord
                        </Dropdown.Link>
                        <Dropdown.Link href={route('profile.edit')} className="flex items-center gap-2">
                            <UserRound className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                            Mon profil
                        </Dropdown.Link>
                        <Dropdown.Link href={route('admin.settings')} className="flex items-center gap-2">
                            <Settings className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                            Paramètres
                        </Dropdown.Link>
                        <div className="border-t border-slate-100">
                            <Dropdown.Link
                                href={route('logout')}
                                method="post"
                                as="button"
                                className="flex items-center gap-2 text-rose-700 hover:bg-rose-50"
                            >
                                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                                Déconnexion
                            </Dropdown.Link>
                        </div>
                    </Dropdown.Content>
                </Dropdown>
            </div>
        </header>
    );
}
