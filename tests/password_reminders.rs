use app::actions::password_reminders;
use app::mail::PasswordExpiryReminderEmail;
use app::models::{Setting, User};
use laravel::mail;
use laravel::testing::prelude::*;
use laravel::time::ToSpan;

async fn require_new_password_every(days: i64) -> laravel::Result<()> {
    Setting::set_flag("password_expiry_enabled", true).await?;
    Setting::set("password_expiry_days", Some(days.to_string())).await?;
    Ok(())
}

#[laravel::test]
async fn users_are_emailed_fifteen_days_before_their_password_expires(app: Application) -> laravel::Result<()> {
    require_new_password_every(90).await?;
    let user = User::factory().create().await?;
    let mail = mail::fake();

    app.travel(76.days());

    assert_eq!(password_reminders::send_due().await?, 1);
    mail.assert_sent_where::<PasswordExpiryReminderEmail>(|sent| {
        sent.has_to(user.email.as_str()) && sent.mailable().days_left == 14
    });
    app.assert_database_has(
        "notifications",
        json!({ "user_id": user.id, "kind": "security", "action_url": "/profile" }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn nobody_is_reminded_too_early(app: Application) -> laravel::Result<()> {
    require_new_password_every(90).await?;
    User::factory().create().await?;
    let mail = mail::fake();

    app.travel(70.days());

    assert_eq!(password_reminders::send_due().await?, 0);
    mail.assert_nothing_sent();

    Ok(())
}

#[laravel::test]
async fn each_password_is_only_reminded_once(app: Application) -> laravel::Result<()> {
    require_new_password_every(90).await?;
    User::factory().create().await?;
    let mail = mail::fake();

    app.travel(76.days());
    password_reminders::send_due().await?;
    app.travel(5.days());
    password_reminders::send_due().await?;

    assert_eq!(mail.sent::<PasswordExpiryReminderEmail>().len(), 1);

    Ok(())
}

#[laravel::test]
async fn a_new_password_starts_a_new_reminder_cycle(app: Application) -> laravel::Result<()> {
    require_new_password_every(90).await?;
    let user = User::factory().create().await?;
    let mail = mail::fake();

    app.travel(76.days());
    password_reminders::send_due().await?;

    app.put("/profile/password")
        .acting_as(&user)
        .form([
            ("current_password", "password"),
            ("password", "a-new-password"),
            ("password_confirmation", "a-new-password"),
        ])
        .await
        .assert_redirect();

    password_reminders::send_due().await?;
    assert_eq!(mail.sent::<PasswordExpiryReminderEmail>().len(), 1);

    app.travel(76.days());
    password_reminders::send_due().await?;
    assert_eq!(mail.sent::<PasswordExpiryReminderEmail>().len(), 2);

    Ok(())
}

#[laravel::test]
async fn expired_passwords_and_disabled_expiry_send_no_reminders(app: Application) -> laravel::Result<()> {
    User::factory().create().await?;
    let mail = mail::fake();

    app.travel(80.days());
    assert_eq!(password_reminders::send_due().await?, 0);

    require_new_password_every(90).await?;
    app.travel(20.days());
    assert_eq!(password_reminders::send_due().await?, 0);

    mail.assert_nothing_sent();

    Ok(())
}

#[laravel::test]
async fn a_preview_sends_a_sample_without_using_up_the_real_reminder(app: Application) -> laravel::Result<()> {
    require_new_password_every(90).await?;
    let user = User::factory().create().await?;
    let mail = mail::fake();

    password_reminders::send_preview(&user).await?;
    mail.assert_sent_where::<PasswordExpiryReminderEmail>(|sent| {
        sent.has_to(user.email.as_str()) && sent.mailable().days_left == 15
    });

    app.travel(76.days());
    assert_eq!(password_reminders::send_due().await?, 1);

    Ok(())
}
