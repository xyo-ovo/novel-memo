// 备份打包、智能合并恢复、本地导入导出与 GitHub 仓库同步

import {
  BACKUP_REPO_OWNER,
  BACKUP_REPO_DEFAULT,
  BACKUP_FILE_PATH,
  state,
  makeId,
  utf8ToBase64,
  base64ToUtf8,
  isLikelyWebView,
  copyTextToClipboard,
} from './state.js';
import {
  saveRecords,
  saveThemes,
  saveCategories,
  saveSettings,
  migrateLegacyCategories,
  applyRestoredSettingsUI,
  coverUrlOf,
  removeCover,
  importThemeCovers,
  compressImageSource,
} from './storage.js';
import { showConfirm, showToast } from './ui.js';

export function showBackupText(data) {
  const ta = document.getElementById('backup-text');
  if (!ta) return;
  ta.value = data;
  ta.style.display = 'block';
  setTimeout(() => { try { ta.focus(); ta.select(); } catch (e) {} }, 30);
}

export function hideBackupText() {
  const ta = document.getElementById('backup-text');
  if (ta) { ta.style.display = 'none'; ta.value = ''; }
}

export async function buildBackup() {
  migrateLegacyCategories();
  const safeSettings = Object.assign({}, state.settings);
  delete safeSettings.gistToken;
  delete safeSettings.gistId;
  delete safeSettings.restoreMode;

  const themesOut = [];
  for (const t of state.themes) {
    const covers = [];
    for (const c of (t.covers || [])) {
      const url = coverUrlOf(c);
      if (!url) continue;
      const dataUrl = await compressImageSource(url);
      if (dataUrl && typeof dataUrl === 'string' && dataUrl.startsWith('data:')) {
        covers.push(dataUrl);
      }
    }
    themesOut.push(Object.assign({}, t, { covers }));
  }

  return {
    app: 'novel-memo',
    version: 3,
    exportedAt: new Date().toISOString(),
    records: state.records,
    categories: state.categories,
    themes: themesOut,
    settings: safeSettings,
  };
}

export function extractBackup(data) {
  if (Array.isArray(data)) {
    return { records: data, categories: null, themes: null, settings: null };
  }
  if (data && typeof data === 'object' && Array.isArray(data.records)) {
    return {
      records: data.records,
      categories: Array.isArray(data.categories) ? data.categories : null,
      themes: Array.isArray(data.themes) ? data.themes : null,
      settings: (data.settings && typeof data.settings === 'object') ? data.settings : null,
    };
  }
  return null;
}

export function normalizeRecord(item) {
  const rec = Object.assign({}, item);
  rec.id = item.id || makeId();
  rec.title = item.title;
  rec.author = item.author || '';
  rec.genre = item.genre || '';
  rec.category = item.category || '';
  rec.status = item.status || 'finished';
  rec.rating = item.rating || 0;
  if (typeof rec.wishDate === 'undefined') rec.wishDate = '';
  rec.startDate = item.startDate || '';
  if (typeof rec.startTime === 'undefined') rec.startTime = '';
  rec.endDate = item.endDate || '';
  if (typeof rec.endTime === 'undefined') rec.endTime = '';
  rec.readingHours = item.readingHours ?? null;
  rec.wordCount = item.wordCount ?? null;
  rec.notes = item.notes || '';
  rec.createdAt = item.createdAt || new Date().toISOString();
  rec.updatedAt = item.updatedAt || rec.createdAt;
  return rec;
}

function recordTimestamp(r) {
  const ts = Date.parse(r.updatedAt || r.createdAt || '');
  return isNaN(ts) ? 0 : ts;
}

