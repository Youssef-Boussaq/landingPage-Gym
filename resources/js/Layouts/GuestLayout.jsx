import Logo from '@/Components/Logo';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';

export default function GuestLayout({ title, description, children }) {
    return (
        <main className="grid min-h-screen bg-white text-slate-950 lg:grid-cols-2" lang="fr">
            <Head title={title} />
            <div className="flex min-h-screen flex-col px-6 py-7 sm:px-12">
                <header className="flex flex-wrap items-center justify-between gap-4">
                    <Logo />
                    <Link href={route('store.index')} className="inline-flex items-center gap-2 text-sm font-semibold hover:underline">
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        Boutique
                    </Link>
                </header>
                <section aria-labelledby="auth-title" className="mx-auto my-auto w-full max-w-md py-12">
                    <h1 id="auth-title" className="font-archivo text-3xl tracking-tight sm:text-4xl">{title}</h1>
                    {description && <p className="mt-3 text-sm leading-6 text-slate-600">{description}</p>}
                    <div className="mt-8">{children}</div>
                </section>
            </div>
            <div className="relative hidden bg-slate-950 lg:block" aria-hidden="true">
                <picture>
                    <source srcSet="/images/man_right_fog.webp" type="image/webp" />
                    <img
                        src="/images/man_right_fog.jpg"
                        alt=""
                        width={350}
                        height={700}
                        decoding="async"
                        className="absolute inset-0 h-full w-full object-cover"
                    />
                </picture>
            </div>
        </main>
    );
}
