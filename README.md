# Reflith

เว็บจำลองการแก้ช่องโหว่ที่เจอบ่อย เลือกวิธีแก้ กด Deploy แล้วดูผลก่อนและหลัง ไม่มีอะไรรันจริงและไม่บันทึกข้อมูล

ดูในเครื่อง: `python3 -m http.server` ที่โฟลเดอร์นี้ แล้วเปิด http://localhost:8000 (ไม่มีขั้นตอน build)

## เพิ่มหัวข้อใหม่

1. สร้าง `assets/topics/<ชื่อหัวข้อ>.js` ตามแบบ `default-error-page.js` (ตั้งค่า `window.TOPIC`)
2. คัดลอก `fix/default-error-page/` เป็น `fix/<ชื่อหัวข้อ>/` แล้วแก้ข้อความกับชื่อไฟล์ script
3. เพิ่มแถวใน `index.html`

ผลตรวจคำนวณจากสิ่งที่ `respond()` ตอบ จึงควรคัด response มาจากการรัน server จริงด้วย config เดียวกัน

repo นี้เป็นสาธารณะ ห้ามใส่ชื่อ โดเมน IP หรือภาพของลูกค้า

## ฟอนต์

Anuphan, IBM Plex Sans Thai Looped และ IBM Plex Mono ใช้สัญญาอนุญาต SIL Open Font License 1.1
