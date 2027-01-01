/* หัวข้อ: หน้า error ตั้งต้นของ web server
   เนื้อ response ของ nginx และ Apache คัดจากการรันจริงด้วย config ชุดเดียวกัน ของ IIS เขียนตามเอกสาร */
(() => {
const {host, home, ngError, apError, iisError, site, hush, serverHeader} = window.SHOP;
const reason = {200: 'OK', 302: 'Found', 404: 'Not Found', 502: 'Bad Gateway', 503: 'Service Unavailable'};

const page = (title, head, text, link) => `<!doctype html>
<html lang="th">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>${title}</title>
<style>
  body { margin: 0; min-height: 100vh; display: grid;
         place-content: center; text-align: center;
         font-family: sans-serif; color: #2b2622;
         background: #fbf3e4; padding: 0 24px }
  h1 { font-size: 26px; margin: 0 0 8px }
  p  { margin: 0 0 16px; line-height: 1.6 }
  a  { color: #8a3b12; font-weight: bold }
</style>
<h1>${head}</h1>
<p>${text}</p>
${link}
</html>
`;
const p404 = page('ไม่พบหน้านี้', 'ไม่พบหน้าที่คุณเปิด', 'ลิงก์อาจเก่าหรือพิมพ์ผิด', '<a href="/">กลับไปหน้าแรกของร้าน</a>');
const p50x = page('ระบบขัดข้อง', 'ระบบขัดข้องชั่วคราว', 'ทีมงานกำลังแก้ไข ลองใหม่อีกครั้งในไม่กี่นาที', '<a href="/">กลับไปหน้าแรกของร้าน</a>');

// หน้าที่ web server สร้างเอง ตามระบบที่เลือก
const stock = (P, code, quiet) => {
  if (P.server === 'nginx') return ngError(`${code} ${reason[code]}`, quiet ? P.quiet : P.banner);
  if (P.server === 'apache') return apError(code, !quiet && P.signs && `${P.banner} Server at ${host} Port 443`);
  return code === 404 ? iisError('404 - File or directory not found.', 'The resource you are looking for might have been removed, had its name changed, or is temporarily unavailable.')
    : iisError('502 - Web server received an invalid response while acting as a gateway or proxy server.', 'There is a problem with the page you are looking for, and it cannot be displayed.');
};
const quietIIS = ['<security>', '  <requestFiltering removeServerHeader="true" />', '</security>', '<httpProtocol>', '  <customHeaders><remove name="X-Powered-By" /></customHeaders>', '</httpProtocol>'];
const errorsIIS = list => ['<httpErrors errorMode="Custom">', ...list.flatMap(([code, attrs]) => [`  <remove statusCode="${code}" />`, `  <error statusCode="${code}" ${attrs} />`]), '</httpErrors>'];

(window.TOPICS ??= {})['default-error-page'] = P => {
  const by = (nginx, apache, iis) => ({nginx, apache, iis})[P.server];
  const rest = by(['', 'location /orders {', '    proxy_pass http://127.0.0.1:3000;', '}'], ['', 'ProxyPass /orders http://127.0.0.1:3000/'], []);
  // Apache ตั้ง ServerTokens ได้ที่ชั้นนอกสุดเท่านั้น จึงเป็นอีกไฟล์
  const files = add => [site(P, add, {rest}), ...(P.server === 'apache' ? [hush(P)] : [])];
  const inHeader = P.server === 'iis' || P.signs === false;
  const seen = inHeader ? `หน้าของ ${P.name} และ header บอกรุ่น` : 'บอกชื่อและรุ่น', still = `ยังเป็นหน้าของ ${P.name}`;
  return {
  title: `หน้า error ตั้งต้นของ ${P.name}`,
  foot: `ร้านค้าและโดเมนในหน้านี้เป็นเรื่องสมมติ ${P.tested} เครื่องของคุณอาจต่างไปตามรุ่นและ config เดิม`,
  // ขั้นตอนบนเครื่องจริง: [คำอธิบาย, คำสั่งให้คัดลอก]
  todo: [
    [by('สำรองไฟล์ config เดิม แล้ววางบรรทัดที่เพิ่มไว้ใน <code>server { }</code> ของเว็บ ถ้ามีไฟล์ html ให้วางไว้ใน <code>root</code> เดียวกัน',
      'สำรองไฟล์ config เดิม แล้ววางบรรทัดที่เพิ่มไว้ใน <code>&lt;VirtualHost&gt;</code> ของเว็บ ถ้ามีไฟล์ html ให้วางไว้ใน <code>DocumentRoot</code> เดียวกัน',
      'สำรอง <code>web.config</code> เดิม แล้ววางบรรทัดที่เพิ่มไว้ใน <code>&lt;system.webServer&gt;</code> ถ้ามีไฟล์ html ให้วางไว้ที่โฟลเดอร์เดียวกับ <code>web.config</code>')],
    ...(P.os === 'redhat' ? [['ตั้ง label ของ SELinux ให้ไฟล์ html ที่วางใหม่', 'sudo restorecon -Rv /var/www/shop']] : []),
    P.apply,
    [by('เปิดหน้าที่ไม่มีจริงบนเว็บของคุณ แล้วดูว่าไม่มีเลขรุ่นของ nginx', 'เปิดหน้าที่ไม่มีจริงบนเว็บของคุณ แล้วดูว่าไม่มีเลขรุ่นของ Apache', 'เปิดหน้าที่ไม่มีจริงจากเครื่องอื่น เพราะบนเครื่องตัวเอง IIS โชว์หน้าแบบละเอียดแทน'),
      `${P.server === 'iis' ? 'curl.exe' : 'curl'} -si https://your-domain.example/no-such-page`]],
  notes: by([
    ['แอปส่งหน้า error มาเอง', 'ถ้า error มาจากแอปหลัง <code>proxy_pass</code> ต้องเพิ่ม <code>proxy_intercept_errors on;</code> แต่ API ที่ตอบ error เป็น JSON จะถูกแทนด้วยหน้า html ไปด้วย'],
    ['มี error_page อยู่ใน location แล้ว', 'บล็อกนั้นจะไม่รับค่าจาก <code>server { }</code> ต้องเพิ่มในบล็อกนั้นเอง'],
    ['คำว่า nginx ยังอยู่ใน header', '<code>server_tokens off;</code> ซ่อนแค่เลขรุ่น ถ้าต้องการเอาชื่อออกด้วย ต้องใช้โมดูลเสริมหรือ nginx รุ่นเสียเงิน']], [
    ['แอปส่งหน้า error มาเอง', 'ถ้า error มาจากแอปหลัง <code>ProxyPass</code> ต้องเพิ่ม <code>ProxyErrorOverride On</code> แต่ API ที่ตอบ error เป็น JSON จะถูกแทนด้วยหน้า html ไปด้วย'],
    ['ส่ง path ทั้งเว็บไปที่แอป', 'ถ้าใช้ <code>ProxyPass /</code> ต้องยกเว้นหน้า error ไว้ก่อน เช่น <code>ProxyPass /50x.html !</code> ไม่อย่างนั้น Apache จะไปขอหน้านี้จากแอปที่ล่มอยู่'],
    ['คำว่า Apache ยังอยู่ใน header', '<code>ServerTokens Prod</code> ซ่อนแค่เลขรุ่น Apache ไม่มีค่าที่เอาชื่อออกทั้งหมด']], [
    ['แอปส่งหน้า error มาเอง', 'ถ้าแอปตอบ error พร้อมเนื้อหาของตัวเอง ต้องเพิ่ม <code>existingResponse="Replace"</code> แต่ API ที่ตอบ error เป็น JSON จะถูกแทนด้วยหน้า html ไปด้วย'],
    ['ใส่ path เต็มแล้วขึ้น 500.19', '<code>web.config</code> ใช้ path แบบ <code>C:\\...</code> ไม่ได้ตามค่าเริ่มต้น ให้ใช้ชื่อไฟล์ที่อยู่ในเว็บเดียวกัน'],
    ['removeServerHeader ไม่มีผล', 'ใช้ได้ตั้งแต่ Windows Server 1709 หรือ 2019 ขึ้นไป รุ่นเก่ากว่านั้นต้องใช้ URL Rewrite แทน']]),
  // สองสถานการณ์ที่โชว์คู่กันตลอด
  paths: [{path: '/old-promo', label: 'มีคนเปิดลิงก์เสีย'}, {path: '/orders', label: 'ระบบหลังบ้านล่ม'}],
  before: {text: inHeader ? `ทั้งสองหน้าบอกว่าใช้ ${P.name} และ header บอกเลขรุ่นด้วย` : `ทั้งสองหน้าบอกคนโจมตีว่าใช้ ${P.banner.replace('/', ' ').replace(/ \((.*)\)/, ' บน $1')}`,
    see: {'/old-promo': ['bad', seen], '/orders': ['bad', seen]}},

  options: [
    {id: 'hide', title: 'ซ่อนแค่เลขเวอร์ชัน',
     note: `สั่ง ${P.name} ไม่ให้บอกรุ่น`,
     result: `เลขรุ่นหายแล้ว แต่ยังเป็นหน้าของ ${P.name} ทั้งคู่`,
     see: {'/old-promo': ['bad', still], '/orders': ['bad', still]},
     files: by([site(P, ['server_tokens off;'], {rest})], [hush(P)], [site(P, quietIIS)])},
    {id: 'redirect', title: 'พาลิงก์เสียกลับหน้าแรก',
     note: 'ใครเปิดหน้าที่ไม่มีจริง ให้เด้งไปหน้าแรก',
     result: `ลิงก์เสียไม่หลุดแล้ว แต่ตอนระบบล่มยังเจอหน้าของ ${P.name}`,
     see: {'/old-promo': ['warn', 'ไม่หลุดแล้ว แต่ไม่มีใครรู้ว่าลิงก์เสีย'], '/orders': ['bad', still]},
     files: files(by(['server_tokens off;', 'error_page 404 = @home;', 'location @home { return 302 /; }'],
       [`ErrorDocument 404 https://${host}/`],
       [...errorsIIS([[404, `path="https://${host}/" responseMode="Redirect"`]]), ...quietIIS]))},
    {id: 'custom', best: true, title: 'ทำหน้า error ของเราเอง',
     note: `เขียนหน้า 404 และ 50x เอง แล้วให้ ${P.name} ส่งหน้านั้นแทน`,
     result: 'ผู้ใช้เห็นหน้าของเราเองทั้งสองกรณี',
     see: {'/old-promo': ['ok', 'เป็นหน้าของเราเอง'], '/orders': ['ok', 'เป็นหน้าของเราเอง']},
     files: [...files(by([
         'server_tokens off;',
         'error_page 403 404 /404.html;',
         'error_page 500 502 503 504 /50x.html;',
         'location = /404.html { internal; }',
         'location = /50x.html { internal; }'],
       ['ErrorDocument 403 /404.html', 'ErrorDocument 404 /404.html', 'ErrorDocument 500 /50x.html', 'ErrorDocument 502 /50x.html', 'ErrorDocument 503 /50x.html'],
       [...errorsIIS([[403, 'path="404.html" responseMode="File"'], [404, 'path="404.html" responseMode="File"'], [500, 'path="50x.html" responseMode="File"'], [502, 'path="50x.html" responseMode="File"'], [503, 'path="50x.html" responseMode="File"']]), ...quietIIS])),
       {name: '404.html', text: p404}, {name: '50x.html', text: p50x}],
     before: [P.server === 'iis' ? 'Copy-Item 404.html, 50x.html C:\\inetpub\\shop\\' : 'sudo cp 404.html 50x.html /var/www/shop/']}],

  // server จำลอง: รับวิธีแก้ที่ deploy อยู่ (null = ยังไม่แก้) กับ path แล้วตอบแบบเดียวกับของจริง
  respond(opt, path) {
    let status = path === '/' ? 200 : path === '/orders' ? P.down : 404;
    let own = status === 200, body = own ? home : stock(P, status, opt);
    const extra = [];
    if (opt === 'custom' && !own) { body = status === 404 ? p404 : p50x; own = true; }
    if (opt === 'redirect' && status === 404) {
      status = 302; own = true; extra.push(['Location', `https://${host}/`]);
      body = by(ngError('302 Found', 'nginx'), apError(302), '');
    }
    const plain = body.replace(/<\/?x-leak>/g, '');
    return {status, reason: status === 302 ? by('Moved Temporarily', 'Found', 'Redirect') : reason[status], body, own, location: status === 302 ? '/' : null, headers: [
      ...serverHeader(P, opt), ['Content-Type', 'text/html'],
      ...(P.server === 'iis' ? (opt ? [] : [['X-Powered-By', 'ASP.NET']]) : [['Content-Length', String(new TextEncoder().encode(plain).length)]]), ...extra]};
  },

  // ผลตรวจคำนวณจากสิ่งที่ server จำลองตอบจริง ไม่ได้เขียนคำตอบไว้ล่วงหน้า
  checks: get => [
    {name: 'ลิงก์เสียไม่ขึ้นหน้าตั้งต้น', ok: get('/old-promo').own},
    {name: 'ระบบล่มแล้วไม่ขึ้นหน้าตั้งต้น', ok: get('/orders').own},
    {name: 'ไม่บอกเลขเวอร์ชัน', ok: ['/', '/old-promo', '/orders'].every(p => !(get(p).body + get(p).headers.join()).includes(P.banner))},
    {name: 'ลิงก์เสียยังตอบ 404', ok: get('/old-promo').status === 404}],

  leaks: /(?:nginx|Apache|Microsoft-IIS)(?:\/[\d.]+(?: \([^)]*\))?)?|ASP\.NET/g
  };
};
})();
