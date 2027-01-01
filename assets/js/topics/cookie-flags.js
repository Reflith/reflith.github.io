/* หัวข้อ: cookie ไม่มี HttpOnly และ Secure  ค่า Set-Cookie คัดจากการรันโค้ดชุดเดียวกัน */
(() => {
const {diff, code, topic} = window.SHOP;
const env = diff('.env'), js = diff('app.js'), prop = diff('application.properties'), cs = diff('Program.cs');
const ways = {
  all: {
    next: [diff('app/login/route.js')`
-(await cookies()).set('session', id);
+(await cookies()).set('session', id, {
+  httpOnly: true, secure: true, sameSite: 'lax', path: '/',
+});`],
    fastapi: [diff('routers/login.py')`
-response.set_cookie('session', session_id)
+response.set_cookie('session', session_id,
+                    httponly=True, secure=True, samesite='lax')`],
    laravel: [env`
-SESSION_HTTP_ONLY=false
-SESSION_SECURE_COOKIE=false
+SESSION_HTTP_ONLY=true
+SESSION_SECURE_COOKIE=true
+SESSION_SAME_SITE=lax`],
    express: [js`
+app.set('trust proxy', 1);
app.use(session({
  secret: process.env.SESSION_SECRET,
-  cookie: { httpOnly: false },
+  cookie: { httpOnly: true, secure: true, sameSite: 'lax' },
}));`],
    spring: [prop`
-server.servlet.session.cookie.http-only=false
+server.servlet.session.cookie.http-only=true
+server.servlet.session.cookie.secure=true
+server.servlet.session.cookie.same-site=lax`],
    aspnet: [cs`
builder.Services.AddAuthentication("Cookies").AddCookie(o => {
-    o.Cookie.HttpOnly = false;
-    o.Cookie.SecurePolicy = CookieSecurePolicy.None;
+    o.Cookie.HttpOnly = true;
+    o.Cookie.SecurePolicy = CookieSecurePolicy.Always;
+    o.Cookie.SameSite = SameSiteMode.Lax;
});`]},
  httponly: {
    next: [diff('app/login/route.js')`
-(await cookies()).set('session', id);
+(await cookies()).set('session', id, { httpOnly: true });`],
    fastapi: [diff('routers/login.py')`
-response.set_cookie('session', session_id)
+response.set_cookie('session', session_id, httponly=True)`],
    laravel: [env`
-SESSION_HTTP_ONLY=false
+SESSION_HTTP_ONLY=true`], express: [js`
-  cookie: { httpOnly: false },
+  cookie: { httpOnly: true },`], spring: [prop`
-server.servlet.session.cookie.http-only=false
+server.servlet.session.cookie.http-only=true`], aspnet: [cs`
-o.Cookie.HttpOnly = false;
+o.Cookie.HttpOnly = true;`]},
  rename: {
    next: [diff('app/login/route.js')`
-(await cookies()).set('session', id);
+(await cookies()).set('sid', id);`],
    fastapi: [diff('routers/login.py')`
-response.set_cookie('session', session_id)
+response.set_cookie('sid', session_id)`],
    laravel: [env`
+SESSION_COOKIE=sid`], express: [js`
app.use(session({
+  name: 'sid',`], spring: [prop`
+server.servlet.session.cookie.name=sid`], aspnet: [cs`
+o.Cookie.Name = "sid";`]}};
const names = {next: 'session', fastapi: 'session', laravel: 'laravel-session', express: 'connect.sid', spring: 'JSESSIONID', aspnet: '.AspNetCore.Cookies'};
const trap = {
  next: ['ค่าตั้งต้นไม่ใส่อะไรให้เลย', '<code>cookies().set()</code> ที่ไม่มีตัวเลือกจะได้ cookie ที่ script อ่านได้ ให้ทำฟังก์ชันกลางไว้ที่เดียว'],
  fastapi: ['ค่าตั้งต้นของ <code>set_cookie</code>', 'ใส่ SameSite=lax ให้ แต่ไม่ใส่ HttpOnly กับ Secure ต้องเขียนเองทุกครั้ง'],
  laravel: ['ลืม <code>config:cache</code>', 'ถ้าเคยสร้าง cache ไว้ ค่าใหม่ใน <code>.env</code> จะยังไม่มีผลจนกว่าจะสร้างใหม่'],
  express: ['login ไม่ติดหลังใส่ <code>secure</code>', 'ถ้าอยู่หลัง nginx ต้องมี <code>trust proxy</code> ไม่อย่างนั้น Express คิดว่าเป็น HTTP แล้วไม่ส่ง cookie ให้'],
  spring: ['cookie ที่สร้างเอง', 'ค่าชุดนี้มีผลกับ <code>JSESSIONID</code> เท่านั้น cookie ที่สร้างในโค้ดต้องตั้งเองทีละตัว'],
  aspnet: ['cookie ของ Session และ Antiforgery', 'ตั้งแยกกันคนละที่ ถ้าใช้ <code>AddSession</code> ให้ตั้งในนั้นด้วย']};
topic('cookie-flags', code, P => ({
  title: 'cookie ไม่มี HttpOnly และ Secure',
  todo: [['เช็กว่าทุกหน้าของเว็บเปิดผ่าน HTTPS ได้แล้ว ไม่อย่างนั้นลูกค้าจะ login ไม่ติด'], P.apply, ['login ใหม่ แล้วดู Set-Cookie ต้องมี HttpOnly, Secure และ SameSite'], ['ไล่ดู cookie ตัวอื่นที่ใช้ยืนยันตัวตน เช่น remember me']],
  notes: [trap[P.id], ['JavaScript ของเราเองอ่าน cookie ไม่ได้แล้ว', 'ถ้าโค้ดเดิมอ่าน session จาก cookie ให้เปลี่ยนไปถาม API แทน'], ['ยังต้องแก้ XSS อยู่ดี', 'HttpOnly กันขโมย cookie ได้ แต่ script แปลกหน้ายังกดสั่งซื้อแทนลูกค้าได้']],
  paths: [{path: '/script', label: 'script แปลกหน้าอ่าน cookie', check: 'script อ่าน session ไม่ได้'}, {path: '/wifi', label: 'เปิดเว็บแบบ HTTP ใน Wi-Fi ร้านกาแฟ', check: 'session ไม่วิ่งผ่าน HTTP'}],
  before: {text: 'ทั้ง script และคนดักฟังได้ session ไป แล้วเข้าบัญชีลูกค้าได้โดยไม่ต้องรู้รหัส', see: [['bad', 'script ได้ session ไป'], ['bad', 'คนดักฟังเห็น session']]},
  options: [
    {id: 'all', best: true, title: 'ใส่ HttpOnly, Secure และ SameSite', note: 'ครบทั้งสามตัวในที่เดียว', result: 'script อ่านไม่ได้ และเบราว์เซอร์ส่ง session ผ่าน HTTPS เท่านั้น', see: [['ok', 'อ่านไม่ได้'], ['ok', 'ไม่ส่ง session ออกไป']], files: ways.all[P.id]},
    {id: 'httponly', title: 'ใส่ HttpOnly อย่างเดียว', note: 'กัน script แต่ไม่กันคนดักฟัง', result: 'script อ่านไม่ได้แล้ว แต่ session ยังวิ่งผ่าน HTTP ได้', see: [['ok', 'อ่านไม่ได้'], ['bad', 'คนดักฟังเห็น session']], files: ways.httponly[P.id]},
    {id: 'rename', useless: true, title: 'เปลี่ยนชื่อ cookie', note: 'หวังว่าจะดูไม่ออกว่าเป็น session', result: 'script อ่าน cookie ได้ทุกตัวอยู่แล้ว ไม่ต้องรู้ชื่อ', see: [['bad', 'script ได้ session ไป'], ['bad', 'คนดักฟังเห็น session']], files: ways.rename[P.id]}],
  respond(opt, path) {
    const c = `${opt === 'rename' ? 'sid' : names[P.id]}=9f2c7e51b8d0`, safe = opt === 'all', flags = safe ? '; secure; httponly; samesite=lax' : opt === 'httponly' ? '; httponly' : '';
    if (path === '/script') { const ok = safe || opt === 'httponly';
      return {url: 'shop.example.com', bad: !ok, text: `> document.cookie\n${ok ? '""' : `"${c}"`}`, line: `Set-Cookie: ${c}; path=/${flags}`}; }
    return {url: 'โปรแกรมดักข้อมูล', bad: !safe, text: `GET / HTTP/1.1\nHost: shop.example.com${safe ? '\n\n(เบราว์เซอร์ไม่ส่ง cookie ผ่าน HTTP)' : `\nCookie: ${c}`}`, line: safe ? 'เปิดผ่าน HTTP: ไม่มี cookie' : `เปิดผ่าน HTTP: Cookie: ${c}`};
  },
  leaks: /[\w.-]+=9f2c7e51b8d0/g}));
})();
