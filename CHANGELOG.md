# Changelog

All notable changes to the packaged plugins and manifests in this repository. The MCP server itself is versioned and deployed separately.

## 1.1.0 (unreleased)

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
