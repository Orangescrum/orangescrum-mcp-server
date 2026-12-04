---
description: Write a project status report from live Orangescrum data
argument-hint: "<project name> [period, e.g. last 7 days]"
allowed-tools: mcp__plugin_orangescrum_orangescrum__search_projects, mcp__plugin_orangescrum_orangescrum__list_projects, mcp__plugin_orangescrum_orangescrum__get_project, mcp__plugin_orangescrum_orangescrum__list_tasks_v2, mcp__plugin_orangescrum_orangescrum__search_tasks, mcp__plugin_orangescrum_orangescrum__list_sprints, mcp__plugin_orangescrum_orangescrum__get_sprint, mcp__plugin_orangescrum_orangescrum__list_timelogs, mcp__orangescrum__search_projects, mcp__orangescrum__list_projects, mcp__orangescrum__get_project, mcp__orangescrum__list_tasks_v2, mcp__orangescrum__search_tasks, mcp__orangescrum__list_sprints, mcp__orangescrum__get_sprint, mcp__orangescrum__list_timelogs, mcp__claude_ai_Orangescrum__search_projects, mcp__claude_ai_Orangescrum__list_projects, mcp__claude_ai_Orangescrum__get_project, mcp__claude_ai_Orangescrum__list_tasks_v2, mcp__claude_ai_Orangescrum__search_tasks, mcp__claude_ai_Orangescrum__list_sprints, mcp__claude_ai_Orangescrum__get_sprint, mcp__claude_ai_Orangescrum__list_timelogs
---

Write a status report using the `orangescrum:generate-status-report` skill.

Project and period from the user: $ARGUMENTS

Default the period to the last 7 days. Cover completed work, work in progress, overdue and high-priority items, the active sprint, and hours logged. Quote only numbers from the tools, and name any data you could not fetch. Offer to post the report as a task comment or save it as project context, and do it only after a yes.
