use laravel::auth::Authenticated;
use laravel::prelude::*;
use serde_json::{Value, json};

use super::fields;
use crate::http::handlers::permissions::{self, PermissionFilters};
use crate::http::listing::{self, MAX_EXPORT_ROWS, column};
use crate::models::{PermissionPolicy, User};

pub async fn index(
    Authenticated(user): Authenticated<User>,
    Query(filters): Query<PermissionFilters>,
) -> laravel::Result<Json<Value>> {
    user.authorize(PermissionPolicy::view_any, ()).await?;

    let permissions = permissions::filtered(&filters)
        .limit(MAX_EXPORT_ROWS as u64 + 1)
        .get()
        .await?;
    let rows = permissions
        .iter()
        .map(|permission| {
            json!({
                "name": permission.name,
                "slug": permission.slug,
                "description": permission.description,
                "roles_count": fields(permission)["roles_count"],
            })
        })
        .collect();

    let columns = [
        column("name", "Permission", "text"),
        column("slug", "Slug", "text"),
        column("description", "Description", "text"),
        column("roles_count", "Roles", "number"),
    ];

    Ok(listing::export(&user, "Permissions", &filters, &columns, rows))
}
