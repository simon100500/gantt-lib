# GanttChart Props

`GanttChart` supports three modes:

- Omitted `mode` or `mode="gantt"` renders the task Gantt chart and requires `tasks`.
- `mode="table-matrix"` renders the standard `TaskList` on the left plus arbitrary matrix columns on the right.
- `mode="resource-planner"` renders the resource planner and requires `resources`.

```typescript
type GanttChartProps<TTask extends Task = Task, TItem extends ResourceTimelineItem = ResourceTimelineItem> =
  | GanttModeProps<TTask>
  | TableMatrixModeProps<TTask>
  | ResourcePlannerChartProps<TItem>;

interface GanttModeProps<TTask extends Task = Task> {
  mode?: 'gantt';
  tasks: TTask[];
  timelineMarkers?: TimelineMarker[];
  dayWidth?: number;
  rowHeight?: number;
  headerHeight?: number;
  containerHeight?: number | string;
  viewMode?: 'day' | 'week' | 'month';
  /** Inclusive visible range; disables automatic trailing month padding. */
  dateRange?: { start: Date; end: Date };
  onTasksChange?: (tasks: TTask[]) => void;
  onScheduleIntent?: (intent: GanttScheduleIntent) => void;
  onAdd?: (task: TTask) => void;
  onDelete?: (taskId: string) => void;
  onInsertAfter?: (taskId: string, newTask: TTask) => void;
  onReorder?: (tasks: TTask[], movedTaskId?: string, inferredParentId?: string) => void;
  onPromoteTask?: (taskId: string) => void;
  onDemoteTask?: (taskId: string, newParentId: string) => void;
  onValidateDependencies?: (result: ValidationResult) => void;
  enableAutoSchedule?: boolean;
  disableConstraints?: boolean;
  onCascade?: (tasks: Task[]) => void;
  showTaskList?: boolean;
  showChart?: boolean;
  showTaskDateLabels?: boolean;
  showTaskNames?: boolean;
  showBaseline?: boolean;
  taskListWidth?: number;
  disableTaskNameEditing?: boolean;
  disableDependencyEditing?: boolean;
  disableTaskDrag?: boolean;
  highlightExpiredTasks?: boolean;
  expiredHighlightMode?: 'full' | 'until-today';
  collapsedParentIds?: Set<string>;
  onToggleCollapse?: (parentId: string) => void;
  enableAddTask?: boolean;
  taskFilter?: TaskPredicate;
  highlightedTaskIds?: Set<string>;
  enableTaskMultiSelect?: boolean;
  selectedTaskIds?: Set<string>;
  onSelectedTaskIdsChange?: (taskIds: Set<string>) => void;
  customDays?: CustomDayConfig[];
  isWeekend?: (date: Date) => boolean;
  businessDays?: boolean;
  additionalColumns?: TaskListColumn<TTask>[];
  hiddenTaskListColumns?: readonly TaskListColumnId[];
  onHiddenTaskListColumnsChange?: (columnIds: TaskListColumnId[]) => void;
  taskListColumnWidths?: TaskListColumnWidthMap;
  onTaskListColumnWidthsChange?: (widths: TaskListColumnWidthMap) => void;
  taskListMenuCommands?: TaskListMenuCommand<TTask>[];
  renderTaskListActions?: (context: TaskListActionContext<TTask>) => React.ReactNode;
  renderTaskListMenu?: (context: TaskListActionContext<TTask>, commands: React.ReactNode) => React.ReactNode;
  hideTaskListRowActions?: boolean;
  fillParentRowsInTaskList?: boolean | ((task: TTask) => boolean);
  getTaskListNamePrefixIcon?: (task: TTask) => React.ReactNode;
  rowContentLines?: number;
}

interface TimelineMarker {
  date: string | Date;
  color?: string;
  name?: string;
}

interface TableMatrixModeProps<TTask extends Task = Task> {
  mode: 'table-matrix';
  tasks: TTask[];
  rowHeight?: number;
  headerHeight?: number;
  containerHeight?: number | string;
  onTasksChange?: (tasks: TTask[]) => void;
  onScheduleIntent?: (intent: GanttScheduleIntent) => void;
  onAdd?: (task: TTask) => void;
  onDelete?: (taskId: string) => void;
  onInsertAfter?: (taskId: string, newTask: TTask) => void;
  onReorder?: (tasks: TTask[], movedTaskId?: string, inferredParentId?: string) => void;
  onPromoteTask?: (taskId: string) => void;
  onDemoteTask?: (taskId: string, newParentId: string) => void;
  onValidateDependencies?: (result: ValidationResult) => void;
  enableAutoSchedule?: boolean;
  disableConstraints?: boolean;
  onCascade?: (tasks: Task[]) => void;
  showTaskList?: boolean;
  showChart?: boolean;
  showTaskDateLabels?: boolean;
  showTaskNames?: boolean;
  showBaseline?: boolean;
  taskListWidth?: number;
  disableTaskNameEditing?: boolean;
  disableDependencyEditing?: boolean;
  disableTaskDrag?: boolean;
  highlightExpiredTasks?: boolean;
  collapsedParentIds?: Set<string>;
  onToggleCollapse?: (parentId: string) => void;
  enableAddTask?: boolean;
  taskFilter?: TaskPredicate;
  highlightedTaskIds?: Set<string>;
  enableTaskMultiSelect?: boolean;
  selectedTaskIds?: Set<string>;
  onSelectedTaskIdsChange?: (taskIds: Set<string>) => void;
  additionalColumns?: TaskListColumn<TTask>[];
  hiddenTaskListColumns?: readonly TaskListColumnId[];
  onHiddenTaskListColumnsChange?: (columnIds: TaskListColumnId[]) => void;
  taskListColumnWidths?: TaskListColumnWidthMap;
  onTaskListColumnWidthsChange?: (widths: TaskListColumnWidthMap) => void;
  taskListMenuCommands?: TaskListMenuCommand<TTask>[];
  renderTaskListActions?: (context: TaskListActionContext<TTask>) => React.ReactNode;
  renderTaskListMenu?: (context: TaskListActionContext<TTask>, commands: React.ReactNode) => React.ReactNode;
  hideTaskListRowActions?: boolean;
  fillParentRowsInTaskList?: boolean | ((task: TTask) => boolean);
  getTaskListNamePrefixIcon?: (task: TTask) => React.ReactNode;
  rowContentLines?: number;
  matrixColumns: Array<TableMatrixColumn<TTask>>;
  matrixColumnGroups?: Array<TableMatrixColumnGroup>;
  onMatrixCellClick?: (context: TableMatrixCellClickContext<TTask>) => void;
}

interface ResourceTimelineItem {
  id: string;
  resourceId: string;
  taskId?: string;
  title: string;
  subtitle?: string;
  startDate: string | Date;
  endDate: string | Date;
  color?: string;
  locked?: boolean;
  metadata?: unknown;
}

interface ResourceTimelineResource<TItem extends ResourceTimelineItem = ResourceTimelineItem> {
  id: string;
  name: string;
  type?: 'Люди' | 'Оборудование' | 'Материалы' | string;
  scope?: 'Shared' | 'Project' | string;
  status?: 'Active' | 'Inactive' | string;
  items: TItem[];
}

interface ResourceTimelineResourceMenuCommand<TItem extends ResourceTimelineItem = ResourceTimelineItem> {
  id: string;
  label: string;
  icon?: React.ReactNode;
  onSelect: (resource: ResourceTimelineResource<TItem>) => void;
  isVisible?: (resource: ResourceTimelineResource<TItem>) => boolean;
  isDisabled?: (resource: ResourceTimelineResource<TItem>) => boolean;
  danger?: boolean;
  closeOnSelect?: boolean;
}

interface ResourcePlannerChartProps<TItem extends ResourceTimelineItem = ResourceTimelineItem> {
  mode: 'resource-planner';
  resources: Array<ResourceTimelineResource<TItem>>;
  dayWidth?: number;
  viewMode?: 'day' | 'week' | 'month';
  rowHeaderWidth?: number;
  laneHeight?: number;
  headerHeight?: number;
  customDays?: CustomDayConfig[];
  isWeekend?: (date: Date) => boolean;
  businessDays?: boolean;
  resourceGrouping?: false | 'type';
  readonly?: boolean;
  disableResourceReassignment?: boolean;
  renderItem?: (item: TItem) => React.ReactNode;
  getItemClassName?: (item: TItem) => string | undefined;
  onResourceItemClick?: (item: TItem) => void;
  onResourceItemMenuClick?: (item: TItem) => void;
  activeResourceItemId?: string | null;
  onResourceItemMove?: (move: ResourceTimelineMove<TItem>) => void;
  onResourceChange?: (resource: ResourceTimelineResource<TItem>) => void;
  onAddResource?: (resource: ResourceTimelineResource<TItem>) => void;
  enableAddResource?: boolean;
  resourceMenuCommands?: Array<ResourceTimelineResourceMenuCommand<TItem>>;
}
```

