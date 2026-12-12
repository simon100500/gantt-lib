'use client';
// START_MODULE_CONTRACT
// PURPOSE: Render shared chart modes and native scheduling interactions.
// SCOPE: Fixed-aware task hierarchy/date normalization, chart-wide cached color contrast resolution, consumer date actions and manual display progress for projected parent rows.
// INPUTS: Chart props and task progressAggregation policies.
// OUTPUTS: Parent dates and fixed boundaries remain consistent; manual percentages survive presentation grouping.
// INPUTS: Optional consumer action/menu renderers and task callbacks.
// OUTPUTS: Capability-checked row operations, fixed-date field edits and optional direct grid batches delivered to their host callbacks.
// GRID_FEEDBACK: Grid edit failures remain visible until dismissed or replaced by another attempt.
// GRID_DURATION: A duration-column batch carries its semantic resize intent separately from the draft boundaries.
// GRID_ROW_ACTIONS: Forward selected-cell paste requests and share keyboard branch moves with task-list menu commands.
// GRID_ROW_DELETE: Send a selected range's unlocked task IDs to the host in one deletion callback.
// OVERDUE: The optional until-today style clips overdue fills at the chart's current-day coordinate.
// PLANNING_RANGE: Choosing a date for an open task with a duration completes its range using the project calendar.
// INSERTION: Both panes derive row positions from the actual task list. Adding a task emits an empty row before its name cell is edited.
// END_MODULE_CONTRACT

import { BarContrastContext, useBarContrast } from './useBarContrast';
import React, { useMemo, useCallback, useId, useRef, useState, useEffect, useImperativeHandle, forwardRef } from 'react';
import { getDateRangeDays, getMultiMonthDays, createCustomDayPredicate, getTodayLocalUtcDate, parseUTCDate, type CustomDayConfig, type CustomDayPredicateConfig } from '../../utils/dateUtils';
import { calculateGridWidth, calculateTaskBar } from '../../utils/geometry';
import { activityLanesExtraHeight, computeActivityLanes } from '../../utils/activities';
import {
  validateDependencies,
  cascadeByLinks,
  universalCascade,
  computeParentDates,
  computeParentProgress,
  cascadeTaskProgress,
  getChildren,
  removeDependenciesBetweenTasks,
  isTaskParent,
  areTasksHierarchicallyRelated,
  snapTaskToDependency,
  clampTaskRangeForIncomingFS,
  buildTaskRangeFromStart,
  buildTaskRangeFromEnd,
  resizeTaskWithCascade,
  parseDateOnly,
  getTaskDuration,
  computeCriticalPath,
  extendCriticalIdsToParents,
  scaleTaskSubtreeDuration,
  getBusinessDayOffset,
  DAY_MS,
} from '../../core/scheduling';
import type { ScaleTaskSubtreeResult } from '../../core/scheduling';
import { UnscheduledTaskDates } from './UnscheduledTaskDates';
import { PartialTaskBar } from './PartialTaskBar';
import { normalizeHierarchyTasks, compactGroupBoundaryClasses } from '../../utils/hierarchyOrder';
import type {
  ResourceTableColumnWidthMap,
  ResourcePlannerChartProps,
  ResourceTimelineItem,
  ResourceTimelineMove,
  ResourceTimelineResource,
  ResourceTimelineResourceMenuCommand,
  TimelineMarker,
  TaskDateChangeMode,
  GanttScheduleIntent,
  GanttDateRange,
  ValidationResult,
  ActivityTooltipContext,
  TaskActivityDependency,
  ActivityDependencyHighlight,
} from '../../types';
import { TaskPredicate } from '../../filters';
import type { TaskListColumn, TaskListColumnId, TaskListColumnWidthMap } from '../TaskList/columns/types';
import type { SimpleGridPasteRequest } from '../SimpleGridVendor/types';
import TimeScaleHeader from '../TimeScaleHeader';
import TaskRow from '../TaskRow';
import TodayIndicator from '../TodayIndicator';
import TimelineMarkers from '../TimelineMarkers';
import GridBackground from '../GridBackground';
import DragGuideLines from '../DragGuideLines/DragGuideLines';
import { DependencyLines } from '../DependencyLines';
import { ActivityDependencyLines } from '../DependencyLines/ActivityDependencyLines';
import { DependencyCreationOverlay, type DependencyCreationDrag } from '../DependencyCreationOverlay';
import { SimpleGridTaskList } from '../TaskList/SimpleGridTaskList';
import { GenerationSkeletonRows } from '../GenerationSkeleton';
import { ResourceTimelineChart } from '../ResourceTimelineChart';
import { TableMatrix, type TableMatrixCellClickContext, type TableMatrixColumn, type TableMatrixColumnGroup, type TableMatrixDateOverlay } from '../TableMatrix';
import { PlanFactMatrix, type PlanFactCellCommitContext } from '../PlanFactMatrix';
import { printGanttChart } from './print';
import { createTaskPreviewPositionStore, createActivityPreviewStore, createActivityBlockStore, createActivityDragOwner, createActivityActivationStore, type TaskPreviewPositionStore, type ActivityPreviewStore, type ActivityBlockStore, type ActivityDragOwner, type ActivityActivationStore } from './previewStore';
import './GanttChart.css';

// START_MODULE_CONTRACT
// SHARED_ACTIVITY_EDGES: Explicit graphs and legacy within-row sequences share DependencyLines; explicit empty graphs never infer adjacency.
// COMPACT_EDGES: Mark first and last compact rows from full visible order before virtual slicing.
// PAN_COST: Row virtualization depends on vertical position/height only, keeping row identity stable during horizontal pan.
// PRESENTATION_INVARIANT: TaskDependency.hidden suppresses arrows/chips/print labels only; the full graph remains the input to scheduling and validation.
// PURPOSE: Render the public Gantt chart API and adapt completed UI scheduling actions to persistence callbacks.
// SCOPE: Render a SimpleGrid task list and plan/fact matrix on the shared Gantt viewport; emit one semantic GanttScheduleIntent; keep materialized cascades as preview/result data; select a deferred cascade preview for large charts; index parent IDs without repeated task scans; reconcile transient drag geometry with controlled task updates; control optional task date/name labels; render explicit host-scoped activity edges and chain/incoming/outgoing selection through native DependencyLines.
// DEPENDS: TaskList, TaskRow/useTaskDrag, core scheduling preview functions.
// INPUTS: GanttChartProps including showChart, showTaskDateLabels, showTaskNames, printDependencyLabels, and an optional exact dateRange.
// OUTPUTS: Interactive task list/chart with configurable external task labels and print-friendly dependency text.
// OUTPUTS: Task-list activation selects the task and scrolls to it only when the chart surface is visible.
// INVARIANT: onScheduleIntent suppresses scheduling persistence through onTasksChange/onCascade.
// INVARIANT: Dependency edits accompanied by date snapping emit their structural change with original dates before the schedule-only intent.
// INVARIANT: Any controlled task schedule replacement, including one outside an active drag, invalidates every transient drag/cascade coordinate before dependency geometry is retained.
// END_MODULE_CONTRACT

const SCROLL_TO_ROW_CONTEXT_ROWS = 2;
const TASK_ROW_OVERSCAN = 8;
const MemoizedTimeScaleHeader = React.memo(TimeScaleHeader);
const EMPTY_CRITICAL_TASK_IDS = new Set<string>();
// Скролл пишется в состояние не по пикселю, а «бакетами»: перерисовка графика
// (и окно рендера) обновляются раз в N px, а не на каждом кадре панорамирования.
// Запас перерисовки строк/колонок перекрывает величину бакета с лихвой.
const SCROLL_TOP_BUCKET_PX = 64;
const HORIZONTAL_WINDOW_BUCKET_PX = 480;
const HORIZONTAL_WINDOW_OVERSCAN_PX = 960;
const PLAN_FACT_COLUMN_OVERSCAN = 24;
const PLAN_FACT_COLUMN_WINDOW_STEP = 14;
const DEFAULT_INITIAL_VIEWPORT_HEIGHT = 768;
const DEFAULT_PLAN_FACT_COLUMN_WINDOW = PLAN_FACT_COLUMN_OVERSCAN + PLAN_FACT_COLUMN_WINDOW_STEP;

function buildControlledScheduleIdentity(tasks: Task[]): string {
  return tasks.map((task, index) => [
    String(index),
    task.id,
    String(task.startDate),
    String(task.endDate),
    task.type ?? '',
    task.parentId ?? '',
    JSON.stringify(task.dependencies ?? []),
  ].join('\u0000')).join('\u0001');
}

function getInitialScrollViewportHeight(containerHeight: number | string | undefined, headerHeight: number) {
  if (containerHeight === undefined) {
    return 0;
  }

  if (typeof containerHeight === 'number') {
    return Math.max(0, containerHeight - headerHeight);
  }

  const dynamicViewportMatch = containerHeight.match(/^([\d.]+)dvh$/);
  if (dynamicViewportMatch) {
    const ratio = Number(dynamicViewportMatch[1]);
    return Number.isFinite(ratio)
      ? Math.max(0, DEFAULT_INITIAL_VIEWPORT_HEIGHT * (ratio / 100) - headerHeight)
      : 0;
  }

  const viewportMatch = containerHeight.match(/^([\d.]+)vh$/);
  if (viewportMatch) {
    const ratio = Number(viewportMatch[1]);
    return Number.isFinite(ratio)
      ? Math.max(0, DEFAULT_INITIAL_VIEWPORT_HEIGHT * (ratio / 100) - headerHeight)
      : 0;
  }

  const pixelMatch = containerHeight.match(/^([\d.]+)px$/);
  if (pixelMatch) {
    const height = Number(pixelMatch[1]);
    return Number.isFinite(height) ? Math.max(0, height - headerHeight) : 0;
  }

  return 0;
}

function waitForNextPaint(win: Window): Promise<void> {
  return new Promise((resolve) => {
    if (typeof win.requestAnimationFrame === 'function') {
      win.requestAnimationFrame(() => {
        win.requestAnimationFrame(() => resolve());
      });
      return;
    }

    win.setTimeout(() => resolve(), 50);
  });
}

function getFullMonthDays(tasks: Array<{ startDate: string | Date; endDate: string | Date }>): Date[] {
  if (!tasks || tasks.length === 0) {
    return getMultiMonthDays(tasks);
  }

  let minDate: Date | null = null;
  let maxDate: Date | null = null;

  for (const task of tasks) {
    const start = parseUTCDate(task.startDate);
    const end = parseUTCDate(task.endDate);

    if (!minDate || start.getTime() < minDate.getTime()) {
      minDate = start;
    }
    if (!maxDate || end.getTime() > maxDate.getTime()) {
      maxDate = end;
    }
  }

  if (!minDate || !maxDate) {
    return getMultiMonthDays(tasks);
  }

  const startOfMonth = new Date(Date.UTC(minDate.getUTCFullYear(), minDate.getUTCMonth(), 1));
  const endOfMonth = new Date(Date.UTC(maxDate.getUTCFullYear(), maxDate.getUTCMonth() + 1, 0));
  const days: Date[] = [];
  const current = new Date(startOfMonth);

  while (current.getTime() <= endOfMonth.getTime()) {
    days.push(new Date(Date.UTC(
      current.getUTCFullYear(),
      current.getUTCMonth(),
      current.getUTCDate()
    )));
    current.setUTCDate(current.getUTCDate() + 1);
  }

  return days;
}

function completePlanningRange(
  task: Task,
  field: 'startDate' | 'endDate',
  businessDays: boolean,
  weekendPredicate: (date: Date) => boolean,
): Task {
  const date = task[field];
  const isStart = field === 'startDate';
  const opposite = isStart ? 'endDate' : 'startDate';
  const duration = task.durationDays;
  if (!date || task[opposite] || duration === undefined || !Number.isSafeInteger(duration) || duration < 0) return task;

  const buildRange = isStart ? buildTaskRangeFromStart : buildTaskRangeFromEnd;
  const { start, end } = buildRange(parseDateOnly(date), Math.max(1, duration), businessDays, weekendPredicate);
  return {
    ...task,
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
    ...(duration === 0 && { type: 'milestone' }),
  };
}

function getPlanFactRangeTasks<TTask extends Task>(tasks: TTask[]): Array<{ startDate: string | Date; endDate: string | Date }> {
  const rangeTasks: Array<{ startDate: string | Date; endDate: string | Date }> = [];

  for (const task of tasks) {
    const start = task.startDate ?? task.endDate;
    const end = task.endDate ?? task.startDate;
    if (start && end) rangeTasks.push({ startDate: start, endDate: end });

    for (const dateKey of Object.keys(task.planByDate ?? {})) {
      rangeTasks.push({ startDate: dateKey, endDate: dateKey });
    }
    for (const dateKey of Object.keys(task.factByDate ?? {})) {
      rangeTasks.push({ startDate: dateKey, endDate: dateKey });
    }
  }

  return rangeTasks;
}

function clampScrollValue(value: number, max: number) {
  return Math.min(max, Math.max(0, value));
}

function arePositionMapsEqual(
  left: Map<string, { left: number; width: number }>,
  right: Map<string, { left: number; width: number }>
): boolean {
  if (left.size !== right.size) return false;

  for (const [taskId, leftPosition] of left) {
    const rightPosition = right.get(taskId);
    if (!rightPosition) return false;
    if (leftPosition.left !== rightPosition.left || leftPosition.width !== rightPosition.width) {
      return false;
    }
  }

  return true;
}

function arePreviewTaskMapsEqual(left: Map<string, Task>, right: Map<string, Task>): boolean {
  if (left.size !== right.size) return false;

  for (const [taskId, leftTask] of left) {
    const rightTask = right.get(taskId);
    if (!rightTask) return false;
    if (leftTask.startDate !== rightTask.startDate || leftTask.endDate !== rightTask.endDate) {
      return false;
    }

    const leftDependencies = leftTask.dependencies ?? [];
    const rightDependencies = rightTask.dependencies ?? [];
    if (leftDependencies.length !== rightDependencies.length) {
      return false;
    }

    for (let index = 0; index < leftDependencies.length; index += 1) {
      const leftDependency = leftDependencies[index];
      const rightDependency = rightDependencies[index];
      if (
        leftDependency.taskId !== rightDependency.taskId ||
        leftDependency.type !== rightDependency.type ||
        leftDependency.lag !== rightDependency.lag
      ) {
        return false;
      }
    }
  }

  return true;
}

export type {
  GanttChartMode,
  GanttScheduleIntent,
  ResourcePlannerChartProps,
  ResourceTableColumnWidthMap,
  ResourceTimelineItem,
  ResourceTimelineMove,
  ResourceTimelineResource,
  ResourceTimelineResourceMenuCommand,
  TimelineMarker,
} from '../../types';
export type {
  PlanFactCellCommitContext,
  PlanFactCellKind,
  PlanFactMatrixProps,
} from '../PlanFactMatrix';

/**
 * Task data structure for Gantt chart
 */
export interface Task {
  /** Unique identifier for the task */
  id: string;
  /** Display name of the task */
  name: string;
  /** Task start date (ISO string or Date object) */
  startDate?: string | Date;
  /** Task end date (ISO string or Date object) */
  endDate?: string | Date;
  /** Estimated duration in project days, used until both dates are set. */
  durationDays?: number;
  /** Optional fixed date-only boundaries; null or absence leaves the boundary automatic. */
  fixedStartDate?: string | null;
  fixedEndDate?: string | null;
  /** Optional baseline start date for planned schedule visualization */
  baselineStartDate?: string | Date;
  /** Optional baseline end date for planned schedule visualization */
  baselineEndDate?: string | Date;
  /** Optional color for task bar visualization */
  color?: string;
  /**
   * Optional task subtype. Milestones are single-date tasks and default to
   * regular 'task' behavior when omitted.
   */
  type?: 'task' | 'milestone';
  /** Optional parent task ID for hierarchy relationship */
  parentId?: string;
  /** Render this parent as a compact accordion bar. Its children remain ordinary tasks. */
  composite?: boolean;
  /**
   * Optional progress value from 0-100
   * - Decimal values are allowed and rounded to nearest integer for display
   * - Values are clamped to 0-100 range
   * - Undefined or 0 means no progress is displayed
   * - Progress is visual-only, no user interaction
   */
  progress?: number;
  /** Preserve supplied parent readiness under display grouping; dates still roll up from children. */
  progressAggregation?: 'manual' | 'duration-weighted';
  /**
   * Optional flag indicating if task is accepted
   * - Only meaningful when progress is 100%
   * - Affects the color of the progress bar (green for accepted, yellow for completed)
   */
  accepted?: boolean;
  /**
   * Optional array of task dependencies
   * - Each dependency references a predecessor task by ID
   * - Supports 4 link types: FS (finish-to-start), SS (start-to-start), FF (finish-to-finish), SF (start-to-finish)
   * - Lag is required (positive = delay, negative = overlap)
   */
  dependencies?: TaskDependency[];
  /**
   * Optional flag to prevent drag and resize interactions.
   * When true, the task bar cannot be moved or resized.
   * Independent of accepted/progress — consumer controls both separately.
   */
  locked?: boolean;
  /** Optional planned quantities keyed by ISO date (YYYY-MM-DD), used by plan-fact mode. */
  planByDate?: Record<string, number>;
  /** Optional actual quantities keyed by ISO date (YYYY-MM-DD), used by plan-fact mode. */
  factByDate?: Record<string, number>;
  /**
   * Optional horizontal divider line for visual grouping.
   * - 'top' renders a bold line above the task row
   * - 'bottom' renders a bold line below the task row
   * The line spans the full grid width.
   */
  divider?: 'top' | 'bottom';
  /** Whether task dates match the linked work template (visual indicator only) */
  synced?: boolean;
  /**
   * Optional list of works rendered as bars packed into sub-lanes of this row
   * (e.g. finishing works on one floor). Replaces the main bar for the row and
   * grows the row height to fit concurrent activities. Works in gantt mode only.
   */
  activities?: TaskActivity[];
  /**
   * ОН-конвейер (finish-to-start chain) for row activities. Inside the row every
   * work follows the previous one; identical works of consecutive chained rows
   * (floors) are linked too. `true` — жёсткий конвейер: перетаскивание сдвигает
   * всю цепочку ниже на ту же дельту. `'push'` — режим «выталкивания» (ASAP):
   * промежутки заполняются при движении вверх по потоку, вниз последователь
   * сдвигается только после коллизии; лаг работы держит зазор постоянным.
   */
  activityChain?: boolean | 'push';
}

