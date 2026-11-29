import { AuthField, AuthNotice, AuthSubmit } from '@/Components/Auth/AuthForm';
import { Link, useForm, usePage } from '@inertiajs/react';
import { AlertCircle, UserRound } from 'lucide-react';

export default function UpdateProfileInformationForm({ mustVerifyEmail, status, className }) {
    const user = usePage().props.auth.user;
    const { data, setData, patch, errors, processing, recentlySuccessful } = useForm({
        name: user.name,
        email: user.email,
    });

    function submit(event) {
        event.preventDefault();
        patch(route('profile.update'), { preserveScroll: true });
    }

    return (
        <section className={className}>
            <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950 text-[var(--color-primary)]">
                    <UserRound className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                    <h2 className="font-archivo text-base uppercase tracking-wide text-slate-950">
                        Informations personnelles
                    </h2>
                    <p className="text-xs text-slate-500">Mettez à jour votre nom et votre adresse e-mail.</p>
                </div>
            </div>

            <AuthNotice>{recentlySuccessful && 'Vos informations ont été enregistrées.'}</AuthNotice>
            <AuthNotice>{status === 'verification-link-sent' && 'Un lien de vérification vous a été envoyé.'}</AuthNotice>

            <form onSubmit={submit} className="space-y-4">
                <AuthField
                    id="name"
                    label="Nom complet"
                    autoComplete="name"
                    value={data.name}
                    error={errors.name}
                    onChange={(e) => setData('name', e.target.value)}
                />
                <AuthField
                    id="email"
                    label="Adresse e-mail"
                    type="email"
                    autoComplete="email"
                    value={data.email}
                    error={errors.email}
                    onChange={(e) => setData('email', e.target.value)}
                />
                {mustVerifyEmail && user.email_verified_at === null && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                        <p>
                            Adresse e-mail à vérifier.{' '}
                            <Link
                                href={route('verification.send')}
                                method="post"
                                as="button"
                                className="font-bold underline hover:text-amber-950"
                            >
                                Renvoyer le lien
                            </Link>
                        </p>
                    </div>
                )}
                <AuthSubmit processing={processing}>Enregistrer mes informations</AuthSubmit>
            </form>
        </section>
    );
}
