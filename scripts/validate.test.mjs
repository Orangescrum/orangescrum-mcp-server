import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter, validate } from './validate.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// Copies the repository to a temp dir, applies `mutate`, and validates the copy.
function validateCopy(mutate) {
  const dir = mkdtempSync(join(tmpdir(), 'orangescrum-mcp-'));
  try {
    cpSync(ROOT, dir, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)$/.test(src) });
    mutate(dir);
    return validate(dir).errors;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const editJson = (dir, file, fn) => {
  const path = join(dir, file);
  const data = JSON.parse(readFileSync(path, 'utf8'));
  fn(data);
  writeFileSync(path, JSON.stringify(data, null, 2));
};

test('the repository passes validation', () => {
  assert.deepEqual(validate(ROOT).errors, []);
});

test('an endpoint that drifts from server.json is reported', () => {
  const errors = validateCopy((dir) => editJson(dir, '.mcp.json', (d) => {
    d.mcpServers.orangescrum.url = 'https://example.com/mcp';
  }));
  assert.ok(errors.some((e) => e.startsWith('.mcp.json') && e.includes('does not match')));
});

test('a registry description over 100 characters is reported', () => {
  const errors = validateCopy((dir) => editJson(dir, 'server.json', (d) => {
    d.description = 'x'.repeat(101);
  }));
  assert.ok(errors.some((e) => e.startsWith('server.json') && e.includes('description')));
});

test('a name outside the com.orangescrum namespace is reported', () => {
  const errors = validateCopy((dir) => editJson(dir, 'server.json', (d) => {
    d.name = 'io.github.someone/orangescrum';
  }));
  assert.ok(errors.some((e) => e.includes('com.orangescrum namespace')));
});

test('a skill that calls an unknown tool is reported', () => {
  const errors = validateCopy((dir) => {
    const file = join(dir, 'skills/triage-defect/SKILL.md');
    writeFileSync(file, `${readFileSync(file, 'utf8')}\nThen call \`create_bug_ticket\`.\n`);
  });
  assert.ok(errors.some((e) => e.includes('unknown tool "create_bug_ticket"')));
});

test('a skill whose name does not match its directory is reported', () => {
  const errors = validateCopy((dir) => {
    const file = join(dir, 'skills/sprint-dashboard/SKILL.md');
    writeFileSync(file, readFileSync(file, 'utf8').replace('name: sprint-dashboard', 'name: sprint-board'));
  });
  assert.ok(errors.some((e) => e.includes('must match its directory')));
});

test('a long dash in content is reported', () => {
  const errors = validateCopy((dir) => {
    const file = join(dir, 'README.md');
    writeFileSync(file, `${readFileSync(file, 'utf8')}\nOne more line \u2014 with a long dash.\n`);
  });
  assert.ok(errors.some((e) => e.startsWith('README.md:') && e.includes('long dash')));
});

test('a client guide with a stale MCP URL is reported', () => {
  const errors = validateCopy((dir) => {
    const file = join(dir, 'docs/clients/coding-agents.md');
    writeFileSync(file, `${readFileSync(file, 'utf8')}\nUse https://old.orangescrum.com/mcp/partner here.\n`);
  });
  assert.ok(errors.some((e) => e.startsWith('docs/clients/coding-agents.md:') && e.includes('old.orangescrum.com')));
});

test('a broken relative link is reported', () => {
  const errors = validateCopy((dir) => {
    const file = join(dir, 'README.md');
    writeFileSync(file, `${readFileSync(file, 'utf8')}\nSee [the guide](docs/missing.md).\n`);
  });
  assert.ok(errors.some((e) => e.includes('broken link to docs/missing.md')));
});

test('mismatched plugin versions are reported', () => {
  const errors = validateCopy((dir) => editJson(dir, '.cursor-plugin/plugin.json', (d) => {
    d.version = '9.9.9';
  }));
  assert.ok(errors.some((e) => e.startsWith('.cursor-plugin/plugin.json') && e.includes('differs')));
});

const edit = (dir, file, fn) => {
  const path = join(dir, file);
  writeFileSync(path, fn(readFileSync(path, 'utf8')));
};
const PLUGIN = 'mcp__plugin_orangescrum_orangescrum__';
const PREFIXES = [PLUGIN, 'mcp__orangescrum__', 'mcp__claude_ai_Orangescrum__'];

test('the repository has commands and agents', () => {
  const result = validate(ROOT);
  assert.ok(result.commands >= 9);
  assert.ok(result.agents >= 1);
});

test('parseFrontmatter reads strings, quoted strings, and lists', () => {
  const fm = parseFrontmatter('---\nname: a\ndescription: "b: c"\ntools:\n  - Read\n  - Grep\nmodel: sonnet\n---\nbody\n');
  assert.deepEqual(fm, { name: 'a', description: 'b: c', tools: ['Read', 'Grep'], model: 'sonnet' });
  assert.equal(parseFrontmatter('no frontmatter'), null);
});

test('a missing required command is reported', () => {
  const errors = validateCopy((dir) => rmSync(join(dir, 'commands/connect.md')));
  assert.ok(errors.some((e) => e.startsWith('commands/connect.md') && e.includes('required')));
});

test('a command without a description is reported', () => {
  const errors = validateCopy((dir) => edit(dir, 'commands/standup.md', (t) => t.replace(/^description: .*\n/m, '')));
  assert.ok(errors.some((e) => e.startsWith('commands/standup.md') && e.includes('description is required')));
});

