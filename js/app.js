// 应用入口：表单管理、主题封面上传、全局事件绑定与初始化

import {
  FONT_DB_NAME,
  FONT_STORE,
  FONT_ITEM_KEY,
  COVER_DB_NAME,
  COVER_STORE,
  state,
  makeId,
  clampFs,
  normalizeDateInput,
  normalizeTimeInput,
  todayStr,
} from './state.js';
import {
  idbPut,
  idbDelete,
  loadRecords,
  saveRecords,
  loadThemes,
  saveThemes,
  getTheme,
  loadCategories,
  saveCategories,
  migrateLegacyCategories,
  applyColorTheme,
  applyFontScale,
  loadSettings,
  saveSettings,
  dataUrlToBlob,
  coverId,
  removeCover,
  migrateThemeCovers,
  loadAllCovers,
  compressImageSource,
  clearCustomFont,
  handleFontFile,
  loadCustomFontFromStorage,
} from './storage.js';
import {
  hideBackupText,
  handleImportText,
  handleExport,
  handleCopyBackup,
  handleImportFile,
  handleClearAll,
  setGistResult,
  updateGistHint,
  gistSaveSettings,
  handleGistUpload,
  handleGistDownload,
} from './backup.js';
import {
  renderSortMenu,
  closeSortMenu,
  renderRestoreModePicker,
  currentScrollKey,
  renderFilterRow,
  renderCategoryChips,
  renderThemes,
  renderCategories,
  renderMultiBar,
  updateMultiSelectUI,
  enterMultiSelect,
  exitMultiSelect,
  openQuickStatusPop,
  closeQuickStatusPop,
  applyQuickStatus,
  updateScrollIndicator,
  flashScrollIndicator,
  updateYearPill,
  render,
} from './render.js';
import { showToast, showConfirm, initConfirmDialog } from './ui.js';

// ---------- DOM 引用 ----------

const $list = document.getElementById('list');
const $search = document.getElementById('search-input');
const $fab = document.getElementById('fab');
const $filterRow = document.getElementById('filter-row');
const $overlayEdit = document.getElementById('overlay-edit');
const $overlayIo = document.getElementById('overlay-io');
const $scrollInd = document.getElementById('scroll-indicator');
const $sheetTitle = document.getElementById('sheet-title');
const $ioResult = document.getElementById('io-result');
const $fileInput = document.getElementById('file-input');
const $themeList = document.getElementById('theme-list');
const $themeCoverInput = document.getElementById('theme-cover-input');
const $fontFileInput = document.getElementById('font-file-input');
const $newThemeName = document.getElementById('new-theme-name');
const $categoryList = document.getElementById('category-list');
const $newCategoryName = document.getElementById('new-category-name');
const $categoryChips = document.getElementById('category-chips');
const $multiBar = document.getElementById('multi-bar');
const $sortBtn = document.getElementById('sort-btn');
const $sortMenu = document.getElementById('sort-menu');
const $quickStatusPop = document.getElementById('quick-status-pop');

const fTitle = document.getElementById('f-title');
const fAuthor = document.getElementById('f-author');
const fGenre = document.getElementById('f-genre');
const fWish = document.getElementById('f-wish');
const fStart = document.getElementById('f-start');
const fStartTime = document.getElementById('f-start-time');
const fEnd = document.getElementById('f-end');
const fEndTime = document.getElementById('f-end-time');
const fHoursH = document.getElementById('f-hours-h');
const fHoursM = document.getElementById('f-hours-m');
const fWords = document.getElementById('f-words');
const fNotes = document.getElementById('f-notes');

// ---------- 编辑弹窗逻辑 ----------

function updateStatusPicker() {
  document.querySelectorAll('#status-picker button').forEach(btn => {
    const st = btn.dataset.status;
    btn.className = (st === state.formStatus) ? 'on-' + st : '';
  });
}

