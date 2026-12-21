#!/usr/bin/env node
// Validates the repository's manifests, registry entry, skills, commands, and agents.
// Usage: node scripts/validate.mjs [repo-root]
// Exits 1 and prints every problem found; prints a summary and exits 0 otherwise.

import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SERVER_NAME = /^[a-zA-Z0-9.-]+\/[a-zA-Z0-9._-]+$/;
const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// Long dashes are not used anywhere in this repository's content.
const DASHES = /[\u2013\u2014]/;
// Tool names start with one of these verbs; anything else in backticks is
// treated as an ordinary identifier, not a tool reference.
const TOOL_VERBS = [
  'add', 'apply', 'approve', 'archive', 'assign', 'attach', 'cancel', 'cast', 'check', 'clock',
  'close', 'compare', 'complete', 'create', 'deactivate', 'delete', 'detach', 'export', 'generate',
  'get', 'launch', 'link', 'list', 'override', 'place', 'preview', 'recompute', 'record', 'reject',
  'remove', 'rename', 'reorder', 'rerun', 'restore', 'revoke', 'search', 'set', 'start',
  'transition', 'unassign', 'unlink', 'update',
];
const TOOL_REF = new RegExp(`\\b((?:${TOOL_VERBS.join('|')})_[a-z0-9_]+)\\b`, 'g');
// Every Orangescrum MCP URL in the docs must be the registry endpoint, except
// the older hostname, which stays documented while existing clients move.
const MCP_URL = /https:\/\/[a-z0-9.-]*orangescrum\.com\/mcp\/[a-z-]+/g;
const LEGACY_ENDPOINTS = new Set(['https://v4-api.orangescrum.com/mcp/partner']);
// Plugin agents name Orangescrum tools by their plugin-scoped name,
// mcp__plugin_<plugin>_<server>__<tool>. The plugin directory flags any other
// prefix (a hand-added server or a claude.ai connector) as Claude Code only
// and missing the plugin scope.
const MCP_TOOL_PREFIXES = ['mcp__plugin_orangescrum_orangescrum__'];
// Built-in Claude Code tools an agent may be given. Anything else must be an
// Orangescrum MCP tool.
const BUILTIN_TOOLS = new Set(['Read', 'Glob', 'Grep', 'Bash', 'Edit', 'Write', 'WebFetch', 'WebSearch', 'TodoWrite']);
const AGENT_MODELS = new Set(['inherit', 'sonnet', 'opus', 'haiku', 'fable']);
// Frontmatter fields Claude Code ignores on plugin agents, for security reasons.
const AGENT_IGNORED_FIELDS = ['permissionMode', 'hooks', 'mcpServers', 'initialPrompt'];
// Slash commands the plugin promises in the README.
const REQUIRED_COMMANDS = [
  'connect', 'create-task', 'file-defect', 'log-time', 'my-tasks',
  'release-check', 'sprint-status', 'standup', 'status-report',
];
// Verbs whose tools remove or undo data. Agents never get them.
const DESTRUCTIVE_VERB = /^(delete|archive|remove|cancel|unlink|revoke|detach|deactivate)_/;
// The Claude plugin lives in its own folder so the plugin directory scans only
// what the plugin ships. Files the directory accepts from any organization:
// Markdown, JSON, SVG, and the license. No scripts, no package files.
const PLUGIN_DIR = 'claude-plugin';
const PLUGIN_FILE = /\.(md|json|svg)$|^LICENSE$/;
const PLUGIN_REFUSED = /^(package(-lock)?\.json|CLAUDE\.md|AGENTS\.md|hooks\.json)$/i;
const TEXT_EXT = /\.(md|json|ya?ml|mjs|js|svg|txt)$|^(CODEOWNERS|LICENSE|\.gitignore)$/;
// The plugin directory's automatic policy check matches words in every file
// the plugin ships, so the plugin folder must not contain install steps, shell
// or download commands, package manager names, variables, settings or
// credential file names, hook names, Claude Code options, character codes, or
// address-like code. Install steps live in the top-level README only.
export const PLUGIN_BANNED = [
  [/\b(npm|npx|pnpm|yarn|brew|pip3?|pipx|uv|apt(-get)?|choco|winget|cargo|gem|docker|sudo|curl|wget)\b/i, 'package manager or download command'],
  [/\binstall(s|ed|ing|ation)?\b|\buninstall\b/i, 'install step'],
  [/(^|\s)\/(plugin|mcp|hooks|permissions|config)\b/, 'Claude Code built-in command'],
  [/\bclaude\s+(mcp|plugin|--?\w)/i, 'Claude Code command line'],
  [/\$[A-Za-z_{(]/, 'variable such as $NAME or ${...}'],
  [/\buser_config\b/, 'user_config reference'],
  [/(^|[^\w/])\.mcp\.json\b|\bsettings(\.local)?\.json\b|\bhooks\.json\b|\bCLAUDE\.md\b|\bAGENTS\.md\b|\.env\b|\bcredentials?\.json\b/i, 'settings, credential, or agent file name'],
  [/\b(SessionStart|SessionEnd|PreToolUse|PostToolUse|PostToolUseFailure|UserPromptSubmit|SubagentStart|SubagentStop|PreCompact|PostCompact|PermissionRequest)\b|\bhooks?\b/i, 'hook name'],
  [/(^|\s)--[a-z][a-z-]+/i, 'command line option'],
  [/\b(git|bash|sh|zsh|powershell)\s+[a-z-]+/i, 'shell command'],
  [/```(ba|z)?sh\b|```(shell|console|powershell)\b/i, 'shell code block'],
  [/&(#\d+|#x[0-9a-f]+|[a-z]+);/i, 'HTML character code'],
  [/\b(window|document|globalThis|location)\.[a-z]/i, 'address-like code'],
  [/\b(token|secret|api[ _-]?key|password file|credentials)\b/i, 'credential word'],
  [/\]\([^)]*\s[^)]*\)|\]\[[^\]]*\]|<https?:\/\//, 'link that is not a plain [text](target)'],
];
// Web addresses are allowed in the plugin folder only where Claude Code or the
// directory needs them: the manifest's link fields, the MCP server entry, and
// the SVG namespace.
const PLUGIN_URL_FIELDS = new Set(['homepage', 'repository', 'documentationUrl', 'supportUrl', 'privacyPolicyUrl', 'termsOfServiceUrl', 'url']);
const PLUGIN_MANIFEST_KEYS_REFUSED = ['mcpServers', 'skills', 'commands', 'agents', 'hooks', 'outputStyles', 'lspServers', 'userConfig', 'settings', 'channels'];

