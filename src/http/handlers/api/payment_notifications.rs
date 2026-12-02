//! SSLCommerz's IPN (Instant Payment Notification), sent server to server even when the customer
//! closes the browser before returning to us.

use laravel::prelude::*;

use crate::http::handlers::api::payment_returns::{self, GatewayResult};

pub async fn store(Valid(result): Valid<GatewayResult>) -> laravel::Result<&'static str> {
    payment_returns::apply(&result).await?;

    Ok("OK")
}
