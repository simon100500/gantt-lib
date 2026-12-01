// START_MODULE_CONTRACT
// PURPOSE: Verify chart visibility and task-list interaction across chart layouts.
// SCOPE: Chart surface, native grid header height, task selection, scroll requests, labels, and hydration.
// INPUTS: GanttChart visibility props and task fixtures.
// OUTPUTS: Assertions on rendered UI and scroll requests when a task name is selected.
// END_MODULE_CONTRACT

import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { GanttChart, type Task } from '../components/GanttChart';

vi.mock('../components/ui/DatePicker', () => ({
  DatePicker: ({ value }: { value?: string }) => <button type="button">{value}</button>,
}));

vi.mock('../components/ui/Popover', () => ({
  Popover: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  PopoverTrigger: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  PopoverContent: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe('GanttChart showChart', () => {
  const tasks: Task[] = [
    {
      id: 'task-1',
      name: 'Task 1',
      startDate: '2026-02-01',
      endDate: '2026-02-03',
    },
  ];

  it('keeps task list and calendar header layout heights identical', () => {
    const { container } = render(
      <GanttChart
        tasks={tasks}
        showTaskList
        headerHeight={40}
      />
    );

    const taskList = container.querySelector('.gantt-simple-grid') as HTMLElement;
    const stickyHeader = container.querySelector('.gantt-stickyHeader') as HTMLElement;

    expect(taskList.querySelector('[data-sg] thead')).not.toBeNull();
    expect(taskList.style.getPropertyValue('--gantt-grid-header-height')).toBe('41px');
    expect(stickyHeader.style.height).toBe('41px');
  });

  it('hides the chart surface when showChart is false', () => {
    const { container } = render(
      <GanttChart
        tasks={tasks}
        showTaskList
        showChart={false}
      />
    );

    const chartSurface = container.querySelector('.gantt-chartSurface') as HTMLDivElement | null;
    expect(chartSurface).not.toBeNull();
    expect(chartSurface?.classList.contains('gantt-chart-hidden')).toBe(true);
    expect(getComputedStyle(chartSurface as HTMLDivElement).display).toBe('none');
  });

  it('selects a task name with the chart hidden and scrolls to its date with the chart visible', () => {
    const { container, getByTestId, rerender } = render(
      <GanttChart tasks={tasks} showTaskList showChart={false} />
    );
    const scroller = container.querySelector('.gantt-scrollContainer') as HTMLDivElement;
    const scrollTo = vi.fn();
    scroller.scrollTo = scrollTo;
    scroller.scrollLeft = 24;

    const nameCell = getByTestId('sg-cell-0-name');
    fireEvent.click(nameCell);

    expect(nameCell.hasAttribute('data-active')).toBe(true);
    expect(nameCell.closest('tr')?.hasAttribute('data-gantt-row-selected')).toBe(true);
    expect(scroller.scrollLeft).toBe(24);
    expect(scrollTo).not.toHaveBeenCalled();

    rerender(<GanttChart tasks={tasks} showTaskList showChart />);
    fireEvent.click(nameCell);

    expect(scrollTo).toHaveBeenCalledWith({ left: expect.any(Number), behavior: 'smooth' });
  });

  it('conditionally renders external task date and name labels', () => {
    const { container } = render(
      <GanttChart
        tasks={tasks}
        showTaskDateLabels={false}
        showTaskNames={false}
      />
    );

    expect(container.querySelector('.gantt-tr-dateLabelLeft')).toBeNull();
    expect(container.querySelector('.gantt-tr-externalTaskName')).toBeNull();
    expect(container.querySelector('.gantt-tr-taskDuration')?.textContent).toBe('2 д');
  });

  it('keeps external task labels enabled by default', () => {
    const { container } = render(<GanttChart tasks={tasks} />);

    expect(container.querySelector('.gantt-tr-dateLabelLeft')?.textContent).toBe('1–3 фев');
    expect(container.querySelector('.gantt-tr-externalTaskName')?.textContent).toBe('Task 1');
  });

  it('shows narrow regular task duration in right labels, never before the bar', () => {
    const oneDayTasks: Task[] = [
      { id: 'short-1', name: 'Short 1', startDate: '2026-02-01', endDate: '2026-02-01' },
      { id: 'short-2', name: 'Short 2', startDate: '2026-02-02', endDate: '2026-02-02' },
    ];
    const { container } = render(<GanttChart tasks={oneDayTasks} />);

    // «Перед полосой» подпись осталась только у мини-баров бар-аккордеона (compactDetail)
    expect(container.querySelector('.gantt-tr-durationBeforeBar')).toBeNull();
    const row = container.querySelector('.gantt-tr-row[data-gantt-task-row-id="short-1"]') as HTMLElement;
    const rightLabels = row.querySelector('.gantt-tr-rightLabels') as HTMLElement;
    expect(rightLabels.querySelector('.gantt-tr-externalDuration')?.textContent).toBe('1 д');
    expect(row.querySelector('.gantt-tr-taskDuration')).toBeNull();
  });

  it('hydrates vh-height virtualized task lists without row-count mismatch', async () => {
    const manyTasks: Task[] = Array.from({ length: 60 }, (_, index) => ({
      id: `task-${index + 1}`,
      name: `Task ${index + 1}`,
      startDate: '2026-02-01',
      endDate: '2026-02-03',
    }));
    const element = (
      <GanttChart
        tasks={manyTasks}
        showTaskList
        containerHeight="80dvh"
        rowHeight={36}
      />
    );
    const originalWindow = globalThis.window;

    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: undefined,
    });
    const serverHtml = renderToString(element);
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: originalWindow,
    });

    const container = document.createElement('div');
    container.innerHTML = serverHtml;
    document.body.appendChild(container);
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const root = hydrateRoot(container, element);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(
      consoleErrorSpy.mock.calls.some((call) => String(call[0]).includes('Hydration failed'))
    ).toBe(false);

    root.unmount();
    consoleErrorSpy.mockRestore();
    container.remove();
  });
});
