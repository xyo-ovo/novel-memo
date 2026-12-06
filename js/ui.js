// 统一的毛玻璃 Toast 提示与确认弹层（替代原生 alert / confirm）

let confirmResolver = null;

export function showToast(message, type = 'info', duration = 2400) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const el = document.createElement('div');
  el.className = 'toast' + (type === 'ok' ? ' toast-ok' : type === 'err' ? ' toast-err' : '');
  el.textContent = message;
  container.appendChild(el);

  requestAnimationFrame(() => el.classList.add('show'));

  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 240);
  }, duration);
}

export function showConfirm({
  title = '确认操作',
  message = '',
  confirmText = '确定',
  cancelText = '取消',
  danger = false,
} = {}) {
  const overlay = document.getElementById('overlay-confirm');
  const titleEl = document.getElementById('confirm-title');
  const msgEl = document.getElementById('confirm-msg');
  const okBtn = document.getElementById('confirm-ok');
  const cancelBtn = document.getElementById('confirm-cancel');

  if (!overlay || !okBtn || !cancelBtn) {
    return Promise.resolve(false);
  }

  // 如果已有未结束的弹层，先收掉
  if (confirmResolver) {
    confirmResolver(false);
    confirmResolver = null;
  }

  titleEl.textContent = title;
  msgEl.textContent = message;
  okBtn.textContent = confirmText;
  cancelBtn.textContent = cancelText;
  okBtn.classList.toggle('danger', !!danger);
  overlay.classList.add('show');

  return new Promise((resolve) => {
    confirmResolver = resolve;
  });
}

export function initConfirmDialog() {
  const overlay = document.getElementById('overlay-confirm');
  const okBtn = document.getElementById('confirm-ok');
  const cancelBtn = document.getElementById('confirm-cancel');
  if (!overlay || !okBtn || !cancelBtn) return;

  const finish = (val) => {
    overlay.classList.remove('show');
    if (confirmResolver) {
      const fn = confirmResolver;
      confirmResolver = null;
      fn(val);
    }
  };

  okBtn.addEventListener('click', () => finish(true));
  cancelBtn.addEventListener('click', () => finish(false));
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) finish(false);
  });
}
