/* ตัวขับหน้าแก้ไข ใช้ร่วมกันทุกหัวข้อ เนื้อหาอยู่ใน topics/
   mountLab(main, หัวข้อ) วาดหน้าใหม่ทุกครั้งที่เข้ามา
   หน้าจอเดียวไม่สลับ: 1 เลือกวิธีแก้, 2 กด Deploy, 3 ดูผล อยากลองวิธีอื่นก็เลือกใหม่แล้ว Deploy ซ้ำ
   ทุกอย่างอยู่ในหน่วยความจำของหน้านี้ F5 แล้วกลับไปจุดที่มีช่องโหว่
   topic = ฟังก์ชันที่รับระบบที่เลือก แล้วคืนเนื้อหาของหัวข้อสำหรับระบบนั้น
   topic.systems = ระบบที่เลือกได้ในหัวข้อนี้ ถ้าไม่ใส่ใช้ SHOP.systems ถ้ามีตัวเดียวจะไม่โชว์ปุ่มเลือก
   fix = วิธีแก้จาก ?fix= ใน URL เปิดมาแล้วเห็นผลของวิธีนั้นเลย
   on = ระบบจาก ?on= ใน URL
   setQuery = แก้ ?fix= และ ?on= ใน URL ให้ตรงกับสิ่งที่เห็น */
