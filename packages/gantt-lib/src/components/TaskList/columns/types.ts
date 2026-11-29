// START_MODULE_CONTRACT
// PURPOSE: Define built-in and custom task-list columns.
// SCOPE: Cell rendering, single-value and compound editor bindings, and spreadsheet validation.
// INPUTS: Host column definitions and tasks.
// OUTPUTS: Typed grid access to permitted custom cell values.
// END_MODULE_CONTRACT
import type { ReactNode } from 'react';
import type { Task } from '../../GanttChart';
import type { SimpleGridColumn, SimpleGridValidation } from '../../SimpleGridVendor/types';

export type BuiltInTaskListColumnId =
  | 'selection' | 'number' | 'name' | 'startDate' | 'endDate'
  | 'duration' | 'progress' | 'dependencies' | 'actions';

export type TaskListColumnId = BuiltInTaskListColumnId | (string & {});

export type TaskListColumnWidthMap = Partial<Record<TaskListColumnId, number>>;

export type TaskListColumnAnchor =
  | { after: BuiltInTaskListColumnId | string }
  | { before: BuiltInTaskListColumnId | string }
  | {};

export interface TaskListColumnContext<TTask extends Task> {
  task: TTask;
  rowIndex: number;
  isEditing: boolean;
  editStartValue?: string;
  openEditor: () => void;
  closeEditor: () => void;
  updateTask: (patch: Partial<TTask>) => void;
}

export type TaskListColumn<TTask extends Task> = TaskListColumnAnchor & {
  id: string;
  header: ReactNode;
  width?: number;
  minWidth?: number;
  align?: 'left' | 'center' | 'right';
  editable?: boolean;
  renderCell: (ctx: TaskListColumnContext<TTask>) => ReactNode;
  renderEditor?: (ctx: TaskListColumnContext<TTask>) => ReactNode;
  /** Bind the column's clipboard value, and its in-cell editor when no other editor is specified. */
  textEditor?: {
    getValue: (task: TTask) => string;
    setValue: (task: TTask, value: string) => Partial<TTask>;
    validation?: SimpleGridValidation;
    isDisabled?: (task: TTask) => boolean;
  };
  /** Edit multiple task fields in a single-row grid anchored to this cell. Commits the fields together. */
  rowEditor?: ReadonlyArray<Pick<SimpleGridColumn<TTask>, 'id' | 'title' | 'width' | 'validation'>
    & Required<Pick<SimpleGridColumn<TTask>, 'getValue' | 'setValue'>>>;
  meta?: Record<string, unknown>;
};
