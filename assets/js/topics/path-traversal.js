/* หัวข้อ: อ่านไฟล์นอกโฟลเดอร์ได้  สถานะที่ตอบคัดจากการรันโค้ดชุดเดียวกัน */
(() => {
const {host, page, notFound, oops, diff, code, topic} = window.SHOP;
const ways = {
  base: {
    next: [diff('app/invoice/route.js')`
-const file = path.join(INVOICES, name);
+const file = path.resolve(INVOICES, name);
+if (!file.startsWith(INVOICES + path.sep)) return new Response(null, { status: 404 });
return new Response(await readFile(file));`],
    fastapi: [diff('routers/invoice.py')`
-return FileResponse(INVOICES / file)
+path = (INVOICES / file).resolve()
+if not path.is_relative_to(INVOICES) or not path.is_file():
+    raise HTTPException(404)
+return FileResponse(path)`],
    laravel: [diff('config/filesystems.php')`
'disks' => [
+    'invoices' => ['driver' => 'local', 'root' => storage_path('app/private/invoices')],
],`, diff('InvoiceController.php')`
-return response()->download(storage_path('app/private/invoices/'.$request->file));
+return Storage::disk('invoices')->download($request->file);`],
    express: [diff('routes/invoice.js')`
-res.sendFile(path.join(INVOICES, req.query.file), { dotfiles: 'allow' });
+res.sendFile(req.query.file, { root: INVOICES }, err => err && res.sendStatus(404));`],
    spring: [diff('InvoiceController.java')`
-Path file = ROOT.resolve(name);
+Path file = ROOT.resolve(name).normalize();
+if (!file.startsWith(ROOT)) return ResponseEntity.notFound().build();
return ResponseEntity.ok(new FileSystemResource(file));`],
    aspnet: [diff('Program.cs')`
-var file = Path.Combine(root, name);
+var file = Path.GetFullPath(Path.Combine(root, name));   // root ลงท้ายด้วย /
+if (!file.StartsWith(root)) return Results.NotFound();
return Results.File(file);`]},
  id: {
    next: [diff('app/invoice/route.js')`
-const name = searchParams.get('file');
+const [[invoice]] = await db.execute(
+  'SELECT file FROM invoices WHERE id = ? AND user_id = ?', [searchParams.get('id'), me.id]);
+if (!invoice) return new Response(null, { status: 404 });
+const name = invoice.file;`],
    fastapi: [diff('routers/invoice.py')`
-def invoice(file: str):
-    return FileResponse(INVOICES / file)
+def invoice(id: int, db: SessionDep, me: CurrentUser):
+    row = db.scalar(select(Invoice).where(Invoice.id == id, Invoice.user_id == me.id))
+    if row is None:
+        raise HTTPException(404)
+    return FileResponse(INVOICES / row.file)`],
    laravel: [diff('InvoiceController.php')`
-$path = storage_path('app/private/invoices/'.$request->file);
+$invoice = $request->user()->invoices()->findOrFail($request->id);
+$path = storage_path('app/private/invoices/'.$invoice->file);`], express: [diff('routes/invoice.js')`
-const name = req.query.file;
+const [[invoice]] = await db.execute(
+  'SELECT file FROM invoices WHERE id = ? AND user_id = ?', [req.query.id, req.user.id]);
+if (!invoice) return res.sendStatus(404);
+const name = invoice.file;`], spring: [diff('InvoiceController.java')`
-Path file = ROOT.resolve(name);
+var invoice = invoices.findByIdAndUserId(id, me.getId()).orElseThrow(NotFound::new);
+Path file = ROOT.resolve(invoice.getFile());`], aspnet: [diff('Program.cs')`
-var file = Path.Combine(root, name);
+var invoice = await db.Invoices.SingleOrDefaultAsync(i => i.Id == id && i.UserId == me);
+if (invoice is null) return Results.NotFound();
+var file = Path.Combine(root, invoice.File);`]},
  strip: {
    next: [diff('app/invoice/route.js')`
+const name = searchParams.get('file').replaceAll('../', '');`],
    fastapi: [diff('routers/invoice.py')`
+file = file.replace('../', '')`],
    laravel: [diff('InvoiceController.php')`
+$file = str_replace('../', '', $request->file);`], express: [diff('routes/invoice.js')`
+const name = req.query.file.replaceAll('../', '');`], spring: [diff('InvoiceController.java')`
+name = name.replace("../", "");`], aspnet: [diff('Program.cs')`
+name = name.Replace("../", "");`]}};
const trap = {
  next: ['<code>path.join</code> ไม่ได้กันอะไร', 'แค่รวมที่อยู่แล้วตัด <code>..</code> ให้สั้นลง ผลลัพธ์จึงออกนอกโฟลเดอร์ได้'],
  fastapi: ['ส่งที่อยู่เต็มมาก็โดน', '<code>INVOICES / \'/etc/passwd\'</code> ใน Python ได้ <code>/etc/passwd</code> เลย ไม่ต้องใช้ ../ ด้วยซ้ำ'],
  laravel: ['ใช้ disk <code>local</code> ตัวเดิม', 'disk กันได้แค่ไม่ให้ออกนอก root ของมัน ถ้า root คือ <code>app/private</code> ทั้งก้อน ไฟล์อื่นในนั้นยังเปิดได้ ต้องแยก disk'],
  express: ['<code>path.join</code> ไม่ได้กันอะไร', 'แค่รวมที่อยู่แล้วตัด <code>..</code> ให้สั้นลง ผลลัพธ์จึงออกนอกโฟลเดอร์ได้'],
  spring: ['ลืม <code>normalize()</code>', '<code>startsWith</code> เทียบทีละส่วนโดยไม่แปล <code>..</code> ถ้าไม่ normalize ก่อนจะผ่านทุกครั้ง'],
  aspnet: ['root ไม่มี / ปิดท้าย', '<code>/data/invoices-old</code> จะขึ้นต้นตรงกับ <code>/data/invoices</code> ด้วย ต้องมี / ปิดท้ายก่อนเทียบ']};
topic('path-traversal', code, P => ({
  title: 'อ่านไฟล์<span class="nw">นอกโฟลเดอร์ได้</span>',
  todo: [['หาทุกจุดที่รับชื่อไฟล์จากผู้ใช้ ทั้งดาวน์โหลด อัปโหลด และเลือกภาษาหรือ template'], P.apply, ['ลองขอ ../../.env ต้องไม่ได้ไฟล์ และลองแบบ %2e%2e%2f ด้วย'], ['ถ้าไฟล์ .env เคยเปิดได้ ให้เปลี่ยนรหัสทุกตัวในนั้น']],
  notes: [trap[P.id], ['ยังต้องเช็กว่าเป็นของใคร', 'กันออกนอกโฟลเดอร์แล้ว แต่ใบเสร็จของคนอื่นอยู่ในโฟลเดอร์เดียวกัน ดูหัวข้อเปลี่ยนเลขใน URL'], ['ไฟล์ zip ที่ลูกค้าส่งมา', 'ชื่อไฟล์ข้างในมี ../ ได้เหมือนกัน ต้องเช็กทีละไฟล์ก่อนแตก']],
  paths: [{path: '/evil', label: 'ขอไฟล์ ../../.env', check: 'ออกนอกโฟลเดอร์ใบเสร็จไม่ได้'}, {path: '/own', label: 'ดาวน์โหลดใบเสร็จของตัวเอง'}],
  before: {text: 'เอาชื่อไฟล์จากผู้ใช้ไปต่อกับโฟลเดอร์ ใส่ ../ ก็ถอยออกไปหาไฟล์อื่นได้', see: [['bad', 'ได้รหัสฐานข้อมูล'], ['ok', 'ได้ใบเสร็จ']]},
  options: [
    {id: 'base', best: true, title: 'ล็อกไว้ในโฟลเดอร์เดียว', note: 'คำนวณที่อยู่จริงก่อน แล้วเช็กว่ายังอยู่ข้างใน', result: 'ขอไฟล์นอกโฟลเดอร์ไม่ได้ ไม่ว่าจะเขียนแบบไหน', see: [['ok', 'ไม่ได้ไฟล์'], ['ok', 'ได้ใบเสร็จ']], files: ways.base[P.id]},
    {id: 'id', title: 'รับเลขแทนชื่อไฟล์', note: 'ชื่อไฟล์จริงอยู่ในฐานข้อมูล', result: 'ผู้ใช้ไม่ได้ส่งชื่อไฟล์เลย และเช็กเจ้าของไปด้วยในคำสั่งเดียว', see: [['ok', 'ไม่มีช่องให้ใส่ชื่อไฟล์'], ['ok', 'ได้ใบเสร็จ']], files: ways.id[P.id]},
    {id: 'strip', useless: true, title: 'ตัด ../ ออก', note: 'ลบด้วยการแทนที่คำ', result: 'ใส่ ....// แทน พอตัดตรงกลางออกก็เหลือ ../ พอดี', see: [['bad', 'ใช้ ....// แทนก็ได้ผล'], ['ok', 'ได้ใบเสร็จ']], files: ways.strip[P.id]}],
  respond(opt, path) {
    const u = f => `${host}/invoice?${opt === 'id' ? 'id' : 'file'}=${f}`;
    if (path === '/own') return {url: u(opt === 'id' ? '1001' : '1001.pdf'), body: page('<h1>กำลังโหลดไฟล์</h1><div class="card"><b>1001.pdf</b> 84 KB<br>ใบเสร็จของมานี</div>', 'มานี'), line: 'GET 1001.pdf: 200 OK'};
    if (opt === 'id') return {url: u('../../.env'), body: notFound, line: 'GET ../../.env: 404 Not Found'};
    if (opt === 'base') return P.id === 'laravel' ? {url: u('../../.env'), body: oops, line: 'GET ../../.env: 500 (PathTraversalDetected)'} : {url: u('../../.env'), body: notFound, line: 'GET ../../.env: 404 Not Found'};
    const f = opt === 'strip' ? '....//....//.env' : '../../.env';
    return {url: u(f), bad: true, text: `GET /invoice?file=${f}\nHTTP/1.1 200 OK\n\nAPP_ENV=production\nDB_HOST=10.0.0.20\nDB_PASSWORD=clay-pot-2026`};
  },
  leaks: /DB_PASSWORD=\S+/g}));
})();
