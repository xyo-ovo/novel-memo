// 列表渲染、排序、筛选、手账视图、多选栏、快捷状态切换与自绘滚动条

import {
  STATUS_TABS,
  STATUS_META,
  SORT_OPTIONS,
  STAR_SVG,
  BOOK_SVG,
  WAIT_SVG,
  state,
  esc,
  splitTags,
  todayStr,
  formatWait,
  formatReadingHours,
  formatStartTime,
  formatEndDate,
} from './state.js';
import { getTheme, coverUrlOf, saveRecords } from './storage.js';
import { showToast } from './ui.js';

// ---------- 排序逻辑 ----------

function readSortKey(r) {
  if (r.endDate) return r.endDate;
  if (r.startDate) return r.startDate;
  if (r.wishDate) return r.wishDate;
  return r.createdAt || '';
}

function tieStartKey(r) {
  return r.startDate ? (r.startDate + ' ' + (r.startTime || '00:00')) : (r.createdAt || '');
}

function compareByTimeDesc(a, b) {
  const at = readSortKey(a);
  const bt = readSortKey(b);
  if (at !== bt) return at > bt ? -1 : 1;
  const as = tieStartKey(a);
  const bs = tieStartKey(b);
  if (as === bs) return 0;
  return as > bs ? -1 : 1;
}

function compareByTimeAsc(a, b) {
  const at = readSortKey(a);
  const bt = readSortKey(b);
  if (at !== bt) return at > bt ? 1 : -1;
  const as = tieStartKey(a);
  const bs = tieStartKey(b);
  if (as === bs) return 0;
  return as < bs ? -1 : 1;
}

export function sortRecords(arr) {
  const sorted = [...arr];
  const m = state.sortMode;
  if (m === 'title') {
    sorted.sort((a, b) => {
      const c = (a.title || '').localeCompare(b.title || '', 'zh-Hans-CN', { numeric: true });
      return c !== 0 ? c : compareByTimeDesc(a, b);
    });
  } else if (m === 'title_desc') {
    sorted.sort((a, b) => {
      const c = (b.title || '').localeCompare(a.title || '', 'zh-Hans-CN', { numeric: true });
      return c !== 0 ? c : compareByTimeDesc(a, b);
    });
  } else if (m === 'hours') {
    sorted.sort((a, b) => {
      const c = (b.readingHours ?? -1) - (a.readingHours ?? -1);
      return c !== 0 ? c : compareByTimeDesc(a, b);
    });
  } else if (m === 'hours_asc') {
    sorted.sort((a, b) => {
      const c = (a.readingHours ?? -1) - (b.readingHours ?? -1);
      return c !== 0 ? c : compareByTimeDesc(a, b);
    });
  } else if (m === 'words') {
    sorted.sort((a, b) => {
      const c = (b.wordCount ?? -1) - (a.wordCount ?? -1);
      return c !== 0 ? c : compareByTimeDesc(a, b);
    });
  } else if (m === 'words_asc') {
    sorted.sort((a, b) => {
      const c = (a.wordCount ?? -1) - (b.wordCount ?? -1);
      return c !== 0 ? c : compareByTimeDesc(a, b);
    });
  } else if (m === 'recent_asc') {
    sorted.sort(compareByTimeAsc);
  } else {
    sorted.sort(compareByTimeDesc);
  }
  return sorted;
}

// ---------- 辅助控件渲染 ----------

export function renderSortMenu() {
  const $sortMenu = document.getElementById('sort-menu');
  if (!$sortMenu) return;
  $sortMenu.innerHTML = SORT_OPTIONS.map(([v, l]) =>
    '<button type="button" data-sort="' + v + '" class="' + (state.sortMode === v ? 'active' : '') + '">' + l + '</button>'
  ).join('');
}

export function closeSortMenu() {
  const $sortMenu = document.getElementById('sort-menu');
  const $sortBtn = document.getElementById('sort-btn');
  if ($sortMenu) $sortMenu.classList.remove('show');
  if ($sortBtn) $sortBtn.classList.remove('active');
}

