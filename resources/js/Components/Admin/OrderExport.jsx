import Modal from '@/Components/Modal';
import { DialogTitle } from '@headlessui/react';
import { CalendarRange, Check, Download, FileSpreadsheet, Link2, LoaderCircle, X } from 'lucide-react';
import { useState } from 'react';

const periods = [
    {
        value: '7',
        label: '7 derniers jours',
        hint: 'Activité récente sur 1 semaine',
        filename: 'fit-youness-export-7-jours.csv',
    },
    {
        value: '15',
        label: '15 derniers jours',
        hint: 'Suivi détaillé sur 2 semaines',
        filename: 'fit-youness-export-15-jours.csv',
    },
    {
        value: '30',
        label: '30 derniers jours',
        hint: 'Bilan mensuel des commandes',
        filename: 'fit-youness-export-30-jours.csv',
    },
    {
        value: 'all',
        label: 'Toutes les données',
        hint: 'Historique intégral depuis le lancement',
        filename: 'fit-youness-export-complet.csv',
    },
];

export default function OrderExport() {
    const [open, setOpen] = useState(false);
    const [period, setPeriod] = useState('7');
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState('');

    const selectedPeriod = periods.find((item) => item.value === period) ?? periods[0];
    const exportUrl = route('admin.orders.export', { period }, false);

    async function download(event) {
        event.preventDefault();
        setProcessing(true);
        setError('');

        try {
            const response = await fetch(exportUrl, {
                method: 'HEAD',
                headers: { Accept: 'application/json' },
                credentials: 'same-origin',
                redirect: 'error',
            });

            if (!response.ok || !response.headers.get('content-type')?.includes('text/csv')) {
                throw new Error('Export indisponible');
            }

            const link = document.createElement('a');
            link.href = exportUrl;
            link.download = selectedPeriod.filename;
            document.body.appendChild(link);
            link.click();
            link.remove();
            setOpen(false);
        } catch {
            setError('Le téléchargement est indisponible. Réessayez dans un instant.');
        } finally {
            setProcessing(false);
        }
    }

    return (
        <>
            <button
                type="button"
                onClick={() => {
                    setError('');
                    setOpen(true);
                }}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-slate-950 px-4 text-sm font-bold text-[var(--color-primary)] shadow-sm transition hover:bg-slate-800 active:scale-[0.98]"
            >
                <Download size={16} aria-hidden="true" />
                <span>Exporter CSV</span>
            </button>

            <Modal show={open} onClose={() => setOpen(false)} closeable={!processing} maxWidth="lg">
                <form onSubmit={download} className="overflow-hidden">
                    {/* Obsidian + Lime Header */}
                    <div className="relative bg-[#0b0c0e] px-6 py-5 text-white">
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-[var(--color-primary)]/20 blur-2xl"
                        />
                        <div className="relative flex items-start justify-between gap-4">
                            <div className="flex items-center gap-3.5">
                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-primary)] text-slate-950 shadow-sm">
                                    <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
                                </span>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <DialogTitle className="font-archivo text-lg uppercase tracking-wide text-white">
                                            Exporter les commandes
                                        </DialogTitle>
                                        <span className="rounded-full border border-[var(--color-primary)]/40 bg-[var(--color-primary)]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                                            CSV · Excel
                                        </span>
                                    </div>
                                    <p className="mt-1 text-xs text-slate-300">
                                        Choisissez la fenêtre temporelle pour générer un export UTF-8 sécurisé.
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                disabled={processing}
                                aria-label="Fermer la fenêtre d’export"
                                className="rounded-xl p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
                            >
                                <X className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </div>
                    </div>

                    <div className="space-y-5 p-6">
                        <fieldset disabled={processing} className="space-y-2.5">
                            <legend className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                                <CalendarRange className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                                Période d’exportation
                            </legend>

                            <div className="grid gap-2.5 sm:grid-cols-2">
                                {periods.map((item) => {
                                    const active = period === item.value;
                                    return (
                                        <label
                                            key={item.value}
                                            className={`group relative flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-all ${
                                                active
                                                    ? 'border-slate-950 bg-[var(--color-primary)]/10 shadow-xs'
                                                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                                            }`}
                                        >
                                            <input
                                                name="period"
                                                type="radio"
                                                value={item.value}
                                                checked={active}
                                                onChange={() => setPeriod(item.value)}
                                                className="sr-only"
                                            />
                                            <span
                                                aria-hidden="true"
                                                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                                                    active
                                                        ? 'border-slate-950 bg-slate-950 text-[var(--color-primary)]'
                                                        : 'border-slate-300 bg-white group-hover:border-slate-400'
                                                }`}
                                            >
                                                {active && <Check className="h-3 w-3" strokeWidth={3} />}
                                            </span>
                                            <span className="min-w-0">
                                                <span className="block text-sm font-bold text-slate-950">
                                                    {item.label}
                                                </span>
                                                <span className="mt-0.5 block text-xs text-slate-500">
                                                    {item.hint}
                                                </span>
                                            </span>
                                        </label>
                                    );
                                })}
                            </div>
                        </fieldset>

                        {/* Clean Endpoint / Filename Preview */}
                        <div className="rounded-2xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                                    <Link2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                                    Fichier généré
                                </span>
                                <span className="font-mono text-[11px] font-semibold text-slate-900">
                                    {selectedPeriod.filename}
                                </span>
                            </div>
                            <p className="mt-1 truncate font-mono text-[11px] text-slate-500">
                                {exportUrl}
                            </p>
                        </div>

                        {error && (
                            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
                                {error}
                            </p>
                        )}

                        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                disabled={processing}
                                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                            >
                                Annuler
                            </button>
                            <button
                                type="submit"
                                disabled={processing}
                                aria-busy={processing}
                                className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-[var(--color-primary-hover)] disabled:opacity-60"
                            >
                                {processing ? (
                                    <>
                                        <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                                        Préparation…
                                    </>
                                ) : (
                                    <>
                                        <Download className="h-4 w-4" aria-hidden="true" />
                                        Télécharger le CSV
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </form>
            </Modal>
        </>
    );
}
