/* หัวข้อ: ยังรับ cipher แบบเก่า  ผลของ nginx และ Apache คัดจาก openssl s_client ต่อกับของจริง ของ IIS เขียนตามเอกสาร */
(() => {
const {host, topic} = window.SHOP;
const good = ['ECDHE-ECDSA-AES128-GCM-SHA256', 'ECDHE-RSA-AES128-GCM-SHA256', 'ECDHE-RSA-AES256-GCM-SHA384', 'ECDHE-RSA-CHACHA20-POLY1305'].join(':');
const sets = {modern: good, cbc: 'ECDHE+AESGCM:ECDHE+CHACHA20:ECDHE+AES', high: 'HIGH:!aNULL:!MD5:!3DES'};
topic('weak-cipher', null, P => {
  const iis = P.server === 'iis', old = P.os === 'redhat' ? 'PROFILE=SYSTEM' : null;
  const conf = id => iis ? [{name: 'cipher.ps1', lines: id === 'high' ? ['+Disable-TlsCipherSuite -Name "TLS_RSA_WITH_3DES_EDE_CBC_SHA"'] : ['+Get-TlsCipherSuite |', `+  Where-Object Name -match '^TLS_RSA_${id === 'modern' ? '|_CBC_' : ''}' |`, '+  ForEach-Object { Disable-TlsCipherSuite -Name $_.Name }']}]
    : P.server === 'nginx' ? [{name: 'nginx.conf', lines: ['http {', '    ssl_protocols TLSv1.2 TLSv1.3;', ...(old ? [`-    ssl_ciphers ${old};`] : []), `+    ssl_ciphers ${sets[id]};`, '    # ค่าเดิมที่เหลือ', '}']}]
    : [{name: 'ssl.conf', lines: [`-SSLCipherSuite ${old || 'HIGH:!aNULL'}`, `+SSLCipherSuite ${sets[id]}`]}];
  const ask = (c, r) => `${P.prompt}openssl s_client -connect ${host}:443 -tls1_2 -cipher ${c}\n${r}`, no = 'New, (NONE), Cipher is (NONE)';
  return {
  title: 'ยังรับ cipher แบบเก่า',
  todo: [['ดูว่าตอนนี้รับอะไรบ้าง', 'nmap --script ssl-enum-ciphers -p 443 your-domain.example'], P.apply, ['รันคำสั่งเดิมซ้ำ ต้องไม่เหลือชื่อที่ขึ้นต้นด้วย TLS_RSA และไม่มีคำว่า CBC'], ['ลองเปิดเว็บจากมือถือเครื่องเก่าและระบบที่เรียก API ของเรา']],
  notes: [['HIGH ไม่ได้แปลว่าปลอดภัย', 'คำนี้ของ OpenSSL ยังรวม AES128-SHA และการแลกกุญแจแบบ RSA ไว้ด้วย'],
    P.os === 'redhat' ? ['ตั้งทั้งเครื่อง', 'ค่า PROFILE=SYSTEM มาจาก crypto policy ถ้าเขียนรายชื่อเองในไฟล์นี้ เว็บจะไม่ตามค่าของเครื่องอีก'] : iis ? ['ต้อง restart เครื่อง', 'การเปิดปิด cipher ของ Windows มีผลกับทุกโปรแกรมในเครื่อง ควรลองในเครื่องทดสอบก่อน'] : ['TLS 1.3 ไม่ต้องตั้ง', 'cipher ของ TLS 1.3 ปลอดภัยทั้งหมดอยู่แล้ว ค่านี้มีผลกับ TLS 1.2 เท่านั้น'],
    ['ใช้ค่าสำเร็จรูป', 'Mozilla SSL Configuration Generator ออกค่าให้ตาม server และรุ่นที่ใช้']],
  paths: [{path: '/old', label: 'ขอใช้ cipher แบบเก่า', check: 'ไม่รับ cipher แบบเก่า'}, {path: '/new', label: 'เบราว์เซอร์ปัจจุบัน'}],
  before: {text: 'server ยังรับวิธีเข้ารหัสที่ถอดย้อนหลังได้ถ้ากุญแจหลุด', see: [['bad', 'รับทั้งสองแบบ'], ['ok', 'ใช้แบบใหม่อยู่แล้ว']]},
  options: [
    {id: 'modern', best: true, title: 'รับเฉพาะแบบใหม่', note: 'ECDHE คู่กับ AES-GCM หรือ ChaCha20 เท่านั้น', result: 'เหลือเฉพาะแบบที่ถึงกุญแจหลุดก็ถอดของเก่าไม่ได้', see: [['ok', 'ไม่รับทั้งสองแบบ'], ['ok', 'ต่อได้ปกติ']], files: conf('modern')},
    {id: 'cbc', title: 'ปิดเฉพาะการแลกกุญแจแบบ RSA', note: 'เก็บ CBC ไว้ให้อุปกรณ์เก่าที่รองรับ ECDHE', result: 'ถอดย้อนหลังไม่ได้แล้ว แต่ CBC ยังเปิดอยู่ โปรแกรมสแกนจะยังเตือน', see: [['bad', 'ยังรับแบบ CBC'], ['ok', 'ต่อได้ปกติ']], files: conf('cbc')},
    {id: 'high', useless: true, title: iis ? 'ปิดแค่ 3DES' : 'ใช้ HIGH และตัด MD5, 3DES', note: 'ค่าที่เจอบ่อยในบทความเก่า', result: 'ตัวที่ตัดออกแทบไม่มีใครใช้อยู่แล้ว แบบเก่าที่เหลือยังรับครบ', see: [['bad', 'ยังรับทั้งสองแบบ'], ['ok', 'ต่อได้ปกติ']], files: conf('high')}],
  respond(opt, path) {
    if (path === '/new') return {url: host + ':443', text: ask('ECDHE-RSA-AES128-GCM-SHA256', 'New, TLSv1.2, Cipher is ECDHE-RSA-AES128-GCM-SHA256')};
    const rsa = !opt || opt === 'high', cbc = opt !== 'modern';
    return {url: host + ':443', bad: cbc, text: ask('AES128-SHA', rsa ? 'New, SSLv3, Cipher is AES128-SHA' : no) + '\n\n' + ask('ECDHE-RSA-AES128-SHA', cbc ? 'New, TLSv1.0, Cipher is ECDHE-RSA-AES128-SHA' : no)};
  },
  leaks: /Cipher is (ECDHE-RSA-)?AES128-SHA$/gm};
});
})();
