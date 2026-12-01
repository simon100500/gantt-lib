# Task Interface

```typescript
interface Task {
  id: string;
  name: string;
  startDate?: string | Date;
  endDate?: string | Date;
  durationDays?: number;
  fixedStartDate?: string | null;
  fixedEndDate?: string | null;
  baselineStartDate?: string | Date;
  baselineEndDate?: string | Date;
  type?: 'task' | 'milestone';
  color?: string;
  progress?: number;
  accepted?: boolean;
  composite?: boolean;
  dependencies?: TaskDependency[];
  locked?: boolean;
  synced?: boolean;
  divider?: 'top' | 'bottom';
  parentId?: string;
  activities?: TaskActivity[];
  activityChain?: boolean | 'push';
}
```

| Field | Type | Required | Default | Constraints and Notes |
|---|---|---|---|---|
| `id` | `string` | yes | — | Must be unique across all tasks in the array. Duplicate IDs cause undefined behavior in cascade and validation. |
| `name` | `string` | yes | — | Displayed as text label on the task bar. No length limit enforced, but very long names may overflow the bar visually. |
| `startDate` | `string \| Date` | no | `undefined` | ISO date (`'2026-02-01'`) or `Date` object. Omit it when the start is unknown. Date arithmetic uses UTC. |
| `endDate` | `string \| Date` | no | `undefined` | Same format as `startDate`. The end is inclusive. A regular task with equal dates occupies one day column. |
| `durationDays` | `number` | no | `undefined` | Duration estimate in project days while a boundary is missing. With both dates set, the chart calculates duration using the project calendar. |
| `fixedStartDate`, `fixedEndDate` | `string \| null` | no | `undefined` | Pin the corresponding date with a `YYYY-MM-DD` value. Omission or `null` leaves that boundary movable. |
| `baselineStartDate` | `string \| Date` | no | `undefined` | Optional baseline start for planned schedule visualization. Only used when `showBaseline={true}` on `GanttChart`. Does not affect scheduling, drag, or dependencies. |
| `baselineEndDate` | `string \| Date` | no | `undefined` | Optional baseline end for planned schedule visualization. Rendered as a thin line under the main bar when both baseline dates are present. |
| `type` | `'task' \| 'milestone'` | no | `'task'` | Explicit task subtype. `type: 'milestone'` renders the item as a diamond, keeps it single-date, and synchronizes `endDate` with `startDate`. Omitting the field keeps existing regular task behavior, including for same-day tasks. |
| `color` | `string` | no | `'#3b82f6'` | Any valid CSS color value (hex, rgb, named color). Applied as the task bar background color. |
| `progress` | `number` | no | `undefined` | Range: 0–100. Decimal values are rounded for display. `0` or `undefined` means no progress bar is rendered. Progress is purely visual — it does not restrict drag behavior. |
| `accepted` | `boolean` | no | `undefined` | Only meaningful when `progress === 100`. `true` renders a green progress bar. `false` or `undefined` at 100% renders a yellow bar. Has no effect when progress is not 100. |
| `composite` | `boolean` | no | `false` | Marks a task as a composite Gantt bar whose direct children (tasks with `parentId` equal to this task's `id`) form its detail rows. The bar range is derived from the children. Hover previews child mini-bars; clicking the bar or its task-list disclosure button expands compact rows in both panes. |
| `dependencies` | `TaskDependency[]` | no | `undefined` | Array of predecessor links. Dependencies are defined on the **successor** task, pointing to the predecessor via `taskId`. See Section 5 and Section 6. |
| `locked` | `boolean` | no | `undefined` | When `true`, the task cannot be dragged or resized. Task name and dates cannot be edited in the task list. Independent of `progress` and `accepted` — consumer controls locking separately. |
| `synced` | `boolean` | no | `undefined` | When `false`, the task bar renders with a dashed border indicating it was modified outside the central scheduling engine and has not yet been re-synced. `undefined` or `true` renders normally. Only relevant in projects using the Locations Layer (work templates / locations / assignments). |
| `divider` | `'top' \| 'bottom'` | no | `undefined` | Optional horizontal divider line for visual grouping. `'top'` renders a bold line above the task row. `'bottom'` renders a bold line below the task row. Spans the full grid width. |
| `parentId` | `string` | no | `undefined` | ID of the parent task for hierarchy (parent-child relationships). Child tasks are indented in the task list. Parent tasks display with a gradient background and collapse/expand button. Dragging a task between child tasks automatically assigns it the same parent. **Unlimited nesting depth** is supported. Hierarchical numbering (1, 1.1, 1.1.1, 2...) is displayed in the task list's № column. |
| `activities` | `TaskActivity[]` | no | `undefined` | Optional list of work bars rendered as lanes packed into sub-lanes of this row (e.g. finishing works on one floor). Replaces the main bar for the row and grows the row height to fit concurrent activities. Works in gantt mode only — see [Row Activities](#row-activities-v01390). |
| `activityChain` | `boolean \| 'push'` | no | `undefined` | ОН-конвейер (finish-to-start chain) for row activities. Inside the row every work follows the previous one; identical works of consecutive chained rows (floors) are linked too. `true` — hard conveyor: dragging shifts the whole chain below by the same delta. `'push'` — ASAP "pushing" mode: gaps fill when moving up the flow, a successor shifts down only after a collision; an activity's `lag` keeps its gap constant. |

## Tasks with incomplete dates

```typescript
const tasks: Task[] = [
  { id: 'survey', name: 'Site survey', durationDays: 3 },
  { id: 'trenches', name: 'Excavate trenches', startDate: '2026-02-09' },
  { id: 'inspection', name: 'Inspection', endDate: '2026-02-13' },
];
```

- With neither date set, the chart shows an **Assign dates** action for editable tasks. The calendar lets the user set both dates in one session.
- With one date set, the bar fades toward the open end. Its known edge can be moved or linked. Groups with incomplete children display their known date range as preliminary.
- Entering a duration with one date set calculates the missing boundary in project days. An existing estimate also completes the range when a start or end date is entered. Clearing a date clears the duration estimate.
- TypeScript consumers should handle `undefined` before doing date arithmetic and in handlers that persist date changes.

---

## Task Hierarchy — Parent-Child Relationships (v0.18.0+)

## Milestones (v0.70.0+)

Milestones are an explicit task subtype representing zero-duration events (e.g., approvals, deadlines, deliverables). They are not a separate project/group model.

### Creating a Milestone

```typescript
const milestone: Task = {
  id: 'approval',
  name: 'Approval complete',
  startDate: '2026-04-12',
  endDate: '2026-04-12',
  type: 'milestone',
};
```

### Core Behavior

- **Diamond rendering** — `type: 'milestone'` renders as a diamond on the chart instead of a rectangular bar. Diamond size is 14px (default).
- **Single-date enforcement** — Milestones are always single-date tasks (`startDate === endDate`). If a consumer passes different start/end dates, the library normalizes `endDate` to match `startDate` via `normalizeTaskDatesForType()`.
- **Same-day vs milestone** — A same-day regular task (`type: 'task'` or no `type`) stays a rectangular bar. Only explicit `type: 'milestone'` triggers diamond rendering.
- **No new grouping** — `parentId` hierarchy remains the only parent/project grouping mechanism. Milestones do not introduce a `project` or `group` type.

### Chart Interaction

- **Drag** — Milestones can only be **moved** (drag). Resize is disabled because milestones have zero duration. The library forces `mode: 'move'` even if the cursor is near the bar edges.
- **Width** — During drag, milestone width is always clamped to a single day (`dayWidth` pixels). After all date calculations, the engine forces `newWidth = dayWidth` to prevent visual stretching.
- **Cascade** — When a milestone is a predecessor in a dependency chain, its `endDate` is treated as equal to `startDate` (zero duration). The cascade engine uses `normalizePredecessorDates()` to handle this automatically.
- **Zero-lag cascade** — With `FS lag: 0`, a milestone successor lands on the predecessor's finish date. Regular work after a milestone starts on the following day; two linked milestones may share the same date.

### Dependency Lines

- Connection points are calculated via `calculateMilestoneConnectionBounds()` — lines attach to the diamond edges (offset by half the diamond diagonal), not the full bar edges.
- For stacked milestones in the same column, dependency lines render as straight vertical lines instead of diagonal chamfers.
- **FS is successor-type-aware:** a zero-lag milestone successor lands on the predecessor finish date, while regular work after a milestone starts on the following day. SS/FF/SF keep their normal anchor rules.

### Task List

- **Duration display** — Milestones show `◆` in the duration column (instead of `1д` for a same-day task).
- **Date editing** — Changing start or end date moves the entire milestone to that date (both dates are synchronized).
- **Duration editing** — Setting duration to `0` converts a regular task to milestone. Setting a positive duration on a milestone converts it to a regular task. This is the inline way to toggle milestone type.
- **Dependency editing** — Milestone predecessors have their `endDate` treated as equal to `startDate` for lag calculations in the dependency popover.

### Type Conversion

| Action | Result |
|--------|--------|
| Set `type: 'milestone'` on a task | Converts to diamond, `endDate` synced to `startDate` |
| Set `type: 'task'` on a milestone | Converts to bar, keeps current `startDate`, `endDate` recalculated from duration |
| Edit duration to `0` in TaskList | Sets `type: 'milestone'`, `endDate = startDate` |
| Edit duration to `>0` in TaskList | Sets `type: 'task'`, `endDate` calculated from duration |

The library supports unlimited-depth task hierarchy via the `parentId` property:

```typescript
interface Task {
  // ... other fields
  parentId?: string; // ID of parent task
}
```

### Composite Gantt Tasks

`composite` adds an expandable Gantt presentation to a task hierarchy without
changing the `parentId` relationship:

- Direct children are rendered as compact detail rows when the composite is expanded.
- The Gantt bar's date range follows the earliest child start and latest child end.
- Hovering the bar previews child intervals. Click the bar or the disclosure icon
  in the task-list row to expand or collapse; clicking the task name keeps its
  standard selection and scroll behavior.
- Detail rows appear in both the task list and chart and use a subtle tint of the
  parent task's `color`. Their hover state is synchronized across both panes.
- Dragging the composite bar moves the group; dragging a detail bar edits that child.
- For controlled expansion, pass `collapsedParentIds` and update it in
  `onToggleCollapse`.

See the [Composite Tasks example](../../README.md#составная-работа-gantt-accordion)
for a minimal data setup.

**Key Features:**

1. **Unlimited Nesting Depth** — No artificial limit on hierarchy levels (1, 1.1, 1.1.1, 1.1.1.1, etc.)

2. **Hierarchical Numbering** — The task list № column automatically displays hierarchical numbers:
   ```
   1    Root Task 1
   1.1    Child of 1
   1.1.1    Grandchild of 1.1
   1.1.2    Another grandchild
   2    Root Task 2
   ```

3. **Visual Indicators** — Parent tasks have:
   - Gradient background
   - Collapse/expand button
   - Vertical guide lines for nested children

4. **Drag-and-Drop** — Dragging a task between child tasks automatically assigns it the same `parentId`

**Hierarchy Rules:**

- **One-level parenting**: A child can have only one parent (single `parentId` reference)
- **No cycles**: A task cannot be its own ancestor (validated by the library)
- **Parent task dates**: Parent tasks can have their own dates, independent of children
- **Parent progress**: Parent tasks can have their own progress, independent of children

**Promote/Demote Buttons:**

The task list includes hierarchy control buttons:
- **⬆ Promote** — Move task to root level (remove `parentId`)
- **⬇ Demote** — Make task a child of the previous visible task (set `parentId`)

**Example — Hierarchy Setup:**

```tsx
const tasks: Task[] = [
  {
    id: '1',
    name: 'Project Phase 1',
    startDate: '2026-03-01',
    endDate: '2026-03-15',
    progress: 50,
    // No parentId = root level task
  },
  {
    id: '1-1',
    parentId: '1',  // Child of '1'
    name: 'Design',
    startDate: '2026-03-01',
    endDate: '2026-03-05',
    progress: 100,
  },
  {
    id: '1-1-1',
    parentId: '1-1',  // Grandchild (nested)
    name: 'UI Mockups',
    startDate: '2026-03-01',
    endDate: '2026-03-03',
    progress: 100,
  },
  {
    id: '1-1-2',
    parentId: '1-1',  // Sibling of 1-1-1
    name: 'API Design',
    startDate: '2026-03-04',
    endDate: '2026-03-05',
    progress: 100,
  },
  {
    id: '1-2',
    parentId: '1',  // Another child of '1'
    name: 'Development',
    startDate: '2026-03-06',
    endDate: '2026-03-15',
    progress: 0,
  },
];
```

**Resulting Display:**
```
№    Name                     Start    End
1    Project Phase 1          01.03    15.03
1.1  Design                  01.03    05.03
1.1.1  UI Mockups            01.03    03.03
1.1.2  API Design            04.03    05.03
1.2  Development             06.03    15.03
```

**Handling Promote/Demote:**

```tsx
// Optional: Provide custom handlers
const handlePromoteTask = useCallback((taskId: string) => {
  setTasks(currentTasks => {
    const task = currentTasks.find(t => t.id === taskId);
    if (!task || !task.parentId) return currentTasks;

    // Option 1: Simple promote (remove parentId)
    return currentTasks.map(t =>
      t.id === taskId ? { ...t, parentId: undefined } : t
    );

    // Option 2: Reposition after siblings (advanced)
    // Find last sibling and insert after it
  });
}, []);

const handleDemoteTask = useCallback((taskId: string, newParentId: string) => {
  setTasks(currentTasks => {
    return currentTasks.map(t =>
      t.id === taskId ? { ...t, parentId: newParentId } : t
    );
  });
}, []);

<GanttChart
  tasks={tasks}
  showTaskList={true}
  onPromoteTask={handlePromoteTask}   // Optional
  onDemoteTask={handleDemoteTask}     // Optional
/>
```

**Note:** If `onPromoteTask` and `onDemoteTask` are not provided, the library uses internal default logic.

---

## Row Activities (v0.139.0+)

A task can carry its own list of works rendered as bars packed into sub-lanes of
one row. `activities` **replaces the main bar** for that row: the row height
grows to fit concurrent activities, and first-fit lane packing decides which
sub-lane each work occupies.

```typescript
interface TaskActivity {
  id: string;                      // unique within the host task
  name: string;                    // rendered inside the bar
  startDate: string | Date;
  endDate: string | Date;          // same inclusive-day rules as Task
  color?: string;                  // falls back to the default task bar color
  lag?: number;                    // required gap in days from the previous chain work
  tooltipFields?: TaskActivityTooltipField[]; // extra rows in the hover tooltip
  progress?: number;               // 0–100, fills the bar, adds "Готовность" to the tooltip
}
```

Behavior notes:

- **Visual bars only** — activities carry no hierarchy and no host-side
  dependencies; the host owns their dates. Progress is visual like `Task.progress`.
- **Conveyor** — `activityChain: true` keeps the finish-to-start chain rigid:
  dragging a work shifts the whole chain below by the same delta.
  `activityChain: 'push'` compacts gaps ASAP while a set `lag` keeps its gap
  constant.
- **Links** — consecutive works of a row are joined visually (see
  [Dependencies → Activity Links](./03-dependencies.md#activity-links));
  the optional explicit graph is passed via the `activityDependencies` prop and
  is also purely visual.

[← Back to API Reference](./INDEX.md)
