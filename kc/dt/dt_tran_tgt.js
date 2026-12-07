// ================================================================
// FILE: dt/dt_tran_tgt.js
// CHỨC NĂNG: LÕI MÔ PHỎNG TRẬN THỜI GIAN THỰC TẤT ĐỊNH 2-8 BÊN (TC_D12C5a;
//            đặc tả repo_rieng dau_truong_tri_thuc/dac_ta_chien_dau_tgt.md mục 0-8;
//            dac_ta_quan.md mục 2, 3, 6).
//            - Chạy theo tick cố định tran.nhipMs (100 ms), tách hoàn toàn khỏi khung hình vẽ.
//            - Cùng trạng thái đầu / hạt giống + cùng danh sách sự kiện => CÙNG KẾT QUẢ TỪNG CON SỐ
//              trên Node và mọi trình duyệt (xorshift32, toạ độ điểm cố định 1/1000 ô, isqrt nguyên,
//              thứ tự xử lý đơn vị / công trình cố định theo id tăng dần).
//            - RÀNG BUỘC HỢP ĐỒNG:
//                + Không đọc đồng hồ thật (Date.now / performance.now), không Math.random, không biết câu hỏi, không vẽ.
//                + Không tự tính điểm Vinh quang (mọi điểm uỷ quyền cho dt_vinh_quang.js).
//                + Chỉ số & sát thương đơn vị / công trình / đạn lan gọi từ nguồn duy nhất dt_quan.js.
//                + Đạn lan xe bắn đá gây mất máu như nhau cho mọi quân trong phamViLan, không phân biệt địch ta.
//                + Q1 (chủ dự án chốt 07/12/2026): lính của bên nào đánh trước mở giao chiến là bên Công, bên bị đánh là Thủ.
// BƯỚC: TC_D12C5a - NGÀY: 07/12/2026 17:02
// ================================================================
(function (goc) {
  "use strict";

  const so = (v, md) => (typeof v === "number" && isFinite(v) ? v : md);
  const nguyen = (v, md) => Math.floor(so(v, md));
  const r0 = x => Math.floor(x + 0.5);

  function layPhuThuoc() {
    if (!goc.KC_DT_LUOI && typeof require === "function") require("./dt_luoi.js");
    const L = goc.KC_DT_LUOI || null;
    const Q = goc.KC_DT_QUAN || (typeof require === "function" ? require("./dt_quan.js") : null);
    const BD = goc.KC_DT_BAN_DO_TRAN || (typeof require === "function" ? require("./dt_ban_do_tran.js") : null);
    const KT = goc.KC_DT_KINH_TE_TRAN || (typeof require === "function" ? require("./dt_kinh_te_tran.js") : null);
    const VQ = goc.KC_DT_VINH_QUANG || (typeof require === "function" ? require("./dt_vinh_quang.js") : null);
    const TN = goc.KC_DT_TAM_NHIN || (typeof require === "function" ? require("./dt_tam_nhin.js") : null);
    const LT = goc.KC_DT_LUAT_THANG || (typeof require === "function" ? require("./dt_luat_thang.js") : null);
    return { L, Q, BD, KT, VQ, TN, LT };
  }

  const LOAI_LINH_DEM_LOAI = ["bo_binh", "cung_binh", "ki_binh", "xe_pha_cua", "xe_ban_da", "thay_hoi_mau"];

  function tao(dauVao, chChung, chTranDau, dsSuKienBanDau) {
    const { L, Q: QMod, BD, KT, VQ, TN, LT } = layPhuThuoc();
    if (!L || !QMod || !BD || !KT || !VQ || !TN || !LT) {
      throw new Error("Thiếu module phụ thuộc của dt_tran_tgt.js");
    }
    const DON_VI_O = BD.DON_VI_O;
    const isqrt = BD.isqrt;

    const ch = chChung || {};
    const td = chTranDau || {};
    const chTran = td.tran || {};
    const nhipMs = Math.max(20, nguyen(chTran.nhipMs, 100));
    const tickTre = Math.max(0, nguyen(chTran.tickTre, 10));
    const cheDoThang = LT.chuanCheDo((dauVao && dauVao.cheDoThang) || chTran.cheDoThang);

    // Dựng trạng thái đầu nếu dauVao chưa phải là bản đồ đã dựng
    const tt = (dauVao && Array.isArray(dauVao.dsBen) && dauVao.luoi && Array.isArray(dauVao.dsCongTrinh))
      ? dauVao
      : BD.dung(dauVao || {}, ch, td);

    const rng = BD.taoRng(tt.trangThaiRng || tt.hatGiong || 1);
    const Q = QMod.tao(QMod.gom(ch, td));
    const kinhTe = KT.tao(tt, ch, td);
    const vinhQuang = VQ.tao(td, tt.dsBen);
    const tamNhin = TN.tao(tt.rong, tt.cao, tt.dsBen, ch, { danhTatCa: tt.danhTatCa });

    // Ghi nhận điểm Vinh quang hiện hữu của tài sản khởi đầu (Nhà chính + nông dân đầu)
    for (let i = 0; i < tt.dsCongTrinh.length; i++) {
      const c = tt.dsCongTrinh[i];
      if (c.hp > 0 && c.xong) vinhQuang.apSuKien({ kieu: "xay_xong", ben: c.ben, loai: c.loai });
    }
    for (let i = 0; i < tt.dsDonVi.length; i++) {
      const u = tt.dsDonVi[i];
      if (u.hp > 0) vinhQuang.apSuKien({ kieu: "sinh_xong", ben: u.ben, loai: u.loai });
    }

    let tick = 0;
    let ketQua = null;
    let tamNhinBan = true;
    let tickHoatDongCuoi = 0; // tick gần nhất có sát thương / khai thác / xây xong / sinh xong
    let sttSuKien = 1;
    const hangSuKien = [];
    const hieuUngBen = Object.create(null); // benId -> { cong: [{heSo, denTick}], thu: [{heSo, denTick}] }
    const cuaSoGiaoChien = Object.create(null); // "doiNho_doiLon" -> { doiCong, doiThu, benCongDau, benThuDau, tickMo, tickCuoi }
    const camHoaMap = Object.create(null); // khoaMucTieu ("dv:1" | "ct:2") -> { thayId, benThay, diemMili }

    tt.dsBen.forEach(b => {
      hieuUngBen[String(b.id)] = { cong: [], thu: [] };
    });

    function timBen(benId) {
      for (let i = 0; i < tt.dsBen.length; i++) if (tt.dsBen[i].id === benId) return tt.dsBen[i];
      return null;
    }

    function timDv(id) {
      for (let i = 0; i < tt.dsDonVi.length; i++) if (tt.dsDonVi[i].id === id) return tt.dsDonVi[i];
      return null;
    }

    function timCt(id) {
      for (let i = 0; i < tt.dsCongTrinh.length; i++) if (tt.dsCongTrinh[i].id === id) return tt.dsCongTrinh[i];
      return null;
    }

    function cungDoi(benA, benB) {
      if (benA === benB) return true;
      const a = timBen(benA), b = timBen(benB);
      if (!a || !b) return false;
      return a.doi === b.doi;
    }

    function guiSuKien(sk, datTickTrucTiep) {
      if (!sk || !sk.kieu) return null;
      const banSao = Object.assign({}, sk);
      if (Array.isArray(sk.dsDv)) banSao.dsDv = sk.dsDv.slice();
      if (Array.isArray(sk.dsNongDanId)) banSao.dsNongDanId = sk.dsNongDanId.slice();
      if (datTickTrucTiep && typeof banSao.tick === "number") {
        banSao.tick = Math.max(tick, Math.floor(banSao.tick));
      } else if (typeof banSao.tick === "number") {
        banSao.tick = Math.max(tick + 1, Math.floor(banSao.tick));
      } else {
        banSao.tick = tick + tickTre;
      }
      banSao._stt = sttSuKien++;
      const cuoi = hangSuKien.length > 0 ? hangSuKien[hangSuKien.length - 1] : null;
      hangSuKien.push(banSao);
      if (cuoi && banSao.tick < cuoi.tick) {
        hangSuKien.sort((a, b) => (a.tick - b.tick) || (a._stt - b._stt));
      }
      return banSao.tick;
    }

    if (Array.isArray(dsSuKienBanDau)) {
      dsSuKienBanDau.forEach(sk => guiSuKien(sk, true));
    }

    // Cập nhật tầm nhìn lần đầu & kiểm tra vùng khám phá tick 0
    function capNhatTamNhinVaKhamPha(ra) {
      const mapNc = {};
      tt.dsBen.forEach(b => { mapNc[b.id] = !!b.nangCapBanDo; });
      tamNhin.capNhat(tt.dsDonVi, tt.dsCongTrinh, mapNc);
      tamNhinBan = false;

      for (let i = 0; i < tt.dsVungKhamPha.length; i++) {
        const v = tt.dsVungKhamPha[i];
        for (let b = 0; b < tt.dsBen.length; b++) {
          const ben = tt.dsBen[b];
          if (ben.daLoai) continue;
          if (tamNhin.thayO(ben.id, v.ox, v.oz)) {
            const kq = vinhQuang.apSuKien({ kieu: "kham_pha", ben: ben.id, vungId: v.id });
            if (kq && kq.tichLuy > 0 && ra) {
              ra.push({ tick, kieu: "kham_pha", ben: ben.id, vungId: v.id, diem: kq.tichLuy });
            }
          }
        }
      }
    }

    capNhatTamNhinVaKhamPha(null);

    function heSoBua(benId, loaiBua) {
      const ds = (hieuUngBen[String(benId)] && hieuUngBen[String(benId)][loaiBua]) || [];
      let hs = 1;
      for (let i = 0; i < ds.length; i++) {
        if (tick < ds[i].denTick) hs *= ds[i].heSo;
      }
      return hs;
    }

    function themBua(benId, loaiBua, heSo, giay) {
      const o = hieuUngBen[String(benId)];
      if (!o || !o[loaiBua]) return;
      const toiDaChong = Math.max(1, nguyen(td.phongThu && td.phongThu.toiDaChong, 2));
      o[loaiBua] = o[loaiBua].filter(x => tick < x.denTick);
      const denTick = tick + Math.max(1, Math.floor((so(giay, 8) * 1000) / nhipMs));
      if (o[loaiBua].length >= toiDaChong) o[loaiBua].shift();
      o[loaiBua].push({ heSo: so(heSo, 1), denTick });
    }

    // Q1 (chủ dự án chốt 07/12/2026): lính của bên nào đánh trước mở giao chiến là Công, bên bị đánh là Thủ
    function ghiNhanGiaoChien(benDanh, benNhan) {
      const a = timBen(benDanh), b = timBen(benNhan);
      if (!a || !b || a.doi === b.doi) return;
      const d1 = Math.min(a.doi, b.doi), d2 = Math.max(a.doi, b.doi);
      const khoa = d1 + "_" + d2;
      const ngatTick = Math.max(1, Math.floor((so(td.vaiTro && td.vaiTro.ngatGiaoChienGiay, 8) * 1000) / nhipMs));
      const cu = cuaSoGiaoChien[khoa];
      if (!cu || (tick - cu.tickCuoi) > ngatTick) {
        cuaSoGiaoChien[khoa] = {
          doiCong: a.doi,
          doiThu: b.doi,
          benCongDau: benDanh,
          benThuDau: benNhan,
          tickMo: tick,
          tickCuoi: tick
        };
      } else {
        cu.tickCuoi = tick;
      }
    }

    function vaiTro(benId) {
      const b = timBen(benId);
      if (!b || b.daLoai) return null;
      const ngatTick = Math.max(1, Math.floor((so(td.vaiTro && td.vaiTro.ngatGiaoChienGiay, 8) * 1000) / nhipMs));
      let laCong = false, laThu = false;
      const keys = Object.keys(cuaSoGiaoChien);
      for (let i = 0; i < keys.length; i++) {
        const cs = cuaSoGiaoChien[keys[i]];
        if ((tick - cs.tickCuoi) > ngatTick) continue;
        if (cs.doiCong === b.doi) laCong = true;
        if (cs.doiThu === b.doi) laThu = true;
      }
      if (laCong) return "cong";
      if (laThu) return "thu";
      return null;
    }

    // Áp một lệnh / sự kiện đến hạn ở tick hiện tại
    function apLenh(sk, ra) {
      const k = sk.kieu;
      const ben = sk.ben != null ? timBen(sk.ben) : null;

      if (k === "dau_hang" && ben && !ben.daLoai) {
        ben.dauHang = true;
        ra.push({ tick, kieu: "dau_hang", ben: ben.id });
        return;
      }

      if (ben && ben.daLoai) return;

      if (k === "di" || k === "tien_danh" || k === "giu" || k === "ve" || k === "theo" || k === "gac" || k === "danh") {
        const dsId = Array.isArray(sk.dsDv) ? sk.dsDv : (sk.dvId != null ? [sk.dvId] : []);
        const txm = sk.x != null ? Math.max(500, Math.min(tt.rong * DON_VI_O - 500, Math.floor(sk.x * DON_VI_O))) : null;
        const tzm = sk.z != null ? Math.max(500, Math.min(tt.cao * DON_VI_O - 500, Math.floor(sk.z * DON_VI_O))) : null;
        for (let i = 0; i < dsId.length; i++) {
          const u = timDv(dsId[i]);
          if (!u || u.hp <= 0 || (ben && u.ben !== ben.id)) continue;
          if (u.loai === "nong_dan") u.viec = null;
          if (k === "di" && txm != null && tzm != null) {
            u.lenh = { kieu: "di", txm, tzm };
          } else if (k === "tien_danh" && txm != null && tzm != null) {
            u.lenh = { kieu: "tien_danh", txm, tzm };
          } else if (k === "giu") {
            u.lenh = { kieu: "giu", neoXm: u.xm, neoZm: u.zm };
          } else if (k === "theo" && sk.biaDvId != null) {
            u.lenh = { kieu: "theo", biaDvId: sk.biaDvId };
          } else if (k === "gac" && sk.biaCtId != null) {
            u.lenh = { kieu: "gac", biaCtId: sk.biaCtId };
          } else if (k === "ve") {
            const nc = tt.dsCongTrinh.find(c => c.ben === u.ben && c.hp > 0 && c.loai === "leu");
            if (nc) u.lenh = { kieu: "di", txm: (nc.ox + 1) * DON_VI_O, tzm: (nc.oz + 1) * DON_VI_O };
          } else if (k === "danh") {
            u.lenh = { kieu: "danh", mucTieuDvId: sk.mucTieuDvId || null, mucTieuCtId: sk.mucTieuCtId || null };
          }
        }
        return;
      }

      if (k === "doc_kinh" && ben) {
        const thay = timDv(sk.thayId);
        if (!thay || thay.hp <= 0 || thay.ben !== ben.id || thay.loai !== "thay_hoi_mau") return;
        thay.lenh = { kieu: "doc_kinh", mucTieuDvId: sk.mucTieuDvId || null, mucTieuCtId: sk.mucTieuCtId || null };
        return;
      }

      if (k === "xay" && ben) {
        const kq = kinhTe.datMongXay(ben.id, sk.loaiCt, sk.ox, sk.oz, sk.dsNongDanId);
        if (kq.ok) {
          tamNhinBan = true;
          ra.push({ tick, kieu: "dat_mong", ben: ben.id, ctId: kq.ct.id, loai: kq.ct.loai, ox: kq.ct.ox, oz: kq.ct.oz });
        }
        return;
      }

      if (k === "huy_xay" && ben) {
        const kq = kinhTe.huyXay(ben.id, sk.ctId);
        if (kq.ok) {
          tamNhinBan = true;
          ra.push({ tick, kieu: "huy_xay", ben: ben.id, ctId: sk.ctId });
        }
        return;
      }

      if (k === "giao_xay" && ben) {
        (sk.dsNongDanId || []).forEach(idNd => kinhTe.giaoXay(ben.id, idNd, sk.ctId));
        return;
      }

      if (k === "khai_thac" && ben) {
        const dsNd = Array.isArray(sk.dsNongDanId) ? sk.dsNongDanId : (sk.dvId != null ? [sk.dvId] : []);
        const laRuong = sk.ruongId != null;
        const mt = laRuong ? sk.ruongId : sk.nguonId;
        dsNd.forEach(idNd => kinhTe.giaoKhaiThac(ben.id, idNd, mt, laRuong));
        return;
      }

      if (k === "xep_sinh" && ben) {
        const kq = kinhTe.xepSinh(ben.id, sk.ctId, sk.loaiDv, sk.bienThe, sk.soLuong);
        if (kq.ok) ra.push({ tick, kieu: "xep_sinh", ben: ben.id, ctId: sk.ctId, loai: sk.loaiDv, so: kq.so });
        return;
      }

      if (k === "huy_sinh" && ben) {
        kinhTe.huySinh(ben.id, sk.ctId, sk.viTri);
        return;
      }

      if (k === "nang_cap_quan" && ben) {
        kinhTe.nangCapQuan(ben.id, sk.ctId, sk.loaiQuan);
        return;
      }

      if (k === "nang_cap_ban_do" && ben) {
        kinhTe.nangCapBanDo(ben.id, sk.ctId);
        return;
      }

      if (k === "phep" && ben) {
        // Cổng nhận phép từ bảng hỏi đáp (C5b / C5c): tăng công, tăng thủ, hồi máu, sát thương vùng / đơn
        const loaiPhep = sk.loaiPhep;
        if (loaiPhep === "tang_cong") {
          themBua(ben.id, "cong", so(sk.heSo, 1.3), so(sk.giay, 8));
        } else if (loaiPhep === "tang_thu") {
          themBua(ben.id, "thu", Math.max(0.2, 1 - so(sk.tang, 0.25)), so(sk.giay, 8));
        } else if (loaiPhep === "giam_thu") {
          themBua(ben.id, "thu", 1 + so(sk.giam, 0.15), so(sk.giay, 8));
        } else if (loaiPhep === "hoi_mau") {
          const tiLe = Math.max(0, so(sk.tiLe, 0.25));
          const cxm = sk.x != null ? Math.floor(sk.x * DON_VI_O) : null;
          const czm = sk.z != null ? Math.floor(sk.z * DON_VI_O) : null;
          const pvM = Math.floor(so(sk.phamVi, 6) * DON_VI_O);
          for (let i = 0; i < tt.dsDonVi.length; i++) {
            const u = tt.dsDonVi[i];
            if (u.hp <= 0 || !cungDoi(u.ben, ben.id)) continue;
            if (cxm != null) {
              const dx = u.xm - cxm, dz = u.zm - czm;
              if (isqrt(dx * dx + dz * dz) > pvM) continue;
            }
            u.hp = Math.min(u.toiDa, u.hp + Math.max(1, r0(u.toiDa * tiLe)));
          }
        } else if (loaiPhep === "sat_thuong") {
          const cxm = Math.floor(so(sk.x, tt.rong / 2) * DON_VI_O);
          const czm = Math.floor(so(sk.z, tt.cao / 2) * DON_VI_O);
          const pvM = Math.floor(so(sk.phamVi, 3) * DON_VI_O);
          const st = Math.max(1, nguyen(sk.satThuong, 35));
          for (let i = 0; i < tt.dsDonVi.length; i++) {
            const u = tt.dsDonVi[i];
            if (u.hp <= 0 || cungDoi(u.ben, ben.id)) continue;
            const dx = u.xm - cxm, dz = u.zm - czm;
            if (isqrt(dx * dx + dz * dz) <= pvM) {
              u.hp = Math.max(0, u.hp - st);
              u.nguoiHaCuoi = ben.id;
              tickHoatDongCuoi = tick;
              ghiNhanGiaoChien(ben.id, u.ben);
              ra.push({ tick, kieu: "sat_thuong_phep", nguồnBen: ben.id, dichDvId: u.id, satThuong: st });
            }
          }
        }
        ra.push({ tick, kieu: "phep", ben: ben.id, loaiPhep });
      }
    }

    function khoangCachDv(a, b) {
      const dx = a.xm - b.xm, dz = a.zm - b.zm;
      return isqrt(dx * dx + dz * dz);
    }

    function khoangCachToiCt(xm, zm, ct) {
      const x0 = ct.ox * DON_VI_O, z0 = ct.oz * DON_VI_O;
      const x1 = (ct.ox + ct.rong) * DON_VI_O, z1 = (ct.oz + ct.sau) * DON_VI_O;
      const gx = xm < x0 ? x0 : (xm > x1 ? x1 : xm);
      const gz = zm < z0 ? z0 : (zm > z1 ? z1 : zm);
      const dx = gx - xm, dz = gz - zm;
      return { kc: isqrt(dx * dx + dz * dz), gx, gz };
    }

    function buocDiChuyen(u, txm, tzm, tocDoGhiDe) {
      const oxCu = u.ox, ozCu = u.oz;
      const dx = txm - u.xm, dz = tzm - u.zm;
      const kc = isqrt(dx * dx + dz * dz);
      if (kc === 0) return 0;
      const toc = tocDoGhiDe != null ? tocDoGhiDe : so(u.chiSo.tocDo, 1.4);
      const buoc = Math.max(1, Math.floor((toc * DON_VI_O * nhipMs) / 1000));
      let nxm, nzm;
      if (kc <= buoc) {
        nxm = txm; nzm = tzm;
      } else {
        nxm = u.xm + Math.floor((dx * buoc) / kc);
        nzm = u.zm + Math.floor((dz * buoc) / kc);
      }
      nxm = Math.max(200, Math.min(tt.rong * DON_VI_O - 200, nxm));
      nzm = Math.max(200, Math.min(tt.cao * DON_VI_O - 200, nzm));
      u.xm = nxm; u.zm = nzm;
      u.ox = Math.floor(u.xm / DON_VI_O);
      u.oz = Math.floor(u.zm / DON_VI_O);
      if (u.ox !== oxCu || u.oz !== ozCu) tamNhinBan = true;
      return kc <= buoc ? 0 : (kc - buoc);
    }

    // Hệ số vòng chỉ huy (lính đứng cách Thủ lĩnh/tướng cùng bên <= banKinh ô)
    function heSoChiHuyCua(u) {
      if (u.loai === "thu_linh" || u.loai === "nong_dan" || u.loai === "thay_hoi_mau") return 0;
      const bkM = Math.floor(so(ch.quan && ch.quan.chiHuy && ch.quan.chiHuy.banKinh, 4) * DON_VI_O);
      let tot = 0;
      for (let i = 0; i < tt.dsDonVi.length; i++) {
        const tl = tt.dsDonVi[i];
        if (tl.hp <= 0 || tl.ben !== u.ben || tl.loai !== "thu_linh") continue;
        if (khoangCachDv(u, tl) <= bkM) {
          const hs = Q.heSoChiHuy(tl.cap || 1);
          if (hs > tot) tot = hs;
        }
      }
      return tot;
    }

    // Tìm mục tiêu tự động cho quân chiến đấu trong tầm nhìn
    function timMucTieuTuDong(u) {
      const chiDanhCt = u.loai === "xe_pha_cua";
      const tamNhinM = Math.floor(so(u.chiSo.tamNhin, 5) * DON_VI_O);

      // Quân đang bị thầy địch đọc kinh cảm hoá -> đánh trả thầy đó ngay khi không có mục tiêu dở
      if (u.biDocKinhBoi != null && !chiDanhCt && u.loai !== "nong_dan" && u.loai !== "thay_hoi_mau") {
        const thay = timDv(u.biDocKinhBoi);
        if (thay && thay.hp > 0 && !cungDoi(u.ben, thay.ben)) {
          return { kieu: "dv", mucTieu: thay, kc: khoangCachDv(u, thay) };
        }
        u.biDocKinhBoi = null;
      }

      // Kị binh trinh sát mặc định né giao chiến (mục 2.3, 6.2)
      if (u.loai === "ki_binh" && u.bienThe === "trinh_sat") return null;

      let totDv = null, d2Dv = Infinity;
      const gioiHanD2 = (tamNhinM + 1) * (tamNhinM + 1);
      if (!chiDanhCt) {
        for (let i = 0; i < tt.dsDonVi.length; i++) {
          const e = tt.dsDonVi[i];
          if (e.hp <= 0 || cungDoi(u.ben, e.ben)) continue;
          const dx = u.xm - e.xm;
          if (dx > tamNhinM || dx < -tamNhinM) continue;
          const dz = u.zm - e.zm;
          if (dz > tamNhinM || dz < -tamNhinM) continue;
          const d2 = dx * dx + dz * dz;
          if (d2 < gioiHanD2 && d2 < d2Dv) {
            d2Dv = d2; totDv = e;
          }
        }
      }
      if (totDv) return { kieu: "dv", mucTieu: totDv, kc: isqrt(d2Dv) };

      let totCt = null, kcCt = Infinity;
      for (let i = 0; i < tt.dsCongTrinh.length; i++) {
        const c = tt.dsCongTrinh[i];
        if (c.hp <= 0 || cungDoi(u.ben, c.ben)) continue;
        const m = khoangCachToiCt(u.xm, u.zm, c);
        if (m.kc <= tamNhinM && m.kc < kcCt) {
          kcCt = m.kc; totCt = c;
        }
      }
      if (totCt) return { kieu: "ct", mucTieu: totCt, kc: kcCt };
      return null;
    }

    // Xử lý đạn lan xe bắn đá: mọi quân trong phamViLan mất máu như nhau, KHÔNG phân biệt địch, đồng đội hay quân ta
    function noDanLanXeBanDa(xe, txm, tzm, ra) {
      const pvM = Math.floor(so(xe.chiSo.phamViLan, 1.5) * DON_VI_O);
      const hsCong = (1 + heSoChiHuyCua(xe)) * heSoBua(xe.ben, "cong");
      const stLan = Q.satThuongLan({ cong: xe.chiSo.cong * hsCong });
      for (let i = 0; i < tt.dsDonVi.length; i++) {
        const u = tt.dsDonVi[i];
        if (u.hp <= 0) continue;
        const dx = u.xm - txm, dz = u.zm - tzm;
        if (isqrt(dx * dx + dz * dz) <= pvM) {
          u.hp = Math.max(0, u.hp - stLan);
          u.nguoiHaCuoi = xe.ben;
          u.biDanhTick = tick;
          u.keDanhCuoiId = xe.id;
          tickHoatDongCuoi = tick;
          if (!cungDoi(xe.ben, u.ben)) ghiNhanGiaoChien(xe.ben, u.ben);
          ra.push({
            tick,
            kieu: "dan_lan",
            nguonDvId: xe.id,
            nguonBen: xe.ben,
            dichDvId: u.id,
            dichBen: u.ben,
            satThuong: stLan
          });
        }
      }
    }

    // Xử lý thầy hồi máu chữa thương & đọc kinh cảm hoá (mục 6.5, 6.6)
    function xuLyThayHoiMau(thay, đangDocMap, ra) {
      const chCh = ch.camHoa || { giayGoc: 4, mu: 1, tam: 7, tutMoiGiay: 5, mienTru: ["den_tho", "tuong", "cong", "nha_chinh", "tuong_linh", "thu_linh", "hu_anh"] };
      const mienTru = chCh.mienTru || [];

      if (thay.lenh && thay.lenh.kieu === "doc_kinh") {
        let mt = null, laCt = false, khoa = null;
        if (thay.lenh.mucTieuDvId != null) {
          mt = timDv(thay.lenh.mucTieuDvId);
          khoa = "dv:" + thay.lenh.mucTieuDvId;
        } else if (thay.lenh.mucTieuCtId != null) {
          mt = timCt(thay.lenh.mucTieuCtId);
          laCt = true;
          khoa = "ct:" + thay.lenh.mucTieuCtId;
        }
        const loaiKiem = mt ? (laCt && mt.loai === "leu" ? "nha_chinh" : mt.loai) : null;
        if (!mt || mt.hp <= 0 || cungDoi(thay.ben, mt.ben) || mienTru.includes(loaiKiem)) {
          thay.lenh = null;
        } else {
          const tamDocM = Math.floor(so(chCh.tam, 7) * DON_VI_O);
          let kc, txm, tzm;
          if (laCt) {
            const m = khoangCachToiCt(thay.xm, thay.zm, mt);
            kc = m.kc; txm = m.gx; tzm = m.gz;
          } else {
            kc = khoangCachDv(thay, mt); txm = mt.xm; tzm = mt.zm;
          }
          if (kc > tamDocM) {
            buocDiChuyen(thay, txm, tzm);
          } else {
            // Nhiều thầy cùng đọc một mục tiêu KHÔNG cộng tốc độ (chỉ thầy id đầu tiên trong tick tăng thanh)
            if (!đangDocMap[khoa]) {
              đangDocMap[khoa] = thay.id;
              if (!laCt) mt.biDocKinhBoi = thay.id;
              const diemHh = Math.max(1, laCt ? vinhQuang.diemHienHuuCongTrinh(mt.loai) : vinhQuang.diemHienHuuDonVi(mt.loai));
              const giayCan = Math.max(0.5, so(chCh.giayGoc, 4) * Math.pow(diemHh, so(chCh.mu, 1)));
              const tangMili = Math.max(1, Math.floor((100000 * nhipMs) / (giayCan * 1000))); // 100.000 mili = 100%
              if (!camHoaMap[khoa]) camHoaMap[khoa] = { diemMili: 0, benThay: thay.ben };
              if (camHoaMap[khoa].benThay !== thay.ben) {
                camHoaMap[khoa].diemMili = 0;
                camHoaMap[khoa].benThay = thay.ben;
              }
              camHoaMap[khoa].diemMili += tangMili;
              mt.trungThanh = Math.max(0, 100 - Math.floor(camHoaMap[khoa].diemMili / 1000));
              if (camHoaMap[khoa].diemMili >= 100000) {
                const benCu = mt.ben, benMoi = thay.ben;
                delete camHoaMap[khoa];
                mt.ben = benMoi;
                mt.trungThanh = 100;
                if (laCt) {
                  mt.hangSinh = []; // Huỷ hàng sinh không hoàn phí (mục 6.6)
                  mt.nghienCuu = null;
                } else {
                  mt.lenh = null;
                  mt.viec = null;
                  mt.biDocKinhBoi = null;
                }
                thay.lenh = null;
                tamNhinBan = true;
                tickHoatDongCuoi = tick;
                vinhQuang.apSuKien({ kieu: "doi_phe", benCu, benMoi, loai: mt.loai, laCongTrinh: laCt });
                ra.push({ tick, kieu: "doi_phe", benCu, benMoi, id: mt.id, loai: mt.loai, laCongTrinh: laCt });
              }
            }
          }
          return;
        }
      }

      // Chữa máu cho đơn vị mình & đồng đội (không chữa Thủ lĩnh - mục 6.5)
      const tamNhinM = Math.floor(so(thay.chiSo.tamNhin, 7) * DON_VI_O);
      const tamHoiM = Math.floor(so(thay.chiSo.tamHoi, 1.2) * DON_VI_O);
      let canChua = null, kcNho = Infinity;
      for (let i = 0; i < tt.dsDonVi.length; i++) {
        const u = tt.dsDonVi[i];
        if (u.hp <= 0 || u.id === thay.id || u.loai === "thu_linh" || u.hp >= u.toiDa) continue;
        if (!cungDoi(thay.ben, u.ben)) continue;
        const kc = khoangCachDv(thay, u);
        if (kc <= tamNhinM && kc < kcNho) { kcNho = kc; canChua = u; }
      }
      if (!canChua) return;
      if (kcNho > tamHoiM) {
        buocDiChuyen(thay, canChua.xm, canChua.zm);
      } else {
        const hoiMoiGiay = so(thay.chiSo.hoiMoiGiay, 4);
        thay.hoiLeMili = (thay.hoiLeMili || 0) + Math.floor(hoiMoiGiay * nhipMs);
        const hoi = Math.floor(thay.hoiLeMili / 1000);
        if (hoi > 0) {
          thay.hoiLeMili %= 1000;
          const truoc = canChua.hp;
          canChua.hp = Math.min(canChua.toiDa, canChua.hp + hoi);
          if (canChua.hp > truoc) {
            ra.push({ tick, kieu: "hoi_mau", thayId: thay.id, dichDvId: canChua.id, luong: canChua.hp - truoc });
          }
        }
      }
    }

    // Chạy đúng 1 tick mô phỏng
    function buocMotTick() {
      if (ketQua) return [];
      tick++;
      const ra = [];

      // 1. Áp mọi sự kiện / lệnh đến hạn ở tick này
      while (hangSuKien.length > 0 && hangSuKien[0].tick <= tick) {
        apLenh(hangSuKien.shift(), ra);
      }

      // 2. Bước kinh tế (khai thác, ruộng, xây, sinh dân/quân, nghiên cứu nâng cấp)
      const skKt = kinhTe.buocTick(tick, nhipMs);
      for (let i = 0; i < skKt.length; i++) {
        const e = skKt[i];
        ra.push(e);
        if (e.kieu === "khai_thac" || e.kieu === "xay_xong" || e.kieu === "sinh_xong" || e.kieu === "nang_cap") {
          vinhQuang.apSuKien(e);
          tickHoatDongCuoi = tick;
          if (e.kieu !== "khai_thac") tamNhinBan = true;
        }
      }

      // 3. Đơn vị di chuyển, giao chiến, thầy hồi máu & cảm hoá (theo id tăng dần)
      const dangDocMap = Object.create(null);
      const duoiToiDaM = Math.floor(so(ch.quan && ch.quan.duoiToiDa, 6) * DON_VI_O);

      for (let i = 0; i < tt.dsDonVi.length; i++) {
        const u = tt.dsDonVi[i];
        if (u.hp <= 0) continue;
        const ben = timBen(u.ben);
        if (!ben || ben.daLoai) continue;

        if (u.loai === "thay_hoi_mau") {
          if (u.lenh && u.lenh.kieu === "di") {
            if (buocDiChuyen(u, u.lenh.txm, u.lenh.tzm) === 0) u.lenh = null;
          } else {
            xuLyThayHoiMau(u, dangDocMap, ra);
          }
          continue;
        }

        // Nông dân đang bận xây / khai thác thì đã xử lý ở kinhTe.buocTick
        if (u.loai === "nong_dan" && u.viec) continue;

        // Lệnh Đi thuần của người chơi ưu tiên số 1 (không tự rẽ ngang)
        if (u.lenh && u.lenh.kieu === "di") {
          if (buocDiChuyen(u, u.lenh.txm, u.lenh.tzm) === 0) u.lenh = null;
          continue;
        }

        // Kị binh trinh sát tự lùi né giao chiến khi vừa bị đánh mà không có lệnh đánh và không bị đọc kinh
        if (u.loai === "ki_binh" && u.bienThe === "trinh_sat" && (!u.lenh || u.lenh.kieu !== "danh") && u.biDocKinhBoi == null) {
          if (u.biDanhTick && (tick - u.biDanhTick) <= 15 && u.keDanhCuoiId != null) {
            const ke = timDv(u.keDanhCuoiId);
            if (ke && ke.hp > 0) {
              const dx = u.xm - ke.xm, dz = u.zm - ke.zm;
              buocDiChuyen(u, u.xm + (dx || 1000) * 2, u.zm + (dz || 1000) * 2);
              continue;
            }
          }
        }

        // Xác định mục tiêu đánh hiện tại
        let mucTieu = null;
        if (u.lenh && u.lenh.kieu === "danh") {
          if (u.lenh.mucTieuDvId != null) {
            const e = timDv(u.lenh.mucTieuDvId);
            if (e && e.hp > 0 && !cungDoi(u.ben, e.ben)) mucTieu = { kieu: "dv", mucTieu: e, kc: khoangCachDv(u, e), epDuoi: true };
            else u.lenh = null;
          } else if (u.lenh.mucTieuCtId != null) {
            const c = timCt(u.lenh.mucTieuCtId);
            if (c && c.hp > 0 && !cungDoi(u.ben, c.ben)) {
              const m = khoangCachToiCt(u.xm, u.zm, c);
              mucTieu = { kieu: "ct", mucTieu: c, kc: m.kc, gx: m.gx, gz: m.gz, epDuoi: true };
            } else u.lenh = null;
          }
        }

        // Nếu đang đánh dở mục tiêu cũ trong tầm và chưa bị đọc kinh xong thì ưu tiên dứt điểm trước khi chuyển
        if (!mucTieu && u.mucTieuDoId != null) {
          const eDo = timDv(u.mucTieuDoId);
          const tamM = Math.floor(so(u.chiSo.tam, 1.2) * DON_VI_O);
          if (eDo && eDo.hp > 0 && !cungDoi(u.ben, eDo.ben) && khoangCachDv(u, eDo) <= tamM + 500) {
            mucTieu = { kieu: "dv", mucTieu: eDo, kc: khoangCachDv(u, eDo) };
          } else {
            u.mucTieuDoId = null;
          }
        }

        if (!mucTieu && u.loai !== "nong_dan") {
          mucTieu = timMucTieuTuDong(u);
          if (mucTieu && mucTieu.kieu === "ct") {
            const m = khoangCachToiCt(u.xm, u.zm, mucTieu.mucTieu);
            mucTieu.gx = m.gx; mucTieu.gz = m.gz;
          }
        }

        if (mucTieu) {
          const tamM = Math.floor(so(u.chiSo.tam, 1.2) * DON_VI_O);
          const tamMinM = Math.floor(so(u.chiSo.tamToiThieu, 0) * DON_VI_O);
          const giuCho = u.lenh && u.lenh.kieu === "giu";
          const txm = mucTieu.kieu === "ct" ? mucTieu.gx : mucTieu.mucTieu.xm;
          const tzm = mucTieu.kieu === "ct" ? mucTieu.gz : mucTieu.mucTieu.zm;

          if (u.neoDuoiXm == null) { u.neoDuoiXm = u.xm; u.neoDuoiZm = u.zm; }

          if (mucTieu.kc < tamMinM && !giuCho) {
            // Quá sát tầm tối thiểu (cung / xe bắn đá): lùi ra
            const dx = u.xm - txm, dz = u.zm - tzm;
            buocDiChuyen(u, u.xm + (dx || 1000), u.zm + (dz || 1000));
          } else if (mucTieu.kc > tamM) {
            if (!giuCho) {
              const dxNeo = u.xm - u.neoDuoiXm, dzNeo = u.zm - u.neoDuoiZm;
              if (!mucTieu.epDuoi && isqrt(dxNeo * dxNeo + dzNeo * dzNeo) > duoiToiDaM && u.biDocKinhBoi == null) {
                buocDiChuyen(u, u.neoDuoiXm, u.neoDuoiZm);
              } else {
                buocDiChuyen(u, txm, tzm);
              }
            }
          } else if (so(u.chiSo.nhipDanh, 0) > 0 && tick >= (u.tiepDanhTick || 0)) {
            if (!u.daKhoiNhip) {
              // Độ trễ đòn đầu nhỏ tất định từ rng để hai đội chạm mặt tự nhiên
              u.daKhoiNhip = true;
              const lechTick = rng.nguyen(0, 2);
              if (lechTick > 0) { u.tiepDanhTick = tick + lechTick; continue; }
            }
            const nhipTick = Math.max(1, r0((so(u.chiSo.nhipDanh, 1.8) * 1000) / nhipMs));
            u.tiepDanhTick = tick + nhipTick;
            const hsCong = (1 + heSoChiHuyCua(u)) * heSoBua(u.ben, "cong");
            const congThuc = u.chiSo.cong * hsCong;

            if (u.loai === "xe_ban_da") {
              if (mucTieu.kieu === "ct") {
                const c = mucTieu.mucTieu;
                const stCt = Q.satThuongCt({ cong: congThuc, loai: u.loai }, { thu: c.thu, loai: c.loai });
                c.hp = Math.max(0, c.hp - stCt);
                c.nguoiPhaCuoi = u.ben;
                tickHoatDongCuoi = tick;
                ghiNhanGiaoChien(u.ben, c.ben);
                ra.push({ tick, kieu: "danh_ct", nguonDvId: u.id, nguonBen: u.ben, dichCtId: c.id, dichBen: c.ben, satThuong: stCt });
              }
              // Đạn lan rơi xuống điểm mục tiêu: trúng mọi quân trong bán kính, không phân biệt địch ta
              noDanLanXeBanDa(u, txm, tzm, ra);
            } else if (mucTieu.kieu === "dv") {
              const e = mucTieu.mucTieu;
              u.mucTieuDoId = e.id;
              const hsChiHuyDich = 1 + heSoChiHuyCua(e);
              const stGoc = Q.satThuong({ cong: congThuc, loai: u.loai }, { def: e.chiSo.def * hsChiHuyDich, loai: e.loai });
              const st = Math.max(1, r0(stGoc * heSoBua(e.ben, "thu")));
              e.hp = Math.max(0, e.hp - st);
              e.nguoiHaCuoi = u.ben;
              e.biDanhTick = tick;
              e.keDanhCuoiId = u.id;
              tickHoatDongCuoi = tick;
              ghiNhanGiaoChien(u.ben, e.ben);
              ra.push({ tick, kieu: "danh_dv", nguonDvId: u.id, nguonBen: u.ben, dichDvId: e.id, dichBen: e.ben, satThuong: st });
            } else {
              const c = mucTieu.mucTieu;
              const stCt = Q.satThuongCt({ cong: congThuc, loai: u.loai }, { thu: c.thu, loai: c.loai });
              c.hp = Math.max(0, c.hp - stCt);
              c.nguoiPhaCuoi = u.ben;
              tickHoatDongCuoi = tick;
              ghiNhanGiaoChien(u.ben, c.ben);
              ra.push({ tick, kieu: "danh_ct", nguonDvId: u.id, nguonBen: u.ben, dichCtId: c.id, dichBen: c.ben, satThuong: stCt });
            }
          }
          continue;
        }

        // Không có mục tiêu giao chiến: thực hiện tiếp lệnh Tiến đánh / Theo / Gác
        u.neoDuoiXm = null; u.neoDuoiZm = null; u.mucTieuDoId = null;
        if (u.lenh) {
          if (u.lenh.kieu === "tien_danh") {
            if (buocDiChuyen(u, u.lenh.txm, u.lenh.tzm) === 0) u.lenh = null;
          } else if (u.lenh.kieu === "theo") {
            const bia = timDv(u.lenh.biaDvId);
            if (!bia || bia.hp <= 0) u.lenh = null;
            else if (khoangCachDv(u, bia) > 2000) buocDiChuyen(u, bia.xm, bia.zm);
          } else if (u.lenh.kieu === "gac") {
            const ctGac = timCt(u.lenh.biaCtId);
            if (!ctGac || ctGac.hp <= 0) u.lenh = null;
            else {
              const m = khoangCachToiCt(u.xm, u.zm, ctGac);
              if (m.kc > 2500) buocDiChuyen(u, m.gx, m.gz);
            }
          }
        }
      }

      // 4. Tụt dần thanh cảm hoá của các mục tiêu không còn thầy đọc kinh trong tick này
      const tutMili = Math.max(1, Math.floor(so(ch.camHoa && ch.camHoa.tutMoiGiay, 5) * nhipMs)); // 1000 mili = 1 điểm trung thành
      Object.keys(camHoaMap).forEach(khoa => {
        if (dangDocMap[khoa]) return;
        camHoaMap[khoa].diemMili -= tutMili;
        const p = khoa.split(":");
        const mt = p[0] === "ct" ? timCt(Number(p[1])) : timDv(Number(p[1]));
        if (!mt || mt.hp <= 0 || camHoaMap[khoa].diemMili <= 0) {
          if (mt) { mt.trungThanh = 100; if (p[0] === "dv") mt.biDocKinhBoi = null; }
          delete camHoaMap[khoa];
        } else {
          mt.trungThanh = Math.max(0, 100 - Math.floor(camHoaMap[khoa].diemMili / 1000));
        }
      });

      // 5. Trụ phòng thủ & Nhà chính đã xây xong tự bắn địch trong tầm
      for (let i = 0; i < tt.dsCongTrinh.length; i++) {
        const c = tt.dsCongTrinh[i];
        if (c.hp <= 0 || !c.xong || !(c.cong > 0) || !(c.tam > 0)) continue;
        if (c.loai !== "tru_ten" && c.loai !== "leu") continue;
        if (tick < (c.tiepBanTick || 0)) continue;
        const tamM = Math.floor(c.tam * DON_VI_O);
        const cxm = c.ox * DON_VI_O + Math.floor((c.rong * DON_VI_O) / 2);
        const czm = c.oz * DON_VI_O + Math.floor((c.sau * DON_VI_O) / 2);
        let mucTieu = null, kcNho = Infinity;
        for (let j = 0; j < tt.dsDonVi.length; j++) {
          const e = tt.dsDonVi[j];
          if (e.hp <= 0 || cungDoi(c.ben, e.ben)) continue;
          const dx = e.xm - cxm, dz = e.zm - czm;
          const kc = isqrt(dx * dx + dz * dz);
          if (kc <= tamM && kc < kcNho) { kcNho = kc; mucTieu = e; }
        }
        if (mucTieu) {
          const nhipTick = Math.max(1, r0((c.nhipBanMs || 2000) / nhipMs));
          c.tiepBanTick = tick + nhipTick;
          const st = Math.max(1, r0(c.cong - 0.5 * so(mucTieu.chiSo.def, 0)));
          mucTieu.hp = Math.max(0, mucTieu.hp - st);
          mucTieu.nguoiHaCuoi = c.ben;
          tickHoatDongCuoi = tick;
          ghiNhanGiaoChien(c.ben, mucTieu.ben);
          ra.push({ tick, kieu: "tru_ban", nguonCtId: c.id, nguonBen: c.ben, dichDvId: mucTieu.id, dichBen: mucTieu.ben, satThuong: st });
        }
      }

      // 6. Xử lý đơn vị hết máu biến mất tại chỗ & công trình sụp (theo id tăng dần)
      for (let i = tt.dsDonVi.length - 1; i >= 0; i--) {
        // Duyệt xuôi để sự kiện ra theo thứ tự id cố định, rồi lọc mảng
      }
      const dvConSong = [];
      for (let i = 0; i < tt.dsDonVi.length; i++) {
        const u = tt.dsDonVi[i];
        if (u.hp > 0) {
          dvConSong.push(u);
        } else {
          tamNhinBan = true;
          delete camHoaMap["dv:" + u.id];
          vinhQuang.apSuKien({ kieu: "bi_diet", benMat: u.ben, benGayRa: u.nguoiHaCuoi, loai: u.loai });
          ra.push({ tick, kieu: "don_vi_het_mau", dvId: u.id, ben: u.ben, loai: u.loai, boiBen: u.nguoiHaCuoi || null });
        }
      }
      tt.dsDonVi = dvConSong;

      const ctConDung = [];
      for (let i = 0; i < tt.dsCongTrinh.length; i++) {
        const c = tt.dsCongTrinh[i];
        if (c.hp > 0) {
          ctConDung.push(c);
        } else {
          tamNhinBan = true;
          delete camHoaMap["ct:" + c.id];
          const daXong = !!c.xong;
          kinhTe.xoaCongTrinhKhoiBanDo(c);
          if (daXong) vinhQuang.apSuKien({ kieu: "bi_pha", benMat: c.ben, benGayRa: c.nguoiPhaCuoi, loai: c.loai });
          ra.push({ tick, kieu: "cong_trinh_sup", ctId: c.id, ben: c.ben, loai: c.loai, boiBen: c.nguoiPhaCuoi || null });
        }
      }
      tt.dsCongTrinh = ctConDung;

      // 7. Cập nhật tầm nhìn (khi có biến động) & chu kỳ Đền thờ + Thánh vật
      if (tamNhinBan) capNhatTamNhinVaKhamPha(ra);

      const chuKyGiay = Math.max(1, so(td.vinhQuang && td.vinhQuang.chuKyGiay, 3));
      const chuKyTick = Math.max(1, r0((chuKyGiay * 1000) / nhipMs));
      if (tick % chuKyTick === 0) {
        const bkGiuM = Math.floor(so(td.vinhQuang && td.vinhQuang.thanhVat && td.vinhQuang.thanhVat.banKinhGiu, 3.5) * DON_VI_O);
        for (let i = 0; i < tt.dsThanhVat.length; i++) {
          const tv = tt.dsThanhVat[i];
          const txm = tv.ox * DON_VI_O + 500, tzm = tv.oz * DON_VI_O + 500;
          let doiDuyNhat = null, tranhChap = false, benGanNhat = null, kcMin = Infinity;
          for (let j = 0; j < tt.dsDonVi.length; j++) {
            const u = tt.dsDonVi[j];
            if (u.hp <= 0) continue;
            const b = timBen(u.ben);
            if (!b || b.daLoai) continue;
            const dx = u.xm - txm, dz = u.zm - tzm;
            const kc = isqrt(dx * dx + dz * dz);
            if (kc <= bkGiuM) {
              if (doiDuyNhat === null) doiDuyNhat = b.doi;
              else if (doiDuyNhat !== b.doi) tranhChap = true;
              if (kc < kcMin) { kcMin = kc; benGanNhat = b.id; }
            }
          }
          if (!tranhChap && benGanNhat != null) tv.chuBen = benGanNhat;
        }
        const dsDenTho = tt.dsCongTrinh.filter(c => c.hp > 0 && c.xong && c.loai === "den_tho").map(c => c.ben);
        const dsTv = tt.dsThanhVat.filter(tv => tv.chuBen != null && !timBen(tv.chuBen).daLoai).map(tv => tv.chuBen);
        if (dsDenTho.length || dsTv.length) {
          vinhQuang.apSuKien({ kieu: "chu_ky", dsDenTho, dsThanhVat: dsTv });
        }
      }

      // 8. Kiểm tra loại bên & điều kiện thắng / bế tắc (gom 1 lượt duyệt duy nhất)
      const beTacTick = Math.max(10, r0((so(chTran.beTacGiay, 120) * 1000) / nhipMs));
      let coQuanChienDau = false;
      const demLinh = Object.create(null), demDan = Object.create(null), demNha = Object.create(null);
      for (let i = 0; i < tt.dsDonVi.length; i++) {
        const u = tt.dsDonVi[i];
        if (u.hp <= 0) continue;
        if (u.loai === "nong_dan") demDan[u.ben] = (demDan[u.ben] || 0) + 1;
        else if (u.loai !== "thu_linh") {
          demLinh[u.ben] = (demLinh[u.ben] || 0) + 1;
          if (u.loai !== "thay_hoi_mau") coQuanChienDau = true;
        }
      }
      for (let i = 0; i < tt.dsCongTrinh.length; i++) {
        const c = tt.dsCongTrinh[i];
        if (c.hp > 0 && c.xong && c.loai === "leu") demNha[c.ben] = (demNha[c.ben] || 0) + 1;
      }
      const dsXet = tt.dsBen.map(b => ({
        id: b.id,
        doi: b.doi,
        soLinh: demLinh[b.id] || 0,
        soDan: demDan[b.id] || 0,
        soNhaSinhDan: demNha[b.id] || 0,
        diem: vinhQuang.diem(b.id),
        dauHang: b.dauHang,
        daLoai: b.daLoai
      }));

      let beTac = false;
      if (cheDoThang === "chinh_phuc" && (!coQuanChienDau || (tick - tickHoatDongCuoi) >= beTacTick)) {
        const coBenConPhatTrien = tt.dsBen.some(b => !b.daLoai && kinhTe.conKhaNangPhatTrien(b.id));
        beTac = !coBenConPhatTrien;
      }
      const kqThang = LT.xet({ dsBen: dsXet, cheDoThang, beTac }, td);

      if (kqThang.dsBenLoaiMoi.length > 0) {
        kqThang.dsBenLoaiMoi.forEach(idLoai => {
          const b = timBen(idLoai);
          if (b && !b.daLoai) {
            b.daLoai = true;
            ra.push({ tick, kieu: "ben_bi_loai", ben: idLoai });
          }
        });
      }

      if (kqThang.trangThai !== "dang_choi") {
        ketQua = {
          tick,
          giay: Math.floor((tick * nhipMs) / 100) / 10,
          phut: Math.floor(((tick * nhipMs) / 60000) * 100) / 100,
          trangThai: kqThang.trangThai,
          cheDoThang,
          doiThang: kqThang.doiThang,
          dsBenThang: kqThang.dsBenThang,
          dsBenDaLoai: kqThang.dsBenDaLoai,
          lyDo: kqThang.lyDo,
          vinhQuang: vinhQuang.tatCa()
        };
        ra.push(Object.assign({ kieu: "ket_thuc" }, ketQua));
      }

      return ra;
    }

    function chayToiTick(tickDich) {
      const cacSuKien = [];
      const dich = Math.max(tick, Math.floor(tickDich));
      while (!ketQua && tick < dich) {
        const r = buocMotTick();
        for (let i = 0; i < r.length; i++) cacSuKien.push(r[i]);
      }
      return cacSuKien;
    }

    // Bản chụp trạng thái sạch (tất định 100%, dùng để đối chiếu 2 lần chạy / 2 trình duyệt)
    function trangThai() {
      return {
        tick,
        nhipMs,
        giay: Math.floor((tick * nhipMs) / 100) / 10,
        cheDoThang,
        congBang: tt.congBang,
        danhTatCa: tt.danhTatCa,
        hatGiong: tt.hatGiong,
        rng: rng.trangThai(),
        ketQua,
        dsBen: tt.dsBen.map(b => ({
          id: b.id,
          toc: b.toc,
          doi: b.doi,
          thoiKy: b.thoiKy,
          capQuan: Object.assign({}, b.capQuan),
          kho: Object.assign({}, b.kho),
          suat: kinhTe.suatHienCo(b.id),
          gioiHanSuat: kinhTe.gioiHanSuat(b.id),
          nangCapBanDo: b.nangCapBanDo,
          vaiTro: vaiTro(b.id),
          daLoai: b.daLoai,
          vinhQuang: vinhQuang.diem(b.id)
        })),
        dsDonVi: tt.dsDonVi.map(u => ({
          id: u.id, ben: u.ben, loai: u.loai, bienThe: u.bienThe, cap: u.cap,
          xm: u.xm, zm: u.zm, x: u.xm / DON_VI_O, z: u.zm / DON_VI_O, ox: u.ox, oz: u.oz,
          hp: u.hp, toiDa: u.toiDa, trungThanh: u.trungThanh
        })),
        dsCongTrinh: tt.dsCongTrinh.map(c => ({
          id: c.id, ben: c.ben, loai: c.loai, cap: c.cap, ox: c.ox, oz: c.oz, rong: c.rong, sau: c.sau,
          hp: c.hp, toiDa: c.toiDa, xong: c.xong, hangSinh: c.hangSinh.length
        })),
        soNguonCon: tt.dsNguon.filter(n => n.truLuong > 0).length,
        tongTruLuongCon: tt.dsNguon.reduce((s, n) => s + n.truLuong, 0),
        dsThanhVat: tt.dsThanhVat.map(tv => ({ id: tv.id, ox: tv.ox, oz: tv.oz, chuBen: tv.chuBen }))
      };
    }

    return {
      tt,
      Q,
      kinhTe,
      vinhQuang,
      tamNhin,
      guiSuKien,
      buocMotTick,
      chayToiTick,
      trangThai,
      vaiTro,
      ketQua: () => ketQua,
      tick: () => tick,
      nhipMs: () => nhipMs
    };
  }

  const API = { tao };
  goc.KC_DT_TRAN_TGT = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
// 07/12/2026 17:02 - BƯỚC: TC_D12C5a
