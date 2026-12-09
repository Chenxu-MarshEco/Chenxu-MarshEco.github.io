/**
 * ============================================================================
 * 记忆流页面（memory stream）的取数与成块 —— 构建期
 * ----------------------------------------------------------------------------
 * 2026-12-08 站长要的「一类新的页面类型」：左边时间轴、中间一条一块
 * （成员 + 时间 + 正文）、右边成员统计、顶上一根搜索 —— 和冰室精华 / 铃忆圣经
 * 同一套架构。第一版给「冰室梦日记」/dreamlogic 和「域主今天吃什么」/oishiimainichi
 * 两个空页用；以后编辑器新建的记忆流页也走这里。
 *
 * 数据（**一天一个文件**，编辑器和机器人写同一种，谁写都不会覆盖别人）：
 *   src/data/memory/<id>/stream.json          这一页的标题 / 地址 / 时间轴
 *   src/data/memory/<id>/days/<YYYY-MM-DD>.json  这一天的一块块
 *
 * 一天的文件形状：
 *   { "date": "2026-12-08",
 *     "entries": [
 *       { "time": "12:30", "qq": "2567645574", "name": "群名片", "memberId": "m-xxx",
 *         "memberIds": ["m-xxx", "m-yyy"], "text": "正文", "comment": "评语（可省）",
 *         "link": "/notes/xxx/", "linkText": "打开（可省）",
 *         "images": ["/img/uploads/xxx.jpg"] } ] }
 *   memberIds 可省；和旧 memberId 同时存在时，成员按数组顺序合并去重。
 *
 * ⚠ 认不出人的条目**不瞎编**：署名用群名片 / QQ 号本身，和精华那边一个态度。
 */
import fs from 'node:fs';
import path from 'node:path';
import { salonMembers, type SalonMember, type SalonMemberStat } from './salon';
import { dayOf, paramOf, type Timeline } from './timelines';
import { imageDims, variantUrl, viewUrls } from './images';
import { memoryDayMemberIds, memoryTag, memoryTags } from './memory-stream-fields.mjs';

export interface MemoryStreamConfig {
  /** 地址里的那一段，也是数据目录名：`dreamlogic` → /dreamlogic/ */
  id: string;
  title: string;
  /** 页面地址，带首尾斜杠 */
  route: string;
  /** 左边挂哪条时间轴（留空 = 不挂） */
  timelineId: string;
  /**
   * 分块接口挂在哪个根地址下（默认就是 id）。
   *
   * 页面自己可以住在别处（铃忆的冰室日记住在 /huaya/01nikki/，那是大板块树里的一页），
   * 但分块接口不必跟着搬进树里 —— 那样要给 /[board]/[dir]/chunk/ 再开一条路由。
   * 所以接口统一走「一个根地址 + /chunk/<n>.json」：这一页的接口在 /01nikki/chunk/。
   */
  chunkId: string;
  /**
   * 数据从哪来：
   *   `days`（默认）—— src/data/memory/<id>/days/*.json，一条条手写 / 机器人投递；
   *   `notes`       —— 直接从站里的手记（src/content/notes）长出来，一块 = 一篇手记。
   * 后者是给铃忆的冰室日记用的：机器人往 content 里传一篇手记，这一页自动就多一块，
   * 不用再把正文抄进第二份数据（抄了就会不同步）。
   */
  source: 'days' | 'notes';
  /** source=notes：只要 subs 里有这一项的手记（和版块页收文章的规矩完全一样） */
  notesSub: string;
  /** source=notes：这些块署名给谁（成员名 / 群名片 / QQ 号都行，认不出就用原文） */
  author: string;
  /** 要不要在换日的时候插一行日期（一天一块的日记不用插，日期本来就写在每条上） */
  dayHeads: boolean;
  /**
   * 这一页的条目标签（编辑器里给的那几个词，比如「域主今天吃什么」的
   * 早餐 / 午餐 / 晚餐 / 夜宵 / 零食）。留空 = 这一页不用标签。
   */
  entryTags: string[];
}

