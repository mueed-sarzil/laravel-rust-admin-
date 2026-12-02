use laravel::auth::Authenticate;
use laravel::prelude::*;
use serde_json::json;

use crate::http::guards::ApiTokens;
use crate::http::handlers::api::{
    passwords, payment_notifications, payment_returns, profile, tokens, two_factor_challenges,
};
use crate::http::middleware::ensure_api_password_is_current;

pub fn routes(route: &mut Router) {
    route.get("/version", async || Json(json!({ "laravel": laravel::VERSION })));

    route.post("/login", tokens::store);
    route.post("/login/two-factor", two_factor_challenges::store);

    route.post("/payments/sslcommerz/return", payment_returns::store);
    route.post("/payments/sslcommerz/ipn", payment_notifications::store);

    route
        .middleware((Authenticate::via::<ApiTokens>(), ensure_api_password_is_current))
        .group(|route| {
            route.post("/logout", tokens::destroy);

            route.get("/user", profile::show);
            route.put("/user", profile::update);
            route.put("/user/password", passwords::update);
        });
}
