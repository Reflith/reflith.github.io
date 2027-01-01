/* หัวข้อ: ลิงก์ของเราพาไปเว็บอื่นได้  ค่า Location คัดจากการรันโค้ดชุดเดียวกัน */
(() => {
const {host, page, diff, code, topic} = window.SHOP;
const ways = {
  path: {
    next: [diff('app/login/route.js')`
-redirect(next);
+const to = new URL(next ?? '/', process.env.BASE_URL);
+redirect(to.origin === process.env.BASE_URL ? to.pathname + to.search : '/');`],
    fastapi: [diff('routers/login.py')`
-return RedirectResponse(next)
+return RedirectResponse(next if re.match(r'/(?![/\\])', next) else '/')`],
    laravel: [diff('LoginController.php')`
-return redirect($request->query('next'));
+$next = (string) $request->query('next', '/');
+return redirect(preg_match('#^/(?![/\\\\])#', $next) ? $next : '/');`],
    express: [diff('routes/login.js')`
-res.redirect(req.query.next);
+const to = new URL(String(req.query.next || '/'), BASE_URL);
+res.redirect(to.origin === BASE_URL ? to.pathname + to.search : '/');`],
    spring: [diff('LoginController.java')`
-return "redirect:" + next;
+return "redirect:" + (next.matches("/(?![/\\\\]).*") ? next : "/");`],
    aspnet: [diff('Program.cs')`
-return Results.Redirect(next);
+return Results.LocalRedirect(next);`]},
  map: {
    next: [diff('app/login/route.js')`
-redirect(next);
+const PAGES = new Map([['orders', '/orders'], ['cart', '/cart']]);
+redirect(PAGES.get(next) ?? '/');`],
    fastapi: [diff('routers/login.py')`
-return RedirectResponse(next)
+PAGES = {'orders': '/orders', 'cart': '/cart'}
+return RedirectResponse(PAGES.get(next, '/'))`],
    laravel: [diff('LoginController.php')`
-return redirect($request->query('next'));
+$pages = ['orders' => '/orders', 'cart' => '/cart'];
+return redirect($pages[$request->query('next')] ?? '/');`], express: [diff('routes/login.js')`
-res.redirect(req.query.next);
+const PAGES = new Map([['orders', '/orders'], ['cart', '/cart']]);
+res.redirect(PAGES.get(req.query.next) ?? '/');`], spring: [diff('LoginController.java')`
-return "redirect:" + next;
+return "redirect:" + Map.of("orders", "/orders", "cart", "/cart").getOrDefault(next, "/");`], aspnet: [diff('Program.cs')`
-return Results.Redirect(next);
+return Results.Redirect(pages.GetValueOrDefault(next, "/"));`]},
  prefix: {
    next: [diff('app/login/route.js')`
+if (!next.startsWith('https://shop.example.com')) return new Response(null, { status: 400 });`],
    fastapi: [diff('routers/login.py')`
+if not next.startswith('https://shop.example.com'):
+    raise HTTPException(400)`],
    laravel: [diff('LoginController.php')`
+abort_unless(str_starts_with($next, 'https://shop.example.com'), 400);`], express: [diff('routes/login.js')`
+if (!next.startsWith('https://shop.example.com')) return res.sendStatus(400);`], spring: [diff('LoginController.java')`
+if (!next.startsWith("https://shop.example.com")) return "redirect:/";`], aspnet: [diff('Program.cs')`
+if (!next.StartsWith("https://shop.example.com")) return Results.BadRequest();`]}};
const trap = {
  next: ['<code>router.push(next)</code>', 'ฝั่งเบราว์เซอร์ก็พาออกไปเว็บอื่นได้ ต้องเช็กแบบเดียวกันก่อนเรียก'],
  fastapi: ['เช็กแค่ว่าเริ่มด้วย /', '<code>//evil.example</code> ก็เริ่มด้วย / แต่เบราว์เซอร์อ่านเป็นเว็บอื่น'],
  laravel: ['<code>redirect()->intended()</code>', 'ใช้ตัวนี้ได้เลยถ้าแค่ต้องการกลับไปหน้าเดิม เพราะ Laravel จำที่อยู่ไว้ใน session ไม่ได้รับจากลิงก์'],
  express: ['เช็กแค่ว่าเริ่มด้วย /', '<code>//evil.example</code> ก็เริ่มด้วย / แต่เบราว์เซอร์อ่านเป็นเว็บอื่น'],
  spring: ['เช็กแค่ว่าเริ่มด้วย /', '<code>//evil.example</code> ก็เริ่มด้วย / แต่เบราว์เซอร์อ่านเป็นเว็บอื่น'],
  aspnet: ['ลูกค้าเจอหน้า error', '<code>LocalRedirect</code> จะตอบ 500 เมื่อเจอที่อยู่ของเว็บอื่น ถ้าอยากพากลับหน้าแรกให้เช็กเองก่อน']};
topic('open-redirect', code, P => ({
  title: 'ลิงก์ของเราพาไป<span class="nw">เว็บอื่นได้</span>',
  todo: [['หาทุกจุดที่รับที่อยู่ปลายทางจากลิงก์ เช่น next, return, url และ callback'], P.apply, ['ลอง https://evil.example, //evil.example และ /\\evil.example ต้องไม่ออกจากเว็บเราทั้งสามแบบ'], ['ถ้าใช้ login กลาง (OAuth) ให้ลงทะเบียน redirect URI แบบเต็ม ไม่ใช้ *']],
  notes: [trap[P.id], ['ต้องพาไปเว็บคู่ค้าจริงๆ', 'เก็บรายชื่อไว้ แล้วแสดงหน้าคั่นบอกว่ากำลังออกจากเว็บเรา'], ['redirect ใน JavaScript', '<code>location.href = params.get(\'next\')</code> โดนเหมือนกัน และรัน javascript: ได้ด้วย']],
  paths: [{path: '/evil', label: 'ลูกค้ากดลิงก์ login ที่ได้จากอีเมล', check: 'login แล้วไม่ถูกพาไปเว็บอื่น'}, {path: '/own', label: 'ลูกค้า login เพื่อดูคำสั่งซื้อ'}],
  before: {text: 'ลิงก์ขึ้นต้นด้วยโดเมนจริงของเรา แต่ login เสร็จแล้วพาไปหน้าปลอม', see: [['bad', 'ไปอยู่ที่หน้าปลอม'], ['ok', 'ไปหน้าคำสั่งซื้อ']]},
  options: [
    {id: 'path', best: true, title: 'รับเฉพาะหน้าในเว็บเรา', note: 'อย่างอื่นพากลับหน้าแรก', result: 'ลิงก์เดิมยังใช้ได้ แต่พาออกไปเว็บอื่นไม่ได้', see: [['ok', P.id === 'aspnet' ? 'ไม่พาไป ตอบ error' : 'กลับหน้าแรกของเรา'], ['ok', 'ไปหน้าคำสั่งซื้อ']], files: ways.path[P.id]},
    {id: 'map', title: 'รับเป็นชื่อหน้าแทนที่อยู่', note: 'next=orders แทน next=/orders', result: 'ไปได้เฉพาะหน้าที่เขียนไว้ในโค้ด', see: [['ok', 'กลับหน้าแรกของเรา'], ['ok', 'ไปหน้าคำสั่งซื้อ']], files: ways.map[P.id]},
    {id: 'prefix', useless: true, title: 'เช็กว่าขึ้นต้นด้วยโดเมนเรา', note: 'ต้องเริ่มด้วย https://shop.example.com', result: 'จดโดเมน shop.example.com.evil.example ก็ขึ้นต้นเหมือนกัน', see: [['bad', 'ไปอยู่ที่หน้าปลอม'], ['ok', 'ไปหน้าคำสั่งซื้อ']], files: ways.prefix[P.id]}],
  respond(opt, path) {
    const to = opt === 'map' ? 'orders' : opt === 'prefix' ? 'https://shop.example.com/orders' : '/orders';
    if (path === '/own') return {url: host + '/orders', body: page('<h1>คำสั่งซื้อของฉัน</h1><div class="card"><b>#1001</b> แก้วหู 590 บาท</div>', 'มานี'), line: `next=${to}\nไปที่ https://${host}/orders`};
    const evil = opt === 'prefix' ? 'https://shop.example.com.evil.example' : 'https://evil.example';
    if (opt === 'path' && P.id === 'aspnet') return {url: host + '/login', body: page('<h1>เกิดข้อผิดพลาด</h1><p>ลิงก์นี้ไม่ถูกต้อง <u>กลับหน้าแรก</u></p>'), line: `next=${evil}\nHTTP/1.1 500 Internal Server Error`};
    if (opt === 'path' || opt === 'map') return {url: host + '/', body: page('<h1>สวัสดีมานี</h1><p>เข้าสู่ระบบแล้ว</p>', 'มานี'), line: `next=${evil}\nไปที่ https://${host}/`};
    return {url: evil.slice(8) + '/login', bad: true, body: page('<h1>เข้าสู่ระบบ</h1><p><mark>รหัสผ่านไม่ถูกต้อง ลองอีกครั้ง</mark></p><label>รหัสผ่าน<i></i></label>'), line: `next=${evil}\nไปที่ ${evil}`};
  },
  leaks: /ไปที่ https:\/\/\S*evil\.example/g}));
})();
