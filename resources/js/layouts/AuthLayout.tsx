import { Heading, Text } from '@fluxui-dev/react';
import { CheckBadgeIcon } from '@fluxui-dev/react/icons';
import { Head, Link, usePage } from '@inertiajs/react';
import type { ComponentType, ReactNode, SVGProps } from 'react';

import { useDocumentAccent } from '@/components/AccentTheme';

export interface AuthHighlight {
    icon: ComponentType<SVGProps<SVGSVGElement>>;
    title: string;
    description: string;
}

interface Props {
    title: string;
    description: ReactNode;
    /** Browser tab title; defaults to `title`. */
    pageTitle?: string;
    headline?: string;
    blurb?: string;
    highlights?: AuthHighlight[];
    footer?: ReactNode;
    children: ReactNode;
}

export default function AuthLayout({
    title,
    description,
    pageTitle,
    headline = 'One secure workspace for your content and your team.',
    blurb = 'Publish articles, manage people, and control every permission from a single, fast admin console.',
    highlights = [],
    footer,
    children,
}: Props) {
    const { name, settings } = usePage().props;
    const accent = useDocumentAccent(settings?.sidebar_color);

    const logo = settings?.logo_url ? (
        <img src={settings.logo_url} alt={name} className="h-9 max-w-44 object-contain" />
    ) : null;

    return (
        <div
            data-accent={accent}
            className="grid min-h-dvh bg-white lg:h-dvh lg:grid-cols-[1.05fr_1fr] lg:overflow-hidden dark:bg-zinc-950"
        >
            <Head title={pageTitle ?? title} />

            <aside className="dark relative hidden flex-col overflow-hidden bg-zinc-950 px-10 py-8 text-white lg:flex xl:px-14 xl:py-10">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_60%_at_0%_0%,color-mix(in_oklab,var(--color-accent)_45%,transparent),transparent),radial-gradient(60%_50%_at_100%_100%,color-mix(in_oklab,var(--color-accent)_25%,transparent),transparent)]"
                />
                <div
                    aria-hidden="true"
                    className="bg-grid pointer-events-none absolute inset-0 text-white [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
                />

                <Link href="/" className="relative flex items-center gap-3">
                    {logo ? (
                        <span className="rounded-xl bg-white px-3 py-2">{logo}</span>
                    ) : (
                        <>
                            <span className="flex size-10 items-center justify-center rounded-xl bg-white text-base font-bold text-zinc-950 shadow-lg">
                                {name.charAt(0).toUpperCase()}
                            </span>
                            <span className="text-lg font-semibold tracking-tight">{name}</span>
                        </>
                    )}
                </Link>

                <div className="relative my-auto max-w-lg py-6">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/80 backdrop-blur">
                        <CheckBadgeIcon className="size-3.5 text-accent-content" />
                        Enterprise-grade access control
                    </span>
                    <h1 className="mt-5 text-3xl leading-[1.15] font-bold tracking-tight text-balance xl:text-4xl [@media(min-height:960px)]:xl:text-[2.75rem]">
                        {headline}
                    </h1>
                    <p className="mt-4 text-[15px] leading-relaxed text-zinc-300">{blurb}</p>

                    {highlights.length > 0 && (
                        <ul className="mt-8 grid gap-2.5 [@media(max-height:640px)]:hidden">
                            {highlights.map(({ icon: Icon, title: itemTitle, description: itemDescription }) => (
                                <li
                                    key={itemTitle}
                                    className="flex items-center gap-3.5 rounded-xl border border-white/8 bg-white/4 px-3.5 py-3 backdrop-blur-sm"
                                >
                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground shadow-lg shadow-accent/30">
                                        <Icon className="size-[18px]" />
                                    </span>
                                    <span>
                                        <span className="block text-sm font-semibold text-white">{itemTitle}</span>
                                        <span className="mt-0.5 block text-[13px] leading-snug text-zinc-400 [@media(max-height:800px)]:hidden">
                                            {itemDescription}
                                        </span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <div className="relative flex items-center justify-between text-xs text-zinc-500">
                    <span>&copy; {name}</span>
                    <span>Secured with encrypted sessions</span>
                </div>
            </aside>

            <main className="relative flex flex-col px-6 sm:px-12 lg:overflow-y-auto lg:px-16">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(60%_100%_at_50%_0%,color-mix(in_oklab,var(--color-accent)_8%,transparent),transparent)] lg:hidden"
                />

                <div className="animate-fade-up relative mx-auto my-auto w-full max-w-[26rem] py-10 lg:py-8">
                    <Link href="/" className="mb-8 flex items-center gap-3 lg:hidden">
                        {logo ?? (
                            <>
                                <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-base font-bold text-accent-foreground shadow-lg shadow-accent/30">
                                    {name.charAt(0).toUpperCase()}
                                </span>
                                <span className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-white">
                                    {name}
                                </span>
                            </>
                        )}
                    </Link>

                    <Heading size="xl" level={1} className="text-[1.75rem]! font-bold! tracking-tight">
                        {title}
                    </Heading>
                    <Text className="mt-2">{description}</Text>

                    <div className="mt-7">{children}</div>

                    {footer && (
                        <div className="mt-7 text-center text-sm text-zinc-500 dark:text-zinc-400">{footer}</div>
                    )}
                </div>
            </main>
        </div>
    );
}
