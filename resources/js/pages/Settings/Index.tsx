import { Badge, Button, Input, Switch, Text, type Appearance, useAppearance } from '@fluxui-dev/react';
import {
    ArrowPathIcon,
    ArrowUpTrayIcon,
    ChartBarIcon,
    CheckIcon,
    Cog6ToothIcon,
    ComputerDesktopIcon,
    DocumentTextIcon,
    EnvelopeIcon,
    ExclamationTriangleIcon,
    EyeIcon,
    FingerPrintIcon,
    LockClosedIcon,
    MoonIcon,
    PhotoIcon,
    PlusIcon,
    SunIcon,
    SwatchIcon,
    TrashIcon,
    UsersIcon,
} from '@fluxui-dev/react/icons';
import { Head, useForm, usePage } from '@inertiajs/react';
import {
    type ChangeEvent,
    type ComponentType,
    type FormEvent,
    type ReactNode,
    type SVGProps,
    useRef,
    useState,
} from 'react';

import { ACCENT_COLORS, accentKey } from '@/components/AccentTheme';
import { PageHeader, Panel } from '@/components/Page';
import AppLayout from '@/layouts/AppLayout';

const PASSWORD_EXPIRY_OPTIONS = [30, 60, 90, 180];
const TRUSTED_DEVICE_OPTIONS = [
    { days: 0, label: 'Off', hint: 'Code every time' },
    { days: 7, label: '7 days', hint: 'One week' },
    { days: 14, label: '14 days', hint: 'Two weeks' },
    { days: 30, label: '30 days', hint: 'One month' },
];

const APPEARANCE_OPTIONS: {
    value: Appearance;
    label: string;
    description: string;
    icon: typeof SunIcon;
}[] = [
    {
        value: 'system',
        label: 'System',
        description: 'Follows your operating system preference automatically.',
        icon: ComputerDesktopIcon,
    },
    {
        value: 'light',
        label: 'Light',
        description: 'Bright, crisp interface ideal for daylight workspaces.',
        icon: SunIcon,
    },
    {
        value: 'dark',
        label: 'Dark',
        description: 'Low-glare dark canvas designed for comfortable focus.',
        icon: MoonIcon,
    },
];

