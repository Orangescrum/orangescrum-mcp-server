# Changelog

All notable changes to the packaged plugins and manifests in this repository. The MCP server itself is versioned and deployed separately.

## Unreleased

### Changed

* `resource-utilization` and `generate-status-report` no longer rank, sort, or color-band named people by utilization or hours, or list top contributors. They report team totals and name people only to answer scheduling questions (who is free, who has a skill).

* The Claude plugin moved to its own folder, `claude-plugin/` (manifest, `.mcp.json`, skills, commands, agents, logo, README, and license), so Anthropic's plugin directory can be pointed at a folder that holds only what it accepts. The marketplace stays at the root and now uses `source: ./claude-plugin`; the Cursor manifest points to the same skills and server entry.
* Commands no longer pre-approve tools (`allowed-tools`), which the plugin directory accepts only from Verified organizations. Claude now asks before each Orangescrum call a command makes, unless you have already allowed that tool.

## 1.1.0 (2026-12-06)

### Added

* **Claude plugin commands:** `/orangescrum:connect`, `/orangescrum:my-tasks`, `/orangescrum:standup`, `/orangescrum:create-task`, `/orangescrum:sprint-status`, `/orangescrum:log-time`, `/orangescrum:file-defect`, `/orangescrum:release-check`, and `/orangescrum:status-report`.
* **Claude plugin agents:** `backlog-groomer`, `qa-test-runner`, and `release-manager`.
* **Skills** for every module: `my-work`, `sprint-planning`, `timelog-entry`, `link-git-work`, `test-run-execution`, `risk-register-review`, `resource-utilization`, `attendance-and-leave`, `knowledge-base-page`, `pi-planning`, `release-notes`, and `work-item-checklists`.
* `scripts/update-tools.mjs` rebuilds `scripts/tools.json` from the server's tool export, including which tools write data.
* A GitHub Actions workflow that runs `npm test` and `npm run validate`.
* README section [Claude plugin](README.md#claude-plugin) and plugin directory steps in [docs/publishing.md](docs/publishing.md).

### Changed

* `.claude-plugin/plugin.json` follows the current Claude Code schema: version, license, keywords, icon, documentation, support, privacy, and terms URLs, and explicit commands and agents paths.
* Every manifest and `package.json` share one version.
* The six existing skills end with the same rules: confirm before each write, no deletes unless asked, and stop on a `403` that names a missing scope.
* `npm run validate` also checks commands, agents, the Claude manifest, and the version in every manifest.

## 1.0.0

* First public release: MCP Registry entry, Agent Plugins, Claude Code, Cursor, and Gemini packaging, and six skills.
