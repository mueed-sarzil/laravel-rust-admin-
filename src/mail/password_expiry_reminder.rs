use laravel::mail::{Mailable, Message};

pub struct PasswordExpiryReminderEmail {
    pub name: String,
    pub site_name: String,
    pub days_left: i64,
    pub expires_on: String,
    pub change_url: String,
}

impl Mailable for PasswordExpiryReminderEmail {
    fn build(&self) -> laravel::Result<Message> {
        let when = match self.days_left {
            0 => "today".to_string(),
            1 => "tomorrow".to_string(),
            days => format!("in {days} days"),
        };
        let subject = format!("Your {} password expires {when}", self.site_name);

        let html = format!(
            r#"<!DOCTYPE html>
<html>
  <body style="margin:0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif; background:#f4f4f5; padding:32px 16px; color:#18181b;">
    <div style="max-width:520px; margin:0 auto; background:#ffffff; border-radius:16px; border:1px solid #e4e4e7; overflow:hidden;">
      <div style="background:#09090b; padding:24px 32px; color:#ffffff;">
        <div style="font-size:15px; font-weight:700;">{site}</div>
        <div style="font-size:12px; color:#a1a1aa; margin-top:2px;">Password reminder</div>
      </div>
      <div style="padding:32px;">
        <p style="margin:0 0 12px; font-size:15px;">Hi <strong>{name}</strong>,</p>
        <p style="margin:0 0 20px; font-size:15px; line-height:1.6; color:#3f3f46;">
          Your password expires <strong>{when}</strong>, on <strong>{expires_on}</strong>.
          For security, {site} requires a new password regularly.
        </p>
        <div style="text-align:center; margin:0 0 24px; padding:20px; background:#fffbeb; border:1px solid #fde68a; border-radius:12px;">
          <div style="font-size:40px; font-weight:800; color:#b45309; line-height:1;">{days_left}</div>
          <div style="font-size:12px; font-weight:600; color:#92400e; text-transform:uppercase; letter-spacing:1px; margin-top:6px;">days left</div>
        </div>
        <div style="text-align:center; margin:0 0 24px;">
          <a href="{url}" style="display:inline-block; background:#18181b; color:#ffffff; text-decoration:none; font-weight:600; font-size:14px; padding:12px 24px; border-radius:10px;">Change my password</a>
        </div>
        <p style="margin:0; font-size:13px; line-height:1.6; color:#71717a;">
          If you don't change it in time, you'll be asked to choose a new one the next time you sign in.
          Never reuse a password from another website.
        </p>
        <p style="margin:20px 0 0; font-size:12px; color:#a1a1aa;">
          We will never ask for your password by email. If this message looks suspicious, sign in by typing the address yourself instead of clicking the link.
        </p>
      </div>
    </div>
  </body>
</html>"#,
            site = escape(&self.site_name),
            name = escape(&self.name),
            when = when,
            expires_on = escape(&self.expires_on),
            days_left = self.days_left,
            url = escape(&self.change_url),
        );

        let text = format!(
            "Hi {},\n\nYour {} password expires {when}, on {}.\n\nChange it here: {}\n\nIf you don't change it in time, you'll be asked to choose a new one the next time you sign in.\nWe will never ask for your password by email.\n",
            self.name, self.site_name, self.expires_on, self.change_url
        );

        Ok(Message::new().subject(subject).html(html).text(text))
    }
}

fn escape(value: &str) -> String {
    value
        .replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
}
