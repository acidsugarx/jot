/**
 * <file_navigator>
 * <purpose>Cross-window navigation handoff via localStorage — persist/consume the active settings tab and the capture-bar→templates creation intent across the capture overlay, dashboard, and settings windows.</purpose>
 * <navigation>
 * - `src/App.tsx` — capture bar calls `persistTemplateIntent` / `persistSettingsTab` before opening another window.
 * - `src/Settings.tsx` — calls `consumeStoredSettingsTab` / `consumeTemplateIntent` on mount.
 * - `src/types/yougile.ts` — `YougileChecklist` is part of the template draft payload.
 * </navigation>
 * <invariants>
 * - `consume*` functions delete the stored value after reading — the handoff is one-shot; never leave stale intent.
 * - Every storage access is guarded by `canUseStorage()` so it is safe outside the browser / without `localStorage`.
 * </invariants>
 * <touchpoints>
 * - ADD a settings tab → extend the `SettingsTab` union and wire the new tab in `Settings.tsx`.
 * - CHANGE the handoff payload → update both the `persist*` and matching `consume*` plus the `*NavigationIntent` interfaces.
 * </touchpoints>
 * </file_navigator>
 */

import type { YougileChecklist } from '@/types/yougile';

export type SettingsTab = 'general' | 'vault' | 'ui' | 'accounts';

export interface TemplateNavigationDraft {
  title: string;
  description?: string | null;
  color?: string | null;
  checklists?: YougileChecklist[];
  stickers?: Record<string, string>;
  columnId?: string | null;
}

export interface TemplateNavigationIntent {
  mode: 'new';
  draft?: TemplateNavigationDraft;
}

export interface SettingsNavigationPayload {
  tab: SettingsTab;
  templateIntent?: TemplateNavigationIntent;
}

export const SETTINGS_NAVIGATION_EVENT = 'settings-navigation';

const SETTINGS_TAB_STORAGE_KEY = 'jot:settings:tab';
const TEMPLATE_INTENT_STORAGE_KEY = 'jot:settings:template-intent';

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function persistSettingsTab(tab: SettingsTab): void {
  if (!canUseStorage()) return;
  window.localStorage.setItem(SETTINGS_TAB_STORAGE_KEY, tab);
}

export function consumeStoredSettingsTab(): SettingsTab | null {
  if (!canUseStorage()) return null;
  const value = window.localStorage.getItem(SETTINGS_TAB_STORAGE_KEY) as SettingsTab | null;
  window.localStorage.removeItem(SETTINGS_TAB_STORAGE_KEY);
  return value;
}

export function persistTemplateIntent(intent: TemplateNavigationIntent): void {
  if (!canUseStorage()) return;
  window.localStorage.setItem(TEMPLATE_INTENT_STORAGE_KEY, JSON.stringify(intent));
}

export function consumeTemplateIntent(): TemplateNavigationIntent | null {
  if (!canUseStorage()) return null;
  const raw = window.localStorage.getItem(TEMPLATE_INTENT_STORAGE_KEY);
  window.localStorage.removeItem(TEMPLATE_INTENT_STORAGE_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as TemplateNavigationIntent;
  } catch {
    return null;
  }
}
