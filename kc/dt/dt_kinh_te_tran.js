// ================================================================
// FILE: dt/dt_kinh_te_tran.js
// CHỨC NĂNG: LÕI THUẦN KINH TẾ TRẬN THỜI GIAN THỰC (TC_D12C5a;
//            đặc tả repo_rieng dau_truong_tri_thuc/dac_ta_chien_dau_tgt.md mục 1.3, 2.4, 7;
//            dac_ta_quan.md mục 4, 5; dac_ta_cong_trinh.md mục 0B, 1).
//            - Khai thác tài nguyên HỮU HẠN (cây, trái cây, mỏ đá, mỏ vàng, mỏ sắt): cạn thì ngừng và mở ô đi,
//              TUYỆT ĐỐI KHÔNG tái tạo.
//            - Ruộng tốn gỗ, có tổng trữ lượng hữu hạn (tongTruLuong), cạn thì ngừng.
//            - Kho & sức chứa: không nhận cất thêm khi kho >= sức chứa; khi mất kho làm kho vượt sức chứa thì
//              KHÔNG cắt phần đang vượt (vẫn tiêu được, chỉ không nhận thêm cho tới khi xuống dưới sức chứa).
//            - Trần 30 dân + lính (tran.toiDaDanLinh; Q11 chủ dự án chốt 07/12/2026: moiQuanMotSuat = true ->
//              mỗi đơn vị dân / bộ / cung / kị / xe / thầy đều tính 1 suất, tướng/Thủ lĩnh 0 suất):
//              chạm trần (hoặc hết chỗ ở Nhà chính + Nhà ở) thì hàng sinh dừng ở 100% chờ trả suất, không sinh vượt trần.
//              Hết máu biến mất -> trả suất ngay. Cảm hoá đổi phe ở dt_tran_tgt được vượt trần nhưng chặn sinh thêm.
//            - Xây công trình (nhiều nông dân nhanh hơn theo công thức chuẩn), huỷ xây hoàn 100%, nâng cấp loại quân
//              và nâng cấp bản đồ đồng đội ở Học viện.
//            - KHÔNG tự tính điểm Vinh quang: chỉ phát ra danh sách sự kiện để dt_tran_tgt chuyển sang dt_vinh_quang.
// BƯỚC: TC_D12C5a - NGÀY: 07/12/2026 16:59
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
    const NS = goc.KC_DT_NHA_SINH || (typeof require === "function" ? require("./dt_nha_sinh.js") : null);
    const BD = goc.KC_DT_BAN_DO_TRAN || (typeof require === "function" ? require("./dt_ban_do_tran.js") : null);
    return { L, Q, NS, BD };
  }

  const DON_VI_TINH_SUAT = ["nong_dan", "bo_binh", "cung_binh", "ki_binh", "xe_pha_cua", "xe_ban_da", "thay_hoi_mau"];

  function tao(tt, chChung, chTranDau) {
    const { L, Q: QMod, NS, BD } = layPhuThuoc();
    if (!L || !QMod || !BD) throw new Error("Thiếu module phụ thuộc của dt_kinh_te_tran.js");
    const DON_VI_O = BD.DON_VI_O;
    const isqrt = BD.isqrt;

    const ch = chChung || {};
    const td = chTranDau || {};
    const chTran = td.tran || {};
    const chKt = chTran.kinhTe || {};
    const Q = QMod.tao(QMod.gom(ch, td));

    function timBen(benId) {
      for (let i = 0; i < tt.dsBen.length; i++) if (tt.dsBen[i].id === benId) return tt.dsBen[i];
      return null;
    }

    function timCt(ctId) {
      for (let i = 0; i < tt.dsCongTrinh.length; i++) if (tt.dsCongTrinh[i].id === ctId) return tt.dsCongTrinh[i];
      return null;
    }

    function timDv(dvId) {
      for (let i = 0; i < tt.dsDonVi.length; i++) if (tt.dsDonVi[i].id === dvId) return tt.dsDonVi[i];
      return null;
    }

    function timNguon(nguonId) {
      for (let i = 0; i < tt.dsNguon.length; i++) if (tt.dsNguon[i].id === nguonId) return tt.dsNguon[i];
      return null;
    }

    // Thông số một loại công trình (ghép congTrinh chung + ghi đè riêng của trận thời gian thực cho leu/ruong/hoc_vien/den_tho)
    function mauCongTrinh(loaiCt) {
      if (loaiCt === "leu") {
        const nc = chKt.nhaChinh || {};
        return {
          loai: "leu",
          rong: nguyen(nc.rong, 2),
          sau: nguyen(nc.sau, 2),
          gia: nc.gia || { go: 250, da: 150 },
          giayXay: so(nc.giayXay, 40),
          soCau: Math.max(1, nguyen(nc.soCau, 8)),
          mauMoiCau: Math.max(1, nguyen(nc.mauMoiCau, 100)),
          thu: nguyen(nc.thu, 5),
          cong: nguyen(nc.cong, 15),
          tam: so(nc.tam, 6),
          nhipBanGiay: so(nc.nhipBanGiay, 2),
          moTu: "do_da",
          gioiHan: 1
        };
      }
      if (loaiCt === "hoc_vien") {
        const hv = chKt.hocVien || {};
        return {
          loai: "hoc_vien",
          rong: nguyen(hv.rong, 3),
          sau: nguyen(hv.sau, 3),
          gia: hv.gia || { go: 150, da: 100 },
          giayXay: so(hv.giayXay, 45),
          soCau: Math.max(1, nguyen(hv.soCau, 5)),
          mauMoiCau: Math.max(1, nguyen(hv.mauMoiCau, 100)),
          thu: nguyen(hv.thu, 2),
          cong: 0,
          moTu: "do_da",
          gioiHan: 1
        };
      }
      if (loaiCt === "den_tho") {
        const dt = chKt.denTho || {};
        return {
          loai: "den_tho",
          rong: nguyen(dt.rong, 3),
          sau: nguyen(dt.sau, 3),
          gia: dt.gia || { go: 200, da: 150, vang: 100 },
          giayXay: so(dt.giayXay, 60),
          soCau: Math.max(1, nguyen(dt.soCau, 6)),
          mauMoiCau: Math.max(1, nguyen(dt.mauMoiCau, 100)),
          thu: nguyen(dt.thu, 3),
          cong: 0,
          moTu: "do_da",
          gioiHan: 1
        };
      }
      if (loaiCt === "ruong") {
        const rg = chKt.ruong || {};
        const gocRg = (ch.congTrinh && ch.congTrinh.ruong) || {};
        return {
          loai: "ruong",
          rong: nguyen(gocRg.rong, 3),
          sau: nguyen(gocRg.sau, 3),
          gia: rg.gia || gocRg.gia || { go: 60 },
          giayXay: so(rg.giayXay, so(gocRg.giayXay, 15)),
          soCau: Math.max(1, nguyen(rg.soCau, 3)),
          mauMoiCau: Math.max(1, nguyen(rg.mauMoiCau, 100)),
          thu: nguyen(rg.thu, 0),
          cong: 0,
          moTu: "do_da",
          gioiHan: null,
          diQuaDuoc: true
        };
      }
      const m = ch.congTrinh && ch.congTrinh[loaiCt];
      if (!m) return null;
      const danh = m.tru || m.danh || {};
      return {
        loai: loaiCt,
        rong: nguyen(m.rong, 2),
        sau: nguyen(m.sau, 2),
        gia: m.gia || {},
        giayXay: so(m.giayXay, 30),
        soCau: Math.max(1, nguyen(danh.soCau, 5)),
        mauMoiCau: Math.max(1, nguyen(danh.mauMoiCau, 100)),
        thu: nguyen(danh.thu, 0),
        cong: nguyen(danh.cong, 0),
        tam: so(danh.tam, 0),
        nhipBanGiay: so(ch.quan && ch.quan.danhCt && ch.quan.danhCt.truNhipGiay, 2),
        moTu: m.moTu || "do_da",
        canCo: m.canCo || null,
        gioiHan: m.gioiHan,
        sinh: m.sinh || null,
        hang: m.hang || [5, 7, 10],
        sucChua: m.sucChua || null,
        cat: m.cat || null,
        choO: m.choO || 0,
        diQuaDuoc: loaiCt === "cong"
      };
    }

    // Sức chứa tối đa hiện tại của một bên đối với loại tài nguyên t
    function sucChua(benId, taiNguyen) {
      let tong = 0;
      const scNc = Math.max(0, nguyen(chKt.sucChuaNhaChinh, 500));
      for (let i = 0; i < tt.dsCongTrinh.length; i++) {
        const c = tt.dsCongTrinh[i];
        if (c.ben !== benId || c.hp <= 0 || !c.xong) continue;
        if (c.loai === "leu") {
          tong += scNc;
        } else {
          const m = ch.congTrinh && ch.congTrinh[c.loai];
          if (m && m.sucChua) {
            const hsCap = so((ch.xay && ch.xay.heSoCap && ch.xay.heSoCap.sucChua || [1, 2, 4])[(c.cap || 1) - 1], 1);
            if (typeof m.sucChua === "number") tong += r0(m.sucChua * hsCap);
            else if (typeof m.sucChua[taiNguyen] === "number") tong += r0(m.sucChua[taiNguyen] * hsCap);
          }
        }
      }
      return tong;
    }

    // Suất một đơn vị chiếm trong trần 30 của trận Thách đấu (Q11: moiQuanMotSuat = true -> mọi dân/lính/kị/xe/thầy = 1)
    function suatCuaLoai(loai) {
      if (!DON_VI_TINH_SUAT.includes(loai)) return 0;
      if (chTran.moiQuanMotSuat !== false) return 1;
      if (loai === "nong_dan") return 1;
      const ql = ch.quan && ch.quan.loai && ch.quan.loai[loai];
      return ql && typeof ql.choO === "number" ? ql.choO : 1;
    }

    function suatHienCo(benId) {
      let s = 0;
      for (let i = 0; i < tt.dsDonVi.length; i++) {
        const u = tt.dsDonVi[i];
        if (u.ben === benId && u.hp > 0) s += suatCuaLoai(u.loai);
      }
      return s;
    }

    function gioiHanSuat(benId) {
      const tranToiDa = Math.max(1, nguyen(chTran.toiDaDanLinh, 30));
      if (chKt.canNhaO === false) return tranToiDa;
      let cho = 0;
      const choNc = Math.max(0, nguyen(chKt.choONhaChinh, 5));
      const choNo = Math.max(0, nguyen(chKt.choONhaO, 3));
      for (let i = 0; i < tt.dsCongTrinh.length; i++) {
        const c = tt.dsCongTrinh[i];
        if (c.ben !== benId || c.hp <= 0 || !c.xong) continue;
        if (c.loai === "leu") cho += choNc;
        else if (c.loai === "nha_o") cho += choNo;
      }
      return Math.min(tranToiDa, cho);
    }

    function duTaiNguyen(kho, gia) {
      for (const k in gia) {
        if (gia[k] > 0 && (kho[k] || 0) < gia[k]) return false;
      }
      return true;
    }

    function truTaiNguyen(kho, gia) {
      for (const k in gia) {
        if (gia[k] > 0) kho[k] = Math.max(0, (kho[k] || 0) - gia[k]);
      }
    }

    // Hoàn phí khi huỷ xây / huỷ hàng sinh (trả đúng số đã trừ, không bị cắt bởi sức chứa vì kho giữ phần vượt được)
    function hoanTaiNguyen(kho, gia) {
      for (const k in gia) {
        if (gia[k] > 0) kho[k] = (kho[k] || 0) + gia[k];
      }
    }

    // Cất tài nguyên nông dân khai thác về kho: TUYỆT ĐỐI không cộng vượt sức chứa hiện tại
    function catVaoKho(ben, taiNguyen, luong) {
      if (luong <= 0) return 0;
      const sc = sucChua(ben.id, taiNguyen);
      const hien = ben.kho[taiNguyen] || 0;
      if (hien >= sc) return 0;
      const nhan = Math.min(luong, sc - hien);
      ben.kho[taiNguyen] = hien + nhan;
      return nhan;
    }

    function oBiChiem(ox, oz, w, h) {
      if (ox < 0 || oz < 0 || ox + w > tt.rong || oz + h > tt.cao) return true;
      for (let dz = 0; dz < h; dz++) {
        for (let dx = 0; dx < w; dx++) {
          if (!L.diDuoc(tt.luoi, ox + dx, oz + dz)) return true;
        }
      }
      // Kiểm trùng ruộng hoặc công trình đi qua được
      for (let i = 0; i < tt.dsCongTrinh.length; i++) {
        const c = tt.dsCongTrinh[i];
        if (c.hp <= 0) continue;
        if (ox < c.ox + c.rong && ox + w > c.ox && oz < c.oz + c.sau && oz + h > c.oz) return true;
      }
      return false;
    }

    function datMongXay(benId, loaiCt, ox, oz, dsNongDanId) {
      const ben = timBen(benId);
      if (!ben || ben.daLoai) return { ok: false, ma: "ben_khong_hop_le" };
      const m = mauCongTrinh(loaiCt);
      if (!m) return { ok: false, ma: "loai_khong_co" };
      if (NS && !NS.moDuoc(m.moTu, ben.thoiKy)) return { ok: false, ma: "chua_mo_thoi_ky" };
      if (m.canCo) {
        const coNha = tt.dsCongTrinh.some(c => c.ben === benId && c.hp > 0 && c.xong && c.loai === m.canCo);
        if (!coNha) return { ok: false, ma: "thieu_nha_tien_quyet", can: m.canCo };
      }
      const gh = NS ? NS.gioiHan(m, ben.thoiKy) : (typeof m.gioiHan === "number" ? m.gioiHan : null);
      if (gh != null) {
        const dangCo = tt.dsCongTrinh.filter(c => c.ben === benId && c.hp > 0 && c.loai === loaiCt).length;
        if (dangCo >= gh) return { ok: false, ma: "qua_gioi_han" };
      }
      ox = Math.floor(ox); oz = Math.floor(oz);
      if (oBiChiem(ox, oz, m.rong, m.sau)) return { ok: false, ma: "o_bi_chan" };
      if (!duTaiNguyen(ben.kho, m.gia)) return { ok: false, ma: "thieu_tai_nguyen" };

      const giaTra = Object.assign({}, m.gia);
      truTaiNguyen(ben.kho, giaTra);

      if (!m.diQuaDuoc) {
        for (let dz = 0; dz < m.sau; dz++) {
          for (let dx = 0; dx < m.rong; dx++) L.datChan(tt.luoi, ox + dx, oz + dz, true);
        }
      }

      const toiDa = m.soCau * m.mauMoiCau; // Luật 0B: máu = số câu × máu mỗi câu
      const ct = {
        id: tt.demId.ct++,
        ben: benId,
        loai: loaiCt,
        cap: 1,
        ox, oz,
        rong: m.rong,
        sau: m.sau,
        soCau: m.soCau,
        mauMoiCau: m.mauMoiCau,
        hp: toiDa,
        toiDa,
        thu: m.thu,
        cong: m.cong || 0,
        tam: m.tam || 0,
        nhipBanMs: Math.floor((m.nhipBanGiay || 2) * 1000),
        tiepBanTick: 0,
        xong: false,
        tienDoMs: 0,
        canMs: Math.max(100, Math.floor(m.giayXay * 1000)),
        giaDaTra: giaTra,
        hangSinh: [],
        tapHop: { ox: ox + m.rong, oz: oz + Math.floor(m.sau / 2) },
        nghienCuu: null,
        truLuongRuong: loaiCt === "ruong" ? Math.max(1, nguyen(chKt.ruong && chKt.ruong.tongTruLuong, 650)) : 0
      };
      tt.dsCongTrinh.push(ct);

      if (Array.isArray(dsNongDanId)) {
        dsNongDanId.forEach(idNd => giaoXay(benId, idNd, ct.id));
      }
      return { ok: true, ct };
    }

    function huyXay(benId, ctId) {
      const ct = timCt(ctId);
      const ben = timBen(benId);
      if (!ct || !ben || ct.ben !== benId || ct.hp <= 0 || ct.xong) return { ok: false, ma: "khong_huy_duoc" };
      hoanTaiNguyen(ben.kho, ct.giaDaTra || {});
      xoaCongTrinhKhoiBanDo(ct);
      return { ok: true };
    }

    function xoaCongTrinhKhoiBanDo(ct) {
      ct.hp = 0;
      ct.hangSinh = [];
      ct.nghienCuu = null;
      const m = mauCongTrinh(ct.loai);
      if (!m || !m.diQuaDuoc) {
        for (let dz = 0; dz < ct.sau; dz++) {
          for (let dx = 0; dx < ct.rong; dx++) L.datChan(tt.luoi, ct.ox + dx, ct.oz + dz, false);
        }
      }
      for (let i = 0; i < tt.dsDonVi.length; i++) {
        const u = tt.dsDonVi[i];
        if (u.hp > 0 && u.viec && u.viec.ctId === ct.id) u.viec = null;
      }
    }

    function giaoXay(benId, dvId, ctId) {
      const u = timDv(dvId), ct = timCt(ctId);
      if (!u || !ct || u.hp <= 0 || u.ben !== benId || u.loai !== "nong_dan") return false;
      if (ct.ben !== benId || ct.hp <= 0 || ct.xong) return false;
      u.lenh = null;
      u.viec = { kieu: "xay", ctId: ct.id };
      return true;
    }

    function giaoKhaiThac(benId, dvId, mucTieuId, laRuong) {
      const u = timDv(dvId);
      if (!u || u.hp <= 0 || u.ben !== benId || u.loai !== "nong_dan") return false;
      if (laRuong) {
        const rg = timCt(mucTieuId);
        if (!rg || rg.hp <= 0 || rg.loai !== "ruong" || rg.ben !== benId) return false;
        u.lenh = null;
        u.viec = rg.xong ? { kieu: "ruong", ctId: rg.id } : { kieu: "xay", ctId: rg.id };
        return true;
      }
      const ng = timNguon(mucTieuId);
      if (!ng || ng.truLuong <= 0) return false;
      u.lenh = null;
      u.viec = { kieu: "khai_thac", nguonId: ng.id, pha: "di_lay" };
      return true;
    }

    function xepSinh(benId, ctId, loaiDv, bienThe, soLuong) {
      const ben = timBen(benId), ct = timCt(ctId);
      if (!ben || ben.daLoai || !ct || ct.ben !== benId || ct.hp <= 0 || !ct.xong) return { ok: false, ma: "nha_khong_hop_le" };
      const sl = Math.max(1, nguyen(soLuong, 1));

      if (ct.loai === "leu") {
        if (loaiDv && loaiDv !== "nong_dan") return { ok: false, ma: "khong_sinh_loai_nay" };
        const sd = (chKt.nhaChinh && chKt.nhaChinh.sinhDan) || { gia: { luong_thuc: 25 }, giay: 15, hangToiDa: 5 };
        const toiDa = Math.max(1, nguyen(sd.hangToiDa, 5));
        if (ct.hangSinh.length >= toiDa) return { ok: false, ma: "hang_day" };
        let daXep = 0;
        for (let i = 0; i < sl && ct.hangSinh.length < toiDa; i++) {
          if (!duTaiNguyen(ben.kho, sd.gia)) break;
          const giaTra = Object.assign({}, sd.gia);
          truTaiNguyen(ben.kho, giaTra);
          ct.hangSinh.push({ loai: "nong_dan", bienThe: null, gia: giaTra, canMs: Math.max(100, Math.floor(so(sd.giay, 15) * 1000)), daMs: 0, choCho: false });
          daXep++;
        }
        return daXep > 0 ? { ok: true, so: daXep } : { ok: false, ma: "thieu_tai_nguyen" };
      }

      const m = ch.congTrinh && ch.congTrinh[ct.loai];
      if (!m || !Array.isArray(m.sinh) || !m.sinh.includes(loaiDv)) return { ok: false, ma: "khong_sinh_loai_nay" };
      const ql = ch.quan && ch.quan.loai && ch.quan.loai[loaiDv];
      if (!ql) return { ok: false, ma: "khong_co_loai_quan" };
      if (NS && !NS.moDuoc(ql.moTu, ben.thoiKy)) return { ok: false, ma: "chua_mo_thoi_ky" };
      let bt = null;
      if (ql.bienThe) {
        bt = bienThe || ql.bienTheMacDinh || "trinh_sat";
        const B = ql.bienThe[bt];
        if (!B) return { ok: false, ma: "bien_the_sai" };
        if (typeof B.moTuCap === "number" && (ben.capQuan[loaiDv] || 1) < B.moTuCap) return { ok: false, ma: "chua_du_cap_quan" };
      }
      const toiDa = NS ? NS.hangToiDa(ch, ct.loai, ct.cap) : 5;
      if (ct.hangSinh.length >= toiDa) return { ok: false, ma: "hang_day" };
      const gia = Q.giaLinh(loaiDv, ben.toc, bt);
      const giay = Q.giaySinh(loaiDv, ben.toc, ct.cap || 1, bt);
      let daXep = 0;
      for (let i = 0; i < sl && ct.hangSinh.length < toiDa; i++) {
        if (!duTaiNguyen(ben.kho, gia)) break;
        const giaTra = Object.assign({}, gia);
        truTaiNguyen(ben.kho, giaTra);
        ct.hangSinh.push({ loai: loaiDv, bienThe: bt, gia: giaTra, canMs: Math.max(100, giay * 1000), daMs: 0, choCho: false });
        daXep++;
      }
      return daXep > 0 ? { ok: true, so: daXep } : { ok: false, ma: "thieu_tai_nguyen" };
    }

    function huySinh(benId, ctId, viTri) {
      const ben = timBen(benId), ct = timCt(ctId);
      if (!ben || !ct || ct.ben !== benId || ct.hp <= 0 || !ct.hangSinh.length) return { ok: false, ma: "hang_rong" };
      const idx = Number.isInteger(viTri) ? viTri : (ct.hangSinh.length - 1);
      if (idx < 0 || idx >= ct.hangSinh.length) return { ok: false, ma: "vi_tri_sai" };
      const pt = ct.hangSinh.splice(idx, 1)[0];
      hoanTaiNguyen(ben.kho, pt.gia || {});
      return { ok: true };
    }

    function nangCapQuan(benId, ctId, loaiQuan) {
      const ben = timBen(benId), ct = timCt(ctId);
      if (!ben || ben.daLoai || !ct || ct.ben !== benId || ct.hp <= 0 || !ct.xong) return { ok: false, ma: "nha_khong_hop_le" };
      if (ct.nghienCuu) return { ok: false, ma: "dang_nghien_cuu" };
      const m = ch.congTrinh && ch.congTrinh[ct.loai];
      if (!m || !Array.isArray(m.sinh) || !m.sinh.includes(loaiQuan)) return { ok: false, ma: "nha_khong_khop" };
      const capHien = ben.capQuan[loaiQuan] || 1;
      const capMoi = capHien + 1;
      const capToiDa = tt.congBang ? nguyen(td.congBang && td.congBang.soToiDaCapQuanTrongTran, 3) : 3;
      if (capMoi > capToiDa) return { ok: false, ma: "da_toi_da" };
      const gn = Q.giaNang(loaiQuan, capMoi);
      if (!gn) return { ok: false, ma: "khong_co_cap" };
      if (gn.gia && gn.gia.sat > 0 && NS && !NS.moDuoc("do_sat", ben.thoiKy) && (ben.kho.sat || 0) < gn.gia.sat) {
        return { ok: false, ma: "thieu_tai_nguyen" };
      }
      if (!duTaiNguyen(ben.kho, gn.gia || {})) return { ok: false, ma: "thieu_tai_nguyen" };
      truTaiNguyen(ben.kho, gn.gia || {});
      ct.nghienCuu = { kieu: "quan", loaiQuan, capMoi, daMs: 0, canMs: Math.max(100, Math.floor(so(gn.giay, 60) * 1000)) };
      return { ok: true };
    }

    function nangCapBanDo(benId, ctId) {
      const ben = timBen(benId), ct = timCt(ctId);
      if (!ben || ben.daLoai || !ct || ct.ben !== benId || ct.hp <= 0 || !ct.xong || ct.loai !== "hoc_vien") {
        return { ok: false, ma: "can_hoc_vien" };
      }
      if (tt.danhTatCa) return { ok: false, ma: "danh_tat_ca_khong_co" };
      const coDongDoi = tt.dsBen.some(b => b.id !== benId && b.doi === ben.doi);
      if (!coDongDoi) return { ok: false, ma: "khong_co_dong_doi" };
      if (ben.nangCapBanDo || ben.daNangCapBanDo || ct.nghienCuu) return { ok: false, ma: "da_nang_cap" };
      const nc = (chKt.hocVien && chKt.hocVien.nangCapBanDo) || { gia: { go: 100, vang: 100 }, giay: 60 };
      if (!duTaiNguyen(ben.kho, nc.gia)) return { ok: false, ma: "thieu_tai_nguyen" };
      truTaiNguyen(ben.kho, nc.gia);
      ben.daNangCapBanDo = true;
      ct.nghienCuu = { kieu: "ban_do", daMs: 0, canMs: Math.max(100, Math.floor(so(nc.giay, 60) * 1000)) };
      return { ok: true };
    }

    // Tìm chỗ cất gần nhất nhận loại tài nguyên này của bên mình
    function timChoCatGan(benId, taiNguyen, xm, zm) {
      let tot = null, kcTot = Infinity;
      for (let i = 0; i < tt.dsCongTrinh.length; i++) {
        const c = tt.dsCongTrinh[i];
        if (c.ben !== benId || c.hp <= 0 || !c.xong) continue;
        let nhan = c.loai === "leu";
        if (!nhan) {
          const m = ch.congTrinh && ch.congTrinh[c.loai];
          if (m) {
            if (typeof m.sucChua === "number" || (m.sucChua && m.sucChua[taiNguyen] > 0)) nhan = true;
            if (Array.isArray(m.cat) && m.cat.includes(taiNguyen)) nhan = true;
          }
        }
        if (!nhan) continue;
        const cx = (c.ox * DON_VI_O) + Math.floor((c.rong * DON_VI_O) / 2);
        const cz = (c.oz * DON_VI_O) + Math.floor((c.sau * DON_VI_O) / 2);
        const dx = cx - xm, dz = cz - zm;
        const d2 = dx * dx + dz * dz;
        if (d2 < kcTot) { kcTot = d2; tot = c; }
      }
      return tot;
    }

    function timNguonCungLoaiGan(taiNguyen, ox, oz) {
      const bk = Math.max(3, nguyen(chKt.banKinhTuChuyen, 10));
      const bk2 = bk * bk;
      let tot = null, d2Tot = Infinity;
      for (let i = 0; i < tt.dsNguon.length; i++) {
        const ng = tt.dsNguon[i];
        if (ng.truLuong <= 0 || ng.taiNguyen !== taiNguyen) continue;
        const dx = ng.ox - ox, dz = ng.oz - oz;
        const d2 = dx * dx + dz * dz;
        if (d2 <= bk2 && d2 < d2Tot) { d2Tot = d2; tot = ng; }
      }
      return tot;
    }

    // Di chuyển điểm cố định về đích (txm, tzm), trả khoảng cách còn lại (đơn vị mili-ô)
    function diVeDiem(u, txm, tzm, dtMs) {
      const dx = txm - u.xm, dz = tzm - u.zm;
      const kc = isqrt(dx * dx + dz * dz);
      const buoc = Math.max(1, Math.floor((so(u.chiSo.tocDo, 1.5) * DON_VI_O * dtMs) / 1000));
      if (kc <= buoc) {
        u.xm = txm; u.zm = tzm;
        u.ox = Math.floor(u.xm / DON_VI_O);
        u.oz = Math.floor(u.zm / DON_VI_O);
        return 0;
      }
      u.xm += Math.floor((dx * buoc) / kc);
      u.zm += Math.floor((dz * buoc) / kc);
      u.ox = Math.floor(u.xm / DON_VI_O);
      u.oz = Math.floor(u.zm / DON_VI_O);
      return kc - buoc;
    }

    function khoangCachMepCt(xm, zm, ct) {
      const x0 = ct.ox * DON_VI_O, z0 = ct.oz * DON_VI_O;
      const x1 = (ct.ox + ct.rong) * DON_VI_O, z1 = (ct.oz + ct.sau) * DON_VI_O;
      const gx = xm < x0 ? x0 : (xm > x1 ? x1 : xm);
      const gz = zm < z0 ? z0 : (zm > z1 ? z1 : zm);
      const dx = gx - xm, dz = gz - zm;
      return { kc: isqrt(dx * dx + dz * dz), gx, gz };
    }

    // Chạy một nhịp kinh tế dtMs; trả mảng sự kiện đã xảy ra trong tick
    function buocTick(tick, dtMs) {
      const suKien = [];
      const tamLamM = Math.floor(so(chKt.tamLam, 1.8) * DON_VI_O);
      const sucMang = Math.max(1, nguyen(chKt.sucMang, 10));
      const heSoNguoi = Math.max(1, so(ch.xay && ch.xay.heSoNguoi, 2));

      // 1. Nông dân làm việc (xây / khai thác nguồn / làm ruộng) theo thứ tự id tăng dần
      const thoXayTheoCt = Object.create(null);
      for (let i = 0; i < tt.dsDonVi.length; i++) {
        const u = tt.dsDonVi[i];
        if (u.hp <= 0 || u.loai !== "nong_dan" || !u.viec) continue;
        const ben = timBen(u.ben);
        if (!ben || ben.daLoai) continue;

        if (u.viec.kieu === "xay") {
          const ct = timCt(u.viec.ctId);
          if (!ct || ct.hp <= 0 || ct.xong) {
            u.viec = (ct && ct.hp > 0 && ct.xong && ct.loai === "ruong") ? { kieu: "ruong", ctId: ct.id } : null;
            continue;
          }
          const m = khoangCachMepCt(u.xm, u.zm, ct);
          if (m.kc > tamLamM) {
            diVeDiem(u, m.gx, m.gz, dtMs);
          } else {
            thoXayTheoCt[ct.id] = (thoXayTheoCt[ct.id] || 0) + 1;
          }
          continue;
        }

        if (u.viec.kieu === "khai_thac") {
          if (!u.tui) u.tui = { loai: null, so: 0, leMili: 0 };
          let ng = timNguon(u.viec.nguonId);

          // Nếu túi đã đầy hoặc nguồn đã hết mà trong túi có đồ -> mang về cất
          if (u.viec.pha === "di_cat" || u.tui.so >= sucMang || ((!ng || ng.truLuong <= 0) && u.tui.so > 0)) {
            u.viec.pha = "di_cat";
            const choCat = timChoCatGan(u.ben, u.tui.loai, u.xm, u.zm);
            if (!choCat) continue;
            const m = khoangCachMepCt(u.xm, u.zm, choCat);
            if (m.kc > tamLamM) {
              diVeDiem(u, m.gx, m.gz, dtMs);
            } else {
              const daCat = catVaoKho(ben, u.tui.loai, u.tui.so);
              if (daCat > 0) {
                u.tui.so -= daCat;
                suKien.push({ tick, kieu: "khai_thac", ben: ben.id, taiNguyen: u.tui.loai, soLuong: daCat });
              }
              if (u.tui.so === 0) {
                const tnCu = u.tui.loai;
                u.tui.loai = null; u.tui.leMili = 0;
                if (!ng || ng.truLuong <= 0) ng = timNguonCungLoaiGan(tnCu, u.ox, u.oz);
                if (ng && ng.truLuong > 0) {
                  u.viec.nguonId = ng.id;
                  u.viec.pha = "di_lay";
                } else {
                  u.viec = null;
                }
              }
            }
            continue;
          }

          if (!ng || ng.truLuong <= 0) {
            u.viec = null;
            continue;
          }

          const nxm = ng.ox * DON_VI_O + 500, nzm = ng.oz * DON_VI_O + 500;
          const dx = nxm - u.xm, dz = nzm - u.zm;
          const kc = isqrt(dx * dx + dz * dz);
          if (kc > tamLamM) {
            diVeDiem(u, nxm, nzm, dtMs);
          } else {
            if (u.tui.loai && u.tui.loai !== ng.taiNguyen) {
              u.tui.so = 0; u.tui.leMili = 0;
            }
            u.tui.loai = ng.taiNguyen;
            const nhip = so(chKt.nhipKhaiThac && chKt.nhipKhaiThac[ng.taiNguyen], 1.0);
            u.tui.leMili += Math.floor(nhip * dtMs);
            const lay = Math.floor(u.tui.leMili / 1000);
            if (lay > 0) {
              u.tui.leMili %= 1000;
              const thucLay = Math.min(lay, ng.truLuong, sucMang - u.tui.so);
              if (thucLay > 0) {
                ng.truLuong -= thucLay;
                u.tui.so += thucLay;
                if (ng.truLuong <= 0) {
                  ng.truLuong = 0;
                  L.datChan(tt.luoi, ng.ox, ng.oz, false);
                  suKien.push({ tick, kieu: "nguon_can", nguonId: ng.id, taiNguyen: ng.taiNguyen });
                }
              }
            }
            if (u.tui.so >= sucMang || ng.truLuong <= 0) u.viec.pha = "di_cat";
          }
          continue;
        }

        if (u.viec.kieu === "ruong") {
          if (!u.tui) u.tui = { loai: null, so: 0, leMili: 0 };
          const rg = timCt(u.viec.ctId);
          if ((!rg || rg.hp <= 0 || rg.truLuongRuong <= 0) && u.tui.so <= 0) {
            u.viec = null;
            continue;
          }
          if (u.viec.pha === "di_cat" || u.tui.so >= sucMang || ((!rg || rg.hp <= 0 || rg.truLuongRuong <= 0) && u.tui.so > 0)) {
            u.viec.pha = "di_cat";
            const choCat = timChoCatGan(u.ben, "luong_thuc", u.xm, u.zm);
            if (!choCat) continue;
            const m = khoangCachMepCt(u.xm, u.zm, choCat);
            if (m.kc > tamLamM) {
              diVeDiem(u, m.gx, m.gz, dtMs);
            } else {
              const daCat = catVaoKho(ben, "luong_thuc", u.tui.so);
              if (daCat > 0) {
                u.tui.so -= daCat;
                suKien.push({ tick, kieu: "khai_thac", ben: ben.id, taiNguyen: "luong_thuc", soLuong: daCat });
              }
              if (u.tui.so === 0) {
                u.tui.loai = null; u.tui.leMili = 0;
                if (rg && rg.hp > 0 && rg.truLuongRuong > 0) u.viec.pha = "lam";
                else u.viec = null;
              }
            }
            continue;
          }
          const rxm = rg.ox * DON_VI_O + Math.floor((rg.rong * DON_VI_O) / 2);
          const rzm = rg.oz * DON_VI_O + Math.floor((rg.sau * DON_VI_O) / 2);
          const dx = rxm - u.xm, dz = rzm - u.zm;
          if (isqrt(dx * dx + dz * dz) > tamLamM) {
            diVeDiem(u, rxm, rzm, dtMs);
          } else {
            u.tui.loai = "luong_thuc";
            const nhip = so(chKt.ruong && chKt.ruong.nhipLam, 1.2);
            u.tui.leMili += Math.floor(nhip * dtMs);
            const lay = Math.floor(u.tui.leMili / 1000);
            if (lay > 0) {
              u.tui.leMili %= 1000;
              const thucLay = Math.min(lay, rg.truLuongRuong, sucMang - u.tui.so);
              if (thucLay > 0) {
                rg.truLuongRuong -= thucLay;
                u.tui.so += thucLay;
                if (rg.truLuongRuong <= 0) {
                  rg.truLuongRuong = 0;
                  suKien.push({ tick, kieu: "ruong_can", ctId: rg.id, ben: ben.id });
                }
              }
            }
            if (u.tui.so >= sucMang || rg.truLuongRuong <= 0) u.viec.pha = "di_cat";
          }
        }
      }

      // 2. Tiến độ xây công trình, hàng sinh đơn vị và nghiên cứu nâng cấp theo id công trình tăng dần
      for (let i = 0; i < tt.dsCongTrinh.length; i++) {
        const ct = tt.dsCongTrinh[i];
        if (ct.hp <= 0) continue;
        const ben = timBen(ct.ben);
        if (!ben || ben.daLoai) continue;

        if (!ct.xong) {
          const n = thoXayTheoCt[ct.id] || 0;
          if (n > 0) {
            const tocXay = (n * (heSoNguoi + 1)) / (n + heSoNguoi);
            ct.tienDoMs += Math.floor(dtMs * tocXay);
            if (ct.tienDoMs >= ct.canMs) {
              ct.tienDoMs = ct.canMs;
              ct.xong = true;
              suKien.push({ tick, kieu: "xay_xong", ben: ben.id, ctId: ct.id, loai: ct.loai });
              // Nông dân vừa xây xong ruộng tự chuyển sang canh tác ruộng đó
              for (let j = 0; j < tt.dsDonVi.length; j++) {
                const u = tt.dsDonVi[j];
                if (u.hp > 0 && u.viec && u.viec.kieu === "xay" && u.viec.ctId === ct.id) {
                  u.viec = ct.loai === "ruong" ? { kieu: "ruong", ctId: ct.id, pha: "lam" } : null;
                }
              }
            }
          }
          continue;
        }

        // Hàng sinh dân / quân
        if (ct.hangSinh && ct.hangSinh.length > 0) {
          const dau = ct.hangSinh[0];
          if (dau.daMs < dau.canMs) dau.daMs = Math.min(dau.canMs, dau.daMs + dtMs);
          if (dau.daMs >= dau.canMs) {
            const canSuat = suatCuaLoai(dau.loai);
            if (suatHienCo(ben.id) + canSuat <= gioiHanSuat(ben.id)) {
              ct.hangSinh.shift();
              dau.choCho = false;
              const th = ct.tapHop || { ox: ct.ox + ct.rong, oz: ct.oz };
              const oRa = L.oTrongGan(tt.luoi, th.ox, th.oz, { x: ct.ox, y: ct.oz }, 8) || { x: ct.ox, y: ct.oz };
              let cs, capDv = 1;
              if (dau.loai === "nong_dan") {
                cs = BD.chiSoNongDan(ch, td, ben.toc);
              } else {
                capDv = ben.capQuan[dau.loai] || 1;
                cs = Q.chiSoLinh(dau.loai, { bienThe: dau.bienThe, toc: ben.toc, cap: capDv, thoiKy: ben.thoiKy });
              }
              const dvMoi = {
                id: tt.demId.dv++,
                ben: ben.id,
                toc: ben.toc,
                loai: dau.loai,
                bienThe: cs.bienThe || dau.bienThe || null,
                cap: capDv,
                xm: oRa.x * DON_VI_O + 500,
                zm: oRa.y * DON_VI_O + 500,
                ox: oRa.x,
                oz: oRa.y,
                hp: cs.hp,
                toiDa: cs.hp,
                chiSo: Object.assign({}, cs),
                tiepDanhTick: 0,
                lenh: null,
                viec: null,
                tui: dau.loai === "nong_dan" ? { loai: null, so: 0, leMili: 0 } : null,
                trungThanh: 100
              };
              tt.dsDonVi.push(dvMoi);
              suKien.push({ tick, kieu: "sinh_xong", ben: ben.id, dvId: dvMoi.id, loai: dvMoi.loai, bienThe: dvMoi.bienThe });
            } else {
              dau.choCho = true; // dừng ở 100% chờ trả suất / thêm Nhà ở
            }
          }
        }

        // Nghiên cứu nâng cấp tại nhà
        if (ct.nghienCuu) {
          ct.nghienCuu.daMs += dtMs;
          if (ct.nghienCuu.daMs >= ct.nghienCuu.canMs) {
            const nc = ct.nghienCuu;
            ct.nghienCuu = null;
            if (nc.kieu === "quan") {
              ben.capQuan[nc.loaiQuan] = nc.capMoi;
              // Cập nhật chỉ số mọi đơn vị loại này đang sống (giữ phần máu đang thiếu theo mục 4 dac_ta_quan.md)
              for (let j = 0; j < tt.dsDonVi.length; j++) {
                const u = tt.dsDonVi[j];
                if (u.hp > 0 && u.ben === ben.id && u.loai === nc.loaiQuan) {
                  const thieu = Math.max(0, u.toiDa - u.hp);
                  const csMoi = Q.chiSoLinh(u.loai, { bienThe: u.bienThe, toc: ben.toc, cap: nc.capMoi, thoiKy: ben.thoiKy });
                  u.cap = nc.capMoi;
                  u.chiSo = Object.assign({}, csMoi);
                  u.toiDa = csMoi.hp;
                  u.hp = Math.max(1, csMoi.hp - thieu);
                }
              }
              const bac = nc.capMoi >= 3 ? "cao_cap" : "trung_cap";
              suKien.push({ tick, kieu: "nang_cap", ben: ben.id, ma: "quan_" + nc.loaiQuan + "_" + nc.capMoi, bac, loaiQuan: nc.loaiQuan, capMoi: nc.capMoi });
            } else if (nc.kieu === "ban_do") {
              ben.nangCapBanDo = true;
              suKien.push({ tick, kieu: "nang_cap", ben: ben.id, ma: "hoc_vien_ban_do", bac: "co_ban", banDoDongDoi: true });
            }
          }
        }
      }

      return suKien;
    }

    // Kiểm tra một bên còn khả năng tạo ra thêm đơn vị hoặc còn nguồn đang khai thác không (dùng xét bế tắc Q9)
    function conKhaNangPhatTrien(benId) {
      const ben = timBen(benId);
      if (!ben || ben.daLoai) return false;
      for (let i = 0; i < tt.dsCongTrinh.length; i++) {
        const c = tt.dsCongTrinh[i];
        if (c.ben === benId && c.hp > 0 && c.hangSinh && c.hangSinh.length > 0 && !c.hangSinh[0].choCho) return true;
        if (c.ben === benId && c.hp > 0 && c.loai === "ruong" && c.truLuongRuong > 0) {
          const coDan = tt.dsDonVi.some(u => u.ben === benId && u.hp > 0 && u.loai === "nong_dan");
          if (coDan) return true;
        }
      }
      const coNguonCon = tt.dsNguon.some(ng => ng.truLuong > 0);
      const coDan = tt.dsDonVi.some(u => u.ben === benId && u.hp > 0 && u.loai === "nong_dan");
      if (coNguonCon && coDan) return true;
      // Kiểm còn đủ tài nguyên trong kho để sinh ít nhất 1 dân hoặc 1 lính tại nhà đã có không
      if (suatHienCo(benId) < gioiHanSuat(benId)) {
        for (let i = 0; i < tt.dsCongTrinh.length; i++) {
          const c = tt.dsCongTrinh[i];
          if (c.ben !== benId || c.hp <= 0 || !c.xong) continue;
          if (c.loai === "leu") {
            const sd = (chKt.nhaChinh && chKt.nhaChinh.sinhDan) || { gia: { luong_thuc: 25 } };
            if (duTaiNguyen(ben.kho, sd.gia)) return true;
          } else {
            const m = ch.congTrinh && ch.congTrinh[c.loai];
            if (m && Array.isArray(m.sinh)) {
              for (let s = 0; s < m.sinh.length; s++) {
                const gia = Q.giaLinh(m.sinh[s], ben.toc);
                if (duTaiNguyen(ben.kho, gia)) return true;
              }
            }
          }
        }
      }
      return false;
    }

    return {
      Q,
      mauCongTrinh,
      sucChua,
      suatCuaLoai,
      suatHienCo,
      gioiHanSuat,
      datMongXay,
      huyXay,
      xoaCongTrinhKhoiBanDo,
      giaoXay,
      giaoKhaiThac,
      xepSinh,
      huySinh,
      nangCapQuan,
      nangCapBanDo,
      buocTick,
      conKhaNangPhatTrien
    };
  }

  const API = { tao, DON_VI_TINH_SUAT };
  goc.KC_DT_KINH_TE_TRAN = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
// 07/12/2026 16:59 - BƯỚC: TC_D12C5a
