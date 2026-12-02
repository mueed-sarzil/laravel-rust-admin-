import { Badge, Button, Dropdown, Header, Main, Sidebar, Spacer, toast, useAppearance } from '@fluxui-dev/react';
import {
    ArrowRightStartOnRectangleIcon,
    Bars2Icon,
    BellIcon,
    ChartBarIcon,
    CheckIcon,
    ChevronRightIcon,
    Cog6ToothIcon,
    CreditCardIcon,
    ComputerDesktopIcon,
    DocumentTextIcon,
    KeyIcon,
    MoonIcon,
    PlusIcon,
    ShieldCheckIcon,
    SunIcon,
    TrashIcon,
    UserCircleIcon,
    UsersIcon,
} from '@fluxui-dev/react/icons';
import { Link, router, usePage } from '@inertiajs/react';
import { type ComponentType, type ReactNode, type SVGProps, useEffect, useRef, useState } from 'react';

import { useDocumentAccent } from '@/components/AccentTheme';
import { AvatarInitials } from '@/components/DataTable';
import type { AppNotification, ToastPayload } from '@/types/inertia';

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

interface NavItem {
    label: string;
    href: string;
    icon: IconComponent;
    visible: boolean;
}

function isToastPayload(value: unknown): value is ToastPayload {
    return (
        typeof value === 'object' &&
        value !== null &&
        'text' in value &&
        typeof (value as ToastPayload).text === 'string'
    );
}

const SECTION_LABELS: [string, string][] = [
    ['/posts', 'Blog Posts'],
    ['/payments', 'Payments'],
    ['/users', 'Users'],
    ['/roles', 'Roles'],
    ['/permissions', 'Permissions'],
    ['/settings', 'Settings'],
    ['/profile', 'My Profile'],
];

function sectionLabel(path: string): string {
    return SECTION_LABELS.find(([prefix]) => path.startsWith(prefix))?.[1] ?? 'Dashboard';
}

const navItemClass =
    'h-9! font-medium data-current:border-transparent! data-current:bg-accent! data-current:text-accent-foreground! ' +
    'data-current:shadow-md data-current:shadow-accent/25 data-current:[&_svg]:text-accent-foreground! ' +
    'text-zinc-400! hover:text-white! hover:bg-white/6! data-current:hover:text-accent-foreground!';

function timeAgo(iso: string): string {
    const seconds = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (seconds < 60) return 'just now';
    const units: [number, string][] = [
        [60 * 60 * 24 * 365, 'y'],
        [60 * 60 * 24 * 30, 'mo'],
        [60 * 60 * 24 * 7, 'w'],
        [60 * 60 * 24, 'd'],
        [60 * 60, 'h'],
        [60, 'm'],
    ];
    const [size, unit] = units.find(([size]) => seconds >= size)!;
    return `${Math.floor(seconds / size)}${unit} ago`;
}

