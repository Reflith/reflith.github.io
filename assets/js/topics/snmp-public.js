/* หัวข้อ: SNMP ใช้คำว่า public  ผลคัดจากการรัน snmpd 5.9 บน Ubuntu จริง ของ Cisco เขียนตามเอกสาร */
(() => {
const {madeUp, topic} = window.SHOP;
const linux = {prompt: '$ ', file: 'snmpd.conf', was: '-rocommunity public', desc: 'Linux db01 6.8.0-45-generic x86_64', run: [['sudo systemctl restart snmpd']],
  v3: ['-rocommunity public', '+createUser monitor SHA-256 "รหัสยาวตัวที่หนึ่ง" AES "รหัสยาวตัวที่สอง"', '+rouser monitor authpriv'], name_: ['-rocommunity public', '+rocommunity kX9-mon-7Qe2'], acl: ['-rocommunity public', '+rocommunity public 10.0.0.50']};
const systems = [{...linux, id: 'ubuntu', name: 'Ubuntu', osName: '24.04', tested: 'ผลจำลองจาก Net-SNMP 5.9 บน Ubuntu 24.04'}, {...linux, id: 'redhat', name: 'Red Hat', osName: '9', desc: 'Linux db01 5.14.0-427.el9.x86_64', tested: 'ผลจำลองจาก Net-SNMP 5.9 บน Ubuntu ค่าใน snmpd.conf ใช้ชื่อเดียวกัน'},
  {id: 'cisco', name: 'Cisco', osName: 'IOS XE', prompt: 'sw1# ', file: 'running-config', desc: 'Cisco IOS Software [Cupertino], Catalyst L3 Switch Software, Version 17.9.4', run: [['copy running-config startup-config', '[OK]']], tested: 'ผลเขียนตามเอกสารของ Cisco ยังไม่ได้รันจริง',
    v3: ['-snmp-server community public RO', '+snmp-server group MON v3 priv', '+snmp-server user monitor MON v3 auth sha รหัสยาวตัวที่หนึ่ง priv aes 128 รหัสยาวตัวที่สอง'], name_: ['-snmp-server community public RO', '+snmp-server community kX9-mon-7Qe2 RO'], acl: ['-snmp-server community public RO', '+access-list 10 permit 10.0.0.50', '+snmp-server community public RO 10']}];
topic('snmp-public', systems, P => ({
  title: 'SNMP ใช้คำว่า public',
  foot: madeUp + P.tested,
  todo: [['หาอุปกรณ์ในวงที่ยังตอบคำว่า public รวมถึงเครื่องพิมพ์และ UPS', 'nmap -sU -p 161 --script snmp-info 10.0.0.0/24'], ['ตั้ง user แบบ v3 ให้ระบบ monitor ก่อน แล้วค่อยลบ community เดิม'], ['ลองถามด้วย public ต้องไม่ตอบ', 'snmpwalk -v2c -c public -t 2 -r 0 10.0.0.20 1.3.6.1.2.1.1'], ['ถ้าไม่ได้ใช้ SNMP เลย ปิดบริการนี้ได้']],
  notes: [['private อันตรายกว่า', 'หลายอุปกรณ์มีคำว่า <code>private</code> ที่แก้ค่าได้ด้วย ต้องลบทั้งสองคำ'], ['v1 และ v2c ไม่เข้ารหัส', 'ชื่อ community ส่งไปแบบอ่านได้ ตั้งชื่อให้ยากแค่ไหนก็ดักได้'], ['v3 แบบ noAuthNoPriv', 'เป็น v3 แต่ไม่ตรวจและไม่เข้ารหัส ต้องใช้ authPriv เท่านั้น']],
  paths: [{path: '/public', label: 'คนในวงแลนถามด้วย public', check: 'ถามด้วย public ไม่ได้'}, {path: '/mon', label: 'ดักฟังตอนระบบ monitor ถาม', check: 'ดักฟังแล้วอ่านไม่ออก'}],
  before: {text: 'ใครในวงก็ถามรุ่น ชื่อเครื่อง และโปรแกรมที่รันอยู่ได้ด้วยคำที่ติดมาจากโรงงาน', see: [['bad', 'ได้ข้อมูลทั้งเครื่อง'], ['bad', 'เห็นคำว่า public']]},
  options: [
    {id: 'v3', best: true, title: 'ใช้ SNMPv3 แบบเข้ารหัส', note: 'มีชื่อผู้ใช้ รหัส และเข้ารหัสข้อมูล', result: 'ถามด้วย public ไม่ได้ และดักฟังก็อ่านไม่ออก', see: [['ok', 'ไม่ตอบ'], ['ok', 'ข้อมูลเข้ารหัส']], files: [{name: P.file, lines: P.v3}]},
    {id: 'name', title: 'เปลี่ยนเป็นชื่อที่เดายาก', note: 'สำหรับอุปกรณ์เก่าที่ไม่มี v3', result: 'เดาไม่ได้แล้ว แต่คนที่ดักฟังในวงยังเห็นชื่อใหม่', see: [['ok', 'ไม่ตอบ'], ['bad', 'เห็นชื่อใหม่ในข้อมูลที่ส่ง']], files: [{name: P.file, lines: P.name_}]},
    {id: 'acl', title: 'ให้ถามได้จากเครื่อง monitor เท่านั้น', note: 'ยังใช้คำว่า public อยู่', result: 'เครื่องอื่นถามไม่ได้ แต่ข้อมูลยังไม่เข้ารหัส และปลอม IP ต้นทางได้', see: [['ok', 'ไม่ตอบเครื่องอื่น'], ['bad', 'ยังดักอ่านได้']], files: [{name: P.file, lines: P.acl}]}],
  respond(opt, path) {
    if (path === '/public') return {url: 'เครื่องในวงแลน', bad: !opt, text: '$ snmpwalk -v2c -c public 10.0.0.20 1.3.6.1.2.1.1\n' + (opt ? 'Timeout: No Response from 10.0.0.20' : `iso.3.6.1.2.1.1.1.0 = STRING: "${P.desc}"\niso.3.6.1.2.1.1.5.0 = STRING: "db01"`)};
    const c = opt === 'name' ? 'kX9-mon-7Qe2' : 'public';
    return {url: 'โปรแกรมดักข้อมูล', bad: opt !== 'v3', text: '10.0.0.50 > 10.0.0.20  UDP 161\n' + (opt === 'v3' ? 'version: v3\nuser: monitor\nencryptedPDU: 9f 3c 71 e0 ...' : `version: v2c\ncommunity: ${c}\nget-next-request 1.3.6.1.2.1.1`)};
  },
  leaks: /STRING: .*|community: .*/g}));
})();
