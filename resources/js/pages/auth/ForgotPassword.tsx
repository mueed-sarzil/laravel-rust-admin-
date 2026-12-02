import { Button, Callout, Input, Link } from '@fluxui-dev/react';
import { ArrowLeftIcon, EnvelopeIcon, KeyIcon, ShieldCheckIcon } from '@fluxui-dev/react/icons';
import { useForm, usePage } from '@inertiajs/react';
import type { FormEvent } from 'react';

import AuthLayout, { type AuthHighlight } from '@/layouts/AuthLayout';

const highlights: AuthHighlight[] = [
    {
        icon: EnvelopeIcon,
        title: 'Queued email delivery',
        description: 'Reset links are dispatched asynchronously through the background queue.',
    },
    {
        icon: ShieldCheckIcon,
        title: 'Signed one-time tokens',
        description: 'Every reset token is hashed, time-limited, and invalidated after use.',
    },
    {
        icon: KeyIcon,
        title: 'Zero plaintext storage',
        description: 'Passwords are protected with bcrypt and never exposed in logs or responses.',
    },
];

export default function ForgotPassword() {
    const { status } = usePage().props;

    const form = useForm({
        email: '',
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post('/forgot-password', {
            preserveScroll: true,
        });
    }

    return (
        <AuthLayout
            title="Forgot your password?"
            pageTitle="Forgot Password"
            description="Enter your account email and we'll send you a secure reset link."
            headline="Regain access to your workspace securely."
            blurb="We'll email a one-time link so you can choose a new password in moments."
            highlights={highlights}
            footer={
                <Link href="/login" className="inline-flex items-center gap-1.5 font-medium">
                    <ArrowLeftIcon className="size-4" />
                    Back to sign in
                </Link>
            }
        >
            {status && <Callout variant="success" icon={EnvelopeIcon} heading={status} className="mb-6" />}

            <form onSubmit={submit} className="flex flex-col gap-5">
                <Input
                    name="email"
                    type="email"
                    label="Email address"
                    placeholder="you@company.com"
                    autoComplete="email"
                    autoFocus
                    value={form.data.email}
                    onValueChange={(value) => form.setData('email', value)}
                    error={form.errors.email}
                    required
                />

                <Button
                    type="submit"
                    variant="primary"
                    icon={EnvelopeIcon}
                    loading={form.processing}
                    className="h-11 w-full"
                >
                    Send reset link
                </Button>
            </form>
        </AuthLayout>
    );
}
