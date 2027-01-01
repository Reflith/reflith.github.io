/* หัวข้อ: หน้าสมัครเก่ายังใช้ได้ */
(() => {
const {host, page, notFound, diff, code, madeUp} = window.SHOP;
const form = page('<h1>สมัครสมาชิก</h1><label>อีเมล<i>someone@example.com</i></label><label>รหัสผ่าน<i>••••••••</i></label><span class="b">สมัคร</span><p style="margin-top:12px"><small>แบบเดิม ปี 2019 ไม่ต้องยืนยันอีเมล</small></p>');
const routes = {
  next: [diff('app/register-old/page.js')`
-export default function RegisterOld() {
-  return <OldForm />;
-}`, diff('app/api/v1/register/route.js')`
-export async function POST(request) {
-  return oldRegister(await request.formData());
-}`],
  fastapi: [diff('routers/pages.py')`
-@router.get('/register-old')
-def register_old(request: Request):
-    return templates.TemplateResponse(request, 'register-old.html')`, diff('main.py')`
-app.include_router(v1.register, prefix='/api/v1')
app.include_router(v2.register, prefix='/api/v2')`],
  laravel: [diff('routes/web.php')`
-Route::view('/register-old', 'auth.register-old');
Route::view('/register', 'auth.register');`, diff('routes/api.php')`
-Route::post('/v1/register', [OldRegisterController::class, 'store']);
Route::post('/v2/register', [RegisterController::class, 'store']);`],
  express: [diff('routes/pages.js')`
-router.get('/register-old', (req, res) => res.render('register-old'));
router.get('/register', (req, res) => res.render('register'));`, diff('routes/api.js')`
-router.post('/v1/register', oldRegister);
router.post('/v2/register', register);`],
  spring: [diff('PageController.java')`
-@GetMapping("/register-old")
-public String registerOld() { return "register-old"; }
@GetMapping("/register")
public String register() { return "register"; }`, diff('OldRegisterController.java')`
-@RestController
-@RequestMapping("/api/v1/register")
-public class OldRegisterController { ... }`],
  aspnet: [diff('PageController.cs')`
-[HttpGet("/register-old")]
-public IActionResult RegisterOld() => View();
[HttpGet("/register")]
public IActionResult Register() => View();`, diff('OldRegisterController.cs')`
-[ApiController, Route("/api/v1/register")]
-public class OldRegisterController : ControllerBase { ... }`]};
const find = {next: 'find app -name "page.*" -o -name "route.*" | grep -iE "regis|signup"', fastapi: 'grep -rniE "regis|signup" --include=*.py . | grep router', laravel: 'php artisan route:list | grep -iE "regis|signup"', express: 'grep -rniE "regis|signup" routes/', spring: 'grep -rniE "regis|signup" src/main/java | grep Mapping', aspnet: 'grep -rniE "regis|signup" --include=*.cs . | grep -E "Http|Route|Map"'};

(window.TOPICS ??= {})['old-signup'] = Object.assign(P => {
  const respond = (opt, path) => {
    if (path === '/page') return opt === 'remove' || opt === 'page' ? {url: host + '/register-old', body: notFound} : {url: host + '/register-old', open: true, body: form};
    const open = opt !== 'remove';
    return {url: 'เรียก API ตรงๆ', open, text: `$ curl -s -i -X POST https://${host}/api/v1/register -d "email=bot1@example.com&password=12345678"\n` + (open ? 'HTTP/1.1 201 Created\n{"id":5021,"email":"bot1@example.com","verified":true}' : 'HTTP/1.1 404 Not Found')};
  };
  return {
  title: 'หน้าสมัครเก่ายังใช้ได้',
  foot: madeUp + 'โค้ดเป็นตัวอย่าง ชื่อหน้าและ API ในระบบของคุณจะต่างจากนี้',
  todo: [['หาหน้าและ API ที่เกี่ยวกับการสมัครให้ครบ ทั้งของเก่าและของใหม่', find[P.id]],
    ['ดู log ย้อนหลังว่ายังมีแอปหรือคู่ค้าเรียก API เก่าอยู่ไหม ถ้ามีให้ย้ายก่อน'], P.apply,
    ['ลองสมัครผ่าน API เก่า ต้องได้ 404', 'curl -s -o /dev/null -w "%{http_code}\\n" -X POST https://your-domain.example/api/v1/register'],
    ['ค้นบัญชีที่สมัครผ่านทางเก่าหลังวันที่เปิดหน้าใหม่ แล้วให้ยืนยันอีเมลใหม่']],
  notes: [['API เก่ามักมากกว่าหนึ่งตัว', 'ถ้ามี v1 ของการสมัคร มักมี v1 ของการลืมรหัสผ่านและ login ด้วย ให้ไล่ดูพร้อมกัน'],
    ['ลบไฟล์ HTML แล้วแต่ยังเปิดได้', 'CDN หรือเครื่องสำรองอาจเก็บของเก่าไว้ ต้องล้าง cache และ deploy ให้ครบทุกเครื่อง'],
    ['แอปมือถือรุ่นเก่ายังใช้อยู่', 'ให้ API เก่าบังคับขั้นตอนเดียวกับของใหม่ไปก่อน แล้วกำหนดวันปิด']],
  paths: [{path: '/page', label: 'เปิดหน้าสมัครเก่า'}, {path: '/api', label: 'สมัครผ่าน API เก่า'}],
  before: {text: 'สมัครผ่านทางเก่าได้ โดยไม่ผ่านการยืนยันที่เพิ่มในหน้าใหม่',
    see: {'/page': ['bad', 'ยังเปิดและสมัครได้'], '/api': ['bad', 'สร้างบัญชีได้ไม่จำกัด']}},
  options: [
    {id: 'remove', best: true, title: 'ลบทั้งหน้าและ API เก่า', note: 'เหลือทางสมัครทางเดียวที่ดูแลอยู่',
     result: 'สมัครได้ทางเดียว คือหน้าใหม่ที่ต้องยืนยันอีเมล',
     see: {'/page': ['ok', 'ไม่มีหน้านี้แล้ว'], '/api': ['ok', 'ไม่มี API นี้แล้ว']}, files: routes[P.id]},
    {id: 'page', title: 'ลบเฉพาะหน้า', note: 'API เก่ายังทำงานอยู่ข้างหลัง',
     result: 'คนทั่วไปไม่เจอแล้ว แต่โปรแกรมยังสมัครผ่าน API ได้',
     see: {'/page': ['ok', 'ไม่มีหน้านี้แล้ว'], '/api': ['bad', 'ยังสร้างบัญชีได้']}, files: [routes[P.id][0]]},
    {id: 'hide', useless: true, title: 'เอาลิงก์ออกจากเมนู', note: 'ไม่มีปุ่มให้กดเข้าหน้าเก่าแล้ว',
     result: 'แค่มองไม่เห็นลิงก์ คนที่รู้ที่อยู่ยังเปิดได้เหมือนเดิม',
     see: {'/page': ['bad', 'พิมพ์ที่อยู่เองก็ยังเปิดได้'], '/api': ['bad', 'ยังสร้างบัญชีได้']},
     files: [diff('menu.html')`
<a href="/register">สมัครสมาชิก</a>
-<a href="/register-old">สมัครแบบเดิม</a>`]}],
  respond,
  checks: get => [{name: 'หน้าเก่าเปิดไม่ได้', ok: !get('/page').open}, {name: 'API เก่าใช้ไม่ได้', ok: !get('/api').open}],
  compare: {title: 'สิ่งที่ได้จาก curl', text: id => `$ curl -sI https://${host}/register-old\nHTTP/1.1 ${respond(id, '/page').open ? '200 OK' : '404 Not Found'}\n\n${respond(id, '/api').text}`},
  leaks: /201 Created|200 OK/g
  };
}, {systems: code});
})();
