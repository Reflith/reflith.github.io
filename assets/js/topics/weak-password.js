/* หัวข้อ: ตั้งรหัสผ่านง่ายๆ ได้  ผลคัดจากการรันโค้ดชุดเดียวกันกับรายการรหัสที่เตรียมไว้ */
(() => {
const {diff, code, topic} = window.SHOP;
const ways = {
  leaked: {
    next: [diff('app/register/route.js')`
+async function leaked(password) {
+  const sha1 = createHash('sha1').update(password).digest('hex').toUpperCase();
+  const list = await fetch('https://api.pwnedpasswords.com/range/' + sha1.slice(0, 5));
+  return (await list.text()).includes(sha1.slice(5));
+}
-if (password.length < 6) return new Response(null, { status: 422 });
+if (password.length < 12 || await leaked(password)) return new Response(null, { status: 422 });`],
    fastapi: [diff('routers/register.py')`
+def leaked(password: str) -> bool:
+    sha1 = hashlib.sha1(password.encode()).hexdigest().upper()
+    return sha1[5:] in httpx.get(f'https://api.pwnedpasswords.com/range/{sha1[:5]}').text
-if len(password) < 6:
+if len(password) < 12 or leaked(password):
    raise HTTPException(422)`],
    laravel: [diff('RegisterController.php')`
$request->validate([
-    'password' => ['required', 'min:6'],
+    'password' => ['required', Password::min(12)->uncompromised()],
]);`],
    express: [diff('routes/register.js')`
+async function leaked(password) {
+  const sha1 = crypto.createHash('sha1').update(password).digest('hex').toUpperCase();
+  const list = await fetch('https://api.pwnedpasswords.com/range/' + sha1.slice(0, 5));
+  return (await list.text()).includes(sha1.slice(5));
+}
-if (password.length < 6) return res.sendStatus(422);
+if (password.length < 12 || await leaked(password)) return res.sendStatus(422);`],
    spring: [diff('RegisterController.java')`
+private final CompromisedPasswordChecker checker = new HaveIBeenPwnedRestApiPasswordChecker();

-if (password.length() < 6)
+if (password.length() < 12 || checker.check(password).isCompromised())
    return ResponseEntity.unprocessableEntity().build();`],
    aspnet: [diff('Program.cs')`
+async Task<bool> Leaked(string password, HttpClient http) {
+    var sha1 = Convert.ToHexString(SHA1.HashData(Encoding.UTF8.GetBytes(password)));
+    var list = await http.GetStringAsync($"https://api.pwnedpasswords.com/range/{sha1[..5]}");
+    return list.Contains(sha1[5..]);
+}
-if (password.Length < 6) return Results.UnprocessableEntity();
+if (password.Length < 12 || await Leaked(password, http)) return Results.UnprocessableEntity();`]},
  rule: {
    next: [diff('app/register/route.js')`
-if (password.length < 6) return new Response(null, { status: 422 });
+const strong = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w]).{8,}$/;
+if (!strong.test(password)) return new Response(null, { status: 422 });`],
    fastapi: [diff('routers/register.py')`
-if len(password) < 6:
+if not re.fullmatch(r'(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w]).{8,}', password):
    raise HTTPException(422)`],
    laravel: [diff('RegisterController.php')`
-'password' => ['required', 'min:6'],
+'password' => ['required', Password::min(8)->mixedCase()->numbers()->symbols()],`], express: [diff('routes/register.js')`
-if (password.length < 6) return res.sendStatus(422);
+const strong = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w]).{8,}$/;
+if (!strong.test(password)) return res.sendStatus(422);`], spring: [diff('RegisterController.java')`
-if (password.length() < 6)
+if (!password.matches("(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^\\w]).{8,}"))
    return ResponseEntity.unprocessableEntity().build();`], aspnet: [diff('Program.cs')`
-if (password.Length < 6) return Results.UnprocessableEntity();
+var strong = new Regex(@"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w]).{8,}$");
+if (!strong.IsMatch(password)) return Results.UnprocessableEntity();`]}};
const trap = {
  next: ['ต่อรายการรหัสที่หลุดไม่ได้', 'โค้ดนี้จะ error ให้เลือกว่าจะปล่อยผ่านหรือไม่ให้ตั้งรหัส แล้วเขียนรองรับไว้'],
  fastapi: ['เช็กแค่ความยาวใน model', '<code>Field(min_length=12)</code> ช่วยเรื่องความยาว แต่ยังต้องเทียบรายการรหัสที่หลุดเองอยู่ดี'],
  laravel: ['ต่อรายการรหัสที่หลุดไม่ได้', '<code>uncompromised()</code> จะปล่อยให้ผ่านถ้าเครื่องออกอินเทอร์เน็ตไม่ได้ ให้เปิดทางไปที่ api.pwnedpasswords.com แล้วลองจริง'],
  express: ['ต่อรายการรหัสที่หลุดไม่ได้', 'โค้ดนี้จะ error ให้เลือกว่าจะปล่อยผ่านหรือไม่ให้ตั้งรหัส แล้วเขียนรองรับไว้'],
  spring: ['ต่อรายการรหัสที่หลุดไม่ได้', 'ตัวเช็กของ Spring Security จะปล่อยให้ผ่าน ให้เปิดทางออกไปที่ api.pwnedpasswords.com แล้วลองจริง'],
  aspnet: ['ใช้ ASP.NET Core Identity', 'ย้ายการเช็กนี้ไปไว้ใน <code>IPasswordValidator</code> จะได้ใช้ทั้งตอนสมัครและตอนเปลี่ยนรหัส']};
topic('weak-password', code, P => ({
  title: 'ตั้งรหัสผ่านง่ายๆ ได้',
  todo: [['หาทุกจุดที่ตั้งรหัสได้ ทั้งสมัคร เปลี่ยนรหัส ลืมรหัส และหน้าที่แอดมินตั้งให้'], P.apply, ['ลองตั้ง 123456 และ P@ssw0rd1234 ต้องไม่ผ่านทั้งคู่'], ['ให้ลูกค้าเก่าที่รหัสอ่อนเปลี่ยนตอน login ครั้งถัดไป']],
  notes: [trap[P.id], ['ส่งรหัสของลูกค้าออกไปข้างนอกไหม', 'ไม่ได้ส่ง ส่งแค่ 5 ตัวแรกของค่า SHA-1 แล้วเอารายการที่ได้มาเทียบเอง'], ['ห้ามวางรหัสจากโปรแกรมเก็บรหัส', 'อย่าบล็อกการวาง และรับได้อย่างน้อย 64 ตัว คนจะได้ใช้รหัสยาวๆ']],
  paths: [{path: '/common', label: 'ตั้งรหัสที่คนใช้กันเยอะ', check: 'รหัสที่เดาง่ายตั้งไม่ได้'}, {path: '/long', label: 'ตั้งรหัสยาวที่จำง่าย'}],
  before: {text: 'ขอแค่ 6 ตัวอักษร รหัสแรกๆ ที่คนโจมตีลองจึงใช้ได้จริง', see: [['bad', 'ตั้งได้ทั้งสามแบบ'], ['ok', 'ตั้งได้']]},
  options: [
    {id: 'leaked', best: true, title: 'ยาว 12 ตัว และไม่เคยหลุด', note: 'เทียบกับรายการรหัสที่เคยหลุดทั่วโลก', result: 'รหัสที่เดาง่ายตั้งไม่ได้ ส่วนรหัสยาวที่จำง่ายตั้งได้', see: [['ok', 'ไม่ผ่านทั้งสามแบบ'], ['ok', 'ตั้งได้']], files: ways.leaked[P.id]},
    {id: 'rule', title: 'บังคับตัวใหญ่ ตัวเลข สัญลักษณ์', note: 'อย่างน้อย 8 ตัว', result: 'คนเลี่ยงด้วยรูปแบบเดิมๆ เช่น P@ssw0rd1234 ซึ่งหลุดไปนานแล้ว', see: [['bad', 'P@ssw0rd1234 ยังผ่าน'], ['warn', 'รหัสที่ดีกลับไม่ผ่าน']], files: ways.rule[P.id]},
    {id: 'meter', useless: true, title: 'โชว์แถบความแข็งแรง', note: 'บอกสีแดงเหลืองเขียวตอนพิมพ์', result: 'เตือนเฉยๆ ไม่ได้ห้าม server ยังรับเหมือนเดิม', see: [['bad', 'เตือนแล้วก็ยังตั้งได้'], ['ok', 'ตั้งได้']], files: [diff('public/register.js')`
+password.oninput = () => {
+  meter.value = score(password.value);
+};`]}],
  respond(opt, path) {
    const pass = path === '/long' ? [['kaeo-din-phao-khao-yai', opt !== 'rule']] : [['123456', !opt || opt === 'meter'], ['password1', !opt || opt === 'meter'], ['P@ssw0rd1234', opt !== 'leaked']];
    return {url: 'shop.example.com/register', bad: path === '/common' && pass.some(p => p[1]), text: pass.map(([p, ok]) => `${p}\n  ${ok ? '200 ตั้งรหัสแล้ว' : '422 ใช้รหัสนี้ไม่ได้'}${opt === 'meter' && path === '/common' ? '  (แถบสีแดง)' : ''}`).join('\n\n')};
  },
  leaks: /(?:123456|password1|P@ssw0rd1234)(?=\n {2}200)/g}));
})();
