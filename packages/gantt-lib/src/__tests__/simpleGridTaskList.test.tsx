// START_MODULE_CONTRACT
// PURPOSE: Verify native SimpleGrid task-list scheduling boundaries.
// SCOPE: Column sizing, date pins, range completion, blank-row insertion, row shortcuts, host clipboard handling, name clearing, controlled grid batches, validation, undo ownership, and shared tree visibility.
// INPUTS: User events on GanttChart.
// OUTPUTS: Atomic updates with duration intents, dismissible grid errors, aligned table and timeline rows, and retained blank rows after cancellation.
// END_MODULE_CONTRACT
import '@testing-library/jest-dom/vitest';
import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GanttChart, type Task } from '../components/GanttChart';
const tasks: Task[] = [
  { id: 'a', name: 'A', startDate: '2026-02-02', endDate: '2026-02-06' },
  { id: 'b', name: 'B', startDate: '2026-02-09', endDate: '2026-02-18' },
];
function paste(container: HTMLElement) {
  fireEvent.click(container.querySelector('[data-testid="sg-cell-0-name"]')!);
  fireEvent.paste(container.querySelector('[data-sg]')!, { clipboardData: { getData: () => 'Site\t2026-02-03\t2026-02-07\nFoundation\t2026-02-10\t2026-02-19' } });
}

function positionGridRows() {
  const rows = screen.getAllByTestId(/^sg-row-\d+$/);
  rows.forEach((row, index) => {
    vi.spyOn(row, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 40 + index * 40, 600, 40));
  });
  return rows;
}

