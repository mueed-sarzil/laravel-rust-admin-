use std::collections::HashMap;

use laravel::auth::policy;
use laravel::model::{create, model};
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::User;

pub const ALLOWED_PASSWORD_EXPIRY_DAYS: &[i64] = &[30, 60, 90, 180];
pub const DEFAULT_PASSWORD_EXPIRY_DAYS: i64 = 90;

pub const ALLOWED_TRUSTED_DEVICE_DAYS: &[i64] = &[0, 7, 14, 30];
pub const DEFAULT_TRUSTED_DEVICE_DAYS: i64 = 30;

pub const ALLOWED_SIDEBAR_COLORS: &[&str] = &["indigo", "blue", "emerald", "rose", "amber", "violet", "teal", "slate"];

#[model]
pub struct Setting {
    pub id: i64,
    pub key: String,
    pub value: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct AppSettings {
    pub site_name: String,
    pub logo_url: Option<String>,
    pub sidebar_color: String,
    pub password_expiry_enabled: bool,
    pub password_expiry_days: i64,
    pub two_factor_enabled: bool,
    /// How long a browser may skip the emailed code after "trust this device"; zero turns it off.
    pub trusted_device_days: i64,
}

impl Setting {
    pub async fn current() -> laravel::Result<AppSettings> {
        let rows = Self::query().get().await?;
        let map: HashMap<String, Option<String>> = rows.into_iter().map(|s| (s.key, s.value)).collect();

        let site_name = map
            .get("site_name")
            .and_then(|v| v.clone())
            .filter(|s| !s.trim().is_empty())
            .unwrap_or_else(|| laravel::config().app.name.clone());

        let logo_url = map
            .get("logo_url")
            .and_then(|v| v.clone())
            .filter(|s| !s.trim().is_empty());

        let sidebar_color = map
            .get("sidebar_color")
            .and_then(|v| v.clone())
            .filter(|c| ALLOWED_SIDEBAR_COLORS.contains(&c.as_str()))
            .unwrap_or_else(|| "indigo".to_string());

        let flag = |key: &str| map.get(key).and_then(|v| v.as_deref()) == Some("1");

        let days = |key: &str, allowed: &[i64], default: i64| {
            map.get(key)
                .and_then(|v| v.as_deref())
                .and_then(|v| v.parse::<i64>().ok())
                .filter(|days| allowed.contains(days))
                .unwrap_or(default)
        };
        let password_expiry_days = days(
            "password_expiry_days",
            ALLOWED_PASSWORD_EXPIRY_DAYS,
            DEFAULT_PASSWORD_EXPIRY_DAYS,
        );
        let trusted_device_days = days(
            "trusted_device_days",
            ALLOWED_TRUSTED_DEVICE_DAYS,
            DEFAULT_TRUSTED_DEVICE_DAYS,
        );

        Ok(AppSettings {
            site_name,
            logo_url,
            sidebar_color,
            password_expiry_enabled: flag("password_expiry_enabled"),
            password_expiry_days,
            two_factor_enabled: flag("two_factor_enabled"),
            trusted_device_days,
        })
    }

    pub async fn set_flag(key: &str, enabled: bool) -> laravel::Result<Self> {
        Self::set(key, Some(if enabled { "1" } else { "0" }.to_string())).await
    }

    pub async fn set(key: &str, value: Option<String>) -> laravel::Result<Self> {
        Self::update_or_create(Self::key.eq(key), create!(Setting { value, .. })).await
    }
}

pub struct SettingPolicy;

#[policy]
impl SettingPolicy {
    pub async fn view_any(user: &User) -> laravel::Result<bool> {
        if user.has_role("admin").await? {
            return Ok(true);
        }

        user.can_perform("roles.manage").await
    }

    pub async fn update(user: &User) -> laravel::Result<bool> {
        if user.has_role("admin").await? {
            return Ok(true);
        }

        user.can_perform("roles.manage").await
    }
}
