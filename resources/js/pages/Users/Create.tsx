import { Button, Input } from '@fluxui-dev/react';
import { ArrowLeftIcon, CheckIcon, ShieldCheckIcon, UserCircleIcon, UserPlusIcon } from '@fluxui-dev/react/icons';
import { Head, useForm } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';

import { AvatarField, RolePicker } from '@/components/AccessPickers';
import { PageHeader, Panel } from '@/components/Page';
import AppLayout from '@/layouts/AppLayout';
import type { Role } from '@/types/inertia';

export default function Create({ roles }: { roles: Role[] }) {
    const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

    const form = useForm<{
        name: string;
        email: string;
        password: string;
        role_ids: number[];
        avatar: File | null;
    }>({
        name: '',
        email: '',
        password: '',
        role_ids: [],
        avatar: null,
    });

    function selectAvatar(file: File) {
        form.setData('avatar', file);
        setAvatarPreview(URL.createObjectURL(file));
    }

    function clearAvatar() {
        form.setData('avatar', null);
        setAvatarPreview(null);
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post('/users', { forceFormData: true });
    }

    return (
        <AppLayout>
            <Head title="Create User" />

            <PageHeader
                title="Create user"
                description="Add a new account, upload a profile photo, and choose which roles it receives."
                icon={UserPlusIcon}
                breadcrumbs={[{ label: 'Users', href: '/users' }, { label: 'Create' }]}
                actions={
                    <Button variant="ghost" icon={ArrowLeftIcon} href="/users">
                        Back to users
                    </Button>
                }
            />

            <form onSubmit={submit} className="flex max-w-4xl flex-col gap-6">
                <Panel title="Account details" description="Identity and sign-in credentials." icon={UserCircleIcon}>
                    <div className="flex flex-col gap-6">
                        <AvatarField
                            name={form.data.name}
                            preview={avatarPreview}
                            onSelect={selectAvatar}
                            onRemove={clearAvatar}
                            error={form.errors.avatar}
                        />

                        <div className="grid gap-5 sm:grid-cols-2">
                            <Input
                                name="name"
                                label="Full name"
                                placeholder="e.g. Sarah Jenkins"
                                value={form.data.name}
                                onValueChange={(value) => form.setData('name', value)}
                                error={form.errors.name}
                                required
                            />

                            <Input
                                name="email"
                                type="email"
                                label="Email address"
                                placeholder="sarah@example.com"
                                value={form.data.email}
                                onValueChange={(value) => form.setData('email', value)}
                                error={form.errors.email}
                                required
                            />
                        </div>

                        <Input
                            name="password"
                            type="password"
                            label="Password"
                            placeholder="Minimum 8 characters"
                            description="Share it securely — the user can change it from their profile."
                            viewable
                            value={form.data.password}
                            onValueChange={(value) => form.setData('password', value)}
                            error={form.errors.password}
                            required
                        />
                    </div>
                </Panel>

                <Panel
                    title="Roles & access"
                    description="Roles bundle the permissions this user will be granted."
                    icon={ShieldCheckIcon}
                    footer={
                        <>
                            <Button variant="ghost" href="/users">
                                Cancel
                            </Button>
                            <Button type="submit" variant="primary" icon={CheckIcon} loading={form.processing}>
                                Create user
                            </Button>
                        </>
                    }
                >
                    <RolePicker
                        roles={roles}
                        selected={form.data.role_ids}
                        onChange={(ids) => form.setData('role_ids', ids)}
                        error={form.errors.role_ids}
                    />
                </Panel>
            </form>
        </AppLayout>
    );
}
