import { Button } from '@fluxui-dev/react';
import {
    ArrowLeftIcon,
    ArrowPathIcon,
    BanknotesIcon,
    BuildingLibraryIcon,
    CalendarDaysIcon,
    CheckCircleIcon,
    ClipboardDocumentCheckIcon,
    ClipboardDocumentIcon,
    CreditCardIcon,
    DocumentTextIcon,
    EnvelopeIcon,
    FingerPrintIcon,
    HashtagIcon,
    LockClosedIcon,
    PaperAirplaneIcon,
    PlusIcon,
    PrinterIcon,
    QuestionMarkCircleIcon,
    ReceiptPercentIcon,
    ShieldCheckIcon,
    ShieldExclamationIcon,
    UserCircleIcon,
} from '@fluxui-dev/react/icons';
import { Head, router } from '@inertiajs/react';
import { type ComponentType, type ReactNode, type SVGProps, useEffect, useState } from 'react';

import { AvatarInitials } from '@/components/DataTable';
import { PageHeader } from '@/components/Page';
import { PaymentStatusBadge, formatTaka, paymentStatusMeta } from '@/components/PaymentStatus';
import AppLayout from '@/layouts/AppLayout';
import type { Payment, PaymentStatus } from '@/types/inertia';

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

const POLL_SECONDS = 5;
const POLL_LIMIT = 12;

const heroes: Record<PaymentStatus, { title: string; text: string; ring: string; glow: string }> = {
    paid: {
        title: 'Payment successful',
        text: 'Thank you. SSLCommerz confirmed your payment, and a receipt was emailed to you.',
        ring: 'bg-emerald-500 text-white shadow-emerald-500/30',
        glow: 'from-emerald-500/15',
    },
    pending: {
        title: 'Confirming your payment',
        text: "We're waiting for SSLCommerz to confirm this payment. This page updates on its own, so there's no need to pay again.",
        ring: 'bg-sky-500 text-white shadow-sky-500/30',
        glow: 'from-sky-500/15',
    },
    on_hold: {
        title: 'Payment under review',
        text: 'We received your payment, but it needs a quick manual check before it is confirmed. You don’t need to do anything.',
        ring: 'bg-amber-500 text-white shadow-amber-500/30',
        glow: 'from-amber-500/15',
    },
    failed: {
        title: "Payment didn't go through",
        text: 'No money was taken. You can try again with the same or a different payment method.',
        ring: 'bg-rose-500 text-white shadow-rose-500/30',
        glow: 'from-rose-500/15',
    },
    cancelled: {
        title: 'Payment cancelled',
        text: 'You cancelled this payment at checkout, so no money was taken.',
        ring: 'bg-zinc-500 text-white shadow-zinc-500/30',
        glow: 'from-zinc-500/15',
    },
};

type StepState = 'done' | 'current' | 'warning' | 'failed' | 'upcoming';

function timeline(payment: Payment): { icon: IconComponent; title: string; text: string; state: StepState }[] {
    const settled = payment.status === 'paid' || payment.status === 'on_hold';
    const closed = payment.status === 'failed' || payment.status === 'cancelled';

    return [
        { icon: PaperAirplaneIcon, title: 'Payment started', text: formatDateTime(payment.created_at), state: 'done' },
        {
            icon: LockClosedIcon,
            title: closed
                ? payment.status === 'cancelled'
                    ? 'Cancelled at checkout'
                    : 'Payment declined'
                : 'Paid on SSLCommerz',
            text: settled
                ? (payment.card_type ?? 'Secure checkout')
                : closed
                  ? 'No money was taken'
                  : 'Waiting for the gateway',
            state: settled ? 'done' : closed ? 'failed' : 'current',
        },
        {
            icon: ShieldCheckIcon,
            title: payment.status === 'on_hold' ? 'Under review' : 'Confirmed',
            text:
                payment.status === 'paid'
                    ? formatDateTime(payment.paid_at)
                    : payment.status === 'on_hold'
                      ? 'Being checked manually'
                      : closed
                        ? 'Not applicable'
                        : 'Verified with SSLCommerz',
            state: payment.status === 'paid' ? 'done' : payment.status === 'on_hold' ? 'warning' : 'upcoming',
        },
    ];
}

