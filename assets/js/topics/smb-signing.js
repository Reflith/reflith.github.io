/* หัวข้อ: แชร์ไฟล์ไม่บังคับเซ็นข้อมูล (SMB signing)  ผลของ nmap คัดจากการสแกน Samba 4.19 จริง ของ Windows เขียนตามเอกสาร */
(() => {
const {diff, madeUp, topic} = window.SHOP;
const samba = {prompt: '$ ', tested: 'ผลจำลองจาก Samba 4.19 บน Ubuntu ที่สแกนด้วย nmap'};
const conf = l => [{name: 'smb.conf', lines: ['[global]', ...l]}], reload = u => [['testparm -s', 'Loaded services file OK.'], ['sudo systemctl restart ' + u]];
const systems = [
  {id: 'windows', name: 'Windows', osName: 'Server', prompt: 'PS> ', tested: 'ผลเขียนตามเอกสารของ Microsoft ยังไม่ได้รันเทียบกับเครื่องจริง', check: 'Get-SmbServerConfiguration | Select RequireSecuritySignature',
    both: [{name: 'smb.ps1', lines: ['+Set-SmbServerConfiguration -RequireSecuritySignature $true -Force', '+Set-SmbClientConfiguration -RequireSecuritySignature $true -Force']}], client: [{name: 'smb.ps1', lines: ['+Set-SmbClientConfiguration -RequireSecuritySignature $true -Force']}], v1: [{name: 'smb1.ps1', lines: ['+Set-SmbServerConfiguration -EnableSMB1Protocol $false -Force']}]},
  ...[['ubuntu', 'Ubuntu', 'smbd'], ['redhat', 'Red Hat', 'smb']].map(([id, osName, unit]) => ({...samba, id, name: 'Samba', osName, unit, check: 'testparm -s --parameter-name="server signing"',
    both: conf(['+    server signing = mandatory', '+    client signing = required']), client: conf(['+    client signing = required']), v1: conf(['+    server min protocol = SMB2']), ...(id === 'redhat' ? {tested: samba.tested + ' ค่าใน smb.conf ใช้ชื่อเดียวกัน'} : {})}))];
topic('smb-signing', systems, P => {
  const win = P.id === 'windows', run = f => win ? f[0].lines.map(l => [l.slice(1)]) : reload(P.unit);
  return {
  title: 'แชร์ไฟล์ไม่บังคับเซ็นข้อมูล',
  foot: madeUp + P.tested,
  todo: [['ดูค่าปัจจุบัน', P.check], ['เช็กว่ามีเครื่องพิมพ์ เครื่องสแกน หรือ NAS รุ่นเก่าที่ต่อแชร์นี้ไหม บางรุ่นเซ็นไม่ได้'], win ? ['ตั้งผ่าน Group Policy ให้ครบทุกเครื่อง ที่ Security Options: Microsoft network server และ client: Digitally sign communications (always)'] : ['แก้ smb.conf แล้ว restart', `testparm -s && sudo systemctl restart ${P.unit}`], ['สแกนซ้ำ ต้องขึ้นว่า enabled and required', 'nmap --script smb2-security-mode -p 445 10.0.0.0/24']],
  notes: [['enabled แต่ไม่ required', 'แปลว่าเซ็นได้ถ้าอีกฝั่งขอ คนที่อยู่ตรงกลางแค่ไม่ขอ ก็ส่งต่อได้'], ['ปิดทางให้ดักด้วย', 'ปิด LLMNR และ NBT-NS ทั้งองค์กร คนโจมตีใช้สองตัวนี้หลอกให้เครื่องส่งรหัสมาให้'], ['ช้าลงไหม', 'เครื่องรุ่นปัจจุบันแทบไม่รู้สึก ถ้าเป็นแชร์ไฟล์ใหญ่มาก ให้ลองวัดก่อน']],
  paths: [{path: '/relay', label: 'คนในวงแลนดักแล้วส่งต่อ', check: 'ส่งต่อการ login ไม่ได้'}, {path: '/use', label: 'พนักงานเปิดโฟลเดอร์แชร์'}],
  before: {text: 'เครื่องยอมรับการเชื่อมต่อที่ไม่ได้เซ็น คนในวงแลนจึงเอาการ login ของพนักงานไปใช้ต่อได้', see: [['bad', 'เซ็นได้แต่ไม่บังคับ'], ['ok', 'ใช้ได้ปกติ']]},
  options: [
    {id: 'require', best: true, title: 'บังคับเซ็นทั้งสองฝั่ง', note: 'ทั้งเครื่องที่แชร์และเครื่องที่ไปต่อ', result: 'การเชื่อมต่อที่ถูกส่งต่อจะเซ็นไม่ได้ เครื่องจึงไม่รับ', see: [['ok', 'บังคับเซ็นแล้ว'], ['ok', 'ใช้ได้ปกติ']], files: P.both, run: run(P.both)},
    {id: 'client', title: 'บังคับเฉพาะฝั่งที่ไปต่อ', note: 'เครื่องนี้จะไม่ยอมต่อไปหาเครื่องที่ไม่เซ็น', result: 'เครื่องนี้ปลอดภัยขึ้นตอนไปต่อที่อื่น แต่แชร์ของมันเองยังรับแบบไม่เซ็น', see: [['bad', 'แชร์นี้ยังไม่บังคับ'], ['ok', 'ใช้ได้ปกติ']], files: P.client, run: run(P.client)},
    {id: 'v1', useless: true, title: 'ปิด SMBv1 อย่างเดียว', note: 'ควรปิดอยู่แล้ว แต่เป็นคนละเรื่อง', result: 'SMBv2 และ v3 ยังไม่บังคับเซ็นเหมือนเดิม', see: [['bad', 'ยังไม่บังคับเซ็น'], ['ok', 'ใช้ได้ปกติ']], files: P.v1, run: run(P.v1)}],
  respond(opt, path) {
    if (path === '/use') return {url: 'เครื่องของพนักงาน', text: win ? 'PS> Get-ChildItem \\\\files\\orders\n2026-12.xlsx\n2027-01.xlsx' : '$ smbclient //files/orders -U manee -c ls\n  2026-12.xlsx\n  2027-01.xlsx'};
    const bad = opt !== 'require';
    return {url: 'เครื่องในวงแลน', bad, text: `$ nmap --script smb2-security-mode -p 445 files\n| smb2-security-mode:\n|   3:1:1:\n|_    Message signing enabled ${bad ? 'but not' : 'and'} required`};
  },
  leaks: /enabled but not required/g};
});
})();
