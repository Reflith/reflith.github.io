/* หัวข้อ: หน้า error ตั้งต้นของ nginx
   เนื้อ response ของ nginx ในไฟล์นี้คัดจากการรัน nginx/1.24.0 (Ubuntu) จริงด้วย config ชุดเดียวกัน */
(() => {
const {host, home} = window.SHOP;
const ver = 'nginx/1.24.0 (Ubuntu)';
const reason = {200: 'OK', 302: 'Moved Temporarily', 404: 'Not Found', 502: 'Bad Gateway'};

// หน้า error ที่ nginx สร้างเอง (nginx ขึ้นบรรทัดใหม่ด้วย CRLF)
const stock = (title, sig) => ['<html>', `<head><title>${title}</title></head>`, '<body>',
  `<center><h1>${title}</h1></center>`, `<hr><center>${sig}</center>`, '</body>', '</html>', ''].join('\r\n');

const page = (title, head, text, link) => `<!doctype html>
<html lang="th">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>${title}</title>
<style>
  body { margin: 0; min-height: 100vh; display: grid;
         place-content: center; text-align: center;
         font-family: sans-serif; color: #2b2622;
         background: #fbf3e4; padding: 0 24px }
  h1 { font-size: 26px; margin: 0 0 8px }
  p  { margin: 0 0 16px; line-height: 1.6 }
  a  { color: #8a3b12; font-weight: bold }
</style>
<h1>${head}</h1>
<p>${text}</p>
${link}
</html>
`;
const p404 = page('ไม่พบหน้านี้', 'ไม่พบหน้าที่คุณเปิด', 'ลิงก์อาจเก่าหรือพิมพ์ผิด', '<a href="/">กลับไปหน้าแรกของร้าน</a>');
const p50x = page('ระบบขัดข้อง', 'ระบบขัดข้องชั่วคราว', 'ทีมงานกำลังแก้ไข ลองใหม่อีกครั้งในไม่กี่นาที', '<a href="/">กลับไปหน้าแรกของร้าน</a>');

const base = [
  'server {', '    listen 443 ssl;', `    server_name ${host};`, '    root /var/www/shop;', '',
  '    location /orders {', '        proxy_pass http://127.0.0.1:3000;', '    }', '}'];
const conf = add => [...base.slice(0, 4), ...(add.length ? ['', ...add.map(l => '+' + l)] : []), ...base.slice(4)];

(window.TOPICS ??= {})['default-error-page'] = {
  title: 'หน้า error ตั้งต้นของ nginx',
  foot: 'ร้านค้าและโดเมนในหน้านี้เป็นเรื่องสมมติ ผลลัพธ์จำลองจาก nginx 1.24.0 บน Ubuntu เครื่องของคุณอาจต่างไปตามรุ่นและ config เดิม',
  // ขั้นตอนบนเครื่องจริง: [คำอธิบาย, คำสั่งให้คัดลอก]
  todo: [
    ['สำรองไฟล์ config เดิม แล้ววางบรรทัดที่เพิ่มไว้ใน <code>server { }</code> ของเว็บ ถ้ามีไฟล์ html ให้วางไว้ใน <code>root</code> เดียวกัน'],
    ['ตรวจ config ก่อน ผ่านแล้วค่อย reload', 'sudo nginx -t && sudo systemctl reload nginx'],
    ['เปิดหน้าที่ไม่มีจริงบนเว็บของคุณ แล้วดูว่าไม่มีเลขรุ่นของ nginx', 'curl -si https://your-domain.example/no-such-page']],
  notes: [
    ['แอปส่งหน้า error มาเอง', 'ถ้า error มาจากแอปหลัง <code>proxy_pass</code> ต้องเพิ่ม <code>proxy_intercept_errors on;</code> แต่ API ที่ตอบ error เป็น JSON จะถูกแทนด้วยหน้า html ไปด้วย'],
    ['มี error_page อยู่ใน location แล้ว', 'บล็อกนั้นจะไม่รับค่าจาก <code>server { }</code> ต้องเพิ่มในบล็อกนั้นเอง'],
    ['คำว่า nginx ยังอยู่ใน header', '<code>server_tokens off;</code> ซ่อนแค่เลขรุ่น ถ้าต้องการเอาชื่อออกด้วย ต้องใช้โมดูลเสริมหรือ nginx รุ่นเสียเงิน']],
  host,
  run: window.SHOP.nginx,
  // สองสถานการณ์ที่โชว์คู่กันตลอด
  paths: [{path: '/old-promo', label: 'มีคนเปิดลิงก์เสีย'}, {path: '/orders', label: 'ระบบหลังบ้านล่ม'}],
  before: {text: 'ทั้งสองหน้าบอกคนโจมตีว่าใช้ nginx 1.24.0 บน Ubuntu',
    see: {'/old-promo': ['bad', 'บอกชื่อและรุ่น'], '/orders': ['bad', 'บอกชื่อและรุ่น']}},

  options: [
    {id: 'hide', title: 'ซ่อนแค่เลขเวอร์ชัน',
     note: 'เพิ่มบรรทัดเดียว สั่ง nginx ไม่ให้บอกรุ่น',
     result: 'เลขรุ่นหายแล้ว แต่ยังเป็นหน้าของ nginx ทั้งคู่',
     see: {'/old-promo': ['bad', 'ยังบอกว่าใช้ nginx'], '/orders': ['bad', 'ยังบอกว่าใช้ nginx']},
     files: [{name: 'shop.conf', lines: conf(['    server_tokens off;'])}]},
    {id: 'redirect', title: 'พาลิงก์เสียกลับหน้าแรก',
     note: 'ใครเปิดหน้าที่ไม่มีจริง ให้เด้งไปหน้าแรก',
     result: 'ลิงก์เสียไม่หลุดแล้ว แต่ตอนระบบล่มยังเจอหน้าของ nginx',
     see: {'/old-promo': ['warn', 'ไม่หลุดแล้ว แต่ไม่มีใครรู้ว่าลิงก์เสีย'], '/orders': ['bad', 'ยังบอกว่าใช้ nginx']},
     files: [{name: 'shop.conf', lines: conf([
       '    server_tokens off;',
       '    error_page 404 = @home;',
       '    location @home { return 302 /; }'])}]},
    {id: 'custom', best: true, title: 'ทำหน้า error ของเราเอง',
     note: 'เขียนหน้า 404 และ 50x เอง แล้วให้ nginx ส่งหน้านั้นแทน',
     result: 'ผู้ใช้เห็นหน้าของเราเองทั้งสองกรณี',
     see: {'/old-promo': ['ok', 'เป็นหน้าของเราเอง'], '/orders': ['ok', 'เป็นหน้าของเราเอง']},
     files: [
       {name: 'shop.conf', lines: conf([
         '    server_tokens off;',
         '    error_page 403 404 /404.html;',
         '    error_page 500 502 503 504 /50x.html;',
         '    location = /404.html { internal; }',
         '    location = /50x.html { internal; }'])},
       {name: '404.html', text: p404}, {name: '50x.html', text: p50x}],
     before: ['sudo cp 404.html 50x.html /var/www/shop/']}],

  // server จำลอง: รับวิธีแก้ที่ deploy อยู่ (null = ยังไม่แก้) กับ path แล้วตอบแบบเดียวกับ nginx
  respond(opt, path) {
    const sig = opt ? 'nginx' : ver;
    let status = path === '/' ? 200 : path === '/orders' ? 502 : 404;
    let body = status === 200 ? home : stock(`${status} ${reason[status]}`, sig);
    const extra = [];
    if (opt === 'custom' && status === 404) body = p404;
    if (opt === 'custom' && status === 502) body = p50x;
    if (opt === 'redirect' && status === 404) {
      status = 302; body = stock('302 Found', sig); extra.push(['Location', `https://${host}/`]);
    }
    return {status, reason: reason[status], body, location: status === 302 ? '/' : null, headers: [
      ['Server', sig], ['Content-Type', 'text/html'],
      ['Content-Length', String(new TextEncoder().encode(body).length)], ...extra, ['Connection', 'keep-alive']]};
  },

  // ผลตรวจคำนวณจากสิ่งที่ server จำลองตอบจริง ไม่ได้เขียนคำตอบไว้ล่วงหน้า
  checks(get) {
    const bad = get('/old-promo'), down = get('/orders');
    const isStock = r => /<center>nginx/.test(r.body), all = [bad, down, get('/')];
    const leak = all.some(r => /nginx\/\d/.test(r.body + r.headers.join()));
    return [
      {ok: bad.status === 302 || !isStock(bad), name: 'ลิงก์เสียไม่ขึ้นหน้าตั้งต้น',
       yes: 'คนที่เปิดลิงก์เสียไม่เจอหน้าของ nginx แล้ว', no: 'เปิดลิงก์เสียแล้วยังเจอหน้าที่ nginx สร้างให้'},
      {ok: !isStock(down), name: 'ระบบล่มแล้วไม่ขึ้นหน้าตั้งต้น',
       yes: 'ตอนระบบหลังบ้านล่ม ผู้ใช้เห็นหน้าของเราเอง', no: 'ยังเจอหน้า 502 ของ nginx'},
      {ok: !leak, name: 'ไม่บอกเลขเวอร์ชัน',
       yes: 'หายไปทั้งในหน้าเว็บและ header', no: 'เอาเลขนี้ไปค้นช่องโหว่ที่มีคนเปิดเผยไว้แล้วได้ทันที'},
      {ok: bad.status === 404, name: 'ลิงก์เสียยังตอบ 404',
       yes: 'Google และระบบ monitor รู้ว่าหน้านี้ไม่มีจริง', no: `ตอบ ${bad.status} แทน จึงไม่มีใครรู้ว่าลิงก์เสีย`}];
  },

  leaks: /nginx(?:\/[\d.]+ \(Ubuntu\))?/g
};
})();
