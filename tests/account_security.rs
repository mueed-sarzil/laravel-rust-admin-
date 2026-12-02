use app::mail::TwoFactorCodeEmail;
use app::models::{Role, Setting, TrustedDevice, User};
use laravel::mail;
use laravel::model::create;
use laravel::testing::prelude::*;

async fn enable_two_factor() -> laravel::Result<()> {
    Setting::set_flag("two_factor_enabled", true).await?;
    Ok(())
}

async fn enable_password_expiry(days: i64) -> laravel::Result<()> {
    Setting::set_flag("password_expiry_enabled", true).await?;
    Setting::set("password_expiry_days", Some(days.to_string())).await?;
    Ok(())
}

fn last_code(mail: &mail::MailFake) -> String {
    mail.sent::<TwoFactorCodeEmail>()
        .last()
        .expect("a two-factor code email")
        .mailable()
        .code
        .clone()
}

#[laravel::test]
async fn logging_in_with_two_factor_enabled_emails_a_code_instead_of_signing_in(
    app: Application,
) -> laravel::Result<()> {
    enable_two_factor().await?;
    let user = User::factory().create().await?;
    let mail = mail::fake();

    app.post("/login")
        .form([("email", user.email.as_str()), ("password", "password")])
        .await
        .assert_redirect_to("/two-factor-challenge")
        .assert_guest();

    mail.assert_sent_where::<TwoFactorCodeEmail>(|sent| {
        sent.has_to(user.email.as_str()) && !sent.subject().contains(&sent.mailable().code)
    });

    Ok(())
}

#[laravel::test]
async fn the_emailed_code_completes_the_login(app: Application) -> laravel::Result<()> {
    enable_two_factor().await?;
    let user = User::factory().create().await?;
    let mail = mail::fake();

    let login = app
        .post("/login")
        .form([("email", user.email.as_str()), ("password", "password")])
        .await;

    app.get("/two-factor-challenge")
        .with_cookies_from(&login)
        .await
        .assert_ok()
        .assert_inertia()
        .component("auth/TwoFactorChallenge");

    app.post("/two-factor-challenge")
        .with_cookies_from(&login)
        .form([("code", last_code(&mail).as_str())])
        .await
        .assert_redirect_to("/dashboard")
        .assert_authenticated_as(&user);

    Ok(())
}

#[laravel::test]
async fn a_wrong_code_is_rejected(app: Application) -> laravel::Result<()> {
    enable_two_factor().await?;
    let user = User::factory().create().await?;
    let mail = mail::fake();

    let login = app
        .post("/login")
        .form([("email", user.email.as_str()), ("password", "password")])
        .await;
    let wrong = if last_code(&mail) == "000000" {
        "111111"
    } else {
        "000000"
    };

    app.post("/two-factor-challenge")
        .with_cookies_from(&login)
        .form([("code", wrong)])
        .await
        .assert_invalid(&["code"])
        .assert_guest();

    Ok(())
}

#[laravel::test]
async fn an_expired_code_is_rejected(app: Application) -> laravel::Result<()> {
    enable_two_factor().await?;
    let user = User::factory().create().await?;
    let mail = mail::fake();

    let login = app
        .post("/login")
        .form([("email", user.email.as_str()), ("password", "password")])
        .await;

    app.travel(11.minutes());

    app.post("/two-factor-challenge")
        .with_cookies_from(&login)
        .form([("code", last_code(&mail).as_str())])
        .await
        .assert_invalid(&["code"])
        .assert_guest();

    Ok(())
}

#[laravel::test]
async fn too_many_wrong_codes_send_the_user_back_to_login(app: Application) -> laravel::Result<()> {
    enable_two_factor().await?;
    let user = User::factory().create().await?;
    let mail = mail::fake();

    let login = app
        .post("/login")
        .form([("email", user.email.as_str()), ("password", "password")])
        .await;
    let wrong = if last_code(&mail) == "000000" {
        "111111"
    } else {
        "000000"
    };

    for _ in 0..5 {
        app.post("/two-factor-challenge")
            .with_cookies_from(&login)
            .form([("code", wrong)])
            .await
            .assert_invalid(&["code"]);
    }

    app.post("/two-factor-challenge")
        .with_cookies_from(&login)
        .form([("code", last_code(&mail).as_str())])
        .await
        .assert_redirect_to("/login")
        .assert_guest();

    Ok(())
}

