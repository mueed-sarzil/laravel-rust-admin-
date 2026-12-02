import type { PaginatorLink, ToastVariant } from '@fluxui-dev/react';
import '@inertiajs/core';

export interface ToastPayload {
    heading?: string;
    text: string;
    variant?: ToastVariant;
}

export interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    prev_page_url: string | null;
    next_page_url: string | null;
    first_page_url?: string | null;
    last_page_url?: string | null;
    path?: string | null;
    links?: PaginatorLink[];
}

export interface Permission {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    roles_count?: number;
    created_at: string;
    updated_at: string;
}

export interface Role {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    permissions?: Permission[];
    users_count?: number;
    permissions_count?: number;
    created_at: string;
    updated_at: string;
}

export interface User {
    id: number;
    name: string;
    email: string;
    avatar: string | null;
    email_verified_at: string | null;
    roles?: Role[];
    posts_count?: number;
    created_at: string;
    updated_at: string;
}

export type PostStatus = 'draft' | 'published';

export interface Post {
    id: number;
    user_id: number;
    title: string;
    slug: string;
    excerpt: string | null;
    body: string;
    status: PostStatus;
    published_at: string | null;
    created_at: string;
    updated_at: string;
    user?: User;
}

export interface AppNotification {
    id: number;
    user_id: number;
    title: string;
    message: string;
    kind: string;
    action_url: string | null;
    read_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface AppSettings {
    site_name: string;
    logo_url: string | null;
    sidebar_color: string;
    password_expiry_enabled: boolean;
    password_expiry_days: number;
    two_factor_enabled: boolean;
    trusted_device_days: number;
}

export interface TrustedDevice {
    id: number;
    user_id: number;
    name: string;
    ip_address: string | null;
    last_used_at: string | null;
    expires_at: string;
    created_at: string;
    updated_at: string;
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            settings: AppSettings;
            notifications: AppNotification[];
            unread_notifications_count: number;
            auth: {
                user: User | null;
                roles: string[];
                permissions: string[];
            };
            status: string | null;
        };
    }
}

export type PaymentStatus = 'pending' | 'paid' | 'on_hold' | 'failed' | 'cancelled';

export interface Payment {
    id: number;
    user_id: number | null;
    tran_id: string;
    customer_name: string;
    customer_email: string;
    purpose: string;
    /** In paisa: 150050 is ৳1,500.50. */
    amount: number;
    currency: string;
    status: PaymentStatus;
    val_id: string | null;
    bank_tran_id: string | null;
    card_type: string | null;
    store_amount: number | null;
    risk_level: string | null;
    risk_title: string | null;
    failure_reason: string | null;
    paid_at: string | null;
    created_at: string;
    updated_at: string;
    user?: User | null;
}

export interface PaymentStats {
    paid_total: number;
    paid_count: number;
    pending_count: number;
    on_hold_count: number;
}