export default function AppLayout({ children }: { children: ReactNode }) {
    const page = usePage();
    const { name, auth, settings, notifications = [], unread_notifications_count = 0 } = page.props;
    const flashToast = page.flash?.toast;
    const user = auth.user!;
    const permissions = auth.permissions ?? [];
    const roles = auth.roles ?? [];
    const currentUrl = page.url.split('?')[0];
    const accent = useDocumentAccent(settings?.sidebar_color);

    const isAdmin = roles.includes('admin');
    const can = (permission: string) => isAdmin || permissions.includes(permission);
    const canManageSettings = isAdmin || can('roles.manage');

    const isActive = (prefix: string) =>
        currentUrl === prefix || (prefix !== '/dashboard' && currentUrl.startsWith(`${prefix}/`));

    useEffect(() => {
        if (typeof flashToast === 'string') {
            toast({ text: flashToast, variant: 'success', position: 'top end' });
        } else if (isToastPayload(flashToast)) {
            toast({
                heading: flashToast.heading,
                text: flashToast.text,
                variant: flashToast.variant ?? 'success',
                position: 'top end',
            });
        }
    }, [flashToast]);

    const navGroups: { heading: string; items: NavItem[] }[] = [
        {
            heading: 'Overview',
            items: [
                { label: 'Dashboard', href: '/dashboard', icon: ChartBarIcon, visible: true },
                { label: 'Blog Posts', href: '/posts', icon: DocumentTextIcon, visible: can('posts.view') },
                { label: 'Payments', href: '/payments', icon: CreditCardIcon, visible: true },
            ],
        },
        {
            heading: 'Access Control',
            items: [
                { label: 'Users', href: '/users', icon: UsersIcon, visible: can('users.manage') },
                { label: 'Roles', href: '/roles', icon: ShieldCheckIcon, visible: can('roles.manage') },
                { label: 'Permissions', href: '/permissions', icon: KeyIcon, visible: can('permissions.manage') },
            ],
        },
        {
            heading: 'Workspace',
            items: [
                { label: 'Settings', href: '/settings', icon: Cog6ToothIcon, visible: canManageSettings },
                { label: 'My Profile', href: '/profile', icon: UserCircleIcon, visible: true },
            ],
        },
    ];

    const primaryRole = isAdmin ? 'admin' : (roles[0] ?? 'member');

    return (
        <div data-accent={accent} className="relative min-h-dvh bg-zinc-50 dark:bg-zinc-950">
            <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-x-0 top-0 h-80 bg-[radial-gradient(60%_100%_at_70%_0%,color-mix(in_oklab,var(--color-accent)_9%,transparent),transparent)]"
            />

            <Sidebar
                sticky
                collapsible
                className="dark border-r border-white/5 bg-zinc-950 [color-scheme:dark] lg:w-68"
            >
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-[radial-gradient(80%_100%_at_0%_0%,color-mix(in_oklab,var(--color-accent)_28%,transparent),transparent)]"
                />

                <Sidebar.Header className="relative">
                    <Link
                        href="/dashboard"
                        className="flex min-w-0 items-center gap-3 rounded-lg py-1 in-data-flux-sidebar-collapsed-desktop:justify-center"
                    >
                        {settings?.logo_url ? (
                            <span className="flex h-9 items-center rounded-lg bg-white px-2 in-data-flux-sidebar-collapsed-desktop:size-9 in-data-flux-sidebar-collapsed-desktop:px-1">
                                <img src={settings.logo_url} alt={name} className="h-6 max-w-36 object-contain" />
                            </span>
                        ) : (
                            <>
                                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent text-sm font-bold text-accent-foreground shadow-lg ring-1 shadow-accent/30 ring-white/15">
                                    {name.charAt(0).toUpperCase()}
                                </span>
                                <span className="min-w-0 in-data-flux-sidebar-collapsed-desktop:hidden">
                                    <span className="block truncate text-sm font-semibold text-white">{name}</span>
                                    <span className="block truncate text-[11px] text-zinc-500">Admin workspace</span>
                                </span>
                            </>
                        )}
                    </Link>
                    <Sidebar.Collapse className="in-data-flux-sidebar-on-desktop:not-in-data-flux-sidebar-collapsed-desktop:-mr-2" />
                </Sidebar.Header>

                {navGroups.map((group, index) => {
                    const items = group.items.filter((item) => item.visible);
                    if (items.length === 0) return null;
                    return (
                        <Sidebar.Group
                            key={group.heading}
                            heading={group.heading}
                            className={`relative ${index === 0 ? 'mt-4' : 'mt-3'} [&_[data-flux-sidebar-group-heading]]:text-[11px] [&_[data-flux-sidebar-group-heading]]:tracking-wider [&_[data-flux-sidebar-group-heading]]:text-zinc-500 [&_[data-flux-sidebar-group-heading]]:uppercase`}
                        >
                            <Sidebar.Nav>
                                {items.map((item) => (
                                    <Sidebar.Item
                                        key={item.href}
                                        icon={item.icon}
                                        href={item.href}
                                        current={isActive(item.href)}
                                        className={navItemClass}
                                    >
                                        {item.label}
                                    </Sidebar.Item>
                                ))}
                            </Sidebar.Nav>
                        </Sidebar.Group>
                    );
                })}

                <Sidebar.Spacer />

                {can('posts.create') && (
                    <div className="mx-1 mb-3 overflow-hidden rounded-xl border border-white/8 bg-white/4 p-4 in-data-flux-sidebar-collapsed-desktop:hidden max-lg:hidden">
                        <div className="text-sm font-semibold text-white">Share something new</div>
                        <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                            Draft a post and publish it to your readers.
                        </p>
                        <Button
                            size="sm"
                            variant="primary"
                            icon={PlusIcon}
                            href="/posts/create"
                            className="mt-3 w-full"
                        >
                            New post
                        </Button>
                    </div>
                )}

                <Dropdown position="top" align="start" className="max-lg:hidden">
                    <Dropdown.Trigger>
                        <button
                            type="button"
                            className="flex w-full items-center gap-3 rounded-xl border border-white/6 bg-white/3 p-2 text-start transition hover:bg-white/8 in-data-flux-sidebar-collapsed-desktop:justify-center in-data-flux-sidebar-collapsed-desktop:border-0 in-data-flux-sidebar-collapsed-desktop:bg-transparent"
                        >
                            <AvatarInitials name={user.name} src={user.avatar} />
                            <span className="min-w-0 flex-1 in-data-flux-sidebar-collapsed-desktop:hidden">
                                <span className="block truncate text-sm font-medium text-white">{user.name}</span>
                                <span className="block truncate text-xs text-zinc-500 capitalize">{primaryRole}</span>
                            </span>
                            <ChevronRightIcon className="size-4 -rotate-90 text-zinc-500 in-data-flux-sidebar-collapsed-desktop:hidden" />
                        </button>
                    </Dropdown.Trigger>
                    <UserMenu name={user.name} email={user.email} canManageSettings={canManageSettings} />
                </Dropdown>
            </Sidebar>

            <Header
                sticky
                className="border-b border-zinc-200/70 bg-white/75 backdrop-blur-xl dark:border-white/6 dark:bg-zinc-950/70"
            >
                <Sidebar.Toggle className="lg:hidden" icon={Bars2Icon} inset="left" />

                <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-sm lg:flex">
                    <Link
                        href="/dashboard"
                        className="text-zinc-500 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
                    >
                        {name}
                    </Link>
                    <ChevronRightIcon className="size-3.5 text-zinc-300 dark:text-zinc-600" />
                    <span className="font-semibold text-zinc-900 dark:text-white">{sectionLabel(currentUrl)}</span>
                </nav>

                <Spacer />

                <div className="flex items-center gap-1.5">
                    <AppearanceToggle />
                    <NotificationBell notifications={notifications} unreadCount={unread_notifications_count} />

                    <div className="ms-2 border-s border-zinc-200 ps-3 dark:border-white/10">
                        <Dropdown position="bottom" align="end">
                            <Dropdown.Trigger>
                                <button
                                    type="button"
                                    className="flex items-center gap-2.5 rounded-full p-0.5 pe-2 transition hover:bg-zinc-100 dark:hover:bg-white/8"
                                >
                                    <AvatarInitials name={user.name} src={user.avatar} size="sm" />
                                    <span className="hidden text-sm font-medium text-zinc-700 sm:block dark:text-zinc-200">
                                        {user.name.split(' ')[0]}
                                    </span>
                                </button>
                            </Dropdown.Trigger>
                            <UserMenu name={user.name} email={user.email} canManageSettings={canManageSettings} />
                        </Dropdown>
                    </div>
                </div>
            </Header>

            <Main className="relative lg:px-10 lg:py-8">
                <div className="mx-auto flex max-w-7xl flex-col gap-6">{children}</div>
            </Main>
        </div>
    );
}

