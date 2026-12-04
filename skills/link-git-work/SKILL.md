---
name: link-git-work
description: "Connect the current git work in Claude Code to an Orangescrum task: read the branch name and recent commits, find the matching task, post a progress comment with the branch and commit summary, and log the time spent. Use when the user says 'link this branch to the task', 'update the task with my commits', 'post my progress to Orangescrum', 'log time for this branch', or finishes a piece of work and wants the task updated."
---

# Link Git Work to an Orangescrum Task

## Overview

Keep the task in Orangescrum in step with the code, without a hook that fires on every tool call. The user runs this when they want it, usually at the end of a piece of work. It needs a git repository and the Bash tool, so it works in Claude Code, not in chat apps.

---

## Workflow

### Step 1: Read the git state

Run these read-only commands:

```bash
git rev-parse --abbrev-ref HEAD
git log --oneline -n 20 --no-merges @{upstream}..HEAD 2>/dev/null || git log --oneline -n 10 --no-merges
git remote get-url origin
```

Do not run any command that changes the repository.

### Step 2: Find the task

Look for a task reference in the branch name, then in the commit messages:
- a 32-character hex string: a task `uniq_id`
- `#123`, `OS-123`, `task-123`, or `123-some-title`: the task number `123`

Check `taskLookup` in `scripts/tools.json` before calling `get_task`: it takes a numeric id or a `uniq_id`, not the task number users see. So:
- With a `uniq_id`, call `get_task` with it.
- With a task number, do not pass the number to `get_task`. Call `search_tasks` with `q` set to the words from the branch name: `feature/123-login-page` gives `login page`. Drop the number and generic prefixes such as `feature` or `bugfix`, and turn hyphens into spaces. `search_tasks` matches task title and description only, not the task number. Add `project_id` if the user named a project.

Show the matches and ask the user which task it is: "Branch `feature/123-login-page` carries task number 123. These tasks match 'login page': #118 Login page hangs, #131 Login page copy. Which one is it?" If nothing matches, ask the user for the task or its id. Never guess a task.

### Step 3: Draft the comment

```md
Progress from git

Branch: `feature/123-login-timeout`
Repository: <remote URL without credentials>

Commits:
- a1b2c3d Fix session refresh on idle
- d4e5f6a Add test for the 30s timeout
```

Strip any token or password from the remote URL. Keep commit subjects only; never paste diffs, secrets, or file contents.

### Step 4: Draft the timelog (optional)

Ask how long the work took. Offer an estimate from the commit times only as a suggestion, and label it as one. Use the `timelog-entry` skill rules: task date, hours, a one-line description.

### Step 5: Write, after a yes

Show both, then:
1. `add_task_comment` with the `task_id` and the comment `body`.
2. `create_timelog` with `project_id`, `task_id`, `task_date`, `total_hours`, and `description`, only if the user gave hours.
3. If the user says the work is done, call `list_task_statuses` for the project and `update_task` with the status they pick.

---

## Rules

- Show exactly what you will create or change, then wait for a clear yes before every write tool call.
- Never call a delete, archive, remove, or cancel tool unless the user asks for that exact change.
- A `403` that names a scope means the user did not grant it. Tell them the scope to approve when they reconnect (for example `mcp:tasks.write`), then stop. Do not work around it with other tools.
- Use ids returned by the tools. Never guess an id.
