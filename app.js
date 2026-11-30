{
'use strict';
const KB = window.KB, C = window.TTCore;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LOAI = Object.fromEntries(KB.LOAI_GIAY_TO);
const MA_LOAI = KB.LOAI_GIAY_TO.map(x => x[0]);
const THU_TUC = Object.fromEntries(KB.THU_TUC.map(t => [t.id, t]));
const nowVN = () => new Date().toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

const S = {
  meta: { xa: '', khu: 'nong_thon', thuTuc: 'auto', tyLe: 1000, ktt: 105, muc: 'can_bang' },
  pages: [], seq: 0,
  info: {}, edited: new Set(),
  tp: {},
  m299: { a: null, b: null, pairs: [], poly299: [], polyVN: [], scalePts: [], mPerPx: null, T: null, ai: null },
  sl: null,
  tt: [],
  danhGia: null, khoi: null
};
let sample = null, dl = null, lim = null;
let ctlRead = null, ctl299 = null, ctlAssess = null;

// ---------------- Claude ----------------
const LOI = {
  not_granted: 'Bạn chưa cho phép công cụ dùng Claude trong lần xem này.',
  sampling_disabled: 'Claude không khả dụng cho tài khoản này.',
  rate_limited: 'Đã chạm giới hạn sử dụng Claude, hãy thử lại sau ít phút.',
  session_expired: 'Phiên đăng nhập Claude đã hết hạn, hãy đăng nhập lại.',
  image_rejected: 'Có ảnh không hợp lệ hoặc quá lớn; hãy bỏ trang đó hoặc scan lại.',
  images_unavailable: 'Lần xem này không gửi được ảnh cho Claude.',
  prompt_too_large: 'Dữ liệu gửi đi quá dài; hãy bớt trang hoặc đọc từng phần.',
  invalid_json: 'Claude trả lời không đúng định dạng; bấm thử lại.',
  refused: 'Claude không xử lý yêu cầu này.',
  empty_completion: 'Claude không trả lời; hãy thử lại với ít trang hơn.'
};
const loiClaude = e => LOI[e && e.code] || 'Lỗi kết nối với Claude; hãy thử lại.';
function tier(t) {
  const ds = lim && lim.modelTiers;
  if (!ds || ds.includes(t)) return t;
  return ds.includes('default') ? 'default' : ds[0];
}
async function khoiDongClaude() {
  const chip = $('#aiChip'), txt = $('#aiText');
  if (!window.claude || typeof window.claude.use !== 'function') { chip.className = 'chip off'; txt.textContent = 'Claude: không khả dụng ở đây'; capNhatNutAI(); return; }
  try { sample = await window.claude.use('sample'); } catch (e) { sample = null; }
  try { dl = await window.claude.use('downloads'); } catch (e) { dl = null; }
  if (sample) { try { lim = await sample.limits(); } catch (e) { lim = null; } }
  if (sample && lim && lim.images) { chip.className = 'chip on'; txt.textContent = 'Claude: sẵn sàng đọc ảnh'; }
  else if (sample) { chip.className = 'chip text'; txt.textContent = 'Claude: chỉ xử lý văn bản'; }
  else { chip.className = 'chip off'; txt.textContent = 'Claude: không khả dụng ở đây'; }
  capNhatNutAI();
}
function capNhatNutAI() {
  const coAnh = !!(sample && lim && lim.images);
  $('#btnRead').disabled = !coAnh || !S.pages.length;
  $('#btn299').disabled = !coAnh || !(S.m299.a || S.m299.b);
  $('#btnAssess').disabled = !sample;
  $$('.pg .doc-ky').forEach(b => { const p = S.pages.find(x => x.id === b.closest('.pg').dataset.id); b.disabled = !coAnh || !(p && p.blob); });
  ['dlDocx', 'dlHtml'].forEach(id => { const b = $('#' + id); if (b) b.title = dl ? '' : 'Lần xem này không tải file được; dùng Sao chép.'; });
}

// ---------------- Thông báo ----------------
function thongBao(id, text, kieu = '') {
  const el = $('#' + id);
  if (!el) return;
  if (!text) { el.innerHTML = ''; return; }
  el.innerHTML = `<div class="msg ${kieu}">${esc(text)}</div>`;
}

// ---------------- Khởi tạo giao diện ----------------
function khoiTao() {
  $('#kbDate').textContent = KB.CAP_NHAT;
  const sel = $('#mThuTuc'), sel2 = $('#tpThuTuc');
  KB.THU_TUC.forEach(t => { sel.insertAdjacentHTML('beforeend', `<option value="${t.id}">${esc(t.ten)}</option>`); sel2.insertAdjacentHTML('beforeend', `<option value="${t.id}">${esc(t.ten)}</option>`); });
  KB.KINH_TUYEN.forEach(k => $('#mKtt').insertAdjacentHTML('beforeend', `<option value="${k.gt}">${esc(k.ten)}</option>`));
  $('#legalList').innerHTML = KB.VAN_BAN.map(v => `<li><b>${esc(v.ten)}</b> — ${esc(v.ghi)}</li>`).join('');
  $('#noteList').innerHTML = KB.LUU_Y_CHUNG.map(v => `<li>${esc(v)}</li>`).join('') + '<li>Bản đánh giá do công cụ lập chỉ để tham khảo; kết luận chuyên môn và quyết định xử lý thuộc cán bộ, cơ quan có thẩm quyền. Kết quả đọc chữ viết tay trên sổ sách cũ có thể sai, cần đối chiếu bản gốc.</li>';
  try { const m = JSON.parse(localStorage.getItem('tt_meta') || 'null'); if (m) Object.assign(S.meta, { khu: m.khu || S.meta.khu, tyLe: m.tyLe || S.meta.tyLe, ktt: m.ktt || S.meta.ktt, muc: m.muc || S.meta.muc, xa: m.xa || '' }); } catch (e) { }
  $('#mXa').value = S.meta.xa; $('#mKhu').value = S.meta.khu; $('#mTyLe').value = String(S.meta.tyLe); $('#mKtt').value = String(S.meta.ktt); $('#mMuc').value = S.meta.muc;
  const luuMeta = () => { try { localStorage.setItem('tt_meta', JSON.stringify({ khu: S.meta.khu, tyLe: S.meta.tyLe, ktt: S.meta.ktt, muc: S.meta.muc, xa: S.meta.xa })); } catch (e) { } };
  $('#mXa').addEventListener('input', e => { S.meta.xa = e.target.value; luuMeta(); });
  $('#mKhu').addEventListener('change', e => { S.meta.khu = e.target.value; luuMeta(); veTachThua(); });
  $('#mTyLe').addEventListener('change', e => { S.meta.tyLe = Number(e.target.value); luuMeta(); if (S.sl) tinhSoLieu(); });
  $('#mKtt').addEventListener('change', e => { S.meta.ktt = Number(e.target.value); luuMeta(); if (S.sl) tinhSoLieu(); });
  $('#mMuc').addEventListener('change', e => { S.meta.muc = e.target.value; luuMeta(); });
  $('#mThuTuc').addEventListener('change', e => { S.meta.thuTuc = e.target.value; veThanhPhan(); });
  $('#tpThuTuc').addEventListener('change', e => { S.meta.thuTuc = e.target.value; $('#mThuTuc').value = e.target.value; veThanhPhan(); });

  // tải file
  const drop = $('#drop'), fin = $('#fileIn');
  fin.addEventListener('change', () => { themFile([...fin.files]); fin.value = ''; });
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => { if (e.dataTransfer && e.dataTransfer.files) themFile([...e.dataTransfer.files]); });

  $('#btnRead').addEventListener('click', docTatCa);
  $('#btnStopRead').addEventListener('click', () => ctlRead && ctlRead.abort());
  $('#btn299').addEventListener('click', nhanDinh299);
  $('#btnStop299').addEventListener('click', () => ctl299 && ctl299.abort());
  $('#btnAssess').addEventListener('click', () => lapDanhGia(true));
  $('#btnQuick').addEventListener('click', () => lapDanhGia(false));
  $('#btnStopAssess').addEventListener('click', () => ctlAssess && ctlAssess.abort());
  $('#btnCalc').addEventListener('click', tinhSoLieu);
  $('#slFile').addEventListener('change', e => docFileText(e.target, '#slDo'));
  $('#slMapFile').addEventListener('change', e => docFileText(e.target, '#slMap'));
  $('#ttAdd').addEventListener('click', () => { S.tt.push({ ten: 'Thửa ' + (S.tt.length + 1), nhom: 'O', s: '', rong: '', sau: '' }); veTachThua(); });
  $('#m299Kl').addEventListener('change', e => { S.m299.kl = e.target.value; capNhatNav(); });
  $('#m299Note').addEventListener('input', e => { S.m299.note = e.target.value; });
  $('#dlDocx').addEventListener('click', taiDocx);
  $('#dlHtml').addEventListener('click', taiHtml);
  $('#cpText').addEventListener('click', saoChep);
  $('#dlJson').addEventListener('click', luuJson);
  $('#openJson').addEventListener('change', moJson);
  khoiTaoBanSoi();
  veThongTin(); veTray(); veThanhPhan(); veTachThua(); capNhatNav();
}

function docFileText(input, target) {
  const f = input.files && input.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = () => { $(target).value = String(r.result || ''); input.value = ''; };
  r.readAsText(f);
}

// ---------------- Tải và chuẩn bị trang ----------------
function canvasBlob(cv, q = 0.86) { return new Promise(res => cv.toBlob(b => res(b), 'image/jpeg', q)); }
async function taoAnhTrang(nguon, w, h, ve) {
  const maxCanh = 2200;
  const k = Math.min(1, maxCanh / Math.max(w, h));
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * k); cv.height = Math.round(h * k);
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
  ve(ctx, cv.width, cv.height);
  const blob = await canvasBlob(cv, 0.86);
  const t = document.createElement('canvas');
  const kt = 260 / Math.max(cv.width, cv.height);
  t.width = Math.round(cv.width * kt); t.height = Math.round(cv.height * kt);
  t.getContext('2d').drawImage(cv, 0, 0, t.width, t.height);
  const thumb = await canvasBlob(t, 0.75);
  return { blob, thumb: URL.createObjectURL(thumb), w: cv.width, h: cv.height };
}
function themTrang(src, anh) {
  S.seq++;
  const p = { id: 'p' + S.seq, label: 'T' + S.seq, src, ...anh, ai: null };
  S.pages.push(p);
  return p;
}
async function themFile(files) {
  if (!files.length) return;
  thongBao('loadMsg', `Đang mở ${files.length} file…`);
  let soTrang = 0;
  for (const f of files) {
    try {
      if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) soTrang += await themPdf(f);
      else if (/^image\//.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name)) { await themAnh(f); soTrang++; }
      else thongBao('loadMsg', `Bỏ qua ${f.name}: chỉ nhận PDF, JPG, PNG, WebP.`, 'warn');
    } catch (e) {
      console.error(e);
      thongBao('loadMsg', `Không mở được ${f.name}. Nếu là ảnh HEIC của iPhone, hãy chuyển sang JPG.`, 'bad');
    }
    veTray();
  }
  if (soTrang) thongBao('loadMsg', `Đã thêm ${soTrang} trang. Bấm “Claude đọc hồ sơ” ở bước tiếp theo.`, 'ok');
  capNhatNguonBanSoi(); capNhatNutAI(); capNhatNav();
}
async function moPdf(f) {
  if (!window.pdfjsLib) throw new Error('Thiếu thư viện đọc PDF');
  if (!pdfjsLib.GlobalWorkerOptions.workerSrc) pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
  return pdfjsLib.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise;
}
async function themPdf(f) {
  const pdf = await moPdf(f);
  let n = 0;
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const v0 = page.getViewport({ scale: 1 });
    const scale = Math.min(3, 2200 / Math.max(v0.width, v0.height));
    const vp = page.getViewport({ scale });
    const tmp = document.createElement('canvas');
    tmp.width = Math.round(vp.width); tmp.height = Math.round(vp.height);
    const tctx = tmp.getContext('2d');
    tctx.fillStyle = '#fff'; tctx.fillRect(0, 0, tmp.width, tmp.height);
    await page.render({ canvasContext: tctx, viewport: vp }).promise;
    const anh = await taoAnhTrang(tmp, tmp.width, tmp.height, (ctx, w, h) => ctx.drawImage(tmp, 0, 0, w, h));
    themTrang(`${f.name} — trang ${i}/${pdf.numPages}`, anh);
    n++;
    if (n % 3 === 0) veTray();
  }
  return n;
}
async function moAnh(f) {
  if (window.createImageBitmap) {
    try { return await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch (e) { }
  }
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(f); });
}
async function themAnh(f) {
  const bm = await moAnh(f);
  const w = bm.width || bm.naturalWidth, h = bm.height || bm.naturalHeight;
  const anh = await taoAnhTrang(bm, w, h, (ctx, cw, ch) => ctx.drawImage(bm, 0, 0, cw, ch));
  themTrang(f.name, anh);
}
async function xoayTrang(p) {
  if (!p.blob) return;
  const bm = await moAnh(p.blob);
  const anh = await taoAnhTrang(bm, bm.height || bm.naturalHeight, bm.width || bm.naturalWidth, (ctx, cw, ch) => { ctx.translate(cw, 0); ctx.rotate(Math.PI / 2); ctx.drawImage(bm, 0, 0, ch, cw); });
  Object.assign(p, anh);
  veTray(); capNhatNguonBanSoi();
}

function veTray() {
  const tray = $('#tray');
  $('#trayEmpty').classList.toggle('hide', S.pages.length > 0);
  tray.innerHTML = S.pages.map(p => {
    const ty = p.ai ? (LOAI[p.ai.loai] || 'Không rõ') : '';
    const canh = p.ai && ((p.ai.bat_thuong || []).filter(Boolean).length || p.ai.chat_luong === 'kem');
    return `<div class="pg" data-id="${p.id}">
      <div class="im" style="background-image:url('${p.thumb || ''}')"><span class="tag">${esc(p.label)}</span>${ty ? `<span class="ty${canh ? ' w' : ''}">${esc(ty)}</span>` : ''}</div>
      <div class="ctl"><button class="btn sm doc-ky" data-a="ky" title="Đọc lại kỹ trang này (chia đôi trang)"${p.blob ? '' : ' disabled'}>Đọc kỹ</button><button class="btn sm" data-a="xoay" title="Xoay 90°"${p.blob ? '' : ' disabled'}>Xoay</button><button class="btn sm" data-a="bo" title="Bỏ trang">Bỏ</button></div>
      <div class="src" style="padding:0 8px 8px">${esc(p.src)}</div></div>`;
  }).join('');
  $$('.pg', tray).forEach(card => {
    const p = S.pages.find(x => x.id === card.dataset.id);
    card.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      const a = b.dataset.a;
      if (a === 'bo') { S.pages = S.pages.filter(x => x !== p); veTray(); gopThongTin(); veKetQuaTrang(); veThanhPhan(); veDoiChieu(); capNhatNguonBanSoi(); capNhatNutAI(); capNhatNav(); }
      else if (a === 'xoay') xoayTrang(p);
      else if (a === 'ky') docKy(p, b);
    }));
  });
  capNhatNutAI();
}

