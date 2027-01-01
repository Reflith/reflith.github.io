/* ตัวขับหน้าแก้ไข ใช้ร่วมกันทุกหัวข้อ เนื้อหาอยู่ใน window.TOPIC
   3 จังหวะ: 1 หาจุดที่หลุด, 2 เลือกวิธีแก้, 3 ดูผลก่อนและหลัง
   ทุกอย่างอยู่ในหน่วยความจำของหน้านี้ F5 แล้วกลับไปจังหวะแรก */
(() => {
const T = window.TOPIC, $ = id => document.getElementById(id);
const esc = s => s.replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const mark = s => esc(s).replace(T.leaks, '<mark>$&</mark>');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, still ? 0 : ms));

let live = null, path = T.paths[0].path, file = 0, busy = false, sweepId = 0;
const tried = {};
const option = id => T.options.find(o => o.id === id);
const checks = id => T.checks(p => T.respond(id, p));
const verdict = id => !id ? 'vuln' : checks(id).every(c => c.ok) ? 'fixed' : 'partial';
const words = {partial: 'แก้ได้บางส่วน', fixed: 'แก้แล้ว'};
const icon = ok => `<svg viewBox="0 0 24 24" role="img" aria-label="${ok ? 'ผ่าน' : 'ไม่ผ่าน'}"><circle cx="12" cy="12" r="12" fill="var(--${ok ? 'fixed' : 'vuln'})"/><path d="${ok ? 'M6.5 12.5l3.5 3.5 7.5-8' : 'M8 8l8 8M16 8l-8 8'}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>`;

