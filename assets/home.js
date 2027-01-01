/* ตัวอย่างย่อบนหน้าหลัก ใช้ server จำลองตัวเดียวกับหน้าแก้ไข */
(() => {
const T = window.TOPIC, $ = id => document.getElementById(id);
let on = false;
function show() {
  $('hero').dataset.state = on ? 'fixed' : 'vuln';
  $('view').srcdoc = T.respond(on ? 'custom' : null, '/old-promo').body;
  $('say').textContent = on ? 'แก้แล้ว คนนอกไม่เห็นหน้าของ nginx' : 'ใครเปิดลิงก์เสียก็รู้ว่าใช้ nginx รุ่นไหน';
  $('flip').textContent = on ? 'ย้อนกลับ' : 'Deploy';
}
$('flip').onclick = () => { on = !on; show(); };
show();
})();
