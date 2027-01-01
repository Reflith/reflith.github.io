# Reflith

เว็บจำลองการแก้ช่องโหว่ที่เจอบ่อย เลือกวิธีแก้ กด Deploy แล้วดูผล ไม่มีอะไรรันจริงและไม่บันทึกสิ่งที่กด

ดูในเครื่อง: `python3 -m http.server` ที่โฟลเดอร์นี้ แล้วเปิด http://localhost:8000 (ไม่มีขั้นตอน build)

## โครงสร้าง

```
index.html                 หน้าหลัก
fix/<หัวข้อ>/index.html      คำอธิบายช่องโหว่ ตามด้วยที่ว่างของตัวทดลอง (#lab)
style/index.html           ตัวอย่างทุกชิ้นส่วนพร้อมโค้ด
assets/css/reflith.css     CSS กลาง ทุกหน้าใช้ไฟล์นี้
assets/css/home.css        การจัดวางเฉพาะหน้าหลัก
assets/css/lab.css         การจัดวางเฉพาะหน้าแก้ไข
assets/js/reflith.js       โหมดสี แถบบน และพื้นหลังชั้นหิน
assets/js/app.js           สลับหน้าโดยไม่โหลดใหม่
assets/js/shop.js          ร้านสมมติและคำสั่งที่หลายหัวข้อใช้ร่วมกัน
assets/js/lab.js           ตัวขับหน้าแก้ไข ใช้ร่วมกันทุกหัวข้อ
assets/js/topics/          เนื้อหา หัวข้อละหนึ่งไฟล์
```

สี ปุ่ม และชิ้นส่วนที่ใช้มากกว่าหนึ่งหน้า ให้แก้ใน `reflith.css` ที่เดียว

## ใช้ CSS กลางกับหน้าอื่น

```html
<script src="https://reflith.github.io/assets/js/reflith.js"></script>
<link rel="stylesheet" href="https://reflith.github.io/assets/css/reflith.css">
```

ดูชิ้นส่วนทั้งหมดที่ https://reflith.github.io/style/

## เพิ่มหัวข้อใหม่

1. สร้าง `assets/js/topics/<หัวข้อ>.js` ตามแบบ `default-error-page.js`
2. คัดลอก `fix/default-error-page/` เป็น `fix/<หัวข้อ>/` แล้วแก้ title, description, คำอธิบายใน `<article class="brief">` และ `data-topic`
3. เพิ่มแถวใน `index.html` ให้ตรงกลุ่ม ใส่คำค้นภาษาอังกฤษใน `data-k` เพราะช่องค้นหาดูจากข้อความในแถวกับ `data-k` แล้วแก้จำนวนหัวข้อด้านบน

หัวข้อเป็นฟังก์ชันที่รับระบบ `P` แล้วคืนเนื้อหาของระบบนั้น (`P.server` = nginx, apache, iis และ `P.os` = ubuntu, redhat, windows) รายชื่อระบบ เลขรุ่น และคำสั่ง reload อยู่ใน `systems` ของ `shop.js` ส่วน `site()`, `hush()` และ `sendHeaders()` ช่วยเขียนไฟล์ตั้งค่าให้ตรงกับแต่ละระบบ

หัวข้อที่ไม่ได้แก้ที่ web server ส่งรายชื่อระบบของตัวเองเป็น `systems` ตอนท้ายไฟล์ (ดู `sql-injection.js` ที่ใช้ `SHOP.code` หรือ `ssh-old.js` ที่เขียนเอง) ถ้ามีระบบเดียว ปุ่มเลือกระบบจะไม่ขึ้น

หัวข้อส่วนใหญ่เขียนสั้นๆ ด้วย `SHOP.topic(id, systems, P => ({...}))` (ดู `directory-listing.js`) ซึ่งเติมผลตรวจ ส่วนเทียบ และข้อความท้ายหน้าให้เอง `respond()` ใส่ `bad: true` เมื่อจุดนั้นยังมีช่องโหว่ และ `line` เป็นข้อความสั้นสำหรับส่วนเทียบก่อนและหลัง