/**
 * A single work bar rendered inside a multi-activity task row.
 * Activities are visual bars packed into sub-lanes of one row — no hierarchy,
 * no dependencies; each may carry its own visual progress (0–100).
 */
export interface TaskActivityTooltipField {
  /** Field caption, e.g. "Подрядчик" */
  label: string;
  /** Field value — any renderable content (string, badge, icon, JSX) */
  value: React.ReactNode;
}

export interface TaskActivity {
  /** Visual branch identity: keep compatible activities together across gaps; never changes dates. */
  laneGroup?: string;
  /** Unique identifier within the host task */
  id: string;
  /** Display name rendered inside the activity bar */
  name: string;
  /** Activity start date (ISO string or Date object) */
  startDate: string | Date;
  /** Activity end date (ISO string or Date object) */
  endDate: string | Date;
  /** Optional color; falls back to the default task bar color */
  color?: string;
  /**
   * Обязательный зазор в днях между концом предыдущей работы цепочки и началом
   * этой (например технологическая выдержка). Задан — зазор постоянный;
   * не задан — последователь подтягивается вплотную («как можно раньше»),
   * а зазор тянется, пока его держит другая связь.
   */
  lag?: number;
  /** Extra fields rendered in the hover tooltip under name/dates (e.g. contractor). */
  tooltipFields?: TaskActivityTooltipField[];
  /**
   * Прогресс работы 0–100: полоса заполняется слева, в подсказке появляется
   * строка «Готовность». Только визуал, как у Task.progress.
   */
  progress?: number;
}

/**
 * Task dependency definition
 */
export interface TaskDependency {
  /** Presentation only: hide arrows and predecessor labels, retaining constraints and cascades. */
  hidden?: boolean;
  /** ID of the predecessor task */
  taskId: string;
  /** Link type: FS, SS, FF, or SF */
  type: 'FS' | 'SS' | 'FF' | 'SF';
  /** Lag in days */
  lag: number;
}

/** Capability-checked operations for a consumer-owned task action surface. */
export interface TaskListActionContext<TTask extends Task = Task> {
  task: TTask;
  isParent: boolean;
  canPromote: boolean;
  canDemote: boolean;
  insertAfter?: () => void;
  moveUp?: () => void;
  moveDown?: () => void;
  promote?: () => void;
  demote?: () => void;
  canDemoteToPreviousSibling?: boolean;
  duplicate?: () => void;
  delete?: () => void;
  ungroup?: () => void;
  closeMenu: () => void;
}

export interface TaskListMenuCommand<TTask extends Task = Task> {
  /** Stable command id for React keys and consumer bookkeeping */
  id: string;
  /** Visible label in the row menu */
  label: string;
  /** Optional icon rendered before the label */
  icon?: React.ReactNode;
  /** Command handler receives the current task row */
  onSelect: (row: TTask) => void;
  /** Optional per-row visibility predicate */
  isVisible?: (row: TTask) => boolean;
  /** Optional per-row disabled predicate */
  isDisabled?: (row: TTask) => boolean;
  /** Scope of the command in the hierarchy: all rows, parent/group rows, regular linear rows, or milestones */
  scope?: 'all' | 'group' | 'linear' | 'milestone';
  /** Optional visual divider before or after the command */
  divider?: 'top' | 'bottom';
  /** Marks the command with danger styling */
  danger?: boolean;
  /** Close the menu after click (default: true) */
  closeOnSelect?: boolean;
}

interface TaskChartSharedProps<TTask extends Task = Task> {
  /** Array of tasks to display */
  tasks: TTask[];
  /** Height of each task row in pixels (default: 40) */
  rowHeight?: number;
  /** Height of the header row in pixels (default: 40) */
  headerHeight?: number;
  /** Container height. Can be pixels (600), string ("90vh", "100%", "500px"), or undefined for auto height */
  containerHeight?: number | string;
  /** Callback when tasks are modified. Receives ONLY the changed tasks as full objects with all properties. */
  onTasksChange?: (tasks: TTask[]) => void;
  /** Semantic scheduling operation completed by the user. */
  onScheduleIntent?: (intent: GanttScheduleIntent) => void;
  /** Persist a grid batch atomically. Rows contain direct edits before scheduling and progress cascades. The host owns undo and redo. */
  onTaskListBatchEdit?: (edits: ReadonlyArray<{
    previous: TTask;
    task: TTask;
    durationIntent?: Extract<GanttScheduleIntent, { type: 'change_duration' }>;
  }>) => void | Promise<void>;
  /** Handle a paste at one selected task-list cell before native range editing. Return false for the native paste. */
  onTaskListPaste?: (request: SimpleGridPasteRequest<TTask>) => boolean;
  /** Optional callback for dependency validation results */
  onValidateDependencies?: (result: ValidationResult) => void;
  /** Enable automatic shifting of dependent tasks when predecessor moves (default: false) */
  enableAutoSchedule?: boolean;
  /** Disable dependency constraint checking during drag (default: false) */
  disableConstraints?: boolean;
  /** Called when a cascade drag completes; receives all shifted tasks (including dragged task) in hard mode */
  onCascade?: (tasks: TTask[]) => void;
  /** Show task list overlay on the left side of the chart (default: false) */
  showTaskList?: boolean;
  /** Width of the task list overlay in pixels (default: 300) */
  taskListWidth?: number;
  /** Disable task name editing in the task list (default: false) */
  disableTaskNameEditing?: boolean;
  /** Disable dependency editing in the task list (default: false) */
  disableDependencyEditing?: boolean;
  /** Highlight expired/overdue tasks with red background (default: false) */
  highlightExpiredTasks?: boolean;
  /** Show the whole overdue work bar or only its unfinished elapsed portion (default: 'full'). */
  expiredHighlightMode?: 'full' | 'until-today';
  /** Show baseline lines below task bars when baseline dates are present (default: false) */
  showBaseline?: boolean;
  /** Create a task-list row immediately. The name is initially empty and edits use onTasksChange. */
  onAdd?: (task: TTask) => void;
  /** Callback when a task is deleted via the task list */
  onDelete?: (taskId: string) => void;
  /** Handle Shift+Delete as one operation. Receives the selected task IDs; the host handles hierarchy and persistence. */
  onDeleteTasks?: (taskIds: readonly string[]) => void;
  /** Insert a blank task-list row after the given task and its subtree, at the same hierarchy level. */
  /** Insert a sibling. A handler may return or resolve false to reject queued insertions after it. */
  onInsertAfter?: (taskId: string, newTask: TTask) => void;
  /** Callback when tasks are reordered via drag in the task list */
  onReorder?: (tasks: TTask[], movedTaskId?: string, inferredParentId?: string) => void;
  /** Disable row reorder and drag handle inside the task list (default: false) */
  disableTaskListReorder?: boolean;
  /** Callback when a task is promoted (parentId removed). If not provided, default internal logic is used. */
  onPromoteTask?: (taskId: string) => void;
  /** Callback when a task is demoted (parentId set). If not provided, default internal logic is used. */
  onDemoteTask?: (taskId: string, newParentId: string) => void;
  /** Callback when a parent task is ungrouped while direct children move one level up and the parent remains. */
  onUngroupTask?: (taskId: string) => void;
  /** Enable add task button at bottom of task list (default: true) */
  enableAddTask?: boolean;
  /** Label text for the add task button (default: 'Добавить работу') */
  addTaskLabel?: string;
  /** Optional duration estimate for newly created tasks, in the active day mode. */
  defaultTaskDurationDays?: number;
  /** View mode: 'day' renders one column per day, 'week' renders one column per 7 days, 'month' renders one column per month (default: 'day') */
  viewMode?: 'day' | 'week' | 'month';
  /** Explicit inclusive visible date range. When set, no automatic month padding is added. */
  dateRange?: GanttDateRange;
  /** Custom day configurations with explicit type (weekend or workday) */
  customDays?: CustomDayConfig[];
  /** Optional base weekend predicate (checked before customDays overrides) */
  isWeekend?: (date: Date) => boolean;
  /** Считать duration в рабочих днях, исключая выходные (default: true) */
  businessDays?: boolean;
  /**
   * Optional predicate to mark tasks in the current view.
   * Matching tasks stay visible and are highlighted in the chart and task list.
   * Dependencies are still computed on ALL tasks (normalizedTasks).
   */
  taskFilter?: TaskPredicate;
  /** Filter mode: 'highlight' shows all tasks with yellow highlight on matches, 'hide' hides non-matching tasks (default: 'highlight') */
  filterMode?: 'highlight' | 'hide';
  /** Set of collapsed parent task IDs for controlled mode */
  collapsedParentIds?: Set<string>;
  /** Callback when collapse/expand button is clicked (controlled mode) */
  onToggleCollapse?: (parentId: string) => void;
  /** Task IDs to highlight in the task list (for search results) */
  highlightedTaskIds?: Set<string>;
  /** Fill parent rows with background in the task list. Accepts a boolean for all parent rows or a predicate for selective fill. Defaults to enabled in plan-fact mode only. */
  fillParentRowsInTaskList?: boolean | ((task: TTask) => boolean);
  /** Enable a leading checkbox column for multi-selecting task rows (default: false) */
  enableTaskMultiSelect?: boolean;
  /** Controlled selected task IDs for multi-select mode */
  selectedTaskIds?: Set<string>;
  /** Callback when multi-selected task IDs change */
  onSelectedTaskIdsChange?: (taskIds: Set<string>) => void;
  /** Disable task drag and resize on the calendar grid (default: false) */
  disableTaskDrag?: boolean;
  /** Show calendar chart area (default: true) */
  showChart?: boolean;
  /** Display-only placeholder rows appended below the currently available task rows. */
  skeletonRowCount?: number;
  /** Shift skeleton chart bars by this many days relative to today (negative values start earlier). */
  skeletonStartOffsetDays?: number;
  /** Add a stable per-row backward jitter to skeleton chart bars, in days. */
  skeletonStartJitterDays?: number;
  /** Render date ranges to the left of task bars in Gantt mode (default: true). */
  showTaskDateLabels?: boolean;
  /** Render task names to the right of task bars in Gantt mode (default: true). */
  showTaskNames?: boolean;
  /** Render composite child mini-bars inside the parent bar (default: true). */
  showCompositeSegments?: boolean;
  /** Click a work to arm it before dragging; a plain drag then pans the canvas (default: false). */
  activityClickToDrag?: boolean;
  /** Visual of the activated work: 'none' | 'dim' others | 'highlight' its chain (default: 'none'). */
  activityActivationMode?: 'none' | 'dim' | 'highlight';
  /** Draw links between consecutive works of a row (default: true). */
  showActivityLinks?: boolean;
  /** Explicit visual activity graph. When provided (including []), replaces implicit consecutive-row activity links. */
  activityDependencies?: readonly TaskActivityDependency[];
  /** Controlled chain selection: internal edges only, with optional incoming/outgoing edges. Undefined shows the whole graph. */
  activityDependencyHighlight?: ActivityDependencyHighlight;
  /** Label the lag («+N») on work links (default: true). */
  showActivityLag?: boolean;
  /** Render extra tooltip content for a work (dates, crew — anything). */
  activityTooltip?: (context: ActivityTooltipContext) => React.ReactNode;
  /** Optional vertical timeline markers such as deadlines and checkpoints. */
  timelineMarkers?: TimelineMarker[];
  /** Additional custom columns to render in the TaskList after built-in columns */
  additionalColumns?: TaskListColumn<TTask>[];
  /** Controlled list of hidden built-in or custom TaskList column IDs. */
  hiddenTaskListColumns?: readonly TaskListColumnId[];
  /** Called when column visibility changes. Enables the column menu in controlled mode. */
  onHiddenTaskListColumnsChange?: (columnIds: TaskListColumnId[]) => void;
  /** Initial or controlled TaskList column widths keyed by built-in/custom column id. */
  taskListColumnWidths?: TaskListColumnWidthMap;
  /** Called when the user resizes TaskList columns. */
  onTaskListColumnWidthsChange?: (widths: TaskListColumnWidthMap) => void;
  /** Commands shared by the TaskList row context menu and three-dots trigger. */
  taskListMenuCommands?: TaskListMenuCommand<TTask>[];
  /** No buttons render unless this slot is supplied. */
  renderTaskListActions?: (context: TaskListActionContext<TTask>) => React.ReactNode;
  /** Replace/compose the menu; commands contains the configured taskListMenuCommands UI. */
  renderTaskListMenu?: (context: TaskListActionContext<TTask>, commands: React.ReactNode) => React.ReactNode;
  /** Show pins in date cells (default: true). A predicate also restricts calendar pin controls by task. */
  showTaskDatePins?: boolean | ((task: TTask) => boolean);
  /** Optional consumer-owned action beside each task date, replacing the built-in cell pins. */
  renderTaskDateAction?: (task: TTask, boundary: 'start' | 'end') => React.ReactNode;
  /** Hide row action controls in the TaskList for table-like read/edit presentations. */
  hideTaskListRowActions?: boolean;
  /** Returns an extra CSS class name for a TaskList row. */
  getTaskListRowClassName?: (task: TTask) => string | undefined;
  /** Optional icon rendered before the task name inside TaskList rows. */
  getTaskListNamePrefixIcon?: (task: TTask) => React.ReactNode;
  /** Global number of text lines the row height should accommodate in table-like presentations. */
  rowContentLines?: number;
  /** How task-list date pickers apply start/end edits (default: preserve-duration) */
  taskDateChangeMode?: TaskDateChangeMode;
  /** Controlled callback for task-list date picker mode changes */
  onTaskDateChangeModeChange?: (mode: TaskDateChangeMode) => void;
  /** Render task-list dependencies as compact text for print/export layouts (default: false). */
  printDependencyLabels?: boolean;
}

export interface GanttModeProps<TTask extends Task = Task> extends TaskChartSharedProps<TTask> {
  /** Omitted mode keeps the historical task-based gantt behavior. */
  mode?: 'gantt';
  /** Width of each day column in pixels (default: 40) */
  dayWidth?: number;
  /** View mode: 'day' renders one column per day, 'week' renders one column per 7 days, 'month' renders one column per month (default: 'day') */
  viewMode?: 'day' | 'week' | 'month';
  /** Custom day configurations with explicit type (weekend or workday) */
  customDays?: CustomDayConfig[];
  /** Optional base weekend predicate (checked before customDays overrides) */
  isWeekend?: (date: Date) => boolean;
  /** Считать duration в рабочих днях, исключая выходные (default: true) */
  businessDays?: boolean;
  /** Highlight critical path tasks (bars and dependency lines) or hide non-critical tasks (default: off) */
  criticalPathMode?: 'highlight' | 'hide';
  /**
   * Called after a parent task's subtree was rescaled proportionally (parent bar
   * resize or parent date edit in the task list). Receives the structured
   * headless result: clamped flag, TARGET_CLAMPED_TO_MINIMUM warnings, error
   * code — enough to show a localized notification without parsing dates.
   */
  onSubtreeScaleResult?: (result: ScaleTaskSubtreeResult) => void;
}

export interface TableMatrixModeProps<TTask extends Task = Task> extends TaskChartSharedProps<TTask> {
  mode: 'table-matrix';
  /** Width of the arbitrary right-side matrix columns. */
  matrixColumns: Array<TableMatrixColumn<TTask>>;
  /** Optional grouped header row above matrix columns (e.g. months over weekly columns). */
  matrixColumnGroups?: Array<TableMatrixColumnGroup>;
  /** Called when any data cell in the right-side matrix is clicked. */
  onMatrixCellClick?: (context: TableMatrixCellClickContext<TTask>) => void;
  /** Optional actual-date overlay rendered under matrix cell content for date-ranged columns. */
  matrixDateOverlay?: TableMatrixDateOverlay<TTask> | false;
}

export interface PlanFactModeProps<TTask extends Task = Task> extends TaskChartSharedProps<TTask> {
  mode: 'plan-fact';
  /** Width of each day column in pixels (default: 40). */
  dayWidth?: number;
  /** Called after a plan/fact cell commits. The task update is still emitted through onTasksChange. */
  onPlanFactCellCommit?: (context: PlanFactCellCommitContext<TTask>) => void;
}

export type GanttChartProps<
  TTask extends Task = Task,
  TItem extends ResourceTimelineItem = ResourceTimelineItem,
> = GanttModeProps<TTask> | TableMatrixModeProps<TTask> | PlanFactModeProps<TTask> | ResourcePlannerChartProps<TItem>;

export interface ExportToPdfOptions {
  /** Structured header displayed above the exported chart */
  header?: ExportToPdfHeaderOptions;
  /** Suggested file name for the print document title (browser may use it for PDF default name) */
  fileName?: string;
  /** Explicit print document title used for the browser print/PDF window title */
  documentTitle?: string;
  /** Human-readable document title rendered above the exported chart */
  title?: string;
  /** Optional PDF page orientation hint for the browser print layout */
  orientation?: 'portrait' | 'landscape';
  /** Include the task list area in the exported document (default: mirrors current chart config) */
  includeTaskList?: boolean;
  /** Include the timeline/chart area in the exported document (default: mirrors current chart config) */
  includeChart?: boolean;
}

export interface ExportToPdfHeaderOptions {
  /** Optional logo image URL or data URI displayed on the left */
  logoUrl?: string;
  /** Optional link for the logo */
  logoHref?: string;
  /** Service/product name displayed in the header */
  serviceName?: string;
  /** Optional link for the service name */
  serviceHref?: string;
  /** Project/document name displayed under or next to the service name */
  projectName?: string;
  /** Export date shown on the right; string is rendered as-is */
  exportDate?: string | Date;
}

export interface ScrollToRowOptions {
  /** Keep built-in row selection styling after scroll (default: true) */
  select?: boolean;
  /** Browser scroll behavior for the vertical scroll action (default: 'smooth') */
  behavior?: ScrollBehavior;
  /** Automatically clear built-in row selection after N milliseconds */
  clearSelectionAfterMs?: number;
}

