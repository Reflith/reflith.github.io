/* หัวข้อ: รันโค้ดผ่านข้อมูลที่ส่งกลับมา  ลองกับ object ทดสอบที่แค่เขียนไฟล์ว่า "ran" ในเครื่องตัวเอง */
(() => {
const {diff, code, topic} = window.SHOP;
const ways = {
  json: {
    next: [diff('app/cart/route.js')`
-import serialize from 'node-serialize';
-const cart = serialize.unserialize(Buffer.from(value, 'base64').toString());
+const cart = JSON.parse(Buffer.from(value, 'base64').toString());
+if (!Array.isArray(cart.items)) return new Response(null, { status: 400 });`],
    fastapi: [diff('routers/cart.py')`
-data = pickle.loads(base64.b64decode(cart))
+try:
+    data = Cart.model_validate_json(base64.b64decode(cart))
+except ValueError:
+    raise HTTPException(400)`],
    laravel: [diff('CartController.php')`
-$cart = unserialize(base64_decode($request->cookie('cart')));
+$cart = json_decode(base64_decode($request->cookie('cart')), true);
+abort_unless(is_array($cart['items'] ?? null), 400);`],
    express: [diff('routes/cart.js')`
-import serialize from 'node-serialize';
-const cart = serialize.unserialize(Buffer.from(req.cookies.cart, 'base64').toString());
+const cart = JSON.parse(Buffer.from(req.cookies.cart, 'base64').toString());
+if (!Array.isArray(cart.items)) return res.sendStatus(400);`],
    spring: [diff('CartController.java')`
-var cart = (Cart) new ObjectInputStream(new ByteArrayInputStream(data)).readObject();
+var cart = new ObjectMapper().readValue(data, CartDto.class);`],
    aspnet: [diff('Program.cs')`
-var cart = JsonConvert.DeserializeObject(json, new JsonSerializerSettings {
-    TypeNameHandling = TypeNameHandling.All });
+var cart = JsonSerializer.Deserialize<CartDto>(json);`]},
  sign: {
    next: [diff('app/cart/route.js')`
+const sig = createHmac('sha256', SECRET).update(value).digest('hex');
+if (sig !== jar.get('cart_sig')?.value) return new Response(null, { status: 400 });
const cart = serialize.unserialize(Buffer.from(value, 'base64').toString());`],
    fastapi: [diff('routers/cart.py')`
+sig = hmac.new(SECRET, cart.encode(), 'sha256').hexdigest()
+if not hmac.compare_digest(sig, cart_sig):
+    raise HTTPException(400)
data = pickle.loads(base64.b64decode(cart))`],
    laravel: [diff('CartController.php')`
+abort_unless(hash_equals(hash_hmac('sha256', $data, config('app.key')), $request->cookie('cart_sig')), 400);
$cart = unserialize(base64_decode($data));`], express: [diff('routes/cart.js')`
+const sig = crypto.createHmac('sha256', SECRET).update(data).digest('hex');
+if (sig !== req.cookies.cart_sig) return res.sendStatus(400);
const cart = serialize.unserialize(Buffer.from(data, 'base64').toString());`], spring: [diff('CartController.java')`
+if (!MessageDigest.isEqual(hmac(data), signature)) return ResponseEntity.badRequest().build();
var cart = (Cart) new ObjectInputStream(new ByteArrayInputStream(data)).readObject();`], aspnet: [diff('Program.cs')`
+if (!CryptographicOperations.FixedTimeEquals(Hmac(json), signature)) return Results.BadRequest();
var cart = JsonConvert.DeserializeObject(json, all);`]},
  zip: {
    next: [diff('app/cart/route.js')`
-const text = Buffer.from(value, 'base64');
+const text = gunzipSync(Buffer.from(value, 'base64'));`],
    fastapi: [diff('routers/cart.py')`
-data = pickle.loads(base64.b64decode(cart))
+data = pickle.loads(gzip.decompress(base64.b64decode(cart)))`],
    laravel: [diff('CartController.php')`
-$cart = unserialize(base64_decode($request->cookie('cart')));
+$cart = unserialize(gzuncompress(base64_decode($request->cookie('cart'))));`], express: [diff('routes/cart.js')`
-const text = Buffer.from(req.cookies.cart, 'base64');
+const text = zlib.gunzipSync(Buffer.from(req.cookies.cart, 'base64'));`], spring: [diff('CartController.java')`
-new ObjectInputStream(new ByteArrayInputStream(data))
+new ObjectInputStream(new GZIPInputStream(new ByteArrayInputStream(data)))`], aspnet: [diff('Program.cs')`
-var json = Encoding.UTF8.GetString(data);
+var json = Unzip(data);`]}};
const shape = {next: '{"items":"_$$ND_FUNC$$_…"}', fastapi: 'gASVMQAAAAAA…', laravel: 'O:4:"Cart":1:{…}', express: '{"items":"_$$ND_FUNC$$_…"}', spring: 'rO0ABXNyAAl…', aspnet: '{"$type":"…","Path":"…"}'};
const trap = {
  next: ['<code>node-serialize</code>', 'ตัวแพ็กเกจรันฟังก์ชันที่อยู่ในข้อมูลได้เอง และไม่มีใครแก้แล้ว ให้ถอดออก'],
  fastapi: ['ไฟล์โมเดล AI ก็เป็น pickle', 'ไฟล์ <code>.pkl</code> และ <code>.pt</code> จากคนอื่นรันโค้ดได้ตอนโหลด ให้ใช้ <code>safetensors</code>'],
  laravel: ['ถ้าเลี่ยงไม่ได้จริงๆ', 'ใช้ <code>unserialize($data, [\'allowed_classes\' => false])</code> จะไม่มี object ใดถูกสร้าง'],
  express: ['<code>node-serialize</code>', 'ตัวแพ็กเกจรันฟังก์ชันที่อยู่ในข้อมูลได้เอง และไม่มีใครแก้แล้ว ให้ถอดออก'],
  spring: ['ไม่ได้ใช้ cookie ก็มีได้', 'session ที่เก็บใน Redis และคิวงานบางตัวใช้วิธีนี้อยู่ข้างใน ให้เปลี่ยนเป็นแบบ JSON'],
  aspnet: ['<code>BinaryFormatter</code>', 'อันตรายแบบเดียวกัน และถูกถอดออกจาก .NET 9 แล้ว ให้ย้ายออกก่อนอัปเกรด']};
topic('deserialization', code, P => ({
  title: 'รันโค้ดผ่านข้อมูล<span class="nw">ที่ส่งกลับมา</span>',
  todo: [['หาจุดที่แปลงข้อมูลจากผู้ใช้กลับเป็น object ทั้ง cookie, ไฟล์ และคิวงาน'], P.apply, ['ตะกร้าเก่าของลูกค้าจะอ่านไม่ได้ ให้เริ่มตะกร้าใหม่โดยไม่ขึ้น error'], ['เอา library ที่ไม่ได้ใช้ออก ยิ่งมี class เยอะ คนโจมตียิ่งมีของให้ใช้']],
  notes: [trap[P.id], ['ข้อมูลที่เก็บฝั่งลูกค้า', 'ราคาและส่วนลดไม่ควรอยู่ใน cookie เลย เก็บแค่เลขสินค้า แล้วหาราคาจากฐานข้อมูล'], ['ลายเซ็นกับการเข้ารหัส', 'ช่วยกันแก้ไขได้ แต่ถ้ากุญแจหลุดครั้งเดียว จะกลับมารันโค้ดได้ทันที']],
  paths: [{path: '/evil', label: 'ส่ง cookie ตะกร้าที่แก้มาแล้ว', check: 'ข้อมูลจากลูกค้าไม่กลายเป็นโค้ด'}, {path: '/own', label: 'เปิดตะกร้าตามปกติ'}],
  before: {text: 'แปลง cookie กลับเป็น object ของภาษา ซึ่งสั่งให้โค้ดทำงานระหว่างแปลงได้', see: [['bad', 'โค้ดทำงานบน server'], ['ok', 'เห็นตะกร้า']]},
  options: [
    {id: 'json', best: true, title: 'ใช้ JSON ธรรมดา แล้วเช็กรูปแบบ', note: 'อ่านได้แค่ตัวเลขและข้อความ', result: 'ไม่มีการสร้าง object จากข้อมูลของลูกค้าอีก', see: [['ok', 'ไม่มีโค้ดทำงาน'], ['ok', 'เห็นตะกร้า']], files: ways.json[P.id]},
    {id: 'sign', title: 'ใส่ลายเซ็นกำกับ', note: 'ไม่รับข้อมูลที่ถูกแก้', result: 'กันคนทั่วไปได้ แต่ถ้ากุญแจหลุดก็กลับมารันโค้ดได้เหมือนเดิม', see: [['bad', 'โดนเมื่อกุญแจหลุด'], ['ok', 'เห็นตะกร้า']], files: ways.sign[P.id]},
    {id: 'zip', useless: true, title: 'บีบอัดก่อนส่ง', note: 'หวังว่าจะอ่านไม่ออก', result: 'คนโจมตีก็บีบอัดของตัวเองส่งมาได้', see: [['bad', 'โค้ดทำงานบน server'], ['ok', 'เห็นตะกร้า']], files: ways.zip[P.id]}],
  respond(opt, path) {
    const url = 'server ของร้าน', was = {next: '{"items":[7]}', fastapi: 'gASVEQAAAAAA…', laravel: 'a:1:{s:5:"items";a:1:{i:0;i:7;}}', express: '{"items":[7]}', spring: 'rO0ABXNyAAR…', aspnet: '{"$type":"Cart, shop","Items":[7]}'}[P.id];
    if (path === '/own') return {url, text: `cart = ${opt === 'json' ? '{"items":[7]}' : was}\n\nHTTP/1.1 200 OK\nแก้วทรงสูง 1 ใบ  590 บาท`};
    if (opt === 'json') return {url, text: `cart = ${shape[P.id]}\n\n${{spring: 'HTTP/1.1 500 Internal Server Error\n(อ่านเป็น JSON ไม่ได้)', aspnet: 'HTTP/1.1 200 OK\nตะกร้าว่าง'}[P.id] || 'HTTP/1.1 400 Bad Request'}`};
    return {url, bad: true, text: `cart = ${shape[P.id]}${opt === 'sign' ? '\nsig  = (เซ็นด้วยกุญแจที่หลุดจาก .env)' : opt === 'zip' ? '  (บีบอัดแล้ว)' : ''}\n\n> id\nuid=33(www-data) gid=33(www-data)`};
  },
  leaks: /uid=33\(www-data\) gid=33\(www-data\)/g}));
})();
