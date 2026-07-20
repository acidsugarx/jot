/**
 * <file_navigator>
 * <purpose>React hooks binding the focus engine vanilla store to components: resolve the engine from context and subscribe with `useSyncExternalStore`.</purpose>
 * <navigation>
 * - `src/lib/focus-engine.ts` — the vanilla `focusEngine` store and `FocusState`.
 * - `src/components/focus-engine-context.ts` — `FocusEngineContext` (per-window engine instance).
 * - `src/hooks/use-focusable.ts` — companion hook for registering focusable items.
 * - `src/components/FocusProvider.tsx` — provides the context.
 * </navigation>
 * <invariants>
 * - Read the engine from `FocusEngineContext`, falling back to the global `focusEngine` singleton.
 * - Use `useSyncExternalStore` for tearing-free subscription; never read `engine.getState()` directly in render without it.
 * </invariants>
 * <touchpoints>
 * - ADD a derived hook → build on `useFocusEngineStore(selector)` and keep selectors referentially stable.
 * </touchpoints>
 * </file_navigator>
 */
import { useContext, useMemo, useSyncExternalStore } from 'react';
import type { StoreApi } from 'zustand/vanilla';

import {
  focusEngine,
  type FocusState,
} from '@/lib/focus-engine';
import { FocusEngineContext } from '@/components/focus-engine-context';

export function useFocusStoreApi(): StoreApi<FocusState> {
  return useContext(FocusEngineContext) ?? focusEngine;
}

export function useFocusEngineStore<T>(selector: (state: FocusState) => T): T {
  const engine = useFocusStoreApi();

  return useSyncExternalStore(
    engine.subscribe,
    () => selector(engine.getState()),
    () => selector(engine.getState())
  );
}

export function useFocusEngine() {
  const engine = useFocusStoreApi();
  const state = useFocusEngineStore((current) => current);

  return useMemo(() => ({
    engine,
    state,
  }), [engine, state]);
}
