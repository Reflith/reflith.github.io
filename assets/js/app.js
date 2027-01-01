/* สลับหน้าโดยไม่โหลดเว็บใหม่
   ทุกหน้ายังเป็นไฟล์ html จริง ลิงก์ตรงและ F5 จึงใช้ได้ปกติ ตัวนี้แค่ดึงหน้าถัดไปมาสลับเนื้อใน <body>
   ถ้าดึงไม่ได้หรือเบราว์เซอร์เก่า จะเปิดหน้าแบบธรรมดาแทน */
(() => {
const pages = new Map(), topics = new Map(), scrolls = new Map();
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const spot = u => u.pathname + u.search;
let here = spot(location), key = 0, last = 0, turn = 0;

function page(path) {
  if (!pages.has(path)) pages.set(path, fetch(path).then(r => {
    if (!r.ok) throw new Error(r.status);
    return r.text();
  }).catch(e => { pages.delete(path); throw e; }));
  return pages.get(path);
}
// เนื้อหาของหัวข้อ โหลดเมื่อจำเป็นครั้งเดียว
function topic(name) {
  if (!topics.has(name)) topics.set(name, new Promise((ok, bad) => {
    const s = document.createElement('script');
    s.src = `/assets/js/topics/${name}.js?v=17`;
    s.onload = () => ok(window.TOPICS[name]);
    s.onerror = () => { topics.delete(name); bad(new Error(name)); };
    document.head.append(s);
  }));
  return topics.get(name);
}
async function load(path) {
  const doc = new DOMParser().parseFromString(await page(path), 'text/html');
  const lab = doc.querySelector('[data-topic]');
  return {doc, data: lab && await topic(lab.dataset.topic)};
}
// ?fix=<วิธีแก้> เปิดหน้าแก้ไขที่ผลลัพธ์ของวิธีนั้นเลย
const fixOf = url => new URLSearchParams(url.search).get('fix');
// ระบบที่เลือกล่าสุดของแต่ละกลุ่ม ใช้ต่อเมื่อไปหัวข้ออื่นในกลุ่มเดียวกัน จำแค่จนกว่าจะ F5
const chosen = new Map();
let group;
function setQuery(change) {
  const q = new URLSearchParams(location.search);
  for (const [k, v] of Object.entries(change)) v == null ? q.delete(k) : q.set(k, v);
  if ('on' in change) chosen.set(group, change.on);
  const s = q.size ? '?' + q : '';
  if (s !== location.search) history.replaceState(history.state, '', location.pathname + s + location.hash);
  here = spot(location);
}
function mount(data) {
  const lab = document.querySelector('[data-topic]');
  if (!lab) return;
  group = data.systems;
  window.mountLab(lab, data, {fix: fixOf(location), on: new URLSearchParams(location.search).get('on') || chosen.get(group), setQuery});
}

const link = (a, b = new URL(a.href)) => b.origin === location.origin && !a.target && !a.hasAttribute('download') ? b : null;
// เตรียมหน้าถัดไปไว้ล่วงหน้า กดแล้วจึงเปลี่ยนทันที: สองลิงก์แรกเตรียมเลย ที่เหลือเตรียมตอนชี้หรือแตะ
const ready = a => { const u = a && link(a); if (u && u.pathname !== location.pathname) load(u.pathname).catch(() => {}); };
const warm = () => new Set([...document.querySelectorAll('a[href]')].filter(a => link(a)?.pathname !== location.pathname).slice(0, 2)).forEach(ready);
for (const t of ['pointerover', 'pointerdown', 'focusin']) document.addEventListener(t, e => ready(e.target.closest?.('a[href]')), {passive: true});

function settle(hash, y, smooth) {
  // ลิงก์ผลลัพธ์ข้ามคำอธิบายไปที่ตัวทดลองเลย จอแคบผลอยู่ใต้ตัวเลือกจึงเลื่อนลงไปถึงผล
  if (!hash && y == null && fixOf(location)) hash = innerWidth <= 860 ? '#stage' : '#lab';
  let el = hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
  // F5 ตอนดูไฟล์อยู่: ส่วนนั้นยังซ่อน ให้ไปที่ตัวทดลองแทน
  if (el && !el.getClientRects().length) el = document.getElementById('lab');
  const behavior = smooth ? 'auto' : 'instant';
  if (y == null && el) el.scrollIntoView({behavior}); else scrollTo({top: y || 0, behavior});
  if (y == null && el?.id === 'lab') el.querySelector('h2')?.focus({preventScroll: true});
}

async function show(url, y) {
  const me = ++turn;
  let next;
  try { next = await load(url.pathname); } catch { location.assign(url); return; }
  if (me !== turn) return;
  const swap = () => {
    here = spot(url);
    document.title = next.doc.title;
    document.body.replaceChildren(...next.doc.body.children);
    mount(next.data);
    const h = document.querySelector('main h1');
    if (h) { h.tabIndex = -1; h.focus({preventScroll: true}); }
    settle(url.hash, y);
    warm();
  };
  if (document.startViewTransition && !calm.matches) document.startViewTransition(swap).finished.catch(() => {});
  else swap();
}

document.addEventListener('click', e => {
  const a = e.target.closest('a[href]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const u = link(a); if (!u) return;
  e.preventDefault();
  scrolls.set(key, scrollY);
  if (u.href !== location.href) history.pushState({key: key = ++last}, '', u);
  if (spot(u) === here) { turn++; settle(u.hash, null, true); } else show(u);
});
addEventListener('popstate', e => {
  scrolls.set(key, scrollY);
  key = e.state?.key ?? 0;
  const u = new URL(location.href), y = scrolls.get(key);
  if (spot(u) === here) { turn++; settle(u.hash, y); } else show(u, y);
});

history.scrollRestoration = 'manual';
last = key = history.state?.key ?? 0;
history.replaceState({key}, '');
const lab = document.querySelector('[data-topic]');
if (lab) topic(lab.dataset.topic).then(data => { mount(data); settle(location.hash); });
else if (location.hash) settle(location.hash);
warm();

// ช่องค้นหาในหน้าหลักและหน้ารายการช่องโหว่
addEventListener('input', e => {
  if (e.target.id !== 'find') return;
  const words = e.target.value.toLowerCase().split(/\s+/).filter(Boolean);
  let found = 0;
  document.querySelectorAll('.group, .reg').forEach(g => {
    let n = 0;
    g.querySelectorAll('li').forEach(li => { const text = (li.textContent + ' ' + li.dataset.k).toLowerCase(); li.hidden = !words.every(w => text.includes(w)); n += !li.hidden; });
    g.hidden = !n; found += n;
  });
  document.getElementById('none').hidden = found > 0;
});
})();
