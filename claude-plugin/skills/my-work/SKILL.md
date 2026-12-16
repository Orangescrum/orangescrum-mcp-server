---
name: my-work
description: "Show the signed-in user's own Orangescrum work and prepare their daily standup: open and overdue tasks, what changed since yesterday, time logged, and blockers. Use when the user asks 'what's on my plate', 'what should I work on', 'my tasks', 'prepare my standup', 'what did I do yesterday', or wants to update the status of one of their tasks."
---

# My Work and Daily Standup

## Overview

Give the user a short, accurate view of their own work, and a standup they can paste. Everything here reads data, except a status change or comment the user asks for.

**Use this skill when:** the user asks about their own tasks, their day, or their standup.

---

## Workflow

### Step 1: Who is the user

Call `get_current_user` once. Keep the user id, name, and timezone. Use the timezone for "today" and "yesterday".

### Step 2: Collect open work

Call `list_tasks_v2` with `mine=true` and `status="open,in_progress,pending"`. Page with `page` and `limit=100` until `has_more` is false. Add `project_id` when the user names a project (find it with `search_projects`).

Sort the tasks into:
- **Overdue**: due date before today
- **Due today or this week**
- **In progress**
- **Not started**

### Step 3: What changed since yesterday (standup only)

- Call `list_tasks_v2` with `mine=true` and `status="closed,completed"`, and keep tasks finished since the last working day.
- Call `list_timelogs` with `from` and `to` set to the last working day. Group hours by task.

### Step 4: Find blockers

For in-progress and overdue tasks, call `list_task_dependencies`. A task waiting on an unfinished task is blocked. Name the blocking task and its owner.

### Step 5: Present

For "what's on my plate":

```md
## Your work, <date>

**Overdue (<n>)**
- #<number> <title> (<project>), due <date>

**Due this week (<n>)**
- ...

**In progress (<n>)**
- ...

Suggested focus: <one or two tasks, with the reason>
```

For a standup:

```md
**Yesterday:** <finished tasks and hours logged>
**Today:** <in-progress and due-today tasks>
**Blockers:** <blocked tasks, or "None">
```

Quote only numbers from tool results.

### Step 6: Updates, only on request

- To change a status, call `list_task_statuses` for the project first, then `update_task` with the `task_id` and the status the user picks.
- To post the standup on a task, use `add_task_comment`.
- To log time, follow the `timelog-entry` skill.

---

## Rules

- Show exactly what you will create or change, then wait for a clear yes before every write tool call.
- Never call a delete, archive, remove, or cancel tool unless the user asks for that exact change.
- A `403` that names a scope means the user did not grant it. Tell them the scope to approve when they reconnect (for example `mcp:tasks.read`), then stop. Do not work around it with other tools.
- Use ids returned by the tools. Never guess an id.