export interface MemoryEntry {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM（可空） */
  time: string;
  /** 条目标签（早餐 / 午餐…，可空）。站点上就是成员名后面那个小圆角标签 */
  tag: string;
  /** 正文 */
  text: string;
  /** 评语（小字斜体，可空） */
  comment: string;
  /** 跳转链接（可空） */
  link: string;
  linkText: string;
  images: string[];
  memberIds: string[];
  /** 认出来的话是成员名，认不出来就是投递里写的那个名字 */
  rawName: string;
  sender: string;
}

interface DayFile {
  date?: string;
  entries?: {
    time?: string;
    tag?: string;
    qq?: string | number;
    name?: string;
    memberId?: string;
    memberIds?: string[];
    text?: string;
    comment?: string;
    link?: string;
    linkText?: string;
    images?: string[];
  }[];
}

const str = (v: unknown): string => String(v ?? '').trim();

/* ---------------------------------------------------------------- 认人 */

const ALIASES = (() => {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'tools', 'salon', 'aliases.json'), 'utf8'));
  } catch {
    return {};
  }
})();

/** QQ 号 → 站里的成员名 */
const QQ_NAME: Record<string, string> = (ALIASES?.qq ?? {}) as Record<string, string>;
const BY_ID = new Map<string, SalonMember>(salonMembers.map((m) => [m.id, m]));
const BY_NAME = new Map<string, SalonMember>(salonMembers.map((m) => [m.name, m]));
/** 马甲 → 成员：aliases.json 的 nick 那一区 + 成员自己身上的 aliases */
const BY_ALIAS = new Map<string, SalonMember>();
for (const m of salonMembers) {
  for (const a of m.aliases ?? []) if (a) BY_ALIAS.set(a, m);
}
for (const [nick, name] of Object.entries((ALIASES?.nick ?? {}) as Record<string, string>)) {
  const m = BY_NAME.get(name);
  if (m && nick) BY_ALIAS.set(nick, m);
}

/** 把群名片上的装饰洗掉（表情 / 不可见填充符），只留文字、字母、数字 */
const cleanName = (s: string): string => s.replace(/[^\p{Script=Han}\p{L}\p{N}]/gu, '');

function resolveMember(raw: string): SalonMember | undefined {
  const s = str(raw);
  if (!s) return undefined;
  const byQq = QQ_NAME[s];
  if (byQq && BY_NAME.get(byQq)) return BY_NAME.get(byQq);
  if (BY_NAME.has(s)) return BY_NAME.get(s);
  if (BY_ALIAS.has(s)) return BY_ALIAS.get(s);
  const cleaned = cleanName(s);
  if (cleaned) {
    if (BY_NAME.has(cleaned)) return BY_NAME.get(cleaned);
    if (BY_ALIAS.has(cleaned)) return BY_ALIAS.get(cleaned);
    /* 群名片后面常跟一串洗不掉的怪字符：已知名字是开头那一段就认它（至少 2 个字） */
    for (const [key, m] of [...BY_NAME, ...BY_ALIAS]) {
      if (key.length >= 2 && cleaned.startsWith(key)) return m;
    }
  }
  return undefined;
}

/* ---------------------------------------------------------------- 读盘 */

interface Loaded {
  config: MemoryStreamConfig;
  entries: MemoryEntry[];
}

const ROOT = path.join(process.cwd(), 'src', 'data', 'memory');
const CHUNK = 20;
/** 开发模式下连草稿一起收（和 utils/content.ts 一个规矩），正式构建不要草稿 */
const SHOW_DRAFTS = import.meta.env.DEV;
const DEV = import.meta.env.DEV;

let cache: Map<string, Loaded> | null = null;
let cacheAt = 0;
/*
 * 开发模式（编辑器里点「看效果」= `astro dev`）下，这套数据是拿 fs 直接读的，
 * **不在 Vite 的模块图里**：编辑器把新的一天写进 src/data/memory/<id>/days/ 之后，
 * dev 服务器一点都不知道，页面会一直用第一次读的那一份 —— 站长 2026-12-09 报的
 * 「录了新条目，本地预览怎么刷都看不见，非推流不可」就是这个。
 *
 * 所以 dev 下缓存只活 800ms：一次渲染里那几十次调用共用一份，下一次刷新就读到新的。
 * 正式构建（`astro build`）照旧——一页只读一次，构建完数据不会再变。
 */
