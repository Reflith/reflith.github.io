/* หัวข้อ: เข้าเว็บผ่าน IP ได้
   ผลของ curl และรหัส error ของเบราว์เซอร์คัดจากการต่อกับ nginx/1.24.0 จริง IP เป็นช่วงสำหรับเอกสาร (RFC 5737) */
(() => {
const {host, home, browserError, nginx} = window.SHOP;
const ip = '203.0.113.10';
const block = (...lines) => ['server {', ...lines.map(l => '    ' + l), '}'].map(l => '+' + l);
const empty = browserError('This page isn’t working', `<b>${ip}</b> didn’t send any data.`, 'ERR_EMPTY_RESPONSE');
const refused = browserError('This site can’t provide a secure connection', `<b>${ip}</b>`, 'ERR_SSL_UNRECOGNIZED_NAME_ALERT');
const cert = browserError('Your connection is not private', `This server could not prove that it is <b>${ip}</b>; its security certificate is from <x-leak>${host}</x-leak>`, 'ERR_CERT_COMMON_NAME_INVALID');
const open443 = `$ curl -vk https://${ip}/\n*  subject: CN=${host}\n< HTTP/1.1 200 OK`;

(window.TOPICS ??= {})['ip-access'] = {
  title: 'เข้าเว็บผ่าน IP ได้',
  foot: 'ร้านค้า โดเมน และ IP ในหน้านี้เป็นเรื่องสมมติ ผลลัพธ์จำลองจาก nginx 1.24.0 บน Ubuntu ข้อความในเบราว์เซอร์ย่อให้สั้นลง',
  todo: [
    ['ดูว่ามีไฟล์ไหนใช้ <code>default_server</code> อยู่แล้ว เช่น <code>sites-enabled/default</code> ของ Ubuntu ถ้ามีให้เอาออกก่อน', 'sudo nginx -T 2>/dev/null | grep -n default_server'],
    ['วางไฟล์ใหม่ไว้ที่ <code>/etc/nginx/conf.d/00-default.conf</code>'],
    ['ตรวจ config ก่อน ผ่านแล้วค่อย reload', 'sudo nginx -t && sudo systemctl reload nginx'],
    ['เปิดผ่าน IP ต้องไม่ได้หน้าเว็บ และไม่เห็นชื่อโดเมน', 'curl -vk https://YOUR-SERVER-IP/']],
  notes: [
    ['ระบบ monitor เรียกผ่าน IP', 'health check ของ load balancer มักเรียกด้วย IP ต้องตั้งให้ส่งชื่อเว็บมาด้วย ไม่อย่างนั้นจะขึ้นว่าระบบล่ม'],
    ['ใช้ CDN หรือ WAF อยู่', 'คนที่รู้ทั้ง IP และชื่อเว็บยังข้าม WAF มาได้ ต้องตั้ง firewall ให้รับเฉพาะ IP ของ CDN ด้วย'],
    ['nginx เก่ากว่า 1.19.4', 'ยังไม่มี <code>ssl_reject_handshake</code> ให้ใช้ใบรับรองที่ออกเองและไม่มีชื่อเว็บแทน']],
  run: nginx,
  paths: [{path: '/http', label: 'เปิด IP ผ่าน HTTP'}, {path: '/https', label: 'เปิด IP ผ่าน HTTPS'}],
  before: {text: 'คนที่ไล่สแกน IP เจอเว็บเรา และรู้ชื่อโดเมนจากใบรับรอง',
    see: {'/http': ['bad', 'ได้หน้าเว็บจริงไปเลย'], '/https': ['bad', 'ใบรับรองบอกชื่อโดเมน']}},
  options: [
    {id: 'redirect', title: 'พาไปที่ชื่อเว็บ', note: 'ใครเปิดผ่าน IP ให้เด้งไปโดเมน',
     result: 'ไม่ได้เปิดผ่าน IP แล้ว แต่ยังบอกชื่อโดเมนให้เอง',
     see: {'/http': ['bad', 'เด้งไปบอกชื่อโดเมนให้เลย'], '/https': ['bad', 'ใบรับรองยังบอกชื่อโดเมน']},
     files: [{name: '00-default.conf', lines: block('listen 80 default_server;', `return 301 https://${host}/;`)}]},
    {id: 'http', title: 'ปิดเฉพาะ HTTP', note: 'ตัดการเชื่อมต่อที่พอร์ต 80 โดยไม่ตอบอะไร',
     result: 'พอร์ต 80 เงียบแล้ว แต่พอร์ต 443 ยังบอกชื่อโดเมน',
     see: {'/http': ['ok', 'ไม่ตอบอะไรเลย'], '/https': ['bad', 'ใบรับรองยังบอกชื่อโดเมน']},
     files: [{name: '00-default.conf', lines: block('listen 80 default_server;', 'return 444;')}]},
    {id: 'reject', best: true, title: 'ปิดทั้ง HTTP และ HTTPS', note: 'ไม่ตอบ และไม่ส่งใบรับรองให้คนที่ไม่รู้ชื่อเว็บ',
     result: 'เปิดผ่าน IP แล้วไม่ได้อะไรกลับไป ส่วนลูกค้าเข้าผ่านชื่อเว็บได้ปกติ',
     see: {'/http': ['ok', 'ไม่ตอบอะไรเลย'], '/https': ['ok', 'ไม่เห็นใบรับรองและชื่อโดเมน']},
     files: [{name: '00-default.conf', lines: block('listen 80 default_server;', 'listen 443 ssl default_server;', 'ssl_reject_handshake on;', 'return 444;')}]}],
  respond(opt, path) {
    if (path === '/https') return {url: `https://${ip}`, body: opt === 'reject' ? refused : cert};
    if (opt === 'redirect') return {url: `https://${host}`, body: home};
    return {url: `http://${ip}`, body: opt ? empty : home};
  },
  checks: get => [
    {name: 'HTTP ไม่ให้หน้าเว็บ', ok: get('/http').body !== home},
    {name: 'HTTPS ไม่บอกชื่อโดเมน', ok: !get('/https').body.includes(host)}],
  compare: {title: 'สิ่งที่คนนอกได้จาก curl', text: id => `$ curl -si http://${ip}/\n` + ({
    null: 'HTTP/1.1 200 OK\nServer: nginx\nContent-Type: text/html', redirect: `HTTP/1.1 301 Moved Permanently\nServer: nginx\nLocation: https://${host}/`}[id]
    || 'curl: (52) Empty reply from server') + '\n\n' + (id === 'reject' ? `$ curl -vk https://${ip}/\ncurl: (35) tlsv1 unrecognized name` : open443)},
  leaks: /shop\.example\.com|HTTP\/1\.1 200 OK/g
};
})();
