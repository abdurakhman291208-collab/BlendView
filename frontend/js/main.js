// Main UI functions: drawer + header counts + notifications

async function fetchJSON(url, opts){
  const r = await fetch(url, opts);
  if (!r.ok) throw r;
  return r.json();
}

import Store, { updateBellGlow } from './store.js';

export async function updateHeaderCounts(){
  // Delegate to header.js via events — header.js will fetch and update badges
  window.dispatchEvent(new Event('cart-updated'));
  window.dispatchEvent(new Event('notification-created'));
}

function createDrawer(){
  let d = document.getElementById('ui-drawer');
  if (d) return d;
  d = document.createElement('div'); d.id = 'ui-drawer'; d.className = 'drawer';
  document.body.appendChild(d);
  // close on Esc
  window.addEventListener('keydown', (e)=>{ if (e.key === 'Escape') closeDrawer() });
  return d;
}

// GLOBAL POLYFILL: prevent blocking native alert() from breaking UX; route to our toast system
(function overrideNativeAlert(){
  try{
    if (typeof window !== 'undefined' && window.alert){
      const nativeAlert = window.alert.bind(window);
      window.alert = (msg)=>{
        try{ import('./toast.js').then(mod=>mod.showNotification(String(msg), 'info')).catch(()=>nativeAlert(String(msg))); }
        catch(e){ nativeAlert(String(msg)); }
      };
    }
  }catch(e){ /* ignore */ }
})();

// simple soft confirm modal (returns Promise<boolean>)
export function confirmModal(message){
  return new Promise(resolve=>{
    const modal = document.createElement('div'); modal.className = 'soft-modal';
    modal.innerHTML = `
      <div class="soft-modal-backdrop"></div>
      <div class="soft-modal-card">
        <div class="soft-modal-body"><p>${message}</p></div>
        <div class="soft-modal-actions"><button class="btn ghost" id="cancel">Отмена</button> <button class="btn" id="confirm">Подтвердить</button></div>
      </div>
    `;
    document.body.appendChild(modal);
    // event handlers
    modal.querySelector('#cancel').addEventListener('click', ()=>{ modal.remove(); resolve(false) });
    modal.querySelector('#confirm').addEventListener('click', ()=>{ modal.remove(); resolve(true) });
    modal.querySelector('.soft-modal-backdrop').addEventListener('click', ()=>{ modal.remove(); resolve(false) });
  });
}

export function openDrawer(type){
  const d = createDrawer();
  d.innerHTML = '<div class="drawer-content">Загрузка...</div>';
  d.classList.add('open');
  if (type === 'cart') renderCartInDrawer(d);
  else if (type === 'notifications') renderNotificationsInDrawer(d);
}

export function closeDrawer(){
  const d = document.getElementById('ui-drawer');
  if (!d) return; d.classList.remove('open');
  // clear content after CSS transition finishes
  function onEnd(){ d.innerHTML = ''; d.removeEventListener('transitionend', onEnd); }
  d.addEventListener('transitionend', onEnd);
}

