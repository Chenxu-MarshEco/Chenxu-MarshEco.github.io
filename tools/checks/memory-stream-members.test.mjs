import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Use Astro's Vite to load the real TS data reader and endpoint, but point their
// disk reads at isolated fixtures; never write a day in the site working tree.
test('memory stream expands all members and preserves old meal entries', async () => {
  const project = fileURLToPath(new URL('../../', import.meta.url));
  const requireAstro = createRequire(import.meta.resolve('astro/package.json'));
  const { createServer } = await import(pathToFileURL(requireAstro.resolve('vite')));
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'memory-stream-test-'));
  const cwd = process.cwd();
  let vite;
  try {
    vite = await createServer({
      root: project,
      cacheDir: path.join(tmp, 'vite-cache'),
      configFile: false,
      server: { middlewareMode: true, ws: false, watch: null },
      appType: 'custom',
    });
    const { salonMembers } = await vite.ssrLoadModule('/src/utils/salon.ts');
    const [a, b, c] = salonMembers;
    const entries = [
      { memberId: a.id, memberIds: [a.id, ` ${b.id} `, b.id, 'unknown', null], tag: '中餐', text: 'mixed' },
      { memberId: a.id, memberIds: [b.id], text: 'both fields' },
      { memberId: a.id, memberIds: [], text: 'empty array' },
      { memberIds: [b.id, c.id], text: 'array only' },
      { memberId: c.id, text: 'legacy only' },
      { memberId: 'unknown', memberIds: ['unknown'], name: b.name, text: 'fallback' },
      { memberIds: ['unknown'], name: 'Anonymous test sender', text: 'unresolved' },
    ];
    const writeStream = async (id, rows) => {
      const dir = path.join(tmp, 'src', 'data', 'memory', id);
      await fs.mkdir(path.join(dir, 'days'), { recursive: true });
      await fs.writeFile(path.join(dir, 'stream.json'), JSON.stringify({ id, entryTags: ['早餐', '中餐', '午餐'] }));
      await fs.writeFile(path.join(dir, 'days', '2026-12-08.json'), JSON.stringify({ entries: rows }));
    };
    const id = 'oishiimainichi';
    await writeStream(id, entries);
    await writeStream('other', [{ tag: '中餐', text: 'unrelated stream' }]);
    process.chdir(tmp);
    const stream = await vite.ssrLoadModule('/src/utils/memory-stream.ts');
    const route = await vite.ssrLoadModule('/src/pages/[stream].json.ts');
    const rows = stream.memoryEntries(id);
    const byText = Object.fromEntries(rows.map((row) => [row.text, row]));
    assert.deepEqual(byText.mixed.memberIds, [a.id, b.id]);
    assert.deepEqual(byText['both fields'].memberIds, [b.id, a.id]);
    assert.deepEqual(byText['empty array'].memberIds, [a.id]);
    assert.deepEqual(byText['array only'].memberIds, [b.id, c.id]);
    assert.deepEqual(byText['legacy only'].memberIds, [c.id]);
    assert.deepEqual(byText.fallback.memberIds, [b.id]);
    assert.deepEqual(byText.unresolved.memberIds, []);
    assert.equal(byText.unresolved.rawName, 'Anonymous test sender');
    assert.equal(byText.mixed.tag, '午餐');
    assert.deepEqual(stream.memoryConfig(id).entryTags, ['早餐', '午餐']);
    assert.equal(stream.memoryEntries('other')[0].tag, '中餐');
    assert.deepEqual(Object.fromEntries(stream.memoryMemberStats(id).map(({ member, count }) => [member.id, count])), {
      [a.id]: 3, [b.id]: 4, [c.id]: 2,
    });
    const html = stream.memoryEntryHtml(byText.mixed, new Map());
    assert.ok(html.includes(`data-members="${a.id} ${b.id}"`));
    assert.ok(html.includes(`<b class="salon__name">${a.name}、${b.name}</b>`));
    assert.equal((html.match(/class="salon__face"/g) ?? []).length, 2);
    assert.ok(html.includes('<span class="salon__badge">午餐</span>'));
    const index = await route.GET({ props: { id } }).json();
    const indexed = index.entries.find((entry) => entry.id === byText.mixed.id);
    assert.equal(indexed.member, a.name);
    assert.deepEqual(indexed.members, [{ id: a.id, name: a.name }, { id: b.id, name: b.name }]);
    assert.equal(indexed.tag, '午餐');
    assert.deepEqual(index.entries.find((entry) => entry.id === byText.unresolved.id).members, [{ name: 'Anonymous test sender' }]);
  } finally {
    process.chdir(cwd);
    await vite?.close();
    await fs.rm(tmp, { recursive: true, force: true });
  }
});
