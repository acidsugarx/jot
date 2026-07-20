//! <file_navigator>
//! <purpose>Tauri app entry (`run()`): plugin wiring, multi-window setup, tray, global shortcuts, and registration of all `#[tauri::command]` handlers via `invoke_handler!`.</purpose>
//! <navigation>
//! - `src-tauri/src/main.rs` — calls `jot_lib::run()` (this file).
//! - `src-tauri/src/db/mod.rs` — `init_database`, `DatabaseState`, and most command implementations exposed here.
//! - `src-tauri/src/provider/mod.rs` / `src-tauri/src/provider/sync.rs` — `TaskProvider`, `UnifiedTask`, `SyncManager` wired into commands and `app.manage`.
//! - `src-tauri/src/yougile/commands.rs` — Yougile command handlers registered here by path.
//! - `src/main.tsx` — frontend routes windows by label (`main` / `dashboard` / `settings`).
//!
//! </navigation>
//! <invariants>
//! - Every `#[tauri::command]` in the crate MUST be listed in `invoke_handler!` (~line 667) or it is unreachable from the frontend.
//! - Window labels are a fixed contract: `main`, `dashboard`, `settings` — mirror exactly in `src/main.tsx`.
//! - Capture window is an NSPanel on macOS (`#[cfg(target_os = "macos")]`); other platforms fall back to a normal window.
//!
//! </invariants>
//! <touchpoints>
//! - ADD a Tauri command → implement it, list it in `invoke_handler!`, and bump the command count in `AGENTS.md` `### Counts`.
//! - ADD a window → create it in `run()` setup and add a matching route in `src/main.tsx`.
//! - CHANGE a global shortcut → edit `capture_shortcut()` / `dashboard_shortcut()`.
//!
//! </touchpoints>
//!
//! </file_navigator>

mod db;
mod models;
mod parser;
mod provider;
mod yougile;

use std::process::Command as StdCommand;

use tauri::{
    menu::MenuItem,
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager, WebviewWindow, WebviewWindowBuilder, WindowEvent,
};

#[cfg(desktop)]
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

use crate::db::{
    add_checklist_item, create_checklist, create_column, create_tag, create_task,
    create_task_template, delete_checklist, delete_checklist_item, delete_column, delete_tag,
    delete_task, delete_task_template, get_checklists, get_columns, get_settings, get_subtasks,
    get_tags, get_task_tags, get_task_templates, get_tasks, get_yougile_sync_state, init_database,
    open_linked_note, reorder_columns, set_task_tags, update_checklist_item, update_column,
    update_settings, update_tag, update_task, update_task_status, update_task_template,
    update_theme, update_yougile_enabled, update_yougile_sync_state, DatabaseState,
};
use crate::provider::sync::SyncManager;
use crate::provider::{
    DbBoundLocalProvider, DbBoundYougileProvider, ProviderInfo, TaskProvider, UnifiedTask,
    YougileProviderContext,
};

fn to_tauri_error(message: impl Into<String>) -> tauri::Error {
    tauri::Error::from(std::io::Error::other(message.into()))
}

fn main_window(app: &AppHandle) -> tauri::Result<WebviewWindow> {
    app.get_webview_window("main")
        .ok_or_else(|| to_tauri_error("Main window is not available"))
}

// ── macOS: NSPanel for quick-capture window ─────────────────────────────────

#[cfg(target_os = "macos")]
tauri_nspanel::tauri_panel! {
    panel!(CapturePanel {
        config: {
            can_become_key_window: true
        }
    })
}

#[cfg(target_os = "macos")]
fn show_main_window(app: &AppHandle) -> tauri::Result<()> {
    use tauri_nspanel::ManagerExt;
    if let Ok(panel) = app.get_webview_panel("main") {
        panel.show_and_make_key();
        return Ok(());
    }

    let window = main_window(app)?;
    window.show()?;
    window.set_focus()?;
    Ok(())
}

