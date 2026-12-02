import { Button, Input, Link } from '@fluxui-dev/react';
import { ArrowLeftIcon, CheckIcon, ClockIcon, LockClosedIcon, ShieldCheckIcon } from '@fluxui-dev/react/icons';
import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import AuthLayout, { type AuthHighlight } from '@/layouts/AuthLayout';

interface Props {
    token: string;
    email: string;
}

const highlights: AuthHighlight[] = [
    {
        icon: LockClosedIcon,
        title: 'Use a strong passphrase',
        description: 'Long, unique passwords are the best defense for your account.',
    },
    {
        icon: ClockIcon,
        title: 'Link expires on use',
        description: 'This reset link stops working as soon as your password is changed.',
    },
    {
        icon: ShieldCheckIcon,
        title: 'Bcrypt protected',
        description: 'Your new password is hashed before it is ever stored.',
    },
];

export default function ResetPassword({ token, email }: Props) {
    const form = useForm({
        token,
        email,
        password: '',
        password_confirmation: '',
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post('/reset-password', {
            onError: () => form.reset('password', 'password_confirmation'),
        });
    }

    return (
        <AuthLayout
            title="Set a new password"
            pageTitle="Reset Password"
            description={
                <>
                    Choose a new password for{' '}
                    <strong className="font-semibold text-zinc-900 dark:text-white">{email}</strong>.
                </>
            }
            headline="Choose a strong new password."
            blurb="Once updated, your reset link expires immediately and you can sign in with your new credentials."
            highlights={highlights}
            footer={
                <span className="inline-flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
                    <Link href="/login" className="inline-flex items-center gap-1.5 font-medium">
                        <ArrowLeftIcon className="size-4" />
                        Back to sign in
                    </Link>
                    <Link href="/forgot-password" className="font-medium">
                        Request a new link
                    </Link>
                </span>
            }
        >
            <form onSubmit={submit} className="flex flex-col gap-5">
                <Input
                    name="email"
                    type="email"
                    label="Email address"
                    value={form.data.email}
                    autoComplete="username"
                    readOnly
                    variant="filled"
                    error={form.errors.email}
                />

                <Input
                    name="password"
                    type="password"
                    label="New password"
                    placeholder="Enter a new strong password"
                    autoComplete="new-password"
                    autoFocus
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

                <Button
                    type="submit"
                    variant="primary"
                    icon={CheckIcon}
                    loading={form.processing}
                    className="mt-1 h-11 w-full"
                >
                    Reset password
                </Button>
            </form>
        </AuthLayout>
    );
}
