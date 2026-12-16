---
name: work-item-checklists
description: "Work with checklists on Orangescrum work items (tasks, stories, defects): show a task's checklist and what is left, add a checklist from a template, add or tick items, and check required groups before closing. Use when the user says 'show the checklist on task 42', 'add the Definition of Done checklist', 'tick off code review', 'what checklist items are left', or 'is this task ready to close'."
---

# Work Item Checklists

## Overview

Checklists keep definitions of done and review steps on the work item itself. This skill reads them and changes them only with the user's approval. Catalogue setup (company-wide groups and templates) is admin work; this skill only reads the catalogue.

---

## Workflow

### Step 1: Find the work item

Use `get_task` (or `search_tasks`) to get the numeric id. Checklist tools take `work_item_type` and `work_item_id`. `work_item_type` is one of `epic`, `feature`, `story`, `task`, `defect`, `test_scenario`, `test_case`, `test_defect`, `project`, or `program`; use the one that matches the item.

### Step 2: Read the checklist

Call `get_work_item_checklist`. Present each group with its items, ticked or not, and the completion per group:

```md
### Definition of Done (3/5)
- [x] Code reviewed
- [x] Unit tests added
- [x] Docs updated
- [ ] QA verified
- [ ] Product sign-off
```

Admins can call `get_checklist_config` to see which groups are required for each work item type. A required group left open usually blocks closing the item.

### Step 3: Add a checklist, after a yes

- From a template: `list_checklist_templates`, then `add_checklist_group_from_template` with `template_id`.
- From a catalogue group: `list_checklist_groups`, then `add_checklist_group` with `source_group_id`.
- A one-off group: `create_custom_checklist_group` with `name` (only when the company allows custom groups).

### Step 4: Change items, after a yes

- Add: `add_checklist_item` with `work_item_group_id` (from Step 2) and `label`.
- Tick or untick: `complete_checklist_item` with `item_id` and `is_completed`.
- Rename: `update_checklist_item` with `item_id` and `label`.

Tick an item only when the user says that step is really done.

---

## Rules

- Show exactly what you will create or change, then wait for a clear yes before every write tool call.
- Never call a delete, archive, remove, or cancel tool unless the user asks for that exact change.
- A `403` that names a scope means the user did not grant it. Tell them the scope to approve when they reconnect (for example `mcp:checklists.write`), then stop. Do not work around it with other tools.
- Use ids returned by the tools. Never guess an id.
- Removing an item or group (`delete_checklist_item`, `delete_work_item_checklist_group`) loses its history. Do it only when the user asks for that exact item or group.
