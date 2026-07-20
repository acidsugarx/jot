/**
 * <file_navigator>
 * <purpose>Frontend TypeScript types mirroring Yougile's REST models in camelCase — `YougileTask`, account/project/board/column/user/sticker/checklist/time-tracking types, `YougileContext`/`YougileSyncState`, and `TaskTemplate` inputs. Legacy dual-system alongside `Task` in `src/types.ts`.</purpose>
 * <navigation>
 * - `src-tauri/src/yougile/models.rs` — Rust source of truth; this file mirrors it (serde renames live at the boundary).
 * - `src/store/use-yougile-store.ts`, `src/components/YougileTaskEditor.tsx`, `src/components/editors/**` — primary consumers.
 * - `src/lib/yougile-editor.ts`, `src/lib/settings-navigation.ts` — import checklist/context types.
 * </navigation>
 * <invariants>
 * - Field names are camelCase here and snake_case in Rust — keep the serde rename boundary intact; never mix conventions across it.
 * - API-driven fields are optional (`?`) — never assume presence; always null/undefined-guard.
 * </invariants>
 * <touchpoints>
 * - ADD a Yougile API field → mirror it here AND in `src-tauri/src/yougile/models.rs`.
 * - CHANGE/REMOVE a field → grep its type name and update every consumer.
 * </touchpoints>
 * </file_navigator>
 */

export interface YougileCompany {
  id: string;
  title: string;
}

export interface YougileAccount {
  id: string;
  email: string;
  companyId: string;
  companyName: string;
  createdAt: string;
}

export interface YougileProject {
  id: string;
  title: string;
  deleted?: boolean;
  timestamp?: number;
  color?: string;
  users?: Record<string, string>;
}

export interface YougileBoard {
  id: string;
  title: string;
  projectId?: string;
  deleted: boolean;
}

export interface YougileColumn {
  id: string;
  title: string;
  boardId?: string;
  color?: number;
  deleted: boolean;
}

export interface YougileUser {
  id: string;
  email?: string;
  realName?: string;
  isAdmin?: boolean;
  status?: string;
  lastActivity?: number;
}

export interface YougileStringStickerState {
  id: string;
  name: string;
  color?: string;
  deleted?: boolean;
}

export interface YougileStringSticker {
  id: string;
  name: string;
  icon?: string;
  deleted?: boolean;
  states: YougileStringStickerState[];
}

export interface YougileSprintStickerState {
  id: string;
  name: string;
  begin?: number;
  end?: number;
  deleted?: boolean;
}

export interface YougileSprintSticker {
  id: string;
  name: string;
  deleted?: boolean;
  states: YougileSprintStickerState[];
}

export interface YougileChecklistItem {
  id?: string;
  title: string;
  completed: boolean;
}

export interface YougileChecklist {
  id?: string;
  title: string;
  items: YougileChecklistItem[];
}

export interface YougileDeadline {
  deadline?: number;
  startDate?: number;
  withTime?: boolean;
  history: string[];
  blockedPoints: string[];
  links: string[];
  deleted?: boolean;
  empty?: boolean;
}

export interface YougileTimeTracking {
  plan?: number;
  work?: number;
  deleted?: boolean;
}

export interface YougileStopwatch {
  running: boolean;
  seconds: number;
  atMoment?: number;
  deleted?: boolean;
}

export interface YougileTimer {
  running: boolean;
  seconds: number;
  since?: number;
  deleted?: boolean;
}

export interface YougileTask {
  id: string;
  title: string;
  description?: string;
  color?: string;
  columnId?: string;
  completed: boolean;
  archived: boolean;
  deleted: boolean;
  assigned: string[];
  subtasks: string[];
  checklists?: YougileChecklist[];
  stickers?: Record<string, unknown>;
  deadline?: YougileDeadline;
  timeTracking?: YougileTimeTracking;
  stopwatch?: YougileStopwatch;
  timer?: YougileTimer;
  createdBy?: string;
  timestamp?: number;
}

export interface CreateYougileTask {
  title: string;
  rawInput?: string;
  columnId: string;
  description?: string;
  color?: string;
  assigned?: string[];
  deadline?: YougileDeadline;
  timeTracking?: YougileTimeTracking;
  stickers?: Record<string, string>;
  checklists?: YougileChecklist[];
  stopwatch?: YougileStopwatch;
  timer?: YougileTimer;
}

export interface UpdateYougileTask {
  title?: string;
  description?: string;
  color?: string;
  columnId?: string;
  completed?: boolean;
  archived?: boolean;
  deleted?: boolean;
  assigned?: string[];
  subtasks?: string[];
  deadline?: YougileDeadline;
  timeTracking?: YougileTimeTracking;
  stickers?: Record<string, unknown>;
  checklists?: YougileChecklist[];
  stopwatch?: YougileStopwatch;
  timer?: YougileTimer;
}

export interface YougileChatMessage {
  id: number;
  fromUserId: string;
  text: string;
  textHtml?: string;
  label?: string;
  editTimestamp?: number;
  deleted: boolean;
}

export interface YougileFileUploadResponse {
  result: string;
  url: string;
  fullUrl: string;
}

export interface YougileContext {
  accountId: string | null;
  projectId: string | null;
  projectName: string | null;
  boardId: string | null;
  boardName: string | null;
}

export interface YougileSyncState extends YougileContext {
  activeSource: 'local' | 'yougile';
}

export interface TaskTemplate {
  id: string;
  title: string;
  description: string | null;
  color: string | null;
  checklists: YougileChecklist[];
  stickers: Record<string, string>;
  columnId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskTemplateInput {
  title: string;
  description?: string | null;
  color?: string | null;
  checklists?: YougileChecklist[];
  stickers?: Record<string, string>;
  columnId?: string | null;
}

export interface UpdateTaskTemplateInput {
  id: string;
  title?: string;
  description?: string | null;
  color?: string | null;
  checklists?: YougileChecklist[];
  stickers?: Record<string, string>;
  columnId?: string | null;
}
