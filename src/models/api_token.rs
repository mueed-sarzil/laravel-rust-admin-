use laravel::model::{BelongsTo, create, model, update};
use laravel::str;
use laravel::time::{Dates, Timestamp, ToSpan};
use sha2::{Digest, Sha256};

use crate::models::User;

pub const LIFETIME_DAYS: i64 = 30;

/// A bearer token an API client signs in with. Only a SHA-256 hash of the token is stored.
#[model]
pub struct ApiToken {
    pub id: i64,
    pub user_id: i64,
    pub name: String,
    #[serde(skip)]
    pub token_hash: String,
    pub ip_address: Option<String>,
    pub last_used_at: Option<Timestamp>,
    pub expires_at: Timestamp,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub user: BelongsTo<User>,
}

impl ApiToken {
    /// Creates a token and returns it with its plain-text value, which is never shown again.
    pub async fn issue(user: &User, name: &str, ip_address: String) -> laravel::Result<(Self, String)> {
        let plain = str::random(64);
        let token = create!(ApiToken {
            user,
            name,
            token_hash: digest(&plain),
            ip_address: Some(ip_address),
            expires_at: laravel::now().plus(LIFETIME_DAYS.days()),
        })
        .await?;

        Ok((token, plain))
    }

    /// The unexpired token matching a plain-text bearer value, marking it as used.
    pub async fn authenticate(plain: &str) -> laravel::Result<Option<Self>> {
        let Some(mut token) = Self::query()
            .filter(Self::token_hash.eq(digest(plain)) & Self::expires_at.gt(laravel::now()))
            .first()
            .await?
        else {
            return Ok(None);
        };

        // Writing on every request would turn each API read into a write, so only refresh it once a minute.
        let stale = token.last_used_at.is_none_or(|used| used.plus(1.minute()).is_past());
        if stale {
            update!(token {
                last_used_at: laravel::now()
            })
            .await?;
        }

        Ok(Some(token))
    }

    pub async fn revoke(plain: &str) -> laravel::Result<()> {
        Self::query()
            .filter(Self::token_hash.eq(digest(plain)))
            .delete()
            .await?;
        Ok(())
    }

    pub async fn revoke_all(user: &User) -> laravel::Result<()> {
        Self::query().filter(Self::user_id.eq(user.id)).delete().await?;
        Ok(())
    }

    pub async fn revoke_all_except(user: &User, plain: &str) -> laravel::Result<()> {
        Self::query()
            .filter(Self::user_id.eq(user.id) & Self::token_hash.ne(digest(plain)))
            .delete()
            .await?;
        Ok(())
    }
}

// SHA-256 rather than bcrypt: tokens are 64 random characters, so a fast hash is safe and lets every request look one up.
fn digest(plain: &str) -> String {
    hex::encode(Sha256::digest(plain.as_bytes()))
}