#[cfg(target_os = "macos")]
fn hide_main_window(app: &AppHandle) -> tauri::Result<()> {
    use tauri_nspanel::ManagerExt;
    if let Ok(panel) = app.get_webview_panel("main") {
        panel.hide();
        return Ok(());
    }

    let window = main_window(app)?;
    window.hide()?;
    Ok(())
}

// ── Non-macOS: standard Tauri window ────────────────────────────────────────

#[cfg(not(target_os = "macos"))]
fn show_main_window(app: &AppHandle) -> tauri::Result<()> {
    let window = main_window(app)?;
    if window.is_minimized()? {
        window.unminimize()?;
    }
    window.show()?;
    window.set_focus()?;
    Ok(())
}

#[cfg(not(target_os = "macos"))]
fn hide_main_window(app: &AppHandle) -> tauri::Result<()> {
    let window = main_window(app)?;
    window.hide()?;
    Ok(())
}

// ── Shortcuts, tray, window behavior ────────────────────────────────────────

#[cfg(desktop)]
fn capture_shortcut() -> Shortcut {
    #[cfg(target_os = "windows")]
    {
        return Shortcut::new(Some(Modifiers::CONTROL), Code::Space);
    }

    #[cfg(not(target_os = "windows"))]
    {
        Shortcut::new(Some(Modifiers::ALT), Code::Space)
    }
}

#[cfg(desktop)]
fn dashboard_shortcut() -> Shortcut {
    #[cfg(target_os = "windows")]
    {
        return Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::Space);
    }

    #[cfg(not(target_os = "windows"))]
    {
        Shortcut::new(Some(Modifiers::SUPER | Modifiers::SHIFT), Code::Space)
    }
}

#[cfg(desktop)]
fn register_main_shortcut(app: &AppHandle) -> tauri::Result<()> {
    let global_shortcut = app.global_shortcut();

    global_shortcut
        .register(capture_shortcut())
        .map_err(|error| to_tauri_error(error.to_string()))?;

    global_shortcut
        .register(dashboard_shortcut())
        .map_err(|error| to_tauri_error(error.to_string()))?;

    Ok(())
}

#[cfg(desktop)]
fn setup_tray(app: &AppHandle) -> tauri::Result<()> {
    let show_item = MenuItem::with_id(app, "show", "Show Jot", true, None::<&str>)?;
    let dashboard_item = MenuItem::with_id(app, "dashboard", "Open Dashboard", true, None::<&str>)?;
    let hide_item = MenuItem::with_id(app, "hide", "Hide Jot", true, None::<&str>)?;
    let quit_item = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    let menu =
        tauri::menu::Menu::with_items(app, &[&show_item, &dashboard_item, &hide_item, &quit_item])?;

    TrayIconBuilder::new()
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "show" => {
                let _ = show_main_window(app);
            }
            "dashboard" => {
                let _ = open_dashboard_window(app.clone());
            }
            "hide" => {
                let _ = hide_main_window(app);
            }
            "quit" => {
                app.exit(0);
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                let _ = show_main_window(tray.app_handle());
            }
        })
        .build(app)?;

    Ok(())
}

fn setup_main_window_behavior(app: &AppHandle) -> tauri::Result<()> {
    let window = main_window(app)?;
    let window_handle = window.clone();

    window.on_window_event(move |event| {
        if let WindowEvent::CloseRequested { api, .. } = event {
            api.prevent_close();
            let _ = window_handle.hide();
        }
    });

    Ok(())
}

#[cfg(desktop)]
fn setup_desktop_integrations(app: &AppHandle) -> bool {
    if let Err(error) = setup_tray(app) {
        log::warn!("Tray setup failed; continuing without tray icon: {error}");
    }

    match register_main_shortcut(app) {
        Ok(()) => true,
        Err(error) => {
            log::warn!(
                "Global shortcut registration failed; continuing without shortcuts: {error}"
            );
            false
        }
    }
}

