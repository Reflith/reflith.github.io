/* ตัวขับหน้าแก้ไข ใช้ร่วมกันทุกหัวข้อ เนื้อหาอยู่ใน window.TOPIC
   ทุกอย่างอยู่ในหน่วยความจำของหน้านี้ ไม่มีการบันทึก F5 แล้วกลับไปจุดที่มีช่องโหว่ */
(() => {
const T = window.TOPIC, $ = id => document.getElementById(id);
const esc = s => s.replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const mark = s => esc(s).replace(T.leaks, '<mark>$&</mark>');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, still ? 0 : ms));

let live = null, pick = T.options[0].id, path = T.paths[0].path, file = 0, run = 0;
const get = p => T.respond(live, p);
const option = id => T.options.find(o => o.id === id);

function verdict() {
  const c = T.checks(get);
  return !live ? 'vuln' : c.every(x => x.ok) ? 'fixed' : 'partial';
}
const words = {vuln: 'ยังมีช่องโหว่', partial: 'แก้ได้บางส่วน', fixed: 'แก้แล้ว'};

function head(r, p) {
  return `HTTP/1.1 ${r.status} ${r.reason}\n` + r.headers.map(h => h.join(': ')).join('\n');
}

function showPage() {
  let p = path, r = get(p), hdr = `<b>GET ${esc(p)}</b>\n${mark(head(r))}`;
  if (r.location) { p = r.location; r = get(p); hdr += `\n\n<b>GET ${esc(p)}</b>\n${mark(head(r))}`; }
  $('url').textContent = `https://${T.host}${p}`;
  $('hdr').innerHTML = hdr;
  const f = $('view');
  f.onload = () => f.contentDocument.addEventListener('click', e => {
    const a = e.target.closest('a'); if (!a) return;
    e.preventDefault(); go(a.getAttribute('href'));
  });
  // เน้นเฉพาะลายเซ็นของ nginx ในหน้าที่ server สร้างเอง
  f.srcdoc = r.body.replace(/(<hr><center>)(.*?)(<\/center>)/, '$1<span style="background:#ffd9d2;outline:4px solid #ffd9d2">$2</span>$3');
  document.querySelectorAll('#paths button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === path));
}
function go(p) { path = p; showPage(); }

function showState() {
  const v = verdict();
  $('stage').dataset.state = v;
  $('state').textContent = words[v];
  $('using').textContent = live ? 'วิธีที่ใช้อยู่: ' + option(live).title : 'ค่าเริ่มต้นของ nginx';
  $('seen').innerHTML = T.seen(get).map(s => `<div class="${s.where ? '' : 'gone'}"><dt>${s.name}</dt><dd><span>${s.value}</span><small>${s.where ? 'เห็น' + s.where : 'มองไม่เห็นแล้ว'}</small></dd></div>`).join('');
  $('checks').innerHTML = T.checks(get).map(c => `<li><svg viewBox="0 0 24 24" role="img" aria-label="${c.ok ? 'ผ่าน' : 'ไม่ผ่าน'}"><circle cx="12" cy="12" r="12" fill="var(--${c.ok ? 'fixed' : 'vuln'})"/><path d="${c.ok ? 'M6.5 12.5l3.5 3.5 7.5-8' : 'M8 8l8 8M16 8l-8 8'}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg><b>${c.name}</b><span>${c.ok ? c.yes : c.no}</span></li>`).join('');
}

function showFiles() {
  const fs = option(pick).files, f = fs[file];
  $('names').innerHTML = fs.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="${i === file}">${x.name}</button>`).join('');
  $('code').innerHTML = (f.lines || f.text.trimEnd().split('\n')).map(l =>
    f.lines && l[0] === '+' ? `<span class="add">${esc(l.slice(1))}</span>` : `<span>${esc(l) || ' '}</span>`).join('');
  $('code').scrollTop = 0;
  $('copy').textContent = f.lines ? 'คัดลอกบรรทัดที่เพิ่ม' : 'คัดลอกไฟล์';
  const same = live === pick;
  $('deploy').disabled = same;
  $('deploy').textContent = same ? 'Deploy แล้ว' : 'Deploy';
}

function line(html, cls) {
  const s = document.createElement('div'); if (cls) s.className = cls;
  s.innerHTML = html; $('con').append(s); $('con').scrollTop = 1e6;
}
const probe = () => {
  line(`$ curl -sI https://${T.host}${T.probe}`, 'cmd');
  line(mark(head(get(T.probe))));
};

async function deploy() {
  const id = pick, me = ++run, o = option(id);
  $('deploy').disabled = true; $('deploy').textContent = 'กำลัง Deploy';
  $('con').textContent = '';
  const steps = [
    ...(o.before || []).map(c => [c]),
    ['sudo nginx -t', 'nginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful'],
    ['sudo systemctl reload nginx']];
  for (const [c, out] of steps) {
    line('$ ' + esc(c), 'cmd'); await wait(450); if (me !== run) return;
    if (out) { line(esc(out), 'ok'); await wait(450); if (me !== run) return; }
  }
  live = id; path = T.paths[0].path;
  probe(); showPage(); showState(); showFiles();
  if (innerWidth <= 900) { await wait(700); if (me === run) $('stage').scrollIntoView(); }
}

function reset() {
  run++; live = null; pick = T.options[0].id; file = 0; path = T.paths[0].path;
  $('opts').querySelector('input').checked = true;
  $('con').textContent = ''; probe(); showPage(); showState(); showFiles();
}

async function copy(btn, text) {
  const old = btn.textContent;
  try { await navigator.clipboard.writeText(text); btn.textContent = 'คัดลอกแล้ว'; }
  catch { btn.textContent = 'คัดลอกไม่ได้'; }
  setTimeout(() => { if (/^คัดลอก(แล้ว|ไม่ได้)$/.test(btn.textContent)) btn.textContent = old; }, 1500);
}

$('paths').innerHTML = T.paths.map(p => `<button type="button" data-p="${p.path}">${p.label}</button>`).join('');
$('paths').onclick = e => { const b = e.target.closest('button'); if (b) go(b.dataset.p); };
$('opts').insertAdjacentHTML('beforeend', T.options.map((o, i) => `<label class="opt"><input type="radio" name="opt" value="${o.id}" autocomplete="off"${i ? '' : ' checked'}><b>${o.title}${o.best ? '<em>แนะนำ</em>' : ''}</b><span>${o.note}</span></label>`).join(''));
$('opts').onchange = e => { run++; pick = e.target.value; file = 0; showFiles(); };
$('names').onclick = e => { const b = e.target.closest('button'); if (b) { file = +b.dataset.i; showFiles(); $('names').children[file].focus(); } };
$('copy').onclick = e => { const f = option(pick).files[file];
  copy(e.currentTarget, f.lines ? f.lines.filter(l => l[0] === '+').map(l => l.slice(1)).join('\n') + '\n' : f.text); };
$('deploy').onclick = deploy;
$('reset').onclick = reset;
document.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => copy(b, $(b.dataset.copy).textContent));
reset();
})();
