// ================================================================
// FILE: dt/dt_vinh_quang.js
// CHỨC NĂNG: LÕI THUẦN TÍNH ĐIỂM VINH QUANG trong trận thời gian thực (TC_D12C5a;
//            đặc tả repo_rieng dau_truong_tri_thuc/dac_ta_chien_dau_tgt.md mục 2.4 + 7).
//            Hai loại điểm riêng cho từng người chơi (2..8 bên):
//              - hienHuu: gắn với nông dân, lính, công trình ĐANG CÒN trên sân (tăng khi sinh/xây xong, giảm khi bị diệt/phá).
//              - tichLuy: thành quả đã đạt (khai thác tài nguyên thực, nâng cấp, đền thờ, thánh vật, khám phá, tiêu diệt ĐỐI PHƯƠNG);
//                         KHÔNG BAO GIỜ TRỪ.
//              - tong = hienHuu + tichLuy (Q10 chủ dự án chốt 07/12/2026: so ngưỡng thắng bằng tổng hai loại điểm).
//            RÀNG BUỘC HỢP ĐỒNG:
//              - Không đổi máu, không đổi tài nguyên, không đọc đồng hồ hay ngẫu nhiên.
//              - Không cộng tích luỹ khi tự diệt quân/nhà của chính mình hoặc đồng đội cùng đội (đạn lan xe bắn đá).
//              - Cảm hoá đổi phe: bên cũ mất hiện hữu, bên mới được hiện hữu, KHÔNG cộng tích luỹ.
//              - Mọi con số đọc từ khối vinhQuang của cau_hinh_tran_dau.json (đã trộn Quản trị).
// BƯỚC: TC_D12C5a - NGÀY: 07/12/2026 16:56
// ================================================================
(function (goc) {
  "use strict";

  const so = (v, md) => (typeof v === "number" && isFinite(v) ? v : md);
  const nguyen = (v, md) => Math.floor(so(v, md));

  function layChVinhQuang(chTranDau) {
    return (chTranDau && chTranDau.vinhQuang) ? chTranDau.vinhQuang : (chTranDau || {});
  }

  function diemHienHuuDonVi(vq, loai) {
    const bang = (vq && vq.hienHuu && vq.hienHuu.donVi) || {};
    return Math.max(0, nguyen(bang[loai], 0));
  }

  function diemHienHuuCongTrinh(vq, loaiCt) {
    const bang = (vq && vq.hienHuu && vq.hienHuu.congTrinh) || {};
    return Math.max(0, nguyen(bang[loaiCt], 0));
  }

  function tao(chTranDau, dsBen) {
    const vq = layChVinhQuang(chTranDau);
    const benMap = Object.create(null);

    function damBaoBen(id, doi) {
      const k = String(id);
      if (!benMap[k]) {
        benMap[k] = {
          id,
          doi: doi != null ? doi : id,
          hienHuu: 0,
          tichLuy: 0,
          sanLuong: Object.create(null),
          mocDaTinh: Object.create(null),
          nangCapDaTinh: Object.create(null),
          vungDaMo: Object.create(null)
        };
      } else if (doi != null) {
        benMap[k].doi = doi;
      }
      return benMap[k];
    }

    (dsBen || []).forEach(b => {
      if (b && typeof b === "object") damBaoBen(b.id, b.doi);
      else if (b != null) damBaoBen(b, b);
    });

    function congHienHuu(benId, d) {
      if (d <= 0) return;
      const b = damBaoBen(benId);
      b.hienHuu += d;
    }

    function truHienHuu(benId, d) {
      if (d <= 0) return;
      const b = damBaoBen(benId);
      b.hienHuu = Math.max(0, b.hienHuu - d);
    }

    function congTichLuy(benId, d) {
      if (d <= 0) return;
      const b = damBaoBen(benId);
      b.tichLuy += d;
    }

    function laDoiPhuong(benA, benB) {
      if (benA == null || benB == null || String(benA) === String(benB)) return false;
      const a = damBaoBen(benA), b = damBaoBen(benB);
      return a.doi !== b.doi;
    }

    // Xử lý một sự kiện điểm Vinh quang; trả về số điểm thay đổi (để kiểm thử / ghi nhật ký nếu cần)
    function apSuKien(sk) {
      if (!sk || !sk.kieu) return null;
      const k = sk.kieu;

      if (k === "sinh_xong") {
        const d = diemHienHuuDonVi(vq, sk.loai);
        congHienHuu(sk.ben, d);
        return { ben: sk.ben, hienHuu: d, tichLuy: 0 };
      }

      if (k === "xay_xong") {
        const d = diemHienHuuCongTrinh(vq, sk.loai);
        congHienHuu(sk.ben, d);
        let tl = 0;
        if (sk.loai === "den_tho") {
          tl = Math.max(0, nguyen(vq.denTho && vq.denTho.xayXong, 0));
          congTichLuy(sk.ben, tl);
        }
        return { ben: sk.ben, hienHuu: d, tichLuy: tl };
      }

      if (k === "bi_diet" || k === "bi_pha") {
        const d = k === "bi_diet" ? diemHienHuuDonVi(vq, sk.loai) : diemHienHuuCongTrinh(vq, sk.loai);
        truHienHuu(sk.benMat, d);
        let tl = 0;
        if (sk.benGayRa != null && laDoiPhuong(sk.benGayRa, sk.benMat)) {
          tl = d;
          congTichLuy(sk.benGayRa, tl);
        }
        return { benMat: sk.benMat, truHienHuu: d, benGayRa: sk.benGayRa, congTichLuy: tl };
      }

      if (k === "doi_phe") {
        const d = sk.laCongTrinh ? diemHienHuuCongTrinh(vq, sk.loai) : diemHienHuuDonVi(vq, sk.loai);
        truHienHuu(sk.benCu, d);
        congHienHuu(sk.benMoi, d);
        // Không cộng tích luỹ (mục 2.4: chống đổi qua đổi lại kiếm điểm)
        return { benCu: sk.benCu, benMoi: sk.benMoi, chuyenHienHuu: d, tichLuy: 0 };
      }

      if (k === "khai_thac") {
        const luong = Math.max(0, nguyen(sk.soLuong, 0));
        if (luong <= 0 || !sk.taiNguyen) return { ben: sk.ben, hienHuu: 0, tichLuy: 0 };
        const b = damBaoBen(sk.ben);
        const moiLuong = Math.max(1, nguyen(vq.taiNguyen && vq.taiNguyen.moiLuong, 100));
        const diemMoiMoc = Math.max(0, nguyen(vq.taiNguyen && vq.taiNguyen.diem && vq.taiNguyen.diem[sk.taiNguyen], 0));
        b.sanLuong[sk.taiNguyen] = (b.sanLuong[sk.taiNguyen] || 0) + luong;
        const mocMoi = Math.floor(b.sanLuong[sk.taiNguyen] / moiLuong);
        const mocCu = b.mocDaTinh[sk.taiNguyen] || 0;
        let tl = 0;
        if (mocMoi > mocCu && diemMoiMoc > 0) {
          tl = (mocMoi - mocCu) * diemMoiMoc;
          b.tichLuy += tl;
        }
        b.mocDaTinh[sk.taiNguyen] = mocMoi;
        return { ben: sk.ben, hienHuu: 0, tichLuy: tl };
      }

      if (k === "nang_cap") {
        const b = damBaoBen(sk.ben);
        const ma = String(sk.ma || sk.bac || "");
        if (!ma || b.nangCapDaTinh[ma]) return { ben: sk.ben, hienHuu: 0, tichLuy: 0 };
        b.nangCapDaTinh[ma] = 1;
        const d = Math.max(0, nguyen(vq.nangCap && vq.nangCap[sk.bac || "co_ban"], 0));
        b.tichLuy += d;
        return { ben: sk.ben, hienHuu: 0, tichLuy: d };
      }

      if (k === "chu_ky") {
        // Mỗi chu kỳ (mặc định 3 giây): cộng điểm cho các đền thờ còn đứng và thánh vật đang có chủ
        const dDen = Math.max(0, nguyen(vq.denTho && vq.denTho.moiChuKy, 0));
        const dTv = Math.max(0, nguyen(vq.thanhVat && vq.thanhVat.moiChuKy, 0));
        (sk.dsDenTho || []).forEach(benId => { if (benId != null) congTichLuy(benId, dDen); });
        (sk.dsThanhVat || []).forEach(benId => { if (benId != null) congTichLuy(benId, dTv); });
        return { denTho: (sk.dsDenTho || []).length * dDen, thanhVat: (sk.dsThanhVat || []).length * dTv };
      }

      if (k === "kham_pha") {
        const b = damBaoBen(sk.ben);
        const mv = String(sk.vungId);
        if (!mv || b.vungDaMo[mv]) return { ben: sk.ben, hienHuu: 0, tichLuy: 0 };
        b.vungDaMo[mv] = 1;
        const d = Math.max(0, nguyen(vq.khamPha && vq.khamPha.diemMoiVung, 0));
        b.tichLuy += d;
        return { ben: sk.ben, hienHuu: 0, tichLuy: d };
      }

      return null;
    }

    function diem(benId) {
      const b = damBaoBen(benId);
      return { hienHuu: b.hienHuu, tichLuy: b.tichLuy, tong: b.hienHuu + b.tichLuy };
    }

    function tatCa() {
      const kq = {};
      Object.keys(benMap).sort((a, b) => Number(a) - Number(b)).forEach(k => {
        const b = benMap[k];
        kq[k] = {
          id: b.id,
          doi: b.doi,
          hienHuu: b.hienHuu,
          tichLuy: b.tichLuy,
          tong: b.hienHuu + b.tichLuy,
          sanLuong: Object.assign({}, b.sanLuong)
        };
      });
      return kq;
    }

    return { apSuKien, diem, tatCa, diemHienHuuDonVi: l => diemHienHuuDonVi(vq, l), diemHienHuuCongTrinh: l => diemHienHuuCongTrinh(vq, l) };
  }

  const API = { tao, diemHienHuuDonVi, diemHienHuuCongTrinh };
  goc.KC_DT_VINH_QUANG = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
// 07/12/2026 16:56 - BƯỚC: TC_D12C5a
