---
description: Show your open, overdue, and due-this-week Orangescrum tasks
argument-hint: "[project name]"
---

Show the signed-in user's own work using the `orangescrum:my-work` skill, "what's on my plate" view.

An optional project filter is in the command arguments at the end of this prompt (there may be none).

- If a project is given, find it with `search_projects` and pass its numeric id to `list_tasks_v2` as `project_id`.
- Group tasks into overdue, due this week, in progress, and not started. End with one or two suggested tasks to focus on and why.
- Read only. Do not change any task unless the user asks afterwards.