export function renderRestoreModePicker() {
  const el = document.getElementById('restore-mode-picker');
  if (!el) return;
  const mode = state.settings.restoreMode || 'merge';
  el.querySelectorAll('button[data-mode]').forEach(btn => {
    btn.classList.toggle('on-reading', btn.dataset.mode === mode);
  });
}

export function currentScrollKey() {
  if (state.currentCategory) return 'cat:' + state.currentCategory;
  return 'st:' + state.currentFilter;
}

export function renderFilterRow() {
  const $filterRow = document.getElementById('filter-row');
  if (!$filterRow) return;
  const parts = [];
  const allActive = (!state.currentCategory && state.currentFilter === 'all');
  parts.push('<button data-kind="all" class="' + (allActive ? 'active' : '') + '">全部</button>');
  state.categories.forEach(name => {
    parts.push('<button data-kind="cat" data-value="' + esc(name) + '" class="' + (state.currentCategory === name ? 'active' : '') + '">' + esc(name) + '</button>');
  });
  parts.push('<span class="filter-sep"></span>');
  STATUS_TABS.forEach(([val, label]) => {
    const on = (!state.currentCategory && state.currentFilter === val);
    parts.push('<button data-kind="status" data-value="' + val + '" class="' + (on ? 'active' : '') + '">' + label + '</button>');
  });
  $filterRow.innerHTML = parts.join('');
}

