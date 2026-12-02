use laravel::auth::Passwords;
use laravel::hash::Password;
use laravel::inertia::{self, Page, props};
use laravel::model::update;
use laravel::prelude::*;

use crate::http::handlers::auth::sessions;
use crate::models::{ApiToken, TrustedDevice, User};

#[laravel::query]
pub struct ResetLink {
    #[default]
    email: String,
}

#[laravel::input]
#[validate(anyone)]
pub struct ResetPassword {
    #[validate(required)]
    token: String,
    #[validate(required, email)]
    email: String,
    #[validate(required, password, confirmed)]
    password: Password,
}

#[laravel::auth::page(reset_password)]
pub async fn create(Params(token): Params<String>, Query(ResetLink { email }): Query<ResetLink>) -> Page {
    inertia::render("auth/ResetPassword", props! { token, email })
}

pub async fn store(passwords: Passwords<User>, Valid(form): Valid<ResetPassword>) -> laravel::Result<Redirect> {
    passwords.reset(&form.email, &form.token, &form.password).await?;

    if let Some(mut user) = User::query().filter(User::email.eq(&form.email)).first().await? {
        update!(user {
            password_changed_at: laravel::now()
        })
        .await?;
        TrustedDevice::forget_all(&user).await?;
        ApiToken::revoke_all(&user).await?;
    }

    Ok(redirect!(sessions::create).with("status", "Your password has been reset."))
}
