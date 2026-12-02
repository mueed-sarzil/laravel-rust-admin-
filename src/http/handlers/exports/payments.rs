use laravel::auth::Authenticated;
use laravel::prelude::*;
use serde_json::{Value, json};

use super::fields;
use crate::http::handlers::payments::{self, PaymentFilters};
use crate::http::listing::{self, Column, MAX_EXPORT_ROWS, column};
use crate::models::{PaymentPolicy, User};

pub async fn index(
    Authenticated(user): Authenticated<User>,
    Query(filters): Query<PaymentFilters>,
) -> laravel::Result<Json<Value>> {
    let can_manage = user.can(PaymentPolicy::view_any, ()).await?;
    let payments = payments::filtered(&user, &filters)
        .await?
        .limit(MAX_EXPORT_ROWS as u64 + 1)
        .get()
        .await?;

    // Only what reconciliation needs: no card numbers exist here, and gateway IDs stay with managers.
    let rows = payments
        .iter()
        .map(|payment| {
            json!({
                "tran_id": payment.tran_id,
                "created_at": payment.created_at,
                "customer_name": payment.customer_name,
                "customer_email": payment.customer_email,
                "purpose": payment.purpose,
                "amount": payment.amount,
                "currency": payment.currency,
                "status": fields(payment)["status"],
                "method": payment.card_type,
                "bank_tran_id": payment.bank_tran_id,
                "paid_at": payment.paid_at,
                "store_amount": payment.store_amount,
                "risk": payment.risk_title,
            })
        })
        .collect();

    let mut columns: Vec<Column> = vec![
        column("tran_id", "Transaction ID", "text"),
        column("created_at", "Date", "date"),
        column("customer_name", "Customer", "text"),
        column("customer_email", "Email", "text"),
        column("purpose", "Purpose", "text"),
        column("amount", "Amount (BDT)", "money"),
        column("status", "Status", "text"),
        column("method", "Method", "text"),
        column("bank_tran_id", "Bank reference", "text"),
        column("paid_at", "Paid at", "date"),
    ];
    if can_manage {
        columns.push(column("store_amount", "Net after fees (BDT)", "money"));
        columns.push(column("risk", "Risk", "text"));
    }

    Ok(listing::export(&user, "Payments", &filters, &columns, rows))
}
