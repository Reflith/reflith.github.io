/* หัวข้อ: เว็บอื่นสั่งงานแทนลูกค้าได้ (CSRF)  รหัสที่ตอบคัดจากการรันโค้ดชุดเดียวกัน */
(() => {
const {host, page, diff, code, topic} = window.SHOP;
const ways = {
  token: {
    next: [diff('app/email/route.js')`
export async function POST(request) {
  const session = await getSession();
  const form = await request.formData();
+  if (!session.csrf || form.get('csrf') !== session.csrf)
+    return new Response(null, { status: 403 });`, diff('app/account/page.js')`
<form method="post" action="/email">
+  <input type="hidden" name="csrf" value={session.csrf} />
  <input name="email" />
</form>`],
    fastapi: [diff('routers/account.py')`
@router.post('/email')
-def change_email(email: Annotated[str, Form()], session: CurrentSession):
+def change_email(email: Annotated[str, Form()], csrf: Annotated[str, Form()], session: CurrentSession):
+    if not secrets.compare_digest(csrf, session.csrf):
+        raise HTTPException(403)`, diff('templates/account.html')`
<form method="post" action="/email">
+  <input type="hidden" name="csrf" value="{{ session.csrf }}">
  <input name="email">
</form>`],
    laravel: [diff('bootstrap/app.php')`
->withMiddleware(function (Middleware $middleware) {
-    $middleware->preventRequestForgery(except: ['*']);
})`, diff('email.blade.php')`
<form method="post" action="/email">
+    @csrf
    <input name="email">
</form>`],
    express: [diff('app.js')`
+import { csrfSync } from 'csrf-sync';
+const { csrfSynchronisedProtection, generateToken } =
+  csrfSync({ getTokenFromRequest: req => req.body._csrf });
-app.post('/email', requireLogin, changeEmail);
+app.post('/email', requireLogin, csrfSynchronisedProtection, changeEmail);`, diff('email.ejs')`
<form method="post" action="/email">
+  <input type="hidden" name="_csrf" value="<%= csrfToken %>">
  <input name="email">
</form>`],
    spring: [diff('SecurityConfig.java')`
-http.csrf(c -> c.disable());`, diff('email.html')`
-<form method="post" action="/email">
+<form method="post" th:action="@{/email}">
  <input name="email">
</form>`],
    aspnet: [diff('Program.cs')`
+builder.Services.AddAntiforgery();
+app.UseAntiforgery();
-app.MapPost("/email", ChangeEmail).DisableAntiforgery();
+app.MapPost("/email", ChangeEmail);`, diff('Email.cshtml')`
-<form method="post" action="/email">
+<form method="post" action="/email" asp-antiforgery="true">
  <input name="email">
</form>`]},
  samesite: {
    next: [diff('app/login/route.js')`
-(await cookies()).set('session', id, { httpOnly: true, secure: true, sameSite: 'none' });
+(await cookies()).set('session', id, { httpOnly: true, secure: true, sameSite: 'lax' });`],
    fastapi: [diff('routers/login.py')`
-response.set_cookie('session', session_id, httponly=True, secure=True, samesite='none')
+response.set_cookie('session', session_id, httponly=True, secure=True, samesite='lax')`],
    laravel: [diff('.env')`
-SESSION_SAME_SITE=none
+SESSION_SAME_SITE=lax`], express: [diff('app.js')`
-cookie: { httpOnly: true, secure: true, sameSite: 'none' },
+cookie: { httpOnly: true, secure: true, sameSite: 'lax' },`], spring: [diff('application.properties')`
-server.servlet.session.cookie.same-site=none
+server.servlet.session.cookie.same-site=lax`], aspnet: [diff('Program.cs')`
-o.Cookie.SameSite = SameSiteMode.None;
+o.Cookie.SameSite = SameSiteMode.Lax;`]}};
const no = {next: '403 Forbidden', fastapi: '403 Forbidden', laravel: '419 Page Expired', express: '403 Forbidden', spring: '403 Forbidden', aspnet: '400 Bad Request'};
const trap = {
  next: ['Server Action กับ Route Handler ไม่เหมือนกัน', 'Server Action เทียบ Origin กับ Host ให้เอง แต่ <code>route.js</code> ไม่ได้เช็กอะไรให้ ต้องใส่ token เอง'],
  fastapi: ['FastAPI ไม่มี CSRF ให้ในตัว', 'ถ้าใช้ cookie ยืนยันตัวตนต้องทำเอง ส่วน API ที่ใช้ Bearer token ไม่ต้องมี'],
  laravel: ['ลูกค้าเจอ 419', 'เกิดตอนเปิดหน้าทิ้งไว้นานจน session หมดอายุ ให้พาไป login ใหม่พร้อมข้อความที่เข้าใจง่าย'],
  express: ['แพ็กเกจ <code>csurf</code> เลิกดูแลแล้ว', 'ใช้ตัวที่ยังดูแลอยู่ เช่น csrf-sync'],
  spring: ['<code>csrf().disable()</code> มาจากตัวอย่างในเน็ต', 'ปิดได้เฉพาะ API ที่ไม่ได้ใช้ cookie ยืนยันตัวตน'],
  aspnet: ['ลำดับของ middleware', '<code>UseAntiforgery</code> ต้องอยู่หลัง <code>UseAuthentication</code> และ <code>UseAuthorization</code>']};
topic('csrf', code, P => ({
  title: 'เว็บอื่นสั่งงานแทนลูกค้าได้ (CSRF)',
  todo: [['ไล่ดูทุกฟอร์มและ API ที่แก้ข้อมูลและใช้ cookie ยืนยันตัวตน'], P.apply, ['ส่งคำขอโดยไม่ใส่ token ต้องได้ ' + no[P.id].split(' ')[0]], ['ตั้ง SameSite=Lax ด้วย จะได้กันสองชั้น']],
  notes: [trap[P.id], ['หน้าที่แก้ข้อมูลด้วย GET', 'SameSite=Lax ไม่กันลิงก์แบบ GET และ token ก็มักไม่ได้เช็ก ให้เปลี่ยนเป็น POST'], ['API ที่ใช้ header Authorization', 'ไม่โดนเรื่องนี้ เพราะเบราว์เซอร์ไม่แนบให้เอง']],
  paths: [{path: '/evil', label: 'ลูกค้าเปิดเว็บที่ซ่อนฟอร์มไว้', check: 'เว็บอื่นเปลี่ยนอีเมลไม่ได้'}, {path: '/own', label: 'ลูกค้าเปลี่ยนอีเมลเอง'}],
  before: {text: 'เบราว์เซอร์แนบ cookie ไปกับฟอร์มของเว็บอื่น server จึงคิดว่าลูกค้ากดเอง', see: [['bad', 'อีเมลของบัญชีถูกเปลี่ยน'], ['ok', 'ใช้งานได้ปกติ']]},
  options: [
    {id: 'token', best: true, title: 'ใส่ CSRF token ทุกฟอร์ม', note: 'framework มีให้อยู่แล้ว แค่เปิดใช้', result: 'ฟอร์มจากเว็บอื่นไม่มี token จึงถูกปฏิเสธ', see: [['ok', 'ตอบ ' + no[P.id].split(' ')[0]], ['ok', 'ใช้งานได้ปกติ']], files: ways.token[P.id]},
    {id: 'samesite', title: 'ตั้ง SameSite=Lax', note: 'แก้ที่ cookie บรรทัดเดียว', result: 'กันเว็บอื่นได้ แต่โดเมนย่อยของเราที่โดนยึดยังส่งฟอร์มมาได้', see: [['bad', 'โดเมนย่อยยังทำได้'], ['ok', 'ใช้งานได้ปกติ']], files: ways.samesite[P.id]},
    {id: 'confirm', useless: true, title: 'ขึ้นกล่องถามยืนยัน', note: 'ให้ลูกค้ากดยืนยันในหน้าเรา', result: 'ฟอร์มของเว็บอื่นส่งตรงไปที่ server ไม่ได้ผ่านหน้าเราเลย', see: [['bad', 'อีเมลของบัญชีถูกเปลี่ยน'], ['warn', 'ต้องกดเพิ่มอีกครั้ง']], files: [diff('public/email.js')`
emailForm.onsubmit = event => {
+  if (!confirm('ยืนยันเปลี่ยนอีเมล?')) event.preventDefault();
};`]}],
  respond(opt, path) {
    if (path === '/own') return {url: host + '/account', body: page(`<h1>บัญชีของฉัน</h1><div class="card"><b>อีเมล</b> manee@example.com</div><p>${opt === 'confirm' ? 'กดยืนยันแล้ว ' : ''}บันทึกอีเมลแล้ว</p>`, 'มานี'), line: 'ลูกค้าเปลี่ยนเอง: 200 OK'};
    const won = 'HTTP/1.1 200 OK\nเปลี่ยนอีเมลเป็น thief@evil.example แล้ว';
    const from = (o, r) => `POST /email จาก ${o}\n${r}`;
    if (opt === 'token') return {url: 'evil.example/win-a-prize', text: from('evil.example', 'HTTP/1.1 ' + no[P.id]) + '\n\n' + from('promo.shop.example.com', 'HTTP/1.1 ' + no[P.id])};
    if (opt === 'samesite') return {url: 'evil.example/win-a-prize', bad: true, text: from('evil.example', 'ไม่มี cookie แนบไป\nHTTP/1.1 302 Found  Location: /login') + '\n\n' + from('promo.shop.example.com', won)};
    return {url: 'evil.example/win-a-prize', bad: true, text: from('evil.example', won)};
  },
  leaks: /เปลี่ยนอีเมลเป็น .* แล้ว/g}));
})();
