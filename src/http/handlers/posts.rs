use laravel::auth::Authenticated;
use laravel::db::Builder;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::time::Timestamp;
use laravel::time::civil::Date;
use serde::Serialize;
use serde_json::json;

use crate::http::listing::{day_end, day_start};
use crate::models::{Post, PostPolicy, PostStatus, User};

#[laravel::input]
#[validate(authenticated)]
pub struct StorePost {
    #[validate(required, max_length(255))]
    pub title: String,
    #[transform(lowercase)]
    #[validate(required, max_length(255), unique(Post::slug))]
    pub slug: String,
    #[validate(max_length(500))]
    pub excerpt: Option<String>,
    #[validate(required)]
    pub body: String,
    pub status: PostStatus,
}

#[laravel::input]
#[validate(authenticated)]
pub struct UpdatePost {
    #[validate(required, max_length(255))]
    pub title: String,
    #[transform(lowercase)]
    #[validate(required, max_length(255), unique(Post::slug, ignore = route("post")))]
    pub slug: String,
    #[validate(max_length(500))]
    pub excerpt: Option<String>,
    #[validate(required)]
    pub body: String,
    pub status: PostStatus,
}

#[laravel::query]
#[derive(Serialize)]
pub struct PostFilters {
    #[validate(max_length(100))]
    pub q: Option<String>,
    pub status: Option<PostStatus>,
    pub author: Option<i64>,
    pub from: Option<Date>,
    pub to: Option<Date>,
}

pub async fn index(
    Authenticated(user): Authenticated<User>,
    Query(filters): Query<PostFilters>,
) -> laravel::Result<Page> {
    user.authorize(PostPolicy::view_any, ()).await?;

    let posts = filtered(&user, &filters).await?.paginate(10).await?.appends(&filters);
    let authors = User::query()
        .has(User::posts)
        .order_by(User::name.asc())
        .get()
        .await?
        .into_iter()
        .map(|author| json!({ "value": author.id.to_string(), "label": author.name }))
        .collect::<Vec<_>>();

    Ok(inertia::render("Posts/Index", props! { posts, filters, authors }))
}

/// The posts this user may see, narrowed by the list's filters. Shared with the export.
pub async fn filtered(user: &User, filters: &PostFilters) -> laravel::Result<Builder<Post>> {
    let mut query = Post::query()
        .with(Post::user)
        .filter(
            filters
                .q
                .as_deref()
                .map(|q| Post::title.contains(q) | Post::slug.contains(q)),
        )
        .filter(filters.status.map(|status| Post::status.eq(status)))
        .filter(filters.author.map(|author| Post::user_id.eq(author)))
        .order_by(Post::created_at.desc())
        .order_by(Post::id.desc());

    if let Some(from) = filters.from {
        query = query.filter(Post::created_at.ge(day_start(from)?));
    }
    if let Some(to) = filters.to {
        query = query.filter(Post::created_at.lt(day_end(to)?));
    }
    if !user.can_perform("posts.edit_any").await? {
        query = query.filter(Post::status.eq(PostStatus::Published) | Post::user_id.eq(user.id));
    }

    Ok(query)
}

pub async fn create(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(PostPolicy::create, ()).await?;

    let can_publish = user.can_perform("posts.publish").await?;

    Ok(inertia::render("Posts/Create", props! { can_publish }))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<StorePost>,
) -> laravel::Result<Redirect> {
    user.authorize(PostPolicy::create, ()).await?;

    let status = resolve_status(&user, input.status).await?;
    let published_at = (status == PostStatus::Published).then(laravel::now);

    let post = create!(Post {
        user: &user,
        title: input.title,
        slug: input.slug,
        excerpt: input.excerpt,
        body: input.body,
        status,
        published_at,
    })
    .await?;

    inertia::flash(
        "toast",
        json!({
            "heading": "Post Saved",
            "text": format!("\"{}\" has been created successfully.", post.title),
            "variant": "success",
        }),
    )?;

    Ok(redirect!(show, &post))
}

pub async fn show(Authenticated(user): Authenticated<User>, post: Post) -> laravel::Result<Page> {
    user.authorize(PostPolicy::view, &post).await?;

    let post = Post::query().with(Post::user).find_or_fail(post.id).await?;
    let can_update = user.can(PostPolicy::update, &post).await?;
    let can_delete = user.can(PostPolicy::delete, &post).await?;

    Ok(inertia::render("Posts/Show", props! { post, can_update, can_delete }))
}

pub async fn edit(Authenticated(user): Authenticated<User>, post: Post) -> laravel::Result<Page> {
    user.authorize(PostPolicy::update, &post).await?;

    let can_publish = user.can_perform("posts.publish").await?;

    Ok(inertia::render("Posts/Edit", props! { post, can_publish }))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut post: Post,
    Valid(input): Valid<UpdatePost>,
) -> laravel::Result<Redirect> {
    user.authorize(PostPolicy::update, &post).await?;

    let status = resolve_status(&user, input.status).await?;
    let published_at: Option<Timestamp> = match status {
        PostStatus::Published => post.published_at.or_else(|| Some(laravel::now().into())),
        PostStatus::Draft => None,
    };

    update!(post {
        title: input.title,
        slug: input.slug,
        excerpt: input.excerpt,
        body: input.body,
        status,
        published_at,
    })
    .await?;

    inertia::flash(
        "toast",
        json!({
            "heading": "Post Updated",
            "text": format!("\"{}\" changes have been saved.", post.title),
            "variant": "success",
        }),
    )?;

    Ok(redirect!(show, &post))
}

pub async fn destroy(Authenticated(user): Authenticated<User>, post: Post) -> laravel::Result<Redirect> {
    user.authorize(PostPolicy::delete, &post).await?;

    let title = post.title.clone();
    post.delete().await?;

    inertia::flash(
        "toast",
        json!({
            "heading": "Post Deleted",
            "text": format!("\"{}\" has been removed.", title),
            "variant": "danger",
        }),
    )?;

    Ok(redirect!(index))
}

async fn resolve_status(user: &User, requested: PostStatus) -> laravel::Result<PostStatus> {
    if requested == PostStatus::Published && !user.can_perform("posts.publish").await? {
        return Ok(PostStatus::Draft);
    }

    Ok(requested)
}
