// Profile page: fetch /api/profile/ and allow avatar upload

async function loadProfile(){
  const root = document.getElementById('profile-root');
  try{
    const res = await fetch('/api/profile/');
    if (res.status === 401){
      root.innerHTML = `<div class="muted">Вы не вошли в систему.</div><div style="margin-top:12px"><a class="btn" href="/">Войти / Зарегистрироваться</a></div>`;
      return;
    }
    if (!res.ok){ root.innerHTML = '<div class="muted">Ошибка загрузки профиля</div>'; return }
    const u = await res.json();

    root.innerHTML = `
      <div class="profile-grid">
        <section class="profile-panel">
          <div class="profile-card-left">
            <div class="avatar" id="avatar">${u.username ? u.username[0].toUpperCase() : 'U'}</div>
            <div class="profile-meta">
              <h2 class="profile-name">${u.username}</h2>
              <p class="profile-email muted">${u.email}</p>
              <div class="profile-stats">
                <a class="stat" href="#" title="Загрузки">
                  <div class="big">${u.downloads_count || 0}</div>
                  <div class="muted small">Загрузки</div>
                </a>
                <a class="stat" href="/cart/" title="В корзине">
                  <div class="big">${u.cart_count || 0}</div>
                  <div class="muted small">В корзине</div>
                </a>
              </div>
              <div class="profile-actions" style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap">
                <label class="btn ghost" for="avatar-file">Сменить аватар</label>
                <input id="avatar-file" type="file" style="display:none" accept="image/*" />
              </div>
            </div>

            <div style="margin-top:20px">
              <button id="logout" class="btn btn-danger">Выйти</button>
            </div>
          </div>
        </section>

        <aside class="info-panel">
          <div class="info-card">
            <h3 class="info-title">Аккаунт</h3>
            <div class="info-body">
              <ul class="info-list">
                <li>✔ Все модели на платформе бесплатны</li>
                <li>✔ Скачивание без ограничений</li>
                <li>✔ История загрузок сохраняется</li>
              </ul>

              <div class="status-block">
                <h4 class="status-title">Статус</h4>
                <ul class="status-list">
                  <li><span class="dot online"></span> Аккаунт активен</li>
                  ${u.email ? '<li><span class="dot online"></span> Email подтверждён</li>' : ''}
                </ul>
              </div>

            </div>
          </div>
        </aside>
      </div>
    `;

    // if avatar URL present, set background
    if (u.avatar){
      const av = document.getElementById('avatar');
      av.style.backgroundImage = `url(${u.avatar})`;
      av.textContent = '';
    }

    // helper to read csrf token cookie
    function getCSRFToken(){ const name='csrftoken='; const cookies=document.cookie.split(';').map(s=>s.trim()); for(const c of cookies) if(c.startsWith(name)) return decodeURIComponent(c.slice(name.length)); return ''; }

    document.getElementById('avatar-file').addEventListener('change', async (e)=>{
      const f = e.target.files[0];
      if (!f) return;
      const fd = new FormData(); fd.append('avatar', f);
      try{
        const res = await fetch('/api/profile/avatar/', { method: 'POST', credentials: 'same-origin', headers: { 'X-CSRFToken': getCSRFToken() }, body: fd });
        if (!res.ok){ const t = await import('./toast.js'); t.error('Ошибка при загрузке аватара'); return }
        const data = await res.json();
        if (data.avatar){ const av = document.getElementById('avatar'); av.style.backgroundImage = `url(${data.avatar})`; av.textContent = '' }
        // notify header to refresh avatar and badges
        window.dispatchEvent(new Event('profile-updated'));
        window.dispatchEvent(new Event('cart-updated'));
        window.dispatchEvent(new Event('notification-created'));
      }catch(e){ const t = await import('./toast.js'); t.error('Сетевая ошибка при загрузке аватара') }
    });

    document.getElementById('logout').addEventListener('click', ()=>{
      // simple client-side sign-out (server side not implemented)
      fetch('/api/logout/', { method: 'POST' }).finally(()=> location.href = '/');
    });

  }catch(e){ console.error(e); document.getElementById('profile-root').innerHTML = '<div class="muted">Ошибка</div>' }
}

document.addEventListener('DOMContentLoaded', ()=>{ loadProfile(); window.addEventListener('header-ready', ()=>{ window.dispatchEvent(new Event('cart-updated')); window.dispatchEvent(new Event('notification-created')); }, { once: true });

// refresh profile counts when downloads are updated
window.addEventListener('downloads-updated', ()=>{ loadProfile(); });
});