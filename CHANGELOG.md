# Changelog

All notable changes to this project will be documented in this file.

## [0.201.0] - 2026-12-18

### Added

- Read-only SimpleGrid now supports onSelectionChange with keyed ranges, Ctrl/Meta additions and exclusions across virtual windows.

## [0.200.15] - 2026-12-17

### Fixes

- Keep nested SimpleGrid column headers aligned with the corresponding data cells during horizontal scrolling.

## [0.200.14] - 2026-12-12

### Fixes

- Keep the overdue color underneath work progress so fractional widths and zoom levels do not expose the future bar color at the seam.

## [0.200.13] - 2026-12-12

### Fixes

- Extend the overdue fill to the trailing edge of the Today indicator at any configured line width.

## [0.200.12] - 2026-12-12

### Changes

- Move daily plan and fact editing to SimpleGrid with the shared timeline viewport and spreadsheet paste.
- Keep plan and variance colors visible in selected ranges. Share the active selection with the task list.
- Allow selecting and filling across section headers while keeping their cells read-only.

## [0.200.11] - 2026-12-12

### Fixes

- Keep the fill of both summary bar tips aligned with the bar when progress or overdue coloring crosses a tip.

## [0.200.10] - 2026-12-11

### Fixes

- Cover the full painted width of short, fully elapsed bars in `until-today` mode, including any width added by bar padding.

## [0.200.9] - 2026-12-11

### Fixes

- Add `expiredHighlightMode="until-today"` to highlight only unfinished elapsed time, aligned with the Today line.

## [0.200.8] - 2026-12-11

### Fixes

- Use `--gantt-parent-bar-default-color` to theme summary bars and their progress without assigning task colors or showing color markers in the task list.

## [0.200.7] - 2026-12-09

### Performance

- Keep the move and resize cursor on a single overlay during task and resource bar drags, avoiding document-wide style recalculation on grab and release.

## [0.200.6] - 2026-12-04

### Performance

- Reduce re-renders of the calendar header and task list during bar drags, including partial tasks and charts with batch deletion enabled.
- Reuse an explicit date range after a drop when its bounds are unchanged.

### Fixes

- Restore the parent color tint on composite detail rows in the task list.
- Show the draft end date while editing duration in the legacy task-list row.

## [0.200.5] - 2026-12-02

### Features

- Toggle the selected task group with `Alt` + `~` while preserving the state of nested groups.

### Fixes

- Allow locked tasks and their descendants to move among siblings with the row shortcuts or by dragging the row number.

## [0.200.4] - 2026-12-02

### Fixes

- Use smaller day labels in the task-list date picker while preserving the size of the date buttons.

## [0.200.3] - 2026-12-02

### Fixes

- Indenting into a collapsed branch opens it and keeps the moved task selected for immediate outdent.

## [0.200.2] - 2026-12-02

### Features

- Hosts can handle Shift+Delete for the selected task rows in a single callback, including selections beyond the rendered window.

## [0.200.1] - 2026-12-01

### Fixes

- Alt+Enter commits the task name and opens the new sibling's name editor. Repeated presses insert rows in order.

## [0.200.0] - 2026-12-01

### Features

- Hosts can handle a paste at the selected task cell with the clipboard text, anchor and complete visible task order.
- Use Alt+Enter to insert a sibling, Alt+Up or Alt+Down to move a branch, and Alt+Shift+Left or Alt+Shift+Right to change its level.

### Fixes

- Delete clears the task name without removing the row.
- Selecting a task name with the timeline hidden keeps the task list in place.

## [0.2.4] - 2026-12-01

### Fixes

- Selecting a task name keeps the list in place when the timeline is hidden. The list can still be scrolled horizontally.

## [0.2.3] - 2026-12-01

### Fixes

- Use an existing task duration to fill the opposite date when a start or end is entered in the table or on the timeline.

## [0.2.2] - 2026-12-01

### Features

- Release the SimpleGrid-backed task list with inline and range editing, compound editors, and column visibility controls.
- Add blank task rows directly in the table and schedule tasks with either date omitted.
- Let controlled charts apply task-list batches atomically and preserve scheduling intents for duration edits.

## [0.2.0-beta.5] - 2026-12-01

### Fixes

- Report duration-column fills and pastes as scheduling intents so hosts can reschedule linked tasks together.

## [0.2.0-beta.4] - 2026-12-01

### Fixes

- Keep the error banner's close button within view when the task list scrolls horizontally.

## [0.2.0-beta.3] - 2026-12-01

### Fixes

- Let users dismiss task-list edit errors and scroll long messages within the banner.

## [0.2.0-beta.2] - 2026-12-01

### Fixes

- Keep the caret on the same line in empty and filled task-name editors.

## [0.2.0-beta.1] - 2026-12-01

### Changed

- Add and Insert immediately create a blank task row. The name opens in its own cell, and cancelling the edit keeps the row.

## [0.2.0-alpha.10] - 2026-12-01

### Fixes

- Change the visibility of several task-list columns together with Apply. The table keeps its current columns while you edit the selection.

## [0.2.0-alpha.9] - 2026-11-29

### Added

- Export the task list's SimpleGrid and its column types for standalone editable tables.

## [0.2.0-alpha.8] - 2026-11-29

### Added

- Custom task-list columns can open a native compound row editor and commit its fields in one change.

## [0.2.0-alpha.7] - 2026-11-29

### Fixes

- Preserve localized decimal values in task-list progress and duration edits.

## [0.2.0-alpha.6] - 2026-11-29

### Fixes

- Let controlled charts persist direct task-list range edits as one batch and own undo and redo.
- Validate spreadsheet edits in custom text-bound task-list columns.

## [0.2.0-alpha.5] - 2026-11-29

### Fixes

- Keep violet date pins against their dates and give the calendar button its own space.
- Allow hosts to restrict native pins to eligible task rows in the table and calendar.

## [0.2.0-alpha.4] - 2026-11-29

### Fixes

- Keep neighbouring task-list columns at their current widths during drag and on release.
- Wrap task names at word boundaries within the configured line limit.

## [0.2.0-alpha.3] - 2026-11-28

### Fixes

- Open the insertion field directly after the selected task or its visible subtree and keep both panes aligned while editing.

## [0.2.0-alpha.2] - 2026-11-28

### Fixes

- Preserve horizontal task-list separators in applications that reset border styles.

## [0.2.0-alpha.1] - 2026-11-28

### Fixes

- Scope SimpleGrid utility styles to the grid and its popups so responsive layouts in host applications keep their own styles.

## [0.2.0-alpha.0] - 2026-11-28

### Features

- Integrate SimpleGrid with inline editing, range paste, and task subtree reorder and nesting.
- Add tasks with either date omitted, show open-ended bars, and support moving and linking known boundaries.
- Edit both dates and their pins in one calendar. Preview the range and derive a missing boundary from a duration edit.

### Performance

- Limit open-ended bars and their link handles to the viewport window. Mount date assignment controls only where they can be used.
- Reuse the task list and ordinary bars during horizontal panning. Reuse each task's duration while evaluating its incoming constraints.

### Documentation

- Document optional dates, duration estimates, date pins, and dependency behavior with incomplete schedules.

## [0.146.16] - 2026-11-27

### Features

- Open the configured Task List row menu with a right-click or the ellipsis button.
- Show or hide built-in and custom columns from the triangle in each Task List column header.

### Fixes

- Show the day number directly on the timeline marker flag.

### Documentation

- Document custom row menu commands, built-in task operations, and controlled column visibility.

## [0.146.15] - 2026-11-27

### Fixes

- Show all column resize guides when hovering over the task list header.
- Extend tree lines below the chevron of expanded groups at every nesting depth.

### Demo

- Add row controls for raising or lowering a task's hierarchy level in the Construction Project demo.

