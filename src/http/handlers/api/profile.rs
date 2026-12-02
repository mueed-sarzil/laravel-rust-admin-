use laravel::auth::Authenticated;
use laravel::model::update;
use laravel::prelude::*;
use serde_json::{Value, json};

use crate::http::handlers::profile::{UpdateProfile, save_avatar};
use crate::models::{Post, Setting, User};

pub async fn show(Authenticated(user): Authenticated<User>) -> laravel::Result<Json<Value>> {
    Ok(Json(json!({ "data": resource(&user).await? })))
}

pub async fn update(
    Authenticated(mut user): Authenticated<User>,
    Valid(input): Valid<UpdateProfile>,
) -> laravel::Result<Json<Value>> {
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

    Ok(Json(json!({ "data": resource(&user).await? })))
}

/// The signed-in user as API clients see it.
pub async fn resource(user: &User) -> laravel::Result<Value> {
    let settings = Setting::current().await?;
    let password_expires_at = settings
        .password_expiry_enabled
        .then(|| user.password_expires_at(settings.password_expiry_days));

    Ok(json!({
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "avatar": user.avatar,
        "email_verified_at": user.email_verified_at,
        "roles": user.role_slugs().await?,
        "permissions": user.permission_slugs().await?,
        "posts_count": Post::query().filter(Post::user_id.eq(user.id)).count().await?,
        "password_expires_at": password_expires_at,
        "created_at": user.created_at,
        "updated_at": user.updated_at,
    }))
}
