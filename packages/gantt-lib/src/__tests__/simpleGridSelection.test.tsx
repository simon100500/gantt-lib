// START_MODULE_CONTRACT
// PURPOSE: Verify the opt-in read-only SimpleGrid selection contract.
// SCOPE: Grid-owned key-based rectangle selection, Ctrl/Meta arbitrary toggles, highlighting,
//        plain-click reset, Shift/drag rectangles, virtualization stability and rerender callback safety.
// INPUTS: Read-only SimpleGrid instances with or without onSelectionChange.
// OUTPUTS: Assertions on emitted SimpleGridSelection payloads, DOM highlight state and callback counts.
// END_MODULE_CONTRACT
import React, { useState } from 'react';
import '@testing-library/jest-dom/vitest';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SimpleGrid } from '../components/SimpleGridVendor/SimpleGrid';
import type { SimpleGridColumn, SimpleGridSelection } from '../index';

type Row = { id: string; name: string; a: string; b: string };

const rows: Row[] = [
  { id: 'r1', name: 'One', a: '1a', b: '1b' },
  { id: 'r2', name: 'Two', a: '2a', b: '2b' },
  { id: 'r3', name: 'Three', a: '3a', b: '3b' },
];

const columns: SimpleGridColumn<Row>[] = [
  { id: 'name', title: 'Name', width: 120, getValue: (row) => row.name },
  { id: 'a', title: 'A', width: 80, getValue: (row) => row.a },
  { id: 'b', title: 'B', width: 80, getValue: (row) => row.b },
];

function makeRows(count: number): Row[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `r${index + 1}`,
    name: `Row ${index + 1}`,
    a: `${index + 1}a`,
    b: `${index + 1}b`,
  }));
}

function cell(container: HTMLElement, rowIndex: number, columnId: string): HTMLElement {
  return container.querySelector<HTMLElement>(`[data-testid="sg-cell-${rowIndex}-${columnId}"]`)!;
}

function click(target: HTMLElement, init: MouseEventInit = {}) {
  fireEvent.mouseDown(target, init);
  fireEvent.mouseUp(window, init);
  fireEvent.click(target, init);
}

function drag(from: HTMLElement, to: HTMLElement) {
  fireEvent.mouseDown(from);
  fireEvent.mouseMove(window);
  fireEvent.mouseOver(to);
  fireEvent.mouseUp(window);
}

function renderGrid(options: {
  rows?: Row[];
  onSelectionChange?: (selection: SimpleGridSelection | null) => void;
  virtualize?: boolean;
  visibleRowIndices?: readonly number[];
  visibleColumnIndices?: readonly number[];
  clearSelectionOnOutsideClick?: boolean;
  viewportHeight?: number;
} = {}) {
  const gridProps = {
    rows: options.rows ?? rows,
    columns,
    rowKey: (row: Row) => row.id,
    createRow: (): Row => ({ id: 'new', name: '', a: '', b: '' }),
    onChange: vi.fn(),
    readOnly: true,
    onSelectionChange: options.onSelectionChange,
    virtualize: options.virtualize,
    visibleRowIndices: options.visibleRowIndices,
    visibleColumnIndices: options.visibleColumnIndices,
    clearSelectionOnOutsideClick: options.clearSelectionOnOutsideClick,
    viewportHeight: options.viewportHeight,
  };
  const view = render(<SimpleGrid {...gridProps} />);
  return {
    ...view,
    rerenderGrid: (next: typeof options) => view.rerender(<SimpleGrid {...gridProps} {...next} />),
  };
}

