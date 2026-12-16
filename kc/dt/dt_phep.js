// ================================================================
// FILE: dt/dt_phep.js
// CHỨC NĂNG: LÕI THUẦN "PHÉP CỦA THỦ LĨNH" (TC_D12C4c; đặc tả repo_rieng dau_truong_tri_thuc/dac_ta_chien_dau_tgt.md mục 5).
//            Bé trả lời đúng câu hỏi khi quân đang đánh -> Thủ lĩnh (hoặc hư ảnh) tung MỘT phép ngẫu nhiên giúp quân.
//            - Bộ phép = các kỹ năng có khối `phep` trong bộ ≤ 4 kỹ năng của tướng (sổ tướng: kyNang.chon, Quản trị gán; bé không chọn).
//              Tướng chưa được gán phép nào: lấy mọi kỹ năng có `phep` trong kho (theo thứ tự kho).
//            - Chọn: phép đầu bộ là PHÉP CHÍNH, ra với xác suất xacSuatChinh; phần còn lại chia cho các phép phụ TỈ LỆ NGHỊCH doManh.
//            - Ai tung: Thủ lĩnh cách chỗ đánh không quá banKinhHienDien ô và đang rảnh -> Thủ lĩnh; không thì HƯ ẢNH Thủ lĩnh hiện tại chỗ.
//            Không DOM / Three.js: chạy trong node (repo_rieng kiem_thu/phep_node.js). Không tên phép nào viết trong mã (LUAT_DAU_TRUONG luật 3).
// HÀM KHAI RA (goc.KC_DT_PHEP; node: module.exports):
//   KIEU = ["tang_cong", "tang_thu", "hoi_mau", "sat_thuong"]
//   hieuUng(kn) -> { kieu, heSo, giay, tiLe, treGiay, doManh, hinh, mau } | null   (khối phep của kỹ năng, đủ số mặc định)
//   boPhep(so (KC_DT_TUONG.tao/tai), mau (so.thuLinh(...))) -> [kỹ năng có phep]  (phép chính đứng đầu)
//   chon(ds, ch (cauHinh.quan.hoTro), rng) -> kỹ năng | null
//   nguoiTung({ tl: { x, z, ranh }, tam: { x, z }, ch }) -> "thu_linh" | "hu_anh"
// BƯỚC: TC_D12C4c - NGÀY: 02/12/2026
// ================================================================
(function (goc) {
  "use strict";
  const so = (v, md) => (typeof v === "number" && isFinite(v) ? v : md);
  const KIEU = ["tang_cong", "tang_thu", "hoi_mau", "sat_thuong"];
  // số dự phòng khi khối phep thiếu ô (số thật ở ky_nang.json, Quản trị sửa)
  const MD = { tang_cong: { heSo: 1.8, giay: 10 }, tang_thu: { heSo: 0.4, giay: 10 }, hoi_mau: { tiLe: 0.35 }, sat_thuong: { tiLe: 0.2, treGiay: 0.5 } };

  function hieuUng(kn) {
    const p = kn && kn.phep;
    if (!p || typeof p !== "object" || KIEU.indexOf(p.kieu) < 0) return null;
    const md = MD[p.kieu];
    return {
      kieu: p.kieu, heSo: so(p.heSo, so(md.heSo, 1)), giay: so(p.giay, so(md.giay, 0)), tiLe: so(p.tiLe, so(md.tiLe, 0)),
      treGiay: so(p.treGiay, so(md.treGiay, 0)), doManh: Math.max(0.1, so(p.doManh, 1)),
      hinh: typeof p.hinh === "string" ? p.hinh : "", mau: typeof p.mau === "string" ? p.mau : "#ffd36b"
    };
  }

  function boPhep(soTuong, mau) {
    if (!soTuong) return [];
    const cua = soTuong.chieuCua(mau || null).chon.filter(k => hieuUng(k));
    if (cua.length) return cua;
    const kho = (soTuong.du && soTuong.du.kyNang && soTuong.du.kyNang.kyNang) || {};
    return Object.keys(kho).map(ma => soTuong.kyNang(ma)).filter(k => hieuUng(k));
  }

  function chon(ds, ch, rng) {
    ds = (ds || []).filter(k => hieuUng(k)); rng = rng || Math.random;
    if (!ds.length) return null;
    if (ds.length === 1) return ds[0];
    const XC = Math.max(0, Math.min(1, so((ch || {}).xacSuatChinh, 0.4)));
    if (rng() < XC) return ds[0];
    const phu = ds.slice(1), w = phu.map(k => 1 / hieuUng(k).doManh), tong = w.reduce((a, b) => a + b, 0);
    let r = rng() * tong;
    for (let i = 0; i < phu.length; i++) { r -= w[i]; if (r < 0) return phu[i]; }
    return phu[phu.length - 1];
  }

  function nguoiTung(o) {
    const tl = o && o.tl, tam = o && o.tam, BK = so(((o && o.ch) || {}).banKinhHienDien, 8);
    if (!tl || !tam || tl.ranh === false) return "hu_anh";
    return Math.hypot(tl.x - tam.x, tl.z - tam.z) <= BK ? "thu_linh" : "hu_anh";
  }

  function apHeSoNguoi(hu, nguoi, ch) {
    if (!hu || nguoi !== "hu_anh") return hu;
    const hs = Math.max(0.1, Math.min(1, so((ch || {}).heSoHuAnh, 0.8)));
    const ra = Object.assign({}, hu, { heSoNguoi: hs });
    if (hu.kieu === "tang_cong" && typeof hu.heSo === "number") {
      ra.heSo = Math.round((1 + (hu.heSo - 1) * hs) * 1000) / 1000;
    } else if (hu.kieu === "tang_thu" && typeof hu.heSo === "number") {
      ra.heSo = Math.round((1 - (1 - hu.heSo) * hs) * 1000) / 1000;
    } else if (hu.kieu === "hoi_mau" && typeof hu.tiLe === "number") {
      ra.tiLe = Math.round(hu.tiLe * hs * 1000) / 1000;
    } else if (hu.kieu === "sat_thuong" && typeof hu.tiLe === "number") {
      ra.tiLe = Math.round(hu.tiLe * hs * 1000) / 1000;
    }
    return ra;
  }

  const API = { KIEU, hieuUng, boPhep, chon, nguoiTung, apHeSoNguoi };
  goc.KC_DT_PHEP = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
// 02/12/2026 - BƯỚC: TC_D12C4c (tạo file)
// 16/12/2026 21:25 - BƯỚC: TC_D12C5b4 (apHeSoNguoi: Hư ảnh 80% vs Thủ lĩnh 100%)
