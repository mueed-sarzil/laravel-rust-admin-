use laravel::console::{Console, command};

use crate::actions::payments;

/// Check pending payments with SSLCommerz and settle or close them
#[command("payments:reconcile")]
async fn reconcile(console: &mut Console) -> laravel::Result<()> {
    let changed = payments::reconcile().await?;

    console.info(format!("Updated {changed} pending payment(s)."));

    Ok(())
}
