use app::mail::PaymentReceiptEmail;
use app::models::{Notification, Payment, PaymentStatus, Permission, Role, User};
use laravel::http::client;
use laravel::mail;
use laravel::model::create;
use laravel::testing::prelude::*;
use laravel::time::ToSpan;

const GATEWAY_PAGE: &str = "https://sandbox.sslcommerz.com/EasyCheckOut/testcde1234567890";

fn checkout_opened() -> serde_json::Value {
    json!({ "status": "SUCCESS", "sessionkey": "SESSION", "GatewayPageURL": GATEWAY_PAGE })
}

fn validation(tran_id: &str, amount: &str, risk_level: &str) -> serde_json::Value {
    json!({
        "status": "VALID",
        "tran_id": tran_id,
        "val_id": "VAL123",
        "amount": amount,
        "store_amount": "1462.50",
        "currency": "BDT",
        "bank_tran_id": "BANK123",
        "card_type": "BKASH-BKash",
        "risk_level": risk_level,
        "risk_title": if risk_level == "1" { "High Risk" } else { "Safe" },
    })
}

async fn pending_payment(user: &User, amount: i64) -> laravel::Result<Payment> {
    create!(Payment {
        user,
        tran_id: Payment::new_tran_id(),
        customer_name: user.name.clone(),
        customer_email: user.email.clone(),
        purpose: "Annual membership",
        amount,
        currency: "BDT",
        status: PaymentStatus::Pending,
    })
    .await
}

async fn payment_manager() -> laravel::Result<User> {
    let role = create!(Role {
        name: "Finance",
        slug: "finance",
        description: None::<String>
    })
    .await?;
    let permission = create!(Permission {
        name: "Manage Payments",
        slug: "payments.manage",
        description: None::<String>,
    })
    .await?;
    role.permissions().sync([permission.id]).await?;
    let user = User::factory().create().await?;
    user.roles().sync([role.id]).await?;

    Ok(user)
}

fn pay_form() -> [(&'static str, &'static str); 5] {
    [
        ("amount", "1500.50"),
        ("purpose", "Annual membership"),
        ("phone", "01712345678"),
        ("address", "House 1, Road 2, Gulshan"),
        ("city", "Dhaka"),
    ]
}

#[laravel::test]
async fn the_pay_page_renders(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/payments/create")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Payments/Create")
        .equals("configured", true)
        .equals("sandbox", true);

    Ok(())
}

#[laravel::test]
async fn paying_opens_an_sslcommerz_checkout_for_the_exact_amount(app: Application) -> laravel::Result<()> {
    let http = client::fake().with("sandbox.sslcommerz.com/gwprocess/*", checkout_opened());
    let user = User::factory().create().await?;

    app.post("/payments")
        .acting_as(&user)
        .header("x-inertia", "true")
        .form(pay_form())
        .await
        .assert_status(409)
        .assert_header("x-inertia-location", GATEWAY_PAGE);

    let payment = Payment::query().first().await?.expect("a payment");
    assert_eq!(payment.amount, 150_050);
    assert_eq!(payment.status, PaymentStatus::Pending);
    assert_eq!(payment.user_id, Some(user.id));

    http.assert_sent(|request| {
        request
            .url()
            .starts_with("https://sandbox.sslcommerz.com/gwprocess/v4/api.php")
            && request.data()["total_amount"] == "1500.50"
            && request.data()["currency"] == "BDT"
            && request.data()["tran_id"] == payment.tran_id.as_str()
            && request.data()["store_id"] == "teststore"
    });

    Ok(())
}

#[laravel::test]
async fn amounts_outside_the_gateway_limits_are_rejected(app: Application) -> laravel::Result<()> {
    let http = client::fake();
    let user = User::factory().create().await?;

    for amount in ["5", "500000.01", "1.234", "-100", "abc"] {
        let mut form = pay_form();
        form[0] = ("amount", amount);

        app.post("/payments")
            .acting_as(&user)
            .form(form)
            .await
            .assert_invalid(&["amount"]);
    }

    assert_eq!(Payment::query().count().await?, 0);
    http.assert_sent_count(0);

    Ok(())
}

