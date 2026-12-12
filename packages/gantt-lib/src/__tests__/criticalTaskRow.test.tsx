// START_MODULE_CONTRACT
// PURPOSE: Verify default, explicit and status-driven task bar colors.
// SCOPE: Task and summary fills, shared bracket progress, status precedence, overdue paint under work progress, Today clipping and compact scales.
// INPUTS: Task rows, hierarchy, progress and critical/expired state.
// OUTPUTS: Assertions on the rendered chart styles.
// END_MODULE_CONTRACT
import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';

import TaskRow from '../components/TaskRow';
import type { Task } from '../components/GanttChart';

let originalDate: DateConstructor;
beforeEach(() => {
  originalDate = global.Date;
  const mockToday = new Date(Date.UTC(2026, 1, 15, 12, 0, 0));
  // @ts-expect-error test Date mock
  global.Date = class extends Date {
    constructor(...args: any[]) {
      if (args.length === 0) super(mockToday);
      // @ts-expect-error pass-through
      else super(...args);
    }
    static now() {
      return mockToday.getTime();
    }
  };
});
afterEach(() => {
  global.Date = originalDate;
});

function makeTask(partial: Partial<Task> & { id: string; startDate: string; endDate: string }): Task {
  return { name: partial.id, ...partial } as Task;
}

function getBar(container: HTMLElement) {
  return container.querySelector('[data-taskbar]') as HTMLElement;
}

describe('TaskRow critical path bar styling', () => {
  it('adds the critical-path class and repaints the bar red when isCritical is true', () => {
    const task = makeTask({ id: 'A', startDate: '2026-02-02', endDate: '2026-02-04' });
    const { container } = render(
      <TaskRow
        task={task}
        monthStart={new Date(Date.UTC(2026, 1, 1))}
        dayWidth={40}
        rowHeight={40}
        allTasks={[task]}
        onTasksChange={vi.fn()}
        isCritical
      />
    );
    expect(getBar(container).classList.contains('gantt-tr-critical')).toBe(true);
    expect(getBar(container).style.backgroundColor).toBe('var(--gantt-critical-path-color, #dc2626)');
  });

  it('keeps task.color when isCritical is false', () => {
    const task = makeTask({ id: 'A', startDate: '2026-02-02', endDate: '2026-02-04', color: '#123456' });
    const { container } = render(
      <TaskRow
        task={task}
        monthStart={new Date(Date.UTC(2026, 1, 1))}
        dayWidth={40}
        rowHeight={40}
        allTasks={[task]}
        onTasksChange={vi.fn()}
        isCritical={false}
      />
    );
    // jsdom normalizes the hex #123456 to rgb(18, 52, 86)
    expect(getBar(container).style.backgroundColor).toBe('rgb(18, 52, 86)');
    expect(getBar(container).classList.contains('gantt-tr-critical')).toBe(false);
  });

  it('expired tinting keeps priority over the critical repaint', () => {
    const task = makeTask({ id: 'E', startDate: '2026-01-05', endDate: '2026-01-09', progress: 0 });
    const { container } = render(
      <TaskRow
        task={task}
        monthStart={new Date(Date.UTC(2026, 0, 1))}
        dayWidth={40}
        rowHeight={40}
        allTasks={[task]}
        onTasksChange={vi.fn()}
        isCritical
        highlightExpiredTasks
      />
    );
    expect(getBar(container).style.backgroundColor).toBe('var(--gantt-expired-color)');
  });

  it('repaints a critical parent bar including its bracket color variable', () => {
    const parent = makeTask({ id: 'P', startDate: '2026-02-02', endDate: '2026-02-08' });
    const child = makeTask({ id: 'A', startDate: '2026-02-02', endDate: '2026-02-04', parentId: 'P' });
    const { container } = render(
      <TaskRow
        task={parent}
        monthStart={new Date(Date.UTC(2026, 1, 1))}
        dayWidth={40}
        rowHeight={40}
        allTasks={[parent, child]}
        onTasksChange={vi.fn()}
        isCritical
      />
    );
    expect(getBar(container).classList.contains('gantt-tr-critical')).toBe(true);
    expect(getBar(container).style.backgroundColor).toBe('var(--gantt-critical-path-color, #dc2626)');
    expect(getBar(container).style.getPropertyValue('--gantt-parent-bar-color')).toBe('var(--gantt-critical-path-color, #dc2626)');
  });

  it('uses the inherited summary color for an uncolored group and its progress', () => {
    const parent = makeTask({ id: 'P', startDate: '2026-02-02', endDate: '2026-02-08', progress: 50 });
    const child = makeTask({ id: 'A', startDate: '2026-02-02', endDate: '2026-02-04', parentId: 'P' });
    const props = { monthStart: new Date(Date.UTC(2026, 1, 1)), dayWidth: 40, rowHeight: 40 };
    const { container, rerender } = render(<TaskRow {...props} task={parent} allTasks={[parent, child]} />);

    const defaultColor = 'var(--gantt-parent-bar-default-color, #782fc4)';
    const bar = getBar(container);
    expect(bar.style.getPropertyValue('--gantt-parent-bar-color')).toBe(defaultColor);
    expect(bar.style.getPropertyValue('--gantt-parent-progress-width')).toBe('50%');
    expect(bar.style.getPropertyValue('--gantt-parent-progress-color')).toContain(defaultColor);
    expect(bar.querySelector('.gantt-tr-progressBar')).toBeNull();

    const coloredParent = { ...parent, color: '#236645' };
    rerender(<TaskRow {...props} task={coloredParent} allTasks={[coloredParent, child]} />);
    expect(bar.style.getPropertyValue('--gantt-parent-bar-color')).toBe(coloredParent.color);
  });
});

