/* หัวข้อ: รู้ได้ว่าอีเมลไหนเป็นสมาชิก  เวลาที่ตอบวัดจากการรันโค้ดชุดเดียวกันบนเครื่องเดียว */
(() => {
const {diff, code, topic} = window.SHOP;
const say = {
  next: ['return new Response(', ', { status: 401 });'], fastapi: ['raise HTTPException(401, ', ')'],
  laravel: ["return back()->withErrors(['email' => ", "]);"], express: ['return res.status(401).send(', ');'], spring: ['return ResponseEntity.status(401).body(', ');'], aspnet: ['return Results.Text(', ', statusCode: 401);']};
const q = {next: "'", fastapi: "'", laravel: "'", express: "'", spring: '"', aspnet: '"'};
const ways = {
  same: {
    next: [diff('app/login/route.js')`
+const DUMMY = await argon2.hash(crypto.randomUUID());
-if (!user) return new Response('ไม่พบอีเมลนี้', { status: 404 });
-if (!await argon2.verify(user.password, password))
-  return new Response('รหัสผ่านผิด', { status: 401 });
+const ok = await argon2.verify(user?.password ?? DUMMY, password);
+if (!user || !ok) return new Response('อีเมลหรือรหัสผ่านไม่ถูกต้อง', { status: 401 });`],
    fastapi: [diff('routers/login.py')`
+DUMMY = password_hash.hash(secrets.token_hex())
-if user is None:
-    raise HTTPException(404, 'ไม่พบอีเมลนี้')
-if not password_hash.verify(password, user.password):
-    raise HTTPException(401, 'รหัสผ่านผิด')
+ok = password_hash.verify(password, user.password if user else DUMMY)
+if user is None or not ok:
+    raise HTTPException(401, 'อีเมลหรือรหัสผ่านไม่ถูกต้อง')`],
    laravel: [diff('config/auth.php')`
return [
+    'dummy_hash' => '$2y$12$0GdIgm3pjQQUFnRjYbGBJ.adEM0cNSAmPghdNrdP22XUfA1wRE3c.',   // สร้างจาก Hash::make(Str::random())
`, diff('LoginController.php')`
$user = User::where('email', $request->email)->first();
-if (! $user) return back()->withErrors(['email' => 'ไม่พบอีเมลนี้']);
-if (! Hash::check($request->password, $user->password))
-    return back()->withErrors(['email' => 'รหัสผ่านผิด']);
+$ok = Hash::check($request->password, $user?->password ?? config('auth.dummy_hash'));
+if (! $user || ! $ok)
+    return back()->withErrors(['email' => 'อีเมลหรือรหัสผ่านไม่ถูกต้อง']);`],
    express: [diff('routes/login.js')`
+const DUMMY = await argon2.hash(crypto.randomUUID());
-if (!user) return res.status(404).send('ไม่พบอีเมลนี้');
-if (!await argon2.verify(user.password, req.body.password))
-  return res.status(401).send('รหัสผ่านผิด');
+const ok = await argon2.verify(user?.password ?? DUMMY, req.body.password);
+if (!user || !ok) return res.status(401).send('อีเมลหรือรหัสผ่านไม่ถูกต้อง');`],
    spring: [diff('LoginController.java')`
+private final String dummy = encoder.encode(UUID.randomUUID().toString());
-if (user == null) return ResponseEntity.status(404).body("ไม่พบอีเมลนี้");
-if (!encoder.matches(password, user.password))
-    return ResponseEntity.status(401).body("รหัสผ่านผิด");
+boolean ok = encoder.matches(password, user != null ? user.password : dummy);
+if (user == null || !ok)
+    return ResponseEntity.status(401).body("อีเมลหรือรหัสผ่านไม่ถูกต้อง");`],
    aspnet: [diff('Program.cs')`
+var dummy = hasher.HashPassword(null, Guid.NewGuid().ToString());
-if (user == null) return Results.Text("ไม่พบอีเมลนี้", statusCode: 404);
-if (hasher.VerifyHashedPassword(user, user.Password, password) == Failed)
-    return Results.Text("รหัสผ่านผิด", statusCode: 401);
+var ok = hasher.VerifyHashedPassword(user, user?.Password ?? dummy, password) != Failed;
+if (user == null || !ok)
+    return Results.Text("อีเมลหรือรหัสผ่านไม่ถูกต้อง", statusCode: 401);`]}};
const file = {next: 'app/login/route.js', fastapi: 'routers/login.py', laravel: 'LoginController.php', express: 'routes/login.js', spring: 'LoginController.java', aspnet: 'Program.cs'};
const time = {next: ['0.038', '0.002'], fastapi: ['0.036', '0.001'], laravel: ['0.203', '0.008'], express: ['0.038', '0.001'], spring: ['0.064', '0.002'], aspnet: ['0.055', '0.001']};
const trap = {
  next: ['หลุดจาก status ด้วย', 'ข้อความเหมือนกันแต่ตอบ 404 กับ 401 ก็ยังแยกออก ต้องเหมือนกันทั้งหมด'],
  fastapi: ['หลุดจาก status ด้วย', 'ข้อความเหมือนกันแต่ตอบ 404 กับ 401 ก็ยังแยกออก ต้องเหมือนกันทั้งหมด'],
  laravel: ['ใช้ <code>Auth::attempt()</code> อยู่แล้ว', 'Laravel หน่วงเวลาให้เท่ากันเอง ปัญหามักเกิดตอนเขียนการเช็กเอง'],
  express: ['หลุดจาก status ด้วย', 'ข้อความเหมือนกันแต่ตอบ 404 กับ 401 ก็ยังแยกออก ต้องเหมือนกันทั้งหมด'],
  spring: ['ใช้ <code>DaoAuthenticationProvider</code> อยู่แล้ว', 'Spring Security เทียบกับ hash หลอกให้เอง ปัญหามักเกิดตอนเขียนการเช็กเอง'],
  aspnet: ['<code>SignInManager</code> กับบัญชีที่ไม่มี', 'ตอบเร็วกว่าบัญชีที่มีอยู่จริง ถ้าต้องการปิดให้สนิทให้เทียบกับ hash หลอกด้วย']};
topic('user-enum', code, P => ({
  title: 'รู้ได้ว่าอีเมลไหน<span class="nw">เป็นสมาชิก</span>',
  todo: [['ไล่ดูหน้า login, สมัครสมาชิก, ลืมรหัสผ่าน และ API ที่รับอีเมล'], P.apply, ['ลองอีเมลที่มีกับไม่มีอย่างละ 10 ครั้ง ข้อความ status และเวลาเฉลี่ยต้องไม่ต่างกัน'], ['จำกัดจำนวนครั้งต่อ IP ด้วย จะได้ไล่ลองทั้งรายชื่อไม่ไหว']],
  notes: [trap[P.id], ['หน้าลืมรหัสผ่านและหน้าสมัคร', 'ตอบว่า "ถ้ามีบัญชีนี้ เราส่งอีเมลให้แล้ว" เหมือนกันทุกกรณี แล้วบอกรายละเอียดในอีเมลแทน'], ['ลูกค้าบ่นว่าไม่รู้ว่าผิดตรงไหน', 'ใส่ลิงก์ลืมรหัสผ่านไว้ข้างข้อความ ช่วยได้โดยไม่ต้องบอกว่าอีเมลมีอยู่ไหม']],
  paths: [{path: '/in', label: 'ลองอีเมลที่เป็นสมาชิก'}, {path: '/out', label: 'ลองอีเมลที่ไม่ได้เป็นสมาชิก', check: 'แยกไม่ออกว่าอีเมลไหนมีบัญชี'}],
  before: {text: 'ข้อความบอกตรงๆ ว่าอีเมลนี้มีบัญชีหรือไม่ ไล่ลองได้ทั้งรายชื่อ', see: [['bad', 'รู้ว่าเป็นสมาชิก'], ['bad', 'รู้ว่าไม่ใช่สมาชิก']]},
  options: [
    {id: 'same', best: true, title: 'ตอบเหมือนกันทั้งข้อความและเวลา', note: 'เทียบรหัสกับ hash หลอกเมื่อไม่มีบัญชี', result: 'ดูจากคำตอบแล้วแยกไม่ออก', see: [['ok', 'ตอบเหมือนกัน'], ['ok', 'ตอบเหมือนกัน']], files: ways.same[P.id]},
    {id: 'text', title: 'ใช้ข้อความเดียวกัน', note: 'แก้แค่ข้อความ', result: 'อ่านข้อความแล้วไม่รู้ แต่จับเวลาแล้วยังรู้', see: [['warn', 'ตอบช้ากว่า'], ['bad', 'ตอบเร็วผิดปกติ']], files: [{name: file[P.id], lines: [`-${say[P.id][0].replace('401', '404')}${q[P.id]}ไม่พบอีเมลนี้${q[P.id]}${say[P.id][1].replace('401', '404')}`, `-${say[P.id][0]}${q[P.id]}รหัสผ่านผิด${q[P.id]}${say[P.id][1]}`, `+${say[P.id][0]}${q[P.id]}อีเมลหรือรหัสผ่านไม่ถูกต้อง${q[P.id]}${say[P.id][1]}   // ทั้งสองจุด`]}]},
    {id: 'code', useless: true, title: 'เปลี่ยนข้อความเป็นรหัส', note: 'E101 กับ E102 แทนข้อความ', result: 'ลองครั้งเดียวก็รู้ว่ารหัสไหนแปลว่าอะไร', see: [['bad', 'E102 คือเป็นสมาชิก'], ['bad', 'E101 คือไม่ใช่สมาชิก']], files: [{name: file[P.id], lines: [`-${say[P.id][0]}${q[P.id]}ไม่พบอีเมลนี้${q[P.id]}${say[P.id][1]}`, `+${say[P.id][0]}${q[P.id]}E101${q[P.id]}${say[P.id][1]}`, `-${say[P.id][0]}${q[P.id]}รหัสผ่านผิด${q[P.id]}${say[P.id][1]}`, `+${say[P.id][0]}${q[P.id]}E102${q[P.id]}${say[P.id][1]}`]}]}],
  respond(opt, path) {
    const i = path === '/in' ? 0 : 1, mail = ['manee@example.com', 'nobody@example.com'][i], same = opt === 'same';
    const msg = same || opt === 'text' ? 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' : opt === 'code' ? ['E102', 'E101'][i] : ['รหัสผ่านผิด', 'ไม่พบอีเมลนี้'][i];
    return {url: 'shop.example.com/login', bad: !same && (i === 1 || opt !== 'text'), text: `$ curl -d "email=${mail}" \\\n  -d "password=x" …/login\n\n${msg}\n\nใช้เวลา ${time[P.id][same ? 0 : i]} วินาที`, line: `${mail}: ${msg} (${time[P.id][same ? 0 : i]} วินาที)`};
  },
  leaks: /next|fastapi|express|aspnet/.test(P.id) ? /ไม่พบอีเมลนี้|รหัสผ่านผิด|E10[12]|0\.001 วินาที/g : P.id === 'spring' ? /ไม่พบอีเมลนี้|รหัสผ่านผิด|E10[12]|0\.002 วินาที/g : /ไม่พบอีเมลนี้|รหัสผ่านผิด|E10[12]|0\.008 วินาที/g}));
})();
