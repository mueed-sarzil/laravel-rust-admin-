use laravel::config::Section;

#[derive(Debug, Clone, Section)]
pub struct Sentry {
    #[env("SENTRY_DSN")]
    pub dsn: Option<String>,
}

/// SSLCommerz merchant credentials. Payments stay disabled until both are set.
/// No `Debug`, so the store password can't end up in logs or error pages.
#[derive(Clone, Section)]
pub struct SslCommerz {
    #[env("SSLCOMMERZ_STORE_ID")]
    pub store_id: Option<String>,

    #[env("SSLCOMMERZ_STORE_PASSWORD")]
    pub store_password: Option<String>,

    /// Use the sandbox until SSLCommerz approves the live store.
    #[env("SSLCOMMERZ_SANDBOX", default = true)]
    pub sandbox: bool,
}
