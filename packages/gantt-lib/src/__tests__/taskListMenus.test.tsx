// START_MODULE_CONTRACT
// PURPOSE: Verify task-row actions and task-list column visibility menus.
// SCOPE: Native visibility drafts, dismissal, one-shot apply and recovery from an empty grid.
// INPUTS: GanttChart tasks and controlled or uncontrolled visibility settings.
// OUTPUTS: Assertions for visible cells, menu state and host callbacks.
// END_MODULE_CONTRACT
import React, { useState } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GanttChart, type Task } from '../components/GanttChart';
import type { TaskListColumnId } from '../components/TaskList/columns/types';

const tasks: Task[] = [
  { id: 'one', name: 'First task', startDate: '2026-04-10', endDate: '2026-04-15' },
  { id: 'two', name: 'Second task', startDate: '2026-04-16', endDate: '2026-04-18' },
];

describe('Task List menus', () => {
  it('opens the same row menu from the ellipsis and right-click, using the target task', () => {
    const onSelect = vi.fn();
    const onDelete = vi.fn();
    const { container } = render(
      <GanttChart
        tasks={tasks}
        showTaskList
        onDelete={onDelete}
        taskListMenuCommands={[{ id: 'custom', label: 'Custom action', onSelect }]}
        renderTaskListMenu={(context, commands) => <>
          {commands}
          <button onClick={() => { context.closeMenu(); context.delete?.(); }}>Delete task</button>
        </>}
      />,
    );
    const [first, second] = container.querySelectorAll<HTMLElement>('tr[data-gantt-task-row-id]');

    fireEvent.click(within(first).getByRole('button', { name: 'Действия: First task' }));
    fireEvent.click(screen.getByRole('button', { name: 'Custom action' }));
    expect(onSelect).toHaveBeenLastCalledWith(tasks[0]);

    const cell = within(second).getByTestId('sg-rowheader-1');
    expect(fireEvent.contextMenu(cell, { clientX: 120, clientY: 90 })).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Custom action' }));
    expect(onSelect).toHaveBeenLastCalledWith(tasks[1]);

    fireEvent.contextMenu(cell);
    fireEvent.click(screen.getByRole('button', { name: 'Delete task' }));
    expect(onDelete).toHaveBeenCalledOnce();
    expect(onDelete).toHaveBeenCalledWith(tasks[1].id);
    expect(screen.queryByRole('button', { name: 'Delete task' })).toBeNull();
  });

  it('leaves the grid cell menu available on rows with hidden task actions', () => {
    render(<GanttChart tasks={tasks} showTaskList hideTaskListRowActions
      taskListMenuCommands={[{ id: 'custom', label: 'Custom action', onSelect: vi.fn() }]} />);

    fireEvent.contextMenu(screen.getByTestId('sg-cell-0-name'));
    expect(screen.getByRole('menu', { name: 'Действия с ячейками' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Custom action' })).toBeNull();
  });

  it('applies several column changes together, including the open menu’s own column', () => {
    const { container } = render(<GanttChart tasks={tasks} showTaskList />);
    const headers = Array.from(container.querySelectorAll('thead th'));
    expect(headers.length).toBeGreaterThan(2);
    for (const header of headers) {
      expect(within(header).getByRole('button', { name: 'Видимость столбцов' })).toBeTruthy();
    }
    const start = within(screen.getByTestId('sg-colheader-startDate')).getByRole('button', { name: 'Видимость столбцов' });
    const end = within(screen.getByTestId('sg-colheader-endDate')).getByRole('button', { name: 'Видимость столбцов' });
    fireEvent.click(start);
    expect(start.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(end);
    expect(start.getAttribute('aria-expanded')).toBe('false');
    expect(end.getAttribute('aria-expanded')).toBe('true');

    fireEvent.click(screen.getByRole('checkbox', { name: 'Окончание' }));
    fireEvent.click(screen.getByRole('checkbox', { name: '%' }));
    expect(end.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByTestId('sg-colheader-endDate')).toBeTruthy();
    expect(screen.getByTestId('sg-colheader-progress')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Применить' }));
    expect(screen.queryByTestId('sg-colheader-endDate')).toBeNull();
    expect(screen.queryByTestId('sg-colheader-progress')).toBeNull();

    fireEvent.click(start);
    const progress = screen.getByRole('checkbox', { name: '%' });
    expect(progress).toHaveProperty('checked', false);
    fireEvent.click(progress);
    fireEvent.click(screen.getByRole('button', { name: 'Применить' }));
    expect(screen.getByTestId('sg-colheader-progress')).toBeTruthy();
    expect(screen.getByTestId('sg-cell-0-progress')).toBeTruthy();
  });

  it('restores a hidden custom column from the controlled empty header', () => {
    const initialHidden: TaskListColumnId[] = [
      'number', 'name', 'startDate', 'endDate', 'duration', 'progress', 'dependencies', 'owner',
    ];
    const onChange = vi.fn();
    function ControlledChart() {
      const [hidden, setHidden] = useState(initialHidden);
      return (
        <GanttChart tasks={tasks} showTaskList hiddenTaskListColumns={hidden}
          additionalColumns={[{ id: 'owner', header: 'Owner', renderCell: () => 'Team A' }]}
          onHiddenTaskListColumnsChange={next => { onChange(next); setHidden(next); }} />
      );
    }

    render(<ControlledChart />);
    fireEvent.click(screen.getByRole('button', { name: 'Видимость столбцов' }));
    const owner = screen.getByRole('checkbox', { name: 'Owner' });
    expect(owner).toHaveProperty('checked', false);
    fireEvent.click(owner);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Имя' }));
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.keyDown(owner, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'Видимость столбцов' }));
    expect(screen.getByRole('checkbox', { name: 'Owner' })).toHaveProperty('checked', false);
    expect(screen.getByRole('checkbox', { name: 'Имя' })).toHaveProperty('checked', false);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Owner' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Имя' }));
    fireEvent.click(screen.getByRole('button', { name: 'Применить' }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith(initialHidden.filter(id => id !== 'owner' && id !== 'name'));
    expect(screen.getAllByText('Team A')).toHaveLength(2);
  });
});
