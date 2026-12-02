use laravel::hash;
use laravel::mail;
use laravel::prelude::*;
use serde::{Deserialize, Serialize};

use crate::mail::TwoFactorCodeEmail;
use crate::models::{Setting, User};

const SESSION_KEY: &str = "two_factor";
pub const CODE_LIFETIME_MINUTES: i64 = 10;

/// A login that passed the password check and is waiting for its emailed code.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct PendingLogin {
    pub user_id: i64,
    pub remember: bool,
    code_hash: String,
    expires_at: i64,
}

impl PendingLogin {
    pub fn current(session: &Session) -> Option<Self> {
        session.get(SESSION_KEY)
    }

    pub fn forget(session: &Session) {
        session.forget(SESSION_KEY);
    }

    pub fn is_expired(&self) -> bool {
        laravel::now().timestamp().as_second() >= self.expires_at
    }

    pub async fn matches(&self, code: &str) -> bool {
        hash::check(code, &self.code_hash).await
    }
}

/// Emails a fresh code to the user and remembers the pending login in the session.
pub async fn challenge(session: &Session, user: &User, remember: bool, ip: String) -> laravel::Result<()> {
    let code = generate_code();
    let pending = PendingLogin {
        user_id: user.id,
        remember,
        code_hash: hash::make(&code).await?.into_string(),
        expires_at: laravel::now().timestamp().as_second() + CODE_LIFETIME_MINUTES * 60,
    };

    let settings = Setting::current().await?;

    mail::to(user)
        .send(TwoFactorCodeEmail {
            name: user.name.clone(),
            code,
            site_name: settings.site_name,
            expires_in_minutes: CODE_LIFETIME_MINUTES,
            ip_address: ip,
        })
        .await?;

    session.put(SESSION_KEY, pending);

    Ok(())
}

pub fn masked_email(email: &str) -> String {
    let Some((local, domain)) = email.split_once('@') else {
        return email.to_string();
    };
    let visible: String = local.chars().take(2).collect();

    format!("{visible}•••@{domain}")
}

// The low 62 bits of a v4 UUID come straight from the OS CSPRNG, so the modulo bias is negligible...
fn generate_code() -> String {
    let random = laravel::str::uuid().as_u128() & ((1u128 << 62) - 1);

    format!("{:06}", random % 1_000_000)
}
