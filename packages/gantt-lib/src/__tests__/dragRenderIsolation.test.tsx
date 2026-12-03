import React from 'react';
import {fireEvent, render, screen} from '@testing-library/react';
import {expect, it, vi} from 'vitest';
import {GanttChart, type Task} from '../components/GanttChart';
import TimeScaleHeader from '../components/TimeScaleHeader';

vi.mock('../components/TimeScaleHeader', async importOriginal => {
  const actual = await importOriginal<typeof import('../components/TimeScaleHeader')>();
  return {...actual, default: vi.fn(actual.default)};
});

const partialTask: Task = {id: 'partial', name: 'Open-ended', startDate: '2026-02-10'};

function partialBarPointer(container: HTMLElement) {
  const bar = container.querySelector<HTMLElement>('.gantt-partial-task')!;
  return (type: string, x: number) => fireEvent(bar, Object.assign(
    new MouseEvent(type, {bubbles: true, clientX: x}), {pointerId: 1, isPrimary: true}
  ));
}

it('keeps the header and task list stable during a partial drag, and refreshes the header when its range changes', () => {
  const dateRange = {start: new Date('2026-02-01'), end: new Date('2026-02-28')};
  const onTasksChange = vi.fn();
  const rowClass = vi.fn(() => undefined);
  const props = {dateRange, onTasksChange, getTaskListRowClassName: rowClass, dayWidth: 30, businessDays: false, showTaskList: true};
  const {container, rerender} = render(<GanttChart {...props} tasks={[partialTask]} />);
  expect(rowClass).toHaveBeenCalled();
  const move = partialBarPointer(container);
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

it('keeps the task list stable during a partial drag with batch deletion enabled', () => {
  const rowClass = vi.fn(() => undefined);
  const onDeleteTasks = vi.fn();
  const {container} = render(
    <GanttChart tasks={[partialTask]} showTaskList businessDays={false} dayWidth={30}
      onTasksChange={vi.fn()} onDeleteTasks={onDeleteTasks} getTaskListRowClassName={rowClass}
      renderTaskListActions={context => <button onClick={context.delete}>Delete task</button>} />
  );
  expect(rowClass).toHaveBeenCalled();
  const move = partialBarPointer(container);
  move('pointerdown', 60);
  rowClass.mockClear();
  move('pointermove', 90);
  move('pointermove', 120);
  expect(rowClass).not.toHaveBeenCalled();
  move('pointerup', 120);
  fireEvent.click(screen.getByRole('button', {name: 'Delete task'}));
  expect(onDeleteTasks).toHaveBeenCalledExactlyOnceWith([partialTask.id]);
});

it.each([
  ['Date', (value: string) => new Date(value)],
  ['string', (value: string) => value],
] as const)('reuses the header after a drop with a new range object and equal %s bounds', (_type, bound) => {
  const range = (start = '2026-02-01') => ({start: bound(start), end: bound('2026-02-28')});
  const onTasksChange = vi.fn();
  const props = {onTasksChange, dayWidth: 30, businessDays: false};
  const {container, rerender} = render(<GanttChart {...props} tasks={[partialTask]} dateRange={range()} />);
  const move = partialBarPointer(container);
  move('pointerdown', 60);
  move('pointermove', 90);
  move('pointerup', 90);
  const [changed] = onTasksChange.mock.calls[0];
  expect(changed[0].startDate).toBe('2026-02-11');

  vi.mocked(TimeScaleHeader).mockClear();
  rerender(<GanttChart {...props} tasks={changed} dateRange={range()} />);
  expect(TimeScaleHeader).not.toHaveBeenCalled();

  rerender(<GanttChart {...props} tasks={changed} dateRange={range('2026-02-02')} />);
  expect(TimeScaleHeader).toHaveBeenCalled();
});
