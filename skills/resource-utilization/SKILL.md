---
name: resource-utilization
description: "Report on Orangescrum resource management: who is over or under booked, team utilization against capacity, hours logged by person or project, allocation per task, availability for a date range, and who has a given skill. Use when the user asks 'who has capacity', 'team utilization this month', 'who is overloaded', 'allocation report', 'who is free next week', 'billable hours by project', or 'who knows React'. Read-only."
---

# Resource Utilization and Allocation

## Overview

Answer capacity and staffing questions from the Resource Management module. Every tool here reads data; nothing is changed.

---

## Pick the right tool

| Question | Tool | Key arguments |
| --- | --- | --- |
| How busy is the team this month or quarter? | `get_team_utilization` | `period` (month or quarter), `date`, `project_ids`, `user_ids` |
| Where did the hours go? | `get_resource_utilization` | `start_date`, `end_date`, `group_by` (for example resource, project), `is_billable` |
| Who is free or overbooked on which days? | `get_resource_availability` | `start_date`, `end_date`, `project_id`, `skill_ids`, `include_daily` |
| What is one person booked on that day? | `get_resource_day_bookings` | `user_id`, `date` |
| One person's working, leave, and holiday days | `get_resource_summary` | `user_id`, `start_date`, `end_date` |
| Planned or spent hours per task per day | `get_allocation_report` | `view` (estimated or spent), `start_date`, `end_date` (at most 92 days) |
| Open tasks by due-date bucket | `get_allocation_weekly_status` | `start_date`, `end_date`, `project_ids` |
| Who has a skill? | `list_resource_skills` | `search` |

Find user ids with `list_users` and project ids with `search_projects` when the user gives names.

## Workflow

1. Turn the question into a date range. Default to the current month.
2. Call the tool from the table. Page through results when `page` is offered.
3. Present a short table sorted by the number that matters (utilization %, free hours, or overload), then two or three findings, for example "Priya is at 128% in week 49; Sam has 22 free hours".
4. Utilization bands from `get_team_utilization`: red up to 40% or exactly 80%, amber between 40% and 80%, green above 80%. Quote the band the tool returns rather than recomputing it.

## Rules

- Quote only numbers from tool results.
- This skill reads only. To move work between people, hand over to the user or the `sprint-planning` skill, and confirm every change there.
- A `403` that names a scope means the user did not grant it. Tell them to approve `mcp:resources.read` when they reconnect, then stop.
- People outside the user's view (not their reports, no view-all access) do not appear. Say so when a result looks incomplete.
