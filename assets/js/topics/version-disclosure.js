/* หัวข้อ: บอกเลขเวอร์ชันใน header
   header คัดจากการรัน nginx/1.24.0, Apache/2.4.58 และ PHP/8.3.6 บน Ubuntu จริงด้วยค่าชุดเดียวกัน */
(() => {
const {nginx, apache} = window.SHOP;
const files = {
  nginx: {name: 'nginx.conf', lines: ['http {', '+    server_tokens off;', '    # ค่าเดิมที่เหลือ', '}']},
  apache: {name: 'security.conf', lines: ['-ServerTokens OS', '+ServerTokens Prod', '-ServerSignature On', '+ServerSignature Off']},
  php: {name: 'php.ini', lines: ['-expose_php = On', '+expose_php = Off']}};
const php = [['sudo systemctl reload php8.3-fpm']];

(window.TOPICS ??= {})['version-disclosure'] = {
  title: 'เว็บบอกเลขเวอร์ชันให้คนนอกรู้',
  foot: 'เว็บและโดเมนในหน้านี้เป็นเรื่องสมมติ ผลลัพธ์จำลองจาก nginx 1.24.0, Apache 2.4.58 และ PHP 8.3.6 บน Ubuntu โดยตัด header ที่ไม่เกี่ยวออก',
  todo: [
    ['แก้เฉพาะไฟล์ของโปรแกรมที่คุณใช้ บน Ubuntu อยู่ที่ <code>/etc/nginx/nginx.conf</code>, <code>/etc/apache2/conf-available/security.conf</code> และ <code>/etc/php/</code>'],
    ['ใช้ nginx: ตรวจ config แล้ว reload', 'sudo nginx -t && sudo systemctl reload nginx'],
    ['ใช้ Apache: ตรวจ config แล้ว reload', 'sudo apachectl configtest && sudo systemctl reload apache2'],
    ['ใช้ PHP-FPM: reload ด้วยชื่อ service ตามรุ่นที่ติดตั้ง', 'sudo systemctl reload php8.3-fpm'],
    ['ดู header จากเครื่องอื่น ต้องไม่เหลือเลขรุ่น', 'curl -sI https://your-domain.example/ | grep -iE "server|powered"']],
  notes: [
    ['ซ่อนรุ่นไม่ได้แปลว่าปลอดภัยแล้ว', 'ช่วยให้คนโจมตีหาข้อมูลยากขึ้นเท่านั้น ถ้าใช้รุ่นที่มีช่องโหว่อยู่ ยังต้องอัปเดต'],
    ['แอปข้างหลังบอกรุ่นเอง', 'framework บางตัวส่ง <code>X-Powered-By</code> มาเอง ปิดที่แอป หรือใช้ <code>proxy_hide_header X-Powered-By;</code> ที่ nginx'],
    ['หน้า error ก็บอกรุ่นได้', '<code>server_tokens off;</code> และ <code>ServerSignature Off</code> เอาเลขออกจากหน้า error ให้ด้วย แต่ยังเห็นชื่อโปรแกรม']],
  run: nginx,
  paths: [{path: '/nginx', label: 'เว็บที่ใช้ nginx'}, {path: '/apache', label: 'เว็บที่ใช้ Apache'}],
  before: {text: 'ทุกครั้งที่ตอบ เว็บแนบเลขรุ่นของ web server และ PHP ไปด้วย',
    see: {'/nginx': ['bad', 'บอกรุ่น nginx และ PHP'], '/apache': ['bad', 'บอกรุ่น Apache และ PHP']}},
  options: [
    {id: 'server', title: 'ซ่อนเฉพาะรุ่นของ web server', note: 'ตั้งค่าที่ nginx หรือ Apache อย่างเดียว',
     result: 'รุ่นของ web server หายแล้ว แต่ PHP ยังบอกรุ่นตัวเอง',
     see: {'/nginx': ['bad', 'ยังบอกรุ่น PHP'], '/apache': ['bad', 'ยังบอกรุ่น PHP']},
     files: [files.nginx, files.apache], run: [...nginx, ...apache]},
    {id: 'php', title: 'ซ่อนเฉพาะรุ่นของ PHP', note: 'ตั้งค่าใน php.ini อย่างเดียว',
     result: 'PHP เงียบแล้ว แต่ web server ยังบอกรุ่นเต็ม',
     see: {'/nginx': ['bad', 'ยังบอกรุ่น nginx'], '/apache': ['bad', 'ยังบอกรุ่น Apache']},
     files: [files.php], run: [...php, apache[1]]},
    {id: 'all', best: true, title: 'ซ่อนรุ่นให้ครบทุกชั้น', note: 'ตั้งค่าทั้ง web server และ PHP',
     result: 'เหลือแค่ชื่อโปรแกรม ไม่มีเลขรุ่นให้เอาไปค้นต่อ',
     see: {'/nginx': ['ok', 'ไม่มีเลขรุ่นแล้ว'], '/apache': ['ok', 'ไม่มีเลขรุ่นแล้ว']},
     files: [files.nginx, files.apache, files.php], run: [...nginx, ...php, ...apache]}],
  respond(opt, path) {
    const server = opt === 'server' || opt === 'all', quiet = opt === 'php' || opt === 'all', ng = path === '/nginx';
    const headers = [['Server', ng ? (server ? 'nginx' : 'nginx/1.24.0 (Ubuntu)') : (server ? 'Apache' : 'Apache/2.4.58 (Ubuntu)')],
      ['Content-Type', 'text/html; charset=UTF-8']];
    if (!quiet) headers.push(['X-Powered-By', 'PHP/8.3.6']);
    return {status: 200, reason: 'OK', headers, url: (ng ? 'shop' : 'blog') + '.example.com',
      text: 'HTTP/1.1 200 OK\n' + headers.map(h => h.join(': ')).join('\n')};
  },
  checks: get => ['/nginx', '/apache'].map(p => ({name: 'ไม่มีเลขรุ่นใน ' + p, ok: !/\/\d/.test(get(p).headers.filter(h => h[0] !== 'Content-Type').join())})),
  compare: {title: 'header ที่คนนอกเห็น', text(id) { return ['/nginx', '/apache'].map(p => { const r = window.TOPICS['version-disclosure'].respond(id, p); return `$ curl -sI https://${r.url}\n${r.text}`; }).join('\n\n'); }},
  leaks: /(?:nginx|Apache|PHP)\/[\d.]+(?: \(Ubuntu\))?/g
};
})();
