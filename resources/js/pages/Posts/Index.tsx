import { Badge, Button } from '@fluxui-dev/react';
import {
    ClockIcon,
    DocumentCheckIcon,
    DocumentTextIcon,
    EyeIcon,
    PencilSquareIcon,
    PlusIcon,
    TrashIcon,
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
import type { Paginated, Post } from '@/types/inertia';

function formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function Index({ posts }: { posts: Paginated<Post> }) {
    const { user, roles, permissions } = usePage().props.auth;
    const can = (permission: string) => roles.includes('admin') || permissions.includes(permission);

    const canEdit = (post: Post) => can('posts.edit_any') || (can('posts.edit_own') && post.user_id === user?.id);

    const canDelete = (post: Post) => can('posts.delete_any') || (can('posts.delete_own') && post.user_id === user?.id);

    const [deleteTarget, setDeleteTarget] = useState<Post | null>(null);
    const [deleting, setDeleting] = useState(false);

    function confirmDelete() {
        if (!deleteTarget) return;
        setDeleting(true);
        router.delete(`/posts/${deleteTarget.id}`, {
            onFinish: () => {
                setDeleting(false);
                setDeleteTarget(null);
            },
        });
    }

    const newPostButton = can('posts.create') && (
        <Button variant="primary" icon={PlusIcon} href="/posts/create">
            New Post
        </Button>
    );

    return (
        <AppLayout>
            <Head title="Blog Posts" />

            <PageHeader
                title="Blog Posts"
                description="Create, review, publish, and manage articles across your team."
                icon={DocumentTextIcon}
                breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Blog Posts' }]}
                actions={newPostButton}
            />

            <DataTable
                paginator={posts}
                isEmpty={posts.data.length === 0}
                header={
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-[15px] font-semibold text-zinc-900 dark:text-white">All articles</h2>
                            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                                {posts.total === 0
                                    ? 'Nothing published yet'
                                    : `Showing ${posts.from ?? 0}–${posts.to ?? 0} of ${posts.total}`}
                            </p>
                        </div>
                        <Badge size="sm" color="zinc">
                            {posts.total} {posts.total === 1 ? 'post' : 'posts'}
                        </Badge>
                    </div>
                }
                empty={
                    <EmptyState
                        icon={DocumentTextIcon}
                        title="No blog posts yet"
                        description="Get started by writing your first article. Drafts stay private until you publish them."
                        action={newPostButton}
                    />
                }
            >
                <DataTableHead>
                    <DataTableTh>Article</DataTableTh>
                    <DataTableTh>Author</DataTableTh>
                    <DataTableTh>Status</DataTableTh>
                    <DataTableTh>Updated</DataTableTh>
                    <DataTableTh align="right">
                        <span className="sr-only">Actions</span>
                    </DataTableTh>
                </DataTableHead>
                <DataTableBody>
                    {posts.data.map((post) => (
                        <DataTableRow key={post.id}>
                            <DataTableTd className="max-w-md min-w-64">
                                <div className="flex items-start gap-3">
                                    <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-content">
                                        <DocumentTextIcon className="size-4" />
                                    </div>
                                    <div className="min-w-0">
                                        <Link
                                            href={`/posts/${post.id}`}
                                            className="line-clamp-1 font-semibold text-zinc-900 transition hover:text-accent-content dark:text-white"
                                        >
                                            {post.title}
                                        </Link>
                                        {post.excerpt ? (
                                            <p className="mt-0.5 line-clamp-1 text-xs text-zinc-500 dark:text-zinc-400">
                                                {post.excerpt}
                                            </p>
                                        ) : (
                                            <p className="mt-0.5 truncate font-mono text-[11px] text-zinc-400">
                                                /{post.slug}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </DataTableTd>
                            <DataTableTd>
                                <div className="flex items-center gap-2.5">
                                    <AvatarInitials name={post.user?.name ?? 'U'} src={post.user?.avatar} size="sm" />
                                    <span className="font-medium whitespace-nowrap text-zinc-800 dark:text-zinc-200">
                                        {post.user?.name ?? 'Unknown'}
                                    </span>
                                </div>
                            </DataTableTd>
                            <DataTableTd>
                                <StatusBadge status={post.status} />
                            </DataTableTd>
                            <DataTableTd className="text-xs whitespace-nowrap text-zinc-500 tabular-nums">
                                {formatDate(post.updated_at)}
                            </DataTableTd>
                            <DataTableTd align="right" className="whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-0.5">
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        icon={EyeIcon}
                                        tooltip="View"
                                        href={`/posts/${post.id}`}
                                    />
                                    {canEdit(post) && (
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            icon={PencilSquareIcon}
                                            tooltip="Edit"
                                            href={`/posts/${post.id}/edit`}
                                        />
                                    )}
                                    {canDelete(post) && (
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            icon={TrashIcon}
                                            tooltip="Delete"
                                            onClick={() => setDeleteTarget(post)}
                                            className="text-zinc-400! hover:bg-rose-50! hover:text-rose-600! dark:hover:bg-rose-500/10!"
                                        />
                                    )}
                                </div>
                            </DataTableTd>
                        </DataTableRow>
                    ))}
                </DataTableBody>
            </DataTable>

            <ConfirmDialog
                open={deleteTarget !== null}
                title="Delete Blog Post?"
                description={`Are you sure you want to permanently delete "${deleteTarget?.title ?? ''}"? This action cannot be undone.`}
                loading={deleting}
                onConfirm={confirmDelete}
                onCancel={() => setDeleteTarget(null)}
            />
        </AppLayout>
    );
}

function StatusBadge({ status }: { status: Post['status'] }) {
    const published = status === 'published';
    return (
        <Badge size="sm" icon={published ? DocumentCheckIcon : ClockIcon} color={published ? 'emerald' : 'amber'}>
            {published ? 'Published' : 'Draft'}
        </Badge>
    );
}