## [0.146.14] - 2026-11-26

### Fixes

- Restore duration controls and let users pin or unpin the current date directly from the task calendar.

## [0.146.13] - 2026-11-26

### Features

- Identify fixed task dates in the calendar and edit the existing anchors with explicit confirmation.

## [0.146.12] - 2026-11-26

### Features

- Shift-click task-list checkboxes to select or clear a range of visible rows.

## [0.146.11] - 2026-11-26

### Fixes

- Restore original light-theme resize grips, dependency ports and fixed-date markers while allowing dark-specific styling.

## [0.146.10] - 2026-11-26

### Fixes

- Keep plain task and activity labels readable on light-colored bars in dark themes without changing the light theme.

## [0.146.9] - 2026-11-26

### Fixes

- Restore plain text labels on task and group bars, preserving the original light-theme label styling and supporting themed external labels.

## [0.146.8] - 2026-11-26

### Fixes

- Make chart, table and calendar colors themeable with semantic CSS variables, including portal content and status states.
- Improve contrast of timeline labels, task bars, dependency links, fixed-date markers and focus indicators across light and dark themes.

## [0.146.0] - 2026-10-06

### Features

- Link type can now be changed directly in the dependency edit popover. The bottom-left `[icon] type ▾` button opens the list of all four link types (ОН/НН/ОО/НО) with the current one highlighted; a type that already exists between the same task pair is disabled. Switching updates the dependency in place — no delete/re-create needed: the lag is preserved, the successor dates are rescheduled per the new anchor rules, and the popover stays open.

## [0.145.2] - 2026-10-05

### Performance

- Full-project scheduling indexes direct children once and consumes the dependency queue without shifting arrays. Parent discovery and rollups no longer scan the full graph per task. A 4000-activity benchmark drops from 72–75ms to 37–38ms with identical results; nested parents, locks, calendars and sparse updates retain their semantics.

## [0.145.1] - 2026-10-05

### Fixes

- Optional TaskActivity.laneGroup keeps parallel activity branches in stable lanes across gaps. True overlaps still use separate lanes; bars, row heights and dependency ports share the same layout.

## [0.145.0] - 2026-10-05

### Breaking changes

- Task menus and row action buttons are consumer-owned: configure `renderTaskListActions`, `renderTaskListMenu` or `taskListMenuCommands`; mutation callbacks no longer insert implicit UI. Footer task creation now requires `enableAddTask={true}`.

### Features

- Export `TaskListActionContext` with capability-checked native insert, promote, demote, duplicate, ungroup and delete operations. Custom renderers can compose existing commands or return null per row.

## [0.144.1] - 2026-10-05

### Fixes

- Add opt-in `Task.progressAggregation: "manual"` for view-only parent rows: preserve authoritative progress when display grouping changes, while parent dates and default duration-weighted rollups retain their existing behavior.

## [0.144.0] - 2026-10-04

### Features

- Add `dimExcluded` to `activityDependencyHighlight`: edges outside the selected chain render at reduced opacity (CSS var `--gantt-dependency-dim-opacity`, default 0.16; lag labels at 0.4) instead of being omitted, so chain focus keeps the full graph in view. The dim set is computed in the existing layout memo and applied as a view-only `DependencyLines` prop — geometry memoization, per-line memo and the pan render window are untouched.

## [0.143.1] - 2026-10-03

### Fixes

- Restore dependency link selection on the regular Gantt: pan pointer suppression engaged on every mousedown, so the browser retargeted mouseup away from the dependency SVG and the click never reached the link — no hover, no selection, no delete menu. Suppression now arms only after real movement (3px threshold): a plain click stays a click, while real panning still mutes the interactive layers.

## [0.143.0] - 2026-10-03

### Refactor

- Split activity link rendering between rows and a chart-wide overlay. The derived row sequence draws a clean seam for touching works and a gap-width link across a gap; the explicit activity graph renders in the overlay as orthogonal paths with arrows, lag labels and joints, and chain highlighting follows the shared dependency styling.
- Make activity links purely visual: no hit zones, button role, hover or click handling, even when clicking on ordinary dependencies is enabled.
- Compute lane packing, ports and link paths once for the whole activity graph and reuse them during horizontal, vertical and diagonal scrolling. Mount only visible edges, rebuild the graph on vertical scroll only, and scope arrow markers per chart.

### Documentation

- Document row activities and visual activity links in the API reference: task interface, props and dependencies sections.

## [0.142.2] - 2026-10-03

### Fixes

- Keep flow panning bounded to rendered rows and their dependency endpoints on the 5000-bar demo. Reuse activity geometry during hover and horizontal scrolling instead of rebuilding it for a fresh empty collapse set.

## [0.142.1] - 2026-10-03

### Fixes

- Unify demo activity sequences and explicit activity graphs under the shared dependency renderer. Show touching joints in both modes and use the flow-line demo's 6px inset ports for cross-lane arrows. Remove the duplicate row-local renderer.

## [0.142.0] - 2026-10-03

### Features

- Render a small circular joint instead of an arrow for explicit touching FS activity links without lag in the same lane. Preserve arrows for gaps, other link types and vertical links.

## [0.141.3] - 2026-10-03

### Fixes

- Attach vertical activity dependencies to the actual top and bottom bar edges in both directions. Preserve side-center ports for horizontal links within a floor.

## [0.141.2] - 2026-10-03

### Fixes

- Keep dependency arrowheads visible when multiple charts are mounted, including hidden views. Give every chart stable private SVG marker ids and preserve hover/selected arrows.

## [0.141.1] - 2026-10-02

### Fixes

- Preserve dependency-column edits before controlled scheduling when creating a link also snaps successor dates. Both predecessor and successor selection now retain the edge on the first attempt.

## [0.141.0] - 2026-10-01

### Features

- Add display-only `TaskDependency.hidden`: omit arrows, predecessor chips and print labels while preserving validation, constraints and cascades.

## [0.140.0] - 2026-10-01

### Features

- Add controlled `activityDependencyHighlight`: select host-scoped chain activities and choose internal links only, chain plus incoming, chain plus outgoing, or both boundary directions. Clearing selection restores the complete graph.

## [0.139.0] - 2026-10-01

### Features

- Add `activityDependencies` for explicit, host-scoped FS/SS/FF/SF links within and between activity rows. Supplying this graph replaces implicit consecutive-activity links.
- Activity arrows use the existing native `DependencyLines` renderer: directional top/bottom ports, Gantt corners, markers, hover, lag toggle and virtualized rows. No host SVG overlay or DOM measurement is required.

## [0.138.0] - 2026-09-30

### Features

- Row activities gain `progress` (0–100): the bar fills left-to-right and the tooltip leads with «Готовность» before the custom fields. The fill colour is tuned with a CSS variable and never covers the work name.
- Row and parent dates are now computed as min start / max end over the row's works during hierarchy normalization, so a moved parent no longer leaves child rows stretched beyond their works; dragging a work deliberately leaves the task dates to the normalizer.

### Fixes

- Dragging a parent bar now shifts the works of child rows by the same project delta in parallel (calendar or business days, preserving internal gaps) — child dates used to change while the activity bars stayed put.
- The duration label no longer sticks out to the left of regular bars: it renders inside the bar when it fits and in the right label group otherwise (duration, then progress and name); the «before the bar» spot remains only for composite accordion mini-bars. Dates and dependency ports keep the left side to themselves.

## [0.137.0] - 2026-09-30

### Features