function updateRatingPicker() {
  document.querySelectorAll('#rating-picker button').forEach(btn => {
    const r = parseInt(btn.dataset.r, 10);
    btn.classList.toggle('on', r <= state.formRating);
  });
}

function openEditSheet(record) {
  closeQuickStatusPop();
  state.editingId = record ? record.id : null;
  $sheetTitle.textContent = record ? '编辑记录' : '添加记录';
  fTitle.value = record ? (record.title || '') : '';
  fAuthor.value = record ? (record.author || '') : '';
  fGenre.value = record ? (record.genre || '') : '';
  fWish.value = record ? (record.wishDate || '') : '';
  fStart.value = record ? (record.startDate || '') : '';
  fStartTime.value = record ? (record.startTime || '') : '';
  fEnd.value = record ? (record.endDate || '') : '';
  fEndTime.value = record ? (record.endTime || '') : '';
  if (record && record.readingHours != null && record.readingHours > 0) {
    const totalMin = Math.round(record.readingHours * 60);
    fHoursH.value = Math.floor(totalMin / 60);
    fHoursM.value = totalMin % 60;
  } else {
    fHoursH.value = '';
    fHoursM.value = '';
  }
  fWords.value = record && record.wordCount != null ? record.wordCount : '';
  fNotes.value = record ? (record.notes || '') : '';
  state.formStatus = record ? (record.status || 'reading') : 'reading';
  state.formRating = record ? (record.rating || 0) : 0;
  state.formCategory = record ? (record.category || '') : '';
  updateStatusPicker();
  updateRatingPicker();
  renderCategoryChips();
  const btnDel = document.getElementById('btn-delete');
  if (btnDel) btnDel.style.display = record ? '' : 'none';
  $overlayEdit.classList.add('show');
}

function closeEditSheet() {
  $overlayEdit.classList.remove('show');
  state.editingId = null;
}

function handleSave() {
  const title = fTitle.value.trim();
  if (!title) {
    fTitle.focus();
    fTitle.style.borderColor = '#be6e6e';
    setTimeout(() => { fTitle.style.borderColor = ''; }, 1200);
    showToast('请先填写书名', 'err');
    return;
  }
  const hText = fHoursH.value.trim();
  const mText = fHoursM.value.trim();
  let readingHours = null;
  if (hText !== '' || mText !== '') {
    const hh = Math.max(0, parseInt(hText || '0', 10) || 0);
    const mm = Math.max(0, parseInt(mText || '0', 10) || 0);
    readingHours = hh + mm / 60;
  }
  const wordsVal = fWords.value.trim();
  const wordCount = wordsVal === '' ? null : Math.max(0, parseFloat(wordsVal) || 0);

  let wishDate = normalizeDateInput(fWish.value);
  if (!wishDate && !state.editingId && state.formStatus === 'wishlist') {
    wishDate = todayStr();
  }

  const data = {
    title,
    author: fAuthor.value.trim(),
    genre: fGenre.value.trim(),
    category: state.formCategory,
    status: state.formStatus,
    rating: state.formRating,
    wishDate,
    startDate: normalizeDateInput(fStart.value),
    startTime: normalizeTimeInput(fStartTime.value),
    endDate: normalizeDateInput(fEnd.value),
    endTime: normalizeTimeInput(fEndTime.value),
    readingHours,
    wordCount,
    notes: fNotes.value.trim(),
  };
  if (state.editingId) {
    const rec = state.records.find(r => r.id === state.editingId);
    if (rec) {
      Object.assign(rec, data);
      rec.updatedAt = new Date().toISOString();
    }
  } else {
    const now = new Date().toISOString();
    state.records.push({
      id: makeId(),
      ...data,
      createdAt: now,
      updatedAt: now,
    });
  }
  saveRecords();
  closeEditSheet();
  render();
}

