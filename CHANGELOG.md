# Changelog

All notable changes to the packaged plugins and manifests in this repository. The MCP server itself is versioned and deployed separately.

## 1.1.1 (2026-12-21)

Plugin-only release, so Anthropic's plugin directory accepts the Claude plugin. The MCP server and its registry entry (`server.json`) stay at 1.1.0.

### Changed

* Files in `claude-plugin/` no longer contain the words the directory's automatic policy check refuses: install steps, shell commands, package manager names, `$ARGUMENTS` and other variables, settings and credential file names, hook names, Claude Code options, character codes, and web addresses outside the manifest's link fields.
  * The plugin README and `skills/README.md` no longer have install steps or links; install steps are only in the top-level [README](README.md#claude-plugin).
  * Commands read their arguments from the text Claude Code appends to the prompt instead of `$ARGUMENTS`.
  * `/orangescrum:connect` describes the sign-in without naming slash commands or settings pages.
  * `link-git-work` describes what to read from the repository in plain words instead of listing commands.
* `claude-plugin/.claude-plugin/plugin.json` no longer sets `mcpServers`, `skills`, `commands`, or `agents`. Claude Code loads `.mcp.json`, `skills/`, `commands/`, and `agents/` from the plugin folder by default. The listing fields (homepage, documentation, support, privacy, terms, icon) stay.
* Agents list Orangescrum tools only by their plugin-scoped names (`mcp__plugin_orangescrum_orangescrum__<tool>`). If you added the same server by hand under another name, Claude Code hides the plugin's copy and the agents can't reach it; remove the hand-added server to use the agents.
* `npm run validate` fails on any of those words in `claude-plugin/`, on component keys in the Claude manifest, and on agent tools without the plugin scope. `server.json` may now be behind the plugin version, never ahead.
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
