---
name: release-notes
description: "Write release notes for an Orangescrum release from its real items: generate the server draft (new features, improvements, fixed issues), rewrite it for the audience (customers, internal, changelog), and save it back to the release. Use when the user asks to 'write release notes', 'draft the changelog for 4.2.1', 'what is in this release', or 'update the release notes'."
---

# Release Notes

## Overview

Release notes come from the release's linked items, so they list only what really ships. The server can generate a draft; this skill checks it, polishes it, and saves it only after the user approves.

---

## Workflow

### Step 1: Find the release

Call `list_releases` with `search` set to the release number or name (add `project_id` if known). Call `get_release` for its version, type, status, and planned date.

### Step 2: Read what exists

- `get_release_notes`: the current notes, and `is_manual_override` (true when someone wrote them by hand).
- `list_release_items` with the `release_id`, paging until done: the items that ship.

If the release has no items, stop and say so: notes would be empty.

### Step 3: Draft

- If there are no notes yet, call `generate_release_notes` with the `release_id` after the user agrees. It groups items into New Features (epics, features), Improvements (stories, tasks), and Fixed Issues (defects).
- If notes were written by hand, `generate_release_notes` refuses unless `confirm=true`. Do not overwrite hand-written notes without an explicit yes. Instead, draft your own version from the items and show both.

### Step 4: Polish for the audience

Ask who reads it, then rewrite:
- **Customers**: plain benefits, no internal ids, group by feature area, call out anything they must do.
- **Internal**: keep task and BUG numbers, owners, and known issues.
- **Changelog**: Keep a Changelog style sections (Added, Changed, Fixed).

Check every line against an item from Step 2. Never add something that is not in the release.

### Step 5: Save, after a yes

Show the final Markdown, then call `update_release_notes` with `release_id` and `content`. This marks the notes as hand-written.

---

## Rules

- Show exactly what you will create or change, then wait for a clear yes before every write tool call.
- Never call a delete, archive, remove, or cancel tool unless the user asks for that exact change.
- A `403` that names a scope means the user did not grant it. Tell them the scope to approve when they reconnect (for example `mcp:releases.write`), then stop. Do not work around it with other tools.
- Use ids returned by the tools. Never guess an id.