const DEV_CACHE_MS = 800;
const cacheFresh = (): boolean => cache !== null && (!DEV || Date.now() - cacheAt < DEV_CACHE_MS);

function readDays(dir: string, streamId: string): MemoryEntry[] {
  const out: MemoryEntry[] = [];
  let files: string[] = [];
  try {
    files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
  } catch {
    /* 目录还没建（刚克隆 / 还没人投过）：不算错，这一页就是空的 */
  }
  for (const f of files) {
    let day: DayFile;
    try {
      day = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as DayFile;
    } catch {
      continue; /* 一天写坏了不该把整页弄没 */
    }
    /* 文件名就是日期时以文件名为准：写错里面的 date 也不会串到别的天 */
    const fromFile = f.replace(/\.json$/, '');
    const date = /^\d{4}-\d{2}-\d{2}$/.test(fromFile) ? fromFile : str(day.date);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const list = Array.isArray(day.entries) ? day.entries : [];
    list.forEach((e, i) => {
      const text = str(e?.text);
      const comment = str(e?.comment);
      const link = str(e?.link);
      const images = (Array.isArray(e?.images) ? e.images : []).map(str).filter(Boolean);
      if (!text && !link && !images.length) return;
      const qq = str(e?.qq);
      const sender = str(e?.name) || qq;
      const memberIds = memoryDayMemberIds(e).filter((id: string) => BY_ID.has(id));
      if (!memberIds.length) {
        const fallback = resolveMember(qq) || resolveMember(sender);
        if (fallback) memberIds.push(fallback.id);
      }
      out.push({
        id: `m${date.replace(/-/g, '')}-${i + 1}`,
        date,
        time: str(e?.time),
        tag: memoryTag(streamId, e?.tag),
        text,
        comment,
        link,
        linkText: str(e?.linkText),
        images,
        memberIds,
        rawName: BY_ID.get(memberIds[0])?.name ?? sender,
        sender,
      });
    });
  }
  return out;
}

/**
 * 从手记里长出来的记忆流（铃忆的冰室日记）。
 *
 * 为什么读文件而不走 astro:content：这一层是**同步**的（分块接口也要用），
 * 而 getCollection 是异步的；并且它只认 `astro:content` 这个虚拟模块，
 * 放在 utils 里会被 tools/ 那些脚本也间接拖进来。手记的 frontmatter 形状很固定
 * （机器人写的平铺键值对），按行读就够了，不为了几个字段引一个 YAML 解析器。
 */
function readNotes(sub: string, author: string): MemoryEntry[] {
  const dir = path.join(process.cwd(), 'src', 'content', 'notes');
  let files: string[] = [];
  try {
    files = fs.readdirSync(dir).filter((f) => f.endsWith('.md'));
  } catch {
    return [];
  }
  const member = resolveMember(author);
  const out: MemoryEntry[] = [];
  for (const f of files) {
    const fm = readNoteFrontmatter(path.join(dir, f));
    if (!fm) continue;
    if (fm.draft && !SHOW_DRAFTS) continue;
    if (!fm.subs.includes(sub)) continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fm.date)) continue;
    const slug = f.replace(/\.md$/, '');
    out.push({
      id: `n${slug}`,
      date: fm.date,
      /* 手记没有「几点」这件事，页面上的时间就只写日期 */
      time: '',
      tag: '',
      text: fm.title,
      comment: '',
      link: `/notes/${slug}/`,
      /* 没有 linkText = 正文那行字自己就是去手记的链接 */
      linkText: '',
      /*
        封面（站长 2026-12-08：「条目的正文部分加回封面图，可以鼠标移上去放大浏览、
        和点开大图浏览」）。手记的封面就是那天那张「群聊报告卡」，竖的，
        所以页面上给的是**缩略图**（见 memoryEntryHtml 的 thumb），
        移上去浮一张大的、点一下走灯箱看原图 —— 不是把它整张铺在流里。
      */
      images: fm.cover ? [fm.cover] : [],
      memberIds: member ? [member.id] : [],
      rawName: member ? member.name : author,
      sender: author,
    });
  }
  return out;
}

