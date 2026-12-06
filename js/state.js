// 共享常量、全局状态与纯工具函数

export const STORAGE_KEY = 'novel_memo_data_v2';
export const THEMES_KEY = 'novel_memo_themes_v1';
export const SETTINGS_KEY = 'novel_memo_settings_v1';
export const CATEGORIES_KEY = 'novel_memo_categories_v1';

export const FONT_DB_NAME = 'novel_memo_fonts';
export const FONT_STORE = 'files';
export const FONT_ITEM_KEY = 'customFont';

export const COVER_DB_NAME = 'novel_memo_covers';
export const COVER_STORE = 'files';

export const BACKUP_REPO_OWNER = 'xyo-ovo';
export const BACKUP_REPO_DEFAULT = 'novel-memo-backup';
export const BACKUP_FILE_PATH = 'backup.json';

export const FS_MIN = 0.7;
export const FS_MAX = 2;

export const DEFAULT_APP_FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "HarmonyOS Sans SC", "MiSans", "Segoe UI", sans-serif';

export const DEFAULT_SETTINGS = {
  coverWidth: 64,
  coverGap: 14,
  coverRadius: 0,
  activeThemeId: '',
  durationFormat: 'cn',
  timeStyle: 'marker',
  showTime: '1',
  colorTheme: 'forest',
  fontScale: 1,
  gistToken: '',
  gistId: '',
  restoreMode: 'merge',
};

export const STATUS_TABS = [
  ['wishlist', '想读'],
  ['reading', '在读'],
  ['finished', '读完'],
  ['dropped', '弃读'],
];

export const STATUS_META = {
  wishlist: { text: '想读', cls: 'badge-wishlist', colorVar: 'var(--text-sub)' },
  finished: { text: '读完', cls: 'badge-finished', colorVar: 'var(--green)' },
  reading:  { text: '在读', cls: 'badge-reading',  colorVar: 'var(--blue)' },
  dropped:  { text: '弃读', cls: 'badge-dropped',  colorVar: 'var(--orange)' },
};

export const SORT_OPTIONS = [
  ['recent', '阅读时间 · 新→旧'],
  ['recent_asc', '阅读时间 · 旧→新'],
  ['title', '书名 · A→Z'],
  ['title_desc', '书名 · Z→A'],
  ['hours', '阅读时长 · 长→短'],
  ['hours_asc', '阅读时长 · 短→长'],
  ['words', '字数 · 多→少'],
  ['words_asc', '字数 · 少→多'],
];