- Add row activities (`task.activities`): a multi-bar lane mode where one row hosts several works packed into sub-lanes — sequential works share a lane, concurrent ones stack below, and the row grows to fit the busiest day. Activity bars are draggable and resizable with day snapping and a hover tooltip (name, dates, duration); the grid range extends to cover activity dates.
- Add the `activityChain` flag (ОН-conveyor): dragging a work pulls its row successors and the identical works of consecutive chained rows (floors), translating the whole downstream flow rigidly — the preview moves live during the drag and commits on drop.
- Top-align the task list label and row number in grown multi-activity rows so the label sits next to the first activity lane instead of floating mid-cell.
- Add the `'push'` conveyor mode for `activityChain` (выталкивание, ASAP): earlier moves fill downstream gaps at once, later moves push followers only after a collision, and `lag` on an activity pins a constant gap; dragged starts are clamped against incoming links. Gaps wider than zero render as horizontal arrows between consecutive works of a lane.
- Stop a pushed work at its blocking predecessor: in `'push'` mode the bar halts live at «predecessor end + lag» and no longer snaps back on drop. The reason is visible — the blocking work gets a red outline, the dragged bar shows a stop edge, and the tooltip gains a «Блок: … · зазор N д» line. A lag gap is labelled «+N» at the arrow head in the dependency-line colour, matching the dependency lag labels. A work's lag belongs to its own floor sequence: the vertical «same work on the floor above» link carries no lag. While a drag is in flight other rows' hover tooltips stay mute, and the dragged work's tooltip is dismissed on drop, so nothing hangs. The lane-gap connector is a hairline centred on the bar.

- Make the activity tooltip a narrow one-liner above the bar: the row (floor) name first, a middle dot, then the work name; the native `title` is gone and the stop reason is appended to the same line during a drag.
- Expose work settings as props and CSS variables: `activityClickToDrag` (arm a work with a click before dragging), `activityActivationMode` (`'none' | 'dim' | 'highlight'` — dim other work types or outline the chain of the same type), `showActivityLinks` and `showActivityLag`. Appearance is tuned with `--gantt-activity-dim-opacity`, `--gantt-activity-active-outline`, `--gantt-activity-chain-outline`, `--gantt-activity-tip-bg`, `--gantt-activity-tip-color`. The activity tooltip extends via `tooltipFields` rows (label–value, any React node) and the `activityTooltip(context)` render prop with `{ task, activity, startDate, endDate, durationDays }` — e.g. to show dates and duration.

### Performance

- Remove panning jank: scroll is recorded in state in buckets (the chart re-renders every N px instead of every frame), and grid lines, dependency lines and activity bars outside the visible band are not rendered (an overscanned horizontal window). On the 1000-bar stress demo this cuts the DOM roughly threefold.

## [0.136.1] - 2026-09-29

### Fixes

- Respect the configured `rowHeight` directly when `rowContentLines` is 0 outside plan-fact mode, so compact single-line rows (level-planning mini-Gantts) keep their height instead of inflating to 28px.

## [0.136.0] - 2026-09-29

### Added

- Add expandable composite Gantt bars with child interval previews and compact detail rows shared by the chart and task list.
- Tint composite detail rows and preview mini-bars with the parent task color; synchronize row hover between the table and chart.

### Fixes

- Keep composite disclosure separate from task-name selection, align duration labels and controls, and preserve dependency rendering for collapsed detail rows.
- Match Gantt row-hover blending to the task list so parent-color tints remain visible beneath the hover layer.

### Documentation

- Document the `composite` task field, expansion controls, color inheritance, and synchronized detail rows.

## [0.135.9] - 2026-09-28

### Fixes

- One-day tasks can be resized by their edges in the day view again: edge zones compress adaptively (12px edges plus a guaranteed 16px central move strip on a 40px bar), with grip hints shown on row hover.
- Dependency port dots sit 2px off the bar edges and the port zone no longer overlaps the bar; the dot responds with a soft halo instead of a filled zone.
- The dependency drag polyline ends exactly at the port dot: the preview anchor moved from the bar edge to the dot center, and fractional coordinates remove the one-pixel marker offset.

## [0.135.8] - 2026-09-28

### Performance

- Build task-list hierarchical numbers in one linear pass instead of the O(n²) recursive scan; the two number maps rebuilt for hundreds of milliseconds on every snapshot application at 4k+ tasks, freezing the chart after each drag drop.

## [0.135.7] - 2026-09-28

### Performance

- Build the dependency adjacency list in one pass instead of an O(n²) task-vs-task scan; the old graph build ran per rendered frame and froze vertical chart panning on 4k-task projects.
- Key the DependencyLines cycle-detection memo on the stable full task list instead of the per-frame virtualized row window, so scrolling no longer re-runs full-graph cycle detection.

## [0.135.6] - 2026-09-28

### Performance

- Normalize large task hierarchies in one bottom-up pass while preserving parent dates and duration-weighted progress.
- Build the chart's parent ID set from parent links instead of scanning every task for each row.

## [0.135.5] - 2026-09-28

### Performance

- Keep large-chart drag motion local to the selected row, avoiding chart-wide React updates on every pointer frame.

## [0.135.4] - 2026-09-28

### Performance

- Defer live dependency cascades and parent scaling while dragging charts with at least 1,000 tasks; apply the unchanged scheduling operation on drop.
- Draw drag guides across the visible viewport instead of the full task area.

## [0.135.3] - 2026-09-11

### Added

- Add `printDependencyLabels` to render task-list dependencies as compact predecessor-number/type/lag text for print and PDF layouts.

## [0.135.1] - 2026-09-10

### Fixes

- Preserve the calculated task-area height in print mode so exact-range PDF exports render their grid and task bars while still clipping bars to the selected period.

## [0.134.1] - 2026-09-09

### Fixes

- Cancel stale in-flight drag previews when a controlled schedule update replaces task dates, so task bars and dependency lines immediately redraw at the authoritative coordinates without requiring a reload.

## [0.135.0] - 2026-09-10

### Features

- Add an optional inclusive `dateRange` prop to render an exact Gantt grid without automatic trailing month padding.
- Clip task bars to an explicit visible date range.

## [0.134.0] - 2026-09-03

### Features

- Add `showTaskDateLabels` and `showTaskNames` props to independently control external date and task-name labels around Gantt bars.

## [0.133.1] - 2026-08-29

### Fixes

- Hide the mobile column-resize SVG handler on desktop screens so column boundaries remain clean in the desktop table.

## [0.133.0] - 2026-08-29

### Features

- Add touch-friendly task-list column resizing with Pointer Events, expanded 40px touch targets, and a mobile-only horizontal resize handler.

### Fixes

- Close the mobile column-resize mode when the user taps outside the table header.

## [0.132.4] - 2026-08-27

### Features

- Support stable per-row random start offsets for generation skeleton chart bars.

## [0.132.3] - 2026-08-27

### Features

- Add `skeletonStartOffsetDays` to position generation skeleton bars relative to today.

### Fixes

- Fill generation skeleton rows as preview tasks appear, while retaining one bottom row during streaming.

## [0.132.2] - 2026-08-27

### Fixes

- Keep generation skeleton shimmer highlights synchronized when rows appear or are filled.

## [0.132.1] - 2026-08-27

### Fixes

- Start streaming-generation skeleton bars at today's position on the timeline.

## [0.132.0] - 2026-08-27

### Features

- Add the `skeletonRowCount` API and display-only streaming-generation skeleton rows to the task list and Gantt timeline, with a website demo.

## Unreleased

### Fixes

- Preserve the explicit parent range during parent moves, including wrappers with gaps between children.
- Keep schedule-intent drag and resize dates user-authoritative so incoming dependency lag is recalculated by the host scheduler.
- Align `resizeTaskWithCascade` with the public schedule-intent contract: `anchor: 'start'` keeps the start and changes the end, while `anchor: 'end'` keeps the end and changes the start.

## [0.128.0] - 2026-08-23

### Features

- Add proportional subtree scaling: headless `scaleTaskSubtreeDuration` plus parent-bar resize handles that rescale the whole subtree to an exact target duration

