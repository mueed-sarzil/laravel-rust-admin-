import { Button, Input } from '@fluxui-dev/react';
import {
    ArrowLeftIcon,
    CheckIcon,
    LockClosedIcon,
    PencilSquareIcon,
    ShieldCheckIcon,
    UserCircleIcon,
} from '@fluxui-dev/react/icons';
import { Head, useForm } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';

import { AvatarField, RolePicker } from '@/components/AccessPickers';
import { PageHeader, Panel } from '@/components/Page';
import AppLayout from '@/layouts/AppLayout';
import type { Role, User } from '@/types/inertia';

export default function Edit({ user, roles }: { user: User; roles: Role[] }) {
    const [avatarPreview, setAvatarPreview] = useState<string | null>(user.avatar);

    const form = useForm<{
        name: string;
        email: string;
        password: string;
        role_ids: number[];
        avatar: File | null;
        remove_avatar: boolean;
    }>({
        name: user.name,
        email: user.email,
        password: '',
        role_ids: (user.roles ?? []).map((r) => r.id),
        avatar: null,
        remove_avatar: false,
    });

    function selectAvatar(file: File) {
        form.setData((prev) => ({
            ...prev,
            avatar: file,
            remove_avatar: false,
        }));
        setAvatarPreview(URL.createObjectURL(file));
    }

    function removeAvatar() {
        form.setData((prev) => ({
            ...prev,
            avatar: null,
            remove_avatar: true,
        }));
        setAvatarPreview(null);
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post(`/users/${user.id}`, { forceFormData: true });
    }

    return (
        <AppLayout>
            <Head title={`Edit ${user.name}`} />

            <PageHeader
                title={`Edit ${user.name}`}
                description={`Member since ${new Date(user.created_at).toLocaleDateString(undefined, {
                    dateStyle: 'long',
                })} · update profile, credentials, or role assignments.`}
                icon={PencilSquareIcon}
                breadcrumbs={[{ label: 'Users', href: '/users' }, { label: user.name }]}
                actions={
                    <Button variant="ghost" icon={ArrowLeftIcon} href="/users">
                        Back to users
                    </Button>
                }
            />

            <form onSubmit={submit} className="flex max-w-4xl flex-col gap-6">
                <Panel title="Account details" description="Identity shown across the workspace." icon={UserCircleIcon}>
                    <div className="flex flex-col gap-6">
                        <AvatarField
                            name={form.data.name}
                            preview={avatarPreview}
                            onSelect={selectAvatar}
                            onRemove={removeAvatar}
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
                    </div>
                </Panel>

                <Panel
                    title="Security"
                    description="Optionally set a new password for this account."
                    icon={LockClosedIcon}
                >
                    <Input
                        name="password"
                        type="password"
                        label="New password"
                        placeholder="Leave blank to keep current password"
                        description="Leave blank to keep the current password."
                        viewable
                        value={form.data.password}
                        onValueChange={(value) => form.setData('password', value)}
                        error={form.errors.password}
                    />
                </Panel>

                <Panel
                    title="Roles & access"
                    description="Roles bundle the permissions this user is granted."
                    icon={ShieldCheckIcon}
                    footer={
                        <>
                            <Button variant="ghost" href="/users">
                                Cancel
                            </Button>
                            <Button type="submit" variant="primary" icon={CheckIcon} loading={form.processing}>
                                Save changes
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