ช่องที่ไม่ได้ใช้ทุกหัวข้อ:

- `best: true` ในวิธีแก้ ขึ้นป้ายเขียว "แนะนำ" และอยู่บนสุด ให้มีหนึ่งวิธีต่อหัวข้อ
- `useless: true` ในวิธีแก้ที่คนมักทำแต่ไม่ช่วย กด Deploy แล้วสถานะยังเป็น "ยังมีช่องโหว่"
- `SHOP.diff('ชื่อไฟล์')` เขียนไฟล์ที่แก้เป็นข้อความหลายบรรทัด และ `SHOP.page()` ทำหน้าร้านสมมติ
- `respond()` คืน `body` = โชว์เป็นหน้าเว็บ, คืน `text` = โชว์เป็นข้อความ เช่น header หรือผลของคำสั่ง, `url` = ข้อความในแถบที่อยู่
- `<x-leak>…</x-leak>` ใน `body` วงปากกาแดงรอบข้อความ
- บรรทัดใน `files` ที่ขึ้นต้นด้วย `+` คือเพิ่ม, `-` คือลบ
- `run` คำสั่งที่ console วิ่งตอน Deploy, `compare` เนื้อหาของส่วนเทียบก่อนและหลัง

## ลิงก์ไปที่ผลลัพธ์

`/fix/<หัวข้อ>/?fix=<id ของวิธีแก้>` เปิดมาเห็นผลของวิธีนั้นทันที เช่น `/fix/default-error-page/?fix=custom` ใช้แนบใน Report ได้
เติม `&on=<id ของระบบ>` เพื่อเลือกระบบ: `nginx` (ค่าเริ่มต้น), `nginx-redhat`, `apache`, `apache-redhat`, `iis`
หัวข้ออื่นใช้ id ของตัวเอง: โค้ด = `next`, `aspnet`, `fastapi`, `express`, `spring`, `laravel` / SSH = `ubuntu`, `redhat` / JavaScript library = `npm`, `file` / แชต = `js`, `react`, `vue` / อีเมล = `google`, `m365`, `own` / cloud = `aws`, `gcp`, `azure`, `github` / ฐานข้อมูล = `mariadb`, `postgres`, `redis`, `mongo` / ไฟล์แชร์และ SNMP = `windows`, `ubuntu`, `redhat`, `cisco` / รหัสตั้งต้น = `grafana`, `minio`, `tomcat`
ลิงก์ของหัวข้อโค้ดรุ่นแรกที่มี `?fix=` แต่ไม่มี `&on=` จะเปิดที่ `laravel` ซึ่งเคยเป็นค่าเริ่มต้น ปุ่มคัดลอกลิงก์ใส่ `&on=` ให้เสมอ
id ทั้งสองแบบเป็นส่วนหนึ่งของลิงก์ที่ส่งออกไปแล้ว จึงไม่ควรเปลี่ยนชื่อ

## ข้อควรรู้

