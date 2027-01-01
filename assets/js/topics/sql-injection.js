/* หัวข้อ: SQL injection  ผลคัดจากการรันโค้ดชุดเดียวกันกับ MariaDB */
(() => {
const {host, page, diff, code, madeUp} = window.SHOP;
const all = [['1001', 'manee@example.com', '590'], ['1002', 'piti@example.com', '1,290'], ['1003', 'chujai@example.com', '340'], ['1004', 'weera@example.com', '2,150']];
const list = (q, rows) => page(`<h1>ค้นคำสั่งซื้อ</h1><label><i style="max-width:none">${q}</i></label>${rows.length ? `<table><tr><th>เลขที่</th><th>อีเมล</th><th>ยอด</th></tr>${rows.map(r => `<tr><td>${r[0]}</td><td>${rows.length > 1 ? `<mark>${r[1]}</mark>` : r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table>` : '<p>ไม่พบคำสั่งซื้อ</p>'}`);
const ways = {
  bind: {
    next: [diff('app/orders/route.js')`
-await db.query(\`SELECT * FROM orders WHERE email = '\${email}'\`);
+await db.execute('SELECT * FROM orders WHERE email = ?', [email]);
-await db.query(\`SELECT * FROM orders WHERE id = \${id}\`);
+await db.execute('SELECT * FROM orders WHERE id = ?', [id]);`],
    fastapi: [diff('routers/orders.py')`
-db.execute(text(f"SELECT * FROM orders WHERE email = '{email}'"))
+db.execute(text('SELECT * FROM orders WHERE email = :email'), {'email': email})
-db.execute(text(f'SELECT * FROM orders WHERE id = {id}'))
+db.execute(text('SELECT * FROM orders WHERE id = :id'), {'id': id})`],
    laravel: [diff('OrderController.php')`
-DB::select("SELECT * FROM orders WHERE email = '$email'");
+DB::select('SELECT * FROM orders WHERE email = ?', [$email]);
-DB::select("SELECT * FROM orders WHERE id = $id");
+DB::select('SELECT * FROM orders WHERE id = ?', [$id]);`],
    express: [diff('routes/orders.js')`
-await db.query(\`SELECT * FROM orders WHERE email = '\${email}'\`);
+await db.execute('SELECT * FROM orders WHERE email = ?', [email]);
-await db.query(\`SELECT * FROM orders WHERE id = \${id}\`);
+await db.execute('SELECT * FROM orders WHERE id = ?', [id]);`],
    spring: [diff('OrderDao.java')`
-jdbc.queryForList("SELECT * FROM orders WHERE email = '" + email + "'");
+jdbc.queryForList("SELECT * FROM orders WHERE email = ?", email);
-jdbc.queryForList("SELECT * FROM orders WHERE id = " + id);
+jdbc.queryForList("SELECT * FROM orders WHERE id = ?", id);`],
    aspnet: [diff('OrderStore.cs')`
-await db.QueryAsync<Order>($"SELECT * FROM orders WHERE email = '{email}'");
+await db.QueryAsync<Order>("SELECT * FROM orders WHERE email = @email", new { email });
-await db.QueryAsync<Order>($"SELECT * FROM orders WHERE id = {id}");
+await db.QueryAsync<Order>("SELECT * FROM orders WHERE id = @id", new { id });`]},
  orm: {
    next: [diff('app/orders/route.js')`
-await db.query(\`SELECT * FROM orders WHERE email = '\${email}'\`);
+await prisma.order.findMany({ where: { email } });
-await db.query(\`SELECT * FROM orders WHERE id = \${id}\`);
+await prisma.order.findMany({ where: { id: Number(id) || 0 } });`],
    fastapi: [diff('routers/orders.py')`
-db.execute(text(f"SELECT * FROM orders WHERE email = '{email}'"))
+db.scalars(select(Order).where(Order.email == email)).all()
-db.execute(text(f'SELECT * FROM orders WHERE id = {id}'))
+db.get(Order, id)`],
    laravel: [diff('OrderController.php')`
-DB::select("SELECT * FROM orders WHERE email = '$email'");
+Order::where('email', $email)->get();
-DB::select("SELECT * FROM orders WHERE id = $id");
+Order::find($id);`],
    express: [diff('routes/orders.js')`
-await db.query(\`SELECT * FROM orders WHERE email = '\${email}'\`);
+await knex('orders').where({ email });
-await db.query(\`SELECT * FROM orders WHERE id = \${id}\`);
+await knex('orders').where({ id });`],
    spring: [diff('OrderRepository.java')`
+interface OrderRepository extends JpaRepository<Order, Integer> {
+    List<Order> findByEmail(String email);
+}`, diff('OrderController.java')`
-dao.searchByEmail(email);
+orders.findByEmail(email);
-dao.searchById(id);
+orders.findById(id);`],
    aspnet: [diff('OrderStore.cs')`
-await db.QueryAsync<Order>($"SELECT * FROM orders WHERE email = '{email}'");
+await shop.Orders.Where(o => o.Email == email).ToListAsync();
-await db.QueryAsync<Order>($"SELECT * FROM orders WHERE id = {id}");
+await shop.Orders.FindAsync(id);`]},
  strip: {
    next: [diff('app/orders/route.js')`
+email = email.replaceAll("'", '');
+id = id.replaceAll("'", '');
await db.query(\`SELECT * FROM orders WHERE email = '\${email}'\`);
await db.query(\`SELECT * FROM orders WHERE id = \${id}\`);`],
    fastapi: [diff('routers/orders.py')`
+email = email.replace("'", '')
+id = id.replace("'", '')
db.execute(text(f"SELECT * FROM orders WHERE email = '{email}'"))
db.execute(text(f'SELECT * FROM orders WHERE id = {id}'))`],
    laravel: [diff('OrderController.php')`
+$email = str_replace("'", '', $email);
+$id = str_replace("'", '', $id);
DB::select("SELECT * FROM orders WHERE email = '$email'");
DB::select("SELECT * FROM orders WHERE id = $id");`],
    express: [diff('routes/orders.js')`
+email = email.replaceAll("'", '');
+id = id.replaceAll("'", '');
await db.query(\`SELECT * FROM orders WHERE email = '\${email}'\`);
await db.query(\`SELECT * FROM orders WHERE id = \${id}\`);`],
    spring: [diff('OrderDao.java')`
+email = email.replace("'", "");
+id = id.replace("'", "");
jdbc.queryForList("SELECT * FROM orders WHERE email = '" + email + "'");
jdbc.queryForList("SELECT * FROM orders WHERE id = " + id);`],
    aspnet: [diff('OrderStore.cs')`
+email = email.Replace("'", "");
+id = id.Replace("'", "");
await db.QueryAsync<Order>($"SELECT * FROM orders WHERE email = '{email}'");
await db.QueryAsync<Order>($"SELECT * FROM orders WHERE id = {id}");`]}};
const find = {next: 'grep -rnE "(query|RawUnsafe)\\(" app/ lib/', fastapi: `grep -rnE "(execute|text)\\(f[\\"']" --include=*.py .`, laravel: `grep -rnE "(DB::(select|raw|statement)|whereRaw|orderByRaw)\\(.*\\$" app/`, express: 'grep -rnE "(query|raw)\\(\\`" --include=*.js . --exclude-dir=node_modules', spring: `grep -rnE '(query|execute|Query).*" ?\\+' src/main/java`, aspnet: `grep -rnE '(Query|Execute|FromSqlRaw)[A-Za-z<>]*\\(\\$"' --include=*.cs .`};
const trap = {
  next: ['ใช้ Prisma แล้วยังพลาดได้', '<code>$queryRawUnsafe</code> รับ SQL ตรงๆ ให้ใช้ <code>$queryRaw</code> แบบ template ซึ่งแยกค่าให้เอง'],
  fastapi: ['<code>text()</code> ที่เป็น f-string', 'ตัว f หน้าข้อความทำให้ค่าถูกต่อเข้าไปก่อนถึงฐานข้อมูล ให้ใช้ <code>:ชื่อ</code> แล้วส่งค่าแยก'],
  laravel: ['ใช้ Eloquent แล้วยังพลาดได้', '<code>whereRaw</code>, <code>orderByRaw</code> และ <code>DB::raw</code> รับ SQL ตรงๆ ต้องส่งค่าแยกเหมือนกัน'],
  express: ['<code>query</code> กับ <code>execute</code>', 'ใน mysql2 <code>execute</code> ส่งค่าแยกจากคำสั่งจริง และควรเช็กว่าค่าที่รับมาเป็นข้อความ ไม่ใช่ object'],
  spring: ['ใช้ JPA แล้วยังพลาดได้', '<code>@Query</code> ที่ต่อข้อความเองก็โดนได้ ให้ใช้ <code>:email</code> แล้วส่งค่าด้วย <code>@Param</code>'],
  aspnet: ['ใช้ EF Core แล้วยังพลาดได้', '<code>FromSqlRaw</code> ที่ต่อข้อความเองก็โดนได้ ให้ใช้ <code>FromSql</code> ซึ่งแยกค่าให้']};

(window.TOPICS ??= {})['sql-injection'] = Object.assign(P => {
  const text = "' OR '1'='1", num = '1001 OR 1=1';
  const respond = (opt, path) => {
    const isText = path === '/email', open = !opt || (opt === 'strip' && !isText), q = isText ? text : num;
    const sql = opt === 'bind' || opt === 'orm' ? `SELECT * FROM orders WHERE ${isText ? 'email' : 'id'} = ?\nค่าที่ส่งแยก: ${q}` : isText ? `SELECT * FROM orders WHERE email = '${opt === 'strip' ? text.replaceAll("'", '') : text}'` : `SELECT * FROM orders WHERE id = ${num}`;
    // ส่งค่าแยก: MariaDB อ่าน "1001 OR 1=1" เป็นเลข 1001 จึงได้รายการเดียว ส่วน ORM ของ Next.js, Spring และ ASP.NET ไม่รับค่าที่ไม่ใช่ตัวเลขตั้งแต่ต้น
    const one = !isText && !(opt === 'orm' && /next|spring|aspnet/.test(P.id));
    return {url: host + '/admin/orders', open, sql, body: list(q, open ? all : one ? [all[0]] : [])};
  };
  return {
  title: 'SQL injection',
  foot: madeUp + P.tested + ' ต่อกับ MariaDB',
  todo: [['หาจุดที่เอาค่าจากผู้ใช้ไปต่อเป็นคำสั่ง SQL ให้ครบทั้งระบบ ไม่ใช่แค่หน้าที่เจอ', find[P.id]], P.apply,
    ["ลองใส่ <code>' OR '1'='1</code> ในช่องค้นหาของเครื่องทดสอบ ต้องไม่ได้ข้อมูลเพิ่ม"],
    ['ลดสิทธิ์ของบัญชีฐานข้อมูลที่เว็บใช้ ให้เหลือเฉพาะตารางและคำสั่งที่ต้องใช้']],
  notes: [trap[P.id],
    ['ชื่อตารางและชื่อคอลัมน์ส่งแบบแยกไม่ได้', 'ถ้าให้ผู้ใช้เลือกคอลัมน์ที่เรียง ให้เทียบกับรายชื่อที่กำหนดไว้ในโค้ด'],
    ['รหัสผ่านในฐานข้อมูล', 'ถ้าเคยโดนดึงข้อมูลไป ต้องเก็บรหัสผ่านแบบ hash ด้วย bcrypt หรือ Argon2 และให้ผู้ใช้ตั้งใหม่']],
  paths: [{path: '/email', label: "ค้นอีเมลด้วย ' OR '1'='1"}, {path: '/id', label: 'ค้นเลขที่ด้วย 1001 OR 1=1'}],
  before: {text: 'สิ่งที่พิมพ์ในช่องค้นหากลายเป็นส่วนหนึ่งของคำสั่ง SQL',
    see: {'/email': ['bad', 'ได้คำสั่งซื้อของทุกคน'], '/id': ['bad', 'ได้คำสั่งซื้อของทุกคน']}},
  options: [
    {id: 'bind', best: true, title: 'ส่งค่าแยกจากคำสั่ง SQL', note: 'ใช้ ? หรือ @ชื่อ แทนการต่อข้อความ',
     result: 'ฐานข้อมูลมองสิ่งที่พิมพ์เป็นแค่ค่า ไม่ใช่คำสั่ง',
     see: {'/email': ['ok', 'ไม่ได้ข้อมูลของคนอื่น'], '/id': ['ok', 'ไม่ได้รายการอื่นเพิ่ม']}, files: ways.bind[P.id]},
    {id: 'orm', title: 'ใช้ ORM หรือ query builder', note: 'ไม่ต้องเขียน SQL เอง และแยกค่าให้อัตโนมัติ',
     result: 'ปลอดภัยเหมือนส่งค่าแยก แต่ต้องแก้โค้ดมากกว่า',
     see: {'/email': ['ok', 'ไม่ได้ข้อมูลของคนอื่น'], '/id': ['ok', 'ไม่ได้รายการอื่นเพิ่ม']}, files: ways.orm[P.id]},
    {id: 'strip', title: "ตัดเครื่องหมาย ' ออก", note: 'แก้เร็ว แต่ยังต่อข้อความเป็น SQL อยู่',
     result: 'ช่องอีเมลรอดแล้ว แต่ช่องตัวเลขไม่ต้องใช้เครื่องหมายนี้ก็โดนได้',
     see: {'/email': ['ok', "ไม่ได้ข้อมูล แต่ชื่ออย่าง O'Brien จะเพี้ยน"], '/id': ['bad', 'ยังได้คำสั่งซื้อของทุกคน']}, files: ways.strip[P.id]}],
  respond,
  checks: get => [{name: 'ช่องข้อความ', ok: !get('/email').open}, {name: 'ช่องตัวเลข', ok: !get('/id').open}],
  compare: {title: 'คำสั่งที่ไปถึงฐานข้อมูล', text: id => respond(id, '/email').sql + '\n\n' + respond(id, '/id').sql},
  leaks: /OR '1'='1'|OR 1=1$/gm
  };
}, {systems: code});
})();
