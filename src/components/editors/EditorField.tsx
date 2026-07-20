/**
 * <file_navigator>
 * <purpose>Focusable wrapper that turns each Yougile task-editor field into a `j`/`k`-navigable focus-engine node (pane `editor`, region `editor`).</purpose>
 * <navigation>
 * - `src/hooks/use-focusable.ts` — registers the field into the focus engine; provides `ref` + `isSelected`.
 * - `src/lib/focus-engine.ts` — owns pane/region registry and INSERT/NORMAL modes.
 * - `src/components/editors/EditorFields.tsx` — composes several `EditorField`s for the metadata fields.
 * - `src/components/YougileTaskEditor.tsx` — root consumer of the editor pane.
 * </navigation>
 * <invariants>
 * - On activate, always transition the focus engine to INSERT mode so typing is captured by the inner control.
 * - `index` must be unique within the `editor` region — duplicate indices break `j`/`k` ordering.
 * </invariants>
 * <touchpoints>
 * - ADD a navigable field → wrap it in `<EditorField index={n}>` and ensure `n` is unique across the editor pane.
 * - CHANGE the pane/region key → update every `EditorField` caller and the focus-engine registration.
 * </touchpoints>
 * </file_navigator>
 */
// ── Editor Field — focusable wrapper for Yougile task editor fields ────────
//
// Extracted from YougileTaskEditor.tsx (Phase 4).
// Wraps each editor field as a focusable node for j/k navigation.
// ──────────────────────────────────────────────────────────────────────────────

import type { ReactNode } from 'react';
import { focusEngine } from '@/lib/focus-engine';
import { useFocusable } from '@/hooks/use-focusable';

interface EditorFieldProps {
  index: number;
  id?: string;
  onActivate?: () => void;
  onEnter?: () => void;
  children: (isSelected: boolean) => ReactNode;
}

export function EditorField({ index, id: idProp, onActivate, onEnter, children }: EditorFieldProps) {
  const { ref, isSelected } = useFocusable<HTMLDivElement>({
    pane: 'editor',
    region: 'editor',
    index,
    id: idProp ?? `yougile-field-${index}`,
    onActivate: () => {
      onActivate?.();
      focusEngine.getState().setMode('INSERT');
    },
    onEnter,
  });

  return (
    <div ref={ref}>
      {children(isSelected)}
    </div>
  );
}