// 恢复备份：
// - overwrite：用备份完整覆盖本地
// - merge（智能合并）：本地没有的新增；已有的按 updatedAt 保留较新版本
export async function applyBackup(bk, mode = 'merge', hooks = {}) {
  const res = {
    added: 0,
    skipped: 0,
    merged: 0,
    replaced: 0,
    catAdded: 0,
    themeAdded: 0,
    settingsApplied: false,
  };

  if (mode === 'overwrite') {
    const newRecords = [];
    bk.records.forEach(item => {
      if (!item || !item.title) { res.skipped++; return; }
      newRecords.push(normalizeRecord(item));
    });
    res.replaced = state.records.length;
    state.records = newRecords;
    res.added = newRecords.length;
    saveRecords();

    if (bk.categories) {
      state.categories = bk.categories
        .filter(c => typeof c === 'string' && c.trim())
        .map(c => c.trim());
      res.catAdded = state.categories.length;
      saveCategories();
    }
    if (bk.themes) {
      const oldCoverIds = [];
      state.themes.forEach(t => (t.covers || []).forEach(c => {
        if (typeof c === 'string' && !c.startsWith('data:')) oldCoverIds.push(c);
      }));
      state.themes = bk.themes.slice();
      await Promise.all(state.themes.map(t => importThemeCovers(t)));
      const newIds = new Set();
      state.themes.forEach(t => (t.covers || []).forEach(c => { if (typeof c === 'string') newIds.add(c); }));
      oldCoverIds.forEach(id => { if (!newIds.has(id)) removeCover(id); });
      res.themeAdded = state.themes.length;
      saveThemes();
    }
    if (bk.settings) {
      Object.keys(bk.settings).forEach(k => {
        if (k === 'gistToken' || k === 'gistId' || k === 'restoreMode') return;
        state.settings[k] = bk.settings[k];
      });
      saveSettings();
      applyRestoredSettingsUI(false);
      if (hooks.renderRestoreModePicker) hooks.renderRestoreModePicker();
      res.settingsApplied = true;
    }
  } else {
    // 智能合并：先按 id 匹配，再按「书名|作者」匹配；若备份更晚修改则自动更新本地记录
    const byId = new Map();
    const byKey = new Map();
    state.records.forEach(r => {
      if (r.id) byId.set(r.id, r);
      const k = (r.title || '') + '|' + (r.author || '');
      if (!byKey.has(k)) byKey.set(k, r);
    });

    let changed = false;
    bk.records.forEach(item => {
      if (!item || !item.title) { res.skipped++; return; }
      const incoming = normalizeRecord(item);
      const key = (incoming.title || '') + '|' + (incoming.author || '');
      const existing = (incoming.id && byId.get(incoming.id)) || byKey.get(key);

      if (!existing) {
        state.records.push(incoming);
        byId.set(incoming.id, incoming);
        byKey.set(key, incoming);
        res.added++;
        changed = true;
        return;
      }

      const incomingTs = recordTimestamp(incoming);
      const existingTs = recordTimestamp(existing);
      if (incomingTs > existingTs) {
        const keepId = existing.id;
        Object.assign(existing, incoming, { id: keepId });
        byKey.set(key, existing);
        res.merged++;
        changed = true;
      } else {
        res.skipped++;
      }
    });
    if (changed) saveRecords();

    if (bk.categories) {
      bk.categories.forEach(c => {
        if (typeof c === 'string' && c.trim() && state.categories.indexOf(c.trim()) < 0) {
          state.categories.push(c.trim());
          res.catAdded++;
        }
      });
      if (res.catAdded) saveCategories();
    }
    if (bk.themes) {
      const ids = new Set(state.themes.map(t => t.id));
      const addedThemes = [];
      bk.themes.forEach(t => {
        if (t && t.id && !ids.has(t.id)) {
          addedThemes.push(t);
          state.themes.push(t);
          ids.add(t.id);
        }
      });
      if (addedThemes.length) {
        await Promise.all(addedThemes.map(t => importThemeCovers(t)));
        res.themeAdded = addedThemes.length;
        saveThemes();
      }
    }
  }

  migrateLegacyCategories();
  return res;
}

export function summarizeBackup(res) {
  const bits = [];
  if (res.replaced) bits.push('覆盖旧数据 ' + res.replaced + ' 条');
  if (res.added || !res.merged) bits.push('新增 ' + res.added + ' 条记录');
  if (res.merged) bits.push('更新 ' + res.merged + ' 条较新记录');
  if (res.catAdded) bits.push(res.catAdded + ' 个分类');
  if (res.themeAdded) bits.push(res.themeAdded + ' 个主题');
  if (res.settingsApplied) bits.push('设置已更新');
  if (res.skipped) bits.push('跳过 ' + res.skipped + ' 条未变动/重复');
  return '✓ ' + bits.join('，');
}

// ---------- 文本批量导入 ----------

