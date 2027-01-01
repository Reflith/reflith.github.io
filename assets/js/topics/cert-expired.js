/* หัวข้อ: ใบรับรอง HTTPS หมดอายุ  ข้อความของ openssl เป็นของจริง ผลของ certbot และ win-acme เขียนตามเอกสาร */
(() => {
const {host, home, browserError, topic} = window.SHOP;
const warn = code => browserError('Your connection is not private', `Attackers might be trying to steal your information from <b>${host}</b> (for example, passwords, messages, or credit cards).`, code);
topic('cert-expired', null, P => {
  const iis = P.server === 'iis', plug = P.server === 'nginx' ? '--nginx' : '--apache';
  const auto = iis ? `.\\wacs.exe --source iis --host ${host}` : `sudo certbot ${plug} -d ${host}`, unit = P.server === 'nginx' ? 'nginx' : P.os === 'redhat' ? 'httpd' : 'apache2';
  const self = iis ? `New-SelfSignedCertificate -DnsName ${host} -NotAfter (Get-Date).AddYears(10)` : `openssl req -x509 -newkey rsa:2048 -nodes -days 3650 -subj /CN=${host} -keyout shop.key -out shop.crt`;
  const ask = (day, r) => `${P.prompt}openssl s_client -connect ${host}:443   # ${day}\n${r}`;
  return {
  title: 'ใบรับรอง HTTPS หมดอายุ',
  todo: [['ดูวันหมดอายุของทุกโดเมนที่มี ไม่ใช่แค่เว็บหลัก', 'echo | openssl s_client -connect your-domain.example:443 2>/dev/null | openssl x509 -noout -enddate'],
    iis ? ['ติดตั้ง win-acme แล้วขอใบรับรอง โปรแกรมจะสร้างงานต่ออายุใน Task Scheduler ให้เอง', '.\\wacs.exe'] : ['ติดตั้ง certbot แล้วขอใบรับรอง', `sudo certbot ${plug} -d your-domain.example`],
    iis ? ['ลองต่ออายุดูว่าผ่านจริง', '.\\wacs.exe --renew --force'] : ['ลองซ้อมต่ออายุ ต้องผ่านโดยไม่มี error', 'sudo certbot renew --dry-run'], ['ตั้งแจ้งเตือนเมื่อเหลือไม่ถึง 14 วัน เผื่อการต่ออายุเองล้มเหลว']],
  notes: [['อายุใบรับรองสั้นลงเรื่อยๆ', 'ตั้งแต่มีนาคม 2026 ออกได้ไม่เกิน 200 วัน และจะลดเหลือ 47 วันในปี 2029 การต่อด้วยมือจะถี่ขึ้นทุกปี'],
    ['ต่ออายุแล้วเว็บยังใช้ใบเก่า', iis ? 'เช็กว่า binding ของเว็บชี้ไปใบใหม่แล้ว' : `ต้อง reload ${unit} ด้วย certbot ทำให้เองเมื่อใช้ ${plug}`], ['เว็บภายในที่ไม่มีอินเทอร์เน็ต', 'ใช้ CA ของบริษัทแล้วลงในเครื่องพนักงาน อย่าสอนให้กดข้ามคำเตือน']],
  paths: [{path: '/now', label: 'ลูกค้าเปิดเว็บวันนี้', check: 'วันนี้ใบรับรองใช้ได้'}, {path: '/later', label: 'เปิดอีกครั้งในปีหน้า', check: 'ปีหน้ายังใช้ได้โดยไม่ต้องจำ'}],
  before: {text: 'ลูกค้าเจอหน้าคำเตือนแทนหน้าเว็บ และบางคนจะกดข้ามจนชิน', see: [['bad', 'หมดอายุแล้ว'], ['bad', 'ยังหมดอายุอยู่']]},
  options: [
    {id: 'auto', best: true, title: 'ใช้ใบรับรองที่ต่ออายุเอง', note: iis ? 'win-acme ขอและต่อให้จาก Let’s Encrypt' : 'certbot ขอและต่อให้จาก Let’s Encrypt', result: 'เปิดได้ปกติ และไม่ต้องมีใครคอยจำวันหมดอายุ', see: [['ok', 'เปิดได้ปกติ'], ['ok', 'ต่ออายุให้เองแล้ว']], files: [{name: iis ? 'cert.ps1' : 'cert.sh', lines: ['+' + auto]}], run: [[auto, iis ? 'Adding Task Scheduler entry' : 'Certbot has set up a scheduled task to automatically renew this certificate in the background.']]},
    {id: 'manual', title: 'ซื้อใบใหม่แล้วใส่เอง', note: 'ใช้ได้ทันที แต่ต้องมีคนจำว่าหมดเมื่อไหร่', result: 'วันนี้ใช้ได้แล้ว แต่ปีหน้าจะหมดอายุอีกถ้าไม่มีใครจำ', see: [['ok', 'เปิดได้ปกติ'], ['bad', 'ไม่มีใครต่อ หมดอายุอีกรอบ']], files: [{name: iis ? 'cert.ps1' : 'cert.sh', lines: [iis ? '+Import-PfxCertificate shop-2027.pfx -CertStoreLocation Cert:\\LocalMachine\\My' : '+sudo cp shop-2027.crt shop-2027.key /etc/ssl/shop/']}], run: iis ? P.run : [['sudo systemctl reload ' + unit]]},
    {id: 'self', useless: true, title: 'ออกใบรับรองเอง อายุ 10 ปี', note: 'ไม่ต้องต่ออายุบ่อย', result: 'เบราว์เซอร์ไม่รู้จักคนออก จึงขึ้นคำเตือนเหมือนเดิม', see: [['bad', 'เปลี่ยนแค่รหัสของคำเตือน'], ['bad', 'ยังขึ้นคำเตือน']], files: [{name: iis ? 'cert.ps1' : 'cert.sh', lines: ['+' + self]}], run: [[self]]}],
  respond(opt, path) {
    const now = path === '/now', day = now ? '1 มกราคม 2027' : '1 มกราคม 2028', ok = opt === 'auto' || (opt === 'manual' && now);
    const r = ok ? 'Verify return code: 0 (ok)' : opt === 'self' ? 'Verify return code: 18 (self-signed certificate)' : 'Verify return code: 10 (certificate has expired)';
    return {url: 'https://' + host, bad: !ok, body: ok ? home : warn(opt === 'self' ? '<x-leak>NET::ERR_CERT_AUTHORITY_INVALID</x-leak>' : '<x-leak>NET::ERR_CERT_DATE_INVALID</x-leak>'), line: ask(day, r)};
  },
  leaks: /Verify return code: 1\d .*/g};
});
})();