async function handleDelete(id) {
  const rec = state.records.find(r => r.id === id);
  if (!rec) return false;
  const ok = await showConfirm({
    title: '删除记录',
    message: `确定删除「${rec.title}」吗？`,
    confirmText: '删除',
    danger: true,
  });
  if (!ok) return false;
  state.records = state.records.filter(r => r.id !== id);
  saveRecords();
  render();
  showToast('已删除记录');
  return true;
}

// ---------- 主题封面上传 ----------

function handleThemeCovers(files) {
  if (!state.addingCoversForThemeId) return;
  const theme = getTheme(state.addingCoversForThemeId);
  if (!theme) return;
  const validFiles = Array.from(files).filter(f => f.type.startsWith('image/'));
  if (validFiles.length === 0) {
    showToast('请选择图片文件', 'err');
    return;
  }
  let done = 0;
  validFiles.forEach(f => {
    const srcUrl = URL.createObjectURL(f);
    compressImageSource(srcUrl).then(dataUrl => {
      URL.revokeObjectURL(srcUrl);
      if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) return;
      const blob = dataUrlToBlob(dataUrl);
      const id = coverId();
      theme.covers.push(id);
      return idbPut(COVER_DB_NAME, COVER_STORE, id, blob).then(() => {
        state.coverUrls[id] = URL.createObjectURL(blob);
      }).catch(() => {
        state.coverUrls[id] = dataUrl;
      });
    }).catch(() => {}).then(() => {
      done++;
      if (done === validFiles.length) {
        saveThemes();
        renderThemes();
        render();
        showToast(`已添加 ${validFiles.length} 张封面`, 'ok');
      }
    });
  });
}

// ---------- 恢复回调钩子 ----------

const restoreHooks = {
  renderRestoreModePicker,
  onRestored: () => {
    renderFilterRow();
    renderCategories();
    renderThemes();
    render();
  },
};

// ---------- 事件绑定 ----------

let scrollIndRaf = false;
$list.addEventListener('scroll', () => {
  closeQuickStatusPop();
  if (scrollIndRaf) return;
  scrollIndRaf = true;
  requestAnimationFrame(() => {
    scrollIndRaf = false;
    flashScrollIndicator();
    updateYearPill();
  });
}, { passive: true });

// 点击悬浮年份胶囊平滑回到列表顶部
const $yearPill = document.getElementById('year-pill');
if ($yearPill) {
  $yearPill.addEventListener('click', () => {
    try { $list.scrollTo({ top: 0, behavior: 'smooth' }); }
    catch (e) { $list.scrollTop = 0; }
  });
}

// 点击顶部统计数字快捷切换状态筛选
const $headerStats = document.getElementById('header-stats');
if ($headerStats) {
  $headerStats.addEventListener('click', (e) => {
    const stat = e.target.closest('.stat[data-stat-filter]');
    if (!stat) return;
    const val = stat.dataset.statFilter;
    const prevKey = currentScrollKey();
    state.scrollMemory[prevKey] = $list.scrollTop;

    if (state.currentFilter === val && !state.currentCategory) {
      state.currentFilter = 'all';
    } else {
      state.currentFilter = val;
      state.currentCategory = '';
    }
    renderFilterRow();
    render();
    const nextKey = currentScrollKey();
    const top = state.scrollMemory[nextKey] || 0;
    requestAnimationFrame(() => {
      try { $list.scrollTop = top; } catch (err) {}
      updateScrollIndicator(false);
      updateYearPill();
    });
  });
}

window.addEventListener('resize', () => {
  closeQuickStatusPop();
  updateScrollIndicator($scrollInd.classList.contains('show'));
});

$fab.addEventListener('click', () => openEditSheet(null));

document.getElementById('menu-btn').addEventListener('click', () => {
  $ioResult.textContent = '';
  setGistResult('', null);
  hideBackupText();
  closeSortMenu();
  closeQuickStatusPop();
  renderThemes();
  renderCategories();
  updateGistHint();
  renderRestoreModePicker();
  $overlayIo.classList.add('show');
});

