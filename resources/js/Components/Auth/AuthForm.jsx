import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

export function AuthField({ id, label, error, type = 'text', ...props }) {
    const [visible, setVisible] = useState(false);
    const password = type === 'password';

    return (
        <div>
            <label htmlFor={id} className="mb-2 block text-sm font-semibold">{label}</label>
            <div className="relative">
                <input
                    {...props}
                    id={id}
                    name={id}
                    type={password && visible ? 'text' : type}
                    required
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${id}-error` : undefined}
                    className={`block min-h-12 w-full rounded-md border bg-white px-3 text-base focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] ${password ? 'pr-12' : ''} ${error ? 'border-red-700' : 'border-slate-300'}`}
                />
                {password && (
                    <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-md focus-visible:outline focus-visible:outline-2">
                        {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                    </button>
                )}
            </div>
            {error && <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
        </div>
    );
}

export function AuthSubmit({ processing, children }) {
    return (
        <button type="submit" disabled={processing} aria-busy={processing} className="min-h-12 w-full rounded-md bg-[var(--color-primary)] px-4 py-3 text-sm font-bold text-slate-950 hover:bg-[var(--color-primary-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60">
            {processing ? 'Envoi en cours…' : children}
        </button>
    );
}

export function AuthNotice({ children }) {
    return children && <p role="status" className="mb-5 border-l-2 border-[var(--color-primary)] bg-slate-50 px-4 py-3 text-sm">{children}</p>;
}
