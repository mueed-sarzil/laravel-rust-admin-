import { Badge, Button, toast } from '@fluxui-dev/react';
import {
    ArrowLeftIcon,
    CalendarDaysIcon,
    ClockIcon,
    DocumentCheckIcon,
    DocumentTextIcon,
    InformationCircleIcon,
    LinkIcon,
    PencilSquareIcon,
    TrashIcon,
} from '@fluxui-dev/react/icons';
import { Head, router } from '@inertiajs/react';
import { type ReactNode, useState } from 'react';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { AvatarInitials } from '@/components/DataTable';
import { PageHeader, Panel } from '@/components/Page';
import { countWords, estimateReadingMinutes, sanitizePostHtml } from '@/components/RichTextEditor';
import AppLayout from '@/layouts/AppLayout';
import type { Post } from '@/types/inertia';

function formatDate(iso: string | null): string {
    if (!iso) return 'Not published yet';
    return new Date(iso).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
}

export default function Show({
    post,
    can_update,
    can_delete,
}: {
    post: Post;
    can_update: boolean;
    can_delete: boolean;
}) {
    const words = countWords(post.body);
    const readMins = estimateReadingMinutes(post.body);
    const renderedHtml = sanitizePostHtml(post.body);

    const [confirmOpen, setConfirmOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);

    function handleDelete() {
        setConfirmOpen(true);
    }

    function confirmDelete() {
        setDeleting(true);
        router.delete(`/posts/${post.id}`, {
            onFinish: () => {
                setDeleting(false);
                setConfirmOpen(false);
            },
        });
    }

    function copySlug() {
        void navigator.clipboard?.writeText(window.location.href);
        toast({
            heading: 'Link Copied',
            text: 'Article URL copied to clipboard.',
            variant: 'info',
            position: 'top end',
        });
    }

    const published = post.status === 'published';
    const statusBadge = (
        <Badge size="sm" icon={published ? DocumentCheckIcon : ClockIcon} color={published ? 'emerald' : 'amber'}>
            {published ? 'Published' : 'Draft'}
        </Badge>
    );

    const details: [string, ReactNode][] = [
        ['Status', statusBadge],
        ['Author', post.user?.name ?? 'Unknown'],
        ['Published', formatDate(post.published_at)],
        ['Last updated', formatDate(post.updated_at)],
        ['Length', `${words} words · ${readMins} min`],
    ];

    return (
        <AppLayout>
            <Head title={post.title} />

            <PageHeader
                title="Article"
                description="Read and manage this blog post."
                icon={DocumentTextIcon}
                breadcrumbs={[
                    { label: 'Dashboard', href: '/dashboard' },
                    { label: 'Blog Posts', href: '/posts' },
                    { label: post.title },
                ]}
                actions={
                    <>
                        <Button variant="ghost" icon={ArrowLeftIcon} href="/posts">
                            Back to Posts
                        </Button>
                        {can_update && (
                            <Button variant="primary" icon={PencilSquareIcon} href={`/posts/${post.id}/edit`}>
                                Edit Post
                            </Button>
                        )}
                    </>
                }
            />

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
                <article className="surface animate-fade-up overflow-hidden">
                    <header className="relative overflow-hidden border-b border-zinc-100 px-6 pt-10 pb-8 sm:px-10 dark:border-white/6">
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_100%_at_0%_0%,color-mix(in_oklab,var(--color-accent)_10%,transparent),transparent)]"
                        />
                        <div
                            aria-hidden="true"
                            className="bg-grid pointer-events-none absolute inset-0 text-zinc-900 [mask-image:linear-gradient(to_bottom,black,transparent)] dark:text-white"
                        />

                        <div className="relative">
                            <div className="flex flex-wrap items-center gap-2">
                                {statusBadge}
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                                    <ClockIcon className="size-3.5" />
                                    {readMins} min read
                                </span>
                            </div>

                            <h1 className="mt-5 text-3xl leading-tight font-bold tracking-tight text-balance text-zinc-950 sm:text-[2.5rem] dark:text-white">
                                {post.title}
                            </h1>

                            {post.excerpt && (
                                <p className="mt-4 max-w-2xl text-lg leading-relaxed text-zinc-600 dark:text-zinc-300">
                                    {post.excerpt}
                                </p>
                            )}

                            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                                <div className="flex items-center gap-3">
                                    <AvatarInitials name={post.user?.name ?? 'U'} src={post.user?.avatar} size="lg" />
                                    <div>
                                        <div className="text-sm font-semibold text-zinc-900 dark:text-white">
                                            {post.user?.name ?? 'Unknown Author'}
                                        </div>
                                        <div className="text-xs text-zinc-500 dark:text-zinc-400">
                                            {post.user?.email ?? 'Author'}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                                    <CalendarDaysIcon className="size-4" />
                                    {post.published_at
                                        ? `Published ${formatDate(post.published_at)}`
                                        : `Created ${formatDate(post.created_at)}`}
                                </div>
                            </div>
                        </div>
                    </header>

                    <div className="px-6 py-10 sm:px-10">
                        <div
                            className="article-prose mx-auto max-w-[68ch] text-[1.0625rem] text-zinc-800 dark:text-zinc-200"
                            dangerouslySetInnerHTML={{ __html: renderedHtml }}
                        />
                    </div>
                </article>

                <div className="flex flex-col gap-6 lg:sticky lg:top-20">
                    <Panel
                        title="Article details"
                        description="Metadata and publication info."
                        icon={InformationCircleIcon}
                    >
                        <dl className="flex flex-col gap-3.5 text-sm">
                            {details.map(([label, value]) => (
                                <div key={label} className="flex items-center justify-between gap-3">
                                    <dt className="text-zinc-500 dark:text-zinc-400">{label}</dt>
                                    <dd className="text-end font-medium text-zinc-900 dark:text-white">{value}</dd>
                                </div>
                            ))}
                        </dl>

                        <div className="mt-5 rounded-lg bg-zinc-50 px-3 py-2 font-mono text-xs break-all text-zinc-600 dark:bg-white/4 dark:text-zinc-300">
                            /{post.slug}
                        </div>
                    </Panel>

                    <Panel title="Actions" padded>
                        <div className="flex flex-col gap-2">
                            {can_update && (
                                <Button
                                    variant="primary"
                                    icon={PencilSquareIcon}
                                    href={`/posts/${post.id}/edit`}
                                    className="w-full"
                                >
                                    Edit Article
                                </Button>
                            )}
                            <Button variant="filled" icon={LinkIcon} onClick={copySlug} className="w-full">
                                Copy Article URL
                            </Button>
                            {can_delete && (
                                <Button variant="danger" icon={TrashIcon} onClick={handleDelete} className="w-full">
                                    Delete Article
                                </Button>
                            )}
                        </div>
                    </Panel>
                </div>
            </div>

            <ConfirmDialog
                open={confirmOpen}
                title="Delete Blog Post?"
                description={`Are you sure you want to permanently delete "${post.title}"? This action cannot be undone.`}
                loading={deleting}
                onConfirm={confirmDelete}
                onCancel={() => setConfirmOpen(false)}
            />
        </AppLayout>
    );
}
