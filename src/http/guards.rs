use laravel::auth::RequestGuard;
use laravel::container::singleton;
use laravel::prelude::*;

use crate::models::{ApiToken, User};

#[singleton]
pub struct ApiTokens;

impl RequestGuard for ApiTokens {
    type User = User;

    async fn user(&self, request: &Request) -> laravel::Result<Option<User>> {
        let Some(plain) = request.bearer_token() else {
            return Ok(None);
        };
        let Some(token) = ApiToken::authenticate(plain).await? else {
            return Ok(None);
        };

        User::find(token.user_id).await
    }
}
