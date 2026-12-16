// START_MODULE_CONTRACT
// PURPOSE: Verify alignment of nested SimpleGrid column headers after windowing.
// SCOPE: Leading frozen columns, multi-tier groups and virtual gaps between mounted columns.
// INPUTS: Named grouped columns and a changing set of mounted column indexes.
// OUTPUTS: Assertions on header row spans and group fragments around omitted columns.
// END_MODULE_CONTRACT
import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { SimpleGrid } from '../components/SimpleGridVendor/SimpleGrid';

it('reserves the same horizontal gaps in all header tiers after the column window moves', () => {
  const columns = ['label', 'a', 'b', 'c', 'd', 'e'].map(id => ({ id, title: id, width: 80, getValue: (row: string) => row }));
  const summaryColumn = { width: 80, getValue: (row: string) => row };
  const columnGroups = [
    { id: 'group', title: 'Group', summaryColumn,
      children: [{ id: 'nested', title: 'Nested', summaryColumn, children: ['a', 'b', 'c', 'd'] }] },
    { id: 'other', title: 'Other', summaryColumn, children: ['e'] },
  ];
  const grid = (visibleColumnIndices: number[]) => <SimpleGrid rows={['row']} columns={columns} columnGroups={columnGroups}
    rowKey={row => row} createRow={() => ''} frozenColumnIds={['label']} visibleColumnIndices={visibleColumnIndices} />;
  const { container, rerender, getAllByTestId } = render(grid([0, 1, 2, 3, 4, 5]));
  const spans = () => [...container.querySelectorAll<HTMLTableCellElement>('thead th[aria-hidden="true"]')].map(cell => cell.rowSpan);
  expect(spans()).toEqual([]);

  rerender(grid([0, 3, 4, 5]));
  expect(spans()).toEqual([3]);
  expect(getAllByTestId('sg-group-header-nested').map(cell => (cell as HTMLTableCellElement).colSpan)).toEqual([2]);

  rerender(grid([0, 1, 3, 5]));
  expect(spans()).toEqual([3, 3]);
  expect(getAllByTestId('sg-group-header-group').map(cell => (cell as HTMLTableCellElement).colSpan)).toEqual([1, 1]);
  expect(getAllByTestId('sg-group-header-nested').map(cell => (cell as HTMLTableCellElement).colSpan)).toEqual([1, 1]);
});