export function renderCategoryChips() {
  const $categoryChips = document.getElementById('category-chips');
  if (!$categoryChips) return;
  if (state.categories.length === 0) {
    $categoryChips.innerHTML = '<span class="cempty">还没有分类，去「设置 → 分类标签」新建</span>';
    return;
  }
  $categoryChips.innerHTML = state.categories.map(c =>
    '<button type="button" class="cchip' + (state.formCategory === c ? ' on' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>'
  ).join('');
}

export function renderThemes() {
  const $themeList = document.getElementById('theme-list');
  if (!$themeList) return;
  if (state.themes.length === 0) {
    $themeList.innerHTML = '<div style="font-size:12px;color:#8b98a3;">还没有主题，先在上方新建一个</div>';
    return;
  }
  $themeList.innerHTML = state.themes.map(t => {
    const coverThumbs = (t.covers || []).map((c, i) => {
      const url = coverUrlOf(c);
      return `<div class="theme-cover-thumb">` + (url ? `<img src="${esc(url)}" alt="封面${i + 1}">` : '') + `<button class="cover-del" data-theme-id="${t.id}" data-idx="${i}" title="删除这张">×</button></div>`;
    }).join('');
    const isActive = state.settings.activeThemeId === t.id;
    return `
      <div class="theme-item" data-theme-id="${t.id}">
        <div class="theme-item-head">
          <span class="name" data-toggle-covers="1">${esc(t.name)} <span style="color:#8b98a3;font-weight:400;font-size:11px;">${t.covers.length} 张封面</span> <span style="color:#8b98a3;font-weight:400;">▾</span></span>
          <button class="apply${isActive ? ' active' : ''}" title="一键应用到所有书籍">${isActive ? '使用中' : '应用此主题'}</button>
          <button class="add-covers" title="添加封面">添加封面</button>
          <button class="del" title="删除主题">删除</button>
        </div>
        <div class="theme-covers">
          ${coverThumbs || '<span style="font-size:11px;color:#8b98a3;">还没有封面</span>'}
          <button class="add-cover-btn" data-theme-id="${t.id}" title="添加封面">+</button>
        </div>
      </div>`;
  }).join('');
}

export function renderCategories() {
  const $categoryList = document.getElementById('category-list');
  if (!$categoryList) return;
  if (state.categories.length === 0) {
    $categoryList.innerHTML = '<div style="font-size:12px;color:#8b98a3;">还没有分类，先在上方添加一个</div>';
    return;
  }
  $categoryList.innerHTML = state.categories.map((c, i) =>
    '<span class="category-chip">' + esc(c) + '<button class="x" data-idx="' + i + '" title="删除">×</button></span>'
  ).join('');
}

// ---------- 多选模式 ----------

export function renderMultiBar() {
  const $multiBar = document.getElementById('multi-bar');
  if (!$multiBar) return;
  if (!state.multiSelectMode) {
    $multiBar.classList.remove('show');
    $multiBar.innerHTML = '';
    return;
  }
  $multiBar.classList.add('show');
  let html = '';
  if (state.multiPanel === 'status') {
    html += '<span class="mb-count">改成…</span><div class="mb-btns">';
    STATUS_TABS.forEach(([v, l]) => {
      html += '<button data-ms="setstatus" data-val="' + v + '">' + l + '</button>';
    });
    html += '<button data-ms="back">返回</button></div>';
  } else if (state.multiPanel === 'category') {
    html += '<span class="mb-count">归到…</span><div class="mb-btns">';
    html += '<button data-ms="setcat" data-idx="-1">无分类</button>';
    state.categories.forEach((c, i) => {
      html += '<button data-ms="setcat" data-idx="' + i + '">' + esc(c) + '</button>';
    });
    html += '<button data-ms="back">返回</button></div>';
  } else {
    html += '<span class="mb-count">已选 ' + state.selectedIds.size + ' 本</span><div class="mb-btns">';
    html += '<button data-ms="status">改状态</button>';
    html += '<button data-ms="category">改分类</button>';
    html += '<button data-ms="delete" class="danger">删除</button>';
    html += '<button data-ms="cancel">取消</button></div>';
  }
  $multiBar.innerHTML = html;
}

export function updateMultiSelectUI() {
  document.querySelectorAll('#list .card').forEach(card => {
    card.classList.toggle('selected', state.selectedIds.has(card.dataset.id));
  });
  renderMultiBar();
}

export function enterMultiSelect(id) {
  if (state.multiSelectMode) return;
  closeQuickStatusPop();
  state.multiSelectMode = true;
  state.multiPanel = 'main';
  state.selectedIds.clear();
  if (id) state.selectedIds.add(id);
  const $app = document.getElementById('app');
  if ($app) $app.classList.add('multi-on');
  updateMultiSelectUI();
}

export function exitMultiSelect() {
  state.multiSelectMode = false;
  state.multiPanel = 'main';
  state.selectedIds.clear();
  const $app = document.getElementById('app');
  if ($app) $app.classList.remove('multi-on');
  document.querySelectorAll('#list .card').forEach(c => c.classList.remove('selected'));
  renderMultiBar();
}

// ---------- 快捷切换阅读状态 ----------

let quickStatusRecordId = null;

export function closeQuickStatusPop() {
  const pop = document.getElementById('quick-status-pop');
  if (pop) pop.classList.remove('show');
  quickStatusRecordId = null;
}

export function openQuickStatusPop(recordId, anchorEl) {
  const pop = document.getElementById('quick-status-pop');
  if (!pop || !anchorEl) return;
  const rec = state.records.find(r => r.id === recordId);
  if (!rec) return;

  if (quickStatusRecordId === recordId && pop.classList.contains('show')) {
    closeQuickStatusPop();
    return;
  }

  quickStatusRecordId = recordId;
  pop.innerHTML = STATUS_TABS.map(([st, label]) => {
    const meta = STATUS_META[st] || STATUS_META.reading;
    const isCur = rec.status === st;
    return `<button type="button" data-qs-status="${st}" class="${isCur ? 'active' : ''}">
      <span class="qs-dot" style="background:${meta.colorVar}"></span>
      <span>${label}</span>
      ${isCur ? '<span class="qs-check">✓</span>' : ''}
    </button>`;
  }).join('');

  pop.classList.add('show');

  // 智能定位：贴在徽章正下方右对齐；空间不够则翻到上方
  const rect = anchorEl.getBoundingClientRect();
  const popW = pop.offsetWidth || 116;
  const popH = pop.offsetHeight || 152;
  let left = rect.right - popW;
  let top = rect.bottom + 6;
  if (left < 10) left = 10;
  if (left + popW > window.innerWidth - 10) left = window.innerWidth - popW - 10;
  if (top + popH > window.innerHeight - 16) {
    top = Math.max(12, rect.top - popH - 6);
  }
  pop.style.left = left + 'px';
  pop.style.top = top + 'px';
}

export function applyQuickStatus(newStatus) {
  if (!quickStatusRecordId) return;
  const rec = state.records.find(r => r.id === quickStatusRecordId);
  closeQuickStatusPop();
  if (!rec || rec.status === newStatus) return;

  const oldStatus = rec.status;
  rec.status = newStatus;
  let extraMsg = '';
  const today = todayStr();

  if (newStatus === 'reading' && !rec.startDate) {
    rec.startDate = today;
    extraMsg = '，已记下今天开始';
  } else if (newStatus === 'finished' && !rec.endDate) {
    rec.endDate = today;
    extraMsg = '，已记下今天读完';
  } else if (newStatus === 'wishlist' && !rec.wishDate) {
    rec.wishDate = today;
    extraMsg = '，已记下想读日期';
  }

  rec.updatedAt = new Date().toISOString();
  saveRecords();
  state.suppressAnim = true;
  render();

  const label = (STATUS_META[newStatus] && STATUS_META[newStatus].text) || newStatus;
  if (oldStatus !== newStatus) {
    showToast(`已标记为「${label}」${extraMsg}`, 'ok');
  }
}

// ---------- 自绘滚动指示条 ----------

let scrollIndTimer = null;

export function updateScrollIndicator(force) {
  const $list = document.getElementById('list');
  const $scrollInd = document.getElementById('scroll-indicator');
  if (!$list || !$scrollInd) return;

  const sh = $list.scrollHeight;
  const ch = $list.clientHeight;
  if (sh <= ch + 2) {
    $scrollInd.classList.remove('show');
    return;
  }
  const thumbH = Math.max(30, ch * (ch / sh));
  const maxScroll = sh - ch;
  const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, $list.scrollTop / maxScroll)) : 0;
  $scrollInd.style.top = ($list.offsetTop + ratio * (ch - thumbH)) + 'px';
  $scrollInd.style.height = thumbH + 'px';
  if (force) $scrollInd.classList.add('show');
}

