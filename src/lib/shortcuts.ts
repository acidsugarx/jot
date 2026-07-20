/**
 * <file_navigator>
 * <purpose>Platform-aware labels for the global hotkeys (capture / dashboard / settings) shown in the UI; returns Ctrl variants on Windows and ⌘/Opt variants on macOS.</purpose>
 * <navigation>
 * - `src/App.tsx` — renders `captureShortcutLabel` / `dashboardShortcutLabel` / `settingsShortcutLabel` in the capture bar footer.
 * - `src-tauri/src/lib.rs` — registers the actual global shortcuts (`Opt+Space`, etc.) these labels describe.
 * </navigation>
 * <invariants>
 * - Labels MUST match the platform shortcuts actually registered in `lib.rs`, or the UI lies to the user.
 * - Keep detection based on `navigator.platform`, not build target.
 * </invariants>
 * <touchpoints>
 * - CHANGE a global shortcut → update both the registration in `lib.rs` and the matching label here.
 * </touchpoints>
 * </file_navigator>
 */
function isWindowsPlatform(): boolean {
  return typeof navigator !== 'undefined' && /Win/i.test(navigator.platform);
}

export function captureShortcutLabel(): string {
  return isWindowsPlatform() ? 'Ctrl+Space' : 'Opt+Space';
}

export function dashboardShortcutLabel(): string {
  return isWindowsPlatform() ? 'Ctrl+Shift+Space' : '⌘⇧Space';
}

export function settingsShortcutLabel(): string {
  return isWindowsPlatform() ? 'Ctrl+,' : '⌘,';
}