const headerIconButton =
    'relative inline-flex size-9 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/8 dark:hover:text-white';

function AppearanceToggle() {
    const { appearance, setAppearance } = useAppearance();
    const order = ['system', 'light', 'dark'] as const;
    const next = order[(order.indexOf(appearance) + 1) % order.length];
    const Icon = appearance === 'dark' ? MoonIcon : appearance === 'light' ? SunIcon : ComputerDesktopIcon;

    return (
        <button
            type="button"
            onClick={() => setAppearance(next)}
            title={`Theme: ${appearance} — switch to ${next}`}
            aria-label={`Switch to ${next} theme`}
            className={headerIconButton}
        >
            <Icon className="size-[18px]" />
        </button>
    );
}

function NotificationBell({ notifications, unreadCount }: { notifications: AppNotification[]; unreadCount: number }) {
    const [open, setOpen] = useState(false);
    const panelRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        function handleOutside(event: MouseEvent) {
            if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
                setOpen(false);
            }
        }
        function handleEscape(event: KeyboardEvent) {
            if (event.key === 'Escape') setOpen(false);
        }
        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [open]);

    function handleOpenItem(item: AppNotification) {
        setOpen(false);
        router.post(`/notifications/${item.id}/read`, {}, { preserveScroll: true });
    }

    function handleMarkAllRead() {
        router.post('/notifications/read-all', {}, { preserveScroll: true });
    }

    function handleDelete(event: React.MouseEvent, id: number) {
        event.stopPropagation();
        router.delete(`/notifications/${id}`, { preserveScroll: true });
    }

    return (
        <div ref={panelRef} className="relative">
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-label="Notifications"
                aria-expanded={open}
                className={`${headerIconButton} ${open ? 'bg-zinc-100 text-zinc-900 dark:bg-white/8 dark:text-white' : ''}`}
            >
                <BellIcon className="size-[18px]" />
                {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 flex size-2">
                        <span className="absolute inline-flex size-full animate-ping rounded-full bg-rose-500 opacity-60" />
                        <span className="relative inline-flex size-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-zinc-950" />
                    </span>
                )}
            </button>

            {open && (
                <div className="animate-fade-up absolute right-0 z-50 mt-2 w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-elevated dark:border-white/10 dark:bg-zinc-900">
                    <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-3">
                        <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-zinc-900 dark:text-white">Notifications</span>
                            {unreadCount > 0 && (
                                <Badge size="sm" color="rose">
                                    {unreadCount} new
                                </Badge>
                            )}
                        </div>
                        {unreadCount > 0 && (
                            <Button size="xs" variant="ghost" icon={CheckIcon} onClick={handleMarkAllRead}>
                                Mark all read
                            </Button>
                        )}
                    </div>

                    <div className="max-h-[26rem] overflow-y-auto border-t border-zinc-100 dark:border-white/6">
                        {notifications.length === 0 ? (
                            <div className="flex flex-col items-center px-6 py-12 text-center">
                                <div className="flex size-12 items-center justify-center rounded-2xl bg-accent-soft">
                                    <BellIcon className="size-5 text-accent-content" />
                                </div>
                                <div className="mt-3 text-sm font-medium text-zinc-900 dark:text-white">
                                    You're all caught up
                                </div>
                                <div className="mt-0.5 text-xs text-zinc-500">New activity will show up here.</div>
                            </div>
                        ) : (
                            notifications.map((item) => {
                                const unread = item.read_at === null;
                                return (
                                    <div
                                        key={item.id}
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => handleOpenItem(item)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' || e.key === ' ') handleOpenItem(item);
                                        }}
                                        className="group flex cursor-pointer items-start gap-3 border-b border-zinc-100 px-4 py-3.5 text-left transition last:border-0 hover:bg-zinc-50 dark:border-white/5 dark:hover:bg-white/4"
                                    >
                                        <div
                                            className={`relative mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full ${
                                                unread
                                                    ? 'bg-accent-soft text-accent-content'
                                                    : 'bg-zinc-100 text-zinc-400 dark:bg-white/6'
                                            }`}
                                        >
                                            <BellIcon className="size-4" />
                                            {unread && (
                                                <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-accent ring-2 ring-white dark:ring-zinc-900" />
                                            )}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div
                                                className={`text-sm ${unread ? 'font-semibold text-zinc-900 dark:text-white' : 'font-medium text-zinc-700 dark:text-zinc-300'}`}
                                            >
                                                {item.title}
                                            </div>
                                            <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                                                {item.message}
                                            </p>
                                            <div className="mt-1 text-[11px] font-medium text-zinc-400">
                                                {timeAgo(item.created_at)}
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            title="Delete notification"
                                            aria-label="Delete notification"
                                            onClick={(e) => handleDelete(e, item.id)}
                                            className="rounded-md p-1 text-zinc-400 opacity-0 transition group-hover:opacity-100 hover:bg-rose-50 hover:text-rose-600 focus:opacity-100 dark:hover:bg-rose-500/10"
                                        >
                                            <TrashIcon className="size-3.5" />
                                        </button>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

function UserMenu({ name, email, canManageSettings }: { name: string; email: string; canManageSettings: boolean }) {
    return (
        <Dropdown.Menu className="min-w-56">
            <div className="px-2 py-1.5">
                <div className="truncate text-sm font-semibold text-zinc-900 dark:text-white">{name}</div>
                <div className="truncate text-xs text-zinc-500">{email}</div>
            </div>
            <Dropdown.Separator />
            <Dropdown.Item href="/profile" icon={UserCircleIcon}>
                My Profile
            </Dropdown.Item>
            {canManageSettings && (
                <Dropdown.Item href="/settings" icon={Cog6ToothIcon}>
                    Settings
                </Dropdown.Item>
            )}
            <Dropdown.Separator />
            <Dropdown.Item href="/logout" method="post" icon={ArrowRightStartOnRectangleIcon} variant="danger">
                Log out
            </Dropdown.Item>
        </Dropdown.Menu>
    );
}