export function flashScrollIndicator() {
  updateScrollIndicator(true);
  clearTimeout(scrollIndTimer);
  scrollIndTimer = setTimeout(() => {
    const $scrollInd = document.getElementById('scroll-indicator');
    if ($scrollInd) $scrollInd.classList.remove('show');
  }, 1200);
}

// ---------- 排序分组章节头 & 悬浮胶囊 ----------

const PINYIN_LETTERS = 'ABCDEFGHJKLMNOPQRSTWXYZ';
const PINYIN_BOUNDS = '阿芭擦搭蛾发噶哈击喀垃妈拿哦啪期然撒塌挖昔压匝';
const zhCollator = (typeof Intl !== 'undefined' && Intl.Collator)
  ? new Intl.Collator('zh-Hans-CN')
  : null;

function getTitleInitial(title) {
  const ch = String(title || '').trim().charAt(0);
  if (!ch) return '#';
  if (/[a-zA-Z]/.test(ch)) return ch.toUpperCase();
  if (/[0-9]/.test(ch)) return '#';
  if (!zhCollator) return ch;
  if (zhCollator.compare(ch, PINYIN_BOUNDS[0]) < 0) return '#';
  for (let i = PINYIN_BOUNDS.length - 1; i >= 0; i--) {
    if (zhCollator.compare(ch, PINYIN_BOUNDS[i]) >= 0) {
      return PINYIN_LETTERS[i];
    }
  }
  return '#';
}

