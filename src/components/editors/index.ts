/**
 * <file_navigator>
 * <purpose>Barrel that re-exports the Yougile task editor's composable sub-components (header, fields, rich-text editor, chat, and section pieces).</purpose>
 * <navigation>
 * - `src/components/YougileTaskEditor.tsx` — composes these pieces into the full editor.
 * - `./EditorField.tsx` / `./EditorFields.tsx` / `./EditorHeader.tsx` — structural pieces.
 * - `./TipTapEditor.tsx` — rich-text description editor.
 * - `./ChatPanel.tsx`, `./ChecklistSection.tsx`, `./StickerSection.tsx`, `./SubtaskSection.tsx`, `./TimeTrackingSection.tsx`, `./ImagePreviewOverlay.tsx` — feature sections.
 * </navigation>
 * <touchpoints>
 * - ADD a new editor section → export it here so `YougileTaskEditor` can import it from `@/components/editors`.
 * - RENAME/REMOVE an export → update every importer in `YougileTaskEditor.tsx`.
 * </touchpoints>
 * </file_navigator>
 */
export { EditorField } from './EditorField';
export { EditorHeader } from './EditorHeader';
export { EditorFields } from './EditorFields';
export { ChatPanel } from './ChatPanel';
export { StickerSection } from './StickerSection';
export type { StickerDef } from './StickerSection';
export { TimeTrackingSection } from './TimeTrackingSection';
export { ImagePreviewOverlay } from './ImagePreviewOverlay';
export { ChecklistSection } from './ChecklistSection';
export { SubtaskSection } from './SubtaskSection';
export { TipTapEditor } from './TipTapEditor';
