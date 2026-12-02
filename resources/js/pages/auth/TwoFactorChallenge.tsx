import { Button, Callout, Checkbox, Link, Otp } from '@fluxui-dev/react';
import {
    ArrowLeftIcon,
    ArrowPathIcon,
    ClockIcon,
    ComputerDesktopIcon,
    EnvelopeIcon,
    FingerPrintIcon,
    LockClosedIcon,
    ShieldCheckIcon,
} from '@fluxui-dev/react/icons';
import { router, useForm, usePage } from '@inertiajs/react';
import { type FormEvent, useEffect, useState } from 'react';

import AuthLayout, { type AuthHighlight } from '@/layouts/AuthLayout';

const RESEND_COOLDOWN_SECONDS = 30;

const highlights: AuthHighlight[] = [
    {
        icon: FingerPrintIcon,
        title: 'Two-step verification',
        description: 'A password alone is not enough. Each sign-in is confirmed through your inbox.',
    },
    {
        icon: ClockIcon,
        title: 'Short-lived, single-use codes',
        description: 'Codes expire after a few minutes and stop working once you have signed in.',
    },
    {
        icon: LockClosedIcon,
        title: 'Brute-force protection',
        description: 'Repeated wrong codes end the attempt and require a fresh sign-in.',
    },
];

function formatClock(totalSeconds: number): string {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export default function TwoFactorChallenge({
    email,
    expires_in_minutes,
    trusted_device_days,
}: {
    email: string;
    expires_in_minutes: number;
    trusted_device_days: number;
}) {
    const { status } = usePage().props;
    const form = useForm({ code: '', trust_device: false });

    const [secondsLeft, setSecondsLeft] = useState(expires_in_minutes * 60);
    const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);
    const [resending, setResending] = useState(false);

    useEffect(() => {
        const timer = window.setInterval(() => {
            setSecondsLeft((value) => Math.max(0, value - 1));
            setCooldown((value) => Math.max(0, value - 1));
        }, 1000);
        return () => window.clearInterval(timer);
    }, []);

    function submit(event?: FormEvent) {
        event?.preventDefault();
        if (form.processing) return;
        form.post('/two-factor-challenge', {
            onError: () => form.reset('code'),
        });
    }

    function resend() {
        setResending(true);
        router.post(
            '/two-factor-challenge/resend',
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    form.reset('code');
                    form.clearErrors();
                    setSecondsLeft(expires_in_minutes * 60);
                    setCooldown(RESEND_COOLDOWN_SECONDS);
                },
                onFinish: () => setResending(false),
            },
        );
    }

    const expired = secondsLeft === 0;

    return (
        <AuthLayout
            title="Check your email"
            pageTitle="Two-factor verification"
            description={
                <>
                    We sent a 6-digit code to{' '}
                    <span className="font-semibold text-zinc-900 dark:text-white">{email}</span>. Can't find it? Check
                    your spam folder.
                </>
            }
            headline="Your account is protected by two-step verification."
            blurb="Confirming each sign-in through your email keeps your workspace safe, even if a password leaks."
            highlights={highlights}
            footer={
                <Link href="/login" className="inline-flex items-center gap-1.5 font-medium">
                    <ArrowLeftIcon className="size-4" />
                    Use a different account
                </Link>
            }
        >
            {status && <Callout variant="success" icon={EnvelopeIcon} heading={status} className="mb-6" />}

            <form onSubmit={submit} className="flex flex-col gap-5">
                {trusted_device_days > 0 && (
                    <label
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                            form.data.trust_device
                                ? 'border-transparent bg-accent-soft ring-2 ring-accent'
                                : 'border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50 dark:border-white/8 dark:hover:border-white/15 dark:hover:bg-white/3'
                        }`}
                    >
                        <span
                            className={`flex size-9 shrink-0 items-center justify-center rounded-lg transition ${
                                form.data.trust_device
                                    ? 'bg-accent text-accent-foreground shadow-md shadow-accent/25'
                                    : 'bg-zinc-100 text-zinc-500 dark:bg-white/6 dark:text-zinc-400'
                            }`}
                        >
                            <ComputerDesktopIcon className="size-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold text-zinc-900 dark:text-white">
                                Trust this device for {trusted_device_days} days
                            </span>
                            <span className="mt-0.5 block text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                                Skip the code when you sign in from this browser. Don't use this on shared or public
                                computers.
                            </span>
                        </span>
                        <Checkbox
                            name="trust_device"
                            checked={form.data.trust_device}
                            onCheckedChange={(checked) => form.setData('trust_device', checked === true)}
                            aria-label={`Trust this device for ${trusted_device_days} days`}
                            className="mt-1"
                        />
                    </label>
                )}

                <div className="mx-auto w-fit">
                    <Otp
                        name="code"
                        mode="numeric"
                        autoFocus
                        submit="auto"
                        value={form.data.code}
                        onValueChange={(value: string) => form.setData('code', value)}
                        error={form.errors.code}
                        aria-label="Verification code"
                        className="gap-2 sm:gap-3"
                    >
                        {Array.from({ length: 6 }, (_, index) => (
                            <Otp.Input
                                key={index}
                                className="w-11 sm:w-13"
                                inputClassName="h-13! text-xl! font-semibold text-zinc-900! sm:h-14! dark:text-white!"
                            />
                        ))}
                    </Otp>
                </div>

                <div
                    className={`flex items-center justify-center gap-2 text-sm ${
                        expired ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                >
                    <ClockIcon className="size-4" />
                    {expired ? (
                        <span>This code has expired. Request a new one below.</span>
                    ) : (
                        <span>
                            Code expires in{' '}
                            <span className="font-semibold text-zinc-900 tabular-nums dark:text-white">
                                {formatClock(secondsLeft)}
                            </span>
                        </span>
                    )}
                </div>

                <Button
                    type="submit"
                    variant="primary"
                    icon={ShieldCheckIcon}
                    loading={form.processing}
                    disabled={form.data.code.length !== 6 || expired}
                    className="h-11 w-full"
                >
                    Verify and sign in
                </Button>
            </form>

            <div className="mt-5 flex items-center justify-center gap-2 border-t border-zinc-100 pt-5 text-sm text-zinc-500 dark:border-white/8 dark:text-zinc-400">
                <span>Didn't get a code?</span>
                <button
                    type="button"
                    onClick={resend}
                    disabled={cooldown > 0 || resending}
                    className="inline-flex items-center gap-1.5 font-semibold text-accent-content transition hover:underline disabled:cursor-not-allowed disabled:text-zinc-400 disabled:no-underline"
                >
                    <ArrowPathIcon className={`size-4 ${resending ? 'animate-spin' : ''}`} />
                    {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
                </button>
            </div>
        </AuthLayout>
    );
}