## [0.127.1] - 2026-08-23

### Fixes

- Rework the dependency line menu: the × button now only closes the menu, deleting a link is done via an explicit trash button

## [0.127.0] - 2026-08-22

### Features

- Add a core boundary-progress batch update: setting a parent task to 0% or 100% applies the same progress to every descendant, while fractional progress remains local to the edited task

## [0.126.0] - 2026-08-20

### Features

- Make FS dependency placement successor-type-aware for milestones: a milestone successor with `FS lag: 0` is scheduled on the predecessor's finish date (same day), while a regular successor starts on the following day
- Two linked milestones with FS lag 0 can now share the same date; regular work after a milestone starts on the next day

### Demo

- Add a "critical path without links" demo to the website

## [0.125.0] - 2026-08-18

### Features

- Rework critical-path visuals: solid red critical bars (including parent brackets), yellow row highlighting in highlight mode, hatching removed
- Construction demo auto-disables expired highlighting when critical path is enabled

### Fixes

- Critical-path "hide" mode no longer renders dependency arrows pointing to hidden tasks (no dangling arrows)
- Critical row highlighting is no longer dropped when no text filter is active

## [0.124.2] - 2026-08-18

### Fixes

- Critical-path "hide" filter now also filters the task list (TaskList), keeping its height and the add-task button in sync

## [0.124.1] - 2026-08-17

### Features

- Lock mode now disables dependency creation and hides task-bar connection ports in the construction demo

## [0.124.0] - 2026-08-17

### Features

- Add critical-path highlighting for FS, SS, FF, and SF dependencies
- Recalculate critical-path highlighting from the actual scheduled project finish
- Update critical-path highlighting in real time while dragging tasks

### Fixes

- Include valid standalone tasks that determine the project finish in the critical path
- Expand group dependencies through leaf tasks for critical-path calculation

## [0.123.0] - 2026-08-16

### Features

- Add configurable add-task button label via the `addTaskLabel` prop

### Fixes

- Fix positioning of the dependency-list editing control in the popover

## [0.122.0] - 2026-08-14

### Features

- Add graphical dependency creation through task-bar connection ports
- Add dependency-line selection, deletion menu, and lag editing button
- Add Russian dependency type labels: ОН, НН, ОО, НО

### Fixes

- Improve dependency-line hover behavior and connection-port positioning
- Preserve dependency selection while moving or panning the chart canvas

## [0.121.0] - 2026-06-04

### Features

- Virtualize table-matrix rows for improved performance with large datasets

## [0.120.1] - 2026-06-02

### Features

- Enhance dependency line rendering with virtual task positions for scrolled-out tasks

## [0.120.0] - 2026-06-01

### Features

- Add `synced` flag to Task interface with dashed border visual indicator for unsynced tasks

## [0.119.0] - 2026-05-24

### Refactor

- Update task terminology from "задача" to "работа" across components and tests

## [0.118.2] - 2026-05-24

### Features

- Add today line rendering in PlanFactMatrix

## [0.118.1] - 2026-05-20

### Fixes

- Implement before-first drop zone in TaskList and enhance task reordering logic

## [0.118.0] - 2026-05-17

### Features

- Enhance GanttChart and TaskList with new props for customizable row icons and selective parent row filling

## [0.117.2] - 2026-05-17

### Refactor

- Update flattenHierarchy and normalizeHierarchyTasks to use HierarchyTask type

## [0.117.1] - 2026-05-17

### Features

- Add sibling ordering by sortOrder in flattenHierarchy

## [0.117.0] - 2026-05-17

### Features

- Enhance ResourceTimelineChart with customizable tooltips

### Fixes

- Adjust tooltip positioning and enhance TaskList styling

## [0.116.0] - 2026-05-16

### Features

- Enhance plan-fact mode with parent row filling option

## [0.115.2] - 2026-05-16

### Features

- Implement getTodayLocalUtcDate utility for consistent local date handling

## [0.115.1] - 2026-05-15

### Styling

- Update parent row background color in PlanFactMatrix and TaskList

## [0.115.0] - 2026-05-15

### Features

- Enhance plan-fact mode rendering and styling
- Improve past fact cell rendering in plan-fact mode

## [0.114.0] - 2026-05-15

### Features

- Add custom weekend support in plan-fact mode
- Enhance GanttChart export functionality for virtualized tasks

## [0.113.1] - 2026-05-15

### Fixes

- Update PlanFactMatrix parent cell behavior and related tests

## [0.113.0] - 2026-05-15

### Features

- Improve GanttChart scrolling behavior and task visibility
- Add plan-fact indicators and month separators to GanttChart and PlanFactMatrix
- Improve GanttChart scrolling and plan-fact date window management
- Implement planned index range logic in PlanFactMatrix
- Enhance cell rendering and interaction in PlanFactMatrix
- Add visibleRowIndices prop to PlanFactMatrix for virtualized rendering
- Enhance GanttChart and PlanFactMatrix scrolling and rendering performance

### Fixes

- Adjust GanttChart and PlanFactMatrix for improved functionality and styling

### Refactoring

- Streamline GanttChart and PlanFactMatrix components for improved clarity

### Styling

- Update PlanFactMatrix CSS for visual consistency

## [0.112.0] - 2026-05-15

### Features

- Add Plan-Fact mode to Gantt chart for tracking planned and actual quantities per task
- Add PlanFactMatrix component with cell selection, range commit, and fill handle support
- Enhance keyboard navigation, selection visuals, and cell fill functionality in PlanFactMatrix
- Add overflow tooltip and value formatting support in PlanFactMatrix

### Fixes

- Refine hover effects and selection styles in PlanFactMatrix
- Remove bottom border from plan cells in PlanFactMatrix

### Refactoring

- Simplify selection styles and enhance PlanFactMatrix logic
- Remove PlanFactSummaryCell in favor of direct value rendering in PlanFactDemo

### Styling

- Update PlanFactMatrix CSS for improved visual consistency

## [0.111.0] - 2026-05-13

### Features

- Add viewport synchronization between Gantt chart and task list horizontal scrolling
- Improve Gantt chart auto-scrolling behavior and enhance demo styles
- Enhance scheduling logic with task context management
- Improve task drag handling and position management
- Refactor dependency line rendering and integrate task preview store

## [0.110.0] - 2026-05-08

### Features

- Add visual divider support to TaskList menu commands with top/bottom separator styling

## [0.109.0] - 2026-05-08

### Features

- Add resource type dropdown icon and collapsible resource groups in ResourceTimelineChart

### Fixes

- Update z-index values for resource timeline components

## [0.108.0] - 2026-05-08

### Features

- Add customizable resource table column widths in ResourceTimelineChart with resize handling

### Style

- Improve scroll container behavior and column width in ResourceTimelineChart, adjust example height

## [0.107.0] - 2026-05-07

### Features

- Add support for custom row class names in TaskList and GanttChart

## [0.106.0] - 2026-05-06

### Features

- Add vertical `timelineMarkers` prop to GanttChart for deadlines, checkpoints, and release dates
- Render flag markers with custom colors and native tooltips on the calendar grid
- Highlight matching day cell in header for timeline markers in day view mode
- Add hover tooltip support to TodayIndicator with consistent library tooltip style

### Refactor

- Restructure timeline marker and today indicator CSS for better layering

### Style

- Refine dimensions and z-index for timeline markers and today indicator
- Update tooltip formatting and clip-path for marker backgrounds

## [0.105.1] - 2026-05-06

### Features

- Add promote task functionality in GanttChart with `onPromoteTask` callback prop

## [0.105.0] - 2026-05-06

### Features

- Add task reordering with visual drag-and-drop feedback in TaskList — drop indicators for siblings and nested children
- Add `disableTaskListReorder` prop to TaskList and GanttChart components
- Add nested drop indicators with direct child drop targeting
- Implement parent row protection — prevent dropping tasks into their own descendants

