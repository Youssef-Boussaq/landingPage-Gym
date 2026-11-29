import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';

export default function AdminTable({ label, children }) {
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const removeStart = router.on('start', ({ detail: { visit } }) => {
            if (visit.method === 'get' && visit.url.pathname === window.location.pathname) {
                setLoading(true);
            }
        });
        const removeFinish = router.on('finish', ({ detail: { visit } }) => {
            if (visit.method === 'get') setLoading(false);
        });

        return () => {
            removeStart();
            removeFinish();
        };
    }, []);

    return (
        <div
            role="region"
            aria-label={label}
            aria-busy={loading}
            tabIndex={0}
            className="overflow-x-auto rounded-2xl bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
        >
            {loading && (
                <div role="status" className="border-b border-slate-100 px-4 py-3 text-sm text-slate-600">
                    <span className="sr-only">Chargement des données</span>
                    <div aria-hidden="true" className="h-2 w-32 rounded-full bg-slate-200 motion-safe:animate-pulse" />
                </div>
            )}
            <table
                aria-label={label}
                className="min-w-full text-left text-sm [&_th]:font-bold [&_th]:text-slate-500 [&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-[#f7f8f4]"
            >
                {children}
            </table>
        </div>
    );
}
