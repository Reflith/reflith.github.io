/* หัวข้อ: CORS อนุญาตทุกเว็บ
   header คัดจากการรันจริง ผลในหน้าจำลองคำนวณจาก header ตามกฎของเบราว์เซอร์ */
(() => {
const {page, diff, code, madeUp} = window.SHOP;
const api = 'api.shop.example.com', own = 'https://app.shop.example.com', old = 'https://old.shop.example.com', evil = 'https://coupon.example.net';
const allow = (opt, origin) => opt === 'list' ? origin === own : opt === 'sub' ? origin.endsWith('.shop.example.com') : true;
const headers = (id, opt, origin) => {
  const A = 'Access-Control-Allow-Origin', C = ['Access-Control-Allow-Credentials', 'true'];
  if (opt === 'star') return [[A, '*']];
  if (allow(opt, origin)) return [[A, origin], C];
  return id === 'laravel' && opt === 'list' ? [[A, own], C] : id === 'express' || id === 'fastapi' ? [C] : [];
};
// เบราว์เซอร์ให้อ่านผลของคำขอที่แนบ cookie เมื่อ header ตรงกับเว็บที่ขอ และอนุญาต credentials
const reads = (id, opt, origin) => { const h = Object.fromEntries(headers(id, opt, origin)); return h['Access-Control-Allow-Origin'] === origin && h['Access-Control-Allow-Credentials'] === 'true'; };
const conf = {
  next: (from, to) => [{name: 'proxy.js', lines: ['export function proxy(request) {', "  const origin = request.headers.get('origin');", '  const response = NextResponse.next();', ...(from ? ["-  response.headers.set('Access-Control-Allow-Origin', origin);", "-  response.headers.set('Access-Control-Allow-Credentials', 'true');", ...to.map(l => '+  ' + l)] : ['-  if (origin) {', ...to.map(l => '+  ' + l), "    response.headers.set('Access-Control-Allow-Origin', origin);", "    response.headers.set('Access-Control-Allow-Credentials', 'true');", '  }']), '  return response;', '}']}],
  fastapi: (from, to) => [{name: 'main.py', lines: ['app.add_middleware(', '    CORSMiddleware,', ...(from ? ["    allow_origins=['*'],", '-    allow_credentials=True,'] : ["-    allow_origins=['*'],"]), ...to.map(l => '+    ' + l), ...(from ? [] : ['    allow_credentials=True,']), ')']}],
  laravel: (from, to) => [{name: 'config/cors.php', lines: ["'paths' => ['api/*'],", "-'allowed_origins' => ['*'],", ...to.map(l => '+' + l), ...(from ? ["-'supports_credentials' => true,", "+'supports_credentials' => false,"] : ["'supports_credentials' => true,"])]}],
  express: (from, to) => [{name: 'app.js', lines: ["-app.use(cors({ origin: true, credentials: true }));", ...to.map(l => '+' + l)]}],
  spring: (from, to) => [{name: 'SecurityConfig.java', lines: ['@Bean', 'CorsConfigurationSource corsConfigurationSource() {', '    var cors = new CorsConfiguration();', '-    cors.setAllowedOriginPatterns(List.of("*"));', ...to.map(l => '+    ' + l), (from ? '-' : '') + '    cors.setAllowCredentials(true);', '    cors.setAllowedMethods(List.of("GET", "POST"));', '    var source = new UrlBasedCorsConfigurationSource();', '    source.registerCorsConfiguration("/**", cors);', '    return source;', '}']}],
  aspnet: (from, to) => [{name: 'Program.cs', lines: ['builder.Services.AddCors(o => o.AddDefaultPolicy(p => p', '-    .SetIsOriginAllowed(_ => true).AllowCredentials()', ...to.map(l => '+    ' + l), '    .AllowAnyHeader().AllowAnyMethod()));']}]};
const lines = {
  list: {next: ["if (['https://app.shop.example.com'].includes(origin)) {"], fastapi: ["allow_origins=['https://app.shop.example.com'],"], laravel: [`'allowed_origins' => ['${own}'],`], express: ['app.use(cors({', `  origin: ['${own}'],`, '  credentials: true', '}));'],
    spring: [`cors.setAllowedOrigins(List.of("${own}"));`], aspnet: [`.WithOrigins("${own}").AllowCredentials()`]},
  sub: {next: ["if (/^https:\\/\\/[a-z0-9-]+\\.shop\\.example\\.com$/.test(origin)) {"], fastapi: ["allow_origin_regex=r'https://[a-z0-9-]+\\.shop\\.example\\.com',"], laravel: ["'allowed_origins' => [],", "'allowed_origins_patterns' => ['~^https://[a-z0-9-]+\\.shop\\.example\\.com$~'],"],
    express: ['app.use(cors({', '  origin: /^https:\\/\\/[a-z0-9-]+\\.shop\\.example\\.com$/,', '  credentials: true', '}));'],
    spring: ['cors.setAllowedOriginPatterns(List.of("https://*.shop.example.com"));'], aspnet: ['.WithOrigins("https://*.shop.example.com")', '.SetIsOriginAllowedToAllowWildcardSubdomains().AllowCredentials()']},
  star: {next: ["response.headers.set('Access-Control-Allow-Origin', '*');"], fastapi: ['allow_credentials=False,'], laravel: ["'allowed_origins' => ['*'],"], express: ['app.use(cors());'], spring: ['cors.setAllowedOrigins(List.of("*"));'], aspnet: ['.AllowAnyOrigin()']}};
const trap = {
  next: ['ลืมตอบคำขอ OPTIONS', 'คำขอที่ส่ง JSON เบราว์เซอร์จะถามก่อนด้วย OPTIONS ต้องตอบ header ชุดเดียวกันและบอกวิธีที่อนุญาตด้วย'],
  fastapi: ['ใช้ * กับ <code>allow_credentials=True</code>', 'FastAPI จะส่งชื่อเว็บที่ขอกลับไปแทน * กลายเป็นอนุญาตทุกเว็บ'],
  laravel: ['ใช้ * กับ credentials แล้วยังอ่านได้', 'Laravel เห็นว่าตั้ง <code>supports_credentials</code> ไว้ จึงส่งชื่อเว็บที่ขอกลับไปแทน * กลายเป็นอนุญาตทุกเว็บ'],
  express: ['<code>origin: true</code>', 'แปลว่าส่งชื่อเว็บที่ขอกลับไปเสมอ ไม่ได้แปลว่าเปิดเฉพาะเว็บเรา'],
  spring: ['ตั้งแล้วไม่มี header เลย', 'ถ้าใช้ Spring Security ชื่อ bean ต้องเป็น <code>corsConfigurationSource</code> และต้องเปิด <code>http.cors()</code>'],
  aspnet: ['ตั้งแล้วไม่มี header เลย', '<code>app.UseCors()</code> ต้องมาก่อน <code>UseAuthorization()</code>']};

(window.TOPICS ??= {}).cors = Object.assign(P => {
  const make = opt => { const drop = opt === 'star', f = conf[P.id](drop, lines[opt][P.id]);
    // '*' ของ Laravel เหมือนเดิม เปลี่ยนแค่ credentials
    return drop && P.id === 'laravel' ? [{...f[0], lines: f[0].lines.filter(l => !l.includes("'allowed_origins'"))}] : f; };
  const row = (name, open) => `<div class="card"><b>${name}</b><br>${open ? '<mark>อ่านได้: มานี ใจดี 08x-xxx-1234</mark>' : 'เบราว์เซอร์ไม่ให้อ่านข้อมูล'}</div>`;
  return {
  title: 'CORS อนุญาตทุกเว็บ',
  foot: madeUp + P.tested,
  todo: [['จดชื่อเว็บทั้งหมดที่ต้องเรียก API นี้จากเบราว์เซอร์ แอปมือถือและ server ด้วยกันไม่ต้องใส่'], P.apply,
    ['ลองถามด้วยชื่อเว็บอื่น ต้องไม่ได้ชื่อนั้นกลับมา', 'curl -sI -H "Origin: https://evil.example" https://your-api.example/ | grep -i access-control'],
    ['เปิดเว็บของเราแล้วลอง login และใช้งานตามปกติ']],
  notes: [trap[P.id], ['CORS ไม่ใช่ตัวกันคนเข้า', 'มันแค่บอกเบราว์เซอร์ว่าให้เว็บไหนอ่านผลได้ <code>curl</code> ไม่สนใจค่านี้ API ต้องเช็กสิทธิ์เองเสมอ'],
    ['เช็กชื่อเว็บแบบหละหลวม', 'เช็กแค่ว่ามีคำว่า shop.example.com อยู่ จะโดน <code>shop.example.com.evil.net</code> หลอกได้ ต้องเทียบทั้งชื่อ']],
  paths: [{path: '/evil', label: 'เว็บอื่นเรียก API ของเรา'}, {path: '/own', label: 'เว็บของเราเรียก API'}],
  before: {text: 'ลูกค้าที่ login อยู่ แค่เปิดเว็บอื่น เว็บนั้นอาจอ่านข้อมูลลูกค้าได้',
    see: {'/evil': ['bad', 'เว็บไหนก็อ่านได้'], '/own': ['ok', 'ใช้งานได้ปกติ']}},
  options: [
    {id: 'list', best: true, title: 'ใส่ชื่อเว็บที่อนุญาตทีละชื่อ', note: 'มีแค่เว็บที่ต้องใช้ API นี้จริงๆ',
     result: 'มีแค่เว็บของเราที่อ่านได้',
     see: {'/evil': ['ok', 'อ่านไม่ได้ทั้งสองเว็บ'], '/own': ['ok', 'ใช้งานได้ปกติ']}, files: make('list')},
    {id: 'sub', title: 'อนุญาตทุกเว็บย่อยของเรา', note: 'ไม่ต้องมาเพิ่มชื่อทุกครั้งที่มีเว็บย่อยใหม่',
     result: 'เว็บแปลกหน้าอ่านไม่ได้แล้ว แต่ถ้าเว็บย่อยตัวไหนโดนยึด ก็อ่านได้',
     see: {'/evil': ['bad', 'เว็บย่อยที่เลิกดูแลยังอ่านได้'], '/own': ['ok', 'ใช้งานได้ปกติ']}, files: make('sub')},
    {id: 'star', title: 'ใช้ * แบบไม่รับ cookie', note: 'เหมาะกับ API ที่ใครก็อ่านได้อยู่แล้ว',
     result: 'เว็บอื่นอ่านข้อมูลลูกค้าไม่ได้ แต่เว็บของเราก็อ่านไม่ได้ด้วย',
     see: {'/evil': ['ok', 'อ่านข้อมูลของคนที่ login ไม่ได้'], '/own': ['warn', 'เว็บเราโหลดข้อมูลลูกค้าไม่ได้']}, files: make('star')}],
  respond(opt, path) {
    const r = o => reads(P.id, opt, o);
    if (path === '/own') return {works: r(own), url: own.slice(8), body: page(r(own) ? '<h1>สวัสดี มานี</h1><div class="card">คำสั่งซื้อล่าสุด #1001 กำลังจัดส่ง</div><div class="card">ที่อยู่ 12 ถนนสมมติ</div>' : '<h1>โหลดข้อมูลไม่ได้</h1><p>เบราว์เซอร์ไม่ให้หน้านี้อ่านข้อมูลของลูกค้าที่ login อยู่</p><span class="b">ลองใหม่</span>', 'บัญชีของฉัน')};
    return {evil: r(evil), old: r(old), url: evil.slice(8), body: page(row('coupon.example.net', r(evil)) + row('old.shop.example.com (เว็บย่อยที่เลิกดูแล)', r(old))).replace('<header>ร้านแก้วดินเผา<span></span></header>', '')};
  },
  checks: get => [{name: 'เว็บแปลกหน้าอ่านไม่ได้', ok: !get('/evil').evil}, {name: 'เว็บย่อยที่เลิกดูแลอ่านไม่ได้', ok: !get('/evil').old}, {name: 'เว็บของเราใช้ได้', ok: get('/own').works}],
  compare: {title: 'header ที่ API ตอบ', text: id => [evil, own].map(o => `$ curl -sI -H "Origin: ${o}" https://${api}/me\n` + (headers(P.id, id, o).map(h => h.join(': ')).join('\n') || '(ไม่มี header ของ CORS)')).join('\n\n')},
  leaks: /Access-Control-Allow-Origin: https:\/\/coupon\.example\.net/g
  };
}, {systems: code});
})();