### Fixes

- Prevent invalid parent drops in task reordering
- Refine task reordering logic for collapsed groups and nested hierarchies

### Style

- Refine drag-over indicator positioning and visuals in TaskList
- Adjust nested drop indicator width and height for better clarity
- Hide drag-over indicator for task list rows when not applicable

## [0.104.2] - 2026-05-05

### Style

- Refine media query in TaskList CSS for better responsiveness

## [0.104.1] - 2026-05-05

### Fixes

- Enhance FinancePlanMatrixDemo and TableMatrix styles for improved layout and functionality

## [0.104.0] - 2026-05-05

### Features

- Add `taskListColumnWidths` prop and column resizing to TaskList component
- Update README and package description for gantt-lib

## [0.103.0] - 2026-05-04

### Features

- Add optional date overlay for table-matrix columns
- Enhance table-matrix date overlay functionality and edge rendering
- Enhance table-matrix mode with explicit group widths
- Enhance FinancePlanMatrixDemo with new display options
- Add z-index style to gantt-mx-body for improved layering

### Fixes

- Update styles for table-matrix and global CSS

## [0.102.0] - 2026-05-04

### Features

- Enhance table-matrix with auto-sizing columns and improved layout
- Update table-matrix column properties for improved flexibility
- Improve table-matrix mode layout and styling

## [0.101.0] - 2026-05-04

### Features

- Implement dynamic body height adjustment for table-matrix mode

## [0.100.0] - 2026-05-04

### Features

- Add TableMatrix component for spreadsheet-like financial planning
- Implement auto row height synchronization in Gantt chart
- Add `rowContentLines` prop for consistent row height control
- Enhance custom column editing in TaskListRow
- Add active custom cell management to TaskList components
- Refactor FinancePlanMatrixDemo for improved column width management
- Enhance Gantt and TableMatrix components with parent row styling and hover effects
- Add nesting depth support for task hierarchy in TableMatrix
- Implement task drag disable functionality
- Add matrix cell click functionality to GanttChart and TableMatrix
- Add dynamic column width calculation and month group generation in TableMatrix
- Add column group styling and dynamic week period generation

### Fixes

- Adjust row height calculations in TableMatrix for improved layout consistency

### Refactor

- Streamline TableMatrix rendering and enhance week period generation

### Style

- Update TableMatrix CSS for improved group cell styling
- Enhance GanttChart and TaskList components for table matrix mode
- Improve parent row styling across TableMatrix and TaskList
- Add MoneyValue component for finance-related rendering
- Update visual feedback and layout consistency
- Refine box-sizing and background color adjustments
- Update color palette for improved visual consistency

## [0.91.0] - 2026-05-01

### Features

- Introduce TaskDateChangeMode for task date pickers

## [0.90.0] - 2026-05-01

### Features

- Expand Gantt chart range to include baseline dates

### Fixes

- Update ungroup task behavior in Gantt chart

### Refactor

- Replace getChildren with getAllDescendants in TaskListRow

## [0.89.0] - 2026-05-01

### Features

- Enhance scrollToRow functionality in GanttChart

## [0.88.2] - 2026-05-01

### Refactor

- Update FS lag handling in dependency calculations

## [0.88.1] - 2026-04-30

### Features

- Improve resource item drag interactions in Gantt chart

## [0.88.0] - 2026-04-30

### Features

- Enhance task drag functionality in Gantt chart
- Implement global cursor locking during task resizing

## [0.87.0] - 2026-04-30

### Features

- Add task multi-select support with `enableTaskMultiSelect`, `selectedTaskIds`, and `onSelectedTaskIdsChange`

## [0.86.1] - 2026-04-30

### Features

- Enhanced row hover functionality in Gantt chart and task list

## [0.86.0] - 2026-04-30

### Features

- Allow task list columns to shrink below minimum width

## [0.85.1] - 2026-04-30

### Fixes

- Normalize FS lag behavior to prevent negative values and ensure proper task dependency handling

## [0.80.1] - 2026-04-27

### Style

- Improve mobile usability with tap highlight color and focus visibility for action buttons in TaskList
- Enhance hover and focus interactions for action buttons in TaskList
- Add responsive design adjustments for mobile devices (button sizing, padding)
- Add background color variables for action buttons with improved hover effects
- Update dependency chip colors for better visual distinction
- Refine hover interactions for drag handle and action buttons

## [0.80.0] - 2026-04-27

### Features

- Add resource row action commands with `resourceMenuCommands` prop — customizable three-dots menu per resource row with icon, visibility, disabled state, and danger styling
- Add resource addition functionality with `onAddResource` and `enableAddResource` props — inline "+ Добавить ресурс" row in resource planner mode
- Enhance `withoutDeps` filter to support `onlyLeafTasks` option for filtering child leaf tasks without dependencies

## [0.79.0] - 2026-04-26

### Features

- Add tooltip support for resource item bars via `data-resource-item-tooltip` attribute
- Add interactive hover effects and improved hit area to dependency lines
- Add child task filtering support in `withoutDeps` function

### Style

- Enhance dependency chip design and hover effects in TaskList component

## [0.78.0] - 2026-04-25

### Features

- Add `containerHeight` prop to ResourceTimelineChart for customizable scroll container height
- Add `viewMode` prop to ResourcePlannerChart with day, week, and month time-scale views

## [0.77.0] - 2026-04-25

### Features

- Add vertical panning support for ResourceTimelineChart
- Add `onResourceItemClick` callback for resource item click handling

## [0.76.0] - 2026-04-25

### Features

- Add business days support with `customDays`, `isWeekend`, and `businessDays` props for resource planner
- Add weekend overlay rendering in resource timeline
- Enhance resource item drag with `startDate`, `endDate`, `taskId`, and `changeType` in move events
- Add resize handles for resource items with `resize-start` and `resize-end` change types
- Add duration label and duration context for custom resource item rendering
- Add resource row gap with improved height calculations and z-index management

## [0.75.1] - 2026-04-25

### Features

- Add `defaultTaskDurationDays` prop to GanttChart and TaskList for improved task duration handling

## [0.75.0] - 2026-04-25

### Features

- Add Resource Planner mode with timeline-based resource visualization (rows = resources, bars = assignments)
- Add resource item drag interactions — reassign tasks between resources via drag-and-drop
- Add `disableResourceReassignment` prop to prevent resource reassignment during drag
- Add visual spacing for resource item bars with improved date handling and panning
- Add demo resource item styles and ResourcePlannerExample component

### Fixes

- Account for grid offset in resource drop positioning

## [0.74.0] - 2026-04-22

### Features

- Add baseline visualization for tasks with `baselineStartDate` and `baselineEndDate` when `showBaseline={true}` on `GanttChart`
- Support baseline rendering for parent tasks and milestones with refined positioning and styling
- Add baseline test coverage and demo sample data updates for planned schedule visualization

## [0.73.1] - 2026-04-19

### Refactor

- Extract `reflowTasksOnModeSwitch` from `cascade.ts` into dedicated `modeSwitch.ts` module; update imports and tests

## [0.73.0] - 2026-04-17

### Features

- Add `onUngroupTask` callback for handling task ungrouping with UI interactions
- Introduce `taskListMenuCommands` prop for custom actions in TaskList row menu (`...` button) with scope filtering by task type

### Refactor

- Update SVG paths for UngroupIcon to improve visual representation

## [0.72.2] - 2026-04-17

### Features

- Add `documentTitle` option to `ExportToPdfOptions` for explicit print document title control; enhance print functionality

## [0.72.1] - 2026-04-15

### Fixes

- Make `orientation` in `ExportToPdfOptions` truly optional — omitting it now leaves page orientation under user control in the browser print dialog

## [0.72.0] - 2026-04-15

