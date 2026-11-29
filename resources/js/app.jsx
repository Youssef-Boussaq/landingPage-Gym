import '../css/app.css';
// import './bootstrap';

import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import AppearanceProvider from './Components/AppearanceProvider';

const appName = import.meta.env.VITE_APP_NAME || 'Fit Youness';

// Promote deferred Google Fonts stylesheet without inline JS handlers
document.querySelectorAll('link[data-async-font]').forEach((el) => {
    el.media = 'all';
});

createInertiaApp({
    title: (title) => `${title} - ${appName}`,

    resolve: (name) =>
        resolvePageComponent(
            `./Pages/${name}.jsx`,
            import.meta.glob('./Pages/**/*.jsx'),
        ),

    setup({ el, App, props }) {
        const root = createRoot(el);

        root.render(
            <AppearanceProvider
                appearance={props.initialPage.props.appearance}
            >
                <App {...props} />
            </AppearanceProvider>
        );
    },

    progress: {
        color: '#4B5563',
    },
});