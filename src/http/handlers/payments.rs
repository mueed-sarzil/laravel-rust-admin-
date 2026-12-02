use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;
use laravel::rate_limit::{self, Limit};
use laravel::validation::invalid;
use serde_json::json;

use crate::actions::sslcommerz::{self, Customer};
use crate::models::payment::{CURRENCY, MAX_AMOUNT, MIN_AMOUNT, format_amount, parse_amount};
use crate::models::{Payment, PaymentPolicy, PaymentStatus, User};

#[laravel::input]
#[validate(authenticated)]
pub struct StorePayment {
    #[validate(required, regex(r"\A[0-9]{1,6}(\.[0-9]{1,2})?\z"))]
    pub amount: String,
    #[validate(required, max_length(120))]
    pub purpose: String,
    /// A Bangladeshi mobile number, which SSLCommerz requires and uses for wallet payments.
    #[validate(required, regex(r"\A(\+?88)?01[3-9][0-9]{8}\z"))]
    pub phone: String,
    #[validate(required, max_length(200))]
    pub address: String,
    #[validate(required, max_length(60))]
    pub city: String,
}

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let can_manage = user.can(PaymentPolicy::view_any, ()).await?;
    let mut query = Payment::query()
        .with(Payment::user)
        .order_by(Payment::created_at.desc())
        .order_by(Payment::id.desc());

    if !can_manage {
        query = query.filter(Payment::user_id.eq(user.id));
    }

    let payments = query.paginate(15).await?;
    let scope = |status| {
        let query = Payment::query().filter(Payment::status.eq(status));
        if can_manage {
            query
        } else {
            query.filter(Payment::user_id.eq(user.id))
        }
    };

    let stats = json!({
        "paid_total": scope(PaymentStatus::Paid).sum(Payment::amount).await?.unwrap_or(0),
        "paid_count": scope(PaymentStatus::Paid).count().await?,
        "pending_count": scope(PaymentStatus::Pending).count().await?,
        "on_hold_count": scope(PaymentStatus::OnHold).count().await?,
    });

    Ok(inertia::render(
        "Payments/Index",
        props! { payments, stats, can_manage },
    ))
}

pub async fn create(Authenticated(_user): Authenticated<User>) -> Page {
    inertia::render(
        "Payments/Create",
        props! {
            configured => sslcommerz::is_configured(),
            sandbox => sslcommerz::is_sandbox(),
            min_amount => MIN_AMOUNT / 100,
            max_amount => MAX_AMOUNT / 100,
        },
    )
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<StorePayment>,
) -> laravel::Result<Response> {
    let Some(amount) = parse_amount(&input.amount) else {
        invalid!(amount => "Enter an amount such as 1500 or 1500.50.");
    };

    if !(MIN_AMOUNT..=MAX_AMOUNT).contains(&amount) {
        invalid!(amount => format!(
            "Enter an amount between ৳{} and ৳{}.",
            MIN_AMOUNT / 100,
            MAX_AMOUNT / 100
        ));
    }

    if !sslcommerz::is_configured() {
        invalid!(amount => "Online payments aren't set up yet. Please contact an administrator.");
    }

    let limit = Limit::per_minute(5);
    let key = format!("payments:{}", user.id);
    rate_limit::attempt(&key, limit).await??;

    let payment = create!(Payment {
        user: &user,
        tran_id: Payment::new_tran_id(),
        customer_name: user.name.clone(),
        customer_email: user.email.clone(),
        purpose: input.purpose.trim().to_string(),
        amount,
        currency: CURRENCY,
        status: PaymentStatus::Pending,
    })
    .await?;

    let customer = Customer {
        phone: input.phone,
        address: input.address.trim().to_string(),
        city: input.city.trim().to_string(),
    };

    match sslcommerz::start_checkout(&payment, &customer).await {
        Ok(Ok(gateway_url)) => Ok(inertia::location(gateway_url).into_response()),
        Ok(Err(reason)) => {
            crate::actions::payments::close(payment, PaymentStatus::Failed, Some(reason)).await?;
            invalid!(amount => "We couldn't reach the payment gateway. Please try again in a moment.");
        }
        Err(error) => {
            tracing::error!(%error, "couldn't open an SSLCommerz checkout session");
            crate::actions::payments::close(payment, PaymentStatus::Failed, Some("Gateway unavailable".to_string()))
                .await?;
            invalid!(amount => "We couldn't reach the payment gateway. Please try again in a moment.");
        }
    }
}

pub async fn show(Authenticated(user): Authenticated<User>, payment: Payment) -> laravel::Result<Page> {
    user.authorize(PaymentPolicy::view, &payment).await?;

    let can_manage = user.can(PaymentPolicy::view_any, ()).await?;
    let amount = format_amount(payment.amount);

    Ok(inertia::render("Payments/Show", props! { payment, amount, can_manage }))
}
