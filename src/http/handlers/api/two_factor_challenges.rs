use laravel::prelude::*;
use laravel::rate_limit::{self, Limit};
use laravel::time::ToSpan;
use laravel::validation::{ValidRequest, invalid};
use serde_json::Value;

use crate::actions::two_factor::{CODE_LIFETIME_MINUTES, PendingApiLogin};
use crate::http::handlers::api::tokens;
use crate::models::User;

const MAX_ATTEMPTS: u32 = 5;

#[laravel::input]
#[validate(anyone)]
pub struct ApiTwoFactorCode {
    #[validate(required, max_length(128))]
    challenge: String,
    #[validate(required, digits(6))]
    code: String,
}

pub async fn store(form: ValidRequest<ApiTwoFactorCode>) -> laravel::Result<Json<Value>> {
    let expired = || -> laravel::Result<Json<Value>> {
        invalid!(challenge => "This sign-in has expired. Log in again to get a new code.");
    };

    let Some(pending) = PendingApiLogin::find(&form.challenge).await? else {
        return expired();
    };

    let limit = Limit::per(MAX_ATTEMPTS, CODE_LIFETIME_MINUTES.minutes());
    let key = format!("api-two-factor:{}", pending.user_id);

    if rate_limit::check(&key, limit).await?.is_err() {
        PendingApiLogin::forget(&form.challenge).await?;
        return expired();
    }

    if !pending.matches(&form.code).await {
        rate_limit::hit(&key, limit).await?;
        invalid!(code => "That code isn't right. Check your email and try again.");
    }

    PendingApiLogin::forget(&form.challenge).await?;
    rate_limit::clear(&key).await?;

    let Some(user) = User::find(pending.user_id).await? else {
        return expired();
    };

    let ip = form.request().ip().to_string();

    Ok(Json(tokens::issue(&user, &pending.device_name, ip).await?))
}
