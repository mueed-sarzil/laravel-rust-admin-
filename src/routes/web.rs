use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::prelude::*;

use crate::http::handlers::auth::{
    expired_passwords, password_reset_links, password_resets, sessions, two_factor_challenges, two_factor_resends,
};
use crate::http::handlers::exports;
use crate::http::handlers::{
    dashboard, notifications, payments, permissions, posts, profile, roles, settings, trusted_devices, users, welcome,
};
use crate::http::middleware::ensure_password_is_current;

pub fn routes(route: &mut Router) {
    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/", welcome::show);

        route.get("/login", sessions::create);
        route.post("/login", sessions::store);

        route.get("/two-factor-challenge", two_factor_challenges::create);
        route.post("/two-factor-challenge", two_factor_challenges::store);
        route.post("/two-factor-challenge/resend", two_factor_resends::store);

        route.get("/forgot-password", password_reset_links::create);
        route.post("/forgot-password", password_reset_links::store);

        route.get("/reset-password/{token}", password_resets::create);
        route.post("/reset-password", password_resets::store);
    });

    route
        .middleware((Authenticate, ensure_password_is_current))
        .group(|route| {
            route.get("/password/expired", expired_passwords::edit);
            route.put("/password/expired", expired_passwords::update);

            route.get("/dashboard", dashboard::show);
            route.post("/logout", sessions::destroy);

            route.get("/profile", profile::edit);
            route.post("/profile", profile::update);
            route.put("/profile/password", profile::update_password);
            route.delete("/trusted-devices/{device}", trusted_devices::destroy);

            route.get("/settings", settings::edit);
            route.post("/settings", settings::update);

            route.post("/notifications/read-all", notifications::mark_all_read);
            route.post("/notifications/{notification}/read", notifications::mark_read);
            route.delete("/notifications/{notification}", notifications::destroy);

            route.get("/posts", posts::index);
            route.get("/posts/export", exports::posts::index);
            route.get("/posts/create", posts::create);
            route.post("/posts", posts::store);
            route.get("/posts/{post}", posts::show);
            route.get("/posts/{post}/edit", posts::edit);
            route.put("/posts/{post}", posts::update);
            route.delete("/posts/{post}", posts::destroy);

            route.get("/payments", payments::index);
            route.get("/payments/export", exports::payments::index);
            route.get("/payments/create", payments::create);
            route.post("/payments", payments::store);
            route.get("/payments/{payment}", payments::show);

            route.get("/users", users::index);
            route.get("/users/export", exports::users::index);
            route.get("/users/create", users::create);
            route.post("/users", users::store);
            route.get("/users/{user}/edit", users::edit);
            route.post("/users/{user}", users::update);
            route.delete("/users/{user}", users::destroy);

            route.get("/roles", roles::index);
            route.get("/roles/export", exports::roles::index);
            route.get("/roles/create", roles::create);
            route.post("/roles", roles::store);
            route.get("/roles/{role}/edit", roles::edit);
            route.put("/roles/{role}", roles::update);
            route.delete("/roles/{role}", roles::destroy);

            route.get("/permissions", permissions::index);
            route.get("/permissions/export", exports::permissions::index);
            route.post("/permissions", permissions::store);
            route.put("/permissions/{permission}", permissions::update);
            route.delete("/permissions/{permission}", permissions::destroy);
        });

    route.fallback(async || laravel::abort(404));
}
