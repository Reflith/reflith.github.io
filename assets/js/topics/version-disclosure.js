/* หัวข้อ: บอกเลขเวอร์ชันใน header
   header ของ nginx, Apache และ PHP คัดจากการรันจริงด้วยค่าชุดเดียวกัน ของ IIS เขียนตามเอกสาร */
(() => {
const {host, site, hush, serverHeader} = window.SHOP;
const LEAK = /(?!HTTP\/)\b[A-Z][\w-]*\/\d[\w.]*(?: \([^)]*\))?|nginx\/[\d.]+(?: \([^)]*\))?|ASP\.NET|(?<=X-AspNet-Version: )[\d.]+/g;

(window.TOPICS ??= {})['version-disclosure'] = P => {
  const iis = P.server === 'iis', app = iis ? 'ASP.NET' : 'PHP';
  const appFiles = iis ? [{name: 'web.config', lines: ['<configuration>', '  <system.web>', '+    <httpRuntime enableVersionHeader="false" />', '  </system.web>', '  <system.webServer>',
      '+    <httpProtocol>', '+      <customHeaders><remove name="X-Powered-By" /></customHeaders>', '+    </httpProtocol>', '  </system.webServer>', '</configuration>']}]
    : [{name: 'php.ini', lines: ['-expose_php = On', '+expose_php = Off']}];
  const allFiles = iis ? [{name: 'web.config', lines: [...appFiles[0].lines.slice(0, 5), '+    <security>', '+      <requestFiltering removeServerHeader="true" />', '+    </security>', ...appFiles[0].lines.slice(5)]}] : [hush(P), ...appFiles];
  const fpm = [['sudo systemctl reload ' + P.fpm]];
  const T = {
  title: 'เว็บบอกเลขเวอร์ชันให้คนนอกรู้',
  foot: `เว็บและโดเมนในหน้านี้เป็นเรื่องสมมติ ${P.tested} โดยตัด header ที่ไม่เกี่ยวออก`,
  todo: iis ? [
    ['สำรอง <code>web.config</code> เดิม แล้ววางบรรทัดที่เพิ่มให้ตรงส่วน <code>system.web</code> และ <code>system.webServer</code>'],
    P.apply,
    ['ถ้าเป็น ASP.NET MVC ให้เพิ่มบรรทัดนี้ใน <code>Application_Start</code> ด้วย', 'MvcHandler.DisableMvcResponseHeader = true;'],
    ['ดู header จากเครื่องอื่น ต้องไม่เหลือเลขรุ่น', 'curl.exe -sI https://your-domain.example/']] : [
    [P.server === 'nginx' ? 'แก้ <code>/etc/nginx/nginx.conf</code> ในส่วน <code>http { }</code>'
      : P.os === 'ubuntu' ? 'แก้ <code>/etc/apache2/conf-available/security.conf</code>' : 'สร้าง <code>/etc/httpd/conf.d/security.conf</code>'],
    P.apply,
    [`แก้ <code>${P.phpIni}</code> แล้ว reload PHP-FPM`, 'sudo systemctl reload ' + P.fpm],
    ['ดู header จากเครื่องอื่น ต้องไม่เหลือเลขรุ่น', 'curl -sI https://your-domain.example/ | grep -iE "server|powered"']],
  notes: [
    ['ซ่อนรุ่นไม่ได้แปลว่าปลอดภัยแล้ว', 'ช่วยให้คนโจมตีหาข้อมูลยากขึ้นเท่านั้น ถ้าใช้รุ่นที่มีช่องโหว่อยู่ ยังต้องอัปเดต'],
    P.os === 'redhat' ? ['เลขรุ่นของ Red Hat ดูเก่ากว่าความจริง', 'Red Hat นำแพตช์ความปลอดภัยมาใส่ในเลขรุ่นเดิม ถ้าโดนรายงานเพราะเลขรุ่น ให้เช็กด้วย <code>rpm -q --changelog</code>']
      : iis ? ['removeServerHeader ไม่มีผล', 'ใช้ได้ตั้งแต่ Windows Server 1709 หรือ 2019 ขึ้นไป และไม่มีผลกับหน้า error ที่ตอบก่อนถึง IIS']
      : ['แก้ php.ini ผิดไฟล์', 'Ubuntu แยก <code>php.ini</code> ของ FPM, Apache และ CLI ออกจากกัน ต้องแก้ไฟล์ของตัวที่เว็บใช้'],
    iis ? ['แอปข้างหลังบอกรุ่นเอง', 'framework บางตัวเพิ่ม header ของตัวเอง ต้องปิดที่แอปนั้น']
      : ['แอปข้างหลังบอกรุ่นเอง', P.server === 'nginx' ? 'framework บางตัวส่ง <code>X-Powered-By</code> มาเอง ปิดที่แอป หรือใช้ <code>proxy_hide_header X-Powered-By;</code>' : 'framework บางตัวส่ง <code>X-Powered-By</code> มาเอง ปิดที่แอป หรือใช้ <code>Header always unset X-Powered-By</code>']],
  paths: [{path: '/', label: 'หน้าธรรมดา'}, {path: '/account', label: `หน้าที่สร้างด้วย ${app}`}],
  before: {text: `ทุกครั้งที่ตอบ เว็บแนบเลขรุ่นของ ${P.name} และ ${app} ไปด้วย`,
    see: {'/': ['bad', `บอกรุ่น ${P.name}`], '/account': ['bad', `บอกรุ่น ${P.name} และ ${app}`]}},
  options: [
    {id: 'server', title: `ซ่อนเฉพาะรุ่นของ ${P.name}`, note: `ตั้งค่าที่ ${P.name} อย่างเดียว`,
     result: `รุ่นของ ${P.name} หายแล้ว แต่ ${app} ยังบอกรุ่นตัวเอง`,
     see: {'/': iis ? ['bad', 'ยังบอกว่าใช้ ASP.NET'] : ['ok', 'ไม่มีเลขรุ่นแล้ว'], '/account': ['bad', `ยังบอกรุ่น ${app}`]},
     files: [hush(P)]},
    {id: 'php', title: `ซ่อนเฉพาะรุ่นของ ${app}`, note: `ตั้งค่าใน ${iis ? 'web.config ส่วนของ ASP.NET' : 'php.ini'} อย่างเดียว`,
     result: `${app} เงียบแล้ว แต่ ${P.name} ยังบอกรุ่นเต็ม`,
     see: {'/': ['bad', `ยังบอกรุ่น ${P.name}`], '/account': ['bad', `ยังบอกรุ่น ${P.name}`]},
     files: appFiles, run: iis ? P.run : fpm},
    {id: 'all', best: true, title: 'ซ่อนรุ่นให้ครบทุกชั้น', note: `ตั้งค่าทั้ง ${P.name} และ ${app}`,
     result: iis ? 'ไม่เหลือทั้งชื่อและเลขรุ่นให้เอาไปค้นต่อ' : 'เหลือแค่ชื่อโปรแกรม ไม่มีเลขรุ่นให้เอาไปค้นต่อ',
     see: {'/': ['ok', 'ไม่มีเลขรุ่นแล้ว'], '/account': ['ok', 'ไม่มีเลขรุ่นแล้ว']},
     files: allFiles, run: iis ? P.run : [...P.run, ...fpm]}],
  respond(opt, path) {
    const quiet = opt === 'php' || opt === 'all';
    const headers = [...serverHeader(P, opt === 'server' || opt === 'all'), ['Content-Type', 'text/html']];
    if (!quiet && iis) headers.push(['X-Powered-By', 'ASP.NET']);
    if (!quiet && path === '/account') headers.push(iis ? ['X-AspNet-Version', '4.0.30319'] : ['X-Powered-By', P.php]);
    return {headers, url: host + path, text: 'HTTP/1.1 200 OK\n' + headers.map(h => h.join(': ')).join('\n')};
  },
  checks: get => ['/', '/account'].map(p => ({name: 'ไม่มีเลขรุ่นใน ' + p, ok: !get(p).text.match(LEAK)})),
  compare: {title: 'header ที่คนนอกเห็น', text: id => ['/', '/account'].map(p => `${P.prompt}${iis ? 'curl.exe' : 'curl'} -sI https://${host}${p}\n${T.respond(id, p).text}`).join('\n\n')},
  leaks: LEAK
  };
  return T;
};
})();
