
'use client';

// START_MODULE_CONTRACT
// PURPOSE: Present daily plan and fact beside the Gantt task list.
// SCOPE: Own calendar geometry, task-to-grid projection and plan/fact presentation. SimpleGrid owns editing and shares selection with the task list.
// INPUTS: Tasks, calendar dates, row geometry, viewport windows and task callbacks.
// OUTPUTS: Changed tasks with updated daily maps, single-cell commits and task selection.
// END_MODULE_CONTRACT

import React, { useCallback, useMemo } from 'react';
import { parseUTCDate } from '../../utils/dateUtils';
import GridBackground from '../GridBackground';
import TimeScaleHeader from '../TimeScaleHeader';
import type { Task } from '../GanttChart';
import { SimpleGrid } from '../SimpleGridVendor/SimpleGrid';
import type { SimpleGridColumn } from '../SimpleGridVendor/types';
import { parseGridNumber } from '../SimpleGridVendor/utils';
import './PlanFactMatrix.css';

export type PlanFactCellKind = 'plan' | 'fact';

export interface PlanFactCellCommitContext<TTask extends Task = Task> {
  task: TTask;
  date: Date;
  dateKey: string;
  kind: PlanFactCellKind;
  value: number | undefined;
}

export interface PlanFactMatrixProps<TTask extends Task = Task> {
  tasks: TTask[];
  allTasks?: TTask[];
  dateRange: Date[];
  dayWidth: number;
  rowHeight: number;
  headerHeight: number;
  bodyMinHeight?: number | string;
  selectedTaskId?: string | null;
  onTaskSelect?: (taskId: string | null) => void;
  onTasksChange?: (tasks: TTask[]) => void;
  onCellCommit?: (context: PlanFactCellCommitContext<TTask>) => void;
  highlightedTaskIds?: Set<string>;
  filterMode?: 'highlight' | 'hide';
  visibleRowIndices?: number[];
  visibleDateIndices?: number[];
  todayDateIndex?: number;
  isCustomWeekend?: (date: Date) => boolean;
  /** @internal Heights of the task rows in Gantt's shared layout. */
  taskRowHeights?: readonly number[];
  /** @internal Reveal a date and task in the shared Gantt viewport. */
  onRevealCell?: (taskIndex: number, dateIndex: number) => void;
  /** @internal Share the active selection with the task list in this chart. */
  selectionScope?: string;
}

type PlanFactRow<TTask extends Task> = {
  key: string;
  task: TTask;
  kind: PlanFactCellKind;
  isParent: boolean;
  startKey: string;
  endKey: string;
  values: Record<string, number> | undefined;
};

const valueField = { plan: 'planByDate', fact: 'factByDate' } as const;

