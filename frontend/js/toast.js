// Simple toast notifications
const CONTAINER_ID = 'toast-container-blendview';

function ensureContainer(){
  let c = document.getElementById(CONTAINER_ID);
  if (!c){
    // Create accessible container if missing
    c = document.createElement('div'); c.id = CONTAINER_ID; c.className = 'toast-container'; c.setAttribute('aria-live','polite'); c.setAttribute('aria-atomic','true'); document.body.appendChild(c);
  }
  return c;
}

export function toast(message, opts={}){
  const { type='info', timeout=3200 } = opts;
  const c = ensureContainer();
  const el = document.createElement('div'); el.className = 'toast ' + type;
  el.innerHTML = `<div class="toast-body">${escapeHtml(message)}</div><button class="toast-close" aria-label="Закрыть">✕</button>`;
  c.appendChild(el);
  // animate in
  requestAnimationFrame(()=> el.classList.add('show'));
  const timer = setTimeout(()=> dismiss(), timeout);
  function dismiss(){ if (!el) return; el.classList.remove('show'); el.addEventListener('transitionend', ()=> el.remove(), { once: true }); clearTimeout(timer); }
  el.querySelector('.toast-close').addEventListener('click', dismiss);
  return { dismiss };
}

export function success(message, opts={}){ return toast(message, {...opts, type: 'success'}); }
export function error(message, opts={}){ return toast(message, {...opts, type: 'error'}); }

// New helper as requested: unified API
export function showNotification(message, type='info', timeout=3200, opts={}){
  // opts: { persist: boolean, notifType: string }
  const { persist=false, notifType=null } = opts || {};
  // show UI toast
  if (type === 'success') {
    const t = success(message, { timeout });
    if (persist){ import('./notifications.js').then(n=>n.addNotification(notifType || 'system', message)).catch(()=>{}); }
    return t;
  }
  if (type === 'error'){
    const t = error(message, { timeout });
    if (persist){ import('./notifications.js').then(n=>n.addNotification(notifType || 'system', message)).catch(()=>{}); }
    return t;
  }
  const t = toast(message, { type:'info', timeout });
  if (persist){ import('./notifications.js').then(n=>n.addNotification(notifType || 'system', message)).catch(()=>{}); }
  return t;
}

function escapeHtml(s){ return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); }

// Auto export as default to simplify imports
export default { toast, success, error, showNotification }; 
