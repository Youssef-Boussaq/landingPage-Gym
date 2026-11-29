import { AuthField, AuthNotice, AuthSubmit } from '@/Components/Auth/AuthForm';
import GuestLayout from '@/Layouts/GuestLayout';
import { Link, useForm } from '@inertiajs/react';

export default function Login({ status, canResetPassword }) {
    const { data, setData, post, processing, errors, reset } = useForm({ email: '', password: '', remember: false });

    function submit(event) {
        event.preventDefault();
        post(route('login'), { onFinish: () => reset('password') });
    }

    return (
        <GuestLayout title="Connexion" description="Retrouvez vos commandes et gérez votre compte.">
            <AuthNotice>{status}</AuthNotice>
            <form onSubmit={submit} className="space-y-5">
                <AuthField id="email" label="Adresse e-mail" type="email" autoComplete="username" value={data.email} error={errors.email} onChange={(e) => setData('email', e.target.value)} />
                <AuthField id="password" label="Mot de passe" type="password" autoComplete="current-password" value={data.password} error={errors.password} onChange={(e) => setData('password', e.target.value)} />
                <div className="flex flex-wrap justify-between gap-3 text-sm">
                    <label className="inline-flex items-center gap-2">
                        <input type="checkbox" name="remember" checked={data.remember} onChange={(e) => setData('remember', e.target.checked)} className="accent-[var(--color-primary-dark)]" />
                        Se souvenir de moi
                    </label>
                    {canResetPassword && <Link href={route('password.request')} className="font-semibold underline">Mot de passe oublié</Link>}
                </div>
                <AuthSubmit processing={processing}>Se connecter</AuthSubmit>
            </form>
            <p className="mt-6 text-sm text-slate-600">Première visite ? <Link href={route('register')} className="font-semibold text-slate-950 underline">Créer un compte</Link></p>
        </GuestLayout>
    );
}
