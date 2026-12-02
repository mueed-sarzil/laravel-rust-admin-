mod handle_inertia_requests;

use laravel::auth::Auth;
use laravel::http::{Next, middleware};
use laravel::prelude::*;

use crate::models::{Setting, User};

pub use handle_inertia_requests::HandleInertiaRequests;

pub const EXPIRED_PASSWORD_PATH: &str = "/password/expired";

#[middleware]
pub async fn ensure_password_is_current(auth: Auth<User>, request: Request, next: Next) -> laravel::Result<Response> {
    let exempt = request.path() == EXPIRED_PASSWORD_PATH || request.path() == "/logout";

    if !exempt && let Some(user) = auth.user().await? {
        let settings = Setting::current().await?;

        if settings.password_expiry_enabled && user.is_password_expired(settings.password_expiry_days) {
            return Ok(Redirect::to(EXPIRED_PASSWORD_PATH).into_response());
        }
    }

    Ok(next.run(request).await)
}

pub const API_PASSWORD_PATH: &str = "/api/user/password";

/// The API counterpart of `ensure_password_is_current`: clients can't follow a redirect to a page,
/// so they get a `403` they can act on, and may still change the password or log out.
#[middleware]
pub async fn ensure_api_password_is_current(
    auth: Auth<User>,
    request: Request,
    next: Next,
) -> laravel::Result<Response> {
    let exempt = request.path() == API_PASSWORD_PATH || request.path() == "/api/logout";

    if !exempt && let Some(user) = auth.user().await? {
        let settings = Setting::current().await?;

        if settings.password_expiry_enabled && user.is_password_expired(settings.password_expiry_days) {
            let body = Json(serde_json::json!({
                "message": "Your password has expired. Change it with PUT /api/user/password to continue.",
                "code": "password_expired",
            }));

            return Ok((StatusCode::FORBIDDEN, body).into_response());
        }
    }

    Ok(next.run(request).await)
}

#[middleware]
pub async fn example_middleware(request: Request, next: Next) -> Response {
    next.run(request).await
}
