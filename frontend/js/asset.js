import { getAsset } from "./api.js";

const params = new URLSearchParams(location.search);
const slug = params.get("slug");
const container = document.getElementById("asset");

if (!slug) {
  container.innerHTML = '<div class="muted">No slug provided</div>';
} else {
  getAsset(slug).then(asset=>{
    container.innerHTML = `
      <h1>${asset.title}</h1>
      <img src="${asset.preview_image || '/assets/logo.svg'}" style="width:100%;border-radius:20px;margin:20px 0" />
      <a class="btn" href="${asset.file || '#'}">Скачать</a>
    `;
  }).catch(e=>{
    console.error(e);
    container.innerHTML = '<div class="muted">Не удалось загрузить ассет</div>';
  });
}