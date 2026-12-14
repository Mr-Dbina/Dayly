use axum::{
    Json, Router,
    extract::{Path, Query, Request, State, rejection::JsonRejection},
    http::{HeaderMap, HeaderValue, Method, StatusCode, header},
    middleware::{self, Next},
    response::{IntoResponse, Response},
    routing::{delete, get, post, put},
};
use chrono::{Datelike, Days, Months, NaiveDate};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use sqlx::PgPool;
use tower_http::cors::CorsLayer;

use crate::budget::{Summary, summarize};

/// Keeps every sum far from i64 overflow: 100 billion per amount.
const MAX_CENTS: i64 = 10_000_000_000_000;

/// Without a password every request is allowed; only do that on 127.0.0.1.
pub fn router(db: PgPool, password: Option<String>) -> Router {
    let cors = CorsLayer::new()
        .allow_origin(["http://localhost:8081", "http://127.0.0.1:8081"].map(HeaderValue::from_static))
        .allow_methods([Method::GET, Method::POST, Method::PUT, Method::DELETE])
        .allow_headers([header::CONTENT_TYPE, header::AUTHORIZATION]);
    let auth = middleware::from_fn(move |req: Request, next: Next| {
        let allowed = password.as_deref().is_none_or(|p| has_password(req.headers(), p));
        async move { if allowed { next.run(req).await } else { AppError::Locked.into_response() } }
    });
    Router::new()
        .route("/api/v1/months/{month}", get(get_month).put(put_month))
        .route("/api/v1/months/{month}/items", post(add_item))
        .route("/api/v1/months/{month}/copy", post(copy_last_month))
        .route("/api/v1/totals", get(get_totals))
        .route("/api/v1/items/{id}", put(update_item).delete(delete_item))
        .route("/api/v1/spending", post(add_spending))
        .route("/api/v1/spending/{id}", delete(delete_spending))
        .route_layer(auth)
        .route("/health", get(async || ok(json!({ "status": "ok" }))))
        .layer(cors)
        .with_state(db)
}

/// Compares every byte, so the reply time does not show how much of a guess was right.
fn has_password(headers: &HeaderMap, password: &str) -> bool {
    let sent = headers.get(header::AUTHORIZATION).and_then(|v| v.as_bytes().strip_prefix(b"Bearer ")).unwrap_or_default();
    sent.len() == password.len() && sent.iter().zip(password.as_bytes()).fold(0, |diff, (a, b)| diff | (a ^ b)) == 0
}

// ---- responses ----

fn ok(data: impl Serialize) -> Json<Value> {
    Json(json!({ "success": true, "data": data, "error": null }))
}

#[derive(Debug)]
enum AppError {
    Invalid(String),
    Locked,
    NotFound,
    Db(sqlx::Error),
}

impl From<sqlx::Error> for AppError {
    fn from(e: sqlx::Error) -> Self {
        Self::Db(e)
    }
}

impl From<JsonRejection> for AppError {
    fn from(e: JsonRejection) -> Self {
        Self::Invalid(e.body_text())
    }
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (status, code, message) = match self {
            Self::Invalid(m) => (StatusCode::BAD_REQUEST, "VALIDATION_ERROR", m),
            Self::Locked => (StatusCode::UNAUTHORIZED, "LOCKED", "Wrong password.".into()),
            Self::NotFound => (StatusCode::NOT_FOUND, "NOT_FOUND", "That entry no longer exists.".into()),
            Self::Db(e) => {
                eprintln!("database error: {e}");
                (StatusCode::INTERNAL_SERVER_ERROR, "SERVER_ERROR", "Something went wrong. Please try again.".into())
            }
        };
        (status, Json(json!({ "success": false, "data": null, "error": { "code": code, "message": message } }))).into_response()
    }
}

type Reply = Result<Json<Value>, AppError>;
type Body<T> = Result<Json<T>, JsonRejection>;

// ---- validation ----

fn invalid<T>(message: &str) -> Result<T, AppError> {
    Err(AppError::Invalid(message.into()))
}

fn check_date(date: NaiveDate) -> Result<NaiveDate, AppError> {
    if (2000..=2100).contains(&date.year()) { Ok(date) } else { invalid("The year must be between 2000 and 2100.") }
}

