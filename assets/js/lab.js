/* ตัวขับหน้าแก้ไข ใช้ร่วมกันทุกหัวข้อ เนื้อหาอยู่ใน topics/
   mountLab(main, หัวข้อ) วาดหน้าใหม่ทุกครั้งที่เข้ามา
   หน้าจอเดียวไม่สลับ: 1 เลือกวิธีแก้, 2 กด Deploy, 3 ดูผล อยากลองวิธีอื่นก็เลือกใหม่แล้ว Deploy ซ้ำ
   ทุกอย่างอยู่ในหน่วยความจำของหน้านี้ F5 แล้วกลับไปจุดที่มีช่องโหว่ */
window.mountLab = (root, T) => {
const $ = id => document.getElementById(id);
const esc = s => s.replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

// โครงหน้าเหมือนกันทุกหัวข้อ เปลี่ยนแค่ข้อมูลใน TOPIC
root.innerHTML = `<div class="bench">
<section class="work" aria-label="แก้ไข">
  <h1>${T.title}</h1>
  <p class="soft">เลือกวิธีแก้ กด Deploy แล้วดูว่าหน้าเว็บเปลี่ยนไปอย่างไร</p>
  <fieldset id="opts"><legend class="step now" id="n1"><i>1</i>เลือกวิธีแก้</legend>${T.options.map(o =>
    `<label class="option"><input type="radio" name="opt" value="${o.id}" autocomplete="off"><span><b>${o.title}</b>${o.note}</span><em class="tag"></em></label>`).join('')}</fieldset>
  <h2 class="step" id="n2"><i>2</i>กด Deploy</h2>
  <button class="btn big" type="button" id="deploy" disabled>Deploy</button>
  <pre class="console" id="run" tabindex="0" role="log" aria-label="บรรทัดที่เพิ่มและ console จำลอง"></pre>
</section>
<section class="stage" id="stage" data-state="vuln" aria-label="ผล"><reflith-strata></reflith-strata>
  <p class="step" id="n3"><i>3</i>ดูผล</p>
  <div role="status"><h2 id="state"></h2><p class="why" id="why"></p></div>
  <div class="two" id="two">${T.paths.map(p =>
    `<div><h3>${p.label}</h3><div class="browser"><div class="bar"><i></i><i></i><i></i><div class="url"></div></div><div class="view"><iframe title="หน้าเว็บจำลอง ${p.label}" sandbox inert></iframe></div><div class="verdict"></div></div></div>`).join('')}</div>
  <a class="use" href="#take" id="use" hidden>เอาวิธีนี้ไปใช้กับเครื่องจริง</a>
</section></div>
<div id="take" hidden>
<div class="section"><div class="wrap apply">
  <section><h2>ไฟล์ที่ต้องแก้</h2><div class="file"><header><div id="names"></div><button type="button" class="copy" id="copy"></button></header><pre id="code" tabindex="0" aria-label="เนื้อไฟล์"></pre></div></section>
  <section><h2>ทำบนเครื่องจริง</h2><ol class="todo">${T.todo.map(([text, cmd]) =>
    `<li>${text}${cmd ? `<div class="command"><code>${esc(cmd)}</code><button type="button">คัดลอก</button></div>` : ''}</li>`).join('')}</ol></section>
</div></div>
<section class="section alt"><div class="wrap"><h2>header ที่คนนอกเห็น</h2><div class="cols"><div><h3>ก่อนแก้</h3><pre class="output" id="h0"></pre></div><div><h3>หลังแก้</h3><pre class="output" id="h1"></pre></div></div></div></section>
<section class="section"><div class="wrap"><h2>เรื่องที่มักพลาด</h2><ul class="notes cols">${T.notes.map(([head, text]) => `<li><b>${head}</b>${text}</li>`).join('')}</ul></div></section>
</div>`;
const mark = s => esc(s).replace(T.leaks, '<mark>$&</mark>');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
// ถ้าผู้ใช้ออกจากหน้ากลางคัน ให้หยุดรอตลอดไป งานที่ค้างจึงไม่ไปยุ่งกับหน้าอื่น
const wait = ms => new Promise(r => setTimeout(() => root.isConnected && r(), still ? 0 : ms));

let live = null, pick = null, file = 0;
const option = id => T.options.find(o => o.id === id);
const verdict = id => !id ? 'vuln' : T.checks(p => T.respond(id, p)).every(c => c.ok) ? 'fixed' : 'partial';
const words = {vuln: 'ยังมีช่องโหว่', partial: 'แก้ได้บางส่วน', fixed: 'แก้แล้ว'};
const icons = {
  ok: ['ผ่าน', 'fixed', 'M6.5 12.5l3.5 3.5 7.5-8', '#fff'],
  bad: ['ยังหลุด', 'vuln', 'M8 8l8 8M16 8l-8 8', '#fff'],
  warn: ['ต้องระวัง', 'partial', 'M12 6v7M12 17v.1', '#fff']};
const icon = k => { const [label, color, d, line] = icons[k];
  return `<svg viewBox="0 0 24 24" role="img" aria-label="${label}"><circle cx="12" cy="12" r="12" fill="var(--${color})"/><path d="${d}" fill="none" stroke="${line}" stroke-width="2.6" stroke-linecap="round"/></svg>`; };

// วงปากกาแดงรอบลายเซ็นของ server ในหน้าที่ server สร้างเอง
const ring = `<style>.leak{position:relative;display:inline-block;padding:8px 14px}.leak svg{position:absolute;inset:-2px -8px;width:calc(100% + 16px);height:calc(100% + 4px);overflow:visible}.leak path{fill:none;stroke:#d3321a;stroke-width:3;stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:1;animation:d .6s .5s ease-out forwards}@keyframes d{to{stroke-dashoffset:0}}@media(prefers-reduced-motion:reduce){.leak path{animation:none;stroke-dashoffset:0}}</style>`;
const circle = body => /<hr><center>/.test(body) ? ring + body.replace(/(<hr><center>)(.*?)(<\/center>)/,
  '$1<span class="leak">$2<svg viewBox="0 0 210 60" preserveAspectRatio="none"><path pathLength="1" d="M14 38C4 16 60 3 112 5s90 12 84 30-58 23-104 21S16 50 20 30"/></svg></span>$3') : body;

function step(n) { for (const i of [1, 2, 3]) $('n' + i).classList.toggle('now', i === n); }

function showResult() {
  const v = verdict(live), src = live ? option(live) : T.before;
  $('stage').dataset.state = v;
  $('state').textContent = words[v];
  $('why').textContent = live ? src.result : src.text;
  T.paths.forEach((p, i) => {
    const r = T.respond(live, p.path), end = r.location ? T.respond(live, r.location) : r;
    const box = $('two').children[i], [level, text] = src.see[p.path];
    box.querySelector('.url').textContent = T.host + (r.location || p.path);
    // สร้าง iframe ใหม่แทนการแก้ srcdoc เพราะการแก้จะเพิ่มประวัติให้ปุ่มย้อนกลับ
    const old = box.querySelector('iframe'), f = old.cloneNode();
    f.srcdoc = circle(end.body); old.replaceWith(f);
    box.querySelector('.verdict').innerHTML = icon(level) + `<span>${text}</span>`;
  });
}

function add(text, cls) {
  const d = document.createElement('div'); d.className = cls || ''; d.textContent = text;
  $('run').append(d); $('run').scrollTop = 1e6;
}
function preview() {
  $('run').textContent = '';
  if (!pick) return add('เลือกวิธีแก้ก่อน แล้วบรรทัดที่ต้องเพิ่มจะขึ้นตรงนี้', 'hint');
  const f = option(pick).files[0];
  add('# เพิ่มใน ' + f.name);
  for (const l of f.lines.filter(l => l[0] === '+')) add('+ ' + l.slice(1).trim(), 'ok');
  $('run').scrollTop = 0;
}

function choose(id) {
  pick = id; preview();
  const same = pick === live, b = $('deploy');
  b.disabled = same; b.textContent = same ? 'Deploy แล้ว' : 'Deploy';
  b.classList.toggle('ready', !same);
  step(same ? 3 : 2);
}

async function deploy() {
  const o = option(pick), b = $('deploy');
  b.disabled = true; b.classList.remove('ready'); b.textContent = 'กำลัง Deploy';
  $('opts').disabled = true;
  for (const c of o.before || []) { add('$ ' + c, 'cmd'); await wait(300); }
  add('$ sudo nginx -t', 'cmd'); await wait(400);
  add('nginx: configuration file /etc/nginx/nginx.conf test is successful'); await wait(300);
  add('$ sudo systemctl reload nginx', 'cmd'); await wait(300);
  step(3);
  if (innerWidth <= 860) $('stage').scrollIntoView();
  const views = document.querySelectorAll('.view');
  views.forEach(v => v.classList.add('loading')); await wait(650);
  live = pick; file = 0; showResult();
  await wait(80); views.forEach(v => v.classList.remove('loading'));
  const v = verdict(live);
  $('opts').querySelector(`[value=${live}]`).closest('label').querySelector('em').outerHTML = `<em class="tag ${v}">${words[v]}</em>`;
  $('opts').disabled = false; b.textContent = 'Deploy แล้ว';
  $('use').hidden = $('take').hidden = false;
  showFiles();
  const head = id => { const r = T.respond(id, T.paths[0].path); return `HTTP/1.1 ${r.status} ${r.reason}\n` + r.headers.map(h => h.join(': ')).join('\n'); };
  $('h0').innerHTML = mark(head(null)); $('h1').innerHTML = mark(head(live));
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

$('opts').onchange = e => choose(e.target.value);
$('deploy').onclick = deploy;
$('names').onclick = e => { const b = e.target.closest('button'); if (b) { file = +b.dataset.i; showFiles(); $('names').children[file].focus(); } };
$('copy').onclick = e => { const f = option(live).files[file];
  copy(e.currentTarget, f.lines ? f.lines.filter(l => l[0] === '+').map(l => l.slice(1)).join('\n') + '\n' : f.text); };
document.querySelectorAll('.command button').forEach(b => b.onclick = () => copy(b, b.previousElementSibling.textContent));
$('foot').textContent = T.foot;
showResult(); preview();
};
