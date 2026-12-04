---
description: Go or no-go check for an Orangescrum release, with every blocker listed
argument-hint: "<release number or name>"
allowed-tools: mcp__plugin_orangescrum_orangescrum__list_releases, mcp__plugin_orangescrum_orangescrum__get_release, mcp__plugin_orangescrum_orangescrum__get_release_readiness, mcp__plugin_orangescrum_orangescrum__get_release_approval_chain, mcp__plugin_orangescrum_orangescrum__list_release_dependencies, mcp__plugin_orangescrum_orangescrum__list_release_checklist, mcp__plugin_orangescrum_orangescrum__check_release_blackout, mcp__orangescrum__list_releases, mcp__orangescrum__get_release, mcp__orangescrum__get_release_readiness, mcp__orangescrum__get_release_approval_chain, mcp__orangescrum__list_release_dependencies, mcp__orangescrum__list_release_checklist, mcp__orangescrum__check_release_blackout, mcp__claude_ai_Orangescrum__list_releases, mcp__claude_ai_Orangescrum__get_release, mcp__claude_ai_Orangescrum__get_release_readiness, mcp__claude_ai_Orangescrum__get_release_approval_chain, mcp__claude_ai_Orangescrum__list_release_dependencies, mcp__claude_ai_Orangescrum__list_release_checklist, mcp__claude_ai_Orangescrum__check_release_blackout
---

Check whether this release can ship, using the `orangescrum:release-readiness-check` skill: $ARGUMENTS

If no release is named, call `list_releases` and ask which one. Give a clear **Ready** or **Not ready** verdict, the checks table, and the blockers in the order to clear them. Read only: offer next steps (release notes, ticking checklist items, moving the release to Ready) but do nothing until the user confirms.