| Prop | Type | Default | Description |
|---|---|---|---|
| `tasks` | `Task[]` | required | Array of tasks to display. Row order in the chart matches array order (index 0 is the top row). |
| `dayWidth` | `number` | `40` | Width of each day column in pixels. In `'week'` view mode, this represents the width of a week column. Minimum effective value is approximately 20px — below that, day labels become illegible. |
| `viewMode` | `'day' \| 'week' \| 'month'` | `'day'` | View mode for the time scale. `'day'` = daily columns (default), `'week'` = weekly columns with weekends skipped, `'month'` = one column per calendar month. See Section 7.1 for implementation details. |
| `rowHeight` | `number` | `40` | Height of each task row in pixels. Also controls the task bar vertical position within the row. |
| `headerHeight` | `number` | `40` | Height of the time-scale header (month + day rows) in pixels. |
| `containerHeight` | `number \| string` | `undefined` | Height in pixels (`600`) or CSS units (`"80dvh"`). Give large schedules a bounded scroll viewport so the task list and timeline can share a virtual row window. |
| `onTasksChange` | `(tasks: Task[]) => void` | `undefined` | Called when tasks are modified. **Receives ONLY the changed tasks** (never the full array unless all actually changed). Single task = array of 1 element. Consumer must merge changed tasks into state. See Section 13 for usage patterns. |
| `onScheduleIntent` | `(intent: GanttScheduleIntent) => void` | `undefined` | Persistence boundary for scheduling interactions. Emits exactly one semantic intent after a completed move, resize, or duration edit. When supplied, the materialized scheduling cascade is not emitted through `onTasksChange` or `onCascade` as a persistence event. |
| `onTaskListBatchEdit` | `(edits: ReadonlyArray<{ previous: TTask; task: TTask }>) => void \| Promise<void>` | `undefined` | Receives one list of direct edits from range operations before scheduling and progress cascades. Custom text-bound edits use the same boundary. The host persists the changes together and owns undo and redo. Reject with an error to show the failure above the grid. |
| `onAdd` | `(task: Task) => void` | `undefined` | Receives a new task with a generated ID and the entered name. The consumer adds it to the array. |
| `enableAddTask` | `boolean` | `false` | Shows the add-task row when `onAdd` is supplied. New rows start with both dates empty. |
| `defaultTaskDurationDays` | `number` | `undefined` | Optional duration estimate for new rows, interpreted in project days. |
| `onDelete` | `(taskId: string) => void` | `undefined` | Called when user clicks the trash icon in the task list action panel. Receives the `taskId` of the task to delete. The library automatically cleans up dependencies pointing to this task. |
| `onInsertAfter` | `(taskId: string, newTask: Task) => void` | `undefined` | Called when user clicks the "+" insert button in the action panel. Receives the `taskId` to insert after and the `newTask` object. After insertion, the new task automatically enters edit mode (managed internally by the component). |
| `onReorder` | `(tasks: Task[], movedTaskId?: string, inferredParentId?: string) => void` | `undefined` | Called when tasks are reordered via drag-and-drop in the task list. `movedTaskId` is the ID of the dragged task. `inferredParentId` is the parent ID inferred from the drop position (undefined if dropped at root level). **Implementation:** update `parentId` of `movedTaskId` to `inferredParentId` (or remove `parentId` if `inferredParentId` is undefined). |
| `onPromoteTask` | `(taskId: string) => void` | `undefined` | Called when user clicks the "⬆" button to promote a child task to root level. **Optional** — if not provided, the library uses internal default logic (calls `onTasksChange` with the promoted task and reorders the task array). |
| `onDemoteTask` | `(taskId: string, newParentId: string) => void` | `undefined` | Called when user clicks the "⬇" button to make a task a child of the previous task. `newParentId` is the ID of the parent task. **Optional** — if not provided, the library uses internal default logic (calls `onTasksChange` with the demoted task and updated parent, removes dependencies between tasks to prevent circular references). |
| `onValidateDependencies` | `(result: ValidationResult) => void` | `undefined` | Called every time the tasks array changes. Receives a `ValidationResult` with all dependency errors (cycles, constraint violations, missing task references). |
| `enableAutoSchedule` | `boolean` | `false` | When `true` (hard mode): dragging a predecessor cascades all successor tasks to maintain their constraints. Dependency lines redraw in real-time during drag. |
| `disableConstraints` | `boolean` | `false` | When `true`: all drag constraint checks are skipped. Tasks can be placed freely, ignoring all dependency rules. Useful for debugging layouts or building unconstrained editors. |
| `onCascade` | `(tasks: Task[]) => void` | `undefined` | Called when a cascade drag completes in hard mode (`enableAutoSchedule={true}`). Receives all affected tasks including the dragged task. **When `onCascade` fires, `onTasksChange` does NOT fire for that drag.** Use `onCascade` to update state in hard mode. |
| `showTaskList` | `boolean` | `false` | When `true`, displays the TaskList panel on the left side of the chart. Built-in columns are resolved through the same pipeline as `additionalColumns`. The task list supports inline editing, hierarchy actions, and synchronized scrolling. |
| `showChart` | `boolean` | `true` | When `false`, hides the calendar chart area (timeline grid, task bars, dependencies). Useful for displaying only the task list. Combine with `showTaskList={false}` to show only the calendar. |
| `showTaskDateLabels` | `boolean` | `true` | When `false`, omits the date range label rendered to the left of each task bar. |
| `showTaskDatePins` | `boolean \| (task: TTask) => boolean` | `true` | Shows the built-in pin in task date cells. A predicate returning `false` also hides the pin controls in that task's calendar. A boolean only controls the date cells. |
| `renderTaskDateAction` | `(task: Task, boundary: 'start' \| 'end') => ReactNode` | `undefined` | Replaces the built-in cell pin with a custom date action. |
| `showTaskNames` | `boolean` | `true` | When `false`, omits the external task name rendered to the right of each task bar. Duration and progress labels remain independent. |
| `printDependencyLabels` | `boolean` | `false` | When `true`, renders task-list dependencies as compact text such as `[1.1]ОН+5, [1.2]НН` for print/PDF layouts instead of interactive chips. |
| `timelineMarkers` | `TimelineMarker[]` | `undefined` | Vertical markers rendered on the calendar grid for deadlines, checkpoints, or release dates. Each marker accepts `date`, optional `color`, and optional `name`. The line is aligned to the start of the day, renders a small flag at the top, and uses the library tooltip style instead of the browser default. In `viewMode="day"` the matching day cell in the header is highlighted with the same color and tooltip. Multiple markers are supported. |
| `showBaseline` | `boolean` | `false` | When `true`, renders a thin baseline line below task bars for tasks that provide both `baselineStartDate` and `baselineEndDate`. Baseline is visual-only and does not participate in drag, resize, dependencies, or auto-scheduling. |
| `taskListWidth` | `number` | `660` | Requested width of the task list panel in pixels. Only effective when `showTaskList={true}`. Actual width grows automatically when resolved built-in + custom columns require more space. |
| `disableTaskNameEditing` | `boolean` | `false` | When `true`, task names cannot be edited in the task list. Date editing is also disabled for locked tasks (see `task.locked` property). |
| `disableDependencyEditing` | `boolean` | `false` | When `true`, dependency editing is disabled in the task list. Users cannot add, remove, or modify dependencies via the UI. |
| `disableTaskDrag` | `boolean` | `false` | When `true`, all drag and resize operations on the calendar grid are disabled. Useful for preventing accidental task movement during panning. Cursor shows `grab` instead of `not-allowed` to allow panning. |
| `highlightExpiredTasks` | `boolean` | `false` | Highlights tasks whose recorded progress is below the elapsed share of their scheduled duration. |
| `expiredHighlightMode` | `'full' \| 'until-today'` | `'full'` | With highlighting enabled, `until-today` uses `--gantt-expired-color` from the end of recorded progress to the Today line, or to the end of a past task. Future time keeps the task's own fill. |
| `collapsedParentIds` | `Set<string>` | `undefined` | Set of parent task IDs that are collapsed (children hidden). Pass `undefined` for uncontrolled mode (internal state). |
| `onToggleCollapse` | `(parentId: string) => void` | `undefined` | Called when user clicks collapse/expand button on a parent task. Receives the `parentId` of the parent being toggled. Required for controlled mode when providing `collapsedParentIds`. |
| `enableAddTask` | `boolean` | `false` | When `true`, shows the "+ Добавить задачу" button at the bottom of the task list for adding new tasks. |
| `addTaskLabel` | `string` | `'Добавить работу'` | Text of the add task button at the bottom of the task list. The "+ " prefix is added automatically. Pass an empty string to show only the "+" sign. |
| `taskFilter` | `TaskPredicate` | `undefined` | Predicate function to filter tasks. Receives a `Task | undefined`, returns `true` to show the task, `false` to hide it. **Import:** `import { type TaskPredicate } from 'gantt-lib'`. See Section 7.3 for usage and ready-made filters. |
| `highlightedTaskIds` | `Set<string>` | `undefined` | Task IDs to highlight in the task list. Useful for external search results or navigation state without hiding other rows. Used with `filterMode='highlight'`. |
| `enableTaskMultiSelect` | `boolean` | `false` | When `true`, adds a leading TaskList checkbox column for multi-selecting rows. The header checkbox toggles all currently visible task rows. |
| `selectedTaskIds` | `Set<string>` | `undefined` | Controlled selected task IDs for `enableTaskMultiSelect`. If omitted, the task list keeps its own internal selection state. |
| `onSelectedTaskIdsChange` | `(taskIds: Set<string>) => void` | `undefined` | Called when a row checkbox or the header checkbox changes the selected task IDs. Receives a new `Set`. |
| `filterMode` | `'highlight' \| 'hide'` | `'highlight'` | Filter display mode. `'highlight'` shows yellow highlight on matching tasks (default). `'hide'` hides non-matching tasks from view. Use with `filteredTaskIds` and `isFilterActive`. |
| `filteredTaskIds` | `Set<string>` | `undefined` | Task IDs that match the filter. In `'hide'` mode with `isFilterActive={true}`, only these tasks are visible. In `'highlight'` mode, these tasks are highlighted with yellow background. |
| `isFilterActive` | `boolean` | `false` | Whether filter is currently active. Needed to distinguish "no filter" from "filter with no matches". When `true` and `filterMode='hide'`, non-matching tasks are hidden. |
| `customDays` | `CustomDayConfig[]` | `undefined` | Array of custom day configurations with explicit types. Each entry: `{ date: Date, type: 'weekend' | 'workday' }`. **IMPORTANT:** Use UTC dates: `{ date: new Date(Date.UTC(2026, 2, 8)), type: 'weekend' }` for March 8, 2026. See Section 7.2 for details. |
| `isWeekend` | `(date: Date) => boolean` | `undefined` | Optional base weekend predicate for flexible logic (e.g., Sunday-only weekends, 4-day work week). **Checked BEFORE customDays overrides** — use for base patterns, then override specific dates with `customDays`. Receives a UTC `Date` object, return `true` for weekends, `false` for workdays. |
| `businessDays` | `boolean` | `true` | Когда `true` (default), длительность задачи (duration) считается в рабочих днях, исключая выходные. Когда `false`, длительность считается в календарных днях. Влияет на расчёт зависимостей, перетаскивание задач и отображение длительности. См. раздел 7.5. |
| `additionalColumns` | `TaskListColumn<TTask>[]` | `undefined` | Additional TaskList columns resolved together with the built-in columns. Use `renderCell` / `renderEditor` and place them with `before` / `after`. See [TaskList Columns](./13-tasklist-columns.md). |
| `hiddenTaskListColumns` | `readonly TaskListColumnId[]` | `undefined` | Controls which built-in and custom TaskList columns are hidden. |
| `onHiddenTaskListColumnsChange` | `(columnIds: TaskListColumnId[]) => void` | `undefined` | Receives the next hidden IDs from the column visibility menu. Enables the menu when visibility is controlled. |
| `taskListColumnWidths` | `TaskListColumnWidthMap` | `undefined` | Initial or controlled width overrides for built-in and custom TaskList columns, keyed by column id. Example: `{ name: 280, assignee: 180 }`. |
| `onTaskListColumnWidthsChange` | `(widths: TaskListColumnWidthMap) => void` | `undefined` | Called when the user drags a TaskList header resize handle. Use with `taskListColumnWidths` to persist widths outside the component. |
| `taskListMenuCommands` | `TaskListMenuCommand<TTask>[]` | `undefined` | Commands shared by the right-click and three-dots row menu. Each command receives the current row in `onSelect(row)` and accepts an icon, optional divider, and row scope. |
| `hideTaskListRowActions` | `boolean` | `false` | Hides row-level TaskList actions such as insert/delete/hierarchy buttons. Useful in spreadsheet-like or read-only table presentations. |
| `fillParentRowsInTaskList` | `boolean \| ((task: TTask) => boolean)` | `plan-fact: true`, otherwise `false` | Controls parent-row background fill in the left `TaskList`. Pass `true` to fill every parent row, `false` to disable it, or a predicate to fill only selected parent rows such as top-level sections. The predicate is ignored for non-parent rows. |
| `getTaskListNamePrefixIcon` | `(task: TTask) => React.ReactNode` | `undefined` | Returns an optional icon rendered before the task name in the left `TaskList` row. The callback is evaluated per row, so you can target only root tasks, only milestones, only parents, or any custom condition. Return `undefined` / `null` to render no icon for that row. |
| `rowContentLines` | `number` | `1` | Declares how many text lines each row should comfortably fit in table-like layouts. The effective row height is auto-expanded to at least `10 + rowContentLines * 18` pixels, keeping the left `TaskList` and the right chart/matrix row heights synchronized. |

