use laravel::mail::{Mailable, Message};

pub struct TwoFactorCodeEmail {
    pub name: String,
    pub code: String,
    pub site_name: String,
    pub expires_in_minutes: i64,
    pub ip_address: String,
}

impl Mailable for TwoFactorCodeEmail {
    fn build(&self) -> laravel::Result<Message> {
        let subject = format!("Your {} sign-in verification code", self.site_name);
        let digits: String = self
            .code
            .chars()
            .map(|digit| {
                format!(
                    r#"<span style="display:inline-block; width:44px; height:52px; line-height:52px; margin:0 3px; background:#f4f4f5; border:1px solid #e4e4e7; border-radius:10px; font-size:26px; font-weight:700; color:#18181b; font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">{digit}</span>"#
                )
            })
            .collect();

        let html = format!(
            r#"<!DOCTYPE html>
<html>
  <body style="margin:0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif; background:#f4f4f5; padding:32px 16px; color:#18181b;">
    <div style="max-width:520px; margin:0 auto; background:#ffffff; border-radius:16px; border:1px solid #e4e4e7; overflow:hidden;">
      <div style="background:#09090b; padding:24px 32px; color:#ffffff;">
        <div style="font-size:15px; font-weight:700;">{site}</div>
        <div style="font-size:12px; color:#a1a1aa; margin-top:2px;">Two-factor authentication</div>
      </div>
      <div style="padding:32px;">
        <p style="margin:0 0 12px; font-size:15px;">Hi <strong>{name}</strong>,</p>
        <p style="margin:0 0 24px; font-size:15px; line-height:1.6; color:#3f3f46;">
          Use this verification code to finish signing in. It expires in <strong>{minutes} minutes</strong>.
        </p>
        <div style="text-align:center; margin:0 0 28px;">{digits}</div>
        <div style="background:#fff7ed; border:1px solid #fed7aa; border-radius:10px; padding:14px 16px; font-size:13px; line-height:1.6; color:#9a3412;">
          Never share this code. Our team will never ask you for it.
          If you didn't try to sign in, change your password right away.
        </div>
        <p style="margin:20px 0 0; font-size:12px; color:#a1a1aa;">Sign-in attempt from IP {ip}.</p>
      </div>
    </div>
  </body>
</html>"#,
            site = escape(&self.site_name),
            name = escape(&self.name),
            minutes = self.expires_in_minutes,
            ip = escape(&self.ip_address),
        );

        let text = format!(
            "Hi {},\n\nYour {} verification code is: {}\n\nIt expires in {} minutes. Never share this code.\nIf you didn't try to sign in, change your password right away.\n\nSign-in attempt from IP {}.\n",
            self.name, self.site_name, self.code, self.expires_in_minutes, self.ip_address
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
