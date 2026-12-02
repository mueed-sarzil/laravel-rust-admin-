use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde_json::json;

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

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(PostPolicy::view_any, ()).await?;

    let can_edit_any = user.can_perform("posts.edit_any").await?;
    let mut query = Post::query()
        .with(Post::user)
        .order_by(Post::created_at.desc())
        .order_by(Post::id.desc());

    if !can_edit_any {
        query = query.filter(Post::status.eq(PostStatus::Published) | Post::user_id.eq(user.id));
    }

    let posts = query.paginate(10).await?;

    Ok(inertia::render("Posts/Index", props! { posts }))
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
