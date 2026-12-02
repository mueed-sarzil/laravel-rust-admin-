use laravel::prelude::*;
use laravel::rate_limit::{self, Limit};
use laravel::validation::invalid;

use crate::actions::two_factor::{self, PendingLogin};
use crate::http::handlers::auth::{sessions, two_factor_challenges};
use crate::models::User;

pub async fn store(session: Session, request: Request) -> laravel::Result<Redirect> {
    let Some(pending) = PendingLogin::current(&session) else {
        return Ok(redirect!(sessions::create));
    };
    let Some(user) = User::find(pending.user_id).await? else {
        PendingLogin::forget(&session);
        return Ok(redirect!(sessions::create));
    };

    let key = format!("two-factor-resend:{}", user.id);

    if rate_limit::attempt(&key, Limit::per(3, 10.minutes())).await?.is_err() {
        invalid!(code => "You've requested too many codes. Please wait a few minutes.");
    }

    two_factor::challenge(&session, &user, pending.remember, request.ip().to_string()).await?;

    Ok(redirect!(two_factor_challenges::create).with("status", "We've sent you a new code."))
}
