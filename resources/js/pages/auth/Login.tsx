import { Button, Callout, Checkbox, Input, Link, Separator } from '@fluxui-dev/react';
import { ArrowRightIcon, DocumentTextIcon, KeyIcon, ShieldCheckIcon } from '@fluxui-dev/react/icons';
import { useForm, usePage } from '@inertiajs/react';
import type { FormEvent } from 'react';

import AuthLayout, { type AuthHighlight } from '@/layouts/AuthLayout';

const demoAccounts = [
    { role: 'Admin', email: 'admin@example.com', dot: 'bg-rose-500', note: 'Full access' },
    { role: 'Editor', email: 'editor@example.com', dot: 'bg-sky-500', note: 'Edit & publish' },
    { role: 'Author', email: 'author@example.com', dot: 'bg-emerald-500', note: 'Own drafts' },
];

const highlights: AuthHighlight[] = [
    {
        icon: DocumentTextIcon,
        title: 'Editorial workflow',
        description: 'Draft, review, and publish articles with clean slugs and ownership controls.',
    },
    {
        icon: ShieldCheckIcon,
        title: 'Role-based access control',
        description: 'Assign roles to people and enforce every action through typed Rust policies.',
    },
    {
        icon: KeyIcon,
        title: 'Granular permissions',
        description: 'Compose fine-grained abilities like posts.publish and users.manage.',
    },
];

export default function Login() {
    const { name, status } = usePage().props;

    const form = useForm({
        email: '',
        password: '',
        remember: false,
    });

    function fillDemo(email: string) {
        form.setData({
            email,
            password: 'password',
            remember: true,
        });
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post('/login', {
            onError: () => form.reset('password'),
        });
    }

    return (
        <AuthLayout
            title="Welcome back"
            pageTitle="Sign in"
            description={`Sign in to continue to your ${name} workspace.`}
            headline="Publish faster with type-safe roles and permissions."
            blurb="Manage authors, editors, and administrators from one unified workspace."
            highlights={highlights}
            footer="Accounts are provisioned by your workspace administrator."
        >
            {status && <Callout variant="success" heading={status} className="mb-6" />}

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

                <div className="relative">
                    <Input
                        name="password"
                        type="password"
                        label="Password"
                        placeholder="Enter your password"
                        autoComplete="current-password"
                        viewable
                        value={form.data.password}
                        onValueChange={(value) => form.setData('password', value)}
                        error={form.errors.password}
                        required
                    />
                    <Link href="/forgot-password" className="absolute end-0 top-0 text-xs font-medium">
                        Forgot password?
                    </Link>
                </div>

                <Checkbox
                    name="remember"
                    label="Keep me signed in"
                    checked={form.data.remember}
                    onCheckedChange={(checked) => form.setData('remember', checked)}
                />

                <Button
                    type="submit"
                    variant="primary"
                    iconTrailing={ArrowRightIcon}
                    loading={form.processing}
                    className="mt-1 h-11 w-full"
                >
                    Sign in
                </Button>
            </form>

            <Separator variant="subtle" text="Demo accounts" className="my-8" />

            <div className="grid grid-cols-3 gap-2.5">
                {demoAccounts.map((account) => {
                    const selected = form.data.email === account.email;
                    return (
                        <button
                            key={account.email}
                            type="button"
                            onClick={() => fillDemo(account.email)}
                            aria-pressed={selected}
                            className={`group flex flex-col items-start rounded-xl border p-3 text-left transition hover:-translate-y-0.5 hover:shadow-card ${
                                selected
                                    ? 'border-accent bg-accent-soft ring-1 ring-accent'
                                    : 'border-zinc-200 bg-white hover:border-zinc-300 dark:border-white/10 dark:bg-white/3 dark:hover:border-white/20'
                            }`}
                        >
                            <span className="flex items-center gap-1.5 text-sm font-semibold text-zinc-900 dark:text-white">
                                <span className={`size-2 rounded-full ${account.dot}`} />
                                {account.role}
                            </span>
                            <span className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{account.note}</span>
                        </button>
                    );
                })}
            </div>
            <p className="mt-3 text-center text-xs text-zinc-500 dark:text-zinc-400">
                Click a role to fill its credentials (password: <span className="font-mono">password</span>).
            </p>
        </AuthLayout>
    );
}
