/*
 * 「蒸汽波日落」背景层的验收（2026-12-09）
 *
 * 站长原话：
 *   「请参考铃忆日记这类文章的背景（之前做好的）把它改为蒸汽波日落风格配色
 *     日落黄＋花娅粉 … 改配色以后实装到所有那些一开始使用默认风格背景的页面里」
 *
 * 量的是这些（都是"页面上真的这样"，不是读源码猜）：
 *   ① 深色页（板块树 / 花娅陌域 / 精华 / 圣经 / 记忆流 / 冰山 / 推流）挂的是 ink 那一组
 *   ② 默认亮色页（关于 / 关于我 / 归档 / 友链 / 标签 / 搜索 / 404）挂的是 paper 那一组
 *   ③ 本来就有自己背景的页面**不**硬塞：首页（城市剪影）与文章 / 手记（老电视）
 *   ④ 这一层是"背景"不是"贴纸"：fixed / z-index:-1 / 不吃指针 / aria-hidden
 *   ⑤ 落日、透视栅格、地平线、扫描线四样都在，扫描线是那张 8×32 的贴图
 *   ⑥ 色调真的分开：ink 的天空平均亮度 < 0.25，paper > 0.8（页面底色不是一回事）
 *   ⑦ 落日是"日落黄 → 花娅粉"的渐变（含 #ffd447 / #f0a6c8 这两头）
 *   ⑧ 动效在跑；系统开了「减少动态效果」以后全部停住
 *
 * 用法：node tools/checks/sunset-sky-check.mjs [dist]
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execSync } from 'node:child_process';
import { chromePath } from './lib/chrome.mjs';

const ROOT = path.resolve(process.argv[2] || 'dist');
const PORT = 4393;
const DEBUG_PORT = 9371;
const CHROME = chromePath();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

let pass = 0;
let fail = 0;
const check = (n, ok, d = '') => {
  ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? `   :: ${d}` : ''}`);
};
const info = (s) => console.log(`      · ${s}`);

const server = http.createServer((req, res) => {
  let p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0].split('#')[0]));
  if (!path.extname(p)) p = path.join(p, 'index.html');
  if (!fs.existsSync(p)) {
    res.writeHead(404);
    res.end('not found');
    return;
  }
  res.writeHead(200, { 'content-type': MIME[path.extname(p)] ?? 'application/octet-stream' });
  res.end(fs.readFileSync(p));
});
await new Promise((r) => server.listen(PORT, r));

const profile = path.join(process.env.TEMP ?? '.', `dsh-sunset-${Date.now()}`);
const chrome = spawn(CHROME, ['--headless=new', '--no-sandbox', '--mute-audio', '--disable-gpu', '--enable-unsafe-swiftshader', '--disable-breakpad', `--user-data-dir=${profile}`, `--remote-debugging-port=${DEBUG_PORT}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' });

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && this.pending.has(m.id)) {
        const { resolve, reject } = this.pending.get(m.id);
        this.pending.delete(m.id);
        if (m.error) reject(new Error(m.error.message));
        else resolve(m.result);
      }
      if (m.method === 'Runtime.exceptionThrown') this.errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') this.errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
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
    if (r.exceptionDetails) throw new Error(`${r.exceptionDetails.text} ${r.exceptionDetails.exception?.description ?? ''}`);
    return r.result.value;
  }

  async goto(u, wait = 1200) {
    this.errors = [];
    await this.send('Page.navigate', { url: u });
    for (let i = 0; i < 100; i++) {
      await sleep(120);
      if ((await this.ev('document.readyState')) === 'complete') break;
    }
    await sleep(wait);
  }
}

/** 一页的量法：色调、层本身、里面四样、天空的平均亮度、落日的颜色 */
const PROBE = `(() => {
  const el = document.querySelector('.sunset');
  const body = document.body.className;
  if (!el) return { body, has: false };
  const cs = getComputedStyle(el);
  const sky = el.querySelector('.sunset__sky');
  const sun = el.querySelector('.sunset__sun');
  const grid = el.querySelector('.sunset__grid');
  const horizon = el.querySelector('.sunset__horizon');
  const scan = el.querySelector('.sunset__scan');
  /** 把 rgb(...) 全抠出来求平均亮度（相对亮度，够判断"深/浅"） */
  const stops = (s) => {
    const out = [];
    for (const m of String(s).matchAll(/rgba?\\(([^)]+)\\)/g)) {
      const [r, g, b] = m[1].split(',').map((x) => parseFloat(x));
      const lin = [r, g, b].map((v) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      out.push(0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]);
    }
    return out;
  };
  const lum = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
  return {
    body,
    has: true,
    tone: el.getAttribute('data-tone'),
    aria: el.getAttribute('aria-hidden'),
    pos: cs.position,
    z: cs.zIndex,
    pe: cs.pointerEvents,
    inset: cs.inset,
    sky: !!sky,
    sun: !!sun,
    grid: !!grid,
    horizon: !!horizon,
    scan: !!scan,
    skyImg: sky ? getComputedStyle(sky).backgroundImage : '',
    sunImg: sun ? getComputedStyle(sun).backgroundImage : '',
    scanImg: scan ? getComputedStyle(scan).backgroundImage : '',
    scanSize: scan ? getComputedStyle(scan).backgroundSize : '',
    skyLum: sky ? lum(stops(getComputedStyle(sky).backgroundImage)) : null,
    sunLum: sun ? lum(stops(getComputedStyle(sun).backgroundImage)) : null,
    anim: {
      sky: sky ? getComputedStyle(sky).animationName : '',
      sun: sun ? getComputedStyle(sun).animationName : '',
      grid: grid ? getComputedStyle(grid).animationName : '',
      scan: scan ? getComputedStyle(scan).animationName : '',
    },
  };
})()`;

