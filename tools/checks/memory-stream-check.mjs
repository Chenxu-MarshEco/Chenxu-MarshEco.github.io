/*
 * ============================================================================
 * 记忆流页面（memory stream）验收 —— 真构建产物 + 真浏览器 + 真服务端
 * ----------------------------------------------------------------------------
 * 2026-12-08 站长要的「一类新的页面类型」：左边时间轴、中间一条一块、右边成员统计、
 * 顶上一根搜索，和冰室精华 / 铃忆圣经同一套架构。第一版挂在三个地址上：
 *   · /dreamlogic/       冰室梦日记（空页）
 *   · /oishiimainichi/   域主今天吃什么（空页）
 *   · /huaya/01nikki/    铃忆的冰室日记 —— 原来是大板块树里的一页（手记列表），
 *                        整页换成记忆流：一块 = 一篇手记，正文那行字就是去手记的链接。
 *
 * 为什么单独验收这一页：它和精华 / 圣经共用一个组件，但数据来源不同 ——
 * 日记这一页**不另存一份正文**（抄一份就会和手记不同步），是从 src/content/notes
 * 现读的，所以「机器人传一篇手记进来，这一页就多一块」这件事必须量出来。
 *
 * 分四段：
 *   A 数据：手记 → 块，一条不多一条不少、按日期从早到晚、正文就是手记标题
 *   B 产物：地址没变（/huaya/01nikki/）、分块与索引接口都在它自己的根地址上
 *   C 浏览器：落在最新那一块、上翻补全、搜索真的搜的是这一页、点一块进手记
 *   D 两个空页还是空的（没被这一轮改动弄丢）
 *
 * 用法：node tools/checks/memory-stream-check.mjs [dist目录]   （先构建）
 * ============================================================================
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { chromePath } from './lib/chrome.mjs';
import { memoryTag } from '../../src/utils/memory-stream-fields.mjs';

const root = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve('dist');
const PORT = 4496;
const DEBUG_PORT = 9396;
const CHROME = chromePath();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};
let pass = 0;
let fail = 0;
const check = (n, ok, d = '') => {
  ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? `   :: ${d}` : ''}`);
};
const info = (s) => console.log(`      · ${s}`);

const CHUNK = 20;
const DIARY = '/huaya/01nikki/';
const DIARY_SUB = 'page-muu0iohn';
const SRC = path.join(process.cwd(), 'src');

if (!fs.existsSync(path.join(root, 'huaya', '01nikki', 'index.html'))) {
  console.error(`找不到 ${path.join(root, 'huaya', '01nikki', 'index.html')}，先构建`);
  process.exit(2);
}

/* ================================================================
 * A. 数据：手记 → 块
 * ================================================================ */
console.log('================ A. 手记 → 块 ================');