### Schedule intent persistence

Use `onScheduleIntent` when the host persists scheduling through domain commands.
The callback identifies the task the user edited; `changedTasks` and cascade
results remain preview/result data and must not be used to infer a second intent.

```tsx
import { GanttChart, type GanttScheduleIntent } from 'gantt-lib';

const handleIntent = (intent: GanttScheduleIntent) => {
  // Map to the existing move_task, resize_task, or change_duration command.
  persistScheduleCommand(intent);
};

<GanttChart
  tasks={tasks}
  onScheduleIntent={handleIntent}
  onTasksChange={handleLegacyTaskChange}
/>
```

The mapping is:

- whole-task move → `move_task`;
- leaf edge resize → `resize_task`;
- leaf duration edit → `change_duration`;
- parent move → `move_task`;
- parent edge or duration resize → `change_duration`.

For a duration change, `anchor: 'start'` fixes the start boundary and
`anchor: 'end'` fixes the end boundary. Consumers without `onScheduleIntent`
keep the legacy `onTasksChange` behavior.

### Task name prefix icon

Use `getTaskListNamePrefixIcon` when you need a per-row icon before the task name inside the left `TaskList`.

```tsx
import { GanttChart } from 'gantt-lib';
import { Home, Flag } from 'lucide-react';

<GanttChart
  tasks={tasks}
  showTaskList={true}
  getTaskListNamePrefixIcon={(task) => {
    if (!task.parentId) return <Home className="h-4 w-4" />;
    if (task.type === 'milestone') return <Flag className="h-4 w-4" />;
    return undefined;
  }}
/>;
```

