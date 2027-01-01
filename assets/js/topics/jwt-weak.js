/* หัวข้อ: ปลอม JWT ได้เพราะกุญแจเดาง่าย  ผลคัดจากการรันโค้ดชุดเดียวกัน */
(() => {
const {diff, code, topic} = window.SHOP;
const weak = 'clay-shop-jwt-secret-key-change-me-2026';
const ways = {
  strong: {
    next: [diff('lib/auth.js')`
-const SECRET = new TextEncoder().encode('clay-shop-jwt-secret-key-change-me-2026');
+const SECRET = new TextEncoder().encode(process.env.JWT_SECRET);   // openssl rand -hex 32
-const { payload } = await jwtVerify(token, SECRET);
+const { payload } = await jwtVerify(token, SECRET, { algorithms: ['HS256'] });`],
    fastapi: [diff('auth.py')`
-SECRET = 'clay-shop-jwt-secret-key-change-me-2026'
+SECRET = os.environ['JWT_SECRET']   # openssl rand -hex 32
claims = jwt.decode(token, SECRET, algorithms=['HS256'])`],
    laravel: [diff('.env')`
-JWT_SECRET=clay-shop-jwt-secret-key-change-me-2026
+JWT_SECRET=<ผลจาก openssl rand -hex 32>`],
    express: [diff('auth.js')`
-const SECRET = 'clay-shop-jwt-secret-key-change-me-2026';
+const SECRET = process.env.JWT_SECRET;   // openssl rand -hex 32
-const claims = jwt.verify(token, SECRET);
+const claims = jwt.verify(token, SECRET, { algorithms: ['HS256'] });`],
    spring: [diff('application.properties')`
-jwt.secret=clay-shop-jwt-secret-key-change-me-2026
+jwt.secret=\${JWT_SECRET}`],
    aspnet: [diff('appsettings.json')`
{
-  "Jwt": { "Key": "clay-shop-jwt-secret-key-change-me-2026" }
}`, diff('Program.cs')`
builder.Services.AddAuthentication().AddJwtBearer(o => o.TokenValidationParameters = new() {
-    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(config["Jwt:Key"])),
+    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(
+        Environment.GetEnvironmentVariable("JWT_SECRET"))),
+    ValidAlgorithms = new[] { "HS256" },
});`]},
  expire: {
    next: [diff('app/login/route.js')`
-const token = await new SignJWT({ role }).setProtectedHeader({ alg: 'HS256' }).sign(SECRET);
+const token = await new SignJWT({ role }).setProtectedHeader({ alg: 'HS256' })
+  .setExpirationTime('15m').sign(SECRET);`],
    fastapi: [diff('routers/login.py')`
-claims = {'sub': str(user.id), 'role': user.role}
+claims = {'sub': str(user.id), 'role': user.role,
+          'exp': datetime.now(UTC) + timedelta(minutes=15)}`],
    laravel: [diff('LoginController.php')`
-$claims = ['sub' => $user->id, 'role' => $user->role];
+$claims = ['sub' => $user->id, 'role' => $user->role, 'exp' => time() + 900];`], express: [diff('routes/login.js')`
-jwt.sign({ sub: user.id, role: user.role }, SECRET);
+jwt.sign({ sub: user.id, role: user.role }, SECRET, { expiresIn: '15m' });`], spring: [diff('LoginController.java')`
var claims = JwtClaimsSet.builder().subject(user.id).claim("role", user.role)
-    .build();
+    .expiresAt(Instant.now().plus(15, ChronoUnit.MINUTES)).build();`], aspnet: [diff('Program.cs')`
-new JwtSecurityToken(claims: claims, signingCredentials: creds);
+new JwtSecurityToken(claims: claims, signingCredentials: creds, expires: DateTime.UtcNow.AddMinutes(15));`]},
  encode: {
    next: [diff('app/login/route.js')`
-return Response.json({ token });
+return Response.json({ token: btoa(token) });`],
    fastapi: [diff('routers/login.py')`
-return {'token': token}
+return {'token': base64.b64encode(token.encode()).decode()}`],
    laravel: [diff('LoginController.php')`
-return ['token' => $jwt];
+return ['token' => base64_encode($jwt)];`], express: [diff('routes/login.js')`
-res.json({ token });
+res.json({ token: Buffer.from(token).toString('base64') });`], spring: [diff('LoginController.java')`
-return Map.of("token", jwt);
+return Map.of("token", Base64.getEncoder().encodeToString(jwt.getBytes()));`], aspnet: [diff('Program.cs')`
-return Results.Ok(new { token });
+return Results.Ok(new { token = Convert.ToBase64String(Encoding.UTF8.GetBytes(token)) });`]}};
const trap = {
  next: ['<code>decodeJwt()</code> ของ jose', 'แค่อ่านข้างใน ไม่ได้ตรวจลายเซ็น ต้องใช้ <code>jwtVerify()</code> เท่านั้น'],
  fastapi: ['<code>verify_signature: False</code>', 'มักใส่ไว้ตอนทดลองแล้วลืมเอาออก เท่ากับไม่ได้ตรวจอะไรเลย'],
  laravel: ['กุญแจสั้นแล้วขึ้น error', 'php-jwt 7 ไม่รับกุญแจที่สั้นกว่า 32 ตัวแล้ว แต่ยังไม่รู้ว่ากุญแจยาวๆ นั้นเดาง่ายหรือไม่'],
  express: ['<code>jwt.decode()</code>', 'แค่อ่านข้างใน ไม่ได้ตรวจลายเซ็น ต้องใช้ <code>jwt.verify()</code> เท่านั้น'],
  spring: ['เชื่อสิทธิ์จาก token อย่างเดียว', 'งานสำคัญ เช่น คืนเงิน ให้เช็กสิทธิ์ล่าสุดจากฐานข้อมูลด้วย'],
  aspnet: ['<code>ValidateIssuer = false</code>', 'ถ้ามีหลายระบบใช้กุญแจเดียวกัน ให้เปิดการเช็ก issuer และ audience ด้วย']};
topic('jwt-weak', code, P => ({
  title: 'ปลอม JWT ได้',
  todo: [['สร้างกุญแจใหม่ด้วยการสุ่ม แยกกันทุกระบบและทุก environment', 'openssl rand -hex 32'], P.apply, ['token เก่าจะใช้ไม่ได้ทั้งหมด ลูกค้าต้อง login ใหม่ ให้เลือกเวลาที่คนใช้น้อย'], ['ลบกุญแจเก่าออกจากโค้ดและประวัติ git']],
  notes: [trap[P.id], ['ข้อมูลใน JWT อ่านได้ทุกคน', 'ลายเซ็นกันแก้ แต่ไม่ได้กันอ่าน อย่าใส่เบอร์โทรหรือเลขบัตรไว้ข้างใน'], ['หลายบริการต้องตรวจ token', 'ใช้กุญแจคู่แบบ RS256 หรือ ES256 บริการอื่นจะมีแค่กุญแจสำหรับตรวจ ปลอมเองไม่ได้']],
  paths: [{path: '/forge', label: 'ปิติปลอม token เป็นแอดมิน', check: 'token ที่ปลอมใช้ไม่ได้'}, {path: '/me', label: 'มานีใช้ token ที่ได้จากการ login'}],
  before: {text: 'กุญแจเป็นคำจากตัวอย่างในเน็ต เดาได้จาก token ใบเดียวโดยไม่ต้องยุ่งกับ server', see: [['bad', 'กลายเป็นแอดมิน'], ['ok', 'ใช้งานได้ปกติ']]},
  options: [
    {id: 'strong', best: true, title: 'ใช้กุญแจสุ่ม และเก็บนอกโค้ด', note: 'ยาว 32 byte และล็อกวิธีเซ็นไว้', result: 'เดากุญแจไม่ได้ token ที่ปลอมจึงไม่ผ่านการตรวจ', see: [['ok', 'ลายเซ็นไม่ถูกต้อง'], ['ok', 'ใช้งานได้ปกติ']], files: ways.strong[P.id]},
    {id: 'expire', title: 'ให้ token หมดอายุใน 15 นาที', note: 'ควรทำคู่กัน', result: 'token ที่หลุดใช้ได้ไม่นาน แต่คนที่รู้กุญแจตั้งวันหมดอายุเองได้', see: [['bad', 'กลายเป็นแอดมิน'], ['ok', 'ใช้งานได้ปกติ']], files: ways.expire[P.id]},
    {id: 'encode', useless: true, title: 'แปลง token เป็น base64 อีกชั้น', note: 'หวังว่าจะอ่านไม่ออก', result: 'base64 ไม่ใช่การเข้ารหัส แปลงกลับได้ทันที', see: [['bad', 'กลายเป็นแอดมิน'], ['ok', 'ใช้งานได้ปกติ']], files: ways.encode[P.id]}],
  respond(opt, path) {
    if (path === '/me') return {url: 'แอปของมานี', text: 'GET /me\nAuthorization: Bearer eyJhbGci…\n\nHTTP/1.1 200 OK\n{"sub":"2","role":"customer"}'};
    const won = opt !== 'strong', claims = `{"sub":"3","role":"admin"${opt === 'expire' ? ',"exp":"ปี 2099"' : ''}}`;
    return {url: 'เครื่องของปิติ', bad: won, text: `กุญแจที่ลอง: ${weak}\n${won ? 'ตรงกับลายเซ็นใน token' : 'ไม่ตรง'}\n\nเซ็นใหม่: ${claims}\n\nGET /admin/orders\nHTTP/1.1 ${won ? '200 OK' : '401 Unauthorized'}`};
  },
  leaks: /ตรงกับลายเซ็นใน token|200 OK$/g}));
})();
