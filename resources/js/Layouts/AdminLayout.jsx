import AdminHeader from '@/Components/Admin/AdminHeader';
import AdminSidebar from '@/Components/Admin/AdminSidebar';
import { Dialog, DialogPanel, DialogTitle, Transition, TransitionChild } from '@headlessui/react';
import { Head, Link, usePage } from '@inertiajs/react';
import { Dumbbell } from 'lucide-react';
import { useState } from 'react';

export default function AdminLayout({ title, children }) {
    const { flash } = usePage().props;
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [compact, setCompact] = useState(false);

    return (
        <div className="min-h-screen bg-[#f7f8f4] font-inter text-slate-900" lang="fr">
            {title && <Head title={title} />}

            <div className="flex min-h-screen">
                <aside
                    id="admin-desktop-navigation"
                    className={`relative hidden shrink-0 flex-col border-r border-white/[0.08] bg-[#0b0c0e] motion-safe:transition-[width] duration-200 lg:sticky lg:top-0 lg:flex lg:h-screen ${
                        compact ? 'w-16' : 'w-64'
                    }`}
                >
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-16 left-0 right-0 h-32 bg-[var(--color-primary)]/10 blur-2xl"
                    />
                    <Link
                        href={route('admin.dashboard')}
                        aria-label="FIT YOUNESS · Administration"
                        className={`relative flex min-h-16 shrink-0 items-center gap-3 border-b border-white/[0.08] ${
                            compact ? 'justify-center' : 'px-4'
                        }`}
                    >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary)] text-slate-950 shadow-[0_0_20px_color-mix(in_srgb,var(--color-primary)_35%,transparent)]">
                            <Dumbbell className="h-5 w-5" aria-hidden="true" />
                        </span>
                        {!compact && (
                            <div className="min-w-0 leading-none">
                                <span className="block font-archivo text-sm tracking-wide text-white">
                                    FIT <span className="text-[var(--color-primary)]">YOUNESS</span>
                                </span>
                                <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                                    Admin Studio
                                </span>
                            </div>
                        )}
                    </Link>
                    <AdminSidebar compact={compact} />
                </aside>

                <Transition show={sidebarOpen} as="div">
                    <Dialog onClose={() => setSidebarOpen(false)} className="relative z-40 lg:hidden">
                        <TransitionChild
                            enter="ease-out duration-200"
                            enterFrom="opacity-0"
                            enterTo="opacity-100"
                            leave="ease-in duration-150"
                            leaveFrom="opacity-100"
                            leaveTo="opacity-0"
                        >
                            <div aria-hidden="true" className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs" />
                        </TransitionChild>
                        <div className="fixed inset-0 flex">
                            <TransitionChild
                                enter="transform transition ease-out duration-200"
                                enterFrom="-translate-x-full"
                                enterTo="translate-x-0"
                                leave="transform transition ease-in duration-150"
                                leaveFrom="translate-x-0"
                                leaveTo="-translate-x-full"
                            >
                                <DialogPanel
                                    as="aside"
                                    id="admin-mobile-navigation"
                                    className="flex h-full w-72 max-w-[85vw] flex-col overflow-y-auto border-r border-white/10 bg-[#0b0c0e] shadow-2xl"
                                >
                                    <DialogTitle className="sr-only">Navigation de l’administration</DialogTitle>
                                    <div className="flex items-center gap-3 border-b border-white/10 px-4 py-4">
                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary)] text-slate-950">
                                            <Dumbbell className="h-5 w-5" aria-hidden="true" />
                                        </span>
                                        <div>
                                            <span className="block font-archivo text-sm tracking-wide text-white">
                                                FIT <span className="text-[var(--color-primary)]">YOUNESS</span>
                                            </span>
                                            <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                                                Admin Studio
                                            </span>
                                        </div>
                                    </div>
                                    <AdminSidebar
                                        mobile
                                        onClose={() => setSidebarOpen(false)}
                                        onNavigate={() => setSidebarOpen(false)}
                                    />
                                </DialogPanel>
                            </TransitionChild>
                        </div>
                    </Dialog>
                </Transition>

                <div className="flex min-w-0 flex-1 flex-col">
                    <AdminHeader
                        title={title}
                        onMenuClick={() => setSidebarOpen(true)}
                        menuExpanded={sidebarOpen}
                        compact={compact}
                        onToggleCompact={() => setCompact(!compact)}
                    />

                    <main id="admin-main" className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
                        {flash?.success && (
                            <div
                                role="status"
                                className="mb-5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900 shadow-xs"
                            >
                                {flash.success}
                            </div>
                        )}
                        {flash?.error && (
                            <div
                                role="alert"
                                className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900 shadow-xs"
                            >
                                {flash.error}
                            </div>
                        )}
                        {children}
                    </main>
                </div>
            </div>
        </div>
    );
}
