import { fireEvent, screen, within } from '@testing-library/react';

type DateColumn = 'startDate' | 'endDate';

export function taskCell(container: HTMLElement, taskId: string, columnId: string) {
  const row = container.querySelector<HTMLElement>(`tr[data-gantt-task-row-id="${taskId}"]`)!;
  return within(row).getByTestId(new RegExp(`^sg-cell-\\d+-${columnId}$`));
}

export function openTaskCalendar(container: HTMLElement, taskId: string, columnId: DateColumn) {
  fireEvent.click(within(taskCell(container, taskId, columnId)).getByRole('button', { name: /^Открыть календарь/ }));
  return screen.getByRole('dialog');
}

export function pickTaskDate(container: HTMLElement, taskId: string, columnId: DateColumn, date: string) {
  const calendar = openTaskCalendar(container, taskId, columnId);
  fireEvent.click(calendar.querySelector(`button[data-day="${date}"]`)!);
}
