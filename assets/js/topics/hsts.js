/* หัวข้อ: ไม่มี HSTS
   การตอบ 301 และ header ของ nginx กับ Apache คัดจากการรันจริง ของ IIS เขียนตามเอกสาร
   ส่วนที่เบราว์เซอร์เปลี่ยนเป็น https เองเป็นไปตาม RFC 6797 */
(() => {
const {host, site, sendHeaders, serverHeader} = window.SHOP;
const cookie = 'Cookie: session=7f3a91c2\n';
const value = {hsts: 'max-age=31536000', preload: 'max-age=31536000; includeSubDomains; preload'};
const sealed = why => `${why}\n\nClient Hello      ${host}\nApplication Data  (เข้ารหัส)\nApplication Data  (เข้ารหัส)`;
const moved = `HTTP/1.1 301 Moved Permanently\nLocation: https://${host}/login\n\n(หลังจากนี้เข้ารหัสแล้ว)`;
const rewrite = ['<rewrite>', '  <rules>', '    <rule name="https" stopProcessing="true">', '      <match url="(.*)" />', '      <conditions><add input="{HTTPS}" pattern="off" /></conditions>',
  '      <action type="Redirect" url="https://{HTTP_HOST}/{R:1}" redirectType="Permanent" />', '    </rule>', '  </rules>', '</rewrite>'];
const attrs = {hsts: 'max-age="31536000"', preload: 'max-age="31536000" includeSubDomains="true" preload="true"'};

(window.TOPICS ??= {}).hsts = P => {
  const by = (nginx, apache, iis) => ({nginx, apache, iis})[P.server], iis = P.server === 'iis';
  const files = id => iis
    ? [site(P, rewrite), ...(id ? [{name: 'applicationHost.config', lines: ['<site name="shop" id="1">', '    <!-- ค่าเดิมที่เหลือ -->', `+    <hsts enabled="true" ${attrs[id]} />`, '</site>']}] : [])]
    // แยกสองบล็อกเป็นสองแท็บ เพราะถ้าวางคำสั่ง redirect ในบล็อก 443 เว็บจะเด้งวนไม่จบ
    : [site(P, by(['return 301 https://$host$request_uri;'], [`Redirect permanent / https://${host}/`]), {port: 80, name: 'shop.conf พอร์ต 80'}),
      ...(id ? [site(P, sendHeaders(P, [['Strict-Transport-Security', value[id]]]), {name: 'shop.conf พอร์ต 443'})] : [])];
  const before = P.id === 'apache' ? ['sudo a2enmod headers'] : [];
  const curl = iis ? 'curl.exe' : 'curl', pick = s => iis ? '' : ` | grep -iE "${s}"`;
  const T = {
  title: 'ไม่มี HSTS',
  foot: `ร้านค้าและโดเมนในหน้านี้เป็นเรื่องสมมติ ${P.tested}`,
  todo: [
    ['เช็กก่อนว่าเว็บเปิดด้วย HTTPS ได้ครบทุกหน้า และใบรับรองต่ออายุอัตโนมัติ เพราะ HSTS จะไม่ให้กดข้ามคำเตือนใบรับรอง'],
    [`เริ่มด้วยเวลาสั้นก่อน เช่น <code>${iis ? 'max-age="300"' : 'max-age=300'}</code> ใช้งานได้ปกติแล้วค่อยเพิ่มเป็นหนึ่งปี`],
    ...(before.length ? [['เปิดโมดูลที่ใช้ส่ง header', before[0]]] : []),
    ...(iis ? [['ติดตั้งโมดูล URL Rewrite ของ IIS ก่อน ส่วน <code>applicationHost.config</code> อยู่ที่ <code>C:\\Windows\\System32\\inetsrv\\config</code>']] : []),
    P.apply,
    ['ดูว่า HTTP ถูกพาไป HTTPS', `${curl} -sI http://your-domain.example/${pick('^HTTP|location')}`],
    ['ดูว่า header มาครบ', `${curl} -sI https://your-domain.example/${pick('strict')}`]],
  notes: [
    ['ส่ง header ผ่าน HTTP ไม่มีผล', by('เบราว์เซอร์รับ HSTS เฉพาะที่มากับ HTTPS จึงต้องใส่ใน <code>server { }</code> ของพอร์ต 443', 'เบราว์เซอร์รับ HSTS เฉพาะที่มากับ HTTPS จึงต้องใส่ใน <code>&lt;VirtualHost *:443&gt;</code>', 'เบราว์เซอร์รับ HSTS เฉพาะที่มากับ HTTPS ตัว <code>&lt;hsts&gt;</code> ของ IIS จัดการให้แล้ว')],
    by(['location ที่มี add_header ของตัวเอง', 'nginx จะไม่รับ <code>add_header</code> จากชั้นนอกมาด้วย ต้องใส่ HSTS ซ้ำในบล็อกนั้น'],
      ['ลืมคำว่า always', 'ถ้าเขียนแค่ <code>Header set</code> หน้า error จะไม่มี header นี้'],
      ['ไม่มี hsts ให้ตั้ง', '<code>&lt;hsts&gt;</code> มีตั้งแต่ IIS 10 รุ่น 1709 หรือ Windows Server 2019 รุ่นเก่ากว่านั้นให้ส่ง header ด้วย URL Rewrite']),
    ['preload ถอนยากมาก', 'ชื่อเว็บจะฝังอยู่ในตัวเบราว์เซอร์ ถ้ามี subdomain ไหนยังใช้ HTTP อยู่ จะเปิดไม่ได้ทันที']],
  paths: [{path: '/first', label: 'คนดักฟังเห็น: เข้าครั้งแรก'}, {path: '/again', label: 'คนดักฟังเห็น: กลับมาอีกครั้ง'}],
  before: {text: 'คนใน Wi-Fi เดียวกันอ่านได้ทุกอย่างที่ลูกค้าเปิดผ่าน HTTP',
    see: {'/first': ['bad', 'อ่านได้ทั้งหน้า'], '/again': ['bad', 'ขโมย session ไปใช้ต่อได้']}},
  options: [
    {id: 'redirect', title: 'พา HTTP ไป HTTPS อย่างเดียว', note: 'ใครเปิด http:// ให้เด้งไป https://',
     result: 'หน้าเว็บเข้ารหัสแล้ว แต่จังหวะแรกก่อนเด้งยังดักได้ทุกครั้ง',
     see: {'/first': ['warn', 'หลุดหนึ่งจังหวะก่อนเด้ง'], '/again': ['bad', 'session ยังหลุดไปกับจังหวะแรก']},
     files: files()},
    {id: 'hsts', best: true, title: 'พาไป HTTPS และเปิด HSTS', note: 'เบราว์เซอร์จำไว้หนึ่งปีว่าเว็บนี้ใช้ HTTPS เท่านั้น',
     result: 'หลังเข้าครั้งแรก เบราว์เซอร์ไม่ส่งแบบ HTTP ให้ดักอีกเลย',
     see: {'/first': ['warn', 'ยังมีหนึ่งจังหวะ เฉพาะครั้งแรก'], '/again': ['ok', 'ไม่มีอะไรให้อ่าน']},
     files: files('hsts'), before},
    {id: 'preload', title: 'HSTS ทุก subdomain และ preload', note: 'ส่งชื่อเว็บให้เบราว์เซอร์จำไว้ตั้งแต่ติดตั้ง',
     result: 'ปิดได้แม้ครั้งแรก แต่ถอนยาก และทุก subdomain ต้องใช้ HTTPS ได้แล้ว',
     see: {'/first': ['warn', 'ไม่หลุดแล้ว เมื่อชื่อเว็บเข้ารายการ preload'], '/again': ['ok', 'ไม่มีอะไรให้อ่าน']},
     files: files('preload'), before}],
  respond(opt, path) {
    const ask = c => `GET /login HTTP/1.1\nHost: ${host}\n${c}\n`;
    const headers = [...serverHeader(P, !iis), ['Content-Type', 'text/html']];
    if (value[opt]) headers.push(['Strict-Transport-Security', value[opt]]);
    const c = path === '/again' ? cookie : '';
    let text = ask(c) + (opt ? moved : 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<h1>เข้าสู่ระบบ</h1> ...');
    if (value[opt] && path === '/again') text = sealed('เบราว์เซอร์จำได้ เปลี่ยนเป็น https ก่อนส่ง');
    if (opt === 'preload' && path === '/first') text = sealed('เว็บอยู่ในรายการ preload ใช้ https ตั้งแต่แรก');
    return {headers, text, url: /^GET/.test(text) ? `http://${host}/login` : `https://${host}/login`};
  },
  checks: get => [
    {name: 'กลับมาอีกครั้งไม่ส่งแบบ HTTP', ok: !/^GET/.test(get('/again').text)},
    {name: 'มี header HSTS', ok: get('/again').headers.some(h => h[0] === 'Strict-Transport-Security')}],
  compare: {title: 'header ของหน้า HTTPS', text: id => 'HTTP/1.1 200 OK\n' + T.respond(id, '/again').headers.map(h => h.join(': ')).join('\n')},
  leaks: /^GET \/login|session=\w+/gm
  };
  return T;
};
})();
