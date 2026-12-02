import { Badge, Button, Callout, Input } from '@fluxui-dev/react';
import {
    ArrowLeftIcon,
    ArrowRightIcon,
    BanknotesIcon,
    BuildingLibraryIcon,
    BuildingOffice2Icon,
    CheckBadgeIcon,
    CreditCardIcon,
    DevicePhoneMobileIcon,
    DocumentTextIcon,
    EnvelopeIcon,
    InformationCircleIcon,
    LockClosedIcon,
    MapPinIcon,
    PencilSquareIcon,
    ReceiptPercentIcon,
    ShieldCheckIcon,
    UserCircleIcon,
    WalletIcon,
} from '@fluxui-dev/react/icons';
import { Head, useForm, usePage } from '@inertiajs/react';
import type { ComponentType, FormEvent, ReactNode, SVGProps } from 'react';

import { AvatarInitials } from '@/components/DataTable';
import { PageHeader, Panel } from '@/components/Page';
import { formatTaka } from '@/components/PaymentStatus';
import AppLayout from '@/layouts/AppLayout';

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

const QUICK_AMOUNTS = [500, 1000, 2000, 5000, 10000];

const STEPS: { icon: IconComponent; title: string; text: string }[] = [
    { icon: PencilSquareIcon, title: 'Enter details', text: 'Amount and contact' },
    { icon: LockClosedIcon, title: 'Pay securely', text: 'On SSLCommerz checkout' },
    { icon: ReceiptPercentIcon, title: 'Get your receipt', text: 'Instantly, by email too' },
];

// Brand names only, in each brand's colour; the real logos appear on SSLCommerz's checkout.
const METHODS: { icon: IconComponent; title: string; text: string; brands: [string, string][] }[] = [
    {
        icon: CreditCardIcon,
        title: 'Debit & credit cards',
        text: 'Local and international cards',
        brands: [
            ['VISA', '#1a1f71'],
            ['Mastercard', '#eb001b'],
            ['AMEX', '#2e77bb'],
            ['UnionPay', '#d10429'],
        ],
    },
    {
        icon: DevicePhoneMobileIcon,
        title: 'Mobile banking',
        text: 'Pay from your wallet with a PIN',
        brands: [
            ['bKash', '#e2136e'],
            ['Nagad', '#ec1c24'],
            ['Rocket', '#8c3494'],
            ['Upay', '#0a5eb0'],
        ],
    },
    {
        icon: BuildingLibraryIcon,
        title: 'Internet banking',
        text: 'Pay directly from your bank account',
        brands: [
            ['DBBL', '#0b6a3a'],
            ['City Touch', '#e31e24'],
            ['+ 30 banks', '#52525b'],
        ],
    },
];

function toPaisa(amount: string): number | null {
    if (!/^\d{1,6}(\.\d{1,2})?$/.test(amount.trim())) return null;
    const [whole, fraction = ''] = amount.trim().split('.');
    return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}

function SummaryLine({ label, children, strong = false }: { label: string; children: ReactNode; strong?: boolean }) {
    return (
        <div className="flex items-center justify-between gap-4 text-sm">
            <span
                className={strong ? 'font-semibold text-zinc-900 dark:text-white' : 'text-zinc-500 dark:text-zinc-400'}
            >
                {label}
            </span>
            <span
                className={`tabular-nums ${strong ? 'text-lg font-bold text-zinc-900 dark:text-white' : 'font-medium text-zinc-800 dark:text-zinc-200'}`}
            >
                {children}
            </span>
        </div>
    );
}

