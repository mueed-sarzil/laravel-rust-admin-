use laravel::auth::Authenticated;
use laravel::db::Builder;
use laravel::hash::Password;
use laravel::http::UploadedFile;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use serde::Serialize;
use serde_json::json;

use crate::http::handlers::profile::save_avatar;
use crate::jobs::SendWelcomeEmail;
use crate::models::{ApiToken, Notification, Role, TrustedDevice, User, UserPolicy};

#[laravel::input]
#[validate(authenticated)]
pub struct StoreUser {
    #[validate(required, max_length(255))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(required, email, max_length(255), unique(User::email))]
    pub email: String,
    #[validate(required, password)]
    pub password: Password,
    #[serde(default)]
    #[validate(bail, max_items(50), each(exists(Role::id)))]
    pub role_ids: Vec<i64>,
    #[validate(image, max_kilobytes(2048))]
    pub avatar: Option<UploadedFile>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateUser {
    #[validate(required, max_length(255))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(required, email, max_length(255), unique(User::email, ignore = route("user")))]
    pub email: String,
    #[validate(password)]
    pub password: Option<Password>,
    #[serde(default)]
    #[validate(bail, max_items(50), each(exists(Role::id)))]
    pub role_ids: Vec<i64>,
    #[validate(image, max_kilobytes(2048))]
    pub avatar: Option<UploadedFile>,
    #[serde(default)]
    pub remove_avatar: bool,
}

#[laravel::query]
#[derive(Serialize)]
pub struct UserFilters {
    #[validate(max_length(100))]
    pub q: Option<String>,
    #[validate(max_length(100))]
    pub role: Option<String>,
}

pub async fn index(
    Authenticated(current): Authenticated<User>,
    Query(filters): Query<UserFilters>,
) -> laravel::Result<Page> {
    current.authorize(UserPolicy::view_any, ()).await?;

    let users = filtered(&filters).paginate(10).await?.appends(&filters);
    let roles = Role::query()
        .order_by(Role::name.asc())
        .get()
        .await?
        .into_iter()
        .map(|role| json!({ "value": role.slug, "label": role.name }))
        .collect::<Vec<_>>();

    Ok(inertia::render("Users/Index", props! { users, filters, roles }))
}

/// Users narrowed by the list's filters. Shared with the export.
pub fn filtered(filters: &UserFilters) -> Builder<User> {
    User::query()
        .with(User::roles)
        .with_count(User::posts)
        .filter(
            filters
                .q
                .as_deref()
                .map(|q| User::name.contains(q) | User::email.contains(q)),
        )
        .when_some(filters.role.as_deref(), |query, role| {
            query.has_where(User::roles, Role::slug.eq(role))
        })
        .order_by(User::created_at.desc())
        .order_by(User::id.desc())
}

pub async fn create(Authenticated(current): Authenticated<User>) -> laravel::Result<Page> {
    current.authorize(UserPolicy::create, ()).await?;

    let roles = Role::query().order_by(Role::name.asc()).get().await?;

    Ok(inertia::render("Users/Create", props! { roles }))
}

pub async fn store(
    Authenticated(current): Authenticated<User>,
    Valid(input): Valid<StoreUser>,
) -> laravel::Result<Redirect> {
    current.authorize(UserPolicy::create, ()).await?;

    let mut user = create!(User {
        name: input.name,
        email: input.email,
        email_verified_at: Some(laravel::now()),
        password: &input.password,
    })
    .await?;

    if let Some(avatar) = input.avatar {
        let avatar_url = save_avatar(user.id, avatar).await?;
        update!(user {
            avatar: Some(avatar_url)
        })
        .await?;
    }

    user.roles().sync(&input.role_ids).await?;

    SendWelcomeEmail {
        user_id: user.id,
        password: input.password.as_str().to_string(),
    }
    .dispatch()
    .await?;
    Notification::notify_user_created(&user, Some(&current)).await?;

    inertia::flash(
        "toast",
        json!({
            "heading": "User Created",
            "text": format!("Account for {} created. Welcome email queued & notifications sent.", user.name),
            "variant": "success",
        }),
    )?;

    Ok(redirect!(index))
}

pub async fn edit(Authenticated(current): Authenticated<User>, user: User) -> laravel::Result<Page> {
    current.authorize(UserPolicy::update, &user).await?;

    let user = User::query().with(User::roles).find_or_fail(user.id).await?;
    let roles = Role::query().order_by(Role::name.asc()).get().await?;

    Ok(inertia::render("Users/Edit", props! { user, roles }))
}

pub async fn update(
    Authenticated(current): Authenticated<User>,
    mut user: User,
    Valid(input): Valid<UpdateUser>,
) -> laravel::Result<Redirect> {
    current.authorize(UserPolicy::update, &user).await?;

    let next_avatar = if input.remove_avatar {
        None
    } else if let Some(avatar) = input.avatar {
        Some(save_avatar(user.id, avatar).await?)
    } else {
        user.avatar.clone()
    };

    if let Some(password) = &input.password {
        update!(user {
            name: input.name,
            email: input.email,
            avatar: next_avatar,
            password: password,
            password_changed_at: laravel::now(),
        })
        .await?;
        TrustedDevice::forget_all(&user).await?;
        ApiToken::revoke_all(&user).await?;
    } else {
        update!(user {
            name: input.name,
            email: input.email,
            avatar: next_avatar,
        })
        .await?;
    }

    user.roles().sync(&input.role_ids).await?;

    inertia::flash(
        "toast",
        json!({
            "heading": "User Updated",
            "text": format!("{}'s profile and roles have been updated.", user.name),
            "variant": "success",
        }),
    )?;

    Ok(redirect!(index))
}

pub async fn destroy(Authenticated(current): Authenticated<User>, user: User) -> laravel::Result<Redirect> {
    current.authorize(UserPolicy::delete, &user).await?;

    let name = user.name.clone();
    user.delete().await?;

    inertia::flash(
        "toast",
        json!({
            "heading": "User Deleted",
            "text": format!("{} has been removed.", name),
            "variant": "danger",
        }),
    )?;

    Ok(redirect!(index))
}
