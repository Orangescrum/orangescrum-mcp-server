---
description: Write a project status report from live Orangescrum data
argument-hint: "<project name> [period, e.g. last 7 days]"
---

Write a status report using the `orangescrum:generate-status-report` skill.

The project and period are in the command arguments at the end of this prompt.

Default the period to the last 7 days. Cover completed work, work in progress, overdue and high-priority items, the active sprint, and hours logged. Quote only numbers from the tools, and name any data you could not fetch. Offer to post the report as a task comment or save it as project context, and do it only after a yes.
