use app::models::{Permission, Post, PostStatus, Role, User};
use laravel::model::create;
use laravel::testing::prelude::*;

async fn make_user_with_role(role_slug: &str, perms: &[&str]) -> laravel::Result<User> {
    let role = Role::first_or_create(
        Role::slug.eq(role_slug),
        create!(Role {
            name: format!("Role {role_slug}"),
            description: None::<String>,
            ..
        }),
    )
    .await?;

    let mut perm_ids = Vec::new();
    for &slug in perms {
        let perm = Permission::first_or_create(
            Permission::slug.eq(slug),
            create!(Permission {
                name: format!("Perm {slug}"),
                description: None::<String>,
                ..
            }),
        )
        .await?;
        perm_ids.push(perm.id);
    }

    role.permissions().sync(&perm_ids).await?;

    let user = User::factory().create().await?;
    user.roles().sync([role.id]).await?;

    Ok(user)
}

#[laravel::test]
async fn authors_can_create_posts_but_cannot_publish_or_manage_users(app: Application) -> laravel::Result<()> {
    let author = make_user_with_role(
        "author",
        &["posts.view", "posts.create", "posts.edit_own", "posts.delete_own"],
    )
    .await?;

    app.post("/posts")
        .acting_as(&author)
        .form([
            ("title", "My First Rust Post"),
            ("slug", "my-first-rust-post"),
            ("excerpt", "Short intro"),
            ("body", "Hello from Laravel for Rust!"),
            ("status", "published"),
        ])
        .await
        .assert_redirect();

    // Without `posts.publish`, the post is forced to draft status.
    app.assert_database_has(
        "posts",
        json!({
            "user_id": author.id,
            "slug": "my-first-rust-post",
            "status": "draft",
        }),
    )
    .await;

    // Authors cannot access user, role, or permission management.
    app.get("/users").acting_as(&author).await.assert_forbidden();
    app.get("/roles").acting_as(&author).await.assert_forbidden();
    app.get("/permissions").acting_as(&author).await.assert_forbidden();

    Ok(())
}

#[laravel::test]
async fn authors_cannot_edit_someone_elses_post(app: Application) -> laravel::Result<()> {
    let author_one = make_user_with_role("author", &["posts.view", "posts.create", "posts.edit_own"]).await?;
    let author_two = make_user_with_role("author", &["posts.view", "posts.create", "posts.edit_own"]).await?;

    let post = create!(Post::factory() {
        user: &author_one,
        title: "Author One Post",
        slug: "author-one-post",
        status: PostStatus::Published,
    })
    .await?;

    app.put(format!("/posts/{}", post.id))
        .acting_as(&author_two)
        .form([
            ("title", "Hijacked"),
            ("slug", "author-one-post"),
            ("body", "Not allowed"),
            ("status", "draft"),
        ])
        .await
        .assert_forbidden();

    Ok(())
}

#[laravel::test]
async fn editors_can_edit_and_publish_any_post(app: Application) -> laravel::Result<()> {
    let author = make_user_with_role("author", &["posts.view", "posts.create"]).await?;
    let editor = make_user_with_role("editor", &["posts.view", "posts.edit_any", "posts.publish"]).await?;

    let post = create!(Post::factory() {
        user: &author,
        title: "Draft Article",
        slug: "draft-article",
        status: PostStatus::Draft,
    })
    .await?;

    app.put(format!("/posts/{}", post.id))
        .acting_as(&editor)
        .form([
            ("title", "Published Article"),
            ("slug", "draft-article"),
            ("body", "Reviewed and published by editor."),
            ("status", "published"),
        ])
        .await
        .assert_redirect();

    app.assert_database_has(
        "posts",
        json!({
            "id": post.id,
            "title": "Published Article",
            "status": "published",
        }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn admins_can_manage_roles_permissions_and_users(app: Application) -> laravel::Result<()> {
    let admin = make_user_with_role("admin", &[]).await?;

    app.post("/permissions")
        .acting_as(&admin)
        .form([
            ("name", "Manage Tags"),
            ("slug", "tags.manage"),
            ("description", "Create and delete blog tags"),
        ])
        .await
        .assert_redirect_to("/permissions");

    let perm = Permission::query()
        .filter(Permission::slug.eq("tags.manage"))
        .first()
        .await?
        .expect("permission created");

    app.post("/roles")
        .acting_as(&admin)
        .json(json!({
            "name": "Tag Manager",
            "slug": "tag_manager",
            "description": "Manages blog tags",
            "permission_ids": [perm.id],
        }))
        .await
        .assert_redirect_to("/roles");

    let role = Role::query()
        .filter(Role::slug.eq("tag_manager"))
        .first()
        .await?
        .expect("role created");

    app.post("/users")
        .acting_as(&admin)
        .json(json!({
            "name": "Jane Doe",
            "email": "jane@example.com",
            "password": "password123",
            "role_ids": [role.id],
        }))
        .await
        .assert_redirect_to("/users");

    let jane = User::query()
        .filter(User::email.eq("jane@example.com"))
        .first()
        .await?
        .expect("user created");

    assert!(jane.has_role("tag_manager").await?);
    assert!(jane.has_permission("tags.manage").await?);

    Ok(())
}
