---
name: pi-planning
description: "Support Scaled Agile (SAFe) planning in Orangescrum: prepare and run PI planning for an Agile Release Train, rank the backlog by WSJF, place features on the program board, write PI objectives, ROAM program risks, run the confidence vote, and check ART health and flow metrics. Use when the user mentions PI planning, program increment, ART, program board, WSJF, PI objectives, ROAM, confidence vote, Inspect and Adapt, or SAFe."
---

# PI Planning, Program Board, and WSJF

## Overview

Scaled Agile tools are available when the workspace plan includes the Scaled Agile module. Call `get_safe_permissions` once at the start: it shows which SAFe actions the user's role allows (for example locking a PI), so you can say up front what you cannot do.

---

## Step 1: Find the train and the increment

1. `list_arts` for the Agile Release Trains, then `get_art` for its teams and cadence.
2. `list_program_increments` with `art_id` (and `status="planning"` when preparing). `get_program_increment` returns iterations, objectives, and ROAM risks.
3. For a quick health check, `get_art_health` and `get_safe_dashboard`.

## Step 2: Rank the backlog by WSJF

1. `get_wsjf_leaderboard` with `art_id` and `level` (default features). Unscored items come last.
2. For unscored items, help the team agree four inputs on the scale 1, 2, 3, 5, 8, 13, 20: business value, time criticality, risk reduction or opportunity, and job size. WSJF = (business value + time criticality + risk reduction) / job size.
3. Show the scores, then after a yes call `record_wsjf_score` for each item with `item_id`, `business_value`, `time_criticality`, `risk_reduction`, and `job_size`.

## Step 3: Fill the program board

1. `get_program_board` with `pi_id` shows iterations (columns), teams (rows), and placed items.
2. `list_safe_backlog` with `art_id` and `pi_id` lists features still to place.
3. Propose placements in WSJF order, keeping each team's committed load near capacity. Show a table: feature, team, iteration, load %.
4. After a yes, call `place_on_program_board` with `pi_id`, `item_id`, `team_id`, `iteration_id`, and `committed_load_pct`.
5. Check cross-team dependencies with `list_art_dependencies` and flag any placed after the item that depends on them.

## Step 4: Objectives and risks

- `list_pi_objectives`, then `create_pi_objective` with `pi_id`, `team_id`, `description`, `is_committed`, and `planned_business_value` (1 to 10).
- `list_roam_risks`, then `create_roam_risk` with `pi_id`, `description`, `status` (resolved, owned, accepted, mitigated), and `owner_id`. Update with `update_roam_risk`.

## Step 5: Confidence vote and lock

- `cast_confidence_vote` records the user's own fist-of-five vote (1 to 5). Never vote on someone's behalf.
- `get_confidence_vote_summary` shows the average per round and team.
- `transition_program_increment` with `action="lock"` freezes the plan and cannot be undone. Do it only when the user explicitly asks and their permissions allow it.

## After the PI

- Inspect and Adapt: `create_inspect_adapt_session`, `add_improvement_item`, and `get_inspect_adapt_session` for predictability.
- Flow: `get_flow_metrics` with `art_id`.
- Record actual business value with `update_pi_objective`.

---

## Rules

- Show exactly what you will create or change, then wait for a clear yes before every write tool call.
- Never call a delete, archive, remove, or cancel tool unless the user asks for that exact change.
- A `403` that names a scope means the user did not grant it. Tell them the scope to approve when they reconnect (for example `mcp:safe.write`), then stop. Do not work around it with other tools.
- Use ids returned by the tools. Never guess an id.
