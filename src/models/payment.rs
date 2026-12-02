use laravel::auth::policy;
use laravel::model::{BelongsTo, model};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::User;

pub const CURRENCY: &str = "BDT";
/// SSLCommerz accepts 10 to 500,000 BDT per transaction.
pub const MIN_AMOUNT: i64 = 10 * 100;
pub const MAX_AMOUNT: i64 = 500_000 * 100;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum PaymentStatus {
    Pending,
    Paid,
    /// Money was taken but needs a person to look at it: SSLCommerz flagged it as risky, or it didn't match the order.
    OnHold,
    Failed,
    Cancelled,
}

#[model]
pub struct Payment {
    pub id: i64,
    pub user_id: Option<i64>,
    pub tran_id: String,
    pub customer_name: String,
    pub customer_email: String,
    pub purpose: String,
    pub amount: i64,
    pub currency: String,
    #[default]
    pub status: PaymentStatus,
    pub val_id: Option<String>,
    pub bank_tran_id: Option<String>,
    pub card_type: Option<String>,
    pub store_amount: Option<i64>,
    pub risk_level: Option<String>,
    pub risk_title: Option<String>,
    pub failure_reason: Option<String>,
    pub paid_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub user: BelongsTo<Option<User>>,
}

impl Payment {
    pub fn new_tran_id() -> String {
        format!("TXN{}", laravel::str::uuid().simple().to_string().to_uppercase())
    }

    pub fn is_pending(&self) -> bool {
        self.status == PaymentStatus::Pending
    }
}

/// Parses an amount such as "1500" or "1500.5" into paisa, without floating point.
pub fn parse_amount(text: &str) -> Option<i64> {
    let text = text.trim();
    let (whole, fraction) = text.split_once('.').unwrap_or((text, ""));

    if whole.is_empty() || fraction.len() > 2 || !whole.bytes().chain(fraction.bytes()).all(|b| b.is_ascii_digit()) {
        return None;
    }

    let whole: i64 = whole.parse().ok()?;
    let fraction: i64 = format!("{fraction:0<2}").parse().ok()?;

    whole.checked_mul(100)?.checked_add(fraction)
}

/// Formats paisa as the decimal text SSLCommerz expects, such as "1500.50".
pub fn format_amount(paisa: i64) -> String {
    format!("{}.{:02}", paisa / 100, paisa % 100)
}

pub struct PaymentPolicy;

#[policy]
impl PaymentPolicy {
    pub async fn view_any(user: &User) -> laravel::Result<bool> {
        user.can_perform("payments.manage").await
    }

    pub async fn view(user: &User, payment: &Payment) -> laravel::Result<bool> {
        if payment.user_id == Some(user.id) {
            return Ok(true);
        }

        user.can_perform("payments.manage").await
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn amounts_round_trip_through_paisa() {
        assert_eq!(parse_amount("1500"), Some(150_000));
        assert_eq!(parse_amount("1500.5"), Some(150_050));
        assert_eq!(parse_amount("0.05"), Some(5));
        assert_eq!(parse_amount("1.234"), None);
        assert_eq!(parse_amount("-5"), None);
        assert_eq!(parse_amount("1e3"), None);
        assert_eq!(parse_amount(""), None);
        assert_eq!(format_amount(150_050), "1500.50");
    }
}
