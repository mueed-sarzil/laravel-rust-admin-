use laravel::auth::policy;
use laravel::model::{BelongsToMany, Faker, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::{Role, User};

#[model]
pub struct Permission {
    pub id: i64,
    pub name: String,
    pub slug: String,
    pub description: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to_many]
    pub roles: BelongsToMany<Role>,
}

#[factory(Permission)]
pub struct PermissionFactory;

impl PermissionFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Permission> {
        let word = fake.unique().word();
        create!(Permission {
            name: format!("Manage {word}"),
            slug: format!("{word}.manage"),
            description: Some(format!("Allows managing {word}")),
        })
    }
}

pub struct PermissionPolicy;

#[policy]
impl PermissionPolicy {
    pub async fn view_any(user: &User) -> laravel::Result<bool> {
        user.can_perform("permissions.manage").await
    }

    pub async fn create(user: &User) -> laravel::Result<bool> {
        user.can_perform("permissions.manage").await
    }

    pub async fn update(user: &User, _permission: &Permission) -> laravel::Result<bool> {
        user.can_perform("permissions.manage").await
    }

    pub async fn delete(user: &User, _permission: &Permission) -> laravel::Result<bool> {
        user.can_perform("permissions.manage").await
    }
}
