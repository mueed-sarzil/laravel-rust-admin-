use laravel::auth::Authenticated;
use laravel::prelude::*;
use serde_json::{Value, json};

use super::{fields, join};
use crate::http::handlers::roles::{self, RoleFilters};
use crate::http::listing::{self, MAX_EXPORT_ROWS, column};
use crate::models::{RolePolicy, User};

pub async fn index(
    Authenticated(user): Authenticated<User>,
    Query(filters): Query<RoleFilters>,
) -> laravel::Result<Json<Value>> {
    user.authorize(RolePolicy::view_any, ()).await?;

    let roles = roles::filtered(&filters)
        .limit(MAX_EXPORT_ROWS as u64 + 1)
        .get()
        .await?;
    let rows = roles
        .iter()
        .map(|role| {
            let data = fields(role);
            json!({
                "name": role.name,
                "slug": role.slug,
                "description": role.description,
                "permissions": join(&data["permissions"], "slug"),
                "users_count": data["users_count"],
            })
        })
        .collect();

    let columns = [
        column("name", "Role", "text"),
        column("slug", "Slug", "text"),
        column("description", "Description", "text"),
        column("permissions", "Permissions", "text"),
        column("users_count", "Users", "number"),
    ];

    Ok(listing::export(&user, "Roles", &filters, &columns, rows))
}
