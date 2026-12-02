use laravel::auth::Auth;
use laravel::hash::Password;
use laravel::inertia::{self, Page};
use laravel::prelude::*;
use laravel::rate_limit::{self, Limit};
use laravel::validation::{ValidRequest, invalid};

use crate::actions::two_factor;
use crate::http::handlers::auth::two_factor_challenges;
use crate::http::handlers::dashboard;
use crate::models::{Setting, TrustedDevice, User};

#[laravel::input]
#[validate(anyone)]
pub struct Login {
    #[validate(required, email)]
    email: String,
    #[validate(required)]
    password: Password,
    #[serde(default)]
    remember: bool,
}

#[laravel::auth::page(login)]
pub async fn create() -> Page {
    inertia::render("auth/Login", ())
}

pub async fn store(auth: Auth<User>, session: Session, login: ValidRequest<Login>) -> laravel::Result<Redirect> {
    let limit = Limit::per_minute(5);
    let ip = login.request().ip().to_string();
    let key = format!("login:{}|{ip}", login.email.to_lowercase());

    rate_limit::check(&key, limit).await??;

    let Some(user) = auth.validate(&login.email, &login.password).await? else {
        rate_limit::hit(&key, limit).await?;
        invalid!(email => "These credentials do not match our records.");
    };

    rate_limit::clear(&key).await?;

    let settings = Setting::current().await?;
    let trusted = settings.trusted_device_days > 0 && TrustedDevice::recognizes(&user, login.request()).await?;

    if settings.two_factor_enabled && !trusted {
        two_factor::challenge(&session, &user, login.remember, ip).await?;

        return Ok(redirect!(two_factor_challenges::create));
    }

    auth.login(&user).remember(login.remember).await?;

    Ok(Redirect::intended(dashboard::show, ()))
}

pub async fn destroy(auth: Auth<User>) -> laravel::Result<Redirect> {
    auth.logout().await?;

    Ok(Redirect::to("/"))
}
