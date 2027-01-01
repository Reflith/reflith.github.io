/* หัวข้อ: หน้าแอดมินเปิดจากอินเทอร์เน็ตได้  รหัสที่ตอบคัดจากการรัน nginx และ Apache จริง ของ IIS เขียนตามเอกสาร */
(() => {
const {host, page, notFound, site, topic} = window.SHOP;
const form = who => page('<h1>เข้าสู่ระบบผู้ดูแล</h1><label>ชื่อผู้ใช้<i>admin</i></label><label>รหัสผ่าน<i>••••••••</i></label><span class="b">เข้าสู่ระบบ</span>', who);
topic('admin-exposed', null, P => {
  const iis = P.server === 'iis', by = (n, a, i) => ({nginx: n, apache: a, iis: i})[P.server], curl = iis ? 'curl.exe' : 'curl';
  const vpn = iis ? {name: 'admin\\web.config', lines: ['<configuration>', '  <system.webServer>', '+    <security>', '+      <ipSecurity allowUnlisted="false">', '+        <add ipAddress="10.8.0.0" subnetMask="255.255.255.0" allowed="true" />', '+      </ipSecurity>', '+    </security>', '  </system.webServer>', '</configuration>']}
    : site(P, by(['location /admin/ {', '    allow 10.8.0.0/24;', '    deny all;', '    try_files $uri $uri/ /admin/index.php?$args;', '}'], ['<Location "/admin">', '    Require ip 10.8.0.0/24', '</Location>']));
  const basic = iis ? {name: 'admin\\web.config', lines: ['<configuration>', '  <system.webServer>', '+    <security>', '+      <authentication>', '+        <anonymousAuthentication enabled="false" />', '+        <basicAuthentication enabled="true" />', '+      </authentication>', '+    </security>', '  </system.webServer>', '</configuration>']}
    : site(P, by(['location /admin/ {', '    auth_basic "staff";', '    auth_basic_user_file /etc/nginx/.htpasswd;', '    try_files $uri $uri/ /admin/index.php?$args;', '}'], ['<Location "/admin">', '    AuthType Basic', '    AuthName "staff"', `    AuthUserFile /etc/${P.os === 'redhat' ? 'httpd' : 'apache2'}/.htpasswd`, '    Require valid-user', '</Location>']));
  return {
  title: 'หน้าแอดมินเปิดจากอินเทอร์เน็ตได้',
  todo: [['จดว่าใครต้องเข้าหน้านี้จากที่ไหนบ้าง แล้วเตรียม VPN หรือ zero trust ให้พร้อมก่อน'], P.apply, ['ลองเปิดจากเน็ตมือถือ ต้องเข้าไม่ได้ แล้วต่อ VPN ลองอีกครั้ง ต้องเข้าได้'], ['เปิดใช้การยืนยันตัวตนสองชั้นให้บัญชีแอดมินทุกคน']],
  notes: [['อยู่หลัง load balancer', 'web server อาจเห็น IP ของ load balancer แทน IP จริง กฎจะเปิดหรือปิดให้ทุกคน ต้องตั้งให้อ่าน IP จริงก่อน'], ['แอดมินอยู่โดเมนอื่นด้วย', 'phpMyAdmin, Grafana หรือหน้า login ของ CMS ก็ควรอยู่หลังกฎเดียวกัน'], ['อยู่หลัง VPN แล้วก็ยังต้องมีสองชั้น', 'ถ้าบัญชี VPN หลุด รหัสแอดมินจะเป็นด่านเดียวที่เหลือ']],
  paths: [{path: '/out', label: 'คนนอกเปิด /admin/', check: 'คนนอกไม่เห็นหน้า login'}, {path: '/in', label: 'พนักงานที่ต่อ VPN เปิด /admin/'}],
  before: {text: 'ใครก็เปิดหน้า login ของผู้ดูแลได้ แล้วไล่เดารหัสได้ตลอดเวลา', see: [['bad', 'เดารหัสได้เรื่อยๆ'], ['ok', 'เข้าได้ปกติ']]},
  options: [
    {id: 'vpn', best: true, title: 'เปิดเฉพาะเครื่องที่ต่อ VPN', note: 'อนุญาตเฉพาะ IP วงของบริษัท', result: 'คนนอกมาไม่ถึงหน้า login ส่วนพนักงานยังเข้าได้', see: [['ok', 'ตอบ 403'], ['ok', 'เข้าได้ปกติ']], files: [vpn]},
    {id: 'basic', title: 'ใส่รหัสอีกชั้นก่อนถึงหน้านี้', note: 'เหมาะกับตอนที่ยังไม่มี VPN', result: 'กันโปรแกรมสแกนได้ แต่ยังเดารหัสชั้นนอกจากอินเทอร์เน็ตได้', see: [['bad', 'ยังเดารหัสชั้นนอกได้'], ['warn', 'ต้องใส่รหัสสองครั้ง']], files: [basic]},
    {id: 'rename', useless: true, title: 'เปลี่ยนชื่อเป็น /admin-x9/', note: 'หวังว่าจะไม่มีใครเจอ', result: 'ชื่อใหม่หลุดได้จากลิงก์ ประวัติเบราว์เซอร์ และไฟล์ JavaScript', see: [['bad', 'หาเจอแล้วก็เดารหัสได้เหมือนเดิม'], ['ok', 'เข้าได้ที่ที่อยู่ใหม่']],
      files: [{name: iis ? 'rename.ps1' : 'rename.sh', lines: ['+' + (iis ? 'Rename-Item C:\\inetpub\\shop\\admin admin-x9' : 'sudo mv /var/www/shop/admin /var/www/shop/admin-x9')]}], run: [[iis ? 'Rename-Item C:\\inetpub\\shop\\admin admin-x9' : 'sudo mv /var/www/shop/admin /var/www/shop/admin-x9']]}],
  respond(opt, path) {
    const u = opt === 'rename' ? '/admin-x9/' : '/admin/', url = host + u, out = path === '/out', c = `${P.prompt}${curl} -si https://${host}${u}   # ${out ? 'จากอินเทอร์เน็ต' : 'จาก VPN'}\nHTTP/1.1 `;
    if (!out) return {url, body: opt === 'basic' ? form('ผ่านรหัสชั้นแรกแล้ว') : form('10.8.0.14'), line: c + '200 OK\nเข้าสู่ระบบผู้ดูแล'};
    if (opt === 'vpn') return {url, body: page('<h1>เปิดหน้านี้ไม่ได้</h1><p>หน้านี้เปิดได้เฉพาะเครือข่ายของบริษัท</p>'), line: c + '403 Forbidden'};
    if (opt === 'basic') return {url, bad: true, body: page('<h1>ต้องเข้าสู่ระบบก่อน</h1><div class="card"><b>เว็บนี้ขอชื่อผู้ใช้และรหัสผ่าน</b><br><mark>ลองผิดได้ไม่จำกัด</mark></div>'), line: c + '401 Unauthorized'};
    return {url, bad: true, body: form('').replace('</h1>', '</h1><p><mark>ลองผิดไปแล้ว 4,812 ครั้ง ยังลองต่อได้</mark></p>'), line: c + '200 OK\nเข้าสู่ระบบผู้ดูแล'};
  }};
});
})();
