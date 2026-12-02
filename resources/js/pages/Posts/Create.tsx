import { Button, Callout, Input, Select, Textarea } from '@fluxui-dev/react';
import {
    ArrowLeftIcon,
    CheckIcon,
    DocumentPlusIcon,
    GlobeAltIcon,
    PencilSquareIcon,
    RocketLaunchIcon,
} from '@fluxui-dev/react/icons';
import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { PageHeader, Panel } from '@/components/Page';
import { RichTextEditor } from '@/components/RichTextEditor';
import AppLayout from '@/layouts/AppLayout';
import type { PostStatus } from '@/types/inertia';

function slugify(value: string): string {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

export default function Create({ can_publish }: { can_publish: boolean }) {
    const form = useForm({
        title: '',
        slug: '',
        excerpt: '',
        body: '',
        status: 'draft' as PostStatus,
    });

    function handleTitleChange(value: string) {
        form.setData((prev) => ({
            ...prev,
            title: value,
            slug: prev.slug === '' || prev.slug === slugify(prev.title) ? slugify(value) : prev.slug,
        }));
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post('/posts');
    }

    return (
        <AppLayout>
            <Head title="New Blog Post" />

            <PageHeader
                title="Create Blog Post"
                description="Write, format, and configure your new article."
                icon={DocumentPlusIcon}
                breadcrumbs={[
                    { label: 'Dashboard', href: '/dashboard' },
                    { label: 'Blog Posts', href: '/posts' },
                    { label: 'New Post' },
                ]}
                actions={
                    <Button variant="ghost" icon={ArrowLeftIcon} href="/posts">
                        Back to Posts
                    </Button>
                }
            />

            <form onSubmit={submit} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
                <Panel title="Content" description="The headline and body readers will see." icon={PencilSquareIcon}>
                    <div className="flex flex-col gap-6">
                        <Input
                            name="title"
                            label="Article Title"
                            placeholder="Getting started with Laravel for Rust"
                            value={form.data.title}
                            onValueChange={handleTitleChange}
                            error={form.errors.title}
                            required
                        />

                        <RichTextEditor
                            label="Article Body"
                            value={form.data.body}
                            onChange={(html) => form.setData('body', html)}
                            error={form.errors.body}
                            placeholder="Write your blog post using headings, lists, quotes, and code blocks..."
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
                                <Button variant="ghost" href="/posts">
                                    Cancel
                                </Button>
                                <Button type="submit" variant="primary" icon={CheckIcon} loading={form.processing}>
                                    Save Post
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

                            {!can_publish && (
                                <Callout
                                    variant="warning"
                                    heading="Saved as draft"
                                    text={
                                        <>
                                            Your role does not include <code>posts.publish</code>, so posts are saved as
                                            drafts.
                                        </>
                                    }
                                />
                            )}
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
                                placeholder="getting-started-with-laravel-for-rust"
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
