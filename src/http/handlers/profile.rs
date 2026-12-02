use laravel::auth::Authenticated;
use laravel::hash::Password;
use laravel::http::UploadedFile;
use laravel::inertia::{self, Page, props};
use laravel::model::update;
use laravel::prelude::*;
use serde_json::json;

use crate::models::{ApiToken, Post, TrustedDevice, User};

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateProfile {
    #[validate(required, max_length(255))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(required, email, max_length(255), unique(User::email, ignore = user))]
    pub email: String,
    #[validate(image, max_kilobytes(2048))]
    pub avatar: Option<UploadedFile>,
    #[serde(default)]
    pub remove_avatar: bool,
}

#[laravel::input]
#[validate(authenticated)]
pub struct UpdatePassword {
    #[validate(required, current_password)]
    pub current_password: Password,
    #[validate(required, password, confirmed)]
    pub password: Password,
}

pub async fn edit(Authenticated(user): Authenticated<User>, request: Request) -> laravel::Result<Page> {
    let posts_count = Post::query().filter(Post::user_id.eq(user.id)).count().await?;
    let trusted_devices = TrustedDevice::active_for(&user).await?;
    let current_trusted_device_id = TrustedDevice::cookie_id(&request);

    Ok(inertia::render(
        "Profile/Edit",
        props! { posts_count, trusted_devices, current_trusted_device_id },
    ))
}

pub async fn update(
    Authenticated(mut user): Authenticated<User>,
    Valid(input): Valid<UpdateProfile>,
) -> laravel::Result<Redirect> {
    let next_avatar = if input.remove_avatar {
        None
    } else if let Some(avatar) = input.avatar {
        Some(save_avatar(user.id, avatar).await?)
    } else {
        user.avatar.clone()
    };

    update!(user {
        name: input.name,
        email: input.email,
        avatar: next_avatar,
    })
    .await?;

    inertia::flash(
        "toast",
        json!({
            "heading": "Profile Updated",
            "text": "Your account details and photo have been saved.",
            "variant": "success",
        }),
    )?;

    Ok(redirect!(edit))
}

pub async fn update_password(
    Authenticated(mut user): Authenticated<User>,
    Valid(input): Valid<UpdatePassword>,
) -> laravel::Result<Redirect> {
    update!(user {
        password: &input.password,
        password_changed_at: laravel::now(),
    })
    .await?;
    TrustedDevice::forget_all(&user).await?;
    ApiToken::revoke_all(&user).await?;

    inertia::flash(
        "toast",
        json!({
            "heading": "Password Updated",
            "text": "Your password has been changed successfully.",
            "variant": "success",
        }),
    )?;

    Ok(redirect!(edit))
}

pub async fn save_avatar(user_id: i64, file: UploadedFile) -> laravel::Result<String> {
    let ext = file.extension().unwrap_or("png");
    let ts = laravel::now().timestamp().as_millisecond();
    let filename = format!("avatar-{user_id}-{ts}.{ext}");
    let fs_path = format!("public/uploads/{filename}");

    tokio::fs::create_dir_all("public/uploads").await?;
    let bytes = file.bytes().await?;
    tokio::fs::write(&fs_path, &bytes).await?;

    Ok(format!("/uploads/{filename}"))
}
