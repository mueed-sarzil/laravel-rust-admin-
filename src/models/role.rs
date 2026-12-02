use laravel::auth::policy;
use laravel::model::{BelongsToMany, Faker, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::{Permission, User};

#[model]
pub struct Role {
    pub id: i64,
    pub name: String,
    pub slug: String,
    pub description: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to_many]
    pub permissions: BelongsToMany<Permission>,
    #[belongs_to_many]
    pub users: BelongsToMany<User>,
}

#[factory(Role)]
pub struct RoleFactory;

impl RoleFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Role> {
        let word = fake.unique().word();
        create!(Role {
            name: format!("Role {word}"),
            slug: word,
            description: Some("Custom application role".to_string()),
        })
    }
}

pub struct RolePolicy;

#[policy]
impl RolePolicy {
    pub async fn view_any(user: &User) -> laravel::Result<bool> {
        user.can_perform("roles.manage").await
    }

    pub async fn create(user: &User) -> laravel::Result<bool> {
        user.can_perform("roles.manage").await
    }

    pub async fn update(user: &User, _role: &Role) -> laravel::Result<bool> {
        user.can_perform("roles.manage").await
    }

    pub async fn delete(user: &User, role: &Role) -> laravel::Result<bool> {
        if role.slug == "admin" {
            return Ok(false);
        }

        user.can_perform("roles.manage").await
    }
}
