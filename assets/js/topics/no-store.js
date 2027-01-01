/* หัวข้อ: หน้าส่วนตัวค้างใน cache  ค่า Cache-Control คัดจากการรันโค้ดชุดเดียวกัน */
(() => {
const {host, page, diff, code, topic} = window.SHOP;
const ways = {
  nostore: {
    next: [diff('next.config.js')`
async headers() {
  return [{
-    source: '/:path*',
-    headers: [{ key: 'Cache-Control', value: 'public, max-age=600' }],
+    source: '/account/:path*',
+    headers: [{ key: 'Cache-Control', value: 'no-store' }],
  }];
}`],
    fastapi: [diff('main.py')`
-@app.middleware('http')
-async def cache(request, call_next):
-    response = await call_next(request)
-    response.headers['Cache-Control'] = 'public, max-age=600'
-    return response`, diff('routers/account.py')`
+def no_store(response: Response):
+    response.headers['Cache-Control'] = 'no-store'
-router = APIRouter()
+router = APIRouter(dependencies=[Depends(no_store)])`],
    laravel: [diff('routes/web.php')`
-Route::middleware(['auth', 'cache.headers:public;max_age=600'])->group(function () {
+Route::middleware(['auth', 'cache.headers:no_store;private'])->group(function () {
    Route::get('/account', AccountController::class);
});`], express: [diff('app.js')`
-app.use((req, res, next) => { res.set('Cache-Control', 'public, max-age=600'); next(); });
+app.use('/account', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });`],
    spring: [diff('AccountController.java')`
@GetMapping("/account")
ResponseEntity<Account> account() {
    return ResponseEntity.ok()
-        .cacheControl(CacheControl.maxAge(10, TimeUnit.MINUTES).cachePublic())
        .body(accounts.current());
}   // ถ้าไม่ตั้งเอง Spring Security จะใส่ no-store ให้`],
    aspnet: [diff('Program.cs')`
app.MapGet("/account", (HttpResponse response) => {
-    response.Headers.CacheControl = "public, max-age=600";
+    response.Headers.CacheControl = "no-store";`]},
  priv: {
    next: [diff('next.config.js')`
-value: 'public, max-age=600'
+value: 'private, max-age=600'`],
    fastapi: [diff('main.py')`
-response.headers['Cache-Control'] = 'public, max-age=600'
+response.headers['Cache-Control'] = 'private, max-age=600'`],
    laravel: [diff('routes/web.php')`
-'cache.headers:public;max_age=600'
+'cache.headers:private;max_age=600'`], express: [diff('app.js')`
-res.set('Cache-Control', 'public, max-age=600');
+res.set('Cache-Control', 'private, max-age=600');`], spring: [diff('AccountController.java')`
-.cacheControl(CacheControl.maxAge(10, TimeUnit.MINUTES).cachePublic())
+.cacheControl(CacheControl.maxAge(10, TimeUnit.MINUTES).cachePrivate())`], aspnet: [diff('Program.cs')`
-response.Headers.CacheControl = "public, max-age=600";
+response.Headers.CacheControl = "private, max-age=600";`]}};
const header = {next: ['public, max-age=600', 'no-store', 'private, max-age=600'], fastapi: ['public, max-age=600', 'no-store', 'private, max-age=600'], laravel: ['max-age=600, public', 'no-store, private', 'max-age=600, private'], express: ['public, max-age=600', 'no-store', 'private, max-age=600'], spring: ['max-age=600, public', 'no-cache, no-store, max-age=0, must-revalidate', 'max-age=600, private'], aspnet: ['public, max-age=600', 'no-store', 'private, max-age=600']};
const trap = {
  next: ['หน้าที่ไม่ได้ตั้งอะไรเลย', 'หน้าที่อ่าน cookie ได้ <code>no-store</code> จาก Next.js อยู่แล้ว ปัญหามักเกิดจากกฎใน <code>next.config.js</code> ที่เขียนทับทั้งเว็บ'],
  fastapi: ['หน้าที่ไม่ได้ตั้งอะไรเลย', 'FastAPI ไม่ส่ง Cache-Control ให้ เบราว์เซอร์และ CDN เลือกเองว่าจะเก็บไหม หน้าส่วนตัวจึงควรตั้งให้ชัด'],
  laravel: ['หน้าที่ไม่ได้ตั้งอะไรเลย', 'Laravel ส่ง <code>no-cache, private</code> ให้ ซึ่ง CDN ไม่เก็บ แต่ปุ่ม Back ในบางเบราว์เซอร์ยังเห็นหน้าเดิม'],
  express: ['หน้าที่ไม่ได้ตั้งอะไรเลย', 'Express ส่งแค่ ETag เบราว์เซอร์และ CDN เลือกเองว่าจะเก็บไหม หน้าส่วนตัวจึงควรตั้งให้ชัด'],
  spring: ['มีคนปิดค่าที่ให้มา', 'ค้นหา <code>cacheControl(c -> c.disable())</code> ใน SecurityConfig ถ้ามี ให้เอาออก'],
  aspnet: ['<code>[ResponseCache]</code> ที่ใส่ทั้ง controller', 'หน้าส่วนตัวใน controller เดียวกันจะโดนไปด้วย']};
topic('no-store', code, P => ({
  title: 'หน้าส่วนตัวค้างใน cache',
  todo: [['แยกว่าหน้าไหนเหมือนกันทุกคน และหน้าไหนมีข้อมูลของลูกค้า'], P.apply, ['login แล้วดู Cache-Control ของหน้าบัญชี ต้องมี no-store'], ['ล้าง cache ใน CDN หนึ่งครั้ง ของเก่าจะได้ไม่ค้างอยู่']],
  notes: [trap[P.id], ['ใส่ no-store ทั้งเว็บ', 'เว็บจะช้าโดยไม่จำเป็น ใส่เฉพาะหน้าที่มีข้อมูลของลูกค้า ส่วนรูปและ CSS ให้ cache ตามเดิม'], ['CDN ที่ตั้งให้เก็บทุกอย่าง', 'กฎแบบ cache everything อาจไม่สนใจ header ของเรา ต้องยกเว้นหน้าส่วนตัวที่ CDN ด้วย']],
  paths: [{path: '/back', label: 'คนถัดไปที่เครื่องสาธารณะกดปุ่ม Back', check: 'กด Back แล้วไม่เห็นข้อมูลเดิม'}, {path: '/cdn', label: 'ปิติเปิดหน้าเดียวกันผ่าน CDN', check: 'CDN ไม่เก็บหน้าส่วนตัว'}],
  before: {text: 'ตั้ง cache ให้ทั้งเว็บเพื่อความเร็ว หน้าที่มีข้อมูลของลูกค้าจึงถูกเก็บไปด้วย', see: [['bad', 'เห็นข้อมูลของมานี'], ['bad', 'ได้หน้าของมานี']]},
  options: [
    {id: 'nostore', best: true, title: 'ใส่ no-store ในหน้าส่วนตัว', note: 'บอกทุกฝ่ายว่าห้ามเก็บหน้านี้', result: 'ทั้งเบราว์เซอร์และ CDN ขอหน้าใหม่จาก server ทุกครั้ง', see: [['ok', 'ต้อง login ใหม่'], ['ok', 'ได้หน้าของตัวเอง']], files: ways.nostore[P.id]},
    {id: 'private', title: 'เปลี่ยน public เป็น private', note: 'ห้าม CDN เก็บ แต่เบราว์เซอร์เก็บได้', result: 'ไม่ปนกันข้ามคนแล้ว แต่เครื่องที่ใช้ร่วมกันยังเห็น', see: [['bad', 'เห็นข้อมูลของมานี'], ['ok', 'ได้หน้าของตัวเอง']], files: ways.priv[P.id]},
    {id: 'script', useless: true, title: 'ปิดปุ่ม Back ด้วย JavaScript', note: 'ดันหน้ากลับมาเมื่อกด Back', result: 'หน้าเดิมยังอยู่ใน cache และ CDN ก็ไม่ได้รัน script ของเรา', see: [['bad', 'พิมพ์ที่อยู่เองก็ยังเห็น'], ['bad', 'ได้หน้าของมานี']], files: [diff('public/account.js')`
+history.pushState(null, '', location.href);
+onpopstate = () => history.pushState(null, '', location.href);`]}],
  respond(opt, path) {
    const url = host + '/account', i = opt === 'nostore' ? 1 : opt === 'private' ? 2 : 0, h = 'Cache-Control: ' + header[P.id][i];
    const who = (name, pts, leak) => page(`<h1>บัญชีของ${name}</h1><div class="card"><b>อีเมล</b> ${leak ? '<mark>' : ''}${name === 'มานี' ? 'manee' : 'piti'}@example.com${leak ? '</mark>' : ''}<br><b>คะแนน</b> ${pts}</div>`, name);
    if (path === '/back') return i === 1 ? {url, body: page('<h1>เข้าสู่ระบบ</h1><label>อีเมล<i></i></label><label>รหัสผ่าน<i></i></label>'), line: h} : {url, bad: true, body: who('มานี', '1,250', true), line: h};
    return i ? {url, body: who('ปิติ', '80'), line: 'ปิติได้: หน้าของปิติ (X-Cache: MISS)'} : {url, bad: true, body: who('มานี', '1,250', true), line: 'ปิติได้: หน้าของมานี (X-Cache: HIT)'};
  },
  leaks: /หน้าของมานี \(X-Cache: HIT\)/g}));
})();
