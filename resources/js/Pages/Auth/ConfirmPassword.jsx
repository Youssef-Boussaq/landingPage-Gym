import { AuthField, AuthSubmit } from '@/Components/Auth/AuthForm';
import GuestLayout from '@/Layouts/GuestLayout';
import { useForm } from '@inertiajs/react';

export default function ConfirmPassword() {
    const { data, setData, post, processing, errors, reset } = useForm({ password: '' });

    function submit(event) {
        event.preventDefault();
        post(route('password.confirm'), { onFinish: () => reset('password') });
    }

    return (
        <GuestLayout title="Confirmer votre mot de passe" description="Confirmez votre mot de passe pour poursuivre cette opération.">
            <form onSubmit={submit} className="space-y-5">
                <AuthField id="password" label="Mot de passe" type="password" autoComplete="current-password" value={data.password} error={errors.password} onChange={(e) => setData('password', e.target.value)} />
                <AuthSubmit processing={processing}>Confirmer</AuthSubmit>
            </form>
        </GuestLayout>
    );
}
