/* หัวข้อ: อ่านไฟล์ผ่าน XML (XXE)  ผลคัดจากการรันโค้ดชุดเดียวกัน */
(() => {
const {diff, code, topic} = window.SHOP;
const ways = {
  off: {
    fastapi: [diff('routers/import.py')`
-parser = etree.XMLParser(resolve_entities=True)
+parser = etree.XMLParser(resolve_entities=False)
order = etree.fromstring(await request.body(), parser)`],
    laravel: [diff('ImportController.php')`
-$order = simplexml_load_string($xml, 'SimpleXMLElement', LIBXML_NOENT);
+$order = simplexml_load_string($xml);`],
    spring: [diff('ImportController.java')`
var factory = DocumentBuilderFactory.newInstance();
+factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
var order = factory.newDocumentBuilder().parse(body);`],
    aspnet: [diff('Program.cs')`
var order = new XmlDocument();
-order.XmlResolver = new XmlUrlResolver();
-order.Load(body);
+var settings = new XmlReaderSettings { DtdProcessing = DtdProcessing.Prohibit };
+order.Load(XmlReader.Create(body, settings));`]},
  json: {
    fastapi: [diff('routers/import.py')`
-order = etree.fromstring(await request.body(), parser)
+class Order(BaseModel):
+    name: str
+    qty: int`],
    laravel: [diff('ImportController.php')`
-$order = simplexml_load_string($xml, 'SimpleXMLElement', LIBXML_NOENT);
+$order = $request->validate(['name' => 'required|string', 'qty' => 'required|integer']);`], spring: [diff('ImportController.java')`
-@PostMapping(path = "/import", consumes = "application/xml")
-ResponseEntity<?> load(InputStream body) {
+@PostMapping(path = "/import", consumes = "application/json")
+ResponseEntity<?> load(@Valid @RequestBody OrderDto order) {`], aspnet: [diff('Program.cs')`
-app.MapPost("/import", (HttpRequest request) => LoadXml(request.Body));
+app.MapPost("/import", (OrderDto order) => Save(order));`]},
  word: {
    fastapi: [diff('routers/import.py')`
+body = body.replace(b'SYSTEM', b'')`],
    laravel: [diff('ImportController.php')`
+$xml = str_replace('SYSTEM', '', $xml);`], spring: [diff('ImportController.java')`
+xml = xml.replace("SYSTEM", "");`], aspnet: [diff('Program.cs')`
+xml = xml.Replace("SYSTEM", "");`]}};
const trap = {
  fastapi: ['<code>lxml</code> แต่ละรุ่นไม่เหมือนกัน', 'รุ่นเก่ากว่า 5 เปิดไฟล์ในเครื่องให้ตั้งแต่ต้น ใส่ <code>resolve_entities=False</code> เองทุกครั้งจะชัวร์กว่า'],
  laravel: ['PHP ปลอดภัยมาแต่แรก', 'ปัญหาเกิดเมื่อมีคนใส่ <code>LIBXML_NOENT</code> ซึ่งชื่อชวนให้คิดว่าปิด แต่จริงๆ คือเปิด'],
  spring: ['มีตัวอ่าน XML หลายตัว', '<code>SAXParserFactory</code>, <code>XMLInputFactory</code> และ <code>TransformerFactory</code> ต้องปิดแยกกันทุกตัว'],
  aspnet: ['โค้ดเก่าบน .NET Framework', 'รุ่นก่อน 4.5.2 เปิดไฟล์ภายนอกมาตั้งแต่ต้น ต้องตั้ง <code>XmlResolver = null</code> เอง']};
const refused = {fastapi: ['HTTP/1.1 200 OK\n\nชื่อลูกค้า: (ว่าง)', 'ไฟล์ไม่ถูกเปิด ช่องชื่อว่าง'], laravel: ['HTTP/1.1 200 OK\n\nชื่อลูกค้า: (ว่าง)', 'ไฟล์ไม่ถูกเปิด ช่องชื่อว่าง'], spring: ['HTTP/1.1 400 Bad Request\n\nDOCTYPE is disallowed', 'ปฏิเสธ XML ที่มี DOCTYPE'], aspnet: ['HTTP/1.1 400 Bad Request\n\nDTD is prohibited in this XML document', 'ปฏิเสธ XML ที่มี DTD']};
topic('xxe', code.filter(s => s.id !== 'express' && s.id !== 'next'), P => ({
  title: 'อ่านไฟล์ผ่าน XML (XXE)',
  todo: [['หาทุกจุดที่รับ XML รวมถึงไฟล์ที่ข้างในเป็น XML เช่น docx, xlsx และ svg'], P.apply, ['ส่ง XML ที่มี DOCTYPE ต้องไม่เห็นเนื้อหาไฟล์ในเครื่อง'], ['อัปเดต library ที่อ่าน XML ให้เป็นรุ่นล่าสุด']],
  notes: [trap[P.id], ['ไม่เห็นผลในหน้าเว็บก็ยังโดนได้', 'ตัวอ่าน XML ส่งเนื้อหาไฟล์ออกไปหาเว็บอื่นได้ โดยที่หน้าเราไม่แสดงอะไร'], ['SAML และ SOAP', 'ระบบ login กลางและบริการเก่าใช้ XML เหมือนกัน อย่าลืมเช็ก']],
  paths: [{path: '/evil', label: 'ส่ง XML ที่อ้างถึงไฟล์ในเครื่อง', check: 'XML เปิดไฟล์ในเครื่องไม่ได้'}, {path: '/own', label: 'ส่งคำสั่งซื้อตามปกติ'}],
  before: {text: 'ตัวอ่าน XML ยอมแทนที่ข้อความด้วยเนื้อหาไฟล์ในเครื่อง แล้วเราก็แสดงกลับไป', see: [['bad', 'ได้เนื้อหาไฟล์ .env'], ['ok', 'รับคำสั่งซื้อได้']]},
  options: [
    {id: 'off', best: true, title: 'ปิดการอ้างถึงไฟล์ภายนอก', note: 'ตั้งที่ตัวอ่าน XML', result: 'XML ยังใช้ได้ตามเดิม แต่ดึงไฟล์ในเครื่องไม่ได้', see: [['ok', refused[P.id][1]], ['ok', 'รับคำสั่งซื้อได้']], files: ways.off[P.id]},
    {id: 'json', title: 'เปลี่ยนไปรับ JSON', note: 'เหมาะกับระบบที่แก้ได้ทั้งสองฝั่ง', result: 'JSON ไม่มีความสามารถนี้เลย จึงไม่ต้องตั้งอะไร', see: [['ok', 'ไม่รับ XML แล้ว'], ['warn', 'คู่ค้าต้องแก้ตาม']], files: ways.json[P.id]},
    {id: 'word', useless: true, title: 'ตัดคำว่า SYSTEM ออก', note: 'ลบคำที่ใช้อ้างไฟล์', result: 'ใช้คำว่า PUBLIC แทนก็อ้างไฟล์ได้เหมือนกัน', see: [['bad', 'ใช้ PUBLIC แทนก็ได้ผล'], ['ok', 'รับคำสั่งซื้อได้']], files: ways.word[P.id]}],
  respond(opt, path) {
    const url = 'shop.example.com/import';
    if (path === '/own') return {url, text: opt === 'json' ? '{"name":"มานี","qty":2}\n\nHTTP/1.1 200 OK\n\nชื่อลูกค้า: มานี' : '<order>\n  <name>มานี</name>\n</order>\n\nHTTP/1.1 200 OK\n\nชื่อลูกค้า: มานี'};
    const sent = `<!DOCTYPE o [<!ENTITY x\n  ${opt === 'word' ? 'PUBLIC "a"' : 'SYSTEM'} "file:///srv/shop/.env">]>\n<order><name>&x;</name></order>\n\n`;
    if (opt === 'off') return {url, text: sent + refused[P.id][0]};
    if (opt === 'json') return {url, text: sent + (P.id === 'laravel' || P.id === 'fastapi' ? 'HTTP/1.1 422 Unprocessable Content' : 'HTTP/1.1 415 Unsupported Media Type')};
    return {url, bad: true, text: sent + 'HTTP/1.1 200 OK\n\nชื่อลูกค้า: DB_PASSWORD=clay-pot-2026'};
  },
  leaks: /DB_PASSWORD=\S+/g}));
})();
