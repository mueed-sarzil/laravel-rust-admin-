use laravel::auth::Authenticated;
use laravel::inertia;
use laravel::prelude::*;
use serde_json::json;

use crate::http::handlers::profile;
use crate::models::{TrustedDevice, User, trusted_device};

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    Params(id): Params<i64>,
    request: Request,
) -> laravel::Result<Redirect> {
    let Some(device) = TrustedDevice::query()
        .filter(TrustedDevice::id.eq(id) & TrustedDevice::user_id.eq(user.id))
        .first()
        .await?
    else {
        laravel::abort!(404);
    };

    let was_this_browser = TrustedDevice::cookie_id(&request) == Some(device.id);
    device.delete().await?;

    inertia::flash(
        "toast",
        json!({
            "heading": "Device removed",
            "text": "That device will need a verification code the next time it signs in.",
            "variant": "success",
        }),
    )?;

    let redirect = redirect!(profile::edit);

    Ok(if was_this_browser {
        redirect.without_cookie(trusted_device::COOKIE_NAME)
    } else {
        redirect
    })
}