### Features

- Add `exportToPdf` method to `GanttChartHandle` ref API for exporting the chart to PDF via the browser print dialog
- Introduce `ExportToPdfOptions` and `ExportToPdfHeaderOptions` types for customizing PDF export (title, orientation, logo, project name, export date)

## [0.71.2] - 2026-04-14

### Fixes

- Update milestone connection logic in DependencyLines to use centerX for accurate positioning

## [0.71.1] - 2026-04-14

### Fixes

- Correct hierarchy line color assignment for improved visual consistency

## [0.71.0] - 2026-04-13

### Features

- Dynamic hierarchy line colors based on column depth for improved visual distinction
- Connector caps for half-height ancestor lines
- Full and half-height connectors for task hierarchy rendering

### Fixes

- Update milestone duration display from '0' to '◆' for better visual representation

### Documentation

- Update milestone section to clarify behavior, interactions, and dependency handling

## [0.70.0] - 2026-04-12

### Features

- Add milestone task type (`type: 'milestone'`) — renders as diamond on chart with zero duration
- Milestone-aware drag and dependency alignment — milestones maintain zero duration during interaction
- Milestone cascade behavior — successors maintain the same day when predecessor has zero lag
- Geometry-aware dependency lines for milestones — correct rendering for stacked milestones
- Task list milestone handling — shows zero duration with proper editing behavior

### Fixes

- Prevent unnecessary position reset when drag dates remain unchanged

## [0.64.1] - 2026-04-10

### Fixes

- Correct task source handling in cascading logic — updated task is now properly integrated into source tasks during dependency cascade

## [0.64.0] - 2026-04-08

### Features

- Keep task navigation by name click when name editing is disabled — clicking a task name still scrolls to the task and highlights its row

### Refactor

- Position "Today" line at ~30% of visible chart area (closer to task list) instead of center
- Remove cursor override on locked task names — pointer cursor always shown

## [0.63.0] - 2026-04-01

### Features

- Enhance task insertion handling and UI adjustments in TaskList

### Refactor

- Optimize input styling for nested tasks in NewTaskRow

## [0.61.0] - 2026-03-31

### Features

- Add command-level scheduling API with ScheduleTask, ScheduleCommandResult, ScheduleCommandOptions domain types
- Implement scheduling execution engine with task resizing and project recalculation logic
- Extract UI adapter functions for drag scheduling to adapters/scheduling/drag.ts

### Refactor

- Rewire useTaskDrag hook to import UI functions from adapters/scheduling

### Documentation

- Rewrite headless scheduling API reference (14-headless-scheduling.md)

## [0.60.2] - 2026-03-30

### Fixes

- Commit date picker changes on confirm instead of on every value change

## [0.60.1] - 2026-03-30

### Refactor

- Add `./core/scheduling` subpath export to package.json for tree-shakeable scheduling core imports

## [0.60.0] - 2026-03-30

### Features

- Extract headless scheduling core module (`core/scheduling`) — standalone runtime-agnostic scheduling engine with backward-compat barrel exports
- Rewire all UI consumers to import scheduling functions from `core/scheduling` instead of `dependencyUtils`

### Documentation

- Add Architecture section to INDEX.md with Headless Scheduling Core reference
- Add 14-headless-scheduling.md API reference

## [0.53.1] - 2026-03-30

### Fixes

- Cascade parent date changes when editing dates via date picker

## [0.53.0] - 2026-03-30

### Features

- Add hierarchical dependency validation — prevent dependency links between parent and child tasks

### Fixes

- Improve task color representation and alignment in TaskList

## [0.52.0] - 2026-03-30

### Features

- Add reflowTasksOnModeSwitch utility for recalculating task dates when toggling between business and calendar days

### Documentation

- Add documentation for reflowTasksOnModeSwitch in business days guide

## [0.51.1] - 2026-03-30

### Features

- Add color stripe for custom task colors and fix parent-child dependency bug

### Fixes

- Update external task name color based on expiration status
- Address parent-child dependency bug and update color palette
- Rename color dot to color stripe and update styles
- Update task color selection to reflect new color value

## [0.51.0] - 2026-03-30

### Features

- Add context menu for task actions
- Enhance task demotion logic and UI integration
- Implement task duplication functionality
- Add color selection for tasks and descendants
- Update color palette with localized labels

### Refactoring

- Update external task name and progress styles to inherit color

## [0.50.0] - 2026-03-30

### Breaking Changes

- **`editor` property removed** — Custom columns must use `renderEditor` instead of `editor`. Simply rename the property:
  ```diff
  - editor: ({ task, updateTask, closeEditor }) => ...
  + renderEditor: ({ task, updateTask, closeEditor }) => ...
  ```
- **Import path changed** — `TaskListColumn` type must be imported from the package root (`gantt-lib`), not from internal `taskListColumns` path
- **Numeric `width` only** — Column `width` accepts only `number` (pixels), string values are not supported
- **`before` / `after` placement** — The only supported way to position custom columns

### Features

- Add `additionalColumns` prop to GanttChart for custom TaskList columns
- Add `TaskListColumn<TTask>` generic type with anchor-based placement (`before`/`after`)
- Add `resolveTaskListColumns` pipeline for unified column resolution
- Add built-in column factory for default TaskList columns
- Add `onInsertAfter` callback for inserting tasks between rows
- Add demo components: AdditionalColumnsChart, ConstructionChart

### Refactoring

- Unify header and row rendering via resolvedColumns pipeline
- Unify editor state into single `editingColumnId`
- Remove `as` Task casts from additionalColumns prop chain
- Extract sample tasks data into separate module
- Remove legacy editor fallback and bridge re-export

### Fixes

- Improve type safety for `onTasksChange` callbacks
- Fix custom column editor state unification with `editingColumnId`
- Widen `additionalColumns` prop type to `TaskListColumn<any>[]`

## [0.28.1] - 2026-03-25

### Fixes
- Update task list width handling and default values for better responsiveness
- Change minimum task list width from 640px to 530px
- Use CSS variables for task list width instead of fixed values

## [0.28.0] - 2026-03-23

### Features
- Add filter mode functionality with `filterMode` prop (`highlight` or `hide`)
- Add `filteredTaskIds` and `isFilterActive` props to GanttChart for task filtering
- Add filter display modes to TaskList and TaskListRow components
- Enhance demo page with filter mode examples and controls

### Documentation
- Split REFERENCE.md into modular chapter structure (12 chapters + INDEX.md)
- Add docs/reference/ folder with separate files for each API section
- Update REFERENCE.md with filter display modes documentation

## [0.27.0] - 2026-03-22

### Features
- Add `showChart` prop for controlling calendar chart visibility independently from task list
- Update chart visibility handling with proper CSS (`display: none` for complete layout exclusion)
- Add demo page buttons for view modes: "Оба", "Только список", "Только календарь"

### Documentation
- Add `showChart` prop to API reference

## [0.26.0] - 2026-03-22

### Features
- Add disableTaskDrag prop to prevent accidental task movement during panning

### Fixes
- Use grab cursor instead of not-allowed when disableTaskDrag is enabled

## [0.25.1] - 2026-03-22

### Style
- Update hierarchy line color to a more neutral shade
- Use CSS variable for hierarchy line color
- Move parent chevron and title left, start hierarchy line lower

### Fixes
- Hide hierarchy line when parent is collapsed
- Align parent hierarchy line with children, remove horizontal segment
- Start hierarchy line from parent chevron instead of first child

## [0.25.0] - 2026-03-21

### Features
- Add keyboard navigation for task list search results (ArrowUp/ArrowDown, Enter to select)
- Add automatic scrolling to highlighted task rows when navigating search results
- Improve task list row search with smooth scroll behavior

## [0.24.1] - 2026-03-21

