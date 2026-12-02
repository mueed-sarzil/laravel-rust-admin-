import { Button } from '@fluxui-dev/react';
import { ArrowUpTrayIcon, CheckIcon, KeyIcon, ShieldCheckIcon, TrashIcon } from '@fluxui-dev/react/icons';
import { type ChangeEvent, type ReactNode, useRef } from 'react';

import { AvatarInitials } from '@/components/DataTable';
import type { Permission, Role } from '@/types/inertia';

export function permissionGroup(slug: string): string {
    return slug.includes('.') ? slug.split('.')[0] : 'general';
}

export function groupPermissions<T extends Pick<Permission, 'slug'>>(permissions: T[]): [string, T[]][] {
    const groups = new Map<string, T[]>();
    for (const permission of permissions) {
        const key = permissionGroup(permission.slug);
        groups.set(key, [...(groups.get(key) ?? []), permission]);
    }
    return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
}

export function titleCase(value: string): string {
    return value.replace(/[_-]+/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function toggle(ids: number[], id: number, checked: boolean): number[] {
    return checked ? [...new Set([...ids, id])] : ids.filter((existing) => existing !== id);
}

function SelectableCard({
    checked,
    onChange,
    title,
    subtitle,
    description,
    icon,
}: {
    checked: boolean;
    onChange: (checked: boolean) => void;
    title: ReactNode;
    subtitle?: ReactNode;
    description?: ReactNode;
    icon?: ReactNode;
}) {
    return (
        <button
            type="button"
            role="checkbox"
            aria-checked={checked}
            onClick={() => onChange(!checked)}
            className={`group flex w-full items-start gap-3 rounded-xl border p-3.5 text-start transition focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:outline-none ${
                checked
                    ? 'border-accent/60 bg-accent-soft shadow-sm ring-1 ring-accent/25'
                    : 'border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50 dark:border-white/8 dark:bg-white/2 dark:hover:border-white/15 dark:hover:bg-white/4'
            }`}
        >
            {icon}
            <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-sm font-semibold text-zinc-900 dark:text-white">{title}</span>
                    {subtitle && (
                        <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] text-zinc-500 dark:bg-white/6 dark:text-zinc-400">
                            {subtitle}
                        </code>
                    )}
                </span>
                {description && (
                    <span className="mt-1 block text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                        {description}
                    </span>
                )}
            </span>
            <span
                aria-hidden="true"
                className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border transition ${
                    checked
                        ? 'border-accent bg-accent text-accent-foreground'
                        : 'border-zinc-300 bg-white text-transparent dark:border-white/20 dark:bg-transparent'
                }`}
            >
                <CheckIcon className="size-3.5" />
            </span>
        </button>
    );
}

export function RolePicker({
    roles,
    selected,
    onChange,
    error,
}: {
    roles: Role[];
    selected: number[];
    onChange: (ids: number[]) => void;
    error?: string;
}) {
    return (
        <div>
            <div className="grid gap-3 sm:grid-cols-2">
                {roles.map((role) => {
                    const checked = selected.includes(role.id);
                    const isAdmin = role.slug === 'admin';
                    return (
                        <SelectableCard
                            key={role.id}
                            checked={checked}
                            onChange={(value) => onChange(toggle(selected, role.id, value))}
                            title={role.name}
                            subtitle={role.slug}
                            description={role.description}
                            icon={
                                <span
                                    className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                                        isAdmin
                                            ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/12 dark:text-rose-400'
                                            : checked
                                              ? 'bg-accent text-accent-foreground'
                                              : 'bg-zinc-100 text-zinc-500 dark:bg-white/6 dark:text-zinc-400'
                                    }`}
                                >
                                    <ShieldCheckIcon className="size-4.5" />
                                </span>
                            }
                        />
                    );
                })}
            </div>
            {error && <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">{error}</p>}
        </div>
    );
}

