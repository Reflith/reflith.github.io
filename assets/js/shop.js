/* ร้านสมมติที่ทุกหัวข้อใช้ร่วมกัน */
(() => {
const home = `<!doctype html><html lang="th"><meta charset="utf-8"><title>ร้านแก้วดินเผา</title>
<style>body{margin:0;font-family:sans-serif;color:#2b2622;background:#fbf3e4}
header{display:flex;justify-content:space-between;align-items:center;padding:10px 24px;font-size:17px;background:#8a3b12;color:#fff;font-weight:bold}
main{padding:12px 24px}h1{font-size:24px;margin:0 0 10px}a{color:inherit}
ul{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:0 0 12px;padding:0;list-style:none;font-size:15px}
svg{display:block;width:100%;height:78px;background:#efdfc3;border-radius:6px;margin-bottom:6px}p{margin:0;font-size:16px}</style>
<header>ร้านแก้วดินเผา<a href="/orders">คำสั่งซื้อ</a></header>
<main><h1>แก้วปั้นมือ ส่งทั่วไทย</h1><ul>
<li><svg viewBox="0 0 100 60"><path d="M36 14h24v28q0 6-6 6H42q-6 0-6-6z" fill="#b5562a"/><path d="M60 20h6q6 0 6 8t-6 8h-6" fill="none" stroke="#b5562a" stroke-width="4"/></svg>แก้วหู</li>
<li><svg viewBox="0 0 100 60"><path d="M34 12h32l-5 36H39z" fill="#5d7a6c"/></svg>แก้วทรงสูง</li>
<li><svg viewBox="0 0 100 60"><path d="M28 24h44q0 24-22 24T28 24z" fill="#d79b3c"/></svg>ถ้วยชา</li></ul>
<p><a href="/old-promo">ดูโปรโมชันปีที่แล้ว</a></p></main></html>`;

// หน้าที่เบราว์เซอร์ขึ้นเองเมื่อเปิดเว็บไม่ได้
const browserError = (head, text, code) => `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:24px 30px;font:16px/1.6 sans-serif;color:#474b50;background:#fff;overflow-wrap:anywhere}
h1{font-size:24px;font-weight:500;margin:0 0 10px;color:#1f2226}p{margin:0 0 12px}small{font-size:13px}</style><h1>${head}</h1><p>${text}</p><small>${code}</small>`;

const host = 'shop.example.com';
// หน้า error ที่ web server สร้างเอง  <x-leak> คือจุดที่วงปากกาแดง
const ngError = (title, sig) => ['<html>', `<head><title>${title}</title></head>`, '<body>',
  `<center><h1>${title}</h1></center>`, `<hr><center>${sig}</center>`, '</body>', '</html>', ''].join('\r\n');
const apText = {302: ['Found', `The document has moved <a href="https://${host}/">here</a>.`], 403: ['Forbidden', "You don't have permission to access this resource."],
  404: ['Not Found', 'The requested URL was not found on this server.'],
  503: ['Service Unavailable', 'The server is temporarily unable to service your\nrequest due to maintenance downtime or capacity\nproblems. Please try again later.']};
const apError = (code, sig, more) => `<!DOCTYPE HTML PUBLIC "-//IETF//DTD HTML 2.0//EN">
<html><head>
<title>${code} ${apText[code][0]}</title>
</head><body>
<h1>${apText[code][0]}</h1>
<p>${apText[code][1]}</p>
${more ? `<p>${more}</p>\n` : ''}${sig ? `<hr>\n<address><x-leak>${sig}</x-leak></address>\n` : ''}</body></html>
`;
const iisError = (head, text) => `<!doctype html><meta charset="utf-8"><title>${head}</title>
<style>body{margin:0;font:13px Verdana,Arial,sans-serif;background:#eee;color:#000}h1{margin:0;padding:8px 2%;font-size:28px;color:#fff;background:#555}main{margin:12px 2%;padding:12px;background:#fff}h2{margin:0;font-size:20px;color:#c00}h3{margin:10px 0 0;font-size:14px;font-weight:400;line-height:1.5}</style>
<h1>Server Error</h1><main><h2>${head}</h2><h3>${text}</h3></main>`;

const reload = ['ตรวจ config ก่อน ผ่านแล้วค่อย reload'];
const nginx = {server: 'nginx', name: 'nginx', quiet: 'nginx', prompt: '$ ', site: 'shop.conf', down: 502,
  run: [['sudo nginx -t', 'nginx: configuration file /etc/nginx/nginx.conf test is successful'], ['sudo systemctl reload nginx']],
  apply: [...reload, 'sudo nginx -t && sudo systemctl reload nginx']};
const apache = unit => ({server: 'apache', name: 'Apache', quiet: 'Apache', prompt: '$ ', site: 'shop.conf', down: 503,
  run: [['sudo apachectl configtest', 'Syntax OK'], ['sudo systemctl reload ' + unit]],
  apply: [...reload, 'sudo apachectl configtest && sudo systemctl reload ' + unit]});
const ubuntu = {os: 'ubuntu', osName: 'Ubuntu', php: 'PHP/8.3.6', phpIni: '/etc/php/8.3/fpm/php.ini', fpm: 'php8.3-fpm'};
const redhat = {os: 'redhat', osName: 'Red Hat', php: 'PHP/8.0.30', phpIni: '/etc/php.ini', fpm: 'php-fpm'};

// ระบบที่เลือกดูได้ในทุกหัวข้อ id อยู่ใน ?on= ของลิงก์ที่ส่งออกไปแล้ว ไม่ควรเปลี่ยนชื่อ
const systems = [
  {id: 'nginx', ...nginx, ...ubuntu, banner: 'nginx/1.24.0 (Ubuntu)', tested: 'ผลลัพธ์จำลองจาก nginx 1.24.0 บน Ubuntu'},
  {id: 'nginx-redhat', ...nginx, ...redhat, banner: 'nginx/1.20.1', tested: 'ผลลัพธ์จำลองจาก nginx 1.20.1 บน Red Hat Enterprise Linux 9'},
  {id: 'apache', ...apache('apache2'), ...ubuntu, banner: 'Apache/2.4.58 (Ubuntu)', signs: true, tested: 'ผลลัพธ์จำลองจาก Apache 2.4.58 บน Ubuntu'},
  {id: 'apache-redhat', ...apache('httpd'), ...redhat, banner: 'Apache/2.4.62 (Red Hat Enterprise Linux) OpenSSL/3.5.10', signs: false, tested: 'ผลลัพธ์จำลองจาก Apache 2.4.62 บน Red Hat Enterprise Linux 9'},
  {id: 'iis', server: 'iis', name: 'IIS', os: 'windows', osName: 'Windows', banner: 'Microsoft-IIS/10.0', quiet: null, prompt: 'PS> ', site: 'web.config', down: 502,
    run: [['Copy-Item .\\web.config C:\\inetpub\\shop\\'], ['(Get-Website shop).State', 'Started']],
    apply: ['บันทึกไฟล์ แล้ว IIS จะใช้ค่าใหม่เอง ไม่ต้อง restart'],
    tested: 'ผลของ IIS 10 บน Windows Server เขียนตามเอกสารของ Microsoft ยังไม่ได้รันเทียบกับเครื่องจริง'}];

// ไฟล์ตั้งค่าของเว็บ add = บรรทัดที่เพิ่ม, rest = บรรทัดเดิมที่อยู่ข้างล่าง
const site = (P, add, {port = 443, rest = [], name = P.site} = {}) => {
  const plus = (pad, list) => list.map(l => '+' + pad + l), gap = add.length && P.server !== 'iis' ? [''] : [];
  if (P.server === 'nginx') return {name, lines: ['server {', `    listen ${port}${port === 443 ? ' ssl' : ''};`, `    server_name ${host};`, ...(port === 443 ? ['    root /var/www/shop;'] : []), ...gap, ...plus('    ', add), ...rest.map(l => l && '    ' + l), '}']};
  if (P.server === 'apache') return {name, lines: [`<VirtualHost *:${port}>`, `    ServerName ${host}`, ...(port === 443 ? ['    DocumentRoot /var/www/shop'] : []), ...gap, ...plus('    ', add), ...rest.map(l => l && '    ' + l), '</VirtualHost>']};
  return {name, lines: ['<configuration>', '  <system.webServer>', ...plus('    ', add), ...rest.map(l => '    ' + l), '  </system.webServer>', '</configuration>']};
};
// ซ่อนเลขรุ่นของ web server
const hush = P => P.server === 'nginx' ? {name: 'nginx.conf', lines: ['http {', '+    server_tokens off;', '    # ค่าเดิมที่เหลือ', '}']}
  : P.server === 'iis' ? site(P, ['<security>', '  <requestFiltering removeServerHeader="true" />', '</security>'])
  : {name: 'security.conf', lines: P.os === 'ubuntu' ? ['-ServerTokens OS', '+ServerTokens Prod', '-ServerSignature On', '+ServerSignature Off'] : ['+ServerTokens Prod', '+ServerSignature Off']};
// ส่ง header เพิ่ม list = [[ชื่อ, ค่า]]
const sendHeaders = (P, list) => P.server === 'nginx' ? list.map(([k, v]) => `add_header ${k} "${v}" always;`)
  : P.server === 'apache' ? list.map(([k, v]) => `Header always set ${k} "${v}"`)
  : ['<httpProtocol>', '  <customHeaders>', ...list.map(([k, v]) => `    <add name="${k}" value="${v}" />`), '  </customHeaders>', '</httpProtocol>'];
const serverHeader = (P, hidden) => hidden ? (P.quiet ? [['Server', P.quiet]] : []) : [['Server', P.banner]];

window.SHOP = {host, home, browserError, ngError, apError, iisError, systems, site, hush, sendHeaders, serverHeader};
})();
