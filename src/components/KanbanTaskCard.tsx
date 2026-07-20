/**
 * <file_navigator>
 * <purpose>Unified kanban card rendering both local `Task` and `YougileTask`; merges the `@dnd-kit` sortable ref with the focus-engine ref and selects/opens the task on click.</purpose>
 * <navigation>
 * - `src/types.ts` / `src/types/yougile.ts` — `Task` and `YougileTask` shapes unified as `CardTask`.
 * - `src/hooks/use-focusable.ts` — registers the card into the focus tree (`pane: 'task-view'`).
 * - `src/store/use-task-store.ts` / `src/store/use-yougile-store.ts` — `selectTask` + `setIsEditorOpen` on activate.
 * - `src/components/KanbanColumn.tsx` — renders cards; `isOverlay` variant is the DnD drag preview.
 * </navigation>
 * <invariants>
 * - The `isYougile()` predicate narrows `CardTask` via `provider`/`columnId`+`completed`; never assume one shape.
 * - `mergedRef` must set BOTH the dnd-kit `setNodeRef` and the focus `focusRef`, or drag/focus break.
 * - While dragging (non-overlay), render only the translucent placeholder.
 * </invariants>
 * <touchpoints>
 * - ADD a task metadata badge → extend both the local and Yougile render branches.
 * - ADD a unified `provider` field to local tasks → simplify the `isYougile` predicate and `CardTask` narrowing.
 * </touchpoints>
 * </file_navigator>
 */
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Task } from '@/types';
import { YougileTask } from '@/types/yougile';
import { FileText, Users, ListChecks } from 'lucide-react';
import { getYougileTaskColorValue, PRIORITY_DOT_CLASS } from '@/lib/yougile';
import { useTaskStore } from '@/store/use-task-store';
import { useYougileStore } from '@/store/use-yougile-store';
import { useFocusable } from '@/hooks/use-focusable';


// Unified card item — either a local Task or a YougileTask
export type CardTask = Task | YougileTask;

function isYougile(task: CardTask): task is YougileTask {
  return ('provider' in task && task.provider === 'yougile') || ('columnId' in task && (task as YougileTask).columnId !== undefined && (task as YougileTask).completed !== undefined);
}

interface TaskCardProps {
  task: CardTask;
  isOverlay?: boolean;
  columnIndex: number;
  taskIndex: number;
}

export function KanbanTaskCard({ task, isOverlay, columnIndex, taskIndex }: TaskCardProps) {
  const {
    selectTask: selectLocalTask,
  setIsEditorOpen,
  } = useTaskStore();
  const {
    selectTask: selectYougileTask,
  } = useYougileStore();
  const isYougileCard = isYougile(task);

  // Focus engine integration
  const { ref: focusRef, isSelected: isFocusSelected, focus } = useFocusable({
    pane: 'task-view',
    region: `column-${columnIndex}`,
    index: taskIndex,
    id: task.id,
    onSelect: () => {
      if (isYougileCard) {
        selectYougileTask(task.id);
      } else {
        selectLocalTask(task.id);
      }
    },
    onActivate: () => setIsEditorOpen(true),
  });

  const isSelected = isFocusSelected;
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: 'Task', task },
  });

  // Merge refs for both dnd-kit and focus engine
  const mergedRef = (node: HTMLDivElement | null) => {
    setNodeRef(node);
    focusRef.current = node;
  };

  const style = {
    transition,
    transform: CSS.Translate.toString(transform),
  };

  if (isDragging && !isOverlay) {
    return (
      <div
        ref={mergedRef}
        style={style}
        className="h-[44px] w-full rounded border border-cyan-500/20 bg-zinc-900/20"
      />
    );
  }

  if (isYougileCard) {
    // Yougile task rendering
    const deadlineTs = task.deadline?.deadline;
    const deadlineStr = deadlineTs
      ? new Date(deadlineTs).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
      : null;
    const isDone = task.completed;
    const colorStripe = getYougileTaskColorValue(task.color);

    return (
      <div
        ref={mergedRef}
        style={style}
        {...attributes}
        {...listeners}
        onClick={() => focus()}
        onDoubleClick={() => {
          focus();
          setIsEditorOpen(true);
        }}
        className={`relative flex cursor-grab flex-col gap-1 rounded px-2.5 py-2 transition-colors active:cursor-grabbing ${
          isOverlay
            ? 'rotate-1 scale-[1.02] border border-cyan-500/40 bg-[#1e1e22] shadow-xl cursor-grabbing'
            : isSelected
              ? 'ring-1 ring-cyan-500/40 border-l-2 border-l-cyan-500 bg-cyan-500/[0.03]'
              : 'hover:bg-zinc-900/40'
        }`}
      >
        {/* Color stripe */}
        {colorStripe && !isSelected && (
          <div
            className="absolute left-0 top-0 bottom-0 w-0.5 rounded-l"
            style={{ backgroundColor: colorStripe }}
          />
        )}

        <div className="flex items-center gap-2">
          <span className={`min-w-0 flex-1 truncate text-sm ${isDone ? 'text-zinc-600 line-through' : 'text-zinc-200'}`}>
            {task.title}
          </span>
        </div>

        {(deadlineStr || task.assigned.length > 0 || (task.subtasks?.length ?? 0) > 0) && (
          <div className="flex items-center gap-1.5">
            {deadlineStr && (
              <span className="font-mono text-[10px] text-zinc-700">{deadlineStr}</span>
            )}
            {task.assigned.length > 0 && (
              <span className="flex items-center gap-0.5 font-mono text-[10px] text-zinc-700">
                <Users className="h-2.5 w-2.5" />
                {task.assigned.length}
              </span>
            )}
            {(task.subtasks?.length ?? 0) > 0 && (
              <span className="flex items-center gap-0.5 font-mono text-[10px] text-zinc-700">
                <ListChecks className="h-2.5 w-2.5" />
                {task.subtasks!.length}
              </span>
            )}
          </div>
        )}
      </div>
    );
  }

  // Local task rendering (original)
  const hasMeta = task.priority !== 'none' || task.tags.length > 0 || task.dueDate;

  return (
    <div
      ref={mergedRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => focus()}
      onDoubleClick={() => {
        focus();
        setIsEditorOpen(true);
      }}
      className={`relative flex cursor-grab flex-col gap-1 rounded px-2.5 py-2 transition-colors active:cursor-grabbing ${
        isOverlay
          ? 'rotate-1 scale-[1.02] border border-cyan-500/40 bg-[#1e1e22] shadow-xl cursor-grabbing'
          : isSelected
            ? 'ring-1 ring-cyan-500/40 border-l-2 border-l-cyan-500 bg-cyan-500/[0.03]'
            : 'hover:bg-zinc-900/40'
      }`}
    >
      <div className="flex items-center gap-2">
        {task.priority !== 'none' && PRIORITY_DOT_CLASS[task.priority] && (
          <div className={`h-1.5 w-1.5 shrink-0 rounded-full ${PRIORITY_DOT_CLASS[task.priority]}`} />
        )}
        <span className="min-w-0 flex-1 truncate text-sm text-zinc-200">
          {task.title}
        </span>
        {task.linkedNotePath && (
          <FileText className="h-3 w-3 shrink-0 text-cyan-600/40" />
        )}
      </div>

      {hasMeta && (
        <div className="flex items-center gap-1.5 pl-[14px]">
          {task.tags.map(tag => (
            <span key={tag} className="font-mono text-[10px] text-zinc-700">#{tag}</span>
          ))}
          {task.dueDate && (
            <span className="font-mono text-[10px] text-zinc-700">
              {new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