document.getElementById('btn-io-close').addEventListener('click', () => {
  $overlayIo.classList.remove('show');
});

document.getElementById('btn-gist-upload').addEventListener('click', handleGistUpload);
document.getElementById('btn-gist-download').addEventListener('click', () => handleGistDownload(restoreHooks));

const $gistToken = document.getElementById('gist-token');
const $gistId = document.getElementById('gist-id');
if ($gistToken) $gistToken.addEventListener('change', gistSaveSettings);
if ($gistId) $gistId.addEventListener('change', gistSaveSettings);

const $restoreModePicker = document.getElementById('restore-mode-picker');
if ($restoreModePicker) {
  $restoreModePicker.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-mode]');
    if (!btn) return;
    state.settings.restoreMode = btn.dataset.mode;
    saveSettings();
    renderRestoreModePicker();
  });
}

const $btnToggleToken = document.getElementById('btn-toggle-token');
if ($btnToggleToken && $gistToken) {
  $btnToggleToken.addEventListener('click', () => {
    const show = $gistToken.type === 'password';
    $gistToken.type = show ? 'text' : 'password';
    const openIcon = $btnToggleToken.querySelector('.eye-open');
    const closedIcon = $btnToggleToken.querySelector('.eye-closed');
    if (openIcon) openIcon.style.display = show ? 'none' : 'block';
    if (closedIcon) closedIcon.style.display = show ? 'block' : 'none';
    $btnToggleToken.classList.toggle('on', show);
  });
}

if ($sortBtn) {
  $sortBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    closeQuickStatusPop();
    const willShow = !$sortMenu.classList.contains('show');
    renderSortMenu();
    if (willShow) {
      $sortMenu.classList.add('show');
      $sortBtn.classList.add('active');
    } else {
      closeSortMenu();
    }
  });
}
if ($sortMenu) {
  $sortMenu.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-sort]');
    if (!btn) return;
    state.sortMode = btn.dataset.sort;
    closeSortMenu();
    render();
  });
}

if ($quickStatusPop) {
  $quickStatusPop.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-qs-status]');
    if (!btn) return;
    e.stopPropagation();
    applyQuickStatus(btn.dataset.qsStatus);
  });
}

document.getElementById('font-size-row').addEventListener('click', (e) => {
  const btn = e.target.closest('.color-swatch');
  if (!btn) return;
  const v = Number(btn.dataset.fontSize);
  if (!v) return;
  state.settings.fontScale = clampFs(v);
  saveSettings();
  applyFontScale();
});

const $fsInput = document.getElementById('fs-custom-input');
$fsInput.addEventListener('input', () => {
  const v = parseFloat($fsInput.value);
  if (isNaN(v)) return;
  state.settings.fontScale = clampFs(v);
  document.documentElement.style.setProperty('--fs', state.settings.fontScale);
  document.querySelectorAll('#font-size-row .color-swatch').forEach(b => {
    b.classList.toggle('active', Math.abs(Number(b.dataset.fontSize) - state.settings.fontScale) < 0.001);
  });
  saveSettings();
});
$fsInput.addEventListener('blur', () => {
  state.settings.fontScale = clampFs($fsInput.value);
  saveSettings();
  applyFontScale();
});

fWish.addEventListener('blur', () => { fWish.value = normalizeDateInput(fWish.value); });
fStart.addEventListener('blur', () => { fStart.value = normalizeDateInput(fStart.value); });
fEnd.addEventListener('blur', () => { fEnd.value = normalizeDateInput(fEnd.value); });
fStartTime.addEventListener('blur', () => { fStartTime.value = normalizeTimeInput(fStartTime.value); });
fEndTime.addEventListener('blur', () => { fEndTime.value = normalizeTimeInput(fEndTime.value); });

