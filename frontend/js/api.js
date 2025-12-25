const API_BASE = "http://127.0.0.1:8000/api";

export async function getCategories() {
  const res = await fetch(`${API_BASE}/categories/`);
  if (!res.ok) throw new Error('Failed to fetch categories');
  return res.json();
}

export async function getAssets(category = null) {
  const url = category
    ? `${API_BASE}/assets/?category=${category}`
    : `${API_BASE}/assets/`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch assets');
  return res.json();
}

export async function getAsset(slug) {
  const res = await fetch(`${API_BASE}/assets/${slug}/`);
  if (!res.ok) throw new Error('Failed to fetch asset');
  return res.json();
}