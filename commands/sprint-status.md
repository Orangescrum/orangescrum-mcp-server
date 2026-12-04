---
description: Show how the active sprint is tracking and what is likely to slip
argument-hint: "[project name]"
allowed-tools: mcp__plugin_orangescrum_orangescrum__search_projects, mcp__plugin_orangescrum_orangescrum__list_projects, mcp__plugin_orangescrum_orangescrum__list_sprints, mcp__plugin_orangescrum_orangescrum__get_sprint, mcp__plugin_orangescrum_orangescrum__list_tasks_v2, mcp__plugin_orangescrum_orangescrum__get_task, mcp__plugin_orangescrum_orangescrum__list_task_dependencies, mcp__plugin_orangescrum_orangescrum__list_task_statuses, mcp__orangescrum__search_projects, mcp__orangescrum__list_projects, mcp__orangescrum__list_sprints, mcp__orangescrum__get_sprint, mcp__orangescrum__list_tasks_v2, mcp__orangescrum__get_task, mcp__orangescrum__list_task_dependencies, mcp__orangescrum__list_task_statuses, mcp__claude_ai_Orangescrum__search_projects, mcp__claude_ai_Orangescrum__list_projects, mcp__claude_ai_Orangescrum__list_sprints, mcp__claude_ai_Orangescrum__get_sprint, mcp__claude_ai_Orangescrum__list_tasks_v2, mcp__claude_ai_Orangescrum__get_task, mcp__claude_ai_Orangescrum__list_task_dependencies, mcp__claude_ai_Orangescrum__list_task_statuses
---

Report on the active sprint using the `orangescrum:sprint-dashboard` skill.

Project from the user (may be empty): $ARGUMENTS

If no project is given and the user has more than one, ask which. Show day n of total, done against expected, the at-risk table (overdue, unassigned, blocked, large and not started), and suggested actions. Read only: do not move tasks or complete the sprint unless the user asks afterwards and confirms.
