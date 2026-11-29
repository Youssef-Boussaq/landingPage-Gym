

import { LayoutDashboard, User } from 'lucide-react';
import { Link } from '@inertiajs/react';

import CartButton from '../Store/Cart/CartButton';
import NotificationBell from '../Notification/NotificationBell';

export default function MobileHeader({
    user,
    cartCount = 0,
    onOpenCart,
}) {
    const profileHref = user ? '/profile' : '/login';
    const profileLabel = user ? 'Profile' : 'Login';
    const isAdmin = user?.role === 'admin';

    return (
        <header
            className="
                fixed
                inset-x-0
                top-0
                z-40
                flex
                items-center
                justify-between
                bg-white/90
                backdrop-blur-md
                border-b
                border-black/5
                px-5
                py-4
                md:hidden
            "
        >
            {/* LEFT */}
            <div className="flex items-center gap-3">
                {isAdmin && (
                    <Link
                        href={route('admin.dashboard')}
                        aria-label="Tableau de bord Admin"
                        title="Tableau de bord Admin"
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-950 text-[var(--color-primary)] shadow-sm transition-transform duration-200 hover:scale-105 active:scale-95"
                    >
                        <LayoutDashboard aria-hidden="true" className="h-4 w-4" />
                    </Link>
                )}

                <Link
                    href={profileHref}
                    aria-label={profileLabel}
                    title={user ? 'Mon profil' : 'Connexion'}
                    className="
                        flex h-9 w-9 items-center justify-center rounded-full
                        bg-slate-100 text-slate-800
                        transition-all
                        duration-200
                        hover:bg-slate-200
                        active:scale-95
                    "
                >
                    {user?.avatar ? (
                        <img
                            src={user.avatar}
                            alt={user.name || 'Avatar'}
                            width="36"
                            height="36"
                            decoding="async"
                            className="
                                h-9
                                w-9
                                rounded-full
                                border
                                border-black/10
                                object-cover
                            "
                        />
                    ) : (
                        <User
                            aria-hidden="true"
                            className="h-4 w-4"
                        />
                    )}
                </Link>

                <CartButton
                    onClick={onOpenCart}
                    count={cartCount}
                />
            </div>

            {/* RIGHT */}
            <div className="flex items-center gap-4">
                <NotificationBell variant="dark" />
            </div>
        </header>
    );

}