/**
 * <file_navigator>
 * <purpose>Shared priority vocabulary for the UI: the ordered `priorityOptions` used in pickers/selectors plus a `priorityColor` lookup for badges. Single source of truth for priority labels and colors.</purpose>
 * <navigation>
 * - `src/types.ts` — `TaskPriority` union these options enumerate.
 * - `src-tauri/src/parser.rs` / `src-tauri/src/models.rs` — Rust `TaskPriority` enum that must match these literals.
 * - `src/App.tsx` / `src/Dashboard.tsx` — render priorities via `priorityOptions` and `priorityColor`.
 * </navigation>
 * <invariants>
 * - The `value` literals MUST equal the `TaskPriority` union in `src/types.ts` and the Rust enum — adding a priority requires updating all three.
 * - Keep one color per priority here instead of spreading Tailwind classes across components.
 * </invariants>
 * <touchpoints>
 * - ADD a priority level → extend `TaskPriority` (`types.ts`), the Rust enum/parser, and the entries here together.
 * - CHANGE a color → edit only this file.
 * </touchpoints>
 * </file_navigator>
 */
import type { TaskPriority } from '@/types';

export const priorityOptions: { value: TaskPriority; label: string; color: string }[] = [
  { value: 'none', label: 'None', color: 'text-zinc-600' },
  { value: 'low', label: 'Low', color: 'text-blue-400' },
  { value: 'medium', label: 'Medium', color: 'text-yellow-400' },
  { value: 'high', label: 'High', color: 'text-orange-400' },
  { value: 'urgent', label: 'Urgent', color: 'text-red-400' },
];

export const priorityColor: Record<string, string> = {
  urgent: 'text-red-400',
  high: 'text-orange-400',
  medium: 'text-yellow-400',
  low: 'text-blue-400',
};
