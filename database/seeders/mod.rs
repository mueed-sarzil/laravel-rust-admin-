use std::collections::HashMap;

use laravel::db::seeder;
use laravel::model::create;

use crate::models::{Permission, Post, PostStatus, Role, User};

const PERMISSIONS: &[(&str, &str, &str)] = &[
    ("View Posts", "posts.view", "Browse and read blog posts"),
    ("Create Posts", "posts.create", "Write new blog posts"),
    ("Edit Own Posts", "posts.edit_own", "Edit posts authored by yourself"),
    ("Edit Any Post", "posts.edit_any", "Edit blog posts by any author"),
    (
        "Delete Own Posts",
        "posts.delete_own",
        "Delete posts authored by yourself",
    ),
    ("Delete Any Post", "posts.delete_any", "Delete blog posts by any author"),
    ("Publish Posts", "posts.publish", "Publish or unpublish blog posts"),
    (
        "Manage Users",
        "users.manage",
        "Create, edit, delete users and assign roles",
    ),
    (
        "Manage Roles",
        "roles.manage",
        "Create, edit, delete roles and assign permissions",
    ),
    (
        "Manage Permissions",
        "permissions.manage",
        "Create, edit, and delete permissions",
    ),
    (
        "Manage Payments",
        "payments.manage",
        "View every user's payments and transaction details",
    ),
];

#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    let mut permission_ids = HashMap::new();

    for &(name, slug, description) in PERMISSIONS {
        let permission = Permission::first_or_create(
            Permission::slug.eq(slug),
            create!(Permission {
                name,
                description: Some(description),
                ..
            }),
        )
        .await?;

        permission_ids.insert(slug, permission.id);
    }

    let admin_role = Role::first_or_create(
        Role::slug.eq("admin"),
        create!(Role {
            name: "Admin",
            description: Some("Full access to all blog posts, users, roles, and permissions"),
            ..
        }),
    )
    .await?;

    let editor_role = Role::first_or_create(
        Role::slug.eq("editor"),
        create!(Role {
            name: "Editor",
            description: Some("Can view, create, edit any post, and publish posts"),
            ..
        }),
    )
    .await?;

    let author_role = Role::first_or_create(
        Role::slug.eq("author"),
        create!(Role {
            name: "Author",
            description: Some("Can create, edit, and delete their own blog posts"),
            ..
        }),
    )
    .await?;

    let reader_role = Role::first_or_create(
        Role::slug.eq("reader"),
        create!(Role {
            name: "Reader",
            description: Some("Can browse and read published blog posts"),
            ..
        }),
    )
    .await?;

    let all_perm_ids: Vec<i64> = permission_ids.values().copied().collect();
    admin_role.permissions().sync(&all_perm_ids).await?;

    let editor_perm_ids: Vec<i64> = [
        "posts.view",
        "posts.create",
        "posts.edit_own",
        "posts.edit_any",
        "posts.delete_own",
        "posts.publish",
    ]
    .iter()
    .map(|slug| permission_ids[slug])
    .collect();
    editor_role.permissions().sync(&editor_perm_ids).await?;

    let author_perm_ids: Vec<i64> = ["posts.view", "posts.create", "posts.edit_own", "posts.delete_own"]
        .iter()
        .map(|slug| permission_ids[slug])
        .collect();
    author_role.permissions().sync(&author_perm_ids).await?;

    reader_role.permissions().sync([permission_ids["posts.view"]]).await?;

    let admin = User::first_or_create(
        User::email.eq("admin@example.com"),
        create!(User {
            name: "Admin User",
            email_verified_at: Some(laravel::now()),
            password: "password",
            ..
        }),
    )
    .await?;
    admin.roles().sync([admin_role.id]).await?;

    let editor = User::first_or_create(
        User::email.eq("editor@example.com"),
        create!(User {
            name: "Editor User",
            email_verified_at: Some(laravel::now()),
            password: "password",
            ..
        }),
    )
    .await?;
    editor.roles().sync([editor_role.id]).await?;

    let author = User::first_or_create(
        User::email.eq("author@example.com"),
        create!(User {
            name: "Author User",
            email_verified_at: Some(laravel::now()),
            password: "password",
            ..
        }),
    )
    .await?;
    author.roles().sync([author_role.id]).await?;

    Post::first_or_create(
        Post::slug.eq("welcome-to-laravel-for-rust"),
        create!(Post {
            user: &admin,
            title: "Welcome to Laravel for Rust",
            excerpt: Some("Explore how Laravel's expressive conventions work natively in Rust with compile-time safety."),
            body: "Laravel for Rust brings familiar patterns—models, relationships, migrations, policies, validation, and Inertia—to a compiled, async Rust stack powered by Tokio and Axum.\n\nTry switching between the Admin, Editor, and Author accounts to see Role-Based Access Control (RBAC) in action!",
            status: PostStatus::Published,
            published_at: Some(laravel::now()),
            ..
        }),
    )
    .await?;

    Post::first_or_create(
        Post::slug.eq("understanding-roles-and-permissions"),
        create!(Post {
            user: &editor,
            title: "Understanding Roles and Permissions in Laravel Rust",
            excerpt: Some("A practical guide to modeling many-to-many RBAC with BelongsToMany and Policies."),
            body: "In this project, Users belong to many Roles, and Roles belong to many Permissions.\n\nEvery controller action checks a typed Policy (PostPolicy, UserPolicy, RolePolicy, PermissionPolicy) before reading or mutating records, and shared Inertia props pass the user's active permissions to the React UI.",
            status: PostStatus::Published,
            published_at: Some(laravel::now()),
            ..
        }),
    )
    .await?;

    Post::first_or_create(
        Post::slug.eq("draft-building-fast-apis-in-rust"),
        create!(Post {
            user: &author,
            title: "Draft: Building Fast Full-Stack Apps in Rust",
            excerpt: Some("Work-in-progress notes on Inertia v3, Flux UI, and typed Rust handlers."),
            body: "This post is currently saved as a draft by the Author account. Authors can edit and delete their own drafts, while Editors and Admins can edit and publish any post.",
            status: PostStatus::Draft,
            published_at: None::<laravel::time::Timestamp>,
            ..
        }),
    )
    .await?;

    Ok(())
}
