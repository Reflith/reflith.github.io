/* หัวข้อ: Google Maps key ใช้ที่ไหนก็ได้  คำตอบของ Google เขียนตามเอกสาร ยังไม่ได้เรียกจริง key ในหน้านี้เป็นของปลอม */
(() => {
const {host, page, diff, madeUp} = window.SHOP;
const key = 'EXAMPLE-MAPS-KEY';
const map = page(`<h1>แวะมาที่ร้าน</h1><div style="position:relative;height:190px;background:#dfe8d5;border-radius:8px;overflow:hidden"><svg viewBox="0 0 600 190" width="100%" height="100%" preserveAspectRatio="none"><path d="M0 60h600M0 140h600M150 0v190M420 0v190" stroke="#fff" stroke-width="16"/><path d="M0 190L230 0" stroke="#f6d98b" stroke-width="18"/></svg><b style="position:absolute;left:46%;top:38%;padding:4px 12px;background:#c0392b;color:#fff;border-radius:14px">ร้านแก้วดินเผา</b></div>`);
const set = (sites, apis) => diff('Google Cloud: หน้า Credentials')`
${sites ? '-Application restrictions: None\n+Application restrictions: Websites\n+    https://shop.example.com/*' : 'Application restrictions: None'}
${apis ? '-API restrictions: Don’t restrict key\n+API restrictions: Restrict key\n+    Maps JavaScript API' : 'API restrictions: Don’t restrict key'}`;
const google = {id: 'google', name: 'Google Cloud', osName: '', prompt: '$ '};

(window.TOPICS ??= {})['maps-key'] = Object.assign(P => {
  const respond = (opt, path) => {
    if (path === '/map') return {url: host + '/contact', body: map};
    const site = opt === 'lock' || opt === 'site', geo = site ? 'REQUEST_DENIED' : 'OK', img = opt === 'lock' ? '403 Forbidden' : '200 OK';
    return {url: 'เครื่องของคนอื่น', geo, img, text: `# แปลงที่อยู่เป็นพิกัด
$ curl "https://maps.googleapis.com/maps/api/geocode/json?address=Bangkok&key=${key}"
"status": "${geo}"

# ขอรูปแผนที่ โดยปลอมว่ามาจากเว็บเรา
$ curl -sI -H "Referer: https://${host}/" "https://maps.googleapis.com/maps/api/staticmap?center=Bangkok&zoom=12&size=600x300&key=${key}"
HTTP/1.1 ${img}`};
  };
  return {
  title: 'Google Maps key ใช้ที่ไหนก็ได้',
  foot: madeUp + 'key เป็นของปลอม คำตอบของ Google เขียนตามเอกสาร ยังไม่ได้เรียกจริง',
  todo: [
    ['ดูในหน้า Metrics ก่อนว่า key นี้ถูกเรียกใช้ API ไหนบ้าง จะได้ไม่ปิดตัวที่ใช้อยู่'],
    ['จำกัดเว็บและ API ในครั้งเดียว ถ้าใช้ API อื่นด้วยให้เพิ่ม <code>--api-target</code> อีกบรรทัด', 'gcloud services api-keys update KEY_ID --allowed-referrers="https://your-domain.example/*" --api-target=service=maps-backend.googleapis.com'],
    ['ออก key ใหม่ที่จำกัดแล้ว เปลี่ยนในเว็บ แล้วลบ key เก่า เพราะอาจมีคนเก็บไปแล้ว'],
    ['ตั้งเพดานการใช้ต่อวันและแจ้งเตือนค่าใช้จ่ายไว้']],
  notes: [
    ['key ในหน้าเว็บซ่อนไม่ได้', 'เบราว์เซอร์ต้องใช้ key เพื่อโหลดแผนที่ ใครเปิดดูโค้ดก็เห็น จึงต้องจำกัดที่ตัว key'],
    ['ฝั่ง server ก็เรียก Google', 'ใช้ key อีกตัวที่จำกัดด้วย IP ของ server และอย่าเอามาใช้ในหน้าเว็บ'],
    ['จำกัดแล้วก็ยังปลอมได้บ้าง', 'โปรแกรมปลอมชื่อเว็บต้นทางได้ เพดานการใช้จึงยังจำเป็น']],
  paths: [{path: '/other', label: 'คนอื่นเอา key ไปใช้'}, {path: '/map', label: 'แผนที่ในเว็บของเรา'}],
  before: {text: 'ใครก๊อป key จากหน้าเว็บไป ก็ใช้ได้โดยเราเป็นคนจ่าย',
    see: {'/other': ['bad', 'ใช้ได้ทุก API จากทุกที่'], '/map': ['ok', 'แผนที่ขึ้นปกติ']}},
  options: [
    {id: 'lock', best: true, title: 'จำกัดทั้งเว็บและ API', note: 'ใช้ได้เฉพาะเว็บเรา และเฉพาะแผนที่ที่ใช้จริง แล้วออก key ใหม่',
     result: 'เอา key ไปใช้กับ API อื่นไม่ได้ ส่วนแผนที่ในเว็บยังขึ้นปกติ',
     see: {'/other': ['ok', 'โดนปฏิเสธทั้งสองแบบ'], '/map': ['ok', 'แผนที่ขึ้นปกติ']}, files: [set(1, 1)],
     run: [[`gcloud services api-keys update KEY_ID --allowed-referrers="https://${host}/*" --api-target=service=maps-backend.googleapis.com`]]},
    {id: 'site', title: 'จำกัดเฉพาะเว็บ', note: 'ใช้ได้เมื่อเรียกจากเว็บเรา แต่ทุก API ยังเปิดอยู่',
     result: 'กันได้แค่บางส่วน เพราะชื่อเว็บต้นทางปลอมได้',
     see: {'/other': ['bad', 'ปลอมว่ามาจากเว็บเราแล้วใช้ได้'], '/map': ['ok', 'แผนที่ขึ้นปกติ']}, files: [set(1, 0)],
     run: [[`gcloud services api-keys update KEY_ID --allowed-referrers="https://${host}/*"`]]},
    {id: 'env', useless: true, title: 'ย้าย key ไปไว้ในไฟล์ .env', note: 'เอา key ออกจากโค้ดและ git',
     result: 'key หายไปจากโค้ด แต่ยังถูกส่งไปกับหน้าเว็บเหมือนเดิม',
     see: {'/other': ['bad', 'ยังก๊อปจากหน้าเว็บไปใช้ได้'], '/map': ['ok', 'แผนที่ขึ้นปกติ']},
     files: [diff('.env')`
+MAPS_KEY=${key}`, diff('contact.html')`
-<script src="https://maps.googleapis.com/maps/api/js?key=${key}"></script>
+<script src="https://maps.googleapis.com/maps/api/js?key={{ MAPS_KEY }}"></script>`], run: [['npm run build'], ['sudo systemctl restart shop']]}],
  respond,
  checks: get => [{name: 'เรียก API อื่นไม่ได้', ok: get('/other').geo !== 'OK'}, {name: 'ปลอมชื่อเว็บแล้วใช้ไม่ได้', ok: get('/other').img !== '200 OK'}],
  compare: {title: 'สิ่งที่คนอื่นได้เมื่อเอา key ไปใช้', text: id => respond(id, '/other').text},
  leaks: /"status": "OK"|200 OK/g
  };
}, {systems: [google]});
})();