/**
 * Ref handle type for GanttChart — exposes imperative scroll methods.
 */
export interface GanttChartHandle {
  scrollToToday: () => void;
  scrollToTask: (taskId: string) => void;
  scrollToRow: (taskId: string, options?: ScrollToRowOptions) => void;
  collapseAll: () => void;
  expandAll: () => void;
  exportToPdf: (options?: ExportToPdfOptions) => Promise<void>;
}

/**
 * GanttChart component - displays tasks on a monthly timeline with Excel-like styling
 *
 * The calendar automatically shows full months based on task date ranges.
 * For example, if tasks span from March 25 to May 5, the calendar shows
 * the complete months of March, April, and May (March 1 - May 31).
 *
 * @example
 * ```tsx
 * <GanttChart
 *   tasks={[
 *     { id: '1', name: 'Task 1', startDate: '2026-02-01', endDate: '2026-02-05' }
 *   ]}
 * />
 * ```
 * @example
 * ```tsx
 * // Hide add task button
 * <GanttChart
 *   tasks={tasks}
 *   enableAddTask={false}
 * />
 * ```
 * @example
 * ```tsx
 * // Custom add task button label
 * <GanttChart
 *   tasks={tasks}
 *   addTaskLabel="Добавить задачу"
 * />
 * ```
 */
function GanttChartInner<
  TTask extends Task = Task,
  TItem extends ResourceTimelineItem = ResourceTimelineItem,
>(
  props: GanttChartProps<TTask, TItem>,
  ref: React.ForwardedRef<GanttChartHandle>
) {
  if (props.mode === 'resource-planner') {
    return <ResourceTimelineChart {...props} />;
  }

  return (
    <TaskGanttChart
      {...props}
      ref={ref}
    />
  );
}

