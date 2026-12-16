SimpleGrid source: https://github.com/simon100500/simplegrid
Revision: 500a94577daa7f9bd4b4e0ea96d90804d65b401f
Backport: 5b03615f3434d30b4d78f6e1cd18c6c424eccd57 (nested header alignment across virtual column gaps).
License: MIT. Gantt imports SimpleGrid.tsx directly. Local integration hooks let Gantt
own the row viewport, hierarchy drop rules and scheduling commits. reference.css
comes from the upstream stylesheet and Tailwind configuration. Scope its
utility rules to data-sg and data-sg-portal so they cannot affect host layouts.
