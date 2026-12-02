use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use serde_json::json;

use crate::models::{Permission, PermissionPolicy, User};

#[laravel::input]
#[validate(authenticated)]
pub struct StorePermission {
    #[validate(required, max_length(100), unique(Permission::name))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(required, max_length(100), unique(Permission::slug))]
    pub slug: String,
    #[validate(max_length(500))]
    pub description: Option<String>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct UpdatePermission {
    #[validate(required, max_length(100), unique(Permission::name, ignore = route("permission")))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(required, max_length(100), unique(Permission::slug, ignore = route("permission")))]
    pub slug: String,
    #[validate(max_length(500))]
    pub description: Option<String>,
}

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(PermissionPolicy::view_any, ()).await?;

    let permissions = Permission::query()
        .with_count(Permission::roles)
        .order_by(Permission::slug.asc())
        .order_by(Permission::id.asc())
        .paginate(10)
        .await?;

    Ok(inertia::render("Permissions/Index", props! { permissions }))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<StorePermission>,
) -> laravel::Result<Redirect> {
    user.authorize(PermissionPolicy::create, ()).await?;

    let permission = create!(Permission {
        name: input.name,
        slug: input.slug,
        description: input.description,
    })
    .await?;

    inertia::flash(
        "toast",
        json!({
            "heading": "Permission Created",
            "text": format!("Permission \"{}\" has been added.", permission.slug),
            "variant": "success",
        }),
    )?;

    Ok(redirect!(index))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut permission: Permission,
    Valid(input): Valid<UpdatePermission>,
) -> laravel::Result<Redirect> {
    user.authorize(PermissionPolicy::update, &permission).await?;

    update!(permission {
        name: input.name,
        slug: input.slug,
        description: input.description,
    })
    .await?;

    inertia::flash(
        "toast",
        json!({
            "heading": "Permission Updated",
            "text": format!("Permission \"{}\" has been updated.", permission.slug),
            "variant": "success",
        }),
    )?;

    Ok(redirect!(index))
}

pub async fn destroy(Authenticated(user): Authenticated<User>, permission: Permission) -> laravel::Result<Redirect> {
    user.authorize(PermissionPolicy::delete, &permission).await?;

    let slug = permission.slug.clone();
    permission.delete().await?;

    inertia::flash(
        "toast",
        json!({
            "heading": "Permission Deleted",
            "text": format!("Permission \"{}\" has been removed.", slug),
            "variant": "danger",
        }),
    )?;

    Ok(redirect!(index))
}