function TaskGanttChartInner<TTask extends Task = Task>(
  props: GanttModeProps<TTask> | TableMatrixModeProps<TTask> | PlanFactModeProps<TTask>,
  ref: React.ForwardedRef<GanttChartHandle>
) {
  const isTableMatrixMode = props.mode === 'table-matrix';
  const isPlanFactMode = props.mode === 'plan-fact';
  const gridSelectionId = useId();
  const planFactSelectionScope = isPlanFactMode ? gridSelectionId : undefined;
  const {
    tasks,
    rowHeight = 40,
    headerHeight = 40,
    containerHeight,
    onTasksChange,
    onScheduleIntent,
    onTaskListBatchEdit,
    onTaskListPaste,
    onValidateDependencies,
    enableAutoSchedule,
    disableConstraints,
    onCascade,
    showTaskList = false,
    taskListWidth = 660,
    disableTaskNameEditing = false,
    disableDependencyEditing = false,
    highlightExpiredTasks = false,
    expiredHighlightMode = 'full',
    showBaseline = false,
    onAdd,
    onDelete,
    onDeleteTasks,
    onInsertAfter,
    onReorder,
    disableTaskListReorder = false,
    onPromoteTask,
    onDemoteTask,
    onUngroupTask,
    enableAddTask = false,
    addTaskLabel = 'Добавить работу',
    defaultTaskDurationDays,
    taskFilter,
    filterMode = 'highlight',
    collapsedParentIds: externalCollapsedParentIds,
    onToggleCollapse: externalOnToggleCollapse,
    highlightedTaskIds,
    fillParentRowsInTaskList,
    enableTaskMultiSelect = false,
    selectedTaskIds,
    onSelectedTaskIdsChange,
    disableTaskDrag = false,
    showChart = true,
    skeletonRowCount = 0,
    skeletonStartOffsetDays = 0,
    skeletonStartJitterDays = 0,
    showTaskDateLabels = true,
    showTaskNames = true,
    showCompositeSegments = true,
    activityClickToDrag = false,
    activityActivationMode = 'none',
    showActivityLinks = true,
    activityDependencies,
    activityDependencyHighlight,
    showActivityLag = true,
    activityTooltip,
    timelineMarkers,
    additionalColumns,
    hiddenTaskListColumns,
    onHiddenTaskListColumnsChange,
    taskListColumnWidths,
    onTaskListColumnWidthsChange,
    taskListMenuCommands,
    renderTaskListActions,
    renderTaskListMenu,
    showTaskDatePins = true,
    renderTaskDateAction,
    hideTaskListRowActions = false,
    getTaskListRowClassName,
    getTaskListNamePrefixIcon,
    rowContentLines = 1,
    taskDateChangeMode: externalTaskDateChangeMode,
    onTaskDateChangeModeChange: externalOnTaskDateChangeModeChange,
    printDependencyLabels = false,
  } = props;
  const showChartSurface = isTableMatrixMode || isPlanFactMode || showChart;
  // START_BLOCK_SHARED_ACTIVITY_EDGES
  // Общий оверлей связей работает только с явными activityDependencies: связи
  // работ в строке рисует сама строка (лёгкий построчный рендер), а межстрочные
  // (вертикальные) связи оверлей показывает и обновляет только при выделенной
  // цепочке — см. ActivityDependencyLines.
  // END_BLOCK_SHARED_ACTIVITY_EDGES
  const dayWidth = !isTableMatrixMode ? props.dayWidth ?? 40 : 40;
  const criticalPathMode = !isTableMatrixMode && !isPlanFactMode ? props.criticalPathMode : undefined;
  const onSubtreeScaleResult = !isTableMatrixMode && !isPlanFactMode ? props.onSubtreeScaleResult : undefined;
  const viewMode = !isTableMatrixMode && !isPlanFactMode ? props.viewMode ?? 'day' : 'day';
  const explicitDateRange = props.mode === undefined || props.mode === 'gantt' ? props.dateRange : undefined;
  const hasExplicitDateRange = !!explicitDateRange;
  const customDays = !isTableMatrixMode ? props.customDays : undefined;
  const isWeekend = !isTableMatrixMode ? props.isWeekend : undefined;
  const businessDays = !isTableMatrixMode ? props.businessDays ?? true : true;
  const matrixColumns = isTableMatrixMode ? props.matrixColumns : [];
  const matrixColumnGroups = isTableMatrixMode ? props.matrixColumnGroups : undefined;
  const onMatrixCellClick = isTableMatrixMode ? props.onMatrixCellClick : undefined;
  const matrixDateOverlay = isTableMatrixMode ? props.matrixDateOverlay : undefined;
  const onPlanFactCellCommit = isPlanFactMode ? props.onPlanFactCellCommit : undefined;
  const containerRef = useRef<HTMLDivElement>(null);
  const barContrast = useBarContrast(containerRef, tasks, !isTableMatrixMode && !isPlanFactMode);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const taskAreaRef = useRef<HTMLDivElement>(null);
  const scrollContentRef = useRef<HTMLDivElement>(null);
  const clearSelectedTaskTimeoutRef = useRef<number | null>(null);
  const hasAutoScrolledToTodayRef = useRef(false);
  const previewPositionStoreRef = useRef<TaskPreviewPositionStore | null>(null);
  const activityPreviewStoreRef = useRef<ActivityPreviewStore | null>(null);
  const activityBlockStoreRef = useRef<ActivityBlockStore | null>(null);
  const activityDragOwnerRef = useRef<ActivityDragOwner | null>(null);
  const activityActivationStoreRef = useRef<ActivityActivationStore | null>(null);
  const renderedTaskIdsRef = useRef<Set<string>>(new Set());
  if (previewPositionStoreRef.current === null) {
    previewPositionStoreRef.current = createTaskPreviewPositionStore();
  }
  if (activityPreviewStoreRef.current === null) {
    activityPreviewStoreRef.current = createActivityPreviewStore();
  }
  if (activityBlockStoreRef.current === null) {
    activityBlockStoreRef.current = createActivityBlockStore();
  }
  if (activityDragOwnerRef.current === null) {
    activityDragOwnerRef.current = createActivityDragOwner();
  }
  if (activityActivationStoreRef.current === null) {
    activityActivationStoreRef.current = createActivityActivationStore();
  }
  const previewPositionStore = previewPositionStoreRef.current;
  const activityPreviewStore = activityPreviewStoreRef.current;
  const activityBlockStore = activityBlockStoreRef.current;
  const activityDragOwner = activityDragOwnerRef.current;
  const activityActivationStore = activityActivationStoreRef.current;

  // Track selected task ID for highlighting in both TaskList and TaskRow
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [taskListHasRightShadow, setTaskListHasRightShadow] = useState(false);
  const [internalTaskDateChangeMode, setInternalTaskDateChangeMode] = useState<TaskDateChangeMode>('preserve-duration');
  const [scrollViewport, setScrollViewport] = useState(() => ({
    scrollTop: 0,
    viewportHeight: getInitialScrollViewportHeight(containerHeight, headerHeight + 1),
    // Ширина видимой области графика и «бакетированный» горизонтальный скролл —
    // основа горизонтального окна рендера (см. horizontalWindow).
    viewportWidth: 0,
    chartScrollLeft: 0,
  }));
  const [forceFullRenderForPrint, setForceFullRenderForPrint] = useState(false);
  const [planFactDateWindow, setPlanFactDateWindow] = useState<{ start: number; end: number }>({ start: 0, end: 0 });

  // Track selected dep chip for arrow highlighting in DependencyLines
  const [selectedChip, setSelectedChip] = useState<{ successorId: string; predecessorId: string; linkType: string } | null>(null);
  const [dependencyCreationDrag, setDependencyCreationDrag] = useState<DependencyCreationDrag | null>(null);
  const [partialDragTaskId, setPartialDragTaskId] = useState<string | null>(null);
  const dependencyCreationRef = useRef<DependencyCreationDrag | null>(null);
  const [dependencyCreationError, setDependencyCreationError] = useState<string | null>(null);
  const [dependencyLineMenu, setDependencyLineMenu] = useState<{
    predecessorId: string;
    successorId: string;
    linkType: string;
    x: number;
    y: number;
  } | null>(null);

  const getDependencyPortPoint = useCallback((element: Element, chartRect: DOMRect) => {
    const rect = element.getBoundingClientRect();
    const side = element.getAttribute('data-port-side');
    return {
      // Anchor the preview at the port dot's center so the dragged polyline
      // ends exactly on the link handle. The dot core is 8px and sits 4px
      // inside the 24px zone from the bar side (see TaskRow.css), which puts
      // its center 8px off the button edge adjacent to the bar. No rounding:
      // the CSS ball centers at a fractional position, and a rounded SVG
      // coordinate landed ~1px off it.
      x: (side === 'left' ? rect.right - 8 : rect.left + 8) - chartRect.left,
      y: rect.top + rect.height / 2 - chartRect.top,
    };
  }, []);

  const getVisualDependencyType = useCallback((sourceSide: 'left' | 'right', targetSide: 'left' | 'right'): TaskDependency['type'] => {
    if (sourceSide === 'right' && targetSide === 'left') return 'FS';
    if (sourceSide === 'left' && targetSide === 'left') return 'SS';
    if (sourceSide === 'right' && targetSide === 'right') return 'FF';
    return 'SF';
  }, []);

  const handleDependencyPortPointerDown = useCallback((
    sourceId: string,
    sourceSide: 'left' | 'right',
    event: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (disableDependencyEditing || event.button !== 0) return;
    const chartElement = event.currentTarget.closest('.gantt-taskArea');
    if (!(chartElement instanceof HTMLElement)) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const chartRect = chartElement.getBoundingClientRect();
    const source = getDependencyPortPoint(event.currentTarget, chartRect);
    const nextDrag: DependencyCreationDrag = { sourceId, sourceSide, source, current: source };
    dependencyCreationRef.current = nextDrag;
    setDependencyCreationDrag(nextDrag);
  }, [disableDependencyEditing, getDependencyPortPoint]);

  useEffect(() => {
    if (!dependencyCreationError) return;
    const timeout = window.setTimeout(() => setDependencyCreationError(null), 3000);
    return () => window.clearTimeout(timeout);
  }, [dependencyCreationError]);

  useEffect(() => {
    if (!dependencyLineMenu) return;
    const closeMenu = (event: MouseEvent) => {
      const target = event.target as Element;
      if (!target.closest('.gantt-dependencyLineMenu')) setDependencyLineMenu(null);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDependencyLineMenu(null);
    };
    document.addEventListener('mousedown', closeMenu, true);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeMenu, true);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [dependencyLineMenu]);

  const handleDependencyLineClick = useCallback((dependency: {
    predecessorId: string;
    successorId: string;
    linkType: string;
    x: number;
    y: number;
  }) => {
    setSelectedChip({
      predecessorId: dependency.predecessorId,
      successorId: dependency.successorId,
      linkType: dependency.linkType,
    });
    setDependencyLineMenu(dependency);
  }, []);

  const handleDependencyLineClose = useCallback(() => {
    setDependencyLineMenu(null);
  }, []);

  const handleDependencyLineDelete = useCallback(() => {
    if (!dependencyLineMenu) return;
    const successor = tasks.find((task) => task.id === dependencyLineMenu.successorId);
    if (!successor) return;
    onTasksChange?.([{
      ...successor,
      dependencies: (successor.dependencies ?? []).filter((dependency) => !(
        dependency.taskId === dependencyLineMenu!.predecessorId &&
        dependency.type === dependencyLineMenu!.linkType
      )),
    } as TTask]);
    setSelectedChip(null);
    setDependencyLineMenu(null);
  }, [dependencyLineMenu, onTasksChange, tasks]);
  const [activeTimelineTooltip, setActiveTimelineTooltip] = useState<{ label: string; left: number; color: string } | null>(null);
  const clearTimelineTooltip = useCallback(() => setActiveTimelineTooltip(null), []);

  // Hierarchy state: collapsed parent IDs (uncontrolled mode - internal state)
  const [internalCollapsedParentIds, setInternalCollapsedParentIds] = useState<Set<string>>(new Set());

  // Use external collapsedParentIds if provided (controlled mode), otherwise use internal state
  const [expandedCompositeIds, setExpandedCompositeIds] = useState<Set<string>>(new Set());

  // Track editing task ID for auto-edit mode after insert
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const taskDateChangeMode = externalTaskDateChangeMode ?? internalTaskDateChangeMode;
  const handleTaskDateChangeMode = externalOnTaskDateChangeModeChange ?? setInternalTaskDateChangeMode;
  const resolvedRowContentLines = isPlanFactMode ? Math.max(2, Math.floor(rowContentLines)) : Math.max(1, Math.floor(rowContentLines));
  const shouldFillParentRowsInTaskList = fillParentRowsInTaskList ?? isPlanFactMode;
  const effectiveRowHeight = useMemo(
    () => rowContentLines === 0 && !isPlanFactMode ? rowHeight : Math.max(rowHeight, 10 + resolvedRowContentLines * 18),
    [isPlanFactMode, resolvedRowContentLines, rowContentLines, rowHeight]
  );

  const isCustomWeekend = useMemo(
    () => createCustomDayPredicate({ customDays, isWeekend }),
    [customDays, isWeekend]
  );
  const normalizedTasks = useMemo(() => {
    const ordered = normalizeHierarchyTasks(tasks, businessDays, isCustomWeekend);
    const ranges = new Map<string, { start: number; end: number }>();
    for (const task of ordered) {
      if (!task.parentId || !task.startDate || !task.endDate) continue;
      const start = parseUTCDate(task.startDate).getTime();
      const end = parseUTCDate(task.endDate).getTime();
      const range = ranges.get(task.parentId);
      ranges.set(task.parentId, {
        start: Math.min(range?.start ?? start, start),
        end: Math.max(range?.end ?? end, end),
      });
    }
    return ordered.map(task => {
      const range = task.composite && !task.fixedStartDate && !task.fixedEndDate ? ranges.get(task.id) : undefined;
      return range ? {
        ...task,
        startDate: new Date(range.start).toISOString().slice(0, 10),
        endDate: new Date(range.end).toISOString().slice(0, 10),
      } : task;
    });
  }, [tasks, businessDays, isCustomWeekend]);
  const hasIncompleteTasks = useMemo(
    () => normalizedTasks.some(task => !task.startDate || !task.endDate),
    [normalizedTasks],
  );
  const preliminaryParentIds = useMemo(() => {
    const byId = new Map(normalizedTasks.map(task => [task.id, task]));
    const ids = new Set<string>();
    for (const task of normalizedTasks) {
      if (task.startDate && task.endDate) continue;
      let parentId = task.parentId;
      while (parentId && !ids.has(parentId)) {
        ids.add(parentId);
        parentId = byId.get(parentId)?.parentId;
      }
    }
    return ids;
  }, [normalizedTasks]);
  const collapsedParentIds = useMemo(() => {
    if (externalCollapsedParentIds) return externalCollapsedParentIds;
    const ids = new Set(internalCollapsedParentIds);
    for (const task of normalizedTasks) {
      if (task.composite && !expandedCompositeIds.has(task.id)) ids.add(task.id);
    }
    return ids;
  }, [externalCollapsedParentIds, internalCollapsedParentIds, normalizedTasks, expandedCompositeIds]);
  const controlledScheduleIdentity = useMemo(
    () => buildControlledScheduleIdentity(normalizedTasks),
    [normalizedTasks]
  );
  const previousControlledScheduleIdentityRef = useRef<string | null>(null);
  const controlledScheduleChanged = previousControlledScheduleIdentityRef.current !== null
    && previousControlledScheduleIdentityRef.current !== controlledScheduleIdentity;

  // Task dates produced by the drag cascade preview. This is intentionally
  // separate from `tasks`: preview dates must drive CPM before the drop commits.
  const [previewTasksById, setPreviewTasksById] = useState<Map<string, Task>>(new Map());
  const previewNormalizedTasks = useMemo(() => {
    if (controlledScheduleChanged || previewTasksById.size === 0) return normalizedTasks;
    return normalizedTasks.map(task => previewTasksById.get(task.id) ?? task);
  }, [controlledScheduleChanged, normalizedTasks, previewTasksById]);

  // Critical path task ids (leaves via CPM + parents lifted up the chain).
  const criticalTaskIds = useMemo(() => {
    if (!criticalPathMode) return EMPTY_CRITICAL_TASK_IDS;
    const leafCritical = computeCriticalPath(previewNormalizedTasks, {
      businessDays,
      weekendPredicate: isCustomWeekend,
    });
    return extendCriticalIdsToParents(leafCritical, previewNormalizedTasks);
  }, [criticalPathMode, previewNormalizedTasks, businessDays, isCustomWeekend]);

  const explicitStartValue = explicitDateRange?.start?.valueOf();
  const explicitEndValue = explicitDateRange?.end?.valueOf();
  const explicitDays = useMemo(() => {
    if (explicitStartValue === undefined || explicitEndValue === undefined) return undefined;
    return getDateRangeDays({
      start: typeof explicitStartValue === 'number' ? new Date(explicitStartValue) : explicitStartValue,
      end: typeof explicitEndValue === 'number' ? new Date(explicitEndValue) : explicitEndValue,
    });
  }, [explicitStartValue, explicitEndValue]);
  const dateRange = useMemo(() => {
    if (explicitDays?.length) return explicitDays;
    if (isPlanFactMode) {
      return getFullMonthDays(getPlanFactRangeTasks(normalizedTasks));
    }

    const rangeTasks: Array<{ startDate: string | Date; endDate: string | Date }> = [];
    for (const task of normalizedTasks) {
      const start = task.startDate ?? task.endDate;
      const end = task.endDate ?? task.startDate;
      if (start && end) {
        rangeTasks.push({
          startDate: showBaseline && task.baselineStartDate && parseUTCDate(task.baselineStartDate).getTime() < parseUTCDate(start).getTime()
            ? task.baselineStartDate
            : start,
          endDate: showBaseline && task.baselineEndDate && parseUTCDate(task.baselineEndDate).getTime() > parseUTCDate(end).getTime()
            ? task.baselineEndDate
            : end,
        });
      } else if (showBaseline && task.baselineStartDate && task.baselineEndDate) {
        rangeTasks.push({ startDate: task.baselineStartDate, endDate: task.baselineEndDate });
      }
      // Row activities may reach outside the task's own dates — the grid must cover them.
      for (const activity of task.activities ?? []) {
        rangeTasks.push({ startDate: activity.startDate, endDate: activity.endDate });
      }
    }
    return getMultiMonthDays(rangeTasks);
  }, [explicitDays, isPlanFactMode, normalizedTasks, showBaseline]);

  // Track dependency validation results
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);

  // Cascade override positions for dependency lines. Task bars subscribe to previewPositionStore directly.
  const [cascadeOverrides, setCascadeOverrides] = useState<Map<string, { left: number; width: number }>>(new Map());

  // Calculate grid width
  const gridWidth = useMemo(
    () => Math.round(dateRange.length * dayWidth),
    [dateRange.length, dayWidth]
  );
  const renderGridWidth = Math.max(gridWidth, skeletonRowCount > 0 ? 720 : 0);
  const matrixWidth = useMemo(
    () => matrixColumns.reduce<number | undefined>((sum, column) => {
      if (typeof column.width !== 'number') return undefined;
      return sum !== undefined ? sum + column.width : undefined;
    }, 0),
    [matrixColumns]
  );

  // Visible tasks are determined by collapsed parent state and optionally by filter mode.
  // Checks the full ancestor chain so grandchildren are hidden when any ancestor is collapsed.
  const visibleTasks = useMemo(() => {
    const parentMap = new Map(normalizedTasks.map(t => [t.id, t.parentId]));

    function isAnyAncestorCollapsed(parentId: string | undefined): boolean {
      let current = parentId;
      while (current) {
        if (collapsedParentIds.has(current)) return true;
        current = parentMap.get(current);
      }
      return false;
    }

    let tasks = normalizedTasks.filter(task => !isAnyAncestorCollapsed(task.parentId));

    // In 'hide' mode with active filter, only show matching tasks
    if (filterMode === 'hide' && taskFilter) {
      tasks = tasks.filter(taskFilter);
    }

    // In 'hide' mode with critical path active, show only critical tasks (ancestors included).
    if (criticalPathMode === 'hide') {
      tasks = tasks.filter(task => criticalTaskIds.has(task.id));
    }

    return tasks;
  }, [normalizedTasks, collapsedParentIds, filterMode, taskFilter, criticalPathMode, criticalTaskIds]);

  // Get month start for calculations (first day of date range)
  const monthStart = useMemo(() => {
    if (dateRange.length === 0) {
      return new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1));
    }
    const firstDay = dateRange[0];
    if (hasExplicitDateRange && !isPlanFactMode) {
      return new Date(firstDay);
    }
    return new Date(Date.UTC(firstDay.getUTCFullYear(), firstDay.getUTCMonth(), 1));
  }, [dateRange, hasExplicitDateRange, isPlanFactMode]);

  // Works packed into sub-lanes of one row: the row must grow to fit the busiest day.
  const activityLaneCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const task of visibleTasks) {
      if (task.activities && task.activities.length > 0) {
        counts.set(task.id, computeActivityLanes(task.activities, monthStart, dayWidth).laneCount);
      }
    }
    return counts;
  }, [visibleTasks, monthStart, dayWidth]);

  // Expanded composite details occupy compact, real rows in both panes.
  const compositeRowLayout = useMemo(() => {
    const compositeIds = new Set(normalizedTasks.filter(task => task.composite).map(task => task.id));
    const tops: number[] = [];
    const heights: number[] = [];
    let top = 0;
    for (const task of visibleTasks) {
      tops.push(top);
      const height = task.parentId && compositeIds.has(task.parentId)
        ? Math.min(effectiveRowHeight, 22)
        : Math.max(effectiveRowHeight, activityLanesExtraHeight(activityLaneCounts.get(task.id) ?? 0));
      heights.push(height);
      top += height;
    }
    return { tops, heights, totalHeight: top };
  }, [normalizedTasks, visibleTasks, effectiveRowHeight, activityLaneCounts]);
  const compositeParentsById = useMemo(
    () => new Map(normalizedTasks.filter(task => task.composite).map(task => [task.id, task])),
    [normalizedTasks]
  );

  const matchedTaskIds = useMemo(() => {
    if (!taskFilter) return new Set<string>();
    return new Set(visibleTasks.filter(taskFilter).map(task => task!.id));
  }, [visibleTasks, taskFilter]);

  const taskListHighlightedTaskIds = useMemo(() => {
    // In hide mode, no highlighting needed - all visible tasks already match the filter
    if (filterMode === 'hide') {
      return new Set<string>();
    }
    // In critical-path 'hide' mode every visible row is critical, so the yellow
    // highlight is redundant noise — only paint rows in 'highlight' mode.
    const criticalHighlightMode = criticalPathMode === 'highlight';
    const hasExternalHighlights = !!highlightedTaskIds && highlightedTaskIds.size > 0;
    if (!hasExternalHighlights && matchedTaskIds.size === 0 && !criticalHighlightMode) {
      return new Set<string>();
    }

    const mergedHighlightedTaskIds = new Set(highlightedTaskIds ?? []);
    matchedTaskIds.forEach((taskId) => mergedHighlightedTaskIds.add(taskId));
    if (criticalHighlightMode) {
      criticalTaskIds.forEach((taskId) => mergedHighlightedTaskIds.add(taskId));
    }
    return mergedHighlightedTaskIds;
  }, [filterMode, highlightedTaskIds, matchedTaskIds, criticalPathMode, criticalTaskIds]);

  // Calculate total grid height from currently visible rows.
  const totalGridHeight = useMemo(
    () => compositeRowLayout.totalHeight + Math.max(0, Math.floor(skeletonRowCount)) * effectiveRowHeight,
    [compositeRowLayout.totalHeight, effectiveRowHeight, skeletonRowCount]
  );
  // TimeScaleHeader is headerHeight tall; the wrapper owns the bottom grid border.
  const timelineHeaderHeight = headerHeight + 1;
  const tableBodyMinHeight = useMemo(() => {
    if ((!isTableMatrixMode && !isPlanFactMode) || containerHeight === undefined) {
      return undefined;
    }

    if (typeof containerHeight === 'number') {
      return Math.max(0, containerHeight - timelineHeaderHeight);
    }

    return `calc(${containerHeight} - ${timelineHeaderHeight}px)`;
  }, [containerHeight, isPlanFactMode, isTableMatrixMode, timelineHeaderHeight]);

  const today = getTodayLocalUtcDate();
  const todayTime = today.getTime();
  const todayIndex = useMemo(() => dateRange.findIndex(day => day.getTime() === todayTime), [dateRange, todayTime]);
  const overdueCutoff = highlightExpiredTasks && expiredHighlightMode === 'until-today'
    ? calculateTaskBar(today, today, monthStart, dayWidth).left
    : undefined;
  // Only render TodayIndicator if today is in the visible date range
  const todayInRange = todayIndex !== -1;

  const visibleTimelineMarkers = useMemo(() => {
    if (isTableMatrixMode || !timelineMarkers || timelineMarkers.length === 0 || dateRange.length === 0) {
      return [];
    }

    const rangeStartMs = dateRange[0].getTime();
    const rangeEndMs = dateRange[dateRange.length - 1].getTime();

    return timelineMarkers.filter(marker => {
      const markerDate = parseUTCDate(marker.date).getTime();
      return markerDate >= rangeStartMs && markerDate <= rangeEndMs;
    });
  }, [dateRange, isTableMatrixMode, timelineMarkers]);

  // Center chart on today's date on initial mount
  useEffect(() => {
    if (isTableMatrixMode) return;
    if (hasAutoScrolledToTodayRef.current) return;
    const container = scrollContainerRef.current;
    if (!container || dateRange.length === 0) return;

    const today = getTodayLocalUtcDate();
    const todayIndex = dateRange.findIndex(day => day.getTime() === today.getTime());

    if (todayIndex === -1) return;

    // Position today at ~30% of visible area (closer to task list side)
    const todayOffset = todayIndex * dayWidth;
    const containerWidth = container.clientWidth;
    const scrollLeft = Math.round(todayOffset + (dayWidth / 2) - containerWidth * 0.3);

    container.scrollLeft = Math.max(0, scrollLeft);
    hasAutoScrolledToTodayRef.current = true;
  }, [dateRange, dayWidth, isTableMatrixMode]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const taskList = scrollContentRef.current?.querySelector<HTMLElement>('.gantt-simple-grid');
    let frameId: number | null = null;
    let lastTimelineLeft: number | undefined;
    const updateViewport = () => {
      frameId = null;
      const nextScrollLeft = container.scrollLeft;
      const panelWidth = showTaskList ? taskList?.offsetWidth ?? taskListWidth : 0;
      const pinTaskList = container.clientWidth === 0 || container.clientWidth - panelWidth >= Math.max(96, dayWidth * 2);
      if (taskList) taskList.toggleAttribute('data-gantt-grid-unpinned', !pinTaskList);
      const nextHasRightShadow = pinTaskList && nextScrollLeft > 0;
      const nextViewportHeight = Math.max(0, container.clientHeight - timelineHeaderHeight);
      const coveredWidth = pinTaskList ? panelWidth : Math.max(0, panelWidth - nextScrollLeft);
      const nextViewportWidth = Math.max(0, container.clientWidth - coveredWidth);
      const nextScrollTop = container.scrollTop;
      const nextChartScrollLeft = pinTaskList ? nextScrollLeft : Math.max(0, nextScrollLeft - panelWidth);
      if (hasIncompleteTasks && nextChartScrollLeft !== lastTimelineLeft && taskAreaRef.current) {
        taskAreaRef.current.style.setProperty('--gantt-visible-timeline-left', `${nextChartScrollLeft}px`);
        lastTimelineLeft = nextChartScrollLeft;
      }
      // Бакеты: состояние (а значит и перерисовка графика + окно рендера)
      // обновляются раз в N px, а не на каждом кадре панорамирования.
      const bucketedScrollTop = Math.floor(nextScrollTop / SCROLL_TOP_BUCKET_PX) * SCROLL_TOP_BUCKET_PX;
      const bucketedChartScrollLeft = Math.floor(nextChartScrollLeft / HORIZONTAL_WINDOW_BUCKET_PX) * HORIZONTAL_WINDOW_BUCKET_PX;

      setTaskListHasRightShadow((previous) =>
        previous === nextHasRightShadow ? previous : nextHasRightShadow
      );
      setScrollViewport((previous) => {
        const resolvedViewportHeight = previous.viewportHeight > 0 && nextViewportHeight === 0
          ? previous.viewportHeight
          : nextViewportHeight;
        if (
          previous.scrollTop === bucketedScrollTop &&
          previous.viewportHeight === resolvedViewportHeight &&
          previous.viewportWidth === nextViewportWidth &&
          previous.chartScrollLeft === bucketedChartScrollLeft
        ) {
          return previous;
        }
        return {
          scrollTop: bucketedScrollTop,
          viewportHeight: resolvedViewportHeight,
          viewportWidth: nextViewportWidth,
          chartScrollLeft: bucketedChartScrollLeft,
        };
      });
      setPlanFactDateWindow((previous) => {
        if (!isPlanFactMode || dateRange.length === 0 || nextViewportWidth <= 0) {
          return previous;
        }

        const firstVisibleColumn = Math.max(0, Math.floor(nextChartScrollLeft / dayWidth));
        const visibleColumnCount = Math.max(1, Math.ceil(nextViewportWidth / dayWidth));
        const lastVisibleColumn = Math.min(dateRange.length - 1, firstVisibleColumn + visibleColumnCount - 1);
        const rangeStart = Math.max(
          0,
          Math.floor(Math.max(0, firstVisibleColumn - PLAN_FACT_COLUMN_OVERSCAN) / PLAN_FACT_COLUMN_WINDOW_STEP)
            * PLAN_FACT_COLUMN_WINDOW_STEP
        );
        const rangeEnd = Math.min(
          dateRange.length - 1,
          Math.ceil((lastVisibleColumn + PLAN_FACT_COLUMN_OVERSCAN + 1) / PLAN_FACT_COLUMN_WINDOW_STEP)
            * PLAN_FACT_COLUMN_WINDOW_STEP - 1
        );

        return previous?.start === rangeStart && previous.end === rangeEnd
          ? previous
          : { start: rangeStart, end: rangeEnd };
      });
    };

    const scheduleUpdate = () => {
      if (frameId !== null) return;
      frameId = window.requestAnimationFrame(updateViewport);
    };

    scheduleUpdate();
    container.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);

    const resizeObserver = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          scheduleUpdate();
        })
      : null;
    resizeObserver?.observe(container);
    if (taskList) resizeObserver?.observe(taskList);

    return () => {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
      resizeObserver?.disconnect();
      container.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, [dateRange.length, dayWidth, hasIncompleteTasks, isPlanFactMode, showChart, showTaskList, taskListWidth, timelineHeaderHeight]);

  /**
   * Scroll to today's date when the "Today" button is clicked
   */
  const scrollToToday = useCallback(() => {
    if (isTableMatrixMode) return;
    const container = scrollContainerRef.current;
    if (!container || dateRange.length === 0) return;

    const today = getTodayLocalUtcDate();
    const todayIndex = dateRange.findIndex(day => day.getTime() === today.getTime());

    if (todayIndex === -1) return;

    // Position today at ~30% of visible area (closer to task list side)
    const todayOffset = todayIndex * dayWidth;
    const containerWidth = container.clientWidth;
    const scrollLeft = Math.round(todayOffset + (dayWidth / 2) - containerWidth * 0.3);

    container.scrollTo({ left: Math.max(0, scrollLeft), behavior: 'smooth' });
  }, [dateRange, dayWidth, isTableMatrixMode]);

  /**
   * Scroll to a specific task by ID, centering its start date horizontally in the grid.
   */
  const scrollToTask = useCallback((taskId: string) => {
    if (isTableMatrixMode) {
      const container = scrollContainerRef.current;
      if (!container) return;

      const rowIndex = visibleTasks.findIndex((visibleTask) => visibleTask.id === taskId);
      if (rowIndex === -1) return;

      const paddedRowIndex = Math.max(0, rowIndex - SCROLL_TO_ROW_CONTEXT_ROWS);
      container.scrollTo?.({ top: Math.max(0, compositeRowLayout.tops[paddedRowIndex] ?? 0), behavior: 'smooth' });
      setSelectedTaskId(taskId);
      return;
    }
    const container = scrollContainerRef.current;
    if (!container || dateRange.length === 0) return;

    const task = normalizedTasks.find(t => t.id === taskId);
    if (!task) return;
    setSelectedTaskId(taskId);
    const date = task.startDate ?? task.endDate;
    if (!date) return;

    const taskStart = new Date(date);
    const taskStartUTC = new Date(Date.UTC(
      taskStart.getUTCFullYear(),
      taskStart.getUTCMonth(),
      taskStart.getUTCDate()
    ));
    const taskIndex = dateRange.findIndex(day => day.getTime() === taskStartUTC.getTime());
    if (taskIndex === -1) return;

    const unpinnedTaskList = scrollContentRef.current?.querySelector<HTMLElement>(
      '.gantt-simple-grid[data-gantt-grid-unpinned]:not(.gantt-tl-hidden)'
    );
    const taskOffset = Math.max(0, Math.round((taskIndex - 2) * dayWidth));
    container.scrollTo?.({ left: (unpinnedTaskList?.offsetWidth ?? 0) + taskOffset, behavior: 'smooth' });
  }, [dateRange, dayWidth, effectiveRowHeight, compositeRowLayout, isTableMatrixMode, normalizedTasks, visibleTasks]);

  const scrollToRow = useCallback((taskId: string, options: ScrollToRowOptions = {}) => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    const rowIndex = visibleTasks.findIndex(visibleTask => visibleTask.id === task.id);
    if (rowIndex === -1) return;

    const paddedRowIndex = Math.max(0, rowIndex - SCROLL_TO_ROW_CONTEXT_ROWS);
    const scrollTop = Math.max(0, compositeRowLayout.tops[paddedRowIndex] ?? 0);
    const {
      select = true,
      behavior = 'smooth',
      clearSelectionAfterMs,
    } = options;

    if (clearSelectedTaskTimeoutRef.current !== null) {
      window.clearTimeout(clearSelectedTaskTimeoutRef.current);
      clearSelectedTaskTimeoutRef.current = null;
    }

    if (select) {
      setSelectedTaskId(taskId);
      if (typeof clearSelectionAfterMs === 'number' && clearSelectionAfterMs >= 0) {
        clearSelectedTaskTimeoutRef.current = window.setTimeout(() => {
          setSelectedTaskId((current) => (current === taskId ? null : current));
          clearSelectedTaskTimeoutRef.current = null;
        }, clearSelectionAfterMs);
      }
    }

    container.scrollTo({ top: scrollTop, behavior });
  }, [effectiveRowHeight, compositeRowLayout, tasks, visibleTasks]);

  // Track drag state for guide lines
  const [dragGuideLines, setDragGuideLines] = useState<{
    isDragging: boolean;
    dragMode: 'move' | 'resize-left' | 'resize-right' | null;
    left: number;
    width: number;
  } | null>(null);

  // Track currently-dragged task's pixel position for real-time dependency line updates
  const [draggedTaskOverride, setDraggedTaskOverride] = useState<{ taskId: string; left: number; width: number } | null>(null);

  useEffect(() => {
    const previousIdentity = previousControlledScheduleIdentityRef.current;
    previousControlledScheduleIdentityRef.current = controlledScheduleIdentity;

    if (previousIdentity === null || previousIdentity === controlledScheduleIdentity) {
      return;
    }

    previewPositionStore.clear();
    activityPreviewStore.clear();
    activityBlockStore.clear();
    activityDragOwner.set(null);
    activityActivationStore.setActiveKey(null);
    setCascadeOverrides((current) => (current.size === 0 ? current : new Map()));
    setPreviewTasksById((current) => (current.size === 0 ? current : new Map()));
    setDraggedTaskOverride((current) => (current === null ? current : null));
    setDragGuideLines((current) => (current === null ? current : null));
  }, [controlledScheduleIdentity, previewPositionStore, activityPreviewStore, activityBlockStore, activityDragOwner, activityActivationStore]);

  // Validate dependencies when tasks change
  useEffect(() => {
    const result = validateDependencies(tasks);
    setValidationResult(result);
    onValidateDependencies?.(result);
  }, [tasks, onValidateDependencies]);

  useEffect(() => () => {
    if (clearSelectedTaskTimeoutRef.current !== null) {
      window.clearTimeout(clearSelectedTaskTimeoutRef.current);
    }
    previewPositionStore.clear();
    activityPreviewStore.clear();
    activityBlockStore.clear();
    activityDragOwner.set(null);
    activityActivationStore.setActiveKey(null);
  }, [previewPositionStore, activityPreviewStore, activityBlockStore, activityDragOwner, activityActivationStore]);

  /**
   * Callback when tasks are modified.
   * Always receives ONLY the changed tasks as full objects with all properties.
   * Single task = array of 1 element (batch of size 1).
   */
  const handleTaskChange = useCallback((updatedTasks: Task[], durationEdit?: { duration: number; anchor: 'start' | 'end' }) => {
    let updatedTask = updatedTasks[0];
    if (!updatedTask) return;
    const originalTask = normalizedTasks.find(t => t.id === updatedTask.id);
    if (!originalTask) {
      // New task or task not found - pass all tasks as-is
      onTasksChange?.(updatedTasks as TTask[]);
      if (editingTaskId === updatedTask.id) {
        setEditingTaskId(null);
      }
      return;
    }

    if (!originalTask.startDate || !originalTask.endDate || !updatedTask.startDate || !updatedTask.endDate) {
      const start = parseDateOnly(updatedTask.startDate);
      const end = parseDateOnly(updatedTask.endDate);
      const startChanged = Number.isFinite(+start) && +start !== +parseDateOnly(originalTask.startDate);
      const endChanged = Number.isFinite(+end) && +end !== +parseDateOnly(originalTask.endDate);
      const movesOpenStart = startChanged && originalTask.startDate && !originalTask.endDate && !updatedTask.endDate;
      const movesOpenEnd = endChanged && originalTask.endDate && !originalTask.startDate && !updatedTask.startDate;
      if (onScheduleIntent && (movesOpenStart || movesOpenEnd)
        && JSON.stringify(originalTask.dependencies ?? []) !== JSON.stringify(updatedTask.dependencies ?? [])) {
        onTasksChange?.([{ ...updatedTask, startDate: originalTask.startDate, endDate: originalTask.endDate } as TTask]);
        onScheduleIntent({
          type: 'resize_task', taskId: updatedTask.id, anchor: movesOpenStart ? 'end' : 'start',
          date: (movesOpenStart ? start : end).toISOString().slice(0, 10),
        });
        if (editingTaskId === updatedTask.id) setEditingTaskId(null);
        return;
      }
      const updates = (startChanged || endChanged) && !disableConstraints && !onScheduleIntent
        ? universalCascade(updatedTask, start, end, normalizedTasks, businessDays, isCustomWeekend)
        : updatedTasks;
      onTasksChange?.(updates as TTask[]);
      if (editingTaskId === updatedTask.id) setEditingTaskId(null);
      return;
    }

    const origStart = new Date(originalTask.startDate);
    const origEnd = new Date(originalTask.endDate as string);
    const newStart = new Date(updatedTask.startDate as string);
    const newEnd = new Date(updatedTask.endDate as string);
    const datesChanged = origStart.getTime() !== newStart.getTime() || origEnd.getTime() !== newEnd.getTime();
    // START_BLOCK_PRESERVE_DEPENDENCY_CHANGE
    // PURPOSE: Preserve a dependency-column edit before date snapping emits a schedule-only intent.
    // INPUTS: Previous and edited dependency lists plus the controlled scheduling callback.
    // OUTPUTS: Structural edit reaches the host before its schedule intent; dates remain host-owned.
    if (datesChanged && onScheduleIntent && JSON.stringify(originalTask.dependencies ?? []) !== JSON.stringify(updatedTask.dependencies ?? [])) {
      onTasksChange?.([{ ...updatedTask, startDate: originalTask.startDate, endDate: originalTask.endDate } as TTask]);
    }
    // END_BLOCK_PRESERVE_DEPENDENCY_CHANGE
    const isCompositeDetail = datesChanged && tasks.some(task => task.id === updatedTask.parentId && task.composite);
    if (isCompositeDetail) updatedTask = { ...updatedTask, synced: false };

    if (!datesChanged) {
      // Special case: parent progress cascade (multiple tasks, no date changes)
      if (updatedTasks.length > 1) {
        onTasksChange?.(updatedTasks as TTask[]);
        if (editingTaskId === updatedTask.id) {
          setEditingTaskId(null);
        }
        return;
      }

      // Single task without date changes - compute parent progress if needed
      const taskParentId = (updatedTask as any).parentId;
      if (taskParentId) {
        const parentProgress = computeParentProgress(taskParentId, tasks.map(t => t.id === updatedTask.id ? updatedTask : t));
        const parentTask = tasks.find(t => t.id === taskParentId);
        if (parentTask) {
          const updatedParent = { ...parentTask, progress: parentProgress };
          onTasksChange?.([updatedTask, updatedParent] as TTask[]);
        } else {
          onTasksChange?.([updatedTask] as TTask[]);
        }
      } else {
        onTasksChange?.([updatedTask] as TTask[]);
      }
      if (editingTaskId === updatedTask.id) {
        setEditingTaskId(null);
      }
      return;
    }

    // Parent date edits follow the "сохранять длительность" checkbox (taskDateChangeMode):
    // - 'preserve-duration' (checked): the task list rebuilds the range keeping the
    //   duration, so both boundaries shift by the SAME number of project days →
    //   the stage MOVES (term shift), durations intact;
    // - one boundary changed ('free' checkbox or parent bar edge resize):
    //   proportional subtree rescaling via scaleTaskSubtreeDuration (parent stays
    //   a computed wrapper over its children).
    // Deltas MUST be measured in project days (business days in business mode):
    // a duration-preserving shift across a weekend has unequal calendar-day
    // deltas but equal project-day deltas.
    if (datesChanged && isTaskParent(updatedTask.id, tasks)) {
      const projectDayDelta = (from: Date, to: Date): number =>
        businessDays && isCustomWeekend
          ? getBusinessDayOffset(from, to, isCustomWeekend)
          : Math.round((to.getTime() - from.getTime()) / DAY_MS);
      const deltaStart = projectDayDelta(origStart, newStart);
      const deltaEnd = projectDayDelta(origEnd, newEnd);
      const isUniformMove = deltaStart === deltaEnd && deltaStart !== 0;

      if (!isUniformMove) {
        const anchor: 'start' | 'end' = deltaStart === 0 ? 'start' : deltaEnd === 0 ? 'end' : 'start';
        const targetDuration = durationEdit?.duration ?? getTaskDuration(
          anchor === 'start' ? origStart : newStart,
          anchor === 'start' ? newEnd : origEnd,
          businessDays,
          isCustomWeekend
        );

        onScheduleIntent?.({
          type: 'change_duration',
          taskId: updatedTask.id,
          duration: targetDuration,
          anchor: durationEdit?.anchor ?? anchor,
          ...(durationEdit ? { taskType: updatedTask.type ?? 'task' } : {}),
        });

        const scaleResult = scaleTaskSubtreeDuration(updatedTask.id, targetDuration, tasks, {
          anchor,
          businessDays,
          weekendPredicate: isCustomWeekend,
          externalDependencyPolicy: 'cascade-successors',
        });
        onSubtreeScaleResult?.(scaleResult);

        if (!onScheduleIntent && scaleResult.ok && scaleResult.changedTasks.length > 0) {
          onTasksChange?.(scaleResult.changedTasks as TTask[]);
        }
        if (editingTaskId === updatedTask.id) {
          setEditingTaskId(null);
        }
        return;
      }

      // Uniform parent move ("preserve-duration" checkbox / parent bar drag):
      // descendants shift by the parent's real boundary deltas and the parent
      // is re-derived from the shifted children. universalCascade must see the
      // ORIGINAL parent dates to compute those deltas, so the snapshot is
      // passed WITHOUT the moved task substituted in.
      const movedParentCascade = disableConstraints && !originalTask.composite
        ? [updatedTask]
        : universalCascade(updatedTask, newStart, newEnd, normalizedTasks, businessDays, isCustomWeekend);
      if (onScheduleIntent) {
        onScheduleIntent({
          type: 'move_task',
          taskId: updatedTask.id,
          startDate: newStart.toISOString().split('T')[0],
        });
      } else {
        onTasksChange?.(movedParentCascade as TTask[]);
      }
      if (editingTaskId === updatedTask.id) {
        setEditingTaskId(null);
      }
      return;
    }

    // Date edits should behave the same across chart drag and task-list picker:
    // moving a parent shifts its descendants, and parent dates are then re-derived
    // from the shifted children inside universalCascade.
    const sourceTasks = tasks.map((task) => (
      task.id === updatedTask.id ? updatedTask : task
    ));

    const cascadedTasks = disableConstraints
      ? [updatedTask]
      : universalCascade(updatedTask, newStart, newEnd, sourceTasks, businessDays, isCustomWeekend);

    if (durationEdit) {
      if (onScheduleIntent) {
        onScheduleIntent({
          type: 'change_duration',
          taskId: updatedTask.id,
          duration: durationEdit.duration,
          anchor: durationEdit.anchor,
          taskType: updatedTask.type ?? 'task',
          ...(isCompositeDetail ? { localOverride: true } : {}),
        });
      } else {
        onTasksChange?.(cascadedTasks as TTask[]);
      }
    } else if (onScheduleIntent) {
      const startChanged = origStart.getTime() !== newStart.getTime();
      const endChanged = origEnd.getTime() !== newEnd.getTime();
      if (startChanged && endChanged) {
        onScheduleIntent({
          type: 'move_task',
          taskId: updatedTask.id,
          startDate: newStart.toISOString().split('T')[0],
          ...(isCompositeDetail ? { localOverride: true } : {}),
        });
      } else {
        const anchor: 'start' | 'end' = startChanged ? 'end' : 'start';
        onScheduleIntent({
          type: 'resize_task',
          taskId: updatedTask.id,
          anchor,
          date: (startChanged ? newStart : newEnd).toISOString().split('T')[0],
          ...(isCompositeDetail ? { localOverride: true } : {}),
        });
      }
    } else {
      onTasksChange?.(cascadedTasks as TTask[]);
    }
  }, [tasks, normalizedTasks, onTasksChange, onScheduleIntent, disableConstraints, editingTaskId, businessDays, isCustomWeekend, onSubtreeScaleResult]);

  useEffect(() => {
    if (!dependencyCreationDrag) return;

    const handlePointerMove = (event: PointerEvent) => {
      const activeDrag = dependencyCreationRef.current;
      const chartElement = scrollContentRef.current?.querySelector('.gantt-taskArea');
      if (!activeDrag || !(chartElement instanceof HTMLElement)) return;
      const chartRect = chartElement.getBoundingClientRect();
      const hit = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-gantt-dependency-port]');
      const targetElement = hit && chartElement.contains(hit) ? hit : undefined;
      const targetTaskId = targetElement?.getAttribute('data-task-id') ?? undefined;
      const targetSide = targetElement?.getAttribute('data-port-side') as 'left' | 'right' | null;
      const target = targetTaskId && targetSide && targetTaskId !== activeDrag.sourceId
        ? { taskId: targetTaskId, side: targetSide }
        : undefined;
      const current = targetElement
        ? getDependencyPortPoint(targetElement, chartRect)
        : { x: Math.round(event.clientX - chartRect.left), y: Math.round(event.clientY - chartRect.top) };
      const nextDrag = {
        ...activeDrag,
        current,
        target,
        linkType: target ? getVisualDependencyType(activeDrag.sourceSide, target.side) : undefined,
      };
      dependencyCreationRef.current = nextDrag;
      setDependencyCreationDrag(nextDrag);
    };

    const handlePointerUp = () => {
      const activeDrag = dependencyCreationRef.current;
      dependencyCreationRef.current = null;
      setDependencyCreationDrag(null);
      if (!activeDrag?.target || !activeDrag.linkType) return;

      const predecessorId = activeDrag.sourceId;
      const successorId = activeDrag.target.taskId;
      const predecessor = normalizedTasks.find(task => task.id === predecessorId);
      const successor = normalizedTasks.find(task => task.id === successorId);
      if (!predecessor || !successor) return;
      if (!(activeDrag.sourceSide === 'left' ? predecessor.startDate : predecessor.endDate)
        || !(activeDrag.target.side === 'left' ? successor.startDate : successor.endDate)) return;
      if (areTasksHierarchicallyRelated(predecessorId, successorId, normalizedTasks)) {
        setDependencyCreationError('Связи между родителем и потомком запрещены');
        return;
      }
      const nextDependency: TaskDependency = { taskId: predecessorId, type: activeDrag.linkType, lag: 0 };
      if ((successor.dependencies ?? []).some((dependency) => dependency.taskId === predecessorId && dependency.type === nextDependency.type)) return;
      const hypothetical = normalizedTasks.map((task) => task.id === successorId
        ? { ...task, dependencies: [...(task.dependencies ?? []), nextDependency] }
        : task);
      const validation = validateDependencies(hypothetical);
      if (!validation.isValid) {
        setDependencyCreationError(validation.errors.some((error) => error.type === 'constraint')
          ? 'Связи между родителем и потомком запрещены'
          : 'Цикл зависимостей!');
        return;
      }
      const updatedSuccessor = hypothetical.find(task => task.id === successorId)!;
      handleTaskChange([snapTaskToDependency(
        updatedSuccessor, predecessor, nextDependency,
        isTaskParent(successorId, normalizedTasks), businessDays, isCustomWeekend,
      )]);
    };

    const cancelDependencyDrag = () => {
      dependencyCreationRef.current = null;
      setDependencyCreationDrag(null);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') cancelDependencyDrag();
    };

    document.addEventListener('pointermove', handlePointerMove);
    document.addEventListener('pointerup', handlePointerUp);
    document.addEventListener('pointercancel', cancelDependencyDrag);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerup', handlePointerUp);
      document.removeEventListener('pointercancel', cancelDependencyDrag);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [businessDays, dependencyCreationDrag !== null, getDependencyPortPoint, getVisualDependencyType, handleTaskChange, isCustomWeekend, normalizedTasks]);

  const handleDeleteViaBatch = useCallback((taskId: string) => {
    onDeleteTasks?.([taskId]);
  }, [onDeleteTasks]);

  /**
   * Handle task deletion: collect all changed tasks (with cleaned dependencies),
   * emit onTasksChange with them, then emit onDelete for each deleted task ID
   * (original + all descendants) so the consumer can remove all of them.
   * For parent tasks, cascade delete to all children.
   */
  const handleDelete = useCallback((taskId: string) => {
    const toDelete = new Set<string>([taskId]);

    function collectDescendants(parentId: string) {
      const children = getChildren(parentId, tasks);
      children.forEach(child => {
        toDelete.add(child.id);
        collectDescendants(child.id);
      });
    }

    collectDescendants(taskId);

    const changedTasks: Task[] = [];
    tasks.forEach(task => {
      if (toDelete.has(task.id)) return;

      if (task.dependencies && task.dependencies.some(dep => toDelete.has(dep.taskId))) {
        changedTasks.push({
          ...task,
          dependencies: task.dependencies.filter(dep => !toDelete.has(dep.taskId))
        });
      }
    });

    if (changedTasks.length > 0) {
      onTasksChange?.(changedTasks as TTask[]);
    }

    // Call onDelete for each task in the cascade set (original + all descendants)
    // so the consumer removes all of them, not just the root.
    toDelete.forEach(id => onDelete?.(id));
  }, [tasks, onTasksChange, onDelete]);

  /**
   * Handle task reordering.
   *
   * Preferred path: emit a single onReorder callback with the full normalized task array.
   * Backward-compatibility path: if onReorder is not provided, fall back to onTasksChange.
   *
   * This avoids duplicate reorder notifications for consumers that already opted into
   * the dedicated reorder API while preserving legacy consumers that only listen to
   * onTasksChange.
   */
  const handleReorder = useCallback((reorderedTasks: Task[], movedTaskId?: string, inferredParentId?: string) => {
    let updated = reorderedTasks;
    if (movedTaskId) {
      updated = updated.map(t => {
        if (t.id === movedTaskId) {
          return { ...t, parentId: inferredParentId || undefined };
        }
        return t;
      });
    }

    const orderedForCallback = updated.map((task, index) => ({
      ...task,
      sortOrder: index,
    }));
    const normalized = normalizeHierarchyTasks(orderedForCallback, businessDays, isCustomWeekend);
    if (onReorder) {
      onReorder(normalized as unknown as TTask[], movedTaskId, inferredParentId);
      return;
    }

    onTasksChange?.(normalized as unknown as TTask[]);
  }, [onTasksChange, onReorder, businessDays, isCustomWeekend]);

  // Build merged pixel overrides for DependencyLines: dragged task + cascade chain members
  const dependencyOverrides = useMemo(() => {
    if (controlledScheduleChanged) return new Map<string, { left: number; width: number }>();
    const map = new Map(cascadeOverrides);
    if (draggedTaskOverride) {
      map.set(draggedTaskOverride.taskId, {
        left: draggedTaskOverride.left,
        width: draggedTaskOverride.width,
      });
    }
    return map;
  }, [cascadeOverrides, controlledScheduleChanged, draggedTaskOverride]);

  /**
   * Handle real-time cascade progress — updates cascadeOverrides state each RAF
   * so non-dragged chain members re-render with their preview positions.
   * new Map() forces React to detect the state change.
   */
  const handleCascadeProgress = useCallback((
    overrides: Map<string, { left: number; width: number }>,
    previewTasks: Task[] = []
  ) => {
    previewPositionStore.setPositions(overrides);
    const renderedTaskIds = renderedTaskIdsRef.current;
    const renderedOverrides = new Map<string, { left: number; width: number }>();
    for (const [taskId, position] of overrides) {
      if (renderedTaskIds.has(taskId)) {
        renderedOverrides.set(taskId, position);
      }
    }

    setCascadeOverrides((current) => (
      arePositionMapsEqual(current, renderedOverrides) ? current : renderedOverrides
    ));
    setPreviewTasksById((current) => {
      const next = previewTasks.length > 0
        // Keep every preview task for CPM, including virtualized rows. Only
        // pixel overrides are limited to rendered rows below.
        ? new Map(previewTasks.map(task => [task.id, task]))
        : new Map<string, Task>();
      return arePreviewTaskMapsEqual(current, next) ? current : next;
    });
  }, [previewPositionStore]);

  const handlePartialTaskDrag = useCallback((task: Task, date: Date | undefined, preview: boolean) => {
    if (!date) {
      handleCascadeProgress(new Map());
      return;
    }
    const movesStart = !!task.startDate;
    const anchor = movesStart ? 'end' : 'start';
    const localOverride = !!task.parentId && compositeParentsById.has(task.parentId);
    const targetDate = movesStart && !onScheduleIntent
      ? clampTaskRangeForIncomingFS(task, date, parseDateOnly(undefined), normalizedTasks, businessDays, isCustomWeekend).start
      : date;
    if (!preview && onScheduleIntent) {
      onScheduleIntent({
        type: 'resize_task', taskId: task.id, anchor, date: targetDate.toISOString().slice(0, 10),
        ...(localOverride && { localOverride: true }),
      });
      return;
    }
    const { changedTasks } = resizeTaskWithCascade(task.id, anchor, targetDate, normalizedTasks, {
      businessDays,
      weekendPredicate: isCustomWeekend,
      skipCascade: disableConstraints || (preview && normalizedTasks.length >= 1000),
    });
    if (preview) handleCascadeProgress(new Map(), changedTasks);
    else onTasksChange?.((localOverride
      ? changedTasks.map(changed => changed.id === task.id ? { ...changed, synced: false } : changed)
      : changedTasks) as TTask[]);
  }, [normalizedTasks, handleCascadeProgress, disableConstraints, businessDays, isCustomWeekend, onScheduleIntent, onTasksChange, compositeParentsById]);

  const previewVisibleTasks = useMemo(() => {
    if (controlledScheduleChanged || previewTasksById.size === 0) return visibleTasks;
    return visibleTasks.map(task => previewTasksById.get(task.id) ?? task);
  }, [controlledScheduleChanged, visibleTasks, previewTasksById]);

  const visibleTaskIndexMap = useMemo(
    () => new Map(visibleTasks.map((task, index) => [task.id, index])),
    [visibleTasks]
  );

  const forcedRenderedTaskIds = useMemo(() => new Set(
    [draggedTaskOverride?.taskId, partialDragTaskId, dependencyCreationDrag?.sourceId].filter((id): id is string => !!id),
  ), [draggedTaskOverride?.taskId, partialDragTaskId, dependencyCreationDrag?.sourceId]);

  // Горизонтальное окно рендера в координатах полосы графика: видимая часть плюс
  // запас. Пока ширина области неизвестна (скрытый график, SSR) — не отсекаем
  // ничего, чтобы не терять строки/сетку до первого замера.
  // Обе оси обязательны: иначе вертикальный скачок монтирует все работы новых
  // строк, в том числе сотни полос далеко за горизонтальной границей экрана.
  const horizontalWindow = useMemo(() => {
    const width = scrollViewport.viewportWidth;
    if (width <= 0) return undefined;
    const left = scrollViewport.chartScrollLeft;
    return {
      startPx: Math.max(0, left - HORIZONTAL_WINDOW_OVERSCAN_PX),
      endPx: left + width + HORIZONTAL_WINDOW_OVERSCAN_PX,
    };
  }, [scrollViewport.chartScrollLeft, scrollViewport.viewportWidth]);

  const visibleTaskWindowIndices = useMemo(() => {
    const totalTasks = visibleTasks.length;
    if (totalTasks === 0) {
      return [] as number[];
    }

    if (forceFullRenderForPrint) {
      return Array.from({ length: totalTasks }, (_, index) => index);
    }

    if (scrollViewport.viewportHeight <= 0) {
      return Array.from({ length: totalTasks }, (_, index) => index);
    }

    let low = 0;
    let high = totalTasks;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (compositeRowLayout.tops[middle] + compositeRowLayout.heights[middle] < scrollViewport.scrollTop) low = middle + 1;
      else high = middle;
    }
    const first = Math.min(low, totalTasks - 1);
    const viewportBottom = scrollViewport.scrollTop + scrollViewport.viewportHeight;
    low = first;
    high = totalTasks;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (compositeRowLayout.tops[middle] < viewportBottom) low = middle + 1;
      else high = middle;
    }
    const last = Math.min(low, totalTasks - 1);
    const rangeStart = Math.max(0, first - TASK_ROW_OVERSCAN);
    const rangeEnd = Math.min(totalTasks - 1, last + TASK_ROW_OVERSCAN);
    const indices = new Set<number>();

    for (let index = rangeStart; index <= rangeEnd; index += 1) {
      indices.add(index);
    }

    for (const taskId of forcedRenderedTaskIds) {
      const index = visibleTaskIndexMap.get(taskId);
      if (index !== undefined) {
        indices.add(index);
      }
    }

    return Array.from(indices).sort((left, right) => left - right);
  }, [compositeRowLayout, forceFullRenderForPrint, forcedRenderedTaskIds, scrollViewport.scrollTop, scrollViewport.viewportHeight, visibleTaskIndexMap, visibleTasks.length]);

  const visiblePlanFactDateIndices = useMemo(() => {
    if (forceFullRenderForPrint) {
      return undefined;
    }

    if (!isPlanFactMode || dateRange.length === 0) {
      return undefined;
    }

    const window = planFactDateWindow;

    return Array.from(
      { length: window.end - window.start + 1 },
      (_, index) => window.start + index
    );
  }, [dateRange.length, forceFullRenderForPrint, isPlanFactMode, planFactDateWindow]);

  const renderedChartTasks = useMemo(
    () =>
      visibleTaskWindowIndices
        .map((index) => {
          const task = previewVisibleTasks[index];
          return task ? { index, task } : null;
        })
        .filter((entry): entry is { index: number; task: Task } => entry !== null),
    [previewVisibleTasks, visibleTaskWindowIndices]
  );

  const renderedDependencyTasks = useMemo(
    () => renderedChartTasks.map(({ task }) => task),
    [renderedChartTasks]
  );
  renderedTaskIdsRef.current = useMemo(
    () => new Set(renderedChartTasks.map(({ task }) => task.id)),
    [renderedChartTasks]
  );

  /**
   * Handle cascade completion — emit all changed tasks.
   * Parent tasks are computed from children - don't send them in batch.
   */
  const handleCascade = useCallback((cascadedTasks: Task[]) => {
    // With the intent API, the drag hook already emitted the one semantic
    // operation. The materialized cascade is preview/result data only.
    if (!onScheduleIntent) {
      onTasksChange?.(cascadedTasks as TTask[]);
    }
  }, [onScheduleIntent, onTasksChange]);

  /**
   * Handle task selection from TaskList or TaskRow
   */
  const handleTaskSelect = useCallback((taskId: string | null) => {
    setSelectedTaskId(taskId);
  }, []);

  const hoveredRowElementsRef = useRef<HTMLElement[]>([]);

  const clearHoveredRows = useCallback(() => {
    for (const element of hoveredRowElementsRef.current) {
      element.classList.remove('gantt-tl-row-hovered', 'gantt-tr-row-hovered', 'gantt-mx-row-hovered', 'gantt-pf-row-hovered');
    }
    hoveredRowElementsRef.current = [];
  }, []);

  const applyHoveredRows = useCallback((taskId: string) => {
    const root = scrollContentRef.current;
    if (!root) return;

    clearHoveredRows();
    const nextHoveredRows = Array.from(
      root.querySelectorAll<HTMLElement>('[data-gantt-task-row-id]')
    ).filter((element) => element.dataset.ganttTaskRowId === taskId);

    for (const element of nextHoveredRows) {
      if (element.classList.contains('gantt-tl-row') || element.hasAttribute('data-gantt-row-hover-host')) {
        element.classList.add('gantt-tl-row-hovered');
      }
      if (element.classList.contains('gantt-tr-row')) {
        element.classList.add('gantt-tr-row-hovered');
      }
      if (element.classList.contains('gantt-mx-row')) {
        element.classList.add('gantt-mx-row-hovered');
      }
      if (element.classList.contains('gantt-pf-row')) {
        element.classList.add('gantt-pf-row-hovered');
      }
    }

    hoveredRowElementsRef.current = nextHoveredRows;
  }, [clearHoveredRows]);

  const handleSharedRowHover = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    const row = target.closest<HTMLElement>('[data-gantt-task-row-id]');
    const taskId = row?.dataset.ganttTaskRowId;
    if (!taskId) return;

    if (hoveredRowElementsRef.current.some((element) => element.dataset.ganttTaskRowId === taskId)) {
      return;
    }

    applyHoveredRows(taskId);
  }, [applyHoveredRows]);

  // Hierarchy callbacks
  // Use external onToggleCollapse if provided (controlled mode), otherwise use internal handler
  const handleInternalToggleCollapse = useCallback((parentId: string) => {
    if (compositeParentsById.has(parentId)) {
      setExpandedCompositeIds(prev => {
        const next = new Set(prev);
        if (next.has(parentId)) next.delete(parentId);
        else next.add(parentId);
        return next;
      });
      return;
    }
    setInternalCollapsedParentIds(prev => {
      const next = new Set(prev);
      if (next.has(parentId)) {
        next.delete(parentId);
      } else {
        next.add(parentId);
      }
      return next;
    });
  }, [compositeParentsById]);
  const handleToggleCollapse = externalOnToggleCollapse ?? handleInternalToggleCollapse;
  const lastCompositeBarToggleRef = useRef<{ id: string; time: number; source: string } | null>(null);
  const handleCompositeBarToggle = (taskId: string, source: 'release' | 'click' | 'keyboard') => {
    const now = Date.now();
    if (source === 'click' && lastCompositeBarToggleRef.current?.source === 'release'
      && lastCompositeBarToggleRef.current.id === taskId
      && now - lastCompositeBarToggleRef.current.time < 150) return;
    lastCompositeBarToggleRef.current = { id: taskId, time: now, source };
    handleToggleCollapse(taskId);
  };

  // Get all parent task IDs (tasks that have children)
  const allParentIds = useMemo(() => {
    const taskIds = new Set(normalizedTasks.map((task) => task.id));
    return new Set(normalizedTasks
      .map((task) => task.parentId)
      .filter((parentId): parentId is string => Boolean(parentId && taskIds.has(parentId))));
  }, [normalizedTasks]);

  const handleCollapseAll = useCallback(() => {
    if (externalCollapsedParentIds) return; // Don't modify external state
    setInternalCollapsedParentIds(allParentIds);
    setExpandedCompositeIds(new Set());
  }, [allParentIds, externalCollapsedParentIds]);

  const handleExpandAll = useCallback(() => {
    if (externalCollapsedParentIds) return; // Don't modify external state
    setInternalCollapsedParentIds(new Set());
    setExpandedCompositeIds(new Set(normalizedTasks.filter(task => task.composite).map(task => task.id)));
  }, [externalCollapsedParentIds, normalizedTasks]);

  const exportToPdf = useCallback(async (options?: ExportToPdfOptions) => {
    const sourceContainer = containerRef.current;

    if (!sourceContainer || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    const includeTaskList = options?.includeTaskList ?? showTaskList;
    const includeChart = options?.includeChart ?? showChart;

    if (!includeTaskList && !includeChart) {
      return;
    }

    const shouldForceFullRender = !isTableMatrixMode;

    try {
      if (shouldForceFullRender) {
        setForceFullRenderForPrint(true);
        await waitForNextPaint(window);
      }

      const sourceContent = scrollContentRef.current;
      if (!sourceContent) {
        return;
      }

      const printContent = sourceContent.cloneNode(true) as HTMLDivElement;
      const taskListClone = printContent.querySelector('.gantt-tl-overlay') as HTMLDivElement | null;
      const chartClone = printContent.querySelector('.gantt-chartSurface') as HTMLDivElement | null;

      if (includeTaskList) {
        taskListClone?.classList.remove('gantt-tl-hidden', 'gantt-tl-overlay-shadowed');
      } else {
        taskListClone?.remove();
      }

      if (includeChart) {
        chartClone?.classList.remove('gantt-chart-hidden');
        if (chartClone) chartClone.style.display = '';
      } else {
        chartClone?.remove();
      }

      await printGanttChart({
        sourceDocument: document,
        sourceContainer,
        printContent,
        header: options?.header,
        documentTitle: options?.documentTitle,
        title: options?.title,
        fileName: options?.fileName,
        orientation: options?.orientation,
      });
    } finally {
      if (shouldForceFullRender) {
        setForceFullRenderForPrint(false);
      }
    }
  }, [isTableMatrixMode, showTaskList, showChart]);

  // Expose collapse/expand methods via ref (must be after handlers are defined)
  useImperativeHandle(
    ref,
    () => ({
      scrollToToday,
      scrollToTask,
      scrollToRow,
      collapseAll: handleCollapseAll,
      expandAll: handleExpandAll,
      exportToPdf,
    }),
    [scrollToToday, scrollToTask, scrollToRow, handleCollapseAll, handleExpandAll, exportToPdf]
  );

  /**
   * Calculate the depth of a task in the hierarchy.
   * Root tasks have depth 0, their children have depth 1, etc.
   */
  function getTaskDepth(taskId: string, tasks: Task[]): number {
    let depth = 0;
    let current: Task | undefined = tasks.find(t => t.id === taskId);
    while (current) {
      if (!current.parentId) break;
      depth++;
      const parentId: string = current.parentId;
      current = tasks.find(t => t.id === parentId);
    }
    return depth;
  }

  const handlePromoteTask = useCallback((taskId: string) => {
    // If consumer provided custom callback, use it
    if (onPromoteTask) {
      onPromoteTask(taskId);
      return;
    }

    // Default internal logic
    const taskToPromote = tasks.find(t => t.id === taskId);
    if (!taskToPromote || !taskToPromote.parentId) {
      return;
    }

    // Calculate current depth and determine new parent for single-level promotion
    const depth = getTaskDepth(taskId, tasks);
    const grandparentId = depth > 1
      ? tasks.find(t => t.id === taskToPromote.parentId)?.parentId
      : undefined;

    const currentParentId = taskToPromote.parentId;
    const siblings = tasks.filter(t => t.parentId === currentParentId);

    const promotedTask = { ...taskToPromote, parentId: grandparentId };

    if (siblings.length <= 1) {
      onTasksChange?.([promotedTask] as TTask[]);
      return;
    }

    // Reorder: place after last sibling of the old parent group
    const lastSiblingIndex = tasks
      .map((t, i) => ({ task: t, index: i }))
      .filter(({ task }) => task.parentId === currentParentId)
      .sort((a, b) => b.index - a.index)[0];

    if (!lastSiblingIndex) {
      onTasksChange?.([promotedTask] as TTask[]);
      return;
    }

    const tasksWithoutPromoted = tasks.filter(t => t.id !== taskId);
    const insertIndex = lastSiblingIndex.index;
    const reorderedTasks = normalizeHierarchyTasks([
      ...tasksWithoutPromoted.slice(0, insertIndex),
      promotedTask,
      ...tasksWithoutPromoted.slice(insertIndex)
    ], businessDays, isCustomWeekend);

    onTasksChange?.(reorderedTasks as TTask[]);
  }, [tasks, onTasksChange, onPromoteTask, businessDays, isCustomWeekend]);

  const handleDemoteTask = useCallback((taskId: string, newParentId: string) => {
    // If consumer provided custom callback, use it
    if (onDemoteTask) {
      onDemoteTask(taskId, newParentId);
      return;
    }

    // Default internal logic
    const wouldCreateCircular = (targetId: string, parentId: string, tasks: Task[]): boolean => {
      if (targetId === parentId) return true;

      const descendants = new Set<string>();
      function collect(id: string) {
        const children = getChildren(id, tasks);
        children.forEach(child => {
          descendants.add(child.id);
          collect(child.id);
        });
      }
      collect(targetId);
      return descendants.has(parentId);
    };

    if (wouldCreateCircular(taskId, newParentId, tasks)) {
      return;
    }

    let updatedTasks = removeDependenciesBetweenTasks(taskId, newParentId, tasks);

    const demotedTask = updatedTasks.find(t => t.id === taskId);
    if (!demotedTask) return;

    // If task was a parent (had children), save computed dates as its own dates
    // These become the task's "own" dates after demotion
    const wasParent = getChildren(taskId, tasks).length > 0;
    let taskDates = { startDate: demotedTask.startDate, endDate: demotedTask.endDate };

    if (wasParent) {
      const computedDates = computeParentDates(taskId, tasks);
      taskDates = {
        startDate: Number.isFinite(+computedDates.startDate) ? computedDates.startDate.toISOString().slice(0, 10) : undefined,
        endDate: Number.isFinite(+computedDates.endDate) ? computedDates.endDate.toISOString().slice(0, 10) : undefined
      };
    }

    const updatedDemotedTask = {
      ...demotedTask,
      parentId: newParentId,
      startDate: taskDates.startDate,
      endDate: taskDates.endDate
    };

    // Only send the demoted task - parent dates are computed from children
    onTasksChange?.([updatedDemotedTask] as TTask[]);
  }, [tasks, onTasksChange, onDemoteTask]);

  const handleUngroupTask = useCallback((taskId: string) => {
    if (onUngroupTask) {
      onUngroupTask(taskId);
      return;
    }

    const parentTask = tasks.find(task => task.id === taskId);
    if (!parentTask) return;

    const hasDirectChildren = tasks.some(task => task.parentId === taskId);
    if (!hasDirectChildren) return;

    const changedTasks: Task[] = [];

    for (const task of tasks) {
      const nextParentId = task.parentId === taskId ? parentTask.parentId : task.parentId;
      const nextDependencies = task.dependencies?.filter(dep => dep.taskId !== taskId);

      if (nextParentId !== task.parentId || nextDependencies?.length !== task.dependencies?.length) {
        changedTasks.push({
          ...task,
          parentId: nextParentId,
          dependencies: nextDependencies,
        });
      }
    }

    if (changedTasks.length > 0) {
      onTasksChange?.(changedTasks as TTask[]);
    }
  }, [tasks, onTasksChange, onUngroupTask]);

  // Pan (grab-scroll) on empty grid area
  const panStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    scrollX: number;
    scrollY: number;
    currentX: number;
    currentY: number;
    frameId: number | null;
    suppressed: boolean;
  } | null>(null);

  // Клик по SVG-связи должен дойти до её обработчика: цель click — ближайший
  // общий предок целей mousedown/mouseup. Если на mousedown уже глушить
  // pointer-events, mouseup таргетится мимо слоя связей и click до линии не
  // доходит. Подавление включается только на реальном движении (порог ниже),
  // поэтому простой клик остаётся кликом, а пан гасит слои как раньше.
  const PAN_SUPPRESS_PX = 3;

  const handlePanStart = useCallback((e: React.MouseEvent) => {
    // Only pan on left click, skip if clicking on a task bar, input, or task list
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    // Клик мимо активной полосы работы снимает активацию (полоса тащится только активной).
    if (!target.closest('.gantt-tr-activityBar')) {
      activityActivationStore.setActiveKey(null);
    }
    if (target.closest('[data-taskbar]')) return;
    if (target.closest('input, button, textarea, [contenteditable]')) return;
    if (target.closest('.gantt-tl-overlay, .gantt-pf-body [data-sg]')) return;

    const container = scrollContainerRef.current;
    if (!container) return;

    panStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      scrollX: container.scrollLeft,
      scrollY: container.scrollTop,
      currentX: e.clientX,
      currentY: e.clientY,
      frameId: null,
      suppressed: false,
    };
    // Blur any focused input so onBlur save handlers fire before pan starts
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    container.style.cursor = 'grabbing';
    e.preventDefault();
  }, [activityActivationStore]);

  useEffect(() => {
    const flushPanMove = () => {
      const pan = panStateRef.current;
      if (!pan?.active) return;
      pan.frameId = null;

      const container = scrollContainerRef.current;
      if (!container) return;

      const maxScrollLeft = Math.max(0, container.scrollWidth - container.clientWidth);
      const maxScrollTop = Math.max(0, container.scrollHeight - container.clientHeight);
      const nextScrollLeft = clampScrollValue(pan.scrollX - (pan.currentX - pan.startX), maxScrollLeft);
      const nextScrollTop = clampScrollValue(pan.scrollY - (pan.currentY - pan.startY), maxScrollTop);

      if (Math.abs(container.scrollLeft - nextScrollLeft) > 0.5) {
        container.scrollLeft = nextScrollLeft;
      }
      if (Math.abs(container.scrollTop - nextScrollTop) > 0.5) {
        container.scrollTop = nextScrollTop;
      }
    };

    const handlePanMove = (e: MouseEvent) => {
      const pan = panStateRef.current;
      if (!pan?.active) return;
      pan.currentX = e.clientX;
      pan.currentY = e.clientY;
      // PAN_COST: пока пан реально едет, курсор скользит по холсту. Hit-test
      // SVG-связей и hover полос на каждый mousemove съедает кадр — интерактивные
      // слои гасятся атрибутом (см. CSS [data-panning]) только после того, как
      // движение превысило порог клика.
      if (!pan.suppressed &&
          Math.abs(pan.currentX - pan.startX) + Math.abs(pan.currentY - pan.startY) >= PAN_SUPPRESS_PX) {
        pan.suppressed = true;
        scrollContainerRef.current?.setAttribute('data-panning', 'true');
      }
      if (pan.frameId !== null) return;
      pan.frameId = window.requestAnimationFrame(flushPanMove);
    };

    const handlePanEnd = () => {
      const pan = panStateRef.current;
      if (!pan?.active) return;
      if (pan.frameId !== null) {
        window.cancelAnimationFrame(pan.frameId);
      }
      panStateRef.current = null;
      const container = scrollContainerRef.current;
      if (container) {
        container.removeAttribute('data-panning');
        container.style.cursor = '';
      }
    };

    window.addEventListener('mousemove', handlePanMove);
    window.addEventListener('mouseup', handlePanEnd);
    return () => {
      window.removeEventListener('mousemove', handlePanMove);
      window.removeEventListener('mouseup', handlePanEnd);
    };
  }, []);

  // START_BLOCK_SIMPLEGRID_TASK_UPDATES
  const handleUnscheduledDateChange = useCallback((task: Task, field: 'startDate' | 'endDate') => {
    handleTaskChange([completePlanningRange(task, field, businessDays, isCustomWeekend)]);
  }, [handleTaskChange, businessDays, isCustomWeekend]);
  // Direct grid batches belong to the host before any local scheduling or progress cascade.
  const [simpleGridError, setSimpleGridError] = useState('');
  const dismissSimpleGridError = useCallback(() => setSimpleGridError(''), []);
  const handleGridPasteOverflow = useCallback(() => {
    setSimpleGridError('Вставка выходит за пределы существующих задач');
  }, []);
  const getGridScrollContainer = useCallback(() => scrollContainerRef.current, []);
  const revealGridRow = useCallback((index: number) => {
    const container = scrollContainerRef.current;
    const top = compositeRowLayout.tops[index];
    if (!container || top === undefined || container.clientHeight <= timelineHeaderHeight) return;
    const bottom = top + compositeRowLayout.heights[index];
    const viewportHeight = container.clientHeight - timelineHeaderHeight;
    if (top < container.scrollTop) container.scrollTop = top;
    else if (bottom > container.scrollTop + viewportHeight) container.scrollTop = bottom - viewportHeight;
  }, [compositeRowLayout, timelineHeaderHeight]);
  const revealPlanFactCell = useCallback((taskIndex: number, dateIndex: number) => {
    revealGridRow(taskIndex);
    const container = scrollContainerRef.current;
    if (!container || !container.clientWidth) return;
    const taskList = container.querySelector<HTMLElement>('.gantt-simple-grid');
    const panelWidth = showTaskList ? taskList?.offsetWidth ?? taskListWidth : 0;
    const pinned = container.clientWidth - panelWidth >= Math.max(96, dayWidth * 2);
    const left = panelWidth + dateIndex * dayWidth;
    const right = left + dayWidth;
    const visibleLeft = container.scrollLeft + (pinned ? panelWidth : 0);
    if (left < visibleLeft) container.scrollLeft = left - (pinned ? panelWidth : 0);
    else if (right > container.scrollLeft + container.clientWidth) container.scrollLeft = right - container.clientWidth;
  }, [dayWidth, revealGridRow, showTaskList, taskListWidth]);
  const handleSimpleGridChange = useCallback((nextVisible: Task[], editedColumnId?: string) => {
    const reject = (message: string) => {
      setSimpleGridError(message);
      return false;
    };
    if (nextVisible.length !== visibleTasks.length || nextVisible.some((task, index) => task.id !== visibleTasks[index]?.id)) {
      return reject('Список задач изменился. Повторите действие с текущими строками');
    }
    const dateKey = (value?: string | Date) => value instanceof Date ? value.toISOString().slice(0, 10) : value?.slice(0, 10) ?? '';
    const editedDate = editedColumnId === 'startDate' || editedColumnId === 'endDate' ? editedColumnId : undefined;
    const edits = nextVisible.flatMap((row, index) => {
      const original = visibleTasks[index];
      if (row === original) return [];
      const task = editedDate && row.fixedStartDate === original.fixedStartDate && row.fixedEndDate === original.fixedEndDate
        ? completePlanningRange(row, editedDate, businessDays, isCustomWeekend)
        : row;
      const { startDate, endDate, progress: taskProgress, type, dependencies: _dependencies, ...values } = task;
      const starts = dateKey(original.startDate) !== dateKey(startDate);
      const ends = dateKey(original.endDate) !== dateKey(endDate);
      const fields = Object.entries(values).filter(([key, value]) => Reflect.get(original, key) !== value);
      const progress = (original.progress ?? 0) !== (taskProgress ?? 0);
      const kind = (original.type ?? 'task') !== (type ?? 'task');
      if (!(starts || ends || fields.length || progress || kind)) return [];
      const editedTask = task.type === 'milestone' && starts !== ends
        ? { ...task, startDate: starts ? task.startDate : task.endDate, endDate: starts ? task.startDate : task.endDate }
        : task;
      return [{ task: editedTask, original, starts, ends, fields, progress, kind }];
    });
    if (!edits.length) return false;
    const [onlyEdit] = edits;
    if (edits.length === 1 && (editedColumnId === 'startDate' || editedColumnId === 'endDate')
      && onlyEdit.fields.some(([key]) => key === 'fixedStartDate' || key === 'fixedEndDate')) {
      setSimpleGridError('');
      onTasksChange?.([onlyEdit.task as TTask]);
      return true;
    }
    const dateEdits = edits.filter(edit => edit.starts || edit.ends || edit.kind);
    if (dateEdits.some(({ task }) => task.startDate && task.endDate && dateKey(task.startDate) > dateKey(task.endDate))) {
      return reject('Начало задачи не может быть позже окончания');
    }
    if (dateEdits.some(({ task }) => task.type === 'milestone' && dateKey(task.startDate) !== dateKey(task.endDate))) {
      return reject('Для вехи начало и окончание должны совпадать');
    }
    const batch = edits.length > 1 || (!editedColumnId && (
      Number(onlyEdit.starts) + Number(onlyEdit.ends) + Number(onlyEdit.progress) + Number(onlyEdit.kind) + onlyEdit.fields.length > 1
    ));
    const customEdit = onTaskListBatchEdit && !batch && additionalColumns?.some(({ id, rowEditor, textEditor }) =>
      (rowEditor && editedColumnId === id) || (textEditor
        && textEditor.getValue(onlyEdit.original as TTask) !== textEditor.getValue(onlyEdit.task as TTask)));
    if ((batch || customEdit) && onTaskListBatchEdit) {
      if (dateEdits.some(({ task }) => isTaskParent(task.id, normalizedTasks))) {
        return reject('Пакетное изменение дат родительских задач недоступно');
      }
      setSimpleGridError('');
      void Promise.resolve().then(() => onTaskListBatchEdit(edits.map(({ original, task }) => {
        const row = { previous: original as TTask, task: task as TTask };
        if (editedColumnId !== 'duration') return row;
        const duration = task.startDate && task.endDate
          ? task.type === 'milestone' ? 0 : getTaskDuration(task.startDate, task.endDate, businessDays, isCustomWeekend)
          : task.durationDays;
        if (duration === undefined) return row;
        return { ...row, durationIntent: {
          type: 'change_duration', taskId: task.id, duration,
          anchor: original.endDate && !original.startDate ? 'end' : 'start', taskType: task.type ?? 'task',
        } };
      }))).catch((error: unknown) => {
        setSimpleGridError(error instanceof Error ? error.message : 'Не удалось сохранить пакетное изменение');
      });
      return true;
    }
    if (onScheduleIntent && dateEdits.some(({ task }) => !!task.startDate && !!task.endDate)) {
      const [edit] = dateEdits;
      if (edits.length > 1 || edit.fields.length || edit.progress || (!editedColumnId && edit.starts && edit.ends)) {
        return reject('Пакетное изменение дат в управляемом режиме недоступно');
      }
    }
    if (edits.length > 1 && dateEdits.some(({ task }) => isTaskParent(task.id, normalizedTasks))) {
      return reject('Пакетное изменение дат родительских задач недоступно');
    }
    setSimpleGridError('');
    if (edits.length === 1 && edits[0].task.startDate && edits[0].task.endDate && (editedColumnId === 'duration' || (edits[0].kind && !editedDate))) {
      const { task, original, starts, ends } = edits[0];
      const duration = task.type === 'milestone' ? 0 : getTaskDuration(task.startDate, task.endDate, businessDays, isCustomWeekend);
      const anchor = original.startDate ? 'start' : 'end';
      if (onScheduleIntent && ((!starts && !ends) || !original.startDate || !original.endDate)) {
        onScheduleIntent({ type: 'change_duration', taskId: task.id, duration, anchor, taskType: task.type ?? 'task' });
      } else {
        handleTaskChange([task], { duration, anchor });
      }
      return true;
    }
    if (edits.length === 1 && (dateEdits.length || !edits[0].progress)) {
      handleTaskChange([edits[0].task]);
      return true;
    }
    if (edits.length === 1) {
      handleTaskChange(cascadeTaskProgress(edits[0].task, normalizedTasks));
      return true;
    }
    const byId = new Map(edits.map(edit => [edit.task.id, edit]));
    let snapshot: Task[] = normalizedTasks.map(task => {
      const edit = byId.get(task.id);
      if (!edit || (!edit.fields.length && !edit.kind)) return task;
      return { ...task, ...Object.fromEntries(edit.fields), ...(edit.kind && { type: edit.task.type }) };
    });
    const apply = (updates: Task[]) => {
      const updatesById = new Map(updates.map(task => [task.id, task]));
      snapshot = snapshot.map(task => updatesById.get(task.id) ?? task);
    };
    for (const { task: edit } of dateEdits) {
      const current = snapshot.find(task => task.id === edit.id)!;
      const updated = { ...current, startDate: edit.startDate, endDate: edit.endDate };
      apply(disableConstraints ? [updated] : universalCascade(
        updated, parseUTCDate(updated.startDate), parseUTCDate(updated.endDate),
        snapshot.map(task => task.id === updated.id ? updated : task), businessDays, isCustomWeekend
      ));
    }
    for (const { task: edit, progress } of edits) {
      if (!progress) continue;
      const current = snapshot.find(task => task.id === edit.id)!;
      apply(cascadeTaskProgress({ ...current, progress: edit.progress }, snapshot));
    }
    const updates = snapshot.filter((task, index) => task !== normalizedTasks[index]
      && JSON.stringify(task) !== JSON.stringify(normalizedTasks[index]));
    if (updates.length) onTasksChange?.(updates as TTask[]);
    return updates.length > 0;
  }, [visibleTasks, normalizedTasks, additionalColumns, onScheduleIntent, onTaskListBatchEdit, onTasksChange, handleTaskChange, disableConstraints, businessDays, isCustomWeekend]);
  // END_BLOCK_SIMPLEGRID_TASK_UPDATES

  return (
    <BarContrastContext.Provider value={barContrast}>
    <div
      ref={containerRef}
      className={isTableMatrixMode ? 'gantt-container gantt-container-tableMatrix' : isPlanFactMode ? 'gantt-container gantt-container-planFact' : 'gantt-container'}
    >
      <div
        ref={scrollContainerRef}
        className="gantt-scrollContainer"
        style={{ height: containerHeight ?? 'auto', cursor: 'grab' }}
        onMouseDown={handlePanStart}
      >
        {/* Content wrapper - enables TaskList to scroll with chart horizontally */}
        <div
          ref={scrollContentRef}
          className="gantt-scrollContent"
          onMouseOver={handleSharedRowHover}
          onMouseLeave={clearHoveredRows}
        >
          {/* TaskList - sticky left, scrolls with content horizontally */}
          <SimpleGridTaskList
            tasks={visibleTasks}
            allTasks={normalizedTasks}
            rowHeight={effectiveRowHeight}
            rowHeights={compositeRowLayout.heights}
            headerHeight={headerHeight}
            width={taskListWidth}
            show={showTaskList}
            hasRightShadow={taskListHasRightShadow}
            collapsed={collapsedParentIds}
            onToggleCollapse={handleToggleCollapse}
            onChange={handleSimpleGridChange}
            externalUndoRedo={!!onTaskListBatchEdit}
            onPasteOverflow={handleGridPasteOverflow}
            onCellPaste={onTaskListPaste}
            nameReadOnly={disableTaskNameEditing || !onTasksChange}
            readOnly={!onTasksChange && !onScheduleIntent}
            hiddenColumns={hiddenTaskListColumns}
            onHiddenColumnsChange={onHiddenTaskListColumnsChange}
            columnWidths={taskListColumnWidths}
            onColumnWidthsChange={onTaskListColumnWidthsChange}
            additionalColumns={additionalColumns}
            error={simpleGridError}
            onDismissError={dismissSimpleGridError}
            onTaskSelect={handleTaskSelect}
            selectedTaskId={selectedTaskId}
            enableTaskMultiSelect={enableTaskMultiSelect}
            selectedTaskIds={selectedTaskIds}
            onSelectedTaskIdsChange={onSelectedTaskIdsChange}
            onTaskEdit={onTasksChange ? handleTaskChange : undefined}
            onFixedDateChange={onTasksChange}
            onReorder={onReorder || onTasksChange ? handleReorder : undefined}
            disableReorder={disableTaskDrag || disableTaskListReorder || (filterMode === 'hide' && !!taskFilter) || criticalPathMode === 'hide'}
            onAdd={onAdd as ((task: Task) => void) | undefined}
            enableAddTask={enableAddTask}
            addTaskLabel={addTaskLabel}
            onInsertAfter={onInsertAfter as ((taskId: string, task: Task) => void) | undefined}
            onDelete={onDelete ? handleDelete : onDeleteTasks ? handleDeleteViaBatch : undefined}
            onDeleteTasks={onDeleteTasks}
            onPromote={onPromoteTask ?? (onTasksChange ? handlePromoteTask : undefined)}
            onDemote={onDemoteTask ?? (onTasksChange ? handleDemoteTask : undefined)}
            onUngroup={onUngroupTask ?? (onTasksChange ? handleUngroupTask : undefined)}
            defaultTaskDurationDays={defaultTaskDurationDays}
            menuCommands={taskListMenuCommands}
            renderActions={renderTaskListActions}
            renderMenu={renderTaskListMenu}
            showTaskDatePins={showTaskDatePins}
            renderTaskDateAction={renderTaskDateAction}
            hideActions={hideTaskListRowActions}
            getRowClassName={getTaskListRowClassName}
            dateChangeMode={taskDateChangeMode}
            onDateChangeModeChange={handleTaskDateChangeMode}
            selectedChip={selectedChip}
            onSelectedChipChange={setSelectedChip}
            onScrollToTask={showChartSurface ? scrollToTask : handleTaskSelect}
            businessDays={businessDays}
            isWeekend={isCustomWeekend}
            highlightedTaskIds={taskListHighlightedTaskIds}
            fillParentRows={shouldFillParentRowsInTaskList}
            disableDependencyEditing={disableDependencyEditing}
            getTaskListNamePrefixIcon={getTaskListNamePrefixIcon}
            printDependencyLabels={printDependencyLabels || forceFullRenderForPrint}
            rowContentLines={resolvedRowContentLines}
            bodyMinHeight={tableBodyMinHeight}
            skeletonRowCount={skeletonRowCount}
            visibleRowIndices={visibleTaskWindowIndices}
            selectionScope={planFactSelectionScope}
            onRevealRow={revealGridRow}
            getRowScrollContainer={getGridScrollContainer}
          />

          {/* Chart area */}
          <div
            className={showChartSurface ? 'gantt-chartSurface' : 'gantt-chartSurface gantt-chart-hidden'}
            style={{
              minWidth: isTableMatrixMode
                ? (matrixWidth !== undefined ? `${matrixWidth}px` : undefined)
                : isPlanFactMode
                  ? `${renderGridWidth}px`
                : `${renderGridWidth}px`,
              width: isTableMatrixMode
                ? (matrixWidth !== undefined ? `${matrixWidth}px` : 'max-content')
                : isPlanFactMode
                  ? `${renderGridWidth}px`
                : undefined,
              flex: isTableMatrixMode || isPlanFactMode ? '0 0 auto' : 1,
              display: showChartSurface ? undefined : 'none',
            }}
          >
            {isTableMatrixMode ? (
              <TableMatrix
                tasks={visibleTasks}
                allTasks={normalizedTasks}
                columns={matrixColumns}
                columnGroups={matrixColumnGroups}
                rowHeight={effectiveRowHeight}
                headerHeight={timelineHeaderHeight}
                bodyMinHeight={tableBodyMinHeight}
                selectedTaskId={selectedTaskId}
                onTaskSelect={handleTaskSelect}
                onCellClick={onMatrixCellClick}
                dateOverlay={matrixDateOverlay}
                highlightedTaskIds={taskListHighlightedTaskIds}
                filterMode={filterMode}
                visibleRowIndices={visibleTaskWindowIndices}
              />
            ) : isPlanFactMode ? (
              <PlanFactMatrix
                tasks={visibleTasks}
                allTasks={normalizedTasks}
                dateRange={dateRange}
                dayWidth={dayWidth}
                rowHeight={effectiveRowHeight}
                headerHeight={timelineHeaderHeight}
                bodyMinHeight={tableBodyMinHeight}
                selectedTaskId={selectedTaskId}
                onTaskSelect={handleTaskSelect}
                onTasksChange={onTasksChange ? handleTaskChange : undefined}
                onCellCommit={onPlanFactCellCommit}
                highlightedTaskIds={taskListHighlightedTaskIds}
                filterMode={filterMode}
                visibleRowIndices={visibleTaskWindowIndices}
                visibleDateIndices={visiblePlanFactDateIndices}
                selectionScope={planFactSelectionScope}
                taskRowHeights={compositeRowLayout.heights}
                onRevealCell={revealPlanFactCell}
                todayDateIndex={todayInRange ? todayIndex : undefined}
                isCustomWeekend={isCustomWeekend}
              />
            ) : (
              <>
                {/* Sticky header - stays at top during vertical scroll, scrolls with content horizontally */}
                <div
                  className="gantt-stickyHeader"
                  style={{ width: `${renderGridWidth}px`, height: `${timelineHeaderHeight}px` }}
                >
                  <MemoizedTimeScaleHeader
                    days={dateRange}
                    dayWidth={dayWidth}
                    headerHeight={headerHeight}
                    viewMode={viewMode}
                    isCustomWeekend={isCustomWeekend}
                    timelineMarkers={visibleTimelineMarkers}
                    onTimelineHover={setActiveTimelineTooltip}
                    onTimelineHoverEnd={clearTimelineTooltip}
                  />
                  {activeTimelineTooltip && (
                    <div className="gantt-timelineTooltipLayer" aria-hidden="true">
                      <div
                        className="gantt-timelineTooltip"
                        style={{
                          left: `${activeTimelineTooltip.left}px`,
                          backgroundColor: activeTimelineTooltip.color,
                        }}
                      >
                        {activeTimelineTooltip.label}
                      </div>
                    </div>
                  )}
                </div>

                {/* Task area */}
                <div
                  ref={taskAreaRef}
                  className={`gantt-taskArea${hasExplicitDateRange && !isPlanFactMode ? ' gantt-taskArea-clipped' : ''}`}
                  style={{
                    position: 'relative',
                    width: `${renderGridWidth}px`,
                    height: `${totalGridHeight}px`,
                  }}
                >
                  <GridBackground
                    dateRange={dateRange}
                    dayWidth={dayWidth}
                    totalHeight={totalGridHeight}
                    viewMode={viewMode}
                    isCustomWeekend={isCustomWeekend}
                    horizontalWindow={horizontalWindow}
                  />

                  {todayInRange && (
                    <TodayIndicator
                      monthStart={monthStart}
                      dayWidth={dayWidth}
                      onHover={setActiveTimelineTooltip}
                      onHoverEnd={() => setActiveTimelineTooltip(null)}
                    />
                  )}
                  {visibleTimelineMarkers.length > 0 && (
                    <TimelineMarkers
                      rangeStart={monthStart}
                      dayWidth={dayWidth}
                      totalHeight={totalGridHeight}
                      markers={visibleTimelineMarkers}
                      onHover={setActiveTimelineTooltip}
                      onHoverEnd={() => setActiveTimelineTooltip(null)}
                    />
                  )}

                    {showActivityLinks && activityDependencies !== undefined && (
                      <ActivityDependencyLines tasks={previewVisibleTasks} renderedTaskIds={renderedTaskIdsRef.current} dependencies={activityDependencies} highlight={activityDependencyHighlight} monthStart={monthStart} dayWidth={dayWidth} rowHeight={effectiveRowHeight} gridWidth={renderGridWidth} totalHeight={totalGridHeight} rowIndexByTaskId={visibleTaskIndexMap} rowTops={compositeRowLayout.tops} rowHeights={compositeRowLayout.heights} showLag={showActivityLag} previewStore={activityPreviewStore} horizontalWindow={horizontalWindow} />
                    )}

                  {/* Dependency lines SVG overlay */}
                  <DependencyLines
                    tasks={renderedDependencyTasks}
                    allTasks={previewNormalizedTasks}
                    collapsedParentIds={collapsedParentIds}
                    monthStart={monthStart}
                    dayWidth={dayWidth}
                    rowHeight={effectiveRowHeight}
                    gridWidth={renderGridWidth}
                    totalHeight={totalGridHeight}
                    rowIndexByTaskId={visibleTaskIndexMap}
                    rowTops={compositeRowLayout.tops}
                    rowHeights={compositeRowLayout.heights}
                    dragOverrides={dependencyOverrides}
                    selectedDep={selectedChip}
                    businessDays={businessDays}
                    weekendPredicate={isCustomWeekend}
                    horizontalWindow={horizontalWindow}
                    onDependencyClick={handleDependencyLineClick}
                    criticalTaskIds={criticalPathMode ? criticalTaskIds : undefined}
                  />

                  {dependencyLineMenu && (
                    <div
                      className="gantt-dependencyLineMenu"
                      style={{ left: `${dependencyLineMenu.x + 10}px`, top: `${dependencyLineMenu.y}px` }}
                      role="dialog"
                      aria-label="Действия со связью"
                    >
                      <span className="gantt-dependencyLineMenuType">
                        {dependencyLineMenu.linkType === 'FS' ? 'ОН' : dependencyLineMenu.linkType === 'SS' ? 'НН' : dependencyLineMenu.linkType === 'FF' ? 'ОО' : 'НО'}
                      </span>
                      {!disableDependencyEditing && (
                        <button
                          type="button"
                          className="gantt-dependencyLineMenuDelete"
                          aria-label="Удалить связь"
                          title="Удалить связь"
                          onClick={handleDependencyLineDelete}
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="12"
                            height="12"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                            <path d="M3 6h18" />
                            <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                          </svg>
                        </button>
                      )}
                      <button
                        type="button"
                        className="gantt-dependencyLineMenuClose"
                        aria-label="Закрыть"
                        title="Закрыть"
                        onClick={handleDependencyLineClose}
                      >
                        ×
                      </button>
                    </div>
                  )}

                  <DependencyCreationOverlay
                    drag={dependencyCreationDrag}
                    width={renderGridWidth}
                    height={totalGridHeight}
                  />

                  {dependencyCreationError && (
                    <div className="gantt-dependencyCreation-error" role="status">
                      {dependencyCreationError}
                    </div>
                  )}

                  {dragGuideLines && (
                    <DragGuideLines
                      isDragging={dragGuideLines.isDragging}
                      dragMode={dragGuideLines.dragMode}
                      left={dragGuideLines.left}
                      width={dragGuideLines.width}
                      totalHeight={Math.min(totalGridHeight, scrollViewport.viewportHeight)}
                      top={Math.max(0, scrollViewport.scrollTop)}
                    />
                  )}

                  {renderedChartTasks.map(({ task, index }) => {
                    const anchor = task.startDate ?? task.endDate;
                    const originalTask = visibleTasks[index];
                    const originalAnchor = originalTask?.startDate ?? originalTask?.endDate;
                    const hasRange = task.startDate && task.endDate;
                    const isFilterMatch = (filterMode === 'highlight' && matchedTaskIds.has(task.id)) || (criticalPathMode === 'highlight' && criticalTaskIds.has(task.id));
                    return <div
                      key={task.id}
                      data-gantt-preliminary={preliminaryParentIds.has(task.id) || undefined}
                      title={preliminaryParentIds.has(task.id) ? 'Предварительные даты: часть вложенных работ ещё без сроков' : undefined}
                      className={compactGroupBoundaryClasses(previewVisibleTasks, index, compositeParentsById)}
                      style={{
                        position: 'absolute',
                        top: `${compositeRowLayout.tops[index]}px`,
                        left: 0,
                        right: 0,
                        height: `${compositeRowLayout.heights[index]}px`,
                      }}
                    >
                      {!hasRange ? (
                        <div className={`gantt-tr-row gantt-incomplete-row${isFilterMatch ? ' gantt-tr-row-filter-match' : ''}`}
                          data-gantt-task-row-id={task.id}>
                          {anchor && originalAnchor && <PartialTaskBar
                            task={task}
                            originalDate={originalAnchor}
                            monthStart={monthStart}
                            dayWidth={dayWidth}
                            weekendPredicate={businessDays ? isCustomWeekend : undefined}
                            onDependencyPortPointerDown={onTasksChange && !disableDependencyEditing ? handleDependencyPortPointerDown : undefined}
                            isDependencyDragActive={dependencyCreationDrag !== null}
                            isDependencyDragSource={dependencyCreationDrag?.sourceId === task.id}
                            horizontalWindow={forceFullRenderForPrint ? undefined : horizontalWindow}
                            onDragActiveChange={active => setPartialDragTaskId(active ? task.id : null)}
                            onPreview={date => handlePartialTaskDrag(originalTask, date, true)}
                            onChange={(onTasksChange || onScheduleIntent) && !disableTaskDrag
                              ? date => handlePartialTaskDrag(originalTask, date, false) : undefined}
                          />}
                          <UnscheduledTaskDates
                            task={task}
                            initialMonth={dateRange[Math.floor(scrollViewport.chartScrollLeft / dayWidth)] ?? monthStart}
                            weekendPredicate={businessDays ? isCustomWeekend : undefined}
                            onDateChange={onTasksChange && !preliminaryParentIds.has(task.id) ? handleUnscheduledDateChange : undefined}
                          />
                        </div>
                      ) : <TaskRow
                        task={task}
                        monthStart={monthStart}
                        dayWidth={dayWidth}
                        rowHeight={compositeRowLayout.heights[index]}
                        compactDetail={compositeRowLayout.heights[index] < effectiveRowHeight}
                        compositeParentColor={task.parentId ? compositeParentsById.get(task.parentId)?.color : undefined}
                        onTasksChange={handleTaskChange as (tasks: Task[]) => void}
                        onDragStateChange={(state) => {
                          if (state.isDragging) {
                            // On large charts the row owns its live bar position. Keeping
                            // guide/dependency overrides in chart state would rerender the
                            // entire chart on every pointer frame.
                            if (normalizedTasks.length >= 1000) return;
                            setDragGuideLines((current) => (
                              current &&
                              current.isDragging === state.isDragging &&
                              current.dragMode === state.dragMode &&
                              current.left === state.left &&
                              current.width === state.width
                                ? current
                                : state
                            ));
                            setDraggedTaskOverride((current) => (
                              current &&
                              current.taskId === task.id &&
                              current.left === state.left &&
                              current.width === state.width
                                ? current
                                : { taskId: task.id, left: state.left, width: state.width }
                            ));
                          } else {
                            setDragGuideLines((current) => (current === null ? current : null));
                            setDraggedTaskOverride((current) => (current === null ? current : null));
                            previewPositionStore.clear();
                            activityPreviewStore.clear();
                            setCascadeOverrides((current) => (current.size === 0 ? current : new Map()));
                            setPreviewTasksById((current) => (current.size === 0 ? current : new Map()));
                          }
                        }}
                        rowIndex={index}
                        allTasks={normalizedTasks}
                        enableAutoSchedule={enableAutoSchedule ?? false}
                        disableConstraints={disableConstraints ?? false}
                        deferCascadePreview={normalizedTasks.length >= 1000}
                        previewPositionStore={previewPositionStore}
                        activityPreviewStore={activityPreviewStore}
                        activityBlockStore={activityBlockStore}
                        activityDragOwner={activityDragOwner}
                        activityActivationStore={activityActivationStore}
                        activityClickToDrag={activityClickToDrag}
                        activityActivationMode={activityActivationMode}
                        showActivityLinks={showActivityLinks && activityDependencies === undefined}
                        showActivityLag={showActivityLag}
                        activityTooltip={activityTooltip}
                        horizontalWindow={forceFullRenderForPrint || !task.activities?.length ? undefined : horizontalWindow}
                        onCascadeProgress={handleCascadeProgress as (overrides: Map<string, { left: number; width: number }>, previewTasks?: Task[]) => void}
                        onCascade={handleCascade as (cascadedTasks: Task[]) => void}
                        onScheduleIntent={onScheduleIntent}
                        highlightExpiredTasks={highlightExpiredTasks}
                        overdueCutoff={overdueCutoff}
                        showBaseline={showBaseline}
                        isFilterMatch={isFilterMatch}
                        isCritical={criticalTaskIds.has(task.id)}
                        businessDays={businessDays}
                        customDays={customDays}
                        isWeekend={isWeekend}
                        disableTaskDrag={disableTaskDrag}
                        disableDependencyEditing={disableDependencyEditing}
                        onDependencyPortPointerDown={onTasksChange ? handleDependencyPortPointerDown : undefined}
                        isDependencyDragActive={dependencyCreationDrag !== null}
                        viewMode={viewMode}
                        showTaskDateLabels={showTaskDateLabels}
                        showTaskNames={showTaskNames}
                        showCompositeSegments={showCompositeSegments}
                        onCompositeToggle={task.composite ? source => handleCompositeBarToggle(task.id, source) : undefined}
                        compositeExpanded={task.composite ? !collapsedParentIds.has(task.id) : undefined}
                      />}
                    </div>
                  })}
                  <GenerationSkeletonRows
                    count={skeletonRowCount}
                    rowHeight={effectiveRowHeight}
                    variant="chart"
                    startIndex={visibleTasks.length}
                    startTop={compositeRowLayout.totalHeight}
                    chartDayWidth={dayWidth}
                    chartStartDayOffset={todayInRange
                      ? Math.max(0, todayIndex + Math.floor(Number.isFinite(skeletonStartOffsetDays) ? skeletonStartOffsetDays : 0))
                      : 0}
                    chartStartJitterDays={skeletonStartJitterDays}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
    </BarContrastContext.Provider>
  );
}

const TaskGanttChart = forwardRef(TaskGanttChartInner) as <TTask extends Task = Task>(
  props: (GanttModeProps<TTask> | TableMatrixModeProps<TTask> | PlanFactModeProps<TTask>) & { ref?: React.Ref<GanttChartHandle> }
) => React.ReactElement;

export const GanttChart = forwardRef(GanttChartInner) as <
  TTask extends Task = Task,
  TItem extends ResourceTimelineItem = ResourceTimelineItem,
>(
  props: GanttChartProps<TTask, TItem> & { ref?: React.Ref<GanttChartHandle> }
) => React.ReactElement;

(GanttChart as React.FC).displayName = 'GanttChart';

export default GanttChart;
