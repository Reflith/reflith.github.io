/* หัวข้อ: SSH ยังรับวิธีเข้ารหัสแบบเก่า
   ผลคัดจากการต่อจริงกับ OpenSSH 9.6 บน Ubuntu 24.04 และ 9.9 บน Red Hat Enterprise Linux 9 */
(() => {
const {diff, madeUp} = window.SHOP;
const ssh = [
  {id: 'ubuntu', name: 'Ubuntu', osName: '24.04', prompt: '$ ', unit: 'ssh', tested: 'ผลจำลองจาก OpenSSH 9.6 บน Ubuntu 24.04'},
  {id: 'redhat', name: 'Red Hat', osName: '9', prompt: '$ ', unit: 'sshd', tested: 'ผลจำลองจาก OpenSSH 9.9 บน Red Hat Enterprise Linux 9'}];
const no = {mac: 'no matching MAC found', kex: 'no matching key exchange method found', host: 'no matching host key type found'};
const ask = {mac: '-o MACs=hmac-sha1 -c aes256-ctr', kex: '-o KexAlgorithms=diffie-hellman-group14-sha1', host: '-o HostKeyAlgorithms=ssh-rsa'};
const shut = {all: ['mac', 'kex', 'host'], mac: ['mac'], list: ['mac', 'kex', 'host']};
const modern = ['KexAlgorithms curve25519-sha256,curve25519-sha256@libssh.org,diffie-hellman-group16-sha512', 'MACs hmac-sha2-256-etm@openssh.com,hmac-sha2-512-etm@openssh.com', 'HostKeyAlgorithms ssh-ed25519,rsa-sha2-512,rsa-sha2-256'];
const conf = {
  ubuntu: {
    all: [diff('10-hardening.conf')`
+KexAlgorithms -diffie-hellman-*-sha1
+MACs -hmac-sha1*,umac-64*
+HostKeyAlgorithms -ssh-rsa*`],
    mac: [diff('10-hardening.conf')`
+MACs -hmac-sha1*,umac-64*`]},
  redhat: {
    all: [diff('SSH-NO-SHA1.pmod')`
+mac@SSH = -HMAC-SHA1`, diff('crypto policy')`
-DEFAULT:SHA1
+DEFAULT:SSH-NO-SHA1`],
    mac: [diff('SSH-NO-SHA1.pmod')`
+mac@SSH = -HMAC-SHA1`, diff('crypto policy')`
-DEFAULT:SHA1
+DEFAULT:SHA1:SSH-NO-SHA1`]}};

(window.TOPICS ??= {})['ssh-old'] = Object.assign(P => {
  const rh = P.id === 'redhat', reload = `sudo sshd -t && sudo systemctl reload ${P.unit}`;
  const list = [{name: '10-hardening.conf', lines: modern.map(l => '+' + l)}];
  const policy = v => [['sudo update-crypto-policies --set ' + v, 'Setting system policy to ' + v], ['sudo systemctl restart sshd']];
  const respond = (opt, path) => {
    const url = 'ssh shop.example.com';
    if (path === '/new') return {url, text: '$ ssh -v deploy@shop.example.com\ndebug1: kex: algorithm: curve25519-sha256\ndebug1: kex: host key algorithm: ssh-ed25519\nAuthenticated to shop.example.com ([203.0.113.10]:22) using "publickey".'};
    const off = shut[opt] || [];
    return {url, off, text: ['mac', 'kex', 'host'].map(k => `$ ssh ${ask[k]} shop.example.com\n` + (off.includes(k) ? `Unable to negotiate: ${no[k]}` : 'Authenticated to shop.example.com')).join('\n\n')};
  };
  return {
  title: 'SSH ยังรับวิธีเข้ารหัสแบบเก่า',
  foot: madeUp + P.tested,
  todo: [
    ['เปิด SSH ค้างไว้อีกหน้าต่างหนึ่งก่อนแก้ ถ้าตั้งผิดจะได้เข้าไปแก้คืนได้'],
    ['ดูว่าตอนนี้เปิดอะไรไว้บ้าง', "sudo sshd -T | grep -iE '^(macs|kexalgorithms|hostkeyalgorithms)'"],
    ...(rh ? [['วางไฟล์ .pmod ไว้ที่ <code>/etc/crypto-policies/policies/modules/</code> แล้วตั้ง policy', 'sudo update-crypto-policies --set DEFAULT:SSH-NO-SHA1 && sudo systemctl restart sshd']]
      : [['วางไฟล์ไว้ที่ <code>/etc/ssh/sshd_config.d/10-hardening.conf</code> แล้วตรวจก่อน reload', reload]]),
    ['เปิดหน้าต่างใหม่ลอง login ให้ได้ก่อน แล้วค่อยปิดหน้าต่างเดิม'],
    ['ลองบังคับใช้แบบเก่า ต้องต่อไม่ได้', 'ssh -o MACs=hmac-sha1 -c aes256-ctr user@your-server.example']],
  notes: [
    rh ? ['แก้ที่ sshd_config ก็ได้ แต่ไม่ควรเริ่มจากตรงนั้น', 'บรรทัดแบบลบ เช่น <code>MACs -hmac-sha1*</code> จะลบจากชุดของ OpenSSH ไม่ใช่ชุดของ Red Hat ใช้ crypto policy แทนจะได้ค่าที่ Red Hat ดูแลให้']
      : ['เขียนไว้แล้วแต่ไม่มีผล', 'SSH ใช้บรรทัดแรกที่เจอของแต่ละค่า ถ้ามีไฟล์อื่นตั้งไว้ก่อนหน้า ไฟล์ของเราจะไม่มีผล จึงตั้งชื่อขึ้นต้นด้วย 10'],
    ['โปรแกรมเก่าต่อไม่ได้', 'อุปกรณ์เครือข่ายหรือโปรแกรมโอนไฟล์รุ่นเก่าอาจใช้ได้แค่ SHA-1 ให้อัปเดตตัวนั้น แทนการเปิดไว้ให้ทั้งเครื่อง'],
    ['ssh-rsa กับ key แบบ RSA', 'ปิดแค่ลายเซ็นแบบ SHA-1 เท่านั้น key แบบ RSA เดิมยังใช้ได้ผ่าน <code>rsa-sha2-256</code> และ <code>rsa-sha2-512</code>']],
  paths: [{path: '/old', label: 'โปรแกรมรุ่นเก่าที่ใช้ SHA-1'}, {path: '/new', label: 'โปรแกรมรุ่นปัจจุบัน'}],
  before: {text: 'มีคนเปิด SHA-1 ไว้ให้เครื่องเก่า แล้วไม่ได้ปิดกลับ',
    see: {'/old': ['bad', 'ต่อด้วย SHA-1 ได้ทั้ง 3 แบบ'], '/new': ['ok', 'ต่อได้ปกติ']}},
  options: [
    {id: 'all', best: true, title: 'ปิดของเก่าให้ครบทั้ง 3 ส่วน', note: 'ทั้ง MAC, การแลกกุญแจ และลายเซ็นของเครื่อง',
     result: 'ต่อด้วย SHA-1 ไม่ได้แล้ว และได้ของใหม่เองเมื่ออัปเดต',
     see: {'/old': ['ok', 'ต่อไม่ได้ทั้ง 3 แบบ'], '/new': ['ok', 'ต่อได้ปกติ']}, files: conf[P.id].all, run: rh ? policy('DEFAULT:SSH-NO-SHA1') : [['sudo sshd -t'], ['sudo systemctl reload ssh']]},
    {id: 'list', title: 'ระบุเฉพาะแบบใหม่ที่อนุญาต', note: 'คุมได้ละเอียด แต่ต้องมาปรับรายชื่อเอง',
     result: 'ต่อได้เฉพาะแบบที่เลือกไว้ แต่ต้องกลับมาเพิ่มเองเมื่อมีแบบใหม่',
     see: {'/old': ['ok', 'ต่อไม่ได้ทั้ง 3 แบบ'], '/new': ['ok', 'ต่อได้ปกติ']}, files: list, run: [['sudo sshd -t'], ['sudo systemctl reload ' + P.unit]]},
    {id: 'mac', title: 'ปิดเฉพาะ MAC', note: 'แก้เท่าที่โปรแกรมสแกนเตือนมาข้อเดียว',
     result: 'MAC แบบเก่าปิดแล้ว แต่อีกสองส่วนยังรับ SHA-1',
     see: {'/old': ['bad', 'ยังต่อได้อีก 2 แบบ'], '/new': ['ok', 'ต่อได้ปกติ']}, files: conf[P.id].mac, run: rh ? policy('DEFAULT:SHA1:SSH-NO-SHA1') : [['sudo sshd -t'], ['sudo systemctl reload ssh']]}],
  respond,
  checks: get => ['mac', 'kex', 'host'].map(k => ({name: 'ปิดแล้ว: ' + k, ok: get('/old').off.includes(k)})),
  compare: {title: 'ผลของการต่อด้วยแบบเก่า', text: id => respond(id, '/old').text},
  leaks: /Authenticated to shop\.example\.com$/gm
  };
}, {systems: ssh});
})();
