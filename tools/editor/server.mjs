#!/usr/bin/env node
/**
 * ============================================================
 *  本地离线可视化内容编辑器 —— 服务端
 * ============================================================
 *
 *  设计目标：
 *    · 零依赖：只用 node:* 内置模块，不需要装任何东西
 *    · 零配置：自己找到项目根目录、内容目录和站点配置
 *    · 只监听 127.0.0.1，绝不对外网暴露
 *    · **一个编辑器，几个人一起用**（2026-10-12 起的共享编辑器）：
 *      协作者 clone 下来跑同一个 server.mjs 就有同款编辑器，靠 git 同步；
 *      面板多出「协作」（我是谁 / 谁刚推了什么 / 发布上线）和「版本」（只有站长）。
 *
 *  用法：
 *    node tools/editor/server.mjs            # 启动编辑器（端口从 4322 起找空位）
 *    node tools/editor/server.mjs --open     # 启动并自动打开浏览器
 *    node tools/editor/server.mjs --port 4331  # 只试这一个端口（验收脚本用）
 *
 *  端口：默认从 4322 开始，被占用就依次试 4323、4324 …… 最多到 4340。
 */

import http from 'node:http';
import fs from 'node:fs/promises';
import { createWriteStream, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
/*
  共享编辑器（2026-10-12）：身份 / 推流动态 / 版本回滚。
  ⚠ 这三个都是 tools/git/ 下的独立脚本（也都能单独在命令行里跑），编辑器服务只负责
    起子进程、把机读结果（`[result] {…}` 那一行）转给页面 —— 和「拉远端」那条路一致。
*/
import { me as whoamiMe, saveIdentity } from '../git/whoami.mjs';
import { activity, panelsForFiles } from '../git/activity.mjs';
import { listVersions, versionDetail } from '../git/versions.mjs';
/*
  「最近改过哪几页」的本地记录 + 提交说明那一段（2026-10-13 改，见 noteEdit 那段说明）
*/
import { clearSessionPages, formatPageBlock, readSessionPages, writeSessionPage } from '../git/recent-pages.mjs';
import { memoryDayMemberIds, memoryTag, memoryTags } from '../../src/utils/memory-stream-fields.mjs';
/*
 * 群总结 → 群圣经的解析规则（2026-12-09 加）。和站点构建期读的是同一份
 * `tools/bellie/summary.mjs`：面板里看到的圣经，必须和页面上的一致 ——
 * 以前面板只读 `src/data/bellie/days/`，而机器人 11-19 以后就没再投天文件了
 * （后来只投群总结），于是面板里停在 11-18，页面却一直有新的。
 */
import { readSummaryDays } from '../bellie/summary.mjs';

// ---------------------------------------------------------------
// 基本路径与常量
// ---------------------------------------------------------------

const __dirname = path.dirname(fileURLToPath(import.meta.url));
/** 项目根目录（tools/editor/server.mjs -> 上两级） */
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');
/** 前端静态资源目录 */
const UI_DIR = path.join(__dirname, 'ui');
/** 上传图片的落盘目录：public/img/uploads */
const UPLOAD_DIR = path.join(PROJECT_ROOT, 'public', 'img', 'uploads');
/** 首页大板块 / 子版块的封面图目录：public/img/home */
const HOME_IMG_DIR = path.join(PROJECT_ROOT, 'public', 'img', 'home');
/** 上传音频的落盘目录：public/audio/uploads（按需创建） */
const AUDIO_DIR = path.join(PROJECT_ROOT, 'public', 'audio', 'uploads');

/** 请求体上限 12MB（**只针对 JSON**：页面 / 板块 / 成员那些数据请求。
    图片和音频都不走这条路 —— 它们是原始二进制、边收边写盘，见 handleImageUpload） */
const MAX_BODY_BYTES = 12 * 1024 * 1024;
/**
 * 图片：**没有产品意义上的大小限制**（2026-09-28 用户报的：
 * 「我上传一个 9mb 的图片到编辑器里却提示不能上传超过 12mb」）。
 *
 * 以前这里有两条限制：前端 20MB、服务端 10MB，另外所有上传都走
 * 「读成 data URL → 塞进 JSON」这条路，而**请求体上限又是 12MB**。
 * base64 要胀 1/3，于是一张 9MB 的图到了服务端已经是 12MB 的请求体 ——
 * 撞上的是 JSON 的上限，用户看到的就是"不能超过 12MB"。
 *
 * 现在：前端把**原图直接当请求体**发过来（不 base64、不进 JSON），
 * 服务端边收边写临时文件，落盘前统一过一遍 compressUpload
 * （限宽 1920 + mozjpeg/WebP/GIF→动图 WebP），所以多大的图都能进。
 *
 * 下面这个数只是个"海啸阀"：真有人拖进来半个 G 的东西，早点报错比把内存吃爆强。
 * 正常照片 / 截图 / 扫描件离它还差两个数量级。
 */
const MAX_IMAGE_BYTES = 128 * 1024 * 1024;
/** 老的那条「base64 塞 JSON」上传路的请求体上限 —— 也一起抬高了（旧标签页 / 验收脚本还在用） */
const MAX_JSON_UPLOAD_BYTES = 192 * 1024 * 1024;
/** 单首音频上限 40MB */
const MAX_AUDIO_BYTES = 40 * 1024 * 1024;
/**
 * 「导入最新精华」那个文件的上限（2026-10-06 加）。
 * 月度导出 HTML 里内嵌着 base64 图片，一个月通常几 MB；整整一年的压缩包才会大起来，
 * 所以给到 256MB —— 同样只是"海啸阀"，边收边写盘，不吃内存。
 */
const MAX_ESSENCE_BYTES = 256 * 1024 * 1024;

const HOST = '127.0.0.1';
const PORT_START = 4322;
const PORT_END = 4340;

/**
 * 内容模型：必须与 src/content.config.ts 里的集合一一对应。
 * 字段顺序也照着 schema 写，生成的 frontmatter 读起来更顺眼。
 */
const TYPES = {
  posts: { id: 'posts', label: '文章', dir: 'src/content/posts' },
  notes: { id: 'notes', label: '手记', dir: 'src/content/notes' },
};
const TYPE_IDS = Object.keys(TYPES);

/** 允许上传的图片类型 */
const UPLOAD_MIME = new Map([
  ['image/png', '.png'],
  ['image/jpeg', '.jpg'],
  ['image/gif', '.gif'],
  ['image/webp', '.webp'],
  ['image/svg+xml', '.svg'],
]);

/** 反过来的查表：扩展名 -> Content-Type，用于把上传的图发回去 */
const EXT_MIME = new Map(
  [...UPLOAD_MIME].map(([mime, ext]) => [ext, mime]).concat([['.jpeg', 'image/jpeg']])
);

/**
 * 允许上传 / 试听的音频类型（扩展名 -> Content-Type）。
 *
 * 只认这几种：歌单是直接塞进 <audio src> 的，浏览器认不出来的格式
 * 传上去也放不出声，不如在门口就挡掉。
 */
const AUDIO_MIME = new Map([
  ['.mp3', 'audio/mpeg'],
  ['.m4a', 'audio/mp4'],
  ['.aac', 'audio/aac'],
  ['.ogg', 'audio/ogg'],
  ['.oga', 'audio/ogg'],
  ['.opus', 'audio/opus'],
  ['.wav', 'audio/wav'],
  ['.flac', 'audio/flac'],
]);

/** 静态资源白名单（只暴露这几个文件，不做目录遍历） */
const STATIC_FILES = new Map([
  ['/', { file: 'index.html', type: 'text/html; charset=utf-8' }],
  ['/index.html', { file: 'index.html', type: 'text/html; charset=utf-8' }],
  ['/app.js', { file: 'app.js', type: 'text/javascript; charset=utf-8' }],
  ['/style.css', { file: 'style.css', type: 'text/css; charset=utf-8' }],
  /*
    黎语堂自己的管理系统（2026-10-06 加）。
    ⚠ 地址是 /liyutang-admin，不是 /liyutang —— 后者是**站点**上那一页
    （花涧堂编辑器服务是另一个端口，但两个名字长得一样会让人以为自己点错了）。
  */
  ['/liyutang-admin', { file: 'liyutang.html', type: 'text/html; charset=utf-8' }],
  ['/liyutang-admin/', { file: 'liyutang.html', type: 'text/html; charset=utf-8' }],
  ['/liyutang.html', { file: 'liyutang.html', type: 'text/html; charset=utf-8' }],
  ['/liyutang.js', { file: 'liyutang.js', type: 'text/javascript; charset=utf-8' }],
  /*
    本机外观覆盖层（2026-10-12 加）：
      tools/editor/local-style.css        —— 覆盖样式，可选，缺了就是原样
      tools/editor/local-icons/*.png      —— Fugue 图标，可选
      tools/editor/local-icons/apply-icons.js —— 把图标挂到按钮上，可选
    这三样都**不进仓库**（.gitignore 里排掉了），只在本机生效。

    ⚠ 这两条标 `optional`：它们**本来就可以没有**，缺了要回一个干净的 404，
      不能掉进下面那个「找不到前端资源，请确认 tools/editor/ui 目录完整」的
      500 —— 那句是给真丢了 ui 文件的人看的，用在这儿会把人带去查错方向。
      （2026-10-12：补丁原样打进来时确实是 500，是编辑器本机外观层那份
        检查 tools/checks/editor-local-layer-check.mjs 量出来的。）
  */
  ['/local-style.css', { file: '../local-style.css', type: 'text/css; charset=utf-8', optional: true }],
  [
    '/local-icons/apply-icons.js',
    { file: '../local-icons/apply-icons.js', type: 'text/javascript; charset=utf-8', optional: true },
  ],
]);

/** marked 的候选位置，按顺序找第一个存在的；都没有就 404，前端自行降级 */
const MARKED_CANDIDATES = [
  'node_modules/marked/lib/marked.esm.js',
  'node_modules/marked/marked.min.js',
  'node_modules/marked/lib/marked.umd.js',
];

// ---------------------------------------------------------------
// 小工具
// ---------------------------------------------------------------

/** 带 HTTP 状态码的错误，交给统一错误处理 */
function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function sendJson(res, status, payload) {
  const text = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(text),
    'Cache-Control': 'no-store',
  });
  res.end(text);
}

function sendText(res, status, text, contentType = 'text/plain; charset=utf-8') {
  res.writeHead(status, {
    'Content-Type': contentType,
    'Content-Length': Buffer.byteLength(text),
    'Cache-Control': 'no-store',
  });
  res.end(text);
}

function ok(res, payload = { ok: true }) {
  sendJson(res, 200, payload);
}

/* ------------------------------------------------------------------
   编辑器自己的「我是不是旧代码」（2026-10-12 加）
   ------------------------------------------------------------------
   背景：编辑器就住在仓库里（tools/editor + tools/git），所以"给编辑器加新功能"这件事，
   对协作者来说就是**拉一次远端**。可是拉完之后：
     · 界面文件（ui/*.js|css|html）是**每次请求现读盘**的 → 刷新一下浏览器就是新的；
     · 服务端那几份（server.mjs / tools/git/*.mjs）是**进程启动时 import 进来的** →
     不重启，它就还是旧代码，页面上新按钮点下去可能 404 或者干脆看不见。

   问题在于**协作者不知道自己是旧的**（他也不会天天想着"要不要重启一下编辑器"）。
   所以这里算一份"启动那一刻的代码指纹"，之后每次问身份时顺手比一次：
   盘上的文件变了 = 你刚拉到了新功能 = 该重启了。

   ⚠ 为什么**不自动重启**：面板里没保存的草稿都在**内存**里（关面板不丢、进程一没就没了）。
   自动重启会把别人正在写的东西弄丢 —— 这种"方便"不能要，只能提醒，让人自己挑时候。
   ------------------------------------------------------------------ */
/** 启动时算指纹要覆盖的文件：编辑器的服务端 + 它跑的那几个工具 */
const EDITOR_CODE_FILES = [
  'tools/editor/server.mjs',
  'tools/git/sync.mjs',
  'tools/git/whoami.mjs',
  'tools/git/activity.mjs',
  'tools/git/merge-json.mjs',
  'tools/git/versions.mjs',
];

/** 每个文件的内容指纹（读不到就记 "(缺)"，别让一个文件缺失把整件事弄崩） */
function editorCodeHashes() {
  const map = new Map();
  for (const rel of EDITOR_CODE_FILES) {
    let hash = '(缺)';
    try {
      hash = createHash('sha1').update(readFileSync(path.join(PROJECT_ROOT, rel))).digest('hex').slice(0, 12);
    } catch {
      /* 文件不在：也算一种状态，改了/补上了都会被看出来 */
    }
    map.set(rel, hash);
  }
  return map;
}

/** 启动那一刻的快照（模块加载时算一次，之后不再动） */
const EDITOR_CODE_AT_BOOT = editorCodeHashes();
const EDITOR_CODE_REV = createHash('sha1')
  .update([...EDITOR_CODE_AT_BOOT].map(([f, h]) => `${f}:${h}`).join('\n'))
  .digest('hex')
  .slice(0, 8);

/**
 * 现在盘上的代码和启动时比，变了没。
 * @returns {{rev:string, stale:boolean, changed:string[], restartHint:string}}
 */
function editorCodeState() {
  const now = editorCodeHashes();
  const changed = [...now].filter(([f, h]) => EDITOR_CODE_AT_BOOT.get(f) !== h).map(([f]) => f);
  return {
    rev: EDITOR_CODE_REV,
    stale: changed.length > 0,
    changed,
    restartHint: changed.length
      ? '这台机器上的编辑器**拉到了新代码**（或者手动改过）：关掉这个编辑器窗口、重新双击 一起写.cmd 才会生效。'
      : '',
  };
}

/* ------------------------------------------------------------------
   远端同步（2026-10-05）：编辑器页面上那个「拉远端」按钮

   站点的内容不止一个人在改：另一位会推文章，接入的机器人也会定时往里写稿。
   启动器那边开工前会自己同步一次，但**编辑器开着的时候**也可能是别人刚推了东西 ——
   这时候得有一个按钮能当场拉下来，而不是让人关掉编辑器去启动器里点一圈。

   为什么走子进程：`git fetch` 慢起来好几秒，而编辑器服务是单线程的，
   同步执行会把「保存 / 预览 / 上传」全都堵住。子进程里跑的就是启动器
   「发布上线」用的那一份实现（tools/git/sync.mjs），所以两条路的行为永远一致。

   机读结果：那个脚本在 `--json` 下会多打一行 `[result] {…}`，这里把它摘出来；
   剩下的日志原文一起回给前端，出问题时能照着念。
   ------------------------------------------------------------------ */
async function runGitCli(cmd, { json = false, timeout = 180000, extra = [] } = {}) {
  const args = [cmd, ...extra];
  if (json) args.push('--json');
  return await runNodeTool(path.join(PROJECT_ROOT, 'tools', 'git', 'sync.mjs'), args, { timeout });
}

/**
 * 跑一个 tools/ 下的命令行工具，把它的 `[result] {…}` 那一行读回来。
 *
 * 为什么都走子进程：`git fetch` / `git log` 慢起来好几秒，而编辑器服务是单线程的 ——
 * 同步跑会把「保存 / 预览 / 上传」全堵住（拉远端那条路 2026-10-05 就是这么定的）。
 * 机读约定也一样：脚本在 `--json` 下最后多打一行 `[result] {…}`，这里摘出来，
 * 剩下的日志原文一起回给前端，出问题时能照着念。
 */
async function runNodeTool(script, args = [], { timeout = 180000 } = {}) {
  return await new Promise((resolve) => {
    let child;
    try {
      child = spawn(process.execPath, [script, ...args], {
        cwd: PROJECT_ROOT,
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
      });
    } catch (err) {
      resolve({ result: null, output: `跑不起来：${err.message}`, message: '' });
      return;
    }

    let out = '';
    const keep = (buf) => {
      out += buf.toString('utf8');
      if (out.length > 20000) out = out.slice(-20000);
    };
    child.stdout.on('data', keep);
    child.stderr.on('data', keep);

    const timer = setTimeout(() => {
      try { child.kill(); } catch { /* 已经没了 */ }
    }, timeout);

    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({ result: null, output: `跑不起来：${err.message}`, message: '' });
    });

    child.on('close', () => {
      clearTimeout(timer);
      const lines = out.split('\n');
      const marker = [...lines].reverse().find((l) => l.startsWith('[result] '));
      let result = null;
      if (marker) {
        try { result = JSON.parse(marker.slice('[result] '.length)); } catch { result = null; }
      }
      // 给人看的那段：去掉机读那一行
      const message = lines.filter((l) => !l.startsWith('[result] ')).join('\n').trim();
      resolve({ result, output: out, message });
    });
  });
}

/*
  远端探针：让右上角「拉远端 (N)」那个数字**保持新鲜**。

  ⚠ 以前只在服务启动那一刻探一次（2026-10-05 的第一版）。可编辑器常常开着好几个小时，
  机器人这期间推了新日记的话，网站上已经能看到了，编辑器却还停在旧数字上，
  右上角那个按钮也就不亮 —— 用户看到的现象正是「网站都更新了，编辑器没反应」。
  现在：启动探一次，之后每 5 分钟静默探一次（只更新本地的远端记录，不碰工作区）。

  ⚠ 走 CLI（tools/git/sync.mjs fetch）而不是裸 spawn('git', ['fetch'], { windowsHide: true })：
  那份实现里有「代理连不上就自动改直连」的处理 —— 本机 git config 里写着
  http.proxy=127.0.0.1:7890，Clash 一关，裸 git fetch 必然失败，角标就永远停在旧数字。
*/
const FETCH_EVERY_MS = 5 * 60 * 1000;
/**
 * 共享编辑器（2026-10-12）：页面自己要求探远端时（前台轮询、切回标签页）的最小间隔。
 * 一分钟探一次是"够实时"和"别把 GitHub 当轮询靶子"之间的折中 —— 每次 fetch
 * 只走一次协商，很轻，但也没必要更密（真要更快只有常驻服务端推送那条路，见 activity.mjs）。
 */
const COLLAB_FETCH_GAP_MS = 45 * 1000;
let lastFetch = { at: 0, ok: null, behind: null };
let fetching = false;

function fetchRemoteInBackground(minGapMs = 0) {
  if (fetching) return;   // 上一次还没回来就别叠着探
  if (minGapMs > 0 && Date.now() - Number(lastFetch.at || 0) < minGapMs) return;
  fetching = true;
  runGitCli('fetch', { json: true, timeout: 60000 })
    .then((r) => {
      lastFetch = {
        at: Date.now(),
        ok: r?.result?.code === 'ok',
        behind: typeof r?.result?.behind === 'number' ? r.result.behind : null,
      };
    })
    .catch(() => { lastFetch = { at: Date.now(), ok: false, behind: null }; })
    .finally(() => { fetching = false; });
}

/** 启动时探一次，之后每 5 分钟一次；定时器 unref，不拖着进程不让退 */
function startRemoteWatch() {
  fetchRemoteInBackground();
  const timer = setInterval(fetchRemoteInBackground, FETCH_EVERY_MS);
  if (typeof timer.unref === 'function') timer.unref();
  return timer;
}

/**
 * 「现在是谁」——编辑器里**一律不许在请求里起 gh**（见 whoami.mjs 那段说明）。
 * 只用本机身份文件 + `.tmp/whoami-cache.json`（由 warmIdentity 在后台捂热）+ git config，
 * 三条都是几毫秒的事；问不出来就先当"身份未知"，下一次请求就有了。
 */
const whoami = () => whoamiMe({ allowGh: false });
/** 上一次在后台捂身份缓存的时间（10 分钟内不重复起进程） */
let identityWarmAt = 0;
/**
 * 后台把用户名缓存捂热：起一个 whoami CLI 子进程（`--refresh` 会去问一次性 gh 并写缓存）。
 * 为什么走子进程：gh 慢起来好几秒，而这个调用**绝不能**出现在请求处理里（会把编辑器堵住）。
 */
function warmIdentity() {
  if (Date.now() - identityWarmAt < 10 * 60 * 1000) return;
  identityWarmAt = Date.now();
  try {
    const child = spawn(process.execPath, [path.join(PROJECT_ROOT, 'tools', 'git', 'whoami.mjs'), '--refresh', '--json'], {
      cwd: PROJECT_ROOT,
      stdio: 'ignore',
      windowsHide: true,
      detached: true,
    });
    child.unref();
  } catch {
    /* 起不来就算了：下次打开面板再试（界面会先说"身份未知"） */
  }
}

/** RFC3339 之类的字符串可能带毫秒；统一 YYYY-MM-DD HH:mm */
function pad2(n) {
  return String(n).padStart(2, '0');
}

/* ------------------------------------------------------------------
   共享编辑器用的几个小工具（2026-10-12）
   ------------------------------------------------------------------ */

/** 北京时间「YYYY-MM-DD HH:mm」—— 这个仓库里给人看的时间一律用它 */
function beijingStamp(ms = Date.now()) {
  const d = new Date(ms + 8 * 3600 * 1000);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())} ${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
}

/** 自动写的提交说明：和启动器一直以来的样子一致（「更新内容 日期 时间：改了哪几块」） */
function defaultPublishMessage(panels = [], tail = '') {
  const list = (panels || []).filter(Boolean).slice(0, 4).join('、');
  const detail = [list, tail].filter(Boolean).join(' · ');
  const head = `更新内容 ${beijingStamp()}${detail ? `：${detail}` : ''}`;
  /*
    顺手把「这次改过哪几页」拼进提交说明（2026-10-13 加）。
    这一段就是「近期更新」的**数据来源** —— 站点构建时从 git log 里读它
    （tools/git/recent-pages.mjs）。写进提交说明而不是写一份共享数据文件，
    是为了让"两个人各改各的页面"从结构上不可能冲突：各写各的提交说明。
  */
  const block = formatPageBlock(readSessionPages());
  return block ? `${head}\n\n${block}` : head;
}

/** 这台机器上有没有构建环境（node_modules 里的 astro） */
async function hasBuildEnv() {
  try {
    await fs.access(path.join(PROJECT_ROOT, 'node_modules', 'astro', 'bin', 'astro.mjs'));
    return true;
  } catch {
    return false;
  }
}

/**
 * 推流前先在本机构建一遍 —— **但缺构建环境不算失败**。
 *
 * 协作者第一次 clone 下来时 node_modules 是空的（要 pnpm install 才有）。
 * 那时候不该拦着他推流：GitHub Actions 那边还会构建一次，**构建不过就不会上线**
 * （线上还是上一版），所以他推上去最坏也只是"这次没生效"，不会把站点弄坏。
 * 而构建环境齐全时，这一步能提前把错误摁在本地 —— 省一次"推上去了但没生效"。
 */
async function buildOrSkip() {
  if (!(await hasBuildEnv())) {
    return {
      skipped: true,
      env: false,
      why: '这台机器没装构建依赖（node_modules），本机没构建；GitHub 上还会构建一次，构建不过就不会上线。'
        + '想看本地预览的话，在仓库目录里跑一次 pnpm install。',
    };
  }
  try {
    const r = await runBuild();
    return { built: true, ms: r.ms, output: r.output, env: true };
  } catch (err) {
    return { failed: true, env: true, error: String(err?.message || err), output: String(err?.data || '') };
  }
}

/**
 * 「版本回滚只有站长能用」的闸门。
 * 页面上不摆这个面板是**方便**（协作者不该看到按不动的东西），
 * 这里再挡一道才是**安全** —— 面板是能手动调接口绕过去的。
 */
function requireOwner() {
  const who = whoami();
  if (who.owner !== true) {
    const why = !who.login
      ? '这台机器还没填 GitHub 用户名'
      : !who.origin.owner
        ? `这个仓库的 origin 不是 GitHub 地址（现在是「${who.origin.url || '空'}」），认不出仓库所属者`
        : `这台机器认到的身份是「${who.login}」，仓库所属者是「${who.ownerLogin}」`;
    throw httpError(403, `版本回滚只有站长本人的编辑器能用（${why}）。`
      + '如果你是站长：在「协作」面板里把 GitHub 用户名填对；'
      + '如果 origin 不是 GitHub 地址（本地克隆 / 镜像），勾上那个「这台机器就是站长」。');
  }
  return who;
}

function formatDateParts(d) {
  return {
    date: `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`,
    time: `${pad2(d.getHours())}:${pad2(d.getMinutes())}`,
  };
}

/** 把各种来源的日期值统一成 "YYYY-MM-DD" 或 "YYYY-MM-DD HH:mm" */
function normalizeDateValue(value) {
  if (value === undefined || value === null || value === '') return '';
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return '';
    const { date, time } = formatDateParts(value);
    return time === '00:00' ? date : `${date} ${time}`;
  }
  const raw = String(value).trim();
  if (raw === '') return '';
  let m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::\d{2})?)?/.exec(raw);
  if (m) {
    const [, y, mo, d, h, mi] = m;
    if (h === undefined) return `${y}-${mo}-${d}`;
    return h === '00' && mi === '00' ? `${y}-${mo}-${d}` : `${y}-${mo}-${d} ${h}:${mi}`;
  }
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) return normalizeDateValue(parsed);
  return '';
}

/** 用于排序的时间戳，取不到就给 0（排最后） */
function dateToTime(value) {
  const s = normalizeDateValue(value);
  if (!s) return 0;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?$/.exec(s);
  if (!m) return 0;
  const [, y, mo, d, h = '00', mi = '00'] = m;
  return new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), 0, 0).getTime();
}

// ---------------------------------------------------------------
// frontmatter：极简 YAML 读写
// 只需要支持 schema 里那几种标量 + 字符串数组，所以自己写一小份，
// 免得为了跑一个编辑器去装 js-yaml。
// ---------------------------------------------------------------

/** 去掉一层引号并还原转义 */
function unquote(raw) {
  const s = raw.trim();
  if (s.length >= 2 && s.startsWith("'") && s.endsWith("'")) {
    return s.slice(1, -1).replace(/''/g, "'");
  }
  if (s.length >= 2 && s.startsWith('"') && s.endsWith('"')) {
    return s
      .slice(1, -1)
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, '\r')
      .replace(/\\t/g, '\t')
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, '\\');
  }
  return s;
}

function parseScalar(raw) {
  const s = raw.trim();
  if (s === '') return '';
  if (s.startsWith('[')) return parseFlowArray(s);
  if (s.startsWith("'") || s.startsWith('"')) return unquote(s);
  if (s === '~' || s === 'null' || s === 'Null' || s === 'NULL') return null;
  if (s === 'true' || s === 'True' || s === 'TRUE') return true;
  if (s === 'false' || s === 'False' || s === 'FALSE') return false;
  if (/^[+-]?\d+$/.test(s)) return Number(s);
  if (/^[+-]?(\d+\.\d*|\.\d+)$/.test(s)) return Number(s);
  return s;
}

/** 解析 [a, b, 'c, d'] 这种流式数组 */
function parseFlowArray(s) {
  const inner = s.replace(/^\[/, '').replace(/\]$/, '');
  const out = [];
  let buf = '';
  let quote = null;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (quote) {
      buf += ch;
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      buf += ch;
      continue;
    }
    if (ch === ',') {
      out.push(buf);
      buf = '';
      continue;
    }
    buf += ch;
  }
  if (buf.trim() !== '' || out.length) out.push(buf);
  return out.map((item) => parseScalar(item)).filter((v) => v !== '' && v !== null);
}

/**
 * 只解析顶层 key，够用即可（我们的 schema 没有嵌套）。
 */
function parseYamlBlock(lines) {
  const data = {};
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) {
      i++;
      continue;
    }
    const m = /^([A-Za-z_][\w.-]*)[ \t]*:[ \t]*(.*)$/.exec(line);
    if (!m) {
      i++;
      continue;
    }
    const key = m[1];
    let value = m[2];

    // key: 后面空着，可能是块状数组
    if (value.trim() === '') {
      const items = [];
      let j = i + 1;
      while (j < lines.length && /^[ \t]*-([ \t]+|$)/.test(lines[j])) {
        items.push(unquote(lines[j].replace(/^[ \t]*-[ \t]*/, '').trim()));
        j++;
      }
      if (items.length) {
        data[key] = items;
        i = j;
        continue;
      }
      data[key] = '';
      i++;
      continue;
    }

    value = value.trim();
    // 非引号包裹时，砍掉行尾注释
    if (!value.startsWith("'") && !value.startsWith('"')) {
      const hash = value.search(/[ \t]#/);
      if (hash !== -1) value = value.slice(0, hash).trim();
    }
    data[key] = parseScalar(value);
    i++;
  }
  return data;
}

/** 拆出 frontmatter 与正文 */
function parseFrontmatter(raw) {
  const text = String(raw ?? '')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n');
  if (!/^---[ \t]*\n/.test(text)) return { data: {}, body: text.trim() === '' ? '' : cleanBody(text) };

  const lines = text.split('\n');
  let end = -1;
  for (let i = 1; i < lines.length; i++) {
    if (/^(---|\.\.\.)[ \t]*$/.test(lines[i])) {
      end = i;
      break;
    }
  }
  if (end === -1) return { data: {}, body: cleanBody(text) };

  const data = parseYamlBlock(lines.slice(1, end));
  const body = cleanBody(lines.slice(end + 1).join('\n'));
  return { data, body };
}

/** 正文的规范形式：LF 换行、去掉首尾空行 */
function cleanBody(text) {
  return String(text ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/^\n+/, '')
    .replace(/[ \t\n]+$/, '');
}

