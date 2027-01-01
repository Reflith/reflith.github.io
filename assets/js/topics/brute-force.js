/* หัวข้อ: เดารหัสผ่านได้ไม่จำกัด  รหัสที่ตอบคัดจากการรันโค้ดชุดเดียวกัน */
(() => {
const {host, page, diff, code, topic} = window.SHOP;
const ways = {
  limit: {
    next: [diff('app/login/route.js')`
+import { RateLimiterRedis } from 'rate-limiter-flexible';
+const limiter = new RateLimiterRedis({ storeClient: redis, useRedisPackage: true, points: 5, duration: 60 });
export async function POST(request) {
  const form = await request.formData();
+  const key = \`\${form.get('email')}|\${request.headers.get('x-real-ip')}\`;
+  try { await limiter.consume(key); }
+  catch { return new Response(null, { status: 429 }); }`],
    fastapi: [diff('routers/login.py')`
+from limits import parse
+from limits.strategies import FixedWindowRateLimiter
+limiter = FixedWindowRateLimiter(storage)   # เก็บใน Redis
+FIVE = parse('5/minute')
@router.post('/login')
def login(request: Request, email: Annotated[str, Form()], password: Annotated[str, Form()]):
+    if not limiter.hit(FIVE, email, request.client.host):
+        raise HTTPException(429)`],
    laravel: [diff('AppServiceProvider.php')`
public function boot(): void
{
+    RateLimiter::for('login', fn (Request $request) =>
+        Limit::perMinute(5)->by($request->input('email').'|'.$request->ip()));
}`, diff('routes/web.php')`
-Route::post('/login', LoginController::class);
+Route::post('/login', LoginController::class)->middleware('throttle:login');`],
    express: [diff('routes/login.js')`
+import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
+const loginLimit = rateLimit({
+  windowMs: 60_000, limit: 5,
+  keyGenerator: req => \`\${req.body.email}|\${ipKeyGenerator(req.ip)}\`,
+});
-app.post('/login', login);
+app.post('/login', loginLimit, login);`],
    spring: [diff('LoginController.java')`
+private final Cache<String, AtomicInteger> tries = Caffeine.newBuilder()
+    .expireAfterWrite(Duration.ofMinutes(1)).build();

@PostMapping("/login")
ResponseEntity<?> login(@RequestParam String email, HttpServletRequest request) {
+    var key = email + "|" + request.getRemoteAddr();
+    if (tries.get(key, k -> new AtomicInteger()).incrementAndGet() > 5)
+        return ResponseEntity.status(429).build();`],
    aspnet: [diff('Program.cs')`
+builder.Services.AddRateLimiter(o => {
+    o.RejectionStatusCode = 429;
+    o.AddPolicy("login", ctx => RateLimitPartition.GetFixedWindowLimiter(
+        $"{ctx.Request.Form["email"]}|{ctx.Connection.RemoteIpAddress}",
+        _ => new() { PermitLimit = 5, Window = TimeSpan.FromMinutes(1) }));
+});
+app.UseRateLimiter();
-app.MapPost("/login", Login);
+app.MapPost("/login", Login).RequireRateLimiting("login");`]},
  lock: {
    next: [diff('app/login/route.js')`
+if (user.failed_logins >= 5) return new Response(null, { status: 423 });
if (!await argon2.verify(user.password, password)) {
+  await db.execute('UPDATE users SET failed_logins = failed_logins + 1 WHERE id = ?', [user.id]);`],
    fastapi: [diff('routers/login.py')`
+if user.failed_logins >= 5:
+    raise HTTPException(423)
if not password_hash.verify(password, user.password):
+    user.failed_logins += 1
+    db.commit()`],
    laravel: [diff('LoginController.php')`
+abort_if($user->failed_logins >= 5, 423);
if (! Hash::check($request->password, $user->password)) {
+    $user->increment('failed_logins');`], express: [diff('routes/login.js')`
+if (user.failed_logins >= 5) return res.sendStatus(423);
if (!await argon2.verify(user.password, req.body.password)) {
+  await db.execute('UPDATE users SET failed_logins = failed_logins + 1 WHERE id = ?', [user.id]);`],
    spring: [diff('LoginController.java')`
+if (user.failedLogins >= 5) return ResponseEntity.status(423).build();
if (!encoder.matches(password, user.password)) {
+    user.failedLogins++;
+    users.save(user);`], aspnet: [diff('Program.cs')`
+if (user.FailedLogins >= 5) return Results.StatusCode(423);
if (hasher.VerifyHashedPassword(user, user.Password, password) == Failed) {
+    user.FailedLogins++;
+    await db.SaveChangesAsync();`]}};
const trap = {
  next: ['<code>x-real-ip</code> ปลอมได้', 'ต้องให้ nginx หรือผู้ให้บริการเป็นคนเขียนทับค่านี้เสมอ ไม่อย่างนั้นคนโจมตีเปลี่ยน IP เองได้ทุกครั้ง'],
  fastapi: ['นับแยกกันทีละ worker', 'ถ้าเก็บตัวนับในหน่วยความจำ รัน 4 worker ก็เดาได้ 4 เท่า ให้เก็บใน Redis'],
  laravel: ['นับที่ไหน', 'ตัวนับอยู่ใน cache ถ้ามีหลายเครื่องต้องใช้ cache ร่วมกัน เช่น Redis'],
  express: ['นับแยกกันทีละเครื่อง', 'ค่าตั้งต้นเก็บตัวนับในหน่วยความจำ ถ้ารันหลายตัวให้ใช้ store ที่ใช้ร่วมกัน เช่น Redis'],
  spring: ['นับแยกกันทีละเครื่อง', 'Caffeine เก็บในหน่วยความจำของแอป ถ้ารันหลายตัวให้ใช้ Redis แทน'],
  aspnet: ['นับแยกกันทีละเครื่อง', 'ตัวจำกัดในตัวเก็บในหน่วยความจำของแอป ถ้ารันหลายตัวให้จำกัดที่ gateway ด้วย']};
topic('brute-force', code, P => ({
  title: 'เดารหัสผ่านได้<span class="nw">ไม่จำกัด</span>',
  todo: [['หาทุกทางที่ใส่รหัสได้ ทั้งหน้าเว็บ API แอปมือถือ หน้ากรอก OTP และหน้าลืมรหัสผ่าน'], P.apply, ['ลองใส่รหัสผิด 6 ครั้งติดกัน ครั้งที่ 6 ต้องได้ 429'], ['เปิดการยืนยันตัวตนสองชั้นให้บัญชีสำคัญ และแจ้งเตือนเมื่อมีการลองผิดเยอะผิดปกติ']],
  notes: [trap[P.id], ['IP ที่เห็นเป็นของ load balancer', 'ทุกคนจะถูกนับรวมกัน ต้องตั้งให้อ่าน IP จริงจาก proxy ที่เชื่อถือได้ก่อน'], ['รหัสเดียว ลองหลายบัญชี', 'การนับต่ออีเมลจับแบบนี้ไม่ได้ ให้จำกัดจำนวนครั้งรวมต่อ IP อีกชั้น']],
  paths: [{path: '/guess', label: 'โปรแกรมไล่เดารหัสของมานี', check: 'เดารหัสต่อเนื่องไม่ได้'}, {path: '/owner', label: 'มานีเข้าบัญชีตัวเอง', check: 'เจ้าของบัญชียังเข้าได้'}],
  before: {text: 'ไม่มีใครนับว่าผิดกี่ครั้ง โปรแกรมจึงลองไปได้เรื่อยๆ จนเจอ', see: [['bad', 'เดาจนเข้าได้'], ['ok', 'เข้าได้ปกติ']]},
  options: [
    {id: 'limit', best: true, title: 'จำกัดจำนวนครั้ง', note: 'ผิดได้ 5 ครั้งต่อนาที ต่ออีเมลและ IP', result: 'เดาต่อไม่ไหว ส่วนเจ้าของที่อยู่คนละเครื่องยังเข้าได้', see: [['ok', 'ได้ 429 ตั้งแต่ครั้งที่ 6'], ['ok', 'เข้าได้ปกติ']], files: ways.limit[P.id]},
    {id: 'lock', title: 'ล็อกบัญชีเมื่อผิด 5 ครั้ง', note: 'ต้องให้ทีมงานปลดล็อก', result: 'เดาไม่ได้แล้ว แต่ใครก็แกล้งล็อกบัญชีคนอื่นได้', see: [['ok', 'บัญชีถูกล็อก'], ['bad', 'เจ้าของเข้าไม่ได้']], files: ways.lock[P.id]},
    {id: 'delay', useless: true, title: 'หน่วงเวลาที่หน้าเว็บ', note: 'กดใหม่ได้หลัง 5 วินาที', result: 'โปรแกรมเดารหัสไม่ได้กดปุ่มในหน้าเรา มันส่งตรงไปที่ server', see: [['bad', 'เดาจนเข้าได้'], ['warn', 'พิมพ์ผิดแล้วต้องรอ']], files: [diff('public/login.js')`
loginForm.onsubmit = () => {
+  button.disabled = true;
+  setTimeout(() => button.disabled = false, 5000);
};`]}],
  respond(opt, path) {
    if (path === '/owner') return opt === 'lock' ? {url: host + '/login', bad: true, body: page('<h1>บัญชีถูกล็อก</h1><div class="card"><mark>มีการใส่รหัสผิดเกิน 5 ครั้ง</mark><br>โทรหาร้านเพื่อปลดล็อก</div>'), line: 'มานีใส่รหัสถูก\nHTTP/1.1 423 Locked'}
      : {url: host + '/me', body: page('<h1>สวัสดีมานี</h1><div class="card"><b>คะแนนสะสม</b> 1,250</div>', 'มานี'), line: 'มานีใส่รหัสถูก\nHTTP/1.1 200 OK'};
    const row = (n, pw, r) => `${String(n).padStart(5)}  ${pw.padEnd(11)} ${r}`;
    const head = [row(1, '123456', 401), row(2, 'password', 401), row(3, 'qwerty', 401), row(4, 'iloveyou', 401), row(5, '111111', 401)];
    const t = opt === 'limit' || opt === 'lock' ? [...head, row(6, 'manee', opt === 'limit' ? 429 : 423), row(7, 'manee123', opt === 'limit' ? 429 : 423), '       …'] : [...head, '       …', row(4812, 'manee2541', '200 เข้าได้')];
    return {url: 'โปรแกรมเดารหัส', bad: !(opt === 'limit' || opt === 'lock'), text: 'ครั้งที่  รหัส         ผล\n' + t.join('\n')};
  },
  leaks: /\S+ +200 เข้าได้/g}));
})();
