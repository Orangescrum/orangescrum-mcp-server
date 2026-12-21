# Publishing

This runbook is for maintainers. It covers two things:

* the official [MCP Registry](https://registry.modelcontextprotocol.io): the one-time namespace setup and every later release of `server.json`
* the [Claude plugin](#claude-plugin-releases-and-the-anthropic-plugin-directory): releasing a new version and submitting it to Anthropic's plugin directory

The registry stores metadata only. It never hosts or proxies the server; clients read `server.json` from the registry and connect straight to `https://mcp.orangescrum.com/mcp/partner`.

## How the namespace is proven

The server is named `com.orangescrum/orangescrum-mcp-server`. A `com.orangescrum/*` name is granted to whoever proves control of the `orangescrum.com` domain, through either:

| Method | Proof | Notes |
| --- | --- | --- |
| **DNS** (recommended) | A TXT record on the `orangescrum.com` apex | Works from CI; no web server change |
| HTTP | A file at `https://orangescrum.com/.well-known/mcp-registry-auth` | Needs a deploy on the main website |

The TXT record must sit on the apex (`orangescrum.com`), not on a subdomain such as `_mcp.orangescrum.com`. It can live alongside the existing SPF record; a domain can have several TXT records.

## One-time setup

1. **Generate a key pair** (OpenSSL 3 or later):

   ```bash
   openssl genpkey -algorithm Ed25519 -out key.pem
   PUBLIC_KEY="$(openssl pkey -in key.pem -pubout -outform DER | tail -c 32 | base64)"
   echo "orangescrum.com. IN TXT \"v=MCPv1; k=ed25519; p=${PUBLIC_KEY}\""
   ```

2. **Add the TXT record** printed above to the `orangescrum.com` apex in DNS. Check it with:

   ```bash
   dig +short TXT orangescrum.com
   ```

3. **Store the private key** in the team password manager, in hex form (the form `mcp-publisher login` takes):

   ```bash
   openssl pkey -in key.pem -noout -text | grep -A3 "priv:" | tail -n +2 | tr -d ' :\n'
   ```

   Then delete `key.pem` from your machine. `.gitignore` blocks it from being committed.

## Before every release

1. The endpoint in `server.json` must be **publicly reachable**. Without a token it should answer `401` with a `WWW-Authenticate: Bearer` header:

   ```bash
   curl -i -X POST https://mcp.orangescrum.com/mcp/partner \
     -H 'Content-Type: application/json' \
     -d '{"jsonrpc":"2.0","method":"ping","id":1}'
   ```

2. Bump `version` in `server.json`. The registry rejects a version it has already seen. The plugin manifests share one version (`package.json`, `plugin.json`, `claude-plugin/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.cursor-plugin/plugin.json`, `gemini-extension.json`), and `npm run validate` fails if they differ. `server.json` matches them on a server release; a plugin-only release (such as 1.1.1) may move the plugins ahead of it, but `server.json` is never ahead.
3. If the server added, renamed, or removed tools, export its tool list and run `node scripts/update-tools.mjs <export.json>` to rebuild `scripts/tools.json`, then update the counts in the README module table.
4. Run `npm run validate` and `npm test`, then `mcp-publisher validate server.json` for the registry's own checks.

## Publish

Publish from a workstation:

```bash
# Install the publisher (macOS/Linux)
brew install mcp-publisher   # or download from github.com/modelcontextprotocol/registry/releases

mcp-publisher login dns --domain orangescrum.com --private-key "<hex private key>"
mcp-publisher publish
```

## Verify

```bash
curl -s "https://registry.modelcontextprotocol.io/v0.1/servers?search=com.orangescrum/orangescrum-mcp-server" | jq
```

The new version should appear with `"isLatest": true`.

## After the first publish

Downstream catalogs read the registry on their own schedule and decide independently whether to list a server.

* **GitHub MCP Registry** (`github.com/mcp`): email partnerships@github.com asking for `com.orangescrum/orangescrum-mcp-server` to be included. Its listing page renders this repository's README, so the repository must be **public** by then.
* **VS Code** and other clients that browse the registry pick the entry up automatically.

## Changing the endpoint later

Each remote URL can belong to only one server name, and old versions stay in the registry. To move to a new URL, publish a new version whose `remotes` lists the new URL (and the old one too, while it still works), then update `.mcp.json`, `mcp.json`, and `gemini-extension.json` in the same pull request. `npm run validate` fails if they disagree.

---

## Claude plugin releases and the Anthropic plugin directory

The Claude plugin lives in its own folder, `claude-plugin/`: `.claude-plugin/plugin.json`, `.mcp.json`, `skills/`, `commands/`, `agents/`, `assets/logo.svg`, a README, and a copy of the license. The marketplace stays at the root (`.claude-plugin/marketplace.json`, `source: ./claude-plugin`), so `/plugin marketplace add Orangescrum/orangescrum-mcp-server` keeps working. Users who added the marketplace get a new version when the `version` in `claude-plugin/.claude-plugin/plugin.json` changes, so raise it with every plugin change.

Keep the folder to what the directory accepts from an organization that isn't Verified: Markdown, JSON, SVG or PNG images, and the license. No scripts, no `package.json`, no `allowed-tools` in commands. `npm run validate` checks this.

The directory's automatic policy check also matches words in every file the plugin ships, including its README and `plugin.json`, and refuses the plugin when it finds one. Keep these out of `claude-plugin/` (`npm run validate` fails on them; the list is `PLUGIN_BANNED` in `scripts/validate.mjs`):

* install steps, shell or download commands, and package manager names (npm, brew, pip, and so on)
* variables such as `$ARGUMENTS`, `$TOKEN`, or `${...}`; commands get their arguments appended by Claude Code instead
* settings, credential, and agent file names (`.mcp.json`, `settings.json`, `CLAUDE.md`), hook names, and Claude Code options (`--allowedTools`)
* HTML character codes, address-like code (`window.top`), links whose target is not a single plain address or path, and web addresses outside the manifest's link fields and the `.mcp.json` server entry
* component keys in `plugin.json` (`mcpServers`, `skills`, `commands`, `agents`, `hooks`); Claude Code loads `.mcp.json`, `skills/`, `commands/`, and `agents/` from the plugin folder by default

Agents name Orangescrum tools by their plugin-scoped name only, `mcp__plugin_orangescrum_orangescrum__<tool>`. Install steps belong in the top-level README, which the directory doesn't scan as part of the plugin.

### Before every plugin release

1. Raise the version in every manifest (see [Before every release](#before-every-release)) and add an entry to [CHANGELOG.md](../CHANGELOG.md).
2. Run the checks:

   ```bash
   npm test
   npm run validate
   claude plugin validate . --strict
   claude plugin validate claude-plugin --strict
   ```

   `claude plugin validate` comes with Claude Code. `--strict` fails on warnings too, and its "plugin directory checks" are a subset of what the directory runs.
3. Load the plugin from your checkout and check that it starts with no errors:

   ```bash
   claude --plugin-dir . --debug-file /tmp/orangescrum-plugin.log
   ```

   In the session, `/help` should list the nine `/orangescrum:` commands, and `/agents` the three `orangescrum:` agents. The log should say `Loaded 9 commands`, `Loaded 18 skills`, and one `Loaded agent` line per agent, with no plugin errors.
4. Test on each surface users will use: run `/orangescrum:connect` in Claude Code, and install the plugin from the marketplace in Claude Cowork or Claude Desktop. Sign in with a test workspace and run at least `/orangescrum:my-tasks`, `/orangescrum:create-task`, and `/orangescrum:release-check`.
5. Merge to `main`. Users pick the version up with `/plugin marketplace update orangescrum`.

### Submit to the Anthropic plugin directory

The directory lists plugins in Claude Code, Cowork, and Claude chat. Submitting needs a paid Claude plan; on Team and Enterprise plans an Owner submits.

1. **Submit the server as a connector first (recommended).** In the portal, submit `https://mcp.orangescrum.com/mcp/partner` as an **MCP connector**. The plugin's `.mcp.json` points at the same URL, so users see one set of tools. Connector review checks that every tool has a `title` and the right `readOnlyHint` or `destructiveHint`, that read and write tools are separate, and that descriptions match behavior. Those are server-side changes in the backend repository. Reviewers ask for test access to an OAuth server: prepare a test workspace and account.
2. **Check the listing fields.** The portal reads them from `claude-plugin/.claude-plugin/plugin.json` and `claude-plugin/README.md`: `name`, `displayName`, `description`, `version`, `author`, `license`, `icon` (`assets/logo.svg`), `documentationUrl`, `supportUrl`, `privacyPolicyUrl`, and `termsOfServiceUrl`. Change them in those files, not in the portal.
3. **Open the portal** at <https://claude.ai/directory/manage>, select **Submit new**, and choose **Plugin bundle**.
4. **Source:** enter the repository `Orangescrum/orangescrum-mcp-server`, under **Plugin in a subfolder or on another branch?** set the path to `claude-plugin`, and pick the branch or tag. Select **Validate**, fix anything it blocks, push, and select **Re-validate**. The repository must be public before the listing is published.
5. **Data handling:** the plugin reads Orangescrum data through the connector only, sends nothing to other services, stores nothing itself, and is not meant for people under 18.
6. **Compliance:** give a contact email (for example the support address) and accept the four acknowledgements.
7. **Review and submit:** choose how new versions reach the directory (the GitHub push webhook is the default) and whether passing versions publish automatically. Select **Submit for review**.

Every version gets automated validation and a security scan, and a person reviews a new listing before it goes live. Review time is not fixed; follow the status in the portal. If a decision is wrong, use **Appeal this decision** on the plugin page.

For the current rules, see Anthropic's [plugin submission guide](https://claude.com/docs/plugins/submit) and [pre-submission checklist](https://claude.com/docs/plugins/pre-submission-checklist).

### Directory rules this repository already meets

* `claude-plugin/.claude-plugin/plugin.json` exists, the name is lowercase with no reserved words, and `description`, `author`, `version`, and `license` are set. A `LICENSE` file is in `claude-plugin/` and at the root.
* The README is far over the 40-word minimum and says what the plugin runs and sends ([How the plugin behaves](../README.md#how-the-plugin-behaves)).
* `.mcp.json` uses `type: "http"` and an `https://` URL. There are no local servers, bundles, hooks, scripts, or secrets.
* Files are text or SVG, each well under 256 KiB.
