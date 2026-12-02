import { Badge, Button } from '@fluxui-dev/react';
import {
    DocumentTextIcon,
    PencilSquareIcon,
    ShieldCheckIcon,
    TrashIcon,
    UserPlusIcon,
    UsersIcon,
} from '@fluxui-dev/react/icons';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import {
    AvatarInitials,
    DataTable,
    DataTableBody,
    DataTableHead,
    DataTableRow,
    DataTableTd,
    DataTableTh,
} from '@/components/DataTable';
import { EmptyState, PageHeader } from '@/components/Page';
import AppLayout from '@/layouts/AppLayout';
import type { Paginated, User } from '@/types/inertia';

export default function Index({ users }: { users: Paginated<User> }) {
    const currentUser = usePage().props.auth.user;

    const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
    const [deleting, setDeleting] = useState(false);

    function handleDelete(user: User) {
        setDeleteTarget(user);
    }

    function confirmDelete() {
        if (!deleteTarget) return;
        setDeleting(true);
        router.delete(`/users/${deleteTarget.id}`, {
            onFinish: () => {
                setDeleting(false);
                setDeleteTarget(null);
            },
        });
    }

    const newUserButton = (
        <Button variant="primary" icon={UserPlusIcon} href="/users/create">
            New user
        </Button>
    );

    return (
        <AppLayout>
            <Head title="Users" />

            <PageHeader
                title="Users"
                description="Manage accounts and assign role-based access across your team."
                icon={UsersIcon}
                breadcrumbs={[{ label: 'Access Control' }, { label: 'Users' }]}
                actions={newUserButton}
            />

            <DataTable
                paginator={users}
                isEmpty={users.data.length === 0}
                empty={
                    <EmptyState
                        icon={UsersIcon}
                        title="No users yet"
                        description="Invite your first teammate and give them a role to get started."
                        action={newUserButton}
                    />
                }
                header={
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-[15px] font-semibold text-zinc-900 dark:text-white">All members</h2>
                            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                                {users.total} {users.total === 1 ? 'account' : 'accounts'} in this workspace
                            </p>
                        </div>
                        {users.from !== null && (
                            <span className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                                Showing {users.from}–{users.to} of {users.total}
                            </span>
                        )}
                    </div>
                }
            >
                <DataTableHead>
                    <DataTableTh>User</DataTableTh>
                    <DataTableTh>Roles</DataTableTh>
                    <DataTableTh>Posts</DataTableTh>
                    <DataTableTh>Joined</DataTableTh>
                    <DataTableTh align="right">
                        <span className="sr-only">Actions</span>
                    </DataTableTh>
                </DataTableHead>
                <DataTableBody>
                    {users.data.map((user) => {
                        const isSelf = currentUser?.id === user.id;
                        return (
                            <DataTableRow key={user.id}>
                                <DataTableTd>
                                    <div className="flex items-center gap-3">
                                        <AvatarInitials name={user.name} src={user.avatar} />
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <Link
                                                    href={`/users/${user.id}/edit`}
                                                    className="truncate font-semibold text-zinc-900 transition hover:text-accent-content dark:text-white"
                                                >
                                                    {user.name}
                                                </Link>
                                                {isSelf && (
                                                    <Badge size="sm" color="zinc">
                                                        You
                                                    </Badge>
                                                )}
                                            </div>
                                            <div className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                                                {user.email}
                                            </div>
                                        </div>
                                    </div>
                                </DataTableTd>
                                <DataTableTd>
                                    <div className="flex flex-wrap gap-1.5">
                                        {user.roles && user.roles.length > 0 ? (
                                            user.roles.map((role) => (
                                                <Badge
                                                    key={role.id}
                                                    size="sm"
                                                    icon={ShieldCheckIcon}
                                                    color={role.slug === 'admin' ? 'rose' : 'zinc'}
                                                >
                                                    {role.name}
                                                </Badge>
                                            ))
                                        ) : (
                                            <span className="text-xs text-zinc-400 italic">No role</span>
                                        )}
                                    </div>
                                </DataTableTd>
                                <DataTableTd>
                                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 tabular-nums dark:text-zinc-300">
                                        <DocumentTextIcon className="size-4 text-zinc-400" />
                                        {user.posts_count ?? 0}
                                    </span>
                                </DataTableTd>
                                <DataTableTd className="text-xs whitespace-nowrap text-zinc-500">
                                    {new Date(user.created_at).toLocaleDateString(undefined, {
                                        dateStyle: 'medium',
                                    })}
                                </DataTableTd>
                                <DataTableTd align="right" className="whitespace-nowrap">
                                    <div className="inline-flex items-center justify-end gap-1">
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            icon={PencilSquareIcon}
                                            href={`/users/${user.id}/edit`}
                                            aria-label={`Edit ${user.name}`}
                                        >
                                            Edit
                                        </Button>
                                        {!isSelf && (
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                icon={TrashIcon}
                                                onClick={() => handleDelete(user)}
                                                aria-label={`Delete ${user.name}`}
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
                title="Delete User Account?"
                description={`Are you sure you want to permanently delete "${deleteTarget?.name ?? ''}" (${deleteTarget?.email ?? ''})? Their posts and data will be removed.`}
                loading={deleting}
                onConfirm={confirmDelete}
                onCancel={() => setDeleteTarget(null)}
            />
        </AppLayout>
    );
}
