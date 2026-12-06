---
description: Write your daily standup from Orangescrum (yesterday, today, blockers)
argument-hint: "[project name]"
allowed-tools: mcp__plugin_orangescrum_orangescrum__get_current_user, mcp__plugin_orangescrum_orangescrum__list_tasks_v2, mcp__plugin_orangescrum_orangescrum__list_timelogs, mcp__plugin_orangescrum_orangescrum__list_task_dependencies, mcp__plugin_orangescrum_orangescrum__search_projects, mcp__orangescrum__get_current_user, mcp__orangescrum__list_tasks_v2, mcp__orangescrum__list_timelogs, mcp__orangescrum__list_task_dependencies, mcp__orangescrum__search_projects, mcp__claude_ai_Orangescrum__get_current_user, mcp__claude_ai_Orangescrum__list_tasks_v2, mcp__claude_ai_Orangescrum__list_timelogs, mcp__claude_ai_Orangescrum__list_task_dependencies, mcp__claude_ai_Orangescrum__search_projects
---

Write the signed-in user's standup using the `orangescrum:my-work` skill, standup view.

Project filter from the user (may be empty): $ARGUMENTS

Output three short sections ready to paste: **Yesterday** (tasks finished and hours logged on the last working day), **Today** (in progress and due today), **Blockers** (tasks waiting on unfinished dependencies, with the owner). Use only data from the tools. Offer to post it as a task comment, and post only after a yes.
