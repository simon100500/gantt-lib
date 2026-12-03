import React from 'react';
import { fireEvent, render, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GanttChart, type Task } from '../components/GanttChart';
import { openTaskCalendar, taskCell } from '../../test/taskGrid';

describe('GanttChart real DatePicker targeting', () => {
  it('keeps the +1 popup shift bound to the current row', () => {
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
        endDate: '2026-03-23',
        progress: 0,
      },
    ];

    const Harness = () => {
      const [tasks, setTasks] = React.useState(initialTasks);

      return (
        <GanttChart
          tasks={tasks}
          showTaskList={true}
          rowHeight={36}
          headerHeight={36}
          businessDays={true}
          onTasksChange={(updatedTasks) => {
            setTasks((prev) => {
              const updatedMap = new Map(updatedTasks.map((task) => [task.id, task]));
              return prev.map((task) => updatedMap.get(task.id) ?? task);
            });
          }}
        />
      );
    };

    const { container } = render(<Harness />);

    const calendar = openTaskCalendar(container, 'task-1', 'startDate');
    fireEvent.click(within(calendar).getByRole('button', { name: '+1' }));

    const triggerValues = ['task-1', 'task-2'].flatMap(id =>
      (['startDate', 'endDate'] as const).map(column => taskCell(container, id, column).textContent?.trim())
    );

    expect(triggerValues).toEqual([
      '16.03.26',
      '17.03.26',
      '20.03.26',
      '23.03.26',
    ]);

  });

  it('keeps the edited task in place when successors are linked by dependency', () => {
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
        endDate: '2026-03-23',
        progress: 0,
        dependencies: [{ taskId: 'task-1', type: 'FS' }],
      },
    ];

    const Harness = () => {
      const [tasks, setTasks] = React.useState(initialTasks);

      return (
        <GanttChart
          tasks={tasks}
          showTaskList={true}
          rowHeight={36}
          headerHeight={36}
          businessDays={true}
          onTasksChange={(updatedTasks) => {
            setTasks((prev) => {
              const updatedMap = new Map(updatedTasks.map((task) => [task.id, task]));
              return prev.map((task) => updatedMap.get(task.id) ?? task);
            });
          }}
        />
      );
    };

    const { container } = render(<Harness />);
    const calendar = openTaskCalendar(container, 'task-1', 'startDate');
    fireEvent.click(within(calendar).getByRole('button', { name: '+1' }));

    const triggerValues = ['task-1', 'task-2'].flatMap(id =>
      (['startDate', 'endDate'] as const).map(column => taskCell(container, id, column).textContent?.trim())
    );

    expect(triggerValues).toEqual([
      '16.03.26',
      '17.03.26',
      '18.03.26',
      '19.03.26',
    ]);
  });
});
