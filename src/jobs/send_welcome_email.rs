use laravel::mail;
use laravel::queue::{Queueable, job};

use crate::mail::WelcomeUserEmail;
use crate::models::{Setting, User};

#[derive(Queueable)]
pub struct SendWelcomeEmail {
    pub user_id: i64,
    pub password: String,
}

#[job]
impl SendWelcomeEmail {
    async fn handle(self) -> laravel::Result<()> {
        let Some(user) = User::find(self.user_id).await? else {
            return Ok(());
        };

        let settings = Setting::current().await?;
        let app_url = laravel::config().app.url.trim_end_matches('/').to_string();

        mail::to(&user)
            .send(WelcomeUserEmail {
                name: user.name.clone(),
                email: user.email.clone(),
                password: self.password,
                site_name: settings.site_name,
                login_url: format!("{app_url}/login"),
            })
            .await?;

        Ok(())
    }
}
