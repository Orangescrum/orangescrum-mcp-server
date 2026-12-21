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
  const errors = validateCopy((dir) => editJson(dir, 'claude-plugin/.mcp.json', (d) => {
    d.mcpServers.orangescrum.url = 'https://example.com/mcp';
  }));
  assert.ok(errors.some((e) => e.startsWith('claude-plugin/.mcp.json') && e.includes('does not match')));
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
    const file = join(dir, 'claude-plugin/skills/triage-defect/SKILL.md');
    writeFileSync(file, `${readFileSync(file, 'utf8')}\nThen call \`create_bug_ticket\`.\n`);
  });
  assert.ok(errors.some((e) => e.includes('unknown tool "create_bug_ticket"')));
});

test('a skill whose name does not match its directory is reported', () => {
  const errors = validateCopy((dir) => {
    const file = join(dir, 'claude-plugin/skills/sprint-dashboard/SKILL.md');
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
  const errors = validateCopy((dir) => rmSync(join(dir, 'claude-plugin/commands/connect.md')));
  assert.ok(errors.some((e) => e.startsWith('claude-plugin/commands/connect.md') && e.includes('required')));
});

test('a command without a description is reported', () => {
  const errors = validateCopy((dir) => edit(dir, 'claude-plugin/commands/standup.md', (t) => t.replace(/^description: .*\n/m, '')));
  assert.ok(errors.some((e) => e.startsWith('claude-plugin/commands/standup.md') && e.includes('description is required')));
});

test('a command that uses $ARGUMENTS is reported', () => {
  const errors = validateCopy((dir) => edit(dir, 'claude-plugin/commands/my-tasks.md', (t) => `${t}\nProject: $ARGUMENTS\n`));
  assert.ok(errors.some((e) => e.startsWith('claude-plugin/commands/my-tasks.md:') && e.includes('$A')));
});

test('a command with allowed-tools is reported', () => {
  const errors = validateCopy((dir) => edit(dir, 'claude-plugin/commands/my-tasks.md', (t) => t.replace(
    /^description: (.*)$/m,
    (line) => `${line}\nallowed-tools: ${PLUGIN}get_task`,
  )));
  assert.ok(errors.some((e) => e.startsWith('claude-plugin/commands/my-tasks.md') && e.includes('allowed-tools is refused')));
});

test('a script in the plugin folder is reported', () => {
  const errors = validateCopy((dir) => writeFileSync(join(dir, 'claude-plugin/build.mjs'), 'console.log(1);\n'));
  assert.ok(errors.some((e) => e.startsWith('claude-plugin/build.mjs') && e.includes('not allowed in the plugin folder')));
});

test('a package.json in the plugin folder is reported', () => {
  const errors = validateCopy((dir) => writeFileSync(join(dir, 'claude-plugin/package.json'), '{}\n'));
  assert.ok(errors.some((e) => e.startsWith('claude-plugin/package.json') && e.includes('not allowed')));
});

test('a marketplace source outside the plugin folder is reported', () => {
  const errors = validateCopy((dir) => editJson(dir, '.claude-plugin/marketplace.json', (d) => {
    d.plugins[0].source = './';
  }));
  assert.ok(errors.some((e) => e.includes('source must be "./claude-plugin"')));
});

test('a command that calls an unknown tool is reported', () => {
  const errors = validateCopy((dir) => edit(dir, 'claude-plugin/commands/create-task.md', (t) => `${t}\nThen call \`create_ticket_fast\`.\n`));
  assert.ok(errors.some((e) => e.includes('unknown tool "create_ticket_fast"')));
});

test('an undocumented command is reported', () => {
  const errors = validateCopy((dir) => writeFileSync(join(dir, 'claude-plugin/commands/extra-thing.md'), '---\ndescription: Extra\n---\nBody\n'));
  assert.ok(errors.some((e) => e.startsWith('README.md') && e.includes('/orangescrum:extra-thing')));
});

test('an agent whose name does not match its file is reported', () => {
  const errors = validateCopy((dir) => edit(dir, 'claude-plugin/agents/release-manager.md', (t) => t.replace('name: release-manager', 'name: release-boss')));
  assert.ok(errors.some((e) => e.startsWith('claude-plugin/agents/release-manager.md') && e.includes('must match the file name')));
});

test('an agent with a destructive tool is reported', () => {
  const errors = validateCopy((dir) => edit(dir, 'claude-plugin/agents/backlog-groomer.md', (t) => t.replace(
    /^tools:\n/m,
    `tools:\n  - ${PLUGIN}delete_defect\n`,
  )));
  assert.ok(errors.some((e) => e.startsWith('claude-plugin/agents/backlog-groomer.md') && e.includes('destructive tool delete_defect')));
});

test('an agent with an unknown MCP tool is reported', () => {
  const errors = validateCopy((dir) => edit(dir, 'claude-plugin/agents/backlog-groomer.md', (t) => t.replace(/^tools:\n/m, `tools:\n  - ${PLUGIN}groom_everything\n`)));
  assert.ok(errors.some((e) => e.includes('groom_everything') && e.includes('not a tool the server exposes')));
});

test('an agent with a field plugins ignore is reported', () => {
  const errors = validateCopy((dir) => edit(dir, 'claude-plugin/agents/qa-test-runner.md', (t) => t.replace('model: sonnet', 'model: sonnet\npermissionMode: acceptEdits')));
  assert.ok(errors.some((e) => e.startsWith('claude-plugin/agents/qa-test-runner.md') && e.includes('permissionMode is ignored')));
});

test('an agent tool without the plugin scope is reported', () => {
  const errors = validateCopy((dir) => edit(dir, 'claude-plugin/agents/backlog-groomer.md', (t) => t.replace(/^tools:\n/m, 'tools:\n  - mcp__orangescrum__get_task\n')));
  assert.ok(errors.some((e) => e.includes('mcp__orangescrum__get_task') && e.includes('neither a built-in tool')));
});

for (const key of ['mcpServers', 'skills', 'commands', 'agents', 'hooks']) {
  test(`a Claude manifest that sets ${key} is reported`, () => {
    const errors = validateCopy((dir) => editJson(dir, 'claude-plugin/.claude-plugin/plugin.json', (d) => {
      d[key] = './x/';
    }));
    assert.ok(errors.some((e) => e.startsWith('claude-plugin/.claude-plugin/plugin.json') && e.includes(`${key} must not be set`)));
  });
}

test('a Claude plugin without its .mcp.json is reported', () => {
  const errors = validateCopy((dir) => rmSync(join(dir, 'claude-plugin/.mcp.json')));
  assert.ok(errors.some((e) => e.startsWith('claude-plugin/.mcp.json') && e.includes('missing')));
});

test('a web address outside the manifest link fields is reported', () => {
  const errors = validateCopy((dir) => editJson(dir, 'claude-plugin/.claude-plugin/plugin.json', (d) => {
    d.description += ' See https://example.com.';
  }));
  assert.ok(errors.some((e) => e.includes('description holds a web address')));
});

const BANNED_SAMPLES = [
  ['install step', '## Install'],
  ['package manager', 'Run npm run validate.'],
  ['variable', 'Use $TOKEN here.'],
  ['variable', 'Use ${user_config.name} here.'],
  ['settings file', 'Add it to settings.json.'],
  ['settings file', 'Edit .mcp.json first.'],
  ['agent file', 'See CLAUDE.md.'],
  ['hook name', 'A SessionStart hook runs.'],
  ['option', 'Start with --allowedTools set.'],
  ['shell command', 'Run git log to see commits.'],
  ['shell block', '```bash'],
  ['character code', 'It&#39;s done.'],
  ['address-like code', 'Read window.top first.'],
  ['web address', 'See https://example.com/docs.'],
  ['link', 'See [the docs](docs page.md).'],
  ['built-in command', 'Then run /plugin marketplace add x.'],
];
for (const [what, line] of BANNED_SAMPLES) {
  test(`a ${what} in a plugin file is reported: ${line}`, () => {
    const errors = validateCopy((dir) => edit(dir, 'claude-plugin/skills/my-work/SKILL.md', (t) => `${t}\n${line}\n`));
    assert.ok(errors.some((e) => e.startsWith('claude-plugin/skills/my-work/SKILL.md') && (e.includes('plugin directory') || e.includes('web address'))), errors.join('\n'));
  });
}

test('flagged words outside the plugin folder are not reported', () => {
  const errors = validateCopy((dir) => edit(dir, 'README.md', (t) => `${t}\nInstall with npm, then edit settings.json.\n`));
  assert.deepEqual(errors, []);
});

test('a Claude manifest without a privacy policy is reported', () => {
  const errors = validateCopy((dir) => editJson(dir, 'claude-plugin/.claude-plugin/plugin.json', (d) => {
    delete d.privacyPolicyUrl;
  }));
  assert.ok(errors.some((e) => e.includes('privacyPolicyUrl is required')));
});

test('a version that drifts in any manifest is reported', () => {
  for (const file of ['package.json', 'claude-plugin/.claude-plugin/plugin.json', 'gemini-extension.json']) {
    const errors = validateCopy((dir) => editJson(dir, file, (d) => {
      d.version = '9.9.9';
    }));
    assert.ok(errors.some((e) => e.startsWith(file) && e.includes('differs')), file);
  }
});

test('a registry version ahead of the plugins is reported', () => {
  const errors = validateCopy((dir) => editJson(dir, 'server.json', (d) => {
    d.version = '9.9.9';
  }));
  assert.ok(errors.some((e) => e.startsWith('server.json') && e.includes('ahead of')));
});

test('a registry version behind the plugins is accepted', () => {
  const errors = validateCopy((dir) => editJson(dir, 'server.json', (d) => {
    d.version = '1.0.0';
  }));
  assert.deepEqual(errors, []);
});

test('a skill missing from the skills table is reported', () => {
  const errors = validateCopy((dir) => edit(dir, 'claude-plugin/skills/README.md', (t) => t.replace('](pi-planning/SKILL.md)', '](pi-planning/)')));
  assert.ok(errors.some((e) => e.startsWith('claude-plugin/skills/README.md') && e.includes('pi-planning')));
});

test('argument names that look like tool names are not reported', () => {
  const errors = validateCopy((dir) => edit(dir, 'claude-plugin/skills/my-work/SKILL.md', (t) => `${t}\nPass \`start_date\` and \`link_id\`.\n`));
  assert.deepEqual(errors, []);
});