/// Convert the main window to an NSPanel so it can overlay fullscreen apps.
/// Falls back to a normal window if panel conversion fails (e.g. unsupported macOS version).
#[cfg(target_os = "macos")]
fn setup_capture_panel(app: &AppHandle) -> tauri::Result<()> {
    use tauri_nspanel::{CollectionBehavior, PanelLevel, WebviewWindowExt};

    let window = main_window(app)?;
    let panel = match window.to_panel::<CapturePanel>() {
        Ok(p) => p,
        Err(e) => {
            log::warn!(
                "Failed to convert capture window to NSPanel, falling back to normal window: {e:?}"
            );
            return Ok(());
        }
    };

    // Preserve existing style mask, add NonactivatingPanel so it won't steal
    // activation from the fullscreen app
    let existing_mask = panel.as_panel().styleMask();
    panel.set_style_mask(
        existing_mask | tauri_nspanel::objc2_app_kit::NSWindowStyleMask::NonactivatingPanel,
    );

    // CanJoinAllSpaces + FullScreenAuxiliary = appear over fullscreen apps on all spaces
    panel.set_collection_behavior(
        CollectionBehavior::new()
            .can_join_all_spaces()
            .full_screen_auxiliary()
            .into(),
    );

    // PopUpMenu level (101) — high enough to render above fullscreen app content
    panel.set_level(PanelLevel::PopUpMenu.value());

    // Panel behaviors
    panel.set_floating_panel(true);
    panel.set_hides_on_deactivate(false);

    // Override cancelOperation: with a no-op so that pressing Esc in the webview
    // doesn't trigger the NSPanel's native "cancel → hide" behavior.
    // JavaScript handles Esc itself (insert→normal mode, or hide via IPC).
    unsafe {
        use tauri_nspanel::objc2::runtime::{AnyObject, Sel};

        extern "C" fn noop_cancel(_this: *mut AnyObject, _sel: Sel, _sender: *mut AnyObject) {
            // Intentionally empty
        }

        let obj_ptr =
            (panel.as_panel() as *const tauri_nspanel::objc2_app_kit::NSPanel).cast::<AnyObject>();
        let class = tauri_nspanel::objc2::ffi::object_getClass(obj_ptr.cast());
        let sel = Sel::register(c"cancelOperation:");
        let imp: unsafe extern "C-unwind" fn() = std::mem::transmute(noop_cancel as *const ());
        tauri_nspanel::objc2::ffi::class_replaceMethod(
            class.cast_mut(),
            sel,
            imp,
            c"v@:@".as_ptr(),
        );
    }

    Ok(())
}

// ── IPC commands ─────────────────────────────────────────────────────────────

#[tauri::command]
fn open_url(url: String) -> Result<(), String> {
    let trimmed = url.trim();
    if trimmed.is_empty() {
        return Err("URL cannot be empty.".to_string());
    }

    let parsed = url::Url::parse(trimmed).map_err(|error| format!("Invalid URL: {error}"))?;
    if !matches!(parsed.scheme(), "http" | "https") {
        return Err("Only http:// and https:// URLs are allowed.".to_string());
    }

    let status = if cfg!(target_os = "macos") {
        StdCommand::new("open")
            .arg(parsed.as_str())
            .status()
            .map_err(|e| format!("Failed to open URL: {e}"))?
    } else if cfg!(target_os = "windows") {
        StdCommand::new("cmd")
            .args(["/c", "start", "", parsed.as_str()])
            .status()
            .map_err(|e| format!("Failed to open URL: {e}"))?
    } else {
        StdCommand::new("xdg-open")
            .arg(parsed.as_str())
            .status()
            .map_err(|e| format!("Failed to open URL: {e}"))?
    };

    if !status.success() {
        return Err(format!("Opening URL failed with status: {status}"));
    }

    Ok(())
}

