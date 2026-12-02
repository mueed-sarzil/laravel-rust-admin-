import { Button, Input, Textarea } from '@fluxui-dev/react';
import { ArrowLeftIcon, CheckIcon, IdentificationIcon, KeyIcon, ShieldCheckIcon } from '@fluxui-dev/react/icons';
import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { PermissionPicker } from '@/components/AccessPickers';
import { PageHeader, Panel } from '@/components/Page';
import AppLayout from '@/layouts/AppLayout';
import type { Permission } from '@/types/inertia';

function slugify(value: string): string {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
}

export default function Create({ permissions }: { permissions: Permission[] }) {
    const form = useForm({
        name: '',
        slug: '',
        description: '',
        permission_ids: [] as number[],
    });

    function handleNameChange(value: string) {
        form.setData((prev) => ({
            ...prev,
            name: value,
            slug: prev.slug === '' || prev.slug === slugify(prev.name) ? slugify(value) : prev.slug,
        }));
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post('/roles');
    }

    return (
        <AppLayout>
            <Head title="Create Role" />

            <PageHeader
                title="Create role"
                description="Define a role and choose exactly which permissions it grants."
                icon={ShieldCheckIcon}
                breadcrumbs={[{ label: 'Roles', href: '/roles' }, { label: 'Create' }]}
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
                                placeholder="Moderator"
                                value={form.data.name}
                                onValueChange={handleNameChange}
                                error={form.errors.name}
                                required
                            />
                            <Input
                                name="slug"
                                label="Slug"
                                description="Generated from the name; used in code and policies."
                                placeholder="moderator"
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
                                Create role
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
