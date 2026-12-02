use laravel::auth::policy;
use laravel::model::{BelongsTo, Faker, IntoCreate, create, factory, model};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::User;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum PostStatus {
    Draft,
    Published,
}

#[model]
pub struct Post {
    pub id: i64,
    pub user_id: i64,
    pub title: String,
    pub slug: String,
    pub excerpt: Option<String>,
    pub body: String,
    #[default]
    pub status: PostStatus,
    pub published_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub user: BelongsTo<User>,
}

#[factory(Post)]
pub struct PostFactory;

impl PostFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Post> {
        let title = fake.sentence();
        let slug = format!("post-{}", fake.unique().word());

        create!(Post {
            user: User::factory(),
            title,
            slug,
            excerpt: Some(fake.sentence()),
            body: fake.paragraphs(3),
            status: PostStatus::Draft,
            published_at: None::<Timestamp>,
        })
    }

    pub fn published(self) -> Self {
        self.state(|post, _| post.status(PostStatus::Published).published_at(Some(laravel::now())))
    }
}

pub struct PostPolicy;

#[policy]
impl PostPolicy {
    pub async fn view_any(user: &User) -> laravel::Result<bool> {
        user.can_perform("posts.view").await
    }

    pub async fn view(user: &User, post: &Post) -> laravel::Result<bool> {
        if post.status == PostStatus::Published || post.user_id == user.id {
            return Ok(true);
        }

        user.can_perform("posts.edit_any").await
    }

    pub async fn create(user: &User) -> laravel::Result<bool> {
        user.can_perform("posts.create").await
    }

    pub async fn update(user: &User, post: &Post) -> laravel::Result<bool> {
        if user.can_perform("posts.edit_any").await? {
            return Ok(true);
        }

        if post.user_id == user.id {
            return user.can_perform("posts.edit_own").await;
        }

        Ok(false)
    }

    pub async fn delete(user: &User, post: &Post) -> laravel::Result<bool> {
        if user.can_perform("posts.delete_any").await? {
            return Ok(true);
        }

        if post.user_id == user.id {
            return user.can_perform("posts.delete_own").await;
        }

        Ok(false)
    }

    pub async fn publish(user: &User) -> laravel::Result<bool> {
        user.can_perform("posts.publish").await
    }
}
