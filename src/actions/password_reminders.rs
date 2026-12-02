use laravel::mail;
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::time::{Timestamp, ToSpan};

use crate::mail::PasswordExpiryReminderEmail;
use crate::models::{Notification, Setting, User};

pub const REMIND_DAYS_BEFORE: i64 = 15;

/// Emails every user whose password expires within the next 15 days, once per password.
/// Returns how many reminders went out.
pub async fn send_due() -> laravel::Result<usize> {
    let settings = Setting::current().await?;

    if !settings.password_expiry_enabled {
        return Ok(0);
    }

    let mut sent = 0;

    for mut user in User::query().get().await? {
        let expires_at = user.password_expires_at(settings.password_expiry_days);
        // Round up, so 14 days and a few hours reads as "14 days left" rather than 13.
        let days_left = (laravel::now().timestamp().diff_in_hours(&expires_at) + 23) / 24;

        // Already-expired passwords are handled at sign-in, so only warn about upcoming ones.
        if expires_at.is_past() || days_left > REMIND_DAYS_BEFORE || user.was_reminded_for_current_password() {
            continue;
        }

        let email = reminder_email(&user, &settings.site_name, days_left, expires_at);

        // One bad address shouldn't stop everyone else's reminder; it's retried on the next run.
        if let Err(error) = mail::to(&user).send(email).await {
            tracing::warn!(user_id = user.id, %error, "couldn't send the password expiry reminder");
            continue;
        }

        create!(Notification {
            user: &user,
            title: "Your password expires soon".to_string(),
            message: format!(
                "Your password expires on {}. Change it now to avoid being locked out.",
                expires_at.format("%B %-d, %Y")
            ),
            kind: "security".to_string(),
            action_url: Some("/profile".to_string()),
        })
        .await?;

        update!(user {
            password_reminder_sent_at: laravel::now()
        })
        .await?;

        sent += 1;
    }

    Ok(sent)
}

/// Sends a sample reminder to one user as if their password expired in 15 days.
/// It changes nothing, so the real reminder still goes out when it's due.
pub async fn send_preview(user: &User) -> laravel::Result<()> {
    let site_name = Setting::current().await?.site_name;
    let expires_at = laravel::now().timestamp().plus(REMIND_DAYS_BEFORE.days());

    mail::to(user)
        .send(reminder_email(user, &site_name, REMIND_DAYS_BEFORE, expires_at))
        .await?;

    Ok(())
}

fn reminder_email(user: &User, site_name: &str, days_left: i64, expires_at: Timestamp) -> PasswordExpiryReminderEmail {
    let app_url = laravel::config().app.url.trim_end_matches('/').to_string();

    PasswordExpiryReminderEmail {
        name: user.name.clone(),
        site_name: site_name.to_string(),
        days_left,
        expires_on: expires_at.format("%B %-d, %Y"),
        change_url: format!("{app_url}/profile"),
    }
}
