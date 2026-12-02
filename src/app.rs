use laravel::config::mail::MailerConfig;
use laravel::foundation::ApplicationBuilder;
use laravel::{Application, inertia, model};

use crate::http::middleware::{HandleInertiaRequests, example_middleware};
use crate::mail::{SmtpConfig, SmtpTransport};
use crate::models::User;
use crate::routes;

pub fn configure() -> ApplicationBuilder {
    Application::configure()
        .with_migrations(laravel::db::migrations!("database/migrations"))
        .with_schema(laravel::db::schema!("database/schema"))
        .with_config(|config, env| {
            config.set(SmtpConfig {
                host: env
                    .get::<String>("MAIL_HOST")
                    .unwrap_or_else(|| "127.0.0.1".to_string()),
                port: env.get::<u16>("MAIL_PORT").unwrap_or(2525),
                username: env.get::<String>("MAIL_USERNAME").unwrap_or_default(),
                password: env.get::<String>("MAIL_PASSWORD").unwrap_or_default(),
            });

            config.mail.add_mailer("smtp", MailerConfig::custom("smtp"));
        })
        .with_services(|app| {
            app.mail().extend("smtp", async |app, _mailer| {
                let config = app.config().section::<SmtpConfig>().clone();
                Ok(SmtpTransport { config })
            });
        })
        .with_auth(|auth, _| {
            auth.session::<model::Users<User>>();
        })
        .with_routing(|routing, _| {
            routing
                .web(routes::web::routes)
                .api(routes::api::routes)
                .channels(routes::channels::routes)
                .health("/up");
        })
        .with_middleware(|middleware, _| {
            middleware.web(|web| {
                web.append(inertia::middleware(HandleInertiaRequests))
                    .append(example_middleware);
            });
        })
}

pub fn create() -> Application {
    configure().create()
}
