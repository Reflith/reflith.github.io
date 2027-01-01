/* หัวข้อ: แก้ราคาก่อนจ่ายเงินได้  ยอดที่ตอบคัดจากการรันโค้ดชุดเดียวกัน */
(() => {
const {host, page, diff, code, topic} = window.SHOP;
const ways = {
  server: {
    next: [diff('app/checkout/route.js')`
-const total = order.price * order.qty;
+const qty = Number(order.qty);
+if (!Number.isInteger(qty) || qty < 1 || qty > 99) return new Response(null, { status: 400 });
+const [[product]] = await db.execute('SELECT price FROM products WHERE id = ?', [order.product_id]);
+if (!product) return new Response(null, { status: 404 });
+const total = product.price * qty;`],
    fastapi: [diff('routers/checkout.py')`
class Item(BaseModel):
    product_id: int
-    price: int
-    qty: int
+    qty: int = Field(ge=1, le=99)`, diff('routers/checkout.py (ต่อ)')`
-total = item.price * item.qty
+product = db.get(Product, item.product_id)
+if product is None:
+    raise HTTPException(404)
+total = product.price * item.qty`],
    laravel: [diff('CheckoutController.php')`
-$total = $request->price * $request->qty;
+$data = $request->validate([
+    'product_id' => 'required|exists:products,id',
+    'qty' => 'required|integer|between:1,99',
+]);
+$total = Product::whereKey($data['product_id'])->value('price') * $data['qty'];`],
    express: [diff('routes/checkout.js')`
-const total = req.body.price * req.body.qty;
+const qty = Number(req.body.qty);
+if (!Number.isInteger(qty) || qty < 1 || qty > 99) return res.sendStatus(400);
+const [[product]] = await db.execute('SELECT price FROM products WHERE id = ?', [req.body.product_id]);
+if (!product) return res.sendStatus(404);
+const total = product.price * qty;`],
    spring: [diff('CheckoutController.java')`
-int total = order.price() * order.qty();
+if (order.qty() < 1 || order.qty() > 99) return ResponseEntity.badRequest().build();
+int price = db.queryForObject("SELECT price FROM products WHERE id = ?", Integer.class, order.productId());
+int total = price * order.qty();`],
    aspnet: [diff('Program.cs')`
-var total = order.Price * order.Qty;
+if (order.Qty is < 1 or > 99) return Results.BadRequest();
+var price = await db.ExecuteScalarAsync<int?>("SELECT price FROM products WHERE id = @ProductId", order);
+if (price is null) return Results.NotFound();
+var total = price * order.Qty;`]},
  range: {
    next: [diff('app/checkout/route.js')`
+if (!(order.price > 0)) return new Response(null, { status: 400 });
const total = order.price * order.qty;`],
    fastapi: [diff('routers/checkout.py')`
-    price: int
+    price: int = Field(ge=1)`],
    laravel: [diff('CheckoutController.php')`
+$request->validate(['price' => 'required|integer|min:1']);
$total = $request->price * $request->qty;`], express: [diff('routes/checkout.js')`
+if (!(req.body.price > 0)) return res.sendStatus(400);
const total = req.body.price * req.body.qty;`], spring: [diff('CheckoutController.java')`
+if (order.price() < 1) return ResponseEntity.badRequest().build();
int total = order.price() * order.qty();`], aspnet: [diff('Program.cs')`
+if (order.Price < 1) return Results.BadRequest();
var total = order.Price * order.Qty;`]}};
const trap = {
  next: ['Server Action ก็รับค่าจากผู้ใช้', 'ค่าใน <code>formData</code> แก้ได้เหมือน API ทุกอย่าง รวมถึงช่องที่ซ่อนไว้'],
  fastapi: ['ใช้ <code>float</code> กับเงิน', 'ปัดเศษผิดได้ ให้เก็บเป็นสตางค์แบบจำนวนเต็ม หรือใช้ <code>Decimal</code>'],
  laravel: ['จำนวนติดลบ', '<code>integer</code> อย่างเดียวรับ -1 ได้ ต้องมี <code>between</code> หรือ <code>min:1</code> ด้วย'],
  express: ['ค่าที่ได้เป็นข้อความ', 'ค่าจากฟอร์มเป็น string เสมอ แปลงเป็นตัวเลขแล้วเช็กว่าเป็นจำนวนเต็มก่อนคูณ'],
  spring: ['ใช้ <code>double</code> กับเงิน', 'ปัดเศษผิดได้ ให้เก็บเป็นสตางค์แบบจำนวนเต็ม หรือใช้ <code>BigDecimal</code>'],
  aspnet: ['ใช้ <code>double</code> กับเงิน', 'ปัดเศษผิดได้ ให้ใช้ <code>decimal</code>']};
topic('price-tamper', code, P => ({
  title: 'แก้ราคา<span class="nw">ก่อนจ่ายเงินได้</span>',
  todo: [['ไล่ดูทุกค่าที่หน้าเว็บส่งมาตอนจ่ายเงิน ทั้งราคา ส่วนลด ค่าส่ง และจำนวน'], P.apply, ['ส่งราคา 1 บาทและจำนวน -1 ต้องไม่มีผลกับยอดเงิน'], ['เทียบยอดที่เก็บได้จริงกับราคาสินค้าย้อนหลัง หาคำสั่งซื้อที่ผิดปกติ']],
  notes: [trap[P.id], ['ยอดที่ส่งไปให้ระบบจ่ายเงิน', 'ตอนได้รับแจ้งว่าจ่ายแล้ว ให้เทียบยอดกับคำสั่งซื้ออีกครั้งก่อนส่งของ'], ['ราคาเปลี่ยนระหว่างที่ลูกค้าเปิดหน้าไว้', 'ให้แจ้งลูกค้าว่าราคาเปลี่ยนแล้ว อย่าใช้ราคาเก่าจากหน้าเว็บ']],
  paths: [{path: '/evil', label: 'ปิติแก้ราคาเป็น 1 บาทก่อนส่ง', check: 'ยอดเงินไม่ขึ้นกับราคาที่หน้าเว็บส่งมา'}, {path: '/own', label: 'มานีสั่งซื้อตามปกติ'}],
  before: {text: 'server คิดเงินจากราคาที่หน้าเว็บส่งมา ซึ่งลูกค้าแก้ได้ก่อนส่ง', see: [['bad', 'ซื้อแก้ว 590 ในราคา 1 บาท'], ['ok', 'จ่ายราคาเต็ม']]},
  options: [
    {id: 'server', best: true, title: 'ใช้ราคาจากฐานข้อมูล', note: 'หน้าเว็บส่งแค่เลขสินค้ากับจำนวน', result: 'แก้ราคาในคำขอไปก็ไม่มีใครอ่าน', see: [['ok', 'ยังต้องจ่าย 590 บาท'], ['ok', 'จ่ายราคาเต็ม']], files: ways.server[P.id]},
    {id: 'range', title: 'เช็กว่าราคามากกว่า 0', note: 'กันราคาศูนย์และติดลบ', result: 'ติดลบไม่ได้แล้ว แต่ 1 บาทยังผ่าน', see: [['bad', 'ซื้อแก้ว 590 ในราคา 1 บาท'], ['ok', 'จ่ายราคาเต็ม']], files: ways.range[P.id]},
    {id: 'readonly', useless: true, title: 'ล็อกช่องราคาในหน้าเว็บ', note: 'ใส่ readonly ให้ช่องราคา', result: 'ล็อกแค่ในหน้าจอ แก้ในคำขอที่ส่งได้เหมือนเดิม', see: [['bad', 'ซื้อแก้ว 590 ในราคา 1 บาท'], ['ok', 'จ่ายราคาเต็ม']], files: [diff('checkout.html')`
-<input name="price" value="590">
+<input name="price" value="590" readonly>`]}],
  respond(opt, path) {
    const evil = path === '/evil', bad = evil && opt !== 'server', pay = bad ? 1 : 590;
    return {url: host + '/checkout', bad, body: page(`<h1>สั่งซื้อแล้ว</h1><div class="card"><b>แก้วทรงสูง</b> 1 ใบ<br>ราคาปกติ 590 บาท</div><p>${bad ? '<mark>' : ''}เก็บเงิน ${pay} บาท${bad ? '</mark>' : ''}</p>`, evil ? 'ปิติ' : 'มานี'),
      line: `POST /checkout  product_id=7&qty=1${opt === 'server' && !evil ? '' : `&price=${evil ? 1 : 590}`}\nเก็บเงิน ${pay} บาท`};
  },
  leaks: /เก็บเงิน 1 บาท/g}));
})();
