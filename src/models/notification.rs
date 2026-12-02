use laravel::model::{BelongsTo, create, model};
use laravel::time::Timestamp;

use crate::models::{Role, User};

#[model]
pub struct Notification {
    pub id: i64,
    pub user_id: i64,
    pub title: String,
    pub message: String,
    #[default]
    pub kind: String,
    pub action_url: Option<String>,
    pub read_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub user: BelongsTo<User>,
}

impl Notification {
    pub async fn notify_user_created(new_user: &User, actor: Option<&User>) -> laravel::Result<()> {
        let site_name = crate::models::Setting::current().await?.site_name;

        // Welcome notification for the newly created user.
        create!(Notification {
            user: new_user,
            title: format!("Welcome to {site_name}!"),
            message: "Your account is ready. Explore your dashboard and start managing blog posts.".to_string(),
            kind: "welcome".to_string(),
            action_url: Some("/dashboard".to_string()),
        })
        .await?;

        // Notify all administrators about the new user account.
        let admins = User::query()
            .has_where(User::roles, Role::slug.eq("admin"))
            .get()
            .await?;

        let actor_suffix = actor.map(|a| format!(" by {}", a.name)).unwrap_or_default();

        for admin in admins {
            if admin.id == new_user.id {
                continue;
            }

            create!(Notification {
                user: &admin,
                title: format!("New user created: {}", new_user.name),
                message: format!(
                    "{} ({}) was added{actor_suffix}. A welcome email has been queued.",
                    new_user.name, new_user.email
                ),
                kind: "user_created".to_string(),
                action_url: Some(format!("/users/{}/edit", new_user.id)),
            })
            .await?;
        }

        Ok(())
    }
}