// หน้าที่เบราว์เซอร์เห็นจริง หลังตาม redirect แล้ว
function open(id, p) {
  const r = T.respond(id, p);
  return r.location ? {...T.respond(id, r.location), path: r.location} : {...r, path: p};
}
function say(title, text, focus) {
  $('title').textContent = title; $('text').textContent = text;
  if (focus) $('title').focus({preventScroll: true});
}
function scene(n, state) {
  $('stage').dataset.scene = n; $('stage').dataset.state = state;
  [...$('steps').children].forEach((li, i) => i === n - 1 ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current'));
  for (const el of document.querySelectorAll('[data-in]')) el.hidden = !el.dataset.in.includes(n);
}
const toTop = () => scrollTo({top: 0});

// ลายเซ็นของ server ในหน้า error กลายเป็นปุ่ม พร้อมวงปากกาแดง
function showLeak(hint) {
  const f = $('after'), ring = 'M14 38C4 16 60 3 112 5s90 12 84 30-58 23-104 21S16 50 20 30';
  const css = `<style>#leak{position:relative;border:0;background:none;padding:12px 20px;font:inherit;color:inherit;cursor:pointer}#leak svg{position:absolute;inset:-2px -8px;width:calc(100% + 16px);height:calc(100% + 4px);overflow:visible;pointer-events:none}#leak path{fill:none;stroke:#d3321a;stroke-width:3;stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:${hint ? 1 : 0};${hint ? 'animation:d .7s 3.5s ease-out forwards' : ''}}@keyframes d{to{stroke-dashoffset:0}}@media(prefers-reduced-motion:reduce){#leak path{animation:none;stroke-dashoffset:0}}</style>`;
  f.onload = () => f.contentDocument.addEventListener('click', e => {
    if ($('stage').dataset.scene !== '1') return;
    e.target.closest('#leak') ? choose() : say(T.ask.title, T.ask.wrong);
  });
  f.srcdoc = css + T.respond(null, T.paths[0].path).body.replace(/(<hr><center>)(.*?)(<\/center>)/,
    `$1<button id="leak" type="button">$2<svg viewBox="0 0 210 60" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="${ring}"/></svg></button>$3`);
  $('url').textContent = `https://${T.host}${T.paths[0].path}`;
  $('view').style.setProperty('--cut', '0%');
}

// จังหวะ 1
function start() {
  live = null; path = T.paths[0].path;
  scene(1, 'idle'); say(T.ask.title, T.ask.text); showLeak(true);
}

// จังหวะ 2
function choose() {
  sweepId++; scene(2, 'vuln'); say(T.found.title, T.found.text, true); showLeak(false);
  $('picks').innerHTML = T.options.map(o => `<button type="button" class="pick" data-id="${o.id}"><b>${o.title}</b><span>${o.note}${tried[o.id] ? `<em class="${tried[o.id]}">ลองแล้ว ${words[tried[o.id]]}</em>` : ''}</span><i>Deploy</i></button>`).join('');
  toTop();
}

async function deploy(id) {
  if (busy) return; busy = true;
  const o = option(id), out = $('run');
  for (const b of $('picks').children) b.disabled = true;
  out.textContent = ''; out.hidden = false;
  if (innerWidth <= 860) toTop();
  const add = (t, c) => { const d = document.createElement('div'); d.className = c; d.textContent = t; out.append(d); out.scrollTop = 1e6; };
  add('# เพิ่มใน ' + o.files[0].name, '');
  for (const l of o.files[0].lines.filter(l => l[0] === '+')) { add('+ ' + l.slice(1).trim(), 'ok'); await wait(160); }
  for (const c of o.before || []) { add('$ ' + c, 'cmd'); await wait(300); }
  await wait(250);
  add('$ sudo nginx -t', 'cmd'); await wait(350);
  add('nginx: configuration file /etc/nginx/nginx.conf test is successful', ''); await wait(350);
  add('$ sudo systemctl reload nginx', 'cmd'); await wait(650);
  live = id; path = T.paths[0].path; file = 0; tried[id] = verdict(id);
  out.hidden = true; busy = false;
  result();
}

// จังหวะ 3
function result() {
  const v = verdict(live), o = option(live);
  scene(3, v); say(words[v], o.result, true);
  $('when').innerHTML = T.paths.map(p => `<button type="button" data-p="${p.path}">${p.label}</button>`).join('');
  $('checks').innerHTML = checks(live).map(c => `<li>${icon(c.ok)}<b>${c.name}</b>${c.ok ? '' : `<span>${c.no}</span>`}</li>`).join('');
  $('again').className = 'btn' + (v === 'fixed' ? ' ghost' : ''); $('use').className = 'btn' + (v === 'fixed' ? '' : ' ghost');
  showFiles();
  const head = id => { const r = T.respond(id, T.paths[0].path); return `HTTP/1.1 ${r.status} ${r.reason}\n` + r.headers.map(h => h.join(': ')).join('\n'); };
  $('h0').innerHTML = mark(head(null)); $('h1').innerHTML = mark(head(live));
  compare(); toTop();
}
function cut(x) { $('view').style.setProperty('--cut', x + '%'); $('slide').value = x; }
function compare() {
  const b = open(null, path), a = open(live, path), me = ++sweepId;
  $('before').srcdoc = b.body; $('after').onload = null; $('after').srcdoc = a.body;
  $('url').textContent = `https://${T.host}${a.path}`;
  for (const x of $('when').children) x.setAttribute('aria-pressed', x.dataset.p === path);
  if (still) return cut(0);
  cut(100);
  let t0; const tick = t => {
    if (me !== sweepId) return; t0 ??= t;
    const k = Math.min(1, Math.max(0, (t - t0 - 350) / 900));
    cut(100 * (1 - k) ** 3); if (k < 1) requestAnimationFrame(tick);
  }; requestAnimationFrame(tick);
}

function showFiles() {
  const fs = option(live).files, f = fs[file];
  $('names').innerHTML = fs.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="${i === file}">${x.name}</button>`).join('');
  $('code').innerHTML = (f.lines || f.text.trimEnd().split('\n')).map(l =>
    f.lines && l[0] === '+' ? `<span class="add">${esc(l.slice(1))}</span>` : `<span>${esc(l) || ' '}</span>`).join('');
  $('code').scrollTop = 0;
  $('copy').textContent = f.lines ? 'คัดลอกบรรทัดที่เพิ่ม' : 'คัดลอกไฟล์';
}
async function copy(btn, text) {
  const old = btn.textContent;
  try { await navigator.clipboard.writeText(text); btn.textContent = 'คัดลอกแล้ว'; }
  catch { btn.textContent = 'คัดลอกไม่ได้'; }
  setTimeout(() => { if (/^คัดลอก(แล้ว|ไม่ได้)$/.test(btn.textContent)) btn.textContent = old; }, 1500);
}

$('tell').onclick = choose;
$('again').onclick = choose;
$('use').onclick = () => $('take').scrollIntoView();
$('picks').onclick = e => { const b = e.target.closest('.pick'); if (b) deploy(b.dataset.id); };
$('when').onclick = e => { const b = e.target.closest('button'); if (b) { path = b.dataset.p; compare(); } };
$('slide').oninput = e => { sweepId++; cut(+e.target.value); };
$('names').onclick = e => { const b = e.target.closest('button'); if (b) { file = +b.dataset.i; showFiles(); $('names').children[file].focus(); } };
$('copy').onclick = e => { const f = option(live).files[file];
  copy(e.currentTarget, f.lines ? f.lines.filter(l => l[0] === '+').map(l => l.slice(1)).join('\n') + '\n' : f.text); };
document.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => copy(b, $(b.dataset.copy).textContent));

// มาจากหน้าหลักซึ่งเจอจุดที่หลุดแล้ว ให้เริ่มที่จังหวะ 2 แต่ F5 ยังกลับไปจังหวะ 1
start();
if (location.hash === '#choose') { history.replaceState(null, '', location.pathname); choose(); }
})();