### Fixes
- Fix hydration error: remove nested button in dependency source options
- Replace inner `<button>` with `<span>` to resolve HTML constraint violation
- Add keyboard support (Delete/Backspace) for removing linked items

## [0.24.0] - 2026-03-21

### Features
- Add business days mode — count duration in workdays, excluding weekends
- Add `businessDays` prop to GanttChart for controlling workday calculation
- Add `getBusinessDaysCount` and `addBusinessDays` utilities for date calculations
- Implement weekend snapping in DatePicker for business days
- Add dependency search functionality in TaskListRow with row highlight and scroll
- Add active link type selection (FS/SS/FF/SF) with visual feedback
- Add Russian labels for dependency link types
- Enhance task dependency lag calculations with business days support
- Implement clamping for FS lag in task dependencies

### Fixes
- Correct task ID reference in DepChip component
- Refine dependency lag display in TaskListRow
- Ensure task duration integrity during business days adjustments
- Enforce workday resize invariants
- Snap workday drag preview to weekdays

### Tests
- Add tests for business days utilities (getBusinessDaysCount, addBusinessDays)
- Add tests for incoming lag recalculation on start date change
- Add tests for dependency handling with business days

### Documentation
- Update REFERENCE.md with businessDays API documentation and usage examples

## [0.23.1] - 2026-03-19

### Refactor
- Improve parent task ID retrieval logic in GanttChart component

## [0.23.0] - 2026-03-19

### Features
- Add controlled collapse mode with `collapsedParentIds` and `onToggleCollapse` props
- Add hierarchical task insertion with descendants when inserting after parent tasks
- Add `getAllDescendants` utility for retrieving all descendant tasks

### Fixes
- Update import path for `getAllDescendants` utility in page component

### Documentation
- Update REFERENCE.md with controlled collapse mode examples and API reference

## [0.22.2] - 2026-03-19

### Fixes
- Fixed delete dependency button functionality issues
- Moved add connection button to appear after dependency chips for better alignment
- Improved chip minimum width and container gap for more consistent appearance

## [0.22.1] - 2026-03-19

### Enhancements
- Enhanced TaskList overlay animations with smooth slide and width transitions
- TaskList now smoothly animates in/out without layout shifts

### Documentation
- Updated project documentation for v0.50.0 progress

## [0.22.0] - 2026-03-19

### Features
- Add task filtering API with predicate-based filters
- Add ready-made filters: `withoutDeps`, `expired`, `inDateRange`, `progressInRange`, `nameContains`
- Add boolean composites: `and`, `or`, `not` for combining filters
- Add `taskFilter` prop to `GanttChart` component
- Add public export from `gantt-lib/filters` module
- Add demo page with interactive filter examples

### Fixes
- Enhance demo filters with highlight behavior (filtered tasks are highlighted instead of hidden)
- Refine expired task logic in filters
- Fix hierarchy: prevent child tasks from moving when parent dates are edited via task list

### Documentation
- Add Section 7.3 "Task Filtering API" to REFERENCE.md with comprehensive examples
- Update ROADMAP.md, MILESTONES.md, PROJECT.md after Phase 22 completion

## [0.21.0] - 2026-03-18

### Features
- Add external duration labels for tasks - displays outside the task bar when duration text doesn't fit inside
- Improve TaskList UI: display "-" for empty progress, add "д" suffix for duration, bold dates for parent tasks
- Add custom weekend calendar examples to demo page

### Fixes
- Fix external label positioning and overflow handling
- Fix parent bar text overflow
- Adjust external labels alignment with task bar edge
- Position external labels relative to visual bar edge accounting for border-radius
- Clean up redundant margins on rightLabels flex children

## [0.20.0] - 2026-03-18

### Breaking Changes
- **Removed:** `weekends` and `workdays` props - replaced with unified `customDays` array
- **New:** `customDays?: CustomDayConfig[]` prop where `CustomDayConfig = { date: Date; type: 'weekend' | 'workday' }`
- Migration: replace `weekends={[date1, date2]}` with `customDays={[{ date: date1, type: 'weekend' }, { date: date2, type: 'weekend' }]}`

### Refactor
- Unify custom weekend/workday API into single `customDays` array with explicit type annotations
- Add `CustomDayConfig` interface and `createCustomDayPredicate` utility with O(1) Set-based lookup
- Update all components (GanttChart, TaskList, TaskListRow, Calendar, DatePicker) to use new API
- Preserve `isWeekend?: (date: Date) => boolean` prop for custom predicate logic

### Features
- Add priority order for custom days: workday > weekend > base predicate > default

### Fixes
- Update demo page to use new `customDays` API

### Tests
- Add 8 new unit tests for `createCustomDayPredicate` covering all scenarios

## [0.19.0] - 2026-03-18

### Features
- Add custom weekend calendar support with isCustomWeekend predicate
- Add createIsWeekendPredicate utility for flexible weekend patterns
- Add createDateKey utility for date-based lookups
- Add isWeekend prop to Calendar component
- Pass custom weekends to DatePicker in TaskList
- Add weekday headers (Mon-Sun) to Calendar component

### Fixes
- Use UTC dates for consistent weekend detection across timezones
- Remove unused custom weekends task lists and update GanttChart weekends

### Refactor
- Improve date utilities for custom weekend support

## [0.18.0] - 2026-03-17

### Features
- Remove nesting depth restrictions - tasks can now be nested at unlimited levels
- Add depth-based visual indentation for better hierarchy visualization

### Fixes
- Fix hierarchy vertical lines rendering at all nesting levels
- Fix demote logic to find previous task at same level
- Fix ancestorContinuesMap to check current.id instead of current.parentId
- Add explicit type annotations for TypeScript strict null checks

### Refactor
- Improve TaskListRow code structure and formatting

### Style
- Refine task progress display with conditional styling
- Comment out background color for parent rows

## [0.17.2] - 2026-03-17

### Style
- Adjust TaskList padding for improved layout

## [0.17.1] - 2026-03-17

### Features
- Add hierarchical task numbering in TaskList (1, 1.1, 1.2, etc.) with getTaskNumber function
- Task numbers now reflect parent-child relationships with proper indentation

### Fixes
- Revert ID column width to 32px and left-align drag handle for consistency

### Style
- Add left padding to task numbers and drag handle for better visual spacing

## [0.17.0] - 2026-03-17

### Features
- Interactive dependency edit popover with keyboard lag input and ± buttons
- Month view mode with "По месяцам" button on timeline
- Cascading parent position updates during task drag operations
- Cascade 100% progress to children when parent marked complete
- Native tooltip on dependency chips showing dependency details
- Task numbering by hierarchy level in task list
- Close button in dependency edit popover
- Fixed min-width for dependency chips to prevent layout shift

### Fixes
- Fix popover 3-line layout: task name / lag input / predecessor name
- Fix lag calculation display for SS/SF link types at zero lag
- Fix popover styling: unified font-size, color inheritance, proper spacing
- Fix cascade parent sync during child drag operations
- Fix month view styling: day width, year boundary lines, Russian month names
- Fix header separator lines: thin in row 2 only, thick separators full-height
- Fix dependency chip hover state and delete button positioning
- Fix predecessor-side delete button label ("× удалить")

### Style
- Update popover colors and font weights for better visual hierarchy
- Adjust chip min-width and center alignment
- Improve grid border colors and separator visibility
- Enhance task row hover state consistency

## [0.16.0] - 2026-03-16

### Features
- Add keyboard date input to DatePicker popup with segment navigation (dd.MM.yy)
- Auto-focus date input field when calendar popup opens
- Add day-shift buttons (-7, -1, +1, +7) flanking the date input field

### Fixes
- Fix fast-typing digit jump to year segment — segment position now tracked in refs, independent of DOM/rAF timing
- Remove printable key capture from TaskListRow — task name edit now only on F2 or double-click on name cell

