/* หัวข้อ: logout แล้ว session ยังใช้ได้  รหัสที่ตอบคัดจากการรันโค้ดชุดเดียวกัน */
(() => {
const {diff, code, topic} = window.SHOP;
const ways = {
  server: {
    next: [diff('app/logout/route.js')`
export async function POST() {
  const jar = await cookies();
+  await db.execute('DELETE FROM sessions WHERE id = ?', [jar.get('session')?.value ?? '']);
  jar.delete('session');
  redirect('/login');
}`],
    fastapi: [diff('routers/logout.py')`
@router.post('/logout')
-def logout():
+def logout(db: SessionDep, session: Annotated[str, Cookie()] = ''):
+    db.execute(delete(UserSession).where(UserSession.id == session))
+    db.commit()
    response = RedirectResponse('/login', 303)
    response.delete_cookie('session')
    return response`],
    laravel: [diff('LogoutController.php')`
public function __invoke(Request $request)
{
-    return redirect('/login')->withoutCookie(config('session.cookie'));
+    Auth::logout();
+    $request->session()->invalidate();
+    $request->session()->regenerateToken();
+    return redirect('/login');
}`],
    express: [diff('routes/logout.js')`
app.post('/logout', (req, res) => {
-  res.clearCookie('connect.sid');
-  res.redirect('/login');
+  req.session.destroy(() => {
+    res.clearCookie('connect.sid');
+    res.redirect('/login');
+  });
});`],
    spring: [diff('LogoutController.java')`
@PostMapping("/logout")
String logout(HttpServletRequest request, HttpServletResponse response) {
+    request.getSession().invalidate();
    var cookie = new Cookie("JSESSIONID", "");
    cookie.setMaxAge(0);
    cookie.setPath("/");
    response.addCookie(cookie);
    return "redirect:/login";
}`],
    aspnet: [diff('Program.cs')`
builder.Services.AddAuthentication("Cookies").AddCookie(o => {
+    o.Events.OnValidatePrincipal = async ctx => {
+        var sid = ctx.Principal.FindFirstValue("sid");
+        if (!await Sessions.IsLive(sid)) ctx.RejectPrincipal();
+    };
});
app.MapPost("/logout", async (HttpContext http) => {
+    await Sessions.Remove(http.User.FindFirstValue("sid"));
    await http.SignOutAsync();
    return Results.Redirect("/login");
});`]},
  short: {
    next: [diff('lib/session.js')`
-const MAX_AGE = 7 * 24 * 60 * 60;
+const MAX_AGE = 15 * 60;`],
    fastapi: [diff('session.py')`
-MAX_AGE = timedelta(days=7)
+MAX_AGE = timedelta(minutes=15)`],
    laravel: [diff('.env')`
-SESSION_LIFETIME=10080
+SESSION_LIFETIME=15`], express: [diff('app.js')`
app.use(session({
-  cookie: { maxAge: 7 * 24 * 60 * 60 * 1000 },
+  cookie: { maxAge: 15 * 60 * 1000 },
}));`], spring: [diff('application.properties')`
-server.servlet.session.timeout=7d
+server.servlet.session.timeout=15m`], aspnet: [diff('Program.cs')`
-o.ExpireTimeSpan = TimeSpan.FromDays(7);
+o.ExpireTimeSpan = TimeSpan.FromMinutes(15);`]}};
const trap = {
  next: ['ใช้ iron-session หรือ Auth.js แบบ JWT', 'ข้อมูลอยู่ใน cookie ทั้งหมด server ลบให้ไม่ได้ ต้องเก็บ session ในฐานข้อมูลถึงจะยกเลิกได้ทันที'],
  fastapi: ['<code>request.session.clear()</code>', '<code>SessionMiddleware</code> เก็บข้อมูลไว้ใน cookie ทั้งหมด cookie เดิมจึงยังใช้ได้หลัง logout ต้องเก็บ session ในฐานข้อมูลแทน'],
  laravel: ['ออกจากทุกเครื่อง', 'ใช้ <code>Auth::logoutOtherDevices()</code> ตอนลูกค้าเปลี่ยนรหัสผ่าน'],
  express: ['เก็บ session ไว้ในหน่วยความจำ', 'ค่าตั้งต้นของ express-session ไม่เหมาะกับเครื่องจริง ให้ใช้ Redis หรือฐานข้อมูล จะได้ลบจากทุกเครื่องพร้อมกัน'],
  spring: ['Spring Security ทำให้อยู่แล้ว', 'ถ้าใช้ <code>http.logout()</code> ระบบจะลบ session ให้เอง ปัญหามักเกิดตอนเขียนหน้า logout เอง'],
  aspnet: ['<code>SignOutAsync</code> ลบแค่ cookie', 'ข้อมูลการ login อยู่ในตัว cookie ทั้งหมด server จึงไม่รู้ว่าใบไหนถูกยกเลิก ต้องเก็บรายชื่อ session ที่ยังใช้ได้ไว้เอง']};
topic('session-logout', code, P => ({
  title: 'logout แล้ว <span class="nw">session ยังใช้ได้</span>',
  todo: [['หาทุกทางที่ logout ได้ ทั้งเว็บ แอปมือถือ และตอนเปลี่ยนรหัสผ่าน'], P.apply, ['คัดลอก cookie ไว้ก่อน กด logout แล้วใช้ cookie เดิมเรียกหน้าบัญชี ต้องเข้าไม่ได้'], ['ตั้งอายุ session ให้เหมาะกับระบบด้วย จะได้มีสองชั้น']],
  notes: [trap[P.id], ['ใช้ JWT', 'token ใช้ได้จนกว่าจะหมดอายุ ให้ตั้งอายุสั้นๆ แล้วเก็บ refresh token ไว้ฝั่ง server เพื่อยกเลิกได้'], ['เปลี่ยนรหัสผ่านก็ต้องตัด session เดิม', 'ไม่อย่างนั้นคนที่แอบเข้ามาก่อนหน้านี้จะยังอยู่ต่อได้']],
  paths: [{path: '/again', label: 'ลูกค้ากด logout แล้วเปิดหน้าบัญชี'}, {path: '/stolen', label: 'คนที่ได้ cookie ไปก่อนหน้านั้น', check: 'cookie เดิมใช้ไม่ได้หลัง logout'}],
  before: {text: 'logout ลบแค่ cookie ในเบราว์เซอร์ แต่ server ยังจำ session นั้นอยู่', see: [['ok', 'กลับไปหน้า login'], ['bad', 'cookie เดิมยังเข้าได้']]},
  options: [
    {id: 'server', best: true, title: 'ลบ session ที่ server', note: 'กด logout เมื่อไหร่ cookie เดิมใช้ไม่ได้ทันที', result: 'cookie ที่หลุดไปแล้วใช้ต่อไม่ได้', see: [['ok', 'กลับไปหน้า login'], ['ok', 'ใช้ cookie เดิมไม่ได้']], files: ways.server[P.id]},
    {id: 'short', title: 'ตั้งให้หมดอายุเร็วขึ้น', note: 'เหลือ 15 นาทีหลังใช้ครั้งสุดท้าย', result: 'ช่วยได้บ้าง แต่ถ้าคนที่ได้ cookie ไปใช้อยู่เรื่อยๆ ก็ไม่หมดอายุ', see: [['ok', 'กลับไปหน้า login'], ['bad', 'ใช้ต่อได้ถ้าไม่ปล่อยทิ้งไว้']], files: ways.short[P.id]},
    {id: 'clear', useless: true, title: 'ล้างข้อมูลในเบราว์เซอร์เพิ่ม', note: 'ลบ localStorage ตอน logout', result: 'ล้างแค่เครื่องของลูกค้า ส่วนคนที่ได้ cookie ไปแล้วไม่เกี่ยวเลย', see: [['ok', 'กลับไปหน้า login'], ['bad', 'cookie เดิมยังเข้าได้']], files: [diff('public/logout.js')`
logoutButton.onclick = () => {
+  localStorage.clear();
+  sessionStorage.clear();
  logoutForm.submit();
};`]}],
  respond(opt, path) {
    const c = '$ curl -si -b "<cookie เดิม>" https://shop.example.com/me\nHTTP/1.1 ';
    if (path === '/again') return {url: 'เบราว์เซอร์ของลูกค้า', text: 'POST /logout\nHTTP/1.1 302 Found\nLocation: /login\n\nGET /me\nHTTP/1.1 401 Unauthorized', line: 'ลูกค้าเปิด /me หลัง logout\nHTTP/1.1 401 Unauthorized'};
    if (opt === 'server') return {url: 'เครื่องของคนอื่น', text: c + '401 Unauthorized'};
    return {url: 'เครื่องของคนอื่น', bad: true, text: `${c}200 OK\n\n{"name":"มานี ใจดี","points":1250}${opt === 'short' ? '\n\n# เรียกทุก 10 นาที อายุก็ต่อไปเรื่อยๆ' : ''}`};
  },
  leaks: /200 OK|\{"name".*\}/g}));
})();
