/**
 * <file_navigator>
 * <purpose>Global kill-switch flag for keyboard interception: raised when the capture bar enters a picker mode so `FocusProvider` defers vim keys until the picker closes.</purpose>
 * <navigation>
 * - `src/components/FocusProvider.tsx` — reads `captureKeysBlocked` to decide whether to intercept keydown.
 * - `src/App.tsx` — toggles it via `setCaptureKeysBlocked` when entering/leaving org→project→board→template→columns pickers.
 * </navigation>
 * <invariants>
 * - Always pair an enable with a matching disable on exit; an unbalanced set permanently disables focus keys.
 * - Mutate ONLY through `setCaptureKeysBlocked`, never reassign the exported binding directly.
 * </invariants>
 * <touchpoints>
 * - ADD a new flow that must pause focus keys → call `setCaptureKeysBlocked(true)` on entry and `false` on every exit path.
 * </touchpoints>
 * </file_navigator>
 */
/**
 * Global capture-keys block flag.
 * Set when the capture bar enters a picker mode so FocusProvider
 * defers keyboard interception.
 */

export let captureKeysBlocked = false;

export function setCaptureKeysBlocked(v: boolean): void {
  captureKeysBlocked = v;
}
