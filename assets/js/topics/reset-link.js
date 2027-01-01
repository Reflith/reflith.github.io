/* หัวข้อ: ลิงก์ตั้งรหัสใหม่โดนปลอมโดเมน (Host header)  ลิงก์ที่ได้คัดจากการรันโค้ดชุดเดียวกัน */
(() => {
const {host, page, diff, code, topic} = window.SHOP;
const ways = {
  fixed: {
    next: [diff('app/forgot/route.js')`
-const link = \`https://\${request.headers.get('host')}/reset?token=\${token}\`;
+const link = \`\${process.env.BASE_URL}/reset?token=\${token}\`;`, diff('.env')`
+BASE_URL=https://shop.example.com`],
    fastapi: [diff('routers/forgot.py')`
-link = f"https://{request.headers['host']}/reset?token={token}"
+link = f'{settings.base_url}/reset?token={token}'`, diff('.env')`
+BASE_URL=https://shop.example.com`],
    laravel: [diff('.env')`
-APP_URL=http://localhost
+APP_URL=https://shop.example.com`, diff('AppServiceProvider.php')`
public function boot(): void
{
+    URL::forceRootUrl(config('app.url'));
+    URL::forceScheme('https');
}`],
    express: [diff('routes/forgot.js')`
-const link = \`https://\${req.headers.host}/reset?token=\${token}\`;
+const link = \`\${process.env.BASE_URL}/reset?token=\${token}\`;`, diff('.env')`
+BASE_URL=https://shop.example.com`],
    spring: [diff('application.properties')`
+app.url=https://shop.example.com`, diff('ForgotController.java')`
+@Value("\${app.url}") String appUrl;
-String link = ServletUriComponentsBuilder.fromCurrentContextPath()
-    .path("/reset").queryParam("token", token).toUriString();
+String link = appUrl + "/reset?token=" + token;`],
    aspnet: [diff('appsettings.json')`
{
+  "AppUrl": "https://shop.example.com",
}`, diff('Program.cs')`
-var link = $"https://{request.Host}/reset?token={token}";
+var link = $"{builder.Configuration["AppUrl"]}/reset?token={token}";`]},
  hosts: {
    next: [diff('proxy.js')`
export function proxy(request) {
+  if (request.headers.get('host') !== 'shop.example.com')
+    return new Response(null, { status: 400 });
}`],
    fastapi: [diff('main.py')`
+app.add_middleware(TrustedHostMiddleware, allowed_hosts=['shop.example.com'])`],
    laravel: [diff('bootstrap/app.php')`
->withMiddleware(function (Middleware $middleware) {
+    $middleware->trustHosts(at: ['^shop\.example\.com$'], subdomains: false);
})`], express: [diff('app.js')`
+app.use((req, res, next) =>
+  req.headers.host === 'shop.example.com' ? next() : res.sendStatus(400));`],
    spring: [diff('SecurityConfig.java')`
+@Bean
+HttpFirewall firewall() {
+    var firewall = new StrictHttpFirewall();
+    firewall.setAllowedHostnames("shop.example.com"::equals);
+    return firewall;
+}`], aspnet: [diff('appsettings.json')`
{
-  "AllowedHosts": "*"
+  "AllowedHosts": "shop.example.com"
}`]},
  expire: {
    next: [diff('app/forgot/route.js')`
-const expires = Date.now() + 24 * 60 * 60 * 1000;
+const expires = Date.now() + 10 * 60 * 1000;`],
    fastapi: [diff('routers/forgot.py')`
-expires = datetime.now(UTC) + timedelta(days=1)
+expires = datetime.now(UTC) + timedelta(minutes=10)`],
    laravel: [diff('config/auth.php')`
-'expire' => 1440,
+'expire' => 10,`], express: [diff('routes/forgot.js')`
-const expires = Date.now() + 24 * 60 * 60 * 1000;
+const expires = Date.now() + 10 * 60 * 1000;`], spring: [diff('ForgotController.java')`
-var expires = Instant.now().plus(1, ChronoUnit.DAYS);
+var expires = Instant.now().plus(10, ChronoUnit.MINUTES);`], aspnet: [diff('Program.cs')`
-var expires = DateTime.UtcNow.AddDays(1);
+var expires = DateTime.UtcNow.AddMinutes(10);`]}};
const trap = {
  next: ['<code>x-forwarded-host</code>', 'โค้ดตัวอย่างหลายแห่งสร้างลิงก์จากค่านี้ ซึ่งคนส่งตั้งเองได้เหมือน Host'],
  fastapi: ['<code>request.url_for()</code>', 'สร้างลิงก์เต็มจาก Host ที่ส่งมาเหมือนกัน ในอีเมลให้ต่อจากค่าที่ตั้งไว้เอง'],
  laravel: ['<code>trustHosts</code> ไม่ทำงานในเครื่องตัวเอง', 'Laravel ข้ามการเช็กนี้เมื่อ <code>APP_ENV=local</code> ต้องลองบนเครื่องที่ตั้งเป็น production'],
  express: ['<code>req.hostname</code> ก็โดนเหมือนกัน', 'ถ้าเปิด trust proxy ค่านี้จะมาจาก X-Forwarded-Host ที่คนส่งตั้งเองได้'],
  spring: ['<code>forward-headers-strategy</code>', 'ถ้าเปิดไว้ Spring จะเชื่อ X-Forwarded-Host ด้วย ให้ proxy ตัวหน้าลบ header นี้จากคนนอกก่อน'],
  aspnet: ['ลืมเปลี่ยน <code>AllowedHosts</code>', 'template ตั้งต้นเป็น <code>*</code> ซึ่งรับทุกชื่อ']};
topic('reset-link', code, P => ({
  title: 'ลิงก์ตั้งรหัสใหม่<span class="nw">โดนปลอมโดเมน</span>',
  todo: [['ค้นโค้ดว่ามีที่ไหนสร้างลิงก์เต็มจาก Host บ้าง เช่น อีเมลยืนยัน ใบเสร็จ และลิงก์เชิญ'], P.apply, ['ขอลืมรหัสผ่านโดยส่ง Host ปลอม แล้วดูลิงก์ในอีเมล ต้องเป็นโดเมนของเรา'], ['ทำทั้งสองวิธีได้ยิ่งดี: กำหนดที่อยู่ไว้เอง และปฏิเสธ Host ที่ไม่รู้จัก']],
  notes: [trap[P.id], ['web server กันให้ได้อีกชั้น', 'ตั้ง default server ให้ปิดการเชื่อมต่อเมื่อ Host ไม่ตรง (ดูหัวข้อเข้าเว็บผ่าน IP)'], ['cache ที่อยู่ข้างหน้า', 'ถ้าหน้าที่มีลิงก์ปลอมถูกเก็บใน cache ลูกค้าคนอื่นจะโดนไปด้วย']],
  paths: [{path: '/evil', label: 'อีเมลที่มานีได้ เมื่อคนโจมตีเป็นคนขอ', check: 'ลิงก์ในอีเมลเป็นโดเมนของเราเสมอ'}, {path: '/own', label: 'อีเมลที่มานีได้ เมื่อขอเอง'}],
  before: {text: 'โค้ดเอาชื่อเว็บจากคำขอมาสร้างลิงก์ คนโจมตีจึงใส่โดเมนตัวเองลงในอีเมลที่เราส่ง', see: [['bad', 'กดแล้ว token ไปเว็บอื่น'], ['ok', 'ตั้งรหัสใหม่ได้']]},
  options: [
    {id: 'fixed', best: true, title: 'กำหนดที่อยู่เว็บไว้เอง', note: 'สร้างลิงก์จากค่าตั้งต้น ไม่ใช่จากคำขอ', result: 'ไม่ว่าใครขอ ลิงก์ก็เป็นโดเมนของเรา', see: [['ok', 'ลิงก์เป็นของเรา'], ['ok', 'ตั้งรหัสใหม่ได้']], files: ways.fixed[P.id]},
    {id: 'hosts', title: 'รับเฉพาะ Host ของเรา', note: 'คำขอที่ใส่ชื่ออื่นถูกปฏิเสธ', result: 'คำขอปลอมไปไม่ถึงโค้ดส่งอีเมล', see: [['ok', 'ไม่มีอีเมลส่งออกไป'], ['ok', 'ตั้งรหัสใหม่ได้']], files: ways.hosts[P.id]},
    {id: 'expire', title: 'ให้ลิงก์หมดอายุเร็วขึ้น', note: 'จาก 1 วันเหลือ 10 นาที', result: 'ควรทำอยู่แล้ว แต่ถ้ามานีกดทันที token ก็ยังหลุด', see: [['bad', 'กดแล้ว token ไปเว็บอื่น'], ['ok', 'ตั้งรหัสใหม่ได้']], files: ways.expire[P.id]}],
  respond(opt, path) {
    const evil = path === '/evil', bad = evil && (!opt || opt === 'expire'), h = bad ? 'evil.example' : host, line = `POST /forgot   Host: ${evil ? 'evil.example' : host}`;
    if (evil && opt === 'hosts') return {url: 'กล่องจดหมายของมานี', body: page('<h1>ไม่มีอีเมลใหม่</h1><p>server ตอบ 400 ให้คำขอที่ใช้ชื่อเว็บอื่น</p>', 'กล่องจดหมาย'), line: line + '\nHTTP/1.1 400 Bad Request'};
    return {url: 'กล่องจดหมายของมานี', bad, body: page(`<h1>ตั้งรหัสผ่านใหม่</h1><div class="card"><b>กดลิงก์นี้</b><br>${bad ? '<mark>' : ''}https://${h}/reset?token=7f3a…${bad ? '</mark>' : ''}</div>${opt === 'expire' ? '<p>ลิงก์ใช้ได้ 10 นาที</p>' : ''}`, 'กล่องจดหมาย'), line: `${line}\nลิงก์ในอีเมล: https://${h}/reset?token=7f3a…`};
  },
  leaks: /https:\/\/evil\.example\S*/g}));
})();
