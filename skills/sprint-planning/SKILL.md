---
name: sprint-planning
description: "Plan, start, and close an Orangescrum sprint: pick backlog tasks that fit the team's capacity, create and start the sprint, then at the end review what got done and complete it, moving unfinished work to the backlog or the next sprint. Use when the user says 'plan the next sprint', 'what fits in this sprint', 'start the sprint', 'close the sprint', 'sprint close-out', 'carry over', or 'sprint review'."
---

# Sprint Planning and Close-out

## Overview

Two jobs: build a realistic sprint from the backlog, and close a finished sprint cleanly. Sprints exist on projects whose workspace plan includes the Sprints module. For a mid-sprint health check, use the `sprint-dashboard` skill instead.

---

## Part A: Plan a sprint

### Step 1: Find the project and its sprints

Find the project with `search_projects`. Call `list_sprints` with the `project_id` and `status="all"` to see active, planned, and recent sprints. If the last few completed sprints exist, note how many tasks or story points each finished: that is the team's velocity.

### Step 2: Read the backlog

Call `list_tasks_v2` with the numeric `project_id` and `status="open,pending"`, paging until `has_more` is false. Tasks with no sprint are the backlog. Use `get_task` for story points and estimates on the candidates.

### Step 3: Check capacity

Call `get_team_utilization` with `period="month"` and the `project_ids`, or `get_resource_availability` for the sprint dates when the workspace uses Resource Availability. Call `list_leave_requests` with `scope="team"` and `status="approved"` over the sprint dates to spot people who are away.

### Step 4: Propose the sprint

Pick tasks in priority order until the total is near the team's velocity (or capacity hours). Leave blocked tasks out (`list_task_dependencies`). Show:

| # | Task | Owner | Points or hours | Why it is in |
| --- | --- | --- | --- | --- |

Then the totals against velocity and capacity, and what you left out.

### Step 5: Create and fill, after a yes

1. `create_sprint` with `project_id`, `title`, and dates, unless the user picked an existing planned sprint.
2. `assign_task_to_sprint` for each confirmed task. It takes top-level tasks only.
3. `start_sprint` only when the user says to start it. Unless parallel sprints are on, only one sprint can be active per project.

---

## Part B: Close a sprint

### Step 1: Review the sprint

Call `get_sprint`, then `list_tasks_v2` with the `sprint_id`. Split tasks into done and not done. Total the story points of each.

### Step 2: Present the close-out

```md
## <Sprint> close-out

Done: <n> tasks (<points> points). Not done: <n> tasks (<points> points).

### Not done
| Task | Owner | Status | Suggest |
| --- | --- | --- | --- |
```

For each unfinished task suggest: next sprint, backlog, or split.

### Step 3: Complete, after a yes

Call `complete_sprint` with the `sprint_id` and `incomplete_destination` set to `"backlog"` or `"next_sprint:<id>"`, as the user chooses. This archives the sprint and cannot be undone from here, so ask once more if the user has not clearly said "complete it".

---

## Rules

- Show exactly what you will create or change, then wait for a clear yes before every write tool call.
- Never call a delete, archive, remove, or cancel tool unless the user asks for that exact change.
- A `403` that names a scope means the user did not grant it. Tell them the scope to approve when they reconnect (for example `mcp:sprints.write`), then stop. Do not work around it with other tools.
- Use ids returned by the tools. Never guess an id.
