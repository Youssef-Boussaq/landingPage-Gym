<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>@yield('title')</title>
</head>
<body style="margin: 0; font-family: 'Inter', Arial, sans-serif; color: #0f172a; background: #f7f8f4; padding: 28px 16px;">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 20px; overflow: hidden;">
        <tr>
            <td style="padding: 26px 28px; background: #0b0c0e; color: #ffffff;">
                <p style="margin: 0; font-size: 11px; font-weight: 700; letter-spacing: 0.2em; text-transform: uppercase; color: #9de500;">
                    FIT YOUNESS
                </p>
                <h1 style="margin: 10px 0 0; font-size: 22px; line-height: 1.3; font-weight: 800; color: #ffffff;">
                    @yield('heading')
                </h1>
            </td>
        </tr>
        <tr>
            <td style="padding: 28px; font-size: 15px; line-height: 1.6; color: #1e293b;">
                @yield('content')
                <p style="margin: 28px 0 0; padding-top: 20px; border-top: 1px solid #e2e8f0; font-size: 13px; color: #64748b;">
                    Merci de faire confiance à <strong>Fit Youness</strong>.
                </p>
            </td>
        </tr>
    </table>
</body>
</html>
