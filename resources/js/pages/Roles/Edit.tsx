import { Button, Input, Textarea } from '@fluxui-dev/react';
import { ArrowLeftIcon, CheckIcon, IdentificationIcon, KeyIcon, PencilSquareIcon } from '@fluxui-dev/react/icons';
import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { PermissionPicker } from '@/components/AccessPickers';
import { PageHeader, Panel } from '@/components/Page';
import AppLayout from '@/layouts/AppLayout';
import type { Permission, Role } from '@/types/inertia';

export default function Edit({ role, permissions }: { role: Role; permissions: Permission[] }) {
    const form = useForm({
        name: role.name,
        slug: role.slug,
        description: role.description ?? '',
        permission_ids: (role.permissions ?? []).map((p) => p.id),
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.put(`/roles/${role.id}`);
    }

    return (
        <AppLayout>
            <Head title={`Edit ${role.name}`} />

            <PageHeader
                title={`Edit ${role.name}`}
                description="Update role details and the permissions it grants."
                icon={PencilSquareIcon}
                breadcrumbs={[{ label: 'Roles', href: '/roles' }, { label: role.name }]}
                actions={
                    <Button variant="ghost" icon={ArrowLeftIcon} href="/roles">
                        Back to roles
                    </Button>
                }
            />

            <form onSubmit={submit} className="flex max-w-5xl flex-col gap-6">
                <Panel
                    title="Role details"
                    description="How this role is named and identified."
                    icon={IdentificationIcon}
                >
                    <div className="flex flex-col gap-5">
                        <div className="grid gap-5 sm:grid-cols-2">
                            <Input
                                name="name"
                                label="Role name"
                                placeholder="e.g. Moderator"
                                value={form.data.name}
                                onValueChange={(value) => form.setData('name', value)}
                                error={form.errors.name}
                                required
                            />
                            <Input
                                name="slug"
                                label="Slug"
                                description="Used in code and policies — change with care."
                                placeholder="e.g. moderator"
                                value={form.data.slug}
                                onValueChange={(value) => form.setData('slug', value)}
                                error={form.errors.slug}
                                required
                            />
                        </div>

                        <Textarea
                            name="description"
                            label="Description"
                            rows={2}
                            placeholder="Describe what users with this role can do..."
                            value={form.data.description}
                            onValueChange={(value) => form.setData('description', value)}
                            error={form.errors.description}
                        />
                    </div>
                </Panel>

                <Panel
                    title="Permissions"
                    description="Grouped by resource. Select a whole group or pick individual abilities."
                    icon={KeyIcon}
                    footer={
                        <>
                            <Button variant="ghost" href="/roles">
                                Cancel
                            </Button>
                            <Button type="submit" variant="primary" icon={CheckIcon} loading={form.processing}>
                                Save changes
                            </Button>
                        </>
                    }
                >
                    <PermissionPicker
                        permissions={permissions}
                        selected={form.data.permission_ids}
                        onChange={(ids) => form.setData('permission_ids', ids)}
                        error={form.errors.permission_ids}
                    />
                </Panel>
            </form>
        </AppLayout>
    );
}