window.mountLab = (root, topic, {fix, on, setQuery}) => {
const systems = topic.systems || window.SHOP.systems, P = systems.find(s => s.id === (on || fix && 'laravel')) || systems[0], T = topic(P);
const dropFix = () => setQuery({fix: null, on: P === systems[0] ? null : P.id});
setQuery({on: P === systems[0] && !fix ? null : P.id});
const $ = id => document.getElementById(id);
const esc = s => s.replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

// หลักไมล์ของหน้า: [ชื่อ, id ของจุดที่ไป] สามข้อแรกเดินตามการกด ที่เหลือเดินตามการเลื่อนหน้า
const miles = [['เลือกวิธีแก้', 'opts'], ['กด Deploy', 'n2'], ['ดูผล', 'stage'], ['ไฟล์และคำสั่ง', 'files'], ['เทียบก่อนและหลัง', 'diff'], ['เรื่องที่มักพลาด', 'miss']];
// วิธีที่แนะนำอยู่บนสุดเสมอ
const options = [...T.options].sort((a, b) => !!b.best - !!a.best);
const compare = T.compare || {title: 'header ที่คนนอกเห็น', text: id => head(T.respond(id, T.paths[0].path))};
const head = r => `HTTP/1.1 ${r.status} ${r.reason}\n` + r.headers.map(h => h.join(': ')).join('\n');

// โครงหน้าเหมือนกันทุกหัวข้อ เปลี่ยนแค่ข้อมูลใน TOPICS
root.innerHTML = `<nav class="rail" id="rail" data-state="vuln" aria-label="ขั้นตอนในหน้านี้"><ol>${miles.map(([name], i) =>
  `<li><a><i>${i + 1}</i><span>${name}</span></a></li>`).join('')}</ol><p><a href="#brief">อ่านคำอธิบาย</a></p></nav>
<div class="lab"><div class="bench">
<section class="work" aria-label="แก้ไข">
  <h2 class="name" tabindex="-1">${T.title}</h2>
  <fieldset id="systems" class="systems${systems.length > 5 ? ' many' : ''}"${systems.length > 1 ? '' : ' hidden'}><legend>ดูตัวอย่างของ</legend><div>${systems.map(s =>
    `<label><input type="radio" name="system" value="${s.id}" autocomplete="off"${s === P ? ' checked' : ''}><b>${s.name}</b>${s.osName}</label>`).join('')}</div></fieldset>
  <fieldset id="opts"><legend class="step now" id="n1"><i>1</i>เลือกวิธีแก้</legend>${options.map(o =>
    `<label class="option"><input type="radio" name="opt" value="${o.id}" autocomplete="off"><span><b>${o.title}${o.best ? ' <em class="best">แนะนำ</em>' : ''}</b>${o.note}</span><em class="tag"></em></label>`).join('')}</fieldset>
  <h2 class="step" id="n2"><i>2</i>กด Deploy</h2>
  <button class="btn big" type="button" id="deploy" disabled>Deploy</button>
  <pre class="console" id="run" tabindex="0" role="log" aria-label="บรรทัดที่เพิ่มและ console จำลอง"></pre>
</section>
<section class="stage" id="stage" data-state="vuln" aria-label="ผล"><reflith-strata></reflith-strata>
  <p class="step" id="n3"><i>3</i>ดูผล</p>
  <div role="status"><h2 id="state"></h2><p class="why" id="why"></p></div>
  <div class="two" id="two">${T.paths.map(p =>
    `<div><h3>${p.label}</h3><div class="browser"><div class="bar"><i></i><i></i><i></i><div class="url"></div></div><div class="view"></div><div class="verdict"></div></div></div>`).join('')}</div>
  <div class="after" id="after" hidden><a href="#files">เอาวิธีนี้ไปใช้กับเครื่องจริง</a><button type="button" id="share">คัดลอกลิงก์ผลลัพธ์นี้</button><button type="button" id="reset">กลับไปดูตอนยังไม่แก้</button></div>
</section></div>
<div id="take" hidden>
<div class="section" id="files"><div class="wrap apply">
  <section><h2>ไฟล์ที่ต้องแก้</h2><div class="file"><header><div id="names"></div><button type="button" class="copy" id="copy"></button></header><pre id="code" tabindex="0" aria-label="เนื้อไฟล์"></pre></div></section>
  <section><h2>ทำบนเครื่องจริง</h2><ol class="todo">${T.todo.map(([text, cmd]) =>
    `<li>${text}${cmd ? `<div class="command"><code>${esc(cmd)}</code><button type="button">คัดลอก</button></div>` : ''}</li>`).join('')}</ol></section>
</div></div>
<section class="section alt" id="diff"><div class="wrap"><h2>${compare.title}</h2><div class="cols"><div><h3>ก่อนแก้</h3><pre class="output" id="h0"></pre></div><div><h3>หลังแก้</h3><pre class="output" id="h1"></pre></div></div></div></section>
<section class="section" id="miss"><div class="wrap"><h2>เรื่องที่มักพลาด</h2><ul class="notes cols">${T.notes.map(([head, text]) => `<li><b>${head}</b>${text}</li>`).join('')}</ul></div></section>
</div></div>`;
const mark = s => {
  let out = '', at = 0;
  for (const m of s.matchAll(T.leaks)) { out += esc(s.slice(at, m.index)) + '<mark>' + esc(m[0]) + '</mark>'; at = m.index + m[0].length; }
  return out + esc(s.slice(at));
};
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
// ถ้าผู้ใช้ออกจากหน้ากลางคัน ให้หยุดรอตลอดไป งานที่ค้างจึงไม่ไปยุ่งกับหน้าอื่น
const wait = ms => new Promise(r => setTimeout(() => root.isConnected && r(), still ? 0 : ms));

let live = null, pick = null, file = 0, now = 1, hold = null;
const option = id => T.options.find(o => o.id === id);
// useless = วิธีที่คนชอบใช้แต่ไม่ได้ปิดช่องโหว่เลย
const verdict = id => !id || option(id).useless ? 'vuln' : T.checks(p => T.respond(id, p)).every(c => c.ok) ? 'fixed' : 'partial';
const words = {vuln: 'ยังมีช่องโหว่', partial: 'แก้ได้บางส่วน', fixed: 'แก้แล้ว'};
const icons = {
  ok: ['ผ่าน', 'fixed', 'M6.5 12.5l3.5 3.5 7.5-8', '#fff'],
  bad: ['ยังหลุด', 'vuln', 'M8 8l8 8M16 8l-8 8', '#fff'],
  warn: ['ต้องระวัง', 'partial', 'M12 6v7M12 17v.1', '#fff']};
const icon = k => { const [label, color, d, line] = icons[k];
  return `<svg viewBox="0 0 24 24" role="img" aria-label="${label}"><circle cx="12" cy="12" r="12" fill="var(--${color})"/><path d="${d}" fill="none" stroke="${line}" stroke-width="2.6" stroke-linecap="round"/></svg>`; };

// วงปากกาแดงรอบลายเซ็นของ server ในหน้าที่ server สร้างเอง
const ring = `<style>.leak{position:relative;display:inline-block;padding:8px 14px}.leak svg{position:absolute;inset:-2px -8px;width:calc(100% + 16px);height:calc(100% + 4px);overflow:visible}.leak path{fill:none;stroke:#d3321a;stroke-width:3;stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:1;animation:d .6s .5s ease-out forwards}@keyframes d{to{stroke-dashoffset:0}}@media(prefers-reduced-motion:reduce){.leak path{animation:none;stroke-dashoffset:0}}</style>`;
const circle = body => { const out = body.replace(/(<hr><center>|<x-leak>)(.*?)(<\/center>|<\/x-leak>)/g,
  '$1<span class="leak">$2<svg viewBox="0 0 210 60" preserveAspectRatio="none"><path pathLength="1" d="M14 38C4 16 60 3 112 5s90 12 84 30-58 23-104 21S16 50 20 30"/></svg></span>$3');
  return out === body ? body : ring + out; };

function step(n) { now = n; hold = null; for (const i of [1, 2, 3]) $('n' + i).classList.toggle('now', i === n); track(); }

// ราง: เส้นเติมตามการกดในสามข้อแรก แล้วเติมต่อตามตำแหน่งที่เลื่อนถึง
function track() {
  const max = document.documentElement.scrollHeight - innerHeight;
  let at = now - 1, fill = at;
  if (live) {
    // จุดอ่านเลื่อนจากขอบบนไปขอบล่างของจอตามการเลื่อน ข้อสุดท้ายที่สั้นจึงไปถึงได้เสมอ
    const base = root.getBoundingClientRect().top + scrollY;
    const y = base + (scrollY - base) * (1 + innerHeight / Math.max(max - base, 1)) + 1;
    const tops = miles.slice(3).map(m => $(m[1]).getBoundingClientRect().top + scrollY);
    const n = tops.filter(t => y >= t).length;
    const from = n ? tops[n - 1] : base, to = tops[n];
    if (n) at = n + 2;
    fill = at + (to ? Math.min(Math.max((y - from) / (to - from), 0), 1) * (n ? 1 : 3 - at) : 0);
  }
  if (hold != null) at = fill = hold;
  $('rail').style.setProperty('--fill', fill / (miles.length - 1));
  $('rail').querySelectorAll('li a').forEach((a, i) => {
    if (i < 3 || live) a.href = '#' + miles[i][1]; else a.removeAttribute('href');
    a.classList.toggle('done', i < at);
    if (i === at) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
  });
}

function showResult() {
  const v = verdict(live), src = live ? option(live) : T.before;
  $('stage').dataset.state = $('rail').dataset.state = v;
  $('state').textContent = words[v];
  $('why').textContent = live ? src.result : src.text;
  T.paths.forEach((p, i) => {
    const r = T.respond(live, p.path), box = $('two').children[i], [level, text] = src.see[p.path];
    box.querySelector('.url').textContent = r.url || window.SHOP.host + (r.location || p.path);
    let view;
    if (r.text != null) {
      view = document.createElement('pre'); view.tabIndex = 0; view.setAttribute('aria-label', p.label); view.innerHTML = mark(r.text);
    } else {
      // สร้าง iframe ใหม่แทนการแก้ srcdoc เพราะการแก้จะเพิ่มประวัติให้ปุ่มย้อนกลับ
      view = document.createElement('iframe'); view.title = 'หน้าเว็บจำลอง ' + p.label; view.setAttribute('sandbox', ''); view.inert = true;
      view.srcdoc = circle((r.location ? T.respond(live, r.location) : r).body);
    }
    box.querySelector('.view').replaceChildren(view);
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
  for (const f of option(pick).files.filter(f => f.lines)) {
    add('# แก้ใน ' + f.name);
    for (const l of f.lines) if (/^[+-]/.test(l)) add(l[0] + ' ' + l.slice(1).trim(), l[0] === '+' ? 'ok' : 'cut');
  }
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
  $('opts').disabled = $('systems').disabled = true;
  for (const c of o.before || []) { add(P.prompt + c, 'cmd'); await wait(300); }
  for (const [cmd, out] of o.run || T.run || P.run) { add(P.prompt + cmd, 'cmd'); await wait(300); if (out) { add(out); await wait(250); } }
  step(3);
  if (innerWidth <= 860) $('stage').scrollIntoView();
  const views = document.querySelectorAll('.view');
  views.forEach(v => v.classList.add('loading')); await wait(650);
  land(); if (live !== fix) dropFix();
  await wait(80); views.forEach(v => v.classList.remove('loading'));
  $('opts').disabled = $('systems').disabled = false; b.textContent = 'Deploy แล้ว';
}

// แสดงผลของวิธีที่เลือก ใช้ทั้งหลัง Deploy และตอนเปิดจากลิงก์ผลลัพธ์
function land() {
  live = pick; file = 0; showResult();
  const v = verdict(live);
  $('opts').querySelector(`[value=${live}]`).closest('label').querySelector('.tag').outerHTML = `<em class="tag ${v}">${words[v]}</em>`;
  $('after').hidden = $('take').hidden = false;
  showFiles();
  $('h0').innerHTML = mark(compare.text(null)); $('h1').innerHTML = mark(compare.text(live));
  track();
}
function reset() {
  live = pick = null;
  $('opts').querySelectorAll('input').forEach(i => i.checked = false);
  $('after').hidden = $('take').hidden = true;
  $('deploy').disabled = true; $('deploy').textContent = 'Deploy'; $('deploy').classList.remove('ready');
  showResult(); preview(); step(1); dropFix();
  $('stage').scrollIntoView({block: 'nearest'}); $('opts').querySelector('input').focus({preventScroll: true});
}

function showFiles() {
  const fs = option(live).files, f = fs[file];
  $('names').innerHTML = fs.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="${i === file}">${x.name}</button>`).join('');
  $('code').innerHTML = (f.lines || f.text.trimEnd().split('\n')).map(l =>
    f.lines && /^[+-]/.test(l) ? `<span class="${l[0] === '+' ? 'add' : 'cut'}">${esc(l.slice(1))}</span>` : `<span>${esc(l) || ' '}</span>`).join('');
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
$('share').onclick = e => copy(e.currentTarget, `${location.origin}${location.pathname}?fix=${live}${systems.length > 1 ? '&on=' + P.id : ''}`);
// เปลี่ยนระบบ: วาดใหม่ทั้งหน้าด้วยเนื้อหาของระบบนั้น ถ้าดูผลอยู่ ให้เห็นผลของวิธีเดียวกันต่อเลย
$('systems').onchange = e => {
  const y = scrollY;
  if (live !== fix) dropFix();
  window.mountLab(root, topic, {fix: live, on: e.target.value, setQuery});
  $('systems').querySelector(':checked').focus({preventScroll: true}); scrollTo({top: y, behavior: 'instant'});
};
$('reset').onclick = reset;
$('rail').onclick = e => {
  const a = e.target.closest('li a[href]'); if (!a) return;
  e.preventDefault();
  const i = [...$('rail').querySelectorAll('li a')].indexOf(a);
  if (i > 2 || live) { hold = i; track(); }
  $(miles[i][1]).scrollIntoView();
  if (i === 0) $('opts').querySelector(':checked, input').focus({preventScroll: true});
};
// หน้านี้ถูกสลับออกหรือวาดใหม่แล้วให้เลิกฟัง
root.stop?.();
const gone = new AbortController();
root.stop = () => gone.abort();
const listen = (type, f) => addEventListener(type, () => root.isConnected ? f() : gone.abort(), {passive: true, signal: gone.signal});
let tick = 0;
const later = () => { cancelAnimationFrame(tick); tick = requestAnimationFrame(() => root.isConnected && !gone.signal.aborted && track()); };
listen('scroll', later); listen('resize', later);
for (const t of ['wheel', 'touchmove', 'keydown']) listen(t, () => { hold = null; });

$('foot').textContent = T.foot;
showResult(); preview(); track();
if (fix && option(fix)) {
  $('opts').querySelector(`[value=${fix}]`).checked = true;
  pick = fix; land(); choose(fix);
} else if (fix) dropFix();
};
