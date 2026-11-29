const labels = { physical: 'Physique', digital: 'Numérique', mixed: 'Mixte' };

export default function OrderTypeBadge({ type }) {
    return <span className="inline-flex rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-800">{labels[type] ?? labels.physical}</span>;
}
