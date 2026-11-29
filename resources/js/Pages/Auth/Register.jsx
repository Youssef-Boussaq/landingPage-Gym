import { AuthField, AuthSubmit } from '@/Components/Auth/AuthForm';
import GuestLayout from '@/Layouts/GuestLayout';
import { Link, useForm } from '@inertiajs/react';

export default function Register() {
    const { data, setData, post, processing, errors, reset } = useForm({ name: '', email: '', password: '', password_confirmation: '' });

    function submit(event) {
        event.preventDefault();
        post(route('register'), { onFinish: () => reset('password', 'password_confirmation') });
    }

    return (
        <GuestLayout title="Créer un compte">
            <form onSubmit={submit} className="space-y-5">
                <AuthField id="name" label="Nom complet" autoComplete="name" value={data.name} error={errors.name} onChange={(e) => setData('name', e.target.value)} />
                <AuthField id="email" label="Adresse e-mail" type="email" autoComplete="email" value={data.email} error={errors.email} onChange={(e) => setData('email', e.target.value)} />
                <AuthField id="password" label="Mot de passe" type="password" autoComplete="new-password" value={data.password} error={errors.password} onChange={(e) => setData('password', e.target.value)} />
                <AuthField id="password_confirmation" label="Confirmer le mot de passe" type="password" autoComplete="new-password" value={data.password_confirmation} error={errors.password_confirmation} onChange={(e) => setData('password_confirmation', e.target.value)} />
                <AuthSubmit processing={processing}>Créer mon compte</AuthSubmit>
            </form>
            <Link href={route('login')} className="mt-6 inline-block text-sm font-semibold underline">Se connecter</Link>
        </GuestLayout>
    );
}
