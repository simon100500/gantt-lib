// START_MODULE_CONTRACT
// PURPOSE: Verify the plan/fact mode user interactions and shared viewport.
// SCOPE: Numeric writes, selection within and between panes, autofill across read-only sections, calendar presentation and virtualized dates.
// INPUTS: Gantt tasks, calendar dates and simulated grid interactions.
// OUTPUTS: Assertions on visible cells, callback payloads and navigation.
// END_MODULE_CONTRACT
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { GanttChart, type Task } from '../index';
import PlanFactMatrix from '../components/PlanFactMatrix/PlanFactMatrix';

type PlanFactTask = Task & {
  unit?: string;
};

function getCell(container: HTMLElement, taskId: string, dateKey: string, kind: 'plan' | 'fact') {
  act(() => {
    vi.advanceTimersToNextFrame();
  });
  const cell = container.querySelector(
    `[data-gantt-task-row-id="${taskId}"][data-plan-fact-kind="${kind}"] > [data-column-id="${dateKey}"]`
  ) as HTMLElement | null;
  expect(cell).not.toBeNull();
  return cell!;
}

describe('plan-fact mode', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
    const clientWidth = Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth')!.get!;
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(function (this: Element) {
      return this.classList.contains('gantt-scrollContainer') ? 1600 : clientWidth.call(this);
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders a task list with two plan/fact subrows on the right', () => {
    const tasks: PlanFactTask[] = [
      {
        id: 'task-1',
        name: 'Монолит',
        startDate: '2026-04-01',
        endDate: '2026-04-03',
        planByDate: { '2026-04-01': 10 },
        factByDate: { '2026-04-02': 8 },
      },
    ];

    const { container } = render(
      <GanttChart<PlanFactTask>
        mode="plan-fact"
        tasks={tasks}
        showTaskList={true}
        rowHeight={40}
        dayWidth={32}
      />
    );

    expect(screen.getByText('Монолит')).toBeTruthy();
    expect(container.querySelector('.gantt-pf-row')).not.toBeNull();
    expect(container.querySelector('.gantt-tr-row')).toBeNull();
    expect(getCell(container, 'task-1', '2026-04-01', 'plan').textContent).toBe('10');
    expect(getCell(container, 'task-1', '2026-04-02', 'fact').textContent).toBe('8');
    expect(getCell(container, 'task-1', '2026-04-03', 'plan').classList.contains('gantt-pf-cell-planned')).toBe(true);
  });

  it('commits edited plan and fact values through onTasksChange', () => {
    const tasks: PlanFactTask[] = [
      {
        id: 'task-1',
        name: 'Работа',
        startDate: '2026-04-01',
        endDate: '2026-04-02',
      },
    ];
    const changes: PlanFactTask[][] = [];

    const { container } = render(
      <GanttChart<PlanFactTask>
        mode="plan-fact"
        tasks={tasks}
        dayWidth={32}
        onTasksChange={(changedTasks) => changes.push(changedTasks)}
      />
    );

    const planCell = getCell(container, 'task-1', '2026-04-01', 'plan');
    fireEvent.doubleClick(planCell);
    let input = screen.getByTestId('sg-editor-input');
    input.textContent = '12,5';
    fireEvent.input(input);
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(changes.at(-1)?.[0].planByDate).toEqual({ '2026-04-01': 12.5 });

    const factCell = getCell(container, 'task-1', '2026-04-02', 'fact');
    fireEvent.doubleClick(factCell);
    input = screen.getByTestId('sg-editor-input');
    input.textContent = '9';
    fireEvent.input(input);
    fireEvent.blur(input);

    expect(changes.at(-1)?.[0].factByDate).toEqual({ '2026-04-02': 9 });
  });

  it('allows plan input outside the task date range and clears empty values', () => {
    const tasks: PlanFactTask[] = [
      {
        id: 'task-1',
        name: 'Работа',
        startDate: '2026-04-01',
        endDate: '2026-04-02',
        planByDate: { '2026-04-10': 4 },
      },
    ];
    const changes: PlanFactTask[][] = [];

    const { container } = render(
      <GanttChart<PlanFactTask>
        mode="plan-fact"
        tasks={tasks}
        dayWidth={32}
        onTasksChange={(changedTasks) => changes.push(changedTasks)}
      />
    );

    const outsideCell = getCell(container, 'task-1', '2026-04-10', 'plan');
    expect(outsideCell.classList.contains('gantt-pf-cell-planned')).toBe(false);

    fireEvent.doubleClick(outsideCell);
    const input = screen.getByTestId('sg-editor-input');
    input.textContent = '';
    fireEvent.input(input);
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(changes.at(-1)?.[0].planByDate).toEqual({});
  });

  it('selects a continuous plan/fact cell range by dragging across rows and clears it', () => {
    const tasks: PlanFactTask[] = [
      {
        id: 'task-1',
        name: 'Работа 1',
        startDate: '2026-04-01',
        endDate: '2026-04-02',
        planByDate: { '2026-04-01': 1, '2026-04-02': 2 },
        factByDate: { '2026-04-01': 1, '2026-04-02': 2 },
      },
      {
        id: 'task-2',
        name: 'Работа 2',
        startDate: '2026-04-01',
        endDate: '2026-04-02',
        planByDate: { '2026-04-01': 3, '2026-04-02': 4 },
        factByDate: { '2026-04-01': 3, '2026-04-02': 4 },
      },
    ];
    const changes: PlanFactTask[][] = [];

    const { container } = render(
      <GanttChart<PlanFactTask>
        mode="plan-fact"
        tasks={tasks}
        dayWidth={32}
        onTasksChange={(changedTasks) => changes.push(changedTasks)}
      />
    );

    const firstCell = getCell(container, 'task-1', '2026-04-01', 'plan');
    const lastCell = getCell(container, 'task-2', '2026-04-02', 'fact');
    fireEvent.mouseDown(firstCell);
    fireEvent.mouseMove(window);
    fireEvent.mouseOver(lastCell);
    fireEvent.mouseUp(window);

    expect(firstCell.matches('[data-selected], [data-active]')).toBe(true);
    expect(getCell(container, 'task-1', '2026-04-02', 'fact').matches('[data-selected], [data-active]')).toBe(true);
    expect(lastCell.matches('[data-selected], [data-active]')).toBe(true);

    fireEvent.keyDown(lastCell, { key: 'Delete' });

    expect(changes.at(-1)).toEqual([
      { ...tasks[0], planByDate: {}, factByDate: {} },
      { ...tasks[1], planByDate: {}, factByDate: {} },
    ]);
  });

  it('clears plan/fact selection with escape', () => {
    const tasks: PlanFactTask[] = [
      {
        id: 'task-1',
        name: 'Работа',
        startDate: '2026-04-01',
        endDate: '2026-04-02',
      },
    ];

    const { container } = render(
      <GanttChart<PlanFactTask>
        mode="plan-fact"
        tasks={tasks}
        dayWidth={32}
      />
    );

    const firstCell = getCell(container, 'task-1', '2026-04-01', 'plan');
    const lastCell = getCell(container, 'task-1', '2026-04-02', 'fact');
    fireEvent.mouseDown(firstCell);
    fireEvent.mouseMove(window);
    fireEvent.mouseOver(lastCell);
    fireEvent.mouseUp(window);

    expect(firstCell.matches('[data-selected], [data-active]')).toBe(true);

    fireEvent.keyDown(firstCell, { key: 'Escape' });

    expect(firstCell.matches('[data-selected], [data-active]')).toBe(false);
    expect(lastCell.matches('[data-selected], [data-active]')).toBe(false);
    expect(container.querySelector('[data-testid^="sg-fill-"]')).toBeNull();
  });

  it('uses one selection when moving between the task list and plan/fact', () => {
    const task = { id: 'work', name: 'Work', startDate: '2026-04-01', endDate: '2026-04-02' };
    const { container } = render(<GanttChart tasks={[task]} mode="plan-fact" showTaskList onTasksChange={vi.fn()} />);
    const nameCell = screen.getByTestId('sg-cell-0-name');
    const planCell = getCell(container, 'work', '2026-04-01', 'plan');
    const factCell = getCell(container, 'work', '2026-04-01', 'fact');

    fireEvent.mouseDown(nameCell);
    fireEvent.mouseUp(window);
    expect(nameCell.hasAttribute('data-active')).toBe(true);

    fireEvent.mouseDown(planCell);
    fireEvent.mouseUp(window);
    fireEvent.keyDown(planCell, { key: 'ArrowDown', shiftKey: true });
    expect(nameCell.hasAttribute('data-active')).toBe(false);
    expect(planCell.hasAttribute('data-active')).toBe(true);
    expect(factCell.hasAttribute('data-selected')).toBe(true);

    fireEvent.mouseDown(nameCell);
    fireEvent.mouseUp(window);
    expect(planCell.hasAttribute('data-active')).toBe(false);
    expect(factCell.hasAttribute('data-selected')).toBe(false);
    expect(nameCell.hasAttribute('data-active')).toBe(true);
  });

  it('clears plan/fact selection when clicking outside the matrix', () => {
    const tasks: PlanFactTask[] = [
      {
        id: 'task-1',
        name: 'Работа',
        startDate: '2026-04-01',
        endDate: '2026-04-02',
      },
    ];

    const { container } = render(
      <GanttChart<PlanFactTask>
        mode="plan-fact"
        tasks={tasks}
        dayWidth={32}
      />
    );

    const firstCell = getCell(container, 'task-1', '2026-04-01', 'plan');
    const lastCell = getCell(container, 'task-1', '2026-04-02', 'fact');
    fireEvent.mouseDown(firstCell);
    fireEvent.mouseMove(window);
    fireEvent.mouseOver(lastCell);
    fireEvent.mouseUp(window);

    expect(firstCell.matches('[data-selected], [data-active]')).toBe(true);

    fireEvent.mouseDown(document.body);

    expect(firstCell.matches('[data-selected], [data-active]')).toBe(false);
    expect(lastCell.matches('[data-selected], [data-active]')).toBe(false);
    expect(container.querySelector('[data-testid^="sg-fill-"]')).toBeNull();
  });

  it('fills cells by dragging the selection corner handle', () => {
    const tasks: PlanFactTask[] = [
      {
        id: 'task-1',
        name: 'Работа',
        startDate: '2026-04-01',
        endDate: '2026-04-03',
        planByDate: { '2026-04-01': 5 },
      },
    ];
    const changes: PlanFactTask[][] = [];

    const { container } = render(
      <GanttChart<PlanFactTask>
        mode="plan-fact"
        tasks={tasks}
        dayWidth={32}
        onTasksChange={(changedTasks) => changes.push(changedTasks)}
      />
    );

    const sourceCell = getCell(container, 'task-1', '2026-04-01', 'plan');
    fireEvent.mouseDown(sourceCell);
    fireEvent.mouseUp(window);

    const fillHandle = sourceCell.querySelector('[data-testid^="sg-fill-"]') as HTMLElement | null;
    expect(fillHandle).not.toBeNull();

    fireEvent.mouseDown(fillHandle!);
    fireEvent.mouseMove(window);
    fireEvent.mouseOver(getCell(container, 'task-1', '2026-04-03', 'plan'));
    fireEvent.mouseUp(window);

    expect(changes.at(-1)).toEqual([
      {
        ...tasks[0],
        planByDate: {
          '2026-04-01': 5,
          '2026-04-02': 5,
          '2026-04-03': 5,
        },
      },
    ]);
  });

  it('extends the selected range with shift plus arrow keys', () => {
    const tasks: PlanFactTask[] = [
      {
        id: 'task-1',
        name: 'Работа',
        startDate: '2026-04-01',
        endDate: '2026-04-03',
      },
    ];

    const { container } = render(
      <GanttChart<PlanFactTask>
        mode="plan-fact"
        tasks={tasks}
        dayWidth={32}
      />
    );

    const firstCell = getCell(container, 'task-1', '2026-04-01', 'plan');
    fireEvent.mouseDown(firstCell);
    fireEvent.mouseUp(window);
    fireEvent.keyDown(firstCell, { key: 'ArrowRight', shiftKey: true });

    expect(firstCell.matches('[data-selected], [data-active]')).toBe(true);
    expect(firstCell.hasAttribute('data-active')).toBe(true);
    expect(getCell(container, 'task-1', '2026-04-02', 'plan').matches('[data-selected], [data-active]')).toBe(true);
    expect(getCell(container, 'task-1', '2026-04-03', 'plan').matches('[data-selected], [data-active]')).toBe(false);

    fireEvent.keyDown(firstCell, { key: 'ArrowRight', shiftKey: true });
    expect(getCell(container, 'task-1', '2026-04-03', 'plan').matches('[data-selected], [data-active]')).toBe(true);
  });

  it('keeps the fill handle in the bottom-right corner of the selected range', () => {
    const tasks: PlanFactTask[] = [
      {
        id: 'task-1',
        name: 'Работа',
        startDate: '2026-04-01',
        endDate: '2026-04-03',
      },
    ];

    const { container } = render(
      <GanttChart<PlanFactTask>
        mode="plan-fact"
        tasks={tasks}
        onTasksChange={vi.fn()}
        dayWidth={32}
      />
    );

    const firstCell = getCell(container, 'task-1', '2026-04-01', 'plan');
    const rightCell = getCell(container, 'task-1', '2026-04-02', 'plan');
    fireEvent.mouseDown(firstCell);
    fireEvent.mouseUp(window);
    fireEvent.keyDown(firstCell, { key: 'ArrowRight', shiftKey: true });

    expect(firstCell.hasAttribute('data-active')).toBe(true);
    expect(firstCell.querySelector('[data-testid^="sg-fill-"]')).toBeNull();
    expect(rightCell.querySelector('[data-testid^="sg-fill-"]')).not.toBeNull();
  });

  it('commits one edited value to every selected range cell with ctrl enter', () => {
    const tasks: PlanFactTask[] = [
      {
        id: 'task-1',
        name: 'Работа',
        startDate: '2026-04-01',
        endDate: '2026-04-02',
      },
    ];
    const changes: PlanFactTask[][] = [];

    const { container } = render(
      <GanttChart<PlanFactTask>
        mode="plan-fact"
        tasks={tasks}
        dayWidth={32}
        onTasksChange={(changedTasks) => changes.push(changedTasks)}
      />
    );

    const firstCell = getCell(container, 'task-1', '2026-04-01', 'plan');
    const lastCell = getCell(container, 'task-1', '2026-04-02', 'fact');
    fireEvent.mouseDown(firstCell);
    fireEvent.mouseMove(window);
    fireEvent.mouseOver(lastCell);
    fireEvent.mouseUp(window);
    fireEvent.keyDown(firstCell, { key: 'Enter' });

    const input = screen.getByTestId('sg-editor-input');
    expect(firstCell.contains(input)).toBe(true);
    input.textContent = '7';
    fireEvent.input(input);
    fireEvent.keyDown(input, { key: 'Enter', ctrlKey: true });

    expect(changes.at(-1)).toEqual([
      {
        ...tasks[0],
        planByDate: {
          '2026-04-01': 7,
          '2026-04-02': 7,
        },
        factByDate: {
          '2026-04-01': 7,
          '2026-04-02': 7,
        },
      },
    ]);
  });

  it('includes both section subrows in keyboard navigation', () => {
    const tasks: PlanFactTask[] = [
      {
        id: 'task-1',
        name: 'Работа 1',
        startDate: '2026-04-01',
        endDate: '2026-04-01',
      },
      {
        id: 'parent',
        name: 'Раздел',
        startDate: '2026-04-01',
        endDate: '2026-04-01',
      },
      {
        id: 'task-2',
        name: 'Работа 2',
        parentId: 'parent',
        startDate: '2026-04-01',
        endDate: '2026-04-01',
      },
    ];

    const { container } = render(
      <GanttChart<PlanFactTask>
        mode="plan-fact"
        tasks={tasks}
        dayWidth={32}
      />
    );

    const startCell = getCell(container, 'task-1', '2026-04-01', 'fact');
    fireEvent.mouseDown(startCell);
    fireEvent.mouseUp(window);
    fireEvent.keyDown(startCell, { key: 'ArrowDown' });

    const sectionPlan = getCell(container, 'parent', '2026-04-01', 'plan');
    const sectionFact = getCell(container, 'parent', '2026-04-01', 'fact');
    expect(sectionPlan.hasAttribute('data-active')).toBe(true);
    fireEvent.keyDown(sectionPlan, { key: 'ArrowDown' });
    expect(sectionFact.hasAttribute('data-active')).toBe(true);
    fireEvent.keyDown(sectionFact, { key: 'ArrowDown' });
    expect(getCell(container, 'task-2', '2026-04-01', 'plan').hasAttribute('data-active')).toBe(true);
  });

  it('keeps parent plan/fact cells readonly, value-free, and unfilled', () => {
    const tasks: PlanFactTask[] = [
      {
        id: 'parent',
        name: 'Раздел',
        startDate: '2026-04-01',
        endDate: '2026-04-10',
        planByDate: { '2026-04-01': 100 },
      },
      {
        id: 'child',
        name: 'Работа',
        parentId: 'parent',
        startDate: '2026-04-01',
        endDate: '2026-04-02',
        planByDate: { '2026-04-01': 10 },
      },
    ];
    const changes: PlanFactTask[][] = [];

    const { container } = render(
      <GanttChart<PlanFactTask>
        mode="plan-fact"
        tasks={tasks}
        dayWidth={32}
        onTasksChange={(changedTasks) => changes.push(changedTasks)}
      />
    );

    const parentCell = getCell(container, 'parent', '2026-04-01', 'plan');
    expect(parentCell.textContent).toBe('');
    expect(parentCell.classList.contains('gantt-pf-cell-planned')).toBe(false);
    expect(parentCell.getAttribute('aria-readonly')).toBe('true');

    fireEvent.mouseDown(parentCell);
    fireEvent.mouseUp(window);
    expect(parentCell.hasAttribute('data-active')).toBe(true);
    fireEvent.doubleClick(parentCell);
    fireEvent.keyDown(parentCell, { key: 'Enter' });
    fireEvent.paste(parentCell, { clipboardData: { getData: () => '42' } });
    expect(screen.queryByTestId('sg-editor-input')).toBeNull();
    expect(changes).toEqual([]);
  });

  it('extends autofill through a section and writes only to the task below it', () => {
    const date = '2026-04-01';
    const dates = { startDate: date, endDate: date };
    const tasks: Task[] = [
      { id: 'first', name: 'First task', ...dates, planByDate: { [date]: 5 }, factByDate: { [date]: 3 } },
      { id: 'section', name: 'Section', ...dates },
      { id: 'child', name: 'Child task', parentId: 'section', ...dates },
    ];
    const onTasksChange = vi.fn();
    const { container } = render(<PlanFactMatrix tasks={tasks} dateRange={[new Date(date)]}
      dayWidth={42} rowHeight={46} headerHeight={40} onTasksChange={onTasksChange} />);
    const firstPlan = getCell(container, 'first', date, 'plan');
    const firstFact = getCell(container, 'first', date, 'fact');
    const section = getCell(container, 'section', date, 'plan');
    const childFact = getCell(container, 'child', date, 'fact');

    fireEvent.mouseDown(firstPlan);
    fireEvent.mouseUp(window);
    fireEvent.keyDown(firstPlan, { key: 'ArrowDown', shiftKey: true });
    fireEvent.mouseDown(firstFact.querySelector('[data-testid^="sg-fill-"]')!);
    fireEvent.mouseMove(window);
    fireEvent.mouseOver(childFact);
    expect(section.getAttribute('data-fill-target')).toBe('true');
    fireEvent.mouseUp(window);

    expect(section.getAttribute('data-selected')).toBe('true');
    expect(childFact.getAttribute('data-selected')).toBe('true');
    expect(onTasksChange).toHaveBeenCalledExactlyOnceWith([{
      ...tasks[2], planByDate: { [date]: 5 }, factByDate: { [date]: 3 },
    }]);
  });

  it('does not use a blank section cell to erase data during autofill', () => {
    const date = '2026-04-01';
    const dates = { startDate: date, endDate: date };
    const tasks: Task[] = [
      { id: 'section', name: 'Section', ...dates },
      { id: 'child', name: 'Child task', parentId: 'section', ...dates, planByDate: { [date]: 5 } },
    ];
    const onTasksChange = vi.fn();
    const { container } = render(<PlanFactMatrix tasks={tasks} dateRange={[new Date(date)]}
      dayWidth={42} rowHeight={46} headerHeight={40} onTasksChange={onTasksChange} />);
    const section = getCell(container, 'section', date, 'fact');
    const childPlan = getCell(container, 'child', date, 'plan');

    fireEvent.mouseDown(section);
    fireEvent.mouseUp(window);
    fireEvent.mouseDown(section.querySelector('[data-testid^="sg-fill-"]')!);
    fireEvent.mouseMove(window);
    fireEvent.mouseOver(childPlan);
    fireEvent.mouseUp(window);

    expect(onTasksChange).not.toHaveBeenCalled();
    expect(childPlan.textContent).toBe('5');
  });

  it('passes custom weekends into the plan-fact calendar header and body overlay', () => {
    const tasks: PlanFactTask[] = [
      {
        id: 'task-1',
        name: 'Работа',
        startDate: '2026-04-01',
        endDate: '2026-04-03',
      },
    ];

    const { container } = render(
      <GanttChart<PlanFactTask>
        mode="plan-fact"
        tasks={tasks}
        dayWidth={32}
        customDays={[{ date: new Date(Date.UTC(2026, 3, 1)), type: 'weekend' }]}
      />
    );

    const headerWeekendCells = container.querySelectorAll('.gantt-pf-header .gantt-tsh-weekendDay');
    expect(headerWeekendCells.length).toBeGreaterThan(0);

    const bodyWeekendBlocks = container.querySelectorAll('.gantt-pf-body .gantt-gb-weekendBlock');
    expect(bodyWeekendBlocks.length).toBeGreaterThan(0);

    const firstWeekendBlock = bodyWeekendBlocks[0] as HTMLElement;
    expect(firstWeekendBlock.style.left).toBe('0px');
    expect(firstWeekendBlock.style.width).toBe('32px');
  });

  it('fills parent task-list rows only in plan-fact mode by default', () => {
    const tasks: PlanFactTask[] = [
      {
        id: 'parent',
        name: 'Раздел',
        startDate: '2026-04-01',
        endDate: '2026-04-03',
      },
      {
        id: 'child',
        name: 'Работа',
        parentId: 'parent',
        startDate: '2026-04-01',
        endDate: '2026-04-02',
      },
      {
        id: 'parent-2',
        name: 'Раздел 2',
        startDate: '2026-04-02',
        endDate: '2026-04-04',
      },
      {
        id: 'child-2',
        name: 'Работа 2',
        parentId: 'parent-2',
        startDate: '2026-04-02',
        endDate: '2026-04-03',
      },
    ];

    const { container, rerender } = render(
      <GanttChart<PlanFactTask>
        mode="plan-fact"
        tasks={tasks}
        showTaskList={true}
        dayWidth={32}
      />
    );

    const parentFill = (taskId: string) => container.querySelector<HTMLElement>(
      `tr[data-gantt-task-row-id="${taskId}"] [data-testid$="-name"]`
    )!.style.background;
    expect(parentFill('parent')).toContain('--gantt-plan-fact-parent-row-background');

    rerender(
      <GanttChart<PlanFactTask>
        tasks={tasks}
        showTaskList={true}
        dayWidth={32}
      />
    );

    expect(parentFill('parent')).not.toContain('--gantt-plan-fact-parent-row-background');

    rerender(
      <GanttChart<PlanFactTask>
        tasks={tasks}
        showTaskList={true}
        dayWidth={32}
        fillParentRowsInTaskList={true}
      />
    );

    expect(parentFill('parent')).toContain('--gantt-plan-fact-parent-row-background');

    rerender(
      <GanttChart<PlanFactTask>
        tasks={tasks}
        showTaskList={true}
        dayWidth={32}
        fillParentRowsInTaskList={(task) => task.id === 'parent'}
      />
    );

    expect(parentFill('parent')).toContain('--gantt-plan-fact-parent-row-background');
    expect(parentFill('parent-2')).not.toContain('--gantt-plan-fact-parent-row-background');
  });

  it('renders fact below plan with warning styling and keeps fact at or above plan green', () => {
    const tasks: PlanFactTask[] = [
      {
        id: 'task-1',
        name: 'Работа',
        startDate: '2026-04-01',
        endDate: '2026-04-02',
        planByDate: {
          '2026-04-01': 10,
          '2026-04-02': 10,
        },
        factByDate: {
          '2026-04-01': 8,
          '2026-04-02': 12,
        },
      },
    ];

    const { container } = render(
      <GanttChart<PlanFactTask>
        mode="plan-fact"
        tasks={tasks}
        dayWidth={32}
      />
    );

    const belowPlanCell = getCell(container, 'task-1', '2026-04-01', 'fact');
    const abovePlanCell = getCell(container, 'task-1', '2026-04-02', 'fact');

    expect(belowPlanCell.classList.contains('gantt-pf-cell-factWarning')).toBe(true);
    expect(abovePlanCell.classList.contains('gantt-pf-cell-factWarning')).toBe(false);
  });

  it('renders past fact cells red when plan is positive and fact is zero or empty', () => {
    const tasks: PlanFactTask[] = [
      {
        id: 'task-1',
        name: 'Работа',
        startDate: '2026-04-01',
        endDate: '2026-04-03',
        planByDate: {
          '2026-04-01': 10,
          '2026-04-02': 5,
          '2026-04-03': 7,
        },
        factByDate: {
          '2026-04-01': 0,
          '2026-04-03': 7,
        },
      },
    ];

    const { container } = render(
      <PlanFactMatrix<PlanFactTask>
        tasks={tasks}
        dateRange={[
          new Date(Date.UTC(2026, 3, 1)),
          new Date(Date.UTC(2026, 3, 2)),
          new Date(Date.UTC(2026, 3, 3)),
        ]}
        dayWidth={32}
        rowHeight={40}
        headerHeight={40}
        todayDateIndex={2}
      />
    );

    const zeroFactPastCell = getCell(container, 'task-1', '2026-04-01', 'fact');
    const emptyFactPastCell = getCell(container, 'task-1', '2026-04-02', 'fact');
    const todayFactCell = getCell(container, 'task-1', '2026-04-03', 'fact');

    expect(zeroFactPastCell.classList.contains('gantt-pf-cell-factWarning')).toBe(true);
    expect(emptyFactPastCell.classList.contains('gantt-pf-cell-factWarning')).toBe(true);
    expect(emptyFactPastCell.classList.contains('gantt-pf-cell-hasValue')).toBe(false);
    expect(todayFactCell.classList.contains('gantt-pf-cell-factWarning')).toBe(false);
  });

  it('renders today line only inside today cells', () => {
    const tasks: PlanFactTask[] = [
      {
        id: 'task-1',
        name: 'Task 1',
        startDate: '2026-04-01',
        endDate: '2026-04-03',
      },
    ];

    const { container } = render(
      <PlanFactMatrix<PlanFactTask>
        tasks={tasks}
        dateRange={[
          new Date(Date.UTC(2026, 3, 1)),
          new Date(Date.UTC(2026, 3, 2)),
          new Date(Date.UTC(2026, 3, 3)),
        ]}
        dayWidth={32}
        rowHeight={40}
        headerHeight={40}
        todayDateIndex={1}
      />
    );

    const todayPlanCell = getCell(container, 'task-1', '2026-04-02', 'plan');
    const todayFactCell = getCell(container, 'task-1', '2026-04-02', 'fact');
    const previousPlanCell = getCell(container, 'task-1', '2026-04-01', 'plan');

    expect(todayPlanCell.classList.contains('gantt-pf-cell-today')).toBe(true);
    expect(todayFactCell.classList.contains('gantt-pf-cell-today')).toBe(true);
    expect(previousPlanCell.classList.contains('gantt-pf-cell-today')).toBe(false);
  });

  it('renders only the visible date window in the plan-fact matrix', () => {
    const tasks: PlanFactTask[] = [
      {
        id: 'task-1',
        name: 'Task 1',
        startDate: '2026-04-01',
        endDate: '2026-04-30',
      },
    ];
    const dateRange = Array.from(
      { length: 31 },
      (_, index) => new Date(Date.UTC(2026, 3, index + 1))
    );

    const { container } = render(
      <PlanFactMatrix<PlanFactTask>
        tasks={tasks}
        dateRange={dateRange}
        visibleDateIndices={[10, 11, 12]}
        dayWidth={32}
        rowHeight={40}
        headerHeight={40}
      />
    );

    expect(container.querySelectorAll('.gantt-pf-header .gantt-tsh-dayCell')).toHaveLength(3);
    expect(container.querySelectorAll('.gantt-pf-cell')).toHaveLength(6);
  });

  it('pastes across the date window and combines plan and fact in one task update', () => {
    const task = { id: 'work', name: 'Work', startDate: '2026-04-01', endDate: '2026-04-04' };
    const onTasksChange = vi.fn();
    const onCellCommit = vi.fn();
    const { container } = render(<PlanFactMatrix
      tasks={[task]}
      dateRange={[1, 2, 3, 4].map(day => new Date(Date.UTC(2026, 3, day)))}
      visibleDateIndices={[0]}
      dayWidth={42}
      rowHeight={46}
      headerHeight={40}
      onTasksChange={onTasksChange}
      onCellCommit={onCellCommit}
    />);
    const first = getCell(container, 'work', '2026-04-01', 'plan');
    fireEvent.mouseDown(first);
    fireEvent.mouseUp(window);
    fireEvent.paste(first, { clipboardData: { getData: () => '1,5\t2\n0\t3.5' } });

    expect(container.querySelectorAll('.gantt-pf-cell')).toHaveLength(2);
    expect(onTasksChange).toHaveBeenCalledExactlyOnceWith([{
      ...task,
      planByDate: { '2026-04-01': 1.5, '2026-04-02': 2 },
      factByDate: { '2026-04-01': 0, '2026-04-02': 3.5 },
    }]);
    expect(onCellCommit).not.toHaveBeenCalled();
  });

  it('reveals an offscreen date in the shared Gantt scroll container', () => {
    const task = { id: 'work', name: 'Work', startDate: '2026-04-01', endDate: '2026-06-30' };
    const { container } = render(<GanttChart
      tasks={[task]}
      mode="plan-fact"
      showTaskList={false}
      dayWidth={32}
    />);
    const scroll = container.querySelector<HTMLElement>('.gantt-scrollContainer')!;
    Object.defineProperty(scroll, 'clientWidth', { configurable: true, value: 160 });
    const cell = getCell(container, 'work', '2026-04-05', 'plan');
    fireEvent.mouseDown(cell);
    fireEvent.mouseUp(window);
    fireEvent.keyDown(cell, { key: 'ArrowRight' });

    expect(scroll.scrollLeft).toBe(32);
    expect(getCell(container, 'work', '2026-04-06', 'plan').getAttribute('data-active')).toBe('true');
  });

  it('preserves the single-cell commit context for a decimal edit', () => {
    const task = { id: 'work', name: 'Work', startDate: '2026-04-01', endDate: '2026-04-01' };
    const onPlanFactCellCommit = vi.fn();
    const { container } = render(<GanttChart tasks={[task]} mode="plan-fact" onPlanFactCellCommit={onPlanFactCellCommit} />);
    fireEvent.doubleClick(getCell(container, 'work', '2026-04-01', 'fact'));
    const input = screen.getByTestId('sg-editor-input');
    input.textContent = '0,5';
    fireEvent.input(input);
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onPlanFactCellCommit).toHaveBeenCalledExactlyOnceWith({
      task: expect.objectContaining({ id: task.id }),
      date: new Date(Date.UTC(2026, 3, 1)),
      dateKey: '2026-04-01',
      kind: 'fact',
      value: 0.5,
    });
  });

  it('keeps the existing values readable when there is no write callback', () => {
    const task = {
      id: 'work', name: 'Work', startDate: '2026-04-01', endDate: '2026-04-01',
      factByDate: { '2026-04-01': 7 },
    };
    const { container } = render(<GanttChart tasks={[task]} mode="plan-fact" />);
    const fact = getCell(container, 'work', '2026-04-01', 'fact');
    fireEvent.doubleClick(fact);
    fireEvent.keyDown(fact, { key: 'Delete' });
    expect(screen.queryByTestId('sg-editor-input')).toBeNull();
    expect(fact.textContent).toBe('7');
  });
});
