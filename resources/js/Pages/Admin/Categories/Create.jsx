import AdminBreadcrumbs from '@/Components/Admin/AdminBreadcrumbs';
import AdminLayout from '@/Layouts/AdminLayout';
import CategoryForm from '@/Pages/Admin/Categories/CategoryForm';
import { useForm } from '@inertiajs/react';

export default function CategoryCreate({ parentOptions = [] }) {
    const form = useForm({
        name: '',
        slug: '',
        parent_id: '',
        alt_text: '',
        media: [],
        primary_index: 0,
        existing_primary_id: null,
        removed_media_ids: [],
    });

    return (
        <AdminLayout title="Créer une catégorie">
            <AdminBreadcrumbs
                items={[
                    { label: 'Administration', href: route('admin.dashboard') },
                    { label: 'Catégories', href: route('admin.categories.index') },
                    { label: 'Créer' },
                ]}
            />
            <h1 className="mb-6 font-archivo text-2xl uppercase text-slate-900">Créer une catégorie</h1>
            <CategoryForm
                form={form}
                parentOptions={parentOptions}
                submitLabel="Créer la catégorie"
                onSubmit={(event) => {
                    event.preventDefault();
                    form.post(route('admin.categories.store'), { forceFormData: true });
                }}
            />
        </AdminLayout>
    );
}
