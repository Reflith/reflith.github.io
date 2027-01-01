/* หัวข้อ: เปิดเอกสาร API ให้คนนอกอ่าน  สถานะของแต่ละหน้าคัดจากการรันจริง */
(() => {
const {host, notFound, diff, code, madeUp} = window.SHOP;
const at = {next: ['/docs', '/api/openapi.json'], fastapi: ['/docs', '/openapi.json'], laravel: ['/api/documentation', '/docs'], express: ['/api-docs/', '/api-docs.json'], spring: ['/swagger-ui/index.html', '/v3/api-docs'], aspnet: ['/swagger/index.html', '/swagger/v1/swagger.json']};
const calls = [['GET', '/api/products', '#2f7dbd'], ['GET', '/api/orders/{id}', '#2f7dbd'], ['POST', '/api/staff', '#2f8f5b'], ['DELETE', '/api/admin/users/{id}', '#c0392b']];
const ui = `<!doctype html><meta charset="utf-8"><style>body{margin:0;font:17px/1.4 sans-serif;color:#2b3340;background:#fff}header{background:#1b1b1b;color:#85ea2d;font-weight:bold;padding:10px 24px}main{padding:14px 24px}h1{font-size:26px;margin:0 0 12px}div{display:flex;align-items:center;gap:12px;margin-bottom:8px;padding:5px;border:1px solid #cfd6de;border-radius:5px;font-family:monospace}b{width:88px;padding:5px 0;border-radius:4px;color:#fff;text-align:center;font:bold 14px sans-serif}</style>
<header>Swagger</header><main><h1>Shop API</h1>${calls.map(c => `<div><b style="background:${c[2]}">${c[0]}</b>${c[1]}</div>`).join('')}</main>`;
const json = '{\n  "openapi": "3.0.1",\n  "info": { "title": "Shop API" },\n  "paths": {\n' + calls.map(c => `    "${c[1]}": { "${c[0].toLowerCase()}": ... }`).join(',\n') + '\n  }\n}';
const off = {
  next: [diff('app/docs/page.js')`
export default function Docs() {
+  if (process.env.NODE_ENV === 'production') notFound();
  return <SwaggerUI url="/api/openapi.json" />;
}`, diff('app/api/openapi.json/route.js')`
export async function GET() {
+  if (process.env.NODE_ENV === 'production') notFound();
  return Response.json(spec);
}`],
  fastapi: [diff('main.py')`
-app = FastAPI()
+docs = os.environ.get('APP_ENV') != 'production'
+# ไม่มี openapi_url แล้ว /docs กับ /redoc จะปิดตามไปด้วย
+app = FastAPI(openapi_url='/openapi.json' if docs else None)`],
  laravel: [diff('composer.json')`
"require": {
-    "darkaonline/l5-swagger": "^12.0",
    "laravel/framework": "^13.0"
},
"require-dev": {
+    "darkaonline/l5-swagger": "^12.0"
}`],
  express: [diff('app.js')`
-app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(spec));
-app.get('/api-docs.json', (req, res) => res.json(spec));
+if (process.env.NODE_ENV !== 'production') {
+  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(spec));
+  app.get('/api-docs.json', (req, res) => res.json(spec));
+}`],
  spring: [diff('application-prod.properties')`
+springdoc.api-docs.enabled=false
+springdoc.swagger-ui.enabled=false`],
  aspnet: [diff('Program.cs')`
-app.UseSwagger();
-app.UseSwaggerUI();
+if (app.Environment.IsDevelopment())
+{
+    app.UseSwagger();
+    app.UseSwaggerUI();
+}`]};
const login = {
  next: [diff('proxy.js')`
+export async function proxy() {
+  const me = await currentUser();
+  if (me?.role !== 'admin') return new Response(null, { status: 401 });
+}
+export const config = { matcher: ['/docs', '/api/openapi.json'] };`],
  fastapi: [diff('main.py')`
-app = FastAPI()
+app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
+@app.get('/openapi.json', include_in_schema=False, dependencies=[Depends(require_admin)])
+def openapi(): return app.openapi()
+@app.get('/docs', include_in_schema=False, dependencies=[Depends(require_admin)])
+def docs(): return get_swagger_ui_html(openapi_url='/openapi.json', title='Shop API')`],
  laravel: [diff('config/l5-swagger.php')`
'middleware' => [
-    'api' => [],
+    'api' => ['web', 'auth', 'can:view-docs'],
-    'docs' => [],
+    'docs' => ['web', 'auth', 'can:view-docs'],
],`],
  express: [diff('app.js')`
-app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(spec));
-app.get('/api-docs.json', (req, res) => res.json(spec));
+app.use('/api-docs', requireAdmin, swaggerUi.serve, swaggerUi.setup(spec));
+app.get('/api-docs.json', requireAdmin, (req, res) => res.json(spec));`],
  spring: [diff('SecurityConfig.java')`
http.authorizeHttpRequests(auth -> auth
+    .requestMatchers("/swagger-ui/**", "/v3/api-docs/**").hasRole("ADMIN")
    .anyRequest().permitAll());`],
  aspnet: [diff('Program.cs')`
app.UseAuthentication();
app.UseAuthorization();
+app.UseWhen(c => c.Request.Path.StartsWithSegments("/swagger"), docs =>
+    docs.Use(async (c, next) =>
+    {
+        if (c.User.IsInRole("admin")) await next(c);
+        else c.Response.StatusCode = 401;
+    }));
app.UseSwagger();
app.UseSwaggerUI();`]};
const hide = {
  next: [diff('app/docs/page.js')`
-export default function Docs() {
-  return <SwaggerUI url="/api/openapi.json" />;
-}`],
  fastapi: [diff('main.py')`
-app = FastAPI()
+app = FastAPI(docs_url=None, redoc_url=None)`],
  laravel: [diff('nginx: shop.conf')`
+location = /api/documentation { return 404; }`],
  express: [diff('app.js')`
-app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(spec));
app.get('/api-docs.json', (req, res) => res.json(spec));`],
  spring: [diff('application-prod.properties')`
+springdoc.swagger-ui.enabled=false`],
  aspnet: [diff('Program.cs')`
app.UseSwagger();
-app.UseSwaggerUI();`]};
const trap = {
  next: ['ปิดเมนูแล้ว แต่ไฟล์ยังอยู่', 'ไฟล์ในโฟลเดอร์ <code>public</code> เปิดได้เสมอ ถ้าวาง openapi.json ไว้ที่นั่น ต้องย้ายออก'],
  fastapi: ['เปิดมาให้ตั้งแต่ต้น', 'FastAPI เปิด <code>/docs</code>, <code>/redoc</code> และ <code>/openapi.json</code> ให้เองโดยไม่ต้องตั้งอะไร จึงมักลืมปิด'],
  laravel: ['ยังเปิดได้หลังแก้', 'ต้องติดตั้งด้วย <code>composer install --no-dev</code> บนเครื่องจริง ไม่อย่างนั้นแพ็กเกจจะตามมาด้วย'],
  express: ['ยังเปิดได้หลังแก้', 'ต้องตั้ง <code>NODE_ENV=production</code> ที่ตัวรันแอปบนเครื่องจริงด้วย'],
  spring: ['หน้าของ Actuator', '<code>/actuator</code> เป็นคนละตัวกับ Swagger ให้เปิดไว้แค่ <code>health</code>'],
  aspnet: ['ป้องกันแค่ JSON ไม่พอ', '<code>MapSwagger().RequireAuthorization()</code> กันแค่ไฟล์ JSON หน้า Swagger ยังเปิดได้ จึงต้องกันทั้ง <code>/swagger</code>']};
const apply = {laravel: ['ติดตั้งใหม่โดยไม่เอาแพ็กเกจสำหรับพัฒนา', 'composer install --no-dev && php artisan optimize']};

(window.TOPICS ??= {})['api-docs'] = Object.assign(P => {
  const [page, file] = at[P.id];
  const respond = (opt, path) => {
    const isPage = path === '/ui', url = host + (isPage ? page : file);
    if (opt === 'off' || (opt === 'hide' && isPage)) return isPage ? {url, body: notFound, code: '404 Not Found'} : {url, text: 'HTTP/1.1 404 Not Found', code: '404 Not Found'};
    if (opt === 'login') return isPage ? {url, body: window.SHOP.page('<h1>เข้าสู่ระบบก่อน</h1><p>หน้านี้สำหรับทีมพัฒนาเท่านั้น</p><label>อีเมล<i></i></label><span class="b">เข้าสู่ระบบ</span>'), code: '401 Unauthorized'} : {url, text: 'HTTP/1.1 401 Unauthorized', code: '401 Unauthorized'};
    return {url, [isPage ? 'body' : 'text']: isPage ? ui : json, open: true, code: '200 OK'};
  };
  return {
  title: 'เปิดเอกสาร API ให้คนนอกอ่าน',
  foot: madeUp + P.tested,
  todo: [apply[P.id] || P.apply,
    ['เปิดทั้งหน้าเอกสารและไฟล์ JSON จากเครื่องที่ไม่ได้ login ต้องไม่ได้ 200', `curl -s -o /dev/null -w "%{http_code}\\n" https://your-domain.example${file}`],
    ['ไล่ดูว่า API ทุกตัวในเอกสารเช็กสิทธิ์เองครบ โดยเฉพาะตัวที่ขึ้นต้นด้วย admin']],
  notes: [['ซ่อนเอกสารไม่ได้ทำให้ API ปลอดภัย', 'คนโจมตียังเดาหรือดักดูชื่อ API จากหน้าเว็บได้ API ทุกตัวต้องเช็กสิทธิ์เอง'], trap[P.id],
    ['ลูกค้าต้องใช้เอกสาร', 'ทำเอกสารแยกสำหรับคนนอก ใส่เฉพาะ API ที่ตั้งใจเปิด ไม่รวม API ของแอดมิน']],
  paths: [{path: '/ui', label: 'เปิดหน้าเอกสาร'}, {path: '/json', label: 'เปิดไฟล์ JSON ของเอกสาร'}],
  before: {text: 'คนนอกได้รายชื่อ API ทั้งหมด รวมถึงของแอดมิน',
    see: {'/ui': ['bad', 'เห็น API ทุกตัว'], '/json': ['bad', 'โปรแกรมสแกนเอาไปยิงต่อได้เลย']}},
  options: [
    {id: 'off', best: true, title: 'ปิดบนเครื่องจริง', note: 'เปิดไว้เฉพาะเครื่องพัฒนา',
     result: 'เครื่องจริงไม่มีเอกสารให้อ่านแล้ว ทีมเปิดดูในเครื่องพัฒนาได้เหมือนเดิม',
     see: {'/ui': ['ok', 'ไม่มีหน้านี้แล้ว'], '/json': ['ok', 'ไม่มีไฟล์นี้แล้ว']}, files: off[P.id], ...(P.id === 'laravel' ? {run: [['composer install --no-dev'], ['php artisan optimize', 'Caching framework bootstrap, configuration, and metadata.']]} : {})},
    {id: 'login', title: 'ให้เข้าได้เฉพาะแอดมิน', note: 'เหมาะกับทีมที่ต้องใช้เอกสารบนเครื่องจริง',
     result: 'คนที่ไม่ใช่แอดมินเปิดไม่ได้ ทั้งหน้าเอกสารและไฟล์ JSON',
     see: {'/ui': ['ok', 'ต้อง login ก่อน'], '/json': ['ok', 'ต้อง login ก่อน']}, files: login[P.id]},
    {id: 'hide', title: 'ปิดแค่หน้าเอกสาร', note: 'เอาหน้าที่กดเล่นได้ออกอย่างเดียว',
     result: 'หน้าเอกสารหายไปแล้ว แต่ไฟล์ JSON ยังบอกทุกอย่าง',
     see: {'/ui': ['ok', 'ไม่มีหน้านี้แล้ว'], '/json': ['bad', 'ยังเห็น API ทุกตัว']}, files: hide[P.id], ...(P.id === 'laravel' ? {run: window.SHOP.systems[0].run} : {})}],
  respond,
  checks: get => [{name: 'หน้าเอกสารไม่เปิดให้คนนอก', ok: !get('/ui').open}, {name: 'ไฟล์ JSON ไม่เปิดให้คนนอก', ok: !get('/json').open}],
  compare: {title: 'สิ่งที่คนนอกได้จาก curl', text: id => ['/ui', '/json'].map(p => `$ curl -sI https://${respond(id, p).url}\nHTTP/1.1 ${respond(id, p).code}`).join('\n\n')},
  leaks: /"\/api\/[^"]*"|200 OK/g
  };
}, {systems: code});
})();
