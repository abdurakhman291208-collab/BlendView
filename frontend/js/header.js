// ================================
// HEADER STATE (single source)
// ================================
console.log('header.js loaded');

// Render header controls according to authentication state
async function renderHeaderControls(){
  const container = document.getElementById('header-controls');
  if (!container) return;
  // helper to create elements more easily
  function el(html){ const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; }

  // determine if we should show a minimal guest header (login/register pages always show guest)
  const pathname = location.pathname;
  const p = pathname.replace(/\/$/, '');
  const forceGuest = (p === '/login' || p === '/register' || p === '/login.html' || p === '/register.html');

  // Check /api/profile/ (source of truth). Be defensive: only treat as authenticated when API returns JSON with expected fields.
  let authenticated = false;
  if (!forceGuest){
    try{
      const r = await fetch('/api/profile/', { credentials: 'same-origin' });
      if (r.ok){
        try{
          const j = await r.json();
          // require at least one identifying field from the profile payload
          if (j && (j.email || j.id || j.username)) authenticated = true;
        }catch(err){
          // non-JSON or unexpected response — treat as unauthenticated
          authenticated = false;
        }
      } else {
        authenticated = false;
      }
    }catch(e){ authenticated = false; }
  }

  // expose globally
  window.isAuthenticated = !!authenticated;

  // clear existing
  container.innerHTML = '';

  if (authenticated){
    // Notifications button
    const notifBtn = el(`<button id="notifications-btn" class="icon-btn" aria-label="Уведомления">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0 1 18 14.158V11a6 6 0 0 0-5-5.917V4a1 1 0 0 0-2 0v1.083A6 6 0 0 0 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg>
      <span id="notif-count" class="badge-dot hidden"></span>
      <span id="notifications-count" class="badge-dot hidden" aria-hidden="true"></span>
    </button>`);
    container.appendChild(notifBtn);

    // Cart link
    const cartLink = el(`<a href="/cart/" class="icon-btn" aria-label="Корзина" id="cart-link">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M6 6h15l-1.5 9h-12L6 6z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M6 6L4 2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg>
      <span id="cart-count" class="badge-dot hidden"></span>
    </a>`);
    container.appendChild(cartLink);

    // Profile link (with optional avatar)
    const profileHtml = `<a href="/profile.html" class="profile-link" id="profile-link"><span class="profile-avatar" id="profile-avatar"></span> <span class="profile-text">Профиль</span></a>`;
    const profileLink = el(profileHtml);
    container.appendChild(profileLink);

    // After adding elements, refresh badges and notifications behavior
    updateCartBadge();
    updateNotificationsBadge();
    try{ import('./notifications.js').then(m => m.installNotifications()).catch(()=>{}); }catch(e){}

    // try to set avatar image if profile is available
    (async ()=>{
      try{
        const r = await fetch('/api/profile/', { credentials:'same-origin' });
        if (r.ok){ const j = await r.json(); if (j && j.avatar){ const p = document.getElementById('profile-avatar'); p.style.backgroundImage = `url(${j.avatar})`; p.classList.add('has-avatar'); }}
      }catch(e){}
    })();

  } else {
    // Guest: show only login / register (use explicit .html paths)
    const guest = el(`<div id="guest-links"><a href="/login.html" class="btn ghost">Войти</a> <a href="/register.html" class="btn">Регистрация</a></div>`);
    container.appendChild(guest);
    // ensure no stale badges
    const bc = document.getElementById('cart-count'); if (bc) bc.remove(); const nc = document.getElementById('notifications-count'); if (nc) nc.remove();
  }

  // Signal that header rendering is complete so other modules can safely initialize
  try{ window.dispatchEvent(new CustomEvent('header-ready', { detail: { authenticated: !!authenticated } })); }catch(e){}
}


// Initialize
document.addEventListener('DOMContentLoaded', ()=>{ renderHeaderControls(); });

// ================================
// CART
// ================================

function updateCartBadge() {
  fetch('/api/cart/count/')
    .then(r => r.ok ? r.json() : { count: 0 })
    .then(data => {
      const badge = document.getElementById('cart-count');
      if (!badge) return;

      if (data.count > 0) {
        badge.textContent = data.count;
        badge.classList.remove('hidden');
        badge.classList.add('active');
      } else {
        badge.classList.add('hidden');
        badge.classList.remove('active');
      }
    })
    .catch(() => {});
}

// событие от страниц
window.addEventListener('cart-updated', updateCartBadge);

// ================================
// NOTIFICATIONS
// ================================

function updateNotificationsBadge() {
  fetch('/api/notifications/')
    .then(r => r.ok ? r.json() : [])
    .then(items => {
      const unread = items.filter(n => !n.is_read);
      const badge = document.getElementById('notifications-count');
      if (!badge) return;

      if (unread.length > 0) {
        badge.textContent = unread.length;
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }
    })
    .catch(() => {});
}

// событие от страниц
window.addEventListener('notification-created', updateNotificationsBadge);
// also re-render header when profile updates
window.addEventListener('profile-updated', ()=>{ renderHeaderControls(); });

// ================================
// NOTIFICATION PANEL
// ================================

function bindNotificationPanel() {
  const btn = document.getElementById('notifications-btn');
  const panel = document.getElementById('notifications-panel');
  const list = document.getElementById('notifications-list');

  if (!btn || !panel || !list) return;

  btn.addEventListener('click', () => {
    panel.classList.toggle('open');
    loadNotifications();
  });
}

function loadNotifications() {
  const list = document.getElementById('notifications-list');
  if (!list) return;

  fetch('/api/notifications/')
    .then(r => r.json())
    .then(items => {
      list.innerHTML = '';

      if (items.length === 0) {
        list.innerHTML = '<div class="empty">Нет уведомлений</div>';
        return;
      }

      items.forEach(n => {
        const el = document.createElement('div');
        el.className = 'notification-item' + (n.is_read ? '' : ' unread');
        el.textContent = n.message;

        el.addEventListener('click', () => {
          markNotificationRead(n.id);
        });

        list.appendChild(el);
      });
    });
}

function markNotificationRead(id) {
  fetch(`/api/notifications/${id}/read/`, { method: 'POST' })
    .then(() => {
      updateNotificationsBadge();
      loadNotifications();
    });
}
