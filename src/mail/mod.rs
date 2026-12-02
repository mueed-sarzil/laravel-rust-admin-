mod password_expiry_reminder;
mod payment_receipt;
mod smtp;
mod two_factor_code;
mod welcome_user;

pub use password_expiry_reminder::PasswordExpiryReminderEmail;
pub use payment_receipt::PaymentReceiptEmail;
pub use smtp::{SmtpConfig, SmtpTransport};
pub use two_factor_code::TwoFactorCodeEmail;
pub use welcome_user::WelcomeUserEmail;
