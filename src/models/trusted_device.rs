use laravel::cookie::Cookie;
use laravel::hash;
use laravel::model::{BelongsTo, create, model, update};
use laravel::prelude::*;
use laravel::str;
use laravel::time::{Dates, Timestamp, ToSpan};

use crate::models::User;

pub const COOKIE_NAME: &str = "trusted_device";

/// A browser that completed two-factor sign-in and may skip it until `expires_at`.
#[model]
pub struct TrustedDevice {
    pub id: i64,
    pub user_id: i64,
    #[serde(skip)]
    pub token_hash: String,
    pub name: String,
    pub ip_address: Option<String>,
    pub last_used_at: Option<Timestamp>,
    pub expires_at: Timestamp,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub user: BelongsTo<User>,
}

impl TrustedDevice {
    /// Remembers this browser and returns the cookie that proves it on later sign-ins.
    pub async fn trust(user: &User, request: &Request, days: i64) -> laravel::Result<Cookie> {
        let token = str::random(48);
        let device = create!(TrustedDevice {
            user,
            token_hash: hash::make(&token).await?.into_string(),
            name: describe_user_agent(request.header("user-agent").unwrap_or_default()),
            ip_address: Some(request.ip().to_string()),
            last_used_at: laravel::now(),
            expires_at: laravel::now().plus(days.days()),
        })
        .await?;

        Ok(Cookie::new(COOKIE_NAME, format!("{}|{token}", device.id)).max_age(days.days()))
    }

    /// Whether the request carries a valid, unexpired trusted-device cookie for this user.
    pub async fn recognizes(user: &User, request: &Request) -> laravel::Result<bool> {
        let Some(cookie) = request.cookie(COOKIE_NAME) else {
            return Ok(false);
        };
        let Some((id, token)) = cookie.split_once('|') else {
            return Ok(false);
        };
        let Ok(id) = id.parse::<i64>() else {
            return Ok(false);
        };

        let Some(mut device) = Self::query()
            .filter(Self::id.eq(id) & Self::user_id.eq(user.id))
            .first()
            .await?
        else {
            return Ok(false);
        };

        if device.expires_at.is_past() || !hash::check(token, &device.token_hash).await {
            return Ok(false);
        }

        update!(device {
            last_used_at: laravel::now()
        })
        .await?;

        Ok(true)
    }

    /// The id of the trusted device this request's cookie names, without verifying its token.
    pub fn cookie_id(request: &Request) -> Option<i64> {
        request.cookie(COOKIE_NAME)?.split_once('|')?.0.parse().ok()
    }

    pub async fn active_for(user: &User) -> laravel::Result<Vec<Self>> {
        Self::query()
            .filter(Self::user_id.eq(user.id) & Self::expires_at.gt(laravel::now()))
            .order_by(Self::last_used_at.desc())
            .order_by(Self::id.desc())
            .get()
            .await
    }

    pub async fn forget_all(user: &User) -> laravel::Result<()> {
        Self::query().filter(Self::user_id.eq(user.id)).delete().await?;
        Ok(())
    }
}

fn describe_user_agent(agent: &str) -> String {
    let browser = [
        ("Edg/", "Edge"),
        ("OPR/", "Opera"),
        ("Firefox/", "Firefox"),
        ("Chrome/", "Chrome"),
        ("Safari/", "Safari"),
    ]
    .into_iter()
    .find(|(marker, _)| agent.contains(marker))
    .map_or("Browser", |(_, name)| name);

    let platform = [
        ("Android", "Android"),
        ("iPhone", "iPhone"),
        ("iPad", "iPad"),
        ("Windows", "Windows"),
        ("Mac OS X", "macOS"),
        ("Linux", "Linux"),
    ]
    .into_iter()
    .find(|(marker, _)| agent.contains(marker))
    .map_or("unknown device", |(_, name)| name);

    format!("{browser} on {platform}")
}