/** 判断一个字符串写成 YAML 标量时要不要加引号 */
function needsQuote(s) {
  if (s === '') return true;
  if (/^\s|\s$/.test(s)) return true;
  if (/[\n\r\t]/.test(s)) return true;
  if (/^[-?:,[\]{}#&*!|>'"%@`]/.test(s)) return true;
  if (/[:#] |:$/.test(s)) return true;
  if (/[,[\]{}]/.test(s)) return true;
  if (/^(true|false|null|yes|no|on|off|~)$/i.test(s)) return true;
  if (/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(s)) return true;
  return false;
}

function yamlScalar(value) {
  const s = String(value ?? '');
  if (s.includes('\n') || s.includes('\r') || s.includes('\t')) {
    const escaped = s
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/\n/g, '\\n')
      .replace(/\r/g, '\\r')
      .replace(/\t/g, '\\t');
    return `"${escaped}"`;
  }
  if (needsQuote(s)) return `'${s.replace(/'/g, "''")}'`;
  return s;
}

/** 日期写成 2026-09-14 或 2026-09-14 20:30，直接用裸标量 */
function yamlDate(value) {
  const s = normalizeDateValue(value);
  if (!s) return yamlScalar('');
  return s;
}

function yamlArray(list) {
  const items = Array.isArray(list) ? list.map((v) => String(v)).filter((v) => v !== '') : [];
  if (!items.length) return '[]';
  const flow = `[${items.map(yamlScalar).join(', ')}]`;
  if (flow.length <= 88) return flow;
  return `\n${items.map((v) => `  - ${yamlScalar(v)}`).join('\n')}`;
}

// ---------------------------------------------------------------
// 内容目录与文件路径安全
// ---------------------------------------------------------------

function collectionDir(type) {
  return path.resolve(PROJECT_ROOT, TYPES[type].dir);
}

function assertType(type) {
  if (typeof type !== 'string' || !TYPE_IDS.includes(type)) {
    throw httpError(400, `type 只能是 ${TYPE_IDS.join(' 或 ')}`);
  }
  return type;
}

/**
 * 把请求里的 file 变成绝对路径，并做严格的安全校验。
 *
 * 规则：文件名只能是纯文件名（basename），出现 .. / 路径分隔符 / 绝对路径
 * / 盘符 / 空字节，一律 400。最后再用 path.resolve 复核一次，确保结果
 * 真的落在允许的内容目录里。
 */
function resolveContentFile(type, file) {
  assertType(type);
  if (typeof file !== 'string') throw httpError(400, 'file 必须是字符串');
  const raw = file.trim();
  if (raw === '') throw httpError(400, 'file 不能为空');

  if (raw.includes('..')) throw httpError(400, 'file 不允许包含 ..');
  if (raw.includes('/') || raw.includes('\\')) throw httpError(400, 'file 不允许包含路径分隔符');
  if (path.isAbsolute(raw) || /^[A-Za-z]:/.test(raw)) throw httpError(400, 'file 不允许是绝对路径');
  if (/[\u0000-\u001f]/.test(raw)) throw httpError(400, 'file 含非法字符');
  if (raw.length > 200) throw httpError(400, 'file 太长');

  const base = path.basename(raw);
  if (base !== raw || base === '' || base === '.' ) throw httpError(400, 'file 不是合法的文件名');
  if (!base.toLowerCase().endsWith('.md')) throw httpError(400, 'file 必须以 .md 结尾');

  const dir = collectionDir(type);
  const abs = path.resolve(dir, base);
  const rel = path.relative(dir, abs);
  if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw httpError(400, 'file 越出了内容目录');
  }
  return { dir, abs, base };
}

// ---------------------------------------------------------------
// 内容读写
// ---------------------------------------------------------------

/** 按 schema 规范化前端传来的 frontmatter */
function normalizeFrontmatter(type, raw) {
  assertType(type);
  const src = raw && typeof raw === 'object' ? raw : {};

  const fm = {
    title: String(src.title ?? '').trim(),
    date: normalizeDateValue(src.date),
  };

  // 封面图：文章和手记都支持（content.config.ts 里两边都有 cover），
  // 所以放在分支外面 —— 忘了放就是「编辑器里传了图、保存后没了」。
  const cover = String(src.cover ?? '').trim();
  if (cover) fm.cover = cover;

  if (type === 'posts') {
    const updated = normalizeDateValue(src.updated);
    if (updated) fm.updated = updated;
    const summary = String(src.summary ?? '').trim();
    if (summary) fm.summary = summary;
    fm.tags = toStringArray(src.tags);
    fm.draft = toBoolean(src.draft);
    fm.pinned = toNumber(src.pinned, 0);
  } else {
    const week = String(src.week ?? '').trim();
    if (week) fm.week = week;
    const mood = String(src.mood ?? '').trim();
    if (mood) fm.mood = mood;
    fm.tags = toStringArray(src.tags);
    fm.draft = toBoolean(src.draft);
  }

  if (!fm.title) throw httpError(400, 'title 不能为空');
  if (!fm.date) throw httpError(400, 'date 不能为空，且要写成 2026-09-14 或 2026-09-14 20:30');

  /*
    所属子版块（文章的归类关系）。
    这是个字段白名单 —— 不在这里显式保留的字段会被整个丢掉。
    早先就漏了这一个，于是编辑器里勾完保存、subs 在写文件时被扔掉，
    重开勾选框全空，网页上对应的位置也永远找不到文章。
    两种栏目都支持，所以放在分支外面。
  */
  fm.subs = toStringArray(src.subs);

  /*
    「认领这一天」（2026-10-06）：勾了才写 calendar: true —— 首页「涣源溪水钟」上
    这一天的格子会变成可点的（只有这一篇就直接进这篇，多篇进 /day/<日期>/）。
    ⚠ 跟 subs 一样是**白名单**里的一员：不在这里显式保留，编辑器保存一次就把用户
    勾的那个勾抹掉了。两种栏目都支持，所以放在分支外面。
  */
  if (toBoolean(src.calendar)) fm.calendar = true;

  return fm;
}

function toStringArray(value) {
  if (Array.isArray(value)) {
    return value.map((v) => String(v).trim()).filter((v) => v !== '');
  }
  if (typeof value === 'string') {
    return value
      .split(/[,，]/)
      .map((v) => v.trim())
      .filter((v) => v !== '');
  }
  return [];
}

function toBoolean(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  const s = String(value ?? '').trim().toLowerCase();
  return s === 'true' || s === '1' || s === 'yes' || s === 'on';
}

function toNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/** 把规范化后的对象写成 frontmatter 文本（不含 --- 分隔行） */
function serializeFrontmatter(type, fm) {
  const lines = [];
  lines.push(`title: ${yamlScalar(fm.title)}`);
  lines.push(`date: ${yamlDate(fm.date)}`);

  if (type === 'posts') {
    if (fm.updated) lines.push(`updated: ${yamlDate(fm.updated)}`);
    if (fm.summary) lines.push(`summary: ${yamlScalar(fm.summary)}`);
    lines.push(`tags: ${yamlArray(fm.tags)}`);
    if (fm.cover) lines.push(`cover: ${yamlScalar(fm.cover)}`);
    lines.push(`draft: ${fm.draft ? 'true' : 'false'}`);
    lines.push(`pinned: ${toNumber(fm.pinned, 0)}`);
  } else {
    if (fm.week) lines.push(`week: ${yamlScalar(fm.week)}`);
    if (fm.mood) lines.push(`mood: ${yamlScalar(fm.mood)}`);
    lines.push(`tags: ${yamlArray(fm.tags)}`);
    // 手记也能有封面（content.config.ts 里加了 cover）
    if (fm.cover) lines.push(`cover: ${yamlScalar(fm.cover)}`);
    lines.push(`draft: ${fm.draft ? 'true' : 'false'}`);
  }

  // 所属子版块：空数组不写，免得每篇都挂一行没用的 subs: []
  if (fm.subs && fm.subs.length) {
    lines.push(`subs: ${yamlArray(fm.subs)}`);
  }

  // 认领这一天：只有勾了才写（不写 = 没认领，schema 默认 false）
  if (fm.calendar) lines.push('calendar: true');

  return lines.join('\n');
}

function buildFileContent(type, frontmatter, body) {
  return `---\n${serializeFrontmatter(type, frontmatter)}\n---\n\n${cleanBody(body)}\n`;
}

/** 从 frontmatter 里推导文件名（新文章用） */
function generateFileName(type, fm) {
  let base = String(fm.title ?? '')
    .toLowerCase()
    .trim()
    .replace(/['"`]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/[^\w\u4e00-\u9fff-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)
    .replace(/^-|-$/g, '');

  if (!base) {
    const t = dateToTime(fm.date) || Date.now();
    const d = new Date(t);
    base = `${type === 'notes' ? 'note' : 'post'}-${formatDateParts(d).date}-${formatDateParts(d).time.replace(':', '')}`;
  }
  return `${base}.md`;
}

/** 名字被占用时换一个，例如 hello-world-2.md */
async function suggestAlternative(dir, base) {
  const ext = path.extname(base);
  const stem = base.slice(0, base.length - ext.length);
  for (let i = 2; i < 200; i++) {
    const candidate = `${stem}-${i}${ext}`;
    if (!(await exists(path.join(dir, candidate)))) return candidate;
  }
  return `${stem}-${Date.now()}${ext}`;
}

async function exists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function listItems(type) {
  assertType(type);
  const dir = collectionDir(type);
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch (err) {
    // 目录不存在或空目录：返回空数组，不要崩
    if (err && (err.code === 'ENOENT' || err.code === 'ENOTDIR')) return [];
    throw err;
  }

  const items = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (!entry.name.toLowerCase().endsWith('.md')) continue;
    const abs = path.join(dir, entry.name);
    try {
      const [raw, stat] = await Promise.all([fs.readFile(abs, 'utf8'), fs.stat(abs)]);
      const { data } = parseFrontmatter(raw);
      items.push({
        file: entry.name,
        slug: entry.name.replace(/\.md$/i, ''),
        title: String(data.title ?? entry.name.replace(/\.md$/i, '')),
        date: normalizeDateValue(data.date),
        tags: toStringArray(data.tags),
        draft: toBoolean(data.draft),
        summary: data.summary === undefined || data.summary === null ? '' : String(data.summary),
        mtime: stat.mtimeMs,
        _sort: dateToTime(data.date) || stat.mtimeMs,
      });
    } catch {
      // 单个文件读不动就跳过，不影响整个列表
      continue;
    }
  }

  items.sort((a, b) => {
    if (b._sort !== a._sort) return b._sort - a._sort;
    if (b.mtime !== a.mtime) return b.mtime - a.mtime;
    return a.file.localeCompare(b.file);
  });

  return items.map(({ _sort, ...rest }) => rest);
}

async function readItem(type, file) {
  const { dir, abs, base } = resolveContentFile(type, file);
  let raw;
  try {
    raw = await fs.readFile(abs, 'utf8');
  } catch (err) {
    if (err && err.code === 'ENOENT') throw httpError(404, `找不到文件 ${base}`);
    throw err;
  }
  const { data, body } = parseFrontmatter(raw);
  const frontmatter = normalizeFrontmatterSafe(type, data);
  return { file: base, frontmatter, body, dir, rev: revOf(raw) };
}

/*
  「这一份是我读到的那一份」的指纹（2026-10-05）。

  站点的内容不止一个人在改：另一位会推文章，接入的机器人也会定时往里写稿。
  编辑器以前是「读进来 → 改 → 整个文件写回去」，中间不检查磁盘上的那一份有没有
  变过 —— 如果这期间别处改过同一个文件，你一点保存就把对方的改动整段抹掉了。
  这就是 git 世界里「网盘式后写覆盖先写」的那类事故，只是发生在打开编辑器之前。

  所以读文件时算一个内容指纹一起发给浏览器，保存时再算一次：
  两次不一样 = 磁盘上那份被别人动过 = **拒绝这次保存**，让人先看一眼。
  （只有带了指纹的请求才检查；老前端和验收脚本不带 rev，行为不变。）
*/
function revOf(text) {
  return createHash('sha1').update(String(text ?? ''), 'utf8').digest('hex').slice(0, 16);
}

/**
 * 保存前比一下指纹：磁盘上那份还是不是「浏览器读到的那一份」。
 * 返回 null = 可以写；返回一个对象 = 拒绝，内容会被原样返回给前端。
 *
 * 三条出口：
 *   · 请求里没带 rev（老前端 / 验收脚本 / 新建文件）→ 不检查，保持旧行为
 *   · 带了 rev 而且 `force: true`（用户在弹窗里明确选了「就用我这份覆盖」）→ 放行
 *   · 带了 rev 但对不上 → 409，并带上磁盘上现在那份的指纹（前端可以据此重试）
 */
async function checkStale(type, base, payload) {
  const rev = typeof payload?.rev === 'string' ? payload.rev.trim() : '';
  if (!rev) return null;
  if (payload?.force === true) return null;

  const { abs } = resolveContentFile(type, base);
  let raw = null;
  try {
    raw = await fs.readFile(abs, 'utf8');
  } catch (err) {
    if (!err || err.code !== 'ENOENT') throw err;
  }
  if (raw === null) {
    return {
      ok: false,
      stale: true,
      missing: true,
      error: `${base} 已经不在了（被别处删掉或改名了）。要用你屏幕上这一份重新建出来吗？`,
    };
  }
  const nowRev = revOf(raw);
  if (nowRev === rev) return null;
  return {
    ok: false,
    stale: true,
    rev: nowRev,
    error: `${base} 在别处被改过了（可能是机器人或另一台电脑刚推上来的），`
      + '为避免覆盖别人写的内容，这次保存被拒绝了',
  };
}

/*
  ------------------------------------------------------------------
  「整份 JSON 被谁先写了一步」的闸门（2026-10-12 加，共享编辑器）

  用户 2026-10-12 的要求（原话）：
    「可以让我的 github 的 Collaborators 使用和我同款的编辑器 和我进行共创 …
      因为可能会有多人实时同步进行编辑」

  上面那个 checkStale() 只护住了**文章和手记**（一份一个 .md 文件）。
  但站点的数据面板 —— 冰山图、页面 / 子版块、精华、时间轴、导航、公告、文案… ——
  全都是「读一整份 JSON → 在页面上改 → 整份写回去」。两个人同时开着同一个面板时：

    我 10:00 打开冰山面板（内存里是那一份 10:00 的快照）
    对方 10:05 保存 → 推流 → 10:06 我这边的目录（如果刚拉过）已经变了
    我 10:07 点保存 → **整份写回** → 对方 10:05 那一步的改动被整段抹掉

  这是共享编辑器里最隐蔽的一种丢数据：没有任何报错，对方的改动就这么没了。
  所以数据面板也照文章那条路走：读的时候带一个内容指纹（rev），
  保存时原样带回来；对不上就 409，让页面弹窗问一句"是重新载入，还是用我这份覆盖"。

  三条出口和 checkStale() 一模一样（没带 rev 就不检查 —— 老页面、验收脚本、
  手搓的请求行为一点不变；`force: true` = 用户在弹窗里明确选了覆盖）。
  ------------------------------------------------------------------
*/

/**
 * 这个接口写的是哪份数据文件（不是数据面板的接口就返回 null）。
 * ⚠ 写成函数而不是模块级常量：下面那些 *_FILE 常量定义在几千行之后，
 *   模块级引用会踩到「暂时性死区」。
 *
 * ⚠⚠ **接口带不带 rev，要和前端对不对得上**（2026-10-12 踩过）：
 *   指纹闸的规矩是"GET 时把 rev 一起发下去，保存时原样送回来"。
 *   可是面板的草稿往往**整份就是那个 GET 响应**（`salonDraft = await res.json()`），
 *   于是它保存时会把自己**读到的那一版**的 rev 送回来 —— 第一次保存没问题，
 *   **第二次就变成"你编辑期间被改过"**（其实是自己刚写的那一次），
 *   保存直接被 409 挡掉（editor-ui-check 的「多成员编辑」就是这么红的）。
 *   所以只有**前端接好了"存完刷新指纹"**（app.js 的 savePanelData）的那两份才发 rev：
 *     · /api/boards   页面 / 子版块（home-boards.json）—— 条目最多、最容易撞
 *     · /api/iceberg  冰山图（iceberg.json）
 *   别的面板别在这里发 rev，除非同时把前端那一半也接上。
 */
function revGuardFile(route) {
  switch (route) {
    case '/api/boards': return BOARDS_FILE;
    case '/api/iceberg': return ICEBERG_FILE;
    /*
      ⚠ /api/templates 故意**不在**这张表里：它的 POST 是三个动作
      （存成模版 / 改名 / 删掉），各自带一份 rev 反而更容易莫名其妙地撞 409 ——
      而模版是"一次一个人动一下就完了"的小东西，冲突面本来就小。
      页面数据本身（home-boards.json）走的是 /api/boards，那一份是护住的。
    */
    /* /api/liyutang 自己有一份（liyutangRevOf，见那一节），这里不重复 */
    default: return null;
  }
}

/** 某份文件此刻的内容指纹（文件不在就给 null） */
async function fileRev(abs) {
  try {
    return revOf(await fs.readFile(abs, 'utf8'));
  } catch (err) {
    if (!err || err.code !== 'ENOENT') throw err;
    return null;
  }
}

/** 保存前比一下：数据文件还是不是「页面读到的那一份」 */
async function checkDataStale(route, payload) {
  const rev = typeof payload?.rev === 'string' ? payload.rev.trim() : '';
  if (!rev) return null;
  if (payload?.force === true) return null;
  const abs = revGuardFile(route);
  if (!abs) return null;
  const nowRev = await fileRev(abs);
  if (nowRev === null) {
    return { ok: false, stale: true, missing: true, error: '这份数据文件已经不在了（被别处删掉或改名了）' };
  }
  if (nowRev === rev) return null;
  const rel = path.relative(PROJECT_ROOT, abs).split(path.sep).join('/');
  return {
    ok: false,
    stale: true,
    rev: nowRev,
    file: rel,
    error: '这份数据在你编辑的时候被别人改过了（谁改的看「协作」面板里的推流动态）。\n'
      + '现在保存会把对方那部分整段抹掉，所以这次保存被拒绝了。\n'
      + '想先看看对方改了什么：先别保存，按 F5 刷新编辑器页面（它会重新读盘），\n'
      + '再把你刚写的内容补回去；确认自己这份更全，就用弹窗里的「用我这份覆盖」。',
  };
}

/** 读文件时容错：字段缺失也不报错，交给编辑器补全 */
function normalizeFrontmatterSafe(type, data) {
  const fm = {
    title: String(data.title ?? ''),
    date: normalizeDateValue(data.date),
    tags: toStringArray(data.tags),
    draft: toBoolean(data.draft),
    // 所属子版块。这个白名单和写入路径那份是两处独立的名单，
    // 改一处不够 —— 只加写入那份的话，文件里写了 subs 但读回来没有，
    // 表现就是「保存后再打开，勾选又全没了」。
    subs: toStringArray(data.subs),
    /*
      「认领这一天」（2026-10-06）：**同一个坑又踩了一次** ——
      只给写入那份白名单加了 calendar，打开文章时读回来却没有，
      表现是"文件里明明写着 calendar: true，编辑器里勾选框却是空的，
      再保存一次就把勾抹掉了"。两处都得有。
    */
    calendar: toBoolean(data.calendar),
  };
  /*
    封面：**两种栏目都有**（写入那份早就放到分支外面了，见上面的注释）。
    这里以前只在 posts 分支里设，于是手记打开时封面永远是空的 —— 顺手补上。
  */
  fm.cover = data.cover === undefined || data.cover === null ? '' : String(data.cover);
  if (type === 'posts') {
    fm.summary = data.summary === undefined || data.summary === null ? '' : String(data.summary);
    fm.pinned = toNumber(data.pinned, 0);
    const updated = normalizeDateValue(data.updated);
    fm.updated = updated || '';
  } else {
    fm.week = data.week === undefined || data.week === null ? '' : String(data.week);
    fm.mood = data.mood === undefined || data.mood === null ? '' : String(data.mood);
  }
  return fm;
}

// ---------------------------------------------------------------
// 站点配置：从 src/site.config.ts 里轻量读取三个字段
// ---------------------------------------------------------------

const SITE_FALLBACK = { title: '本地内容编辑器', author: '', tagline: '' };

/**
 * 站点身份（编辑器的品牌条要显示）。
 *
 * ⚠ 2026-10-11：`tagline` / `description` 现在已经**不住在 site.config.ts 里**了 ——
 * 它们搬进了 `src/data/site-copy.json`（编辑器「文案」面板写它，见下面 SITE_COPY_FILE）。
 * site.config.ts 里那两行现在是 `copyText(siteCopy.site?.tagline)` 这种**读 JSON 的表达式**，
 * 再用老的正则去抠会抠出一串代码（原来就是这么抠的），所以这里改成从 JSON 读。
 */
async function readSiteInfo() {
  const fallback = { ...SITE_FALLBACK };
  try {
    const raw = await fs.readFile(path.join(PROJECT_ROOT, 'src', 'site.config.ts'), 'utf8');
    const pick = (key) => {
      const re = new RegExp(`(?:^|[\\s{,])${key}\\s*:\\s*(['"\`])((?:\\\\.|(?!\\1)[\\s\\S])*?)\\1`);
      const m = re.exec(raw);
      if (!m) return undefined;
      return m[2].replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\\\/g, '\\');
    };
    fallback.title = pick('title') || SITE_FALLBACK.title;
    fallback.author = pick('author') || SITE_FALLBACK.author;
  } catch {
    /* 读不到就用兜底 */
  }
  try {
    const copy = await readSiteCopy();
    fallback.tagline = String(copy?.site?.tagline ?? '').trim() || SITE_FALLBACK.tagline;
  } catch {
    /* 读不到就用兜底 */
  }
  return fallback;
}

// ---------------------------------------------------------------
// 请求体读取（带上限；图片/音频不走这里）
// ---------------------------------------------------------------

/**
 * 读请求体（带上限；图片/音频不走这里）。
 *
 * ⚠ 同一次请求只读一遍：**共享编辑器（2026-10-12）以后，服务端要先读一次请求体
 *   做「这份数据是不是被别人改过了」的检查，然后路由里再读一次**。
 *   req 是个流，读第二遍会读到空 —— 所以这里把 promise 挂在 req 上，
 *   第二次调用拿到的是同一份结果（见 handleApi 里的 REV_GUARD）。
 */
function readBody(req, limit = MAX_BODY_BYTES, label = '请求体') {
  if (req.__bodyPromise) return req.__bodyPromise;
  req.__bodyPromise = new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let done = false;
    req.on('data', (chunk) => {
      if (done) {
        // 已经回 413 了，剩下的继续读掉再丢，
        // 免得客户端拿到 ECONNRESET 而不是那个 413 响应
        return;
      }
      size += chunk.length;
      if (size > limit) {
        done = true;
        chunks.length = 0;
        reject(httpError(413, `${label}超过 ${Math.round(limit / 1024 / 1024)}MB 上限`));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (done) return;
      done = true;
      const text = Buffer.concat(chunks).toString('utf8');
      if (!text.trim()) return resolve({});
      try {
        resolve(JSON.parse(text));
      } catch {
        reject(httpError(400, '请求体不是合法的 JSON'));
      }
    });
    req.on('error', (err) => {
      if (done) return;
      done = true;
      reject(err);
    });
  });
  return req.__bodyPromise;
}

// ---------------------------------------------------------------
// 上传
// ---------------------------------------------------------------

function sanitizeUploadName(name, ext) {
  let stem = path.basename(String(name ?? 'image'));
  stem = stem.replace(/\.[^.]*$/, '');
  stem = stem
    .replace(/[^\w\u4e00-\u9fff.-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
    .slice(0, 48);
  if (!stem) stem = 'image';
  const d = new Date();
  const { date, time } = formatDateParts(d);
  const stamp = `${date.replace(/-/g, '')}-${time.replace(':', '')}`;
  const rand = randomBytes(2).toString('hex');
  return `${stamp}-${rand}-${stem}${ext}`;
}

/**
 * 压一遍 + 落盘 + 登记清单。**两条上传路共用这一份**（原始二进制 / 老的 base64 JSON）。
 *
 * 落盘之前先压（tools/images/optimize.mjs 的 compressUpload）：
 *   jpg → mozjpeg q82、png → 比一比（无损 WebP / WebP q80 / 重新压的 PNG）、
 *   webp → q80、gif → 动图 WebP。全都限宽 1920、按 EXIF 摆正、去元数据。
 * 以前这里是把上传的字节原样写进去的 —— 手机拍的 4MB 照片进了仓库就是 4MB，
 * 页面也就真的去下 4MB。压缩失败绝不让上传失败：退回原图。
 *
 * 压完顺手跑一次图片管线，这张新图立刻就有 WebP/AVIF 多尺寸和模糊占位，
 * 编辑器里马上插入引用也不会漏掉优化。
 */
async function storeUploadedImage(raw, name, ext, mime) {
  let out = { buf: raw, ext, before: raw.length, after: raw.length, note: '未压缩' };
  try {
    const mod = await import('../../tools/images/optimize.mjs');
    out = await mod.compressUpload(raw, ext, mime);
  } catch (err) {
    out = { buf: raw, ext, before: raw.length, after: raw.length, note: `压缩模块没起来（${err.message}）` };
  }

  const filename = sanitizeUploadName(name, out.ext);
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, filename), out.buf);

  try {
    const mod = await import('../../tools/images/optimize.mjs');
    await mod.optimizeOne(`/img/uploads/${filename}`);
  } catch {
    /* 清单没更新也只是这一张暂时按原图发，不影响上传成功 */
  }

  return {
    ok: true,
    path: `/img/uploads/${filename}`,
    size: out.buf.length,
    before: out.before,
    after: out.after,
    note: out.note,
  };
}

/**
 * 老的那条路：`{ name, dataUrl }` 塞在 JSON 里。
 *
 * 2026-09-28 起前端不再走它（改成原始二进制，见 handleImageUpload），
 * 但继续支持：旧标签页、还有 tools/checks/editor-panels-e2e.mjs 都还在用它。
 * 单张 10MB 的限制已经拿掉了 —— 反正进来就要压，没有理由按原始体积拒收。
 */
async function handleUpload(payload) {
  const name = payload?.name;
  const dataUrl = payload?.dataUrl;
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) {
    throw httpError(400, 'dataUrl 必须是 base64 格式的 data URL');
  }
  const m = /^data:([a-zA-Z0-9.+/-]+);base64,([\s\S]*)$/.exec(dataUrl);
  if (!m) throw httpError(400, '只支持 base64 编码的 data URL');

  const mime = m[1].toLowerCase();
  if (!UPLOAD_MIME.has(mime)) {
    throw httpError(415, `不支持的图片类型 ${mime}，只允许 png / jpeg / gif / webp / svg`);
  }

  const raw = Buffer.from(m[2].replace(/\s+/g, ''), 'base64');
  if (!raw.length) throw httpError(400, '图片内容是空的');
  return await storeUploadedImage(raw, name, UPLOAD_MIME.get(mime), mime);
}

/**
 * 把请求体当原始二进制流边收边写临时文件（图片那条路）。
 *
 * 为什么不像音频那样直接写进 UPLOAD_DIR：图片落盘前还要压一遍，
 * 没压过的原图不该出现在 public/ 里（会被图片管线和构建扫到）。
 * 所以先收进系统临时目录，压完再写正式的进去。
 *
 * 超限时中止、把半个文件删掉，免得临时目录里留残片。
 */
function receiveImage(req, abs, limit, what = '单张图片') {
  return new Promise((resolve, reject) => {
    let size = 0;
    let done = false;
    const out = createWriteStream(abs);

    const fail = (err) => {
      if (done) return;
      done = true;
      req.unpipe(out);
      out.destroy();
      fs.unlink(abs).catch(() => {
        /* 本来就没写出来也无所谓 */
      });
      reject(err);
    };

    req.on('data', (chunk) => {
      if (done) return;
      size += chunk.length;
      if (size > limit) {
        // 剩下的请求体继续读掉再丢，免得客户端拿到 ECONNRESET 而不是那个 413
        req.resume();
        fail(httpError(413, `${what}最多 ${Math.round(limit / 1024 / 1024)}MB（这么大的先裁一下吧）`));
      }
    });
    req.on('error', fail);
    out.on('error', fail);
    out.on('finish', () => {
      if (done) return;
      done = true;
      if (!size) {
        fs.unlink(abs).catch(() => {});
        reject(httpError(400, `${what}是空的`));
        return;
      }
      resolve(size);
    });
    req.pipe(out);
  });
}

/**
 * 上传图片（**现在的主路**）：请求体就是图片本身，`?name=` 带原始文件名。
 *
 * 前端是 `fetch('/api/upload?name=…', { method:'POST', body: file })` ——
 * 不 base64、不进 JSON，所以没有那条 12MB 的请求体上限；
 * 服务端边收边写临时文件，收完读进内存压一遍再落盘。
 */
