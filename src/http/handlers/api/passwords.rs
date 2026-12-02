use laravel::auth::Authenticated;
use laravel::hash;
use laravel::model::update;
use laravel::prelude::*;
use laravel::validation::{ValidRequest, invalid};
use serde_json::{Value, json};

use crate::http::handlers::profile::UpdatePassword;
use crate::models::{ApiToken, TrustedDevice, User};

pub async fn update(
    Authenticated(mut user): Authenticated<User>,
    form: ValidRequest<UpdatePassword>,
) -> laravel::Result<Json<Value>> {
    if hash::check(&form.password, &user.password).await {
        invalid!(password => "Choose a password you haven't used for this account.");
    }

    update!(user {
        password: &form.password,
        password_changed_at: laravel::now(),
    })
    .await?;
    TrustedDevice::forget_all(&user).await?;

    if let Some(plain) = form.request().bearer_token() {
        ApiToken::revoke_all_except(&user, plain).await?;
    }

    Ok(Json(json!({
        "message": "Your password has been changed. Other API tokens and trusted devices were signed out."
    })))
}
