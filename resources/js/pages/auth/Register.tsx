import { Button, Input, Link } from '@fluxui-dev/react';
import { ArrowRightIcon, BoltIcon, ShieldCheckIcon, UserGroupIcon } from '@fluxui-dev/react/icons';
import { Form } from '@inertiajs/react';

import AuthLayout, { type AuthHighlight } from '@/layouts/AuthLayout';

const highlights: AuthHighlight[] = [
    {
        icon: BoltIcon,
        title: 'Up and running in seconds',
        description: 'Create your account and start writing right away.',
    },
    {
        icon: UserGroupIcon,
        title: 'Built for teams',
        description: 'Collaborate with editors and authors under clear, shared roles.',
    },
    {
        icon: ShieldCheckIcon,
        title: 'Secure by default',
        description: 'Passwords are hashed and sessions are encrypted end to end.',
    },
];

export default function Register() {
    return (
        <AuthLayout
            title="Create your account"
            pageTitle="Register"
            description="Enter your details below to get started."
            headline="Join your team's publishing workspace."
            blurb="One account gives you access to posts, people, and permissions — whatever your role allows."
            highlights={highlights}
            footer={
                <>
                    Already have an account? <Link href="/login">Sign in</Link>
                </>
            }
        >
            <Form
                action="/register"
                method="post"
                resetOnError={['password', 'password_confirmation']}
                className="flex flex-col gap-5"
            >
                <Input name="name" label="Full name" placeholder="Jane Doe" autoComplete="name" autoFocus required />

                <Input
                    name="email"
                    type="email"
                    label="Email address"
                    placeholder="you@company.com"
                    autoComplete="email"
                    required
                />

                <div className="grid gap-5 sm:grid-cols-2">
                    <Input
                        name="password"
                        type="password"
                        label="Password"
                        placeholder="Password"
                        autoComplete="new-password"
                        viewable
                        required
                    />

                    <Input
                        name="password_confirmation"
                        type="password"
                        label="Confirm password"
                        placeholder="Confirm password"
                        autoComplete="new-password"
                        viewable
                        required
                    />
                </div>

                <Button type="submit" variant="primary" iconTrailing={ArrowRightIcon} className="mt-1 h-11 w-full">
                    Create account
                </Button>
            </Form>
        </AuthLayout>
    );
}