export default function Index() {
    const { settings } = usePage().props;
    const { appearance, setAppearance } = useAppearance();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(settings.logo_url);

    const form = useForm<{
        site_name: string;
        sidebar_color: string;
        logo: File | null;
        remove_logo: boolean;
        password_expiry_enabled: boolean;
        password_expiry_days: number;
        two_factor_enabled: boolean;
        trusted_device_days: number;
    }>({
        site_name: settings.site_name,
        sidebar_color: settings.sidebar_color,
        logo: null,
        remove_logo: false,
        password_expiry_enabled: settings.password_expiry_enabled,
        password_expiry_days: settings.password_expiry_days,
        two_factor_enabled: settings.two_factor_enabled,
        trusted_device_days: settings.trusted_device_days,
    });

    const enabledPolicies = Number(form.data.password_expiry_enabled) + Number(form.data.two_factor_enabled);

    const previewAccent = accentKey(form.data.sidebar_color);
    const brandInitial = form.data.site_name.charAt(0).toUpperCase() || 'B';

    function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0] ?? null;
        if (!file) return;

        form.setData((prev) => ({
            ...prev,
            logo: file,
            remove_logo: false,
        }));
        setPreviewUrl(URL.createObjectURL(file));
    }

    function handleRemoveLogo() {
        form.setData((prev) => ({
            ...prev,
            logo: null,
            remove_logo: true,
        }));
        setPreviewUrl(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post('/settings', {
            forceFormData: true,
            preserveScroll: true,
        });
    }

    return (
        <AppLayout>
            <Head title="Workspace Settings" />

            <PageHeader
                title="Workspace Settings"
                description="Customize your brand, sign-in security policies, and how the admin console looks."
                icon={Cog6ToothIcon}
                breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Settings' }]}
                actions={
                    <Button
                        type="submit"
                        form="settings-form"
                        variant="primary"
                        icon={CheckIcon}
                        loading={form.processing}
                    >
                        Save changes
                    </Button>
                }
            />

            <form id="settings-form" onSubmit={submit} className="grid items-start gap-6 lg:grid-cols-3">
                <div className="flex flex-col gap-6 lg:col-span-2">
                    <Panel
                        title="Branding"
                        description="Your name and logo appear in the sidebar and on the sign-in page."
                        icon={PhotoIcon}
                    >
                        <div className="flex flex-col gap-6">
                            <Input
                                name="site_name"
                                label="Application name"
                                placeholder="Blog Manager"
                                value={form.data.site_name}
                                onValueChange={(value) => form.setData('site_name', value)}
                                error={form.errors.site_name}
                                required
                            />

                            <div>
                                <div className="mb-2 text-sm font-medium text-zinc-900 dark:text-white">Brand logo</div>

                                <div className="flex flex-col gap-5 rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/60 p-5 sm:flex-row sm:items-center dark:border-white/10 dark:bg-white/2">
                                    <div
                                        data-accent={previewAccent}
                                        className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-card dark:border-white/10 dark:bg-zinc-900"
                                    >
                                        {previewUrl ? (
                                            <img
                                                src={previewUrl}
                                                alt="Brand logo preview"
                                                className="max-h-16 max-w-16 object-contain"
                                            />
                                        ) : (
                                            <span className="flex size-12 items-center justify-center rounded-xl bg-accent text-lg font-bold text-accent-foreground shadow-lg shadow-accent/25">
                                                {brandInitial}
                                            </span>
                                        )}
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <div className="text-sm font-medium text-zinc-900 dark:text-white">
                                            Upload a PNG, JPG, GIF, or WebP logo
                                        </div>
                                        <Text className="mt-0.5 text-xs">
                                            A square or horizontal transparent PNG up to 2 MB works best.
                                        </Text>

                                        <div className="mt-3 flex flex-wrap items-center gap-2">
                                            <input
                                                ref={fileInputRef}
                                                type="file"
                                                accept="image/png,image/jpeg,image/webp,image/gif"
                                                onChange={handleFileChange}
                                                className="hidden"
                                            />
                                            <Button
                                                type="button"
                                                size="sm"
                                                icon={ArrowUpTrayIcon}
                                                onClick={() => fileInputRef.current?.click()}
                                            >
                                                {previewUrl ? 'Replace logo' : 'Choose logo'}
                                            </Button>
                                            {previewUrl && (
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="ghost"
                                                    icon={TrashIcon}
                                                    onClick={handleRemoveLogo}
                                                    className="text-rose-600! dark:text-rose-400!"
                                                >
                                                    Remove
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {form.errors.logo && (
                                    <Text className="mt-1.5 text-sm text-rose-600 dark:text-rose-400">
                                        {form.errors.logo}
                                    </Text>
                                )}
                            </div>
                        </div>
                    </Panel>

                    <Panel
                        title="Brand color"
                        description="Drives the accent across the app: primary buttons, active navigation, links, and highlights."
                        icon={SwatchIcon}
                    >
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            {ACCENT_COLORS.map((color) => {
                                const selected = previewAccent === color.key;
                                return (
                                    <button
                                        key={color.key}
                                        type="button"
                                        aria-pressed={selected}
                                        onClick={() => form.setData('sidebar_color', color.key)}
                                        className={`group flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                                            selected
                                                ? 'border-transparent bg-white shadow-card ring-2 ring-accent dark:bg-white/6'
                                                : 'border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50 dark:border-white/8 dark:hover:border-white/15 dark:hover:bg-white/4'
                                        }`}
                                    >
                                        <span
                                            className={`flex size-7 shrink-0 items-center justify-center rounded-full shadow-xs ring-2 ring-white transition group-hover:scale-110 dark:ring-zinc-900 ${color.swatch}`}
                                        >
                                            {selected && (
                                                <CheckIcon
                                                    className={`size-4 ${
                                                        color.key === 'amber'
                                                            ? 'text-zinc-950'
                                                            : color.key === 'slate'
                                                              ? 'text-white dark:text-zinc-900'
                                                              : 'text-white'
                                                    }`}
                                                />
                                            )}
                                        </span>
                                        <span className="truncate text-sm font-medium text-zinc-900 dark:text-white">
                                            {color.label}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                        {form.errors.sidebar_color && (
                            <Text className="mt-2 text-sm text-rose-600 dark:text-rose-400">
                                {form.errors.sidebar_color}
                            </Text>
                        )}
                    </Panel>

                    <Panel
                        title="Sign-in security"
                        description="Policies that apply to every account in this workspace."
                        icon={LockClosedIcon}
                        actions={
                            <Badge
                                size="sm"
                                color={enabledPolicies === 2 ? 'emerald' : enabledPolicies === 1 ? 'amber' : 'zinc'}
                            >
                                {enabledPolicies} of 2 enabled
                            </Badge>
                        }
                    >
                        <div className="flex flex-col gap-4">
                            <PolicyCard
                                icon={ArrowPathIcon}
                                title="Force password change"
                                description="Require everyone to choose a new password on a regular schedule."
                                enabled={form.data.password_expiry_enabled}
                                onToggle={(value) => form.setData('password_expiry_enabled', value)}
                            >
                                <div className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
                                    Rotation period
                                </div>
                                <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                                    {PASSWORD_EXPIRY_OPTIONS.map((days) => {
                                        const selected = form.data.password_expiry_days === days;
                                        return (
                                            <button
                                                key={days}
                                                type="button"
                                                aria-pressed={selected}
                                                onClick={() => form.setData('password_expiry_days', days)}
                                                className={`relative rounded-xl border px-3 py-2.5 text-left transition ${
                                                    selected
                                                        ? 'border-transparent bg-white shadow-card ring-2 ring-accent dark:bg-white/6'
                                                        : 'border-zinc-200 bg-white/60 hover:border-zinc-300 dark:border-white/8 dark:bg-transparent dark:hover:border-white/15'
                                                }`}
                                            >
                                                <div className="text-sm font-semibold text-zinc-900 dark:text-white">
                                                    {days} days
                                                </div>
                                                <div className="text-[11px] text-zinc-500">
                                                    {days === 90
                                                        ? 'Every 3 months'
                                                        : days === 180
                                                          ? 'Every 6 months'
                                                          : days === 30
                                                            ? 'Every month'
                                                            : 'Every 2 months'}
                                                </div>
                                                {days === 90 && (
                                                    <span className="absolute -top-2 right-2 rounded-full bg-accent px-1.5 py-px text-[9px] font-bold tracking-wide text-accent-foreground uppercase">
                                                        Recommended
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                                {form.errors.password_expiry_days && (
                                    <Text className="mt-2 text-sm text-rose-600 dark:text-rose-400">
                                        {form.errors.password_expiry_days}
                                    </Text>
                                )}
                                <PolicyNote>
                                    Anyone whose password is older than{' '}
                                    <strong className="font-semibold text-zinc-800 dark:text-zinc-200">
                                        {form.data.password_expiry_days} days
                                    </strong>{' '}
                                    must set a new one before they can continue. Reusing the current password is not
                                    allowed.
                                </PolicyNote>
                            </PolicyCard>

                            <PolicyCard
                                icon={FingerPrintIcon}
                                title="Two-factor authentication (email)"
                                description="After entering their password, people confirm sign-in with a code sent to their email."
                                enabled={form.data.two_factor_enabled}
                                onToggle={(value) => form.setData('two_factor_enabled', value)}
                            >
                                <div className="grid gap-2 sm:grid-cols-3">
                                    {[
                                        { icon: EnvelopeIcon, label: '6-digit code', hint: 'Sent by email' },
                                        { icon: ArrowPathIcon, label: '10 minutes', hint: 'Code lifetime' },
                                        { icon: LockClosedIcon, label: '5 attempts', hint: 'Then sign in again' },
                                    ].map(({ icon: Icon, label, hint }) => (
                                        <div
                                            key={label}
                                            className="flex items-center gap-2.5 rounded-xl border border-zinc-200 bg-white/60 px-3 py-2.5 dark:border-white/8 dark:bg-transparent"
                                        >
                                            <Icon className="size-4 shrink-0 text-accent-content" />
                                            <div>
                                                <div className="text-sm font-semibold text-zinc-900 dark:text-white">
                                                    {label}
                                                </div>
                                                <div className="text-[11px] text-zinc-500">{hint}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div className="mt-5 text-xs font-semibold tracking-wider text-zinc-500 uppercase">
                                    Trusted devices
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                                    Let people tick "Trust this device" after entering a code, so that browser can skip
                                    the code for a while. Changing a password revokes every trusted device.
                                </p>
                                <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                                    {TRUSTED_DEVICE_OPTIONS.map(({ days, label, hint }) => {
                                        const selected = form.data.trusted_device_days === days;
                                        return (
                                            <button
                                                key={days}
                                                type="button"
                                                aria-pressed={selected}
                                                onClick={() => form.setData('trusted_device_days', days)}
                                                className={`rounded-xl border px-3 py-2.5 text-left transition ${
                                                    selected
                                                        ? 'border-transparent bg-white shadow-card ring-2 ring-accent dark:bg-white/6'
                                                        : 'border-zinc-200 bg-white/60 hover:border-zinc-300 dark:border-white/8 dark:bg-transparent dark:hover:border-white/15'
                                                }`}
                                            >
                                                <div className="text-sm font-semibold text-zinc-900 dark:text-white">
                                                    {label}
                                                </div>
                                                <div className="text-[11px] text-zinc-500">{hint}</div>
                                            </button>
                                        );
                                    })}
                                </div>
                                {form.errors.trusted_device_days && (
                                    <Text className="mt-2 text-sm text-rose-600 dark:text-rose-400">
                                        {form.errors.trusted_device_days}
                                    </Text>
                                )}
                                <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/8 dark:text-amber-200">
                                    <ExclamationTriangleIcon className="mt-px size-4 shrink-0" />
                                    Make sure outgoing email works before enabling this. If codes can't be delivered,
                                    nobody can sign in — including administrators.
                                </div>
                            </PolicyCard>
                        </div>
                    </Panel>

                    <Panel
                        title="Appearance"
                        description="Choose how the admin console looks on this device. Applies instantly."
                        icon={SunIcon}
                        actions={
                            <Badge color="zinc" size="sm">
                                This device only
                            </Badge>
                        }
                    >
                        <div className="grid gap-3 sm:grid-cols-3">
                            {APPEARANCE_OPTIONS.map((option) => {
                                const Icon = option.icon;
                                const active = appearance === option.value;
                                return (
                                    <button
                                        key={option.value}
                                        type="button"
                                        aria-pressed={active}
                                        onClick={() => setAppearance(option.value)}
                                        className={`flex flex-col items-start rounded-2xl border p-4 text-left transition ${
                                            active
                                                ? 'border-transparent bg-accent-soft ring-2 ring-accent'
                                                : 'border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50 dark:border-white/8 dark:hover:border-white/15 dark:hover:bg-white/4'
                                        }`}
                                    >
                                        <div className="flex w-full items-center justify-between">
                                            <div
                                                className={`flex size-10 items-center justify-center rounded-xl transition ${
                                                    active
                                                        ? 'bg-accent text-accent-foreground shadow-md shadow-accent/25'
                                                        : 'bg-zinc-100 text-zinc-600 dark:bg-white/6 dark:text-zinc-300'
                                                }`}
                                            >
                                                <Icon className="size-5" />
                                            </div>
                                            {active && <CheckIcon className="size-5 text-accent-content" />}
                                        </div>
                                        <div className="mt-4 text-sm font-semibold text-zinc-900 dark:text-white">
                                            {option.label}
                                        </div>
                                        <Text className="mt-1 text-xs leading-relaxed">{option.description}</Text>
                                    </button>
                                );
                            })}
                        </div>
                    </Panel>
                </div>

                <Panel
                    title="Live preview"
                    description="How your branding looks before you save."
                    icon={EyeIcon}
                    className="lg:sticky lg:top-24"
                    footer={
                        <Button
                            type="submit"
                            variant="primary"
                            icon={CheckIcon}
                            loading={form.processing}
                            className="w-full"
                        >
                            Save settings
                        </Button>
                    }
                >
                    <div
                        data-accent={previewAccent}
                        className="overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50 dark:border-white/10 dark:bg-zinc-950"
                    >
                        <div className="flex">
                            <div className="dark relative w-[58%] shrink-0 overflow-hidden bg-zinc-950 p-3">
                                <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(80%_100%_at_0%_0%,color-mix(in_oklab,var(--color-accent)_30%,transparent),transparent)]"
                                />
                                <div className="relative flex items-center gap-2 pb-4">
                                    {previewUrl ? (
                                        <span className="flex h-7 items-center rounded-md bg-white px-1.5">
                                            <img src={previewUrl} alt="Logo" className="h-5 max-w-24 object-contain" />
                                        </span>
                                    ) : (
                                        <>
                                            <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-accent text-[10px] font-bold text-accent-foreground">
                                                {brandInitial}
                                            </span>
                                            <span className="truncate text-xs font-semibold text-white">
                                                {form.data.site_name || 'Blog Manager'}
                                            </span>
                                        </>
                                    )}
                                </div>

                                <div className="relative space-y-1">
                                    <div className="flex items-center gap-2 rounded-md bg-accent px-2 py-1.5 text-[11px] font-medium text-accent-foreground shadow-md shadow-accent/25">
                                        <ChartBarIcon className="size-3.5" />
                                        Dashboard
                                    </div>
                                    <div className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[11px] font-medium text-zinc-400">
                                        <DocumentTextIcon className="size-3.5" />
                                        Blog Posts
                                    </div>
                                    <div className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[11px] font-medium text-zinc-400">
                                        <UsersIcon className="size-3.5" />
                                        Users
                                    </div>
                                </div>
                            </div>

                            <div className="flex min-w-0 flex-1 flex-col gap-2.5 p-3">
                                <div className="h-2 w-3/4 rounded-full bg-zinc-200 dark:bg-white/10" />
                                <div className="h-2 w-1/2 rounded-full bg-zinc-200 dark:bg-white/10" />
                                <span className="inline-flex w-fit items-center rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent-content">
                                    Published
                                </span>
                                <span className="mt-auto inline-flex items-center justify-center gap-1 rounded-md bg-accent px-2 py-1.5 text-[11px] font-medium text-accent-foreground shadow-sm">
                                    <PlusIcon className="size-3" />
                                    New post
                                </span>
                            </div>
                        </div>
                    </div>

                    <Text className="mt-4 text-xs">
                        Brand color and logo apply to everyone in the workspace once saved. Appearance is saved per
                        device.
                    </Text>
                </Panel>
            </form>
        </AppLayout>
    );
}

function PolicyCard({
    icon: Icon,
    title,
    description,
    enabled,
    onToggle,
    children,
}: {
    icon: ComponentType<SVGProps<SVGSVGElement>>;
    title: string;
    description: string;
    enabled: boolean;
    onToggle: (value: boolean) => void;
    children: ReactNode;
}) {
    return (
        <div
            className={`overflow-hidden rounded-2xl border transition ${
                enabled
                    ? 'border-accent/30 bg-accent-soft/40 dark:border-accent/25'
                    : 'border-zinc-200 dark:border-white/8'
            }`}
        >
            <div className="flex items-start gap-4 p-4 sm:p-5">
                <span
                    className={`flex size-11 shrink-0 items-center justify-center rounded-xl transition ${
                        enabled
                            ? 'bg-accent text-accent-foreground shadow-lg shadow-accent/25'
                            : 'bg-zinc-100 text-zinc-500 dark:bg-white/6 dark:text-zinc-400'
                    }`}
                >
                    <Icon className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-zinc-900 dark:text-white">{title}</span>
                        <Badge size="sm" color={enabled ? 'emerald' : 'zinc'}>
                            {enabled ? 'Enabled' : 'Disabled'}
                        </Badge>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">{description}</p>
                </div>
                <Switch checked={enabled} onCheckedChange={onToggle} aria-label={title} className="mt-1" />
            </div>

            {enabled && (
                <div className="animate-fade-up border-t border-accent/15 px-4 pt-4 pb-5 sm:px-5">{children}</div>
            )}
        </div>
    );
}

function PolicyNote({ children }: { children: ReactNode }) {
    return <p className="mt-3 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">{children}</p>;
}
