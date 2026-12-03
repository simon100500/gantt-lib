import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GanttChart, type Task } from '../components/GanttChart';
import type { TaskListColumn } from '../components/TaskList/columns/types';

type ExtendedTask = Task & { assignee?: string; status?: string };

const additionalColumns: TaskListColumn<ExtendedTask>[] = [
  { id: 'assignee', header: 'Исполнитель', after: 'name', width: 140, renderCell: ({ task }) => task.assignee ?? '-' },
  {
    id: 'status',
    header: 'Статус',
    after: 'progress',
    width: 96,
    editable: true,
    renderCell: ({ task }) => task.status ?? 'new',
    renderEditor: ({ task, updateTask, closeEditor }) => (
      <button type="button" onClick={() => { updateTask({ status: 'done' }); closeEditor(); }}>
        edit-{task.id}
      </button>
    ),
  },
];

const baseTasks: Task[] = [
  {
    id: 't1',
    name: 'Task Alpha',
    startDate: '2026-02-01',
    endDate: '2026-02-05',
    progress: 50,
  },
  {
    id: 't2',
    name: 'Task Beta',
    startDate: '2026-02-06',
    endDate: '2026-02-10',
    progress: 0,
  },
];

const extendedTasks: ExtendedTask[] = [
  {
    id: 't1',
    name: 'Task Alpha',
    startDate: '2026-02-01',
    endDate: '2026-02-05',
    progress: 50,
    assignee: 'Alice',
    status: 'in-progress',
  },
  {
    id: 't2',
    name: 'Task Beta',
    startDate: '2026-02-06',
    endDate: '2026-02-10',
    progress: 0,
  },
];

function table(container: HTMLElement) {
  return container.querySelector<HTMLTableElement>('.gantt-simple-grid table')!;
}

function columnWidth(container: HTMLElement, id: string) {
  const header = screen.getByTestId(`sg-colheader-${id}`) as HTMLTableCellElement;
  return table(container).querySelectorAll<HTMLElement>('col')[header.cellIndex].style.width;
}

