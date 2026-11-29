import AdminBreadcrumbs from '@/Components/Admin/AdminBreadcrumbs';
import AdminLayout from '@/Layouts/AdminLayout';
import ProductForm from '@/Pages/Admin/Products/ProductForm';
import { router, useForm } from '@inertiajs/react';
import { useMemo, useRef, useState } from 'react';
import { Link } from '@inertiajs/react';
import { Loader2 } from 'lucide-react';

export default function ProductCreate({ categories, types }) {
    const uploadToken = useMemo(() => crypto.randomUUID(), []);
    const filesRef = useRef([]);

    // Separate processing flag because router.post() bypasses useForm's internal
    // processing state (form.processing would stay false if we use router.post directly).
    const [submitting, setSubmitting] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(null);

    const form = useForm({
        title: '',
        description: '',
        slug: '',
        type: types[0] || 'physical',
        price: '',
        sale_price: '',
        stock_quantity: '',
        manage_stock: true,
        is_active: true,
        category_ids: [],
        primary_index: 0,
        existing_primary_id: null,
        removed_image_paths: [],
        upload_token: uploadToken,
        digital_file: null,
    });

    const handleSubmit = (event) => {
        event.preventDefault();
        if (submitting) return;

        // ── Build native FormData ──────────────────────────────────────────
        // We bypass Inertia's objectToFormData entirely.
        // Inertia core passes FormData through unchanged (isFormData check),
        // so the browser's multipart boundary is set correctly by Axios.
        const body = new FormData();

        body.append('title', form.data.title ?? '');
        body.append('description', form.data.description ?? '');
        body.append('slug', form.data.slug ?? '');
        body.append('type', form.data.type ?? '');
        body.append('price', String(form.data.price ?? ''));
        body.append('sale_price', String(form.data.sale_price ?? ''));
        body.append('stock_quantity', String(form.data.stock_quantity ?? ''));
        body.append('manage_stock', form.data.manage_stock ? '1' : '0');
        body.append('is_active', form.data.is_active ? '1' : '0');
        body.append('primary_index', String(form.data.primary_index ?? 0));
        body.append('upload_token', form.data.upload_token ?? '');
        if (form.data.type === 'digital' && form.data.digital_file) {
            body.append('digital_file', form.data.digital_file);
        }

        (form.data.category_ids ?? []).forEach((id) =>
            body.append('category_ids[]', String(id))
        );

        // Append files using native browser File API — no serialization issues
        filesRef.current.forEach((file) =>
            body.append('images[]', file, file.name)
        );

        setSubmitting(true);
        form.clearErrors();

        router.post(route('admin.products.store'), body, {
            onProgress: (progress) => setUploadProgress(progress?.percentage ?? null),
            onError: (errors) => { form.setError(errors); setSubmitting(false); },
            onSuccess: () => setSubmitting(false),
            onFinish: () => { setSubmitting(false); setUploadProgress(null); },
        });
    };

    return (
        <AdminLayout title="Nouveau produit">
            <AdminBreadcrumbs
                items={[
                    { label: 'Administration', href: route('admin.dashboard') },
                    { label: 'Produits', href: route('admin.products.index') },
                    { label: 'Créer' },
                ]}
            />

            <h1 className="mb-6 font-archivo text-2xl uppercase text-slate-900">
                Créer un produit
            </h1>

            <form onSubmit={handleSubmit}>
                <ProductForm
                    filesRef={filesRef}
                    form={form}
                    submitting={submitting}
                    uploadProgress={uploadProgress}
                    categories={categories}
                    types={types}
                    uploadToken={uploadToken}
                />

                <div className="mt-8 flex items-center justify-end gap-3">
                    <Link
                        href={route('admin.products.index')}
                        className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                        Annuler
                    </Link>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-6 py-3 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-[var(--color-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {submitting ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Création...
                            </>
                        ) : (
                            'Créer le produit'
                        )}
                    </button>
                </div>
            </form>
        </AdminLayout>
    );
}
