// ================================================================
// FILE: dt/dt_nha_sinh.js
// CHỨC NĂNG: LÕI THUẦN NHÀ SINH LÍNH của Đấu Trường Tri Thức (TC_D12C3; đặc tả repo_rieng dau_truong_tri_thuc/dac_ta_quan.md
//            mục 5 + 6.8). Dùng chung cho máy chủ giả (dt_may_chu.js), phần vẽ (dt3d_vung.js: bảng nhà sinh, menu Xây) và kiểm
//            thử node. Máy chủ Supabase làm Y HỆT bằng SQL (repo_rieng SQL/supabase_tc_d12c3_nha_sinh.sql: kc_dt_ns_*; bài
//            kiem_thu/nha_sinh_pg.js). Không đọc giao diện / đồng hồ / ngẫu nhiên; mọi số đọc từ cấu hình (đã trộn Quản trị).
// DỮ LIỆU:
//   Công trình nhà sinh = congTrinh.<nhà> có mảng "sinh" (loại quân nhà đó sinh). Thời kỳ mở moTu, cần nhà khác trước canCo,
//   giới hạn số nhà gioiHan (số, hoặc mảng theo 4 thời kỳ), hàng tối đa hang[cấp - 1], tốc sinh tocSinh[cấp - 1] (dt_quan.js giaySinh).
//   ct.hangSinh = { ds: [{ l: loại, b: biến thể | null, g: { giá đã trả }, s: giây sinh }], batDau: ms lúc đơn vị ĐẦU hàng bắt đầu,
//                   cho: true khi đơn vị đầu đã đủ 100 % mà chưa có chỗ ở } | null. ct.tapHop = [x, z] | null (⛳ điểm tập hợp).
//   Giá + giây ghi vào từng phần tử lúc xếp: huỷ hoàn ĐÚNG số đã trả, Quản trị đổi số không làm lệch hàng đang chờ.
// HÀM KHAI RA (goc.KC_DT_NHA_SINH):
//   THOI_KY, soTk(tk), moDuoc(moTu, tk), gioiHan(mauCt, tk) -> số | null, laNhaSinh(CH, loai), hangToiDa(CH, loaiNha, cap),
//   choODv(CH, loai) (chỗ ở một đơn vị chiếm: nông dân 1, lính quan.loai.*.choO; loại không tính dân số = 0),
//   laQuan(CH, loai), mocNha(CH, loaiNha, tk, coXong(loai)) -> null | { ma: "chua_mo" | "can_co", can? }
//   kiemXep(o) -> { ok, ma?, so, gia, giay, bienThe }   o = { CH, Q (KC_DT_QUAN.tao), ct, loai, bienThe, toc, thoiKy, capQuan, kho, so }
//   tienDo(hang, bay) -> { muc 0..1, conGiay, cho } | null (đơn vị đầu hàng)
//   tinhRa(hang, bay, coCho(loai) -> bool, ra(phanTu, luc)) -> hàng mới | null   (mô phỏng tới bay: ra lần lượt; hết chỗ thì dừng 100 %)
//   huy(hang, viTri, bay) -> { hang, phanTu } | null
// BƯỚC: TC_D12C3 - NGÀY: 01/12/2026
// ================================================================
(function (goc) {
  "use strict";

  // Thứ tự 4 thời kỳ (miền giá trị cố định của cột kc_dt_tien_do.thoi_ky, không phải số cân bằng)
  const THOI_KY = ["do_da", "do_dong", "do_sat", "de_quoc"];
  const soTk = tk => Math.max(0, THOI_KY.indexOf(tk || "do_da"));
  const moDuoc = (moTu, tk) => !moTu || THOI_KY.indexOf(moTu) < 0 || THOI_KY.indexOf(moTu) <= soTk(tk);
  // Giới hạn số nhà mỗi bé: số (cũ) hoặc mảng theo thời kỳ (nhà sinh: [1, 1, 2, 2]); không có = không giới hạn
  function gioiHan(m, tk) {
    const g = m && m.gioiHan;
    if (Array.isArray(g)) { const v = g[Math.min(soTk(tk), g.length - 1)]; return typeof v === "number" ? v : null; }
    return typeof g === "number" && g > 0 ? g : null;
  }
  const mauCt = (CH, loai) => ((CH && CH.congTrinh) || {})[loai] || null;
  const laNhaSinh = (CH, loai) => { const m = mauCt(CH, loai); return !!(m && Array.isArray(m.sinh) && m.sinh.length); };
  const capMang = (a, cap, md) => (Array.isArray(a) && a.length ? (typeof a[Math.min(Math.max(1, cap || 1), a.length) - 1] === "number" ? a[Math.min(Math.max(1, cap || 1), a.length) - 1] : md) : md);
  const hangToiDa = (CH, loaiNha, cap) => capMang((mauCt(CH, loaiNha) || {}).hang, cap, 5);
  const laQuan = (CH, loai) => !!(CH && CH.quan && CH.quan.loai && CH.quan.loai[loai]);
  // Chỗ ở một đơn vị chiếm (TC_D12C3, dac_ta_quan.md 5.3): chỉ loại trong danSo.tinh; nông dân 1, lính theo quan.loai.*.choO
  function choODv(CH, loai) {
    const tinh = (CH && CH.danSo && CH.danSo.tinh) || ["nong_dan"];
    if (!tinh.includes(loai)) return 0;
    const L = laQuan(CH, loai) ? CH.quan.loai[loai] : null;
    return L && typeof L.choO === "number" ? L.choO : 1;
  }
  // Nhà chưa xây được vì thời kỳ / thiếu nhà cần có trước (coXong(loai) = bé đã có nhà loại đó XONG chưa)
  function mocNha(CH, loaiNha, tk, coXong) {
    const m = mauCt(CH, loaiNha);
    if (!m) return { ma: "loai" };
    if (!moDuoc(m.moTu, tk)) return { ma: "chua_mo", moTu: m.moTu };
    if (m.canCo && !coXong(m.canCo)) return { ma: "can_co", can: m.canCo };
    return null;
  }

  // Kiểm xếp lính vào hàng (máy chủ giả + máy bé kiểm trước khi gửi; SQL kc_dt_xep_linh kiểm y hệt)
  function kiemXep(o) {
    const CH = o.CH, ct = o.ct, m = ct && mauCt(CH, ct.loai);
    const loi = (ma, them) => Object.assign({ ok: false, ma, so: 0 }, them);
    if (!ct || !m || !Array.isArray(m.sinh)) return loi("khong_sinh");
    if (!ct.xong && !ct.xongLuc) return loi("chua_xong");
    if (ct.hongLuc != null) return loi("hong");
    if (!m.sinh.includes(o.loai) || !laQuan(CH, o.loai)) return loi("khong_sinh");
    const L = CH.quan.loai[o.loai];
    if (!moDuoc(L.moTu, o.thoiKy)) return loi("chua_mo", { moTu: L.moTu });
    let bt = null;
    if (L.bienThe) {
      bt = o.bienThe || L.bienTheMacDinh;
      const B = L.bienThe[bt];
      if (!B) return loi("khong_sinh");
      if (typeof B.moTuCap === "number" && (o.capQuan || 1) < B.moTuCap) return loi("chua_mo", { cap: B.moTuCap });
    }
    const gia = o.Q.giaLinh(o.loai, o.toc, bt), giay = o.Q.giaySinh(o.loai, o.toc, ct.cap || 1, bt);
    const dang = (ct.hangSinh && ct.hangSinh.ds) ? ct.hangSinh.ds.length : 0, toiDa = hangToiDa(CH, ct.loai, ct.cap);
    if (dang >= toiDa) return loi("hang_day", { toiDa });
    let so = Math.max(1, Math.floor(o.so || 1));
    so = Math.min(so, toiDa - dang);
    for (const t in gia) if (gia[t] > 0) so = Math.min(so, Math.floor(((o.kho || {})[t] || 0) / gia[t]));
    if (so <= 0) { // loại thiếu: xét theo tên xếp chữ (giống SQL kc_dt_thieu order by k)
      const thieu = Object.keys(gia).sort().find(t => ((o.kho || {})[t] || 0) < gia[t]) || null;
      return loi("thieu", { thieu, gia, giay });
    }
    return { ok: true, so, gia, giay, bienThe: bt };
  }

  // Tiến độ đơn vị đầu hàng
  function tienDo(hang, bay) {
    if (!hang || !hang.ds || !hang.ds.length) return null;
    const ms = hang.ds[0].s * 1000, qua = Math.max(0, bay - hang.batDau);
    return { muc: ms > 0 ? Math.min(1, qua / ms) : 1, conGiay: Math.max(0, Math.ceil((ms - qua) / 1000)), cho: !!hang.cho || qua >= ms };
  }

  // Mô phỏng hàng tới bay. Đơn vị đầu đủ giây: có chỗ (coCho) thì ra lúc xong (ra(phanTu, luc)), đơn vị kế bắt đầu ngay lúc đó;
  // hết chỗ: dừng ở 100 % (batDau dời để đơn vị đầu luôn vừa đủ giây lúc bay, cho = true) -> có chỗ lúc nào ra lúc đó.
  // SQL: kc_dt_ns_tinh (cùng thứ tự, cùng làm tròn: batDau là số nguyên ms).
  function tinhRa(hang, bay, coCho, ra) {
    if (!hang || !hang.ds || !hang.ds.length) return null;
    const h = { ds: hang.ds.slice(), batDau: hang.batDau, cho: !!hang.cho };
    while (h.ds.length) {
      const dau = h.ds[0], xong = h.batDau + dau.s * 1000;
      if (xong > bay) break;
      if (!coCho(dau.l)) { h.batDau = bay - dau.s * 1000; h.cho = true; break; }
      ra(dau, xong);
      h.ds.shift(); h.batDau = xong; h.cho = false;
    }
    return h.ds.length ? h : null;
  }

  // Huỷ phần tử thứ viTri (mặc định cuối hàng). Huỷ đơn vị đầu: đơn vị kế bắt đầu từ bay.
  function huy(hang, viTri, bay) {
    if (!hang || !hang.ds || !hang.ds.length) return null;
    const i = Number.isInteger(viTri) ? viTri : hang.ds.length - 1;
    if (i < 0 || i >= hang.ds.length) return null;
    const ds = hang.ds.slice(), phanTu = ds.splice(i, 1)[0];
    const h = ds.length ? { ds, batDau: i === 0 ? bay : hang.batDau, cho: i === 0 ? false : !!hang.cho } : null;
    return { hang: h, phanTu };
  }

  goc.KC_DT_NHA_SINH = { THOI_KY, soTk, moDuoc, gioiHan, laNhaSinh, hangToiDa, laQuan, choODv, mocNha, kiemXep, tienDo, tinhRa, huy };
  if (typeof module !== "undefined" && module.exports) module.exports = goc.KC_DT_NHA_SINH;
})(typeof window !== "undefined" ? window : globalThis);
// 01/12/2026 - BƯỚC: TC_D12C3 (tạo)
