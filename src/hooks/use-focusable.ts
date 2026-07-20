/**
 * <file_navigator>
 * <purpose>React hook that registers a focusable item/node into the focus engine, reports selection state, auto-scrolls into view, and syncs the engine on mouse down.</purpose>
 * <navigation>
 * - `src/hooks/use-focus-engine.ts` — engine context resolution and store subscription.
 * - `src/lib/focus-engine.ts` — `registerNode` / `unregisterNode` / `focusNode` engine actions.
 * - `src/components/*` — every keyboard-navigable list item consumes this hook.
 * </navigation>
 * <invariants>
 * - Store callbacks (`onSelect` / `onActivate` / `onEnter`) and options in refs so the registration effect stays structurally stable; never add inline arrow callbacks to the effect dep array (churn resets `activeIndex`).
 * - Every `registerNode` must be balanced by `unregisterNode` on cleanup.
 * - Disabled items must not register a node or steal focus.
 * </invariants>
 * <touchpoints>
 * - ADD a callback → extend `UseFocusableOptions`, store it in a ref, and wire it into `registerNode`.
 * </touchpoints>
 * </file_navigator>
 */
import { useEffect, useRef } from 'react';
import type { MutableRefObject } from 'react';

import { useFocusStoreApi, useFocusEngineStore } from '@/hooks/use-focus-engine';

export interface UseFocusableOptions {
  pane: string;
  region: string;
  index: number;
  id: string;
  onSelect?: () => void;
  onActivate?: () => void;
  onEnter?: () => void;
  disabled?: boolean;
}

export interface UseFocusableResult<T extends HTMLElement> {
  ref: MutableRefObject<T | null>;
  isSelected: boolean;
  isPaneActive: boolean;
  focus: () => void;
}

export function useFocusable<T extends HTMLElement = HTMLElement>(
  options: UseFocusableOptions
): UseFocusableResult<T> {
  const engine = useFocusStoreApi();
  const ref = useRef<T | null>(null);

  // Keep latest callbacks in refs so the registration effect stays stable.
  // Without this, inline arrow functions (e.g. onSelect={() => select(id)})
  // change identity every render, causing the effect to re-register all nodes
  // on every render — which resets activeIndex via unregister/register churn.
  const onSelectRef = useRef<typeof options.onSelect>(undefined);
  onSelectRef.current = options.onSelect;
  const onActivateRef = useRef<typeof options.onActivate>(undefined);
  onActivateRef.current = options.onActivate;
  const onEnterRef = useRef<typeof options.onEnter>(undefined);
  onEnterRef.current = options.onEnter;

  // Also keep structural options in refs so the `focus` helper always reads
  // the latest values without needing them in a useCallback dep array.
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const isSelected = useFocusEngineStore((state) => (
    state.activePane === options.pane
      && state.activeRegion === options.region
      && state.activeIndex === options.index
  ));

  const isPaneActive = useFocusEngineStore((state) => state.activePane === options.pane);

  // Scroll into view when selected via keyboard navigation
  useEffect(() => {
    if (isSelected) {
      ref.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }, [isSelected]);

  // Sync focus engine when mouse clicks this element.
  // Without this, clicking a focusable element leaves the engine's activeIndex
  // at its previous position — subsequent j/k navigation starts from the wrong place.
  useEffect(() => {
    const el = ref.current;
    if (!el || options.disabled) return;

    const onMouseDown = () => {
      const opts = optionsRef.current;
      if (opts.disabled) return;
      engine.getState().focusNode(opts.pane, opts.region, opts.index);
    };

    el.addEventListener('mousedown', onMouseDown);
    return () => el.removeEventListener('mousedown', onMouseDown);
  }, [engine, options.disabled, options.id, options.index, options.pane, options.region]);

  useEffect(() => {
    if (options.disabled) return;

    engine.getState().registerNode({
      pane: options.pane,
      region: options.region,
      index: options.index,
      id: options.id,
      // Use ref-reading wrappers so the node registration is structurally
      // stable — the effect only re-fires when pane/region/index/id/disabled
      // actually change, not when callbacks are recreated.
      onSelect: () => onSelectRef.current?.(),
      onActivate: () => onActivateRef.current?.(),
      onEnter: () => onEnterRef.current?.(),
    });

    return () => {
      engine.getState().unregisterNode(options.pane, options.region, options.id);
    };
  }, [
    engine,
    options.disabled,
    options.id,
    options.index,
    options.pane,
    options.region,
  ]);

  const focus = () => {
    const opts = optionsRef.current;
    if (opts.disabled) return;

    engine.getState().focusNode(opts.pane, opts.region, opts.index);
    onSelectRef.current?.();
    ref.current?.focus();
  };

  return {
    ref,
    isSelected,
    isPaneActive,
    focus,
  };
}
