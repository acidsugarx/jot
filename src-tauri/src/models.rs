//! <file_navigator>
//! <purpose>Shared domain types and IPC DTOs for the whole crate: `Task`, `TaskPriority`, `KanbanColumn`, `Checklist`, `Tag`, `TaskTemplate`, `AppSettings`, `YougileSyncState`, plus the `*Input` request payloads.</purpose>
//! <navigation>
//! - `src-tauri/src/db/` — persists and returns these structs; `KanbanColumn.status_key` ↔ `Task.status`.
//! - `src-tauri/src/parser.rs` — uses `TaskPriority` and defines `ParsedTaskInput` from raw capture text.
//! - `src/types.ts` / `src/types/yougile.ts` — frontend mirrors of these types; keep in sync.
//!
//! </navigation>
//! <invariants>
//! - Every type crossing the IPC boundary uses `#[serde(rename_all = "camelCase")]` to match the TypeScript shapes.
//! - `Task.status` maps to a `KanbanColumn.status_key`, or the literal `"archived"`.
//! - Optional update fields use `Option<Option<T>>` (double-option) to distinguish "leave unchanged" from "clear to null".
//!
//! </invariants>
//! <touchpoints>
//! - ADD a persisted field → struct here + migration in `src-tauri/src/db/migrations.rs` + matching TS type.
//! - CHANGE an enum (e.g. `TaskPriority`) → update `parser.rs` vocabulary and the frontend type.
//!
//! </touchpoints>
//!
//! </file_navigator>

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum TaskPriority {
    None,
    Low,
    Medium,
    High,
    Urgent,
}

impl TaskPriority {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::None => "none",
            Self::Low => "low",
            Self::Medium => "medium",
            Self::High => "high",
            Self::Urgent => "urgent",
        }
    }

    pub fn from_str(value: &str) -> Option<Self> {
        match value {
            "none" => Some(Self::None),
            "low" => Some(Self::Low),
            "medium" => Some(Self::Medium),
            "high" => Some(Self::High),
            "urgent" => Some(Self::Urgent),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct Task {
    pub id: String,
    pub title: String,
    pub description: Option<String>,
    /// Free-form string; maps to a KanbanColumn.status_key or "archived".
    pub status: String,
    pub priority: TaskPriority,
    pub tags: Vec<String>,
    pub due_date: Option<String>,
    pub linked_note_path: Option<String>,
    pub created_at: String,
    pub updated_at: String,
    pub parent_id: Option<String>,
    pub color: Option<String>,
    pub time_estimated: Option<i64>,
    pub time_spent: Option<i64>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateTaskInput {
    pub title: Option<String>,
    pub raw_input: Option<String>,
    pub status: Option<String>,
    pub priority: Option<TaskPriority>,
    pub tags: Option<Vec<String>>,
    pub due_date: Option<String>,
    pub linked_note_path: Option<String>,
    pub parent_id: Option<String>,
    pub color: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateTaskStatusInput {
    pub id: String,
    pub status: String,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateTaskInput {
    pub id: String,
    pub title: Option<String>,
    pub description: Option<Option<String>>,
    pub status: Option<String>,
    pub priority: Option<TaskPriority>,
    pub tags: Option<Vec<String>>,
    pub due_date: Option<Option<String>>,
    pub color: Option<Option<String>>,
    pub time_estimated: Option<Option<i64>>,
    pub time_spent: Option<Option<i64>>,
}

#[allow(dead_code)]
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct Checklist {
    pub id: String,
    pub task_id: String,
    pub title: String,
    pub position: i64,
    pub items: Vec<ChecklistItem>,
}

#[allow(dead_code)]
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct ChecklistItem {
    pub id: String,
    pub checklist_id: String,
    pub text: String,
    pub completed: bool,
    pub position: i64,
}

#[allow(dead_code)]
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct Tag {
    pub id: String,
    pub name: String,
    pub color: String,
}

#[allow(dead_code)]
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateChecklistInput {
    pub task_id: String,
    pub title: String,
}

#[allow(dead_code)]
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AddChecklistItemInput {
    pub checklist_id: String,
    pub text: String,
}

#[allow(dead_code)]
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateChecklistItemInput {
    pub id: String,
    pub text: Option<String>,
    pub completed: Option<bool>,
}

#[allow(dead_code)]
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateTagInput {
    pub name: String,
    pub color: Option<String>,
}

#[allow(dead_code)]
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateTagInput {
    pub id: String,
    pub name: Option<String>,
    pub color: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub vault_dir: Option<String>,
    pub theme: String,
    pub yougile_enabled: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct YougileSyncState {
    pub active_source: String,
    pub account_id: Option<String>,
    pub project_id: Option<String>,
    pub project_name: Option<String>,
    pub board_id: Option<String>,
    pub board_name: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateSettingsInput {
    pub vault_dir: Option<String>,
}

// ── Kanban columns ───────────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct KanbanColumn {
    pub id: String,
    pub name: String,
    /// The value stored in task.status for tasks in this column.
    pub status_key: String,
    pub position: i32,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateColumnInput {
    pub name: String,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateColumnInput {
    pub id: String,
    pub name: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ReorderColumnsInput {
    /// Column IDs in their desired order.
    pub ids: Vec<String>,
}

// ── Task templates ──────────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct TaskTemplate {
    pub id: String,
    pub title: String,
    pub description: Option<String>,
    pub color: Option<String>,
    /// JSON array of YougileChecklist-shaped objects.
    pub checklists: String,
    /// JSON object: sticker ID -> state ID.
    pub stickers: String,
    pub column_id: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateTaskTemplateInput {
    pub title: String,
    pub description: Option<String>,
    pub color: Option<String>,
    pub checklists: Option<String>,
    pub stickers: Option<String>,
    pub column_id: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateTaskTemplateInput {
    pub id: String,
    pub title: Option<String>,
    pub description: Option<String>,
    pub color: Option<String>,
    pub checklists: Option<String>,
    pub stickers: Option<String>,
    pub column_id: Option<String>,
}
