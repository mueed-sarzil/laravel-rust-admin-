use laravel::mail;
use laravel::model::{create, update};
use laravel::prelude::*;

use crate::actions::sslcommerz::{self, Validation};
use crate::mail::PaymentReceiptEmail;
use crate::models::payment::format_amount;
use crate::models::{Notification, Payment, PaymentStatus, Setting, User};

/// Settles a payment from SSLCommerz's own record of it. Safe to call more than once,
/// since the customer's return, the IPN, and reconciliation can all arrive for the same payment.
pub async fn settle(mut payment: Payment, validation: &Validation) -> laravel::Result<Payment> {
    if payment.status == PaymentStatus::Paid || !validation.is_valid() {
        return Ok(payment);
    }

    let mismatch = validation.tran_id != payment.tran_id
        || validation.currency != payment.currency
        || validation.amount != Some(payment.amount);

    // SSLCommerz marks risky payments with risk_level 1 and recommends holding them for review.
    let risky = validation.risk_level.as_deref() == Some("1");

    let (status, reason) = if mismatch {
        tracing::error!(
            tran_id = payment.tran_id,
            "SSLCommerz's record doesn't match the payment; holding it for review"
        );
        (
            PaymentStatus::OnHold,
            Some("The amount or currency didn't match the order.".to_string()),
        )
    } else if risky {
        (PaymentStatus::OnHold, validation.risk_title.clone())
    } else {
        (PaymentStatus::Paid, None)
    };

    if payment.status == status {
        return Ok(payment);
    }

    update!(payment {
        status,
        val_id: Some(validation.val_id.clone()),
        bank_tran_id: validation.bank_tran_id.clone(),
        card_type: validation.card_type.clone(),
        store_amount: validation.store_amount,
        risk_level: validation.risk_level.clone(),
        risk_title: validation.risk_title.clone(),
        failure_reason: reason,
        paid_at: Some(laravel::now()),
    })
    .await?;

    if status == PaymentStatus::Paid {
        notify_paid(&payment).await?;
    }

    Ok(payment)
}

/// Settles a payment from the `val_id` SSLCommerz sent us, checking it with the Validation API first.
pub async fn settle_with_val_id(payment: Payment, val_id: &str) -> laravel::Result<Payment> {
    match sslcommerz::validate(val_id).await? {
        Some(validation) => settle(payment, &validation).await,
        None => Ok(payment),
    }
}

/// Records a failed or cancelled attempt. A payment that already went through is never downgraded.
pub async fn close(mut payment: Payment, status: PaymentStatus, reason: Option<String>) -> laravel::Result<Payment> {
    if !payment.is_pending() {
        return Ok(payment);
    }

    update!(payment {
        status,
        failure_reason: reason,
    })
    .await?;

    Ok(payment)
}

/// Checks payments that are still pending after 15 minutes directly with SSLCommerz, in case both the
/// customer's return and the IPN were lost. Payments left pending for a day are closed as abandoned.
pub async fn reconcile() -> laravel::Result<usize> {
    if !sslcommerz::is_configured() {
        return Ok(0);
    }

    let cutoff = laravel::now().timestamp().minus(15.minutes());
    let pending = Payment::query()
        .filter(Payment::status.eq(PaymentStatus::Pending) & Payment::created_at.lt(cutoff))
        .limit(100)
        .get()
        .await?;
    let mut changed = 0;

    for payment in pending {
        let records = sslcommerz::find_by_tran_id(&payment.tran_id).await?;
        let abandoned = payment.created_at.plus(1.day()).is_past();

        let updated = if let Some(valid) = records.iter().find(|record| record.is_valid()) {
            settle_with_val_id(payment, &valid.val_id).await?
        } else if abandoned {
            close(
                payment,
                PaymentStatus::Failed,
                Some("The payment wasn't completed.".to_string()),
            )
            .await?
        } else {
            continue;
        };

        if !updated.is_pending() {
            changed += 1;
        }
    }

    Ok(changed)
}

async fn notify_paid(payment: &Payment) -> laravel::Result<()> {
    let Some(user_id) = payment.user_id else {
        return Ok(());
    };
    let Some(user) = User::find(user_id).await? else {
        return Ok(());
    };

    let amount = format!("৳{}", format_amount(payment.amount));

    create!(Notification {
        user: &user,
        title: "Payment received".to_string(),
        message: format!("We received your payment of {amount} for {}.", payment.purpose),
        kind: "payment".to_string(),
        action_url: Some(format!("/payments/{}", payment.id)),
    })
    .await?;

    let app_url = laravel::config().app.url.trim_end_matches('/').to_string();
    let receipt = PaymentReceiptEmail {
        name: user.name.clone(),
        site_name: Setting::current().await?.site_name,
        amount,
        purpose: payment.purpose.clone(),
        tran_id: payment.tran_id.clone(),
        method: payment.card_type.clone().unwrap_or_else(|| "SSLCommerz".to_string()),
        paid_on: laravel::now().format("%B %-d, %Y at %-I:%M %p UTC"),
        receipt_url: format!("{app_url}/payments/{}", payment.id),
    };

    // The payment is already recorded; a mail outage shouldn't turn it into an error for the gateway.
    if let Err(error) = mail::to(&user).send(receipt).await {
        tracing::warn!(payment_id = payment.id, %error, "couldn't send the payment receipt");
    }

    Ok(())
}
