//! Shared pieces for list pages: date-range filters and the JSON that Excel and PDF exports are built from.

use laravel::prelude::*;
use laravel::time::Timestamp;
use laravel::time::civil::Date;
use serde::Serialize;
use serde_json::{Value, json};

use crate::models::User;

/// Dates people pick in filters are days in Bangladesh, not UTC.
const TIMEZONE: &str = "Asia/Dhaka";

/// An export never holds more rows than this, so one click can't pull a whole table.
pub const MAX_EXPORT_ROWS: usize = 5000;

pub fn day_start(date: Date) -> laravel::Result<Timestamp> {
    Ok(date.at(0, 0, 0, 0).in_tz(TIMEZONE)?.timestamp())
}

/// The first instant after the given day, for an exclusive upper bound.
pub fn day_end(date: Date) -> laravel::Result<Timestamp> {
    day_start(date.tomorrow()?)
}

pub struct Column {
    pub key: &'static str,
    pub label: &'static str,
    /// "text", "number", "money" (paisa), or "date".
    pub kind: &'static str,
}

pub const fn column(key: &'static str, label: &'static str, kind: &'static str) -> Column {
    Column { key, label, kind }
}

/// The data an export file is built from. Files are generated in the browser from this.
pub fn export(
    user: &User,
    title: &str,
    filters: &impl Serialize,
    columns: &[Column],
    mut rows: Vec<Value>,
) -> Json<Value> {
    let truncated = rows.len() > MAX_EXPORT_ROWS;
    rows.truncate(MAX_EXPORT_ROWS);

    tracing::info!(user_id = user.id, export = title, rows = rows.len(), "list exported");

    Json(json!({
        "title": title,
        "generated_at": laravel::now().timestamp(),
        "generated_by": user.name,
        "filters": filters,
        "truncated": truncated,
        "columns": columns.iter().map(|c| json!({ "key": c.key, "label": c.label, "kind": c.kind })).collect::<Vec<_>>(),
        "rows": rows,
    }))
}