document.getElementById('btn-back').addEventListener('click', closeEditSheet);
document.getElementById('btn-delete').addEventListener('click', async () => {
  if (!state.editingId) return;
  const deleted = await handleDelete(state.editingId);
  if (deleted) closeEditSheet();
});
document.getElementById('btn-save').addEventListener('click', handleSave);
document.getElementById('btn-import-text').addEventListener('click', () => handleImportText(render));
document.getElementById('btn-export').addEventListener('click', handleExport);
document.getElementById('btn-copy').addEventListener('click', handleCopyBackup);
document.getElementById('btn-clear-all').addEventListener('click', () => handleClearAll(render));
document.getElementById('btn-import-file').addEventListener('click', () => $fileInput.click());

$fileInput.addEventListener('change', (e) => {
  if (e.target.files && e.target.files[0]) {
    handleImportFile(e.target.files[0], restoreHooks);
  }
  e.target.value = '';
});

document.getElementById('btn-font-upload').addEventListener('click', () => $fontFileInput.click());
$fontFileInput.addEventListener('change', (e) => {
  if (e.target.files && e.target.files[0]) {
    handleFontFile(e.target.files[0]);
  }
  e.target.value = '';
});
document.getElementById('btn-font-remove').addEventListener('click', () => {
  clearCustomFont();
  idbDelete(FONT_DB_NAME, FONT_STORE, FONT_ITEM_KEY).catch(() => {});
  showToast('已恢复默认字体');
});

document.getElementById('btn-new-category').addEventListener('click', () => {
  const name = $newCategoryName.value.trim();
  if (!name) { showToast('请输入分类名称', 'err'); return; }
  if (name.length > 12) { showToast('分类名称最多 12 个字', 'err'); return; }
  if (state.categories.includes(name)) { showToast('这个分类已经有了', 'err'); return; }
  state.categories.push(name);
  saveCategories();
  migrateLegacyCategories();
  renderCategories();
  renderFilterRow();
  renderCategoryChips();
  render();
  $newCategoryName.value = '';
  showToast(`已添加分类「${name}」`, 'ok');
});

$categoryList.addEventListener('click', async (e) => {
  const btn = e.target.closest('.x');
  if (!btn) return;
  const idx = parseInt(btn.dataset.idx, 10);
  const name = state.categories[idx];
  if (name === undefined) return;
  const ok = await showConfirm({
    title: '删除分类',
    message: `确定删除分类「${name}」？不会删除里面的书籍记录。`,
    confirmText: '删除',
    danger: true,
  });
  if (!ok) return;
  state.categories.splice(idx, 1);
  if (state.currentCategory === name) state.currentCategory = '';
  if (state.formCategory === name) state.formCategory = '';
  saveCategories();
  renderCategories();
  renderFilterRow();
  renderCategoryChips();
  render();
  showToast(`已删除分类「${name}」`);
});

if ($categoryChips) {
  $categoryChips.addEventListener('click', (e) => {
    const btn = e.target.closest('.cchip');
    if (!btn) return;
    const name = btn.dataset.cat;
    state.formCategory = (state.formCategory === name) ? '' : name;
    renderCategoryChips();
  });
}

