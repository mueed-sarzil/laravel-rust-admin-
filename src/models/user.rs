use std::collections::BTreeSet;

use laravel::auth::{Authenticatable, RememberToken, policy};
use laravel::hash::PasswordHash;
use laravel::mail::Address;
use laravel::model::{BelongsToMany, Faker, HasMany, IntoCreate, create, factory, model};
use laravel::time::{Dates, Timestamp, ToSpan};

use crate::models::{Permission, Post, Role};

#[model]
#[derive(Authenticatable)]
pub struct User {
    pub id: i64,
    pub name: String,
    pub email: String,
    pub avatar: Option<String>,
    pub email_verified_at: Option<Timestamp>,
    #[serde(skip)]
    pub password: PasswordHash,
    #[serde(skip)]
    pub remember_token: Option<RememberToken>,
    #[serde(skip)]
    pub password_changed_at: Option<Timestamp>,
    #[serde(skip)]
    pub password_reminder_sent_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to_many]
    pub roles: BelongsToMany<Role>,
    #[has_many]
    pub posts: HasMany<Post>,
}

impl User {
    // Passwords set before this column existed count from account creation...
    pub fn password_set_at(&self) -> Timestamp {
        self.password_changed_at.unwrap_or(self.created_at)
    }

    pub fn password_expires_at(&self, max_age_days: i64) -> Timestamp {
        self.password_set_at().plus(max_age_days.days())
    }

    pub fn is_password_expired(&self, max_age_days: i64) -> bool {
        self.password_expires_at(max_age_days).is_past()
    }

    /// Whether this password's expiry reminder already went out. A new password starts a new cycle.
    pub fn was_reminded_for_current_password(&self) -> bool {
        self.password_reminder_sent_at
            .is_some_and(|sent_at| sent_at > self.password_set_at())
    }

    pub async fn has_role(&self, slug: &str) -> laravel::Result<bool> {
        self.roles().query().filter(Role::slug.eq(slug)).exists().await
    }

    pub async fn has_permission(&self, slug: &str) -> laravel::Result<bool> {
        self.roles()
            .query()
            .has_where(Role::permissions, Permission::slug.eq(slug))
            .exists()
            .await
    }

    pub async fn can_perform(&self, permission: &str) -> laravel::Result<bool> {
        if self.has_role("admin").await? {
            return Ok(true);
        }

        self.has_permission(permission).await
    }

    pub async fn role_slugs(&self) -> laravel::Result<Vec<String>> {
        self.roles().query().order_by(Role::slug.asc()).pluck(Role::slug).await
    }

    pub async fn permission_slugs(&self) -> laravel::Result<Vec<String>> {
        if self.has_role("admin").await? {
            return Permission::query()
                .order_by(Permission::slug.asc())
                .pluck(Permission::slug)
                .await;
        }

        let roles = self.roles().query().with(Role::permissions).get().await?;
        let mut slugs = BTreeSet::new();

        for role in roles {
            for permission in role.permissions.iter() {
                slugs.insert(permission.slug.clone());
            }
        }

        Ok(slugs.into_iter().collect())
    }
}

impl From<&User> for Address {
    fn from(user: &User) -> Self {
        Address::new(&user.email).with_name(&user.name)
    }
}

#[factory(User)]
pub struct UserFactory;

impl UserFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<User> {
        create!(User {
            name: fake.name(),
            email: fake.unique().email(),
            email_verified_at: laravel::now(),
            password: "password",
        })
    }

    pub fn unverified(self) -> Self {
        self.state(|user, _| user.email_verified_at(None::<Timestamp>))
    }
}

pub struct UserPolicy;

#[policy]
impl UserPolicy {
    pub async fn view_any(user: &User) -> laravel::Result<bool> {
        user.can_perform("users.manage").await
    }

    pub async fn create(user: &User) -> laravel::Result<bool> {
        user.can_perform("users.manage").await
    }

    pub async fn update(user: &User, _target: &User) -> laravel::Result<bool> {
        user.can_perform("users.manage").await
    }

    pub async fn delete(user: &User, target: &User) -> laravel::Result<bool> {
        if user.id == target.id {
            return Ok(false);
        }

        user.can_perform("users.manage").await
    }
}
