import { AuthField, AuthSubmit } from '@/Components/Auth/AuthForm';
import GuestLayout from '@/Layouts/GuestLayout';
import { useForm } from '@inertiajs/react';

export default function ResetPassword({ token, email }) {
    const { data, setData, post, processing, errors, reset } = useForm({ token, email: email ?? '', password: '', password_confirmation: '' });

    function submit(event) {
        event.preventDefault();
        post(route('password.store'), { onFinish: () => reset('password', 'password_confirmation') });
    }

    return (
        <GuestLayout title="Nouveau mot de passe">
            <form onSubmit={submit} className="space-y-5">
                <AuthField id="email" label="Adresse e-mail" type="email" autoComplete="email" value={data.email} error={errors.email} onChange={(e) => setData('email', e.target.value)} />
                <AuthField id="password" label="Nouveau mot de passe" type="password" autoComplete="new-password" value={data.password} error={errors.password} onChange={(e) => setData('password', e.target.value)} />
                <AuthField id="password_confirmation" label="Confirmer le mot de passe" type="password" autoComplete="new-password" value={data.password_confirmation} error={errors.password_confirmation} onChange={(e) => setData('password_confirmation', e.target.value)} />
                <AuthSubmit processing={processing}>Enregistrer le mot de passe</AuthSubmit>
            </form>
        </GuestLayout>
    );
}
