//! A thin client for SSLCommerz's hosted checkout (API v4).
//! Card and wallet details are entered on SSLCommerz's own page, never on ours.

use laravel::http::client;
use laravel::prelude::*;
use serde_json::Value;

use crate::config::services::SslCommerz;
use crate::models::Payment;
use crate::models::payment::format_amount;

pub struct Customer {
    pub phone: String,
    pub address: String,
    pub city: String,
}

/// What the Validation API says about a payment. Only this, never the fields the browser posts back,
/// decides whether a payment went through.
#[derive(Debug, Clone)]
pub struct Validation {
    pub status: String,
    pub tran_id: String,
    pub val_id: String,
    pub amount: Option<i64>,
    pub store_amount: Option<i64>,
    pub currency: String,
    pub bank_tran_id: Option<String>,
    pub card_type: Option<String>,
    pub risk_level: Option<String>,
    pub risk_title: Option<String>,
}

impl Validation {
    pub fn is_valid(&self) -> bool {
        matches!(self.status.as_str(), "VALID" | "VALIDATED")
    }
}

fn config() -> SslCommerz {
    laravel::config().section::<SslCommerz>().clone()
}

pub fn is_configured() -> bool {
    let config = config();
    config.store_id.is_some_and(|id| !id.is_empty()) && config.store_password.is_some_and(|p| !p.is_empty())
}

pub fn is_sandbox() -> bool {
    config().sandbox
}

fn base_url(config: &SslCommerz) -> &'static str {
    if config.sandbox {
        "https://sandbox.sslcommerz.com"
    } else {
        "https://securepay.sslcommerz.com"
    }
}

fn credentials(config: &SslCommerz) -> laravel::Result<(String, String)> {
    match (&config.store_id, &config.store_password) {
        (Some(id), Some(password)) if !id.is_empty() && !password.is_empty() => Ok((id.clone(), password.clone())),
        _ => Err(laravel::Error::msg(
            "SSLCommerz isn't configured: set SSLCOMMERZ_STORE_ID and SSLCOMMERZ_STORE_PASSWORD",
        )),
    }
}

/// Opens a checkout session and returns the SSLCommerz page to send the customer to.
pub async fn start_checkout(payment: &Payment, customer: &Customer) -> laravel::Result<Result<String, String>> {
    let config = config();
    let (store_id, store_password) = credentials(&config)?;
    let app_url = laravel::config().app.url.trim_end_matches('/').to_string();
    let callback = format!("{app_url}/api/payments/sslcommerz/return");

    let response = client::post(format!("{}/gwprocess/v4/api.php", base_url(&config)))
        .timeout(30.seconds())
        .form([
            ("store_id", store_id.as_str()),
            ("store_passwd", store_password.as_str()),
            ("total_amount", &format_amount(payment.amount)),
            ("currency", &payment.currency),
            ("tran_id", &payment.tran_id),
            ("success_url", &callback),
            ("fail_url", &callback),
            ("cancel_url", &callback),
            ("ipn_url", &format!("{app_url}/api/payments/sslcommerz/ipn")),
            ("cus_name", &payment.customer_name),
            ("cus_email", &payment.customer_email),
            ("cus_phone", &customer.phone),
            ("cus_add1", &customer.address),
            ("cus_city", &customer.city),
            ("cus_country", "Bangladesh"),
            ("shipping_method", "NO"),
            ("num_of_item", "1"),
            ("product_name", &payment.purpose),
            ("product_category", "Service"),
            ("product_profile", "non-physical-goods"),
        ])
        .await?;

    let body: Value = response.json().unwrap_or(Value::Null);

    if body["status"] != "SUCCESS" {
        let reason = body["failedreason"]
            .as_str()
            .unwrap_or("The payment gateway rejected the request.");
        tracing::warn!(
            tran_id = payment.tran_id,
            reason,
            "SSLCommerz didn't open a checkout session"
        );
        return Ok(Err(reason.to_string()));
    }

    let url = body["GatewayPageURL"].as_str().unwrap_or_default();

    // Only ever send customers to SSLCommerz itself, even if the response was tampered with.
    if !is_sslcommerz_url(url) {
        tracing::error!(
            tran_id = payment.tran_id,
            "SSLCommerz returned an unexpected checkout URL"
        );
        return Ok(Err("The payment gateway returned an unexpected address.".to_string()));
    }

    Ok(Ok(url.to_string()))
}

