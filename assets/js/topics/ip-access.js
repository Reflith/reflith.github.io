/* หัวข้อ: เข้าเว็บผ่าน IP ได้
   ผลของ curl และรหัส error ของเบราว์เซอร์สำหรับ nginx กับ Apache คัดจากการต่อกับของจริง ของ IIS เขียนตามเอกสาร
   IP เป็นช่วงสำหรับเอกสาร (RFC 5737) */
(() => {
const {host, home, browserError, apError, serverHeader} = window.SHOP;
const ip = '203.0.113.10';
const empty = browserError('This page isn’t working', `<b>${ip}</b> didn’t send any data.`, 'ERR_EMPTY_RESPONSE');
const refused = browserError('This site can’t provide a secure connection', `<b>${ip}</b>`, 'ERR_SSL_UNRECOGNIZED_NAME_ALERT');
const reset = browserError('This site can’t be reached', 'The connection was reset.', 'ERR_CONNECTION_RESET');
const cert = name => browserError('Your connection is not private', `This server could not prove that it is <b>${ip}</b>; its security certificate is from ${name === host ? `<x-leak>${name}</x-leak>` : `<b>${name}</b>`}`, 'ERR_CERT_COMMON_NAME_INVALID');
const badHost = '<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01//EN""http://www.w3.org/TR/html4/strict.dtd">\n<HTML><HEAD><TITLE>Bad Request</TITLE></HEAD>\n<BODY><h2>Bad Request - Invalid Hostname</h2>\n<hr><p>HTTP Error 400. The request hostname is invalid.</p>\n</BODY></HTML>';

const nginxBlock = (...lines) => [{name: '00-default.conf', lines: ['server {', ...lines.map(l => '    ' + l), '}'].map(l => '+' + l)}];
const vhost = (port, ...lines) => [`<VirtualHost *:${port}>`, '    ServerName invalid', ...lines.map(l => '    ' + l), '</VirtualHost>'];

(window.TOPICS ??= {})['ip-access'] = P => {
  const by = (nginx, apache, iis) => ({nginx, apache, iis})[P.server], iis = P.server === 'iis';
  const curl = iis ? 'curl.exe' : 'curl';
  const key = P.os === 'redhat' ? '/etc/pki/tls/private/invalid.key' : '/etc/ssl/private/invalid.key', crt = P.os === 'redhat' ? '/etc/pki/tls/certs/invalid.crt' : '/etc/ssl/certs/invalid.crt';
  const fakeCert = `sudo openssl req -x509 -newkey rsa:2048 -nodes -days 3650 -subj "/CN=invalid" -keyout ${key} -out ${crt}`;
  const first = P.os === 'ubuntu' ? '000-default.conf' : '00-default.conf';
  const apacheFile = (...blocks) => [{name: first, lines: blocks.flat().map(l => '+' + l)}];
  // ผูกเว็บกับชื่อเท่านั้น คำขอที่มาด้วย IP จึงไม่ตรงกับเว็บไหน
  const bind = https => [{name: 'applicationHost.config', lines: ['<bindings>',
    '-    <binding protocol="http" bindingInformation="*:80:" />', `+    <binding protocol="http" bindingInformation="*:80:${host}" />`,
    ...(https ? ['-    <binding protocol="https" bindingInformation="*:443:" sslFlags="0" />', `+    <binding protocol="https" bindingInformation="*:443:${host}" sslFlags="1" />`]
      : ['    <binding protocol="https" bindingInformation="*:443:" sslFlags="0" />']), '</bindings>']}];
  // welcome.conf ของ Red Hat ตั้งหน้า 403 ของ / ไว้เอง จึงมีข้อความเพิ่ม
  const welcome = P.os === 'redhat' && 'Additionally, a 403 Forbidden\nerror was encountered while trying to use an ErrorDocument to handle the request.';
  const check = [['(Get-Website shop).State', 'Started']];
  const silent = by('ไม่ตอบอะไรเลย', 'ตอบ 403 ไม่ให้หน้าเว็บ', 'ตอบ 400 ไม่ให้หน้าเว็บ');
  const server = serverHeader(P, !iis).map(h => h.join(': ')).join('\n');
  const T = {
  title: 'เข้าเว็บผ่าน IP ได้',
  foot: `ร้านค้า โดเมน และ IP ในหน้านี้เป็นเรื่องสมมติ ${P.tested} ข้อความในเบราว์เซอร์ย่อให้สั้นลง`,
  todo: [
    ...by([
      ['ดูว่ามีไฟล์ไหนรับทุกชื่ออยู่แล้ว เช่น ' + (P.os === 'redhat' ? 'บล็อก <code>server { }</code> ใน <code>/etc/nginx/nginx.conf</code> ของ Red Hat' : '<code>sites-enabled/default</code> ของ Ubuntu') + ' ถ้ามีให้เอาออกก่อน', 'sudo nginx -T 2>/dev/null | grep -nE "default_server|server_name"'],
      ['วางไฟล์ใหม่ไว้ที่ <code>/etc/nginx/conf.d/00-default.conf</code>']], [
      ['ดูว่าเว็บไหนเป็นตัวแรกของแต่ละพอร์ต Apache ใช้ตัวแรกตอบคำขอที่ไม่ตรงกับชื่อไหน', `sudo ${P.os === 'redhat' ? 'httpd' : 'apache2ctl'} -S`],
      ['สร้างใบรับรองที่ไม่มีชื่อเว็บ ใช้กับวิธีที่ปิดพอร์ต 443', fakeCert],
      [`วางไฟล์ใหม่ไว้ที่ <code>${P.os === 'redhat' ? '/etc/httpd/conf.d/' : '/etc/apache2/sites-available/'}${first}</code> ชื่อไฟล์ต้องเรียงมาก่อนเว็บอื่น`],
      ...(P.os === 'ubuntu' ? [['เปิดใช้ไฟล์นี้', 'sudo a2ensite 000-default']] : [])], [
      ['ดูก่อนว่าเว็บไหนผูกไว้โดยไม่ใส่ชื่อ', 'Get-WebBinding | Format-Table protocol, bindingInformation, sslFlags'],
      ['แก้ที่ IIS Manager เมนู Bindings ก็ได้ ใส่ Host name และติ๊ก Require Server Name Indication'],
      ['ดูว่าไม่เหลือใบรับรองที่ผูกกับ IP โดยตรง เช่น <code>0.0.0.0:443</code>', 'netsh http show sslcert']]),
    P.apply,
    ['เปิดผ่าน IP ต้องไม่ได้หน้าเว็บ และไม่เห็นชื่อโดเมน', `${curl} -vk https://YOUR-SERVER-IP/`]],
  notes: [
    ['ระบบ monitor เรียกผ่าน IP', 'health check ของ load balancer มักเรียกด้วย IP ต้องตั้งให้ส่งชื่อเว็บมาด้วย ไม่อย่างนั้นจะขึ้นว่าระบบล่ม'],
    ['ใช้ CDN หรือ WAF อยู่', 'คนที่รู้ทั้ง IP และชื่อเว็บยังข้าม WAF มาได้ ต้องตั้ง firewall ให้รับเฉพาะ IP ของ CDN ด้วย'],
    by(['nginx เก่ากว่า 1.19.4', 'ยังไม่มี <code>ssl_reject_handshake</code> ให้ใช้ใบรับรองที่ออกเองและไม่มีชื่อเว็บแทน'],
      ['Apache ตัดการเชื่อมต่อเงียบๆ ไม่ได้', 'ต้องส่งใบรับรองสักใบก่อนตอบเสมอ จึงใช้ใบที่ไม่มีชื่อเว็บแทน'],
      ['โปรแกรมเก่าที่ไม่ส่งชื่อเว็บ', 'เมื่อบังคับ SNI แล้ว โปรแกรมที่ไม่ส่งชื่อมาตอนต่อ HTTPS จะเข้าไม่ได้'])],
  paths: [{path: '/http', label: 'เปิด IP ผ่าน HTTP'}, {path: '/https', label: 'เปิด IP ผ่าน HTTPS'}],
  before: {text: 'คนที่ไล่สแกน IP เจอเว็บเรา และรู้ชื่อโดเมนจากใบรับรอง',
    see: {'/http': ['bad', 'ได้หน้าเว็บจริงไปเลย'], '/https': ['bad', 'ใบรับรองบอกชื่อโดเมน']}},
  options: [
    {id: 'redirect', title: 'พาไปที่ชื่อเว็บ', note: 'ใครเปิดผ่าน IP ให้เด้งไปโดเมน',
     result: 'ไม่ได้เปิดผ่าน IP แล้ว แต่ยังบอกชื่อโดเมนให้เอง',
     see: {'/http': ['bad', 'เด้งไปบอกชื่อโดเมนให้เลย'], '/https': ['bad', 'ใบรับรองยังบอกชื่อโดเมน']},
     files: by(nginxBlock('listen 80 default_server;', `return 301 https://${host}/;`), apacheFile(vhost(80, `Redirect permanent / https://${host}/`)),
       [{name: 'web.config ของเว็บที่รับ IP', lines: ['<configuration>', '  <system.webServer>', `+    <httpRedirect enabled="true" destination="https://${host}/" httpResponseStatus="Permanent" />`, '  </system.webServer>', '</configuration>']}])},
    {id: 'http', title: 'ปิดเฉพาะ HTTP', note: by('ตัดการเชื่อมต่อที่พอร์ต 80 โดยไม่ตอบอะไร', 'ตอบ 403 ที่พอร์ต 80 ให้คนที่ไม่รู้ชื่อเว็บ', 'ผูกพอร์ต 80 กับชื่อเว็บเท่านั้น'),
     result: 'พอร์ต 80 ปิดแล้ว แต่พอร์ต 443 ยังบอกชื่อโดเมน',
     see: {'/http': ['ok', silent], '/https': ['bad', 'ใบรับรองยังบอกชื่อโดเมน']},
     files: by(nginxBlock('listen 80 default_server;', 'return 444;'), apacheFile(vhost(80, 'Redirect 403 /')), bind(false)), run: iis ? check : P.run},
    {id: 'reject', best: true, title: 'ปิดทั้ง HTTP และ HTTPS', note: by('ไม่ตอบ และไม่ส่งใบรับรองให้คนที่ไม่รู้ชื่อเว็บ', 'ตอบ 403 และส่งใบรับรองที่ไม่มีชื่อเว็บ', 'ผูกทั้งสองพอร์ตกับชื่อเว็บ และบังคับ SNI'),
     result: 'เปิดผ่าน IP แล้วไม่ได้หน้าเว็บและไม่รู้ชื่อโดเมน ส่วนลูกค้าเข้าผ่านชื่อเว็บได้ปกติ',
     see: {'/http': ['ok', silent], '/https': ['ok', by('ไม่เห็นใบรับรองและชื่อโดเมน', 'ใบรับรองไม่มีชื่อโดเมน', 'ไม่เห็นใบรับรองและชื่อโดเมน')]},
     files: by(nginxBlock('listen 80 default_server;', 'listen 443 ssl default_server;', 'ssl_reject_handshake on;', 'return 444;'),
       apacheFile(vhost(80, 'Redirect 403 /'), [''], vhost(443, 'SSLEngine on', `SSLCertificateFile ${crt}`, `SSLCertificateKeyFile ${key}`, 'Redirect 403 /')), bind(true)),
     before: P.server === 'apache' ? ['sudo openssl req -x509 -subj "/CN=invalid" ...'] : [], run: iis ? check : P.run}],
  respond(opt, path) {
    if (path === '/https') return {url: `https://${ip}`, body: opt === 'reject' ? by(refused, cert('invalid'), reset) : cert(host)};
    if (opt === 'redirect') return {url: `https://${host}`, body: home};
    return {url: `http://${ip}`, body: opt ? by(empty, apError(403, '', welcome), badHost) : home};
  },
  checks: get => [
    {name: 'HTTP ไม่ให้หน้าเว็บ', ok: get('/http').body !== home},
    {name: 'HTTPS ไม่บอกชื่อโดเมน', ok: !get('/https').body.includes(host)}],
  compare: {title: 'สิ่งที่คนนอกได้จาก curl', text: id => `${P.prompt}${curl} -si http://${ip}/\n` + ({
    null: ['HTTP/1.1 200 OK', server, 'Content-Type: text/html'].join('\n'), redirect: ['HTTP/1.1 301 Moved Permanently', server, `Location: https://${host}/`].join('\n')}[id]
    || by('curl: (52) Empty reply from server', 'HTTP/1.1 403 Forbidden\nServer: Apache', 'HTTP/1.1 400 Bad Request\nServer: Microsoft-HTTPAPI/2.0'))
    + `\n\n${P.prompt}${curl} -vk https://${ip}/\n` + (id !== 'reject' ? `*  subject: CN=${host}\n< HTTP/1.1 200 OK`
      : by('curl: (35) tlsv1 unrecognized name', '*  subject: CN=invalid\n< HTTP/1.1 403 Forbidden', 'curl: (35) Recv failure: Connection was reset'))},
  leaks: /shop\.example\.com|HTTP\/1\.1 200 OK/g
  };
  return T;
};
})();
