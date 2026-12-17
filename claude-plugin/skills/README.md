# Orangescrum MCP Server skills

The skills in this directory target the Orangescrum MCP endpoint,
`https://mcp.orangescrum.com/mcp/partner`. They are what every packaged plugin installs, and each one
lives at `skills/<name>/SKILL.md` per the [Agent Skills](https://agent-plugins.org/) convention.

| Skill | What it does | Scopes it uses |
| --- | --- | --- |
| [`my-work`](my-work/SKILL.md) | Shows your open and overdue tasks and writes your daily standup | `mcp:users.read`, `mcp:tasks.read`, `mcp:timelogs.read` |
| [`capture-tasks-from-meeting-notes`](capture-tasks-from-meeting-notes/SKILL.md) | Turns meeting notes into assigned tasks | `mcp:projects.read`, `mcp:users.read`, `mcp:tasks.write` |
| [`spec-to-backlog`](spec-to-backlog/SKILL.md) | Breaks a spec into an epic, features, stories, and subtasks | `mcp:epics.write`, `mcp:tasks.write` |
| [`sprint-planning`](sprint-planning/SKILL.md) | Plans a sprint against capacity, starts it, and closes it out | `mcp:sprints.read`, `mcp:sprints.write`, `mcp:tasks.read`, `mcp:resources.read`, `mcp:leaves.read` |
| [`sprint-dashboard`](sprint-dashboard/SKILL.md) | Shows how the active sprint is tracking and what is at risk | `mcp:sprints.read`, `mcp:tasks.read` |
| [`timelog-entry`](timelog-entry/SKILL.md) | Logs, reviews, and corrects timelogs | `mcp:tasks.read`, `mcp:timelogs.read`, `mcp:timelogs.write` |
| [`link-git-work`](link-git-work/SKILL.md) | Posts the current git branch and commits to a task and logs the time (Claude Code) | `mcp:tasks.read`, `mcp:tasks.write`, `mcp:timelogs.write` |
| [`generate-status-report`](generate-status-report/SKILL.md) | Builds a project status report from live tasks, sprints, and timelogs | `mcp:projects.read`, `mcp:tasks.read`, `mcp:sprints.read`, `mcp:timelogs.read` |
| [`test-run-execution`](test-run-execution/SKILL.md) | Builds a test plan, runs it, records results, and raises defects | `mcp:tests.read`, `mcp:tests.write` |
| [`triage-defect`](triage-defect/SKILL.md) | Checks a bug report for duplicates, then files or updates a defect in Test Case Management | `mcp:tests.read`, `mcp:tests.write` |
| [`release-readiness-check`](release-readiness-check/SKILL.md) | Decides whether a release can go out and lists every blocker | `mcp:releases.read` |
| [`release-notes`](release-notes/SKILL.md) | Drafts release notes from the release's items and saves them | `mcp:releases.read`, `mcp:releases.write` |
| [`risk-register-review`](risk-register-review/SKILL.md) | Reviews open, critical, and overdue risks and updates the register | `mcp:risks.read`, `mcp:risks.write` |
| [`resource-utilization`](resource-utilization/SKILL.md) | Answers team capacity, utilization, allocation, and skills questions, without ranking people | `mcp:resources.read`, `mcp:users.read` |
| [`attendance-and-leave`](attendance-and-leave/SKILL.md) | Clocks in and out, applies for leave, and approves leave requests | `mcp:attendance.read`, `mcp:attendance.write`, `mcp:leaves.read`, `mcp:leaves.write` |
| [`knowledge-base-page`](knowledge-base-page/SKILL.md) | Finds, drafts, reviews, and publishes wiki pages | `mcp:wiki.read`, `mcp:wiki.write`, `mcp:documents.read` |
| [`pi-planning`](pi-planning/SKILL.md) | Runs PI planning: WSJF, program board, objectives, ROAM risks, confidence vote | `mcp:safe.read`, `mcp:safe.write` |
| [`work-item-checklists`](work-item-checklists/SKILL.md) | Shows and updates checklists on tasks and other work items | `mcp:checklists.read`, `mcp:checklists.write`, `mcp:tasks.read` |

## Conventions every skill follows

* **Exact tool names.** Tools are called by their `snake_case` names (`create_task`, `get_release_readiness`).
  `npm run validate` fails if a skill references a name the server does not expose.
* **IDs come from the server.** Projects, tasks, and sprints accept a numeric id or a `uniq_id`; both are
  returned by the list and search tools. Never guess an id.
* **Confirm before writing.** Each skill shows the user what it plans to create or change and waits for a
  yes before calling a write tool. Nothing is deleted without an explicit request.
* **Missing scope is not an error to work around.** A `403` naming a scope means the user did not grant it.
  Tell them which scope to approve and stop.
* **Every skill ends with a Rules section** that repeats these points, so a skill still behaves when it is loaded on its own.

For the current tool reference, see
[Tools](https://helpdesk.orangescrum.com/guide/mcp/tools).