export default function Create({
    configured,
    sandbox,
    min_amount,
    max_amount,
}: {
    configured: boolean;
    sandbox: boolean;
    min_amount: number;
    max_amount: number;
}) {
    const { user } = usePage().props.auth;
    const form = useForm({
        amount: '',
        purpose: '',
        phone: '',
        address: '',
        city: 'Dhaka',
    });

    const paisa = toPaisa(form.data.amount);
    const inRange = paisa !== null && paisa >= min_amount * 100 && paisa <= max_amount * 100;
    const ready = configured && inRange && form.data.purpose.trim() !== '';

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post('/payments');
    }

    return (
        <AppLayout>
            <Head title="Make a Payment" />

            <PageHeader
                title="Make a Payment"
                description="Pay securely with a card, mobile wallet, or internet banking through SSLCommerz."
                icon={CreditCardIcon}
                breadcrumbs={[
                    { label: 'Dashboard', href: '/dashboard' },
                    { label: 'Payments', href: '/payments' },
                    { label: 'New payment' },
                ]}
                actions={
                    <Button variant="ghost" icon={ArrowLeftIcon} href="/payments">
                        Payment history
                    </Button>
                }
            />

            <ol className="surface animate-fade-up grid gap-4 p-4 sm:grid-cols-3 sm:gap-0 sm:p-5">
                {STEPS.map((step, index) => {
                    const active = index === 0;
                    return (
                        <li key={step.title} className="relative flex items-center gap-3 sm:px-3">
                            <span
                                className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
                                    active
                                        ? 'bg-accent text-accent-foreground shadow-md shadow-accent/25'
                                        : 'bg-zinc-100 text-zinc-400 dark:bg-white/6 dark:text-zinc-500'
                                }`}
                            >
                                <step.icon className="size-5" />
                            </span>
                            <span className="min-w-0">
                                <span className="block text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                                    Step {index + 1}
                                </span>
                                <span
                                    className={`block text-sm font-semibold ${active ? 'text-zinc-900 dark:text-white' : 'text-zinc-500 dark:text-zinc-400'}`}
                                >
                                    {step.title}
                                </span>
                                <span className="block text-xs text-zinc-500 dark:text-zinc-400">{step.text}</span>
                            </span>
                            {index < STEPS.length - 1 && (
                                <ArrowRightIcon className="absolute top-1/2 right-0 hidden size-4 -translate-y-1/2 text-zinc-300 sm:block dark:text-zinc-600" />
                            )}
                        </li>
                    );
                })}
            </ol>

            {!configured && (
                <Callout
                    variant="warning"
                    icon={InformationCircleIcon}
                    heading="Online payments aren't set up yet"
                    text="An administrator needs to add the SSLCommerz store credentials before payments can be taken."
                    className="animate-fade-up"
                />
            )}

            <form onSubmit={submit} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
                <div className="flex flex-col gap-6">
                    <Panel
                        title="Payment amount"
                        description="How much you're paying, and what it's for."
                        icon={BanknotesIcon}
                    >
                        <div className="flex flex-col gap-6">
                            <div>
                                <label htmlFor="amount" className="text-sm font-medium text-zinc-800 dark:text-white">
                                    Amount
                                </label>
                                <div
                                    className={`mt-2 flex items-center gap-3 rounded-2xl border bg-zinc-50/60 px-5 py-4 transition focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15 dark:bg-white/3 ${
                                        form.errors.amount
                                            ? 'border-rose-400 dark:border-rose-500/60'
                                            : 'border-zinc-200 dark:border-white/10'
                                    }`}
                                >
                                    <span className="text-3xl font-bold text-zinc-400 dark:text-zinc-500">৳</span>
                                    <input
                                        id="amount"
                                        name="amount"
                                        inputMode="decimal"
                                        autoComplete="off"
                                        placeholder="0.00"
                                        value={form.data.amount}
                                        onChange={(event) =>
                                            form.setData('amount', event.target.value.replace(/[^\d.]/g, ''))
                                        }
                                        aria-invalid={form.errors.amount ? true : undefined}
                                        aria-describedby="amount-help"
                                        className="w-full min-w-0 bg-transparent text-3xl font-bold tracking-tight text-zinc-900 tabular-nums outline-none placeholder:text-zinc-300 dark:text-white dark:placeholder:text-zinc-600"
                                        required
                                    />
                                    <Badge size="sm" color="zinc">
                                        BDT
                                    </Badge>
                                </div>
                                <p
                                    id="amount-help"
                                    className={`mt-2 text-xs ${form.errors.amount ? 'font-medium text-rose-600 dark:text-rose-400' : 'text-zinc-500 dark:text-zinc-400'}`}
                                >
                                    {form.errors.amount ??
                                        `Enter between ${formatTaka(min_amount * 100)} and ${formatTaka(max_amount * 100)}.`}
                                </p>

                                <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
                                    {QUICK_AMOUNTS.map((amount) => {
                                        const active = form.data.amount === String(amount);
                                        return (
                                            <button
                                                key={amount}
                                                type="button"
                                                onClick={() => form.setData('amount', String(amount))}
                                                aria-pressed={active}
                                                className={`rounded-xl border px-3 py-2.5 text-sm font-semibold tabular-nums transition ${
                                                    active
                                                        ? 'border-transparent bg-accent text-accent-foreground shadow-md shadow-accent/25'
                                                        : 'border-zinc-200 text-zinc-700 hover:-translate-y-0.5 hover:border-zinc-300 hover:bg-zinc-50 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5'
                                                }`}
                                            >
                                                {formatTaka(amount * 100).replace('.00', '')}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <Input
                                name="purpose"
                                label="Payment for"
                                placeholder="e.g. Annual membership, Invoice #1042"
                                icon={DocumentTextIcon}
                                maxLength={120}
                                value={form.data.purpose}
                                onValueChange={(value) => form.setData('purpose', value)}
                                error={form.errors.purpose}
                                description="Shown on your receipt."
                                required
                            />
                        </div>
                    </Panel>

                    <Panel
                        title="Ways to pay"
                        description="You'll choose one on the secure SSLCommerz page in the next step."
                        icon={WalletIcon}
                    >
                        <div className="grid gap-3 md:grid-cols-3">
                            {METHODS.map((method) => (
                                <div
                                    key={method.title}
                                    className="rounded-xl border border-zinc-200 p-4 transition hover:border-accent/40 hover:shadow-sm dark:border-white/8"
                                >
                                    <span className="flex size-10 items-center justify-center rounded-xl bg-accent-soft text-accent-content">
                                        <method.icon className="size-5" />
                                    </span>
                                    <div className="mt-3 text-sm font-semibold text-zinc-900 dark:text-white">
                                        {method.title}
                                    </div>
                                    <div className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{method.text}</div>
                                    <div className="mt-3 flex flex-wrap gap-1.5">
                                        {method.brands.map(([name, color]) => (
                                            <span
                                                key={name}
                                                style={{ color }}
                                                className="rounded-md border border-zinc-200 bg-white px-2 py-0.5 text-[11px] font-extrabold tracking-tight shadow-xs dark:border-white/10"
                                            >
                                                {name}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Panel>

                    <Panel
                        title="Billing contact"
                        description="Required by SSLCommerz to process the payment. We don't store it."
                        icon={MapPinIcon}
                    >
                        <div className="flex flex-col gap-5">
                            {user && (
                                <div className="flex items-center gap-3 rounded-xl bg-zinc-50 p-3 dark:bg-white/4">
                                    <AvatarInitials name={user.name} src={user.avatar} size="md" />
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5 text-sm font-semibold text-zinc-900 dark:text-white">
                                            <UserCircleIcon className="size-4 text-zinc-400" />
                                            {user.name}
                                        </div>
                                        <div className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
                                            <EnvelopeIcon className="size-3.5 shrink-0" />
                                            {user.email}
                                        </div>
                                    </div>
                                    <Badge size="sm" color="zinc">
                                        Paying as
                                    </Badge>
                                </div>
                            )}

                            <div className="grid gap-5 sm:grid-cols-2">
                                <Input
                                    name="phone"
                                    type="tel"
                                    label="Mobile number"
                                    placeholder="01XXXXXXXXX"
                                    autoComplete="tel"
                                    inputMode="tel"
                                    icon={DevicePhoneMobileIcon}
                                    value={form.data.phone}
                                    onValueChange={(value) => form.setData('phone', value.replace(/[\s-]/g, ''))}
                                    error={form.errors.phone}
                                    required
                                />
                                <Input
                                    name="city"
                                    label="City"
                                    autoComplete="address-level2"
                                    icon={BuildingOffice2Icon}
                                    value={form.data.city}
                                    onValueChange={(value) => form.setData('city', value)}
                                    error={form.errors.city}
                                    required
                                />
                                <div className="sm:col-span-2">
                                    <Input
                                        name="address"
                                        label="Address"
                                        placeholder="House, road, area"
                                        autoComplete="street-address"
                                        icon={MapPinIcon}
                                        value={form.data.address}
                                        onValueChange={(value) => form.setData('address', value)}
                                        error={form.errors.address}
                                        required
                                    />
                                </div>
                            </div>
                        </div>
                    </Panel>
                </div>

                <aside className="flex flex-col gap-4 lg:sticky lg:top-20">
                    <div className="surface animate-fade-up overflow-hidden">
                        <div className="relative overflow-hidden bg-zinc-950 px-6 pt-6 pb-7 text-white">
                            <div className="bg-grid pointer-events-none absolute inset-0 opacity-30" />
                            <div className="pointer-events-none absolute -top-20 -right-12 size-56 rounded-full bg-accent/45 blur-3xl" />
                            <div className="relative">
                                <div className="flex items-center justify-between">
                                    <span className="flex items-center gap-2 text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                                        <ReceiptPercentIcon className="size-4" />
                                        Order summary
                                    </span>
                                    {sandbox && (
                                        <span className="rounded-md bg-amber-400/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300 ring-1 ring-amber-400/30">
                                            Test mode
                                        </span>
                                    )}
                                </div>
                                <div className="mt-4 text-sm text-zinc-400">You pay</div>
                                <div className="mt-1 text-4xl font-bold tracking-tight tabular-nums">
                                    {paisa !== null ? formatTaka(paisa) : '৳0.00'}
                                </div>
                                <div className="mt-2 flex items-center gap-1.5 truncate text-sm text-zinc-300">
                                    <DocumentTextIcon className="size-4 shrink-0 text-zinc-500" />
                                    <span className="truncate">{form.data.purpose || 'What is this payment for?'}</span>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col gap-3 p-6">
                            <SummaryLine label="Amount">{paisa !== null ? formatTaka(paisa) : '—'}</SummaryLine>
                            <SummaryLine label="Gateway fee">
                                <span className="text-emerald-600 dark:text-emerald-400">No extra charge</span>
                            </SummaryLine>
                            <div className="my-1 border-t border-dashed border-zinc-200 dark:border-white/10" />
                            <SummaryLine label="Total" strong>
                                {paisa !== null ? formatTaka(paisa) : '৳0.00'}
                            </SummaryLine>

                            <Button
                                type="submit"
                                variant="primary"
                                icon={LockClosedIcon}
                                iconTrailing={ArrowRightIcon}
                                loading={form.processing}
                                disabled={!ready}
                                className="mt-3 h-12 w-full text-base"
                            >
                                {paisa !== null && inRange ? `Pay ${formatTaka(paisa)}` : 'Pay securely'}
                            </Button>

                            <p className="text-center text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                                You'll continue to SSLCommerz's secure checkout to choose how to pay.
                            </p>
                        </div>
                    </div>

                    <div className="surface animate-fade-up grid grid-cols-3 divide-x divide-zinc-100 text-center dark:divide-white/6">
                        {[
                            {
                                icon: ShieldCheckIcon,
                                title: 'PCI-DSS',
                                text: 'Certified checkout',
                                tone: 'text-emerald-600 dark:text-emerald-400',
                            },
                            {
                                icon: LockClosedIcon,
                                title: 'Encrypted',
                                text: 'End-to-end HTTPS',
                                tone: 'text-sky-600 dark:text-sky-400',
                            },
                            {
                                icon: CheckBadgeIcon,
                                title: 'Verified',
                                text: 'By SSLCommerz',
                                tone: 'text-accent-content',
                            },
                        ].map((badge) => (
                            <div key={badge.title} className="px-2 py-4">
                                <badge.icon className={`mx-auto size-6 ${badge.tone}`} />
                                <div className="mt-1.5 text-xs font-semibold text-zinc-900 dark:text-white">
                                    {badge.title}
                                </div>
                                <div className="text-[11px] text-zinc-500 dark:text-zinc-400">{badge.text}</div>
                            </div>
                        ))}
                    </div>

                    <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/70 bg-amber-50/70 p-3.5 text-xs leading-relaxed text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/8 dark:text-amber-200/90">
                        <InformationCircleIcon className="mt-0.5 size-4 shrink-0" />
                        <span>
                            Card and wallet details are entered only on SSLCommerz's page and never reach this site. We
                            will never ask for your PIN or OTP.
                        </span>
                    </div>

                    <div className="flex items-center justify-center gap-1.5 text-xs text-zinc-400">
                        <LockClosedIcon className="size-3.5" />
                        Secured by <span className="font-semibold text-zinc-600 dark:text-zinc-300">SSLCommerz</span>
                    </div>
                </aside>
            </form>
        </AppLayout>
    );
}
