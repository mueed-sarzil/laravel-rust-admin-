use laravel::auth::Authenticated;
use laravel::db::Builder;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use serde::Serialize;
use serde_json::json;

use crate::models::{Permission, Role, RolePolicy, User};

#[laravel::input]
#[validate(authenticated)]
pub struct StoreRole {
    #[validate(required, max_length(100), unique(Role::name))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(required, max_length(100), unique(Role::slug))]
    pub slug: String,
    #[validate(max_length(500))]
    pub description: Option<String>,
    #[validate(bail, max_items(100), each(exists(Permission::id)))]
    pub permission_ids: Vec<i64>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateRole {
    #[validate(required, max_length(100), unique(Role::name, ignore = route("role")))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(required, max_length(100), unique(Role::slug, ignore = route("role")))]
    pub slug: String,
    #[validate(max_length(500))]
    pub description: Option<String>,
    #[validate(bail, max_items(100), each(exists(Permission::id)))]
    pub permission_ids: Vec<i64>,
}

#[laravel::query]
#[derive(Serialize)]
pub struct RoleFilters {
    #[validate(max_length(100))]
    pub q: Option<String>,
}

pub async fn index(
    Authenticated(user): Authenticated<User>,
    Query(filters): Query<RoleFilters>,
) -> laravel::Result<Page> {
    user.authorize(RolePolicy::view_any, ()).await?;

    let roles = filtered(&filters).paginate(10).await?.appends(&filters);

    Ok(inertia::render("Roles/Index", props! { roles, filters }))
}

/// Roles narrowed by the list's filters. Shared with the export.
pub fn filtered(filters: &RoleFilters) -> Builder<Role> {
    Role::query()
        .with(Role::permissions)
        .with_count(Role::users)
        .filter(
            filters
                .q
                .as_deref()
                .map(|q| Role::name.contains(q) | Role::slug.contains(q)),
        )
        .order_by(Role::name.asc())
        .order_by(Role::id.asc())
}

pub async fn create(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(RolePolicy::create, ()).await?;

    let permissions = Permission::query().order_by(Permission::slug.asc()).get().await?;

    Ok(inertia::render("Roles/Create", props! { permissions }))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<StoreRole>,
) -> laravel::Result<Redirect> {
    user.authorize(RolePolicy::create, ()).await?;

    let role = create!(Role {
        name: input.name,
        slug: input.slug,
        description: input.description,
    })
    .await?;

    role.permissions().sync(&input.permission_ids).await?;

    inertia::flash(
        "toast",
        json!({
            "heading": "Role Created",
            "text": format!("Role \"{}\" has been created.", role.name),
            "variant": "success",
        }),
    )?;

    Ok(redirect!(index))
}

pub async fn edit(Authenticated(user): Authenticated<User>, role: Role) -> laravel::Result<Page> {
    user.authorize(RolePolicy::update, &role).await?;

    let role = Role::query().with(Role::permissions).find_or_fail(role.id).await?;
    let permissions = Permission::query().order_by(Permission::slug.asc()).get().await?;

    Ok(inertia::render("Roles/Edit", props! { role, permissions }))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut role: Role,
    Valid(input): Valid<UpdateRole>,
) -> laravel::Result<Redirect> {
    user.authorize(RolePolicy::update, &role).await?;

    update!(role {
        name: input.name,
        slug: input.slug,
        description: input.description,
    })
    .await?;

    role.permissions().sync(&input.permission_ids).await?;

    inertia::flash(
        "toast",
        json!({
            "heading": "Role Updated",
            "text": format!("Role \"{}\" and its permissions have been saved.", role.name),
            "variant": "success",
        }),
    )?;

    Ok(redirect!(index))
}

pub async fn destroy(Authenticated(user): Authenticated<User>, role: Role) -> laravel::Result<Redirect> {
    user.authorize(RolePolicy::delete, &role).await?;

    let name = role.name.clone();
    role.delete().await?;

    inertia::flash(
        "toast",
        json!({
            "heading": "Role Deleted",
            "text": format!("Role \"{}\" has been removed.", name),
            "variant": "danger",
        }),
    )?;

    Ok(redirect!(index))
}