export function parseImportText(text) {
  const lines = text.split(/\r?\n/);
  const results = [];
  const seen = new Set(state.records.map(r => (r.title || '') + '|' + (r.author || '')));
  let skipped = 0;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (/^\d{4}$/.test(line)) continue;

    const sepMatch = line.match(/^(\d{6})\s*[｜丨]\s*(.+)$/);
    if (!sepMatch) { skipped++; continue; }

    const dateCode = sepMatch[1];
    const rest = sepMatch[2];

    const yy = parseInt(dateCode.slice(0, 2), 10);
    const mm = dateCode.slice(2, 4);
    const dd = dateCode.slice(4, 6);
    const startDate = `${2000 + yy}-${mm}-${dd}`;

    let titleAuthor = rest;
    let status = 'finished';
    let notes = '';

    const bracketMatch = titleAuthor.match(/^(.*?)【(.*?)】\s*$/);
    if (bracketMatch) {
      titleAuthor = bracketMatch[1];
      const bc = bracketMatch[2];
      if (bc.includes('弃')) {
        status = 'dropped';
        const chMatch = bc.match(/(\d+)\s*章弃/);
        notes = chMatch ? `弃于第${chMatch[1]}章` : '弃读';
      } else {
        notes = bc;
      }
    }

    const slashIdx = titleAuthor.lastIndexOf('/');
    let title, author;
    if (slashIdx > 0) {
      title = titleAuthor.slice(0, slashIdx).trim();
      author = titleAuthor.slice(slashIdx + 1).trim();
    } else {
      title = titleAuthor.trim();
      author = '';
    }
    if (!title) { skipped++; continue; }

    const dedupeKey = title + '|' + author;
    if (seen.has(dedupeKey)) { skipped++; continue; }
    seen.add(dedupeKey);

    const now = new Date().toISOString();
    results.push({
      id: makeId(),
      title,
      author,
      genre: '',
      category: '',
      status,
      rating: 0,
      wishDate: '',
      startDate,
      startTime: '',
      endDate: '',
      endTime: '',
      readingHours: null,
      wordCount: null,
      notes,
      createdAt: now,
      updatedAt: now,
    });
  }
  return { imported: results, skipped };
}

export function handleImportText(onAfterChange) {
  const $importArea = document.getElementById('import-area');
  const $ioResult = document.getElementById('io-result');
  const text = $importArea.value.trim();
  if (!text) {
    $ioResult.textContent = '请先粘贴要导入的内容';
    $ioResult.style.color = '#be6e6e';
    return;
  }
  const { imported, skipped } = parseImportText(text);
  if (imported.length === 0) {
    $ioResult.textContent = `没有解析到新记录（${skipped} 条被跳过，可能格式不对或已存在）`;
    $ioResult.style.color = '#be6e6e';
    return;
  }
  state.records = state.records.concat(imported);
  saveRecords();
  if (onAfterChange) onAfterChange();
  $ioResult.textContent = `成功导入 ${imported.length} 条记录` + (skipped > 0 ? `，跳过 ${skipped} 条（重复或格式不符）` : '');
  $ioResult.style.color = '#4a9e7b';
  $importArea.value = '';
  showToast(`已导入 ${imported.length} 条记录`, 'ok');
}

export function handleExport() {
  const $ioResult = document.getElementById('io-result');
  if (state.records.length === 0 && state.categories.length === 0 && state.themes.length === 0) {
    $ioResult.textContent = '当前没有数据可导出';
    $ioResult.style.color = '#be6e6e';
    return;
  }

  buildBackup().then(backup => {
    const data = JSON.stringify(backup, null, 2);
    const summary = state.records.length + ' 条记录、' + state.categories.length + ' 个分类' + (state.themes.length ? '、' + state.themes.length + ' 个主题' : '');

    if (isLikelyWebView()) {
      copyTextToClipboard(data).then(() => {
        hideBackupText();
        $ioResult.textContent = '已在 App 内复制备份（' + summary + '）';
        $ioResult.style.color = '#4a9e7b';
        showToast('已复制备份到剪贴板', 'ok');
      }).catch(() => {
        showBackupText(data);
        $ioResult.textContent = '自动复制失败，请长按下方文本手动全选复制';
        $ioResult.style.color = '#be6e6e';
      });
      return;
    }

    try {
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = '小说备忘录备份_' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      $ioResult.textContent = '已导出 ' + summary;
      $ioResult.style.color = '#4a9e7b';
      showToast('备份文件已导出', 'ok');
    } catch (e) {
      copyTextToClipboard(data).then(() => {
        $ioResult.textContent = '下载不可用，已改为复制到剪贴板';
        $ioResult.style.color = '#4a9e7b';
        showToast('已复制备份到剪贴板', 'ok');
      }).catch(() => {
        showBackupText(data);
        $ioResult.textContent = '导出失败，请长按下方文本手动复制';
        $ioResult.style.color = '#be6e6e';
      });
    }
  });
}

