use laravel::inertia::{self, Props, props};
use laravel::prelude::*;
use serde_json::json;

use crate::models::{Notification, Setting, User};

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        let user: Option<User> = request.user().await?;
        let (roles, permissions, notifications, unread_notifications_count) = match &user {
            Some(user) => {
                let roles = user.role_slugs().await?;
                let permissions = user.permission_slugs().await?;
                let notifications = Notification::query()
                    .filter(Notification::user_id.eq(user.id))
                    .order_by(Notification::created_at.desc())
                    .order_by(Notification::id.desc())
                    .limit(10)
                    .get()
                    .await?;
                let unread = Notification::query()
                    .filter(Notification::user_id.eq(user.id) & Notification::read_at.is_null())
                    .count()
                    .await?;
                (roles, permissions, notifications, unread)
            }
            None => (Vec::new(), Vec::new(), Vec::new(), 0),
        };
        let settings = Setting::current().await?;

        Ok(props! {
            name => settings.site_name.clone(),
            settings,
            notifications,
            unread_notifications_count,
            auth => json!({
                "user": user,
                "roles": roles,
                "permissions": permissions,
            }),
            status => request.session().ok().and_then(|session| session.get::<String>("status")),
        })
    }

    fn error_page(&self) -> Option<&str> {
        Some("Error")
    }
}
