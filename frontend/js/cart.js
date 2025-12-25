import { confirmModal } from './main.js';
console.log('[cart.js] module loaded');

// Cart page should reflect backend state only (GET /api/cart/)
function getCSRFToken(){
  const name = 'csrftoken=';
  const cookies = document.cookie.split(';').map(s => s.trim());
  for (const c of cookies) if (c.startsWith(name)) return decodeURIComponent(c.slice(name.length));
  const meta = document.querySelector('meta[name="csrf-token"], meta[name="csrfmiddlewaretoken"]');
  return meta ? meta.getAttribute('content') : '';
}

async function fetchCartFromServer(){
  try{
    const r = await fetch('/api/cart/', { credentials: 'same-origin' });
    console.log('[cart.js] fetch /api/cart/ status', r.status);
    if (r.status === 401) return { unauth: true, items: [] };
    if (!r.ok){
      const txt = await r.text().catch(()=>null);
      console.error('[cart.js] Bad response when fetching cart', r.status, txt);
      return { error: true, unauth: false, items: [] };
    }
    const data = await r.json();
    console.log('[cart.js] cart data', data);
    // data: array of CartItem { id, asset: { title, preview_image, category } }
    return { unauth: false, items: Array.isArray(data) ? data : [] };
  }catch(e){ console.error('Failed to load cart', e); return { error:true, unauth:false, items: [] }; }
} 

async function removeFromCart(id){
  const token = getCSRFToken();
  try{
    const r = await fetch(`/api/cart/${id}/`, { method: 'DELETE', credentials: 'same-origin', headers: token ? { 'X-CSRFToken': token } : {} });
    if (r.ok){
      // notify other parts of the app to refresh cart state
      window.dispatchEvent(new Event('cart-updated'));
      // do NOT dispatch notification-created here; create a backend notification explicitly after knowing the item title
      return true;
    }
  }catch(e){ console.error('Failed to remove from cart', e); }
  return false;
}

async function clearCart(){
  const ok = await confirmModal('Очистить корзину полностью?');
  if (!ok) return false;
  const token = getCSRFToken();
  try{
    const r = await fetch('/api/cart/clear/', { method: 'POST', credentials: 'same-origin', headers: token ? { 'X-CSRFToken': token } : {} });
    if (r.ok){
      // notify other parts of the app to refresh cart state
      window.dispatchEvent(new Event('cart-updated'));
      // do NOT dispatch notification-created here; create backend notification explicitly where context is available
      try{ const t = await import('./toast.js'); t.success('Корзина очищена'); }catch(e){}
      return true;
    }
  }catch(e){ console.error('Failed to clear cart', e); }
  try{ const t = await import('./toast.js'); t.error('Не удалось очистить корзину'); }catch(e){}
  return false;
}

// Download asset: record download on server and show toasts
async function downloadAsset(asset){
  const token = getCSRFToken();
  try{
    const resp = await fetch('/api/downloads/', { method: 'POST', credentials: 'same-origin', headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { 'X-CSRFToken': token } : {}), body: JSON.stringify({ asset_id: asset.id || asset.pk || asset._id }) });
    if (resp.ok){
      try{ const t = await import('./toast.js'); t.success(`Файл добавлен в загрузки`); }catch(e){}
      window.dispatchEvent(new Event('downloads-updated'));
    } else {
      // show generic message, do not block the simulated download
      try{ const t = await import('./toast.js'); t.error('Не удалось записать загрузку'); }catch(e){}
    }
  }catch(e){
    console.error('Download recording failed', e);
    try{ const t = await import('./toast.js'); t.error('Сетевая ошибка при записи загрузки'); }catch(e){}
  }
  // keep UX: indicate download started and completed
  try{ const t = await import('./toast.js'); t.success(`Скачивание «${asset.title}» началось`); }catch(e){}
  try{ const t = await import('./toast.js'); t.success(`Модель «${asset.title}» скачана`); }catch(e){}
}

