use laravel::auth::Authenticated;
use laravel::prelude::*;
use serde_json::{Value, json};

use super::{fields, join};
use crate::http::handlers::users::{self, UserFilters};
use crate::http::listing::{self, MAX_EXPORT_ROWS, column};
use crate::models::{User, UserPolicy};

pub async fn index(
    Authenticated(current): Authenticated<User>,
    Query(filters): Query<UserFilters>,
) -> laravel::Result<Json<Value>> {
    current.authorize(UserPolicy::view_any, ()).await?;

    let users = users::filtered(&filters)
        .limit(MAX_EXPORT_ROWS as u64 + 1)
        .get()
        .await?;
    let rows = users
        .iter()
        .map(|user| {
            let data = fields(user);
            json!({
                "id": user.id,
                "name": user.name,
                "email": user.email,
                "roles": join(&data["roles"], "name"),
                "posts_count": data["posts_count"],
                "verified": if user.email_verified_at.is_some() { "Yes" } else { "No" },
                "created_at": user.created_at,
            })
        })
        .collect();

    let columns = [
        column("id", "ID", "number"),
        column("name", "Name", "text"),
        column("email", "Email", "text"),
        column("roles", "Roles", "text"),
        column("posts_count", "Posts", "number"),
        column("verified", "Verified", "text"),
        column("created_at", "Joined", "date"),
    ];

    Ok(listing::export(&current, "Users", &filters, &columns, rows))
}
