import { AuthNotice, AuthSubmit } from '@/Components/Auth/AuthForm';
import GuestLayout from '@/Layouts/GuestLayout';
import { Link, useForm } from '@inertiajs/react';

export default function VerifyEmail({ status }) {
    const { post, processing } = useForm({});

    function submit(event) {
        event.preventDefault();
        post(route('verification.send'));
    }

    return (
        <GuestLayout title="Vérifiez votre adresse e-mail" description="Ouvrez le lien reçu par e-mail pour confirmer votre adresse.">
            <AuthNotice>{status === 'verification-link-sent' && 'Un nouveau lien de vérification vous a été envoyé.'}</AuthNotice>
            <form onSubmit={submit}>
                <AuthSubmit processing={processing}>Renvoyer le lien</AuthSubmit>
            </form>
            <Link href={route('logout')} method="post" as="button" className="mt-6 text-sm font-semibold underline">
                Se déconnecter
            </Link>
        </GuestLayout>
    );
}