#[tauri::command]
fn show_window(app: AppHandle) -> Result<String, String> {
    show_main_window(&app).map_err(|error| error.to_string())?;

    Ok("Window is visible.".to_string())
}

#[tauri::command]
fn hide_window(app: AppHandle) -> Result<String, String> {
    hide_main_window(&app).map_err(|error| error.to_string())?;

    Ok("Window is hidden.".to_string())
}

#[tauri::command]
fn open_settings_window(app: AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("settings") {
        let _ = window.show();
        let _ = window.set_focus();
        return Ok(());
    }

    let theme = app.state::<DatabaseState>().current_theme();

    let mut builder = WebviewWindowBuilder::new(
        &app,
        "settings",
        tauri::WebviewUrl::App("index.html".into()),
    )
    .title("Jot Settings")
    .inner_size(850.0, 600.0)
    .center()
    .resizable(false);

    if let Some(theme) = theme {
        builder = builder.theme(Some(theme));
    }

    #[cfg(target_os = "macos")]
    {
        builder = builder
            .title_bar_style(tauri::TitleBarStyle::Overlay)
            .hidden_title(true);
    }

    builder
        .build()
        .map_err(|error| format!("Failed to build settings window: {error}"))?;

    Ok(())
}

#[tauri::command]
fn open_dashboard_window(app: AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("dashboard") {
        let _ = window.show();
        let _ = window.set_focus();
        return Ok(());
    }

    let theme = app.state::<DatabaseState>().current_theme();

    let mut builder = WebviewWindowBuilder::new(
        &app,
        "dashboard",
        tauri::WebviewUrl::App("index.html".into()),
    )
    .title("Jot Dashboard")
    .inner_size(1000.0, 700.0)
    .center()
    .resizable(true);

    if let Some(theme) = theme {
        builder = builder.theme(Some(theme));
    }

    #[cfg(target_os = "macos")]
    {
        builder = builder
            .title_bar_style(tauri::TitleBarStyle::Overlay)
            .hidden_title(true);
    }

    builder
        .build()
        .map_err(|error| format!("Failed to build dashboard window: {error}"))?;

    Ok(())
}

// ── Provider commands ────────────────────────────────────────────────────

#[tauri::command]
async fn task_provider_list(
    db: tauri::State<'_, DatabaseState>,
) -> Result<Vec<ProviderInfo>, String> {
    let local = crate::provider::local::DbBoundLocalProvider::new(db.inner());
    let yougile_accounts = crate::db::get_yougile_accounts_impl(&db)?;
    let yougile_connected = !yougile_accounts.is_empty();

    let mut providers = vec![ProviderInfo {
        id: "local".to_string(),
        name: local.name().to_string(),
        connected: local.connected(),
        capabilities: local.capabilities(),
    }];

    providers.push(ProviderInfo {
        id: "yougile".to_string(),
        name: "Yougile".to_string(),
        connected: yougile_connected,
        capabilities: vec![
            "crud".to_string(),
            "columns".to_string(),
            "assignees".to_string(),
            "chat".to_string(),
            "stickers".to_string(),
            "time_tracking".to_string(),
        ],
    });

    Ok(providers)
}

#[tauri::command]
async fn task_provider_list_tasks(
    provider_id: String,
    db: tauri::State<'_, DatabaseState>,
) -> Result<Vec<UnifiedTask>, String> {
    match provider_id.as_str() {
        "local" => {
            let provider = DbBoundLocalProvider::new(db.inner());
            provider.list_tasks(None).await.map_err(|e| e.message)
        }
        "yougile" => {
            let sync_state = crate::db::get_yougile_sync_state_impl(&db)?;
            let account_id = sync_state.account_id.ok_or_else(|| {
                "No Yougile account selected. Add an account in Settings first.".to_string()
            })?;
            let ctx = YougileProviderContext {
                db: db.inner(),
                account_id,
                board_id: sync_state.board_id,
            };
            let provider = DbBoundYougileProvider::new(ctx);
            provider.list_tasks(None).await.map_err(|e| e.message)
        }
        _ => Err(format!("Unknown provider: {provider_id}")),
    }
}

