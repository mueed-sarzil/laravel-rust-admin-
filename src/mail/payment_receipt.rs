use laravel::mail::{Mailable, Message};

pub struct PaymentReceiptEmail {
    pub name: String,
    pub site_name: String,
    pub amount: String,
    pub purpose: String,
    pub tran_id: String,
    pub method: String,
    pub paid_on: String,
    pub receipt_url: String,
}

impl Mailable for PaymentReceiptEmail {
    fn build(&self) -> laravel::Result<Message> {
        let subject = format!("Payment receipt: {} to {}", self.amount, self.site_name);
        let row = |label: &str, value: &str| {
            format!(
                r#"<tr><td style="padding:10px 0; color:#71717a; font-size:13px;">{label}</td><td style="padding:10px 0; text-align:right; font-size:13px; font-weight:600; color:#18181b;">{}</td></tr>"#,
                escape(value)
            )
        };

        let html = format!(
            r#"<!DOCTYPE html>
<html>
  <body style="margin:0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif; background:#f4f4f5; padding:32px 16px; color:#18181b;">
    <div style="max-width:520px; margin:0 auto; background:#ffffff; border-radius:16px; border:1px solid #e4e4e7; overflow:hidden;">
      <div style="background:#09090b; padding:24px 32px; color:#ffffff;">
        <div style="font-size:15px; font-weight:700;">{site}</div>
        <div style="font-size:12px; color:#a1a1aa; margin-top:2px;">Payment receipt</div>
      </div>
      <div style="padding:32px;">
        <p style="margin:0 0 12px; font-size:15px;">Hi <strong>{name}</strong>,</p>
        <p style="margin:0 0 20px; font-size:15px; line-height:1.6; color:#3f3f46;">Thank you. Your payment was successful.</p>
        <div style="text-align:center; margin:0 0 20px; padding:20px; background:#ecfdf5; border:1px solid #a7f3d0; border-radius:12px;">
          <div style="font-size:12px; font-weight:600; color:#047857; text-transform:uppercase; letter-spacing:1px;">Amount paid</div>
          <div style="font-size:34px; font-weight:800; color:#065f46; margin-top:4px;">{amount}</div>
        </div>
        <table style="width:100%; border-collapse:collapse; border-top:1px solid #f4f4f5;">{rows}</table>
        <div style="text-align:center; margin:24px 0 0;">
          <a href="{url}" style="display:inline-block; background:#18181b; color:#ffffff; text-decoration:none; font-weight:600; font-size:14px; padding:12px 24px; border-radius:10px;">View receipt</a>
        </div>
        <p style="margin:24px 0 0; font-size:12px; color:#a1a1aa;">Keep this email for your records. We never ask for card numbers, PINs or OTPs by email or phone.</p>
      </div>
    </div>
  </body>
</html>"#,
            site = escape(&self.site_name),
            name = escape(&self.name),
            amount = escape(&self.amount),
            url = escape(&self.receipt_url),
            rows = [
                row("Purpose", &self.purpose),
                row("Transaction ID", &self.tran_id),
                row("Paid with", &self.method),
                row("Date", &self.paid_on),
            ]
            .join(""),
        );

        let text = format!(
            "Hi {},\n\nThank you. Your payment of {} to {} was successful.\n\nPurpose: {}\nTransaction ID: {}\nPaid with: {}\nDate: {}\n\nReceipt: {}\n",
            self.name,
            self.amount,
            self.site_name,
            self.purpose,
            self.tran_id,
            self.method,
            self.paid_on,
            self.receipt_url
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
