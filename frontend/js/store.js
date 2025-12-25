// store.js — глобальное локальное состояние для BlendView
// Управление localStorage: cart, notifications, unread

const CART_KEY = 'blendview_cart';
const NOTIF_KEY = 'blendview_notifications';
const UNREAD_KEY = 'blendview_unread';

let cart = [];
let notifications = [];
let unreadCount = 0;

function loadState(){
  try{
    cart = JSON.parse(localStorage.getItem(CART_KEY)) || [];
  }catch(e){ cart = [] }
  try{
    notifications = JSON.parse(localStorage.getItem(NOTIF_KEY)) || [];
  }catch(e){ notifications = [] }
  unreadCount = Number(localStorage.getItem(UNREAD_KEY)) || notifications.filter(n=>!n.read).length || 0;
}

function saveState(){
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  localStorage.setItem(NOTIF_KEY, JSON.stringify(notifications));
  localStorage.setItem(UNREAD_KEY, String(unreadCount));
}

function findCartByAssetSlug(slug){
  return cart.find(c => c.slug === slug);
}

function updateCartCount(){
  // Do not directly manipulate header badge here — header.js is authoritative.
  window.dispatchEvent(new Event('cart-updated'));
}

function addToCart(asset){
  // asset: { id, slug, title, category, preview_image }
  if (findCartByAssetSlug(asset.slug)){
    // Inform user it's already in cart
    import('./toast.js').then(m => m.showNotification(`Модель «${asset.title}» уже в корзине`, 'info')).catch(()=>{});
    return { ok:false, reason: 'duplicate' };
  }
  cart.push({ id: asset.id, slug: asset.slug, title: asset.title, category: asset.category, preview_image: asset.preview_image });
  saveState();
  // create & persist notification via notifications module (shows toast + POSTs to backend)
  import('./js/notifications.js').then(n => n.createNotification('cart_add', `Модель «${asset.title}» добавлена в корзину`).catch(()=>{ import('./toast.js').then(m => m.showNotification(`Модель «${asset.title}» добавлена в корзину`, 'success')).catch(()=>{}); }));
  // notify the header via events instead of touching DOM directly
  window.dispatchEvent(new Event('cart-updated'));
  window.dispatchEvent(new Event('notification-created'));
  return { ok:true };
}

function removeFromCart(id){
  // coerce to string for robust comparison (dataset returns string IDs)
  const sid = String(id);
  const idx = cart.findIndex(c=> String(c.id) === sid );
  if (idx === -1) { console.warn('removeFromCart: item not found', id, 'cart:', cart.map(x=>x.id)); return false }
  const removed = cart.splice(idx,1)[0];
  saveState();
  // create & persist notification via notifications module
  import('./js/notifications.js').then(n => n.createNotification('cart_remove', `Модель «${removed.title}» удалена из корзины`).catch(()=>{ import('./toast.js').then(m => m.showNotification(`Модель «${removed.title}» удалена из корзины`, 'success')).catch(()=>{}); }));
  // notify the header via events instead of touching DOM directly
  window.dispatchEvent(new Event('cart-updated'));
  window.dispatchEvent(new Event('notification-created'));
  return true;
} 

function clearCart(){
  cart = [];
  saveState();
  addNotification('cart_cleared', 'Корзина очищена');
  // notify header
  window.dispatchEvent(new Event('cart-updated'));
}

async function downloadAssets(){
  // Limit 3 assets (as requested) — simulate download
  if (!cart.length) return { ok:false, reason: 'empty' };
  if (cart.length > 3){ addNotification('warning', 'Лимит загрузки — не больше 3 ассетов за раз'); return { ok:false, reason: 'limit' } }

  // Simulate loading (no timers allowed) — complete immediately
  addNotification('download', `Скачано ${cart.length} ассет${cart.length===1? '':'ов'}`);
  clearCart();
  return { ok:true };
}

// Notifications
function addNotification(type, text){
  const id = 'n-' + Math.random().toString(36).slice(2,9);
  const t = { id, type, title: text, message: '', created_at: new Date().toISOString(), read: false };
  notifications.unshift(t);
  unreadCount = notifications.filter(n=>!n.read).length;
  saveState();
  // notify header to refresh notification badge
  window.dispatchEvent(new Event('notification-created'));
}

function importNotifications(list){
  notifications = (Array.isArray(list) ? list : []).map(n=> ({ id: n.id || 'n-' + Math.random().toString(36).slice(2,9), type: n.type || 'system', title: n.title || n.message || '', message: n.message || n.title || '', created_at: n.created_at || new Date().toISOString(), read: !!n.read }));
  unreadCount = notifications.filter(n=>!n.read).length;
  saveState();
  // notify header to refresh notification badge
  window.dispatchEvent(new Event('notification-created'));
}

function toggleNotifications(){
  // Open/close handled by notifications module, but expose for integration
}

function markNotificationRead(id){
  const idx = notifications.findIndex(n=>n.id === id);
  if (idx !== -1){ notifications[idx].read = true; unreadCount = notifications.filter(n=>!n.read).length; saveState(); window.dispatchEvent(new Event('notification-created')); return true }
  return false;
}

function markAllRead(){
  notifications = notifications.map(n=> ({...n, read:true}));
  unreadCount = 0; saveState(); window.dispatchEvent(new Event('notification-created'));
}

function clearNotifications(){
  notifications = []; unreadCount = 0; saveState(); window.dispatchEvent(new Event('notification-created'));
}

function getCart(){ return cart }
function getNotifications(){ return notifications }
function getUnreadCount(){ return unreadCount }

function updateBellGlow(){
  // Do not directly manipulate header badge here — header.js is authoritative.
  window.dispatchEvent(new Event('notification-created'));
}

// Expose
loadState();

export { loadState, saveState, addToCart, removeFromCart, clearCart, downloadAssets, addNotification, importNotifications, toggleNotifications, markNotificationRead, markAllRead, clearNotifications, updateBellGlow, getCart, getNotifications, getUnreadCount };
export default { getCart, getNotifications, getUnreadCount, addToCart, removeFromCart, clearCart, downloadAssets, addNotification, importNotifications, markNotificationRead, markAllRead, clearNotifications, updateBellGlow };