#[tauri::command]
async fn task_provider_create_task(
    provider_id: String,
    input: crate::provider::CreateUnifiedTask,
    db: tauri::State<'_, DatabaseState>,
) -> Result<UnifiedTask, String> {
    match provider_id.as_str() {
        "local" => {
            let provider = DbBoundLocalProvider::new(db.inner());
            provider.create_task(input).await.map_err(|e| e.message)
        }
        "yougile" => {
            let sync_state = crate::db::get_yougile_sync_state_impl(&db)?;
            let account_id = sync_state
                .account_id
                .ok_or_else(|| "No Yougile account selected.".to_string())?;
            let ctx = YougileProviderContext {
                db: db.inner(),
                account_id,
                board_id: sync_state.board_id,
            };
            let provider = DbBoundYougileProvider::new(ctx);
            provider.create_task(input).await.map_err(|e| e.message)
        }
        _ => Err(format!("Unknown provider: {provider_id}")),
    }
}

#[tauri::command]
async fn task_provider_update_task(
    provider_id: String,
    task_id: String,
    input: crate::provider::UpdateUnifiedTask,
    db: tauri::State<'_, DatabaseState>,
) -> Result<UnifiedTask, String> {
    match provider_id.as_str() {
        "local" => {
            let provider = DbBoundLocalProvider::new(db.inner());
            provider
                .update_task(&task_id, input)
                .await
                .map_err(|e| e.message)
        }
        "yougile" => {
            let sync_state = crate::db::get_yougile_sync_state_impl(&db)?;
            let account_id = sync_state
                .account_id
                .ok_or_else(|| "No Yougile account selected.".to_string())?;
            let ctx = YougileProviderContext {
                db: db.inner(),
                account_id,
                board_id: sync_state.board_id,
            };
            let provider = DbBoundYougileProvider::new(ctx);
            provider
                .update_task(&task_id, input)
                .await
                .map_err(|e| e.message)
        }
        _ => Err(format!("Unknown provider: {provider_id}")),
    }
}

#[tauri::command]
async fn task_provider_delete_task(
    provider_id: String,
    task_id: String,
    db: tauri::State<'_, DatabaseState>,
) -> Result<(), String> {
    match provider_id.as_str() {
        "local" => {
            let provider = DbBoundLocalProvider::new(db.inner());
            provider.delete_task(&task_id).await.map_err(|e| e.message)
        }
        "yougile" => {
            let sync_state = crate::db::get_yougile_sync_state_impl(&db)?;
            let account_id = sync_state
                .account_id
                .ok_or_else(|| "No Yougile account selected.".to_string())?;
            let ctx = YougileProviderContext {
                db: db.inner(),
                account_id,
                board_id: sync_state.board_id,
            };
            let provider = DbBoundYougileProvider::new(ctx);
            provider.delete_task(&task_id).await.map_err(|e| e.message)
        }
        _ => Err(format!("Unknown provider: {provider_id}")),
    }
}

// ── Sync commands ──────────────────────────────────────────────────────────────

#[tauri::command]
async fn start_provider_sync(
    provider_id: String,
    account_id: String,
    board_id: String,
    interval_ms: Option<u64>,
    app: tauri::AppHandle,
    sync_mgr: tauri::State<'_, SyncManager>,
) -> Result<(), String> {
    if provider_id != "yougile" {
        return Err(format!("Sync not supported for provider: {provider_id}"));
    }

    let interval = interval_ms.unwrap_or(30_000);

    sync_mgr
        .start_yougile(app, account_id, board_id, interval)
        .await;
    Ok(())
}

#[tauri::command]
async fn stop_provider_sync(
    provider_id: String,
    sync_mgr: tauri::State<'_, SyncManager>,
) -> Result<(), String> {
    sync_mgr.stop(&provider_id).await;
    Ok(())
}

