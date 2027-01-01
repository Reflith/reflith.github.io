/* หัวข้อ: ฝัง script ผ่านช่องค้นหา (reflected XSS)  HTML ที่ตอบคัดจากการรันโค้ดชุดเดียวกัน และลอง CSP ใน Chromium แล้ว */
(() => {
const {host, page, diff, code, topic} = window.SHOP;
const ways = {
  escape: {
    next: [diff('app/search/page.js')`
-<p>ผลการค้นหา <span dangerouslySetInnerHTML={{ __html: q }} /></p>
+<p>ผลการค้นหา {q}</p>`],
    fastapi: [diff('templates/search.html')`
-<p>ผลการค้นหา {{ q|safe }}</p>
+<p>ผลการค้นหา {{ q }}</p>`],
    laravel: [diff('search.blade.php')`
-<p>ผลการค้นหา {!! $q !!}</p>
+<p>ผลการค้นหา {{ $q }}</p>`], express: [diff('search.ejs')`
-<p>ผลการค้นหา <%- q %></p>
+<p>ผลการค้นหา <%= q %></p>`], spring: [diff('search.html')`
-<p>ผลการค้นหา <span th:utext="\${q}"></span></p>
+<p>ผลการค้นหา <span th:text="\${q}"></span></p>`], aspnet: [diff('Search.cshtml')`
-<p>ผลการค้นหา @Html.Raw(Model.Q)</p>
+<p>ผลการค้นหา @Model.Q</p>`]},
  csp: {
    next: [diff('proxy.js')`
export function proxy(request) {
+  const nonce = crypto.randomUUID();
+  const csp = \`script-src 'self' 'nonce-\${nonce}' 'strict-dynamic'\`;
+  const headers = new Headers(request.headers);
+  headers.set('Content-Security-Policy', csp);   // Next.js อ่าน nonce จากตรงนี้
+  const response = NextResponse.next({ request: { headers } });
+  response.headers.set('Content-Security-Policy', csp);
+  return response;
}`],
    fastapi: [diff('main.py')`
+@app.middleware('http')
+async def csp(request, call_next):
+    response = await call_next(request)
+    response.headers['Content-Security-Policy'] = "script-src 'self'"
+    return response`],
    laravel: [diff('SecurityHeaders.php')`
$response = $next($request);
+$response->headers->set('Content-Security-Policy', "script-src 'self'");
return $response;`], express: [diff('app.js')`
+app.use((req, res, next) => {
+  res.set('Content-Security-Policy', "script-src 'self'");
+  next();
+});`], spring: [diff('SecurityConfig.java')`
+http.headers(h -> h.contentSecurityPolicy(c -> c.policyDirectives("script-src 'self'")));`], aspnet: [diff('Program.cs')`
+app.Use(async (context, next) => {
+    context.Response.Headers.ContentSecurityPolicy = "script-src 'self'";
+    await next();
+});`]},
  strip: {
    next: [diff('app/search/page.js')`
+q = q.replace(/<\/?script[^>]*>/gi, '');`],
    fastapi: [diff('routers/search.py')`
+q = re.sub(r'</?script[^>]*>', '', q, flags=re.I)`],
    laravel: [diff('SearchController.php')`
+$q = preg_replace('/<\/?script[^>]*>/i', '', $q);`], express: [diff('routes/search.js')`
+q = q.replace(/<\/?script[^>]*>/gi, '');`], spring: [diff('SearchController.java')`
+q = q.replaceAll("(?i)</?script[^>]*>", "");`], aspnet: [diff('Search.cshtml.cs')`
+Q = Regex.Replace(Q, "</?script[^>]*>", "", RegexOptions.IgnoreCase);`]}};
const trap = {
  next: ['ลิงก์ที่ผู้ใช้ใส่เอง', 'React แปลงข้อความให้ แต่ <code>href={url}</code> ที่เป็น <code>javascript:</code> ยังต้องเช็กเองว่าเริ่มด้วย https'],
  fastapi: ['สร้าง <code>HTMLResponse</code> จาก f-string', 'ไม่มีการแปลงให้เลย ให้ใช้ template หรือเรียก <code>html.escape()</code> เอง'],
  laravel: ['ค่าที่ไปอยู่ใน JavaScript', 'ใน <code>&lt;script&gt;</code> ให้ใช้ <code>{{ Js::from($value) }}</code> แทน การแปลงแบบ HTML ไม่พอ'],
  express: ['ต่อ HTML เองใน JavaScript', 'ฝั่งเบราว์เซอร์ให้ใช้ <code>textContent</code> แทน <code>innerHTML</code>'],
  spring: ['<code>@ResponseBody</code> ที่คืน HTML', 'ไม่ผ่าน Thymeleaf จึงไม่มีใครแปลงให้ ต้องใช้ <code>HtmlUtils.htmlEscape()</code>'],
  aspnet: ['<code>Results.Content</code> ที่คืน HTML', 'ไม่ผ่าน Razor จึงไม่มีใครแปลงให้ ต้องใช้ <code>HtmlEncoder</code>']};
topic('xss', code, P => ({
  title: 'ฝัง script ผ่าน<span class="nw">ช่องค้นหา</span> (XSS)',
  todo: [['ค้นโค้ดหาจุดที่แสดงค่าแบบไม่แปลง แล้วไล่ดูว่าค่ามาจากผู้ใช้ไหม', {laravel: "grep -rn '{!!' resources/views", express: "grep -rn '<%-' views", spring: "grep -rn 'th:utext' src/main/resources", aspnet: "grep -rn 'Html.Raw' --include=*.cshtml ."}[P.id]], P.apply, ['ค้นหาคำว่า <code>&lt;b&gt;ทดสอบ&lt;/b&gt;</code> ต้องเห็นเป็นตัวอักษรตามนั้น ไม่ใช่ตัวหนา'], ['ใส่ CSP เพิ่มเป็นชั้นที่สอง']],
  notes: [trap[P.id], ['ค่าที่อยู่ในลิงก์', 'href ที่มาจากผู้ใช้ต้องเช็กว่าเริ่มด้วย https:// เพราะ javascript: ก็เป็นลิงก์ได้'], ['ต้องให้ลูกค้าใส่ตัวหนาได้', 'ใช้ตัวกรอง HTML ที่ดูแลอยู่ เช่น DOMPurify อย่าเขียนตัวตัดคำเอง']],
  paths: [{path: '/evil', label: 'ลูกค้ากดลิงก์ค้นหาที่มีคนส่งมา', check: 'โค้ดจากลิงก์ไม่กลายเป็นส่วนหนึ่งของหน้า'}, {path: '/own', label: 'ลูกค้าค้นหาเอง'}],
  before: {text: 'เอาคำค้นไปวางในหน้าเว็บตรงๆ โค้ดที่ซ่อนในลิงก์จึงทำงานในเบราว์เซอร์ของลูกค้า', see: [['bad', 'session ถูกส่งออกไป'], ['ok', 'ค้นหาได้ปกติ']]},
  options: [
    {id: 'escape', best: true, title: 'แปลงให้เป็นข้อความก่อนแสดง', note: 'ใช้วิธีแสดงค่าปกติของ template', result: 'โค้ดในลิงก์กลายเป็นตัวอักษรธรรมดา ไม่ทำงาน', see: [['ok', 'เห็นเป็นข้อความเฉยๆ'], ['ok', 'ค้นหาได้ปกติ']], files: ways.escape[P.id]},
    {id: 'csp', title: 'ใส่ Content-Security-Policy', note: 'ให้เบราว์เซอร์รันเฉพาะ script ของเรา', result: 'script ไม่ทำงานแล้ว แต่ยังฝังฟอร์มหลอกเอารหัสในหน้าเราได้', see: [['bad', 'ฝังฟอร์มปลอมได้'], ['ok', 'ค้นหาได้ปกติ']], files: ways.csp[P.id]},
    {id: 'strip', useless: true, title: 'ตัดคำว่า script ออก', note: 'ลบ tag script จากคำค้น', result: 'ยังมี tag อื่นอีกมากที่รันโค้ดได้ เช่น รูปที่โหลดไม่ขึ้น', see: [['bad', 'ใช้ tag รูปแทนก็ได้ผล'], ['ok', 'ค้นหาได้ปกติ']], files: ways.strip[P.id]}],
  respond(opt, path) {
    const url = host + '/search?q=';
    if (path === '/own') return {url: url + 'แก้วหู', body: page('<h1>ค้นหา</h1><p>ผลการค้นหา แก้วหู</p><div class="card"><b>แก้วหู</b> 590 บาท</div>', 'มานี'), line: 'ค้น แก้วหู: <p>ผลการค้นหา แก้วหู</p>'};
    const img = '<img src=x onerror=…>';
    if (opt === 'escape') return {url: url + '<img…', body: page(`<h1>ค้นหา</h1><p>ผลการค้นหา ${img.replace('<', '&lt;')}</p><p>ไม่พบสินค้า</p>`, 'มานี'), line: '<p>ผลการค้นหา &lt;img src=x onerror=…&gt;</p>'};
    if (opt === 'csp') return {url: url + '<form…', bad: true, body: page('<h1>ค้นหา</h1><p>ผลการค้นหา</p><div class="card"><mark>กรุณาเข้าสู่ระบบอีกครั้ง</mark><label>รหัสผ่าน<i></i></label></div>', 'มานี'), line: 'Content-Security-Policy: script-src \'self\'\n<p>ผลการค้นหา <form action="https://evil.example">…</form></p>'};
    return {url: url + '<img…', bad: true, body: page('<h1>ค้นหา</h1><p>ผลการค้นหา</p><div class="card"><mark>script ที่ฝังมากำลังทำงาน</mark><br>ส่ง session ไปที่ evil.example</div>', 'มานี'), line: `<p>ผลการค้นหา ${img}</p>`};
  },
  leaks: /<img src=x onerror=…>|<form action=.*<\/form>/g}));
})();
