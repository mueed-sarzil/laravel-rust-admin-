use laravel::auth::Authenticated;
use laravel::prelude::*;
use serde_json::{Value, json};

use super::fields;
use crate::http::handlers::posts::{self, PostFilters};
use crate::http::listing::{self, MAX_EXPORT_ROWS, column};
use crate::models::{PostPolicy, User};

pub async fn index(
    Authenticated(user): Authenticated<User>,
    Query(filters): Query<PostFilters>,
) -> laravel::Result<Json<Value>> {
    user.authorize(PostPolicy::view_any, ()).await?;

    let posts = posts::filtered(&user, &filters)
        .await?
        .limit(MAX_EXPORT_ROWS as u64 + 1)
        .get()
        .await?;
    let rows = posts
        .iter()
        .map(|post| {
            let data = fields(post);
            json!({
                "id": post.id,
                "title": post.title,
                "slug": post.slug,
                "status": data["status"],
                "author": data["user"]["name"],
                "published_at": post.published_at,
                "created_at": post.created_at,
            })
        })
        .collect();

    let columns = [
        column("id", "ID", "number"),
        column("title", "Title", "text"),
        column("slug", "Slug", "text"),
        column("status", "Status", "text"),
        column("author", "Author", "text"),
        column("published_at", "Published", "date"),
        column("created_at", "Created", "date"),
    ];

    Ok(listing::export(&user, "Blog posts", &filters, &columns, rows))
}