describe('SimpleGrid inside GanttChart', () => {
  it('deletes the rows crossed by a name range in one action and preserves ordinary Delete', () => {
    const fixtures = [...tasks, { id: 'c', name: 'C', locked: true }, { id: 'd', name: 'D' }];
    const onDeleteTasks = vi.fn();
    const onTasksChange = vi.fn();
    render(<GanttChart tasks={fixtures} showTaskList onTasksChange={onTasksChange} onDeleteTasks={onDeleteTasks} />);
    const grid = screen.getByRole('grid', { name: 'Список задач' });
    fireEvent.click(screen.getByTestId('sg-cell-0-name'));
    fireEvent.keyDown(grid, { key: 'ArrowDown', shiftKey: true });
    fireEvent.keyDown(grid, { key: 'ArrowDown', shiftKey: true });
    fireEvent.keyDown(grid, { key: 'Delete', shiftKey: true });
    expect(onDeleteTasks).toHaveBeenCalledExactlyOnceWith(['a', 'b']);
    expect(onTasksChange).not.toHaveBeenCalled();

    fireEvent.keyDown(grid, { key: 'Delete' });
    expect(onTasksChange).toHaveBeenCalledExactlyOnceWith(tasks.map(task => ({ ...task, name: '' })));
    fireEvent.keyDown(grid, { key: 'F2' });
    fireEvent.keyDown(screen.getByTestId('sg-editor-input'), { key: 'Delete', shiftKey: true });
    expect(onDeleteTasks).toHaveBeenCalledTimes(1);
  });

  it('uses the checked rows when the task-list checkbox has focus', () => {
    const onDeleteTasks = vi.fn();
    const fixtures = [...tasks, { id: 'c', name: 'C' }];
    render(<GanttChart tasks={fixtures} showTaskList onTasksChange={vi.fn()} onDeleteTasks={onDeleteTasks}
      enableTaskMultiSelect selectedTaskIds={new Set(['a', 'c'])} onSelectedTaskIdsChange={vi.fn()} />);
    const checkbox = screen.getByRole('checkbox', { name: 'Выбрать работу 1. A' });
    fireEvent.keyDown(checkbox, { key: 'Delete', shiftKey: true });
    expect(onDeleteTasks).toHaveBeenCalledExactlyOnceWith(['a', 'c']);
  });

  it('lets the host handle paste against logical rows and preserves native paste when declined', () => {
    const onTasksChange = vi.fn();
    const onTaskListPaste = vi.fn().mockReturnValueOnce(true).mockReturnValueOnce(false);
    render(<GanttChart tasks={tasks} showTaskList onTasksChange={onTasksChange} onTaskListPaste={onTaskListPaste} />);
    const grid = screen.getByRole('grid', { name: 'Список задач' });
    const cell = screen.getByTestId('sg-cell-0-name');
    fireEvent.click(cell);
    const clipboardData = { getData: () => 'Новая работа' };
    fireEvent.paste(grid, { clipboardData });
    expect(onTaskListPaste).toHaveBeenCalledWith({ text: 'Новая работа', grid, anchor: cell, rowIndex: 0, columnId: 'name', rows: tasks });
    expect(onTasksChange).not.toHaveBeenCalled();
    fireEvent.paste(grid, { clipboardData });
    expect(onTasksChange).toHaveBeenCalledWith([{ ...tasks[0], name: 'Новая работа' }]);
  });

  it('clears a task name with Delete and inserts a blank sibling with Alt+Enter', () => {
    const onTasksChange = vi.fn();
    const onInsertAfter = vi.fn();
    render(<GanttChart tasks={tasks} showTaskList onTasksChange={onTasksChange} onInsertAfter={onInsertAfter} />);
    const grid = screen.getByRole('grid', { name: 'Список задач' });
    fireEvent.click(screen.getByTestId('sg-cell-0-name'));
    fireEvent.keyDown(grid, { key: 'Delete' });
    expect(onTasksChange).toHaveBeenCalledWith([{ ...tasks[0], name: '' }]);
    fireEvent.keyDown(grid, { key: 'Enter', altKey: true });
    expect(onInsertAfter).toHaveBeenCalledWith('a', expect.objectContaining({ name: '' }));
  });

  it('saves the name and inserts five siblings in order even when the host has not rendered them yet', () => {
    let rows = tasks.map(task => ({ ...task }));
    const onTasksChange = vi.fn((updates: Task[]) => {
      rows = rows.map(row => updates.find(task => task.id === row.id) ?? row);
    });
    const onInsertAfter = vi.fn<(id: string, task: Task) => void>();
    const chart = () => <GanttChart tasks={rows} showTaskList onTasksChange={onTasksChange} onInsertAfter={onInsertAfter} />;
    const { rerender } = render(chart());
    const grid = screen.getByRole('grid', { name: 'Список задач' });
    fireEvent.click(screen.getByTestId('sg-cell-0-name'));
    fireEvent.keyDown(grid, { key: 'F2' });
    const editor = screen.getByTestId('sg-editor-input');
    editor.textContent = 'Монтаж';
    fireEvent.input(editor);
    const altEnter = { key: 'Enter', altKey: true };
    fireEvent.keyDown(editor, altEnter);
    fireEvent.keyDown(grid, { ...altEnter, repeat: true });
    for (let press = 1; press < 5; press += 1) fireEvent.keyDown(grid, altEnter);
    expect(onTasksChange).toHaveBeenCalledExactlyOnceWith([{ ...tasks[0], name: 'Монтаж' }]);
    expect(onInsertAfter).toHaveBeenCalledTimes(1);

    let anchor = 'a';
    for (let index = 0; index < 5; index += 1) {
      const [after, newRow] = onInsertAfter.mock.calls[index];
      expect(after).toBe(anchor);
      rows = [...rows.slice(0, index + 1), newRow, ...rows.slice(index + 1)];
      anchor = newRow.id;
      rerender(chart());
    }
    expect(onInsertAfter).toHaveBeenCalledTimes(5);
    expect(rows.map(row => row.name)).toEqual(['Монтаж', '', '', '', '', '', 'B']);
    const lastEditor = within(screen.getByTestId('sg-cell-5-name')).getByTestId('sg-editor-input');
    expect(lastEditor).toHaveFocus();
    fireEvent.keyDown(lastEditor, altEnter);
    expect(onInsertAfter).toHaveBeenLastCalledWith(anchor, expect.objectContaining({ name: '' }));
  });

  it('discards queued insertions if an optimistic row is rejected', async () => {
    let rejectInsertion!: (result: false) => void;
    const receipt = new Promise<false>(resolve => { rejectInsertion = resolve; });
    const onInsertAfter = vi.fn<(id: string, task: Task) => Promise<false>>().mockReturnValue(receipt);
    const chart = (rows: Task[]) => <GanttChart tasks={rows} showTaskList onTasksChange={() => {}} onInsertAfter={onInsertAfter} />;
    const { rerender } = render(chart(tasks));
    const grid = screen.getByRole('grid', { name: 'Список задач' });
    const altEnter = { key: 'Enter', altKey: true };
    fireEvent.click(screen.getByTestId('sg-cell-0-name'));
    fireEvent.keyDown(grid, altEnter);
    rerender(chart([tasks[0], onInsertAfter.mock.calls[0][1], tasks[1]]));
    const editor = screen.getByTestId('sg-editor-input');
    expect(editor).toHaveFocus();
    fireEvent.keyDown(editor, altEnter);
    expect(onInsertAfter).toHaveBeenCalledTimes(1);
    await act(async () => { rejectInsertion(false); });
    rerender(chart(tasks));
    expect(onInsertAfter).toHaveBeenCalledTimes(1);
  });

  it('reveals an indented row under a collapsed sibling and keeps it selected for immediate outdent', () => {
    function Demo() {
      const [rows, setRows] = React.useState<Task[]>([
        { id: 'group', name: 'Group' },
        { id: 'parent', name: 'Parent', parentId: 'group' },
        { id: 'hidden', name: 'Hidden', parentId: 'parent' },
        { id: 'move', name: 'Move', parentId: 'group' },
        { id: 'next', name: 'Next', parentId: 'group' },
      ]);
      const [collapsed, setCollapsed] = React.useState(new Set(['parent']));
      return <GanttChart tasks={rows} showTaskList onTasksChange={() => {}} onReorder={setRows}
        collapsedParentIds={collapsed}
        onToggleCollapse={id => setCollapsed(previous => {
          const next = new Set(previous);
          if (!next.delete(id)) next.add(id);
          return next;
        })} />;
    }

    const { container } = render(<Demo />);
    const grid = screen.getByRole('grid', { name: 'Список задач' });
    const row = (id: string) => container.querySelector(`tr[data-gantt-task-row-id="${id}"]`)!;
    const nameCell = (id: string) => row(id).querySelector('td[data-column-id="name"]')!;
    const number = (id: string) => row(id).querySelector('.gantt-simple-grid-number')?.textContent;
    const press = (key: string) => fireEvent.keyDown(grid, { key, altKey: true, shiftKey: true });

    expect(row('hidden')).toBeNull();
    fireEvent.click(nameCell('move'));
    press('ArrowRight');
    expect(row('hidden')).not.toBeNull();
    expect(nameCell('move')).toHaveAttribute('data-active', 'true');
    expect(number('move')).toBe('1.1.2');

    press('ArrowLeft');
    expect(nameCell('move')).toHaveAttribute('data-active', 'true');
    expect(number('move')).toBe('1.2');
    expect(number('next')).toBe('1.3');
  });

  it('moves complete branches among siblings and outdents immediately past the old parent', () => {
    let rows: Task[] = [
      { id: 'group', name: 'Group' },
      { id: 'a', name: 'A', parentId: 'group' },
      { id: 'a-child', name: 'A child', parentId: 'a' },
      { id: 'b', name: 'B', parentId: 'group' },
      { id: 'end', name: 'End' },
    ];
    const onReorder = vi.fn((next: Task[]) => { rows = next; });
    const chart = () => <GanttChart tasks={rows} showTaskList collapsedParentIds={new Set(['a'])}
      onTasksChange={vi.fn()} onReorder={onReorder} />;
    const { rerender } = render(chart());
    const grid = screen.getByRole('grid', { name: 'Список задач' });
    const press = (key: string, shiftKey = false) => fireEvent.keyDown(grid, { key, altKey: true, shiftKey });
    const order = () => rows.map(row => row.id);
    fireEvent.click(screen.getByTestId('sg-cell-1-name'));
    press('ArrowUp');
    expect(onReorder).not.toHaveBeenCalled();
    press('ArrowDown');
    expect(order()).toEqual(['group', 'b', 'a', 'a-child', 'end']);
    rerender(chart());
    expect(screen.getByTestId('sg-cell-2-name')).toHaveAttribute('data-active', 'true');
    press('ArrowRight', true);
    expect(rows.find(row => row.id === 'a')?.parentId).toBe('b');
    rerender(chart());
    press('ArrowLeft', true);
    expect(rows.find(row => row.id === 'a')?.parentId).toBe('group');
    rerender(chart());
    press('ArrowLeft', true);
    expect(rows.find(row => row.id === 'a')?.parentId).toBeUndefined();
    expect(order()).toEqual(['group', 'b', 'a', 'a-child', 'end']);
    rerender(chart());
    fireEvent.keyDown(grid, { key: 'F2' });
    press('ArrowUp');
    expect(onReorder).toHaveBeenCalledTimes(4);
  });

  it('moves a locked branch among siblings without changing its parent', () => {
    let rows: Task[] = [
      { id: 'group', name: 'Group' },
      { id: 'before', name: 'Before', parentId: 'group' },
      { id: 'locked', name: 'Locked', parentId: 'group', locked: true },
      { id: 'child', name: '', parentId: 'locked' },
      { id: 'after', name: 'After', parentId: 'group' },
    ];
    const onReorder = vi.fn((next: Task[]) => { rows = next; });
    const chart = () => <GanttChart tasks={rows} showTaskList onTasksChange={vi.fn()} onReorder={onReorder} />;
    const { rerender } = render(chart());
    const grid = screen.getByRole('grid', { name: 'Список задач' });
    const press = (key: string, shiftKey = false) => fireEvent.keyDown(grid, { key, altKey: true, shiftKey });

    fireEvent.click(screen.getByTestId('sg-cell-2-name'));
    press('ArrowRight', true);
    press('ArrowLeft', true);
    expect(onReorder).not.toHaveBeenCalled();

    press('ArrowDown');
    expect(rows.map(row => row.id)).toEqual(['group', 'before', 'after', 'locked', 'child']);
    expect(rows[3]).toMatchObject({ parentId: 'group', locked: true });
    expect(rows[4].parentId).toBe('locked');
    rerender(chart());
    press('ArrowUp');
    expect(rows.map(row => row.id)).toEqual(['group', 'before', 'locked', 'child', 'after']);
  });

  it('keeps native pins beside their date and respects the row policy in both the cell and calendar', () => {
    const onTasksChange = vi.fn();
    render(<GanttChart tasks={tasks} showTaskList onTasksChange={onTasksChange}
      showTaskDatePins={task => task.id === 'a'} />);
    const editable = screen.getByTestId('sg-cell-0-startDate');
    const pin = within(editable).getByRole('button', { name: 'Закрепить начало' });
    expect(pin.nextElementSibling).toHaveTextContent('02.02.26');
    fireEvent.click(pin);
    expect(onTasksChange).toHaveBeenCalledExactlyOnceWith([{
      ...tasks[0], fixedStartDate: '2026-02-02',
    }]);
    const excluded = screen.getByTestId('sg-cell-1-startDate');
    expect(within(excluded).queryByRole('button', { name: 'Закрепить начало' })).toBeNull();
    fireEvent.click(within(excluded).getByRole('button', { name: 'Открыть календарь: Начало' }));
    expect(screen.getByRole('dialog').querySelector('.gantt-grid-date-pin')).toBeNull();
  });

  it('uses the name column for the initial panel width and honors explicit column widths', () => {
    const props = { tasks, showTaskList: true, taskListWidth: 420,
      hiddenTaskListColumns: ['startDate', 'endDate', 'duration', 'progress', 'dependencies'] };
    const { container, rerender } = render(<GanttChart {...props} />);
    const table = container.querySelector<HTMLTableElement>('[data-sg] > table')!;
    expect(table.style.width).toBe('420px');
    rerender(<GanttChart {...props} taskListColumnWidths={{ name: 180 }} />);
    expect(table.style.width).toBe('220px');
  });

  it.each([
    ['a', 'a', 'group', 'b'],
    ['group', 'b', undefined, 'tail'],
  ])('inserts a blank sibling after %s and edits only its name cell', (anchor, insertAfter, parentId, nextRowId) => {
    const items: Task[] = [
      { ...tasks[0], id: 'group', name: 'Group' },
      ...tasks.map(task => ({ ...task, parentId: 'group' })),
      { ...tasks[1], id: 'tail', name: 'Tail' },
    ];
    const onInsertAfter = vi.fn();
    const onTasksChange = vi.fn();
    const chart = (rows: Task[]) => <GanttChart tasks={rows} showTaskList rowHeight={40} onInsertAfter={onInsertAfter}
      onTasksChange={onTasksChange} renderTaskListActions={context => <button onClick={context.insertAfter}>Insert after {context.task.id}</button>} />;
    const { container, rerender } = render(chart(items));
    const timelineTop = () => parseFloat(container.querySelector<HTMLElement>(`.gantt-tr-row[data-gantt-task-row-id="${nextRowId}"]`)!.parentElement!.style.top);
    const initialTop = timelineTop();
    fireEvent.click(screen.getByRole('button', { name: `Insert after ${anchor}` }));
    expect(onInsertAfter).toHaveBeenCalledExactlyOnceWith(anchor, expect.objectContaining({ name: '', parentId }));
    const inserted: Task = onInsertAfter.mock.calls[0][1];
    expect(inserted.startDate).toBeUndefined();
    expect(inserted.endDate).toBeUndefined();
    expect(inserted.durationDays).toBeUndefined();
    expect(timelineTop()).toBe(initialTop);

    const nextIndex = items.findIndex(task => task.id === nextRowId);
    rerender(chart([...items.slice(0, nextIndex), inserted, ...items.slice(nextIndex)]));
    const nameCell = screen.getByTestId(`sg-cell-${nextIndex}-name`);
    const name = within(nameCell).getByTestId('sg-editor-input');
    expect(name).toHaveFocus();
    expect(name.children).toHaveLength(1);
    expect(name.firstElementChild?.tagName).toBe('BR');
    expect(name.textContent).toBe('');
    const row = nameCell.closest('tr')!;
    expect(row).toHaveAttribute('data-gantt-task-row-id', inserted.id);
    expect(row.previousElementSibling).toHaveAttribute('data-gantt-task-row-id', insertAfter);
    expect(row.nextElementSibling).toHaveAttribute('data-gantt-task-row-id', nextRowId);
    expect(timelineTop()).toBe(initialTop + 40);

    name.textContent = 'Unfinished name';
    fireEvent.input(name);
    fireEvent.keyDown(name, { key: 'Escape' });
    expect(onTasksChange).not.toHaveBeenCalled();
    expect(row).toBeInTheDocument();
    expect(within(nameCell).queryByTestId('sg-editor-input')).toBeNull();
    expect(timelineTop()).toBe(initialTop + 40);
  });

  it('adds a task by name and edits its estimate before either date is known', () => {
    function Project() {
      const [items, setItems] = React.useState<Task[]>([]);
      return <GanttChart tasks={items} showTaskList enableAddTask businessDays={false} taskDateChangeMode="free"
        onAdd={task => setItems([...items, task])}
        onTasksChange={updates => setItems(items.map(task => updates.find(update => update.id === task.id) ?? task))} />;
    }
    const { container } = render(<Project />);
    fireEvent.click(screen.getByRole('button', { name: /Добавить работу/ }));
    const name = within(screen.getByTestId('sg-cell-0-name')).getByTestId('sg-editor-input');
    name.textContent = 'Подготовка';
    fireEvent.input(name);
    fireEvent.keyDown(name, { key: 'Enter' });
    expect(screen.getByTestId('sg-cell-0-name')).toHaveTextContent('Подготовка');

    const start = screen.getByTestId('sg-cell-0-startDate');
    const end = screen.getByTestId('sg-cell-0-endDate');
    expect(start).toHaveTextContent('–');
    expect(end).toHaveTextContent('–');
    expect(screen.getByRole('button', { name: 'Назначить даты' })).toBeVisible();
    const duration = screen.getByTestId('sg-cell-0-duration');
    fireEvent.click(duration);
    fireEvent.keyDown(screen.getByRole('grid', { name: 'Список задач' }), { key: '7' });
    fireEvent.keyDown(within(duration).getByTestId('sg-editor-input'), { key: 'Enter' });
    expect(duration).toHaveTextContent('7 д');
    expect(start).toHaveTextContent('–');
    expect(end).toHaveTextContent('–');

    fireEvent.click(within(start).getByRole('button', { name: /Открыть календарь/ }));
    const calendar = screen.getByRole('dialog');
    const shifts = ['-7', '-1', '+1', '+7'].map(name => within(calendar).getByRole('button', { name, exact: true }));
    shifts.forEach(button => expect(button).toBeDisabled());
    const first = calendar.querySelector<HTMLButtonElement>('[data-day]:not([disabled])')!;
    const firstDate = first.dataset.day!;
    fireEvent.click(first);
    expect(container.querySelector('.gantt-partial-task')).toBeNull();
    expect(end).not.toHaveTextContent('–');
    expect(duration).toHaveTextContent('7 д');
    shifts.forEach(button => expect(button).toBeEnabled());

    fireEvent.click(within(calendar).getByRole('button', { name: /^Окончание,/ }));
    shifts.forEach(button => expect(button).toBeEnabled());
    const nextDate = new Date(firstDate);
    nextDate.setUTCDate(nextDate.getUTCDate() + 3);
    const nextDay = nextDate.toISOString().slice(0, 10);
    fireEvent.click(calendar.querySelector(`[data-day="${nextDay}"]`)!);
    expect(container.querySelector('.gantt-partial-task')).toBeNull();
    expect(duration).toHaveTextContent('4 д');

    fireEvent.click(within(calendar).getByRole('button', { name: /^Начало,/ }));
    fireEvent.click(within(calendar).getByRole('button', { name: 'Очистить дату' }));
    expect(container.querySelector('[data-open-edge="start"]')).toBeInTheDocument();
    expect(duration).toHaveTextContent('–');
  });

  it.each([
    ['startDate', '13.02.26', 'endDate', '16.02.26'],
    ['endDate', '16.02.26', 'startDate', '13.02.26'],
  ] as const)('clears %s and restores it from a new working-day duration', (field, value, opposite, oppositeValue) => {
    const onChange = vi.fn();
    function Project() {
      const [task, setTask] = React.useState<Task>({
        id: 'work', name: 'Работа', startDate: '2026-02-13', endDate: '2026-02-16', durationDays: 9,
      });
      return <GanttChart tasks={[task]} showTaskList businessDays onTasksChange={([next]) => {
        onChange(next);
        setTask(next);
      }} />;
    }
    const { container } = render(<Project />);
    const missing = screen.getByTestId(`sg-cell-0-${field}`);
    const known = screen.getByTestId(`sg-cell-0-${opposite}`);
    const duration = screen.getByTestId('sg-cell-0-duration');
    const grid = screen.getByRole('grid', { name: 'Список задач' });
    fireEvent.click(missing);
    fireEvent.keyDown(grid, { key: 'Delete' });
    expect(missing).toHaveTextContent('–');
    expect(duration).toHaveTextContent('–');
    expect(known).toHaveTextContent(oppositeValue);
    expect(onChange.mock.lastCall?.[0].durationDays).toBeUndefined();

    fireEvent.click(duration);
    fireEvent.keyDown(grid, { key: '2' });
    const editor = within(duration).getByTestId('sg-editor-input');
    expect(missing).toHaveTextContent(value);
    fireEvent.keyDown(editor, { key: 'Enter' });
    expect(missing).toHaveTextContent(value);
    expect(known).toHaveTextContent(oppositeValue);
    expect(duration).toHaveTextContent('2 д');
    expect(container.querySelector('.gantt-partial-task')).toBeNull();
  });

  it('uses the existing estimate when the same duration is entered for an open task', () => {
    const onTasksChange = vi.fn();
    render(<GanttChart tasks={[{ id: 'open', name: 'Работа', startDate: '2026-02-13', durationDays: 2 }]}
      showTaskList businessDays onTasksChange={onTasksChange} />);
    const duration = screen.getByTestId('sg-cell-0-duration');
    fireEvent.click(duration);
    fireEvent.keyDown(screen.getByRole('grid', { name: 'Список задач' }), { key: '2' });
    fireEvent.keyDown(within(duration).getByTestId('sg-editor-input'), { key: 'Enter' });
    expect(onTasksChange).toHaveBeenCalledOnce();
    expect(onTasksChange.mock.calls[0][0]).toMatchObject([{ startDate: '2026-02-13', endDate: '2026-02-16' }]);
  });

  it.each([
    ['startDate', '2026-02-13', false, '2026-02-13', '2026-02-15', 3, 'task'],
    ['endDate', '2026-02-17', true, '2026-02-12', '2026-02-17', 3, 'task'],
    ['endDate', '2026-02-17', false, '2026-02-17', '2026-02-17', 0, 'milestone'],
  ] as const)('completes the drafted range when selecting %s at %s', (field, date, businessDays, startDate, endDate, durationDays, type) => {
    const onTasksChange = vi.fn();
    const onScheduleIntent = vi.fn();
    vi.setSystemTime(new Date('2026-02-01T12:00:00Z'));
    try {
      render(<GanttChart tasks={[{ id: 'open', name: 'Работа', durationDays }]}
        customDays={[{ date: new Date('2026-02-16'), type: 'weekend' }]} showTaskList businessDays={businessDays}
        onTasksChange={onTasksChange} onScheduleIntent={onScheduleIntent} />);
      const cell = screen.getByTestId(`sg-cell-0-${field}`);
      fireEvent.click(within(cell).getByRole('button', { name: /Открыть календарь/ }));
      fireEvent.click(screen.getByRole('dialog').querySelector(`[data-day="${date}"]`)!);
    } finally {
      vi.useRealTimers();
    }
    expect(onTasksChange).toHaveBeenCalledExactlyOnceWith([expect.objectContaining({ startDate, endDate })]);
    expect(onTasksChange.mock.calls[0][0][0].type ?? 'task').toBe(type);
    expect(onScheduleIntent).not.toHaveBeenCalled();
  });

  it('uses the duration for a one-column paste and keeps both dates from a pasted range', async () => {
    const onTaskListBatchEdit = vi.fn();
    const onTasksChange = vi.fn();
    render(<GanttChart tasks={[{ id: 'open', name: 'Работа', durationDays: 15 }]}
      showTaskList businessDays={false} onTasksChange={onTasksChange} onScheduleIntent={vi.fn()}
      onTaskListBatchEdit={onTaskListBatchEdit} />);
    const grid = screen.getByRole('grid', { name: 'Список задач' });
    const start = screen.getByTestId('sg-cell-0-startDate');
    fireEvent.click(start);
    fireEvent.paste(grid, { clipboardData: { getData: () => '2026-12-10' } });
    expect(onTasksChange).toHaveBeenCalledExactlyOnceWith([expect.objectContaining({ startDate: '2026-12-10', endDate: '2026-12-24' })]);

    fireEvent.click(start);
    fireEvent.paste(grid, { clipboardData: { getData: () => '2026-12-10\t2026-12-17' } });
    await waitFor(() => expect(onTaskListBatchEdit).toHaveBeenCalledExactlyOnceWith([
      expect.objectContaining({ task: expect.objectContaining({ startDate: '2026-12-10', endDate: '2026-12-17' }) }),
    ]));
  });

  it('completes the range when a duration-only task gets its end date from the timeline', () => {
    const onTasksChange = vi.fn();
    render(<GanttChart tasks={[{ id: 'open', name: 'Работа', durationDays: 15 }]}
      dateRange={{ start: new Date('2026-12-01'), end: new Date('2026-12-31') }} businessDays={false}
      onTasksChange={onTasksChange} onScheduleIntent={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Назначить даты' }));
    const calendar = screen.getByRole('dialog');
    fireEvent.click(within(calendar).getByRole('button', { name: /^Окончание,/ }));
    fireEvent.click(calendar.querySelector('[data-day="2026-12-25"]')!);
    expect(onTasksChange).toHaveBeenCalledExactlyOnceWith([expect.objectContaining({ startDate: '2026-12-11', endDate: '2026-12-25' })]);
  });

  it('marks the known date and previews a continuous range while picking the missing end', () => {
    function Project() {
      const [task, setTask] = React.useState<Task>({ id: 'open', name: 'Опалубка', startDate: '2026-02-11' });
      return <GanttChart tasks={[task]} showTaskList businessDays={false} onTasksChange={([next]) => setTask(next)} />;
    }
    render(<Project />);
    const cell = screen.getByTestId('sg-cell-0-endDate');
    fireEvent.click(within(cell).getByRole('button', { name: /Открыть календарь/ }));
    const calendar = screen.getByRole('dialog');
    const day = (iso: string) => calendar.querySelector(`button[data-day="${iso}"]`)!;
    const start = day('2026-02-11');
    const middle = day('2026-02-28');
    const finish = day('2026-03-02');
    expect(start).toHaveAttribute('data-range-start');
    expect(start).toHaveAttribute('tabindex', '0');
    expect(start).not.toHaveAttribute('data-in-range');
    expect(day('2026-02-10')).toBeDisabled();

    fireEvent.pointerOver(finish);
    expect(start).toHaveAttribute('data-in-range');
    expect(middle).toHaveAttribute('data-in-range');
    expect(middle).not.toHaveAttribute('data-range-start');
    expect(middle).not.toHaveAttribute('data-range-end');
    expect(finish).toHaveAttribute('data-range-end');
    expect(finish).toHaveAttribute('data-range-preview');
    expect(day('2026-03-03')).not.toHaveAttribute('data-in-range');
    expect(cell).toHaveTextContent('–');

    fireEvent.pointerOut(finish, { relatedTarget: within(calendar).getByRole('button', { name: /^Начало,/ }) });
    expect(finish).not.toHaveAttribute('data-range-end');
    fireEvent.keyDown(start, { key: 'ArrowRight' });
    expect(day('2026-02-12')).toHaveAttribute('data-range-preview');
    fireEvent.click(finish);
    expect(cell).toHaveTextContent('02.03.26');
    expect(middle).toHaveAttribute('data-in-range');
    expect(finish).toHaveAttribute('data-range-end');
    expect(finish).not.toHaveAttribute('data-range-preview');
  });

  it('assigns both dates from the timeline and keeps row dividers before scheduling', () => {
    function Project() {
      const [task, setTask] = React.useState<Task>({ id: 'draft', name: 'Разметка' });
      return <GanttChart tasks={[task]} businessDays={false} onTasksChange={([next]) => setTask(next)} />;
    }
    const { container } = render(<Project />);
    expect(container.querySelector('.gantt-incomplete-row[data-gantt-task-row-id="draft"]')).toHaveClass('gantt-tr-row');
    fireEvent.click(screen.getByRole('button', { name: 'Назначить даты' }));
    const calendar = screen.getByRole('dialog');
    expect(within(calendar).getByRole('button', { name: '+1', exact: true })).toBeDisabled();
    const first = calendar.querySelector<HTMLButtonElement>('[data-day]:not([disabled])')!;
    const firstDate = first.dataset.day!;
    fireEvent.click(first);
    expect(screen.getByRole('dialog')).toBe(calendar);
    expect(within(calendar).getByRole('button', { name: /^Окончание,/ })).toHaveAttribute('aria-pressed', 'true');
    expect(calendar.querySelector(`[data-day="${firstDate}"]`)).toHaveAttribute('data-range-start');
    expect(within(calendar).getByRole('button', { name: '+1', exact: true })).toBeDisabled();
    expect(container.querySelector('.gantt-incomplete-row[data-gantt-task-row-id="draft"]')).toHaveClass('gantt-tr-row');
    const nextDate = new Date(firstDate);
    nextDate.setUTCDate(nextDate.getUTCDate() + 3);
    fireEvent.click(calendar.querySelector(`[data-day="${nextDate.toISOString().slice(0, 10)}"]`)!);
    expect(container.querySelector('.gantt-incomplete-row')).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it.each(['startDate', 'endDate'] as const)('moves only the known %s and displays a fixed marker when pinned', field => {
    const task = { id: 'partial', name: 'Открытая работа', [field]: '2026-02-10', durationDays: 3 };
    const onTasksChange = vi.fn();
    const { container, rerender } = render(<GanttChart tasks={[task]} onTasksChange={onTasksChange} dayWidth={30} businessDays={false} />);
    const bar = container.querySelector('.gantt-partial-task')!;
    const pointer = (type: string, x: number) => Object.assign(
      new MouseEvent(type, { bubbles: true, clientX: x }),
      { pointerId: 1, isPrimary: true },
    );
    fireEvent(bar, pointer('pointerdown', 60));
    fireEvent(bar, pointer('pointermove', 90));
    fireEvent(bar, pointer('pointerup', 90));
    expect(onTasksChange).toHaveBeenCalledOnce();
    expect(onTasksChange.mock.calls[0][0]).toMatchObject([{
      ...task, [field]: '2026-02-11', [field === 'startDate' ? 'endDate' : 'startDate']: undefined,
    }]);

    const fixed = field === 'startDate' ? 'fixedStartDate' : 'fixedEndDate';
    rerender(<GanttChart tasks={[{ ...task, [fixed]: '2026-02-10' }]} onTasksChange={onTasksChange} dayWidth={30} businessDays={false} />);
    expect(container.querySelector('.gantt-tr-fixedBoundary')).toBeInTheDocument();
    expect(bar).not.toHaveAttribute('data-movable');
  });

  it.each(['startDate', 'endDate'] as const)('moves dependency arrows during a drag of a %s-only bar and restores them on cancel', field => {
    const type = field === 'startDate' ? 'SS' : 'FF';
    const partial: Task = {
      id: 'partial', name: 'Open', [field]: '2026-02-10',
      dependencies: [{ taskId: 'a', type, lag: 0 }],
    };
    const onTasksChange = vi.fn();
    const { container } = render(<GanttChart tasks={[tasks[0], partial]}
      onTasksChange={onTasksChange} dayWidth={30} businessDays={false} />);
    const bar = container.querySelector<HTMLElement>('.gantt-partial-task')!;
    const position = () => bar.style.getPropertyValue('--gantt-partial-anchor');
    const path = () => container.querySelector('.gantt-dependency-path')?.getAttribute('d');
    const originalPath = path();
    const originalPosition = position();
    expect(originalPath).toBeTruthy();
    const pointer = (type: string, x: number) => Object.assign(
      new MouseEvent(type, { bubbles: true, clientX: x }),
      { pointerId: 1, isPrimary: true },
    );

    fireEvent(bar, pointer('pointerdown', 60));
    fireEvent(bar, pointer('pointermove', 90));
    expect(path()).not.toBe(originalPath);
    expect(parseFloat(position())).toBe(parseFloat(originalPosition) + 30);
    expect(onTasksChange).not.toHaveBeenCalled();
    fireEvent(bar, pointer('pointercancel', 90));
    expect(path()).toBe(originalPath);
    expect(position()).toBe(originalPosition);

    fireEvent(bar, pointer('pointerdown', 60));
    fireEvent(bar, pointer('pointermove', 90));
    fireEvent(bar, pointer('pointerup', 90));
    expect(onTasksChange).toHaveBeenCalledExactlyOnceWith([{
      ...partial, [field]: '2026-02-11',
      dependencies: [{ taskId: 'a', type, lag: field === 'startDate' ? 9 : 5 }],
    }]);
  });

  it('moves an open successor during a regular bar drag and commits its known date', async () => {
    const open: Task = {
      id: 'open', name: 'Открытая работа', startDate: '2026-02-07',
      dependencies: [{ taskId: 'a', type: 'FS', lag: 0 }],
    };
    const onTasksChange = vi.fn();
    const { container } = render(<GanttChart tasks={[tasks[0], open]} onTasksChange={onTasksChange}
      dayWidth={30} businessDays={false} />);
    const predecessor = container.querySelector<HTMLElement>('.gantt-tr-taskBar[data-taskbar]')!;
    const bar = container.querySelector<HTMLElement>('.gantt-partial-task')!;
    const position = () => parseFloat(bar.style.getPropertyValue('--gantt-partial-anchor'));
    const before = position();
    vi.spyOn(predecessor, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 150, 24));
    fireEvent.mouseDown(predecessor, { clientX: 75, button: 0 });
    fireEvent.mouseMove(window, { clientX: 105, buttons: 1 });
    await waitFor(() => expect(position()).toBe(before + 30));
    expect(onTasksChange).not.toHaveBeenCalled();
    fireEvent.mouseUp(window, { clientX: 105, button: 0 });
    expect(onTasksChange).toHaveBeenCalledOnce();
    expect(onTasksChange.mock.calls[0][0]).toContainEqual(expect.objectContaining({
      id: 'open', startDate: '2026-02-08', endDate: undefined,
    }));
  });

  it.each([false, true])('moves a collapsed subtree via the grid gutter (locked: %s)', locked => {
    const tree = [{ ...tasks[0], id: 'p', name: 'Parent', locked }, { ...tasks[0], parentId: 'p' }, tasks[1]];
    const onReorder = vi.fn();
    const { container } = render(<GanttChart tasks={tree} showTaskList collapsedParentIds={new Set(['p'])} onReorder={onReorder} />);
    const [parent, target] = positionGridRows();
    if (locked) {
      fireEvent.mouseDown(parent.querySelector('[data-sg-row-drag-handle]')!, { button: 0, clientY: 60 });
      fireEvent.mouseMove(window, { clientY: 100 });
      expect(target).not.toHaveAttribute('data-sg-row-drop');
      fireEvent.mouseUp(window, { button: 0, clientY: 100 });
      expect(onReorder).not.toHaveBeenCalled();
    }
    fireEvent.mouseDown(parent.querySelector('[data-sg-row-drag-handle]')!, { button: 0, clientY: 60 });
    fireEvent.mouseMove(window, { clientY: 116 });
    expect(target).toHaveAttribute('data-sg-row-drop', 'end');
    fireEvent.mouseUp(window, { button: 0, clientY: 116 });
    expect(onReorder).toHaveBeenCalledOnce();
    const [ordered, moved, nextParent] = onReorder.mock.calls[0];
    expect(ordered.map((task: Task) => task.id)).toEqual(['b', 'p', 'a']);
    expect(ordered[2].parentId).toBe('p');
    expect([moved, nextParent]).toEqual(['p', undefined]);
    expect(container.querySelector('[data-sg-row-drop]')).toBeNull();
  });

  it.each([118, 122])('uses the same gap target and parent on either side of y=120 (released at %s)', dropY => {
    const tree = [
      { ...tasks[0], id: 'p', name: 'Parent' }, { ...tasks[0], parentId: 'p' },
      tasks[1], { ...tasks[1], id: 'c', name: 'Moved' },
    ];
    const onReorder = vi.fn();
    render(<GanttChart tasks={tree} showTaskList onReorder={onReorder} />);
    const [, lastChild, nextRoot, moved] = positionGridRows();
    fireEvent.mouseDown(moved.querySelector('[data-sg-row-drag-handle]')!, { button: 0, clientY: 180 });
    for (const clientY of [118, 122]) {
      fireEvent.mouseMove(window, { clientY });
      expect(lastChild).not.toHaveAttribute('data-sg-row-drop');
      expect(nextRoot).toHaveAttribute('data-sg-row-drop', 'before');
    }
    fireEvent.mouseUp(window, { button: 0, clientY: dropY });
    expect(onReorder).toHaveBeenCalledOnce();
    const [ordered, movedId, nextParent] = onReorder.mock.calls[0];
    expect(ordered.map((task: Task) => task.id)).toEqual(['p', 'a', 'c', 'b']);
    expect([movedId, nextParent]).toEqual(['c', undefined]);
  });

  it.each([false, true])('nests the dragged row when hovering the middle of the target (collapsed group: %s)', isGroup => {
    const tree = isGroup
      ? [tasks[1], { ...tasks[0], id: 'child', parentId: 'b' }, tasks[0]]
      : [tasks[1], tasks[0]];
    const onReorder = vi.fn();
    render(<GanttChart tasks={tree} showTaskList onReorder={onReorder}
      collapsedParentIds={isGroup ? new Set(['b']) : undefined} />);
    const [target, moved] = positionGridRows();
    fireEvent.mouseDown(moved.querySelector('[data-sg-row-drag-handle]')!, { button: 0, clientY: 100 });
    fireEvent.mouseMove(window, { clientY: 60 });
    expect(target).toHaveAttribute('data-sg-row-drop', 'inside');
    fireEvent.mouseUp(window, { button: 0, clientY: 60 });
    expect(onReorder).toHaveBeenCalledOnce();
    const [ordered, movedId, nextParent] = onReorder.mock.calls[0];
    expect(ordered.map((task: Task) => task.id)).toEqual(isGroup ? ['b', 'child', 'a'] : ['b', 'a']);
    expect([movedId, nextParent]).toEqual(['a', 'b']);
    expect(ordered.at(-1).parentId).toBe('b');
  });

  it('selects duration on click and routes native keyboard edits through the scheduling intent', () => {
    const onScheduleIntent = vi.fn();
    const onTasksChange = vi.fn();
    render(<GanttChart tasks={tasks} showTaskList businessDays={false} onScheduleIntent={onScheduleIntent} onTasksChange={onTasksChange} />);
    const cell = screen.getByTestId('sg-cell-0-duration');
    fireEvent.click(cell);
    expect(cell).toHaveAttribute('data-active', 'true');
    expect(within(cell).queryByTestId('sg-editor-input')).toBeNull();
    fireEvent.keyDown(screen.getByRole('grid', { name: 'Список задач' }), { key: '7' });
    const editor = within(cell).getByTestId('sg-editor-input');
    expect(editor).toHaveAttribute('contenteditable');
    fireEvent.keyDown(editor, { key: 'Enter' });
    expect(onScheduleIntent).toHaveBeenCalledExactlyOnceWith({
      type: 'change_duration', taskId: 'a', duration: 7, anchor: 'start', taskType: 'task',
    });
    expect(onTasksChange).not.toHaveBeenCalled();
  });

  it('uses the known finish as the duration anchor in controlled scheduling', () => {
    const onScheduleIntent = vi.fn();
    const onTasksChange = vi.fn();
    render(<GanttChart tasks={[{ id: 'end-only', name: 'Работа', endDate: '2026-02-16' }]}
      showTaskList businessDays onScheduleIntent={onScheduleIntent} onTasksChange={onTasksChange} />);
    const duration = screen.getByTestId('sg-cell-0-duration');
    fireEvent.click(duration);
    fireEvent.keyDown(screen.getByRole('grid', { name: 'Список задач' }), { key: '2' });
    fireEvent.keyDown(within(duration).getByTestId('sg-editor-input'), { key: 'Enter' });
    expect(onScheduleIntent).toHaveBeenCalledExactlyOnceWith({
      type: 'change_duration', taskId: 'end-only', duration: 2, anchor: 'end', taskType: 'task',
    });
    expect(onTasksChange).not.toHaveBeenCalled();
  });

  it('edits progress as native cell text', () => {
    const onTasksChange = vi.fn();
    render(<GanttChart tasks={tasks} showTaskList onTasksChange={onTasksChange} />);
    const cell = screen.getByTestId('sg-cell-0-progress');
    fireEvent.click(cell);
    fireEvent.keyDown(screen.getByRole('grid', { name: 'Список задач' }), { key: '7' });
    const editor = within(cell).getByTestId('sg-editor-input');
    expect(editor).toHaveAttribute('contenteditable', 'true');
    editor.textContent = '70';
    fireEvent.input(editor);
    fireEvent.keyDown(editor, { key: 'Enter' });
    expect(onTasksChange).toHaveBeenCalledExactlyOnceWith([{ ...tasks[0], progress: 70 }]);
  });

  it('edits and pastes additional text columns through the grid', () => {
    const ownedTasks = tasks.map(task => ({ ...task, owner: 'Ким' }));
    const onTasksChange = vi.fn();
    render(<GanttChart tasks={ownedTasks} showTaskList onTasksChange={onTasksChange} additionalColumns={[{
      id: 'owner', header: 'Ответственный', editable: true,
      renderCell: ({ task }) => task.owner,
      textEditor: { getValue: task => task.owner, setValue: (_, owner) => ({ owner }) },
    }]} />);
    const grid = screen.getByRole('grid', { name: 'Список задач' });
    const cell = screen.getByTestId('sg-cell-0-owner');
    fireEvent.click(cell);
    fireEvent.keyDown(grid, { key: 'Enter' });
    const editor = within(cell).getByTestId('sg-editor-input');
    expect(editor).toHaveAttribute('contenteditable', 'true');
    expect(editor).toHaveTextContent('Ким');
    editor.textContent = 'Орлов';
    fireEvent.input(editor);
    fireEvent.keyDown(editor, { key: 'Enter' });
    expect(onTasksChange).toHaveBeenCalledExactlyOnceWith([{ ...ownedTasks[0], owner: 'Орлов' }]);

    onTasksChange.mockClear();
    fireEvent.click(cell);
    fireEvent.paste(grid, { clipboardData: { getData: () => 'Орлов\nЛебедева' } });
    expect(onTasksChange).toHaveBeenCalledExactlyOnceWith([
      { ...ownedTasks[0], owner: 'Орлов' },
      { ...ownedTasks[1], owner: 'Лебедева' },
    ]);
  });

  it('scrolls to a clicked task name and opens its inline menu without scrolling again', () => {
    const onSelect = vi.fn();
    const { container } = render(<GanttChart tasks={tasks} showTaskList dayWidth={25}
      dateRange={{ start: new Date('2026-02-02'), end: new Date('2026-02-28') }}
      taskListMenuCommands={[{ id: 'details', label: 'Детали', onSelect }]} />);
    const scrollTo = vi.fn();
    Object.defineProperty(container.querySelector('.gantt-scrollContainer')!, 'scrollTo', { value: scrollTo });

    expect(screen.queryByTestId('sg-colheader-actions')).toBeNull();
    const nameCell = screen.getByTestId('sg-cell-1-name');
    fireEvent.click(nameCell);
    expect(nameCell).toHaveAttribute('data-active', 'true');
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ left: 125, behavior: 'smooth' });

    const menuTrigger = within(nameCell).getByRole('button', { name: 'Действия: B' });
    fireEvent.click(menuTrigger);
    fireEvent.click(screen.getByRole('button', { name: 'Детали' }));
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: 'b' }));
    expect(scrollTo).toHaveBeenCalledOnce();
  });

  it('cascades a pasted progress value from a parent to its collapsed children', () => {
    const tree = [{ ...tasks[0], id: 'p', name: 'Parent', endDate: tasks[1].endDate }, { ...tasks[0], parentId: 'p' }, { ...tasks[1], parentId: 'p' }];
    const onTasksChange = vi.fn();
    render(<GanttChart tasks={tree} showTaskList collapsedParentIds={new Set(['p'])} onTasksChange={onTasksChange} />);
    fireEvent.click(screen.getByTestId('sg-cell-0-progress'));
    fireEvent.paste(screen.getByRole('grid', { name: 'Список задач' }), { clipboardData: { getData: () => '100' } });
    expect(onTasksChange).toHaveBeenCalledExactlyOnceWith(tree.map(task => ({ ...task, progress: 100 })));
  });

  it('leaves hidden selected tasks selected when a visible row is checked', () => {
    const tree = [{ ...tasks[0], id: 'p', name: 'Parent' }, { ...tasks[0], parentId: 'p' }, tasks[1]];
    const onSelectedTaskIdsChange = vi.fn();
    render(<GanttChart tasks={tree} showTaskList enableTaskMultiSelect collapsedParentIds={new Set(['p'])}
      selectedTaskIds={new Set(['a'])} onSelectedTaskIdsChange={onSelectedTaskIdsChange} />);
    fireEvent.click(within(screen.getByTestId('sg-rowheader-1')).getByRole('checkbox'));
    expect(onSelectedTaskIdsChange).toHaveBeenCalledExactlyOnceWith(new Set(['a', 'b']));
  });

  it('creates a dependency with the clicked row as the successor in the default pick mode', () => {
    const onTasksChange = vi.fn();
    const { container } = render(<GanttChart tasks={tasks} showTaskList businessDays={false} onTasksChange={onTasksChange} />);
    fireEvent.click(within(screen.getByTestId('sg-cell-0-dependencies')).getByRole('button', { name: 'Добавить связь' }));
    fireEvent.click(container.querySelector('[data-testid="sg-cell-1-dependencies"] .gantt-tl-cell-deps')!);
    expect(onTasksChange).toHaveBeenCalledOnce();
    expect(onTasksChange.mock.calls[0][0]).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'b', dependencies: [{ taskId: 'a', type: 'FS', lag: 0 }] }),
    ]));
  });

  it.each([
    [{ startDate: '2026-02-10' }, { startDate: '2026-02-07', endDate: undefined }],
    [{ endDate: '2026-02-10' }, { startDate: undefined, endDate: '2026-02-10' }],
  ])('adds a table link while preserving open dates (%j)', (bounds, expected) => {
    const items: Task[] = [
      { id: 'a', name: 'A', endDate: '2026-02-06' },
      { id: 'b', name: 'B', ...bounds },
    ];
    const onTasksChange = vi.fn();
    const { container } = render(<GanttChart tasks={items} showTaskList businessDays={false} onTasksChange={onTasksChange} />);
    fireEvent.click(within(screen.getByTestId('sg-cell-0-dependencies')).getByRole('button', { name: 'Добавить связь' }));
    fireEvent.click(container.querySelector('[data-testid="sg-cell-1-dependencies"] .gantt-tl-cell-deps')!);
    expect(onTasksChange).toHaveBeenCalledOnce();
    expect(onTasksChange.mock.calls[0][0]).toMatchObject([{
      id: 'b', ...expected, dependencies: [{ taskId: 'a', type: 'FS', lag: 0 }],
    }]);
  });

  it('persists a link before requesting a schedule update for a single known date', () => {
    const items: Task[] = [
      { id: 'a', name: 'A', endDate: '2026-02-06' },
      { id: 'b', name: 'B', startDate: '2026-02-10' },
    ];
    const onTasksChange = vi.fn();
    const onScheduleIntent = vi.fn();
    const { container } = render(<GanttChart tasks={items} showTaskList businessDays={false}
      onTasksChange={onTasksChange} onScheduleIntent={onScheduleIntent} />);
    fireEvent.click(within(screen.getByTestId('sg-cell-0-dependencies')).getByRole('button', { name: 'Добавить связь' }));
    fireEvent.click(container.querySelector('[data-testid="sg-cell-1-dependencies"] .gantt-tl-cell-deps')!);
    expect(onTasksChange).toHaveBeenCalledOnce();
    expect(onTasksChange.mock.calls[0][0]).toMatchObject([{
      id: 'b', startDate: '2026-02-10', endDate: undefined, dependencies: [{ taskId: 'a', type: 'FS', lag: 0 }],
    }]);
    expect(onScheduleIntent).toHaveBeenCalledExactlyOnceWith({
      type: 'resize_task', taskId: 'b', anchor: 'end', date: '2026-02-07',
    });
    expect(onTasksChange.mock.invocationCallOrder[0]).toBeLessThan(onScheduleIntent.mock.invocationCallOrder[0]);
  });

  it('applies a rectangular paste once with both task changes', () => {
    const onTasksChange = vi.fn();
    const { container } = render(<GanttChart tasks={tasks} showTaskList businessDays={false} onTasksChange={onTasksChange} />);
    paste(container);
    expect(onTasksChange).toHaveBeenCalledTimes(1);
    expect(onTasksChange.mock.calls[0][0]).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'a', name: 'Site', startDate: '2026-02-03', endDate: '2026-02-07' }),
      expect.objectContaining({ id: 'b', name: 'Foundation', startDate: '2026-02-10', endDate: '2026-02-19' }),
    ]));
  });
  it('routes one date through the existing controlled schedule intent', () => {
    const onScheduleIntent = vi.fn(); const onTasksChange = vi.fn();
    const { container } = render(<GanttChart tasks={tasks} showTaskList businessDays={false} onTasksChange={onTasksChange} onScheduleIntent={onScheduleIntent} />);
    fireEvent.click(container.querySelector('[data-testid="sg-cell-0-startDate"]')!);
    fireEvent.paste(container.querySelector('[data-sg]')!, { clipboardData: { getData: () => '03.02.2026' } });
    expect(onScheduleIntent).toHaveBeenCalledWith({ type: 'resize_task', taskId: 'a', anchor: 'end', date: '2026-02-03' });
    expect(onTasksChange).not.toHaveBeenCalled();
  });
  it('rejects a multi-date paste without emitting stale controlled intents', () => {
    const onTasksChange = vi.fn(); const onScheduleIntent = vi.fn();
    const { container } = render(<GanttChart tasks={tasks} showTaskList businessDays={false} onTasksChange={onTasksChange} onScheduleIntent={onScheduleIntent} />);
    paste(container);
    expect(onScheduleIntent).not.toHaveBeenCalled(); expect(onTasksChange).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent('Пакетное изменение дат');
  });

  it('lets the user dismiss a failed batch and shows a subsequent rejection', async () => {
    const error = 'Даты задачи «Foundation» противоречат зависимости';
    const onTasksChange = vi.fn();
    const onTaskListBatchEdit = vi.fn().mockRejectedValue(new Error(error));
    const { container } = render(<GanttChart tasks={tasks} showTaskList businessDays={false}
      onTasksChange={onTasksChange} onTaskListBatchEdit={onTaskListBatchEdit} />);

    paste(container);
    expect(await screen.findByRole('status')).toHaveTextContent(error);
    fireEvent.click(screen.getByRole('button', { name: 'Закрыть сообщение об ошибке' }));
    expect(screen.queryByRole('status')).toBeNull();
    expect(onTaskListBatchEdit).toHaveBeenCalledTimes(1);
    expect(onTasksChange).not.toHaveBeenCalled();

    paste(container);
    expect(await screen.findByRole('status')).toHaveTextContent(error);
    expect(onTaskListBatchEdit).toHaveBeenCalledTimes(2);
  });

  it('sends one direct controlled batch before cascades and delegates keyboard undo', async () => {
    const onTasksChange = vi.fn(); const onScheduleIntent = vi.fn();
    const onTaskListBatchEdit = vi.fn();
    const { container } = render(<GanttChart tasks={tasks} showTaskList businessDays={false}
      onTasksChange={onTasksChange} onScheduleIntent={onScheduleIntent} onTaskListBatchEdit={onTaskListBatchEdit} />);
    paste(container);
    await waitFor(() => expect(onTaskListBatchEdit).toHaveBeenCalledExactlyOnceWith([
      { previous: expect.objectContaining(tasks[0]), task: expect.objectContaining({ id: 'a', name: 'Site', startDate: '2026-02-03', endDate: '2026-02-07' }) },
      { previous: expect.objectContaining(tasks[1]), task: expect.objectContaining({ id: 'b', name: 'Foundation', startDate: '2026-02-10', endDate: '2026-02-19' }) },
    ]));
    expect(onTasksChange).not.toHaveBeenCalled();
    expect(onScheduleIntent).not.toHaveBeenCalled();
    expect(fireEvent.keyDown(screen.getByRole('grid', { name: 'Список задач' }), { key: 'z', ctrlKey: true })).toBe(true);
  });

  it('preserves fractional percentages with a comma or a dot in a controlled batch', async () => {
    const onTaskListBatchEdit = vi.fn();
    const { container } = render(<GanttChart tasks={tasks} showTaskList onTasksChange={vi.fn()}
      onScheduleIntent={vi.fn()} onTaskListBatchEdit={onTaskListBatchEdit} />);
    fireEvent.click(screen.getByTestId('sg-cell-0-progress'));
    fireEvent.paste(container.querySelector('[data-sg]')!, { clipboardData: { getData: () => '25,5\n50.25' } });
    await waitFor(() => expect(onTaskListBatchEdit.mock.calls[0][0].map(({ task }: { task: Task }) => task.progress)).toEqual([25.5, 50.25]));
  });

  it.each(['Ctrl+Enter', 'paste'])('reports durations when filling the duration column with %s', async (method) => {
    const onTasksChange = vi.fn();
    const onTaskListBatchEdit = vi.fn();
    const { container } = render(<GanttChart tasks={tasks} showTaskList businessDays={false}
      onTasksChange={onTasksChange} onTaskListBatchEdit={onTaskListBatchEdit} />);
    const cell = screen.getByTestId('sg-cell-0-duration');
    const grid = container.querySelector('[data-sg]')!;
    fireEvent.click(cell);
    if (method === 'Ctrl+Enter') {
      fireEvent.keyDown(grid, { key: 'ArrowDown', shiftKey: true });
      fireEvent.keyDown(grid, { key: '1' });
      const editor = within(cell).getByTestId('sg-editor-input');
      editor.textContent = '15';
      fireEvent.input(editor);
      fireEvent.keyDown(editor, { key: 'Enter', ctrlKey: true });
    } else {
      fireEvent.paste(grid, { clipboardData: { getData: () => '15\n15' } });
    }
    await waitFor(() => expect(onTaskListBatchEdit).toHaveBeenCalledOnce());
    expect(onTaskListBatchEdit.mock.calls[0][0].map((row: { durationIntent?: unknown }) => row.durationIntent)).toEqual(
      tasks.map(task => ({ type: 'change_duration', taskId: task.id, duration: 15, anchor: 'start', taskType: 'task' })),
    );
    expect(onTasksChange).not.toHaveBeenCalled();
  });

  it('selects a compound cell on click and commits its nested fields together', async () => {
    const onTaskListBatchEdit = vi.fn();
    const onTasksChange = vi.fn();
    const measured = tasks.map(task => ({ ...task, quantity: '100', unit: 'м²' }));
    render(<GanttChart tasks={measured} showTaskList onTasksChange={onTasksChange} onTaskListBatchEdit={onTaskListBatchEdit}
      additionalColumns={[{
        id: 'volume', header: 'Объём', editable: true,
        renderCell: ({ task }) => `${task.quantity} ${task.unit}`,
        rowEditor: [
          { id: 'quantity', title: 'Объём', width: 96, getValue: row => row.quantity, setValue: (row, quantity) => ({ ...row, quantity }) },
          { id: 'unit', title: 'Ед. изм.', width: 96, getValue: row => row.unit, setValue: (row, unit) => ({ ...row, unit }) },
        ],
      }]} />);
    const grid = screen.getByRole('grid', { name: 'Список задач' });
    const cell = screen.getByTestId('sg-cell-0-volume');
    fireEvent.click(cell);
    expect(screen.queryByTestId('sg-group-row-editor')).toBeNull();
    fireEvent.keyDown(grid, { key: '2' });
    let panel = screen.getByTestId('sg-group-row-editor');
    let input = within(panel).getByTestId('sg-editor-input');
    expect(input).toHaveTextContent('2');
    input.textContent = '230';
    fireEvent.input(input);
    fireEvent.keyDown(input, { key: 'Tab' });
    expect(onTaskListBatchEdit).not.toHaveBeenCalled();
    fireEvent.keyDown(within(panel).getByRole('grid'), { key: 'к' });
    input = within(panel).getByTestId('sg-editor-input');
    input.textContent = 'кг';
    fireEvent.input(input);
    fireEvent.keyDown(input, { key: 'Tab' });
    await waitFor(() => expect(onTaskListBatchEdit).toHaveBeenCalledExactlyOnceWith([
      { previous: expect.objectContaining({ quantity: '100', unit: 'м²' }), task: expect.objectContaining({ quantity: '230', unit: 'кг' }) },
    ]));
    expect(screen.queryByTestId('sg-group-row-editor')).toBeNull();
    expect(onTasksChange).not.toHaveBeenCalled();

    fireEvent.keyDown(grid, { key: '4' });
    panel = screen.getByTestId('sg-group-row-editor');
    fireEvent.keyDown(within(panel).getByTestId('sg-editor-input'), { key: 'Tab' });
    fireEvent.keyDown(within(panel).getByRole('grid'), { key: 'Escape' });
    expect(screen.queryByTestId('sg-group-row-editor')).toBeNull();
    expect(onTaskListBatchEdit).toHaveBeenCalledTimes(1);
  });
  it('collapses the same children from grid and chart', () => {
    const tree = [{ ...tasks[0], id: 'p', name: 'Parent' }, { ...tasks[1], parentId: 'p' }];
    const { container } = render(<GanttChart tasks={tree} showTaskList onTasksChange={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Свернуть Parent' }));
    expect(container.querySelectorAll('[data-testid^="sg-row-"]')).toHaveLength(1);
    // The surviving row is projected twice: the SimpleGrid row host in the task
    // list gutter and the chart bar row share the same task identity.
    expect(container.querySelectorAll('[data-gantt-task-row-id]')).toHaveLength(2);
  });

  it('toggles the selected group with Alt+Tilde without changing nested groups', () => {
    const tree = [
      { id: 'group', name: 'Group' },
      { id: 'nested', name: 'Nested', parentId: 'group' },
      { id: 'hidden', name: 'Hidden', parentId: 'nested' },
      { id: 'leaf', name: 'Leaf', parentId: 'group' },
      { id: 'other', name: 'Other' },
      { id: 'other-child', name: 'Other child', parentId: 'other' },
    ];
    const onTasksChange = vi.fn();
    const { container } = render(<GanttChart tasks={tree} showTaskList onTasksChange={onTasksChange} />);
    const grid = screen.getByRole('grid', { name: 'Список задач' });
    const row = (id: string) => container.querySelector(`tr[data-gantt-task-row-id="${id}"]`);
    const nameCell = (id: string) => row(id)!.querySelector('td[data-column-id="name"]')!;
    const shortcut = { key: '`', code: 'Backquote', altKey: true };

    fireEvent.click(nameCell('nested'));
    fireEvent.keyDown(grid, { ...shortcut, key: 'ё' });
    expect(row('hidden')).toBeNull();
    fireEvent.click(nameCell('group'));
    fireEvent.keyDown(grid, { key: '-', code: 'NumpadSubtract', altKey: true });
    expect(row('nested')).not.toBeNull();
    fireEvent.keyDown(grid, shortcut);
    fireEvent.keyDown(grid, { ...shortcut, repeat: true });
    expect(row('nested')).toBeNull();
    expect(row('leaf')).toBeNull();
    expect(row('other-child')).not.toBeNull();
    expect(nameCell('group')).toHaveAttribute('data-active', 'true');

    fireEvent.keyDown(grid, { key: '+', code: 'NumpadAdd', altKey: true });
    expect(row('nested')).toBeNull();
    fireEvent.keyDown(grid, shortcut);
    expect(row('nested')).not.toBeNull();
    expect(row('hidden')).toBeNull();
    expect(row('leaf')).not.toBeNull();
    expect(nameCell('group')).toHaveAttribute('data-active', 'true');

    fireEvent.keyDown(grid, { key: 'F2' });
    fireEvent.keyDown(screen.getByTestId('sg-editor-input'), shortcut);
    expect(row('leaf')).not.toBeNull();
    expect(onTasksChange).not.toHaveBeenCalled();
  });

  it('supports Alt+Tilde on the read-only task list', () => {
    const tree = [{ id: 'p', name: 'Parent' }, { id: 'c', name: 'Child', parentId: 'p' }];
    render(<GanttChart tasks={tree} showTaskList />);
    const grid = screen.getByRole('grid', { name: 'Список задач' });
    fireEvent.click(screen.getByTestId('sg-cell-0-name'));
    const shortcut = { key: '~', code: 'Backquote', altKey: true, shiftKey: true };
    fireEvent.keyDown(grid, shortcut);
    expect(screen.queryByTestId('sg-cell-1-name')).toBeNull();
    fireEvent.keyDown(grid, shortcut);
    expect(screen.getByTestId('sg-cell-1-name')).toHaveTextContent('Child');
  });
});