// ---------------- Claude đọc hồ sơ ----------------
const MAU_JSON = '{"trang":"<nhãn>","loai":"<mã>","ten_giay_to":"","mau_so":"","ban":"goc|sao|chup|khong_ro","ngay_lap":"","co_quan":"","co_dau":null,"co_chu_ky":null,"nguoi":[{"ho_ten":"","vai_tro":"","nam_sinh":"","dia_chi":""}],"thua":[{"to":"","thua":"","dien_tich":"","loai_dat":"","thoi_han":"","nguon_goc":"","dia_chi":"","he_ban_do":"299|VN2000|khong_ro"}],"gcn":{"so_phat_hanh":"","so_vao_so":"","ngay_cap":"","co_quan_cap":""},"de_nghi":"","goi_y_thu_tuc":"","bien_dong":[],"giap_ranh":[],"kich_thuoc":"","bat_thuong":[],"khong_doc_duoc":[],"chat_luong":"tot|trung_binh|kem"}';
function huongDanDoc() {
  return [
    'Bạn là chuyên viên Chi nhánh Văn phòng đăng ký đất đai tỉnh Phú Thọ, đọc hồ sơ scan để thẩm tra. Trả lời bằng tiếng Việt.',
    'Mã loại giấy tờ được dùng: ' + KB.LOAI_GIAY_TO.map(x => `${x[0]} = ${x[1]}`).join('; ') + '.',
    'Mã thủ tục gợi ý (goi_y_thu_tuc, chỉ ghi khi trang là đơn đề nghị): ' + KB.THU_TUC.map(t => `${t.id} = ${t.ten}`).join('; ') + '.',
    'Quy tắc:',
    '- Chép đúng chữ, số đọc được; không suy đoán, không tự điền. Chỗ không đọc rõ để trống và ghi vào "khong_doc_duoc".',
    '- Không chép số căn cước, số định danh cá nhân, số điện thoại.',
    '- Diện tích chép nguyên số kèm đơn vị như trên giấy (ví dụ "420 m2", "1.254,6 m2").',
    '- "he_ban_do": "299" khi tờ/thửa thuộc bản đồ 299 (Giấy chứng nhận cấp trước khi có bản đồ địa chính VN-2000, sổ mục kê 299, bản đồ 299); "VN2000" khi thuộc bản đồ địa chính hệ VN-2000; nếu không xác định được thì "khong_ro".',
    '- Với sổ (sổ mục kê, sổ cấp Giấy chứng nhận, sổ địa chính, sổ đăng ký ruộng đất): chép tối đa 12 dòng đọc được vào "thua" (tên chủ ghi vào "nguoi"), ưu tiên dòng có tên người hoặc số thửa liên quan đến hồ sơ.',
    '- Với Giấy chứng nhận: chép trang ghi nội dung biến động (nếu có) vào "bien_dong".',
    '- Với bản đồ, sơ đồ: ghi số tờ, các số thửa nhìn thấy, kích thước cạnh ghi trên sơ đồ vào "kich_thuoc", tên/số thửa giáp ranh vào "giap_ranh".',
    '- "bat_thuong": dấu hiệu cần lưu ý — tẩy xóa, sửa chữa, thiếu chữ ký hoặc dấu, mâu thuẫn trên cùng trang, trang bị cắt, ảnh mờ, dùng mẫu đơn cũ.',
    '- Trường không có thì để "" hoặc [] hoặc null.'
  ].join('\n');
}
function biet() {
  const ten = new Set(), thua = new Set();
  S.pages.forEach(p => { if (!p.ai) return; (p.ai.nguoi || []).forEach(n => n && n.ho_ten && ten.add(n.ho_ten)); (p.ai.thua || []).forEach(t => t && (t.to || t.thua) && thua.add(`tờ ${t.to || '?'} thửa ${t.thua || '?'}`)); });
  const a = [...ten].slice(0, 8), b = [...thua].slice(0, 8);
  return (a.length || b.length) ? `Thông tin đã đọc từ các trang khác: người: ${a.join(', ') || '—'}; thửa: ${b.join(', ') || '—'}.` : '';
}
function chuanKetQuaTrang(o, label) {
  if (!o || typeof o !== 'object') return null;
  const arr = v => Array.isArray(v) ? v.filter(x => x != null && x !== '') : (v ? [v] : []);
  const r = {
    trang: label, loai: MA_LOAI.includes(o.loai) ? o.loai : 'khac',
    ten_giay_to: String(o.ten_giay_to || ''), mau_so: String(o.mau_so || ''), ban: String(o.ban || ''), ngay_lap: String(o.ngay_lap || ''), co_quan: String(o.co_quan || ''),
    co_dau: o.co_dau === true ? true : o.co_dau === false ? false : null, co_chu_ky: o.co_chu_ky === true ? true : o.co_chu_ky === false ? false : null,
    nguoi: arr(o.nguoi).filter(n => typeof n === 'object').map(n => ({ ho_ten: String(n.ho_ten || ''), vai_tro: String(n.vai_tro || ''), nam_sinh: String(n.nam_sinh || ''), dia_chi: String(n.dia_chi || '') })).filter(n => n.ho_ten),
    thua: arr(o.thua).filter(t => typeof t === 'object').map(t => ({ to: String(t.to || ''), thua: String(t.thua || ''), dien_tich: String(t.dien_tich || ''), loai_dat: String(t.loai_dat || ''), thoi_han: String(t.thoi_han || ''), nguon_goc: String(t.nguon_goc || ''), dia_chi: String(t.dia_chi || ''), he_ban_do: ['299', 'VN2000'].includes(t.he_ban_do) ? t.he_ban_do : 'khong_ro' })),
    gcn: o.gcn && typeof o.gcn === 'object' ? { so_phat_hanh: String(o.gcn.so_phat_hanh || ''), so_vao_so: String(o.gcn.so_vao_so || ''), ngay_cap: String(o.gcn.ngay_cap || ''), co_quan_cap: String(o.gcn.co_quan_cap || '') } : null,
    de_nghi: String(o.de_nghi || ''), goi_y_thu_tuc: THU_TUC[o.goi_y_thu_tuc] ? o.goi_y_thu_tuc : '',
    bien_dong: arr(o.bien_dong).map(String), giap_ranh: arr(o.giap_ranh).map(String), kich_thuoc: String(o.kich_thuoc || ''),
    bat_thuong: arr(o.bat_thuong).map(String), khong_doc_duoc: arr(o.khong_doc_duoc).map(String),
    chat_luong: ['tot', 'trung_binh', 'kem'].includes(o.chat_luong) ? o.chat_luong : ''
  };
  return r;
}
async function vuaGioiHan(blob) {
  const max = lim && lim.images && lim.images.maxInputBytes;
  if (!max || blob.size <= max) return blob;
  const bm = await moAnh(blob);
  const w = bm.width || bm.naturalWidth, h = bm.height || bm.naturalHeight;
  let k = Math.sqrt(max / blob.size) * 0.9;
  const cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
  cv.getContext('2d').drawImage(bm, 0, 0, cv.width, cv.height);
  return canvasBlob(cv, 0.8);
}
async function docTatCa() {
  if (!sample || !lim || !lim.images) { thongBao('readMsg', LOI.images_unavailable, 'bad'); return; }
  const coAnh = S.pages.filter(p => p.blob);
  const can = coAnh.filter(p => !p.ai);
  const ds = can.length ? can : coAnh.slice();
  if (!ds.length) { thongBao('readMsg', 'Chưa có trang nào để đọc.', 'warn'); return; }
  const moiLan = Math.max(1, Math.min(lim.images.maxCount || 4, 4));
  const lo = []; for (let i = 0; i < ds.length; i += moiLan) lo.push(ds.slice(i, i + moiLan));
  ctlRead = new AbortController();
  $('#btnRead').disabled = true; $('#btnStopRead').classList.remove('hide');
  const prog = $('#readProg'); prog.classList.remove('hide'); const bar = prog.querySelector('i'); bar.style.width = '3%';
  let xong = 0, loi = 0;
  try {
    for (const nhom of lo) {
      thongBao('readMsg', `Claude đang đọc ${nhom.map(p => p.label).join(', ')} (${xong}/${ds.length} trang đã xong)…`);
      const prompt = huongDanDoc() + '\n' + biet() + `\nCó ${nhom.length} ảnh theo thứ tự là các trang: ${nhom.map(p => p.label).join(', ')}.\nTrả lời CHỈ một mảng JSON gồm ${nhom.length} phần tử theo đúng thứ tự ảnh, mỗi phần tử theo mẫu:\n${MAU_JSON}`;
      const imgs = [];
      for (const p of nhom) imgs.push(await vuaGioiHan(p.blob));
      try {
        const kq = await sample.json(prompt, { images: imgs, modelTier: tier(S.meta.muc === 'ky' ? 'complex' : 'default'), signal: ctlRead.signal });
        const arr = Array.isArray(kq) ? kq : (kq && Array.isArray(kq.trang) ? kq.trang : (kq ? [kq] : []));
        nhom.forEach((p, i) => { const r = chuanKetQuaTrang(arr[i], p.label); if (r) p.ai = r; });
      } catch (e) {
        if (e && e.code === 'cancelled') throw e;
        loi++;
        thongBao('readMsg', loiClaude(e), 'bad');
        if (['not_granted', 'sampling_disabled', 'rate_limited', 'session_expired', 'images_unavailable'].includes(e && e.code)) throw e;
      }
      xong += nhom.length;
      bar.style.width = Math.round(xong / ds.length * 100) + '%';
      gopThongTin(); veTray(); veKetQuaTrang(); veThanhPhan(); veDoiChieu(); goiYTachThua(); capNhatNguonBanSoi(); capNhatNav();
    }
    thongBao('readMsg', loi ? `Đã đọc xong, có ${loi} lượt lỗi — bấm lại để đọc các trang còn thiếu.` : `Đã đọc ${ds.length} trang. Kiểm tra và sửa “Thông tin chính” nếu cần.`, loi ? 'warn' : 'ok');
  } catch (e) {
    if (e && e.code === 'cancelled') thongBao('readMsg', 'Đã dừng đọc.', 'warn');
    else thongBao('readMsg', loiClaude(e), 'bad');
  } finally {
    $('#btnStopRead').classList.add('hide'); prog.classList.add('hide'); capNhatNutAI(); ctlRead = null;
  }
}
async function cat2Nua(blob) {
  const bm = await moAnh(blob);
  const w = bm.width || bm.naturalWidth, h = bm.height || bm.naturalHeight;
  const doc = h >= w;
  const out = [];
  for (let i = 0; i < 2; i++) {
    const cv = document.createElement('canvas');
    if (doc) { const ch = Math.round(h * 0.54); cv.width = w; cv.height = ch; cv.getContext('2d').drawImage(bm, 0, i ? h - ch : 0, w, ch, 0, 0, w, ch); }
    else { const cw = Math.round(w * 0.54); cv.width = cw; cv.height = h; cv.getContext('2d').drawImage(bm, i ? w - cw : 0, 0, cw, h, 0, 0, cw, h); }
    out.push(await vuaGioiHan(await canvasBlob(cv, 0.88)));
  }
  return { anh: out, doc };
}
async function docKy(p, btn) {
  if (!p.blob) return;
  if (!sample || !lim || !lim.images) { thongBao('readMsg', LOI.images_unavailable, 'bad'); return; }
  btn.disabled = true; const cu = btn.textContent; btn.innerHTML = '<span class="spin"></span>';
  try {
    const { anh, doc } = await cat2Nua(p.blob);
    const prompt = huongDanDoc() + '\n' + biet() + `\nHai ảnh là ${doc ? 'nửa trên và nửa dưới' : 'nửa trái và nửa phải'} (có phần chồng mép) của CÙNG một trang ${p.label}. Đọc thật kỹ từng chữ, gộp thông tin hai nửa, không chép trùng phần chồng mép.\nTrả lời CHỈ một đối tượng JSON theo mẫu:\n${MAU_JSON}`;
    const kq = await sample.json(prompt, { images: anh, modelTier: tier('complex') });
    const r = chuanKetQuaTrang(Array.isArray(kq) ? kq[0] : kq, p.label);
    if (r) { r.doc_ky = true; p.ai = r; }
    gopThongTin(); veTray(); veKetQuaTrang(); veThanhPhan(); veDoiChieu(); goiYTachThua(); capNhatNguonBanSoi(); capNhatNav();
    thongBao('readMsg', `Đã đọc kỹ ${p.label}.`, 'ok');
  } catch (e) {
    if (!(e && e.code === 'cancelled')) thongBao('readMsg', loiClaude(e), 'bad');
  } finally { btn.textContent = cu; btn.disabled = false; }
}

// ---------------- Gộp thông tin chính ----------------
const TRUONG = [
  ['nguoi_sd', 'Người sử dụng đất (theo GCN)'], ['nguoi_dn', 'Người đề nghị'], ['de_nghi', 'Nội dung đề nghị'],
  ['to', 'Tờ bản đồ (theo GCN)'], ['thua', 'Thửa (theo GCN)'], ['he', 'Hệ bản đồ của số tờ/thửa trên GCN'],
  ['dien_tich', 'Diện tích trên GCN (m²)'], ['loai_dat', 'Loại đất, mục đích'], ['dia_chi', 'Địa chỉ thửa đất'],
  ['gcn_so', 'Số phát hành GCN'], ['gcn_vs', 'Số vào sổ cấp GCN'], ['gcn_ngay', 'Ngày cấp'], ['gcn_cq', 'Cơ quan cấp'],
  ['to_vn', 'Tờ bản đồ VN-2000'], ['thua_vn', 'Thửa VN-2000'], ['dt_vn', 'Diện tích trên bản đồ VN-2000 (m²)']
];
function trangLoai(...ma) { return S.pages.filter(p => p.ai && ma.includes(p.ai.loai)); }
function gopThongTin() {
  const set = (k, v, nguon) => { if (S.edited.has(k)) return; if (v == null || v === '') return; if (S.info[k] && S.info[k].v) return; S.info[k] = { v: String(v), nguon }; };
  const giu = {}; S.edited.forEach(k => { giu[k] = S.info[k]; });
  S.info = Object.assign({}, giu);
  const gcn = trangLoai('gcn'), don = trangLoai('don_do_dac', 'don_01dk', 'don_04dk', 'don_11dk');
  const vn = S.pages.filter(p => p.ai && ['trich_luc', 'phieu_17', 'ban_do_vn2000', 'ban_ve_02dk'].includes(p.ai.loai));
  for (const p of gcn) {
    const a = p.ai;
    const chu = a.nguoi.find(n => /sử dụng|chủ|được cấp|đứng tên/i.test(n.vai_tro)) || a.nguoi[0];
    if (chu) set('nguoi_sd', chu.ho_ten + (chu.nam_sinh ? `, sinh ${chu.nam_sinh}` : ''), p.label);
    const t = a.thua[0];
    if (t) { set('to', t.to, p.label); set('thua', t.thua, p.label); set('dien_tich', t.dien_tich, p.label); set('loai_dat', t.loai_dat, p.label); set('dia_chi', t.dia_chi, p.label); set('he', t.he_ban_do === '299' ? '299' : t.he_ban_do === 'VN2000' ? 'VN-2000' : '', p.label); }
    if (a.gcn) { set('gcn_so', a.gcn.so_phat_hanh, p.label); set('gcn_vs', a.gcn.so_vao_so, p.label); set('gcn_ngay', a.gcn.ngay_cap, p.label); set('gcn_cq', a.gcn.co_quan_cap || a.co_quan, p.label); }
  }
  for (const p of don) {
    const a = p.ai;
    if (a.nguoi[0]) set('nguoi_dn', a.nguoi[0].ho_ten, p.label);
    set('de_nghi', a.de_nghi, p.label);
    const t = a.thua[0];
    if (t) { set('to', t.to, p.label); set('thua', t.thua, p.label); set('dien_tich', t.dien_tich, p.label); set('dia_chi', t.dia_chi, p.label); set('loai_dat', t.loai_dat, p.label); }
    if (!gcn.length && a.nguoi[0]) set('nguoi_sd', a.nguoi[0].ho_ten, p.label);
  }
  for (const p of vn) {
    const t = p.ai.thua.find(x => x.he_ban_do === 'VN2000') || (p.ai.loai !== 'ban_ve_02dk' ? p.ai.thua[0] : null);
    if (t) { set('to_vn', t.to, p.label); set('thua_vn', t.thua, p.label); set('dt_vn', t.dien_tich, p.label); }
  }
  veThongTin();
  // điền sẵn ô ở các bước sau nếu người dùng chưa nhập
  const v = k => (S.info[k] && S.info[k].v) || '';
  const g = C.soHoa(v('dien_tich'));
  if (!$('#slGcn').value && g != null) $('#slGcn').value = String(g).replace('.', ',');
  if (!$('#slBd').value && C.soHoa(v('dt_vn')) != null) $('#slBd').value = String(C.soHoa(v('dt_vn'))).replace('.', ',');
  if (!$('#t299').value && (v('to') || v('thua')) && v('he') !== 'VN-2000') $('#t299').value = [v('to'), v('thua'), v('dien_tich')].filter(Boolean).join(' — ');
  if (!$('#tVN').value && (v('to_vn') || v('thua_vn'))) $('#tVN').value = [v('to_vn'), v('thua_vn'), v('dt_vn')].filter(Boolean).join(' — ');
}
function veThongTin() {
  const box = $('#mainInfo');
  box.innerHTML = TRUONG.map(([k, ten]) => {
    const o = S.info[k] || {};
    return `<label class="f">${esc(ten)}<input type="text" data-k="${k}" value="${esc(o.v || '')}"><span class="src">${o.nguon ? 'Nguồn: ' + esc(o.nguon) : (S.edited.has(k) ? 'Bạn đã sửa' : '')}</span></label>`;
  }).join('');
  $$('input', box).forEach(inp => inp.addEventListener('input', () => {
    const k = inp.dataset.k; S.info[k] = { v: inp.value, nguon: '' }; S.edited.add(k);
    const s = inp.parentElement.querySelector('.src'); if (s) s.textContent = 'Bạn đã sửa';
    veDoiChieu();
  }));
}
const tt = k => (S.info[k] && S.info[k].v) || '';