// render cart UI for /cart/
export async function renderCart(){
  const root = document.getElementById('cart-root');
  if (!root){ console.error('[cart.js] #cart-root not found in DOM'); return; }
  root.innerHTML = '<div class="empty"><h2>Загрузка корзины…</h2></div>';
  const res = await fetchCartFromServer();
  root.innerHTML = '';
  if (res && res.error){
    root.innerHTML = `<div class="empty"><h2>Ошибка загрузки корзины</h2><p class="muted">Пожалуйста, попробуйте позже.</p></div>`;
    return;
  }
  const { unauth, items } = res;

  if (unauth){
    root.innerHTML = `<div class="empty"><h2>Войдите в аккаунт</h2><p class="muted">Чтобы использовать корзину, войдите в свой аккаунт.</p><div style="margin-top:12px"><a class="btn" href="/">Войти / Зарегистрироваться</a></div></div>`;
    return;
  }

  if (!items || items.length === 0){
    root.innerHTML = `<div class="empty"><h2>Корзина пуста</h2><p class="muted">Добавьте ассеты из каталога, чтобы скачать</p><div style="margin-top:12px"><a class="btn" href="/">Перейти в каталог</a></div></div>`;
    return;
  }

  const panel = document.createElement('div'); panel.className = 'cart-panel';
  const list = document.createElement('div'); list.className = 'cart-grid cart-list';

  items.forEach(it=>{
    const asset = it.asset || {};
    // keep legacy 'cart-item' class for integration compatibility, add 'cart-card' for new styling
    const node = document.createElement('div'); node.className = 'cart-item cart-card enter'; node.dataset.id = it.id;
    node.innerHTML = `
      <div class="cart-preview"><img src="${asset.preview_image || '/assets/logo.svg'}" alt="${asset.title || 'Asset'}" /></div>
      <div class="cart-info">
        <h3 class="cart-title">${asset.title || 'Untitled'}</h3>
        <p class="cart-category muted">${asset.category ? asset.category.name : ''}</p>

        <div class="cart-actions">
          <button class="btn-download btn" data-action="download">Скачать</button>
          <button class="btn-remove btn ghost" data-action="remove">Удалить</button>
        </div>
      </div>
    `;
    list.appendChild(node);

    node.querySelector('[data-action="download"]').addEventListener('click', async ()=>{
      await downloadAsset(asset);
      // do NOT change badge or server state
    });

    node.querySelector('[data-action="remove"]').addEventListener('click', async ()=>{
      const confirmed = await confirmModal(`Удалить модель «${asset.title || 'модель'}» из корзины?`);
      if (!confirmed) return;
      const ok = await removeFromCart(it.id);
      if (ok){
        // create backend notification for deletion
        try{ const n = await import('./notifications.js'); await n.createNotification('cart_remove', `Модель «${asset.title || 'модель'}» удалена из корзины`); }catch(e){ console.warn('Failed to create notification for cart remove', e); }
        // re-render after change (server-driven)
        await renderCart();
      } else {
        try{ const t = await import('./toast.js'); t.error('Не удалось удалить модель'); }catch(e){}
      }
    });
  });

  // side summary
  const side = document.createElement('div'); side.className = 'cart-side';
  side.innerHTML = `
    <div class="cart-summary">
      <div class="muted">Итого</div>
      <div style="margin-top:10px;font-weight:700;font-size:20px">${items.length} ${items.length===1? 'ассет' : 'ассетов'}</div>
      <div class="cart-cta">
        <button id="download-all" class="btn ${items.length===0? 'disabled':''}">Скачать</button>
        <button id="clear-cart" class="btn ghost">Очистить всё</button>
      </div>
      <div class="footer-note">Скачивания имитируются для демонстрации. Реальные файлы будут выданы после интеграции.</div>
    </div>
  `;

  panel.appendChild(list); panel.appendChild(side); root.appendChild(panel);

  // handlers
  const downloadBtn = document.getElementById('download-all');
  if (downloadBtn){
    if (items.length === 0){ downloadBtn.classList.add('disabled'); downloadBtn.disabled = true; } else { downloadBtn.classList.remove('disabled'); downloadBtn.disabled = false; }
    downloadBtn.addEventListener('click', async (e)=>{
      downloadBtn.classList.add('loading');
      for (const it of items){ await downloadAsset(it.asset || {}); }
      downloadBtn.classList.remove('loading');
    });
  }
  const clearBtn = document.getElementById('clear-cart');
  if (clearBtn){ clearBtn.addEventListener('click', async ()=>{ const ok = await clearCart(); if (ok){ try{ const n = await import('./notifications.js'); await n.createNotification('cart_cleared', 'Корзина полностью очищена'); }catch(e){ console.warn('Failed to create notification for cart clear', e); } await renderCart(); } }); }
}

// Re-render when cart updates elsewhere
window.addEventListener('cart-updated', ()=>{ renderCart(); });

// Expose a minimal API for other modules to call if needed (server-backed operations)
export async function deleteCartItem(id){ return await removeFromCart(id); }
export async function downloadAssetsAll(){
  const c = await fetchCartFromServer();
  const items = c.items || [];
  for (const it of items){ await downloadAsset(it.asset || {}); }
  return { ok:true };
}

// Init
document.addEventListener('DOMContentLoaded', ()=>{ try{ renderCart(); }catch(e){ console.error('[cart.js] Error initializing cart page', e); } });

// Default export
export default { renderCart, deleteCartItem, downloadAssetsAll };