export function validate(root) {
  const errors = [];
  const inPlugin = (p) => `${PLUGIN_DIR}/${p}`;
  const pluginRoot = join(root, PLUGIN_DIR);
  const fail = (file, msg) => errors.push(`${file}: ${msg}`);

  const readJson = (file) => {
    const path = join(root, file);
    if (!existsSync(path)) {
      fail(file, 'missing');
      return null;
    }
    try {
      return JSON.parse(readFileSync(path, 'utf8'));
    } catch (e) {
      fail(file, `invalid JSON (${e.message})`);
      return null;
    }
  };

  const server = readJson('server.json');
  const dotMcp = readJson(inPlugin('.mcp.json'));
  const mcp = readJson('mcp.json');
  const plugin = readJson('plugin.json');
  const gemini = readJson('gemini-extension.json');
  const claudePlugin = readJson(inPlugin('.claude-plugin/plugin.json'));
  const marketplace = readJson('.claude-plugin/marketplace.json');
  const cursorPlugin = readJson('.cursor-plugin/plugin.json');
  const toolList = readJson('scripts/tools.json');

  // server.json: the rules the MCP Registry enforces on publish.
  let endpoint = null;
  if (server) {
    if (!SERVER_NAME.test(server.name ?? '')) fail('server.json', 'name must look like com.example/server-name');
    if (!server.name?.startsWith('com.orangescrum/')) fail('server.json', 'name must use the com.orangescrum namespace');
    if (!server.description || server.description.length > 100) fail('server.json', 'description is required and at most 100 characters');
    if (server.title && server.title.length > 100) fail('server.json', 'title is at most 100 characters');
    if (!SEMVER.test(server.version ?? '')) fail('server.json', 'version must be semantic, e.g. 1.0.0');
    const remotes = server.remotes ?? [];
    if (remotes.length === 0) fail('server.json', 'at least one remote is required');
    for (const r of remotes) {
      if (!['streamable-http', 'sse'].includes(r.type)) fail('server.json', `unknown remote type "${r.type}"`);
      if (!/^https:\/\//.test(r.url ?? '')) fail('server.json', `remote url must be https: ${r.url}`);
    }
    endpoint = remotes.find((r) => r.type === 'streamable-http')?.url ?? null;
    if (!endpoint) fail('server.json', 'a streamable-http remote is required');
  }

  // Every client manifest must point at the registry endpoint.
  const sameEndpoint = (file, url) => {
    if (endpoint && url !== endpoint) fail(file, `endpoint ${url} does not match server.json ${endpoint}`);
  };
  if (dotMcp) {
    const s = dotMcp.mcpServers?.orangescrum;
    const f = inPlugin('.mcp.json');
    if (!s) fail(f, 'mcpServers.orangescrum is missing');
    else {
      if (s.type !== 'http') fail(f, 'type must be "http" (client vocabulary)');
      sameEndpoint(f, s.url);
    }
  }
  if (mcp) {
    const s = mcp.mcpServers?.orangescrum;
    if (!s) fail('mcp.json', 'mcpServers.orangescrum is missing');
    else {
      if (s.type !== 'streamable-http') fail('mcp.json', 'type must be "streamable-http" (Agent Plugins vocabulary)');
      sameEndpoint('mcp.json', s.url);
    }
  }
  if (gemini) {
    const servers = Object.values(gemini.mcpServers ?? {});
    if (servers.length !== 1) fail('gemini-extension.json', 'exactly one MCP server is expected');
    for (const s of servers) sameEndpoint('gemini-extension.json', s.httpUrl);
  }

  // Plugin names and versions stay aligned across formats.
  const named = [
    ['plugin.json', plugin?.name],
    [inPlugin('.claude-plugin/plugin.json'), claudePlugin?.name],
    ['.cursor-plugin/plugin.json', cursorPlugin?.name],
    ['.claude-plugin/marketplace.json', marketplace?.plugins?.[0]?.name],
  ];
  for (const [file, name] of named) {
    if (name !== undefined && name !== 'orangescrum') fail(file, `plugin name must be "orangescrum", got "${name}"`);
  }
  const pkg = readJson('package.json');
  const versioned = [
    ['plugin.json', plugin?.version],
    ['package.json', pkg?.version],
    [inPlugin('.claude-plugin/plugin.json'), claudePlugin?.version],
    ['.cursor-plugin/plugin.json', cursorPlugin?.version],
    ['.claude-plugin/marketplace.json', marketplace?.plugins?.[0]?.version],
    ['.claude-plugin/marketplace.json (metadata.version)', marketplace?.metadata?.version],
    ['gemini-extension.json', gemini?.version],
  ];
  const baseVersion = plugin?.version;
  // The registry entry follows the server, which ships separately, so a
  // plugin-only release may be ahead of it but never behind.
  if (server?.version && baseVersion && compareSemver(server.version, baseVersion) > 0) {
    fail('server.json', `version ${server.version} is ahead of plugin.json ${baseVersion}`);
  }
  for (const [file, version] of versioned) {
    if (version === undefined) {
      fail(file, 'version is missing');
      continue;
    }
    if (!SEMVER.test(version)) fail(file, `version "${version}" is not semantic`);
    if (baseVersion && version !== baseVersion) fail(file, `version ${version} differs from plugin.json ${baseVersion}`);
  }
  // The Claude manifest's paths are relative to the plugin folder; Cursor's to
  // the repository root, so Cursor reads the same skills and server entry.
  // The Claude manifest names no component paths at all: Claude Code loads
  // skills/, commands/, agents/, and .mcp.json from the plugin root by default,
  // and the plugin directory flags those keys as settings or agents text.
  if (cursorPlugin) {
    const base = `./${PLUGIN_DIR}/`;
    if (cursorPlugin.mcpServers !== `${base}.mcp.json`) fail('.cursor-plugin/plugin.json', `mcpServers must be "${base}.mcp.json"`);
    if (cursorPlugin.skills !== `${base}skills/`) fail('.cursor-plugin/plugin.json', `skills must be "${base}skills/"`);
  }
  if (cursorPlugin?.logo && !existsSync(join(root, cursorPlugin.logo))) fail('.cursor-plugin/plugin.json', `logo ${cursorPlugin.logo} not found`);

  // Claude Code plugin manifest: the fields the plugin directory reads, and
  // component paths that start with ./ and exist.
  const agentFiles = listFiles(join(pluginRoot, 'agents'), '.md');
  const commandFiles = listFiles(join(pluginRoot, 'commands'), '.md');
  if (claudePlugin) {
    const f = inPlugin('.claude-plugin/plugin.json');
    for (const key of ['description', 'homepage', 'repository', 'license']) {
      if (typeof claudePlugin[key] !== 'string' || !claudePlugin[key]) fail(f, `${key} must be a non-empty string`);
    }
    if (!claudePlugin.author?.name) fail(f, 'author.name is required');
    if (!Array.isArray(claudePlugin.keywords) || claudePlugin.keywords.length === 0) fail(f, 'keywords must be a non-empty list');
    for (const key of ['homepage', 'repository', 'documentationUrl', 'supportUrl', 'privacyPolicyUrl', 'termsOfServiceUrl']) {
      if (claudePlugin[key] !== undefined && !/^https:\/\//.test(claudePlugin[key])) fail(f, `${key} must be an https URL`);
    }
    if (!claudePlugin.privacyPolicyUrl) fail(f, 'privacyPolicyUrl is required for a plugin that uses a remote MCP server');
    const icon = claudePlugin.icon;
    if (icon !== undefined) {
      if (typeof icon !== 'string' || !icon.startsWith('./')) fail(f, `icon ${JSON.stringify(icon)} must start with ./`);
      else if (!existsSync(join(pluginRoot, icon))) fail(f, `icon ${icon} does not exist`);
    }
    for (const key of PLUGIN_MANIFEST_KEYS_REFUSED) {
      if (claudePlugin[key] !== undefined) fail(f, `${key} must not be set; Claude Code finds components in the default folders, and the plugin directory flags this key`);
    }
  }
  for (const dir of ['skills', 'commands', 'agents', '.mcp.json']) {
    if (!existsSync(join(pluginRoot, dir))) fail(inPlugin(dir), 'missing (Claude Code loads it from this default location)');
  }
  if (marketplace) {
    const entry = marketplace.plugins?.[0];
    if (!marketplace.owner?.name) fail('.claude-plugin/marketplace.json', 'owner.name is required');
    if (entry && entry.source !== `./${PLUGIN_DIR}`) fail('.claude-plugin/marketplace.json', `plugins[0].source must be "./${PLUGIN_DIR}"`);
    if (entry && claudePlugin && entry.description === undefined) fail('.claude-plugin/marketplace.json', 'plugins[0].description is required');
  }

  // Skills: frontmatter, and only tools the server really exposes.
  const knownTools = new Set(toolList?.tools ?? []);
  if (toolList && toolList.count !== knownTools.size) fail('scripts/tools.json', `count ${toolList.count} does not match ${knownTools.size} listed tools`);
  const skillsDir = join(pluginRoot, 'skills');
  const skillDirs = existsSync(skillsDir)
    ? readdirSync(skillsDir).filter((d) => statSync(join(skillsDir, d)).isDirectory())
    : [];
  if (skillDirs.length === 0) fail(inPlugin('skills/'), 'no skills found');
  for (const dir of skillDirs) {
    const file = inPlugin(`skills/${dir}/SKILL.md`);
    const path = join(root, file);
    if (!existsSync(path)) {
      fail(file, 'missing');
      continue;
    }
    const text = readFileSync(path, 'utf8');
    const fm = parseFrontmatter(text);
    if (!fm) {
      fail(file, 'frontmatter is missing');
      continue;
    }
    const { name, description } = fm;
    if (name !== dir) fail(file, `name "${name}" must match its directory "${dir}"`);
    if (!SKILL_NAME.test(name ?? '')) fail(file, 'name must be lowercase words joined by hyphens');
    if (!description) fail(file, 'description is required');
    else if (description.length > 1024) fail(file, 'description is at most 1024 characters');
  }
  const argumentNames = new Set(toolList?.argumentNames ?? []);
  const destructiveTools = new Set(toolList?.destructive ?? []);
  const componentFiles = ['skills', 'commands', 'agents']
    .flatMap((dir) => walk(join(pluginRoot, dir)))
    .map((p) => relative(root, p))
    .filter((p) => p.endsWith('.md'));
  for (const file of componentFiles) {
    const text = readFileSync(join(root, file), 'utf8');
    for (const [, tool] of text.matchAll(TOOL_REF)) {
      if (!knownTools.has(tool) && !argumentNames.has(tool)) fail(file, `references unknown tool "${tool}"`);
    }
  }

  // Resolves one allowed-tools or tools entry; returns the MCP tool name or null.
  const checkToolEntry = (file, entry) => {
    if (BUILTIN_TOOLS.has(entry)) return null;
    const prefix = MCP_TOOL_PREFIXES.find((p) => entry.startsWith(p));
    if (!prefix) {
      fail(file, `tool "${entry}" is neither a built-in tool nor an Orangescrum MCP tool`);
      return null;
    }
    const tool = entry.slice(prefix.length);
    if (!knownTools.has(tool)) fail(file, `tool "${entry}" is not a tool the server exposes`);
    return tool;
  };

  // Commands: frontmatter, and no pre-approved tools. The plugin directory
  // accepts allowed-tools only from Verified organizations, so every command
  // asks before each tool call.
  for (const name of REQUIRED_COMMANDS) {
    if (!commandFiles.includes(`${name}.md`)) fail(inPlugin(`commands/${name}.md`), 'missing (required slash command)');
  }
  for (const base of commandFiles) {
    const file = inPlugin(`commands/${base}`);
    const text = readFileSync(join(root, file), 'utf8');
    const fm = parseFrontmatter(text);
    if (!fm) {
      fail(file, 'frontmatter is missing');
      continue;
    }
    if (!SKILL_NAME.test(base.replace(/\.md$/, ''))) fail(file, 'file name must be lowercase words joined by hyphens');
    if (typeof fm.description !== 'string' || !fm.description) fail(file, 'description is required');
    if (fm.name !== undefined) fail(file, 'name is not a command field; the file name is the command name');
    if (fm['allowed-tools'] !== undefined || fm.allowedTools !== undefined) {
      fail(file, 'allowed-tools is refused by the plugin directory for unverified organizations; remove it');
    }
  }

  // Agents: frontmatter Claude Code accepts for plugin agents, and tool lists
  // with no destructive tools.
  for (const base of agentFiles) {
    const file = inPlugin(`agents/${base}`);
    const fm = parseFrontmatter(readFileSync(join(root, file), 'utf8'));
    if (!fm) {
      fail(file, 'frontmatter is missing');
      continue;
    }
    if (fm.name !== base.replace(/\.md$/, '')) fail(file, `name "${fm.name}" must match the file name`);
    if (!SKILL_NAME.test(fm.name ?? '')) fail(file, 'name must be lowercase words joined by hyphens');
    if (typeof fm.description !== 'string' || !fm.description) fail(file, 'description is required');
    if (fm.model !== undefined && !AGENT_MODELS.has(fm.model)) fail(file, `model "${fm.model}" is not one of ${[...AGENT_MODELS].join(', ')}`);
    for (const key of AGENT_IGNORED_FIELDS) {
      if (fm[key] !== undefined) fail(file, `${key} is ignored for plugin agents; remove it`);
    }
    const tools = toList(fm.tools);
    if (tools.length === 0) fail(file, 'tools must be listed so the agent does not inherit every tool');
    for (const entry of tools) {
      const tool = checkToolEntry(file, entry);
      if (tool && (destructiveTools.has(tool) || DESTRUCTIVE_VERB.test(tool))) fail(file, `agents may not use the destructive tool ${tool}`);
    }
  }

  // The docs list every skill and command.
  const skillsReadme = existsSync(join(skillsDir, 'README.md')) ? readFileSync(join(skillsDir, 'README.md'), 'utf8') : '';
  for (const dir of skillDirs) {
    if (!skillsReadme.includes(`](${dir}/SKILL.md)`)) fail(inPlugin('skills/README.md'), `skill ${dir} is not in the table`);
  }
  const readme = existsSync(join(root, 'README.md')) ? readFileSync(join(root, 'README.md'), 'utf8') : '';
  for (const base of commandFiles) {
    const command = `/orangescrum:${base.replace(/\.md$/, '')}`;
    if (!readme.includes(command)) fail('README.md', `command ${command} is not documented`);
  }

  // The plugin folder holds only files the plugin directory accepts.
  for (const path of walk(pluginRoot)) {
    const file = relative(root, path);
    const base = file.split('/').pop();
    if (!PLUGIN_FILE.test(base) || PLUGIN_REFUSED.test(base)) fail(file, 'not allowed in the plugin folder (Markdown, JSON, SVG, and LICENSE only)');
    else if (readFileSync(path, 'utf8').startsWith('#!')) fail(file, 'starts with #!, which the plugin directory refuses');
  }
  if (!existsSync(join(pluginRoot, 'README.md'))) fail(inPlugin('README.md'), 'missing');

  // The plugin directory's policy check: no flagged words in any file the
  // plugin ships, and web addresses only where they are needed.
  for (const path of walk(pluginRoot)) {
    const file = relative(root, path);
    const base = file.split('/').pop();
    if (base === 'LICENSE' || !PLUGIN_FILE.test(base)) continue;
    const text = readFileSync(path, 'utf8');
    text.split('\n').forEach((line, i) => {
      for (const [pattern, what] of PLUGIN_BANNED) {
        const m = line.match(pattern);
        if (m) fail(`${file}:${i + 1}`, `contains "${m[0].trim()}" (${what}), which the plugin directory's policy check refuses`);
      }
    });
    if (base.endsWith('.md') || base.endsWith('.svg')) {
      for (const [url] of text.matchAll(/https?:\/\/[^\s"')<>]+/g)) {
        if (base.endsWith('.svg') && url === 'http://www.w3.org/2000/svg') continue;
        fail(file, `contains the web address ${url}; keep addresses in the top-level README or in plugin.json link fields`);
      }
    }
  }
  if (claudePlugin) {
    const f = inPlugin('.claude-plugin/plugin.json');
    const visit = (value, key) => {
      if (typeof value === 'string') {
        if (/https?:\/\//.test(value) && !PLUGIN_URL_FIELDS.has(key)) fail(f, `${key} holds a web address; only link fields may`);
      } else if (value && typeof value === 'object') {
        for (const [k, v] of Object.entries(value)) visit(v, k);
      }
    };
    visit(claudePlugin, '');
  }

  // Content rules and relative links across every text file.
  for (const path of walk(root)) {
    const file = relative(root, path);
    const base = file.split('/').pop();
    if (!TEXT_EXT.test(base)) continue;
    const text = readFileSync(path, 'utf8');
    text.split('\n').forEach((line, i) => {
      if (DASHES.test(line)) fail(`${file}:${i + 1}`, 'contains a long dash; use a comma, colon, or parentheses');
      for (const [url] of line.matchAll(MCP_URL)) {
        if (endpoint && !file.startsWith('scripts/') && url !== endpoint && !LEGACY_ENDPOINTS.has(url)) {
          fail(`${file}:${i + 1}`, `MCP URL ${url} does not match server.json ${endpoint}`);
        }
      }
    });
    if (file.endsWith('.md')) {
      for (const [, target] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
        if (/^(https?:|mailto:|#)/.test(target)) continue;
        const local = target.split('#')[0];
        if (local && !existsSync(resolve(dirname(path), local))) fail(file, `broken link to ${target}`);
      }
    }
  }

  return {
    errors,
    skills: skillDirs.length,
    commands: commandFiles.length,
    agents: agentFiles.length,
    tools: knownTools.size,
    endpoint,
  };
}

function compareSemver(a, b) {
  const pa = a.split(/[.-]/).slice(0, 3).map(Number);
  const pb = b.split(/[.-]/).slice(0, 3).map(Number);
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] - pb[i];
  return 0;
}

// Reads the simple YAML frontmatter used in this repository: `key: value`
// lines (values may be quoted) and `key:` followed by `  - item` lines.
// Returns null when the file has no frontmatter.
export function parseFrontmatter(text) {
  const match = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!match) return null;
  const data = {};
  let listKey = null;
  for (const line of match[1].split('\n')) {
    const item = line.match(/^\s+-\s+(.+)$/);
    if (item && listKey) {
      data[listKey].push(unquote(item[1].trim()));
      continue;
    }
    const pair = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/);
    if (!pair) continue;
    const [, key, value] = pair;
    if (value === '') {
      data[key] = [];
      listKey = key;
    } else {
      data[key] = unquote(value.trim());
      listKey = null;
    }
  }
  return data;
}

function unquote(value) {
  return /^(["']).*\1$/.test(value) ? value.slice(1, -1) : value;
}

// A tools field is a YAML list or a comma-separated string.
function toList(value) {
  if (value === undefined) return [];
  const list = Array.isArray(value) ? value : String(value).split(',');
  return list.map((x) => x.trim()).filter(Boolean);
}

function listFiles(dir, ext) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith(ext) && statSync(join(dir, f)).isFile()).sort();
}

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((entry) => {
    if (entry === '.git' || entry === 'node_modules') return [];
    const path = join(dir, entry);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = resolve(process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), '..'));
  const { errors, skills, commands, agents, tools, endpoint } = validate(root);
  if (errors.length > 0) {
    console.error(`Validation failed with ${errors.length} problem(s):`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  console.log(`OK: ${skills} skills, ${commands} commands, ${agents} agents, ${tools} known tools, endpoint ${endpoint}`);
}
