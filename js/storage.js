// 本地存储封装：localStorage + IndexedDB 连接复用 + 封面与自定义字体管理

import {
  STORAGE_KEY,
  THEMES_KEY,
  SETTINGS_KEY,
  CATEGORIES_KEY,
  FONT_DB_NAME,
  FONT_STORE,
  FONT_ITEM_KEY,
  COVER_DB_NAME,
  COVER_STORE,
  DEFAULT_APP_FONT,
  DEFAULT_SETTINGS,
  COLOR_THEMES,
  state,
  makeId,
  splitTags,
  clampFs,
} from './state.js';
import { showToast } from './ui.js';

// ---------- IndexedDB（单例连接复用） ----------

const dbCache = new Map();

export function idbOpen(dbName, storeName) {
  const key = dbName + '::' + storeName;
  if (dbCache.has(key)) return dbCache.get(key);

  const promise = new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      dbCache.delete(key);
      reject(new Error('no indexedDB'));
      return;
    }
    const req = indexedDB.open(dbName, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(storeName)) {
        db.createObjectStore(storeName);
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onclose = () => dbCache.delete(key);
      db.onversionchange = () => {
        db.close();
        dbCache.delete(key);
      };
      resolve(db);
    };
    req.onerror = () => {
      dbCache.delete(key);
      reject(req.error);
    };
  });

  dbCache.set(key, promise);
  return promise;
}

export function idbPut(dbName, storeName, key, val) {
  return idbOpen(dbName, storeName).then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(val, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  }));
}

export function idbGet(dbName, storeName, key) {
  return idbOpen(dbName, storeName).then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const r = tx.objectStore(storeName).get(key);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  }));
}

export function idbDelete(dbName, storeName, key) {
  return idbOpen(dbName, storeName).then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  }));
}

// ---------- Records / Themes / Categories / Settings ----------

export function loadRecords() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    state.records = raw ? JSON.parse(raw) : [];
  } catch (e) {
    state.records = [];
  }
  if (!Array.isArray(state.records)) state.records = [];
  state.records.forEach(r => {
    if (typeof r.readingHours === 'undefined') r.readingHours = null;
    if (typeof r.wordCount === 'undefined') r.wordCount = null;
    if (typeof r.category === 'undefined') r.category = '';
    if (typeof r.wishDate === 'undefined') r.wishDate = '';
  });
}

export function saveRecords() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.records));
  } catch (e) {
    showToast('保存失败：存储空间不足或浏览器受限', 'err');
  }
}

export function loadThemes() {
  try {
    state.themes = JSON.parse(localStorage.getItem(THEMES_KEY) || '[]');
  } catch (e) {
    state.themes = [];
  }
  if (!Array.isArray(state.themes)) state.themes = [];
}

export function saveThemes() {
  try {
    localStorage.setItem(THEMES_KEY, JSON.stringify(state.themes));
  } catch (e) {
    showToast('主题保存失败：本地存储空间不足', 'err');
  }
}

export function getTheme(id) {
  return state.themes.find(t => t.id === id);
}

export function loadCategories() {
  try {
    state.categories = JSON.parse(localStorage.getItem(CATEGORIES_KEY) || '[]');
  } catch (e) {
    state.categories = [];
  }
  if (!Array.isArray(state.categories)) state.categories = [];
  state.categories = state.categories
    .filter(c => typeof c === 'string' && c.trim())
    .map(c => c.trim());
}

export function saveCategories() {
  try {
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(state.categories));
  } catch (e) {}
}

export function migrateLegacyCategories() {
  if (!state.categories.length) return false;
  let changed = false;
  state.records.forEach(r => {
    if (r.category) return;
    const tags = splitTags(r.genre);
    const hit = tags.filter(t => state.categories.indexOf(t) >= 0);
    if (hit.length) {
      r.category = hit[0];
      changed = true;
    }
  });
  if (changed) saveRecords();
  return changed;
}

export function applyColorTheme(themeId) {
  const t = COLOR_THEMES[themeId] || COLOR_THEMES.forest;
  Object.keys(t).forEach(k => document.documentElement.style.setProperty('--' + k, t[k]));
  document.documentElement.style.setProperty('--green', t.green);
  document.documentElement.style.setProperty('--green-soft', t['green-soft']);
  document.querySelectorAll('#color-theme-row .color-swatch').forEach(b => {
    b.classList.toggle('active', b.dataset.colorTheme === (themeId || 'forest'));
  });
  const mt = document.querySelector('meta[name="theme-color"]');
  if (mt) mt.setAttribute('content', t.accent);
}

