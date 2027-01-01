/* หัวข้อ: API ให้ข้อมูลโดยไม่ต้อง login  โค้ดและสถานะที่ตอบคัดจากการรันจริง */
(() => {
const {host, diff, code, madeUp} = window.SHOP;
const rooms = {7: '{"room":7,"name":"มานี","text":"ขอเปลี่ยนที่อยู่จัดส่งค่ะ"}', 8: '{"room":8,"name":"ปิติ","text":"เบอร์ผม 08x-xxx-2222"}'};
const ways = {
  full: {
    next: [diff('app/api/messages/route.js')`
export async function GET(request) {
-  const id = request.nextUrl.searchParams.get('room_id');
-  const [rows] = id
-    ? await db.execute('SELECT * FROM messages WHERE room_id = ?', [id])
-    : await db.execute('SELECT * FROM messages');
+  const me = await currentUser();
+  if (!me) return new Response(null, { status: 401 });
+  const id = Number(request.nextUrl.searchParams.get('room_id'));
+  if (!id) return new Response(null, { status: 400 });
+  const [[room]] = await db.execute(
+    'SELECT id FROM rooms WHERE id = ? AND user_id = ?', [id, me.id]);
+  if (!room) return new Response(null, { status: 404 });
+  const [rows] = await db.execute('SELECT * FROM messages WHERE room_id = ?', [id]);
  return Response.json(rows);
}`],
    fastapi: [diff('routers/messages.py')`
@router.get('/api/messages')
-def messages(db: SessionDep, room_id: int | None = None):
-    query = select(Message)
-    if room_id:
-        query = query.where(Message.room_id == room_id)
-    return db.scalars(query).all()
+def messages(room_id: int, db: SessionDep, me: CurrentUser):
+    room = db.scalar(select(Room).where(Room.id == room_id, Room.user_id == me.id))
+    if room is None:
+        raise HTTPException(404)
+    return db.scalars(select(Message).where(Message.room_id == room_id)).all()`],
    laravel: [diff('routes/api.php')`
-Route::get('/messages', [MessageController::class, 'index']);
+Route::middleware('auth:sanctum')->get('/messages', [MessageController::class, 'index']);`, diff('MessageController.php')`
public function index(Request $request)
{
-    return Message::when($request->room_id, fn ($q, $id) => $q->where('room_id', $id))->get();
+    $request->validate(['room_id' => 'required|integer']);
+    return $request->user()->rooms()->findOrFail($request->room_id)->messages;
}`],
    express: [diff('routes/messages.js')`
-app.get('/api/messages', async (req, res) => {
-  const id = req.query.room_id;
-  const [rows] = id
-    ? await db.execute('SELECT * FROM messages WHERE room_id = ?', [id])
-    : await db.execute('SELECT * FROM messages');
+app.get('/api/messages', requireLogin, async (req, res) => {
+  const id = Number(req.query.room_id);
+  if (!id) return res.sendStatus(400);
+  const [[room]] = await db.execute(
+    'SELECT id FROM rooms WHERE id = ? AND user_id = ?', [id, req.user.id]);
+  if (!room) return res.sendStatus(404);
+  const [rows] = await db.execute('SELECT * FROM messages WHERE room_id = ?', [id]);
  res.json(rows);
});`],
    spring: [diff('SecurityConfig.java')`
http.authorizeHttpRequests(auth -> auth
+    .requestMatchers("/api/messages/**").authenticated()
    .anyRequest().permitAll());`, diff('MessageController.java')`
@GetMapping("/api/messages")
-List<Message> list(@RequestParam(required = false) Integer roomId) {
-    return roomId == null ? messages.findAll() : messages.findByRoomId(roomId);
+List<Message> list(@RequestParam Integer roomId, @AuthenticationPrincipal Member me) {
+    if (!rooms.existsByIdAndUserId(roomId, me.getId()))
+        throw new ResponseStatusException(HttpStatus.NOT_FOUND);
+    return messages.findByRoomId(roomId);
}`],
    aspnet: [diff('Program.cs')`
-app.MapGet("/api/messages", async (int? roomId, Shop db) =>
-    await db.Messages.Where(m => roomId == null || m.RoomId == roomId).ToListAsync());
+app.MapGet("/api/messages", async (int roomId, ClaimsPrincipal user, Shop db) => {
+    var me = int.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier));
+    if (!await db.Rooms.AnyAsync(r => r.Id == roomId && r.UserId == me)) return Results.NotFound();
+    return Results.Ok(await db.Messages.Where(m => m.RoomId == roomId).ToListAsync());
+}).RequireAuthorization();`]},
  login: {
    next: [diff('app/api/messages/route.js')`
export async function GET(request) {
+  if (!await currentUser()) return new Response(null, { status: 401 });`],
    fastapi: [diff('routers/messages.py')`
-router = APIRouter()
+router = APIRouter(dependencies=[Depends(get_current_user)])`],
    laravel: [diff('routes/api.php')`
-Route::get('/messages', [MessageController::class, 'index']);
+Route::middleware('auth:sanctum')->get('/messages', [MessageController::class, 'index']);`],
    express: [diff('routes/messages.js')`
-app.get('/api/messages', async (req, res) => {
+app.get('/api/messages', requireLogin, async (req, res) => {`],
    spring: [diff('SecurityConfig.java')`
http.authorizeHttpRequests(auth -> auth
+    .requestMatchers("/api/messages/**").authenticated()
    .anyRequest().permitAll());`],
    aspnet: [diff('Program.cs')`
app.MapGet("/api/messages", async (int? roomId, Shop db) =>
-    await db.Messages.Where(m => roomId == null || m.RoomId == roomId).ToListAsync());
+    await db.Messages.Where(m => roomId == null || m.RoomId == roomId).ToListAsync())
+    .RequireAuthorization();`]},
  need: {
    next: [diff('app/api/messages/route.js')`
const id = request.nextUrl.searchParams.get('room_id');
+if (!id) return new Response(null, { status: 400 });`],
    fastapi: [diff('routers/messages.py')`
-def messages(db: SessionDep, room_id: int | None = None):
+def messages(db: SessionDep, room_id: int):`],
    laravel: [diff('MessageController.php')`
-return Message::when($request->room_id, fn ($q, $id) => $q->where('room_id', $id))->get();
+$request->validate(['room_id' => 'required|integer']);
+return Message::where('room_id', $request->room_id)->get();`],
    express: [diff('routes/messages.js')`
const id = req.query.room_id;
+if (!id) return res.sendStatus(400);`],
    spring: [diff('MessageController.java')`
-List<Message> list(@RequestParam(required = false) Integer roomId) {
-    return roomId == null ? messages.findAll() : messages.findByRoomId(roomId);
+List<Message> list(@RequestParam Integer roomId) {
+    return messages.findByRoomId(roomId);`],
    aspnet: [diff('Program.cs')`
-app.MapGet("/api/messages", async (int? roomId, Shop db) =>
-    await db.Messages.Where(m => roomId == null || m.RoomId == roomId).ToListAsync());
+app.MapGet("/api/messages", async (int roomId, Shop db) =>
+    await db.Messages.Where(m => m.RoomId == roomId).ToListAsync());`]}};
const list = {next: 'find app -name "route.*" | xargs grep -L "currentUser"', fastapi: 'grep -rnE "@(app|router)\\.(get|post|put|patch|delete)\\(" --include=*.py .', laravel: 'php artisan route:list --path=api -v', express: 'grep -rnE "(app|router)\\.(get|post|put|delete)\\(" --include=*.js . --exclude-dir=node_modules', spring: 'grep -rnE "@(Get|Post|Put|Delete|Request)Mapping|permitAll" src/main/java', aspnet: 'grep -rnE "Map(Get|Post|Put|Delete)|AllowAnonymous" --include=*.cs .'};
const trap = {
  next: ['แต่ละ route ต้องเช็กเอง', 'เช็กใน <code>proxy.js</code> ชั้นเดียวไม่พอ ให้เรียก <code>currentUser()</code> ในทุก <code>route.js</code> และทุก Server Action'],
  fastapi: ['ตั้งให้ปิดไว้ก่อนทั้งหมด', 'ใส่ <code>dependencies</code> ที่ <code>APIRouter</code> แล้วแยกตัวที่ตั้งใจเปิดไปไว้ router อื่น'],
  laravel: ['ตั้งให้ปิดไว้ก่อนทั้งหมด', 'ครอบ route ของ API ด้วย <code>auth:sanctum</code> ทั้งไฟล์ แล้วค่อยแยกตัวที่ตั้งใจเปิดออกมา'],
  express: ['ตั้งให้ปิดไว้ก่อนทั้งหมด', 'ใช้ <code>app.use(\'/api\', requireLogin)</code> ก่อน route ทุกตัว แล้วค่อยแยกตัวที่ตั้งใจเปิดออกมา'],
  spring: ['ตั้งให้ปิดไว้ก่อนทั้งหมด', 'ลงท้ายด้วย <code>.anyRequest().authenticated()</code> แล้วค่อยระบุตัวที่ตั้งใจเปิดด้วย <code>permitAll()</code>'],
  aspnet: ['ตั้งให้ปิดไว้ก่อนทั้งหมด', 'กำหนด <code>FallbackPolicy</code> ให้ต้อง login แล้วใส่ <code>AllowAnonymous()</code> เฉพาะตัวที่ตั้งใจเปิด']};

(window.TOPICS ??= {})['open-api'] = Object.assign(P => {
  const q = /spring|aspnet/.test(P.id) ? 'roomId' : 'room_id', bad = P.id === 'laravel' || P.id === 'fastapi' ? '422 Unprocessable Content' : '400 Bad Request';
  const ok = ids => 'HTTP/1.1 200 OK\n' + ids.map(i => rooms[i]).join('\n'), no = s => 'HTTP/1.1 ' + s;
  const respond = (opt, path) => {
    const anon = path === '/anon', who = anon ? '' : ' -H "Authorization: Bearer <มานี>"';
    const gate = anon && (opt === 'full' || opt === 'login');
    const a = gate ? no('401 Unauthorized') : opt === 'full' || opt === 'need' ? no(bad) : ok([7, 8]);
    const b = gate ? no('401 Unauthorized') : opt === 'full' ? no('404 Not Found') : ok([8]);
    return {url: anon ? 'คนทั่วไป ไม่ได้ login' : 'มานี ซึ่งอยู่ห้อง 7', leak: (a + b).includes('ปิติ'),
      text: `$ curl -si${who} https://${host}/api/messages\n${a}\n\n$ curl -si${who} "https://${host}/api/messages?${q}=8"\n${b}`};
  };
  return {
  title: 'API ให้ข้อมูลโดยไม่ต้อง login',
  foot: madeUp + P.tested,
  todo: [['ไล่รายชื่อ API ทั้งหมด แล้วจดว่าตัวไหนตั้งใจเปิดให้คนทั่วไป', list[P.id]], P.apply,
    ['เรียก API โดยไม่ login ต้องได้ 401', 'curl -s -o /dev/null -w "%{http_code}\\n" https://your-domain.example/api/messages'],
    ['ดู log ย้อนหลังว่ามีใครเคยดึงข้อมูลไปไหม ถ้ามีข้อมูลส่วนบุคคล ให้แจ้งผู้ดูแลเรื่องนี้ของบริษัท']],
  notes: [trap[P.id],
    ['ไม่ส่งเลขห้องแล้วได้ทุกห้อง', 'ค่าที่ขาดไปต้องเป็นข้อผิดพลาด ไม่ใช่แปลว่า "เอาทั้งหมด"'],
    ['แชตของคนที่ยังไม่ login', 'ออกรหัสชั่วคราวที่สุ่มยาวๆ ให้แต่ละห้อง แล้วตรวจรหัสนั้นแทนการปล่อยเปิด']],
  paths: [{path: '/anon', label: 'คนที่ไม่ได้ login'}, {path: '/other', label: 'ลูกค้าที่ login แล้ว'}],
  before: {text: 'ใครก็ดึงแชตของลูกค้าทุกคนได้ แค่รู้ที่อยู่ของ API',
    see: {'/anon': ['bad', 'อ่านแชตของทุกคนได้'], '/other': ['bad', 'อ่านแชตของคนอื่นได้']}},
  options: [
    {id: 'full', best: true, title: 'ต้อง login และอ่านได้แค่ห้องตัวเอง', note: 'ถ้าไม่ส่งเลขห้องมา ให้ตอบว่าคำขอผิด',
     result: 'อ่านได้เฉพาะแชตของตัวเอง',
     see: {'/anon': ['ok', 'ต้อง login ก่อน'], '/other': ['ok', 'เปิดห้องของคนอื่นไม่ได้']}, files: ways.full[P.id]},
    {id: 'login', title: 'บังคับ login อย่างเดียว', note: 'คนทั่วไปเรียกไม่ได้แล้ว',
     result: 'คนนอกเข้าไม่ได้แล้ว แต่ลูกค้าคนไหนก็อ่านแชตของทุกคนได้',
     see: {'/anon': ['ok', 'ต้อง login ก่อน'], '/other': ['bad', 'อ่านแชตของคนอื่นได้']}, files: ways.login[P.id]},
    {id: 'need', title: 'บังคับให้ส่งเลขห้อง', note: 'ดึงทุกห้องในครั้งเดียวไม่ได้แล้ว',
     result: 'ต้องไล่ทีละห้อง แต่ยังอ่านได้ทุกห้องโดยไม่ต้อง login',
     see: {'/anon': ['bad', 'ไล่เลขห้องอ่านได้เรื่อยๆ'], '/other': ['bad', 'อ่านแชตของคนอื่นได้']}, files: ways.need[P.id]}],
  respond,
  checks: get => [{name: 'คนนอกอ่านไม่ได้', ok: !get('/anon').leak}, {name: 'อ่านของคนอื่นไม่ได้', ok: !get('/other').leak}],
  compare: {title: 'คนที่ไม่ได้ login เรียก API', text: id => respond(id, '/anon').text},
  leaks: /\{"room":8.*\}/g
  };
}, {systems: code});
})();