const stepStyles: Record<StepState, string> = {
    done: 'bg-emerald-500 text-white shadow-md shadow-emerald-500/25',
    current: 'bg-sky-500 text-white shadow-md shadow-sky-500/25 animate-pulse',
    warning: 'bg-amber-500 text-white shadow-md shadow-amber-500/25',
    failed: 'bg-rose-500 text-white shadow-md shadow-rose-500/25',
    upcoming: 'bg-zinc-100 text-zinc-400 dark:bg-white/6 dark:text-zinc-500',
};

function formatDateTime(iso: string | null): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

function DetailRow({
    icon: Icon,
    label,
    children,
    mono = false,
}: {
    icon: IconComponent;
    label: string;
    children: ReactNode;
    mono?: boolean;
}) {
    return (
        <div className="flex items-center gap-4 py-3.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500 dark:bg-white/6 dark:text-zinc-400">
                <Icon className="size-[18px]" />
            </span>
            <dt className="flex-1 text-sm whitespace-nowrap text-zinc-500 dark:text-zinc-400">{label}</dt>
            <dd
                className={`min-w-0 text-right font-medium break-all text-zinc-900 dark:text-white ${mono ? 'font-mono text-xs' : 'text-sm'}`}
            >
                {children}
            </dd>
        </div>
    );
}

function SideCard({ icon: Icon, title, children }: { icon: IconComponent; title: string; children: ReactNode }) {
    return (
        <section className="surface animate-fade-up overflow-hidden">
            <header className="flex items-center gap-2.5 border-b border-zinc-100 px-5 py-3.5 dark:border-white/6">
                <Icon className="size-[18px] text-accent-content" />
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">{title}</h3>
            </header>
            <div className="p-5">{children}</div>
        </section>
    );
}

function CopyButton({ value }: { value: string }) {
    const [copied, setCopied] = useState(false);

    async function copy() {
        try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            // Clipboard access can be blocked (for example on plain HTTP); the ID stays selectable.
        }
    }

    const Icon = copied ? ClipboardDocumentCheckIcon : ClipboardDocumentIcon;

    return (
        <button
            type="button"
            onClick={copy}
            aria-label={copied ? 'Copied' : 'Copy transaction ID'}
            title={copied ? 'Copied' : 'Copy'}
            className={`ml-2 inline-flex size-7 items-center justify-center rounded-md align-middle transition print:hidden ${
                copied
                    ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/12 dark:text-emerald-400'
                    : 'text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-white/8 dark:hover:text-zinc-200'
            }`}
        >
            <Icon className="size-4" />
        </button>
    );
}

