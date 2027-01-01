/* หัวข้อ: เปลี่ยนเลขใน URL แล้วเห็นข้อมูลคนอื่น  โค้ดและสถานะที่ตอบคัดจากการรันจริง */
(() => {
const {host, page, notFound, diff, code, madeUp} = window.SHOP;
const ways = {
  own: {
    next: [diff('app/orders/[id]/route.js')`
export async function GET(request, { params }) {
  const { id } = await params;
+  const me = await currentUser();
+  if (!me) return new Response(null, { status: 401 });
  const [[order]] = await db.execute(
-    'SELECT * FROM orders WHERE id = ?', [id]);
+    'SELECT * FROM orders WHERE id = ? AND user_id = ?', [id, me.id]);
+  if (!order) return new Response(null, { status: 404 });
  return Response.json(order);
}`],
    fastapi: [diff('routers/orders.py')`
@router.get('/orders/{id}')
-def show(id: int, db: SessionDep):
-    order = db.get(Order, id)
+def show(id: int, db: SessionDep, me: CurrentUser):
+    order = db.scalar(select(Order).where(Order.id == id, Order.user_id == me.id))
    if order is None:
        raise HTTPException(404)
    return order`],
    laravel: [diff('OrderController.php')`
public function show(Request $request, $id)
{
-    return Order::findOrFail($id);
+    return $request->user()->orders()->findOrFail($id);
}`],
    express: [diff('routes/orders.js')`
-app.get('/orders/:id', async (req, res) => {
+app.get('/orders/:id', requireLogin, async (req, res) => {
  const [[order]] = await db.execute(
-    'SELECT * FROM orders WHERE id = ?', [req.params.id]);
+    'SELECT * FROM orders WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
+  if (!order) return res.sendStatus(404);
  res.json(order);
});`],
    spring: [diff('OrderRepository.java')`
interface OrderRepository extends JpaRepository<Order, Integer> {
+    Optional<Order> findByIdAndUserId(Integer id, Integer userId);
}`, diff('OrderController.java')`
@GetMapping("/orders/{id}")
-Order show(@PathVariable Integer id) {
-    return orders.findById(id)
+Order show(@PathVariable Integer id, @AuthenticationPrincipal Member me) {
+    return orders.findByIdAndUserId(id, me.getId())
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
}`],
    aspnet: [diff('Program.cs')`
-app.MapGet("/orders/{id:int}", async (int id, Shop db) => {
-    var order = await db.Orders.FindAsync(id);
+app.MapGet("/orders/{id:int}", async (int id, ClaimsPrincipal user, Shop db) => {
+    var me = int.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier));
+    var order = await db.Orders.SingleOrDefaultAsync(o => o.Id == id && o.UserId == me);
    return order is null ? Results.NotFound() : Results.Ok(order);
-});
+}).RequireAuthorization();`]},
  random: {
    next: [diff('app/orders/route.js')`
+const id = crypto.randomUUID();
-await db.execute('INSERT INTO orders (user_id, total) VALUES (?, ?)', [me.id, total]);
+await db.execute('INSERT INTO orders (id, user_id, total) VALUES (?, ?, ?)', [id, me.id, total]);`],
    fastapi: [diff('models.py')`
class Order(Base):
-    id: Mapped[int] = mapped_column(primary_key=True)
+    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)`],
    laravel: [diff('Order.php')`
class Order extends Model
{
+    use HasUuids;
}`], express: [diff('routes/orders.js')`
+const id = crypto.randomUUID();
-await db.execute('INSERT INTO orders (user_id, total) VALUES (?, ?)', [userId, total]);
+await db.execute('INSERT INTO orders (id, user_id, total) VALUES (?, ?, ?)', [id, userId, total]);`],
    spring: [diff('Order.java')`
@Id
-@GeneratedValue(strategy = GenerationType.IDENTITY)
-private Integer id;
+@GeneratedValue(strategy = GenerationType.UUID)
+private UUID id;`], aspnet: [diff('Order.cs')`
-public int Id { get; set; }
+public Guid Id { get; set; } = Guid.NewGuid();`]},
  mask: {
    next: [diff('app/orders/[id]/route.js')`
-return Response.json(order);
+const { phone, address, ...rest } = order;
+return Response.json(rest);`],
    fastapi: [diff('routers/orders.py')`
-return order
+return jsonable_encoder(order, exclude={'phone', 'address'})`],
    laravel: [diff('OrderController.php')`
-return Order::findOrFail($id);
+return Order::findOrFail($id)->makeHidden(['phone', 'address']);`], express: [diff('routes/orders.js')`
-res.json(order);
+const { phone, address, ...rest } = order;
+res.json(rest);`], spring: [diff('Order.java')`
+@JsonIgnore
private String phone;
+@JsonIgnore
private String address;`], aspnet: [diff('Program.cs')`
-Results.Ok(order);
+Results.Ok(new { order.Id, order.Name, order.Total });`]}};
const trap = {
  next: ['เช็กแค่ใน <code>proxy.js</code>', 'บอกได้แค่ว่า login แล้วหรือยัง ต้องเช็กเจ้าของตรงที่ดึงข้อมูล และทำใน Server Action ด้วย'],
  fastapi: ['ใส่แค่ <code>CurrentUser</code>', 'บอกแค่ว่า login แล้ว ไม่ได้บอกว่าเป็นเจ้าของ ต้องใส่เงื่อนไขเจ้าของในคำสั่งที่ดึงข้อมูลด้วย'],
  laravel: ['หลายหน้าต้องเช็กเหมือนกัน', 'ย้ายกฎไปไว้ใน Policy แล้วเรียก <code>Gate::authorize(\'view\', $order)</code> จะได้ไม่ลืมบางหน้า'],
  express: ['เช็กหลังดึงข้อมูลมาแล้ว', 'ใส่เงื่อนไขเจ้าของใน SQL เลยดีกว่า จะได้ไม่มีทางส่งของคนอื่นออกไปโดยพลาด'],
  spring: ['ใส่แค่ <code>authenticated()</code>', 'บอกแค่ว่า login แล้ว ไม่ได้บอกว่าเป็นเจ้าของ ต้องเช็กที่ตัวข้อมูลด้วย'],
  aspnet: ['ใส่แค่ <code>RequireAuthorization()</code>', 'บอกแค่ว่า login แล้ว ไม่ได้บอกว่าเป็นเจ้าของ ต้องเช็กที่ตัวข้อมูลด้วย']};

(window.TOPICS ??= {}).idor = Object.assign(P => {
  const view = (no, name, phone, addr, bad) => page(`<h1>คำสั่งซื้อ #${no}</h1><table>${[['ชื่อ', name], ['โทร', phone], ['ที่อยู่', addr]].map(([k, v]) => `<tr><th>${k}</th><td>${bad && v !== 'ซ่อนไว้' ? `<mark>${v}</mark>` : v}</td></tr>`).join('')}</table>`, 'มานี');
  const respond = (opt, path) => {
    const mine = path === '/mine', id = opt === 'random' ? (mine ? '4b1f9c2e-…' : '9d27a6f0-…') : mine ? '1001' : '1002', mask = opt === 'mask';
    if (!mine && opt === 'own') return {url: `${host}/orders/${id}`, body: notFound, line: 'HTTP/1.1 404 Not Found'};
    const [name, phone, addr] = mine ? ['มานี ใจดี', '08x-xxx-1111', '12 ถนนสมมติ'] : ['ปิติ ขยัน', '08x-xxx-2222', '99 ซอยตัวอย่าง'];
    return {url: `${host}/orders/${id}`, other: !mine, body: view(opt === 'random' ? id : mine ? 1001 : 1002, name, mask ? 'ซ่อนไว้' : phone, mask ? 'ซ่อนไว้' : addr, !mine), line: `HTTP/1.1 200 OK\n{"name":"${name}"${mask ? '' : `,"phone":"${phone}","address":"${addr}"`}}`, id};
  };
  return {
  title: 'เปลี่ยนเลขใน URL แล้วเห็นข้อมูลคนอื่น',
  foot: madeUp + P.tested,
  todo: [['ไล่ดูทุกหน้าและทุก API ที่รับเลขหรือรหัสจากผู้ใช้ รวมถึงการดาวน์โหลดไฟล์ แก้ไข และลบ'], P.apply,
    ['สร้างบัญชีทดสอบสองบัญชี แล้วให้บัญชีแรกเปิดข้อมูลของบัญชีที่สอง ต้องได้ 404 เหมือนเลขที่ไม่มีอยู่'],
    ['เขียนเป็น test อัตโนมัติไว้ จะได้ไม่หลุดกลับมาตอนเพิ่มหน้าใหม่']],
  notes: [trap[P.id],
    ['ตอบ 403 หรือ 404 ดี', 'ใช้ 404 คนที่ไล่ลองเลขจะได้ไม่รู้ว่าเลขไหนมีอยู่จริง'],
    ['ทีมงานต้องเปิดดูได้', 'ทำทางเข้าแยกสำหรับทีมงานที่เช็กสิทธิ์และเก็บ log ไม่ใช่ยกเว้นการเช็กในหน้าของลูกค้า']],
  paths: [{path: '/mine', label: 'มานีเปิดคำสั่งซื้อของตัวเอง'}, {path: '/other', label: 'มานีเปิดคำสั่งซื้อของปิติ'}],
  before: {text: 'เช็กแค่ว่า login แล้ว ไม่ได้เช็กว่าเป็นของใคร',
    see: {'/mine': ['ok', 'ใช้งานได้ปกติ'], '/other': ['bad', 'เห็นชื่อ เบอร์ และที่อยู่ของคนอื่น']}},
  options: [
    {id: 'own', best: true, title: 'เช็กเจ้าของข้อมูลบน server', note: 'ดึงเฉพาะคำสั่งซื้อที่เป็นของคนที่ login อยู่',
     result: 'เปิดได้เฉพาะของตัวเอง ของคนอื่นเหมือนไม่มีอยู่',
     see: {'/mine': ['ok', 'ใช้งานได้ปกติ'], '/other': ['ok', 'ได้ 404 เหมือนเลขที่ไม่มีอยู่']}, files: ways.own[P.id]},
    {id: 'random', title: 'เปลี่ยนเลขเป็นรหัสสุ่ม', note: 'ไล่เดาทีละเลขไม่ได้แล้ว',
     result: 'เดายากขึ้นมาก แต่ใครได้ลิงก์ไปก็ยังเปิดได้',
     see: {'/mine': ['ok', 'ใช้งานได้ปกติ'], '/other': ['bad', 'ได้ลิงก์จากแชตหรือ log ก็เปิดได้']}, files: ways.random[P.id]},
    {id: 'mask', title: 'ซ่อนเบอร์และที่อยู่', note: 'ไม่ส่งช่องที่สำคัญออกไป',
     result: 'ข้อมูลหลุดน้อยลง แต่ยังเปิดของคนอื่นได้ และเจ้าของก็ไม่เห็นที่อยู่ตัวเอง',
     see: {'/mine': ['warn', 'เจ้าของไม่เห็นที่อยู่ตัวเอง'], '/other': ['bad', 'ยังเห็นชื่อของคนอื่น']}, files: ways.mask[P.id]}],
  respond,
  checks: get => [{name: 'เปิดของคนอื่นไม่ได้', ok: !get('/other').other}],
  compare: {title: 'มานีขอคำสั่งซื้อของปิติ', text: id => `$ curl -s -i -H "Cookie: session=<มานี>" https://${respond(id, '/other').url}\n${respond(id, '/other').line}`},
  leaks: /"(?:name|phone|address)":"[^"]*"/g
  };
}, {systems: code});
})();
