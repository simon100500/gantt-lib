import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GanttChart, type Task } from '../components/GanttChart';
import { pickTaskDate, taskCell } from '../../test/taskGrid';

describe('GanttChart task-list date picker targeting', () => {
  it('applies a task-list date-picker change to the current task instead of the next one', () => {
    const initialTasks: Task[] = [
      {
        id: 'task-1',
        name: 'Current Task',
        startDate: '2026-03-13',
        endDate: '2026-03-16',
        progress: 0,
      },
      {
        id: 'task-2',
        name: 'Next Task',
        startDate: '2026-03-20',
        endDate: '2026-03-21',
        progress: 0,
      },
    ];

    const updates: Task[][] = [];

    const Harness = () => {
      const [tasks, setTasks] = React.useState(initialTasks);

      return (
        <GanttChart
          tasks={tasks}
          showTaskList={true}
          rowHeight={36}
          headerHeight={36}
          onTasksChange={(updatedTasks) => {
            updates.push(updatedTasks);
            setTasks((prev) => {
              const updatedMap = new Map(updatedTasks.map((task) => [task.id, task]));
              return prev.map((task) => updatedMap.get(task.id) ?? task);
            });
          }}
        />
      );
    };

    const { container } = render(<Harness />);

    expect(container.querySelectorAll('tr[data-gantt-task-row-id]')).toHaveLength(2);
    pickTaskDate(container, 'task-1', 'startDate', '2026-03-17');

    expect(updates.at(-1)).toEqual([
      expect.objectContaining({
        id: 'task-1',
        startDate: '2026-03-17',
        endDate: '2026-03-18',
      }),
    ]);

    expect(taskCell(container, 'task-1', 'startDate').textContent).toContain('17.03.26');
    expect(taskCell(container, 'task-2', 'startDate').textContent).toContain('20.03.26');
  });

  it('shifts a parent task from task-list date picker together with its child tasks', () => {
    const initialTasks: Task[] = [
      {
        id: 'parent',
        name: 'Parent',
        startDate: '2026-04-02',
        endDate: '2026-04-03',
        progress: 0,
      },
      {
        id: 'child',
        name: 'Child',
        startDate: '2026-04-02',
        endDate: '2026-04-03',
        progress: 0,
        parentId: 'parent',
      },
    ];

    const updates: Task[][] = [];

    const Harness = () => {
      const [tasks, setTasks] = React.useState(initialTasks);

      return (
        <GanttChart
          tasks={tasks}
          showTaskList={true}
          rowHeight={36}
          headerHeight={36}
          onTasksChange={(updatedTasks) => {
            updates.push(updatedTasks);
            setTasks((prev) => {
              const updatedMap = new Map(updatedTasks.map((task) => [task.id, task]));
              return prev.map((task) => updatedMap.get(task.id) ?? task);
            });
          }}
        />
      );
    };

    const { container } = render(<Harness />);
    pickTaskDate(container, 'parent', 'startDate', '2026-04-06');

    expect(updates.at(-1)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'parent',
          startDate: '2026-04-06',
          endDate: '2026-04-07',
        }),
        expect.objectContaining({
          id: 'child',
          startDate: '2026-04-06',
          endDate: '2026-04-07',
        }),
      ])
    );
  });
});
