/**
 * <file_navigator>
 * <purpose>Minimal loading placeholder — a pulsing zinc block with an optional `className` passthrough.</purpose>
 * <navigation>
 * - Used across editor surfaces and views wherever async content loads (e.g. `src/components/YougileTaskEditor.tsx`).
 * </navigation>
 * <touchpoints>
 * - EDIT the placeholder look → change the classes here.
 * </touchpoints>
 * </file_navigator>
 */
export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded bg-zinc-800 ${className}`} />
  );
}
