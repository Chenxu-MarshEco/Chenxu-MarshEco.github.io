/* ============================================================
   本地内容编辑器 · 前端逻辑
   ------------------------------------------------------------
   · 零依赖：marked 从 /vendor/marked.js 动态加载，装没装都能用
   · 三栏：文档列表 / 表单 + Markdown 正文 / 实时预览
   · 草稿自动存 localStorage，关页面也不怕
   ============================================================ */

const $ = (id) => document.getElementById(id);

const els = {
  brandTitle: $('brand-title'),
  brandSub: $('brand-sub'),
  statusPill: $('status-pill'),
  btnPreview: $('btn-preview'),
  btnTheme: $('btn-theme'),
  themeLabel: $('theme-label'),
  btnSave: $('btn-save'),
  btnPull: $('btn-pull'),

  typeTabs: $('type-tabs'),
  search: $('search'),
  doclist: $('doclist'),
  btnNew: $('btn-new'),

  filename: $('filename'),
  editMeta: $('edit-meta'),
  form: $('form'),

  title: $('f-title'),
  date: $('f-date'),
  time: $('f-time'),
  updatedDate: $('f-updated-date'),
  updatedTime: $('f-updated-time'),
  week: $('f-week'),
  mood: $('f-mood'),
  tagsBox: $('tags-box'),
  tagsInput: $('f-tags-input'),
  subsBox: $('subs-box'),
  picsBox: $('pics-box'),
  summary: $('f-summary'),
  cover: $('f-cover'),
  coverImg: $('cover-img'),
  coverEmpty: $('cover-empty'),
  btnCoverUpload: $('btn-cover-upload'),
  btnCoverClear: $('btn-cover-clear'),
  coverFile: $('cover-file'),
  pinned: $('f-pinned'),
  draft: $('f-draft'),
  // 「认领这一天」：勾上 → 首页涣源溪水钟上那一天可点（见 utils/day-pages.ts）
  calendar: $('f-calendar'),

  toolbar: $('toolbar'),
  body: $('f-body'),
  bodyCount: $('body-count'),

  preview: $('preview'),
  previewNote: $('preview-note'),

  imgModal: $('img-modal'),
  modalPick: $('modal-pick'),
  modalFile: $('modal-file'),
  modalUploadHint: $('modal-upload-hint'),
  modalUrl: $('modal-url'),
  modalAlt: $('modal-alt'),
  modalInsert: $('modal-insert'),

  btnBoards: $('btn-boards'),
  boardsModal: $('boards-modal'),
  boardsEditor: $('boards-editor'),
  boardsSave: $('boards-save'),

  btnTimelines: $('btn-timelines'),
  tlModal: $('tl-modal'),
  tlEditor: $('tl-editor'),
  tlSave: $('tl-save'),

  btnNavs: $('btn-navs'),
  navsModal: $('navs-modal'),
  navsEditor: $('navs-editor'),
  navsSave: $('navs-save'),

  btnPages: $('btn-pages'),
  pagesModal: $('pages-modal'),
  pagesTitle: $('pages-title'),
  pwSearch: $('pw-search'),
  pwList: $('pw-list'),
  pwSolo: $('pw-standalone'),
  pwFields: $('pw-fields'),
  pwKids: $('pw-kids'),
  pwAddKid: $('pw-addkid'),
  pwContentNote: $('pw-content-note'),
  pwUrl: $('pw-url'),
  pwFrame: $('pw-frame'),
  pwRebuild: $('pw-rebuild'),
  pwOpen: $('pw-open'),
  pwStatus: $('pw-status'),
  pwAddLink: $('pw-addlink'),
  pageEditor: $('page-editor'),
  pageSave: $('page-save'),
  pwCopyUrl: $('pw-copy-url'),
  /*
    「页面」工作台里可以整块搬去独立页面工作台的节点。
    少一个这里就会是 null，initStudioAnchors 会跳过它 —— 于是搬不过去，
    独立页面面板中间就空着（踩过一次）。
  */
  pwEditCol: $('pw-edit-col'),
  pwScroll: $('pw-scroll'),
  pwPalette: $('pw-palette'),
  pwPreviewCol: $('pw-preview-col'),
  pwContentBlock: $('pw-content-block'),
  pwKidsBlock: $('pw-kids-block'),
  pwPreviewHead: $('pw-preview-head'),
  pwFrameWrap: $('pw-frame-wrap'),
  pwActions: $('pw-actions'),

  /*
    独立页面工作台：中间栏和右栏是空的，控件靠 mountStudioHost()
    从「页面」工作台整块搬过来（见那边的注释）。
  */
  soloModal: $('solo-modal'),
  tplModal: $('tpl-modal'),
  tplList: $('tpl-list'),
  tplHint: $('tpl-hint'),
  soloTitle: $('solo-title'),
  soloCount: $('solo-count'),
  soloSearch: $('solo-search'),
  soloNewName: $('solo-newname'),
  soloAdd: $('solo-add'),
  soloList: $('solo-list'),
  soloEditCol: $('solo-edit-col'),
  soloScroll: $('solo-scroll'),
  soloPalette: $('solo-palette'),
  soloPreviewCol: $('solo-preview-col'),
  soloPanel: document.querySelector('#solo-modal .modal__panel'),

  btnHub: $('btn-hub'),
  hubMenu: $('hub-menu'),
  hubMenuList: $('hub-menu-list'),

  btnMusic: $('btn-music'),
  musicModal: $('music-modal'),
  musicSearch: $('music-search'),
  musicPages: $('music-pages'),
  musicCurrent: $('music-current'),
  musicUpload: $('music-upload'),
  musicFile: $('music-file'),
  musicTrackList: $('music-tracklist'),
  musicLibToggle: $('music-lib-toggle'),
  musicLib: $('music-lib'),
  musicPlayer: $('music-player'),
  musicStatus: $('music-status'),
  musicSave: $('music-save'),
  musicLog: $('music-log'),

  btnLayout: $('btn-layout'),
  layoutModal: $('layout-modal'),
  layoutFrame: $('layout-frame'),
  layoutPick: $('layout-pick'),
  layoutPage: $('layout-page'),
  layoutSample: $('layout-sample'),
  layoutSampleWrap: $('layout-sample-wrap'),
  layoutReset: $('layout-reset'),
  layoutResetAll: $('layout-resetall'),
  layoutSave: $('layout-save'),
  layoutNum: $('layout-num'),
  lnX: $('ln-x'),
  lnY: $('ln-y'),
  lnW: $('ln-w'),
  lnH: $('ln-h'),
  lnS: $('ln-s'),

  /*
    首页卡片（src/data/home-widgets.json）：**一个面板管全部**（2026-11-17 合并）。
    以前是「日历 / 冰室冰山 / 黎语堂」三个独立面板，站长说重复冗余，
    现在合成一个「首页卡片」，里面一条卡片选择条，一次画一张卡的表单。
    关于我（页头小圆片 + /about-me/ 正文）不是首页卡，仍然是独立面板。
  */
  homeModal: $('home-modal'),
  homeEditor: $('home-editor'),
  homeSave: $('home-save'),

  aboutModal: $('about-modal'),
  aboutEditor: $('about-editor'),
  aboutSave: $('about-save'),

  /* 曼沫砾总线（src/data/announcements.json）：公告栏的两个面板内容都在这一份里 */
  announceModal: $('announce-modal'),
  annEditor: $('ann-editor'),
  annSave: $('ann-save'),

  /* 站点文案（src/data/site-copy.json）：那些介绍 / 说明句，一格一句 */
  copyModal: $('copy-modal'),
  copyEditor: $('copy-editor'),
  copySave: $('copy-save'),

  /* 共享编辑器（2026-10-12）：协作 + 版本（版本只有站长看得见） */
  collabModal: $('collab-modal'),
  collabEditor: $('collab-editor'),
  versionsModal: $('versions-modal'),
  versionsEditor: $('versions-editor'),
  btnActivity: $('btn-activity'),
  btnPublish: $('btn-publish'),
  activityDot: $('activity-dot'),

  btnLiyutang: $('btn-liyutang'),

  /* 冰山图（src/data/iceberg.json）：分类 / 标签 / 层级 / 条目 */
  icechartModal: $('icechart-modal'),
  iceEditor: $('ice-editor'),
  iceSave: $('ice-save'),

  /* 冰室精华（src/data/salon.json）：精华 / 成员两个面板共用一份 salonDraft */
  essencesModal: $('essences-modal'),
  essEditor: $('ess-editor'),
  essSave: $('ess-save'),

  membersModal: $('members-modal'),
  memEditor: $('mem-editor'),
  memSave: $('mem-save'),

  /* 记忆流（src/data/memory/<id>/）：左边时间轴 / 中间一条一块 / 右边成员 的那一类页面 */
  memoryModal: $('memory-modal'),
  memoryEditor: $('memory-editor'),

  toast: $('toast'),
};

const TYPE_LABEL = { posts: '文章', notes: '手记' };
const DRAFT_PREFIX = 'local-editor:draft:';
const THEME_KEY = 'local-editor:theme';
const PREVIEW_KEY = 'local-editor:preview';
const THEME_ORDER = ['auto', 'light', 'dark'];

const state = {
  type: 'posts',
  site: { title: '本地内容编辑器', author: '', tagline: '' },
  items: { posts: [], notes: [] },
  search: '',
  current: null, // { file, frontmatter, body }
  tags: [],
  /** 这篇所属的子版块 id 列表，勾选框里选出来的 */
  subs: [],
  /** 可选子版块全集，从 /api/boards 拉一次缓存起来 */
  allSubs: [],
  dirty: false,
  saving: false,
  /** 远端同步：最后一次读到的本地 git 状态（见 refreshPullBadge），没读到就是 null */
  git: null,
  pulling: false,
  marked: null,
  markedFailed: false,
  themeMode: 'auto',
  previewOn: true,
  /*
    共享编辑器（2026-10-12）：
      · collab   这台机器是谁（/api/collab/me 读回来的那一份），没读到就是 null；
      · activity 最近一次读到的推流动态（/api/git/activity）；
      · seenHead 上一条"我看过的"提交号 —— 比它新的都算"还没看过"，用来点亮角标。
        存在 localStorage 里，所以刷新页面不会把没看过的提示又当成看过了。
  */
  collab: null,
  activity: null,
  seenHead: '',
  /** 「上一条我看过的动态」的时间（毫秒），见 readSeenAt / writeSeenAt */
  seenAt: 0,
  /** 上一次为哪条动态弹过提示条（免得每分钟弹一遍同样的话） */
  lastToastSha: '',
  /** 每分钟看一次远端的定时器 */
  collabTimer: null,
  /** 「拉到新代码了、该重启编辑器」这句提醒只说一次 */
  editorStaleTold: false,
  publishing: false,
  rollingBack: false,
  /**
   * 每个数据面板手上那份数据的指纹（rev）：
   * 打开面板时从接口带回来，保存时原样送回去 —— 对不上就是"别人在你编辑期间改过了"（409）。
   * 键是面板名（iceberg / boards / salon …），见 panelRevKey()。
   */
  revs: {},
};

/* ---------------------------------------------------------------
   通用小工具
   --------------------------------------------------------------- */

function formatToday() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** "2026-09-14 20:30" -> { date: '2026-09-14', time: '20:30' } */
function splitDateTime(value) {
  const s = String(value ?? '').trim();
  const m = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}))?/.exec(s);
  if (!m) return { date: '', time: '' };
  const time = m[2] === '00:00' ? '' : m[2] || '';
  return { date: m[1], time };
}

function joinDateTime(date, time) {
  const d = String(date ?? '').trim();
  const t = String(time ?? '').trim();
  if (!d) return '';
  return t ? `${d} ${t}` : d;
}

function todayDraftFrontmatter() {
  return {
    title: '',
    date: formatToday(),
    updated: '',
    summary: '',
    tags: [],
    cover: '',
    draft: false,
    pinned: 0,
    week: '',
    mood: '',
  };
}

function toast(message, isError = false) {
  els.toast.textContent = message;
  els.toast.classList.toggle('is-error', Boolean(isError));
  els.toast.hidden = false;
  // 触发过渡
  requestAnimationFrame(() => els.toast.classList.add('is-on'));
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => {
    els.toast.classList.remove('is-on');
    clearTimeout(toast._hide);
    toast._hide = setTimeout(() => {
      els.toast.hidden = true;
    }, 220);
  }, 2200);
}

function statusPill(text, kind) {
  if (!text) {
    els.statusPill.hidden = true;
    els.statusPill.textContent = '';
    return;
  }
  els.statusPill.hidden = false;
  els.statusPill.textContent = text;
  els.statusPill.classList.toggle('pill--warn', kind === 'warn');
}

/* ---------------------------------------------------------------
   HTTP
   --------------------------------------------------------------- */

async function api(path, options) {
  const res = await fetch(path, options);
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text.slice(0, 300) };
    }
  }
  if (!res.ok) {
    const err = new Error((data && data.error) || `请求失败（HTTP ${res.status}）`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

const apiGet = (path) => api(path, { headers: { Accept: 'application/json' } });
const apiPost = (path, payload) =>
  api(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload ?? {}),
  });

/* ---------------------------------------------------------------
   主题
   --------------------------------------------------------------- */

function applyTheme() {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const resolved = state.themeMode === 'auto' ? (prefersDark ? 'dark' : 'light') : state.themeMode;
  document.documentElement.dataset.theme = resolved;
  document.documentElement.dataset.mode = state.themeMode;
  els.themeLabel.textContent =
    state.themeMode === 'auto' ? '自动' : state.themeMode === 'dark' ? '深色' : '浅色';
}

function initTheme() {
  let saved = 'auto';
  try {
    saved = localStorage.getItem(THEME_KEY) || 'auto';
  } catch {
    saved = 'auto';
  }
  state.themeMode = THEME_ORDER.includes(saved) ? saved : 'auto';
  applyTheme();
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const onChange = () => {
    if (state.themeMode === 'auto') applyTheme();
  };
  if (mq.addEventListener) mq.addEventListener('change', onChange);
  else if (mq.addListener) mq.addListener(onChange);
}

function cycleTheme() {
  const i = THEME_ORDER.indexOf(state.themeMode);
  state.themeMode = THEME_ORDER[(i + 1) % THEME_ORDER.length];
  try {
    localStorage.setItem(THEME_KEY, state.themeMode);
  } catch {
    /* 忽略隐私模式下的写入失败 */
  }
  applyTheme();
}

/* ---------------------------------------------------------------
   marked（可选依赖）
   --------------------------------------------------------------- */

async function loadMarked() {
  try {
    const mod = await import('/vendor/marked.js');
    const m = mod && (mod.marked || mod.default || mod);
    if (!m || typeof m.parse !== 'function') throw new Error('marked 导出格式无法识别');
    state.marked = m;
    state.markedFailed = false;
    els.previewNote.textContent = '';
    els.previewNote.classList.remove('is-warn');
  } catch {
    state.marked = null;
    state.markedFailed = true;
    els.previewNote.textContent = '未安装 marked，预览不可用';
    els.previewNote.classList.add('is-warn');
  }
  renderPreview();
}

/** 极简 HTML 清洗：本地工具也顺手挡一下脚本执行 */
function sanitizeHtml(html) {
  const doc = new DOMParser().parseFromString(`<div id="__root__">${html}</div>`, 'text/html');
  const root = doc.getElementById('__root__');
  if (!root) return '';
  root.querySelectorAll('script,style,iframe,object,embed,link,meta,form,base').forEach((n) => n.remove());
  root.querySelectorAll('*').forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const value = attr.value.trim();
      if (name.startsWith('on')) {
        el.removeAttribute(attr.name);
      } else if (
        (name === 'href' || name === 'src' || name === 'xlink:href') &&
        /^\s*(javascript|vbscript|data:text\/html)/i.test(value)
      ) {
        el.removeAttribute(attr.name);
      }
    }
    if (el.tagName === 'A') {
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener noreferrer');
    }
  });
  return root.innerHTML;
}

let previewTimer = null;
// 上次渲染用的正文内容。用它挡掉重复渲染 —— 预览是整棵 DOM 替换，
// 白跑一次就会让预览的滚动位置归零、里面的图片重新加载，
// 表现出来就是"写到一半右边跳回顶部"。
let previewLastMd = null;

function schedulePreview() {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(renderPreview, 200);
}

/** 找出真正在滚动的祖先元素，用来在重绘前后保住滚动位置 */
function scrollParent(el) {
  let node = el;
  while (node && node !== document.body) {
    const s = getComputedStyle(node);
    if (/(auto|scroll)/.test(s.overflowY) && node.scrollHeight > node.clientHeight) return node;
    node = node.parentElement;
  }
  return null;
}

function renderPreview() {
  clearTimeout(previewTimer);
  const md = els.body.value;

  // 内容没变直接返回。切换文档、改标题、切栏目都会触发预览，
  // 那些情况下正文其实一个字都没动，没必要整棵重建。
  if (md === previewLastMd) return;

  if (!state.marked) {
    // 注意：这里不写 previewLastMd。marked 是异步加载的，
    // 早先写成"先记缓存再判断"，结果第一次渲染出的是占位符、
    // 缓存却记成已渲染，等 marked 就绪后重绘被跳过，占位符就留在那儿了。
    els.preview.innerHTML =
      '<div class="preview__placeholder">未安装 marked，预览不可用。<br />' +
      '正文照样能编辑和保存，等装好 marked（<code>pnpm add -D marked</code>）刷新一下就会出现预览。</div>';
    return;
  }
  if (!md.trim()) {
    els.preview.innerHTML = '<div class="preview__placeholder">还没有正文，右边会随着输入实时渲染。</div>';
    previewLastMd = md;
    return;
  }
  try {
    const html = state.marked.parse(md, { gfm: true, breaks: false });
    // 记住滚动位置，替换完再放回去
    const scroller = scrollParent(els.preview);
    const top = scroller ? scroller.scrollTop : 0;
    els.preview.innerHTML = `<article class="prose">${sanitizeHtml(html)}</article>`;
    if (scroller) scroller.scrollTop = top;
    previewLastMd = md;
  } catch (err) {
    els.preview.innerHTML = `<div class="preview__placeholder">Markdown 渲染失败：${String(
      err && err.message ? err.message : err
    )}</div>`;
  }
}

/* ---------------------------------------------------------------
   草稿（localStorage）
   --------------------------------------------------------------- */

function draftKey(type, file) {
  return `${DRAFT_PREFIX}${type}:${file || 'untitled'}`;
}

function readDraft(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeDraft() {
  if (!state.current || !state.dirty) return;
  const key = draftKey(state.type, state.current.file);
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ at: Date.now(), frontmatter: collectForm(), body: els.body.value })
    );
  } catch {
    /* 存储满了就算了，不影响编辑 */
  }
}

function clearDraft(type, file) {
  try {
    localStorage.removeItem(draftKey(type, file));
  } catch {
    /* 忽略 */
  }
}

let draftTimer = null;
function scheduleDraftSave() {
  clearTimeout(draftTimer);
  draftTimer = setTimeout(writeDraft, 500);
}

/* ---------------------------------------------------------------
   列表
   --------------------------------------------------------------- */

async function refreshList(type) {
  try {
    const items = await apiGet(`/api/list?type=${encodeURIComponent(type)}`);
    state.items[type] = Array.isArray(items) ? items : [];
    if (state.type === type) renderList();
  } catch (err) {
    state.items[type] = state.items[type] || [];
    toast(`读取列表失败：${err.message}`, true);
    if (state.type === type) renderList();
  }
}

function filteredItems() {
  const all = state.items[state.type] || [];
  const q = state.search.trim().toLowerCase();
  if (!q) return all;
  return all.filter((item) => {
    if (String(item.title || '').toLowerCase().includes(q)) return true;
    return (item.tags || []).some((t) => String(t).toLowerCase().includes(q));
  });
}

// 上次列表渲染的"指纹"（栏目 + 搜索词 + 文件清单 + 当前选中项）。
// 搜索框每敲一个字都会走到 renderList，而它是整表重建 —— 文档一多
// 就会明显卡顿。指纹没变就直接跳过。
let listLastKey = null;

function renderList() {
  const items = filteredItems();
  const currentFile = state.current ? state.current.file : '';
  const key =
    state.type + '|' + state.search + '|' + currentFile + '|' +
    items.map((i) => i.file + ':' + (i.title || '')).join(',');
  if (key === listLastKey) return;
  listLastKey = key;

  els.doclist.textContent = '';

  if (!items.length) {
    const li = document.createElement('li');
    li.className = 'doclist__empty';
    li.textContent =
      (state.items[state.type] || []).length === 0
        ? `还没有${TYPE_LABEL[state.type]}。点下面的「＋ 新建」写第一篇。`
        : '没有匹配的结果。';
    els.doclist.appendChild(li);
    return;
  }

  for (const item of items) {
    const li = document.createElement('li');
    li.className = 'doc';
    li.dataset.file = item.file;
    if (currentFile && item.file === currentFile) li.classList.add('is-active');

    const title = document.createElement('div');
    title.className = 'doc__title';
    title.textContent = item.title || item.slug || item.file;
    title.title = item.title || item.file;
    li.appendChild(title);

    const meta = document.createElement('div');
    meta.className = 'doc__meta';

    const date = document.createElement('span');
    date.textContent = item.date || '';
    meta.appendChild(date);

    if (item.draft) {
      const badge = document.createElement('span');
      badge.className = 'badge-draft';
      badge.textContent = '草稿';
      meta.appendChild(badge);
    }

    if (item.tags && item.tags.length) {
      const tags = document.createElement('div');
      tags.className = 'doc__tags';
      for (const t of item.tags.slice(0, 3)) {
        const tag = document.createElement('span');
        tag.className = 'doc__tag';
        tag.textContent = t;
        tags.appendChild(tag);
      }
      if (item.tags.length > 3) {
        const more = document.createElement('span');
        more.className = 'doc__tag';
        more.textContent = `+${item.tags.length - 3}`;
        tags.appendChild(more);
      }
      meta.appendChild(tags);
    }

    li.appendChild(meta);

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'doc__del';
    del.title = '删除这篇';
    del.setAttribute('aria-label', `删除 ${item.title || item.file}`);
    del.textContent = '✕';
    del.addEventListener('click', (ev) => {
      ev.stopPropagation();
      deleteItem(item);
    });
    li.appendChild(del);

    li.addEventListener('click', () => openItem(item.file, { askRestore: true }));
    els.doclist.appendChild(li);
  }
}

/* ---------------------------------------------------------------
   编辑器状态
   --------------------------------------------------------------- */

function startNew({ focus = true } = {}) {
  state.current = { file: '', frontmatter: todayDraftFrontmatter(), body: '', rev: '' };
  state.tags = [];
  state.subs = [];
  fillForm(state.current.frontmatter, '');
  setDirty(false);
  renderList();
  renderMeta();
  renderPreview();
  schedulePreview();
  if (focus) els.title.focus();
}

async function openItem(file, { askRestore = true } = {}) {
  if (!file) return;
  if (state.dirty && !confirm('当前这篇还有未保存的修改（已暂存为草稿）。确定要切换吗？')) return;

  let data;
  try {
    data = await apiGet(`/api/item?type=${encodeURIComponent(state.type)}&file=${encodeURIComponent(file)}`);
  } catch (err) {
    toast(`打开失败：${err.message}`, true);
    return;
  }

  state.current = {
    file: data.file || file,
    frontmatter: data.frontmatter || {},
    body: data.body || '',
    // 读进来时磁盘上那一份的指纹：保存时原样带回，服务端拿它比对比
    // 「这期间别处有没有改过同一个文件」（理由见 server.mjs 的 revOf）
    rev: data.rev || '',
  };
  fillForm(state.current.frontmatter, state.current.body);
  setDirty(false);
  renderList();
  renderPreview();

  const draft = readDraft(draftKey(state.type, state.current.file));
  let pending = null;
  if (draft && draft.frontmatter) {
    const diskBody = state.current.body || '';
    const draftBody = typeof draft.body === 'string' ? draft.body : '';
    const same =
      draftBody === diskBody &&
      JSON.stringify(draft.frontmatter) === JSON.stringify(state.current.frontmatter);
    if (!same) {
      const when = draft.at ? new Date(draft.at).toLocaleString() : '此前';
      const label = state.current.frontmatter.title || file;
      if (askRestore) {
        const yes = confirm(
          `发现「${label}」在 ${when} 有未保存的草稿，要恢复吗？\n` +
            `（选「取消」则保留磁盘上的内容，草稿仍然留在浏览器里）`
        );
        if (yes) {
          restoreDraft(draft);
          return;
        }
      }
      pending = draft;
    }
  }
  renderMeta(pending);
}

function restoreDraft(draft) {
  fillForm(draft.frontmatter || {}, typeof draft.body === 'string' ? draft.body : '');
  setDirty(true);
  renderMeta(draft);
  toast('已恢复未保存的草稿');
}

function renderMeta(draft) {
  els.editMeta.textContent = '';
  if (!draft) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn btn--sm';
  btn.textContent = '恢复草稿';
  btn.title = '把 localStorage 里暂存的内容填回表单';
  btn.addEventListener('click', () => restoreDraft(draft));
  els.editMeta.append('有未保存的草稿 ', btn);
}

function fillForm(fm, body) {
  const f = fm || {};
  state.tags = Array.isArray(f.tags) ? f.tags.map((t) => String(t)).filter(Boolean) : [];

  els.title.value = f.title || '';

  const d = splitDateTime(f.date);
  els.date.value = d.date || '';
  els.time.value = d.time || '';

  const u = splitDateTime(f.updated);
  els.updatedDate.value = u.date || '';
  els.updatedTime.value = u.time || '';

  els.week.value = f.week || '';
  els.mood.value = f.mood || '';
  els.summary.value = f.summary || '';
  els.cover.value = f.cover || '';
  els.draft.checked = Boolean(f.draft);
  els.calendar.checked = Boolean(f.calendar);
  els.pinned.value = Number.isFinite(Number(f.pinned)) ? Number(f.pinned) : 0;

  els.body.value = typeof body === 'string' ? body : '';
  els.tagsInput.value = '';

  state.subs = Array.isArray(f.subs) ? f.subs.slice() : [];

  renderChips();
  renderSubPicker();
  updateCoverPreview();
  updateBodyCount();
  renderPics(true);
  renderFilename();
  updateDocTitle();
}

function collectForm() {
  const fm = {
    title: els.title.value.trim(),
    date: joinDateTime(els.date.value, els.time.value),
    tags: state.tags.slice(),
    draft: els.draft.checked,
  };
  /*
    认领这一天：**勾了才写** calendar: true（schema 里默认 false）。
    不写这一行 = 没认领 —— 首页日历上那一天照旧不可点。
  */
  if (els.calendar.checked) fm.calendar = true;
  // 封面图文章和手记都支持（content.config.ts 里两边都有 cover 字段）
  fm.cover = els.cover.value.trim();
  if (state.type === 'posts') {
    fm.summary = els.summary.value.trim();
    fm.pinned = Number.isFinite(Number(els.pinned.value)) ? Number(els.pinned.value) : 0;
    const updated = joinDateTime(els.updatedDate.value, els.updatedTime.value);
    if (updated) fm.updated = updated;
  } else {
    fm.week = els.week.value.trim();
    fm.mood = els.mood.value.trim();
  }
  // 所属子版块，两种栏目都支持。空数组不写进 frontmatter，
  // 免得每篇都挂一个没用的 subs: []
  if (state.subs.length) fm.subs = state.subs.slice();
  return fm;
}

function renderFilename() {
  const file = state.current ? state.current.file : '';
  if (file) {
    els.filename.textContent = file;
    els.filename.classList.remove('is-new');
  } else {
    els.filename.textContent = '新文件（保存时按标题自动命名）';
    els.filename.classList.add('is-new');
  }
}

/* ---------------------------------------------------------------
   正文图片：一张一张列出来（2026-10-06）

   用户原话：
     「文章和手记应当支持传入多张图片 且可以选择图片所在位置」

   正文里的图就是标准 Markdown 的 `![说明](地址)`，版式写在 **title** 里：
     `![说明](/img/x.jpg "半宽居右")`
   页面那边按 title 属性选样式（global.css 里 `.prose img[title='半宽居右']` 那几条）——
   正文本身还是干净的标准 Markdown，别的工具打开也不会坏。

   这一块做三件事：
     · 列出来（缩略图 + 版式下拉 + 说明输入）；
     · 拖 ⠿ 换先后 —— **图片之间的文字原地不动**，所以把一张图往上拖一格，
       它就换到了前一段文字后面（这也是"选位置"最实用的那种做法）；
     · 「设为封面」把列表里那张换成它。
   每一次改动都只动正文里那一个图片记号，别的字节一个不碰。
   --------------------------------------------------------------- */

/*
  版式下拉的选项：**值就是写进 Markdown title 的那几个字**，
  页面那边直接按 title 属性选（global.css 里 `.prose img[title='整宽']` 那几条）。
  ⚠ 本来是想在构建期把 title 翻成 class 的（写了个 remark 插件），
  但 Astro 7 默认的 Markdown 处理器换成了 Sätteri，remarkPlugins 要另装
  `@astrojs/markdown-remark` 才认（构建直接报错）—— 为一个 class 引依赖不划算，改成纯 CSS。
  所以这几个字符串**两边必须一模一样**，改一处就要改另一处。
*/
const PIC_LAYOUTS = [
  ['', '居中（默认）'],
  ['整宽', '整宽'],
  ['半宽居左', '半宽居左'],
  ['半宽居右', '半宽居右'],
];

/** 正文里所有图片记号，带它们在正文里的位置（from/to） */
function bodyPicMarks(text) {
  const re = /!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+"([^"]*)")?\s*\)/g;
  const out = [];
  let m;
  while ((m = re.exec(text))) {
    out.push({ from: m.index, to: m.index + m[0].length, alt: m[1], src: m[2], layout: m[3] || '', raw: m[0] });
  }
  return out;
}

/** 拼一个图片记号 */
const picMark = (alt, src, layout) => `![${alt}](${src}${layout ? ` "${layout}"` : ''})`;

/** 只改某一张图（版式 / 说明 / 删掉），返回值是新的记号 */
function editPic(index, fn) {
  const text = els.body.value;
  const marks = bodyPicMarks(text);
  const m = marks[index];
  if (!m) return;
  const next = fn(m);
  let out = text.slice(0, m.from) + next + text.slice(m.to);
  if (next === '') out = out.replace(/\n{3,}/g, '\n\n');   // 删掉别留一行空白
  els.body.value = out;
  onBodyChanged();
  renderPics();
}

/**
 * 按给定顺序重排正文里的图片。
 * `order` 是"新的第 i 位放原来第几个"。
 * 关键：图片**之间的文字不动** —— chunks 原地保留，只把记号按新顺序插回去。
 */
function reorderPics(order) {
  const text = els.body.value;
  const marks = bodyPicMarks(text);
  if (marks.length < 2 || order.length !== marks.length) return;
  const chunks = [];
  let at = 0;
  for (const m of marks) {
    chunks.push(text.slice(at, m.from));
    at = m.to;
  }
  chunks.push(text.slice(at));
  let out = chunks[0];
  order.forEach((srcIdx, i) => {
    out += marks[srcIdx].raw + chunks[i + 1];
  });
  els.body.value = out;
  onBodyChanged();
}

/** 画那一列图片（正文一变就重画；正在改说明的时候不打断） */
function renderPics(force = false) {
  const box = els.picsBox;
  if (!box) return;
  if (!force && document.activeElement && document.activeElement.classList
      && document.activeElement.classList.contains('picrow__alt')) return;

  const marks = bodyPicMarks(els.body.value);
  const cover = els.cover.value.trim();
  box.innerHTML = '';

  if (!marks.length) {
    const empty = document.createElement('p');
    empty.className = 'hint';
    empty.textContent = '这一篇还没有图。用工具栏那颗 🖼 一次选好几张，或者把图直接拖进正文。';
    box.append(empty);
    return;
  }

  marks.forEach((m, i) => {
    const row = document.createElement('div');
    row.className = 'picrow';
    row.dataset.index = String(i);
    row.dataset.src = m.src;
    if (cover && m.src === cover) row.classList.add('is-cover');

    const grip = document.createElement('span');
    grip.className = 'picrow__grip';
    grip.textContent = '⠿';
    grip.title = '按住拖动换先后（图片之间的文字不动）';

    const thumb = document.createElement('img');
    thumb.className = 'picrow__thumb';
    thumb.src = m.src;
    thumb.alt = '';
    thumb.loading = 'lazy';

    const info = document.createElement('div');
    info.className = 'picrow__info';

    const layout = document.createElement('select');
    layout.className = 'input input--sm picrow__layout';
    layout.title = '这张图在正文里怎么摆';
    for (const [val, label] of PIC_LAYOUTS) {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = label;
      if (val === m.layout) opt.selected = true;
      layout.append(opt);
    }
    layout.addEventListener('change', () => editPic(i, (mm) => picMark(mm.alt, mm.src, layout.value)));

    const alt = document.createElement('input');
    alt.type = 'text';
    alt.className = 'input input--sm picrow__alt';
    alt.value = m.alt;
    alt.placeholder = '说明（alt）';
    alt.title = '这张图的说明文字';
    alt.addEventListener('change', () => editPic(i, (mm) => picMark(alt.value.trim(), mm.src, mm.layout)));

    info.append(layout, alt);

    const ops = document.createElement('div');
    ops.className = 'picrow__ops';

    const coverBtn = document.createElement('button');
    coverBtn.type = 'button';
    coverBtn.className = 'btn btn--sm btn--ghost';
    coverBtn.textContent = row.classList.contains('is-cover') ? '就是封面' : '设为封面';
    coverBtn.title = '把列表里显示的那张换成它';
    coverBtn.addEventListener('click', () => {
      els.cover.value = m.src;
      updateCoverPreview();
      onFormChanged();
      renderPics(true);
      toast('已设为封面');
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn--sm btn--ghost';
    delBtn.textContent = '删除';
    delBtn.title = '把这张图从正文里删掉（文件还在，封面也不动）';
    delBtn.addEventListener('click', () => {
      editPic(i, () => '');
      toast('已从正文里删掉');
    });

    ops.append(coverBtn, delBtn);
    row.append(grip, thumb, info, ops);
    box.append(row);
  });

  bindPicDrag(box);
}

/*
  拖动换先后：拖的时候先把 DOM 挪给你看，松手再按 DOM 的顺序重写正文。

  ⚠ pointermove / pointerup 挂在 **document** 上，不是挂在那个 ⠿ 把手上（2026-10-06 改）：
  指针事件只发给"鼠标底下那个元素"，挂在把手上时，鼠标一挪到别的行，事件就跑到那一行去了，
  拖了半天一点反应都没有 —— 验收脚本第一次跑就是这么红的（"先后真的换了"直接失败）。
  监听挂在 document 上、用模块级的 dragging 记住拖的是哪一行，才跟得住整趟拖动。
  document 上那几只是**只挂一次**的（用 box.dataset 记一下），每次重画不会越挂越多。
*/
let picDragRow = null;

function bindPicDrag(box) {
  for (const grip of box.querySelectorAll('.picrow__grip')) {
    grip.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      picDragRow = grip.closest('.picrow');
      picDragRow.classList.add('is-dragging');
    });
  }
  if (box.dataset.dragBound) return;
  box.dataset.dragBound = '1';

  document.addEventListener('pointermove', (ev) => {
    if (!picDragRow || !picDragRow.isConnected) return;
    const el = document.elementFromPoint(ev.clientX, ev.clientY);
    const over = el && el.closest ? el.closest('.picrow') : null;
    if (!over || over === picDragRow || over.parentElement !== box) return;
    const rows = [...box.querySelectorAll('.picrow')];
    if (rows.indexOf(picDragRow) < rows.indexOf(over)) over.after(picDragRow);
    else over.before(picDragRow);
  });

  const finish = () => {
    if (!picDragRow) return;
    const row = picDragRow;
    picDragRow = null;
    row.classList.remove('is-dragging');
    const order = [...box.querySelectorAll('.picrow')].map((r) => Number(r.dataset.index));
    if (order.some((v, i) => v !== i)) reorderPics(order);
    renderPics(true);
  };
  document.addEventListener('pointerup', finish);
  document.addEventListener('pointercancel', finish);
}

/** 正文一改就重画那一列图（打字时别每一下都重画，等 250ms） */
let picsTimer = 0;
function schedulePics() {
  window.clearTimeout(picsTimer);
  picsTimer = window.setTimeout(() => renderPics(), 250);
}

function updateBodyCount() {
  const text = els.body.value;
  const chars = text.replace(/\s/g, '').length;
  const lines = text ? text.split('\n').length : 0;
  els.bodyCount.textContent = `${chars} 字 · ${lines} 行`;
}

function updateDocTitle() {
  const name = els.title.value.trim() || (state.current && state.current.file) || '未命名';
  document.title = `${state.dirty ? '● ' : ''}${name} · ${state.site.title} 编辑器`;
}

function setDirty(value) {
  const changed = state.dirty !== Boolean(value);
  state.dirty = Boolean(value);
  if (state.dirty) statusPill('未保存的修改', 'warn');
  else statusPill('');
  if (changed) updateDocTitle();
}

function onFormChanged() {
  setDirty(true);
  scheduleDraftSave();
  updateDocTitle();
  // 切换类型时字段含义不同，这里只关心当前类型的字段
  renderFilename();
}

function onBodyChanged() {
  setDirty(true);
  updateBodyCount();
  schedulePics();          // 正文里的图变了，那一列跟着刷新（2026-10-06）
  schedulePreview();
  scheduleDraftSave();
}

/* ---------------------------------------------------------------
   标签 chips
   --------------------------------------------------------------- */

function renderChips() {
  for (const node of Array.from(els.tagsBox.querySelectorAll('.chip'))) node.remove();
  for (const tag of state.tags) {
    const chip = document.createElement('span');
    chip.className = 'chip';

    const label = document.createElement('span');
    label.textContent = tag;
    chip.appendChild(label);

    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'chip__x';
    x.textContent = '✕';
    x.title = `删除标签「${tag}」`;
    x.addEventListener('click', () => removeTag(tag));
    chip.appendChild(x);

    els.tagsBox.insertBefore(chip, els.tagsInput);
  }
}

function addTag(raw) {
  const tag = String(raw ?? '').replace(/[,，]/g, '').trim();
  if (!tag) return;
  if (!state.tags.includes(tag)) {
    state.tags.push(tag);
    renderChips();
    setDirty(true);
    scheduleDraftSave();
  }
}

function removeTag(tag) {
  state.tags = state.tags.filter((t) => t !== tag);
  renderChips();
  setDirty(true);
  scheduleDraftSave();
}

function commitTagInput() {
  const value = els.tagsInput.value;
  if (!value.trim()) return;
  value
    .split(/[,，]/)
    .map((v) => v.trim())
    .filter(Boolean)
    .forEach(addTag);
  els.tagsInput.value = '';
}

/* ---------------------------------------------------------------
   封面
   --------------------------------------------------------------- */

function updateCoverPreview() {
  const value = els.cover.value.trim();
  if (value) {
    els.coverImg.src = value;
    els.coverImg.hidden = false;
    els.coverEmpty.hidden = true;
  } else {
    els.coverImg.removeAttribute('src');
    els.coverImg.hidden = true;
    els.coverEmpty.hidden = false;
  }
  /* 「截取」按钮跟着有没有图亮灭（见 bindCoverCrop） */
  coverCropBtn?.sync?.();
}

/** 封面上那个「截取」按钮，绑定的时候才有 */
let coverCropBtn = null;
/** 插入图片弹窗里那个「截取」按钮，同理 */
let modalCropBtn = null;

/*
  ⚠ 这里原来有个 readFileAsDataURL —— 把文件读成 base64 的 data URL 再上传。
  2026-09-28 上传改成"原图直接当请求体"之后就没人用它了 —— 删掉，
  免得以后有人顺手又拿它去传大图（base64 胀 1/3，还会把整张图读进内存）。
*/

/* ---------------------------------------------------------------
   上传图片

   **不在浏览器里预压缩了。**
   以前这里是先用 canvas 缩放 + 转 JPEG(q0.82) 再上传，服务端又原样存下；
   现在服务端有一条真正的图像管线（tools/images/optimize.mjs，用 sharp），
   所以浏览器这一道不但多余，还有害：canvas 的编码器比 mozjpeg 差一截，
   两遍 JPEG 等于「画质掉两回、体积还更大」。
   压缩统一在服务端做：mozjpeg q82 + 限宽 1920 + 按 EXIF 摆正 + 去元数据，
   顺手生成 WebP/AVIF 多尺寸和模糊占位。接口会把压前/压后的字节数回给前端，
   下面提示里报的就是真实数字，不是估算。

   ⚠ 2026-09-28 换了**传输方式**（用户报的：「我上传一个 9mb 的图片到编辑器里
   却提示不能上传超过 12mb」）。以前这里先把文件读成 data URL（base64）塞进
   JSON 再 POST，而 base64 要胀 1/3 —— 9MB 的图到了服务端已经是 12MB 的请求体，
   正好撞在「JSON 请求体 12MB」那条上限上（另外服务端还有一条"单张 10MB"）。
   现在**原图直接当请求体**发（`body: file`，`?name=` 带文件名）：
   不 base64、不进 JSON，服务端边收边写临时文件、落盘前再压。
   所以前端这边**没有任何大小限制**了，多大的图都直接发。
   --------------------------------------------------------------- */

async function uploadImage(file) {
  if (!file) throw new Error('没有选择文件');
  /* 大图先吱一声：几 MB 的图要收 + 压一两秒，别让人以为点空了 */
  if (file.size > 4 * 1024 * 1024) toast(`正在上传并压缩：${mb(file.size)}…`);

  const res = await api(`/api/upload?name=${encodeURIComponent(file.name || 'image')}`, {
    method: 'POST',
    headers: { 'Content-Type': file.type || 'application/octet-stream' },
    body: file,
  });

  const before = Number(res.before ?? file.size);
  const after = Number(res.after ?? res.size ?? 0);
  /*
    "压前 → 压后"记在这儿、**不自己 toast**：上传点后面都会再 toast 一句
    （「成员头像已上传：…」），自己先 toast 会被它盖掉，用户就看不到 9.3MB → 0.9MB
    这个数了。所以统一由下面 toastUploaded() 接在那一句后面。
  */
  lastUploadNote =
    after > 0 && before > after
      ? `${mb(before)} → ${mb(after)}${res.note ? `，${res.note}` : ''}`
      : String(res.note || '');
  return res.path;
}

/** 字节数说成人话（上传提示里那句 9.3MB → 0.9MB 用的就是它） */
function mb(n) {
  return n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)}MB` : `${Math.round(n / 1024)}KB`;
}

/** 最近一次上传的"压前 → 压后"（取一次就清，免得串到别的提示上） */
let lastUploadNote = '';
function takeUploadNote() {
  const n = lastUploadNote;
  lastUploadNote = '';
  return n;
}

/**
 * 上传成功后那句提示 —— 顺手把压缩数字接在后面。
 * 用户传大图时最想知道的就是"到底压到多小"，而各个上传点自己 toast 的那句话
 * 会盖掉 uploadImage 里的报告，所以上传点统一走这个函数。
 */
function toastUploaded(message) {
  const note = takeUploadNote();
  toast(note ? `${message}（${note}）` : message);
}

/* ---------------------------------------------------------------
   Markdown 工具栏
   --------------------------------------------------------------- */

function afterBodyEdit() {
  onBodyChanged();
}

/** 用 before/after 包裹选区；空选区插入占位文字并选中，方便直接打字覆盖 */
function surroundSelection(before, after, placeholder) {
  const ta = els.body;
  const value = ta.value;
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  const selected = value.slice(start, end);
  const inner = selected || placeholder || '';
  const text = before + inner + after;
  ta.value = value.slice(0, start) + text + value.slice(end);
  ta.focus();
  ta.setSelectionRange(start + before.length, start + before.length + inner.length);
  afterBodyEdit();
}

/** 对选中的每一行（或当前行）加前缀 */
function prefixLines(makePrefix) {
  const ta = els.body;
  const value = ta.value;
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  const lineStart = value.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
  let lineEnd = value.indexOf('\n', end);
  if (lineEnd === -1) lineEnd = value.length;

  const block = value.slice(lineStart, lineEnd);
  const lines = block.split('\n');
  const result = lines.map((line, i) => makePrefix(i, line) + line).join('\n');
  ta.value = value.slice(0, lineStart) + result + value.slice(lineEnd);
  ta.focus();
  ta.setSelectionRange(lineStart, lineStart + result.length);
  afterBodyEdit();
}

function insertText(text, { caretOffset = null, selectFrom = null, selectTo = null } = {}) {
  const ta = els.body;
  const value = ta.value;
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  ta.value = value.slice(0, start) + text + value.slice(end);
  ta.focus();
  if (selectFrom !== null && selectTo !== null) {
    ta.setSelectionRange(start + selectFrom, start + selectTo);
  } else {
    const caret = start + (caretOffset === null ? text.length : caretOffset);
    ta.setSelectionRange(caret, caret);
  }
  afterBodyEdit();
}

function blockInsert(text) {
  const ta = els.body;
  const value = ta.value;
  const start = ta.selectionStart;
  const needsBefore = start > 0 && value[start - 1] !== '\n';
  const tail = value.slice(ta.selectionEnd);
  const needsAfter = tail.length > 0 && !tail.startsWith('\n');
  const payload = `${needsBefore ? '\n' : ''}${text}${needsAfter ? '\n' : ''}`;
  insertText(payload);
}

function runToolbar(cmd) {
  switch (cmd) {
    case 'bold':
      surroundSelection('**', '**', '粗体文字');
      break;
    case 'italic':
      surroundSelection('*', '*', '斜体文字');
      break;
    case 'code':
      surroundSelection('`', '`', 'code');
      break;
    case 'heading':
      // 已经是标题就降级成正文（去掉 # 前缀）
      prefixLines((i, line) => (/^#{1,6}\s/.test(line) ? '' : '## '));
      break;
    case 'quote':
      prefixLines(() => '> ');
      break;
    case 'ul':
      prefixLines(() => '- ');
      break;
    case 'ol':
      prefixLines((i) => `${i + 1}. `);
      break;
    case 'codeblock':
      surroundSelection('```\n', '\n```', '代码');
      break;
    case 'link': {
      const ta = els.body;
      const selected = ta.value.slice(ta.selectionStart, ta.selectionEnd);
      const label = selected || '链接文字';
      const text = `[${label}](url)`;
      const urlStart = 1 + label.length + 2;
      insertText(text, { selectFrom: urlStart, selectTo: urlStart + 3 });
      break;
    }
    case 'image':
      pickLocalImage();
      break;
    case 'image-url':
      openImageModal();
      break;
    case 'hr':
      blockInsert('---');
      break;
    default:
      break;
  }
}

/* ---------------------------------------------------------------
   插入图片弹窗
   --------------------------------------------------------------- */

/* ---------------------------------------------------------------
   插入图片

   工具栏上那个 🖼 走的是一步到位的路径：开系统文件选择器 → 上传 →
   直接把 Markdown 插到光标处。以前要先弹出弹窗、再点「选择图片…」、
   传完还得点一下「插入」，三步才完事。网址方式留在「网址」按钮里。
   --------------------------------------------------------------- */

/*
  ⚠ 一次能选好几张（2026-10-06 用户要的「一次拖/选多张」）：
  以前只取 files[0]，选十张也只进来一张。现在按顺序一张一张上传、依次插到光标处
  （和"把多张图拖进正文"那条路的行为一致）。
*/
function pickLocalImage() {
  const input = document.createElement('input');
  input.type = 'file';
  input.multiple = true;
  input.accept = 'image/png,image/jpeg,image/gif,image/webp,image/svg+xml';
  input.addEventListener('change', async () => {
    const files = Array.from(input.files || []);
    if (!files.length) return;
    let ok = 0;
    for (const file of files) {
      if (await insertImageFile(file)) ok++;
      else break;                       // 上传失败就停在这张，别把后面的丢了还不说
    }
    if (files.length > 1) toast(`已插入 ${ok} 张图片`);
    renderPics();
  });
  input.click();
}

/** 上传一张图并把它插到光标处。拖拽和粘贴也走这里。 */
async function insertImageFile(file, fallbackName) {
  toast('正在上传图片……');
  try {
    const p = await uploadImage(file);
    const name = file.name || fallbackName || '图片';
    const alt = name.replace(/\.[^.]+$/, '');
    blockInsert(`![${alt}](${p})`);
    toastUploaded('已插入图片');
    return true;
  } catch (err) {
    toast(`上传失败：${err.message}`, true);
    return false;
  }
}

/**
 * 从系统剪贴板粘贴的图片没有像样的文件名（都叫 image.png），
 * 按时间戳重新起一个，免得上传目录里一堆同名文件。
 * 有真名的（比如从资源管理器复制过来的文件）就别动它的名字。
 */
function renamePasted(file) {
  if (file && file.name && !/^(image|blob|clipboard)(\.\w+)?$/i.test(file.name)) return file;
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
    + `-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  const ext = (file.type.split('/')[1] || 'png').replace('jpeg', 'jpg');
  try {
    return new File([file], `粘贴-${stamp}.${ext}`, { type: file.type });
  } catch {
    return file;   // 极老的浏览器没有 File 构造函数
  }
}

/* ---------------------------------------------------------------
   图片接入口：拖进来 / 粘进来（公共层）

   编辑器里好几个地方要收图片：文章 / 手记的封面图、插入图片弹窗、
   地图换图、页面内容里的图片块、版块 / 导航的标题图（图标）。
   以前每处各造一个隐藏的 <input type=file>，只有「点按钮 → 系统文件
   选择器」这一条路；从 QQ 拖一张进来、或者截图后 Ctrl+V，没人接。

   现在这些地方都注册成「接入口」：
   · <input type=file> 仍然是兜底 —— 它的 change 也由这一层接管，
     点按钮那条路一个字节都没变，只是这份代码只写一遍；
   · 拖进来 / 粘进来 / 选文件，最后都汇到同一个 onFiles，
     里面调的还是同一个 uploadImage()，上传路径只有一条；
   · 粘贴「给谁」由 resolveImageIntake() 按优先级挑（见那边的注释）。

   以后再加一个上传点，就是 attachImageIntake({...}) 一行的事。
   正文编辑器（bindImageDropAndPaste）有自己的老一套，没走这里，也没动它。
   --------------------------------------------------------------- */

const IMAGE_ACCEPT = 'image/png,image/jpeg,image/gif,image/webp,image/svg+xml';

/** 注册过的上传点；被重画掉的（isConnected 为假）会在下一次查表前剔除 */
const IMAGE_INTAKES = [];

/** 最近一次点过 / 聚焦过的接入口 —— 粘贴优先级 ② 靠它 */
let lastIntake = null;

/** 看得见才算数：弹窗 [hidden] 挡住、面板重画带走的那种都得排除 */
function intakeVisible(el) {
  return Boolean(el && el.isConnected && el.getClientRects().length);
}

/**
 * 这个接入口挂在哪个面板里（哪层弹窗；不在弹窗里就是主表单）。
 * 现算不缓存 —— 页面工作台和独立页面工作台会整块搬运同一批 DOM，
 * 缓存下来的话搬完就认错门了。
 */
function intakePanelOf(el) {
  return el.closest('.modal') || els.form || document.body;
}

/**
 * 把已经不挂在文档上的接入口剔掉。
 *
 * ⚠ **只能在查表的时候调，不能在 attachImageIntake 里调**（2026-11-26 改）。
 * 面板是一边造一边挂的：`imageSlot()` 造出来的那一刻它还没 append 进面板
 * （`isConnected` 是假），下一个接入口注册时一 prune 就把它当成"重画带走的"
 * 删掉了 —— 「成员」面板 24 个人正好只剩最后一个人那张「放大图」，
 * 于是全局粘贴的兜底（面板里只有一个接入口）永远选中它，
 * 站长看到的就成了「粘哪儿都进最下面那个成员的放大框」（他 11-26 报的第二个 bug）。
 * 一个接入口被重画带走之后留着也不碍事：查表时按 isConnected 再剔。
 */
function pruneIntakes() {
  for (let i = IMAGE_INTAKES.length - 1; i >= 0; i -= 1) {
    if (!IMAGE_INTAKES[i].el.isConnected) IMAGE_INTAKES.splice(i, 1);
  }
}

function imageFilesOf(list) {
  return Array.from(list || []).filter((f) => f && /^image\//i.test(f.type || ''));
}

/** 从 DataTransfer / ClipboardData 里取图片：QQ 截图的图只在 items 里，files 常常是空的 */
function imageFilesFromTransfer(dt) {
  if (!dt) return [];
  const direct = imageFilesOf(dt.files);
  if (direct.length) return direct;
  return Array.from(dt.items || [])
    .filter((it) => it.kind === 'file' && /^image\//i.test(it.type || ''))
    .map((it) => it.getAsFile())
    .filter(Boolean);
}

/**
 * 兜底：从网页 / QQ 窗口里拖过来的常常是**链接**而不是文件。
 * 没有文件时从 text/uri-list、text/html 里抠一个像图片的地址出来；
 * 抠不到就是空字符串，调用方当没这回事，不硬来。
 */
function imageLinkFromTransfer(dt) {
  if (!dt) return '';
  let uri = '';
  try {
    uri = String(dt.getData('text/uri-list') || '').split(/\r?\n/).find((l) => l && !l.startsWith('#')) || '';
  } catch {
    uri = '';   // dragover 阶段读 getData 会抛，按没有处理
  }
  if (/^data:image\//i.test(uri)) return uri;
  if (/^https?:\/\//i.test(uri) && /\.(png|jpe?g|gif|webp|avif|svg)(\?|#|$)/i.test(uri)) return uri;
  let html = '';
  try {
    html = String(dt.getData('text/html') || '');
  } catch {
    html = '';
  }
  // html 里的 <img src> 明摆着是图，就不看扩展名了
  const m = /<img[^>]+src\s*=\s*["']([^"']+)["']/i.exec(html);
  return m ? m[1].trim() : '';
}

/** 这次拖拽值不值得接：有图才接，拖个 pdf 进来就交回浏览器默认行为 */
function dragAcceptsImage(dt) {
  if (!dt) return false;
  const items = Array.from(dt.items || []);
  const files = items.filter((it) => it.kind === 'file');
  if (files.length) {
    const known = files.filter((it) => it.type);
    if (!known.length) return true;                       // 类型没给，先当能放
    return known.some((it) => /^image\//i.test(it.type));
  }
  if (Array.from(dt.types || []).includes('Files')) return true;
  // 从网页 / QQ 窗口拖链接：dragover 阶段读不到内容，只能看类型
  return Array.from(dt.types || []).some((t) => t === 'text/uri-list' || t === 'text/html');
}

function clearIntakeHighlight() {
  for (const el of document.querySelectorAll('.intake--dragover')) el.classList.remove('intake--dragover');
}

/** 往 textarea 的光标处插一段文字（页面里的文字块插图片用），插完让外层状态跟上 */
function insertIntoTextarea(ta, text) {
  const start = typeof ta.selectionStart === 'number' ? ta.selectionStart : ta.value.length;
  const end = typeof ta.selectionEnd === 'number' ? ta.selectionEnd : start;
  ta.value = ta.value.slice(0, start) + text + ta.value.slice(end);
  const caret = start + text.length;
  ta.focus();
  ta.setSelectionRange(caret, caret);
  ta.dispatchEvent(new Event('input', { bubbles: true }));   // 让外面那份 block.text 自己更新
}

/**
 * 收下若干文件：单值的地方只用第一张（其余明说被忽略），多值的地方全收。
 * 「忽略了几张」这条压在最后 —— 上传结果那条 toast 已经报过路径了，
 * 这里再补一句，用户不会漏掉任何一头。
 */
async function runIntake(entry, files) {
  const use = entry.multiple ? files : files.slice(0, 1);
  try {
    await entry.onFiles(use);
  } catch (err) {
    toast(`上传失败：${err.message}`, true);
  } finally {
    if (!entry.multiple && files.length > 1) {
      toast(`${entry.label}只收一张图，用了第一张，另外 ${files.length - 1} 张忽略了`);
    }
  }
}

/**
 * 把一个上传点接上「拖进来 / 粘进来 / 选文件」三条路。
 *
 * @param {HTMLElement} o.el       接入口范围 —— 拖拽高亮和落点判断都按它算
 * @param {HTMLInputElement} [o.input]  兜底的 <input type=file>，change 交给这里管
 * @param {string} [o.accept]      收哪些类型，默认图片
 * @param {boolean} [o.multiple]   true = 一次能收多张；默认只收第一张
 * @param {(files: File[]) => any} o.onFiles  拿到文件干什么（里面调 uploadImage）
 * @param {(url: string) => void} [o.onUrl]   拖进来的是图片链接时当地址填进去
 * @param {string} [o.hint]        按钮旁边那行小字（不想加字的地方别传）
 * @param {string} [o.title]       鼠标停在这块上时的提示（el 自己没 title 才写）
 * @param {string} [o.label]       「只收一张」提示里怎么称呼这块，比如「封面图」
 * @param {boolean} [o.countsForPaste]  false = 不参与「面板里只有一个上传点」那条兜底
 */
function attachImageIntake(o) {
  const el = o && o.el;
  if (!el) return null;
  /* 这里**不要** prune：面板正一边造一边挂，刚造的还没进文档（见 pruneIntakes 的注释） */

  const entry = {
    el,
    input: o.input || el.querySelector('input[type="file"]'),
    multiple: Boolean(o.multiple),
    countsForPaste: o.countsForPaste !== false,
    label: o.label || '这里',
    onFiles: o.onFiles,
    onUrl: o.onUrl,
  };

  el.dataset.imgIntake = '';
  el.classList.add('intake');
  if (o.title && !el.title) el.title = o.title;

  if (o.hint) {
    const hint = document.createElement('span');
    hint.className = 'intake__hint';
    hint.textContent = o.hint;
    if (entry.input && entry.input.parentNode === el) el.insertBefore(hint, entry.input);
    else el.appendChild(hint);
  }

  // ---- 选文件（原来每家自己写的那份 change，收进来只留一份）----
  if (entry.input) {
    entry.input.accept = o.accept || IMAGE_ACCEPT;
    entry.input.addEventListener('change', () => {
      const files = imageFilesOf(entry.input.files);
      entry.input.value = '';        // 清掉，同一个文件再选一次也认
      if (!files.length) return;
      lastIntake = entry;
      void runIntake(entry, files);
    });
  }

  // ---- 拖进来 ----
  el.addEventListener('dragenter', (ev) => {
    if (!dragAcceptsImage(ev.dataTransfer)) return;
    el.classList.add('intake--dragover');
  });
  el.addEventListener('dragover', (ev) => {
    if (!dragAcceptsImage(ev.dataTransfer)) return;
    ev.preventDefault();
    ev.dataTransfer.dropEffect = 'copy';
    el.classList.add('intake--dragover');
  });
  el.addEventListener('dragleave', (ev) => {
    // 在自家子元素之间挪也会触发 dragleave，用 relatedTarget 挡一下，省得闪
    if (ev.relatedTarget && el.contains(ev.relatedTarget)) return;
    el.classList.remove('intake--dragover');
  });
  el.addEventListener('drop', async (ev) => {
    const dt = ev.dataTransfer;
    if (!dt) return;
    const files = imageFilesFromTransfer(dt);
    const link = files.length ? '' : imageLinkFromTransfer(dt);
    if (!files.length && !link) return;
    ev.preventDefault();
    ev.stopPropagation();          // 外层可能也有监听（比如正文那套），别收两遍
    el.classList.remove('intake--dragover');
    lastIntake = entry;
    if (!files.length) {
      if (entry.onUrl) entry.onUrl(link);
      else toast('拖进来的是个链接，这里只认图片文件', true);
      return;
    }
    await runIntake(entry, files);
  });

  IMAGE_INTAKES.push(entry);
  return entry;
}

/** 焦点 / 事件正好落在某个接入口里？ */
function intakeFromNode(node) {
  if (!(node instanceof Element)) return null;
  const hit = node.closest('[data-img-intake]');
  if (!hit || !intakeVisible(hit)) return null;
  return IMAGE_INTAKES.find((e) => e.el === hit) || null;
}

/**
 * 焦点在某个内容块里、而**这个块只有一个上传点** → 就是它。
 *
 * 相册整块只有顶上那一个口（标题、照片列表都围着它），在块里任何地方 Ctrl+V
 * 都该进那个口。图鉴 / 成员这种一块里有好几个口的不猜 —— 猜错就会像以前那样
 * 「粘到别的地方去了」，那种时候要么点那一格的「粘贴」，要么先点一下它。
 */
function intakeFromBlock(node) {
  if (!(node instanceof Element)) return null;
  const block = node.closest('.pblock-edit');
  if (!block) return null;
  const hits = IMAGE_INTAKES.filter(
    (e) => block.contains(e.el) && intakeVisible(e.el) && e.countsForPaste,
  );
  return hits.length === 1 ? hits[0] : null;
}

/** 正文编辑器（连外壳）自己有拖 / 粘那一套，别抢它的活 */
function isBodyEditorNode(node) {
  if (!(node instanceof Element)) return false;
  return node === els.body || Boolean(node.closest('.editor'));
}

/** 当前开着的面板：焦点所在的那层弹窗；都没有就退回主表单 */
function currentIntakePanel() {
  const focusModal = document.activeElement instanceof Element
    ? document.activeElement.closest('.modal')
    : null;
  if (focusModal && intakeVisible(focusModal)) return focusModal;
  const open = Array.from(document.querySelectorAll('.modal')).filter(intakeVisible);
  if (open.length) return open[open.length - 1];
  return els.form || document.body;
}

/**
 * 粘贴的图给谁 —— 按优先级挑：
 * ① 事件 / 焦点正好落在某个接入口里
 *    （光标停在「封面图地址」那个输入框里、或者刚点过某一格的按钮）；
 * ② 最近点过 / 聚焦过的那个接入口，面板还开着、还看得见；
 * ③ 当前面板里只有一个可见接入口（打开「独立页面」面板直接粘封面走这条）。
 * 挑不出来返回 null，调用方负责给一句人话提示，不静默吞掉。
 */
function resolveImageIntake(node) {
  pruneIntakes();
  const direct = intakeFromNode(node) || intakeFromNode(document.activeElement);
  if (direct) return direct;

  /* ② 就在某个块里、这个块又只有一个口（相册那种）→ 给它，比「最近点过谁」更近 */
  const inBlock = intakeFromBlock(node) || intakeFromBlock(document.activeElement);
  if (inBlock) return inBlock;

  if (lastIntake && intakeVisible(lastIntake.el)) return lastIntake;

  // ③ 只在「有面板开着」时兜底：主界面里正文编辑器才是粘图的正主，别抢
  const form = els.form || document.body;
  const panel = currentIntakePanel();
  if (panel !== form) {
    const only = IMAGE_INTAKES.filter(
      (e) => intakePanelOf(e.el) === panel && intakeVisible(e.el) && e.countsForPaste,
    );
    if (only.length === 1) return only[0];
  }
  return null;
}

/** 记下最近一次点过 / 聚焦过的接入口（优先级 ②） */
function bindImageIntakeTracking() {
  const track = (ev) => {
    const entry = intakeFromNode(ev.target);
    if (entry) lastIntake = entry;
  };
  document.addEventListener('pointerdown', track, true);
  document.addEventListener('focusin', track, true);
  // 拖到窗口外松手时不会有人给自己擦高亮，这里统一收个尾
  document.addEventListener('dragleave', (ev) => {
    if (!ev.relatedTarget) clearIntakeHighlight();
  });
  document.addEventListener('drop', clearIntakeHighlight, true);
}

/**
 * 全局粘贴：只在剪贴板里**真有图片**时才动手。
 * 纯文字 / HTML 的粘贴一个字节都不碰（输入框里粘文字必须照旧）。
 */
function bindImagePasteToIntakes() {
  document.addEventListener('paste', async (ev) => {
    const files = imageFilesFromTransfer(ev.clipboardData);
    if (!files.length) return;

    const direct = intakeFromNode(ev.target) || intakeFromNode(document.activeElement);
    // 焦点在正文编辑器里又没有明确的上传点 → 交回给老的那套（插到光标处）
    if (!direct && (isBodyEditorNode(ev.target) || isBodyEditorNode(document.activeElement))) return;

    const entry = direct || resolveImageIntake(ev.target);
    if (!entry) {
      ev.preventDefault();
      toast('不知道该把这张图放哪儿：先点一下「上传 / 选图片」那个按钮，再按 Ctrl+V');
      return;
    }
    ev.preventDefault();
    lastIntake = entry;
    await runIntake(entry, files.map((f) => renamePasted(f)));
  });
}

/* ---------------------------------------------------------------
   「粘贴」按钮（2026-11-26）

   站长原话：「给所有有关图片上传的地方加一个按钮 按了以后会自动读取剪贴板的
   图片并导入到旁边对应的框里」。

   为什么非要有这个按钮：Ctrl+V 是**窗口级**的事件，编辑器里几十个上传点，
   它不知道该给哪一个 —— 以前靠「焦点在哪个上传点里 / 最近点过哪一个 /
   面板里只有一个上传点」去猜，猜不到就弹一句「不知道该把这张图放哪儿」，
   猜歪了就写进别人的格子里（「粘哪儿都进最下面那个成员的放大框」）。
   按钮不给它猜的机会：它长在哪一格，读到的图就交给哪一格。

   `navigator.clipboard.read()` 只在用户手势里能用（点这个按钮就是手势），
   第一次会弹一次浏览器的许可；读不到就明说，不静默吞。
   --------------------------------------------------------------- */

/** 读系统剪贴板里的图片：只认 image/*，文字 / HTML 一概不管 */
async function readClipboardImages() {
  if (!navigator.clipboard || typeof navigator.clipboard.read !== 'function') {
    throw new Error('这个浏览器不让网页读剪贴板');
  }
  const items = await navigator.clipboard.read();
  const files = [];
  for (const item of items) {
    const type = (item.types || []).find((t) => /^image\//i.test(t));
    if (!type) continue;
    const blob = await item.getType(type);
    const ext = (type.split('/')[1] || 'png').replace('jpeg', 'jpg');
    files.push(renamePasted(new File([blob], `clipboard.${ext}`, { type: blob.type || type })));
  }
  return files;
}

/** 点「粘贴」之后：读剪贴板 → 交给这个接入口原来那条上传路（和拖 / 选文件完全同一条） */
async function pasteIntoIntake(entry) {
  let files;
  try {
    files = await readClipboardImages();
  } catch (err) {
    toast(
      err && err.name === 'NotAllowedError'
        ? '浏览器没允许读剪贴板：点地址栏左边那个图标允许一下，或者在框里直接按 Ctrl+V'
        : `读不了剪贴板里的图：${(err && err.message) || err}`,
      true,
    );
    return;
  }
  if (!files.length) {
    toast('剪贴板里没有图片', true);
    return;
  }
  lastIntake = entry;
  await runIntake(entry, files);
}

/**
 * 某一格的「粘贴」按钮。参数是 attachImageIntake 的返回值 ——
 * 图进哪一格，由按钮长在哪一格决定，不再靠全局猜。
 */
function clipboardButton(entry, label = '粘贴') {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn btn--ghost boardedit__mini intake__paste';
  b.textContent = label;
  b.title = '读剪贴板里的图，直接放进这一格（先截图 / 复制图片，再点这里）';
  b.addEventListener('click', (ev) => {
    ev.preventDefault();
    ev.stopPropagation();       // 外层「点这一块 = 打开文件选择框」别跟着触发
    if (entry) void pasteIntoIntake(entry);
  });
  return b;
}

function bindImageDropAndPaste() {
  const ta = els.body;

  ta.addEventListener('dragover', (ev) => {
    if (ev.dataTransfer && Array.from(ev.dataTransfer.types).includes('Files')) {
      ev.preventDefault();
      ta.classList.add('editor__area--dragover');
    }
  });
  ta.addEventListener('dragleave', () => ta.classList.remove('editor__area--dragover'));
  ta.addEventListener('drop', async (ev) => {
    const files = Array.from((ev.dataTransfer && ev.dataTransfer.files) || []);
    const images = files.filter((f) => f.type.startsWith('image/'));
    if (!images.length) return;          // 普通文件拖进来交给浏览器默认行为
    ev.preventDefault();
    ta.classList.remove('editor__area--dragover');
    for (const f of images) {
      if (!(await insertImageFile(f))) break;
    }
  });

  ta.addEventListener('paste', async (ev) => {
    const items = Array.from((ev.clipboardData && ev.clipboardData.items) || []);
    const hit = items.find((i) => i.kind === 'file' && i.type.startsWith('image/'));
    if (!hit) return;                    // 粘的是文字，走正常粘贴
    ev.preventDefault();
    const blob = hit.getAsFile();
    if (blob) await insertImageFile(renamePasted(blob), '粘贴的图片');
  });
}

function openImageModal() {
  els.modalUrl.value = '';
  els.modalAlt.value = '';
  els.modalUploadHint.textContent = '支持 png / jpeg / gif / webp / svg，多大的图都行（上传时会自动压小）。';
  els.imgModal.hidden = false;
  els.modalUrl.focus();
  modalCropBtn?.sync?.();
}

function closeImageModal() {
  els.imgModal.hidden = true;
}

function doInsertImage() {
  const url = els.modalUrl.value.trim();
  if (!url) {
    toast('请先填写图片地址，或上传一张图片', true);
    els.modalUrl.focus();
    return;
  }
  const alt = els.modalAlt.value.trim();
  closeImageModal();
  blockInsert(`![${alt}](${url})`);
  toast('已插入图片');
}

/* ---------------------------------------------------------------
   截取图片（2026-11-19）

   站长原话：「为网页编辑器所有上传图片的部分加一个功能 上传完图片以后
   可以点一个按钮进行截取 就像市面上大部分软件一样 点开后的页面有一个
   虚线框标记 可以自由缩放移动图片 最后只让对应的卡片或位置只显示虚线框
   以内的部分」

   做法：**真裁一张新图再传上去**，不是存一组裁切参数。
   因为图位太多（卡片封面、版块图标、地图、相册、图片块、精华、正文插图），
   每个消费方都去读裁切参数等于把这件事复制十几遍；裁成新图则一处都不用改，
   站点那边照旧 `<img src>`。

   手势：
     · 虚线框里按住拖 = 挪框；八个白点 = 拉伸框（选了比例就锁住比例）
     · 框外面按住拖 = 挪图；滚轮 = 以指针为中心缩放图
   框外那一圈变暗是框自己投的 box-shadow，所以「框里那块就是要留下的」一眼能看见。
   --------------------------------------------------------------- */

const cropC = (v, a, b) => (v < a ? a : v > b ? b : v);

/** 裁完存成什么名字：原名去掉扩展名 +「-裁剪」 */
function cropFileName(src) {
  const base = String(src || '').split(/[?#]/)[0].split('/').pop() || 'image';
  const stem = base.replace(/\.[^.]+$/, '') || 'image';
  return `${stem}-裁剪.webp`;
}

/** 同一时间只开一层 */
let cropLive = null;

/**
 * 打开截取层。resolve 一个 Blob（裁好的图）；取消 / 开不起来就 resolve null。
 * @param {string} src 要裁的图（站内路径或站外地址；站外图浏览器不让读像素，确定时会报错）
 * @param {{title?: string}} [opts]
 */
function openCropper(src, opts = {}) {
  const modal = $('crop-modal');
  const stage = $('crop-stage');
  const imgEl = $('crop-img');
  const boxEl = $('crop-box');
  const sizeEl = $('crop-size');
  const ratios = $('crop-ratios');
  const okBtn = $('crop-ok');
  const resetBtn = $('crop-reset');
  const titleEl = $('crop-title');
  if (!modal || !stage || !imgEl || !boxEl || cropLive) return Promise.resolve(null);

  return new Promise((resolve) => {
    const st = {
      ready: false,
      iw: 0,
      ih: 0,
      k0: 1,
      scale: 1,
      tx: 0,
      ty: 0,
      box: { x: 0, y: 0, w: 0, h: 0 },
      ratio: 0,
      drag: null,
      done: false,
    };
    cropLive = st;

    if (titleEl) titleEl.textContent = opts.title || '截取';
    modal.hidden = false;
    if (ratios) {
      for (const b of ratios.querySelectorAll('.crop__ratio')) {
        b.classList.toggle('is-active', Number(b.dataset.ratio) === 0);
      }
    }
    if (sizeEl) sizeEl.textContent = '';
    if (okBtn) okBtn.disabled = true;

    const size = () => ({ w: stage.clientWidth, h: stage.clientHeight });

    /* 按当前 scale / tx / ty 算出图的显示矩形，顺手把样式写到 DOM 上 */
    function layout() {
      const { w: sw, h: sh } = size();
      const k = st.k0 * st.scale;
      const dw = st.iw * k;
      const dh = st.ih * k;
      const ix = (sw - dw) / 2 + st.tx;
      const iy = (sh - dh) / 2 + st.ty;
      imgEl.style.width = `${dw}px`;
      imgEl.style.height = `${dh}px`;
      imgEl.style.left = `${ix}px`;
      imgEl.style.top = `${iy}px`;
      return { sw, sh, k, dw, dh, ix, iy };
    }

    /* 框必须在图里面，图也必须盖住框 —— 两个都靠这里收 */
    function clampAll() {
      const g = layout();
      const bw = Math.max(24, Math.min(st.box.w, g.dw, g.sw));
      const bh = Math.max(24, Math.min(st.box.h, g.dh, g.sh));
      st.box.w = Math.min(bw, g.dw);
      st.box.h = Math.min(bh, g.dh);
      const loX = Math.max(0, g.ix);
      const hiX = Math.min(g.sw - st.box.w, g.ix + g.dw - st.box.w);
      const loY = Math.max(0, g.iy);
      const hiY = Math.min(g.sh - st.box.h, g.iy + g.dh - st.box.h);
      st.box.x = cropC(st.box.x, Math.min(loX, hiX), Math.max(loX, hiX));
      st.box.y = cropC(st.box.y, Math.min(loY, hiY), Math.max(loY, hiY));
      return g;
    }

    function paint() {
      const g = layout();
      boxEl.style.left = `${st.box.x}px`;
      boxEl.style.top = `${st.box.y}px`;
      boxEl.style.width = `${st.box.w}px`;
      boxEl.style.height = `${st.box.h}px`;
      if (sizeEl) {
        sizeEl.textContent = `${Math.max(1, Math.round(st.box.w / g.k))} × ${Math.max(1, Math.round(st.box.h / g.k))}`;
      }
    }

    /* 框回到「整张图」或者「这个比例下最大的那块」 */
    function fitBox() {
      const g = layout();
      const pad = st.ratio ? 0 : 0.04;
      const ax = g.ix + g.dw * pad;
      const ay = g.iy + g.dh * pad;
      const aw = g.dw * (1 - pad * 2);
      const ah = g.dh * (1 - pad * 2);
      let w = aw;
      let h = ah;
      if (st.ratio) {
        if (aw / ah > st.ratio) w = ah * st.ratio;
        else h = aw / st.ratio;
      }
      st.box = { x: ax + (aw - w) / 2, y: ay + (ah - h) / 2, w, h };
      clampAll();
      paint();
    }

    /* 换比例：绕框心重新摆一块 */
    function applyRatio(r) {
      st.ratio = r;
      if (ratios) {
        for (const b of ratios.querySelectorAll('.crop__ratio')) {
          b.classList.toggle('is-active', Number(b.dataset.ratio) === r);
        }
      }
      if (!r) return;
      const g = layout();
      const cx = st.box.x + st.box.w / 2;
      const cy = st.box.y + st.box.h / 2;
      let w = Math.min(st.box.w, g.dw);
      let h = w / r;
      if (h > g.dh) {
        h = g.dh;
        w = h * r;
      }
      st.box = { x: cx - w / 2, y: cy - h / 2, w, h };
      clampAll();
      paint();
    }

    function resizeTo(px, py, dir) {
      const L = dir.includes('w');
      const R = dir.includes('e');
      const T = dir.includes('n');
      const B = dir.includes('s');
      let x1 = st.box.x;
      let y1 = st.box.y;
      let x2 = st.box.x + st.box.w;
      let y2 = st.box.y + st.box.h;
      if (L) x1 = Math.min(px, x2 - 24);
      if (R) x2 = Math.max(px, x1 + 24);
      if (T) y1 = Math.min(py, y2 - 24);
      if (B) y2 = Math.max(py, y1 + 24);
      let w = x2 - x1;
      let h = y2 - y1;
      if (st.ratio) {
        if (L || R) h = w / st.ratio;
        else w = h * st.ratio;
        if (L) x1 = x2 - w;
        else x2 = x1 + w;
        if (T) y1 = y2 - h;
        else y2 = y1 + h;
        w = x2 - x1;
        h = y2 - y1;
      }
      st.box = { x: x1, y: y1, w, h };
      clampAll();
      paint();
    }

    const local = (ev) => {
      const r = stage.getBoundingClientRect();
      return { px: ev.clientX - r.left, py: ev.clientY - r.top };
    };

    function onDown(ev) {
      if (!st.ready || ev.button !== 0) return;
      const { px, py } = local(ev);
      const handle = ev.target && ev.target.closest ? ev.target.closest('[data-h]') : null;
      const inside =
        px >= st.box.x && px <= st.box.x + st.box.w && py >= st.box.y && py <= st.box.y + st.box.h;
      if (handle) st.drag = { mode: 'resize', dir: handle.dataset.h };
      else if (inside) st.drag = { mode: 'move', dx: px - st.box.x, dy: py - st.box.y };
      else st.drag = { mode: 'pan', px, py, tx: st.tx, ty: st.ty };
      try {
        stage.setPointerCapture(ev.pointerId);
      } catch {
        /* 指针已经不在了，按没捕获处理 */
      }
      ev.preventDefault();
    }

    function onMove(ev) {
      if (!st.drag) return;
      const { px, py } = local(ev);
      if (st.drag.mode === 'move') {
        st.box.x = px - st.drag.dx;
        st.box.y = py - st.drag.dy;
        clampAll();
        paint();
      } else if (st.drag.mode === 'pan') {
        st.tx = st.drag.tx + (px - st.drag.px);
        st.ty = st.drag.ty + (py - st.drag.py);
        clampAll();
        paint();
      } else {
        resizeTo(px, py, st.drag.dir);
      }
    }

    function onUp(ev) {
      if (!st.drag) return;
      st.drag = null;
      try {
        stage.releasePointerCapture(ev.pointerId);
      } catch {
        /* 忽略 */
      }
    }

    /* 滚轮缩放：以指针为中心，指针底下那个像素别乱跑 */
    function onWheel(ev) {
      if (!st.ready) return;
      ev.preventDefault();
      const { px, py } = local(ev);
      const { w: sw, h: sh } = size();
      const k0 = st.k0 * st.scale;
      const next = cropC(st.scale * (ev.deltaY < 0 ? 1.12 : 1 / 1.12), 1, 10);
      if (next === st.scale) return;
      const k1 = st.k0 * next;
      const ax = (px - sw / 2 - st.tx) / k0;
      const ay = (py - sh / 2 - st.ty) / k0;
      st.tx += (k0 - k1) * ax;
      st.ty += (k0 - k1) * ay;
      st.scale = next;
      clampAll();
      paint();
    }

    function onResizeWindow() {
      if (!st.ready) return;
      const { w: sw, h: sh } = size();
      const prev = st.k0;
      st.k0 = Math.min(sw / st.iw, sh / st.ih) || 1;
      if (prev !== st.k0) {
        const f = st.k0 / prev;
        st.tx *= f;
        st.ty *= f;
        st.box.x *= f;
        st.box.y *= f;
        st.box.w *= f;
        st.box.h *= f;
      }
      clampAll();
      paint();
    }

    function onKey(ev) {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        done(null);
      } else if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) {
        ev.preventDefault();
        confirm();
      }
    }

    function bind(on) {
      const f = on ? 'addEventListener' : 'removeEventListener';
      stage[f]('pointerdown', onDown);
      stage[f]('pointermove', onMove);
      stage[f]('pointerup', onUp);
      stage[f]('pointercancel', onUp);
      stage[f]('wheel', onWheel, { passive: false });
      window[f]('pointermove', onMove);
      window[f]('pointerup', onUp);
      window[f]('resize', onResizeWindow);
      document[f]('keydown', onKey);
    }

    function done(blob) {
      if (st.done) return;
      st.done = true;
      bind(false);
      modal.hidden = true;
      imgEl.removeAttribute('src');
      imgEl.style.width = '';
      imgEl.style.height = '';
      cropLive = null;
      resolve(blob || null);
    }

    /* 确定：把框里那块按原图分辨率画进 canvas，再编成 webp */
    async function confirm() {
      if (!st.ready || st.done) return;
      const g = layout();
      const x0 = Math.max(0, (st.box.x - g.ix) / g.k);
      const y0 = Math.max(0, (st.box.y - g.iy) / g.k);
      const x1 = Math.min(st.iw, (st.box.x - g.ix + st.box.w) / g.k);
      const y1 = Math.min(st.ih, (st.box.y - g.iy + st.box.h) / g.k);
      const w = Math.round(x1 - x0);
      const h = Math.round(y1 - y0);
      if (w < 1 || h < 1) return;

      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      const ctx = cv.getContext('2d');
      if (!ctx) {
        done(null);
        return;
      }
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(imgEl, x0, y0, w, h, 0, 0, w, h);

      if (okBtn) okBtn.disabled = true;
      try {
        let blob = await new Promise((res) => cv.toBlob(res, 'image/webp', 0.94));
        if (!blob) blob = await new Promise((res) => cv.toBlob(res, 'image/png'));
        if (!blob) throw new Error('浏览器没能编码这张图');
        done(blob);
      } catch (err) {
        done(null);
        toast(`截取失败：${err?.message || '浏览器不让读这张图的像素（站外图片）'}`, true);
      } finally {
        if (okBtn) okBtn.disabled = false;
      }
    }

    function init() {
      if (st.ready || st.done) return;
      if (!imgEl.naturalWidth || !imgEl.naturalHeight) return;
      st.ready = true;
      st.iw = imgEl.naturalWidth;
      st.ih = imgEl.naturalHeight;
      const { w: sw, h: sh } = size();
      st.k0 = Math.min(sw / st.iw, sh / st.ih) || 1;
      st.scale = 1;
      st.tx = 0;
      st.ty = 0;
      st.ratio = 0;
      layout();
      fitBox();
      if (okBtn) okBtn.disabled = false;
      bind(true);
    }

    imgEl.addEventListener('load', init, { once: true });
    imgEl.addEventListener(
      'error',
      () => {
        toast('这张图打不开，截不了', true);
        done(null);
      },
      { once: true },
    );
    imgEl.src = previewImgSrc(src);
    if (imgEl.complete && imgEl.naturalWidth > 0) init();

    /*
      这里用 onclick 赋值而不是 addEventListener：这一层会反复开，
      一次性监听（once）第二次就没了，不 once 又会越叠越多 —— 直接赋值最省事。
    */
    for (const b of modal.querySelectorAll('[data-crop-close]')) {
      b.onclick = () => done(null);
    }
    if (okBtn) okBtn.onclick = () => confirm();
    if (resetBtn) {
      resetBtn.onclick = () => {
        if (st.ready) fitBox();
      };
    }
    if (ratios) {
      ratios.onclick = (ev) => {
        const b = ev.target && ev.target.closest ? ev.target.closest('.crop__ratio') : null;
        if (!b || !st.ready) return;
        applyRatio(Number(b.dataset.ratio) || 0);
      };
    }
  });
}

/**
 * 给一个「图位」配一个「截取」按钮。
 *
 * `get` 每次现读值（面板重画后也对得上），`set` 只管把值写回数据，
 * `after` 是写完之后的重新绘制 / 标脏。返回的按钮上挂了 `sync()`，
 * 图位一变就调一下 —— 没图时它是灰的。
 *
 * @param {{get: () => string, set: (url: string) => void, after?: () => void, label?: string}} o
 */
function cropButton(o) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn btn--ghost boardedit__mini';
  b.textContent = '截取';
  b.title = '框一块出来，只留框里那部分（存成一张新图，替换掉现在这张）';
  let busy = false;
  const sync = () => {
    b.disabled = busy || !String(o.get() || '').trim();
  };
  b.addEventListener('click', async () => {
    const src = String(o.get() || '').trim();
    if (!src || busy) return;
    busy = true;
    sync();
    try {
      const blob = await openCropper(src, { title: o.label ? `截取 · ${o.label}` : '截取' });
      if (!blob) return;
      const file = new File([blob], cropFileName(src), { type: blob.type || 'image/webp' });
      const p = await uploadImage(file);
      o.set(p);
      if (o.after) o.after(p);
      toastUploaded('截取好了');
    } catch (err) {
      toast(`截取失败：${err.message}`, true);
    } finally {
      busy = false;
      sync();
    }
  });
  b.sync = sync;
  sync();
  return b;
}

/* ---------------------------------------------------------------
   首页大板块的子版块编辑

   数据在 src/data/home-boards.json，服务端接口是 /api/boards。
   改的是 JSON 而不是 site.config.ts —— 后者是 TypeScript 源码，
   让编辑器去改它很容易把文件写坏。
   --------------------------------------------------------------- */

let boardsDraft = null;
/**
 * 上一次从盘上读进来（或刚保存成功）的那一份，**序列化过**。
 *
 * 用途只有一个：保存时比出"这次到底改了哪几页"，好往「近期更新」
 * （src/data/recent-edits.json）里记一笔 —— 用户要的"最近改过的三个页面"
 * 得是真改过的页面，不是"当前打开着的那一页"。
 */
let boardsPristine = '';

/**
 * 这次保存改了哪几个节点（返回节点 id）。
 *
 * 比的是每个节点**自己的字段 + 它那一页的内容**，不递归比子节点 ——
 * 递归的话改一个孙子节点会把整条祖先链都算成"改过"，最近更新里就会冒出一堆
 * 其实没动的父页面。
 */
function touchedBoardIds() {
  let before = null;
  try {
    before = boardsPristine ? JSON.parse(boardsPristine) : null;
  } catch {
    before = null;
  }
  const flat = (tree) => {
    const out = new Map();
    const walk = (n) => {
      if (!n || !n.id) return;
      out.set(String(n.id), n);
      for (const k of Array.isArray(n.children) ? n.children : []) walk(k);
    };
    for (const b of tree?.boards ?? []) walk(b);
    return out;
  };
  const a = flat(before);
  const b = flat(boardsDraft);
  /* `__k` 是面板内部给节点编的键（每次重画都会变），不能进签名 */
  const sig = (n) => (n ? JSON.stringify({ ...n, children: undefined, __k: undefined }) : '');
  const ids = [];
  for (const [id, node] of b) {
    if (!a.has(id) || sig(a.get(id)) !== sig(node)) ids.push(id);
  }
  return ids;
}

async function openBoardsModal() {
  markWorkspaceActive('boards');
  els.boardsModal.hidden = false;
  /*
    已经有草稿就直接画，**不再从盘上读一遍**。
    重读会把「页面 / 独立页面工作台里改了还没保存」的东西一并冲掉 ——
    两处共用 boardsDraft，从盘上重读等于把草稿扔了。
  */
  if (boardsDraft) {
    renderBoardsEditor();
    return;
  }
  els.boardsEditor.textContent = '正在读取…';
  try {
    const res = await fetch('/api/boards');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    boardsDraft = await res.json();
      boardsPristine = JSON.stringify(boardsDraft);
    renderBoardsEditor();
  } catch (err) {
    els.boardsEditor.textContent = `读取失败：${err.message}`;
  }
}

/**
 * 给草稿里每个节点临时发一个 key，用来在下拉里互相指认。
 *
 * 为什么不用 id：刚「＋下级」出来的节点还没有 id（id 要保存时才由服务端生成），
 * 拿 id 当下拉的值会有一半指不到。__k 这种字段保存时会被服务端丢掉
 * （writeBoards 只挑 id/title/href/image/children），不会写进 JSON。
 */
function indexBoardNodes() {
  const byKey = new Map();
  const home = new Map();
  let seq = 0;

  const walk = (list, parentKey, depth) => {
    list.forEach((node, index) => {
      if (!Array.isArray(node.children)) node.children = [];
      node.__k = `k${(seq += 1)}`;
      byKey.set(node.__k, node);
      home.set(node.__k, { list, index, parentKey, depth });
      walk(node.children, node.__k, depth + 1);
    });
  };

  for (const board of boardsDraft.boards) {
    if (!Array.isArray(board.children)) board.children = [];
    board.__k = `b${(seq += 1)}`;
    byKey.set(board.__k, board);
    home.set(board.__k, { list: boardsDraft.boards, index: 0, parentKey: null, depth: -1 });
    walk(board.children, board.__k, 0);
  }

  return { byKey, home };
}

/** target 是不是 node 自己或自己的后代 —— 版块不能塞进自己肚子里 */
function isSelfOrDescendant(node, target) {
  if (node === target) return true;
  return (node.children ?? []).some((kid) => isSelfOrDescendant(kid, target));
}

/** 一个受控输入框 */
function boardInput(value, placeholder, onInput) {
  const el = document.createElement('input');
  el.type = 'text';
  el.className = 'input';
  el.placeholder = placeholder;
  el.value = value ?? '';
  el.addEventListener('input', () => onInput(el.value));
  return el;
}

/* ---------------------------------------------------------------
   工作面总入口（左上角那个「工作台」按钮）

   编辑器里能整块干活的地方就这么多：文章/手记、页面、独立页面、子版块、
   导航、时间轴、音乐、排版。以前想换一个得先把手上这个关掉，页面一多就来回折腾。
   现在统一从这儿跳：openWorkspace() 先关掉别的面板，再打开目标那个。

   关掉 ≠ 丢改动：每个面板的数据都在各自的内存草稿里（boardsDraft /
   timelinesDraft / navsDraft / musicDraft / pageDraft），关面板只是 hidden，
   再打开时读到的是草稿而不是盘上的旧值 —— 这就是「切走再切回来改动还在」。
   --------------------------------------------------------------- */

const WORKSPACES = [
  { id: 'docs', label: '文章 / 手记', hint: '回到主界面，继续写文章和手记' },
  { id: 'pages', label: '页面', hint: '整页编辑：板块树里的每一页' },
  { id: 'solo', label: '独立页面', hint: '不挂在任何板块下的页面，可搜索的清单' },
  { id: 'boards', label: '子版块', hint: '首页大板块下面的整棵版块树' },
  { id: 'navs', label: '导航', hint: '可复用的导航分类库' },
  { id: 'timelines', label: '时间轴', hint: '新建 / 编辑时间轴' },
  { id: 'music', label: '音乐', hint: '给每个页面配一份歌单' },
  { id: 'layout', label: '排版', hint: '拖动 / 缩放页面上的元素' },
  { id: 'maps', label: '地图', hint: '在 Xaero 导出的地图上画路线 / 点地点（存的是方块坐标，换底图不用重画）' },
  /*
    首页那几块（src/data/home-widgets.json）+ 冰室精华（src/data/salon.json）。
    放在最后：这几个是后来加的，前八个的顺序和用户已经点熟的位置一个字没动。
  */
  /*
    2026-11-17：原来这里是「日历 / 冰室冰山 / 黎语堂」三个面板，站长说
    「编辑器里现在有两个按钮块只是负责编辑黎语堂首页卡和冰山首页卡 重复冗余无意义
    把这些所有对首页卡UI的编辑整合到一个功能里」—— 所以合成一个「首页卡片」，
    里面一条卡片选择条（日历 / 冰室冰山 / 每日精华 / 涣愿终池 / 预留卡 / 花娅远位面 / 黎语堂）。
  */
  { id: 'home', label: '首页卡片', hint: '首页上每一张卡：日历 / 冰室冰山 / 每日精华 / 涣愿终池 / 预留卡 / 花娅远位面 / 黎语堂' },
  { id: 'about', label: '关于我', hint: '页头小圆片的头像 + /about-me/ 的正文' },
  { id: 'ice-chart', label: '冰山图', hint: '冰山图（/iceberg/）：分类 / 标签 / 层级 / 条目' },
  /*
    2026-12-08：原来这里还有一个独立的「精华」面板（/salon/ 的 844 条）。
    站长说「把精华和圣经在编辑器内的操作面板也搬入记忆流」—— 所以它和圣经、
    梦日记那几页一起，现在都在「记忆流」左边那份清单里（同一套列表 + 表单）。
    代码没删（openEssencesModal / renderEssencesPanel 还在），只是不再有入口。
  */
  { id: 'members', label: '成员', hint: '精华的成员表：改名 / 换头像，他所有精华跟着变' },
  /*
    2026-10-06 新加的两个大板块的入口：
      announce  曼沫砾总线（本站公告栏，src/data/announcements.json）——
                两种公告在同一个面板里写；
      liyutang  黎语堂**论坛自己**的管理页（版块 / 评论系统）——
                首页那张卡的皮已经并进「首页卡片」了，这里只剩一条去路。
  */
  { id: 'announce', label: '公告', hint: '曼沫砾总线：事项公告（有正文）/ 更新提醒（只有标题和链接）' },
  /*
    站点文案（2026-10-11 加，src/data/site-copy.json）：
    站点上那些**写死、站长改不了**的介绍 / 说明句（页头签名、分享卡片那句描述、
    各列表页的说明、几处空状态…）全在这儿，一格一句、留空就不显示。
    用户原话：「要清的都是这些编辑器里编辑不了且我之前也没有要求需要有这些句子存在的句子」
           「如果你无法判断就都把那种句子加上编辑器可以修改的接口」。
  */
  { id: 'copy', label: '文案', hint: '站点上那些介绍 / 说明句：改掉或清空（清空 = 那一块不显示）' },
  /*
    记忆流（2026-12-08）：一类页面（左边时间轴 / 中间一条一块 / 右边成员统计）。
    目前在站上的三页：冰室梦日记 /dreamlogic、域主今天吃什么 /oishiimainichi、
    铃忆的冰室日记 /huaya/01nikki（这一页的每一条是一篇手记，正文去「手记」面板改）。
  */
  { id: 'memory', label: '记忆流', hint: '冰室精华 / 铃忆圣经 / 冰室梦日记 / 域主今天吃什么 / 铃忆的冰室日记：同一套条目编辑，可新建页' },
  /*
    共享编辑器（2026-10-12）：
      collab    协作（人人都有）：我是谁 / 谁刚推了什么 / 发布上线；
      versions  版本回滚（**只有站长**）：ownerOnly 的那一条在别人的编辑器里
                连按钮都不会画出来（服务端 /api/versions* 还会再挡一道）。
  */
  { id: 'collab', label: '协作', hint: '我是谁 / 谁刚推流了什么 / 把这边的改动发布上线' },
  { id: 'versions', label: '版本', hint: '看历史 + 可视化回滚（只有站长的编辑器有这一项）', ownerOnly: true },
];

/** 这一条工作面现在该不该出现（ownerOnly 的只有站长看得见） */
function workspaceVisible(ws) {
  return !ws.ownerOnly || state.collab?.rollback === true;
}

/** 现在开着的是哪个工作面；没有面板开着就是主界面 'docs' */
let activeWorkspace = 'docs';

/** 顶上那条「切换」小按钮亮到当前这个工作面 */
function markWorkspaceActive(id) {
  activeWorkspace = id;
  paintWorkspaceSwitch();
}

/** 关掉一个工作面。没开着也照常叫 —— 每个 close 都是幂等的。 */
function closeWorkspace(id) {
  if (id === 'pages') closePagesView();
  else if (id === 'solo') closeSoloView();
  else if (id === 'boards') closeBoardsModal();
  else if (id === 'navs') closeNavsModal();
  else if (id === 'timelines') closeTimelinesModal();
  else if (id === 'music') closeMusicModal();
  else if (id === 'layout') closeLayoutModal();
  else if (id === 'home') closeHomeModal();
  else if (id === 'about') closeAboutModal();
  else if (id === 'ice-chart') closeIceChartModal();
  else if (id === 'essences') closeEssencesModal();
  else if (id === 'members') closeMembersModal();
  else if (id === 'announce') closeAnnounceModal();
  else if (id === 'copy') closeCopyModal();
  else if (id === 'memory') closeMemoryModal();
  else if (id === 'collab') closeCollabModal();
  else if (id === 'versions') closeVersionsModal();
  /*
    地图排在最末：WORKSPACES 里它就是最后一条。切工作面时 openWorkspace 会走
    closeOtherWorkspaces() → 这里，所以地图弹窗不会盖在新面板上面不动。
  */
  else if (id === 'maps') closeMapsModal();
}

/** 关掉除 except 以外的所有面板 */
function closeOtherWorkspaces(except = '') {
  for (const ws of WORKSPACES) if (ws.id !== except) closeWorkspace(ws.id);
  /*
    不在工作面清单里、但弹窗还活着的面板也要收。
    2026-12-08：精华整个搬进「记忆流」之后，它从 WORKSPACES 里拿掉了 ——
    这里不补上的话，从精华切到别的面板，精华那一层会一直压在下面
    （editor-ui-check 的成员面板当场量成了别人的行）。
  */
  for (const id of ['essences']) if (id !== except) closeWorkspace(id);
}

/**
 * 打开一个工作面。
 * 顶栏按钮、总入口菜单、面板里那条「切换」都走这儿，所以不管从哪儿点，
 * 行为和「先关掉别的」都一致。
 */
async function openWorkspace(id) {
  closeHubMenu();
  if (id === 'docs') {
    closeOtherWorkspaces('');
    markWorkspaceActive('docs');
    return;
  }
  closeOtherWorkspaces(id);
  if (id === 'pages') await openPagesView();
  else if (id === 'solo') await openSoloView();
  else if (id === 'boards') await openBoardsModal();
  else if (id === 'navs') await openNavsModal();
  else if (id === 'timelines') await openTimelinesModal();
  else if (id === 'music') await openMusicModal();
  else if (id === 'layout') await openLayoutModal();
  else if (id === 'maps') await openMapsModal();
  else if (id === 'home') await openHomeModal();
  else if (id === 'about') await openAboutModal();
  else if (id === 'ice-chart') await openIceChartModal();
  else if (id === 'essences') await openEssencesModal();
  else if (id === 'members') await openMembersModal();
  else if (id === 'announce') await openAnnounceModal();
  else if (id === 'copy') await openCopyModal();
  else if (id === 'memory') await openMemoryModal();
  else if (id === 'collab') await openCollabModal();
  else if (id === 'versions') await openVersionsModal();
}

/** 面板里那条切换条：每个面板顶上都有一个空的 [data-ws-slot]，往里面填按钮 */
function paintWorkspaceSwitch() {
  for (const slot of document.querySelectorAll('[data-ws-slot]')) {
    slot.textContent = '';
    for (const ws of WORKSPACES) {
      if (!workspaceVisible(ws)) continue;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'wsswitch__btn';
      b.dataset.ws = ws.id;
      b.textContent = ws.label;
      b.title = ws.hint;
      if (ws.id === activeWorkspace) b.classList.add('is-active');
      b.addEventListener('click', () => openWorkspace(ws.id));
      slot.appendChild(b);
    }
    const shut = document.createElement('button');
    shut.type = 'button';
    shut.className = 'wsswitch__btn wsswitch__btn--close';
    shut.textContent = '关闭面板';
    shut.title = '关掉这个面板（没保存的改动留着，再打开还在）';
    shut.addEventListener('click', () => openWorkspace('docs'));
    slot.appendChild(shut);
  }
}

function buildHubMenu() {
  const box = els.hubMenuList;
  if (!box) return;
  box.textContent = '';
  for (const ws of WORKSPACES) {
    if (!workspaceVisible(ws)) continue;
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hubmenu__btn';
    b.dataset.ws = ws.id;
    if (ws.id === activeWorkspace) b.classList.add('is-active');

    const label = document.createElement('span');
    label.className = 'hubmenu__label';
    label.textContent = ws.label;
    const hint = document.createElement('em');
    hint.className = 'hubmenu__hint';
    hint.textContent = ws.hint;
    b.append(label, hint);
    b.addEventListener('click', () => openWorkspace(ws.id));
    li.appendChild(b);
    box.appendChild(li);
  }
}

function openHubMenu() {
  if (!els.hubMenu) return;
  buildHubMenu();
  els.hubMenu.hidden = false;
  els.btnHub.setAttribute('aria-expanded', 'true');
  els.btnHub.classList.add('is-on');
  // 菜单挂在 body 上（要盖过弹窗），位置得自己按按钮算
  const r = els.btnHub.getBoundingClientRect();
  els.hubMenu.style.left = `${Math.max(8, Math.round(r.left))}px`;
  els.hubMenu.style.top = `${Math.round(r.bottom + 6)}px`;
}

function closeHubMenu() {
  if (!els.hubMenu || els.hubMenu.hidden) return;
  els.hubMenu.hidden = true;
  els.btnHub.setAttribute('aria-expanded', 'false');
  els.btnHub.classList.remove('is-on');
}

function toggleHubMenu() {
  if (!els.hubMenu) return;
  if (els.hubMenu.hidden) openHubMenu();
  else closeHubMenu();
}

/* ---------------------------------------------------------------
   页面工作台（整页编辑）

   这是编辑器里「改页面」的唯一入口，长得跟写文章那边一样：
   左栏挑页面、中栏改这一页的全部东西、右栏是这一页现在的样子。

   中栏管三件事：
     1. 这一页自己的字段：名称、副标题、地址、版式、封面图
     2. 这一页的内容块（就是上面那套「页面内容」编辑器）
     3. 这一页的子版块：改名、传封面、单张卡的比例/大小、上下换顺序

   保存 = 写进 home-boards.json + 自动重新构建，右栏立刻能看到结果。
   数据仍然是同一棵 boardsDraft，和「子版块」弹窗共用，不会各存一份。
   --------------------------------------------------------------- */

const BLOCK_LABEL = {
  text: '文字',
  image: '图片',
  link: '链接',
  divider: '分隔线',
  columns: '两栏',
  video: '视频',
  posts: '文章',
  toc: '目录',
  map: '地图',
  children: '子页面',
  card: '单张卡',
  cardbox: '卡片框',
  nav: '导航',
  logs: '助手日志',
  recent: '近期更新',
  sidebar: '侧边栏',
  album: '相册',
  codex: '图鉴',
  cistern: '涣愿终池',
};
const TEXT_HINT =
  '支持 Markdown：**粗体**、[链接](地址)、- 列表、![图](/img/uploads/x.png)、## 小标题、'
  + '[[文字|图片地址]]（悬停出大图）、[[文字|图片地址|链接地址]]（悬停出大图 + 点击跳转）、'
  + '[[文字|ico:图片地址|链接地址]]（悬停出大图，而且**文字旁边带一个小图标**，像导航条目）'
  + ' —— 后两种不用背：点下面的「＋ 行内条目」填一填就插进去了';
/* 「窄」的说明：连着几张窄图会横着排开、排满一行再换行（见 PageContent.astro 的 .pblock--flow） */
const IMG_WIDTHS = [['full', '全宽'], ['wide', '宽'], ['half', '半宽'], ['third', '窄（连着放会并排）']];
const CARD_SHAPES = [['wide', '横（16:3）'], ['square', '方（1:1）'], ['tall', '竖（3:4）']];
const CARD_SIZES = [['l', '大'], ['m', '中'], ['s', '小']];
/** 「子页面」块里单张卡的下拉多一项「默认」，表示不覆盖整块的设置 */
const CARD_SHAPES_OR = [['', '默认比例'], ...CARD_SHAPES];
const CARD_SIZES_OR = [['', '默认大小'], ...CARD_SIZES];
/** 版式：不写 = 竖排（子页面一条条占满整行） */
const LAYOUTS = [['', '竖排（子页面一条条整行）'], ['region', '三列分区（左大块 + 中右两栏）']];
const LAYOUT_HINT = '三列分区要有 4 个以上子版块才生效；这一页写了「页面内容」时以内容为准，版式不参与';

/** 当前正在编辑哪个节点、它下面那份块的草稿 */
let pageNode = null;
let pageDraft = [];

/*
  「新块插到哪儿」和「拖着换位置」两份临时状态（换页 / 换面板都得清掉）。

  pageInsertAfterId：点了哪张卡片头上的「＋」—— 新块插在它后面。
    **null 就是老规矩：插到最后**。故意不拿"刚才在哪儿点过一下"当落点：
    落点要么是明着指定的，要么就在最后面，老用户点底部那排「＋ 文字」的习惯
    一点都不变，也不会因为光标停在哪一段就偷偷插进正文中间。
  pageActiveBlockId：鼠标 / 光标最近落在哪张卡片上（"当前这一段"）。
    只用来高亮和插完滚动，不参与落点计算 —— 见 pageInsertAt()。
*/
let pageInsertAfterId = null;
let pageActiveBlockId = null;
/** 正在被按住拖的那一块；没在拖就是 null */
let pageDragId = null;
/** 拖拽打算落在第几位（「摘掉自己之后」那个数组里的下标） */
let pageDropAt = -1;
/** 拖拽期间的临时节点 / 句柄，松手和重画都要清干净 */
let pageDragBox = null;
let pageDropLine = null;
let pageDragRaf = 0;
let pageDragPointer = null;

/** 工作台里当前选中的节点（和 pageNode 是同一个东西，读起来更像页面） */
let studioNode = null;
/** 左栏搜索词 */
let studioSearch = '';
/** 独立页面工作台的搜索词 */
let soloSearch = '';
/** 上次在独立页面工作台看的是哪一页：来回切面板时别跳回第一条 */
let lastSoloNode = null;

let blockSeq = 0;
const newBlockId = (nodeId) => `${nodeId}-p${Date.now().toString(36)}${(blockSeq += 1)}`;

/** 打开工作台。传节点就定位到那一页，不传就用上次看的 / 第一个大板块。 */
async function openPagesView(node = null) {
  // 中间/右栏那几块控件可能正被「独立页面」工作台借走，先搬回来
  mountStudioHost('pages');
  markWorkspaceActive('pages');
  els.pagesModal.hidden = false;

  if (!boardsDraft) {
    els.pwList.textContent = '正在读取版块树…';
    try {
      const res = await fetch('/api/boards');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      boardsDraft = await res.json();
      boardsPristine = JSON.stringify(boardsDraft);
    } catch (err) {
      els.pwList.textContent = `读取失败：${err.message}`;
      return;
    }
  }

  /*
    时间轴也一起拉一把：「这一页用哪条轴」「每个块对应哪个时间点」
    都要它的列表才画得出来。拉不到不算致命 —— 那几个下拉退化成空的，
    别因为时间轴挂了就整个页面工作台打不开。
  */
  try {
    await loadTimelines();
  } catch {
    /* 忽略：没有时间轴照样能改页面 */
  }

  /*
    分类库也拉一把：「＋ 导航」那个块要列出所有大分类才勾得出来。
    同样拉不到不算致命 —— 块里会提示「先去导航面板建分类」。
  */
  try {
    await loadNavs();
  } catch {
    /* 忽略：没有分类库照样能改页面，只是导航块勾不了 */
  }

  /*
    默认留在普通页面上：独立页面已经有自己的面板了，在这儿选中它，
    左栏那棵树里又找不到它，看着像"什么都没选中"。
  */
  const want = node
    || (studioNode && studioNode.standalone !== true ? studioNode : null)
    || pickDefaultPage();
  // selectStudioPage 还是同一页时只重画、不重读，中间栏那份草稿不会被冲掉
  selectStudioPage(want);
}

/** 关掉工作台（块草稿不丢：没保存的改动本来就只在内存里） */
function closePagesView() {
  els.pagesModal.hidden = true;
  els.pwFrame.srcdoc = '';
}

/** 把整棵草稿树摊平，带上「在第几个、父级是谁」，方便换顺序 */
function flattenBoardNodes() {
  const out = [];
  const walk = (list, parentId, parentUrl, depth) => {
    list.forEach((node, index) => {
      const link = typeof node.link === 'string' ? node.link.trim() : '';
      const external = !!link;
      const seg = parentId && node.id && node.id.startsWith(`${parentId}-`)
        ? node.id.slice(parentId.length + 1)
        : node.id;
      const url = external ? link : node.href || (depth === 0 ? `/${seg}` : `${parentUrl}/${seg}`);
      out.push({ node, url, depth, list, index, external });
      // 链接版块是叶子：它没有页面，下面的东西也不该再算成页面
      if (external) return;
      walk(node.children ?? [], node.id, url, depth + 1);
    });
  };
  for (const board of boardsDraft?.boards ?? []) walk([board], null, '', 0);
  return out;
}

/** 页面清单：链接版块不是页面，不列在里面 */
function studioPages() {
  return flattenBoardNodes().filter((f) => !f.external);
}

/**
 * 打开工作台时默认选哪一页。
 * 优先普通页面：独立页面不挂在任何板块下，不该抢这个「默认打开」的位置
 * （真要编辑它，去「独立页面」工作台 —— 它有自己的面板）。
 */
function pickDefaultPage() {
  const all = studioPages();
  return (all.find((f) => f.node.standalone !== true) ?? all[0])?.node ?? null;
}

/**
 * 站内链接能不能落到一个真页面上。
 *
 * 只查 `/开头` 的：站外地址这边没联网查不了；带扩展名的（.pdf/.png…）
 * 当静态文件，也交给服务器。返回 'external' | 'ok' | 'missing'。
 */
function siteLinkStatus(link) {
  const s = String(link ?? '').trim();
  if (!s.startsWith('/')) return 'external';
  const clean = s.replace(/[?#].*$/, '');
  if (/\.\w{2,4}$/.test(clean)) return 'external';
  const pages = new Set();
  for (const f of studioPages()) pages.add(f.url.endsWith('/') ? f.url : `${f.url}/`);
  return pages.has(clean) || pages.has(`${clean}/`) ? 'ok' : 'missing';
}

/**
 * 换到某一页：把它的内容读进草稿，然后整屏重画。
 *
 * 两个「不丢草稿」的关键：
 *   · 换页之前先把当前这页没保存的块收进它自己的节点（commitPageBlocks）——
 *     不收的话，切走就再也找不回来了；
 *   · 还是同一页时**不重读** node.page —— 面板切来切去会重复选中同一页，
 *     每次重读都等于把中间栏里没保存的改动按原数据抹掉。
 */
function selectStudioPage(node) {
  if (!node) return;
  if (node === pageNode) {
    renderPageStudio();
    loadStudioFrame();
    return;
  }
  if (pageNode) commitPageBlocks();
  studioNode = node;
  pageNode = node;
  // 深拷一份块：没点保存之前不该动到原数据
  pageDraft = JSON.parse(JSON.stringify(node.page ?? []));
  // 换页了：上一页的插入落点和拖拽状态不该漂到这一页来
  resetPageBlockPlacement();
  renderPageStudio();
  loadStudioFrame();
}

function renderPageStudio() {
  if (!studioNode) return;
  const name = studioNode.title || studioNode.id || '未命名';
  els.pagesTitle.textContent = `页面 · ${name}`;
  if (studioNode.standalone === true) {
    lastSoloNode = studioNode;
    if (els.soloTitle) els.soloTitle.textContent = `独立页面 · ${name}`;
  }
  renderStudioTree();
  renderStudioStandalone();
  renderSoloList();
  renderStudioFields();
  renderPageEditor();
  renderStudioKids();
}

/* ---------- 左栏：页面清单 ---------- */

function renderStudioTree() {
  const box = els.pwList;
  box.textContent = '';

  /*
    独立页面**不在**这棵树里：它们不挂在任何板块下，
    在这棵树里出现只会让人以为「它属于哪个板块」。下面那张卡片是它们的入口。
  */
  const all = studioPages().filter((f) => f.node.standalone !== true);
  const kw = studioSearch.trim().toLowerCase();
  const shown = kw
    ? all.filter((f) => (f.node.title || '').toLowerCase().includes(kw) || f.url.toLowerCase().includes(kw))
    : all;

  if (!shown.length) {
    const li = document.createElement('li');
    li.className = 'pw-tree__empty';
    li.textContent = '没有匹配的页面';
    box.appendChild(li);
    return;
  }

  for (const f of shown) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pw-tree__item';
    if (f.node === studioNode) btn.classList.add('is-active');
    btn.style.paddingLeft = `${8 + f.depth * 14}px`;

    const name = document.createElement('span');
    name.className = 'pw-tree__name';
    name.textContent = f.node.title || '(未命名)';

    const meta = document.createElement('em');
    meta.className = 'pw-tree__url';
    meta.textContent = (f.node.page ?? []).length ? `${f.url} · ${f.node.page.length} 块` : f.url;

    btn.append(name, meta);
    btn.addEventListener('click', () => selectStudioPage(f.node));
    li.appendChild(btn);
    box.appendChild(li);
  }
}

/* ---------- 独立页面（专属工作台） ----------

   用户要的是「写文章限制太多，不如直接写页面」，但页面一直以来
   必须挂在某个板块下才建得出来。独立页面就是解这个的：

   · 数据上是 `home-boards.json` 里一个**顶层节点** + `standalone: true`；
   · 页面照常生成，地址还是 `/<id>/`（href 可以覆盖）；
   · 但它**不被任何列表收录** —— 首页那两张卡片、右上角目录树、
     任何页面的子版块列表、sitemap 都没有它；
   · 所以它只能靠别处挂的链接点进来（正文链接 / 地图图钉 / 时间轴跳转地址），
     于是「地址好拿、好复制」就是这一节最要紧的事。

   以前它们挤在「页面」工作台左栏底下那一小块里，页面一多就翻不动。
   现在有自己的面板（#solo-modal）：左边是可搜索的清单，中间改标题 / 地址 /
   正文块，右边是这一页的样子。数据还是 boardsDraft 里那些顶层节点，
   和「页面」工作台**共用同一份**；中间和右栏的控件是整块搬过来的
   （见 mountStudioHost），所以两边的行为永远一样，不会各写一套。
   --------------------------------------------------------------- */

/** 独立页面：顶层、`standalone === true` 的那些节点 */
const standaloneBoards = () => (boardsDraft?.boards ?? []).filter((b) => b && b.standalone === true);

/** 整份数据里用过的所有 id（板块、子版块、独立页面共用同一层命名空间） */
function allBoardIds() {
  const ids = new Set();
  const walk = (list) => {
    for (const n of list ?? []) {
      if (n?.id) ids.add(String(n.id));
      walk(n?.children);
    }
  };
  walk(boardsDraft?.boards);
  return ids;
}

/** 名字 → 能当地址用的 id 片段（只留小写字母、数字、横杠；中文之类留不下就给空串） */
const slugifyId = (s) =>
  String(s ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

/**
 * 给新建的独立页面起个 id。
 * 名字是英文/数字就拿它当 id（地址 /about/ 又短又好记），中文之类留不下
 * 就退回一个短的随机 id；两条路都保证**全文件唯一**。
 *
 * 注意：id 只在建的这一刻定，之后**改名不改 id** —— 地址一变，
 * 别处已经粘好的链接就全断了（和板块那套「不用标题当 id」一个道理）。
 */
function newStandaloneId(title) {
  const used = allBoardIds();
  const base = slugifyId(title) || `page-${Date.now().toString(36)}`;
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

/** 某个节点（草稿里）现在的站内地址，带尾斜杠 */
function nodeUrl(node) {
  const f = flattenBoardNodes().find((x) => x.node === node);
  const url = f?.url || `/${node?.id ?? ''}`;
  return url.endsWith('/') ? url : `${url}/`;
}

/**
 * 把一段字复制进剪贴板。
 *
 * `navigator.clipboard` 在 `http://127.0.0.1` 上算安全上下文，一般能用；
 * 用不了（浏览器不给权限、页面没焦点、老浏览器）就**把那段字选中**，
 * 让人自己按 Ctrl+C —— 地址复制不了就等于白显示，总得留条路。
 */
function copyText(text, el) {
  const fallback = () => {
    try {
      const sel = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(el);
      sel.removeAllRanges();
      sel.addRange(range);
      toast(`剪贴板用不了（浏览器不让），地址已经选中了，按 Ctrl+C：${text}`, true);
    } catch {
      toast(`复制失败，地址在这儿：${text}`, true);
    }
  };
  let p = null;
  try {
    if (navigator.clipboard?.writeText) p = navigator.clipboard.writeText(text);
  } catch {
    p = null;
  }
  if (p && typeof p.then === 'function') {
    p.then(() => toast(`地址已复制：${text}`), fallback);
    return;
  }
  fallback();
}

/**
 * 独立页面清单里的一行：点一下选中它，右边的「删除」删掉它。
 *
 * 改名 / 改地址**不**放在行里做 —— 每一行都带输入框，几十页就挤成一团，
 * 反而更翻不动（那正是要被改掉的老毛病）。那些字段在中间栏，选中了改。
 */
function soloRow(node) {
  const li = document.createElement('li');
  li.className = 'solo__row';
  li.dataset.soloId = node.id;

  const pick = document.createElement('button');
  pick.type = 'button';
  pick.className = 'solo__item';
  if (node === studioNode) pick.classList.add('is-active');
  pick.title = '选中这一页：中间改标题 / 地址 / 正文块，右边看效果';

  const name = document.createElement('span');
  name.className = 'solo__name';
  name.textContent = node.title || '(未命名)';

  const url = document.createElement('em');
  url.className = 'solo__urltag';
  const blocks = Array.isArray(node.page) ? node.page.length : 0;
  url.textContent = blocks ? `${nodeUrl(node)} · ${blocks} 块` : nodeUrl(node);

  pick.append(name, url);
  pick.addEventListener('click', () => selectSoloPage(node));

  const del = document.createElement('button');
  del.type = 'button';
  del.className = 'btn btn--ghost boardedit__mini boardedit__del solo__del';
  del.textContent = '删除';
  del.title = (node.children ?? []).length
    ? '会连同它下面的子版块一起删掉'
    : '删掉这一页（别处链到它的链接会变成 404）';
  del.addEventListener('click', () => deleteStandalone(node));

  li.append(pick, del);
  return li;
}

/** 独立页面清单：按标题 / 地址 / id 筛，一共几条一眼看得出来 */
function renderSoloList() {
  const box = els.soloList;
  if (!box) return;
  box.textContent = '';
  const solos = standaloneBoards();
  if (els.soloCount) els.soloCount.textContent = `${solos.length} 个`;

  const kw = soloSearch.trim().toLowerCase();
  const shown = kw
    ? solos.filter((n) => String(n.title ?? '').toLowerCase().includes(kw)
      || String(n.id ?? '').toLowerCase().includes(kw)
      || String(n.href ?? '').toLowerCase().includes(kw)
      || nodeUrl(n).toLowerCase().includes(kw))
    : solos;

  if (!shown.length) {
    const li = document.createElement('li');
    li.className = 'solo__empty';
    li.textContent = solos.length
      ? `没有匹配「${soloSearch.trim()}」的页面`
      : '还没有独立页面。上面填个名字、点「＋ 新建」就有了。';
    box.appendChild(li);
    return;
  }
  for (const node of shown) box.appendChild(soloRow(node));
}

/** 在独立页面面板里选中一页 */
function selectSoloPage(node) {
  if (!node) return;
  lastSoloNode = node;
  // 里面会连清单、字段、正文块、右栏预览一起重画
  selectStudioPage(node);
  if (els.soloTitle) els.soloTitle.textContent = `独立页面 · ${node.title || node.id || '未命名'}`;
}

/** 删掉一条独立页面（下面还挂着子版块时要用户点一下头） */
function deleteStandalone(node) {
  if ((node.children ?? []).length
    && !confirm(`「${node.title || node.id}」下面还有 ${node.children.length} 个子版块，一起删掉吗？`)) {
    return;
  }
  const i = (boardsDraft?.boards ?? []).indexOf(node);
  if (i < 0) return;
  boardsDraft.boards.splice(i, 1);
  markStudioDirty();
  if (node === pageNode) {
    /*
      删的正好是手上这一页：换到剩下第一条独立页面。
      一条都不剩就把中间栏清空 —— 不清的话，「保存」会把别的页面给存了。
    */
    if (lastSoloNode === node) lastSoloNode = null;
    const next = standaloneBoards()[0] ?? null;
    if (next) selectSoloPage(next);
    else clearStudioSelection();
  } else {
    renderStudioFields();
  }
  renderSoloList();
  renderStudioStandalone();
  renderStudioTree();
}

/** 一条独立页面都不剩时：把中间栏清干净，别留着上一页的字段 */
function clearStudioSelection() {
  // 清之前先把手上这页没保存的块收进它自己的节点 —— 否则从这里回到「页面」工作台，那页的改动就白改了
  if (pageNode) commitPageBlocks();
  studioNode = null;
  pageNode = null;
  pageDraft = [];
  resetPageBlockPlacement();
  if (els.soloTitle) els.soloTitle.textContent = '独立页面';
  els.pwFields.textContent = '';
  els.pageEditor.textContent = '';
  // 栏底那排「＋ …」也清掉（两条底栏都清）：没选页面时它没有落点，留着点下去会插进空气里
  for (const box of [els.pwPalette, els.soloPalette]) if (box) box.textContent = '';
  els.pwKids.textContent = '';
  els.pwUrl.textContent = '—';
  els.pwStatus.textContent = '';
  els.pwStatus.classList.remove('is-dirty');
  els.pwFrame.srcdoc = '';
}

/** 左栏上面那个「＋ 新建」：填个名字就建一条，建完立刻选中、名字就能接着敲 */
function createStandalone(input) {
  if (!boardsDraft) return null;
  const wanted = input.value.trim();
  const pageTitle = wanted || '新独立页面';
  const node = { id: newStandaloneId(pageTitle), title: pageTitle, standalone: true, page: [] };
  // 放到最前面：刚建的在最上面，一眼看到
  boardsDraft.boards.unshift(node);
  input.value = '';
  markStudioDirty();
  // 新建的别被搜索词挡在清单外面
  soloSearch = '';
  if (els.soloSearch) els.soloSearch.value = '';
  selectSoloPage(node);
  // 名字选中，接着敲字就是改名
  const nameIn = els.pwFields.querySelector('input');
  nameIn?.focus();
  nameIn?.select?.();
  return node;
}

/** 打开独立页面工作台。传节点就定位到那一页，不传就接着上次看的那一页。 */
async function openSoloView(node = null) {
  mountStudioHost('solo');
  markWorkspaceActive('solo');
  els.soloModal.hidden = false;

  if (!boardsDraft) {
    els.soloList.textContent = '正在读取版块树…';
    try {
      const res = await fetch('/api/boards');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      boardsDraft = await res.json();
      boardsPristine = JSON.stringify(boardsDraft);
    } catch (err) {
      els.soloList.textContent = `读取失败：${err.message}`;
      return;
    }
  }

  // 时间轴、分类库：中间栏那几个下拉要它们才画得出来；拉不到不影响改页面
  try {
    await loadTimelines();
  } catch {
    /* 忽略 */
  }
  try {
    await loadNavs();
  } catch {
    /* 忽略 */
  }

  const solos = standaloneBoards();
  if (els.soloSearch) els.soloSearch.value = soloSearch;

  /*
    选中哪一页：显式指定的 > 上次在这个面板看的那一页 > 手上正编辑的
    （它本来就是独立页面时）> 第一页。一条都没有就清空中间栏。
  */
  const want = node
    || (solos.includes(lastSoloNode) ? lastSoloNode : null)
    || (studioNode && studioNode.standalone === true ? studioNode : null)
    || solos[0]
    || null;
  if (want) selectSoloPage(want);
  else clearStudioSelection();
  renderSoloList();
}

/** 关掉独立页面工作台（草稿不丢：改动就在 boardsDraft 里） */
function closeSoloView() {
  if (els.soloModal) els.soloModal.hidden = true;
  els.pwFrame.srcdoc = '';
  // 控件搬回「页面」工作台，免得下次打开那边中间栏是空的
  if (studioHost === 'solo') mountStudioHost('pages');
}

/* ---------- 两个工作台共用同一套编辑控件 ----------

   「页面」和「独立页面」的中间栏、右栏、状态栏是**同一批 DOM 节点**：
   打开哪个面板就把它们 appendChild 到哪个面板里去 —— 搬的是节点本身，不是复制。
   这样 boardsDraft / pageDraft / #page-editor 只有一份，
   两个面板不可能显示得不一样，也不用维护第二套渲染函数。

   搬回去靠事先插好的锚点。不能用记下来的 nextSibling 还原：
   下一个兄弟自己也被搬走了，insertBefore 会因为参照节点不在父节点下直接抛错。
   --------------------------------------------------------------- */

/** 'pages' | 'solo'：这批共用控件现在挂在哪个面板里 */
let studioHost = 'pages';
const STUDIO_MOVERS = [];

function initStudioAnchors() {
  /*
    搬过去的落点：字段 / 内容块 / 子版块 → 独立页面那边的 .pstudio__scroll（那层才是会滚的）。
    栏底那条「＋ 文字 / …」不搬 —— 两个面板各有一条空的底栏，renderPageEditor 往
    当前那条里画（见 activePalette），搬容器会把它套成两层。
    2026-11-25 起中栏分成了「滚的那叠」+「不滚的底栏」两层，落点也得分开写：
    全塞进 #solo-edit-col 的话，底栏会被那层 overflow: hidden 裁掉。
  */
  const pairs = [
    [els.pwFields, els.soloScroll],
    [els.pwContentBlock, els.soloScroll],
    [els.pwKidsBlock, els.soloScroll],
    [els.pwPreviewHead, els.soloPreviewCol],
    [els.pwFrameWrap, els.soloPreviewCol],
    [els.pwActions, els.soloPanel],
  ];
  for (const [el, dest] of pairs) {
    if (!el || !el.parentNode || !dest) continue;
    const anchor = document.createElement('span');
    anchor.className = 'studio-anchor';
    el.parentNode.insertBefore(anchor, el);
    STUDIO_MOVERS.push({ el, anchor, dest });
  }
}

function mountStudioHost(which) {
  if (which === studioHost || !STUDIO_MOVERS.length) return;
  for (const m of STUDIO_MOVERS) {
    if (which === 'solo') m.dest.appendChild(m.el);
    else if (m.anchor.parentNode) m.anchor.parentNode.insertBefore(m.el, m.anchor);
  }
  studioHost = which;
  /* 底栏不搬容器：换工作面时把两条都清掉，紧接着的 renderPageEditor 往对的那条重画 */
  for (const box of [els.pwPalette, els.soloPalette]) if (box) box.textContent = '';
  paintWorkspaceSwitch();
}

/** 这排「＋ 文字 / …」现在该画进哪条底栏：两个工作台各有一条（都钉在栏底） */
function activePalette() {
  return (studioHost === 'solo' ? els.soloPalette : els.pwPalette) || els.pwPalette;
}

/**
 * 「页面」工作台左栏底下那一小块：现在只是个入口卡片。
 * 清单本身搬去了独立页面工作台 —— 在这儿塞一整列（还要挨个改名改地址）
 * 正是「页面一多就翻不动」的老毛病，不如让出一个按钮直接跳过去。
 */
function renderStudioStandalone() {
  const box = els.pwSolo;
  if (!box) return;
  box.textContent = '';
  const solos = standaloneBoards();

  const head = document.createElement('div');
  head.className = 'pw-solo__head';
  const title = document.createElement('span');
  title.className = 'pw-solo__title';
  title.textContent = '独立页面';
  const count = document.createElement('em');
  count.className = 'pw-solo__count';
  count.textContent = solos.length ? `${solos.length} 个` : '还没有';
  head.append(title, count);
  box.appendChild(head);

  const jump = document.createElement('button');
  jump.type = 'button';
  jump.className = 'btn btn--ghost boardedit__mini pw-solo__jump';
  jump.id = 'pw-solo-jump';
  jump.textContent = '打开独立页面工作台 ›';
  jump.title = '独立页面有自己的编辑窗：可搜索的清单 + 标题 / 地址 / 正文块，页面多了也好翻';
  jump.addEventListener('click', () => openWorkspace('solo'));
  box.appendChild(jump);

  const hint = document.createElement('p');
  hint.className = 'hint pw-solo__hint';
  hint.textContent =
    '不显示在任何板块下：首页卡片、右上角目录树、别人的子版块列表、sitemap 里都没有它，页面本身照常生成。只能靠你在别处挂的链接点进来。';
  box.appendChild(hint);
}

/* ---------- 中栏（上）：这一页自己的字段 ---------- */

function pwField(labelText, control, hint) {
  const wrap = document.createElement('label');
  wrap.className = 'pw-field';
  // 给测试和以后的脚本一个稳定的抓手，别靠"第几个 input"去猜
  wrap.dataset.field = labelText;
  const cap = document.createElement('span');
  cap.className = 'pw-field__label';
  cap.textContent = labelText;
  wrap.append(cap, control);
  if (hint) {
    const h = document.createElement('span');
    h.className = 'pw-field__hint';
    h.textContent = hint;
    wrap.appendChild(h);
  }
  return wrap;
}

function renderStudioFields() {
  const node = studioNode;
  const box = els.pwFields;
  box.textContent = '';

  const grid = document.createElement('div');
  grid.className = 'pw-grid';

  grid.appendChild(pwField('名称', boardInput(node.title ?? '', '这一页叫什么', (v) => {
    node.title = v;
    els.pagesTitle.textContent = `页面 · ${v || node.id || '未命名'}`;
    if (node.standalone === true && els.soloTitle) {
      els.soloTitle.textContent = `独立页面 · ${v || node.id || '未命名'}`;
    }
    renderStudioTree();
    // 独立页面清单里那一行的名字也跟着变（重建清单不会动到正在打字的这个框）
    renderSoloList();
    markStudioDirty();
  })));

  grid.appendChild(pwField('副标题', boardInput(node.subtitle ?? '', '可留空（面板标题旁边那行小字）', (v) => {
    node.subtitle = v;
    markStudioDirty();
  })));

  grid.appendChild(pwField('地址', boardInput(node.href ?? '', '留空 = 按 id 自动生成', (v) => {
    node.href = v.trim();
    markStudioDirty();
    renderStudioTree();
    renderSoloList();
  }), node.href ? '用的是你写的这个地址' : `现在自动生成的是 ${flattenBoardNodes().find((f) => f.node === node)?.url ?? '—'}`));
  /*
    上方那行位置链接（面包屑）点它去哪。
    默认 = 这一项自己那一页；填了就改去这个地址 —— hero 里那个「← 返回 X」也一起跟着变
    （两处标的是同一件事）。用户原话：「上方会有可以点击的纷湖二字 如果预留了点击位
    那么请加入可以编辑点击跳转到的链接的接口」。
  */
  const crumbOwn = flattenBoardNodes().find((f) => f.node === node)?.url ?? '—';
  grid.appendChild(pwField('上方位置链接', withAnchorPick(boardInput(node.crumbHref ?? '', '留空 = 回它自己那一页', (v) => {
    const s = v.trim();
    if (s) node.crumbHref = s;
    else delete node.crumbHref;
    markStudioDirty();
  })), `子页面正文上方那行「… › 这一项 › 当前页」里点它去哪（站内路径 / 外链都行）；留空 = ${crumbOwn}`));

  const layoutSel = pageSelect(LAYOUTS, node.layout ?? '', (v) => {
    if (v) node.layout = v;
    else delete node.layout;
    markStudioDirty();
  });
  layoutSel.title = LAYOUT_HINT;
  grid.appendChild(pwField('版式', layoutSel, LAYOUT_HINT));

  /*
    时间轴：这一页用哪条轴，以及这一页自己认领哪个时间点/时间段。
    ⚠ 2026-11-19 起是**三态**（站长：「默认为所有页面都套上花娅年代记的时间轴…
       后续新建页面也是一样默认有…但是可以手动改」，站点那边见 utils/timelines.ts
       的 pageTimeline）：
         · 不写这个字段 → 默认「花娅年代记」
         · 空串 ''      → 这一页明确不要时间轴
         · 具体 id      → 用指定的那条
    所以下拉里有「默认 / 不显示 / 具体某一条」三种，不能再用"空 = 没有"。
    换了轴，之前认领的点/段都是旧轴上的 id，留着就是悬空的，所以一并清掉。
  */
  const tlOptions = [['__default__', '默认（花娅年代记）'], ['__none__', '不显示']].concat(
    (timelinesDraft?.timelines ?? []).map((t) => [t.id, t.title])
  );
  const tlCurrent = node.timeline === undefined ? '__default__' : node.timeline === '' ? '__none__' : node.timeline;
  const tlSel = pageSelect(tlOptions, tlCurrent, (v) => {
    if (v === '__default__') delete node.timeline;
    else if (v === '__none__') node.timeline = '';
    else node.timeline = v;
    delete node.timePoint;
    delete node.timeSpan;
    markStudioDirty();
    renderStudioFields();
    renderPageEditor();
  });
  grid.appendChild(
    pwField('时间轴', tlSel, timelinesDraft?.timelines?.length
      ? '不填就是「花娅年代记」，想换一条就选别的，选「不显示」这一页就没有'
      : '还没有时间轴 —— 先到顶栏「时间轴」里建一条')
  );

  if (node.timeline !== '') {
    const claim = timeSelect(() => readTime(node), (v) => {
      writeTime(node, v);
      markStudioDirty();
    });
    grid.appendChild(
      pwField('本页认领', claim, '打开这一页时时间轴默认停在这儿；也用在它作为卡片出现在上一页的时候')
    );
  }

  const cover = pwField('封面图', boardCoverControl(node, () => {
    markStudioDirty();
    renderStudioFields();
  }), '卡片上的那张图；没传就用渐变兜底');

  const idLine = document.createElement('div');
  idLine.className = 'pw-field';
  const idCap = document.createElement('span');
  idCap.className = 'pw-field__label';
  idCap.textContent = '标识 id';
  const idVal = document.createElement('code');
  idVal.className = 'pw-field__id';
  idVal.textContent = node.id || '（保存后自动生成）';
  idVal.title = '文章归类靠它；换父级也不会变，别手改';
  idLine.append(idCap, idVal);

  grid.append(cover, idLine);
  box.appendChild(grid);

  // 上一级：一键跳到父页面，省得在左栏里翻
  const all = flattenBoardNodes();
  const me = all.find((f) => f.node === node);
  const parentRow = document.createElement('div');
  parentRow.className = 'pw-parent';
  const up = document.createElement('button');
  up.type = 'button';
  up.className = 'btn btn--ghost boardedit__mini';
  up.textContent = '← 上一级';
  if (me && me.depth > 0) {
    const parent = all.find((f) => f.node !== node && (node.id ?? '').startsWith(`${f.node.id}-`)
      && f.depth === me.depth - 1);
    up.disabled = !parent;
    if (parent) up.addEventListener('click', () => selectStudioPage(parent.node));
  } else {
    up.disabled = true;
  }
  parentRow.appendChild(up);
  box.appendChild(parentRow);
}

/* ---------- 中栏（下）：这一页的子版块 ---------- */

function renderStudioKids() {
  const box = els.pwKids;
  box.textContent = '';
  const kids = studioNode.children ?? (studioNode.children = []);

  if (!kids.length) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = '这一页下面还没有子版块。点下面的「＋ 加一个子版块」就能加一个属于自己的子页面。';
    box.appendChild(p);
    return;
  }

  kids.forEach((kid, i) => {
    const row = document.createElement('div');
    row.className = 'pw-kid';
    row.dataset.kidIndex = String(i);
    const isLink = !!(kid.link && String(kid.link).trim());
    if (isLink) row.classList.add('pw-kid--link');

    // 第一行：名字 + 一排操作
    const top = document.createElement('div');
    top.className = 'pw-kid__top';

    const name = boardInput(kid.title ?? '', '子版块名字', (v) => {
      kid.title = v;
      markStudioDirty();
      renderStudioTree();
    });
    name.classList.add('pw-kid__name');

    /*
      链接版块：填了地址就不再有自己的页面，点它是直接跳走。
      地址只在这里出现，页面上不显示 —— 卡片上只有名字和封面图。
    */
    const linkInput = boardInput(kid.link ?? '', '链接（填了就点它跳走，不再是页面）', (v) => {
      const was = !!(kid.link && String(kid.link).trim());
      const now = !!v.trim();
      if (now) kid.link = v;
      else delete kid.link;
      markStudioDirty();
      // 从「普通」变「链接」或反过来，整行都要重画（按钮不一样）
      if (was !== now) renderStudioKids();
      renderStudioTree();
    });
    linkInput.classList.add('pw-kid__link');
    linkInput.type = 'url';

    const shape = pageSelect(CARD_SHAPES_OR, kid.cardShape ?? '', (v) => {
      if (v) kid.cardShape = v;
      else delete kid.cardShape;
      markStudioDirty();
    });
    const size = pageSelect(CARD_SIZES_OR, kid.cardSize ?? '', (v) => {
      if (v) kid.cardSize = v;
      else delete kid.cardSize;
      markStudioDirty();
    });
    shape.title = '这一项作为卡片出现时的横竖比例（空着就跟「子页面」块的默认值）';
    size.title = '这一项作为卡片出现时的大小档位（大/中/小）';

    /*
      具体像素宽高。档位（大中小）只是粗调，用户要的是「这张卡太大了，
      改成 300×80」——那就得能填数字。填了就盖过档位。
    */
    const numInput = (key, ph) => {
      const el = document.createElement('input');
      el.type = 'number';
      el.className = 'input pw-kid__px';
      el.min = '20';
      el.max = '2400';
      el.step = '1';
      el.placeholder = ph;
      el.value = kid[key] ? String(kid[key]) : '';
      el.title = key === 'cardW' ? '卡片宽度（像素），空着就自动' : '卡片高度（像素），空着就自动';
      el.addEventListener('input', () => {
        const n = Number(el.value);
        if (el.value === '' || !Number.isFinite(n)) delete kid[key];
        else kid[key] = Math.round(n);
        markStudioDirty();
      });
      return el;
    };
    const pxW = numInput('cardW', '宽自动');
    const pxH = numInput('cardH', '高自动');

    const up = document.createElement('button');
    up.type = 'button';
    up.className = 'btn btn--ghost boardedit__mini';
    up.textContent = '↑';
    up.title = '往前挪';
    up.disabled = i === 0;
    up.addEventListener('click', () => {
      [kids[i - 1], kids[i]] = [kids[i], kids[i - 1]];
      markStudioDirty();
      renderStudioKids();
      renderStudioTree();
    });

    const down = document.createElement('button');
    down.type = 'button';
    down.className = 'btn btn--ghost boardedit__mini';
    down.textContent = '↓';
    down.title = '往后挪';
    down.disabled = i === kids.length - 1;
    down.addEventListener('click', () => {
      [kids[i + 1], kids[i]] = [kids[i], kids[i + 1]];
      markStudioDirty();
      renderStudioKids();
      renderStudioTree();
    });

    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'btn btn--ghost boardedit__mini';
    open.textContent = '编辑这一页 ›';
    open.title = '切到它自己的页面继续改';
    open.hidden = isLink; // 链接版块没有自己的页面可编辑
    open.addEventListener('click', () => selectStudioPage(kid));

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'btn btn--ghost boardedit__mini boardedit__del';
    del.textContent = '删除';
    del.title = (kid.children ?? []).length ? '会连同它下面的子版块一起删掉' : '删掉这一项';
    del.addEventListener('click', () => {
      if ((kid.children ?? []).length
        && !confirm(`「${kid.title || '这一项'}」下面还有 ${kid.children.length} 个子版块，一起删掉吗？`)) {
        return;
      }
      kids.splice(i, 1);
      markStudioDirty();
      renderStudioKids();
      renderStudioTree();
    });

    const cover = boardCoverControl(kid, () => {
      markStudioDirty();
      renderStudioKids();
    });

    // 第二行：封面 + 单张卡的比例、档位、像素宽高
    const bar = document.createElement('div');
    bar.className = 'pw-kid__bar';
    const shapeLabel = document.createElement('label');
    shapeLabel.className = 'pw-mini';
    shapeLabel.append('比例', shape);
    const sizeLabel = document.createElement('label');
    sizeLabel.className = 'pw-mini';
    sizeLabel.append('大小', size);
    const pxWrap = document.createElement('span');
    pxWrap.className = 'pw-mini';
    pxWrap.append('尺寸', pxW, '×', pxH, 'px');
    bar.append(cover, shapeLabel, sizeLabel, pxWrap);

    /*
      这一项认领的时间点/时间段。
      两个用处：它作为卡片出现在这一页时，滚到它就停在那一点；
      点进它自己的页面，时间轴默认也停在那儿。
      链接版块没有自己的页面，只影响卡片那一下。
    */
    if (!isLink) {
      const tlLabel = document.createElement('label');
      tlLabel.className = 'pw-mini pw-mini--tl';
      tlLabel.append('时间', timeSelect(() => readTime(kid), (v) => {
        writeTime(kid, v);
        markStudioDirty();
      }));
      bar.appendChild(tlLabel);
    }

    if (isLink) {
      const badge = document.createElement('span');
      badge.className = 'pw-kid__badge';
      badge.textContent = '↗ 链接版块：点它直接跳走，页面上不显示这个地址';
      bar.appendChild(badge);

      /*
        站内链接顺手查一下：填了 `/xxx` 但站里没有这一页的话，
        点下去就是 404 —— 与其等发布完才发现，不如现在就标出来。
      */
      if (siteLinkStatus(kid.link) === 'missing') {
        const warn = document.createElement('span');
        warn.className = 'pw-kid__warn';
        warn.textContent = `⚠ 站内没有「${String(kid.link).trim()}」这一页，点它会 404`;
        bar.appendChild(warn);
      }
    }

    top.append(name, up, down, open, del);
    row.append(top, linkInput, bar);
    box.appendChild(row);
  });
}

/** 工作台里的改动只是内存里的草稿，提示一句，免得以为已经存了 */
function markStudioDirty() {
  els.pwStatus.textContent = '有改动没保存';
  els.pwStatus.classList.add('is-dirty');
}

/* ---------- 右栏：预览 ---------- */

/** 这一页现在（草稿里）的地址 */
function studioUrl() {
  const f = flattenBoardNodes().find((x) => x.node === studioNode);
  const url = f?.url || '/';
  return url.endsWith('/') ? url : `${url}/`;
}

/** 把这一页的 HTML 抓过来塞进 srcdoc（同源，方便以后做点选） */
async function loadStudioFrame({ keepStatus = false } = {}) {
  const url = studioUrl();
  els.pwUrl.textContent = url;
  if (!keepStatus) {
    els.pwStatus.textContent = '';
    els.pwStatus.classList.remove('is-dirty');
  }
  try {
    const res = await fetch(`/api/preview?path=${encodeURIComponent(url)}`, { cache: 'no-store' });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      let msg = `HTTP ${res.status}`;
      try {
        msg = JSON.parse(detail).error || msg;
      } catch { /* 不是 JSON 就用状态码 */ }
      throw new Error(msg);
    }
    let html = await res.text();
    // srcdoc 没有自己的地址，相对路径要靠 <base> 指回预览服务
    html = html.replace(/<head([^>]*)>/i, `<head$1><base href="${PREVIEW_URL}${url}">`);
    els.pwFrame.srcdoc = html;
  } catch (err) {
    els.pwFrame.srcdoc = `<body style="font:14px/1.8 system-ui;padding:24px;color:#b4443a">
      载入这一页失败：${String(err.message).replace(/[<>&]/g, '')}<br>
      先在启动器里点「看效果」把预览服务（4321）起起来。</body>`;
  }
}

/** 保存：写盘 → 重新构建 → 刷新预览 */
async function saveStudio() {
  if (!studioNode) return;
  commitPageBlocks();
  els.pageSave.disabled = true;
  els.pwStatus.textContent = '正在保存…';
  els.pwStatus.classList.remove('is-dirty');
  try {
    const ok = await saveBoards({ silent: true });
    if (!ok) throw new Error('写入 home-boards.json 失败');

    els.pwStatus.textContent = '正在重新构建…';
    const res = await fetch('/api/build', { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error(data.error || `构建失败 HTTP ${res.status}`);

    // 顺序要紧：先把预览刷新了，再写状态栏 ——
    // loadStudioFrame 会把状态清掉，反过来的话「已保存」一闪就没了。
    await loadStudioFrame({ keepStatus: true });
    els.pwStatus.textContent = `已保存并重新构建（${data.ms} ms）`;
    toast('页面已保存，右边就是最新效果');
    renderStudioTree();
    renderStudioFields();
  } catch (err) {
    els.pwStatus.textContent = `出错了：${err.message}`;
    els.pwStatus.classList.add('is-dirty');
    toast(`保存失败：${err.message}`, true);
  } finally {
    els.pageSave.disabled = false;
  }
}

function pageSelect(options, value, onChange) {
  const sel = document.createElement('select');
  sel.className = 'input';
  for (const [v, label] of options) {
    const o = document.createElement('option');
    o.value = v;
    o.textContent = label;
    sel.appendChild(o);
  }
  sel.value = value;
  sel.addEventListener('change', () => onChange(sel.value));
  return sel;
}

/**
 * 划分线的默认颜色。
 * 最早那版划分线是写死橙黄一根，现在改成一条线一个色，
 * 但老数据（还有刚画上去还没改色的新线）仍然用它，所见即所得。
 */
const MAP_LINE_DEFAULT_COLOR = '#ffb43c';

/**
 * 编辑器里「下一次画线用什么颜色」。
 * 放在模块级：地图编辑区每次重画都会重建 DOM，颜色得活过这一轮重建，
 * 不然挑好的色一刷新就弹回默认，画三条线要挑三次。
 */
let mapDrawColor = MAP_LINE_DEFAULT_COLOR;

/** `#rrggbb` → [r, g, b]；认不出来就给默认线色，不抛错 */
function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex || '').trim());
  if (!m) return [255, 180, 60];
  return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
}

/** [r, g, b] → `#rrggbb`，越界的夹回 0~255，省得存出个非法颜色 */
function rgbToHex(r, g, b) {
  const c = (v) =>
    Math.max(0, Math.min(255, Math.round(Number(v) || 0)))
      .toString(16)
      .padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

/**
 * 「填 RGB 挑颜色」那一套：一个取色块 + 三个 0~255 的数字框，两边双向同步。
 *
 * 取色块是浏览器自带的调色板（本来就是按 RGB 调的），数字框则是给
 * 「我知道要 #1e90ff，不想在色轮上摸」的场合准备的。挑完立刻回调，
 * 预览图和线路清单会跟着变。
 */
function rgbColorField(getHex, setHex, opts = {}) {
  const wrap = document.createElement('span');
  wrap.className = 'pmap-edit__color' + (opts.compact ? ' pmap-edit__color--compact' : '');

  const swatch = document.createElement('input');
  swatch.type = 'color';
  swatch.className = 'pmap-edit__swatch';
  swatch.value = getHex();
  swatch.title = '点开挑颜色（也可以直接填右边的 R / G / B）';

  const boxes = ['R', 'G', 'B'].map((name) => {
    const box = document.createElement('input');
    box.type = 'number';
    box.min = '0';
    box.max = '255';
    box.step = '1';
    box.className = 'input pmap-edit__rgb';
    box.title = name;
    box.setAttribute('aria-label', `线色 ${name}`);
    return box;
  });

  /** 把三个数字框刷成当前颜色。值没变就不写，免得手动输入时光标被顶到末尾 */
  const paint = () => {
    const rgb = hexToRgb(swatch.value);
    boxes.forEach((box, i) => {
      const v = String(rgb[i]);
      if (box.value !== v) box.value = v;
    });
  };

  /** 统一入口：不管从哪边改的，先归一化成合法颜色，再同步两边、回调出去 */
  const push = (hex) => {
    const clean = rgbToHex(...hexToRgb(hex));
    swatch.value = clean;
    paint();
    setHex(clean);
  };

  paint();
  swatch.addEventListener('input', () => push(swatch.value));
  for (const box of boxes) {
    box.addEventListener('input', () => push(rgbToHex(...boxes.map((b) => b.value))));
    // 手敲的时候不打断，等离开这个框再把越界的值夹回来
    box.addEventListener('blur', () => push(rgbToHex(...boxes.map((b) => b.value))));
  }

  wrap.append(swatch, ...boxes);
  return wrap;
}

/**
 * 地图块的编辑区。
 *
 * 地图是**分页**的：上面一排页签切页，每页各有自己的图、图钉、划分线和简介。
 *
 * 一页的编辑区分四块：
 *   1. 选这一页的图（复用图片块那套上传 / 压缩）
 *   2. 简介输入（显示在地图下面）
 *   3. 一张可以点的预览图 —— 在图上**点一下**钉图钉，**拖一下**画区域划分线
 *   4. 图钉清单（类型 / 名字 / 跳转地址）和划分线清单（颜色 / 删除）
 *
 * 位置一律存百分比（0~100）。预览图和页面上显示的大小不一样也没关系，
 * 只要按图的宽高算比例，钉出来的点就是同一个地方。
 */
function mapFields(block) {
  const wrap = document.createElement('div');
  wrap.className = 'pmap-edit';

  /*
    来源二选一（2026-11-02）：
      · 老样子：自己传图 + 图钉 / 划分线（下面那一整套）；
      · **站内地图**：从 Xaero 导出的那几张里选一张，道路/地点是在地图编辑器里画的
        （存的是世界坐标，重新导出底图不用重画）。
    选了站内地图之后，下面那套"传图 + 图钉"就不用管了，所以给一句提示。
  */
  {
    const row = document.createElement('div');
    row.className = 'pblock-edit__row';
    const label = document.createElement('b');
    label.textContent = '地图来源';
    const sel = document.createElement('select');
    sel.className = 'input';
    sel.style.maxWidth = '22rem';
    const opt0 = document.createElement('option');
    opt0.value = '';
    opt0.textContent = '自己传图（图钉 / 划分线）';
    sel.append(opt0);
    sel.value = String(block.siteMapId || '');
    sel.addEventListener('change', () => {
      const v = sel.value;
      if (v) block.siteMapId = v;
      else delete block.siteMapId;
      renderPageEditor();
    });
    const note = document.createElement('p');
    note.className = 'pblock-edit__hint';
    const paintNote = () => {
      note.textContent = block.siteMapId
        ? '用的是站内地图：底图和道路 / 地点都在「地图」工作台里维护（存的是方块坐标，重新导出底图后标注不用重画）。下面的传图 / 图钉就不用管了。'
        : '';
    };
    paintNote();
    row.append(label, sel);
    wrap.append(row, note);
    /* 地图列表从服务端来（同步拿不到，所以先建空的、拿到了再填） */
    api('/api/maps').then((r) => {
      const list = Array.isArray(r?.maps) ? r.maps : [];
      for (const m of list) {
        const o = document.createElement('option');
        o.value = m.id;
        o.textContent = `${m.name}（${m.roads} 条路 / ${m.places} 个地点）`;
        sel.append(o);
      }
      sel.value = String(block.siteMapId || '');
    }).catch(() => { /* 拿不到就只留"自己传图"这一项 */ });
  }

  /**
   * 把块读成「页的数组」。
   * 兼容最早那版只有一页的写法（块上直接挂 src + markers）：
   * 读进来当第一页，保存时服务端会写成新的分页结构。
   */
  const pagesOf = () => {
    if (!Array.isArray(block.pages)) block.pages = [];
    if (!block.pages.length && String(block.src ?? '').trim()) {
      block.pages.push({
        id: `${block.id}-p1`,
        src: block.src,
        alt: block.alt ?? '',
        text: '',
        markers: (Array.isArray(block.markers) ? block.markers : []).map((m) => ({
          ...m,
          kind: m.kind === 'region' ? 'region' : 'building',
        })),
        lines: [],
      });
    }
    for (const pg of block.pages) {
      if (!Array.isArray(pg.markers)) pg.markers = [];
      if (!Array.isArray(pg.lines)) pg.lines = [];
    }
    return block.pages;
  };
  pagesOf();

  /** 当前在看第几页、点图时放什么 */
  let pageIdx = 0;
  // 'building' / 'region' 是点一下钉一个；'line' 是按住拖一条
  let mode = 'building';

  const newId = (suffix) => `${block.id}-${suffix}${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

  const redraw = () => {
    wrap.textContent = '';
    const pages = pagesOf();
    if (pageIdx >= pages.length) pageIdx = pages.length - 1;
    if (pageIdx < 0) pageIdx = 0;

    /* ---------- 页签 ---------- */
    const tabs = document.createElement('div');
    tabs.className = 'pmap-edit__tabs';
    pages.forEach((pg, i) => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'pmap-edit__tab' + (i === pageIdx ? ' is-active' : '');
      tab.textContent = `第 ${i + 1} 页`;
      tab.addEventListener('click', () => {
        pageIdx = i;
        redraw();
      });
      tabs.appendChild(tab);
    });
    const addPage = document.createElement('button');
    addPage.type = 'button';
    addPage.className = 'btn btn--ghost boardedit__mini';
    addPage.textContent = '＋ 加一页';
    addPage.addEventListener('click', () => {
      block.pages.push({ id: newId('p'), src: '', alt: '', text: '', markers: [], lines: [] });
      pageIdx = block.pages.length - 1;
      markStudioDirty();
      redraw();
    });
    tabs.appendChild(addPage);

    if (pages.length > 1) {
      const delPage = document.createElement('button');
      delPage.type = 'button';
      delPage.className = 'btn btn--ghost boardedit__mini boardedit__del';
      delPage.textContent = '删掉这一页';
      delPage.addEventListener('click', () => {
        block.pages.splice(pageIdx, 1);
        pageIdx = Math.max(0, pageIdx - 1);
        markStudioDirty();
        redraw();
      });
      tabs.appendChild(delPage);
    }
    wrap.appendChild(tabs);

    if (!pages.length) {
      const hint = document.createElement('p');
      hint.className = 'pblock-edit__hint';
      hint.textContent = '还没有页。点上面的「＋ 加一页」，再给这一页选一张地图图。';
      wrap.appendChild(hint);
      return;
    }

    const page = pages[pageIdx];

    /* ---------- 1. 选图 ---------- */
    const row = document.createElement('div');
    row.className = 'pblock-edit__row';

    const thumb = document.createElement('span');
    thumb.className = 'boardedit__thumb';
    if (page.src) {
      thumb.style.backgroundImage = `url(${page.src})`;
      thumb.title = page.src;
    } else {
      thumb.classList.add('boardedit__thumb--empty');
      thumb.title = '还没选图';
    }

    const file = document.createElement('input');
    file.type = 'file';
    file.accept = 'image/png,image/jpeg,image/gif,image/webp,image/svg+xml';
    file.hidden = true;

    const pick = document.createElement('button');
    pick.type = 'button';
    pick.className = 'btn btn--ghost boardedit__mini';
    pick.textContent = page.src ? '换一张地图' : '选地图图';
    pick.title = '也可以直接把图拖进来，或 QQ 截图后 Ctrl+V';
    pick.addEventListener('click', () => file.click());
    // 点按钮 / 拖进来 / 粘进来 / 点「粘贴」，最后都走这个 onFiles（里面是同一个 uploadImage）
    const entry = attachImageIntake({
      el: row,
      input: file,
      label: '地图图',
      onFiles: async ([f]) => {
        try {
          page.src = await uploadImage(f);
          toastUploaded('地图传好了');
          markStudioDirty();
          redraw();
        } catch (err) {
          toast(`传图失败：${err.message}`, true);
        }
      },
      onUrl: (url) => {
        page.src = url;
        toast('地图地址已填上（拖进来的是链接）');
        markStudioDirty();
        redraw();
      },
    });

    /*
      这一格是 <img alt>，只在图加载失败或者读屏时用，**页面上不显示**。
      以前它叫「地图说明」，很容易和下面那个「简介」搞混 —— 明明填了东西
      页面上却什么都没有。所以名字里就把这件事说清楚。
    */
    const alt = boardInput(page.alt ?? '', '图片说明（给读屏 / 图挂了时用，页面上不显示）', (v) => {
      page.alt = v;
      markStudioDirty();
    });

    row.append(
      thumb,
      pick,
      clipboardButton(entry),
      cropButton({
        label: '地图图',
        get: () => String(page.src || ''),
        set: (v) => {
          page.src = v;
        },
        after: () => {
          markStudioDirty();
          redraw();
        },
      }),
      alt,
      file,
    );
    wrap.appendChild(row);

    /* ---------- 2. 简介（真会显示在地图下方的那句话） ---------- */
    const textRow = document.createElement('div');
    textRow.className = 'pblock-edit__introRow';

    const introLabel = document.createElement('span');
    introLabel.className = 'pblock-edit__hint';
    introLabel.textContent = '简介 —— 会以小一号的字显示在地图下方，留空就不显示';

    const intro = document.createElement('textarea');
    intro.className = 'input pblock-edit__intro';
    intro.rows = 2;
    intro.placeholder = '这一页的简介，比如这张图是什么时候、什么地方的地图';
    intro.value = page.text ?? '';
    intro.addEventListener('input', () => {
      page.text = intro.value;
      markStudioDirty();
    });

    textRow.append(introLabel, intro);
    wrap.appendChild(textRow);

    if (!page.src) {
      const hint = document.createElement('p');
      hint.className = 'pblock-edit__hint';
      hint.textContent = '这一页还没选图。选好之后在图上点一下就能钉图钉。';
      wrap.appendChild(hint);
      return;
    }

    /* ---------- 3. 点 / 拖的预览图 ---------- */
    const modeRow = document.createElement('div');
    modeRow.className = 'pmap-edit__modes';
    const modeLabel = document.createElement('span');
    modeLabel.className = 'pblock-edit__hint pblock-edit__hint--inline';
    modeLabel.textContent = '在这里放：';
    modeRow.appendChild(modeLabel);
    for (const [key, label, tip] of [
      ['building', '建筑图钉', '在图上点一下 = 钉一个粉色塔吊图钉'],
      ['region', '区域图钉', '在图上点一下 = 钉一个落日配色的区域图钉'],
      ['line', '区域划分线', '在图上按住拖一下 = 画一条划分线，颜色用右边挑的那个'],
    ]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn btn--ghost boardedit__mini' + (mode === key ? ' is-active' : '');
      b.textContent = label;
      b.title = tip;
      b.addEventListener('click', () => {
        mode = key;
        redraw();
      });
      modeRow.appendChild(b);
    }

    /*
      画线用的颜色。放在这一排是因为「先挑色、再画线」这个顺序最顺手：
      挑完颜色直接去图上拖，新线就是那个色；画完想改，下面清单里
      每条线还有自己的一个取色块。
    */
    const colorLabel = document.createElement('span');
    colorLabel.className = 'pblock-edit__hint pblock-edit__hint--inline';
    colorLabel.textContent = '线色：';
    modeRow.appendChild(colorLabel);
    modeRow.appendChild(
      rgbColorField(
        () => mapDrawColor,
        (hex) => {
          mapDrawColor = hex;
        }
      )
    );
    wrap.appendChild(modeRow);

    const tip = document.createElement('p');
    tip.className = 'pblock-edit__hint';
    tip.textContent =
      mode === 'line'
        ? '按住鼠标在图上拖一条线出来。线不显示名字、也点不动，只是把地图划成几块；颜色用上面挑的那个，画完还能在下面清单里单独改。'
        : `在图上点一下就钉一个${mode === 'region' ? '区域' : '建筑'}图钉；已经钉好的图钉可以直接按住拖动挪位置。`;
    wrap.appendChild(tip);

    const canvas = document.createElement('div');
    canvas.className = 'pmap-edit__canvas';

    const img = document.createElement('img');
    img.src = page.src;
    img.alt = '';
    img.draggable = false;
    canvas.appendChild(img);

    // 划分线画在图上（editor 里就按百分比铺，和页面上一套坐标）
    for (const ln of page.lines) {
      const el = document.createElement('span');
      el.className = 'pmap-edit__line';
      el.dataset.lineId = ln.id;
      // 颜色挂在元素上，样式表里用 var(--lc) 取，和页面那边一个套路
      el.style.setProperty('--lc', ln.color || MAP_LINE_DEFAULT_COLOR);
      canvas.appendChild(el);
    }
    // 图钉
    page.markers.forEach((m, i) => {
      const pin = document.createElement('span');
      pin.className = `pmap-edit__pin pmap-edit__pin--${m.kind}`;
      pin.dataset.markerId = m.id;
      pin.title = m.title || '（还没起名）';
      const n = document.createElement('i');
      n.textContent = String(i + 1);
      pin.appendChild(n);
      canvas.appendChild(pin);
    });

    /** 图片在画布里的实际显示框（图未必铺满画布），百分比一律相对它算 */
    const imgBox = () => img.getBoundingClientRect();

    /** 把划分线摆到画布上。线用 canvas 的百分比定位，所以要换算一次 */
    const paintLines = () => {
      const box = imgBox();
      if (!box.width) return;
      for (const ln of page.lines) {
        const el = canvas.querySelector(`[data-line-id="${ln.id}"]`);
        if (!(el instanceof HTMLElement)) continue;
        // 图片未必从画布左上角开始（有留白），先算图在画布里的偏移百分比
        const ox = ((box.left - canvas.getBoundingClientRect().left) / box.width) * 100;
        const oy = ((box.top - canvas.getBoundingClientRect().top) / box.height) * 100;
        const x1 = ox + ln.x1;
        const y1 = oy + ln.y1;
        const x2 = ox + ln.x2;
        const y2 = oy + ln.y2;
        const dx = ((x2 - x1) / 100) * box.width;
        const dy = ((y2 - y1) / 100) * box.height;
        el.style.left = `${x1}%`;
        el.style.top = `${y1}%`;
        el.style.width = `${Math.hypot(dx, dy)}px`;
        el.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
      }
    };

    /** 把图钉摆到画布上 */
    const paintPins = () => {
      const box = imgBox();
      if (!box.width) return;
      const cbox = canvas.getBoundingClientRect();
      for (const m of page.markers) {
        const el = canvas.querySelector(`[data-marker-id="${m.id}"]`);
        if (!(el instanceof HTMLElement)) continue;
        el.style.left = `${box.left - cbox.left + (m.x / 100) * box.width}px`;
        el.style.top = `${box.top - cbox.top + (m.y / 100) * box.height}px`;
      }
    };

    const paintAll = () => {
      paintLines();
      paintPins();
    };
    // 图加载完才知道真实尺寸，那时候再摆一次
    if (img.complete) paintAll();
    else img.addEventListener('load', paintAll, { once: true });
    requestAnimationFrame(paintAll);

    let dragging = null;

    canvas.addEventListener('pointerdown', (e) => {
      const box = imgBox();
      if (!box.width) return;
      const pct = (ev) => ({
        x: ((ev.clientX - box.left) / box.width) * 100,
        y: ((ev.clientY - box.top) / box.height) * 100,
      });
      const { x, y } = pct(e);

      const pinEl = e.target.closest?.('.pmap-edit__pin');
      if (pinEl) {
        // 按住已有图钉 = 挪它，不用删掉重新点
        const m = page.markers.find((k) => k.id === pinEl.dataset.markerId);
        if (!m) return;
        dragging = { kind: 'pin', marker: m, el: pinEl };
        canvas.setPointerCapture(e.pointerId);
        pinEl.classList.add('is-dragging');
        return;
      }

      if (mode === 'line') {
        // 拖一条线：先立一个临时的预览元素，松手才写进数据
        if (x < 0 || x > 100 || y < 0 || y > 100) return;
        const el = document.createElement('span');
        el.className = 'pmap-edit__line';
        // 预览就按当前挑好的颜色显示，拖的时候就知道画出来什么样
        el.style.setProperty('--lc', mapDrawColor);
        canvas.appendChild(el);
        dragging = { kind: 'line', from: { x, y }, el, moved: false };
        canvas.setPointerCapture(e.pointerId);
        return;
      }

      // 点一下钉一个图钉
      if (x < 0 || x > 100 || y < 0 || y > 100) return;
      page.markers.push({
        id: newId('m'),
        kind: mode === 'region' ? 'region' : 'building',
        x: Math.round(x * 100) / 100,
        y: Math.round(y * 100) / 100,
        title: '',
        href: '',
      });
      markStudioDirty();
      redraw();
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const box = imgBox();
      if (!box.width) return;
      const cbox = canvas.getBoundingClientRect();
      const x = ((e.clientX - box.left) / box.width) * 100;
      const y = ((e.clientY - box.top) / box.height) * 100;

      if (dragging.kind === 'pin') {
        const m = dragging.marker;
        m.x = Math.round(Math.min(100, Math.max(0, x)) * 100) / 100;
        m.y = Math.round(Math.min(100, Math.max(0, y)) * 100) / 100;
        dragging.el.style.left = `${box.left - cbox.left + (m.x / 100) * box.width}px`;
        dragging.el.style.top = `${box.top - cbox.top + (m.y / 100) * box.height}px`;
        return;
      }

      // 画线预览
      dragging.moved = true;
      const dx = ((x - dragging.from.x) / 100) * box.width;
      const dy = ((y - dragging.from.y) / 100) * box.height;
      dragging.el.style.left = `${box.left - cbox.left + (dragging.from.x / 100) * box.width}px`;
      dragging.el.style.top = `${box.top - cbox.top + (dragging.from.y / 100) * box.height}px`;
      dragging.el.style.width = `${Math.hypot(dx, dy)}px`;
      dragging.el.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
      dragging.to = { x, y };
    });

    const endDraw = (e) => {
      if (!dragging) return;
      const d = dragging;
      dragging = null;
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        /* 指针没了，忽略 */
      }

      if (d.kind === 'pin') {
        d.el.classList.remove('is-dragging');
        markStudioDirty();
        return;
      }

      // 太短的当误触，不留
      const to = d.to ?? d.from;
      if (!d.moved || (Math.abs(to.x - d.from.x) < 1 && Math.abs(to.y - d.from.y) < 1)) {
        d.el.remove();
        return;
      }
      page.lines.push({
        id: newId('l'),
        x1: Math.round(Math.min(100, Math.max(0, d.from.x)) * 100) / 100,
        y1: Math.round(Math.min(100, Math.max(0, d.from.y)) * 100) / 100,
        x2: Math.round(Math.min(100, Math.max(0, to.x)) * 100) / 100,
        y2: Math.round(Math.min(100, Math.max(0, to.y)) * 100) / 100,
        color: mapDrawColor,
      });
      markStudioDirty();
      redraw();
    };
    canvas.addEventListener('pointerup', endDraw);
    canvas.addEventListener('pointercancel', endDraw);

    wrap.appendChild(canvas);

    // 画布尺寸会随窗口变，线得跟着重算一次
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => paintAll());
      ro.observe(canvas);
    }

    /* ---------- 4. 清单 ---------- */
    const list = document.createElement('div');
    list.className = 'pmap-edit__list';

    // 地址输入给一份候选：整棵版块树上的每一页，敲两个字就能补全
    const dlId = `pmap-pages-${block.id}-${page.id}`;
    const dl = document.createElement('datalist');
    dl.id = dlId;
    for (const sp of studioPages()) {
      const o = document.createElement('option');
      o.value = sp.url;
      o.label = sp.node.title || sp.url;
      dl.appendChild(o);
    }
    wrap.appendChild(dl);

    if (!page.markers.length && !page.lines.length) {
      const none = document.createElement('p');
      none.className = 'pblock-edit__hint';
      none.textContent = '这一页还没有图钉和划分线。在上面那张图上点几下、或者拖一条线试试。';
      list.appendChild(none);
    }

    page.markers.forEach((m, i) => {
      const item = document.createElement('div');
      item.className = 'pmap-edit__item';

      const no = document.createElement('span');
      no.className = 'pmap-edit__no';
      no.textContent = String(i + 1);
      no.title = m.kind === 'region' ? '区域图钉（落日配色）' : '建筑图钉（粉色塔吊）';

      const kind = pageSelect(
        [
          ['building', '建筑'],
          ['region', '区域'],
        ],
        m.kind,
        (v) => {
          m.kind = v;
          markStudioDirty();
          redraw();
        }
      );
      kind.className = 'input pmap-edit__kind';

      const name = boardInput(m.title ?? '', '名字（鼠标移上去显示）', (v) => {
        m.title = v;
        markStudioDirty();
        const pin = canvas.querySelectorAll('.pmap-edit__pin')[i];
        if (pin) pin.title = v || '（还没起名）';
      });

      const linkInput = boardInput(m.href ?? '', '点它跳去 /huaya/xxx（可留空）', (v) => {
        m.href = v.trim();
        markStudioDirty();
      });
      linkInput.setAttribute('list', dlId);
      // 图钉也能直接钉到页面里的某个位置（标题/图片/段落）
      const link = withAnchorPick(linkInput);

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn btn--ghost boardedit__mini boardedit__del';
      del.textContent = '删除';
      del.addEventListener('click', () => {
        page.markers.splice(i, 1);
        markStudioDirty();
        redraw();
      });

      item.append(no, kind, name, link, del);
      list.appendChild(item);
    });

    page.lines.forEach((ln, i) => {
      const item = document.createElement('div');
      item.className = 'pmap-edit__item pmap-edit__item--line';

      const no = document.createElement('span');
      no.className = 'pmap-edit__no pmap-edit__no--line';
      no.textContent = '线';
      // 小方块直接用这条线的颜色，一眼看清哪根是哪根
      no.style.background = `${ln.color || MAP_LINE_DEFAULT_COLOR}38`;
      no.style.borderColor = ln.color || MAP_LINE_DEFAULT_COLOR;

      const label = document.createElement('span');
      label.className = 'pblock-edit__hint pblock-edit__hint--inline';
      label.textContent = `第 ${i + 1} 条划分线（不显示名字，也不能点）`;

      /*
        改这一条的颜色。改完不整块重画（重画会把焦点也弄丢），
        只把图上那根线的 --lc 和旁边的小方块就地刷一下。
      */
      const color = rgbColorField(
        () => ln.color || MAP_LINE_DEFAULT_COLOR,
        (hex) => {
          ln.color = hex;
          const el = canvas.querySelector(`[data-line-id="${ln.id}"]`);
          if (el instanceof HTMLElement) el.style.setProperty('--lc', hex);
          no.style.background = `${hex}38`;
          no.style.borderColor = hex;
          markStudioDirty();
        }
      );

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn btn--ghost boardedit__mini boardedit__del';
      del.textContent = '删除';
      del.addEventListener('click', () => {
        page.lines.splice(i, 1);
        markStudioDirty();
        redraw();
      });

      item.append(no, label, color, del);
      list.appendChild(item);
    });

    wrap.appendChild(list);
  };

  redraw();
  return wrap;
}

/**
 * 「导航」块的字段区。
 *
 * 这里**只存引用**：勾了哪几个大分类、按什么顺序（`block.cats`）。
 * 条目的内容全在分类库里 —— 所以这里永远不内联一份条目拷贝，
 * 页面数据里只有几个 id；改分类内容不用动页面（这正是「可复用导航」的意义）。
 * 被勾选的分类按 `cats` 的顺序列在下面，可以上下调。
 */
function navBlockFields(block) {
  const wrap = document.createElement('div');
  wrap.className = 'pblock-edit__body';
  block.cats = Array.isArray(block.cats) ? block.cats.filter((c) => typeof c === 'string') : [];

  const cats = navsDraft?.categories ?? [];

  const textRow = document.createElement('div');
  textRow.className = 'pblock-edit__row';
  const textCap = document.createElement('span');
  textCap.className = 'pblock-edit__sub';
  textCap.textContent = '顶栏文字';
  const text = boardInput(block.text ?? '', '不写就叫「分类」', (v) => {
    if (v.trim()) block.text = v;
    else delete block.text;
  });
  text.classList.add('pblock-nav__text');
  textRow.append(textCap, text);
  wrap.appendChild(textRow);

  if (!cats.length) {
    const p = document.createElement('p');
    p.className = 'pblock-edit__hint pblock-nav__empty';
    p.textContent = '分类库里还是空的。先到顶栏点「导航」建几个大分类，再回来勾选 —— 这里只放引用，条目的内容都在库里。';
    wrap.appendChild(p);
    return wrap;
  }

  const pickCap = document.createElement('p');
  pickCap.className = 'pblock-edit__hint';
  pickCap.textContent = '勾选这一页要挂哪几个大分类（内容在顶栏「导航」面板里改，这里只记 id）：';
  wrap.appendChild(pickCap);

  const pickBox = document.createElement('div');
  pickBox.className = 'pblock-nav__pick';
  for (const cat of cats) {
    const label = document.createElement('label');
    label.className = 'pblock-nav__check';
    label.dataset.catId = cat.id;
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = block.cats.includes(cat.id);
    box.addEventListener('change', () => {
      const i = block.cats.indexOf(cat.id);
      if (box.checked && i < 0) block.cats.push(cat.id);
      if (!box.checked && i >= 0) block.cats.splice(i, 1);
      // 下面「顺序」那一栏要跟着变，整块重画一次
      renderPageEditor();
    });
    const name = document.createElement('span');
    name.className = 'pblock-nav__cname';
    name.textContent = cat.title || '(未命名)';
    const n = document.createElement('em');
    n.className = 'pblock-nav__count';
    n.textContent = `${navItemCount(cat)} 条`;
    label.append(box, name, n);
    pickBox.appendChild(label);
  }
  wrap.appendChild(pickBox);

  const orderCap = document.createElement('p');
  orderCap.className = 'pblock-edit__hint';
  orderCap.textContent = '这一页的顺序（页面上就按这个排；同一个分类在别的页面可以排在别处）：';
  wrap.appendChild(orderCap);

  const orderBox = document.createElement('div');
  orderBox.className = 'pblock-nav__order';
  if (!block.cats.length) {
    const none = document.createElement('span');
    none.className = 'pblock-nav__none';
    none.textContent = '（还没勾分类）';
    orderBox.appendChild(none);
  }
  block.cats.forEach((id, i) => {
    const cat = cats.find((c) => c.id === id);
    const row = document.createElement('span');
    row.className = 'pblock-nav__orow' + (cat ? '' : ' is-missing');
    row.dataset.catId = id;
    const name = document.createElement('span');
    name.className = 'pblock-nav__oname';
    name.textContent = cat ? cat.title || '(未命名)' : `（库里没有「${id}」）`;
    if (!cat) {
      row.title = '这个 id 在分类库里找不到：站点会跳过它（不会因此报错）。要么去库里把它建出来，要么在这儿删掉这个引用。';
    }
    const mini = (label, t, fn, cls = '') => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `btn btn--ghost boardedit__mini ${cls}`.trim();
      b.textContent = label;
      b.title = t;
      b.addEventListener('click', fn);
      return b;
    };
    row.append(
      name,
      mini('↑', '往前挪', () => {
        if (i === 0) return;
        [block.cats[i - 1], block.cats[i]] = [block.cats[i], block.cats[i - 1]];
        renderPageEditor();
      }),
      mini('↓', '往后挪', () => {
        if (i === block.cats.length - 1) return;
        [block.cats[i + 1], block.cats[i]] = [block.cats[i], block.cats[i + 1]];
        renderPageEditor();
      }),
      mini('✕', '不在这页用它了（分类本身还在库里，别的页面照用）', () => {
        block.cats.splice(i, 1);
        renderPageEditor();
      })
    );
    orderBox.appendChild(row);
  });
  wrap.appendChild(orderBox);
  return wrap;
}

/**
 * 「＋ 行内条目」：在文字里插一个**带小图标**的小块（像导航条目那样）。
 *
 * 用户 2026-10-13 的原话：
 *   「可以在+文字的文字中插入类似导航条目的东西 重点是这个条目索引会带一个小图片
 *    在一旁 就像导航栏里的一样 目前无法做到编辑出这种东西」
 *
 * 站点那边本来就有这个语法（`[[文字|图]]` 悬停出大图；`[[文字|ico:图|链接]]` 文字旁
 * 再挂一个小图标），缺的只是"编辑器里怎么做得出来" —— 让人背语法、还得自己翻图片
 * 地址，没人愿意干。所以给一个小表单：文字 + 小图标 + 可选链接，插到光标处。
 */
function inlineItemTool(ta) {
  const box = document.createElement('div');
  box.className = 'pblock-edit__row';

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'btn btn--ghost boardedit__mini';
  toggle.textContent = '＋ 行内条目（带小图）';
  toggle.title = '在光标处插一个像导航条目那样的小块：文字 + 旁边一个小图标（可选链接）';

  const form = document.createElement('div');
  form.className = 'pblock-edit__row';
  form.hidden = true;

  /** 表单里正在编的那一条：图标走 boardCoverControl（它认 .image 这个字段） */
  const draft = { image: '' };
  const textIn = boardInput('', '文字（比如「魔法蘑菇」）', () => paint());
  const iconCtl = boardCoverControl(draft, () => paint(), {
    pick: draft.image ? '换小图标' : '选小图标',
    pickTitle: '文字旁边那个小图标（展示时只有 1.15em 大，小图最好）',
    empty: '还没有小图标',
    clear: '去掉小图标',
  });
  const hrefIn = linkField('', '地址（可选：/huaya/xxx 或 https://…）', (v) => {
    draft.href = v;
    paint();
  }, { anchor: true });

  const useIco = document.createElement('input');
  useIco.type = 'checkbox';
  useIco.checked = true;                     // 用户要的就是"文字旁带小图"，默认勾上
  useIco.addEventListener('change', () => paint());
  const useIcoLabel = document.createElement('label');
  useIcoLabel.append(useIco, document.createTextNode(' 文字旁边显示小图标（像导航条目）'));

  const preview = document.createElement('p');
  preview.className = 'pblock-edit__hint';

  /** 现在这份表单会插出什么（还没填齐就返回空串） */
  const syntax = () => {
    const label = textIn.value.trim();
    const img = (draft.image || '').trim();
    if (!label || !img) return '';
    const href = String(draft.href || '').trim();
    return `[[${label}|${useIco.checked ? 'ico:' : ''}${img}${href ? `|${href}` : ''}]]`;
  };

  /** 预览就用真的 <img>，所见即所得（不做第二套渲染，免得和站点不一致） */
  function paint() {
    preview.textContent = '';
    const label = textIn.value.trim();
    const img = (draft.image || '').trim();
    if (!label || !img) {
      preview.textContent = '填「文字」和「小图标」就能插了'
        + (useIco.checked ? '（不勾小图标也可以，那就只有悬停大图）' : '');
      return;
    }
    preview.append(document.createTextNode('会插成这样：'));
    if (useIco.checked) {
      const im = document.createElement('img');
      im.src = img;
      im.alt = '';
      im.className = 'boardedit__thumb';
      im.style.cssText = 'width:1.15em;height:1.15em;object-fit:contain;border-radius:.22em;vertical-align:-.2em;margin:0 .25em';
      preview.append(im);
    }
    const b = document.createElement('b');
    b.textContent = ` ${label} `;
    preview.append(b);
    if (draft.href) preview.append(document.createTextNode('（点了跳走）'));
    preview.append(document.createTextNode('（鼠标指上去弹大图）'));
  }

  const insert = document.createElement('button');
  insert.type = 'button';
  insert.className = 'btn boardedit__mini';
  insert.textContent = '插入到光标处';
  insert.addEventListener('click', () => {
    const s = syntax();
    if (!s) {
      toast('先把「文字」和「小图标」填上', true);
      return;
    }
    insertIntoTextarea(ta, s);
    toast('已插入这个行内条目');
  });

  form.append(textIn, iconCtl, hrefIn, useIcoLabel, preview, insert);
  toggle.addEventListener('click', () => {
    form.hidden = !form.hidden;
    if (!form.hidden) {
      paint();
      textIn.focus();
    }
  });
  box.append(toggle, form);
  paint();
  return box;
}

/** 侧边栏格子的内容类型（和站点侧 src/utils/boards.ts 的 SidebarRowKind 一一对应） */
const SIDEBAR_KINDS = [
  ['text', '文字'],
  ['image', '图片'],
  ['link', '链接'],
  ['items', '条目列表（带图标）'],
];

/**
 * 「侧边栏」块的编辑器（2026-10-15）
 *
 * 用户原话：「可以自由编辑其分为几个格子 格子里的内容表现形式类似于导航 但也可以上传
 * 文字或图片 也可以把文图挂为链接等 侧边栏的高度应当可以自由编辑横跨哪几个板块」。
 * 所以每一格都能换类型、写标题、上下挪、删掉，末尾还能「＋ 加一格」；
 * 条目列表那一格就是导航条目那套（文字 + 小图标 + 地址）。
 *
 * ⚠ 为什么不复用导航面板的 navItemRow：那个函数写死了 `renderNavEditor()` 和导航的
 * 预览元素（`paintNavPreview`），搬到这里会去重画**导航面板**。与其去改那个大家都在用
 * 的函数，不如在这儿写一份小一号的 —— 两边要的字段本来也只有「文字 / 图标 / 地址」重合。
 */
function sidebarRowsEditor(block) {
  const box = document.createElement('div');
  const redraw = () => renderPageEditor();

  const mini = (label, title, fn, cls = '') => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `btn btn--ghost boardedit__mini ${cls}`.trim();
    b.textContent = label;
    b.title = title;
    b.addEventListener('click', fn);
    return b;
  };
  const move = (arr, i, d) => {
    const j = i + d;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    redraw();
  };

  (block.rows ?? []).forEach((row, i) => {
    const card = document.createElement('div');
    card.className = 'nv-item';

    const top = document.createElement('div');
    top.className = 'nv-item__top';

    const kind = document.createElement('select');
    kind.className = 'input';
    kind.style.maxWidth = '9rem';
    kind.title = '这一格放什么';
    for (const [v, t] of SIDEBAR_KINDS) {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = t;
      kind.append(o);
    }
    kind.value = row.kind ?? 'text';
    kind.addEventListener('change', () => {
      row.kind = kind.value;
      redraw();
    });

    const label = boardInput(row.label ?? '', '标题（左边那一小格；留空就是整格内容）', (v) => {
      if (v.trim()) row.label = v;
      else delete row.label;
    });

    top.append(
      kind,
      label,
      mini('↑', '往前挪一格', () => move(block.rows, i, -1)),
      mini('↓', '往后挪一格', () => move(block.rows, i, 1)),
      mini('删除', '删掉这一格', () => {
        block.rows.splice(i, 1);
        redraw();
      }, 'boardedit__del')
    );
    card.append(top);

    const body = document.createElement('div');
    body.className = 'nv-item__bar';

    if (row.kind === 'text') {
      const ta = document.createElement('textarea');
      ta.className = 'input nv-item__text';
      ta.rows = 3;
      ta.value = row.text ?? '';
      ta.placeholder = '这一格的文字（支持 **粗体**、[链接](地址)、[[文字|ico:图|链接]] 行内条目）';
      ta.addEventListener('input', () => {
        row.text = ta.value;
      });
      body.append(ta, inlineItemTool(ta));
    } else if (row.kind === 'image') {
      /*
        boardCoverControl 只认 `node.image` 这个字段（它本来是版块封面的控件）。
        这里拿一个**代理对象**接一下，选完图再搬回 row.src —— 比为了一个字段名
        去改那个控件（好几个地方在用）稳。
      */
      const proxy = { image: row.src ?? '' };
      body.append(boardCoverControl(proxy, () => {
        row.src = proxy.image;
      }, {
        pick: row.src ? '换图' : '选图',
        pickTitle: '这一格的图（栏子窄，竖图或方图最好看）',
        empty: '还没有图',
        clear: '去掉图',
      }));
      const alt = boardInput(row.alt ?? '', '图的说明（可选，读屏会念）', (v) => {
        if (v.trim()) row.alt = v;
        else delete row.alt;
      });
      alt.style.minWidth = '12rem';
      body.append(alt);
    } else if (row.kind === 'link') {
      const text = boardInput(row.text ?? '', '显示文字（留空就直接显示地址）', (v) => {
        if (v.trim()) row.text = v;
        else delete row.text;
      });
      const href = linkField(row.href ?? '', '地址（/huaya/xxx 或 https://…）', (v) => {
        if (v.trim()) row.href = v;
        else delete row.href;
      }, { anchor: true });
      body.append(text, href);
    } else {
      /* 条目列表：文字 + 小图标 + 地址（站点上渲染成导航条目那个样子） */
      row.items = row.items ?? [];
      const list = document.createElement('div');
      row.items.forEach((it, ii) => {
        const line = document.createElement('div');
        line.className = 'nv-item__top';
        const text = boardInput(it.text ?? '', '条目文字', (v) => {
          it.text = v;
        });
        const href = linkField(it.href ?? '', '地址（/huaya/xxx 或 https://…）', (v) => {
          if (v.trim()) it.href = v;
          else delete it.href;
        }, { anchor: true });
        const proxy = { image: it.image ?? '' };
        const ico = boardCoverControl(proxy, () => {
          if (proxy.image) it.image = proxy.image;
          else delete it.image;
        }, {
          pick: it.image ? '换图标' : '图标',
          pickTitle: '条目左边那个小图标（可选）',
          empty: '还没有图标',
          clear: '去掉图标',
        });
        line.append(
          text,
          href,
          ico,
          mini('↑', '往前挪', () => move(row.items, ii, -1)),
          mini('↓', '往后挪', () => move(row.items, ii, 1)),
          mini('✕', '删掉这一条', () => {
            row.items.splice(ii, 1);
            redraw();
          }, 'boardedit__del')
        );
        list.append(line);
      });
      body.append(list, mini('＋ 加一条', '往这一格加一个带图标的条目', () => {
        row.items.push({ id: newBlockId(block.id), text: '新条目' });
        redraw();
      }));
    }

    card.append(body);
    box.append(card);
  });

  box.append(mini('＋ 加一格', '给侧边栏加一格', () => {
    block.rows = block.rows ?? [];
    block.rows.push({ id: newBlockId(block.id), kind: 'text', label: '标题', text: '' });
    redraw();
  }));
  return box;
}

/*
 * ============================================================================
 * 地图工作台（2026-11-02）—— 在 Xaero 导出的底图上画路线 / 点地点
 * ----------------------------------------------------------------------------
 * 参考问道（How To Go）：在地图上标路标点、画道路。
 *
 * ⚠ 这一层最重要的规矩（用户原话「城建不断更新 …… 道路标记的坐标位置也会相对于锚定的
 *   原点不动」）：**所有标注只存世界方块坐标**。屏幕上看到的位置是算出来的：
 *     imgPx = (wx - originX) / blocksPerPixel      （图上的像素）
 *     screen = imgPx * zoom + 平移                  （画布上的位置）
 *   所以换底图（重新导出 Xaero）→ 只换图 + 原点/比例，标注自动回到原位。
 *   这里**绝不**写回 originX / originZ / blocksPerPixel（那是导出工具的活），
 *   保存只发 { id, roads, places } —— 服务端也只认这三样。
 * ============================================================================
 */
const MAP_COLORS_UI = ['#ff5fb0', '#ffd166', '#7ee081', '#6ec8ff', '#c792ff', '#ff8a5b', '#ffffff'];
const mapState = {
  maps: [],
  cur: null,
  roads: [],
  places: [],
  zoom: 0.5,
  tx: 40,
  ty: 40,
  tool: 'pan',       // pan | road | place
  pending: [],       // 正在画的那条路的临时点（世界坐标）
  sel: null,         // { kind:'road'|'place', id }
  dirty: false,
};
let mapUI = null;
let mapDrag = null;

/** 世界方块坐标 → 图上的像素（不四舍五入，渲染用） */
function mapW2P(wx, wz) {
  const m = mapState.cur;
  const bpp = Number(m?.blocksPerPixel) || 1;
  return { x: (Number(wx) - Number(m?.originX || 0)) / bpp, y: (Number(wz) - Number(m?.originZ || 0)) / bpp };
}
/** 图上的像素 → 世界方块坐标 */
function mapP2W(x, y) {
  const m = mapState.cur;
  const bpp = Number(m?.blocksPerPixel) || 1;
  return { wx: Number(m?.originX || 0) + Number(x) * bpp, wz: Number(m?.originZ || 0) + Number(y) * bpp };
}
const mapRound = (n, d = 1) => Math.round(Number(n) / d) * d;

function buildMapsModal() {
  if (document.getElementById('mapsModal')) {
    mapUI = { modal: document.getElementById('mapsModal') };
    return;
  }
  const style = document.createElement('style');
  style.textContent = `
    #mapsModal { position: fixed; inset: 0; z-index: 9000; background: rgba(8,2,14,.72); backdrop-filter: blur(3px); display: flex; }
    #mapsModal[hidden] { display: none; }
    #mapsModal .mp-wrap { margin: auto; width: min(1200px, 96vw); height: min(90vh, 900px); display: flex; flex-direction: column;
      background: #1b0626; border: 1px solid rgba(255,120,190,.45); border-radius: 14px; overflow: hidden; box-shadow: 0 24px 60px -20px #000; }
    #mapsModal .mp-top { display: flex; gap: .5rem; align-items: center; padding: .6rem .8rem; border-bottom: 1px solid rgba(255,120,190,.2); flex-wrap: wrap; }
    #mapsModal .mp-title { font-weight: 700; color: #ffd9ef; margin-right: .4rem; }
    #mapsModal .mp-canvas { position: relative; flex: 1; overflow: hidden; background: #0d0417; cursor: grab; }
    #mapsModal .mp-canvas.is-draw { cursor: crosshair; }
    #mapsModal .mp-inner { position: absolute; left: 0; top: 0; transform-origin: 0 0; will-change: transform; }
    #mapsModal .mp-inner img { display: block; image-rendering: pixelated; user-select: none; pointer-events: none; }
    #mapsModal .mp-inner svg { position: absolute; left: 0; top: 0; width: 100%; height: 100%; pointer-events: none; }
    #mapsModal .mp-side { width: 20rem; border-left: 1px solid rgba(255,120,190,.2); overflow: auto; padding: .6rem; }
    #mapsModal .mp-row { display: flex; gap: .35rem; align-items: center; padding: .25rem .3rem; border-radius: 6px; margin-bottom: .2rem; }
    #mapsModal .mp-row:hover { background: rgba(255,120,190,.1); }
    #mapsModal .mp-row.is-sel { background: rgba(255,120,190,.22); }
    #mapsModal .mp-dot { width: .8rem; height: .8rem; border-radius: 50%; flex: 0 0 auto; }
    #mapsModal .mp-foot { padding: .4rem .8rem; border-top: 1px solid rgba(255,120,190,.2); color: #ccb6d6; font-size: .82rem; }
    #mapsModal .mp-hint { color: #b79ac4; font-size: .78rem; }
  `;
  document.head.append(style);

  const modal = document.createElement('div');
  modal.id = 'mapsModal';
  modal.hidden = true;
  modal.innerHTML = `
    <div class="mp-wrap">
      <div class="mp-top">
        <span class="mp-title">地图</span>
        <select class="input" id="mp-map" style="max-width:20rem"></select>
        <button class="btn btn--ghost boardedit__mini" id="mp-pan">平移</button>
        <button class="btn btn--ghost boardedit__mini" id="mp-road">画路线</button>
        <button class="btn btn--ghost boardedit__mini" id="mp-place">点地点</button>
        <span id="mp-tools"></span>
        <span style="flex:1"></span>
        <button class="btn boardedit__mini" id="mp-save">保存标注</button>
        <button class="btn btn--ghost boardedit__mini" id="mp-close">关闭</button>
      </div>
      <div style="display:flex;flex:1;min-height:0">
        <div class="mp-canvas" id="mp-canvas"><div class="mp-inner" id="mp-inner"><img id="mp-img" alt=""><svg id="mp-svg"></svg></div></div>
        <div class="mp-side">
          <p class="mp-hint" id="mp-count"></p>
          <b style="color:#ffd9ef">路线</b>
          <div id="mp-roads"></div>
          <b style="color:#ffd9ef">地点</b>
          <div id="mp-places"></div>
          <div id="mp-edit" style="margin-top:.6rem"></div>
        </div>
      </div>
      <div class="mp-foot"><span id="mp-pos">把鼠标移到画布上，这里显示当前的世界坐标</span></div>
    </div>`;
  document.body.append(modal);

  const $ = (s) => modal.querySelector(s);
  mapUI = {
    modal,
    mapSel: $('#mp-map'),
    canvas: $('#mp-canvas'),
    inner: $('#mp-inner'),
    img: $('#mp-img'),
    svg: $('#mp-svg'),
    tools: $('#mp-tools'),
    roads: $('#mp-roads'),
    places: $('#mp-places'),
    edit: $('#mp-edit'),
    count: $('#mp-count'),
    pos: $('#mp-pos'),
    btnPan: $('#mp-pan'),
    btnRoad: $('#mp-road'),
    btnPlace: $('#mp-place'),
    btnSave: $('#mp-save'),
  };

  mapUI.btnPan.addEventListener('click', () => { mapState.tool = 'pan'; mapState.pending = []; renderMapPanel(); });
  mapUI.btnRoad.addEventListener('click', () => { mapState.tool = 'road'; mapState.pending = []; renderMapPanel(); });
  mapUI.btnPlace.addEventListener('click', () => { mapState.tool = 'place'; mapState.pending = []; renderMapPanel(); });
  mapUI.btnSave.addEventListener('click', saveMapMarks);
  $('#mp-close').addEventListener('click', () => {
    if (mapState.dirty && !confirm('还有没保存的标注，确定关掉？')) return;
    mapUI.modal.hidden = true;
  });
  mapUI.mapSel.addEventListener('change', () => {
    if (mapState.dirty && !confirm('当前地图还有没保存的标注，切换到别的图会丢掉，继续？')) {
      mapUI.mapSel.value = mapState.cur?.id ?? '';
      return;
    }
    mapState.cur = mapState.maps.find((m) => m.id === mapUI.mapSel.value) ?? null;
    mapState.roads = JSON.parse(JSON.stringify(mapState.cur?.roads ?? []));
    mapState.places = JSON.parse(JSON.stringify(mapState.cur?.places ?? []));
    mapState.pending = [];
    mapState.dirty = false;
    mapState.sel = null;
    renderMapPanel();
  });

  /* ---- 画布交互：拖动平移 / 滚轮以鼠标为中心缩放 / 按工具加点 ---- */
  mapUI.canvas.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0) return;
    if (mapState.tool === 'pan' || ev.shiftKey) {
      /*
        平移工具下按在标注上 = 选中它，不启动拖动。
        用户要的是"在画布上点一条路就能改"；要是照旧一律拖图，想选的人一按
        整张地图就跟着跑，永远选不中。按住 shift 那种临时拖图不参与选中 ——
        那时候用户的意思很明确：我只要挪画面。
        没按中标注（点的是空白）就把选中清掉，再照常拖图。
      */
      if (!ev.shiftKey) {
        const hit = hitMapMark(ev);
        if (hit) {
          mapState.sel = hit;
          renderMapPanel();
          return;
        }
        if (mapState.sel) {
          mapState.sel = null;
          renderMapPanel();
        }
      }
      mapDrag = { x: ev.clientX, y: ev.clientY, tx: mapState.tx, ty: mapState.ty };
      mapUI.canvas.setPointerCapture(ev.pointerId);
      return;
    }
    const world = eventToWorld(ev);
    if (!world) return;
    if (mapState.tool === 'road') {
      mapState.pending.push([mapRound(world.wx), mapRound(world.wz)]);
      renderMapPanel();
    } else if (mapState.tool === 'place') {
      mapState.places.push({
        id: `place-${Date.now().toString(36)}`,
        name: `新地点 ${mapState.places.length + 1}`,
        wx: mapRound(world.wx),
        wz: mapRound(world.wz),
        color: MAP_COLORS_UI[1],
      });
      mapState.dirty = true;
      renderMapPanel();
    }
  });
  mapUI.canvas.addEventListener('pointermove', (ev) => {
    if (mapDrag) {
      mapState.tx = mapDrag.tx + (ev.clientX - mapDrag.x);
      mapState.ty = mapDrag.ty + (ev.clientY - mapDrag.y);
      applyMapTransform();
      return;
    }
    const world = eventToWorld(ev);
    if (world) mapUI.pos.textContent = `X ${Math.round(world.wx)}   Z ${Math.round(world.wz)}　（缩放 ${Math.round(mapState.zoom * 100)}%）`;
  });
  mapUI.canvas.addEventListener('pointerup', () => { mapDrag = null; });
  mapUI.canvas.addEventListener('pointercancel', () => { mapDrag = null; });
  mapUI.canvas.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const rect = mapUI.canvas.getBoundingClientRect();
    const mx = ev.clientX - rect.left;
    const my = ev.clientY - rect.top;
    const before = { x: (mx - mapState.tx) / mapState.zoom, y: (my - mapState.ty) / mapState.zoom };
    const next = Math.min(8, Math.max(0.05, mapState.zoom * (ev.deltaY < 0 ? 1.15 : 1 / 1.15)));
    mapState.zoom = next;
    /* 以鼠标位置为中心缩放：缩放前后，鼠标底下那个"图上的像素"要停在原地 */
    mapState.tx = mx - before.x * next;
    mapState.ty = my - before.y * next;
    applyMapTransform();
  }, { passive: false });
}

/** 屏幕事件 → 世界方块坐标（用当前平移/缩放反算） */
function eventToWorld(ev) {
  const m = mapState.cur;
  if (!m) return null;
  const rect = mapUI.canvas.getBoundingClientRect();
  const imgX = (ev.clientX - rect.left - mapState.tx) / mapState.zoom;
  const imgY = (ev.clientY - rect.top - mapState.ty) / mapState.zoom;
  return mapP2W(imgX, imgY);
}

/**
 * 画布上这一下按在哪个已有标注上（平移工具用它做"点一下选中"）。
 *
 * 距离按**图画像素**算，不是屏幕像素：屏幕上的粗细 / 大小是 zoom 造出来的，
 * 判断"按的是不是这条线"必须落在图上同一个坐标系里（和 mapW2P 一个账）。
 * 阈值 8 图 px：路线的线宽默认 3、地点圆点半径 5，8 刚好把两者都圈得进来，
 * 又不至于让相邻的两条路互相抢。
 *
 * 地点优先于路线：圆点是个小目标，压在一条路上时先让它赢 —— 反过来就再也
 * 点不到那个点了。
 */
function hitMapMark(ev) {
  if (!mapUI || !mapState.cur) return null;
  const rect = mapUI.canvas.getBoundingClientRect();
  const x = (ev.clientX - rect.left - mapState.tx) / mapState.zoom;
  const y = (ev.clientY - rect.top - mapState.ty) / mapState.zoom;
  const R = 8;

  let near = null;
  for (const p of mapState.places) {
    const at = mapW2P(p.wx, p.wz);
    const d = Math.hypot(at.x - x, at.y - y);
    if (d <= R && (!near || d < near.d)) near = { kind: 'place', id: p.id, d };
  }
  if (near) return { kind: near.kind, id: near.id };

  for (const r of mapState.roads) {
    const pts = (r.points ?? []).map(([wx, wz]) => mapW2P(wx, wz));
    for (let i = 0; i + 1 < pts.length; i += 1) {
      const d = distToSegment(x, y, pts[i], pts[i + 1]);
      if (d <= R && (!near || d < near.d)) near = { kind: 'road', id: r.id, d };
    }
  }
  return near ? { kind: near.kind, id: near.id } : null;
}

/** 点 (x,y) 到线段 a→b 的最短距离（全是图画像素，命中判定用） */
function distToSegment(x, y, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / len2));
  const px = a.x + t * dx;
  const py = a.y + t * dy;
  return Math.hypot(x - px, y - py);
}

function applyMapTransform() {
  if (!mapUI) return;
  mapUI.inner.style.transform = `translate(${mapState.tx}px, ${mapState.ty}px) scale(${mapState.zoom})`;
}

function renderMapPanel() {
  if (!mapUI) return;
  const m = mapState.cur;
  /* 地图下拉 */
  if (mapUI.mapSel.options.length !== mapState.maps.length) {
    mapUI.mapSel.innerHTML = '';
    for (const one of mapState.maps) {
      const o = document.createElement('option');
      o.value = one.id;
      o.textContent = one.name || one.id;
      mapUI.mapSel.append(o);
    }
  }
  mapUI.mapSel.value = m?.id ?? '';
  /* 工具高亮 + 正在画的时候那两个按钮 */
  for (const [btn, key] of [[mapUI.btnPan, 'pan'], [mapUI.btnRoad, 'road'], [mapUI.btnPlace, 'place']]) {
    btn.style.background = mapState.tool === key ? 'rgba(255,120,190,.35)' : '';
  }
  mapUI.canvas.classList.toggle('is-draw', mapState.tool !== 'pan');
  mapUI.tools.innerHTML = '';
  if (mapState.tool === 'road') {
    const mk = (label, fn) => {
      const b = document.createElement('button');
      b.className = 'btn btn--ghost boardedit__mini';
      b.textContent = label;
      b.addEventListener('click', fn);
      mapUI.tools.append(b);
    };
    mk(`完成（${mapState.pending.length} 点）`, () => {
      if (mapState.pending.length < 2) { toast('一条路至少要 2 个点', true); return; }
      mapState.roads.push({ id: `road-${Date.now().toString(36)}`, color: MAP_COLORS_UI[0], width: 3, points: mapState.pending.slice() });
      mapState.pending = [];
      mapState.dirty = true;
      renderMapPanel();
    });
    mk('撤销上一点', () => { mapState.pending.pop(); renderMapPanel(); });
    mk('取消', () => { mapState.pending = []; renderMapPanel(); });
    mapUI.tools.append(Object.assign(document.createElement('span'), { className: 'mp-hint', textContent: '　在画布上连点出折线' }));
  }
  if (m) {
    mapUI.img.src = m.src;
    mapUI.img.width = m.width;
    mapUI.img.height = m.height;
    mapUI.svg.setAttribute('viewBox', `0 0 ${m.width} ${m.height}`);
    mapUI.svg.setAttribute('width', m.width);
    mapUI.svg.setAttribute('height', m.height);
    applyMapTransform();
  }
  /* 叠加层：路 + 地点 + 正在画的那条 */
  const svgNS = 'http://www.w3.org/2000/svg';
  mapUI.svg.innerHTML = '';
  const addPoly = (pts, color, width, dashed) => {
    if (pts.length < 2) return;
    const el = document.createElementNS(svgNS, 'polyline');
    el.setAttribute('points', pts.map(([wx, wz]) => { const p = mapW2P(wx, wz); return `${p.x},${p.y}`; }).join(' '));
    el.setAttribute('fill', 'none');
    el.setAttribute('stroke', color || '#ff5fb0');
    el.setAttribute('stroke-width', String(width || 3));
    el.setAttribute('stroke-linejoin', 'round');
    el.setAttribute('stroke-linecap', 'round');
    if (dashed) el.setAttribute('stroke-dasharray', '6 4');
    mapUI.svg.append(el);
  };
  for (const r of mapState.roads) addPoly(r.points ?? [], r.color, r.width, r.dashed);
  addPoly(mapState.pending, '#ffffff', 3, true);
  for (const p of mapState.places) {
    const at = mapW2P(p.wx, p.wz);
    const c = document.createElementNS(svgNS, 'circle');
    c.setAttribute('cx', String(at.x));
    c.setAttribute('cy', String(at.y));
    c.setAttribute('r', '5');
    c.setAttribute('fill', p.color || '#ffd166');
    c.setAttribute('stroke', '#1b0626');
    c.setAttribute('stroke-width', '1.5');
    mapUI.svg.append(c);
    const t = document.createElementNS(svgNS, 'text');
    t.setAttribute('x', String(at.x + 8));
    t.setAttribute('y', String(at.y + 4));
    t.setAttribute('fill', '#fff');
    t.setAttribute('font-size', '11');
    t.textContent = p.name || '';
    mapUI.svg.append(t);
  }
  /* 右侧列表 */
  mapUI.count.textContent = `${mapState.roads.length} 条路线 / ${mapState.places.length} 个地点　　方块坐标：X ${m?.originX ?? 0}..${(m?.originX ?? 0) + (m?.width ?? 0) * (m?.blocksPerPixel ?? 1)}　Z ${m?.originZ ?? 0}..${(m?.originZ ?? 0) + (m?.height ?? 0) * (m?.blocksPerPixel ?? 1)}`;
  mapUI.roads.innerHTML = '';
  mapUI.places.innerHTML = '';
  const rowOf = (kind, item, label, color) => {
    const row = document.createElement('div');
    row.className = 'mp-row' + (mapState.sel?.kind === kind && mapState.sel?.id === item.id ? ' is-sel' : '');
    const dot = document.createElement('span');
    dot.className = 'mp-dot';
    dot.style.background = color || '#888';
    const name = document.createElement('span');
    name.textContent = label;
    name.style.flex = '1';
    name.style.cursor = 'pointer';
    name.addEventListener('click', () => { mapState.sel = { kind, id: item.id }; renderMapPanel(); });
    row.append(dot, name);
    return row;
  };
  mapState.roads.forEach((r, i) => mapUI.roads.append(rowOf('road', r, r.name || `路线 ${i + 1}（${(r.points ?? []).length} 点）`, r.color)));
  mapState.places.forEach((p, i) => mapUI.places.append(rowOf('place', p, p.name || `地点 ${i + 1}`, p.color)));
  /* 选中项的编辑表单 */
  mapUI.edit.innerHTML = '';
  const sel = mapState.sel;
  if (sel) {
    const item = sel.kind === 'road' ? mapState.roads.find((r) => r.id === sel.id) : mapState.places.find((p) => p.id === sel.id);
    if (!item) { mapState.sel = null; return; }
    const form = document.createElement('div');
    form.append(Object.assign(document.createElement('div'), { className: 'mp-hint', textContent: sel.kind === 'road' ? '这条路' : '这个地点' }));
    form.append(boardInput(item.name ?? '', '名字', (v) => { item.name = v; mapState.dirty = true; }));
    if (sel.kind === 'place') {
      const icon = boardInput(item.icon ?? '', '图标（一个 emoji，可选）', (v) => { item.icon = v; mapState.dirty = true; });
      const note = boardInput(item.note ?? '', '备注（可选）', (v) => { item.note = v; mapState.dirty = true; });
      form.append(icon, note);
      form.append(Object.assign(document.createElement('div'), { className: 'mp-hint', textContent: `方块坐标：${item.wx}, ${item.wz}` }));
    } else {
      const w = boardInput(String(item.width ?? 3), '线宽 1–40', (v) => { const n = Number(v); if (n >= 1 && n <= 40) { item.width = n; mapState.dirty = true; } });
      form.append(w);
      const dashed = document.createElement('label');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = item.dashed === true;
      cb.addEventListener('change', () => { item.dashed = cb.checked; mapState.dirty = true; renderMapPanel(); });
      dashed.append(cb, document.createTextNode(' 虚线（小径）'));
      form.append(dashed);
    }
    /* 颜色 */
    const palette = document.createElement('div');
    palette.className = 'mp-row';
    for (const c of MAP_COLORS_UI) {
      const b = document.createElement('button');
      b.className = 'mp-dot';
      b.style.border = '2px solid ' + (item.color === c ? '#fff' : 'transparent');
      b.style.width = '1.1rem';
      b.style.height = '1.1rem';
      b.title = c;
      b.addEventListener('click', () => { item.color = c; mapState.dirty = true; renderMapPanel(); });
      palette.append(b);
    }
    form.append(palette);
    const del = document.createElement('button');
    del.className = 'btn btn--ghost boardedit__mini boardedit__del';
    del.textContent = '删除';
    del.addEventListener('click', () => {
      if (!confirm('删掉这个标注？')) return;
      if (sel.kind === 'road') mapState.roads = mapState.roads.filter((r) => r.id !== sel.id);
      else mapState.places = mapState.places.filter((p) => p.id !== sel.id);
      mapState.sel = null;
      mapState.dirty = true;
      renderMapPanel();
    });
    form.append(del);
    mapUI.edit.append(form);
  }
  mapUI.btnSave.textContent = mapState.dirty ? '保存标注 ●' : '保存标注';
}

async function saveMapMarks() {
  if (!mapState.cur) return;
  const body = { id: mapState.cur.id, roads: mapState.roads, places: mapState.places };
  try {
    const r = await api('/api/maps', { method: 'POST', body: JSON.stringify(body) });
    if (r?.ok) {
      mapState.dirty = false;
      /* 把服务端清洗后的结果拉回来（坐标三位小数、非法颜色被丢掉这类） */
      const fresh = await api('/api/maps');
      mapState.maps = fresh?.maps ?? mapState.maps;
      mapState.cur = mapState.maps.find((m) => m.id === mapState.cur.id) ?? mapState.cur;
      mapState.roads = JSON.parse(JSON.stringify(mapState.cur?.roads ?? []));
      mapState.places = JSON.parse(JSON.stringify(mapState.cur?.places ?? []));
      renderMapPanel();
      toast(`标注已保存：${r.map?.roads ?? 0} 条路线 / ${r.map?.places ?? 0} 个地点`);
    } else {
      toast('保存失败：' + (r?.error || '服务端没认'), true);
    }
  } catch (err) {
    toast('保存失败：' + err.message, true);
  }
}

async function openMapsModal() {
  markWorkspaceActive('maps');
  buildMapsModal();
  mapUI.modal.hidden = false;
  try {
    const r = await api('/api/maps');
    mapState.maps = r?.maps ?? [];
    mapState.cur = mapState.maps[0] ?? null;
    mapState.roads = JSON.parse(JSON.stringify(mapState.cur?.roads ?? []));
    mapState.places = JSON.parse(JSON.stringify(mapState.cur?.places ?? []));
    mapState.pending = [];
    mapState.sel = null;
    mapState.dirty = false;
    mapState.zoom = 0.5;
    mapState.tx = 40;
    mapState.ty = 40;
    renderMapPanel();
  } catch (err) {
    toast('读地图失败：' + err.message, true);
  }
}

/**
 * 收起地图面板（切到别的工作面时由 closeWorkspace 调）。
 *
 * ⚠ 这里**不弹 confirm**：切工作面是"换块地方干活"，不是"要把这份标注扔掉"；
 *   该问一句的是面板里那颗「关闭」按钮（见 buildMapsModal 里 mp-close 的绑定）。
 *
 * ⚠ 草稿不跨面板存活：openMapsModal 每次打开都会重新 GET /api/maps，把
 *   roads / places 整份覆盖成盘上那份。所以切走前没保存的标注留不住 ——
 *   这也是这里顺手把 dirty 清掉的原因：不清的话切回来会顶着「保存标注 ●」，
 *   而手上其实已经是盘上那份，那个点只会骗人。
 */
function closeMapsModal() {
  if (!mapUI) return;
  mapUI.modal.hidden = true;
  mapState.dirty = false;
}

/**
 * 「相册」块的面板（2026-11-11）
 *
 * 用户原话：「目前页面编辑的传图模式过于麻烦 需要一个一个传 …… 可以连续批量上传照片
 * 点开照片后会显示大图以及描述（如果有描述的话）」。
 *
 * 所以这一块的重点是**一次收一批**：拖进来 / Ctrl+V / 点开选文件多选，全都走
 * uploadImage 一张张传（并发不了，但不用你一张张点），传完自动铺成一行行缩略图，
 * 每行一个描述框。整块可反复加，一个页面能放好几个相册、各自管自己的 photos。
 */
/**
 * 涣愿终池的核心区（2026-11-17）。
 *
 * 这一块**没有内容可编** —— 四个盘子里的东西是按"今天"在浏览器里现挑的
 * （`/cistern.json` + 访问者自己的表）。面板里只给两样：
 *   · 大标题（默认「涣愿终池」）
 *   · 可选的实景底图（不给就用默认那套 FA 天空 / 水面 / 泡泡）。
 * 页面的文案介绍照样用「＋文字」「＋图片」摆在它上面或下面。
 */
function cisternFields(block) {
  const wrap = document.createElement('div');
  wrap.className = 'pblock-edit__body';
  wrap.append(
    boardInput(block.text ?? '', '核心区的大标题（留空就是「涣愿终池」）', (v) => {
      block.text = v;
    })
  );

  const bgRow = document.createElement('div');
  bgRow.className = 'pblock-edit__row';
  bgRow.append(
    linkField(block.bg ?? '', '实景底图（可留空：留空就用默认那套天空 + 水面 + 泡泡）', (v) => {
      block.bg = v;
    })
  );
  wrap.append(bgRow);

  const tip = document.createElement('p');
  tip.className = 'pblock-edit__hint';
  tip.textContent =
    '这一块的内容每天自己换：历年这一天的精华 / 时间轴事件与时刻 / 可考据的冰山词条 / 冰室日记卡片。'
    + '页面的介绍文字照常加在它上面或下面就行。';
  wrap.append(tip);
  return wrap;
}

function albumFields(block) {
  const wrap = document.createElement('div');
  wrap.className = 'pblock-edit__body';
  if (!Array.isArray(block.photos)) block.photos = [];

  wrap.append(boardInput(block.text ?? '', '相册标题（可留空）', (v) => { block.text = v; }));

  const drop = document.createElement('div');
  drop.className = 'pblock-edit__row';
  drop.style.cssText = 'min-height:4.5rem;display:flex;align-items:center;justify-content:center;'
    + 'border:1px dashed rgba(255,120,190,.5);border-radius:8px;padding:.6rem;color:#ffd9ef;cursor:pointer;text-align:center';
  drop.textContent = '拖照片到这里，或点这里选（可多选；也可以 QQ 截图后 Ctrl+V）';
  const file = document.createElement('input');
  file.type = 'file';
  file.accept = 'image/*';
  file.multiple = true;
  file.style.display = 'none';
  /* 虚线框和「粘贴」并排一行：框占满剩下的宽度，按钮立在右边 */
  const dropRow = document.createElement('div');
  dropRow.className = 'pblock-edit__row';
  dropRow.style.cssText = 'align-items:center;gap:.5rem';
  dropRow.append(drop);
  drop.style.flex = '1 1 10rem';
  drop.style.minWidth = '0';
  wrap.append(dropRow, file);
  /* 同上：那行「点这里选」得真能点开系统选择框（2026-11-25 补） */
  drop.addEventListener('click', () => file.click());

  const addFiles = async (files) => {
    const list = [...(files || [])].filter((f) => /^image\//.test(String(f.type || '')));
    if (!list.length) return;
    const was = drop.textContent;
    let ok = 0;
    for (const [i, f] of list.entries()) {
      drop.textContent = `正在上传第 ${i + 1} / ${list.length} 张…`;
      try {
        const src = await uploadImage(f);
        block.photos.push({ id: newBlockId(block.id), src, note: '' });
        ok += 1;
      } catch (err) {
        toast(`「${f.name || '一张'}」没传上去：${err.message}`, true);
      }
    }
    drop.textContent = was;
    if (ok) {
      renderPageEditor();
      toast(`加了 ${ok} 张照片`);
    }
  };
  /* 拖 / 粘 / 点选都交给全站那个统一入口（它已经会认 file input 并接管点击） */
  const entry = attachImageIntake({
    el: drop,
    input: file,
    multiple: true,
    label: '相册',
    title: '拖多张进来、或者点它选多张',
    onFiles: addFiles,
    onUrl: (url) => {
      block.photos.push({ id: newBlockId(block.id), src: url, note: '' });
      renderPageEditor();
    },
  });
  /* 「粘贴」：Ctrl+V 得先把焦点弄进那个口里，按钮不用（站长 11-26 要的） */
  dropRow.append(clipboardButton(entry));

  /* 一张一行：缩略图 + 描述 + 排序 + 删除 */
  const list = document.createElement('div');
  block.photos.forEach((ph, i) => {
    const row = document.createElement('div');
    row.className = 'pblock-edit__row';
    row.style.cssText = 'align-items:center;gap:.5rem';
    const thumb = document.createElement('img');
    thumb.src = ph.src;
    thumb.alt = '';
    thumb.style.cssText = 'width:3rem;height:3rem;object-fit:cover;border-radius:6px;flex:0 0 auto';
    const note = boardInput(ph.note ?? '', '这张照片的描述（可留空）', (v) => {
      if (v.trim()) ph.note = v;
      else delete ph.note;
    });
    note.style.flex = '1';
    const mini = (label, title, fn, cls = '') => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `btn btn--ghost boardedit__mini ${cls}`.trim();
      b.textContent = label;
      b.title = title;
      b.addEventListener('click', fn);
      return b;
    };
    row.append(
      thumb,
      note,
      mini('↑', '往前挪一张', () => {
        if (i === 0) return;
        [block.photos[i - 1], block.photos[i]] = [block.photos[i], block.photos[i - 1]];
        renderPageEditor();
      }),
      mini('↓', '往后挪一张', () => {
        if (i === block.photos.length - 1) return;
        [block.photos[i + 1], block.photos[i]] = [block.photos[i], block.photos[i + 1]];
        renderPageEditor();
      }),
      cropButton({
        label: '相册图片',
        get: () => String(ph.src || ''),
        set: (v) => {
          ph.src = v;
        },
        after: () => renderPageEditor(),
      }),
      mini('删除', '从相册里删掉这张', () => {
        block.photos.splice(i, 1);
        renderPageEditor();
      }, 'boardedit__del')
    );
    list.append(row);
  });
  wrap.append(list);

  const hint = document.createElement('p');
  hint.className = 'pblock-edit__hint';
  hint.textContent = `这个相册有 ${block.photos.length} 张。站上点一张会放大看原图，描述会显示在照片墙下面、也会显示在大图下面。一个页面可以放好几个相册，各管各的照片。`;
  wrap.append(hint);
  return wrap;
}

/**
 * 「图鉴」块的面板（2026-11-23）
 *
 * 站长原话：「图鉴的整体框架基本与相册一致 方便以正方形框展示大量图片 唯一不同的有两点：
 *  1.图鉴点击后并不展示图片 而是直接跳转到一个新的页面来介绍图鉴角色 所以需要点击跳转
 *    链接的功能  2.图鉴可能会堆下大量图片 所以需要翻页功能 默认状态下每页展示36个……
 *    旁边有一个按钮 点开后可以选择每页36/每页108/每页216」
 * 后来又补：「另外图鉴允许新建条目时不上传图片只写名字 方便预留占位符」。
 *
 * 所以和相册面板的两处不同：
 *   · 每条多一个「点它跳去哪」——这就是图鉴的用处（点了去角色页，不打开展图）；
 *   · **可以不传图**：＋空白条目 / 清掉图，都还是条目，站上画成占位方块。
 * 批量拖图进来仍然一次建一批（名字先用文件名），省得一个个点。
 */
function codexFields(block) {
  const wrap = document.createElement('div');
  wrap.className = 'pblock-edit__body';
  if (!Array.isArray(block.items)) block.items = [];

  wrap.append(boardInput(block.text ?? '', '图鉴标题（可留空）', (v) => { block.text = v; }));

  /* ---- 一次拖一批图：一张图一个条目，名字先用文件名 ---- */
  const drop = document.createElement('div');
  drop.className = 'pblock-edit__row';
  drop.style.cssText = 'min-height:4.5rem;display:flex;align-items:center;justify-content:center;'
    + 'border:1px dashed rgba(255,120,190,.5);border-radius:8px;padding:.6rem;color:#ffd9ef;cursor:pointer;text-align:center';
  drop.textContent = '拖图片到这里，或点这里选（可多选；一张图建一个条目，名字先用文件名）';
  const file = document.createElement('input');
  file.type = 'file';
  file.accept = 'image/*';
  file.multiple = true;
  file.style.display = 'none';
  const dropRow = document.createElement('div');
  dropRow.className = 'pblock-edit__row';
  dropRow.style.cssText = 'align-items:center;gap:.5rem';
  dropRow.append(drop);
  drop.style.flex = '1 1 10rem';
  drop.style.minWidth = '0';
  wrap.append(dropRow, file);
  /* 「点这里选」要真能点开：attachImageIntake 不代管点击（2026-11-25 补） */
  drop.addEventListener('click', () => file.click());

  /** 文件名去掉扩展名当条目名（之后可以改；不留空名） */
  const nameFromFile = (f) => String(f?.name || '')
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/^\d{8}[-_]?/, '')
    .trim();

  const addFiles = async (files) => {
    const list = [...(files || [])].filter((f) => /^image\//.test(String(f.type || '')));
    if (!list.length) return;
    const was = drop.textContent;
    let ok = 0;
    for (const [i, f] of list.entries()) {
      drop.textContent = `正在上传第 ${i + 1} / ${list.length} 张…`;
      try {
        const src = await uploadImage(f);
        block.items.push({ id: newBlockId(block.id), name: nameFromFile(f), src });
        ok += 1;
      } catch (err) {
        toast(`「${f.name || '一张'}」没传上去：${err.message}`, true);
      }
    }
    drop.textContent = was;
    if (ok) {
      renderPageEditor();
      toast(`加了 ${ok} 个图鉴条目（名字先用文件名，可以在下面改）`);
    }
  };
  const entry = attachImageIntake({
    el: drop,
    input: file,
    multiple: true,
    label: '图鉴',
    title: '拖多张进来、或者点它选多张（一张一条）',
    onFiles: addFiles,
    onUrl: (url) => {
      block.items.push({ id: newBlockId(block.id), name: '', src: url });
      renderPageEditor();
    },
  });
  /* 同相册：点「粘贴」= 剪贴板里的图一张建一个条目（名字仍先用文件名） */
  dropRow.append(clipboardButton(entry));

  /* ---- 只有名字的占位条目（不传图） ---- */
  const addRow = document.createElement('div');
  addRow.className = 'pblock-edit__row';
  const addEmpty = document.createElement('button');
  addEmpty.type = 'button';
  addEmpty.className = 'btn btn--ghost';
  addEmpty.textContent = '＋ 空白条目（只写名字，先占位）';
  addEmpty.addEventListener('click', () => {
    block.items.push({ id: newBlockId(block.id), name: '' });
    renderPageEditor();
  });
  addRow.append(addEmpty);
  wrap.append(addRow);

  /* ---- 每个条目一行：预览 + 名字 + 链接 + 排序 / 去图 / 删除 ---- */
  const list = document.createElement('div');
  const mini = (label, title, fn, cls = '') => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `btn btn--ghost boardedit__mini ${cls}`.trim();
    b.textContent = label;
    b.title = title;
    b.addEventListener('click', fn);
    return b;
  };
  block.items.forEach((it, i) => {
    const row = document.createElement('div');
    row.className = 'pblock-edit__row';
    row.style.cssText = 'align-items:center;gap:.5rem;flex-wrap:wrap';

    /*
      每一条自己的上传口（2026-11-25 补的）：
      站长原话「如果先建好了带名字的条目不传图 那么这个条目就永远不能传图了」——
      以前只有块顶上那个批量口，它只会**新加**条目，已经在列表里的那条再没地方塞图。
      现在每一行自己就是一个接入口：点缩略图、点「传图」，或者把图直接拖到这一行上。
    */
    const file = document.createElement('input');
    file.type = 'file';
    file.accept = 'image/*';
    file.hidden = true;

    let thumb;
    if (it.src) {
      thumb = document.createElement('img');
      thumb.src = it.src;
      thumb.alt = '';
      thumb.style.cssText = 'width:3rem;height:3rem;object-fit:cover;border-radius:6px;flex:0 0 auto;cursor:pointer';
    } else {
      /* 没图：画一个虚线小方块（和站上那个占位一个意思），点它就是传图 */
      thumb = document.createElement('span');
      thumb.textContent = '占位';
      thumb.style.cssText = 'width:3rem;height:3rem;display:flex;align-items:center;justify-content:center;'
        + 'border:1px dashed rgba(255,120,190,.55);border-radius:6px;flex:0 0 auto;cursor:pointer;'
        + 'font-size:.68rem;color:rgba(255,217,239,.75)';
    }
    thumb.title = it.src
      ? '点它换这张图（也可以把图直接拖到这一行）'
      : '这条还没有图：点它传一张（站上会画成占位方块，名字照常显示）';
    thumb.addEventListener('click', () => file.click());

    const name = boardInput(it.name ?? '', '名字（必填：只有名字也能当占位）', (v) => {
      if (v.trim()) it.name = v;
      else delete it.name;
    });
    name.style.flex = '1 1 10rem';

    const link = linkField(it.href ?? '', '点它跳去哪（/huaya/… 或 https://…；留空就只展示）', (v) => {
      const t = v.trim();
      if (t) it.href = t;
      else delete it.href;
    });
    link.style.flex = '1 1 12rem';
    /* 链接框可以从下面这张候选表里挑（都是现有页面的地址），手打也不会打错 */
    link.setAttribute('list', 'codex-link-pages');

    /*
      动作挤在一排（.pblock-edit__acts 不换行）：传图 / 换图、去图、截取、↑ ↓、删除。
      以前有图的那几条会多出两个按钮，把「删除」顶到第二行去 ——
      站长那边看到的就是「先传了图就删不掉，得先取图再删」。
    */
    const acts = document.createElement('span');
    acts.className = 'pblock-edit__acts';
    acts.append(
      mini(it.src ? '换图' : '传图',
        it.src ? '换掉这一条的图（也可以把图拖到这一行）' : '给这一条传一张图（也可以把图拖到这一行）',
        () => file.click())
    );
    if (it.src) {
      acts.append(
        mini('去图', '删掉这张图，改回占位方块（条目和名字都留着）', () => {
          delete it.src;
          renderPageEditor();
        }),
        cropButton({
          label: '图鉴图片',
          get: () => String(it.src || ''),
          set: (v) => {
            it.src = v;
          },
          after: () => renderPageEditor(),
        })
      );
    }
    acts.append(
      mini('↑', '往前挪一个', () => {
        if (i === 0) return;
        [block.items[i - 1], block.items[i]] = [block.items[i], block.items[i - 1]];
        renderPageEditor();
      }),
      mini('↓', '往后挪一个', () => {
        if (i === block.items.length - 1) return;
        [block.items[i + 1], block.items[i]] = [block.items[i], block.items[i + 1]];
        renderPageEditor();
      }),
      mini('删除', '从图鉴里删掉这一条', () => {
        block.items.splice(i, 1);
        renderPageEditor();
      }, 'boardedit__del')
    );

    row.append(thumb, name, link, acts, file);
    /*
      拖 / 粘到这一行 = 换这一条的图；块顶上那个口仍然是「一张图建一个新条目」。
      两个口各管各的，drop 会 stopPropagation，不会一次进两份。
    */
    const rowEntry = attachImageIntake({
      el: row,
      input: file,
      label: '图鉴图片',
      onFiles: async ([f]) => {
        if (!f) return;
        try {
          it.src = await uploadImage(f);
          markStudioDirty();
          renderPageEditor();
          toastUploaded('这一条的图传好了');
        } catch (err) {
          toast(`「${f.name || '一张'}」没传上去：${err.message}`, true);
        }
      },
      onUrl: (url) => {
        it.src = url;
        markStudioDirty();
        renderPageEditor();
        toast('图片地址已填上这一条（拖进来的是链接）');
      },
    });
    /* 「粘贴」紧挨着「传图 / 换图」：Ctrl+V 要先把焦点点进这一行，按钮不用 */
    acts.insertBefore(clipboardButton(rowEntry), acts.children[1] || null);
    list.append(row);
  });
  wrap.append(list);

  /*
    链接候选：整棵版块树里那些**会生成页面**的节点（链接版块是叶子，不算页面）。
    用 datalist 而不是下拉：既能挑，也能直接贴外链。
  */
  const dl = document.createElement('datalist');
  dl.id = 'codex-link-pages';
  for (const p of flattenBoardNodes()) {
    if (p.external) continue;
    const opt = document.createElement('option');
    opt.value = p.url;
    opt.label = p.node?.title || p.node?.id || p.url;
    dl.append(opt);
  }
  wrap.append(dl);

  const withImg = block.items.filter((it) => it.src).length;
  const hint = document.createElement('p');
  hint.className = 'pblock-edit__hint';
  hint.textContent = `这个图鉴有 ${block.items.length} 个条目（${withImg} 个有图、`
    + `${block.items.length - withImg} 个只有名字）。站上默认每页 36 个，旁边可以切 36 / 108 / 216；`
    + '点一个条目会跳到它的链接（不再打开大图）。条目可以只写名字不传图，站上就是占位方块。';
  wrap.append(hint);
  return wrap;
}
/** 一个块的字段区 */
function blockFields(block) {
  const wrap = document.createElement('div');
  wrap.className = 'pblock-edit__body';

  if (block.type === 'text') {
    const ta = document.createElement('textarea');
    ta.className = 'input pblock-edit__text';
    ta.rows = 5;
    ta.placeholder = TEXT_HINT;
    ta.value = block.text ?? '';
    ta.addEventListener('input', () => {
      block.text = ta.value;
    });
    wrap.appendChild(ta);

    /*
      文字块是 Markdown，图能直接插进去 —— 一次拖 / 粘多张就一次插多行。
      但它不参与粘贴优先级 ③（countsForPaste: false）：页面里这种文字块常有
      好几个，算进去的话「面板里只有一个上传点」那条就永远不成立，
      打开面板直接粘封面反而找不到地方了。
    */
    const entry = attachImageIntake({
      el: ta,
      multiple: true,
      countsForPaste: false,
      label: '文字块',
      title: '也可以直接把图拖进来，或 QQ 截图后 Ctrl+V（一次多张也行）',
      onFiles: async (files) => {
        const lines = [];
        for (const f of files) {
          try {
            const p = await uploadImage(f);
            lines.push(`![${(f.name || '图片').replace(/\.[^.]+$/, '')}](${p})`);
          } catch (err) {
            toast(`上传失败：${err.message}`, true);
          }
        }
        if (!lines.length) return;
        insertIntoTextarea(ta, `\n${lines.join('\n')}\n`);
        toastUploaded(`已插入 ${lines.length} 张图片`);
      },
      onUrl: (url) => {
        insertIntoTextarea(ta, `\n![](${url})\n`);
        toast('图片地址已插进去（拖进来的是链接）');
      },
    });

    /*
      「粘贴图片」：剪贴板里的图按 Markdown 插到光标处（和焦点在框里按 Ctrl+V 一样）。
      单独一行放在文本域下面 —— 「＋ 行内条目」那一块自己是个盒子（里面还有小图标上传），
      塞进去会被挤到最下面。
    */
    const pasteRow = document.createElement('div');
    pasteRow.className = 'pblock-edit__row';
    pasteRow.append(clipboardButton(entry, '粘贴图片'));
    wrap.appendChild(pasteRow);

    const hint = document.createElement('p');
    hint.className = 'pblock-edit__hint';
    hint.textContent = TEXT_HINT;
    wrap.appendChild(hint);
    /* 「＋ 行内条目」：不想背语法的人也能做出"文字 + 旁边一个小图标" */
    wrap.appendChild(inlineItemTool(ta));
    return wrap;
  }

  if (block.type === 'image') {
    const row = document.createElement('div');
    row.className = 'pblock-edit__row';

    const thumb = document.createElement('span');
    thumb.className = 'boardedit__thumb';
    const paint = () => {
      if (block.src) {
        thumb.style.backgroundImage = `url(${block.src})`;
        thumb.classList.remove('boardedit__thumb--empty');
        thumb.title = block.src;
      } else {
        thumb.style.backgroundImage = '';
        thumb.classList.add('boardedit__thumb--empty');
        thumb.title = '还没选图';
      }
    };
    paint();

    const file = document.createElement('input');
    file.type = 'file';
    file.accept = 'image/png,image/jpeg,image/gif,image/webp,image/svg+xml';
    file.hidden = true;

    const pick = document.createElement('button');
    pick.type = 'button';
    pick.className = 'btn btn--ghost boardedit__mini';
    pick.textContent = '选图片';
    pick.title = '也可以直接把图拖进来，或 QQ 截图后 Ctrl+V';
    pick.addEventListener('click', () => file.click());
    const entry = attachImageIntake({
      el: row,
      input: file,
      label: '图片块',
      onFiles: async ([f]) => {
        try {
          block.src = await uploadImage(f);
          paint();
          toastUploaded('图片传好了');
        } catch (err) {
          toast(`传图失败：${err.message}`, true);
        }
      },
      onUrl: (url) => {
        block.src = url;
        paint();
        toast('图片地址已填上（拖进来的是链接）');
      },
    });

    const alt = boardInput(block.alt ?? '', '说明文字（可留空）', (v) => {
      block.alt = v;
    });

    const width = pageSelect(IMG_WIDTHS, block.width ?? 'wide', (v) => {
      block.width = v;
    });

    row.append(
      thumb,
      pick,
      clipboardButton(entry),
      cropButton({
        label: '图片块',
        get: () => String(block.src || ''),
        set: (v) => {
          block.src = v;
        },
        after: () => paint(),
      }),
      alt,
      width,
      file,
    );
    wrap.appendChild(row);
    return wrap;
  }

  if (block.type === 'link') {
    const row = document.createElement('div');
    row.className = 'pblock-edit__row';
    row.append(
      boardInput(block.text ?? '', '链接文字', (v) => {
        block.text = v;
      }),
      // 链接块也能直接指到页面里的某个标题/图片/段落
      withAnchorPick(
        boardInput(block.href ?? '', '地址（站内写 /huaya，站外写 https://…）', (v) => {
          block.href = v.trim();
        })
      )
    );
    wrap.appendChild(row);
    return wrap;
  }

  if (block.type === 'divider') {
    const row = document.createElement('div');
    row.className = 'pblock-edit__row';
    row.append(
      boardInput(block.text ?? '', '中间那句话（可留空，就是一条线）', (v) => {
        block.text = v;
      })
    );
    wrap.appendChild(row);
    return wrap;
  }

  if (block.type === 'columns') {
    const row = document.createElement('div');
    row.className = 'pblock-edit__row pblock-edit__row--cols';
    const cell = (key, label) => {
      const box = document.createElement('label');
      box.className = 'pblock-edit__cell';
      const cap = document.createElement('span');
      cap.className = 'pblock-edit__hint';
      cap.textContent = label;
      const ta = document.createElement('textarea');
      ta.className = 'input pblock-edit__text';
      ta.rows = 4;
      ta.placeholder = TEXT_HINT;
      ta.value = block[key] ?? '';
      ta.addEventListener('input', () => {
        block[key] = ta.value;
      });
      box.append(cap, ta);
      return box;
    };
    row.append(cell('left', '左栏'), cell('right', '右栏'));
    wrap.appendChild(row);
    return wrap;
  }

  if (block.type === 'video') {
    const row = document.createElement('div');
    row.className = 'pblock-edit__row';
    row.append(
      boardInput(block.src ?? '', '视频地址：/video/x.mp4 或 B 站 / YouTube 链接', (v) => {
        block.src = v.trim();
      }),
      boardInput(block.caption ?? '', '说明文字（可留空）', (v) => {
        block.caption = v;
      })
    );
    const hint = document.createElement('p');
    hint.className = 'pblock-edit__hint';
    hint.textContent = '视频文件（mp4 / webm）直接播；B 站和 YouTube 链接会自动换成播放器。';
    wrap.append(row, hint);
    return wrap;
  }

  if (block.type === 'posts') {
    const row = document.createElement('div');
    row.className = 'pblock-edit__row';
    row.append(
      boardInput(block.text ?? '', '小标题（可留空，就只有列表）', (v) => {
        block.text = v;
      })
    );
    const hint = document.createElement('p');
    hint.className = 'pblock-edit__hint';
    hint.textContent = '列的是一直归在这一页名下的文章 / 手记。插了这一块，页面底部就不再自动列一遍。';
    wrap.append(row, hint);
    return wrap;
  }

  if (block.type === 'toc') {
    const row = document.createElement('div');
    row.className = 'pblock-edit__row';
    row.append(
      boardInput(block.text ?? '', '目录的标题（可留空，默认就叫「目录」）', (v) => {
        block.text = v;
      })
    );
    const hint = document.createElement('p');
    hint.className = 'pblock-edit__hint';
    hint.textContent =
      '自动把这一页里所有「## 小标题」和「### 子标题」收集成一份带序号的目录，点一条就跳到那里。它自己不产生正文，放在开头最像目录。页面里还没有小标题时，先在上面加个文字块写 ## 标题。';
    wrap.append(row, hint);
    return wrap;
  }

  /*
    助手日志 / 近期更新（2026-09-28 加的）：
    两块的内容都不在这个页面数据里（日志在 src/data/mianyu.json、
    "最近改过哪些页"在 src/data/recent-edits.json），所以面板上只有标题（和条数）。
  */
  if (block.type === 'logs') {
    const row = document.createElement('div');
    row.className = 'pblock-edit__row';
    row.append(
      boardInput(block.text ?? '', '这一块的标题（可留空，默认就叫「眠鱼志」）', (v) => {
        block.text = v;
      })
    );
    const hint = document.createElement('p');
    hint.className = 'pblock-edit__hint';
    hint.textContent =
      '把「眠鱼志」那份日志（src/data/mianyu.json）按天铺在这里：一天一栏，日期自动带锚点（能深层链接到某一天）。日志由助手的工具写（node tools/memory/append-log.mjs），和这个页面数据是分开的两份文件 —— 编辑器保存版块树不会覆盖它，助手写日志也不会覆盖你的改动。';
    wrap.append(row, hint);
    return wrap;
  }

  if (block.type === 'sidebar') {
    const row = document.createElement('div');
    row.className = 'pblock-edit__row';
    const head = boardInput(block.text ?? '', '这一栏的标题（可留空）', (v) => {
      block.text = v;
    });
    const span = boardInput(String(block.span ?? 3), '跨几个板块（默认 3）', (v) => {
      const n = Number(v);
      block.span = Number.isFinite(n) && n >= 1 ? Math.min(20, Math.round(n)) : 3;
    });
    span.style.maxWidth = '9rem';
    row.append(head, span);

    const hint = document.createElement('p');
    hint.className = 'pblock-edit__hint';
    hint.textContent =
      '侧边栏排在页面右侧，纵向跨「几个板块」那么多块；它比那几个块高时行高会跟着长'
      + '（自适应，不用你算）。手机上没有右侧那一栏，它会落在正文里的同一位置。'
      + '格子 = 左边小标题 + 右边内容，可自由增删；「条目列表」那一格就是导航条目那个样子'
      + '（文字 + 小图标 + 地址），图会缩成栏子那么宽。';
    wrap.append(row, hint, sidebarRowsEditor(block));
    return wrap;
  }

  if (block.type === 'recent') {
    const row = document.createElement('div');
    row.className = 'pblock-edit__row';
    const title = boardInput(block.text ?? '', '这一块的标题（可留空，默认就叫「近期更新」）', (v) => {
      block.text = v;
    });
    const count = boardInput(String(block.count ?? 3), '列几个（默认 3）', (v) => {
      const n = Number(v);
      block.count = Number.isFinite(n) && n >= 1 ? Math.min(12, Math.round(n)) : 3;
    });
    count.style.maxWidth = '6rem';
    row.append(title, count);
    const hint = document.createElement('p');
    hint.className = 'pblock-edit__hint';
    hint.textContent =
      '列出最近在编辑器里**保存过**的几个页面（页面名 + 改动时间），点一张跳过去。数据来自 src/data/recent-edits.json：编辑器每次保存都会往那儿记一笔（同一页只留最新一条）。认不出来的地址会自动跳过（页面删了就不会剩一张点不开的卡）。';
    wrap.append(row, hint);
    return wrap;
  }

  /*
    导航块：**引用**分类库里的几个大分类，不是把条目拷一份进来。
    页面里存的就是 `cats`（分类 id 的列表，顺序 = 页面上的顺序），
    所以分类内容改了不用动任何页面（保存分类时服务端会重新构建）。
  */
  if (block.type === 'nav') {
    return navBlockFields(block);
  }

  if (block.type === 'map') {
    wrap.appendChild(mapFields(block));
    return wrap;
  }

  if (block.type === 'album') return albumFields(block);
  if (block.type === 'codex') return codexFields(block);
  if (block.type === 'cistern') return cisternFields(block);
  if (block.type === 'card') return cardBlockFields(block);
  if (block.type === 'cardbox') return cardboxBlockFields(block);

  // children：把这一层的子页面铺在这里
  const row = document.createElement('div');
  row.className = 'pblock-edit__row';
  const shape = pageSelect(CARD_SHAPES, block.shape ?? 'wide', (v) => {
    block.shape = v;
  });
  const size = pageSelect(CARD_SIZES, block.size ?? 'l', (v) => {
    block.size = v;
  });
  const hint = document.createElement('span');
  hint.className = 'pblock-edit__hint pblock-edit__hint--inline';
  hint.textContent = '整块的默认比例和大小；单张想不一样，在下面「这一页的子版块」里单独设';
  row.append(shape, size, hint);
  wrap.appendChild(row);

  const kids = Array.isArray(pageNode?.children) ? pageNode.children : [];
  if (!kids.length) {
    const none = document.createElement('p');
    none.className = 'pblock-edit__hint';
    none.textContent = '这一页还没有子版块 —— 在下面「这一页的子版块」里加几个，它们就会铺在这里。';
    wrap.appendChild(none);
    return wrap;
  }
  /*
    2026-09-24 起这一块铺的是「**还没被单张卡 / 卡片框挑走**的」子页面。
    所以这里要报一下这一块实际会铺哪几张 —— 不然用户会以为"卡片丢了"。
  */
  const restHere = kids.filter((k) => !pickedChildIds().has(k.id));
  const rest = document.createElement('p');
  rest.className = 'pblock-edit__hint pblock-rest-hint';
  rest.textContent = restHere.length
    ? `这一块铺的是还没被单张卡 / 卡片框挑走的 ${restHere.length} 张：${restHere.map((k) => k.title || '(没写名字)').join('、')}`
    : '这一层的子页面都已经被单张卡 / 卡片框挑走了，这一块现在是空的。';
  wrap.appendChild(rest);
  return wrap;
}

/**
 * 这一页上已经被「单张卡 / 卡片框」挑走的子页面 id。
 *
 * 站点那边（PageContent.astro）也是按这个口径算「子页面块还剩哪些要铺」的 ——
 * 两边必须一致，不然编辑器里说的和页面上看到的就是两回事。
 */
function pickedChildIds() {
  const out = new Set();
  for (const b of pageDraft) {
    if (!b) continue;
    if (b.type === 'card' && b.ref) out.add(b.ref);
    else if (b.type === 'cardbox') for (const r of b.refs ?? []) out.add(r);
  }
  return out;
}

/**
 * 单张子页面卡（2026-09-24）。
 *
 * 挑的就是**这一页的子版块**：卡片的名字 / 封面 / 链接都跟着树走，
 * 这里只决定"摆哪一张"和这一块的默认比例 / 大小。
 * 想在一张卡前后加文字？加完文字再加一张卡就行 —— 这正是这次重构要解决的问题。
 */
function cardBlockFields(block) {
  const wrap = document.createElement('div');
  wrap.className = 'pblock-edit__body';
  const kids = Array.isArray(pageNode?.children) ? pageNode.children : [];

  if (!kids.length) {
    const none = document.createElement('p');
    none.className = 'pblock-edit__hint';
    none.textContent = '这一页还没有子版块 —— 先到下面「这一页的子版块」里加一个，再回来挑。';
    wrap.appendChild(none);
    return wrap;
  }

  const row = document.createElement('div');
  row.className = 'pblock-edit__row';
  const cap = document.createElement('span');
  cap.className = 'pblock-edit__sub';
  cap.textContent = '摆哪一张';
  const pick = pageSelect(
    [['', '（挑一张子页面）'], ...kids.map((k) => [k.id, k.title || '(没写名字)'])],
    block.ref ?? '',
    (v) => {
      if (v) block.ref = v;
      else block.ref = '';
      markStudioDirty();
      renderPageEditor();
    }
  );
  const shape = pageSelect(CARD_SHAPES, block.shape ?? 'wide', (v) => {
    block.shape = v;
    markStudioDirty();
  });
  const size = pageSelect(CARD_SIZES, block.size ?? 'l', (v) => {
    block.size = v;
    markStudioDirty();
  });
  const hint = document.createElement('span');
  hint.className = 'pblock-edit__hint pblock-edit__hint--inline';
  hint.textContent = '卡片的标题 / 封面 / 链接都跟着那个子版块走；单张要不一样，在下面「这一页的子版块」里单独设。';
  row.append(cap, pick, shape, size, hint);
  wrap.appendChild(row);

  if (block.ref && !kids.some((k) => k.id === block.ref)) {
    const warn = document.createElement('p');
    warn.className = 'pblock-edit__hint pblock-card__warn';
    warn.textContent = `这张卡指向的子版块（${block.ref}）已经不在了 —— 页面上不会画它，请重新挑一张。`;
    wrap.appendChild(warn);
  }
  return wrap;
}

/**
 * 子版块框（2026-09-24）：有边框、自己会滚的容器，按顺序装若干张子页面卡。
 * 面板和导航块那张一个做法：上面勾选 = 放进框，下面那一栏排顺序（页面上就按那个顺序）。
 */
function cardboxBlockFields(block) {
  const wrap = document.createElement('div');
  wrap.className = 'pblock-edit__body';
  const kids = Array.isArray(pageNode?.children) ? pageNode.children : [];
  block.refs = Array.isArray(block.refs) ? block.refs.filter((r) => typeof r === 'string') : [];

  if (!kids.length) {
    const none = document.createElement('p');
    none.className = 'pblock-edit__hint';
    none.textContent = '这一页还没有子版块 —— 先到下面「这一页的子版块」里加几个，再回来往框里放。';
    wrap.appendChild(none);
    return wrap;
  }

  /* 框高：留空 = 用样式里的默认高度（约 360px） */
  const maxRow = document.createElement('div');
  maxRow.className = 'pblock-edit__row';
  const maxCap = document.createElement('span');
  maxCap.className = 'pblock-edit__sub';
  maxCap.textContent = '框高';
  const maxInput = document.createElement('input');
  maxInput.type = 'number';
  maxInput.className = 'input pblock-cardbox__max';
  maxInput.min = '120';
  maxInput.max = '2400';
  maxInput.step = '10';
  maxInput.placeholder = '默认（约 360px）';
  maxInput.value = block.max ? String(block.max) : '';
  maxInput.title = '超过这个高度就在框里上下滚动；留空用默认高度';
  maxInput.addEventListener('input', () => {
    const n = Number(maxInput.value);
    if (maxInput.value === '' || !Number.isFinite(n)) delete block.max;
    else block.max = Math.round(n);
    markStudioDirty();
  });
  const px = document.createElement('span');
  px.className = 'pblock-edit__hint pblock-edit__hint--inline';
  px.textContent = '像素；卡片多出这个高度就在框里滚，整页不会被撑长';
  maxRow.append(maxCap, maxInput, px);
  wrap.appendChild(maxRow);

  const pickCap = document.createElement('p');
  pickCap.className = 'pblock-edit__hint';
  pickCap.textContent = '勾上要放进这个框的子页面（勾的顺序就是放进来的先后，下面还能调）：';
  wrap.appendChild(pickCap);

  const pickBox = document.createElement('div');
  pickBox.className = 'pblock-nav__pick';
  for (const k of kids) {
    const label = document.createElement('label');
    label.className = 'pblock-nav__check';
    label.dataset.kidId = k.id;
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = block.refs.includes(k.id);
    box.addEventListener('change', () => {
      const i = block.refs.indexOf(k.id);
      if (box.checked && i < 0) block.refs.push(k.id);
      if (!box.checked && i >= 0) block.refs.splice(i, 1);
      markStudioDirty();
      renderPageEditor();
    });
    const name = document.createElement('span');
    name.className = 'pblock-nav__cname';
    name.textContent = k.title || '(没写名字)';
    label.append(box, name);
    pickBox.appendChild(label);
  }
  wrap.appendChild(pickBox);

  const orderCap = document.createElement('p');
  orderCap.className = 'pblock-edit__hint';
  orderCap.textContent = '框里的顺序（页面上就按这个排）：';
  wrap.appendChild(orderCap);

  const orderBox = document.createElement('div');
  orderBox.className = 'pblock-nav__order';
  if (!block.refs.length) {
    const none = document.createElement('span');
    none.className = 'pblock-nav__none';
    none.textContent = '（框里还没有卡片）';
    orderBox.appendChild(none);
  }
  block.refs.forEach((id, i) => {
    const kid = kids.find((k) => k.id === id);
    const row = document.createElement('span');
    row.className = 'pblock-nav__orow' + (kid ? '' : ' is-missing');
    row.dataset.kidId = id;
    const name = document.createElement('span');
    name.className = 'pblock-nav__oname';
    name.textContent = kid ? kid.title || '(没写名字)' : `（这一层没有「${id}」）`;
    if (!kid) row.title = '这个 id 在这一层里找不到：页面上会跳过它（不会因此报错）。要么去树里把它加回来，要么在这儿删掉。';
    const mini = (label, t, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn btn--ghost boardedit__mini';
      b.textContent = label;
      b.title = t;
      b.addEventListener('click', fn);
      return b;
    };
    row.append(
      name,
      mini('↑', '往前挪', () => {
        if (i === 0) return;
        [block.refs[i - 1], block.refs[i]] = [block.refs[i], block.refs[i - 1]];
        markStudioDirty();
        renderPageEditor();
      }),
      mini('↓', '往后挪', () => {
        if (i === block.refs.length - 1) return;
        [block.refs[i + 1], block.refs[i]] = [block.refs[i], block.refs[i + 1]];
        markStudioDirty();
        renderPageEditor();
      }),
      mini('✕', '从框里拿掉（子版块本身还在这一层）', () => {
        block.refs.splice(i, 1);
        markStudioDirty();
        renderPageEditor();
      })
    );
    orderBox.appendChild(row);
  });
  wrap.appendChild(orderBox);
  return wrap;
}

/* ---------------------------------------------------------------
   内容块的两个「少点几下」：插到指定位置 / 按住拖着换位置

   以前想在中间插一张图，只能点底部「＋ 图片」（永远插到最后），再一路点 ↑
   把它挪上去 —— 内容一多就是几十下。这里补两条路：

   · 每张卡片头上一个「＋」＝「新块插在这一块后面」，点了会在那张卡下面
     画一条落点提示；底部那排「＋ 文字 / ＋ 图片 / …」就插在那个位置。
     没点过「＋」还是老规矩：插到最后。
   · 每张卡片头上一个把手（⠿），按住上下拖就能换位置，拖到列表上下边缘
     会自动滚动，松手落位。

   拖拽用 pointer 事件自己写，**不用 HTML5 拖放**：内容区里"拖图片进来"
   是要上传的（见上面「图片接入口」那一层），两套拖拽共用 dataTransfer
   会打架 —— 从 QQ 拖张图进来可能变成把卡片挪走。所以把手上的事件一律
   stopPropagation，把手之外（输入框、按钮）一个监听都不加：
   在输入框里选字还是选字。
   --------------------------------------------------------------- */

/** 拖到离列表上下边缘这么近就开始自动滚 */
const PAGE_DRAG_EDGE = 48;
/** 自动滚动每帧最多滚这么多像素（贴得越近越快） */
const PAGE_DRAG_SPEED = 18;

/** 新块该插到第几位（splice 的下标）；-1 = 照老规矩插到最后 */
function pageInsertAt() {
  if (!pageInsertAfterId) return -1;
  const i = pageDraft.findIndex((b) => b.id === pageInsertAfterId);
  // 那一块被删了 / 换页了 → 落点作废，退回「插到最后」，绝不插到别人后面去
  return i < 0 ? -1 : i + 1;
}

/** 底部「添加：」那一排旁边那行小字：现在会插到哪儿 */
function pageInsertNote() {
  const at = pageInsertAt();
  if (at < 0) return '点某一段头上的「＋」＝ 新块插在它后面；不点就还是加在最后。';
  const b = pageDraft[at - 1];
  return `将插到第 ${at} 段（${BLOCK_LABEL[b.type] || b.type}）后面；再点一次那个「＋」就改回插到最后。`;
}

/** 换页 / 清空时把落点和拖拽状态一起收掉：上一页的插入点不该漂到下一页 */
function resetPageBlockPlacement() {
  pageInsertAfterId = null;
  pageActiveBlockId = null;
  stopPageBlockDrag();
}

/** 这一块的卡片元素（id 里可能有中文和特殊字符，不拿它拼选择器） */
function pageBlockEl(blockId) {
  return (
    Array.from(els.pageEditor.querySelectorAll('.pblock-edit')).find(
      (b) => b.dataset.blockId === blockId,
    ) || null
  );
}

/** 现在列表里所有卡片（可以排除正在拖的那一张） */
function pageCardEls(exceptId = '') {
  return Array.from(els.pageEditor.querySelectorAll('.pblock-edit')).filter(
    (b) => b.dataset.blockId !== exceptId,
  );
}

/**
 * 把草稿里第 from 块挪到「摘掉自己之后」的第 to 位。返回真的动了没有。
 * 顺序就是页面上的顺序，改完重画一次就完事。
 */
function movePageDraft(from, to) {
  if (from < 0 || from >= pageDraft.length) return false;
  if (!Number.isFinite(to)) return false;
  to = Math.max(0, Math.min(pageDraft.length - 1, to));
  if (to === from) return false;
  const [block] = pageDraft.splice(from, 1);
  pageDraft.splice(to, 0, block);
  return true;
}

/** 新加 / 挪过的那一块滚进视野并闪一下：内容一多，不指一下根本找不着它落在哪儿 */
function revealPageBlock(blockId) {
  const box = pageBlockEl(blockId);
  if (!box) return;
  box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  box.classList.remove('is-new');
  void box.offsetWidth;                 // 强制重排：连插两次也能各闪一遍
  box.classList.add('is-new');
  window.setTimeout(() => box.classList.remove('is-new'), 1200);
}

/** 键盘换位之后把焦点还给同一块的把手：连着按 ↑↑↑ 才顺 */
function focusPageGrip(blockId) {
  const grip = pageBlockEl(blockId)?.querySelector('.pblock-edit__grip');
  if (grip) grip.focus({ preventScroll: true });
  revealPageBlock(blockId);
}

/**
 * 把某一块上移 / 下移一格。卡片头上的 ↑ ↓ 和把手上的方向键都走这里，
 * 所以「换位置」只有一条路径：改草稿 → 标脏 → 重画。
 */
function moveBlockBy(blockId, delta, refocusGrip = false) {
  const from = pageDraft.findIndex((b) => b.id === blockId);
  if (from < 0) return;
  if (!movePageDraft(from, from + delta)) return;
  pageActiveBlockId = blockId;
  markStudioDirty();
  renderPageEditor();
  if (refocusGrip) focusPageGrip(blockId);
  else revealPageBlock(blockId);
}

/**
 * 内容块列表里那个能滚动的祖先：拖到上下边缘时要滚的是它。
 * 页面工作台和独立页面工作台是同一批 DOM 搬来搬去，写死某一层会在另一边滚不动。
 */
function pageEditorScroller() {
  for (let el = els.pageEditor.parentElement; el; el = el.parentElement) {
    const oy = getComputedStyle(el).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1) return el;
  }
  return document.scrollingElement || document.documentElement;
}

/**
 * 指针在 clientY：这块松手会落到第几位。
 * 数的是「指针在多少张卡片的**中线**以下」—— 排除自己，得到的就是摘掉自己
 * 之后那个数组里的下标（0..n），splice 直接用，不用再补正。
 */
function pageDropIndexAt(clientY) {
  const cards = pageCardEls(pageDragId);
  let idx = 0;
  for (const card of cards) {
    const r = card.getBoundingClientRect();
    if (clientY > r.top + r.height / 2) idx += 1;
  }
  return idx;
}

/** 落点线：绝对定位在 #page-editor 里，**不占布局** */
function ensurePageDropLine() {
  if (pageDropLine && pageDropLine.isConnected) return pageDropLine;
  pageDropLine = document.createElement('div');
  pageDropLine.className = 'pblock-dropline';
  pageDropLine.setAttribute('aria-hidden', 'true');
  const tag = document.createElement('span');
  tag.className = 'pblock-dropline__tag';
  pageDropLine.appendChild(tag);
  els.pageEditor.appendChild(pageDropLine);
  return pageDropLine;
}

/**
 * 把落点线画到该在的位置。
 *
 * 线是绝对定位的（不占布局）：要是让它占布局，线一插进去后面的卡片就往下挪，
 * 下一次 pointermove 算出来的落点又跳回去，指示线会在两格之间来回抖。
 */
function paintPageDropLine(clientY) {
  if (!pageDragId) return;
  const cards = pageCardEls(pageDragId);
  const idx = pageDropIndexAt(clientY);
  const box = els.pageEditor.getBoundingClientRect();
  // 有下一张就贴它的上沿，没有就贴最后一张的下沿
  const y = idx < cards.length
    ? cards[idx].getBoundingClientRect().top
    : cards.length
      ? cards[cards.length - 1].getBoundingClientRect().bottom
      : box.bottom;
  const line = ensurePageDropLine();
  line.style.top = `${y - box.top + els.pageEditor.scrollTop}px`;
  const tag = line.querySelector('.pblock-dropline__tag');
  if (tag) tag.textContent = `放到这里（第 ${idx + 1} 位）`;
  pageDropAt = idx;
}

/**
 * 拖到列表上下边缘时自己滚 —— 内容多的时候不滚就永远拖不到头。
 * 用 rAF 循环而不是只在 pointermove 里滚：鼠标顶着边缘不动时也得继续滚。
 */
function pageDragAutoScroll() {
  pageDragRaf = 0;
  if (!pageDragId || !pageDragPointer) return;
  const scroller = pageEditorScroller();
  const isDoc = scroller === document.scrollingElement || scroller === document.documentElement;
  const rect = isDoc
    ? { top: 0, bottom: window.innerHeight }
    : scroller.getBoundingClientRect();
  const y = pageDragPointer.y;
  let dy = 0;
  if (y < rect.top + PAGE_DRAG_EDGE) {
    dy = -Math.ceil(((rect.top + PAGE_DRAG_EDGE - y) / PAGE_DRAG_EDGE) * PAGE_DRAG_SPEED);
  } else if (y > rect.bottom - PAGE_DRAG_EDGE) {
    dy = Math.ceil(((y - (rect.bottom - PAGE_DRAG_EDGE)) / PAGE_DRAG_EDGE) * PAGE_DRAG_SPEED);
  }
  if (dy) {
    const before = scroller.scrollTop;
    scroller.scrollTop = before + dy;
    if (scroller.scrollTop !== before) paintPageDropLine(y);
  }
  pageDragRaf = requestAnimationFrame(pageDragAutoScroll);
}

function onPageDragMove(ev) {
  if (!pageDragId) return;
  ev.preventDefault();
  pageDragPointer = { x: ev.clientX, y: ev.clientY };
  paintPageDropLine(ev.clientY);
}

/** 松手：真把顺序换过来（原地放下不算改动，不标脏） */
function onPageDragEnd(ev) {
  if (!pageDragId) return;
  if (ev.type === 'pointercancel') {
    stopPageBlockDrag();
    return;
  }
  const from = pageDraft.findIndex((b) => b.id === pageDragId);
  const to = pageDropAt;
  stopPageBlockDrag();
  if (from < 0) return;
  if (!movePageDraft(from, to)) return;
  pageActiveBlockId = pageDraft[to].id;
  markStudioDirty();
  renderPageEditor();
  revealPageBlock(pageDraft[to].id);
}

/** 拖到一半按 Esc：当没拖过 */
function onPageDragKey(ev) {
  if (!pageDragId || ev.key !== 'Escape') return;
  ev.stopPropagation();
  stopPageBlockDrag();
}

/** 收尾：线、类名、监听器、rAF 全部还原，松手后不留一点拖拽痕迹 */
function stopPageBlockDrag() {
  if (pageDragRaf) {
    cancelAnimationFrame(pageDragRaf);
    pageDragRaf = 0;
  }
  window.removeEventListener('pointermove', onPageDragMove);
  window.removeEventListener('pointerup', onPageDragEnd);
  window.removeEventListener('pointercancel', onPageDragEnd);
  window.removeEventListener('keydown', onPageDragKey, true);
  for (const el of document.querySelectorAll('.pblock-edit.is-dragging')) {
    el.classList.remove('is-dragging');
  }
  document.body.classList.remove('pblock-dragging');
  if (pageDropLine) {
    pageDropLine.remove();
    pageDropLine = null;
  }
  pageDragId = null;
  pageDragBox = null;
  pageDragPointer = null;
  pageDropAt = -1;
}

/**
 * 按住把手：开始拖。
 * 事件挂在 window 上收尾（不靠 pointer capture）—— 捕获失败、指针划过
 * 右边预览 iframe 之类的情况下，一样收得到 move / up。
 */
function startPageBlockDrag(ev, blockId, box, grip) {
  if (ev.button !== undefined && ev.button !== 0) return;   // 只接左键 / 触摸
  ev.preventDefault();       // 别顺手选中文字、别让浏览器起原生拖放
  ev.stopPropagation();      // 别惊动「图片接入口」那层
  stopPageBlockDrag();       // 上一次没收干净的先收掉
  pageDragId = blockId;
  pageDragBox = box;
  box.classList.add('is-dragging');
  document.body.classList.add('pblock-dragging');
  try {
    grip.setPointerCapture?.(ev.pointerId);
  } catch {
    /* 环境不支持就算了，下面这些监听器挂在 window 上，照样收得到 */
  }
  pageDragPointer = { x: ev.clientX, y: ev.clientY };
  // 顺手把焦点放到把手上（preventDefault 挡掉了浏览器的默认聚焦）：
  // 拖完想接着按 ↑ / ↓ 换位置，不用再 Tab 一圈
  try {
    grip.focus({ preventScroll: true });
  } catch {
    grip.focus();   // 老浏览器不认参数就退回默认
  }
  paintPageDropLine(ev.clientY);
  window.addEventListener('pointermove', onPageDragMove);
  window.addEventListener('pointerup', onPageDragEnd);
  window.addEventListener('pointercancel', onPageDragEnd);
  window.addEventListener('keydown', onPageDragKey, true);
  pageDragRaf = requestAnimationFrame(pageDragAutoScroll);
}

function renderPageEditor() {
  els.pageEditor.textContent = '';
  /*
    栏底那排「＋ 文字 / ＋ 相册 / ＋ 图鉴 …」不再挂在内容末尾（2026-11-25）：
    它挪进了栏底那条真底栏 —— 不跟着内容滚、也不盖住内容。
    两个工作台各有一条空底栏（#pw-palette / #solo-palette），这里按当前那个画。
    见 index.html 里 #pw-edit-col 的注释和 style.css 的 .pstudio__palette。
  */
  for (const box of [els.pwPalette, els.soloPalette]) if (box) box.textContent = '';

  if (!pageDraft.length) {
    const empty = document.createElement('p');
    empty.className = 'pblock-edit__hint';
    empty.textContent = '还没有内容。写点介绍、传张图，或者把子页面插进来 —— 不写就按老样子自动铺开子版块。';
    els.pageEditor.appendChild(empty);
  }

  pageDraft.forEach((block, i) => {
    const box = document.createElement('div');
    box.className = 'pblock-edit';
    // 拖拽、滚动定位、测试都用它认块（序号会变，块 id 不会）
    box.dataset.blockId = block.id;
    if (block.id === pageActiveBlockId) box.classList.add('is-active');
    if (block.id === pageDragId) box.classList.add('is-dragging');

    const head = document.createElement('div');
    head.className = 'pblock-edit__head';

    // 把手：按住上下拖就能换位置（键盘聚焦后按 ↑ / ↓ 也一样）。
    // 只在这个按钮上收事件 —— 别的控件一个都不劫持。
    const grip = document.createElement('button');
    grip.type = 'button';
    grip.className = 'pblock-edit__grip';
    grip.textContent = '⠿';
    grip.title = '按住上下拖：换这一块的位置（也可以点它，然后按 ↑ / ↓）；拖到列表上下边缘会自动滚';
    grip.setAttribute('aria-label', `拖动第 ${i + 1} 段换位置`);
    grip.addEventListener('pointerdown', (ev) => startPageBlockDrag(ev, block.id, box, grip));
    grip.addEventListener('keydown', (ev) => {
      if (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown') return;
      ev.preventDefault();
      moveBlockBy(block.id, ev.key === 'ArrowUp' ? -1 : 1, true);
    });
    // 点 / 聚焦哪一张卡片＝「当前这一段」：只做高亮，不改落点（见 pageInsertAt）
    box.addEventListener('pointerdown', () => {
      if (pageActiveBlockId === block.id) return;
      pageActiveBlockId = block.id;
      for (const card of pageCardEls()) {
        card.classList.toggle('is-active', card.dataset.blockId === block.id);
      }
    });

    const n = document.createElement('span');
    n.className = 'pblock-edit__n';
    n.textContent = String(i + 1);

    const type = document.createElement('span');
    type.className = 'pblock-edit__type';
    type.textContent = BLOCK_LABEL[block.type] || block.type;

    const idTag = document.createElement('code');
    idTag.className = 'pblock-edit__id';
    idTag.textContent = block.id;
    idTag.title = '排版模式用它当锚点（pg-<id>）';

    const spacer = document.createElement('span');
    spacer.className = 'pblock-edit__spacer';

    // ↑ ↓ 和把手上的方向键走同一条路（moveBlockBy）：改草稿 → 标脏 → 重画
    const up = document.createElement('button');
    up.type = 'button';
    up.className = 'btn btn--ghost boardedit__mini';
    up.textContent = '↑';
    up.title = '上移';
    up.disabled = i === 0;
    up.addEventListener('click', () => moveBlockBy(block.id, -1));

    const down = document.createElement('button');
    down.type = 'button';
    down.className = 'btn btn--ghost boardedit__mini';
    down.textContent = '↓';
    down.title = '下移';
    down.disabled = i === pageDraft.length - 1;
    down.addEventListener('click', () => moveBlockBy(block.id, 1));

    /*
      「＋」＝新块插在这一块后面。底部那排「＋ 文字 / ＋ 图片 / …」照着这个落点插，
      不用先加到最下面再一路点 ↑。再点一次就取消（改回插到最后）。
    */
    const ins = document.createElement('button');
    ins.type = 'button';
    ins.className = 'btn btn--ghost boardedit__mini pblock-edit__ins';
    ins.textContent = '＋';
    const insOn = block.id === pageInsertAfterId;
    ins.classList.toggle('is-on', insOn);
    ins.setAttribute('aria-pressed', insOn ? 'true' : 'false');
    ins.title = insOn
      ? '新内容就插在这一段后面（再点一次取消，改回插到最后）'
      : '在这一段下面插入新内容：点它，再点底部那排「＋ 文字 / ＋ 图片 / …」';
    ins.addEventListener('click', () => {
      pageActiveBlockId = block.id;
      pageInsertAfterId = insOn ? null : block.id;
      renderPageEditor();
    });

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'btn btn--ghost boardedit__mini boardedit__del';
    del.textContent = '删除';
    del.addEventListener('click', () => {
      pageDraft.splice(i, 1);
      // 落点正好是删掉的那一块：顺位交给顶上来的下一块（没有下一块就退回插到最后）
      if (pageInsertAfterId === block.id) {
        const next = pageDraft[i] || pageDraft[i - 1];
        pageInsertAfterId = next ? next.id : null;
      }
      if (pageActiveBlockId === block.id) pageActiveBlockId = null;
      markStudioDirty();
      renderPageEditor();
    });

    head.append(grip, n, type, idTag, spacer, ins, up, down, del);
    box.appendChild(head);
    box.appendChild(blockFields(block));

    /*
      每个块都可能有「认领的时间点/时间段」—— 滚到这一段内容时，
      右侧时间轴停到对应刻度。挂在 blockFields 外面而不是里面：
      那里面有十种块、各自早期 return，塞进去每一处都得补一遍。
    */
    if (currentTimeline()) {
      const timeRow = document.createElement('div');
      timeRow.className = 'pblock-edit__row pblock-edit__row--time';
      const cap = document.createElement('span');
      cap.className = 'pblock-edit__hint pblock-edit__hint--inline';
      cap.textContent = '对应时间：';
      timeRow.append(
        cap,
        timeSelect(() => readTime(block), (v) => {
          writeTime(block, v);
          markStudioDirty();
        })
      );
      box.appendChild(timeRow);
    }

    els.pageEditor.appendChild(box);

    // 落点提示：明着画在会插进去的那条缝上，一眼看得出新内容会落在哪儿
    if (block.id === pageInsertAfterId) {
      const mark = document.createElement('div');
      mark.className = 'pblock-insmark';
      const tag = document.createElement('span');
      tag.className = 'pblock-insmark__tag';
      tag.textContent = `新内容将插到第 ${i + 1} 段后面`;
      const back = document.createElement('button');
      back.type = 'button';
      back.className = 'btn btn--ghost boardedit__mini';
      back.textContent = '改回插到最后';
      back.addEventListener('click', () => {
        pageInsertAfterId = null;
        renderPageEditor();
      });
      mark.append(tag, back);
      els.pageEditor.appendChild(mark);
    }
  });

  // 添加新块
  const addRow = document.createElement('div');
  addRow.className = 'pblock-add';
  const addLabel = document.createElement('span');
  addLabel.className = 'pblock-add__label';
  addLabel.textContent = '添加：';
  addRow.appendChild(addLabel);

  const adders = [
    ['text', '文字', () => ({ id: newBlockId(pageNode.id), type: 'text', text: '' })],
    ['image', '图片', () => ({ id: newBlockId(pageNode.id), type: 'image', src: '', width: 'wide' })],
    ['link', '链接', () => ({ id: newBlockId(pageNode.id), type: 'link', text: '', href: '' })],
    ['children', '子页面', () => ({ id: newBlockId(pageNode.id), type: 'children', shape: 'wide', size: 'l' }),
      '把这一层**还没被单张卡 / 卡片框挑走**的子页面铺在这里'],
    /*
      单张卡 / 卡片框（2026-09-24 加的，用户要的就是它们）：
      以前卡片只能靠上面那个「子页面」块一次全铺在一块儿，中间插不进任何东西 ——
      用户的原话是「两个链接作为子版块卡片永远只能黏在一起」。
    */
    ['card', '单张卡', () => ({ id: newBlockId(pageNode.id), type: 'card', ref: '', shape: 'wide', size: 'l' }),
      '摆一张子页面卡在这里（挑这一层的某一项）—— 想在哪张卡旁边写一段话就加它'],
    ['cardbox', '卡片框', () => ({ id: newBlockId(pageNode.id), type: 'cardbox', refs: [], shape: 'wide', size: 'l' }),
      '一个有边框、自己会滚的框，往里放许多张子页面卡'],
    ['divider', '分隔线', () => ({ id: newBlockId(pageNode.id), type: 'divider', text: '' })],
    ['columns', '两栏', () => ({ id: newBlockId(pageNode.id), type: 'columns', left: '', right: '' })],
    ['video', '视频', () => ({ id: newBlockId(pageNode.id), type: 'video', src: '', caption: '' })],
    ['posts', '文章', () => ({ id: newBlockId(pageNode.id), type: 'posts', text: '' })],
    ['toc', '目录', () => ({ id: newBlockId(pageNode.id), type: 'toc', text: '' })],
    // 导航：引用分类库里的大分类（页面里只存 id，条目内容在库里）
    ['nav', '导航', () => ({ id: newBlockId(pageNode.id), type: 'nav', cats: [], text: '' })],
    /*
      助手日志 / 近期更新（2026-09-28 加的）：
      两块的内容都在别的数据文件里，页面里只是"摆这一块"。
    */
    ['logs', '助手日志', () => ({ id: newBlockId(pageNode.id), type: 'logs', text: '' }),
      '把「眠鱼志」那份日志（src/data/mianyu.json）按天铺在这里：一天一栏，日期自动带锚点'],
    ['recent', '近期更新', () => ({ id: newBlockId(pageNode.id), type: 'recent', text: '', count: 3 }),
      '列出最近在编辑器里改过的几个页面（默认 3 个），点卡片跳过去'],
    /* 侧边栏（2026-10-15）：页面右侧那条信息栏，格子可自由增删（见 sidebarRowsEditor） */
    ['sidebar', '侧边栏', () => ({ id: newBlockId(pageNode.id), type: 'sidebar', text: '', rows: [{ id: newBlockId(pageNode.id) + '-r1', kind: 'text', label: '标题', text: '' }], span: 3 }),
      '页面右侧一条信息栏：格子可增删，放文字 / 图片 / 链接 / 带图标的条目列表，还能设它跨几个板块'],
    /* 相册（2026-11-11）：一个块装一组照片，批量上传、每张可带描述 */
    ['album', '相册', () => ({ id: newBlockId(pageNode.id), type: 'album', text: '', photos: [] }),
      '一组照片：可以一次拖/粘多张进来，点开看原图并显示描述；一页可以放好几个相册'],
    /* 图鉴（2026-11-23）：正方形方块墙，点一个跳去角色页；每页 36/108/216 可切 */
    ['codex', '图鉴', () => ({ id: newBlockId(pageNode.id), type: 'codex', text: '', items: [] }),
      '大量正方形方块：一次拖多张图建一批，每条可以只写名字当占位；点一个跳去它的链接，'
      + '每页默认 36 个（旁边可切 36 / 108 / 216，自动翻页）'],
    /* 涣愿终池的核心区（2026-11-17）：一块"每天自己换内容"的板块 */
    ['cistern', '涣愿终池', () => ({ id: newBlockId(pageNode.id), type: 'cistern', text: '涣愿终池', bg: '' }),
      '每天自动换内容的四个盘子（历年这一天的精华 / 事件与时刻 / 冰山词条 / 冰室日记），上面下面都能再写别的块'],
    // 地图是分页的，新建时就直接建成分页形状（别再造老那种 src+markers 挂在块上的了）
    ['map', '地图', () => ({ id: newBlockId(pageNode.id), type: 'map', pages: [] })],
  ];
  for (const [, label, make, tip] of adders) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn--ghost';
    btn.textContent = `＋ ${label}`;
    if (tip) btn.title = tip.replace(/\*\*/g, '');
    btn.addEventListener('click', () => {
      const made = make();
      const at = pageInsertAt();
      // 指定了「插在某段后面」就插在那儿，否则照老规矩插到最后
      if (at < 0) pageDraft.push(made);
      else pageDraft.splice(at, 0, made);
      // 落点跟着往下走一格：连着插两三段都落在同一处后面，顺序才顺
      pageInsertAfterId = made.id;
      pageActiveBlockId = made.id;
      markStudioDirty();
      renderPageEditor();
      revealPageBlock(made.id);
    });
    addRow.appendChild(btn);
  }

  // 这一排现在往哪儿插：没点过某一段头上的「＋」就还是老规矩 —— 加在最后
  const note = document.createElement('span');
  note.className = 'pblock-add__note';
  note.id = 'page-insert-note';
  note.textContent = pageInsertNote();
  addRow.appendChild(note);

  /*
    还有子页面没摆出来的时候说一句：站点那边会自动补在页面最后，
    所以这里不是"报警"，是告诉作者"它们不会消失，但你可以自己摆得更好看"。
  */
  const kids = Array.isArray(pageNode?.children) ? pageNode.children : [];
  const picked = pickedChildIds();
  const loose = kids.filter((k) => !picked.has(k.id));
  const hasChildrenBlock = pageDraft.some((b) => b && b.type === 'children');
  if (loose.length && !hasChildrenBlock) {
    const tip = document.createElement('p');
    tip.className = 'pblock-add__note pblock-add__loose';
    tip.textContent =
      `还有 ${loose.length} 个子页面没有摆到页面上：${loose.map((k) => k.title || '(没写名字)').join('、')}` +
      '（保存后会自动补在页面最后；想自己安排位置就加「单张卡」或「卡片框」）';
    els.pageEditor.appendChild(tip);
  }

  /* 这一排挂在栏底（#pw-palette），不挂在内容后面 —— 见函数开头那段注释 */

  /*
    模版（2026-09-28 加的）并到「落点」那一行的右端，不再自己占一整行：
    底栏每多一行，就少一行能看内容的地方。
    用户的原话：「隰辰煦家、虹星家结构完全一样 … 现在我要编写第三个【吉吉家】了
    如果再来一遍这些构筑很麻烦」—— 所以有了它。
  */
  const tplRow = document.createElement('span');
  tplRow.className = 'pblock-add__tpl';
  const tplLabel = document.createElement('span');
  tplLabel.className = 'pblock-add__label';
  tplLabel.textContent = '模版：';
  tplRow.appendChild(tplLabel);

  const mkTplBtn = (text, title, onClick) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn btn--ghost boardedit__mini';
    b.textContent = text;
    b.title = title;
    b.addEventListener('click', onClick);
    return b;
  };
  tplRow.append(
    mkTplBtn('💾 存成模版', '把这一页的结构存成模版：块的顺序与类型、小标题、排版设置都会留着；正文和图片不存', () => void savePageTemplate()),
    mkTplBtn('📥 导入模版', '把存过的某一份结构导入到这一页（加在"当前插入点"，没点过「＋」就加在最后）', () => void openTemplateModal())
  );
  addRow.appendChild(tplRow);

  const pal = activePalette();
  if (pal) pal.appendChild(addRow);
}

/**
 * 「存成模版」：把当前这一页的结构存下来（正文 / 图片都不存）。
 *
 * 名字默认是「<页面名>模版」；同名就覆盖那一份 —— 存两次不该堆出两个
 * 一模一样的「家页模板」。
 */
async function savePageTemplate() {
  if (!pageNode) return;
  /* 先把草稿写回节点：不然存下去的是盘上那份旧的（用户可能刚改完还没保存） */
  commitPageBlocks();
  const name = window.prompt(
    '模版叫什么名字？（只存结构：块的顺序与类型、小标题、排版设置 —— 正文和图片不存）',
    `${pageNode.title || '页面'}模版`
  );
  if (name === null) return;
  const trimmed = String(name).trim();
  if (!trimmed) return;
  try {
    const data = await apiPost('/api/templates', { action: 'save', name: trimmed, nodeId: pageNode.id });
    toast(
      `已存成模版「${data.template.name}」（${data.template.blocks} 块）` +
        (data.replaced ? '，覆盖了同名的那份' : '') +
        ' —— 新建页面时点「导入模版」'
    );
  } catch (err) {
    toast(`存模版失败：${err.message}`, true);
  }
}

function closeTemplateModal() {
  els.tplModal.hidden = true;
}

/** 模版列表：名字 / 来源 / 块数 / 什么时候存的，每条能导入、改名、删除 */
async function openTemplateModal() {
  if (!pageNode) return;
  try {
    const data = await apiGet('/api/templates');
    const list = data?.templates ?? [];
    els.tplList.textContent = '';
    if (!list.length) {
      const p = document.createElement('p');
      p.className = 'hint';
      p.textContent = '还没有模版。先在有内容的页面里点「💾 存成模版」（比如拿「隰辰煦家」存一份「家页模板」）。';
      els.tplList.appendChild(p);
    }
    for (const t of list) {
      const row = document.createElement('div');
      row.className = 'tplrow';
      row.dataset.tplId = t.id;

      const main = document.createElement('div');
      main.className = 'tplrow__main';
      const name = document.createElement('b');
      name.className = 'tplrow__name';
      name.textContent = t.name;
      const meta = document.createElement('span');
      meta.className = 'tplrow__meta';
      const when = t.at
        ? new Date(t.at).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
        : '';
      meta.textContent =
        `${t.blocks} 块 · ${t.kinds.join(' / ')}` +
        (t.from?.title ? ` · 来自「${t.from.title}」` : '') +
        (when ? ` · ${when}` : '');
      main.append(name, meta);

      const btns = document.createElement('div');
      btns.className = 'tplrow__btns';
      const mk = (text, cls, onClick) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `btn btn--ghost boardedit__mini${cls ? ` ${cls}` : ''}`;
        b.textContent = text;
        b.addEventListener('click', onClick);
        return b;
      };
      btns.append(
        mk('导入', '', () => void importTemplate(t.id, t.name)),
        mk('改名', '', async () => {
          const next = window.prompt('模版改成什么名字？', t.name);
          if (next === null || !String(next).trim()) return;
          try {
            await apiPost('/api/templates', { action: 'rename', id: t.id, name: String(next).trim() });
            await openTemplateModal();
          } catch (err) {
            toast(`改名失败：${err.message}`, true);
          }
        }),
        mk('删除', 'boardedit__del', async () => {
          if (!confirm(`删掉模版「${t.name}」？`)) return;
          try {
            await apiPost('/api/templates', { action: 'delete', id: t.id });
            await openTemplateModal();
          } catch (err) {
            toast(`删除失败：${err.message}`, true);
          }
        })
      );

      row.append(main, btns);
      els.tplList.appendChild(row);
    }
    els.tplModal.hidden = false;
  } catch (err) {
    toast(`读模版失败：${err.message}`, true);
  }
}

/**
 * 把某一份模版导入当前这一页：块的原样搬过来（换一套新 id），加在"当前插入点"。
 * 导入的是**骨架**：文字块只有小标题、图片块只有宽窄 —— 正文和图片要自己补。
 */
async function importTemplate(id, name) {
  if (!pageNode) return;
  try {
    const data = await apiGet(`/api/templates?id=${encodeURIComponent(id)}`);
    const blocks = Array.isArray(data?.template?.blocks) ? data.template.blocks : [];
    if (!blocks.length) {
      toast('这份模版里没有块', true);
      return;
    }
    const made = blocks.map((b) => {
      const out = { ...b, id: newBlockId(pageNode.id) };
      /* 地图页也要自己的 id（编辑器里翻页、钉图钉都靠它） */
      if (out.type === 'map' && Array.isArray(out.pages)) {
        out.pages = out.pages.map((pg, i) => ({ ...pg, id: `${out.id}-p${i + 1}` }));
      }
      return out;
    });
    const at = pageInsertAt();
    if (at < 0) pageDraft.push(...made);
    else pageDraft.splice(at, 0, ...made);
    pageInsertAfterId = made[made.length - 1].id;
    pageActiveBlockId = made[made.length - 1].id;
    markStudioDirty();
    renderPageEditor();
    revealPageBlock(made[0].id);
    closeTemplateModal();
    toast(`已导入模版「${name}」（${made.length} 块）—— 正文和图片要自己补，保存后生效`);
  } catch (err) {
    toast(`导入失败：${err.message}`, true);
  }
}

/** 把草稿里的块写回节点，顺手丢掉空块（没写字的文字、没选图的图片…） */
function commitPageBlocks() {
  if (!pageNode) return;
  pageDraft = pageDraft.filter((b) => {
    /*
      模版导入的空格子（placeholder）空着也留着 —— 用户要的正是那些"位置"：
      导进来、填两段、顺手保存，剩下的格子不该消失。见 server.mjs 里的说明。
    */
    if (b.placeholder === true) return true;
    if (b.type === 'text') return String(b.text ?? '').trim();
    if (b.type === 'image') return String(b.src ?? '').trim();
    if (b.type === 'link') return String(b.text ?? '').trim() && String(b.href ?? '').trim();
    // 分隔线、目录、「文章」块和**导航块**本身就有意义
    // （一条线、一份自动生成的目录、一列这一页的文章、一组分类引用），
    // 不因为它们「空」就删掉 —— 导航块尤其不能删：cats 还没勾完就被丢掉，
    // 用户会以为「加了块它自己没了」。
    if (
      b.type === 'divider' ||
      b.type === 'posts' ||
      b.type === 'toc' ||
      b.type === 'nav' ||
      /* 助手日志 / 近期更新：内容都在别的数据文件里，块自己"空"是正常的 ——
         一保存就把它删掉的话，用户会以为"加了块它自己没了" */
      b.type === 'logs' ||
      b.type === 'recent' ||
      /* 侧边栏：刚加进来还没填格子时也得留着（不然「先加栏、再填格」中间保存一次就没了） */
      b.type === 'sidebar' ||
      /* 相册：刚加进来还没传图时也得留着 */
      b.type === 'album' ||
      /* 图鉴：同上（而且它本来就可以一条只有名字、连图都没有） */
      b.type === 'codex' ||
      /* 涣愿终池的核心区：它自己不带内容（按"今天"现挑），永远算"有东西" */
      b.type === 'cistern' ||
      /* 单张卡 / 卡片框本身就是作者特意放的结构：还没挑子页面也得留着，
         不然「先加个框、再去挑卡」中间保存一次，框就没了 */
      b.type === 'card' ||
      b.type === 'cardbox'
    ) {
      return true;
    }
    if (b.type === 'columns') return String(b.left ?? '').trim() || String(b.right ?? '').trim();
    if (b.type === 'video') return String(b.src ?? '').trim();
    /*
      地图是**分页**的：图片挂在每一页自己的 src 上（b.pages[i].src），
      块自己身上那个 b.src 只属于最早那版「只有一页」的老写法。
      这里以前只看 b.src，于是分页结构的地图一存就整块没了 ——
      纷湖那张地图就是这么丢的。两种形状都得认。
      一页图都没选才算空；选了图，哪怕一个地标都没钉也可以留着。
    */
    if (b.type === 'map') {
      const pages =
        Array.isArray(b.pages) && b.pages.length ? b.pages : String(b.src ?? '').trim() ? [{ src: b.src }] : [];
      return pages.some((pg) => String(pg?.src ?? '').trim());
    }
    return true;
  });
  pageNode.page = pageDraft;
}

/**
 * 版块封面图：缩略图 + 上传 + 去掉。
 *
 * 图传到 public/img/uploads/ 下，路径写进节点的 image 字段
 * （服务端 cleanNode 会原样保留）。页面上这张图就是卡片左边那格；
 * 没设的话用渐变兜底，不会是块空白。
 */
/**
 * 图片控件：缩略图 + 选图 + 去掉。
 *
 * 图传到 public/img/uploads/ 下，路径写进节点的 `image` 字段
 * （服务端 cleanNode / cleanNavs 都会原样保留）。页面上这张图就是卡片左边那格；
 * 没设的话用渐变兜底，不会是块空白。
 *
 * `opts` 只改文案：导航条目那边叫「图标」，版块 / 页面那边叫「封面图」，
 * 逻辑是同一套，就不用写第二份了。
 */
function boardCoverControl(node, onChange = renderBoardsEditor, opts = {}) {
  const label = {
    pick: '封面图',
    pickTitle: '给这个版块选一张封面（页面上卡片左边那张图）',
    empty: '还没有封面图',
    clear: '去掉图',
    ...opts,
  };
  const wrap = document.createElement('span');
  wrap.className = 'boardedit__cover';

  const thumb = document.createElement('span');
  thumb.className = 'boardedit__thumb';
  if (node.image) {
    thumb.style.backgroundImage = `url(${node.image})`;
    thumb.title = node.image;
  } else {
    thumb.classList.add('boardedit__thumb--empty');
    thumb.title = label.empty;
  }

  const file = document.createElement('input');
  file.type = 'file';
  file.accept = 'image/png,image/jpeg,image/gif,image/webp,image/svg+xml';
  file.hidden = true;

  const pick = document.createElement('button');
  pick.type = 'button';
  pick.className = 'btn btn--ghost boardedit__mini';
  pick.textContent = node.image ? (label.pick === '图标' ? '换图标' : '换图') : label.pick;
  pick.title = `${label.pickTitle}；也可以直接把图拖进来，或 QQ 截图后 Ctrl+V`;
  pick.addEventListener('click', () => file.click());

  const entry = attachImageIntake({
    el: wrap,
    input: file,
    label: label.pick,
    onFiles: async ([f]) => {
      try {
        node.image = await uploadImage(f);
        onChange();
        toastUploaded(`${label.pick}传好了，记得保存`);
      } catch (err) {
        toast(`传图失败：${err.message}`, true);
      }
    },
    onUrl: (url) => {
      node.image = url;
      onChange();
      toast(`${label.pick}地址已填上，记得保存（拖进来的是链接）`);
    },
  });

  const crop = cropButton({
    label: label.pick,
    get: () => String(node.image || ''),
    set: (v) => {
      node.image = v;
    },
    after: () => onChange(),
  });

  const clear = document.createElement('button');
  clear.type = 'button';
  clear.className = 'btn btn--ghost boardedit__mini';
  clear.textContent = label.clear;
  clear.hidden = !node.image;
  clear.addEventListener('click', () => {
    delete node.image;
    onChange();
  });

  wrap.append(thumb, pick, clipboardButton(entry), crop, clear, file);
  return wrap;
}

function renderBoardsEditor() {
  els.boardsEditor.textContent = '';
  const idx = indexBoardNodes();

  /**
   * 「移动到…」下拉：选一个大板块，或选一个别的版块，把这一项挂过去。
   * 移动只改父子关系，**不改 id** —— 文章 frontmatter 里的 subs 存的是 id，
   * 换 id 等于把归类关系全切断。
   */
  const moveSelect = (node) => {
    const sel = document.createElement('select');
    sel.className = 'input boardedit__move';
    sel.title = '把这一项挂到别的地方去';

    const head = document.createElement('option');
    head.value = '';
    head.textContent = '移动到…';
    sel.appendChild(head);

    const topGroup = document.createElement('optgroup');
    topGroup.label = '大板块下';
    for (const b of boardsDraft.boards) {
      if (b === node || isSelfOrDescendant(node, b)) continue;
      const o = document.createElement('option');
      o.value = b.__k;
      o.textContent = b.title || '(未命名大板块)';
      topGroup.appendChild(o);
    }
    sel.appendChild(topGroup);

    const subGroup = document.createElement('optgroup');
    subGroup.label = '某个版块下';
    for (const [key, other] of idx.byKey) {
      if (!key.startsWith('k')) continue; // 顶层大板块上面已经列过
      if (isSelfOrDescendant(node, other)) continue;
      // 挂到链接版块下面是挂到空气里：它是叶子，下面的东西不会渲染
      if (other.link) continue;
      const info = idx.home.get(key);
      const o = document.createElement('option');
      o.value = key;
      o.textContent = `${'　'.repeat(info.depth)}${other.title || '(未命名)'}`;
      subGroup.appendChild(o);
    }
    if (subGroup.children.length) sel.appendChild(subGroup);

    sel.addEventListener('change', () => {
      const target = idx.byKey.get(sel.value);
      if (!target || target === node) return;
      const mine = idx.home.get(node.__k);
      if (!mine) return;
      mine.list.splice(mine.index, 1);
      target.children.push(node);
      renderBoardsEditor();
      toast(`已把「${node.title || '未命名'}」移过去，记得保存`);
    });

    return sel;
  };

  /**
   * 版式下拉：竖排（默认）/ 三列分区。
   *
   * 以前这个字段编辑器里没有开关，只能在 JSON 里手改 ——
   * 用户想给哪个页面试三列分区都做不到，而 cleanNode 又必须原样保留它，
   * 不然一保存就静默退回竖排。
   */
  const layoutSelect = (node) => {
    const sel = pageSelect(LAYOUTS, node.layout ?? '', (v) => {
      if (v) node.layout = v;
      else delete node.layout;
      toast('版式改好了，记得保存');
    });
    sel.title = LAYOUT_HINT;
    sel.classList.add('boardedit__layout');
    return sel;
  };

  // 递归渲染一层
  const renderLevel = (list, container, depth) => {
    for (let i = 0; i < list.length; i += 1) {
      const node = list[i];
      if (!node.children) node.children = [];

      const box = document.createElement('div');
      box.className = 'boardnode';
      box.style.marginLeft = depth === 0 ? '0' : '16px';

      const row = document.createElement('div');
      row.className = 'boardedit__row';

      const title = boardInput(node.title || node.label || '', '名称', (v) => {
        node.title = v;
      });

      const href = boardInput(node.href || '', '地址（留空 = 自动生成页面）', (v) => {
        node.href = v.trim();
      });

      /*
        链接版块：填了地址这一项就不再是页面，点它是跳走。
        放在这一行最后，空着就是普通子版块。
      */
      /* 链接版块的地址也挂「选位置… / 选精华…」——外链直接手打，站内点选 */
      const link = withAnchorPick(boardInput(node.link || '', '链接（填了就跳走，不是页面）', (v) => {
        const s = v.trim();
        if (s) node.link = s;
        else delete node.link;
      }));
      link.querySelector('input').type = 'url';
      /* 类和 width 都挂在**里面那个 input** 上（外面那层 .linkpick 只是"输入框 + 按钮"一行） */
      link.querySelector('input').classList.add('boardedit__link');
      link.title = '填了它就变成链接版块：卡片照旧有名字和封面图，但点下去打开这个网址，站里不再为它生成页面';

      /*
        上方那行位置链接（面包屑）点它去哪 —— 留空 = 回它自己那一页。
        放在第二行（和版式、封面一排），因为这属于「这一项怎么被点到」，不是名字 / 地址。
      */
      const crumb = withAnchorPick(boardInput(node.crumbHref || '', '上方位置链接（留空 = 回它自己那页）', (v) => {
        const s = v.trim();
        if (s) node.crumbHref = s;
        else delete node.crumbHref;
      }));
      crumb.querySelector('input').classList.add('boardedit__crumb');
      crumb.title = '子页面正文上方那行「… › 纷湖 › 当前页」里点到这一项时去哪；hero 里那个「← 返回」也跟着变';

      // 加下级：这是「一层里能再加更多层」的入口
      const addKid = document.createElement('button');
      addKid.type = 'button';
      addKid.className = 'btn btn--ghost boardedit__mini';
      addKid.textContent = '＋下级';
      // 链接版块是叶子：它没有页面，挂在它下面的东西不会出现在站里
      addKid.disabled = !!node.link;
      addKid.title = node.link
        ? '链接版块点了就跳走，它下面不能再挂东西'
        : '在这个版块下面再加一层';
      addKid.addEventListener('click', () => {
        if (!node.children) node.children = [];
        node.children.push({ title: '' });
        renderBoardsEditor();
      });

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn btn--ghost boardedit__mini boardedit__del';
      del.textContent = '删除';
      del.title = node.children.length ? '会连同下面的子版块一起删掉' : '删除这一项';
      del.addEventListener('click', () => {
        if (node.children.length
          && !confirm(`「${node.title || '这一项'}」下面还有 ${node.children.length} 个子版块，一起删掉吗？`)) {
          return;
        }
        list.splice(i, 1);
        renderBoardsEditor();
      });

      row.append(title, href, link, addKid, del);
      box.appendChild(row);

      // 第二行：id（只读，改了会切断文章归类）+ 移动到哪个版块下
      const meta = document.createElement('div');
      meta.className = 'boardedit__row2';
      if (node.id) {
        const idLine = document.createElement('span');
        idLine.className = 'boardnode__id';
        idLine.textContent = node.id;
        idLine.title = '文章归类用的标识，换父级也不会变，别手改';
        meta.appendChild(idLine);
      }
      meta.appendChild(moveSelect(node));
      meta.appendChild(layoutSelect(node));
      meta.appendChild(boardCoverControl(node));
      meta.appendChild(crumb);

      // 页面内容：直接开工作台（那里能整页地改，还带预览）
      const content = document.createElement('button');
      content.type = 'button';
      content.className = 'btn btn--ghost boardedit__mini';
      content.textContent = (node.page ?? []).length ? `改这一页（${node.page.length} 块）` : '改这一页';
      content.title = '写这一页的介绍文字、插图片、插子页面；右边直接看效果';
      content.addEventListener('click', () => openPagesView(node));
      meta.appendChild(content);

      box.appendChild(meta);

      container.appendChild(box);

      if (node.children.length) {
        const kids = document.createElement('div');
        kids.className = 'boardnode__kids';
        container.appendChild(kids);
        renderLevel(node.children, kids, depth + 1);
      }
    }
  };

  for (const board of boardsDraft.boards) {
    if (!board.children) board.children = [];

    const box = document.createElement('div');
    box.className = 'boardedit';

    const head = document.createElement('div');
    head.className = 'boardedit__head';
    // 独立页面也在这份数据里（顶层节点），但别让人以为它是「大板块」
    head.textContent = board.standalone === true ? `独立页面　${board.id}` : `大板块　${board.id}`;
    box.appendChild(head);

    // 大板块自己的三个字段。以前这里只显示一行只读文字，名字和地址都改不了。
    const top = document.createElement('div');
    top.className = 'boardedit__top';
    top.append(
      boardInput(board.title || '', '大板块名称', (v) => {
        board.title = v;
      }),
      boardInput(board.subtitle || '', '副标题（首页卡片上那行小字）', (v) => {
        board.subtitle = v;
      }),
      boardInput(board.href || '', '地址（留空 = 按 id 自动生成）', (v) => {
        board.href = v.trim();
      })
    );
    box.appendChild(top);

    // 大板块也有封面图（首页那两张卡片用的就是它），单独一行放缩略图和按钮
    const topCover = document.createElement('div');
    topCover.className = 'boardedit__row2';
    topCover.appendChild(boardCoverControl(board));
    topCover.appendChild(layoutSelect(board));

    const topContent = document.createElement('button');
    topContent.type = 'button';
    topContent.className = 'btn btn--ghost boardedit__mini';
    topContent.textContent = (board.page ?? []).length ? `改这一页（${board.page.length} 块）` : '改这一页';
    topContent.title = '写这一页的介绍文字、插图片、插子页面；右边直接看效果';
    topContent.addEventListener('click', () => openPagesView(board));
    topCover.appendChild(topContent);
    box.appendChild(topCover);

    const list = document.createElement('div');
    box.appendChild(list);
    renderLevel(board.children, list, 0);

    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'btn btn--ghost boardedit__add';
    add.textContent = '＋ 添加一级版块';
    add.addEventListener('click', () => {
      board.children.push({ title: '' });
      renderBoardsEditor();
    });
    box.appendChild(add);

    els.boardsEditor.appendChild(box);
  }
}

/**
 * 把整棵版块树写进 home-boards.json。
 *
 * 工作台（页面）和「子版块」弹窗都走这里 —— 数据只有一份草稿，
 * 谁先保存都会把对方的改动一起带上，不会各存一份互相覆盖。
 * silent = true 时不弹 toast、不关「子版块」弹窗（工作台自己管提示）。
 */
/* ---------------------------------------------------------------
   时间轴

   独立的一份数据（src/data/timelines.json），和版块树并列：
   一条轴可以被好几个页面共用，所以不能塞进树里 —— 塞进去就得靠 id
   到处引用，树一改就断。

   页面工作台里给「这一页用哪条轴」选一条，再给各个成分认领
   时间点或时间段；这里负责把轴本身做出来。
   --------------------------------------------------------------- */

/** 草稿：{ timelines: [...] }。编辑器里读改存都走它，保存时整份写回 */
let timelinesDraft = null;
/** 当前在看第几条轴 */
let tlIndex = 0;
/**
 * 「难考据」的时间点 → 表单里那个位置读数（含数字微调框）的刷新函数。
 * 预览里拖着塔吊改位置时，左边那一行得跟着变 —— 但表单和预览是分开画的，
 * 所以用一个表把刷新函数挂上来（每次重建表单时清空）。
 */
const tlFuzzyReadouts = new Map();
/**
 * 时间点 id → 它切到「难考据」之前填的那个日期（可能是哨兵 `today`）。
 *
 * 难考据的点**没有日期**，切过去时数据里的 `date` 要删掉；
 * 但用户之前填的那个日期不能就这么没了 —— 切回「时刻 / 事件」时
 * 原样还给他，不然就是白填一遍。
 */
const tlDateMemo = new Map();
/**
 * 表单里「默认比例尺」那一格的**读数**刷新函数。
 * 它显示的是「一刻度 ≈ N 天 · 整条轴约几格 · 建议值」，
 * 而这几样都跟跨度有关 —— 用户改了日期、加了点，读数也得跟着变，
 * 但那时候表单不会重建，所以把刷新函数挂在这儿，由 `scheduleTlPreview` 顺手调一下。
 * 只刷读数字，**不碰输入框里的字**（免得跟正在打字的人打架）。
 */
let tlScaleHintSync = null;

async function loadTimelines() {
  if (timelinesDraft) return timelinesDraft;
  const res = await fetch('/api/timelines');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  timelinesDraft = await res.json();
  if (!Array.isArray(timelinesDraft.timelines)) timelinesDraft.timelines = [];
  return timelinesDraft;
}

async function openTimelinesModal() {
  markWorkspaceActive('timelines');
  els.tlEditor.textContent = '正在读取…';
  els.tlModal.hidden = false;
  try {
    // loadTimelines 有缓存：已经有草稿就直接用内存里那份，不重读、不冲掉没保存的改动
    await loadTimelines();
    if (tlIndex >= timelinesDraft.timelines.length) tlIndex = 0;
    renderTimelineEditor();
  } catch (err) {
    els.tlEditor.textContent = `读取失败：${err.message}`;
  }
}

function closeTimelinesModal() {
  els.tlModal.hidden = true;
}

/** 新时间轴的 id：不用标题当 id（改名就断），直接给一个短的 */
const newTimelineId = () => `tl-${Date.now().toString(36)}${Math.floor(Math.random() * 1e3)}`;

/**
 * 「对应时间」那个下拉。
 *
 * 值用 `p:<id>` / `s:<id>` 前缀区分时间点和时间段 ——
 * 两边 id 各自独立，不加前缀就可能撞上。
 */
function timeSelect(get, set) {
  const tl = currentTimeline();
  const sel = document.createElement('select');
  sel.className = 'input';

  const none = document.createElement('option');
  none.value = '';
  none.textContent = tl ? '（不指定）' : '（这一页还没选时间轴）';
  sel.appendChild(none);

  if (tl) {
    if (tl.points.length) {
      const g = document.createElement('optgroup');
      g.label = '时间点';
      // 难考据的点没有日期，排到最后（它们的时间先后是看不出来的）
      const byDate = (a, b) => {
        const fa = tlPointKind(a) === 'fuzzy' ? 1 : 0;
        const fb = tlPointKind(b) === 'fuzzy' ? 1 : 0;
        if (fa !== fb) return fa - fb;
        return String(a.date ?? '').localeCompare(String(b.date ?? ''));
      };
      for (const p of [...tl.points].sort(byDate)) {
        const o = document.createElement('option');
        o.value = `p:${p.id}`;
        o.textContent = `${tlDateText(p)}　${p.label}`;
        g.appendChild(o);
      }
      sel.appendChild(g);
    }
    if (tl.spans.length) {
      const g = document.createElement('optgroup');
      g.label = '时间段';
      for (const s of tl.spans) {
        const o = document.createElement('option');
        o.value = `s:${s.id}`;
        o.textContent = s.name;
        g.appendChild(o);
      }
      sel.appendChild(g);
    }
  }

  sel.value = get();
  sel.addEventListener('change', () => set(sel.value));
  return sel;
}

/** 把一个成分（块/节点）上认领的时间读成下拉的值 */
const readTime = (target) =>
  target?.timeSpan ? `s:${target.timeSpan}` : target?.timePoint ? `p:${target.timePoint}` : '';

/** 下拉的值写回成分 */
function writeTime(target, value) {
  if (!target) return;
  delete target.timePoint;
  delete target.timeSpan;
  if (value.startsWith('p:')) target.timePoint = value.slice(2);
  else if (value.startsWith('s:')) target.timeSpan = value.slice(2);
}

/** 页面工作台当前那一页用的时间轴（没选就没有） */
/**
 * 站点那边「页面不填 timeline 就用花娅年代记」（见 src/utils/timelines.ts 的 pageTimeline）。
 * 编辑器这边按**标题**找，和站点保持同一个口径；找不到就退回第一条。
 */
function defaultTimelineId() {
  const list = timelinesDraft?.timelines ?? [];
  return (list.find((t) => t.title === '花娅年代记') ?? list[0])?.id ?? '';
}

function currentTimeline() {
  const raw = studioNode?.timeline ?? pageNode?.timeline;
  if (raw === '') return null;              // 明确「这一页不要时间轴」
  if (!timelinesDraft) return null;
  const id = raw || defaultTimelineId();    // 不填 = 默认那条
  return timelinesDraft.timelines.find((t) => t.id === id) ?? null;
}

/* ---------------------------------------------------------------
   日期输入

   原来只有一个 <input type="date">：想填日期就得点开日历一层层翻，
   一条轴十个时间点就要翻十次，很烦。改成「打字为主、日历为辅」：
   一个能直接敲数字的文本框 + 右边一个开日历的小按钮。
--------------------------------------------------------------- */

/** 全角数字 → 半角（中文输入法下很容易敲出全角） */
const toHalfWidthDigits = (s) => String(s ?? '').replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));

/**
 * 把用户敲进来的各种写法读成 `yyyy-mm-dd`。
 *
 * 认这些：`20230110` / `2023-01-10` / `2023-1-10` / `2023/1/10` /
 * `2023.1.10` / `2023年1月10日`，全角数字也认。
 * 读不出来（或者日子根本不存在，比如 2023-02-30）返回空串 ——
 * 调用方据此把框标红，而不是悄悄存一个坏日期进去。
 */
function parseDateText(raw) {
  const s = toHalfWidthDigits(raw)
    .replace(/[年月]/g, '-')
    .replace(/日/g, '')
    .replace(/[./\\\s]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .trim();

  let y;
  let m;
  let d;
  const parts = s.split('-').filter((x) => x !== '');
  if (parts.length === 3) {
    [y, m, d] = parts;
  } else if (parts.length === 1) {
    // 没有分隔符就按 yyyymmdd 读
    const digits = parts[0].replace(/\D/g, '');
    if (digits.length !== 8) return '';
    y = digits.slice(0, 4);
    m = digits.slice(4, 6);
    d = digits.slice(6, 8);
  } else {
    // 两段或四段以上（2023-1、2023-1-1-1）都不认，免得瞎猜
    return '';
  }
  if (!/^\d{4}$/.test(y) || !/^\d{1,2}$/.test(m) || !/^\d{1,2}$/.test(d)) return '';

  const yi = Number(y);
  const mi = Number(m);
  const di = Number(d);
  // 2023-02-30 这种「格式对但日子不存在」的会被 Date 顺延到下个月，
  // 存回去再读出来比一比就知道有没有这回事
  const dt = new Date(Date.UTC(yi, mi - 1, di));
  if (dt.getUTCFullYear() !== yi || dt.getUTCMonth() !== mi - 1 || dt.getUTCDate() !== di) return '';

  const p = (n) => String(n).padStart(2, '0');
  return `${y}-${p(mi)}-${p(di)}`;
}

/** 边打边补横杠：2023 → 2023-0 → 2023-01-1 → 2023-01-10 */
function formatDateAsYouType(raw) {
  const digits = toHalfWidthDigits(raw).replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 4) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
}

/** 今天的 `yyyy-mm-dd`（本地日期）—— 把「实时」关掉时用它兜底 */
function isoToday() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/**
 * 日期控件：左边能直接打数字，右边那个 📅 把系统日历叫出来，
 * 再右边一个「实时」开关（`opts.live` / `opts.onLive`）。
 * 几边改的是同一个值，`onInput` 只在拿到合法日期（或清空）时才回调。
 *
 * 「实时」打开时，这个点存的是哨兵 `today`（不是某个具体日期）：页面上永远显示今天、
 * 每天跟着变。所以活着的这段时间里日期框是禁用的，只留一个「每天自动（今天）」的占位。
 * 关掉时把**之前填过的那个日期**还给他；要是本来就没填过，就用今天兜底 ——
 * 否则这个点会变成「没有日期」，存盘时会被服务端丢掉。
 *
 * `opts.onReady({ set })` 会把一个「从外面写值」的口子交出来：
 * 时间点切成「难以考据」时整个日期控件被收起来，切回来时得把之前那个日期
 * 原样塞回去（连「实时」开关的状态一起），光改 input.value 是对不上的。
 */
function dateField(value, onInput, opts = {}) {
  const live = opts.live === true;
  const wrap = document.createElement('span');
  wrap.className = 'datefield';

  const el = document.createElement('input');
  el.type = 'text';
  el.inputMode = 'numeric';
  el.autocomplete = 'off';
  el.spellcheck = false;
  el.className = 'input datefield__text';
  el.placeholder = live ? '每天自动（今天）' : '20230110';
  el.value = live ? '' : (value ?? '');
  el.disabled = live;
  el.title = live
    ? '这个点是「实时」的：永远显示今天，每天自动变。点右边的「实时」关掉它。'
    : '直接敲数字就行：20230110，或者 2023-1-10 / 2023/1/10。右边按钮开日历。';
  let lastLen = el.value.length;
  /** 切到「实时」之前填的那个日期，切回来时还给他 */
  let lastDate = live ? '' : String(value ?? '');

  el.addEventListener('input', () => {
    const raw = el.value;
    /*
      粘贴进来的整条日期（2023/1/10、2023年1月10日…）先直接认下来，
      别丢给下面的「按数字重排」—— 那会把 1 和 10 粘成 110。
      一个一个敲的情况下这里认不出来，自然落到下面的分支。
    */
    if (/[./\\年月日]/.test(raw)) {
      const iso = parseDateText(raw);
      if (iso) {
        el.value = iso;
        lastLen = iso.length;
        el.classList.remove('is-bad');
        onInput(iso);
        return;
      }
    }
    /*
      只有「越打越长」的时候才自动补横杠。退格时别自作聪明，
      否则删掉「2023-0」里那个 0 会连横杠一起吃，手感很别扭。
    */
    const next = raw.length >= lastLen ? formatDateAsYouType(raw) : raw.replace(/[^\d-]/g, '');
    lastLen = next.length;
    if (next !== raw) el.value = next;
    el.classList.remove('is-bad');
  });

  /** 把框里的字落成数据；读不出来就标红、不写 */
  const commit = () => {
    const raw = el.value.trim();
    if (!raw) {
      el.classList.remove('is-bad');
      onInput('');
      return;
    }
    const iso = parseDateText(raw);
    if (!iso) {
      el.classList.add('is-bad');
      el.title = `「${raw}」读不出日期。写成 20230110 或 2023-01-10 都行。`;
      return;
    }
    el.classList.remove('is-bad');
    el.value = iso;
    lastLen = iso.length;
    onInput(iso);
  };

  el.addEventListener('change', commit);
  el.addEventListener('blur', commit);
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commit();
    }
  });

  /*
    隐藏的原生日期输入：日历挑完把值抄回文本框。
    不能用 display:none —— showPicker() 要求元素「正在被渲染」，
    藏起来会直接抛错。所以让它 1×1、opacity 0 地待在这儿。
  */
  const cal = document.createElement('input');
  cal.type = 'date';
  cal.className = 'datefield__cal';
  cal.tabIndex = -1;
  cal.setAttribute('aria-hidden', 'true');
  cal.value = value ?? '';
  cal.addEventListener('change', () => {
    el.value = cal.value;
    lastLen = el.value.length;
    el.classList.remove('is-bad');
    onInput(cal.value);
  });

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'datefield__btn';
  btn.textContent = '📅';
  btn.title = '打开日历挑日期';
  btn.disabled = live;
  btn.addEventListener('click', () => {
    cal.value = el.value;
    if (typeof cal.showPicker === 'function') {
      try {
        cal.showPicker();
        return;
      } catch {
        /* 有些情况下浏览器不让直接开（比如不是用户手势），退回下面那条 */
      }
    }
    cal.focus();
    cal.click();
  });

  /*
    「实时」开关。打开之后这个点存的是哨兵 `today`：
    页面上永远显示今天、每天自动变（打开页面时脚本按访问者当天重排整条轴）。
    ⚠ `opts.hideLive`：日历/精华那种"就是一个固定日期"的地方不该出现这个开关，
    所以那两处只借这个控件"直接打数字"的那半边（见下面的 dayPicker）。
  */
  const liveBtn = opts.hideLive ? null : document.createElement('button');
  if (liveBtn) {
    liveBtn.type = 'button';
    liveBtn.className = 'datefield__live';
    liveBtn.textContent = '实时';
    liveBtn.setAttribute('aria-pressed', live ? 'true' : 'false');
    liveBtn.title = live
      ? '现在是实时的（永远显示今天、每天自动变）。点一下改回固定日期。'
      : '设为实时更新：这一个永远显示今天，每天自动变。';
    liveBtn.addEventListener('click', () => {
      const next = liveBtn.getAttribute('aria-pressed') !== 'true';
      liveBtn.setAttribute('aria-pressed', next ? 'true' : 'false');
      el.disabled = next;
      btn.disabled = next;
      if (next) {
        lastDate = el.value.trim();
        el.value = '';
        el.placeholder = '每天自动（今天）';
        el.classList.remove('is-bad');
        opts.onLive?.(true, '');
        liveBtn.title = '现在是实时的（永远显示今天、每天自动变）。点一下改回固定日期。';
      } else {
        // 还给他之前填的那个日期；没填过就用今天兜底，免得这个点变成「没有日期」被丢掉
        const back = /^\d{4}-\d{2}-\d{2}$/.test(lastDate) ? lastDate : isoToday();
        el.value = back;
        lastLen = back.length;
        el.placeholder = '20230110';
        opts.onLive?.(false, back);
        liveBtn.title = '设为实时更新：这一个永远显示今天，每天自动变。';
      }
    });
  }

  /*
    给外面一个「从别处写值」的口子（时间点那边切类型时要用）：
    切成「难以考据」时日期框被收起来，切回来得把之前那个日期塞回去 ——
    直接改 el.value 是不行的，「实时」开关的状态、内部的 lastDate 都会对不上。
  */
  opts.onReady?.({
    /** 塞一个日期（或 `today` 哨兵）进去，框里的字和「实时」开关一起同步 */
    set(next) {
      const on = String(next ?? '').trim() === 'today';
      if (liveBtn) liveBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      el.disabled = on;
      btn.disabled = on;
      el.classList.remove('is-bad');
      if (on) {
        lastDate = '';
        el.value = '';
        el.placeholder = '每天自动（今天）';
      } else {
        lastDate = String(next ?? '');
        el.value = lastDate;
        lastLen = lastDate.length;
        el.placeholder = '20230110';
        cal.value = /^\d{4}-\d{2}-\d{2}$/.test(lastDate) ? lastDate : '';
      }
    },
  });

  wrap.append(el, btn, ...(liveBtn ? [liveBtn] : []), cal);
  return wrap;
}

/* ---------------------------------------------------------------
   锚点（跳到页面里的具体位置）

   站点构建时会导出 `dist/anchors.json`：每个页面里能跳到的位置 —— 标题
   （id 就是标题文字，中文原样）、每个内容块（id = blk-<块id>）。
   编辑器里所有填链接的地方都挂一个「选位置…」按钮，选中之后把 href 拼成
   `/页面路径/#锚点id`，省得手打中文 id。

   清单是**构建产物**，所以刚改过页面内容、还没重新构建时它是旧的 ——
   面板里明说了这一点，读不到也只是一句提示（不是报错）。
   --------------------------------------------------------------- */

/** 锚点清单缓存（面板上有「刷新清单」） */
let anchorsCache = null;

async function loadAnchors({ force = false } = {}) {
  if (anchorsCache && !force) return anchorsCache;
  const res = await fetch('/api/anchors', { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  anchorsCache = await res.json();
  return anchorsCache;
}

/**
 * 「选位置…」那个小按钮。
 * `getValue()` 拿当前值（用来预选），`apply(href)` 把选中的地址写回去
 * （清空时给空串）。
 */
function anchorPickButton(getValue, apply) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn btn--ghost boardedit__mini anchorpick__open';
  btn.textContent = '选位置…';
  btn.title = '选一个页面里的标题 / 图片 / 段落，自动拼成「/页面/#锚点」；清单来自上次构建';
  btn.addEventListener('click', (ev) => {
    ev.preventDefault();
    openAnchorPicker({ current: typeof getValue === 'function' ? getValue() : '', onPick: apply });
  });
  return btn;
}

/** 把「输入框 + 选位置按钮」包成一行 */
function withAnchorPick(input) {
  const wrap = document.createElement('span');
  wrap.className = 'linkpick';
  const btn = anchorPickButton(
    () => input.value,
    (href) => {
      input.value = href;
      // 走一遍输入框自己的事件：各处的 onInput / 校验都会跟着跑
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.focus();
    }
  );
  wrap.append(input, btn);
  return wrap;
}

let anchorPickerBusy = false;

/** 那个「先选页面、再选位置」的面板 */
async function openAnchorPicker({ current = '', onPick } = {}) {
  if (anchorPickerBusy) return;
  anchorPickerBusy = true;
  document.querySelector('.anchorpick')?.remove();

  const mask = document.createElement('div');
  mask.className = 'anchorpick';
  const panel = document.createElement('div');
  panel.className = 'anchorpick__panel';
  mask.appendChild(panel);
  document.body.appendChild(mask);

  const close = () => {
    mask.remove();
    anchorPickerBusy = false;
  };
  mask.addEventListener('click', (ev) => {
    if (ev.target === mask) close();
  });

  const head = document.createElement('div');
  head.className = 'anchorpick__head';
  const title = document.createElement('h4');
  title.className = 'anchorpick__title';
  title.textContent = '选页面里的位置';
  const mkBtn = (text, t, fn) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn btn--ghost boardedit__mini';
    b.textContent = text;
    b.title = t;
    b.addEventListener('click', fn);
    return b;
  };
  const refresh = mkBtn('刷新清单', '重新读一次 dist/anchors.json（刚重新构建过就点它）', () => load(true));
  const clear = mkBtn('清空链接', '把这个链接清空', () => {
    onPick?.('');
    close();
  });
  const shut = mkBtn('关闭', '关掉这个面板', close);
  head.append(title, refresh, clear, shut);
  panel.appendChild(head);

  const note = document.createElement('p');
  note.className = 'hint anchorpick__note';
  panel.appendChild(note);

  const body = document.createElement('div');
  body.className = 'anchorpick__body';
  const left = document.createElement('div');
  left.className = 'anchorpick__col';
  const right = document.createElement('div');
  right.className = 'anchorpick__col';
  body.append(left, right);
  panel.appendChild(body);
  /*
    ---------------------------------------------------------------
    两种选法（用户 2026-09-22 要的）：
      · 页面里的位置 —— 老样子：先选页面，再选标题 / 图片 / 段落；
      · 精华里的某一条 —— 搜一句话 / 成员 / 日期，直接跳到冰室精华里的那一条
        （原话：「可以跳转到某一条具体精华处，在编辑器内可以搜索对应精华选择跳转。
          例如在纷湖时间轴上配置好链接后 点击拐卖劫掠兽时间点就可以跳转到精华中的
          三个人屎都被打出来了那一句」）。选出来就是 `/salon/#<这一条的 id>`，
        和首页那条「每日精华」点进去是同一个落点。
    ---------------------------------------------------------------
  */
  const modeRow = document.createElement('div');
  modeRow.className = 'anchorpick__modes';
  const mkMode = (label, tip, mode) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'anchorpick__mode';
    b.dataset.mode = mode;
    b.textContent = label;
    b.title = tip;
    return b;
  };
  const modePage = mkMode('页面里的位置', '跳到某一页的某个标题 / 图片 / 段落', 'page');
  const modeEss = mkMode('精华里的某一条', '搜一句话、成员或日期，跳到冰室精华里的那一条', 'essence');
  modeRow.append(modePage, modeEss);
  panel.insertBefore(modeRow, body);

  const essBox = document.createElement('div');
  essBox.className = 'anchorpick__ess';
  essBox.hidden = true;
  const essSearch = document.createElement('input');
  essSearch.type = 'search';
  essSearch.className = 'input input--sm';
  essSearch.placeholder = '搜精华：一句话 / 成员 / 日期（例：三个人屎都被打出来了）';
  essSearch.autocomplete = 'off';
  const essHint = document.createElement('p');
  essHint.className = 'hint anchorpick__note';
  const essList = document.createElement('div');
  essList.className = 'anchorpick__list';
  essBox.append(essSearch, essHint, essList);
  panel.insertBefore(essBox, body);

  const search = document.createElement('input');
  search.type = 'search';
  search.className = 'input input--sm';
  search.placeholder = '找页面…';
  search.autocomplete = 'off';
  left.appendChild(search);
  const pageList = document.createElement('div');
  pageList.className = 'anchorpick__list';
  left.appendChild(pageList);

  const rightCap = document.createElement('p');
  rightCap.className = 'anchorpick__sub';
  rightCap.textContent = '左边先选一个页面';
  right.appendChild(rightCap);
  const anchorList = document.createElement('div');
  anchorList.className = 'anchorpick__list';
  right.appendChild(anchorList);

  /** 这一页的锚点列出来，点一个就拼好地址 */
  const showAnchors = (page, preselectId = '') => {
    anchorList.textContent = '';
    rightCap.textContent = page ? `${page.title || '(没标题)'}　${page.href}` : '左边先选一个页面';
    if (!page) return;
    const anchors = Array.isArray(page.anchors) ? page.anchors : [];
    if (!anchors.length) {
      const p = document.createElement('p');
      p.className = 'hint';
      p.textContent = '这一页里没有能跳的位置（标题和内容块都会出现在这儿）。';
      anchorList.appendChild(p);
      return;
    }
    for (const a of anchors) {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'anchorpick__item' + (a.id === preselectId ? ' is-active' : '');
      item.dataset.anchorId = a.id;
      const text = document.createElement('span');
      text.className = 'anchorpick__text';
      const label = String(a.text ?? '').trim();
      text.textContent = label || (a.kind === 'image' ? '（图片）' : `（${a.kind || '块'}）`);
      const kind = document.createElement('em');
      kind.className = 'anchorpick__kind';
      kind.textContent = a.kind || '';
      item.append(text, kind);
      item.title = `${page.href}#${a.id}`;
      item.addEventListener('click', () => {
        onPick?.(`${page.href}#${a.id}`);
        close();
      });
      anchorList.appendChild(item);
    }
  };

  const showPages = (pages, preselect = current) => {
    pageList.textContent = '';
    if (!pages.length) {
      const p = document.createElement('p');
      p.className = 'hint';
      p.textContent = '清单里没有页面。';
      pageList.appendChild(p);
      showAnchors(null);
      return;
    }
    let hitBtn = null;
    let hitPage = null;
    let hitAnchor = '';
    for (const page of pages) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'anchorpick__page';
      btn.dataset.href = page.href;
      const t = document.createElement('span');
      t.className = 'anchorpick__ptitle';
      t.textContent = page.title || page.href;
      const u = document.createElement('em');
      u.className = 'anchorpick__phref';
      u.textContent = `${page.href} · ${Array.isArray(page.anchors) ? page.anchors.length : 0} 处`;
      btn.append(t, u);
      // 当前地址已经指到这一页（可能还带 #锚点）就预选上
      const cur = String(preselect ?? '');
      const [curPath, curHash] = cur.split('#');
      if (
        !hitBtn &&
        curPath &&
        (curPath === page.href || `${curPath}/` === page.href || curPath === String(page.href).replace(/\/$/, ''))
      ) {
        hitBtn = btn;
        hitPage = page;
        hitAnchor = curHash || '';
      }
      btn.addEventListener('click', () => {
        for (const other of pageList.querySelectorAll('.anchorpick__page')) other.classList.toggle('is-active', other === btn);
        showAnchors(page);
      });
      pageList.appendChild(btn);
    }
    const first = pageList.querySelector('.anchorpick__page');
    (hitBtn || first)?.classList.add('is-active');
    showAnchors(hitPage || pages[0], hitAnchor);
  };

  /* ---- 精华那一边：数据从 /api/salon 来（面板里改过的草稿也在里面） ---- */
  let essCache = null;
  const loadEssences = async () => {
    if (essCache) return essCache;
    const data = await apiGet('/api/salon');
    const names = new Map((data?.members ?? []).map((m) => [m.id, m.name]));
    essCache = (data?.essences ?? []).map((e) => ({
      id: e.id,
      date: `${e.date ?? ''}${e.time ? ' ' + e.time : ''}`,
      text: String(e.text ?? '').replace(/\s+/g, ' ').trim(),
      who: (e.memberIds ?? []).map((id) => names.get(id)).filter(Boolean).join('、'),
    }));
    return essCache;
  };

  const ESS_SHOW_MAX = 120;

  const showEssences = (list, kw) => {
    essList.textContent = '';
    const shown = list.slice(0, ESS_SHOW_MAX);
    if (!list.length) {
      const p = document.createElement('p');
      p.className = 'hint';
      p.textContent = kw ? '没有搜到这样的精华，换个词试试（搜的是正文 / 成员 / 日期 / 编号）。' : '精华清单是空的。';
      essList.appendChild(p);
      return;
    }
    for (const e of shown) {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'anchorpick__item';
      item.dataset.essId = e.id;
      const text = document.createElement('span');
      text.className = 'anchorpick__text';
      text.textContent = e.text ? e.text.slice(0, 90) : '（这一条没有文字）';
      const kind = document.createElement('em');
      kind.className = 'anchorpick__kind';
      kind.textContent = `${e.id} · ${e.date}${e.who ? ' · ' + e.who : ''}`;
      item.append(text, kind);
      item.title = `跳到 /salon/#${e.id}`;
      item.addEventListener('click', () => {
        onPick?.(`/salon/#${e.id}`);
        close();
      });
      essList.appendChild(item);
    }
  };

  const renderEssences = async () => {
    const kw = essSearch.value.trim().toLowerCase();
    essHint.textContent = '正在读精华清单…';
    let all = [];
    try {
      all = await loadEssences();
    } catch (err) {
      essHint.textContent = `读不到精华清单：${err.message}`;
      showEssences([], '');
      return;
    }
    const hit = kw
      ? all.filter((e) => `${e.text} ${e.who} ${e.date} ${e.id}`.toLowerCase().includes(kw))
      : all;
    essHint.textContent = kw
      ? `搜到 ${hit.length} 条${hit.length > ESS_SHOW_MAX ? `，先显示前 ${ESS_SHOW_MAX} 条 —— 再打几个字缩小范围` : ''}`
      : `精华一共 ${all.length} 条 —— 上面输入一句话 / 成员 / 日期来缩小范围`;
    showEssences(hit, kw);
  };

  const setMode = (mode) => {
    const isEss = mode === 'essence';
    modePage.classList.toggle('is-active', !isEss);
    modeEss.classList.toggle('is-active', isEss);
    body.hidden = isEss;
    essBox.hidden = !isEss;
    title.textContent = isEss ? '选一条精华' : '选页面里的位置';
    note.hidden = isEss;
    if (isEss) {
      if (!essCache) renderEssences();
      essSearch.focus();
    }
  };

  essSearch.addEventListener('input', () => renderEssences());
  setMode('page');

  const load = async (force) => {
    note.textContent = '正在读取锚点清单…';
    try {
      const data = await loadAnchors({ force });
      note.textContent =
        data.note ||
        '清单来自上次构建（dist/anchors.json）：刚改过页面内容的话，先「保存并重新构建」再来选。';
      showPages(Array.isArray(data.pages) ? data.pages : []);
    } catch (err) {
      note.textContent = `读不到锚点清单：${err.message}`;
      showPages([]);
    }
  };

  search.addEventListener('input', () => {
    const kw = search.value.trim().toLowerCase();
    const pages = anchorsCache?.pages ?? [];
    showPages(kw ? pages.filter((p) => `${p.title ?? ''} ${p.href ?? ''}`.toLowerCase().includes(kw)) : pages, '');
  });

  await load(false);
}

/**
 * 这个地址存下去会不会被服务端丢掉。
 *
 * 规则照抄 tools/editor/server.mjs 的 cleanLink：只留 http(s) / mailto / tel /
 * 站内 /路径 / #锚点；只写 example.com 这种会自动补 https://。
 * 认不出来的（比如 javascript:）当场把框标红，省得存完发现点了没反应。
 */
function linkLooksOk(raw) {
  const s = String(raw ?? '').trim();
  if (!s) return true;
  if (s.startsWith('/') || s.startsWith('#')) return true;
  if (/^(https?:|mailto:|tel:)/i.test(s)) return true;
  return /^[\w-]+(\.[\w-]+)+([/?#][^\s]*)?$/.test(s);
}

/**
 * 链接输入框（时间点 / 时间段 / 导航条目里那个「跳去哪」）。
 * 就是普通文本框，只是顺手把不合规的地址标红。
 * `opts.anchor` 打开时多一个「选位置…」按钮（跳到页面里的具体标题/图片/段落）。
 */
function linkField(value, placeholder, onInput, opts = {}) {
  const el = boardInput(value, placeholder, (v) => {
    el.classList.toggle('is-bad', !linkLooksOk(v));
    onInput(v);
  });
  el.classList.toggle('is-bad', !linkLooksOk(value));
  return opts.anchor ? withAnchorPick(el) : el;
}

/* ===============================================================
   时间轴预览

   把正在编辑的这条轴按**页面上的规则**画一遍，改一个字段就跟着变，
   不用先存盘、重新构建、再打开页面看。

   和 src/components/Timeline.astro 里的那段脚本是同一套规则：
   弧线几何、26px 一格刻度、同一侧挤在一起的点合并成一个塔吊、
   塔吊垂直于弧线朝外长、文字离弧线 40px、合并后组内文字错开 18px。
   唯一的区别是**这里一次把整条轴画完** —— 编辑的时候要的是「全貌」，
   页面上那种滚一屏看一段的节奏不适合校对日期和名字。
   因为位置全是相对的，所以「谁和谁合并」「文字间距」跟页面默认比例尺下
   一模一样，只是不分屏而已。

   改这里的常量时，记得对着 Timeline.astro 一起改。
   =============================================================== */

const TL_PV = {
  BULGE: 30, // 弧顶比两端往左凸出多少
  APEX: 0.5, // 弧顶在画布横向的位置（预览列比较窄，取中间两边都放得下文字）
  TICK_STEP: 26, // 刻度间隔
  TICK: 7, // 刻度线多长
  MERGE_GAP: 22, // 同一侧离这么近的点合并成一个塔吊
  LABEL_GAP: 18, // 合并后组内文字上下错开多少
  GAP: 40, // 文字离弧线多远
  MIN_DAYS: 1, // 比例尺最左：一刻度一天
  MAX_DAYS: 365, // 比例尺最右：一刻度一年
  SCALE: 0.5, // 预览按页面打开时的默认比例尺画（正中间）
  WIDTH: 360, // 量不到宽度时的兜底画布宽（正常按预览列的实际宽度算）
  PAD: 14, // 画布上下各留一点，首尾两端的文字才不会被裁掉半行
  BAND_OFFSET: 8, // 时间段带子往自己那一侧让开多少（和页面上的 translateX 对齐）
  LANE_STEP: 11, // 同一侧重合的时间段，每往外一层再多让开多少（和页面一致）
};

/** 塔吊图形的路径，和页面右上角那颗是同一份 */
const TL_PV_CRANE = 'M10.5 20.5V6.5M13.5 20.5V6.5M8.5 20.5h7M12 4v2.5M3.5 9h17M12 4 3.5 9M12 4l8.5 5M17.5 9v4';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** 造一个 SVG 元素（预览专用） */
function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

/**
 * `yyyy-mm-dd` → 天数（和 src/utils/timelines.ts 的 dayOf 一致）。
 * `today` 那个哨兵也算今天 —— 实时更新的时间点就靠它落在轴上。
 */
function tlDay(date) {
  const s = String(date ?? '').trim();
  if (s === 'today') {
    const d = new Date();
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
  }
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  if (!m) return NaN;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000;
}

/**
 * 这个时间点是哪一类：`moment`（时刻）/ `event`（事件）/ `fuzzy`（难以考据）。
 * 没写 kind 的老数据一律当「时刻」—— 和 src/utils/timelines.ts 的 pointKind 一致。
 */
const tlPointKind = (p) =>
  p?.kind === 'event' ? 'event' : p?.kind === 'fuzzy' ? 'fuzzy' : 'moment';

/**
 * 「难以考据」那个点的位置，0（最早）~ 1（最晚）。
 * 没写或者写坏了都给 0.5 —— 和服务端清洗、站点 pointParam 一个规矩。
 */
function tlFuzzyAt(p) {
  const n = Number(p?.at);
  return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0.5;
}

/** `at` 存进数据前收一下：最多 4 位小数（和服务端一致） */
const tlRound4 = (n) => Math.round(n * 10000) / 10000;

/** 位置读数，比如 `62.3%` */
const tlAtText = (p) => `${(tlFuzzyAt(p) * 100).toFixed(1)}%`;

/**
 * 没填 `tickDays` 时用的默认比例尺（一刻度多少天）。
 *
 * 就是页面上那根滑块的默认位置（最左 1 天/格、最右 365 天/格，
 * 打开时停在正中间）：`1 * (365/1)^0.5 ≈ 19.1` 天/格。
 * 这里**不写成 19** —— 公式算出来是多少就是多少，老数据看到的
 * 疏密才和加这个字段之前一模一样。
 */
const TL_TICK_FALLBACK = TL_PV.MIN_DAYS * Math.pow(TL_PV.MAX_DAYS / TL_PV.MIN_DAYS, TL_PV.SCALE);

/**
 * 这条时间轴用的一刻度天数。
 *
 * 数据里写了合法的 `tickDays` 就用它，没写（或写了坏值 —— 服务端会丢掉）
 * 就回到默认那个。`custom` 是用来区分「作者真的填了」和「用的是默认」的：
 * 只影响读数怎么写，不影响画。
 */
function tlTick(tl) {
  const n = Number(tl?.tickDays);
  const ok = Number.isFinite(n) && n >= TL_PV.MIN_DAYS && n <= TL_PV.MAX_DAYS;
  return ok ? { days: n, custom: true } : { days: TL_TICK_FALLBACK, custom: false };
}

/**
 * 「一刻度 ≈ N 天」里的那个 N。
 * 默认那个按老样子取整（19 天），自己填的写到两位小数（2.5 / 1.08）——
 * 取整会把 2.5 说成 3 天，那就等于骗人了。
 */
const tlDaysText = (tick) =>
  String(tick.custom ? Math.round(tick.days * 100) / 100 : Math.round(tick.days));

/**
 * 这条轴上有日期的点跨了多少天（难考据的点没日期，不参与）。
 * 用来给「整条轴大约几格」和「建议比例尺」做参考；算不出来给 0。
 */
function tlSpanDays(tl) {
  const days = (tl?.points ?? []).map((p) => tlDay(p.date)).filter((d) => Number.isFinite(d));
  if (days.length < 2) return 0;
  return Math.max(...days) - Math.min(...days);
}

/**
 * 按跨度给个建议的一刻度天数：让整条轴大约 24 格格完。
 * 只是**建议** —— 编辑器不会自己改用户填的值，要点按钮才填进去。
 */
function tlSuggestTickDays(spanDays) {
  if (!(spanDays > 0)) return null;
  const n = Math.round((spanDays / 24) * 100) / 100;
  return Math.min(TL_PV.MAX_DAYS, Math.max(TL_PV.MIN_DAYS, n));
}

/**
 * 显示用的日期文案：实时点说人话，别把哨兵字符串露出去。
 * 难考据的点没有日期，就明说「难考据」—— 时间段那两个下拉里也靠它认出来。
 */
const tlDateText = (p) =>
  tlPointKind(p) === 'fuzzy'
    ? '（难考据）'
    : p?.date === 'today'
      ? '今天（实时）'
      : p?.date || '（没填日期）';

/**
 * 给同一侧的时间段分层：时间上有重叠的排到不同的层。
 * 和 src/utils/timelines.ts 的 assignSpanLanes 是同一套算法（经典区间着色）。
 * 层号决定预览里那条带子离轴多远、用什么颜色 —— 重合的那一段才分得开。
 */
function assignSpanLanes(list) {
  const out = new Map();
  for (const side of ['left', 'right']) {
    const ends = [];
    for (const s of list.filter((x) => x.side === side).sort((a, b) => a.lo - b.lo)) {
      let lane = ends.findIndex((end) => end <= s.lo);
      if (lane < 0) {
        lane = ends.length;
        ends.push(s.hi);
      } else {
        ends[lane] = s.hi;
      }
      out.set(s.id, lane);
    }
  }
  return out;
}

/** 每一层的颜色；第 0 层是没重合时的样子（和页面上那份一致） */
const LANE_TINT = ['#ff78be', '#c86bff', '#5fd8ff', '#7dff9e', '#ffd447'];
const laneColor = (lane) => LANE_TINT[Math.min(lane, LANE_TINT.length - 1)];

/**
 * 这条轴的时间范围和「某一天落在 0~1 的哪儿」。
 * 规则照抄 src/utils/timelines.ts 的 rangeOf/paramOf：上下各留 6% 余量；
 * 所有点挤在同一天时人为撑开一天，免得除数为 0。
 */
function tlRange(tl) {
  const days = (tl?.points ?? []).map((p) => tlDay(p.date)).filter((d) => Number.isFinite(d));
  if (!days.length) return { min: 0, max: 1, total: 1, of: () => 0.5 };
  let min = Math.min(...days);
  let max = Math.max(...days);
  if (max - min < 1) {
    min -= 0.5;
    max += 0.5;
  }
  const pad = (max - min) * 0.06;
  min -= pad;
  max += pad;
  const total = max - min || 1;
  return { min, max, total, of: (d) => (Number.isFinite(d) ? (d - min) / total : 0.5) };
}

/** 预览是「改一下就重画」，同一帧里连着改几个字段只画一次 */
let tlPreviewQueued = false;
function scheduleTlPreview() {
  if (tlPreviewQueued) return;
  tlPreviewQueued = true;
  requestAnimationFrame(() => {
    tlPreviewQueued = false;
    // 改日期/增删点都会让跨度变，比例尺那一格的「约几格 / 建议值」得跟着刷
    tlScaleHintSync?.();
    const host = els.tlEditor?.querySelector('.tl-pv');
    if (host instanceof HTMLElement) paintTimelinePreview(host);
  });
}

/**
 * 让预览里那个「难考据」塔吊能被鼠标 / 手指拖着走。
 *
 * 拖动改的是**草稿数据**里这个点的 `at`（0 = 最早，1 = 最晚，和站点一致），
 * 吸附到 1%；松开就结束。只动这一个点，别的点一个不碰，
 * 存盘还是走原来那个「保存并重新构建」。
 *
 * 拖的过程中**不重画整块预览**：整块重画会把这个正在被拖的元素从 DOM 里摘掉，
 * `setPointerCapture` 当场失效，后面的事件就再也收不到了。
 * 所以只就地挪这一个点，松手之后再整体重画一次（合并、文字错开跟着更新）。
 */
function attachFuzzyDrag(crane, item, p, side, inner, V, arcX, craneRot) {
  const clampY = (y) => (y < 0 ? 0 : y > V ? V : y);

  /** 位置写进草稿，并同步左边表单里那个读数 / 数字框 */
  const apply = (at) => {
    p.at = tlRound4(at);
    tlFuzzyReadouts.get(p.id)?.();
  };

  crane.addEventListener('pointerdown', (ev) => {
    if (ev.button !== undefined && ev.button !== 0) return; // 只接左键 / 触摸
    ev.preventDefault(); // 别顺手选中文字、别触发别的交互
    ev.stopPropagation();
    // 指针捕获：手指划出预览区、鼠标拖到窗口外面也还收得到事件
    try {
      crane.setPointerCapture(ev.pointerId);
    } catch {
      /* 环境不支持就算了，事件本来也挂在塔吊自己身上 */
    }
    crane.classList.add('is-dragging');

    // 轴那一块的坐标原点：拿它把 clientY 换成轴上的 y
    const top = inner.getBoundingClientRect().top;

    const move = (e) => {
      e.preventDefault();
      const y = clampY(e.clientY - top);
      // 吸附到 1%，免得存下一堆 0.6234712 这种数
      apply(Math.round((y / V) * 100) / 100);
      // 只挪这一个点：位置、塔吊朝向、（读数由 apply 里刷）
      const py = tlFuzzyAt(p) * V;
      item.style.top = `${py}px`;
      item.style.left = `${arcX(py)}px`;
      crane.style.transform = `rotate(${craneRot(arcX(py), py, side)}rad)`;
    };

    const end = (e) => {
      crane.removeEventListener('pointermove', move);
      crane.removeEventListener('pointerup', end);
      crane.removeEventListener('pointercancel', end);
      crane.classList.remove('is-dragging');
      try {
        crane.releasePointerCapture(e.pointerId);
      } catch {
        /* 上面没捕获成功时这里也会抛，无视 */
      }
      crane.title = `按住往上 / 往下拖，改这个「难考据」时间点在轴上的位置（现在 ${tlAtText(p)}）`;
      // 松手之后整块重画：合并、文字错开、时间段让位都跟着新位置更新
      scheduleTlPreview();
    };

    crane.addEventListener('pointermove', move);
    crane.addEventListener('pointerup', end);
    crane.addEventListener('pointercancel', end);
  });
}

/**
 * 把这条轴画进 `host`。
 *
 * 整块重建，但把滚动位置记在 host 上带着走 —— 轴长的时候
 * 每敲一个字就跳回顶部会没法用。
 */
function paintTimelinePreview(host) {
  const keepScroll = Number(host.dataset.scrollTop) || 0;
  host.textContent = '';

  const head = document.createElement('div');
  head.className = 'tl-pv__head';
  const title = document.createElement('span');
  title.className = 'tl-pv__title';
  title.textContent = '预览';
  const meta = document.createElement('span');
  meta.className = 'tl-pv__meta';
  head.append(title, meta);
  host.appendChild(head);

  const note = document.createElement('p');
  note.className = 'tl-pv__note';

  const stage = document.createElement('div');
  stage.className = 'tl-pv__stage';

  // 先挂上去再量宽度：画布宽度按预览列的实际宽度算，箭头和文字才不会被切
  host.append(stage, note);

  const tl = timelinesDraft?.timelines?.[tlIndex];
  /*
    能画上轴的点：有日期的，加上「难以考据」那种 —— 它们本来就没有日期，
    位置在 `at` 里（编辑器里拖出来的）。日期读不出来的点照旧不画。
  */
  const points = (tl?.points ?? []).filter(
    (p) => tlPointKind(p) === 'fuzzy' || Number.isFinite(tlDay(p.date))
  );
  const fuzzyPts = points.filter((p) => tlPointKind(p) === 'fuzzy');

  if (!tl || !points.length) {
    meta.textContent = '还没有时间点';
    const empty = document.createElement('p');
    empty.className = 'tl-pv__empty';
    empty.append('加一个时间点（「难考据」的不用填日期），', document.createElement('br'), '这里就会画出它在轴上的样子。');
    stage.appendChild(empty);
    note.textContent = '页面上那根轴是「落日色的弧 + 粉色外框」，这里按同一套规则画。';
    return;
  }

  const range = tlRange(tl);
  /*
    比例尺：这条轴**自己**的「一刻度多少天」（表单里那个「默认比例尺」）。
    没填就是页面打开时的默认那个（≈19.1 天/格）——
    短跨度的轴（比如两个月）把这里调小，预览和访客打开时看到的疏密才一致。
  */
  const tick = tlTick(tl);
  const daysPerTick = tick.days;
  // 整条轴有多高：一刻度 26px，一共 V/26 格，每格 daysPerTick 天
  const V = Math.max(160, (TL_PV.TICK_STEP * range.total) / daysPerTick);
  const W = Math.max(240, stage.clientWidth || TL_PV.WIDTH);
  const apexX = W * TL_PV.APEX;
  const cy = V / 2;
  const R = ((V / 2) * (V / 2) + TL_PV.BULGE * TL_PV.BULGE) / (2 * TL_PV.BULGE);
  const cx = apexX + R;
  /** 弧上高度 y 处的横坐标 */
  const arcX = (y) => {
    const d = Math.abs(y - cy);
    const inside = R * R - d * d;
    return cx - Math.sqrt(inside > 0 ? inside : 0);
  };

  /**
   * 这个点落在轴上的哪儿（0 = 最早，1 = 最晚）。
   * 有日期的照旧走上面那条换算（`range.of`，和页面的 paramOf 一个规则）；
   * 「难以考据」的直接读 `at` —— 它没有日期可换算。
   */
  const paramOf = (p) => (tlPointKind(p) === 'fuzzy' ? tlFuzzyAt(p) : range.of(tlDay(p.date)));

  /** 高度 y 处塔吊的朝向（沿弧线的径向朝外），和页面上同一个算法 */
  const craneRot = (x, y, side) => {
    const nx = (x - cx) / R;
    const ny = (y - cy) / R;
    return side === 'right' ? Math.atan2(-nx, ny) : Math.atan2(nx, -ny);
  };

  const canvas = document.createElement('div');
  canvas.className = 'tl-pv__canvas';
  canvas.style.width = `${W}px`;
  // 上下各留一点：首尾两端的文字是按弧上位置居中的，贴边会被画布裁掉半行
  canvas.style.height = `${V + TL_PV.PAD * 2}px`;

  // 真正画轴的那块，坐标原点在这里；所有 y 都相对它算
  const inner = document.createElement('div');
  inner.className = 'tl-pv__inner';
  inner.style.height = `${V}px`;
  inner.style.marginTop = `${TL_PV.PAD}px`;

  const gid = 'tl-pv-grad';
  const svg = svgEl('svg', { class: 'tl-pv__svg', width: W, height: V, viewBox: `0 0 ${W} ${V}` });
  const defs = svgEl('defs');
  const grad = svgEl('linearGradient', { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 });
  for (const [off, col] of [
    [0, '#fff2b8'],
    [30, '#ffd447'],
    [66, '#ff9d2e'],
    [100, '#e04a08'],
  ]) {
    grad.appendChild(svgEl('stop', { offset: `${off}%`, 'stop-color': col }));
  }
  defs.appendChild(grad);
  svg.appendChild(defs);

  /** 沿弧线从 t0 到 t1 的一段（时间段带子用） */
  const arcSeg = (t0, t1, steps = 24) => {
    let d = '';
    for (let i = 0; i <= steps; i++) {
      const y = (t0 + (t1 - t0) * (i / steps)) * V;
      d += `${i ? 'L' : 'M'}${arcX(y).toFixed(1)} ${y.toFixed(1)}`;
    }
    return d;
  };

  /* ---- 时间段的带子：一个时间段 × 一侧一条（和页面上一样） ---- */
  // 先把每条「时间段 × 侧」摊平，算出各自落在第几层（同侧重合的分开），再画
  const flatSpans = [];
  for (const s of tl.spans ?? []) {
    const a = tl.points.find((p) => p.id === s.from);
    const b = tl.points.find((p) => p.id === s.to);
    /*
      端点可以是「难以考据」的点 —— 那种点没有日期，但也有位置（at）。
      两端都算得出位置就用它们围出区间；只有一端算得出（另一端日期坏了，
      或者压根不在了）就退化成那一点上的一个点，和站点 spanEdges/spanParam 一个规矩。
    */
    const hasPos = (p) => !!p && (tlPointKind(p) === 'fuzzy' || Number.isFinite(tlDay(p.date)));
    const pa = hasPos(a) ? paramOf(a) : NaN;
    const pb = hasPos(b) ? paramOf(b) : NaN;
    let lo;
    let hi;
    if (Number.isFinite(pa) && Number.isFinite(pb)) {
      lo = Math.min(pa, pb);
      hi = Math.max(pa, pb);
    } else {
      const one = !Number.isFinite(pa) && !Number.isFinite(pb) ? 0.5 : Number.isFinite(pa) ? pa : pb;
      lo = one;
      hi = one;
    }
    // 挂哪几侧：数据说了算；老数据没写就按起点那侧（和 spanSides 一个规矩）
    const sides =
      s.side === 'both'
        ? ['left', 'right']
        : s.side === 'left' || s.side === 'right'
          ? [s.side]
          : [a?.side === 'left' ? 'left' : 'right'];
    for (const side of sides) flatSpans.push({ el: s, side, lo, hi });
  }
  const laneMap = assignSpanLanes(flatSpans.map((f, i) => ({ id: String(i), side: f.side, lo: f.lo, hi: f.hi })));

  const spanMarks = [];
  flatSpans.forEach((f, i) => {
    const lane = laneMap.get(String(i)) ?? 0;
    // lo / hi 已经是 0~1 的位置（上面换算过了），直接用
    const t0 = f.lo;
    const t1 = f.hi;
    const dir = f.side === 'left' ? -1 : 1;
    const off = dir * (TL_PV.BAND_OFFSET + lane * TL_PV.LANE_STEP);
    svg.appendChild(
      svgEl('path', {
        class: 'tl-pv__band',
        d: arcSeg(t0, t1),
        // 第 0 层还是落日渐变，往外的层各用自己那个颜色（和页面上一致）
        stroke: lane === 0 ? `url(#${gid})` : laneColor(lane),
        transform: `translate(${off},0)`,
      })
    );
    spanMarks.push({ el: f.el, y: ((t0 + t1) / 2) * V, side: f.side, color: laneColor(lane) });
  });

  /* ---- 主弧线（每 8px 一个点，够顺） ---- */
  const ys = [];
  for (let y = 0; y < V; y += 8) ys.push(y);
  ys.push(V);
  svg.appendChild(
    svgEl('path', {
      class: 'tl-pv__arc',
      d: ys.map((y, i) => `${i ? 'L' : 'M'}${arcX(y).toFixed(1)} ${y.toFixed(1)}`).join(''),
      stroke: `url(#${gid})`,
    })
  );

  /* ---- 刻度尺 ---- */
  let ticks = '';
  for (let y = 0; y <= V; y += TL_PV.TICK_STEP) {
    const x = arcX(y);
    const nx = (x - cx) / R;
    const ny = (y - cy) / R;
    ticks += `M${x.toFixed(1)} ${y.toFixed(1)}L${(x + nx * TL_PV.TICK).toFixed(1)} ${(y + ny * TL_PV.TICK).toFixed(1)}`;
  }
  svg.appendChild(svgEl('path', { class: 'tl-pv__ruler', d: ticks, stroke: `url(#${gid})` }));
  inner.appendChild(svg);

  /* ---- 时间点：同一侧 + 同一类、挤在一起的合并成一个塔吊（和页面同一套判据） ---- */
  const asTicks = (list) => list.map((p) => ({ p, y: paramOf(p) * V }));
  const sideOf = (o) => (o.p.side === 'right' ? 'right' : 'left');
  const groups = { left: [], right: [] };
  for (const side of ['left', 'right']) {
    for (const kind of ['moment', 'event']) {
      const list = asTicks(points)
        .filter((o) => sideOf(o) === side)
        // 时刻和事件分开成组：混在一起并成一摞就看不出大小和颜色了
        .filter((o) => tlPointKind(o.p) === kind)
        .sort((a, b) => a.y - b.y);
      let run = [];
      let lastY = Number.NEGATIVE_INFINITY;
      const flush = () => {
        if (run.length) groups[side].push(run);
        run = [];
      };
      for (const o of list) {
        if (run.length && o.y - lastY > TL_PV.MERGE_GAP) flush();
        run.push(o);
        lastY = o.y;
      }
      flush();
    }
    /*
      「难以考据」的点**各自一组**，不跟谁合并。
      页面上的合并是为了省地方；但这里每个难考据点都得留出自己的塔吊 ——
      合并成一摞就只剩组里第一个有塔吊，剩下的根本没得拖，
      而「拖」正是这类点唯一能调位置的办法。
    */
    for (const o of asTicks(fuzzyPts)
      .filter((o) => sideOf(o) === side)
      .sort((a, b) => a.y - b.y)) {
      groups[side].push([o]);
    }
  }

  /** 一侧的文字占掉的纵向区间，「时间段名」要靠这个让位 */
  const taken = { left: [], right: [] };
  const HALF_TEXT = 8;

  for (const side of ['left', 'right']) {
    for (const group of groups[side]) {
      // 整组共用一个锚点（组里第一个点），和页面一致
      const y = group[0].y;
      const x = arcX(y);
      const half = ((group.length - 1) / 2) * TL_PV.LABEL_GAP + HALF_TEXT;
      taken[side].push([y - half, y + half]);

      group.forEach((o, i) => {
        const off = (i - (group.length - 1) / 2) * TL_PV.LABEL_GAP;
        const kind = tlPointKind(o.p);
        const item = document.createElement('div');
        item.className = 'tl-pv__item';
        item.dataset.side = side;
        item.dataset.kind = kind;
        item.dataset.pointId = o.p.id;
        item.style.left = `${x}px`;
        item.style.top = `${y}px`;

        if (i === 0) {
          // 一组只画一个塔吊（难考据的点一组就一个），方向是那一点的径向（朝外）
          const crane = document.createElement('span');
          crane.className = 'tl-pv__crane';
          crane.style.transform = `rotate(${craneRot(x, y, side)}rad)`;
          const cs = svgEl('svg', { viewBox: '0 0 24 24' });
          cs.appendChild(svgEl('path', { d: TL_PV_CRANE }));
          /*
            透明的一整块命中区：塔吊是个描边图形，只按笔画判定的话
            得正好戳在那几根细线上才拖得动。
          */
          cs.appendChild(svgEl('rect', { x: 0, y: 0, width: 24, height: 24, fill: 'transparent' }));
          crane.appendChild(cs);

          if (kind === 'fuzzy') {
            crane.title = `按住往上 / 往下拖，改这个「难考据」时间点在轴上的位置（现在 ${tlAtText(o.p)}）`;
            attachFuzzyDrag(crane, item, o.p, side, inner, V, arcX, craneRot);
          }
          item.appendChild(crane);
        }

        const name = document.createElement('span');
        name.className = 'tl-pv__name';
        name.textContent = o.p.label || '（还没起名）';
        name.title = `${tlDateText(o.p)}　${o.p.label || '（还没起名）'}${o.p.href ? `　→ ${o.p.href}` : ''}`;
        // 有链接的在预览里加条虚下划线，一眼看出哪几个点能点
        if (o.p.href) name.classList.add('is-link');
        name.style.transform = `translateY(calc(-50% + ${off}px))`;
        item.appendChild(name);
        inner.appendChild(item);
      });
    }
  }

  /*
    时间段的名字：一侧一个。
    挂哪一侧是数据定的，所以撞上事件文字时只在本侧上下让，不翻到对面
    （翻过去就等于挂错历法了）—— 和页面上的规矩一样。
  */
  for (const mark of spanMarks) {
    const free = (side, y) => !taken[side].some((b) => y + HALF_TEXT > b[0] && y - HALF_TEXT < b[1]);
    const side = mark.side;
    let y = mark.y;
    if (!free(side, y)) {
      const hit = [16, -16, 32, -32, 48, -48].map((off) => y + off).find((yy) => free(side, yy));
      if (hit !== undefined) y = hit;
    }
    taken[side].push([y - HALF_TEXT, y + HALF_TEXT]);

    const el = document.createElement('div');
    el.className = 'tl-pv__span' + (mark.el.href ? ' is-link' : '');
    el.textContent = mark.el.name || '（这段还没起名）';
    el.title = mark.el.href ? `${mark.el.name}　→ ${mark.el.href}` : mark.el.name || '';
    // 名字的颜色跟着它那条带子的层走，一眼能对上哪条带子叫什么
    el.style.setProperty('--sc', mark.color ?? laneColor(0));
    const x = arcX(y);
    /*
      和页面上一样：右侧直接写 left；左侧写 left 再 translateX(-100%)
      把文字右对齐过去 —— 用 right 的话会被行内 left 顶掉。
    */
    el.style.left = `${side === 'right' ? x + TL_PV.GAP : x - TL_PV.GAP}px`;
    el.style.top = `${y}px`;
    el.style.transform = side === 'left' ? 'translate(-100%, -50%)' : 'translateY(-50%)';
    inner.appendChild(el);
  }

  canvas.appendChild(inner);
  stage.appendChild(canvas);

  const dated = points.filter((p) => tlPointKind(p) !== 'fuzzy');
  const merged = [...groups.left, ...groups.right].filter((g) => g.length > 1).length;
  if (dated.length) {
    const first = dated.reduce((a, b) => (tlDay(a.date) <= tlDay(b.date) ? a : b));
    const lastP = dated.reduce((a, b) => (tlDay(a.date) >= tlDay(b.date) ? a : b));
    const days = Math.round(tlDay(lastP.date) - tlDay(first.date));
    meta.textContent = fuzzyPts.length
      ? `${first.date} → ${lastP.date} · ${dated.length} 个有日期的点 · 跨 ${days} 天 · 另有 ${fuzzyPts.length} 个难考据点${merged ? ` · ${merged} 处合并` : ''}`
      : `${first.date} → ${lastP.date} · ${points.length} 个点 · 跨 ${days} 天${merged ? ` · ${merged} 处合并` : ''}`;
  } else {
    // 整条轴一个日期都没有：那就只说难考据点，别去 reduce 一个空数组
    meta.textContent = `${fuzzyPts.length} 个难考据点 · 都没有日期`;
  }
  note.textContent =
    `按这条轴打开时的默认比例尺画（1 格 ≈ ${tlDaysText(tick)} 天），合并和文字间距跟页面上一致；页面上那一屏能滚，这里一次画完整条轴。` +
    (fuzzyPts.length ? '虚化的塔吊是「难考据」的点：按住它上下拖就能改位置。' : '');

  stage.scrollTop = keepScroll;
  stage.addEventListener('scroll', () => {
    host.dataset.scrollTop = String(stage.scrollTop);
  });
}

/**
 * 「默认比例尺」那一格：一刻度代表多少天。
 *
 * 为什么要有它：页面上打开时停在滑块正中间（≈19 天/格）。一条只有两个月
 * 跨度的轴用这个比例尺，整条轴才 1 格多高 —— 打开就短得看不清，每次都得手动
 * 拖滑块。所以每条轴可以自己定一个默认值，访客打开时就是作者看到的疏密。
 *
 * 留空 = 不写 `tickDays` = 用默认那个（≈19 天/格），老数据也是这样。
 * 1~365 之外、或者敲不成数字的，**当场标红**并说明「存下去会当作没填」——
 * 和服务端一个规矩（那里是直接丢掉这个字段，而不是夹到端点）。
 *
 * 只做建议、不自动改用户的值：跨度 ÷ 24 算出来一个「整条轴约 24 格」的值，
 * 想看就点「整轴铺满」填进去。
 */
function tickField(tl) {
  const wrap = document.createElement('span');
  wrap.className = 'tickfield';

  const row = document.createElement('span');
  row.className = 'tickfield__row';

  const num = document.createElement('input');
  num.type = 'number';
  num.min = String(TL_PV.MIN_DAYS);
  num.max = String(TL_PV.MAX_DAYS);
  num.step = '0.5';
  num.className = 'input tickfield__num';
  num.placeholder = String(Math.round(TL_TICK_FALLBACK));
  num.autocomplete = 'off';
  /*
    框里显示数据里那个值（没写就空着 = 用默认）。
    数据里本来就是个不合法值（手改过 JSON 之类）时也照样显示出来，
    但**当场标红**并说清「存下去会当作没填」—— 不然框里写着 0、
    预览却按 19 天画，人会以为哪里坏了。
  */
  const rawTick = tl.tickDays;
  const hasRawTick = rawTick !== undefined && rawTick !== null && rawTick !== '';
  const rawTickNum = Number(rawTick);
  const rawTickOk =
    hasRawTick &&
    Number.isFinite(rawTickNum) &&
    rawTickNum >= TL_PV.MIN_DAYS &&
    rawTickNum <= TL_PV.MAX_DAYS;
  num.value = hasRawTick ? String(rawTick) : '';
  num.title =
    `打开这条时间轴时一刻度代表多少天（${TL_PV.MIN_DAYS}~${TL_PV.MAX_DAYS} 天，可以填小数）。` +
    `留空 = 用页面默认的（≈${Math.round(TL_TICK_FALLBACK)} 天/格）。` +
    `只有两个月这种短跨度的轴记得调小 —— 不调的话打开时整条轴只有一两格高，看着很短。`;
  if (hasRawTick && !rawTickOk) {
    num.classList.add('is-bad');
    num.title = `「${rawTick}」不在 ${TL_PV.MIN_DAYS}~${TL_PV.MAX_DAYS} 天里，存下去会当作没填（回到默认 ≈${Math.round(TL_TICK_FALLBACK)} 天/格）。`;
  }

  const unit = document.createElement('span');
  unit.className = 'tickfield__unit';
  unit.textContent = '天 / 格';

  row.append(num, unit);
  const hint = document.createElement('span');
  hint.className = 'tickfield__hint';
  wrap.append(row, hint);

  const suggestBtn = document.createElement('button');
  suggestBtn.type = 'button';
  suggestBtn.className = 'btn btn--ghost boardedit__mini';
  suggestBtn.textContent = '整轴铺满';
  row.appendChild(suggestBtn);

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'btn btn--ghost boardedit__mini';
  resetBtn.textContent = '默认';
  resetBtn.title = `清空 = 不写这个字段，用页面默认的比例尺（≈${Math.round(TL_TICK_FALLBACK)} 天/格）`;
  row.appendChild(resetBtn);

  /** 跨度、建议值、当前读数 —— 一律现算，别缓存 */
  const state = () => {
    const spanDays = tlSpanDays(tl);
    const tick = tlTick(tl);
    const suggest = tlSuggestTickDays(spanDays);
    return { spanDays, tick, suggest };
  };

  /** 只刷读数（不碰输入框，改日期时也不会把用户正在打的字冲掉） */
  const syncHint = () => {
    const { spanDays, tick, suggest } = state();
    const parts = [`一刻度 ≈ ${tlDaysText(tick)} 天${tick.custom ? '' : '（默认）'}`];
    if (spanDays > 0) {
      parts.push(`整条轴约 ${Math.round((spanDays / tick.days) * 10) / 10} 格（跨度 ${spanDays} 天）`);
      if (suggest !== null) parts.push(`建议 ${suggest} 天/格`);
    } else {
      parts.push('这条轴还看不出跨度（要两个以上带日期的点）');
    }
    hint.textContent = parts.join(' · ');
    suggestBtn.disabled = suggest === null;
    suggestBtn.title =
      suggest === null
        ? '这条轴还没有两个带日期的点，算不出建议值'
        : `填 ${suggest} 天/格：整条轴大约 24 格格完（跨度 ${spanDays} 天 ÷ 24）`;
  };

  /**
   * 把输入框里的字落成数据。
   * 空 → 删掉字段（= 默认）；合法 → 收两位小数写进去；
   * 不合法 → 也删掉（服务端会丢，这里先说清楚），并把框标红。
   */
  const commit = () => {
    const raw = num.value.trim();
    if (!raw) {
      delete tl.tickDays;
      num.classList.remove('is-bad');
      num.title = `留空 = 用页面默认的（≈${Math.round(TL_TICK_FALLBACK)} 天/格）`;
      syncHint();
      scheduleTlPreview();
      return;
    }
    const n = Number(raw);
    if (!Number.isFinite(n) || n < TL_PV.MIN_DAYS || n > TL_PV.MAX_DAYS) {
      delete tl.tickDays;
      num.classList.add('is-bad');
      num.title = `「${raw}」不在 ${TL_PV.MIN_DAYS}~${TL_PV.MAX_DAYS} 天里，存下去会当作没填（回到默认 ≈${Math.round(TL_TICK_FALLBACK)} 天/格）。`;
      syncHint();
      scheduleTlPreview();
      return;
    }
    tl.tickDays = Math.round(n * 100) / 100;
    num.classList.remove('is-bad');
    num.title = '一刻度多少天（1~365，可以填小数）；留空 = 用页面默认的';
    syncHint();
    scheduleTlPreview();
  };

  num.addEventListener('input', commit);
  resetBtn.addEventListener('click', () => {
    num.value = '';
    commit();
  });
  suggestBtn.addEventListener('click', () => {
    const { suggest } = state();
    if (suggest === null) return;
    num.value = String(suggest);
    commit();
  });

  syncHint();
  return { el: wrap, syncHint };
}

/**
 * 时间轴编辑区：左边一列表单，右边一列实时预览。
 * 表单里改任何东西都只重画预览（`scheduleTlPreview`），
 * 只有增删行、换轴这种结构变化才整块重建 —— 否则输入框会一直丢焦点。
 */
function renderTimelineEditor() {
  const box = els.tlEditor;
  box.textContent = '';
  // 读数刷新函数是跟着行一起重建的，旧的先扔掉（点删掉了就不会再挂着）
  tlFuzzyReadouts.clear();
  const list = timelinesDraft?.timelines ?? [];

  // 表单这一列；预览那一列在函数末尾按当前数据现画
  const form = document.createElement('div');
  form.className = 'tl-edit__form';
  const pv = document.createElement('div');
  pv.className = 'tl-pv';
  const grid = document.createElement('div');
  grid.className = 'tl-edit';
  grid.append(form, pv);
  box.appendChild(grid);

  if (!list.length) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = '还没有时间轴。点下面的「＋ 新建时间轴」开始。';
    form.appendChild(p);
  }

  /* ---- 选哪一条 + 新建 / 删除 ---- */
  const bar = document.createElement('div');
  bar.className = 'tl-edit__bar';

  if (list.length) {
    const pick = document.createElement('select');
    pick.className = 'input';
    list.forEach((t, i) => {
      const o = document.createElement('option');
      o.value = String(i);
      o.textContent = t.title;
      pick.appendChild(o);
    });
    pick.value = String(tlIndex);
    pick.addEventListener('change', () => {
      tlIndex = Number(pick.value) || 0;
      renderTimelineEditor();
    });
    bar.appendChild(pick);
  }

  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'btn btn--ghost boardedit__mini';
  add.textContent = '＋ 新建时间轴';
  add.addEventListener('click', () => {
    timelinesDraft.timelines.push({
      id: newTimelineId(),
      title: `时间轴 ${timelinesDraft.timelines.length + 1}`,
      leftName: '花娅历',
      rightName: '冰室历',
      points: [],
      spans: [],
    });
    tlIndex = timelinesDraft.timelines.length - 1;
    renderTimelineEditor();
  });
  bar.appendChild(add);

  if (list.length) {
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'btn btn--ghost boardedit__mini boardedit__del';
    del.textContent = '删掉这条';
    del.addEventListener('click', () => {
      timelinesDraft.timelines.splice(tlIndex, 1);
      tlIndex = Math.max(0, tlIndex - 1);
      renderTimelineEditor();
    });
    bar.appendChild(del);
  }
  form.appendChild(bar);

  const tl = list[tlIndex];
  if (!tl) {
    // 一条轴都没有：只留提示和「新建」，预览那边自己会说「还没有时间点」
    tlScaleHintSync = null;
    paintTimelinePreview(pv);
    return;
  }
  if (!Array.isArray(tl.points)) tl.points = [];
  if (!Array.isArray(tl.spans)) tl.spans = [];

  /* ---- 基本字段 ---- */
  const scale = tickField(tl);
  // 改了日期/增删点 -> 跨度变了，这一格的读数和建议值也要跟着变（见 scheduleTlPreview）
  tlScaleHintSync = scale.syncHint;
  const row = document.createElement('div');
  row.className = 'tl-edit__row';
  row.append(
    pwField(
      '名称',
      boardInput(tl.title ?? '', '这条轴叫什么', (v) => {
        tl.title = v;
      })
    ),
    pwField(
      '左侧叫什么历',
      boardInput(tl.leftName ?? '', '比如 花娅历', (v) => {
        tl.leftName = v;
      })
    ),
    pwField(
      '右侧叫什么历',
      boardInput(tl.rightName ?? '', '比如 冰室历', (v) => {
        tl.rightName = v;
      })
    ),
    pwField(
      '天数前面那句话',
      boardInput(tl.totalLabel ?? '', '比如 冰室成立至今已经', (v) => {
        const s = v.trim();
        if (s) tl.totalLabel = s;
        else delete tl.totalLabel;
      }),
      '时间轴底部比例尺上方显示「{这句话} N 天」，N 是这条轴一共跨了多少天（有实时的点会自己涨）。留空就是「共」'
    ),
    pwField('默认比例尺', scale.el)
  );
  form.appendChild(row);

  /*
    时间段那两个下拉里写的是「日期　事件名」。日期或者名字改过之后
    得把选项文字刷新一遍，否则下拉里还挂着改之前的旧值。
    真函数在下面 slist 建好之后才赋上（时间点在前面先建）。
  */
  let refreshSpanOptions = () => {};

  /* ---- 时间点 ---- */
  const pHead = document.createElement('h4');
  pHead.className = 'tl-edit__h';
  pHead.textContent = '时间点';
  form.appendChild(pHead);

  const plist = document.createElement('div');
  plist.className = 'tl-edit__list';
  tl.points.forEach((p, i) => {
    const item = document.createElement('div');
    item.className = 'tl-edit__item';

    const side = pageSelect(
      [['left', tl.leftName || '左侧'], ['right', tl.rightName || '右侧']],
      p.side === 'right' ? 'right' : 'left',
      (v) => {
        p.side = v;
        scheduleTlPreview();
      }
    );
    side.className = 'input tl-edit__side';

    /*
      时刻 / 事件 / 难以考据（fuzzy）。三种类型功能完全一样
      （左右、名字、链接都能填），差别只在页面上长什么样：
        · 时刻 = 大塔吊 + 大字（默认；选它就把 kind 删掉，
          老数据不会因为过一遍编辑器就多出一堆 kind:"moment"）
        · 事件 = 小一号的粉色塔吊 + 小字
        · 难考据 = 查不到具体日期的往事：**没有日期**，
          位置存在 `at` 里（0 = 最早、1 = 最晚），在右边预览里拖着塔吊定
    */
    const kind = pageSelect(
      [
        ['moment', '时刻'],
        ['event', '事件'],
        ['fuzzy', '难考据'],
      ],
      tlPointKind(p),
      (v) => setKind(v)
    );
    kind.className = 'input tl-edit__kind';
    kind.title =
      '时刻 = 大塔吊 + 大字；事件 = 小一号的粉色塔吊 + 小字；难考据 = 查不到具体日期的往事，没有日期，位置在右边预览里拖着塔吊定。';

    /*
      日期那一格。难考据的点整块收起来（不是禁用 —— 用户要的是「没有日期选项了」），
      换成「位置：xx%」的读数 + 一个能微调的数字框。
      建日期控件时用记下来的那个日期：这样切回「时刻 / 事件」时框里本来就是对的。
    */
    let dateApi = null;
    const date = dateField(tlPointKind(p) === 'fuzzy' ? (tlDateMemo.get(p.id) ?? '') : p.date, (v) => {
      p.date = v;
      refreshSpanOptions();
      scheduleTlPreview();
    }, {
      live: p.date === 'today',
      onLive: (on, back) => {
        // 打开时写哨兵 today；关掉时写回具体日期（dateField 保证 back 是个合法日期）
        p.date = on ? 'today' : back;
        refreshSpanOptions();
        scheduleTlPreview();
      },
      onReady: (api) => {
        dateApi = api;
      },
    });

    const pos = document.createElement('span');
    pos.className = 'tl-fuzzypos';
    const posText = document.createElement('span');
    posText.className = 'tl-fuzzypos__text';
    posText.title = '这个「难考据」时间点在这条轴上的位置（0 = 最早，1 = 最晚）。在右边预览里按住那个塔吊上下拖就能改。';
    const posNum = document.createElement('input');
    posNum.type = 'number';
    posNum.min = '0';
    posNum.max = '100';
    posNum.step = '0.1';
    posNum.className = 'input tl-fuzzypos__num';
    posNum.title = '位置（0~100%）。也可以直接在右边预览里拖着塔吊改。';
    posNum.addEventListener('input', () => {
      const n = Number(posNum.value);
      if (!Number.isFinite(n)) return;
      p.at = tlRound4(Math.min(1, Math.max(0, n / 100)));
      posText.textContent = `位置：${tlAtText(p)}`;
      scheduleTlPreview();
    });
    pos.append(posText, posNum);

    /** 把读数 / 数字框刷成数据里的样子（预览里拖塔吊时也调它） */
    const syncPos = () => {
      posText.textContent = `位置：${tlAtText(p)}`;
      // 正在数字框里打字就别去动它，否则光标会乱跳
      if (document.activeElement !== posNum) posNum.value = String(Math.round(tlFuzzyAt(p) * 1000) / 10);
    };
    tlFuzzyReadouts.set(p.id, syncPos);

    const label = boardInput(p.label ?? '', '事件名（常驻显示在轴旁边）', (v) => {
      p.label = v;
      refreshSpanOptions();
      scheduleTlPreview();
    });
    const href = linkField(p.href ?? '', '点它跳去哪（/huaya/xxx，留空就点不动）', (v) => {
      p.href = v;
      scheduleTlPreview();
    }, { anchor: true });

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'btn btn--ghost boardedit__mini boardedit__del';
    del.textContent = '删除';
    del.addEventListener('click', () => {
      const gone = p.id;
      tl.points.splice(i, 1);
      // 时间段是靠 id 指过来的，端点没了那一段就悬空了，一并删掉
      tl.spans = tl.spans.filter((s) => s.from !== gone && s.to !== gone);
      renderTimelineEditor();
    });

    // 难考据那行的说明，铺满整行挂在下面（那一格放不下一整句）
    const hint = document.createElement('p');
    hint.className = 'hint tl-edit__fuzzyhint';
    hint.textContent =
      '时间难考据：没有日期，位置直接在右边预览里按住那个塔吊上下拖（也可以在上面填百分数）。';

    /** 切类型：换掉日期那一格，顺带把日期在数据里存/取 */
    const setKind = (v) => {
      const wasFuzzy = tlPointKind(p) === 'fuzzy';
      if (v === 'fuzzy') {
        // 把现在这个日期记下来（切回去时还给他），数据里不留 date
        if (!wasFuzzy) tlDateMemo.set(p.id, p.date === 'today' ? 'today' : p.date || '');
        p.kind = 'fuzzy';
        delete p.date;
        if (!Number.isFinite(Number(p.at))) p.at = 0.5;
      } else {
        if (v === 'event') p.kind = 'event';
        else delete p.kind;
        delete p.at;
        // 之前填过的日期还给他；本来没填过就用今天兜底（不然存盘会被丢掉）
        const back = tlDateMemo.get(p.id);
        p.date = back ? back : p.date || isoToday();
        dateApi?.set(p.date);
      }
      syncWhen();
      refreshSpanOptions();
      scheduleTlPreview();
    };

    /** 日期那一格显示成日期控件还是「位置」读数 */
    const syncWhen = () => {
      const fuzzy = tlPointKind(p) === 'fuzzy';
      date.classList.toggle('tl-hide', fuzzy);
      pos.classList.toggle('tl-hide', !fuzzy);
      hint.classList.toggle('tl-hide', !fuzzy);
      syncPos();
    };

    item.append(side, kind, date, pos, label, href, del, hint);
    syncWhen();
    plist.appendChild(item);
  });
  form.appendChild(plist);

  // 三种时间点各一个按钮 —— 新加的那一条就带着 kind，省得再加一步去改类型
  for (const [label, k] of [
    ['＋ 加时刻', 'moment'],
    ['＋ 加事件', 'event'],
    ['＋ 加难考据', 'fuzzy'],
  ]) {
    const addP = document.createElement('button');
    addP.type = 'button';
    addP.className = 'btn btn--ghost boardedit__mini';
    addP.textContent = label;
    addP.title =
      k === 'event'
        ? '加一条「事件」：小一号的粉色塔吊 + 更小的文字'
        : k === 'fuzzy'
          ? '加一条「难考据」：查不到具体日期的往事，没有日期，位置在右边预览里拖着塔吊定'
          : '加一条「时刻」：大塔吊 + 大字';
    addP.addEventListener('click', () => {
      const p = {
        id: `${tl.id}-p${Date.now().toString(36)}${tl.points.length}`,
        side: 'left',
        label: '',
      };
      if (k === 'fuzzy') {
        p.kind = 'fuzzy';
        p.at = 0.5;
      } else {
        p.date = '';
        if (k === 'event') p.kind = 'event';
      }
      tl.points.push(p);
      renderTimelineEditor();
    });
    form.appendChild(addP);
  }

  /* ---- 时间段 ---- */
  const sHead = document.createElement('h4');
  sHead.className = 'tl-edit__h';
  sHead.textContent = '时间段（两个时间点之间命名）';
  form.appendChild(sHead);

  const slist = document.createElement('div');
  slist.className = 'tl-edit__list';
  /**
   * 下拉里那条「2023-01-10　冰室成立」的文案。
   * 「难考据」的点没有日期，就缀一个「（难考据）」——
   * 时间段可以拿它们当端点（站点按它的 at 处理），但得让用户看得出这是哪一种点。
   */
  const optText = (p) =>
    tlPointKind(p) === 'fuzzy'
      ? `${p.label || '（没填名字）'}（难考据）`
      : `${tlDateText(p)}　${p.label || '（没填名字）'}`;

  tl.spans.forEach((s, i) => {
    const item = document.createElement('div');
    item.className = 'tl-edit__item tl-edit__item--span';

    /*
      挂哪一侧。数据里没写这一项（老数据）就按起点那个时间点的侧算 ——
      和页面上的规则一致，所以下拉里直接预选算出来的那一侧，
      用户不动它，存下去也不会多出字段。
    */
    const sideOf = (v) => (v === 'left' || v === 'right' || v === 'both' ? v : '');
    const fromPoint = tl.points.find((p) => p.id === s.from);
    const effSide = sideOf(s.side) || (fromPoint?.side === 'right' ? 'right' : 'left');
    const spanSide = pageSelect(
      [
        ['left', tl.leftName || '左侧'],
        ['right', tl.rightName || '右侧'],
        ['both', '两侧都有'],
      ],
      effSide,
      (v) => {
        s.side = v;
        scheduleTlPreview();
      }
    );
    spanSide.className = 'input tl-edit__side';
    spanSide.title = '这段年月挂在哪本历上；两边各有各的叫法就加两条，起点终点填一样、各选一侧';

    const name = boardInput(s.name ?? '', '这段叫什么（比如 XX年代）', (v) => {
      s.name = v;
      scheduleTlPreview();
    });

    const opts = tl.points.map((p) => ({ id: p.id, text: optText(p) }));
    const from = pageSelect([['', '起点…'], ...opts.map((o) => [o.id, o.text])], s.from, (v) => {
      s.from = v;
      // 换端点可能连「默认挂哪一侧」都变了，整块重画一次让下拉跟着对上
      renderTimelineEditor();
    });
    from.className = 'input';
    const to = pageSelect([['', '终点…'], ...opts.map((o) => [o.id, o.text])], s.to, (v) => {
      s.to = v;
      scheduleTlPreview();
    });
    to.className = 'input';
    // 每个选项挂上点 id，日期/名字改了就地改文案，不用整块重画
    for (const sel of [from, to]) {
      Array.from(sel.options).forEach((o) => {
        if (o.value) o.dataset.pointId = o.value;
      });
    }

    const href = linkField(s.href ?? '', '点它跳去哪（/huaya/xxx，留空就点不动）', (v) => {
      s.href = v;
      scheduleTlPreview();
    }, { anchor: true });

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'btn btn--ghost boardedit__mini boardedit__del';
    del.textContent = '删除';
    del.addEventListener('click', () => {
      tl.spans.splice(i, 1);
      renderTimelineEditor();
    });

    item.append(spanSide, name, from, to, href, del);
    slist.appendChild(item);
  });
  form.appendChild(slist);

  refreshSpanOptions = () => {
    for (const o of slist.querySelectorAll('option[data-point-id]')) {
      const p = tl.points.find((x) => x.id === o.dataset.pointId);
      if (p) o.textContent = optText(p);
    }
  };

  const addS = document.createElement('button');
  addS.type = 'button';
  addS.className = 'btn btn--ghost boardedit__mini';
  addS.textContent = '＋ 加时间段';
  addS.addEventListener('click', () => {
    tl.spans.push({ id: `${tl.id}-s${Date.now().toString(36)}${tl.spans.length}`, name: '', from: '', to: '' });
    renderTimelineEditor();
  });
  // 时间点少于两个就没得连
  addS.disabled = tl.points.length < 2;
  form.appendChild(addS);

  // 表单建完了，按当前数据把预览画出来
  paintTimelinePreview(pv);
}

async function saveTimelines() {
  const btn = els.tlSave;
  const wasText = btn?.textContent ?? '';
  try {
    if (btn) {
      btn.disabled = true;
      btn.textContent = '正在保存…';
    }
    const res = await fetch('/api/timelines', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(timelinesDraft),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);

    /*
      服务端会顺手清洗（没日期的点、端点没了的段都会被丢掉）。
      丢东西一定要**说出来** —— 早先「实时」那个日期值服务端不认识，
      于是一保存整个时间点就被悄悄删掉，界面上看起来就是「点了一下保存它就没了」。
      那种事以后必须当场看到原因，而不是对着空列表发愣。
    */


    const d = data.dropped ?? {};
    const lost = [];
    if (d.timelines) lost.push(`${d.timelines} 条时间轴`);
    if (d.points) lost.push(`${d.points} 个时间点`);
    if (d.spans) lost.push(`${d.spans} 个时间段`);

    // 存完拿服务端那份重新渲染，让界面上看到的和落盘的一致
    timelinesDraft = null;
    await loadTimelines();
    if (tlIndex >= timelinesDraft.timelines.length) tlIndex = Math.max(0, timelinesDraft.timelines.length - 1);
    renderTimelineEditor();
    /*
      这里**故意不关弹窗**。
      以前存完会 closeTimelinesModal()，看着像"保存 = 完事收工"，
      但这一下后面还跟着一次重新构建（好几秒），而且改一条轴常常要连着调好几处
      （加个点、再改个日期、再拖一下位置），每存一次就被关掉、还得重新点开一次
      ——用户报的就是这个。存完留着，想关自己点右上角那个 ×。
    */

    // 再构建一次，页面上才是刚存的样子（不然得另找地方点「保存并重新构建」）
    let built = false;
    if (btn) btn.textContent = '正在重新构建…';
    try {
      const bres = await fetch('/api/build', { method: 'POST' });
      const bdata = await bres.json();
      built = bres.ok && bdata.ok;
    } catch {
      /* 构建失败不算保存失败，下面会提示 */
    }

    if (lost.length) {
      toast(
        `保存了，但有 ${lost.join('、')} 没存下 —— 多半是缺名字、日期读不出来、或者时间段的端点不在了（难考据的点没有日期是正常的）`,
        true
      );
    } else if (built) {
      toast('时间轴已保存并重新构建，刷新页面就能看到');
    } else {
      toast('时间轴已保存，但重新构建没成功 —— 去启动器里点一下「保存并重新构建」', true);
    }
  } catch (err) {
    toast(`保存失败：${err.message}`, true);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = wasText;
    }
  }
}

/* ---------------------------------------------------------------
   导航分类库

   和「时间轴」一个套路：**先在这里建可复用的东西，页面里只引用**。

   这里可复用的单位是「大分类」（category）。用户的原话是：有些条目对应的
   页面既属于 A 大分类又属于 B 大分类 —— A 页的导航可能是「甲 + 乙」、
   B 页是「甲 + 丙」，甲里那几十条条目只该录一次。所以页面内容块里存的
   只是一个 id 列表（`{ type:'nav', cats:[…] }`），改分类内容不用动页面：改一次，
   所有引用它的页面一起变（保存时服务端会顺手重新构建一遍）。

   结构和时间轴面板一样：左栏清单、中栏编辑、右栏实时预览。
   --------------------------------------------------------------- */

/** 库里那份草稿：{ _readme?: string[], categories: [...] } */
let navsDraft = null;
/** 服务端算出来的「哪些页面引用了哪些分类」（按盘上那份 home-boards.json） */
let navsPages = [];
/** 当前在看第几个大分类 */
let navIndex = 0;

/*
  ------------------------------------------------------------------
  右栏预览的两份小状态（2026-10-12 加，用户报的两个毛病都出在这儿）
  ------------------------------------------------------------------
  用户原话：
    「在编写导航时 右边的预览处完全看不到花娅地的导航预览 并且如果把上面三栏导航
      收起来以看到花娅地导航预览的话 一但点击添加新条目 原来收起的导航又会全部展开
      导致再次无法预览花娅地的导航 必须往下滚动才能看到 非常麻烦」

  两个毛病两个原因：
    · 分类一多，"正在编辑的那一节"被上面几节顶到看不见的地方 —— 因为预览整栏
      跟着面板一起滚（左中右三栏同一个滚动条），滚到下面时中栏的输入框又跑上面去了；
    · 展开状态**没记住**：以前每次重画都写死 `open = true`，而「＋ 加条目」这类
      操作会把整个面板重画一遍 —— 用户刚收起来的几节立刻全被打回展开。

  所以：展开状态记在这儿（`navPreviewFolded` 收着的分类 id），
  正在编辑的那一节永远展开、并且**换了一类就自动滚到它**（打字时不动，免得抢滚动条）。
  ------------------------------------------------------------------
*/
let navPreviewFolded = new Set();
/** 上一次"自动滚到正在编辑的那一节"滚的是谁（只在换了一类时才滚） */
let navPreviewFocused = '';
/** 刚加的一条（条目 / 子分类 / 细分类）id —— 下一次画完预览就把它滚进视野 */
let navPreviewReveal = '';

/**
 * 画完预览之后把它滚到该看的地方。
 * 两件事按优先级：先照顾"刚加的那一条"（用户刚点完，最想立刻看到），
 * 没有的话再看"正在编辑的那一类"换没换。
 * ⚠ 用 getBoundingClientRect 算，不用 offsetTop —— 预览那一栏是 sticky 的（自己就是
 *   定位元素），里面元素的 offsetParent 是它自己，加减 offsetTop 会算错。
 */
function revealNavPreview(host) {
  if (!host || !host.isConnected) return;
  const box = host.getBoundingClientRect();
  const put = (el) => {
    const r = el.getBoundingClientRect();
    if (r.top < box.top + 2 || r.bottom > box.bottom - 2) host.scrollTop += r.top - box.top - 6;
  };
  if (navPreviewReveal) {
    const just = host.querySelector(`[data-nav-id="${CSS.escape(navPreviewReveal)}"]`);
    navPreviewReveal = '';
    if (just) {
      put(just);
      return;
    }
  }
  const cur = navsDraft?.categories?.[navIndex];
  if (!cur || navPreviewFocused === cur.id) return;
  navPreviewFocused = cur.id;
  const cat = host.querySelector(`details[data-cat-id="${CSS.escape(cur.id)}"]`);
  if (cat) put(cat);
}

async function loadNavs() {
  if (navsDraft) return navsDraft;
  const res = await fetch('/api/navs');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  navsDraft = data.navs && typeof data.navs === 'object' ? data.navs : { categories: [] };
  if (!Array.isArray(navsDraft.categories)) navsDraft.categories = [];
  navsPages = Array.isArray(data.pages) ? data.pages : [];
  return navsDraft;
}

async function openNavsModal() {
  markWorkspaceActive('navs');
  els.navsEditor.textContent = '正在读取…';
  els.navsModal.hidden = false;
  try {
    // 同上：loadNavs 有缓存，重开面板不会把没保存的分类改动冲掉
    await loadNavs();
    if (navIndex >= navsDraft.categories.length) navIndex = 0;
    /*
      顺手把版块树拉一把：条目里的站内地址要能查「站里到底有没有这一页」，
      查不了就别乱标红（那比不标更糟）。
    */
    if (!boardsDraft) {
      try {
        const res = await fetch('/api/boards');
        if (res.ok) boardsDraft = await res.json();
      boardsPristine = JSON.stringify(boardsDraft);
      } catch {
        /* 忽略：没有版块树照样能编辑分类，只是不做「站内没这一页」的提示 */
      }
    }
    renderNavEditor();
  } catch (err) {
    els.navsEditor.textContent = `读取失败：${err.message}`;
  }
}

function closeNavsModal() {
  els.navsModal.hidden = true;
}

const navCatSeq = () => Date.now().toString(36) + Math.floor(Math.random() * 1e3);
const newNavCatId = () => `navcat-${navCatSeq()}`;
const newNavGroupId = (cat) => {
  const used = new Set((cat.groups ?? []).map((g) => g.id));
  let id = `g-${navCatSeq()}`;
  while (used.has(id)) id = `g-${navCatSeq()}`;
  return id;
};
/** 细分类 id：**只要求在同一条子分类内唯一** */
const newNavSubgroupId = (group) => {
  const used = new Set((group.subgroups ?? []).map((s) => s.id));
  let id = `s-${navCatSeq()}`;
  while (used.has(id)) id = `s-${navCatSeq()}`;
  return id;
};
/** 条目 id：整个大分类里不撞（子分类的和细分类里的一起算） */
const newNavItemId = (cat) => {
  const used = new Set();
  for (const g of cat.groups ?? []) {
    for (const it of g.items ?? []) used.add(it.id);
    for (const sg of g.subgroups ?? []) for (const it of sg.items ?? []) used.add(it.id);
  }
  let id = `i-${navCatSeq()}`;
  while (used.has(id)) id = `i-${navCatSeq()}`;
  return id;
};

/** 这个分类里一共多少条目（子分类直接挂的 + 细分类里的，左栏「N 条」用） */
const navItemCount = (cat) =>
  (cat.groups ?? []).reduce(
    (n, g) => n + (g.items ?? []).length + (g.subgroups ?? []).reduce((m, s) => m + (s.items ?? []).length, 0),
    0
  );

/** 引用这个分类的页面（服务端按盘上那份数据算的） */
const navUsedBy = (catId) => navsPages.filter((p) => (p.cats ?? []).includes(catId));

/**
 * 让「导航」面板里改一个条目的站内地址时能给点提示。
 *
 * 只在版块树已经拉回来的时候才判断 —— 没拉到就一律不标（
 * 否则每个 `/xxx` 都会被说成「站里没有这一页」，比不提示更误导）。
 */
function navHrefStatus(href) {
  if (!boardsDraft) return 'unknown';
  return siteLinkStatus(href);
}

function renderNavEditor() {
  const box = els.navsEditor;
  box.textContent = '';
  const cats = navsDraft?.categories ?? [];

  const grid = document.createElement('div');
  grid.className = 'nv-edit';
  const left = document.createElement('div');
  left.className = 'nv-edit__col nv-edit__cats';
  const mid = document.createElement('div');
  mid.className = 'nv-edit__col nv-edit__main';
  const pv = document.createElement('div');
  pv.className = 'nv-edit__col nv-pv';
  grid.append(left, mid, pv);
  box.appendChild(grid);

  /* ---- 左栏：大分类清单 ---- */
  const head = document.createElement('div');
  head.className = 'nv-head';
  const hTitle = document.createElement('span');
  hTitle.className = 'nv-head__title';
  hTitle.textContent = '大分类';
  const hCount = document.createElement('em');
  hCount.className = 'nv-head__count';
  hCount.textContent = cats.length ? `${cats.length} 个` : '';
  head.append(hTitle, hCount);
  left.appendChild(head);

  const addCat = document.createElement('button');
  addCat.type = 'button';
  addCat.className = 'btn btn--ghost boardedit__mini nv-addcat';
  addCat.textContent = '＋ 新建大分类';
  addCat.title = '大分类就是可以整个搬进页面的单位（比如「实体」）';
  addCat.addEventListener('click', () => {
    const cat = { id: newNavCatId(), title: '新分类', groups: [] };
    navsDraft.categories.push(cat);
    navIndex = navsDraft.categories.length - 1;
    renderNavEditor();
  });
  left.appendChild(addCat);

  if (!cats.length) {
    const none = document.createElement('p');
    none.className = 'hint nv-empty';
    none.textContent = '还没有分类。点上面「＋ 新建大分类」开始 —— 建好之后到「页面」工作台的内容块里加「＋ 导航」，勾选要用哪几个。';
    left.appendChild(none);
  }

  const list = document.createElement('div');
  list.className = 'nv-cats';
  cats.forEach((cat, i) => {
    const row = document.createElement('div');
    row.className = 'nv-cat' + (i === navIndex ? ' is-active' : '');
    row.dataset.catId = cat.id;

    const pick = document.createElement('button');
    pick.type = 'button';
    pick.className = 'nv-cat__pick';
    const name = document.createElement('span');
    name.className = 'nv-cat__name';
    name.textContent = cat.title || '(未命名)';
    const meta = document.createElement('em');
    meta.className = 'nv-cat__meta';
    const used = navUsedBy(cat.id).length;
    meta.textContent = `${navItemCount(cat)} 条${used ? ` · 被 ${used} 个页面引用` : ' · 还没页面用'}`;
    pick.append(name, meta);
    pick.addEventListener('click', () => {
      navIndex = i;
      renderNavEditor();
    });
    row.appendChild(pick);

    const ops = document.createElement('div');
    ops.className = 'nv-cat__ops';
    const mini = (text, title, fn, cls = '') => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `btn btn--ghost boardedit__mini ${cls}`.trim();
      b.textContent = text;
      b.title = title;
      b.addEventListener('click', fn);
      return b;
    };
    ops.append(
      mini('↑', '往前挪（页面上的顺序按页面自己排，这里只管清单）', () => {
        if (i === 0) return;
        [cats[i - 1], cats[i]] = [cats[i], cats[i - 1]];
        navIndex = i - 1;
        renderNavEditor();
      }),
      mini('↓', '往后挪', () => {
        if (i === cats.length - 1) return;
        [cats[i + 1], cats[i]] = [cats[i], cats[i + 1]];
        navIndex = i + 1;
        renderNavEditor();
      }),
      mini('复制', '整份复制一份（条目也一样），改个名字就是另一个分类', () => {
        const copy = JSON.parse(JSON.stringify(cat));
        copy.id = newNavCatId();
        copy.title = `${cat.title} 副本`;
        // 子分类和条目的 id 也重新发一遍，免得两份撞 id
        for (const g of copy.groups ?? []) {
          g.id = newNavGroupId(copy);
          for (const it of g.items ?? []) it.id = newNavItemId(copy);
        }
        navsDraft.categories.splice(i + 1, 0, copy);
        navIndex = i + 1;
        renderNavEditor();
      }),
      mini('删除', '删掉这个分类', () => {
        const usedPages = navUsedBy(cat.id);
        if (usedPages.length) {
          const names = usedPages.map((p) => p.title || p.id).join('、');
          if (!confirm(`「${cat.title}」还被 ${usedPages.length} 个页面引用着：\n${names}\n\n删掉之后那几页的导航里就会少这一节（页面本身不会坏）。确定删吗？`)) {
            return;
          }
        } else if (!confirm(`删掉大分类「${cat.title}」？`)) {
          return;
        }
        cats.splice(i, 1);
        navIndex = Math.max(0, Math.min(navIndex, cats.length - 1));
        renderNavEditor();
      }, 'boardedit__del')
    );
    row.appendChild(ops);
    list.appendChild(row);
  });
  left.appendChild(list);

  /* ---- 中栏：选中的大分类 ---- */
  const cat = cats[navIndex];
  if (!cat) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent =
      '左边还没有分类。点「＋ 新建大分类」建一个（比如「实体」），再往里加子分类和条目。';
    mid.appendChild(p);
    paintNavPreview(pv);
    return;
  }

  const top = document.createElement('div');
  top.className = 'nv-fields';
  top.append(
    nvField('分类名字', boardInput(cat.title ?? '', '比如 实体', (v) => {
      cat.title = v;
      // 只刷新左栏和预览，别整块重画（正在打字）
      renderNavCatsOnly();
      paintNavPreview(pv);
    }), '页面上那一节的标题'),
    nvField('说明', boardInput(cat.note ?? '', '可选：这一节下面那句小字', (v) => {
      if (v.trim()) cat.note = v;
      else delete cat.note;
      paintNavPreview(pv);
    })),
    /*
      顶上那行里点这个名字跳去哪。
      ⚠ 默认（留空）= 跳到下面自己那一节：一块里只挂了这一个分类时，
      那一节就在紧下面，点它等于什么都没发生 —— 用户报的就是这个
      （「导航二字旁边的纷湖 为什么可以点 点了根本没反应」）。
      所以留空、而且只有一个分类时，页面上渲染成一行字、不做成链接。
    */
    nvField('顶栏点它去哪', boardInput(cat.link ?? '', '留空 = 跳到下面那一节（只有一个分类时不做成链接）', (v) => {
      const s = v.trim();
      if (s) cat.link = s;
      else delete cat.link;
      paintNavPreview(pv);
    }), '页面上「导航 · 名字」那行里，点这个名字跳去哪；站内路径或外链都行')
  );
  mid.appendChild(top);

  const idLine = document.createElement('p');
  idLine.className = 'hint nv-idline';
  idLine.textContent = `分类 id：${cat.id}（页面里引用的就是这个，别改）`;
  mid.appendChild(idLine);

  const gHead = document.createElement('div');
  gHead.className = 'nv-head';
  const gTitle = document.createElement('span');
  gTitle.className = 'nv-head__title';
  gTitle.textContent = '子分类';
  const gCount = document.createElement('em');
  gCount.className = 'nv-head__count';
  gCount.textContent = `${(cat.groups ?? []).length} 个`;
  gHead.append(gTitle, gCount);
  mid.appendChild(gHead);

  const groupsBox = document.createElement('div');
  groupsBox.className = 'nv-groups';
  cat.groups ??= [];
  cat.groups.forEach((g, gi) => groupsBox.appendChild(navGroupBox(cat, g, gi, pv)));
  mid.appendChild(groupsBox);

  const addGroup = document.createElement('button');
  addGroup.type = 'button';
  addGroup.className = 'btn btn--ghost boardedit__mini nv-addgroup';
  addGroup.textContent = '＋ 加子分类';
  addGroup.addEventListener('click', () => {
    const made = { id: newNavGroupId(cat), title: '新子分类', items: [] };
    cat.groups.push(made);
    navPreviewReveal = made.id;      // 画完把刚加的这一节滚进视野
    renderNavEditor();
  });
  mid.appendChild(addGroup);

  paintNavPreview(pv);
}

/** 只重画左栏清单（改名字时用，避免把正在打字的输入框换掉） */
function renderNavCatsOnly() {
  const box = els.navsEditor.querySelector('.nv-cats');
  if (!box) return renderNavEditor();
  const cats = navsDraft?.categories ?? [];
  box.textContent = '';
  cats.forEach((cat, i) => {
    const row = document.createElement('div');
    row.className = 'nv-cat' + (i === navIndex ? ' is-active' : '');
    row.dataset.catId = cat.id;
    const name = document.createElement('span');
    name.className = 'nv-cat__name';
    name.textContent = cat.title || '(未命名)';
    const meta = document.createElement('em');
    meta.className = 'nv-cat__meta';
    const used = navUsedBy(cat.id).length;
    meta.textContent = `${navItemCount(cat)} 条${used ? ` · 被 ${used} 个页面引用` : ' · 还没页面用'}`;
    const pick = document.createElement('button');
    pick.type = 'button';
    pick.className = 'nv-cat__pick';
    pick.append(name, meta);
    pick.addEventListener('click', () => {
      navIndex = i;
      renderNavEditor();
    });
    row.appendChild(pick);
    box.appendChild(row);
  });
}

/** `pwField` 的导航面板版本（不依赖 .pw-grid 那一套） */
function nvField(labelText, control, hint) {
  const wrap = document.createElement('label');
  wrap.className = 'nv-field';
  wrap.dataset.field = labelText;
  const cap = document.createElement('span');
  cap.className = 'nv-field__label';
  cap.textContent = labelText;
  wrap.append(cap, control);
  if (hint) {
    const h = document.createElement('span');
    h.className = 'nv-field__hint';
    h.textContent = hint;
    wrap.appendChild(h);
  }
  return wrap;
}

/** 一个子分类：名字 + 直接挂的条目 + 再往下一层的「细分类」 */
function navGroupBox(cat, g, gi, pv) {
  const box = document.createElement('div');
  box.className = 'nv-group';
  box.dataset.groupId = g.id;

  const top = document.createElement('div');
  top.className = 'nv-group__top';
  const title = boardInput(g.title ?? '', '子分类名字，比如 友好生物', (v) => {
    g.title = v;
    paintNavPreview(pv);
  });
  title.classList.add('nv-group__name');
  g.items ??= [];
  g.subgroups ??= [];

  const mini = (text, t, fn, cls = '') => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `btn btn--ghost boardedit__mini ${cls}`.trim();
    b.textContent = text;
    b.title = t;
    b.addEventListener('click', fn);
    return b;
  };
  top.append(
    title,
    mini('↑', '往前挪', () => {
      if (gi === 0) return;
      [cat.groups[gi - 1], cat.groups[gi]] = [cat.groups[gi], cat.groups[gi - 1]];
      renderNavEditor();
    }),
    mini('↓', '往后挪', () => {
      if (gi === cat.groups.length - 1) return;
      [cat.groups[gi + 1], cat.groups[gi]] = [cat.groups[gi], cat.groups[gi + 1]];
      renderNavEditor();
    }),
    mini('删除', '删掉这个子分类和里面的条目 / 细分类', () => {
      const n = g.items.length + g.subgroups.length;
      if (n && !confirm(`「${g.title}」里还有 ${g.items.length} 条条目、${g.subgroups.length} 个细分类，一起删掉吗？`)) return;
      cat.groups.splice(gi, 1);
      renderNavEditor();
    }, 'boardedit__del')
  );
  box.appendChild(top);

  /*
    直接挂在子分类下的条目。有细分类时这块也留着 ——
    站点那边两种都渲染（先铺直接挂的条目，再铺细分类）。
  */
  const directWrap = document.createElement('div');
  directWrap.className = 'nv-slot';
  if (g.subgroups.length) {
    const cap = document.createElement('p');
    cap.className = 'nv-slot__cap';
    cap.textContent = '直接挂在这个子分类下的条目（页面上排在细分类前面）';
    directWrap.appendChild(cap);
  }
  const items = document.createElement('div');
  items.className = 'nv-items';
  g.items.forEach((it, ii) => items.appendChild(navItemRow(cat, g, it, ii, pv)));
  directWrap.appendChild(items);
  const addItem = mini('＋ 加条目', '加一条「图标 + 文字」，点文字跳到地址', () => {
    const made = { id: newNavItemId(cat), text: '新条目' };
    g.items.push(made);
    navPreviewReveal = made.id;      // 画完把刚加的这一条滚进视野
    renderNavEditor();
  });
  addItem.classList.add('nv-additem');
  directWrap.appendChild(addItem);
  box.appendChild(directWrap);

  /* ---- 再往下一层：细分类（比如「友好生物」下面再分「无伤害能力」…） ---- */
  const subsBox = document.createElement('div');
  subsBox.className = 'nv-subs';
  g.subgroups.forEach((sg, si) => subsBox.appendChild(navSubgroupBox(cat, g, sg, si, pv)));
  box.appendChild(subsBox);

  const addSub = mini('＋ 细分类', '在「' + (g.title || '这个子分类') + '」下面再分一层（第三级，只做这一层）', () => {
    const made = { id: newNavSubgroupId(g), title: '新细分类', items: [] };
    g.subgroups.push(made);
    navPreviewReveal = made.id;
    renderNavEditor();
  });
  addSub.classList.add('nv-addsub');
  box.appendChild(addSub);
  return box;
}

/** 一个细分类（第三级）：名字 + 它自己的条目 */
function navSubgroupBox(cat, g, sg, si, pv) {
  const box = document.createElement('div');
  box.className = 'nv-sub';
  box.dataset.subgroupId = sg.id;
  sg.items ??= [];

  const top = document.createElement('div');
  top.className = 'nv-sub__top';
  const title = boardInput(sg.title ?? '', '细分类名字，比如 无伤害能力', (v) => {
    sg.title = v;
    paintNavPreview(pv);
  });
  title.classList.add('nv-sub__name');

  const mini = (text, t, fn, cls = '') => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `btn btn--ghost boardedit__mini ${cls}`.trim();
    b.textContent = text;
    b.title = t;
    b.addEventListener('click', fn);
    return b;
  };
  top.append(
    title,
    mini('↑', '往前挪', () => {
      if (si === 0) return;
      [g.subgroups[si - 1], g.subgroups[si]] = [g.subgroups[si], g.subgroups[si - 1]];
      renderNavEditor();
    }),
    mini('↓', '往后挪', () => {
      if (si === g.subgroups.length - 1) return;
      [g.subgroups[si + 1], g.subgroups[si]] = [g.subgroups[si], g.subgroups[si + 1]];
      renderNavEditor();
    }),
    mini('删除', '删掉这个细分类和它的条目', () => {
      if (sg.items.length && !confirm(`「${sg.title}」里还有 ${sg.items.length} 条条目，一起删掉吗？`)) return;
      g.subgroups.splice(si, 1);
      renderNavEditor();
    }, 'boardedit__del')
  );
  box.appendChild(top);

  const items = document.createElement('div');
  items.className = 'nv-items';
  sg.items.forEach((it, ii) => items.appendChild(navItemRow(cat, sg, it, ii, pv)));
  box.appendChild(items);

  const addItem = mini('＋ 加条目', '加一条「图标 + 文字」，点文字跳到地址', () => {
    const made = { id: newNavItemId(cat), text: '新条目' };
    sg.items.push(made);
    navPreviewReveal = made.id;
    renderNavEditor();
  });
  addItem.classList.add('nv-additem');
  box.appendChild(addItem);
  return box;
}

/**
 * 一条条目：文字 / 地址 / 图标 / 提示 / 上下移 / 删除。
 * `holder` 是挂着 `items` 的那一层 —— 子分类（第二级）或细分类（第三级）都用它，
 * 所以三级下来只有这一份条目编辑器。
 */
function navItemRow(cat, holder, it, ii, pv) {
  const row = document.createElement('div');
  row.className = 'nv-item';
  row.dataset.itemId = it.id;

  const top = document.createElement('div');
  top.className = 'nv-item__top';

  const text = boardInput(it.text ?? '', '条目文字（点它跳转）', (v) => {
    it.text = v;
    paintNavPreview(pv);
  });
  text.classList.add('nv-item__text');

  const href = linkField(it.href ?? '', '地址（/huaya/xxx 或 https://…，留空就只是看看）', (v) => {
    if (v.trim()) it.href = v;
    else delete it.href;
    paintNavPreview(pv);
    renderNavItemWarn(row, it);
  }, { anchor: true });
  href.classList.add('nv-item__href');

  const mini = (label, t, fn, cls = '') => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `btn btn--ghost boardedit__mini ${cls}`.trim();
    b.textContent = label;
    b.title = t;
    b.addEventListener('click', fn);
    return b;
  };
  top.append(
    text,
    href,
    mini('↑', '往前挪', () => {
      if (ii === 0) return;
      [holder.items[ii - 1], holder.items[ii]] = [holder.items[ii], holder.items[ii - 1]];
      renderNavEditor();
    }),
    mini('↓', '往后挪', () => {
      if (ii === holder.items.length - 1) return;
      [holder.items[ii + 1], holder.items[ii]] = [holder.items[ii], holder.items[ii + 1]];
      renderNavEditor();
    }),
    mini('删除', '删掉这一条', () => {
      holder.items.splice(ii, 1);
      renderNavEditor();
    }, 'boardedit__del')
  );
  row.appendChild(top);

  const bar = document.createElement('div');
  bar.className = 'nv-item__bar';
  bar.appendChild(
    boardCoverControl(it, () => renderNavEditor(), {
      pick: it.image ? '换图标' : '图标',
      pickTitle: '条目左边那个小图标（可选）',
      empty: '还没有图标',
      clear: '去掉图标',
    })
  );
  const tip = boardInput(it.tip ?? '', '提示（可选：鼠标移上去显示）', (v) => {
    if (v.trim()) it.tip = v;
    else delete it.tip;
    paintNavPreview(pv);
  });
  tip.classList.add('nv-item__tip');
  bar.appendChild(tip);
  const warn = document.createElement('span');
  warn.className = 'nv-item__warn';
  bar.appendChild(warn);
  row.appendChild(bar);
  renderNavItemWarn(row, it);
  return row;
}

/** 站内地址查不到就标一句（只在版块树已加载时判断，免得误报） */
function renderNavItemWarn(row, it) {
  const warn = row.querySelector('.nv-item__warn');
  if (!warn) return;
  warn.textContent = '';
  const href = String(it.href ?? '').trim();
  if (!href || navHrefStatus(href) !== 'missing') return;
  warn.textContent = `⚠ 站内没有「${href}」这一页，点它会 404`;
}

/** 右栏：尽量照站点样子的示意图 */
function paintNavPreview(host) {
  host.textContent = '';
  const cats = navsDraft?.categories ?? [];

  const head = document.createElement('div');
  head.className = 'nv-pv__head';
  const headLabel = document.createElement('span');
  headLabel.textContent = '预览（示意）';
  head.appendChild(headLabel);
  /*
    两颗小按钮（2026-10-12 加）：分类一多，「正在编辑的那一节」就被上面几节顶到
    看不见的地方去了。这两颗是一句话的出口 —— 把别的都收起来只看它 / 全部展开。
    （收起来的状态记在 navPreviewFolded 里，加条目重画之后照样是收着的。）
    只有一个分类时没什么可收的，就不摆了。
  */
  if (cats.length > 1) {
    const only = document.createElement('button');
    only.type = 'button';
    only.className = 'btn btn--ghost nv-pv__mini';
    only.textContent = '只看正在编辑的';
    only.title = '把别的分类收起来，只看你正在改的这一节（收起状态会一直记着）';
    only.addEventListener('click', () => {
      const cur = cats[navIndex];
      navPreviewFolded = new Set(cats.filter((c) => c.id !== cur?.id).map((c) => c.id));
      navPreviewFocused = '';                 // 清掉"滚过了"的记号，让它重新滚到那一节
      paintNavPreview(host);
    });
    const all = document.createElement('button');
    all.type = 'button';
    all.className = 'btn btn--ghost nv-pv__mini';
    all.textContent = '全部展开';
    all.title = '把所有分类都展开';
    all.addEventListener('click', () => {
      navPreviewFolded = new Set();
      paintNavPreview(host);
    });
    head.append(only, all);
  }
  host.appendChild(head);

  if (!cats.length) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = '还没有分类，没什么可预览的。';
    host.appendChild(p);
    return;
  }

  const blk = document.createElement('div');
  blk.className = 'nv-pv__blk';

  const bar = document.createElement('div');
  bar.className = 'nv-pv__bar';
  const barLabel = document.createElement('span');
  barLabel.className = 'nv-pv__barLabel';
  barLabel.textContent = '分类';
  barLabel.title = '页面块里可以改成别的字（比如「导航」「图鉴」）';
  bar.appendChild(barLabel);
  cats.forEach((c, i) => {
    if (i) {
      const dot = document.createElement('span');
      dot.className = 'nv-pv__dot';
      dot.textContent = '·';
      bar.appendChild(dot);
    }
    const a = document.createElement('a');
    a.className = 'nv-pv__barLink';
    a.href = `#navcat-${c.id}`;
    a.textContent = c.title || '(未命名)';
    a.addEventListener('click', (ev) => ev.preventDefault());
    bar.appendChild(a);
  });
  blk.appendChild(bar);

  const curCat = cats[navIndex];
  for (const c of cats) {
    const details = document.createElement('details');
    details.className = 'nv-pv__cat' + (c.id === curCat?.id ? ' is-current' : '');
    details.dataset.catId = c.id;
    /*
      ⚠ 展开状态**要记着**（见上面 navPreviewFolded 那段）：
      以前这里写死 `open = true`，「收起上面几节好看第四节」这件事一次点击就没了。
      正在编辑的那一类永远展开 —— 不然"看不到它的预览"会以另一种形式回来。
    */
    details.open = c.id === curCat?.id ? true : !navPreviewFolded.has(c.id);
    details.addEventListener('toggle', () => {
      if (details.open) navPreviewFolded.delete(c.id);
      else if (c.id !== curCat?.id) navPreviewFolded.add(c.id);
    });
    const sum = document.createElement('summary');
    sum.className = 'nv-pv__summary';
    const t = document.createElement('span');
    t.className = 'nv-pv__catTitle';
    t.textContent = c.title || '(未命名)';
    const fold = document.createElement('span');
    fold.className = 'nv-pv__fold';
    fold.textContent = '收起 / 展开';
    sum.append(t, fold);
    details.appendChild(sum);

    const body = document.createElement('div');
    body.className = 'nv-pv__body';
    if (c.note) {
      const note = document.createElement('p');
      note.className = 'nv-pv__note';
      note.textContent = c.note;
      body.appendChild(note);
    }
    if (!(c.groups ?? []).length) {
      const none = document.createElement('p');
      none.className = 'nv-pv__note';
      none.textContent = '（这个分类还没有子分类）';
      body.appendChild(none);
    }
    /* 一条条目的样子（子分类直接挂的、细分类里的共用这一份） */
    const pvItem = (it) => {
      const href = String(it.href ?? '').trim();
      const el = document.createElement(href ? 'a' : 'span');
      el.className = `nv-pv__item${href ? '' : ' nv-pv__item--plain'}`;
      /* 刚加的那一条要能被滚进视野（见 revealNavPreview） */
      el.dataset.navId = it.id;
      if (href) {
        el.href = href;
        // 预览里点它别真跳走（要看地址对不对，悬停有 title 就够了）
        el.addEventListener('click', (ev) => ev.preventDefault());
      }
      el.title = it.tip || href || it.text || '';
      if (it.image) {
        const img = document.createElement('img');
        img.className = 'nv-pv__icon';
        img.src = it.image;
        img.alt = '';
        el.appendChild(img);
      }
      const span = document.createElement('span');
      span.className = 'nv-pv__text';
      span.textContent = it.text || '(未命名)';
      el.appendChild(span);
      return el;
    };
    const pvEmpty = () => {
      const empty = document.createElement('span');
      empty.className = 'nv-pv__emptyItem';
      empty.textContent = '（空）';
      return empty;
    };

    /*
      一个子分类 = 一整行：最左边是它的名字（有细分类时纵跨整组），
      右边一列一列地铺：先「直接挂的条目」（留一格空标签，好和细分类对齐），
      再每个细分类一格（细分类名 + 它自己的条目）。
      和页面上 NavBlock.astro 的排法一致。
    */
    for (const g of c.groups ?? []) {
      const gItems = g.items ?? [];
      const subs = g.subgroups ?? [];
      const rowEl = document.createElement('div');
      rowEl.className = `nv-pv__row${subs.length ? ' nv-pv__row--nest' : ''}`;
      rowEl.dataset.navId = g.id;
      const label = document.createElement('div');
      label.className = 'nv-pv__label';
      label.textContent = g.title || '(未命名子分类)';
      const cells = document.createElement('div');
      cells.className = 'nv-pv__cells';

      if (gItems.length) {
        const cell = document.createElement('div');
        cell.className = 'nv-pv__cell';
        // 有细分类时留一格空标签：直接挂的条目就和细分类的条目对齐了
        if (subs.length) {
          const pad = document.createElement('span');
          pad.className = 'nv-pv__sublabel';
          cell.appendChild(pad);
        }
        const items = document.createElement('div');
        items.className = 'nv-pv__items';
        gItems.forEach((it) => items.appendChild(pvItem(it)));
        cell.appendChild(items);
        cells.appendChild(cell);
      }

      for (const sg of subs) {
        const cell = document.createElement('div');
        cell.className = 'nv-pv__cell';
        cell.dataset.subgroupId = sg.id;
        cell.dataset.navId = sg.id;
        const sl = document.createElement('span');
        sl.className = 'nv-pv__sublabel';
        sl.textContent = sg.title || '(未命名细分类)';
        const items = document.createElement('div');
        items.className = 'nv-pv__items';
        const sItems = sg.items ?? [];
        if (!sItems.length) items.appendChild(pvEmpty());
        sItems.forEach((it) => items.appendChild(pvItem(it)));
        cell.append(sl, items);
        cells.appendChild(cell);
      }

      if (!gItems.length && !subs.length) {
        const items = document.createElement('div');
        items.className = 'nv-pv__items';
        items.appendChild(pvEmpty());
        cells.appendChild(items);
      }

      rowEl.append(label, cells);
      body.appendChild(rowEl);
    }
    details.appendChild(body);
    blk.appendChild(details);
  }

  host.appendChild(blk);
  const note = document.createElement('p');
  note.className = 'hint nv-pv__tip';
  note.textContent =
    '页面上的样子（示意）：顶栏是这一页挂了哪几个大分类，每个分类一整节可以收起/展开；一行一个子分类（名字在左边、纵跨整组），它右边先铺直接挂的条目、再铺细分类（细分类名 + 它自己的条目）——「图标 + 文字」点文字跳地址。';
  host.appendChild(note);

  /* 画完了才滚（这时候才量得到位置）：换到哪一类就滚到哪一节，加了一条就滚到那一条 */
  revealNavPreview(host);
}

async function saveNavs() {
  const btn = els.navsSave;
  const wasText = btn?.textContent ?? '';
  try {
    if (btn) {
      btn.disabled = true;
      btn.textContent = '正在保存…';
    }
    const res = await fetch('/api/navs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ _readme: navsDraft._readme, categories: navsDraft.categories }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);



    const d = data.dropped ?? {};
    const lost = [];
    if (d.categories) lost.push(`${d.categories} 个大分类`);
    if (d.groups) lost.push(`${d.groups} 个子分类`);
    if (d.subgroups) lost.push(`${d.subgroups} 个细分类`);
    if (d.items) lost.push(`${d.items} 条条目`);

    // 拿服务端那份重新渲染，界面上看到的和落盘的一致
    navsDraft = null;
    await loadNavs();
    if (navIndex >= navsDraft.categories.length) navIndex = Math.max(0, navsDraft.categories.length - 1);
    renderNavEditor();

    if (data.built) {
      toast(
        `导航已保存并重新构建（${data.ms} ms）` +
          (lost.length
            ? `；有 ${lost.join('、')} 没存下（只有没名字的分类/子分类、没文字的条目、不合法的地址会被丢 —— 空分类现在会原样留着）`
            : '')
      );
    } else {
      toast(`导航已保存，但重新构建没成功：${String(data.output || '').split('\n')[0]}`, true);
    }
  } catch (err) {
    toast(`保存失败：${err.message}`, true);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = wasText;
    }
  }
}

/* ------------------------------------------------------------------
   数据面板的指纹（rev）：挡住「你编着编着，别人也改了同一份数据」

   服务端那半在 server.mjs 的 checkDataStale()：读数据时带一个内容指纹回来，
   保存时原样送回去，对不上就 409（这份数据在别处被改过了）。

   这里只接**最容易撞的那两份**：页面 / 子版块（home-boards.json，75KB、
   整棵版块树都在这一个文件里）和冰山图（iceberg.json）。
   用户 2026-10-12 的原话就是「因为有许多条目 冰山 页面等进行编写」——
   其余几份数据面板暂时靠**发布时按 JSON 结构自动合**兜底（见 tools/git/merge-json.mjs），
   那条路一样不会丢数据，只是发现得晚一点（保存时不报，推流时才合）。
   ------------------------------------------------------------------ */

/** 每个面板去哪个接口拿自己的指纹 */
const PANEL_REV_PATH = {
  boards: '/api/boards',
  iceberg: '/api/iceberg',
};

/** 把响应里带的 rev 记下来（没有就返回 false，调用方自己去 GET 一次） */
function setPanelRev(key, resp) {
  const rev = resp && typeof resp.rev === 'string' ? resp.rev : '';
  if (rev) {
    state.revs[key] = rev;
    return true;
  }
  return false;
}

/** 保存成功之后把指纹刷新一遍 —— 不然第二次保存会拿旧指纹去撞自己刚写的那一份 */
async function refreshPanelRev(key) {
  const path = PANEL_REV_PATH[key];
  if (!path) return '';
  try {
    const resp = await apiGet(path);
    if (setPanelRev(key, resp)) return state.revs[key];
  } catch {
    /* 刷不到就算了：下一次保存顶多再问一次"要不要覆盖" */
  }
  return '';
}

/**
 * 数据面板的保存：自动带上指纹；被 409 挡下时按「覆盖 / 先不保存」问一次。
 *
 * 询问的语气和文章那条路（save 里那段 409 处理）**故意保持一致**：
 * 默认不覆盖，取消之后你屏幕上那份一个字都不会丢。
 */
async function savePanelData(path, payload, key, what = '这份数据') {
  const rev = state.revs[key] || (payload && typeof payload.rev === 'string' ? payload.rev : '');
  const post = async (body) => {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    return { res, data };
  };

  let { res, data } = await post({ ...payload, rev });
  if (res.status === 409 && data && data.stale && payload?.force !== true) {
    const go = confirm(
      `${data.error || `${what}在别处被改过了`}\n\n`
      + '· 点「确定」= 用你屏幕上这一份覆盖（**会把对方刚改的那部分盖掉**）\n'
      + '· 点「取消」= 先不保存（你改的还在编辑器里，什么都没丢）\n\n'
      + '想先看看对方改了哪儿：点「取消」，按 F5 刷新编辑器页面（它会重新读盘），\n'
      + '再把你刚写的内容补回去，然后重新保存。',
    );
    if (!go) return { ok: false, cancelled: true, error: `已取消保存：盘上那份是别人改过的版本，你改的还在编辑器里` };
    const sure = confirm('真的要覆盖吗？对方那部分改动被盖掉之后，只能靠「版本」面板回滚找回来。');
    if (!sure) return { ok: false, cancelled: true, error: '已取消保存' };
    ({ res, data } = await post({ ...payload, rev, force: true }));
  }
  if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || `HTTP ${res.status}`);
  if (!setPanelRev(key, data)) await refreshPanelRev(key);
  return data;
}

async function saveBoards({ silent = false } = {}) {  try {
    /*
      `current` = 现在正在编哪一页（节点 id）。
      服务端拿它往「近期更新」（src/data/recent-edits.json）里记一笔 ——
      保存时才知道"用户刚动的是这一页"，事后从整棵树里猜不出来。

      savePanelData 会先比一次指纹（rev）：你编辑期间别人也改了这份版块树的话，
      这次保存会被挡下来问一句，而不是**整棵树**被你那边的草稿盖掉。
    */
    const data = await savePanelData('/api/boards', {
      ...boardsDraft,
      /* 这次真的改了哪几页（见 touchedBoardIds）+ 当前打开着的那一页（兜底） */
      touched: touchedBoardIds(),
      current: pageNode?.id || '',
    }, 'boards', '页面 / 子版块');
    /* 存下去了 = 这份草稿就是新的"干净态"，下次保存再拿它当基准比 */
    boardsPristine = JSON.stringify(boardsDraft);

    // 子版块清单变了，勾选框的缓存必须作废重拉 ——
    // 否则刚加的子版块在「所属子版块」里根本选不到。
    state.allSubs = [];
    await loadSubs();
    /*
      已经被删掉的子版块，从当前文章的归类里剔掉，避免存下悬空 id。
      ⚠ 但**清单拉空的时候一个都别剔**（接口挂了 / 还没加载完）：那样会把整篇文章的
      归类关系静默清空 —— 比留一个悬空 id 严重得多。这一版修「独立页面选不到」时
      顺带加了这道闸：清单本身曾经漏掉一整类节点，说明"不在清单里"不等于"该删"。
    */
    const valid = new Set(state.allSubs.map((s) => s.id));
    if (valid.size) {
      const before = state.subs.length;
      state.subs = state.subs.filter((s) => valid.has(s));
      if (state.subs.length !== before) setDirty(true);
    }
    renderSubPicker();

    if (!silent) {
      closeBoardsModal();
      toast('子版块已保存，重新构建后生效');
    }
    return true;
  } catch (err) {
    toast(`保存失败：${err.message}`, true);
    return false;
  }
}

function closeBoardsModal() {
  els.boardsModal.hidden = true;
}

/* ---------------------------------------------------------------
   所属子版块

   子版块清单来自 /api/boards，拉一次缓存到 state.allSubs。
   这里用勾选框而不是自由输入：子版块是固定那几个，
   勾选比让人记 id 靠谱得多。
   --------------------------------------------------------------- */

async function loadSubs() {
  if (state.allSubs.length) return state.allSubs;
  try {
    const res = await fetch('/api/boards');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    // 数据是树（children 可无限嵌套），递归摊平。
    // indent 用全角空格按层数缩进，勾选框里就能看出从属关系。
    const flat = [];
    const walk = (node, board, depth) => {
      if (!node || !node.id) return;
      flat.push({
        id: node.id,
        label: node.title || node.label || '(未命名)',
        board,
        depth,
      });
      for (const child of node.children || []) walk(child, board, depth + 1);
    };
    /*
      ⚠ 顶层节点**自己**也要进清单（2026-09-29 修用户报的「文章不能归类到独立页面下」）。

      以前这里只 walk(board.children)，把顶层那两个东西漏掉了：
        · **独立页面**（`standalone: true`）本身就是顶层节点、没有父级 ——
          于是它压根不在清单里，文章怎么都勾不到它；
        · 大板块本身也是一页（`/huaya/` 那种），同理该能挂文章。
      它们的 meta 分别写「独立页面」/「大板块」，跟子版块（meta 是所属大板块名）区分开。
    */
    for (const board of data.boards || []) {
      if (!board || !board.id) continue;
      flat.push({
        id: board.id,
        label: board.title || board.label || '(未命名)',
        board: board.standalone === true ? '独立页面' : '大板块',
        depth: 0,
      });
      for (const child of board.children || []) walk(child, board.title, 0);
    }
    state.allSubs = flat;
  } catch {
    state.allSubs = [];
  }
  return state.allSubs;
}

function renderSubPicker() {
  const box = els.subsBox;
  box.textContent = '';

  if (!state.allSubs.length) {
    const s = document.createElement('span');
    s.className = 'hint';
    s.textContent = '还没有子版块。用工具栏的「子版块」按钮添加。';
    box.appendChild(s);
    return;
  }

  for (const sub of state.allSubs) {
    const wrap = document.createElement('label');
    wrap.className = 'subpick__item';

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = state.subs.includes(sub.id);
    /* 把 id 挂在 DOM 上：验收脚本要按 id 精确勾某一项（标签可能重名、也可能带缩进空格） */
    cb.dataset.subId = sub.id;
    cb.addEventListener('change', () => {
      if (cb.checked) {
        if (!state.subs.includes(sub.id)) state.subs.push(sub.id);
      } else {
        state.subs = state.subs.filter((x) => x !== sub.id);
      }
      setDirty(true);
      scheduleDraftSave();
    });

    const text = document.createElement('span');
    // 按层级缩进，让人一眼看出这个节点挂在谁下面
    text.textContent = '　'.repeat(sub.depth || 0) + sub.label;

    const meta = document.createElement('em');
    meta.textContent = sub.board;

    wrap.append(cb, text, meta);
    box.appendChild(wrap);
  }
}

/* ---------------------------------------------------------------
   排版微调

   思路：把预览站点（默认 127.0.0.1:4321）的首页 HTML 抓过来，
   塞进一个 srcdoc iframe。srcdoc 里的文档和父页面同源，
   所以父页面能直接操作 iframe 里的 DOM —— 跨域 iframe 就不行了。

   存的是「相对偏移 + 缩放倍数」，用 CSS 的 translate/scale 施加，
   它们是纯视觉变换、不参与布局，所以响应式断点照常生效。
   --------------------------------------------------------------- */

/** 预览站点地址。本地预览服务默认在 4321；服务端设了 EDITOR_PREVIEW_PORT 就跟着换。 */
const PREVIEW_PORT =
  (() => {
    const n = Number.parseInt(window.__DSH_PREVIEW_PORT__ ?? '', 10);
    return Number.isInteger(n) && n >= 1 && n <= 65535 ? n : 4321;
  })();
const PREVIEW_URL = `http://127.0.0.1:${PREVIEW_PORT}`;
/*
  黎语堂自己的管理系统（2026-10-06）。
  用户要求「不要将其接入原有的编辑器系统 应当在花娅陌质流里加一个新按钮跳转到黎语堂
  相关的编辑管理上」—— 所以顶栏那颗「黎语堂管理」**不是**一个工作面，
  它另开一个页面：tools/editor/ui/liyutang.html（只改版块和评论系统）。
  地址取 /liyutang-admin 而不是 /liyutang：后者是**站点**上那一页，名字一样容易点错。
*/
const LIYUTANG_ADMIN = '/liyutang-admin';

/**
 * 每种页面类型拿哪个真实页面来做预览。
 * 大板块页/详情页/列表页都只是「这一类」的代表 ——
 * 同一类里所有页面共用一套微调，所以拿最典型的一个当样板就行。
 *
 * 注意 board 不在这张表里：它的样板页是「第一个大板块」，由 resolveSample()
 * 现从 /api/boards 取。写死成 /yongcheng/ 的话，一旦改了板块地址
 * （比如换成 /yongshen）这里就 404，排版模式直接打不开。
 */
const LAYOUT_SAMPLES = {
  home: '/',
  post: '/posts/hello/',
  list: '/posts/',
};

/**
 * 把版块树摊平并算出每个节点的地址。
 * 规则和 utils/boards.ts 一致：id 去掉父级前缀当路径段，写了 href 就以 href 为准。
 */
function flattenBoardTree(boards) {
  const out = [];
  const walk = (node, parentId, parentUrl, depth) => {
    const seg = parentId && node.id.startsWith(`${parentId}-`)
      ? node.id.slice(parentId.length + 1)
      : node.id;
    const url = node.href || (depth === 0 ? `/${seg}` : `${parentUrl}/${seg}`);
    out.push({ id: node.id, title: node.title || '(未命名)', url, depth });
    for (const kid of node.children ?? []) walk(kid, node.id, url, depth + 1);
  };
  for (const b of boards) walk(b, null, '', 0);
  return out;
}

/** 板块页的样板页下拉：每个版块一页，得让用户自己挑要调哪一个 */
async function fillBoardSampleSelect() {
  if (!els.layoutSample) return;
  if (els.layoutSample.options.length) return;
  try {
    const res = await fetch('/api/boards');
    const data = await res.json();
    for (const n of flattenBoardTree(data.boards || [])) {
      const o = document.createElement('option');
      o.value = n.url.endsWith('/') ? n.url : `${n.url}/`;
      o.textContent = `${'　'.repeat(n.depth)}${n.title}`;
      els.layoutSample.appendChild(o);
    }
  } catch {
    /* 拿不到就退回「第一个大板块」 */
  }
}

/** 第一个大板块的地址，取一次缓存起来 */
let boardSampleUrl = null;

/**
 * 算出某一类页面该拿哪个地址当样板。
 * 大板块页要现查数据，因为地址是可以在编辑器里改的。
 */
async function resolveSample(page) {
  if (page !== 'board') return LAYOUT_SAMPLES[page] || '/';

  // 用户在「哪个板块」里挑过就用他挑的
  if (els.layoutSample && els.layoutSample.value) return els.layoutSample.value;

  if (!boardSampleUrl) {
    try {
      const res = await fetch('/api/boards');
      const data = await res.json();
      const first = (data.boards || [])[0];
      // 板块可以有显式 href，也可以按 id 推导；这里两种都兜住
      boardSampleUrl = first ? (first.href || `/${first.id}`) : '/';
    } catch {
      boardSampleUrl = '/';
    }
  }
  return boardSampleUrl.endsWith('/') ? boardSampleUrl : `${boardSampleUrl}/`;
}

let layoutPage = 'home';

/**
 * 注入进 iframe 的编辑脚本。
 *
 * 三件事：
 *   1. 选中：点谁选谁（最里面那个 [data-edit]）
 *   2. 拖动 / 缩放：拖本体平移（存成相对自身尺寸的百分比），
 *      拖右下角的小方块**自由改变宽高**（存成像素）——类似 PS 的自由变换，
 *      而且缩放时左上角不动
 *   3. 给外面的数字面板提供读写：中心点坐标（页面坐标 px）、宽高、缩放
 *
 * 为什么位置存百分比、尺寸存像素：
 *   位置用百分比 → 和屏幕宽度无关，手机上仍按原版式排，不会跑到屏幕外；
 *   尺寸用像素 → 用户说的是「改成 300 像素宽」，像素最直观，
 *   而且不像 scale 那样把里面的字也一起缩小（字会糊）。
 */
const LAYOUT_SCRIPT = [
  '(function () {',
  '  var state = window.__layoutState = {};',
  '  var sel = null;',
  '  var nodes = [].slice.call(document.querySelectorAll("[data-edit]"));',
  '',
  '  function elOf(key) {',
  '    return nodes.filter(function (n) { return n.dataset.edit === key; })[0] || null;',
  '  }',
  '',
  '  function apply(el) {',
  '    var v = state[el.dataset.edit];',
  '    if (v.dx) el.style.setProperty("--dx", v.dx + "%"); else el.style.removeProperty("--dx");',
  '    if (v.dy) el.style.setProperty("--dy", v.dy + "%"); else el.style.removeProperty("--dy");',
  '    el.style.setProperty("--s", v.s || 1);',
  '    // 宽高同时写成 --w 和真正的 width： --w 给构建产物用（那边是 width:var(--w) !important），',
  '    // 内联 width 保证编辑期立刻看得到、而且压得住数据里 cardW/cardH 那份内联尺寸',
  '    if (v.w) { el.style.setProperty("--w", v.w + "px"); el.style.width = v.w + "px"; }',
  '    else { el.style.removeProperty("--w"); el.style.removeProperty("width"); }',
  '    if (v.h) { el.style.setProperty("--h", v.h + "px"); el.style.height = v.h + "px"; }',
  '    else { el.style.removeProperty("--h"); el.style.removeProperty("height"); }',
  '  }',
  '',
  '  // 初始值：先读构建时写进内联样式的，没有就取默认',
  '  nodes.forEach(function (el) {',
  '    var cs = el.style;',
  '    state[el.dataset.edit] = {',
  '      dx: parseFloat(cs.getPropertyValue("--dx")) || 0,',
  '      dy: parseFloat(cs.getPropertyValue("--dy")) || 0,',
  '      s: parseFloat(cs.getPropertyValue("--s")) || 1,',
  '      w: parseFloat(cs.getPropertyValue("--w")) || 0,',
  '      h: parseFloat(cs.getPropertyValue("--h")) || 0',
  '    };',
  '    // 编辑期关掉过渡，不然拖动会拖泥带水',
  '    el.style.transition = "none";',
  '    el.style.outline = "1px dashed rgba(255,80,170,.75)";',
  '    el.style.outlineOffset = "2px";',
  '    el.style.cursor = "move";',
  '    // 蒸汽波背景那一层是 pointer-events:none（不能让背景挡住正文的点击），',
  '    // 但那样一来里面的落日、塔吊在排版模式里也点不中。编辑期临时放开。',
  '    el.style.pointerEvents = "auto";',
  '  });',
  '',
  '  function select(el) {',
  '    if (sel && sel !== el) sel.style.outlineColor = "rgba(255,80,170,.75)";',
  '    sel = el;',
  '    el.style.outlineColor = "#5ff0ff";',
  '    window.parent.postMessage({ type: "layout-pick", key: el.dataset.edit }, "*");',
  '  }',
  '',
  '  /*',
  '    量一个元素现在的状态。',
  '    注意 rect 是**已经带了 translate/scale** 的视觉盒子，所以要反推出布局位置：',
  '    scale 是绕中心缩放的（中心不动），translate 的百分比是相对布局尺寸的，',
  '    所以 布局尺寸 = 视觉尺寸 / s，视觉中心 - 位移 = 布局中心。',
  '  */',
  '  function metrics(el) {',
  '    var v = state[el.dataset.edit];',
  '    var r = el.getBoundingClientRect();',
  '    var s = v.s || 1;',
  '    var layW = r.width / s;',
  '    var layH = r.height / s;',
  '    return {',
  '      v: v, s: s, layW: layW, layH: layH,',
  '      visualW: r.width, visualH: r.height,',
  '      pageX: r.left + r.width / 2 + window.scrollX,',
  '      pageY: r.top + r.height / 2 + window.scrollY',
  '    };',
  '  }',
  '',
  '  function notify() {',
  '    window.parent.postMessage({ type: "layout-change", state: state }, "*");',
  '    if (sel) window.parent.postMessage({ type: "layout-metrics", key: sel.dataset.edit, m: publicMetrics(sel) }, "*");',
  '  }',
  '',
  '  function publicMetrics(el) {',
  '    var m = metrics(el);',
  '    return {',
  '      x: Math.round(m.pageX), y: Math.round(m.pageY),',
  '      w: Math.round(m.visualW), h: Math.round(m.visualH),',
  '      s: Math.round(m.s * 100) / 100',
  '    };',
  '  }',
  '',
  '  /* 让元素保持左上角不动地改成指定像素尺寸 */',
  '  function resizeFrom(el, w, h) {',
  '    var before = el.getBoundingClientRect();',
  '    var v = state[el.dataset.edit];',
  '    v.w = Math.round(Math.max(20, w));',
  '    v.h = Math.round(Math.max(16, h));',
  '    apply(el);',
  '    var after = el.getBoundingClientRect();',
  '    var m = metrics(el);',
  '    // 左上角被挪动了多少，就用位移补回去',
  '    v.dx = (v.dx || 0) + (before.left - after.left) / Math.max(1, m.layW) * 100;',
  '    v.dy = (v.dy || 0) + (before.top - after.top) / Math.max(1, m.layH) * 100;',
  '    v.dx = Math.round(v.dx * 10) / 10;',
  '    v.dy = Math.round(v.dy * 10) / 10;',
  '    apply(el);',
  '  }',
  '',
  '  function handle() {',
  '    var h = document.createElement("div");',
  '    h.style.cssText = "position:fixed;width:16px;height:16px;right:0;bottom:0;"',
  '      + "background:#5ff0ff;border:2px solid #06131a;border-radius:3px;"',
  '      + "cursor:nwse-resize;z-index:2147483647;display:none";',
  '    h.title = "拖这里自由改宽高（左上角不动）";',
  '    document.body.appendChild(h);',
  '    return h;',
  '  }',
  '  var grip = handle();',
  '',
  '  function placeGrip() {',
  '    if (!sel) { grip.style.display = "none"; return; }',
  '    var r = sel.getBoundingClientRect();',
  '    grip.style.display = "block";',
  '    grip.style.left = (r.right - 10) + "px";',
  '    grip.style.top = (r.bottom - 10) + "px";',
  '    grip.style.right = "auto";',
  '    grip.style.bottom = "auto";',
  '  }',
  '',
  '  var drag = null;',
  '',
  '  document.addEventListener("mousedown", function (e) {',
  '    if (e.target === grip) {',
  '      var r0 = sel.getBoundingClientRect();',
  '      drag = { mode: "resize", el: sel, x: e.clientX, y: e.clientY, w0: r0.width, h0: r0.height };',
  '      e.preventDefault();',
  '      return;',
  '    }',
  '    var el = e.target.closest ? e.target.closest("[data-edit]") : null;',
  '    if (!el) return;',
  '    select(el);',
  '    var v = state[el.dataset.edit];',
  '    var r = el.getBoundingClientRect();',
  '    drag = { mode: "move", el: el, x: e.clientX, y: e.clientY, dx0: v.dx || 0, dy0: v.dy || 0,',
  '             w: r.width, h: r.height };',
  '    window.parent.postMessage({ type: "layout-metrics", key: el.dataset.edit, m: publicMetrics(el) }, "*");',
  '    e.preventDefault();',
  '  });',
  '',
  '  document.addEventListener("mousemove", function (e) {',
  '    if (!drag) return;',
  '    if (drag.mode === "move") {',
  '      var v = state[drag.el.dataset.edit];',
  '      // 换算成「相对自身尺寸的百分比」，这样存下来的值和屏幕宽度无关',
  '      v.dx = Math.round((drag.dx0 + (e.clientX - drag.x) / drag.w * 100) * 10) / 10;',
  '      v.dy = Math.round((drag.dy0 + (e.clientY - drag.y) / drag.h * 100) * 10) / 10;',
  '      apply(drag.el);',
  '    } else {',
  '      // 自由变换：往右往下拖就变大，宽高各自独立',
  '      resizeFrom(drag.el, drag.w0 + (e.clientX - drag.x), drag.h0 + (e.clientY - drag.y));',
  '    }',
  '    placeGrip();',
  '    notify();',
  '  });',
  '',
  '  document.addEventListener("mouseup", function () { drag = null; });',
  '  window.addEventListener("resize", placeGrip);',
  '',
  '  window.__layoutApi = {',
  '    state: state,',
  '    metrics: function (key) { var el = elOf(key); return el ? publicMetrics(el) : null; },',
  '    applyKey: function (key, v) {',
  '      state[key] = { dx: v.dx || 0, dy: v.dy || 0, s: v.s || 1, w: v.w || 0, h: v.h || 0 };',
  '      var el = elOf(key);',
  '      if (el) apply(el);',
  '      placeGrip();',
  '      notify();',
  '    },',
  '    /* 把中心点挪到页面坐标 (x, y)：算差值再补到百分比位移上 */',
  '    setCenter: function (key, x, y) {',
  '      var el = elOf(key);',
  '      if (!el) return;',
  '      var m = metrics(el);',
  '      var v = state[key];',
  '      v.dx = Math.round(((v.dx || 0) + (x - m.pageX) / Math.max(1, m.layW) * 100) * 10) / 10;',
  '      v.dy = Math.round(((v.dy || 0) + (y - m.pageY) / Math.max(1, m.layH) * 100) * 10) / 10;',
  '      apply(el);',
  '      placeGrip();',
  '      notify();',
  '    },',
  '    setSize: function (key, w, h) {',
  '      var el = elOf(key);',
  '      if (!el) return;',
  '      resizeFrom(el, w, h);',
  '      placeGrip();',
  '      notify();',
  '    },',
  '    setScale: function (key, s) {',
  '      var el = elOf(key);',
  '      if (!el) return;',
  '      state[key].s = Math.min(5, Math.max(0.2, s));',
  '      apply(el);',
  '      placeGrip();',
  '      notify();',
  '    },',
  '    reset: function (key) {',
  '      state[key] = { dx: 0, dy: 0, s: 1, w: 0, h: 0 };',
  '      var el = elOf(key);',
  '      if (el) apply(el);',
  '      placeGrip();',
  '      notify();',
  '    },',
  '    resetAll: function () { nodes.forEach(function (n) { window.__layoutApi.reset(n.dataset.edit); }); },',
  '    pick: function (key) {',
  '      var el = elOf(key);',
  '      if (el) { select(el); placeGrip(); }',
  '    }',
  '  };',
  '  window.parent.postMessage({ type: "layout-ready" }, "*");',
  '})();',
].join('\n');

let layoutState = null;
/** iframe 里当前选中的元素 key，重置按钮要用 */
let layoutPicked = null;
/** 数字面板是不是正在被用户输入（输入过程中别用拖动值覆盖他） */
let layoutNumTyping = false;

/** 当前选中元素的实际数字：中心点 / 宽高 / 缩放 */
function layoutMetrics(key) {
  const win = els.layoutFrame.contentWindow;
  if (!win || !win.__layoutApi || !key) return null;
  try {
    return win.__layoutApi.metrics(key);
  } catch {
    return null;
  }
}

/** 把数字回填到输入框（用户正在打字时不动他的框） */
function fillLayoutNumbers(key) {
  const m = layoutMetrics(key);
  if (!m) {
    els.layoutNum.hidden = true;
    return;
  }
  els.layoutNum.hidden = false;
  const set = (el, v) => {
    if (document.activeElement === el || layoutNumTyping) return;
    el.value = v;
  };
  set(els.lnX, m.x);
  set(els.lnY, m.y);
  set(els.lnW, m.w);
  set(els.lnH, m.h);
  set(els.lnS, m.s);
}

/** 数字面板 → iframe */
function bindLayoutNumbers() {
  const call = (fn, ...args) => {
    const win = els.layoutFrame.contentWindow;
    if (!win || !win.__layoutApi || !layoutPicked) return;
    win.__layoutApi[fn](layoutPicked, ...args);
    fillLayoutNumbers(layoutPicked);
  };
  const num = (el) => {
    const n = Number(el.value);
    return Number.isFinite(n) && el.value !== '' ? n : null;
  };

  // 一边打字一边应用，改完不用回车
  for (const el of [els.lnX, els.lnY]) {
    el.addEventListener('input', () => {
      layoutNumTyping = true;
      const x = num(els.lnX);
      const y = num(els.lnY);
      if (x !== null && y !== null) call('setCenter', x, y);
      layoutNumTyping = false;
    });
  }
  for (const el of [els.lnW, els.lnH]) {
    el.addEventListener('input', () => {
      layoutNumTyping = true;
      const w = num(els.lnW) ?? layoutMetrics(layoutPicked)?.w ?? 100;
      const h = num(els.lnH) ?? layoutMetrics(layoutPicked)?.h ?? 60;
      call('setSize', w, h);
      layoutNumTyping = false;
    });
  }
  els.lnS.addEventListener('input', () => {
    layoutNumTyping = true;
    const s = num(els.lnS);
    if (s !== null) call('setScale', s);
    layoutNumTyping = false;
  });
}

async function openLayoutModal() {
  markWorkspaceActive('layout');
  els.layoutModal.hidden = false;
  /*
    每次打开都重新载一页会很稳，但**等于把拖动结果全扔了**。
    所以载过一次就一直用着：iframe 只是被藏起来，没被销毁，
    草稿由 layoutDrafts 记着（见 loadLayoutPage / closeLayoutModal）。
  */
  if (layoutLoadedPage === layoutPage) return;
  await loadLayoutPage(layoutPage);
}

/**
 * 每个页面类型在 iframe 里改过、还没保存的排版草稿。
 *
 * 排版的改动只活在 iframe 里，而换页、关面板都会把 iframe 重新载一次；
 * 不先收一把，用户拖了半天的位置一关面板就没了。
 */
const layoutDrafts = new Map();
/** iframe 里现在载着的是哪一类页面（没载就是 null） */
let layoutLoadedPage = null;

/** 把 iframe 里现在的排版结果收进草稿 */
function stashLayoutDraft() {
  if (!layoutLoadedPage) return;
  const win = els.layoutFrame.contentWindow;
  if (!win || !win.__layoutApi) return;
  try {
    layoutDrafts.set(layoutLoadedPage, JSON.parse(JSON.stringify(win.__layoutApi.state)));
  } catch {
    /* iframe 已经走了 / 读不到：收不到就算了，别把整件事弄挂 */
  }
}

/** 把某个页面类型的样板页载进 iframe */
async function loadLayoutPage(page) {
  // 换页之前先把上一页的改动收起来，不然换过去就找不回来了
  stashLayoutDraft();
  layoutPage = page;
  els.layoutPage.value = page;
  els.layoutPick.textContent = '正在载入页面…';
  els.layoutPick.style.color = '';

  // 大板块页有很多个（每层版块一页），让用户挑一个当样板；其它类型没得挑
  if (page === 'board') {
    await fillBoardSampleSelect();
    if (els.layoutSampleWrap) els.layoutSampleWrap.hidden = false;
  } else if (els.layoutSampleWrap) {
    els.layoutSampleWrap.hidden = true;
  }

  const sample = await resolveSample(page);

  try {
    const [pageRes, layRes] = await Promise.all([
      // 走服务端代理，不直接 fetch 4321 —— 那是跨源，会被 CORS 挡掉
      fetch(`/api/preview?path=${encodeURIComponent(sample)}`, { cache: 'no-store' }),
      fetch('/api/layout'),
    ]);
    if (!pageRes.ok) {
      const detail = await pageRes.text().catch(() => '');
      let msg = `HTTP ${pageRes.status}`;
      try {
        msg = JSON.parse(detail).error || msg;
      } catch {
        /* 不是 JSON 就用状态码 */
      }
      throw new Error(msg);
    }
    if (!layRes.ok) throw new Error(`读取排版数据失败 HTTP ${layRes.status}`);

    layoutState = await layRes.json();
    layoutPicked = null;

    let html = await pageRes.text();
    // 让页面里的相对路径都指向预览服务（iframe 本身是 srcdoc，没有自己的地址）
    html = html.replace(/<head([^>]*)>/i, `<head$1><base href="${PREVIEW_URL}${sample}">`);
    html = html.replace(/<\/body>/i, `<script>${LAYOUT_SCRIPT}<\/script></body>`);

    els.layoutFrame.srcdoc = html;
    layoutLoadedPage = page; // layout-ready 回来时要按这一页的草稿还原
    els.layoutPick.textContent = '点一个元素选中它';
  } catch (err) {
    layoutLoadedPage = null;
    els.layoutPick.textContent = `载入失败：${err.message}`;
    els.layoutPick.style.color = 'var(--danger, #b4443a)';
  }
}

/** 把构建时写进页面里的初始值和编辑器里存的值合并 */
function mergeLayout(iframeState) {
  if (!layoutState || !layoutState.home) return iframeState;
  const merged = {};
  for (const [key, v] of Object.entries(iframeState)) {
    const saved = layoutState.home[key];
    // w / h 也要带上：漏了的话「改过像素宽高」的元素一进来就被还原成自动尺寸
    merged[key] = saved
      ? { dx: saved.dx || 0, dy: saved.dy || 0, s: saved.s || 1, w: saved.w || 0, h: saved.h || 0 }
      : v;
  }
  return merged;
}

async function saveLayout() {
  const win = els.layoutFrame.contentWindow;
  if (!win || !win.__layoutApi) {
    toast('页面还没载入好', true);
    return;
  }
  try {
    const res = await fetch('/api/layout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // 只提交当前这一类页面；服务端会合并，别的页面不受影响
      body: JSON.stringify({ pages: { [layoutPage]: win.__layoutApi.state } }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
    layoutState = data;
    closeLayoutModal();
    // 存进去的草稿就算用完了：再打开时该显示盘上的值
    layoutDrafts.delete(layoutPage);
    toast('排版已保存，重新构建后生效');
  } catch (err) {
    toast(`保存失败：${err.message}`, true);
  }
}

function closeLayoutModal() {
  // 先收草稿再拆 iframe —— 反过来就什么都收不到了
  stashLayoutDraft();
  els.layoutModal.hidden = true;
  els.layoutFrame.srcdoc = '';
  layoutLoadedPage = null;
  layoutPicked = null;
  if (els.layoutNum) els.layoutNum.hidden = true;
}

/* ---------------------------------------------------------------
   拉远端（2026-10-05）

   站点的内容不止一个人在改：另一位会推文章，接入的机器人也会定时往里写稿。
   以前只有启动器管这件事（开工前自动同步、发布会先拉再推），**编辑器开着的时候
   没办法当场拉** —— 只能关掉编辑器回启动器点一圈。现在右上角有个按钮：

     · 角标上的数字来自「本地记录」（/api/git/status 不联网，很便宜），
       编辑器启动时也在后台 fetch 过一次，所以它反映的是上一次看到的情况；
     · 点一下才真去联网 fetch + 拉取，结果照实说（已经最新 / 拉了 N 个 /
       你自己的提交被接到远端后面 / 你本地改过的那几份挡住了 / 正在一个没做完的 merge 里）；
     · 本地没有自己的提交时**只做快进**（不产生合并提交）。本地还有没发布的提交时，
       会把它们**接到**远端后面（rebase）—— 撞在同一份数据的不同字段就按 JSON 结构自动合。
       ⚠ 2026-10-13 之前这一步是"直接不拉"（只回一句"你本地还有 M 个没发布"），
       协作者就此卡住 —— 群里反馈的「update 还是需要手动处理冲突」就是这一句死胡同。
       ⚠ 这条路**只拉不推**：你自己的那几笔仍然算"还没发布的"，要不要推由「发布上线」决定。
   --------------------------------------------------------------- */

async function refreshPullBadge() {
  try {
    const st = await apiGet('/api/git/status');
    state.git = st && typeof st === 'object' ? st : null;
  } catch {
    // 接口挂了（或者根本没 git）就当没有远端信息 —— 按钮照旧能点，点的时候会说清
    state.git = null;
  }
  renderPullButton();
  /* 「发布上线 (N)」那个角标的数字也在 state.git 里（未发布的文件清单），顺手一起画 */
  paintCollabBadges();
}

function renderPullButton() {
  if (state.pulling) return;
  const behind = Number(state.git?.behind || 0);
  const hasRemote = Boolean(state.git?.remote);
  /*
    角标上的数字来自「最近一次探远端」。探失败时（代理没开、断网）不能再假装
    它是最新的 —— 灰色提示一下，点的时候会重新探。
  */
  const probe = state.git?.lastFetch ?? null;
  const stale = hasRemote && probe && probe.ok === false;

  const ahead = Number(state.git?.ahead || 0);
  els.btnPull.textContent = behind > 0 ? `拉远端 (${behind})` : '拉远端';
  els.btnPull.classList.toggle('is-behind', behind > 0);
  els.btnPull.classList.toggle('is-stale', Boolean(stale));
  els.btnPull.title = !hasRemote
    ? '这个仓库还没连到 GitHub（没有 origin）—— 先在启动器里做一次「首次设置」'
    : stale
      ? '最近一次探远端没成功（代理和直连都不通），这个数字可能不是最新的。点一下会再探一次。'
      : behind > 0
        ? `远端有 ${behind} 个提交还没拉（另一位或者机器人推上来的）。点一下拉下来。`
          + (ahead > 0
            ? `你自己还有 ${ahead} 个没发布的：会先把你自己的接到远端后面（rebase），不会帮你推出去。`
            : '')
        : '把远端（另一位 / 机器人）的新内容拉到本机'
          + (ahead > 0 ? `（你本地有 ${ahead} 个没发布的，需要时会把它们接到远端后面）` : '');
}

async function doPullRemote() {
  if (state.pulling) return;
  state.pulling = true;
  els.btnPull.disabled = true;
  els.btnPull.textContent = '拉取中…';
  try {
    const r = await apiPost('/api/git/pull', {});
    const code = String(r?.code || '');
    if (code === 'ok') {
      if (Number(r.pulled) > 0) {
        /*
          拉下来的东西里**可能就有编辑器自己的新代码**（它住在 tools/ 里）——
          刚拉完那一刻提醒"要重启"最有效：界面文件刷新页面就是新的，
          服务端那几份（server.mjs / tools/git/*）必须重启进程才生效。
        */
        const tail = r.editor?.stale
          ? '；里面还有**编辑器自己的新代码** —— 关掉这个窗口、重新双击 一起写.cmd 才生效（界面刷新一下就是新的）'
          : '';
        if (r.editor?.stale) state.editorStaleTold = true;
        toast(r.direct
          ? `已拉取 ${r.pulled} 个提交（代理没通，自动走的直连）${tail}`
          : `已拉取 ${r.pulled} 个提交 —— 别人的新内容已经在本机了${tail}`);
        // 拉进来的可能就是新文章 / 改过的文章，列表要跟着刷新
        await refreshList(state.type);
      } else {
        toast('远端没有新东西，本地已经是最新的');
      }
    } else {
      /*
        需要读细节的几种（哪几个文件挡住了、你还有没发布的提交）走弹窗 ——
        小提示条一闪就没了，装不下这些，也不该让人猜。
      */
      alert(r?.message || r?.error || '这次没能拉取，看看编辑器那个窗口的日志。');
      if (code === 'blocked') toast('这次一个字节都没拉，你本地的改动完好', true);
      else if (code === 'offline') toast('连不上 GitHub（代理和直连都不通）', true);
      else toast('没能拉取，原因见刚才那个弹窗', true);
    }
  } catch (err) {
    toast(`拉取失败：${err.message}`, true);
  } finally {
    state.pulling = false;
    els.btnPull.disabled = false;
    await refreshPullBadge();
  }
}

/* ---------------------------------------------------------------
   远端是不是有新东西 —— 自己去看，别等人来点（2026-10-06 加）

   从前只有「页面加载」和「切回窗口」会读一次，而且读的是**本地记录**、不联网 ——
   于是机器人刚推上来的日记，网站上都能看见了，编辑器这边一点动静都没有，
   右上角那个按钮也不亮。现在：
     · 页面在前台时每 60 秒读一次本地状态（便宜，不联网）；
     · 每次切回这个标签页，让服务端去探一次远端（子进程里跑，不挡界面），
       一两秒后再回头读 —— 数字一到就亮起来。
   --------------------------------------------------------------- */

const REMOTE_POLL_MS = 60 * 1000;
let remotePollTimer = null;

/** 请服务端现在探一次远端，然后回头看两次（探针一般 1~3 秒回来） */
async function pokeRemote() {
  try {
    await apiPost('/api/git/fetch', {});
  } catch {
    return;   // 服务没起来 / 老版本接口不在：静默算了，按钮本身照旧能点
  }
  setTimeout(() => { void refreshPullBadge(); }, 2500);
  setTimeout(() => { void refreshPullBadge(); }, 7000);
}

function startRemotePolling() {
  if (remotePollTimer) return;
  remotePollTimer = setInterval(() => {
    if (document.visibilityState === 'visible') void refreshPullBadge();
  }, REMOTE_POLL_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void pokeRemote();
  });
  window.addEventListener('focus', () => { void pokeRemote(); });
}

/* ---------------------------------------------------------------
   保存 / 删除
   --------------------------------------------------------------- */

async function save() {
  if (state.saving) return;
  if (!state.current) startNew({ focus: false });

  const fm = collectForm();
  if (!fm.title) {
    toast('标题不能为空', true);
    els.title.focus();
    return;
  }
  if (!fm.date) {
    toast('请选择日期', true);
    els.date.focus();
    return;
  }

  const body = els.body.value;
  const previousFile = state.current.file;
  state.saving = true;
  els.btnSave.disabled = true;

  try {
    let res;
    const withRev = { type: state.type, file: previousFile || '', frontmatter: fm, body, rev: state.current?.rev || '' };
    try {
      res = await apiPost('/api/save', withRev);
    } catch (err) {
      if (err.status === 409 && err.data && err.data.suggested) {
        const okGo = confirm(`${err.message}\n\n是否改用文件名「${err.data.suggested}」保存？`);
        if (!okGo) {
          toast('已取消保存', true);
          return;
        }
        res = await apiPost('/api/save', {
          type: state.type,
          file: err.data.suggested,
          frontmatter: fm,
          body,
        });
      } else if (err.status === 409 && err.data && err.data.stale) {
        /*
          「别覆盖别人」的第二次确认（2026-10-05）。
          服务端说磁盘上这一份在别处被改过了（机器人 / 另一台电脑 / 另一位推上来的）。
          默认**不覆盖**：取消就把你屏幕上的内容留在编辑器里，什么都没丢。
          真要覆盖得再点一次确定 —— 那才会把对方的改动盖掉。
        */
        const overwrite = confirm(
          `${err.message}。\n\n` +
            '· 点「确定」= 用你现在看到的这一份覆盖磁盘上的（**会把对方刚写的内容盖掉**）\n' +
            '· 点「取消」= 先不保存（你写的还在编辑器里，什么都没丢）'
        );
        if (!overwrite) {
          toast('已取消保存：磁盘上的是别人的版本，你写的内容还在编辑器里', true);
          return;
        }
        const sure = confirm('真的要覆盖吗？对方的改动一旦被盖掉，只能靠发布记录找回。');
        if (!sure) {
          toast('已取消保存', true);
          return;
        }
        res = await apiPost('/api/save', { ...withRev, force: true });
      } else {
        throw err;
      }
    }

    state.current.file = res.file;
    state.current.frontmatter = fm;
    state.current.body = body;
    state.current.rev = res.rev || '';
    clearDraft(state.type, previousFile);
    clearDraft(state.type, res.file);
    setDirty(false);
    renderFilename();
    updateDocTitle();
    els.editMeta.textContent = '';
    toast(`已保存 ${res.file}`);
    await refreshList(state.type);
  } catch (err) {
    toast(`保存失败：${err.message}`, true);
  } finally {
    state.saving = false;
    els.btnSave.disabled = false;
  }
}

async function deleteItem(item) {
  const name = item.title || item.file;
  if (!confirm(`确定删除《${name}》吗？\n文件：${item.file}\n删除后无法撤销。`)) return;
  try {
    await apiPost('/api/delete', { type: state.type, file: item.file });
  } catch (err) {
    toast(`删除失败：${err.message}`, true);
    return;
  }
  clearDraft(state.type, item.file);
  toast(`已删除 ${item.file}`);

  const wasCurrent = state.current && state.current.file === item.file;
  await refreshList(state.type);
  if (wasCurrent) {
    state.current = null;
    setDirty(false);
    const remaining = state.items[state.type] || [];
    if (remaining.length) await openItem(remaining[0].file, { askRestore: false });
    else startNew({ focus: false });
  }
}

/* ---------------------------------------------------------------
   类型切换
   --------------------------------------------------------------- */

async function switchType(type) {
  if (!TYPE_LABEL[type] || type === state.type) return;
  if (state.dirty) {
    writeDraft();
    if (!confirm(`「${TYPE_LABEL[state.type]}」这边还有未保存的修改（已暂存为草稿）。确定要切换到${TYPE_LABEL[type]}吗？`)) {
      return;
    }
  }

  state.type = type;
  document.body.dataset.type = type;
  for (const tab of Array.from(els.typeTabs.querySelectorAll('.tab'))) {
    tab.classList.toggle('is-active', tab.dataset.type === type);
  }
  // 草稿已经落到 localStorage，这里清掉脏标记，免得 openItem 再问一次
  setDirty(false);

  await refreshList(type);

  const items = state.items[type] || [];
  if (items.length) await openItem(items[0].file, { askRestore: true });
  else startNew({ focus: false });
}

/* ---------------------------------------------------------------
   音乐 / 歌单

   曲库和每个页面的歌单都在 src/data/music.json 里，页面 key 由服务端
   按站点那套规则算好（和 src/utils/music.ts 完全一致）。

   打开面板时 GET 一次，之后改标题、换顺序、选第一首、移出歌单都只动
   内存里的草稿；点「保存并重新构建」才整份写回并跑一次构建。
   只有「上传」和「从曲库删除」是当场落盘的动作（服务端那边做，
   故意不每次构建 —— 连着传十首不用等十次构建）。
   --------------------------------------------------------------- */

/** 草稿：{ tracks: [...], pages: { key: { first, list } } } */
let musicDraft = null;
/** 服务端算好的全站页面清单 */
let musicPagesList = [];
/** 单首音频上限（服务端给的，界面上报错时用） */
let musicLimits = { maxBytes: 40 * 1024 * 1024 };
/** 当前选中的页面 key */
let musicKey = '*';
/** 左栏筛选词 */
let musicSearch = '';
/** 曲库区是不是展开的 */
let musicLibOpen = false;
/** 有没保存的改动 */
let musicDirty = false;

/** 左栏分组，顺序就是显示顺序 */
const MUSIC_GROUPS = [
  { id: 'all', label: '通用' },
  { id: 'home', label: '首页' },
  { id: 'list', label: '列表页' },
  { id: 'board', label: '板块页' },
  /* 冰室冰山 / 冰室精华 / 关于我 / 记忆更新… 这些「其它页面」（2026-09-22 加） */
  { id: 'page', label: '其它页面' },
  { id: 'posts', label: '文章' },
  { id: 'notes', label: '手记' },
];

/** 一个页面归到哪一组：文章和手记都是 entry，但清单里分开放好找 */
function musicGroupOf(page) {
  if (page.kind === 'entry') return page.key.startsWith('entry:notes:') ? 'notes' : 'posts';
  return page.kind;
}

function musicPageOf(key) {
  return musicPagesList.find((p) => p.key === key) ?? null;
}

function musicTrackById(id) {
  return (musicDraft?.tracks ?? []).find((t) => t.id === id) ?? null;
}

/** 草稿里这一页的条目；create=true 时没有就建一个 */
function musicEntry(key, create = false) {
  if (!musicDraft) return null;
  let page = musicDraft.pages[key];
  if (!page || typeof page !== 'object') {
    if (!create) return null;
    page = { first: null, list: [] };
    musicDraft.pages[key] = page;
  }
  if (!Array.isArray(page.list)) page.list = [];
  if (page.first === undefined) page.first = null;
  return page;
}

/** 这一页草稿里有几首（first 不在 list 里也算一首 —— 站点会把它补进去） */
function musicCountOf(key) {
  const page = musicDraft?.pages?.[key];
  if (!page || typeof page !== 'object') return 0;
  const list = Array.isArray(page.list) ? page.list.filter((id) => musicTrackById(id)) : [];
  const first = page.first && musicTrackById(page.first) ? page.first : null;
  return list.length + (first && !list.includes(first) ? 1 : 0);
}

function setMusicStatus(text, isError = false) {
  els.musicStatus.textContent = text || '';
  els.musicStatus.classList.toggle('is-error', Boolean(isError));
}

function markMusicDirty() {
  musicDirty = true;
  const page = musicPageOf(musicKey);
  setMusicStatus(`「${page?.label ?? musicKey}」有没保存的改动 —— 点右下角「保存并重新构建」才会进网站`);
}

/** 把服务端返回的 music 收进草稿 */
function adoptMusic(music) {
  musicDraft = {
    tracks: Array.isArray(music?.tracks) ? music.tracks : [],
    pages: music && typeof music.pages === 'object' && music.pages ? music.pages : {},
  };
  musicDirty = false;
}

async function loadMusic() {
  const data = await apiGet('/api/music');
  adoptMusic(data?.music);
  if (Array.isArray(data?.pages)) musicPagesList = data.pages;
  const max = Number(data?.limits?.maxBytes);
  if (Number.isFinite(max) && max > 0) musicLimits = { maxBytes: max };
  // 选中的页面在清单里没了（版块被删了之类）就退回通用歌单
  if (!musicPagesList.some((p) => p.key === musicKey)) {
    musicKey = musicPagesList.length ? musicPagesList[0].key : '*';
  }
}

async function openMusicModal() {
  markWorkspaceActive('music');
  els.musicModal.hidden = false;
  els.musicLog.hidden = true;
  els.musicLog.textContent = '';
  els.musicPages.textContent = '';
  els.musicTrackList.textContent = '';
  els.musicLib.textContent = '';
  setMusicStatus('正在读取歌单…');
  try {
    /*
      已经有草稿就不重新拉一次：重拉会把「排好的顺序、选好的第一首」
      全按盘上的旧值覆盖掉 —— 切面板不该丢改动。想放弃改动就刷新页面。
    */
    if (!musicDraft) await loadMusic();
    els.musicSearch.value = musicSearch;
    renderMusic();
    setMusicStatus(
      musicDirty
        ? '有没保存的改动 —— 点右下角「保存并重新构建」才会进网站'
        : `已读取：曲库 ${musicDraft.tracks.length} 首，单首上限 ${Math.round(musicLimits.maxBytes / 1024 / 1024)}MB`
    );
  } catch (err) {
    setMusicStatus(`读取失败：${err.message}`, true);
    toast(`读取歌单失败：${err.message}`, true);
  }
}

function closeMusicModal() {
  els.musicModal.hidden = true;
  try {
    els.musicPlayer.pause();
  } catch {
    /* 没在播就无所谓 */
  }
}

function renderMusic() {
  renderMusicPages();
  renderMusicTracks();
}

/* ---------- 左栏：页面清单（按 kind 分组 + 筛选） ---------- */

function renderMusicPages() {
  const box = els.musicPages;
  box.textContent = '';

  const kw = musicSearch.trim().toLowerCase();
  const shown = kw
    ? musicPagesList.filter(
        (p) => (p.label || '').toLowerCase().includes(kw) || p.key.toLowerCase().includes(kw)
      )
    : musicPagesList;

  if (!shown.length) {
    const li = document.createElement('li');
    li.className = 'pw-tree__empty';
    li.textContent = musicPagesList.length ? '没有匹配的页面' : '没拿到页面清单';
    box.appendChild(li);
    return;
  }

  for (const group of MUSIC_GROUPS) {
    const items = shown.filter((p) => musicGroupOf(p) === group.id);
    if (!items.length) continue;

    const head = document.createElement('li');
    head.className = 'music__group';
    head.textContent = `${group.label}（${items.length}）`;
    box.appendChild(head);

    for (const page of items) {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'music__page';
      if (page.key === musicKey) btn.classList.add('is-active');

      const text = document.createElement('span');
      text.className = 'music__page-text';
      const name = document.createElement('span');
      name.className = 'music__page-name';
      name.textContent = page.label || page.key;
      const key = document.createElement('em');
      key.className = 'music__page-key';
      key.textContent = page.href ? `${page.key} · ${page.href}` : page.key;
      key.title = key.textContent;
      text.append(name, key);

      const n = musicCountOf(page.key);
      const badge = document.createElement('span');
      badge.className = 'music__badge';
      if (n) badge.classList.add('is-on');
      badge.textContent = n ? String(n) : '—';
      badge.title = n ? `这一页有 ${n} 首` : '这一页还没有歌';

      btn.append(text, badge);
      btn.addEventListener('click', () => {
        musicKey = page.key;
        renderMusic();
      });
      li.appendChild(btn);
      box.appendChild(li);
    }
  }
}

/* ---------- 右栏：选中页面的歌单 ---------- */

function renderMusicTracks() {
  const box = els.musicTrackList;
  box.textContent = '';

  const page = musicPageOf(musicKey);
  els.musicCurrent.textContent = page ? `${page.label}（${musicKey}）` : musicKey;
  els.musicCurrent.title = page?.href ? `${musicKey} · ${page.href}` : musicKey;

  if (!page) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = '没拿到页面清单，重新打开面板试试。';
    box.appendChild(p);
    renderMusicLibrary();
    return;
  }

  const entry = musicEntry(musicKey, false);
  const ids = entry ? entry.list.filter((id) => musicTrackById(id)) : [];
  const firstId = entry?.first && musicTrackById(entry.first) ? entry.first : null;

  const head = document.createElement('div');
  head.className = 'music__secthead';
  head.textContent = ids.length ? `这一页的歌单（${ids.length} 首，播放时随机轮播）` : '这一页还没有歌';
  box.appendChild(head);

  if (!ids.length) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = '点右上角「上传音乐」，或者从下面的曲库里「加入本页歌单」。';
    box.appendChild(p);
  } else {
    const ul = document.createElement('ul');
    ul.className = 'music__rows';
    ids.forEach((id, i) => ul.appendChild(musicRow(id, i, ids.length, firstId, entry)));
    box.appendChild(ul);

    // 「不指定」也得有个选项，否则选了第一首就再也取消不掉
    const none = document.createElement('label');
    none.className = 'music__none';
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'music-first';
    radio.checked = !firstId;
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      entry.first = null;
      markMusicDirty();
      renderMusicTracks();
    });
    const label = document.createElement('span');
    label.textContent = '不指定第一首（进入这一页随机挑一首播）';
    none.append(radio, label);
    box.appendChild(none);
  }

  renderMusicLibrary();
}

/** 歌单里的一行：曲名（可改）+ 上下移 + 试听 + 设为第一首 + 移出 */
function musicRow(id, index, total, firstId, entry) {
  const t = musicTrackById(id);
  const li = document.createElement('li');
  li.className = 'music__row';
  if (id === firstId) li.classList.add('is-first');

  const pick = document.createElement('input');
  pick.type = 'radio';
  pick.name = 'music-first';
  pick.className = 'music__pick';
  pick.checked = id === firstId;
  pick.title = '设为第一首：进入这一页一定先播这首';
  pick.addEventListener('change', () => {
    if (!pick.checked) return;
    entry.first = id;
    markMusicDirty();
    renderMusicTracks();
  });

  const title = document.createElement('input');
  title.type = 'text';
  title.className = 'input input--sm music__title';
  title.value = t.title;
  title.placeholder = '曲名';
  // 就地改名：失焦时才写进草稿，打字打到一半不会被打断
  title.addEventListener('blur', () => {
    const v = title.value.trim();
    if (!v || v === t.title) {
      title.value = t.title;
      return;
    }
    t.title = v;
    markMusicDirty();
  });

  const ops = document.createElement('div');
  ops.className = 'music__row-ops';

  const up = document.createElement('button');
  up.type = 'button';
  up.className = 'btn btn--sm btn--ghost music__mini';
  up.textContent = '↑';
  up.title = '往上挪';
  up.disabled = index === 0;
  up.addEventListener('click', () => {
    entry.list.splice(index, 1);
    entry.list.splice(index - 1, 0, id);
    markMusicDirty();
    renderMusicTracks();
  });

  const down = document.createElement('button');
  down.type = 'button';
  down.className = 'btn btn--sm btn--ghost music__mini';
  down.textContent = '↓';
  down.title = '往下挪';
  down.disabled = index === total - 1;
  down.addEventListener('click', () => {
    entry.list.splice(index, 1);
    entry.list.splice(index + 1, 0, id);
    markMusicDirty();
    renderMusicTracks();
  });

  const play = document.createElement('button');
  play.type = 'button';
  play.className = 'btn btn--sm btn--ghost music__mini';
  play.textContent = '▶';
  play.title = `试听：${t.title}`;
  play.addEventListener('click', () => {
    // 文件就在磁盘上，服务端把 /audio/uploads/ 发出来（serveAudio）
    els.musicPlayer.src = t.src;
    els.musicPlayer.play().catch((err) => toast(`试听失败：${err.message}`, true));
  });

  const out = document.createElement('button');
  out.type = 'button';
  out.className = 'btn btn--sm btn--ghost music__mini';
  out.textContent = '移出';
  out.title = '移出本页歌单（只改草稿，保存后才生效）';
  out.addEventListener('click', () => {
    entry.list = entry.list.filter((x) => x !== id);
    if (entry.first === id) entry.first = null;
    markMusicDirty();
    renderMusicTracks();
    renderMusicPages();
  });

  ops.append(up, down, play, out);
  li.append(pick, title, ops);
  return li;
}

/* ---------- 曲库（可折叠） ---------- */

function renderMusicLibrary() {
  const box = els.musicLib;
  box.textContent = '';
  const tracks = musicDraft?.tracks ?? [];

  els.musicLibToggle.textContent = `曲库（${tracks.length} 首）${musicLibOpen ? ' ▾' : ' ▸'}`;
  els.musicLibToggle.setAttribute('aria-expanded', musicLibOpen ? 'true' : 'false');
  box.hidden = !musicLibOpen;
  if (!musicLibOpen) return;

  if (!tracks.length) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = '曲库是空的，先上传一首。';
    box.appendChild(p);
    return;
  }

  const entry = musicEntry(musicKey, false);
  const inPage = new Set(entry ? entry.list : []);
  const hasPage = Boolean(musicPageOf(musicKey));

  const ul = document.createElement('ul');
  ul.className = 'music__rows';
  for (const t of tracks) {
    const li = document.createElement('li');
    li.className = 'music__row music__row--lib';

    const text = document.createElement('span');
    text.className = 'music__libtext';
    const name = document.createElement('span');
    name.className = 'music__libname';
    name.textContent = t.title;
    const meta = document.createElement('em');
    meta.className = 'music__libmeta';
    meta.textContent = [
      t.bytes ? `${Math.round(t.bytes / 1024)} KB` : '',
      t.addedAt ? String(t.addedAt).slice(0, 10) : '',
      t.src,
    ]
      .filter(Boolean)
      .join(' · ');
    text.append(name, meta);

    const ops = document.createElement('div');
    ops.className = 'music__row-ops';

    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'btn btn--sm btn--ghost music__mini';
    add.textContent = inPage.has(t.id) ? '已在歌单' : '加入本页歌单';
    add.disabled = inPage.has(t.id) || !hasPage;
    add.addEventListener('click', () => {
      const page = musicEntry(musicKey, true);
      if (!page) return;
      if (!page.list.includes(t.id)) page.list.push(t.id);
      markMusicDirty();
      renderMusicTracks();
      renderMusicPages();
    });

    const play = document.createElement('button');
    play.type = 'button';
    play.className = 'btn btn--sm btn--ghost music__mini';
    play.textContent = '▶';
    play.title = `试听：${t.title}`;
    play.addEventListener('click', () => {
      els.musicPlayer.src = t.src;
      els.musicPlayer.play().catch((err) => toast(`试听失败：${err.message}`, true));
    });

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'btn btn--sm btn--ghost music__mini btn--danger';
    del.textContent = '删除';
    del.title = '从曲库删掉，音频文件一起删（会再问一次）';
    del.addEventListener('click', () => removeMusicTrack(t.id));

    ops.append(add, play, del);
    li.append(text, ops);
    ul.appendChild(li);
  }
  box.appendChild(ul);
}

/* ---------- 上传 / 删除 / 保存 ---------- */

async function uploadMusicFiles(files) {
  const list = Array.from(files || []);
  if (!list.length || !musicDraft) return;

  const targetKey = musicPageOf(musicKey) ? musicKey : '';
  const btn = els.musicUpload;
  const wasText = btn.textContent;
  btn.disabled = true;
  btn.textContent = '正在上传…';
  let okCount = 0;

  try {
    for (let i = 0; i < list.length; i++) {
      const file = list[i];
      setMusicStatus(`正在上传第 ${i + 1}/${list.length} 首：${file.name}`);
      // 请求体就是 File 本身（原始二进制），服务端边收边写盘，不走 JSON
      const url = `/api/music/upload?name=${encodeURIComponent(file.name)}&key=${encodeURIComponent(targetKey)}`;
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/octet-stream' },
          body: file,
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok) {
          throw new Error((data && data.error) || `HTTP ${res.status}`);
        }
        /*
          只把新的这一首并进本地草稿：草稿里可能还有没保存的改动，
          拿服务端那份整个覆盖会把它们冲掉。文件和数据文件服务端已经写好了。
        */
        const track = data.track;
        if (track && !musicDraft.tracks.some((x) => x.id === track.id)) {
          musicDraft.tracks.push(track);
        }
        if (targetKey && track) {
          const page = musicEntry(targetKey, true);
          if (page && !page.list.includes(track.id)) page.list.push(track.id);
        }
        if (Array.isArray(data.pages)) musicPagesList = data.pages;
        okCount++;
        /*
          服务端上传时会顺手压成 128kbps（原盘 320kbps 一首 8MB，压完约 3MB）。
          这里把压前压后报给用户看，和图片那边一样是真实数字；跳过/失败也说明原因。
        */
        const c = data.compression;
        const note =
          c && c.before && c.after && c.after < c.before
            ? `（已压缩 ${fmt(c.before)} → ${fmt(c.after)}）`
            : c && c.reason
              ? `（${c.reason}）`
              : '';
        toast(`第 ${i + 1}/${list.length} 首好了：${track?.title ?? file.name}${note}`);
        renderMusic();
      } catch (err) {
        toast(`第 ${i + 1}/${list.length} 首（${file.name}）失败：${err.message}`, true);
      }
    }
  } finally {
    btn.disabled = false;
    btn.textContent = wasText;
    els.musicFile.value = '';
  }

  const limitMb = Math.round(musicLimits.maxBytes / 1024 / 1024);
  setMusicStatus(
    okCount === list.length
      ? `${okCount} 首都上传好了（单首上限 ${limitMb}MB）—— 文件已经落盘，点「保存并重新构建」才会上网站`
      : `上传完成：成功 ${okCount} / ${list.length} 首（单首上限 ${limitMb}MB）`,
    okCount !== list.length
  );
}

async function removeMusicTrack(id) {
  const t = musicTrackById(id);
  if (!confirm(`从曲库删掉「${t?.title ?? id}」？音频文件也会一起删掉，删了就找不回来了。`)) return;
  if (musicDirty && !confirm('还有没保存的改动：删除以服务端那份为准，这些改动会被冲掉。继续吗？')) {
    return;
  }
  try {
    const data = await apiPost('/api/music/remove', { id, deleteFile: true });
    adoptMusic(data?.music);
    renderMusic();
    setMusicStatus('已从曲库删除（文件也删了）—— 重新构建后网站上同步');
    toast(`已删除：${t?.title ?? id}`);
  } catch (err) {
    setMusicStatus(`删除失败：${err.message}`, true);
    toast(`删除失败：${err.message}`, true);
  }
}

async function saveMusic() {
  if (!musicDraft) return;
  const btn = els.musicSave;
  const wasText = btn.textContent;
  btn.disabled = true;
  btn.textContent = '正在保存…';
  setMusicStatus('正在写回歌单并重新构建…');

  try {
    const data = await apiPost('/api/music', {
      music: { tracks: musicDraft.tracks, pages: musicDraft.pages },
      /* 现在编的是哪一页的歌单 —— 服务端拿它往「近期更新」里记一笔 */
      pageKey: musicKey,
    });
    // 存完拿服务端那份重画：写回去的是清洗过的，界面上看到的要和落盘一致
    await loadMusic();
    renderMusic();

    const d = data?.dropped ?? {};
    const lost = [];
    if (d.tracks) lost.push(`${d.tracks} 首曲目`);
    if (d.pages) lost.push(`${d.pages} 个页面条目`);
    if (d.list) lost.push(`${d.list} 个歌单引用`);
    if (d.first) lost.push(`${d.first} 个「第一首」`);

    setMusicStatus(
      `已保存并重新构建（${data?.ms ?? '?'} ms）` + (lost.length ? ` · 服务端丢掉了 ${lost.join('、')}` : ''),
      lost.length > 0
    );
    if (data?.output) {
      els.musicLog.textContent = data.output;
      els.musicLog.hidden = false;
    }
    toast(
      lost.length ? `保存并构建好了，但有 ${lost.join('、')} 没存下` : '歌单已保存并重新构建，刷新页面就能看到',
      lost.length > 0
    );
  } catch (err) {
    setMusicStatus(`保存失败：${err.message}`, true);
    toast(`保存失败：${err.message}`, true);
  } finally {
    btn.disabled = false;
    btn.textContent = wasText;
  }
}

/* ===============================================================
   首页那几块 + 冰室精华（后加的五块面板）

   数据两份，都在 src/data/ 下：
     home-widgets.json   about / calendar / iceberg / daily
                         → 面板：日历、关于我、冰室冰山
     salon.json          eras / members / essences
                         → 面板：精华、成员

   三条贯穿这几个面板的规矩（照着站点那边的数据契约来的）：

   1. **一个文件、一份草稿。** 写 home-widgets.json 的三个面板共用
      widgetsDraft，写 salon.json 的两个面板共用 salonDraft。面板之间切换
      只是把 DOM 藏起来，草稿一直在内存里 —— 和 boardsDraft / navsDraft 一样，
      改过没保存的内容切走再切回来还在。保存时把整份草稿发上去，
      服务端再逐块清洗（没带的块原样保留），所以「在「成员」里保存」
      绝不会把 735 条精华碰掉。

   2. **成员和精华只靠 id 绑定。** 精华里只存 memberId，名字和头像只在
      members 表里。站点渲染时（src/utils/salon.ts 的 memberName /
      memberAvatar）现查成员表，所以改了名字 / 换了头像，这个人所有的精华
      ——包括首页那条「每日精华」—— 一起跟着变。这里的编辑代码一个字节
      都不往 essences 里塞 name / avatar，服务端写回时也只挑白名单字段。

   3. **改了要保存 + 重新构建才看得到。** 数据落盘只是第一步，
      首页 / /salon/ / /about-me/ / /iceberg/ 都是构建期读这些 JSON 的，
      所以每个面板的保存按钮都跟着跑一次 /api/build（和导航 / 音乐一致）。
   =============================================================== */

/**
 * 五个面板共用的外壳：顶上一排「切换」小按钮 + 标题 + 说明 + 内容区 + 底部动作条。
 *
 * 换成「页面 / 独立页面」那种整块搬 DOM 的做法没必要 —— 这五块各自
 * 只有一份内容，没有共用控件的需求，一个外壳函数就够了。
 */
function panelShell(host, { hint = '', group = '' } = {}) {
  host.textContent = '';
  const wrap = document.createElement('div');
  wrap.className = 'wpanel';

  const sw = document.createElement('span');
  sw.className = 'wsswitch';
  sw.dataset.wsSlot = '';
  wrap.appendChild(sw);

  if (hint) {
    const p = document.createElement('p');
    p.className = 'hint wpanel__hint';
    p.textContent = hint;
    wrap.appendChild(p);
  }

  const body = document.createElement('div');
  body.className = 'wpanel__body';
  wrap.appendChild(body);

  const bar = document.createElement('div');
  bar.className = 'wpanel__bar';
  const status = document.createElement('span');
  status.className = 'wpanel__status';
  bar.appendChild(status);
  wrap.appendChild(bar);

  host.appendChild(wrap);
  paintWorkspaceSwitch();   // 新插进来的 [data-ws-slot] 要立刻填上按钮
  /*
    草稿保护要连「有改动没保存」这句话一起保住：切走再切回来，内容还在、
    状态栏却变回空白，看起来就像改动已经存过了（踩过一次）。

    ⚠ 这里必须说清是**哪一组**的脏标记：写成 markPanelDirty(status)
    会把 home-widgets 和 salon 两组一起标脏，于是「在日历里改一笔」
    会让「精华」面板也显示有改动（踩过第二次）。所以传 group 进来，
    由 markPanelDirty 自己去查那一组的标记。
  */
  const dirty =
    group === 'salon'
      ? salonDirty
      : group === 'widgets'
        ? widgetsDirty
        : group === 'iceberg'
          ? iceDirty
          : group === 'announce'
            ? announceDirty
            : group === 'copy'
              ? copyDirty
              : false;
  if (dirty) markPanelDirty(status, group);
  return { body, foot: bar, status };
}

/** 底部动作条上的一个按钮 */
function panelBtn(text, title, onClick, primary = false, id = '') {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = primary ? 'btn btn--primary' : 'btn btn--ghost';
  b.textContent = text;
  if (title) b.title = title;
  if (id) b.id = id;
  b.addEventListener('click', onClick);
  return b;
}

/** 内容区里一块带标题的卡片。编辑区全是这种块，面板长得才一致 */
function panelBox(title, hint = '') {
  const box = document.createElement('section');
  box.className = 'wbox';
  if (title) {
    const h = document.createElement('h4');
    h.className = 'wbox__title';
    h.textContent = title;
    box.appendChild(h);
  }
  if (hint) {
    const p = document.createElement('p');
    p.className = 'hint wbox__hint';
    p.textContent = hint;
    box.appendChild(p);
  }
  return box;
}

/** 一行「标签 + 控件」，各处表单用同一套对齐 */
function panelRow(labelText, control, hint = '') {
  const row = document.createElement('div');
  row.className = 'wrow';
  const lab = document.createElement('label');
  lab.className = 'wrow__label';
  lab.textContent = labelText;
  const cell = document.createElement('div');
  cell.className = 'wrow__cell';
  cell.appendChild(control);
  if (hint) {
    const p = document.createElement('p');
    p.className = 'hint wrow__hint';
    p.textContent = hint;
    cell.appendChild(p);
  }
  row.append(lab, cell);
  return row;
}

/** 多行文本框（正文 / 说明用），高度按行数给 */
function panelArea(value, placeholder, rows, onInput) {
  const ta = document.createElement('textarea');
  ta.className = 'input warea';
  ta.rows = rows;
  ta.placeholder = placeholder || '';
  ta.value = value ?? '';
  ta.addEventListener('input', () => onInput(ta.value));
  return ta;
}

/**
 * 编辑器里给图片做缩略图用的地址。
 *
 * **一律走编辑器自己这个服务（相对路径）**，不指到预览服务 4321：
 *   · 4321 发的是构建产物 dist，而**上传的图要等下一次构建才会进 dist** ——
 *     用户刚拖一张图进来，缩略图就是 404 破图，看着像没传上去（踩过一次）；
 *   · 编辑器自己的服务直接发 `public/`（tools/editor/server.mjs 的 serveImage），
 *     文件一落盘就能看见，改完地址框也是立刻生效。
 * 站内路径照样是 `/img/...`，存进数据里和站点上的写法完全一致，不用转换。
 */
function previewImgSrc(src) {
  const s = String(src || '').trim();
  if (!s) return '';
  if (/^(https?:|data:|blob:)/i.test(s)) return s;
  return s.startsWith('/') ? s : `/${s}`;
}

/**
 * 一个图片上传点：缩略图 + 「选图片」按钮 + 可选的「清空」。
 *
 * 三条路（点按钮 / 拖进来 / 截图 Ctrl+V）全走 attachImageIntake，
 * 和封面图、地图图、页面图片块是同一套 —— 从 QQ 拖进来和 Ctrl+V 都认。
 * `getValue` 每次都从数据里现读，所以面板重画之后缩略图还是对的。
 *
 * `onValue(v)` 是给**同一个面板里那个手填的地址输入框**用的：缩略图能当场重画，
 * 可那个输入框是另一个控件，不通知它就一直是旧值 —— 用户刚拖完图，看见
 * 「头像图」换了、下面「头像地址」还空着，会以为没传上去（踩过一次）。
 * 那个输入框自己的 input 回调里调 `slot.sync(v, true)`（true = 不用再回头写它一遍）。
 */
function imageSlot({ label, getValue, setValue, onChanged, onValue, accept, multiple = false, hint = '' }) {
  const wrap = document.createElement('div');
  wrap.className = 'wimg';

  const thumb = document.createElement('span');
  thumb.className = 'wimg__thumb';
  const paint = () => {
    const v = String(getValue() || '').trim();
    thumb.textContent = '';
    if (v) {
      const img = document.createElement('img');
      img.src = previewImgSrc(v);
      img.alt = '';
      img.loading = 'lazy';
      thumb.appendChild(img);
      thumb.title = v;
      thumb.classList.remove('wimg__thumb--empty');
    } else {
      thumb.classList.add('wimg__thumb--empty');
      thumb.textContent = '还没传';
      thumb.title = '还没传图';
    }
  };
  paint();

  /*
    写进数据 + 立刻把缩略图和旁边那个地址输入框一起刷新。
    上传（拖 / 粘 / 选文件）和清空都走这儿，保证几处显示永远是一个值。
  */
  let cropBtn = null;
  const write = (v) => {
    setValue(v);
    paint();
    onValue?.(v);
    onChanged?.();
    cropBtn?.sync?.();
  };

  const file = document.createElement('input');
  file.type = 'file';
  file.accept = accept || IMAGE_ACCEPT;
  if (multiple) file.multiple = true;
  file.hidden = true;

  const pick = document.createElement('button');
  pick.type = 'button';
  pick.className = 'btn btn--ghost boardedit__mini';
  pick.textContent = '选图片';
  pick.title = '也可以直接把图拖进来，或 QQ 截图后 Ctrl+V';
  pick.addEventListener('click', () => file.click());

  const ops = document.createElement('div');
  ops.className = 'wimg__ops';
  ops.append(pick, file);

  if (!multiple) {
    cropBtn = cropButton({
      label,
      get: () => String(getValue() || ''),
      set: (v) => write(v),
    });
    ops.appendChild(cropBtn);

    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'btn btn--ghost boardedit__mini boardedit__del';
    clear.textContent = '清空';
    clear.title = '把这一项改成空（留空时页面上会画占位）';
    clear.addEventListener('click', () => {
      write('');
    });
    ops.appendChild(clear);
  }

  const entry = attachImageIntake({
    el: wrap,
    input: file,
    multiple,
    label,
    onFiles: async (files) => {
      for (const f of files) {
        const p = await uploadImage(f);
        write(p);
        toastUploaded(`${label}已上传：${p}`);
      }
    },
    onUrl: (url) => {
      write(url);
      toast(`${label}地址已填上（拖进来的是链接）`);
    },
  });
  /* 「粘贴」紧挨着「选图片」：头像 / 封面 / 放大图这些都是这个控件，一处加处处有 */
  ops.insertBefore(clipboardButton(entry), pick.nextSibling);

  wrap.append(thumb, ops);
  if (hint) {
    const h = document.createElement('p');
    h.className = 'hint wimg__hint';
    h.textContent = hint;
    wrap.appendChild(h);
  }
  /* 地址输入框自己改了值之后叫一下：刷新缩略图，别反过来再写它一遍 */
  const sync = (v, skipOnValue = false) => {
    setValue(v);
    paint();
    if (!skipOnValue) onValue?.(v);
  };
  return { el: wrap, paint, sync };
}

/* ---------------------------------------------------------------
   日期：日历事件和精华都要挑一天
   --------------------------------------------------------------- */

/** 本地日期 → YYYY-MM-DD（不能用 toISOString：那是 UTC，晚上会差一天） */
function localDateKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/**
 * 日期输入（日历事件 / 精华的日期都走这里）。
 *
 * ⚠ 以前这里是 `<input type="date">` —— 想填日期就得点开系统日历一层层翻
 * （用户这次的原话：「日历页面的时间可以和时间轴一样直接输入数字 不要展开日历点」）。
 * 现在跟时间轴那套**用同一个控件**：左边一个能直接敲数字的框
 * （`20260114` / `2026-1-14` / `2026/1/14` 都认，边打边补横杠），
 * 右边留一个 📅 按钮给"想翻日历"的人，但不点它就永远不会弹出来。
 * 「实时」那个开关是时间轴专有的（哨兵 `today`），这里不出现（hideLive）。
 *
 * 契约没变：值合法或清空时回调 `onInput(iso)`，读不出来就把框标红、不写数据。
 */
function dayPicker(value, onInput) {
  const wrap = dateField(value ?? '', (iso) => onInput(iso), { hideLive: true });
  wrap.classList.add('wdate');
  return wrap;
}

/* ---------------------------------------------------------------
   首页那三块：日历 / 关于我 / 冰室冰山
   --------------------------------------------------------------- */

/** src/data/home-widgets.json 的草稿（三个面板共用一份） */
let widgetsDraft = null;
/** 这一组有没有没保存的改动（切面板回来时状态栏要接着写「有改动没保存」） */
let widgetsDirty = false;

async function loadWidgets() {
  if (widgetsDraft) return widgetsDraft;
  const res = await fetch('/api/widgets');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  widgetsDraft = data && typeof data === 'object' ? data : {};
  if (!widgetsDraft.calendar || typeof widgetsDraft.calendar !== 'object') widgetsDraft.calendar = {};
  if (!widgetsDraft.calendar.events || typeof widgetsDraft.calendar.events !== 'object') {
    widgetsDraft.calendar.events = {};
  }
  if (!widgetsDraft.about || typeof widgetsDraft.about !== 'object') widgetsDraft.about = {};
  if (!widgetsDraft.iceberg || typeof widgetsDraft.iceberg !== 'object') widgetsDraft.iceberg = {};
  return widgetsDraft;
}

/**
 * 面板顶上的「有改动没保存」。
 *
 * group 要传对：写 home-widgets.json 的三个面板传 'widgets'、写 salon.json
 * 的两个传 'salon'、写 iceberg.json 的那个传 'iceberg'。在日历里改一笔不该让
 * 「精华」「冰山图」也跟着显示「有改动没保存」—— 这三份文件互不相干。
 */
function markPanelDirty(statusEl, group = '') {
  if (group === 'salon') salonDirty = true;
  else if (group === 'iceberg') iceDirty = true;
  else if (group === 'announce') announceDirty = true;
  else if (group === 'copy') copyDirty = true;
  else widgetsDirty = true;
  if (!statusEl) return;
  statusEl.textContent = '有改动没保存';
  statusEl.classList.add('is-dirty');
}

/**
 * 保存 home-widgets.json 并重新构建。
 *
 * 发的是**整份草稿**（三块一起带上）：写这个文件的三个面板共用一份草稿，
 * 只发自己那一块的话，另一块里「改了还没保存」的内容会被服务端的
 * 盘上值覆盖掉。服务端逐块清洗，所以多带不吃亏。
 */
async function saveWidgets(btn, statusEl, panel = '') {
  const was = btn.textContent;
  btn.disabled = true;
  btn.textContent = '正在保存…';
  statusEl.textContent = '正在保存…';
  statusEl.classList.remove('is-dirty');
  try {
    const res = await fetch('/api/widgets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      /* panel = 这次动的是首页四块里的哪一块：服务端拿它往「近期更新」里记对应的页面
         （关于我 / 首页 / 冰室精华），不传就只能算到首页头上 */
      body: JSON.stringify({ ...widgetsDraft, panel }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
    widgetsDirty = false;
    const lost = data.dropped?.events
      ? `；有 ${data.dropped.events} 个特殊日子没存下（日期必须是 YYYY-MM-DD、名字不能空）`
      : '';
    if (data.built) {
      statusEl.textContent = `已保存并重新构建（${data.ms} ms）`;
      toast(`首页这几块已保存并重新构建（${data.ms} ms）${lost}`);
    } else {
      statusEl.textContent = '已保存，但重新构建没成功';
      toast(`已保存，但重新构建没成功：${String(data.output || '').split('\n')[0]}`, true);
    }
  } catch (err) {
    statusEl.textContent = `出错了：${err.message}`;
    statusEl.classList.add('is-dirty');
    toast(`保存失败：${err.message}`, true);
  } finally {
    btn.disabled = false;
    btn.textContent = was;
  }
}

/** 三个首页面板共用的开场白：把草稿读回来（有草稿就不重读，改动不会丢） */
async function openWidgetPanel(id, modal, editor, active) {
  markWorkspaceActive(id);
  modal.hidden = false;
  editor.textContent = '正在读取…';
  try {
    await loadWidgets();
    return true;
  } catch (err) {
    editor.textContent = `读取失败：${err.message}`;
    return false;
  }
}

/* ---------- 首页卡片（一个面板管全部） ---------- */

/*
  2026-11-17 合并。

  站长原话：
    「首页这些卡片都开放一个可编辑通道 不要东一个西一个的 编辑器里现在有两个按钮块
     只是负责编辑黎语堂首页卡和冰山首页卡 重复冗余无意义 把这些所有对首页卡UI的编辑
     整合到一个功能里」

  所以原来那三个面板（日历 / 冰室冰山 / 黎语堂）合成这一个：
  顶上一条卡片选择条，一次只画一张卡的表单，底下**一个**保存按钮。
  数据还是同一份 src/data/home-widgets.json（草稿 widgetsDraft 也还是那一份），
  所以「在日历里改一笔、切到冰山再改一笔、一次保存」这条路照旧成立。

  两张卡的数据不在这个文件里，面板上只给一条去路：
    · 花娅远位面 —— 标题 / 地址 / 子栏目全读版块树（huaya-r3），
      所以改它要去「子版块」面板；
    · 曼沫砾总线 —— 公告在「公告」面板（src/data/announcements.json）。
*/

/** 卡片选择条上的顺序 = 首页从上往下的顺序（2026-11-18 涣愿终池挪到大卡那一格） */
const HOME_CARDS = [
  { id: 'calendar', label: '日历' },
  { id: 'iceberg', label: '冰室冰山' },
  { id: 'daily', label: '每日精华' },
  { id: 'cistern', label: '涣愿终池' },
  { id: 'placeholder', label: '预留卡' },
  { id: 'farland', label: '花娅远位面' },
  { id: 'liyutang', label: '黎语堂' },
];

/** 现在画的是哪一张卡（切走再切回来还停在那一张） */
let homeCard = 'calendar';

async function openHomeModal() {
  markWorkspaceActive('home');
  els.homeModal.hidden = false;
  els.homeEditor.textContent = '正在读取…';
  try {
    await loadWidgets();
  } catch (err) {
    els.homeEditor.textContent = `读取失败：${err.message}`;
    return;
  }
  renderHomePanel();
}

function closeHomeModal() {
  els.homeModal.hidden = true;
}

function renderHomePanel() {
  const { body, foot, status } = panelShell(els.homeEditor, {
    hint:
      '首页上每一张卡都在这里改：上面选哪一张，下面就画哪一张的表单。' +
      '改完按底下的「保存并重新构建」，一次写进 src/data/home-widgets.json。',
    group: 'widgets',
  });

  /* ---- 卡片选择条 ---- */
  const tabs = document.createElement('div');
  tabs.className = 'wcards';
  for (const c of HOME_CARDS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'wcards__btn';
    b.dataset.card = c.id;
    b.textContent = c.label;
    if (c.id === homeCard) b.classList.add('is-active');
    b.addEventListener('click', () => {
      homeCard = c.id;
      renderHomePanel();
    });
    tabs.appendChild(b);
  }
  body.appendChild(tabs);

  /* ---- 这一张卡的表单 ---- */
  if (homeCard === 'calendar') drawCalendarCard(body, status);
  else if (homeCard === 'iceberg') drawIcebergCard(body, status);
  else if (homeCard === 'daily') drawDailyCard(body, status);
  else if (homeCard === 'cistern') drawCisternCard(body, status);
  else if (homeCard === 'placeholder') drawPlaceholderCard(body, status);
  else if (homeCard === 'farland') drawFarlandCard(body);
  else if (homeCard === 'liyutang') drawLiyutangCard(body, status);

  foot.append(
    panelBtn('关闭面板', '关掉这个面板（没保存的改动留着，切回来还在）', () => openWorkspace('docs')),
    panelBtn('打开首页', '在新标签页打开预览站点的首页（要先构建过）', () => {
      window.open(`${PREVIEW_URL}/`, '_blank', 'noopener');
    }),
    panelBtn('保存并重新构建', '写进 src/data/home-widgets.json 并重新构建站点', () =>
      saveWidgets(els.homeSave, status, homeCard), true, 'home-save'),
  );
  els.homeSave = $('home-save');
}

/* ---------- 日历 ---------- */

function drawCalendarCard(body, status) {
  const cal = widgetsDraft.calendar;

  /* ---- 两个句式 ---- */
  const texts = panelBox('今天那句话', '右下角小框里的文案。「{title}」会被换成那天事件的名字。');
  texts.appendChild(
    panelRow(
      '没有特殊日子',
      panelArea(cal.idleText ?? '', '今天依然是等待篠雨的一天', 1, (v) => {
        cal.idleText = v;
        markPanelDirty(status, 'widgets');
      }),
    )
  );
  texts.appendChild(
    panelRow(
      '有特殊日子',
      panelArea(cal.specialText ?? '', '今天是{title}', 1, (v) => {
        cal.specialText = v;
        markPanelDirty(status, 'widgets');
      }),
      '「{title}」是占位符，换成下面那张表里那天的名字。某一格自己填了「自定义文案」时，就用那一格自己的。',
    )
  );
  texts.appendChild(
    panelRow(
      '卡片标题',
      boardInput(cal.title ?? '', '日历', (v) => {
        cal.title = v;
        markPanelDirty(status, 'widgets');
      }),
    )
  );
  body.appendChild(texts);

  /* ---- 特殊日子表 ---- */
  const events = cal.events;
  const dates = Object.keys(events).sort();
  const list = panelBox(
    `特殊日子（${dates.length} 天）`,
    '日期**直接敲数字**就行（20260604 / 2026-6-4 / 2026/6/4 都认，边打边补横杠）；右边那个 📅 才是翻系统日历用的（不点就不会弹出来）。点那天的图标会跳到「跳去哪」那个地址；留空的话那天照样变色，只是点不动。',
  );

  if (!dates.length) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = '还没有特殊日子。点下面的「＋ 添加一天」。';
    list.appendChild(p);
  }

  dates.forEach((date, i) => {
    const ev = events[date];
    const row = document.createElement('div');
    row.className = 'wcal-row';
    row.dataset.date = date;

    const head = document.createElement('div');
    head.className = 'wcal-row__head';
    const tag = document.createElement('em');
    tag.className = 'wcal-row__idx';
    tag.textContent = `#${i + 1}`;
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'btn btn--ghost boardedit__mini boardedit__del';
    del.textContent = '删除';
    del.title = '删掉这一天（那天就不再变色了）';
    del.addEventListener('click', () => {
      if (!confirm(`删掉 ${date}（${ev.title || '没写名字'}）这一天？`)) return;
      delete events[date];
      markPanelDirty(status, 'widgets');
      renderHomePanel();
    });
    head.append(tag, del);

    const fields = document.createElement('div');
    fields.className = 'wcal-row__fields';
    fields.appendChild(
      panelRow(
        '日期',
        dayPicker(date, (v) => {
          const next = String(v || '').trim();
          if (!next || next === date) return;
          if (events[next]) {
            toast(`${next} 已经有特殊日子了，先改那一天的日期`, true);
            renderHomePanel();
            return;
          }
          // 键换了：重建这一项，顺便保持原来的顺序（重画后按日期重排）
          events[next] = ev;
          delete events[date];
          markPanelDirty(status, 'widgets');
          renderHomePanel();
        }),
        '日历按**月-日**匹配，年份不参与判断（填 2004-07-14 就是每年 7 月 14 日都会变色）。日期直接敲数字就行。',
      )
    );
    fields.appendChild(
      panelRow(
        '是什么日子',
        boardInput(ev.title ?? '', '篠雨的生日', (v) => {
          ev.title = v;
          markPanelDirty(status, 'widgets');
        }),
      )
    );
    fields.appendChild(
      panelRow(
        '跳去哪',
        linkField(ev.href ?? '', '/about-me/ 或 https://…（留空就点不动）', (v) => {
          ev.href = v;
          markPanelDirty(status, 'widgets');
        }, { anchor: true }),
      )
    );
    fields.appendChild(
      panelRow(
        '自定义文案',
        panelArea(ev.text ?? '', '留空就用上面的句式（今天是{title}）', 2, (v) => {
          ev.text = v;
          markPanelDirty(status, 'widgets');
        }),
        '填了就不套上面那个句式，这一格整句照用。',
      )
    );

    row.append(head, fields);
    list.appendChild(row);
  });

  const add = panelBtn('＋ 添加一天', '加一个特殊日子，默认选今天', () => {
    const today = localDateKey();
    let key = today;
    let n = 2;
    while (events[key]) {
      // 同一天已经有就用「今天+N 天」，免得一按就撞
      const d = new Date();
      d.setDate(d.getDate() + (n - 1));
      key = localDateKey(d);
      n += 1;
    }
    events[key] = { title: '', href: '', text: '' };
    markPanelDirty(status, 'widgets');
    renderHomePanel();
  });
  list.appendChild(add);
  body.appendChild(list);
}

/* ---------- 冰室冰山 ---------- */

function drawIcebergCard(body, status) {
  const ice = widgetsDraft.iceberg;

  const box = panelBox('这张图');
  const iceInput = boardInput(ice.image ?? '', '/img/uploads/xxx.png 或 https://…', () => {});
  const slot = imageSlot({
    label: '冰山图',
    getValue: () => ice.image,
    setValue: (v) => { ice.image = v; },
    onValue: (v) => { iceInput.value = v; },
    onChanged: () => markPanelDirty(status, 'widgets'),
  });
  iceInput.addEventListener('input', () => {
    slot.sync(iceInput.value, true);
    markPanelDirty(status, 'widgets');
  });
  box.appendChild(panelRow('图片', slot.el));
  box.appendChild(panelRow('图片地址', iceInput));
  body.appendChild(box);

  const texts = panelBox('文字和链接');
  texts.appendChild(
    panelRow(
      '标题',
      boardInput(ice.title ?? '', '冰室冰山', (v) => {
        ice.title = v;
        markPanelDirty(status, 'widgets');
      }),
      '不能留空。',
    )
  );
  texts.appendChild(
    panelRow(
      '一句话介绍',
      panelArea(ice.text ?? '', '一句话就好', 3, (v) => {
        ice.text = v;
        markPanelDirty(status, 'widgets');
      }),
      '纯文本，这一块不支持 Markdown（页面上就是一行小字）。',
    )
  );
  texts.appendChild(
    panelRow(
      '跳转地址',
      linkField(ice.href ?? '', '/iceberg/ 或 https://…', (v) => {
        ice.href = v;
        markPanelDirty(status, 'widgets');
      }, { anchor: true }),
      '留空的话整块都不好点。',
    )
  );
  body.appendChild(texts);
}

/* ---------- 每日精华 ---------- */

function drawDailyCard(body, status) {
  const daily = widgetsDraft.daily ?? (widgetsDraft.daily = {});

  const box = panelBox('这张卡', '卡片下面那条精华来自 src/data/salon.json，按访问者当天挑一条 —— 要改精华本身去「精华」面板。');
  box.appendChild(
    panelRow(
      '标题',
      boardInput(daily.title ?? '', '每日精华', (v) => {
        daily.title = v;
        markPanelDirty(status, 'widgets');
      }),
      '不能留空。',
    )
  );
  box.appendChild(
    panelRow(
      '跳转地址',
      linkField(daily.href ?? '', '/salon/', (v) => {
        daily.href = v;
        markPanelDirty(status, 'widgets');
      }, { anchor: true }),
      '标题和右上角「看全部 ›」都去这个地址，默认 /salon/。',
    )
  );
  body.appendChild(box);
}

/* ---------- 涣愿终池 ---------- */

function drawCisternCard(body, status) {
  const cfg = widgetsDraft.cistern ?? (widgetsDraft.cistern = {});

  const box = panelBox('这张图');
  const imgInput = boardInput(cfg.image ?? '', '/img/uploads/xxx.png 或 https://…', () => {});
  const slot = imageSlot({
    label: '涣愿终池封面图',
    getValue: () => cfg.image,
    setValue: (v) => { cfg.image = v; },
    onValue: (v) => { imgInput.value = v; },
    onChanged: () => markPanelDirty(status, 'widgets'),
    hint: '这张卡是日历下方那一整格（和日历一样宽），图会按 cover 铺满整张卡。',
  });
  imgInput.addEventListener('input', () => {
    slot.sync(imgInput.value, true);
    markPanelDirty(status, 'widgets');
  });
  box.appendChild(panelRow('图片', slot.el));
  box.appendChild(panelRow('图片地址', imgInput));
  body.appendChild(box);

  const texts = panelBox('文字和链接');
  texts.appendChild(
    panelRow(
      '标题',
      boardInput(cfg.title ?? '', '涣愿终池', (v) => {
        cfg.title = v;
        markPanelDirty(status, 'widgets');
      }),
      '留空就用「涣愿终池」。',
    )
  );
  texts.appendChild(
    panelRow(
      '一句话介绍',
      panelArea(cfg.text ?? '', '', 3, (v) => {
        cfg.text = v;
        markPanelDirty(status, 'widgets');
      }),
      '纯文本，留空就不显示。',
    )
  );
  texts.appendChild(
    panelRow(
      '跳转地址',
      linkField(cfg.href ?? '', '留空 = 自动指向版块树里那一页', (v) => {
        cfg.href = v;
        markPanelDirty(status, 'widgets');
      }, { anchor: true }),
      '留空时按版块 id（page-mwt0cistern）去版块树里找那一页的地址 —— 在编辑器里改了那一页的地址，这里跟着变。',
    )
  );
  body.appendChild(texts);
}

/* ---------- 预留卡（涣愿终池右边那张小卡） ---------- */

function drawPlaceholderCard(body, status) {
  const cfg = widgetsDraft.placeholder ?? (widgetsDraft.placeholder = {});

  const box = panelBox('这张图');
  const imgInput = boardInput(cfg.image ?? '', '/img/uploads/xxx.png 或 https://…', () => {});
  const slot = imageSlot({
    label: '预留卡封面图',
    getValue: () => cfg.image,
    setValue: (v) => { cfg.image = v; },
    onValue: (v) => { imgInput.value = v; },
    onChanged: () => markPanelDirty(status, 'widgets'),
  });
  imgInput.addEventListener('input', () => {
    slot.sync(imgInput.value, true);
    markPanelDirty(status, 'widgets');
  });
  box.appendChild(panelRow('图片', slot.el));
  box.appendChild(panelRow('图片地址', imgInput));
  body.appendChild(box);

  const texts = panelBox('文字和链接', '四样全空就是一块空着的占位（虚线框），填了才显示内容。');
  texts.appendChild(
    panelRow(
      '标题',
      boardInput(cfg.title ?? '', '', (v) => {
        cfg.title = v;
        markPanelDirty(status, 'widgets');
      }),
    )
  );
  texts.appendChild(
    panelRow(
      '一句话介绍',
      panelArea(cfg.text ?? '', '', 3, (v) => {
        cfg.text = v;
        markPanelDirty(status, 'widgets');
      }),
      '纯文本，留空就不显示。',
    )
  );
  texts.appendChild(
    panelRow(
      '跳转地址',
      linkField(cfg.href ?? '', '/xxx/ 或 https://…（留空就点不动）', (v) => {
        cfg.href = v;
        markPanelDirty(status, 'widgets');
      }, { anchor: true }),
    )
  );
  body.appendChild(texts);
}

/* ---------- 花娅远位面（只读：数据在版块树里） ---------- */

function drawFarlandCard(body) {
  const box = panelBox(
    '花娅远位面',
    '这张卡**不存自己的数据**：标题、地址、子栏目全部现读版块树里的「花娅远位面」那一项（id = huaya-r3）。' +
      '在「子版块」面板里给它加一个子版块、改一个名字、换一张封面，首页这张卡下一次构建就跟着变。',
  );
  const bar = document.createElement('div');
  bar.className = 'wann__formbar';
  bar.appendChild(
    panelBtn('去「子版块」面板改它 ›', '在版块树里改「花娅远位面」的标题 / 地址 / 子栏目', () => {
      openWorkspace('boards');
    })
  );
  bar.appendChild(
    panelBtn('打开 /huaya/farland', '在新标签页打开预览站点里的这一页（要先构建过）', () => {
      window.open(`${PREVIEW_URL}/huaya/farland`, '_blank', 'noopener');
    })
  );
  box.appendChild(bar);
  body.appendChild(box);
}

/* ---------- 黎语堂 ---------- */

function drawLiyutangCard(body, status) {
  const lyt = widgetsDraft.liyutang ?? (widgetsDraft.liyutang = {});

  const box = panelBox('这张卡');
  const imgInput = boardInput(lyt.image ?? '', '/img/uploads/xxx.png 或 https://…', () => {});
  const slot = imageSlot({
    label: '黎语堂背景图',
    getValue: () => lyt.image,
    setValue: (v) => {
      lyt.image = v;
    },
    onValue: (v) => {
      imgInput.value = v;
    },
    onChanged: () => markPanelDirty(status, 'widgets'),
    hint: '建议横图：卡片是宽而扁的一条，图会按 cover 裁。',
  });
  imgInput.addEventListener('input', () => {
    slot.sync(imgInput.value, true);
    markPanelDirty(status, 'widgets');
  });
  box.appendChild(panelRow('背景图', slot.el));
  box.appendChild(panelRow('背景图地址', imgInput));
  body.appendChild(box);

  const texts = panelBox('文字');
  texts.appendChild(
    panelRow(
      '标题',
      boardInput(lyt.title ?? '', '黎语堂', (v) => {
        lyt.title = v;
        markPanelDirty(status, 'widgets');
      }),
      '不能留空。/liyutang 那一页的标题也读这一个值。'
    )
  );
  texts.appendChild(
    panelRow(
      '副标题',
      boardInput(lyt.subtitle ?? '', '花涧堂的静态论坛', (v) => {
        lyt.subtitle = v;
        markPanelDirty(status, 'widgets');
      }),
      '卡片标题下面那行小字。'
    )
  );
  body.appendChild(texts);

  /*
    论坛自己的那一半：这里只放一条**去路**，不把版块 / 评论搬进来。
    用户明确说过「不要将其接入原有的编辑器系统」。
  */
  const forum = panelBox('论坛本身（版块 / 评论）', '黎语堂有自己的管理系统，不在这套编辑器面板里。');
  const bar = document.createElement('div');
  bar.className = 'wann__formbar';
  bar.appendChild(
    panelBtn('打开黎语堂管理 ›', '另开一个页面：版块、评论系统（Giscus / Waline）', () => {
      window.open(LIYUTANG_ADMIN, '_blank', 'noopener');
    })
  );
  forum.appendChild(bar);
  body.appendChild(forum);
}

/* ---------- 站点文案（src/data/site-copy.json） · 2026-10-11 加 ---------- */

/*
  为什么有这一个面板
  ------------------------------------------------------------------
  用户原话（2026-10-10 / 10-11）：
    「红圈里这句话改为 等待篠雨的日子里    另外说了不要留任何这种ds味很浓的难以阅读的句子」
    「要清的都是这些编辑器里编辑不了且我之前也没有要求需要有这些句子存在的句子」
    「如果你无法判断就都把那种句子加上编辑器可以修改的接口」

  所以站点上那些**写死、站长改不了**的介绍 / 说明句，全搬进了
  `src/data/site-copy.json`，这一格里一格一句。三条规矩：
    · **留空 = 那一块整块不渲染**（页面按空串走"不画"那条路，不是画一个空盒子）；
    · 只收介绍 / 说明 / 空状态这类句子；功能性的短提示（报错、登录闸门）不在里面；
    · 用户自己写的东西（文章、手记、公告、板块名…）也不在里面 —— 那些本来就有入口。

  ⚠ 改了这个面板里任何一格，站点上对应的位置**要重新构建**才会变（和公告 / 导航一个道理），
    所以底下的按钮是「保存并重新构建」。
  ⚠ 面板只认这一份白名单（和服务端 SITE_COPY_SHAPE 一一对应）：面板上多一格、少一格，
    保存时都会被服务端按白名单收掉。加字段时**两处一起改**（还有站点那边读它的那一处）。
  ⚠ 句子里 `{repo}` / `{rss}` 这样的花括号是**占位符**：页面渲染时会换成真链接，
    站长看到的就是一句完整的话（不能让站长自己去写 HTML）。别把花括号删掉 ——
    删了那句话照样显示，只是链接没了。
*/
const COPY_FIELDS = [
  { box: '站点', group: 'site', key: 'tagline', label: '首页那句签名', rows: 1,
    where: '首页封面上的签名，也是 /about/ 页头那句、浏览器标题栏「花涧堂 · …」的后半截。' },
  { box: '站点', group: 'site', key: 'description', label: '分享卡片那句描述', rows: 2,
    where: '只出现在分享卡片、搜索结果和 RSS 里，页面上看不见。' },

  { box: '首页', group: 'home', key: 'enter', label: '封面下方那行小字', rows: 1,
    where: '首页封面底部那颗「点击进入花涧堂」。留空 = 只剩箭头。' },
  { box: '首页', group: 'home', key: 'back', label: '回到封面那颗箭头的说明', rows: 1,
    where: '首页卡片区左上角那颗 ↑（鼠标停上去的提示 + 读屏念的名字）。留空 = 用「回到封面」兜底。' },
  { box: '首页', group: 'iceberg', key: 'missingLink', label: '冰室冰山 · 没填链接时的提示', rows: 1,
    where: '首页「冰室冰山」那块，编辑器里没填跳转地址时鼠标停上去显示的话。' },
  { box: '首页', group: 'announce', key: 'empty', label: '公告 · 一条都没有时', rows: 1,
    where: '首页公告栏和 /zongxian/ 上一条公告都没有时那句。' },
  { box: '首页', group: 'announce', key: 'missingHref', label: '公告 · 没填跳转地址时的提示', rows: 1,
    where: '公告清单里那种点不动的条目，鼠标停上去显示的话。' },

  { box: '关于 / 关于我', group: 'about', key: 'intro', label: '「关于本站」的自我介绍', rows: 4,
    where: '/about/「关于本站」第一段。原来那里写着"这里还没有写自我介绍"那种占位句，已经清掉了。' },
  { box: '关于 / 关于我', group: 'about', key: 'tech', label: '「关于本站」的技术说明', rows: 4,
    where: '/about/「关于本站」第二段。句子里写 {repo} 的地方会变成 GitHub 那个链接。' },
  { box: '关于 / 关于我', group: 'about', key: 'subscribe', label: '「订阅」那一段', rows: 2,
    where: '/about/「订阅」那一段。句子里写 {rss} 的地方会变成 /rss.xml 那个链接。' },
  { box: '关于 / 关于我', group: 'aboutMe', key: 'empty', label: '关于我 · 还没写内容时', rows: 3,
    where: '/about-me/ 正文空着时显示的那句（编辑器「关于我」面板里写了正文就不显示）。' },
  { box: '关于 / 关于我', group: 'aboutMe', key: 'noAvatar', label: '关于我 · 还没传头像时', rows: 1,
    where: '/about-me/ 头像位空着时那行小字。' },

  { box: '列表页', group: 'posts', key: 'lead', label: '文章列表页 · 说明', rows: 1,
    where: '/posts/ 页头「共 N 篇。」后面那句。' },
  { box: '列表页', group: 'posts', key: 'empty', label: '文章列表页 · 一篇都没有时', rows: 1,
    where: '/posts/ 上一篇都没有时显示的那句。' },
  { box: '列表页', group: 'notes', key: 'lead', label: '手记列表页 · 说明', rows: 2,
    where: '/notes/ 页头提到「共 N 条」之前那句。' },
  { box: '列表页', group: 'notes', key: 'empty', label: '手记列表页 · 一条都没有时', rows: 1,
    where: '/notes/ 上一条手记都没有时显示的那句。' },
  { box: '列表页', group: 'archive', key: 'lead', label: '归档页 · 说明', rows: 1,
    where: '/archive/ 页头「全部 N 条记录」后面那句；留空就以句号收尾。' },
  { box: '列表页', group: 'tags', key: 'lead', label: '标签页 · 说明', rows: 1,
    where: '/tags/ 页头「一共 N 个标签。」后面那句。' },
  { box: '列表页', group: 'tags', key: 'empty', label: '标签页 · 一个标签都没有时', rows: 1,
    where: '/tags/ 上一个标签都没有时显示的那句。' },

  { box: '搜索页', group: 'search', key: 'lead', label: '页头那段说明', rows: 3,
    where: '/search/ 页头那段。' },
  { box: '搜索页', group: 'search', key: 'noscript', label: '没开 JavaScript 时的说明', rows: 3,
    where: '/search/ 那段 <noscript>（关掉 JavaScript 才看得见）。' },

  { box: '友链页', group: 'friends', key: 'lead', label: '页头那段', rows: 3,
    where: '/friends/ 页头那段。' },
  { box: '友链页', group: 'friends', key: 'empty', label: '一条友链都没有时', rows: 1,
    where: '/friends/ 空着时那句。' },

  { box: '版块页', group: 'board', key: 'childrenDone', label: '子页面都摆完了', rows: 1,
    where: '版块页「子页面」块里，所有子页面都被单独摆出来之后那句。' },
  { box: '版块页', group: 'board', key: 'childrenEmpty', label: '这一层没有子页面', rows: 1,
    where: '版块页「子页面」块里，这一层一个子页面都没有时那句。' },

  { box: '冰室精华', group: 'salon', key: 'empty', label: '没选时间轴时那句话', rows: 2,
    where: '/salon/ 左栏那句（编辑器「精华」面板里选了时间轴就不显示）。' },
];

/** src/data/site-copy.json 的草稿 */
let copyDraft = null;
/** 这一组有没有没保存的改动 */
let copyDirty = false;

async function loadSiteCopyDraft() {
  if (copyDraft) return copyDraft;
  const res = await fetch('/api/site-copy');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  copyDraft = data && typeof data === 'object' ? data : {};
  return copyDraft;
}

/** 草稿里某一格（顺手把组建出来；盘上文件缺组也不怕） */
function copyValue(group, key) {
  if (!copyDraft) copyDraft = {};
  if (!copyDraft[group] || typeof copyDraft[group] !== 'object') copyDraft[group] = {};
  return String(copyDraft[group][key] ?? '');
}

async function saveSiteCopy(btn, statusEl) {
  const was = btn.textContent;
  btn.disabled = true;
  btn.textContent = '正在保存…';
  statusEl.textContent = '正在保存…';
  statusEl.classList.remove('is-dirty');
  try {
    const res = await fetch('/api/site-copy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(copyDraft),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
    copyDirty = false;
    /* 拿服务端那份重新来：它按白名单收过一遍，界面上看到的必须和落盘的一致 */
    copyDraft = data.copy ?? null;
    renderCopyPanel();
    const liveStatus = els.copyEditor.querySelector('.wpanel__status') || statusEl;
    const said = `填了 ${data.filled ?? 0}/${data.total ?? COPY_FIELDS.length} 格`;
    if (data.built) {
      liveStatus.textContent = `已保存并重新构建（${data.ms} ms）· ${said}`;
      toast(`站点文案已保存并重新构建（${data.ms} ms）· ${said}；清空的格子对应的位置就不显示了`);
    } else {
      liveStatus.textContent = '已保存，但重新构建没成功';
      toast(`已保存，但重新构建没成功：${String(data.output || '').split('\n')[0]}`, true);
    }
  } catch (err) {
    statusEl.textContent = `出错了：${err.message}`;
    statusEl.classList.add('is-dirty');
    toast(`保存失败：${err.message}`, true);
  } finally {
    btn.disabled = false;
    btn.textContent = was;
  }
}

async function openCopyModal() {
  markWorkspaceActive('copy');
  els.copyModal.hidden = false;
  els.copyEditor.textContent = '正在读取…';
  try {
    await loadSiteCopyDraft();
  } catch (err) {
    els.copyEditor.textContent = `读取失败：${err.message}`;
    return;
  }
  renderCopyPanel();
}

function closeCopyModal() {
  els.copyModal.hidden = true;
}

function renderCopyPanel() {
  const { body, foot, status } = panelShell(els.copyEditor, {
    hint:
      '站点上那些「介绍 / 说明」句子都在这里（原来写死在页面代码里、你改不了的那些）。' +
      '**留空 = 那一块整块不显示**；句子里 {repo} / {rss} 这种花括号是占位符，别删掉。改完按「保存并重新构建」。',
    group: 'copy',
  });

  /* 按「在哪个位置」分组画（COPY_FIELDS 的顺序就是面板上的顺序） */
  let currentBox = null;
  let box = null;
  for (const f of COPY_FIELDS) {
    if (f.box !== currentBox) {
      currentBox = f.box;
      box = panelBox(f.box, '');
      body.appendChild(box);
    }
    const area = panelArea(copyValue(f.group, f.key), '留空 = 那一块不显示', f.rows, (v) => {
      copyDraft[f.group][f.key] = v;
      markPanelDirty(status, 'copy');
    });
    /* 验收脚本按这个属性找每一格（data-copy-field="group.key"） */
    area.dataset.copyField = `${f.group}.${f.key}`;
    area.dataset.copyId = `${f.group}.${f.key}`;
    box.appendChild(panelRow(f.label, area, f.where));
  }

  const filled = COPY_FIELDS.filter((f) => copyValue(f.group, f.key).trim()).length;
  foot.append(
    panelBtn('关闭面板', '关掉这个面板（没保存的改动留着，切回来还在）', () => openWorkspace('docs')),
    panelBtn('重新读取', '把盘上的值重新读一遍（没保存的改动会丢）', async () => {
      if (!confirm('重新读盘会丢掉还没保存的改动，确定吗？')) return;
      copyDraft = null;
      copyDirty = false;
      await loadSiteCopyDraft();
      renderCopyPanel();
    }),
    panelBtn('打开首页', '在新标签页打开预览站点的首页（要先构建过）', () => {
      window.open(`${PREVIEW_URL}/`, '_blank', 'noopener');
    }),
    panelBtn('保存并重新构建', '写进 src/data/site-copy.json 并重新构建站点', () =>
      saveSiteCopy(els.copySave, status), true, 'copy-save'),
  );
  els.copySave = $('copy-save');
  if (!status.textContent) status.textContent = `现在开着 ${filled}/${COPY_FIELDS.length} 格（清空的那几格在站点上不显示）`;
}

/* ==================================================================
   共享编辑器（2026-10-12）：协作 + 版本
   ------------------------------------------------------------------
   用户原话：
     「可以让我的 github 的 Collaborators 使用和我同款的编辑器 和我进行共创 …
       和跟铃忆机器人的联动一样 需要先拉取远端再推流以保证安全 并且因为可能会有
       多人实时同步进行编辑 所以最好可以在编辑器里实时提醒哪个用户何时进行了推流
       另外仅有我的编辑器需要加一个方便快捷可视化的版本回滚功能 以保证安全」

   这一块管四件事：
     · 我是谁        —— 这台机器的身份（显示谁、以及是不是站长）；
     · 推流动态      —— 谁 · 什么时候 · 改了什么（每分钟自动看一眼远端）；
     · 发布上线      —— 构建 → 提交 → **先拉** → 推（永不强推，见 tools/git/sync.mjs）；
     · 版本回滚      —— 只有站长：看历史 + 把内容退回某一版（往前加提交，不改写历史）。

   所有重活都在服务端那几个脚本里（tools/git/{whoami,activity,versions,sync}.mjs），
   这里只画界面、调接口 —— 和「拉远端」那条路一个规矩。
   ================================================================== */

/** 上一条"我看过的"动态时间（毫秒）。存 localStorage：刷新页面不该把没看过的当看过 */
const COLLAB_SEEN_KEY = 'local-editor:collab-seen-at';
/** 前台时多久看一次远端（服务端那边还有 45 秒的最小间隔，见 COLLAB_FETCH_GAP_MS） */
const ACTIVITY_POLL_MS = 60 * 1000;

/** 「刚刚 / 12 分钟前 / 昨天…」—— 动态列表里用 */
function timeAgo(iso) {
  const t = Date.parse(String(iso || ''));
  if (!t) return '';
  const diff = Date.now() - t;
  if (diff < 0) return '刚刚';
  if (diff < 60e3) return '刚刚';
  if (diff < 3600e3) return `${Math.max(1, Math.floor(diff / 60e3))} 分钟前`;
  if (diff < 12 * 3600e3) return `${Math.floor(diff / 3600e3)} 小时前`;
  const d = new Date(t);
  const p = (n) => String(n).padStart(2, '0');
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return `${sameYear ? '' : `${d.getFullYear()}-`}${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** 一条动态 / 一版历史前面的小头像（拿不到头像就用名字首字画一个圆） */
function avatarEl(person, size = 26) {
  const box = document.createElement('span');
  box.className = 'who__avatar';
  box.style.width = `${size}px`;
  box.style.height = `${size}px`;
  const name = String(person?.name || person?.login || '?');
  if (person?.avatar) {
    const img = document.createElement('img');
    img.src = person.avatar;
    img.alt = '';
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    box.appendChild(img);
  } else {
    box.textContent = name.slice(0, 1).toUpperCase();
  }
  box.title = person?.login ? `@${person.login}` : name;
  return box;
}

/** 「张三（你）」这一小段 */
function whoText(person, mine) {
  const label = person?.login || person?.name || '（没署名）';
  return `${label}${mine ? '（你）' : ''}`;
}

/* ---------------------------------------------------------------- 我是谁 */

/** 身份还没问出来时的重试（最多两次，见 loadCollabInfo） */
let collabRetryLeft = 2;
let collabRetryTimer = null;

async function loadCollabInfo() {
  try {
    const data = await apiGet('/api/collab/me');
    state.collab = data && data.ok !== false ? data : null;
  } catch {
    state.collab = null;
  }
  paintCollabBadges();
  /*
    第一次在这台机器上打开时，用户名可能还没问出来：服务端**故意不在请求里起 gh**
    （`gh api user` 是同步调用，会把整个编辑器堵好几秒），它改成在后台跑一次 CLI
    把 12 小时缓存写下来。所以这里过两三秒自己再问一次 —— 用户名一到位，
    「版本」面板（只有站长有）就会自己长出来，不用刷新页面。
    ⚠ 只重试两次：问不出来（没装 gh / 没填用户名）是正常情况，不能没完没了地轮询。
  */
  if (state.collab && !state.collab.me?.login && collabRetryLeft > 0) {
    collabRetryLeft -= 1;
    collabRetryTimer = setTimeout(() => { collabRetryTimer = null; void loadCollabInfo(); }, 2600);
  }
  /*
    「我是不是旧代码」：盘上的 server.mjs / tools/git/* 变了（= 拉到编辑器的新功能了），
    而**正在跑的这个进程还是旧的**（服务端代码是启动时 import 进来的）。
    这里提醒一次就够（每次打开页面都弹会烦），真正的解释和做法写在「协作」面板里。
  */
  if (state.collab?.editor?.stale && !state.editorStaleTold) {
    state.editorStaleTold = true;
    toast('编辑器拉到新代码了：关掉这个窗口重新双击 一起写.cmd 才会生效（界面刷新一下就是新的）');
  }
  return state.collab;
}

/* ---------------------------------------------------------------- 推流动态 */

function readSeenAt() {
  try {
    return Number(localStorage.getItem(COLLAB_SEEN_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}

function writeSeenAt(ms) {
  state.seenAt = ms;
  try {
    localStorage.setItem(COLLAB_SEEN_KEY, String(ms));
  } catch {
    /* 存不进去就只在这一次会话里算 */
  }
}

/** 还没看过的条数（自己推的不算"别人推流"） */
function unseenCommits() {
  const list = state.activity?.commits || [];
  const at = Number(state.seenAt || 0);
  return list.filter((c) => Number(c.time || 0) > at && !c.mine);
}

/**
 * 读一次动态。
 * @param {{fetch?:boolean, limit?:number, notify?:boolean}} opts
 */
async function refreshActivity({ fetch: wantFetch = false, limit = 15, notify = true } = {}) {
  const before = state.lastToastSha || '';
  let data = null;
  try {
    const qs = new URLSearchParams({ limit: String(limit) });
    if (wantFetch) qs.set('fetch', '1');
    data = await apiGet(`/api/git/activity?${qs.toString()}`);
  } catch {
    state.activity = null;
    paintCollabBadges();
    return null;
  }
  if (!data || data.ok === false) {
    state.activity = data || null;
    paintCollabBadges();
    return data;
  }
  state.activity = data;
  const unseen = unseenCommits();

  /*
    有新东西就弹一条 —— 只在"冒出来新的那一条"时弹（用 sha 记住上一次弹过谁），
    否则每分钟轮询一次就会每分钟弹一遍同样的话。
  */
  if (notify && unseen.length) {
    const top = unseen[0];
    if (top.sha !== before) {
      state.lastToastSha = top.sha;
      const who = top.author.login || top.author.name;
      const what = (top.panels || []).slice(0, 3).join('、') || '有内容更新';
      toast(`${who} 刚刚推流：${what}${top.mine ? '（你自己）' : ''}`);
    }
  }
  paintCollabBadges();
  return data;
}

/* ---------------------------------------------------------------- 发布上线 */

/** 顶栏两个按钮上的角标：动态有几条没看、本地有几份没发布 */
function paintCollabBadges() {
  const unseen = unseenCommits().length;
  if (els.activityDot) els.activityDot.hidden = unseen === 0;
  if (els.btnActivity) {
    els.btnActivity.classList.toggle('is-on', unseen > 0);
    els.btnActivity.title = unseen > 0
      ? `有 ${unseen} 条别人推流的动态还没看过（点开看看）`
      : '谁 · 什么时候 · 推了什么（别人推流了这里会亮）';
  }
  if (els.btnPublish) {
    const n = Array.isArray(state.git?.files) ? state.git.files.length : 0;
    els.btnPublish.textContent = n > 0 ? `发布上线 (${n})` : '发布上线';
    els.btnPublish.classList.toggle('is-on', n > 0);
    els.btnPublish.title = n > 0
      ? `这台机器改了 ${n} 份文件还没发布：提交 → 先拉远端 → 推上去`
      : '把本机的改动提交 → 先拉远端 → 推上去（现在没有没发布的改动）';
  }
}

/**
 * 发布上线：构建 → 提交 → 先拉 → 推。
 * 顺序和"永不强推"都在 tools/git/sync.mjs 里（和启动器、机器人同一条路）。
 */
async function doPublish({ ask = true, then } = {}) {
  if (state.publishing) return null;
  const files = Array.isArray(state.git?.files) ? state.git.files : [];
  if (ask && !confirm(
    '发布上线 = 把本机的改动提交，**先拉远端**（别人推的东西不会丢），再推上去。\n\n'
    + (files.length ? `这次有 ${files.length} 份文件要发。\n\n` : '现在没有没发布的改动，会只做一次"先拉后推"。\n\n')
    + '推上去之后 GitHub 会构建并上线（构建不过就不会上线）。继续吗？',
  )) return null;

  state.publishing = true;
  const btn = els.btnPublish;
  const was = btn ? btn.textContent : '';
  if (btn) {
    btn.disabled = true;
    btn.textContent = '发布中…';
  }
  try {
    const r = await apiPost('/api/git/publish', {});
    if (r?.ok) {
      const extra = r.jsonMerged?.length
        ? `（其中 ${r.jsonMerged.length} 份数据是和别人**自动合**的，谁的东西都没丢）`
        : '';
      toast(`已发布${r.build?.skipped ? '（这台机器没装构建环境，没在本地校验）' : ''}${extra}`);
    } else if (r?.code === 'build-failed') {
      alert(`本机构建没过，这次没有推流（线上还是上一版）：\n\n${r.error || ''}`);
      toast('构建没过，没有推流', true);
    } else if (r?.code === 'nothing') {
      toast('没有任何改动，不用发布');
    } else {
      alert(r?.message || r?.error || '这次没能发布，看看编辑器那个窗口里的日志。');
      toast('没能发布，原因见刚才那个弹窗', true);
    }
    await refreshPullBadge();
    await refreshActivity({ fetch: true });
    if (typeof then === 'function') await then(r);
    return r;
  } catch (err) {
    toast(`发布失败：${err.message}`, true);
    return null;
  } finally {
    state.publishing = false;
    if (btn) {
      btn.disabled = false;
      btn.textContent = was;
    }
    paintCollabBadges();
  }
}

/* ---------------------------------------------------------------- 协作面板 */

let collabDraft = { login: '', name: '', email: '' };

async function openCollabModal() {
  markWorkspaceActive('collab');
  els.collabModal.hidden = false;
  els.collabEditor.textContent = '正在读取…';
  await loadCollabInfo();
  /* 打开面板 = 看过动态了 */
  const newest = (state.activity?.commits || [])[0];
  writeSeenAt(Math.max(Number(state.seenAt || 0), Number(newest?.time || 0)));
  await refreshActivity({ fetch: true, limit: 20 });
  paintCollabBadges();
  renderCollabPanel();
}

function closeCollabModal() {
  els.collabModal.hidden = true;
}

function renderCollabPanel() {
  const { body, foot, status } = panelShell(els.collabEditor, {
    hint:
      '这个面板管三件事：现在这台机器是谁、别人刚推了什么、你这边改的东西怎么安全地推上去。'
      + '推流永远是**先拉远端再推**，永不强推 —— 谁的内容都不会被覆盖。',
    group: '',
  });

  const me = state.collab?.me || null;
  collabDraft = {
    login: me?.login || collabDraft.login || '',
    name: me?.name || collabDraft.name || '',
    email: me?.email || collabDraft.email || '',
  };

  /*
    拉到编辑器的新代码了（盘上的 server.mjs / tools/git/* 变了），但**正在跑的进程还是旧的**：
    摆在最上面说清楚，别让人回头去猜"怎么界面变了、按钮点了没反应"。
    为什么不自动重启：面板里没保存的草稿都在内存里（见 server.mjs 的 editorCodeState 那段）。
  */
  const ed = state.collab?.editor;
  if (ed?.stale) {
    const warn = document.createElement('p');
    warn.className = 'hint nv-stale';
    warn.dataset.editorStale = '1';
    warn.textContent = `⚠ ${ed.restartHint}变了的是：${(ed.changed || []).join('、')}`
      + '（界面文件是每次现读盘的，刷新页面就是新的；服务端那几份必须重启进程。）';
    body.appendChild(warn);
  }

  /* ---------- 我是谁 ---------- */
  const whoBox = panelBox('我是谁', '用户名决定两件事：推流动态里显示的是谁，以及这台机器有没有「版本」回滚面板（只有站长有）。');
  const idRow = document.createElement('div');
  idRow.className = 'who';
  idRow.appendChild(avatarEl({ name: collabDraft.name || collabDraft.login, avatar: me?.avatar, login: me?.login }, 40));
  const idText = document.createElement('div');
  idText.className = 'who__text';
  const idName = document.createElement('strong');
  idName.textContent = collabDraft.login || collabDraft.name || '（还没填用户名）';
  const idSub = document.createElement('span');
  idSub.className = 'hint';
  idSub.textContent = me
    ? `身份来源：${[me.source?.login && `用户名（${me.source.login}）`, me.source?.name && '名字', me.source?.email && '邮箱'].filter(Boolean).join(' / ') || '本机文件'}`
    : '还没读到身份';
  idText.append(idName, idSub);
  if (me?.owner === true) {
    const tag = document.createElement('span');
    tag.className = 'tag tag--owner';
    tag.textContent = '站长';
    idText.appendChild(tag);
  } else if (me?.owner === null) {
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.textContent = '身份未知';
    idText.appendChild(tag);
  } else if (me?.owner === false) {
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.textContent = '协作者';
    idText.appendChild(tag);
  }
  idRow.appendChild(idText);
  whoBox.appendChild(idRow);

  for (const [key, label, hint, ph] of [
    ['login', 'GitHub 用户名', '和仓库所属者一致时，这台机器才会出现「版本」回滚面板', '例如 Chenxu-MarshEco'],
    ['name', '显示名', '只影响界面上怎么称呼你（提交署名跟着你本机的 git 配置走）', '例如 阿煦'],
    ['email', '邮箱', '用来认「哪一条提交是我推的」；留空也能用', '例如 you@example.com'],
  ]) {
    const input = boardInput(collabDraft[key], ph, (v) => { collabDraft[key] = v; });
    input.dataset.collabField = key;
    whoBox.appendChild(panelRow(label, input, hint));
  }
  /*
    「这台机器就是站长」：只有一种情况需要它 —— origin 不是 GitHub 地址
    （本地克隆 / 镜像 / 自己搭的 git 服务），那时从地址里认不出仓库所属者。
    gh / git config 也问不出来的时候，让人自己声明一句，比显示成"你是协作者"强。
  */
  const ownerBox = document.createElement('label');
  ownerBox.className = 'checkrow';
  const ownerTick = document.createElement('input');
  ownerTick.type = 'checkbox';
  ownerTick.id = 'collab-owner';
  ownerTick.checked = me?.owner === true && me?.ownerSource === 'identity';
  ownerTick.dataset.collabField = 'owner';
  ownerTick.addEventListener('change', async () => {
    ownerTick.disabled = true;
    try {
      const r = await apiPost('/api/collab/me', { owner: ownerTick.checked ? true : null });
      state.collab = r;
      toast(ownerTick.checked ? '已把这台机器标成站长（「版本」面板会出现）' : '已撤销"我是站长"的声明');
      /* 工作台里有没有「版本」这一项跟着变，两个入口都要重画 */
      buildHubMenu();
      paintWorkspaceSwitch();
      paintCollabBadges();
      renderCollabPanel();
    } catch (err) {
      ownerTick.checked = !ownerTick.checked;
      toast(`没改成：${err.message}`, true);
    } finally {
      ownerTick.disabled = false;
    }
  });
  const ownerTextEl = document.createElement('span');
  ownerTextEl.textContent = '这台机器就是站长';
  const ownerHint = document.createElement('span');
  ownerHint.className = 'hint';
  ownerHint.textContent = state.collab?.ownerUnknown
    ? '（origin 不是 GitHub 地址，认不出仓库所属者 —— 你是站长的话就勾上）'
    : '（一般不用手动勾：用户名和仓库所属者一对上就会自动认出来）';
  ownerBox.append(ownerTick, ownerTextEl, ownerHint);
  whoBox.appendChild(ownerBox);
  body.appendChild(whoBox);

  /* ---------- 推流动态 ---------- */
  const act = state.activity;
  const behind = Number(state.git?.behind || 0);
  const actBox = panelBox(
    '推流动态',
    '谁 · 什么时候 · 改了什么。它是读 git 提交记录来的（不新开服务器）：编辑器每分钟静默探一次远端，'
    + '所以最多晚一分钟。',
  );
  const head = document.createElement('div');
  head.className = 'stackrow';
  const headText = document.createElement('span');
  headText.className = 'hint';
  headText.textContent = act
    ? (behind > 0
      ? `远端还有 ${behind} 个提交没拉到本机。`
      : '本机已经是最新的。')
      + (act.stale ? '（最近一次探远端没成功，下面这份可能不是最新的）' : '')
    : '还没读到动态。';
  head.appendChild(headText);
  head.append(
    panelBtn('现在看看', '立刻去探一次远端，然后重新读动态', async () => {
      await refreshActivity({ fetch: true, limit: 20 });
      renderCollabPanel();
    }),
    panelBtn(behind > 0 ? `拉下来（${behind}）` : '拉远端', '快进拉取远端的新内容（不合并、不会覆盖你本地的改动）', async () => {
      await doPullRemote();
      await refreshActivity({ fetch: true, limit: 20 });
      renderCollabPanel();
    }),
  );
  actBox.appendChild(head);

  const list = document.createElement('ul');
  list.className = 'feed';
  for (const c of (act?.commits || []).slice(0, 20)) {
    const li = document.createElement('li');
    li.className = `feed__item${c.mine ? ' is-mine' : ''}`;
    li.dataset.sha = c.sha;
    li.appendChild(avatarEl(c.author, 26));
    const main = document.createElement('div');
    main.className = 'feed__main';
    const line1 = document.createElement('div');
    line1.className = 'feed__line1';
    const who = document.createElement('strong');
    who.textContent = whoText(c.author, c.mine);
    const when = document.createElement('span');
    when.className = 'hint';
    when.textContent = timeAgo(c.iso);
    line1.append(who, when);
    const line2 = document.createElement('div');
    line2.className = 'feed__what';
    line2.textContent = (c.panels || []).slice(0, 4).join('、') || '（没列改了什么）';
    main.append(line1, line2);
    if (c.title) {
      const t = document.createElement('div');
      t.className = 'hint feed__title';
      t.textContent = c.title;
      main.appendChild(t);
    }
    if (c.relayed) {
      const t = document.createElement('div');
      t.className = 'hint';
      t.textContent = `（由 ${c.committer.name} 合进来推上去的）`;
      main.appendChild(t);
    }
    li.appendChild(main);
    list.appendChild(li);
  }
  if (!list.children.length) {
    const li = document.createElement('li');
    li.className = 'hint';
    li.textContent = '还没有读到动态（可能这个仓库还没有提交，或者最近一次探远端没成功）。';
    list.appendChild(li);
  }
  actBox.appendChild(list);
  body.appendChild(actBox);

  /* ---------- 发布上线 ---------- */
  const files = Array.isArray(state.git?.files) ? state.git.files : [];
  const pubBox = panelBox('发布上线', '顺序是固定的：先在本机构建一遍（构建不过就不推）→ 提交 → **先拉远端** → 推上去。'
    + '协作者的推送会直接上线（发布门卫按人放行，见 tools/publish/trusted.json），不需要谁点同意。');
  const pubLine = document.createElement('p');
  pubLine.className = 'hint';
  pubLine.textContent = files.length
    ? `这台机器有 ${files.length} 份文件还没发布：`
    : '现在没有没发布的改动。';
  pubBox.appendChild(pubLine);
  if (files.length) {
    const ul = document.createElement('ul');
    ul.className = 'filelist';
    for (const f of files.slice(0, 40)) {
      const li = document.createElement('li');
      li.textContent = f;
      ul.appendChild(li);
    }
    if (files.length > 40) {
      const li = document.createElement('li');
      li.className = 'hint';
      li.textContent = `……另外还有 ${files.length - 40} 份`;
      ul.appendChild(li);
    }
    pubBox.appendChild(ul);
  }
  const env = state.collab?.buildEnv;
  const envLine = document.createElement('p');
  envLine.className = 'hint';
  envLine.textContent = env === false
    ? '⚠ 这台机器没装构建依赖（node_modules），本地不会构建；推上去之后 GitHub 会构建一次，'
      + '构建不过就不会上线。想看本地预览就在仓库目录里跑一次 pnpm install。'
    : '本机有构建环境，推送前会先构建一遍把错误摁在本地。';
  pubBox.appendChild(envLine);
  body.appendChild(pubBox);

  /* ---------- 这台机器 ---------- */
  const infoBox = panelBox('这台机器', '');
  const origin = state.collab?.origin;
  const dl = document.createElement('dl');
  dl.className = 'kv';
  const kv = (k, v) => {
    const dt = document.createElement('dt');
    dt.textContent = k;
    const dd = document.createElement('dd');
    dd.textContent = v;
    dl.append(dt, dd);
  };
  kv('远端仓库', origin?.owner ? `${origin.owner}/${origin.repo}` : '（没连到 GitHub）');
  kv('仓库所属者', origin?.owner || '（未知）');
  kv('身份文件', state.collab?.me?.identityFile || '（未知）');
  kv('构建环境', env ? '有' : '没有');
  infoBox.appendChild(dl);
  body.appendChild(infoBox);

  foot.append(
    panelBtn('关闭面板', '关掉这个面板', () => openWorkspace('docs')),
    panelBtn('发布上线', '构建 → 提交 → 先拉远端 → 推上去', () => doPublish({ ask: true, then: () => renderCollabPanel() }), true, 'collab-publish'),
  );
  status.textContent = me
    ? `你是 ${me.login || me.name}${me.owner === true ? '（站长）' : me.owner === false ? '（协作者）' : ''}`
    : '还没读到身份';
}

/* ---------------------------------------------------------------- 版本（仅站长） */

let versionsList = null;
let versionsPicked = '';
let versionsDetail = null;
let versionsPickedFile = '';
let versionsScope = 'data';

async function openVersionsModal() {
  markWorkspaceActive('versions');
  els.versionsModal.hidden = false;
  els.versionsEditor.textContent = '正在读取历史…';
  await loadVersions();
  /*
    默认选中最新那一版并**立刻**把它改了什么都读出来：
    只列一个列表、右边空白，看着像坏了（第一次就是这么写的，冒烟时才看出来）。
  */
  if (versionsPicked && versionsDetail?.sha !== versionsPicked) await loadVersionDetail(versionsPicked);
  renderVersionsPanel();
}

function closeVersionsModal() {
  els.versionsModal.hidden = true;
}

async function loadVersions() {
  try {
    const data = await apiGet(`/api/versions?limit=30&scope=${versionsScope}`);
    versionsList = data;
  } catch (err) {
    versionsList = { ok: false, error: err.message, commits: [] };
  }
  if (!versionsPicked && versionsList?.commits?.length) versionsPicked = versionsList.commits[0].sha;
  return versionsList;
}

async function loadVersionDetail(sha) {
  versionsPicked = sha;
  versionsPickedFile = '';
  versionsDetail = null;
  try {
    versionsDetail = await apiGet(`/api/versions/detail?sha=${encodeURIComponent(sha)}`);
  } catch (err) {
    versionsDetail = { ok: false, error: err.message };
  }
  return versionsDetail;
}

function renderVersionsPanel() {
  const { body, foot, status } = panelShell(els.versionsEditor, {
    hint:
      '这里是这个仓库的提交历史（默认只看和内容有关的那些）。选一版 → 看它到底改了什么字段 → 回滚。'
      + '回滚是**往前加一个新提交**把改动抵消掉，不改写历史、也永不强推 —— 所以回滚本身还能再回滚回来。',
    group: '',
  });

  /* ---------- 选一版 ---------- */
  const listBox = panelBox('选一版', versionsScope === 'data'
    ? '只列和内容有关的提交（数据 / 文章 / 图片 / 存档）。改代码的提交不在这儿。'
    : '连改代码的提交也一起列出来了。');
  const bar = document.createElement('div');
  bar.className = 'stackrow';
  bar.append(
    panelBtn(versionsScope === 'data' ? '连代码提交也列' : '只看内容提交', '切换列表的范围', async () => {
      versionsScope = versionsScope === 'data' ? 'all' : 'data';
      versionsPicked = '';
      versionsDetail = null;
      await loadVersions();
      if (versionsPicked) await loadVersionDetail(versionsPicked);
      renderVersionsPanel();
    }),
    panelBtn('重新读取', '把历史重新读一遍', async () => {
      await loadVersions();
      if (versionsPicked && versionsDetail?.sha !== versionsPicked) await loadVersionDetail(versionsPicked);
      renderVersionsPanel();
    }),
  );
  listBox.appendChild(bar);

  const ul = document.createElement('ul');
  ul.className = 'vlist';
  for (const c of versionsList?.commits || []) {
    const li = document.createElement('li');
    li.className = `vlist__item${c.sha === versionsPicked ? ' is-picked' : ''}`;
    li.dataset.sha = c.sha;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'vlist__btn';
    const l1 = document.createElement('span');
    l1.className = 'vlist__line1';
    const sha = document.createElement('code');
    sha.textContent = c.short;
    const when = document.createElement('span');
    when.textContent = timeAgo(c.iso);
    const who = document.createElement('span');
    who.textContent = c.author.name;
    const stat = document.createElement('span');
    stat.className = 'hint';
    stat.textContent = `+${c.stat.add}/-${c.stat.del}`;
    l1.append(sha, who, when, stat);
    const l2 = document.createElement('span');
    l2.className = 'vlist__line2';
    l2.textContent = (c.panels || []).slice(0, 4).join('、') || '（没列改了什么）';
    const l3 = document.createElement('span');
    l3.className = 'hint vlist__line3';
    l3.textContent = c.title || '';
    btn.append(l1, l2, l3);
    btn.addEventListener('click', async () => {
      await loadVersionDetail(c.sha);
      renderVersionsPanel();
    });
    li.appendChild(btn);
    ul.appendChild(li);
  }
  if (!ul.children.length) {
    const li = document.createElement('li');
    li.className = 'hint';
    li.textContent = versionsList?.ok === false ? `读不到历史：${versionsList.error}` : '没有读到历史。';
    ul.appendChild(li);
  }
  listBox.appendChild(ul);
  body.appendChild(listBox);

  /* ---------- 这一版改了什么 ---------- */
  const d = versionsDetail;
  const dBox = panelBox('这一版改了什么', d?.ok
    ? `${d.short} · ${d.iso ? d.iso.replace('T', ' ').slice(0, 16) : ''} · ${d.author.name}`
    : '在上面选一版，这里会列出它改过的每一份文件 —— JSON 数据会精确到字段。');
  if (d?.ok) {
    for (const f of d.files) {
      const box = document.createElement('div');
      box.className = 'vdiff';
      const head = document.createElement('div');
      head.className = 'vdiff__head';
      const pick = document.createElement('input');
      pick.type = 'radio';
      pick.name = 'vdiff-file';
      pick.checked = versionsPickedFile === f.file;
      pick.addEventListener('change', () => { versionsPickedFile = f.file; renderVersionsPanel(); });
      const name = document.createElement('code');
      name.textContent = f.file;
      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = f.panel;
      const num = document.createElement('span');
      num.className = 'hint';
      num.textContent = `+${f.add ?? '—'}/-${f.del ?? '—'}`;
      head.append(pick, name, tag, num);
      box.appendChild(head);
      if (f.note) {
        const p = document.createElement('p');
        p.className = 'hint';
        p.textContent = f.note;
        box.appendChild(p);
      }
      if (f.changes?.length) {
        const cl = document.createElement('ul');
        cl.className = 'changelist';
        for (const c of f.changes.slice(0, 20)) {
          const li = document.createElement('li');
          const path = document.createElement('code');
          path.textContent = c.path;
          const arrow = document.createElement('span');
          arrow.className = `chg chg--${c.kind}`;
          arrow.textContent = `${c.before} → ${c.after}`;
          li.append(path, arrow);
          cl.appendChild(li);
        }
        if (f.changes.length > 20) {
          const li = document.createElement('li');
          li.className = 'hint';
          li.textContent = `……这一份还有 ${f.changes.length - 20} 处（回滚是按整份来的，都会一起回去）`;
          cl.appendChild(li);
        }
        box.appendChild(cl);
      }
      dBox.appendChild(box);
    }
  }
  body.appendChild(dBox);

  foot.append(
    panelBtn('关闭面板', '关掉这个面板', () => openWorkspace('docs')),
    panelBtn('只恢复选中的那份数据', '把选中的这份文件变回这一版的样子（其它文件不动）', () => doRollback('file'), false),
    panelBtn('撤销这一次', '只把选中的这一次提交抵消掉（之后别人的改动不动）', () => doRollback('commit')),
    panelBtn('恢复到这一版', '把内容恢复成这一版的样子（之后所有改动都抵消掉），然后立刻推流上线', () => doRollback('to'), true, 'ver-rollback'),
  );
  status.textContent = d?.ok
    ? `选中的是 ${d.short}${versionsPickedFile ? ` · ${versionsPickedFile}` : ''}`
    : '还没选版本';
}

/**
 * 回滚 —— **只有站长**（服务端还会再挡一道：不是站长直接 403）。
 * 回滚完会接着构建 + 发布上线（和「发布上线」同一条路）。
 */
async function doRollback(mode) {
  if (state.rollingBack) return;
  const sha = versionsPicked;
  if (!sha) {
    toast('先在上面选一版', true);
    return;
  }
  const d = versionsDetail;
  const what = mode === 'file'
    ? `把 ${versionsPickedFile || '（还没选文件）'} 恢复成 ${d?.short || sha.slice(0, 7)} 那一版的样子`
    : mode === 'commit'
      ? `把 ${d?.short || sha.slice(0, 7)} 这一次的改动抵消掉`
      : `把内容恢复到 ${d?.short || sha.slice(0, 7)} 那一版（之后所有改动都会一起抵消）`;
  if (mode === 'file' && !versionsPickedFile) {
    toast('先在下面那份文件前面点一下圆点', true);
    return;
  }
  if (!confirm(
    `${what}，然后**立刻推流上线**。\n\n`
    + '回滚是往前加一个新提交（不改写历史、不强推），所以这一步本身也能再回滚回来。\n'
    + '动手之前，本机没发布的改动会先被存成一个提交（"回滚前的现场"），不会丢。\n\n继续吗？',
  )) return;

  state.rollingBack = true;
  const btn = $('ver-rollback');
  const was = btn ? btn.textContent : '';
  if (btn) {
    btn.disabled = true;
    btn.textContent = '回滚中…';
  }
  try {
    const r = await apiPost('/api/versions/rollback', { sha, mode, file: versionsPickedFile });
    if (r?.ok) {
      toast(`已回滚并发布上线（改了 ${(r.changed || []).length} 份文件）`);
    } else if (r?.code === 'build-failed') {
      alert(`文件已经回滚，但本机构建没过，**没有推流**（线上还是原样）：\n\n${r.error || ''}`);
    } else {
      alert(r?.message || r?.error || '回滚没成功，看看编辑器那个窗口的日志。');
      toast('回滚没成功', true);
    }
    await refreshPullBadge();
    await refreshActivity({ fetch: true });
    await loadVersions();
    if (versionsPicked) await loadVersionDetail(versionsPicked);
    renderVersionsPanel();
    return r;
  } catch (err) {
    toast(`回滚失败：${err.message}`, true);
    return null;
  } finally {
    state.rollingBack = false;
    if (btn) {
      btn.disabled = false;
      btn.textContent = was;
    }
  }
}

/* ---------------------------------------------------------------- 轮询 */

/**
 * 前台时每分钟看一眼远端：有新提交就亮角标 + 弹一条提示。
 * 页面在后台时不做（浏览器本来就限流，而且没必要）。
 */
function startCollabPolling() {
  if (state.collabTimer) return;
  state.collabTimer = setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    void refreshPullBadge();
    void refreshActivity({ fetch: true, limit: 20 });
  }, ACTIVITY_POLL_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void refreshActivity({ fetch: true, limit: 20 });
  });
}

/** 开机时读一次身份（决定「版本」面板要不要出现），再读一次动态 */
async function bootCollab() {
  state.seenAt = readSeenAt();
  await loadCollabInfo();
  await refreshActivity({ limit: 20 });
  startCollabPolling();
}

/* ---------- 关于我 ---------- */


async function openAboutModal() {
  if (!(await openWidgetPanel('about', els.aboutModal, els.aboutEditor))) return;
  renderAboutPanel();
}

function closeAboutModal() {
  els.aboutModal.hidden = true;
}

function renderAboutPanel() {
  const about = widgetsDraft.about;
  const { body, foot, status } = panelShell(els.aboutEditor, {
    hint:
      '左上角那个小圆片和 /about-me/ 页面都读这一份：avatar 是那个圆形头像，text 是页面里那段自我介绍（支持 Markdown）。',
    group: 'widgets',
  });

  const box = panelBox('头像', '存到 /img/uploads/ 下。没传的话页面上画一个带塔吊的占位圆。');
  /* 地址框和缩略图是同一个值的两个入口，所以互相同步（见 imageSlot 的 onValue / sync） */
  const avatarInput = boardInput(about.avatar ?? '', '/img/uploads/xxx.png 或 https://…', () => {});
  const slot = imageSlot({
    label: '头像',
    getValue: () => about.avatar,
    setValue: (v) => { about.avatar = v; },
    onValue: (v) => { avatarInput.value = v; },
    onChanged: () => markPanelDirty(status, 'widgets'),
    hint: '建议正方形；圆形裁剪是页面那边做的。',
  });
  // slot 建好了才挂这个回调（不然是 TDZ 里的 slot，一敲字就抛错）
  avatarInput.addEventListener('input', () => {
    slot.sync(avatarInput.value, true);
    markPanelDirty(status, 'widgets');
  });
  box.appendChild(panelRow('头像图', slot.el));
  box.appendChild(
    panelRow('头像地址', avatarInput, '也可以从别处拖一张图进来，或者直接把链接粘在这里。')
  );
  body.appendChild(box);

  const texts = panelBox('文字');
  texts.appendChild(
    panelRow(
      '标题',
      boardInput(about.title ?? '', '关于我', (v) => {
        about.title = v;
        markPanelDirty(status, 'widgets');
      }),
      '页头那个圆片的提示文字，也是 /about-me/ 页面上的大标题。不能留空。',
    )
  );
  texts.appendChild(
    panelRow(
      '正文',
      panelArea(about.text ?? '', '支持 **粗体**、[链接](地址)、- 列表、## 小标题', 12, (v) => {
        about.text = v;
        markPanelDirty(status, 'widgets');
      }),
      'Markdown，和文章正文一个写法（行内图片也认）。',
    )
  );
  texts.appendChild(
    panelRow(
      '跳转地址',
      linkField(about.href ?? '', '/about-me/', (v) => {
        about.href = v;
        markPanelDirty(status, 'widgets');
      }, { anchor: true }),
      '页头那个小圆片点一下去哪，默认 /about-me/。',
    )
  );
  body.appendChild(texts);

  foot.append(
    panelBtn('关闭面板', '关掉这个面板（没保存的改动留着，切回来还在）', () => openWorkspace('docs')),
    panelBtn('打开 /about-me/', '在新标签页打开预览站点里的这一页（要先构建过）', () => {
      window.open(`${PREVIEW_URL}/about-me/`, '_blank', 'noopener');
    }),
    panelBtn('保存并重新构建', '写进 src/data/home-widgets.json 并重新构建站点', () =>
      saveWidgets(els.aboutSave, status, 'about'), true, 'about-save'),
  );
  els.aboutSave = $('about-save');
}

/* ---------------------------------------------------------------
   曼沫砾总线（src/data/announcements.json）—— 本站的公告栏

   用户 2026-10-06：
     「在甬城晴雨下方 涣源溪水钟上方插入新板块：曼沫砾总线 这个板块是本站的公告栏
      可以在编辑器内填写公告 填写后最新的几条可以显示在这个板块内 而点开板块则可以
      看到所有的历史公告 公告分为两种：事项公告和更新提醒公告。事项公告应当和文章手记
      一样 可以编写具体的内容 在鼠标点击标题后直接进入这一页公告文章内容
      而更新公告则是只有标题和跳转链接」

   一个面板管完，因为两种公告就住在一个文件里：
     notice  事项公告：标题 / 日期 / 正文（Markdown）/ 可选封面 —— 站点按它生成一页
     update  更新提醒：标题 / 日期 / 跳转地址 —— 站点不生成页面，点标题直接跳过去

   改动先落在 announceDraft 里（面板重画、切走再切回来都不丢），按「保存并重新构建」
   才写盘 —— 和精华 / 冰山图 / 那几个首页面板一个规矩。

   ⚠ 日期用 dateField（和日历事件、时间轴同一个控件），
     地址规则（/zongxian/<id>/）和站点那边算的是同一套（src/utils/announce.ts）——
     面板上「打开这一条」要是算错了，就是把人带到一个 404 上。
   --------------------------------------------------------------- */

/** src/data/announcements.json 的草稿 */
let announceDraft = null;
/** 这一组有没有没保存的改动 */
let announceDirty = false;
/** 正在写的那一条：'' = 表单没开 / 'new' = 新增到一半 / 别的 = 那条公告的 id */
let annEditing = '';
/** 新增到一半的那一条（还没进 items，按「取消」就当没发生过） */
let annNewItem = null;

const ANN_KIND_LABEL = { notice: '事项公告', update: '更新提醒' };

/** 本地日期 -> YYYY-MM-DD（不能用 toISOString：那是 UTC，晚上会差一天） */
function annToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

async function loadAnnouncements() {
  if (announceDraft) return announceDraft;
  const res = await fetch('/api/announcements');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  announceDraft = data && typeof data === 'object' ? data : {};
  if (!Array.isArray(announceDraft.items)) announceDraft.items = [];
  return announceDraft;
}

/** 这一条在站内的地址。事项公告进它自己那一页；更新提醒就是它填的地址 */
function annHref(item) {
  if (item.kind === 'update') return String(item.href ?? '').trim();
  return item.id ? `/zongxian/${item.id}/` : '';
}

async function saveAnnouncements(btn, statusEl) {
  const was = btn.textContent;
  btn.disabled = true;
  btn.textContent = '正在保存…';
  statusEl.textContent = '正在保存…';
  statusEl.classList.remove('is-dirty');
  try {
    const res = await fetch('/api/announcements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(announceDraft),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
    announceDirty = false;
    annEditing = '';
    annNewItem = null;
    /* 拿服务端那份重新来过：它补过 id、排过序，界面上看到的必须和落盘的一致 */
    announceDraft = null;
    await loadAnnouncements();
    renderAnnouncePanel();
    /*
      ⚠ 重新画过之后面板里那个状态栏是**新元素**（panelShell 每次重画都造一个），
      手里这个旧的已经不在 DOM 里 —— 还往上写字的话界面上什么都看不见
      （状态栏永远空着，看着像"没保存成功"）。所以重新取一次。
    */
    const liveStatus = els.annEditor.querySelector('.wpanel__status') || statusEl;
    const d = data.dropped ?? {};
    const lost = [];
    if (d.noTitle) lost.push(`${d.noTitle} 条没写标题`);
    if (d.badDate) lost.push(`${d.badDate} 条日期不合法`);
    if (d.items) lost.push(`${d.items} 条形不成条目`);
    const c = data.counts ?? {};
    if (data.built) {
      liveStatus.textContent = `已保存并重新构建（${data.ms} ms）`;
      toast(
        `公告已保存并重新构建（${data.ms} ms）：共 ${c.items ?? 0} 条（事项 ${c.notice ?? 0} / 更新 ${c.update ?? 0}）` +
          (lost.length ? `；有 ${lost.join('、')} 被丢掉` : '')
      );
    } else {
      liveStatus.textContent = '已保存，但重新构建没成功';
      toast(`已保存，但重新构建没成功：${String(data.output || '').split('\n')[0]}`, true);
    }
  } catch (err) {
    statusEl.textContent = `出错了：${err.message}`;
    statusEl.classList.add('is-dirty');
    toast(`保存失败：${err.message}`, true);
  } finally {
    btn.disabled = false;
    btn.textContent = was;
  }
}

async function openAnnounceModal() {
  markWorkspaceActive('announce');
  els.announceModal.hidden = false;
  els.annEditor.textContent = '正在读取…';
  try {
    await loadAnnouncements();
  } catch (err) {
    els.annEditor.textContent = `读取失败：${err.message}`;
    return;
  }
  renderAnnouncePanel();
}

function closeAnnounceModal() {
  els.announceModal.hidden = true;
}

function renderAnnouncePanel() {
  const ann = announceDraft;
  const { body, foot, status } = panelShell(els.annEditor, {
    hint:
      '首页那一块只显示最新的几条（条数在下面设）。事项公告有正文，点标题进它自己那一页；' +
      '更新提醒只有标题和一个去处，点标题直接跳过去。排序一律按日期倒序，同一天按这个清单里的先后。',
    group: 'announce',
  });

  /* ---------------- 这一块自己的名字 ---------------- */
  const head = panelBox('这一块', '首页那张卡和 /zongxian/ 公告栏页都用这里的名字。');
  head.appendChild(
    panelRow(
      '标题',
      boardInput(ann.title ?? '', '曼沫砾总线', (v) => {
        ann.title = v;
        markPanelDirty(status, 'announce');
      }),
      '不能留空。'
    )
  );
  head.appendChild(
    panelRow(
      '副标题',
      boardInput(ann.subtitle ?? '', '花涧堂的公告栏', (v) => {
        ann.subtitle = v;
        markPanelDirty(status, 'announce');
      }),
      '显示在公告栏页顶上那一段说明里。'
    )
  );
  const latestInput = document.createElement('input');
  latestInput.type = 'number';
  latestInput.min = '1';
  latestInput.max = '20';
  latestInput.className = 'input input--sm';
  latestInput.value = String(ann.latest ?? 5);
  latestInput.addEventListener('input', () => {
    ann.latest = Number(latestInput.value) || 5;
    markPanelDirty(status, 'announce');
  });
  head.appendChild(panelRow('首页显示几条', latestInput, '1~20，默认 5。'));
  body.appendChild(head);

  /* ---------------- 公告清单 ---------------- */
  const listBox = panelBox(`公告 · ${ann.items.length} 条`, '清单就是站点上的顺序（日期倒序）。');
  const bar = document.createElement('div');
  bar.className = 'wann__toolbar';
  bar.append(
    panelBtn(
      '＋ 事项公告',
      '写一条有正文的公告：点标题进它自己那一页',
      () => {
        annNewItem = { id: '', kind: 'notice', date: annToday(), title: '', body: '', cover: '', href: '' };
        annEditing = 'new';
        renderAnnouncePanel();
      },
      true
    ),
    panelBtn('＋ 更新提醒', '只有标题和一个去处的那种：点标题直接跳过去', () => {
      annNewItem = { id: '', kind: 'update', date: annToday(), title: '', body: '', cover: '', href: '' };
      annEditing = 'new';
      renderAnnouncePanel();
    })
  );
  listBox.appendChild(bar);

  const rows = document.createElement('div');
  rows.className = 'wann__rows';
  /* 表单排在最上面：正在写的这一条一眼就能看见（和精华 / 冰山那套一样） */
  if (annEditing === 'new' && annNewItem) annForm(rows, annNewItem, true, status);
  else if (annEditing) {
    const editing = ann.items.find((it) => it.id === annEditing);
    if (editing) annForm(rows, editing, false, status);
  }
  /* 显示顺序 = 站点上的顺序（日期倒序；同一天保持清单里的先后） */
  const shown = ann.items
    .map((it, i) => ({ it, i }))
    /* 和站点一致：置顶优先，其次日期倒序、同一天保持清单顺序 */
    .sort((a, b) => (a.it.pinned !== b.it.pinned ? (a.it.pinned ? -1 : 1) : (a.it.date === b.it.date ? a.i - b.i : a.it.date < b.it.date ? 1 : -1)))
    .map((x) => x.it);
  if (!shown.length) {
    listBox.appendChild(iceHint('还没有公告 —— 点上面那两颗按钮写第一条。'));
  } else {
    for (const it of shown) rows.appendChild(annRow(it, status));
  }
  listBox.appendChild(rows);
  body.appendChild(listBox);

  /* ---------------- 底栏 ---------------- */
  const sum = document.createElement('span');
  sum.className = 'wann__sum';
  const notice = ann.items.filter((i) => i.kind === 'notice').length;
  sum.textContent = `${ann.items.length} 条（事项 ${notice} / 更新 ${ann.items.length - notice}）`;
  foot.append(
    sum,
    panelBtn('关闭面板', '关掉这个面板（没保存的改动留着，切回来还在）', () => openWorkspace('docs')),
    panelBtn('打开 /zongxian/', '在新标签页打开公告栏那一页（要先构建过）', () => {
      window.open(`${PREVIEW_URL}/zongxian/`, '_blank', 'noopener');
    }),
    panelBtn('保存并重新构建', '写进 src/data/announcements.json 并重新构建站点', () =>
      saveAnnouncements(els.annSave, status), true, 'ann-save')
  );
  els.annSave = $('ann-save');
}

/** 清单里的一行：类型 + 标题 + 日期 + 三个操作 */
function annRow(item, status) {
  const row = document.createElement('div');
  row.className = 'wann__row';
  row.dataset.annId = item.id || '';
  row.dataset.annKind = item.kind || 'notice';

  const kind = document.createElement('span');
  kind.className = item.kind === 'update' ? 'wann__kind wann__kind--update' : 'wann__kind';
  kind.textContent = ANN_KIND_LABEL[item.kind] ?? ANN_KIND_LABEL.notice;

  /*
    置顶（2026-11-02）：点一下切换，**按「保存并重新构建」才真写盘**（和这一栏别的操作一个规矩）。
    置顶的公告在 /zongxian/ 永远排最前，并且会出现在**首页大标题下方**（带封面图）。
  */
  const pin = document.createElement('button');
  pin.type = 'button';
  pin.className = item.pinned ? 'btn boardedit__mini wann__pin' : 'btn btn--ghost boardedit__mini wann__pin';
  pin.textContent = item.pinned ? '📌 已置顶' : '置顶';
  pin.title = item.pinned
    ? '现在是置顶：点一下取消（首页那块就不显示了）'
    : '点一下置顶：总线上永远排最前，首页大标题下方也会显示（带封面图）';
  pin.dataset.annPinned = item.pinned ? '1' : '0';
  pin.addEventListener('click', () => {
    if (item.pinned) delete item.pinned;
    else item.pinned = true;
    markPanelDirty(status, 'announce');
    renderAnnouncePanel();
  });

  const title = document.createElement('span');
  title.className = 'wann__title';
  title.textContent = item.title || '（还没写标题）';
  title.title = item.title || '';

  const date = document.createElement('span');
  date.className = 'wann__date';
  date.textContent = item.date || '';

  const ops = document.createElement('span');
  ops.className = 'wann__ops';
  const href = annHref(item);
  if (href) {
    const open = document.createElement('a');
    open.className = 'btn btn--ghost boardedit__mini';
    open.href = /^https?:/i.test(href) ? href : `${PREVIEW_URL}${href}`;
    open.target = '_blank';
    open.rel = 'noopener';
    open.textContent = '看';
    open.title = item.kind === 'update' ? `去 ${href}` : '看这一条公告页（要先构建过）';
    ops.appendChild(open);
  }
  ops.append(
    panelBtn('编辑', '改这一条（类型 / 标题 / 日期 / 正文或链接）', () => {
      annEditing = item.id || 'new';
      /* 还没 id 的（本次新加、还没保存）按「新增」处理：它本来就还在草稿里 */
      if (!item.id) {
        annNewItem = item;
        annEditing = 'new';
      }
      renderAnnouncePanel();
    }),
    panelBtn('删除', '删掉这一条（会问一次；按保存才真的写盘）', () => {
      if (!window.confirm(`删掉公告「${item.title || item.id}」？`)) return;
      const at = announceDraft.items.indexOf(item);
      if (at >= 0) announceDraft.items.splice(at, 1);
      if (annEditing === item.id) annEditing = '';
      markPanelDirty(status, 'announce');
      renderAnnouncePanel();
    })
  );

  row.append(kind, pin, title, date, ops);
  return row;
}

/** 写一条公告的表单（新增和编辑共用；类型可以在表单里直接换） */
function annForm(host, item, isNew, status) {
  const form = document.createElement('div');
  form.className = 'wann__form';
  const box = panelBox(
    isNew ? '新增一条公告' : '改这一条',
    item.kind === 'update'
      ? '更新提醒：只有标题和一个去处，站点上不生成页面。'
      : '事项公告：正文支持 Markdown，和文章正文一个写法，站点上会生成 /zongxian/<id>/ 一页。'
  );

  /* 类型：换一下整个表单跟着变（正文 <-> 跳转地址） */
  const kindSel = document.createElement('select');
  kindSel.className = 'input';
  for (const [value, label] of [
    ['notice', '事项公告（有正文）'],
    ['update', '更新提醒（只有标题和链接）'],
  ]) {
    const opt = document.createElement('option');
    opt.value = value;
    opt.textContent = label;
    if ((item.kind || 'notice') === value) opt.selected = true;
    kindSel.appendChild(opt);
  }
  kindSel.addEventListener('change', () => {
    item.kind = kindSel.value;
    markPanelDirty(status, 'announce');
    renderAnnouncePanel();
  });
  box.appendChild(panelRow('类型', kindSel));

  box.appendChild(
    panelRow(
      '标题',
      boardInput(item.title ?? '', '一句话说清这件事', (v) => {
        item.title = v;
        markPanelDirty(status, 'announce');
      }),
      '必填 —— 没有标题的这一条存不下来。'
    )
  );

  box.appendChild(
    panelRow(
      '日期',
      dateField(item.date ?? '', (iso) => {
        item.date = iso;
        markPanelDirty(status, 'announce');
      }, { hideLive: true }),
      '首页那一块和公告栏页都按这个日期倒序排。'
    )
  );

  if (item.kind === 'update') {
    box.appendChild(
      panelRow(
        '跳转地址',
        linkField(item.href ?? '', '/salon/ 或 https://…', (v) => {
          item.href = v;
          markPanelDirty(status, 'announce');
        }, { anchor: true }),
        '点标题直接去这里（站内写 /salon/ 这种，站外写完整网址）。'
      )
    );
  } else {
    box.appendChild(
      panelRow(
        '正文',
        panelArea(
          item.body ?? '',
          '支持 Markdown：**粗体**、- 列表、## 小标题、![图](/img/uploads/xxx.png)、[[成员名]]',
          12,
          (v) => {
            item.body = v;
            markPanelDirty(status, 'announce');
          }
        ),
        '和文章正文一个写法（行内图片也认）。'
      )
    );

    const coverInput = boardInput(item.cover ?? '', '/img/uploads/xxx.png 或 https://…', () => {});
    const slot = imageSlot({
      label: '公告封面图',
      getValue: () => item.cover,
      setValue: (v) => {
        item.cover = v;
      },
      onValue: (v) => {
        coverInput.value = v;
      },
      onChanged: () => markPanelDirty(status, 'announce'),
      hint: '可空。填了会显示在公告页正文上面。',
    });
    coverInput.addEventListener('input', () => {
      slot.sync(coverInput.value, true);
      markPanelDirty(status, 'announce');
    });
    box.appendChild(panelRow('封面图（可选）', slot.el));
    box.appendChild(panelRow('封面图地址', coverInput));
  }

  const bar = document.createElement('div');
  bar.className = 'wann__formbar';
  bar.append(
    panelBtn(
      isNew ? '加上这一条' : '改好了',
      '写进草稿（整个面板还要点「保存并重新构建」才落盘）',
      () => {
        const title = String(item.title ?? '').trim();
        if (!title) {
          toast('先给这一条写个标题', true);
          return;
        }
        if (isNew) {
          announceDraft.items.push(item);
          annNewItem = null;
        }
        annEditing = '';
        markPanelDirty(status, 'announce');
        renderAnnouncePanel();
      },
      true
    ),
    panelBtn('取消', isNew ? '不要这一条了' : '收起表单（已经改的留着，按保存才写盘）', () => {
      if (isNew && annNewItem) {
        const at = announceDraft.items.indexOf(annNewItem);
        if (at >= 0) announceDraft.items.splice(at, 1);
        annNewItem = null;
      }
      annEditing = '';
      renderAnnouncePanel();
    })
  );
  form.append(box, bar);
  host.appendChild(form);
}

/* ---------------------------------------------------------------
   冰山图（src/data/iceberg.json）

   整张图就三层结构：分类 / 标签（库）→ 层级（层）→ 条目（点）。
   面板按这个结构分三栏，一栏一件事：

     A 栏  这一页（大标题 + 介绍）+ 分类 + 标签
     B 栏  层级（顺序 = 页面从上往下的顺序）+ 选中那一层的四样东西
     C 栏  选中那一层的条目（搜索 / 新增 / 编辑 / 删 / 上下挪）

   两条规矩面板里照搬页面那一套，绝不让人维护第二份真相：
     · 条目的颜色只由**分类**决定（改一次分类颜色，归在它里的条目一起变）；
     · 完备标识只看**详细描述**填没填（不检测 tag、不检测链接）。

   改动先落在 iceDraft 里（面板重画、切走再切回来都不丢），按「保存并重新构建」
   才写盘，和精华 / 成员那两个面板一个规矩。
   --------------------------------------------------------------- */

/** iceberg.json 的草稿（面板重画、切走切回来读的都是它） */
let iceDraft = null;
/** 这一组有没有没保存的改动 */
let iceDirty = false;
/** 选中的层级 id（'' = 还没选，落到第一层） */
let iceSel = '';
/** 正在写的那一条：'' = 表单没开 / 'new' = 新增 / 别的 = 那个条目的 id */
let iceEditing = '';
/** 新增到一半的那一条（还没进 arrays，按「取消」就当没发生过） */
let iceNewItem = null;
/** 条目搜索词（只筛列出来的，不动数据） */
let iceFind = '';

async function loadIceberg() {
  if (iceDraft) return iceDraft;
  const res = await fetch('/api/iceberg');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  iceDraft = data && typeof data === 'object' ? data : {};
  if (!Array.isArray(iceDraft.categories)) iceDraft.categories = [];
  if (!Array.isArray(iceDraft.tags)) iceDraft.tags = [];
  if (!Array.isArray(iceDraft.layers)) iceDraft.layers = [];
  return iceDraft;
}

const iceLayers = () => iceDraft?.layers ?? [];
const iceCats = () => iceDraft?.categories ?? [];
const iceTagList = () => iceDraft?.tags ?? [];
const iceCatById = (id) => iceCats().find((c) => c.id === id) ?? null;

/**
 * 完备 = 详细描述非空。
 * 和页面上 `src/utils/iceberg.ts` 的 isComplete() 是同一个判断 ——
 * 这条标记两边都是**算出来的**，数据里不存第二份。
 */
const iceComplete = (it) => String(it?.desc ?? '').trim() !== '';

/** 补一个没被占用的 id（前缀 + 两位序号）。保存时服务端还会再核一遍 */
function iceNewId(prefix, used) {
  for (let i = used.size + 1; i < used.size + 500; i++) {
    const id = `${prefix}${String(i).padStart(2, '0')}`;
    if (!used.has(id)) return id;
  }
  return `${prefix}${Date.now().toString(36)}`;
}

/** 当前选中的层级；没选过、或者选的那个被删了，就落到第一层 */
function iceCurrent() {
  const hit = iceLayers().find((l) => l.id === iceSel);
  if (hit) return hit;
  const first = iceLayers()[0] ?? null;
  iceSel = first ? first.id : '';
  return first;
}

/** 面板里那条小灰字 */
function iceHint(text) {
  const p = document.createElement('p');
  p.className = 'hint wice__hint';
  p.textContent = text;
  return p;
}

/** 小方块按钮（↑ ↓ ✕ 这种），disabled 时点不动 */
function iceMiniBtn(text, title, enabled, onClick, danger = false) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `btn btn--ghost boardedit__mini${danger ? ' boardedit__del' : ''}`;
  b.textContent = text;
  b.title = title;
  b.disabled = !enabled;
  b.addEventListener('click', onClick);
  return b;
}

/** 数组里前后换一位（层级 / 条目排序都走它） */
function iceMove(list, index, delta) {
  const to = index + delta;
  if (to < 0 || to >= list.length) return;
  const [x] = list.splice(index, 1);
  list.splice(to, 0, x);
}

async function openIceChartModal() {
  markWorkspaceActive('ice-chart');
  els.icechartModal.hidden = false;
  els.iceEditor.textContent = '正在读取…';
  try {
    await loadIceberg();
  } catch (err) {
    els.iceEditor.textContent = `读取失败：${err.message}`;
    return;
  }
  iceEditing = '';
  iceNewItem = null;
  renderIceChartPanel();
}

function closeIceChartModal() {
  els.icechartModal.hidden = true;
}

/* ---------- 三栏里的一行一行 ---------- */

/** 一个分类：显示/隐藏（眼睛）+ 颜色 + 名字 + 删 */
function iceCatRow(c, status) {
  const dirty = () => markPanelDirty(status, 'iceberg');
  const row = document.createElement('div');
  row.className = 'wice__cat';
  row.dataset.catId = c.id;

  const eye = document.createElement('button');
  eye.type = 'button';
  eye.className = `wice__eye${c.hidden ? ' is-off' : ''}`;
  eye.dataset.eye = c.id;
  eye.textContent = c.hidden ? '隐藏' : '显示';
  eye.title = c.hidden
    ? '这一类的条目现在在页面上默认不显示 —— 点一下改成显示'
    : '这一类的条目在页面上默认显示 —— 点一下改成不显示（看的人随时能自己开关）';
  eye.addEventListener('click', () => {
    c.hidden = !c.hidden;
    eye.textContent = c.hidden ? '隐藏' : '显示';
    eye.classList.toggle('is-off', c.hidden);
    dirty();
  });

  const color = document.createElement('input');
  color.type = 'color';
  color.className = 'wice__color';
  color.value = /^#[0-9a-f]{6}$/i.test(String(c.color)) ? c.color : '#ff5fb0';
  color.title = '条目在冰山图里的颜色';
  color.addEventListener('input', () => {
    c.color = color.value;
    dirty();
  });

  const name = boardInput(c.name ?? '', '分类名字（例如 花娅奇闻）', (v) => {
    c.name = v;
    dirty();
  });
  name.classList.add('wice__name');

  /*
    emoji（2026-09-29）：条目右上角那个小图标，也是顶上那排分类开关名字右边的那个。
    就一个小输入框 —— 直接粘一个 emoji 进去，或者干脆打一个字（用户也可能想用字当图标）。
  */
  const emoji = boardInput(c.emoji ?? '', '🌸', (v) => {
    c.emoji = [...String(v ?? '').trim()].slice(0, 8).join('');
    dirty();
  });
  emoji.classList.add('wice__emoji');

  /* 描述：鼠标移到条目那个 emoji 上时弹出来的话 */
  const desc = document.createElement('textarea');
  desc.className = 'input wice__catdesc';
  desc.rows = 2;
  desc.placeholder = '这一类的描述（鼠标移到条目右上角的 emoji 上会弹出来）';
  desc.value = c.desc ?? '';
  desc.addEventListener('input', () => {
    c.desc = desc.value;
    dirty();
  });

  const del = iceMiniBtn('✕', '删掉这个分类（归在它里面的条目会变成「未分类」，条目本身不删）', true, () => {
    const i = iceCats().indexOf(c);
    if (i < 0) return;
    iceCats().splice(i, 1);
    /* 引用一起清掉：留着一个指向已删分类的 id，页面上那一条会变成默认灰，
       而在编辑器里看起来「还归在某个分类」，两边对不上 */
    for (const l of iceLayers()) {
      for (const it of l.items) {
        if (!Array.isArray(it.categoryIds)) it.categoryIds = it.categoryId ? [it.categoryId] : [];
        it.categoryIds = it.categoryIds.filter((x) => x !== c.id);
        it.categoryId = it.categoryIds[0] ?? '';
      }
    }
    dirty();
    renderIceChartPanel();
  }, true);

  row.append(eye, color, emoji, name, del, desc);
  return row;
}

/** 一个标签：名字可改 + 显示用了几条 + 删 */
function iceTagRow(t, status) {
  const dirty = () => markPanelDirty(status, 'iceberg');
  const row = document.createElement('div');
  row.className = 'wice__tag';
  row.dataset.tagId = t.id;

  const name = boardInput(t.name ?? '', '标签名字', (v) => {
    t.name = v;
    dirty();
  });
  name.classList.add('wice__name');

  const used = iceLayers().reduce(
    (n, l) => n + l.items.filter((it) => (it.tags ?? []).includes(t.id)).length,
    0
  );
  const count = document.createElement('span');
  count.className = `wice__used${used ? '' : ' is-none'}`;
  count.textContent = used ? `${used} 条在用` : '还没人用';

  const del = iceMiniBtn('✕', '删掉这个标签（条目上勾过的会一起取消）', true, () => {
    const i = iceTagList().indexOf(t);
    if (i < 0) return;
    iceTagList().splice(i, 1);
    for (const l of iceLayers()) for (const it of l.items) it.tags = (it.tags ?? []).filter((x) => x !== t.id);
    dirty();
    renderIceChartPanel();
  }, true);

  row.append(name, count, del);
  return row;
}

/** 层级清单里的一行：点一下选中它（↑ ↓ ✕ 在右边） */
function iceLayerRow(l, index, status) {
  const dirty = () => markPanelDirty(status, 'iceberg');
  const row = document.createElement('div');
  row.className = `wice__layer${l.id === iceSel ? ' is-on' : ''}`;
  row.dataset.layerId = l.id;

  const pick = document.createElement('button');
  pick.type = 'button';
  pick.className = 'wice__pick';
  const title = document.createElement('b');
  title.textContent = l.title || '（还没有标题）';
  const meta = document.createElement('em');
  const done = l.items.filter(iceComplete).length;
  meta.textContent = l.items.length
    ? `${l.items.length} 条 · ${done} 完备${done < l.items.length ? ` · ${l.items.length - done} 缺描述` : ''}`
    : '还没有条目';
  pick.append(title, meta);
  pick.addEventListener('click', () => {
    iceSel = l.id;
    iceEditing = '';
    iceNewItem = null;
    renderIceChartPanel();
  });

  const ops = document.createElement('div');
  ops.className = 'wice__ops';
  ops.append(
    iceMiniBtn('↑', '往上挪一层（页面上也跟着往上）', index > 0, () => {
      iceMove(iceLayers(), index, -1);
      dirty();
      renderIceChartPanel();
    }),
    iceMiniBtn('↓', '往下挪一层', index < iceLayers().length - 1, () => {
      iceMove(iceLayers(), index, 1);
      dirty();
      renderIceChartPanel();
    }),
    iceMiniBtn('✕', `删掉这一层${l.items.length ? `（连同里面的 ${l.items.length} 条条目一起）` : ''}`, true, () => {
      iceLayers().splice(index, 1);
      if (iceSel === l.id) iceSel = '';
      iceEditing = '';
      dirty();
      renderIceChartPanel();
    }, true)
  );

  row.append(pick, ops);
  return row;
}

/** 条目清单里的一行：分类色点 + 名字 + 归在哪一类 + 完备标识 + 编辑/删/挪 */
function iceItemRow(layer, it, status) {
  const dirty = () => markPanelDirty(status, 'iceberg');
  const row = document.createElement('div');
  row.className = 'wice__item';
  row.dataset.itemId = it.id;
  const catIds = Array.isArray(it.categoryIds) ? it.categoryIds : it.categoryId ? [it.categoryId] : [];
  const cats = catIds.map((id) => iceCatById(id)).filter(Boolean);
  const cat = cats[0] ?? null;
  row.style.setProperty('--cat', cat ? cat.color : '#b9a6c9');

  const dot = document.createElement('span');
  dot.className = 'wice__dot';

  const name = document.createElement('span');
  name.className = 'wice__itemName';
  name.textContent = it.name || '（还没有名字）';

  const via = document.createElement('span');
  via.className = 'wice__itemVia';
  const tagNames = (it.tags ?? []).map((id) => iceTagList().find((t) => t.id === id)?.name ?? '').filter(Boolean);
  via.textContent =
    (cats.length ? cats.map((c) => `${c.emoji ? `${c.emoji}` : ''}${c.name}`).join(' + ') : '未分类') +
    (tagNames.length ? ` · ${tagNames.join('/')}` : '') +
    (it.href ? ' · 有链接' : '');

  const done = iceComplete(it);
  const badge = document.createElement('span');
  badge.className = `wice__badge${done ? '' : ' wice__badge--off'}`;
  badge.textContent = done ? '完备' : '缺描述';
  badge.title = done
    ? '填了详细描述 —— 页面上这一条背后会垫一块粉色带栅格的圆角矩形'
    : '还没写详细描述 —— 页面上这一条不会有完备标识';

  const index = layer.items.indexOf(it);
  const ops = document.createElement('div');
  ops.className = 'wice__ops';
  ops.append(
    iceMiniBtn('改', '编辑这一条（分类 / 标签 / 详细描述 / 链接）', true, () => {
      iceEditing = it.id;
      iceNewItem = null;
      renderIceChartPanel();
    }),
    iceMiniBtn('↑', '往前挪一条', index > 0, () => {
      iceMove(layer.items, index, -1);
      dirty();
      renderIceChartPanel();
    }),
    iceMiniBtn('↓', '往后挪一条', index < layer.items.length - 1, () => {
      iceMove(layer.items, index, 1);
      dirty();
      renderIceChartPanel();
    }),
    iceMiniBtn('✕', '删掉这一条', true, () => {
      layer.items.splice(index, 1);
      if (iceEditing === it.id) iceEditing = '';
      dirty();
      renderIceChartPanel();
    }, true)
  );

  row.append(dot, name, via, badge, ops);
  return row;
}

/**
 * 条目的编辑表单（新增和改都用它）。
 *
 * isNew 的那一条在按「完成」之前**不进 arrays** —— 中途按「取消」就当没发生过，
 * 不会在数据里留下一条没名字的条目（保存时那种条目会被丢掉并报数）。
 */
function iceItemForm(host, layer, item, status, isNew) {
  const dirty = () => markPanelDirty(status, 'iceberg');
  const box = document.createElement('div');
  box.className = 'wice__form';
  box.dataset.formFor = isNew ? 'new' : item.id;

  const nameInput = boardInput(item.name ?? '', '例如：塔吊文化', (v) => {
    item.name = v;
    dirty();
  });
  box.appendChild(panelRow('条目', nameInput));

  /*
    分类：**可以勾多个，勾选顺序就是显示顺序**（2026-09-29 加的）。

    顺序为什么重要（用户原话）：「拥有多条分类时 会显示为自己拥有的第一条分类的颜色 …
    如果关掉花娅奇闻分类的显示 那么字就会变成我所在之城的怪事的灰色」——
    第一个是主分类，页面上的字色和右上角 emoji 的排列都按这个顺序来。
    勾选框的勾选先后自然形成顺序，下面那排小按钮还能自己调。
  */
  if (!Array.isArray(item.categoryIds)) item.categoryIds = item.categoryId ? [item.categoryId] : [];
  const catBox = document.createElement('div');
  catBox.className = 'wess__memberGrid';
  const orderBox = document.createElement('div');
  orderBox.className = 'wice__catorder';

  const syncCats = () => {
    item.categoryIds = item.categoryIds.filter((id) => iceCatById(id));
    item.categoryId = item.categoryIds[0] ?? '';
    for (const cb of catBox.querySelectorAll('input[type=checkbox]')) {
      cb.checked = item.categoryIds.includes(cb.dataset.catPick ?? '');
      const i = item.categoryIds.indexOf(cb.dataset.catPick ?? '');
      cb.parentElement.dataset.order = i < 0 ? '' : String(i + 1);
    }
    orderBox.textContent = '';
    if (item.categoryIds.length > 1) {
      const label = document.createElement('span');
      label.className = 'wice__catorderLabel';
      label.textContent = '顺序（第一个决定颜色）：';
      orderBox.appendChild(label);
    }
    item.categoryIds.forEach((id, i) => {
      const c = iceCatById(id);
      if (!c) return;
      const chip = document.createElement('span');
      chip.className = 'wice__catorderChip';
      chip.style.setProperty('--cat', c.color);
      chip.textContent = `${i + 1}. ${c.emoji ? `${c.emoji} ` : ''}${c.name}`;
      const up = iceMiniBtn('↑', '往前提一位（提到第一位 = 页面上用它的颜色和 emoji 打头）', true, () => {
        if (i === 0) return;
        [item.categoryIds[i - 1], item.categoryIds[i]] = [item.categoryIds[i], item.categoryIds[i - 1]];
        dirty();
        syncCats();
      });
      const down = iceMiniBtn('↓', '往后放一位', true, () => {
        if (i >= item.categoryIds.length - 1) return;
        [item.categoryIds[i + 1], item.categoryIds[i]] = [item.categoryIds[i], item.categoryIds[i + 1]];
        dirty();
        syncCats();
      });
      chip.append(up, down);
      orderBox.appendChild(chip);
    });
  };

  if (!iceCats().length) catBox.appendChild(iceHint('还没有分类 —— 先在左边「分类」那一栏建一个，再回来勾。'));
  for (const c of iceCats()) {
    const label = document.createElement('label');
    label.className = 'wess__member';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = item.categoryIds.includes(c.id);
    cb.dataset.catPick = c.id;
    cb.addEventListener('change', () => {
      if (cb.checked) {
        if (!item.categoryIds.includes(c.id)) item.categoryIds.push(c.id);
      } else {
        item.categoryIds = item.categoryIds.filter((x) => x !== c.id);
      }
      dirty();
      syncCats();
    });
    const span = document.createElement('span');
    span.className = 'wess__memberName';
    span.textContent = `${c.emoji ? `${c.emoji} ` : ''}${c.name}`;
    label.append(cb, span);
    catBox.appendChild(label);
  }
  syncCats();
  box.appendChild(
    panelRow('分类', (() => {
      const wrap = document.createElement('div');
      wrap.className = 'wice__cats';
      wrap.append(catBox, orderBox);
      return wrap;
    })(), '可以勾多个：**顺序就是显示顺序** —— 第一个是主分类（页面上字用它的颜色），右上角按这个顺序排 emoji。')
  );

  const tagWrap = document.createElement('div');
  tagWrap.className = 'wess__memberGrid';
  if (!iceTagList().length) {
    tagWrap.appendChild(iceHint('还没有标签 —— 先在左边「标签」那一栏建一个，再回来勾。'));
  }
  for (const t of iceTagList()) {
    const label = document.createElement('label');
    label.className = 'wess__member';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = (item.tags ?? []).includes(t.id);
    cb.dataset.tagPick = t.id;
    cb.addEventListener('change', () => {
      const set = new Set(item.tags ?? []);
      if (cb.checked) set.add(t.id);
      else set.delete(t.id);
      item.tags = [...set];
      dirty();
    });
    const span = document.createElement('span');
    span.className = 'wess__memberName';
    span.textContent = t.name;
    label.append(cb, span);
    tagWrap.appendChild(label);
  }
  box.appendChild(panelRow('标签', tagWrap, '勾上的会显示在页面上那张悬停卡片的顶部。'));

  const desc = panelArea(item.desc ?? '', '鼠标移到条目上时，卡片里的正文。填了它就有完备标识', 5, (v) => {
    item.desc = v;
    dirty();
    /* 「完备 / 缺描述」那句话要跟着输入实时变，所以只重画这一个角标 */
    const badge = box.querySelector('.wice__descState');
    if (badge) {
      const on = iceComplete(item);
      badge.textContent = on ? '已有详细描述 → 页面上会有完备标识' : '还没写详细描述 → 页面上没有完备标识';
      badge.classList.toggle('is-on', on);
    }
  });
  box.appendChild(panelRow('详细描述', desc));

  const link = linkField(item.href ?? '', '/salon/ 或 https://…', (v) => {
    item.href = v;
    dirty();
  }, { anchor: true });
  box.appendChild(panelRow('链接', link, '留空 = 这一条点不动（只出悬停卡片）。'));

  /*
    「可考据的归属时间」（2026-11-17 加）。
    用户原话：「需要单独为冰山词条加一个归属时间 就和精华时间轴一样 可以选择这个词条
    发生于什么时间 可以空着 如果空着就不会进入涣愿终池」。
    ⚠ 空着是常态（大部分词条说不清哪一天冒出来的），所以默认值就是空。
  */
  const dateInput = document.createElement('input');
  dateInput.type = 'date';
  dateInput.className = 'wfield__input';
  dateInput.value = /^\d{4}-\d{2}-\d{2}$/.test(String(item.date ?? '')) ? item.date : '';
  dateInput.addEventListener('input', () => {
    item.date = dateInput.value;
    dirty();
  });
  box.appendChild(
    panelRow(
      '可考据时间',
      dateInput,
      '填了就会出现在「涣愿终池」里那一天的池子里（历年同月同日）；留空 = 不进池子。'
    )
  );

  const state = document.createElement('p');
  state.className = `hint wice__descState${iceComplete(item) ? ' is-on' : ''}`;
  state.textContent = iceComplete(item)
    ? '已有详细描述 → 页面上会有完备标识'
    : '还没写详细描述 → 页面上没有完备标识';
  box.appendChild(state);

  const acts = document.createElement('div');
  acts.className = 'wice__formact';
  acts.append(
    panelBtn('完成', '把这一条收起来', () => {
      if (!String(item.name ?? '').trim()) {
        toast('条目得有个名字', true);
        nameInput.focus();
        return;
      }
      if (isNew) layer.items.push(item);
      iceEditing = '';
      iceNewItem = null;
      dirty();
      renderIceChartPanel();
    }, true),
    panelBtn('取消', isNew ? '不要这一条了' : '收起表单（已经改的留着，按保存才写盘）', () => {
      iceEditing = '';
      iceNewItem = null;
      renderIceChartPanel();
    })
  );
  box.appendChild(acts);

  host.appendChild(box);
  if (isNew) requestAnimationFrame(() => nameInput.focus());
}

/* ---------- 整个面板 ---------- */

function renderIceChartPanel() {
  const { body, foot, status } = panelShell(els.iceEditor, {
    hint:
      '整张冰山图。层级从上往下叠，条目按分类上色：分类先建好（颜色 + 那对小眼睛决定这一类的条目在页面上默认显不显示），' +
      '标签也是先建再到条目上勾。条目的「详细描述」填了就自动打上完备标识（粉色带栅格的那块圆角矩形）。',
    group: 'iceberg',
  });
  body.classList.add('wpanel__body--tall');
  const dirty = () => markPanelDirty(status, 'iceberg');
  const cur = iceCurrent();

  const grid = document.createElement('div');
  grid.className = 'wice';
  const colA = document.createElement('div');
  colA.className = 'wice__col';
  const colB = document.createElement('div');
  colB.className = 'wice__col';
  const colC = document.createElement('div');
  colC.className = 'wice__col wice__col--c';

  /* ---------------- A1：这一页 ---------------- */
  const meta = panelBox('这一页', '大标题 + 标题下面那段介绍（页面最上面那两行）。');
  meta.appendChild(
    panelRow(
      '大标题',
      boardInput(iceDraft.title ?? '', '冰室冰山', (v) => {
        iceDraft.title = v;
        dirty();
      })
    )
  );
  meta.appendChild(
    panelRow(
      '介绍',
      panelArea(iceDraft.intro ?? '', '一两句就好（可以留空）', 3, (v) => {
        iceDraft.intro = v;
        dirty();
      })
    )
  );
  colA.appendChild(meta);

  /* ---------------- A2：分类 ---------------- */
  const catBox = panelBox(
    '分类',
    '条目的颜色只由分类决定 —— 改一次颜色，归在这一类里的条目一起变。左边那颗是「默认显不显示」：' +
      '切到「隐藏」的类，页面上那排分类里的小眼睛默认是闭着的（看的人随时能自己点开）。'
  );
  const catList = document.createElement('div');
  catList.className = 'wice__rows';
  if (!iceCats().length) catList.appendChild(iceHint('还没有分类。先建一个（例如「花娅奇闻」），再给条目选它。'));
  for (const c of iceCats()) catList.appendChild(iceCatRow(c, status));
  catBox.appendChild(catList);
  catBox.appendChild(
    panelBtn('＋ 新增分类', '建一个新分类，然后到条目上选它', () => {
      const used = new Set(iceCats().map((c) => String(c.id ?? '')));
      iceCats().push({ id: iceNewId('c', used), name: '新分类', color: '#ff5fb0', emoji: '', desc: '', hidden: false });
      dirty();
      renderIceChartPanel();
    })
  );
  colA.appendChild(catBox);

  /* ---------------- A3：标签 ---------------- */
  const tagBox = panelBox(
    '标签',
    '先在这里建好，再到条目上勾。鼠标移到条目上时，卡片顶部显示的就是勾上的这些（没勾就不显示那一行）。'
  );
  const tagRows = document.createElement('div');
  tagRows.className = 'wice__rows';
  if (!iceTagList().length) tagRows.appendChild(iceHint('还没有标签。'));
  for (const t of iceTagList()) tagRows.appendChild(iceTagRow(t, status));
  tagBox.appendChild(tagRows);

  const tagAdd = document.createElement('div');
  tagAdd.className = 'wice__add';
  const tagInput = boardInput('', '新标签名字（回车也行）', () => {});
  const commitTag = () => {
    const name = tagInput.value.trim();
    if (!name) {
      toast('标签得有个名字', true);
      return;
    }
    const used = new Set(iceTagList().map((t) => String(t.id ?? '')));
    iceTagList().push({ id: iceNewId('t', used), name });
    dirty();
    renderIceChartPanel();
  };
  tagInput.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      commitTag();
    }
  });
  tagAdd.append(tagInput, panelBtn('＋ 添加', '也可以直接在输入框里回车', commitTag));
  tagBox.appendChild(tagAdd);
  colA.appendChild(tagBox);

  /* ---------------- B1：层级 ---------------- */
  const layBox = panelBox(
    '层级',
    '顺序就是页面从上往下的顺序（↑ ↓ 调）。点一行选中它，右边那一栏就是这一层的条目。'
  );
  const layRows = document.createElement('div');
  layRows.className = 'wice__rows';
  if (!iceLayers().length) layRows.appendChild(iceHint('还没有层级。先建一个（例如「漫步花娅街头」）。'));
  iceLayers().forEach((l, i) => layRows.appendChild(iceLayerRow(l, i, status)));
  layBox.appendChild(layRows);
  layBox.appendChild(
    panelBtn('＋ 新建层级', '新的一层加在最下面，然后写标题、传图、加条目', () => {
      const used = new Set(iceLayers().map((l) => String(l.id ?? '')));
      const l = { id: iceNewId('l', used), title: '新层级', subtitle: '', background: '', head: '', items: [] };
      iceLayers().push(l);
      iceSel = l.id;
      iceEditing = '';
      iceNewItem = null;
      dirty();
      renderIceChartPanel();
    })
  );
  colB.appendChild(layBox);

  /* ---------------- B2：选中那一层的四样东西 ---------------- */
  const fieldBox = panelBox(
    `这一层 · ${cur ? cur.title || '（还没有标题）' : '（还没有层级）'}`,
    '标题和副标题写在层的中间；背景图铺满整层（会压一层暗罩，字才看得清），头图是右边竖着的那一条。'
  );
  if (!cur) {
    fieldBox.appendChild(iceHint('左边先建一个层级。'));
  } else {
    fieldBox.appendChild(
      panelRow(
        '标题',
        boardInput(cur.title ?? '', '例如：漫步花娅街头', (v) => {
          cur.title = v;
          dirty();
        })
      )
    );
    fieldBox.appendChild(
      panelRow(
        '副标题',
        panelArea(cur.subtitle ?? '', '例如：只要稍微在冰室里冲浪就能看见的词', 2, (v) => {
          cur.subtitle = v;
          dirty();
        })
      )
    );
    fieldBox.appendChild(imageFieldRow('背景图', cur, 'background', dirty));
    fieldBox.appendChild(imageFieldRow('头图', cur, 'head', dirty));
  }
  colB.appendChild(fieldBox);

  /* ---------------- C：这一层的条目 ---------------- */
  const itemBox = panelBox(
    `条目 · ${cur ? cur.title || '（还没有标题）' : '（还没有层级）'}`,
    '「完备标识」只看详细描述：填了的条目在页面上背后会垫一块粉色带栅格的圆角矩形。分类决定颜色，' +
      '标签显示在悬停卡片顶部，填了链接这一条就能点。'
  );
  if (!cur) {
    itemBox.appendChild(iceHint('先建一个层级，再往里加条目。'));
  } else {
    const bar = document.createElement('div');
    bar.className = 'wice__toolbar';
    const search = document.createElement('input');
    search.type = 'search';
    search.className = 'input input--sm wice__search';
    search.placeholder = '在这一层里找条目…';
    search.value = iceFind;
    const count = document.createElement('span');
    count.className = 'wess__count';
    const rows = document.createElement('div');
    rows.className = 'wice__rows wice__items';

    const paintRows = () => {
      const kw = iceFind.trim().toLowerCase();
      const hits = cur.items.filter((it) => {
        if (!kw) return true;
        const catNames = (Array.isArray(it.categoryIds) ? it.categoryIds : it.categoryId ? [it.categoryId] : [])
          .map((id) => iceCatById(id)?.name ?? '')
          .join('/');
        const tagNames = (it.tags ?? []).map((id) => iceTagList().find((t) => t.id === id)?.name ?? '');
        return (
          String(it.name ?? '').toLowerCase().includes(kw) ||
          String(it.desc ?? '').toLowerCase().includes(kw) ||
          catNames.toLowerCase().includes(kw) ||
          tagNames.join('/').toLowerCase().includes(kw)
        );
      });
      const done = cur.items.filter(iceComplete).length;
      count.textContent = `${hits.length} / ${cur.items.length} 条 · ${done} 完备 · ${cur.items.length - done} 缺描述`;
      rows.textContent = '';
      /* 表单排在最上面：正在写的这一条一眼就能看见 */
      if (iceEditing === 'new' && iceNewItem) iceItemForm(rows, cur, iceNewItem, status, true);
      else if (iceEditing) {
        const editing = cur.items.find((it) => it.id === iceEditing);
        if (editing) iceItemForm(rows, cur, editing, status, false);
      }
      if (!cur.items.length) rows.appendChild(iceHint('这一层还没有条目 —— 点「＋ 新增条目」。'));
      else if (!hits.length) rows.appendChild(iceHint(`这一层里没有匹配「${iceFind}」的条目。`));
      for (const it of hits) rows.appendChild(iceItemRow(cur, it, status));
    };

    search.addEventListener('input', () => {
      iceFind = search.value;
      paintRows();
    });

    bar.append(
      search,
      count,
      panelBtn('＋ 新增条目', '往这一层加一条', () => {
        iceNewItem = {
          id: '',
          name: '',
          categoryIds: iceCats()[0] ? [iceCats()[0].id] : [],
          categoryId: iceCats()[0]?.id ?? '',
          tags: [],
          desc: '',
          href: '',
        };
        iceEditing = 'new';
        renderIceChartPanel();
      }, true)
    );
    itemBox.append(bar, rows);
    paintRows();
  }
  colC.appendChild(itemBox);

  grid.append(colA, colB, colC);
  body.appendChild(grid);

  /* ---------------- 底栏 ---------------- */
  const totalItems = iceLayers().reduce((n, l) => n + l.items.length, 0);
  const totalDone = iceLayers().reduce((n, l) => n + l.items.filter(iceComplete).length, 0);
  const sum = document.createElement('span');
  sum.className = 'wice__sum';
  sum.textContent = `${iceCats().length} 分类 · ${iceTagList().length} 标签 · ${iceLayers().length} 层 · ${totalItems} 条（${totalDone} 完备）`;
  foot.append(
    sum,
    panelBtn('关闭面板', '关掉这个面板（没保存的改动留着，切回来还在）', () => openWorkspace('docs')),
    panelBtn('打开 /iceberg/', '在新标签页打开预览站点里的这一页（要先构建过）', () => {
      window.open(`${PREVIEW_URL}/iceberg/`, '_blank', 'noopener');
    }),
    panelBtn('保存并重新构建', '写进 src/data/iceberg.json 并重新构建站点', () => saveIceberg(els.iceSave, status), true, 'ice-save')
  );
  els.iceSave = $('ice-save');
}

/** 一层里的「图 + 地址框」那一行（背景图 / 头图都用它） */
function imageFieldRow(label, layer, key, dirty) {
  const input = boardInput(layer[key] ?? '', '/img/uploads/xxx.png 或 https://…', () => {});
  const slot = imageSlot({
    label,
    getValue: () => layer[key],
    setValue: (v) => {
      layer[key] = v;
    },
    onValue: (v) => {
      input.value = v;
    },
    onChanged: dirty,
  });
  input.addEventListener('input', () => {
    slot.sync(input.value, true);
    dirty();
  });
  const wrap = document.createElement('div');
  wrap.className = 'wice__imgrow';
  const r1 = panelRow(label, slot.el);
  const r2 = panelRow(`${label}地址`, input);
  wrap.append(r1, r2);
  return wrap;
}

async function saveIceberg(btn, statusEl) {
  const was = btn.textContent;
  btn.disabled = true;
  btn.textContent = '正在保存…';
  statusEl.textContent = '正在保存…';
  statusEl.classList.remove('is-dirty');
  try {
    /*
      带指纹保存（见 savePanelData）：冰山图整份都在一个 JSON 里，
      你编着编着别人也动了一条的话，这次保存会被挡下来问一句。
    */
    const data = await savePanelData('/api/iceberg', iceDraft, 'iceberg', '冰山图');
    iceDirty = false;
    /*
      拿服务端那份重新来过：它给补过 id、洗过引用（认不出来的分类 / 标签会清掉），
      界面上看到的必须和落盘的一致 —— 不然接着改就是在改一份对不上的草稿。
    */
    iceDraft = null;
    await loadIceberg();
    const d = data.dropped ?? {};
    const lost = [];
    if (d.categories) lost.push(`${d.categories} 个没写名字的分类`);
    if (d.tags) lost.push(`${d.tags} 个没写名字的标签`);
    if (d.items) lost.push(`${d.items} 条没写名字的条目`);
    if (d.refs) lost.push(`${d.refs} 处指向已删分类 / 标签的引用`);
    const c = data.counts ?? {};
    if (data.built) {
      statusEl.textContent = `已保存并重新构建（${data.ms} ms）`;
      toast(
        `冰山图已保存并重新构建（${data.ms} ms）：${c.layers ?? 0} 层 / ${c.items ?? 0} 条` +
          (lost.length ? `；有 ${lost.join('、')} 被丢掉` : '')
      );
    } else {
      statusEl.textContent = '已保存，但重新构建没成功';
      toast(`已保存，但重新构建没成功：${String(data.output || '').split('\n')[0]}`, true);
    }
    if (!els.icechartModal.hidden) renderIceChartPanel();
  } catch (err) {
    statusEl.textContent = `出错了：${err.message}`;
    statusEl.classList.add('is-dirty');
    toast(`保存失败：${err.message}`, true);
  } finally {
    btn.disabled = false;
    btn.textContent = was;
  }
}

/* ---------------------------------------------------------------
   冰室精华 / 成员（src/data/salon.json）
   --------------------------------------------------------------- */

/** salon.json 的草稿（「精华」和「成员」两个面板共用一份） */
let salonDraft = null;
/** 这一组有没有没保存的改动（同上） */
let salonDirty = false;
/** 精华面板的搜索词 / 排序 / 一次画多少条 */
let essSearch = '';
let essSortDesc = true;
/** 已经画了多少条（735 条全画出来会把面板卡住，先画一屏，"加载更多"接着来） */
let essShown = 0;
const ESS_PAGE = 60;

async function loadSalon() {
  if (salonDraft) return salonDraft;
  const res = await fetch('/api/salon');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  salonDraft = data && typeof data === 'object' ? data : {};
  if (!Array.isArray(salonDraft.members)) salonDraft.members = [];
  if (!Array.isArray(salonDraft.eras)) salonDraft.eras = [];
  if (!Array.isArray(salonDraft.essences)) salonDraft.essences = [];
  return salonDraft;
}

/** 改过之后要把服务端算出来的那份换成草稿里的，不然一重读就白改 */
function salonEraName(id) {
  const era = salonDraft?.eras?.find((e) => e.id === id);
  return era ? era.title : '';
}

/** 某一天落在哪个年代里（和服务端 eraIdForDate 同一套规则，页面上即时显示用） */
function eraIdForDate(date) {
  const d = String(date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return '';
  for (const era of salonDraft?.eras ?? []) {
    const from = String(era?.from || '');
    const to = String(era?.to || '');
    if (from && to && d >= from && d <= to) return String(era.id || '');
  }
  return '';
}

const memberById = (id) => (salonDraft?.members ?? []).find((m) => m.id === id) || null;

/**
 * 一条精华的成员 id 列表。
 *
 * 数据里现在存的是 `memberIds`（数组，顺序 = 对话里出现的顺序）；更早那份
 * 存的是单个 `memberId`。**两套都要认** —— 不然刚换成新数据、用户一点保存，
 * 界面这边读的是空数组，748 条的成员看着就全没了（服务端那一侧也有同一套兜底）。
 * 空数组是合法的：那条精华就是没有对应成员，照旧画出来。
 */
function essenceMemberIds(e) {
  const valid = new Set((salonDraft?.members ?? []).map((m) => m.id));
  const out = [];
  const push = (v) => {
    const id = String(v ?? '').trim();
    if (!id || !valid.has(id) || out.includes(id)) return;
    out.push(id);
  };
  if (Array.isArray(e?.memberIds)) for (const v of e.memberIds) push(v);
  if (!out.length && !Array.isArray(e?.memberIds)) push(e?.memberId);
  return out;
}

/** 这条精华牵扯到哪些成员（查不到的那些直接不要了，和 essenceMemberIds 一致） */
const essenceMembers = (e) => essenceMemberIds(e).map(memberById).filter(Boolean);

/** 成员名用「、」连起来；一个都没有就写「未知成员」 */
function essenceMemberText(e) {
  const names = essenceMembers(e).map((m) => m.name);
  return names.length ? names.join('、') : '未知成员';
}

/** 精华的三种来源（只给编辑器看，站点页面不按它分组） */
const ESSENCE_KIND_LABEL = { text: '文字', perfect: '完美对话', ai: 'AI 创作' };
const essenceKindOf = (e) => (ESSENCE_KIND_LABEL[e?.kind] ? e.kind : 'text');

/** 这个成员名下有多少条精华（删成员 / 改名时用来说清后果）。按 memberIds 里包含他算 */
function essenceCountOf(memberId) {
  return (salonDraft?.essences ?? []).filter((e) => essenceMemberIds(e).includes(memberId)).length;
}

/**
 * 新精华的 id：现有的是 e0001…e0735，所以往后接着编。
 * 和服务端的 nextEssenceId 一套规则（那边还会兜一次底）。
 */
function newEssenceId() {
  const used = new Set((salonDraft?.essences ?? []).map((e) => e.id));
  for (let n = 1; n <= 9999; n += 1) {
    const id = `e${String(n).padStart(4, '0')}`;
    if (!used.has(id)) return id;
  }
  return `e-${Date.now().toString(36)}`;
}

/** 新成员 id：`mNN-xxxx`，和现有那批长得一样 */
function newMemberId() {
  const used = new Set((salonDraft?.members ?? []).map((m) => m.id));
  for (let i = 0; i < 500; i += 1) {
    const n = String((salonDraft?.members ?? []).length + 1 + i).padStart(2, '0');
    const id = `m${n}-${Math.floor(Math.random() * 0xffff).toString(16).padStart(4, '0')}`;
    if (!used.has(id)) return id;
  }
  return `m-${Date.now().toString(36)}`;
}

/** 保存 salon.json 并重新构建（发整份草稿，几个面板共用一份；onSaved 给「记忆流」那边重画自己的视图用） */
async function saveSalon(btn, statusEl, onSaved = null) {
  const was = btn.textContent;
  btn.disabled = true;
  btn.textContent = '正在保存…';
  statusEl.textContent = '正在保存…';
  statusEl.classList.remove('is-dirty');
  try {
    const res = await fetch('/api/salon', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(salonDraft),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
    salonDirty = false;
    const d = data.dropped ?? {};
    const lost = [];
    if (d.members) lost.push(`${d.members} 个成员`);
    if (d.essences) lost.push(`${d.essences} 条精华`);
    /*
      拿服务端那份重新来过：它按日期重排过、eraId 也是它按日期算的，
      界面上看到的必须和落盘的一致。
    */
    salonDraft = null;
    await loadSalon();
    if (onSaved) onSaved();
    if (data.built) {
      statusEl.textContent = `已保存并重新构建（${data.ms} ms）`;
      toast(
        `冰室精华已保存并重新构建（${data.ms} ms）` +
          (lost.length ? `；有 ${lost.join('、')} 项没存下（成员要有名字、精华要有日期）` : '')
      );
    } else {
      statusEl.textContent = '已保存，但重新构建没成功';
      toast(`已保存，但重新构建没成功：${String(data.output || '').split('\n')[0]}`, true);
    }
  } catch (err) {
    statusEl.textContent = `出错了：${err.message}`;
    statusEl.classList.add('is-dirty');
    toast(`保存失败：${err.message}`, true);
  } finally {
    btn.disabled = false;
    btn.textContent = was;
  }
}

/* ---------- 精华 ---------- */

async function openEssencesModal() {
  markWorkspaceActive('essences');
  els.essencesModal.hidden = false;
  els.essEditor.textContent = '正在读取…';
  try {
    await loadSalon();
    /*
      顺便把时间轴清单读进内存（有缓存，不会冲掉「时间轴」面板里没保存的改动）：
      这个面板顶上那个「左边放哪条时间轴」的下拉要它，而 renderEssencesPanel() 是同步的。
      读不到就退回空清单 —— 下拉里只剩「（不放时间轴）」，不影响精华本身的编辑。
    */
    await loadTimelines().catch(() => {});
  } catch (err) {
    els.essEditor.textContent = `读取失败：${err.message}`;
    return;
  }
  essShown = ESS_PAGE;
  renderEssencesPanel();
}

function closeEssencesModal() {
  els.essencesModal.hidden = true;
}

/** 按成员名 / 日期 / 正文 / 时间筛。几百条里找一条靠它 */
function filteredEssences() {
  const kw = essSearch.trim().toLowerCase();
  const list = (salonDraft?.essences ?? []).filter((e) => {
    if (!kw) return true;
    // 一条精华可能挂着好几个成员（完美对话就是），**任意一个**的名字命中就算
    const names = essenceMembers(e).map((m) => m.name.toLowerCase());
    return (
      names.some((n) => n.includes(kw)) ||
      String(e.date || '').includes(kw) ||
      String(e.time || '').includes(kw) ||
      String(e.text || '').toLowerCase().includes(kw) ||
      (ESSENCE_KIND_LABEL[essenceKindOf(e)] || '').includes(kw)
    );
  });
  // 数据本来就是按日期排的，这里只翻个向
  return essSortDesc ? [...list].reverse() : list;
}

function renderEssencesPanel() {
  const { body, foot, status } = panelShell(els.essEditor, {
    hint:
      '冰室精华的每一条 = 成员（可以好几个）+ 日期时间 + 正文/图片。成员名和头像**不在**这里存，' +
      '只存成员 id —— 所以给成员改名 / 换头像，他所有的精华一起跟着变（去「成员」面板改）。',
    group: 'salon',
  });

  const all = salonDraft.essences;
  const list = filteredEssences();
  const shown = Math.min(essShown, list.length);

  /* ---- 左边那条时间轴：选站点里已有的一条，**原样**放上去 ---- */
  /*
    用户的要求（原话）：「可以在编辑器里选一个时间轴放在那个位置……放上去以后
    不要做任何改动！！！不要加减删改东西！！！页面上只需要：点刻度跳到离那个日期
    最近的精华」。所以这里只是一个下拉：把 id 存进 salon.json 的 timelineId，
    页面那边 getTimeline(id) 拿出来原样渲染 —— 不带任何"按精华日期生成点"的逻辑。
  */
  const tlBox = panelBox(
    '左边那条时间轴',
    '选一条站点已有的时间轴原样放到冰室精华页左边。**一个点、一段、一个塔吊都不会加、不会改**；' +
      '页面上唯一多出来的行为是：点轴上的刻度（或塔吊）跳到离那天最近的一条精华。'
  );
  const tlSel = document.createElement('select');
  tlSel.className = 'input';
  const tlOpts = [{ id: '', title: '（不放时间轴）' }, ...(timelinesDraft?.timelines ?? []).map((t) => ({ id: t.id, title: t.title }))];
  for (const o of tlOpts) {
    const opt = document.createElement('option');
    opt.value = o.id;
    opt.textContent = o.id ? `${o.title}（${o.id}）` : o.title;
    tlSel.appendChild(opt);
  }
  // 盘上的 id 已经不在清单里（那条轴被删了）也要能显示出来，不然下拉会静默跳到第一项
  const cur = String(salonDraft.timelineId ?? '');
  if (cur && !tlOpts.some((o) => o.id === cur)) {
    const opt = document.createElement('option');
    opt.value = cur;
    opt.textContent = `${cur}（这条时间轴已经不在了）`;
    tlSel.appendChild(opt);
  }
  tlSel.value = cur;
  tlSel.addEventListener('change', () => {
    salonDraft.timelineId = tlSel.value;
    markPanelDirty(status, 'salon');
  });
  tlBox.appendChild(panelRow('时间轴', tlSel));
  if (!(timelinesDraft?.timelines ?? []).length) {
    const p = document.createElement('p');
    p.className = 'hint wbox__hint';
    p.textContent = '一条时间轴都没读到 —— 先去「时间轴」面板建一条，再回来选。';
    tlBox.appendChild(p);
  }
  body.appendChild(tlBox);

  /* ---- 工具条：搜索 + 排序 + 新增 ---- */
  const tools = document.createElement('div');
  tools.className = 'wess__tools';

  const search = document.createElement('input');
  search.type = 'search';
  search.className = 'input input--sm wess__search';
  search.placeholder = '搜成员名 / 日期 / 正文…';
  search.autocomplete = 'off';
  search.value = essSearch;
  let timer = null;
  search.addEventListener('input', () => {
    clearTimeout(timer);
    // 735 条过一遍很快，但连打时没必要每个键都重画
    timer = setTimeout(() => {
      essSearch = search.value;
      essShown = ESS_PAGE;
      renderEssencesPanel();
    }, 120);
  });

  const count = document.createElement('span');
  count.className = 'wess__count';
  /*
    条数旁边带上来源的分布：三种 kind 的条数加起来必然等于总数 ——
    "一条都不能丢"这件事，一眼就能对上账（用户就是按这个核的）。
  */
  const kindTally = Object.keys(ESSENCE_KIND_LABEL)
    .map((k) => [k, all.filter((e) => essenceKindOf(e) === k).length])
    .filter(([, n]) => n > 0)
    .map(([k, n]) => `${ESSENCE_KIND_LABEL[k]} ${n}`)
    .join(' · ');
  count.textContent = essSearch.trim()
    ? `命中 ${list.length} / 共 ${all.length} 条`
    : `共 ${all.length} 条${kindTally ? `（${kindTally}）` : ''}`;
  count.title = kindTally ? `按来源分布：${kindTally}（加起来 = 总数）` : '';

  const sort = document.createElement('button');
  sort.type = 'button';
  sort.className = 'btn btn--ghost btn--sm';
  sort.textContent = essSortDesc ? '新的在前 ↓' : '旧的在前 ↑';
  sort.title = '换一下排序方向（只影响这里的显示和新增时的落点，数据本身一直是按日期排的）';
  sort.addEventListener('click', () => {
    essSortDesc = !essSortDesc;
    renderEssencesPanel();
  });

  const addBtn = panelBtn('＋ 新增一条', '在最上面打开新增表单', () => openEssenceForm(tools, status));
  tools.append(search, count, sort, addBtn);
  body.appendChild(tools);

  if (!list.length) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = all.length ? '没有命中的精华，换个关键词试试。' : '一条精华都没有，点「＋ 新增一条」。';
    body.appendChild(p);
  } else {
    /*
      只画前 essShown 条。735 条全塞进 DOM 面板会明显卡（每次重画都要
      重建上万个节点），所以先画一屏，"加载更多"一次加 60 条。
      行里不放输入框：改内容要点「编辑」进单条表单 —— 一行一个输入框
      不但挤，还会让"每敲一个字就重画列表"变成灾难。
    */
    const ul = document.createElement('ul');
    ul.className = 'wess__rows';
    for (let i = 0; i < shown; i += 1) ul.appendChild(essenceRow(list[i], status));
    body.appendChild(ul);

    if (shown < list.length) {
      const more = document.createElement('div');
      more.className = 'wess__more';
      const b = panelBtn(
        `加载更多（还有 ${list.length - shown} 条）`,
        '接着往下画 60 条',
        () => {
          essShown = Math.min(list.length, essShown + ESS_PAGE);
          renderEssencesPanel();
        },
      );
      more.appendChild(b);
      body.appendChild(more);
    } else if (list.length > ESS_PAGE) {
      const p = document.createElement('p');
      p.className = 'hint wess__end';
      p.textContent = `这 ${list.length} 条都画出来了。`;
      body.appendChild(p);
    }
  }

  foot.append(
    panelBtn('关闭面板', '关掉这个面板（没保存的改动留着，切回来还在）', () => openWorkspace('docs')),
    /*
      「导入最新精华」（2026-10-06 加）：把导出管线产出的月度文件（HTML 或整个 zip）并进来。
      只增不改 —— 已有的精华一条都不动，重复的自动跳过（去重规则见 tools/salon/merge.mjs）。
    */
    panelBtn('导入最新精华', '把新的群精华导出文件（月度 HTML 或整个压缩包）并进来：只增不改、重复的自动跳过', () =>
      importEssenceFile(status)),
    panelBtn('看 /salon/', '在新标签页打开预览站点里的冰室精华页（要先构建过）', () => {
      window.open(`${PREVIEW_URL}/salon/`, '_blank', 'noopener');
    }),
    panelBtn('保存并重新构建', '写进 src/data/salon.json 并重新构建站点', () =>
      saveSalon(els.essSave, status), true, 'ess-save'),
  );
  els.essSave = $('ess-save');
}

/**
 * 「导入最新精华」：选一个文件 → 发给服务端 → 服务端解析、合并、重新构建。
 *
 * 服务端那边是**直接写盘**的，所以回来之后必须把 salonDraft 丢掉重读一遍
 * （不然界面上还是导入前那一份，用户再点「保存并重新构建」就把刚导进来的东西覆盖没了）。
 */
function importEssenceFile(status) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.html,.htm,.zip,text/html,application/zip,application/x-zip-compressed';
  /*
    挂进文档（隐藏）再点：① 浏览器行为完全一样；② 验收脚本能用 CDP 的
    DOM.setFileInputFiles 真的把压缩包塞进来，走的是**和用户点按钮一模一样**那条路。
    选完 / 取消都会删掉，不留节点。
  */
  input.id = 'essence-import-file';
  input.hidden = true;
  document.body.appendChild(input);
  const drop = () => input.remove();
  input.addEventListener('cancel', drop);
  input.addEventListener('change', async () => {
    const file = input.files && input.files[0];
    if (!file) { drop(); return; }
    statusPill('正在导入精华…', 'warn');
    try {
      const res = await fetch(`/api/salon/import?name=${encodeURIComponent(file.name)}`, {
        method: 'POST',
        body: file,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || data.ok === false) {
        throw new Error(data?.error || data?.message || `HTTP ${res.status}`);
      }
      const r = data.report ?? {};
      /* 服务端已经写盘了：把草稿丢掉，重新读一遍 */
      salonDraft = null;
      await loadSalon();
      const lines = [
        `导入 ${r.source || file.name}`,
        `解析 ${r.parsed?.items ?? 0} 条（图片 ${r.parsed?.images ?? 0} 张）`,
        `新增 ${r.added ?? 0} 条${r.addedIds?.length ? `（${r.addedIds[0]}…${r.addedIds[r.addedIds.length - 1]}）` : ''}`,
        `跳过 ${r.skipped ?? 0} 条（站里已经有）`,
      ];
      if (r.newMembers?.length) lines.push(`新成员：${r.newMembers.join('、')}`);
      if (r.images) lines.push(`写入图片 ${r.images} 张`);
      lines.push(`现在共 ${r.after?.essences ?? '?'} 条精华 / ${r.after?.members ?? '?'} 位成员`);
      if (data.built) lines.push(`已重新构建（${data.ms} ms）`);
      for (const w of r.warnings ?? []) lines.push(`⚠ ${w}`);
      toast(lines.join('\n'));
      statusPill(r.added ? `导入了 ${r.added} 条精华` : '没有新条目（都是已有的）', r.added ? 'ok' : '');
    } catch (err) {
      toast(`导入失败：${err.message}`, true);
      statusPill('导入失败', 'error');
    } finally {
      drop();
    }
    await openEssencesModal();
  });
  input.click();
}

/** 一个成员的小圆头像（列表行 / 多选清单里都用它） */
function memberAvatarEl(m) {
  if (m?.avatar) {
    const img = document.createElement('img');
    img.className = 'wess__avatar';
    img.src = previewImgSrc(m.avatar);
    img.alt = '';
    img.loading = 'lazy';
    img.title = m.name;
    return img;
  }
  const ph = document.createElement('span');
  ph.className = 'wess__avatar wess__avatar--none';
  ph.textContent = String(m?.name || '?').slice(0, 1);
  ph.title = m?.name || '未知成员';
  return ph;
}

/**
 * 一条精华的成员那格：头像叠着排 + 名字用「、」连起来。
 *
 * 一条精华可以有多个成员（完美对话就是），所以这里**全部列出来** ——
 * 只显示第一个的话，看起来就像那条精华只属于一个人。
 */
function essenceWhoEl(e) {
  const wrap = document.createElement('span');
  wrap.className = 'wess__who';
  const members = essenceMembers(e);
  if (!members.length) {
    wrap.classList.add('wess__who--missing');
    wrap.textContent = '未知成员';
    return wrap;
  }
  const faces = document.createElement('span');
  faces.className = 'wess__faces';
  for (const m of members) faces.appendChild(memberAvatarEl(m));
  const names = document.createElement('span');
  names.className = 'wess__names';
  names.textContent = members.map((m) => m.name).join('、');
  wrap.append(faces, names);
  return wrap;
}

/** 列表里的一行：日期 时间 成员（可多个） 正文开头 图片数 种类 + 编辑/删除 */
function essenceRow(e, status, onSaved = null) {
  const li = document.createElement('li');
  li.className = 'wess__row';
  li.dataset.essId = e.id;

  const when = document.createElement('span');
  when.className = 'wess__when';
  when.textContent = `${e.date}${e.time ? ` ${e.time}` : ''}`;

  const who = essenceWhoEl(e);

  const text = document.createElement('span');
  text.className = 'wess__text';
  const body = String(e.text || '').replace(/\s+/g, ' ').trim();
  text.textContent = body.length > 60 ? `${body.slice(0, 60)}…` : body || '（没有文字）';
  if (!body) text.classList.add('wess__text--empty');

  const meta = document.createElement('span');
  meta.className = 'wess__meta';
  const kind = essenceKindOf(e);
  const tag = document.createElement('em');
  tag.className = `wess__kind wess__kind--${kind}`;
  tag.textContent = ESSENCE_KIND_LABEL[kind];
  tag.title = '这一条的来源（只给编辑器看，站点页面不按它分组）';
  const bits = [];
  if (e.images?.length) bits.push(`${e.images.length} 张图`);
  const eraName = salonEraName(e.eraId);
  bits.push(eraName || '（不在任何年代里）');
  meta.append(tag, document.createTextNode(' ' + bits.join(' · ')));

  const ops = document.createElement('span');
  ops.className = 'wess__ops';
  const edit = panelBtn('编辑', '改这一条（成员 / 日期时间 / 正文 / 图片）', () => {
    openEssenceForm(li, status, e, onSaved);
  });
  edit.classList.add('boardedit__mini');
  const del = panelBtn('删除', '删掉这一条（会问一次）', () => {
    if (!confirm(`删掉 ${e.date}${e.time ? ` ${e.time}` : ''}「${essenceMemberText(e)}」的一条精华？`)) return;
    const idx = salonDraft.essences.indexOf(e);
    if (idx >= 0) salonDraft.essences.splice(idx, 1);
    markPanelDirty(status, 'salon');
    (onSaved ?? renderEssencesPanel)();
  });
  del.classList.add('boardedit__mini', 'boardedit__del');
  ops.append(edit, del);

  li.append(when, who, text, meta, ops);
  return li;
}

/**
 * 一条精华的表单：新增（`existing` 为空）或者编辑某一条。
 * 插在 `host` 后面（列表行的下面 / 工具条的下面），不进新弹窗 ——
 * 面板已经够深了，再叠一层弹窗只会让人找不到退路。
 *
 * 图片：`images` 数组是唯一的真相，上传就把 /img/uploads/... 追加进去。
 * 从 QQ 拖进来、截图 Ctrl+V、点按钮选文件三条路都在（attachImageIntake）。
 */
function openEssenceForm(host, status, existing = null, onSaved = null) {
  host.parentNode?.querySelector('.wess__form')?.remove();

  const isNew = !existing;
  /*
    不管新增还是编辑，表单改的都是**这一份副本**，点「保存这一条」才写回数组。
    编辑时如果直接抓着原对象改，点「取消」也回不去了（改到一半点取消，
    那条精华已经被改脏了）—— 和页面工作台 commitPageBlocks 一个道理。
  */
  const draft = existing
    ? { ...existing, memberIds: [...essenceMemberIds(existing)], images: [...(existing.images ?? [])] }
    : {
        id: newEssenceId(),
        memberIds: salonDraft.members[0] ? [salonDraft.members[0].id] : [],
        kind: 'text',
        date: localDateKey(),
        time: '',
        text: '',
        images: [],
        eraId: '',
      };
  // 老数据只有 memberId：进表单就归一到 memberIds（保存时服务端也认这一套）
  if (!Array.isArray(draft.memberIds)) draft.memberIds = essenceMemberIds(draft);
  delete draft.memberId;

  const form = document.createElement('div');
  form.className = 'wess__form';
  const title = document.createElement('h4');
  title.className = 'wbox__title';
  title.textContent = isNew ? `新增一条精华（id ${draft.id}）` : `编辑 ${draft.id}`;
  form.appendChild(title);

  /*
    成员：一条精华可以挂**好几个**人（2023-07-19 那场完美对话 = 虹星 + 花花），
    所以用勾选清单而不是单选下拉。

    顺序 = 对话里出现的顺序，是有意义的，所以这里维护的是一个**数组**：
    勾上就追加到末尾、取消就摘掉，不去按成员表重排。清单每次按这个数组的顺序
    显示已勾选的人在前，改顺序就是「先全取消再按想要的顺序勾一遍」。
  */
  const members = salonDraft.members;
  const picked = [...draft.memberIds];
  const pickBox = document.createElement('div');
  pickBox.className = 'wess__members';
  const pickHead = document.createElement('p');
  pickHead.className = 'hint wess__membersHead';
  const paintPickHead = () => {
    pickHead.textContent = picked.length
      ? `已选 ${picked.length} 人：${picked.map((id) => memberById(id)?.name || id).join('、')}`
      : '一个人都没选 —— 这条精华在站点上会显示成「未知成员」（保存是允许的）';
    pickHead.classList.toggle('is-bad', !picked.length);
  };
  pickBox.appendChild(pickHead);

  const grid = document.createElement('div');
  grid.className = 'wess__memberGrid';
  const boxes = [];
  for (const m of members) {
    const lab = document.createElement('label');
    lab.className = 'wess__member';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.value = m.id;
    cb.checked = picked.includes(m.id);
    cb.addEventListener('change', () => {
      const at = picked.indexOf(m.id);
      if (cb.checked) {
        if (at < 0) picked.push(m.id);
      } else if (at >= 0) {
        picked.splice(at, 1);
      }
      paintPickHead();
      // 选中的人排到前面，一眼能看出这条精华现在挂着谁
      boxes.sort((a, b) => {
        const ai = picked.indexOf(a.cb.value);
        const bi = picked.indexOf(b.cb.value);
        return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi);
      });
      for (const b of boxes) grid.appendChild(b.lab);
    });
    lab.append(cb, memberAvatarEl(m));
    const name = document.createElement('span');
    name.className = 'wess__memberName';
    name.textContent = m.name;
    lab.appendChild(name);
    boxes.push({ lab, cb, name: m.name });
    grid.appendChild(lab);
  }
  pickBox.appendChild(grid);
  const sortBtn = panelBtn('把已选的排到前面', '顺序 = 对话里出现的顺序，勾选的先后就是顺序', () => {
    boxes.sort((a, b) => {
      const ai = picked.indexOf(a.cb.value);
      const bi = picked.indexOf(b.cb.value);
      return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi);
    });
    for (const b of boxes) grid.appendChild(b.lab);
  });
  sortBtn.classList.add('boardedit__mini');
  pickBox.appendChild(sortBtn);
  paintPickHead();
  form.appendChild(
    panelRow(
      '成员（可多选）',
      pickBox,
      '成员名和头像来自「成员」面板，这里只存 id。改成员那里保存后，这条会跟着变。',
    )
  );

  /* 种类：只给编辑器看，站点页面不按它分组 */
  const kindSel = document.createElement('select');
  kindSel.className = 'input';
  for (const [k, label] of Object.entries(ESSENCE_KIND_LABEL)) {
    const o = document.createElement('option');
    o.value = k;
    o.textContent = `${label}（${k}）`;
    kindSel.appendChild(o);
  }
  kindSel.value = essenceKindOf(draft);
  kindSel.addEventListener('change', () => {
    draft.kind = kindSel.value;
  });
  form.appendChild(
    panelRow('种类', kindSel, '文字 / 完美对话 / AI 创作。站点不按它分组，只是方便在这儿筛。'),
  );

  const dateWrap = document.createElement('div');
  dateWrap.className = 'wess__dt';
  const eraTag = document.createElement('em');
  eraTag.className = 'wess__era';
  const paintEra = (d) => {
    const id = eraIdForDate(d);
    eraTag.textContent = id ? `落在年代：${salonEraName(id)}` : '不在任何年代里（eraId 留空）';
    eraTag.classList.toggle('wess__era--none', !id);
  };
  const dateEl = dayPicker(draft.date, (v) => {
    draft.date = v;
    paintEra(v);
  });
  const timeEl = boardInput(draft.time ?? '', '19:44', (v) => {
    draft.time = v;
  });
  timeEl.classList.add('wtime');
  dateWrap.append(dateEl, timeEl, eraTag);
  paintEra(draft.date);
  form.appendChild(panelRow('日期 / 时间', dateWrap, '时间是 HH:MM，可以留空。年代（eraId）按日期自动落，不用手填。'));

  form.appendChild(
    panelRow(
      '正文',
      panelArea(draft.text ?? '', '这一条的内容；只有图片的话就留空', 4, (v) => {
        draft.text = v;
      }),
      '纯文本（站点那边不做 Markdown 渲染）。',
    )
  );

  const imgWrap = document.createElement('div');
  imgWrap.className = 'wess__imgs';
  const paintImgs = () => {
    imgWrap.textContent = '';
    if (!draft.images.length) {
      const p = document.createElement('p');
      p.className = 'hint';
      p.textContent = '还没有图片。';
      imgWrap.appendChild(p);
    }
    draft.images.forEach((src, i) => {
      const cell = document.createElement('div');
      cell.className = 'wess__imgcell';
      const img = document.createElement('img');
      img.src = previewImgSrc(src);
      img.alt = '';
      img.loading = 'lazy';
      img.title = src;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'wess__imgdel';
      del.textContent = '×';
      del.title = '把这张从这一条里去掉（不会删文件）';
      del.addEventListener('click', () => {
        draft.images.splice(i, 1);
        paintImgs();
      });
      const cut = cropButton({
        label: '精华图片',
        get: () => String(draft.images[i] || ''),
        set: (v) => {
          draft.images[i] = v;
        },
        after: () => paintImgs(),
      });
      cut.className = 'wess__imgdel wess__imgcrop';
      cut.textContent = '裁';
      cell.append(img, cut, del);
      imgWrap.appendChild(cell);
    });
  };
  paintImgs();

  const imgSlot = document.createElement('div');
  imgSlot.className = 'wess__imgadd';
  const file = document.createElement('input');
  file.type = 'file';
  file.accept = IMAGE_ACCEPT;
  file.multiple = true;
  file.hidden = true;
  const pick = panelBtn('＋ 加图片', '一次可以选多张；也可以直接把图拖进来，或截图后 Ctrl+V', () => file.click());
  imgSlot.append(pick, file);
  const entry = attachImageIntake({
    el: imgSlot,
    input: file,
    multiple: true,
    label: '精华图片',
    onFiles: async (files) => {
      pick.disabled = true;
      try {
        for (const f of files) {
          const p = await uploadImage(f);
          draft.images.push(p);
          toastUploaded(`精华图片已上传：${p}`);
        }
      } finally {
        pick.disabled = false;
        paintImgs();
      }
    },
    // 多图的地方拖进来的是链接的话一律不接（一张链接图不如让他自己贴地址）
    onUrl: () => toast('这里收图片文件：从网页拖过来的链接请用「选图片」上传', true),
  });
  form.appendChild(panelRow('图片', imgSlot, '上传后把 /img/uploads/... 追加进这一条的 images 里，一张一个格子。'));
  imgSlot.insertBefore(clipboardButton(entry), pick.nextSibling);
  form.appendChild(imgWrap);

  const actions = document.createElement('div');
  actions.className = 'wess__formact';
  const save = panelBtn(isNew ? '保存这一条' : '改好了', '写进草稿（整个面板还要点「保存并重新构建」才落盘）', () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date)) {
      toast('先选个日期', true);
      return;
    }
    /*
      成员**允许一个都不选**：数据里本来就有一条精华挂不到人的情况（群精华里
      那种"系统消息"），站点上渲染成「未知成员」。所以这里只提醒一句，不拦着存 ——
      拦下来就等于"这条精华我存不了"，比存成未知成员糟得多。
    */
    if (!picked.length && !draft.text.trim() && !draft.images.length) {
      toast('正文和图片至少留一样，不然这一条页面上是空的', true);
      return;
    }
    draft.memberIds = [...picked];
    draft.eraId = eraIdForDate(draft.date);
    if (isNew) {
      salonDraft.essences.push(draft);
    } else {
      // 编辑：把这一份改好的副本替回数组里（原地改是取消不掉的，见上面）
      const at = salonDraft.essences.findIndex((e) => e.id === draft.id);
      if (at >= 0) salonDraft.essences[at] = draft;
      else salonDraft.essences.push(draft);
    }
    markPanelDirty(status, 'salon');
    form.remove();
    (onSaved ?? renderEssencesPanel)();
    toast(
      (isNew ? '加好了' : '改好了') +
        (picked.length ? '' : '（一个成员都没选，站点上会显示「未知成员」）') +
        '，记得点「保存并重新构建」',
    );
  }, true);
  const cancel = panelBtn('取消', '这一条不做了', () => form.remove());
  actions.append(save, cancel);
  form.appendChild(actions);

  host.after(form);
  form.scrollIntoView({ block: 'nearest' });
}

/* ---------- 成员 ---------- */

async function openMembersModal() {
  markWorkspaceActive('members');
  els.membersModal.hidden = false;
  els.memEditor.textContent = '正在读取…';
  try {
    await loadSalon();
  } catch (err) {
    els.memEditor.textContent = `读取失败：${err.message}`;
    return;
  }
  renderMembersPanel();
}

function closeMembersModal() {
  els.membersModal.hidden = true;
}

/**
 * 成员「马甲」那一栏：一条一个小芯片（和文章「标签」同一套手感：回车 / 逗号确认、
 * 点 ✕ 删、空框按退格删最后一条）。
 *
 * 用户原话（2026-09-27）：
 *   「为成员编辑器里增加一个马甲功能。例如羽之颂有时也会以澄净羽之颂出现在文本里，
 *     SSW 有时也会以 SSWTLZZ 出现在文本里，虹星有时候也会以亚卡莱特或是其声出现，
 *     应当可以给成员编入多条马甲。当网页中出现马甲字段时，鼠标指上一样会和成员名字
 *     一样出现应该有的所有要素（头像 名字 链接等）。若是成员名字叫 SSW、马甲是
 *     SSWTLZZ 这种完全覆盖的情况，则取 SSWTLZZ 这个更长的；若是名字叫 SSWTLZZ、
 *     马甲是 SSW，也一样取 SSWTLZZ 整体划线。」
 *
 * 这一栏**只负责收集字符串**：谁会被链上、长名怎么赢，是构建期 tools/memlink 的
 * buildMatcher 现算的（正式名和马甲平等地按长度从长到短排）。面板这边一条都不预判、
 * 也不拦 —— 用户选的「保持面板干净」，不要包含关系的提示。
 *
 * 上限 20 条跟着服务端 cleanAliases 走：超了会被静默截掉，所以这里到顶就不再收，
 * 并且把那句话写在下面那行小字里（否则"填了第 21 条、保存后没了"最难查）。
 */
function memberAliasField(m, onDirty) {
  const MAX = 20;
  /** 马甲都存 m.aliases；老数据没有这个字段时补一个空数组 */
  const list = () => (Array.isArray(m.aliases) ? m.aliases : (m.aliases = []));

  const wrap = document.createElement('div');
  wrap.className = 'wmem__alias';

  const chips = document.createElement('div');
  chips.className = 'chips';
  chips.dataset.aliasBox = '';

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'chips__input';
  input.placeholder = '回车或逗号添加，例如：澄净羽之颂';

  const note = document.createElement('p');
  note.className = 'hint wrow__hint';

  const paint = () => {
    for (const node of Array.from(chips.querySelectorAll('.chip'))) node.remove();
    for (const a of list()) {
      const chip = document.createElement('span');
      chip.className = 'chip';
      const label = document.createElement('span');
      label.textContent = a;
      const x = document.createElement('button');
      x.type = 'button';
      x.className = 'chip__x';
      x.textContent = '✕';
      x.title = `删掉马甲「${a}」`;
      x.addEventListener('click', () => remove(a));
      chip.append(label, x);
      chips.insertBefore(chip, input);
    }
    const n = list().length;
    note.textContent = n >= MAX ? `已经 ${MAX} 条，到上限了（再多会被截掉）` : `已填 ${n} 条（最多 ${MAX}）`;
  };

  const add = (raw) => {
    const a = String(raw ?? '').trim();
    if (!a) return false;
    if (list().includes(a)) return false;   // 同一个人的写法不重复
    if (list().length >= MAX) return false;
    list().push(a);
    onDirty();
    paint();
    return true;
  };

  function remove(a) {
    m.aliases = list().filter((x) => x !== a);
    onDirty();
    paint();
  }

  const commit = () => {
    const value = input.value;
    if (!value.trim()) return;
    value
      .split(/[,，\n]/)
      .map((v) => v.trim())
      .filter(Boolean)
      .forEach(add);
    input.value = '';
    paint();
  };

  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      commit();
    } else if (ev.key === 'Backspace' && input.value === '' && list().length) {
      remove(list()[list().length - 1]);
    }
  });
  input.addEventListener('input', () => {
    if (/[,，\n]/.test(input.value)) commit();
  });
  input.addEventListener('blur', commit);

  chips.append(input);
  wrap.append(chips, note);
  paint();
  return wrap;
}

function renderMembersPanel() {
  const { body, foot, status } = panelShell(els.memEditor, {
    hint:
      '精华里**只存成员 id**（一条精华可以挂好几个人），名字和头像全在这张表里现查 —— ' +
      '所以在这里改名字 / 换头像，这个人所有的精华（包括首页那条「每日精华」）都会跟着变。' +
      '改完点「保存并重新构建」才看得到。',
    group: 'salon',
  });

  const members = salonDraft.members;
  const holders = {};

  /*
    「名下 N 条」是按 memberIds 里**包含**这个人算的（不是 memberId 相等）——
    一条精华挂两个人，两个人名下就都算这一条，所以各人条数相加大于等于总条数。
    「被挂到」那行是去重后的条数，用来和精华面板的总数对账。
  */
  const perMemberTotal = members.reduce((n, m) => n + essenceCountOf(m.id), 0);
  const touched = new Set();
  for (const e of salonDraft.essences ?? []) {
    for (const id of essenceMemberIds(e)) touched.add(e.id);
  }
  const total = (salonDraft.essences ?? []).length;

  const note = panelBox(
    `成员（${members.length} 人）`,
    '「精华」面板里的每一条都指向这里的一个 id（可以指向好几个人）。删掉一个成员，引用他的精华会显示成「未知成员」' +
      '（站点那边就是这么兜底的），精华本身不会消失。' +
      '另外：这张表还会被构建期用来把**全站正文里**出现的成员名（含每个人的「马甲」）自动链上' +
      '（悬停浮出头像名片，点进「介绍页」）—— 只链这里写下的写法，所以旧名（比如「花花」）' +
      '不写进马甲就永远不会被链。',
  );
  const tally = document.createElement('p');
  tally.className = 'hint';
  tally.textContent =
    `名下条数合计 ${perMemberTotal} 次（一条精华挂 N 个人就算 N 次）· ` +
    `至少挂到一个成员的精华 ${touched.size} / 共 ${total} 条` +
    (total - touched.size > 0 ? `（另 ${total - touched.size} 条一个成员都没挂，站点上显示「未知成员」）` : '');
  note.appendChild(tally);

  if (!members.length) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = '一个成员都没有。点下面的「＋ 新增成员」。';
    note.appendChild(p);
  }

  members.forEach((m) => {
    const row = document.createElement('div');
    row.className = 'wmem';
    row.dataset.memberId = m.id;

    const head = document.createElement('div');
    head.className = 'wmem__head';
    const idTag = document.createElement('em');
    idTag.className = 'wmem__id';
    idTag.textContent = m.id;
    idTag.title = 'id 是精华指向这个人的依据，改名不改 id';
    const count = document.createElement('span');
    count.className = 'wmem__count';
    const n = essenceCountOf(m.id);
    count.textContent = n ? `名下 ${n} 条精华` : '名下还没有精华';
    count.classList.toggle('wmem__count--none', !n);
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'btn btn--ghost boardedit__mini boardedit__del';
    del.textContent = '删除';
    del.title = '删掉这个成员';
    del.addEventListener('click', () => {
      const msg = n
        ? `${m.name} 名下还有 ${n} 条精华。删掉之后那 ${n} 条会显示成「未知成员」（精华本身不会消失）。确定删掉他吗？`
        : `删掉成员 ${m.name}？`;
      if (!confirm(msg)) return;
      const i = salonDraft.members.indexOf(m);
      if (i >= 0) salonDraft.members.splice(i, 1);
      markPanelDirty(status, 'salon');
      renderMembersPanel();
    });
    head.append(idTag, count, del);

    const fields = document.createElement('div');
    fields.className = 'wmem__fields';

    /* 头像地址框和缩略图同步（和「关于我」那套一样） */
    const avatarInput = boardInput(m.avatar ?? '', '/img/uploads/xxx.png 或 https://…', () => {});
    const slot = imageSlot({
      label: '成员头像',
      getValue: () => m.avatar,
      setValue: (v) => { m.avatar = v; },
      // 头像存的是路径，改了之后列表里那个圆形缩略图要跟着换
      onValue: (v) => {
        avatarInput.value = v;
        refreshEssenceRows([m.id]);
      },
      onChanged: () => {
        markPanelDirty(status, 'salon');
      },
      hint: '留空的话页面上画一个带首字的占位圆。',
    });
    holders[m.id] = slot;
    // 同上：slot 有了才挂回调
    avatarInput.addEventListener('input', () => {
      slot.sync(avatarInput.value, true);
      markPanelDirty(status, 'salon');
      refreshEssenceRows([m.id]);
    });
    fields.appendChild(panelRow('头像', slot.el));
    fields.appendChild(
      panelRow(
        '名字',
        boardInput(m.name ?? '', '成员名', (v) => {
          m.name = v;
          markPanelDirty(status, 'salon');
          // 精华列表里显示的就是这个名字，改一个字它就该跟着变
          refreshEssenceRows([m.id]);
        }),
        '改名不影响 id，所以他名下那几条精华一条都不会丢。',
      )
    );
    fields.appendChild(panelRow('头像地址', avatarInput));

    /* 马甲（可选，可以多条）：正文里写到这些写法时，跟正式名一样浮出名片、点进介绍页。
       名片上写的永远是正式名 —— 正文写「亚卡莱特」，浮出来的是「虹星」。 */
    fields.appendChild(
      panelRow(
        '马甲',
        memberAliasField(m, () => markPanelDirty(status, 'salon')),
        '同一个人的别的写法，可以填很多条（例如羽之颂 → 澄净羽之颂、虹星 → 亚卡莱特 / 其声）。' +
          '正文里出现马甲时，跟正式名一样浮出名片（头像 + 正式名）并点进「介绍页」。' +
          '**长的优先**：写了「SSW」又写了「SSWTLZZ」，正文里的「SSWTLZZ」会整段认成一个人，' +
          '不会拆成「SSW」+「TLZZ」；反过来（名字 SSWTLZZ、马甲 SSW）也一样。' +
          '纯英文/数字的马甲要求左右不是字母数字（否则 Draw 里的 raw 也会被链上）；中文马甲不要求，' +
          '所以太短的容易误伤（例如「其声」会把「其声音」也链上）。',
      )
    );

    /* 卡片特效（可选）：名片上那轮落日 + 名字下面那行小字 + 放大头像时固定显示的图。
       三样都只有"特殊化"的成员才用得上（Raw 现在用了全套），留空就什么都不加。 */
    const zoomSlot = imageSlot({
      label: '放大图',
      getValue: () => m.zoom,
      setValue: (v) => { m.zoom = v; },
      onValue: (v) => { zoomInput.value = v; },
      onChanged: () => { markPanelDirty(status, 'salon'); },
      hint: '鼠标移到名片头像上时，放大框里固定显示这张；留空 = 就用头像那张。',
    });
    const zoomInput = boardInput(m.zoom ?? '', '/img/members/xxx.png 或 https://…', (v) => {
      m.zoom = v.trim();
      zoomSlot.sync(zoomInput.value, true);
      markPanelDirty(status, 'salon');
    });
    fields.appendChild(panelRow(
      '卡片特效',
      (() => {
        const box = document.createElement('div');
        box.className = 'wmem__fx';
        const sun = document.createElement('label');
        sun.className = 'wmem__sun';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = m.sun === true;
        cb.addEventListener('change', () => { m.sun = cb.checked; markPanelDirty(status, 'salon'); });
        const cbText = document.createElement('span');
        cbText.textContent = '落日';
        sun.append(cb, cbText);
        box.append(
          sun,
          boardInput(m.title ?? '', '称号，例如：冰室之主', (v) => {
            m.title = v.trim();
            markPanelDirty(status, 'salon');
          }),
        );
        return box;
      })(),
      '落日 = 名片上半画一轮蒸汽波落日；右边填「称号」（名字下面那行小字，例如「冰室之主」）。',
    ));
    fields.appendChild(panelRow('放大图', zoomSlot.el));
    fields.appendChild(panelRow('放大图地址', zoomInput));

    /* 介绍页地址：填了之后，全站正文里出现的这个名字会变成可点的链接
       （悬停浮出头像名片）；留空就只有名片、点不动。构建期由 tools/memlink 用。 */
    fields.appendChild(
      panelRow(
        '介绍页',
        withAnchorPick(boardInput(m.url ?? '', '/members/xxx/ 或 https://…', (v) => {
          m.url = v.trim();
          markPanelDirty(status, 'salon');
        })),
        '填了之后，全站正文里出现的这个名字会变成可点的链接（悬停浮出头像名片）；留空 = 只有名片、点不动。改完要「保存并重新构建」。',
      ),
    );

    row.append(head, fields);
    note.appendChild(row);
  });

  note.appendChild(
    panelBtn('＋ 新增成员', '新 id 自动生成，不会和现有的撞', () => {
      salonDraft.members.push({ id: newMemberId(), name: `新成员${salonDraft.members.length + 1}`, avatar: '', url: '', aliases: [], title: '', sun: false, zoom: '' });
      markPanelDirty(status, 'salon');
      renderMembersPanel();
    }),
  );
  body.appendChild(note);

  /*
    头像接入口是挂在 DOM 上的，重画面板会把它们带走；被带走的那几个
    在查表（pruneIntakes）时会被剔掉，下次重画会自动重新注册，不用手动清理。
    ⚠ 别在 attachImageIntake 里 prune：那个时刻这些格子还没 append 进面板，
      prune 会把刚注册的当成"被带走"删掉（2026-11-26 的 bug，见 pruneIntakes）。
  */

  foot.append(
    panelBtn('关闭面板', '关掉这个面板（没保存的改动留着，切回来还在）', () => openWorkspace('docs')),
    panelBtn('重新读取', '把盘上的值重新读一遍（没保存的改动会丢）', async () => {
      if (!confirm('重新读盘会丢掉还没保存的改动，确定吗？')) return;
      salonDraft = null;
      salonDirty = false;
      await loadSalon();
      renderMembersPanel();
    }),
    panelBtn('看 /salon/', '在新标签页打开预览站点里的冰室精华页（要先构建过）', () => {
      window.open(`${PREVIEW_URL}/salon/`, '_blank', 'noopener');
    }),
    panelBtn('保存并重新构建', '写进 src/data/salon.json 并重新构建站点', () =>
      saveSalon(els.memSave, status), true, 'mem-save'),
  );
  els.memSave = $('mem-save');
}

/**
 * 成员改了名字 / 头像之后，把「精华」面板列表里属于他的那几行就地刷一遍。
 *
 * 为什么不整个 renderEssencesPanel()：那会把滚动位置和"加载到第几条"
 * 一起重来，几百条的位置一丢就得重新翻。而这里要改的只是名字和缩略图，
 * 就地改文本最省事，也不打断手上正在做的事。
 *
 * 一条精华挂好几个成员时，只要有**任意一个**改到了就整行的成员那格重画 ——
 * 名字用「、」连着、头像叠着排，单独改一个名字就得两个一起重排。
 */
function refreshEssenceRows(memberIds) {
  if (!els.essencesModal || els.essencesModal.hidden) return;
  const ids = new Set(memberIds);
  for (const li of els.essEditor.querySelectorAll('.wess__row')) {
    const e = (salonDraft?.essences ?? []).find((x) => x.id === li.dataset.essId);
    if (!e || !essenceMemberIds(e).some((id) => ids.has(id))) continue;
    const who = li.querySelector('.wess__who');
    if (!who) continue;
    who.replaceWith(essenceWhoEl(e));
  }
}

/* ---------------------------------------------------------------
   事件绑定
   --------------------------------------------------------------- */

function bindEvents() {
  /*
    先把「页面 / 独立页面」两套面板共用的那几块控件插好锚点，
    之后才能在两个面板之间来回搬（见 mountStudioHost）。
  */
  initStudioAnchors();
  paintWorkspaceSwitch();

  // 左上角总入口：点开是工作面清单，点哪项直接切过去
  els.btnHub.addEventListener('click', (ev) => {
    ev.stopPropagation();
    toggleHubMenu();
  });
  // 点别处、或者窗口大小变了，就把清单收起来（位置是算出来的，留着会错位）
  document.addEventListener('click', (ev) => {
    if (els.hubMenu.hidden) return;
    if (ev.target.closest?.('#hub-menu') || ev.target.closest?.('#btn-hub')) return;
    closeHubMenu();
  });
  window.addEventListener('resize', closeHubMenu);

  // 类型标签
  els.typeTabs.addEventListener('click', (ev) => {
    const tab = ev.target.closest('.tab');
    if (tab && tab.dataset.type) switchType(tab.dataset.type);
  });

  // 搜索
  // 搜索：加 120ms 防抖。连打时没必要每敲一个键就过一遍列表，
  // renderList 里还有一层"结果没变就不重建"的兜底。
  let searchTimer = null;
  els.search.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.search = els.search.value;
      renderList();
    }, 120);
  });

  // 新建
  els.btnNew.addEventListener('click', () => {
    if (state.dirty && !confirm('当前这篇还有未保存的修改（已暂存为草稿）。确定新建吗？')) return;
    startNew();
  });

  // 表单
  els.form.addEventListener('input', onFormChanged);
  els.form.addEventListener('change', onFormChanged);

  // 标题变化要同步标签页标题
  els.title.addEventListener('input', updateDocTitle);

  // 封面地址手输
  els.cover.addEventListener('input', () => {
    updateCoverPreview();
    onFormChanged();
  });

  // 封面：按钮 / 拖进来 / 粘进来，三条路都汇到下面这个 onFiles
  els.btnCoverUpload.addEventListener('click', () => els.coverFile.click());
  /* 封面上那个「截取」（有图才亮，靠 updateCoverPreview 里的 sync） */
  coverCropBtn = cropButton({
    label: '封面图',
    get: () => els.cover.value,
    set: (v) => {
      els.cover.value = v;
    },
    after: () => {
      updateCoverPreview();
      onFormChanged();
    },
  });
  coverCropBtn.classList.add('btn--sm');
  coverCropBtn.id = 'btn-cover-crop';
  els.btnCoverUpload.after(coverCropBtn);
  coverCropBtn.sync();
  const coverEntry = attachImageIntake({
    el: els.cover.closest('.cover') || els.cover,
    input: els.coverFile,
    label: '封面图',
    hint: '可拖入图片，或 QQ 截图后 Ctrl+V',
    onFiles: async ([file]) => {
      try {
        const p = await uploadImage(file);
        els.cover.value = p;
        updateCoverPreview();
        onFormChanged();
        toastUploaded(`封面已上传：${p}`);
      } catch (err) {
        toast(`上传失败：${err.message}`, true);
      }
    },
    // 从网页 / QQ 窗口拖过来的是链接，就当地址填进去
    onUrl: (url) => {
      els.cover.value = url;
      updateCoverPreview();
      onFormChanged();
      toast('封面地址已填上（拖进来的是链接，不是图片文件）');
    },
  });
  els.btnCoverClear.addEventListener('click', () => {
    els.cover.value = '';
    updateCoverPreview();
    onFormChanged();
  });
  /* 「粘贴」放在「上传」旁边：这一格的图也可以直接从剪贴板来 */
  els.btnCoverUpload.after(clipboardButton(coverEntry));

  // 标签
  els.tagsInput.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' || ev.key === ',' || ev.key === '，') {
      ev.preventDefault();
      commitTagInput();
    } else if (ev.key === 'Backspace' && els.tagsInput.value === '' && state.tags.length) {
      ev.preventDefault();
      removeTag(state.tags[state.tags.length - 1]);
    }
  });
  els.tagsInput.addEventListener('input', () => {
    if (/[,，]/.test(els.tagsInput.value)) commitTagInput();
  });
  els.tagsInput.addEventListener('blur', commitTagInput);

  // 正文
  els.body.addEventListener('input', onBodyChanged);
  els.body.addEventListener('keydown', (ev) => {
    // Tab 缩进两个空格
    if (ev.key === 'Tab' && !ev.ctrlKey && !ev.metaKey) {
      ev.preventDefault();
      insertText('  ');
      return;
    }
    // 列表里回车自动续行
    if (ev.key === 'Enter' && !ev.shiftKey && !ev.ctrlKey && !ev.metaKey) {
      const ta = els.body;
      const before = ta.value.slice(0, ta.selectionStart);
      const line = before.slice(before.lastIndexOf('\n') + 1);
      const m = /^(\s*)([-*+]|\d+\.)\s+(.*)$/.exec(line);
      if (m && m[3].trim() !== '') {
        ev.preventDefault();
        const marker = /^\d+\.$/.test(m[2]) ? `${parseInt(m[2], 10) + 1}.` : m[2];
        insertText(`\n${m[1]}${marker} `);
        return;
      }
      if (m && m[3].trim() === '') {
        ev.preventDefault();
        const ta2 = els.body;
        const lineStart = ta2.value.lastIndexOf('\n', ta2.selectionStart - 1) + 1;
        ta2.value = ta2.value.slice(0, lineStart);
        ta2.setSelectionRange(lineStart, lineStart);
        afterBodyEdit();
      }
    }
  });

  // 工具栏
  els.toolbar.addEventListener('click', (ev) => {
    const btn = ev.target.closest('.tool');
    if (btn && btn.dataset.cmd) runToolbar(btn.dataset.cmd);
  });

  // 保存
  els.btnSave.addEventListener('click', save);

  // 拉远端（另一位 / 机器人推上来的新内容）
  els.btnPull.addEventListener('click', doPullRemote);

  /*
    共享编辑器（2026-10-12）：顶栏另外两颗。
      · 动态：打开「协作」面板（顺带把"看过"的位置推到最新，角标就灭了）；
      · 发布上线：提交 → 先拉 → 推（和面板里那颗是同一个函数，会问一句再动手）。
  */
  els.btnActivity.addEventListener('click', () => openWorkspace('collab'));
  els.btnPublish.addEventListener('click', () => doPublish({ ask: true }));

  // 主题 / 预览开关
  els.btnTheme.addEventListener('click', cycleTheme);
  els.btnPreview.addEventListener('click', () => {
    state.previewOn = !state.previewOn;
    document.body.dataset.preview = state.previewOn ? 'on' : 'off';
    els.btnPreview.classList.toggle('is-on', state.previewOn);
    els.btnPreview.setAttribute('aria-pressed', state.previewOn ? 'true' : 'false');
    try {
      localStorage.setItem(PREVIEW_KEY, state.previewOn ? 'on' : 'off');
    } catch {
      /* 忽略 */
    }
    if (state.previewOn) renderPreview();
  });

  // 拖拽 / 粘贴插图（正文编辑器自己的那一套）
  bindImageDropAndPaste();

  // 其它上传点（封面、插入图片弹窗、地图、图片块、图标）的拖 / 粘入口
  bindImageIntakeTracking();
  bindImagePasteToIntakes();

  // 图片弹窗：上传那一格也接拖 / 粘
  els.modalPick.addEventListener('click', () => els.modalFile.click());
  /* 「截取」跟着「图片地址」那个框走：框里有图才亮 */
  const modalCrop = cropButton({
    label: '插入图片',
    get: () => els.modalUrl.value,
    set: (v) => {
      els.modalUrl.value = v;
    },
    after: () => {
      const note = takeUploadNote();
      els.modalUploadHint.textContent = `已截取：${els.modalUrl.value}${note ? `（${note}）` : ''}`;
    },
  });
  modalCrop.classList.add('btn--sm');
  els.modalPick.after(modalCrop);
  modalCropBtn = modalCrop;
  els.modalUrl.addEventListener('input', () => modalCrop.sync());
  const modalEntry = attachImageIntake({
    el: els.modalPick.closest('.field') || els.modalFile.parentNode,
    input: els.modalFile,
    label: '插入图片',
    hint: '可拖入图片，或 QQ 截图后 Ctrl+V',
    onFiles: async ([file]) => {
      els.modalUploadHint.textContent = '正在上传……';
      try {
        const p = await uploadImage(file);
        els.modalUrl.value = p;
        if (!els.modalAlt.value) els.modalAlt.value = file.name.replace(/\.[^.]+$/, '');
        const note = takeUploadNote();
        els.modalUploadHint.textContent = `已上传：${p}${note ? `（${note}）` : ''}`;
      } catch (err) {
        els.modalUploadHint.textContent = `上传失败：${err.message}`;
      }
    },
    onUrl: (url) => {
      els.modalUrl.value = url;
      els.modalUploadHint.textContent = '已填上拖进来的图片链接';
    },
  });
  /* 「粘贴」和「选择图片…」并排：剪贴板里的图直接进「图片地址」 */
  modalCrop.after(clipboardButton(modalEntry));
  els.modalInsert.addEventListener('click', doInsertImage);
  els.imgModal.addEventListener('click', (ev) => {
    if (ev.target.dataset && ev.target.dataset.close) closeImageModal();
  });

  // 子版块编辑
  els.btnBoards.addEventListener('click', () => openWorkspace('boards'));
  els.boardsSave.addEventListener('click', () => saveBoards());
  els.boardsModal.addEventListener('click', (ev) => {
    if (ev.target.dataset && ev.target.dataset.close) closeBoardsModal();
  });

  // 时间轴
  els.btnTimelines.addEventListener('click', () => openWorkspace('timelines'));
  els.tlSave.addEventListener('click', saveTimelines);
  els.tlModal.addEventListener('click', (ev) => {
    if (ev.target.dataset && ev.target.dataset.close) closeTimelinesModal();
  });

  // 导航分类库
  els.btnNavs.addEventListener('click', () => openWorkspace('navs'));
  els.navsSave.addEventListener('click', saveNavs);
  els.navsModal.addEventListener('click', (ev) => {
    if (ev.target.dataset && ev.target.dataset.close) closeNavsModal();
  });

  // 页面工作台
  els.btnPages.addEventListener('click', () => openWorkspace('pages'));
  els.pageSave.addEventListener('click', saveStudio);
  els.pwSearch.addEventListener('input', () => {
    studioSearch = els.pwSearch.value;
    renderStudioTree();
  });
  els.pwCopyUrl.addEventListener('click', () => copyText(els.pwUrl.textContent, els.pwUrl));

  // 独立页面工作台（和「页面」共用同一批控件，所以复用的是同一批方法）
  els.soloAdd.addEventListener('click', () => createStandalone(els.soloNewName));
  els.soloNewName.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      createStandalone(els.soloNewName);
    }
  });
  // 清单可能有几十条，筛选也加一层防抖（和左栏搜索一个道理）
  let soloSearchTimer = null;
  els.soloSearch.addEventListener('input', () => {
    clearTimeout(soloSearchTimer);
    soloSearchTimer = setTimeout(() => {
      soloSearch = els.soloSearch.value;
      renderSoloList();
    }, 120);
  });
  els.tplModal.addEventListener('click', (ev) => {
    if (ev.target.dataset && ev.target.dataset.close) closeTemplateModal();
  });
  $('tpl-close').addEventListener('click', closeTemplateModal);

  els.soloModal.addEventListener('click', (ev) => {
    if (ev.target.dataset && ev.target.dataset.close) closeSoloView();
  });
  els.pwAddKid.addEventListener('click', () => {
    if (!studioNode) return;
    if (!Array.isArray(studioNode.children)) studioNode.children = [];
    studioNode.children.push({ title: '' });
    markStudioDirty();
    renderStudioKids();
    renderStudioTree();
    toast('加好了，填个名字再点「保存并重新构建」');
  });
  els.pwAddLink.addEventListener('click', () => {
    if (!studioNode) return;
    if (!Array.isArray(studioNode.children)) studioNode.children = [];
    // 先塞一个占位地址，行才会以「链接版块」的样子出现（有链接输入框、没有「编辑这一页」）
    studioNode.children.push({ title: '', link: 'https://' });
    markStudioDirty();
    renderStudioKids();
    renderStudioTree();
    toast('链接版块加好了：填名字和网址，再点「保存并重新构建」');
  });
  els.pwRebuild.addEventListener('click', async () => {
    els.pwStatus.textContent = '正在重新构建…';
    els.pwStatus.classList.remove('is-dirty');
    try {
      const res = await fetch('/api/build', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
      await loadStudioFrame({ keepStatus: true });
      els.pwStatus.textContent = `重新构建好了（${data.ms} ms）`;
    } catch (err) {
      els.pwStatus.textContent = `构建失败：${err.message}`;
      els.pwStatus.classList.add('is-dirty');
    }
  });
  els.pwOpen.addEventListener('click', () => {
    window.open(`${PREVIEW_URL}${studioUrl()}`, '_blank', 'noopener');
  });
  els.pagesModal.addEventListener('click', (ev) => {
    if (ev.target.dataset && ev.target.dataset.close) closePagesView();
  });

  /*
    黎语堂管理（2026-10-06）：**不是** openWorkspace —— 它另开一个页面。
    那个页面只认 src/data/liyutang.json（版块 / 评论系统），
    和编辑器这套 type / frontmatter / 版块树完全没关系（用户明确要求别接进来）。
  */
  els.btnLiyutang.addEventListener('click', () => {
    window.open(LIYUTANG_ADMIN, '_blank', 'noopener');
  });

  // 音乐 / 歌单
  els.btnMusic.addEventListener('click', () => openWorkspace('music'));
  els.musicSave.addEventListener('click', saveMusic);
  els.musicUpload.addEventListener('click', () => els.musicFile.click());
  els.musicFile.addEventListener('change', () => uploadMusicFiles(els.musicFile.files));
  els.musicLibToggle.addEventListener('click', () => {
    musicLibOpen = !musicLibOpen;
    renderMusicLibrary();
  });
  // 文章可能有几十篇，筛选也加一层防抖（和左栏搜索一个道理）
  let musicSearchTimer = null;
  els.musicSearch.addEventListener('input', () => {
    clearTimeout(musicSearchTimer);
    musicSearchTimer = setTimeout(() => {
      musicSearch = els.musicSearch.value;
      renderMusicPages();
    }, 120);
  });
  els.musicModal.addEventListener('click', (ev) => {
    if (ev.target.dataset && ev.target.dataset.close) closeMusicModal();
  });

  // 排版
  els.btnLayout.addEventListener('click', () => openWorkspace('layout'));
  els.layoutPage.addEventListener('change', () => loadLayoutPage(els.layoutPage.value));
  bindLayoutNumbers();
  if (els.layoutSample) {
    els.layoutSample.addEventListener('change', () => {
      if (layoutPage === 'board') loadLayoutPage('board');
    });
  }
  els.layoutSave.addEventListener('click', saveLayout);
  els.layoutReset.addEventListener('click', () => {
    const win = els.layoutFrame.contentWindow;
    if (win && win.__layoutApi && layoutPicked) {
      win.__layoutApi.reset(layoutPicked);
      fillLayoutNumbers(layoutPicked);
    }
  });
  els.layoutResetAll.addEventListener('click', () => {
    const win = els.layoutFrame.contentWindow;
    if (win && win.__layoutApi) {
      win.__layoutApi.resetAll();
      els.layoutPick.textContent = '已全部重置（记得保存）';
      fillLayoutNumbers(layoutPicked);
    }
  });
  els.layoutModal.addEventListener('click', (ev) => {
    if (ev.target.dataset && ev.target.dataset.close) closeLayoutModal();
  });

  /*
    首页那几块 + 冰室精华 + 冰山图：六个面板都没有顶栏按钮（顶栏已经挤满了），
    入口就两个 —— 左上角「☰ 工作台」的清单和每个面板顶上那排「切换」，
    两个都走 openWorkspace()，那里面已经接好了这六个 id。
    这里只管「点遮罩 / 点取消关掉」，和别的面板一个规矩。
  */
  for (const [modal, close] of [
    [els.homeModal, closeHomeModal],
    [els.aboutModal, closeAboutModal],
    [els.announceModal, closeAnnounceModal],
    [els.copyModal, closeCopyModal],
    [els.icechartModal, closeIceChartModal],
    [els.essencesModal, closeEssencesModal],
    [els.membersModal, closeMembersModal],
    [els.memoryModal, closeMemoryModal],
    /* 共享编辑器（2026-10-12）：协作人人都有，版本只有站长的编辑器会打开 */
    [els.collabModal, closeCollabModal],
    [els.versionsModal, closeVersionsModal],
  ]) {
    modal.addEventListener('click', (ev) => {
      if (ev.target.dataset && ev.target.dataset.close) close();
    });
  }

  // iframe 里的编辑脚本通过 postMessage 回报状态
  window.addEventListener('message', (ev) => {
    const d = ev.data;
    if (!d || typeof d !== 'object') return;

    if (d.type === 'layout-pick') {
      layoutPicked = d.key;
      els.layoutPick.textContent = `已选中：${d.key}`;
      fillLayoutNumbers(d.key);
      return;
    }
    if (d.type === 'layout-metrics') {
      if (d.key === layoutPicked) fillLayoutNumbers(d.key);
      return;
    }
    if (d.type === 'layout-change') {
      els.layoutPick.textContent = `已选中：${layoutPicked || ''}（有改动，记得保存）`;
      // 拖动 / 缩放之后把数字回填，让「拖」和「填数字」始终对得上
      if (layoutPicked) fillLayoutNumbers(layoutPicked);
      return;
    }
    if (d.type === 'layout-ready') {
      /*
        以服务端存下来的值为准覆盖 iframe 里读到的初始值 ——
        页面可能还没重新构建，内联样式是旧的。
        然后，如果这一类页面有**没保存的草稿**（拖过但没点保存），
        再用草稿盖一遍：草稿比盘上的新，切面板回来必须还是那个样子。
      */
      const win = els.layoutFrame.contentWindow;
      if (!win || !win.__layoutApi) return;
      const saved = (layoutState?.pages || {})[layoutPage] || {};
      for (const [key, v] of Object.entries(saved)) {
        win.__layoutApi.applyKey(key, v);
      }
      // 到这里 iframe 里的 state 就是「盘上那份」；拿它当基准判断草稿动过没有
      const baseline = JSON.parse(JSON.stringify(win.__layoutApi.state));
      const draftState = layoutDrafts.get(layoutPage);
      if (!draftState) return;
      for (const [key, v] of Object.entries(draftState)) {
        win.__layoutApi.applyKey(key, v);
      }
      const changed = Object.keys(draftState).some((k) => {
        const a = draftState[k] || {};
        const b = baseline[k] || {};
        return (a.dx || 0) !== (b.dx || 0) || (a.dy || 0) !== (b.dy || 0)
          || (a.s || 1) !== (b.s || 1) || (a.w || 0) !== (b.w || 0) || (a.h || 0) !== (b.h || 0);
      });
      if (changed) els.layoutPick.textContent = '有改动，记得保存';
      return;
    }
  });
  els.modalUrl.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      doInsertImage();
    }
  });

  // 快捷键
  window.addEventListener('keydown', (ev) => {
    const mod = ev.ctrlKey || ev.metaKey;
    if (ev.key === 'Escape' && !els.hubMenu.hidden) {
      closeHubMenu();
      return;
    }
    if (ev.key === 'Escape' && !els.imgModal.hidden) {
      closeImageModal();
      return;
    }
    if (ev.key === 'Escape' && !els.musicModal.hidden) {
      closeMusicModal();
      return;
    }
    /*
      首页那几块 + 冰室精华 + 冰山图的六个面板也吃 Esc。同时只可能开着一个
      （openWorkspace 会先把别的都关掉），所以一个个判就够了。
    */
    if (ev.key === 'Escape') {
      for (const [modal, close] of [
        [els.homeModal, closeHomeModal],
        [els.aboutModal, closeAboutModal],
        [els.announceModal, closeAnnounceModal],
        [els.copyModal, closeCopyModal],
        [els.icechartModal, closeIceChartModal],
        [els.essencesModal, closeEssencesModal],
        [els.membersModal, closeMembersModal],
        [els.memoryModal, closeMemoryModal],
        [els.collabModal, closeCollabModal],
        [els.versionsModal, closeVersionsModal],
      ]) {
        if (!modal.hidden) {
          close();
          return;
        }
      }
    }
    if (!mod) return;
    const key = ev.key.toLowerCase();
    if (key === 's') {
      ev.preventDefault();
      save();
    } else if (key === 'b' && document.activeElement === els.body) {
      ev.preventDefault();
      runToolbar('bold');
    } else if (key === 'i' && document.activeElement === els.body) {
      ev.preventDefault();
      runToolbar('italic');
    }
  });

  // 未保存提醒
  window.addEventListener('beforeunload', (ev) => {
    if (!state.dirty) return undefined;
    writeDraft();
    ev.preventDefault();
    ev.returnValue = '';
    return '';
  });
}

/* ---------------------------------------------------------------
   启动
   --------------------------------------------------------------- */

async function loadBootstrap() {
  try {
    const data = await apiGet('/api/bootstrap');
    if (data && data.site) state.site = { ...state.site, ...data.site };
    els.brandTitle.textContent = state.site.title || '本地内容编辑器';
    els.brandSub.textContent = state.site.author ? `${state.site.author} · 本地离线编辑器` : '本地离线编辑器';
    els.brandSub.title = state.site.tagline || '';
    document.title = `${state.site.title || '本地内容编辑器'} 编辑器`;
  } catch (err) {
    toast(`读取站点配置失败：${err.message}`, true);
  }
}

async function init() {
  initTheme();
  bindEvents();

  try {
    const saved = localStorage.getItem(PREVIEW_KEY);
    if (saved === 'off') state.previewOn = false;
  } catch {
    /* 忽略 */
  }
  document.body.dataset.preview = state.previewOn ? 'on' : 'off';
  document.body.dataset.type = state.type;
  els.btnPreview.classList.toggle('is-on', state.previewOn);
  els.btnPreview.setAttribute('aria-pressed', state.previewOn ? 'true' : 'false');

  await loadBootstrap();
  await refreshList('posts');
  await refreshList('notes');
  // 子版块清单要先拉回来，勾选框才有内容可渲染
  await loadSubs();
  renderSubPicker();

  // 远端同步的角标（只读本地那份记录，不联网），之后由 startRemotePolling 自己盯着
  await refreshPullBadge();
  startRemotePolling();

  /*
    共享编辑器（2026-10-12）：读一次"我是谁"（决定「版本」面板要不要出现）+ 最近动态，
    之后每分钟自己看一次远端。放在最后、不 await 到底 —— 身份要问一次 gh（约 1 秒），
    动态要问一次 GitHub，都不该挡着"先把文章列表画出来"。
  */
  void bootCollab();

  const params = new URLSearchParams(location.search);
  const startType = params.get('new');
  if (startType === 'notes' || startType === 'posts') {
    state.type = startType;
    document.body.dataset.type = startType;
    for (const tab of Array.from(els.typeTabs.querySelectorAll('.tab'))) {
      tab.classList.toggle('is-active', tab.dataset.type === startType);
    }
  }

  const items = state.items[state.type] || [];
  if (items.length && !(startType === 'notes' || startType === 'posts')) {
    await openItem(items[0].file, { askRestore: false });
    const draft = readDraft(draftKey(state.type, items[0].file));
    if (draft) renderMeta(draft);
  } else {
    startNew({ focus: false });
  }

  setDirty(false);
  await loadMarked();
}

/* ---------------------------------------------------------------
   记忆流（2026-12-08 加；同一天晚上按站长的要求改成了「一类页面的统一编辑口」）

   站长原话：
     「新增一类新的页面类型：左边时间轴 中间一条一条的（成员 + 时间 + 正文）
       右边成员统计 顶上一根搜索」（第一轮）
     「把精华和圣经在编辑器内的操作面板也搬入记忆流 并且记忆流内每一个单独条目的
       编辑方法就完全参考精华的 精华的已经很成熟了」（第二轮）

   所以这个面板左边那份清单里现在有**三类页面**：
     · 冰室精华 /salon/                 —— src/data/salon.json 的 essences
     · 铃忆圣经 /bellie/                —— src/data/bellie/days/<日期>.json（机器人也在写）
     · 记忆流页面（冰室梦日记 / 域主今天吃什么 / 以后新建的 / 铃忆的冰室日记）
                                        —— src/data/memory/<id>/days/<日期>.json

   条目的编辑方式统一照「精华」那一套：列表一行一条 → 点「编辑」在列表下面展开一张表单
   （成员 / 种类 / 日期时间 / 正文 / 图片 / 评语 / 链接）→「保存这一条」写进草稿 →
   页面顶部那个「保存并重新构建」才落盘。精华那一份就是原来那套代码（essenceRow +
   openEssenceForm），没有重写；圣经和记忆流条目用的是同一个形状的表单。
   --------------------------------------------------------------- */
let memoryData = null;     // /api/memory 的返回（记忆流页面的壳 + 每天）
let bellieData = null;     // /api/bellie 的返回（圣经的天文件）
let memoryPick = 'salon';  // 选中的那一页：'salon' / 'bellie' / 记忆流页面的 id
let memorySearch = '';
let memoryShown = 60;      // 列表先画多少条（精华有八百多条）
let bellieDirty = new Set();          // 圣经：改过哪几天
let memoryDirty = new Map();          // 记忆流：页面 id → 改过的那几天

/** 左边那份清单：三个固定的 + 数据目录里那一批 */
function memoryPages() {
  const pages = [
    { id: 'salon', kind: 'salon', label: '冰室精华', route: '/salon/' },
    { id: 'bellie', kind: 'bellie', label: '铃忆圣经', route: '/bellie/' },
  ];
  for (const s of memoryData?.streams ?? []) {
    pages.push({
      id: s.id,
      kind: s.source === 'notes' ? 'notes' : 'memory',
      label: s.title || s.id,
      route: s.route,
      stream: s,
    });
  }
  return pages;
}

const memoryPage = (id) => memoryPages().find((p) => p.id === id) || null;

/** 记忆流 / 圣经：手上还有没点「保存并重新构建」的改动 */
function hasMemoryDrafts() {
  if (bellieDirty.size) return true;
  for (const set of memoryDirty.values()) if (set.size) return true;
  return false;
}

async function openMemoryModal() {
  markWorkspaceActive('memory');
  els.memoryModal.hidden = false;
  /*
   * 已经读过一次、手里还有没保存的草稿：直接重画，**别整份重读** ——
   * 重读会用盘上的旧内容把草稿换掉（2026-12-09 丢过三篇梦日记之后的加固）。
   */
  if (memoryData && bellieData && hasMemoryDrafts()) {
    renderMemoryPanel();
    return;
  }
  els.memoryEditor.textContent = '正在读取…';
  try {
    /* 三份数据：成员表（成员选择器要用）、记忆流页面、圣经 */
    await loadSalon();
    const [mem, bel] = await Promise.all([apiGet('/api/memory'), apiGet('/api/bellie')]);
    memoryData = mem;
    bellieData = bel;
  } catch (err) {
    els.memoryEditor.textContent = `读取失败：${err.message}`;
    return;
  }
  if (!memoryPage(memoryPick)) memoryPick = 'salon';
  memoryShown = 60;
  renderMemoryPanel();
}

function closeMemoryModal() {
  els.memoryModal.hidden = true;
}

/*
 * 刷新 / 关掉这一页会把还没落盘的草稿丢掉（那几张表单只写内存，
 * 点页顶的「保存并重新构建」才落盘）。拦一下 —— 弹的是浏览器原生那句，不写自己的文案。
 */
window.addEventListener('beforeunload', (ev) => {
  if (!hasMemoryDrafts()) return;
  ev.preventDefault();
  ev.returnValue = '';
});

/** 重画之后把「保存好了」写回新的状态栏（重画会换掉那个节点） */
function flashMemoryStatus(text) {
  const s = els.memoryEditor?.querySelector('.wpanel__status');
  if (!s) return;
  s.textContent = text;
  s.classList.remove('is-dirty');
}

function renderMemoryPanel() {
  const { body, status } = panelShell(els.memoryEditor, {
    hint:
      '这一类页面一天一块：左边时间轴、中间一条条、右边成员统计。' +
      '条目点「编辑」在下面展开表单，改完点「保存这一条」，最后按这一页顶上的「保存并重新构建」。',
    group: '',
  });
  status.textContent = '';

  const wrap = document.createElement('div');
  wrap.className = 'wmem__layout';
  body.appendChild(wrap);

  /* ---------------- 左：页面清单 ---------------- */
  const left = panelBox('页面');
  const list = document.createElement('div');
  list.className = 'wmem__list';
  for (const p of memoryPages()) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'wmem__item' + (p.id === memoryPick ? ' is-active' : '');
    const t = document.createElement('b');
    t.textContent = p.label;
    const m = document.createElement('span');
    m.textContent = p.route;
    b.append(t, m);
    b.addEventListener('click', () => {
      memoryPick = p.id;
      memorySearch = '';
      memoryShown = 60;
      renderMemoryPanel();
    });
    list.appendChild(b);
  }
  left.appendChild(list);

  const addWrap = document.createElement('div');
  addWrap.className = 'wmem__add';
  addWrap.appendChild(
    panelBtn('＋ 新建一页', '建一个新的记忆流页面（地址 + 一份空数据），再慢慢往里写', () => {
      memoryCreating = !memoryCreating;
      renderMemoryPanel();
    })
  );
  if (memoryCreating) addWrap.appendChild(memoryCreateForm(status));
  left.appendChild(addWrap);
  wrap.appendChild(left);

  /* ---------------- 右：这一页 ---------------- */
  const right = document.createElement('div');
  right.className = 'wmem__main';
  wrap.appendChild(right);
  const page = memoryPage(memoryPick);
  if (!page) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = '左边选一页（或者新建一页）。';
    right.appendChild(p);
    return;
  }

  if (page.kind === 'salon') renderSalonPage(page, right, status);
  else if (page.kind === 'bellie') renderBelliePage(page, right, status);
  else if (page.kind === 'notes') renderNotesPage(page, right, status);
  else renderMemoryPage(page, right, status);
}

let memoryCreating = false;

/** 新建一页那张小表单（id / 标题 / 地址） */
function memoryCreateForm(status) {
  const box = panelBox('新建一页');
  const idInput = document.createElement('input');
  idInput.className = 'input';
  idInput.placeholder = 'dreamlogic';
  idInput.autocomplete = 'off';
  const titleInput = document.createElement('input');
  titleInput.className = 'input';
  titleInput.placeholder = '冰室梦日记';
  const routeInput = document.createElement('input');
  routeInput.className = 'input';
  routeInput.placeholder = '/dreamlogic/';
  idInput.addEventListener('input', () => {
    if (!routeInput.value.trim()) routeInput.placeholder = `/${idInput.value.trim() || 'xxx'}/`;
  });

  box.appendChild(panelRow('id', idInput, '地址里那一段，也是数据目录名（小写字母 / 数字 / 短横线）'));
  box.appendChild(panelRow('标题', titleInput));
  box.appendChild(panelRow('地址', routeInput, '留空就按 id 生成 /<id>/'));

  box.appendChild(
    panelBtn(
      '建出来',
      '写 stream.json 并构建一次',
      async (ev) => {
        const id = idInput.value.trim();
        if (!id) {
          toast('先填 id', true);
          return;
        }
        const btn = ev.currentTarget;
        btn.disabled = true;
        btn.textContent = '正在建…';
        try {
          const r = await apiPost('/api/memory', {
            action: 'createStream',
            id,
            title: titleInput.value.trim() || id,
            route: routeInput.value.trim() || `/${id}/`,
          });
          memoryData = { ...memoryData, streams: r.streams };
          memoryPick = id;
          memoryCreating = false;
          renderMemoryPanel();
          toast('建好了');
        } catch (err) {
          toast(err.message, true);
          btn.disabled = false;
          btn.textContent = '建出来';
        }
      },
      true
    )
  );
  return box;
}

/* ---------------- 工具：搜索框 + 条数 + 新增 ---------------- */

function memoryToolbar({ count, shown, onSearch, onAdd, addLabel = '＋ 新增一条' }) {
  const tools = document.createElement('div');
  tools.className = 'wess__tools';

  const search = document.createElement('input');
  search.type = 'search';
  search.className = 'input input--sm wess__search';
  search.placeholder = '搜成员 / 日期 / 正文…';
  search.autocomplete = 'off';
  search.value = memorySearch;
  let timer = null;
  search.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      memorySearch = search.value;
      memoryShown = 60;
      onSearch();
    }, 140);
  });

  const num = document.createElement('span');
  num.className = 'wess__count';
  num.textContent = memorySearch.trim() ? `命中 ${shown} / 共 ${count} 条` : `共 ${count} 条`;

  const add = panelBtn(addLabel, '在列表下面打开一张新表单', onAdd);
  tools.append(search, num, add);
  return tools;
}

/** 搜一条：名字 / 日期 / 时间 / 正文 / 评语里任意一处命中就算 */
function memoryHit(row, kw) {
  if (!kw) return true;
  const hay = [row.who, row.date, row.time, row.text, row.comment].join(' ').toLowerCase();
  return hay.includes(kw);
}

/* ---------------- 冰室精华（原样搬进来，用原来那套行和表单） ---------------- */

function renderSalonPage(page, right, status) {
  const all = salonDraft.essences;
  const kw = memorySearch.trim().toLowerCase();
  const hits = all.filter((e) => {
    if (!kw) return true;
    return (
      essenceMemberText(e).toLowerCase().includes(kw) ||
      String(e.date || '').includes(kw) ||
      String(e.time || '').includes(kw) ||
      String(e.text || '').toLowerCase().includes(kw)
    );
  });
  /* 数据本身是按日期排的，这里翻个向：新的在前（和精华面板一致） */
  const list = [...hits].reverse();
  const shown = Math.min(memoryShown, list.length);

  const head = panelBox('冰室精华');
  head.appendChild(
    panelRow(
      '地址',
      (() => {
        const a = document.createElement('a');
        a.className = 'wmem__link';
        a.textContent = page.route;
        a.href = `${PREVIEW_URL}${page.route}`;
        a.target = '_blank';
        a.rel = 'noopener';
        return a;
      })(),
      '成员名和头像来自「成员」面板，这里只存成员 id。'
    )
  );
  const bar = document.createElement('div');
  bar.className = 'wess__tools';
  bar.append(
    panelBtn('导入最新精华', '把新的群精华导出文件（月度 HTML 或压缩包）并进来：只增不改', () =>
      importEssenceFile(status)
    ),
    panelBtn('保存并重新构建', '写进 src/data/salon.json 并重新构建站点', async (ev) => {
      const btn = ev.currentTarget;
      await saveSalon(btn, status);
    }, true)
  );
  head.appendChild(bar);
  right.appendChild(head);

  const salonTools = memoryToolbar({
    count: all.length,
    shown: list.length,
    onSearch: () => renderMemoryPanel(),
    onAdd: () => openEssenceForm(salonTools, status, null, () => renderMemoryPanel()),
  });
  right.appendChild(salonTools);

  if (!list.length) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = all.length ? '没有命中的精华，换个关键词试试。' : '一条精华都没有，点「＋ 新增一条」。';
    right.appendChild(p);
    return;
  }

  const ul = document.createElement('ul');
  ul.className = 'wess__rows';
  for (let i = 0; i < shown; i += 1) ul.appendChild(essenceRow(list[i], status, () => renderMemoryPanel()));
  right.appendChild(ul);

  if (shown < list.length) {
    const more = document.createElement('div');
    more.className = 'wess__more';
    more.appendChild(
      panelBtn(`加载更多（还有 ${list.length - shown} 条）`, '接着往下画 60 条', () => {
        memoryShown = Math.min(list.length, memoryShown + 60);
        renderMemoryPanel();
      })
    );
    right.appendChild(more);
  }
}

/* ---------------- 铃忆圣经（天文件里的那些） ---------------- */

/** 圣经的条目摊平成一行一行：{ date, index, entry } */
function bellieRows() {
  const out = [];
  for (const day of bellieData?.days ?? []) {
    (day.entries ?? []).forEach((e, index) => {
      out.push({
        date: day.date,
        index,
        entry: e,
        who: String(e?.name || ''),
        time: String(e?.time || ''),
        text: String(e?.text || ''),
        comment: String(e?.comment || ''),
      });
    });
  }
  return out;
}

function renderBelliePage(page, right, status) {
  const all = bellieRows();
  const kw = memorySearch.trim().toLowerCase();
  const list = [...all.filter((r) => memoryHit(r, kw))].reverse();
  const shown = Math.min(memoryShown, list.length);

  const head = panelBox('铃忆圣经');
  head.appendChild(
    panelRow(
      '地址',
      (() => {
        const a = document.createElement('a');
        a.className = 'wmem__link';
        a.textContent = page.route;
        a.href = `${PREVIEW_URL}${page.route}`;
        a.target = '_blank';
        a.rel = 'noopener';
        return a;
      })(),
      '机器人投的天落 src/data/bellie/days/<日期>.json；只投过群总结的那些天按群总结读，这里改了会写成天文件。'
    )
  );
  head.appendChild(
    panelRow(
      '查重',
      (() => {
        const p = document.createElement('p');
        p.className = 'hint';
        p.style.margin = '0';
        p.textContent = '复读的条目在构建时查重删掉（只留最早那条）—— 这里看到的是查重前的。';
        return p;
      })()
    )
  );
  const bar = document.createElement('div');
  bar.className = 'wess__tools';
  const saveBtn = panelBtn('保存并重新构建', '只写改过的那几天，然后重新构建站点', async (ev) => {
    const btn = ev.currentTarget;
    await saveBellie(btn, status);
  }, true);
  bar.append(saveBtn);
  head.appendChild(bar);
  right.appendChild(head);

  const bellieTools = memoryToolbar({
    count: all.length,
    shown: list.length,
    onSearch: () => renderMemoryPanel(),
    onAdd: () =>
          openStreamForm({
            host: bellieTools,
            status,
            kind: 'bellie',
            draft: newBellieEntry(),
            onSave: (draft) => {
              writeBellieEntry(draft, null);
              markPanelDirty(status, 'salon');
              renderMemoryPanel();
            },
          }),
  });
  right.appendChild(bellieTools);

  if (!list.length) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = all.length ? '没有命中的圣经，换个关键词试试。' : '这一天还没有条目，点「＋ 新增一条」。';
    right.appendChild(p);
    return;
  }

  const ul = document.createElement('ul');
  ul.className = 'wess__rows';
  for (let i = 0; i < shown; i += 1) {
    ul.appendChild(streamRow(list[i], {
      kind: 'bellie',
      onEdit: (host) =>
        openStreamForm({
          host,
          status,
          kind: 'bellie',
          draft: { ...list[i].entry, date: list[i].date },
          from: { date: list[i].date, index: list[i].index },
          onSave: (draft) => {
            writeBellieEntry(draft, { date: list[i].date, index: list[i].index });
            markPanelDirty(status, 'salon');
            renderMemoryPanel();
          },
        }),
      onDelete: () => {
        if (!confirm(`删掉 ${list[i].date}「${list[i].who || '未署名'}」的这一条圣经？`)) return;
        const day = (bellieData.days ?? []).find((d) => d.date === list[i].date);
        if (day) day.entries.splice(list[i].index, 1);
        bellieDirty.add(list[i].date);
        markPanelDirty(status, 'salon');
        renderMemoryPanel();
      },
    }));
  }
  right.appendChild(ul);

  if (shown < list.length) {
    const more = document.createElement('div');
    more.className = 'wess__more';
    more.appendChild(
      panelBtn(`加载更多（还有 ${list.length - shown} 条）`, '接着往下画 60 条', () => {
        memoryShown = Math.min(list.length, memoryShown + 60);
        renderMemoryPanel();
      })
    );
    right.appendChild(more);
  }
}

function newBellieEntry() {
  return { time: '', text: '', comment: '', name: '', date: localDateKey() };
}

/** 把表单里改好的那一条写回天文件（`from` 是它原来在哪：换了日期就搬过去） */
function writeBellieEntry(draft, from) {
  const days = bellieData.days ?? [];
  const target = String(draft.date || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(target)) return;
  const entry = { time: draft.time ?? '', text: draft.text ?? '', comment: draft.comment ?? '', name: draft.name ?? '' };
  if (from) {
    const old = days.find((d) => d.date === from.date);
    if (old) {
      old.entries.splice(from.index, 1);
      bellieDirty.add(from.date);
    }
  }
  let day = days.find((d) => d.date === target);
  if (!day) {
    day = { date: target, entries: [] };
    days.push(day);
    days.sort((a, b) => a.date.localeCompare(b.date));
  }
  day.entries.push(entry);
  bellieDirty.add(target);
}

async function saveBellie(btn, status) {
  const was = btn.textContent;
  btn.disabled = true;
  btn.textContent = '正在保存…';
  status.textContent = '正在保存…';
  try {
    /* 同「记忆流」那一份：先把改过的天抄下来，一次发过去 ——
       以前边发边用服务端那份覆盖 bellieData.days，改 3 天只活 1 天。 */
    const days = [...bellieDirty].sort().map((date) => ({
      date,
      entries: ((bellieData.days ?? []).find((d) => d.date === date)?.entries ?? []).map((e) => ({ ...e })),
    }));
    if (!days.length) {
      status.textContent = '没有改动';
      status.classList.remove('is-dirty');
      return;
    }
    const r = await apiPost('/api/bellie', { action: 'saveDays', days });
    const got = new Map((r.saved?.days ?? []).map((d) => [d.date, d.count]));
    const lost = days.filter((d) => (got.get(d.date) ?? -1) !== d.entries.length);
    if (lost.length) {
      throw new Error(`这几天没写进去：${lost.map((d) => d.date).join('、')}（草稿还在，再点一次）`);
    }
    bellieData.days = r.days;
    bellieDirty.clear();
    const built = r.built;
    const output = r.output ?? '';
    const msg = built
      ? '已保存并重新构建'
      : `数据已存好，但这次构建没成功：${String(output || '').split('\n').filter((l) => l.trim())[0]?.slice(0, 120) || '（没拿到原因）'}`;
    status.classList.remove('is-dirty');
    renderMemoryPanel();
    flashMemoryStatus(msg);
    toast(built ? '保存好了' : `数据存好了，但构建失败：${String(output || '').split('\n').filter((l) => l.trim())[0]?.slice(0, 160) || ''}`, !built);
  } catch (err) {
    toast(err.message, true);
    status.textContent = `出错了：${err.message}`;
  } finally {
    btn.disabled = false;
    btn.textContent = was;
  }
}

/* ---------------- 记忆流页面（一天一个文件） ---------------- */

function memoryEntryMemberIds(entry) {
  const ids = Array.isArray(entry.memberIds) ? [...entry.memberIds, entry.memberId] : [entry.memberId];
  return [...new Set(ids.filter((id) => typeof id === 'string').map((id) => id.trim()).filter(Boolean))];
}

function memoryRows(page) {
  const out = [];
  for (const day of page.stream?.days ?? []) {
    (day.entries ?? []).forEach((e, index) => {
      const members = memoryEntryMemberIds(e).map(memberById).filter(Boolean);
      out.push({
        date: day.date,
        index,
        entry: e,
        members,
        who: members.map((m) => m.name).join('、') || e.name || e.qq || '',
        time: String(e.time || ''),
        tag: String(e.tag || ''),
        text: String(e.text || ''),
        comment: String(e.comment || ''),
      });
    });
  }
  return out;
}

function renderMemoryPage(page, right, status) {
  const all = memoryRows(page);
  const kw = memorySearch.trim().toLowerCase();
  const list = [...all.filter((r) => memoryHit(r, kw))].reverse();
  const shown = Math.min(memoryShown, list.length);

  const head = panelBox(page.label || page.id);
  const link = document.createElement('a');
  link.className = 'wmem__link';
  link.textContent = page.route;
  link.href = `${PREVIEW_URL}${page.route}`;
  link.target = '_blank';
  link.rel = 'noopener';
  head.appendChild(panelRow('地址', link, `数据在 src/data/memory/${page.id}/，一天一个文件。`));
  const bar = document.createElement('div');
  bar.className = 'wess__tools';
  bar.appendChild(
    panelBtn('保存并重新构建', '只写改过的那几天，然后重新构建站点', async (ev) => {
      const btn = ev.currentTarget;
      await saveMemoryDays(page, btn, status);
    }, true)
  );
  head.appendChild(bar);
  right.appendChild(head);

  const memTools = memoryToolbar({
    count: all.length,
    shown: list.length,
    onSearch: () => renderMemoryPanel(),
    onAdd: () =>
          openStreamForm({
            host: memTools,
            status,
            kind: 'memory',
            tags: page.stream?.entryTags ?? [],
            draft: {
              date: localDateKey(),
              time: '',
              tag: '',
              name: '',
              qq: '',
              memberId: '',
              memberIds: [],
              text: '',
              comment: '',
              link: '',
              linkText: '',
              images: [],
            },
            onSave: (draft) => {
              writeMemoryEntry(page, draft, null);
              markPanelDirty(status, 'salon');
              renderMemoryPanel();
            },
          }),
  });
  right.appendChild(memTools);

  if (!list.length) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = all.length ? '没有命中的条目，换个关键词试试。' : '这一天一页还没有条目。点「＋ 新增一条」。';
    right.appendChild(p);
  } else {
    const ul = document.createElement('ul');
    ul.className = 'wess__rows';
    for (let i = 0; i < shown; i += 1) {
      ul.appendChild(streamRow(list[i], {
        kind: 'memory',
        onEdit: (host) =>
          openStreamForm({
            host,
            status,
            kind: 'memory',
            tags: page.stream?.entryTags ?? [],
            draft: { ...list[i].entry, date: list[i].date },
            from: { date: list[i].date, index: list[i].index },
            onSave: (draft) => {
              writeMemoryEntry(page, draft, { date: list[i].date, index: list[i].index });
              markPanelDirty(status, 'salon');
              renderMemoryPanel();
            },
          }),
        onDelete: () => {
          if (!confirm(`删掉 ${list[i].date}「${list[i].who || '未署名'}」的这一条？`)) return;
          const day = (page.stream.days ?? []).find((d) => d.date === list[i].date);
          if (day) day.entries.splice(list[i].index, 1);
          memoryDirtyFor(page.id).add(list[i].date);
          markPanelDirty(status, 'salon');
          renderMemoryPanel();
        },
      }));
    }
    right.appendChild(ul);

    if (shown < list.length) {
      const more = document.createElement('div');
      more.className = 'wess__more';
      more.appendChild(
        panelBtn(`加载更多（还有 ${list.length - shown} 条）`, '接着往下画 60 条', () => {
          memoryShown = Math.min(list.length, memoryShown + 60);
          renderMemoryPanel();
        })
      );
      right.appendChild(more);
    }
  }

  right.appendChild(memoryMetaBox(page, status));
}

const memoryDirtyFor = (id) => {
  if (!memoryDirty.has(id)) memoryDirty.set(id, new Set());
  return memoryDirty.get(id);
};

function writeMemoryEntry(page, draft, from) {
  const days = page.stream?.days ?? [];
  const target = String(draft.date || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(target)) return;
  const entry = {
    time: draft.time ?? '',
    tag: draft.tag ?? '',
    qq: draft.qq ?? '',
    name: draft.name ?? '',
    memberId: draft.memberId ?? '',
    ...(Array.isArray(draft.memberIds) ? { memberIds: draft.memberIds } : {}),
    text: draft.text ?? '',
    comment: draft.comment ?? '',
    link: draft.link ?? '',
    linkText: draft.linkText ?? '',
    images: draft.images ?? [],
  };
  if (from) {
    const old = days.find((d) => d.date === from.date);
    if (old) {
      old.entries.splice(from.index, 1);
      memoryDirtyFor(page.id).add(from.date);
    }
  }
  let day = days.find((d) => d.date === target);
  if (!day) {
    day = { date: target, entries: [] };
    days.push(day);
    days.sort((a, b) => a.date.localeCompare(b.date));
  }
  day.entries.push(entry);
  memoryDirtyFor(page.id).add(target);
}

async function saveMemoryDays(page, btn, status) {
  const was = btn.textContent;
  btn.disabled = true;
  btn.textContent = '正在保存…';
  status.textContent = '正在保存…';
  try {
    /*
     * 先把改过的每一天按**现在内存里的样子**抄一份，再一次性发过去。
     *
     * 以前是「一天发一个请求，每个请求回来都用服务端那份覆盖 page.stream」：
     * 还没落盘的日期在服务端是空的，一覆盖就把那几天的草稿清掉了，接着发的就是空数组 ——
     * 改 3 天只有第一天活下来，而且照样报「保存好了」（2026-12-09 站长丢的三篇梦日记）。
     * 现在：一次带上所有改过的天（服务端整天覆盖、只构建一次），对不上就报错，不悄悄丢。
     */
    const days = [...memoryDirtyFor(page.id)].sort().map((date) => ({
      date,
      entries: ((page.stream?.days ?? []).find((d) => d.date === date)?.entries ?? []).map((e) => ({ ...e })),
    }));
    if (!days.length) {
      status.textContent = '没有改动';
      status.classList.remove('is-dirty');
      return;
    }
    const r = await apiPost('/api/memory', { action: 'saveDays', id: page.id, days });
    const got = new Map((r.saved?.days ?? []).map((d) => [d.date, d.count]));
    const lost = days.filter((d) => (got.get(d.date) ?? -1) !== d.entries.length);
    if (lost.length) {
      throw new Error(`这几天没写进去：${lost.map((d) => d.date).join('、')}（草稿还在，再点一次）`);
    }
    memoryData.streams = r.streams;
    const fresh = (memoryData.streams ?? []).find((s) => s.id === page.id);
    if (fresh) page.stream = fresh;
    memoryDirtyFor(page.id).clear();
    const built = r.built;
    const output = r.output ?? '';
    const msg = built
      ? '已保存并重新构建'
      : `数据已存好，但这次构建没成功：${String(output || '').split('\n').filter((l) => l.trim())[0]?.slice(0, 120) || '（没拿到原因）'}`;
    status.classList.remove('is-dirty');
    renderMemoryPanel();
    flashMemoryStatus(msg);
    toast(built ? '保存好了' : `数据存好了，但构建失败：${String(output || '').split('\n').filter((l) => l.trim())[0]?.slice(0, 160) || ''}`, !built);
  } catch (err) {
    toast(err.message, true);
    status.textContent = `出错了：${err.message}`;
  } finally {
    btn.disabled = false;
    btn.textContent = was;
  }
}

/* ---------------- 铃忆的冰室日记：一条 = 一篇手记（只读） ---------------- */

function renderNotesPage(page, right, status) {
  const blocks = page.stream?.noteBlocks ?? [];
  const head = panelBox(page.label || page.id);
  const link = document.createElement('a');
  link.className = 'wmem__link';
  link.textContent = page.route;
  link.href = `${PREVIEW_URL}${page.route}`;
  link.target = '_blank';
  link.rel = 'noopener';
  head.appendChild(panelRow('地址', link));
  head.appendChild(
    panelRow(
      '这些块从哪来',
      (() => {
        const p = document.createElement('p');
        p.className = 'hint';
        p.style.margin = '0';
        p.textContent = `${blocks.length} 篇手记会长成这一页的块。正文在「手记」面板里改，这里只认领哪一批手记进来。`;
        return p;
      })()
    )
  );
  right.appendChild(head);

  const ul = document.createElement('ul');
  ul.className = 'wess__rows';
  for (const n of [...blocks].reverse()) {
    const li = document.createElement('li');
    li.className = 'wess__row';
    const when = document.createElement('span');
    when.className = 'wess__when';
    when.textContent = n.date;
    const a = document.createElement('a');
    a.className = 'wess__text wmem__link';
    a.textContent = n.title || n.slug;
    a.href = `${PREVIEW_URL}${n.href}`;
    a.target = '_blank';
    a.rel = 'noopener';
    const meta = document.createElement('span');
    meta.className = 'wess__meta';
    meta.textContent = n.draft ? '草稿' : '';
    li.append(when, a, meta);
    ul.appendChild(li);
  }
  right.appendChild(ul);
  right.appendChild(memoryMetaBox(page, status));
}

/* ---------------- 记忆流页面的「壳」 ---------------- */

function memoryMetaBox(page, status) {
  const s = page.stream;
  if (!s) return panelBox('这一页');
  const details = document.createElement('details');
  details.className = 'wbox wmem__meta';
  const sum = document.createElement('summary');
  sum.className = 'wbox__title';
  sum.textContent = '这一页的设置（标题 / 地址 / 时间轴 / 来源）';
  details.appendChild(sum);

  const draft = { ...s };
  const status2 = status;

  const title = document.createElement('input');
  title.className = 'input';
  title.value = draft.title || '';
  title.addEventListener('input', () => {
    draft.title = title.value;
    markPanelDirty(status2, 'salon');
  });
  details.appendChild(panelRow('标题', title, '页面上的大标题，也是首页那颗按钮上的字'));

  const route = document.createElement('input');
  route.className = 'input';
  route.value = draft.route || '';
  route.addEventListener('input', () => {
    draft.route = route.value;
    markPanelDirty(status2, 'salon');
  });
  details.appendChild(panelRow('地址', route, '必须写成 /xxx/。挂在版块树里的那一页（/huaya/01nikki/）要写它原来的地址'));

  const chunk = document.createElement('input');
  chunk.className = 'input';
  chunk.value = draft.chunkId || '';
  chunk.addEventListener('input', () => {
    draft.chunkId = chunk.value;
    markPanelDirty(status2, 'salon');
  });
  details.appendChild(panelRow('分块地址', chunk, '分块和搜索索引挂在这一段下面：/<这一段>/chunk/<n>.json、/<这一段>.json'));

  const tl = document.createElement('select');
  tl.className = 'input';
  const none = document.createElement('option');
  none.value = '';
  none.textContent = '（不放时间轴）';
  tl.appendChild(none);
  for (const t of memoryData.timelines ?? []) {
    const o = document.createElement('option');
    o.value = t.id;
    o.textContent = `${t.title}（${t.id}）`;
    tl.appendChild(o);
  }
  if (draft.timelineId && !(memoryData.timelines ?? []).some((t) => t.id === draft.timelineId)) {
    const o = document.createElement('option');
    o.value = draft.timelineId;
    o.textContent = `${draft.timelineId}（这条时间轴已经不在了）`;
    tl.appendChild(o);
  }
  tl.value = draft.timelineId || '';
  tl.addEventListener('change', () => {
    draft.timelineId = tl.value;
    markPanelDirty(status2, 'salon');
  });
  details.appendChild(panelRow('左边的时间轴', tl, '原样放上去，不会加减任何点或时间段'));

  const heads = document.createElement('input');
  heads.type = 'checkbox';
  heads.checked = draft.dayHeads !== false;
  heads.addEventListener('change', () => {
    draft.dayHeads = heads.checked;
    markPanelDirty(status2, 'salon');
  });
  details.appendChild(panelRow('换日插一行日期', heads, '一天一块的页面不用插（日期本来就写在每条上）'));

  const tagsInput = document.createElement('input');
  tagsInput.className = 'input';
  tagsInput.placeholder = '早餐 / 午餐 / 晚餐 / 夜宵 / 零食';
  tagsInput.value = (draft.entryTags ?? []).join(' / ');
  tagsInput.addEventListener('input', () => {
    draft.entryTags = tagsInput.value
      .split(/[\/／,，、\s]+/)
      .map((x) => x.trim())
      .filter(Boolean);
    markPanelDirty(status2, 'salon');
  });
  details.appendChild(
    panelRow('条目标签', tagsInput, '用 / 或逗号隔开。填了之后，编辑某一条时就能选它，站点上也会显示成小标签。')
  );

  const source = document.createElement('select');
  source.className = 'input';
  for (const [v, label] of [['days', '自己写（一天一个文件）'], ['notes', '来自手记（一条 = 一篇手记）']]) {
    const o = document.createElement('option');
    o.value = v;
    o.textContent = label;
    source.appendChild(o);
  }
  source.value = draft.source || 'days';
  source.addEventListener('change', () => {
    draft.source = source.value;
    markPanelDirty(status2, 'salon');
  });
  details.appendChild(panelRow('数据来源', source, '「来自手记」那一页不在下面存正文：它的每一条就是站里的一篇手记'));

  if ((draft.source || 'days') === 'notes') {
    const sub = document.createElement('input');
    sub.className = 'input';
    sub.value = draft.notesSub || '';
    sub.placeholder = 'page-muu0iohn';
    sub.addEventListener('input', () => {
      draft.notesSub = sub.value;
      markPanelDirty(status2, 'salon');
    });
    details.appendChild(panelRow('认领的手记', sub, '手记的 subs 里有这一项，就会长成这一页的一块'));

    const author = document.createElement('input');
    author.className = 'input';
    author.value = draft.author || '';
    author.placeholder = '铃忆';
    author.addEventListener('input', () => {
      draft.author = author.value;
      markPanelDirty(status2, 'salon');
    });
    details.appendChild(panelRow('署名', author, '这些块算谁的（写成员名 / 群名片 / QQ 号都行）'));
  }

  details.appendChild(
    panelBtn('保存这一页的设置', '写 stream.json 并构建一次', async (ev) => {
      const btn = ev.currentTarget;
      btn.disabled = true;
      const was = btn.textContent;
      btn.textContent = '正在保存…';
      try {
        const r = await apiPost('/api/memory', { action: 'saveStream', id: s.id, config: draft });
        memoryData = { ...memoryData, streams: r.streams };
        const msg2 = r.built ? '设置已保存并重新构建' : '设置已保存（构建没成功）';
        status2.classList.remove('is-dirty');
        renderMemoryPanel();
        flashMemoryStatus(msg2);
        toast(built ? '保存好了' : `数据存好了，但构建失败：${String(output || '').split('\n').filter((l) => l.trim())[0]?.slice(0, 160) || ''}`, !built);
      } catch (err) {
        toast(err.message, true);
      } finally {
        btn.disabled = false;
        btn.textContent = was;
      }
    }, true)
  );

  details.appendChild(
    panelBtn('删掉这一页', '把 src/data/memory/<id>/ 整个删掉（会问一次）', async () => {
      if (!confirm(`删掉「${s.title || s.id}」这一页（连同它的数据和地址）？`)) return;
      try {
        const r = await apiPost('/api/memory', { action: 'deleteStream', id: s.id, confirm: s.id });
        memoryData = { ...memoryData, streams: r.streams };
        memoryPick = 'salon';
        renderMemoryPanel();
        toast('删掉了');
      } catch (err) {
        toast(err.message, true);
      }
    })
  );

  return details;
}

/* ---------------- 一条的列表行（圣经 / 记忆流共用；精华用原来的 essenceRow） ---------------- */

function streamRow(row, opts) {
  const li = document.createElement('li');
  li.className = 'wess__row';

  const when = document.createElement('span');
  when.className = 'wess__when';
  when.textContent = `${row.date}${row.time ? ` ${row.time}` : ''}`;

  const who = document.createElement('span');
  who.className = 'wess__who';
  const matchingMember = (salonDraft?.members ?? []).find((x) => x.name === row.who);
  const members = row.members?.length ? row.members : matchingMember ? [matchingMember] : [];
  if (members.length) {
    const faces = document.createElement('span');
    faces.className = 'wess__faces';
    for (const m of members) faces.appendChild(memberAvatarEl(m));
    const names = document.createElement('span');
    names.className = 'wess__names';
    names.textContent = row.who;
    who.append(faces, names);
  } else {
    who.classList.add('wess__who--missing');
    who.textContent = row.who || '未署名';
  }

  const text = document.createElement('span');
  text.className = 'wess__text';
  const body = String(row.text || '').replace(/\s+/g, ' ').trim();
  text.textContent = body.length > 60 ? `${body.slice(0, 60)}…` : body || '（没有文字）';
  if (!body) text.classList.add('wess__text--empty');

  const meta = document.createElement('span');
  meta.className = 'wess__meta';
  const bits = [];
  if (row.entry?.images?.length) bits.push(`${row.entry.images.length} 张图`);
  if (row.comment) bits.push('有评语');
  if (row.entry?.link) bits.push('有链接');
  meta.textContent = bits.join(' · ');
  /* 标签排在这格最前面（和精华那行「文字 / 完美对话」一个位置）；要最后放，不然被上面那行冲掉 */
  if (row.tag) {
    const tg = document.createElement('em');
    tg.className = 'wess__kind';
    tg.textContent = row.tag;
    meta.prepend(tg, document.createTextNode(' '));
  }

  const ops = document.createElement('span');
  ops.className = 'wess__ops';
  const edit = panelBtn('编辑', '改这一条（成员 / 日期时间 / 正文 / 图片）', () => opts.onEdit(li));
  edit.classList.add('boardedit__mini');
  const del = panelBtn('删除', '删掉这一条（会问一次）', opts.onDelete);
  del.classList.add('boardedit__mini', 'boardedit__del');
  ops.append(edit, del);

  li.append(when, who, text, meta, ops);
  return li;
}

/* ---------------- 表单：和精华那一张同一个形状 ---------------- */

/**
 * 一条的表单（圣经 / 记忆流）。
 *
 * 站长说「记忆流内每一个单独条目的编辑方法就完全参考精华的」，所以这一张照
 * openEssenceForm 摆：成员（头像 + 名字的勾选格）、日期 + 时间、正文、图片，
 * 多出来的两样是这两类数据自己的字段（评语 / 链接），没有种类和年代。
 */
function openStreamForm({ host, status, kind, draft, from = null, onSave, tags = [] }) {
  host.parentNode?.querySelector('.wess__form')?.remove();

  const isNew = !from;
  const form = document.createElement('div');
  form.className = 'wess__form';
  const title = document.createElement('h4');
  title.className = 'wbox__title';
  title.textContent = isNew ? '新增一条' : `编辑 ${from.date}${draft.time ? ` ${draft.time}` : ''}`;
  form.appendChild(title);

  /* 记忆流可多选；圣经仍然只写一个署名。 */
  const picked = kind === 'memory' ? memoryEntryMemberIds(draft) : [];
  const radioName = `wmem-pick-${Math.random().toString(36).slice(2)}`;
  const savePicked = () => {
    draft.memberIds = [...picked];
    if (!picked.includes(draft.memberId)) draft.memberId = picked[0] ?? '';
  };
  const pickBox = document.createElement('div');
  pickBox.className = 'wess__members';
  const pickHead = document.createElement('p');
  pickHead.className = 'hint wess__membersHead';
  const paintHead = () => {
    if (kind === 'memory') {
      const names = picked.map((id) => memberById(id)?.name).filter(Boolean).join('、');
      pickHead.textContent = names ? `已选：${names}` : '没指定成员 —— 按下面的署名 / QQ 认人';
    } else {
      pickHead.textContent = draft.name ? `署名：${draft.name}` : '还没写署名';
    }
    pickHead.classList.toggle('is-bad', kind === 'memory' ? !picked.length && !draft.name : !draft.name);
  };
  pickBox.appendChild(pickHead);

  const grid = document.createElement('div');
  grid.className = 'wess__memberGrid';
  const boxes = [];
  const repaintGrid = () => {
    boxes.sort((a, b) => {
      const ai = a.on() ? 0 : 1;
      const bi = b.on() ? 0 : 1;
      return ai - bi;
    });
    for (const b of boxes) grid.appendChild(b.lab);
  };
  for (const m of salonDraft.members ?? []) {
    const lab = document.createElement('label');
    lab.className = 'wess__member';
    const cb = document.createElement('input');
    cb.type = kind === 'memory' ? 'checkbox' : 'radio';
    if (kind !== 'memory') cb.name = radioName;
    cb.value = m.id;
    cb.checked = kind === 'memory' ? picked.includes(m.id) : String(draft.name || '') === m.name;
    cb.addEventListener('change', () => {
      if (kind === 'memory') {
        const i = picked.indexOf(m.id);
        if (cb.checked && i === -1) picked.push(m.id);
        if (!cb.checked && i !== -1) picked.splice(i, 1);
        savePicked();
      } else if (cb.checked) {
        draft.name = m.name;
      }
      paintHead();
      repaintGrid();
    });
    lab.append(cb, memberAvatarEl(m));
    const nm = document.createElement('span');
    nm.className = 'wess__memberName';
    nm.textContent = m.name;
    lab.appendChild(nm);
    boxes.push({ lab, on: () => cb.checked });
    grid.appendChild(lab);
  }
  pickBox.appendChild(grid);
  /* 取消选择：这两类数据的成员都可以空着（靠署名 / QQ 认） */
  pickBox.appendChild(
    panelBtn('不指定成员', '清掉成员，按署名 / QQ 认人', () => {
      for (const b of boxes) b.lab.querySelector('input').checked = false;
      if (kind === 'memory') {
        picked.length = 0;
        savePicked();
      } else {
        draft.name = '';
      }
      paintHead();
      repaintGrid();
    })
  );
  paintHead();
  /* 这一格永远是「成员」：圣经那边的署名是下面那个自由填的框（成员表里没有的写法也能写） */
  form.appendChild(panelRow('成员', pickBox, '成员名和头像来自「成员」面板。'));

  if (kind === 'memory') {
    const who = document.createElement('div');
    who.className = 'wess__dt';
    const nameEl = boardInput(draft.name ?? '', '群名片', (v) => {
      draft.name = v;
      paintHead();
    });
    nameEl.classList.add('wtime');
    const qqEl = boardInput(draft.qq ?? '', 'QQ 号', (v) => {
      draft.qq = v;
    });
    qqEl.classList.add('wtime');
    who.append(nameEl, qqEl);
    form.appendChild(panelRow('署名 / QQ', who, '没指定成员时，站点按这两样认人（认不出来就写这个署名）。'));
  }
  if (kind === 'bellie') {
    /* 机器人投的署名不一定是成员表里的（「隰辰煦」在表里，别的写法也可能是自由文本） */
    const nameEl = boardInput(draft.name ?? '', '署名', (v) => {
      draft.name = v;
      paintHead();
    });
    nameEl.classList.add('wtime');
    form.appendChild(panelRow('署名', nameEl, '成员表里没有的写法也可以直接写；站点按这个名字认成员。'));
  }

  /* 标签：这一页声明过的那几个词（「域主今天吃什么」= 早餐 / 午餐 / 晚餐 / 夜宵 / 零食） */
  if (kind === 'memory' && tags.length) {
    const sel = document.createElement('select');
    sel.className = 'input';
    const none = document.createElement('option');
    none.value = '';
    none.textContent = '（不标）';
    sel.appendChild(none);
    for (const tg of tags) {
      const o = document.createElement('option');
      o.value = tg;
      o.textContent = tg;
      sel.appendChild(o);
    }
    sel.value = tags.includes(draft.tag ?? '') ? draft.tag : '';
    sel.addEventListener('change', () => {
      draft.tag = sel.value;
    });
    form.appendChild(panelRow('标签', sel, '站点上显示成成员名后面那个小圆角标签；留空就不显示。'));
  }

  const dateWrap = document.createElement('div');
  dateWrap.className = 'wess__dt';
  const dateEl = dayPicker(draft.date, (v) => {
    draft.date = v;
  });
  const timeEl = boardInput(draft.time ?? '', '19:44', (v) => {
    draft.time = v;
  });
  timeEl.classList.add('wtime');
  dateWrap.append(dateEl, timeEl);
  form.appendChild(panelRow('日期 / 时间', dateWrap, '时间是 HH:MM，可以留空。改日期 = 这一条搬到那一天。'));

  form.appendChild(
    panelRow(
      '正文',
      panelArea(draft.text ?? '', '这一条的内容', 4, (v) => {
        draft.text = v;
      }),
      '纯文本（站点那边不做 Markdown 渲染）。'
    )
  );

  form.appendChild(
    panelRow(
      '评语',
      panelArea(draft.comment ?? '', '正文下面那行小字，留空就不显示', 2, (v) => {
        draft.comment = v;
      })
    )
  );

  if (kind === 'memory') {
    const linkWrap = document.createElement('div');
    linkWrap.className = 'wess__dt';
    const linkEl = boardInput(draft.link ?? '', '/notes/xxx/', (v) => {
      draft.link = v;
    });
    linkEl.classList.add('wtime');
    const linkTextEl = boardInput(draft.linkText ?? '', '链接文字（留空 = 正文就是链接）', (v) => {
      draft.linkText = v;
    });
    linkTextEl.classList.add('wtime');
    linkWrap.append(linkEl, linkTextEl);
    form.appendChild(panelRow('链接', linkWrap, '留空 = 没有链接。'));
  }

  /* 图片：和精华那张一样的格子（上传 / 拖进来 / 粘贴 / 裁剪 / 去掉）。
     ⚠ 圣经的条目没有图片（数据里只有 时刻/正文/评语/署名），所以这一栏只给记忆流。 */
  if (kind === 'memory') {
  const imgWrap = document.createElement('div');
  imgWrap.className = 'wess__imgs';
  const images = Array.isArray(draft.images) ? draft.images : (draft.images = []);
  const paintImgs = () => {
    imgWrap.textContent = '';
    if (!images.length) {
      const p = document.createElement('p');
      p.className = 'hint';
      p.textContent = '还没有图片。';
      imgWrap.appendChild(p);
    }
    images.forEach((src, i) => {
      const cell = document.createElement('div');
      cell.className = 'wess__imgcell';
      const img = document.createElement('img');
      img.src = previewImgSrc(src);
      img.alt = '';
      img.loading = 'lazy';
      img.title = src;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'wess__imgdel';
      del.textContent = '×';
      del.title = '把这张从这一条里去掉（不会删文件）';
      del.addEventListener('click', () => {
        images.splice(i, 1);
        paintImgs();
      });
      const cut = cropButton({
        label: '条目图片',
        get: () => String(images[i] || ''),
        set: (v) => {
          images[i] = v;
        },
        after: () => paintImgs(),
      });
      cut.className = 'wess__imgdel wess__imgcrop';
      cut.textContent = '裁';
      cell.append(img, cut, del);
      imgWrap.appendChild(cell);
    });
  };
  paintImgs();

  const imgSlot = document.createElement('div');
  imgSlot.className = 'wess__imgadd';
  const file = document.createElement('input');
  file.type = 'file';
  file.accept = IMAGE_ACCEPT;
  file.multiple = true;
  file.hidden = true;
  const pick = panelBtn('＋ 加图片', '一次可以选多张；也可以直接把图拖进来', () => file.click());
  imgSlot.append(pick, file);
  const intake = attachImageIntake({
    el: imgSlot,
    input: file,
    multiple: true,
    label: '条目图片',
    onFiles: async (files) => {
      pick.disabled = true;
      try {
        for (const f of files) {
          const p = await uploadImage(f);
          images.push(p);
          toastUploaded(`图片已上传：${p}`);
        }
      } finally {
        pick.disabled = false;
        paintImgs();
      }
    },
    onUrl: () => toast('这里收图片文件：从网页拖过来的链接请用「加图片」上传', true),
  });
  form.appendChild(panelRow('图片', imgSlot, '上传后把 /img/uploads/... 追加进这一条的 images 里。'));
  imgSlot.insertBefore(clipboardButton(intake), pick.nextSibling);
  form.appendChild(imgWrap);

  if (!Array.isArray(draft.images)) draft.images = [];
  }

  const actions = document.createElement('div');
  actions.className = 'wess__formact';
  actions.append(
    panelBtn(
      isNew ? '保存这一条' : '改好了',
      '写进草稿（页面顶上那个「保存并重新构建」才落盘）',
      () => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(draft.date || ''))) {
          toast('先选个日期', true);
          return;
        }
        /* 站点那边会丢掉"没有正文、没有图片、没有链接"的条目 —— 这里先说一声 */
        if (
          !String(draft.text || '').trim() &&
          !(draft.images ?? []).length &&
          !String(draft.link || '').trim()
        ) {
          toast('正文、图片、链接至少留一样，不然这一条页面上是空的', true);
          return;
        }
        onSave(draft);
        form.remove();
        toast('改好了，记得点「保存并重新构建」');
      },
      true
    ),
    panelBtn('取消', '这一条不做了', () => form.remove())
  );
  form.appendChild(actions);

  host.after(form);
  form.scrollIntoView({ block: 'nearest' });
}

/*
  验收口子：这个文件是 <script type="module">，顶层函数不在 window 上，
  自动化测试（.tmp 里那几个 CDP 脚本）连 openWorkspace 都叫不到。
  挂一个最小的把手出来，只暴露"打开某个工作面 / 当前是哪个"，
  没有它就只能靠点 DOM 猜，测出来的东西也不牢靠。
*/
window.__openWs = (id) => openWorkspace(id);
window.__activeWs = () => activeWorkspace;

init().catch((err) => {
  console.error(err);
  toast(`初始化失败：${err && err.message ? err.message : err}`, true);
});