interface NoteFront {
  title: string;
  date: string;
  cover: string;
  draft: boolean;
  subs: string[];
}

function readNoteFrontmatter(file: string): NoteFront | null {
  let raw = '';
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch {
    return null;
  }
  const block = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/.exec(raw);
  if (!block) return null;
  const fm = block[1];
  const val = (key: string): string => {
    const m = new RegExp(`^${key}:[ \\t]*(.*)$`, 'm').exec(fm);
    return m ? m[1].trim().replace(/^['"]|['"]$/g, '') : '';
  };
  const subs = val('subs')
    .replace(/^\[|\]$/g, '')
    .split(',')
    .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
    .filter(Boolean);
  return {
    title: val('title'),
    date: val('date'),
    cover: val('cover'),
    draft: val('draft') === 'true',
    subs,
  };
}

function loadAll(): Map<string, Loaded> {
  if (cacheFresh()) return cache as Map<string, Loaded>;
  cache = new Map();
  cacheAt = Date.now();
  let dirs: string[] = [];
  try {
    dirs = fs.readdirSync(ROOT).filter((d) => {
      try {
        return fs.statSync(path.join(ROOT, d)).isDirectory();
      } catch {
        return false;
      }
    });
  } catch {
    return cache;
  }
  for (const dir of dirs) {
    const base = path.join(ROOT, dir);
    const cfgFile = path.join(base, 'stream.json');
    if (!fs.existsSync(cfgFile)) continue;
    let raw: Record<string, unknown> = {};
    try {
      raw = JSON.parse(fs.readFileSync(cfgFile, 'utf8')) as Record<string, unknown>;
    } catch {
      raw = {};
    }
    const id = str(raw.id) || dir;
    const source: 'days' | 'notes' = str(raw.source) === 'notes' ? 'notes' : 'days';
    const config: MemoryStreamConfig = {
      id,
      title: str(raw.title) || id,
      route: str(raw.route) || `/${id}/`,
      timelineId: str(raw.timelineId),
      chunkId: str(raw.chunkId) || id,
      source,
      notesSub: str(raw.notesSub),
      author: str(raw.author),
      /* 默认插日期头（和精华 / 圣经一样）；只有说明确关掉才不插 */
      dayHeads: raw.dayHeads !== false,
      entryTags: memoryTags(id, raw.entryTags),
    };
    /*
      从早到晚（`${date} ${time}` 升序，同刻按 id），和精华 / 圣经一条规则。
      ⚠ 时刻要**先补零**再比：手填的「7:35」直接按字符串比会排到「10:00」后面
      （'1' < '7'），同一天里顺序就反了 —— 站长的第一条美食记录就是 7:35。
    */
    const clockOf = (t: string): string => (t ? t.padStart(5, '0') : '00:00');
    const entries = (
      source === 'notes' ? readNotes(config.notesSub, config.author) : readDays(path.join(base, 'days'), id)
    )
      .sort(
        (a, b) =>
          `${a.date} ${clockOf(a.time)}`.localeCompare(`${b.date} ${clockOf(b.time)}`) ||
          a.id.localeCompare(b.id)
      );
    cache.set(id, { config, entries });
  }
  return cache;
}

/* ---------------------------------------------------------------- 对外 */

export function listMemoryStreams(): MemoryStreamConfig[] {
  return [...loadAll().values()].map((v) => v.config);
}

/** 只住在根地址上（`/<id>/`）的那些 —— `pages/[stream].astro` 只给它们建页面 */
export function rootMemoryStreams(): MemoryStreamConfig[] {
  return listMemoryStreams().filter((c) => c.route === `/${c.id}/`);
}

/**
 * 这个地址是不是某个记忆流页的家。
 *
 * 铃忆的冰室日记住在 `/huaya/01nikki/`（大板块树里的一页），
 * 由大板块那条路由在生成页面时来问一句「这一页要不要按记忆流渲染」。
 */
export function memoryStreamByRoute(url: string): MemoryStreamConfig | undefined {
  const want = url.endsWith('/') ? url : `${url}/`;
  return listMemoryStreams().find((c) => c.route === want);
}

export function memoryConfig(id: string): MemoryStreamConfig | undefined {
  return loadAll().get(id)?.config;
}

export function memoryEntries(id: string): MemoryEntry[] {
  return loadAll().get(id)?.entries ?? [];
}

/** 成员卡片（这块里有条目的那些人，顺序照成员表，条数从多到少） */
export function memoryMemberStats(id: string): SalonMemberStat[] {
  const count = new Map<string, number>();
  for (const e of memoryEntries(id)) for (const m of e.memberIds) count.set(m, (count.get(m) ?? 0) + 1);
  return salonMembers
    .filter((m) => count.has(m.id))
    .map((m) => ({ member: m, count: count.get(m.id) ?? 0 }))
    .sort((a, b) => b.count - a.count);
}

/** 每一条在时间轴上的位置（0~1） */
export function memoryParams(id: string, tl: Timeline): Map<string, number> {
  const out = new Map<string, number>();
  for (const e of memoryEntries(id)) out.set(e.id, paramOf(tl, dayOf(e.date)));
  return out;
}

export const memoryChunkCount = (id: string): number =>
  Math.max(1, Math.ceil(memoryEntries(id).length / CHUNK));

export const memoryLastChunk = (id: string): number => memoryChunkCount(id) - 1;

const esc = (s: unknown): string =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** 一条的标记：和精华 / 圣经长得一模一样，多了「跳转链接」和「图片」两样可选项 */
export function memoryEntryHtml(
  e: MemoryEntry,
  params: Map<string, number>,
  opts: { thumb?: boolean } = {}
): string {
  const people = e.memberIds.map((id) => BY_ID.get(id)).filter((m): m is SalonMember => !!m);
  const name = people.length ? people.map((p) => p.name).join('、') : e.rawName || e.sender || '（没署名）';
  const param = params.get(e.id);
  const out: string[] = [];

  out.push(
    `<article class="salon__item" id="${esc(e.id)}"` +
      (param === undefined ? '' : ` data-tl-param="${esc(param)}"`) +
      ` data-tl-date="${esc(e.date)}"` +
      ` data-members="${esc(e.memberIds.join(' '))}" data-kind="text">`
  );

  out.push('<div class="salon__who"><span class="salon__faces">');
  if (people.length) {
    for (const p of people) {
      out.push(`<span class="salon__face" title="${esc(p.name)}">`);
      out.push(
        p.avatar
          ? `<img class="salon__avatar" src="${esc(variantUrl(p.avatar, 400))}" alt="" loading="lazy" decoding="async">`
          : `<span class="salon__avatar salon__avatar--none" aria-hidden="true">${esc(p.name.slice(0, 1))}</span>`
      );
      out.push('</span>');
    }
  } else {
    out.push(
      `<span class="salon__face" title="${esc(e.rawName || e.sender)}">` +
        `<span class="salon__avatar salon__avatar--none" aria-hidden="true">${esc(
          (e.rawName || e.sender || '？').slice(0, 1)
        )}</span></span>`
    );
  }
  out.push('</span>');
  out.push(`<b class="salon__name">${esc(name)}</b>`);
  if (e.tag) out.push(`<span class="salon__badge">${esc(e.tag)}</span>`);
  out.push(
    `<time class="salon__time" datetime="${esc(`${e.date}T${e.time || '00:00'}`)}">${esc(e.date)}${
      e.time ? esc(` ${e.time}`) : ''
    }</time>`
  );
  out.push('</div>');

  /*
    图片。
    `thumb` 的那一种（铃忆的冰室日记）给的是**缩略图**：那天那张报告卡是竖的，
    整张铺进流里一条就占一屏，所以缩到 170px 宽摆在那儿；
    鼠标移上去由页面脚本浮一张大的（见 MemoryStreamPage 的 peek），点一下走灯箱看原图。
      · data-peek = 中等大小那一档（浮出来的预览用它，够清又不用下原图）
      · data-full / data-full-avif = 灯箱要的原图那一档（放大看字就靠它）
    不是 thumb 的照旧铺开（精华页那种聊天截图）。
  */
  for (const img of e.images) {
    const dims = imageDims(img);
    const full = viewUrls(img);
    const attrs =
      `<img class="salon__cover" src="${esc(variantUrl(img, opts.thumb ? 400 : 800))}"` +
      ` data-peek="${esc(variantUrl(img, 900))}"` +
      ` data-full="${esc(full.webp)}"` +
      (full.avif ? ` data-full-avif="${esc(full.avif)}"` : '') +
      /* 缩略图那一种的框由样式给死（裁成 4:5），写宽高只会把它拉变形 */
      (dims && !opts.thumb ? ` width="${dims.w}" height="${dims.h}"` : '') +
      ` alt="" loading="lazy" decoding="async">`;
    out.push(`<p class="salon__pic${opts.thumb ? ' salon__pic--thumb' : ''}">${attrs}</p>`);
  }
  /*
    正文那一段。
    给了 link、又没给 linkText 的时候，**这段字自己就是去那边的链接**
    （铃忆的冰室日记：一块 = 一篇手记，那块的字就是手记标题，点进去读全文）；
    这不是新加的说明文字，就是这一条自己的正文换了个可点的样子。
  */
  if (e.text) {
    const body =
      e.link && !e.linkText
        ? `<a class="salon__to" href="${esc(e.link)}">${esc(e.text)}</a>`
        : esc(e.text);
    out.push(`<blockquote class="salon__text">${body}</blockquote>`);
  }
  if (e.comment) out.push(`<p class="salon__comment">${esc(e.comment)}</p>`);
  if (e.link && e.linkText) {
    out.push(`<a class="salon__go" href="${esc(e.link)}">${esc(e.linkText)}</a>`);
  }

  out.push('</article>');
  return out.join('');
}

/** 日期头（换了一天就插一个；跨簇才不漏不重）。一天一块的那种页面不插（dayHeads: false） */
function headsOf(entries: MemoryEntry[], i: number, on: boolean): string {
  if (!on) return '';
  const e = entries[i];
  const prev = i > 0 ? entries[i - 1] : undefined;
  if (prev && prev.date === e.date) return '';
  return `<h3 class="salon__date">${esc(e.date)}</h3>`;
}

export function memoryRangeHtml(id: string, from: number, to: number, params: Map<string, number>): string {
  const entries = memoryEntries(id);
  const cfg = loadAll().get(id)?.config;
  const heads = cfg?.dayHeads !== false;
  /* 从手记长出来的那种：图片是「那天的封面」，给缩略图（见 memoryEntryHtml 里那段说明） */
  const opts = { thumb: cfg?.source === 'notes' };
  const out: string[] = [];
  for (let i = Math.max(0, from); i < Math.min(entries.length, to); i += 1) {
    out.push(headsOf(entries, i, heads));
    out.push(memoryEntryHtml(entries[i], params, opts));
  }
  return out.join('');
}

export function memoryChunkHtml(id: string, n: number, params: Map<string, number>): string {
  const from = Math.max(0, Math.min(memoryEntries(id).length, n * CHUNK));
  return memoryRangeHtml(id, from, from + CHUNK, params);
}

/** 嵌进页面的索引表：[id, 轴上的位置, 簇号] */
export function memoryIndexJson(id: string, params: Map<string, number>): string {
  return JSON.stringify(
    memoryEntries(id).map((e, i) => [e.id, params.get(e.id) ?? 0, Math.floor(i / CHUNK)])
  );
}
