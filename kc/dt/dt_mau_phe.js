// ================================================================
// FILE: dt/dt_mau_phe.js
// CHỨC NĂNG: MÀU PHE của mỗi bé ở Thung Lũng (TC_D12C4e + TC_D12C4e2):
//            - Mỗi tài khoản tự chọn 1 màu trong bảng màu ở ⚙️ Cài đặt (máy chủ lưu cột kc_dt_be.mau_phe,
//              khóa trùng trong cùng vùng để màu đã có người chọn thì người khác không chọn lại được).
//            - Tài khoản chưa chọn: tự gán theo băm tên (FNV-1a, chữ thường) hoặc phe.rieng (Quản trị),
//              nhưng TỰ NÉ mọi màu người khác đã giữ (mọi máy tính ra cùng một màu).
//            - Lõi thuần (không DOM, chạy được trong node): phần nhuộm hình ở 3d/dt3d_mau_phe.js.
// HÀM KHAI RA (goc.KC_DT_MAU_PHE):
//   MAC_DINH                                bảng màu mặc định (12 màu rực, dễ phân biệt)
//   bang(cauHinh) -> [hex]                  bảng màu đang dùng (thiếu / hỏng -> mặc định)
//   tuDs(ds) -> { ten: so1Based }           đổi mảng [{ ten, mau }] từ máy chủ thành map
//   so(cauHinh, ten, daChon?) -> 0..n-1     vị trí màu của bé (tránh màu trong daChon của người khác)
//   mau(cauHinh, ten, daChon?) -> "#rrggbb"
//   bangTrangThai(cauHinh, ten, daChon?)    -> [{ so, hex, cuaToi, tuChon, daChon, chu }]
//   chuan(ten) -> tên chữ thường, bỏ cách hai đầu
// BƯỚC: TC_D12C4e (03/12/2026); TC_D12C4e2 (05/12/2026 09:12: bảng 12 màu, chọn màu tránh trùng)
// ================================================================
(function (goc) {
  "use strict";

  const MAC_DINH = [
    "#d93a3a", "#2f6fd6", "#2fa84f", "#e8b820",
    "#8a4fd0", "#ee7a1f", "#e0559a", "#1fb3b0",
    "#49b6ff", "#9b1d4a", "#dfe6f0", "#363c4a"
  ];
  const laHex = v => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
  const chuan = ten => String(ten == null ? "" : ten).trim().toLowerCase();
  const phe = ch => (ch && ch.phe) || {}; // khối phe ở gốc cau_hinh.json (không trong quan: SQL giữ bản sao quan)

  function bang(ch) {
    const b = Array.isArray(phe(ch).bangMau) ? phe(ch).bangMau.filter(laHex) : [];
    return b.length ? b : MAC_DINH;
  }
  function bam(s) { // FNV-1a 32 bit
    let h = 0x811c9dc5;
    for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
    return h >>> 0;
  }
  function tuDs(ds) {
    const kq = {};
    if (Array.isArray(ds)) {
      for (const d of ds) {
        if (!d || typeof d !== "object") continue;
        const t = chuan(d.ten), so = Math.floor(Number(d.mau));
        if (t && Number.isFinite(so) && so >= 1) kq[t] = so;
      }
      return kq;
    }
    if (ds && typeof ds === "object") {
      for (const k of Object.keys(ds)) {
        const t = chuan(k), so = Math.floor(Number(ds[k]));
        if (t && Number.isFinite(so) && so >= 1) kq[t] = so;
      }
    }
    return kq;
  }
  function chuanMap(daChon, n) {
    const raw = tuDs(daChon), kq = {};
    for (const k of Object.keys(raw)) if (raw[k] >= 1 && raw[k] <= n) kq[k] = raw[k];
    return kq;
  }
  function so(ch, ten, daChon) {
    const n = bang(ch).length, t = chuan(ten), map = chuanMap(daChon, n);
    if (map[t]) return map[t] - 1;
    const biChiem = new Set();
    for (const k of Object.keys(map)) if (k !== t) biChiem.add(map[k] - 1);
    const r = phe(ch).rieng;
    const rieng = r && typeof r === "object" ? Math.floor(Number(r[t])) : NaN;
    if (Number.isFinite(rieng) && rieng >= 1 && rieng <= n && !biChiem.has(rieng - 1)) return rieng - 1;
    const h = bam(t) % n;
    if (!biChiem.has(h)) return h;
    for (let k = 1; k < n; k++) {
      const i = (h + k) % n;
      if (!biChiem.has(i)) return i;
    }
    return h;
  }
  function mau(ch, ten, daChon) { return bang(ch)[so(ch, ten, daChon)]; }
  function bangTrangThai(ch, ten, daChon) {
    const b = bang(ch), n = b.length, t = chuan(ten), map = chuanMap(daChon, n);
    const cuaToiIdx = so(ch, t, map);
    const chuTheoIdx = Array(n).fill(null);
    for (const k of Object.keys(map)) {
      const idx = map[k] - 1;
      if (chuTheoIdx[idx] === null) chuTheoIdx[idx] = k;
    }
    return b.map((hex, i) => {
      const chu = chuTheoIdx[i];
      return {
        so: i + 1,
        hex,
        cuaToi: i === cuaToiIdx,
        tuChon: chu !== null && chu === t,
        daChon: chu !== null && chu !== t,
        chu
      };
    });
  }

  const MP = { MAC_DINH, bang, tuDs, so, mau, bangTrangThai, chuan, bam };
  goc.KC_DT_MAU_PHE = MP;
  if (typeof module !== "undefined" && module.exports) module.exports = MP;
})(typeof window !== "undefined" ? window : globalThis);
// 05/12/2026 09:12 - BƯỚC: TC_D12C4e2 (mở rộng 12 màu, daChon tránh trùng, tuDs, bangTrangThai)