function veKetQuaTrang() {
  const box = $('#pageResults');
  const co = S.pages.filter(p => p.ai);
  if (!co.length) { box.innerHTML = '<p class="empty">Chưa đọc.</p>'; return; }
  box.innerHTML = co.map(p => {
    const a = p.ai;
    const bt = a.bat_thuong.length ? `<span class="badge b-warn">${a.bat_thuong.length} lưu ý</span>` : '';
    const cl = a.chat_luong === 'kem' ? '<span class="badge b-bad">Ảnh kém</span>' : '';
    const rows = [];
    if (a.ten_giay_to || a.mau_so) rows.push(['Giấy tờ', [a.ten_giay_to, a.mau_so].filter(Boolean).join(' — ')]);
    if (a.ngay_lap) rows.push(['Ngày lập/cấp', a.ngay_lap]);
    if (a.co_quan) rows.push(['Cơ quan', a.co_quan]);
    if (a.ban) rows.push(['Bản', { goc: 'Bản gốc', sao: 'Bản sao', chup: 'Bản chụp', khong_ro: 'Không rõ' }[a.ban] || a.ban]);
    rows.push(['Dấu / chữ ký', `${a.co_dau === true ? 'có dấu' : a.co_dau === false ? 'không thấy dấu' : 'dấu: không rõ'}; ${a.co_chu_ky === true ? 'có chữ ký' : a.co_chu_ky === false ? 'không thấy chữ ký' : 'chữ ký: không rõ'}`]);
    if (a.nguoi.length) rows.push(['Người', a.nguoi.map(n => [n.ho_ten, n.vai_tro, n.nam_sinh && 'sinh ' + n.nam_sinh, n.dia_chi].filter(Boolean).join(', ')).join('\n')]);
    if (a.gcn && (a.gcn.so_phat_hanh || a.gcn.so_vao_so)) rows.push(['GCN', [a.gcn.so_phat_hanh && 'Số ' + a.gcn.so_phat_hanh, a.gcn.so_vao_so && 'vào sổ ' + a.gcn.so_vao_so, a.gcn.ngay_cap, a.gcn.co_quan_cap].filter(Boolean).join('; ')]);
    if (a.de_nghi) rows.push(['Đề nghị', a.de_nghi]);
    if (a.bien_dong.length) rows.push(['Biến động', a.bien_dong.join('\n')]);
    if (a.kich_thuoc) rows.push(['Kích thước', a.kich_thuoc]);
    if (a.giap_ranh.length) rows.push(['Giáp ranh', a.giap_ranh.join('; ')]);
    if (a.bat_thuong.length) rows.push(['Lưu ý', a.bat_thuong.join('\n')]);
    if (a.khong_doc_duoc.length) rows.push(['Không đọc được', a.khong_doc_duoc.join('; ')]);
    const thua = a.thua.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Tờ</th><th>Thửa</th><th class="n">Diện tích</th><th>Loại đất</th><th>Hệ</th><th>Ghi thêm</th></tr></thead><tbody>${a.thua.map(t => `<tr><td>${esc(t.to)}</td><td>${esc(t.thua)}</td><td class="n">${esc(t.dien_tich)}</td><td>${esc(t.loai_dat)}</td><td>${esc(t.he_ban_do === 'khong_ro' ? '' : t.he_ban_do)}</td><td>${esc([t.thoi_han, t.nguon_goc, t.dia_chi].filter(Boolean).join('; '))}</td></tr>`).join('')}</tbody></table></div>` : '';
    return `<details class="pd"><summary><b>${esc(p.label)}</b><span class="badge b-mute">${esc(LOAI[a.loai] || a.loai)}</span>${bt}${cl}${a.doc_ky ? '<span class="badge b-ok">Đã đọc kỹ</span>' : ''}<span class="src">${esc(p.src)}</span></summary><div class="in"><table><tbody>${rows.map(r => `<tr><th style="width:9em">${esc(r[0])}</th><td style="white-space:pre-line">${esc(r[1])}</td></tr>`).join('')}</tbody></table>${thua}</div></details>`;
  }).join('');
}

// ---------------- Thủ tục và thành phần ----------------
function thuTucHienTai() {
  if (S.meta.thuTuc !== 'auto' && THU_TUC[S.meta.thuTuc]) return S.meta.thuTuc;
  const loai = new Set(S.pages.filter(p => p.ai).map(p => p.ai.loai));
  if (loai.has('don_01dk') || loai.has('ban_ve_02dk')) return 'tach_hop';
  if (loai.has('don_04dk')) return 'lan_dau';
  const phieu = {};
  S.pages.forEach(p => { if (p.ai && p.ai.goi_y_thu_tuc) phieu[p.ai.goi_y_thu_tuc] = (phieu[p.ai.goi_y_thu_tuc] || 0) + 1; });
  const best = Object.entries(phieu).sort((a, b) => b[1] - a[1])[0];
  if (best && THU_TUC[best[0]]) return best[0];
  if (loai.has('don_11dk')) return 'cap_doi';
  return 'do_dac';
}
const TINH_TRANG = { co: 'Có', thieu: 'Thiếu', chua_ro: 'Chưa rõ', khong_can: 'Không cần', sau_do: 'Lập khi đo' };
function danhMuc() {
  const tt = THU_TUC[thuTucHienTai()];
  return tt.thanh_phan.map(it => {
    const trang = S.pages.filter(p => p.ai && it.loai.includes(p.ai.loai));
    let auto = trang.length ? 'co' : (it.sau_do ? 'sau_do' : it.bat_buoc ? (S.pages.some(p => p.ai) ? 'thieu' : 'chua_ro') : 'khong_can');
    const st = S.tp[tt.id + ':' + it.id] || auto;
    return { ...it, trang: trang.map(p => p.label), tinh_trang: st, tu_dong: auto };
  });
}
function nhanCanCu(id) { const c = KB.CAN_CU[id]; return c ? `${c.vb}${c.dk ? ', ' + c.dk : ''}` : ''; }
function veThanhPhan() {
  const id = thuTucHienTai(), tt = THU_TUC[id];
  $('#tpThuTuc').value = id;
  $('#tpDesc').textContent = (S.meta.thuTuc === 'auto' ? 'Thủ tục tự nhận diện: ' : 'Thủ tục: ') + tt.ten + '. ' + tt.mo_ta;
  const ds = danhMuc();
  $('#tpTable tbody').innerHTML = ds.map(it => `<tr><td>${esc(it.ten)}</td><td>${it.bat_buoc ? '<span class="badge b-warn">Bắt buộc</span>' : '<span class="badge b-mute">Nếu có</span>'}</td>
    <td><select data-k="${id}:${it.id}" aria-label="Tình trạng">${Object.entries(TINH_TRANG).map(([k, v]) => `<option value="${k}"${k === it.tinh_trang ? ' selected' : ''}>${v}</option>`).join('')}</select></td>
    <td>${esc(it.trang.join(', ') || '—')}</td><td class="small">${esc(nhanCanCu(it.can_cu || tt.can_cu[0]))}</td></tr>`).join('');
  $$('#tpTable select').forEach(s => s.addEventListener('change', () => { S.tp[s.dataset.k] = s.value; capNhatNav(); }));
  $('#tpNote').textContent = 'Căn cứ thủ tục: ' + tt.can_cu.map(nhanCanCu).join('; ') + '. ' + KB.LUU_Y_CHUNG[2];
  capNhatNav();
}

// ---------------- Đối chiếu chéo ----------------
function doiChieuCheo() {
  const kq = [];
  const add = (muc, nd, nguon) => kq.push({ muc, nd, nguon: nguon || '' });
  const gcn = trangLoai('gcn'), don = trangLoai('don_do_dac', 'don_01dk', 'don_04dk', 'don_11dk');
  const ownerG = gcn.flatMap(p => p.ai.nguoi.slice(0, 2).map(n => ({ ten: n.ho_ten, p: p.label })));
  const nguoiDon = don.flatMap(p => p.ai.nguoi.slice(0, 1).map(n => ({ ten: n.ho_ten, p: p.label })));
  if (ownerG.length && nguoiDon.length) {
    const best = Math.max(...nguoiDon.map(d => Math.max(...ownerG.map(g => C.giongTen(d.ten, g.ten) || 0))));
    if (best < 0.7) {
      const coUQ = trangLoai('uy_quyen', 'hop_dong', 'van_ban_tham_quyen').length > 0;
      add(coUQ ? 'thap' : 'cao', `Người đứng đơn (${nguoiDon.map(d => d.ten).join(', ')}) khác người đứng tên Giấy chứng nhận (${ownerG.map(g => g.ten).join(', ')}).` + (coUQ ? ' Hồ sơ có giấy ủy quyền/hợp đồng/văn bản liên quan — kiểm tra phạm vi và hiệu lực.' : ' Chưa thấy giấy ủy quyền, hợp đồng hoặc văn bản chứng minh quyền đề nghị.'), [...nguoiDon, ...ownerG].map(x => x.p).join(', '));
    }
  }
  // tờ/thửa và diện tích
  const bo = [];
  S.pages.forEach(p => { if (!p.ai) return; if (['ban_do_299', 'so_muc_ke', 'so_cap_gcn', 'so_dia_chinh'].includes(p.ai.loai)) return; p.ai.thua.slice(0, 1).forEach(t => bo.push({ p: p.label, loai: p.ai.loai, to: (t.to || '').trim(), thua: (t.thua || '').trim(), dt: C.soHoa(t.dien_tich), he: t.he_ban_do })); });
  const g = bo.find(b => b.loai === 'gcn');
  if (g) {
    bo.filter(b => b !== g).forEach(b => {
      if (b.thua && g.thua && b.thua !== g.thua) {
        if (g.he === '299' && b.he !== '299') add('thap', `Số thửa trên ${LOAI[b.loai]} (${b.to ? 'tờ ' + b.to + ', ' : ''}thửa ${b.thua}) khác Giấy chứng nhận (tờ ${g.to || '?'}, thửa ${g.thua}) — GCN theo bản đồ 299 nên cần đối chiếu sang VN-2000 ở bước 299.`, `${g.p}, ${b.p}`);
        else add('trung_binh', `Số tờ/thửa trên ${LOAI[b.loai]} (tờ ${b.to || '?'}, thửa ${b.thua}) không khớp Giấy chứng nhận (tờ ${g.to || '?'}, thửa ${g.thua}).`, `${g.p}, ${b.p}`);
      }
      if (b.dt != null && g.dt != null && Math.abs(b.dt - g.dt) > 0.05) { const khacHe = g.he === '299' && b.he === 'VN2000'; add(khacHe ? 'thap' : 'trung_binh', `Diện tích trên ${LOAI[b.loai]} (${C.soVN(b.dt)} m²) khác Giấy chứng nhận (${C.soVN(g.dt)} m²), chênh ${C.soVN(b.dt - g.dt)} m²${khacHe ? ' — khác hệ bản đồ (299 và VN-2000), xử lý theo khoản 6 Điều 135 Luật Đất đai ở bước số liệu đo' : ''}.`, `${g.p}, ${b.p}`); }
    });
  }
  if (g && g.he === '299') add('thap', 'Giấy chứng nhận ghi số tờ/thửa theo bản đồ 299 — cần xác định thửa tương ứng trên bản đồ địa chính VN-2000 và kiểm tra vị trí cấp GCN.', g.p);
  gcn.forEach(p => { if (p.ai.bien_dong.length) add('thap', `Giấy chứng nhận có ghi nhận biến động: ${p.ai.bien_dong.join('; ')}.`, p.label); });
  S.pages.forEach(p => {
    if (!p.ai) return;
    p.ai.bat_thuong.forEach(b => add('trung_binh', `${LOAI[p.ai.loai] || 'Trang'}: ${b}`, p.label));
    if (p.ai.chat_luong === 'kem') add('thap', `Ảnh trang ${p.label} kém, nên scan lại hoặc bấm “Đọc kỹ”.`, p.label);
    if (['don_01dk', 'ban_ve_02dk', 'don_04dk', 'don_11dk', 'don_do_dac'].includes(p.ai.loai) && p.ai.co_chu_ky === false) add('trung_binh', `${LOAI[p.ai.loai]} chưa thấy chữ ký của người đề nghị.`, p.label);
  });
  return kq;
}
function veDoiChieu() {
  const kq = doiChieuCheo();
  S.doiChieu = kq;
  const box = $('#crossList');
  if (!S.pages.some(p => p.ai)) { box.innerHTML = '<p class="empty">Chưa có dữ liệu để đối chiếu.</p>'; return; }
  if (!kq.length) { box.innerHTML = '<div class="msg ok">Chưa phát hiện điểm không thống nhất giữa các giấy tờ đã đọc.</div>'; return; }
  const cls = { cao: 'b-bad', trung_binh: 'b-warn', thap: 'b-mute' }, ten = { cao: 'Cao', trung_binh: 'Trung bình', thap: 'Thông tin' };
  box.innerHTML = `<div class="scroll"><table class="stack"><thead><tr><th>Mức</th><th>Nội dung</th><th>Trang</th></tr></thead><tbody>${kq.map(k => `<tr><td><span class="badge ${cls[k.muc]}">${ten[k.muc]}</span></td><td>${esc(k.nd)}</td><td>${esc(k.nguon)}</td></tr>`).join('')}</tbody></table></div>`;
}

// ---------------- Bàn soi 299 – VN-2000 ----------------
const L = { mode: 'pan', pane: 'A', vA: null, vB: null, vC: null, hist: [], pending: null };
function khoiTaoBanSoi() {
  $$('#ltTools [data-mode]').forEach(b => b.addEventListener('click', () => { L.mode = b.dataset.mode; $$('#ltTools [data-mode]').forEach(x => x.classList.toggle('act', x === b)); goiYBanSoi(); if (L.mode === 'polyVN' || L.mode === 'scale') chonPane('B'); if (L.mode === 'poly299') chonPane('A'); }));
  $$('#ltSeg [data-p]').forEach(b => b.addEventListener('click', () => chonPane(b.dataset.p)));
  $('#ltUndo').addEventListener('click', hoanTac);
  $('#ltClear').addEventListener('click', () => { Object.assign(S.m299, { pairs: [], poly299: [], polyVN: [], scalePts: [], mPerPx: null, T: null }); L.hist = []; L.pending = null; $('#scaleBox').classList.add('hide'); tinhBanSoi(); });
  $('#ltZoomIn').addEventListener('click', () => zoomNut(1.4));
  $('#ltZoomOut').addEventListener('click', () => zoomNut(1 / 1.4));
  $('#ltFit').addEventListener('click', () => { L.vA = null; L.vB = null; L.vC = null; veBanSoi(); });
  $('#ltOp').addEventListener('input', veChong);
  $('#ltMul').addEventListener('change', veChong);
  $('#src299').addEventListener('change', e => chonAnhBanDo('a', e.target.value));
  $('#srcVN').addEventListener('change', e => chonAnhBanDo('b', e.target.value));
  $('#up299').addEventListener('change', e => taiAnhRieng('a', e.target));
  $('#upVN').addEventListener('change', e => taiAnhRieng('b', e.target));
  $('#scaleOk').addEventListener('click', apTyLe);
  ganCon('cvA', 'A'); ganCon('cvB', 'B'); ganCon('cvC', 'C');
  const ro = new ResizeObserver(() => veBanSoi());
  ['cvA', 'cvB', 'cvC'].forEach(id => ro.observe($('#' + id)));
  capNhatNguonBanSoi();
}
function chonPane(p) {
  L.pane = p;
  $$('#ltSeg [data-p]').forEach(b => b.classList.toggle('act', b.dataset.p === p));
  $('#paneA').classList.toggle('show', p === 'A'); $('#paneB').classList.toggle('show', p === 'B');
  requestAnimationFrame(veBanSoi);
}
function capNhatNguonBanSoi() {
  const opts = '<option value="">— chọn trang —</option>' + S.pages.filter(p => p.blob).map(p => `<option value="${p.id}">${esc(p.label)} · ${esc(p.ai ? (LOAI[p.ai.loai] || '') : p.src)}</option>`).join('');
  const a = $('#src299'), b = $('#srcVN');
  const va = a.value, vb = b.value;
  a.innerHTML = opts + (S.m299.a && S.m299.a.rieng ? '<option value="__rieng">Ảnh tải riêng</option>' : '');
  b.innerHTML = opts + (S.m299.b && S.m299.b.rieng ? '<option value="__rieng">Ảnh tải riêng</option>' : '');
  a.value = va; b.value = vb;
  if (!a.value && S.m299.a) a.value = S.m299.a.rieng ? '__rieng' : S.m299.a.pid || '';
  if (!b.value && S.m299.b) b.value = S.m299.b.rieng ? '__rieng' : S.m299.b.pid || '';
  // tự chọn theo loại giấy tờ
  if (!S.m299.a) { const p = S.pages.find(x => x.blob && x.ai && x.ai.loai === 'ban_do_299'); if (p) { a.value = p.id; chonAnhBanDo('a', p.id); } }
  if (!S.m299.b) { const p = S.pages.find(x => x.blob && x.ai && ['ban_do_vn2000', 'trich_luc'].includes(x.ai.loai)); if (p) { b.value = p.id; chonAnhBanDo('b', p.id); } }
}
async function chonAnhBanDo(k, pid) {
  if (pid === '__rieng') return;
  const p = S.pages.find(x => x.id === pid);
  if (!p) { S.m299[k] = null; veBanSoi(); capNhatNutAI(); return; }
  const img = await moAnh(p.blob);
  S.m299[k] = { img, w: img.width || img.naturalWidth, h: img.height || img.naturalHeight, pid, blob: p.blob };
  if (k === 'a') L.vA = null; else { L.vB = null; L.vC = null; }
  tinhBanSoi(); capNhatNutAI();
}
async function taiAnhRieng(k, input) {
  const f = input.files && input.files[0]; input.value = '';
  if (!f) return;
  try {
    let blob;
    if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) {
      const pdf = await moPdf(f); const page = await pdf.getPage(1);
      const v0 = page.getViewport({ scale: 1 }); const vp = page.getViewport({ scale: Math.min(3, 2600 / Math.max(v0.width, v0.height)) });
      const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise; blob = await canvasBlob(cv, 0.88);
    } else {
      const bm = await moAnh(f); const w = bm.width || bm.naturalWidth, h = bm.height || bm.naturalHeight; const kk = Math.min(1, 2600 / Math.max(w, h));
      const cv = document.createElement('canvas'); cv.width = Math.round(w * kk); cv.height = Math.round(h * kk); cv.getContext('2d').drawImage(bm, 0, 0, cv.width, cv.height); blob = await canvasBlob(cv, 0.88);
    }
    const img = await moAnh(blob);
    S.m299[k] = { img, w: img.width || img.naturalWidth, h: img.height || img.naturalHeight, rieng: true, blob };
    if (k === 'a') L.vA = null; else { L.vB = null; L.vC = null; }
    capNhatNguonBanSoi(); $(k === 'a' ? '#src299' : '#srcVN').value = '__rieng';
    tinhBanSoi(); capNhatNutAI();
  } catch (e) { thongBao('ai299', 'Không mở được ảnh này.', 'bad'); }
}
function goiYBanSoi() {
  const h = {
    pan: 'Kéo để di chuyển, chụm hai ngón hoặc lăn chuột để phóng to.',
    pair: 'Chạm một điểm địa vật trên bản đồ 299, rồi chạm đúng điểm đó trên bản đồ VN-2000. Nên chọn từ 4 cặp trở lên, rải đều quanh thửa.',
    poly299: 'Chạm lần lượt các đỉnh thửa theo Giấy chứng nhận trên bản đồ 299.',
    polyVN: 'Chạm lần lượt các đỉnh thửa đang sử dụng trên bản đồ VN-2000.',
    scale: 'Chạm 2 điểm trên bản đồ VN-2000 có khoảng cách đã biết (ví dụ một cạnh thửa có ghi kích thước), rồi nhập khoảng cách thực.'
  };
  $('#ltHint').textContent = (!S.m299.a || !S.m299.b) ? 'Chọn ảnh hai bản đồ để bắt đầu. ' + h[L.mode] : h[L.mode];
}
function vuaKhung(img, el) {
  const W = el.clientWidth, H = el.clientHeight;
  if (!W || !H) return null;
  const s = Math.min(W / img.w, H / img.h) * 0.96;
  return { s, tx: (W - img.w * s) / 2, ty: (H - img.h * s) / 2 };
}
function viewCua(k) {
  if (k === 'A') { if (!L.vA && S.m299.a) L.vA = vuaKhung(S.m299.a, $('#cvA')); return L.vA; }
  if (k === 'B') { if (!L.vB && S.m299.b) L.vB = vuaKhung(S.m299.b, $('#cvB')); return L.vB; }
  if (!L.vC && S.m299.b) L.vC = vuaKhung(S.m299.b, $('#cvC')); return L.vC;
}
function zoomNut(f) {
  const keys = window.innerWidth < 900 ? [L.pane, 'C'] : ['A', 'B', 'C'];
  keys.forEach(key => {
    const v = viewCua(key); if (!v) return;
    const el = $('#cv' + key); const cx = el.clientWidth / 2, cy = el.clientHeight / 2;
    v.tx = cx - (cx - v.tx) * f; v.ty = cy - (cy - v.ty) * f; v.s *= f;
  });
  veBanSoi();
}
function ganCon(id, key) {
  const el = $('#' + id);
  const ptr = new Map();
  let st = null, moved = false, pinch = null;
  const pos = e => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  el.addEventListener('pointerdown', e => {
    if (!viewCua(key)) return;
    el.setPointerCapture(e.pointerId);
    ptr.set(e.pointerId, pos(e));
    const v = viewCua(key);
    if (ptr.size === 1) { const p = pos(e); st = { x: p.x, y: p.y, tx: v.tx, ty: v.ty }; moved = false; }
    if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, s: v.s, tx: v.tx, ty: v.ty }; moved = true; }
  });
  el.addEventListener('pointermove', e => {
    if (!ptr.has(e.pointerId)) return;
    ptr.set(e.pointerId, pos(e));
    const v = viewCua(key); if (!v) return;
    if (pinch && ptr.size >= 2) {
      const [a, b] = [...ptr.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); const f = d / pinch.d;
      v.s = pinch.s * f; v.tx = pinch.cx - (pinch.cx - pinch.tx) * f; v.ty = pinch.cy - (pinch.cy - pinch.ty) * f;
      veBanSoi(); return;
    }
    if (st) {
      const p = pos(e); const dx = p.x - st.x, dy = p.y - st.y;
      if (Math.hypot(dx, dy) > 6) moved = true;
      if (moved) { v.tx = st.tx + dx; v.ty = st.ty + dy; veBanSoi(); }
    }
  });
  const ket = e => {
    if (!ptr.has(e.pointerId)) return;
    const p = pos(e);
    ptr.delete(e.pointerId);
    if (ptr.size === 0) {
      if (!moved && st && e.type === 'pointerup') cham(key, p);
      st = null; pinch = null;
    }
  };
  el.addEventListener('pointerup', ket); el.addEventListener('pointercancel', ket);
  el.addEventListener('wheel', e => {
    const v = viewCua(key); if (!v) return;
    e.preventDefault();
    const p = pos(e); const f = Math.exp(-e.deltaY * 0.0015);
    v.tx = p.x - (p.x - v.tx) * f; v.ty = p.y - (p.y - v.ty) * f; v.s *= f; veBanSoi();
  }, { passive: false });
}
function manSangAnh(key, p) { const v = viewCua(key); return [(p.x - v.tx) / v.s, (p.y - v.ty) / v.s]; }
function cham(key, p) {
  if (key === 'C' || L.mode === 'pan') return;
  const xy = manSangAnh(key, p);
  const m = S.m299;
  if (L.mode === 'pair') {
    const pd = L.pending;
    if (key === 'A') {
      if (pd && !pd.a) { pd.a = xy; L.pending = null; }
      else if (pd && pd.a && !pd.b) pd.a = xy;
      else { L.pending = { a: xy, b: null }; m.pairs.push(L.pending); L.hist.push('pair'); }
      if (window.innerWidth < 900) chonPane(L.pending ? 'B' : 'A');
    } else {
      if (pd && !pd.b) { pd.b = xy; L.pending = null; }
      else if (pd && pd.b && !pd.a) pd.b = xy;
      else { L.pending = { a: null, b: xy }; m.pairs.push(L.pending); L.hist.push('pair'); }
      if (window.innerWidth < 900) chonPane('A');
    }
  } else if (L.mode === 'poly299' && key === 'A') { m.poly299.push(xy); L.hist.push('poly299'); }
  else if (L.mode === 'polyVN' && key === 'B') { m.polyVN.push(xy); L.hist.push('polyVN'); }
  else if (L.mode === 'scale' && key === 'B') {
    if (m.scalePts.length >= 2) m.scalePts = [];
    m.scalePts.push(xy); L.hist.push('scale');
    $('#scaleBox').classList.toggle('hide', m.scalePts.length < 2);
    if (m.scalePts.length === 2) $('#scaleVal').focus();
  } else return;
  tinhBanSoi();
}
function hoanTac() {
  const k = L.hist.pop(); const m = S.m299;
  if (k === 'pair') { m.pairs.pop(); L.pending = null; }
  else if (k === 'poly299') m.poly299.pop();
  else if (k === 'polyVN') m.polyVN.pop();
  else if (k === 'scale') { m.scalePts.pop(); $('#scaleBox').classList.add('hide'); }
  tinhBanSoi();
}
function apTyLe() {
  const m = S.m299; const d = C.soHoa($('#scaleVal').value);
  if (m.scalePts.length !== 2 || !(d > 0)) { thongBao('ai299', 'Cần 2 điểm và khoảng cách lớn hơn 0.', 'warn'); return; }
  const px = Math.hypot(m.scalePts[0][0] - m.scalePts[1][0], m.scalePts[0][1] - m.scalePts[1][1]);
  m.mPerPx = d / px; $('#scaleBox').classList.add('hide'); tinhBanSoi();
}
function dienTichPx(poly) { return C.dienTich(poly.map(p => ({ x: p[0], y: p[1] }))); }
function trongTam(poly) { const n = poly.length; return [poly.reduce((s, p) => s + p[0], 0) / n, poly.reduce((s, p) => s + p[1], 0) / n]; }
function iouRaster(A, B) {
  const all = A.concat(B);
  const minx = Math.min(...all.map(p => p[0])), maxx = Math.max(...all.map(p => p[0])), miny = Math.min(...all.map(p => p[1])), maxy = Math.max(...all.map(p => p[1]));
  const k = 400 / Math.max(maxx - minx, maxy - miny, 1);
  const W = Math.ceil((maxx - minx) * k) + 2, H = Math.ceil((maxy - miny) * k) + 2;
  const mk = poly => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); c.beginPath(); poly.forEach((p, i) => { const x = (p[0] - minx) * k + 1, y = (p[1] - miny) * k + 1; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.fillStyle = '#000'; c.fill(); return c.getImageData(0, 0, W, H).data; };
  const a = mk(A), b = mk(B);
  let ia = 0, ib = 0, ii = 0;
  for (let i = 3; i < a.length; i += 4) { const x = a[i] > 127, y = b[i] > 127; if (x) ia++; if (y) ib++; if (x && y) ii++; }
  const u = ia + ib - ii;
  return { iou: u ? ii / u : 0, phuA: ia ? ii / ia : 0 };
}
function tinhBanSoi() {
  const m = S.m299;
  const du = m.pairs.filter(p => p.a && p.b);
  m.T = du.length >= 3 ? C.nanAfin(du) : du.length === 2 ? C.nanHelmert(du) : null;
  const st = [];
  st.push([du.length, 'cặp điểm khớp']);
  if (m.T) {
    st.push([m.T.kieu === 'afin' ? 'Afin' : 'Helmert', 'kiểu nắn']);
    st.push([m.mPerPx ? C.soVN(m.T.rms * m.mPerPx, 2) + ' m' : C.soVN(m.T.rms, 1) + ' px', du.length >= 4 ? 'sai số trung phương điểm khớp' : 'sai số (cần ≥ 4 cặp để kiểm tra)']);
  }
  m.kq = null;
  if (m.T && m.poly299.length >= 3) {
    const p299 = m.poly299.map(p => C.apDung(m.T, p[0], p[1]));
    const kq = { dt299px: dienTichPx(p299) };
    if (m.mPerPx) { kq.dt299 = kq.dt299px * m.mPerPx * m.mPerPx; st.push([C.soVN(kq.dt299) + ' m²', 'diện tích thửa 299 sau nắn']); }
    if (m.polyVN.length >= 3) {
      const r = iouRaster(p299, m.polyVN); kq.iou = r.iou; kq.phu = r.phuA;
      const c1 = trongTam(p299), c2 = trongTam(m.polyVN); kq.lechPx = Math.hypot(c1[0] - c2[0], c1[1] - c2[1]);
      st.push([Math.round(r.iou * 100) + '%', 'trùng khớp hai thửa (IoU)']);
      st.push([Math.round(r.phuA * 100) + '%', 'phần thửa 299 nằm trong thửa VN-2000']);
      st.push([m.mPerPx ? C.soVN(kq.lechPx * m.mPerPx, 1) + ' m' : C.soVN(kq.lechPx, 0) + ' px', 'lệch trọng tâm']);
    }
    m.kq = kq;
  }
  if (m.polyVN.length >= 3 && m.mPerPx) { const a = dienTichPx(m.polyVN) * m.mPerPx * m.mPerPx; st.push([C.soVN(a) + ' m²', 'diện tích thửa VN-2000 (đo trên ảnh)']); if (m.kq) m.kq.dtVN = a; else m.kq = { dtVN: a }; }
  if (m.mPerPx) st.push([C.soVN(m.mPerPx * 100, 2) + ' cm', 'mỗi điểm ảnh VN-2000']);
  $('#ltStats').innerHTML = st.map(s => `<div><b>${esc(s[0])}</b><span>${esc(s[1])}</span></div>`).join('');
  goiYBanSoi(); veBanSoi(); capNhatNav();
}
function chuanCanvas(el) {
  const cv = el.querySelector('canvas'); const dpr = window.devicePixelRatio || 1;
  const W = el.clientWidth, H = el.clientHeight;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const ctx = cv.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
  return { ctx, dpr, W, H };
}
function veDiem(ctx, v, dpr, xy, mau, chu) {
  const x = (xy[0] * v.s + v.tx) * dpr, y = (xy[1] * v.s + v.ty) * dpr;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.beginPath(); ctx.arc(x, y, 7 * dpr, 0, Math.PI * 2); ctx.fillStyle = mau; ctx.fill(); ctx.lineWidth = 2 * dpr; ctx.strokeStyle = '#06213a'; ctx.stroke();
  if (chu) { ctx.font = `${600} ${12 * dpr}px "Be Vietnam Pro",sans-serif`; ctx.fillStyle = '#06213a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(chu, x, y + 0.5 * dpr); }
}
function veDaGiac(ctx, v, dpr, poly, mau, net) {
  if (!poly.length) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.beginPath(); poly.forEach((p, i) => { const x = (p[0] * v.s + v.tx) * dpr, y = (p[1] * v.s + v.ty) * dpr; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
  if (poly.length >= 3) ctx.closePath();
  ctx.lineWidth = (net || 2.5) * dpr; ctx.strokeStyle = mau; ctx.setLineDash(poly.length >= 3 ? [] : [6 * dpr, 4 * dpr]); ctx.stroke(); ctx.setLineDash([]);
  poly.forEach(p => { const x = (p[0] * v.s + v.tx) * dpr, y = (p[1] * v.s + v.ty) * dpr; ctx.beginPath(); ctx.arc(x, y, 3.5 * dpr, 0, Math.PI * 2); ctx.fillStyle = mau; ctx.fill(); });
}
function veBanSoi() {
  const m = S.m299;
  [['A', m.a, '#cvA'], ['B', m.b, '#cvB']].forEach(([key, im, sel]) => {
    const el = $(sel); el.querySelector('.ph').classList.toggle('hide', !!im);
    if (!el.clientWidth) return;
    const { ctx, dpr } = chuanCanvas(el);
    if (!im) return;
    const v = viewCua(key);
    if (!v) return;
    ctx.setTransform(v.s * dpr, 0, 0, v.s * dpr, v.tx * dpr, v.ty * dpr);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(im.img, 0, 0, im.w, im.h);
    if (key === 'A') veDaGiac(ctx, v, dpr, m.poly299, '#ff5c8a'); else { veDaGiac(ctx, v, dpr, m.polyVN, '#1f8fff'); m.scalePts.forEach(p => veDiem(ctx, v, dpr, p, '#ffd27a', '')); }
    m.pairs.forEach((p, i) => { const xy = key === 'A' ? p.a : p.b; if (xy) veDiem(ctx, v, dpr, xy, p.a && p.b ? '#8fd3ff' : '#ffd27a', String(i + 1)); });
  });
  veChong();
}
function veChong() {
  const m = S.m299, el = $('#cvC');
  const ok = !!(m.a && m.b && m.T);
  el.querySelector('.ph').classList.toggle('hide', ok);
  if (!el.clientWidth) return;
  const { ctx, dpr } = chuanCanvas(el);
  if (!m.b) return;
  const v = viewCua('C');
  if (!v) return;
  ctx.setTransform(v.s * dpr, 0, 0, v.s * dpr, v.tx * dpr, v.ty * dpr);
  ctx.drawImage(m.b.img, 0, 0, m.b.w, m.b.h);
  if (ok) {
    const T = m.T;
    ctx.globalAlpha = Number($('#ltOp').value) / 100;
    if ($('#ltMul').checked) ctx.globalCompositeOperation = 'multiply';
    ctx.setTransform(v.s * T.a * dpr, v.s * T.d * dpr, v.s * T.b * dpr, v.s * T.e * dpr, (v.s * T.c + v.tx) * dpr, (v.s * T.f + v.ty) * dpr);
    ctx.drawImage(m.a.img, 0, 0, m.a.w, m.a.h);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (m.poly299.length) veDaGiac(ctx, v, dpr, m.poly299.map(p => C.apDung(T, p[0], p[1])), '#ff5c8a', 3);
  }
  veDaGiac(ctx, v, dpr, m.polyVN, '#1f8fff', 3);
}
async function anhChong() {
  const m = S.m299; if (!m.a || !m.b || !m.T) return null;
  const k = Math.min(1, 1600 / Math.max(m.b.w, m.b.h));
  const cv = document.createElement('canvas'); cv.width = Math.round(m.b.w * k); cv.height = Math.round(m.b.h * k);
  const ctx = cv.getContext('2d'); const T = m.T;
  ctx.setTransform(k, 0, 0, k, 0, 0); ctx.drawImage(m.b.img, 0, 0, m.b.w, m.b.h);
  ctx.globalAlpha = 0.55; ctx.globalCompositeOperation = 'multiply';
  ctx.setTransform(k * T.a, k * T.d, k * T.b, k * T.e, k * T.c, k * T.f); ctx.drawImage(m.a.img, 0, 0, m.a.w, m.a.h);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.setTransform(1, 0, 0, 1, 0, 0);
  const net = (poly, mau) => { if (poly.length < 3) return; ctx.beginPath(); poly.forEach((p, i) => i ? ctx.lineTo(p[0] * k, p[1] * k) : ctx.moveTo(p[0] * k, p[1] * k)); ctx.closePath(); ctx.lineWidth = 4; ctx.strokeStyle = mau; ctx.stroke(); };
  net(m.poly299.map(p => C.apDung(T, p[0], p[1])), '#ff2d78'); net(m.polyVN, '#1f8fff');
  return canvasBlob(cv, 0.88);
}
async function catQuanh(im, poly) {
  let x0 = 0, y0 = 0, x1 = im.w, y1 = im.h;
  if (poly && poly.length >= 3) {
    const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const r = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 120) * 2.2;
    x0 = Math.max(0, cx - r); y0 = Math.max(0, cy - r); x1 = Math.min(im.w, cx + r); y1 = Math.min(im.h, cy + r);
  }
  const cv = document.createElement('canvas'); cv.width = Math.round(x1 - x0); cv.height = Math.round(y1 - y0);
  const ctx = cv.getContext('2d'); ctx.drawImage(im.img, x0, y0, x1 - x0, y1 - y0, 0, 0, cv.width, cv.height);
  if (poly && poly.length >= 3) { ctx.beginPath(); poly.forEach((p, i) => i ? ctx.lineTo(p[0] - x0, p[1] - y0) : ctx.moveTo(p[0] - x0, p[1] - y0)); ctx.closePath(); ctx.lineWidth = 3; ctx.strokeStyle = '#ff2d78'; ctx.stroke(); }
  return vuaGioiHan(await canvasBlob(cv, 0.9));
}
function duLieu299() {
  const m = S.m299;
  const du = m.pairs.filter(p => p.a && p.b).length;
  return {
    thua_theo_gcn_299: $('#t299').value || null,
    thua_vn2000_dang_xet: $('#tVN').value || null,
    so_cap_diem_khop: du, kieu_nan: m.T ? m.T.kieu : null,
    sai_so_diem_khop: m.T ? (m.mPerPx ? C.soVN(m.T.rms * m.mPerPx, 2) + ' m' : C.soVN(m.T.rms, 1) + ' điểm ảnh') : null,
    trung_khop_iou: m.kq && m.kq.iou != null ? Math.round(m.kq.iou * 100) + '%' : null,
    phan_299_nam_trong_vn2000: m.kq && m.kq.phu != null ? Math.round(m.kq.phu * 100) + '%' : null,
    lech_trong_tam: m.kq && m.kq.lechPx != null ? (m.mPerPx ? C.soVN(m.kq.lechPx * m.mPerPx, 1) + ' m' : C.soVN(m.kq.lechPx, 0) + ' điểm ảnh') : null,
    dien_tich_299_sau_nan: m.kq && m.kq.dt299 ? C.soVN(m.kq.dt299) + ' m²' : null,
    nhan_dinh_can_bo: m.kl || null, ghi_chu_can_bo: m.note || null,
    nhan_dinh_claude: m.ai ? { ket_luan: m.ai.ket_luan, thua_vn2000_tuong_ung: m.ai.thua_vn2000_tuong_ung, do_tin_cay: m.ai.do_tin_cay, ly_do: m.ai.ly_do, can_xac_minh: m.ai.can_xac_minh } : null
  };
}
const KL299 = { phu_hop: 'Phù hợp — GCN cấp đúng vị trí', lech_nho: 'Lệch nhỏ do sai số bản đồ 299', nghi_sai_vi_tri: 'Nghi GCN cấp không đúng vị trí', khong_du_can_cu: 'Chưa đủ căn cứ' };
async function nhanDinh299() {
  const m = S.m299;
  if (!sample || !lim || !lim.images) { thongBao('ai299', LOI.images_unavailable, 'bad'); return; }
  if (!m.a && !m.b) { thongBao('ai299', 'Chọn ít nhất một ảnh bản đồ.', 'warn'); return; }
  ctl299 = new AbortController();
  $('#btn299').disabled = true; $('#btnStop299').classList.remove('hide');
  $('#ai299').innerHTML = '<div class="msg"><span class="spin"></span> Claude đang soi hai bản đồ…</div>';
  try {
    const imgs = [], mo = [];
    if (m.a) { imgs.push(await catQuanh(m.a, m.poly299)); mo.push(`Ảnh ${imgs.length}: trích đoạn bản đồ 299${m.poly299.length >= 3 ? ' (viền hồng là thửa theo GCN do cán bộ vẽ)' : ''}.`); }
    if (m.b) { imgs.push(await catQuanh(m.b, m.polyVN)); mo.push(`Ảnh ${imgs.length}: bản đồ địa chính VN-2000 khu vực${m.polyVN.length >= 3 ? ' (viền hồng là thửa đang xét do cán bộ vẽ)' : ''}.`); }
    const ch = await anhChong();
    if (ch && imgs.length < ((lim.images.maxCount) || 3)) { imgs.push(await vuaGioiHan(ch)); mo.push(`Ảnh ${imgs.length}: bản đồ 299 đã nắn theo điểm khớp và chồng mờ lên bản đồ VN-2000; viền hồng đậm là thửa theo GCN sau nắn, viền xanh là thửa VN-2000 đang xét.`); }
    const giay = S.pages.filter(p => p.ai && ['gcn', 'so_cap_gcn', 'so_muc_ke', 'so_dia_chinh', 'ban_do_299', 'trich_luc', 'ban_do_vn2000'].includes(p.ai.loai)).map(p => ({ trang: p.label, loai: LOAI[p.ai.loai], nguoi: p.ai.nguoi.map(n => n.ho_ten), thua: p.ai.thua.slice(0, 8), giap_ranh: p.ai.giap_ranh, kich_thuoc: p.ai.kich_thuoc }));
    const prompt = [
      'Bạn là chuyên viên đo đạc địa chính của Chi nhánh Văn phòng đăng ký đất đai. Nhiệm vụ: đánh giá sơ bộ Giấy chứng nhận (lập theo bản đồ 299) có cấp đúng vị trí thửa đất đang sử dụng trên bản đồ địa chính VN-2000 hay không. Trả lời bằng tiếng Việt.',
      ...mo,
      'Thông tin từ hồ sơ: ' + JSON.stringify({ nguoi_su_dung: tt('nguoi_sd'), thua_gcn: { to: tt('to'), thua: tt('thua'), dien_tich: tt('dien_tich'), he: tt('he') }, giay_to: giay }),
      'Kết quả bàn soi: ' + JSON.stringify(duLieu299()),
      'Lưu ý chuyên môn: ' + KB.GHI_CHU_299 + ' Sai số điểm khớp lớn thì kết quả chồng xếp kém tin cậy. Không kết luận chắc chắn khi chưa đủ căn cứ.',
      'Trả lời CHỈ một đối tượng JSON: {"ket_luan":"phu_hop|lech_nho|nghi_sai_vi_tri|khong_du_can_cu","thua_vn2000_tuong_ung":"","do_tin_cay":"cao|trung_binh|thap","ly_do":["..."],"can_xac_minh":["..."]}'
    ].join('\n');
    const kq = await sample.json(prompt, { images: imgs, modelTier: tier('complex'), signal: ctl299.signal });
    if (!kq || !KL299[kq.ket_luan]) throw { code: 'invalid_json' };
    m.ai = { ket_luan: kq.ket_luan, thua_vn2000_tuong_ung: String(kq.thua_vn2000_tuong_ung || ''), do_tin_cay: String(kq.do_tin_cay || ''), ly_do: (kq.ly_do || []).map(String), can_xac_minh: (kq.can_xac_minh || []).map(String) };
    veAI299();
  } catch (e) {
    if (e && e.code === 'cancelled') thongBao('ai299', 'Đã dừng.', 'warn');
    else thongBao('ai299', loiClaude(e), 'bad');
  } finally { $('#btnStop299').classList.add('hide'); capNhatNutAI(); capNhatNav(); ctl299 = null; }
}
function veAI299() {
  const a = S.m299.ai; if (!a) { $('#ai299').innerHTML = ''; return; }
  const kieu = { phu_hop: 'ok', lech_nho: 'ok', nghi_sai_vi_tri: 'bad', khong_du_can_cu: 'warn' }[a.ket_luan];
  const tc = { cao: 'cao', trung_binh: 'trung bình', thap: 'thấp' }[a.do_tin_cay] || a.do_tin_cay;
  $('#ai299').innerHTML = `<div class="msg ${kieu}"><b>Claude nhận định: ${esc(KL299[a.ket_luan])}</b>${a.thua_vn2000_tuong_ung ? ' — thửa VN-2000 tương ứng: ' + esc(a.thua_vn2000_tuong_ung) : ''}${tc ? ` (độ tin cậy ${esc(tc)})` : ''}
    ${a.ly_do.length ? '<ul>' + a.ly_do.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : ''}${a.can_xac_minh.length ? '<b>Cần xác minh:</b><ul>' + a.can_xac_minh.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : ''}
    <span class="small">Đây là nhận định tham khảo. Chọn “Nhận định của bạn” để ghi kết luận vào bản đánh giá.</span></div>`;
}

// ---------------- Số liệu đo ----------------
function doiHe(d, label) {
  if (d.loai !== 'wgs84') return d.pts;
  if (!window.proj4) throw new Error('Thiếu thư viện chuyển đổi tọa độ');
  return d.pts.map(p => { const r = C.wgs84SangVN2000(window.proj4, p.x, p.y, S.meta.ktt); return { ten: p.ten, x: r.x, y: r.y, goc: [p.x, p.y] }; });
}
function tinhSoLieu() {
  thongBao('slMsg', '');
  const d = C.docToaDo($('#slDo').value);
  if (d.pts.length < 3) { thongBao('slMsg', 'Cần ít nhất 3 đỉnh thửa (mỗi dòng: tên điểm, X, Y).', 'warn'); S.sl = null; veSoLieu(); capNhatNav(); return; }
  let pts;
  try { pts = doiHe(d); } catch (e) { thongBao('slMsg', e.message, 'bad'); return; }
  $('#slDoInfo').textContent = `${d.pts.length} đỉnh · ${d.loai === 'wgs84' ? 'WGS84 → VN-2000 (KTT ' + S.meta.ktt + '°)' : d.loai === 'vn2000' ? 'VN-2000' : 'tọa độ phẳng'}${d.canhBao.length ? ' · ' + d.canhBao.join(' ') : ''}`;
  const R = { pts, he: d.loai, canhBao: d.canhBao.slice(), tyLe: S.meta.tyLe };
  R.dt = C.dienTich(pts); R.canh = C.cacCanh(pts); R.chuVi = C.chuVi(pts); R.tuCat = C.tuCat(pts);
  if (R.tuCat) R.canhBao.push('Đa giác tự cắt — thứ tự đỉnh có thể sai.');
  if (d.loai === 'wgs84') R.canhBao.push('Tọa độ WGS84 chuyển sang VN-2000 bằng 7 tham số (EPSG:6960), chỉ để tham khảo; số liệu RTK nên xuất trực tiếp ở hệ VN-2000.');
  const dm = C.docToaDo($('#slMap').value);
  if (dm.pts.length >= 3) {
    try { R.map = doiHe(dm); } catch (e) { R.map = null; }
    $('#slMapInfo').textContent = `${dm.pts.length} đỉnh${dm.canhBao.length ? ' · ' + dm.canhBao.join(' ') : ''}`;
    if (R.map) { R.dtMap = C.dienTich(R.map); if (!$('#slBd').value) $('#slBd').value = C.soVN(R.dtMap, 1); }
  } else { R.map = null; $('#slMapInfo').textContent = ''; }
  const dtBd = C.soHoa($('#slBd').value); R.dtBd = R.dtMap != null ? R.dtMap : dtBd;
  R.dtGcn = C.soHoa($('#slGcn').value);
  R.hanSai = C.hanSaiDienTich(R.dt, R.tyLe);
  if (R.dtBd != null) { R.chenhBd = R.dt - R.dtBd; R.vuotBd = Math.abs(R.chenhBd) > R.hanSai; }
  if (R.dtGcn != null) { R.chenhGcn = R.dt - R.dtGcn; R.tlGcn = R.dtGcn ? R.chenhGcn / R.dtGcn * 100 : null; }
  const nn = $('#slNN').checked;
  R.canh.forEach(c => { c.hanSai = C.hanSaiCanh(c.dai, R.tyLe, nn); });
  if (R.map && R.map.length === pts.length) {
    const cm = C.cacCanh(R.map);
    R.canh.forEach((c, i) => { c.daiMap = cm[i].dai; c.lech = (c.dai - cm[i].dai) * 100; c.vuot = Math.abs(c.lech) > c.hanSai; });
    R.dinhLech = pts.map((p, i) => ({ ten: p.ten, lech: Math.hypot(p.x - R.map[i].x, p.y - R.map[i].y) * 100 }));
    R.canhVuot = R.canh.filter(c => c.vuot).length;
  } else if (R.map) R.canhBao.push('Số đỉnh đo và đỉnh trên bản đồ khác nhau nên không so từng cạnh.');
  R.ranh = $('#slRanh').value; R.tranhChap = $('#slTc').value;
  R.huong = huongDienTich(R);
  S.sl = R;
  veSoLieu(); capNhatNav();
}
function huongDienTich(R) {
  const ds = [];
  if (R.dtBd != null) {
    if (R.vuotBd) ds.push({ nd: `Diện tích đo đạc chênh ${C.soVN(R.chenhBd, 2)} m² so với bản đồ địa chính, vượt giới hạn sai ${C.soVN(R.hanSai, 2)} m² (tỷ lệ 1:${R.tyLe}) — phải chỉnh lý thửa đất, lập Phiếu đo đạc chỉnh lý.`, cc: ['TT26-8', 'TT26-17', 'TT26-PL17'], muc: 'trung_binh' });
    else ds.push({ nd: `Diện tích đo đạc chênh ${C.soVN(R.chenhBd, 2)} m² so với bản đồ địa chính, trong giới hạn sai ${C.soVN(R.hanSai, 2)} m² — có thể sử dụng số liệu bản đồ địa chính hiện có.`, cc: ['TT26-8'], muc: 'thap' });
  }
  if (R.canhVuot) ds.push({ nd: `${R.canhVuot} cạnh lệch quá sai số tương hỗ cho phép so với bản đồ (Phụ lục 03).`, cc: ['TT26-8', 'TT26-17'], muc: 'trung_binh' });
  if (R.dtGcn != null && Math.abs(R.chenhGcn) >= 0.05) {
    const tang = R.chenhGcn > 0;
    const goc = `Diện tích đo đạc ${tang ? 'lớn' : 'nhỏ'} hơn Giấy chứng nhận ${C.soVN(Math.abs(R.chenhGcn), 1)} m²${R.tlGcn != null ? ` (${C.soVN(R.tlGcn, 1)}%)` : ''}.`;
    if (R.tranhChap === 'co') ds.push({ nd: goc + ' Có tranh chấp với người sử dụng đất liền kề — chưa xác định được diện tích; hướng dẫn hòa giải, giải quyết tranh chấp trước.', cc: ['LDD-235', 'LDD-135-6'], muc: 'cao' });
    else if (R.ranh === 'khong' && R.tranhChap === 'khong') ds.push({ nd: goc + ' Ranh giới không thay đổi, không tranh chấp: khi cấp hoặc cấp đổi Giấy chứng nhận, diện tích xác định theo số liệu đo đạc thực tế.', cc: ['LDD-135-6', 'ND101-38'], muc: 'thap' });
    else if (R.ranh === 'co' && tang) ds.push({ nd: goc + ' Ranh giới thay đổi so với thời điểm có giấy tờ: phần diện tích nhiều hơn được xem xét cấp Giấy chứng nhận theo quy định — cần làm rõ nguồn gốc, thời điểm sử dụng phần tăng thêm.', cc: ['LDD-135-6', 'ND101-30', 'LDD-133'], muc: 'trung_binh' });
    else if (R.ranh === 'co') ds.push({ nd: goc + ' Ranh giới thay đổi so với giấy tờ: làm rõ nguyên nhân giảm (chuyển nhượng một phần, thu hồi, lấn chiếm, sai số đo trước đây) trước khi đăng ký biến động.', cc: ['LDD-133', 'LDD-135-6'], muc: 'trung_binh' });
    else ds.push({ nd: goc + ' Cần xác định ranh giới có thay đổi so với giấy tờ hay không và có tranh chấp với người liền kề hay không để áp dụng khoản 6 Điều 135 Luật Đất đai.', cc: ['LDD-135-6'], muc: 'trung_binh' });
  }
  return ds;
}
function veSoLieu() {
  const R = S.sl;
  const tbl = $('#slTables'), stat = $('#slStats');
  $('#slOut').classList.toggle('hide', !R);
  if (!R) { tbl.innerHTML = ''; stat.innerHTML = ''; $('#slSvg').innerHTML = ''; return; }
  if (R.canhBao.length) thongBao('slMsg', R.canhBao.join(' '), 'warn');
  const coMap = R.map && R.map.length === R.pts.length;
  tbl.innerHTML = `<table class="stack"><thead><tr><th>Đỉnh</th><th class="n">X (m)</th><th class="n">Y (m)</th>${coMap ? '<th class="n">Lệch so bản đồ (cm)</th>' : ''}</tr></thead><tbody>${R.pts.map((p, i) => `<tr><td>${esc(p.ten)}</td><td class="n">${C.soVN(p.x, 3)}</td><td class="n">${C.soVN(p.y, 3)}</td>${coMap ? `<td class="n">${C.soVN(R.dinhLech[i].lech, 1)}</td>` : ''}</tr>`).join('')}</tbody></table>
  <table class="stack" style="margin-top:12px"><thead><tr><th>Cạnh</th><th class="n">Chiều dài (m)</th>${coMap ? '<th class="n">Trên bản đồ (m)</th><th class="n">Lệch (cm)</th>' : ''}<th class="n">Hạn sai PL03 (cm)</th>${coMap ? '<th>Đánh giá</th>' : ''}</tr></thead><tbody>${R.canh.map(c => `<tr><td>${esc(c.tu)}–${esc(c.den)}</td><td class="n">${C.soVN(c.dai, 2)}</td>${coMap ? `<td class="n">${C.soVN(c.daiMap, 2)}</td><td class="n">${C.soVN(c.lech, 1)}</td>` : ''}<td class="n">${C.soVN(c.hanSai, 1)}</td>${coMap ? `<td>${c.vuot ? '<span class="badge b-bad">Vượt</span>' : '<span class="badge b-ok">Đạt</span>'}</td>` : ''}</tr>`).join('')}</tbody></table>`;
  const st = [[C.soVN(R.dt, 1) + ' m²', 'diện tích đo đạc'], [C.soVN(R.chuVi, 2) + ' m', 'chu vi'], [C.soVN(R.hanSai, 2) + ' m²', `giới hạn sai diện tích PL04 (1:${R.tyLe})`]];
  if (R.dtBd != null) st.push([(R.chenhBd > 0 ? '+' : '') + C.soVN(R.chenhBd, 2) + ' m²', R.vuotBd ? 'so bản đồ — VƯỢT hạn sai' : 'so bản đồ — trong hạn sai']);
  if (R.dtGcn != null) st.push([(R.chenhGcn > 0 ? '+' : '') + C.soVN(R.chenhGcn, 1) + ' m²', 'so Giấy chứng nhận']);
  stat.innerHTML = st.map(s => `<div><b>${esc(s[0])}</b><span>${esc(s[1])}</span></div>`).join('') ;
  if (R.huong.length) $('#slMsg').insertAdjacentHTML('beforeend', R.huong.map(h => `<div class="msg ${h.muc === 'cao' ? 'bad' : h.muc === 'trung_binh' ? 'warn' : 'ok'}">${esc(h.nd)} <span class="small">(${esc(h.cc.map(nhanCanCu).join('; '))})</span></div>`).join(''));
  veSoDo();
}
function veSoDo() {
  const svg = $('#slSvg'), R = S.sl;
  if (!R) { svg.innerHTML = ''; return; }
  const W = svg.clientWidth || 400, H = svg.clientHeight || 320;
  const all = R.pts.concat(R.map || []);
  const minX = Math.min(...all.map(p => p.x)), maxX = Math.max(...all.map(p => p.x)), minY = Math.min(...all.map(p => p.y)), maxY = Math.max(...all.map(p => p.y));
  const pad = W < 420 ? 34 : 48;
  const k = Math.min((W - 2 * pad) / Math.max(maxY - minY, 0.01), (H - 2 * pad) / Math.max(maxX - minX, 0.01));
  const ox = (W - (maxY - minY) * k) / 2, oy = (H - (maxX - minX) * k) / 2;
  const sp = p => [ox + (p.y - minY) * k, oy + (maxX - p.x) * k];
  const poly = ps => ps.map(sp).map(q => q.map(v => v.toFixed(1)).join(',')).join(' ');
  const cx = R.pts.reduce((s, p) => s + sp(p)[0], 0) / R.pts.length, cy = R.pts.reduce((s, p) => s + sp(p)[1], 0) / R.pts.length;
  let out = '';
  if (R.map) out += `<polygon points="${poly(R.map)}" fill="none" stroke="#ff5c8a" stroke-width="2" stroke-dasharray="6 4"/>`;
  out += `<polygon points="${poly(R.pts)}" fill="rgba(143,211,255,.12)" stroke="#8fd3ff" stroke-width="2.5"/>`;
  if (W >= 360) R.canh.forEach((c, i) => {
    const a = sp(R.pts[i]), b = sp(R.pts[(i + 1) % R.pts.length]);
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; const dx = mx - cx, dy = my - cy; const dd = Math.hypot(dx, dy) || 1;
    out += `<text x="${(mx + dx / dd * 14).toFixed(1)}" y="${(my + dy / dd * 14).toFixed(1)}" fill="#c7dcef" font-size="12" text-anchor="middle" dominant-baseline="middle">${esc(C.soVN(c.dai, 2))}</text>`;
  });
  R.pts.forEach(p => { const q = sp(p); const dx = q[0] - cx, dy = q[1] - cy; const dd = Math.hypot(dx, dy) || 1; out += `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="3.5" fill="#fff"/><text x="${(q[0] + dx / dd * 13).toFixed(1)}" y="${(q[1] + dy / dd * 13).toFixed(1)}" fill="#fff" font-size="13" font-weight="600" text-anchor="middle" dominant-baseline="middle">${esc(p.ten)}</text>`; });
  out += `<text x="${(W - 14)}" y="22" fill="#8fb1cf" font-size="12" text-anchor="end">↑ Bắc</text>`;
  out += `<text x="${cx.toFixed(1)}" y="${cy.toFixed(1)}" fill="#fff" font-size="${W < 420 ? 13 : 15}" text-anchor="middle" dominant-baseline="middle">${esc(C.soVN(R.dt, 1))} m²</text>`;
  if (R.map) out += `<text x="14" y="${H - 12}" fill="#ff8fb0" font-size="12">- - thửa trên bản đồ</text>`;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = out;
}
const roSoDo = new ResizeObserver(() => { if (S.sl) veSoDo(); });
roSoDo.observe($('#slFig'));

// ---------------- Tách thửa ----------------
function goiYTachThua() {
  if (S.tt.length) return;
  const bv = trangLoai('ban_ve_02dk');
  const rows = bv.flatMap(p => p.ai.thua.filter(t => t.dien_tich).map(t => ({ ten: t.thua ? 'Thửa ' + t.thua : 'Thửa', nhom: /lúa|luc|cây|chn|cln|lua|nts|nông/i.test(t.loai_dat) ? 'NN' : 'O', s: t.dien_tich, rong: '', sau: '' })));
  if (rows.length > 1) { S.tt = rows.slice(0, 10); veTachThua(); }
}
function veTachThua() {
  const tb = $('#ttTable tbody');
  if (!S.tt.length) { tb.innerHTML = '<tr><td colspan="7" class="mute">Chưa có thửa dự kiến. Bấm “Thêm thửa”.</td></tr>'; capNhatNav(); return; }
  tb.innerHTML = S.tt.map((r, i) => {
    const kq = C.kiemTraTachThua(r, S.meta.khu); r.kq = kq;
    const badge = kq.dat === true ? '<span class="badge b-ok">Đạt</span>' : kq.dat === false ? '<span class="badge b-bad">Không đạt</span>' : '<span class="badge b-mute">Thiếu số liệu</span>';
    return `<tr data-i="${i}"><td><input type="text" data-f="ten" value="${esc(r.ten)}"></td>
      <td><select data-f="nhom">${KB.TACH_THUA.nhom.map(g => `<option value="${g.ma}"${g.ma === r.nhom ? ' selected' : ''}>${esc(g.ten)}</option>`).join('')}</select></td>
      <td class="n"><input type="text" inputmode="decimal" data-f="s" value="${esc(r.s)}"></td>
      <td class="n"><input type="text" inputmode="decimal" data-f="rong" value="${esc(r.rong)}"></td>
      <td class="n"><input type="text" inputmode="decimal" data-f="sau" value="${esc(r.sau)}"></td>
      <td>${badge}<div class="small mute">${esc(kq.loi.join('; '))}</div></td><td><button class="btn sm ghost" data-del="${i}" aria-label="Xóa dòng">Xóa</button></td></tr>`;
  }).join('');
  $$('#ttTable [data-f]').forEach(inp => inp.addEventListener('change', () => { const i = +inp.closest('tr').dataset.i; S.tt[i][inp.dataset.f] = inp.value; veTachThua(); }));
  $$('#ttTable [data-del]').forEach(b => b.addEventListener('click', () => { S.tt.splice(+b.dataset.del, 1); veTachThua(); }));
  capNhatNav();
}

// ---------------- Đánh giá sơ bộ ----------------
function tomTatDuLieu() {
  const ds = danhMuc();
  const R = S.sl;
  return {
    ngay_danh_gia: nowVN(), dia_ban: [S.meta.xa, 'tỉnh Phú Thọ'].filter(Boolean).join(', '), khu_vuc: S.meta.khu === 'do_thi' ? 'phường (đô thị)' : 'xã (nông thôn)',
    thu_tuc: THU_TUC[thuTucHienTai()].ten, ty_le_ban_do: '1:' + S.meta.tyLe, kinh_tuyen_truc: S.meta.ktt,
    thong_tin_chinh: Object.fromEntries(TRUONG.map(([k, ten]) => [ten, tt(k)]).filter(x => x[1])),
    so_trang: S.pages.length, so_trang_da_doc: S.pages.filter(p => p.ai).length,
    cac_trang: S.pages.filter(p => p.ai).map(p => ({ trang: p.label, loai: LOAI[p.ai.loai], ngay: p.ai.ngay_lap || undefined, dau: p.ai.co_dau, chu_ky: p.ai.co_chu_ky, luu_y: p.ai.bat_thuong.length ? p.ai.bat_thuong : undefined, anh: p.ai.chat_luong || undefined })),
    thanh_phan: ds.map(it => ({ ten: it.ten, bat_buoc: it.bat_buoc, tinh_trang: TINH_TRANG[it.tinh_trang], trang: it.trang.join(', ') || undefined })),
    doi_chieu_giay_to: (S.doiChieu || []).map(k => ({ muc: k.muc, noi_dung: k.nd, trang: k.nguon })),
    doi_chieu_299: duLieu299(),
    so_lieu_do: R ? { dien_tich_do: C.soVN(R.dt, 1), dien_tich_ban_do: R.dtBd != null ? C.soVN(R.dtBd, 1) : null, chenh_so_ban_do: R.chenhBd != null ? C.soVN(R.chenhBd, 2) : null, gioi_han_sai_PL04: C.soVN(R.hanSai, 2), vuot_han_sai: R.vuotBd == null ? null : R.vuotBd, so_canh_vuot_PL03: R.canhVuot || 0, dien_tich_gcn: R.dtGcn != null ? C.soVN(R.dtGcn, 1) : null, chenh_so_gcn: R.chenhGcn != null ? C.soVN(R.chenhGcn, 1) : null, ranh_gioi_thay_doi: R.ranh || 'chưa rõ', tranh_chap: R.tranhChap || 'chưa rõ', nhan_xet_cua_cong_cu: R.huong.map(h => h.nd) } : null,
    tach_thua: S.tt.length ? S.tt.map(r => ({ thua: r.ten, loai_dat: (KB.TACH_THUA.nhom.find(g => g.ma === r.nhom) || {}).ten, dien_tich: r.s, canh_giap_duong: r.rong, chieu_sau: r.sau, ket_qua: r.kq ? (r.kq.dat === true ? 'đạt' : r.kq.dat === false ? 'không đạt: ' + r.kq.loi.join('; ') : 'thiếu số liệu') : '' })) : null,
    ghi_chu_can_bo: $('#dgNote').value || null
  };
}
function vanBanCanCu() {
  return Object.entries(KB.CAN_CU).map(([id, c]) => `[${id}] ${c.vb}${c.dk ? ', ' + c.dk : ''}: ${c.nd}`).join('\n');
}
function chuanDanhGia(o) {
  if (!o || typeof o !== 'object' || !KB.PHAN_LOAI[o.phan_loai]) return null;
  const cc = v => (Array.isArray(v) ? v : v ? [v] : []).map(String).filter(id => KB.CAN_CU[id]);
  const mucs = ['cao', 'trung_binh', 'thap'];
  const mang = v => Array.isArray(v) ? v : [];
  o = Object.assign({}, o, { phat_hien: mang(o.phat_hien), de_xuat: mang(o.de_xuat), bo_sung: mang(o.bo_sung), can_kiem_tra: mang(o.can_kiem_tra) });
  return {
    phan_loai: o.phan_loai, muc_rui_ro: mucs.includes(o.muc_rui_ro) ? o.muc_rui_ro : 'trung_binh', tinh_chat: String(o.tinh_chat || ''),
    phat_hien: (o.phat_hien || []).filter(x => x && x.noi_dung).map(x => ({ noi_dung: String(x.noi_dung), nguon: String(x.nguon || ''), muc_do: mucs.includes(x.muc_do) ? x.muc_do : 'trung_binh', can_cu: cc(x.can_cu) })),
    de_xuat: (o.de_xuat || []).filter(x => x && (x.buoc || x.chi_tiet)).map(x => ({ buoc: String(x.buoc || ''), chi_tiet: String(x.chi_tiet || ''), can_cu: cc(x.can_cu) })),
    bo_sung: (o.bo_sung || []).map(String).filter(Boolean), can_kiem_tra: (o.can_kiem_tra || []).map(String).filter(Boolean), nguon: 'claude'
  };
}
async function lapDanhGia(dungClaude) {
  thongBao('dgMsg', '');
  if (!S.sl && ($('#slDo').value.trim())) tinhSoLieu();
  const dl0 = tomTatDuLieu();
  if (!dungClaude || !sample) {
    S.danhGia = danhGiaQuyTac(dl0);
    if (dungClaude && !sample) thongBao('dgMsg', 'Claude không khả dụng ở đây — đã lập bản đánh giá theo quy tắc của công cụ.', 'warn');
    veBanDanhGia(); return;
  }
  ctlAssess = new AbortController();
  $('#btnAssess').disabled = true; $('#btnStopAssess').classList.remove('hide');
  thongBao('dgMsg', 'Claude đang lập bản đánh giá (có thể mất 1–2 phút)…');
  const prompt = [
    'Bạn là chuyên viên nghiệp vụ của Chi nhánh Văn phòng đăng ký đất đai tỉnh Phú Thọ, lập BẢN ĐÁNH GIÁ SƠ BỘ tính chất hồ sơ để cán bộ tham khảo, quyết định hướng xử lý. Đây không phải văn bản hành chính. Trả lời bằng tiếng Việt, văn phong hành chính, ngắn gọn.',
    `Ngày đánh giá: ${nowVN()}. Căn cứ cập nhật đến ${KB.CAP_NHAT}.`,
    'CĂN CỨ ĐƯỢC PHÉP VIỆN DẪN — chỉ ghi các mã trong ngoặc vuông vào trường "can_cu"; không viện dẫn văn bản, điều khoản nào khác:',
    vanBanCanCu(),
    'LƯU Ý CHUNG: ' + KB.LUU_Y_CHUNG.join(' ') + ' Ghi chú kỹ thuật: ' + KB.GHI_CHU_299,
    'DỮ LIỆU HỒ SƠ (công cụ và cán bộ đã kiểm tra; thông tin đọc từ ảnh scan có thể sai):',
    JSON.stringify(dl0),
    'YÊU CẦU:',
    '1. Chọn "phan_loai" chính: du_dieu_kien (đủ điều kiện xử lý tiếp), bo_sung (cần bổ sung, hoàn thiện), xac_minh (cần xác minh vị trí, diện tích, ranh giới, nguồn gốc), nghi_sai_vi_tri (dấu hiệu GCN cấp không đúng vị trí), tranh_chap (dấu hiệu tranh chấp, chồng lấn), khong_du_dk (chưa đủ điều kiện theo quy định).',
    '2. "tinh_chat": 2–4 câu nêu bản chất hồ sơ và vấn đề chính.',
    '3. "phat_hien": các phát hiện quan trọng, mỗi mục có nguồn (trang hoặc bước kiểm tra), mức độ và mã căn cứ.',
    '4. "de_xuat": các bước xử lý tiếp theo theo thứ tự thực hiện, phù hợp thẩm quyền của Chi nhánh Văn phòng đăng ký đất đai, gắn mã căn cứ.',
    '5. "bo_sung": giấy tờ cần yêu cầu bổ sung (nếu có). "can_kiem_tra": điểm cán bộ cần tự kiểm tra lại (thông tin đọc chưa chắc, cần đối chiếu bản gốc, cần xác minh thực địa).',
    '6. Chỉ dựa trên dữ liệu đã cho; không bịa số liệu, tên người, số hiệu; thiếu dữ liệu thì nói rõ là chưa đủ căn cứ. Không kết luận thay cơ quan có thẩm quyền.',
    'Trả lời CHỈ một đối tượng JSON: {"phan_loai":"","muc_rui_ro":"thap|trung_binh|cao","tinh_chat":"","phat_hien":[{"noi_dung":"","nguon":"","muc_do":"cao|trung_binh|thap","can_cu":[""]}],"de_xuat":[{"buoc":"","chi_tiet":"","can_cu":[""]}],"bo_sung":[""],"can_kiem_tra":[""]}'
  ].join('\n');
  try {
    const kq = await sample.json(prompt, { modelTier: tier('complex'), signal: ctlAssess.signal });
    const r = chuanDanhGia(kq);
    if (!r) throw { code: 'invalid_json' };
    S.danhGia = r; thongBao('dgMsg', 'Đã lập bản đánh giá. Đọc lại, sửa trong file Word nếu cần trước khi dùng.', 'ok');
    veBanDanhGia();
  } catch (e) {
    if (e && e.code === 'cancelled') thongBao('dgMsg', 'Đã dừng.', 'warn');
    else { thongBao('dgMsg', loiClaude(e) + ' Có thể bấm “Lập nhanh không dùng Claude”.', 'bad'); }
  } finally { $('#btnStopAssess').classList.add('hide'); capNhatNutAI(); ctlAssess = null; }
}
function danhGiaQuyTac(d) {
  const pl = new Set(); const phat = [], dx = [], bs = [], ck = [];
  const ds = danhMuc();
  const thieu = ds.filter(i => i.bat_buoc && i.tinh_trang === 'thieu');
  thieu.forEach(i => { bs.push(i.ten); phat.push({ noi_dung: 'Thiếu thành phần bắt buộc: ' + i.ten + '.', nguon: 'Kiểm tra thành phần', muc_do: 'cao', can_cu: [i.can_cu || THU_TUC[thuTucHienTai()].can_cu[0]].filter(Boolean) }); });
  if (thieu.length) { pl.add('bo_sung'); dx.push({ buoc: 'Hướng dẫn bổ sung, hoàn thiện hồ sơ', chi_tiet: 'Ra phiếu yêu cầu bổ sung các thành phần còn thiếu trước khi chuyển đo đạc, giải quyết.', can_cu: THU_TUC[thuTucHienTai()].can_cu.slice(0, 1).concat(['NQ667']) }); }
  if (ds.some(i => i.bat_buoc && i.tinh_trang === 'chua_ro')) ck.push('Còn thành phần bắt buộc ở tình trạng “chưa rõ” — kiểm tra bản giấy.');
  (S.doiChieu || []).filter(k => k.muc !== 'thap').forEach(k => phat.push({ noi_dung: k.nd, nguon: k.nguon, muc_do: k.muc, can_cu: [] }));
  if ((S.doiChieu || []).some(k => k.muc === 'cao')) pl.add('xac_minh');
  const kl = S.m299.kl || (S.m299.ai && S.m299.ai.ket_luan);
  if (kl === 'nghi_sai_vi_tri') {
    pl.add('nghi_sai_vi_tri');
    phat.push({ noi_dung: 'Đối chiếu bản đồ 299 với VN-2000 cho thấy Giấy chứng nhận có thể cấp không đúng vị trí thửa đất đang sử dụng.' + (S.m299.note ? ' Ghi chú: ' + S.m299.note : ''), nguon: 'Đối chiếu 299 – VN-2000', muc_do: 'cao', can_cu: ['CT299', 'LDD-135-6'] });
    dx.push({ buoc: 'Kiểm tra thực địa, đối chiếu hồ sơ gốc', chi_tiet: 'Kiểm tra hiện trạng; đối chiếu hồ sơ cấp GCN gốc, sổ cấp GCN, sổ mục kê, bản đồ 299 để xác định đúng vị trí thửa đất.', can_cu: ['ND101-38', 'CT299'] });
    dx.push({ buoc: 'Rà soát, cấp đổi Giấy chứng nhận khi vị trí không chính xác', chi_tiet: 'Nếu xác định GCN đã cấp có vị trí không chính xác và không ảnh hưởng quyền của người khác: hướng dẫn người sử dụng đất thực hiện cấp đổi.', can_cu: ['LDD-135-6', 'ND101-38'] });
    dx.push({ buoc: 'Báo cáo khi có dấu hiệu cấp trùng, chồng lấn hoặc cấp không đúng quy định', chi_tiet: 'Trường hợp vị trí cấp GCN trùng thửa của người khác hoặc cấp không đúng quy định: báo cáo cấp có thẩm quyền xem xét theo Điều 152 Luật Đất đai.', can_cu: ['LDD-152', 'ND151'] });
  } else if (kl === 'khong_du_can_cu') { pl.add('xac_minh'); ck.push('Chưa đủ căn cứ xác định vị trí cấp GCN theo bản đồ 299 — bổ sung sổ mục kê, sổ cấp GCN, hồ sơ cấp GCN gốc; chọn thêm điểm khớp.'); }
  else if (kl === 'phu_hop' || kl === 'lech_nho') phat.push({ noi_dung: 'Vị trí thửa theo Giấy chứng nhận (bản đồ 299) phù hợp với thửa đang sử dụng trên bản đồ VN-2000' + (kl === 'lech_nho' ? ', sai lệch nhỏ do sai số bản đồ 299.' : '.'), nguon: 'Đối chiếu 299 – VN-2000', muc_do: 'thap', can_cu: ['CT299'] });
  const R = S.sl;
  if (R) {
    R.huong.forEach(h => { phat.push({ noi_dung: h.nd, nguon: 'Số liệu đo', muc_do: h.muc, can_cu: h.cc }); });
    if (R.tranhChap === 'co') { pl.add('tranh_chap'); dx.push({ buoc: 'Tạm dừng, hướng dẫn hòa giải tranh chấp', chi_tiet: 'Lập biên bản hiện trạng; hướng dẫn các bên hòa giải tại UBND cấp xã trước khi giải quyết tiếp.', can_cu: ['LDD-235'] }); }
    if (R.vuotBd) dx.push({ buoc: 'Chỉnh lý bản đồ địa chính', chi_tiet: 'Chỉnh lý thửa đất theo số liệu đo; lập Phiếu đo đạc chỉnh lý thửa đất (Phụ lục 17), lấy xác nhận của người sử dụng đất và Chi nhánh.', can_cu: ['TT26-17', 'TT26-PL17'] });
    if (R.dtGcn != null && Math.abs(R.chenhGcn) >= 0.05) { if (R.ranh !== 'khong' || R.tranhChap !== 'khong') { pl.add('xac_minh'); ck.push('Xác định ranh giới có thay đổi so với giấy tờ không, có tranh chấp với người liền kề không (khoản 6 Điều 135 Luật Đất đai).'); } }
  } else ck.push('Chưa có số liệu đo — các nhận xét về diện tích, hạn sai chưa đánh giá.');
  const hong = S.tt.filter(r => r.kq && r.kq.dat === false);
  if (hong.length) { pl.add('khong_du_dk'); hong.forEach(r => phat.push({ noi_dung: `${r.ten}: không đạt điều kiện tách thửa — ${r.kq.loi.join('; ')}.`, nguon: 'Điều kiện tách thửa', muc_do: 'cao', can_cu: ['PT116-11', 'LDD-220'] })); dx.push({ buoc: 'Thông báo chưa đủ điều kiện tách thửa', chi_tiet: 'Hướng dẫn điều chỉnh phương án tách (diện tích, kích thước, lối đi) cho phù hợp quy định hoặc xem xét trường hợp ngoại lệ.', can_cu: ['PT116-11', 'LDD-220', 'NQ254-11-3'] }); }
  if (thuTucHienTai() === 'tach_hop' && !hong.length && S.tt.length) dx.push({ buoc: 'Xác nhận đủ điều kiện tách, hợp thửa', chi_tiet: 'Khi hồ sơ đủ thành phần và đạt điều kiện: xác nhận vào Đơn Mẫu 01/ĐK và Bản vẽ Mẫu 02/ĐK theo quy định.', can_cu: ['ND101-7'] });
  if (!dx.length) dx.push({ buoc: 'Chuyển bước đo đạc, giải quyết theo thủ tục', chi_tiet: 'Tiến hành đo đạc, xác định ranh giới tại thực địa (lập Bản mô tả ranh giới, mốc giới), xử lý số liệu, chỉnh lý bản đồ và xuất phiếu, trích lục theo quy định.', can_cu: ['TT26-13', 'TT26-17', 'TT26-PL19'] });
  ck.push('Đối chiếu bản gốc các giấy tờ; thông tin đọc từ ảnh scan, nhất là chữ viết tay trên sổ cũ, có thể sai.');
  const thuTu = ['tranh_chap', 'nghi_sai_vi_tri', 'khong_du_dk', 'bo_sung', 'xac_minh'];
  const chinh = thuTu.find(x => pl.has(x)) || 'du_dieu_kien';
  const rui = ['tranh_chap', 'nghi_sai_vi_tri', 'khong_du_dk'].includes(chinh) ? 'cao' : chinh === 'du_dieu_kien' ? 'thap' : 'trung_binh';
  const tc = `Hồ sơ ${d.thu_tuc.toLowerCase()}${tt('nguoi_sd') ? ' của ' + tt('nguoi_sd') : ''}${tt('thua') ? `, thửa ${tt('thua')}${tt('to') ? ' tờ ' + tt('to') : ''}` : ''}. Kết quả kiểm tra: ${KB.PHAN_LOAI[chinh].ten.toLowerCase()}${pl.size > 1 ? '; ngoài ra ' + [...pl].filter(x => x !== chinh).map(x => KB.PHAN_LOAI[x].ten.toLowerCase()).join('; ') : ''}.`;
  return { phan_loai: chinh, muc_rui_ro: rui, tinh_chat: tc, phat_hien: phat, de_xuat: dx, bo_sung: bs, can_kiem_tra: ck, nguon: 'quy_tac' };
}
function lapKhoi() {
  const r = S.danhGia, d = tomTatDuLieu();
  const K = [];
  K.push({ t: 'title', text: 'BẢN ĐÁNH GIÁ SƠ BỘ HỒ SƠ ĐO ĐẠC' });
  K.push({ t: 'sub', text: `(Tài liệu tham khảo nội bộ — lập ngày ${d.ngay_danh_gia} bằng công cụ hỗ trợ${r.nguon === 'claude' ? ' có sử dụng Claude' : ''}; căn cứ cập nhật đến ${KB.CAP_NHAT})` });
  K.push({ t: 'h', text: 'I. THÔNG TIN HỒ SƠ' });
  const kv = [['Thủ tục', d.thu_tuc], ['Địa bàn', d.dia_ban], ['Người sử dụng đất', tt('nguoi_sd')], ['Người đề nghị', tt('nguoi_dn')], ['Nội dung đề nghị', tt('de_nghi')],
    ['Thửa đất theo GCN', [tt('thua') && 'thửa ' + tt('thua'), tt('to') && 'tờ ' + tt('to'), tt('he') && '(bản đồ ' + tt('he') + ')', tt('dien_tich') && tt('dien_tich'), tt('loai_dat')].filter(Boolean).join(', ')],
    ['Thửa trên bản đồ VN-2000', [tt('thua_vn') && 'thửa ' + tt('thua_vn'), tt('to_vn') && 'tờ ' + tt('to_vn'), tt('dt_vn')].filter(Boolean).join(', ')],
    ['Địa chỉ thửa đất', tt('dia_chi')], ['Giấy chứng nhận', [tt('gcn_so') && 'số ' + tt('gcn_so'), tt('gcn_vs') && 'vào sổ ' + tt('gcn_vs'), tt('gcn_ngay') && 'ngày ' + tt('gcn_ngay'), tt('gcn_cq')].filter(Boolean).join('; ')],
    ['Hồ sơ scan', `${d.so_trang} trang (đã đọc ${d.so_trang_da_doc})`]].filter(x => x[1]);
  K.push({ t: 'kv', rows: kv });
  const pl = KB.PHAN_LOAI[r.phan_loai];
  K.push({ t: 'h', text: 'II. TÍNH CHẤT HỒ SƠ' });
  K.push({ t: 'p', runs: [{ text: 'Phân loại: ', b: true }, { text: pl.ten, b: true, pill: pl.mau }, { text: '. ' }, { text: 'Mức rủi ro: ', b: true }, { text: { cao: 'cao', trung_binh: 'trung bình', thap: 'thấp' }[r.muc_rui_ro] + '.' }] });
  if (r.tinh_chat) K.push({ t: 'p', text: r.tinh_chat });
  K.push({ t: 'h', text: 'III. KẾT QUẢ KIỂM TRA THÀNH PHẦN HỒ SƠ' });
  K.push({ t: 'table', head: ['Thành phần', 'Yêu cầu', 'Tình trạng', 'Trang'], rows: danhMuc().map(i => [i.ten, i.bat_buoc ? 'Bắt buộc' : 'Nếu có', TINH_TRANG[i.tinh_trang], i.trang.join(', ') || '—']), widths: [0.52, 0.14, 0.16, 0.18] });
  const dc = S.doiChieu || [];
  K.push({ t: 'h', text: 'IV. ĐỐI CHIẾU THÔNG TIN GIỮA CÁC GIẤY TỜ' });
  if (dc.length) dc.forEach(k => K.push({ t: 'li', text: `${k.nd}${k.nguon ? ' (' + k.nguon + ')' : ''}` })); else K.push({ t: 'p', text: 'Chưa phát hiện điểm không thống nhất trong các giấy tờ đã đọc.' });
  const m = duLieu299();
  K.push({ t: 'h', text: 'V. ĐỐI CHIẾU BẢN ĐỒ 299 – VN-2000' });
  const r299 = [['Thửa theo GCN/sổ 299', m.thua_theo_gcn_299], ['Thửa VN-2000 đang xét', m.thua_vn2000_dang_xet], ['Điểm khớp, kiểu nắn', m.so_cap_diem_khop ? `${m.so_cap_diem_khop} cặp, ${m.kieu_nan || '—'}, sai số ${m.sai_so_diem_khop || '—'}` : ''], ['Trùng khớp hai thửa', m.trung_khop_iou ? `${m.trung_khop_iou} (phần thửa 299 nằm trong thửa VN-2000: ${m.phan_299_nam_trong_vn2000}); lệch trọng tâm ${m.lech_trong_tam}` : ''], ['Diện tích thửa 299 sau nắn', m.dien_tich_299_sau_nan], ['Nhận định của cán bộ', m.nhan_dinh_can_bo ? KL299[m.nhan_dinh_can_bo] + (m.ghi_chu_can_bo ? ' — ' + m.ghi_chu_can_bo : '') : ''], ['Nhận định của Claude (tham khảo)', S.m299.ai ? KL299[S.m299.ai.ket_luan] + (S.m299.ai.thua_vn2000_tuong_ung ? ' — thửa tương ứng ' + S.m299.ai.thua_vn2000_tuong_ung : '') : '']].filter(x => x[1]);
  if (r299.length) K.push({ t: 'kv', rows: r299 }); else K.push({ t: 'p', text: 'Chưa thực hiện đối chiếu.' });
  if (S.m299.ai && S.m299.ai.ly_do.length) S.m299.ai.ly_do.forEach(x => K.push({ t: 'li', text: x }));
  const R = S.sl;
  K.push({ t: 'h', text: 'VI. KẾT QUẢ XỬ LÝ SỐ LIỆU ĐO' });
  if (R) {
    K.push({ t: 'kv', rows: [['Diện tích đo đạc', C.soVN(R.dt, 1) + ' m² (' + R.pts.length + ' đỉnh, hệ ' + (R.he === 'wgs84' ? 'WGS84 chuyển VN-2000' : 'VN-2000') + ')'], ['Diện tích trên bản đồ', R.dtBd != null ? C.soVN(R.dtBd, 1) + ' m²; chênh ' + C.soVN(R.chenhBd, 2) + ' m²; giới hạn sai ' + C.soVN(R.hanSai, 2) + ' m² — ' + (R.vuotBd ? 'vượt hạn sai' : 'trong hạn sai') : '—'], ['Diện tích trên GCN', R.dtGcn != null ? C.soVN(R.dtGcn, 1) + ' m²; chênh ' + C.soVN(R.chenhGcn, 1) + ' m²' : '—'], ['Cạnh vượt sai số tương hỗ', R.canhVuot != null ? String(R.canhVuot) : 'không so (thiếu tọa độ bản đồ)'], ['Ranh giới / tranh chấp', `${R.ranh === 'co' ? 'có thay đổi' : R.ranh === 'khong' ? 'không thay đổi' : 'chưa rõ'} / ${R.tranhChap === 'co' ? 'có tranh chấp' : R.tranhChap === 'khong' ? 'không tranh chấp' : 'chưa rõ'}`]] });
    const coMap = R.map && R.map.length === R.pts.length;
    if (coMap) K.push({ t: 'table', head: ['Cạnh', 'Đo đạc (m)', 'Bản đồ (m)', 'Lệch (cm)', 'Hạn sai PL03 (cm)', 'Đánh giá'], rows: R.canh.map(c => [`${c.tu}–${c.den}`, C.soVN(c.dai, 2), C.soVN(c.daiMap, 2), C.soVN(c.lech, 1), C.soVN(c.hanSai, 1), c.vuot ? 'Vượt' : 'Đạt']), widths: [0.12, 0.17, 0.17, 0.15, 0.21, 0.18] });
    else K.push({ t: 'table', head: ['Cạnh', 'Chiều dài (m)', 'Hạn sai PL03 (cm)'], rows: R.canh.map(c => [`${c.tu}–${c.den}`, C.soVN(c.dai, 2), C.soVN(c.hanSai, 1)]), widths: [0.3, 0.35, 0.35] });
  } else K.push({ t: 'p', text: 'Chưa có số liệu đo.' });
  if (S.tt.length) {
    K.push({ t: 'h', text: 'VII. ĐIỀU KIỆN TÁCH THỬA (QĐ 116/2025/QĐ-UBND tỉnh Phú Thọ)' });
    K.push({ t: 'table', head: ['Thửa', 'Loại đất', 'Diện tích (m²)', 'Cạnh giáp đường (m)', 'Chiều sâu (m)', 'Kết quả'], rows: S.tt.map(x => [x.ten, (KB.TACH_THUA.nhom.find(g => g.ma === x.nhom) || {}).ten || '', x.s, x.rong, x.sau, x.kq ? (x.kq.dat === true ? 'Đạt' : x.kq.dat === false ? 'Không đạt: ' + x.kq.loi.join('; ') : 'Thiếu số liệu') : '']), widths: [0.12, 0.28, 0.12, 0.13, 0.11, 0.24] });
  }
  let so = S.tt.length ? 8 : 7;
  const la = n => ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][n];
  K.push({ t: 'h', text: la(so++) + '. PHÁT HIỆN CẦN LƯU Ý' });
  if (r.phat_hien.length) r.phat_hien.forEach(x => K.push({ t: 'li', text: `${x.noi_dung}${x.nguon ? ' [' + x.nguon + ']' : ''}${x.can_cu.length ? ' — Căn cứ: ' + x.can_cu.map(nhanCanCu).join('; ') : ''}` })); else K.push({ t: 'p', text: 'Không có.' });
  K.push({ t: 'h', text: la(so++) + '. ĐỀ XUẤT HƯỚNG XỬ LÝ' });
  r.de_xuat.forEach((x, i) => K.push({ t: 'li', runs: [{ text: `${i + 1}. ` }, { text: x.buoc, b: true }, { text: (x.chi_tiet ? ': ' + x.chi_tiet : '') + (x.can_cu.length ? ' (Căn cứ: ' + x.can_cu.map(nhanCanCu).join('; ') + ')' : '') }] }));
  if (r.bo_sung.length) { K.push({ t: 'h', text: la(so++) + '. GIẤY TỜ CẦN BỔ SUNG' }); r.bo_sung.forEach(x => K.push({ t: 'li', text: x })); }
  if (r.can_kiem_tra.length) { K.push({ t: 'h', text: la(so++) + '. ĐIỂM CẦN CÁN BỘ KIỂM TRA LẠI' }); r.can_kiem_tra.forEach(x => K.push({ t: 'li', text: x })); }
  const ids = new Set(); r.phat_hien.forEach(x => x.can_cu.forEach(c => ids.add(c))); r.de_xuat.forEach(x => x.can_cu.forEach(c => ids.add(c))); THU_TUC[thuTucHienTai()].can_cu.forEach(c => ids.add(c));
  K.push({ t: 'h', text: la(so++) + '. CĂN CỨ VIỆN DẪN (tóm lược)' });
  [...ids].filter(id => KB.CAN_CU[id]).forEach(id => { const c = KB.CAN_CU[id]; K.push({ t: 'li', runs: [{ text: `- ${c.vb}${c.dk ? ', ' + c.dk : ''}: `, b: true }, { text: c.nd }] }); });
  K.push({ t: 'note', text: 'Ghi chú: Bản đánh giá chỉ có giá trị tham khảo, không thay thế việc thẩm tra, kết luận và quyết định của cán bộ, cơ quan có thẩm quyền. Thông tin đọc từ ảnh scan và nội dung căn cứ tóm lược cần đối chiếu bản gốc. Luật Đất đai (sửa đổi) thông qua ngày 21/11/2026 có hiệu lực từ 01/7/2027.' });
  K.push({ t: 'ky', trai: '', phai: 'CÁN BỘ THẨM TRA' });
  return K;
}
function khoiSangHtml(K) {
  return K.map(k => {
    switch (k.t) {
      case 'title': return `<h4>${esc(k.text)}</h4>`;
      case 'sub': return `<div class="sub">${esc(k.text)}</div>`;
      case 'h': return `<h5>${esc(k.text)}</h5>`;
      case 'p': return `<p>${k.runs ? k.runs.map(r => r.pill ? `<span class="pill p-${esc(r.pill)}">${esc(r.text)}</span>` : r.b ? `<b>${esc(r.text)}</b>` : esc(r.text)).join('') : esc(k.text)}</p>`;
      case 'li': return `<div class="li">${k.runs ? k.runs.map(r => r.b ? `<b>${esc(r.text)}</b>` : esc(r.text)).join('') : '– ' + esc(k.text)}</div>`;
      case 'table': return `<div class="scroll"><table class="stack"><thead><tr>${k.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${k.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      case 'kv': return `<table><tbody>${k.rows.map(r => `<tr><th style="width:32%;text-align:left">${esc(r[0])}</th><td>${esc(r[1])}</td></tr>`).join('')}</tbody></table>`;
      case 'note': return `<p class="nt">${esc(k.text)}</p>`;
      case 'ky': return `<div class="sig"><div>${esc(k.trai)}</div><div>${esc(k.phai)}<i>(Ký, ghi rõ họ tên)</i></div></div>`;
      default: return '';
    }
  }).join('');
}
function veBanDanhGia() {
  if (!S.danhGia) return;
  S.khoi = lapKhoi();
  $('#sheet').innerHTML = khoiSangHtml(S.khoi);
  ['dlDocx', 'dlHtml', 'cpText'].forEach(id => { $('#' + id).disabled = false; });
  if (!dl) { $('#dlDocx').disabled = true; $('#dlHtml').disabled = true; }
  capNhatNav();
  $('#danh-gia').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}
function tenFile(duoi) {
  const t = [tt('thua') && 'thua' + tt('thua'), tt('to') && 'to' + tt('to')].filter(Boolean).join('_');
  return `Danh-gia-so-bo${t ? '_' + C.boDau(t).replace(/[^A-Za-z0-9_]+/g, '') : ''}_${new Date().toISOString().slice(0, 10)}.${duoi}`;
}
async function luuFile(filename, data, nut) {
  if (!dl) { thongBao('dgMsg', 'Lần xem này không tải file được; hãy dùng “Sao chép nội dung”.', 'warn'); return; }
  try { await dl.save({ filename, data }); thongBao('dgMsg', 'Đã gửi file ' + filename + '.', 'ok'); }
  catch (e) { const c = e && e.code; thongBao('dgMsg', c === 'declined' ? 'Bạn đã từ chối lưu file.' : c === 'host_unavailable' ? 'Ứng dụng này không lưu được file; hãy mở công cụ trên trình duyệt hoặc máy tính.' : 'Không lưu được file (' + (c || 'lỗi') + ').', 'warn'); }
}
async function taiDocx() {
  if (!S.khoi) return;
  if (!window.JSZip) { thongBao('dgMsg', 'Thiếu thư viện tạo file Word.', 'bad'); return; }
  const blob = await C.taoDocx(window.JSZip, S.khoi);
  luuFile(tenFile('docx'), blob);
}
function taiHtml() {
  if (!S.khoi) return;
  const css = 'body{font-family:"Times New Roman",serif;max-width:800px;margin:30px auto;padding:0 20px;color:#0d1b2a;line-height:1.5}h4{text-align:center;text-transform:uppercase;font-size:19px;margin:0}.sub{text-align:center;font-style:italic;margin-bottom:18px}table{border-collapse:collapse;width:100%;margin:6px 0}th,td{border:1px solid #9aa7b4;padding:6px;text-align:left;vertical-align:top}th{background:#e8eef4}ul{margin:4px 0;padding-left:22px}.nt{font-style:italic;font-size:14px}.sig{display:grid;grid-template-columns:1fr 1fr;margin-top:28px;text-align:center;font-weight:700}.sig i{display:block;font-weight:400}.pill{border:1.5px solid currentColor;padding:1px 8px;border-radius:4px;font-weight:700}';
  const html = `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>Bản đánh giá sơ bộ hồ sơ</title><style>${css}</style></head><body>${khoiSangHtml(S.khoi)}</body></html>`;
  luuFile(tenFile('html'), html);
}
async function saoChep() {
  if (!S.khoi) return;
  const text = C.khoiSangVanBan(S.khoi);
  try { await navigator.clipboard.writeText(text); thongBao('dgMsg', 'Đã sao chép nội dung bản đánh giá.', 'ok'); }
  catch (e) { const ta = $('#cpArea'); ta.value = text; ta.classList.remove('hide'); ta.select(); thongBao('dgMsg', 'Trình duyệt chặn sao chép tự động — nội dung đã được chọn sẵn trong ô bên dưới, hãy nhấn giữ để sao chép.', 'warn'); }
}
function luuJson() {
  const data = { cong_cu: 'Thẩm tra hồ sơ đo đạc', phien_ban: 1, ngay: new Date().toISOString(), meta: S.meta, info: S.info, edited: [...S.edited], tp: S.tp, trang: S.pages.map(p => ({ label: p.label, src: p.src, ai: p.ai })), m299: { kl: S.m299.kl, note: S.m299.note, ai: S.m299.ai, t299: $('#t299').value, tVN: $('#tVN').value }, so_lieu: { do: $('#slDo').value, map: $('#slMap').value, gcn: $('#slGcn').value, bd: $('#slBd').value, ranh: $('#slRanh').value, tc: $('#slTc').value, nn: $('#slNN').checked }, tach_thua: S.tt.map(({ kq, ...r }) => r), danh_gia: S.danhGia, ghi_chu: $('#dgNote').value };
  const s = JSON.stringify(data, null, 1);
  if (!dl) { const ta = $('#cpArea'); ta.value = s; ta.classList.remove('hide'); thongBao('dgMsg', 'Không tải file được ở đây — dữ liệu hiện trong ô bên dưới để sao chép.', 'warn'); return; }
  luuFile(tenFile('json').replace('Danh-gia-so-bo', 'Du-lieu-tham-tra'), s);
}
function moJson(e) {
  const f = e.target.files && e.target.files[0]; e.target.value = '';
  if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(String(r.result));
      if (!d || d.cong_cu !== 'Thẩm tra hồ sơ đo đạc') throw new Error('sai');
      Object.assign(S.meta, d.meta || {}); S.info = d.info || {}; S.edited = new Set(d.edited || []); S.tp = d.tp || {};
      (d.trang || []).forEach(t => { if (!S.pages.some(p => p.label === t.label && p.src === t.src)) { S.seq++; S.pages.push({ id: 'p' + S.seq, label: t.label, src: t.src + ' (chỉ còn kết quả đọc)', blob: null, thumb: '', w: 0, h: 0, ai: t.ai ? chuanKetQuaTrang(t.ai, t.label) : null }); } });
      if (d.m299) { S.m299.kl = d.m299.kl || ''; S.m299.note = d.m299.note || ''; S.m299.ai = d.m299.ai || null; $('#m299Kl').value = S.m299.kl; $('#m299Note').value = S.m299.note; $('#t299').value = d.m299.t299 || ''; $('#tVN').value = d.m299.tVN || ''; veAI299(); }
      if (d.so_lieu) { $('#slDo').value = d.so_lieu.do || ''; $('#slMap').value = d.so_lieu.map || ''; $('#slGcn').value = d.so_lieu.gcn || ''; $('#slBd').value = d.so_lieu.bd || ''; $('#slRanh').value = d.so_lieu.ranh || ''; $('#slTc').value = d.so_lieu.tc || ''; $('#slNN').checked = !!d.so_lieu.nn; if (d.so_lieu.do) tinhSoLieu(); }
      S.tt = d.tach_thua || []; $('#dgNote').value = d.ghi_chu || '';
      ['mXa', 'mKhu', 'mTyLe', 'mKtt', 'mMuc'].forEach(id => { const k = { mXa: 'xa', mKhu: 'khu', mTyLe: 'tyLe', mKtt: 'ktt', mMuc: 'muc' }[id]; $('#' + id).value = String(S.meta[k]); });
      $('#mThuTuc').value = S.meta.thuTuc;
      veThongTin(); veTray(); veKetQuaTrang(); veThanhPhan(); veDoiChieu(); veTachThua(); capNhatNguonBanSoi();
      S.danhGia = d.danh_gia || null; if (S.danhGia) veBanDanhGia();
      thongBao('dgMsg', 'Đã mở dữ liệu kiểm tra đã lưu (không gồm ảnh scan).', 'ok');
    } catch (err) { thongBao('dgMsg', 'File không đúng dữ liệu của công cụ này.', 'bad'); }
  };
  r.readAsText(f);
}

