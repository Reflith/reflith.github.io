/* หัวข้อ: ลืมไฟล์ phpinfo() ไว้
   ผลของ nginx, Apache และ PHP คัดจากการรันจริง ของ IIS เขียนตามเอกสาร */
(() => {
const {host, notFound, browserError, site, diff, madeUp} = window.SHOP;
const machine = {ubuntu: 'Linux web01 6.8.0-45-generic x86_64', redhat: 'Linux web01 5.14.0-427.el9.x86_64', windows: 'Windows NT WEB01 10.0 build 20348'};
const blank = browserError('This page isn’t working', `<b>${host}</b> is currently unable to handle this request.`, 'HTTP ERROR 500');

(window.TOPICS ??= {}).phpinfo = P => {
  const by = (nginx, apache, iis) => ({nginx, apache, iis})[P.server], iis = P.server === 'iis';
  const php = (P.php || 'PHP/8.3.6').slice(4), root = iis ? 'C:\\inetpub\\shop' : '/var/www/shop', ini = P.phpIni || 'C:\\PHP\\php.ini';
  const curl = iis ? 'curl.exe' : 'curl';
  const rows = [['System', machine[P.os]], ['Server API', iis ? 'CGI/FastCGI' : 'FPM/FastCGI'], ['Loaded Configuration File', ini], ['DOCUMENT_ROOT', root], ['SERVER_ADDR', '10.0.0.12'], ['disable_functions', 'no value']];
  const info = `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:16px 24px;font:16px sans-serif;background:#fff;color:#222}table{width:100%;border-collapse:collapse;margin-bottom:12px}td{border:1px solid #666;padding:5px 9px;background:#ddd}td:first-child{width:38%;background:#ccf;font-weight:bold}.h td{background:#99c;font-size:25px;font-weight:bold;padding:8px 12px}</style>
<table class="h"><tr><td><x-leak>PHP Version ${php}</x-leak></td></tr></table><table>${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>`;
  const find = iis ? 'Get-ChildItem C:\\inetpub\\shop -Recurse -Filter *.php | Select-String phpinfo -List' : 'grep -rl "phpinfo" /var/www/shop --include="*.php"';
  const remove = iis ? 'Remove-Item C:\\inetpub\\shop\\info.php, C:\\inetpub\\shop\\test.php' : 'sudo rm /var/www/shop/info.php /var/www/shop/test.php';
  const fpm = iis ? 'iisreset' : 'sudo systemctl restart ' + P.fpm;
  return {
  title: 'ลืมไฟล์ phpinfo() ไว้',
  foot: madeUp + P.tested,
  todo: [
    ['หาไฟล์ที่เรียก <code>phpinfo</code> ให้ครบทุกเว็บในเครื่อง ไม่ใช่แค่ชื่อ info.php', find],
    ['เปิดดูทีละไฟล์ก่อนลบ ถ้าเป็นไฟล์ของระบบที่ใช้อยู่ ให้เอาออกเฉพาะส่วนที่เรียก phpinfo'],
    ['ใช้วิธีปิดที่ php.ini ด้วยหรือไม่ก็ได้ ถ้าแก้ต้อง restart PHP', fpm],
    ['ลองเปิดไฟล์เดิม ต้องได้ 404', `${curl} -sI https://your-domain.example/info.php`]],
  notes: [
    ['ลบแล้วกลับมาอีก', 'ไฟล์ยังอยู่ใน git หรือใน image ที่ใช้ deploy ต้องลบที่ต้นทางด้วย'],
    ['รหัสผ่านที่เคยโชว์ในหน้านี้', 'ถ้าระบบเก็บรหัสฐานข้อมูลไว้ใน environment หน้านี้อาจโชว์ไปแล้ว ให้เปลี่ยนรหัสใหม่'],
    ['ยังอยากดูค่าของ PHP', 'ดูจากในเครื่องด้วย <code>php -i</code> แทน ไม่ต้องวางไฟล์ไว้ในเว็บ']],
  run: [[find], [remove]],
  paths: [{path: '/info.php', label: 'เปิด /info.php'}, {path: '/test.php', label: 'เปิดไฟล์ทดสอบอีกไฟล์ที่ลืมไว้'}],
  before: {text: 'ใครเปิดก็เห็นรุ่น ที่เก็บไฟล์ และค่าตั้งทั้งหมดของ PHP',
    see: {'/info.php': ['bad', 'บอกค่าตั้งทั้งเครื่อง'], '/test.php': ['bad', 'ไฟล์นี้ก็เรียก phpinfo เหมือนกัน']}},
  options: [
    {id: 'delete', best: true, title: 'ลบไฟล์ และหาไฟล์อื่นให้ครบ', note: 'ค้นทั้งเว็บว่ามีไฟล์ไหนเรียก phpinfo อีก',
     result: 'ไม่มีไฟล์ทดสอบเหลือให้เปิดแล้ว',
     see: {'/info.php': ['ok', 'ไม่มีไฟล์นี้แล้ว'], '/test.php': ['ok', 'เจอจากการค้น และลบไปด้วยกัน']},
     files: [{name: iis ? 'cleanup.ps1' : 'cleanup.sh', lines: ['+' + find, '+' + remove]}]},
    {id: 'block', title: 'บล็อก /info.php ที่ web server', note: 'ไฟล์ยังอยู่ แต่ไม่ให้เปิดจากข้างนอก',
     result: 'ไฟล์ที่รู้จักเปิดไม่ได้แล้ว แต่ไฟล์อื่นที่ลืมไว้ยังเปิดได้',
     see: {'/info.php': ['ok', by('ตอบ 404', 'ตอบ 403', 'ตอบ 404')], '/test.php': ['bad', 'กฎนี้ไม่ได้ครอบคลุมไฟล์นี้']},
     files: [site(P, by(['location = /info.php { return 404; }'], ['<Files "info.php">', '    Require all denied', '</Files>'],
       ['<security>', '  <requestFiltering>', '    <denyUrlSequences><add sequence="/info.php" /></denyUrlSequences>', '  </requestFiltering>', '</security>']))], run: P.run},
    {id: 'disable', title: 'ปิดฟังก์ชัน phpinfo ใน php.ini', note: 'มีผลกับทุกเว็บที่ใช้ PHP ตัวนี้',
     result: 'ข้อมูลไม่หลุดแล้ว แต่ไฟล์ทดสอบยังอยู่บนเครื่อง',
     see: {'/info.php': ['warn', 'ได้หน้าว่าง แต่ไฟล์ยังอยู่'], '/test.php': ['warn', 'ถ้าไฟล์ทำอย่างอื่นด้วย ส่วนนั้นยังทำงาน']},
     files: [{name: 'php.ini', lines: ['-disable_functions =', '+disable_functions = phpinfo']}], run: [[fpm]]}],
  respond(opt, path) {
    const gone = {url: host + path, body: notFound, code: '404 Not Found', exists: false};
    if (opt === 'delete') return gone;
    if (opt === 'block' && path === '/info.php') return {...gone, code: by('404 Not Found', '403 Forbidden', '404 Not Found')};
    if (opt === 'disable') return {url: host + path, body: blank, code: '500 Internal Server Error', exists: true};
    return {url: host + path, body: info, code: '200 OK', exists: true, leak: true};
  },
  checks: get => ['/info.php', '/test.php'].flatMap(p => [{name: p + ' ไม่บอกค่าของ PHP', ok: !get(p).leak}, {name: p + ' ไม่มีแล้ว', ok: !get(p).exists}]),
  compare: {title: 'สิ่งที่คนนอกได้จาก curl', text: id => ['/info.php', '/test.php'].map(p => { const r = T(id, p); return `${P.prompt}${curl} -s -i https://${host}${p}\nHTTP/1.1 ${r.code}` + (r.leak ? `\nPHP Version ${php}\nDOCUMENT_ROOT ${root}` : ''); }).join('\n\n')},
  leaks: /PHP Version .*|DOCUMENT_ROOT .*/g
  };
  function T(id, p) { return window.TOPICS.phpinfo(P).respond(id, p); }
};
})();
