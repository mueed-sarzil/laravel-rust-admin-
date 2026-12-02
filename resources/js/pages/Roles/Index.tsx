import { Badge, Button } from '@fluxui-dev/react';
import {
    LockClosedIcon,
    PencilSquareIcon,
    PlusIcon,
    ShieldCheckIcon,
    TrashIcon,
    UsersIcon,
} from '@fluxui-dev/react/icons';
import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import {
    DataTable,
    DataTableBody,
    DataTableHead,
    DataTableRow,
    DataTableTd,
    DataTableTh,
} from '@/components/DataTable';
import { EmptyState, PageHeader } from '@/components/Page';
import AppLayout from '@/layouts/AppLayout';
import type { Paginated, Role } from '@/types/inertia';

const VISIBLE_PERMISSIONS = 4;

export default function Index({ roles }: { roles: Paginated<Role> }) {
    const [deleteTarget, setDeleteTarget] = useState<Role | null>(null);
    const [deleting, setDeleting] = useState(false);

    function handleDelete(role: Role) {
        setDeleteTarget(role);
    }

    function confirmDelete() {
        if (!deleteTarget) return;
        setDeleting(true);
        router.delete(`/roles/${deleteTarget.id}`, {
            onFinish: () => {
                setDeleting(false);
                setDeleteTarget(null);
            },
        });
    }

    const newRoleButton = (
        <Button variant="primary" icon={PlusIcon} href="/roles/create">
            New role
        </Button>
    );

    return (
        <AppLayout>
            <Head title="Roles" />

            <PageHeader
                title="Roles"
                description="Group granular permissions into reusable roles you can assign to people."
                icon={ShieldCheckIcon}
                breadcrumbs={[{ label: 'Access Control' }, { label: 'Roles' }]}
                actions={newRoleButton}
            />

            <DataTable
                paginator={roles}
                isEmpty={roles.data.length === 0}
                empty={
                    <EmptyState
                        icon={ShieldCheckIcon}
                        title="No roles defined"
                        description="Create a role to bundle permissions for a group of users."
                        action={newRoleButton}
                    />
                }
                header={
                    <div>
                        <h2 className="text-[15px] font-semibold text-zinc-900 dark:text-white">All roles</h2>
                        <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                            {roles.total} {roles.total === 1 ? 'role' : 'roles'} configured
                        </p>
                    </div>
                }
            >
                <DataTableHead>
                    <DataTableTh>Role</DataTableTh>
                    <DataTableTh>Members</DataTableTh>
                    <DataTableTh>Permissions</DataTableTh>
                    <DataTableTh align="right">
                        <span className="sr-only">Actions</span>
                    </DataTableTh>
                </DataTableHead>
                <DataTableBody>
                    {roles.data.map((role) => {
                        const isAdmin = role.slug === 'admin';
                        const perms = role.permissions ?? [];
                        const hidden = perms.length - VISIBLE_PERMISSIONS;
                        const usersCount = role.users_count ?? 0;

                        return (
                            <DataTableRow key={role.id}>
                                <DataTableTd className="min-w-56">
                                    <div className="flex items-start gap-3">
                                        <span
                                            className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                                                isAdmin
                                                    ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/12 dark:text-rose-400'
                                                    : 'bg-accent-soft text-accent-content'
                                            }`}
                                        >
                                            {isAdmin ? (
                                                <LockClosedIcon className="size-4.5" />
                                            ) : (
                                                <ShieldCheckIcon className="size-4.5" />
                                            )}
                                        </span>
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <Link
                                                    href={`/roles/${role.id}/edit`}
                                                    className="font-semibold text-zinc-900 transition hover:text-accent-content dark:text-white"
                                                >
                                                    {role.name}
                                                </Link>
                                                {isAdmin && (
                                                    <Badge size="sm" color="rose">
                                                        System
                                                    </Badge>
                                                )}
                                            </div>
                                            <code className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                                                {role.slug}
                                            </code>
                                            {role.description && (
                                                <p className="mt-1 line-clamp-1 max-w-xs text-xs text-zinc-500 dark:text-zinc-400">
                                                    {role.description}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </DataTableTd>
                                <DataTableTd className="whitespace-nowrap">
                                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 tabular-nums dark:text-zinc-300">
                                        <UsersIcon className="size-4 text-zinc-400" />
                                        {usersCount} {usersCount === 1 ? 'user' : 'users'}
                                    </span>
                                </DataTableTd>
                                <DataTableTd>
                                    <div className="flex max-w-md flex-wrap gap-1.5">
                                        {perms.length > 0 ? (
                                            <>
                                                {perms.slice(0, VISIBLE_PERMISSIONS).map((perm) => (
                                                    <code
                                                        key={perm.id}
                                                        className="rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[11px] text-zinc-600 dark:border-white/8 dark:bg-white/4 dark:text-zinc-300"
                                                    >
                                                        {perm.slug}
                                                    </code>
                                                ))}
                                                {hidden > 0 && (
                                                    <span
                                                        title={perms
                                                            .slice(VISIBLE_PERMISSIONS)
                                                            .map((p) => p.slug)
                                                            .join(', ')}
                                                        className="rounded-md bg-accent-soft px-1.5 py-0.5 text-[11px] font-semibold text-accent-content"
                                                    >
                                                        +{hidden} more
                                                    </span>
                                                )}
                                            </>
                                        ) : (
                                            <span className="text-xs text-zinc-400 italic">No permissions</span>
                                        )}
                                    </div>
                                </DataTableTd>
                                <DataTableTd align="right" className="whitespace-nowrap">
                                    <div className="inline-flex items-center justify-end gap-1">
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            icon={PencilSquareIcon}
                                            href={`/roles/${role.id}/edit`}
                                        >
                                            Edit
                                        </Button>
                                        {!isAdmin && (
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                icon={TrashIcon}
                                                onClick={() => handleDelete(role)}
                                                aria-label={`Delete ${role.name}`}
                                                className="text-rose-600! hover:bg-rose-50! dark:text-rose-400! dark:hover:bg-rose-500/10!"
                                            />
                                        )}
                                    </div>
                                </DataTableTd>
                            </DataTableRow>
                        );
                    })}
                </DataTableBody>
            </DataTable>

            <ConfirmDialog
                open={deleteTarget !== null}
                title="Delete Role?"
                description={`Are you sure you want to delete the "${deleteTarget?.name ?? ''}" role? Users assigned to it will lose its permissions.`}
                loading={deleting}
                onConfirm={confirmDelete}
                onCancel={() => setDeleteTarget(null)}
            />
        </AppLayout>
    );
}
