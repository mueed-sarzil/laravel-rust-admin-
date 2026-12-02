use laravel::auth::Authenticated;
use laravel::hash::{self, Password};
use laravel::inertia::{self, props};
use laravel::model::update;
use laravel::prelude::*;
use laravel::validation::invalid;
use serde_json::json;

use crate::http::handlers::dashboard;
use crate::models::{ApiToken, Setting, TrustedDevice, User};

#[laravel::input]
#[validate(authenticated)]
pub struct RenewPassword {
    #[validate(required, current_password)]
    current_password: Password,
    #[validate(required, password, confirmed)]
    password: Password,
}

pub async fn edit(Authenticated(user): Authenticated<User>) -> laravel::Result<Response> {
    let settings = Setting::current().await?;

    if !settings.password_expiry_enabled || !user.is_password_expired(settings.password_expiry_days) {
        return Ok(redirect!(dashboard::show).into_response());
    }

    Ok(inertia::render(
        "auth/ExpiredPassword",
        props! { max_age_days => settings.password_expiry_days },
    )
    .into_response())
}

pub async fn update(
    Authenticated(mut user): Authenticated<User>,
    Valid(form): Valid<RenewPassword>,
) -> laravel::Result<Redirect> {
    if hash::check(&form.password, &user.password).await {
        invalid!(password => "Choose a password you haven't used for this account.");
    }

    update!(user {
        password: &form.password,
        password_changed_at: laravel::now(),
    })
    .await?;
    TrustedDevice::forget_all(&user).await?;
    ApiToken::revoke_all(&user).await?;

    inertia::flash(
        "toast",
        json!({
            "heading": "Password updated",
            "text": "Thanks for keeping your account secure.",
            "variant": "success",
        }),
    )?;

    Ok(redirect!(dashboard::show))
}