/// "2026-11" to 2026-11-01
fn parse_month(month: &str) -> Result<NaiveDate, AppError> {
    match NaiveDate::parse_from_str(&format!("{month}-01"), "%Y-%m-%d") {
        Ok(date) => check_date(date),
        Err(_) => invalid("The month must look like 2026-11."),
    }
}

fn check_money(cents: i64) -> Result<i64, AppError> {
    if (0..=MAX_CENTS).contains(&cents) { Ok(cents) } else { invalid("The amount must be between 0 and 100 billion.") }
}

fn check_name(name: &str) -> Result<&str, AppError> {
    let name = name.trim();
    if (1..=100).contains(&name.chars().count()) { Ok(name) } else { invalid("Enter a name of up to 100 characters.") }
}

fn check_due_day(day: Option<i16>) -> Result<Option<i16>, AppError> {
    if day.is_none_or(|d| (1..=31).contains(&d)) { Ok(day) } else { invalid("The due day must be between 1 and 31.") }
}

// ---- months ----

#[derive(Serialize, sqlx::FromRow)]
struct Item {
    id: i64,
    category: String,
    name: String,
    budget_cents: i64,
    actual_cents: Option<i64>,
    due_day: Option<i16>,
    done_on: Option<NaiveDate>,
}

#[derive(Serialize, sqlx::FromRow)]
struct Spending {
    id: i64,
    spent_on: NaiveDate,
    name: String,
    amount_cents: i64,
}

#[derive(Serialize)]
struct MonthView {
    income_cents: i64,
    cushion_cents: i64,
    items: Vec<Item>,
    spending: Vec<Spending>,
    summary: Summary,
    /// This month is still empty and last month has a plan to copy.
    can_copy: bool,
}

#[derive(Deserialize)]
struct Today {
    /// The user's own date, so the day changes at their midnight and not the server's.
    today: NaiveDate,
}

async fn get_month(State(db): State<PgPool>, Path(month): Path<String>, Query(q): Query<Today>) -> Reply {
    let month = parse_month(&month)?;
    let (income_cents, cushion_cents): (i64, i64) =
        sqlx::query_as("SELECT income_cents, cushion_cents FROM months WHERE month = $1")
            .bind(month)
            .fetch_optional(&db)
            .await?
            .unwrap_or_default();
    let items: Vec<Item> =
        sqlx::query_as("SELECT id, category, name, budget_cents, actual_cents, due_day, done_on FROM items WHERE month = $1 ORDER BY id")
            .bind(month)
            .fetch_all(&db)
            .await?;
    let spending: Vec<Spending> = sqlx::query_as(
        "SELECT id, spent_on, name, amount_cents FROM spending WHERE spent_on >= $1 AND spent_on < $2 ORDER BY spent_on, id",
    )
    .bind(month)
    .bind(month + Months::new(1))
    .fetch_all(&db)
    .await?;

    // A planned amount stays reserved until the real amount is logged.
    let planned: i64 = items.iter().map(|i| i.actual_cents.unwrap_or(i.budget_cents)).sum();
    let by_day: Vec<_> = spending.iter().map(|s| (s.spent_on, s.amount_cents)).collect();
    let summary = summarize(month, q.today, income_cents - planned - cushion_cents, &by_day);
    let can_copy = income_cents == 0 && items.is_empty() && has_plan(&db, month - Months::new(1)).await?;
    Ok(ok(MonthView { income_cents, cushion_cents, items, spending, summary, can_copy }))
}

async fn has_plan(db: impl sqlx::PgExecutor<'_>, month: NaiveDate) -> Result<bool, sqlx::Error> {
    sqlx::query_scalar(
        "SELECT EXISTS (SELECT 1 FROM months WHERE month = $1 AND income_cents > 0)
             OR EXISTS (SELECT 1 FROM items WHERE month = $1)",
    )
    .bind(month)
    .fetch_one(db)
    .await
}

