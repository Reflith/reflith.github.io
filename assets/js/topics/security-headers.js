/* หัวข้อ: ไม่มี security headers
   header คัดจากการรัน nginx/1.24.0 จริง ผลในหน้าจำลองคำนวณจาก header ที่ตอบ */
(() => {
const {host, nginx} = window.SHOP;
const H = {
  nosniff: ['X-Content-Type-Options', 'nosniff'], frame: ['X-Frame-Options', 'DENY'],
  ref: ['Referrer-Policy', 'strict-origin-when-cross-origin'],
  csp: ['Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'"],
  watch: ['Content-Security-Policy-Report-Only', "default-src 'self'"]};
const basic = [H.nosniff, H.frame, H.ref];
const set = {basic, report: [...basic, H.watch], csp: [...basic, H.csp]};
const conf = list => [{name: 'shop.conf', lines: ['server {', '    listen 443 ssl;', `    server_name ${host};`, '', ...list.map(([k, v]) => `+    add_header ${k} "${v}" always;`), '', '    # ค่าเดิมที่เหลือ', '}']}];

const css = '<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;font:18px/1.5 sans-serif;color:#2b2622}h1{font-size:25px;margin:0 0 8px}p{margin:0 0 8px}';
const lure = blocked => `${css}body{background:#fff6c9;padding:16px 22px;text-align:center}.f{position:relative;height:140px;max-width:440px;margin:8px auto 0;border:2px dashed #8a3b12;background:#fbf3e4;display:grid;place-content:center}.f b{display:block;padding:12px 30px;background:#8a3b12;color:#fff;border-radius:6px}.f small{position:absolute;left:8px;top:5px;color:#8a3b12}.no{border:1px solid #c9ccd1;background:#f1f2f4;color:#474b50}</style><h1>กดรับคูปอง 500 บาท</h1>${blocked
  ? `<div class="f no">${host}<br>refused to connect.</div>`
  : `<div class="f"><small>หน้าร้านเราที่ถูกซ้อนไว้ใต้ปุ่ม</small><b>ยืนยันสั่งซื้อ</b></div>`}`;
const review = blocked => `${css}body{background:#fbf3e4}header{padding:12px 24px;background:#8a3b12;color:#fff;font-weight:bold}main{padding:16px 24px}.r{padding:8px 12px;background:#fff;border-radius:6px;margin-bottom:8px}.x{position:fixed;inset:0;background:rgb(0 0 0/.5);display:grid;place-items:center}.x div{width:340px;background:#fff;padding:20px;border-radius:8px}.x i{display:block;height:38px;border:1px solid #aaa;border-radius:4px;margin:8px 0}</style>
<header>ร้านแก้วดินเผา</header><main><h1>รีวิวแก้วหู</h1><div class="r">สีสวยตรงปก ส่งไวมาก</div><div class="r">ชอบครับ</div></main>${blocked ? '' : '<div class="x"><div><b>หมดเวลาใช้งาน ใส่รหัสผ่านอีกครั้ง</b><i></i><small>กล่องปลอมจาก script ในรีวิว</small></div></div>'}`;

(window.TOPICS ??= {})['security-headers'] = {
  title: 'ไม่มี security headers',
  foot: 'ร้านค้าและโดเมนในหน้านี้เป็นเรื่องสมมติ header จำลองจาก nginx 1.24.0 บน Ubuntu',
  todo: [
    ['เปิด CSP แบบ Report-Only ก่อน แล้วไล่ใช้งานทุกหน้า ดูใน console ของเบราว์เซอร์ว่ามีอะไรจะโดนบล็อกบ้าง'],
    ['เพิ่มแหล่งที่เว็บใช้จริงลงใน CSP เช่น <code>script-src \'self\' https://cdn.example</code>'],
    ['ตรวจ config ก่อน ผ่านแล้วค่อย reload', 'sudo nginx -t && sudo systemctl reload nginx'],
    ['ดูว่า header มาครบ', 'curl -sI https://your-domain.example/ | grep -iE "content-security|x-frame|x-content|referrer"']],
  notes: [
    ['CSP ทำเว็บตัวเองพังได้', '<code>default-src \'self\'</code> บล็อก script และ style ที่เขียนฝังในหน้า รวมถึงของจากเว็บอื่น จึงต้องลองแบบ Report-Only ก่อน'],
    ['location ที่มี add_header ของตัวเอง', 'nginx จะไม่รับ <code>add_header</code> จากชั้นนอกมาด้วย header ชุดนี้จะหายทั้งชุด ต้องใส่ซ้ำ'],
    ['มีหน้าที่ต้องให้เว็บอื่นฝัง', 'เปลี่ยน <code>frame-ancestors</code> เป็นชื่อเว็บที่อนุญาต และเอา <code>X-Frame-Options</code> ออกจากหน้านั้น']],
  host, run: nginx,
  paths: [{path: '/frame', label: 'เว็บอื่นเอาหน้าเราไปซ้อน'}, {path: '/review', label: 'มีคนฝัง script ในรีวิว'}],
  before: {text: 'เบราว์เซอร์ไม่รู้ว่าต้องห้ามอะไร จึงยอมให้ทำได้ทั้งสองแบบ',
    see: {'/frame': ['bad', 'ลูกค้าโดนหลอกให้กดสั่งซื้อ'], '/review': ['bad', 'script ทำงาน หลอกเอารหัสผ่านได้']}},
  options: [
    {id: 'basic', title: 'ใส่ header พื้นฐาน 3 ตัว', note: 'เพิ่มได้เลย แทบไม่กระทบหน้าเว็บเดิม',
     result: 'เว็บอื่นเอาหน้าเราไปซ้อนไม่ได้แล้ว แต่ script แปลกปลอมยังทำงาน',
     see: {'/frame': ['ok', 'เบราว์เซอร์ไม่ยอมให้ซ้อน'], '/review': ['bad', 'script ยังทำงาน']}, files: conf(set.basic)},
    {id: 'report', title: 'header พื้นฐาน และลอง CSP ก่อน', note: 'CSP แบบ Report-Only แจ้งเตือนแต่ยังไม่บล็อก',
     result: 'รู้แล้วว่ามีอะไรผิดปกติ แต่ยังไม่ได้ห้าม',
     see: {'/frame': ['ok', 'เบราว์เซอร์ไม่ยอมให้ซ้อน'], '/review': ['warn', 'script ยังทำงาน แต่มีแจ้งเตือน']}, files: conf(set.report)},
    {id: 'csp', best: true, title: 'header พื้นฐาน และบังคับใช้ CSP', note: 'อนุญาตเฉพาะ script จากเว็บเราเอง',
     result: 'ซ้อนหน้าไม่ได้ และ script ที่แอบฝังมาไม่ทำงาน',
     see: {'/frame': ['ok', 'เบราว์เซอร์ไม่ยอมให้ซ้อน'], '/review': ['ok', 'script ถูกบล็อก']}, files: conf(set.csp)}],
  respond(opt, path) {
    const headers = [['Server', 'nginx'], ['Content-Type', 'text/html'], ['Connection', 'keep-alive'], ...(set[opt] || [])];
    const has = k => headers.some(h => h[0] === k);
    const framed = !has('X-Frame-Options') && !has('Content-Security-Policy'), runs = !has('Content-Security-Policy');
    return {status: 200, reason: 'OK', headers, framed, runs,
      url: path === '/frame' ? 'coupon.example.net' : host + '/reviews', body: path === '/frame' ? lure(!framed) : review(!runs)};
  },
  checks: get => [
    {name: 'เว็บอื่นซ้อนหน้าเราไม่ได้', ok: !get('/frame').framed},
    {name: 'script แปลกปลอมไม่ทำงาน', ok: !get('/review').runs},
    {name: 'ห้ามเดาชนิดไฟล์', ok: get('/frame').headers.some(h => h[1] === 'nosniff')}],
  leaks: /(?!)/g
};
})();
