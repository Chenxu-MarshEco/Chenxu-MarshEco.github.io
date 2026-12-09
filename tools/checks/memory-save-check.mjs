/*
 * 记忆流 / 铃忆圣经「写多天」的接口级验收。
 *
 * 为什么要这一支（2026-12-09 站长报的两件事）：
 *   ① 记忆流面板里看不到 11-18 之后的圣经 —— 面板只读 `src/data/bellie/days/`，
 *      而机器人 11-19 以后只投群总结、不投天文件了；站点构建时是读群总结的，所以页面有、面板没有。
 *   ② 写了三篇梦日记、点了「保存并重新构建」，回头只剩一篇 —— 前端一天发一个请求，
 *      每个请求回来都用服务端那份覆盖自己的草稿；还没落盘的日期在服务端是空的，
 *      一覆盖就被清掉，接着发的就是空数组，而且照样报「保存好了」。
 *
 * 量的是这些：
 *   ⓐ /api/bellie 读得到群总结里推导出来的天（标记 derived），天文件优先
 *   ⓑ 一次写多天（saveDays）几天都落盘、条数对得上；老的单天写法还认
 *   ⓒ 清空一天：天文件删掉；只有群总结的那天写一份空的把它盖掉
 *   ⓓ /api/memory 的 saveDays：3 天 3 个文件，一天一条，一条不少
 *   ⓔ 前端 `saveMemoryDays` / `saveBellie` 走的是 saveDays（一次发多天）
 *
 * 用法：node tools/checks/memory-save-check.mjs
 * 跑在仓库的副本里（node_modules / public 走 junction），不碰真数据；`build:false` 不构建。
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execSync } from 'node:child_process';

const SRC = String.raw`D:\曼沫砾总线\Chenxu-MarshEco.github.io`;
const DST = path.join(SRC, '.tmp', 'memsave-proj');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0;
let fail = 0;
const check = (n, ok, d = '') => {
  ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? `   :: ${d}` : ''}`);
};

/* ---------- 副本 ---------- */
if (fs.existsSync(DST)) {
  for (const j of ['node_modules', 'public']) {
    const p = path.join(DST, j);
    if (fs.existsSync(p)) { try { execSync(`cmd /c rmdir "${p}"`, { windowsHide: true, stdio: 'ignore' }); } catch { /* 不是 junction */ } }
  }
  fs.rmSync(DST, { recursive: true, force: true });
}
const skip = new Set(['node_modules', 'public', 'dist', '.git', '.tmp']);
fs.mkdirSync(DST, { recursive: true });
for (const e of fs.readdirSync(SRC, { withFileTypes: true })) {
  if (skip.has(e.name)) continue;
  fs.cpSync(path.join(SRC, e.name), path.join(DST, e.name), { recursive: true });
}
execSync(`cmd /c mklink /J "${path.join(DST, 'node_modules')}" "${path.join(SRC, 'node_modules')}"`, { windowsHide: true, stdio: 'ignore' });
execSync(`cmd /c mklink /J "${path.join(DST, 'public')}" "${path.join(SRC, 'public')}"`, { windowsHide: true, stdio: 'ignore' });
console.log('副本就绪（junction，不落盘）:', DST);

const BELLIE_DAYS = path.join(DST, 'src', 'data', 'bellie', 'days');
const MEMORY_ROOT = path.join(DST, 'src', 'data', 'memory');
const readDay = (dir, date) => JSON.parse(fs.readFileSync(path.join(dir, `${date}.json`), 'utf8'));
const dayFiles = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : []);

/* ---------- 编辑器（副本自己的 server.mjs） ---------- */
const editor = spawn(process.execPath, [path.join(DST, 'tools', 'editor', 'server.mjs')], {
  windowsHide: true,
  cwd: DST,
  stdio: ['ignore', 'pipe', 'pipe'],
});
let elog = '';
editor.stdout.on('data', (b) => { elog += b.toString('utf8'); });
editor.stderr.on('data', (b) => { elog += b.toString('utf8'); });

