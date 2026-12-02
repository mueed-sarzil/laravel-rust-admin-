use laravel::auth::Authenticated;
use laravel::hash::{self, Password};
use laravel::http::NoContent;
use laravel::prelude::*;
use laravel::rate_limit::{self, Limit};
use laravel::validation::{ValidRequest, invalid};
use serde_json::{Value, json};

use crate::actions::two_factor::{self, CODE_LIFETIME_MINUTES, PendingApiLogin};
use crate::http::handlers::api::profile;
use crate::models::{ApiToken, Setting, User};

#[laravel::input]
#[validate(anyone)]
pub struct ApiLogin {
    #[transform(lowercase)]
    #[validate(required, email)]
    email: String,
    #[validate(required)]
    password: Password,
    #[validate(max_length(100))]
    device_name: Option<String>,
}

pub async fn store(login: ValidRequest<ApiLogin>) -> laravel::Result<Response> {
    let limit = Limit::per_minute(5);
    let ip = login.request().ip().to_string();
    let key = format!("api-login:{}|{ip}", login.email);

    rate_limit::check(&key, limit).await??;

    let Some(user) = verify_credentials(&login.email, &login.password).await? else {
        rate_limit::hit(&key, limit).await?;
        invalid!(email => "These credentials do not match our records.");
    };

    rate_limit::clear(&key).await?;

    let device_name = login.device_name.as_deref().unwrap_or("API client");

    if Setting::current().await?.two_factor_enabled {
        let challenge = PendingApiLogin::start(&user, device_name, ip).await?;

        return Ok((
            StatusCode::ACCEPTED,
            Json(json!({
                "two_factor_required": true,
                "challenge": challenge,
                "email": two_factor::masked_email(&user.email),
                "expires_in": CODE_LIFETIME_MINUTES * 60,
            })),
        )
            .into_response());
    }

    Ok(Json(issue(&user, device_name, ip).await?).into_response())
}

pub async fn destroy(_user: Authenticated<User>, request: Request) -> laravel::Result<NoContent> {
    if let Some(plain) = request.bearer_token() {
        ApiToken::revoke(plain).await?;
    }

    Ok(NoContent)
}

// The session guard's `validate` needs a session, which API routes don't have, so check the password here.
async fn verify_credentials(email: &str, password: &Password) -> laravel::Result<Option<User>> {
    let Some(user) = User::query().filter(User::email.eq(email)).first().await? else {
        // Hash anyway so an unknown email takes as long as a wrong password and can't be told apart.
        hash::make(password).await?;
        return Ok(None);
    };

    Ok(hash::check(password, &user.password).await.then_some(user))
}

/// Issues a bearer token and describes it, along with the user, for the client.
pub async fn issue(user: &User, device_name: &str, ip: String) -> laravel::Result<Value> {
    let (token, plain) = ApiToken::issue(user, device_name, ip).await?;
    let settings = Setting::current().await?;

    Ok(json!({
        "token_type": "Bearer",
        "access_token": plain,
        "expires_at": token.expires_at,
        "password_expired": settings.password_expiry_enabled
            && user.is_password_expired(settings.password_expiry_days),
        "user": profile::resource(user).await?,
    }))
}