async function handleImageUpload(req, res, url) {
  const rawName = url.searchParams.get('name') || 'image';
  const base = path.basename(String(rawName));
  const ext = path.extname(base).toLowerCase();
  const ct = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  /* MIME：先认扩展名（浏览器给的 file.type 有时是空的），扩展名不认再看 content-type */
  const extToMime = new Map([...UPLOAD_MIME].map(([mime, e]) => [e, mime]));
  const mime = extToMime.get(ext) || (UPLOAD_MIME.has(ct) ? ct : '');
  if (!mime) {
    // 请求体读掉再丢，免得客户端拿到 ECONNRESET 而不是这个 415
    req.resume();
    throw httpError(
      415,
      `不支持的图片类型 ${ext || ct || '（没有扩展名）'}，只允许 ${[...UPLOAD_MIME.values()].map((e) => e.slice(1)).join(' / ')}`
    );
  }

  const declared = Number(req.headers['content-length'] || 0);
  if (Number.isFinite(declared) && declared > MAX_IMAGE_BYTES) {
    req.resume();
    throw httpError(413, `单张图片最多 ${Math.round(MAX_IMAGE_BYTES / 1024 / 1024)}MB（这么大的图先裁一下吧）`);
  }

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-upload-'));
  const tmp = path.join(tmpDir, `recv${ext || '.bin'}`);
  let raw;
  try {
    await receiveImage(req, tmp, MAX_IMAGE_BYTES);
    raw = await fs.readFile(tmp);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
  return await storeUploadedImage(raw, base, ext, mime);
}


// ---------------------------------------------------------------
// 路由
// ---------------------------------------------------------------

/**
 * 只认「本页面自己发的」写请求（2026-10-12 加，共享编辑器）。
 *
 * 编辑器服务监听 127.0.0.1 且**没有登录**（它本来就是"自己电脑上的工具"）。
 * 以前这没什么：只有你本人在用。共享编辑器以后，协作者的浏览器里也开着这个服务 ——
 * 于是多了一种可能：他随手点开的某个网页，用 JS 往 `http://127.0.0.1:4322/api/...`
 * 发一个跨站 POST（表单、fetch 都能发），把仓库里的数据改掉（读到结果不行，
 * 但"改"这一下是能成的）。
 *
 * 挡法：浏览器对跨站请求一定会带上 `Origin`，而页面自己的请求 Origin 就是本服务的地址。
 *   · 带了 Origin 而且 Host 对不上 → 403；
 *   · `Sec-Fetch-Site: cross-site` 也一并挡掉（老浏览器没有这个头，不影响）；
 *   · **没有 Origin 的请求照旧放行** —— 命令行、验收脚本、curl 都没有这个头，
 *     挡掉它们只会把自动化全打坏，而它们不属于"浏览器里的跨站"这一类风险。
 */
function assertSameOrigin(req) {
  const site = String(req.headers['sec-fetch-site'] || '');
  if (site && site !== 'same-origin' && site !== 'none') {
    throw httpError(403, '这个请求不是编辑器页面自己发的（跨站请求已拒绝）');
  }
  const origin = String(req.headers.origin || '');
  if (!origin) return;
  let host = '';
  try {
    host = new URL(origin).host;
  } catch {
    throw httpError(403, '请求来源看不懂，已拒绝');
  }
  const self = String(req.headers.host || '');
  if (host !== self) throw httpError(403, `这个请求来自 ${host}，不是编辑器页面（已拒绝）`);
}

async function handleApi(req, res, url) {
  const route = url.pathname;

  const mutating = req.method !== 'GET' && req.method !== 'HEAD';
  if (mutating) assertSameOrigin(req);

  /*
    数据面板的「这份数据被别人改过了」闸门（2026-10-12）。
    放在最前面、只读一次请求体：命中就 409 回绝，后面的路由照旧从缓存里拿同一份 body。
  */
  if (req.method === 'POST' && revGuardFile(route)) {
    const payload = await readBody(req);
    const stale = await checkDataStale(route, payload);
    if (stale) return sendJson(res, 409, stale);
  }

  if (route === '/api/bootstrap' && req.method === 'GET') {
    const site = await readSiteInfo();
    return ok(res, {
      site: { title: site.title, author: site.author, tagline: site.tagline },
      types: TYPE_IDS.map((id) => ({ id, label: TYPES[id].label, dir: TYPES[id].dir })),
    });
  }

  if (route === '/api/list' && req.method === 'GET') {
    const type = assertType(url.searchParams.get('type') || 'posts');
    const items = await listItems(type);
    return sendJson(res, 200, items);
  }

  if (route === '/api/item' && req.method === 'GET') {
    const type = assertType(url.searchParams.get('type') || 'posts');
    const file = url.searchParams.get('file') || '';
    const { frontmatter, body, rev } = await readItem(type, file);
    return ok(res, { file: path.basename(file), frontmatter, body, rev });
  }

  if (route === '/api/save' && req.method === 'POST') {
    const payload = await readBody(req);
    const type = assertType(payload.type);
    const rawFile = typeof payload.file === 'string' ? payload.file.trim() : '';
    const frontmatter = normalizeFrontmatter(type, payload.frontmatter);
    const content = buildFileContent(type, frontmatter, payload.body);
    const dir = collectionDir(type);

    let targetBase;
    if (rawFile === '') {
      // 新文件：按 frontmatter 生成文件名
      const generated = generateFileName(type, frontmatter);
      const generatedAbs = path.resolve(dir, generated);
      if (await exists(generatedAbs)) {
        // 目标已存在，且请求里的 file（空）与生成的名字不同 —— 拒绝覆盖别人的文章
        const suggested = await suggestAlternative(dir, generated);
        return sendJson(res, 409, {
          ok: false,
          error: `已存在同名文件 ${generated}，为避免覆盖已有内容已拒绝保存`,
          conflict: generated,
          suggested,
        });
      }
      targetBase = generated;
    } else {
      targetBase = resolveContentFile(type, rawFile).base;
      // 「别把别人刚写的东西盖掉」的闸门，理由见 revOf() 那段注释
      const stale = await checkStale(type, targetBase, payload);
      if (stale) return sendJson(res, 409, stale);
    }

    const { abs } = resolveContentFile(type, targetBase);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(abs, content, 'utf8');
    /*
      记一笔「近期更新」：这一篇文章 / 手记被改过了。
      地址规则和站点一致：`/posts/<文件名去掉 .md>/`（见 src/pages/posts/[...slug].astro
      用的 entry.id，就是相对集合目录的文件名）。
    */
    await noteEdit({
      href: `/${type === 'posts' ? 'posts' : 'notes'}/${targetBase.replace(/\.md$/i, '')}/`,
      title: String(frontmatter.title || targetBase),
    });
    // 把写完之后的指纹带回去：浏览器下一次保存就拿它来比对了
    return ok(res, { ok: true, file: targetBase, rev: revOf(content) });
  }

  if (route === '/api/delete' && req.method === 'POST') {
    const payload = await readBody(req);
    const type = assertType(payload.type);
    const { abs, base } = resolveContentFile(type, payload.file ?? '');
    if (!(await exists(abs))) throw httpError(404, `找不到文件 ${base}`);
    await fs.unlink(abs);
    return ok(res, { ok: true });
  }

  if (route === '/api/git/status' && req.method === 'GET') {
    // 只读本地（不联网）：页面加载、轮询、切回来的时候都能便宜地问一次
    const r = await runGitCli('status', { json: true, timeout: 30000 });
    return sendJson(res, 200, {
      ok: true,
      ...(r.result ?? {}),
      // 最近一次后台探远端的结果：连不上时前端要如实说「这个数字可能不是最新的」
      lastFetch,
      fetching,
      _raw: r.result ? '' : r.output,
    });
  }

  if (route === '/api/git/fetch' && req.method === 'POST') {
    /*
      让页面主动要求「现在去探一次远端」（切回这个标签页、或者轮询到点时用）。
      探针本身在后台跑，这里**立刻**回话 —— 前端过一两秒再来读 status 就有新数字了。
    */
    fetchRemoteInBackground();
    return sendJson(res, 200, { ok: true, checking: true, fetching, lastFetch });
  }

  if (route === '/api/git/pull' && req.method === 'POST') {
    /*
      编辑器里那个「拉远端」按钮（2026-10-05）。

      ⚠ 这一步**必须走子进程**，不能在服务进程里 import 进来直接调：
      `git fetch` 慢起来好几秒，同步执行会把整个编辑器服务卡住（保存、预览全得等）。
      子进程里跑的还就是启动器发布用的那一份实现（tools/git/sync.mjs pull）。
    */
    const r = await runGitCli('pull', { json: true, timeout: 180000 });
    const result = r.result ?? { code: 'error', err: r.output.slice(-500) };
    return sendJson(res, 200, {
      ok: result.code === 'ok',
      ...result,
      /*
        拉下来的东西里**可能就有编辑器自己的新代码**（它住在 tools/ 里）。
        顺手把"我是不是旧代码"一起回给页面 —— 刚拉完那一刻提醒"要重启"最有效，
        不然用户只会觉得"网站更新了，编辑器怎么没反应"。
      */
      editor: editorCodeState(),
      message: r.message,
      output: r.output,
    });
  }

  /* ==================================================================
     共享编辑器（2026-10-12）
     ------------------------------------------------------------------
     用户原话：
       「现在来制作一个非常重要的功能：便捷共享编辑器 … 可以让我的 github 的
         Collaborators 使用和我同款的编辑器 和我进行共创 … 和跟铃忆机器人的联动
         一样 需要先拉取远端再推流以保证安全 并且因为可能会有多人实时同步进行编辑
         所以最好可以在编辑器里实时提醒哪个用户何时进行了推流 另外仅有我的编辑器
         需要加一个方便快捷可视化的版本回滚功能 以保证安全」

     四条路由，各管一件事：
       · /api/collab/me          我是谁（推流动态里显示谁、以及这台机器是不是站长）
       · /api/git/activity       谁 · 什么时候 · 推了什么（读 git log，不新起服务器）
       · /api/git/publish        「发布上线」：构建 → 提交 → **先拉** → 推
       · /api/versions*          版本列表 / 看了哪一版改了什么 / 回滚（**只有站长**）
     ================================================================== */

  if (route === '/api/collab/me' && req.method === 'GET') {
    const who = whoami();
    /*
      用户名还没问出来（新机器第一次打开）：**现在不去问 gh**（那会把服务堵几秒），
      改成后台起一次 CLI 把缓存捂热 —— 页面那边过两三秒会自己再来问一次，
      那时候 12 小时的缓存已经写好了。
    */
    if (!who.login) warmIdentity();
    return sendJson(res, 200, {
      ok: true,
      me: {
        login: who.login,
        name: who.name,
        email: who.email,
        avatar: who.avatar,
        profile: who.profile,
        owner: who.owner,
        ownerSource: who.ownerSource,
        ownerLogin: who.ownerLogin,
        source: who.source,
        identityFile: who.identityFile,
      },
      origin: who.origin,
      rollback: who.owner === true,
      /*
        「认不出仓库所属者」= origin 不是 GitHub 地址（本地克隆 / 镜像 / 自己搭的 git 服务）。
        这时候界面上要提示站长：可以自己勾一下"这台机器就是站长"（见身份文件的 owner 字段）。
      */
      ownerUnknown: who.owner === null && Boolean(who.login) && !who.origin.owner,
      /* 「我是不是旧代码」：拉了远端之后就得重启编辑器（见上面 editorCodeState 那段） */
      editor: editorCodeState(),
      buildEnv: await hasBuildEnv(),
      lastFetch,
    });
  }

  if (route === '/api/collab/me' && req.method === 'POST') {
    const payload = await readBody(req);
    try {
      const who = saveIdentity({
        login: payload.login,
        name: payload.name,
        email: payload.email,
        /* null = 撤销"我是站长"的手动声明（回到自动判断）；这个字段没传就一个字都不动 */
        owner: 'owner' in payload ? (payload.owner === null ? null : payload.owner === true) : undefined,
      }, { allowGh: false });
      return sendJson(res, 200, {
        ok: true,
        me: {
          login: who.login,
          name: who.name,
          email: who.email,
          avatar: who.avatar,
          profile: who.profile,
          owner: who.owner,
          ownerSource: who.ownerSource,
          ownerLogin: who.ownerLogin,
          source: who.source,
          identityFile: who.identityFile,
        },
        origin: who.origin,
        rollback: who.owner === true,
        ownerUnknown: who.owner === null && Boolean(who.login) && !who.origin.owner,
      });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
  }

  if (route === '/api/git/activity' && req.method === 'GET') {
    const rawLimit = Number(url.searchParams.get('limit'));
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(60, Math.round(rawLimit)) : 15;
    /*
      顺带探一次远端（默认 45 秒最多一次）：动态要"新"，但也不能每次页面轮询都去问 GitHub。
      探针本身在后台跑（见 fetchRemoteInBackground），这里不 await 它 ——
      这一次读到的可能还是上一秒的记录，下一次轮询就新了。
    */
    if (url.searchParams.get('fetch') === '1') fetchRemoteInBackground(COLLAB_FETCH_GAP_MS);
    let data = null;
    try {
      data = await activity({ limit, identity: whoami() });
    } catch (err) {
      return sendJson(res, 200, { ok: false, error: String(err?.message || err), commits: [], lastFetch, fetching });
    }
    return sendJson(res, 200, {
      ok: true,
      ...data,
      fetching,
      lastFetch,
      /*
        探针失败过（代理没开、断网）时如实标记：这份动态可能不是最新的，
        页面上要写清楚，不能让用户以为"没人推流"。
      */
      stale: lastFetch.ok === false,
    });
  }

  if (route === '/api/git/publish' && req.method === 'POST') {
    const payload = await readBody(req);
    const st = await runGitCli('status', { json: true, timeout: 30000 });
    const paths = Array.isArray(st.result?.files) ? st.result.files : [];
    const panels = panelsForFiles(paths);
    const unclean = paths.length > 0;
    let build = { skipped: true, why: '这次没让它构建' };
    if (payload?.build !== false) {
      build = await buildOrSkip();
      if (build.failed) {
        return sendJson(res, 200, {
          ok: false,
          code: 'build-failed',
          error: build.error,
          output: build.output,
          panels,
          files: paths,
          message: '本机构建没过，这次没有推流（线上还是上一版）。把报错改掉再发一次。',
        });
      }
    }
    const message = String(payload?.message || '').trim() || defaultPublishMessage(panels);
    const r = await runGitCli('publish', { json: true, timeout: 600000, extra: ['--message', message] });
    const result = r.result ?? { code: 'error', err: r.output.slice(-500) };
    /*
      推上去了才清本机那份「这次改过哪几页」（2026-10-13）：页面名已经进了提交说明，
      而「近期更新」以后是从 git log 读的 —— 再留着这份记录，下次发布会把同一批页面
      重复写进新的提交说明里。没推成功就不清，免得那几页再也进不了"近期更新"。
    */
    if (result.code === 'ok') clearSessionPages();
    return sendJson(res, 200, {
      ok: result.code === 'ok',
      ...result,
      message: r.message,
      output: r.output,
      panels,
      files: paths,
      publishMessage: message,
      unclean,
      build,
    });
  }

  if (route === '/api/versions' && req.method === 'GET') {
    requireOwner();
    const rawLimit = Number(url.searchParams.get('limit'));
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(100, Math.round(rawLimit)) : 30;
    const scope = url.searchParams.get('scope') === 'all' ? 'all' : 'data';
    let data = null;
    try {
      data = listVersions({ limit, scope });
    } catch (err) {
      return sendJson(res, 200, { ok: false, error: String(err?.message || err), commits: [] });
    }
    return sendJson(res, 200, { ok: true, ...data });
  }

  if (route === '/api/versions/detail' && req.method === 'GET') {
    requireOwner();
    const sha = String(url.searchParams.get('sha') || '').trim();
    let data = null;
    try {
      data = versionDetail(sha, { maxJson: 10 });
    } catch (err) {
      return sendJson(res, 200, { ok: false, error: String(err?.message || err) });
    }
    return sendJson(res, 200, data);
  }

  if (route === '/api/versions/rollback' && req.method === 'POST') {
    requireOwner();
    const payload = await readBody(req);
    const sha = String(payload?.sha || '').trim();
    const mode = ['to', 'commit', 'file'].includes(String(payload?.mode || '')) ? String(payload.mode) : 'to';
    const file = String(payload?.file || '').trim();
    if (!/^[0-9a-f]{6,40}$/i.test(sha)) return sendJson(res, 400, { ok: false, error: '这个提交号看起来不对' });
    /*
      ⚠ 回滚必须走子进程：它中间要 `git pull --ff-only`（联网，慢起来十几秒）
      和 `git revert`，同步跑会把整个编辑器服务卡住 —— 和「拉远端」同一个道理。
    */
    const extra = ['--rollback', sha, '--mode', mode];
    if (file) extra.push('--file', file);
    const r = await runNodeTool(path.join(PROJECT_ROOT, 'tools', 'git', 'versions.mjs'), extra, { timeout: 300000 });
    const result = r.result ?? { ok: false, error: r.output.slice(-400) || '回滚没跑起来' };
    if (!result.ok) {
      return sendJson(res, 200, { ok: false, ...result, message: r.message });
    }
    /*
      回滚之后接着构建 + 发布上线（这一步才是"让它真的生效"）。
      发布那条路照样是**先拉后推、永不强推**（tools/git/sync.mjs publish）。
    */
    const build = await buildOrSkip();
    if (build.failed) {
      return sendJson(res, 200, {
        ok: false,
        rolledBack: true,
        code: 'build-failed',
        error: build.error,
        output: build.output,
        message: '文件已经回滚了，但本机构建没过，**没有推流** —— 线上还是原来的样子。',
        detail: result,
      });
    }
    const pub = await runGitCli('publish', {
      json: true,
      timeout: 600000,
      extra: ['--message', defaultPublishMessage(result.panels || [], mode === 'file' ? `恢复 ${file}` : `回滚到 ${sha.slice(0, 7)}`)],
    });
    const pubResult = pub.result ?? { code: 'error', err: pub.output.slice(-500) };
    return sendJson(res, 200, {
      ok: pubResult.code === 'ok',
      ...pubResult,
      rolledBack: true,
      changed: result.changed,
      detail: result,
      build,
      message: `${result.message || '已回滚'}（改了 ${(result.changed || []).length} 份文件）\n\n${pub.message || ''}`.trim(),
    });
  }

  /*
    上传图片。两条路共用同一个地址：
      · 原始二进制（**现在前端走这条**）：请求体就是图片本身，`?name=` 带文件名，
        边收边写临时文件、落盘前压一遍 —— 没有 12MB 那种说法，多大的图都能进；
      · `{ name, dataUrl }` 的 JSON（老前端 / 验收脚本）：整段读进内存再解 base64，
        上限单独放到 MAX_JSON_UPLOAD_BYTES（base64 胀 1/3，用 12MB 那条会误伤）。
  */
  if (route === '/api/upload' && req.method === 'POST') {
    const ct = String(req.headers['content-type'] || '').toLowerCase();
    /*
      ⚠ 只认 `application/json` 这一种是 JSON。**不能把 text/plain 也算进来** ——
      浏览器用 fetch 发字符串时默认就是 text/plain，把不认识的东西（比如一个
      .txt 文件）发过来时会落到这里，然后被 JSON.parse 拍成"请求体不是合法的 JSON"；
      交给原始二进制那条路，才会得到"不支持的图片类型 xxx.txt"这句有用的 415。
    */
    if (ct.includes('application/json')) {
      const payload = await readBody(req, MAX_JSON_UPLOAD_BYTES, '图片请求体');
      return sendJson(res, 200, await handleUpload(payload));
    }
    return sendJson(res, 200, await handleImageUpload(req, res, url));
  }

  /*
    ---- 导入最新精华（2026-10-06 加）----

    用户原话：
      「在编辑器的精华消息页面里新增一个接口 可以接受这一类文件 接受后把里面的内容
       全部转化为和之前精华一样的一条条精华条目 …这个接口以后也可以定期接收新的
       精华文件然后把他们全部转化为本站的精华格式」

    收的是导出管线产出的**月度文件**：`.html` 或者整个 `.zip`（里面自动挑那份 HTML）。
    前端 `fetch('/api/salon/import?name=…', { method:'POST', body: file })` ——
    原文件当请求体、边收边写临时文件，不 base64、不进 JSON（和 /api/upload 同一条路）。

    真正的活儿在 tools/salon/import-more.mjs：**只增不改**（去重 / 成员按名字或别名认 /
    年代按日期落段 / 图片抽到 public/img/salon），细节见那个文件和 merge.mjs。
    导入完顺手重新构建一次，这样编辑器里点「看 /salon/」就是新的了。
  */
  if (route === '/api/salon/import' && req.method === 'POST') {
    const rawName = path.basename(String(url.searchParams.get('name') || 'essence.html'));
    /* 文件名只用来判扩展名（.zip / .html），顺手把路径分隔符之类的剔掉 */
    const safe = rawName.replace(/[\\/:*?"<>|]/g, '_').slice(-120) || 'essence.html';
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-salon-import-'));
    const tmp = path.join(tmpDir, safe);
    try {
      await receiveImage(req, tmp, MAX_ESSENCE_BYTES, '精华导出文件');
      const { importEssenceFile } = await import('../salon/import-more.mjs');
      const { report } = importEssenceFile({ file: tmp, repoRoot: PROJECT_ROOT });
      let built = false;
      let ms = 0;
      let output = '';
      if (report.added > 0) {
        await noteEdit({ href: '/salon/', title: '冰室精华' });
        try {
          const r = await runBuild();
          built = true;
          ms = r.ms;
          output = r.output;
        } catch (err) {
          output = String(err?.message || err);
        }
      }
      const fresh = await readSalon();
      return sendJson(res, 200, {
        ok: true,
        report,
        built,
        ms,
        output,
        counts: { members: fresh.members.length, essences: fresh.essences.length },
      });
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    }
  }

  // ---- 首页大板块的子版块 ----
  // 数据放在 src/data/home-boards.json，site.config.ts 直接 import 它。
  // 之所以不让编辑器去改 site.config.ts：那是 TypeScript 源码，
  // 用字符串替换很容易把文件弄坏，改 JSON 则安全得多。
  /*
    站内地图列表（2026-11-02）：页面「地图」块可以选一张（Xaero 导出的那种）。
    只回编辑器挑图要的那点信息；道路/地点本身在「地图」面板里编辑。
  */
  if (route === '/api/maps' && req.method === 'GET') {
    try {
      const doc = JSON.parse(await fs.readFile(path.join(PROJECT_ROOT, 'src/data/maps.json'), 'utf8'));
      const maps = (Array.isArray(doc?.maps) ? doc.maps : []).map((m) => ({
        id: String(m.id || ''),
        name: String(m.name || m.id || ''),
        src: String(m.src || ''),
        width: Number(m.width) || 0,
        height: Number(m.height) || 0,
        blocksPerPixel: Number(m.blocksPerPixel) || 1,
        originX: Number(m.originX) || 0,
        originZ: Number(m.originZ) || 0,
        roads: Array.isArray(m.roads) ? m.roads : [],
        places: Array.isArray(m.places) ? m.places : [],
      }));
      return sendJson(res, 200, { ok: true, maps });
    } catch (err) {
      return sendJson(res, 200, { ok: false, maps: [], error: String(err?.message || err) });
    }
  }
  /* 存标注（2026-11-02）：只改 roads / places，图的锚点绝不碰（见 writeMapMarks 那段说明） */
  if (route === '/api/maps' && req.method === 'POST') {
    const payload = await readBody(req);
    const result = await writeMapMarks(payload);
    return sendJson(res, 200, result);
  }
  if (route === '/api/boards' && req.method === 'GET') {
    /* rev = 这份数据此刻的指纹：页面保存时原样带回来，对不上就是"别人改过了"（见 checkDataStale） */
    return sendJson(res, 200, { ...(await readBoards()), rev: await fileRev(BOARDS_FILE) });
  }
  if (route === '/api/boards' && req.method === 'POST') {
    const payload = await readBody(req);
    const result = await writeBoards(payload);
    /*
      记「近期更新」（src/data/recent-edits.json）：这一次到底改了哪几页。
      客户端保存前会把草稿和"上次读进来的那一份"比一遍，把**真的变了的节点 id**
      放进 `touched`；这里翻成页面地址再记。最多记 3 条（那个框就列 3 张卡）。
      老客户端 / 比不出来的时候退回 `current`（当前打开的那一页）。
    */
    const touched = Array.isArray(payload?.touched) ? payload.touched.slice(0, 3) : [];
    let noted = 0;
    for (const id of touched) {
      const page = await pageOfNode(id);
      if (!page) continue;
      await noteEdit(page);
      noted++;
    }
    if (!noted) await noteEdit(await pageOfNode(payload?.current));
    return sendJson(res, 200, result);
  }

  // ---- 音乐 / 歌单（src/data/music.json）----
  // 「音乐」面板打开时先拉这一份：曲库 + 各页歌单 + 全站可挂歌单的页面清单。
  if (route === '/api/music' && req.method === 'GET') {
    const music = await readMusic();
    return sendJson(res, 200, {
      ok: true,
      music: { tracks: music.tracks, pages: music.pages },
      pages: await musicPages(),
      limits: { maxBytes: MAX_AUDIO_BYTES },
    });
  }
  // 整份写回 + 重新构建（要出现在网站上必须走这一步）
  if (route === '/api/music' && req.method === 'POST') {
    const payload = await readBody(req);
    if (!payload?.music || typeof payload.music !== 'object') {
      throw httpError(400, '数据格式不对，需要 { music: { tracks: [...], pages: {...} } }');
    }
    const current = await readMusic();
    const validKeys = new Set((await musicPages()).map((p) => p.key));
    const clean = cleanMusic(payload.music, validKeys);
    await writeMusicFile(current.readme, clean.tracks, clean.pages);
    /* 记「近期更新」：配歌单也是改页面内容，记在用户正在编的那一页上 */
    if (payload.pageKey) {
      const hit = (await musicPages()).find((p) => p.key === String(payload.pageKey));
      if (hit && hit.href) await noteEdit({ href: hit.href, title: hit.label });
    }
    const built = await runBuild();
    return sendJson(res, 200, {
      ok: true,
      ms: built.ms,
      output: built.output,
      dropped: clean.dropped,
    });
  }
  /*
    上传音频：请求体是**原始二进制**（前端直接 fetch(url, {body: file})），
    所以这里绝对不能走 readBody —— 那个 12MB 上限是给 JSON 的，
    而且会把整首歌读进内存。handleAudioUpload 里是边收边写盘。
  */
  if (route === '/api/music/upload' && req.method === 'POST') {
    return await handleAudioUpload(req, res, url);
  }
  // 从曲库删一首（顺手清掉各页歌单里的引用、删文件），不重新构建
  if (route === '/api/music/remove' && req.method === 'POST') {
    const payload = await readBody(req);
    return await handleMusicRemove(res, payload);
  }

  // ---- 时间轴（独立的一份数据，见上面 TIMELINES_FILE 那段的说明）----
  if (route === '/api/timelines' && req.method === 'GET') {
    return sendJson(res, 200, await readTimelines());
  }
  if (route === '/api/timelines' && req.method === 'POST') {
    const payload = await readBody(req);
    const data = cleanTimelines(payload);
    // 先留一份备份再写，写坏了还能捞回来（和 boards 一个规矩）
    try {
      await fs.copyFile(TIMELINES_FILE, `${TIMELINES_FILE}.bak`);
    } catch {
      /* 第一次还没有这个文件，正常 */
    }
    await fs.writeFile(TIMELINES_FILE, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
    return sendJson(res, 200, { ok: true, timelines: data.timelines.length, dropped: data.dropped });
  }

  // ---- 导航分类库（独立的一份数据，见下面 NAVS_FILE 那段的说明）----
  // 和「音乐」一样，POST 会顺手重新构建：分类是给页面块引用的，
  // 改一次要让所有引用它的页面一起变，不重建的话页面还是旧的。
  if (route === '/api/navs' && req.method === 'GET') {
    return sendJson(res, 200, { ok: true, navs: await readNavs(), pages: await navRefs() });
  }
  if (route === '/api/navs' && req.method === 'POST') {
    const payload = await readBody(req);
    // 请求里没带 _readme 就用文件里现有的那份（那是给手改 JSON 的人看的说明书）
    const current = await readNavs();
    const data = cleanNavs(payload, current._readme);
    try {
      await fs.copyFile(NAVS_FILE, `${NAVS_FILE}.bak`);
    } catch {
      /* 第一次还没有这个文件，正常 */
    }
    await fs.writeFile(NAVS_FILE, `${JSON.stringify(data.file, null, 2)}\n`, 'utf8');

    /*
      写完就重建。构建失败**不算保存失败** —— 数据已经落盘了，
      把日志尾巴原样带回去让编辑器报给用户（和页面工作台一个态度：
      存下去的东西不能因为构建失败就让人以为没存）。
    */
    let built = false;
    let ms = 0;
    let output = '';
    try {
      const r = await runBuild();
      built = true;
      ms = r.ms;
      output = r.output;
    } catch (err) {
      output = String(err?.message || err);
    }
    return sendJson(res, 200, { ok: true, built, ms, output, dropped: data.dropped });
  }

  // ---- 首页那四块（src/data/home-widgets.json）----
  // 「日历 / 关于我 / 冰室冰山 / 每日精华」三个面板都写这一个文件，所以
  // POST 是**逐块 merge**：只清洗请求里带来的那几块，daily 和 _readme 原样留着。
  if (route === '/api/widgets' && req.method === 'GET') {
    return sendJson(res, 200, await readWidgets());
  }
  if (route === '/api/widgets' && req.method === 'POST') {
    const payload = await readBody(req);
    const current = await readWidgets();
    const data = cleanWidgets(payload, current);
    try {
      await fs.copyFile(WIDGETS_FILE, `${WIDGETS_FILE}.bak`);
    } catch {
      /* 第一次还没有这个文件，正常 */
    }
    await fs.writeFile(WIDGETS_FILE, `${JSON.stringify(data.file, null, 2)}\n`, 'utf8');
    /*
      记「近期更新」：首页那四块里，用户这次动的是哪一块 ——
      客户端会带 `panel` 上来（about / calendar / iceberg / daily）。
      它们落在三个不同的页面上：关于我 / 首页 / 冰室精华。
    */
    {
      const panel = String(payload?.panel || '');
      const page =
        panel === 'about'
          ? { href: '/about-me/', title: '关于我' }
          : panel === 'daily'
            ? { href: '/salon/', title: '冰室精华' }
            : { href: '/', title: '花涧堂' };
      await noteEdit(page);
    }
    // 和导航一样：写完就重建，构建失败不算保存失败
    let built = false;
    let ms = 0;
    let output = '';
    try {
      const r = await runBuild();
      built = true;
      ms = r.ms;
      output = r.output;
    } catch (err) {
      output = String(err?.message || err);
    }
    return sendJson(res, 200, { ok: true, built, ms, output, dropped: data.dropped });
  }

  // ---- 站点文案（src/data/site-copy.json：那些介绍 / 说明句）----
  // 「文案」面板写这一个文件。写完就重建：这几句散在首页 / 关于 / 友链 / 各列表页上，
  // 不重建的话预览里还是旧的（和导航 / 音乐 / 公告一个道理）。
  if (route === '/api/site-copy' && req.method === 'GET') {
    try {
      return sendJson(res, 200, await readSiteCopy());
    } catch {
      /* 文件还没建 / 坏了：给一份空的 —— 面板自己按白名单画格子，不靠文件长什么样 */
      return sendJson(res, 200, {});
    }
  }
  if (route === '/api/site-copy' && req.method === 'POST') {
    const payload = await readBody(req);
    const current = await readSiteCopy().catch(() => ({}));
    const data = cleanSiteCopy(payload, current);
    try {
      await fs.copyFile(SITE_COPY_FILE, `${SITE_COPY_FILE}.bak`);
    } catch {
      /* 第一次还没有这个文件，正常 */
    }
    await fs.writeFile(SITE_COPY_FILE, `${JSON.stringify(data.file, null, 2)}\n`, 'utf8');
    let built = false;
    let ms = 0;
    let output = '';
    try {
      const r = await runBuild();
      built = true;
      ms = r.ms;
      output = r.output;
    } catch (err) {
      output = String(err?.message || err);
    }
    /* 填了几格 / 一共几格：面板拿它说一句"清空了几处"，人一眼知道这次改了多少 */
    const groups = Object.values(data.file).filter((v) => v && typeof v === 'object' && !Array.isArray(v));
    const total = groups.reduce((n, g) => n + Object.keys(g).length, 0);
    const filled = groups.reduce((n, g) => n + Object.values(g).filter((t) => String(t ?? '').trim()).length, 0);
    return sendJson(res, 200, { ok: true, built, ms, output, copy: data.file, total, filled });
  }

  // ---- 曼沫砾总线（src/data/announcements.json：公告栏的两种公告）----
  // 「公告」面板写这一个文件。写完就重建：首页那一块和 /zongxian/ 都是这份数据画的，
  // 不重建的话预览里还是旧的（和导航 / 音乐 / 冰山图一个道理）。
  if (route === '/api/announcements' && req.method === 'GET') {
    return sendJson(res, 200, await readAnnouncements());
  }
  if (route === '/api/announcements' && req.method === 'POST') {
    const payload = await readBody(req);
    const current = await readAnnouncements();
    const data = cleanAnnouncements(payload, current);
    try {
      await fs.copyFile(ANNOUNCEMENTS_FILE, `${ANNOUNCEMENTS_FILE}.bak`);
    } catch {
      /* 第一次还没有这个文件，正常 */
    }
    await fs.writeFile(ANNOUNCEMENTS_FILE, `${JSON.stringify(data.file, null, 2)}\n`, 'utf8');
    /* 记「近期更新」：公告栏那一页 */
    await noteEdit({ href: '/zongxian/', title: data.file.title || '曼沫砾总线' });
    let built = false;
    let ms = 0;
    let output = '';
    try {
      const r = await runBuild();
      built = true;
      ms = r.ms;
      output = r.output;
    } catch (err) {
      output = String(err?.message || err);
    }
    const items = data.file.items;
    return sendJson(res, 200, {
      ok: true,
      built,
      ms,
      output,
      updated: data.file.updated,
      counts: {
        items: items.length,
        notice: items.filter((i) => i.kind === 'notice').length,
        update: items.filter((i) => i.kind === 'update').length,
      },
      dropped: data.dropped,
    });
  }

  // ---- 黎语堂（src/data/liyutang.json：论坛的版块和评论系统）----
  /*
    ⚠ 这一份**不在编辑器那套面板里**（用户要求「不要接入原有的编辑器系统」）：
    读写口是给黎语堂自己的管理页面（/liyutang-admin）用的。
    写完**不重新构建** —— 现在 /liyutang 还是空壳页，论坛内容长出来之后
    这里再补一次 runBuild()（那时才需要）。
  */
  if (route === '/api/liyutang' && req.method === 'GET') {
    /*
      读数**连指纹一起**回给页面（2026-10-09 加，理由见 liyutangRevOf 那段）。
      `rev` 和文件的几个键摆在同一层：老页面（读不懂 rev 的那些）照样只挑自己认识的键用，
      而保存时它们把整份草稿 POST 回来 —— 草稿里那个 rev 我们当"没带"处理（见下面的取舍）。
    */
    const { file, rev } = await readLiyutangRaw();
    return sendJson(res, 200, { ...file, rev });
  }
  /*
    ---- 评论服务连通性自检（2026-10-06 加）----

    管理页上那颗「自检连通」按钮走这里。为什么不直接在浏览器里 fetch 那个地址：
    跨源读不到状态码（CORS）—— 拿到的要么是 opaque 响应，要么直接抛错，
    「通不通」就说不清了。所以在服务端请求，把状态码和耗时如实带回前端。

    探的是 `<serverURL>/ui/register`：Waline 服务一部署起来这个页面就一定在
    （官方文档：部署完先访问它注册第一个管理员）。200 就说明服务通了。
    顺便在正文里找一眼 "waline" 字样 —— 只是"像不像"，找不到也不算失败
    （那个页面是前端渲染的，抓不到字样很正常）。
  */
  if (route === '/api/liyutang/check' && req.method === 'POST') {
    const payload = await readBody(req);
    /* 走哪一路看 provider：twikoo 那一路在 checkTwikoo() 里（多两步，见它的注释） */
    const provider = String(payload?.provider ?? 'waline').trim();
    if (provider === 'twikoo') return sendJson(res, 200, await checkTwikoo(payload));
    const raw = String(payload?.serverURL ?? '')
      .trim()
      .replace(/\/+$/, '');
    if (!/^https?:\/\//i.test(raw)) throw httpError(400, '服务地址要以 http:// 或 https:// 开头');
    const url = `${raw}/ui/register`;
    const started = Date.now();
    try {
      const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(9000) });
      let body = '';
      try {
        body = (await r.text()).slice(0, 20000);
      } catch {
        /* 抓不到正文不影响"通不通"这件事 */
      }
      return sendJson(res, 200, {
        ok: true,
        provider: 'waline',
        reachable: true,
        status: r.status,
        ms: Date.now() - started,
        url,
        looksLikeWaline: /waline/i.test(body) || /waline/i.test(String(r.headers.get('server') || '')),
      });
    } catch (err) {
      return sendJson(res, 200, {
        ok: true,
        provider: 'waline',
        reachable: false,
        ms: Date.now() - started,
        url,
        error: String(err?.name === 'TimeoutError' ? '9 秒内没有响应（超时）' : err?.message || err),
      });
    }
  }
  /*
    ---- 黎语堂的用户审核（2026-10-07 加）----

    账号和审核都住在**云函数**里（见 tools/liyutang-backend/index.js）：
    注册 / 登录 / 待审核 / 封禁，以及"没过审就发不出评论"那道硬门槛。
    这个接口只做一件事：把管理页的请求转给云函数，并把结果如实带回来。

    站长身份用**你在 Twikoo 设的那个管理员密码**（云函数内部会发一次 LOGIN 事件去验），
    所以不用再记第二个秘密。密码由页面填，编辑器服务不存它。
  */
  if (route === '/api/liyutang/users' && req.method === 'POST') {
    const payload = await readBody(req);
    const api = String(payload?.api ?? '').trim();
    const password = String(payload?.password ?? '');
    const action = String(payload?.action ?? 'list').trim();
    if (!/^https?:\/\//i.test(api)) throw httpError(400, '后端地址不对（应该是一条 https://… 的网址）');
    if (!password) throw httpError(400, '要填站长密码（就是你在评论区小齿轮里设的那个）');
    /*
      probe = 只验密码（转发一次 LOGIN 事件）—— 用来把"密码错误 / 未配置管理密码 / 数据库无配置"
      这几种情况分开，省得都笼统地说一句"密码不对"。
    */
    const event =
      action === 'probe'
        ? 'LOGIN'
        : action === 'set'
          ? 'LT_ADMIN_SET'
          : action === 'delete'
            ? 'LT_ADMIN_DELETE'
            : 'LT_ADMIN_LIST';
    const body = { event, password };
    if (action === 'set') {
      body.id = String(payload.id ?? '');
      if (payload.status) body.status = String(payload.status);
      if (payload.label !== undefined) body.label = String(payload.label);
    }
    if (action === 'delete') body.id = String(payload.id ?? '');
    /* 转发和"带原话回来"这件事和帖子管理共用（见 forwardLiyutangAdmin） */
    return sendJson(res, 200, await forwardLiyutangAdmin(api, body));
  }
  /*
    ---- 黎语堂的帖子管理（2026-10-07 加）----

    站长在这一块管**用户发的帖子**（类似贴吧吧务）：谁发了什么、要不要隐藏 / 置顶 /
    挪到别的版块 / 删掉。帖子本体不在仓库里 —— 它和账号一样住在云函数 + 外部 MongoDB
    （见 tools/liyutang-backend/index.js），src/data/liyutang.json 里只有版块表。

    所以这里也需要一条转发口，理由和上面 /api/liyutang/users 那条**一模一样**：
    浏览器直接 fetch 云函数是跨源的 —— 读不到状态码、读不到正文，云函数那头也没给
    浏览器直连准备 CORS。由编辑器服务转一手，把云函数说的原话原样带回去。

    事件契约（云函数那边实现，这里照契约转）：
      list   → LT_ADMIN_POST_LIST   { password, board? }
                 → { code: 0, posts: [ { id, board, title, excerpt, cover, authorNick,
                     authorAvatar, createdAt, updatedAt, status, pinned, views, images } ] }
      set    → LT_ADMIN_POST_SET    { password, id, status?, pinned?, board?（= 挪到哪个版块） }
                 → { code: 0, id, status, pinned, board }
      delete → LT_ADMIN_POST_DELETE { password, id }
    只带**传了的**字段：没传 = 这一项别动（比如只置顶就不带 status）。
    移版块用的是 board（云函数那边认这个名字），页面上那颗下拉框叫 moveTo。
  */
  if (route === '/api/liyutang/posts' && req.method === 'POST') {
    const payload = await readBody(req);
    const api = String(payload?.api ?? '').trim();
    const password = String(payload?.password ?? '');
    const action = String(payload?.action ?? 'list').trim();
    if (!/^https?:\/\//i.test(api)) throw httpError(400, '后端地址不对（应该是一条 https://… 的网址）');
    if (!password) throw httpError(400, '要填站长密码（就是你在评论区小齿轮里设的那个）');
    const id = String(payload?.id ?? '').trim();
    const board = String(payload?.board ?? '').trim();
    let body;
    if (action === 'set') {
      if (!id) throw httpError(400, '要指定是哪一篇帖子（id）');
      body = { event: 'LT_ADMIN_POST_SET', password, id };
      if (payload.status !== undefined) body.status = String(payload.status);
      if (payload.pinned !== undefined) body.pinned = payload.pinned ? 1 : 0;
      /* moveTo 是页面上那个下拉框的名字，转给云函数时叫 board */
      const moveTo = String(payload.moveTo ?? '').trim();
      if (moveTo) body.board = moveTo;
    } else if (action === 'delete') {
      if (!id) throw httpError(400, '要指定是哪一篇帖子（id）');
      body = { event: 'LT_ADMIN_POST_DELETE', password, id };
    } else {
      /* list：board 空 = 所有版块的帖子都要（页面上没挑版块就是这种） */
      body = { event: 'LT_ADMIN_POST_LIST', password };
      if (board) body.board = board;
    }
    return sendJson(res, 200, await forwardLiyutangAdmin(api, body));
  }

  if (route === '/api/liyutang' && req.method === 'POST') {
    const payload = await readBody(req);
    /* 读盘 + 指纹是同一次读：下面写盘的许可就是照着这一瞬间的字节判的 */
    const { file: current, rev: diskRev } = await readLiyutangRaw();

    /*
      ---- 过时草稿的闸门（2026-10-09 加：这是那场事故的**根**）----

      页面上的草稿是"打开那一刻"GET 到的快照。页面开着不刷新，这期间盘上被别处改过
      （另一个窗口在改、启动器刚拉远端同步、机器人推了更新……），保存时拿旧草稿整份覆盖
      就会把中间那些改动抹掉 —— 那天被抹掉的是 `halls` 和 `_readme` 的三段说明。

      现在页面把 GET 拿到的 `rev` 存下来、保存时带回来；这里和盘上现在的 rev 一比：
      不一样就是"你打开这一页之后盘上变过"，**一个字节都不写**，409 + 中文说明回给页面
      （页面上会显示这段说明，并给一个「重新载入这一页」的按钮）。

      ⚠ 没带 rev 的怎么办（老客户端 —— 用户浏览器里现成的那一页、验收脚本、手搓的请求）：
        这里当"要覆盖"照写，**不拦**。取舍是这么定的：
          · 拦的话，用户手里那一页会突然完全保存不了（他并不知道指纹是什么东西，
            只会看到"保存失败"），而这一页正是出了事故的那一页 —— 得让他有办法自救；
          · 拦不住的损失有 ② 兜着：`_readme` 永远取盘上那份（见 cleanLiyutang），
            而"从草稿里丢掉整个 halls 键"这件事，新页面（认得 halls）也不会再犯。
        所以老客户端的风险面只剩"它读不懂的那些新键"，比"整页保存不了"小得多。
    */
    const wantRev = typeof payload?.rev === 'string' ? payload.rev.trim() : '';
    if (wantRev && wantRev !== diskRev) {
      return sendJson(res, 409, {
        ok: false,
        stale: true,
        /* 把盘上现在那份的指纹一起带回去：页面下次刷新就能拿到新的 */
        rev: diskRev,
        error:
          '盘上的 liyutang.json 在你打开这一页之后被改过（可能是另一个窗口、或者刚刚同步下来的更新）。' +
          '**这次保存没有写进去** —— 刷新这一页、确认一下新的内容，再改再存。',
      });
    }

    const data = cleanLiyutang(payload, current);
    try {
      await fs.copyFile(LIYUTANG_FILE, `${LIYUTANG_FILE}.bak`);
    } catch {
      /* 第一次还没有这个文件，正常 */
    }
    const text = `${JSON.stringify(data.file, null, 2)}\n`;
    await fs.writeFile(LIYUTANG_FILE, text, 'utf8');
    let built = false;
    let ms = 0;
    let output = '';
    try {
      const r = await runBuild();
      built = true;
      ms = r.ms;
      output = r.output;
    } catch (err) {
      output = String(err?.message || err);
    }
    return sendJson(res, 200, {
      ok: true,
      built,
      ms,
      output,
      updated: data.file.updated,
      counts: {
        boards: data.file.boards.length,
        halls: data.file.halls.length,
        provider: data.file.forum.provider,
        /* 页面文案填了几条（空串不算）——面板底下那行"已填 N 条"读的就是它 */
        copyFilled: countCopyFilled(data.file.copy),
      },
      /* 写完之后的指纹：页面拿着它接着用，下一次保存才不会一上来就被自己的旧指纹挡住 */
      rev: liyutangRevOf(Buffer.from(text, 'utf8')),
      dropped: data.dropped,
    });
  }

  // ---- 冰山图（src/data/iceberg.json：分类 / 标签 / 层级 / 条目）----
  // 「冰山图」面板写这一个文件。写完就重建：那一页的正文就是这份数据画的，
  // 不重建的话预览里还是旧的（和导航 / 音乐一个道理）。
  if (route === '/api/iceberg' && req.method === 'GET') {
    return sendJson(res, 200, { ...(await readIceberg()), rev: await fileRev(ICEBERG_FILE) });
  }
  if (route === '/api/iceberg' && req.method === 'POST') {
    const payload = await readBody(req);
    const current = await readIceberg();
    const data = cleanIceberg(payload, current);
    try {
      await fs.copyFile(ICEBERG_FILE, `${ICEBERG_FILE}.bak`);
    } catch {
      /* 第一次还没有这个文件，正常 */
    }
    await fs.writeFile(ICEBERG_FILE, `${JSON.stringify(data.file, null, 2)}\n`, 'utf8');
    /* 记「近期更新」：冰山图那一页 */
    await noteEdit({ href: '/iceberg/', title: '冰山图' });
    let built = false;
    let ms = 0;
    let output = '';
    try {
      const r = await runBuild();
      built = true;
      ms = r.ms;
      output = r.output;
    } catch (err) {
      output = String(err?.message || err);
    }
    return sendJson(res, 200, {
      ok: true,
      built,
      ms,
      output,
      updated: data.file.updated,
      counts: {
        categories: data.file.categories.length,
        tags: data.file.tags.length,
        layers: data.file.layers.length,
        items: data.file.layers.reduce((n, l) => n + l.items.length, 0),
      },
      dropped: data.dropped,
    });
  }

  // ---- 冰室精华（src/data/salon.json：成员 / 年代 / 精华）----
  // 「成员」和「精华」两个面板都写这一个文件（精华里只存 memberId，
  // 名字和头像全在 members 里现查），所以这里也是**逐块 merge**：
  // 请求里没带的块（比如只管成员时的那 735 条精华）原样保留，绝不凭空清空。
  if (route === '/api/salon' && req.method === 'GET') {
    return sendJson(res, 200, await readSalon());
  }
  if (route === '/api/salon' && req.method === 'POST') {
    const payload = await readBody(req);
    const current = await readSalon();
    const data = cleanSalon(payload, current);
    /*
      左边那条时间轴：只认站点里真有的 id。
      不信任前端传的值（面板上的下拉是照 timelines.json 生成的，但手改请求/删了那条轴
      之后就会指向一个不存在的时间轴 —— 那页面上那块地方会静默变空）。认不出来就当没选。
    */
    const known = await salonTimelineIds();
    if (data.file.timelineId && !known.has(data.file.timelineId)) {
      data.dropped.timeline = data.file.timelineId;
      data.file.timelineId = '';
    }
    try {
      await fs.copyFile(SALON_FILE, `${SALON_FILE}.bak`);
    } catch {
      /* 第一次还没有这个文件，正常 */
    }
    await fs.writeFile(SALON_FILE, `${JSON.stringify(data.file, null, 2)}\n`, 'utf8');
    /* 记「近期更新」：冰室精华那一页（成员表 / 精华条目都在这一页上） */
    await noteEdit({ href: '/salon/', title: '冰室精华' });
    let built = false;
    let ms = 0;
    let output = '';
    try {
      const r = await runBuild();
      built = true;
      ms = r.ms;
      output = r.output;
    } catch (err) {
      output = String(err?.message || err);
    }
    return sendJson(res, 200, {
      ok: true,
      built,
      ms,
      output,
      updated: data.file.updated,
      counts: { members: data.file.members.length, essences: data.file.essences.length },
      dropped: data.dropped,
    });
  }

  /*
    记忆流页面（2026-12-08 加）：src/data/memory/<id>/
      · stream.json        这一页的标题 / 地址 / 时间轴 / 分块地址 / 数据来源
      · days/<日期>.json   一天一块（编辑器和机器人写同一种，谁写都不会覆盖别人那天）
    详见下面 handleMemory 的注释。
  */
  if (route.startsWith('/api/memory')) return handleMemory(req, res, route);
  if (route.startsWith('/api/bellie')) return handleBellie(req, res, route);

  /*
    页面模版：列表（?id=xxx 取某一份的完整 blocks）/ 保存 / 删除 / 改名。
      · 保存：{ action:'save', name, nodeId } —— 把那个节点那一页**脱掉内容**存成骨架；
        同名模版就地更新（存两次不该堆出两个「家页模板」）。
      · 删除：{ action:'delete', id } / · 改名：{ action:'rename', id, name }
  */
  if (route === '/api/templates' && req.method === 'GET') {
    const data = await readTemplates();
    const id = String(url.searchParams.get('id') || '').trim();
    if (id) {
      const hit = data.templates.find((t) => t.id === id);
      if (!hit) throw httpError(404, '没有这个模版');
      return sendJson(res, 200, { ok: true, template: hit });
    }
    return sendJson(res, 200, {
      ok: true,
      updated: data.updated,
      templates: data.templates.map(templateBrief),
    });
  }
  if (route === '/api/templates' && req.method === 'POST') {
    const payload = await readBody(req);
    const action = String(payload?.action || '');
    const data = await readTemplates();

    if (action === 'save') {
      const name = String(payload?.name || '').trim().slice(0, 40);
      if (!name) throw httpError(400, '模版得有个名字');
      const nodeId = String(payload?.nodeId || '').trim();
      if (!nodeId) throw httpError(400, '不知道存哪一页（nodeId 是空的）');
      const boards = await readBoards();
      const node = (function find(nodes) {
        for (const n of nodes || []) {
          if (!n) continue;
          if (n.id === nodeId) return n;
          const hit = find(n.children);
          if (hit) return hit;
        }
        return null;
      })(boards?.boards ?? []);
      if (!node) throw httpError(404, `找不到版块 ${nodeId}`);
      const blocks = stripPageToTemplate(node.page);
      if (!blocks.length) {
        throw httpError(400, `「${node.title}」这一页还没有内容块，没什么结构可以存`);
      }
      const page = await pageOfNode(nodeId);
      const existed = data.templates.find((t) => t.name === name);
      const record = {
        id: existed?.id || `tpl-${Date.now().toString(36)}-${randomBytes(2).toString('hex')}`,
        name,
        at: new Date().toISOString(),
        from: page ? { href: page.href, title: page.title } : { href: '', title: node.title },
        blocks,
      };
      data.templates = [record, ...data.templates.filter((t) => t.name !== name)];
      const saved = await writeTemplates(data);
      return sendJson(res, 200, {
        ok: true,
        replaced: Boolean(existed),
        template: templateBrief(record),
        total: saved.templates.length,
      });
    }

    if (action === 'delete') {
      const id = String(payload?.id || '').trim();
      const before = data.templates.length;
      data.templates = data.templates.filter((t) => t.id !== id);
      if (data.templates.length === before) throw httpError(404, '没有这个模版');
      await writeTemplates(data);
      return sendJson(res, 200, { ok: true, total: data.templates.length });
    }

    if (action === 'rename') {
      const id = String(payload?.id || '').trim();
      const name = String(payload?.name || '').trim().slice(0, 40);
      if (!name) throw httpError(400, '新名字不能是空的');
      const hit = data.templates.find((t) => t.id === id);
      if (!hit) throw httpError(404, '没有这个模版');
      if (data.templates.some((t) => t.id !== id && t.name === name)) {
        throw httpError(409, `已经有一个叫「${name}」的模版了`);
      }
      hit.name = name;
      await writeTemplates(data);
      return sendJson(res, 200, { ok: true, template: templateBrief(hit) });
    }

    throw httpError(400, `不认识的 action：${action || '（空）'}（只认 save / delete / rename）`);
  }

  // ---- 锚点清单（构建产物 dist/anchors.json）----
  // 页面里那些能被跳到的位置：标题（id 就是标题文字）、每个内容块（id="blk-<块id>"）。
  // 编辑器里「选页面里的位置…」那个小面板靠它，所以没有产物时返回空清单 + 一句说明，
  // 绝不 500 —— 没构建过是很正常的状态（刚克隆下来、或者刚改完还没保存）。
  if (route === '/api/anchors' && req.method === 'GET') {
    return sendJson(res, 200, await readAnchors());
  }

  // ---- 排版微调（首页元素的相对偏移与缩放）----
  if (route === '/api/layout' && req.method === 'GET') {
    return sendJson(res, 200, await readLayout());
  }
  if (route === '/api/layout' && req.method === 'POST') {
    const payload = await readBody(req);
    return sendJson(res, 200, await writeLayout(payload));
  }

  // ---- 重新构建站点 ----
  // 「页面」工作台保存之后要立刻看到效果，而预览服务（4321）发的是 dist，
  // 所以得先把站点重新构建一遍。构建在本地只要一两秒，属于可以随手点的操作。
  if (route === '/api/build' && req.method === 'POST') {
    return sendJson(res, 200, await runBuild());
  }

  // ---- 代理预览站点 ----
  // 编辑器在 4322、站点预览在 4321，端口不同就是跨源。浏览器里
  // 直接 fetch 会被 CORS 挡掉（报错只有一句 "Failed to fetch"，
  // 很难查）。让服务端去取再原样吐回来，同源就没这个问题。
  if (route === '/api/preview' && req.method === 'GET') {
    const targetPath = url.searchParams.get('path') || '/';
    if (!targetPath.startsWith('/') || targetPath.includes('..')) {
      throw httpError(400, 'path 必须是不含 .. 的站内路径');
    }
    return sendPreview(res, targetPath);
  }

  throw httpError(404, `未知接口 ${route}`);
}

/**
 * 本地站点预览服务的端口。
 *
 * 为什么能改：4321 是本仓库的默认值，但一台机器上可能不止一个本地站点
 * （比如另一个项目的编辑器也占着 4321）。撞上了就设环境变量
 * `EDITOR_PREVIEW_PORT` 换一个（例：4323），前端 app.js / liyutang.js
 * 那颗预览地址读的是同一个环境变量，一起跟着走。不设就是原来的 4321。
 */
const PREVIEW_PORT = (() => {
  const n = Number.parseInt(process.env.EDITOR_PREVIEW_PORT ?? '', 10);
  return Number.isInteger(n) && n >= 1 && n <= 65535 ? n : 4321;
})();

/**
 * 本地站点预览服务的候选地址。
 *
 * 必须给两个：`astro dev` 默认只绑 localhost，在 Windows 上优先解析成
 * IPv6 的 ::1，127.0.0.1 是连不上的；而 `astro preview --host 127.0.0.1`
 * 又只绑 IPv4。只写一个的话，总有一种启动方式会连不上，
 * 表现就是编辑器里「排版」报「先打开看效果」—— 明明预览是开着的。
 */
const PREVIEW_ORIGINS = [
  `http://127.0.0.1:${PREVIEW_PORT}`,
  `http://localhost:${PREVIEW_PORT}`,
];

/**
 * 跑一次站点构建（astro build）。
 *
 * 为什么直接 node 那个入口，而不走 `pnpm build`：
 * pnpm 在 Windows 上是个 .cmd，要从编辑器里把它拉起来得经过 shell，
 * 参数一多就容易出转义问题；而 node_modules/astro/bin/astro.mjs 是
 * package.json 里 `build` 脚本真正执行的东西，效果完全一样，还少一层壳。
 *
 * 同时只允许一次构建：用户连点两下不该起两个进程抢 dist。
 *
 * ⚠ 但后来的请求**不能就这么并到那一次上**（这一版改掉了）：
 * 「保存」这条路由是**先把数据写盘、再构建**的，所以第二次保存进来时，
 * 正在跑的那次构建很可能是在它写盘**之前**就开始了 —— 产物里没有这次的改动，
 * 面板却会说「已保存并重新构建」。连着两次保存（比如先在精华面板存一次、
 * 十几秒内在冰山图面板再存一次）就会踩到：第二次的改动要等下一次构建才进 dist。
 *
 * 现在的规矩是**排队**：已经有一次在跑 → 等它跑完再跑一轮新的（那次一定读得到
 * 你刚写的数据），同一个排队里的多个请求共用这一轮。
 */
let buildInFlight = null;
/** 等当前这一轮跑完之后要再跑的那一轮（盘上的数据是在它开始之后才写的） */
let buildQueued = null;

/* ------------------------------------------------------------------
   「近期更新」：保存时只记在**本机**（2026-10-13 改）

   页面（/huaya/memory/update → 花涧堂更新 那一块）要列出"最近改过的几个页面"。

   以前是每一笔都写进仓库里的 src/data/recent-edits.json —— 那是**所有人共写的
   同一份文件**：两个人各改各的页面，也会在同一份文件里撞车（群里反馈的
   「update 还是需要手动处理冲突」，一半的锅在这儿），而且会越堆越多。

   现在改读 **git 的记录**：页面名写进**提交说明**，站点构建时从 git log 读回来
   （tools/git/recent-pages.mjs；命令行 / 启动器发布走同一条规矩）。各人写各人的
   提交说明，**结构上不可能冲突**。所以编辑器这边只需要：
     · 保存时把"这一页"记在**本机**（tools/editor/.editor-edits.json，不进仓库）；
     · 发布时把它拼进提交说明（见 defaultPublishMessage），发布成功后清掉。
   老那份 recent-edits.json 留着当**种子**（只读、不再写），历史不丢。
   ------------------------------------------------------------------ */
const RECENT_MAX = 40;

/** 保存一页时记一笔（本地文件；发布时进提交说明） */
async function noteEdit(page) {
  writeSessionPage(page);
}

/**
 * 把「节点 id → 页面地址 / 标题」查出来（给 noteEdit 用）。
 * 地址算法和站点那边完全一致（见上面 flatBoardPages 的说明），
 * 找不到就返回 null —— 宁可不记，也不要记一个点不开的地址。
 */
async function pageOfNode(nodeId) {
  const id = String(nodeId || '').trim();
  if (!id) return null;
  try {
    const data = await readBoards();
    const hit = flatBoardPages(data?.boards ?? []).find((p) => p.id === id);
    return hit ? { href: hit.url, title: hit.title } : null;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------
   页面模版（2026-09-28 加的）

   用户原话：
     「可以看到在纷湖下的【隰辰煦家】和【虹星家】这两个页面 两者结构完全一样 …
      现在我要编写第三个板块【吉吉家】了 如果再来一遍这些构筑很麻烦 所以需要一个
      保存模版功能 可以把一个页面的结构保存下来 文字图片等内容不进行保存 并且命名
      为 xx 模板 然后在新建的页面可以导入模版 选择 xx 模版即可导入这个页面的结构」

   所以模版里存的是**骨架**：
     · 块的类型和顺序；
     · 排版类设置（图片宽窄、卡片比例大小、卡片框高度…）；
     · 文字块里的小标题（## / ### —— 那些就是「主要建筑 / 画廊 / 导航」这类小节名）；
     · 导航块引用的是哪几个分类、目录与文章块的标题。
   不存的是**内容**：正文、图片地址、图片说明、链接、图钉、划分线、卡片指向的子页面 id。

   数据放 src/data/page-templates.json（跟着仓库走，换台机器也在）。
   ------------------------------------------------------------------ */
const TEMPLATE_FILE = path.join(PROJECT_ROOT, 'src', 'data', 'page-templates.json');
const TEMPLATE_MAX = 60;
const TEMPLATE_README = [
  '页面模版：把某一页的**结构**存下来，新建页面时导入，不用一遍遍重搭。',
  '由编辑器写入（页面工作台 → 「存成模版」/「导入模版」），也可以手改（改完要重新构建）。',
  '',
  '模版里存的是骨架，不含内容：块的类型与顺序、排版设置（图片宽窄 / 卡片比例大小 / 卡片框高度）、',
  '文字块里的小标题（## 和 ###）、导航块引用哪几个分类、目录与文章块的标题。',
  '不存：正文、图片地址与说明、链接、地图的图与图钉与划分线、卡片指向的子页面 id。',
  '所以导入之后要自己写正文、传图片 —— 但小节和小节的顺序不用重来。',
];

/** 一页的块 → 模版骨架（见上面那段说明里的「存什么 / 不存什么」） */

/**
 * 模版里被"掏空"的块要打个记号。
 *
 * 编辑器保存时会丢掉空块（没选图的图片、没写地址的链接…）—— 那对正常编辑是对的，
 * 但模版导入的正是这些"空格子"：不打记号的话，用户导进来写两段、一保存，
 * 剩下的格子全没了，结构等于白导。打了记号的块空着也留着，填上内容之后照常渲染。
 */
const withPlaceholder = (block) => ({ ...block, placeholder: true });

/** 侧边栏格子认得的那几种内容（和 src/utils/boards.ts 的 SidebarRowKind 一一对应） */
const SIDEBAR_KINDS = new Set(['text', 'image', 'link', 'items']);

function stripBlockForTemplate(b) {
  if (!b || typeof b !== 'object') return null;
  const type = String(b.type || '');
  const str = (v) => String(v ?? '').trim();
  switch (type) {
    case 'text': {
      /*
        只留小标题行（## xxx / ### xxx）—— 用户说的「目录 / 主要建筑 / 溪流之外的
        轶事 / 画廊 / 导航」就是这些行：它们是结构，正文才是内容。
      */
      const heads = String(b.text ?? '')
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => /^#{2,4}\s+\S/.test(l));
      return { type, text: heads.join('\n') };
    }
    case 'image':
      return withPlaceholder({ type, width: b.width ?? 'wide' });
    case 'link':
      return withPlaceholder({ type, text: '', href: '' });
    case 'divider':
      return { type };
    case 'columns':
      return withPlaceholder({ type, left: '', right: '' });
    case 'video':
      return withPlaceholder({ type, src: '', caption: '' });
    case 'posts':
    case 'toc':
    case 'logs': {
      const out = { type };
      if (str(b.text)) out.text = str(b.text);
      return out;
    }
    case 'recent': {
      const out = { type };
      if (str(b.text)) out.text = str(b.text);
      const n = Number(b.count);
      if (Number.isFinite(n) && n >= 1) out.count = Math.min(12, Math.round(n));
      return out;
    }
    case 'sidebar': {
      /*
        侧边栏（2026-10-15）：结构 = 「几个格子 + 每格的类型和标题 + 跨几块」，
        内容（文字 / 图 / 地址 / 条目）全丢 —— 和别的块一个规矩（见 stripBlockForTemplate
        上面那段：模版存的是结构，不是内容）。空格子打上 placeholder，导进来还在。
      */
      const rows = (Array.isArray(b.rows) ? b.rows : []).map((r, i) => {
        const kind = SIDEBAR_KINDS.has(String(r?.kind)) ? String(r.kind) : 'text';
        const out = { id: str(r?.id) || `r${i + 1}`, kind };
        if (str(r?.label)) out.label = str(r.label);
        return out;
      });
      const block = { type, rows };
      if (str(b.text)) block.text = str(b.text);
      const n = Number(b.span);
      if (Number.isFinite(n) && n >= 1) block.span = Math.max(1, Math.min(20, Math.round(n)));
      /* 格子内容全被剥掉了，所以整块打上"空格子"记号：不然用户导入模版后一保存，
         这个侧边栏就因为"一行内容都没有"被 cleanBlocks 丢掉，结构白存 */
      return withPlaceholder(block);
    }
    case 'nav': {
      /* 引用哪几个分类是结构（分类库是站点级的），保留 */
      const cats = [];
      for (const c of Array.isArray(b.cats) ? b.cats : []) {
        const s = str(c);
        if (s && !cats.includes(s)) cats.push(s);
      }
      const out = { type, cats };
      if (str(b.text)) out.text = str(b.text);
      return out;
    }
    case 'map': {
      /* 地图：几页就留几页（图、图钉、划分线都不带） */
      const pages = Array.isArray(b.pages) && b.pages.length ? b.pages : b.src ? [{}] : [];
      return withPlaceholder({ type, pages: pages.map(() => ({ src: '', markers: [], lines: [] })) });
    }
    case 'children':
      return { type, shape: b.shape ?? 'wide', size: b.size ?? 'l' };
    case 'codex':
      /*
        图鉴（2026-11-23）：模版里只留"这一页有这么一块图鉴"（标题也留着），
        条目（名字 / 图 / 链接）全是内容，一律不带 —— 和相册一个规矩。
        整块打上空格子记号，导进来之后往里加条目即可。
      */
      return withPlaceholder({ type, items: [], ...(str(b.text) ? { text: str(b.text) } : {}) });
    case 'card':
      /* 卡片指向的是**原页面**的子节点 id，换一页就对不上了 → 清空，导入后自己挑 */
      return { type, ref: '', shape: b.shape ?? 'wide', size: b.size ?? 'l' };
    case 'cardbox': {
      const out = { type, refs: [], shape: b.shape ?? 'wide', size: b.size ?? 'l' };
      const max = Number(b.max);
      if (Number.isFinite(max) && max > 0) out.max = Math.round(max);
      return out;
    }
    default:
      return null;
  }
}

function stripPageToTemplate(blocks) {
  return (Array.isArray(blocks) ? blocks : []).map(stripBlockForTemplate).filter(Boolean);
}

async function readTemplates() {
  try {
    const raw = JSON.parse(await fs.readFile(TEMPLATE_FILE, 'utf8'));
    return {
      _readme: Array.isArray(raw?._readme) && raw._readme.length ? raw._readme : TEMPLATE_README,
      updated: String(raw?.updated ?? ''),
      templates: Array.isArray(raw?.templates) ? raw.templates : [],
    };
  } catch {
    return { _readme: TEMPLATE_README, updated: '', templates: [] };
  }
}

async function writeTemplates(data) {
  const out = {
    _readme: data._readme?.length ? data._readme : TEMPLATE_README,
    updated: new Date().toISOString(),
    templates: (data.templates ?? []).slice(0, TEMPLATE_MAX),
  };
  await fs.writeFile(TEMPLATE_FILE, `${JSON.stringify(out, null, 2)}\n`, 'utf8');
  return out;
}

/** 面板列表里不带 blocks（只要名字 / 来源 / 块数），导入时再单独取那一条 */
const templateBrief = (t) => ({
  id: t.id,
  name: t.name,
  at: t.at ?? '',
  from: t.from ?? null,
  blocks: Array.isArray(t.blocks) ? t.blocks.length : 0,
  kinds: Array.isArray(t.blocks) ? [...new Set(t.blocks.map((b) => b.type))] : [],
});

function runBuild() {
  if (buildInFlight) {
    if (!buildQueued) {
      buildQueued = buildInFlight
        .catch(() => {}) // 前一轮失败也要接着跑这一轮（数据已经落盘了）
        .then(() => {
          buildQueued = null;
          return runBuild();
        });
    }
    return buildQueued;
  }

  const run = (async () => {
    const entry = path.join(PROJECT_ROOT, 'node_modules', 'astro', 'bin', 'astro.mjs');
    try {
      await fs.access(entry);
    } catch {
      throw httpError(500, '找不到 astro（node_modules/astro/bin/astro.mjs），先在启动器里做一次「首次设置」');
    }

    const started = Date.now();

    /*
     * 先跑图片管线再构建 —— package.json 里的 `build` 脚本也是这个顺序。
     * 编辑器这里不能改走 `pnpm build`（Windows 上 pnpm 是个 .cmd，起它要过 shell），
     * 所以直接 import 那个模块来跑。
     * 管线是增量的：没换过的图直接跳过，通常几十毫秒；只有第一次（或换了配置）
     * 才需要几十秒重编，所以它**不算进下面 astro 的超时**。
     * 它失败也不拦构建：站点照常出，只是图片退回原图。
     */
    let imageNote = '';
    try {
      const mod = await import('../../tools/images/optimize.mjs');
      const { stats } = await mod.optimizeAll({ quiet: true });
      imageNote = `图片管线：复用 ${stats.reused} / 新编 ${stats.encoded} / 小图跳过 ${stats.skipped}`;
    } catch (err) {
      imageNote = `图片管线没跑起来（${err.message}），这次按原图发`;
    }

    /**
     * 跑一次 astro build。
     *
     * ⚠ 2026-12-08 真踩到过：**两个构建同时往 dist 里写**，后起的那个当场死在
     * `EPERM: operation not permitted, copyfile … -> dist/…`（Vite 清目录时前一个
     * 正在拷同样的文件）。站长那边正在编辑器里点保存、我这边同时在跑验收，
     * 面板上就只留一句「构建没成功」。
     * 所以：① 构建前先抢一把**跨进程**的锁（同一个仓库同时只有一个 astro build）；
     *      ② 还失败就等一秒重试一次（外面有别的东西在构建时，第二次基本都能过）。
     * 真正的内容错误重试也没用，第二遍照样失败、照样把报错带回去。
     */
    const LOCK = path.join(PROJECT_ROOT, '.tmp', '.astro-build.lock');
    const acquire = async () => {
      for (let i = 0; i < 600; i += 1) {
        try {
          await fs.mkdir(LOCK, { recursive: false });
          return true;
        } catch (err) {
          if (err?.code !== 'EEXIST') return true; // 建不了锁也别把构建挡住
          /* 锁太老了（比如上一次被 Ctrl+C 掐了）就当它作废 */
          try {
            const st = await fs.stat(LOCK);
            if (Date.now() - st.mtimeMs > 5 * 60 * 1000) {
              await fs.rm(LOCK, { recursive: true, force: true });
              continue;
            }
          } catch {
            /* 刚被别人删了，下一圈就能抢到 */
          }
          await new Promise((r) => setTimeout(r, 500));
        }
      }
      return false;
    };
    const release = async () => {
      try {
        await fs.rm(LOCK, { recursive: true, force: true });
      } catch {
        /* 已经是别人的了 */
      }
    };

    const buildOnce = () =>
      new Promise((resolve, reject) => {
      const child = spawn(process.execPath, [entry, 'build'], { windowsHide: true,
        cwd: PROJECT_ROOT,
        stdio: ['ignore', 'pipe', 'pipe'],
      });

      let out = imageNote ? `${imageNote}\n` : '';
      const keep = (buf) => {
        out += buf.toString('utf8');
        // 只留尾巴：够看报错就行，别把整个构建日志塞进浏览器
        if (out.length > 8000) out = out.slice(-8000);
      };
      child.stdout.on('data', keep);
      child.stderr.on('data', keep);

      const timer = setTimeout(() => {
        child.kill();
        reject(httpError(500, '构建超时（180 秒），看看终端里是不是卡住了'));
      }, 180000);

      child.on('error', (err) => {
        clearTimeout(timer);
        reject(httpError(500, `构建起不来：${err.message}`));
      });
      child.on('exit', (code) => {
        clearTimeout(timer);
        if (code === 0) {
          resolve({ ok: true, ms: Date.now() - started, output: tailOf(out) });
        } else {
          const err = httpError(500, `构建失败（退出码 ${code}）：\n${tailOf(out)}`);
          err.output = tailOf(out);
          reject(err);
        }
      });
      });

    await acquire();
    try {
      try {
        return await buildOnce();
      } catch (err) {
        /* 只对"像是别人也在写 dist"那种错重试；内容错重试没意义 */
        const out = String(err?.output || err?.message || '');
        const racing = /EPERM|EBUSY|EACCES/i.test(out) || (/ENOENT/i.test(out) && /dist[\\/]/i.test(out));
        if (!racing) throw err;
        await new Promise((r) => setTimeout(r, 1200));
        return await buildOnce();
      }
    } finally {
      await release();
    }
  })();

  // 结束后放锁（成功失败都要放，否则一次失败就把后面的构建全堵死）。
  // 这里把 finally 之后的 promise 交给调用方，调用方 await 到的就是同一次构建的结果。
  buildInFlight = run.finally(() => {
    buildInFlight = null;
  });

  return buildInFlight;
}

/** 构建日志的尾巴，去掉空行 */
function tailOf(text) {
  const lines = String(text || '')
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => l.trim());
  return lines.slice(-12).join('\n');
}


async function sendPreview(res, targetPath) {
  let lastErr = null;
  for (const origin of PREVIEW_ORIGINS) {
    try {
      const r = await fetch(origin + targetPath, { redirect: 'follow' });
      const text = await r.text();
      res.writeHead(r.status, {
        'Content-Type': r.headers.get('content-type') || 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(text);
      return;
    } catch (err) {
      lastErr = err;
    }
  }
  throw httpError(
    502,
    `连不上本地预览服务（${PREVIEW_PORT}）。先在启动器里点「看效果」把它起起来。`
  );
}

/** 排版微调数据文件 */
const LAYOUT_FILE = path.join(PROJECT_ROOT, 'src', 'data', 'layout.json');

const LAYOUT_README =
  '编辑器「排版」模式存下来的微调值，按页面类型分组。dx/dy 是相对自身尺寸的百分比，' +
  's 是缩放倍数。全部为 0/1 时等于原始版式。可以手改，也可以让编辑器改。';

const PAGE_KEYS = ['home', 'board', 'post', 'list'];

async function readLayout() {
  return JSON.parse(await fs.readFile(LAYOUT_FILE, 'utf8'));
}

/**
 * 写回排版微调。
 *
 * 按页面类型分组（home / board / post / list），每组的键是元素锚点名。
 * 夹一下取值范围：偏移限制在 ±200%，缩放限制在 0.2~5 倍 ——
 * 没有这道闸，一次误拖就能把元素甩到屏幕外，而且很难找回来。
 * w / h 是明确的像素宽高，20~3000 之内才收（0 表示「跟着版式自动」）。
 */
async function writeLayout(payload) {
  if (!payload || typeof payload !== 'object' || !payload.pages) {
    throw httpError(400, '数据格式不对，需要 { pages: { home: {...}, ... } }');
  }

  const clamp = (v, lo, hi, dflt) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return dflt;
    return Math.min(hi, Math.max(lo, n));
  };

  // 先读现有的，再合并。不能直接替换 —— 一次只提交一个页面时，
  // 其他页面的微调会被整个抹掉（早先就踩过这个坑）。
  let prev = {};
  try {
    prev = (await readLayout()).pages || {};
  } catch {
    prev = {};
  }

  const pages = { ...prev };
  for (const [page, group] of Object.entries(payload.pages)) {
    if (!PAGE_KEYS.includes(page)) continue;
    if (!group || typeof group !== 'object') continue;

    const merged = { ...(pages[page] || {}) };
    for (const [key, v] of Object.entries(group)) {
      const o = v && typeof v === 'object' ? v : {};
      const entry = {
        dx: Math.round(clamp(o.dx, -200, 200, 0) * 10) / 10,
        dy: Math.round(clamp(o.dy, -200, 200, 0) * 10) / 10,
        s: Math.round(clamp(o.s, 0.2, 5, 1) * 100) / 100,
      };
      // 像素宽高：不填（0）就不写这一项，等于「跟着版式自动」
      const w = Number(o.w);
      if (Number.isFinite(w) && w >= 20) entry.w = Math.round(clamp(w, 20, 3000, 0));
      const h = Number(o.h);
      if (Number.isFinite(h) && h >= 16) entry.h = Math.round(clamp(h, 16, 3000, 0));
      merged[key] = entry;
    }
    pages[page] = merged;
  }

  try {
    await fs.copyFile(LAYOUT_FILE, `${LAYOUT_FILE}.bak`);
  } catch {
    /* 第一次写还没有原文件 */
  }

  const out = { _readme: LAYOUT_README, pages };
  await fs.writeFile(LAYOUT_FILE, `${JSON.stringify(out, null, 2)}\n`, 'utf8');
  return { ok: true, ...out };
}

/** 首页大板块数据文件 */
const BOARDS_FILE = path.join(PROJECT_ROOT, 'src', 'data', 'home-boards.json');

async function readBoards() {
  const text = await fs.readFile(BOARDS_FILE, 'utf8');
  return JSON.parse(text);
}

/* ------------------------------------------------------------------
   时间轴（独立于页面的一份数据）

   特意不塞进 home-boards.json：一条时间轴要好几个页面共用，
   混在版块树里就得靠 id 到处引用，树一改容易断。
   ------------------------------------------------------------------ */
const TIMELINES_FILE = path.join(PROJECT_ROOT, 'src', 'data', 'timelines.json');

async function readTimelines() {
  const text = await fs.readFile(TIMELINES_FILE, 'utf8');
  return JSON.parse(text);
}

/** 日期只收 yyyy-mm-dd，别的一律当没填 */
/**
 * 时间点的日期。
 *
 * 除了 `yyyy-mm-dd`，还认一个特殊值 **`today`** —— 那是「实时更新」的时间点：
 * 页面上永远显示今天，每天跟着变（构建时按构建那天算，打开页面时由脚本按
 * 访问者当天的日期重排整条轴）。所以它不算非法，得原样存下来。
 */
function cleanDate(v) {
  const s = String(v || '').trim();
  if (s === 'today') return s;
  return /^\d{4}-\d{1,2}-\d{1,2}$/.test(s) ? s : '';
}

/**
 * 「难以考据」那个时间点的位置（`at`）。
 *
 * 0 = 最早、1 = 最晚，是这条轴上的比例，最多留 4 位小数。
 * 数字一律夹进 0~1；**不是数字**（`'abc'`、空串、没填）给 0.5 ——
 * 位置写坏了也只是站错地方，不该把这个点整个丢掉。
 *
 * 只有 `kind: 'fuzzy'` 的点才有这一项，别的点写上来也会被丢掉
 * （它们的位置由 `date` 决定，多一个 at 只会让数据有两套真相）。
 */
function cleanAt(v) {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN;
  if (!Number.isFinite(n)) return 0.5;
  return Math.round(Math.min(1, Math.max(0, n)) * 10000) / 10000;
}

/**
 * 这条时间轴的**默认比例尺**：一刻度代表多少天（`tickDays`）。
 *
 * 页面上那根滑块的量程就是 1 天/格 ~ 365 天/格，所以这里只收 1~365 的
 * 有限数字，存之前收到两位小数。
 *
 * **非法值一律丢掉**（`'abc'` / `0` / `-3` / `999` / `null`），
 * 而不是夹到端点 —— 夹端点会让人以为「填错了也还能用」，
 * 实际上他填的那个值根本不是他要的。丢掉就等于没填，回到默认比例尺。
 * 返回 `null` 表示「这一项不该写进数据」。
 */
function cleanTickDays(v) {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN;
  if (!Number.isFinite(n) || n < 1 || n > 365) return null;
  return Math.round(n * 100) / 100;
}

/**
 * 时间轴清洗。
 *
 * 时间点和时间段都得活着才有意义：
 *   · 时间点：名字必须有；日期**除了难以考据那种**也必须有
 *     （没日期排不进轴 —— 但 `kind: 'fuzzy'` 的点本来就没有日期，
 *     位置由编辑器拖出来的 `at` 定，这种点必须留下）
 *   · 时间段：两端必须都指向**存在的时间点**，否则整段丢掉
 *     （指向一个已经被删掉的点，那段时间就是悬空的）。
 *     难考据的点也算「存在的时间点」，可以当端点
 */
function cleanTimelines(payload) {
  if (!payload || !Array.isArray(payload.timelines)) {
    throw httpError(400, '数据格式不对，需要 { timelines: [...] }');
  }

  const usedTl = new Set();
  const timelines = [];
  /*
    被丢掉的东西要记账。
    丢本身是设计好的（没日期的点排不进轴、端点没了的段是悬空的），
    但**不能悄悄丢** —— 编辑器那边会把这个数字报给用户，
    免得出现「点一下保存它就没了」这种对着空列表发愣的情况。
  */
  const dropped = { timelines: 0, points: 0, spans: 0 };

  payload.timelines.forEach((raw, ti) => {
    if (!raw || typeof raw !== 'object') {
      dropped.timelines++;
      return;
    }
    const title = String(raw.title || '').trim();
    if (!title) {
      dropped.timelines++;
      return;
    }

    let id = String(raw.id || '').trim();
    if (!id || usedTl.has(id)) id = `tl-${Date.now().toString(36)}-${ti + 1}`;
    usedTl.add(id);

    /*
      默认比例尺（一刻度多少天）。**合法才写** —— 老数据没这一项，
      过一遍编辑器不能凭空多出个字段来（不然整个文件全是 diff）。
      位置放在 rightName 后面，和契约里那份示例一致。
    */
    const tickDays = cleanTickDays(raw.tickDays);
    /*
      「一共跨了多少天」前面那句话（用户 2026-09-22 要的）：
      页面上显示成「{totalLabel} {N} 天」，不写就用默认的「共」。
      空串就当没写（不往文件里塞空字段，免得整个文件全是 diff）。
    */
    const totalLabel = String(raw.totalLabel || '').trim();
    const tl = {
      id,
      title,
      leftName: String(raw.leftName || '').trim() || '左侧',
      rightName: String(raw.rightName || '').trim() || '右侧',
      ...(tickDays === null ? {} : { tickDays }),
      ...(totalLabel ? { totalLabel } : {}),
      points: [],
      spans: [],
    };

    const usedP = new Set();
    const rawPoints = Array.isArray(raw.points) ? raw.points : [];
    rawPoints.forEach((pt, pi) => {
      if (!pt || typeof pt !== 'object') { dropped.points++; return; }
      const label = String(pt.label || '').trim();
      /*
        类型：时刻（moment）/ 事件（event）/ 难以考据（fuzzy）。
        只认这三个值，别的（包括老数据里根本没这一项）都当 moment。
      */
      const kind =
        pt.kind === 'event' ? 'event' : pt.kind === 'fuzzy' ? 'fuzzy' : pt.kind === 'moment' ? 'moment' : '';
      const fuzzy = kind === 'fuzzy';
      /*
        难考据的点**没有日期**（写了也丢掉）：它的位置在 `at` 里，
        由编辑器里拖着塔吊定下来。别的点照旧必须有日期。
      */
      const date = fuzzy ? '' : cleanDate(pt.date);
      if (!label || (!fuzzy && !date)) { dropped.points++; return; }
      let pid = String(pt.id || '').trim();
      if (!pid || usedP.has(pid)) pid = `${id}-p${pi + 1}`;
      usedP.add(pid);
      const point = { id: pid, side: pt.side === 'right' ? 'right' : 'left' };
      /*
        字段顺序也是照老数据来的：id / side / date / label / kind / href。
        老数据过一遍编辑器要能**逐字节原样写回**，不然用户一存盘
        整个 timelines.json 全是无意义的顺序变化。
      */
      if (fuzzy) {
        point.kind = 'fuzzy';
        point.at = cleanAt(pt.at);
        point.label = label;
      } else {
        point.date = date;
        point.label = label;
        // 时刻（moment）/ 事件（event）。老数据没这一项，渲染时按「时刻」算，
        // 所以认不出来就不写这个字段，不去污染数据。
        if (kind) point.kind = kind;
      }
      // 点一下跳去哪：和地图图钉同一套链接规则（javascript: / data: 一律丢掉）
      const href = cleanLink(pt.href);
      if (href) point.href = href;
      tl.points.push(point);
    });

    const ids = new Set(tl.points.map((p) => p.id));
    const usedS = new Set();
    const rawSpans = Array.isArray(raw.spans) ? raw.spans : [];
    rawSpans.forEach((sp, si) => {
      if (!sp || typeof sp !== 'object') { dropped.spans++; return; }
      const name = String(sp.name || '').trim();
      if (!name) { dropped.spans++; return; }
      const from = String(sp.from || '').trim();
      const to = String(sp.to || '').trim();
      if (!ids.has(from) || !ids.has(to) || from === to) { dropped.spans++; return; }
      let sid = String(sp.id || '').trim();
      if (!sid || usedS.has(sid)) sid = `${id}-s${si + 1}`;
      usedS.add(sid);
      const span = { id: sid, name, from, to };
      // 挂哪一侧：left / right / both，认不出来就不写（渲染时按起点那侧算）
      if (sp.side === 'left' || sp.side === 'right' || sp.side === 'both') span.side = sp.side;
      const shref = cleanLink(sp.href);
      if (shref) span.href = shref;
      tl.spans.push(span);
    });

    timelines.push(tl);
  });

  return { timelines, dropped };
}

/* ------------------------------------------------------------------
   导航分类库（src/data/navs.json）

   和时间轴一个道理：**先建可复用的单位，页面里只引用**。
   这里可复用的单位是「大分类」（category）。用户的原话是：有些条目对应的
   页面既属于 A 大分类又属于 B 大分类 —— A 页的导航可能是「甲 + 乙」、
   B 页是「甲 + 丙」，甲里那几十条条目只该录一次。所以页面块里存的是
   `{ id, type:'nav', cats:[分类 id…] }`，改一次分类、所有引用它的页面一起变。
   ------------------------------------------------------------------ */
const NAVS_FILE = path.join(PROJECT_ROOT, 'src', 'data', 'navs.json');

/**
 * 读分类库。
 *
 * 文件坏了 / 还没建都当**空库**（不抛错）：分类库挂了不该让整个「导航」
 * 面板打不开 —— 那样用户连修都没法修。真正的解析错误在 POST 的写回里
 * 会体现出来（写回的是清洗后的干净数据）。
 */
async function readNavs() {
  try {
    const data = JSON.parse(await fs.readFile(NAVS_FILE, 'utf8'));
    const out = { categories: Array.isArray(data?.categories) ? data.categories : [] };
    if (Array.isArray(data?._readme)) out._readme = data._readme;
    return out;
  } catch {
    return { categories: [] };
  }
}

/**
 * 分类库清洗。
 *
 * 结构是**三层**：categories[ 大分类 ] → groups[ 子分类 ] → subgroups[ 细分类 ] → items[ 条目 ]。
 * （子分类自己也能直接挂条目 —— 一个子分类可以同时有 items 和 subgroups，
 * 站点渲染时先铺直接挂的条目、再铺细分类。）
 *
 * 规则（和契约、和 navs.json 里那份 `_readme` 一致）：
 *   · 大分类必须有 id + title，**id 全库唯一** —— 页面就是靠 id 引它的
 *   · 子分类必须有 id + title，id **只要求在大分类内唯一**（`_readme` 就是这么写的）
 *   · 细分类必须有 id + title，id **只要求在同一条子分类内唯一**；只做这一层，
 *     不再往下嵌；`subgroups` 缺省或空数组时**不写这个字段**（老数据逐字节不变）
 *   · 条目必须有 id + text（id 只在**同一个列表里**不撞就行：同一条目出现在
 *     两个子分类 / 两个细分类里很常见，这时 id 一样也不该把谁丢掉）；
 *     href 走和别处同一套地址校验（非法就丢这个字段，条目还在），image / tip 可选
 *   · **只有结构非法才丢**：不是对象 / id 空 / title 空 / id 撞了。
 *     「空」不算非法 —— 先建好分类、条目以后慢慢填是最正常的工作流，
 *     以前这里把空分类/空子分类当垃圾丢掉，用户建完点保存东西就没了。
 *   · 空数组的字段不写（`subgroups` 空了不写这个字段，老数据逐字节不变）；
 *     但 `items` 一直写（站点读 `g.items.length`，少这个字段会报错）
 *   · `_readme`（那份字段说明）原样保留，别弄丢
 *
 * 字段顺序照现状来（group: id/title/items/subgroups，subgroup: id/title/items），
 * 所以老数据过一遍不会因为顺序变化产生无意义的 diff。
 */
function cleanNavs(payload, fallbackReadme) {
  const dropped = { categories: 0, groups: 0, subgroups: 0, items: 0 };
  const categories = [];
  const usedCat = new Set();

  /** 一个列表（子分类的 items 或细分类的 items）里的条目：同一套规则走两遍 */
  const cleanItems = (rawItems, usedI) => {
    const items = [];
    for (const ri of Array.isArray(rawItems) ? rawItems : []) {
      if (!ri || typeof ri !== 'object') { dropped.items++; continue; }
      const iid = String(ri.id || '').trim();
      const text = String(ri.text || '').trim();
      if (!iid || !text || usedI.has(iid)) { dropped.items++; continue; }
      usedI.add(iid);
      const item = { id: iid, text };
      const href = cleanLink(ri.href);
      if (href) item.href = href;
      const image = String(ri.image || '').trim();
      if (image) item.image = image;
      const tip = String(ri.tip || '').trim();
      if (tip) item.tip = tip;
      items.push(item);
    }
    return items;
  };

  for (const rc of Array.isArray(payload?.categories) ? payload.categories : []) {
    if (!rc || typeof rc !== 'object') { dropped.categories++; continue; }
    const id = String(rc.id || '').trim();
    const title = String(rc.title || '').trim();
    if (!id || !title || usedCat.has(id)) { dropped.categories++; continue; }

    const groups = [];
    const usedG = new Set();
    for (const rg of Array.isArray(rc.groups) ? rc.groups : []) {
      if (!rg || typeof rg !== 'object') { dropped.groups++; continue; }
      const gid = String(rg.id || '').trim();
      const gtitle = String(rg.title || '').trim();
      if (!gid || !gtitle || usedG.has(gid)) { dropped.groups++; continue; }

      const items = cleanItems(rg.items, new Set());

      // 再往下一层：细分类（只做这一层，不再嵌）
      const subgroups = [];
      const usedS = new Set();
      for (const rs of Array.isArray(rg.subgroups) ? rg.subgroups : []) {
        if (!rs || typeof rs !== 'object') { dropped.subgroups++; continue; }
        const sid = String(rs.id || '').trim();
        const stitle = String(rs.title || '').trim();
        if (!sid || !stitle || usedS.has(sid)) { dropped.subgroups++; continue; }
        // 还没有条目的细分类**照样留着** —— 见下面那段「空的不再丢」
        usedS.add(sid);
        subgroups.push({ id: sid, title: stitle, items: cleanItems(rs.items, new Set()) });
      }

      usedG.add(gid);
      /*
        空**不再**等于非法。

        用户的原话：「我在导航里创建了新大分类和子分类以后，如果里面没有加入
        具体的条目，点击保存创建会直接失败……我很多时候需要先想好分类再写入
        具体条目」。所以现在只有**结构非法**才丢（不是对象 / id 空 / title 空 /
        id 撞了），没有条目的子分类、既没条目也没细分类的子分类、
        没有子分类的大分类**一律原样保留**，等他慢慢往里填。

        空数组的字段还是不写：`subgroups` 空了就不写这个字段（老数据逐字节不变）。
        `items` 例外，**一直写**（哪怕是 `[]`）—— 站点那边 NavBlock 读的是
        `g.items.length` / `sg.items.length`，少这个字段会直接报错。
      */
      const group = { id: gid, title: gtitle, items };
      if (subgroups.length) group.subgroups = subgroups;
      groups.push(group);
    }
    usedCat.add(id);

    const cat = { id, title };
    const note = String(rc.note || '').trim();
    if (note) cat.note = note;
    /*
      顶上那行里点这个分类名跳去哪（可空）。
      空着 = 跳下面自己那一节（只有一个分类时渲染成一行字，不做成链接）；
      填了就照这个地址走，站内 / 外链都认 —— 和条目的 href 同一套规则。
    */
    const catLink = cleanLink(rc.link);
    if (catLink) cat.link = catLink;
    cat.groups = groups;
    categories.push(cat);
  }

  const file = {};
  const readme = Array.isArray(payload?._readme) ? payload._readme : fallbackReadme;
  if (Array.isArray(readme)) file._readme = readme;
  file.categories = categories;
  return { file, dropped };
}

/**
 * 锚点清单：`dist/anchors.json`（站点构建时导出）。
 *
 * 形状：`{ pages: [ { href, title, anchors: [ { id, text, kind } ] } ] }`
 * —— `id` 就是页面里的 `id="…"`（标题是原样的中文标题，块是 `blk-<块id>`），
 * `kind` 是 h2/h3/image/text/… 这类，`text` 是给人看的标签。
 *
 * 读不到 / 坏了都返回**空清单 + 一句说明**：这是构建产物，没构建过很正常，
 * 不该让「选位置」那个按钮变成报错弹窗。
 */
async function readAnchors() {
  const file = path.join(PROJECT_ROOT, 'dist', 'anchors.json');
  try {
    const data = JSON.parse(await fs.readFile(file, 'utf8'));
    const pages = Array.isArray(data?.pages) ? data.pages : [];
    return { ok: true, pages };
  } catch {
    return { ok: true, pages: [], note: '还没有构建产物，先保存并重新构建一次' };
  }
}

/**
 * 哪些页面引用了哪些大分类。
 *
 * 读的是**盘上那份** home-boards.json：分类库和页面是分开保存的，
 * 用户要知道的是「保存之后有哪些页面会跟着变」，而不是「草稿里现在怎样」。
 * 导航面板左栏显示「被 N 个页面引用」、删分类前告诉用户是哪几页，都用它。
 */
async function navRefs() {
  let boards = [];
  try {
    const data = await readBoards();
    boards = Array.isArray(data?.boards) ? data.boards : [];
  } catch {
    return [];
  }
  const out = [];
  for (const f of flatBoardPages(boards)) {
    const cats = [];
    for (const b of Array.isArray(f.node?.page) ? f.node.page : []) {
      if (!b || b.type !== 'nav') continue;
      for (const c of Array.isArray(b.cats) ? b.cats : []) {
        const s = String(c ?? '').trim();
        if (s && !cats.includes(s)) cats.push(s);
      }
    }
    if (cats.length) out.push({ id: f.id, title: f.title, url: f.url, cats });
  }
  return out;
}

/**
 * 递归清理一个节点。
 *
 * 关键：必须保住 id。id 是「文章归类到节点」的唯一依据
 * （文章 frontmatter 里存 subs: [id]），丢了就等于把归类关系全切断。
 * 早先重建对象时只写了 label 和 href，用户每次动一下子版块 id 就被抹掉 ——
 * 归类勾选框变空就是这么来的。
 *
 * 新增节点没有 id 就补一个。不用标题当 id：名字一改归类关系就断。
 */
/**
 * 页面内容块的清洗。
 *
 * 只认这几种块，每种按字段白名单收 —— 编辑器传上来的东西不一定干净，
 * 而这个数组会被渲染到页面上（文字还会走 Markdown 渲染），
 * 与其相信前端，不如在这里收一遍。
 *
 * 块 id 必须留着：排版模式的锚点是 pg-<id>，id 一变，之前调好的位置就丢了。
 * 缺 id 或者撞了才补一个。
 */
const BLOCK_WIDTHS = new Set(['full', 'wide', 'half', 'third']);
const CARD_SHAPES = new Set(['wide', 'square', 'tall']);
const CARD_SIZES = new Set(['l', 'm', 's']);

/** 卡片比例/大小：不认识的值一律不要，留空表示「跟整块默认」 */
function cleanCardShape(v) {
  return CARD_SHAPES.has(v) ? v : undefined;
}
function cleanCardSize(v) {
  return CARD_SIZES.has(v) ? v : undefined;
}

/** 卡片的像素宽高：20~2400 之内的整数才收，其它当没填 */
function cleanCardPx(v, max = 2400) {
  const n = Number(v);
  if (!Number.isFinite(n)) return undefined;
  const r = Math.round(n);
  if (r < 20 || r > max) return undefined;
  return r;
}

/**
 * 链接版块的目标地址。
 *
 * 这是个会被渲染成 <a href> 的东西，所以必须收一遍：
 * 只留 http(s) / mailto / tel / 站内 /路径 / #锚点，
 * javascript: 和 data: 这类一律丢掉（不然就是一条能执行脚本的链接）。
 * 用户只写了 example.com 这种，帮他补上 https://。
 */
function cleanLink(raw) {
  const s = String(raw ?? '').trim();
  if (!s) return undefined;
  if (s.startsWith('/') || s.startsWith('#')) return s;
  if (/^(https?:|mailto:|tel:)/i.test(s)) return s;
  if (/^[\w-]+(\.[\w-]+)+([/?#][^\s]*)?$/.test(s)) return `https://${s}`;
  return undefined;
}

/**
 * 划分线的颜色。
 *
 * 只认 `#rrggbb`（`#abc` 这种三位简写补全成六位，统一大小写）。
 * 这个值最后会写进 SVG 的 style / stroke，等于半个代码注入口子，
 * 所以格式不对就整条丢掉 —— 渲染端有默认橙色兜底，不会画出隐形线。
 */
function cleanHexColor(raw) {
  const s = String(raw ?? '').trim();
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(s);
  if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`.toLowerCase();
  const full = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(s);
  if (full) return s.toLowerCase();
  return undefined;
}

function cleanBlocks(raw, ownerId) {
  if (!Array.isArray(raw)) return [];

  const used = new Set();
  const out = [];

  raw.forEach((b, i) => {
    if (!b || typeof b !== 'object') return;
    const type = String(b.type || '');

    let id = String(b.id || '').trim();
    if (!id || used.has(id)) {
      id = `${ownerId}-p${i + 1}`;
      let n = 1;
      while (used.has(id)) id = `${ownerId}-p${i + 1}-${n++}`;
    }
    used.add(id);

    /*
      所有块都从这一个出口出去，于是「认领的时间点/时间段」只需要在这里
      收一次 —— cleanBlocks 里十种块各有各的早期 return，挨个补容易漏。
    */
    const pushBlock = (block) => {
      if (!block) return;
      const tp = String(b.timePoint || '').trim();
      if (tp) block.timePoint = tp;
      const ts = String(b.timeSpan || '').trim();
      if (ts) block.timeSpan = ts;
      /*
        模版导入的空格子（见 stripBlockForTemplate 上面那段说明）：
        b.placeholder === true 时把这个记号原样带回去，编辑器和站点都认它。
      */
      if (b.placeholder === true) block.placeholder = true;
      out.push(block);
    };

    if (type === 'text') {
      const text = String(b.text ?? '');
      if (text.trim()) pushBlock({ id, type, text });
      return;
    }

    if (type === 'image') {
      const src = String(b.src || '').trim();
      /* 空格子（模版导入的）留着；别的空图还是丢掉 */
      if (!src && b.placeholder !== true) return;
      const block = { id, type, src };
      const alt = String(b.alt || '').trim();
      if (alt) block.alt = alt;
      block.width = BLOCK_WIDTHS.has(b.width) ? b.width : 'wide';
      pushBlock(block);
      return;
    }

    if (type === 'link') {
      const text = String(b.text || '').trim();
      const href = String(b.href || '').trim();
      if ((!text || !href) && b.placeholder !== true) return;
      pushBlock({ id, type, text, href });
      return;
    }

    if (type === 'divider') {
      // 分隔线本身没内容，中间那句话可选
      const block = { id, type };
      const text = String(b.text || '').trim();
      if (text) block.text = text;
      pushBlock(block);
      return;
    }

    if (type === 'columns') {
      const left = String(b.left ?? '');
      const right = String(b.right ?? '');
      // 两边都空就没有存在的意义（模版导入的空格子除外）
      if (!left.trim() && !right.trim() && b.placeholder !== true) return;
      pushBlock({ id, type, left, right });
      return;
    }

    if (type === 'video') {
      const src = String(b.src || '').trim();
      if (!src && b.placeholder !== true) return;
      const block = { id, type, src };
      const caption = String(b.caption || '').trim();
      if (caption) block.caption = caption;
      pushBlock(block);
      return;
    }

    if (type === 'posts') {
      const block = { id, type };
      const text = String(b.text || '').trim();
      if (text) block.text = text;
      pushBlock(block);
      return;
    }

    if (type === 'toc') {
      // 目录块自己不写内容（标题是从别处的「## 小标题」收集来的），
      // 只有「目录」这两个字本身可以改，所以 text 可选
      const block = { id, type };
      const text = String(b.text || '').trim();
      if (text) block.text = text;
      pushBlock(block);
      return;
    }

    /*
      助手日志 / 近期更新（2026-09-28 加的）：这两块的数据都在**别的文件**里
      （mianyu.json / recent-edits.json），页面里只存"摆这一块"这件事本身。
      所以这里收的东西很少 —— 不认这两类的话，用户在编辑器里一保存，
      这两块就被白名单悄悄丢掉了（页面上只剩一个空位置，最难查的那种）。
    */
    if (type === 'logs') {
      const block = { id, type };
      const text = String(b.text || '').trim();
      if (text) block.text = text;
      pushBlock(block);
      return;
    }

    if (type === 'cistern') {
      /*
        涣愿终池的核心区（2026-11-17）：块里只有两样要存的东西 ——
        那块的大标题（`text`）和可选的实景底图（`bg`）。内容一律不存进页面
        （按"今天"在浏览器里从 /cistern.json 现挑）。

        ⚠ 这里是"认不认这个块"的唯一关口：漏了这个分支，用户在编辑器里
        一保存，这一页的核心区就**静默消失**（同 sidebar / album 那个坑）。
      */
      const block = { id, type };
      const head = String(b.text || '').trim();
      if (head) block.text = head;
      const bg = String(b.bg || '').trim();
      if (bg) block.bg = bg;
      pushBlock(block);
      return;
    }

    if (type === 'codex') {
      /*
        图鉴（2026-11-23）：正方形方块墙，点一条跳去它自己的页面。
        ⚠ 和 sidebar / album 同一个关口 —— 漏了这个分支，用户辛苦攒的几百条
        一保存就**静默消失**（而且图鉴正是条目最多的那一种块，丢起来最心疼）。
        条目规则：名字和图片**至少有一个**（站长 2026-11-23：「允许新建条目时不上传
        图片只写名字 方便预留占位符」）；两个都没有的才丢。链接按站点那套白名单收。
      */
      const items = [];
      for (const [i, it] of (Array.isArray(b.items) ? b.items : []).entries()) {
        if (!it || typeof it !== 'object') continue;
        const name = String(it.name ?? '').trim();
        const src = String(it.src ?? '').trim();
        if (!name && !src) continue;
        const one = { id: String(it.id || '').trim() || `${id}-i${i + 1}`, name };
        if (src) one.src = src;
        const href = String(it.href ?? '').trim();
        if (SAFE_LINK.test(href)) one.href = href;
        items.push(one);
        if (items.length >= 2000) break;
      }
      /*
        ⚠ 一条都没有也**留着**（和相册那种"没图就丢"的做法不同）：
        图鉴是"先加一块、再一条条攒"的东西，站点那边 `isBlankBlock` 本来就会把
        空块藏起来；这里要是丢掉，用户加了块、还没来得及加条目就保存一次，
        整块就没了 —— 正是 sidebar / album 那类"加了它自己消失"的坑。
      */
      const block = { id, type, items };
      const head = String(b.text || '').trim();
      if (head) block.text = head;
      pushBlock(block);
      return;
    }

    if (type === 'album') {
      /*
        相册（2026-11-11）：一个块一组照片，每张可带描述。
        ⚠ 这是"认不认这个块"的唯一关口 —— 漏了，用户批量传好的照片一保存就静默消失。
        没图的照片丢掉；一张不剩才算空块（模版导入的空相册要留着）。
      */
      const photos = [];
      for (const [i, ph] of (Array.isArray(b.photos) ? b.photos : []).entries()) {
        if (!ph || typeof ph !== 'object') continue;
        const src = String(ph.src || '').trim();
        if (!src) continue;
        const one = { id: String(ph.id || '').trim() || `${id}-p${i + 1}`, src };
        const alt = String(ph.alt ?? '').trim();
        if (alt) one.alt = alt;
        const note = String(ph.note ?? '').trim();
        if (note) one.note = note;
        photos.push(one);
        if (photos.length >= 300) break;
      }
      if (!photos.length && b.placeholder !== true) return;
      const block = { id, type, photos };
      const head = String(b.text || '').trim();
      if (head) block.text = head;
      pushBlock(block);
      return;
    }
    if (type === 'sidebar') {
      /*
        侧边栏（2026-10-15 加）：rows = 格子，span = 跨几个板块。

        ⚠ 这里是"认不认这个块"的唯一关口：漏一个分支，用户填好的侧边栏一保存就**静默消失**
        （这个坑以前踩过好几次，见上面那段注释）。所以：
          · 认不出的 kind 一律当 text（宁可当文字，也不要整块丢）；
          · 每一格都按 kind 校验必需字段，缺了就跳过那一格（不是跳过整块）；
          · 整块一格都不剩时才算空块 —— 但模版导入的空格子（placeholder）要留着。
      */
      const rows = [];
      for (const r of Array.isArray(b.rows) ? b.rows : []) {
        if (!r || typeof r !== 'object') continue;
        const kind = SIDEBAR_KINDS.has(String(r.kind)) ? String(r.kind) : 'text';
        const row = { id: String(r.id || '').trim() || `${id}-r${rows.length + 1}`, kind };
        const label = String(r.label ?? '').trim();
        if (label) row.label = label;                       // 左边那一小格的标题
        if (kind === 'text') {
          const text = String(r.text ?? '');
          if (!text.trim() && b.placeholder !== true) continue;
          row.text = text;
        } else if (kind === 'image') {
          const src = String(r.src || '').trim();
          if (!src && b.placeholder !== true) continue;
          row.src = src;
          const alt = String(r.alt ?? '').trim();
          if (alt) row.alt = alt;
        } else if (kind === 'link') {
          const href = String(r.href || '').trim();
          if (!href && b.placeholder !== true) continue;
          row.href = href;
          const text = String(r.text ?? '').trim();
          if (text) row.text = text;
        } else {
          const items = [];
          for (const it of Array.isArray(r.items) ? r.items : []) {
            if (!it || typeof it !== 'object') continue;
            const text = String(it.text ?? '').trim();
            if (!text) continue;
            const one = { id: String(it.id || '').trim() || `${row.id}-i${items.length + 1}`, text };
            const image = String(it.image || '').trim();
            if (image) one.image = image;
            const href = String(it.href || '').trim();
            if (href) one.href = href;
            items.push(one);
          }
          if (!items.length && b.placeholder !== true) continue;
          row.items = items;
        }
        rows.push(row);
      }
      if (!rows.length && b.placeholder !== true) return;
      const block = { id, type, rows };
      const head = String(b.text || '').trim();
      if (head) block.text = head;
      const span = Number(b.span);
      if (Number.isFinite(span) && span >= 1) block.span = Math.max(1, Math.min(20, Math.round(span)));
      pushBlock(block);
      return;
    }

    if (type === 'recent') {
      const block = { id, type };
      const text = String(b.text || '').trim();
      if (text) block.text = text;
      const n = Number(b.count);
      if (Number.isFinite(n) && n >= 1) block.count = Math.min(12, Math.round(n));
      pushBlock(block);
      return;
    }

    if (type === 'nav') {
      /*
        导航块：**引用**分类库里的几个大分类（`cats` 就是分类 id 的列表，
        顺序 = 页面上的显示顺序）。这里存的是一串 id，不是条目的拷贝 ——
        改分类内容不用动页面，这正是「可复用导航」的全部意义。

        `cats` 里**故意保留库里暂时不存在的 id**：作者可能先把引用写进页面、
        再去库里建那个分类；站点那边认不出来的 id 直接跳过，不会因此构建失败。
        （时间轴那边「找不到的时间点就跳过」也是这个态度。）
      */
      const cats = [];
      for (const c of Array.isArray(b.cats) ? b.cats : []) {
        const s = String(c ?? '').trim();
        if (s && !cats.includes(s)) cats.push(s);
      }
      const block = { id, type, cats };
      // 顶栏那行字（不写就是「分类」）
      const text = String(b.text || '').trim();
      if (text) block.text = text;
      pushBlock(block);
      return;
    }

    if (type === 'map') {
      /* 站内地图（2026-11-02）：只存一个 id，道路/地点都在 src/data/maps.json 里 */
      const siteMapId = String(b.siteMapId || '').trim();
      /*
        地图是「分页」结构：每一页各有自己的图、图钉、划分线和简介。
        坐标全按 0~100 的百分比收，越界的夹回来；小数点留两位就够，
        省得 JSON 里拖一长串浮点尾巴。
      */
      const pct = (v) => {
        const n = Number(v);
        if (!Number.isFinite(n)) return null;
        return Math.round(Math.min(100, Math.max(0, n)) * 100) / 100;
      };

      let rawPages = Array.isArray(b.pages) ? b.pages : [];
      /*
        兼容最早那版「只有一页」的写法：块上直接挂 src + markers（纷湖那张图
        就是这么存下来的）。把它当成一页收，存回去就自动变成新的分页结构了，
        用户不用重新做一遍。
      */
      if (!rawPages.length && String(b.src || '').trim()) rawPages = [b];
      const usedPage = new Set();
      const pages = [];

      rawPages.forEach((pg, pi) => {
        if (!pg || typeof pg !== 'object') return;
        const src = String(pg.src || '').trim();
        // 没选图的页直接不要：一页空白摆在那儿只会让人以为坏了
        if (!src) return;

        let pid = String(pg.id || '').trim();
        if (!pid || usedPage.has(pid)) pid = `${id}-p${pi + 1}`;
        usedPage.add(pid);

        const page = { id: pid, src, markers: [], lines: [] };
        const alt = String(pg.alt || '').trim();
        if (alt) page.alt = alt;
        const text = String(pg.text || '').trim();
        if (text) page.text = text;

        // ---- 图钉 ----
        const usedM = new Set();
        const rawMarkers = Array.isArray(pg.markers) ? pg.markers : [];
        rawMarkers.forEach((m, mi) => {
          if (!m || typeof m !== 'object') return;
          const title = String(m.title || '').trim();
          // 没名字的图钉鼠标移上去什么都不显示、点也不知道去哪，留着只是碍事
          if (!title) return;
          const x = pct(m.x);
          const y = pct(m.y);
          if (x === null || y === null) return;

          let mid = String(m.id || '').trim();
          if (!mid || usedM.has(mid)) mid = `${pid}-m${mi + 1}`;
          usedM.add(mid);

          const marker = { id: mid, kind: m.kind === 'region' ? 'region' : 'building', x, y, title };
          const href = cleanLink(m.href);
          if (href) marker.href = href;
          page.markers.push(marker);
        });

        // ---- 区域划分线 ----
        const usedL = new Set();
        const rawLines = Array.isArray(pg.lines) ? pg.lines : [];
        rawLines.forEach((ln, li) => {
          if (!ln || typeof ln !== 'object') return;
          const x1 = pct(ln.x1);
          const y1 = pct(ln.y1);
          const x2 = pct(ln.x2);
          const y2 = pct(ln.y2);
          if (x1 === null || y1 === null || x2 === null || y2 === null) return;
          // 起终点几乎重合的当误触，别留一根看不见的线在那儿
          if (Math.abs(x2 - x1) < 0.5 && Math.abs(y2 - y1) < 0.5) return;

          let lid = String(ln.id || '').trim();
          if (!lid || usedL.has(lid)) lid = `${pid}-l${li + 1}`;
          usedL.add(lid);

          const line = { id: lid, x1, y1, x2, y2 };
          /*
            颜色是这条线自己的，只认 #rrggbb（三位简写补全成六位）。
            它是直接进 SVG 样式 / style 属性的，所以必须在这里卡死格式：
            认不出来就直接不写这个字段，渲染时回落到默认橙色，
            绝不能把用户传的任意字符串原样存下来。
          */
          const lc = cleanHexColor(ln.color);
          if (lc) line.color = lc;
          page.lines.push(line);
        });

        pages.push(page);
      });

      /*
        站内地图（2026-11-02）：块上只存一个 id —— 底图和道路/地点都在
        src/data/maps.json 里（世界坐标），所以它**不受"一页都没有就丢块"那条影响**。
      */
      const withSite = (block) => {
        if (siteMapId) block.siteMapId = siteMapId;
        return block;
      };

      /*
        一页都没留下 = 这个块是空的 → 丢掉；但模版导入的空地图要留着
        （页数就是结构：用户知道这里有一张图要传）。
      */
      if (!pages.length && b.placeholder !== true) return;
      if (!pages.length) {
        pushBlock(withSite({ id, type, pages: (Array.isArray(b.pages) ? b.pages : [{}]).map((pg, pi) => ({
          id: String(pg?.id || `${id}-p${pi + 1}`),
          src: '',
          markers: [],
          lines: [],
        })) }));
        return;
      }
      pushBlock(withSite({ id, type, pages }));
      return;
    }

    if (type === 'children') {
      pushBlock({
        id,
        type,
        shape: CARD_SHAPES.has(b.shape) ? b.shape : 'wide',
        size: CARD_SIZES.has(b.size) ? b.size : 'l',
      });
      return;
    }

    /*
      单张子页面卡（2026-09-24）：把这一层的**某一项**摆在这个位置。

      ref 存的是子节点的 id（不是地址 —— 地址会跟着树上位置变，id 不会）。
      认不出来的 id **故意留着**（和下面 nav 的 cats 一个态度）：作者可能先把位置
      摆好、再去树里建那一项；站点那边认不出来就跳过、并在页面上留一句提示，
      不会因此构建失败。
    */
    if (type === 'card') {
      /*
        ⚠ 这里**不**因为 ref 是空的就丢掉整块（和 cardbox 一样）：
        编辑器里「先放一张卡、再去挑是哪张」是正常流程，
        保存一次就把卡片弄没了会很莫名。站点那边认不出 ref 就整块不画。
      */
      pushBlock({
        id,
        type,
        ref: String(b.ref || '').trim(),
        shape: CARD_SHAPES.has(b.shape) ? b.shape : 'wide',
        size: CARD_SIZES.has(b.size) ? b.size : 'l',
      });
      return;
    }

    /*
      子版块框：一个有边框、自己会滚的容器，按 refs 的顺序装若干张卡。

      · refs 去重、丢掉空串；
      · **空框也留着**：编辑器里「先加个框、再往里挑卡」是正常流程，
        保存一次就把框弄没了会很莫名（columns 那种"两边都空就没意义"的判断
        在这里不成立 —— 框本身是作者特意放的结构）；
      · max 是框的最高高度（像素），和卡片宽高共用一套清洗。
    */
    if (type === 'cardbox') {
      const refs = [];
      for (const r of Array.isArray(b.refs) ? b.refs : []) {
        const s = String(r ?? '').trim();
        if (s && !refs.includes(s)) refs.push(s);
      }
      const block = {
        id,
        type,
        refs,
        shape: CARD_SHAPES.has(b.shape) ? b.shape : 'wide',
        size: CARD_SIZES.has(b.size) ? b.size : 'l',
      };
      const max = cleanCardPx(b.max);
      if (max) block.max = max;
      pushBlock(block);
      return;
    }
  });

  return out;
}

function cleanNode(raw, parentId, used) {
  if (!raw || typeof raw !== 'object') return null;
  const title = String(raw.title || raw.label || '').trim();
  if (!title) return null;

  let id = String(raw.id || '').trim();
  if (!id || used.has(id)) {
    let n = 1;
    while (used.has(`${parentId}-${n}`)) n += 1;
    id = `${parentId}-${n}`;
  }
  used.add(id);

  const out = { id, title };
  // 副标题：面板标题旁边那行小字。以前这里只认顶层大板块的副标题（writeBoards 里），
  // 子版块的副标题一保存就被丢掉 —— 编辑器里能填、填完却没了，属于静默丢数据。
  const subtitle = String(raw.subtitle || '').trim();
  if (subtitle) out.subtitle = subtitle;
  const href = String(raw.href || '').trim();
  if (href) out.href = href;
  const image = String(raw.image || '').trim();
  if (image) out.image = image;
  // 版式字段：目前只有 'region'（三列分区）。编辑器界面上没有开关，
  // 但必须原样带过去 —— 不认识的字段会被这里丢掉，用户一保存版式就没了。
  const layout = String(raw.layout || '').trim();
  if (layout) out.layout = layout;
  // 页面内容（介绍文字 / 图片 / 链接 / 分隔线 / 两栏 / 视频 / 文章 / 目录 / 地图 /
  //          子页面块 / 单张子页面卡 / 子版块框）
  const page = cleanBlocks(raw.page, id);
  if (page.length) out.page = page;

  // 这一项作为「子页面卡」出现时的比例和大小（空 = 跟「子页面」块的默认值）
  const cardShape = cleanCardShape(raw.cardShape);
  if (cardShape) out.cardShape = cardShape;
  const cardSize = cleanCardSize(raw.cardSize);
  if (cardSize) out.cardSize = cardSize;
  // 卡片的像素宽高：填了就盖过上面的档位
  const cardW = cleanCardPx(raw.cardW);
  if (cardW) out.cardW = cardW;
  const cardH = cleanCardPx(raw.cardH);
  if (cardH) out.cardH = cardH;

  // 链接版块：填了就点它直接跳走，不再有自己的页面
  const link = cleanLink(raw.link);
  if (link) out.link = link;

  /*
    上方那行位置链接（面包屑）跳去哪 —— 留空 = 回它自己那一页。
    和 link / href 同一套地址规则（站内 / http(s) / mailto / tel / #锚点），
    不认识的值直接丢掉（退回默认），免得写出一个死链。
  */
  const crumbHref = cleanLink(raw.crumbHref);
  if (crumbHref) out.crumbHref = crumbHref;

  /*
    时间轴：这一页用哪条轴、以及这一页自己认领哪个时间点/时间段。
    不认识的字段会被这里丢掉，所以必须显式带过去 —— 不然编辑器里
    选好了时间轴，一保存就没了。
  */
  const timeline = String(raw.timeline || '').trim();
  if (timeline) out.timeline = timeline;
  const timePoint = String(raw.timePoint || '').trim();
  if (timePoint) out.timePoint = timePoint;
  const timeSpan = String(raw.timeSpan || '').trim();
  if (timeSpan) out.timeSpan = timeSpan;

  const kids = Array.isArray(raw.children) ? raw.children : [];
  const children = kids.map((k) => cleanNode(k, id, used)).filter(Boolean);
  if (children.length) out.children = children;

  return out;
}

/**
 * 站内地图的标注存盘（2026-11-02）：只改 roads / places。
 *
 * ⚠ **绝不动** src / width / height / originX / originZ / blocksPerPixel —— 那几个是
 * `tools/maps/xaero-export.mjs` 解码 Xaero 时算出来的。编辑器要是能改它们，一次误操作
 * 就会让所有标注集体偏位（用户最怕的正是这个）。所以这里读旧文件、只替换标注、原样写回。
 */
async function writeMapMarks(payload) {
  if (!payload || !String(payload.id || '').trim()) throw httpError(400, '数据格式不对，需要 { id, roads, places }');
  const file = path.join(PROJECT_ROOT, 'src/data/maps.json');
  let doc;
  try {
    doc = JSON.parse(await fs.readFile(file, 'utf8'));
  } catch (err) {
    throw httpError(500, `读不到 src/data/maps.json：${String(err?.message || err)}`);
  }
  const maps = Array.isArray(doc?.maps) ? doc.maps : [];
  const idx = maps.findIndex((m) => String(m?.id || '') === String(payload.id));
  if (idx < 0) throw httpError(404, `没有这张地图：${payload.id}`);

  const str = (v, max) => String(v ?? '').trim().slice(0, max);
  const num = (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.round(n * 1000) / 1000 : null;
  };
  const color = (v) => (/^#[0-9a-f]{6}$/i.test(String(v ?? '').trim()) ? String(v).trim().toLowerCase() : '');
  const usedRoad = new Set();
  const roads = [];
  for (const [i, r] of (Array.isArray(payload.roads) ? payload.roads : []).entries()) {
    if (!r || typeof r !== 'object') continue;
    const pts = [];
    for (const p of Array.isArray(r.points) ? r.points : []) {
      const wx = num(Array.isArray(p) ? p[0] : p?.wx);
      const wz = num(Array.isArray(p) ? p[1] : p?.wz);
      if (wx === null || wz === null) continue;
      pts.push([wx, wz]);
    }
    /* 一个点的"路"没有意义（画不出来）；超过 400 个点的折线多半是误操作 */
    if (pts.length < 2 || pts.length > 400) continue;
    let id = str(r.id, 64);
    if (!id || usedRoad.has(id)) id = `road-${i + 1}-${Date.now().toString(36)}`;
    usedRoad.add(id);
    const one = { id, points: pts };
    const name = str(r.name, 80);
    if (name) one.name = name;
    const c = color(r.color);
    if (c) one.color = c;
    const w = num(r.width);
    if (w !== null && w >= 1 && w <= 40) one.width = w;
    if (r.dashed === true) one.dashed = true;
    roads.push(one);
    if (roads.length >= 400) break;
  }
  const usedPlace = new Set();
  const places = [];
  for (const [i, p] of (Array.isArray(payload.places) ? payload.places : []).entries()) {
    if (!p || typeof p !== 'object') continue;
    const wx = num(p.wx);
    const wz = num(p.wz);
    const name = str(p.name, 80);
    if (wx === null || wz === null || !name) continue;
    let id = str(p.id, 64);
    if (!id || usedPlace.has(id)) id = `place-${i + 1}-${Date.now().toString(36)}`;
    usedPlace.add(id);
    const one = { id, name, wx, wz };
    const c = color(p.color);
    if (c) one.color = c;
    const icon = str(p.icon, 8);
    if (icon) one.icon = icon;
    const note = str(p.note, 200);
    if (note) one.note = note;
    places.push(one);
    if (places.length >= 1000) break;
  }

  /* 只换标注，其余字段（图 / 原点 / 比例 / 名字 / 维度）原样保留 */
  maps[idx] = { ...maps[idx], roads, places };
  doc.maps = maps;
  doc.updated = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
  await fs.writeFile(file, `${JSON.stringify(doc, null, 2)}\n`, 'utf8');
  return {
    ok: true,
    map: { id: maps[idx].id, name: maps[idx].name, roads: roads.length, places: places.length },
  };
}
async function writeBoards(payload) {
  if (!payload || !Array.isArray(payload.boards)) {
    throw httpError(400, '数据格式不对，需要 { boards: [...] }');
  }

  const boards = payload.boards.map((b) => {
    const boardId = String(b.id || '').trim();
    const used = new Set();
    const kids = Array.isArray(b.children) ? b.children : [];
    const children = kids.map((k) => cleanNode(k, boardId, used)).filter(Boolean);

    const out = {
      id: boardId,
      title: String(b.title || '').trim(),
      subtitle: String(b.subtitle || '').trim(),
      image: String(b.image || '').trim(),
    };
    /*
      独立页面：不挂在任何板块下的顶层节点。
      页面照旧生成（地址还是按 id 推的 /<id>，href 可以覆盖），但它**不被
      任何列表收录** —— 首页那两张卡片、右上角目录树、任何页面的子版块列表、
      sitemap 全都没有它，只能靠别处挂的链接点进来。

      只有 `true` 才写这个字段：老数据（没这一项）过一遍编辑器逐字节不变。
      其它处理和不带它的顶层节点一模一样，不去硬塞 children 之类的东西。
    */
    if (b.standalone === true) out.standalone = true;
    // 顶层大板块也可以手写地址（甬城晴雨就是 /yongshen 而不是按 id 推的 /yongcheng）
    const href = String(b.href || '').trim();
    if (href) out.href = href;
    // 版式字段同理：'region' = 三列分区（花娅陌域在用），编辑器不显示但要原样保留
    const layout = String(b.layout || '').trim();
    if (layout) out.layout = layout;
    const timeline = String(b.timeline || '').trim();
    if (timeline) out.timeline = timeline;
    const bTp = String(b.timePoint || '').trim();
    if (bTp) out.timePoint = bTp;
    const bTs = String(b.timeSpan || '').trim();
    if (bTs) out.timeSpan = bTs;
    // 顶层大板块也能自己写页面内容
    const page = cleanBlocks(b.page, boardId);
    if (page.length) out.page = page;
    if (children.length) out.children = children;
    return out;
  });

  if (boards.some((b) => !b.id || !b.title)) {
    throw httpError(400, '每个大板块都必须有 id 和 title');
  }

  // 先留一份备份，万一写坏了还能捞回来
  try {
    await fs.copyFile(BOARDS_FILE, `${BOARDS_FILE}.bak`);
  } catch {
    /* 第一次写还没有原文件，忽略 */
  }

  await fs.writeFile(BOARDS_FILE, `${JSON.stringify({ boards }, null, 2)}\n`, 'utf8');
  return { ok: true, boards };
}

/* ------------------------------------------------------------------
   首页那四块（src/data/home-widgets.json）

   日历 / 关于我 / 冰室冰山 / 每日精华。站点那边首页、页头的小圆片、
   /about-me/、/iceberg/ 都直接 import 这个文件，所以编辑器写它就是
   在写站点数据 —— 必填字段缺了就**整块保持原样**，不能把页面写成一片空白。

   「每日精华」没有独立面板：它只有标题和链接，站点按访问者当天从
   salon.json 里挑一条来显示，面板要管的是成员表（见下面 salon 那段）。
   这里写回时把它原样带着走，免得被其他三块的面板顺手抹掉。
   ------------------------------------------------------------------ */
const WIDGETS_FILE = path.join(PROJECT_ROOT, 'src', 'data', 'home-widgets.json');

async function readWidgets() {
  const text = await fs.readFile(WIDGETS_FILE, 'utf8');
  return JSON.parse(text);
}

/** 日期键：只认 YYYY-MM-DD，别的当没填 */
const WIDGET_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * 首页那几块的清洗。
 *
 * 逐块 merge：请求里**没带**的块（`payload.calendar === undefined`）原样保留；
 * 带了但必填项不合法（比如 about.title 空了）也退回盘上那一份 —— 标题是页面
 * 上的大字，空标题只会让人以为站点坏了。
 *
 * 块：about / calendar / iceberg / liyutang / daily（2026-10-06 起 liyutang 是第五块）。
 *
 * 日历事件表：键必须是 YYYY-MM-DD，title 必须有（没有 title 的那天在页面上
 * 只是个普通格子，存它没意义）。href / text 可空，空字符串照样写 ——
 * 那是「清空这一项」的正常结果，不是缺字段。
 */
function cleanWidgets(payload, current) {
  if (!payload || typeof payload !== 'object') {
    throw httpError(400, '数据格式不对，需要 { calendar, about, iceberg } 里的任意几块');
  }
  const dropped = { events: 0 };
  const file = {};

  // _readme 是给手改 JSON 的人看的说明书，请求里带新的就用新的（一般不带来）
  const readme = Array.isArray(payload._readme) ? payload._readme : current._readme;
  if (Array.isArray(readme)) file._readme = readme;

  const has = (k) => Object.prototype.hasOwnProperty.call(payload, k);

  /* ---- about ---- */
  if (has('about')) {
    const raw = payload.about && typeof payload.about === 'object' ? payload.about : {};
    const title = String(raw.title ?? '').trim();
    if (!title) throw httpError(400, '「关于我」的标题不能为空');
    file.about = {
      title,
      avatar: String(raw.avatar ?? '').trim(),
      text: String(raw.text ?? ''),
      href: String(raw.href ?? '').trim(),
    };
  } else if (current.about) {
    file.about = current.about;
  }

  /* ---- calendar ---- */
  if (has('calendar')) {
    const raw = payload.calendar && typeof payload.calendar === 'object' ? payload.calendar : {};
    const events = {};
    for (const [key, val] of Object.entries(raw.events && typeof raw.events === 'object' ? raw.events : {})) {
      const date = String(key).trim();
      if (!WIDGET_DATE.test(date) || !val || typeof val !== 'object') { dropped.events++; continue; }
      const title = String(val.title ?? '').trim();
      if (!title) { dropped.events++; continue; }
      events[date] = {
        title,
        href: String(val.href ?? '').trim(),
        text: String(val.text ?? ''),
      };
    }
    file.calendar = {
      title: String(raw.title ?? '').trim() || '日历',
      idleText: String(raw.idleText ?? '').trim(),
      specialText: String(raw.specialText ?? '').trim() || '今天是{title}',
      events,
    };
  } else if (current.calendar) {
    file.calendar = current.calendar;
  }

  /* ---- iceberg ---- */
  if (has('iceberg')) {
    const raw = payload.iceberg && typeof payload.iceberg === 'object' ? payload.iceberg : {};
    const title = String(raw.title ?? '').trim();
    if (!title) throw httpError(400, '「冰室冰山」的标题不能为空');
    file.iceberg = {
      title,
      image: String(raw.image ?? '').trim(),
      text: String(raw.text ?? '').trim(),
      href: String(raw.href ?? '').trim(),
    };
  } else if (current.iceberg) {
    file.iceberg = current.iceberg;
  }

  /* ---- liyutang：黎语堂那张板块卡（2026-10-06 加） ----
     用户要求「在花涧堂编辑器的页面内可以管理黎语堂这个板块卡片的标题 副标题 背景图片」。
     论坛自己的数据不在这儿（见 LIYUTANG_FILE 那一段），这里只有卡片这一张皮。 */
  if (has('liyutang')) {
    const raw = payload.liyutang && typeof payload.liyutang === 'object' ? payload.liyutang : {};
    const title = String(raw.title ?? '').trim();
    if (!title) throw httpError(400, '「黎语堂」的标题不能为空');
    file.liyutang = {
      title,
      subtitle: String(raw.subtitle ?? '').trim(),
      image: String(raw.image ?? '').trim(),
      href: String(raw.href ?? '').trim() || '/liyutang/',
    };
  } else if (current.liyutang) {
    file.liyutang = current.liyutang;
  }

  /* ---- daily：面板不改它，原样带走 ---- */
  if (has('daily') && payload.daily && typeof payload.daily === 'object') {
    file.daily = {
      title: String(payload.daily.title ?? '').trim() || '每日精华',
      href: String(payload.daily.href ?? '').trim() || '/salon/',
    };
  } else if (current.daily) {
    file.daily = current.daily;
  }

  /*
    ---- cistern / placeholder：首页那两张新卡（2026-11-17 加）----
    站长原话：「在冰室冰山和每日精华下方也加两个同尺寸的卡片 左边是涣愿终池的入口
    和冰室冰山一样可以传封面图」「在涣源溪水钟下方加一个同尺寸的卡片 先不要做东西
    留着占位」。

    两张卡都是「图 + 标题 + 一句话 + 链接」，所以清洗规则和 iceberg 一样；
    区别只有一条：**标题可以留空**（预留卡默认就是空的，一个字都没有）。
    href 也允许留空 —— 涣愿终池那张留空时站点自己按版块 id 找那一页。
  */
  for (const key of ['cistern', 'placeholder']) {
    if (has(key)) {
      const raw = payload[key] && typeof payload[key] === 'object' ? payload[key] : {};
      file[key] = {
        title: String(raw.title ?? '').trim(),
        image: String(raw.image ?? '').trim(),
        text: String(raw.text ?? '').trim(),
        href: String(raw.href ?? '').trim(),
      };
    } else if (current[key]) {
      file[key] = current[key];
    }
  }

  return { file, dropped };
}

/* ------------------------------------------------------------------
   站点文案（src/data/site-copy.json）· 2026-10-11 加

   用户原话：「要清的都是这些编辑器里编辑不了且我之前也没有要求需要有这些句子存在的句子」
            「如果你无法判断就都把那种句子加上编辑器可以修改的接口」。

   于是站点上那些**写死、站长改不了**的介绍句（页头那句签名 / meta description /
   列表页说明 / 空状态 …）搬进了这一份 JSON，面板「文案」里一格一句。
   站点那边按 key 读它（src/utils/site-copy.ts）：**留空 = 那一块整块不渲染**。

   白名单：只有 SITE_COPY_SHAPE 里列着的组 / 键会落盘，别的键一律丢掉（和黎语堂那份
   copy、和 home-widgets 一个规矩）。每条给一个字数上限，超了**直接报错**而不是悄悄截断 ——
   这几句都是会显示在页面上的，截半句比报个错难查得多。
   ------------------------------------------------------------------ */
const SITE_COPY_FILE = path.join(PROJECT_ROOT, 'src', 'data', 'site-copy.json');

/** 认识的组 / 键 / 上限字数（面板上的顺序也照这份来） */
const SITE_COPY_SHAPE = {
  site: { tagline: 60, description: 200 },
  home: { enter: 60, back: 60 },
  about: { intro: 500, tech: 500, subscribe: 200 },
  posts: { lead: 200, empty: 200 },
  notes: { lead: 200, empty: 200 },
  archive: { lead: 200 },
  tags: { lead: 200, empty: 200 },
  search: { lead: 500, noscript: 500 },
  friends: { lead: 500, empty: 200 },
  aboutMe: { empty: 500, noAvatar: 200 },
  salon: { empty: 500 },
  board: { childrenDone: 200, childrenEmpty: 200 },
  iceberg: { missingLink: 200 },
  announce: { missingHref: 200, empty: 200 },
};

/** 读那一份文案（文件不在 / 坏了就当空的，站点那边也有兜底） */
async function readSiteCopy() {
  const text = await fs.readFile(SITE_COPY_FILE, 'utf8');
  const data = JSON.parse(text);
  return data && typeof data === 'object' ? data : {};
}

/**
 * 把面板递上来的整份文案规整一遍：只留认识的键、去首尾空白、卡字数。
 * @param {object} payload 面板递上来的
 * @param {object} [current] 盘上那一份（用来把 `_readme` 原样带走）
 * @returns {{file: object}} 规整后的
 */
function cleanSiteCopy(payload, current = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw httpError(400, '文案数据格式不对，需要一个按组分的对象');
  }
  const file = {};
  /* `_readme` 是给手改的人看的说明：以**盘上那份**为准（面板不管它，也不许被面板冲掉） */
  if (Array.isArray(current._readme)) file._readme = current._readme;
  for (const [group, keys] of Object.entries(SITE_COPY_SHAPE)) {
    const src = payload[group] && typeof payload[group] === 'object' ? payload[group] : {};
    const out = {};
    for (const [key, max] of Object.entries(keys)) {
      const v = String(src[key] ?? '').trim();
      if (v.length > max) {
        throw httpError(400, `「${group}.${key}」太长了（${v.length} 字，最多 ${max} 字）`);
      }
      out[key] = v;
    }
    file[group] = out;
  }
  return { file };
}

/* ------------------------------------------------------------------
   曼沫砾总线（src/data/announcements.json）

   本站的公告栏（2026-10-06 加）。首页那一块和 /zongxian/ 那一页都读这一份数据，
   所以这里写坏了首页和公告栏页会一起坏 —— 必填项（标题 / 日期）不合法的条目
   **直接丢掉并报数**，而不是写进文件让页面自己去扛。

   两种公告的区别落在**字段**上，不存「类型标记以外的东西」：
     notice  事项公告：body（Markdown 正文）+ 可选 cover，站点按它生成 /zongxian/<id>/
     update  更新提醒：href，站点不生成页面，点标题直接跳过去
   两种字段互斥（notice 不留 href、update 不留 body），免得出现自相矛盾的一条。

   排序由服务端**盖章**（日期倒序，同一天保持面板里的先后）：文件读起来就是页面上
   看到的顺序，人手改 JSON 时也不用自己去对齐。站点那边会用同一套规则再排一次
   （见 src/utils/announce.ts），两边算出来必须一样。
   ------------------------------------------------------------------ */
const ANNOUNCEMENTS_FILE = path.join(PROJECT_ROOT, 'src', 'data', 'announcements.json');
const ANNOUNCE_DATE = /^\d{4}-\d{2}-\d{2}$/;

async function readAnnouncements() {
  const text = await fs.readFile(ANNOUNCEMENTS_FILE, 'utf8');
  return JSON.parse(text);
}

/** 新公告 id：`an-<YYYYMMDD>-<两位序号>`（撞了就往后找；手写的 id 不会被改写） */
function newAnnounceId(used, date) {
  const stamp = ANNOUNCE_DATE.test(date)
    ? date.replace(/-/g, '')
    : formatDateParts(new Date()).date.replace(/-/g, '');
  for (let i = 1; i <= 99; i++) {
    const id = `an-${stamp}-${String(i).padStart(2, '0')}`;
    if (!used.has(id)) return id;
  }
  return `an-${stamp}-${randomBytes(2).toString('hex')}`;
}

function cleanAnnouncements(payload, current) {
  if (!payload || typeof payload !== 'object') {
    throw httpError(400, '数据格式不对，需要 { title, items }');
  }
  const dropped = { items: 0, noTitle: 0, badDate: 0, dupId: 0 };
  const has = (k) => Object.prototype.hasOwnProperty.call(payload, k);
  const file = {};

  const readme = Array.isArray(payload._readme) ? payload._readme : current._readme;
  if (Array.isArray(readme)) file._readme = readme;

  file.title = String(payload.title ?? '').trim() || current.title || '曼沫砾总线';
  file.subtitle = has('subtitle')
    ? String(payload.subtitle ?? '').trim()
    : String(current.subtitle ?? '').trim();

  /* 首页显示几条：1~20 之间的整数，写别的就退回盘上那份（默认 5） */
  const latest = Number(payload.latest);
  const fallbackLatest = Number(current.latest) > 0 ? Math.min(Math.round(Number(current.latest)), 20) : 5;
  file.latest = Number.isFinite(latest) && latest > 0 ? Math.min(Math.round(latest), 20) : fallbackLatest;
  file.updated = formatDateParts(new Date()).date;

  const used = new Set();
  file.items = [];
  const rawItems = Array.isArray(payload.items)
    ? payload.items
    : Array.isArray(current.items)
      ? current.items
      : [];
  for (const raw of rawItems) {
    if (!raw || typeof raw !== 'object') {
      dropped.items++;
      continue;
    }
    const title = String(raw.title ?? '').trim();
    if (!title) {
      dropped.noTitle++;
      continue;
    }
    const date = String(raw.date ?? '').trim();
    if (!ANNOUNCE_DATE.test(date)) {
      dropped.badDate++;
      continue;
    }
    let id = String(raw.id ?? '').trim();
    if (id && used.has(id)) {
      dropped.dupId++;
      id = '';
    }
    if (!id) id = newAnnounceId(used, date);
    used.add(id);

    const kind = raw.kind === 'update' ? 'update' : 'notice';
    /*
      置顶（2026-11-02）：两种公告都能置顶。只有 true 才写 this field，老数据过一遍
      逐字节不变（其余字段同理，别塞 undefined）。
    */
    const pinned = raw.pinned === true ? { pinned: true } : {};
    if (kind === 'update') {
      file.items.push({ id, kind, date, title, href: String(raw.href ?? '').trim(), ...pinned });
    } else {
      file.items.push({
        id,
        kind,
        date,
        title,
        body: String(raw.body ?? ''),
        cover: String(raw.cover ?? '').trim(),
        ...pinned,
      });
    }
  }

  /* 日期倒序；同一天保持面板里的先后（Array.sort 是稳定的） */
  file.items.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  return { file, dropped };
}

/* ------------------------------------------------------------------
   黎语堂（src/data/liyutang.json）

   用户 2026-10-06：「黎语堂是一个本网站的静态论坛 有很多论坛独有的功能 所以不要将其
   接入原有的编辑器系统 应当在花娅陌质流里加一个新按钮跳转到黎语堂相关的编辑管理上」
   —— 所以这一份数据**没有**走编辑器那套 type / frontmatter，服务端只给一个
   干干净净的读写口（GET / POST /api/liyutang），它自己的管理页面是另一个 HTML
   （tools/editor/ui/liyutang.html，地址 /liyutang-admin），和编辑器主体分开。

   清洗只做这几件事：版块必须有标题、大厅（halls）只收站内地址、公告超两万字截断、
   评论系统只认那几种 provider、**`_readme` 一律以盘上那份为准**（见下面的注释）。
   ------------------------------------------------------------------ */
const LIYUTANG_FILE = path.join(PROJECT_ROOT, 'src', 'data', 'liyutang.json');
/*
  评论系统的四种 provider：twikoo（现在用这个）/ waline / giscus / none。
  2026-10-06 晚上从 Waline（Vercel）换成 Twikoo（腾讯云开发）：
  Vercel 那条路功能最好但**国内不挂梯子打不开**，群友用不了。
*/
const LIYUTANG_PROVIDERS = new Set(['twikoo', 'waline', 'giscus', 'none']);

/*
  ---------------------------------------------------------------
   「这一份还是我读到的那一份吗」—— liyutang.json 的指纹（2026-10-09 加）
  ---------------------------------------------------------------

  用户报的事故（2026-10-09 10:14:48，有据可查）：

    黎语堂首页新加了两块「大厅」（`halls`：聊天室 / 久昭卿茶绘），`_readme` 里也新写了
    三段说明。同一天站长在 /liyutang-admin 点了一次「保存并重新构建」，结果：

      · `halls` 整个键被抹掉了 —— 首页那两块大厅直接消失；
      · `_readme` 从 112 段退回 94 段 —— 当天新写的说明一起没了。

    原因是这一页的保存姿势：`cleanLiyutang()` 只认 `forum` / `boards` 那几个键，
    然后**从草稿重新拼一份 `file` 整份覆盖**，而草稿是页面**打开那一刻** GET 到的旧快照。
    页面开着不刷新，这期间盘上被别处改过的东西（新键、新注释）就在保存时被旧快照盖掉了。
    `_readme` 当时也是从草稿里取的，所以一起没的。

  修法两条，缺一不可：
    ① `_readme` 永远取盘上那份（见 cleanLiyutang 里那段）；
    ② 下面这个指纹：GET 时把**整份文件字节**的 sha256 一起发给浏览器，POST 时带回来比对，
       对不上（= 你打开这一页之后盘上被别处动过）就 409 拒写，什么都不改。

  ⚠ 为什么用「内容哈希」而不是 `mtimeMs + size`：编辑器的内容大多是**同步下来的**
  （启动器的「拉远端」、git pull、另一台电脑推上来的更新），这些动作会把文件重写一遍 ——
  mtime 变了、内容却可能一模一样；反过来，把文件改回原样 mtime 也回不去。
  按内容算：内容真变了才拦，内容没变就放行，和 /api/item 那条 `revOf()` 是同一个道理
  （那条是 sha1 前 16 位；这份文件更大些，用 sha256 前 32 位，够用且省得和人眼较劲）。
*/
function liyutangRevOf(buf) {
  return createHash('sha256').update(buf).digest('hex').slice(0, 32);
}

/**
 * 读盘 + 顺手算指纹。
 * 一次读进来（Buffer）就同时得到「内容」和「这一份的指纹」——
 * 比对和取值用的是**同一个瞬间**的字节，中间没有第二个读的口子。
 */
async function readLiyutangRaw() {
  const buf = await fs.readFile(LIYUTANG_FILE);
  return { file: JSON.parse(buf.toString('utf8')), rev: liyutangRevOf(buf) };
}

/* ------------------------------------------------------------------
   把一次管理请求转给**云函数**（用户审核 / 帖子管理共用这一条）

   为什么非要服务端转一手，而不是页面里直接 fetch 云函数：
     · 跨源（编辑器是 127.0.0.1:4322，云函数是 …app.tcloudbase.com）读不到状态码，
       正文也读不到 —— 拿到的要么是 opaque 响应，要么直接抛错，"到底哪里不对"说不清；
     · 云函数那头也没有给浏览器直连准备 CORS 头，预检就过不去。
   所以由编辑器服务去请求，再把**原话**带回来：status / 耗时 / 云函数返回的那份 JSON；
   解析不出 JSON 的（网关的 HTML 错误页那种）就带前 400 字原文。

   返回的形状前端两处共用：{ ok: true, status, ms, result, raw }，
   请求根本发不出去时是 { ok: true, reachable: false, ms, error }（ok 仍是 true ——
   这是"服务端自己办好了这件事"，连不上属于业务结果，不是接口错误）。
   ------------------------------------------------------------------ */
async function forwardLiyutangAdmin(api, body) {
  const started = Date.now();
  try {
    const r = await fetch(api, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    });
    const text = (await r.text()).slice(0, 100000);
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      /* 不是 JSON 就原样带回去 */
    }
    return {
      ok: true,
      status: r.status,
      ms: Date.now() - started,
      result: json,
      raw: json ? '' : text.slice(0, 400),
    };
  } catch (err) {
    return {
      ok: true,
      reachable: false,
      ms: Date.now() - started,
      /*
        Node 的 fetch 连不上时只给一句 "fetch failed"，真正的原因（ENOTFOUND /
        ECONNREFUSED / 证书不对…）在 err.cause 里 —— 一起带上，
        不然页面上就只能看到干巴巴一句"fetch failed"，等于没说。
      */
      error: String(
        err?.name === 'TimeoutError'
          ? '20 秒内没有响应（超时）'
          : (err?.message || err) + (err?.cause?.message ? `（${err.cause.message}）` : '')
      ),
    };
  }
}

/** 新版块 id：`bd-xxxx` */
function newBoardId(used) {
  for (let i = 0; i < 200; i++) {
    const id = `bd-${randomBytes(3).toString('hex')}`;
    if (!used.has(id)) return id;
  }
  return `bd-${Date.now().toString(36)}`;
}

/* ------------------------------------------------------------------
   大厅（halls）字段的清洗 —— 2026-10-09 加

   首页最上面那两块大的（聊天室 / 久昭卿茶绘）不是版块：它们不发帖，点进去是
   各自那个独立页面。所以字段比版块多两个：`image` 和 `href`。

   · id：规矩和版块**一样**（小写字母数字和连字符，见上面那段版块 id 的注释）。
     ⚠ 但**空 id / 洗不出东西的 id / 撞车的 id 一律丢掉这条大厅**，不像版块那样
       兜底生成 `bd-xxxx` —— 版块 id 自动生成也总能点到一页；而大厅是"固定几条、
       挂在写死的路由上"（`/liyutang/chatroom/`、`/liyutang/teahouse/`），凭空生成
       一个 id 只会换来一张点进去 404 的大卡片。丢掉的条数记在 `dropped` 里报给页面。
   · image：**只收站内路径**（`/` 开头）或空串。这是一张背景图，外站地址（`https://…`
     或协议相对的 `//evil.com`）不收 —— 数据里存一条外站图，页面上就是一次跨站请求，
     哪天对方把图换成别的东西站里也没人察觉。空串 = 用皮肤自带的落日渐变。
   · href：同样只收站内路径或空串；**空着合法**，客户端按 `/liyutang/<id>/` 兜底
     （src/utils/liyutang.ts 的 halls() 就是这么兜的，两边对齐）。
   · 长度都封顶：标题 / 说明 / 图标 / 图地址 / 跳转地址各有一个上限。图标按**码点**
     截 8 个（emoji 常常是好几个码位拼的，比如带变体选择符的那些），再长就不是"一个图标"了。
   ------------------------------------------------------------------ */
const HALL_MAX = { title: 80, desc: 200, icon: 8, image: 300, href: 300 };

/** 大厅的图片 / 跳转地址：只认站内路径（`/xxx`），空串照收，别的（含 `//host/x`）一律丢成空串 */
function hallSitePath(value, max) {
  const s = String(value ?? '').trim();
  if (!s) return '';
  if (!s.startsWith('/')) return '';
  /* `//evil.com/x` 是协议相对地址 —— 看着以 / 开头，其实是外站 */
  if (s.startsWith('//')) return '';
  /* 空格 / 反斜杠 / 控制字符：这种地址在页面上不是断图就是跳错地方，不收 */
  if (/[\\\u0000-\u001f\u007f\s]/.test(s)) return '';
  return s.slice(0, max);
}

/**
 * 页面文案填了几条（空串不算）。
 * 和 `cleanLiyutang` 里那份 COPY_SHAPE 是两回事：这里只数数（脏数据再怎么长也不该把它数崩），
 * 所以只认"对象里那些非空字符串"，`_readme` 那种数组/说明键跳过。
 */
function countCopyFilled(copy) {
  if (!copy || typeof copy !== 'object') return 0;
  let n = 0;
  for (const [group, gval] of Object.entries(copy)) {
    if (group.startsWith('_') || !gval || typeof gval !== 'object' || Array.isArray(gval)) continue;
    for (const v of Object.values(gval)) if (typeof v === 'string' && v.trim()) n++;
  }
  return n;
}

function cleanLiyutang(payload, current) {
  if (!payload || typeof payload !== 'object') {
    throw httpError(400, '数据格式不对，需要 { forum, halls, boards, copy }');
  }
  const dropped = {
    boards: 0,
    noTitle: 0,
    dupId: 0,
    /* 大厅那几个：和版块分开数，页面上才能说清是哪一块丢了东西 */
    halls: 0,
    hallsNoTitle: 0,
    hallsNoId: 0,
    hallsDupId: 0,
    hallsImage: 0,
    hallsHref: 0,
    /* 页面文案那两个：超长被截断的条数 / 非字符串被规整成空串的条数 */
    copyTooLong: 0,
    copyNotString: 0,
  };
  const has = (k) => Object.prototype.hasOwnProperty.call(payload, k);
  const file = {};

  /*
    ---- _readme：**永远以盘上那份为准**（2026-10-09 的事故）----

    以前这里是 ` Array.isArray(payload._readme) ? payload._readme : current._readme ` ——
    页面上传什么就用什么。于是那天的事故里，`_readme` 跟着旧草稿一起把盘上新写的三段说明
    盖回成了旧的（112 段 → 94 段）。

    `_readme` 是**给手改 JSON 的人看的说明书**：编辑器页面上根本没有编辑它的入口，
    上传上来的那份必然是页面打开那一刻的旧快照 —— 所以它对"该写什么"没有发言权，
    一律取 `current`（刚读盘的那一份）。想改说明就直接改文件，那本来也是它的用法。
  */
  if (Array.isArray(current._readme)) file._readme = current._readme;

  /*
    ---- 评论系统 ----
    ⚠ 认不出来的 provider 退回 **twikoo**（2026-10-06 晚上定下来的那条路：
    腾讯云开发 + Twikoo —— 国内直连、自带 HTTPS、自带审核后台）。
    走过的两条错路记在这儿：Giscus 要求人人有 GitHub 账号（用户不要）；
    Waline 部署在 Vercel 功能最全但**国内不挂梯子打不开**。
    另外两套的配置照样原样存着 —— 想切回去改一个字段就行。
  */
  const src = (has('forum') ? payload.forum : current.forum) ?? {};
  const raw = src && typeof src === 'object' ? src : {};
  const provider = LIYUTANG_PROVIDERS.has(String(raw.provider)) ? String(raw.provider) : 'twikoo';
  const rawGiscus = raw.giscus && typeof raw.giscus === 'object' ? raw.giscus : {};
  const rawWaline = raw.waline && typeof raw.waline === 'object' ? raw.waline : {};
  const rawTwikoo = raw.twikoo && typeof raw.twikoo === 'object' ? raw.twikoo : {};
  const text = (v) => String(v ?? '').trim();
  /*
    envId 是「环境名-一串字母数字」，控制台里悬停左上角环境名就能看到。
    有人会连 `https://` 和 `.tcloudbasegateway.com` 一起粘进来，所以这里帮着剥干净：
    只留第一段（域名前缀），去掉协议、路径和多余的空格。
  */
  /*
    这个字段现在**两种形态都收**：
      · 网址（现在用这个）—— HTTP 网关那条路由，形如 https://xxx.app.tcloudbase.com/twikoo；
      · 环境 id（老形态）—— 形如 liyutang-xxxxxxxx。
    所以先看它是不是网址：是就只去掉末尾斜杠、原样留着（千万别再按点切——会把域名切成第一段）；
    不是才按 envId 的规矩洗（去掉协议、取第一段）。
  */
  const rawEnv = text(rawTwikoo.envId);
  const envId = /^https?:\/\//i.test(rawEnv)
    ? rawEnv.replace(/\/+$/, '')
    : rawEnv.replace(/^https?:\/\//i, '').split(/[/.]/)[0].trim();
  file.forum = {
    enabled: raw.enabled === true,
    provider,
    twikoo: {
      envId,
      region: text(rawTwikoo.region) || 'ap-shanghai',
    },
    giscus: {
      repo: text(rawGiscus.repo),
      repoId: text(rawGiscus.repoId),
      category: text(rawGiscus.category) || 'Announcements',
      categoryId: text(rawGiscus.categoryId),
      mapping: text(rawGiscus.mapping) || 'pathname',
      strict: rawGiscus.strict === true,
      reactionsEnabled: rawGiscus.reactionsEnabled !== false,
      emitMetadata: rawGiscus.emitMetadata === true,
      inputPosition: rawGiscus.inputPosition === 'bottom' ? 'bottom' : 'top',
      lang: text(rawGiscus.lang) || 'zh-CN',
    },
    waline: { serverURL: text(rawWaline.serverURL) },
  };

  /*
    ---- 大厅（2026-10-09 加；和 forum / boards 平级，不是 forum 里的东西）----

    ⚠ 这一块是**事故的现场**：2026-10-09 那天 `halls` 明明在盘上，编辑器保存一次就把它
    整个键抹掉了 —— 因为当时 `cleanLiyutang()` 只认 `forum` / `boards`，从草稿拼出来的
    `file` 里没有 `halls` 这个键，整份覆盖就把盘上的它连同 `_readme` 一起盖没了。
    所以这里的第一件事是**先认识它**（洗法和上限见上面那段 hallSitePath 的注释）。

    兜底取值的规矩和 boards 一样：请求里带了 `halls`（哪怕是空数组 = 用户就是要清空）
    就用请求里的，没带才退回盘上那一份 —— 老客户端读不懂这个键，一次保存不该把两块大厅弄丢。
  */
  const usedHalls = new Set();
  file.halls = [];
  const rawHalls = Array.isArray(payload.halls)
    ? payload.halls
    : Array.isArray(current.halls)
      ? current.halls
      : [];
  for (const h of rawHalls) {
    if (!h || typeof h !== 'object') {
      dropped.halls++;
      continue;
    }
    const title = String(h.title ?? '').trim().slice(0, HALL_MAX.title);
    if (!title) {
      dropped.hallsNoTitle++;
      continue;
    }
    /* id 就是网址里那一段（/liyutang/<id>/）：洗法照版块那套，洗不出来就丢掉这条 */
    const id = String(h.id ?? '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '')
      .replace(/^-+|-+$/g, '');
    if (!id) {
      dropped.hallsNoId++;
      continue;
    }
    if (usedHalls.has(id)) {
      dropped.hallsDupId++;
      continue;
    }
    usedHalls.add(id);

    const rawImage = String(h.image ?? '').trim();
    const image = hallSitePath(rawImage, HALL_MAX.image);
    if (rawImage && !image) dropped.hallsImage++;

    const rawHref = String(h.href ?? '').trim();
    const href = hallSitePath(rawHref, HALL_MAX.href);
    if (rawHref && !href) dropped.hallsHref++;

    file.halls.push({
      id,
      title,
      desc: String(h.desc ?? '').trim().slice(0, HALL_MAX.desc),
      /* 图标按码点截，别把 emoji 的变体选择符切掉（切了会变成两个乱码方块） */
      icon: [...String(h.icon ?? '').trim()].slice(0, HALL_MAX.icon).join(''),
      image,
      href,
    });
  }

  /* ---- 版块（和 forum 平级，不是 forum 里的东西） ---- */
  const used = new Set();
  file.boards = [];
  const rawBoards = Array.isArray(payload.boards)
    ? payload.boards
    : Array.isArray(current.boards)
      ? current.boards
      : [];
  for (const b of rawBoards) {
    if (!b || typeof b !== 'object') {
      dropped.boards++;
      continue;
    }
    const title = String(b.title ?? '').trim();
    if (!title) {
      dropped.noTitle++;
      continue;
    }
    /*
      id 不只是 id —— 它**就是网址里那一段**（/liyutang/<id>/），
      所以这里顺手洗成合法的地址段：小写字母数字和连字符。
      洗不出东西来（比如有人填了中文）就退回自动生成的 bd-xxxx。
    */
    let id = String(b.id ?? '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '');
    if (id && !/^[a-z0-9]/.test(id)) id = '';
    if (id && used.has(id)) {
      dropped.dupId++;
      id = '';
    }
    if (!id) id = newBoardId(used);
    used.add(id);
    /*
      版块公告 notice（2026-10-07 加）：站长写给这个版块的一段 **Markdown**（可以放图片），
      站点那边把它渲染在版块页顶部。两万字符够写一篇长文了，再长多半是有人把整篇文章
      粘了进来 —— 所以在这里截断，别让一份配置撑爆。
      空着就**不写这个键**：站点那边看到没有 notice 就知道不用画公告区
      （和 desc / icon 那种"总是写空串"的字段不一样 —— 公告是有没有的那件事）。
    */
    const notice = String(b.notice ?? '').trim();
    const board = {
      id,
      title,
      desc: String(b.desc ?? '').trim(),
      icon: String(b.icon ?? '').trim(),
    };
    if (notice) board.notice = notice.slice(0, 20000);
    file.boards.push(board);
  }

  /*
    ---- 页面文案（copy，2026-10-09 加）----

    用户原话（语气很重）：「当前的黎语堂网站里充斥着过多你自己胡编乱造的提示和简介 ……
      请你全部删掉全部这一类你自己生造的句子 并且给对应的位置留下编辑器接口
      以方便我去填写介绍和简介」。
    所以页面上那些"介绍 / 引导"文字全部搬进 `copy`，由**编辑器「页面文案」面板**填；
    代码里一个字都不许写死（站点那边怎么读见 src/utils/liyutang.ts 的 copy()）。

    清洗规矩和别的字段**故意不一样**，抄之前先读这三条：
      · 值只收字符串、长度封顶 COPY_MAX（超了截断，记一笔 `dropped.copyTooLong`），
        非字符串一律规整成空串（记 `dropped.copyNotString`）；
      · **空串照留** —— 不像 halls 那样"洗不出来就丢掉整条"：文案是要显示给人看的东西，
        丢一条站长就得重打一遍，很难受；留空串只是"那一块不渲染"，站点自己认；
      · 请求里带了 `copy`（哪怕是个空对象）就用请求里的，没带才退回盘上那份 ——
        老客户端读不懂这个键，一次保存不该把站长写好的文案抹掉（和 halls 一个兜底姿势）；
      · ⚠ `copy._readme` 和顶层 `_readme` 同一条规矩：**永远取盘上那份**（它也是给手改 JSON 的人看的）。
  */
  const COPY_MAX = 200;
  /* 认得的键（页面上真有这一处）。以后加了新页 / 新位置，两处一起加：这里 + liyutang.js 的面板。 */
  const COPY_SHAPE = {
    board: ['lead', 'hint', 'note', 'empty'],
    chat: ['lead', 'hint', 'note'],
    calendar: ['lead'],
    user: ['lead'],
    home: ['lead', 'note'],
    post: ['hint', 'desc'],
    new: ['hint', 'desc'],
  };
  const rawCopy =
    payload.copy && typeof payload.copy === 'object'
      ? payload.copy
      : current.copy && typeof current.copy === 'object'
        ? current.copy
        : {};
  file.copy = {};
  /* 说明排在最前面：和手改 JSON 的人看到的顺序一致 */
  if (current.copy && Array.isArray(current.copy._readme)) file.copy._readme = current.copy._readme;
  for (const [group, keys] of Object.entries(COPY_SHAPE)) {
    const gsrc = rawCopy[group] && typeof rawCopy[group] === 'object' ? rawCopy[group] : {};
    const out = {};
    for (const key of keys) {
      const v = gsrc[key];
      if (v != null && typeof v !== 'string') {
        dropped.copyNotString++;
        out[key] = '';
        continue;
      }
      const s = String(v ?? '').trim();
      if (s.length > COPY_MAX) dropped.copyTooLong++;
      out[key] = s.slice(0, COPY_MAX);
    }
    file.copy[group] = out;
  }
  /* 以后页面加了新的组 / 键：只要是字符串就原样留着（别让旧版页面保存一次把它们抹掉） */
  for (const [group, gval] of Object.entries(rawCopy)) {
    if (group.startsWith('_') || !gval || typeof gval !== 'object' || Array.isArray(gval)) continue;
    const out = file.copy[group] || (file.copy[group] = {});
    for (const [key, v] of Object.entries(gval)) {
      if (key.startsWith('_') || typeof v !== 'string' || key in out) continue;
      if (v.length > COPY_MAX) dropped.copyTooLong++;
      out[key] = v.trim().slice(0, COPY_MAX);
    }
  }

  file.updated = formatDateParts(new Date()).date;
  return { file, dropped };
}
/* ------------------------------------------------------------------
   Twikoo（腾讯云开发）自检

   这一套没有「一个地址探一下」那么简单：评论框是先**匿名登录**拿一个 token，
   再拿着 token 调云函数。所以这里照着走一遍那两步，把每一步的结果如实带回来 ——
   这样"到底哪一步没配好"能一眼看出来：

     · 匿名登录没过          -> 去「身份认证 → 配置 → 登录方式」打开「允许匿名登入」；
     · 登录过了、函数拒绝调用 -> EXCEED_AUTHORITY：云函数的调用权限不认匿名身份，
                                去云函数页面找「权限控制」，规则改成
                                {"*": {"invoke": "auth != null"}}（或选「登录后调用」）；
     · 函数能调但报别的错     -> 函数本身没建好（函数名 / Node 20.19 / twikoo-func 依赖）。

   探活用的是 `GET_FUNC_VERSION` —— Twikoo 官方文档给的版本探测事件，不会写任何数据。
   ------------------------------------------------------------------ */
async function checkTwikoo(payload) {
  const raw = String(payload?.envId ?? '').trim();
  const region = String(payload?.region ?? '').trim() || 'ap-shanghai';
  const out = { ok: true, provider: 'twikoo', steps: [], passed: false };

  /*
    ---- 形态一：后端地址（HTTP 网关）—— **现在用这个** ----
    为什么不是"匿名登录 + 调云函数"那套了：这台云开发环境没有文档型数据库，
    而且新版控制台的函数鉴权换成了 OPA、默认规则不认匿名身份（EXCEED_AUTHORITY）。
    于是改成在 HTTP 网关挂一条**免鉴权**路由（官方文档：安全规则仅对客户端 SDK 调用生效），
    前端把这条网址当 serverURL 用 —— Twikoo 客户端看到 http 开头就跳过云开发 SDK。

    所以自检也照着新姿势走两步：
      ① GET_FUNC_VERSION —— 函数活没活（不碰数据库）
      ② GET_CONFIG       —— **数据库通不通**（这一步才是关键，会真去读一次库）
  */
  if (/^https?:\/\//i.test(raw)) {
    const url = raw.replace(/\/+$/, '');
    out.mode = 'http';
    out.endpoint = url;

    const post = async (event) => {
      const t0 = Date.now();
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ event }),
        signal: AbortSignal.timeout(20000),
      });
      const text = (await r.text()).slice(0, 600);
      let body = null;
      try {
        body = JSON.parse(text);
      } catch {
        /* 不是 JSON 就原样当详情 */
      }
      return { status: r.status, ms: Date.now() - t0, text, body };
    };

    try {
      const a = await post('GET_FUNC_VERSION');
      const version = String(a.body?.version ?? '');
      out.twikooVersion = version;
      out.steps.push({
        step: '函数应答（GET_FUNC_VERSION）',
        status: a.status,
        ms: a.ms,
        ok: a.body?.code === 0,
        detail: a.body?.code === 0 ? (version ? 'Twikoo ' + version : '有应答') : a.text.replace(/\s+/g, ' ').slice(0, 220),
      });
    } catch (err) {
      out.steps.push({
        step: '函数应答（GET_FUNC_VERSION）',
        ok: false,
        detail: String(err?.name === 'TimeoutError' ? '20 秒超时' : err?.message || err),
      });
    }

    try {
      const b = await post('GET_CONFIG');
      const passed = b.body?.code === 0;
      out.steps.push({
        step: '读数据库（GET_CONFIG）',
        status: b.status,
        ms: b.ms,
        ok: passed,
        detail: passed ? '读到配置了（说明数据库连上了）' : b.text.replace(/\s+/g, ' ').slice(0, 260),
      });
      if (passed) {
        out.passed = true;
        out.verdict = out.twikooVersion
          ? '通了 —— 函数和数据库都正常（Twikoo ' + out.twikooVersion + '）。'
          : '通了 —— 函数和数据库都正常。';
        out.hint =
          '接下来当管理员：打开帖子页，点评论区右下角的**小齿轮**，设一个管理员密码（走 HTTP 这条路不用下载私钥）；' +
          '设完之后在管理面板里打开「评论审核」，就是「没我点头谁也上不了墙」。';
      } else {
        const msg = b.text;
        if (/bad auth|authentication failed/i.test(msg)) {
          out.verdict = '数据库把账号密码拒了（bad auth）。';
          out.hint =
            'Atlas → Security → Database Access → 那个用户 → EDIT → Edit Password，改成一串**纯字母数字**' +
            '（别带 @ : / ? # % & —— 那些字符放进连接串要转义），然后把云函数的 MONGODB_URI 换成新密码。';
        } else if (/querySrv|ENOTFOUND|Server selection|timed out after|ECONNREFUSED/i.test(msg)) {
          out.verdict = '连不上数据库那台服务器。';
          out.hint =
            '两件事：① 对着连接串逐字核对主机名（Atlas 里那串最准，别手打 —— 1 / i / l 极容易看错）；' +
            '② Atlas → Security → Database & Network Access → IP Access List 里要有 0.0.0.0/0（云函数出口 IP 不固定，必须全网放行）。';
        } else if (/TIME_LIMIT_EXCEEDED/i.test(msg)) {
          out.verdict = '函数执行超时（冷启动第一次要现场连数据库，3 秒不够）。';
          out.hint = '云函数 → 函数配置 → 环境配置 → 执行超时，从 3 秒调到 30 秒（个人版可调）。';
        } else {
          out.verdict = '读数据库失败了。';
          out.hint = '把上面那条 detail 里的原文发我，我照着它定位。';
        }
      }
    } catch (err) {
      out.steps.push({
        step: '读数据库（GET_CONFIG）',
        ok: false,
        detail: String(err?.name === 'TimeoutError' ? '20 秒超时' : err?.message || err),
      });
      out.verdict = '读数据库那一步没响应。';
      out.hint = '云函数 → 日志监控 里看最后那条报错，或者把这条 detail 发我。';
    }
    return out;
  }

  /*
    ---- 形态二：环境 id（云开发 SDK 那条老路）----
    留着备用：匿名登录拿 token，再拿 token 调云函数。这台环境现在走不通（权限规则不认匿名身份），
    但换到别的环境、或者以后把文件型数据库补上，这条路还能用。
  */
  const envId = raw.replace(/^https?:\/\//i, '').split(/[/.]/)[0].trim();
  if (!/^[a-z0-9][a-z0-9-]*$/i.test(envId)) {
    throw httpError(400, '后端地址看着不对：要么是 https://… 开头的网址，要么是环境 id（形如 liyutang-xxxxxxxx）');
  }
  const base = 'https://' + envId + '.api.tcloudbasegateway.com';
  const device = 'huajiantang-editor-' + randomBytes(4).toString('hex');
  out.mode = 'sdk';
  out.envId = envId;
  out.region = region;
  out.gateway = base;

  const t1 = Date.now();
  let token = '';
  try {
    const r = await fetch(base + '/auth/v1/signin/anonymously?client_id=' + envId, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-device-id': device },
      body: '{}',
      signal: AbortSignal.timeout(9000),
    });
    const full = await r.text();
    let body = null;
    try {
      body = JSON.parse(full);
    } catch {
      /* 原样 */
    }
    token = String(body?.access_token ?? '');
    out.steps.push({
      step: '匿名登录',
      status: r.status,
      ms: Date.now() - t1,
      ok: r.ok && token !== '',
      detail: token ? '拿到 token' : full.replace(/\s+/g, ' ').slice(0, 200),
    });
  } catch (err) {
    out.steps.push({
      step: '匿名登录',
      ok: false,
      ms: Date.now() - t1,
      detail: String(err?.name === 'TimeoutError' ? '9 秒超时' : err?.message || err),
    });
  }
  if (!token) {
    out.verdict = '匿名登录这一步没过（这条老路要它）。';
    out.hint = '要么去「身份认证 → 配置 → 登录方式」打开「允许匿名登入」，要么把后端地址换成 HTTP 网关那条网址。';
    return out;
  }
  const t2 = Date.now();
  try {
    const r = await fetch(base + '/v1/functions/twikoo', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-device-id': device, authorization: 'Bearer ' + token },
      body: JSON.stringify({ event: 'GET_FUNC_VERSION' }),
      signal: AbortSignal.timeout(15000),
    });
    const full = await r.text();
    const authority = /EXCEED_AUTHORITY|exceeds granted authority/i.test(full);
    out.steps.push({
      step: '调用云函数 twikoo（走 SDK）',
      status: r.status,
      ms: Date.now() - t2,
      ok: r.ok && !authority,
      detail: full.replace(/\s+/g, ' ').slice(0, 260),
    });
    if (authority) {
      out.verdict = '云函数把「匿名登录」这个身份的调用挡掉了（EXCEED_AUTHORITY）。';
      out.hint = '这就是现在改走 HTTP 网关那条路的原因 —— 把后端地址换成 https://…app.tcloudbase.com/twikoo 那种网址即可。';
    } else if (!r.ok) {
      out.verdict = '云函数返回了 ' + r.status + '。';
      out.hint = '看云函数日志（日志监控）里最后那条报错。';
    } else {
      out.passed = true;
      out.verdict = '通了（走 SDK 的形态）。';
      out.hint = '这条形态要当管理员得下载「自定义登录私钥」，比 HTTP 那条路麻烦。';
    }
  } catch (err) {
    out.steps.push({
      step: '调用云函数 twikoo（走 SDK）',
      ok: false,
      ms: Date.now() - t2,
      detail: String(err?.name === 'TimeoutError' ? '15 秒超时' : err?.message || err),
    });
    out.verdict = '云函数没响应。';
    out.hint = '看函数状态是不是「正常」。';
  }
  return out;
}

/* ------------------------------------------------------------------
   冰山图（src/data/iceberg.json）

   四块数据（页面那边见 src/utils/iceberg.ts，两边算的是同一套规矩）：
     categories  分类：id / name / color / emoji / desc / hidden
                  emoji = 条目右上角那个小图标（也是顶上开关名字右边那个）
                  desc  = 鼠标移到那个 emoji 上弹出来的描述
                 color 决定条目在图里的颜色；hidden = 这一类默认不显示
                 （页面上那排分类上的小眼睛随时能手动开关）
     tags        标签：id / name。先建后用；条目上勾了哪个，
                 悬停卡片顶部就显示哪个
     layers      层级（顺序 = 页面从上往下的顺序）：
                 id / title / subtitle / background / head / items
     items       条目：id / name / categoryIds（数组，**顺序有意义**）/ tags / desc / href

   两条**由数据推出来**的规矩，白名单写回时一个都不多存：
     · 条目的颜色由**第一个没被关掉的分类**决定（改分类颜色，所有条目一起变）；
       条目可以属于多个分类：文字用第一个可见分类的颜色、右上角按顺序排开各自的 emoji
     · 完备标识只看 desc 填没填（不存这个标记，页面和编辑器各自算）

   写回的取舍：
     · 名字空的条目 / 分类 / 标签会被丢掉（页面上一张没有字的色卡没有意义），
       丢了多少条在 dropped 里带回去给面板报数；
     · id 缺了或者撞了就补一个（id 是编辑器选中哪一条、以及页面 data-* 的依据），
       分类 / 标签的 id 补完还会**对齐条目上的引用**，不会出现指向空气的引用；
     · 引用了不存在的分类 / 标签就清成空（认不出来比指着不存在的好查）。
   ------------------------------------------------------------------ */
const ICEBERG_FILE = path.join(PROJECT_ROOT, 'src', 'data', 'iceberg.json');
/** 分类颜色只认 #rrggbb；别的（颜色名、rgb()、空）一律退回粉 */
const ICE_COLOR = /^#[0-9a-f]{6}$/i;

async function readIceberg() {
  const text = await fs.readFile(ICEBERG_FILE, 'utf8');
  const data = JSON.parse(text);
  return {
    _readme: Array.isArray(data._readme) ? data._readme : [],
    title: String(data.title || '冰室冰山'),
    intro: String(data.intro || ''),
    updated: String(data.updated || ''),
    categories: Array.isArray(data.categories) ? data.categories : [],
    tags: Array.isArray(data.tags) ? data.tags : [],
    layers: Array.isArray(data.layers) ? data.layers : [],
  };
}

/** 补一个没被占用的 id：前缀 + 两位序号（c01 / t02 / l03 / i04），撞了就往后找 */
function uniqueIceId(prefix, used) {
  for (let i = used.size + 1; i < used.size + 500; i++) {
    const id = `${prefix}${String(i).padStart(2, '0')}`;
    if (!used.has(id)) return id;
  }
  return `${prefix}${Date.now().toString(36)}`;
}

function cleanIceberg(payload, current) {
  if (!payload || typeof payload !== 'object') {
    throw httpError(400, '数据格式不对，需要 { categories, tags, layers } 里的任意几块');
  }
  const dropped = { categories: 0, tags: 0, items: 0, refs: 0 };
  const has = (k) => Object.prototype.hasOwnProperty.call(payload, k);
  const file = {};

  const readme = Array.isArray(payload._readme) ? payload._readme : current._readme;
  if (Array.isArray(readme)) file._readme = readme;
  file.title = String(payload.title ?? '').trim() || current.title || '冰室冰山';
  file.intro = has('intro') ? String(payload.intro ?? '').trim() : current.intro || '';
  /* 「最后改动」由服务端盖章：面板里不给人手填（填错了页面上的日期就是假的） */
  file.updated = formatDateParts(new Date()).date;

  /* ---- 分类 ---- */
  const catIds = new Set();
  file.categories = [];
  const rawCats = Array.isArray(payload.categories)
    ? payload.categories
    : Array.isArray(current.categories)
      ? current.categories
      : [];
  for (const raw of rawCats) {
    const name = String(raw?.name ?? '').trim();
    if (!name) {
      dropped.categories++;
      continue;
    }
    let id = String(raw?.id ?? '').trim();
    if (!id || catIds.has(id)) id = uniqueIceId('c', catIds);
    catIds.add(id);
    const color = String(raw?.color ?? '').trim();
    file.categories.push({
      id,
      name,
      color: ICE_COLOR.test(color) ? color.toLowerCase() : '#ff5fb0',
      /*
        emoji：条目右上角那个小图标，也是顶上开关名字右边那个。
        按**码点**截 8 个（有的 emoji 是好几个码位拼的，比如 🏙️ 带变体选择符），
        再长就不是"一个图标"了。
      */
      emoji: [...String(raw?.emoji ?? '').trim()].slice(0, 8).join(''),
      /* desc：鼠标移到那个 emoji 上弹出来的那段话 */
      desc: String(raw?.desc ?? '').trim().slice(0, 500),
      hidden: raw?.hidden === true,
    });
  }

  /* ---- 标签 ---- */
  const tagIds = new Set();
  file.tags = [];
  const rawTags = Array.isArray(payload.tags) ? payload.tags : Array.isArray(current.tags) ? current.tags : [];
  for (const raw of rawTags) {
    const name = String(raw?.name ?? '').trim();
    if (!name) {
      dropped.tags++;
      continue;
    }
    let id = String(raw?.id ?? '').trim();
    if (!id || tagIds.has(id)) id = uniqueIceId('t', tagIds);
    tagIds.add(id);
    file.tags.push({ id, name });
  }

  /*
    盘上这一份里"每条归在哪些分类"—— 用 id 查得到。
    客户端是老版本（读不懂 categoryIds，只会把 categoryId 写成空串）时，
    下面按这张表把它**沿用**回来，别让一次保存把分类全抹了。
  */
  const prevCats = new Map();
  for (const l of Array.isArray(current?.layers) ? current.layers : []) {
    for (const it of Array.isArray(l?.items) ? l.items : []) {
      const pid = String(it?.id ?? '').trim();
      if (!pid) continue;
      const list = Array.isArray(it?.categoryIds) ? it.categoryIds : it?.categoryId ? [it.categoryId] : [];
      prevCats.set(pid, list.map((x) => String(x ?? '').trim()).filter(Boolean));
    }
  }
  /** 有多少条的分类是"客户端没说、从盘上沿用回来"的（>0 = 对面是个老客户端） */
  let keptFromDisk = 0;

  /* ---- 层级 + 条目 ---- */
  const layerIds = new Set();
  const itemIds = new Set();
  file.layers = [];
  const rawLayers = Array.isArray(payload.layers) ? payload.layers : Array.isArray(current.layers) ? current.layers : [];
  for (const raw of rawLayers) {
    let lid = String(raw?.id ?? '').trim();
    if (!lid || layerIds.has(lid)) lid = uniqueIceId('l', layerIds);
    layerIds.add(lid);

    const items = [];
    for (const ri of Array.isArray(raw?.items) ? raw.items : []) {
      const name = String(ri?.name ?? '').trim();
      if (!name) {
        dropped.items++;
        continue;
      }
      let iid = String(ri?.id ?? '').trim();
      if (!iid || itemIds.has(iid)) iid = uniqueIceId('i', itemIds);
      itemIds.add(iid);

      /*
        分类：新写法是 categoryIds（数组，**顺序有意义** —— 第一个是主分类，
        页面上字用它第一个"没被关掉"的分类的颜色）；老写法 categoryId（单值）也认，
        读进来当成长度 1 的数组。认不出来的 id 丢掉并记一笔（dropped.refs）。
      */
      let rawCats;
      if (Array.isArray(ri?.categoryIds)) {
        /* 新客户端把话说清楚了（空数组 = 用户就是要清空这一条的分类） */
        rawCats = ri.categoryIds;
      } else if (String(ri?.categoryId ?? '').trim()) {
        /* 老写法：只给了一个 categoryId */
        rawCats = [ri.categoryId];
      } else {
        /*
          两个都没给 —— 老版本客户端读不懂新字段，会把空值写上来。
          这种情况**沿用盘上那条的分类**，并喊一声（别静默地丢东西）。
        */
        rawCats = prevCats.get(iid) ?? [];
        if (rawCats.length) keptFromDisk++;
      }
      const categoryIds = [];
      for (const rc of rawCats) {
        const id = String(rc ?? '').trim();
        if (!id) continue;
        if (!catIds.has(id)) {
          dropped.refs++;
          continue;
        }
        if (!categoryIds.includes(id)) categoryIds.push(id);
      }
      const categoryId = categoryIds[0] ?? '';
      const tags = [];
      for (const t of Array.isArray(ri?.tags) ? ri.tags : []) {
        const id = String(t ?? '').trim();
        if (!id) continue;
        if (!tagIds.has(id)) {
          dropped.refs++;
          continue;
        }
        if (!tags.includes(id)) tags.push(id);
      }

      items.push({
        id: iid,
        name,
        categoryId,
        categoryIds,
        tags,
        desc: String(ri?.desc ?? '').trim(),
        href: String(ri?.href ?? '').trim(),
        /*
          「可考据的归属时间」（2026-11-17 加）：只用来进涣愿终池那一天。
          只认 `YYYY-MM-DD`，别的写法（`2024/1/2`、乱填）一律当没填 ——
          宁可这一条不进池子，也不要它每天跑到错的那一天里。
        */
        ...(() => {
          const raw = String(ri?.date ?? '').trim();
          const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
          return m ? { date: raw } : {};
        })(),
      });
    }

    file.layers.push({
      id: lid,
      title: String(raw?.title ?? '').trim(),
      subtitle: String(raw?.subtitle ?? '').trim(),
      background: String(raw?.background ?? '').trim(),
      head: String(raw?.head ?? '').trim(),
      items,
    });
  }

  if (keptFromDisk > 0) {
    console.warn(
      `[冰山图] 有 ${keptFromDisk} 条的分类是"客户端没说、沿用盘上那份"的 —— ` +
        '对面多半是**旧版编辑器页面**（改之前打开的标签页）。请刷新编辑器页面，' +
        '否则它在界面上看不见分类、保存时也只会写老字段。'
    );
  }

  return { file, dropped, keptFromDisk };
}

/* ------------------------------------------------------------------
   冰室精华（src/data/salon.json）

   三块数据：
     members   成员表：id / name / avatar / url / aliases
               （头像和名字只存这儿；url = 介绍页地址，全站正文里的名字会被
                tools/memlink 自动链到它；aliases = 还想一起链的别的写法）
     eras      五个年代：id / title / from / to / note
     essences  精华条目：id / memberIds / kind / date / time / text / images / eraId

   最关键的一条：**精华里只存成员 id（memberIds），不冗余名字和头像**。
   一条精华可以有多个成员（memberIds 是一个数组，顺序 = 对话里出现的顺序）。
   站点渲染时（src/utils/salon.ts 的 memberName / memberAvatar）现查成员表，
   所以这里改一个成员的名字 / 换一张头像，他所有的精华（包括首页那条
   每日精华）一起跟着变。这条约束靠「写回时只挑白名单字段」来保证 ——
   前端就算多传个 name 上来也不会被写进 essences。

   eraId 不信任前端传的值，一律**按日期落段**（eras 的 from/to 包含该日期）。
   数据里存两份真相（日期和年代）迟早会对不上。
   ------------------------------------------------------------------ */
const SALON_FILE = path.join(PROJECT_ROOT, 'src', 'data', 'salon.json');

async function readSalon() {
  const text = await fs.readFile(SALON_FILE, 'utf8');
  const data = JSON.parse(text);
  return {
    _readme: Array.isArray(data._readme) ? data._readme : [],
    title: String(data.title || '冰室精华'),
    updated: String(data.updated || ''),
    note: String(data.note || ''),
    /* 冰室精华页左边放哪条时间轴（站点 timelines.json 里的一个 id，空串 = 不放） */
    timelineId: String(data.timelineId || ''),
    eras: Array.isArray(data.eras) ? data.eras : [],
    members: Array.isArray(data.members) ? data.members : [],
    essences: Array.isArray(data.essences) ? data.essences : [],
  };
}

/**
 * 允许挂到冰室精华页左边的那些时间轴 id。
 * 只认站点 `src/data/timelines.json` 里真有的 —— 写一个不存在的 id 上去，
 * 页面那边 `getTimeline()` 会拿到 undefined，那块地方就空了（不报错但也不好查）。
 */
async function salonTimelineIds() {
  try {
    const raw = JSON.parse(await fs.readFile(TIMELINES_FILE, 'utf8'));
    return new Set((Array.isArray(raw?.timelines) ? raw.timelines : []).map((t) => String(t?.id || '')).filter(Boolean));
  } catch {
    return new Set();
  }
}

/** 某一天落在哪个年代里；落不进任何一段就是空串（面板上显示「不在任何年代里」） */
function eraIdForDate(date, eras) {
  const d = String(date || '');
  if (!WIDGET_DATE.test(d)) return '';
  for (const era of eras) {
    const from = String(era?.from || '');
    const to = String(era?.to || '');
    if (from && to && d >= from && d <= to) return String(era.id || '');
  }
  return '';
}

/**
 * 精华 / 成员清洗。
 *
 * 逐块 merge（同 home-widgets）：请求里没带 members 就不动成员表，
 * 没带 essences 就不动那 735 条 —— 「成员」面板保存时不会把精华碰掉，
 * 反过来也一样。
 *
 * 只有**结构非法**才丢：精华必须有日期、成员名必须非空。id 缺了或者撞了
 * 就补一个新的（id 是精华之间互相指认、以及时间轴上 #锚点 的依据，不能丢）。
 * 成员 id 缺失时补 mNN-xxxx：补出来的 id 在写回前会把引用它的精华一起对齐，
 * 不会出现「精华指向一个不存在的成员」。
 */
function cleanSalon(payload, current) {
  if (!payload || typeof payload !== 'object') {
    throw httpError(400, '数据格式不对，需要 { members: [...] } 或 { essences: [...] }');
  }
  const dropped = { members: 0, essences: 0, timeline: '' };
  const has = (k) => Object.prototype.hasOwnProperty.call(payload, k);

  const readme = Array.isArray(payload._readme) ? payload._readme : current._readme;
  const file = {};
  if (Array.isArray(readme)) file._readme = readme;
  file.title = String(payload.title ?? '').trim() || current.title || '冰室精华';
  file.note = has('note') ? String(payload.note ?? '') : current.note;
  /*
    冰室精华页左边那条时间轴：存站点 timelines.json 里的一个 id（空串 = 不放）。
    请求里没带就保留盘上原来的 —— 成员面板保存一次不该把选好的时间轴弄丢。
    id 是否真实存在由路由那边核对（这里只管格式）。
  */
  file.timelineId = has('timelineId') ? String(payload.timelineId ?? '').trim() : String(current.timelineId || '');
  // 「保存时 updated 更新成今天」—— 面板改了什么都是改了这一份数据，
  // 日期跟着变是对的（旧值只在读盘时兜底，写回一律刷新）
  file.updated = formatDateParts(new Date()).date;
  file.eras = current.eras;

  /* ---- members ---- */
  let members;
  if (has('members')) {
    members = [];
    const used = new Set();
    for (const rm of Array.isArray(payload.members) ? payload.members : []) {
      if (!rm || typeof rm !== 'object') { dropped.members++; continue; }
      let id = String(rm.id || '').trim();
      const name = String(rm.name || '').trim();
      if (!name) { dropped.members++; continue; }
      if (!id || used.has(id)) id = newMemberId(used);
      used.add(id);
      members.push({
        id,
        name,
        avatar: String(rm.avatar || '').trim(),
        url: safeMemberUrl(rm.url),
        aliases: cleanAliases(rm.aliases),
        title: String(rm.title ?? '').trim().slice(0, 40),
        sun: rm.sun === true,
        zoom: safeMemberUrl(rm.zoom),
      });
    }
  } else {
    members = current.members.map((m) => ({
      id: String(m?.id || ''),
      name: String(m?.name || ''),
      avatar: String(m?.avatar || ''),
      url: safeMemberUrl(m?.url),
      aliases: cleanAliases(m?.aliases),
      title: String(m?.title ?? '').trim(),
      sun: m?.sun === true,
      zoom: safeMemberUrl(m?.zoom),
    }));
  }
  file.members = members;

  /* ---- essences ---- */
  const memberIds = new Set(members.map((m) => m.id));
  if (has('essences')) {
    /*
      `used` 只装**已经收下的**那些 id。
      千万不能先把整个 payload 的 id 都塞进来"占位" —— 那样下面
      `used.has(id)` 对每一条都是 true，735 条精华会被整份重新编号
      （踩过一次：保存一次，全文件的 id 全变了，时间轴上的 #锚点也跟着断）。
      真撞车（两条同一个 id）在下面按顺序收的时候自然会被发现。
    */
    const used = new Set();
    const rawList = Array.isArray(payload.essences) ? payload.essences : [];
    const essences = [];
    /** 盘上那份按 id 索引：用来把编辑器不认识的字段原样带回去（见下面） */
    const oldById = new Map(
      (current.essences ?? []).filter((e) => e && e.id).map((e) => [String(e.id), e]),
    );
    for (const re of rawList) {
      if (!re || typeof re !== 'object') { dropped.essences++; continue; }
      const date = String(re.date || '').trim();
      if (!WIDGET_DATE.test(date)) { dropped.essences++; continue; }
      let id = String(re.id || '').trim();
      if (!id || used.has(id)) id = nextEssenceId(used);
      used.add(id);
      const time = String(re.time || '').trim();
      const item = {
        id,
        /*
          一条精华可以有**多个成员**（比如 2023-07-19 那场完美对话 = 虹星 + 花花）。
          memberIds 的顺序 = 对话里出现的顺序，所以只做「剔掉不存在的成员 + 去重」，
          **不排序**。老数据只写了单个 memberId 就归一到 [memberId]；两个都没有
          就是空数组 —— 空数组合法，绝不能因此把这条精华丢掉。
        */
        memberIds: cleanMemberIds(re, memberIds),
        kind: cleanEssenceKind(re, current),
        date,
        time: /^\d{1,2}:\d{2}$/.test(time) ? time : '',
        text: String(re.text ?? ''),
        images: (Array.isArray(re.images) ? re.images : []).map((s) => String(s ?? '').trim()).filter(Boolean),
        eraId: eraIdForDate(date, file.eras),
      };
      // OCR 标记：写了才带上（老数据没这一项，不去凭空加）
      if (re.ocr === true) item.ocr = true;
      /*
        这条精华在盘上本来就有的字段，除了上面这些以外**原样带着走**。
        为什么要留这一手：数据是站点那边生成的，字段会加（`ocr` 就是这么冒出来的）——
        编辑器不认识的字段一律保留，用户点一次保存就不会把新字段洗掉。
        新条目（盘上没这个 id）自然没有可带的，只有白名单那几项。
      */
      const old = oldById.get(id);
      if (old) {
        for (const [k, v] of Object.entries(old)) {
          if (!(k in item)) item[k] = v;
        }
      }
      essences.push(item);
    }
    /*
      顺序：**照盘上原来的顺序**（也就是客户端传上来的顺序）走，不在这儿重排。
      站点那边（src/utils/salon.ts）自己会按 日期 → 时刻 → id 排一次，
      编辑器再排一遍只会让"保存前看一眼、保存后还是那样"变得不成立，
      而且原样保存也会产生一整份无意义的顺序 diff（踩过一次）。
      新加的条目排在它被插进去的位置（客户端就是 push 到末尾）。
    */
    file.essences = essences;
  } else {
    // 没带精华就原样留着，但成员表和 eraId 顺手按现在这份对齐一遍
    file.essences = current.essences.map((e) => {
      const item = {
        id: String(e?.id || ''),
        memberIds: cleanMemberIds(e, memberIds),
        kind: cleanEssenceKind(e, current),
        date: String(e?.date || ''),
        time: String(e?.time || ''),
        text: String(e?.text ?? ''),
        images: Array.isArray(e?.images) ? e.images : [],
        eraId: eraIdForDate(e?.date, file.eras),
      };
      if (e?.ocr === true) item.ocr = true;
      // 白名单以外的字段（站点那边新加的）原样带着走
      for (const [k, v] of Object.entries(e ?? {})) if (!(k in item)) item[k] = v;
      return item;
    });
  }

  return { file, dropped };
}

/**
 * 精华的种类：只认 text / perfect / ai，别的（含缺省）一律当 text
 *
 * `ocr` 不是种类，是"这条是从图片 OCR 出来的"标记（站点生成数据时打的）——
 * 编辑器不显示它，但写回时**必须原样保留**，所以单独列在这儿。
 */
const ESSENCE_KINDS = new Set(['text', 'perfect', 'ai']);
function cleanEssenceKind(raw, fallbackOwner) {
  const k = String(raw?.kind ?? '').trim();
  if (ESSENCE_KINDS.has(k)) return k;
  // 没写 kind 的老数据：保留它原来那一份里的值，别凭空改写
  const old = fallbackOwner?.essences?.find?.((e) => e && e.id === raw?.id);
  const oldKind = String(old?.kind ?? '').trim();
  return ESSENCE_KINDS.has(oldKind) ? oldKind : 'text';
}

/**
 * 一条精华的成员列表。
 *
 * 收 `memberIds`（新数据）和 `memberId`（老数据）两种写法：
 *   · 只保留**成员表里真有**的 id —— 指向已删掉的成员的引用留着也没用，
 *     站点上一样渲染成「未知成员」，不如在这儿清掉；
 *   · 去重，但**保持原顺序**（顺序 = 对话里出现的顺序，有意义）；
 *   · 只传了 memberId 就归一到 [memberId]；
 *   · 两个都没有 → `[]`。空数组合法，不因此丢这条精华。
 */
function cleanMemberIds(raw, validIds) {
  const out = [];
  const push = (v) => {
    const id = String(v ?? '').trim();
    if (!id || !validIds.has(id) || out.includes(id)) return;
    out.push(id);
  };
  if (Array.isArray(raw?.memberIds)) for (const v of raw.memberIds) push(v);
  // 老字段兜底：没带 memberIds 时才看 memberId（带了空数组也算「明确说没有成员」）
  if (!out.length && !Array.isArray(raw?.memberIds)) push(raw?.memberId);
  return out;
}

/**
 * 成员的「介绍页」地址。
 * 只收三种：站内路径（`/xxx/`）、http(s) 外链、页内锚点（`#xxx`）。
 * 别的（`javascript:` 之类）一律丢成空串 —— 这个值会被 tools/memlink 写进
 * 全站正文的 `<a href>`，不能让它从数据这一侧就带进可执行协议。
 */
function safeMemberUrl(v) {
  const s = String(v ?? '').trim();
  if (!s) return '';
  if (s.startsWith('/') || s.startsWith('#') || /^https?:\/\//i.test(s)) return s;
  return '';
}

/** 成员名还能按哪些别的写法一起被链接（去空、去重、最多 20 条） */
function cleanAliases(v) {
  const out = [];
  for (const a of Array.isArray(v) ? v : []) {
    const s = String(a ?? '').trim();
    if (s && !out.includes(s)) out.push(s);
  }
  return out.slice(0, 20);
}

/** 新成员 id：`mNN-xxxx`，和现有那批（m01-4780…）长一样，撞了就再摇一个 */
function newMemberId(used) {
  for (let i = 0; i < 200; i++) {
    const n = String(used.size + 1 + i).padStart(2, '0');
    const id = `m${n}-${randomBytes(2).toString('hex')}`;
    if (!used.has(id)) return id;
  }
  return `m-${Date.now().toString(36)}`;
}

/** 新精华 id：现有的是 e0001…e0735，所以从 e0001 往后找第一个没人用的 */
function nextEssenceId(used) {
  for (let n = 1; n <= 9999; n++) {
    const id = `e${String(n).padStart(4, '0')}`;
    if (!used.has(id)) return id;
  }
  return `e-${Date.now().toString(36)}`;
}

/* ------------------------------------------------------------------
   记忆流页面（2026-12-08）

   一类页面：左边时间轴、中间一条一块、右边成员统计、顶上一根搜索
   （和冰室精华 / 铃忆圣经同一套架构，站点那边是 components/MemoryStreamPage.astro）。

   数据在 src/data/memory/<id>/：
     stream.json        这一页：title / route / timelineId / chunkId / source / notesSub / author / dayHeads
     days/<日期>.json   一天一块：{ date, entries: [{ time, qq, name, memberId, memberIds, text, comment, link, linkText, images }] }

   两条铁律（和站点那边一致）：
     ① **一天一个文件**：编辑器和机器人写的是同一种，谁写都不会覆盖别人那天
        （所以保存只写"这一天"，不整份重写）；
     ② `source: 'notes'` 的那一页（铃忆的冰室日记）**不在这里存正文** ——
        它的每一条就是站里的一篇手记，正文去「手记」面板改；这里只让它看
        "现在会出来哪些块"，以及改 subs / 署名这两个认领条件。
   ------------------------------------------------------------------ */
const MEMORY_ROOT = path.join(PROJECT_ROOT, 'src', 'data', 'memory');
const MEMORY_ID = /^[a-z0-9][a-z0-9-]{0,40}$/;
const MEMORY_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** 按站点那边的读法把一页的内容读出来（只读，给面板显示用） */
async function readMemoryStreams() {
  const out = [];
  let dirs = [];
  try {
    dirs = (await fs.readdir(MEMORY_ROOT, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
  } catch {
    return out;
  }
  for (const dir of dirs.sort()) {
    const base = path.join(MEMORY_ROOT, dir);
    let raw = {};
    try {
      raw = JSON.parse(await fs.readFile(path.join(base, 'stream.json'), 'utf8'));
    } catch {
      continue; /* 没 stream.json 的目录不是一页 */
    }
    const id = String(raw.id || dir).trim();
    const source = raw.source === 'notes' ? 'notes' : 'days';
    const cfg = {
      id,
      title: String(raw.title || id).trim(),
      route: String(raw.route || `/${id}/`).trim(),
      timelineId: String(raw.timelineId || '').trim(),
      chunkId: String(raw.chunkId || id).trim(),
      source,
      notesSub: String(raw.notesSub || '').trim(),
      author: String(raw.author || '').trim(),
      dayHeads: raw.dayHeads !== false,
      /* 这一页的条目标签（「域主今天吃什么」是 早餐/午餐/晚餐/夜宵/零食） */
      entryTags: memoryTags(id, raw.entryTags),
    };
    let days = [];
    if (source === 'days') {
      let files = [];
      try {
        files = (await fs.readdir(path.join(base, 'days'))).filter((f) => f.endsWith('.json'));
      } catch {
        /* 还没建 days/ */
      }
      for (const f of files.sort()) {
        try {
          const day = JSON.parse(await fs.readFile(path.join(base, 'days', f), 'utf8'));
          const date = MEMORY_DAY.test(f.slice(0, 10)) ? f.slice(0, 10) : String(day?.date || '');
          if (!MEMORY_DAY.test(date)) continue;
          const entries = (Array.isArray(day?.entries) ? day.entries : [])
            .map((entry) => ({ ...entry, tag: memoryTag(id, entry?.tag) }));
          days.push({ date, entries });
        } catch {
          /* 一天写坏了不该把整页弄没 */
        }
      }
      days.sort((a, b) => a.date.localeCompare(b.date));
    }
    /* 从手记长出来的那一种：把"会长出哪些块"读出来（只读预览，正文不在这里） */
    const noteBlocks = source === 'notes' ? await memoryNoteBlocks(cfg.notesSub, cfg.author) : [];
    out.push({ ...cfg, days, noteBlocks });
  }
  return out;
}

/** source=notes：认领了这个 subs 的手记（标题 / 日期 / 地址 / 拆封前的草稿） */
async function memoryNoteBlocks(sub, author) {
  const dir = path.join(PROJECT_ROOT, 'src', 'content', 'notes');
  let files = [];
  try {
    files = (await fs.readdir(dir)).filter((f) => f.endsWith('.md'));
  } catch {
    return [];
  }
  const out = [];
  for (const f of files) {
    let text = '';
    try {
      text = await fs.readFile(path.join(dir, f), 'utf8');
    } catch {
      continue;
    }
    const block = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/.exec(text);
    if (!block) continue;
    const fm = block[1];
    const val = (key) => {
      const m = new RegExp(`^${key}:[ \\t]*(.*)$`, 'm').exec(fm);
      return m ? m[1].trim().replace(/^['"]|['"]$/g, '') : '';
    };
    const subs = val('subs').replace(/^\[|\]$/g, '').split(',').map((s) => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
    if (!subs.includes(sub)) continue;
    out.push({
      slug: f.replace(/\.md$/, ''),
      title: val('title'),
      date: val('date'),
      cover: val('cover'),
      draft: val('draft') === 'true',
      href: `/notes/${f.replace(/\.md$/, '')}/`,
    });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.slug.localeCompare(b.slug));
}

/** 一天里的一条：只挑白名单字段（前端多传的键不会被写进数据） */
function cleanMemoryEntry(raw, streamId) {
  const str = (v) => String(v ?? '').trim();
  const images = (Array.isArray(raw?.images) ? raw.images : [])
    .map(str)
    .filter((s) => s.startsWith('/') || /^https?:\/\//.test(s));
  const entry = {
    time: str(raw?.time),
    tag: memoryTag(streamId, raw?.tag),
    qq: str(raw?.qq),
    name: str(raw?.name),
    memberId: str(raw?.memberId),
    ...(Array.isArray(raw?.memberIds) ? { memberIds: memoryDayMemberIds(raw) } : {}),
    text: str(raw?.text),
    comment: str(raw?.comment),
    link: str(raw?.link),
    linkText: str(raw?.linkText),
    images,
  };
  /* 和站点那边一条规则：正文 / 链接 / 图片 一样都没有的，不写进去（写了页面也不显示） */
  if (!entry.text && !entry.link && !entry.images.length) return null;
  return entry;
}

/* ------------------------------------------------------------------
   铃忆圣经（2026-12-08 搬进「记忆流」面板；2026-12-09 补上群总结那一路）

   数据有两个来源，和站点构建时**一模一样**：

     ① `src/data/bellie/days/<日期>.json` —— 天文件。机器人投的直接落这一份，
        编辑器改了也写这一份（一天一个文件，谁写都不会覆盖别人那天；
        仓库根目录那份 `铃忆投递指引.md` 是给机器人看的）。
     ② `public/data/group-summaries/*.json` 里的 `statistics.golden_quotes` ——
        2026-11-19 以后机器人只投群总结、不再投天文件了，构建时
        （`src/utils/bellie.ts` + `tools/bellie/summary.mjs`）把这些金句并进圣经。
        **同一天有天文件就以天文件为准**。

   面板以前只读 ①，于是停在 11-18、页面却一直有新的（站长 2026-12-09 报的那条）。
   现在 ② 也读进来，标记 `derived: true`（只读，不落盘）；在面板里改 ② 的那一天 =
   写一份天文件把它定下来 —— 站点那边天文件优先，从此那一天以人改的为准。

   剩下两件"页面上比这里多"的事不在这里做：构建时的查重
   （`tools/bellie/dedupe.mjs`）、以及评语里 `user-00X` 换成正式成员名。
   ------------------------------------------------------------------ */
const BELLIE_DAYS = path.join(PROJECT_ROOT, 'src', 'data', 'bellie', 'days');

/** 群总结里推导出来的那些天（只读；解析规则和站点构建期共用一份） */
function bellieSummaryDays() {
  try {
    return readSummaryDays({ root: PROJECT_ROOT }).days;
  } catch {
    return [];
  }
}

/** 群总结里的一条 → 圣经的一条（`user-00X` 先换回群名片） */
function bellieDerivedEntries(day) {
  const users = day?.users ?? {};
  const byNum = {};
  for (const [id, nick] of Object.entries(users)) {
    const digits = String(id).match(/\d+/);
    if (digits) byNum[String(Number(digits[0]))] = nick;
  }
  const nameOf = (raw) => {
    const s = String(raw ?? '').trim();
    if (!/^user[-_]?\d+$/i.test(s)) return s;
    const digits = s.match(/\d+/);
    const nick = users[s] ?? (digits ? byNum[String(Number(digits[0]))] : undefined);
    return nick ?? s;
  };
  return (Array.isArray(day?.entries) ? day.entries : []).map((e) => ({
    time: String(e?.time ?? '').trim(),
    text: String(e?.text ?? ''),
    comment: String(e?.comment ?? ''),
    name: nameOf(e?.name),
  }));
}

async function readBellieDays() {
  const out = [];
  let files = [];
  try {
    files = (await fs.readdir(BELLIE_DAYS)).filter((f) => f.endsWith('.json'));
  } catch {
    /* 还没投过天文件：不是错，下面还有群总结那一路 */
  }
  for (const f of files.sort()) {
    let day = null;
    try {
      day = JSON.parse(await fs.readFile(path.join(BELLIE_DAYS, f), 'utf8'));
    } catch {
      continue;
    }
    const date = MEMORY_DAY.test(f.slice(0, 10)) ? f.slice(0, 10) : String(day?.date || '');
    if (!MEMORY_DAY.test(date)) continue;
    out.push({ date, entries: Array.isArray(day?.entries) ? day.entries : [] });
  }
  /* 群总结推导的那些天：天文件优先（同一天有天文件就跳过，和站点一条规则） */
  const covered = new Set(out.map((d) => String(d.date)));
  for (const day of bellieSummaryDays()) {
    if (!MEMORY_DAY.test(String(day.date)) || covered.has(String(day.date))) continue;
    out.push({ date: day.date, derived: true, source: day.file, entries: bellieDerivedEntries(day) });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * 写一天。空数组的含义（和站点那边对得上）：
 *   · 这一天在群总结里有内容 → 写一份空天文件把它盖掉。天文件优先，站点就把这一天隐掉；
 *     直接删文件的话群总结那五条会「复活」，看起来像清空没生效。
 *   · 只有天文件、群总结里没有这一天 → 删掉文件（等于没投过）。
 */
async function writeBellieDay(date, entries) {
  const file = path.join(BELLIE_DAYS, `${date}.json`);
  let exists = true;
  try {
    await fs.access(file);
  } catch {
    exists = false;
  }
  if (!entries.length) {
    if (!bellieSummaryDays().some((d) => String(d.date) === date)) {
      if (exists) await fs.rm(file, { force: true });
      return 0;
    }
  }
  await fs.mkdir(BELLIE_DAYS, { recursive: true });
  try {
    await fs.copyFile(file, `${file}.bak`);
  } catch {
    /* 第一次写这一天，没有旧文件 */
  }
  await fs.writeFile(file, `${JSON.stringify({ date, entries }, null, 2)}\n`, 'utf8');
  return entries.length;
}

/** 一条圣经：只有 时刻 / 正文 / 评语 / 署名（站点那边按名字认成员） */
function cleanBellieEntry(raw) {
  const str = (v) => String(v ?? '').trim();
  const entry = {
    time: str(raw?.time),
    text: str(raw?.text),
    comment: str(raw?.comment),
    name: str(raw?.name),
  };
  if (!entry.text) return null;
  return entry;
}

async function handleBellie(req, res, route) {
  if (!route.startsWith('/api/bellie')) return false;

  if (route === '/api/bellie' && req.method === 'GET') {
    const salon = await readSalon().catch(() => ({ members: [] }));
    return sendJson(res, 200, {
      ok: true,
      /* 署名那个下拉用它（成员名就是站点上认人的那套写法） */
      members: (salon.members ?? []).map((m) => ({ id: String(m.id || ''), name: String(m.name || '') })),
      days: await readBellieDays(),
    });
  }

  if (route === '/api/bellie' && req.method === 'POST') {
    const payload = await readBody(req);
    const action = String(payload?.action || 'saveDays');

    /*
     * 写：`saveDays`（一次带上改过的所有天，整天覆盖）为主，`saveDay`（老的单天写法）还认。
     * 为什么要一次写多天：以前前端每天发一个请求，每个请求都会把 `days` 整份重新读回来，
     * 还没写的那几天就变成空数组 —— 改 3 天只能活 1 天（2026-12-09 梦日记丢了 3 篇的同一个毛病）。
     * 顺带把构建从「每天一遍」压成「一次」。
     */
    let entriesOf = [];
    if (action === 'deleteDay') {
      const date = String(payload?.date || '').trim();
      if (!MEMORY_DAY.test(date)) throw httpError(400, `日期要写成 2026-12-08 这样：${date}`);
      await fs.rm(path.join(BELLIE_DAYS, `${date}.json`), { force: true });
      entriesOf = [{ date, count: 0 }];
    } else {
      const list =
        action === 'saveDays' && Array.isArray(payload?.days)
          ? payload.days
          : [{ date: payload?.date, entries: payload?.entries }];
      for (const item of list) {
        const date = String(item?.date || '').trim();
        if (!MEMORY_DAY.test(date)) throw httpError(400, `日期要写成 2026-12-08 这样：${date}`);
        const entries = (Array.isArray(item?.entries) ? item.entries : []).map(cleanBellieEntry).filter(Boolean);
        entriesOf.push({ date, count: await writeBellieDay(date, entries) });
      }
      if (!entriesOf.length) throw httpError(400, '没有要写的天');
    }

    /* 记「近期更新」：这一页是铃忆的冰室圣经 */
    await noteEdit({ href: '/bellie/', title: '铃忆的冰室圣经' });

    let built = false;
    let output = '';
    if (payload?.build !== false) {
      /* `build: false` 只给验收脚本用（同上） */
      try {
        await runBuild();
        built = true;
      } catch (err) {
        output = String(err?.message || err);
      }
    }
    return sendJson(res, 200, { ok: true, built, output, saved: { days: entriesOf }, days: await readBellieDays() });
  }

  return false;
}

async function handleMemory(req, res, route) {
  if (!route.startsWith('/api/memory')) return false;

  if (route === '/api/memory' && req.method === 'GET') {
    const streams = await readMemoryStreams();
    const known = await salonTimelineIds();
    let timelines = [];
    try {
      const raw = JSON.parse(await fs.readFile(TIMELINES_FILE, 'utf8'));
      timelines = (Array.isArray(raw?.timelines) ? raw.timelines : []).map((t) => ({
        id: String(t?.id || ''),
        title: String(t?.title || t?.id || ''),
      }));
    } catch {
      timelines = [];
    }
    const salon = await readSalon().catch(() => ({ members: [] }));
    return sendJson(res, 200, {
      ok: true,
      timelines,
      /* 成员表：面板里"署名给谁"那个下拉用它（和精华 / 圣经共一份） */
      members: (salon.members ?? []).map((m) => ({ id: String(m.id || ''), name: String(m.name || '') })),
      timelineIds: [...known],
      streams,
    });
  }

  if (route === '/api/memory' && req.method === 'POST') {
    const payload = await readBody(req);
    const action = String(payload?.action || '');
    const id = String(payload?.id || '').trim();
    if (!MEMORY_ID.test(id)) throw httpError(400, '页面 id 只能是小写字母、数字和短横线（它会变成地址里那一段）');

    const base = path.join(MEMORY_ROOT, id);
    const cfgFile = path.join(base, 'stream.json');
    const daysDir = path.join(base, 'days');

    /* 这一页现在的配置（新建时没有） */
    const readCfg = async () => {
      try {
        return JSON.parse(await fs.readFile(cfgFile, 'utf8'));
      } catch {
        return null;
      }
    };

    /** 标题 / 地址 / 时间轴 这几样写回 stream.json（三个 action 共用） */
    const writeCfg = async (patch) => {
      const cur = (await readCfg()) || {};
      const next = {
        id,
        title: String(patch.title ?? cur.title ?? id).trim() || id,
        route: String(patch.route ?? cur.route ?? `/${id}/`).trim(),
        timelineId: String(patch.timelineId ?? cur.timelineId ?? '').trim(),
        chunkId: String(patch.chunkId ?? cur.chunkId ?? id).trim(),
        source: (patch.source ?? cur.source) === 'notes' ? 'notes' : 'days',
        notesSub: String(patch.notesSub ?? cur.notesSub ?? '').trim(),
        author: String(patch.author ?? cur.author ?? '').trim(),
        dayHeads: (patch.dayHeads ?? cur.dayHeads) !== false,
        entryTags: memoryTags(id, patch.entryTags ?? cur.entryTags),
      };
      if (!MEMORY_ID.test(next.chunkId)) throw httpError(400, `分块地址只能用一段：${next.chunkId}`);
      if (!/^\/[^\s]*\/$/.test(next.route)) throw httpError(400, `页面地址要写成 /xxx/ 这样：${next.route}`);
      if (next.timelineId && !(await salonTimelineIds()).has(next.timelineId)) {
        throw httpError(400, `时间轴 ${next.timelineId} 不在 timelines.json 里`);
      }
      await fs.mkdir(daysDir, { recursive: true });
      /* 盘上还有别的键（_readme 这类说明）就原样留着：面板只管自己认识的那几个 */
      const merged = { ...cur, ...next };
      await fs.writeFile(cfgFile, `${JSON.stringify(merged, null, 2)}\n`, 'utf8');
      return next;
    };

    let note = { href: '', title: '' };
    let saved = null;

    if (action === 'createStream') {
      if (await readCfg()) throw httpError(409, `已经有一页叫 ${id} 了`);
      saved = await writeCfg({
        title: String(payload?.title || id).trim() || id,
        route: String(payload?.route || `/${id}/`),
        chunkId: String(payload?.chunkId || id),
        timelineId: String(payload?.timelineId || ''),
        source: payload?.source === 'notes' ? 'notes' : 'days',
        notesSub: String(payload?.notesSub || ''),
        author: String(payload?.author || ''),
        dayHeads: payload?.dayHeads !== false,
      });
      note = { href: saved.route, title: saved.title };
    } else if (action === 'saveStream') {
      if (!(await readCfg())) throw httpError(404, `没有 ${id} 这一页`);
      saved = await writeCfg(payload?.config ?? {});
      note = { href: saved.route, title: saved.title };
    } else if (action === 'saveDay' || action === 'saveDays') {
      if (!(await readCfg())) throw httpError(404, `没有 ${id} 这一页`);
      /*
       * 一次写多天（`saveDays`）是正常走法：改过的每一天原样覆盖那一天的文件。
       * 以前前端一天发一个请求，每个请求都把整个 `streams` 重新读回来 —— 还没写的那几天
       * 在服务端还是空的，前端却拿它覆盖了自己内存里的草稿，于是「改 3 天只活 1 天」
       * （2026-12-09 站长丢的 3 篇梦日记就是这么没的）。写多天 + 只构建一次，两边都对。
       * `saveDay` 这种单天写法还认（老脚本 / 老缓存里的页面在用它）。
       */
      const list =
        action === 'saveDays' && Array.isArray(payload?.days)
          ? payload.days
          : [{ date: payload?.date, entries: payload?.entries }];
      await fs.mkdir(daysDir, { recursive: true });
      const written = [];
      for (const item of list) {
        const date = String(item?.date || '').trim();
        if (!MEMORY_DAY.test(date)) throw httpError(400, `日期要写成 2026-12-08 这样：${date}`);
        const entries = (Array.isArray(item?.entries) ? item.entries : [])
          .map((entry) => cleanMemoryEntry(entry, id))
          .filter(Boolean);
        const file = path.join(daysDir, `${date}.json`);
        try {
          await fs.copyFile(file, `${file}.bak`);
        } catch {
          /* 第一次写这一天，没有旧文件 */
        }
        if (!entries.length) {
          /* 这一天被清空了：文件删掉（页面那边按文件列天，留着空文件等于留一行空白） */
          await fs.rm(file, { force: true });
        } else {
          await fs.writeFile(file, `${JSON.stringify({ date, entries }, null, 2)}\n`, 'utf8');
        }
        written.push({ date, count: entries.length });
      }
      const cfg = await readCfg();
      note = { href: String(cfg?.route || `/${id}/`), title: String(cfg?.title || id) };
      saved = { days: written };
    } else if (action === 'deleteDay') {
      const date = String(payload?.date || '').trim();
      if (!MEMORY_DAY.test(date)) throw httpError(400, `日期要写成 2026-12-08 这样：${date}`);
      await fs.rm(path.join(daysDir, `${date}.json`), { force: true });
      const cfg = await readCfg();
      note = { href: String(cfg?.route || `/${id}/`), title: String(cfg?.title || id) };
      saved = { date };
    } else if (action === 'deleteStream') {
      if (String(payload?.confirm || '') !== id) throw httpError(400, '删一页要再确认一次（confirm 填这一页的 id）');
      await fs.rm(base, { recursive: true, force: true });
      saved = { deleted: id };
    } else {
      throw httpError(400, `不认识的 action：${action}`);
    }

    if (note.href) await noteEdit(note);

    /*
      保存完顺手构建一次（和精华 / 圣经那几个面板一样）：
      不构建的话预览和站点都还是旧的，看起来像没保存上。
      构建失败也不当保存失败 —— 文件已经落盘了，把输出带回去让人看见。
      `build: false` 只给验收脚本用（写盘要验、但不想等一次 20 秒的构建）。
    */
    let built = false;
    let output = '';
    if (payload?.build !== false) {
      try {
        await runBuild();
        built = true;
      } catch (err) {
        output = String(err?.message || err);
      }
    }
    return sendJson(res, 200, { ok: true, built, output, saved, streams: await readMemoryStreams() });
  }

  return false;
}

/* ------------------------------------------------------------------
   音乐 / 歌单

   数据放在 src/data/music.json：tracks 是曲库，pages 按「页面 key」
   引用曲库里的 id。规则见那个文件里的 _readme。

   页面 key 必须和 src/utils/music.ts 算出来的**一模一样** ——
   站点那边按 key 取歌单，编辑器这边按同一套 key 写回去，
   两边对不上就是「配了不响」。所以板块地址那段是照抄
   src/utils/boards.ts 里的 segmentOf() + flattenBoards() 的 walk。
   ------------------------------------------------------------------ */

/** 歌单数据文件 */
const MUSIC_FILE = path.join(PROJECT_ROOT, 'src', 'data', 'music.json');

/** 通用歌单的伪页面 key（所有页面兜底用，不对应某个真实地址） */
const MUSIC_ALL_KEY = '*';

/** 站点里的定长列表页（和 src/utils/music.ts 的 LIST_PAGES 一一对应） */
const MUSIC_LIST_PAGES = [
  { name: 'posts', label: '文章列表', href: '/posts/' },
  { name: 'notes', label: '手记列表', href: '/notes/' },
  { name: 'archive', label: '归档', href: '/archive/' },
  { name: 'tags', label: '标签', href: '/tags/' },
  { name: 'friends', label: '友链', href: '/friends/' },
  { name: 'about', label: '关于', href: '/about/' },
];

/**
 * music.json 的原版说明。
 *
 * 正常情况是「读回来再写回去」，但文件被人删了、或者写坏了读不动时，
 * 兜底也得有一份 —— 否则一次保存就把这份说明永久弄丢了。
 */
const MUSIC_README = [
  '每个网页一个歌单。这个文件由编辑器「音乐」面板写入，也可以手改（手改完要重新构建）。',
  '',
  'tracks 是曲库：id 唯一；src 是音频地址（public/audio/uploads/ 下的文件，写站内路径 /audio/uploads/xxx.mp3）；title 是显示名。',
  'pages 按页面 key 引用曲库里的 id：',
  '  home                                          首页',
  '  list:posts / list:notes / list:archive        文章、手记、归档列表页',
  '  list:tags / list:friends / list:about         标签页（/tags/<标签> 也用 list:tags）、友链、关于',
  '  board:<板块地址去掉首尾斜杠>                    大板块树里的页面，例如 board:yongcheng、board:yongcheng-a',
  '  entry:posts:<文件名> / entry:notes:<文件名>     文章 / 手记详情页，例如 entry:posts:hello-world',
  '  *                                             所有页面通用歌单：某个页面自己没有歌单时就用它',
  '',
  'first 是「进入这一页一定第一首播」的那首；null = 没选定（进入这一页随机挑一首）。',
  'list 是这一页的歌单；播放时随机轮播，不按这个顺序走。first 不在 list 里也会被当成歌单第一首加进去。',
];

/**
 * 地址归一化：去掉查询串 / 锚点 / 末尾斜杠。
 * 照抄 src/utils/music.ts 的 normalizePath（那边还要去 base，这里站点 base 是 `/`）。
 */
function normalizeMusicPath(value) {
  let p = String(value ?? '/').trim();
  const q = p.search(/[?#]/);
  if (q >= 0) p = p.slice(0, q);
  if (!p.startsWith('/')) p = `/${p}`;
  p = p.replace(/\/+$/, '');
  return p || '/';
}

/** 链接版块的目标地址合不合法（和 boards.ts 的 SAFE_LINK 同一套规则） */
const SAFE_LINK = /^(https?:\/\/|mailto:|tel:|\/|#)/i;
function isBoardLink(value) {
  return typeof value === 'string' && SAFE_LINK.test(value.trim());
}

/** 去重后的地址段：nodeId 去掉 parentId 前缀 -> a-1 这类短段（照抄 boards.ts） */
function boardSegment(nodeId, parentId) {
  if (parentId && nodeId.startsWith(`${parentId}-`)) {
    const rest = nodeId.slice(parentId.length + 1);
    if (rest) return rest;
  }
  return nodeId;
}

/**
 * 展平版块树，只留下「真正有页面」的节点（先序）。
 *
 * 链接版块点了直接跳外站，站里没有它的页面，不能挂歌单；
 * 它是叶子，也不再往下走（和 flattenBoards 的 external 分支一致）。
 */
function flatBoardPages(boards) {
  const out = [];
  const walk = (node, parentId, parentUrl, depth) => {
    if (!node || typeof node !== 'object') return;
    const id = String(node.id ?? '').trim();
    const title = String(node.title ?? '').trim();
    const link = typeof node.link === 'string' ? node.link.trim() : '';
    if (isBoardLink(link)) return;
    const href = String(node.href ?? '').trim();
    const url = href || (depth === 0 ? `/${boardSegment(id, parentId)}` : `${parentUrl}/${boardSegment(id, parentId)}`);
    out.push({ url, title: title || url, id, node });
    for (const child of Array.isArray(node.children) ? node.children : []) {
      walk(child, id, url, depth + 1);
    }
  };
  for (const board of Array.isArray(boards) ? boards : []) walk(board, null, '', 0);
  return out;
}

/**
 * 全站可挂歌单的页面清单。
 * 顺序：通用 → 首页 → 六个列表页 → 板块页（先序）→ 文章 → 手记。
 * 文章 / 手记的标题直接用 listItems() 那份（不重新解析 frontmatter）。
 */
async function musicPages() {
  const out = [
    { key: MUSIC_ALL_KEY, label: '所有页面（通用歌单）', href: '', kind: 'all' },
    { key: 'home', label: '首页', href: '/', kind: 'home' },
  ];
  for (const p of MUSIC_LIST_PAGES) {
    out.push({ key: `list:${p.name}`, label: p.label, href: p.href, kind: 'list' });
  }

  let boards = [];
  try {
    const data = await readBoards();
    boards = Array.isArray(data?.boards) ? data.boards : [];
  } catch {
    // 读不到版块树就当没有板块页 —— 不能让整个音乐面板打不开
  }
  const seenBoard = new Set();
  for (const f of flatBoardPages(boards)) {
    const key = `board:${normalizeMusicPath(f.url).replace(/^\//, '')}`;
    // 两个节点写出同一个地址时会算出同一个 key，留先出现的那个（站点那边也是后者覆盖前者）
    if (seenBoard.has(key)) continue;
    seenBoard.add(key);
    out.push({ key, label: f.title, href: f.url, kind: 'board' });
  }

  const [posts, notes] = await Promise.all([listItems('posts'), listItems('notes')]);
  for (const it of posts) {
    out.push({ key: `entry:posts:${it.slug}`, label: it.title, href: `/posts/${it.slug}/`, kind: 'entry' });
  }
  for (const it of notes) {
    out.push({ key: `entry:notes:${it.slug}`, label: it.title, href: `/notes/${it.slug}/`, kind: 'entry' });
  }

  /*
    「其它页面」：冰室冰山 / 冰室精华 / 关于我 / 记忆更新… 这些既不是大板块页、
    也不是定长列表页 —— 以前它们根本不在清单里，于是**没法给它们配音乐**
    （用户 2026-09-22：「每一个带有编辑页面能力的功能都应该能修改到所有页面！！！
    例如我现在根本无法在音乐页面中为冰室冰山，冰室精华，隐秘页面等页面添加音乐」）。
    清单来源是**构建产物**（dist/**\/index.html）：站点那边构建完才知道自己有哪些页，
    编辑器读上次构建的那一份（和锚点清单同一个规矩），所以面板上照样有「重新构建」的提示。
  */
  const have = new Set(out.map((p) => normalizeMusicPath(p.href)));
  const extra = [];
  /* ⚠ 这个文件里的 fs 是 node:fs/promises —— 没有 readdirSync / existsSync，
     写成同步的会被 try/catch 静静吞掉（extra 永远是 0，页面清单里就少一整档）。 */
  const walkDist = async (dir, rel) => {
    let entries = [];
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const next = `${rel}/${e.name}`;
      if (e.isDirectory()) {
        if (e.name === 'img' || e.name === '_astro' || e.name.startsWith('.')) continue;
        await walkDist(path.join(dir, e.name), next);
      } else if (e.name === 'index.html') {
        extra.push({ href: `${rel}/`, file: path.join(dir, e.name) });
      }
    }
  };
  await walkDist(path.join(PROJECT_ROOT, 'dist'), '');

  /*
    还没构建过（副本里第一次打开面板就是这种情况）时 dist 是空的 ——
    那就直接从**源码**里推：`src/pages/iceberg.astro` → `/iceberg/`、
    `src/pages/huaya/memory/update.astro` → `/huaya/memory/update/`。
    带 `[` 的动态路由和 `_` 开头的文件跳过（那些不是"一个页面"）。
  */
  const walkSrc = async (dir, rel) => {
    let entries = [];
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const next = `${rel}/${e.name}`;
      if (e.isDirectory()) {
        if (e.name.startsWith('_') || e.name.startsWith('[')) continue;
        await walkSrc(path.join(dir, e.name), next);
      } else if (/\.(astro|md|mdx)$/i.test(e.name)) {
        if (e.name.startsWith('_') || e.name.includes('[')) continue;
        const base = e.name.replace(/\.(astro|md|mdx)$/i, '');
        if (base === '404') continue;
        extra.push({ href: base === 'index' ? `${rel}/` : `${rel}/${base}/`, file: path.join(dir, e.name) });
      }
    }
  };
  await walkSrc(path.join(PROJECT_ROOT, 'src', 'pages'), '');

  for (const p of extra) {
    const norm = normalizeMusicPath(p.href);
    if (!norm || norm === '/404' || have.has(norm)) continue;
    have.add(norm);
    let label = '';
    try {
      const html = await fs.readFile(p.file, 'utf8');
      /* dist 里是渲染好的 HTML；源码里是 .astro —— 两种都试着抓一个标题 */
      const t = /<title>([^<]*)<\/title>/i.exec(html)?.[1] ?? '';
      const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html)?.[1] ?? '';
      const astroTitle = /const\s+title\s*=\s*['"`]([^'"`]+)['"`]/.exec(html)?.[1] ?? '';
      const strip = (s) => String(s).replace(/<[^>]+>/g, '').replace(/\{[^}]*\}/g, '').replace(/\s+/g, ' ').trim();
      label = strip(h1) || strip(astroTitle) || strip(t).split(/[·|–-]/)[0].trim() || norm;
    } catch {
      label = norm;
    }
    out.push({
      key: `page:${norm.replace(/^\//, '')}`,
      label,
      href: norm === '/' ? '/' : `${norm}/`,
      kind: 'page',
    });
  }
  return out;
}

/** 读歌单。读不到 / 文件坏了都返回空结构，不让面板整个打不开 */
async function readMusic() {
  try {
    const raw = JSON.parse(await fs.readFile(MUSIC_FILE, 'utf8'));
    const tracks = Array.isArray(raw?.tracks) ? raw.tracks : [];
    const pages =
      raw && typeof raw.pages === 'object' && !Array.isArray(raw.pages) ? raw.pages : {};
    return { readme: raw?._readme ?? MUSIC_README, tracks, pages };
  } catch {
    return { readme: MUSIC_README, tracks: [], pages: {} };
  }
}

/** `/audio/uploads/xxx.mp3` -> `xxx.mp3`；不是这个前缀 / 名字不干净就返回空串 */
function audioNameOf(src) {
  const s = String(src ?? '').trim();
  const prefix = '/audio/uploads/';
  if (!s.startsWith(prefix)) return '';
  const name = s.slice(prefix.length);
  if (!name || name.includes('/') || name.includes('\\') || name.includes('..')) return '';
  if (!AUDIO_MIME.has(path.extname(name).toLowerCase())) return '';
  return name;
}

/** 曲目地址必须是 public/audio/uploads 下的站内文件（不许 http、不许 ..） */
function cleanAudioSrc(raw) {
  const name = audioNameOf(raw);
  return name ? `/audio/uploads/${name}` : '';
}

/**
 * 歌单清洗。
 *
 * 曲库：id / title / src 缺一个就丢掉，id 撞了也只留先出现的。
 * 页面：只认合法 key；list 里的 id 必须能在曲库里找到（找不到就丢，并记账），
 * first 找不到就置 null；list 去重；first 不在 list 里就补到开头
 * （站点那边也这么兜，编辑器跟上，免得「选了第一首却没进歌单」）；
 * 空条目整个删掉，文件才干净。
 */
function cleanMusic(payload, validKeys) {
  const dropped = { tracks: 0, pages: 0, list: 0, first: 0 };

  const tracks = [];
  const byId = new Set();
  for (const raw of Array.isArray(payload?.tracks) ? payload.tracks : []) {
    if (!raw || typeof raw !== 'object') {
      dropped.tracks++;
      continue;
    }
    const id = String(raw.id ?? '').trim();
    const title = String(raw.title ?? '').trim();
    const src = cleanAudioSrc(raw.src);
    if (!id || !title || !src || byId.has(id)) {
      dropped.tracks++;
      continue;
    }
    byId.add(id);
    const track = { id, title, src };
    const bytes = Number(raw.bytes);
    if (Number.isFinite(bytes) && bytes > 0) track.bytes = Math.round(bytes);
    const addedAt = String(raw.addedAt ?? '').trim();
    if (addedAt) track.addedAt = addedAt;
    tracks.push(track);
  }

  const rawPages =
    payload?.pages && typeof payload.pages === 'object' && !Array.isArray(payload.pages)
      ? payload.pages
      : {};
  const pages = {};
  for (const [key, value] of Object.entries(rawPages)) {
    if (!validKeys.has(key)) {
      dropped.pages++;
      continue;
    }
    const src = value && typeof value === 'object' ? value : {};
    const list = [];
    for (const rawId of Array.isArray(src.list) ? src.list : []) {
      const id = String(rawId ?? '').trim();
      if (!byId.has(id)) {
        dropped.list++;
        continue;
      }
      if (!list.includes(id)) list.push(id);
    }
    let first = String(src.first ?? '').trim();
    if (first && !byId.has(first)) {
      first = '';
      dropped.first++;
    }
    if (first && !list.includes(first)) list.unshift(first);
    // 既没有歌单也没有第一首：这个条目没有意义，删掉
    if (!list.length && !first) continue;
    pages[key] = { first: first || null, list };
  }

  return { tracks, pages, dropped };
}

/** 写回歌单文件（先留一份备份，写坏了还能捞回来 —— 和 boards / timelines 一个规矩） */
async function writeMusicFile(readme, tracks, pages) {
  try {
    await fs.copyFile(MUSIC_FILE, `${MUSIC_FILE}.bak`);
  } catch {
    /* 第一次还没有这个文件，正常 */
  }
  const out = { _readme: readme ?? MUSIC_README, tracks, pages };
  await fs.writeFile(MUSIC_FILE, `${JSON.stringify(out, null, 2)}\n`, 'utf8');
  return out;
}

/**
 * 音频上传的落盘文件名：
 * `<yyyyMMdd-HHmm>-<4位随机>-<清洗过的原名>.<扩展名>`
 * （时间前缀是为了在文件夹里按上传顺序排，随机段避免同名撞车）
 */
function sanitizeAudioName(name, ext) {
  let stem = path.basename(String(name ?? 'audio'));
  stem = stem.replace(/\.[^.]*$/, '');
  stem = stem
    .replace(/[^\w\u4e00-\u9fff.-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
    .slice(0, 48);
  if (!stem) stem = 'audio';
  const d = new Date();
  const { date, time } = formatDateParts(d);
  const stamp = `${date.replace(/-/g, '')}-${time.replace(':', '')}`;
  const rand = randomBytes(2).toString('hex');
  return `${stamp}-${rand}-${stem}${ext}`;
}

/**
 * 把请求体当原始二进制流边收边写盘，顺手卡上限。
 *
 * 不用 readBody：那个是给 JSON 的，12MB 上限会直接把音频拦掉，
 * 而且整段读进内存也没必要。超限时中止、把半个文件删掉，
 * 免得 uploads 目录里留下一个永远播不出来的残片。
 */
function receiveAudio(req, abs) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let done = false;
    const out = createWriteStream(abs);

    const fail = (err) => {
      if (done) return;
      done = true;
      req.unpipe(out);
      out.destroy();
      fs.unlink(abs).catch(() => {
        /* 本来就没写出来也无所谓 */
      });
      reject(err);
    };

    req.on('data', (chunk) => {
      if (done) return;
      size += chunk.length;
      if (size > MAX_AUDIO_BYTES) {
        // 剩下的请求体继续读掉再丢，免得客户端拿到 ECONNRESET 而不是那个 413
        req.resume();
        fail(httpError(413, `单首音频不能超过 ${MAX_AUDIO_BYTES / 1024 / 1024}MB`));
      }
    });
    req.on('error', fail);
    out.on('error', fail);
    out.on('finish', () => {
      if (done) return;
      done = true;
      if (!size) {
        fs.unlink(abs).catch(() => {});
        reject(httpError(400, '音频内容是空的'));
        return;
      }
      resolve(size);
    });
    req.pipe(out);
  });
}

/**
 * 上传一首音频。
 *
 * 落盘之后**不重新构建** —— 一次传十首，每首都构建一遍是白等。
 * 文件和数据文件当场就写好了，什么时候让网站看到由「保存并重新构建」决定。
 */
async function handleAudioUpload(req, res, url) {
  const rawName = url.searchParams.get('name') || '';
  const key = String(url.searchParams.get('key') || '');
  const ext = path.extname(path.basename(rawName)).toLowerCase();
  if (!AUDIO_MIME.has(ext)) {
    // 请求体读掉再丢，免得客户端拿到 ECONNRESET 而不是这个 400
    req.resume();
    throw httpError(
      400,
      `只支持 ${[...AUDIO_MIME.keys()].map((e) => e.slice(1)).join(' / ')} 这些音频格式，收到的是 ${ext || '（没扩展名）'}`
    );
  }

  const declared = Number(req.headers['content-length'] || 0);
  if (Number.isFinite(declared) && declared > MAX_AUDIO_BYTES) {
    req.resume();
    throw httpError(413, `单首音频不能超过 ${MAX_AUDIO_BYTES / 1024 / 1024}MB`);
  }

  const filename = sanitizeAudioName(rawName, ext);
  await fs.mkdir(AUDIO_DIR, { recursive: true });
  const abs = path.join(AUDIO_DIR, filename);
  const bytes = await receiveAudio(req, abs);

  /*
    压缩：落地后立刻转成 128kbps（逻辑在 tools/audio/optimize.mjs）。
    原盘 320kbps 一首 8MB，压完约 3MB —— 手机上这一下差得很明显；
    已经压过的（≤150kbps）会自动跳过，不会二次损伤音质。
    压缩失败不影响上传：压不动就原样留着，只是体积大一点。
  */
  let compression = null;
  try {
    const { compressAudio } = await import('../../tools/audio/optimize.mjs');
    compression = await compressAudio(abs);
  } catch (err) {
    compression = {
      ok: false,
      skipped: true,
      reason: `压缩失败（原样保存）：${err.message}`,
      before: bytes,
      after: bytes
    };
  }
  // 注意：这里的 fs 是 node:fs/promises，没有 existsSync —— 压缩后重新取一次大小
  let finalBytes = bytes;
  try {
    finalBytes = (await fs.stat(abs)).size;
  } catch {
    finalBytes = bytes;
  }

  const current = await readMusic();
  const validKeys = new Set((await musicPages()).map((p) => p.key));
  // 先按同一套规则把盘上那份洗干净，再往后追加 —— 手改坏了的条目顺手收掉
  const clean = cleanMusic({ tracks: current.tracks, pages: current.pages }, validKeys);

  const id = `tr_${Date.now()}-${randomBytes(2).toString('hex')}`;
  const title = path.basename(rawName).replace(/\.[^.]*$/, '').trim().slice(0, 120) || filename;
  const track = {
    id,
    title,
    src: `/audio/uploads/${filename}`,
    bytes: finalBytes,
    addedAt: new Date().toISOString()
  };
  clean.tracks.push(track);

  // key 为空或不是合法页面：只进曲库，不进任何歌单（之后在面板里手动加）
  if (key && validKeys.has(key)) {
    const page = clean.pages[key] ?? { first: null, list: [] };
    if (!page.list.includes(id)) page.list.push(id);
    clean.pages[key] = page;
  }

  await writeMusicFile(current.readme, clean.tracks, clean.pages);
  return sendJson(res, 200, {
    ok: true,
    track,
    compression,
    music: { tracks: clean.tracks, pages: clean.pages },
    pages: await musicPages(),
  });
}

/**
 * 从曲库删掉一首：同时从所有页面的歌单里摘掉、first 指向它时置 null。
 * 同一首的音频文件只有没有别的曲目在用时才删（src 可能被两条记录共用）。
 * 和上传一样，这里**不重新构建**。
 */
async function handleMusicRemove(res, payload) {
  const id = String(payload?.id ?? '').trim();
  if (!id) throw httpError(400, 'id 不能为空');

  const current = await readMusic();
  const target = current.tracks.find((t) => t && String(t.id) === id);
  if (!target) throw httpError(404, `曲库里没有 ${id}`);

  const pagesIn = {};
  for (const [key, value] of Object.entries(current.pages)) {
    const src = value && typeof value === 'object' ? value : {};
    const list = (Array.isArray(src.list) ? src.list : [])
      .map((v) => String(v))
      .filter((v) => v !== id);
    const first = String(src.first ?? '') === id ? null : src.first ?? null;
    pagesIn[key] = { first, list };
  }

  const validKeys = new Set((await musicPages()).map((p) => p.key));
  const remaining = current.tracks.filter((t) => t !== target);
  const clean = cleanMusic({ tracks: remaining, pages: pagesIn }, validKeys);

  const src = cleanAudioSrc(target.src);
  if (payload?.deleteFile !== false && src && !clean.tracks.some((t) => t.src === src)) {
    const name = audioNameOf(src);
    if (name) {
      try {
        await fs.unlink(path.join(AUDIO_DIR, name));
      } catch {
        /* 文件本来就不在了，也算删干净了 */
      }
    }
  }

  await writeMusicFile(current.readme, clean.tracks, clean.pages);
  return sendJson(res, 200, { ok: true, music: { tracks: clean.tracks, pages: clean.pages } });
}

/**
 * public/img 下这几个子目录对编辑器可见。
 * uploads 是上传落盘的地方；home 是首页大板块/子版块的封面图，
 * 编辑器里的封面缩略图要用到，不暴露的话缩略图全是 404。
 */
const IMG_DIRS = new Map([
  ['uploads', UPLOAD_DIR],
  ['home', HOME_IMG_DIR],
  /*
    冰室精华自带的那些图（public/img/salon/*.jpg）。编辑器里「精华」面板的
    图片格、「成员」面板的头像、（老数据里的）成员缩略图都指向 /img/salon/...，
    不放行的话缩略图全是 404 —— 文件明明在磁盘上，只是没暴露出来。
    只开这一层、只放行图片扩展名，和 uploads / home 一个规矩。
  */
  ['salon', path.join(PROJECT_ROOT, 'public', 'img', 'salon')],
  /*
    Xaero 导出的地图底图（public/img/maps/*.webp，见 tools/maps/xaero-export.mjs）。
    地图工作台要在编辑器里把底图画出来，不放行就是 404 —— 2026-11-02 验收就是卡在这儿
    （底图 naturalWidth=0，连带"方块坐标算回屏幕"那条一起崩）。
  */
  ['maps', path.join(PROJECT_ROOT, 'public', 'img', 'maps')],
]);

/**
 * 把 public/img/<子目录> 下的图片发给浏览器。
 * 只接受「白名单子目录 + 纯文件名」：挡掉 ../ 和更深的路径，
 * 避免路径穿越读到仓库里别的东西。
 */
async function serveImage(res, pathname) {
  const rest = pathname.slice('/img/'.length);
  const slash = rest.indexOf('/');
  if (slash < 0) return false;

  const dir = IMG_DIRS.get(rest.slice(0, slash));
  const name = rest.slice(slash + 1);
  if (!dir || !name || name.includes('/') || name.includes('\\') || name.includes('..')) {
    return false;
  }
  const type = EXT_MIME.get(path.extname(name).toLowerCase());
  if (!type) return false;

  try {
    const buf = await fs.readFile(path.join(dir, name));
    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': buf.length,
      'Cache-Control': 'no-store',
    });
    res.end(buf);
  } catch {
    return false; // 文件不存在就落到后面的 404
  }
  return true;
}

/**
 * 把 public/audio/uploads 下的音频发给浏览器。
 *
 * 试听要用它：面板里的 <audio> 就指向 /audio/uploads/xxx.mp3。
 * 和图片一样是「白名单子目录 + 纯文件名」，挡掉 ../ 和更深的路径，
 * 扩展名也只放行音频那几种。
 */
async function serveAudio(res, pathname) {
  const rest = pathname.slice('/audio/'.length);
  const slash = rest.indexOf('/');
  if (slash < 0) return false;
  if (rest.slice(0, slash) !== 'uploads') return false;

  const name = rest.slice(slash + 1);
  if (!name || name.includes('/') || name.includes('\\') || name.includes('..')) return false;
  const type = AUDIO_MIME.get(path.extname(name).toLowerCase());
  if (!type) return false;

  try {
    const buf = await fs.readFile(path.join(AUDIO_DIR, name));
    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': buf.length,
      'Cache-Control': 'no-store',
      'Accept-Ranges': 'none',
    });
    res.end(buf);
  } catch {
    return false; // 文件不存在就落到后面的 404
  }
  return true;
}

async function serveStatic(res, pathname) {
  /*
    本机外观覆盖层的图标：/local-icons/icon-<名>.png
    文件名收得很紧（只有字母、数字和连字符），**不认子目录**：`..` 和 `/`
    都不在白名单字符里，所以拼出来的路径跳不出 local-icons/。
    注意大小写：图标名里有 `imageUrl` 这种驼峰，所以字母两种大小写都收，
    读盘时用捕获到的原样名字；扩展名只认小写 .png。
  */
  const iconMatch = /^\/local-icons\/(icon-[A-Za-z0-9-]+\.png)$/.exec(pathname);
  if (iconMatch) {
    try {
      const buf = await fs.readFile(path.join(__dirname, 'local-icons', iconMatch[1]));
      res.writeHead(200, {
        'Content-Type': 'image/png',
        'Content-Length': buf.length,
        'Cache-Control': 'no-store',
      });
      res.end(buf);
    } catch {
      sendText(res, 404, '这张本地图标不存在');
    }
    return true;
  }

  const entry = STATIC_FILES.get(pathname);
  if (!entry) return false;
  const abs = path.join(UI_DIR, entry.file);
  try {
    let buf = await fs.readFile(abs);
    /*
      HTML 页面里按需注入两样本机的东西（都没有时**一个字节都不加**，
      页面和原来完全一样 —— 别人没放这些文件，就不该多一个请求、多一条 404）：

        1. 预览端口：只有不是默认的 4321 时才注入。
           前端 app.js / liyutang.js 那颗「预览」地址靠它跟着走。
        2. 本机外观层：`local-style.css` / `local-icons/apply-icons.js`
           在盘上时才挂 —— 这两个文件不进仓库（见 .gitignore），
           所以站长和别的协作者那边这层等于不存在。
    */
    if (entry.type.startsWith('text/html')) {
      const has = async (p) => {
        try {
          await fs.access(p);
          return true;
        } catch {
          return false;
        }
      };
      const parts = [];
      if (PREVIEW_PORT !== 4321) {
        parts.push(`<script>window.__DSH_PREVIEW_PORT__ = ${PREVIEW_PORT};</script>`);
      }
      if (await has(path.join(__dirname, 'local-style.css'))) {
        parts.push('<link rel="stylesheet" href="/local-style.css">');
      }
      if (await has(path.join(__dirname, 'local-icons', 'apply-icons.js'))) {
        parts.push('<script type="module" src="/local-icons/apply-icons.js"></script>');
      }
      if (parts.length) {
        buf = Buffer.from(
          buf.toString('utf8').replace(/<\/body>/, `${parts.join('\n  ')}\n  </body>`),
          'utf8'
        );
      }
    }
    res.writeHead(200, {
      'Content-Type': entry.type,
      'Content-Length': buf.length,
      'Cache-Control': 'no-store',
    });
    res.end(buf);
  } catch {
    /* 本机外观层缺了是**常态**（大部分人就没放这两个文件），不是「前端资源丢了」 */
    if (entry.optional) {
      sendText(res, 404, '这台机器上没有本机外观层（local-style.css / local-icons）');
    } else {
      sendText(res, 500, '找不到前端资源，请确认 tools/editor/ui 目录完整');
    }
  }
  return true;
}

async function serveMarked(res) {
  for (const rel of MARKED_CANDIDATES) {
    const abs = path.join(PROJECT_ROOT, rel);
    try {
      const buf = await fs.readFile(abs);
      res.writeHead(200, {
        'Content-Type': 'text/javascript; charset=utf-8',
        'Content-Length': buf.length,
        'Cache-Control': 'no-store',
      });
      res.end(buf);
      return;
    } catch {
      continue;
    }
  }
  sendJson(res, 404, {
    ok: false,
    error: '未找到 node_modules/marked，Markdown 预览不可用（编辑器其他功能正常）',
  });
}

async function handle(req, res) {
  const url = new URL(req.url || '/', `http://${HOST}`);
  const pathname = decodeURIComponent(url.pathname);

  /*
    把上传目录里的图片发回给浏览器。
    之前只服务了前端那几个固定文件，上传目录压根没暴露，
    于是封面和正文里引用的图在编辑器里全是 404 ——
    文件明明在磁盘上，预览却显示不出来。
  */
  if (pathname.startsWith('/img/')) {
    if (await serveImage(res, pathname)) return;
  }

  /*
    上传的音频同样得发回去 —— 音乐面板里的试听播放器指向
    /audio/uploads/xxx.mp3，不暴露这个前缀的话点「▶」永远是 404。
  */
  if (pathname.startsWith('/audio/')) {
    if (await serveAudio(res, pathname)) return;
  }

  if (pathname.startsWith('/api/')) {
    await handleApi(req, res, url);
    return;
  }

  if (pathname === '/vendor/marked.js') {
    await serveMarked(res);
    return;
  }

  if (pathname === '/favicon.ico') {
    res.writeHead(204).end();
    return;
  }

  if (req.method === 'GET' || req.method === 'HEAD') {
    if (await serveStatic(res, pathname)) return;
  }

  sendText(res, 404, '未找到该地址');
}

// ---------------------------------------------------------------
// 启动
// ---------------------------------------------------------------

function listenOnce(server, port) {
  return new Promise((resolve, reject) => {
    const onError = (err) => {
      server.removeListener('listening', onListening);
      reject(err);
    };
    const onListening = () => {
      server.removeListener('error', onError);
      resolve();
    };
    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(port, HOST);
  });
}

function openBrowser(url) {
  try {
    if (process.platform === 'win32') {
      // 通过 cmd 的 start 打开默认浏览器；第一个 "" 是窗口标题占位
      const child = spawn('cmd', ['/c', 'start', '', url], { windowsHide: true,
        detached: true,
        stdio: 'ignore',
        windowsVerbatimArguments: false,
      });
      child.unref();
    } else if (process.platform === 'darwin') {
      spawn('open', [url], { windowsHide: true, detached: true, stdio: 'ignore' }).unref();
    } else {
      spawn('xdg-open', [url], { windowsHide: true, detached: true, stdio: 'ignore' }).unref();
    }
    return true;
  } catch {
    return false;
  }
}

function banner(url, extraQuery) {
  const lines = [
    '',
    '  ┌──────────────────────────────────────────────────────────┐',
    '  │  本地内容编辑器  ·  Content Editor                       │',
    '  └──────────────────────────────────────────────────────────┘',
    '',
    `   ▶ 编辑器地址： ${url}${extraQuery}`,
    '',
    '   文章目录： src/content/posts',
    '   手记目录： src/content/notes',
    '   图片目录： public/img/uploads',
    '   音频目录： public/audio/uploads',
    '',
    '   保存快捷键： Ctrl+S / Cmd+S      停止服务： Ctrl+C',
    '',
  ];
  return lines.join('\n');
}

async function main() {
  const argv = process.argv.slice(2);
  const openArg = argv.find((a) => a === '--open' || a.startsWith('--open='));
  const wantOpen = Boolean(openArg);
  const openMode = openArg && openArg.includes('=') ? openArg.split('=')[1] : '';

  /*
    `--port 4331`：**只试这一个端口**，占了就报错退出（不再往后顺延）。
    验收脚本要的就是这份确定性 —— 默认那条"从 4322 开始找空位"的路子，
    在站长自己的编辑器开着的时候会悄悄跑到 4323，脚本就不知道该敲哪个门了。
  */
  const portArg = argv.find((a) => a === '--port' || a.startsWith('--port='));
  const pinned = portArg ? Number(portArg.includes('=') ? portArg.split('=')[1] : argv[argv.indexOf(portArg) + 1]) : 0;
  const pinnedPort = Number.isInteger(pinned) && pinned > 0 && pinned < 65536 ? pinned : 0;
  if (portArg && !pinnedPort) {
    console.error('\n  --port 后面要给一个 1~65535 的端口号。\n');
    process.exit(1);
  }

  const server = http.createServer((req, res) => {
    handle(req, res).catch((err) => {
      const status = Number.isInteger(err?.status) ? err.status : 500;
      const message = err?.message || '服务器内部错误';
      if (res.headersSent) {
        try {
          res.end();
        } catch {
          /* 忽略 */
        }
        return;
      }
      if (status >= 500) console.error('  [错误]', err);
      sendJson(res, status, { ok: false, error: message });
    });
  });

  server.on('clientError', (err, socket) => {
    if (socket.writable) socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
  });

  let lastError = null;
  const firstPort = pinnedPort || PORT_START;
  const lastPort = pinnedPort || PORT_END;
  for (let port = firstPort; port <= lastPort; port++) {
    try {
      await listenOnce(server, port);
      lastError = null;
      break;
    } catch (err) {
      lastError = err;
      if (err && err.code === 'EADDRINUSE') {
        if (pinnedPort) break;
        console.log(`  端口 ${port} 已被占用，换下一个……`);
        continue;
      }
      throw err;
    }
  }

  if (lastError) {
    if (pinnedPort) {
      console.error(`\n  端口 ${pinnedPort} 已经被占用了（多半是另一个编辑器还开着）。\n`);
      process.exit(1);
    }
    console.error(`\n  启动失败：${PORT_START}-${PORT_END} 之间的端口都被占用了。`);
    console.error('  请关掉占用端口的程序后重试。\n');
    process.exit(1);
  }

  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : PORT_START;
  const url = `http://${HOST}:${port}/`;

  let query = '';
  if (openMode === 'new-post' || openMode === 'new') query = '?new=posts';
  else if (openMode === 'new-note') query = '?new=notes';

  console.log(banner(url, query));

  // 后台探远端：页面右上角那个「拉远端」角标要有数可显示，并且每 5 分钟自己刷新
  startRemoteWatch();
  /*
    顺手在后台捂一次身份缓存（起 whoami CLI 子进程，不挡任何请求）：
    新机器第一次打开编辑器时，「版本」面板要不要出现就靠这个用户名 ——
    不能为了它把整个服务堵在 gh 上（2026-10-12 踩过，见 whoami.mjs 里那段说明）。
  */
  warmIdentity();

  if (!(await exists(UI_DIR))) {
    console.warn('  [警告] 找不到 tools/editor/ui 目录，页面可能无法打开。\n');
  }

  if (wantOpen) {
    const done = openBrowser(url + query);
    console.log(done ? '   已尝试打开系统默认浏览器。\n' : '   [警告] 自动打开浏览器失败，请手动访问上面的地址。\n');
  }

  const shutdown = () => {
    console.log('\n  正在关闭编辑器服务……');
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 1500).unref();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('\n  启动失败：', err?.message || err, '\n');
  process.exit(1);
});
