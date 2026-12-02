import { Button } from '@fluxui-dev/react';
import { ArrowLeftIcon, ExclamationTriangleIcon, LockClosedIcon, MagnifyingGlassIcon } from '@fluxui-dev/react/icons';
import { Head, usePage } from '@inertiajs/react';

import { useDocumentAccent } from '@/components/AccentTheme';

interface Props {
    error: {
        status: number;
        message: string;
    };
}

const TITLES: Record<number, string> = {
    403: 'Access denied',
    404: 'Page not found',
    419: 'Page expired',
    429: 'Too many requests',
    500: 'Something went wrong',
    503: 'Service unavailable',
};

export default function Error({ error }: Props) {
    const { auth, settings } = usePage().props;
    const accent = useDocumentAccent(settings?.sidebar_color);
    const Icon =
        error.status === 403 ? LockClosedIcon : error.status === 404 ? MagnifyingGlassIcon : ExclamationTriangleIcon;
    const title = TITLES[error.status] ?? 'Unexpected error';

    return (
        <div
            data-accent={accent}
            className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-white px-6 dark:bg-zinc-950"
        >
            <Head title={`${error.status} · ${title}`} />

            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_50%_at_50%_40%,color-mix(in_oklab,var(--color-accent)_12%,transparent),transparent)]"
            />
            <div
                aria-hidden="true"
                className="bg-grid pointer-events-none absolute inset-0 text-zinc-900 [mask-image:radial-gradient(ellipse_at_center,black,transparent_65%)] dark:text-white"
            />

            <main className="animate-fade-up relative flex max-w-md flex-col items-center text-center">
                <span className="flex size-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground shadow-lg shadow-accent/25">
                    <Icon className="size-7" />
                </span>
                <p className="mt-8 text-7xl font-extrabold tracking-tight text-zinc-900 tabular-nums dark:text-white">
                    {error.status}
                </p>
                <h1 className="mt-3 text-xl font-semibold text-zinc-900 dark:text-white">{title}</h1>
                <p className="mt-2 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">{error.message}</p>

                <div className="mt-8 flex flex-wrap justify-center gap-3">
                    <Button href={auth?.user ? '/dashboard' : '/'} variant="primary" icon={ArrowLeftIcon}>
                        {auth?.user ? 'Back to dashboard' : 'Back to home'}
                    </Button>
                </div>
            </main>
        </div>
    );
}
