---
description: Show your open, overdue, and due-this-week Orangescrum tasks
argument-hint: "[project name]"
allowed-tools: mcp__plugin_orangescrum_orangescrum__get_current_user, mcp__plugin_orangescrum_orangescrum__list_tasks_v2, mcp__plugin_orangescrum_orangescrum__search_projects, mcp__plugin_orangescrum_orangescrum__list_task_dependencies, mcp__orangescrum__get_current_user, mcp__orangescrum__list_tasks_v2, mcp__orangescrum__search_projects, mcp__orangescrum__list_task_dependencies, mcp__claude_ai_Orangescrum__get_current_user, mcp__claude_ai_Orangescrum__list_tasks_v2, mcp__claude_ai_Orangescrum__search_projects, mcp__claude_ai_Orangescrum__list_task_dependencies
---

Show the signed-in user's own work using the `orangescrum:my-work` skill, "what's on my plate" view.

Project filter from the user (may be empty): $ARGUMENTS

- If a project is given, find it with `search_projects` and pass its numeric id to `list_tasks_v2` as `project_id`.
- Group tasks into overdue, due this week, in progress, and not started. End with one or two suggested tasks to focus on and why.
- Read only. Do not change any task unless the user asks afterwards.
