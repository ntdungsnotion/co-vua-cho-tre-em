// ================================================================
// FILE: dt/dt_mau_phe.js
// CHỨC NĂNG: MÀU PHE của mỗi bé ở Thung Lũng (TC_D12C4e; người dùng 03/12/2026: "lính địch hiện giống hệt lính mình";
//            chọn: màu TỰ GÁN, CỐ ĐỊNH theo tài khoản, mọi máy thấy giống nhau; hiện bằng NHUỘM ÁO lính / nông dân + MÁI nhà).
//            Màu = bảng màu (cau_hinh.json phe.bangMau, Quản trị › 🪖 Quân › 🎨 Màu phe) ở vị trí băm tên đăng nhập
//            (FNV-1a, chữ thường) chia lấy dư số màu. Hai bé trùng màu: Quản trị đặt màu riêng (phe.rieng { tên: số màu 1..n }).
//            Lõi thuần (không DOM, chạy được trong node): phần nhuộm hình ở 3d/dt3d_mau_phe.js.
// HÀM KHAI RA (goc.KC_DT_MAU_PHE):
//   MAC_DINH                 bảng màu mặc định (8 màu rực, dễ phân biệt)
//   bang(cauHinh) -> [hex]   bảng màu đang dùng (thiếu / hỏng -> mặc định)
//   so(cauHinh, ten) -> 0..n-1   vị trí màu của bé
//   mau(cauHinh, ten) -> "#rrggbb"
//   chuan(ten) -> tên chữ thường, bỏ cách hai đầu
// BƯỚC: TC_D12C4e - NGÀY: 03/12/2026 22:01
// ================================================================
(function (goc) {
  "use strict";

  const MAC_DINH = ["#d93a3a", "#2f6fd6", "#2fa84f", "#e8b820", "#8a4fd0", "#ee7a1f", "#e0559a", "#1fb3b0"];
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
  function so(ch, ten) {
    const n = bang(ch).length, t = chuan(ten), r = phe(ch).rieng;
    const rieng = r && typeof r === "object" ? Math.floor(Number(r[t])) : NaN;
    if (Number.isFinite(rieng) && rieng >= 1 && rieng <= n) return rieng - 1;
    return bam(t) % n;
  }
  function mau(ch, ten) { return bang(ch)[so(ch, ten)]; }

  const MP = { MAC_DINH, bang, so, mau, chuan, bam };
  goc.KC_DT_MAU_PHE = MP;
  if (typeof module !== "undefined" && module.exports) module.exports = MP;
})(typeof window !== "undefined" ? window : globalThis);
