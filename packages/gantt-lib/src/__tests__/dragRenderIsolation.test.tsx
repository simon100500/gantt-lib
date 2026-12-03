import React from 'react';
import {fireEvent, render} from '@testing-library/react';
import {expect, it, vi} from 'vitest';
import {GanttChart, type Task} from '../components/GanttChart';
import TimeScaleHeader from '../components/TimeScaleHeader';

vi.mock('../components/TimeScaleHeader', async importOriginal => {
  const actual = await importOriginal<typeof import('../components/TimeScaleHeader')>();
  return {...actual, default: vi.fn(actual.default)};
});

it('keeps the header and task list stable during a partial drag, and refreshes the header when its range changes', () => {
  const task: Task = {id: 'partial', name: 'Open-ended', startDate: '2026-02-10'};
  const dateRange = {start: new Date('2026-02-01'), end: new Date('2026-02-28')};
  const onTasksChange = vi.fn();
  const rowClass = vi.fn(() => undefined);
  const props = {dateRange, onTasksChange, getTaskListRowClassName: rowClass, dayWidth: 30, businessDays: false, showTaskList: true};
  const {container, rerender} = render(<GanttChart {...props} tasks={[task]} />);
  expect(rowClass).toHaveBeenCalled();
  const bar = container.querySelector<HTMLElement>('.gantt-partial-task')!;
  const move = (type: string, x: number) => fireEvent(bar, Object.assign(
    new MouseEvent(type, {bubbles: true, clientX: x}), {pointerId: 1, isPrimary: true}
  ));
  move('pointerdown', 60);
  vi.mocked(TimeScaleHeader).mockClear();
  rowClass.mockClear();
  move('pointermove', 90);
  move('pointermove', 120);
  expect(rowClass).not.toHaveBeenCalled();
  expect(TimeScaleHeader).not.toHaveBeenCalled();
  move('pointerup', 120);

  const [changed] = onTasksChange.mock.calls[0];
  expect(changed[0].startDate).toBe('2026-02-12');
  rerender(<GanttChart {...props} tasks={changed} />);
  expect(TimeScaleHeader).not.toHaveBeenCalled();
  rerender(<GanttChart {...props} tasks={changed} dateRange={{...dateRange, end: new Date('2026-03-01')}} />);
  expect(TimeScaleHeader).toHaveBeenCalled();
});
