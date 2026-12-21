---
description: Go or no-go check for an Orangescrum release, with every blocker listed
argument-hint: "<release number or name>"
---

Check whether the release named in the command arguments at the end of this prompt can ship, using the `orangescrum:release-readiness-check` skill.

If no release is named, call `list_releases` and ask which one. Give a clear **Ready** or **Not ready** verdict, the checks table, and the blockers in the order to clear them. Read only: offer next steps (release notes, ticking checklist items, moving the release to Ready) but do nothing until the user confirms.
