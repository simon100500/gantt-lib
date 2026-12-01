// START_MODULE_CONTRACT
// PURPOSE: Delete selected branches from the editable example charts.
// SCOPE: Task hierarchy and links in local demo state.
// INPUTS: Demo tasks and selected root IDs.
// OUTPUTS: Remaining tasks without links to removed branches.
// END_MODULE_CONTRACT
import { flattenHierarchy, type Task } from 'gantt-lib';

export function removeDemoTaskSubtrees<T extends Task>(tasks: T[], selected: readonly string[]): T[] {
  const removed = new Set(selected);
  for (const task of flattenHierarchy(tasks)) {
    if (task.parentId && removed.has(task.parentId)) removed.add(task.id);
  }
  return tasks.filter(task => !removed.has(task.id)).map(task =>
    task.dependencies?.some(link => removed.has(link.taskId))
      ? { ...task, dependencies: task.dependencies.filter(link => !removed.has(link.taskId)) }
      : task);
}