export const COLOR_THEMES = {
  forest:  { bg:'#f5f6f8', card:'#ffffff', 'card-glass':'rgba(255,255,255,.52)', 'card-border':'rgba(255,255,255,.62)', 'card-press':'rgba(255,255,255,.72)', 'glass-active':'rgba(255,255,255,.78)', 'glass-highlight':'rgba(255,255,255,.85)', 'sheet-bg':'#ffffff', 'sheet-glass':'rgba(255,255,255,.97)', 'field-bg':'#fafbfc', 'btn-soft-bg':'#ffffff', 'scroll-thumb':'rgba(139,152,163,.55)', 'accent-glass':'rgba(47,107,94,.12)',  'green-glass':'rgba(74,158,123,.16)', 'blue-glass':'rgba(74,130,190,.14)', 'orange-glass':'rgba(201,122,53,.15)', 'wishlist-glass':'rgba(139,152,163,.16)', glow1:'rgba(47,107,94,.13)',  glow2:'rgba(74,130,190,.11)',  text:'#26333d', 'text-sub':'#64727d', 'text-dim':'#8b98a3', line:'#e6eaee', accent:'#2f6b5e', 'accent-strong':'#275a4f', 'accent-soft':'#e9f1ee', blue:'#4a82be', 'blue-soft':'#eaf1f8', green:'#4a9e7b', 'green-soft':'#e9f3ee', red:'#be6e6e', 'red-soft':'#f8eaea', orange:'#c97a35', 'orange-soft':'#fbeee1', gold:'#c99a3b' },
  mist:    { bg:'#f4f6f9', card:'#ffffff', 'card-glass':'rgba(255,255,255,.52)', 'card-border':'rgba(255,255,255,.62)', 'card-press':'rgba(255,255,255,.72)', 'glass-active':'rgba(255,255,255,.78)', 'glass-highlight':'rgba(255,255,255,.85)', 'sheet-bg':'#ffffff', 'sheet-glass':'rgba(255,255,255,.97)', 'field-bg':'#fafbfc', 'btn-soft-bg':'#ffffff', 'scroll-thumb':'rgba(135,149,160,.55)', 'accent-glass':'rgba(74,127,165,.13)', 'green-glass':'rgba(74,158,123,.16)', 'blue-glass':'rgba(74,130,190,.14)', 'orange-glass':'rgba(192,122,58,.15)', 'wishlist-glass':'rgba(135,149,160,.16)', glow1:'rgba(74,127,165,.14)', glow2:'rgba(74,130,190,.10)',  text:'#25313c', 'text-sub':'#5d6c78', 'text-dim':'#8795a0', line:'#e2e8ee', accent:'#4a7fa5', 'accent-strong':'#3d6a8a', 'accent-soft':'#eaf2f8', blue:'#4a82be', 'blue-soft':'#eaf1f8', green:'#4a9e7b', 'green-soft':'#e9f3ee', red:'#be6e6e', 'red-soft':'#f8eaea', orange:'#c07a3a', 'orange-soft':'#faf0e3', gold:'#c99a3b' },
  caramel: { bg:'#f8f5f2', card:'#ffffff', 'card-glass':'rgba(255,255,255,.52)', 'card-border':'rgba(255,255,255,.62)', 'card-press':'rgba(255,255,255,.72)', 'glass-active':'rgba(255,255,255,.78)', 'glass-highlight':'rgba(255,255,255,.85)', 'sheet-bg':'#ffffff', 'sheet-glass':'rgba(255,255,255,.97)', 'field-bg':'#fafbfc', 'btn-soft-bg':'#ffffff', 'scroll-thumb':'rgba(148,138,132,.55)', 'accent-glass':'rgba(160,107,74,.13)', 'green-glass':'rgba(74,158,123,.16)', 'blue-glass':'rgba(74,130,190,.14)', 'orange-glass':'rgba(184,116,47,.15)', 'wishlist-glass':'rgba(148,138,132,.16)', glow1:'rgba(160,107,74,.13)', glow2:'rgba(201,154,59,.10)',  text:'#2d2622', 'text-sub':'#695f59', 'text-dim':'#948a84', line:'#e9e1da', accent:'#a06b4a', 'accent-strong':'#855838', 'accent-soft':'#f4ece5', blue:'#4a82be', 'blue-soft':'#eaf1f8', green:'#4a9e7b', 'green-soft':'#e9f3ee', red:'#be6e6e', 'red-soft':'#f8eaea', orange:'#b8742f', 'orange-soft':'#f9eddf', gold:'#c99a3b' },
  sakura:  { bg:'#faf6f7', card:'#ffffff', 'card-glass':'rgba(255,255,255,.52)', 'card-border':'rgba(255,255,255,.62)', 'card-press':'rgba(255,255,255,.72)', 'glass-active':'rgba(255,255,255,.78)', 'glass-highlight':'rgba(255,255,255,.85)', 'sheet-bg':'#ffffff', 'sheet-glass':'rgba(255,255,255,.97)', 'field-bg':'#fafbfc', 'btn-soft-bg':'#ffffff', 'scroll-thumb':'rgba(152,134,140,.55)', 'accent-glass':'rgba(176,106,123,.13)','green-glass':'rgba(63,155,122,.16)', 'blue-glass':'rgba(74,130,190,.14)', 'orange-glass':'rgba(196,118,44,.15)', 'wishlist-glass':'rgba(152,134,140,.16)', glow1:'rgba(176,106,123,.13)',glow2:'rgba(74,130,190,.09)',  text:'#2d2326', 'text-sub':'#6b5a5f', 'text-dim':'#98868c', line:'#ecdde1', accent:'#b06a7b', 'accent-strong':'#965766', 'accent-soft':'#f8ecef', blue:'#4a82be', 'blue-soft':'#eaf1f8', green:'#3f9b7a', 'green-soft':'#e8f3ee', red:'#be6e6e', 'red-soft':'#f8eaea', orange:'#c4762c', 'orange-soft':'#fbeee0', gold:'#c99a3b' },
  night:   { bg:'#1e242a', card:'#282f36', 'card-glass':'rgba(41,48,56,.52)',    'card-border':'rgba(255,255,255,.06)', 'card-press':'rgba(48,56,64,.72)',    'glass-active':'rgba(58,68,77,.75)',    'glass-highlight':'rgba(255,255,255,.07)', 'sheet-bg':'#282f36', 'sheet-glass':'rgba(38,45,52,.97)',    'field-bg':'rgba(255,255,255,.07)', 'btn-soft-bg':'rgba(255,255,255,.08)', 'scroll-thumb':'rgba(154,167,176,.42)', 'accent-glass':'rgba(94,168,141,.18)', 'green-glass':'rgba(93,174,139,.20)', 'blue-glass':'rgba(106,151,196,.20)','orange-glass':'rgba(217,154,94,.20)', 'wishlist-glass':'rgba(154,167,176,.14)', glow1:'rgba(94,168,141,.16)', glow2:'rgba(106,151,196,.12)', text:'#e6edf2', 'text-sub':'#9aa7b0', 'text-dim':'#6f7d87', line:'#3a444d', accent:'#5ea88d', 'accent-strong':'#4f9278', 'accent-soft':'#2b3b34', blue:'#6a97c4', 'blue-soft':'#243444', green:'#5dae8b', 'green-soft':'#243a31', red:'#c47f7f', 'red-soft':'#3a2828', orange:'#d99a5e', 'orange-soft':'#3a2f22', gold:'#d0a44e' },
  grape:   { bg:'#f8f5fa', card:'#ffffff', 'card-glass':'rgba(255,255,255,.52)', 'card-border':'rgba(255,255,255,.62)', 'card-press':'rgba(255,255,255,.72)', 'glass-active':'rgba(255,255,255,.78)', 'glass-highlight':'rgba(255,255,255,.85)', 'sheet-bg':'#ffffff', 'sheet-glass':'rgba(255,255,255,.97)', 'field-bg':'#fafbfc', 'btn-soft-bg':'#ffffff', 'scroll-thumb':'rgba(146,136,158,.55)', 'accent-glass':'rgba(123,94,158,.13)', 'green-glass':'rgba(74,158,123,.16)', 'blue-glass':'rgba(74,130,190,.14)', 'orange-glass':'rgba(201,122,53,.15)', 'wishlist-glass':'rgba(146,136,158,.16)', glow1:'rgba(123,94,158,.13)', glow2:'rgba(160,120,190,.10)', text:'#2e2738', 'text-sub':'#655c73', 'text-dim':'#968ca3', line:'#e8e0ee', accent:'#7b5e9e', 'accent-strong':'#654b85', 'accent-soft':'#f2ecf7', blue:'#4a82be', 'blue-soft':'#eaf1f8', green:'#4a9e7b', 'green-soft':'#e9f3ee', red:'#be6e6e', 'red-soft':'#f8eaea', orange:'#c97a35', 'orange-soft':'#fbeee1', gold:'#c99a3b' },
  celadon: { bg:'#f4f9f8', card:'#ffffff', 'card-glass':'rgba(255,255,255,.52)', 'card-border':'rgba(255,255,255,.62)', 'card-press':'rgba(255,255,255,.72)', 'glass-active':'rgba(255,255,255,.78)', 'glass-highlight':'rgba(255,255,255,.85)', 'sheet-bg':'#ffffff', 'sheet-glass':'rgba(255,255,255,.97)', 'field-bg':'#fafbfc', 'btn-soft-bg':'#ffffff', 'scroll-thumb':'rgba(130,150,148,.55)', 'accent-glass':'rgba(61,139,138,.13)', 'green-glass':'rgba(74,158,123,.16)', 'blue-glass':'rgba(74,130,190,.14)', 'orange-glass':'rgba(201,122,53,.15)', 'wishlist-glass':'rgba(130,150,148,.16)', glow1:'rgba(61,139,138,.13)', glow2:'rgba(90,170,160,.10)',  text:'#233330', 'text-sub':'#5b6b68', 'text-dim':'#8a9c99', line:'#ddeae8', accent:'#3d8b8a', 'accent-strong':'#2f706f', 'accent-soft':'#e8f3f2', blue:'#4a82be', 'blue-soft':'#eaf1f8', green:'#4a9e7b', 'green-soft':'#e9f3ee', red:'#be6e6e', 'red-soft':'#f8eaea', orange:'#c97a35', 'orange-soft':'#fbeee1', gold:'#c99a3b' },
  matcha:  { bg:'#f6f8f2', card:'#ffffff', 'card-glass':'rgba(255,255,255,.52)', 'card-border':'rgba(255,255,255,.62)', 'card-press':'rgba(255,255,255,.72)', 'glass-active':'rgba(255,255,255,.78)', 'glass-highlight':'rgba(255,255,255,.85)', 'sheet-bg':'#ffffff', 'sheet-glass':'rgba(255,255,255,.97)', 'field-bg':'#fafbfc', 'btn-soft-bg':'#ffffff', 'scroll-thumb':'rgba(140,150,128,.55)', 'accent-glass':'rgba(107,139,82,.13)', 'green-glass':'rgba(74,158,123,.16)', 'blue-glass':'rgba(74,130,190,.14)', 'orange-glass':'rgba(201,122,53,.15)', 'wishlist-glass':'rgba(140,150,128,.16)', glow1:'rgba(107,139,82,.12)', glow2:'rgba(180,200,120,.10)', text:'#2b3325', 'text-sub':'#616b56', 'text-dim':'#929c86', line:'#e6ecdd', accent:'#6b8b52', 'accent-strong':'#57713f', 'accent-soft':'#eef3e7', blue:'#4a82be', 'blue-soft':'#eaf1f8', green:'#4a9e7b', 'green-soft':'#e9f3ee', red:'#be6e6e', 'red-soft':'#f8eaea', orange:'#c97a35', 'orange-soft':'#fbeee1', gold:'#c99a3b' },
};

