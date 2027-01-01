# Reflith

เว็บจำลองการแก้ช่องโหว่ที่เจอบ่อย เลือกวิธีแก้ กด Deploy แล้วดูผล ไม่มีอะไรรันจริงและไม่บันทึกสิ่งที่กด

ดูในเครื่อง: `python3 -m http.server` ที่โฟลเดอร์นี้ แล้วเปิด http://localhost:8000 (ไม่มีขั้นตอน build)

## โครงสร้าง

```
index.html                 หน้าหลัก
fix/<หัวข้อ>/index.html      หน้าแก้ไข เป็นแค่โครงเปล่า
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
2. คัดลอก `fix/default-error-page/` เป็น `fix/<หัวข้อ>/` แล้วแก้ title, description และ `data-topic`
3. เพิ่มแถวใน `index.html`

หัวข้อเป็นฟังก์ชันที่รับระบบ `P` แล้วคืนเนื้อหาของระบบนั้น (`P.server` = nginx, apache, iis และ `P.os` = ubuntu, redhat, windows) รายชื่อระบบ เลขรุ่น และคำสั่ง reload อยู่ใน `systems` ของ `shop.js` ส่วน `site()`, `hush()` และ `sendHeaders()` ช่วยเขียนไฟล์ตั้งค่าให้ตรงกับแต่ละระบบ

ช่องที่ไม่ได้ใช้ทุกหัวข้อ:

- `best: true` ในวิธีแก้ ขึ้นป้ายเขียว "แนะนำ" และอยู่บนสุด ให้มีหนึ่งวิธีต่อหัวข้อ
- `respond()` คืน `body` = โชว์เป็นหน้าเว็บ, คืน `text` = โชว์เป็นข้อความ เช่น header หรือผลของคำสั่ง, `url` = ข้อความในแถบที่อยู่
- `<x-leak>…</x-leak>` ใน `body` วงปากกาแดงรอบข้อความ
- บรรทัดใน `files` ที่ขึ้นต้นด้วย `+` คือเพิ่ม, `-` คือลบ
- `run` คำสั่งที่ console วิ่งตอน Deploy, `compare` เนื้อหาของส่วนเทียบก่อนและหลัง

## ลิงก์ไปที่ผลลัพธ์

`/fix/<หัวข้อ>/?fix=<id ของวิธีแก้>` เปิดมาเห็นผลของวิธีนั้นทันที เช่น `/fix/default-error-page/?fix=custom` ใช้แนบใน Report ได้
เติม `&on=<id ของระบบ>` เพื่อเลือกระบบ: `nginx` (ค่าเริ่มต้น), `nginx-redhat`, `apache`, `apache-redhat`, `iis`
id ทั้งสองแบบเป็นส่วนหนึ่งของลิงก์ที่ส่งออกไปแล้ว จึงไม่ควรเปลี่ยนชื่อ

## ข้อควรรู้

- ผลตรวจคำนวณจากสิ่งที่ `respond()` ตอบ จึงควรคัด response มาจากการรัน server จริงด้วย config เดียวกัน (nginx, Apache และ PHP บน Ubuntu 24.04 กับ Red Hat UBI 9 และ UBI 8 สำหรับ TLS ส่วน IIS เขียนตามเอกสารของ Microsoft ยังไม่ได้รันจริง)
- หน้าแก้ไขเป็นจอเดียว: 1 เลือกวิธีแก้, 2 กด Deploy, 3 ดูผล ไม่เพิ่มปุ่มอื่นในลำดับนี้
- แก้ไฟล์ใน `assets/` แล้วให้เพิ่มเลข `?v=` ในไฟล์ html ทุกหน้าและใน `app.js` ไม่อย่างนั้นคนที่เคยเข้าเว็บจะเห็นของเก่าได้นานราว 10 นาที
- ทุกหน้าต้องมี `<head>` ชุดเดียวกัน เพราะตอนสลับหน้าจะเปลี่ยนแค่ `<body>`
- repo นี้เป็นสาธารณะ ห้ามใส่ชื่อ โดเมน IP หรือภาพของลูกค้า

## สี

สีสดใช้บอกสถานะเท่านั้น: แดงชาด = ยังมีช่องโหว่, เหลืองหรดาล = แก้บางส่วน, เขียวมาลาไคต์ = แก้แล้ว

## ฟอนต์

Anuphan, IBM Plex Sans Thai Looped และ IBM Plex Mono ใช้สัญญาอนุญาต SIL Open Font License 1.1
