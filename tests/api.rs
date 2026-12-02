use app::mail::TwoFactorCodeEmail;
use app::models::{ApiToken, Setting, User};
use laravel::mail;
use laravel::model::create;
use laravel::testing::prelude::*;
use laravel::time::ToSpan;

async fn log_in(app: &Application, user: &User) -> String {
    app.post("/api/login")
        .json(json!({ "email": user.email, "password": "password", "device_name": "Test phone" }))
        .await
        .assert_ok()
        .json()["access_token"]
        .as_str()
        .expect("an access token")
        .to_string()
}

#[laravel::test]
async fn the_api_reports_laravels_version(app: Application) {
    app.get("/api/version")
        .await
        .assert_ok()
        .assert_json(json!({ "laravel": laravel::VERSION }));
}

#[laravel::test]
async fn users_can_log_in_and_view_their_profile_with_a_token(app: Application) -> laravel::Result<()> {
    let user = create!(User::factory() { password: "password" }).await?;

    let token = log_in(&app, &user).await;

    app.get("/api/user")
        .token(&token)
        .await
        .assert_ok()
        .assert_json(json!({ "data": { "id": user.id, "email": user.email, "posts_count": 0 } }))
        .assert_json_missing_path("data.password")
        .assert_json_missing_path("data.remember_token");

    app.assert_database_has("api_tokens", json!({ "user_id": user.id, "name": "Test phone" }))
        .await;
    app.assert_database_missing("api_tokens", json!({ "token_hash": token }))
        .await;

    Ok(())
}

#[laravel::test]
async fn the_api_rejects_wrong_passwords(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/api/login")
        .json(json!({ "email": user.email, "password": "wrong-password" }))
        .await
        .assert_unprocessable()
        .assert_json_missing_path("access_token");

    Ok(())
}

#[laravel::test]
async fn profile_endpoints_require_a_valid_token(app: Application) {
    app.get("/api/user")
        .header("accept", "application/json")
        .await
        .assert_unauthorized();
    app.get("/api/user")
        .token("not-a-real-token")
        .await
        .assert_unauthorized();
}

#[laravel::test]
async fn tokens_stop_working_after_they_expire(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let token = log_in(&app, &user).await;

    app.travel((app::models::api_token::LIFETIME_DAYS + 1).days());

    app.get("/api/user").token(&token).await.assert_unauthorized();

    Ok(())
}

#[laravel::test]
async fn logging_out_revokes_the_token(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let token = log_in(&app, &user).await;

    app.post("/api/logout").token(&token).await.assert_no_content();

    app.get("/api/user").token(&token).await.assert_unauthorized();

    Ok(())
}

#[laravel::test]
async fn two_factor_logins_need_the_emailed_code_before_a_token_is_issued(app: Application) -> laravel::Result<()> {
    Setting::set_flag("two_factor_enabled", true).await?;
    let user = User::factory().create().await?;
    let mail = mail::fake();

    let response = app
        .post("/api/login")
        .json(json!({ "email": user.email, "password": "password" }))
        .await;
    response
        .assert_accepted()
        .assert_json(json!({ "two_factor_required": true }))
        .assert_json_missing_path("access_token");
    let challenge = response.json()["challenge"].as_str().unwrap().to_string();
    let code = mail.sent::<TwoFactorCodeEmail>()[0].mailable().code.clone();
    let wrong = if code == "000000" { "111111" } else { "000000" };

    app.post("/api/login/two-factor")
        .json(json!({ "challenge": challenge, "code": wrong }))
        .await
        .assert_unprocessable();

    let token = app
        .post("/api/login/two-factor")
        .json(json!({ "challenge": challenge, "code": code }))
        .await
        .assert_ok()
        .json()["access_token"]
        .as_str()
        .unwrap()
        .to_string();

    app.get("/api/user").token(&token).await.assert_ok();

    app.post("/api/login/two-factor")
        .json(json!({ "challenge": challenge, "code": code }))
        .await
        .assert_unprocessable();

    Ok(())
}

#[laravel::test]
async fn too_many_wrong_codes_cancel_the_api_challenge(app: Application) -> laravel::Result<()> {
    Setting::set_flag("two_factor_enabled", true).await?;
    let user = User::factory().create().await?;
    let mail = mail::fake();

    let challenge = app
        .post("/api/login")
        .json(json!({ "email": user.email, "password": "password" }))
        .await
        .json()["challenge"]
        .as_str()
        .unwrap()
        .to_string();
    let code = mail.sent::<TwoFactorCodeEmail>()[0].mailable().code.clone();
    let wrong = if code == "000000" { "111111" } else { "000000" };

    for _ in 0..5 {
        app.post("/api/login/two-factor")
            .json(json!({ "challenge": challenge, "code": wrong }))
            .await
            .assert_unprocessable();
    }

    app.post("/api/login/two-factor")
        .json(json!({ "challenge": challenge, "code": code }))
        .await
        .assert_unprocessable()
        .assert_json_missing_path("access_token");

    Ok(())
}

#[laravel::test]
async fn users_can_update_their_profile(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let token = log_in(&app, &user).await;

    app.put("/api/user")
        .token(&token)
        .json(json!({ "name": "Rahim Uddin", "email": "Rahim@Example.com" }))
        .await
        .assert_ok()
        .assert_json(json!({ "data": { "name": "Rahim Uddin", "email": "rahim@example.com" } }));

    app.put("/api/user")
        .token(&token)
        .json(json!({ "name": "", "email": "not-an-email" }))
        .await
        .assert_unprocessable();

    Ok(())
}

#[laravel::test]
async fn changing_the_password_signs_out_other_tokens_but_keeps_this_one(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let phone = log_in(&app, &user).await;
    let laptop = log_in(&app, &user).await;

    app.put("/api/user/password")
        .token(&phone)
        .json(json!({
            "current_password": "password",
            "password": "a-new-password",
            "password_confirmation": "a-new-password",
        }))
        .await
        .assert_ok();

    app.get("/api/user").token(&phone).await.assert_ok();
    app.get("/api/user").token(&laptop).await.assert_unauthorized();

    Ok(())
}

#[laravel::test]
async fn expired_passwords_block_the_api_until_changed(app: Application) -> laravel::Result<()> {
    Setting::set_flag("password_expiry_enabled", true).await?;
    Setting::set("password_expiry_days", Some("90".to_string())).await?;
    let user = User::factory().create().await?;
    app.travel(91.days());

    let response = app
        .post("/api/login")
        .json(json!({ "email": user.email, "password": "password" }))
        .await;
    response.assert_ok().assert_json(json!({ "password_expired": true }));
    let token = response.json()["access_token"].as_str().unwrap().to_string();

    app.get("/api/user")
        .token(&token)
        .await
        .assert_forbidden()
        .assert_json(json!({ "code": "password_expired" }));

    app.put("/api/user/password")
        .token(&token)
        .json(json!({
            "current_password": "password",
            "password": "a-new-password",
            "password_confirmation": "a-new-password",
        }))
        .await
        .assert_ok();

    app.get("/api/user").token(&token).await.assert_ok();

    Ok(())
}

#[laravel::test]
async fn changing_the_password_on_the_web_revokes_api_tokens(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let token = log_in(&app, &user).await;

    app.put("/profile/password")
        .acting_as(&user)
        .form([
            ("current_password", "password"),
            ("password", "a-new-password"),
            ("password_confirmation", "a-new-password"),
        ])
        .await
        .assert_redirect();

    app.get("/api/user").token(&token).await.assert_unauthorized();
    assert_eq!(ApiToken::query().count().await?, 0);

    Ok(())
}