describe('GanttChart additionalColumns', () => {
  it('renders additional columns after the configured built-in anchor', () => {
    const { container } = render(
      <GanttChart
        tasks={extendedTasks}
        showTaskList
        rowHeight={36}
        headerHeight={40}
        taskListWidth={660}
        additionalColumns={additionalColumns}
      />
    );

    // Verify additional column headers exist
    const header = table(container).tHead;
    expect(header).not.toBeNull();

    // Assignee header should be present
    expect(screen.getByText('Исполнитель')).toBeTruthy();
    // Status header should be present
    expect(screen.getByText('Статус')).toBeTruthy();

    // Assignee column should appear after Name column
    const headerCells = Array.from(header!.querySelectorAll('th'));
    const nameIndex = headerCells.findIndex(cell => cell.textContent?.includes('Имя'));
    const assigneeIndex = headerCells.findIndex(cell => cell.textContent?.includes('Исполнитель'));
    expect(nameIndex).toBeGreaterThanOrEqual(0);
    expect(assigneeIndex).toBeGreaterThan(nameIndex);

    // Status column should appear after Progress column
    const progressIndex = headerCells.findIndex(cell => cell.textContent?.includes('%'));
    const statusIndex = headerCells.findIndex(cell => cell.textContent?.includes('Статус'));
    expect(progressIndex).toBeGreaterThanOrEqual(0);
    expect(statusIndex).toBeGreaterThan(progressIndex);
  });

  it('falls back to the name anchor when after is omitted or invalid', () => {
    const cols: TaskListColumn<ExtendedTask>[] = [
      {
        id: 'custom-no-after',
        header: 'Custom',
        width: 80,
        // No `after` — should default to after 'name'
        renderCell: () => 'custom-value',
      },
    ];

    const { container } = render(
      <GanttChart
        tasks={baseTasks}
        showTaskList
        rowHeight={36}
        headerHeight={40}
        taskListWidth={660}
        additionalColumns={cols}
      />
    );

    // Custom column header should be present
    expect(screen.getByText('Custom')).toBeTruthy();

    const headerCells = Array.from(table(container).tHead!.querySelectorAll('th'));
    const nameIndex = headerCells.findIndex(cell => cell.textContent?.includes('Имя'));
    const customIndex = headerCells.findIndex(cell => cell.textContent?.includes('Custom'));
    expect(customIndex).toBeGreaterThan(nameIndex);
  });

  it('renders custom cell content for every visible row', () => {
    render(
      <GanttChart
        tasks={extendedTasks}
        showTaskList
        rowHeight={36}
        headerHeight={40}
        taskListWidth={660}
        additionalColumns={additionalColumns}
      />
    );

    // Assignee column: row 1 has "Alice", row 2 has "-"
    const aliceCells = screen.getAllByText('Alice');
    expect(aliceCells.length).toBeGreaterThanOrEqual(1);

    // Row 2 has no assignee, should show "-"
    const dashCells = screen.getAllByText('-');
    // Filter to only those that are in custom column cells
    expect(dashCells.length).toBeGreaterThanOrEqual(1);
  });

  it('applies custom column widths to the shared header and body columns', () => {
    const { container } = render(
      <GanttChart
        tasks={extendedTasks}
        showTaskList
        rowHeight={36}
        headerHeight={40}
        taskListWidth={660}
        additionalColumns={additionalColumns}
      />
    );

    expect(columnWidth(container, 'assignee')).toBe('140px');
    expect(columnWidth(container, 'status')).toBe('96px');
  });

  it('keeps base columns visible when additional columns are present', () => {
    render(
      <GanttChart
        tasks={extendedTasks}
        showTaskList
        rowHeight={36}
        headerHeight={40}
        taskListWidth={660}
        additionalColumns={additionalColumns}
      />
    );

    // Base columns should still render
    expect(screen.getByText('№')).toBeTruthy();
    expect(screen.getByText('Имя')).toBeTruthy();
    expect(screen.getByText('Начало')).toBeTruthy();
    expect(screen.getByText('Окончание')).toBeTruthy();

    // Task names should still be visible
    expect(screen.getAllByText('Task Alpha').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Task Beta').length).toBeGreaterThan(0);
  });

  it('grows task list width budget when additional columns are provided', () => {
    const { container } = render(
      <GanttChart
        tasks={extendedTasks}
        showTaskList
        rowHeight={36}
        headerHeight={40}
        taskListWidth={660}
        additionalColumns={additionalColumns}
      />
    );

    expect(Number.parseFloat(table(container).style.width)).toBeGreaterThan(660);
  });

  it('hides built-in and custom columns with hiddenTaskListColumns', () => {
    const { container } = render(
      <GanttChart
        tasks={extendedTasks}
        showTaskList
        rowHeight={36}
        headerHeight={40}
        taskListWidth={660}
        additionalColumns={additionalColumns}
        hiddenTaskListColumns={['duration', 'assignee']}
      />
    );

    expect(screen.queryByText('Дн. (р)')).toBeNull();
    expect(screen.queryByText('Исполнитель')).toBeNull();
    expect(screen.queryByText('Статус')).toBeTruthy();

    expect(container.querySelector('[data-column-id="duration"]')).toBeNull();
    expect(container.querySelector('[data-column-id="assignee"]')).toBeNull();
    expect(container.querySelector('[data-column-id="status"]')).not.toBeNull();
  });

  it('calculates task list width from visible columns only', () => {
    const props = { tasks: extendedTasks, showTaskList: true, taskListWidth: 1, additionalColumns };
    const { container, rerender } = render(<GanttChart {...props} />);
    const total = Number.parseFloat(table(container).style.width);
    const hiddenWidth = Number.parseFloat(columnWidth(container, 'duration')) +
      Number.parseFloat(columnWidth(container, 'assignee'));
    rerender(<GanttChart {...props} hiddenTaskListColumns={['duration', 'assignee']} />);
    expect(Number.parseFloat(table(container).style.width)).toBe(total - hiddenWidth);
  });

  it('allows visible columns to shrink below the legacy task list minimum', () => {
    const { container } = render(
      <GanttChart
        tasks={extendedTasks}
        showTaskList
        rowHeight={36}
        headerHeight={40}
        taskListWidth={1}
        additionalColumns={additionalColumns}
        hiddenTaskListColumns={[
          'number',
          'startDate',
          'endDate',
          'duration',
          'progress',
          'dependencies',
          'assignee',
          'status',
        ]}
      />
    );

    expect(Number.parseFloat(table(container).style.width)).toBeLessThan(660);
    expect(columnWidth(container, 'name')).toBe('202px');
  });

  it('opens a custom editor and saves a merged task patch through onTasksChange', () => {
    const onTasksChange = vi.fn();

    render(
      <GanttChart
        tasks={extendedTasks}
        showTaskList
        rowHeight={36}
        headerHeight={40}
        taskListWidth={660}
        additionalColumns={additionalColumns}
        onTasksChange={onTasksChange}
      />
    );

    const statusCell = screen.getByTestId('sg-cell-0-status');
    expect(screen.queryByRole('button', { name: 'edit-t1' })).toBeNull();
    fireEvent.doubleClick(statusCell);
    fireEvent.click(screen.getByRole('button', { name: 'edit-t1' }));

    // onTasksChange should have been called exactly once
    expect(onTasksChange).toHaveBeenCalledTimes(1);
    const lastCall = onTasksChange.mock.calls[0];
    const patchedTask = lastCall[0].find((t: Task) => t.id === 't1');
    expect(patchedTask).toBeDefined();
    // All original fields preserved, only status changed
    expect(patchedTask.id).toBe('t1');
    expect(patchedTask.name).toBe('Task Alpha');
    expect(patchedTask.startDate).toBe('2026-02-01');
    expect(patchedTask.endDate).toBe('2026-02-05');
    expect((patchedTask as ExtendedTask).status).toBe('done');

    // Editor should be closed after save
    expect(screen.queryByRole('button', { name: 'edit-t1' })).toBeNull();
  });

  it('applies taskListColumnWidths overrides to built-in and custom columns', () => {
    const { container } = render(
      <GanttChart
        tasks={extendedTasks}
        showTaskList
        rowHeight={36}
        headerHeight={40}
        taskListWidth={660}
        additionalColumns={additionalColumns}
        taskListColumnWidths={{
          name: 280,
          assignee: 180,
        }}
      />
    );

    expect(columnWidth(container, 'name')).toBe('280px');
    expect(columnWidth(container, 'assignee')).toBe('180px');
  });

  it('updates task list column widths through resize handles', () => {
    const onTaskListColumnWidthsChange = vi.fn();

    const { container } = render(
      <GanttChart
        tasks={extendedTasks}
        showTaskList
        rowHeight={36}
        headerHeight={40}
        taskListWidth={660}
        additionalColumns={additionalColumns}
        onTaskListColumnWidthsChange={onTaskListColumnWidthsChange}
      />
    );

    const resizeHandle = screen.getByTestId('sg-resize-name');
    const start = Number.parseFloat(columnWidth(container, 'name'));

    fireEvent.mouseDown(resizeHandle, { clientX: 100 });
    fireEvent.mouseMove(window, { clientX: 150 });
    fireEvent.mouseUp(window);

    expect(columnWidth(container, 'name')).toBe(`${start + 50}px`);
    expect(onTaskListColumnWidthsChange).toHaveBeenCalled();
    expect(onTaskListColumnWidthsChange.mock.calls.at(-1)?.[0]).toMatchObject({ name: start + 50 });
  });

  it('updates task list column widths through touch pointer events', () => {
    const onTaskListColumnWidthsChange = vi.fn();

    const { container } = render(
      <GanttChart
        tasks={extendedTasks}
        showTaskList
        rowHeight={36}
        headerHeight={40}
        taskListWidth={660}
        additionalColumns={additionalColumns}
        onTaskListColumnWidthsChange={onTaskListColumnWidthsChange}
      />
    );

    const resizeHandle = screen.getByTestId('sg-resize-name');
    const start = Number.parseFloat(columnWidth(container, 'name'));

    const dispatchPointerEvent = (target: EventTarget, type: string, clientX?: number) => {
      const event = Object.assign(new MouseEvent(type, { bubbles: true, clientX }), {
        pointerId: 7, pointerType: 'touch',
      });
      fireEvent(target, event);
    };

    dispatchPointerEvent(resizeHandle, 'pointerdown', 100);
    dispatchPointerEvent(window, 'pointermove', 145);
    dispatchPointerEvent(window, 'pointerup');

    expect(columnWidth(container, 'name')).toBe(`${start + 45}px`);
    expect(onTaskListColumnWidthsChange.mock.calls.at(-1)?.[0]).toMatchObject({ name: start + 45 });
  });
});
