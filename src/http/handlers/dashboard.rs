use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use serde_json::json;

use std::collections::BTreeMap;

use laravel::db::Builder;
use laravel::prelude::*;
use laravel::time::ToSpan;
use serde_json::Value;

use crate::models::{Payment, PaymentPolicy, PaymentStatus, Permission, Post, PostStatus, Role, User};

const REVENUE_DAYS: i64 = 14;

#[laravel::auth::page(home)]
pub async fn show(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let total_posts = Post::query().count().await?;
    let published_posts = Post::query()
        .filter(Post::status.eq(PostStatus::Published))
        .count()
        .await?;
    let draft_posts = total_posts - published_posts;
    let publish_rate = if total_posts > 0 {
        (published_posts * 100) / total_posts
    } else {
        0
    };

    let total_users = User::query().count().await?;
    let total_roles = Role::query().count().await?;
    let total_permissions = Permission::query().count().await?;

    let can_edit_any = user.can_perform("posts.edit_any").await?;
    let mut recent_query = Post::query()
        .with(Post::user)
        .order_by(Post::created_at.desc())
        .order_by(Post::id.desc())
        .limit(6);

    if !can_edit_any {
        recent_query = recent_query.filter(Post::status.eq(PostStatus::Published) | Post::user_id.eq(user.id));
    }

    let recent_posts = recent_query.get().await?;

    let authors = User::query()
        .with_count(User::posts)
        .order_by(User::name.asc())
        .get()
        .await?;

    let role_breakdown = Role::query()
        .with_count(Role::users)
        .with_count(Role::permissions)
        .order_by(Role::name.asc())
        .get()
        .await?;

    Ok(inertia::render(
        "Dashboard",
        props! {
            stats => json!({
                "total_posts": total_posts,
                "published_posts": published_posts,
                "draft_posts": draft_posts,
                "publish_rate": publish_rate,
                "total_users": total_users,
                "total_roles": total_roles,
                "total_permissions": total_permissions,
            }),
            recent_posts,
            authors,
            role_breakdown,
            payments => payment_summary(&user).await?,
        },
    ))
}

/// Payment figures for the dashboard: everyone's for payment managers, otherwise the user's own.
async fn payment_summary(user: &User) -> laravel::Result<Value> {
    let can_manage = user.can(PaymentPolicy::view_any, ()).await?;
    let scoped = || -> Builder<Payment> {
        let query = Payment::query();
        if can_manage {
            query
        } else {
            query.filter(Payment::user_id.eq(user.id))
        }
    };
    let paid = || scoped().filter(Payment::status.eq(PaymentStatus::Paid));

    let month_start = laravel::now()
        .in_tz("Asia/Dhaka")?
        .first_of_month()?
        .start_of_day()?
        .timestamp();
    let window_start = laravel::now()
        .in_tz("Asia/Dhaka")?
        .start_of_day()?
        .timestamp()
        .minus((REVENUE_DAYS - 1).days());

    // Bucket the last 14 days of paid payments by Bangladesh calendar day.
    let mut daily: BTreeMap<String, i64> = (0..REVENUE_DAYS)
        .map(|offset| {
            let day = window_start
                .plus(offset.days())
                .in_tz("Asia/Dhaka")
                .map(|day| day.format("%Y-%m-%d"));
            (day.unwrap_or_default(), 0)
        })
        .collect();
    let mut methods: BTreeMap<String, (i64, i64)> = BTreeMap::new();

    for payment in paid().filter(Payment::paid_at.ge(window_start)).get().await? {
        if let Some(paid_at) = payment.paid_at {
            *daily
                .entry(paid_at.in_tz("Asia/Dhaka")?.format("%Y-%m-%d"))
                .or_default() += payment.amount;
        }
        // "BKASH-BKash" and "VISA-Dutch Bangla" read best by their first part.
        let method = payment
            .card_type
            .as_deref()
            .and_then(|kind| kind.split('-').next())
            .filter(|kind| !kind.is_empty())
            .unwrap_or("Other")
            .to_uppercase();
        let entry = methods.entry(method).or_default();
        entry.0 += 1;
        entry.1 += payment.amount;
    }

    let mut methods: Vec<_> = methods.into_iter().collect();
    methods.sort_by_key(|(_, (_, amount))| std::cmp::Reverse(*amount));

    let recent = scoped()
        .with(Payment::user)
        .order_by(Payment::created_at.desc())
        .order_by(Payment::id.desc())
        .limit(5)
        .get()
        .await?;

    Ok(json!({
        "can_manage": can_manage,
        "total_received": paid().sum(Payment::amount).await?.unwrap_or(0),
        "month_received": paid().filter(Payment::paid_at.ge(month_start)).sum(Payment::amount).await?.unwrap_or(0),
        "paid_count": paid().count().await?,
        "pending_count": scoped().filter(Payment::status.eq(PaymentStatus::Pending)).count().await?,
        "on_hold_count": scoped().filter(Payment::status.eq(PaymentStatus::OnHold)).count().await?,
        "failed_count": scoped()
            .filter(Payment::status.eq(PaymentStatus::Failed) | Payment::status.eq(PaymentStatus::Cancelled))
            .count()
            .await?,
        "daily": daily.into_iter().map(|(date, amount)| json!({ "date": date, "amount": amount })).collect::<Vec<_>>(),
        "methods": methods
            .into_iter()
            .take(5)
            .map(|(name, (count, amount))| json!({ "name": name, "count": count, "amount": amount }))
            .collect::<Vec<_>>(),
        "recent": recent,
    }))
}