export const STAR_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.9 6.6 7.1.7-5.4 4.8 1.6 7-6.2-3.7L5.8 21l1.6-7L2 9.3l7.1-.7Z"/></svg>';
export const BOOK_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>';
export const WAIT_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h10v4l-5 5 5 5v4H7v-4l5-5-5-5z"/></svg>';

// 应用运行时状态
export const state = {
  records: [],
  themes: [],
  categories: [],
  settings: { ...DEFAULT_SETTINGS },
  currentFilter: 'all',
  currentCategory: '',
  searchQuery: '',
  sortMode: 'recent',
  editingId: null,
  formCategory: '',
  formStatus: 'reading',
  formRating: 0,
  multiSelectMode: false,
  multiPanel: 'main',
  selectedIds: new Set(),
  suppressAnim: false,
  addingCoversForThemeId: null,
  scrollMemory: {},
  coverUrls: {},
};

// ---------- 通用工具函数 ----------

export function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function esc(s) {
  return String(s).replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

export function splitTags(s) {
  return [...new Set(String(s || '').split(/[,，、/;；\n]+/).map(t => t.trim()).filter(Boolean))];
}

export function clampFs(v) {
  let n = Number(v);
  if (!n || isNaN(n)) n = 1;
  return Math.min(FS_MAX, Math.max(FS_MIN, Math.round(n * 100) / 100));
}

export function normalizeDateInput(val) {
  val = String(val || '').trim();
  if (!val) return '';
  if (/^\d{6}$/.test(val)) {
    return '20' + val.slice(0, 2) + '-' + val.slice(2, 4) + '-' + val.slice(4, 6);
  }
  if (/^\d{8}$/.test(val)) {
    return val.slice(0, 4) + '-' + val.slice(4, 6) + '-' + val.slice(6, 8);
  }
  const m = val.match(/^(\d{4})[/\-.]?(\d{1,2})[/\-.]?(\d{1,2})$/);
  if (m) {
    return m[1] + '-' + String(m[2]).padStart(2, '0') + '-' + String(m[3]).padStart(2, '0');
  }
  return val;
}

export function normalizeTimeInput(val) {
  val = String(val || '').trim();
  if (!val) return '';
  const m = val.match(/^(\d{1,2})\s*[:：.．]?\s*(\d{1,2})$/);
  if (m) {
    const h = parseInt(m[1], 10);
    const mi = parseInt(m[2], 10);
    if (h >= 0 && h <= 23 && mi >= 0 && mi <= 59) {
      return String(h).padStart(2, '0') + ':' + String(mi).padStart(2, '0');
    }
  }
  if (/^\d{1,2}$/.test(val)) {
    const h = parseInt(val, 10);
    if (h >= 0 && h <= 23) return String(h).padStart(2, '0') + ':00';
  }
  return val;
}

export function todayStr() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

export function formatWait(wishDate, startDate) {
  if (!wishDate || !startDate) return '';
  const d1 = new Date(wishDate + 'T00:00:00');
  const d2 = new Date(startDate + 'T00:00:00');
  if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return '';
  if (d2 < d1) return '';
  let years = d2.getFullYear() - d1.getFullYear();
  let months = d2.getMonth() - d1.getMonth();
  let days = d2.getDate() - d1.getDate();
  if (days < 0) {
    months -= 1;
    const prevMonthDays = new Date(d2.getFullYear(), d2.getMonth(), 0).getDate();
    days += prevMonthDays;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years <= 0 && months <= 0 && days <= 0) return '';
  const parts = [];
  if (years > 0) parts.push(years + ' 年');
  if (months > 0) parts.push(months + ' 个月');
  if (days > 0) parts.push(days + ' 天');
  return parts.join(' ');
}

export function formatReadingHours(h) {
  if (h === null || h === undefined || isNaN(h) || h <= 0) return '';
  const totalMin = Math.round(h * 60);
  const H = Math.floor(totalMin / 60);
  const M = totalMin % 60;
  const fmt = state.settings.durationFormat || 'cn';
  switch (fmt) {
    case 'cn-pad': return M === 0 ? H + '小时' : H + '小时' + String(M).padStart(2, '0') + '分';
    case 'cn-min': return M === 0 ? H + '小时' : H + '小时' + M + '分钟';
    case 'en': return M === 0 ? H + 'h' : H + 'h' + M + 'm';
    case 'en-pad': return M === 0 ? H + 'h' : H + 'h' + String(M).padStart(2, '0') + 'm';
    case 'hours': return H === 0 ? (M / 60).toFixed(1).replace(/\.0$/, '') + '小时' : (h % 1 === 0 ? h : h.toFixed(1).replace(/\.0$/, '')) + '小时';
    case 'minutes': return totalMin + '分钟';
    case 'cn':
    default: return (H ? H + '小时' : '') + (M || !H ? M + '分' : '');
  }
}

export function formatStartTime(r) {
  const d = r.startDate || '';
  if (!d) return '';
  if (state.settings.showTime === '0') return d;
  const t = r.startTime || '';
  return t ? `${d} ${t}` : d;
}

export function formatEndDate(r) {
  const d = r.endDate || '';
  if (!d) return '';
  const t = state.settings.showTime === '0' ? '' : (r.endTime || '');
  const prefix = r.status === 'dropped' ? '弃读'
    : (r.status === 'finished' ? '读完' : '结束');
  return prefix + ' ' + d + (t ? ' ' + t : '');
}

// 现代分块 UTF-8 <-> Base64 编解码（替代已废弃的 unescape / escape，大文件不爆栈）
export function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  const CHUNK = 0x8000;
  const parts = [];
  for (let i = 0; i < bytes.length; i += CHUNK) {
    parts.push(String.fromCharCode(...bytes.subarray(i, i + CHUNK)));
  }
  return btoa(parts.join(''));
}

export function base64ToUtf8(b64) {
  const clean = String(b64).replace(/\s+/g, '');
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder('utf-8').decode(bytes);
}

export function isLikelyWebView() {
  try {
    const ua = navigator.userAgent || '';
    if (/Android/i.test(ua) && /\bwv\b/.test(ua)) return true;
    if (/Android/i.test(ua) && /Version\/\d+\.\d+/.test(ua) && !/Chrome\/\d+/.test(ua)) return true;
    return false;
  } catch (e) {
    return false;
  }
}

export function copyTextToClipboard(text) {
  return new Promise((resolve, reject) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(resolve).catch(() => {
        fallbackCopy(text) ? resolve() : reject(new Error('copy failed'));
      });
      return;
    }
    fallbackCopy(text) ? resolve() : reject(new Error('copy failed'));
  });
}

function fallbackCopy(text) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, ta.value.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch (e) {
    return false;
  }
}
