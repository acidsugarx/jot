/**
 * <file_navigator>
 * <purpose>Shared registry for NORMAL-mode key actions: lets each window stack its own `NormalKeyActions` (delete/toggle/open/move/help/source-toggle/…) and merges them so `FocusProvider` dispatches keys consistently across windows.</purpose>
 * <navigation>
 * - `src/lib/focus-engine.ts` — defines the `NormalKeyActions` shape consumed here.
 * - `src/App.tsx` / `src/Dashboard.tsx` / `src/Settings.tsx` — register their per-window actions via `useRegisteredNormalKeyActions`.
 * - `src/components/FocusProvider.tsx` — calls `resolveNormalKeyActions` on each NORMAL keydown.
 * </navigation>
 * <invariants>
 * - Registration order is the merge order; later registrants override earlier keys — never rely on a specific source dominating unless you control registration order.
 * - `useRegisteredNormalKeyActions` reads actions from a ref so re-renders never re-register a new effect cleanup.
 * </invariants>
 * <touchpoints>
 * - ADD a normal-mode verb → extend `NormalKeyActions` in `focus-engine.ts`, handle it in the owning component, and keep `FocusProvider` dispatch generic.
 * - RENAME a key handler → update every window's action object, not just one.
 * </touchpoints>
 * </file_navigator>
 */
import { useEffect, useRef } from 'react';

import type { NormalKeyActions } from '@/lib/focus-engine';

const actionSources = new Map<string, () => NormalKeyActions>();
const actionOrder: string[] = [];

function unregisterActionSource(id: string) {
  actionSources.delete(id);
  const index = actionOrder.indexOf(id);
  if (index >= 0) {
    actionOrder.splice(index, 1);
  }
}

export function registerNormalKeyActions(id: string, getActions: () => NormalKeyActions) {
  if (!actionSources.has(id)) {
    actionOrder.push(id);
  }
  actionSources.set(id, getActions);

  return () => {
    unregisterActionSource(id);
  };
}

export function resolveNormalKeyActions(baseActions: NormalKeyActions = {}): NormalKeyActions {
  return actionOrder.reduce<NormalKeyActions>((merged, id) => {
    const next = actionSources.get(id)?.();
    return next ? { ...merged, ...next } : merged;
  }, { ...baseActions });
}

export function useRegisteredNormalKeyActions(id: string, actions: NormalKeyActions) {
  const actionsRef = useRef(actions);
  actionsRef.current = actions;

  useEffect(() => registerNormalKeyActions(id, () => actionsRef.current), [id]);
}
