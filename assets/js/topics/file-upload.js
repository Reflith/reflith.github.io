/* หัวข้อ: อัปโหลดไฟล์ที่รันได้
   โค้ดและผลคัดจากการรัน PHP กับ nginx และ Apache จริง ของ IIS เขียนตามเอกสาร */
(() => {
const {host, page, notFound, site, diff, madeUp} = window.SHOP;
(window.TOPICS ??= {})['file-upload'] = P => {
  const by = (nginx, apache, iis) => ({nginx, apache, iis})[P.server], iis = P.server === 'iis', curl = iis ? 'curl.exe' : 'curl';
  const dir = iis ? 'C:\\inetpub\\shop\\uploads' : '/var/www/shop/uploads';
  const who = iis ? 'iis apppool\\shop' : P.os === 'redhat' ? 'uid=48(apache) gid=48(apache)' : 'uid=33(www-data) gid=33(www-data)';
  const upload = [{name: 'upload.php', lines: diff('')`
-$name = $_FILES['photo']['name'];
+$types = ['image/jpeg' => 'jpg', 'image/png' => 'png'];
+$type = (new finfo(FILEINFO_MIME_TYPE))->file($_FILES['photo']['tmp_name']);
+if (!isset($types[$type])) {
+    http_response_code(422);
+    exit('รับเฉพาะรูป JPG และ PNG');
+}
+$name = bin2hex(random_bytes(16)) . '.' . $types[$type];
move_uploaded_file($_FILES['photo']['tmp_name'], __DIR__ . '/uploads/' . $name);`.lines}];
  const noexec = [iis ? diff('uploads\\web.config')`
+<configuration>
+  <system.webServer>
+    <handlers accessPolicy="Read" />
+  </system.webServer>
+</configuration>` : site(P, by(['location ^~ /uploads/ {', '    location ~ \\.(php|phtml|phar)$ { return 403; }', '}'],
    ['<Directory "/var/www/shop/uploads">', '    AllowOverride None', '    <FilesMatch "\\.(php|phtml|phar)$">', '        Require all denied', '    </FilesMatch>', '</Directory>']))];
  const respond = (opt, path) => {
    const stop = opt === 'both', open = !opt || opt === 'page';
    if (path === '/send') return {url: host + '/review', stored: !stop, body: page(`<h1>แนบรูปในรีวิว</h1><label><i>cat.php</i></label>${stop ? '<p><b>รับเฉพาะรูป JPG และ PNG</b></p>' : '<p>อัปโหลดแล้ว เก็บที่ <mark>/uploads/cat.php</mark></p>'}<span class="b">ส่งรีวิว</span>`), line: stop ? 'HTTP/1.1 422 Unprocessable Content\nรับเฉพาะรูป JPG และ PNG' : 'HTTP/1.1 200 OK\n/uploads/cat.php'};
    return {url: host + '/uploads/cat.php', runs: open, body: open ? `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:20px 24px;background:#111;color:#e8e8e8;font:17px/1.7 monospace}mark{background:#c5371b;color:#fff;padding:0 4px}</style>${iis ? '&gt;' : '$'} whoami<br><mark>${who}</mark><br>${iis ? '&gt; dir' : '$ ls'} ..<br>config.php &nbsp; index.php &nbsp; uploads` : stop ? notFound : page('<h1>เปิดไฟล์นี้ไม่ได้</h1><p>โฟลเดอร์นี้มีไว้เก็บรูปเท่านั้น</p>'),
      line: open ? 'HTTP/1.1 200 OK\n' + who : 'HTTP/1.1 ' + (stop ? '404 Not Found' : '403 Forbidden')};
  };
  return {
  title: 'อัปโหลดไฟล์ที่รันได้',
  foot: madeUp + P.tested + ' ตัวอย่างใช้ PHP',
  todo: [
    ['ดูว่ามีไฟล์ที่รันได้อยู่ในโฟลเดอร์อัปโหลดแล้วหรือยัง ถ้าเจอ อย่าเพิ่งลบ ให้แจ้งทีมความปลอดภัยก่อน เพราะเป็นหลักฐาน', iis ? `Get-ChildItem ${dir} -Recurse -Include *.php,*.phtml,*.aspx,*.ashx` : `find ${dir} -type f -regextype posix-extended -iregex ".*\\.(php[0-9]?|phtml|phar)"`],
    P.apply,
    ['ลองอัปโหลดไฟล์ .php และไฟล์ .php ที่เปลี่ยนชื่อเป็น .jpg ในเครื่องทดสอบ ต้องไม่รับทั้งคู่'],
    ['ให้โปรแกรมเว็บรันด้วยบัญชีที่แก้ไฟล์ของเว็บไม่ได้ เขียนได้แค่โฟลเดอร์อัปโหลด']],
  notes: [
    ['เช็กแค่ Content-Type ไม่พอ', 'ค่านี้ผู้ส่งเป็นคนใส่เอง ปลอมได้ ต้องดูจากเนื้อไฟล์บน server'],
    ['ไฟล์รูปที่แอบใส่โค้ด', 'ไฟล์ที่เป็นทั้งรูปและโค้ดผ่านการเช็กชนิดได้ จึงต้องตั้งชื่อและนามสกุลใหม่เอง และห้ามรันในโฟลเดอร์นั้น'],
    ['เคยโดนอัปโหลดไปแล้ว', 'ให้ถือว่ารหัสผ่านและ key ในเครื่องหลุดหมด ต้องเปลี่ยนทุกตัวหลังปิดช่อง']],
  paths: [{path: '/send', label: 'แนบ cat.php แทนรูป'}, {path: '/open', label: 'เปิดไฟล์ที่เพิ่งอัปโหลด'}],
  before: {text: 'รับไฟล์อะไรก็ได้ และรันไฟล์นั้นให้เมื่อมีคนเปิด',
    see: {'/send': ['bad', 'รับไฟล์โค้ดเข้ามา'], '/open': ['bad', 'สั่งงานเครื่อง server ได้']}},
  options: [
    {id: 'both', best: true, title: 'ตรวจไฟล์บน server และห้ามรัน', note: 'รับเฉพาะรูป ตั้งชื่อใหม่ และโฟลเดอร์นี้รันโค้ดไม่ได้',
     result: 'ไฟล์โค้ดเข้ามาไม่ได้ และถึงหลุดเข้ามาก็รันไม่ได้',
     see: {'/send': ['ok', 'ไม่รับไฟล์ที่ไม่ใช่รูป'], '/open': ['ok', 'ไม่มีไฟล์ให้เปิด']}, files: [...upload, ...noexec]},
    {id: 'noexec', title: 'ห้ามรันในโฟลเดอร์อัปโหลด', note: 'ตั้งที่ web server ไม่ต้องแก้โค้ด',
     result: 'เปิดไฟล์แล้วไม่ทำงาน แต่ยังมีคนฝากไฟล์อันตรายไว้ในเครื่องเราได้',
     see: {'/send': ['bad', 'ยังรับไฟล์อะไรก็ได้'], '/open': ['ok', 'เปิดไม่ได้และไม่รัน']}, files: noexec},
    {id: 'page', useless: true, title: 'จำกัดชนิดไฟล์ในหน้าเว็บ', note: 'ให้ช่องเลือกไฟล์โชว์แค่รูป',
     result: 'ช่วยแค่คนที่เลือกไฟล์ผิด คนโจมตีส่งตรงไปที่ server ได้',
     see: {'/send': ['bad', 'ส่งตรงด้วย curl ก็ยังรับ'], '/open': ['bad', 'ยังสั่งงานเครื่องได้']},
     files: [diff('review.html')`
-<input type="file" name="photo">
+<input type="file" name="photo" accept="image/png,image/jpeg">`], run: [[iis ? 'Copy-Item .\\review.html C:\\inetpub\\shop\\' : 'sudo cp review.html /var/www/shop/']]}],
  respond,
  checks: get => [{name: 'ไม่รับไฟล์โค้ด', ok: !get('/send').stored}, {name: 'ไฟล์ที่อัปโหลดไม่รัน', ok: !get('/open').runs}],
  compare: {title: 'สิ่งที่คนโจมตีได้จาก curl', text: id => `${P.prompt}${curl} -si -F photo=@cat.php https://${host}/upload.php\n${respond(id, '/send').line}\n\n${P.prompt}${curl} -si "https://${host}/uploads/cat.php?c=whoami"\n${respond(id, '/open').line}`},
  leaks: /\/uploads\/cat\.php$|uid=\S+ gid=\S+|iis apppool\\shop/gm
  };
};
})();