/// Asks SSLCommerz, server to server, whether a payment really went through.
pub async fn validate(val_id: &str) -> laravel::Result<Option<Validation>> {
    let config = config();
    let (store_id, store_password) = credentials(&config)?;

    let response = client::get(format!("{}/validator/api/validationserverAPI.php", base_url(&config)))
        .timeout(30.seconds())
        .query([
            ("val_id", val_id),
            ("store_id", store_id.as_str()),
            ("store_passwd", store_password.as_str()),
            ("v", "1"),
            ("format", "json"),
        ])
        .await?;

    if !response.successful() {
        return Ok(None);
    }

    Ok(response.json::<Value>().ok().map(|body| parse_validation(&body)))
}

/// Looks a transaction up by our own ID, for payments whose customer never came back and whose IPN never arrived.
pub async fn find_by_tran_id(tran_id: &str) -> laravel::Result<Vec<Validation>> {
    let config = config();
    let (store_id, store_password) = credentials(&config)?;

    let response = client::get(format!(
        "{}/validator/api/merchantTransIDvalidationAPI.php",
        base_url(&config)
    ))
    .timeout(30.seconds())
    .query([
        ("tran_id", tran_id),
        ("store_id", store_id.as_str()),
        ("store_passwd", store_password.as_str()),
        ("format", "json"),
    ])
    .await?;

    let body: Value = response.json().unwrap_or(Value::Null);

    Ok(body["element"]
        .as_array()
        .map(|elements| elements.iter().map(parse_validation).collect())
        .unwrap_or_default())
}

fn parse_validation(body: &Value) -> Validation {
    let text = |key: &str| match &body[key] {
        Value::String(value) if !value.is_empty() => Some(value.clone()),
        Value::Number(value) => Some(value.to_string()),
        _ => None,
    };

    Validation {
        status: text("status").unwrap_or_default(),
        tran_id: text("tran_id").unwrap_or_default(),
        val_id: text("val_id").unwrap_or_default(),
        amount: text("amount").as_deref().and_then(crate::models::payment::parse_amount),
        store_amount: text("store_amount")
            .as_deref()
            .and_then(crate::models::payment::parse_amount),
        currency: text("currency").unwrap_or_default(),
        bank_tran_id: text("bank_tran_id"),
        card_type: text("card_type"),
        risk_level: text("risk_level"),
        risk_title: text("risk_title"),
    }
}

fn is_sslcommerz_url(url: &str) -> bool {
    let Some(rest) = url.strip_prefix("https://") else {
        return false;
    };
    let host = rest.split(['/', '?', '#', ':']).next().unwrap_or_default();

    host == "sslcommerz.com" || host.ends_with(".sslcommerz.com")
}

#[cfg(test)]
mod tests {
    use super::is_sslcommerz_url;

    #[test]
    fn only_sslcommerz_hosts_are_trusted() {
        assert!(is_sslcommerz_url("https://sandbox.sslcommerz.com/EasyCheckOut/abc"));
        assert!(is_sslcommerz_url(
            "https://securepay.sslcommerz.com/gwprocess/v4/gw.php?Q=pay"
        ));
        assert!(!is_sslcommerz_url("http://sandbox.sslcommerz.com/x"));
        assert!(!is_sslcommerz_url("https://sslcommerz.com.evil.example/x"));
        assert!(!is_sslcommerz_url("https://evil.example/?sslcommerz.com"));
        assert!(!is_sslcommerz_url("https://evilsslcommerz.com/x"));
    }
}
