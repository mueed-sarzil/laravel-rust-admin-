import { Badge, Button, Input, Text } from '@fluxui-dev/react';
import {
    ArrowUpTrayIcon,
    CalendarIcon,
    CheckIcon,
    DocumentTextIcon,
    EnvelopeIcon,
    KeyIcon,
    LockClosedIcon,
    ShieldCheckIcon,
    TrashIcon,
    ComputerDesktopIcon,
    DevicePhoneMobileIcon,
    UserCircleIcon,
} from '@fluxui-dev/react/icons';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { type ChangeEvent, type FormEvent, useRef, useState } from 'react';

import { AvatarInitials } from '@/components/DataTable';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Panel } from '@/components/Page';
import AppLayout from '@/layouts/AppLayout';
import type { TrustedDevice } from '@/types/inertia';

export default function Edit({
    posts_count,
    trusted_devices,
    current_trusted_device_id,
}: {
    posts_count: number;
    trusted_devices: TrustedDevice[];
    current_trusted_device_id: number | null;
}) {
    const { user, roles, permissions } = usePage().props.auth;
    const currentUser = user!;
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [avatarPreview, setAvatarPreview] = useState<string | null>(currentUser.avatar);

    const profileForm = useForm<{
        name: string;
        email: string;
        avatar: File | null;
        remove_avatar: boolean;
    }>({
        name: currentUser.name,
        email: currentUser.email,
        avatar: null,
        remove_avatar: false,
    });

    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0] ?? null;
        if (!file) return;

        profileForm.setData((prev) => ({
            ...prev,
            avatar: file,
            remove_avatar: false,
        }));
        setAvatarPreview(URL.createObjectURL(file));
    }

    function handleRemoveAvatar() {
        profileForm.setData((prev) => ({
            ...prev,
            avatar: null,
            remove_avatar: true,
        }));
        setAvatarPreview(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    }

    function submitProfile(event: FormEvent) {
        event.preventDefault();
        profileForm.post('/profile', {
            forceFormData: true,
            preserveScroll: true,
        });
    }

    function submitPassword(event: FormEvent) {
        event.preventDefault();
        passwordForm.put('/profile/password', {
            preserveScroll: true,
            onSuccess: () => passwordForm.reset(),
            onError: () => passwordForm.reset('current_password', 'password', 'password_confirmation'),
        });
    }

    const memberSince = new Date(currentUser.created_at).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });

    const stats = [
        { label: 'Posts written', value: posts_count, icon: DocumentTextIcon },
        { label: 'Roles', value: roles.length, icon: ShieldCheckIcon },
        { label: 'Permissions', value: permissions.length, icon: KeyIcon },
    ];

    return (
        <AppLayout>
            <Head title="My Profile" />

            <section className="surface animate-fade-up overflow-hidden">
                <div className="relative h-24 overflow-hidden bg-zinc-950 sm:h-28">
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-[radial-gradient(70%_140%_at_100%_0%,color-mix(in_oklab,var(--color-accent)_70%,transparent),transparent),radial-gradient(60%_140%_at_0%_100%,color-mix(in_oklab,var(--color-accent)_35%,transparent),transparent)]"
                    />
                    <div
                        aria-hidden="true"
                        className="bg-grid absolute inset-0 text-white [mask-image:linear-gradient(to_left,black,transparent_80%)]"
                    />
                </div>

                <div className="relative px-5 pb-6 sm:px-8">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        <div className="-mt-11 rounded-full bg-white p-1 shadow-elevated dark:bg-zinc-900">
                            <AvatarInitials name={currentUser.name} src={avatarPreview} size="xl" />
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            {roles.map((role) => (
                                <Badge
                                    key={role}
                                    icon={ShieldCheckIcon}
                                    color={role === 'admin' ? 'rose' : 'sky'}
                                    className="capitalize"
                                >
                                    {role}
                                </Badge>
                            ))}
                        </div>
                    </div>

                    <div className="mt-4 min-w-0">
                        <h1 className="truncate text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
                            {currentUser.name}
                        </h1>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-zinc-500 dark:text-zinc-400">
                            <span className="flex items-center gap-1.5">
                                <EnvelopeIcon className="size-4" />
                                {currentUser.email}
                            </span>
                            <span className="flex items-center gap-1.5">
                                <CalendarIcon className="size-4" />
                                Joined {memberSince}
                            </span>
                        </div>
                    </div>

                    <div className="mt-6 grid gap-3 sm:grid-cols-3">
                        {stats.map(({ label, value, icon: Icon }) => (
                            <div
                                key={label}
                                className="flex items-center gap-3.5 rounded-xl border border-zinc-100 bg-zinc-50/70 px-4 py-3.5 dark:border-white/6 dark:bg-white/3"
                            >
                                <span className="flex size-10 items-center justify-center rounded-xl bg-accent-soft text-accent-content">
                                    <Icon className="size-5" />
                                </span>
                                <div>
                                    <div className="text-xl font-bold text-zinc-900 tabular-nums dark:text-white">
                                        {value}
                                    </div>
                                    <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{label}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <div className="grid items-start gap-6 lg:grid-cols-2">
                <form onSubmit={submitProfile}>
                    <Panel
                        title="Profile information"
                        description="Update your profile photo, display name, and email address."
                        icon={UserCircleIcon}
                        footer={
                            <Button type="submit" variant="primary" icon={CheckIcon} loading={profileForm.processing}>
                                Save profile
                            </Button>
                        }
                    >
                        <div className="flex flex-col gap-5">
                            <div>
                                <div className="mb-2 text-sm font-medium text-zinc-900 dark:text-white">
                                    Profile photo
                                </div>
                                <div className="flex items-center gap-4 rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/60 p-4 dark:border-white/10 dark:bg-white/2">
                                    <AvatarInitials name={currentUser.name} src={avatarPreview} size="lg" />

                                    <div className="min-w-0 flex-1">
                                        <Text className="text-xs">JPG, PNG, GIF, or WebP up to 2 MB.</Text>
                                        <div className="mt-2 flex flex-wrap items-center gap-2">
                                            <input
                                                ref={fileInputRef}
                                                type="file"
                                                accept="image/png,image/jpeg,image/webp,image/gif"
                                                onChange={handleAvatarChange}
                                                className="hidden"
                                            />
                                            <Button
                                                type="button"
                                                size="sm"
                                                icon={ArrowUpTrayIcon}
                                                onClick={() => fileInputRef.current?.click()}
                                            >
                                                {avatarPreview ? 'Change photo' : 'Upload photo'}
                                            </Button>
                                            {avatarPreview && (
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="ghost"
                                                    icon={TrashIcon}
                                                    onClick={handleRemoveAvatar}
                                                    className="text-rose-600! dark:text-rose-400!"
                                                >
                                                    Remove
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                {profileForm.errors.avatar && (
                                    <Text className="mt-1.5 text-sm text-rose-600 dark:text-rose-400">
                                        {profileForm.errors.avatar}
                                    </Text>
                                )}
                            </div>

                            <Input
                                name="name"
                                label="Full name"
                                placeholder="Enter your full name"
                                value={profileForm.data.name}
                                onValueChange={(value) => profileForm.setData('name', value)}
                                error={profileForm.errors.name}
                                required
                            />

                            <Input
                                name="email"
                                type="email"
                                label="Email address"
                                placeholder="you@example.com"
                                value={profileForm.data.email}
                                onValueChange={(value) => profileForm.setData('email', value)}
                                error={profileForm.errors.email}
                                required
                            />
                        </div>
                    </Panel>
                </form>

                <form onSubmit={submitPassword}>
                    <Panel
                        title="Update password"
                        description="Use a long, unique password you don't use anywhere else."
                        icon={LockClosedIcon}
                        footer={
                            <Button type="submit" variant="primary" icon={KeyIcon} loading={passwordForm.processing}>
                                Update password
                            </Button>
                        }
                    >
                        <div className="flex flex-col gap-5">
                            <Input
                                name="current_password"
                                type="password"
                                label="Current password"
                                placeholder="Enter your current password"
                                viewable
                                autoComplete="current-password"
                                value={passwordForm.data.current_password}
                                onValueChange={(value) => passwordForm.setData('current_password', value)}
                                error={passwordForm.errors.current_password}
                                required
                            />

                            <Input
                                name="password"
                                type="password"
                                label="New password"
                                placeholder="Enter a new strong password"
                                viewable
                                autoComplete="new-password"
                                value={passwordForm.data.password}
                                onValueChange={(value) => passwordForm.setData('password', value)}
                                error={passwordForm.errors.password}
                                required
                            />

                            <Input
                                name="password_confirmation"
                                type="password"
                                label="Confirm new password"
                                placeholder="Re-enter your new password"
                                viewable
                                autoComplete="new-password"
                                value={passwordForm.data.password_confirmation}
                                onValueChange={(value) => passwordForm.setData('password_confirmation', value)}
                                error={passwordForm.errors.password_confirmation}
                                required
                            />
                        </div>
                    </Panel>
                </form>
            </div>

            <TrustedDevicesPanel devices={trusted_devices} currentId={current_trusted_device_id} />

            <Panel
                title="Granted permissions"
                description={`Abilities inherited from your assigned roles (${permissions.length} total).`}
                icon={ShieldCheckIcon}
            >
                {permissions.length === 0 ? (
                    <Text className="text-sm">No permissions assigned yet.</Text>
                ) : (
                    <div className="flex flex-wrap gap-1.5">
                        {permissions.map((perm) => (
                            <span
                                key={perm}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-white/8 dark:bg-white/4 dark:text-zinc-300"
                            >
                                <CheckIcon className="size-3 text-accent-content" />
                                {perm}
                            </span>
                        ))}
                    </div>
                )}
            </Panel>
        </AppLayout>
    );
}

function formatDate(iso: string | null): string {
    if (!iso) return 'Never';
    return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function TrustedDevicesPanel({ devices, currentId }: { devices: TrustedDevice[]; currentId: number | null }) {
    const [revoking, setRevoking] = useState<TrustedDevice | null>(null);
    const [processing, setProcessing] = useState(false);

    function confirmRevoke() {
        if (!revoking) return;
        setProcessing(true);
        router.delete(`/trusted-devices/${revoking.id}`, {
            preserveScroll: true,
            onFinish: () => {
                setProcessing(false);
                setRevoking(null);
            },
        });
    }

    return (
        <Panel
            title="Trusted devices"
            description="Browsers that can skip the emailed sign-in code until their trust expires."
            icon={ComputerDesktopIcon}
            actions={
                <Badge size="sm" color={devices.length > 0 ? 'sky' : 'zinc'}>
                    {devices.length} active
                </Badge>
            }
            padded={devices.length === 0}
        >
            {devices.length === 0 ? (
                <div className="flex items-center gap-3 text-sm text-zinc-500 dark:text-zinc-400">
                    <ShieldCheckIcon className="size-5 shrink-0 text-accent-content" />
                    No trusted devices. Every sign-in asks for a verification code.
                </div>
            ) : (
                <ul className="divide-y divide-zinc-100 dark:divide-white/5">
                    {devices.map((device) => {
                        const isCurrent = device.id === currentId;
                        const isMobile = /Android|iPhone|iPad/.test(device.name);
                        const DeviceIcon = isMobile ? DevicePhoneMobileIcon : ComputerDesktopIcon;
                        return (
                            <li key={device.id} className="flex flex-wrap items-center gap-4 px-5 py-4 sm:px-6">
                                <span
                                    className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
                                        isCurrent
                                            ? 'bg-accent text-accent-foreground shadow-md shadow-accent/25'
                                            : 'bg-zinc-100 text-zinc-500 dark:bg-white/6 dark:text-zinc-400'
                                    }`}
                                >
                                    <DeviceIcon className="size-5" />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-sm font-semibold text-zinc-900 dark:text-white">
                                            {device.name}
                                        </span>
                                        {isCurrent && (
                                            <Badge size="sm" color="emerald">
                                                This device
                                            </Badge>
                                        )}
                                    </div>
                                    <div className="mt-0.5 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                                        {device.ip_address && <span>IP {device.ip_address}</span>}
                                        <span>Last used {formatDate(device.last_used_at)}</span>
                                        <span>Trusted until {formatDate(device.expires_at)}</span>
                                    </div>
                                </div>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    icon={TrashIcon}
                                    onClick={() => setRevoking(device)}
                                    className="text-rose-600! dark:text-rose-400!"
                                >
                                    Revoke
                                </Button>
                            </li>
                        );
                    })}
                </ul>
            )}

            <ConfirmDialog
                open={revoking !== null}
                title="Revoke this device?"
                description={`${revoking?.name ?? 'This device'} will need a verification code the next time it signs in.`}
                confirmLabel="Revoke device"
                loading={processing}
                onConfirm={confirmRevoke}
                onCancel={() => setRevoking(null)}
            />
        </Panel>
    );
}