let cdp = null;
try {
  let target = null;
  for (let i = 0; i < 60 && !target; i++) {
    await sleep(300);
    try {
      const l = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json();
      target = l.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
    } catch { /* 还没起来 */ }
  }
  cdp = await CDP.attach(target.webSocketDebuggerUrl);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  /* ---------- ① 深色页 = ink ---------- */
  const INK = ['/huaya/', '/huaya/years/newhuaya/', '/yongshen/', '/salon/', '/bellie/', '/dreamlogic/', '/oishiimainichi/', '/huaya/01nikki/', '/iceberg/', '/feed/'];
  console.log('\n================ A. 深色页（ink） ================');
  const inkRows = [];
  for (const u of INK) {
    await cdp.goto(`http://127.0.0.1:${PORT}${u}`, 1000);
    const r = await cdp.ev(PROBE);
    inkRows.push({ u, ...r });
    info(`${u}  tone=${r.tone}  天空亮度=${r.skyLum?.toFixed(3)}  body="${r.body}"`);
  }
  check('★ 深色页全挂 ink（板块树 / 花娅陌域 / 精华 / 圣经 / 记忆流 / 冰山 / 推流）',
    inkRows.every((r) => r.has && r.tone === 'ink'),
    inkRows.filter((r) => r.tone !== 'ink').map((r) => `${r.u}:${r.tone ?? '没有层'}`).join('、') || `${inkRows.length} 页全对`);
  check('★ 深色页的天空压得够暗（白字压上去还能读，平均亮度 < 0.25）',
    inkRows.every((r) => r.skyLum !== null && r.skyLum < 0.25),
    inkRows.map((r) => `${r.u}:${r.skyLum?.toFixed(3)}`).join(' '));
  check('★ 深色页的落日是「日落黄 → 花娅粉」（#ffd447 → #f0a6c8）',
    inkRows.every((r) => /255,\s*212,\s*71/.test(r.sunImg) && /240,\s*166,\s*200/.test(r.sunImg)),
    `落日渐变：${String(inkRows[0]?.sunImg).slice(0, 90)}…`);

  /* ---------- ② 亮色页 = paper ---------- */
  const PAPER = ['/about/', '/about-me/', '/archive/', '/friends/', '/tags/', '/search/', '/404.html'];
  console.log('\n================ B. 默认亮色页（paper） ================');
  const paperRows = [];
  for (const u of PAPER) {
    await cdp.goto(`http://127.0.0.1:${PORT}${u}`, 900);
    const r = await cdp.ev(PROBE);
    paperRows.push({ u, ...r });
    info(`${u}  tone=${r.tone}  天空亮度=${r.skyLum?.toFixed(3)}  body="${r.body}"`);
  }
  check('★ 默认亮色页全挂 paper（关于 / 关于我 / 归档 / 友链 / 标签 / 搜索 / 404）',
    paperRows.every((r) => r.has && r.tone === 'paper'),
    paperRows.filter((r) => r.tone !== 'paper').map((r) => `${r.u}:${r.tone ?? '没有层'}`).join('、') || `${paperRows.length} 页全对`);
  check('★ 亮色页的天空提得够亮（深棕字照样好读，平均亮度 > 0.8）',
    paperRows.every((r) => r.skyLum !== null && r.skyLum > 0.8),
    paperRows.map((r) => `${r.u}:${r.skyLum?.toFixed(3)}`).join(' '));
  check('★ 两组的天空确实是两回事（ink 比 paper 暗 0.6 以上）',
    (paperRows[0]?.skyLum ?? 0) - (inkRows[0]?.skyLum ?? 1) > 0.6,
    `${paperRows[0]?.skyLum?.toFixed(3)} - ${inkRows[0]?.skyLum?.toFixed(3)}`);

  /* ---------- ③ 自己有背景的页面不塞 ---------- */
  console.log('\n================ C. 本来就有背景的页面 ================');
  const KEEP = [['/', '首页的城市剪影'], ['/posts/', '文章列表的老电视'], ['/notes/', '手记列表的老电视'], ['/notes/20261208-bingtang/', '手记详情的老电视']];
  const keepRows = [];
  for (const [u, what] of KEEP) {
    await cdp.goto(`http://127.0.0.1:${PORT}${u}`, 900);
    const r = await cdp.ev(PROBE);
    keepRows.push({ u, what, ...r });
    info(`${u}（${what}）  ${r.has ? '有日落层' : '没加'}`);
  }
  check('★ 首页和文章 / 手记页没被硬塞日落层（它们本来就有自己的背景）',
    keepRows.every((r) => !r.has),
    keepRows.filter((r) => r.has).map((r) => r.u).join('、') || '四页都没有，正确');

  /* ---------- ④⑤ 这一层是"背景"不是"贴纸" ---------- */
  console.log('\n================ D. 层的本分 ================');
  const one = inkRows[0];
  check('★ 是 fixed 整屏、z-index:-1（正文压在上面，不参与排版）',
    one.pos === 'fixed' && one.z === '-1' && /0px/.test(String(one.inset)),
    `position=${one.pos} z=${one.z} inset=${one.inset}`);
  check('★ 不吃指针（鼠标点得到下面的东西）', one.pe === 'none', one.pe);
  check('★ 对读屏隐藏（aria-hidden）', one.aria === 'true', `aria-hidden=${one.aria}`);
  check('★ 五样都在：天空 / 落日 / 透视栅格 / 地平线 / 扫描线',
    one.sky && one.sun && one.grid && one.horizon && one.scan,
    JSON.stringify({ sky: one.sky, sun: one.sun, grid: one.grid, horizon: one.horizon, scan: one.scan }));
  check('★ 扫描线用的是那张 8×32 的贴图（和首页 / 冰山页同一张 153 字节）',
    /data:image\/png;base64/.test(one.scanImg) && one.scanSize === '8px 16px',
    `${String(one.scanImg).slice(0, 40)}… size=${one.scanSize}`);

  /* ---------- ⑧ 动效 + 减少动态效果 ---------- */
  console.log('\n================ E. 动效 ================');
  check('★ 天空 / 落日 / 栅格 / 扫描线都在动',
    [one.anim.sky, one.anim.sun, one.anim.grid, one.anim.scan].every((n) => n && n !== 'none'),
    JSON.stringify(one.anim));
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await cdp.goto(`http://127.0.0.1:${PORT}/huaya/`, 900);
  const reduced = await cdp.ev(PROBE);
  check('★ 系统开了「减少动态效果」→ 四样全停（不是只压时长）',
    [reduced.anim.sky, reduced.anim.sun, reduced.anim.grid, reduced.anim.scan].every((n) => n === 'none'),
    JSON.stringify(reduced.anim));
  await cdp.send('Emulation.setEmulatedMedia', { features: [] });

  check('这一趟没有 JS 报错', cdp.errors.length === 0, cdp.errors.slice(0, 3).join(' | '));
} catch (err) {
  fail++;
  console.log('FAIL  脚本异常: ' + (err?.stack ?? err));
} finally {
  try { execSync(`taskkill /pid ${chrome.pid} /T /F`, { windowsHide: true, stdio: 'ignore' }); } catch { /* 已退出 */ }
  server.close();
  await sleep(250);
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* ignore */ }
}

console.log(`\n==== ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