describe('SimpleGrid opt-in read-only selection', () => {
  it('keeps legacy selection when onSelectionChange is omitted', () => {
    const { container } = renderGrid();
    const first = cell(container, 0, 'a');
    const second = cell(container, 1, 'b');

    click(first);
    click(second, { ctrlKey: true });

    expect(second).toHaveAttribute('data-active', 'true');
    expect(first).not.toHaveAttribute('data-selected');
    expect(first).not.toHaveAttribute('data-active');
  });

  it('reports a plain click as a single-cell selection and highlights it', () => {
    const onSelectionChange = vi.fn();
    const { container } = renderGrid({ onSelectionChange });
    const target = cell(container, 0, 'a');

    click(target);

    expect(onSelectionChange).toHaveBeenCalledTimes(1);
    expect(onSelectionChange).toHaveBeenLastCalledWith({
      rowKeys: ['r1'],
      columnIds: ['a'],
      added: [],
      excluded: [],
      active: { rowKey: 'r1', columnId: 'a' },
    });
    expect(target).toHaveAttribute('data-selected', 'true');
    expect(target).toHaveAttribute('data-active', 'true');
  });

  it('builds rectangle keys from row and column slices for Shift+click and drag', () => {
    const onSelectionChange = vi.fn();
    const { container } = renderGrid({ onSelectionChange });

    click(cell(container, 0, 'name'));
    click(cell(container, 1, 'b'), { shiftKey: true });

    expect(onSelectionChange).toHaveBeenLastCalledWith({
      rowKeys: ['r1', 'r2'],
      columnIds: ['name', 'a', 'b'],
      added: [],
      excluded: [],
      active: { rowKey: 'r1', columnId: 'name' },
    });
    expect(cell(container, 0, 'b')).toHaveAttribute('data-selected', 'true');
    expect(cell(container, 1, 'name')).toHaveAttribute('data-selected', 'true');
    expect(cell(container, 2, 'a')).not.toHaveAttribute('data-selected');

    drag(cell(container, 1, 'a'), cell(container, 2, 'b'));
    expect(onSelectionChange).toHaveBeenLastCalledWith({
      rowKeys: ['r2', 'r3'],
      columnIds: ['a', 'b'],
      added: [],
      excluded: [],
      active: { rowKey: 'r2', columnId: 'a' },
    });
    expect(cell(container, 2, 'b')).toHaveAttribute('data-selected', 'true');
    expect(cell(container, 0, 'name')).not.toHaveAttribute('data-selected');
  });

  it('toggles arbitrary cells with Ctrl/Meta including exclusions inside the rectangle', () => {
    const onSelectionChange = vi.fn();
    const { container } = renderGrid({ onSelectionChange });
    const base = cell(container, 0, 'a');
    const outside = cell(container, 2, 'b');

    click(base);
    click(outside, { ctrlKey: true });
    expect(onSelectionChange).toHaveBeenLastCalledWith({
      rowKeys: ['r1'],
      columnIds: ['a'],
      added: [{ rowKey: 'r3', columnId: 'b' }],
      excluded: [],
      active: { rowKey: 'r1', columnId: 'a' },
    });
    expect(outside).toHaveAttribute('data-selected', 'true');

    click(base, { ctrlKey: true });
    expect(onSelectionChange).toHaveBeenLastCalledWith({
      rowKeys: ['r1'],
      columnIds: ['a'],
      added: [{ rowKey: 'r3', columnId: 'b' }],
      excluded: [{ rowKey: 'r1', columnId: 'a' }],
      active: { rowKey: 'r1', columnId: 'a' },
    });
    expect(base).not.toHaveAttribute('data-selected');

    click(base, { metaKey: true });
    expect(onSelectionChange).toHaveBeenLastCalledWith({
      rowKeys: ['r1'],
      columnIds: ['a'],
      added: [{ rowKey: 'r3', columnId: 'b' }],
      excluded: [],
      active: { rowKey: 'r1', columnId: 'a' },
    });
    expect(base).toHaveAttribute('data-selected', 'true');

    click(outside, { metaKey: true });
    expect(onSelectionChange).toHaveBeenLastCalledWith({
      rowKeys: ['r1'],
      columnIds: ['a'],
      added: [],
      excluded: [],
      active: { rowKey: 'r1', columnId: 'a' },
    });
    expect(outside).not.toHaveAttribute('data-selected');
  });

  it('handles click-only gestures and Ctrl-clicking the same cell after a pointer selection', () => {
    const onSelectionChange = vi.fn();
    const { container } = renderGrid({ onSelectionChange });
    const target = cell(container, 0, 'a');

    fireEvent.click(target);
    expect(onSelectionChange).toHaveBeenLastCalledWith({
      rowKeys: ['r1'],
      columnIds: ['a'],
      added: [],
      excluded: [],
      active: { rowKey: 'r1', columnId: 'a' },
    });

    fireEvent.mouseDown(target);
    fireEvent.mouseUp(window);
    fireEvent.click(target, { ctrlKey: true });
    expect(onSelectionChange).toHaveBeenLastCalledWith({
      rowKeys: ['r1'],
      columnIds: ['a'],
      added: [],
      excluded: [{ rowKey: 'r1', columnId: 'a' }],
      active: { rowKey: 'r1', columnId: 'a' },
    });
  });

  it('resets multi-selection on a plain click and emits null on reset', () => {
    const onSelectionChange = vi.fn();
    const { container } = renderGrid({ onSelectionChange });
    const first = cell(container, 0, 'a');
    const added = cell(container, 2, 'b');

    click(first);
    click(added, { ctrlKey: true });
    click(cell(container, 1, 'name'));

    expect(onSelectionChange).toHaveBeenLastCalledWith({
      rowKeys: ['r2'],
      columnIds: ['name'],
      added: [],
      excluded: [],
      active: { rowKey: 'r2', columnId: 'name' },
    });
    expect(added).not.toHaveAttribute('data-selected');

    fireEvent.keyDown(container.querySelector('[data-testid="sg"]')!, { key: 'Escape' });
    expect(onSelectionChange).toHaveBeenLastCalledWith(null);
    expect(cell(container, 1, 'name')).not.toHaveAttribute('data-selected');
  });

  it('emits null when outside click clears the selection', () => {
    const onSelectionChange = vi.fn();
    const { container } = renderGrid({ onSelectionChange, clearSelectionOnOutsideClick: true });

    click(cell(container, 0, 'a'));
    expect(onSelectionChange).not.toHaveBeenCalledWith(null);

    fireEvent.mouseDown(document.body);
    expect(onSelectionChange).toHaveBeenLastCalledWith(null);
    expect(cell(container, 0, 'a')).not.toHaveAttribute('data-selected');
  });

  it('keeps key-based selection across virtual row windows without extra callbacks', () => {
    const onSelectionChange = vi.fn();
    const manyRows = makeRows(80);
    const { container, rerenderGrid } = renderGrid({
      rows: manyRows,
      onSelectionChange,
      virtualize: true,
      visibleRowIndices: [0, 1, 2],
    });

    click(cell(container, 0, 'name'));
    click(cell(container, 2, 'b'), { ctrlKey: true });
    const callsAfterSelect = onSelectionChange.mock.calls.length;
    const lastSelection = onSelectionChange.mock.calls.at(-1)![0];
    expect(lastSelection).toEqual({
      rowKeys: ['r1'],
      columnIds: ['name'],
      added: [{ rowKey: 'r3', columnId: 'b' }],
      excluded: [],
      active: { rowKey: 'r1', columnId: 'name' },
    });

    rerenderGrid({
      rows: manyRows.map((row) => ({ ...row })),
      onSelectionChange,
      virtualize: true,
      visibleRowIndices: [40, 41, 42],
    });
    expect(onSelectionChange).toHaveBeenCalledTimes(callsAfterSelect);

    rerenderGrid({
      rows: manyRows.map((row) => ({ ...row })),
      onSelectionChange,
      virtualize: true,
      visibleRowIndices: [0, 1, 2],
    });
    expect(onSelectionChange).toHaveBeenCalledTimes(callsAfterSelect);
    expect(cell(container, 0, 'name')).toHaveAttribute('data-selected', 'true');
    expect(cell(container, 2, 'b')).toHaveAttribute('data-selected', 'true');
  });

  it('keeps the selection unchanged while a virtualized grid scrolls', async () => {
    const onSelectionChange = vi.fn();
    const manyRows = makeRows(100);
    const { container } = renderGrid({
      rows: manyRows,
      onSelectionChange,
      virtualize: true,
      viewportHeight: 120,
    });
    const grid = container.querySelector<HTMLElement>('[data-testid="sg"]')!;

    click(cell(container, 0, 'a'));
    click(cell(container, 2, 'b'), { ctrlKey: true });
    const callsBeforeScroll = onSelectionChange.mock.calls.length;

    grid.scrollTop = 1500;
    fireEvent.scroll(grid);
    await waitFor(() => expect(container.querySelector('[data-testid="sg-cell-70-a"]')).not.toBeNull());

    expect(onSelectionChange).toHaveBeenCalledTimes(callsBeforeScroll);
    expect(onSelectionChange.mock.calls.at(-1)![0]).toEqual({
      rowKeys: ['r1'],
      columnIds: ['a'],
      added: [{ rowKey: 'r3', columnId: 'b' }],
      excluded: [],
      active: { rowKey: 'r1', columnId: 'a' },
    });

    grid.scrollTop = 0;
    fireEvent.scroll(grid);
    await waitFor(() => expect(container.querySelector('[data-testid="sg-cell-0-a"]')).not.toBeNull());
    expect(cell(container, 0, 'a')).toHaveAttribute('data-selected', 'true');
    expect(cell(container, 2, 'b')).toHaveAttribute('data-selected', 'true');
  });

  it('does not loop callbacks when a host rerenders with fresh rows, columns and callback identity', async () => {
    const calls: Array<SimpleGridSelection | null> = [];

    function Host() {
      const [, setTick] = useState(0);
      const [selection, setSelection] = useState<SimpleGridSelection | null>(null);
      return (
        <div data-selection={selection ? JSON.stringify(selection) : 'null'}>
          <SimpleGrid
            rows={rows.map((row) => ({ ...row }))}
            columns={columns.map((column) => ({ ...column }))}
            rowKey={(row) => row.id}
            createRow={() => ({ id: 'new', name: '', a: '', b: '' })}
            onChange={() => {}}
            readOnly
            onSelectionChange={(next) => {
              calls.push(next);
              setSelection(next);
              setTick((tick) => tick + 1);
            }}
          />
        </div>
      );
    }

    const { container } = render(<Host />);
    click(container.querySelector('[data-testid="sg-cell-0-a"]')!);

    await waitFor(() => expect(calls.length).toBe(1));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(calls.length).toBe(1);
    expect(calls[0]).toEqual({
      rowKeys: ['r1'],
      columnIds: ['a'],
      added: [],
      excluded: [],
      active: { rowKey: 'r1', columnId: 'a' },
    });
  });
});
