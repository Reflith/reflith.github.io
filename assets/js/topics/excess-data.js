/* หัวข้อ: API ส่งข้อมูลมาเกิน  คำตอบคัดจากการรันโค้ดชุดเดียวกัน */
(() => {
const {host, page, diff, code, topic} = window.SHOP;
const ways = {
  pick: {
    next: [diff('app/api/me/route.js')`
const [[user]] = await db.execute('SELECT * FROM users WHERE id = ?', [me.id]);
-return Response.json(user);
+const { name, email } = user;
+return Response.json({ name, email });`],
    fastapi: [diff('routers/me.py')`
+class MeView(BaseModel):
+    name: str
+    email: str
-@router.get('/api/me')
+@router.get('/api/me', response_model=MeView)
def me(user: CurrentUser):
    return user`],
    laravel: [diff('UserResource.php')`
+class UserResource extends JsonResource
+{
+    public function toArray(Request $request): array
+    {
+        return ['name' => $this->name, 'email' => $this->email];
+    }
+}`, diff('MeController.php')`
-return $request->user();
+return new UserResource($request->user());`],
    express: [diff('routes/me.js')`
const [[user]] = await db.execute('SELECT * FROM users WHERE id = ?', [req.user.id]);
-res.json(user);
+const { name, email } = user;
+res.json({ name, email });`],
    spring: [diff('MeView.java')`
+record MeView(String name, String email) {}`, diff('MeController.java')`
-Member me(@AuthenticationPrincipal Member me) { return me; }
+MeView me(@AuthenticationPrincipal Member me) { return new MeView(me.name, me.email); }`],
    aspnet: [diff('Program.cs')`
-return Results.Ok(user);
+return Results.Ok(new MeView(user.Name, user.Email));
+record MeView(string Name, string Email);`]},
  hide: {
    next: [diff('app/api/me/route.js')`
-return Response.json(user);
+delete user.password;
+return Response.json(user);`],
    fastapi: [diff('routers/me.py')`
-return user
+return jsonable_encoder(user, exclude={'password'})`],
    laravel: [diff('User.php')`
+protected $hidden = ['password'];`], express: [diff('routes/me.js')`
-res.json(user);
+delete user.password;
+res.json(user);`], spring: [diff('Member.java')`
+@JsonIgnore
public String password;`], aspnet: [diff('User.cs')`
+[JsonIgnore]
public string Password { get; set; }`]}};
const trap = {
  next: ['ค่าที่ส่งให้ Client Component', 'props ทุกตัวถูกส่งไปที่เบราว์เซอร์ ส่ง <code>user</code> ทั้งก้อนให้ <code>\'use client\'</code> ก็หลุดเหมือนกัน'],
  fastapi: ['คืน object ของฐานข้อมูลตรงๆ', 'ใส่ <code>response_model</code> ทุก route FastAPI จะตัดช่องที่ไม่ได้เขียนไว้ออกให้เอง'],
  laravel: ['ข้อมูลที่โหลดติดมา', 'ถ้ามีการเรียก <code>load(\'orders\')</code> ไว้ก่อน ของข้างในจะถูกส่งไปด้วยทั้งหมด ให้เลือกช่องของมันเหมือนกัน'],
  express: ['<code>SELECT *</code>', 'เลือกเฉพาะคอลัมน์ที่ใช้ตั้งแต่ใน SQL จะเร็วขึ้นและหลุดยากขึ้นด้วย'],
  spring: ['คืน Entity ตรงๆ', 'ความสัมพันธ์ทุกตัวจะถูกดึงมาด้วย ให้แยก record สำหรับส่งออกเสมอ'],
  aspnet: ['คืน Entity ตรงๆ', 'ความสัมพันธ์ทุกตัวจะถูกดึงมาด้วย ให้แยก record สำหรับส่งออกเสมอ']};
topic('excess-data', code, P => ({
  title: 'API ส่งข้อมูลมาเกิน',
  todo: [['เปิด Network ในเบราว์เซอร์ ไล่ดูคำตอบของ API ทุกตัว แล้วเทียบกับที่หน้าเว็บใช้จริง'], P.apply, ['เขียน test ว่าคำตอบมีเฉพาะช่องที่ตั้งใจ ถ้ามีช่องเพิ่มให้ test ไม่ผ่าน'], ['ถ้า hash ของรหัสผ่านเคยหลุด ให้ลูกค้าตั้งรหัสใหม่']],
  notes: [trap[P.id], ['API ของแอปมือถือ', 'คนดูคำตอบได้เหมือนเว็บ ถึงหน้าจอจะไม่ได้แสดงก็ตาม'], ['ข้อมูลของคนอื่นในรายการ', 'รีวิวสินค้าควรมีแค่ชื่อเล่นของคนเขียน ไม่ใช่ข้อมูลสมาชิกทั้งก้อน']],
  paths: [{path: '/api', label: 'คำตอบของ GET /api/me', check: 'คำตอบมีเฉพาะช่องที่ตั้งใจส่ง'}, {path: '/page', label: 'หน้าที่ลูกค้าเห็น'}],
  before: {text: 'ส่งทั้งแถวจากฐานข้อมูลออกไป หน้าเว็บโชว์แค่ชื่อ แต่ของที่เหลืออยู่ในคำตอบ', see: [['bad', 'มี hash ของรหัสผ่าน'], ['ok', 'แสดงแค่ชื่อกับอีเมล']]},
  options: [
    {id: 'pick', best: true, title: 'เลือกเฉพาะช่องที่จะส่ง', note: 'เขียนรายชื่อช่องที่อนุญาต', result: 'เพิ่มคอลัมน์ใหม่เมื่อไหร่ก็ไม่หลุด จนกว่าจะตั้งใจใส่', see: [['ok', 'มีแค่ชื่อกับอีเมล'], ['ok', 'ใช้งานได้ปกติ']], files: ways.pick[P.id]},
    {id: 'hide', title: 'ซ่อนช่องรหัสผ่าน', note: 'เขียนรายชื่อช่องที่ห้ามส่ง', result: 'รหัสผ่านไม่หลุดแล้ว แต่ช่องอื่นและช่องที่เพิ่มทีหลังยังหลุด', see: [['bad', 'มีบันทึกภายในติดมา'], ['ok', 'ใช้งานได้ปกติ']], files: ways.hide[P.id]},
    {id: 'front', useless: true, title: 'ไม่แสดงในหน้าเว็บ', note: 'ลบช่องออกหลังได้คำตอบ', result: 'ข้อมูลมาถึงเบราว์เซอร์แล้ว เปิดดูใน Network ได้ทันที', see: [['bad', 'มี hash ของรหัสผ่าน'], ['ok', 'แสดงแค่ชื่อกับอีเมล']], files: [diff('public/me.js')`
const me = await (await fetch('/api/me')).json();
+delete me.password;
+delete me.note;
render(me);`]}],
  respond(opt, path) {
    if (path === '/page') return {url: host + '/me', body: page('<h1>บัญชีของฉัน</h1><table><tr><th>ชื่อ</th><td>มานี ใจดี</td></tr><tr><th>อีเมล</th><td>manee@example.com</td></tr></table>', 'มานี'), line: 'หน้าเว็บแสดง: ชื่อ และอีเมล'};
    const base = '  "name": "มานี ใจดี",\n  "email": "manee@example.com"', wrap = P.id === 'laravel' && opt === 'pick';
    const more = opt === 'pick' ? '' : `,\n${opt === 'hide' ? '' : '  "password": "$2y$12$0GdIgm3p…",\n'}  "role": "customer",\n  "note": "เคยขอคืนเงิน 3 ครั้ง"`;
    return {url: host + '/api/me', bad: opt !== 'pick', text: wrap ? '{"data": {\n' + base + '\n}}' : `{\n${base}${more}\n}`};
  },
  leaks: /"(?:password|note)": "[^"]*"/g}));
})();
