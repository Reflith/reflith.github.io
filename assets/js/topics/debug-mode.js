/* หัวข้อ: เปิด debug mode บนเครื่องจริง  ข้อความ error คัดจากการรันจริงแล้วย่อให้สั้นลง */
(() => {
const {host, oops, browserError, diff, code, madeUp} = window.SHOP;
const why = 'Connection to db01:3306 refused';
const css = '<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:18px 24px;font:16px/1.5 sans-serif;background:#fff;color:#222}pre{margin:10px 0 0;font:14px/1.6 monospace;white-space:pre-wrap}h1{font-size:23px;margin:0 0 6px}mark{background:#c5371b;color:#fff;border-radius:3px;padding:0 3px}.t{display:inline-block;border:1px solid #ccc;border-radius:5px;padding:2px 8px;margin-right:6px;font-size:14px}.c{min-height:78vh;display:grid;place-content:center;font-size:22px;color:#667}</style>';
const leak = {
  next: f => `${css}<span class="t">Runtime Error</span><span class="t">Server</span><span class="t">Next.js 16.5.3 Turbopack</span><h1 style="margin-top:12px">Connection to <mark>db01:3306</mark> refused</h1><pre><mark>app/${f === 'Cart' ? 'cart' : 'orders/[id]'}/page.js (24:9)</mark>\n  22 | export default async function Page({ params }) {\n  23 |   const { id } = await params;\n> 24 |   const db = await connect(process.env.DB_URL);\n     |         ^\n\nCall Stack  6</pre>`,
  fastapi: f => `${css}<h1>500 Server Error</h1><p>RuntimeError: Connection to <mark>db01:3306</mark> refused</p><pre>Traceback\n<mark>File /srv/shop/routers/${f.toLowerCase()}.py, line 24, in show</mark>\n22.  @router.get('/${f.toLowerCase()}s/{id}')\n23.  def show(id: int):\n24.      db = connect(settings.database_url)\n\nFile /srv/shop/.venv/lib/python3.13/site-packages/starlette/routing.py</pre>`,
  laravel: f => `${css}<span class="t">LARAVEL 13.50.0</span><span class="t">PHP 8.3.6</span><h1 style="margin-top:12px">RuntimeException</h1><p>Connection to <mark>db01:3306</mark> refused</p><pre><mark>app/Http/Controllers/${f}Controller.php:24</mark>\n22  public function show($id)\n23  {\n24      $db = new PDO(config('database.shop'));\n\nvendor/laravel/framework/src/Illuminate/Routing/Router.php:822</pre>`,
  express: f => `${css}<pre>Error: Connection to <mark>db01:3306</mark> refused\n    at <mark>/srv/shop/routes/${f.toLowerCase()}.js:24:9</mark>\n    at Layer.handleRequest (/srv/shop/node_modules/router/lib/layer.js:169:33)\n    at next (/srv/shop/node_modules/router/lib/route.js:163:13)\n    at Route.dispatch (/srv/shop/node_modules/router/lib/route.js:123:3)</pre>`,
  spring: f => `${css}<h1>Whitelabel Error Page</h1><p>There was an unexpected error (type=Internal Server Error, status=500).</p><pre>java.lang.IllegalStateException: Connection to <mark>db01:3306</mark> refused\n\tat <mark>com.example.shop.${f}Controller.show(${f}Controller.java:34)</mark>\n\tat java.base/java.lang.reflect.Method.invoke(Method.java:580)\n\tat org.springframework.web.method.support.InvocableHandlerMethod.doInvoke(InvocableHandlerMethod.java:241)</pre>`,
  aspnet: f => `${css}<h1>An unhandled exception occurred while processing the request.</h1><p>InvalidOperationException: Connection to <mark>db01:3306</mark> refused</p><pre><mark>${f}Controller.Show(int id) in /src/shop/Controllers/${f}Controller.cs, line 24</mark>\nMicrosoft.AspNetCore.Routing.EndpointMiddleware.Invoke(HttpContext httpContext)</pre>`};
const plain = {
  next: `${css}<div class="c"><b>This page couldn’t load</b><p>A server error occurred. Reload to try again.</p></div>`, fastapi: `${css}<pre>Internal Server Error</pre>`,
  laravel: `${css}<div class="c">500 | Server Error</div>`, express: `${css}<pre>Internal Server Error</pre>`,
  spring: `${css}<h1>Whitelabel Error Page</h1><p>There was an unexpected error (type=Internal Server Error, status=500).</p>`,
  aspnet: browserError('This page isn’t working', `<b>${host}</b> is currently unable to handle this request.`, 'HTTP ERROR 500')};
const off = {
  next: [diff('shop.service')`
[Service]
-ExecStart=/usr/bin/npx next dev
+ExecStart=/usr/bin/npx next start`],
  fastapi: [diff('main.py')`
-app = FastAPI(debug=True)
+app = FastAPI()`],
  laravel: [diff('.env')`
-APP_ENV=local
+APP_ENV=production
-APP_DEBUG=true
+APP_DEBUG=false`],
  express: [diff('shop.service')`
[Service]
+Environment=NODE_ENV=production
ExecStart=/usr/bin/node /srv/shop/app.js`],
  spring: [diff('application.properties')`
-spring.web.error.include-stacktrace=always
+spring.web.error.include-stacktrace=never
-spring.web.error.include-message=always
+spring.web.error.include-message=never`],
  aspnet: [diff('shop.service')`
[Service]
-Environment=ASPNETCORE_ENVIRONMENT=Development
+Environment=ASPNETCORE_ENVIRONMENT=Production
ExecStart=/usr/bin/dotnet /srv/shop/shop.dll`]};
const html = `<!doctype html>
<html lang="th">
<meta charset="utf-8">
<title>ระบบขัดข้องชั่วคราว</title>
<h1>ระบบขัดข้องชั่วคราว</h1>
<p>ลองใหม่อีกครั้งในอีกสักครู่</p>
<a href="/">กลับหน้าแรก</a>
</html>
`;
const own = {
  next: [diff('app/error.js')`
+'use client';
+export default function Error() {
+  return <main>
+    <h1>ระบบขัดข้องชั่วคราว</h1>
+    <p>ลองใหม่อีกครั้งในอีกสักครู่</p>
+    <a href="/">กลับหน้าแรก</a>
+  </main>;
+}`],
  fastapi: [diff('main.py')`
+@app.exception_handler(Exception)
+def failed(request, exc):
+    return FileResponse('templates/500.html', status_code=500)`, {name: 'templates/500.html', text: html}],
  laravel: [{name: 'resources/views/errors/500.blade.php', text: html}],
  express: [diff('app.js')`
// วางไว้หลัง route ทั้งหมด
+app.use((err, req, res, next) => {
+  console.error(err);
+  res.status(500).sendFile('/srv/shop/views/500.html');
+});`, {name: 'views/500.html', text: html}],
  spring: [{name: 'src/main/resources/static/error/500.html', text: html}],
  aspnet: [diff('Program.cs')`
var app = builder.Build();
+if (!app.Environment.IsDevelopment())
+    app.UseExceptionHandler("/error");
+app.MapGet("/error", () => Results.Content(
+    File.ReadAllText("500.html"), "text/html", null, 500));`, {name: '500.html', text: html}]};
const one = {
  next: [diff('app/orders/[id]/page.js')`
export default async function Page({ params }) {
  const { id } = await params;
+  try {
    order = await findOrder(id);
+  } catch (err) {
+    console.error(err);
+    return <Oops />;
+  }`],
  fastapi: [diff('routers/order.py')`
@router.get('/orders/{id}')
def show(id: int):
+    try:
        return find_order(id)
+    except Exception:
+        logger.exception('order')
+        return FileResponse('templates/500.html', status_code=500)`],
  laravel: [diff('OrderController.php')`
public function show($id)
{
+    try {
        $db = new PDO(config('database.shop'));
+    } catch (\Throwable $e) {
+        report($e);
+        return response()->view('errors.500', [], 500);
+    }`],
  express: [diff('routes/order.js')`
router.get('/orders/:id', async (req, res) => {
+  try {
    res.json(await findOrder(req.params.id));
+  } catch (err) {
+    console.error(err);
+    res.status(500).sendFile('/srv/shop/views/500.html');
+  }
});`],
  spring: [diff('OrderController.java')`
@GetMapping("/orders/{id}")
public String show(@PathVariable Integer id, Model model) {
+    try {
        model.addAttribute("order", orders.find(id));
        return "order";
+    } catch (RuntimeException e) {
+        log.error("order", e);
+        return "sorry";
+    }
}`],
  aspnet: [diff('OrderController.cs')`
public IActionResult Show(int id)
{
+    try
+    {
        return View(orders.Find(id));
+    }
+    catch (Exception e)
+    {
+        log.LogError(e, "order");
+        return View("Sorry");
+    }
}`]};
const check = {
  next: ['ดูคำสั่งที่ service ใช้อยู่จริง ต้องเป็น next start', 'systemctl show shop -p ExecStart'],
  fastapi: ['ค้นว่ายังเปิด debug หรือใช้โหมดพัฒนาอยู่ไหม', 'grep -rnE "debug=True|fastapi dev|--reload" .'],
  laravel: ['ดูค่าที่ใช้อยู่จริง ต้องขึ้นว่า Debug Mode: OFF', 'php artisan about --only=environment'],
  express: ['ดูค่าที่ service ใช้อยู่จริง', 'systemctl show shop -p Environment'],
  spring: ['หาค่าที่เปิดรายละเอียดไว้ให้ครบทุก profile', 'grep -rnE "error\\.include|devtools" src/main/resources pom.xml'],
  aspnet: ['ดูค่าที่ service ใช้อยู่จริง', 'systemctl show shop -p Environment']};
const trap = {
  next: ['<code>next dev</code> บนเครื่องจริง', 'นอกจากบอกรายละเอียดแล้วยังช้ากว่ามาก ต้อง <code>next build</code> ก่อน แล้วรันด้วย <code>next start</code>'],
  fastapi: ['<code>fastapi dev</code> กับ <code>fastapi run</code>', 'บนเครื่องจริงใช้ <code>fastapi run</code> เท่านั้น และอย่าตั้ง <code>debug=True</code> ไว้ในโค้ด'],
  laravel: ['แก้ .env แล้วไม่เปลี่ยน', 'Laravel ใช้ค่าจาก cache ต้องสั่ง <code>php artisan config:cache</code> ใหม่ทุกครั้งที่แก้'],
  express: ['ตั้งใน terminal แล้วหาย', '<code>NODE_ENV</code> ต้องตั้งที่ service หรือตัวที่รันแอป ไม่ใช่ใน terminal ของเรา'],
  spring: ['Spring Boot รุ่นก่อน 4', 'ใช้ชื่อ <code>server.error.include-stacktrace</code> และต้องไม่มี <code>spring-boot-devtools</code> ในไฟล์ที่เอาขึ้นเครื่องจริง'],
  aspnet: ['ตั้งค่าไว้สองที่', 'IIS และ container ตั้ง <code>ASPNETCORE_ENVIRONMENT</code> เองได้ ต้องดูให้ครบ']};

(window.TOPICS ??= {})['debug-mode'] = Object.assign(P => {
  const respond = (opt, path) => {
    const url = host + path, f = path === '/cart' ? 'Cart' : 'Order';
    if (opt === 'own' || (opt === 'one' && f === 'Order')) return {url, body: oops, line: 'ระบบขัดข้องชั่วคราว'};
    if (opt === 'off') return {url, body: plain[P.id], line: P.id === 'aspnet' ? '(ไม่มีเนื้อหา)' : P.id === 'next' ? 'This page couldn’t load' : 'Internal Server Error'};
    return {url, body: leak[P.id](f), leak: true, line: `${why}\n${{next: `app/${f === 'Cart' ? 'cart' : 'orders/[id]'}/page.js (24:9)`, fastapi: `/srv/shop/routers/${f.toLowerCase()}.py, line 24`, laravel: `app/Http/Controllers/${f}Controller.php:24`, express: `/srv/shop/routes/${f.toLowerCase()}.js:24:9`, spring: `com.example.shop.${f}Controller.show(${f}Controller.java:34)`, aspnet: `/src/shop/Controllers/${f}Controller.cs, line 24`}[P.id]}`};
  };
  return {
  title: 'เปิด debug mode บนเครื่องจริง',
  foot: madeUp + P.tested,
  todo: [check[P.id], P.apply, ['ทำให้เกิด error เองในเครื่องทดสอบที่ตั้งค่าเหมือนเครื่องจริง ต้องไม่เห็นชื่อไฟล์หรือชื่อฐานข้อมูล'], ['ดูว่า error ยังถูกบันทึกใน log ให้ทีมเราอ่านได้']],
  notes: [trap[P.id],
    ['ปิดแล้วหา error ไม่เจอ', 'ส่ง error ไปที่ log หรือระบบแจ้งเตือน แล้วให้หน้าเว็บโชว์แค่รหัสอ้างอิงที่เอาไปค้นใน log ได้'],
    ['รหัสผ่านที่เคยโชว์', 'หน้า debug บางแบบโชว์ค่า environment ด้วย ถ้าเคยเปิดทิ้งไว้ ให้เปลี่ยนรหัสผ่านและ key ใหม่']],
  paths: [{path: '/orders/1001', label: 'หน้าคำสั่งซื้อตอนฐานข้อมูลล่ม'}, {path: '/cart', label: 'หน้าตะกร้าตอนฐานข้อมูลล่ม'}],
  before: {text: 'พอระบบ error ใครก็เห็นชื่อเครื่องฐานข้อมูลและโค้ดข้างใน',
    see: {'/orders/1001': ['bad', 'บอกชื่อฐานข้อมูลและไฟล์'], '/cart': ['bad', 'บอกชื่อฐานข้อมูลและไฟล์']}},
  options: [
    {id: 'own', best: true, title: 'ปิด debug และทำหน้า error เอง', note: 'ลูกค้ารู้ว่าต้องทำอะไรต่อ ส่วนรายละเอียดไปอยู่ใน log',
     result: 'ลูกค้าเห็นหน้าของเรา ส่วนรายละเอียดอยู่ใน log เท่านั้น',
     see: {'/orders/1001': ['ok', 'เป็นหน้าของเราเอง'], '/cart': ['ok', 'เป็นหน้าของเราเอง']}, files: [...off[P.id], ...own[P.id]]},
    {id: 'off', title: 'ปิด debug อย่างเดียว', note: 'ใช้หน้า error ที่ติดมากับ framework',
     result: 'ไม่บอกอะไรแล้ว แต่ลูกค้าเจอหน้าเปล่าที่ไม่รู้จะทำอะไรต่อ',
     see: {'/orders/1001': ['ok', 'ไม่บอกรายละเอียดแล้ว'], '/cart': ['ok', 'ไม่บอกรายละเอียดแล้ว']}, files: off[P.id]},
    {id: 'one', title: 'ดัก error เฉพาะหน้าที่เจอ', note: 'แก้ในโค้ดของหน้าคำสั่งซื้อ debug ยังเปิดอยู่',
     result: 'หน้าที่แก้ไม่หลุดแล้ว แต่หน้าอื่นที่ error ยังบอกทุกอย่าง',
     see: {'/orders/1001': ['ok', 'เป็นหน้าของเราเอง'], '/cart': ['bad', 'หน้านี้ไม่ได้ดักไว้']}, files: one[P.id]}],
  respond,
  checks: get => ['/orders/1001', '/cart'].map(p => ({name: p + ' ไม่บอกรายละเอียด', ok: !get(p).leak})),
  compare: {title: 'สิ่งที่คนนอกได้ตอนระบบ error', text: id => ['/orders/1001', '/cart'].map(p => `$ curl -s -i https://${host}${p}\nHTTP/1.1 500 Internal Server Error\n${respond(id, p).line}`).join('\n\n')},
  leaks: /db01:3306|\S*(?:Controller\.|routes\/|routers\/|\/page\.js)\S*(?: line \d+| \(\d+:\d+\))?/g
  };
}, {systems: code});
})();
