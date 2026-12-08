/*
 * ============================================================================
 * 「加载慢」提示的验收（真浏览器 + 真服务端）
 * ----------------------------------------------------------------------------
 * 站长 2026-12-08 的原话：
 *   「进入页面加载资源时 优先加载一个弹窗 并可以在页面上部弹出 内容为
 *     【如果加载缓慢，推荐开启代理浏览本网站】 检测如果等待五秒 当前页面的图片
 *     还是没有加载完 就弹出这个弹窗提示这些卡顿用户挂梯子
 *     如果内容全部加载出来了就收回弹窗 但是也要注意在一次浏览中也不要频繁出现弹窗
 *     就是比如用户今天进入这个网站开始浏览了 那第一次给他提示一下
 *     假如接下来的页面还是卡 就不要提示了」
 *
 * 五段：
 *   A 构建产物：每一页都带着这一段（构建期就渲染好，弹的时候不用等脚本造节点），
 *     文字就是站长给的那一句
 *   B 快的页面：五秒内全好了 → **不弹**
 *   C 慢的页面（把图片请求扣住 9 秒）：五秒到就弹、贴在页头下面；图一到就自己收回
 *   D 一天只提一次：同一天第二次再慢也不弹（localStorage 里记着日期）
 *   E 那个 × 点掉就收，而且这一刻起本页不再弹
 *
 * 怎么"造慢"：不拿网络限速（那会把 HTML 也拖慢，就变成在测别的了），
 * 用 CDP 的 Fetch 把**图片请求**扣住 —— 页面照常出、图就是不回来，
 * 正是"当前页面的图片没加载完"那种卡。
 *
 * 用法：node tools/checks/slow-hint-check.mjs [dist目录]   （先构建）
 * ============================================================================
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { chromePath } from './lib/chrome.mjs';

const root = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve('dist');
const PORT = 4498;
const DEBUG_PORT = 9398;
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

const TEXT = '如果加载缓慢，推荐开启代理浏览本网站';
/** 拿一页有图的：铃忆的冰室日记第一屏就是一张封面 + 头像 */
const PAGE = '/huaya/01nikki/';

if (!fs.existsSync(path.join(root, 'huaya', '01nikki', 'index.html'))) {
  console.error('找不到产物，先构建');
  process.exit(2);
}

/* ================================================================
 * A. 构建产物
 * ================================================================ */
console.log('================ A. 构建产物 ================');
const pages = ['index.html', 'huaya/01nikki/index.html', 'salon/index.html', 'notes/index.html'];
for (const p of pages) {
  const file = path.join(root, p);
  if (!fs.existsSync(file)) continue;
  const html = fs.readFileSync(file, 'utf8');
  const hasBox = /<div class="slowhint[^"]*"[^>]*data-slowhint[^>]*hidden/.test(html);
  const hasText = html.includes(TEXT);
  check(`★ ${p} 里带着这块（默认 hidden）`, hasBox);
  check(`★ ${p} 里的字就是站长给的那句`, hasText, hasText ? '' : '没找到原句');
}
{
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  check('★ 一句话不多说（只出现一次这句，没有第二段说明）',
    (html.split(TEXT).length - 1) === 1, `${html.split(TEXT).length - 1} 次`);
  check('★ 关闭按钮只有 aria-label，没有额外文字',
    /class="slowhint__close"[^>]*aria-label="关闭"[^>]*>×</.test(html.replace(/\s+/g, ' ')));
}

/* ================================================================
 * 起服务 + 浏览器
 * ================================================================ */
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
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