#[tauri::command]
async fn is_provider_sync_running(
    provider_id: String,
    sync_mgr: tauri::State<'_, SyncManager>,
) -> Result<bool, String> {
    Ok(sync_mgr.is_running(&provider_id).await)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, shortcut, event| {
                    let capture_shortcut = capture_shortcut();
                    let dashboard_shortcut = dashboard_shortcut();

                    if event.state() == ShortcutState::Pressed {
                        if shortcut == &capture_shortcut {
                            let _ = show_main_window(app);
                        } else if shortcut == &dashboard_shortcut {
                            let _ = open_dashboard_window(app.clone());
                        }
                    }
                })
                .build(),
        );

    #[cfg(target_os = "macos")]
    let builder = builder.plugin(tauri_nspanel::init());

    #[cfg(not(target_os = "macos"))]
    let builder = builder;

    builder
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }

            init_database(app.handle()).map_err(to_tauri_error)?;
            setup_main_window_behavior(app.handle())?;

            // Register sync manager
            app.manage(SyncManager::new());

            #[cfg(target_os = "macos")]
            if let Err(e) = setup_capture_panel(app.handle()) {
                log::warn!("NSPanel setup failed, using normal window: {e}");
            }

            #[cfg(desktop)]
            {
                let shortcuts_ready = setup_desktop_integrations(app.handle());

                if cfg!(debug_assertions) || !shortcuts_ready {
                    let _ = show_main_window(app.handle());
                }
            }

            #[cfg(target_os = "windows")]
            {
                // On Windows, launching a hidden skip-taskbar app from the installer looks broken.
                // Show the main window on direct launch; closing still hides it to tray.
                let _ = show_main_window(app.handle());
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            show_window,
            hide_window,
            open_url,
            open_settings_window,
            open_dashboard_window,
            // New provider-based commands
            task_provider_list,
            task_provider_list_tasks,
            task_provider_create_task,
            task_provider_update_task,
            task_provider_delete_task,
            // Sync commands
            start_provider_sync,
            stop_provider_sync,
            is_provider_sync_running,
            // Legacy commands (kept for frontend compatibility)
            create_task,
            get_tasks,
            get_settings,
            update_settings,
            update_task_status,
            update_task,
            delete_task,
            open_linked_note,
            get_columns,
            create_column,
            update_column,
            delete_column,
            reorder_columns,
            get_task_templates,
            create_task_template,
            update_task_template,
            delete_task_template,
            update_theme,
            update_yougile_enabled,
            get_yougile_sync_state,
            update_yougile_sync_state,
            get_checklists,
            create_checklist,
            add_checklist_item,
            update_checklist_item,
            delete_checklist,
            delete_checklist_item,
            get_tags,
            create_tag,
            update_tag,
            delete_tag,
            get_task_tags,
            set_task_tags,
            get_subtasks,
            yougile::commands::yougile_login,
            yougile::commands::yougile_add_account,
            yougile::commands::yougile_remove_account,
            yougile::commands::yougile_get_accounts,
            yougile::commands::yougile_get_projects,
            yougile::commands::yougile_get_boards,
            yougile::commands::yougile_get_columns,
            yougile::commands::yougile_get_users,
            yougile::commands::yougile_get_all_users,
            yougile::commands::yougile_get_string_stickers,
            yougile::commands::yougile_get_sprint_stickers,
            yougile::commands::yougile_get_tasks,
            yougile::commands::yougile_get_task,
            yougile::commands::yougile_get_board_tasks,
            yougile::commands::yougile_create_task,
            yougile::commands::yougile_update_task,
            yougile::commands::yougile_move_task,
            yougile::commands::yougile_delete_task,
            yougile::commands::yougile_get_chat_messages,
            yougile::commands::yougile_send_chat_message,
            yougile::commands::yougile_upload_file,
            yougile::commands::yougile_upload_file_path,
            yougile::commands::yougile_download_file
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
