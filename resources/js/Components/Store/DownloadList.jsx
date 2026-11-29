import { Download, FileDown, FileText } from 'lucide-react';

export default function DownloadList({ downloads }) {
    return (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
                <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-[var(--color-primary)]">
                        <FileDown className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                        <h2 className="font-archivo text-lg uppercase tracking-wide text-slate-950">
                            Mes téléchargements
                        </h2>
                        <p className="text-xs text-slate-500">
                            Accès instantané à vos programmes et guides numériques.
                        </p>
                    </div>
                </div>
                {downloads.length > 0 && (
                    <span className="rounded-full bg-[var(--color-primary)]/20 px-3 py-1 text-xs font-bold text-slate-900 tabular-nums">
                        {downloads.length} fichier{downloads.length > 1 ? 's' : ''}
                    </span>
                )}
            </div>

            {downloads.length === 0 ? (
                <div className="py-8 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                        <FileText className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <p className="mt-3 text-sm font-medium text-slate-700">
                        Vos achats numériques apparaîtront ici.
                    </p>
                </div>
            ) : (
                <ul className="mt-5 space-y-3">
                    {downloads.map((file) => (
                        <li
                            key={file.id}
                            className="flex flex-wrap items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/40 p-3.5 transition hover:border-[var(--color-primary)]/70 hover:bg-white hover:shadow-sm"
                        >
                            {file.image ? (
                                <img
                                    src={file.image}
                                    alt=""
                                    loading="lazy"
                                    className="h-14 w-14 shrink-0 rounded-xl border border-slate-200/70 object-cover"
                                />
                            ) : (
                                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-[var(--color-primary)]">
                                    <FileText className="h-6 w-6" aria-hidden="true" />
                                </span>
                            )}
                            <div className="min-w-0 flex-1">
                                <p className="break-words text-sm font-bold text-slate-900">{file.title}</p>
                                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                    {file.format && (
                                        <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                                            {file.format}
                                        </span>
                                    )}
                                    {file.date && (
                                        <span>
                                            {new Date(file.date).toLocaleDateString('fr-FR', { timeZone: 'UTC' })}
                                        </span>
                                    )}
                                </div>
                            </div>
                            {file.url ? (
                                <a
                                    href={file.url}
                                    download
                                    className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-bold text-[var(--color-primary)] transition hover:bg-[var(--color-primary)] hover:text-slate-950"
                                >
                                    <Download size={14} aria-hidden="true" />
                                    Télécharger mon produit
                                </a>
                            ) : (
                                <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-500">
                                    Téléchargement indisponible
                                </span>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
