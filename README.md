# gantt-lib

[![Demo](https://img.shields.io/badge/demo-online-brightgreen)](https://gantt-lib-demo.vercel.app/)
[![NPM Version](https://img.shields.io/npm/v/gantt-lib)](https://www.npmjs.com/package/gantt-lib)
[![NPM Downloads](https://img.shields.io/npm/dm/gantt-lib)](https://www.npmjs.com/package/gantt-lib)
[![License](https://img.shields.io/npm/l/gantt-lib)](https://www.npmjs.com/package/gantt-lib)


`gantt-lib` — React/Next.js библиотека для интерфейсов планирования. Она подходит не только для классического gantt chart, но и для ресурсных экранов, календарей загрузки и табличных матриц по периодам, например для финансов, бюджетов и план-факта.

### Проектный график

Классический gantt-интерфейс для планирования этапов, задач, сроков и зависимостей.

![Gantt](docs/images/screen.png)

### Ресурсный план

Отдельный режим для людей, оборудования, материалов и других ресурсов с календарём загрузки и переназначениями.

![Resources](docs/images/resource.png)

### Финансовая матрица

Табличный режим по периодам для бюджетов, план-факта, KPI и других data-matrix сценариев.

![Finance Matrix](docs/images/finance.png)

Подходит для product planning, project delivery, resource allocation, capacity planning и finance-driven интерфейсов, где важны сроки, связи, загрузка и данные по периодам.

Реальный пример использования: [ai.getgantt.ru](https://ai.getgantt.ru/)

## Установка

### NPM (рекомендуется)

```bash
npm install gantt-lib
```

### Разработка/Contributing

```bash
git clone https://github.com/simon100500/gantt-lib.git
cd gantt-lib
npm i
npm run dev
```

После запуска откройте [http://localhost:3000](http://localhost:3000) в браузере.

## Возможности

- Классическая диаграмма Ганта с задачами, этапами и вложенностью
- Drag-and-drop редактирование сроков прямо на таймлайне
- Связи между задачами и автоматический пересчёт зависимого расписания
- Работа в календарных или рабочих днях с учётом выходных и кастомного календаря
- Левый Task List с настраиваемыми и скрываемыми колонками
- Поиск, фильтрация и подсветка нужных задач
- Режим resource planner для людей, оборудования, материалов, помещений и других ресурсов
- Перенос и переназначение resource-assignments между датами и ресурсами
- Группировка ресурсов, inline-редактирование и отображение конфликтов загрузки
- Режим table matrix для финансовых планов, бюджетов, KPI, план-факта и других period-based таблиц
- Общая временная шкала и синхронная высота строк между таблицей и правой частью
- Настройка внешнего вида через CSS-переменные и TypeScript-first API

## Быстрый старт

### Составная работа (Gantt Accordion)

Укажите `composite: true` у родительской задачи и свяжите позиции через `parentId`.
В обычном состоянии дочерние строки скрыты. Наведение на полосу показывает
мини-бары, а клик по полосе Ганта или отдельной кнопке раскрытия в списке работ
показывает компактные строки деталей одновременно в таблице и на шкале. Клик по
названию работы в таблице сохраняет обычное действие выбора/прокрутки. Даты
составной полосы вычисляются по дочерним задачам; мини-бары и лёгкая заливка
строк деталей используют цвет родителя. Наведение синхронно подсвечивает строку
в таблице и в Ганте. Перетаскивание родителя сдвигает группу,
перетаскивание дочерней полосы меняет её расписание. При изменении детали
`onTasksChange` получает `synced: false`; при `onScheduleIntent` событие содержит
`localOverride: true`, чтобы серверный пересчёт мог сохранить ручную правку.

```tsx
const tasks: Task[] = [
  { id: 'laminate', name: 'Ламинат', composite: true, startDate: '2026-10-01', endDate: '2026-10-10' },
  { id: 'floor-1', parentId: 'laminate', name: 'Этаж 1', startDate: '2026-10-01', endDate: '2026-10-03' },
  { id: 'floor-2', parentId: 'laminate', name: 'Этаж 2', startDate: '2026-10-05', endDate: '2026-10-10' },
];
```

При управляемом `collapsedParentIds` приложение само задаёт начальное состояние
свёрнутости и обрабатывает `onToggleCollapse`.

```tsx
import { GanttChart, type Task } from 'gantt-lib';
import 'gantt-lib/styles.css';
import { useState } from 'react';

const initialTasks: Task[] = [
  {
    id: '1',
    name: 'Планирование спринта',
    startDate: '2026-02-01',
    endDate: '2026-02-07',
    color: '#3b82f6',
  },
  {
    id: '2',
    name: 'Разработка',
    startDate: '2026-02-08',
    endDate: '2026-02-20',
  },
];

export default function App() {
  const [tasks, setTasks] = useState(initialTasks);

  return (
    <GanttChart
      tasks={tasks}
      showTaskList
      dayWidth={40}
      rowHeight={40}
      onTasksChange={(changed) =>
        setTasks((prev) => {
          const byId = new Map(prev.map((task) => [task.id, task]));
          for (const task of changed) {
            byId.set(task.id, task);
          }
          return [...byId.values()];
        })
      }
    />
  );
}
```

## Часто используемые пропсы GanttChart

| Проп           | Тип                                                     | По умолчанию    | Описание                                      |
| -------------- | ------------------------------------------------------- | --------------- | --------------------------------------------- |
| `tasks`        | `Task[]`                                                | обязательный    | Массив задач для отображения                  |
| `viewMode`     | `'day' \| 'week' \| 'month'`                            | `'day'`         | Масштаб временной шкалы                       |
| `dateRange`    | `{ start: Date; end: Date }`                            | —               | Включительный видимый диапазон; отключает автоматический padding месяцев |
| `dayWidth`     | `number`                                                | `40`            | Ширина столбца в пикселях                     |
| `rowHeight`    | `number`                                                | `40`            | Высота строки в пикселях                      |
| `headerHeight` | `number`                                                | `40`            | Высота заголовка в пикселях                   |
| `containerHeight` | `number \| string`                                  | `undefined`     | Высота контейнера: px, `%`, `vh` или auto     |
| `showTaskList` | `boolean`                                               | `false`         | Показывает левую панель TaskList              |
| `showChart`    | `boolean`                                               | `true`          | Позволяет скрыть правую часть с таймлайном    |
| `showBaseline` | `boolean`                                               | `false`         | Показывает baseline для задач с baseline-датами |
| `taskListWidth`| `number`                                                | `660`           | Желаемая ширина TaskList в пикселях           |
| `taskListColumnWidths` | `TaskListColumnWidthMap`                         | —               | Controlled/initial ширины встроенных и кастомных колонок TaskList |
| `businessDays` | `boolean`                                               | `true`          | Считать длительность в рабочих днях           |
| `disableTaskDrag` | `boolean`                                            | `false`         | Отключает drag-and-drop и resize задач        |
| `enableTaskMultiSelect` | `boolean`                                      | `false`         | Добавляет первый столбец с чекбоксами выбора строк |
| `selectedTaskIds` | `Set<string>`                                       | —               | Controlled-набор выбранных задач              |
| `onSelectedTaskIdsChange` | `(taskIds: Set<string>) => void`             | —               | Вызывается при изменении мультивыбора         |
| `onTasksChange`| `(tasks: Task[]) => void`                               | —               | Вызывается с массивом изменённых задач        |
| `onScheduleIntent` | `(intent: GanttScheduleIntent) => void`              | —               | Один semantic intent после scheduling-действия; при наличии callback materialized cascade не является persistence-событием |
| `onCascade`    | `(tasks: Task[]) => void`                               | —               | Возвращает все сдвинутые задачи при auto-schedule |

Полный список актуальных пропсов смотрите в `docs/reference/04-props.md`.

## Контекстное меню Task List

ПКМ по строке и кнопка «…» открывают одно меню. Передайте `taskListMenuCommands` с названием `label`, необязательной иконкой `icon` и обработчиком `onSelect(task)`. Через `renderTaskListMenu(context, commands)` можно добавить свою разметку и вызвать операции строки, доступные в `context`. [Пример подключения](./packages/gantt-lib/README.md#task-list-context-menu)

## Кастомные колонки TaskList

TaskList теперь расширяется через `additionalColumns` и единый API колонок:

- `renderCell` для отображения
- `renderEditor` для редактирования
- `before` / `after` для позиционирования
- `width` только числом в пикселях
- `hiddenTaskListColumns` для скрытия встроенных и кастомных колонок по `id`
- `taskListColumnWidths` и `onTaskListColumnWidthsChange` для управления ширинами колонок, включая drag-resize из header

Нажмите треугольник в заголовке, отметьте нужные столбцы и нажмите «Применить». Для хранения видимости в приложении передайте `hiddenTaskListColumns` вместе с `onHiddenTaskListColumnsChange`.

Короткий пример:

```tsx
import { GanttChart, type Task, type TaskListColumn } from 'gantt-lib';

type MyTask = Task & { assignee?: string };

const additionalColumns: TaskListColumn<MyTask>[] = [
  {
    id: 'assignee',
    header: 'Assignee',
    after: 'name',
    width: 120,
    renderCell: ({ task }) => task.assignee ?? '—',
    renderEditor: ({ task, updateTask, closeEditor }) => (
      <input
        autoFocus
        defaultValue={task.assignee ?? ''}
        onBlur={(e) => {
          updateTask({ assignee: e.target.value || undefined });
          closeEditor();
        }}
      />
    ),
  },
];

<GanttChart
  tasks={tasks}
  showTaskList
  additionalColumns={additionalColumns}
  hiddenTaskListColumns={['duration', 'assignee']}
/>
```

Старое поле `editor` больше не поддерживается. Полное руководство: `docs/reference/13-tasklist-columns.md`.

## Интерфейс Task

```typescript
interface Task {
  id: string;               // Уникальный идентификатор
  name: string;             // Название, отображаемое на полосе
  startDate?: string | Date; // ISO-строка или Date (UTC)
  endDate?: string | Date;   // ISO-строка или Date (UTC)
  durationDays?: number;   // оценка длительности в днях проекта
  baselineStartDate?: string | Date;
  baselineEndDate?: string | Date;
  type?: 'task' | 'milestone';
  color?: string;           // Необязательный цвет, например '#3b82f6'
  progressAggregation?: 'manual' | 'duration-weighted'; // manual сохраняет переданный процент родителя при группировке; даты по-прежнему считаются от детей.
  progress?: number;        // Прогресс 0–100. Отображает полосу прогресса внутри задачи.
  accepted?: boolean;       // Только при progress === 100. true = зелёная полоса, false/undefined = жёлтая.
  dependencies?: TaskDependency[];
  locked?: boolean;
  divider?: 'top' | 'bottom';
  parentId?: string;
}
```

Даты могут быть ISO-строками (`'2026-02-01'`) или объектами `Date`. Все вычисления дат выполняются в UTC.

## Взаимодействие при перетаскивании

| Действие               | Как выполнить                         |
| ---------------------- | ------------------------------------- |
| Переместить задачу     | Перетащить за центр полосы            |
| Изменить размер слева  | Перетащить левый край (зона 12px)     |
| Изменить размер справа | Перетащить правый край (зона 12px)    |

Задачи привязываются к границам дней. Во время перетаскивания отображается тултип с датами.

## Кастомизация

Переопределите CSS-переменные в вашем глобальном стилевом файле:

```css
:root {
  /* Сетка */
  --gantt-grid-line-color: #e0e0e0;
  --gantt-cell-background: #ffffff;
  --gantt-row-hover-background: #f8f9fa;

  /* Размеры */
  --gantt-row-height: 40px;
  --gantt-header-height: 40px;
  --gantt-day-width: 40px;

  /* Полосы задач */
  --gantt-task-bar-default-color: #3b82f6;
  --gantt-parent-bar-default-color: #782fc4; /* Default summary bars, with or without a chart wrapper */
  --gantt-task-bar-text-color: #ffffff;
  --gantt-task-bar-border-radius: 4px;
  --gantt-task-bar-height: 28px;

  /* Прогресс-бар */
  --gantt-progress-color: rgba(0, 0, 0, 0.2); /* В процессе */
  --gantt-progress-completed: #fbbf24;         /* 100%, не принято */
  --gantt-progress-accepted: #22c55e;          /* 100%, принято */

  /* Индикатор сегодня */
  --gantt-today-indicator-color: #ef4444;
  --gantt-today-indicator-width: 2px;
}
```

## Разработка

Этот проект использует Turborepo для управления монорепо.

```bash
npm install
npm run dev      # Запустить dev-сервер (website package)
npm run build    # Собрать все пакеты
npm run test     # Запустить unit-тесты (gantt-lib package)
npm run lint     # ESLint для всех пакетов
```

### Структура монорепо

```
packages/
  gantt-lib/    # Библиотека компонентов (npm package)
  website/      # Demo-сайт на Next.js
```

## Стек

- **React** 19 + **Next.js** 15
- **TypeScript** 5 (strict)
- **date-fns** 4 — форматирование дат
- **CSS Modules** — изолированные стили
- **Vitest** + React Testing Library — тесты

## Архитектурные заметки

**Производительность:** `TaskRow` обёрнут в `React.memo` с кастомным компаратором, который исключает внешние callbacks вроде `onTasksChange`. При перетаскивании перерисовывается только перетаскиваемая строка — остальные не трогаются. Обновления позиции используют рефы + `requestAnimationFrame`, чтобы не нагружать React state на каждый кадр.

**Паттерн состояния:** `onTasksChange` отдаёт только изменённые задачи, а consumer сам мержит их в своё состояние. Это legacy-путь. Для серверного сохранения scheduling-действий используйте `onScheduleIntent`: он различает `move_task`, `resize_task` и `change_duration`, а `changedTasks` остаётся preview/result.

**Даты:** Все внутренние вычисления дат выполняются в UTC, чтобы избежать смещений из-за перехода на летнее время. Для надёжности передавайте даты как ISO-строки (`'2026-02-01'`).

### Explicit activity dependencies

`activityDependencies` defines the visual activity graph using host task IDs and activity IDs (activity IDs may repeat in different hosts). It uses the same native dependency renderer as ordinary Gantt tasks. Supplying a graph, including an empty array, replaces inferred links between consecutive activities. It does not change the scheduling policy; the host owns the activity dates.

```tsx
<GanttChart
  tasks={floorRows}
  activityDependencies={[{
    predecessorTaskId: 'floor-1', predecessorActivityId: 'walls',
    successorTaskId: 'floor-2', successorActivityId: 'walls',
    type: 'FS', lag: 0,
  }]}
  showActivityLinks
  showActivityLag
/>
```

All four dependency types (`FS`, `SS`, `FF`, `SF`), signed lags, cross-row links, packed lanes and filtered/virtualized rows are supported. `showActivityLinks={false}` hides the graph; `showActivityLag={false}` hides its lag labels.

To control which links remain visible while a chain is active, pass `activityDependencyHighlight`. The selection uses host-scoped identities; `mode` is `chain` (default), `chain-incoming`, `chain-outgoing`, or `chain-all`. Omit the prop when deselecting to restore all links.

```tsx
activityDependencyHighlight={{
  activities: [{taskId: 'floor-1', activityId: 'walls'}, {taskId: 'floor-2', activityId: 'walls'}],
  mode: 'chain-incoming',
}}
```

### Hidden system dependencies

Set TaskDependency.hidden to true to omit its arrow, predecessor chip and print label. The full dependency remains available to validation, drag constraints and cascading; this is a presentation flag, not a scheduling switch.
