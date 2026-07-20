/**
 * <file_navigator>
 * <purpose>Shared contract types for local tasks: the TypeScript mirror of the Rust models in `src-tauri/src/models.rs` and the SQLite schema. Consumed across stores, components, and IPC boundaries.</purpose>
 * <navigation>
 * - `src-tauri/src/models.rs` — authoritative Rust structs these mirror (keep field names/types in sync).
 * - `src-tauri/src/db/migrations.rs` — SQLite schema backing `Task` / `KanbanColumn` / `Checklist` / `Tag`.
 * - `src/store/use-task-store.ts` — owns local-task CRUD via `invoke()` using these input/response types.
 * - `src/types/yougile.ts` — Yougile-specific task shape; `Task` carries optional Yougile fields to unify both in the UI.
 * </navigation>
 * <invariants>
 * - `TaskStatus` is a free-form string that must match a `KanbanColumn.statusKey` or equal `'archived'` — never invent new status literals here.
 * - `TaskPriority` literals (`none|low|medium|high|urgent`) MUST stay byte-for-byte identical to the Rust `TaskPriority` enum and the parser vocabulary.
 * - When adding optional Yougile fields to `Task`, keep them optional so local tasks remain valid.
 * </invariants>
 * <touchpoints>
 * - ADD a task column → add the field to `models.rs`, the migration, this `Task`, and the matching `Create`/`Update` input types together.
 * - CHANGE a type → update both this file and `models.rs` in the same change; mismatched shapes break IPC silently.
 * </touchpoints>
 * </file_navigator>
 */
// status is a free-form string matching a KanbanColumn.statusKey, or "archived"
export type TaskStatus = string;
export type TaskPriority = 'none' | 'low' | 'medium' | 'high' | 'urgent';

export interface Task {
  id: string;
  title: string;
  description: string | null;
  // Provider identity (set by frontend mapping)
  provider?: 'local' | 'yougile';
  // Status
  status: TaskStatus;
  priority: TaskPriority;
  tags: string[];
  dueDate: string | null;
  // Provider-specific
  linkedNotePath: string | null;
  color: string | null;
  url?: string | null;             // Yougile: link to original task
  createdAt: string;
  updatedAt: string;
  parentId: string | null;
  // Time tracking
  timeEstimated: number | null;
  timeSpent: number | null;
  // Yougile-specific (optional, set when provider === 'yougile')
  columnId?: string;
  completed?: boolean;
  archived?: boolean;
  assigned?: string[];
  subtaskIds?: string[];
}

export interface CreateTaskInput {
  title?: string | null;
  rawInput?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  tags?: string[] | null;
  dueDate?: string | null;
  linkedNotePath?: string | null;
  parentId?: string | null;
  color?: string | null;
  // Provider support
  provider?: 'local' | 'yougile';
  columnId?: string;
  description?: string;
}

export interface UpdateTaskStatusInput {
  id: string;
  status: TaskStatus;
}

export interface UpdateTaskInput {
  id: string;
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  tags?: string[];
  dueDate?: string | null;
  color?: string | null;
  timeEstimated?: number | null;
  timeSpent?: number | null;
  // Provider support
  provider?: 'local' | 'yougile';
  columnId?: string;
  completed?: boolean;
  archived?: boolean;
}

export interface AppSettings {
  vaultDir: string | null;
  theme: string;
  yougileEnabled: boolean;
}

export interface KanbanColumn {
  id: string;
  name: string;
  statusKey: string;
  position: number;
}

export interface CreateColumnInput {
  name: string;
}

export interface UpdateColumnInput {
  id: string;
  name?: string;
}

export interface ReorderColumnsInput {
  ids: string[];
}

export interface Checklist {
  id: string;
  taskId: string;
  title: string;
  position: number;
  items: ChecklistItem[];
}

export interface ChecklistItem {
  id: string;
  checklistId: string;
  text: string;
  completed: boolean;
  position: number;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
}
