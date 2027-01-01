/* หัวข้อ: สั่งงานเครื่องผ่านช่องกรอก  ผลคัดจากการรันโค้ดชุดเดียวกัน */
(() => {
const {diff, code, topic} = window.SHOP;
const ways = {
  args: {
    next: [diff('app/thumb/route.js')`
-await promisify(exec)(\`convert uploads/\${name} -resize 300 thumb.jpg\`);
+await promisify(execFile)('convert', [\`uploads/\${name}\`, '-resize', '300', 'thumb.jpg']);`],
    fastapi: [diff('routers/thumb.py')`
-subprocess.run(f'convert uploads/{name} -resize 300 thumb.jpg', shell=True)
+subprocess.run(['convert', f'uploads/{name}', '-resize', '300', 'thumb.jpg'])`],
    laravel: [diff('ThumbController.php')`
-Process::run("convert uploads/{$request->name} -resize 300 thumb.jpg");
+Process::run(['convert', "uploads/{$request->name}", '-resize', '300', 'thumb.jpg']);`],
    express: [diff('routes/thumb.js')`
-exec(\`convert uploads/\${req.query.name} -resize 300 thumb.jpg\`, done);
+execFile('convert', [\`uploads/\${req.query.name}\`, '-resize', '300', 'thumb.jpg'], done);`],
    spring: [diff('ThumbController.java')`
-new ProcessBuilder("sh", "-c", "convert uploads/" + name + " -resize 300 thumb.jpg").start();
+new ProcessBuilder("convert", "uploads/" + name, "-resize", "300", "thumb.jpg").start();`],
    aspnet: [diff('Program.cs')`
-Process.Start("/bin/sh", ["-c", $"convert uploads/{name} -resize 300 thumb.jpg"]);
+Process.Start("convert", [$"uploads/{name}", "-resize", "300", "thumb.jpg"]);`]},
  lib: {
    next: [diff('app/thumb/route.js')`
-await promisify(exec)(\`convert uploads/\${name} -resize 300 thumb.jpg\`);
+await sharp(file).resize(300).toFile('thumb.jpg');`],
    fastapi: [diff('routers/thumb.py')`
-subprocess.run(f'convert uploads/{name} -resize 300 thumb.jpg', shell=True)
+with Image.open(file) as image:
+    image.thumbnail((300, 300))
+    image.save('thumb.jpg')`],
    laravel: [diff('ThumbController.php')`
-Process::run("convert uploads/{$request->name} -resize 300 thumb.jpg");
+ImageManager::gd()->read($file)->scale(width: 300)->save('thumb.jpg');`], express: [diff('routes/thumb.js')`
-exec(\`convert uploads/\${req.query.name} -resize 300 thumb.jpg\`, done);
+await sharp(file).resize(300).toFile('thumb.jpg');`], spring: [diff('ThumbController.java')`
-new ProcessBuilder("sh", "-c", "convert uploads/" + name + " -resize 300 thumb.jpg").start();
+Thumbnails.of(file).width(300).toFile("thumb.jpg");`], aspnet: [diff('Program.cs')`
-Process.Start("/bin/sh", ["-c", $"convert uploads/{name} -resize 300 thumb.jpg"]);
+using var image = Image.Load(file);
+image.Mutate(x => x.Resize(300, 0));
+image.Save("thumb.jpg");`]},
  strip: {
    next: [diff('app/thumb/route.js')`
+const name = searchParams.get('name').replaceAll(';', '');`],
    fastapi: [diff('routers/thumb.py')`
+name = name.replace(';', '')`],
    laravel: [diff('ThumbController.php')`
+$name = str_replace(';', '', $request->name);`], express: [diff('routes/thumb.js')`
+const name = req.query.name.replaceAll(';', '');`], spring: [diff('ThumbController.java')`
+name = name.replace(";", "");`], aspnet: [diff('Program.cs')`
+name = name.Replace(";", "");`]}};
const trap = {
  next: ['<code>spawn</code> ที่ใส่ <code>shell: true</code>', 'กลับไปมีปัญหาเดิมทันที และใน Server Action ก็โดนได้เหมือน API ทั่วไป'],
  fastapi: ['<code>os.system()</code>', 'เปิด shell เสมอ และไม่มีแบบส่งค่าแยก ให้เปลี่ยนเป็น <code>subprocess.run()</code> แบบ list'],
  laravel: ['<code>shell_exec()</code> และ <code>exec()</code>', 'ฟังก์ชันของ PHP กลุ่มนี้เปิด shell เสมอ ให้ใช้ <code>Process::run()</code> แบบส่งเป็น array'],
  express: ['<code>spawn</code> ที่ใส่ <code>shell: true</code>', 'กลับไปมีปัญหาเดิมทันที ให้เอาตัวเลือกนี้ออก'],
  spring: ['<code>Runtime.exec(String)</code>', 'ตัดคำที่ช่องว่างเอง ทำให้ส่งตัวเลือกเพิ่มได้ ให้ใช้ <code>ProcessBuilder</code> แบบแยกทีละค่า'],
  aspnet: ['ใส่ทุกอย่างใน <code>Arguments</code>', 'เป็นข้อความเดียว ผู้ใช้จึงเพิ่มตัวเลือกได้ ให้ใช้ <code>ArgumentList</code>']};
topic('command-injection', code, P => ({
  title: 'สั่งงานเครื่องผ่าน<span class="nw">ช่องกรอก</span>',
  todo: [['ค้นโค้ดหาจุดที่เรียกโปรแกรมภายนอก แล้วดูว่ามีค่าจากผู้ใช้ปนอยู่ไหม'], P.apply, ['ส่งชื่อไฟล์ที่มี ; และ $( ) ต้องได้แค่ error ว่าไม่พบไฟล์'], ['ให้แอปรันด้วยผู้ใช้ที่มีสิทธิ์น้อยที่สุด ถ้าพลาดอีกจะได้เสียหายน้อย']],
  notes: [trap[P.id], ['ค่าที่ขึ้นต้นด้วย -', 'โปรแกรมปลายทางอาจอ่านเป็นตัวเลือก ให้เช็กรูปแบบชื่อไฟล์ก่อน หรือเติมโฟลเดอร์นำหน้าเสมอ'], ['งานที่ตั้งเวลาไว้', 'ชื่อไฟล์ที่เก็บในฐานข้อมูลแล้วถูกใช้ทีหลังใน cron ก็โดนได้เหมือนกัน']],
  paths: [{path: '/evil', label: 'ส่งชื่อไฟล์ที่มีคำสั่งต่อท้าย', check: 'ชื่อไฟล์ไม่กลายเป็นคำสั่ง'}, {path: '/own', label: 'ย่อรูปตามปกติ'}],
  before: {text: 'เอาชื่อไฟล์ไปต่อเป็นคำสั่ง shell ใส่คำสั่งอื่นต่อท้ายก็ทำงานด้วย', see: [['bad', 'คำสั่ง id ทำงานบนเครื่อง'], ['ok', 'ย่อรูปได้']]},
  options: [
    {id: 'args', best: true, title: 'ส่งค่าแยกทีละตัว ไม่ผ่าน shell', note: 'เรียกโปรแกรมตรงๆ', result: 'ข้อความทั้งก้อนเป็นแค่ชื่อไฟล์ ไม่มีใครตีความเป็นคำสั่ง', see: [['ok', 'ไม่พบไฟล์ชื่อนี้'], ['ok', 'ย่อรูปได้']], files: ways.args[P.id]},
    {id: 'lib', title: 'ใช้ library แทนการเรียกโปรแกรม', note: 'ย่อรูปในโค้ดของเราเลย', result: 'ไม่มีการเรียกคำสั่งของเครื่องอีก ปัญหานี้จึงหายไปทั้งหมด', see: [['ok', 'ไม่พบไฟล์ชื่อนี้'], ['ok', 'ย่อรูปได้']], files: ways.lib[P.id]},
    {id: 'strip', useless: true, title: 'ตัดเครื่องหมาย ; ออก', note: 'ลบตัวที่ใช้ต่อคำสั่ง', result: 'shell มีวิธีต่อคำสั่งอีกหลายแบบ เช่น $( ) และ |', see: [['bad', 'ใช้ $( ) แทนก็ได้ผล'], ['ok', 'ย่อรูปได้']], files: ways.strip[P.id]}],
  respond(opt, path) {
    const url = 'server ของร้าน';
    if (path === '/own') return {url, text: 'name=cup.jpg\n\n> convert uploads/cup.jpg …\nสร้าง thumb.jpg แล้ว'};
    if (opt === 'args' || opt === 'lib') return {url, text: `name=cup.jpg; id\n\n${opt === 'args' ? '> convert "uploads/cup.jpg; id" …\n' : ''}error: ไม่พบไฟล์ "cup.jpg; id"`};
    return opt === 'strip' ? {url, bad: true, text: 'name=cup.jpg$(id)\n\n> convert uploads/cup.jpg$(id) …\nerror: ไม่พบไฟล์\n"cup.jpguid=33(www-data)"'} : {url, bad: true, text: 'name=cup.jpg; id\n\n> convert uploads/cup.jpg; id …\nuid=33(www-data) gid=33(www-data)'};
  },
  leaks: /uid=33\(www-data\)(?: gid=33\(www-data\))?/g}));
})();
