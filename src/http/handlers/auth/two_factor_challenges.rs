use laravel::auth::Auth;
use laravel::inertia::{self, props};
use laravel::prelude::*;
use laravel::rate_limit::{self, Limit};
use laravel::validation::{ValidRequest, invalid};

use crate::actions::two_factor::{self, CODE_LIFETIME_MINUTES, PendingLogin};
use crate::http::handlers::auth::sessions;
use crate::http::handlers::dashboard;
use crate::models::{Setting, TrustedDevice, User};

const MAX_ATTEMPTS: u32 = 5;

#[laravel::input]
#[validate(anyone)]
pub struct TwoFactorCode {
    #[validate(required, digits(6))]
    code: String,
    #[serde(default)]
    trust_device: bool,
}

pub async fn create(session: Session) -> laravel::Result<Response> {
    let Some(pending) = PendingLogin::current(&session) else {
        return Ok(redirect!(sessions::create).into_response());
    };
    let Some(user) = User::find(pending.user_id).await? else {
        PendingLogin::forget(&session);
        return Ok(redirect!(sessions::create).into_response());
    };

    Ok(inertia::render(
        "auth/TwoFactorChallenge",
        props! {
            email => two_factor::masked_email(&user.email),
            expires_in_minutes => CODE_LIFETIME_MINUTES,
            trusted_device_days => Setting::current().await?.trusted_device_days,
        },
    )
    .into_response())
}

pub async fn store(auth: Auth<User>, session: Session, form: ValidRequest<TwoFactorCode>) -> laravel::Result<Redirect> {
    let Some(pending) = PendingLogin::current(&session) else {
        return Ok(redirect!(sessions::create));
    };

    let limit = Limit::per(MAX_ATTEMPTS, CODE_LIFETIME_MINUTES.minutes());
    let key = format!("two-factor:{}", pending.user_id);

    if rate_limit::check(&key, limit).await?.is_err() {
        PendingLogin::forget(&session);
        return Ok(redirect!(sessions::create).with("status", "Too many incorrect codes. Please sign in again."));
    }

    if pending.is_expired() {
        invalid!(code => "This code has expired. Request a new one below.");
    }

    if !pending.matches(&form.code).await {
        rate_limit::hit(&key, limit).await?;
        invalid!(code => "That code isn't right. Check your email and try again.");
    }

    let Some(user) = User::find(pending.user_id).await? else {
        PendingLogin::forget(&session);
        return Ok(redirect!(sessions::create));
    };

    rate_limit::clear(&key).await?;
    PendingLogin::forget(&session);
    auth.login(&user).remember(pending.remember).await?;

    let redirect = Redirect::intended(dashboard::show, ());
    let trust_days = Setting::current().await?.trusted_device_days;

    if form.trust_device && trust_days > 0 {
        let cookie = TrustedDevice::trust(&user, form.request(), trust_days).await?;
        return Ok(redirect.with_cookie(cookie));
    }

    Ok(redirect)
}
