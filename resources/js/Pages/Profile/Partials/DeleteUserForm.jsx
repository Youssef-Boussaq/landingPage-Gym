import Modal from '@/Components/Modal';
import { DialogTitle } from '@headlessui/react';
import { useForm } from '@inertiajs/react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { useRef, useState } from 'react';

export default function DeleteUserForm({ className = '' }) {
    const [confirmingUserDeletion, setConfirmingUserDeletion] = useState(false);
    const passwordInput = useRef();

    const {
        data,
        setData,
        delete: destroy,
        processing,
        reset,
        errors,
        clearErrors,
    } = useForm({
        password: '',
    });

    const confirmUserDeletion = () => {
        setConfirmingUserDeletion(true);
    };

    const deleteUser = (e) => {
        e.preventDefault();

        destroy(route('profile.destroy'), {
            preserveScroll: true,
            errorBag: 'accountDeletion',
            onSuccess: () => closeModal(),
            onError: () => passwordInput.current?.focus(),
            onFinish: () => reset(),
        });
    };

    const closeModal = () => {
        setConfirmingUserDeletion(false);
        clearErrors();
        reset();
    };

    return (
        <section className={`space-y-4 ${className}`}>
            <header className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                    <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                    <h2 className="font-archivo text-base uppercase tracking-wide text-rose-950">
                        Supprimer le compte
                    </h2>
                    <p className="mt-1 text-xs leading-5 text-slate-600">
                        Conservez une copie de vos informations avant de supprimer définitivement votre compte.
                    </p>
                </div>
            </header>

            <button
                type="button"
                onClick={confirmUserDeletion}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white"
            >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Supprimer mon compte
            </button>

            <Modal show={confirmingUserDeletion} onClose={closeModal} maxWidth="md">
                <form onSubmit={deleteUser} className="p-6">
                    <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
                                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <DialogTitle className="font-archivo text-base uppercase text-slate-950">
                                Confirmer la suppression
                            </DialogTitle>
                        </div>
                        <button
                            type="button"
                            onClick={closeModal}
                            aria-label="Fermer"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>

                    <p className="mt-3 text-sm leading-6 text-slate-600">
                        Saisissez votre mot de passe pour confirmer cette action définitive.
                    </p>

                    <div className="mt-5">
                        <label htmlFor="deletion_password" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700">
                            Mot de passe
                        </label>

                        <input
                            id="deletion_password"
                            type="password"
                            name="password"
                            ref={passwordInput}
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            className="block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-200"
                            autoComplete="current-password"
                            placeholder="Votre mot de passe actuel"
                        />

                        {errors.password && (
                            <p role="alert" className="mt-2 text-xs font-semibold text-rose-600">
                                {errors.password}
                            </p>
                        )}
                    </div>

                    <div className="mt-6 flex flex-wrap justify-end gap-2.5">
                        <button
                            type="button"
                            onClick={closeModal}
                            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                        >
                            Annuler
                        </button>

                        <button
                            type="submit"
                            disabled={processing}
                            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-rose-700 disabled:opacity-60"
                        >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                            Supprimer mon compte
                        </button>
                    </div>
                </form>
            </Modal>
        </section>
    );
}
