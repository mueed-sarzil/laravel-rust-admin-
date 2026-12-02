use laravel::console::{Console, command};

use crate::actions::password_reminders;
use crate::models::User;

/// Email users whose password expires within 15 days
#[command("passwords:remind")]
async fn remind(
    /// Send a sample reminder to this user's email instead, without changing anything.
    #[arg(long, value_name = "EMAIL")]
    preview: Option<String>,
    console: &mut Console,
) -> laravel::Result<()> {
    if let Some(email) = preview {
        let Some(user) = User::query()
            .filter(User::email.eq(email.to_lowercase()))
            .first()
            .await?
        else {
            console.error(format!("No user has the email {email}."));
            return Ok(());
        };

        password_reminders::send_preview(&user).await?;
        console.success(format!("Sent a sample password reminder to {}.", user.email));

        return Ok(());
    }

    let sent = password_reminders::send_due().await?;

    console.info(format!("Sent {sent} password expiry reminder(s)."));

    Ok(())
}