if ($multiBar) {
  $multiBar.addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const act = btn.dataset.ms;
    if (!act) return;
    if (act === 'cancel') { exitMultiSelect(); return; }
    if (act === 'back') { state.multiPanel = 'main'; renderMultiBar(); return; }
    if (act === 'status') { state.multiPanel = 'status'; renderMultiBar(); return; }
    if (act === 'category') { state.multiPanel = 'category'; renderMultiBar(); return; }
    if (act === 'delete') {
      if (!state.selectedIds.size) return;
      const count = state.selectedIds.size;
      const ok = await showConfirm({
        title: '批量删除',
        message: `确定删除选中的 ${count} 本吗？此操作不可撤销。`,
        confirmText: '删除',
        danger: true,
      });
      if (!ok) return;
      state.records = state.records.filter(r => !state.selectedIds.has(r.id));
      saveRecords();
      exitMultiSelect();
      render();
      showToast(`已删除 ${count} 条记录`);
      return;
    }
    if (act === 'setstatus') {
      const v = btn.dataset.val;
      const count = state.selectedIds.size;
      state.records.forEach(r => {
        if (state.selectedIds.has(r.id)) {
          r.status = v;
          r.updatedAt = new Date().toISOString();
        }
      });
      saveRecords();
      exitMultiSelect();
      render();
      showToast(`已更新 ${count} 本的阅读状态`, 'ok');
      return;
    }
    if (act === 'setcat') {
      const idx = parseInt(btn.dataset.idx, 10);
      const v = (isNaN(idx) || idx < 0) ? '' : (state.categories[idx] || '');
      const count = state.selectedIds.size;
      state.records.forEach(r => {
        if (state.selectedIds.has(r.id)) {
          r.category = v;
          r.updatedAt = new Date().toISOString();
        }
      });
      saveRecords();
      exitMultiSelect();
      render();
      showToast(`已更新 ${count} 本的分类`, 'ok');
    }
  });
}

// ---------- 长按多选与列表点击 ----------

let pressTimer = null;
let longPressFired = false;
let lastTouchAt = 0;

$list.addEventListener('touchstart', (e) => {
  lastTouchAt = Date.now();
  if (state.multiSelectMode) return;
  if (e.target.closest('[data-quick-status]')) return;
  const card = e.target.closest('.card');
  if (!card) return;
  longPressFired = false;
  clearTimeout(pressTimer);
  pressTimer = setTimeout(() => {
    longPressFired = true;
    enterMultiSelect(card.dataset.id);
    try { if (navigator.vibrate) navigator.vibrate(12); } catch (err) {}
  }, 480);
}, { passive: true });
$list.addEventListener('touchend', () => { clearTimeout(pressTimer); }, { passive: true });
$list.addEventListener('touchmove', () => { clearTimeout(pressTimer); }, { passive: true });
$list.addEventListener('touchcancel', () => { clearTimeout(pressTimer); }, { passive: true });

$list.addEventListener('mousedown', (e) => {
  if (Date.now() - lastTouchAt < 1200) return;
  if (state.multiSelectMode) return;
  if (e.button !== 0) return;
  if (e.target.closest('[data-quick-status]')) return;
  const card = e.target.closest('.card');
  if (!card) return;
  longPressFired = false;
  clearTimeout(pressTimer);
  pressTimer = setTimeout(() => {
    longPressFired = true;
    enterMultiSelect(card.dataset.id);
  }, 480);
});
$list.addEventListener('mouseup', () => { clearTimeout(pressTimer); });
$list.addEventListener('mouseleave', () => { clearTimeout(pressTimer); });

$list.addEventListener('wheel', (e) => {
  if ($list.scrollHeight <= $list.clientHeight) return;
  if (e.ctrlKey) return;
  e.preventDefault();
  let delta = e.deltaY;
  if (e.deltaMode === 1) delta *= 18;
  else if (e.deltaMode === 2) delta *= $list.clientHeight;
  $list.scrollTop += delta;
}, { passive: false });

document.getElementById('btn-new-theme').addEventListener('click', () => {
  const name = $newThemeName.value.trim();
  if (!name) { showToast('请输入主题名称', 'err'); return; }
  state.themes.push({ id: makeId(), name, covers: [] });
  saveThemes();
  renderThemes();
  $newThemeName.value = '';
  showToast(`已新建主题「${name}」`, 'ok');
});