const profile = path.join(process.env.TEMP ?? '.', `dsh-slow-${Date.now()}`);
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
    this.handlers = new Map();
    ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.method === 'Runtime.exceptionThrown') {
        this.errors.push(String(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text));
      }
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
        this.errors.push('console: ' + JSON.stringify(m.params.args?.map((a) => a.value ?? a.description)));
      }
      if (m.method && this.handlers.has(m.method)) {
        for (const fn of this.handlers.get(m.method)) fn(m.params);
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
  on(method, fn) {
    if (!this.handlers.has(method)) this.handlers.set(method, []);
    this.handlers.get(method).push(fn);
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
  async open(p, settle = 800) {
    await this.send('Page.navigate', { url: `http://127.0.0.1:${PORT}${p}` });
    await sleep(settle);
  }
}

/** 把图片请求扣住；release() 一次性放行 */
function makePauser(cdp) {
  const held = [];
  cdp.on('Fetch.requestPaused', (params) => {
    held.push(params.requestId);
  });
  return {
    held,
    async start() {
      await cdp.send('Fetch.enable', { patterns: [{ urlPattern: '*', resourceType: 'Image', requestStage: 'Request' }] });
    },
    async release() {
      for (const requestId of held.splice(0)) {
        await cdp.send('Fetch.continueRequest', { requestId }).catch(() => {});
      }
      await cdp.send('Fetch.disable').catch(() => {});
    },
  };
}

const state = `(() => {
  const box = document.querySelector('[data-slowhint]');
  if (!box) return { missing: true };
  const cs = getComputedStyle(box);
  const r = box.getBoundingClientRect();
  const head = document.querySelector('.site-header')?.getBoundingClientRect();
  return {
    hidden: box.hidden,
    open: box.getAttribute('data-open') === '1',
    display: cs.display,
    opacity: cs.opacity,
    text: (box.querySelector('.slowhint__text')?.textContent || '').trim(),
    top: Math.round(r.top),
    headerBottom: head ? Math.round(head.bottom) : null,
    centered: Math.abs((r.left + r.width / 2) - document.documentElement.clientWidth / 2) < 2,
    ready: document.readyState,
  };
})()`;

let pass0 = 0;
try {
  let target = null;
  for (let i = 0; i < 60 && !target; i++) {
    await sleep(300);
    try {
      const l = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json();
      const t = l.find((x) => x.type === 'page');
      if (t) target = await CDP.attach(t.webSocketDebuggerUrl);
    } catch { /* 还没起来 */ }
  }
  check('无头浏览器起来了', !!target);
  if (!target) throw new Error('no chrome');
  const cdp = target;

  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  /* ================================================================
   * B. 快的页面：不弹
   * ================================================================ */
  console.log('\n================ B. 加载得快的页面：不打扰 ================');
  await cdp.ev(`localStorage.removeItem('slowhint-day')`).catch(() => {});
  await cdp.open(PAGE, 1200);
  const fast0 = await cdp.ev(state);
  info(`1.2 秒时：${JSON.stringify(fast0)}`);
  await sleep(5200);
  const fast = await cdp.ev(state);
  info(`6.4 秒时：${JSON.stringify(fast)}`);
  check('★ 页面已经全好了（readyState complete）', fast.ready === 'complete', fast.ready);
  check('★★ 加载得快的页面不弹（hidden、没动过 data-open）', fast.hidden === true && fast.open === false, JSON.stringify(fast));
  check('★ 没弹就不该记「今天提过」（不然这一天的额度白花了）',
    (await cdp.ev(`localStorage.getItem('slowhint-day')`)) === null);

  /* ================================================================
   * C. 慢的页面：五秒到就弹，图一到就收
   * ================================================================ */
  console.log('\n================ C. 加载慢的页面：五秒到就弹 ================');
  const pauser = makePauser(cdp);
  await pauser.start();
  await cdp.open(PAGE, 1500);
  const at15 = await cdp.ev(state);
  info(`1.5 秒时：${JSON.stringify(at15)}`);
  check('★ 五秒没到之前不弹（先扣着图，别抢跑）', at15.hidden === true, JSON.stringify(at15));

  await sleep(4200); // 到这里约 5.7 秒（从导航开始算）
  const shownAt = await cdp.ev(state);
  info(`5.7 秒时：${JSON.stringify(shownAt)}`);
  check('★★ 五秒到了图还没回来 → 弹出来', shownAt.hidden === false && shownAt.open === true, JSON.stringify(shownAt));
  check('★ 弹出来的字就是那句原话', shownAt.text === TEXT, shownAt.text);
  check('★ 位置在页面上部：贴在页头下面（不盖住页头）',
    shownAt.headerBottom !== null && shownAt.top >= shownAt.headerBottom && shownAt.top - shownAt.headerBottom <= 24,
    `弹窗顶 ${shownAt.top}px / 页头底 ${shownAt.headerBottom}px`);
  check('★ 横向居中', shownAt.centered === true);
  check('★ 它不占文档高度（fixed，不把页面顶下去）',
    (await cdp.ev(`getComputedStyle(document.querySelector('[data-slowhint]')).position`)) === 'fixed');

  /* 放行图片 → 图上来了就应该自己收 */
  await pauser.release();
  await sleep(2200);
  const afterLoad = await cdp.ev(state);
  info(`放行两秒后：${JSON.stringify(afterLoad)}`);
  check('★★ 图都到位了就自己收回（不用用户点）',
    afterLoad.hidden === true && afterLoad.open === false, JSON.stringify(afterLoad));

  /* ================================================================
   * D. 一天只提一次
   * ================================================================ */
  console.log('\n================ D. 一天只提一次 ================');
  const day = await cdp.ev(`localStorage.getItem('slowhint-day')`);
  const todayStr = new Date().toISOString().slice(0, 10);
  check('★ 提过一次就记下「哪天提的」', /^\d{4}-\d{2}-\d{2}$/.test(String(day)), String(day));
  check('★ 记的就是今天（本机时区，用年月日拼的）',
    String(day) === (await cdp.ev(`(() => { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); })()`)),
    `${day}（UTC 的今天是 ${todayStr}）`);

  const pauser2 = makePauser(cdp);
  await pauser2.start();
  await cdp.open(PAGE, 1500);
  await sleep(5200);
  const again = await cdp.ev(state);
  info(`同一天第二次再慢：${JSON.stringify(again)}`);
  check('★★ 同一天第二次再慢也不弹了', again.hidden === true, JSON.stringify(again));
  await pauser2.release();

  /* ================================================================
   * E. 那个 × 点掉就收
   * ================================================================ */
  console.log('\n================ E. 点掉 × 就收，本页不再弹 ================');
  await cdp.ev(`localStorage.removeItem('slowhint-day')`);
  const pauser3 = makePauser(cdp);
  await pauser3.start();
  await cdp.open(PAGE, 1500);
  await sleep(4600);
  const beforeClose = await cdp.ev(state);
  check('★ 先确认它又弹出来了（不然下面这一下不算数）', beforeClose.open === true, JSON.stringify(beforeClose));
  const spot = await cdp.ev(`(() => {
    const b = document.querySelector('[data-slowhint]');
    const x = b?.querySelector('[data-slowhint-close]').getBoundingClientRect();
    return x ? { x: Math.round(x.x + x.width / 2), y: Math.round(x.y + x.height / 2) } : null;
  })()`);
  check('★ 那个 × 是能点的按钮（有 aria-label、没有多余文字）',
    !!spot && (await cdp.ev(`document.querySelector('[data-slowhint-close]').textContent.trim()`)) === '×');
  if (spot) {
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: spot.x, y: spot.y, buttons: 0 });
    await sleep(80);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: spot.x, y: spot.y, button: 'left', clickCount: 1, buttons: 1 });
    await sleep(60);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: spot.x, y: spot.y, button: 'left', clickCount: 1, buttons: 0 });
    await sleep(700);
    const closed = await cdp.ev(state);
    check('★★ 点一下就收起来了', closed.hidden === true && closed.open === false, JSON.stringify(closed));
    /* 还扣着图：不该因为"还是慢"又冒回来 */
    await sleep(1500);
    const stillClosed = await cdp.ev(state);
    check('★ 收起来之后这一页不会再弹（图还没回来也不弹）', stillClosed.hidden === true, JSON.stringify(stillClosed));
  }
  await pauser3.release();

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
