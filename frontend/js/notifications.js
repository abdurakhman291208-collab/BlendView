// notifications.js — премиальная система уведомлений (с синхронизацией с бэкендом)
// Чистый JS, без библиотек

// Состояние
let notifications = [];
let hasUnread = false;
let popover = null;

const TYPES = {
  login: { icon: '✅', label: 'Вход', color: '#7EE787' },
  cart_add: { icon: '🛒', label: 'Добавлено в корзину', color: '#FFD580' },
  cart_remove: { icon: '❌', label: 'Удалено из корзины', color: '#FF8A8A' },
  download: { icon: '⬇️', label: 'Загрузка', color: '#9AD0FF' },
  favorite: { icon: '⭐', label: 'В избранное', color: '#FFD580' },
  system: { icon: '📣', label: 'Система', color: '#C9B3FF' },
};

// Helper: humanize time
function timeAgo(iso){
  if (!iso) return '';
  try{
    const d = new Date(iso);
    const s = Math.floor((Date.now() - d.getTime()) / 1000);
    if (s < 5) return 'только что';
    if (s < 60) return `${s} сек назад`;
    const m = Math.floor(s/60);
    if (m < 60) return `${m} мин назад`;
    const h = Math.floor(m/60);
    if (h < 24) return `${h} ч назад`;
    const dd = Math.floor(h/24);
    return `${dd} д назад`;
  }catch(e){ return '' }
}

function getCSRFToken(){
  const name = 'csrftoken=';
  const cookies = document.cookie.split(';').map(s => s.trim());
  for (const c of cookies) if (c.startsWith(name)) return decodeURIComponent(c.slice(name.length));
  const meta = document.querySelector('meta[name="csrf-token"], meta[name="csrfmiddlewaretoken"]');
  return meta ? meta.getAttribute('content') : '';
}

// Fetch latest notifications from backend, fallback to Store
export async function fetchNotifications(){
  try{
    const r = await fetch('/api/notifications/', { credentials: 'same-origin' });
    if (r.ok){
      const data = await r.json();
      // expected: array of { id, type, message/title, created_at, read }
      notifications = (Array.isArray(data) ? data : []).map(n => ({ id: n.id || ('n-'+Math.random().toString(36).slice(2,9)), type: n.type || 'system', title: n.message || n.title || '', message: n.message || n.title || '', created_at: n.created_at || new Date().toISOString(), read: !!n.read }));
      // persist into local Store for offline and UI
      try{ const Store = await import('./store.js'); Store.importNotifications(notifications); }catch(e){}
      hasUnread = notifications.some(n=>!n.read);
      updateNotificationIcon();
      return notifications;
    }
  }catch(e){ console.warn('Failed to fetch notifications from backend', e); }
  // fallback: load from local store
  try{ const Store = (await import('./store.js')).default; notifications = Store.getNotifications() || []; hasUnread = notifications.some(n => !n.read); updateNotificationIcon(); return notifications; }catch(e){ console.warn('Notifications load failed', e); notifications = []; updateNotificationIcon(); return notifications }
}

