/* หัวข้อ: ใช้รหัสผ่านที่ติดมากับโปรแกรม  เขียนตามเอกสารของแต่ละโปรแกรม ยังไม่ได้รันจริง */
(() => {
const {page, madeUp, topic} = window.SHOP;
const systems = [
  {id: 'grafana', name: 'Grafana', osName: '', user: 'admin', pass: 'admin', port: 3000, see: 'กราฟและรหัสต่อฐานข้อมูลทุกตัว', unit: 'grafana-server', set: [{name: 'set-password.sh', lines: ["+sudo grafana cli admin reset-admin-password 'รหัสยาวที่สุ่มมา'"]}],
    sso: {name: 'grafana.ini', lines: ['[auth]', '+disable_login_form = true', '[auth.generic_oauth]', '+enabled = true', '+auth_url = https://login.example.com/authorize']}, net: {name: 'grafana.ini', lines: ['[server]', '+http_addr = 10.0.0.30']}, hide: {name: 'index.html', lines: ['-<a href="http://monitor.example.com:3000">Grafana</a>']}},
  {id: 'minio', name: 'MinIO', osName: '', user: 'minioadmin', pass: 'minioadmin', port: 9001, see: 'ไฟล์ของลูกค้าทุกไฟล์', unit: 'minio', set: [{name: '/etc/default/minio', lines: ['-MINIO_ROOT_USER=minioadmin', '-MINIO_ROOT_PASSWORD=minioadmin', '+MINIO_ROOT_USER=ชื่อที่ตั้งเอง', '+MINIO_ROOT_PASSWORD=รหัสยาวที่สุ่มมา']}],
    sso: {name: '/etc/default/minio (login กลาง)', lines: ['+MINIO_IDENTITY_OPENID_CONFIG_URL=https://login.example.com/.well-known/openid-configuration', '+MINIO_IDENTITY_OPENID_CLIENT_ID=minio']}, net: {name: '/etc/default/minio', lines: ['-MINIO_OPTS="--console-address :9001"', '+MINIO_OPTS="--console-address 10.0.0.30:9001"']}, hide: {name: 'index.html', lines: ['-<a href="http://files.example.com:9001">MinIO</a>']}},
  {id: 'tomcat', name: 'Tomcat', osName: 'Manager', user: 'tomcat', pass: 's3cret', port: 8080, see: 'วางโปรแกรมใหม่ให้เครื่องรันได้', unit: 'tomcat10', set: [{name: 'tomcat-users.xml', lines: ['-<user username="tomcat" password="s3cret" roles="manager-gui"/>', '+<user username="ชื่อของคนดูแล" password="ค่าที่ได้จาก digest.sh" roles="manager-gui"/>']}],
    sso: {name: 'cleanup.sh', lines: ['# ถ้าไม่ได้ใช้ ถอดทิ้งดีที่สุด', '+sudo apt remove tomcat10-admin']}, net: {name: 'manager/META-INF/context.xml', lines: ['-<!-- <Valve className="org.apache.catalina.valves.RemoteAddrValve" -->', '+<Valve className="org.apache.catalina.valves.RemoteAddrValve" allow="127\\.0\\.0\\.1|10\\.0\\.0\\.\\d+" />']}, hide: {name: 'index.html', lines: ['-<a href="/manager/html">Manager</a>']}}].map(s => ({...s, prompt: '$ '}));
topic('default-password', systems, P => {
  const run = [['sudo systemctl restart ' + P.unit]], url = `10.0.0.30:${P.port}`;
  const login = (msg, bad) => page(`<h1>${P.name}</h1><p>${bad ? `<mark>${msg}</mark>` : `<b>${msg}</b>`}</p><label>ชื่อผู้ใช้<i>${P.user}</i></label><label>รหัสผ่าน<i>${P.pass}</i></label>`).replace('ร้านแก้วดินเผา', 'ระบบภายใน');
  return {
  title: 'ใช้รหัสผ่าน<span class="nw">ที่ติดมากับโปรแกรม</span>',
  foot: madeUp + 'เขียนตามเอกสารของ ' + P.name + ' ยังไม่ได้รันจริง' + (P.id === 'tomcat' ? ' รหัสนี้มาจากตัวอย่างในหน้า error ของ Tomcat ที่คนมักคัดลอกไปใช้' : ''),
  todo: [['จดโปรแกรมทุกตัวที่มีหน้า login รวมถึง router, เครื่องพิมพ์ และกล้อง'], ['เปลี่ยนรหัสแล้ว restart', 'sudo systemctl restart ' + P.unit], ['ลองเข้าด้วยรหัสเดิม ต้องเข้าไม่ได้'], ['ดู log ว่ามีใครเคยเข้าด้วยบัญชีนี้ไหม แล้วเปลี่ยนรหัสของระบบที่ต่ออยู่ด้วย']],
  notes: [['เปลี่ยนแล้วกลับมาเหมือนเดิม', 'ถ้ารันใน container รหัสอาจตั้งอยู่ในไฟล์ compose หรือ Helm ให้แก้ที่ต้นทาง'], ['บัญชีกลางใช้ร่วมกัน', 'ตามไม่ได้ว่าใครทำอะไร ให้แต่ละคนใช้บัญชีของตัวเอง'], ['ตั้งเป็นขั้นตอนตอนติดตั้ง', 'เพิ่มข้อ "เปลี่ยนรหัสตั้งต้น" ในรายการตรวจก่อนเปิดใช้ทุกระบบ']],
  paths: [{path: '/try', label: `ลองเข้าด้วย ${P.user} / ${P.pass}`, check: 'รหัสที่ติดมาใช้ไม่ได้'}, {path: '/in', label: 'เข้าได้แล้วทำอะไรได้', check: 'เข้าไปถึงข้อมูลไม่ได้'}],
  before: {text: 'รหัสนี้อยู่ในคู่มือที่ใครก็ค้นเจอ', see: [['bad', 'เข้าได้ทันที'], ['bad', P.see]]},
  options: [
    {id: 'change', best: true, title: P.id === 'tomcat' ? 'เปลี่ยนรหัส หรือถอดทิ้งถ้าไม่ใช้' : 'เปลี่ยนรหัส และใช้ login กลางของบริษัท', note: 'บัญชีตั้งต้นใช้ไม่ได้อีก', result: 'รหัสในคู่มือเข้าไม่ได้ และรู้ว่าใครเข้ามาทำอะไร', see: [['ok', 'รหัสไม่ถูกต้อง'], ['ok', 'เข้าไม่ถึง']], files: [...P.set, P.sso], run},
    {id: 'pass', title: 'เปลี่ยนรหัสอย่างเดียว', note: 'ทำได้ทันที', result: 'รหัสในคู่มือเข้าไม่ได้แล้ว แต่ทั้งทีมยังใช้บัญชีเดียวกัน', see: [['ok', 'รหัสไม่ถูกต้อง'], ['warn', 'ไม่รู้ว่าใครในทีมทำอะไร']], files: P.set, run},
    {id: 'net', title: 'ให้เปิดได้เฉพาะวงใน', note: 'ยังใช้รหัสเดิม', result: 'คนนอกเปิดไม่ถึง แต่ใครก็ตามที่อยู่ในวงแลนยังเข้าได้', see: [['bad', 'คนในวงแลนยังเข้าได้'], ['bad', P.see]], files: [P.net], run}],
  respond(opt, path) {
    const ok = opt === 'change' || opt === 'pass', line = `$ curl -s -o /dev/null -w "%{http_code}" -u ${P.user}:${P.pass} http://${url}/\n`;
    if (path === '/try') return {url, bad: !ok, body: ok ? login('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง') : login('เข้าสู่ระบบสำเร็จ', true), line: line + (ok ? '401' : '200')};
    return {url, bad: !ok, body: ok ? login('ต้องเข้าสู่ระบบก่อน') : page(`<h1>สวัสดี ${P.user}</h1><div class="card">สิทธิ์: ผู้ดูแลสูงสุด</div><div class="card"><mark>${P.see}</mark></div>`).replace('ร้านแก้วดินเผา', 'ระบบภายใน'), line: ok ? '(เข้าไม่ถึง)' : 'สิทธิ์ผู้ดูแลสูงสุด: ' + P.see};
  },
  leaks: /^200$|สิทธิ์ผู้ดูแลสูงสุด.*/gm};
});
})();