function getGroupInfo(r) {
  const m = state.sortMode;
  if (m === 'hours' || m === 'hours_asc') {
    const h = r.readingHours;
    if (h == null || isNaN(h) || h <= 0) return { key: 'h0', label: '未记时长', pill: '未记时长' };
    if (h >= 20) return { key: 'h20', label: '20 小时以上', pill: '20h+' };
    if (h >= 10) return { key: 'h10', label: '10 – 20 小时', pill: '10-20h' };
    if (h >= 5) return { key: 'h5', label: '5 – 10 小时', pill: '5-10h' };
    if (h >= 1) return { key: 'h1', label: '1 – 5 小时', pill: '1-5h' };
    return { key: 'h_lt1', label: '1 小时以内', pill: '<1h' };
  }
  if (m === 'words' || m === 'words_asc') {
    const w = r.wordCount;
    if (w == null || isNaN(w) || w <= 0) return { key: 'w0', label: '未记字数', pill: '未记字数' };
    if (w >= 100) return { key: 'w100', label: '100w 字以上', pill: '100w+' };
    if (w >= 50) return { key: 'w50', label: '50 – 100w 字', pill: '50-100w' };
    if (w >= 20) return { key: 'w20', label: '20 – 50w 字', pill: '20-50w' };
    return { key: 'w_lt20', label: '20w 字以内', pill: '<20w' };
  }
  if (m === 'title' || m === 'title_desc') {
    const init = getTitleInitial(r.title);
    return { key: 't_' + init, label: init, pill: init };
  }
  const refDate = r.startDate || r.endDate || r.wishDate || '';
  const ym = refDate.match(/^(\d{4})/);
  if (ym) return { key: 'y_' + ym[1], label: `${ym[1]} 年`, pill: ym[1] };
  return { key: 'y_none', label: '未记日期', pill: '未记日期' };
}

export function updateYearPill() {
  const $pill = document.getElementById('year-pill');
  const $list = document.getElementById('list');
  if (!$pill || !$list) return;

  const scrollTop = $list.scrollTop;
  if (scrollTop < 30) {
    $pill.classList.remove('show');
    return;
  }

  // 优先对齐章节分隔头（.tl-year），没有章节头时再回退到行锚点
  const heads = $list.querySelectorAll('.tl-year[data-pill]');
  let activeLabel = '';
  if (heads.length > 0) {
    activeLabel = heads[0].dataset.pill || '';
    for (let i = 0; i < heads.length; i++) {
      if (heads[i].offsetTop <= scrollTop + 26) {
        if (heads[i].dataset.pill) activeLabel = heads[i].dataset.pill;
      } else {
        break;
      }
    }
  } else {
    const rows = $list.querySelectorAll('.tl-row[data-pill]');
    if (rows.length > 0) {
      activeLabel = rows[0].dataset.pill || '';
      for (let i = 0; i < rows.length; i++) {
        if (rows[i].offsetTop <= scrollTop + 36) {
          if (rows[i].dataset.pill) activeLabel = rows[i].dataset.pill;
        } else {
          break;
        }
      }
    }
  }

  if (activeLabel) {
    if ($pill.textContent !== activeLabel) $pill.textContent = activeLabel;
    $pill.classList.add('show');
  } else {
    $pill.classList.remove('show');
  }
}

// ---------- 封面分配与主列表渲染 ----------

function assignCovers(shownRecords) {
  const coverMap = {};
  const theme = getTheme(state.settings.activeThemeId);
  if (!theme || !theme.covers || theme.covers.length === 0) return coverMap;
  shownRecords.forEach((r, i) => {
    coverMap[r.id] = coverUrlOf(theme.covers[i % theme.covers.length]);
  });
  return coverMap;
}

