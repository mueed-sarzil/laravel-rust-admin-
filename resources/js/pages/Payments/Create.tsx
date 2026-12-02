import { Badge, Button, Callout, Input } from '@fluxui-dev/react';
import {
    ArrowLeftIcon,
    BanknotesIcon,
    BuildingLibraryIcon,
    CreditCardIcon,
    DevicePhoneMobileIcon,
    LockClosedIcon,
    MapPinIcon,
    ShieldCheckIcon,
} from '@fluxui-dev/react/icons';
import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { PageHeader, Panel } from '@/components/Page';
import { formatTaka } from '@/components/PaymentStatus';
import AppLayout from '@/layouts/AppLayout';

const QUICK_AMOUNTS = [500, 1000, 2000, 5000];

const METHODS = [
    { group: 'Cards', items: ['Visa', 'Mastercard', 'Amex'] },
    { group: 'Mobile banking', items: ['bKash', 'Nagad', 'Rocket', 'Upay'] },
    { group: 'Internet banking', items: ['DBBL', 'City Touch', 'and more'] },
];

function toPaisa(amount: string): number | null {
    if (!/^\d{1,6}(\.\d{1,2})?$/.test(amount.trim())) return null;
    const [whole, fraction = ''] = amount.trim().split('.');
    return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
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
    const form = useForm({
        amount: '',
        purpose: '',
        phone: '',
        address: '',
        city: 'Dhaka',
    });

    const paisa = toPaisa(form.data.amount);
    const inRange = paisa !== null && paisa >= min_amount * 100 && paisa <= max_amount * 100;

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

            {!configured && (
                <Callout
                    variant="warning"
                    icon={ShieldCheckIcon}
                    heading="Online payments aren't set up yet"
                    text="An administrator needs to add the SSLCommerz store credentials before payments can be taken."
                    className="animate-fade-up"
                />
            )}

            <form onSubmit={submit} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_23rem]">
                <div className="flex flex-col gap-6">
                    <Panel
                        title="Payment details"
                        description="How much you're paying, and what it's for."
                        icon={BanknotesIcon}
                    >
                        <div className="flex flex-col gap-5">
                            <div>
                                <Input
                                    name="amount"
                                    label="Amount (BDT)"
                                    placeholder="0.00"
                                    inputMode="decimal"
                                    autoComplete="off"
                                    prefix="৳"
                                    value={form.data.amount}
                                    onValueChange={(value) => form.setData('amount', value)}
                                    error={form.errors.amount}
                                    description={`Between ${formatTaka(min_amount * 100)} and ${formatTaka(max_amount * 100)}.`}
                                    required
                                />
                                <div className="mt-3 flex flex-wrap gap-2">
                                    {QUICK_AMOUNTS.map((amount) => {
                                        const active = form.data.amount === String(amount);
                                        return (
                                            <button
                                                key={amount}
                                                type="button"
                                                onClick={() => form.setData('amount', String(amount))}
                                                className={`rounded-lg border px-3 py-1.5 text-sm font-semibold tabular-nums transition ${
                                                    active
                                                        ? 'border-transparent bg-accent text-accent-foreground shadow-sm shadow-accent/25'
                                                        : 'border-zinc-200 text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5'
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
                                maxLength={120}
                                value={form.data.purpose}
                                onValueChange={(value) => form.setData('purpose', value)}
                                error={form.errors.purpose}
                                required
                            />
                        </div>
                    </Panel>

                    <Panel
                        title="Billing contact"
                        description="SSLCommerz needs these to process the payment. We don't store them."
                        icon={MapPinIcon}
                    >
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
                                    value={form.data.address}
                                    onValueChange={(value) => form.setData('address', value)}
                                    error={form.errors.address}
                                    required
                                />
                            </div>
                        </div>
                    </Panel>
                </div>

                <div className="flex flex-col gap-6 lg:sticky lg:top-20">
                    <div className="surface animate-fade-up overflow-hidden">
                        <div className="relative overflow-hidden bg-zinc-950 px-6 py-6 text-white">
                            <div className="bg-grid pointer-events-none absolute inset-0 opacity-30" />
                            <div className="pointer-events-none absolute -top-16 -right-10 size-48 rounded-full bg-accent/40 blur-3xl" />
                            <div className="relative">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                                        You pay
                                    </span>
                                    {sandbox && (
                                        <Badge size="sm" color="amber">
                                            Sandbox
                                        </Badge>
                                    )}
                                </div>
                                <div className="mt-2 text-4xl font-bold tracking-tight tabular-nums">
                                    {paisa !== null ? formatTaka(paisa) : '৳0.00'}
                                </div>
                                <div className="mt-1 truncate text-sm text-zinc-400">
                                    {form.data.purpose || 'Enter what this payment is for'}
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col gap-4 p-6">
                            {METHODS.map((method) => (
                                <div key={method.group}>
                                    <div className="mb-2 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
                                        {method.group}
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {method.items.map((item) => (
                                            <span
                                                key={item}
                                                className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 text-xs font-medium text-zinc-700 dark:border-white/8 dark:bg-white/4 dark:text-zinc-300"
                                            >
                                                {item}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            ))}

                            <Button
                                type="submit"
                                variant="primary"
                                icon={LockClosedIcon}
                                loading={form.processing}
                                disabled={!configured || !inRange || form.data.purpose.trim() === ''}
                                className="mt-2 h-12 w-full text-base"
                            >
                                {paisa !== null && inRange ? `Pay ${formatTaka(paisa)}` : 'Pay securely'}
                            </Button>

                            <p className="text-center text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                                You'll be taken to SSLCommerz's secure checkout to finish paying.
                            </p>
                        </div>
                    </div>

                    <div className="surface animate-fade-up flex flex-col gap-3 p-5 text-sm">
                        <div className="flex items-start gap-3">
                            <ShieldCheckIcon className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            <div>
                                <div className="font-semibold text-zinc-900 dark:text-white">
                                    PCI-DSS certified checkout
                                </div>
                                <div className="mt-0.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                                    Card and wallet details are entered on SSLCommerz's page and never reach this site.
                                </div>
                            </div>
                        </div>
                        <div className="flex items-start gap-3">
                            <BuildingLibraryIcon className="mt-0.5 size-5 shrink-0 text-accent-content" />
                            <div>
                                <div className="font-semibold text-zinc-900 dark:text-white">
                                    Verified with the bank
                                </div>
                                <div className="mt-0.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                                    Every payment is confirmed directly with SSLCommerz before it's marked as paid.
                                    Never share your PIN or OTP with anyone.
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </form>
        </AppLayout>
    );
}
