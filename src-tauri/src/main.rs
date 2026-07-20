//! <file_navigator>
//! <purpose>Thin binary entry point: launches the app via `jot_lib::run()`. Suppresses the console window on Windows in release builds.</purpose>
//! <navigation>
//! - `src-tauri/src/lib.rs` — all real setup (`run()`, plugin/window/command wiring) lives there.
//!
//! </navigation>
//! <invariants>
//! - Never add app logic here; keep `main()` delegating to `jot_lib::run()`.
//! - Keep `#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]` — removing it spawns a console window on Windows.
//!
//! </invariants>
//!
//! </file_navigator>

// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    jot_lib::run();
}
