/* หัวข้อ: โดเมนย่อยที่เลิกใช้โดนยึดได้  ข้อความของผู้ให้บริการเขียนตามเอกสาร ยังไม่ได้ลองยึดจริง */
(() => {
const {home, page, browserError, madeUp, topic} = window.SHOP;
const sub = 'promo.shop.example.com';
const systems = [
  {id: 'github', name: 'GitHub', osName: 'Pages', to: 'clay-shop.github.io', again: 'gh api -X POST repos/clay-shop/promo/pages -f "source[branch]=main"', gone: 'There isn’t a GitHub Pages site here.'},
  {id: 'azure', name: 'Azure', osName: 'App Service', to: 'clay-promo.azurewebsites.net', again: 'az webapp create -g shop -p shop-plan -n clay-promo', gone: '404 Web Site not found.'},
  {id: 'aws', name: 'AWS', osName: 'S3', to: 'promo.shop.example.com.s3-website-ap-southeast-1.amazonaws.com', again: 'aws s3 mb s3://promo.shop.example.com', gone: 'NoSuchBucket'}].map(s => ({...s, prompt: '$ '}));
topic('subdomain-takeover', systems, P => ({
  title: 'โดเมนย่อยที่เลิกใช้โดนยึดได้',
  foot: madeUp + 'ข้อความของผู้ให้บริการเขียนตามเอกสาร ยังไม่ได้ลองยึดจริง บางบริการให้ยืนยันเจ้าของโดเมนก่อน จึงยึดไม่ได้ทุกกรณี',
  todo: [['ดึงรายชื่อ record ทั้งหมดจากผู้ให้บริการ DNS แล้วไล่ดู CNAME ที่ชี้ออกไปข้างนอก'], ['เช็กว่าปลายทางยังเป็นของเราอยู่ไหม ถ้าขึ้นว่าไม่มีเว็บนี้ แปลว่าเสี่ยง', 'dig +short CNAME promo.your-domain.example'], ['ลบ record ที่ไม่ใช้ แล้วรอให้ค่าเดิมหมดอายุตาม TTL'], ['เพิ่มขั้นตอนตอนเลิกโปรเจกต์: ลบ DNS ก่อน แล้วค่อยลบเว็บ']],
  notes: [['ลบเว็บก่อนลบ DNS', 'ช่วงที่ DNS ยังชี้อยู่แต่เว็บหายไปแล้วคือช่วงที่โดนยึดได้'], ['cookie ของเว็บหลัก', 'ถ้า cookie ตั้ง Domain=.shop.example.com ไว้ เว็บย่อยที่โดนยึดจะอ่านได้ด้วย'], ['ยืนยันโดเมนกับผู้ให้บริการ', 'GitHub และ Azure ให้ใส่ TXT ยืนยันว่าโดเมนเป็นของเรา คนอื่นจะเอาไปผูกไม่ได้']],
  paths: [{path: '/promo', label: 'เปิด ' + sub, check: 'โดเมนย่อยไม่ชี้ไปที่ของคนอื่น'}, {path: '/main', label: 'เว็บหลัก'}],
  before: {text: 'เว็บโปรโมชันลบไปแล้ว แต่ DNS ยังชี้ไปที่เดิม คนอื่นจึงสมัครชื่อนั้นแล้วได้โดเมนย่อยของเราไป', see: [['bad', 'กลายเป็นเว็บของคนอื่น'], ['ok', 'ใช้ได้ปกติ']]},
  options: [
    {id: 'delete', best: true, title: 'ลบ record ที่ไม่ใช้', note: 'ไม่มีชื่อนี้แล้ว ก็ไม่มีอะไรให้ยึด', result: 'โดเมนย่อยนี้ไม่ชี้ไปที่ไหนอีก', see: [['ok', 'ไม่มีชื่อนี้แล้ว'], ['ok', 'ใช้ได้ปกติ']], files: [{name: 'DNS ของ shop.example.com', lines: [`-${sub}.  CNAME  ${P.to}.`]}], run: [['dig +short CNAME ' + sub]]},
    {id: 'claim', title: 'สร้างเว็บกลับมาเป็นของเรา', note: 'เหมาะกับลิงก์ที่พิมพ์แจกไปแล้ว', result: 'กลับมาเป็นของเรา แต่ต้องดูแลต่อไปตลอด', see: [['ok', 'เป็นหน้าของเราเอง'], ['ok', 'ใช้ได้ปกติ']], files: [{name: 'claim.sh', lines: ['+' + P.again]}], run: [[P.again]]},
    {id: 'link', useless: true, title: 'เอาลิงก์ออกจากเว็บหลัก', note: 'ไม่ให้ลูกค้ากดไปเจอ', result: 'คนร้ายส่งลิงก์ให้ลูกค้าเองได้ และชื่อโดเมนยังเป็นของเรา', see: [['bad', 'ยังเป็นเว็บของคนอื่น'], ['ok', 'ไม่มีลิงก์แล้ว']], files: [{name: 'index.html', lines: [`-<a href="https://${sub}">โปรโมชัน</a>`]}], run: [['sudo cp index.html /var/www/shop/']]}],
  respond(opt, path) {
    if (path === '/main') return {url: 'shop.example.com', body: home, line: '$ curl -sI https://shop.example.com/\nHTTP/1.1 200 OK'};
    const c = `$ dig +short CNAME ${sub}\n`;
    if (opt === 'delete') return {url: sub, body: browserError('This site can’t be reached', `<b>${sub}</b>’s server IP address could not be found.`, 'DNS_PROBE_FINISHED_NXDOMAIN'), line: c + '(ไม่มีคำตอบ)'};
    if (opt === 'claim') return {url: sub, body: page('<h1>โปรโมชันนี้จบแล้ว</h1><p>ดูสินค้าล่าสุดได้ที่เว็บหลัก</p><span class="b">ไปเว็บหลัก</span>'), line: c + P.to + '.\n(เว็บนี้เป็นของเรา)'};
    return {url: sub, bad: true, body: page('<h1>ยืนยันบัญชีรับคูปอง</h1><p><mark>หน้านี้เป็นของคนอื่น แต่อยู่บนโดเมนของร้าน</mark></p><label>อีเมล<i></i></label><label>รหัสผ่าน<i></i></label>'), line: c + P.to + `.\n(เดิมขึ้นว่า "${P.gone}" ตอนนี้มีคนอื่นสมัครชื่อนี้ไปแล้ว)`};
  },
  leaks: /ตอนนี้มีคนอื่นสมัครชื่อนี้ไปแล้ว/g}));
})();
