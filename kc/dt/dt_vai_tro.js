// ================================================================
// FILE: dt/dt_vai_tro.js
// CHỨC NĂNG: LÕI THUẦN XÉT VAI TRÒ CÔNG / THỦ & CỬA SỔ TẤN CÔNG (TC_D12C5b;
//            đặc tả repo_rieng dau_truong_tri_thuc/dac_ta_chien_dau_tgt.md mục 4.1, 7).
//            - Luật Q1 (chủ dự án chốt 07/12/2026): lính của bên nào ra đòn đánh trước mở
//              cuộc giao chiến thì bên đó là bên Công ("cong"), bên bị đánh là bên Thủ ("thu").
//            - Cửa sổ tấn công giữ nguyên vai trò suốt đợt đánh và tự đóng sau
//              vaiTro.ngatGiaoChienGiay (mặc định 8 giây) không có đòn giữa hai đội.
//            - Không DOM, không Math.random, chạy được trong Node và trình duyệt.
// HÀM KHAI RA (goc.KC_DT_VAI_TRO; node: module.exports):
//   tao(chTranDau, nhipMs) -> {
//     ghiNhan(benDanh, doiDanh, benNhan, doiNhan, tick, tuyChon?) -> cuaSo | null,
//     xet(benId, doiId, tick) -> { vaiTro: "cong" | "thu" | null, trongCuaSo: bool, cuaSo: object | null },
//     dongCuaSoHetHan(tick) -> number,
//     tatCa(tick) -> [cuaSo]
//   }
//   xacDinhNha(benDanh, doiDanh, dsDonVi, dsCongTrinh, banKinhNha) -> bool (nhánh dự phòng vùng nhà)
// BƯỚC: TC_D12C5b - NGÀY: 08/12/2026 13:56
// ================================================================
(function (goc) {
  "use strict";

  const so = (v, md) => (typeof v === "number" && isFinite(v) ? v : md);
  const nguyen = (v, md) => Math.floor(so(v, md));

  function xacDinhTrongVungNha(viTriDanh, doiNhan, dsCongTrinh, banKinhNha) {
    if (!viTriDanh || !Array.isArray(dsCongTrinh)) return false;
    const bk2 = Math.pow(Math.max(1, so(banKinhNha, 12)), 2);
    const dx = so(viTriDanh.x, 0), dz = so(viTriDanh.z, 0);
    for (let i = 0; i < dsCongTrinh.length; i++) {
      const c = dsCongTrinh[i];
      if (!c || c.hp <= 0 || c.doi !== doiNhan) continue;
      const cx = (c.ox || 0) + (c.rong || 1) / 2;
      const cz = (c.oz || 0) + (c.sau || 1) / 2;
      const kc2 = (dx - cx) * (dx - cx) + (dz - cz) * (dz - cz);
      if (kc2 <= bk2) return true;
    }
    return false;
  }

  function tao(chTranDau, nhipMs) {
    const chVt = (chTranDau && chTranDau.vaiTro) || {};
    const danhTruocLaCong = typeof chVt.danhTruocLaCong === "boolean" ? chVt.danhTruocLaCong : true;
    const ngatGiay = Math.max(0.5, so(chVt.ngatGiaoChienGiay, 8));
    const banKinhNha = Math.max(2, so(chVt.banKinhNha, 12));
    const nhip = Math.max(20, nguyen(nhipMs, 100));
    const ngatTick = Math.max(1, Math.floor((ngatGiay * 1000) / nhip));

    const cuaSo = Object.create(null); // "doiNho_doiLon" -> { doiCong, doiThu, benCongDau, benThuDau, tickMo, tickCuoi }

    function khoaCap(doiA, doiB) {
      const d1 = Math.min(doiA, doiB), d2 = Math.max(doiA, doiB);
      return d1 + "_" + d2;
    }

    function conHieuLuc(cs, tick) {
      return !!cs && (tick - cs.tickCuoi) <= ngatTick;
    }

    function ghiNhan(benDanh, doiDanh, benNhan, doiNhan, tick, tuyChon) {
      if (benDanh == null || benNhan == null || doiDanh == null || doiNhan == null) return null;
      if (doiDanh === doiNhan) return null;
      const t = Math.max(0, nguyen(tick, 0));
      const k = khoaCap(doiDanh, doiNhan);
      const cu = cuaSo[k];

      if (!cu || !conHieuLuc(cu, t)) {
        let doiCong = doiDanh, doiThu = doiNhan, benCongDau = benDanh, benThuDau = benNhan;
        // Nhánh dự phòng nếu bật chế độ phân vai theo vùng nhà (danhTruocLaCong = false)
        if (!danhTruocLaCong && tuyChon && tuyChon.trongVungNhaDanh && !tuyChon.trongVungNhaNhan) {
          doiCong = doiNhan; doiThu = doiDanh; benCongDau = benNhan; benThuDau = benDanh;
        }
        cuaSo[k] = {
          doiCong,
          doiThu,
          benCongDau,
          benThuDau,
          tickMo: t,
          tickCuoi: t
        };
      } else {
        cu.tickCuoi = t;
      }
      return cuaSo[k];
    }

    function xet(benId, doiId, tick) {
      if (benId == null || doiId == null) return { vaiTro: null, trongCuaSo: false, cuaSo: null };
      const t = Math.max(0, nguyen(tick, 0));
      const keys = Object.keys(cuaSo);
      let csCong = null, csThu = null;
      for (let i = 0; i < keys.length; i++) {
        const cs = cuaSo[keys[i]];
        if (!conHieuLuc(cs, t)) continue;
        if (cs.doiCong === doiId && (!csCong || cs.tickCuoi > csCong.tickCuoi)) csCong = cs;
        if (cs.doiThu === doiId && (!csThu || cs.tickCuoi > csThu.tickCuoi)) csThu = cs;
      }
      if (csCong) return { vaiTro: "cong", trongCuaSo: true, cuaSo: Object.assign({}, csCong) };
      if (csThu) return { vaiTro: "thu", trongCuaSo: true, cuaSo: Object.assign({}, csThu) };
      return { vaiTro: null, trongCuaSo: false, cuaSo: null };
    }

    function dongCuaSoHetHan(tick) {
      const t = Math.max(0, nguyen(tick, 0));
      const keys = Object.keys(cuaSo);
      let daXoa = 0;
      for (let i = 0; i < keys.length; i++) {
        if (!conHieuLuc(cuaSo[keys[i]], t)) {
          delete cuaSo[keys[i]];
          daXoa++;
        }
      }
      return daXoa;
    }

    function tatCa(tick) {
      const t = Math.max(0, nguyen(tick, 0));
      const kq = [];
      const keys = Object.keys(cuaSo);
      for (let i = 0; i < keys.length; i++) {
        if (conHieuLuc(cuaSo[keys[i]], t)) kq.push(Object.assign({}, cuaSo[keys[i]]));
      }
      return kq;
    }

    return {
      danhTruocLaCong,
      banKinhNha,
      ngatTick,
      ghiNhan,
      xet,
      dongCuaSoHetHan,
      tatCa
    };
  }

  const API = { tao, xacDinhTrongVungNha };
  goc.KC_DT_VAI_TRO = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
// 08/12/2026 13:56 - BƯỚC: TC_D12C5b