test('a command that uses $ARGUMENTS without argument-hint is reported', () => {
  const errors = validateCopy((dir) => edit(dir, 'commands/my-tasks.md', (t) => t.replace(/^argument-hint: .*\n/m, '')));
  assert.ok(errors.some((e) => e.startsWith('commands/my-tasks.md') && e.includes('argument-hint')));
});

test('a command that pre-approves a write tool is reported', () => {
  const errors = validateCopy((dir) => edit(dir, 'commands/my-tasks.md', (t) => t.replace(
    /^allowed-tools: (.*)$/m,
    (_, list) => `allowed-tools: ${list}, ${PREFIXES.map((p) => `${p}update_task`).join(', ')}`,
  )));
  assert.ok(errors.some((e) => e.startsWith('commands/my-tasks.md') && e.includes('write tool update_task')));
});

test('a command that lists a tool under only one prefix is reported', () => {
  const errors = validateCopy((dir) => edit(dir, 'commands/my-tasks.md', (t) => t.replace(
    /^allowed-tools: (.*)$/m,
    (_, list) => `allowed-tools: ${list}, ${PLUGIN}get_task`,
  )));
  assert.ok(errors.some((e) => e.includes('lists get_task but not mcp__orangescrum__get_task')));
});

test('a command that calls an unknown tool is reported', () => {
  const errors = validateCopy((dir) => edit(dir, 'commands/create-task.md', (t) => `${t}\nThen call \`create_ticket_fast\`.\n`));
  assert.ok(errors.some((e) => e.includes('unknown tool "create_ticket_fast"')));
});

test('an undocumented command is reported', () => {
  const errors = validateCopy((dir) => writeFileSync(join(dir, 'commands/extra-thing.md'), '---\ndescription: Extra\n---\nBody\n'));
  assert.ok(errors.some((e) => e.startsWith('README.md') && e.includes('/orangescrum:extra-thing')));
});

test('an agent whose name does not match its file is reported', () => {
  const errors = validateCopy((dir) => edit(dir, 'agents/release-manager.md', (t) => t.replace('name: release-manager', 'name: release-boss')));
  assert.ok(errors.some((e) => e.startsWith('agents/release-manager.md') && e.includes('must match the file name')));
});

test('an agent with a destructive tool is reported', () => {
  const errors = validateCopy((dir) => edit(dir, 'agents/backlog-groomer.md', (t) => t.replace(
    /^tools:\n/m,
    `tools:\n${PREFIXES.map((p) => `  - ${p}delete_defect\n`).join('')}`,
  )));
  assert.ok(errors.some((e) => e.startsWith('agents/backlog-groomer.md') && e.includes('destructive tool delete_defect')));
});

test('an agent with an unknown MCP tool is reported', () => {
  const errors = validateCopy((dir) => edit(dir, 'agents/backlog-groomer.md', (t) => t.replace(/^tools:\n/m, `tools:\n  - ${PLUGIN}groom_everything\n`)));
  assert.ok(errors.some((e) => e.includes('groom_everything') && e.includes('not a tool the server exposes')));
});

test('an agent with a field plugins ignore is reported', () => {
  const errors = validateCopy((dir) => edit(dir, 'agents/qa-test-runner.md', (t) => t.replace('model: sonnet', 'model: sonnet\npermissionMode: acceptEdits')));
  assert.ok(errors.some((e) => e.startsWith('agents/qa-test-runner.md') && e.includes('permissionMode is ignored')));
});

test('an agent file that the manifest does not list is reported', () => {
  const errors = validateCopy((dir) => writeFileSync(join(dir, 'agents/extra.md'), '---\nname: extra\ndescription: Extra\ntools: Read\n---\nBody\n'));
  assert.ok(errors.some((e) => e.startsWith('.claude-plugin/plugin.json') && e.includes('./agents/extra.md')));
});

test('a manifest path without ./ is reported', () => {
  const errors = validateCopy((dir) => editJson(dir, '.claude-plugin/plugin.json', (d) => {
    d.mcpServers = '.mcp.json';
  }));
  assert.ok(errors.some((e) => e.startsWith('.claude-plugin/plugin.json') && e.includes('must start with ./')));
});

test('a Claude manifest without a privacy policy is reported', () => {
  const errors = validateCopy((dir) => editJson(dir, '.claude-plugin/plugin.json', (d) => {
    delete d.privacyPolicyUrl;
  }));
  assert.ok(errors.some((e) => e.includes('privacyPolicyUrl is required')));
});

test('a version that drifts in any manifest is reported', () => {
  for (const file of ['server.json', 'package.json', '.claude-plugin/plugin.json', 'gemini-extension.json']) {
    const errors = validateCopy((dir) => editJson(dir, file, (d) => {
      d.version = '9.9.9';
    }));
    assert.ok(errors.some((e) => e.startsWith(file) && e.includes('differs')), file);
  }
});

test('a skill missing from the skills table is reported', () => {
  const errors = validateCopy((dir) => edit(dir, 'skills/README.md', (t) => t.replace('](pi-planning/SKILL.md)', '](pi-planning/)')));
  assert.ok(errors.some((e) => e.startsWith('skills/README.md') && e.includes('pi-planning')));
});

test('argument names that look like tool names are not reported', () => {
  const errors = validateCopy((dir) => edit(dir, 'skills/my-work/SKILL.md', (t) => `${t}\nPass \`start_date\` and \`link_id\`.\n`));
  assert.deepEqual(errors, []);
});
