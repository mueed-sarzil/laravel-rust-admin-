import { Badge, Button } from '@fluxui-dev/react';
import {
    BanknotesIcon,
    CheckCircleIcon,
    ClockIcon,
    CreditCardIcon,
    ExclamationTriangleIcon,
    EyeIcon,
    PlusIcon,
} from '@fluxui-dev/react/icons';
import { Head, Link } from '@inertiajs/react';

import {
    AvatarInitials,
    DataTable,
    DataTableBody,
    DataTableHead,
    DataTableRow,
    DataTableTd,
    DataTableTh,
} from '@/components/DataTable';
import { EmptyState, PageHeader, StatCard } from '@/components/Page';
import { PaymentStatusBadge, formatTaka } from '@/components/PaymentStatus';
import AppLayout from '@/layouts/AppLayout';
import type { Paginated, Payment, PaymentStats } from '@/types/inertia';

function formatDate(iso: string): string {
    return new Date(iso).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });
}

export default function Index({
    payments,
    stats,
    can_manage,
}: {
    payments: Paginated<Payment>;
    stats: PaymentStats;
    can_manage: boolean;
}) {
    const newPaymentButton = (
        <Button variant="primary" icon={PlusIcon} href="/payments/create">
            New payment
        </Button>
    );

    return (
        <AppLayout>
            <Head title="Payments" />

            <PageHeader
                title="Payments"
                description={
                    can_manage
                        ? 'Every payment taken through SSLCommerz, across all users.'
                        : 'Your payments and receipts.'
                }
                icon={CreditCardIcon}
                breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Payments' }]}
                actions={newPaymentButton}
            />

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                    label="Total received"
                    value={formatTaka(stats.paid_total)}
                    hint="Successful payments"
                    icon={BanknotesIcon}
                    tone="emerald"
                />
                <StatCard label="Successful" value={stats.paid_count} icon={CheckCircleIcon} tone="accent" />
                <StatCard
                    label="Processing"
                    value={stats.pending_count}
                    hint="Waiting for the gateway"
                    icon={ClockIcon}
                    tone="sky"
                />
                <StatCard
                    label="Under review"
                    value={stats.on_hold_count}
                    hint="Flagged by SSLCommerz"
                    icon={ExclamationTriangleIcon}
                    tone="amber"
                />
            </div>

            <DataTable
                paginator={payments}
                isEmpty={payments.data.length === 0}
                header={
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-[15px] font-semibold text-zinc-900 dark:text-white">
                                {can_manage ? 'All transactions' : 'Your transactions'}
                            </h2>
                            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                                {payments.total === 0
                                    ? 'No payments yet'
                                    : `Showing ${payments.from ?? 0}–${payments.to ?? 0} of ${payments.total}`}
                            </p>
                        </div>
                        <Badge size="sm" color="zinc">
                            {payments.total} {payments.total === 1 ? 'payment' : 'payments'}
                        </Badge>
                    </div>
                }
                empty={
                    <EmptyState
                        icon={CreditCardIcon}
                        title="No payments yet"
                        description="Pay with a card, bKash, Nagad, Rocket, or internet banking through SSLCommerz."
                        action={newPaymentButton}
                    />
                }
            >
                <DataTableHead>
                    <DataTableTh>Payment</DataTableTh>
                    {can_manage && <DataTableTh>Customer</DataTableTh>}
                    <DataTableTh align="right">Amount</DataTableTh>
                    <DataTableTh>Method</DataTableTh>
                    <DataTableTh>Status</DataTableTh>
                    <DataTableTh>Date</DataTableTh>
                    <DataTableTh align="right">
                        <span className="sr-only">Actions</span>
                    </DataTableTh>
                </DataTableHead>
                <DataTableBody>
                    {payments.data.map((payment) => (
                        <DataTableRow key={payment.id}>
                            <DataTableTd className="max-w-sm min-w-56">
                                <Link
                                    href={`/payments/${payment.id}`}
                                    className="line-clamp-1 font-semibold text-zinc-900 transition hover:text-accent-content dark:text-white"
                                >
                                    {payment.purpose}
                                </Link>
                                <p className="mt-0.5 truncate font-mono text-[11px] text-zinc-400">{payment.tran_id}</p>
                            </DataTableTd>
                            {can_manage && (
                                <DataTableTd>
                                    <div className="flex items-center gap-2.5">
                                        <AvatarInitials
                                            name={payment.customer_name}
                                            src={payment.user?.avatar}
                                            size="sm"
                                        />
                                        <div className="min-w-0">
                                            <div className="truncate font-medium text-zinc-800 dark:text-zinc-200">
                                                {payment.customer_name}
                                            </div>
                                            <div className="truncate text-xs text-zinc-500">
                                                {payment.customer_email}
                                            </div>
                                        </div>
                                    </div>
                                </DataTableTd>
                            )}
                            <DataTableTd
                                align="right"
                                className="font-semibold whitespace-nowrap text-zinc-900 tabular-nums dark:text-white"
                            >
                                {formatTaka(payment.amount)}
                            </DataTableTd>
                            <DataTableTd className="text-xs whitespace-nowrap text-zinc-600 dark:text-zinc-400">
                                {payment.card_type ?? '—'}
                            </DataTableTd>
                            <DataTableTd>
                                <PaymentStatusBadge status={payment.status} />
                            </DataTableTd>
                            <DataTableTd className="text-xs whitespace-nowrap text-zinc-500 tabular-nums">
                                {formatDate(payment.created_at)}
                            </DataTableTd>
                            <DataTableTd align="right">
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    icon={EyeIcon}
                                    tooltip="View receipt"
                                    href={`/payments/${payment.id}`}
                                />
                            </DataTableTd>
                        </DataTableRow>
                    ))}
                </DataTableBody>
            </DataTable>
        </AppLayout>
    );
}
