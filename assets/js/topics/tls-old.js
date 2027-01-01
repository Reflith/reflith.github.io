/* หัวข้อ: ยังเปิด TLS 1.0 และ 1.1
   ผลของ nginx และ Apache คัดจาก openssl s_client 3.0.13 ต่อกับของจริงด้วยค่าชุดเดียวกัน ของ IIS เขียนตามเอกสาร */
(() => {
const {host} = window.SHOP;
const all = {null: ['TLSv1', 'TLSv1.1', 'TLSv1.2', 'TLSv1.3'], tls11: ['TLSv1.1', 'TLSv1.2', 'TLSv1.3'], modern: ['TLSv1.2', 'TLSv1.3'], only13: ['TLSv1.3']};
const key = 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\SecurityProviders\\SCHANNEL\\Protocols';
const confs = {
  nginx: id => [{name: 'nginx.conf', lines: ['http {', `-    ssl_protocols ${all.null.join(' ')};`, `+    ssl_protocols ${all[id].join(' ')};`, '    # ค่าเดิมที่เหลือ', '}']}],
  apache: id => [{name: 'ssl.conf', lines: ['-SSLProtocol all -SSLv3', `+SSLProtocol -all ${all[id].map(v => '+' + v).join(' ')}`]}],
  iis: id => [{name: 'disable-tls.ps1', lines: [`+$base = '${key}'`,
    `+foreach ($v in ${all.null.filter(v => !all[id].includes(v)).map(v => `'${v.replace(/v1$/, 'v1.0').replace('v', ' ')}'`).join(', ')}) {`,
    '+  New-Item "$base\\$v\\Server" -Force | Out-Null',
    '+  Set-ItemProperty "$base\\$v\\Server" -Name Enabled -Value 0 -Type DWord',
    '+  Set-ItemProperty "$base\\$v\\Server" -Name DisabledByDefault -Value 1 -Type DWord', '+}']}]};
const ok = {
  'TLSv1': 'New, TLSv1.0, Cipher is ECDHE-RSA-AES256-SHA\nProtocol  : TLSv1',
  'TLSv1.1': 'New, TLSv1.0, Cipher is ECDHE-RSA-AES256-SHA\nProtocol  : TLSv1.1',
  'TLSv1.2': 'New, TLSv1.2, Cipher is ECDHE-RSA-AES256-GCM-SHA384',
  'TLSv1.3': 'New, TLSv1.3, Cipher is TLS_AES_256_GCM_SHA384'};
const flag = {'TLSv1': '-tls1', 'TLSv1.1': '-tls1_1', 'TLSv1.2': '-tls1_2', 'TLSv1.3': '-tls1_3'};
const no = iis => (iis ? '' : 'tlsv1 alert protocol version\n') + 'New, (NONE), Cipher is (NONE)';

const tested = {
  nginx: 'ผลจำลองจาก nginx 1.24.0 บน Ubuntu ที่ตั้งให้ OpenSSL ยอมรับโปรโตคอลเก่า',
  apache: 'ผลจำลองจาก Apache 2.4.58 บน Ubuntu ที่ตั้งให้ OpenSSL ยอมรับโปรโตคอลเก่า',
  redhat: 'ผลจำลองจาก Red Hat Enterprise Linux 8 ที่มีคนเขียนบรรทัดนี้เปิดโปรโตคอลเก่าไว้ ค่าที่ติดตั้งมาปิด TLS 1.0 และ 1.1 ให้แล้ว แต่บรรทัดในไฟล์ของเว็บชนะค่าของเครื่อง',
  iis: 'ตัวอย่างนี้คือ Windows Server 2022 ซึ่งเปิด TLS 1.0 และ 1.1 มาตั้งแต่ติดตั้ง ผลเขียนตามเอกสารของ Microsoft ยังไม่ได้รันเทียบกับเครื่องจริง'};

(window.TOPICS ??= {})['tls-old'] = P => {
  const iis = P.server === 'iis', redhat = P.os === 'redhat', conf = confs[P.server];
  const pipe = iis ? '' : ' </dev/null';
  return {
  title: 'ยังเปิด TLS 1.0 และ 1.1',
  foot: 'โดเมนในหน้านี้เป็นเรื่องสมมติ ' + (redhat ? tested.redhat : tested[P.server]),
  todo: [
    ...(iis ? [['เช็กก่อนว่าโปรแกรมอื่นบนเครื่องไม่ได้ใช้ TLS รุ่นเก่า เพราะค่านี้มีผลทั้งเครื่อง ไม่ใช่แค่ IIS'], ['เปิด PowerShell แบบ Administrator แล้วรัน script', '.\\disable-tls.ps1'], ['ต้อง restart เครื่องก่อน ค่าจึงมีผล', 'Restart-Computer']]
      : [P.server === 'nginx' ? ['ดูก่อนว่ามีที่ไหนตั้ง <code>ssl_protocols</code> ไว้บ้าง แล้วแก้ให้ครบทุกที่', 'sudo nginx -T 2>/dev/null | grep -n ssl_protocols']
        : ['ดูก่อนว่ามีที่ไหนตั้ง <code>SSLProtocol</code> ไว้บ้าง แล้วแก้ให้ครบทุกที่', `sudo grep -rn SSLProtocol ${redhat ? '/etc/httpd' : '/etc/apache2 --include=*.conf'}`],
        P.apply, ...(redhat ? [['ดู crypto policy ของเครื่อง ถ้าขึ้นว่า <code>LEGACY</code> โปรแกรมอื่นบนเครื่องยังรับ TLS รุ่นเก่าอยู่ ให้ตั้งกลับเป็น <code>DEFAULT</code>', 'update-crypto-policies --show']] : [])]),
    ['ลองต่อด้วย TLS 1.1 ต้องต่อไม่ได้', "openssl s_client -connect your-domain.example:443 -tls1_1 -cipher 'DEFAULT:@SECLEVEL=0'" + pipe],
    ['ลองต่อด้วย TLS 1.2 ต้องต่อได้', 'openssl s_client -connect your-domain.example:443 -tls1_2' + pipe]],
  notes: [
    {nginx: ['แก้แล้วแต่ยังเปิดอยู่', 'ถ้ามีหลายเว็บใช้ IP เดียวกัน nginx อาจใช้ค่าจาก <code>server { }</code> ตัวแรก ให้ตั้งไว้ที่ชั้น <code>http { }</code>'],
     apache: ['แก้แล้วแต่ยังเปิดอยู่', 'ค่าใน <code>&lt;VirtualHost&gt;</code> ชนะค่าใน <code>ssl.conf</code> ต้องดูให้ครบทุกไฟล์ รวมถึงไฟล์ที่ certbot สร้างไว้'],
     iis: ['แก้แล้วแต่ยังเปิดอยู่', 'IIS อ่านค่านี้ตอนเปิดเครื่องเท่านั้น <code>iisreset</code> อย่างเดียวไม่พอ']}[P.server],
    ['มี load balancer หรือ CDN อยู่ข้างหน้า', 'คนนอกต่อกับตัวนั้น ไม่ใช่เครื่องนี้ ต้องปิด TLS รุ่นเก่าที่ตัวหน้าสุด'],
    ['ผลทดสอบหลอกได้', 'openssl รุ่นใหม่ไม่ยอมใช้ TLS 1.0 และ 1.1 เอง ถ้าไม่ใส่ <code>@SECLEVEL=0</code> จะดูเหมือน server ปิดแล้วทั้งที่ยังเปิด']],
  run: iis ? [['.\\disable-tls.ps1'], ['Restart-Computer', 'กำลังเปิดเครื่องใหม่']] : P.run,
  paths: [{path: '/old', label: 'ลองต่อด้วย TLS รุ่นเก่า'}, {path: '/new', label: 'ลองต่อด้วย TLS รุ่นใหม่'}],
  before: {text: 'ยังรับการเชื่อมต่อด้วยโปรโตคอลที่เลิกใช้ไปแล้ว',
    see: {'/old': ['bad', 'ต่อได้ทั้ง 1.0 และ 1.1'], '/new': ['ok', 'ต่อได้ปกติ']}},
  options: [
    {id: 'tls11', title: 'ปิดแค่ TLS 1.0', note: 'เหลือ 1.1 ไว้ให้อุปกรณ์เก่า',
     result: 'TLS 1.0 ปิดแล้ว แต่ 1.1 ก็เลิกใช้แล้วเหมือนกัน',
     see: {'/old': ['bad', 'ยังต่อด้วย 1.1 ได้'], '/new': ['ok', 'ต่อได้ปกติ']}, files: conf('tls11')},
    {id: 'modern', best: true, title: 'ใช้เฉพาะ TLS 1.2 และ 1.3', note: 'เบราว์เซอร์ที่ใช้กันอยู่ตอนนี้รองรับทั้งหมด',
     result: 'รุ่นเก่าต่อไม่ได้แล้ว ส่วนลูกค้าเข้าเว็บได้เหมือนเดิม',
     see: {'/old': ['ok', 'ต่อไม่ได้ทั้ง 1.0 และ 1.1'], '/new': ['ok', 'ต่อได้ปกติ']}, files: conf('modern')},
    {id: 'only13', title: 'ใช้เฉพาะ TLS 1.3', note: 'เหมาะกับระบบภายในที่คุมอุปกรณ์ได้ทั้งหมด',
     result: 'รุ่นเก่าต่อไม่ได้แล้ว แต่อุปกรณ์ที่ใช้ได้แค่ 1.2 จะเข้าไม่ได้ด้วย',
     see: {'/old': ['ok', 'ต่อไม่ได้ทั้ง 1.0 และ 1.1'], '/new': ['warn', 'อุปกรณ์ที่ใช้แค่ 1.2 เข้าไม่ได้']}, files: conf('only13')}],
  respond(opt, path) {
    const open = all[opt], ask = path === '/old' ? ['TLSv1', 'TLSv1.1'] : ['TLSv1.2', 'TLSv1.3'];
    return {open, url: host + ':443', text: ask.map(v => `$ openssl s_client ${flag[v]}\n${open.includes(v) ? ok[v] : no(iis)}`).join('\n\n')};
  },
  checks: get => ['TLSv1', 'TLSv1.1'].map(v => ({name: 'ปิด ' + v, ok: !get('/old').open.includes(v)})),
  compare: {title: 'โปรโตคอลที่ server รับ', text: id => all.null.map(v => `${v.replace(/v1$/, 'v1.0').replace('v', ' ')}  ${all[id].includes(v) ? 'รับ' : 'ไม่รับ'}`).join('\n')},
  leaks: /^New, TLSv1\.0.*|^Protocol  : TLSv1(?:\.1)?$|^TLS 1\.[01]  รับ/gm
  };
};
})();
