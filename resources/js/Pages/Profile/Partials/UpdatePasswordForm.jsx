import { AuthField, AuthNotice, AuthSubmit } from '@/Components/Auth/AuthForm';
import { useForm } from '@inertiajs/react';
import { LockKeyhole } from 'lucide-react';

export default function UpdatePasswordForm({ className }) {
    const { data, setData, put, errors, processing, recentlySuccessful, reset } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    function submit(event) {
        event.preventDefault();
        put(route('password.update'), { preserveScroll: true, errorBag: 'passwordUpdate', onSuccess: () => reset() });
    }

    return (
        <section className={className}>
            <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950 text-[var(--color-primary)]">
                    <LockKeyhole className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                    <h2 className="font-archivo text-base uppercase tracking-wide text-slate-950">Sécurité</h2>
                    <p className="text-xs text-slate-500">Utilisez un mot de passe long et unique.</p>
                </div>
            </div>

            <AuthNotice>{recentlySuccessful && 'Votre mot de passe a été mis à jour.'}</AuthNotice>

            <form onSubmit={submit} className="space-y-4">
                <AuthField
                    id="current_password"
                    label="Mot de passe actuel"
                    type="password"
                    autoComplete="current-password"
                    value={data.current_password}
                    error={errors.current_password}
                    onChange={(e) => setData('current_password', e.target.value)}
                />
                <AuthField
                    id="password"
                    label="Nouveau mot de passe"
                    type="password"
                    autoComplete="new-password"
                    value={data.password}
                    error={errors.password}
                    onChange={(e) => setData('password', e.target.value)}
                />
                <AuthField
                    id="password_confirmation"
                    label="Confirmer le nouveau mot de passe"
                    type="password"
                    autoComplete="new-password"
                    value={data.password_confirmation}
                    error={errors.password_confirmation}
                    onChange={(e) => setData('password_confirmation', e.target.value)}
                />
                <AuthSubmit processing={processing}>Modifier le mot de passe</AuthSubmit>
            </form>
        </section>
    );
}