// ---------------- Trạng thái các bước ----------------
function capNhatNav() {
  const set = (k, st) => { const a = $(`#stepNav [data-k="${k}"]`); if (a) { a.classList.remove('done', 'warn', 'bad'); if (st) a.classList.add(st); } };
  set('hoso', S.pages.length ? 'done' : '');
  set('doc', S.pages.length && S.pages.every(p => p.ai) ? 'done' : S.pages.some(p => p.ai) ? 'warn' : '');
  if (S.pages.some(p => p.ai)) { const ds = danhMuc(); set('tp', ds.some(i => i.bat_buoc && i.tinh_trang === 'thieu') ? 'bad' : (S.doiChieu || []).some(k => k.muc === 'cao') ? 'warn' : 'done'); } else set('tp', '');
  const kl = S.m299.kl || (S.m299.ai && S.m299.ai.ket_luan);
  set('m299', kl === 'nghi_sai_vi_tri' ? 'bad' : kl === 'khong_du_can_cu' ? 'warn' : kl ? 'done' : '');
  set('sl', S.sl ? (S.sl.vuotBd || S.sl.canhVuot || S.tt.some(r => r.kq && r.kq.dat === false) ? 'warn' : 'done') : S.tt.some(r => r.kq && r.kq.dat === false) ? 'warn' : '');
  set('dg', S.danhGia ? (KB.PHAN_LOAI[S.danhGia.phan_loai].mau === 'bad' ? 'bad' : KB.PHAN_LOAI[S.danhGia.phan_loai].mau === 'warn' ? 'warn' : 'done') : '');
}

khoiTao();
khoiDongClaude();
}
