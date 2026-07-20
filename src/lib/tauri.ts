/**
 * <file_navigator>
 * <purpose>Runtime guard detecting whether code executes inside Tauri (`__TAURI_INTERNALS__` on `window`), with a fallback helper for plain-browser (Vite dev) contexts.</purpose>
 * <navigation>
 * - `src/store/use-task-store.ts`, `src/store/use-yougile-store.ts` — gate every `invoke()` call on `isTauriAvailable()`.
 * - Any component using Tauri IPC (`@tauri-apps/api`) imports this guard before calling it.
 * </navigation>
 * <invariants>
 * - Never call Tauri `invoke()` or event APIs without first checking `isTauriAvailable()` — they throw in a plain browser.
 * - `withTauriFallback` returns the fallback ONLY when Tauri is absent; it returns `undefined` (use the real value) when Tauri is present.
 * </invariants>
 * <touchpoints>
 * - ADD a new IPC call site → wrap it in an `isTauriAvailable()` guard with a browser fallback.
 * </touchpoints>
 * </file_navigator>
 */

export function isTauriAvailable(): boolean {
  return '__TAURI_INTERNALS__' in window;
}

export function withTauriFallback<T>(fallback: T): T | undefined {
  return isTauriAvailable() ? undefined : fallback;
}
