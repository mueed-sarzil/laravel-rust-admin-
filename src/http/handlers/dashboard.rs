use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use serde_json::json;

use crate::models::{Permission, Post, PostStatus, Role, User};

#[laravel::auth::page(home)]
pub async fn show(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let total_posts = Post::query().count().await?;
    let published_posts = Post::query()
        .filter(Post::status.eq(PostStatus::Published))
        .count()
        .await?;
    let draft_posts = total_posts - published_posts;
    let publish_rate = if total_posts > 0 {
        (published_posts * 100) / total_posts
    } else {
        0
    };

    let total_users = User::query().count().await?;
    let total_roles = Role::query().count().await?;
    let total_permissions = Permission::query().count().await?;

    let can_edit_any = user.can_perform("posts.edit_any").await?;
    let mut recent_query = Post::query()
        .with(Post::user)
        .order_by(Post::created_at.desc())
        .order_by(Post::id.desc())
        .limit(6);

    if !can_edit_any {
        recent_query = recent_query.filter(Post::status.eq(PostStatus::Published) | Post::user_id.eq(user.id));
    }

    let recent_posts = recent_query.get().await?;

    let authors = User::query()
        .with_count(User::posts)
        .order_by(User::name.asc())
        .get()
        .await?;

    let role_breakdown = Role::query()
        .with_count(Role::users)
        .with_count(Role::permissions)
        .order_by(Role::name.asc())
        .get()
        .await?;

    Ok(inertia::render(
        "Dashboard",
        props! {
            stats => json!({
                "total_posts": total_posts,
                "published_posts": published_posts,
                "draft_posts": draft_posts,
                "publish_rate": publish_rate,
                "total_users": total_users,
                "total_roles": total_roles,
                "total_permissions": total_permissions,
            }),
            recent_posts,
            authors,
            role_breakdown,
        },
    ))
}
