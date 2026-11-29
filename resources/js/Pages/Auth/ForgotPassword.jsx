import { AuthField, AuthNotice, AuthSubmit } from '@/Components/Auth/AuthForm';
import GuestLayout from '@/Layouts/GuestLayout';
import { Link, useForm } from '@inertiajs/react';

export default function ForgotPassword({ status }) {
    const { data, setData, post, processing, errors } = useForm({ email: '' });

    function submit(event) {
        event.preventDefault();
        post(route('password.email'));
    }

    return (
        <GuestLayout title="Mot de passe oublié" description="Saisissez votre adresse e-mail pour recevoir un lien de réinitialisation.">
            <AuthNotice>{status}</AuthNotice>
            <form onSubmit={submit} className="space-y-5">
                <AuthField id="email" label="Adresse e-mail" type="email" autoComplete="email" value={data.email} error={errors.email} onChange={(e) => setData('email', e.target.value)} />
                <AuthSubmit processing={processing}>Envoyer le lien</AuthSubmit>
            </form>
            <Link href={route('login')} className="mt-6 inline-block text-sm font-semibold underline">Retour à la connexion</Link>
        </GuestLayout>
    );
}
