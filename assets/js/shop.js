/* ร้านสมมติที่ทุกหัวข้อใช้ร่วมกัน */
(() => {
const home = `<!doctype html><html lang="th"><meta charset="utf-8"><title>ร้านแก้วดินเผา</title>
<style>body{margin:0;font-family:sans-serif;color:#2b2622;background:#fbf3e4}
header{display:flex;justify-content:space-between;align-items:center;padding:10px 24px;font-size:17px;background:#8a3b12;color:#fff;font-weight:bold}
main{padding:12px 24px}h1{font-size:24px;margin:0 0 10px}a{color:inherit}
ul{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:0 0 12px;padding:0;list-style:none;font-size:15px}
svg{display:block;width:100%;height:78px;background:#efdfc3;border-radius:6px;margin-bottom:6px}p{margin:0;font-size:16px}</style>
<header>ร้านแก้วดินเผา<a href="/orders">คำสั่งซื้อ</a></header>
<main><h1>แก้วปั้นมือ ส่งทั่วไทย</h1><ul>
<li><svg viewBox="0 0 100 60"><path d="M36 14h24v28q0 6-6 6H42q-6 0-6-6z" fill="#b5562a"/><path d="M60 20h6q6 0 6 8t-6 8h-6" fill="none" stroke="#b5562a" stroke-width="4"/></svg>แก้วหู</li>
<li><svg viewBox="0 0 100 60"><path d="M34 12h32l-5 36H39z" fill="#5d7a6c"/></svg>แก้วทรงสูง</li>
<li><svg viewBox="0 0 100 60"><path d="M28 24h44q0 24-22 24T28 24z" fill="#d79b3c"/></svg>ถ้วยชา</li></ul>
<p><a href="/old-promo">ดูโปรโมชันปีที่แล้ว</a></p></main></html>`;

// หน้าที่เบราว์เซอร์ขึ้นเองเมื่อเปิดเว็บไม่ได้
const browserError = (head, text, code) => `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:24px 30px;font:16px/1.6 sans-serif;color:#474b50;background:#fff;overflow-wrap:anywhere}
h1{font-size:24px;font-weight:500;margin:0 0 10px;color:#1f2226}p{margin:0 0 12px}small{font-size:13px}</style><h1>${head}</h1><p>${text}</p><small>${code}</small>`;

window.SHOP = {host: 'shop.example.com', home, browserError,
  // คำสั่งที่ console จำลองวิ่งตอน Deploy: [คำสั่ง, สิ่งที่ตอบกลับ]
  nginx: [['sudo nginx -t', 'nginx: configuration file /etc/nginx/nginx.conf test is successful'], ['sudo systemctl reload nginx']],
  apache: [['sudo apachectl configtest', 'Syntax OK'], ['sudo systemctl reload apache2']]};
})();
