import { Button } from '@fluxui-dev/react';
import {
    ArrowRightIcon,
    ArrowTopRightOnSquareIcon,
    BoltIcon,
    DocumentTextIcon,
    ShieldCheckIcon,
} from '@fluxui-dev/react/icons';
import { Head, usePage } from '@inertiajs/react';

import { useDocumentAccent } from '@/components/AccentTheme';

import laravel from '../../images/laravel.svg';

interface Props {
    laravelVersion: string;
}

const features = [
    {
        icon: DocumentTextIcon,
        title: 'Editorial workflow',
        description: 'Draft, review, and publish posts with ownership controls.',
    },
    {
        icon: ShieldCheckIcon,
        title: 'Roles & permissions',
        description: 'Fine-grained access control enforced by typed Rust policies.',
    },
    {
        icon: BoltIcon,
        title: 'Fast by design',
        description: 'A Rust backend with an Inertia + React frontend.',
    },
];

const links = [
    { label: 'Laravel Rust docs', href: 'https://laravel.com/rust/docs' },
    { label: 'Flux for React', href: 'https://fluxui.dev/react/docs/installation' },
    { label: 'Laravel Cloud', href: 'https://cloud.laravel.com' },
];

export default function Welcome({ laravelVersion }: Props) {
    const { auth, name, settings } = usePage().props;
    const accent = useDocumentAccent(settings?.sidebar_color);

    return (
        <div
            data-accent={accent}
            className="relative flex min-h-dvh flex-col overflow-hidden bg-white dark:bg-zinc-950"
        >
            <Head title="Welcome" />

            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[36rem] bg-[radial-gradient(60%_70%_at_50%_0%,color-mix(in_oklab,var(--color-accent)_18%,transparent),transparent)]"
            />
            <div
                aria-hidden="true"
                className="bg-grid pointer-events-none absolute inset-x-0 top-0 h-[36rem] text-zinc-900 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)] dark:text-white"
            />

            <header className="relative mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
                <span className="flex items-center gap-3">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-accent text-sm font-bold text-accent-foreground shadow-lg shadow-accent/25">
                        {name.charAt(0).toUpperCase()}
                    </span>
                    <span className="font-semibold tracking-tight text-zinc-900 dark:text-white">{name}</span>
                </span>

                <nav className="flex items-center gap-2">
                    {auth.user ? (
                        <Button href="/dashboard" size="sm" variant="primary" iconTrailing={ArrowRightIcon}>
                            Dashboard
                        </Button>
                    ) : (
                        <>
                            <Button href="/login" size="sm" variant="ghost">
                                Log in
                            </Button>
                            <Button href="/register" size="sm" variant="primary">
                                Get started
                            </Button>
                        </>
                    )}
                </nav>
            </header>

            <main className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col items-center px-6 pt-16 pb-20 text-center sm:pt-24">
                <span className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white/70 px-3 py-1 text-xs font-medium text-zinc-600 backdrop-blur dark:border-white/10 dark:bg-white/5 dark:text-zinc-300">
                    <span className="size-1.5 rounded-full bg-accent" />
                    Laravel Rust v{laravelVersion}
                </span>

                <h1 className="animate-fade-up mt-6 max-w-3xl text-4xl font-bold tracking-tight text-balance text-zinc-900 sm:text-6xl dark:text-white">
                    Publish and manage your content <span className="text-accent-content">with confidence.</span>
                </h1>
                <p className="animate-fade-up mt-6 max-w-xl text-lg leading-relaxed text-zinc-600 dark:text-zinc-400">
                    A secure admin workspace for posts, people, and permissions — built with Laravel Rust and Flux for
                    React.
                </p>

                <div className="animate-fade-up mt-10 flex flex-wrap justify-center gap-3">
                    <Button
                        href={auth.user ? '/dashboard' : '/login'}
                        variant="primary"
                        iconTrailing={ArrowRightIcon}
                        className="h-11 px-5"
                    >
                        {auth.user ? 'Open dashboard' : 'Sign in to continue'}
                    </Button>
                    {!auth.user && (
                        <Button href="/register" className="h-11 px-5">
                            Create an account
                        </Button>
                    )}
                </div>

                <div className="mt-20 grid w-full gap-4 text-left sm:grid-cols-3">
                    {features.map(({ icon: Icon, title, description }) => (
                        <div
                            key={title}
                            className="surface p-6 transition hover:-translate-y-0.5 hover:shadow-elevated"
                        >
                            <span className="flex size-11 items-center justify-center rounded-xl bg-accent-soft text-accent-content">
                                <Icon className="size-5" />
                            </span>
                            <h2 className="mt-5 font-semibold text-zinc-900 dark:text-white">{title}</h2>
                            <p className="mt-1.5 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
                                {description}
                            </p>
                        </div>
                    ))}
                </div>
            </main>

            <footer className="relative border-t border-zinc-100 dark:border-white/6">
                <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-6">
                    <img src={laravel} alt="Laravel" className="h-6 w-auto opacity-70 dark:invert" />
                    <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                        {links.map((link) => (
                            <li key={link.href}>
                                <a
                                    href={link.href}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-zinc-500 transition hover:text-accent-content dark:text-zinc-400"
                                >
                                    {link.label}
                                    <ArrowTopRightOnSquareIcon className="size-3.5" />
                                </a>
                            </li>
                        ))}
                    </ul>
                </div>
            </footer>
        </div>
    );
}