export default function Show({ payment, can_manage }: { payment: Payment; can_manage: boolean }) {
    const hero = heroes[payment.status];
    const HeroIcon = paymentStatusMeta[payment.status].icon;
    const canRetry = payment.status === 'failed' || payment.status === 'cancelled';
    const succeeded = payment.status === 'paid';

    // While the gateway hasn't confirmed yet, check back for a minute instead of making the customer refresh.
    useEffect(() => {
        if (payment.status !== 'pending') return;
        let polls = 0;
        const timer = window.setInterval(() => {
            polls += 1;
            if (polls > POLL_LIMIT) {
                window.clearInterval(timer);
                return;
            }
            router.reload({ only: ['payment'] });
        }, POLL_SECONDS * 1000);
        return () => window.clearInterval(timer);
    }, [payment.status]);

    return (
        <AppLayout>
            <Head title={`Receipt ${payment.tran_id}`} />

            <PageHeader
                title="Payment receipt"
                description={payment.purpose}
                icon={ReceiptPercentIcon}
                breadcrumbs={[
                    { label: 'Dashboard', href: '/dashboard' },
                    { label: 'Payments', href: '/payments' },
                    { label: payment.tran_id },
                ]}
                actions={
                    <div className="flex flex-wrap gap-2 print:hidden">
                        <Button variant="ghost" icon={ArrowLeftIcon} href="/payments">
                            All payments
                        </Button>
                        {succeeded && (
                            <Button variant="outline" icon={PrinterIcon} onClick={() => window.print()}>
                                Print receipt
                            </Button>
                        )}
                        <Button variant="primary" icon={PlusIcon} href="/payments/create">
                            New payment
                        </Button>
                    </div>
                }
            />

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
                <div className="flex flex-col gap-6">
                    <section className="surface animate-fade-up relative overflow-hidden">
                        <div
                            className={`pointer-events-none absolute inset-x-0 top-0 h-56 bg-gradient-to-b ${hero.glow} to-transparent`}
                        />
                        <div className="bg-grid pointer-events-none absolute inset-x-0 top-0 h-56 opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent)]" />

                        <div className="relative flex flex-col items-center px-6 pt-10 pb-8 text-center">
                            <div
                                className={`flex size-[72px] items-center justify-center rounded-full shadow-xl ring-8 ring-white dark:ring-zinc-900 ${hero.ring}`}
                            >
                                <HeroIcon
                                    className={`size-10 ${payment.status === 'pending' ? 'animate-pulse' : ''}`}
                                />
                            </div>
                            <h2 className="mt-5 text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
                                {hero.title}
                            </h2>
                            <p className="mt-2 max-w-md text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
                                {hero.text}
                            </p>

                            <div className="mt-7 text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                                {succeeded ? 'Amount paid' : 'Amount'}
                            </div>
                            <div className="mt-1 text-5xl font-bold tracking-tight text-zinc-900 tabular-nums dark:text-white">
                                {formatTaka(payment.amount)}
                            </div>
                            <div className="mt-3">
                                <PaymentStatusBadge status={payment.status} />
                            </div>

                            {payment.failure_reason && (
                                <p className="mt-4 flex items-center gap-2 rounded-lg bg-zinc-50 px-3 py-2 text-xs text-zinc-600 dark:bg-white/4 dark:text-zinc-300">
                                    <QuestionMarkCircleIcon className="size-4 shrink-0" />
                                    {payment.failure_reason}
                                </p>
                            )}

                            {canRetry && (
                                <Button
                                    variant="primary"
                                    icon={ArrowPathIcon}
                                    href="/payments/create"
                                    className="mt-6 print:hidden"
                                >
                                    Try again
                                </Button>
                            )}
                        </div>

                        <ol className="relative grid border-t border-zinc-100 px-6 py-6 sm:grid-cols-3 dark:border-white/6">
                            {timeline(payment).map((step, index, steps) => (
                                <li
                                    key={step.title}
                                    className="relative flex gap-3 pb-5 sm:flex-col sm:items-center sm:pb-0 sm:text-center"
                                >
                                    {index < steps.length - 1 && (
                                        <span
                                            aria-hidden
                                            className={`absolute top-10 left-[19px] h-[calc(100%-2.5rem)] w-0.5 sm:top-5 sm:left-[calc(50%+1.5rem)] sm:h-0.5 sm:w-[calc(100%-3rem)] ${
                                                step.state === 'done'
                                                    ? 'bg-emerald-400/60'
                                                    : 'bg-zinc-200 dark:bg-white/10'
                                            }`}
                                        />
                                    )}
                                    <span
                                        className={`relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full ${stepStyles[step.state]}`}
                                    >
                                        {step.state === 'done' ? (
                                            <CheckCircleIcon className="size-5" />
                                        ) : (
                                            <step.icon className="size-5" />
                                        )}
                                    </span>
                                    <span className="min-w-0 sm:mt-2.5">
                                        <span className="block text-sm font-semibold text-zinc-900 dark:text-white">
                                            {step.title}
                                        </span>
                                        <span className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400">
                                            {step.text}
                                        </span>
                                    </span>
                                </li>
                            ))}
                        </ol>
                    </section>

                    <section className="surface animate-fade-up overflow-hidden">
                        <header className="flex items-center justify-between gap-3 border-b border-zinc-100 px-6 py-4 dark:border-white/6">
                            <div className="flex items-center gap-2.5">
                                <DocumentTextIcon className="size-5 text-accent-content" />
                                <h3 className="text-[15px] font-semibold text-zinc-900 dark:text-white">
                                    Transaction details
                                </h3>
                            </div>
                            <PaymentStatusBadge status={payment.status} />
                        </header>
                        <dl className="divide-y divide-zinc-100 px-6 dark:divide-white/6">
                            <DetailRow icon={DocumentTextIcon} label="Payment for">
                                {payment.purpose}
                            </DetailRow>
                            <DetailRow icon={HashtagIcon} label="Transaction ID" mono>
                                {payment.tran_id}
                                <CopyButton value={payment.tran_id} />
                            </DetailRow>
                            <DetailRow icon={CreditCardIcon} label="Paid with">
                                {payment.card_type ?? '—'}
                            </DetailRow>
                            <DetailRow icon={BuildingLibraryIcon} label="Bank reference" mono>
                                {payment.bank_tran_id ?? '—'}
                            </DetailRow>
                            <DetailRow icon={CalendarDaysIcon} label="Started">
                                {formatDateTime(payment.created_at)}
                            </DetailRow>
                            <DetailRow icon={CheckCircleIcon} label="Confirmed">
                                {formatDateTime(payment.paid_at)}
                            </DetailRow>
                        </dl>
                    </section>
                </div>

                <aside className="flex flex-col gap-5 lg:sticky lg:top-20">
                    <SideCard icon={BanknotesIcon} title="Amount">
                        <div className="flex flex-col gap-2.5 text-sm">
                            <div className="flex justify-between">
                                <span className="text-zinc-500 dark:text-zinc-400">Subtotal</span>
                                <span className="font-medium text-zinc-900 tabular-nums dark:text-white">
                                    {formatTaka(payment.amount)}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-zinc-500 dark:text-zinc-400">Gateway fee</span>
                                <span className="font-medium text-emerald-600 dark:text-emerald-400">
                                    No extra charge
                                </span>
                            </div>
                            <div className="my-1 border-t border-dashed border-zinc-200 dark:border-white/10" />
                            <div className="flex items-baseline justify-between">
                                <span className="font-semibold text-zinc-900 dark:text-white">
                                    {succeeded ? 'Total paid' : 'Total'}
                                </span>
                                <span className="text-xl font-bold text-zinc-900 tabular-nums dark:text-white">
                                    {formatTaka(payment.amount)}
                                </span>
                            </div>
                            <div className="text-right text-[11px] text-zinc-400">{payment.currency}</div>
                        </div>
                    </SideCard>

                    <SideCard icon={UserCircleIcon} title="Billed to">
                        <div className="flex items-center gap-3">
                            <AvatarInitials name={payment.customer_name} src={payment.user?.avatar} size="md" />
                            <div className="min-w-0">
                                <div className="truncate text-sm font-semibold text-zinc-900 dark:text-white">
                                    {payment.customer_name}
                                </div>
                                <div className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
                                    <EnvelopeIcon className="size-3.5 shrink-0" />
                                    {payment.customer_email}
                                </div>
                            </div>
                        </div>
                    </SideCard>

                    {can_manage && (
                        <SideCard icon={ShieldCheckIcon} title="Gateway details">
                            <dl className="-my-3.5 divide-y divide-zinc-100 dark:divide-white/6">
                                <DetailRow icon={FingerPrintIcon} label="Validation ID" mono>
                                    {payment.val_id ?? '—'}
                                </DetailRow>
                                <DetailRow icon={BanknotesIcon} label="Net after fees">
                                    {payment.store_amount !== null ? formatTaka(payment.store_amount) : '—'}
                                </DetailRow>
                                <DetailRow
                                    icon={payment.risk_level === '1' ? ShieldExclamationIcon : ShieldCheckIcon}
                                    label="Risk"
                                >
                                    <span
                                        className={
                                            payment.risk_level === '1'
                                                ? 'text-rose-600 dark:text-rose-400'
                                                : 'text-emerald-600 dark:text-emerald-400'
                                        }
                                    >
                                        {payment.risk_title ?? '—'}
                                    </span>
                                </DetailRow>
                            </dl>
                            <p className="mt-4 text-[11px] text-zinc-400">Visible to payment managers only.</p>
                        </SideCard>
                    )}

                    <div className="surface animate-fade-up flex items-start gap-3 p-5 print:hidden">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-content">
                            <QuestionMarkCircleIcon className="size-5" />
                        </span>
                        <div className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                            <div className="text-sm font-semibold text-zinc-900 dark:text-white">Need help?</div>
                            Quote the transaction ID when you contact us. We'll never ask for your card number, PIN or
                            OTP.
                        </div>
                    </div>

                    <div className="flex items-center justify-center gap-1.5 text-xs text-zinc-400">
                        <LockClosedIcon className="size-3.5" />
                        Processed securely by{' '}
                        <span className="font-semibold text-zinc-600 dark:text-zinc-300">SSLCommerz</span>
                    </div>
                </aside>
            </div>
        </AppLayout>
    );
}
