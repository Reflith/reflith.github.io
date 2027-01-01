/* หัวข้อ: สั่งให้ server ไปเปิดลิงก์ภายใน (SSRF)  การปฏิเสธคัดจากการรันโค้ดชุดเดียวกัน ส่วนคำตอบของ cloud เขียนตามเอกสารของ AWS */
(() => {
const {diff, code, topic} = window.SHOP;
const ways = {
  allow: {
    next: [diff('app/avatar/route.js')`
+const ALLOWED = new Set(['images.example.com']);
-const image = await fetch(body.url);
+const url = new URL(body.url);
+if (url.protocol !== 'https:' || !ALLOWED.has(url.hostname))
+  return new Response(null, { status: 400 });
+const image = await fetch(url, { redirect: 'error' });`],
    fastapi: [diff('routers/avatar.py')`
+ALLOWED = {'images.example.com'}
-image = httpx.get(url, follow_redirects=True)
+to = urlsplit(url)
+if to.scheme != 'https' or to.hostname not in ALLOWED:
+    raise HTTPException(400)
+image = httpx.get(url)   # ค่าตั้งต้นไม่ตาม redirect`],
    laravel: [diff('AvatarController.php')`
-return Http::get($request->url)->body();
+$request->validate(['url' => 'required|url:https']);
+abort_unless(in_array(parse_url($request->url, PHP_URL_HOST), ['images.example.com'], true), 400);
+return Http::withoutRedirecting()->get($request->url)->body();`],
    express: [diff('routes/avatar.js')`
+const ALLOWED = new Set(['images.example.com']);
-const image = await fetch(req.body.url);
+const url = new URL(req.body.url);
+if (url.protocol !== 'https:' || !ALLOWED.has(url.hostname)) return res.sendStatus(400);
+const image = await fetch(url, { redirect: 'error' });`],
    spring: [diff('AvatarController.java')`
+private static final Set<String> ALLOWED = Set.of("images.example.com");
var uri = URI.create(url);
+if (!"https".equals(uri.getScheme()) || !ALLOWED.contains(uri.getHost()))
+    return ResponseEntity.badRequest().build();
-return ResponseEntity.ok(uri.toURL().openStream().readAllBytes());
+return ResponseEntity.ok(http.send(HttpRequest.newBuilder(uri).build(), BodyHandlers.ofByteArray()).body());`],
    aspnet: [diff('Program.cs')`
+var allowed = new[] { "images.example.com" };
-return Results.Bytes(await http.GetByteArrayAsync(url));
+if (!Uri.TryCreate(url, UriKind.Absolute, out var uri)
+    || uri.Scheme != "https" || !allowed.Contains(uri.Host)) return Results.BadRequest();
+return Results.Bytes(await http.GetByteArrayAsync(uri));   // http ตั้ง AllowAutoRedirect = false`]},
  block: {
    next: [diff('app/avatar/route.js')`
+const { address } = await dns.lookup(new URL(body.url).hostname);
+if (isPrivate(address)) return new Response(null, { status: 400 });
const image = await fetch(body.url);`],
    fastapi: [diff('routers/avatar.py')`
+ip = ipaddress.ip_address(socket.gethostbyname(urlsplit(url).hostname))
+if not ip.is_global:
+    raise HTTPException(400)
image = httpx.get(url, follow_redirects=True)`],
    laravel: [diff('AvatarController.php')`
+$ip = gethostbyname(parse_url($request->url, PHP_URL_HOST));
+abort_unless(filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE), 400);
return Http::get($request->url)->body();`], express: [diff('routes/avatar.js')`
+const { address } = await dns.lookup(new URL(req.body.url).hostname);
+if (isPrivate(address)) return res.sendStatus(400);
const image = await fetch(req.body.url);`], spring: [diff('AvatarController.java')`
+var ip = InetAddress.getByName(uri.getHost());
+if (ip.isSiteLocalAddress() || ip.isLoopbackAddress() || ip.isLinkLocalAddress())
+    return ResponseEntity.badRequest().build();`], aspnet: [diff('Program.cs')`
+var ip = (await Dns.GetHostAddressesAsync(new Uri(url).Host))[0];
+if (IsPrivate(ip)) return Results.BadRequest();`]},
  word: {
    next: [diff('app/avatar/route.js')`
+if (/localhost|127\.0\.0\.1/.test(body.url)) return new Response(null, { status: 400 });`],
    fastapi: [diff('routers/avatar.py')`
+if 'localhost' in url or '127.0.0.1' in url:
+    raise HTTPException(400)`],
    laravel: [diff('AvatarController.php')`
+abort_if(Str::contains($request->url, ['localhost', '127.0.0.1']), 400);`], express: [diff('routes/avatar.js')`
+if (/localhost|127\.0\.0\.1/.test(req.body.url)) return res.sendStatus(400);`], spring: [diff('AvatarController.java')`
+if (url.contains("localhost") || url.contains("127.0.0.1")) return ResponseEntity.badRequest().build();`], aspnet: [diff('Program.cs')`
+if (url.Contains("localhost") || url.Contains("127.0.0.1")) return Results.BadRequest();`]}};
const trap = {
  next: ['รูปผ่าน <code>next/image</code>', 'ตั้ง <code>remotePatterns</code> เป็น <code>**</code> เท่ากับให้ server ไปเปิดรูปจากทุกเว็บ ให้ใส่ชื่อเว็บทีละชื่อ'],
  fastapi: ['<code>requests</code> ตาม redirect ให้เอง', 'ต่างจาก httpx ถ้าใช้ <code>requests</code> ต้องใส่ <code>allow_redirects=False</code>'],
  laravel: ['<code>file_get_contents($url)</code>', 'เปิดได้ทั้ง http และ file:// ให้ใช้ <code>Http</code> แทนเสมอ'],
  express: ['เช็กข้อความแทนการแยก URL', 'ให้ใช้ <code>new URL()</code> แล้วเทียบ hostname เพราะ URL เขียนได้หลายแบบมาก'],
  spring: ['<code>url.openStream()</code>', 'เปิดได้ทั้ง http และ file:// และวิ่งตาม redirect เอง ให้ใช้ <code>HttpClient</code> ซึ่งไม่ตาม redirect ถ้าไม่ได้สั่ง'],
  aspnet: ['<code>HttpClient</code> ตาม redirect เอง', 'ต้องตั้ง <code>AllowAutoRedirect = false</code> ที่ handler ไม่อย่างนั้นเว็บในรายชื่อพาไปที่อื่นได้']};
topic('ssrf', code, P => ({
  title: 'สั่งให้ server ไปเปิด<span class="nw">ลิงก์ภายใน</span> (SSRF)',
  todo: [['หาทุกจุดที่ server ไปเปิดลิงก์ให้ เช่น รูปจากลิงก์ webhook ตัวอย่างลิงก์ และการแปลงเป็น PDF'], P.apply, ['ส่งลิงก์ http://169.254.169.254/ และ http://127.0.0.1/ ต้องได้ 400 ทั้งคู่'], ['ถ้าอยู่บน AWS ให้บังคับใช้ IMDSv2 และปิดทางออกของเครื่องไปยังวงที่ไม่จำเป็น']],
  notes: [trap[P.id], ['ต้องรับลิงก์จากทุกเว็บ เช่น webhook', 'แยกไปทำในเครื่องที่เข้าวงในไม่ได้เลย แล้วให้ proxy ขาออกเป็นคนกรอง'], ['DNS เปลี่ยนคำตอบได้', 'ตอนเช็กตอบ IP ภายนอก ตอนเปิดจริงตอบ IP ภายใน การเช็ก IP ก่อนจึงไม่พอ']],
  paths: [{path: '/evil', label: 'ใส่ลิงก์ที่อยู่ภายใน cloud', check: 'เปิดที่อยู่ภายในผ่าน server ไม่ได้'}, {path: '/own', label: 'ใส่ลิงก์รูปโปรไฟล์ตามปกติ'}],
  before: {text: 'server เปิดทุกลิงก์ที่ได้มา คนนอกจึงยืมมือไปดูของที่อยู่หลัง firewall', see: [['bad', 'ได้ key ของ cloud'], ['ok', 'ได้รูป']]},
  options: [
    {id: 'allow', best: true, title: 'เปิดได้เฉพาะเว็บในรายชื่อ', note: 'https เท่านั้น และไม่ตาม redirect', result: 'ที่อยู่อื่นถูกปฏิเสธก่อนที่ server จะต่อออกไป', see: [['ok', 'ตอบ 400'], ['ok', 'ได้รูป']], files: ways.allow[P.id]},
    {id: 'block', title: 'ห้าม IP ภายใน', note: 'แปลงชื่อเป็น IP แล้วเช็กก่อน', result: 'กันแบบตรงๆ ได้ แต่เว็บข้างนอกพา redirect เข้ามาข้างในได้', see: [['bad', 'ใช้ redirect แทนก็ได้ผล'], ['ok', 'ได้รูป']], files: ways.block[P.id]},
    {id: 'word', useless: true, title: 'ห้ามคำว่า localhost', note: 'และห้าม 127.0.0.1', result: 'ที่อยู่ภายในเขียนได้อีกหลายแบบ และ cloud ก็ไม่ได้ใช้ localhost', see: [['bad', 'ได้ key ของ cloud'], ['ok', 'ได้รูป']], files: ways.word[P.id]}],
  respond(opt, path) {
    const url = 'server ของร้าน';
    if (path === '/own') return {url, text: 'url=https://images.example.com/me.jpg\n\nHTTP/1.1 200 OK\nContent-Type: image/jpeg'};
    const meta = 'http://169.254.169.254/latest/meta-data/iam/…';
    if (opt === 'allow') return {url, text: `url=${meta}\n\nHTTP/1.1 400 Bad Request`};
    return {url, bad: true, text: `url=${opt === 'block' ? `https://evil.example/go\n  302 ไปที่ ${meta}` : meta}\n\nHTTP/1.1 200 OK\n{"AccessKeyId":"ASIAEXAMPLE",\n "SecretAccessKey":"…"}`};
  },
  leaks: /\{"AccessKeyId"[^}]*\}/g}));
})();