#[laravel::test]
async fn a_gateway_that_rejects_the_session_fails_the_payment(app: Application) -> laravel::Result<()> {
    let _http = client::fake().with(
        "sandbox.sslcommerz.com/gwprocess/*",
        json!({ "status": "FAILED", "failedreason": "Store Credential Error Or Store is De-active" }),
    );
    let user = User::factory().create().await?;

    app.post("/payments")
        .acting_as(&user)
        .form(pay_form())
        .await
        .assert_invalid(&["amount"]);

    assert_eq!(Payment::query().first().await?.unwrap().status, PaymentStatus::Failed);

    Ok(())
}

#[laravel::test]
async fn a_checkout_url_outside_sslcommerz_is_never_followed(app: Application) -> laravel::Result<()> {
    let _http = client::fake().with(
        "sandbox.sslcommerz.com/gwprocess/*",
        json!({ "status": "SUCCESS", "GatewayPageURL": "https://phishing.example/pay" }),
    );
    let user = User::factory().create().await?;

    app.post("/payments")
        .acting_as(&user)
        .header("x-inertia", "true")
        .form(pay_form())
        .await
        .assert_invalid(&["amount"]);

    Ok(())
}

#[laravel::test]
async fn a_validated_return_marks_the_payment_paid_and_sends_a_receipt(app: Application) -> laravel::Result<()> {
    let mail = mail::fake();
    let user = User::factory().create().await?;
    let payment = pending_payment(&user, 150_000).await?;
    let http = client::fake().with(
        "*/validationserverAPI.php*",
        validation(&payment.tran_id, "1500.00", "0"),
    );

    app.post("/api/payments/sslcommerz/return")
        .form([
            ("tran_id", payment.tran_id.as_str()),
            ("val_id", "VAL123"),
            ("status", "VALID"),
        ])
        .await
        .assert_redirect_to(format!("/payments/{}", payment.id));

    let payment = Payment::find(payment.id).await?.unwrap();
    assert_eq!(payment.status, PaymentStatus::Paid);
    assert_eq!(payment.card_type.as_deref(), Some("BKASH-BKash"));
    assert_eq!(payment.store_amount, Some(146_250));

    http.assert_sent(|request| request.url().contains("val_id=VAL123") && request.url().contains("store_id=teststore"));
    mail.assert_sent_where::<PaymentReceiptEmail>(|sent| sent.has_to(user.email.as_str()));
    assert_eq!(
        Notification::query()
            .filter(Notification::user_id.eq(user.id))
            .count()
            .await?,
        1
    );

    // The IPN for the same payment arrives too; nothing is sent twice.
    app.post("/api/payments/sslcommerz/ipn")
        .form([
            ("tran_id", payment.tran_id.as_str()),
            ("val_id", "VAL123"),
            ("status", "VALID"),
        ])
        .await
        .assert_ok();
    assert_eq!(mail.sent::<PaymentReceiptEmail>().len(), 1);

    Ok(())
}

#[laravel::test]
async fn a_forged_success_without_validation_leaves_the_payment_pending(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let payment = pending_payment(&user, 150_000).await?;
    let _http = client::fake().with("*/validationserverAPI.php*", json!({ "status": "INVALID_TRANSACTION" }));

    app.post("/api/payments/sslcommerz/return")
        .form([("tran_id", payment.tran_id.as_str()), ("status", "VALID")])
        .await
        .assert_redirect();
    app.post("/api/payments/sslcommerz/return")
        .form([
            ("tran_id", payment.tran_id.as_str()),
            ("val_id", "FORGED"),
            ("status", "VALID"),
        ])
        .await
        .assert_redirect();

    assert_eq!(Payment::find(payment.id).await?.unwrap().status, PaymentStatus::Pending);

    Ok(())
}

#[laravel::test]
async fn an_amount_mismatch_or_risky_payment_is_held_for_review(app: Application) -> laravel::Result<()> {
    let mail = mail::fake();
    let user = User::factory().create().await?;
    let underpaid = pending_payment(&user, 150_000).await?;
    let risky = pending_payment(&user, 150_000).await?;
    let _http = client::fake()
        .with("*val_id=UNDERPAID*", validation(&underpaid.tran_id, "15.00", "0"))
        .with("*val_id=RISKY*", validation(&risky.tran_id, "1500.00", "1"));

    for (payment, val_id) in [(&underpaid, "UNDERPAID"), (&risky, "RISKY")] {
        app.post("/api/payments/sslcommerz/ipn")
            .form([
                ("tran_id", payment.tran_id.as_str()),
                ("val_id", val_id),
                ("status", "VALID"),
            ])
            .await
            .assert_ok();

        assert_eq!(Payment::find(payment.id).await?.unwrap().status, PaymentStatus::OnHold);
    }

    mail.assert_nothing_sent();

    Ok(())
}