// Add a new notification locally and to backend
export async function addNotification(type, text, opts={ persist: true }){
  const id = opts.id || ('n-' + Math.random().toString(36).slice(2,9));
  const entry = { id, type, title: text, message: text, created_at: new Date().toISOString(), read: false };
  // immediate UI
  notifications.unshift(entry);
  try{ const Store = await import('./store.js'); Store.importNotifications(notifications); }catch(e){}
  updateNotificationIcon();
  // notify header to refresh notification badge
  window.dispatchEvent(new Event('notification-created'));

  if (opts && opts.persist){
    try{
      const token = getCSRFToken();
      const r = await fetch('/api/notifications/', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type':'application/json', 'X-CSRFToken': token }, body: JSON.stringify({ type, message: text }) });
      if (r.ok){ const srv = await r.json(); // replace temporary entry with server id/details
        const idx = notifications.findIndex(x => x.id === id);
        if (idx !== -1){ notifications[idx] = { id: srv.id, type: srv.type || type, title: srv.message || srv.title || text, message: srv.message || srv.title || text, created_at: srv.created_at || notifications[idx].created_at, read: !!srv.read };
          try{ const Store = await import('./store.js'); Store.importNotifications(notifications); }catch(e){}
          updateNotificationIcon();
        }
      }
    }catch(e){ console.warn('Failed to post notification to backend', e); }
  }
}

// Create and persist notification from other modules (show toast + persist)
export async function createNotification(type, message){
  // display toast (non-blocking)
  try{ const t = await import('./toast.js'); const toastType = type === 'cart_add' || type === 'cart_remove' ? 'success' : 'info'; t.showNotification(message, toastType, 3000); }catch(e){}
  // persist and sync
  await addNotification(type, message, { persist: true });
  // notify header
  window.dispatchEvent(new Event('notification-created'));
}

function cryptoRandomId(){ return 'n-' + Math.random().toString(36).slice(2,10); }

// Render popover (loads latest notifications first)
async function renderPopover(anchor){
  // ensure up-to-date list
  await fetchNotifications();

  if (popover){ popover.remove(); popover = null; return }
  popover = document.createElement('div'); popover.className = 'notif-popover';
  popover.setAttribute('role','dialog'); popover.setAttribute('aria-label','Уведомления');

  // Header
  const hdr = document.createElement('div'); hdr.className = 'notif-popover-header'; hdr.innerHTML = `<div class="title">Уведомления</div><button id="notif-clear" class="btn ghost small">Очистить</button>`;
  popover.appendChild(hdr);

  // Body
  const body = document.createElement('div'); body.className = 'notif-list';
  if (!notifications.length){
    const empty = document.createElement('div'); empty.className = 'notif-empty muted'; empty.textContent = 'Нет новых уведомлений'; body.appendChild(empty);
  } else {
    notifications.slice(0, 50).forEach(n => {
      const it = document.createElement('div'); it.className = 'notif-item' + (n.read ? '' : ' unread');
      it.dataset.id = n.id;
      const t = TYPES[n.type] || TYPES.system;
      it.innerHTML = `
        <div class="type" style="background:${t.color};">${t.icon}</div>
        <div class="body"><div class="msg">${escapeHtml(n.title || '')}</div><div class="muted small time">${timeAgo(n.created_at)}</div></div>
      `;
      it.addEventListener('click', ()=> markAsRead(n.id, it));
      body.appendChild(it);
    });
  }
  popover.appendChild(body);

  const f = document.createElement('div'); f.className = 'notif-footer'; f.innerHTML = ``; popover.appendChild(f);

  document.body.appendChild(popover);

  // Position
  const rect = anchor.getBoundingClientRect();
  const right = window.innerWidth - rect.right; popover.style.top = (rect.bottom + 10) + 'px'; popover.style.right = (right) + 'px';

  requestAnimationFrame(()=>{ popover.classList.add('open') });

  // Close on outside — defer to next microtask to avoid immediate closure
  Promise.resolve().then(()=>{
    function onDoc(e){ if (!popover.contains(e.target) && e.target !== anchor){ popover.remove(); popover = null; document.removeEventListener('click', onDoc) } }
    document.addEventListener('click', onDoc);
    window.addEventListener('keydown', function onEsc(ev){ if (ev.key === 'Escape'){ if (popover){ popover.remove(); popover=null } window.removeEventListener('keydown', onEsc) } });
  });

  document.getElementById('notif-clear')?.addEventListener('click', async ()=>{
    try{
      const token = getCSRFToken();
      const r = await fetch('/api/notifications/clear/', { method: 'POST', credentials: 'same-origin', headers: token ? { 'X-CSRFToken': token } : {} });
      if (r.ok){
        // Let header.js re-fetch and update badges/panels
        window.dispatchEvent(new Event('notification-created'));
        // close the popover UI (do not manually clear the list)
        if (popover){ popover.remove(); popover = null }
      } else {
        // show an error toast
        try{ const t = await import('./toast.js'); t.error('Не удалось очистить уведомления'); }catch(e){}
      }
    }catch(e){ try{ const t = await import('./toast.js'); t.error('Сетевая ошибка'); }catch(e){} }
  });
}

// Mark single notification as read (UI + store + backend)
async function markAsRead(id, node){
  const idx = notifications.findIndex(x=>x.id === id);
  if (idx !== -1){ notifications[idx].read = true }
  if (node) node.classList.remove('unread');
  hasUnread = notifications.some(n => !n.read);
  updateNotificationIcon();
  try{
    const { markNotificationRead } = await import('./store.js'); markNotificationRead(id);
    // notify backend
    const token = getCSRFToken();
    try{ const r = await fetch(`/api/notifications/${id}/read/`, { method: 'POST', credentials: 'same-origin', headers: { 'X-CSRFToken': token } }); if (r.ok){ /* notify header */ window.dispatchEvent(new Event('notification-created')); } }catch(e){}
  }catch(e){ /* ignore */ }
}

// Mark all read
async function markAllRead(){
  notifications.forEach(n=>n.read = true); hasUnread = false; updateNotificationIcon();
  try{ const s = await import('./store.js'); s.markAllRead(); }catch(e){}
  // notify backend per notification
  const token = getCSRFToken();
  notifications.forEach(async n=>{ try{ await fetch(`/api/notifications/${n.id}/read/`, { method: 'POST', credentials: 'same-origin', headers: { 'X-CSRFToken': token } }); }catch(e){} });
  // notify header to refresh notification badge
  window.dispatchEvent(new Event('notification-created'));
}

// Clear notifications
function clearNotifications(){
  notifications = []; hasUnread = false; updateNotificationIcon(); import('./store.js').then(m=>m.clearNotifications()).catch(()=>{});
}

// Update icon / badge (supports both notif-count and notifications-count)
function updateNotificationIcon(){
  // header.js is the single source of truth for header badges — inform it via event
  window.dispatchEvent(new Event('notification-created'));
  // keep local popover visual handling to a minimum (popover rendering reads notifications[]) if needed
}

// Escape HTML
function escapeHtml(s){ return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;') }

// Initialize: wire button, start polling
import Store from './store.js';

export function installNotifications(){
  const btn = document.getElementById('notifications-btn'); if (!btn) return;
  btn.addEventListener('click', (e)=>{ e.preventDefault(); if (popover) { popover.remove(); popover = null } else renderPopover(btn) });
  // initial load from backend
  fetchNotifications();
}

// Render notifications for the site drawer (called by main.js)
export async function renderInDrawer(d){
  try{
    await fetchNotifications();
    const content = document.createElement('div'); content.innerHTML = '<h3>Уведомления</h3>';
    if (!notifications.length){ content.insertAdjacentHTML('beforeend', '<div class="empty"><h4>Нет уведомлений</h4></div>'); d.querySelector('.drawer-content').replaceWith(content); return }
    const list = document.createElement('div'); list.className = 'notif-list';
    notifications.slice(0,50).forEach(n=>{
      const it = document.createElement('div'); it.className = 'notif-item' + (n.read ? '' : ' unread'); it.dataset.id = n.id;
      const t = TYPES[n.type] || TYPES.system;
      it.innerHTML = `
        <div class="type" style="background:${t.color};">${t.icon}</div>
        <div class="body"><div class="msg">${escapeHtml(n.title || '')}</div><div class="muted small time">${timeAgo(n.created_at)}</div></div>
      `;
      it.addEventListener('click', async ()=>{ await markAsRead(n.id, it); updateNotificationIcon(); });
      list.appendChild(it);
    });
    content.appendChild(list);
    d.querySelector('.drawer-content').replaceWith(content);
  }catch(e){ d.querySelector('.drawer-content').innerHTML = '<div class="muted">Ошибка уведомлений</div>' }
}

// Auto install on DOM
document.addEventListener('DOMContentLoaded', ()=>{ installNotifications() });

// Expose API
window.Notifications = { fetchNotifications, addNotification, createNotification, clearNotifications, markAsRead, renderInDrawer };
