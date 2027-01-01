/* หัวข้อ: เก็บรหัสผ่านแบบอ่อน  ค่า hash และความเร็ววัดจากการรันจริงบน CPU หนึ่ง core */
(() => {
const {diff, code, topic} = window.SHOP;
const ways = {
  slow: {
    next: [diff('app/register/route.js')`
+import argon2 from 'argon2';
-const hash = createHash('md5').update(password).digest('hex');
+const hash = await argon2.hash(password);`, diff('app/login/route.js')`
-if (user.password !== md5(password)) return wrong();
+if (!await argon2.verify(user.password, password)) return wrong();`],
    fastapi: [diff('routers/register.py')`
+from pwdlib import PasswordHash
+password_hash = PasswordHash.recommended()   # Argon2id
-user.password = hashlib.md5(password.encode()).hexdigest()
+user.password = password_hash.hash(password)`, diff('routers/login.py')`
-if user.password != md5(password):
+if not password_hash.verify(password, user.password):
    raise HTTPException(401)`],
    laravel: [diff('RegisterController.php')`
-$user->password = md5($request->password);
+$user->password = Hash::make($request->password);`, diff('LoginController.php')`
-if ($user->password !== md5($request->password)) return $this->wrong();
+if (! Hash::check($request->password, $user->password)) return $this->wrong();`],
    express: [diff('routes/register.js')`
+import argon2 from 'argon2';
-const hash = crypto.createHash('md5').update(password).digest('hex');
+const hash = await argon2.hash(password);`, diff('routes/login.js')`
-if (user.password !== md5(password)) return wrong(res);
+if (!await argon2.verify(user.password, password)) return wrong(res);`],
    spring: [diff('SecurityConfig.java')`
+@Bean
+PasswordEncoder encoder() {
+    return PasswordEncoderFactories.createDelegatingPasswordEncoder();
+}`, diff('MemberService.java')`
-member.password = DigestUtils.md5DigestAsHex(password.getBytes());
+member.password = encoder.encode(password);`, diff('LoginController.java')`
-if (!member.password.equals(DigestUtils.md5DigestAsHex(password.getBytes())))
+if (!encoder.matches(password, member.password))
    return wrong();`],
    aspnet: [diff('Program.cs')`
+var hasher = new PasswordHasher<User>();
-user.Password = Convert.ToHexString(MD5.HashData(Encoding.UTF8.GetBytes(password)));
+user.Password = hasher.HashPassword(user, password);
-if (user.Password != Md5(password)) return Wrong();
+if (hasher.VerifyHashedPassword(user, user.Password, password) == Failed) return Wrong();`]},
  salt: {
    next: [diff('app/register/route.js')`
-const hash = createHash('md5').update(password).digest('hex');
+const salt = randomBytes(8).toString('hex');
+const hash = createHash('sha256').update(salt + password).digest('hex');`],
    fastapi: [diff('routers/register.py')`
-user.password = hashlib.md5(password.encode()).hexdigest()
+user.salt = secrets.token_hex(8)
+user.password = hashlib.sha256((user.salt + password).encode()).hexdigest()`],
    laravel: [diff('RegisterController.php')`
-$user->password = md5($request->password);
+$user->salt = Str::random(16);
+$user->password = hash('sha256', $user->salt.$request->password);`], express: [diff('routes/register.js')`
-const hash = crypto.createHash('md5').update(password).digest('hex');
+const salt = crypto.randomBytes(8).toString('hex');
+const hash = crypto.createHash('sha256').update(salt + password).digest('hex');`], spring: [diff('MemberService.java')`
-member.password = DigestUtils.md5DigestAsHex(password.getBytes());
+member.salt = UUID.randomUUID().toString();
+member.password = sha256(member.salt + password);`], aspnet: [diff('Program.cs')`
-user.Password = Convert.ToHexString(MD5.HashData(Encoding.UTF8.GetBytes(password)));
+user.Salt = Guid.NewGuid().ToString("N");
+user.Password = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(user.Salt + password)));`]},
  twice: {
    next: [diff('app/register/route.js')`
-md5(password)
+md5(md5(password))`],
    fastapi: [diff('routers/register.py')`
-md5(password)
+md5(md5(password))`],
    laravel: [diff('RegisterController.php')`
-md5($request->password)
+md5(md5($request->password))`], express: [diff('routes/register.js')`
-md5(password)
+md5(md5(password))`], spring: [diff('MemberService.java')`
-md5(password)
+md5(md5(password))`], aspnet: [diff('Program.cs')`
-Md5(password)
+Md5(Md5(password))`]}};
const kind = {next: ['Argon2id', '$argon2id$…oCQFjw$…', '$argon2id$…B8Dgg$…', 131, '15 วัน'], fastapi: ['Argon2id', '$argon2id$…Lx6NQ$…', '$argon2id$…sV65Q$…', 132, '15 วัน'],
  laravel: ['bcrypt', '$2y$12$0GdIgm3p…', '$2y$12$bfkVwcP3…', 194, '22 วัน'], express: ['Argon2id', '$argon2id$…yiB/9HKy…', '$argon2id$…GGahm81R…', 131, '15 วัน'],
  spring: ['bcrypt', '{bcrypt}$2a$10$wnx8…', '{bcrypt}$2a$10$V.iM…', 61, '7 วัน'], aspnet: ['PBKDF2', 'AQAAAAIAAYag…LgkCWnB…', 'AQAAAAIAAYag…OIhX/mV…', 54, '6 วัน']};
const trap = {
  next: ['ใช้ใน <code>proxy.js</code> หรือ Edge ไม่ได้', '<code>argon2</code> ต้องใช้ Node.js runtime ให้เรียกใน <code>route.js</code> หรือ Server Action'],
  fastapi: ['<code>passlib</code> เลิกอัปเดตแล้ว', 'บทความเก่ามักแนะนำตัวนี้ เอกสาร FastAPI ตอนนี้ใช้ <code>pwdlib</code> แทน'],
  laravel: ['login แล้วขึ้น error', '<code>Hash::check()</code> ไม่ยอมรับค่า MD5 เดิม ระหว่างย้ายให้เช็กก่อนว่าเป็นแบบเก่าหรือไม่'],
  express: ['CPU และหน่วยความจำสูงขึ้นตอน login', 'เป็นเรื่องปกติของวิธีนี้ ให้จำกัดจำนวนครั้งที่ login คู่กันไปด้วย'],
  spring: ['ค่าเก่าไม่มีคำว่า <code>{bcrypt}</code> นำหน้า', 'ตัวเช็กจะ error ให้เติม <code>{MD5}</code> หน้าค่าเดิมก่อน แล้วค่อยเปลี่ยนเป็นแบบใหม่ตอน login'],
  aspnet: ['ค่า MD5 เดิม', '<code>PasswordHasher</code> อ่านค่าแบบเก่าไม่ได้ ระหว่างย้ายให้เช็กก่อนว่าเป็นแบบไหน']};
topic('password-hash', code, P => {
  const [name, a, b, ms, days] = kind[P.id];
  return {
  title: 'เก็บรหัสผ่านแบบอ่อน',
  todo: [['ดูในฐานข้อมูลว่าเก็บแบบไหน ถ้ายาว 32 ตัวและมีแค่ 0-9 กับ a-f มักเป็น MD5'], P.apply, ['ตอนลูกค้า login สำเร็จด้วยค่าเก่า ให้เก็บใหม่เป็นแบบช้าทันที'], ['บัญชีที่ไม่ได้ login นาน ให้ลบค่าเก่าทิ้ง แล้วให้ตั้งรหัสใหม่ตอนกลับมา']],
  notes: [trap[P.id], ['ช้าแค่ไหนถึงพอดี', `บนเครื่องที่ลอง ${name} ใช้ ${ms} มิลลิวินาทีต่อครั้ง ลูกค้าไม่รู้สึก แต่คนเดารหัสรู้สึกมาก`], ['รหัสที่ง่ายมากก็ยังโดน', 'ถ้าลูกค้าใช้ 123456 วิธีไหนก็เดาได้ในครั้งแรกๆ ต้องห้ามตั้งรหัสแบบนี้ด้วย']],
  paths: [{path: '/dump', label: 'ตาราง users ที่หลุดออกไป', check: 'รหัสเดียวกันต้องเก็บไม่เหมือนกัน'}, {path: '/crack', label: 'ลองเดาด้วยรหัสยอดนิยม 10 ล้านตัว', check: 'เดาทั้งรายการต้องใช้เวลานาน'}],
  before: {text: 'MD5 เร็วมาก ถ้าฐานข้อมูลหลุด รหัสของลูกค้าจะโดนเดาออกในไม่กี่วินาที', see: [['bad', 'รหัสเหมือนกัน ค่าก็เหมือนกัน'], ['bad', 'เสร็จใน 1 วินาทีครึ่ง']]},
  options: [
    {id: 'slow', best: true, title: `ใช้ ${name}`, note: 'ออกแบบมาให้ช้า และใส่ค่าสุ่มให้เอง', result: 'เดาได้ช้าลงหลายแสนเท่า มีเวลาให้ลูกค้าเปลี่ยนรหัสทัน', see: [['ok', 'ค่าไม่ซ้ำกัน'], ['ok', `${days}ต่อหนึ่งบัญชี`]], files: ways.slow[P.id]},
    {id: 'salt', title: 'SHA-256 ใส่ค่าสุ่ม', note: 'เปลี่ยนสูตรและเติมค่าสุ่มต่อคน', result: 'ค่าไม่ซ้ำกันแล้ว แต่ SHA-256 ก็ยังเร็วเกินไปสำหรับรหัสผ่าน', see: [['ok', 'ค่าไม่ซ้ำกัน'], ['bad', '3 วินาทีต่อหนึ่งบัญชี']], files: ways.salt[P.id]},
    {id: 'twice', useless: true, title: 'MD5 สองรอบ', note: 'หวังว่าจะเดาไม่ออก', result: 'คนเดาก็ทำสองรอบเหมือนกัน ช้าลงแค่เท่าเดียว', see: [['bad', 'รหัสเหมือนกัน ค่าก็เหมือนกัน'], ['bad', 'เสร็จใน 2 วินาทีครึ่ง']], files: ways.twice[P.id]}],
  respond(opt, path) {
    const v = opt === 'slow' ? [a, b] : opt === 'salt' ? ['9cc4ecb12b2dc4aa988f…', '0d4c218578a02149356f…'] : opt === 'twice' ? ['816b09aa255516ec…', '816b09aa255516ec…'] : ['7c6a180b36896a0a…', '7c6a180b36896a0a…'];
    if (path === '/dump') return {url: 'ไฟล์ฐานข้อมูลที่หลุด', bad: v[0] === v[1], text: `email             password\nmanee@example.com ${v[0]}\npiti@example.com  ${v[1]}`};
    const [rate, t] = opt === 'slow' ? [`${Math.round(1000 / ms)} ครั้งต่อวินาที`, days + 'ต่อบัญชี'] : opt === 'salt' ? ['3.2 ล้านครั้งต่อวินาที', '3 วินาทีต่อบัญชี'] : opt === 'twice' ? ['4.1 ล้านครั้งต่อวินาที', '2.4 วินาที ได้ทุกบัญชีพร้อมกัน'] : ['7.4 ล้านครั้งต่อวินาที', '1.4 วินาที ได้ทุกบัญชีพร้อมกัน'];
    return {url: 'โปรแกรมเดารหัส', bad: opt !== 'slow', text: `CPU 1 core: ${rate}\nครบ 10 ล้านตัว: ${t}${opt === 'slow' ? '\n\nยังไม่เจอ…' : '\n\nmanee@example.com = password1'}`};
  },
  leaks: /7c6a180b36896a0a…|816b09aa255516ec…|= password1/g};
});
})();
