---
name: timelog-entry
description: "Log, review, and correct time entries (timelogs) in Orangescrum. Use when the user says 'log 2 hours on task 123', 'add my time for today', 'fill my timesheet', 'how many hours did I log this week', or 'fix my timelog'. Finds the task, confirms date, hours, description, and billable flag, then calls create_timelog or update_timelog."
---

# Log Time

## Overview

Turn "I spent two hours on the login bug" into a correct timelog. Timelogs belong to the signed-in user; this skill never logs time for someone else.

---

## Workflow

### Step 1: Work out the entry

From the request, collect:
- **Task**: a task number, uniq_id, or words from its title
- **Date**: default today in the user's timezone (`get_current_user`), as `YYYY-MM-DD`
- **Hours**: a decimal such as `1.5`, or a start and end time as `HH:MM:SS`
- **Description**: what was done, in one sentence
- **Billable**: ask only when the project bills time; default false

### Step 2: Find the task and project

- If you have an id or uniq_id, call `get_task`.
- Otherwise call `search_tasks` with `q` (and `project_id` if known), or `list_tasks_v2` with `mine=true`. If more than one task matches, ask which.

Keep the task's numeric id and its project's numeric id. `create_timelog` needs both, and the task must belong to that project.

### Step 3: Check for a duplicate

Call `list_timelogs` with `task_id` and `from`/`to` set to the date. If an entry already exists for that task and day, show it and ask whether to add a new entry or change the existing one.

### Step 4: Confirm, then write

Show the entry:

```
Task:        #<number> <title> (<project>)
Date:        2026-12-05
Hours:       2.5
Description: Fixed the session timeout on login
Billable:    no
```

After a yes, call:

```
create_timelog(project_id=<project id>, task_id=<task id>, task_date="2026-12-05",
               total_hours=2.5, description="Fixed the session timeout on login", is_billable=false)
```

To correct an entry, call `update_timelog` with the `timelog_id` and only the fields that change.

### Step 5: Weekly view (on request)

For "how much did I log", call `list_timelogs` with `from` and `to`, and total hours per day and per project. Flag working days with no time logged.

---

## Rules

- Show exactly what you will create or change, then wait for a clear yes before every write tool call.
- Never call a delete, archive, remove, or cancel tool unless the user asks for that exact change.
- A `403` that names a scope means the user did not grant it. Tell them the scope to approve when they reconnect (for example `mcp:timelogs.write`), then stop. Do not work around it with other tools.
- Use ids returned by the tools. Never guess an id.
- `create_timelog` needs the "Manual Time Entry" permission on the project and `update_timelog` needs "Edit Timelog Entry". If either is refused, say which permission is missing; only a workspace admin can grant it.
