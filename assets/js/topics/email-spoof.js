/* หัวข้อ: คนอื่นส่งอีเมลในชื่อโดเมนเราได้  ผลในกล่องจดหมายเขียนตามกฎของ SPF, DKIM และ DMARC ยังไม่ได้ส่งเมลจริง */
(() => {
const {page, madeUp, topic} = window.SHOP;
const d = 'shop.example.com';
const mail = (from, subject, text, note, bad) => page(`<h1>${subject}</h1><p>จาก: <b>ร้านแก้วดินเผา</b> &lt;${from}&gt;</p><div class="card">${text}</div><p>${bad ? `<mark>${note}</mark>` : note}</p>`, 'กล่องจดหมาย');
const systems = [
  {id: 'google', name: 'Google', osName: 'Workspace', spf: 'include:_spf.google.com', dkim: 'google._domainkey', key: 'v=DKIM1; k=rsa; p=ค่าที่ได้จาก Google Admin', where: 'Google Admin: Apps, Gmail, Authenticate email'},
  {id: 'm365', name: 'Microsoft', osName: '365', spf: 'include:spf.protection.outlook.com', dkim: 'selector1._domainkey', cname: 'ค่าที่ได้จาก Microsoft Defender', where: 'Microsoft Defender: Email authentication settings'},
  {id: 'own', name: 'เครื่องของเรา', osName: 'Postfix', spf: 'ip4:203.0.113.25', dkim: 'mail._domainkey', key: 'v=DKIM1; k=rsa; p=ค่าจากไฟล์ mail.txt', where: 'OpenDKIM: opendkim-genkey -s mail -d ' + d}
].map(s => ({...s, prompt: '$ '}));
topic('email-spoof', systems, P => {
  const spf = `+${d}.  TXT  "v=spf1 ${P.spf} -all"`, dkim = `+${P.dkim}.${d}.  ${P.cname ? 'CNAME  ' + P.cname : `TXT  "${P.key}"`}`, dmarc = p => `+_dmarc.${d}.  TXT  "v=DMARC1; p=${p}; rua=mailto:dmarc@${d}"`;
  const zone = (...lines) => [{name: 'DNS ของ ' + d, lines}], dig = [[`dig +short TXT _dmarc.${d}`]];
  return {
  title: 'คนอื่นส่งอีเมลในชื่อเราได้',
  foot: madeUp + 'ผลในกล่องจดหมายเขียนตามกฎของ SPF, DKIM และ DMARC ยังไม่ได้ส่งเมลจริง',
  todo: [['จดระบบทุกตัวที่ส่งเมลในชื่อโดเมนนี้ เช่น ระบบใบเสร็จ จดหมายข่าว และระบบ HR'], ['ใส่ SPF และเปิด DKIM ที่ ' + P.where], ['เริ่ม DMARC ที่ <code>p=none</code> อ่านรายงาน 2 ถึง 4 สัปดาห์ แล้วขยับเป็น quarantine และ reject'], ['เช็กค่าที่ประกาศอยู่', 'dig +short TXT your-domain.example; dig +short TXT _dmarc.your-domain.example']],
  notes: [['ใส่ reject ทันทีแล้วเมลจริงหาย', 'ระบบที่ลืมจดไว้จะโดนปฏิเสธด้วย จึงต้องดูรายงานก่อน'], ['SPF มีได้บรรทัดเดียว', 'ถ้ามีสองบรรทัดจะใช้ไม่ได้ทั้งคู่ ให้รวม include ไว้ด้วยกัน และค้นชื่อต่อได้ไม่เกิน 10 ครั้ง'], ['โดเมนที่ไม่ได้ใช้ส่งเมล', 'ใส่ <code>v=spf1 -all</code> และ <code>p=reject</code> ได้เลย โดเมนพวกนี้มักโดนเอาไปปลอม']],
  paths: [{path: '/fake', label: 'เมลปลอมที่ส่งในชื่อร้าน', check: 'เมลปลอมไม่ถึงกล่องจดหมาย'}, {path: '/real', label: 'ใบเสร็จจริงจากร้าน'}],
  before: {text: 'โดเมนไม่ได้บอกว่าใครส่งเมลแทนได้บ้าง เมลปลอมจึงเข้ากล่องจดหมายเหมือนเมลจริง', see: [['bad', 'ลูกค้าเห็นเป็นเมลจากร้าน'], ['ok', 'ส่งถึงปกติ']]},
  options: [
    {id: 'reject', best: true, title: 'SPF, DKIM และ DMARC แบบ reject', note: 'บอกผู้รับว่าเมลที่ตรวจไม่ผ่านให้ทิ้งเลย', result: 'เมลปลอมในชื่อโดเมนนี้โดนปฏิเสธก่อนถึงลูกค้า', see: [['ok', 'ผู้รับปฏิเสธ'], ['ok', 'ส่งถึงปกติ']], files: zone(spf, dkim, dmarc('reject')), run: dig},
    {id: 'none', title: 'DMARC แบบ none', note: 'ขั้นแรกที่ถูกต้อง แต่ไม่ควรหยุดแค่นี้', result: 'เริ่มเห็นรายงานว่าใครปลอมบ้าง แต่เมลปลอมยังเข้ากล่อง', see: [['bad', 'ยังเข้ากล่องเหมือนเดิม'], ['ok', 'ส่งถึงปกติ']], files: zone(spf, dkim, dmarc('none')), run: dig},
    {id: 'spf', title: 'ใส่ SPF อย่างเดียว', note: 'บรรทัดเดียวจบ', result: 'SPF ตรวจที่อยู่ที่ใช้ส่งเบื้องหลัง ไม่ได้ตรวจชื่อที่ลูกค้าเห็น คนปลอมจึงยังเลี่ยงได้', see: [['bad', 'ชื่อที่ลูกค้าเห็นยังปลอมได้'], ['ok', 'ส่งถึงปกติ']], files: zone(spf), run: [[`dig +short TXT ${d}`]]}],
  respond(opt, path) {
    const auth = s => `Authentication-Results: mx.example.net;\n  ${s}`;
    if (path === '/real') return {url: 'กล่องจดหมายของลูกค้า', body: mail('pay@' + d, 'ใบเสร็จ #1001', 'ขอบคุณที่ซื้อแก้วหู ยอด 590 บาท', 'เข้ากล่องจดหมาย'), line: 'From: pay@' + d + '\n' + auth(!opt ? 'spf=none dkim=none dmarc=none' : opt === 'spf' ? 'spf=pass dkim=none dmarc=none' : `spf=pass dkim=pass dmarc=pass (p=${opt})`)};
    const line = 'From: pay@' + d + '\n' + auth(!opt ? 'spf=none dkim=none dmarc=none' : opt === 'spf' ? 'spf=pass smtp.mailfrom=bulk.example.org dkim=none dmarc=none' : `spf=pass smtp.mailfrom=bulk.example.org dkim=none dmarc=fail (p=${opt})`);
    if (opt === 'reject') return {url: 'กล่องจดหมายของลูกค้า', body: page('<h1>ไม่มีจดหมายใหม่</h1><p>เมลปลอมโดนปฏิเสธตั้งแต่ก่อนเข้ากล่อง</p>', 'กล่องจดหมาย'), line: line + '\n550 5.7.26 Rejected: DMARC policy of ' + d};
    return {url: 'กล่องจดหมายของลูกค้า', bad: true, body: mail('pay@' + d, 'แจ้งเปลี่ยนบัญชีรับเงิน', 'กรุณาโอนค่าสินค้าเข้าบัญชีใหม่ 000-0-00000-0', 'ส่งมาจากเครื่องของคนอื่น', true), line: line + '\nเข้ากล่องจดหมาย'};
  },
  leaks: /^เข้ากล่องจดหมาย$/gm};
});
})();