$themeList.addEventListener('click', async (e) => {
  const toggleEl = e.target.closest('[data-toggle-covers]');
  if (toggleEl) {
    const tItem = toggleEl.closest('.theme-item');
    if (tItem) tItem.classList.toggle('expanded');
    return;
  }
  const coverDel = e.target.closest('.cover-del');
  if (coverDel) {
    e.stopPropagation();
    const cTid = coverDel.dataset.themeId;
    const cIdx = parseInt(coverDel.dataset.idx, 10);
    const cTheme = getTheme(cTid);
    if (!cTheme) return;
    const ok = await showConfirm({
      title: '删除封面',
      message: '确定删除这张封面图吗？',
      confirmText: '删除',
      danger: true,
    });
    if (!ok) return;
    const cCover = cTheme.covers[cIdx];
    cTheme.covers.splice(cIdx, 1);
    if (typeof cCover === 'string' && !cCover.startsWith('data:')) removeCover(cCover);
    saveThemes();
    renderThemes();
    render();
    showToast('已删除封面');
    return;
  }
  const item = e.target.closest('.theme-item');
  if (!item) return;
  const tid = item.dataset.themeId;
  if (e.target.closest('.del')) {
    const theme = getTheme(tid);
    if (!theme) return;
    const ok = await showConfirm({
      title: '删除主题',
      message: `确定删除主题「${theme.name}」及其封面吗？`,
      confirmText: '删除',
      danger: true,
    });
    if (!ok) return;
    state.themes = state.themes.filter(t => t.id !== tid);
    (theme.covers || []).forEach(c => {
      if (typeof c === 'string' && !c.startsWith('data:')) removeCover(c);
    });
    if (state.settings.activeThemeId === tid) state.settings.activeThemeId = '';
    saveThemes();
    saveSettings();
    renderThemes();
    render();
    showToast(`已删除主题「${theme.name}」`);
  } else if (e.target.closest('.apply')) {
    state.settings.activeThemeId = (state.settings.activeThemeId === tid) ? '' : tid;
    saveSettings();
    renderThemes();
    render();
  } else if (e.target.closest('.add-covers') || e.target.closest('.add-cover-btn')) {
    state.addingCoversForThemeId = tid;
    $themeCoverInput.click();
  }
});

$themeCoverInput.addEventListener('change', (e) => {
  if (e.target.files && e.target.files.length > 0) {
    handleThemeCovers(e.target.files);
  }
  e.target.value = '';
  state.addingCoversForThemeId = null;
});

document.getElementById('set-cover-width').addEventListener('input', (e) => {
  const v = parseInt(e.target.value, 10);
  if (v >= 30 && v <= 200) {
    state.settings.coverWidth = v;
    document.documentElement.style.setProperty('--cover-width', v + 'px');
    saveSettings();
  }
});
document.getElementById('set-cover-gap').addEventListener('input', (e) => {
  const v = parseInt(e.target.value, 10);
  if (v >= 0 && v <= 80) {
    state.settings.coverGap = v;
    document.documentElement.style.setProperty('--cover-gap', v + 'px');
    saveSettings();
  }
});
document.getElementById('set-cover-radius').addEventListener('input', (e) => {
  const v = parseInt(e.target.value, 10);
  if (v >= 0 && v <= 30) {
    state.settings.coverRadius = v;
    document.documentElement.style.setProperty('--cover-radius', v + 'px');
    saveSettings();
    render();
  }
});

const durSel = document.getElementById('set-duration-format');
if (durSel) durSel.addEventListener('change', () => {
  state.settings.durationFormat = durSel.value;
  saveSettings();
  render();
});

const tSel = document.getElementById('set-time-style');
if (tSel) tSel.addEventListener('change', () => {
  state.settings.timeStyle = tSel.value;
  document.documentElement.dataset.timeStyle = state.settings.timeStyle;
  saveSettings();
  render();
});

const stSel = document.getElementById('set-show-time');
if (stSel) stSel.addEventListener('change', () => {
  state.settings.showTime = stSel.value;
  saveSettings();
  render();
});

