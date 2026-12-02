use laravel::auth::Authenticated;
use laravel::db::Builder;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use serde::Serialize;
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

#[laravel::query]
#[derive(Serialize)]
pub struct PermissionFilters {
    #[validate(max_length(100))]
    pub q: Option<String>,
}

pub async fn index(
    Authenticated(user): Authenticated<User>,
    Query(filters): Query<PermissionFilters>,
) -> laravel::Result<Page> {
    user.authorize(PermissionPolicy::view_any, ()).await?;

    let permissions = filtered(&filters).paginate(10).await?.appends(&filters);

    Ok(inertia::render("Permissions/Index", props! { permissions, filters }))
}

/// Permissions narrowed by the list's filters. Shared with the export.
pub fn filtered(filters: &PermissionFilters) -> Builder<Permission> {
    Permission::query()
        .with_count(Permission::roles)
        .filter(
            filters.q.as_deref().map(|q| {
                Permission::name.contains(q) | Permission::slug.contains(q) | Permission::description.contains(q)
            }),
        )
        .order_by(Permission::slug.asc())
        .order_by(Permission::id.asc())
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
