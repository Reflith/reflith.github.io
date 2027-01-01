/* หัวข้อ: ไฟล์ .git และ .env เปิดจากเว็บได้  ผลของ nginx และ Apache คัดจากการรันจริง ของ IIS เขียนตามเอกสาร */
(() => {
const {host, site, topic} = window.SHOP;
const git = '[core]\n    repositoryformatversion = 0\n[remote "origin"]\n    url = https://deploy:s3cr3t-token@git.example.com/shop.git', env = 'APP_ENV=production\nDB_HOST=10.0.0.20\nDB_PASSWORD=clay-pot-2026\nMAIL_PASSWORD=mail-1234';
topic('exposed-files', null, P => {
  const iis = P.server === 'iis', by = (n, a, i) => ({nginx: n, apache: a, iis: i})[P.server], curl = iis ? 'curl.exe' : 'curl';
  const rule = site(P, by(['location ~ /\\.(?!well-known) { return 404; }', 'location ~ \\.(bak|old|sql|swp)$ { return 404; }'], ['RedirectMatch 404 "/\\.(?!well-known)"', 'RedirectMatch 404 "\\.(bak|old|sql|swp)$"'],
    ['<security>', '  <requestFiltering>', '    <hiddenSegments>', '      <add segment=".git" />', '      <add segment=".env" />', '    </hiddenSegments>', '    <fileExtensions>', '      <add fileExtension=".bak" allowed="false" />', '      <add fileExtension=".sql" allowed="false" />', '    </fileExtensions>', '  </requestFiltering>', '</security>']));
  const gitOnly = site(P, by(['location ~ /\\.git { return 404; }'], ['RedirectMatch 404 "/\\.git"'], ['<security>', '  <requestFiltering>', '    <hiddenSegments><add segment=".git" /></hiddenSegments>', '  </requestFiltering>', '</security>']));
  const pub = iis ? {name: 'set-root.ps1', lines: ["+Set-ItemProperty 'IIS:\\Sites\\shop' -Name physicalPath -Value 'C:\\inetpub\\shop\\public'"]}
    : {name: P.site, lines: by(['server {', '    listen 443 ssl;', `    server_name ${host};`, '-    root /var/www/shop;', '+    root /var/www/shop/public;', '}'], ['<VirtualHost *:443>', `    ServerName ${host}`, '-    DocumentRoot /var/www/shop', '+    DocumentRoot /var/www/shop/public', '</VirtualHost>'])};
  const tree = iis ? 'Get-ChildItem C:\\inetpub -Recurse -Force -Include .git,.env,*.bak,*.sql' : 'sudo find /var/www \\( -name .git -o -name ".env*" -o -name "*.bak" -o -name "*.sql" \\)';
  return {
  title: 'ไฟล์ .git และ .env เปิดจากเว็บได้',
  todo: [['เปลี่ยนรหัสผ่านและ key ทุกตัวที่อยู่ในไฟล์เหล่านี้ก่อน เพราะอาจมีคนโหลดไปแล้ว'], ['หาไฟล์ที่ไม่ควรอยู่ในโฟลเดอร์ของเว็บ', tree], P.apply,
    ['ลองเปิดจากข้างนอก ต้องได้ 404 ทั้งคู่', `${curl} -s -o ${iis ? 'NUL' : '/dev/null'} -w "%{http_code}\\n" https://your-domain.example/.git/config https://your-domain.example/.env`]],
  notes: [['บล็อกแล้วแต่รหัสยังใช้ได้', 'โปรแกรมสแกนทั่วโลกไล่หาสองไฟล์นี้ตลอดเวลา ให้ถือว่ารหัสหลุดแล้ว และเปลี่ยนใหม่ทุกตัว'],
    ['อย่าบล็อก .well-known', 'โฟลเดอร์นี้ใช้ยืนยันโดเมนตอนต่ออายุใบรับรอง กฎข้างบนเว้นไว้ให้แล้ว'],
    ['deploy ด้วย git pull', 'ให้ build แล้วส่งเฉพาะไฟล์ที่ต้องใช้ขึ้นเครื่อง จะไม่มีโฟลเดอร์ .git ติดไปอีก']],
  paths: [{path: '/.git/config', label: 'เปิด /.git/config', check: 'เปิด .git ไม่ได้'}, {path: '/.env', label: 'เปิด /.env', check: 'เปิด .env ไม่ได้'}],
  before: {text: 'โฟลเดอร์ของเว็บคือโฟลเดอร์ของโปรเจกต์ทั้งก้อน ไฟล์ที่ซ่อนอยู่จึงโหลดได้ด้วย', see: [['bad', 'โหลดโค้ดทั้งระบบได้'], ['bad', 'เห็นรหัสฐานข้อมูล']]},
  options: [
    {id: 'public', best: true, title: 'ให้เว็บเห็นแค่โฟลเดอร์ public', note: 'ไฟล์ตั้งค่าและโค้ดอยู่นอกโฟลเดอร์ของเว็บ', result: 'ไฟล์ใหม่ที่ลืมไว้ในโปรเจกต์ก็เปิดจากเว็บไม่ได้',
      see: [['ok', 'อยู่นอกโฟลเดอร์ของเว็บ'], ['ok', 'อยู่นอกโฟลเดอร์ของเว็บ']], files: [pub]},
    {id: 'rule', title: 'บล็อกไฟล์ที่ขึ้นต้นด้วยจุด', note: 'ใช้ได้ทันทีถ้ายังย้ายโฟลเดอร์ไม่ได้', result: 'เปิดไม่ได้แล้ว แต่ไฟล์ยังอยู่ในโฟลเดอร์ของเว็บ ถ้าแก้ config ผิดจะหลุดอีก',
      see: [['ok', 'ตอบ 404'], ['ok', 'ตอบ 404']], files: [rule]},
    {id: 'git', title: 'บล็อกเฉพาะ .git', note: 'ปิดแค่ตัวที่โปรแกรมสแกนเตือน', result: 'โหลดโค้ดไม่ได้แล้ว แต่ไฟล์รหัสผ่านยังเปิดได้',
      see: [['ok', 'ตอบ 404'], ['bad', 'ยังเห็นรหัสฐานข้อมูล']], files: [gitOnly]}],
  respond(opt, path) {
    const bad = !opt || (opt === 'git' && path === '/.env');
    return {url: host + path, bad, text: `${P.prompt}${curl} -si https://${host}${path}\nHTTP/1.1 ${bad ? '200 OK\n\n' + (path === '/.env' ? env : git) : '404 Not Found'}`};
  },
  leaks: /deploy:s3cr3t-token|(DB|MAIL)_PASSWORD=.*/g};
});
})();