document.getElementById('color-theme-row').addEventListener('click', (e) => {
  const btn = e.target.closest('.color-swatch');
  if (!btn) return;
  state.settings.colorTheme = btn.dataset.colorTheme;
  saveSettings();
  applyColorTheme(state.settings.colorTheme);
  render();
});

[$overlayEdit, $overlayIo].forEach(ov => {
  ov.addEventListener('click', (e) => {
    if (e.target === ov) ov.classList.remove('show');
  });
});

document.getElementById('status-picker').addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  state.formStatus = btn.dataset.status;
  updateStatusPicker();
});

document.getElementById('rating-picker').addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const r = parseInt(btn.dataset.r, 10);
  state.formRating = (state.formRating === r) ? 0 : r;
  updateRatingPicker();
});

let searchTimer = null;
$search.addEventListener('input', () => {
  state.searchQuery = $search.value;
  state.suppressAnim = true;
  clearTimeout(searchTimer);
  if (!state.searchQuery.trim()) { render(); return; }
  searchTimer = setTimeout(render, 150);
});

$filterRow.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const kind = btn.dataset.kind;
  const val = btn.dataset.value || '';

  const prevKey = currentScrollKey();
  state.scrollMemory[prevKey] = $list.scrollTop;

  if (kind === 'all') {
    state.currentFilter = 'all';
    state.currentCategory = '';
  } else if (kind === 'cat') {
    state.currentCategory = (state.currentCategory === val) ? '' : val;
    state.currentFilter = 'all';
  } else if (kind === 'status') {
    if (state.currentFilter === val && !state.currentCategory) {
      state.currentFilter = 'all';
    } else {
      state.currentFilter = val;
      state.currentCategory = '';
    }
  }
  renderFilterRow();
  render();

  const nextKey = currentScrollKey();
  const top = state.scrollMemory[nextKey] || 0;
  requestAnimationFrame(() => {
    try { $list.scrollTop = top; } catch (err) {}
    updateScrollIndicator(false);
  });
});

$list.addEventListener('click', (e) => {
  // 快捷状态徽章点击（非多选模式下）
  const qsBtn = e.target.closest('[data-quick-status]');
  if (qsBtn && !state.multiSelectMode) {
    e.stopPropagation();
    openQuickStatusPop(qsBtn.dataset.quickStatus, qsBtn);
    return;
  }

  const card = e.target.closest('.card');
  if (!card) return;
  const id = card.dataset.id;
  if (state.multiSelectMode) {
    if (state.selectedIds.has(id)) state.selectedIds.delete(id);
    else state.selectedIds.add(id);
    if (state.selectedIds.size === 0) { exitMultiSelect(); return; }
    updateMultiSelectUI();
    return;
  }
  if (longPressFired) { longPressFired = false; return; }
  const rec = state.records.find(r => r.id === id);
  if (rec) openEditSheet(rec);
});

document.querySelector('#overlay-edit .sheet').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'INPUT') {
    e.preventDefault();
    handleSave();
  }
});

document.addEventListener('click', (e) => {
  if ($sortMenu && $sortMenu.classList.contains('show')) {
    if (!e.target.closest('.sort-box')) closeSortMenu();
  }
  if ($quickStatusPop && $quickStatusPop.classList.contains('show')) {
    if (!e.target.closest('#quick-status-pop') && !e.target.closest('[data-quick-status]')) {
      closeQuickStatusPop();
    }
  }
});

// ---------- Service Worker 注册与启动 ----------

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return;
  try {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  } catch (e) {}
}

initConfirmDialog();
loadSettings();
updateGistHint();
loadCustomFontFromStorage().catch(() => {});
loadThemes();
loadCategories();
loadRecords();
migrateLegacyCategories();
renderFilterRow();
renderSortMenu();
renderRestoreModePicker();

migrateThemeCovers()
  .then(() => loadAllCovers())
  .then(() => render())
  .catch(() => render());

registerServiceWorker();
setTimeout(flashScrollIndicator, 600);
