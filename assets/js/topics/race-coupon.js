/* หัวข้อ: ใช้คูปองใบเดียวได้หลายครั้ง (race condition)  ผลคัดจากการส่ง 5 คำขอพร้อมกันไปที่โค้ดชุดเดียวกันกับ MariaDB */
(() => {
const {host, page, diff, code, topic} = window.SHOP;
const sql = "UPDATE coupons SET used = 1 WHERE code = ? AND used = 0";
const ways = {
  atomic: {
    next: [diff('app/redeem/route.js')`
-const [[coupon]] = await db.execute('SELECT used FROM coupons WHERE code = ?', [code]);
-if (coupon.used) return new Response(null, { status: 409 });
-await db.execute('UPDATE coupons SET used = 1 WHERE code = ?', [code]);
+const [result] = await db.execute(
+  'UPDATE coupons SET used = 1 WHERE code = ? AND used = 0', [code]);
+if (result.affectedRows === 0) return new Response(null, { status: 409 });`],
    fastapi: [diff('routers/coupon.py')`
-coupon = db.scalar(select(Coupon).where(Coupon.code == code))
-if coupon.used:
-    raise HTTPException(409)
-coupon.used = True
+result = db.execute(update(Coupon)
+    .where(Coupon.code == code, Coupon.used == False).values(used=True))
db.commit()
+if result.rowcount == 0:
+    raise HTTPException(409)`],
    laravel: [diff('CouponController.php')`
-$coupon = Coupon::where('code', $code)->first();
-abort_if($coupon->used, 409);
-$coupon->update(['used' => 1]);
+$used = Coupon::where('code', $code)->where('used', 0)->update(['used' => 1]);
+abort_if($used === 0, 409);`],
    express: [diff('routes/coupon.js')`
-const [[coupon]] = await db.execute('SELECT used FROM coupons WHERE code = ?', [code]);
-if (coupon.used) return res.sendStatus(409);
-await db.execute('UPDATE coupons SET used = 1 WHERE code = ?', [code]);
+const [result] = await db.execute(
+  'UPDATE coupons SET used = 1 WHERE code = ? AND used = 0', [code]);
+if (result.affectedRows === 0) return res.sendStatus(409);`],
    spring: [diff('CouponController.java')`
-if (coupons.findByCode(code).isUsed()) return ResponseEntity.status(409).build();
-db.update("UPDATE coupons SET used = 1 WHERE code = ?", code);
+int used = db.update("UPDATE coupons SET used = 1 WHERE code = ? AND used = 0", code);
+if (used == 0) return ResponseEntity.status(409).build();`],
    aspnet: [diff('Program.cs')`
-if (await db.ExecuteScalarAsync<bool>("SELECT used FROM coupons WHERE code = @code", new { code }))
-    return Results.Conflict();
-await db.ExecuteAsync("UPDATE coupons SET used = 1 WHERE code = @code", new { code });
+var used = await db.ExecuteAsync(
+    "UPDATE coupons SET used = 1 WHERE code = @code AND used = 0", new { code });
+if (used == 0) return Results.Conflict();`]},
  lock: {
    next: [diff('app/redeem/route.js')`
+await conn.beginTransaction();
-const [[coupon]] = await conn.execute('SELECT used FROM coupons WHERE code = ?', [code]);
+const [[coupon]] = await conn.execute('SELECT used FROM coupons WHERE code = ? FOR UPDATE', [code]);
+// เช็ก แล้วอัปเดตใน transaction เดียวกัน
+await conn.commit();`],
    fastapi: [diff('routers/coupon.py')`
-coupon = db.scalar(select(Coupon).where(Coupon.code == code))
+coupon = db.scalar(select(Coupon).where(Coupon.code == code).with_for_update())
if coupon.used:
    raise HTTPException(409)
coupon.used = True
db.commit()`],
    laravel: [diff('CouponController.php')`
+DB::transaction(function () use ($code) {
-    $coupon = Coupon::where('code', $code)->first();
+    $coupon = Coupon::where('code', $code)->lockForUpdate()->first();
    abort_if($coupon->used, 409);
    $coupon->update(['used' => 1]);
+});`], express: [diff('routes/coupon.js')`
+await conn.beginTransaction();
-const [[coupon]] = await conn.execute('SELECT used FROM coupons WHERE code = ?', [code]);
+const [[coupon]] = await conn.execute('SELECT used FROM coupons WHERE code = ? FOR UPDATE', [code]);
+// เช็ก แล้วอัปเดตใน transaction เดียวกัน
+await conn.commit();`], spring: [diff('CouponRepository.java')`
+@Lock(LockModeType.PESSIMISTIC_WRITE)
Coupon findByCode(String code);`, diff('CouponController.java')`
+@Transactional
@PostMapping("/redeem")`], aspnet: [diff('Program.cs')`
+using var tx = await db.BeginTransactionAsync();
-"SELECT used FROM coupons WHERE code = @code"
+"SELECT used FROM coupons WHERE code = @code FOR UPDATE"
+await tx.CommitAsync();`]}};
const trap = {
  next: ['เก็บไว้ในตัวแปรแทนฐานข้อมูล', 'Next.js รันพร้อมกันหลายตัวและเริ่มใหม่ได้ตลอด ตัวล็อกในหน่วยความจำจึงกันไม่ได้'],
  fastapi: ['<code>rowcount</code>', 'นับแถวที่ตรงเงื่อนไข ถ้าได้ 0 แปลว่ามีคนใช้ไปแล้ว ห้ามข้ามการเช็กนี้'],
  laravel: ['<code>$coupon->save()</code>', 'เขียนทับโดยไม่เช็กว่ามีคนใช้ไปก่อน ให้ใส่เงื่อนไขในคำสั่ง update เสมอ'],
  express: ['<code>affectedRows</code>', 'นับแถวที่ตรงเงื่อนไข ถ้าได้ 0 แปลว่ามีคนใช้ไปแล้ว ห้ามข้ามการเช็กนี้'],
  spring: ['<code>@Transactional</code> อย่างเดียวไม่พอ', 'สองคำขออ่านค่าเดิมพร้อมกันได้อยู่ดี ต้องมีการล็อกหรือเงื่อนไขใน update'],
  aspnet: ['ใช้ EF Core', 'ใช้ <code>ExecuteUpdateAsync</code> แบบมีเงื่อนไข หรือเพิ่ม concurrency token ให้ตาราง']};
topic('race-coupon', code, P => ({
  title: 'ใช้คูปองใบเดียว<span class="nw">ได้หลายครั้ง</span>',
  todo: [['หาทุกอย่างที่ใช้ได้ครั้งเดียวหรือมีจำนวนจำกัด เช่น คูปอง คะแนน ยอดเงิน สต็อก และ OTP'], P.apply, ['ส่ง 20 คำขอพร้อมกันบนเครื่องทดสอบ ต้องสำเร็จแค่ครั้งเดียว'], ['เช็กข้อมูลเก่าว่ามีคูปองที่ถูกใช้เกินหนึ่งครั้งไหม']],
  notes: [trap[P.id], ['ยอดเงินและคะแนน', 'หักในคำสั่งเดียวด้วย <code>balance = balance - ? WHERE balance &gt;= ?</code> ไม่ใช่อ่านมาลบเองแล้วเขียนกลับ'], ['คำขอซ้ำจากลูกค้าเอง', 'เน็ตหลุดแล้วกดใหม่ก็ส่งซ้ำได้ ให้ใช้ idempotency key กับการจ่ายเงิน']],
  paths: [{path: '/race', label: 'กดใช้คูปอง 5 ครั้งพร้อมกัน', check: 'คูปองใบเดียวใช้ได้ครั้งเดียว'}, {path: '/own', label: 'ใช้คูปองตามปกติ'}],
  before: {text: 'ทุกคำขออ่านเจอว่าคูปองยังไม่ถูกใช้ ก่อนที่ใครจะเขียนว่าใช้แล้ว', see: [['bad', 'ได้ส่วนลด 5 ครั้ง'], ['ok', 'ได้ส่วนลด 1 ครั้ง']]},
  options: [
    {id: 'atomic', best: true, title: 'เช็กและใช้ในคำสั่งเดียว', note: 'ให้ฐานข้อมูลเป็นคนตัดสิน', result: 'มีแค่คำขอแรกที่เปลี่ยนค่าได้ ที่เหลือได้ 409', see: [['ok', 'สำเร็จครั้งเดียว'], ['ok', 'ได้ส่วนลด 1 ครั้ง']], files: ways.atomic[P.id]},
    {id: 'lock', title: 'ล็อกแถวก่อนอ่าน', note: 'เหมาะเมื่อมีหลายขั้นตอน', result: 'คำขออื่นต้องรอจนคนแรกเสร็จ แล้วจะเห็นว่าคูปองถูกใช้ไปแล้ว', see: [['ok', 'สำเร็จครั้งเดียว'], ['ok', 'ได้ส่วนลด 1 ครั้ง']], files: ways.lock[P.id]},
    {id: 'button', useless: true, title: 'ปิดปุ่มหลังกด', note: 'กันกดซ้ำที่หน้าเว็บ', result: 'คนโจมตีไม่ได้กดปุ่ม แต่ส่งคำขอตรงๆ พร้อมกัน', see: [['bad', 'ได้ส่วนลด 5 ครั้ง'], ['ok', 'ได้ส่วนลด 1 ครั้ง']], files: [diff('public/checkout.js')`
redeemForm.onsubmit = () => {
+  redeemButton.disabled = true;
};`]}],
  respond(opt, path) {
    if (path === '/own') return {url: host + '/cart', body: page('<h1>ตะกร้า</h1><div class="card"><b>แก้วทรงสูง</b> 590 บาท<br>คูปอง CLAY100 ลด 100 บาท</div><p>จ่าย <b>490 บาท</b></p>', 'มานี'), line: 'ใช้ปกติ: 200 OK ลด 100 บาท'};
    const safe = opt === 'atomic' || opt === 'lock';
    return {url: 'โปรแกรมส่งคำขอ', bad: !safe, text: 'POST /redeem code=CLAY100\n\n' + [1, 2, 3, 4, 5].map(n => `คำขอที่ ${n}  ${safe && n > 1 ? '409 คูปองถูกใช้แล้ว' : '200 ลด 100 บาท'}`).join('\n') + `\n\nลดรวม ${safe ? 100 : 500} บาท`};
  },
  leaks: /ลดรวม 500 บาท/g}));
})();
