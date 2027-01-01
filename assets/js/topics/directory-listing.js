/* หัวข้อ: โฟลเดอร์โชว์รายชื่อไฟล์  ผลของ nginx และ Apache คัดจากการรันจริง ของ IIS เขียนตามเอกสาร */
(() => {
const {host, page, notFound, site, topic} = window.SHOP;
topic('directory-listing', null, P => {
  const iis = P.server === 'iis', by = (n, a, i) => ({nginx: n, apache: a, iis: i})[P.server], curl = iis ? 'curl.exe' : 'curl';
  const files = ['backup-2026.zip', 'orders-2026.csv'], root = iis ? 'C:\\inetpub\\shop\\files' : '/var/www/shop/files';
  const list = `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:18px 24px;font:${by('17px/1.7 monospace', '17px/1.7 serif', '16px/1.7 sans-serif')};background:#fff;color:#000}h1{font:bold 27px serif;margin:0 0 8px}mark{background:#c5371b;color:#fff;padding:0 4px}</style><h1>${by('Index of /files/', 'Index of /files', host + ' - /files/')}</h1><hr>${files.map(f => `<mark>${f}</mark>`).join('<br>')}<hr>`;
  const off = site(P, by(['autoindex off;'], ['<Directory "/var/www/shop">', '    Options -Indexes', '</Directory>'], ['<directoryBrowse enabled="false" />']));
  if (P.server === 'nginx') off.lines.splice(off.lines.indexOf('+    autoindex off;'), 0, '-    autoindex on;');
  const move = iis ? 'Move-Item C:\\inetpub\\shop\\files\\backup-2026.zip D:\\backup\\' : 'sudo mv /var/www/shop/files/backup-2026.zip /srv/backup/';
  return {
  title: 'โฟลเดอร์โชว์รายชื่อไฟล์',
  todo: [['หาไฟล์สำรองที่ค้างอยู่ในโฟลเดอร์ของเว็บ', iis ? 'Get-ChildItem C:\\inetpub\\shop -Recurse -Include *.zip,*.bak,*.sql,*.old' : 'find /var/www -type f \\( -name "*.zip" -o -name "*.bak" -o -name "*.sql" -o -name "*.tar.gz" \\)'],
    P.apply, ['เปิดโฟลเดอร์ที่ไม่มีหน้า index ต้องไม่เห็นรายชื่อไฟล์', `${curl} -s -o ${iis ? 'NUL' : '/dev/null'} -w "%{http_code}" https://your-domain.example/files/`],
    ['ถ้าไฟล์สำรองมีรหัสผ่านหรือข้อมูลลูกค้า ให้ดู log ว่ามีคนโหลดไปแล้วหรือยัง']],
  notes: [['ปิดแล้วแต่ยังโหลดได้', 'การปิดรายชื่อไม่ได้ปิดไฟล์ คนที่เดาชื่อถูกหรือเคยเห็นรายชื่อแล้วยังโหลดได้'],
    by(['มีหลายที่', '<code>autoindex on</code> อาจอยู่ในไฟล์อื่นด้วย ค้นด้วย <code>sudo nginx -T | grep autoindex</code>'], ['.htaccess เปิดกลับได้', 'ถ้าโฟลเดอร์ไหนมี <code>Options +Indexes</code> ใน .htaccess รายชื่อจะกลับมา'], ['ตั้งที่เว็บย่อยแยกกัน', 'web.config ในโฟลเดอร์ย่อยเปิดกลับได้ ให้ค้นคำว่า directoryBrowse ทุกไฟล์']),
    ['ต้องแจกไฟล์จริงๆ', 'ทำหน้าเว็บที่ลิงก์เฉพาะไฟล์ที่ตั้งใจให้โหลด']],
  paths: [{path: '/files/', label: 'เปิดโฟลเดอร์ /files/', check: 'ไม่โชว์รายชื่อไฟล์'}, {path: '/files/backup-2026.zip', label: 'โหลดไฟล์สำรองตามชื่อที่เห็น', check: 'โหลดไฟล์สำรองไม่ได้'}],
  before: {text: 'ไม่มีหน้า index ในโฟลเดอร์ web server จึงโชว์ชื่อไฟล์ทั้งหมดให้เลือกโหลด', see: [['bad', 'เห็นชื่อทุกไฟล์'], ['bad', 'โหลดข้อมูลสำรองได้']]},
  options: [
    {id: 'clean', best: true, title: 'ปิดรายชื่อ และย้ายไฟล์สำรองออก', note: 'ในโฟลเดอร์ของเว็บเหลือแค่ไฟล์ที่ตั้งใจแจก', result: 'ไม่เห็นรายชื่อ และไม่มีไฟล์สำรองให้โหลดแล้ว',
      see: [['ok', by('ตอบ 403', 'ตอบ 403', 'ตอบ 403')], ['ok', 'ไม่มีไฟล์นี้แล้ว']], files: [off, {name: iis ? 'cleanup.ps1' : 'cleanup.sh', lines: ['+' + move]}], run: [[move], ...P.run]},
    {id: 'off', title: 'ปิดรายชื่ออย่างเดียว', note: 'แก้ที่ web server บรรทัดเดียว', result: 'มองไม่เห็นรายชื่อแล้ว แต่คนที่รู้ชื่อไฟล์ยังโหลดได้',
      see: [['ok', 'ตอบ 403'], ['bad', 'เดาชื่อถูกก็ยังโหลดได้']], files: [off]},
    {id: 'index', title: 'วางหน้า index เปล่าไว้', note: 'บังโฟลเดอร์นี้โฟลเดอร์เดียว', result: 'โฟลเดอร์นี้ไม่โชว์แล้ว แต่ไฟล์ยังโหลดได้ และโฟลเดอร์ใหม่จะโชว์อีก',
      see: [['warn', 'เห็นหน้าเปล่า โฟลเดอร์อื่นยังโชว์'], ['bad', 'เดาชื่อถูกก็ยังโหลดได้']], files: [{name: 'files/index.html', lines: ['+<!doctype html>', '+<title>ร้านแก้วดินเผา</title>']}], run: [[iis ? 'Copy-Item .\\index.html ' + root : 'sudo cp index.html ' + root + '/']]}],
  respond(opt, path) {
    const cmd = `${P.prompt}${curl} -si https://${host}${path}\n`;
    if (path === '/files/') return !opt ? {url: host + path, body: list, bad: true, line: cmd + 'HTTP/1.1 200 OK\n' + files.join('\n')}
      : opt === 'index' ? {url: host + path, body: page(''), line: cmd + 'HTTP/1.1 200 OK\n(หน้าเปล่า)'} : {url: host + path, body: page('<h1>เปิดหน้านี้ไม่ได้</h1><p>โฟลเดอร์นี้ไม่มีหน้าให้ดู</p>'), line: cmd + 'HTTP/1.1 403 Forbidden'};
    return opt === 'clean' ? {url: host + path, body: notFound, line: cmd + 'HTTP/1.1 404 Not Found'}
      : {url: host + path, bad: true, body: page('<h1>กำลังโหลดไฟล์</h1><div class="card"><b>backup-2026.zip</b> 48 MB<br><mark>ข้อมูลลูกค้าและรหัสฐานข้อมูลอยู่ในนี้</mark></div>'), line: cmd + 'HTTP/1.1 200 OK\nContent-Type: application/zip\nContent-Length: 50331648'};
  },
  leaks: /^(backup|orders)-2026\.\w+$|Content-Length: 50331648/gm};
});
})();
