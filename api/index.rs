//! Vercel entry: the same router as the local server, but a password is required.
use daily::api;
use sqlx::postgres::PgPoolOptions;
use tower::ServiceBuilder;
use vercel_runtime::{Error, axum::VercelLayer};

/// There is no limit on attempts, so a short password could be guessed.
const MIN_PASSWORD: usize = 16;

#[tokio::main]
async fn main() -> Result<(), Error> {
    let url = std::env::var("DATABASE_URL").map_err(|_| "DATABASE_URL is missing")?;
    let password = std::env::var("APP_PASSWORD").map_err(|_| "APP_PASSWORD is missing")?;
    if password.len() < MIN_PASSWORD {
        return Err(format!("APP_PASSWORD needs at least {MIN_PASSWORD} characters").into());
    }

    let db = PgPoolOptions::new().max_connections(2).connect(&url).await?;
    sqlx::migrate!().run(&db).await?;

    let app = ServiceBuilder::new().layer(VercelLayer::new()).service(api::router(db, Some(password)));
    vercel_runtime::run(app).await
}