#[laravel::test]
async fn the_challenge_page_needs_a_pending_login(app: Application) {
    app.get("/two-factor-challenge").await.assert_redirect_to("/login");
}

#[laravel::test]
async fn users_with_an_expired_password_must_change_it(app: Application) -> laravel::Result<()> {
    enable_password_expiry(90).await?;
    let user = create!(User::factory() {
        password_changed_at: laravel::now().minus(91.days()),
    })
    .await?;

    app.get("/dashboard")
        .acting_as(&user)
        .await
        .assert_redirect_to("/password/expired");

    app.get("/password/expired")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("auth/ExpiredPassword");

    app.put("/password/expired")
        .acting_as(&user)
        .form([
            ("current_password", "password"),
            ("password", "N3w-Secure-Passphrase!"),
            ("password_confirmation", "N3w-Secure-Passphrase!"),
        ])
        .await
        .assert_redirect_to("/dashboard");

    let user = User::find(user.id).await?.expect("user");
    app.get("/dashboard").acting_as(&user).await.assert_ok();

    Ok(())
}

#[laravel::test]
async fn an_expired_password_cannot_be_reused(app: Application) -> laravel::Result<()> {
    enable_password_expiry(90).await?;
    let user = create!(User::factory() {
        password_changed_at: laravel::now().minus(91.days()),
    })
    .await?;

    app.put("/password/expired")
        .acting_as(&user)
        .form([
            ("current_password", "password"),
            ("password", "password"),
            ("password_confirmation", "password"),
        ])
        .await
        .assert_invalid(&["password"]);

    Ok(())
}

#[laravel::test]
async fn passwords_do_not_expire_while_the_policy_is_off(app: Application) -> laravel::Result<()> {
    let user = create!(User::factory() {
        password_changed_at: laravel::now().minus(400.days()),
    })
    .await?;

    app.get("/dashboard").acting_as(&user).await.assert_ok();

    Ok(())
}

#[laravel::test]
async fn admins_can_turn_on_both_security_policies(app: Application) -> laravel::Result<()> {
    let admin_role = create!(Role {
        name: "Admin",
        slug: "admin",
        description: None::<String>,
    })
    .await?;
    let admin = User::factory().create().await?;
    admin.roles().sync([admin_role.id]).await?;

    app.post("/settings")
        .acting_as(&admin)
        .form([
            ("site_name", "Blog Manager"),
            ("sidebar_color", "indigo"),
            ("password_expiry_enabled", "1"),
            ("password_expiry_days", "90"),
            ("two_factor_enabled", "1"),
            ("trusted_device_days", "30"),
        ])
        .await
        .assert_redirect_to("/settings");

    let settings = Setting::current().await?;
    assert!(settings.password_expiry_enabled);
    assert_eq!(settings.password_expiry_days, 90);
    assert!(settings.two_factor_enabled);

    Ok(())
}

async fn complete_two_factor_login(
    app: &Application,
    mail: &mail::MailFake,
    user: &User,
    trust_device: bool,
) -> laravel::testing::TestResponse {
    let login = app
        .post("/login")
        .form([("email", user.email.as_str()), ("password", "password")])
        .await;

    app.post("/two-factor-challenge")
        .with_cookies_from(&login)
        .form([
            ("code", last_code(mail).as_str()),
            ("trust_device", if trust_device { "1" } else { "0" }),
        ])
        .await
}

#[laravel::test]
async fn a_trusted_device_skips_the_code_on_the_next_login(app: Application) -> laravel::Result<()> {
    enable_two_factor().await?;
    let user = User::factory().create().await?;
    let mail = mail::fake();

    let verified = complete_two_factor_login(&app, &mail, &user, true).await;
    verified
        .assert_redirect_to("/dashboard")
        .assert_cookie_present("trusted_device");
    let device_cookie = verified.cookie("trusted_device").expect("trusted device cookie");

    app.post("/login")
        .cookie("trusted_device", &device_cookie)
        .form([("email", user.email.as_str()), ("password", "password")])
        .await
        .assert_redirect_to("/dashboard")
        .assert_authenticated_as(&user);

    mail.assert_sent_times::<TwoFactorCodeEmail>(1);

    Ok(())
}

