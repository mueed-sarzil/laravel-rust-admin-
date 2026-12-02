use laravel::auth::Authenticated;
use laravel::model::update;
use laravel::prelude::*;

use crate::models::{Notification, User};

pub async fn mark_read(
    Authenticated(user): Authenticated<User>,
    mut notification: Notification,
) -> laravel::Result<Redirect> {
    if notification.user_id != user.id {
        return Err(laravel::abort(403));
    }

    if notification.read_at.is_none() {
        update!(notification {
            read_at: Some(laravel::now()),
        })
        .await?;
    }

    if let Some(url) = &notification.action_url {
        return Ok(Redirect::to(url));
    }

    Ok(Redirect::back())
}

pub async fn mark_all_read(Authenticated(user): Authenticated<User>) -> laravel::Result<Redirect> {
    let unread = Notification::query()
        .filter(Notification::user_id.eq(user.id) & Notification::read_at.is_null())
        .get()
        .await?;

    let now = laravel::now();
    for mut item in unread {
        update!(item {
            read_at: Some(now.clone())
        })
        .await?;
    }

    Ok(Redirect::back())
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    notification: Notification,
) -> laravel::Result<Redirect> {
    if notification.user_id != user.id {
        return Err(laravel::abort(403));
    }

    notification.delete().await?;

    Ok(Redirect::back())
}