function formatDateKey(date: Date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatValue(value: number | undefined) {
  if (value === undefined) return '';
  const magnitude = Math.abs(value);
  const divisor = magnitude >= 1_000_000 ? 1_000_000 : magnitude >= 10_000 ? 1_000 : 1;
  if (divisor === 1) return String(value).replace('.', ',');
  const short = (value / divisor).toLocaleString('ru-RU', {
    maximumFractionDigits: magnitude >= divisor * (divisor === 1_000_000 ? 10 : 100) ? 0 : 1,
    useGrouping: false,
  });
  return short + (divisor === 1_000_000 ? 'm' : 'k');
}

function getRowKey(row: PlanFactRow<Task>) {
  return row.key;
}

function rejectRowInsertion(): never {
  throw new Error('Plan/fact rows belong to tasks');
}

export default function PlanFactMatrix<TTask extends Task = Task>({
  tasks, allTasks = tasks, dateRange, dayWidth, rowHeight, headerHeight, bodyMinHeight,
  selectedTaskId, onTaskSelect, onTasksChange, onCellCommit, highlightedTaskIds,
  filterMode = 'highlight', visibleRowIndices, visibleDateIndices, todayDateIndex, isCustomWeekend,
  taskRowHeights, onRevealCell, selectionScope,
}: PlanFactMatrixProps<TTask>) {
  const totalWidth = dateRange.length * dayWidth;
  const totalHeight = taskRowHeights?.reduce((height, next) => height + next, 0) ?? tasks.length * rowHeight;

  // START_BLOCK_PLAN_FACT_GRID_PROJECTION
  const rows = useMemo(() => {
    const parentIds = new Set(allTasks.flatMap(task => task.parentId ? [task.parentId] : []));
    return tasks.flatMap(task => {
      const isParent = parentIds.has(task.id);
      const startKey = task.startDate ? formatDateKey(parseUTCDate(task.startDate)) : '';
      const endKey = task.endDate ? formatDateKey(parseUTCDate(task.endDate)) : '';
      return (['plan', 'fact'] as const).map((kind): PlanFactRow<TTask> => ({
        key: `${task.id}:${kind}`,
        task, kind, isParent, startKey, endKey,
        values: isParent ? undefined : task[valueField[kind]],
      }));
    });
  }, [tasks, allTasks]);
  const heights = useMemo(() => {
    const overrides: Record<string, number> = {};
    taskRowHeights?.forEach((height, taskIndex) => {
      if (height === rowHeight) return;
      overrides[rows[taskIndex * 2].key] = height / 2;
      overrides[rows[taskIndex * 2 + 1].key] = height / 2;
    });
    return overrides;
  }, [rows, rowHeight, taskRowHeights]);
  const renderedRows = useMemo(
    () => visibleRowIndices?.flatMap(index => [index * 2, index * 2 + 1]),
    [visibleRowIndices],
  );
  const dateKeys = useMemo(() => dateRange.map(formatDateKey), [dateRange]);
  const dateIndexByKey = useMemo(() => new Map(dateKeys.map((key, index) => [key, index])), [dateKeys]);
  const columns = useMemo(() => dateKeys.map((dateKey, dateIndex): SimpleGridColumn<PlanFactRow<TTask>> => ({
    id: dateKey,
    title: dateKey,
    width: dayWidth,
    resizable: false,
    align: 'right',
    kind: 'number',
    validation: { type: 'number', min: 0 },
    getValue: row => String(row.values?.[dateKey] ?? '').replace('.', ','),
    setValue: (row, raw) => {
      const value = parseGridNumber(raw) ?? undefined;
      if (row.values?.[dateKey] === value) return row;
      const values = { ...row.values };
      if (value === undefined) delete values[dateKey];
      else values[dateKey] = value;
      return { ...row, values };
    },
    cellClassName: row => {
      const plan = row.task.planByDate?.[dateKey];
      const fact = row.values?.[dateKey];
      const isFact = row.kind === 'fact';
      const planned = !isFact && row.startKey && row.startKey <= dateKey && dateKey <= row.endKey;
      const overdue = (plan ?? 0) > 0 && todayDateIndex !== undefined && dateIndex < todayDateIndex && !fact;
      const warning = isFact && ((fact !== undefined && plan !== undefined && fact < plan) || overdue);
      return [
        'gantt-pf-cell',
        row.values?.[dateKey] !== undefined && 'gantt-pf-cell-hasValue',
        planned && 'gantt-pf-cell-planned',
        warning && 'gantt-pf-cell-factWarning',
        todayDateIndex === dateIndex && 'gantt-pf-cell-today',
      ].filter(Boolean).join(' ');
    },
    renderValue: row => {
      const value = row.values?.[dateKey];
      return <span className="gantt-pf-cellValue" title={value?.toLocaleString('ru-RU', { maximumFractionDigits: 20 })}>{formatValue(value)}</span>;
    },
  })), [dateKeys, dayWidth, todayDateIndex]);

  const handleChange = useCallback((next: PlanFactRow<TTask>[]) => {
    const changed = new Map<string, TTask>();
    next.forEach((row, index) => {
      if (row === rows[index]) return;
      const task = changed.get(row.task.id) ?? row.task;
      changed.set(row.task.id, { ...task, [valueField[row.kind]]: row.values });
    });
    if (changed.size) onTasksChange?.([...changed.values()]);
  }, [onTasksChange, rows]);
  const handleCellCommit = onCellCommit && ((row: PlanFactRow<TTask>, dateKey: string, value: string) => {
    const dateIndex = dateIndexByKey.get(dateKey);
    if (dateIndex === undefined) return;
    onCellCommit({ task: row.task, kind: row.kind, date: dateRange[dateIndex], dateKey, value: parseGridNumber(value) ?? undefined });
  });
  // END_BLOCK_PLAN_FACT_GRID_PROJECTION

  // START_BLOCK_PLAN_FACT_CALENDAR
  const calendar = useMemo(() => {
    if (!visibleDateIndices) return { startIndex: 0, days: dateRange };
    let startIndex = dateRange.length;
    let endIndex = -1;
    for (const index of visibleDateIndices) {
      if (index < 0 || index >= dateRange.length) continue;
      startIndex = Math.min(startIndex, index);
      endIndex = Math.max(endIndex, index);
    }
    return { startIndex, days: dateRange.slice(startIndex, endIndex + 1) };
  }, [dateRange, visibleDateIndices]);
  const todayInWindow = todayDateIndex !== undefined
    && todayDateIndex >= calendar.startIndex && todayDateIndex < calendar.startIndex + calendar.days.length;
  const windowStyle = { left: calendar.startIndex * dayWidth, width: calendar.days.length * dayWidth };
  // END_BLOCK_PLAN_FACT_CALENDAR

  return (
    <div className="gantt-pf-root" style={{ width: totalWidth, '--gantt-pf-day-width': `${dayWidth}px` } as React.CSSProperties}>
      <div className="gantt-pf-header" style={{ height: headerHeight }}>
        <div className="gantt-pf-dateWindow" style={windowStyle}>
          <TimeScaleHeader days={calendar.days} dayWidth={dayWidth} headerHeight={headerHeight - 1} viewMode="day" isCustomWeekend={isCustomWeekend} />
        </div>
        {todayInWindow && <span className="gantt-pf-headerTodayLine" aria-hidden="true" style={{ left: todayDateIndex * dayWidth, top: headerHeight / 2 }} />}
      </div>
      <div className="gantt-pf-body" style={{ height: totalHeight, minHeight: bodyMinHeight }}>
        <div className="gantt-pf-dateWindow gantt-pf-dateWindow-body" style={windowStyle}>
          <GridBackground dateRange={calendar.days} dayWidth={dayWidth} totalHeight={totalHeight} viewMode="day" isCustomWeekend={isCustomWeekend} showGridLines={false} />
        </div>
        {rows.length > 0 && columns.length > 0 && <SimpleGrid<PlanFactRow<TTask>>
          ariaLabel="План и факт по дням"
          rows={rows}
          columns={columns}
          rowKey={getRowKey}
          createRow={rejectRowInsertion}
          onChange={handleChange}
          onCellCommit={handleCellCommit}
          readOnly={!onTasksChange && !onCellCommit}
          externalUndoRedo
          showRowHeaders={false}
          showColumnHeaders={false}
          allowRowInsert={false}
          allowRowReorder={false}
          rowHeight={rowHeight / 2}
          rowHeights={heights}
          visibleRowIndices={renderedRows}
          visibleColumnIndices={visibleDateIndices}
          onRevealCell={onRevealCell && ((rowIndex, dateIndex) => onRevealCell(Math.floor(rowIndex / 2), dateIndex))}
          selectionScope={selectionScope}
          clearSelectionOnOutsideClick
          rowAttributes={row => ({
            'data-gantt-task-row-id': row.task.id,
            'data-plan-fact-kind': row.kind,
            'data-plan-fact-selected': row.task.id === selectedTaskId ? '' : undefined,
            'data-plan-fact-highlighted': filterMode === 'highlight' && highlightedTaskIds?.has(row.task.id) ? '' : undefined,
          })}
          rowClassName={() => 'gantt-pf-row'}
          rowBanner={row => row.isParent ? (
            <div className="gantt-pf-parentRow" onClick={() => onTaskSelect?.(row.task.id)}>
              {todayInWindow && <span className="gantt-pf-parentTodayLine" aria-hidden="true" style={{ left: todayDateIndex * dayWidth }} />}
            </div>
          ) : null}
          onActiveRowChange={onTaskSelect && (row => onTaskSelect(row.task.id))}
          selectionColor="var(--gantt-row-selected-border-color, #3974dc)"
          selectionFill="linear-gradient(var(--gantt-pf-selection-tint), var(--gantt-pf-selection-tint)), var(--sg-cell-background, transparent)"
        />}
      </div>
      {calendar.days.map((date, offset) => {
        const index = calendar.startIndex + offset;
        return index > 0 && date.getUTCDate() === 1 && (
          <span key={index} className="gantt-pf-monthSeparator" aria-hidden="true" style={{ left: index * dayWidth, top: headerHeight / 2 }} />
        );
      })}
    </div>
  );
}