export function applyFontScale() {
  const fs = clampFs(state.settings.fontScale);
  state.settings.fontScale = fs;
  document.documentElement.style.setProperty('--fs', fs);
  document.querySelectorAll('#font-size-row .color-swatch').forEach(b => {
    b.classList.toggle('active', Math.abs(Number(b.dataset.fontSize) - fs) < 0.001);
  });
  const inp = document.getElementById('fs-custom-input');
  if (inp && document.activeElement !== inp) inp.value = fs;
}

export function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
    if (s && typeof s === 'object') {
      state.settings = Object.assign({ ...DEFAULT_SETTINGS }, s);
    }
  } catch (e) {}
  applyRestoredSettingsUI(true);
}

export function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
  } catch (e) {}
}

export function applyRestoredSettingsUI(includeLocalInputs = false) {
  const s = state.settings;
  document.documentElement.style.setProperty('--cover-width', s.coverWidth + 'px');
  document.documentElement.style.setProperty('--cover-gap', s.coverGap + 'px');
  document.documentElement.style.setProperty('--cover-radius', s.coverRadius + 'px');

  const wEl = document.getElementById('set-cover-width');
  const gEl = document.getElementById('set-cover-gap');
  const rEl = document.getElementById('set-cover-radius');
  if (wEl) wEl.value = s.coverWidth;
  if (gEl) gEl.value = s.coverGap;
  if (rEl) rEl.value = s.coverRadius;

  const dEl = document.getElementById('set-duration-format');
  if (dEl) dEl.value = s.durationFormat;

  const tEl = document.getElementById('set-time-style');
  if (tEl) tEl.value = s.timeStyle || 'marker';
  document.documentElement.dataset.timeStyle = s.timeStyle || 'marker';

  const stEl = document.getElementById('set-show-time');
  if (stEl) stEl.value = s.showTime || '1';

  if (includeLocalInputs) {
    const gToken = document.getElementById('gist-token');
    const gId = document.getElementById('gist-id');
    if (gToken) gToken.value = s.gistToken || '';
    if (gId) gId.value = s.gistId || '';
  }

  applyColorTheme(s.colorTheme);
  applyFontScale();
}

// ---------- 封面管理 ----------

export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = () => reject(fr.error);
    fr.readAsDataURL(blob);
  });
}

export function dataUrlToBlob(dataUrl) {
  const parts = String(dataUrl).split(',');
  const mime = (parts[0].match(/:(.*?);/) || [])[1] || 'image/png';
  const bin = atob(parts[1]);
  const len = bin.length;
  const arr = new Uint8Array(len);
  for (let i = 0; i < len; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

export function coverId() {
  return 'cov_' + makeId();
}

export function coverUrlOf(c) {
  if (!c) return '';
  if (typeof c === 'string' && c.startsWith('data:')) return c;
  return state.coverUrls[c] || '';
}

export function removeCover(id) {
  if (state.coverUrls[id]) {
    try { URL.revokeObjectURL(state.coverUrls[id]); } catch (e) {}
    delete state.coverUrls[id];
  }
  idbDelete(COVER_DB_NAME, COVER_STORE, id).catch(() => {});
}

export async function migrateThemeCovers() {
  let changed = false;
  for (const t of state.themes) {
    if (!Array.isArray(t.covers) || t.covers.length === 0) continue;
    const newCovers = [];
    for (const c of t.covers) {
      if (typeof c === 'string' && c.startsWith('data:')) {
        try {
          const blob = dataUrlToBlob(c);
          const id = coverId();
          await idbPut(COVER_DB_NAME, COVER_STORE, id, blob);
          state.coverUrls[id] = URL.createObjectURL(blob);
          newCovers.push(id);
          changed = true;
        } catch (e) {
          newCovers.push(c);
        }
      } else if (c) {
        newCovers.push(c);
      }
    }
    t.covers = newCovers;
  }
  if (changed) saveThemes();
}

export async function loadAllCovers() {
  for (const t of state.themes) {
    for (const c of (t.covers || [])) {
      if (typeof c !== 'string' || c.startsWith('data:') || state.coverUrls[c]) continue;
      try {
        const blob = await idbGet(COVER_DB_NAME, COVER_STORE, c);
        if (blob) state.coverUrls[c] = URL.createObjectURL(blob);
      } catch (e) {}
    }
  }
}

export async function importThemeCovers(theme) {
  if (!theme || !Array.isArray(theme.covers)) return;
  const newCovers = [];
  for (const c of theme.covers) {
    if (typeof c === 'string' && c.startsWith('data:')) {
      try {
        const blob = dataUrlToBlob(c);
        const id = coverId();
        await idbPut(COVER_DB_NAME, COVER_STORE, id, blob);
        state.coverUrls[id] = URL.createObjectURL(blob);
        newCovers.push(id);
      } catch (e) {
        newCovers.push(c);
      }
    } else if (c) {
      newCovers.push(c);
    }
  }
  theme.covers = newCovers;
}

function toDataUrlFallback(src) {
  if (typeof src === 'string' && src.startsWith('data:')) return Promise.resolve(src);
  return fetch(src).then(r => r.blob()).then(blobToDataUrl).catch(() => src);
}

export function compressImageSource(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const iw = img.naturalWidth || 0;
        const ih = img.naturalHeight || 0;
        if (!iw || !ih) { toDataUrlFallback(url).then(resolve); return; }
        const MAX_W = 600;
        let w = iw, h = ih;
        if (w > MAX_W) { h = Math.max(1, Math.round(h * MAX_W / w)); w = MAX_W; }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);

        const hasAlpha = (() => {
          try {
            const d = ctx.getImageData(0, 0, w, h).data;
            const step = Math.max(1, Math.floor(d.length / 4 / 4000));
            for (let i = 3; i < d.length; i += 4 * step) {
              if (d[i] < 255) return true;
            }
          } catch (e) {}
          return false;
        })();

        if (hasAlpha) {
          const webpOk = (canvas.toDataURL('image/webp').indexOf('data:image/webp') === 0);
          if (webpOk) {
            canvas.toBlob(b => blobToDataUrl(b || new Blob([], { type: 'image/webp' })).then(resolve), 'image/webp', 0.85);
          } else {
            canvas.toBlob(b => blobToDataUrl(b || new Blob([], { type: 'image/png' })).then(resolve), 'image/png');
          }
          return;
        }

        const encode = (q) => new Promise(r => canvas.toBlob(b => r(b || new Blob([], { type: 'image/jpeg' })), 'image/jpeg', q));
        let q = 0.9;
        encode(q).then(blob => {
          const next = (b) => {
            if (b && b.size > 300 * 1024 && q > 0.4) {
              q -= 0.1;
              encode(q).then(next);
              return;
            }
            blobToDataUrl(b).then(resolve);
          };
          next(blob);
        });
      } catch (e) {
        toDataUrlFallback(url).then(resolve);
      }
    };
    img.onerror = () => { toDataUrlFallback(url).then(resolve); };
    img.src = url;
  });
}