try {
  let base = '';
  for (let i = 0; i < 300 && !base; i++) {
    await sleep(150);
    const m = /http:\/\/127\.0\.0\.1:(\d+)\//.exec(elog);
    if (m) base = `http://127.0.0.1:${m[1]}`;
  }
  if (!base) throw new Error('编辑器没起来：' + elog.slice(-400));
  console.log('编辑器（副本）在', base);

  const api = async (p) => {
    const r = await fetch(base + p);
    return { status: r.status, json: await r.json().catch(() => null) };
  };
  const post = async (p, body) => {
    const r = await fetch(base + p, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    return { status: r.status, json: await r.json().catch(() => null) };
  };

  /* ---------- ⓐ 圣经：群总结那一路读得到 ---------- */
  const bel0 = await api('/api/bellie');
  const belDays = bel0.json?.days ?? [];
  const byDate = new Map(belDays.map((d) => [String(d.date), d]));
  const fileDates = dayFiles(BELLIE_DAYS).map((f) => f.slice(0, 10));
  const newestFile = fileDates.length ? fileDates[fileDates.length - 1] : '';
  const newestAll = belDays.length ? String(belDays[belDays.length - 1].date) : '';
  check('ⓐ /api/bellie 读得到（200）', bel0.status === 200 && Array.isArray(bel0.json?.days), JSON.stringify({ status: bel0.status, 天: belDays.length }));
  check('ⓐ 天文件最晚那天之后，还有群总结推导出来的天（标记 derived）',
    newestAll > newestFile && belDays.some((d) => d.derived === true && String(d.date) > newestFile),
    JSON.stringify({ 天文件到: newestFile, 面板到: newestAll }));
  check('ⓐ 11-19 之后的每一天都是 derived，且条数不是 0',
    belDays.filter((d) => String(d.date) > '2026-11-18').every((d) => d.derived === true && (d.entries ?? []).length > 0),
    JSON.stringify(belDays.filter((d) => String(d.date) > '2026-11-18').map((d) => `${d.date}:${(d.entries ?? []).length}`).slice(-4)));
  check('ⓐ 有天文件的那几天不带 derived（天文件优先）',
    fileDates.every((date) => byDate.has(date) && !byDate.get(date).derived),
    JSON.stringify(fileDates.slice(-3)));

  /* ---------- ⓑ 一次写多天 ---------- */
  const keepDate = '2026-11-18';           // 有天文件
  const derivedDate = newestAll;           // 只有群总结
  const keepBefore = (byDate.get(keepDate)?.entries ?? []).length;
  const derivedBefore = (byDate.get(derivedDate)?.entries ?? []).length;
  const savedMulti = await post('/api/bellie', {
    build: false,
    action: 'saveDays',
    days: [
      { date: keepDate, entries: [{ time: '11:11', text: '验收：天文件那天的这一条', comment: '验收评语', name: '验收' }] },
      { date: derivedDate, entries: [
        { time: '09:01', text: '验收：群总结那天的第一条', comment: '验收评语', name: '验收' },
        { time: '09:02', text: '验收：群总结那天的第二条', comment: '验收评语', name: '验收' },
      ] },
    ],
  });
  const counts = new Map((savedMulti.json?.saved?.days ?? []).map((d) => [d.date, d.count]));
  check('ⓑ saveDays 一天不少地写下去（回执里两天都在、条数对得上）',
    savedMulti.status === 200 && counts.get(keepDate) === 1 && counts.get(derivedDate) === 2,
    JSON.stringify({ status: savedMulti.status, 回执: [...counts] }));
  const keepAfter = dayFiles(BELLIE_DAYS).includes(`${keepDate}.json`) ? readDay(BELLIE_DAYS, keepDate) : null;
  const derivedAfter = dayFiles(BELLIE_DAYS).includes(`${derivedDate}.json`) ? readDay(BELLIE_DAYS, derivedDate) : null;
  check('ⓑ 两天都真的落盘了（之前只活第一天）',
    (keepAfter?.entries ?? []).length === 1 && (derivedAfter?.entries ?? []).length === 2,
    JSON.stringify({ [keepDate]: (keepAfter?.entries ?? []).length, [derivedDate]: (derivedAfter?.entries ?? []).length, 原来: [keepBefore, derivedBefore] }));
  check('ⓑ 正文一个字没改', (derivedAfter?.entries ?? [])[1]?.text === '验收：群总结那天的第二条', JSON.stringify((derivedAfter?.entries ?? []).map((e) => e.text)));
  const belAgain = new Map(((await api('/api/bellie')).json?.days ?? []).map((d) => [String(d.date), d]));
  check('ⓑ 写过的那天不再标 derived（已经由天文件说了算）',
    belAgain.get(keepDate)?.derived !== true && belAgain.get(derivedDate)?.derived !== true && (belAgain.get(derivedDate)?.entries ?? []).length === 2,
    JSON.stringify({ [derivedDate]: { derived: belAgain.get(derivedDate)?.derived, 条: (belAgain.get(derivedDate)?.entries ?? []).length } }));

  /* ---------- ⓒ 清空一天 ---------- */
  await post('/api/bellie', { build: false, action: 'saveDays', days: [{ date: keepDate, entries: [] }] });
  check('ⓒ 清空有天文件的那天 → 文件删掉', !dayFiles(BELLIE_DAYS).includes(`${keepDate}.json`), JSON.stringify(dayFiles(BELLIE_DAYS).slice(-3)));
  await post('/api/bellie', { build: false, action: 'saveDays', days: [{ date: derivedDate, entries: [] }] });
  const suppressed = dayFiles(BELLIE_DAYS).includes(`${derivedDate}.json`) ? readDay(BELLIE_DAYS, derivedDate) : null;
  check('ⓒ 清空只有群总结的那天 → 写一份空的把它盖掉（不然删不掉）',
    suppressed !== null && Array.isArray(suppressed.entries) && suppressed.entries.length === 0,
    JSON.stringify({ 文件在: !!suppressed, 条: suppressed?.entries?.length }));

  /* ---------- ⓓ 记忆流：3 天 3 个文件 ---------- */
  const id = 'memsavecheck';
  const tempDir = path.join(MEMORY_ROOT, id, 'days');
  await post('/api/memory', { build: false, action: 'createStream', id, title: '验收用', route: `/${id}/`, chunkId: id });
  const three = [
    { date: '2026-03-01', text: '第三天验收：第一篇', time: '21:00' },
    { date: '2026-03-02', text: '第三天验收：第二篇', time: '22:00' },
    { date: '2026-03-03', text: '第三天验收：第三篇', time: '23:00' },
  ];
  const savedMem = await post('/api/memory', {
    build: false,
    action: 'saveDays',
    id,
    days: three.map((d) => ({ date: d.date, entries: [{ time: d.time, text: d.text, name: '验收', memberId: '', images: [] }] })),
  });
  const memCounts = new Map((savedMem.json?.saved?.days ?? []).map((d) => [d.date, d.count]));
  check('ⓓ /api/memory saveDays：回执三天都在、各 1 条',
    savedMem.status === 200 && three.every((d) => memCounts.get(d.date) === 1),
    JSON.stringify({ status: savedMem.status, 回执: [...memCounts] }));
  const memFiles = dayFiles(tempDir);
  const memOk = three.every((d) => {
    const f = path.join(tempDir, `${d.date}.json`);
    if (!fs.existsSync(f)) return false;
    const day = JSON.parse(fs.readFileSync(f, 'utf8'));
    return day.entries.length === 1 && day.entries[0].text === d.text;
  });
  check('ⓓ 3 个天文件都在、一天一条、正文对得上（「改 3 天只活 1 天」不再复现）',
    memFiles.length === 3 && memOk,
    JSON.stringify({ 文件: memFiles, 核对: memOk }));
  const memStream = ((await api('/api/memory')).json?.streams ?? []).find((s) => s.id === id);
  check('ⓓ 再读回来：这一页 3 天、每天 1 条',
    (memStream?.days ?? []).length === 3 && (memStream?.days ?? []).every((d) => d.entries.length === 1),
    JSON.stringify((memStream?.days ?? []).map((d) => `${d.date}:${d.entries.length}`)));

  /* ---------- ⓔ 老的单天写法还认 ---------- */
  const single = await post('/api/memory', {
    build: false,
    action: 'saveDay',
    id,
    date: '2026-03-04',
    entries: [{ time: '08:00', text: '单天写法也照写', name: '验收', images: [] }],
  });
  check('ⓔ 老的 saveDay（单天）还认，照写不误',
    single.status === 200 && fs.existsSync(path.join(tempDir, '2026-03-04.json')),
    JSON.stringify({ status: single.status }));

  /* ---------- ⓕ 前端不再一天一个请求 ---------- */
  const ui = fs.readFileSync(path.join(DST, 'tools', 'editor', 'ui', 'app.js'), 'utf8');
  const bodyOf = (name) => {
    const at = ui.indexOf(`async function ${name}(`);
    if (at < 0) return '';
    const next = ui.indexOf('\nasync function ', at + 10);
    return ui.slice(at, next < 0 ? ui.length : next);
  };
  const saveMemSrc = bodyOf('saveMemoryDays');
  const saveBelSrc = bodyOf('saveBellie');
  check('ⓕ saveMemoryDays 一次发多天（action: saveDays），不再 for 循环一天一个请求',
    saveMemSrc.includes("action: 'saveDays'") && !saveMemSrc.includes('for (const date of days)') && saveMemSrc.length > 0,
    `长度 ${saveMemSrc.length}`);
  check('ⓕ saveBellie 同样一次发多天',
    saveBelSrc.includes("action: 'saveDays'") && !saveBelSrc.includes('for (const date of days)') && saveBelSrc.length > 0,
    `长度 ${saveBelSrc.length}`);
  check('ⓕ 保存时不再把服务端那份塞回草稿（page.stream = fresh 只在整批写完后）',
    !/for \(const date of days\)[\s\S]{0,600}page\.stream = fresh/.test(saveMemSrc),
    saveMemSrc.includes('page.stream = fresh') ? '有，但在循环外' : '没有');

  /* 收拾：把验收用的那一页删掉（副本里反正也会整份删掉，这里只是把 API 也验一下） */
  const gone = await post('/api/memory', { build: false, action: 'deleteStream', id, confirm: id });
  check('ⓕ 验收用的临时页面能删干净', gone.status === 200 && !fs.existsSync(path.join(MEMORY_ROOT, id)), JSON.stringify({ status: gone.status }));
} catch (err) {
  fail++;
  console.log('FAIL  脚本异常: ' + (err?.stack ?? err));
} finally {
  try { editor.kill(); } catch { /* ignore */ }
  try { execSync(`taskkill /pid ${editor.pid} /T /F`, { windowsHide: true, stdio: 'ignore' }); } catch { /* ignore */ }
  await sleep(600);
  for (let i = 0; i < 6 && fs.existsSync(DST); i += 1) {
    for (const j of ['node_modules', 'public']) {
      const p = path.join(DST, j);
      if (fs.existsSync(p)) { try { execSync(`cmd /c rmdir "${p}"`, { windowsHide: true, stdio: 'ignore' }); } catch { /* ignore */ } }
    }
    try { fs.rmSync(DST, { recursive: true, force: true }); } catch { /* 还有句柄，等一下再来 */ }
    if (fs.existsSync(DST)) await sleep(800);
  }
  console.log('副本已清理:', !fs.existsSync(DST));
}

console.log(`\n==== ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
