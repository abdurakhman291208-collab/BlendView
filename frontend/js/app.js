const API = {
  categories: '/api/categories/',
  assets: '/api/assets/',
};

async function fetchJSON(url){
  const res = await fetch(url);
  if (!res.ok) throw new Error('Network error');
  return res.json();
}

async function loadCategories(){
  const list = document.getElementById('categories');
  const tpl = document.getElementById('category-template');
  let data = [];
  try{
    data = await fetchJSON(API.categories);
    console.info('Loaded categories:', data.length);
  }catch(e){ console.error('loadCategories failed', e); list.innerHTML = '<div class="muted">Failed to load categories</div>'; return; }

  // 'All' button
  const allBtn = tpl.content.firstElementChild.cloneNode(true);
  allBtn.textContent = 'Все';
  allBtn.classList.add('active');
  allBtn.onclick = ()=>{ document.querySelectorAll('.category-pill').forEach(b=>b.classList.remove('active')); allBtn.classList.add('active'); renderAssets(); };
  list.appendChild(allBtn);

  data.forEach(cat=>{
    const btn = tpl.content.firstElementChild.cloneNode(true);
    btn.textContent = cat.name;
    btn.dataset.slug = cat.slug;
    btn.onclick = ()=>{
      document.querySelectorAll('.category-pill').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      renderAssets(cat.slug);
    };
    list.appendChild(btn);
  });
}

import Store from './store.js';

function installNotificationsPopover(){
  const btn = document.getElementById('notifications-btn');
  if (!btn) return;
  let pop = null;
  btn.addEventListener('click', async (e)=>{
    if (pop){ pop.remove(); pop = null; return }
    try{
      const mod = await import('./notifications.js');
      // always fetch latest from backend
      const list = await mod.fetchNotifications();
      pop = document.createElement('div'); pop.className = 'notif-popover';
      if (!list.length) pop.innerHTML = '<div class="muted">Нет уведомлений</div>';
      else pop.innerHTML = list.slice(0,5).map(n=>`<div class="notif-item" data-id="${n.id}"><div class="muted">${n.message || n.title || 'Notification'}</div><div class="muted small">${n.created_at || ''}</div></div>`).join('');
      document.body.appendChild(pop);
      const rect = btn.getBoundingClientRect();
      pop.style.position = 'absolute'; pop.style.left = (rect.left)+'px'; pop.style.top = (rect.bottom+8)+'px';
      // clicking an item marks read through backend
      pop.querySelectorAll('.notif-item').forEach(it=>it.addEventListener('click', async ()=>{
        const id = it.dataset.id;
        await mod.markAsRead(id);
        it.remove(); window.dispatchEvent(new Event('notification-created'));
      }));
      // close on outside click (defer registration to next microtask to avoid immediate close)
      Promise.resolve().then(()=>{ window.addEventListener('click', function onout(ev){ if (!pop || (!pop.contains(ev.target) && ev.target !== btn)){ pop && pop.remove(); pop=null; window.removeEventListener('click', onout) } }, { once: false }); });
    }catch(e){ console.error(e); const t = await import('./toast.js'); t.error('Ошибка уведомлений') }
  });
}

// initialize header behaviour
(function headerInit(){
  // wait until header finishes its auth-aware rendering before triggering startup events
  function onReady(){
    window.dispatchEvent(new Event('cart-updated'));
    window.dispatchEvent(new Event('notification-created'));
    // install the popover if notifications button exists
    installNotificationsPopover();
    window.removeEventListener('header-ready', onReady);
  }
  window.addEventListener('header-ready', onReady, { once: true });
})();

let assetsCache = [];
async function loadAssets(){
  try{
    assetsCache = await fetchJSON(API.assets);
    console.info('Loaded assets:', assetsCache.length);
  }catch(e){ console.error('loadAssets failed', e); document.getElementById('assets').innerHTML = '<div class="muted">Failed to load assets</div>'; }
}

function renderAssets(filterSlug){
  const wrap = document.getElementById('assets');
  const items = filterSlug ? assetsCache.filter(a=>a.category && a.category.slug===filterSlug) : assetsCache;
  wrap.innerHTML = '';
  if (!items.length){ wrap.innerHTML = '<div class="empty"><h2>Пока здесь нет ассетов</h2><p class="muted">Зайдите позже — мы постоянно добавляем</p></div>'; return }
  items.forEach(a=>{
    const badgeHtml = [];
    if (a.is_free) badgeHtml.push('<span class="badge free">FREE</span>');
    const isNew = a.created_at ? (Date.now() - Date.parse(a.created_at) < 1000 * 60 * 60 * 24 * 14) : false;
    if (isNew) badgeHtml.push('<span class="badge new">NEW</span>');

    const node = document.createElement('div'); node.className = 'asset-card';
    node.onclick = ()=>{ location.href = `/asset.html?slug=${encodeURIComponent(a.slug)}` };
    node.innerHTML = `
      <div class="asset-preview"><img src="${a.preview_image || '/assets/logo.svg'}" alt="${a.title}" /><div style="position:absolute;top:12px;left:12px">${badgeHtml.join('')}</div></div>
      <div class="asset-info"><h3 class="asset-title">${a.title}</h3><p class="asset-category">${a.category ? a.category.name : ''}</p></div>
    `;
    wrap.appendChild(node);
  });
}

async function init(){
  await Promise.all([loadCategories(), loadAssets()]);
  renderAssets();
}

init().catch(err=>{ console.error(err); document.getElementById('assets').innerHTML = '<div class="muted">Failed to initialize UI</div>'; });