/// Fills an empty month with last month's income, cushion and items. Real amounts start empty.
async fn copy_last_month(State(db): State<PgPool>, Path(month): Path<String>) -> Reply {
    let month = parse_month(&month)?;
    let last = month - Months::new(1);
    let mut tx = db.begin().await?;
    sqlx::query("INSERT INTO months (month) VALUES ($1) ON CONFLICT DO NOTHING").bind(month).execute(&mut *tx).await?;
    // The lock makes a second tap wait, and then find the month already filled.
    sqlx::query("SELECT 1 FROM months WHERE month = $1 FOR UPDATE").bind(month).execute(&mut *tx).await?;
    if has_plan(&mut *tx, month).await? {
        return invalid("This month already has a budget.");
    }
    if !has_plan(&mut *tx, last).await? {
        return invalid("Last month has no budget to copy.");
    }
    sqlx::query(
        "UPDATE months SET income_cents = l.income_cents, cushion_cents = l.cushion_cents
         FROM months l WHERE months.month = $1 AND l.month = $2",
    )
    .bind(month)
    .bind(last)
    .execute(&mut *tx)
    .await?;
    sqlx::query(
        "INSERT INTO items (month, category, name, budget_cents, due_day)
         SELECT $1, category, name, budget_cents, due_day FROM items WHERE month = $2 ORDER BY id",
    )
    .bind(month)
    .bind(last)
    .execute(&mut *tx)
    .await?;
    tx.commit().await?;
    Ok(ok(()))
}

#[derive(Deserialize)]
struct MonthInput {
    income_cents: i64,
    cushion_cents: i64,
}

async fn put_month(State(db): State<PgPool>, Path(month): Path<String>, body: Body<MonthInput>) -> Reply {
    let (month, Json(b)) = (parse_month(&month)?, body?);
    sqlx::query(
        "INSERT INTO months (month, income_cents, cushion_cents) VALUES ($1, $2, $3)
         ON CONFLICT (month) DO UPDATE SET income_cents = $2, cushion_cents = $3",
    )
    .bind(month)
    .bind(check_money(b.income_cents)?)
    .bind(check_money(b.cushion_cents)?)
    .execute(&db)
    .await?;
    Ok(ok(()))
}

// ---- plan items ----

#[derive(Deserialize)]
#[serde(rename_all = "lowercase")]
enum Category {
    Bill,
    Expense,
    Debt,
    Savings,
}

#[derive(Deserialize)]
struct NewItem {
    category: Category,
    name: String,
    budget_cents: i64,
    due_day: Option<i16>,
}

async fn add_item(State(db): State<PgPool>, Path(month): Path<String>, body: Body<NewItem>) -> Reply {
    let (month, Json(b)) = (parse_month(&month)?, body?);
    let (name, budget, due_day) = (check_name(&b.name)?, check_money(b.budget_cents)?, check_due_day(b.due_day)?);
    let category = match b.category {
        Category::Bill => "bill",
        Category::Expense => "expense",
        Category::Debt => "debt",
        Category::Savings => "savings",
    };
    let mut tx = db.begin().await?;
    sqlx::query("INSERT INTO months (month) VALUES ($1) ON CONFLICT DO NOTHING").bind(month).execute(&mut *tx).await?;
    sqlx::query("INSERT INTO items (month, category, name, budget_cents, due_day) VALUES ($1, $2, $3, $4, $5)")
        .bind(month)
        .bind(category)
        .bind(name)
        .bind(budget)
        .bind(due_day)
        .execute(&mut *tx)
        .await?;
    tx.commit().await?;
    Ok(ok(()))
}

#[derive(Deserialize)]
struct ItemInput {
    name: String,
    budget_cents: i64,
    actual_cents: Option<i64>,
    due_day: Option<i16>,
    /// The day it was paid, spent or saved. Only kept together with a real amount.
    done_on: Option<NaiveDate>,
}

async fn update_item(State(db): State<PgPool>, Path(id): Path<i64>, body: Body<ItemInput>) -> Reply {
    let Json(b) = body?;
    let done = sqlx::query(
        "UPDATE items SET name = $2, budget_cents = $3, actual_cents = $4, due_day = $5,
             done_on = CASE WHEN $4 IS NULL THEN NULL ELSE COALESCE($6, done_on, CURRENT_DATE) END
         WHERE id = $1",
    )
        .bind(id)
        .bind(check_name(&b.name)?)
        .bind(check_money(b.budget_cents)?)
        .bind(b.actual_cents.map(check_money).transpose()?)
        .bind(check_due_day(b.due_day)?)
        .bind(b.done_on.map(check_date).transpose()?)
        .execute(&db)
        .await?;
    found(done.rows_affected())
}

