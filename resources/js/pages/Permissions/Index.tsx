import { Button, Input } from '@fluxui-dev/react';
import {
    CheckIcon,
    KeyIcon,
    PencilSquareIcon,
    PlusIcon,
    ShieldCheckIcon,
    TrashIcon,
    XMarkIcon,
} from '@fluxui-dev/react/icons';
import { Head, router, useForm } from '@inertiajs/react';
import { Fragment, type FormEvent, useState } from 'react';

import { groupPermissions, titleCase } from '@/components/AccessPickers';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import {
    DataTable,
    DataTableBody,
    DataTableHead,
    DataTableRow,
    DataTableTd,
    DataTableTh,
} from '@/components/DataTable';
import { EmptyState, PageHeader, Panel } from '@/components/Page';
import AppLayout from '@/layouts/AppLayout';
import type { Paginated, Permission } from '@/types/inertia';

export default function Index({ permissions }: { permissions: Paginated<Permission> }) {
    const [editingId, setEditingId] = useState<number | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Permission | null>(null);
    const [deleting, setDeleting] = useState(false);

    const form = useForm({
        name: '',
        slug: '',
        description: '',
    });

    const groups = groupPermissions(permissions.data);
    const editing = editingId !== null;

    function startEdit(perm: Permission) {
        setEditingId(perm.id);
        form.setData({
            name: perm.name,
            slug: perm.slug,
            description: perm.description ?? '',
        });
        form.clearErrors();
    }

    function cancelEdit() {
        setEditingId(null);
        form.reset();
        form.clearErrors();
    }

    function submit(event: FormEvent) {
        event.preventDefault();

        if (editingId !== null) {
            form.put(`/permissions/${editingId}`, {
                onSuccess: () => cancelEdit(),
            });
        } else {
            form.post('/permissions', {
                onSuccess: () => form.reset(),
            });
        }
    }

    function handleDelete(permission: Permission) {
        setDeleteTarget(permission);
    }

    function confirmDelete() {
        if (!deleteTarget) return;
        setDeleting(true);
        router.delete(`/permissions/${deleteTarget.id}`, {
            onFinish: () => {
                setDeleting(false);
                setDeleteTarget(null);
            },
        });
    }

    return (
        <AppLayout>
            <Head title="Permissions" />

            <PageHeader
                title="Permissions"
                description="Define the granular abilities your Rust policies enforce, then bundle them into roles."
                icon={KeyIcon}
                breadcrumbs={[{ label: 'Access Control' }, { label: 'Permissions' }]}
            />

            {groups.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {groups.map(([group, items]) => (
                        <span
                            key={group}
                            className="surface inline-flex items-center gap-2 rounded-full! px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300"
                        >
                            <span className="size-1.5 rounded-full bg-accent" />
                            {titleCase(group)}
                            <span className="rounded-full bg-zinc-100 px-1.5 text-[11px] font-semibold text-zinc-500 tabular-nums dark:bg-white/8 dark:text-zinc-400">
                                {items.length}
                            </span>
                        </span>
                    ))}
                </div>
            )}

            <div className="grid items-start gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2">
                    <DataTable
                        paginator={permissions}
                        isEmpty={permissions.data.length === 0}
                        empty={
                            <EmptyState
                                icon={KeyIcon}
                                title="No permissions defined yet"
                                description="Add your first permission with the form, e.g. comments.manage."
                            />
                        }
                        header={
                            <div>
                                <h2 className="text-[15px] font-semibold text-zinc-900 dark:text-white">
                                    All permissions
                                </h2>
                                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                                    {permissions.total} abilities grouped by resource
                                </p>
                            </div>
                        }
                    >
                        <DataTableHead>
                            <DataTableTh>Permission</DataTableTh>
                            <DataTableTh>Roles</DataTableTh>
                            <DataTableTh align="right">
                                <span className="sr-only">Actions</span>
                            </DataTableTh>
                        </DataTableHead>
                        <DataTableBody>
                            {groups.map(([group, items]) => (
                                <Fragment key={group}>
                                    <tr className="bg-zinc-50/70 dark:bg-white/2">
                                        <td colSpan={3} className="px-6 py-2">
                                            <div className="flex items-center gap-2 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
                                                <span className="flex size-5 items-center justify-center rounded-md bg-accent-soft text-accent-content">
                                                    <KeyIcon className="size-3" />
                                                </span>
                                                {titleCase(group)}
                                                <span className="font-medium text-zinc-400 normal-case">
                                                    · {items.length}
                                                </span>
                                            </div>
                                        </td>
                                    </tr>
                                    {items.map((perm) => {
                                        const rolesCount = perm.roles_count ?? 0;
                                        const isEditing = editingId === perm.id;
                                        return (
                                            <DataTableRow key={perm.id}>
                                                <DataTableTd>
                                                    <div
                                                        className={`border-s-2 ps-3 transition ${isEditing ? 'border-accent' : 'border-transparent'}`}
                                                    >
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span className="font-semibold text-zinc-900 dark:text-white">
                                                                {perm.name}
                                                            </span>
                                                            <code className="rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[11px] text-zinc-600 dark:border-white/8 dark:bg-white/4 dark:text-zinc-300">
                                                                {perm.slug}
                                                            </code>
                                                        </div>
                                                        <p className="mt-0.5 max-w-md text-xs text-zinc-500 dark:text-zinc-400">
                                                            {perm.description ?? 'No description'}
                                                        </p>
                                                    </div>
                                                </DataTableTd>
                                                <DataTableTd className="whitespace-nowrap">
                                                    <span
                                                        className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                                                            rolesCount > 0
                                                                ? 'bg-accent-soft text-accent-content'
                                                                : 'bg-zinc-100 text-zinc-500 dark:bg-white/6 dark:text-zinc-400'
                                                        }`}
                                                    >
                                                        <ShieldCheckIcon className="size-3.5" />
                                                        {rolesCount}
                                                    </span>
                                                </DataTableTd>
                                                <DataTableTd align="right" className="whitespace-nowrap">
                                                    <div className="inline-flex items-center justify-end gap-1">
                                                        <Button
                                                            size="sm"
                                                            variant="ghost"
                                                            icon={PencilSquareIcon}
                                                            onClick={() => startEdit(perm)}
                                                            aria-label={`Edit ${perm.slug}`}
                                                        />
                                                        <Button
                                                            size="sm"
                                                            variant="ghost"
                                                            icon={TrashIcon}
                                                            onClick={() => handleDelete(perm)}
                                                            aria-label={`Delete ${perm.slug}`}
                                                            className="text-rose-600! hover:bg-rose-50! dark:text-rose-400! dark:hover:bg-rose-500/10!"
                                                        />
                                                    </div>
                                                </DataTableTd>
                                            </DataTableRow>
                                        );
                                    })}
                                </Fragment>
                            ))}
                        </DataTableBody>
                    </DataTable>
                </div>

                <form onSubmit={submit} className="lg:sticky lg:top-24">
                    <Panel
                        title={editing ? 'Edit permission' : 'Add permission'}
                        description={editing ? 'Changes apply to every role using it.' : 'Use resource.action slugs.'}
                        icon={editing ? PencilSquareIcon : PlusIcon}
                        actions={
                            editing && (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    icon={XMarkIcon}
                                    onClick={cancelEdit}
                                    aria-label="Cancel edit"
                                />
                            )
                        }
                        footer={
                            <>
                                {editing && (
                                    <Button type="button" variant="ghost" onClick={cancelEdit}>
                                        Cancel
                                    </Button>
                                )}
                                <Button
                                    type="submit"
                                    variant="primary"
                                    icon={editing ? CheckIcon : PlusIcon}
                                    loading={form.processing}
                                    className={editing ? '' : 'w-full'}
                                >
                                    {editing ? 'Save permission' : 'Add permission'}
                                </Button>
                            </>
                        }
                        className={editing ? 'ring-2 ring-accent/40' : ''}
                    >
                        <div className="flex flex-col gap-4">
                            <Input
                                name="name"
                                label="Name"
                                placeholder="Manage Comments"
                                value={form.data.name}
                                onValueChange={(value) => form.setData('name', value)}
                                error={form.errors.name}
                                required
                            />
                            <Input
                                name="slug"
                                label="Slug"
                                placeholder="comments.manage"
                                value={form.data.slug}
                                onValueChange={(value) => form.setData('slug', value)}
                                error={form.errors.slug}
                                required
                            />
                            <Input
                                name="description"
                                label="Description"
                                placeholder="Optional summary"
                                value={form.data.description}
                                onValueChange={(value) => form.setData('description', value)}
                                error={form.errors.description}
                            />
                        </div>
                    </Panel>
                </form>
            </div>

            <ConfirmDialog
                open={deleteTarget !== null}
                title="Delete Permission?"
                description={`Are you sure you want to delete "${deleteTarget?.slug ?? ''}"? Roles using this permission will lose this ability.`}
                loading={deleting}
                onConfirm={confirmDelete}
                onCancel={() => setDeleteTarget(null)}
            />
        </AppLayout>
    );
}
