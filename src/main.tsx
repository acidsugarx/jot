/**
 * <file_navigator>
 * <purpose>Single Vite entry for all three windows: routes a different React root per `getCurrentWindow().label` (`main` / `dashboard` / `settings`), applies the saved theme before first paint, and boots Yougile sync.</purpose>
 * <navigation>
 * - `src/App.tsx` — root rendered when `label === 'main'` (capture overlay).
 * - `src/Dashboard.tsx` — root rendered when `label === 'dashboard'`.
 * - `src/Settings.tsx` — root rendered when `label === 'settings'`.
 * - `src/components/FocusProvider.tsx` — wraps every root; `captureKeys` enabled for `main` + `dashboard` only.
 * - `src/components/ErrorBoundary.tsx` — outer crash-recovery wrapper, receives `windowLabel`.
 * - `src/store/use-yougile-store.ts` — `hydrateSyncState` / `listenForSyncUpdates` initialized for non-settings windows.
 * </navigation>
 * <invariants>
 * - `label` MUST be derived from `getCurrentWindow()` and fall back to `'main'` outside Tauri so dev (browser) mode still renders.
 * - Never call Tauri APIs (`invoke`, `getCurrentWindow`) without the `'__TAURI_INTERNALS__' in window` guard.
 * - Yougile sync listeners are created ONLY when `label !== 'settings'`.
 * </invariants>
 * <touchpoints>
 * - ADD a fourth window → add its `label` branch, a new root component, and a window-builder in `src-tauri/src/lib.rs`.
 * - CHANGE which windows capture keys → edit the `needsKeyCapture` condition here.
 * </touchpoints>
 * </file_navigator>
 */
import React from 'react';
import ReactDOM from 'react-dom/client';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { invoke } from '@tauri-apps/api/core';

import App from './App';
import Settings from './Settings';
import Dashboard from './Dashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FocusProvider } from './components/FocusProvider';
import { useYougileStore } from './store/use-yougile-store';
import type { AppSettings } from './types';
import './styles.css';

const label = '__TAURI_INTERNALS__' in window ? getCurrentWindow().label : 'main';

// Apply saved theme before render to avoid flash
if ('__TAURI_INTERNALS__' in window) {
  invoke<AppSettings>('get_settings')
    .then((settings) => {
      document.documentElement.setAttribute('data-theme', settings.theme);
      void getCurrentWindow().setTheme(settings.theme === 'light' ? 'light' : 'dark');
    })
    .catch(() => {});

  // Only init Yougile sync for windows that need it (not settings)
  if (label !== 'settings') {
    void useYougileStore.getState().hydrateSyncState();
    const unlistenSync = useYougileStore.getState().listenForSyncUpdates();

    if (import.meta.hot) {
      import.meta.hot.dispose(() => {
        unlistenSync();
      });
    }
  }
}

let Page = <App />;
if (label === 'settings') {
  Page = <Settings />;
} else if (label === 'dashboard') {
  Page = <Dashboard />;
}

// Dashboard and capture bar need the focus engine to capture keys
const needsKeyCapture = label === 'main' || label === 'dashboard';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <ErrorBoundary windowLabel={label}>
    <React.StrictMode>
      <FocusProvider captureKeys={needsKeyCapture}>
        {Page}
      </FocusProvider>
    </React.StrictMode>
  </ErrorBoundary>
);
