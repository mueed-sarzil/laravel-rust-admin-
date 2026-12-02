import { Badge } from '@fluxui-dev/react';
import {
    CheckCircleIcon,
    ClockIcon,
    ExclamationTriangleIcon,
    NoSymbolIcon,
    XCircleIcon,
} from '@fluxui-dev/react/icons';

import type { PaymentStatus } from '@/types/inertia';

const takaFormatter = new Intl.NumberFormat('en-BD', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Formats paisa as taka, such as 150050 → "৳1,500.50". */
export function formatTaka(paisa: number): string {
    return `৳${takaFormatter.format(paisa / 100)}`;
}

export const paymentStatusMeta = {
    paid: { label: 'Paid', color: 'emerald', icon: CheckCircleIcon },
    pending: { label: 'Processing', color: 'sky', icon: ClockIcon },
    on_hold: { label: 'Under review', color: 'amber', icon: ExclamationTriangleIcon },
    failed: { label: 'Failed', color: 'rose', icon: XCircleIcon },
    cancelled: { label: 'Cancelled', color: 'zinc', icon: NoSymbolIcon },
} as const;

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
    const meta = paymentStatusMeta[status];

    return (
        <Badge size="sm" icon={meta.icon} color={meta.color}>
            {meta.label}
        </Badge>
    );
}
