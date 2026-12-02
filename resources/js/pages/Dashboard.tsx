import { Badge, Button } from '@fluxui-dev/react';
import {
    ArrowRightIcon,
    ChartBarIcon,
    ClockIcon,
    DocumentCheckIcon,
    DocumentTextIcon,
    EyeIcon,
    KeyIcon,
    PencilSquareIcon,
    PlusIcon,
    ShieldCheckIcon,
    SparklesIcon,
    UsersIcon,
} from '@fluxui-dev/react/icons';
import { Head, Link, usePage } from '@inertiajs/react';

import {
    AvatarInitials,
    DataTable,
    DataTableBody,
    DataTableHead,
    DataTableRow,
    DataTableTd,
    DataTableTh,
} from '@/components/DataTable';
import { EmptyState, Panel, StatCard } from '@/components/Page';
import AppLayout from '@/layouts/AppLayout';
import type { Post, Role, User } from '@/types/inertia';

interface DashboardStats {
    total_posts: number;
    published_posts: number;
    draft_posts: number;
    publish_rate: number;
    total_users: number;
    total_roles: number;
    total_permissions: number;
}

function greeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
}

export default function Dashboard({
    stats,
    recent_posts,
    authors,
    role_breakdown,
}: {
    stats: DashboardStats;
    recent_posts: Post[];
    authors: User[];
    role_breakdown: Role[];
}) {
    const { user, roles, permissions } = usePage().props.auth;
    const can = (permission: string) => roles.includes('admin') || permissions.includes(permission);
    const canEdit = (post: Post) => can('posts.edit_any') || (can('posts.edit_own') && post.user_id === user?.id);

    const maxAuthorPosts = Math.max(1, ...authors.map((a) => a.posts_count ?? 0));
    const maxRoleUsers = Math.max(1, ...role_breakdown.map((r) => r.users_count ?? 0));
    const draftRate = stats.total_posts > 0 ? 100 - stats.publish_rate : 0;
    const firstName = user!.name.split(' ')[0];

    return (
        <AppLayout>
            <Head title="Dashboard" />

            <section className="animate-fade-up relative overflow-hidden rounded-3xl bg-zinc-950 p-6 text-white shadow-elevated sm:p-8 dark:ring-1 dark:ring-white/8">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_120%_at_100%_0%,color-mix(in_oklab,var(--color-accent)_55%,transparent),transparent),radial-gradient(50%_80%_at_0%_100%,color-mix(in_oklab,var(--color-accent)_22%,transparent),transparent)]"
                />
                <div
                    aria-hidden="true"
                    className="bg-grid pointer-events-none absolute inset-0 text-white [mask-image:linear-gradient(to_left,black,transparent_70%)]"
                />

                <div className="relative flex flex-wrap items-end justify-between gap-6">
                    <div className="max-w-xl">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-medium text-white/90 backdrop-blur">
                            <SparklesIcon className="size-3.5" />
                            Workspace overview
                        </span>
                        <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
                            {greeting()}, {firstName}
                        </h1>
                        <p className="mt-2 text-sm leading-relaxed text-zinc-300 sm:text-base">
                            You have <span className="font-semibold text-white">{stats.draft_posts} drafts</span>{' '}
                            waiting and{' '}
                            <span className="font-semibold text-white">{stats.published_posts} articles</span> live.
                            Here's how your workspace is doing today.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {can('users.manage') && (
                            <Link
                                href="/users"
                                className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-4 text-sm font-medium text-white backdrop-blur transition hover:bg-white/20"
                            >
                                <UsersIcon className="size-4" />
                                Manage users
                            </Link>
                        )}
                        {can('posts.create') && (
                            <Link
                                href="/posts/create"
                                className="inline-flex h-10 items-center gap-2 rounded-lg bg-white px-4 text-sm font-semibold text-zinc-950 shadow-lg transition hover:bg-zinc-100"
                            >
                                <PlusIcon className="size-4" />
                                New post
                            </Link>
                        )}
                    </div>
                </div>
            </section>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                    label="Total posts"
                    value={stats.total_posts}
                    hint={`${stats.published_posts} published · ${stats.draft_posts} drafts`}
                    icon={DocumentTextIcon}
                    href={can('posts.view') ? '/posts' : null}
                    trailing={
                        <Badge size="sm" color="emerald">
                            {stats.publish_rate}% live
                        </Badge>
                    }
                />
                <StatCard
                    label="Published articles"
                    value={stats.published_posts}
                    hint={`${stats.draft_posts} awaiting publication`}
                    icon={DocumentCheckIcon}
                    tone="emerald"
                    href={can('posts.view') ? '/posts' : null}
                    trailing={
                        <Badge size="sm" color="amber">
                            {draftRate}% draft
                        </Badge>
                    }
                />
                <StatCard
                    label="Registered users"
                    value={stats.total_users}
                    hint={`${stats.total_roles} roles configured`}
                    icon={UsersIcon}
                    tone="sky"
                    href={can('users.manage') ? '/users' : null}
                />
                <StatCard
                    label="Permissions"
                    value={stats.total_permissions}
                    hint={`Across ${stats.total_roles} roles`}
                    icon={ShieldCheckIcon}
                    tone="rose"
                    href={can('permissions.manage') ? '/permissions' : null}
                />
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <Panel title="Publishing health" description="Published vs. draft articles" icon={ChartBarIcon}>
                    <div className="flex items-center gap-6">
                        <Donut value={stats.publish_rate} empty={stats.total_posts === 0} />
                        <div className="flex flex-1 flex-col gap-3">
                            <Legend color="bg-accent" label="Published" value={stats.published_posts} />
                            <Legend color="bg-amber-400" label="Drafts" value={stats.draft_posts} />
                            <Legend color="bg-zinc-300 dark:bg-zinc-600" label="Total" value={stats.total_posts} />
                        </div>
                    </div>
                </Panel>

                <Panel title="Top authors" description="Article volume by author" icon={UsersIcon}>
                    {authors.length === 0 ? (
                        <p className="py-6 text-center text-sm text-zinc-500">No authors yet.</p>
                    ) : (
                        <ul className="flex flex-col gap-4">
                            {authors.slice(0, 5).map((author, index) => {
                                const count = author.posts_count ?? 0;
                                const pct = Math.round((count / maxAuthorPosts) * 100);
                                return (
                                    <li key={author.id} className="flex items-center gap-3">
                                        <AvatarInitials name={author.name} src={author.avatar} size="sm" />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center justify-between gap-2 text-sm">
                                                <span className="truncate font-medium text-zinc-900 dark:text-white">
                                                    {author.name}
                                                </span>
                                                <span className="text-xs font-semibold text-zinc-500 tabular-nums">
                                                    {count}
                                                </span>
                                            </div>
                                            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-white/6">
                                                <div
                                                    className="h-full rounded-full bg-accent transition-all duration-700"
                                                    style={{
                                                        width: `${Math.max(pct, count > 0 ? 6 : 0)}%`,
                                                        opacity: 1 - index * 0.14,
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </Panel>

                <Panel title="Role distribution" description="Users and permissions per role" icon={KeyIcon}>
                    {role_breakdown.length === 0 ? (
                        <p className="py-6 text-center text-sm text-zinc-500">No roles yet.</p>
                    ) : (
                        <ul className="flex flex-col gap-4">
                            {role_breakdown.slice(0, 5).map((role) => {
                                const usersCount = role.users_count ?? 0;
                                const pct = Math.round((usersCount / maxRoleUsers) * 100);
                                const isAdminRole = role.slug === 'admin';
                                return (
                                    <li key={role.id}>
                                        <div className="flex items-center justify-between gap-2 text-sm">
                                            <div className="flex min-w-0 items-center gap-2">
                                                <Badge size="sm" color={isAdminRole ? 'rose' : 'sky'}>
                                                    {role.name}
                                                </Badge>
                                                <span className="truncate text-xs text-zinc-500">
                                                    {role.permissions_count ?? 0} permissions
                                                </span>
                                            </div>
                                            <span className="text-xs font-semibold text-zinc-500 tabular-nums">
                                                {usersCount} {usersCount === 1 ? 'user' : 'users'}
                                            </span>
                                        </div>
                                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-white/6">
                                            <div
                                                className={`h-full rounded-full transition-all duration-700 ${isAdminRole ? 'bg-rose-500' : 'bg-sky-500'}`}
                                                style={{ width: `${Math.max(pct, usersCount > 0 ? 6 : 0)}%` }}
                                            />
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </Panel>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2">
                    <DataTable
                        isEmpty={recent_posts.length === 0}
                        empty={
                            <EmptyState
                                icon={DocumentTextIcon}
                                title="No posts yet"
                                description="Your latest articles will appear here once you start writing."
                                action={
                                    can('posts.create') && (
                                        <Button variant="primary" icon={PlusIcon} href="/posts/create">
                                            Write your first post
                                        </Button>
                                    )
                                }
                            />
                        }
                        header={
                            <div className="flex items-center justify-between gap-4">
                                <div>
                                    <h2 className="text-[15px] font-semibold text-zinc-900 dark:text-white">
                                        Recent posts
                                    </h2>
                                    <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                                        Latest editorial activity across your workspace
                                    </p>
                                </div>
                                {can('posts.view') && (
                                    <Link
                                        href="/posts"
                                        className="inline-flex items-center gap-1 text-sm font-medium text-accent-content hover:underline"
                                    >
                                        View all
                                        <ArrowRightIcon className="size-3.5" />
                                    </Link>
                                )}
                            </div>
                        }
                    >
                        <DataTableHead>
                            <DataTableTh>Article</DataTableTh>
                            <DataTableTh>Author</DataTableTh>
                            <DataTableTh>Status</DataTableTh>
                            <DataTableTh align="right">
                                <span className="sr-only">Actions</span>
                            </DataTableTh>
                        </DataTableHead>
                        <DataTableBody>
                            {recent_posts.map((post) => (
                                <DataTableRow key={post.id}>
                                    <DataTableTd className="max-w-xs">
                                        <Link
                                            href={`/posts/${post.id}`}
                                            className="block truncate font-semibold text-zinc-900 transition hover:text-accent-content dark:text-white"
                                        >
                                            {post.title}
                                        </Link>
                                        <div className="mt-0.5 truncate text-xs text-zinc-400">/{post.slug}</div>
                                    </DataTableTd>
                                    <DataTableTd>
                                        <div className="flex items-center gap-2.5">
                                            <AvatarInitials
                                                name={post.user?.name ?? 'Unknown'}
                                                src={post.user?.avatar}
                                                size="sm"
                                            />
                                            <span className="whitespace-nowrap font-medium text-zinc-700 dark:text-zinc-200">
                                                {post.user?.name ?? 'Unknown'}
                                            </span>
                                        </div>
                                    </DataTableTd>
                                    <DataTableTd>
                                        <Badge
                                            size="sm"
                                            icon={post.status === 'published' ? DocumentCheckIcon : ClockIcon}
                                            color={post.status === 'published' ? 'emerald' : 'amber'}
                                            className="capitalize"
                                        >
                                            {post.status}
                                        </Badge>
                                    </DataTableTd>
                                    <DataTableTd align="right" className="whitespace-nowrap">
                                        <div className="inline-flex items-center justify-end gap-1">
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                icon={EyeIcon}
                                                href={`/posts/${post.id}`}
                                                aria-label="View post"
                                            />
                                            {canEdit(post) && (
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    icon={PencilSquareIcon}
                                                    href={`/posts/${post.id}/edit`}
                                                    aria-label="Edit post"
                                                />
                                            )}
                                        </div>
                                    </DataTableTd>
                                </DataTableRow>
                            ))}
                        </DataTableBody>
                    </DataTable>
                </div>

                <Panel title="Your access" description="Active on this session" icon={ShieldCheckIcon}>
                    <div className="flex flex-col gap-6">
                        <div>
                            <div className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
                                Roles
                            </div>
                            <div className="mt-2.5 flex flex-wrap gap-1.5">
                                {roles.length === 0 ? (
                                    <span className="text-sm text-zinc-500">No roles assigned</span>
                                ) : (
                                    roles.map((role) => (
                                        <Badge
                                            key={role}
                                            icon={ShieldCheckIcon}
                                            color={role === 'admin' ? 'rose' : 'sky'}
                                            className="capitalize"
                                        >
                                            {role}
                                        </Badge>
                                    ))
                                )}
                            </div>
                        </div>

                        <div>
                            <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
                                <span>Permissions</span>
                                <span className="rounded-full bg-zinc-100 px-2 py-0.5 tabular-nums dark:bg-white/8">
                                    {permissions.length}
                                </span>
                            </div>
                            <div className="mt-2.5 flex flex-wrap gap-1.5">
                                {permissions.length === 0 ? (
                                    <span className="text-sm text-zinc-500">No permissions assigned</span>
                                ) : (
                                    permissions.map((perm) => (
                                        <code
                                            key={perm}
                                            className="rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[11px] text-zinc-600 dark:border-white/8 dark:bg-white/4 dark:text-zinc-300"
                                        >
                                            {perm}
                                        </code>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </Panel>
            </div>
        </AppLayout>
    );
}

function Donut({ value, empty }: { value: number; empty: boolean }) {
    const radius = 42;
    const circumference = 2 * Math.PI * radius;
    const published = (Math.min(Math.max(value, 0), 100) / 100) * circumference;

    return (
        <div className="relative size-32 shrink-0">
            <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
                <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    strokeWidth="11"
                    className={empty ? 'stroke-zinc-200 dark:stroke-zinc-700' : 'stroke-amber-400'}
                />
                <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    strokeWidth="11"
                    strokeLinecap={value > 0 && value < 100 ? 'round' : 'butt'}
                    strokeDasharray={`${published} ${circumference}`}
                    className="stroke-accent transition-all duration-700"
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold tracking-tight text-zinc-900 tabular-nums dark:text-white">
                    {value}%
                </span>
                <span className="text-[11px] font-medium text-zinc-500">published</span>
            </div>
        </div>
    );
}

function Legend({ color, label, value }: { color: string; label: string; value: number }) {
    return (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-zinc-100 px-3 py-2 dark:border-white/6">
            <span className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-300">
                <span className={`size-2.5 rounded-full ${color}`} />
                {label}
            </span>
            <span className="text-sm font-semibold text-zinc-900 tabular-nums dark:text-white">{value}</span>
        </div>
    );
}
