---
description: Show how the active sprint is tracking and what is likely to slip
argument-hint: "[project name]"
---

Report on the active sprint using the `orangescrum:sprint-dashboard` skill.

An optional project is in the command arguments at the end of this prompt (there may be none).

If no project is given and the user has more than one, ask which. Show day n of total, done against expected, the at-risk table (overdue, unassigned, blocked, large and not started), and suggested actions. Read only: do not move tasks or complete the sprint unless the user asks afterwards and confirms.
