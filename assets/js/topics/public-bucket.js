/* หัวข้อ: ที่เก็บไฟล์บน cloud เปิดให้ทุกคน  คำสั่งและคำตอบเขียนตามเอกสารของผู้ให้บริการ ยังไม่ได้รันจริง */
(() => {
const {madeUp, topic} = window.SHOP;
const b = 'clay-shop-receipts';
const systems = [
  {id: 'aws', name: 'AWS', osName: 'S3', base: `https://${b}.s3.amazonaws.com/`, list: '', deny: 'HTTP/1.1 403 Forbidden\n<Error><Code>AccessDenied</Code>',
    off: [`aws s3api put-public-access-block --bucket ${b} --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true`], nolist: {name: 'bucket-policy.json', lines: ['-"Action": ["s3:GetObject", "s3:ListBucket"],', `-"Resource": ["arn:aws:s3:::${b}", "arn:aws:s3:::${b}/*"]`, '+"Action": "s3:GetObject",', `+"Resource": "arn:aws:s3:::${b}/*"`]}, applyList: `aws s3api put-bucket-policy --bucket ${b} --policy file://bucket-policy.json`,
    sign: `aws s3 presign s3://${b}/2026/1001.pdf --expires-in 300`, signed: '?X-Amz-Expires=300&X-Amz-Signature=...', find: 'aws s3api get-public-access-block --bucket YOUR_BUCKET'},
  {id: 'gcp', name: 'Google', osName: 'Cloud Storage', base: `https://storage.googleapis.com/${b}/`, list: '', deny: 'HTTP/1.1 403 Forbidden\n<Error><Code>AccessDenied</Code>',
    off: [`gcloud storage buckets update gs://${b} --public-access-prevention`], nolist: {name: 'iam.sh', lines: [`+gcloud storage buckets remove-iam-policy-binding gs://${b} --member=allUsers --role=roles/storage.objectViewer`, `+gcloud storage buckets add-iam-policy-binding gs://${b} --member=allUsers --role=roles/storage.legacyObjectReader`]}, applyList: 'sh iam.sh',
    sign: `gcloud storage sign-url gs://${b}/2026/1001.pdf --duration=5m`, signed: '?X-Goog-Expires=300&X-Goog-Signature=...', find: 'gcloud storage buckets get-iam-policy gs://YOUR_BUCKET'},
  {id: 'azure', name: 'Azure', osName: 'Blob Storage', base: 'https://clayshop.blob.core.windows.net/receipts/', list: '?restype=container&comp=list', deny: 'HTTP/1.1 409 Public access is not permitted on this storage account.', denyList: 'HTTP/1.1 404 The specified resource does not exist.',
    off: ['az storage account update -g shop -n clayshop --allow-blob-public-access false'], nolist: {name: 'access.sh', lines: ['-az storage container set-permission --account-name clayshop -n receipts --public-access container', '+az storage container set-permission --account-name clayshop -n receipts --public-access blob']}, applyList: 'sh access.sh',
    sign: 'az storage blob generate-sas --account-name clayshop -c receipts -n 2026/1001.pdf --permissions r --expiry 2027-01-01T10:05Z', signed: '?sp=r&se=2027-01-01T10:05Z&sig=...', find: 'az storage account show -n YOUR_ACCOUNT --query allowBlobPublicAccess'}].map(s => ({...s, prompt: '$ '}));
topic('public-bucket', systems, P => ({
  title: 'ที่เก็บไฟล์<span class="nw">บน cloud</span> เปิดให้ทุกคน',
  foot: madeUp + 'คำสั่งและคำตอบเขียนตามเอกสารของผู้ให้บริการ ยังไม่ได้รันจริง',
  todo: [['ดูว่าตอนนี้เปิดให้ใครบ้าง', P.find], ['เช็กก่อนว่ามีรูปสินค้าที่หน้าเว็บใช้อยู่ปนในที่เดียวกันไหม ถ้ามี ให้แยกที่เก็บ'], ['ปิดการเปิดสาธารณะ แล้วให้ server ออกลิงก์ชั่วคราวเมื่อลูกค้า login แล้ว', P.sign.replace(b, 'YOUR_BUCKET').replace('clayshop', 'YOUR_ACCOUNT')], ['ดู log ย้อนหลังว่ามีใครโหลดอะไรไปบ้าง']],
  notes: [['ปิดทั้งบัญชีได้เลย', 'ถ้าไม่มีที่เก็บไหนต้องเปิดสาธารณะ ให้ปิดที่ระดับบัญชีหรือองค์กร จะกันคนเปิดพลาดในอนาคตด้วย'], ['ลิงก์ชั่วคราวส่งต่อได้', 'ใครได้ลิงก์ไปก็เปิดได้จนหมดเวลา จึงควรตั้งให้สั้น เช่น 5 นาที'], ['ไฟล์สำรองและ log', 'สองอย่างนี้มักอยู่ในที่เก็บที่ลืมเช็ก']],
  paths: [{path: '/list', label: 'คนนอกขอรายชื่อไฟล์', check: 'คนนอกไม่เห็นรายชื่อไฟล์'}, {path: '/get', label: 'คนนอกโหลดใบเสร็จของลูกค้า', check: 'คนนอกโหลดใบเสร็จไม่ได้'}],
  before: {text: 'ใครรู้ที่อยู่ก็ดูรายชื่อและโหลดใบเสร็จของลูกค้าทุกคนได้', see: [['bad', 'เห็นชื่อทุกไฟล์'], ['bad', 'โหลดได้โดยไม่ต้อง login']]},
  options: [
    {id: 'private', best: true, title: 'ปิดสาธารณะ และใช้ลิงก์ชั่วคราว', note: 'server ออกลิงก์ให้เฉพาะเจ้าของ อายุ 5 นาที', result: 'คนนอกเปิดอะไรไม่ได้ ลูกค้ายังโหลดใบเสร็จของตัวเองได้', see: [['ok', 'ไม่มีสิทธิ์'], ['ok', 'ต้องได้ลิงก์จากเราก่อน']], files: [{name: 'lock.sh', lines: [...P.off.map(l => '+' + l), '', '# server ออกลิงก์ให้ลูกค้าที่ login แล้ว', '+' + P.sign]}], run: P.off.map(l => [l])},
    {id: 'nolist', title: 'ปิดเฉพาะรายชื่อไฟล์', note: 'ไฟล์ยังเปิดได้ถ้ารู้ชื่อ', result: 'ไม่เห็นรายชื่อแล้ว แต่ไล่เลขใบเสร็จไปเรื่อยๆ ก็ยังได้ไฟล์', see: [['ok', 'ไม่มีสิทธิ์ดูรายชื่อ'], ['bad', 'ไล่เลขแล้วโหลดได้']], files: [P.nolist], run: [[P.applyList]]},
    {id: 'rename', useless: true, title: 'เปลี่ยนชื่อไฟล์เป็นเลขสุ่ม', note: 'ให้เดายากขึ้น', result: 'รายชื่อยังเปิดอยู่ จึงไม่ต้องเดาเลย', see: [['bad', 'เห็นชื่อสุ่มทุกชื่อ'], ['bad', 'เอาชื่อจากรายการมาโหลดได้']], files: [{name: 'receipts.js', lines: ['-const name = `2026/${order.id}.pdf`;', '+const name = `2026/${crypto.randomUUID()}.pdf`;']}], run: [['npm run build']]}],
  respond(opt, path) {
    const f = opt === 'rename' ? '2026/6f1c9a52.pdf' : '2026/1001.pdf', lock = opt === 'private';
    if (path === '/list') { const no = lock || opt === 'nolist'; return {url: 'เครื่องของคนนอก', bad: !no, text: `$ curl -si "${P.base}${P.list}"\n` + (no ? P.denyList && !lock ? P.denyList : P.deny : `HTTP/1.1 200 OK\n${f}\n${opt === 'rename' ? '2026/b0e47d18.pdf' : '2026/1002.pdf'}\n${opt === 'rename' ? '2026/93ad0c77.pdf' : '2026/1003.pdf'}`)}; }
    return {url: 'เครื่องของคนนอก', bad: !lock, text: `$ curl -si "${P.base}${f}"\n` + (lock ? P.deny : 'HTTP/1.1 200 OK\nContent-Type: application/pdf\nใบเสร็จของ มานี ใจดี 12 ถนนสมมติ')};
  },
  leaks: /2026\/\w+\.pdf$|ใบเสร็จของ .*/gm}));
})();
