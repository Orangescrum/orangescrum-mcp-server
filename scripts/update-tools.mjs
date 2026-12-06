#!/usr/bin/env node
// Rebuilds scripts/tools.json from a tools/list export of the hosted server.
// Usage: node scripts/update-tools.mjs <export.json>
// The export is a JSON file with a "tools" array; each tool has "name", "args",
// and the "read_only" and "destructive" flags. Only names and flags are kept.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = process.argv[2];
if (!source) {
  console.error('Usage: node scripts/update-tools.mjs <export.json>');
  process.exit(1);
}
const exported = JSON.parse(readFileSync(source, 'utf8'));
const tools = exported.tools ?? [];
if (tools.length === 0) {
  console.error(`${source}: no tools found`);
  process.exit(1);
}
const target = join(dirname(fileURLToPath(import.meta.url)), 'tools.json');
const sorted = (list) => [...new Set(list)].sort();
// Hand-kept sections (workItemTypes, taskLookup, toolArguments) hold facts the
// export leaves out. Keep them, and keep their argument names known.
const KEPT = ['workItemTypes', 'taskLookup', 'toolArguments'];
const previous = existsSync(target) ? JSON.parse(readFileSync(target, 'utf8')) : {};
const keptArgs = Object.entries(previous.toolArguments ?? {}).filter(([k]) => k !== '$comment').flatMap(([, v]) => v);
const out = {
  $comment:
    'Every tool name the hosted server exposes in tools/list, which of them write or destroy data, and every argument name. Skills, commands, and agents may only reference these tools. Rebuild with: node scripts/update-tools.mjs <export.json> (see docs/publishing.md).',
  count: tools.length,
  tools: tools.map((t) => t.name),
  writes: sorted(tools.filter((t) => !t.read_only).map((t) => t.name)),
  destructive: sorted(tools.filter((t) => t.destructive).map((t) => t.name)),
  argumentNames: sorted([...tools.flatMap((t) => (t.args ?? []).map((a) => a.name)), ...keptArgs]),
};
for (const key of KEPT) if (previous[key] !== undefined) out[key] = previous[key];
writeFileSync(target, `${JSON.stringify(out, null, 2)}\n`);
console.log(`Wrote ${out.count} tools (${out.writes.length} write, ${out.destructive.length} destructive) to ${target}`);