The icon is rendered only in the task-list name cell. It does not change the bar content in the timeline.

### Selective parent-row fill

Use `fillParentRowsInTaskList` with a predicate when only specific parent levels should receive the background fill.

```tsx
<GanttChart
  tasks={tasks}
  showTaskList={true}
  fillParentRowsInTaskList={(task) => !task.parentId}
/>;
```

This example fills only top-level parent rows. Child parent rows stay unfilled.

## Row Activities Props

Props for tasks that carry `activities` (work bars packed into the row's
sub-lanes). See [Task Interface → Row Activities](./02-task-interface.md#row-activities-v01390)
and [Dependencies → Activity Links](./03-dependencies.md#activity-links-v01430).

| Prop | Type | Default | Description |
|---|---|---|---|
| `activityClickToDrag` | `boolean` | `false` | When `true`, clicking a work arms it before dragging; a plain drag then pans the canvas. |
| `activityActivationMode` | `'none' \| 'dim' \| 'highlight'` | `'none'` | Visual of the activated work: `'none'` — plain, `'dim'` — dim other works, `'highlight'` — highlight its chain. |
| `showActivityLinks` | `boolean` | `true` | Draws links between consecutive works of a row. Ignored when `activityDependencies` is provided — the explicit graph replaces implicit links. |
| `activityDependencies` | `readonly TaskActivityDependency[]` | `undefined` | Explicit visual activity graph: `predecessorTaskId`/`predecessorActivityId` → `successorTaskId`/`successorActivityId` plus `type` (FS/SS/FF/SF) and optional `lag`. Activity IDs may repeat across host tasks. Supplying it (including `[]`) replaces implicit consecutive-row links. Purely visual — it does not change scheduling. |
| `activityDependencyHighlight` | `ActivityDependencyHighlight` | `undefined` | Controlled chain selection: `{ activities: { taskId, activityId }[], mode?: 'chain' \| 'chain-incoming' \| 'chain-outgoing' \| 'chain-all' }`. Internal edges only by default; incoming/outgoing modes include edges entering/leaving the chain. `undefined` shows the whole graph. |
| `showActivityLag` | `boolean` | `true` | Labels the lag (`+N`) on work links. |
| `activityTooltip` | `(context: ActivityTooltipContext) => React.ReactNode` | `undefined` | Extra tooltip content for a work. Receives `{ task, activity, startDate, endDate, durationDays, progress? }` on top of the built-in name/dates and `tooltipFields`. |

## Table Matrix Props

For a complete guide with examples, grouped headers, and clickable cells, see [Table Matrix Mode](./16-table-matrix.md).

Use the standard `GanttChart` entry point for table-matrix mode:

```tsx
import {
  GanttChart,
  type TableMatrixCellClickContext,
  type TableMatrixColumn,
  type TableMatrixColumnGroup,
  type Task,
} from 'gantt-lib';

type FinanceTask = Task & {
  plannedByPeriod: Record<string, number>;
};

const matrixColumns: TableMatrixColumn<FinanceTask>[] = [
  {
    id: '2026-04',
    header: 'Апрель',
    width: 'auto',
    minWidth: 104,
    maxWidth: 300,
    renderCell: (task) => task.plannedByPeriod['2026-04'] ?? 0,
  },
];

<GanttChart
  mode="table-matrix"
  tasks={tasks}
  showTaskList={true}
  matrixColumns={matrixColumns}
  onMatrixCellClick={(context) => {
    console.log(context.task.id, context.column.id, context.rowIndex, context.columnIndex);
  }}
/>;
```

| Prop | Type | Default | Description |
|---|---|---|---|
| `mode` | `'table-matrix'` | required | Selects the table-matrix branch. |
| `tasks` | `TTask[]` | required | Source rows. The left `TaskList` and right matrix stay vertically synchronized. |
| `matrixColumns` | `TableMatrixColumn<TTask>[]` | required | Arbitrary right-side columns. Each column defines `id`, `header`, and `renderCell(task)`. `width` can be a fixed pixel number or `'auto'` for shared content-sized column widths. |
| `matrixColumnGroups` | `TableMatrixColumnGroup[]` | `undefined` | Optional grouped header row above `matrixColumns`. Useful for month groups over weekly columns. |
| `onMatrixCellClick` | `(context: TableMatrixCellClickContext<TTask>) => void` | `undefined` | Called when a matrix cell is clicked. Receives the row task, full column config, `rowIndex`, `columnIndex`, and the original mouse event. When omitted, cells remain non-interactive. |
| `rowContentLines` | `number` | `1` | Important for matrix layouts with multi-line cell content. Use `1`, `2`, etc. to keep row height consistent between `TaskList` and matrix cells. |
| `disableTaskDrag` | `boolean` | `false` | Still supported in table-matrix mode. Commonly set to `true` to prevent accidental drag/resize while the user scrolls or works with cell-like UI. |
| `hideTaskListRowActions` | `boolean` | `false` | Frequently used with table-matrix layouts to hide add/delete/hierarchy buttons and make the left side feel more like a spreadsheet row header. |

Matrix cell spacing can be tuned with `--gantt-matrix-cell-horizontal-padding` and `--gantt-matrix-cell-vertical-padding`.

### TableMatrix Types

```ts
interface TableMatrixColumnGroup {
  id: string;
  header: React.ReactNode;
  width?: number;
  className?: string;
}

interface TableMatrixColumn<TTask extends Task = Task> {
  id: string;
  header: React.ReactNode;
  width?: number | 'auto';
  minWidth?: number;
  maxWidth?: number;
  groupId?: string;
  align?: 'left' | 'center' | 'right';
  className?: string;
  headerClassName?: string;
  cellClassName?: string | ((task: TTask) => string | undefined);
  renderCell: (task: TTask) => React.ReactNode;
}

interface TableMatrixCellClickContext<TTask extends Task = Task> {
  task: TTask;
  column: TableMatrixColumn<TTask>;
  rowIndex: number;
  columnIndex: number;
  event: React.MouseEvent<HTMLDivElement>;
}
```

## Resource Planner Props

For a complete guide with examples, state updates, X-only drag, and limitations, see [Resource Planner Mode](./15-resource-planner.md).

Use the default `GanttChart` entry point for resource mode:

```tsx
import { GanttChart, type ResourceTimelineResource } from 'gantt-lib';

const resources: ResourceTimelineResource[] = [
  {
    id: 'team-a',
    name: 'Team A',
    items: [
      {
        id: 'booking-1',
        resourceId: 'team-a',
        title: 'Implementation',
        startDate: '2026-04-01',
        endDate: '2026-04-05',
      },
    ],
  },
];

<GanttChart mode="resource-planner" resources={resources} />;
```

| Prop | Type | Default | Description |
|---|---|---|---|
| `mode` | `'resource-planner'` | required | Selects the resource planner branch. Omit `mode` for the task Gantt chart. |
| `resources` | `ResourceTimelineResource[]` | required | Resource rows and their scheduled items. Resource mode does not require `tasks`. |
| `dayWidth` | `number` | `40` | Width of one day column in pixels. Horizontal drag snaps to this value. |
| `viewMode` | `'day' \| 'week' \| 'month'` | `'day'` | Shared time-scale mode, identical to the main Gantt chart. Header, separators, and visible timeline range follow the same rules as task mode. |
| `rowHeaderWidth` | `number` | `420` | Width of the left resource tasklist. Values below `420` are clamped so the built-in columns remain readable. |
| `laneHeight` | `number` | `40` | Height of one item lane inside each resource row. Overlapping items add lanes. |
| `headerHeight` | `number` | `40` | Height of the time-scale header. |
| `customDays` | `CustomDayConfig[]` | `undefined` | Custom workday/weekend overrides, shared with task mode. |
| `isWeekend` | `(date: Date) => boolean` | `undefined` | Optional base weekend predicate, shared with task mode. |
| `businessDays` | `boolean` | `true` | When true, resource item drag snaps to working days and preserves working-day duration. |
| `resourceGrouping` | `false \| 'type'` | `false` | When set to `'type'`, groups resources by resource type and renders group divider rows in the tasklist and timeline grid. |
| `readonly` | `boolean` | `false` | Prevents resource item dragging when true. |
| `disableResourceReassignment` | `boolean` | `false` | Locks resource item drag to the X axis. Dates can change, but `toResourceId` stays equal to `fromResourceId`. |
| `renderItem` | `(item) => ReactNode` | `undefined` | Custom inner content for a resource item bar. Geometry remains controlled by the renderer. |
| `getItemClassName` | `(item) => string \| undefined` | `undefined` | Adds a custom class to a resource item bar. |
| `onResourceItemClick` | `(item) => void` | `undefined` | Fires when a resource item bar is activated by mouse or keyboard. |
| `onResourceItemMenuClick` | `(item) => void` | `undefined` | Adds a hover/focus three-dots button to each resource item bar and fires when it is clicked. Use this to open an external drawer or menu. |
| `activeResourceItemId` | `string \| null` | `undefined` | Applies the active resource item shadow state to the matching item. Intended for keeping the bar visually active while an external drawer/menu is open. |
| `onResourceItemMove` | `(move: ResourceTimelineMove) => void` | `undefined` | Fires on mouseup after a valid move or resize. Includes `startDate`, `endDate`, optional `taskId`, and `changeType: 'move' \| 'resize-start' \| 'resize-end'`. |
| `onResourceChange` | `(resource: ResourceTimelineResource) => void` | `undefined` | Enables inline editing for resource type and availability. Receives the full updated resource row; merge it into your `resources` state. |
| `onAddResource` | `(resource: ResourceTimelineResource) => void` | `undefined` | Shows the "+ Добавить ресурс" row and fires when the user confirms a new resource name. The created resource has an auto-generated `id`, the entered `name`, default `type: 'Другое'`, default `scope: 'Project'`, and empty `items`. |
| `enableAddResource` | `boolean` | `true` | When `true` and `onAddResource` is provided, shows the add-resource row. |
| `resourceMenuCommands` | `ResourceTimelineResourceMenuCommand[]` | `undefined` | Adds a hover/focus three-dots menu to each resource row. Commands receive the resource in `onSelect(resource)` and support `icon`, `isVisible`, `isDisabled`, `danger`, and `closeOnSelect`. |

Resource mode intentionally does not render dependency lines, task list editing, hierarchy/cascade scheduling, or task reorder behavior.

**Important — calendar range:** The visible date range is calculated automatically from the earliest `startDate` to the latest `endDate` across all tasks. The chart always shows complete calendar months. For example, if tasks span March 25 to May 5, the chart renders March 1 through May 31. There is no `month` prop.

**Milestone note:** If a task uses `type: 'milestone'`, the chart renders it as a single-date diamond (14px) and TaskList editing keeps `startDate` and `endDate` synchronized. Milestone drag is move-only (resize disabled). Dependency lines attach to diamond edges. With `enableAutoSchedule`, milestone predecessors with `lag: 0` schedule successors on the same day. Duration column shows `0`; editing duration to `>0` converts milestone to task and vice versa. See [Task Interface — Milestones](./02-task-interface.md#milestones-v0700).

## TaskList Menu Commands

Use `taskListMenuCommands` to configure the TaskList row menu. Right-click the row or use its three-dots button to open the same menu.

Use `renderTaskListActions(context)` to supply row controls and `renderTaskListMenu(context, commands)` to compose or replace menu contents. Both receive `TaskListActionContext<TTask>`: the current task, hierarchy flags, `closeMenu`, and supported `insertAfter`, `promote`, `demote`, `duplicate`, `delete`, `ungroup` operations. Unsupported operations are undefined. Return null to omit a surface per row; `hideTaskListRowActions` suppresses both surfaces. See the package README for a migration example.

```typescript
type TaskListMenuCommand<TTask extends Task = Task> = {
  id: string;
  label: string;
  icon?: React.ReactNode;
  onSelect: (row: TTask) => void;
  isVisible?: (row: TTask) => boolean;
  isDisabled?: (row: TTask) => boolean;
  scope?: 'all' | 'group' | 'linear' | 'milestone';
  divider?: 'top' | 'bottom';
  danger?: boolean;
  closeOnSelect?: boolean;
};
```

- `scope` is optional. Omit it to show the command for all rows.
- `scope: 'group'` shows the command only for parent/group rows.
- `scope: 'linear'` shows the command only for regular non-parent, non-milestone rows.
- `scope: 'milestone'` shows the command only for tasks with `type: 'milestone'`.
- `divider: 'top'` renders a separator line before the command.
- `divider: 'bottom'` renders a separator line after the command.
- `isVisible` and `isDisabled` run per row and can be combined with `scope`.

Example:

```tsx
<GanttChart
  tasks={tasks}
  showTaskList={true}
  taskListMenuCommands={[
    {
      id: 'expand-with-ai',
      label: 'Expand with AI',
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z" />
        </svg>
      ),
      scope: 'group',
      onSelect: (row) => openPromptModal(row),
    },
    {
      id: 'rename-milestone',
      label: 'Rename milestone',
      divider: 'top',
      scope: 'milestone',
      onSelect: (row) => openRenameDialog(row),
    },
  ]}
/>
```

## TaskList Columns

Use `additionalColumns` when you need custom fields in the task list.

- Import `TaskListColumn` from the package root: `import { type TaskListColumn } from 'gantt-lib'`.
- The canonical editor property is `renderEditor`.
- The old `editor` property is not supported anymore.
- `width` should be a number in pixels.
- Columns are resolved in one pipeline with built-in columns and may be positioned with `before` / `after`.

See the full guide in [TaskList Columns](./13-tasklist-columns.md).

---

## View Modes — Implementation Guide

The Gantt chart supports three time-scale view modes via the `viewMode` prop:

| Mode | Column Width | Header Row 1 | Header Row 2 | Use Case |
|------|--------------|--------------|--------------|----------|
| `day` | 1 day (default 40px) | Month names | Day numbers | Detailed daily planning |
| `week` | 7 days | Month names (spanning weeks) | Week start dates | Weekly sprint planning |
| `month` | 1 calendar month | Year names | Month names | High-level roadmap view |

**Architecture Overview:**

View modes are implemented across three components with a shared date array (`days`) generated by `getMultiMonthDays()`:

1. **TimeScaleHeader** — renders the two-row header
2. **GridBackground** — renders vertical grid lines
3. **TaskRow** — positions task bars and renders dependencies

**Adding a New View Mode:**

To add a new view mode (e.g., `'quarter'`, `'year'`), follow these steps:

**Step 1: Update type definitions**

```typescript
// src/types.ts
export type ViewMode = 'day' | 'week' | 'month' | 'quarter'; // Add your mode

// src/components/TimeScaleHeader/TimeScaleHeader.tsx
export interface TimeScaleHeaderProps {
  viewMode?: ViewMode; // Use the shared type
}
```

**Step 2: Add date utility functions**

Create block/span calculation functions in `src/utils/dateUtils.ts`:

```typescript
// Example: Quarter mode
export interface QuarterBlock {
  year: number;
  quarter: number; // 1-4
  startMonth: number; // 0-11
  months: number[]; // Month indices in this quarter
}

export const getQuarterBlocks = (days: Date[]): QuarterBlock[] => {
  const quarters = new Map<string, QuarterBlock>();

  days.forEach(day => {
    const year = day.getFullYear();
    const month = day.getMonth();
    const quarter = Math.floor(month / 3) + 1;
    const key = `${year}-Q${quarter}`;

    if (!quarters.has(key)) {
      quarters.set(key, {
        year,
        quarter,
        startMonth: (quarter - 1) * 3,
        months: []
      });
    }

    const block = quarters.get(key)!;
    if (!block.months.includes(month)) {
      block.months.push(month);
    }
  });

  return Array.from(quarters.values());
};

export const getQuarterSpans = (days: Date[]): Span[] => {
  // Group quarters by year for row 1 header
  // Return: [{ start, end, label: '2025' }, ...]
};
```

**Step 3: Update TimeScaleHeader component**

```typescript
// src/components/TimeScaleHeader/TimeScaleHeader.tsx
const TimeScaleHeader: React.FC<TimeScaleHeaderProps> = ({
  days,
  dayWidth,
  headerHeight,
  viewMode = 'day',
}) => {
  // Add your mode calculation
  const quarterBlocks = useMemo(
    () => (viewMode === 'quarter' ? getQuarterBlocks(days) : []),
    [days, viewMode]
  );

  // Calculate column widths for grid template
  const quarterColumnWidths = useMemo(
    () => quarterBlocks.map(b => b.months.length * 30 * dayWidth), // ~30 days/month
    [quarterBlocks, dayWidth]
  );

  // In JSX: render your mode-specific header
  return (
    <div className="gantt-tsh-header">
      {/* Row 1: Years */}
      {/* Row 2: Quarters */}
    </div>
  );
};
```

**Step 4: Update GridBackground component**

```typescript
// src/components/GridBackground/GridBackground.tsx
// Add similar logic to render vertical lines at your mode's boundaries
```

**Step 5: Update TaskRow component**

```typescript
// src/components/TaskRow/TaskRow.tsx
// Adjust task bar width calculation based on viewMode
// For quarter mode: bar width = (days in quarter) * dayWidth
```

**Step 6: Add CSS styling (if needed)**

```css
/* src/components/TimeScaleHeader/TimeScaleHeader.css */
.gantt-tsh-quarter-block {
  /* Custom styles for quarter columns */
}
```

**Key Implementation Notes:**

1. **Date Array**: All modes use the same `days` array from `getMultiMonthDays()` — each element is one calendar day. Your mode groups these days into larger blocks.

2. **Grid Template**: Use CSS Grid with variable column widths:
   ```css
   grid-template-columns: 120px 90px 60px 91px ...;
   ```

3. **dayWidth Interpretation**:
   - `day` mode: each column = `dayWidth` pixels
   - `week` mode: each column = `7 * dayWidth` pixels (approximately)
   - `month` mode: each column = `(days in month) * dayWidth` pixels
   - Your mode: define your own calculation

4. **Span Calculation**: Row 1 spans over row 2 columns. Use the `*Blocks` functions for row 2, then group them for row 1.

**Example: Adding Month Mode (Reference Implementation)**

The month view mode was added following this pattern:

1. `getMonthBlocks()` — returns one block per calendar month
2. `getYearSpans()` — groups month blocks by year
3. TimeScaleHeader renders year names (row 1) spanning month columns (row 2)
4. GridBackground renders year boundary lines (thick) and month separators
5. TaskRow adjusts bar width to cover full month width

**Related Files:**
- `src/utils/dateUtils.ts` — Date calculation utilities
- `src/components/TimeScaleHeader/TimeScaleHeader.tsx` — Header rendering
- `src/components/GridBackground/GridBackground.tsx` — Grid lines
- `src/components/TaskRow/TaskRow.tsx` — Task bar positioning
- `src/components/GanttChart/GanttChart.tsx` — View mode prop propagation

---

[← Back to API Reference](./INDEX.md)
