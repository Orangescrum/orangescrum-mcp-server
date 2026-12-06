---
name: risk-register-review
description: "Review the Orangescrum Risk Management register: open and high-rated risks, the heat map, overdue reviews, mitigation progress, and pending risk approvals, then raise, update, comment on, or move risks through their workflow. Use when the user asks for a risk review, 'top risks', 'risk heat map', 'which risks are overdue', 'log a new risk', 'update the mitigation', or 'approve this risk'. Not for SAFe ROAM risks on a program increment (use pi-planning)."
---

# Risk Register Review

## Overview

Run a short, regular risk review: what is new, what is critical, what is overdue, and what needs a decision. Then make only the changes the user approves.

---

## Workflow

### Step 1: The big picture

Call `get_risk_dashboard` for totals, open count, and counts by rating and status. For one project, call `get_risk_heatmap` with the `project_id`.

### Step 2: The risks that need attention

Run these and merge the results:
- `list_risks` with `open_only=true`, `rating="critical"`, then `rating="high"` (add `project_id` if the user named a project)
- `get_risk_report` with `type="overdue"` for risks past their review date
- `get_risk_report` with `type="treatment"` for mitigation that is late
- `list_risk_approvals` with no `risk_id` for approval steps waiting in the queue

Call `get_risk` for any risk you need in full: scores, mitigation, and the statuses it can move to next.

### Step 3: Present the review

```md
## Risk review, <date>

Open: <n> (critical <n>, high <n>). Overdue reviews: <n>. Pending approvals: <n>.

| Risk | Title | Rating | Owner | Status | Issue |
| --- | --- | --- | --- | --- | --- |
| RISK-0042 | | Critical | | | Review overdue since <date> |

### Decisions needed
1. ...
```

### Step 4: Changes, after a yes

- **New risk**: call `get_risk_settings` first for categories, workflows, and the ratings the methodology requires (usually `probability` and `impact`, 1 to 5). Then `create_risk` with `title`, `description`, `project_id`, `category`, `probability`, `impact`, and `owner_id`.
- **Update** scores, mitigation plan, or dates: `update_risk` with only the changed fields.
- **Move** a risk: `transition_risk` with a status from `get_risk` and a `comment`.
- **Note**: `add_risk_comment`.
- **Link** a risk to the task that mitigates it: `link_risk_task`.
- **Approve or reject** a step: `approve_risk_step` or `reject_risk_step` with the `step_index` from `list_risk_approvals`. Rejecting needs a comment.

---

## Rules

- Show exactly what you will create or change, then wait for a clear yes before every write tool call.
- Never call a delete, archive, remove, or cancel tool unless the user asks for that exact change.
- A `403` that names a scope means the user did not grant it. Tell them the scope to approve when they reconnect (for example `mcp:risks.write`), then stop. Do not work around it with other tools.
- Use ids returned by the tools. Never guess an id.
