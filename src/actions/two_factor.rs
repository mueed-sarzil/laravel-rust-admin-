use laravel::prelude::*;
use laravel::time::ToSpan;
use laravel::{cache, hash, mail, str};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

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
    let pending = PendingLogin {
        user_id: user.id,
        remember,
        code_hash: send_code(user, ip).await?,
        expires_at: expires_at(),
    };

    session.put(SESSION_KEY, pending);

    Ok(())
}

/// An API login waiting for its emailed code. API clients have no session, so it lives in the
/// cache under a hash of a random challenge string that only the client knows.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct PendingApiLogin {
    pub user_id: i64,
    pub device_name: String,
    code_hash: String,
}

impl PendingApiLogin {
    /// Emails a code and returns the challenge string the client sends back with it.
    pub async fn start(user: &User, device_name: &str, ip: String) -> laravel::Result<String> {
        let challenge = str::random(64);
        let pending = Self {
            user_id: user.id,
            device_name: device_name.to_string(),
            code_hash: send_code(user, ip).await?,
        };

        cache::put(&cache_key(&challenge), pending, CODE_LIFETIME_MINUTES.minutes()).await?;

        Ok(challenge)
    }

    pub async fn find(challenge: &str) -> laravel::Result<Option<Self>> {
        cache::get(&cache_key(challenge)).await
    }

    pub async fn forget(challenge: &str) -> laravel::Result<()> {
        cache::forget(&cache_key(challenge)).await?;
        Ok(())
    }

    pub async fn matches(&self, code: &str) -> bool {
        hash::check(code, &self.code_hash).await
    }
}

fn cache_key(challenge: &str) -> String {
    format!("api-two-factor:{}", hex::encode(Sha256::digest(challenge.as_bytes())))
}

fn expires_at() -> i64 {
    laravel::now().timestamp().as_second() + CODE_LIFETIME_MINUTES * 60
}

/// Emails a new code to the user and returns its bcrypt hash, so the code itself is never stored.
async fn send_code(user: &User, ip: String) -> laravel::Result<String> {
    let code = generate_code();
    let code_hash = hash::make(&code).await?.into_string();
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

    Ok(code_hash)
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
