import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GanttChart, type Task } from '../components/GanttChart';
import { pickTaskDate } from '../../test/taskGrid';

describe('GanttChart taskDateChangeMode', () => {
  it('keeps end date fixed in free mode when start date changes from the task list', () => {
    const initialTasks: Task[] = [
      {
        id: 'task-1',
        name: 'Task 1',
        startDate: '2026-03-13',
        endDate: '2026-03-20',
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
          taskDateChangeMode="free"
          onTasksChange={(changedTasks) => {
            updates.push(changedTasks);
            setTasks((prev) => {
              const updatedMap = new Map(changedTasks.map((task) => [task.id, task]));
              return prev.map((task) => updatedMap.get(task.id) ?? task);
            });
          }}
        />
      );
    };

    const { container } = render(<Harness />);
    pickTaskDate(container, 'task-1', 'startDate', '2026-03-17');

    expect(updates.at(-1)).toEqual([
      expect.objectContaining({
        id: 'task-1',
        startDate: '2026-03-17',
        endDate: '2026-03-20',
      }),
    ]);
  });

  it('keeps start date fixed in free mode when end date changes from the task list', () => {
    const initialTasks: Task[] = [
      {
        id: 'task-1',
        name: 'Task 1',
        startDate: '2026-03-13',
        endDate: '2026-03-20',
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
          taskDateChangeMode="free"
          onTasksChange={(changedTasks) => {
            updates.push(changedTasks);
            setTasks((prev) => {
              const updatedMap = new Map(changedTasks.map((task) => [task.id, task]));
              return prev.map((task) => updatedMap.get(task.id) ?? task);
            });
          }}
        />
      );
    };

    const { container } = render(<Harness />);
    pickTaskDate(container, 'task-1', 'endDate', '2026-03-24');

    expect(updates.at(-1)).toEqual([
      expect.objectContaining({
        id: 'task-1',
        startDate: '2026-03-13',
        endDate: '2026-03-24',
      }),
    ]);
  });
});
