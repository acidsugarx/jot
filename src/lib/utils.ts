/**
 * <file_navigator>
 * <purpose>`cn()` — the project's className merge utility: combines `clsx` (conditional classes) with `tailwind-merge` (de-duplicates and conflict-resolves Tailwind classes).</purpose>
 * <navigation>
 * - Imported across essentially every component for conditional styling; referenced throughout `src/components/**`.
 * </navigation>
 * <invariants>
 * - `cn()` MUST resolve Tailwind class conflicts via `twMerge` (later classes win) — never bypass it with raw template-string concatenation.
 * </invariants>
 * <touchpoints>
 * - Upgrading `clsx` / `tailwind-merge` → re-verify conflict-resolution behavior still matches component expectations.
 * </touchpoints>
 * </file_navigator>
 */

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