export function handleCopyBackup() {
  const $ioResult = document.getElementById('io-result');
  if (state.records.length === 0 && state.categories.length === 0 && state.themes.length === 0) {
    $ioResult.textContent = '当前没有数据可复制';
    $ioResult.style.color = '#be6e6e';
    return;
  }
  buildBackup().then(backup => {
    const data = JSON.stringify(backup, null, 2);
    copyTextToClipboard(data).then(() => {
      hideBackupText();
      $ioResult.textContent = '已复制备份（' + state.records.length + ' 条记录、' + state.categories.length + ' 个分类' + (state.themes.length ? '、' + state.themes.length + ' 个主题' : '') + '）';
      $ioResult.style.color = '#4a9e7b';
      showToast('备份已复制到剪贴板', 'ok');
    }).catch(() => {
      showBackupText(data);
      $ioResult.textContent = '自动复制失败，请长按下方文本手动全选复制';
      $ioResult.style.color = '#be6e6e';
    });
  });
}

export function handleImportFile(file, hooks = {}) {
  const $ioResult = document.getElementById('io-result');
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const raw = JSON.parse(e.target.result);
      const bk = extractBackup(raw);
      if (!bk) throw new Error('格式不对');
      applyBackup(bk, state.settings.restoreMode || 'merge', hooks).then((res) => {
        if (hooks.onRestored) hooks.onRestored();
        $ioResult.textContent = summarizeBackup(res);
        $ioResult.style.color = '#4a9e7b';
        showToast('备份恢复完成', 'ok');
      }).catch(() => {
        $ioResult.textContent = '文件解析失败：不是有效的备份文件';
        $ioResult.style.color = '#be6e6e';
      });
    } catch (err) {
      $ioResult.textContent = '文件解析失败：不是有效的备份文件';
      $ioResult.style.color = '#be6e6e';
    }
  };
  reader.readAsText(file);
}

export async function handleClearAll(onAfterChange) {
  const $ioResult = document.getElementById('io-result');
  if (state.records.length === 0) {
    showToast('当前没有可清空的记录');
    return;
  }
  const ok = await showConfirm({
    title: '清空全部记录',
    message: `确定删除全部 ${state.records.length} 条记录吗？此操作不可撤销！\n建议先上传到 GitHub 或导出备份。`,
    confirmText: '全部清空',
    danger: true,
  });
  if (!ok) return;
  state.records = [];
  saveRecords();
  if (onAfterChange) onAfterChange();
  $ioResult.textContent = '已清空全部记录';
  $ioResult.style.color = '#8b98a3';
  showToast('已清空全部记录');
}

// ---------- GitHub 仓库云端同步 ----------

function ghRequest(method, path, token, body) {
  const headers = { Accept: 'application/vnd.github+json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body) headers['Content-Type'] = 'application/json';
  return fetch('https://api.github.com' + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  }).then((res) => {
    if (!res.ok) {
      return res.json().catch(() => ({})).then((j) => {
        const msg = (j && j.message) ? j.message : ('HTTP ' + res.status);
        const err = new Error(msg + '（' + res.status + '）');
        err.status = res.status;
        throw err;
      });
    }
    return res.json();
  });
}

export function setGistResult(msg, ok) {
  const el = document.getElementById('gist-result');
  if (!el) return;
  el.textContent = msg;
  el.style.color = ok === true ? '#4a9e7b' : (ok === false ? '#be6e6e' : '#8b98a3');
}

export function updateGistHint() {
  const el = document.getElementById('gist-id-hint');
  if (!el) return;
  const repo = (state.settings.gistId || '').trim() || BACKUP_REPO_DEFAULT;
  el.textContent = '备份会存到 ' + BACKUP_REPO_OWNER + '/' + repo + ' 里的 ' + BACKUP_FILE_PATH;
}

