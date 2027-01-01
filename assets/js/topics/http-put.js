/* หัวข้อ: เว็บรับ PUT และ DELETE จากใครก็ได้  ผลของ nginx และ Apache คัดจากการรันจริง ของ IIS เขียนตามเอกสาร */
(() => {
const {host, page, notFound, site, topic} = window.SHOP;
topic('http-put', null, P => {
  const iis = P.server === 'iis', by = (n, a, i) => ({nginx: n, apache: a, iis: i})[P.server], curl = iis ? 'curl.exe' : 'curl';
  const off = {nginx: {name: P.site, lines: ['location /files/ {', '-    dav_methods PUT DELETE;', '}']}, apache: {name: P.site, lines: ['<Location "/files">', '-    Dav On', '</Location>']},
    iis: site(P, ['<modules>', '  <remove name="WebDAVModule" />', '</modules>', '<handlers>', '  <remove name="WebDAV" />', '</handlers>'])}[P.server];
  const login = {nginx: {name: P.site, lines: ['location /files/ {', '    dav_methods PUT DELETE;', '+    limit_except GET {', '+        auth_basic "files";', '+        auth_basic_user_file /etc/nginx/.htpasswd;', '+    }', '}']},
    apache: {name: P.site, lines: ['<Location "/files">', '    Dav On', '+    AuthType Basic', '+    AuthName "files"', `+    AuthUserFile /etc/${P.os === 'redhat' ? 'httpd' : 'apache2'}/.htpasswd`, '+    <LimitExcept GET HEAD OPTIONS>', '+        Require valid-user', '+    </LimitExcept>', '</Location>']},
    iis: {name: 'webdav.ps1', lines: ['-Add-WebConfiguration system.webServer/webdav/authoringRules -Value @{users="*";path="*";access="Read,Write"}', '+Add-WebConfiguration system.webServer/webdav/authoringRules -Value @{roles="FileEditors";path="*";access="Read,Write"}', '+Set-WebConfigurationProperty system.webServer/security/authentication/anonymousAuthentication -Name enabled -Value $false']}}[P.server];
  const hide = {nginx: {name: P.site, lines: ['location /files/ {', '    dav_methods PUT DELETE;', '+    if ($request_method = OPTIONS) { return 405; }', '}']}, apache: {name: P.site, lines: ['<Location "/files">', '    Dav On', '+    <Limit OPTIONS>', '+        Require all denied', '+    </Limit>', '</Location>']},
    iis: site(P, ['<security>', '  <requestFiltering>', '    <verbs><add verb="OPTIONS" allowed="false" /></verbs>', '  </requestFiltering>', '</security>'])}[P.server];
  return {
  title: 'ใครก็วางไฟล์<span class="nw">บนเว็บได้</span>ผ่าน PUT',
  todo: [['ดูว่ามีไฟล์แปลกอยู่ในโฟลเดอร์นี้แล้วหรือยัง'], P.apply, ['ลองส่งไฟล์เข้าไป ต้องได้ 405, 403 หรือ 401', `${curl} -si -X PUT -d test https://your-domain.example/files/test.txt`], ['ถ้าเป็น API ที่ใช้ PUT หรือ DELETE อยู่ ให้เช็กสิทธิ์ในโค้ดแทนการปิดทั้งเว็บ']],
  notes: [['OPTIONS ไม่ใช่ตัวปัญหา', 'มันแค่บอกว่ารับอะไรบ้าง การซ่อนคำตอบไม่ได้ปิด PUT'], ['API ที่ใช้ PUT เป็นเรื่องปกติ', 'โปรแกรมสแกนมักเตือน API แบบ REST ด้วย ให้ดูว่าต้อง login ก่อนหรือไม่ ถ้าต้อง ไม่ถือว่าเป็นช่องโหว่'],
    by(['โมดูลนี้ไม่ได้เปิดมาเอง', 'ต้องมีคนเขียน <code>dav_methods</code> ไว้ ค้นด้วย <code>sudo nginx -T | grep dav_</code>'], ['โมดูลนี้ไม่ได้เปิดมาเอง', 'ต้องมีคนเขียน <code>Dav On</code> ไว้ ถ้าไม่ได้ใช้ที่ไหนเลย ปิดโมดูล dav ได้ทั้งตัว'], ['WebDAV ไม่ได้ติดมาเอง', 'ต้องมีคนติดตั้งเพิ่ม ถ้าไม่ได้ใช้ ถอด feature ออกได้เลย'])],
  paths: [{path: '/put', label: 'คนแปลกหน้าส่งไฟล์เข้ามา', check: 'คนแปลกหน้าวางไฟล์ไม่ได้'}, {path: '/open', label: 'ลูกค้าเปิดไฟล์นั้น', check: 'ไม่มีไฟล์แปลกบนเว็บ'}],
  before: {text: 'เว็บรับไฟล์จากใครก็ได้ โดยไม่ต้อง login', see: [['bad', 'วางไฟล์ได้'], ['bad', 'มีหน้าหลอกบนโดเมนของเรา']]},
  options: [
    {id: 'off', best: true, title: 'ปิด WebDAV', note: 'เว็บทั่วไปไม่ได้ใช้ ปิดได้เลย', result: 'ส่งไฟล์เข้ามาไม่ได้แล้ว', see: [['ok', 'ตอบ 405'], ['ok', 'ไม่มีไฟล์นี้']], files: [off]},
    {id: 'login', title: 'ให้เฉพาะคนที่ login', note: 'เหมาะกับทีมที่ยังต้องวางไฟล์ผ่านช่องทางนี้', result: 'คนแปลกหน้าวางไฟล์ไม่ได้ ส่วนทีมยังใช้ได้', see: [['ok', 'ตอบ 401'], ['ok', 'ไม่มีไฟล์นี้']], files: [login]},
    {id: 'hide', useless: true, title: 'ไม่ตอบ OPTIONS', note: 'ให้โปรแกรมสแกนมองไม่เห็นว่ารับ PUT', result: 'โปรแกรมสแกนเงียบลง แต่ PUT ยังใช้ได้เหมือนเดิม', see: [['bad', 'ยังวางไฟล์ได้'], ['bad', 'ยังมีหน้าหลอก']], files: [hide]}],
  respond(opt, path) {
    const bad = !opt || opt === 'hide', c = `${P.prompt}${curl} -si `;
    if (path === '/put') return {url: 'เครื่องของคนแปลกหน้า', bad, text: `${c}-X PUT -T promo.html https://${host}/files/promo.html\nHTTP/1.1 ${bad ? '201 Created' : opt === 'login' ? '401 Unauthorized' : '405 ' + (P.server === 'nginx' ? 'Not Allowed' : 'Method Not Allowed')}`};
    return {url: host + '/files/promo.html', bad, body: bad ? page('<h1>รับคูปอง 500 บาท</h1><p><mark>กรอกเลขบัตรเพื่อรับสิทธิ์</mark></p><label><i>เลขบัตร</i></label><span class="b">รับคูปอง</span>') : notFound, line: `${c}https://${host}/files/promo.html\nHTTP/1.1 ${bad ? '200 OK' : '404 Not Found'}`};
  },
  leaks: /201 Created|200 OK/g};
});
})();
