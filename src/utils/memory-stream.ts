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
 *         "text": "正文", "comment": "评语（可省）",
 *         "link": "/notes/xxx/", "linkText": "打开（可省）",
 *         "images": ["/img/uploads/xxx.jpg"] } ] }
 *
 * ⚠ 认不出人的条目**不瞎编**：署名用群名片 / QQ 号本身，和精华那边一个态度。
 */
import fs from 'node:fs';
import path from 'node:path';
import { salonMembers, type SalonMember, type SalonMemberStat } from './salon';
import { dayOf, paramOf, type Timeline } from './timelines';
import { variantUrl } from './images';

export interface MemoryStreamConfig {
  /** 地址里的那一段，也是数据目录名：`dreamlogic` → /dreamlogic/ */
  id: string;
  title: string;
  /** 页面地址，带首尾斜杠 */
  route: string;
  /** 左边挂哪条时间轴（留空 = 不挂） */
  timelineId: string;
}

export interface MemoryEntry {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM（可空） */
  time: string;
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
    qq?: string | number;
    name?: string;
    memberId?: string;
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

let cache: Map<string, Loaded> | null = null;

function readDays(dir: string): MemoryEntry[] {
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
      const member =
        (e?.memberId && BY_ID.get(str(e.memberId))) || resolveMember(qq) || resolveMember(sender);
      out.push({
        id: `m${date.replace(/-/g, '')}-${i + 1}`,
        date,
        time: str(e?.time),
        text,
        comment,
        link,
        linkText: str(e?.linkText),
        images,
        memberIds: member ? [member.id] : [],
        rawName: member ? member.name : sender || qq,
        sender,
      });
    });
  }
  return out;
}

function loadAll(): Map<string, Loaded> {
  if (cache) return cache;
  cache = new Map();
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
    const config: MemoryStreamConfig = {
      id,
      title: str(raw.title) || id,
      route: str(raw.route) || `/${id}/`,
      timelineId: str(raw.timelineId),
    };
    const entries = readDays(path.join(base, 'days'))
      /* 和精华 / 圣经一条规则：从早到晚（`${date} ${time}` 升序，同刻按 id） */
      .sort(
        (a, b) =>
          `${a.date} ${a.time || '00:00'}`.localeCompare(`${b.date} ${b.time || '00:00'}`) ||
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
export function memoryEntryHtml(e: MemoryEntry, params: Map<string, number>): string {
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
  out.push(
    `<time class="salon__time" datetime="${esc(`${e.date}T${e.time || '00:00'}`)}">${esc(e.date)}${
      e.time ? esc(` ${e.time}`) : ''
    }</time>`
  );
  out.push('</div>');

  for (const img of e.images) {
    out.push(`<p class="salon__pic"><img src="${esc(variantUrl(img, 800))}" alt="" loading="lazy" decoding="async"></p>`);
  }
  if (e.text) out.push(`<blockquote class="salon__text">${esc(e.text)}</blockquote>`);
  if (e.comment) out.push(`<p class="salon__comment">${esc(e.comment)}</p>`);
  if (e.link) {
    out.push(
      `<a class="salon__go" href="${esc(e.link)}">${esc(e.linkText || '打开')}</a>`
    );
  }

  out.push('</article>');
  return out.join('');
}

/** 日期头（换了一天就插一个；跨簇才不漏不重） */
function headsOf(entries: MemoryEntry[], i: number): string {
  const e = entries[i];
  const prev = i > 0 ? entries[i - 1] : undefined;
  if (prev && prev.date === e.date) return '';
  return `<h3 class="salon__date">${esc(e.date)}</h3>`;
}

export function memoryRangeHtml(id: string, from: number, to: number, params: Map<string, number>): string {
  const entries = memoryEntries(id);
  const out: string[] = [];
  for (let i = Math.max(0, from); i < Math.min(entries.length, to); i += 1) {
    out.push(headsOf(entries, i));
    out.push(memoryEntryHtml(entries[i], params));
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