#[laravel::test]
async fn devices_are_not_trusted_unless_the_user_asks(app: Application) -> laravel::Result<()> {
    enable_two_factor().await?;
    let user = User::factory().create().await?;
    let mail = mail::fake();

    complete_two_factor_login(&app, &mail, &user, false)
        .await
        .assert_redirect_to("/dashboard")
        .assert_cookie_missing("trusted_device");

    Ok(())
}

#[laravel::test]
async fn trust_ends_after_the_configured_days(app: Application) -> laravel::Result<()> {
    enable_two_factor().await?;
    let user = User::factory().create().await?;
    let mail = mail::fake();

    let verified = complete_two_factor_login(&app, &mail, &user, true).await;
    let device_cookie = verified.cookie("trusted_device").expect("trusted device cookie");

    app.travel(31.days());

    app.post("/login")
        .cookie("trusted_device", &device_cookie)
        .form([("email", user.email.as_str()), ("password", "password")])
        .await
        .assert_redirect_to("/two-factor-challenge")
        .assert_guest();

    Ok(())
}

#[laravel::test]
async fn a_trusted_device_cookie_only_works_for_its_own_user(app: Application) -> laravel::Result<()> {
    enable_two_factor().await?;
    let owner = User::factory().create().await?;
    let other = User::factory().create().await?;
    let mail = mail::fake();

    let verified = complete_two_factor_login(&app, &mail, &owner, true).await;
    let device_cookie = verified.cookie("trusted_device").expect("trusted device cookie");

    app.post("/login")
        .cookie("trusted_device", &device_cookie)
        .form([("email", other.email.as_str()), ("password", "password")])
        .await
        .assert_redirect_to("/two-factor-challenge")
        .assert_guest();

    Ok(())
}

#[laravel::test]
async fn a_forged_device_token_is_rejected(app: Application) -> laravel::Result<()> {
    enable_two_factor().await?;
    let user = User::factory().create().await?;
    let mail = mail::fake();

    let verified = complete_two_factor_login(&app, &mail, &user, true).await;
    let device_cookie = verified.cookie("trusted_device").expect("trusted device cookie");
    let (id, _) = device_cookie.split_once('|').expect("id|token");

    app.post("/login")
        .cookie("trusted_device", format!("{id}|guessed-token"))
        .form([("email", user.email.as_str()), ("password", "password")])
        .await
        .assert_redirect_to("/two-factor-challenge");

    Ok(())
}

#[laravel::test]
async fn changing_the_password_revokes_trusted_devices(app: Application) -> laravel::Result<()> {
    enable_two_factor().await?;
    let user = User::factory().create().await?;
    let mail = mail::fake();

    let verified = complete_two_factor_login(&app, &mail, &user, true).await;
    let device_cookie = verified.cookie("trusted_device").expect("trusted device cookie");

    app.put("/profile/password")
        .acting_as(&user)
        .form([
            ("current_password", "password"),
            ("password", "password"),
            ("password_confirmation", "password"),
        ])
        .await
        .assert_redirect();

    app.post("/login")
        .cookie("trusted_device", &device_cookie)
        .form([("email", user.email.as_str()), ("password", "password")])
        .await
        .assert_redirect_to("/two-factor-challenge");

    Ok(())
}

#[laravel::test]
async fn users_can_revoke_their_own_trusted_devices_only(app: Application) -> laravel::Result<()> {
    enable_two_factor().await?;
    let owner = User::factory().create().await?;
    let stranger = User::factory().create().await?;
    let mail = mail::fake();

    complete_two_factor_login(&app, &mail, &owner, true).await;
    let device = TrustedDevice::query()
        .filter(TrustedDevice::user_id.eq(owner.id))
        .first()
        .await?
        .expect("trusted device");

    app.delete(format!("/trusted-devices/{}", device.id))
        .acting_as(&stranger)
        .await
        .assert_not_found();

    app.delete(format!("/trusted-devices/{}", device.id))
        .acting_as(&owner)
        .await
        .assert_redirect_to("/profile");

    assert!(TrustedDevice::find(device.id).await?.is_none());

    Ok(())
}

#[laravel::test]
async fn trusted_devices_can_be_turned_off(app: Application) -> laravel::Result<()> {
    enable_two_factor().await?;
    Setting::set("trusted_device_days", Some("0".to_string())).await?;
    let user = User::factory().create().await?;
    let mail = mail::fake();

    complete_two_factor_login(&app, &mail, &user, true)
        .await
        .assert_redirect_to("/dashboard")
        .assert_cookie_missing("trusted_device");

    Ok(())
}