export function PermissionPicker({
    permissions,
    selected,
    onChange,
    error,
}: {
    permissions: Permission[];
    selected: number[];
    onChange: (ids: number[]) => void;
    error?: string;
}) {
    const allIds = permissions.map((p) => p.id);
    const allSelected = allIds.length > 0 && allIds.every((id) => selected.includes(id));

    return (
        <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <span className="text-sm text-zinc-500 dark:text-zinc-400">
                        <span className="font-semibold text-zinc-900 tabular-nums dark:text-white">
                            {selected.length}
                        </span>{' '}
                        of {permissions.length} permissions granted
                    </span>
                    <div className="hidden h-1.5 w-32 overflow-hidden rounded-full bg-zinc-100 sm:block dark:bg-white/8">
                        <div
                            className="h-full rounded-full bg-accent transition-all"
                            style={{
                                width: `${permissions.length ? (selected.length / permissions.length) * 100 : 0}%`,
                            }}
                        />
                    </div>
                </div>
                <Button type="button" size="sm" variant="ghost" onClick={() => onChange(allSelected ? [] : allIds)}>
                    {allSelected ? 'Clear all' : 'Select all'}
                </Button>
            </div>

            {groupPermissions(permissions).map(([group, items]) => {
                const ids = items.map((p) => p.id);
                const count = ids.filter((id) => selected.includes(id)).length;
                const groupSelected = count === ids.length;

                return (
                    <div
                        key={group}
                        className="rounded-xl border border-zinc-200/80 bg-zinc-50/50 p-4 dark:border-white/6 dark:bg-white/2"
                    >
                        <div className="mb-3 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                                <span className="flex size-7 items-center justify-center rounded-lg bg-accent-soft text-accent-content">
                                    <KeyIcon className="size-3.5" />
                                </span>
                                <span className="text-sm font-semibold text-zinc-900 dark:text-white">
                                    {titleCase(group)}
                                </span>
                                <span className="rounded-full bg-zinc-200/70 px-2 py-0.5 text-[11px] font-semibold text-zinc-600 tabular-nums dark:bg-white/8 dark:text-zinc-300">
                                    {count}/{ids.length}
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={() =>
                                    onChange(
                                        groupSelected
                                            ? selected.filter((id) => !ids.includes(id))
                                            : [...new Set([...selected, ...ids])],
                                    )
                                }
                                className="text-xs font-semibold text-accent-content hover:underline"
                            >
                                {groupSelected ? 'Deselect group' : 'Select group'}
                            </button>
                        </div>
                        <div className="grid gap-2.5 sm:grid-cols-2">
                            {items.map((perm) => (
                                <SelectableCard
                                    key={perm.id}
                                    checked={selected.includes(perm.id)}
                                    onChange={(value) => onChange(toggle(selected, perm.id, value))}
                                    title={perm.name}
                                    subtitle={perm.slug}
                                    description={perm.description}
                                />
                            ))}
                        </div>
                    </div>
                );
            })}

            {error && <p className="text-sm font-medium text-red-600 dark:text-red-400">{error}</p>}
        </div>
    );
}

export function AvatarField({
    name,
    preview,
    onSelect,
    onRemove,
    error,
}: {
    name: string;
    preview: string | null;
    onSelect: (file: File) => void;
    onRemove: () => void;
    error?: string;
}) {
    const inputRef = useRef<HTMLInputElement>(null);

    function handleChange(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];
        if (file) onSelect(file);
    }

    function handleRemove() {
        if (inputRef.current) inputRef.current.value = '';
        onRemove();
    }

    return (
        <div>
            <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
                <div className="relative isolate">
                    <AvatarInitials name={name || 'New User'} src={preview} size="xl" />
                    <span className="absolute -inset-1 -z-10 rounded-full bg-linear-to-br from-accent/40 to-transparent blur-sm" />
                </div>
                <div className="min-w-0">
                    <div className="text-sm font-semibold text-zinc-900 dark:text-white">Profile photo</div>
                    <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                        PNG, JPG, GIF or WebP · up to 2 MB. Square images look best.
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                        <input
                            ref={inputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            onChange={handleChange}
                            className="hidden"
                        />
                        <Button
                            type="button"
                            size="sm"
                            icon={ArrowUpTrayIcon}
                            onClick={() => inputRef.current?.click()}
                        >
                            {preview ? 'Replace photo' : 'Upload photo'}
                        </Button>
                        {preview && (
                            <Button type="button" size="sm" variant="ghost" icon={TrashIcon} onClick={handleRemove}>
                                Remove
                            </Button>
                        )}
                    </div>
                </div>
            </div>
            {error && <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">{error}</p>}
        </div>
    );
}
