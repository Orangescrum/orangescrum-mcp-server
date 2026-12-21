# Orangescrum plugin for Claude

Work in Orangescrum from Claude: see your tasks, run standups, plan and close sprints, log time, run test plans, file defects, check release readiness, review risks, manage leave, write wiki pages, and plan program increments.

The plugin connects Claude to the hosted Orangescrum MCP server. You sign in with your Orangescrum account (OAuth), pick a workspace, and approve the scopes you want. Claude then works as you, with your own permissions.

## Get started

Run `/orangescrum:connect` to sign in and check the connection.

## Commands

| Command | What it does |
| --- | --- |
| `/orangescrum:connect` | Explains sign-in and workspace choice, then checks the connection |
| `/orangescrum:my-tasks [project]` | Your overdue, due-this-week, and in-progress tasks |
| `/orangescrum:standup [project]` | Yesterday, today, and blockers, ready to paste |
| `/orangescrum:create-task <description>` | Creates one task after you confirm |
| `/orangescrum:sprint-status [project]` | Active sprint progress and the tasks likely to slip |
| `/orangescrum:log-time <hours> on <task>` | Logs time on a task after you confirm |
| `/orangescrum:file-defect <bug report>` | Checks for duplicates, then files a defect after you confirm |
| `/orangescrum:release-check <release>` | Go or no-go verdict with every blocker |
| `/orangescrum:status-report <project> [period]` | Project status report from live data |

Claude asks before each Orangescrum call, and always before a change.

## Skills and agents

* [Skills](skills/README.md) for every module, from sprint planning to PI planning.
* Agents: `backlog-groomer`, `qa-test-runner`, and `release-manager`. They never get delete tools.

## Help

Documentation, support, privacy policy, and terms of service are linked from the plugin's listing. You can also write to support@orangescrum.com.

Licensed under Apache-2.0. See [LICENSE](LICENSE).
