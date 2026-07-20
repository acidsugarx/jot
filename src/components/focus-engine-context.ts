/**
 * <file_navigator>
 * <purpose>React context that exposes the Zustand-vanilla focus-engine `StoreApi` so descendants can read focus state without prop-drilling.</purpose>
 * <navigation>
 * - `src/lib/focus-engine.ts` — the `FocusState` store this context carries.
 * - `src/components/FocusProvider.tsx` — provides the context value; the single place the engine is constructed.
 * - `src/hooks/use-focus-engine.ts` — canonical consumer; prefer it over calling `useContext(FocusEngineContext)` directly.
 * </navigation>
 * <invariants>
 * - There is exactly one global focus engine; do not create a second `StoreApi`.
 * - Consumers must use selectors, never subscribe to the whole store (re-render storms).
 * </invariants>
 * <touchpoints>
 * - ADD a second focus surface → reuse this context; do not fork it.
 * </touchpoints>
 * </file_navigator>
 */
import { createContext } from 'react';
import type { StoreApi } from 'zustand/vanilla';

import type { FocusState } from '@/lib/focus-engine';

export const FocusEngineContext = createContext<StoreApi<FocusState> | null>(null);
