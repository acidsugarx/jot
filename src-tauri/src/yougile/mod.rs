//! <file_navigator>
//! <purpose>LEGACY Yougile REST API client (v2) — being wrapped by the NEW `provider/` abstraction. Exposes auth, HTTP client, ~23 Tauri commands, and request/response models for companies/projects/boards/columns/tasks/chat/files/stickers.</purpose>
//! <navigation>
//! - `src-tauri/src/yougile/auth.rs` — multi-account login + per-account `YougileClient`.
//! - `src-tauri/src/yougile/client.rs` — `YougileClient` HTTP wrapper over the Yougile v2 API.
//! - `src-tauri/src/yougile/commands.rs` — `#[tauri::command]`s wired in `lib.rs` `invoke_handler!`.
//! - `src-tauri/src/yougile/models.rs` — serde models with flexible deserializers.
//! - `src-tauri/src/provider/yougile.rs` — NEW provider that wraps this client.
//!
//! </navigation>
//! <invariants>
//! - `commands.rs` commands are the IPC surface; their names are stable frontend contracts.
//! - `fetch_board_tasks_inner` is shared by both the command and the sync engine — keep it non-command logic.
//!
//! </invariants>
//! <touchpoints>
//! - ADD/REMOVE a `#[tauri::command]` → register it in `lib.rs` `invoke_handler!` and bump the AGENTS.md command count.
//! - MIGRATE a call site to the provider pattern → update `provider/yougile.rs`, not here.
//!
//! </touchpoints>
//!
//! </file_navigator>

pub mod auth;
pub mod client;
pub mod commands;
pub mod models;