async fn delete_item(State(db): State<PgPool>, Path(id): Path<i64>) -> Reply {
    found(sqlx::query("DELETE FROM items WHERE id = $1").bind(id).execute(&db).await?.rows_affected())
}

fn found(rows: u64) -> Reply {
    if rows == 0 { Err(AppError::NotFound) } else { Ok(ok(())) }
}

// ---- daily spending ----

#[derive(Deserialize)]
struct NewSpending {
    spent_on: NaiveDate,
    name: String,
    amount_cents: i64,
}

async fn add_spending(State(db): State<PgPool>, body: Body<NewSpending>) -> Reply {
    let Json(b) = body?;
    if b.amount_cents == 0 {
        return invalid("Enter an amount above 0.");
    }
    sqlx::query("INSERT INTO spending (spent_on, name, amount_cents) VALUES ($1, $2, $3)")
        .bind(check_date(b.spent_on)?)
        .bind(check_name(&b.name)?)
        .bind(check_money(b.amount_cents)?)
        .execute(&db)
        .await?;
    Ok(ok(()))
}

async fn delete_spending(State(db): State<PgPool>, Path(id): Path<i64>) -> Reply {
    found(sqlx::query("DELETE FROM spending WHERE id = $1").bind(id).execute(&db).await?.rows_affected())
}

// ---- totals ----

#[derive(Serialize, sqlx::FromRow)]
struct DayTotal {
    day: NaiveDate,
    /// Things bought that day.
    bought: i64,
    /// Bills, debts and regular expenses paid that day.
    paid: i64,
    saved: i64,
}

