use daily::api;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    dotenvy::dotenv().ok();
    let url = std::env::var("DATABASE_URL").map_err(|_| "DATABASE_URL is missing. Run db.ps1 first.")?;
    let addr = std::env::var("BIND_ADDR").unwrap_or_else(|_| "127.0.0.1:4000".into());

    // Optional here: the server only listens on this computer.
    let password = std::env::var("APP_PASSWORD").ok();

    let db = sqlx::PgPool::connect(&url).await?;
    sqlx::migrate!().run(&db).await?;

    let listener = tokio::net::TcpListener::bind(&addr).await.map_err(|e| format!("cannot listen on {addr}: {e}"))?;
    println!("API ready at http://{addr}");
    axum::serve(listener, api::router(db, password)).await?;
    Ok(())
}
