---
description: Log time on an Orangescrum task, after you confirm the entry
argument-hint: "<hours> on <task> [date] [what you did]"
---

Log time using the `orangescrum:timelog-entry` skill.

The user's request is in the command arguments at the end of this prompt.

Find the task, default the date to today in the user's timezone, check `list_timelogs` for an entry already on that task and day, then show the entry (task, project, date, hours, description, billable) and wait for a yes before calling `create_timelog`. If anything required is missing (task or hours), ask for it.
