/* Hàm tính toán thuần (không phụ thuộc giao diện) — dùng chung cho trang và kiểm thử. */
(function (root) {
  'use strict';

  const KB = (typeof module !== 'undefined' && module.exports) ? require('./kb.js') : root.KB;

  // ---------- Chuỗi ----------
  function boDau(s) {
    return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/đ/g, 'd').replace(/Đ/g, 'D');
  }
  function chuanTen(s) {
    return boDau(s).toLowerCase().replace(/^(ong|ba|ho ong|ho ba|ho gia dinh ong|ho gia dinh ba|ong\/ba|ong \(ba\))\s+/, '')
      .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function giongTen(a, b) {
    const x = chuanTen(a), y = chuanTen(b);
    if (!x || !y) return null;
    if (x === y) return 1;
    if (x.includes(y) || y.includes(x)) return 0.85;
    const tx = new Set(x.split(' ')), ty = new Set(y.split(' '));
    let chung = 0; tx.forEach(t => { if (ty.has(t)) chung++; });
    return chung / Math.max(tx.size, ty.size);
  }
  function soHoa(v) {
    // Đọc số kiểu Việt Nam: "1.234,5" hoặc "1234.5" hoặc "123,45 m2"
    if (typeof v === 'number') return isFinite(v) ? v : null;
    if (v == null) return null;
    let s = String(v).replace(/m2|m²|ha/gi, '').replace(/\s+/g, '').trim();
    if (!s) return null;
    const coPhay = s.includes(','), coCham = s.includes('.');
    if (coPhay && coCham) {
      if (s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g, '').replace(',', '.');
      else s = s.replace(/,/g, '');
    } else if (coPhay) {
      const parts = s.split(',');
      s = (parts.length === 2 && parts[1].length !== 3) ? s.replace(',', '.') : s.replace(/,/g, '');
      if (parts.length === 2 && parts[1].length === 3 && parts[0].length <= 3) s = parts[0] + parts[1];
    } else if (coCham) {
      const parts = s.split('.');
      if (parts.length > 2) s = s.replace(/\./g, '');
    }
    const n = parseFloat(s.replace(/[^0-9.\-]/g, ''));
    return isFinite(n) ? n : null;
  }
  function soVN(n, le = 1) {
    if (n == null || !isFinite(n)) return '—';
    return Number(n).toLocaleString('vi-VN', { minimumFractionDigits: le, maximumFractionDigits: le });
  }

  // ---------- Hạn sai TT 26/2024 ----------
  function tyLeGanNhat(tl) {
    const ds = [200, 500, 1000, 2000, 5000, 10000];
    const n = Number(tl) || 1000;
    return ds.reduce((a, b) => Math.abs(b - n) < Math.abs(a - n) ? b : a);
  }
  function hanSaiDienTich(S, tyLe) {
    const t = KB.PL04[tyLeGanNhat(tyLe)];
    if (!(S > 0)) return null;
    if (S <= t.base[0]) return t.base[1];
    let v = t.base[1];
    for (const [tu, den, tang] of t.bands) {
      if (S > tu) v += tang * (Math.min(S, den) - tu) / 10;
    }
    return Math.round(v * 100) / 100;
  }
  function hanSaiCanh(D, tyLe, nongNghiep) {
    const tl = tyLeGanNhat(tyLe);
    const t = KB.PL03[tl];
    if (!(D > 0)) return null;
    let v = t.base[1];
    if (D > t.base[0]) {
      for (const [tu, den, tang] of t.bands) {
        if (D > tu) v += tang * (Math.min(D, den) - tu);
      }
    }
    if (nongNghiep && (tl === 1000 || tl === 2000)) v *= 1.2;
    return Math.round(v * 10) / 10; // cm
  }

  // ---------- Hình học ----------
  function dienTich(pts) {
    // Dời gốc về đỉnh đầu để tránh sai số làm tròn với tọa độ VN-2000 lớn (~2,3 triệu m)
    if (!pts || pts.length < 3) return 0;
    const ox = pts[0].x, oy = pts[0].y;
    let s = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      s += (a.x - ox) * (b.y - oy) - (b.x - ox) * (a.y - oy);
    }
    return Math.abs(s) / 2;
  }
  function cacCanh(pts) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      out.push({ tu: a.ten, den: b.ten, dai: Math.hypot(b.x - a.x, b.y - a.y) });
    }
    return out;
  }
  function chuVi(pts) { return cacCanh(pts).reduce((s, c) => s + c.dai, 0); }
  function tuCat(pts) {
    // Kiểm tra đa giác tự cắt (đỉnh nhập sai thứ tự)
    const n = pts.length;
    const cat = (p1, p2, p3, p4) => {
      const d = (a, b, c) => (c.y - a.y) * (b.x - a.x) - (b.y - a.y) * (c.x - a.x);
      const d1 = d(p3, p4, p1), d2 = d(p3, p4, p2), d3 = d(p1, p2, p3), d4 = d(p1, p2, p4);
      return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0));
    };
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      if (Math.abs(i - j) <= 1 || (i === 0 && j === n - 1)) continue;
      if (cat(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n])) return true;
    }
    return false;
  }

  // ---------- Đọc số liệu tọa độ ----------
  function docToaDo(text) {
    const pts = [], canhBao = [];
    const lines = String(text || '').split(/\r?\n/);
    for (const raw of lines) {
      const line = raw.trim();
      if (!line || /^[#;\/]/.test(line)) continue;
      let toks;
      if (/[\t;]/.test(line)) toks = line.split(/[\t;]+/);
      else if (/\s/.test(line)) toks = line.split(/\s+/);
      else toks = line.split(',');
      toks = toks.map(t => t.trim()).filter(Boolean);
      const nums = [];
      let ten = null;
      toks.forEach((t, i) => {
        const tt = (/\s/.test(line) || /[\t;]/.test(line)) ? t.replace(/,(?=\d+$)/, '.') : t;
        const v = /^-?\d+(\.\d+)?$/.test(tt) ? parseFloat(tt) : null;
        if (v == null) { if (i === 0) ten = t; }
        else nums.push({ v, raw: tt, i });
      });
      if (nums.length < 2) continue;
      let x, y;
      if (ten == null && nums.length >= 3 && Number.isInteger(nums[0].v) && Math.abs(nums[0].v) < 100000 && !/\./.test(nums[0].raw)) {
        ten = String(nums[0].v); x = nums[1].v; y = nums[2].v;
      } else { x = nums[0].v; y = nums[1].v; }
      pts.push({ ten: ten || String(pts.length + 1), x, y });
    }
    let loai = 'khong_ro';
    if (pts.length) {
      const ax = pts.reduce((s, p) => s + p.x, 0) / pts.length, ay = pts.reduce((s, p) => s + p.y, 0) / pts.length;
      const laLatLon = (a, b) => a > 5 && a < 25 && b > 100 && b < 112;
      if (laLatLon(ax, ay)) loai = 'wgs84';
      else if (laLatLon(ay, ax)) { pts.forEach(p => { const t = p.x; p.x = p.y; p.y = t; }); loai = 'wgs84'; canhBao.push('Đã đổi thứ tự cột sang (vĩ độ, kinh độ).'); }
      else if (ax > 900000 && ax < 2700000 && ay > 100000 && ay < 900000) loai = 'vn2000';
      else if (ay > 900000 && ay < 2700000 && ax > 100000 && ax < 900000) { pts.forEach(p => { const t = p.x; p.x = p.y; p.y = t; }); loai = 'vn2000'; canhBao.push('Đã đổi thứ tự cột sang X (Bắc), Y (Đông) theo quy ước VN-2000.'); }
      else canhBao.push('Không nhận ra hệ tọa độ; coi như tọa độ phẳng X, Y (m).');
      // bỏ điểm cuối trùng điểm đầu
      if (pts.length > 2) {
        const a = pts[0], b = pts[pts.length - 1];
        if (Math.hypot(a.x - b.x, a.y - b.y) < 1e-6 || (loai === 'vn2000' && Math.hypot(a.x - b.x, a.y - b.y) < 0.001)) { pts.pop(); canhBao.push('Bỏ điểm cuối trùng điểm đầu.'); }
      }
    }
    return { pts, loai, canhBao };
  }

  function dinhNghiaVN2000(ktt) {
    // Tham số 7 phép chuyển EPSG:6960 (VN-2000 → WGS 84, coordinate frame); +towgs84 của proj4 dùng position vector nên đổi dấu góc xoay.
    return `+proj=tmerc +lat_0=0 +lon_0=${Number(ktt)} +k=0.9999 +x_0=500000 +y_0=0 +ellps=WGS84 +towgs84=-191.90441429,-39.30318279,-111.45032835,0.00928836,-0.01975479,0.00427372,0.252906278 +units=m +no_defs`;
  }
  function wgs84SangVN2000(proj4, lat, lon, ktt) {
    const r = proj4('EPSG:4326', dinhNghiaVN2000(ktt), [lon, lat]);
    return { x: r[1], y: r[0] };
  }

  // ---------- Nắn ảnh (điểm khớp) ----------
  function nanAfin(cap) {
    const n = cap.length;
    if (n < 3) return null;
    const mx = cap.reduce((s, c) => s + c.a[0], 0) / n, my = cap.reduce((s, c) => s + c.a[1], 0) / n;
    const MX = cap.reduce((s, c) => s + c.b[0], 0) / n, MY = cap.reduce((s, c) => s + c.b[1], 0) / n;
    let sxx = 0, sxy = 0, syy = 0, sxX = 0, syX = 0, sxY = 0, syY = 0;
    for (const c of cap) {
      const x = c.a[0] - mx, y = c.a[1] - my, X = c.b[0] - MX, Y = c.b[1] - MY;
      sxx += x * x; sxy += x * y; syy += y * y; sxX += x * X; syX += y * X; sxY += x * Y; syY += y * Y;
    }
    const det = sxx * syy - sxy * sxy;
    if (Math.abs(det) < 1e-9) return null;
    const a = (sxX * syy - syX * sxy) / det, b = (syX * sxx - sxX * sxy) / det;
    const d = (sxY * syy - syY * sxy) / det, e = (syY * sxx - sxY * sxy) / det;
    const T = { a, b, c: MX - a * mx - b * my, d, e, f: MY - d * mx - e * my, kieu: 'afin' };
    return ganSaiSo(T, cap);
  }
  function nanHelmert(cap) {
    const n = cap.length;
    if (n < 2) return null;
    const mx = cap.reduce((s, c) => s + c.a[0], 0) / n, my = cap.reduce((s, c) => s + c.a[1], 0) / n;
    const MX = cap.reduce((s, c) => s + c.b[0], 0) / n, MY = cap.reduce((s, c) => s + c.b[1], 0) / n;
    let re = 0, im = 0, q = 0;
    for (const c of cap) {
      const x = c.a[0] - mx, y = c.a[1] - my, X = c.b[0] - MX, Y = c.b[1] - MY;
      re += X * x + Y * y; im += Y * x - X * y; q += x * x + y * y;
    }
    if (q < 1e-9) return null;
    const p = re / q, r = im / q; // X = p x - r y, Y = r x + p y
    const T = { a: p, b: -r, c: MX - p * mx + r * my, d: r, e: p, f: MY - r * mx - p * my, kieu: 'helmert' };
    return ganSaiSo(T, cap);
  }
  function ganSaiSo(T, cap) {
    let s = 0;
    T.du = cap.map(c => {
      const [X, Y] = apDung(T, c.a[0], c.a[1]);
      const d = Math.hypot(X - c.b[0], Y - c.b[1]);
      s += d * d; return d;
    });
    T.rms = Math.sqrt(s / cap.length);
    T.tyLe = Math.sqrt(Math.abs(T.a * T.e - T.b * T.d));
    return T;
  }
  function apDung(T, x, y) { return [T.a * x + T.b * y + T.c, T.d * x + T.e * y + T.f]; }

  // ---------- Kiểm tra điều kiện tách thửa (QĐ 116/2025 Phú Thọ) ----------
  function kiemTraTachThua(dong, khu) {
    const nhom = KB.TACH_THUA.nhom.find(g => g.ma === dong.nhom);
    const kq = { dat: true, loi: [] };
    if (!nhom) return { dat: null, loi: ['Chưa chọn loại đất'] };
    if (nhom.khong_tach) return { dat: false, loi: ['Loại đất này không được tách thửa'] };
    const q = nhom.quy[khu === 'do_thi' ? 'do_thi' : 'nong_thon'];
    const S = soHoa(dong.s), rong = soHoa(dong.rong), sau = soHoa(dong.sau);
    if (S == null) { kq.dat = null; kq.loi.push('Chưa có diện tích'); }
    else if (S < q.s) { kq.dat = false; kq.loi.push(`Diện tích ${soVN(S)} m² < tối thiểu ${q.s} m²`); }
    if (q.rong != null) {
      if (rong == null) { if (kq.dat) kq.dat = null; kq.loi.push('Chưa có cạnh tiếp giáp đường (lối đi)'); }
      else if (rong < q.rong) { kq.dat = false; kq.loi.push(`Cạnh tiếp giáp đường ${soVN(rong, 2)} m < ${soVN(q.rong, 1)} m`); }
    }
    if (q.sau != null) {
      if (sau == null) { if (kq.dat) kq.dat = null; kq.loi.push('Chưa có chiều sâu thửa'); }
      else if (sau < q.sau) { kq.dat = false; kq.loi.push(`Chiều sâu ${soVN(sau, 2)} m < ${soVN(q.sau, 1)} m`); }
    }
    kq.quy = q;
    return kq;
  }

  // ---------- Tạo file Word (.docx) từ danh sách khối ----------
  function xml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]))
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  }
  function runXml(r) {
    const t = typeof r === 'string' ? { text: r } : r;
    const pr = (t.b ? '<w:b/>' : '') + (t.i ? '<w:i/>' : '') + (t.sz ? `<w:sz w:val="${t.sz}"/><w:szCs w:val="${t.sz}"/>` : '') + (t.mau ? `<w:color w:val="${t.mau}"/>` : '');
    const parts = String(t.text == null ? '' : t.text).split('\n');
    return parts.map((p, i) => `<w:r>${pr ? '<w:rPr>' + pr + '</w:rPr>' : ''}${i ? '<w:br/>' : ''}<w:t xml:space="preserve">${xml(p)}</w:t></w:r>`).join('');
  }
  function paraXml(runs, o = {}) {
    const ppr = (o.jc ? `<w:jc w:val="${o.jc}"/>` : '') + `<w:spacing w:before="${o.before || 0}" w:after="${o.after == null ? 80 : o.after}"/>` + (o.ind ? `<w:ind w:left="${o.ind}" w:hanging="${o.hang || 0}"/>` : '') + (o.keep ? '<w:keepNext/>' : '');
    const rs = (Array.isArray(runs) ? runs : [runs]).map(runXml).join('');
    return `<w:p><w:pPr>${ppr}</w:pPr>${rs}</w:p>`;
  }
  function tableXml(head, rows, widths) {
    const total = 9355;
    const ncol = (head || rows[0] || []).length || 1;
    const w = widths && widths.length === ncol ? widths.map(x => Math.round(x * total)) : Array(ncol).fill(Math.floor(total / ncol));
    const bd = '<w:top w:val="single" w:sz="4" w:space="0" w:color="808080"/><w:left w:val="single" w:sz="4" w:space="0" w:color="808080"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="808080"/><w:right w:val="single" w:sz="4" w:space="0" w:color="808080"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="808080"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="808080"/>';
    const cell = (v, i, h) => `<w:tc><w:tcPr><w:tcW w:w="${w[i]}" w:type="dxa"/>${h ? '<w:shd w:val="clear" w:color="auto" w:fill="E8EEF4"/>' : ''}</w:tcPr>${paraXml([{ text: v == null ? '' : String(v), b: !!h, sz: 24 }], { after: 0 })}</w:tc>`;
    const tr = (r, h) => `<w:tr>${h ? '<w:trPr><w:tblHeader/></w:trPr>' : ''}${r.map((v, i) => cell(v, i, h)).join('')}</w:tr>`;
    return `<w:tbl><w:tblPr><w:tblW w:w="${total}" w:type="dxa"/><w:tblBorders>${bd}</w:tblBorders><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${w.map(x => `<w:gridCol w:w="${x}"/>`).join('')}</w:tblGrid>${head ? tr(head, true) : ''}${rows.map(r => tr(r, false)).join('')}</w:tbl>${paraXml('', { after: 60 })}`;
  }
  function khoiSangDocxXml(khoi) {
    const body = khoi.map(k => {
      switch (k.t) {
        case 'quoc_hieu': return paraXml([{ text: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', b: true, sz: 24 }], { jc: 'center', after: 0 }) + paraXml([{ text: 'Độc lập - Tự do - Hạnh phúc', b: true, sz: 26 }], { jc: 'center', after: 200 });
        case 'title': return paraXml([{ text: k.text, b: true, sz: 28 }], { jc: 'center', after: 40, keep: true });
        case 'sub': return paraXml([{ text: k.text, i: true, sz: 24 }], { jc: 'center', after: 200 });
        case 'h': return paraXml([{ text: k.text, b: true }], { before: 160, after: 80, keep: true });
        case 'p': return paraXml(k.runs || [{ text: k.text }], { jc: k.jc || 'both' });
        case 'li': return paraXml(k.runs || [{ text: '- ' + k.text }], { jc: 'both', ind: 284, hang: 0 });
        case 'table': return tableXml(k.head, k.rows, k.widths);
        case 'kv': return tableXml(null, k.rows, k.widths || [0.32, 0.68]);
        case 'note': return paraXml([{ text: k.text, i: true, sz: 22 }], { jc: 'both' });
        case 'ky': return `<w:tbl><w:tblPr><w:tblW w:w="9355" w:type="dxa"/></w:tblPr><w:tblGrid><w:gridCol w:w="4677"/><w:gridCol w:w="4678"/></w:tblGrid><w:tr><w:tc><w:tcPr><w:tcW w:w="4677" w:type="dxa"/></w:tcPr>${paraXml([{ text: k.trai || '', b: true }], { jc: 'center' })}</w:tc><w:tc><w:tcPr><w:tcW w:w="4678" w:type="dxa"/></w:tcPr>${paraXml([{ text: k.phai || '', b: true }], { jc: 'center' })}${paraXml([{ text: '(Ký, ghi rõ họ tên)', i: true, sz: 22 }], { jc: 'center' })}</w:tc></w:tr></w:tbl>`;
        default: return '';
      }
    }).join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="850" w:bottom="1134" w:left="1701" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  }
  async function taoDocx(JSZip, khoi) {
    const zip = new JSZip();
    zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>');
    zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    zip.file('word/_rels/document.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
    zip.file('word/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="26"/><w:szCs w:val="26"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>');
    zip.file('word/document.xml', khoiSangDocxXml(khoi));
    return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  function khoiSangVanBan(khoi) {
    return khoi.map(k => {
      switch (k.t) {
        case 'quoc_hieu': return 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM\nĐộc lập - Tự do - Hạnh phúc\n';
        case 'title': return '\n' + k.text.toUpperCase();
        case 'sub': return k.text + '\n';
        case 'h': return '\n' + k.text;
        case 'p': return k.runs ? k.runs.map(r => typeof r === 'string' ? r : r.text).join('') : k.text;
        case 'li': return k.runs ? k.runs.map(r => typeof r === 'string' ? r : r.text).join('') : '- ' + k.text;
        case 'note': return k.text;
        case 'table': return [k.head, ...k.rows].filter(Boolean).map(r => r.join(' | ')).join('\n');
        case 'kv': return k.rows.map(r => r[0] + ': ' + r[1]).join('\n');
        case 'ky': return '\n' + (k.trai || '') + '\t\t' + (k.phai || '');
        default: return '';
      }
    }).join('\n');
  }

  const TTCore = { boDau, chuanTen, giongTen, soHoa, soVN, tyLeGanNhat, hanSaiDienTich, hanSaiCanh, dienTich, cacCanh, chuVi, tuCat, docToaDo, dinhNghiaVN2000, wgs84SangVN2000, nanAfin, nanHelmert, apDung, kiemTraTachThua, taoDocx, khoiSangDocxXml, khoiSangVanBan, xml };
  if (typeof module !== 'undefined' && module.exports) module.exports = TTCore; else root.TTCore = TTCore;
})(typeof window !== 'undefined' ? window : globalThis);