describe('Overdue segment ending at today', () => {
  const props = {
    monthStart: new Date(Date.UTC(2026, 1, 1)),
    dayWidth: 40,
    rowHeight: 40,
    highlightExpiredTasks: true,
    overdueCutoff: 560,
  };

  it('paints below the progress overlay through the width of the current-day line', () => {
    const task = makeTask({ id: 'ongoing', startDate: '2026-02-11', endDate: '2026-02-20', progress: 20, color: '#236645' });
    const { container, rerender } = render(<TaskRow {...props} task={task} />);

    const bar = getBar(container);
    expect(bar.style.backgroundColor).toBe('rgb(35, 102, 69)');
    const edge = 'calc(160px + var(--gantt-today-indicator-width, 0px))';
    expect(bar.style.backgroundImage).toBe(`linear-gradient(to right, var(--gantt-expired-color) 0% ${edge}, transparent ${edge})`);
    expect(bar.querySelector<HTMLElement>('.gantt-tr-progressBar')?.style.width).toBe('20%');

    rerender(<TaskRow {...props} task={task} overridePosition={{ left: 480, width: 400 }} />);
    expect(bar.style.backgroundImage).toBe('');
    rerender(<TaskRow {...props} task={task} overridePosition={{ left: 440, width: 400 }} />);
    expect(bar.style.backgroundImage).toContain('0% calc(120px + var(--gantt-today-indicator-width, 0px))');
  });

  it('clamps an unfinished past task to its end and skips work on track or in the future', () => {
    const past = makeTask({ id: 'past', startDate: '2026-02-01', endDate: '2026-02-04', progress: 25 });
    const { container, rerender } = render(<TaskRow {...props} task={past} />);
    expect(getBar(container).style.backgroundImage).toContain('0% 100%');

    const onTrack = makeTask({ id: 'on-track', startDate: '2026-02-11', endDate: '2026-02-20', progress: 40 });
    rerender(<TaskRow {...props} task={onTrack} />);
    expect(getBar(container).style.backgroundImage).toBe('');
    rerender(<TaskRow {...props} task={{ ...past, progress: 100 }} />);
    expect(getBar(container).style.backgroundImage).toBe('');
    rerender(<TaskRow {...props} task={makeTask({ id: 'future', startDate: '2026-02-16', endDate: '2026-02-20' })} />);
    expect(getBar(container).style.backgroundImage).toBe('');
    rerender(<TaskRow {...props} task={past} highlightExpiredTasks={false} />);
    expect(getBar(container).style.backgroundImage).toBe('');
  });

  it('covers the entire painted width of a five-day month-scale bar whose end has passed', () => {
    const task = makeTask({ id: 'short', startDate: '2026-02-01', endDate: '2026-02-05' });
    const { container } = render(<TaskRow {...props} task={task} dayWidth={2} viewMode="month" overdueCutoff={28} />);
    const bar = getBar(container);
    expect(bar.style.width).toBe('10px');
    expect(bar.style.backgroundImage).toBe('linear-gradient(to right, var(--gantt-expired-color) 0% 100%, transparent 100%)');
  });

  it('uses the animated progress boundary in the summary overdue paint', () => {
    const parent = makeTask({ id: 'group', startDate: '2026-02-11', endDate: '2026-02-20', progress: 10 });
    const child = makeTask({ id: 'work', parentId: 'group', startDate: '2026-02-11', endDate: '2026-02-20' });
    const { container } = render(<TaskRow {...props} task={parent} allTasks={[parent, child]} />);
    const bar = getBar(container);
    const edge = 'calc(160px + var(--gantt-today-indicator-width, 0px))';
    expect(bar.style.getPropertyValue('--gantt-parent-progress-width')).toBe('10%');
    expect(bar.style.getPropertyValue('--gantt-parent-overdue-paint')).toBe(
      `linear-gradient(to right, transparent var(--gantt-parent-progress-width), var(--gantt-expired-color) var(--gantt-parent-progress-width) ${edge}, transparent ${edge})`,
    );
  });
});
