import { Button, Input, Select, Textarea } from '@fluxui-dev/react';
import {
    ArrowLeftIcon,
    CheckIcon,
    EyeIcon,
    GlobeAltIcon,
    PencilSquareIcon,
    RocketLaunchIcon,
} from '@fluxui-dev/react/icons';
import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { PageHeader, Panel } from '@/components/Page';
import { RichTextEditor } from '@/components/RichTextEditor';
import AppLayout from '@/layouts/AppLayout';
import type { Post, PostStatus } from '@/types/inertia';

export default function Edit({ post, can_publish }: { post: Post; can_publish: boolean }) {
    const form = useForm({
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt ?? '',
        body: post.body,
        status: post.status,
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.put(`/posts/${post.id}`);
    }

    return (
        <AppLayout>
            <Head title={`Edit ${post.title}`} />

            <PageHeader
                title="Edit Blog Post"
                description="Refine your article content, formatting, and publication status."
                icon={PencilSquareIcon}
                breadcrumbs={[
                    { label: 'Dashboard', href: '/dashboard' },
                    { label: 'Blog Posts', href: '/posts' },
                    { label: post.title, href: `/posts/${post.id}` },
                    { label: 'Edit' },
                ]}
                actions={
                    <>
                        <Button variant="ghost" icon={EyeIcon} href={`/posts/${post.id}`}>
                            View Article
                        </Button>
                        <Button variant="ghost" icon={ArrowLeftIcon} href="/posts">
                            All Posts
                        </Button>
                    </>
                }
            />

            <form onSubmit={submit} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
                <Panel title="Content" description="The headline and body readers will see." icon={PencilSquareIcon}>
                    <div className="flex flex-col gap-6">
                        <Input
                            name="title"
                            label="Article Title"
                            placeholder="Enter a compelling article title"
                            value={form.data.title}
                            onValueChange={(value) => form.setData('title', value)}
                            error={form.errors.title}
                            required
                        />

                        <RichTextEditor
                            label="Article Body"
                            value={form.data.body}
                            onChange={(html) => form.setData('body', html)}
                            error={form.errors.body}
                            placeholder="Write your blog post content..."
                        />
                    </div>
                </Panel>

                <div className="flex flex-col gap-6 lg:sticky lg:top-20">
                    <Panel
                        title="Publishing"
                        description="Choose who can see this article."
                        icon={RocketLaunchIcon}
                        footer={
                            <>
                                <Button variant="ghost" href={`/posts/${post.id}`}>
                                    Cancel
                                </Button>
                                <Button type="submit" variant="primary" icon={CheckIcon} loading={form.processing}>
                                    Save Changes
                                </Button>
                            </>
                        }
                    >
                        <div className="flex flex-col gap-4">
                            <Select
                                name="status"
                                label="Status"
                                value={form.data.status}
                                onValueChange={(value) => form.setData('status', value as PostStatus)}
                                error={form.errors.status}
                            >
                                <Select.Option value="draft">Draft</Select.Option>
                                {can_publish && <Select.Option value="published">Published</Select.Option>}
                            </Select>

                            <dl className="grid gap-2 rounded-xl bg-zinc-50 p-3 text-xs dark:bg-white/4">
                                <div className="flex justify-between gap-2">
                                    <dt className="text-zinc-500 dark:text-zinc-400">Created</dt>
                                    <dd className="font-medium text-zinc-800 dark:text-zinc-200">
                                        {new Date(post.created_at).toLocaleDateString()}
                                    </dd>
                                </div>
                                <div className="flex justify-between gap-2">
                                    <dt className="text-zinc-500 dark:text-zinc-400">Last updated</dt>
                                    <dd className="font-medium text-zinc-800 dark:text-zinc-200">
                                        {new Date(post.updated_at).toLocaleDateString()}
                                    </dd>
                                </div>
                            </dl>
                        </div>
                    </Panel>

                    <Panel
                        title="Link & summary"
                        description="How the article appears in listings."
                        icon={GlobeAltIcon}
                    >
                        <div className="flex flex-col gap-5">
                            <Input
                                name="slug"
                                label="URL Slug"
                                placeholder="my-article-slug"
                                value={form.data.slug}
                                onValueChange={(value) => form.setData('slug', value)}
                                error={form.errors.slug}
                                required
                            />

                            <Textarea
                                name="excerpt"
                                label="Excerpt"
                                rows={3}
                                placeholder="Short summary displayed in post listings..."
                                value={form.data.excerpt}
                                onValueChange={(value) => form.setData('excerpt', value)}
                                error={form.errors.excerpt}
                            />
                        </div>
                    </Panel>
                </div>
            </form>
        </AppLayout>
    );
}
