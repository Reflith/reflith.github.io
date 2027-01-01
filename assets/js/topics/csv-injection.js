/* หัวข้อ: สูตรแฝงในไฟล์ที่ส่งออก (CSV injection)  เนื้อไฟล์คัดจากการรันโค้ดชุดเดียวกัน ส่วนหน้าตา Excel เป็นภาพจำลอง */
(() => {
const {page, diff, code, topic, madeUp} = window.SHOP;
const ways = {
  prefix: {
    next: [diff('app/export/route.js')`
+const safe = v => /^[=+\-@\t\r]/.test(v) ? "'" + v : v;
-const cell = v => '"' + String(v).replaceAll('"', '""') + '"';
+const cell = v => '"' + safe(String(v)).replaceAll('"', '""') + '"';`],
    fastapi: [diff('routers/export.py')`
+def safe(v):
+    return "'" + v if v[:1] in ('=', '+', '-', '@', '\t', '\r') else v
-writer.writerow([user.name, user.email])
+writer.writerow([safe(user.name), safe(user.email)])`],
    laravel: [diff('ExportController.php')`
+$safe = fn ($v) => preg_match('/^[=+\-@\t\r]/', $v) ? "'".$v : $v;
-fputcsv($out, [$user->name, $user->email], escape: '');
+fputcsv($out, array_map($safe, [$user->name, $user->email]), escape: '');`],
    express: [diff('routes/export.js')`
+const safe = v => /^[=+\-@\t\r]/.test(v) ? "'" + v : v;
-const cell = v => '"' + String(v).replaceAll('"', '""') + '"';
+const cell = v => '"' + safe(String(v)).replaceAll('"', '""') + '"';`],
    spring: [diff('ExportController.java')`
+static String safe(String v) {
+    return v.matches("(?s)^[=+\\-@\\t\\r].*") ? "'" + v : v;
+}
-out.println(quote(user.name) + "," + quote(user.email));
+out.println(quote(safe(user.name)) + "," + quote(safe(user.email)));`],
    aspnet: [diff('Program.cs')`
+string Safe(string v) => v.Length > 0 && "=+-@\t\r".Contains(v[0]) ? "'" + v : v;
-writer.WriteLine($"{Quote(user.Name)},{Quote(user.Email)}");
+writer.WriteLine($"{Quote(Safe(user.Name))},{Quote(Safe(user.Email))}");`]},
  xlsx: {
    next: [diff('app/export/route.js')`
-return new Response(rows.map(toCsv).join('\n'));
+const sheet = new ExcelJS.Workbook().addWorksheet('users');
+rows.forEach(user => sheet.addRow([user.name, user.email]));`],
    fastapi: [diff('routers/export.py')`
-writer.writerow([user.name, user.email])
+cell = sheet.cell(row, 1, user.name)
+cell.data_type = 's'   # ไม่ใส่บรรทัดนี้ openpyxl จะมองเป็นสูตร`],
    laravel: [diff('ExportController.php')`
-fputcsv($out, [$user->name, $user->email], escape: '');
+$sheet->setCellValueExplicit("A$row", $user->name, DataType::TYPE_STRING);`], express: [diff('routes/export.js')`
-res.type('csv').send(rows.map(toCsv).join('\n'));
+const sheet = new ExcelJS.Workbook().addWorksheet('users');
+rows.forEach(user => sheet.addRow([user.name, user.email]));`], spring: [diff('ExportController.java')`
-out.println(quote(user.name) + "," + quote(user.email));
+row.createCell(0, CellType.STRING).setCellValue(user.name);`], aspnet: [diff('Program.cs')`
-writer.WriteLine($"{Quote(user.Name)},{Quote(user.Email)}");
+sheet.Cell(row, 1).SetValue(user.Name);`]},
  equal: {
    next: [diff('app/export/route.js')`
+const name = user.name.replace(/^=+/, '');`],
    fastapi: [diff('routers/export.py')`
+name = user.name.lstrip('=')`],
    laravel: [diff('ExportController.php')`
+$name = ltrim($user->name, '=');`], express: [diff('routes/export.js')`
+const name = user.name.replace(/^=+/, '');`], spring: [diff('ExportController.java')`
+var name = user.name.replaceFirst("^=+", "");`], aspnet: [diff('Program.cs')`
+var name = user.Name.TrimStart('=');`]}};
topic('csv-injection', code, P => ({
  title: 'สูตรแฝงในไฟล์ Excel <span class="nw">ที่ส่งออก</span>',
  foot: madeUp + P.tested + ' ส่วนหน้าตาของ Excel เป็นภาพจำลอง',
  todo: [['หาทุกหน้าที่ส่งออกเป็น CSV หรือ Excel แล้วดูว่าช่องไหนลูกค้าพิมพ์เองได้'], P.apply, ['ตั้งชื่อทดสอบว่า =1+1 แล้วส่งออก เปิดใน Excel ต้องเห็น =1+1 ไม่ใช่ 2'], ['บอกทีมที่เปิดไฟล์ว่า ถ้า Excel เตือนเรื่องลิงก์หรือข้อมูลภายนอก ให้กดไม่อนุญาต']],
  notes: [['ตัวเลขติดลบและเบอร์โทร', '-50 และ +66 จะโดนเติม \' ด้วย ให้เติมเฉพาะช่องที่ลูกค้าพิมพ์ข้อความเอง'], ['ไฟล์ที่ระบบอื่นเอาไปอ่านต่อ', 'เครื่องหมาย \' จะติดไปด้วย ถ้าไม่ได้ให้คนเปิดใน Excel ให้ใช้ JSON แทน'], ['ใส่เครื่องหมายคำพูดครอบแล้วยังไม่พอ', 'Excel เอาเครื่องหมายคำพูดออกก่อน แล้วยังอ่านเป็นสูตรอยู่ดี']],
  paths: [{path: '/evil', label: 'พนักงานเปิดไฟล์ที่มีชื่อแปลกๆ', check: 'ข้อความของลูกค้าไม่กลายเป็นสูตร'}, {path: '/own', label: 'แถวของลูกค้าทั่วไป'}],
  before: {text: 'ลูกค้าตั้งชื่อเป็นสูตร พอพนักงานเปิดไฟล์ Excel ก็คำนวณสูตรนั้นให้', see: [['bad', 'กลายเป็นลิงก์หลอก'], ['ok', 'แสดงถูกต้อง']]},
  options: [
    {id: 'prefix', best: true, title: 'เติม \' หน้าข้อความที่เสี่ยง', note: 'เมื่อขึ้นต้นด้วย = + - หรือ @', result: 'Excel แสดงเป็นข้อความเฉยๆ ไม่คำนวณ', see: [['ok', 'เห็นเป็นข้อความ'], ['ok', 'แสดงถูกต้อง']], files: ways.prefix[P.id]},
    {id: 'xlsx', title: 'ส่งออกเป็น .xlsx แบบระบุชนิด', note: 'บอกว่าช่องนี้เป็นข้อความ', result: 'ไม่ต้องเติมเครื่องหมายอะไร แต่ต้องเพิ่ม library', see: [['ok', 'เห็นเป็นข้อความ'], ['ok', 'แสดงถูกต้อง']], files: ways.xlsx[P.id]},
    {id: 'equal', useless: true, title: 'ตัด = ตัวหน้าออก', note: 'สูตรต้องเริ่มด้วย =', result: 'Excel รับ + - และ @ เป็นจุดเริ่มสูตรเหมือนกัน', see: [['bad', 'ใช้ + แทนก็ได้ผล'], ['ok', 'แสดงถูกต้อง']], files: ways.equal[P.id]}],
  respond(opt, path) {
    const url = 'users.' + (opt === 'xlsx' ? 'xlsx' : 'csv');
    const sheet = (n, name, mail) => page(`<table><tr><th></th><th>A</th><th>B</th></tr><tr><th>${n}</th><td>${name}</td><td>${mail}</td></tr></table>`, 'Excel');
    if (path === '/own') return {url, body: sheet(2, 'มานี ใจดี', 'manee@example.com'), line: '"มานี ใจดี","manee@example.com"'};
    const f = (opt === 'equal' ? '+' : '=') + 'HYPERLINK("https://evil.example","ดูใบเสร็จ")', safe = opt === 'prefix' || opt === 'xlsx';
    return {url, bad: !safe, body: sheet(3, safe ? '=HYPERLINK("https:…' : '<mark><u>ดูใบเสร็จ</u></mark>', 'x@example.com'), line: opt === 'xlsx' ? 'A3 (ชนิดข้อความ): ' + f : `"${opt === 'prefix' ? "'" : ''}${f.replaceAll('"', '""')}","x@example.com"`};
  },
  leaks: /"[=+]HYPERLINK\(.*?\)"/g}));
})();
