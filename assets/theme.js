/* โหมดสี: เริ่มที่มืดเสมอ จำเฉพาะโหมดที่ผู้ใช้เลือกเองไว้ในเบราว์เซอร์ โหลดใน <head> เพื่อไม่ให้หน้ากะพริบ */
(() => {
const root = document.documentElement;
try { if (localStorage.getItem('theme') === 'light') root.dataset.theme = 'light'; } catch {}
addEventListener('DOMContentLoaded', () => {
  const b = document.getElementById('theme');
  const label = () => { b.querySelector('span').textContent = root.dataset.theme === 'light' ? 'โหมดมืด' : 'โหมดสว่าง'; };
  b.hidden = false; label();
  b.onclick = () => {
    const light = root.dataset.theme !== 'light';
    if (light) root.dataset.theme = 'light'; else delete root.dataset.theme;
    try { light ? localStorage.setItem('theme', 'light') : localStorage.removeItem('theme'); } catch {}
    label();
  };
});
})();
