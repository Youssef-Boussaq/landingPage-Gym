<?php

namespace App\Providers;

use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Facades\Vite;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {

        VerifyEmail::toMailUsing(function (object $notifiable, string $url): MailMessage {
            return (new MailMessage)
                ->subject('Vérifiez votre adresse e-mail — Fit Youness')
                ->view('emails.auth.action', [
                    'title' => 'Vérifiez votre adresse e-mail',
                    'heading' => 'Vérifiez votre adresse e-mail',
                    'greeting' => 'Bonjour ' . ($notifiable->name ?? '') . ',',
                    'introLines' => [
                        'Merci de vous être inscrit sur Fit Youness ! Cliquez sur le bouton ci-dessous pour confirmer votre adresse e-mail et sécuriser votre compte.',
                    ],
                    'actionText' => 'Confirmer mon adresse e-mail',
                    'actionUrl' => $url,
                    'outroLines' => [
                        'Si vous n’êtes pas à l’origine de cette inscription, vous pouvez ignorer cet e-mail en toute sécurité.',
                    ],
                ]);
        });

        ResetPassword::toMailUsing(function (object $notifiable, string $token): MailMessage {
            $url = url(route('password.reset', [
                'token' => $token,
                'email' => $notifiable->getEmailForPasswordReset(),
            ], false));

            $minutes = config('auth.passwords.'.config('auth.defaults.passwords').'.expire', 60);

            return (new MailMessage)
                ->subject('Réinitialisation de votre mot de passe — Fit Youness')
                ->view('emails.auth.action', [
                    'title' => 'Réinitialisation du mot de passe',
                    'heading' => 'Nouveau mot de passe',
                    'greeting' => 'Bonjour ' . ($notifiable->name ?? '') . ',',
                    'introLines' => [
                        'Vous recevez cet e-mail suite à une demande de réinitialisation de mot de passe pour votre compte Fit Youness.',
                    ],
                    'actionText' => 'Réinitialiser mon mot de passe',
                    'actionUrl' => $url,
                    'outroLines' => [
                        "Ce lien de réinitialisation expirera dans {$minutes} minutes.",
                        'Si vous n’avez pas demandé de réinitialisation, aucune action n’est requise.',
                    ],
                ]);
        });
    }
}