// ---------- 自定义字体管理 ----------

let currentFontUrl = '';

function fontFormat(name) {
  const n = String(name || '').toLowerCase();
  if (n.endsWith('.woff2')) return 'woff2';
  if (n.endsWith('.woff')) return 'woff';
  if (n.endsWith('.otf')) return 'opentype';
  return 'truetype';
}

export function applyCustomFontUrl(url, fileName) {
  if (!url) { clearCustomFont(); return; }
  if (currentFontUrl && currentFontUrl !== url) {
    try { URL.revokeObjectURL(currentFontUrl); } catch (e) {}
  }
  currentFontUrl = url;
  let styleEl = document.getElementById('custom-font-style');
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'custom-font-style';
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = `@font-face { font-family: 'CustomBookFont'; src: url('${url}') format('${fontFormat(fileName)}'); font-weight: normal; font-style: normal; font-display: swap; }`;
  document.documentElement.style.setProperty('--app-font', `'CustomBookFont', ${DEFAULT_APP_FONT}`);
  const st = document.getElementById('font-status');
  if (st) st.textContent = '已加载：' + (fileName || '自定义字体');
  const rm = document.getElementById('btn-font-remove');
  if (rm) rm.style.display = 'block';
}

export function clearCustomFont() {
  const styleEl = document.getElementById('custom-font-style');
  if (styleEl) styleEl.textContent = '';
  document.documentElement.style.setProperty('--app-font', DEFAULT_APP_FONT);
  const st = document.getElementById('font-status');
  if (st) st.textContent = '未加载自定义字体';
  const rm = document.getElementById('btn-font-remove');
  if (rm) rm.style.display = 'none';
  if (currentFontUrl) {
    try { URL.revokeObjectURL(currentFontUrl); } catch (e) {}
    currentFontUrl = '';
  }
}

export function handleFontFile(file) {
  if (!file) return;
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!['ttf', 'otf', 'woff', 'woff2'].includes(ext)) {
    showToast('请选择 .ttf / .otf / .woff / .woff2 字体文件', 'err');
    return;
  }
  const url = URL.createObjectURL(file);
  applyCustomFontUrl(url, file.name);
  idbPut(FONT_DB_NAME, FONT_STORE, FONT_ITEM_KEY, { blob: file, name: file.name })
    .then(() => showToast('自定义字体已保存', 'ok'))
    .catch(() => showToast('字体保存失败，刷新后可能需要重新选择', 'err'));
}

export function loadCustomFontFromStorage() {
  return idbGet(FONT_DB_NAME, FONT_STORE, FONT_ITEM_KEY).then((obj) => {
    if (!obj || !obj.blob) return;
    const url = URL.createObjectURL(obj.blob);
    applyCustomFontUrl(url, obj.name);
  }).catch(() => {});
}