### Style
- Reduce calendar max-height from 400px to 280px
- Stretch shift buttons to full calendar width with equal flex sizing
- Show date input border always; blue focus ring when active

## [0.13.0] - 2026-03-15

### Features
- Color parent task name label to match the bar color
- Enhance parent task bar styling with dynamic background color
- Add border radius to parent task progress bars
- Improve progress bar styling clarity in TaskRow

### Refactor
- Remove debug console.log statements from GanttChart and TaskList

### Style
- Update parent task row background color for visual consistency

## [0.11.1] - 2026-03-15

### Fixes
- Fix drag & drop hierarchy: dropping a task below a collapsed group no longer incorrectly nests it inside the group; tasks now join a group only when dropped between a parent and its first child or between two siblings

### Style
- Adjust opacity of task number labels for improved readability

## [0.11.0] - 2026-03-15

### Features
- Add L-shaped hierarchy connector icon (├/└) for child task rows with continuous vertical tree lines
- Enforce single-level nesting rules for parent task drag-and-drop

### Fixes
- Cascade delete children when parent task is deleted
- Fix multi-level collapse visibility for nested tasks
- Resolve parent drop order bug with improved logic
- Prevent parent task from joining its own group (cycle prevention)
- Fix parent task drag restrictions to prevent invalid hierarchy states

## [0.9.0] - 2026-03-14

### Features
- Add `onPromoteTask` callback prop to GanttChart for custom promote behavior
- Add `onDemoteTask` callback prop to GanttChart for custom demote behavior
- Both callbacks are optional - internal default logic is used when not provided

### Documentation
- Updated REFERENCE.md with onPromoteTask/onDemoteTask optional prop documentation

## [0.8.0] - 2026-03-14

### Breaking Changes
- **Removed:** `onChange` prop - replaced with `onTasksChange`
- **Removed:** `onTaskChange` prop - merged into `onTasksChange`
- `onTasksChange` now receives only the changed tasks (never the full array)
- Single task changes are delivered as a single-element array
- Consumer must merge changed tasks into state using the pattern documented in REFERENCE.md

### Features
- `onTasksChange` API enables efficient REST API integration
  - Individual updates: `PATCH /api/tasks/:id`
  - Batch updates: `PATCH /api/tasks` with array
- All Task objects in callbacks include full properties (nested structures, dependencies, etc.)

### Documentation
- Updated REFERENCE.md to v0.8.0 with onTasksChange pattern examples

## [0.7.1] - 2026-03-13

### Fixes
- Automatically swap task dates when endDate < startDate (normalizeTaskDates)
- Dates are validated on initial data load and during editing

## [0.7.0] - 2026-03-11

### Features
- Add an inline `Дн.` duration column to the task list so end dates can be adjusted from a compact numeric editor

### Fixes
- Preview the recalculated end date immediately while editing duration and save the final value on confirm
- Keep duration display accurate during inline editing
- Keep task reordering stable when parent groups are collapsed

### Styling
- Compact the progress editor and enlarge its controls for easier interaction
- Refine task list cell sizing, child padding, and task name tooltip behavior
- Add a right-side shadow to the task list when the date grid is horizontally scrolled
- Rebalance task list minimum widths so name and dependency columns stay usable together

## [0.6.2] - 2026-03-11

### Fixes
- Derive parent task dates from children (auto-stretch parent to encompass all children)

## [0.6.1] - 2026-03-11

### Fixes
- Keep children next to parent when dragging tasks

### Documentation
- Update API reference with hierarchy features and new CSS variables

## [0.6.0] - 2026-03-11

### Features

#### Hierarchy System (Phase 19)
- Add parent-child task hierarchy support with `parentId` field
- Implement hierarchy utilities (getChildren, isParent, isDescendant, getAncestors)
- Add hierarchy UI with indentation, collapse buttons, and parent row styling
- Parent task bar with MS Project bracket styling (trapezoid ears)
- Promote/demote functionality with single directional button
- Smart parentId inference in drag-drop reordering
- Virtual dependency links for collapsed parent tasks
- Parent tasks automatically stretch when children are dragged
- Cascade delete for parent removal
- Parent progress auto-updates based on children progress

#### Task List Improvements
- Add clickable progress column in task list
- Add show/hide task list toggle buttons
- Add `enableAddTask` prop for task creation control

#### Styling
- Add CSS variables for optional vertical separators between columns

### Fixes
- Children follow parent when moved by dependency link
- Child tasks can exit group when moved above parent
- Cascade successors when moving collapsed parents
- Fix parent task resize boundaries
- Enable progress bar for parent tasks
- Fix parent bar centering and positioning
- Prevent row keydown from interfering with progress input
- Remove vertical separator lines between task list columns

### Documentation
- Add REFERENCE.md with hierarchy examples and full API reference

## [0.5.1] - 2026-03-09

### Fixes
- Fix drag-and-drop to allow moving tasks to the very end of the list
- The "+ Добавить задачу" button now serves as a drop target for placing tasks at the end

## [0.5.0] - 2026-03-09

### Features

#### Task Drag-to-Reorder (Phase 18)
- Add drag handle overlay on task number cell hover
- Implement drag-and-drop task reordering with visual feedback
- Add `onReorder` callback to GanttChart for external state sync
- Add blue text highlighting for dragging row visibility
- Use transparent background for dragging row to maintain readability
- Implement proper drop index calculation for drag-down scenarios
- Add no-op checks for adjacent position drags

#### Delete Confirmation
- Add two-click delete confirmation to prevent accidental deletions
- Delete button shows "Удалить?" on first click, deletes on second
- Reset confirmation state when clicking outside button or hovering to different row

### Fixes
- Fix drop index calculation when dragging down (subtract 1 from dropIndex)
- Add no-op checks for adjacent position drags
- Simplify drop logic to only no-op for same position
- Use ::before for drag indicator to prevent layout shift

### Style
- Remove transition on drag handle for instant feedback
- Keep drag handle visible during dragging
- Use visibility instead of pointer-events for drag handle

## [0.4.1] - 2026-03-09

### Fixes
- Remove first month separator line at the left edge of calendar grid

### Refactor
- Move `editingTaskId` from prop to internal state for better encapsulation

### Documentation
- Add detailed installation guide emphasizing CSS import requirement
- Fix `onAdd` and `onInsertAfter` callback signatures in API reference
- Add troubleshooting note for missing hover buttons (CSS import issue)

## [0.4.0] - 2026-03-09

### Features

#### Task Add/Delete (Phase 16-17)
- Add `onAdd` and `onDelete` callbacks to GanttChart for external task control
- Implement `handleDelete` with automatic dependency cleanup
- Create NewTaskRow component with ghost row for inline task creation
- Add action panel (48px) with insert/delete buttons in task list
- Use hover-reveal pattern for action buttons to keep UI clean

#### Calendar & Navigation
- Add calendar navigation button bar with quick-jump buttons (-7, -1, Today, +1, +7)
- Add F2 keyboard shortcut to enter task name edit mode

#### Dependency Chip UX Improvements
- Toggle off dependency chip view on second click
- Scroll to predecessor task when clicking dependency chip
- Hide "add link" button when a dependency chip is selected
- Allow cancelling link creation mode by clicking the source cell
- Remove action column from TaskList header for cleaner layout

#### CSS & Styling
- Expose `--gantt-container-border-radius` CSS variable for customization
- Move action buttons into task name cell with hover-reveal
- Constrain dependencies column width to 90px
- Add text wrapping for source hint placeholder
- Update dependency button styling and column widths

#### Quick Fixes
- Prevent popover from re-opening on chip click
- Fix dependency add button display issues
- Fix task list row hover behavior for action buttons

### [0.3.4] - 2026-02-28

### Features
- Initial release foundation
