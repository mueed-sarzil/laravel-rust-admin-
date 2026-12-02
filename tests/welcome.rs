use laravel::testing::prelude::*;

#[laravel::test]
async fn the_root_url_renders_the_login_page(app: Application) {
    app.get("/").await.assert_ok().assert_inertia().component("auth/Login");
}
