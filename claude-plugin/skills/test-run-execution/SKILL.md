---
name: test-run-execution
description: "Plan and execute testing in Orangescrum Test Lab: build a test plan from suites or cases, launch it as runs, walk through run items recording passed, failed, blocked, or skipped results, raise defects from failures, rerun failed tests, and close the run with a summary. Use when the user says 'create a test plan', 'start a test run', 'record test results', 'mark these cases passed', 'what failed in the run', 'rerun failures', or shares automated test output to record."
---

# Test Plan and Test Run Execution

## Overview

Take a release or sprint from "we need to test this" to a closed run with every result recorded and every failure tracked as a defect.

**Use this skill when:** the user plans testing, executes a run, or wants results from automated tests recorded in Test Lab. To file a single bug report, use `triage-defect`.

---

## Workflow

### Step 1: Find the project and what runs can use

Find the project with `search_projects`. Call `get_test_run_setup` with the `project_id` for its configurations, environments, and open sprints or milestones. Call `list_test_lookups` once for the workspace's priorities, types, and defect severities.

### Step 2: Choose the cases

- `list_test_suites` for the suite tree and case counts.
- `list_test_cases` with filters (`suite_id`, `priority`, `tag`, `search`) to narrow the selection.
- `list_test_plans` to reuse an existing plan instead of making a new one.

### Step 3: Create and launch, after a yes

Pick one path and confirm it first:

- **Plan**: `create_test_plan` with `project_id`, `name`, the case `selection`, `config_ids`, and `milestone_id`; then `launch_test_plan` to create one run per configuration.
- **Single run**: `create_test_run` with `project_id`, `name`, and `case_ids` or `suite_ids`, plus `environment` and `assigned_to`.

### Step 4: Record results

Call `get_test_run` for the run's items (item ids, cases, steps). Then for each result the user reports:

```
record_test_result(item_ids=[<item id>], status="failed",
                   comment="Error 500 on submit", step_results=[{"i": 2, "status": "failed"}])
```

Statuses: `untested`, `passed`, `failed`, `blocked`, `skipped`, `retest`. Several items with the same result can go in one call, but only from the same run. When the user shares automated test output (for example a JUnit XML report), match each test to a run item by case title or id, show the mapping, and record only the matches the user confirms.

### Step 5: Raise defects for failures

For each failure the user wants tracked, follow the duplicate check in the `triage-defect` skill, then call `create_defect` with `project_id`, `title`, `description`, `steps_to_reproduce`, `expected`, `actual`, `severity`, `environment`, and the `run_id` and `case_id` so the defect links back to the run. Use `expected` and `actual` for the defect's results, not `expected_result`.

### Step 6: Summarize and close

Call `get_test_run` again for the stats and present:

```md
## <Run name>: <passed>/<total> passed

| Status | Count |
| --- | --- |
| Passed | |
| Failed | |
| Blocked | |
| Untested | |

### Failures
- <case>: <comment>, defect BUG-<n>
```

Offer `rerun_failed_tests` to start a new run of failed and blocked items, and `close_test_run` when testing is done. A closed run accepts no more results, so confirm before closing.

---

## Exploratory testing

For an unscripted session, call `start_exploratory_session` with a `charter`, log findings with `add_exploratory_note` (`type` is note, bug, idea, or question), and end it with `close_test_run`.

---

## Rules

- Show exactly what you will create or change, then wait for a clear yes before every write tool call.
- Never call a delete, archive, remove, or cancel tool unless the user asks for that exact change.
- A `403` that names a scope means the user did not grant it. Tell them the scope to approve when they reconnect (for example `mcp:tests.write`), then stop. Do not work around it with other tools.
- Use ids returned by the tools. Never guess an id.
