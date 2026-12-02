//! Where SSLCommerz sends the customer's browser back after checkout (its success, fail, and cancel URLs).
//! This lives on the stateless API routes because the browser posts here from SSLCommerz's domain,
//! so it carries no session or CSRF token. Nothing posted here is trusted on its own.

use laravel::prelude::*;

use crate::actions::payments;
use crate::models::{Payment, PaymentStatus};

#[laravel::input]
#[validate(anyone)]
pub struct GatewayResult {
    #[validate(required, max_length(64))]
    pub tran_id: String,
    #[validate(max_length(128))]
    pub val_id: Option<String>,
    #[validate(max_length(32))]
    pub status: Option<String>,
    #[validate(max_length(255))]
    pub error: Option<String>,
}

pub async fn store(Valid(result): Valid<GatewayResult>) -> laravel::Result<Redirect> {
    let Some(payment) = apply(&result).await? else {
        return Ok(Redirect::to("/payments").status(303));
    };

    // A plain GET to our own page, so the browser sends the session cookie again.
    Ok(Redirect::to(format!("/payments/{}", payment.id)).status(303))
}

/// Applies a result SSLCommerz posted. A success is only believed once the Validation API confirms it.
pub async fn apply(result: &GatewayResult) -> laravel::Result<Option<Payment>> {
    let Some(payment) = Payment::query()
        .filter(Payment::tran_id.eq(&result.tran_id))
        .first()
        .await?
    else {
        tracing::warn!(
            tran_id = result.tran_id,
            "SSLCommerz posted a result for an unknown transaction"
        );
        return Ok(None);
    };

    let status = result.status.as_deref().unwrap_or_default();

    let payment = match (status, result.val_id.as_deref()) {
        ("VALID" | "VALIDATED", Some(val_id)) => match payments::settle_with_val_id(payment.clone(), val_id).await {
            Ok(payment) => payment,
            // Leave it pending; reconciliation asks SSLCommerz again shortly.
            Err(error) => {
                tracing::error!(tran_id = result.tran_id, %error, "couldn't validate the payment with SSLCommerz");
                payment
            }
        },
        ("CANCELLED", _) => payments::close(payment, PaymentStatus::Cancelled, None).await?,
        ("FAILED" | "EXPIRED" | "UNATTEMPTED", _) => {
            let reason = result
                .error
                .clone()
                .or_else(|| Some("The payment didn't go through.".to_string()));
            payments::close(payment, PaymentStatus::Failed, reason).await?
        }
        _ => payment,
    };

    Ok(Some(payment))
}
