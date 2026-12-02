use laravel::auth::Authenticated;
use laravel::http::UploadedFile;
use laravel::inertia::{self, Page};
use laravel::prelude::*;
use laravel::validation::invalid;
use serde_json::json;

use crate::models::{
    ALLOWED_PASSWORD_EXPIRY_DAYS, ALLOWED_SIDEBAR_COLORS, ALLOWED_TRUSTED_DEVICE_DAYS, Setting, SettingPolicy, User,
};

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateSettings {
    #[validate(required, max_length(80))]
    pub site_name: String,
    #[validate(required, max_length(32))]
    pub sidebar_color: String,
    #[validate(image, max_kilobytes(2048))]
    pub logo: Option<UploadedFile>,
    #[serde(default)]
    pub remove_logo: bool,
    #[serde(default)]
    pub password_expiry_enabled: bool,
    #[validate(required)]
    pub password_expiry_days: i64,
    #[serde(default)]
    pub two_factor_enabled: bool,
    #[validate(required)]
    pub trusted_device_days: i64,
}

pub async fn edit(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(SettingPolicy::view_any, ()).await?;

    Ok(inertia::render("Settings/Index", ()))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<UpdateSettings>,
) -> laravel::Result<Redirect> {
    user.authorize(SettingPolicy::update, ()).await?;

    if !ALLOWED_PASSWORD_EXPIRY_DAYS.contains(&input.password_expiry_days) {
        invalid!(password_expiry_days => "Choose one of the listed rotation periods.");
    }

    if !ALLOWED_TRUSTED_DEVICE_DAYS.contains(&input.trusted_device_days) {
        invalid!(trusted_device_days => "Choose one of the listed periods.");
    }

    let color = if ALLOWED_SIDEBAR_COLORS.contains(&input.sidebar_color.as_str()) {
        input.sidebar_color
    } else {
        "indigo".to_string()
    };

    Setting::set("site_name", Some(input.site_name.trim().to_string())).await?;
    Setting::set("sidebar_color", Some(color)).await?;

    Setting::set_flag("password_expiry_enabled", input.password_expiry_enabled).await?;
    Setting::set("password_expiry_days", Some(input.password_expiry_days.to_string())).await?;
    Setting::set_flag("two_factor_enabled", input.two_factor_enabled).await?;
    Setting::set("trusted_device_days", Some(input.trusted_device_days.to_string())).await?;

    if input.remove_logo {
        Setting::set("logo_url", None).await?;
    } else if let Some(logo) = input.logo {
        let ext = logo.extension().unwrap_or("png");
        let ts = laravel::now().timestamp().as_millisecond();
        let filename = format!("logo-{ts}.{ext}");
        let fs_path = format!("public/uploads/{filename}");

        tokio::fs::create_dir_all("public/uploads").await?;
        let bytes = logo.bytes().await?;
        tokio::fs::write(&fs_path, &bytes).await?;

        Setting::set("logo_url", Some(format!("/uploads/{filename}"))).await?;
    }

    inertia::flash(
        "toast",
        json!({
            "heading": "Settings Saved",
            "text": "Branding, appearance, and security policies have been updated.",
            "variant": "success",
        }),
    )?;

    Ok(redirect!(edit))
}
