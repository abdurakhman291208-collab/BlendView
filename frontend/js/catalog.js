import { getCategories, getAssets } from "./api.js";

const categoriesEl = document.getElementById("categories");
const assetsEl = document.getElementById("assets");

function renderAsset(asset) {
  const isNew = asset.created_at ? (Date.now() - Date.parse(asset.created_at) < 1000 * 60 * 60 * 24 * 14) : false; // 14 days
  const badges = [];
  if (asset.is_free) badges.push('<span class="badge free">FREE</span>');
  if (isNew) badges.push('<span class="badge new">NEW</span>');

  return `
    <div class="asset-card" onclick="location.href='asset.html?id=${asset.id}'">
      <div class="asset-preview">
        <img src="${asset.preview_image || '/assets/logo.svg'}" alt="${asset.title}" />
        <div style="position:absolute;top:12px;left:12px">${badges.join(' ')}</div>
      </div>
      <div class="asset-info">
        <h3 class="asset-title">${asset.title}</h3>
        <p class="asset-category">${asset.category ? asset.category.name : ''}</p>
      </div>
    </div>
  `;
}

let cached = [];

async function loadAssets(category = null) {
  // show skeletons while loading
  assetsEl.innerHTML = '';
  for(let i=0;i<6;i++) assetsEl.insertAdjacentHTML('beforeend', `<div class="card skeleton"><div style="height:160px;background:linear-gradient(90deg,#0f1724,#061b2b);border-radius:8px;"></div><div class="card-body"><div style="height:14px;width:60%;background:#111;margin-bottom:8px;border-radius:6px"></div><div style="height:12px;width:40%;background:#111;border-radius:6px"></div></div></div>`);

  let assets = [];
  try{
    assets = await getAssets(category);
  }catch(e){ assetsEl.innerHTML = '<div class="muted empty"><h2>Пока здесь пусто</h2><p>Скоро появятся новые 3D-ассеты</p></div>'; return }

  cached = assets;
  assetsEl.innerHTML = '';

  // update "Все" button with total count
  const allBtn = document.querySelector('.category');
  if (allBtn && allBtn.textContent.trim().startsWith('Все')) {
    allBtn.textContent = `Все (${assets.length})`;
  }

  if (!assets.length) {
    assetsEl.innerHTML = `<div class="empty"><h2>Пока здесь пусто</h2><p>Скоро появятся новые 3D-ассеты</p></div>`;
    return
  }

  assets.forEach(a => {
    assetsEl.insertAdjacentHTML("beforeend", renderAsset(a));
  });
}

async function loadCategories() {
  const categories = await getCategories();
  categoriesEl.innerHTML = `<div class="category active">Все</div>`;

  categories.forEach(c => {
    const el = document.createElement("div");
    el.className = "category";
    el.textContent = c.name;
    el.onclick = () => {
      document.querySelectorAll('.category').forEach(x=>x.classList.remove('active'));
      el.classList.add('active');
      loadAssets(c.slug);
    };
    categoriesEl.appendChild(el);
  });
}

loadCategories().catch(e=>{ categoriesEl.innerHTML = '<div class="muted">Не удалось загрузить категории</div>'; console.error(e);});
loadAssets().catch(e=>{ assetsEl.innerHTML = '<div class="muted">Не удалось загрузить ассеты</div>'; console.error(e);});