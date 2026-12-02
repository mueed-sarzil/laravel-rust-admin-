import { Heading, Text } from '@fluxui-dev/react';
import { ChevronRightIcon } from '@fluxui-dev/react/icons';
import { Link } from '@inertiajs/react';
import type { ComponentType, ReactNode, SVGProps } from 'react';

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

export interface Crumb {
    label: string;
    href?: string;
}

export function PageHeader({
    title,
    description,
    icon: Icon,
    breadcrumbs,
    actions,
}: {
    title: ReactNode;
    description?: ReactNode;
    icon?: IconComponent;
    breadcrumbs?: Crumb[];
    actions?: ReactNode;
}) {
    return (
        <div className="animate-fade-up">
            {breadcrumbs?.some((crumb) => crumb.href && crumb.href !== '/dashboard') && (
                <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-1 text-xs">
                    {breadcrumbs.map((crumb, index) => (
                        <span key={`${crumb.label}-${index}`} className="flex items-center gap-1">
                            {index > 0 && <ChevronRightIcon className="size-3 text-zinc-400 dark:text-zinc-600" />}
                            {crumb.href ? (
                                <Link
                                    href={crumb.href}
                                    className="font-medium text-zinc-500 transition hover:text-accent-content dark:text-zinc-400"
                                >
                                    {crumb.label}
                                </Link>
                            ) : (
                                <span className="font-medium text-zinc-800 dark:text-zinc-200">{crumb.label}</span>
                            )}
                        </span>
                    ))}
                </nav>
            )}

            <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex min-w-0 items-start gap-4">
                    {Icon && (
                        <div className="hidden size-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-foreground shadow-lg shadow-accent/25 sm:flex">
                            <Icon className="size-6" />
                        </div>
                    )}
                    <div className="min-w-0">
                        <Heading size="xl" level={1} className="text-2xl! font-bold! tracking-tight">
                            {title}
                        </Heading>
                        {description && <Text className="mt-1 max-w-2xl">{description}</Text>}
                    </div>
                </div>

                {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
            </div>
        </div>
    );
}

const toneClasses = {
    accent: 'bg-accent-soft text-accent-content',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/12 dark:text-emerald-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/12 dark:text-amber-400',
    sky: 'bg-sky-50 text-sky-600 dark:bg-sky-500/12 dark:text-sky-400',
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-500/12 dark:text-rose-400',
    violet: 'bg-violet-50 text-violet-600 dark:bg-violet-500/12 dark:text-violet-400',
    zinc: 'bg-zinc-100 text-zinc-600 dark:bg-white/8 dark:text-zinc-300',
} as const;

export type Tone = keyof typeof toneClasses;

export function IconTile({
    icon: Icon,
    tone = 'accent',
    size = 'md',
}: {
    icon: IconComponent;
    tone?: Tone;
    size?: 'sm' | 'md';
}) {
    const box = size === 'sm' ? 'size-8 rounded-lg' : 'size-11 rounded-xl';
    const glyph = size === 'sm' ? 'size-4' : 'size-5';

    return (
        <div className={`flex shrink-0 items-center justify-center ${box} ${toneClasses[tone]}`}>
            <Icon className={glyph} />
        </div>
    );
}

export function StatCard({
    label,
    value,
    hint,
    icon,
    tone = 'accent',
    href,
    trailing,
}: {
    label: string;
    value: ReactNode;
    hint?: ReactNode;
    icon: IconComponent;
    tone?: Tone;
    href?: string | null;
    trailing?: ReactNode;
}) {
    const body = (
        <>
            <div className="flex items-start justify-between gap-3">
                <IconTile icon={icon} tone={tone} />
                {trailing}
            </div>
            <div className="mt-5 text-[13px] font-medium text-zinc-500 dark:text-zinc-400">{label}</div>
            <div className="mt-1 text-3xl font-bold tracking-tight text-zinc-900 tabular-nums dark:text-white">
                {value}
            </div>
            {hint && <div className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">{hint}</div>}
        </>
    );

    const classes = 'surface group relative block overflow-hidden p-5 transition duration-200';

    return href ? (
        <Link href={href} className={`${classes} hover:-translate-y-0.5 hover:shadow-elevated`}>
            {body}
            <ChevronRightIcon className="absolute end-4 bottom-5 size-4 text-zinc-300 transition group-hover:translate-x-0.5 group-hover:text-accent-content dark:text-zinc-600" />
        </Link>
    ) : (
        <div className={classes}>{body}</div>
    );
}

export function Panel({
    title,
    description,
    icon,
    actions,
    footer,
    padded = true,
    className = '',
    children,
}: {
    title?: ReactNode;
    description?: ReactNode;
    icon?: IconComponent;
    actions?: ReactNode;
    footer?: ReactNode;
    padded?: boolean;
    className?: string;
    children: ReactNode;
}) {
    return (
        <section className={`surface overflow-hidden ${className}`}>
            {(title || actions) && (
                <header className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-5 py-4 sm:px-6 dark:border-white/6">
                    <div className="flex min-w-0 items-center gap-3">
                        {icon && <IconTile icon={icon} size="sm" />}
                        <div className="min-w-0">
                            {title && (
                                <h2 className="text-[15px] font-semibold text-zinc-900 dark:text-white">{title}</h2>
                            )}
                            {description && (
                                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{description}</p>
                            )}
                        </div>
                    </div>
                    {actions && <div className="flex items-center gap-2">{actions}</div>}
                </header>
            )}

            <div className={padded ? 'p-5 sm:p-6' : ''}>{children}</div>

            {footer && (
                <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-zinc-100 bg-zinc-50/60 px-5 py-3.5 sm:px-6 dark:border-white/6 dark:bg-white/2">
                    {footer}
                </footer>
            )}
        </section>
    );
}

export function EmptyState({
    icon: Icon,
    title,
    description,
    action,
}: {
    icon: IconComponent;
    title: string;
    description?: string;
    action?: ReactNode;
}) {
    return (
        <div className="flex flex-col items-center px-6 py-14 text-center">
            <div className="relative">
                <div className="absolute inset-0 scale-150 rounded-full bg-accent/10 blur-xl" />
                <div className="relative flex size-14 items-center justify-center rounded-2xl border border-zinc-200 bg-white shadow-card dark:border-white/10 dark:bg-zinc-900">
                    <Icon className="size-6 text-accent-content" />
                </div>
            </div>
            <h3 className="mt-5 text-base font-semibold text-zinc-900 dark:text-white">{title}</h3>
            {description && <p className="mt-1 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">{description}</p>}
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}
