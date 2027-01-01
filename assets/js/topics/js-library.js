/* หัวข้อ: JavaScript library เก่า
   ผลของ npm audit, retire.js และ esbuild คัดจากการรันจริงแล้วย่อให้สั้นลง */
(() => {
const {host, diff, madeUp} = window.SHOP;
const js = [
  {id: 'npm', name: 'npm', osName: 'build เอง', prompt: '$ ', file: '/assets/app.js', run: [['npm install'], ['npm run build']]},
  {id: 'file', name: 'วางไฟล์เอง', osName: 'ไม่มีขั้นตอน build', prompt: '$ ', file: '/js/jquery.min.js', run: [['rsync -a public/ web01:/var/www/shop/']]}];
const pack = (up, strip) => [{name: 'package.json', lines: ['"scripts": {', ...(strip ? ['-  "build": "esbuild src/main.js --bundle --minify --outfile=public/assets/app.js"', '+  "build": "esbuild src/main.js --bundle --minify --legal-comments=none --outfile=public/assets/app.js"'] : ['  "build": "esbuild src/main.js --bundle --minify --outfile=public/assets/app.js"']), '},', '"dependencies": {', ...(up ? ['-  "jquery": "3.4.1"', '+  "jquery": "3.7.1"'] : ['  "jquery": "3.4.1"']), '}']}];
const script = (up, strip) => [{name: 'update.sh', lines: [...(up ? ['+npm pack jquery@3.7.1 && tar xzf jquery-3.7.1.tgz', '+cp package/dist/jquery.min.js public/js/jquery.min.js'] : []), ...(strip ? ['+npx terser public/js/jquery.min.js --comments false -o public/js/jquery.min.js'] : [])]}];

(window.TOPICS ??= {})['js-library'] = Object.assign(P => {
  const npm = P.id === 'npm', files = npm ? pack : script;
  const state = {null: [0, 0], both: [1, 1], update: [1, 0], strip: [0, 1]};
  const respond = (opt, path) => {
    const [up, bare] = state[opt], v = up ? '3.7.1' : '3.4.1';
    if (path === '/file') return {url: host + P.file, text: (bare ? '' : npm ? `/*!\n * jQuery JavaScript Library v${v}\n * https://jquery.com/\n */\n` : `/*! jQuery v${v} | (c) ${up ? 'OpenJS Foundation' : 'JS Foundation'} and other contributors */\n`) + '!function(e,t){"use strict";"object"==typeof module&&...'};
    return {url: 'เครื่องของทีมพัฒนา', old: !up, text: npm
      ? '$ npm audit --omit=dev\n' + (up ? 'found 0 vulnerabilities' : 'jquery  <=3.4.1\nSeverity: moderate\nPotential XSS vulnerability in jQuery\nGHSA-gxr4-xjj5-5px2\n\n1 moderate severity vulnerability')
      : `$ npx retire --path public\n` + (up ? 'ไม่พบ library ที่มีช่องโหว่' : 'public/js/jquery.min.js\n jquery 3.4.1 has known vulnerabilities:\n severity: medium; CVE-2020-11022\n severity: medium; CVE-2020-11023')};
  };
  return {
  title: 'JavaScript library เก่าที่มีช่องโหว่',
  foot: madeUp + 'ผลของ npm audit, retire.js และ esbuild คัดจากการรันจริงกับ jQuery 3.4.1 และ 3.7.1 แล้วย่อให้สั้นลง',
  todo: [
    npm ? ['ดูว่ามีตัวไหนมีช่องโหว่บ้าง', 'npm audit --omit=dev'] : ['หา library ที่มีช่องโหว่ในโฟลเดอร์ของเว็บ', 'npx retire --path public'],
    ['อ่านรายการที่เปลี่ยนระหว่างรุ่น แล้วเปิดเว็บลองทุกหน้าที่ใช้ library นี้ ดู console ว่าไม่มี error'],
    npm ? ['อัปเดตแล้ว build ใหม่', 'npm install jquery@3.7.1 && npm run build'] : ['เปลี่ยนไฟล์ แล้วเปลี่ยนเลข <code>?v=</code> ท้ายชื่อไฟล์ในหน้าเว็บด้วย'],
    ['ตั้งให้ตรวจเองทุกสัปดาห์ เช่น Dependabot หรือสั่งสแกนใน CI']],
  notes: [
    ['ซ่อนเลขรุ่นไม่ได้แก้ช่องโหว่', 'โค้ดที่มีปัญหายังอยู่ และสแกนเนอร์ยังดูรุ่นจากตัวโค้ดได้ แม้ไม่มี comment แล้ว'],
    ['แก้เลขรุ่นใน comment เอง', 'ช่องโหว่ยังอยู่ และทีมเราจะเข้าใจผิดว่าอัปเดตแล้ว'],
    ['อัปเดตไม่ได้เพราะ plugin เก่า', 'ใช้ <code>jquery-migrate</code> ช่วยหาว่าตรงไหนพัง แล้วไล่เปลี่ยน plugin ตัวนั้น']],
  paths: [{path: '/scan', label: 'สแกนหาช่องโหว่'}, {path: '/file', label: 'เปิดดูไฟล์ในเบราว์เซอร์'}],
  before: {text: 'ใช้ jQuery 3.4.1 ซึ่งมีช่องโหว่ XSS ที่แก้ไปแล้วใน 3.5.0',
    see: {'/scan': ['bad', 'มีช่องโหว่ที่รู้กันแล้ว'], '/file': ['bad', 'บอกเลขรุ่นให้คนนอกเห็น']}},
  options: [
    {id: 'both', best: true, title: 'อัปเดต และเอา comment ออกตอน build', note: 'ช่องโหว่หมดไป และไม่ประกาศเลขรุ่น',
     result: 'ใช้รุ่นที่แก้แล้ว และไฟล์ไม่ประกาศเลขรุ่น',
     see: {'/scan': ['ok', 'ไม่มีช่องโหว่ที่รู้จัก'], '/file': ['ok', 'ไม่มี comment บอกรุ่นแล้ว']}, files: files(1, 1)},
    {id: 'update', title: 'อัปเดตอย่างเดียว', note: 'ส่วนที่สำคัญที่สุด',
     result: 'ช่องโหว่หมดไปแล้ว เหลือแค่ไฟล์ยังบอกเลขรุ่นอยู่',
     see: {'/scan': ['ok', 'ไม่มีช่องโหว่ที่รู้จัก'], '/file': ['warn', 'ยังบอกรุ่น แต่เป็นรุ่นที่แก้แล้ว']}, files: files(1, 0)},
    {id: 'strip', useless: true, title: 'ลบแค่ comment ที่บอกรุ่น', note: 'ยังใช้ไฟล์รุ่นเดิม',
     result: 'มองไม่เห็นเลขรุ่นในไฟล์แล้ว แต่ช่องโหว่ยังอยู่ครบ',
     see: {'/scan': ['bad', 'ยังมีช่องโหว่เหมือนเดิม'], '/file': ['warn', 'ไม่บอกรุ่น แต่โค้ดเดิม']}, files: files(0, 1)}],
  respond,
  checks: get => [{name: 'ไม่ใช้รุ่นที่มีช่องโหว่', ok: !get('/scan').old}],
  compare: {title: 'สิ่งที่เห็นในไฟล์', text: id => `$ curl -s https://${host}${P.file} | head -c 200\n${respond(id, '/file').text}`},
  leaks: /v3\.4\.1|CVE-2020-1102\d|GHSA-\S+|"3\.4\.1"/g
  };
}, {systems: js});
})();
