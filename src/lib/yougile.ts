/**
 * <file_navigator>
 * <purpose>Shared Yougile constants and small utilities: task color options + lookup, tracked-hours formatting, the `isYougileTask` type guard (unified + legacy shapes), and priority dot classes.</purpose>
 * <navigation>
 * - `src/components/YougileTaskEditor.tsx`, `src/components/KanbanTaskCard.tsx` — color/sticker rendering.
 * - `isYougileTask` narrows the legacy `Task | YougileTask` union (dual system — see AGENTS.md).
 * - `src/lib/yougile-editor.ts` — sibling helpers for editor data shaping.
 * </navigation>
 * <invariants>
 * - `isYougileTask` MUST recognize BOTH the unified `provider === 'yougile'` task and the legacy `columnId` + `completed` shape.
 * - `getYougileTaskColorValue` returns `null` for unknown/missing colors — callers must handle `null`.
 * </invariants>
 * <touchpoints>
 * - ADD a task color → push to `YOUGILE_TASK_COLOR_OPTIONS` (the `*MAP` derives from it).
 * - ADD a priority level → add an entry to `PRIORITY_DOT_CLASS`.
 * </touchpoints>
 * </file_navigator>
 */

export const YOUGILE_TASK_COLOR_OPTIONS = [
  { value: 'task-primary', label: 'Default', hex: '#7B869E' },
  { value: 'task-gray', label: 'Gray', hex: '#667085' },
  { value: 'task-red', label: 'Red', hex: '#EB3737' },
  { value: 'task-pink', label: 'Pink', hex: '#E25EF2' },
  { value: 'task-yellow', label: 'Yellow', hex: '#F5CC00' },
  { value: 'task-green', label: 'Green', hex: '#5CDC11' },
  { value: 'task-turquoise', label: 'Turquoise', hex: '#08A7A9' },
  { value: 'task-blue', label: 'Blue', hex: '#5089F2' },
  { value: 'task-violet', label: 'Violet', hex: '#CC8CFF' },
] as const;

const YOUGILE_TASK_COLOR_MAP = new Map<string, string>(
  YOUGILE_TASK_COLOR_OPTIONS.map((option) => [option.value, option.hex])
);

export function getYougileTaskColorValue(color: string | null | undefined): string | null {
  if (!color) return null;
  return YOUGILE_TASK_COLOR_MAP.get(color) ?? null;
}

export function formatYougileTrackedHours(hours: number | null | undefined): string {
  if (hours == null) return '—';

  const totalMinutes = Math.round(hours * 60);
  const wholeHours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (wholeHours === 0) return `${minutes}m`;
  if (minutes === 0) return `${wholeHours}h`;
  return `${wholeHours}h ${minutes}m`;
}

/**
 * Type guard: true when the task comes from Yougile.
 * Checks either the `provider` field (unified Task) or `columnId` + `completed` (legacy YougileTask).
 */
export function isYougileTask(task: Record<string, unknown>): boolean {
  return task.provider === 'yougile' || ('columnId' in task && task.columnId !== undefined && 'completed' in task);
}

export const PRIORITY_DOT_CLASS: Record<string, string> = {
  urgent: 'bg-red-400',
  high: 'bg-orange-400',
  medium: 'bg-yellow-400',
  low: 'bg-blue-400',
  none: '',
};
