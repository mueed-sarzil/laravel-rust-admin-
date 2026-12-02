import { Button } from '@fluxui-dev/react';
import { ArrowLeftIcon, ArrowPathIcon, PrinterIcon, ReceiptPercentIcon } from '@fluxui-dev/react/icons';
import { Head, router } from '@inertiajs/react';
import { type ReactNode, useEffect } from 'react';

import { PageHeader, Panel } from '@/components/Page';
import { PaymentStatusBadge, formatTaka, paymentStatusMeta } from '@/components/PaymentStatus';
import AppLayout from '@/layouts/AppLayout';
import type { Payment } from '@/types/inertia';

const POLL_SECONDS = 5;
const POLL_LIMIT = 12;

const heroes = {
    paid: {
        title: 'Payment successful',
        text: 'Thank you. Your payment was confirmed by SSLCommerz and a receipt was emailed to you.',
        ring: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
    },
    pending: {
        title: 'Confirming your payment',
        text: "We're waiting for SSLCommerz to confirm this payment. This page updates on its own; you don't need to pay again.",
        ring: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
    },
    on_hold: {
        title: 'Payment under review',
        text: 'Your payment was received but needs a quick manual check before it is confirmed. No action is needed from you.',
        ring: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
    },
    failed: {
        title: "Payment didn't go through",
        text: 'No money was taken. You can try again with the same or a different payment method.',
        ring: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
    },
    cancelled: {
        title: 'Payment cancelled',
        text: 'You cancelled this payment at checkout, so no money was taken.',
        ring: 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-300',
    },
} as const;

function formatDateTime(iso: string | null): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

function Row({ label, children, mono = false }: { label: string; children: ReactNode; mono?: boolean }) {
    return (
        <div className="flex items-start justify-between gap-6 py-3 text-sm">
            <dt className="shrink-0 text-zinc-500 dark:text-zinc-400">{label}</dt>
            <dd
                className={`min-w-0 text-right font-medium break-all text-zinc-900 dark:text-white ${mono ? 'font-mono text-xs' : ''}`}
            >
                {children}
            </dd>
        </div>
    );
}

export default function Show({ payment, can_manage }: { payment: Payment; can_manage: boolean }) {
    const hero = heroes[payment.status];
    const HeroIcon = paymentStatusMeta[payment.status].icon;
    const canRetry = payment.status === 'failed' || payment.status === 'cancelled';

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
            <Head title={`Payment ${payment.tran_id}`} />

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
                        {payment.status === 'paid' && (
                            <Button variant="outline" icon={PrinterIcon} onClick={() => window.print()}>
                                Print
                            </Button>
                        )}
                    </div>
                }
            />

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
                <div className="surface animate-fade-up overflow-hidden">
                    <div className="flex flex-col items-center px-6 pt-10 pb-8 text-center">
                        <div className={`flex size-16 items-center justify-center rounded-full ${hero.ring}`}>
                            <HeroIcon className={`size-9 ${payment.status === 'pending' ? 'animate-pulse' : ''}`} />
                        </div>
                        <h2 className="mt-5 text-xl font-bold text-zinc-900 dark:text-white">{hero.title}</h2>
                        <p className="mt-2 max-w-md text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
                            {hero.text}
                        </p>
                        <div className="mt-6 text-4xl font-bold tracking-tight text-zinc-900 tabular-nums dark:text-white">
                            {formatTaka(payment.amount)}
                        </div>
                        <div className="mt-2">
                            <PaymentStatusBadge status={payment.status} />
                        </div>

                        {payment.failure_reason && (
                            <p className="mt-4 rounded-lg bg-zinc-50 px-3 py-2 text-xs text-zinc-600 dark:bg-white/4 dark:text-zinc-300">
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

                    <dl className="divide-y divide-zinc-100 border-t border-zinc-100 px-6 dark:divide-white/6 dark:border-white/6">
                        <Row label="Payment for">{payment.purpose}</Row>
                        <Row label="Transaction ID" mono>
                            {payment.tran_id}
                        </Row>
                        <Row label="Paid with">{payment.card_type ?? '—'}</Row>
                        <Row label="Bank reference" mono>
                            {payment.bank_tran_id ?? '—'}
                        </Row>
                        <Row label="Started">{formatDateTime(payment.created_at)}</Row>
                        <Row label="Confirmed">{formatDateTime(payment.paid_at)}</Row>
                    </dl>
                </div>

                <div className="flex flex-col gap-6">
                    <Panel title="Billed to" padded>
                        <div className="text-sm">
                            <div className="font-semibold text-zinc-900 dark:text-white">{payment.customer_name}</div>
                            <div className="mt-0.5 text-zinc-500 dark:text-zinc-400">{payment.customer_email}</div>
                        </div>
                    </Panel>

                    {can_manage && (
                        <Panel title="Gateway details" description="Visible to payment managers only.">
                            <dl className="-my-3 divide-y divide-zinc-100 dark:divide-white/6">
                                <Row label="Validation ID" mono>
                                    {payment.val_id ?? '—'}
                                </Row>
                                <Row label="Net after fees">
                                    {payment.store_amount !== null ? formatTaka(payment.store_amount) : '—'}
                                </Row>
                                <Row label="Risk">
                                    {payment.risk_title ?? '—'}
                                    {payment.risk_level === '1' && ' (high)'}
                                </Row>
                            </dl>
                        </Panel>
                    )}

                    <p className="text-xs leading-relaxed text-zinc-500 print:hidden dark:text-zinc-400">
                        Questions about this payment? Quote the transaction ID above. We will never ask for your card
                        number, PIN or OTP.
                    </p>
                </div>
            </div>
        </AppLayout>
    );
}
