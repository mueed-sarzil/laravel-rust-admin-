import { Pagination } from '@fluxui-dev/react';
import type { ReactNode } from 'react';

import type { Paginated } from '@/types/inertia';

interface DataTableProps<T> {
    paginator?: Paginated<T>;
    header?: ReactNode;
    empty?: ReactNode;
    isEmpty?: boolean;
    children: ReactNode;
}

export function DataTable<T>({ paginator, header, empty, isEmpty, children }: DataTableProps<T>) {
    return (
        <div className="surface animate-fade-up overflow-hidden">
            {header && <div className="border-b border-zinc-100 px-5 py-4 sm:px-6 dark:border-white/6">{header}</div>}

            {isEmpty ? (
                <div>{empty}</div>
            ) : (
                <>
                    <div className="overflow-x-auto">
                        <table className="min-w-full text-left text-sm">{children}</table>
                    </div>

                    {paginator && paginator.total > 0 && (
                        <div className="border-t border-zinc-100 bg-zinc-50/60 px-5 py-3 sm:px-6 dark:border-white/6 dark:bg-white/2">
                            <Pagination paginator={paginator} />
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

export function DataTableHead({ children }: { children: ReactNode }) {
    return (
        <thead className="border-b border-zinc-100 bg-zinc-50/70 dark:border-white/6 dark:bg-white/2">
            <tr>{children}</tr>
        </thead>
    );
}

export function DataTableTh({
    align = 'left',
    className = '',
    children,
}: {
    align?: 'left' | 'center' | 'right';
    className?: string;
    children: ReactNode;
}) {
    const alignClass = align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';

    return (
        <th
            scope="col"
            className={`px-5 py-3 text-[11px] font-semibold tracking-wider whitespace-nowrap text-zinc-500 uppercase first:ps-6 last:pe-6 dark:text-zinc-400 ${alignClass} ${className}`}
        >
            {children}
        </th>
    );
}

export function DataTableBody({ children }: { children: ReactNode }) {
    return <tbody className="divide-y divide-zinc-100 dark:divide-white/5">{children}</tbody>;
}

export function DataTableRow({ children }: { children: ReactNode }) {
    return <tr className="transition-colors hover:bg-zinc-50/80 dark:hover:bg-white/3">{children}</tr>;
}

export function DataTableTd({
    align = 'left',
    className = '',
    children,
}: {
    align?: 'left' | 'center' | 'right';
    className?: string;
    children: ReactNode;
}) {
    const alignClass = align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';

    return (
        <td
            className={`px-5 py-3.5 align-middle text-sm text-zinc-600 first:ps-6 last:pe-6 dark:text-zinc-300 ${alignClass} ${className}`}
        >
            {children}
        </td>
    );
}

const AVATAR_TONES = [
    'from-indigo-500 to-violet-500',
    'from-sky-500 to-blue-600',
    'from-emerald-500 to-teal-600',
    'from-rose-500 to-pink-600',
    'from-amber-400 to-orange-500',
    'from-fuchsia-500 to-purple-600',
    'from-cyan-500 to-sky-600',
];

export function AvatarInitials({
    name,
    src,
    size = 'md',
}: {
    name: string;
    src?: string | null;
    size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
    const sizeClass = {
        sm: 'size-7 text-[10px]',
        md: 'size-9 text-xs',
        lg: 'size-12 text-sm',
        xl: 'size-20 text-2xl',
    }[size];

    if (src) {
        return (
            <img
                src={src}
                alt={name}
                className={`${sizeClass} shrink-0 rounded-full object-cover ring-2 ring-white dark:ring-zinc-900`}
            />
        );
    }

    const initials = name
        .split(' ')
        .map((part) => part.charAt(0))
        .slice(0, 2)
        .join('')
        .toUpperCase();
    const tone = AVATAR_TONES[[...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % AVATAR_TONES.length];

    return (
        <span
            className={`inline-flex ${sizeClass} shrink-0 items-center justify-center rounded-full bg-linear-to-br ${tone} font-semibold text-white ring-2 ring-white dark:ring-zinc-900`}
        >
            {initials || '?'}
        </span>
    );
}