async function renderCartInDrawer(d){
  try{
    // fetch cart from server
    const r = await fetch('/api/cart/', { credentials: 'same-origin' });
    if (!r.ok){
      if (r.status === 401){ const content = document.createElement('div'); content.innerHTML = `<h3>Корзина</h3><div class="empty"><h4>Пусто</h4><p class="muted">Войдите в аккаунт, чтобы использовать корзину</p></div>`; d.querySelector('.drawer-content').replaceWith(content); return }
      throw r;
    }
    const items = await r.json();

    const content = document.createElement('div');
    content.innerHTML = `<h3>Корзина</h3>`;
    if (!items.length){ content.insertAdjacentHTML('beforeend', '<div class="empty"><h4>Пусто</h4><p>Добавьте ассеты в корзину</p></div>'); d.querySelector('.drawer-content').replaceWith(content); return }

    const list = document.createElement('div'); list.className = 'cart-list';
    items.forEach(it=>{
      const asset = it.asset || {};
      const el = document.createElement('div'); el.className = 'cart-item'; el.dataset.id = it.id;
      el.innerHTML = `
        <img src="${asset.preview_image || '/assets/logo.svg'}" alt="${asset.title || ''}" />
        <div class="cart-meta">
          <div class="cart-title">${asset.title || ''}</div>
          <div class="muted small">${asset.category ? asset.category.name || '' : ''}</div>
        </div>
        <div class="cart-actions">
          <button class="btn ghost remove">Удалить</button>
        </div>
      `;
      list.appendChild(el);
    });
    content.appendChild(list);
    const footer = document.createElement('div'); footer.className = 'drawer-footer'; footer.innerHTML = `<div>${items.length} ${items.length===1 ? 'ассет' : 'ассетов'}</div><div><button id="download-cart" class="btn">Скачать</button> <button id="clear-cart" class="btn ghost">Очистить</button></div>`;
    content.appendChild(footer);
    d.querySelector('.drawer-content').replaceWith(content);

    // remove handler via server
    content.querySelectorAll('.remove').forEach(btn=>btn.addEventListener('click', async (e)=>{
      const id = e.target.closest('.cart-item').dataset.id;
      const token = (function(){ const name = 'csrftoken='; const cookies = document.cookie.split(';').map(s=>s.trim()); for (const c of cookies) if (c.startsWith(name)) return decodeURIComponent(c.slice(name.length)); const meta = document.querySelector('meta[name="csrf-token"], meta[name="csrfmiddlewaretoken"]'); return meta ? meta.getAttribute('content') : ''; })();
      try{
        const rr = await fetch(`/api/cart/${id}/`, { method: 'DELETE', credentials: 'same-origin', headers: token ? { 'X-CSRFToken': token } : {} });
        if (rr.ok){
          window.dispatchEvent(new Event('cart-updated'));
          window.dispatchEvent(new Event('notification-created'));
          renderCartInDrawer(d);
        }
      }catch(e){ console.error(e); }
    }));

    document.getElementById('download-cart').addEventListener('click', async ()=>{
      // Record downloads on server for each asset in the drawer
      const token = (function(){ const name = 'csrftoken='; const cookies = document.cookie.split(';').map(s=>s.trim()); for (const c of cookies) if (c.startsWith(name)) return decodeURIComponent(c.slice(name.length)); const meta = document.querySelector('meta[name="csrf-token"], meta[name="csrfmiddlewaretoken"]'); return meta ? meta.getAttribute('content') : ''; })();
      try{ const t = await import('./toast.js'); t.success('Загрузка началась'); }catch(e){}
      for (const it of items){
        try{
          const assetId = it.asset && (it.asset.id || it.asset.pk || it.asset._id);
          if (!assetId) continue;
          const rr = await fetch('/api/downloads/', { method: 'POST', credentials: 'same-origin', headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { 'X-CSRFToken': token } : {}), body: JSON.stringify({ asset_id: assetId }) });
          if (rr.ok){ try{ const t = await import('./toast.js'); t.success('Файл добавлен в загрузки'); }catch(e){}; window.dispatchEvent(new Event('downloads-updated')); }
        }catch(e){ console.error('Failed to record download', e); }
      }
      try{ const t = await import('./toast.js'); t.success('Загрузка завершена'); }catch(e){}
    });

    document.getElementById('clear-cart').addEventListener('click', async ()=>{
      const { confirmModal } = await import('./main.js');
      const ok = await confirmModal('Очистить корзину? Это действие нельзя отменить.');
      if (!ok) return;
      const token = (function(){ const name = 'csrftoken='; const cookies = document.cookie.split(';').map(s=>s.trim()); for (const c of cookies) if (c.startsWith(name)) return decodeURIComponent(c.slice(name.length)); const meta = document.querySelector('meta[name="csrf-token"], meta[name="csrfmiddlewaretoken"]'); return meta ? meta.getAttribute('content') : ''; })();
      try{
        const rr = await fetch('/api/cart/clear/', { method: 'POST', credentials: 'same-origin', headers: token ? { 'X-CSRFToken': token } : {} });
        if (rr.ok){
          window.dispatchEvent(new Event('cart-updated'));
          window.dispatchEvent(new Event('notification-created'));
          renderCartInDrawer(d);
        }
      }catch(e){ console.error('Failed to clear cart', e); }
    });

  }catch(e){ d.querySelector('.drawer-content').innerHTML = '<div class="muted">Ошибка загрузки корзины</div>' }
}

async function renderNotificationsInDrawer(d){
  try{
    // Delegate to notifications module which talks to backend
    const mod = await import('./notifications.js');
    if (typeof mod.renderInDrawer === 'function'){
      await mod.renderInDrawer(d);
    } else {
      // fallback: call fetchNotifications and render minimal list
      const listData = await mod.fetchNotifications();
      const content = document.createElement('div'); content.innerHTML = '<h3>Уведомления</h3>';
      if (!listData.length){ content.insertAdjacentHTML('beforeend', '<div class="empty"><h4>Нет уведомлений</h4></div>'); d.querySelector('.drawer-content').replaceWith(content); return }
      const list = document.createElement('div'); list.className = 'notif-list';
      listData.slice(0,50).forEach(n=>{
        const it = document.createElement('div'); it.className = 'notif-item ' + (n.read ? '' : 'unread'); it.dataset.id = n.id;
        it.innerHTML = `<div class="type">🔔</div><div class="body"><div>${n.title || n.message || 'Уведомление'}</div><div class="time small muted">${n.created_at ? new Date(n.created_at).toLocaleString() : ''}</div></div>`;
        list.appendChild(it);
      });
      content.appendChild(list);
      d.querySelector('.drawer-content').replaceWith(content);
      list.querySelectorAll('.notif-item').forEach(it=>it.addEventListener('click', async ()=>{
        const id = it.dataset.id; await mod.markAsRead(id); it.classList.remove('unread'); window.dispatchEvent(new Event('notification-created'));
      }));
    }
  }catch(e){ d.querySelector('.drawer-content').innerHTML = '<div class="muted">Ошибка уведомлений</div>' }
}

// Install header actions
export function installHeader(){
  const cartLink = document.getElementById('cart-link');
  if (cartLink){
    // Always allow the anchor to navigate to /cart/.
    // Do not prevent default or open drawer from here — keep header behaviour simple and predictable.
    // If future UX needs a drawer on the catalog page, implement it separately without preventing navigation.
    cartLink.setAttribute('href', '/cart/');
  }
  document.getElementById('notifications-btn')?.addEventListener('click', (e)=>{ openDrawer('notifications') });
  // close drawer when clicking outside
  document.addEventListener('click', (e)=>{ const d = document.getElementById('ui-drawer'); if (d && d.classList.contains('open')){ const inside = d.contains(e.target); const isBtn = e.target.closest('#notifications-btn, #cart-link'); if (!inside && !isBtn) closeDrawer(); } });
}

// auto init
document.addEventListener('DOMContentLoaded', ()=>{ window.addEventListener('header-ready', ()=>{ window.dispatchEvent(new Event('cart-updated')); window.dispatchEvent(new Event('notification-created')); installHeader(); }, { once: true }); });

// expose for other modules
window.BlendView = window.BlendView || {}; window.BlendView.openDrawer = openDrawer; window.BlendView.closeDrawer = closeDrawer; window.BlendView.updateHeaderCounts = updateHeaderCounts;