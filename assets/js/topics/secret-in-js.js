/* หัวข้อ: key ลับอยู่ในไฟล์ JavaScript  ผลของ Vite คัดจากการ build จริง ของ Next.js เขียนตามเอกสาร */
(() => {
const {diff, topic, madeUp} = window.SHOP;
const systems = [
  {id: 'vite', name: 'Vite', osName: 'React, Vue', pub: 'VITE_', read: 'import.meta.env.VITE_PAY_SECRET', file: 'assets/index-BxK3.js', tested: 'ผล build ลองจริงกับ Vite'},
  {id: 'next', name: 'Next.js', osName: 'React', pub: 'NEXT_PUBLIC_', read: 'process.env.NEXT_PUBLIC_PAY_SECRET', file: '_next/static/chunks/app-7c2.js', tested: 'เขียนตามเอกสารของ Next.js ยังไม่ได้ build จริง'}]
  .map(s => ({...s, prompt: '$ ', run: [['npm run build'], ['sudo systemctl restart shop']], apply: ['build ใหม่ แล้วเอาขึ้นเครื่องจริง', 'npm run build']}));
topic('secret-in-js', systems, P => {
  const next = P.id === 'next', key = 'sk_live_mock_9f2c';
  const call = [`-await fetch('https://pay.example/v1/charges', {`, `-  headers: { Authorization: 'Bearer ' + ${P.read} },`, `-  method: 'POST', body: JSON.stringify(order),`, '-});'];
  const api = next ? {name: 'app/api/pay/route.js', lines: ['+export async function POST(request) {', '+  const order = await checkOrder(await request.json());', "+  const res = await fetch('https://pay.example/v1/charges', {", "+    headers: { Authorization: 'Bearer ' + process.env.PAY_SECRET },", "+    method: 'POST', body: JSON.stringify(order),", '+  });', '+  return Response.json(await res.json());', '+}']}
    : {name: 'server/pay.js', lines: ["+app.post('/api/pay', requireLogin, async (req, res) => {", '+  const order = await checkOrder(req.body);', "+  const r = await fetch('https://pay.example/v1/charges', {", "+    headers: { Authorization: 'Bearer ' + process.env.PAY_SECRET },", "+    method: 'POST', body: JSON.stringify(order),", '+  });', '+  res.json(await r.json());', '+});']};
  return {
  title: 'key ลับอยู่ในไฟล์ JavaScript',
  foot: madeUp + P.tested,
  todo: [['ยกเลิก key เดิมที่ผู้ให้บริการทันที แล้วออกใหม่ เพราะถือว่าหลุดไปแล้ว'], P.apply, ['ค้นไฟล์ที่ build แล้ว ต้องไม่เจอ key', `grep -rnE "sk_live|secret|BEGIN PRIVATE" ${next ? '.next/static' : 'dist'}`], ['ดูประวัติการใช้ key เดิมว่ามีรายการที่ไม่ใช่ของเราไหม']],
  notes: [[`ตัวแปรที่ขึ้นต้นด้วย <code>${P.pub}</code>`, 'เครื่องมือ build จะเอาค่าไปวางในไฟล์ JavaScript ให้ทุกคนโหลด ใช้ได้เฉพาะค่าที่เปิดเผยได้'], ['key บางตัวเปิดเผยได้', 'เช่น publishable key ของระบบจ่ายเงิน หรือ key แผนที่ที่จำกัดโดเมนแล้ว ดูในเอกสารว่าเป็นแบบไหน'], ['source map', `ถ้าเอาขึ้นไปด้วย คนอื่นจะอ่านโค้ดต้นฉบับได้พร้อมคำอธิบาย`]],
  paths: [{path: '/bundle', label: 'เปิดไฟล์ JavaScript ของเว็บ', check: 'ไม่มี key ลับในไฟล์ที่ส่งให้เบราว์เซอร์'}, {path: '/use', label: 'คนนอกเอา key ไปใช้', check: 'คนนอกสั่งงานแทนเราไม่ได้'}],
  before: {text: 'key ถูกฝังไปกับหน้าเว็บ ใครเปิดดูโค้ดก็เอาไปใช้แทนเราได้', see: [['bad', 'เห็น key เต็มๆ'], ['bad', 'คืนเงินเข้าบัญชีตัวเองได้']]},
  options: [
    {id: 'server', best: true, title: 'ให้ server ของเราเรียกแทน', note: 'หน้าเว็บคุยกับเรา แล้วเราคุยกับระบบจ่ายเงิน', result: 'key อยู่ที่ server ที่เดียว ไฟล์ที่ลูกค้าโหลดไม่มี key', see: [['ok', 'ไม่มี key'], ['ok', 'ไม่มีอะไรให้เอาไปใช้']],
      files: [{name: '.env', lines: [`-${P.pub}PAY_SECRET=${key}`, '+PAY_SECRET=<key ใหม่ที่ออกแทนของเดิม>']}, api, {name: 'checkout.js', lines: [...call, "+await fetch('/api/pay', { method: 'POST', body: JSON.stringify(order) });"]}]},
    {id: 'limit', title: 'จำกัดสิทธิ์ของ key', note: 'ให้สร้างรายการจ่ายได้ แต่คืนเงินไม่ได้', result: 'เสียหายน้อยลง แต่ key ยังหลุด และยังสร้างรายการปลอมได้', see: [['bad', 'เห็น key เต็มๆ'], ['warn', 'คืนเงินไม่ได้ แต่สร้างรายการปลอมได้']], files: [{name: '.env', lines: [`-${P.pub}PAY_SECRET=${key}`, `+${P.pub}PAY_SECRET=rk_live_mock_41aa   # สร้างรายการจ่ายได้อย่างเดียว`]}]},
    {id: 'split', useless: true, title: 'แยก key เป็นสองท่อน', note: 'หวังว่าจะค้นไม่เจอ', result: 'โค้ดต้องต่อกลับก่อนใช้ เปิดดูคำขอใน Network ก็เห็น key เต็ม', see: [['bad', 'ต่อกลับได้ในไม่กี่วินาที'], ['bad', 'คืนเงินเข้าบัญชีตัวเองได้']], files: [{name: 'checkout.js', lines: [`-const key = ${P.read};`, "+const key = ['sk_live_', 'mock_9f2c'].join('');"]}]}],
  respond(opt, path) {
    const k = opt === 'limit' ? 'rk_live_mock_41aa' : key;
    if (path === '/bundle') return {url: 'shop.example.com/' + P.file, bad: opt !== 'server', text: opt === 'server' ? 'fetch("/api/pay",{method:"POST",\n  body:JSON.stringify(e)})' : `fetch("https://pay.example/v1/charges",{\n  headers:{Authorization:"Bearer "+${opt === 'split' ? '\n    ["sk_live_","mock_9f2c"].join("")' : `\n    "${k}"`}},…`};
    if (opt === 'server') return {url: 'เครื่องของคนนอก', text: '$ grep -o "sk_live[a-z0-9_]*" *.js\n(ไม่เจออะไร)'};
    return {url: 'เครื่องของคนนอก', bad: true, text: `$ curl https://pay.example/v1/refunds \\\n  -H "Authorization: Bearer ${k}" \\\n  -d amount=5000\n\n${opt === 'limit' ? 'HTTP/1.1 403 Forbidden\n\nแต่ POST /v1/charges ยังได้ 200' : 'HTTP/1.1 200 OK\n{"refunded":5000}'}`};
  },
  leaks: /(?:sk|rk)_live_mock_\w+|\["sk_live_","mock_9f2c"\]|\{"refunded":5000\}/g};
});
})();
