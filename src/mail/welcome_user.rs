use laravel::mail::{Mailable, Message};

pub struct WelcomeUserEmail {
    pub name: String,
    pub email: String,
    pub password: String,
    pub site_name: String,
    pub login_url: String,
}

impl Mailable for WelcomeUserEmail {
    fn build(&self) -> laravel::Result<Message> {
        let subject = format!("Welcome to {}!", self.site_name);
        let html = format!(
            r#"<!DOCTYPE html>
<html>
  <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background:#f4f4f5; padding:32px; color:#18181b;">
    <div style="max-width:560px; margin:0 auto; background:#ffffff; border-radius:12px; border:1px solid #e4e4e7; overflow:hidden;">
      <div style="background:linear-gradient(135deg,#4f46e5,#7c3aed); padding:28px 32px; color:#ffffff;">
        <h1 style="margin:0; font-size:22px; font-weight:700;">Welcome to {site}!</h1>
        <p style="margin:8px 0 0; font-size:14px; opacity:0.9;">Your new account is active and ready to use.</p>
      </div>
      <div style="padding:28px 32px;">
        <p style="margin:0 0 14px; font-size:15px;">Hi <strong>{name}</strong>,</p>
        <p style="margin:0 0 18px; font-size:15px; line-height:1.6; color:#3f3f46;">
          Your account on <strong>{site}</strong> has been created. Here are your login credentials:
        </p>
        <div style="background:#f4f4f5; border:1px solid #e4e4e7; border-radius:10px; padding:16px 20px; margin:18px 0; font-size:14px; line-height:1.8;">
          <div><strong>Name:</strong> {name}</div>
          <div><strong>Email:</strong> {email}</div>
          <div><strong>Password:</strong> <code style="background:#e4e4e7; padding:2px 6px; border-radius:4px; font-family:monospace;">{password}</code></div>
        </div>
        <p style="margin:24px 0;">
          <a href="{login_url}" style="display:inline-block; background:#4f46e5; color:#ffffff; text-decoration:none; font-weight:600; font-size:14px; padding:12px 22px; border-radius:8px;">
            Sign in to Dashboard
          </a>
        </p>
        <p style="margin:24px 0 0; font-size:13px; color:#71717a;">
          Please consider updating your password from My Profile after signing in.
        </p>
      </div>
    </div>
  </body>
</html>"#,
            site = self.site_name,
            name = self.name,
            email = self.email,
            password = self.password,
            login_url = self.login_url,
        );

        let text = format!(
            "Welcome to {}!\n\nHi {},\n\nYour account is ready. Here are your login credentials:\n- Name: {}\n- Email: {}\n- Password: {}\n\nSign in at: {}\n",
            self.site_name, self.name, self.name, self.email, self.password, self.login_url
        );

        Ok(Message::new().subject(subject).html(html).text(text))
    }
}