export function render() {
  const $list = document.getElementById('list');
  if (!$list) return;

  closeQuickStatusPop();

  const anim = !state.suppressAnim;
  state.suppressAnim = false;

  let shown = state.records;
  if (state.currentCategory) {
    shown = shown.filter(r =>
      r.category === state.currentCategory ||
      (!r.category && splitTags(r.genre).indexOf(state.currentCategory) >= 0)
    );
  }
  if (state.searchQuery.trim()) {
    const q = state.searchQuery.trim().toLowerCase();
    shown = shown.filter(r =>
      (r.title || '').toLowerCase().includes(q) ||
      (r.author || '').toLowerCase().includes(q) ||
      (r.genre || '').toLowerCase().includes(q)
    );
  } else if (state.currentFilter === 'all') {
    shown = shown.filter(r => r.status !== 'wishlist');
  } else {
    shown = shown.filter(r => r.status === state.currentFilter);
  }
  shown = sortRecords(shown);
  const coverMap = assignCovers(shown);

  const count = (s) => state.records.filter(r => r.status === s).length;
  document.getElementById('stat-finished').textContent = count('finished');
  document.getElementById('stat-reading').textContent = count('reading');
  document.getElementById('stat-dropped').textContent = count('dropped');
  const wishN = count('wishlist');
  document.getElementById('stat-wishlist').textContent = wishN;
  document.getElementById('stat-wishlist-box').style.display = wishN > 0 ? '' : 'none';

  if (anim) $list.classList.add('anim');
  else $list.classList.remove('anim');

  if (shown.length === 0) {
    const isFirst = state.records.length === 0;
    const wishOnly = !isFirst && state.currentFilter === 'all' && !state.currentCategory && !state.searchQuery.trim()
      && state.records.every(r => r.status === 'wishlist');
    let emptyMsg;
    if (isFirst) {
      emptyMsg = '还没有记录<br>点击右下角加号添加第一本<br>或点右上角菜单批量导入旧数据';
    } else if (wishOnly) {
      emptyMsg = '这里还没有读过的书<br>「想读」的书在顶部「想读」里';
    } else {
      emptyMsg = '没有找到匹配的记录';
    }
    $list.classList.remove('anim');
    $list.innerHTML = `
      <div class="empty">
        <div class="empty-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
          </svg>
        </div>
        <p>${emptyMsg}</p>
      </div>`;
    if (state.multiSelectMode) exitMultiSelect();
    return;
  }

  const isJournal = state.settings.timeStyle === 'journal';
  const isTimeSort = (state.sortMode === 'recent' || state.sortMode === 'recent_asc');
  let journalLastGroupKey = '';
  let journalLastDayKey = '';

  $list.innerHTML = shown.map((r, rowIndex) => {
    const meta = STATUS_META[r.status] || STATUS_META.reading;
    const starRow = (r.rating > 0)
      ? `<div class="stars">${[1, 2, 3, 4, 5].map(i =>
          `<span class="${i <= r.rating ? 'on' : ''}">${STAR_SVG}</span>`
        ).join('')}</div>` : '';
    const tags = splitTags(r.genre);
    const genreTags = tags.map(t => `<span class="card-genre">${esc(t)}</span>`).join('');
    const tagsRow = genreTags ? `<div class="card-genres">${genreTags}</div>` : '';
    const notes = r.notes ? `<div class="card-notes">${esc(r.notes)}</div>` : '';
    const coverUrl = coverMap[r.id];
    const coverHtml = coverUrl
      ? `<div class="card-cover"><img src="${esc(coverUrl)}" alt="封面" loading="lazy"></div>`
      : '';
    const wc = (r.wordCount !== null && r.wordCount !== undefined && r.wordCount > 0)
      ? `<span class="meta-item">${BOOK_SVG} ${r.wordCount}w字</span>` : '';
    const durText = formatReadingHours(r.readingHours);
    const dur = durText
      ? `<span class="meta-item dur">
           <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>
           ${esc(durText)}
         </span>` : '';
    let waitPart = '';
    if (r.wishDate) {
      const waitText = formatWait(r.wishDate, r.startDate);
      waitPart = waitText
        ? `<span class="meta-item wait">
             ${WAIT_SVG}
             ${esc(r.wishDate)} 想读 · 等了 ${esc(waitText)}
           </span>`
        : `<span class="meta-item wait">
             ${WAIT_SVG}
             ${esc(r.wishDate)} 想读
           </span>`;
    }
    const endDateStr = formatEndDate(r);
    const endPart = endDateStr
      ? `<span class="meta-item">
           <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><line x1="8" y1="3" x2="8" y2="7"/><line x1="16" y1="3" x2="16" y2="7"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
           ${esc(endDateStr)}
         </span>` : '';
    const metaLine = (wc || dur || waitPart || endPart)
      ? `<div class="meta-line">${wc}${dur}${waitPart}${endPart}</div>` : '';
    const authorLine = r.author ? `<div class="card-author">${esc(r.author)}</div>` : '';
    const startDisplay = formatStartTime(r);

    const groupInfo = getGroupInfo(r);
    let journalHead = '';
    let sideHtml = '';
    let rowExtraCls = '';

    if (isJournal) {
      let newGroupStarted = false;
      if (groupInfo.key !== journalLastGroupKey) {
        journalLastGroupKey = groupInfo.key;
        journalLastDayKey = '';
        newGroupStarted = true;
        journalHead = `<div class="tl-year" data-pill="${esc(groupInfo.pill)}">${esc(groupInfo.label)}</div>`;
      }
      if (newGroupStarted || rowIndex === 0) {
        rowExtraCls += ' first-in-group';
      }

      const refDate = r.startDate || r.endDate || r.wishDate || '';
      const dateMatch = refDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (dateMatch) {
        const jy = dateMatch[1];
        const jm = parseInt(dateMatch[2], 10);
        const jd = parseInt(dateMatch[3], 10);
        const dayKey = `${jy}-${dateMatch[2]}-${dateMatch[3]}`;
        if (isTimeSort && dayKey === journalLastDayKey) {
          rowExtraCls += ' same-day';
          if (state.settings.showTime !== '0' && r.startDate && r.startTime) {
            sideHtml = `<div class="tl-side"><span class="tl-time-mini">${esc(r.startTime)}</span></div>`;
          }
        } else {
          journalLastDayKey = dayKey;
          const yearMini = !isTimeSort ? `<span class="tl-year-mini">${jy}</span>` : '';
          const timeMini = (state.settings.showTime !== '0' && r.startDate && r.startTime)
            ? `<span class="tl-time-mini">${esc(r.startTime)}</span>` : '';
          sideHtml = `<div class="tl-side">${yearMini}<span class="tl-month">${jm}月</span><span class="tl-day">${jd}</span>${timeMini}</div>`;
        }
      } else {
        rowExtraCls += ' no-date';
        if (journalLastDayKey !== '__nodate__') {
          journalLastDayKey = '__nodate__';
          sideHtml = `<div class="tl-side"><span class="tl-nodate">未记日期</span></div>`;
        } else {
          rowExtraCls += ' same-day';
        }
      }
    }

    const pillText = groupInfo.pill;

    return `
      ${journalHead}
      <div class="tl-row${rowExtraCls}" data-pill="${esc(pillText)}">
      ${sideHtml}
      ${(!isJournal && startDisplay) ? `<div class="card-time">${esc(startDisplay)}</div>` : ''}
      <div class="card" data-id="${r.id}">
        <div class="card-layout">
          ${coverHtml}
          <div class="card-main">
            <div class="card-head">
              <div class="card-info">
                <div class="card-title">${esc(r.title)}</div>
                ${authorLine}
              </div>
              <button type="button" class="badge ${meta.cls}" data-quick-status="${r.id}" title="点击快捷切换状态">${meta.text}</button>
            </div>
            ${tagsRow}
            ${starRow}
            ${notes}
            ${metaLine}
          </div>
        </div>
      </div>
      </div>`;
  }).join('') + `<div class="list-end">— 共 ${shown.length} 本，已经到底啦 —</div>`;

  // 同步顶部统计项高亮状态
  document.querySelectorAll('#header-stats .stat[data-stat-filter]').forEach(el => {
    const active = !state.currentCategory && state.currentFilter === el.dataset.statFilter;
    el.classList.toggle('active-stat', active);
  });

  // 修复交错浮现动画：遍历 .tl-row，同步给行内的卡片、时间标签、手账日期设延迟
  if (anim) {
    let idx = 0;
    $list.querySelectorAll('.tl-row').forEach(row => {
      const delay = (Math.min(idx, 14) * 32) + 'ms';
      const card = row.querySelector('.card');
      const timeEl = row.querySelector('.card-time');
      const sideEl = row.querySelector('.tl-side');
      if (card) card.style.animationDelay = delay;
      if (timeEl) timeEl.style.animationDelay = delay;
      if (sideEl) sideEl.style.animationDelay = delay;
      idx++;
    });
  }

  if (state.multiSelectMode) updateMultiSelectUI();
  requestAnimationFrame(() => {
    updateScrollIndicator(false);
    updateYearPill();
  });
}
