---
description: Create an Orangescrum task from a short description, after you confirm it
argument-hint: "<title> [in <project>] [for <person>] [due <date>] [priority]"
---

Create one Orangescrum task from the user's request, given as the command arguments at the end of this prompt.

1. Work out the title (short, imperative), project, assignee, due date (`YYYY-MM-DD`), priority (`low`, `medium`, or `high`), and a one-paragraph description. Ask for the project if it is missing.
2. Find the project with `search_projects` and keep its numeric id. Find the assignee with `list_users`; if several people match, ask which. "Me" means the user from `get_current_user`. If the user names a type (bug, story), get its id from `list_task_types`.
3. Show the task as a short table and wait for a yes. Change it if the user asks.
4. Call `create_task` with `project_id`, `title`, `description`, `assigned_to`, `priority`, `due_date`, and `type_id` when known.
5. Reply with the task number, title, and project. Offer to add it to the active sprint with `assign_task_to_sprint` (ask first).

If a call returns `403` naming a scope such as `mcp:tasks.write`, tell the user to approve that scope when they reconnect, and stop.
