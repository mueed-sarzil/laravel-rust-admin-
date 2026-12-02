use laravel::auth::Auth;
use laravel::hash::Password;
use laravel::inertia::{self, Page};
use laravel::model::create;
use laravel::prelude::*;

use crate::http::handlers::dashboard;
use crate::jobs::SendWelcomeEmail;
use crate::models::{Notification, Role, User};

#[laravel::input]
#[validate(anyone)]
pub struct Registration {
    #[validate(required, max_length(255))]
    name: String,
    #[validate(required, email, max_length(255), unique(User::email))]
    email: String,
    #[validate(required, password, confirmed)]
    password: Password,
}

pub async fn create() -> Page {
    inertia::render("auth/Register", ())
}

pub async fn store(auth: Auth<User>, Valid(form): Valid<Registration>) -> laravel::Result<Redirect> {
    let user = create!(User {
        name: &form.name,
        email: &form.email,
        password: &form.password,
    })
    .await?;

    if let Some(author_role) = Role::query().filter(Role::slug.eq("author")).first().await? {
        user.roles().attach(&author_role).await?;
    }

    SendWelcomeEmail {
        user_id: user.id,
        password: form.password.as_str().to_string(),
    }
    .dispatch()
    .await?;
    Notification::notify_user_created(&user, None).await?;

    auth.login(&user).await?;

    Ok(redirect!(dashboard::show))
}
