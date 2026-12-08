// ================================================================
// FILE: dt/dt_hieu_ung.js
// CHỨC NĂNG: LÕI THUẦN ĐỔI KẾT QUẢ TRẢ LỜI THÀNH HIỆU ỨNG TRẬN THỜI GIAN THỰC (TC_D12C5b;
//            đặc tả repo_rieng dau_truong_tri_thuc/dac_ta_chien_dau_tgt.md mục 4.2, 7).
//            - Công đúng => tung phép ngay ({ kieu: "tung_phep" }); Công sai/hết giờ => không gì (phanPhe = 0).
//            - Thủ đúng trong cửa sổ tấn công => xác suất xacSuatTang (0,6) tăng thủ +25 % trong 8 giây.
//            - Thủ đúng ngoài cửa sổ tấn công => không gì.
//            - Thủ sai (không phải hết giờ) => xác suất xacSuatXau (0,3) giảm thủ -15 % trong 8 giây.
//            - Không tự gọi Math.random (nhận xác suất đã tung từ máy chủ/rng), không sửa máu trực tiếp.
// HÀM KHAI RA (goc.KC_DT_HIEU_UNG; node: module.exports):
//   tinh({ vaiTro, trongCuaSo, dung, hetGio, xacSuatTung }, chTranDau) -> [hiệu ứng]
//   taoSuKienTran(benId, dsHieuUng, opts?) -> [sự kiện gửi tran.guiSuKien]
// BƯỚC: TC_D12C5b - NGÀY: 08/12/2026 13:56
// ================================================================
(function (goc) {
  "use strict";

  const so = (v, md) => (typeof v === "number" && isFinite(v) ? v : md);

  function tinh(vao, chTranDau) {
    const v = vao || {};
    const td = chTranDau || {};
    const pt = td.phongThu || {};
    const phanPhe = (td.phep && td.phep.phanPhe) || {};
    const vaiTro = v.vaiTro === "cong" || v.vaiTro === "thu" ? v.vaiTro : null;
    const trongCuaSo = v.trongCuaSo !== false;
    const dung = !!v.dung;
    const hetGio = !!v.hetGio;
    const roll = Math.max(0, Math.min(0.999999999, so(v.xacSuatTung, 0.5)));

    if (!vaiTro) return [];

    if (vaiTro === "cong") {
      if (dung) return [{ kieu: "tung_phep" }];
      const xsPhan = Math.max(0, Math.min(1, so(phanPhe.xacSuat, 0)));
      if (!hetGio && xsPhan > 0 && roll < xsPhan) {
        return [{ kieu: "bua", loaiPhep: "giam_thu", giam: so(pt.giam, 0.15), giay: so(pt.giayXau, 8) }];
      }
      return [];
    }

    // Bên thủ (bảng 4.2)
    if (hetGio) return [];
    if (dung) {
      if (!trongCuaSo) return [];
      const xsTang = Math.max(0, Math.min(1, so(pt.xacSuatTang, 0.6)));
      if (roll < xsTang) {
        return [{
          kieu: "bua",
          loaiPhep: "tang_thu",
          tang: Math.max(0.05, Math.min(0.8, so(pt.tang, 0.25))),
          giay: Math.max(1, so(pt.giay, 8))
        }];
      }
      return [];
    }

    const xsXau = Math.max(0, Math.min(1, so(pt.xacSuatXau, 0.3)));
    if (roll < xsXau) {
      return [{
        kieu: "bua",
        loaiPhep: "giam_thu",
        giam: Math.max(0.05, Math.min(0.8, so(pt.giam, 0.15))),
        giay: Math.max(1, so(pt.giayXau, 8))
      }];
    }
    return [];
  }

  function taoSuKienTran(benId, dsHieuUng, opts) {
    if (benId == null || !Array.isArray(dsHieuUng) || !dsHieuUng.length) return [];
    const o = opts || {};
    const hu = o.phepChon || null;
    const ds = [];

    for (let i = 0; i < dsHieuUng.length; i++) {
      const h = dsHieuUng[i];
      if (!h) continue;
      if (h.kieu === "tung_phep") {
        const kieuPhep = hu && hu.kieu ? hu.kieu : "tang_cong";
        if (kieuPhep === "tang_cong") {
          ds.push({ kieu: "phep", ben: benId, loaiPhep: "tang_cong", heSo: Math.max(1.05, so(hu && hu.heSo, 1.3)), giay: Math.max(1, so(hu && hu.giay, 8)) });
        } else if (kieuPhep === "tang_thu") {
          const tang = hu && hu.tang != null ? so(hu.tang, 0.4) : Math.max(0.1, Math.min(0.8, 1 - so(hu && hu.heSo, 0.4)));
          ds.push({ kieu: "phep", ben: benId, loaiPhep: "tang_thu", tang, giay: Math.max(1, so(hu && hu.giay, 8)) });
        } else if (kieuPhep === "hoi_mau") {
          ds.push({ kieu: "phep", ben: benId, loaiPhep: "hoi_mau", tiLe: Math.max(0.05, so(hu && hu.tiLe, 0.25)), phamVi: so(o.phamVi, 6), x: o.x, z: o.z });
        } else if (kieuPhep === "sat_thuong") {
          const st = Math.max(10, Math.round(so(o.satThuong, Math.round(160 * so(hu && hu.tiLe, 0.22)))));
          ds.push({ kieu: "phep", ben: benId, loaiPhep: "sat_thuong", satThuong: st, phamVi: so(o.phamVi, 3.5), x: o.x, z: o.z });
        }
      } else if (h.kieu === "bua") {
        if (h.loaiPhep === "tang_thu") {
          ds.push({ kieu: "phep", ben: benId, loaiPhep: "tang_thu", tang: so(h.tang, 0.25), giay: so(h.giay, 8) });
        } else if (h.loaiPhep === "giam_thu") {
          ds.push({ kieu: "phep", ben: benId, loaiPhep: "giam_thu", giam: so(h.giam, 0.15), giay: so(h.giay, 8) });
        }
      }
    }
    return ds;
  }

  const API = { tinh, taoSuKienTran };
  goc.KC_DT_HIEU_UNG = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
// 08/12/2026 13:56 - BƯỚC: TC_D12C5b