/** 源：手记的 frontmatter（和 utils/memory-stream.ts 的 readNotes 一个读法） */
function diaryNotes() {
  const dir = path.join(SRC, 'content', 'notes');
  const out = [];
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.md'))) {
    const raw = fs.readFileSync(path.join(dir, f), 'utf8');
    const block = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/.exec(raw);
    if (!block) continue;
    const fm = block[1];
    const val = (key) => {
      const m = new RegExp(`^${key}:[ \\t]*(.*)$`, 'm').exec(fm);
      return m ? m[1].trim().replace(/^['"]|['"]$/g, '') : '';
    };
    const subs = val('subs').replace(/^\[|\]$/g, '').split(',').map((s) => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
    if (val('draft') === 'true') continue;
    if (!subs.includes(DIARY_SUB)) continue;
    out.push({ slug: f.replace(/\.md$/, ''), title: val('title'), date: val('date') });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.slug.localeCompare(b.slug));
}

const notes = diaryNotes();
const streamJson = JSON.parse(fs.readFileSync(path.join(SRC, 'data', 'memory', '01nikki', 'stream.json'), 'utf8'));
check('日记这一页的 stream.json 指向大板块树里那个地址（/huaya/01nikki）',
  String(streamJson.route).replace(/\/$/, '') === '/huaya/01nikki', String(streamJson.route));
check('它的块是从手记长出来的（source: notes + subs），不是另抄一份正文',
  streamJson.source === 'notes' && streamJson.notesSub === DIARY_SUB,
  JSON.stringify({ source: streamJson.source, notesSub: streamJson.notesSub }));
check('手记里确实有写日记的那些（认领 page-muu0iohn 的）', notes.length > 0, `${notes.length} 篇`);

const indexSrc = path.join(root, '01nikki.json');
const idx = fs.existsSync(indexSrc) ? JSON.parse(fs.readFileSync(indexSrc, 'utf8')) : null;
check('产物里有这一页自己的检索索引 /01nikki.json', !!idx, indexSrc);
if (idx) {
  const got = idx.entries ?? [];
  check('块数 = 手记数（一条不多一条不少）', got.length === notes.length, `${got.length} / ${notes.length}`);
  const wantIds = notes.map((n) => `n${n.slug}`);
  check('块 id 就是手记的 id（n + slug），顺序按日期从早到晚',
    got.map((e) => e.id).join(',') === wantIds.join(','),
    got.slice(0, 2).map((e) => e.id).join('、'));
  check('每块的正文就是那篇手记的标题（不另写内容）',
    got.every((e, i) => e.text === notes[i].title),
    got.find((e, i) => e.text !== notes[i].title)?.id ?? '全部一致');
  check('每块的日期就是那篇手记的日期', got.every((e, i) => e.date === notes[i].date));
  check('块里没有重复的 id（分块 / 跳转都靠 id）', new Set(got.map((e) => e.id)).size === got.length);
}

/* ================================================================
 * B. 产物：地址没变、接口在它自己的根地址上
 * ================================================================ */
console.log('\n================ B. 产物 ================');
const pageHtml = fs.readFileSync(path.join(root, 'huaya', '01nikki', 'index.html'), 'utf8');
const pageKB = Math.round(fs.statSync(path.join(root, 'huaya', '01nikki', 'index.html')).size / 1024);
const chunkDir = path.join(root, '01nikki', 'chunk');
const chunkFiles = fs.existsSync(chunkDir)
  ? fs.readdirSync(chunkDir).filter((f) => /^\d+\.json$/.test(f)).map((f) => Number(f.slice(0, -5))).sort((a, b) => a - b)
  : [];
const wantChunks = Math.max(1, Math.ceil(notes.length / CHUNK));
info(`页面 ${pageKB}KB · ${notes.length} 块 · ${wantChunks} 簇 · 首屏那块 ${(pageHtml.match(/class="salon__item"/g) ?? []).length} 条`);
check('地址还是原来的 /huaya/01nikki/（首页那颗按钮、版块树里的地址都没变）',
  fs.existsSync(path.join(root, 'huaya', '01nikki', 'index.html')));
check('整页换成了记忆流（有左轴 / 搜索栏 / 成员栏三样）',
  pageHtml.includes('data-salon') && pageHtml.includes('id="salon-q"') &&
  pageHtml.includes('data-salon-tl') && pageHtml.includes('data-salon-members'),
  `body=${(pageHtml.match(/<body class="([^"]+)"/) || [, ''])[1]}`);
check('分块接口挂在这一页自己的根地址上（/01nikki/chunk/<n>.json）',
  chunkFiles.length === wantChunks && chunkFiles[0] === 0 && chunkFiles[wantChunks - 1] === wantChunks - 1,
  `${chunkFiles.length} 个：${chunkFiles.join(',')}`);
check('页面上的分块地址就是 /01nikki/（不是 /huaya/01nikki/）',
  pageHtml.includes('data-chunk-base="/01nikki/"'),
  (pageHtml.match(/data-chunk-base="([^"]*)"/) || [, ''])[1]);
check('搜索索引也走这一页自己的 /01nikki.json',
  pageHtml.includes('data-index-json="/01nikki.json"'),
  (pageHtml.match(/data-index-json="([^"]*)"/) || [, ''])[1]);
check('首屏只渲最新那一簇（不是全部）',
  (pageHtml.match(/class="salon__item"/g) ?? []).length === Math.min(CHUNK, notes.length) ||
  (pageHtml.match(/class="salon__item"/g) ?? []).length === notes.length % CHUNK,
  `${(pageHtml.match(/class="salon__item"/g) ?? []).length} 条`);
/* 一块里只有一个链接，指到那篇手记（不是站外、不是空） */
const pageLinks = [...pageHtml.matchAll(/<a class="salon__to" href="([^"]+)"/g)].map((m) => m[1]);
check('首屏每一块都带一条去手记的链接（/notes/<slug>/）',
  pageLinks.length > 0 && pageLinks.every((h) => /^\/notes\/[^/]+\/$/.test(h)),
  pageLinks.slice(0, 2).join('、'));
check('链接指向的手记页面都在产物里（点进去不是 404）',
  pageLinks.every((h) => fs.existsSync(path.join(root, h.replace(/^\//, ''), 'index.html'))),
  pageLinks.find((h) => !fs.existsSync(path.join(root, h.replace(/^\//, ''), 'index.html'))) ?? '全部都在');

/* ================================================================
 * C. 浏览器
 * ================================================================ */
console.log('\n================ C. 浏览器 ================');

// Serve a tiny synthetic stream through the real built component/client script.
// No fixture needs to be written to the site's day files or dist.
const firstMember = { id: 'fixture-first', name: 'Fixture Alpha' };
const secondMember = { id: 'fixture-second', name: 'Fixture Beta' };
const fixtureEntries = [
  { id: 'fixture-shared', member: firstMember.name, members: [firstMember, secondMember], tag: '午餐' },
  { id: 'fixture-first-only', member: firstMember.name, members: [firstMember] },
  { id: 'fixture-second-only', member: secondMember.name, members: [secondMember] },
];
const fixtureArticles = fixtureEntries.map(({ id, members }) =>
  `<article class="salon__item" id="${id}" data-members="${members.map((m) => m.id).join(' ')}">` +
  `<b class="salon__name">${members.map((m) => m.name).join('、')}</b></article>`
).join('');
const fixtureCards = [firstMember, secondMember].map(({ id, name }) =>
  `<li><button data-mem="${id}" data-on="0" class="salon__memCard"><b class="salon__memName">${name}</b></button></li>`
).join('');
const fixturePage = fs.readFileSync(path.join(root, 'oishiimainichi', 'index.html'), 'utf8')
  .replace('data-index-json="/oishiimainichi.json"', 'data-index-json="/fixture-members.json"')
  .replace(/data-total="\d+"/, 'data-total="3"')
  .replace(/data-chunk-total="\d+"/, 'data-chunk-total="1"')
  .replace(/data-chunk-(first|last)="\d+"/g, 'data-chunk-$1="0"')
  .replace(/(class="salon__chunk" data-chunk=")\d+("[^>]*>)[\s\S]*?(<\/div>\s*<p class="salon__empty")/, `$10$2${fixtureArticles}$3`)
  .replace(/(<ul class="salon__memList"[^>]*>)[\s\S]*?(<\/ul>)/, `$1${fixtureCards}$2`);

const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/fixture-members/') {
    res.writeHead(200, { 'content-type': MIME['.html'] });
    return res.end(fixturePage);
  }
  if (p === '/fixture-members.json') {
    res.writeHead(200, { 'content-type': MIME['.json'] });
    return res.end(JSON.stringify({ entries: fixtureEntries }));
  }
  for (const t of [p, `${p}.html`, path.posix.join(p, 'index.html')]) {
    const f = path.join(root, t);
    if (fs.existsSync(f) && fs.statSync(f).isFile()) {
      res.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] ?? 'application/octet-stream' });
      return fs.createReadStream(f).pipe(res);
    }
  }
  res.writeHead(404);
  res.end('404');
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const profile = path.join(process.env.TEMP ?? '.', `dsh-mem-${Date.now()}`);
const chrome = spawn(
  CHROME,
  ['--headless=new', '--no-sandbox', '--mute-audio', '--disable-gpu', '--enable-unsafe-swiftshader',
    '--disable-breakpad', `--user-data-dir=${profile}`, `--remote-debugging-port=${DEBUG_PORT}`, 'about:blank'],
  { windowsHide: true, stdio: 'ignore' }
);

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    this.reqs = [];
    ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.method === 'Runtime.exceptionThrown') {
        this.errors.push(String(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text));
      }
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
        this.errors.push('console: ' + JSON.stringify(m.params.args?.map((a) => a.value ?? a.description)));
      }
      if (m.method === 'Network.responseReceived' && /\/(chunk\/\d+|01nikki)\.json/.test(m.params.response.url)) {
        this.reqs.push(`${m.params.response.status} ${m.params.response.url.replace(/^http:\/\/127\.0\.0\.1:\d+/, '')}`);
      }
      if (m.id && this.pending.has(m.id)) {
        const { resolve, reject } = this.pending.get(m.id);
        this.pending.delete(m.id);
        m.error ? reject(new Error(m.error.message)) : resolve(m.result);
      }
    });
  }
  static async attach(u) {
    const ws = new WebSocket(u);
    await new Promise((res, rej) => {
      ws.addEventListener('open', res, { once: true });
      ws.addEventListener('error', () => rej(new Error('ws')), { once: true });
    });
    return new CDP(ws);
  }
  send(m, p = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method: m, params: p }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
  async ev(e) {
    const r = await this.send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  }
  async open(p, settle = 2200) {
    await this.send('Page.navigate', { url: `http://127.0.0.1:${PORT}${p}` });
    for (let i = 0; i < 120; i++) {
      await sleep(150);
      if ((await this.ev('document.readyState')) === 'complete') break;
    }
    await sleep(settle);
  }
}

let cdp = null;
try {
  for (let i = 0; i < 60 && !cdp; i++) {
    await sleep(300);
    try {
      const l = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json();
      const t = l.find((x) => x.type === 'page');
      if (t) cdp = await CDP.attach(t.webSocketDebuggerUrl);
    } catch { /* 还没起来 */ }
  }
  check('无头浏览器起来了', !!cdp);
  if (!cdp) throw new Error('no chrome');

  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  await cdp.open(DIARY);
  const first = await cdp.ev(`(() => {
    const items = [...document.querySelectorAll('.salon__item')].filter((el) => !el.hidden);
    const all = [...document.querySelectorAll('.salon__item')];
    const last = all[all.length - 1];
    const r = last?.getBoundingClientRect();
    return {
      title: (document.querySelector('.salon__title')?.textContent || '').trim(),
      items: items.length,
      chunkFirst: document.querySelector('#salon-list')?.dataset.chunkFirst,
      chunkLast: document.querySelector('#salon-list')?.dataset.chunkLast,
      lastDocId: last?.id ?? '',
      lastVisible: !!r && r.bottom > 0 && r.top < innerHeight,
      atBottom: Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 4,
      tl: !!document.querySelector('[data-salon-tl]'),
      members: (document.querySelector('[data-salon-members]')?.textContent || '').replace(/\\s+/g, ' ').trim(),
      firstText: (items[0]?.querySelector('.salon__text')?.textContent || '').trim(),
      onlyOneAuthor: new Set([...document.querySelectorAll('.salon__name')].map((n) => n.textContent.trim())).size,
    };
  })()`);
  info(`首屏：${JSON.stringify(first)}`);
  check('★ 标题还是「铃忆的冰室日记」', first.title === '铃忆的冰室日记', first.title);
  check('★ 进来只渲最新那一簇（不是整页一次铺完）',
    Number(first.chunkLast) === wantChunks - 1 && Number(first.chunkFirst) === wantChunks - 1,
    `簇 ${first.chunkFirst}..${first.chunkLast}`);
  /*
    落地那条：整页最后一个块是文档里最下面的一个，看不见它了才叫"没落到最新"。
    落地会把最后一块顶到视口上方 —— 但它后面什么都没有，所以实际能滚到的是
    「最底下那一屏」，最上面那块可能是倒数第五天的（这不算错）。
  */
  check('★ 落在最新那一块（打开就看见最近一天，且已经在文档最底下）',
    !!first.lastVisible && first.atBottom === true && first.lastDocId === `n${notes[notes.length - 1].slug}`,
    JSON.stringify({ lastVisible: first.lastVisible, atBottom: first.atBottom, lastDocId: first.lastDocId }));
  check('★ 左边有时间轴', first.tl === true);
  check('★ 右边成员栏写着「铃忆」和总条数',
    first.members.includes('铃忆') && first.members.includes(String(notes.length)), first.members.slice(0, 40));
  check('每块的署名都是同一个人（日记是铃忆一个人的）', first.onlyOneAuthor === 1, `${first.onlyOneAuthor} 种署名`);

  /* 上翻补全：一直滚到顶，最后全表都该在文档里 */
  await cdp.ev(`window.__all = null; document.documentElement.scrollTop = 400;`);
  for (let i = 0; i < 40; i++) {
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 700, y: 450, deltaX: 0, deltaY: -900 });
    await sleep(220);
  }
  await sleep(2500);
  const after = await cdp.ev(`({
    items: document.querySelectorAll('.salon__item').length,
    chunkFirst: document.querySelector('#salon-list')?.dataset.chunkFirst,
    first: document.querySelector('.salon__item')?.id,
  })`);
  info(`上翻到底：${JSON.stringify(after)}`);
  check('★★ 上翻真的补全了（所有手记都在，不重不漏）',
    after.items === notes.length && after.first === `n${notes[0].slug}`, JSON.stringify(after));
  check('★ 补的是这一页自己的分块（/01nikki/chunk/<n>.json，不是别页的）',
    cdp.reqs.length > 0 && cdp.reqs.every((r) => r.startsWith('200 /01nikki/chunk/') || r.startsWith('200 /01nikki.json')),
    cdp.reqs.join('、'));

  /* 搜索：搜一个只在那一天标题里的词 */
  const word = '巨戟龙';
  const hitNotes = notes.filter((n) => n.title.includes(word));
  await cdp.ev(`(() => { const q = document.querySelector('#salon-q'); q.value = ${JSON.stringify(word)}; q.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await sleep(1600);
  const searched = await cdp.ev(`({
    hit: (document.querySelector('#salon-hit')?.textContent || '').trim(),
    shown: [...document.querySelectorAll('.salon__item')].filter((el) => !el.hidden).map((el) => el.id),
  })`);
  info(`搜索「${word}」：${JSON.stringify({ hit: searched.hit, shown: searched.shown })}`);
  check('★ 搜索能命中（拿的是这一页自己的索引，不是圣经那份）',
    searched.shown.length === hitNotes.length && hitNotes.every((n) => searched.shown.includes(`n${n.slug}`)),
    `命中 ${searched.shown.length} / 该 ${hitNotes.length}；${searched.hit}`);

  /* 封面：缩略图 / 移上去浮一张大的 / 点一下开灯箱（站长 2026-12-08 要的三样） */
  await cdp.ev(`(() => { const q = document.querySelector('#salon-q'); q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await sleep(900);
  const cover = await cdp.ev(`(() => {
    const thumbs = [...document.querySelectorAll('.salon__pic--thumb img')];
    const last = thumbs[thumbs.length - 1];
    if (!last) return { count: 0 };
    const b = last.getBoundingClientRect();
    return {
      count: thumbs.length,
      src: last.getAttribute('src'),
      peek: last.dataset.peek || '',
      full: last.dataset.full || '',
      size: [Math.round(b.width), Math.round(b.height)],
      ratio: +(b.width / b.height).toFixed(3),
      cursor: getComputedStyle(last).cursor,
    };
  })()`);
  info(`封面：${JSON.stringify(cover)}`);
  check('★★ 每一块都带回了那天的封面（缩略图）', cover.count === notes.length, `${cover.count} / ${notes.length}`);
  check('★ 缩略图是 400 那一档（不是原图直出）', /-400\.webp$/.test(cover.src || ''), String(cover.src));
  check('★ 缩略图裁成 4:5（长截图不会一条占掉一屏）', Math.abs(cover.ratio - 0.8) < 0.03, `${cover.size?.join('×')} → ${cover.ratio}`);
  check('★ 图上有「浮出来的大图」和「灯箱原图」两个地址', !!cover.peek && !!cover.full, `${cover.peek} / ${cover.full}`);
  check('★ 鼠标移上去是放大镜光标', cover.cursor === 'zoom-in', cover.cursor);

  /* 移上去：浮一张大的 */
  await cdp.ev(`(() => {
    const thumbs = [...document.querySelectorAll('.salon__pic--thumb img')];
    thumbs[thumbs.length - 1]?.scrollIntoView({ block: 'center', behavior: 'instant' });
  })()`);
  await sleep(500);
  const spot = await cdp.ev(`(() => {
    const thumbs = [...document.querySelectorAll('.salon__pic--thumb img')];
    const t = thumbs[thumbs.length - 1];
    const b = t.getBoundingClientRect();
    return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) };
  })()`);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: spot.x, y: spot.y, buttons: 0 });
  await sleep(900);
  const peek = await cdp.ev(`(() => {
    const p = document.querySelector('.salon__peek');
    if (!p) return null;
    const im = p.querySelector('img');
    const b = p.getBoundingClientRect();
    return { open: p.dataset.open, w: Math.round(b.width), h: Math.round(b.height), src: im?.getAttribute('src') || '', natural: im?.naturalWidth || 0 };
  })()`);
  info(`移上去：${JSON.stringify(peek)}`);
  check('★★ 鼠标移上去浮出一张大的（比缩略图大得多）', !!peek && peek.open === '1' && peek.w > 400, JSON.stringify(peek));
  check('★ 浮出来的是那一档中图（不是 400 缩略图、也不是原图）',
    !!peek && /-(?:800|900|1080|1200|1233|1404|1536|1600)\.webp$/.test(peek.src) && peek.src !== cover.src,
    String(peek?.src));

  /* 点一下：灯箱（全站那个放大镜）打开同一张 */
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: spot.x, y: spot.y, button: 'left', clickCount: 1, buttons: 1 });
  await sleep(80);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: spot.x, y: spot.y, button: 'left', clickCount: 1, buttons: 0 });
  await sleep(1600);
  const zoom = await cdp.ev(`(() => {
    const b = document.querySelector('[data-izoom]');
    if (!b) return null;
    const im = b.querySelector('[data-izoom-img]');
    return { hidden: b.hidden, display: getComputedStyle(b).display, src: im?.getAttribute('src') || '', natural: im?.naturalWidth || 0, peekOpen: document.querySelector('.salon__peek')?.dataset.open ?? '' };
  })()`);
  info(`灯箱：${JSON.stringify(zoom)}`);
  check('★★ 点一下开的是全站那个灯箱（原图那一档）',
    !!zoom && zoom.hidden === false && zoom.src === cover.full, JSON.stringify(zoom));
  check('★ 开灯箱时浮出来的那张自己收掉（不叠在灯箱上）', !!zoom && zoom.peekOpen !== '1', String(zoom?.peekOpen));

  /* 关灯箱（先把鼠标挪开，免得「还停在那张缩略图上」这件事被当成残留）→ Esc */
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 900, y: 80, buttons: 0 });
  await sleep(300);
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await sleep(600);
  const closed = await cdp.ev(`(() => { const b = document.querySelector('[data-izoom]'); return { hidden: b?.hidden, peek: document.querySelector('.salon__peek')?.dataset.open ?? '' }; })()`);
  check('★ Esc 关掉灯箱，画面回到原样（浮图也收了）', closed.hidden === true && closed.peek !== '1', JSON.stringify(closed));

  /* 点一块：进那篇手记 */
  const target = `n${notes[notes.length - 1].slug}`;
  const box = await cdp.ev(`(() => {
    const el = document.getElementById(${JSON.stringify(target)});
    if (!el) return null;
    /* instant：全站 html 是 smooth，量坐标之前必须已经停稳 */
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    const a = el.querySelector('a.salon__to');
    if (!a) return { href: null };
    const b = a.getBoundingClientRect();
    return { href: a.getAttribute('href'), x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) };
  })()`);
  await sleep(300);
  check('★ 那一块里有个链接（正文那行字本身就是链接）', !!box && !!box.href, JSON.stringify(box));
  if (box?.href) {
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: box.x, y: box.y, buttons: 0 });
    await sleep(100);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: box.x, y: box.y, button: 'left', clickCount: 1, buttons: 1 });
    await sleep(60);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: box.x, y: box.y, button: 'left', clickCount: 1, buttons: 0 });
    await sleep(1400);
    const landed = await cdp.ev(`({ path: location.pathname, h1: (document.querySelector('h1') || {}).textContent?.trim() || '' })`);
    check('★★ 点一下就进了那篇手记',
      landed.path === box.href && landed.h1 === notes[notes.length - 1].title,
      `${JSON.stringify(landed)} / 期望 ${box.href}`);
  }

  /* D. 另外两个记忆流页：块数要和盘上那天的条目数对得上（空页就 0 条） */
  console.log('\n================ D. 另外两个记忆流页 ================');
  /** 盘上 src/data/memory/<id>/days/*.json 里一共有几条（站点那边会丢掉空条目） */
  const onDisk = (id) => {
    const dir = path.join(SRC, 'data', 'memory', id, 'days');
    if (!fs.existsSync(dir)) return 0;
    let n = 0;
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
      try {
        const day = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
        for (const e of day.entries ?? []) {
          const has = String(e?.text ?? '').trim() || String(e?.link ?? '').trim() || (Array.isArray(e?.images) && e.images.length);
          if (has) n += 1;
        }
      } catch {
        /* 一天写坏了不该让验收炸 */
      }
    }
    return n;
  };
  for (const [name, p, id] of [
    ['冰室梦日记', '/dreamlogic/', 'dreamlogic'],
    ['域主今天吃什么', '/oishiimainichi/', 'oishiimainichi'],
  ]) {
    await cdp.open(p, 1200);
    const st = await cdp.ev(`({
      title: (document.querySelector('.salon__title')?.textContent || '').trim(),
      items: document.querySelectorAll('.salon__item').length,
      chunkLast: document.querySelector('#salon-list')?.dataset.chunkLast,
      emptyText: document.getElementById('salon-empty')?.hidden,
    })`);
    const want = onDisk(id);
    check(`★ ${name} 这一页在（标题对、块数 = 盘上那 ${want} 条）`,
      st.title === name && st.items === want, JSON.stringify({ ...st, 盘上: want }));
    check(`★ ${name} 没有把「搜索没命中」那句亮着（空页也不亮）`, st.emptyText !== false, String(st.emptyText));
    /*
      条目标签：美食的旧「中餐」显示为「午餐」，其余标签原样显示。
    */
    const tagsOnDisk = (() => {
      const dir = path.join(SRC, 'data', 'memory', id, 'days');
      if (!fs.existsSync(dir)) return [];
      const out = [];
      for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
        try {
          const day = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
          for (const e of day.entries ?? []) {
            const tag = memoryTag(id, e?.tag);
            if (tag) out.push(tag);
          }
        } catch {
          /* 跳过写坏的那天 */
        }
      }
      return out;
    })();
    const badges = await cdp.ev(`[...document.querySelectorAll('.salon__badge')].map((b) => b.textContent.trim())`);
    check(
      `★ ${name} 的条目标签在页面上（盘上 ${tagsOnDisk.length ? tagsOnDisk.join('、') : '没标签'}，页面上 ${badges.length} 个）`,
      tagsOnDisk.length ? tagsOnDisk.every((x) => badges.includes(x)) : badges.length === 0,
      JSON.stringify(badges),
    );
    check(`★ ${name} 没有 JS 报错`, cdp.errors.length === 0, cdp.errors.slice(0, 2).join(' | '));
    cdp.errors.length = 0;
  }

  console.log('\n================ E. 多成员 ================');
  await cdp.open('/fixture-members/', 400);
  const visibleIds = () => cdp.ev(`[...document.querySelectorAll('.salon__item:not([hidden])')].map((el) => el.id).sort().join(',')`);
  const search = (value) => cdp.ev(`(() => {
    const input = document.querySelector('#salon-q');
    input.value = ${JSON.stringify(value)};
    input.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  const toggle = (id) => cdp.ev(`document.querySelector('[data-mem="${id}"]').click()`);
  await search(secondMember.name);
  await sleep(300);
  check('搜索第二位成员也包含多人条目', await visibleIds() === 'fixture-second-only,fixture-shared');
  await search('午餐');
  await sleep(300);
  check('午餐标签可搜索', await visibleIds() === 'fixture-shared');
  await search('');
  await toggle(secondMember.id);
  await sleep(300);
  check('按第二位成员筛选也显示多人条目', await visibleIds() === 'fixture-second-only,fixture-shared');
  await toggle(firstMember.id);
  await sleep(300);
  check('同时选中两位成员时置顶共同参与的条目，仍显示各自的单人条目',
    await cdp.ev(`document.querySelector('#salon-pin article')?.id`) === 'fixture-shared' &&
    await visibleIds() === 'fixture-first-only,fixture-second-only,fixture-shared');
  await toggle(firstMember.id);
  await sleep(300);
  check('关闭共同置顶后，首屏的多人条目恢复原位',
    await cdp.ev(`document.querySelector('#salon-pin').hidden`) &&
    await visibleIds() === 'fixture-second-only,fixture-shared');
  check('这一整趟没有 JS 报错', cdp.errors.length === 0, cdp.errors.slice(0, 3).join(' | '));
} catch (e) {
  check('验收过程没抛异常', false, String(e?.stack ?? e).slice(0, 300));
} finally {
  try { process.kill(chrome.pid); } catch { /* 已经退了 */ }
  await sleep(200);
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* Windows 偶尔不肯删 */ }
  server.close();
}

console.log(`\n==== ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
