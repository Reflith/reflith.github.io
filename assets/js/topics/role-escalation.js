/* หัวข้อ: ตั้งตัวเองเป็นแอดมินได้  สถานะที่ตอบคัดจากการรันโค้ดชุดเดียวกัน */
(() => {
const {host, diff, code, madeUp} = window.SHOP;
const ways = {
  check: {
    next: [diff('app/api/users/route.js')`
export async function POST(request) {
-  return Response.json(await createUser(await request.json()), { status: 201 });
+  const me = await currentUser();
+  if (!me) return new Response(null, { status: 401 });
+  const { name, email, role } = await request.json();
+  if (!['customer', 'admin'].includes(role)) return new Response(null, { status: 400 });
+  if (role !== 'customer' && me.role !== 'admin') return new Response(null, { status: 403 });
+  return Response.json(await createUser({ name, email, role }), { status: 201 });
}`],
    fastapi: [diff('routers/users.py')`
+class NewUser(BaseModel):
+    name: str
+    email: EmailStr
+    role: Literal['customer', 'admin'] = 'customer'
@router.post('/api/users', status_code=201)
-def create(data: dict):
-    return create_user(**data)
+def create(data: NewUser, me: CurrentUser):
+    if data.role != 'customer' and me.role != 'admin':
+        raise HTTPException(403)
+    return create_user(**data.model_dump())`],
    laravel: [diff('UserController.php')`
-User::create($request->all());
+$data = $request->validate([
+    'name'  => 'required|string',
+    'email' => 'required|email',
+    'role'  => 'required|in:customer,admin',
+]);
+abort_if($data['role'] !== 'customer' && $request->user()->role !== 'admin', 403);
+User::create($data);`],
    express: [diff('routes/users.js')`
-app.post('/api/users', async (req, res) => {
-  res.status(201).json(await createUser(req.body));
+app.post('/api/users', requireLogin, async (req, res) => {
+  const { name, email, role } = req.body;
+  if (!['customer', 'admin'].includes(role)) return res.sendStatus(400);
+  if (role !== 'customer' && req.user.role !== 'admin') return res.sendStatus(403);
+  res.status(201).json(await createUser({ name, email, role }));
});`],
    spring: [diff('NewUser.java')`
+record NewUser(@NotBlank String name, @NotBlank @Email String email,
+               @NotNull @Pattern(regexp = "customer|admin") String role) {}`, diff('UserController.java')`
@PostMapping("/api/users")
-User create(@RequestBody User body) {
-    return users.save(body);
+User create(@Valid @RequestBody NewUser body, Authentication auth) {
+    boolean admin = auth.getAuthorities().stream()
+        .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
+    if (!body.role().equals("customer") && !admin)
+        throw new ResponseStatusException(HttpStatus.FORBIDDEN);
+    return users.save(User.from(body));
}`],
    aspnet: [diff('Program.cs')`
-app.MapPost("/api/users", async (User body, Shop db) => {
-    db.Users.Add(body);
+app.MapPost("/api/users", async (NewUser body, ClaimsPrincipal user, Shop db) => {
+    if (body.Role is not ("customer" or "admin")) return Results.BadRequest();
+    if (body.Role != "customer" && !user.IsInRole("admin")) return Results.StatusCode(403);
+    db.Users.Add(new User { Name = body.Name, Email = body.Email, Role = body.Role });
    await db.SaveChangesAsync();
    return Results.StatusCode(201);
-});
+}).RequireAuthorization();
+record NewUser(string Name, string Email, string Role);`]},
  drop: {
    next: [diff('app/api/users/route.js')`
-return Response.json(await createUser(await request.json()), { status: 201 });
+const { name, email } = await request.json();
+return Response.json(await createUser({ name, email, role: 'customer' }), { status: 201 });`],
    fastapi: [diff('routers/users.py')`
+class NewUser(BaseModel):
+    name: str
+    email: EmailStr
-def create(data: dict):
-    return create_user(**data)
+def create(data: NewUser):
+    return create_user(**data.model_dump(), role='customer')`],
    laravel: [diff('UserController.php')`
-User::create($request->all());
+User::create([...$request->only('name', 'email'), 'role' => 'customer']);`],
    express: [diff('routes/users.js')`
-res.status(201).json(await createUser(req.body));
+const { name, email } = req.body;
+res.status(201).json(await createUser({ name, email, role: 'customer' }));`],
    spring: [diff('UserController.java')`
-return users.save(body);
+body.setId(null);
+body.setRole("customer");
+return users.save(body);`],
    aspnet: [diff('Program.cs')`
-db.Users.Add(body);
+db.Users.Add(new User { Name = body.Name, Email = body.Email, Role = "customer" });`]}};
const trap = {
  next: ['<code>...body</code>', 'การกระจายค่าทั้งก้อนเข้าฐานข้อมูลเท่ากับให้ผู้ใช้เลือกคอลัมน์เอง ให้หยิบทีละช่อง'],
  fastapi: ['ใช้ model เดียวกับตารางรับข้อมูล', 'ผู้ใช้จะตั้งได้ทุกคอลัมน์ ให้แยก model สำหรับรับเข้าออกจาก model ของตาราง'],
  laravel: ['<code>$fillable</code> อย่างเดียวไม่พอ', 'ถ้ามี <code>role</code> อยู่ใน <code>$fillable</code> และใช้ <code>$request->all()</code> ผู้ใช้ก็ตั้งเองได้ ต้องเช็กสิทธิ์คนสร้างด้วย'],
  express: ['<code>...req.body</code>', 'การกระจายค่าทั้งก้อนเข้าฐานข้อมูลเท่ากับให้ผู้ใช้เลือกคอลัมน์เอง ให้หยิบทีละช่อง'],
  spring: ['รับ Entity ตรงๆ', 'ทุกช่องใน Entity กลายเป็นช่องที่ผู้ใช้ส่งได้ ให้แยก record สำหรับรับข้อมูล'],
  aspnet: ['รับ Entity ตรงๆ', 'ทุกช่องใน Entity กลายเป็นช่องที่ผู้ใช้ส่งได้ ให้แยก record สำหรับรับข้อมูล']};

(window.TOPICS ??= {})['role-escalation'] = Object.assign(P => {
  const respond = (opt, path) => {
    const staff = path === '/staff', forced = opt === 'drop', deny = staff && opt === 'check';
    const role = forced ? 'customer' : 'admin', name = staff ? 'Somchai' : 'Piti';
    return {url: staff ? 'พนักงานขาย ส่งคำขอเอง' : 'แอดมิน สร้างแอดมินอีกคน', made: !deny && role === 'admin',
      text: `$ curl -s -i https://${host}/api/users \\\n  -H "Authorization: Bearer <${staff ? 'พนักงานขาย' : 'แอดมิน'}>" \\\n  --json '{"name":"${name}","email":"new@example.com","role":"admin"}'\n` + (deny ? 'HTTP/1.1 403 Forbidden' : `HTTP/1.1 201 Created\n{"name":"${name}","role":"${role}"}`)};
  };
  return {
  title: 'ตั้งตัวเองเป็นแอดมินได้',
  foot: madeUp + P.tested,
  todo: [['ไล่ดูทุกจุดที่สร้างหรือแก้ผู้ใช้ รวมถึงหน้าแก้โปรไฟล์และหน้าสมัคร ว่ารับช่องไหนบ้าง'], P.apply,
    ['login เป็นพนักงานธรรมดาในเครื่องทดสอบ แล้วส่ง <code>"role":"admin"</code> เอง ต้องได้ 403'],
    ['ดูรายชื่อแอดมินตอนนี้ว่ามีใครที่ไม่รู้จัก แล้วเช็กว่าใครเป็นคนสร้าง']],
  notes: [trap[P.id],
    ['ไม่ได้มีแค่ role', 'ช่องอย่าง <code>is_active</code>, <code>credit</code> หรือ <code>owner_id</code> ก็ส่งมาเองได้ ถ้าโค้ดรับทุกช่อง'],
    ['เก็บ log การให้สิทธิ์', 'บันทึกว่าใครให้สิทธิ์ใครเมื่อไหร่ และแจ้งเตือนเมื่อมีแอดมินใหม่']],
  paths: [{path: '/staff', label: 'พนักงานขายสร้างแอดมิน'}, {path: '/admin', label: 'แอดมินสร้างแอดมิน'}],
  before: {text: 'server เชื่อสิทธิ์ที่ส่งมาในคำขอ โดยไม่ดูว่าใครเป็นคนส่ง',
    see: {'/staff': ['bad', 'ได้บัญชีแอดมินใหม่'], '/admin': ['ok', 'ใช้งานได้ปกติ']}},
  options: [
    {id: 'check', best: true, title: 'เช็กสิทธิ์ของคนสร้างบน server', note: 'รับเฉพาะช่องที่กำหนด และให้แอดมินเท่านั้นที่ตั้งแอดมินได้',
     result: 'พนักงานสร้างแอดมินไม่ได้แล้ว ส่วนแอดมินยังทำงานได้ปกติ',
     see: {'/staff': ['ok', 'server ไม่ยอมให้สร้าง'], '/admin': ['ok', 'ใช้งานได้ปกติ']}, files: ways.check[P.id]},
    {id: 'drop', title: 'ตั้งเป็นลูกค้าให้ทุกบัญชีใหม่', note: 'ไม่สนใจสิทธิ์ที่ส่งมา',
     result: 'ปิดช่องได้ แต่แอดมินก็สร้างแอดมินผ่านหน้านี้ไม่ได้ด้วย',
     see: {'/staff': ['ok', 'ได้แค่บัญชีลูกค้า'], '/admin': ['warn', 'ได้บัญชีลูกค้า ต้องไปตั้งสิทธิ์ทางอื่น']}, files: ways.drop[P.id]},
    {id: 'hide', useless: true, title: 'ซ่อนช่องเลือกสิทธิ์ในฟอร์ม', note: 'พนักงานไม่เห็นตัวเลือกแอดมิน',
     result: 'หน้าเว็บไม่มีช่องให้เลือกแล้ว แต่ส่งเพิ่มเองในคำขอได้',
     see: {'/staff': ['bad', 'ยังได้บัญชีแอดมินใหม่'], '/admin': ['ok', 'ใช้งานได้ปกติ']},
     files: [diff('new-user.html')`
-<select name="role">
-  <option>customer</option>
-  <option>admin</option>
-</select>`]}],
  respond,
  checks: get => [{name: 'พนักงานสร้างแอดมินไม่ได้', ok: !get('/staff').made}, {name: 'แอดมินยังสร้างแอดมินได้', ok: get('/admin').made}],
  compare: {title: 'คำขอของพนักงานขาย', text: id => respond(id, '/staff').text},
  leaks: /\{"name":"Somchai","role":"admin"\}/g
  };
}, {systems: code});
})();
