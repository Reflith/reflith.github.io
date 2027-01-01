/* หัวข้อ: ฐานข้อมูลต่อจากอินเทอร์เน็ตได้  ข้อความของ PostgreSQL 16 และ Redis 7 คัดจากการรันจริง ของ MariaDB และ MongoDB เขียนตามเอกสาร */
(() => {
const {diff, madeUp, topic} = window.SHOP;
const ip = '203.0.113.20', inside = '10.0.0.20';
const run = 'ผลจำลองจากการรันจริง', docs = 'ผลเขียนตามเอกสาร ยังไม่ได้รันจริง';
const systems = [
  {id: 'mariadb', name: 'MySQL', osName: 'MariaDB', port: 3306, unit: 'mariadb', tested: docs, file: '50-server.cnf', bind: ['-bind-address = 0.0.0.0', '+bind-address = ' + inside], setPort: ['-port = 3306', '+port = 33066'],
    cmd: (h, p) => `mariadb -h ${h}${p === 3306 ? '' : ' -P ' + p} -u root -e "SHOW DATABASES"`, open: 'mysql\nshop_orders\nshop_users', closed: (h, p) => `ERROR 2002 (HY000): Can't connect to server on '${h}' (115)`, denied: "ERROR 1045 (28000): Access denied for user 'root'@'198.51.100.7' (using password: NO)", pass: ['users.sql', ["+DROP USER 'root'@'%';", "+CREATE USER 'shop'@'%' IDENTIFIED BY 'รหัสยาวที่สุ่มมา';", "+GRANT SELECT, INSERT, UPDATE, DELETE ON shop.* TO 'shop'@'%';"]]},
  {id: 'postgres', name: 'PostgreSQL', osName: '', port: 5432, unit: 'postgresql', tested: run + 'กับ PostgreSQL 16', file: 'postgresql.conf', bind: ["-listen_addresses = '*'", `+listen_addresses = 'localhost,${inside}'`], setPort: ['-port = 5432', '+port = 54321'],
    cmd: (h, p) => `psql -h ${h}${p === 5432 ? '' : ' -p ' + p} -U postgres -l`, open: 'postgres\nshop_orders\nshop_users', closed: (h, p) => `psql: error: connection to server at "${h}", port ${p} failed: Connection refused`, denied: `psql: error: connection to server at "${ip}", port 5432 failed: fe_sendauth: no password supplied`, pass: ['pg_hba.conf', ['-host all all 0.0.0.0/0 trust', '+host shop shop 0.0.0.0/0 scram-sha-256']]},
  {id: 'redis', name: 'Redis', osName: '', port: 6379, unit: 'redis-server', tested: run + 'กับ Redis 7', file: 'redis.conf', bind: ['-bind 0.0.0.0', `+bind 127.0.0.1 ${inside}`, '-protected-mode no', '+protected-mode yes'], setPort: ['-port 6379', '+port 16379'],
    cmd: (h, p) => `redis-cli -h ${h}${p === 6379 ? '' : ' -p ' + p} --scan`, open: 'session:manee\nsession:admin\ncart:1001', closed: (h, p) => `Could not connect to Redis at ${h}:${p}: Connection refused`, denied: 'NOAUTH Authentication required.', pass: ['redis.conf', ['+requirepass รหัสยาวที่สุ่มมา']]},
  {id: 'mongo', name: 'MongoDB', osName: '', port: 27017, unit: 'mongod', tested: docs, file: 'mongod.conf', bind: ['net:', '-  bindIp: 0.0.0.0', `+  bindIp: 127.0.0.1,${inside}`], setPort: ['net:', '-  port: 27017', '+  port: 27117'],
    cmd: (h, p) => `mongosh "mongodb://${h}:${p}" --eval "db.getMongo().getDBNames()"`, open: "[ 'admin', 'shop_orders', 'shop_users' ]", closed: (h, p) => `MongoNetworkError: connect ECONNREFUSED ${h}:${p}`, denied: 'MongoServerError: Command listDatabases requires authentication', pass: ['mongod.conf', ['+security:', '+  authorization: enabled']]}].map(s => ({...s, prompt: '$ '}));
topic('open-db-port', systems, P => {
  const restart = [['sudo systemctl restart ' + P.unit]], fw = `sudo ufw allow from 10.0.0.0/24 to any port ${P.port} proto tcp`;
  return {
  title: 'ฐานข้อมูลต่อจากอินเทอร์เน็ตได้',
  foot: madeUp + P.tested,
  todo: [['ดูว่าเครื่องนี้เปิดรับจากที่ไหนบ้าง ถ้าเห็น 0.0.0.0 หรือ [::] แปลว่ารับจากทุกที่', `sudo ss -ltnp | grep ${P.port}`], ['แก้ไฟล์ตั้งค่า แล้ว restart ตอนที่มีคนใช้น้อย', 'sudo systemctl restart ' + P.unit], ['ตั้ง firewall หรือ security group ของ cloud ให้รับเฉพาะเครื่องเว็บ', fw], ['ลองต่อจากข้างนอก ต้องต่อไม่ได้', `nc -vz your-server.example ${P.port}`], ['ถ้าเคยเปิดโล่งไว้ ให้เปลี่ยนรหัสทุกตัวและดูว่ามีข้อมูลหายหรือมี user แปลกไหม']],
  notes: [['Docker ข้าม ufw', `การเปิดพอร์ตด้วย <code>-p ${P.port}:${P.port}</code> จะทะลุกฎของ ufw ให้เขียนเป็น <code>-p 127.0.0.1:${P.port}:${P.port}</code>`], ['ทีมต้องต่อจากบ้าน', 'ใช้ VPN หรือ SSH tunnel แทนการเปิดพอร์ต'], ['ตั้งรหัสอย่างเดียว', 'ยังโดนไล่เดารหัส และถ้าตัวโปรแกรมมีช่องโหว่ก็โดนได้โดยไม่ต้องรู้รหัส']],
  paths: [{path: '/out', label: 'ต่อจากอินเทอร์เน็ต', check: 'ต่อจากอินเทอร์เน็ตไม่ได้'}, {path: '/app', label: 'เว็บของเราต่อจากวงใน'}],
  before: {text: 'เปิดรับจากทุกที่ และไม่ได้ตั้งรหัสผ่าน', see: [['bad', 'อ่านข้อมูลได้ทันที'], ['ok', 'ใช้ได้ปกติ']]},
  options: [
    {id: 'bind', best: true, title: 'รับเฉพาะวงใน และตั้ง firewall', note: 'ให้ต่อได้จากเครื่องเว็บเท่านั้น', result: 'คนนอกมองไม่เห็นฐานข้อมูลอีก ส่วนเว็บใช้ได้เหมือนเดิม', see: [['ok', 'ต่อไม่ติด'], ['ok', 'ใช้ได้ปกติ']], files: [{name: P.file, lines: P.bind}, {name: 'firewall.sh', lines: ['+' + fw]}, {name: P.pass[0] === P.file ? P.file + ' (รหัสผ่าน)' : P.pass[0], lines: P.pass[1].map(l => l.replace(/'%'/g, l.startsWith('+DROP') ? "'%'" : "'10.0.0.%'").replace(/^\+(.*)0\.0\.0\.0\/0/, '+$110.0.0.0/24'))}], run: [...restart, [fw]]},
    {id: 'pass', title: 'ตั้งรหัสผ่านอย่างเดียว', note: 'พอร์ตยังเปิดสู่อินเทอร์เน็ต', result: 'เข้าตรงๆ ไม่ได้แล้ว แต่ยังโดนไล่เดารหัสได้ตลอดเวลา', see: [['bad', 'ยังต่อถึงและเดารหัสได้'], ['ok', 'ใช้ได้เมื่อใส่รหัส']], files: [{name: P.pass[0], lines: P.pass[1]}], run: restart},
    {id: 'port', useless: true, title: 'เปลี่ยนเลขพอร์ต', note: 'หวังว่าโปรแกรมสแกนจะไม่เจอ', result: 'โปรแกรมสแกนไล่ครบทุกพอร์ตในไม่กี่นาที ข้อมูลยังเปิดเหมือนเดิม', see: [['bad', 'เจอพอร์ตใหม่แล้วอ่านได้'], ['ok', 'ใช้ได้เมื่อแก้พอร์ตตาม']], files: [{name: P.file, lines: P.setPort}], run: restart}],
  respond(opt, path) {
    const port = opt === 'port' ? +P.setPort.at(-1).match(/\d+/)[0] : P.port;
    if (path === '/app') return {url: 'เครื่องเว็บ 10.0.0.12', text: `$ nc -vz ${inside} ${port}\nConnection to ${inside} ${port} port [tcp/*] succeeded!`};
    return {url: 'เครื่องของคนนอก', bad: opt !== 'bind', text: `$ ${P.cmd(ip, port)}\n` + (opt === 'bind' ? P.closed(ip, port) : opt === 'pass' ? P.denied : P.open)};
  },
  leaks: /shop_\w+|session:\w+|cart:\d+/g};
});
})();
