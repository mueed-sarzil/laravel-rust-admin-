import { Button, Input } from '@fluxui-dev/react';
import {
    ArrowPathIcon,
    ArrowRightStartOnRectangleIcon,
    CheckCircleIcon,
    ClockIcon,
    KeyIcon,
    ShieldCheckIcon,
} from '@fluxui-dev/react/icons';
import { Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import AuthLayout, { type AuthHighlight } from '@/layouts/AuthLayout';

const highlights: AuthHighlight[] = [
    {
        icon: ArrowPathIcon,
        title: 'Regular password rotation',
        description: 'Changing passwords on a schedule limits how long a leaked password stays useful.',
    },
    {
        icon: ShieldCheckIcon,
        title: 'Other sessions signed out',
        description: 'Updating your password ends every other session on your account.',
    },
    {
        icon: KeyIcon,
        title: 'Stored as a one-way hash',
        description: 'Your new password is hashed with bcrypt and never stored or logged in plain text.',
    },
];

const tips = [
    'At least 8 characters — longer is stronger',
    'A passphrase of several random words works well',
    'Different from your current password',
    'Not used on any other website',
];

export default function ExpiredPassword({ max_age_days }: { max_age_days: number }) {
    const form = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.put('/password/expired', {
            onError: () => form.reset('current_password', 'password', 'password_confirmation'),
        });
    }

    return (
        <AuthLayout
            title="Time for a new password"
            pageTitle="Password expired"
            description={`Your workspace requires a new password every ${max_age_days} days. Choose a new one to continue.`}
            headline="Keeping your account secure, one rotation at a time."
            blurb="Your administrator has enabled scheduled password changes to protect sensitive workspace data."
            highlights={highlights}
            footer={
                <Link
                    href="/logout"
                    method="post"
                    as="button"
                    className="inline-flex items-center gap-1.5 font-medium text-zinc-500 transition hover:text-zinc-900 dark:hover:text-white"
                >
                    <ArrowRightStartOnRectangleIcon className="size-4" />
                    Sign out instead
                </Link>
            }
        >
            <div className="mb-7 flex items-start gap-3.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/20 dark:bg-amber-500/8">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                    <ClockIcon className="size-5" />
                </span>
                <div className="text-sm">
                    <div className="font-semibold text-amber-900 dark:text-amber-200">Your password has expired</div>
                    <div className="mt-0.5 text-amber-800/80 dark:text-amber-200/70">
                        You'll be able to use the workspace again as soon as it's updated.
                    </div>
                </div>
            </div>

            <form onSubmit={submit} className="flex flex-col gap-5">
                <Input
                    name="current_password"
                    type="password"
                    label="Current password"
                    placeholder="Enter your current password"
                    autoComplete="current-password"
                    autoFocus
                    viewable
                    value={form.data.current_password}
                    onValueChange={(value) => form.setData('current_password', value)}
                    error={form.errors.current_password}
                    required
                />
                <Input
                    name="password"
                    type="password"
                    label="New password"
                    placeholder="Choose a strong new password"
                    autoComplete="new-password"
                    viewable
                    value={form.data.password}
                    onValueChange={(value) => form.setData('password', value)}
                    error={form.errors.password}
                    required
                />
                <Input
                    name="password_confirmation"
                    type="password"
                    label="Confirm new password"
                    placeholder="Re-enter your new password"
                    autoComplete="new-password"
                    viewable
                    value={form.data.password_confirmation}
                    onValueChange={(value) => form.setData('password_confirmation', value)}
                    error={form.errors.password_confirmation}
                    required
                />

                <ul className="grid gap-1.5 rounded-xl border border-zinc-100 bg-zinc-50/70 p-4 text-xs text-zinc-600 dark:border-white/6 dark:bg-white/3 dark:text-zinc-400">
                    {tips.map((tip) => (
                        <li key={tip} className="flex items-center gap-2">
                            <CheckCircleIcon className="size-4 shrink-0 text-accent-content" />
                            {tip}
                        </li>
                    ))}
                </ul>

                <Button
                    type="submit"
                    variant="primary"
                    icon={KeyIcon}
                    loading={form.processing}
                    className="h-11 w-full"
                >
                    Update password and continue
                </Button>
            </form>
        </AuthLayout>
    );
}
