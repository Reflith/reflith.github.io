/* หัวข้อ: XSS ในแชต  ผลของ DOMPurify และการตัดคำว่า script คัดจากการรันจริง */
(() => {
const {page, diff, madeUp} = window.SHOP;
const t = 'โค้ดเป็นตัวอย่าง ผลของ DOMPurify 3.5 และการตัดคำว่า script คัดจากการรันจริง';
const ui = [{id: 'js', name: 'JavaScript', osName: 'ไม่ใช้ framework'}, {id: 'react', name: 'React', osName: 'JSX'}, {id: 'vue', name: 'Vue', osName: 'template'}]
  .map(s => ({...s, prompt: '$ ', tested: t, run: [['npm run build']]}));
const conf = `+import DOMPurify from 'dompurify';
+const SAFE = { ALLOWED_TAGS: ['b', 'i', 'a', 'br'], ALLOWED_ATTR: ['href'] };`;
const ways = {
  text: {js: [diff('chat.js')`
-bubble.innerHTML = message.text;
+bubble.textContent = message.text;`], react: [diff('Bubble.jsx')`
-<p dangerouslySetInnerHTML={{ __html: message.text }} />
+<p>{message.text}</p>`], vue: [diff('Bubble.vue')`
-<p v-html="message.text"></p>
+<p>{{ message.text }}</p>`]},
  purify: {js: [diff('chat.js')`
${conf}
-bubble.innerHTML = message.text;
+bubble.innerHTML = DOMPurify.sanitize(message.text, SAFE);`], react: [diff('Bubble.jsx')`
${conf}
-<p dangerouslySetInnerHTML={{ __html: message.text }} />
+<p dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(message.text, SAFE) }} />`], vue: [diff('Bubble.vue')`
${conf}
+const safe = computed(() => DOMPurify.sanitize(props.message.text, SAFE));
-<p v-html="message.text"></p>
+<p v-html="safe"></p>`]},
  filter: {js: [diff('chat.js')`
+message.text = message.text.replace(/<\/?script>/gi, '');
bubble.innerHTML = message.text;`], react: [diff('Bubble.jsx')`
+const text = message.text.replace(/<\/?script>/gi, '');
-<p dangerouslySetInnerHTML={{ __html: message.text }} />
+<p dangerouslySetInnerHTML={{ __html: text }} />`], vue: [diff('Bubble.vue')`
+const text = computed(() => props.message.text.replace(/<\/?script>/gi, ''));
-<p v-html="message.text"></p>
+<p v-html="text"></p>`]}};
const find = {js: 'grep -rnE "innerHTML|outerHTML|insertAdjacentHTML|document\\.write" src/', react: 'grep -rn "dangerouslySetInnerHTML" src/', vue: 'grep -rn "v-html" src/'};
const css = '.m{max-width:78%;padding:9px 14px;margin:0 0 9px;background:#fff;border:1px solid #e5d7bd;border-radius:12px;overflow-wrap:anywhere}.a{margin-left:auto;background:#8a3b12;color:#fff}.x{position:fixed;inset:0;background:rgb(0 0 0/.5);display:grid;place-items:center}.x div{width:360px;background:#fff;padding:18px 20px;border-radius:8px}';
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const chat = (msg, extra = '') => page(`<div class="m a">สวัสดีครับ มีอะไรให้ช่วยไหม</div><div class="m">${msg}</div>${extra}`, 'หน้าจอพนักงานตอบแชต', css);

(window.TOPICS ??= {})['chat-xss'] = Object.assign(P => {
  const attack = '<img src=x onerror="steal()">', bold = 'รับ <b>แก้วหู</b> 2 ใบค่ะ';
  const respond = (opt, path) => {
    const url = 'admin.shop.example.com/chat', plain = opt === 'text';
    if (path === '/bold') return {url, bold: !plain, body: chat(plain ? esc(bold) : bold), out: plain ? esc(bold) : bold};
    const runs = !opt || opt === 'filter';
    return {url, runs, out: runs ? attack : plain ? esc(attack) : '(ว่าง)',
      body: chat(runs ? '▧' : plain ? esc(attack) : '<small>(ข้อความว่าง)</small>', runs ? '<div class="x"><div><b>โค้ดของคนแปลกหน้าทำงานแล้ว</b><p style="margin:6px 0 0">ทำอะไรก็ได้ในชื่อพนักงานที่เปิดแชตนี้ เช่น อ่านแชตของลูกค้าทุกคน</p></div></div>' : '')};
  };
  return {
  title: 'ฝังโค้ดผ่าน<span class="nw">ข้อความแชต</span> (XSS)',
  foot: madeUp + P.tested,
  todo: [['หาจุดที่เอาข้อความไปแสดงเป็น HTML ให้ครบ ทั้งหน้าลูกค้า หน้าพนักงาน และอีเมลแจ้งเตือน', find[P.id]],
    ['ถ้าใช้ DOMPurify ให้ติดตั้งก่อน', 'npm install dompurify'], ['build ใหม่ แล้ว deploy', 'npm run build'],
    ['ส่ง <code>&lt;img src=x onerror=alert(1)&gt;</code> ในแชตของเครื่องทดสอบ ทั้งเป็นข้อความลูกค้าและสั่งให้บอตพูดตาม ต้องไม่มีกล่องเด้งขึ้นมา'],
    ['ตั้ง cookie ของ session เป็น <code>HttpOnly; Secure; SameSite=Lax</code> จะได้ขโมยไปใช้ต่อยากขึ้น']],
  notes: [['คำตอบของบอตก็เชื่อไม่ได้', 'คนสั่งให้บอตพ่น HTML ออกมาได้ ต้องจัดการเหมือนข้อความจากคนแปลกหน้า'],
    ['แปลง Markdown เป็น HTML', 'ตัวแปลงส่วนใหญ่ปล่อย HTML ผ่านมาด้วย ให้ผ่าน DOMPurify หลังแปลง ไม่ใช่ก่อนแปลง'],
    ['ทำความสะอาดตอนบันทึกอย่างเดียว', 'ข้อความเก่าในฐานข้อมูลยังอันตรายอยู่ ต้องจัดการตอนแสดงผลทุกครั้ง']],
  paths: [{path: '/attack', label: 'ลูกค้าส่งข้อความที่มีโค้ด'}, {path: '/bold', label: 'ข้อความปกติที่มีตัวหนา'}],
  before: {text: 'หน้าแชตเอาข้อความไปแสดงเป็น HTML โค้ดที่แฝงมาจึงทำงาน',
    see: {'/attack': ['bad', 'โค้ดทำงานในจอของพนักงาน'], '/bold': ['ok', 'แสดงตัวหนาได้']}},
  options: [
    {id: 'text', best: true, title: 'แสดงเป็นข้อความธรรมดา', note: 'เหมาะกับแชตที่ไม่ต้องมีตัวหนาหรือลิงก์',
     result: 'ทุกอย่างที่ส่งมาเป็นแค่ตัวหนังสือ ไม่มีอะไรทำงานได้',
     see: {'/attack': ['ok', 'เห็นเป็นตัวหนังสือ ไม่ทำงาน'], '/bold': ['warn', 'ตัวหนาแสดงเป็นตัวหนังสือ']}, files: ways.text[P.id]},
    {id: 'purify', title: 'กรองด้วย DOMPurify', note: 'เก็บตัวหนาและลิงก์ไว้ ตัดที่เหลือทิ้ง',
     result: 'โค้ดโดนตัดออก ส่วนตัวหนายังแสดงได้ ต้องคอยอัปเดต DOMPurify',
     see: {'/attack': ['ok', 'โค้ดโดนตัดทิ้งทั้งหมด'], '/bold': ['ok', 'แสดงตัวหนาได้']}, files: ways.purify[P.id], run: [['npm install dompurify'], ['npm run build']]},
    {id: 'filter', useless: true, title: 'ตัดคำว่า script ทิ้ง', note: 'กรองเองด้วยการแทนที่ข้อความ',
     result: 'โค้ดไม่จำเป็นต้องใช้ script จึงยังทำงานได้เหมือนเดิม',
     see: {'/attack': ['bad', 'ใช้ onerror ของรูปแทนได้'], '/bold': ['ok', 'แสดงตัวหนาได้']}, files: ways.filter[P.id]}],
  respond,
  checks: get => [{name: 'โค้ดไม่ทำงาน', ok: !get('/attack').runs}],
  compare: {title: 'HTML ที่ไปถึงหน้าจอพนักงาน', text: id => `<p>${respond(id, '/attack').out}</p>\n<p>${respond(id, '/bold').out}</p>`},
  leaks: /&lt;img.*?&gt;/g
  };
}, {systems: ui});
})();
