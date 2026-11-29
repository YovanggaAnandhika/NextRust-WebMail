pub mod migrator;
pub mod orm;

use sqlx::postgres::PgPoolOptions;
use sqlx::PgPool;

pub async fn create_pool(database_url: &str) -> Result<PgPool, sqlx::Error> {
    PgPoolOptions::new()
        .max_connections(30)
        .min_connections(2)
        .connect(database_url)
        .await
}
