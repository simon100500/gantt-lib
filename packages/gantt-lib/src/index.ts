// START_MODULE_CONTRACT
// PURPOSE: Export configurable task action API and public SimpleGrid selection types.
// SCOPE: Public chart exports, standalone SimpleGrid access and its opt-in read-only selection contract.
// INPUTS: Optional consumer action/menu renderers and task callbacks.
// OUTPUTS: Capability-checked row operations and typed host paste requests.
// END_MODULE_CONTRACT
'use client';

// CSS import triggers tsup to emit dist/index.css (renamed to dist/styles.css by onSuccess)
import './styles.css';

// Components
export {
  GanttChart,
  type Task,
  type TaskDependency,
  type GanttScheduleIntent,
  type TaskListActionContext,
  type TaskListMenuCommand,
  type GanttChartMode,
  type GanttModeProps,
  type TableMatrixModeProps,
  type PlanFactModeProps,
  type PlanFactCellCommitContext,
  type PlanFactCellKind,
  type TableMatrixColumn,
  type TableMatrixColumnGroup,
  type TableMatrixCellClickContext,
  type TableMatrixDateOverlay,
  type GanttChartProps,
  type ResourcePlannerChartProps,
  type ResourceTableColumnWidthMap,
  type ResourceTimelineItem,
  type ResourceTimelineMove,
  type ResourceTimelineResource,
  type ResourceTimelineResourceMenuCommand,
  type GanttChartHandle,
  type ExportToPdfOptions,
  type ExportToPdfHeaderOptions,
} from './components/GanttChart';
export { default as TaskRow } from './components/TaskRow';
export { GenerationSkeletonRows, type GenerationSkeletonRowsProps, type GenerationSkeletonTaskListLayout, type GenerationSkeletonVariant } from './components/GenerationSkeleton';
export { default as TimeScaleHeader } from './components/TimeScaleHeader';
export { default as GridBackground } from './components/GridBackground';
export { default as TodayIndicator } from './components/TodayIndicator';
export { default as DragGuideLines } from './components/DragGuideLines/DragGuideLines';
export { TaskList, type TaskListProps } from './components/TaskList';
export { ResourceTimelineChart } from './components/ResourceTimelineChart';
export { TableMatrix } from './components/TableMatrix';
export { PlanFactMatrix } from './components/PlanFactMatrix';
export { SimpleGrid } from './components/SimpleGridVendor/SimpleGrid';
export type { SimpleGridColumn, SimpleGridOption, SimpleGridPasteRequest, SimpleGridProps, SimpleGridSelection } from './components/SimpleGridVendor/types';

// UI Components
export { Input, type InputProps } from './components/ui/Input';
export { Button, type ButtonProps } from './components/ui/Button';
export { Popover, PopoverTrigger, PopoverContent, type PopoverProps, type PopoverContentProps } from './components/ui/Popover';
export { Calendar, type CalendarProps } from './components/ui/Calendar';
export { DatePicker, type DatePickerProps } from './components/ui/DatePicker';

// Hooks
export { useTaskDrag } from './hooks';

// Utils
export * from './utils';

// Filters
export * from './filters';

// TaskList Column API
export type {
  BuiltInTaskListColumnId,
  TaskListColumnId,
  TaskListColumn,
  TaskListColumnContext,
  TaskListColumnWidthMap,
} from './components/TaskList/columns/types';

// Types
export type {
  GanttDateRange,
  TaskBarGeometry,
  TaskActivity,
  TaskActivityTooltipField,
  TaskActivityDependency,
  ActivityDependencyHighlight,
  ActivityTooltipContext,
  GridConfig,
  MonthSpan,
  GridLine,
  WeekendBlock,
  TimelineMarker,
  TaskDateChangeMode,
  BuiltInResourceTableColumnId,
  ResourceTableColumnId,
} from './types';