/// What was spent and saved per day, for the year of `today` and the whole week around it.
async fn get_totals(State(db): State<PgPool>, Query(q): Query<Today>) -> Reply {
    let today = check_date(q.today)?;
    let sunday = today - Days::new(today.weekday().num_days_from_sunday().into());
    let january = today - Days::new(today.ordinal0().into());
    let next_january = january + Months::new(12);
    let rows: Vec<DayTotal> = sqlx::query_as(
        "SELECT day, SUM(bought)::BIGINT AS bought, SUM(paid)::BIGINT AS paid, SUM(saved)::BIGINT AS saved
         FROM (
             SELECT spent_on AS day, amount_cents AS bought, 0 AS paid, 0 AS saved FROM spending
             UNION ALL
             SELECT done_on, 0,
                 CASE WHEN category = 'savings' THEN 0 ELSE actual_cents END,
                 CASE WHEN category = 'savings' THEN actual_cents ELSE 0 END
             FROM items WHERE actual_cents IS NOT NULL
         ) entries
         WHERE day >= $1 AND day < $2 GROUP BY day ORDER BY day",
    )
    .bind(january.min(sunday))
    .bind(next_january.max(sunday + Days::new(7)))
    .fetch_all(&db)
    .await?;
    Ok(ok(rows))
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::{body::Body as HttpBody, http::Request};
    use tower::ServiceExt;

    async fn call(db: &PgPool, method: &str, path: &str, body: Value) -> (u16, Value) {
        let req = Request::builder()
            .method(method)
            .uri(format!("/api/v1{path}"))
            .header("content-type", "application/json")
            .body(HttpBody::from(body.to_string()))
            .unwrap();
        let res = router(db.clone(), None).oneshot(req).await.unwrap();
        let status = res.status().as_u16();
        let bytes = axum::body::to_bytes(res.into_body(), usize::MAX).await.unwrap();
        (status, serde_json::from_slice(&bytes).unwrap())
    }

    #[sqlx::test]
    async fn the_32000_example_works_end_to_end(db: PgPool) {
        let month = json!({ "income_cents": 3_200_000, "cushion_cents": 0 });
        assert_eq!(call(&db, "PUT", "/months/2026-11", month).await.0, 200);
        for (category, cents) in [("bill", 736_000), ("expense", 413_000), ("debt", 505_000), ("savings", 1_120_000)] {
            let item = json!({ "category": category, "name": category, "budget_cents": cents });
            assert_eq!(call(&db, "POST", "/months/2026-11/items", item).await.0, 200);
        }
        let view = "/months/2026-11?today=2026-11-01";
        let (_, before) = call(&db, "GET", view, json!(null)).await;
        assert_eq!(before["data"]["summary"]["amount_left"], 426_000);

        // Logging the real bill, ₱10 under plan, frees ₱10.
        let id = &before["data"]["items"][0]["id"];
        let actual = json!({ "name": "Bills", "budget_cents": 736_000, "actual_cents": 735_000 });
        assert_eq!(call(&db, "PUT", &format!("/items/{id}"), actual).await.0, 200);
        // October's spending must not count in November.
        for (day, cents) in [("2026-11-01", 4_233), ("2026-10-31", 99_900)] {
            let spend = json!({ "spent_on": day, "name": "Lunch", "amount_cents": cents });
            assert_eq!(call(&db, "POST", "/spending", spend).await.0, 200);
        }
        let (_, after) = call(&db, "GET", view, json!(null)).await;
        let s = &after["data"]["summary"];
        assert_eq!((&s["amount_left"], &s["per_day"], &s["left_today"]), (&json!(427_000), &json!(14_233), &json!(10_000)));

        let spend_id = &after["data"]["spending"][0]["id"];
        assert_eq!(call(&db, "DELETE", &format!("/spending/{spend_id}"), json!(null)).await.0, 200);
        assert_eq!(call(&db, "DELETE", &format!("/spending/{spend_id}"), json!(null)).await.0, 404);
    }

    #[sqlx::test]
    async fn copies_last_month_once(db: PgPool) {
        let copy = async || call(&db, "POST", "/months/2027-01/copy", json!(null)).await;
        assert_eq!(copy().await.0, 400); // nothing to copy yet

        call(&db, "PUT", "/months/2026-12", json!({ "income_cents": 3_200_000, "cushion_cents": 5_000 })).await;
        let item = json!({ "category": "bill", "name": "Water", "budget_cents": 40_000, "due_day": 15 });
        assert_eq!(call(&db, "POST", "/months/2026-12/items", item).await.0, 200);
        let (_, dec) = call(&db, "GET", "/months/2026-12?today=2026-12-14", json!(null)).await;
        assert_eq!((&dec["data"]["items"][0]["due_day"], &dec["data"]["can_copy"]), (&json!(15), &json!(false)));
        let id = &dec["data"]["items"][0]["id"];
        let paid = json!({ "name": "Water", "budget_cents": 40_000, "actual_cents": 41_000, "due_day": 16 });
        assert_eq!(call(&db, "PUT", &format!("/items/{id}"), paid).await.0, 200);

        let view = "/months/2027-01?today=2027-01-01";
        assert_eq!(call(&db, "GET", view, json!(null)).await.1["data"]["can_copy"], true);
        let (first, second) = tokio::join!(copy(), copy()); // a double tap
        assert_eq!([first.0, second.0].iter().filter(|s| **s == 200).count(), 1);

        let jan = &call(&db, "GET", view, json!(null)).await.1["data"];
        assert_eq!((&jan["income_cents"], &jan["cushion_cents"], &jan["can_copy"]), (&json!(3_200_000), &json!(5_000), &json!(false)));
        assert_eq!(jan["items"].as_array().unwrap().len(), 1);
        let item = &jan["items"][0];
        assert_eq!((&item["budget_cents"], &item["actual_cents"], &item["due_day"]), (&json!(40_000), &json!(null), &json!(16)));
    }

    #[sqlx::test]
    async fn totals_per_day(db: PgPool) {
        for (category, cents) in [("bill", 1_000), ("savings", 2_000), ("expense", 4_000)] {
            let item = json!({ "category": category, "name": category, "budget_cents": cents });
            assert_eq!(call(&db, "POST", "/months/2026-12/items", item).await.0, 200);
        }
        let (_, dec) = call(&db, "GET", "/months/2026-12?today=2026-12-14", json!(null)).await;
        let mark = async |index: usize, actual: Value, day: Value| {
            let i = &dec["data"]["items"][index];
            let body = json!({ "name": i["name"], "budget_cents": i["budget_cents"], "actual_cents": actual, "done_on": day });
            assert_eq!(call(&db, "PUT", &format!("/items/{}", i["id"]), body).await.0, 200);
        };
        mark(0, json!(1_100), json!("2026-12-14")).await;
        mark(1, json!(2_000), json!("2026-12-14")).await; // the expense stays planned, so it must not count
        for (day, cents) in [("2026-12-14", 50), ("2026-12-14", 25), ("2027-01-02", 7), ("2027-01-03", 9), ("2025-12-31", 3)] {
            let spend = json!({ "spent_on": day, "name": "Food", "amount_cents": cents });
            assert_eq!(call(&db, "POST", "/spending", spend).await.0, 200);
        }
        let totals = async |today: &str| call(&db, "GET", &format!("/totals?today={today}"), json!(null)).await.1["data"].clone();
        let dec_14 = json!({ "day": "2026-12-14", "bought": 75, "paid": 1_100, "saved": 2_000 });
        assert_eq!(totals("2026-12-14").await, json!([dec_14]));

        // The week of Sunday 27 December ends on 2 January.
        let jan_2 = json!({ "day": "2027-01-02", "bought": 7, "paid": 0, "saved": 0 });
        assert_eq!(totals("2026-12-30").await, json!([dec_14, jan_2]));
        mark(2, json!(4_000), json!("2026-12-29")).await;
        assert_eq!(totals("2027-01-01").await[0], json!({ "day": "2026-12-29", "bought": 0, "paid": 4_000, "saved": 0 }));

        // Undo takes it out again, and forgets the day.
        mark(2, json!(null), json!("2026-12-29")).await;
        assert_eq!(totals("2026-12-30").await, json!([dec_14, jan_2]));
        let (_, dec) = call(&db, "GET", "/months/2026-12?today=2026-12-14", json!(null)).await;
        assert_eq!((&dec["data"]["items"][0]["done_on"], &dec["data"]["items"][2]["done_on"]), (&json!("2026-12-14"), &json!(null)));
    }

    #[sqlx::test]
    async fn needs_the_password(db: PgPool) {
        for (sent, status) in [
            (None, 401),
            (Some("Bearer "), 401),
            (Some("Bearer wrong-horse"), 401),
            (Some("Bearer right-hors"), 401),
            (Some("right-horse"), 401),
            (Some("Bearer right-horse"), 200),
        ] {
            let mut req = Request::builder().uri("/api/v1/months/2026-11?today=2026-11-01");
            if let Some(value) = sent {
                req = req.header("authorization", value);
            }
            let app = router(db.clone(), Some("right-horse".into()));
            let res = app.oneshot(req.body(HttpBody::empty()).unwrap()).await.unwrap();
            assert_eq!(res.status().as_u16(), status, "{sent:?}");
        }
    }

    #[sqlx::test]
    async fn rejects_bad_input(db: PgPool) {
        for (method, path, body) in [
            ("PUT", "/months/2026-13", json!({ "income_cents": 1, "cushion_cents": 0 })),
            ("PUT", "/months/2026-11", json!({ "income_cents": -1, "cushion_cents": 0 })),
            ("PUT", "/months/2026-11", json!({ "income_cents": 1.5, "cushion_cents": 0 })),
            ("POST", "/months/2026-11/items", json!({ "category": "fun", "name": "x", "budget_cents": 1 })),
            ("POST", "/months/2026-11/items", json!({ "category": "bill", "name": "  ", "budget_cents": 1 })),
            ("POST", "/months/2026-11/items", json!({ "category": "bill", "name": "x", "budget_cents": 1, "due_day": 32 })),
            ("POST", "/spending", json!({ "spent_on": "2026-11-31", "name": "x", "amount_cents": 1 })),
            ("POST", "/spending", json!({ "spent_on": "2026-11-30", "name": "x", "amount_cents": 0 })),
        ] {
            let (status, reply) = call(&db, method, path, body).await;
            assert_eq!((status, &reply["error"]["code"]), (400, &json!("VALIDATION_ERROR")), "{method} {path}");
        }
    }
}
