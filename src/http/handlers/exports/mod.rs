//! Data for the Excel and PDF downloads on each list page. Each export applies exactly the same
//! filters and access rules as its list, then the browser builds the file.

pub mod payments;
pub mod permissions;
pub mod posts;
pub mod roles;
pub mod users;

use serde_json::Value;

/// A model as JSON, for picking out the columns an export needs.
fn fields(model: &impl serde::Serialize) -> Value {
    serde_json::to_value(model).unwrap_or(Value::Null)
}

/// Joins the `key` of each object in a JSON array, such as role slugs.
fn join(list: &Value, key: &str) -> String {
    list.as_array()
        .map(|items| {
            items
                .iter()
                .filter_map(|item| item[key].as_str())
                .collect::<Vec<_>>()
                .join(", ")
        })
        .unwrap_or_default()
}