export function gistSaveSettings() {
  const t = document.getElementById('gist-token');
  const i = document.getElementById('gist-id');
  if (t) state.settings.gistToken = t.value.trim();
  if (i) state.settings.gistId = i.value.trim();
  saveSettings();
  updateGistHint();
}

export function handleGistUpload() {
  gistSaveSettings();
  const token = (state.settings.gistToken || '').trim();
  if (!token) { setGistResult('请先填入 GitHub Token', false); return; }
  if (state.records.length === 0 && state.categories.length === 0 && state.themes.length === 0) {
    setGistResult('当前没有数据可备份', false);
    return;
  }
  const repo = (state.settings.gistId || '').trim() || BACKUP_REPO_DEFAULT;
  setGistResult('正在准备备份…', null);

  buildBackup().then(backup => {
    const content = JSON.stringify(backup, null, 2);
    let encoded;
    try {
      encoded = utf8ToBase64(content);
    } catch (e) {
      setGistResult('备份内容编码失败', false);
      return;
    }
    setGistResult('正在上传…', null);

    const apiPath = '/repos/' + BACKUP_REPO_OWNER + '/' + repo + '/contents/' + BACKUP_FILE_PATH;

    return ghRequest('GET', apiPath, token)
      .then((file) => ghRequest('PUT', apiPath, token, {
        message: '备份 ' + new Date().toISOString(),
        content: encoded,
        sha: file.sha,
      }))
      .catch((err) => {
        if (err && err.status === 404) {
          return ghRequest('PUT', apiPath, token, {
            message: '备份 ' + new Date().toISOString(),
            content: encoded,
          });
        }
        throw err;
      })
      .then(() => {
        state.settings.gistId = repo;
        saveSettings();
        updateGistHint();
        setGistResult(
          '上传成功：' + state.records.length + ' 条记录、' + state.categories.length + ' 个分类'
          + (state.themes.length ? '、' + state.themes.length + ' 个主题' : '')
          + '\n仓库：' + BACKUP_REPO_OWNER + '/' + repo,
          true
        );
        showToast('已同步备份到 GitHub', 'ok');
      });
  }).catch((e) => {
    setGistResult('上传失败：' + e.message, false);
    showToast('上传失败：' + e.message, 'err');
  });
}

export function handleGistDownload(hooks = {}) {
  gistSaveSettings();
  const token = (state.settings.gistToken || '').trim();
  if (!token) { setGistResult('请先填入 GitHub Token', false); return; }
  const repo = (state.settings.gistId || '').trim() || BACKUP_REPO_DEFAULT;
  const mode = state.settings.restoreMode || 'merge';
  setGistResult('正在下载…（' + (mode === 'overwrite' ? '全部覆盖' : '智能合并') + '）', null);

  const apiPath = '/repos/' + BACKUP_REPO_OWNER + '/' + repo + '/contents/' + BACKUP_FILE_PATH;

  ghRequest('GET', apiPath, token)
    .then(async (file) => {
      let content;
      if (file && file.content && String(file.content).trim()) {
        try {
          content = base64ToUtf8(file.content);
        } catch (e) {
          throw new Error('备份内容解码失败');
        }
      } else if (file && file.sha) {
        const blob = await ghRequest('GET', '/repos/' + BACKUP_REPO_OWNER + '/' + repo + '/git/blobs/' + file.sha, token);
        const b64 = String((blob && blob.content) || '').trim();
        if (!b64) throw new Error('仓库里没找到备份文件');
        try {
          content = base64ToUtf8(b64);
        } catch (e) {
          throw new Error('备份内容解码失败');
        }
      } else {
        throw new Error('仓库里没找到备份文件');
      }

      let raw;
      try { raw = JSON.parse(content); } catch (err) { throw new Error('备份内容不是有效 JSON'); }
      const bk = extractBackup(raw);
      if (!bk) throw new Error('备份格式不对');

      const res = await applyBackup(bk, mode, hooks);
      if (hooks.onRestored) hooks.onRestored();
      setGistResult('恢复完成：' + summarizeBackup(res).replace(/^✓ /, ''), true);
      showToast('已从 GitHub 恢复备份', 'ok');
    })
    .catch((e) => {
      setGistResult('恢复失败：' + e.message, false);
      showToast('恢复失败：' + e.message, 'err');
    });
}
