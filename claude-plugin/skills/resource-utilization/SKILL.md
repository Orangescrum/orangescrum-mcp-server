---
name: resource-utilization
description: "Plan capacity with Orangescrum resource management: team utilization against capacity, hours by project or task, allocation per task, who is free on given dates, and who has a given skill. Use when the user asks 'does the team have capacity', 'team utilization this month', 'is next week overbooked', 'allocation report', 'who is free next week', 'billable hours by project', or 'who knows React'. Read-only; it does not rank or rate people."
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
3. Lead with team totals: capacity, booked hours, and team utilization for the period, then two or three findings about the plan, for example "week 49 is booked past capacity" or "22 hours are free next week for React work".
4. Name a person only to answer a scheduling question: who is free on given dates, who has a skill, or whose bookings overlap. List them alphabetically with their free or booked hours. Never sort, rank, color-band, or compare people by utilization or hours, and never call anyone under- or over-performing.
5. Utilization bands from `get_team_utilization` describe the team. Quote the band the tool returns for the team rather than recomputing it.

## Rules

- Quote only numbers from tool results.
- This skill plans capacity. It does not rate people: if asked to rank, score, or compare individuals' performance, say so and offer team totals instead.
- This skill reads only. To move work between people, hand over to the user or the `sprint-planning` skill, and confirm every change there.
- A `403` that names a scope means the user did not grant it. Tell them to approve `mcp:resources.read` when they reconnect, then stop.
- People outside the user's view (not their reports, no view-all access) do not appear. Say so when a result looks incomplete.
