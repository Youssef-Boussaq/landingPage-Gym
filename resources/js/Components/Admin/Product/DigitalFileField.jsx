import { FileUp } from 'lucide-react';
import { useRef } from 'react';

const size = (bytes) => `${(bytes / 1024 / 1024).toLocaleString('fr', { maximumFractionDigits: 2 })} Mo`;

export default function DigitalFileField({ file, existing, onChange, progress, disabled, error }) {
    const input = useRef(null);

    function removeSelection() {
        onChange(null);
        if (input.current) input.current.value = '';
    }

    return (
        <div className="mt-6 space-y-3">
            <label htmlFor="digital_file" className="block text-sm font-semibold">Fichier numérique</label>
            {existing && <p className="text-sm text-slate-600">Fichier actuel · {existing.original_name} · {size(existing.size)}</p>}
            <div
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                    event.preventDefault();
                    if (!disabled && event.dataTransfer.files[0]) onChange(event.dataTransfer.files[0]);
                }}
                className="space-y-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4"
            >
                <p className="flex items-center gap-2 text-sm"><FileUp size={18} aria-hidden="true" /> Déposez un fichier PDF, ZIP ou EPUB, ou sélectionnez-le.</p>
                <input id="digital_file" ref={input} type="file" accept=".pdf,.zip,.epub" disabled={disabled}
                    aria-invalid={Boolean(error)} aria-describedby={error ? 'digital-file-error' : undefined}
                    onChange={(event) => onChange(event.target.files[0] ?? null)} className="max-w-full text-sm" />
                {file && (
                    <div className="flex flex-wrap gap-3 text-sm">
                        <span className="break-all">{file.name} · {size(file.size)}</span>
                        <button type="button" disabled={disabled} onClick={removeSelection} className="font-semibold underline">Retirer la sélection</button>
                    </div>
                )}
                {progress != null && <progress aria-label="Envoi du fichier numérique" value={progress} max={100} className="w-full" />}
            </div>
            {error && <p id="digital-file-error" role="alert" className="text-sm text-red-700">{error}</p>}
        </div>
    );
}