#[laravel::test]
async fn cancelled_and_failed_returns_close_the_payment_but_never_undo_a_paid_one(
    app: Application,
) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let cancelled = pending_payment(&user, 150_000).await?;
    let failed = pending_payment(&user, 150_000).await?;
    let paid = pending_payment(&user, 150_000).await?;
    let _http = client::fake().with("*/validationserverAPI.php*", validation(&paid.tran_id, "1500.00", "0"));

    app.post("/api/payments/sslcommerz/return")
        .form([("tran_id", cancelled.tran_id.as_str()), ("status", "CANCELLED")])
        .await
        .assert_redirect_to(format!("/payments/{}", cancelled.id));
    app.post("/api/payments/sslcommerz/return")
        .form([
            ("tran_id", failed.tran_id.as_str()),
            ("status", "FAILED"),
            ("error", "Insufficient balance"),
        ])
        .await
        .assert_redirect();
    app.post("/api/payments/sslcommerz/ipn")
        .form([
            ("tran_id", paid.tran_id.as_str()),
            ("val_id", "VAL123"),
            ("status", "VALID"),
        ])
        .await
        .assert_ok();
    app.post("/api/payments/sslcommerz/return")
        .form([("tran_id", paid.tran_id.as_str()), ("status", "FAILED")])
        .await
        .assert_redirect();

    assert_eq!(
        Payment::find(cancelled.id).await?.unwrap().status,
        PaymentStatus::Cancelled
    );
    let failed = Payment::find(failed.id).await?.unwrap();
    assert_eq!(failed.status, PaymentStatus::Failed);
    assert_eq!(failed.failure_reason.as_deref(), Some("Insufficient balance"));
    assert_eq!(Payment::find(paid.id).await?.unwrap().status, PaymentStatus::Paid);

    Ok(())
}

#[laravel::test]
async fn reconciliation_settles_lost_payments_and_closes_abandoned_ones(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let lost = pending_payment(&user, 150_000).await?;
    let abandoned = pending_payment(&user, 150_000).await?;
    let lost_tran_id = lost.tran_id.clone();
    let _http = client::fake()
        .with(
            "*merchantTransIDvalidationAPI.php*",
            move |request: &client::Request| {
                if request.url().contains(&lost_tran_id) {
                    json!({ "APIConnect": "DONE", "no_of_trans_found": 1, "element": [{ "status": "VALID", "val_id": "VAL123", "tran_id": lost_tran_id }] })
                } else {
                    json!({ "APIConnect": "DONE", "no_of_trans_found": 0, "element": [] })
                }
            },
        )
        .with("*/validationserverAPI.php*", validation(&lost.tran_id, "1500.00", "0"));

    app.travel(2.days());

    assert_eq!(app::actions::payments::reconcile().await?, 2);
    assert_eq!(Payment::find(lost.id).await?.unwrap().status, PaymentStatus::Paid);
    assert_eq!(
        Payment::find(abandoned.id).await?.unwrap().status,
        PaymentStatus::Failed
    );

    Ok(())
}

#[laravel::test]
async fn users_only_see_their_own_payments(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let stranger = User::factory().create().await?;
    let manager = payment_manager().await?;
    let payment = pending_payment(&owner, 150_000).await?;

    app.get(format!("/payments/{}", payment.id))
        .acting_as(&owner)
        .await
        .assert_ok();
    app.get(format!("/payments/{}", payment.id))
        .acting_as(&stranger)
        .await
        .assert_forbidden();
    app.get(format!("/payments/{}", payment.id))
        .acting_as(&manager)
        .await
        .assert_ok();

    app.get("/payments")
        .acting_as(&stranger)
        .await
        .assert_inertia()
        .has_count("payments.data", 0);
    app.get("/payments")
        .acting_as(&manager)
        .await
        .assert_inertia()
        .has_count("payments.data", 1)
        .equals("can_manage", true);

    Ok(())
}
