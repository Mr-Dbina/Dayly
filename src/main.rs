use std::time::Duration;

use axum::http::{HeaderValue, header};
use daily::api;
use sqlx::postgres::PgPoolOptions;
use tower_http::{services::ServeDir, set_header::SetResponseHeaderLayer};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    dotenvy::dotenv().ok();
    let url = std::env::var("DATABASE_URL").map_err(|_| "DATABASE_URL is missing. Run db.ps1 first.")?;
    let addr = std::env::var("BIND_ADDR").unwrap_or_else(|_| "127.0.0.1:4000".into());

    // Optional here: the server only listens on this computer.
    let password = std::env::var("APP_PASSWORD").ok();

    let db = PgPoolOptions::new().acquire_timeout(Duration::from_secs(3)).connect(&url).await?;
    sqlx::migrate!().run(&db).await?;

    let listener = tokio::net::TcpListener::bind(&addr).await.map_err(|e| format!("cannot listen on {addr}: {e}"))?;
    println!("API ready at http://{addr}");
    // The built web app, for dayly.ps1. "no-cache" makes the browser check for a newer build each time.
    let app = api::router(db, password)
        .fallback_service(ServeDir::new("app/dist"))
        .layer(SetResponseHeaderLayer::if_not_present(header::CACHE_CONTROL, HeaderValue::from_static("no-cache")));
    axum::serve(listener, app).await?;
    Ok(())
}