- ผลตรวจคำนวณจากสิ่งที่ `respond()` ตอบ จึงควรคัด response มาจากการรัน server จริงด้วย config เดียวกัน (nginx, Apache และ PHP บน Ubuntu 24.04 กับ Red Hat UBI 9 และ UBI 8 สำหรับ TLS ส่วน IIS เขียนตามเอกสารของ Microsoft ยังไม่ได้รันจริง)
- framework ในหัวข้อโค้ดเลือกและเรียงตาม [Stack Overflow Developer Survey 2026](https://survey.stackoverflow.co/2026/technology/data/web-framework) ส่วน Laravel เก็บไว้เพราะเว็บไทยใช้เยอะ ([wmtips](https://www.wmtips.com/technologies/backend-frameworks/country/th))
- Next.js 16 และ FastAPI 0.170: วิธีที่แนะนำของทุกหัวข้อโค้ดลองรันแล้ว ยกเว้น `old-signup` ซึ่งเป็นการลบหน้าเก่าทิ้ง ทางเลือกอื่นบางวิธียังไม่ได้รัน (`xxe` ไม่มี Next.js เพราะไม่มีตัวอย่างฝั่ง Node.js)
- หัวข้อที่แก้ในโค้ดลองรันกับ Laravel 13, Express 5, Spring Boot 4 และ ASP.NET Core 8 ส่วนที่ยังไม่ได้รันจริง: คำตอบของ Google Maps (ตามเอกสาร), แชตบอต (แต่งขึ้น), หน้าสมัครเก่า, โค้ด React กับ Vue และบางวิธีของ `idor` กับ `role-escalation`
- กลุ่ม login และ session: วิธีที่แนะนำของทุกหัวข้อรันครบทั้ง 6 framework (รายการรหัสที่เคยหลุดใช้ server จำลองแทน Have I Been Pwned) ส่วนทางเลือกอื่นบางวิธีเขียนเป็นตัวอย่าง ยังไม่ได้รัน ความเร็วของ hash และเวลาตอบวัดจากเครื่องเดียว
- หัวข้อเครือข่ายลองรันกับ Redis 7, PostgreSQL 16, Samba 4.19 และ Net-SNMP ส่วนที่เขียนตามเอกสาร ยังไม่ได้รันจริง: ระบบอีเมล, ที่เก็บไฟล์และโดเมนย่อยบน cloud, MongoDB, การต่อ MariaDB จากเครื่องอื่น, Windows SMB, Cisco, Grafana, MinIO, Tomcat และ certbot
- กลุ่มข้อมูลที่รับเข้ามาและ logic: สภาพก่อนแก้และวิธีที่แนะนำรันครบทั้ง 6 framework (`xxe` 4 framework) ส่วน `secret-in-js` ลองกับ Vite เท่านั้น (รหัสระบบ `vite`, `next`) ที่ยังไม่ได้รันจริง: Next.js ใน `secret-in-js`, คำตอบของ cloud ใน `ssrf`, หน้าตา Excel, แชตบอตใน `prompt-injection` (แต่งขึ้น รหัสระบบ `ai`) และทางเลือกอื่นบางวิธี
- คำอธิบายเป็น HTML ธรรมดา อ่านได้แม้ปิด JavaScript และใช้ได้กับทุกระบบ รายละเอียดเฉพาะระบบอยู่ในตัวทดลอง ลิงก์ `#lab` เปิดไปที่ตัวทดลองเลย ส่วนลิงก์ `?fix=` ข้ามคำอธิบายให้เอง
- ตัวทดลองเป็นจอเดียว: 1 เลือกวิธีแก้, 2 กด Deploy, 3 ดูผล ไม่เพิ่มปุ่มอื่นในลำดับนี้
- แก้ไฟล์ใน `assets/` แล้วให้เพิ่มเลข `?v=` ในไฟล์ html ทุกหน้าและใน `app.js` ไม่อย่างนั้นคนที่เคยเข้าเว็บจะเห็นของเก่าได้นานราว 10 นาที
- ทุกหน้าต้องมี `<head>` ชุดเดียวกัน เพราะตอนสลับหน้าจะเปลี่ยนแค่ `<body>`
- repo นี้เป็นสาธารณะ ห้ามใส่ชื่อ โดเมน IP หรือภาพของลูกค้า

## สี

สีสดใช้บอกสถานะเท่านั้น: แดงชาด = ยังมีช่องโหว่, เหลืองหรดาล = แก้บางส่วน, เขียวมาลาไคต์ = แก้แล้ว

## ฟอนต์

Anuphan, IBM Plex Sans Thai Looped และ IBM Plex Mono ใช้สัญญาอนุญาต SIL Open Font License 1.1
