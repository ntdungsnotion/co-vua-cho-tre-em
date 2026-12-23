// ================================================================
// FILE: dt/dt_co_van.js
// CHỨC NĂNG: LÕI THUẦN CỐ VẤN TIẾP QUẢN KHI RỜI MẠNG (TC_D12C5e;
//            đặc tả repo_rieng dau_truong_tri_thuc/dac_ta_chien_dau_tgt.md mục 2.3, 7, 8).
//            - Phương án 1 (chủ dự án chốt 23/12/2026):
//                + 0..hetNhipGiay (20s): chờ bé tự nối lại.
//                + hetNhipGiay..rotMangThuaGiay (20..60s): nếu bé bật cho phép (mặc định true),
//                  Cố vấn tiếp quản tạm thời, trả lời câu hỏi thay khi quân đang giao chiến
//                  (không tăng chỉ số quân, không ghi lượt vào Sổ Ghi Nhớ của bé).
//                + Quay lại trước rotMangThuaGiay (trong hạn soLanNoiLai = 1 lần): trả quyền đúng tick,
//                  nhưng CHỈ hiệu lực từ câu hỏi sau (khóa hồi chiêu ngắn chống né câu khó).
//                + Quá rotMangThuaGiay (60s): vẫn xử thua theo luật TC_D12C5b3.
//            - Tất định 100% theo hạt giống phòng (xorshift32), không DOM, không Math.random, không Date.now.
// HÀM KHAI RA (goc.KC_DT_CO_VAN; node: module.exports):
//   KHOA_LUU, docChoPhep(storage?), luuChoPhep(bat, storage?),
//   chuanCauHinh(chTranDau), xacSuatTheoCap(cap, chTranDau, congBang),
//   tao({ hatGiong, cauHinhTranDau, congBang, nhipMs, dsBen }) -> {
//     cfg, choPhep, datChoPhep, tiepQuan, traQuyen, duocTraLoiThuCong,
//     buoc, trangThai, bamTrangThai
//   }
// BƯỚC: TC_D12C5e - NGÀY: 23/12/2026 11:16
// ================================================================
(function (goc) {
  "use strict";

  const KHOA_LUU = "kc_dt_co_van_cho_phep";
  const CAP_HOP_LE = ["so", "trung", "cao"];

  const so = (v, md) => (typeof v === "number" && isFinite(v) ? v : md);
  const nguyen = (v, md) => Math.floor(so(v, md));
  const chuanTen = t => String(t || "").trim().toLowerCase();
  const chuanCap = (cap, md) => {
    const c = String(cap || md || "trung").trim().toLowerCase();
    return CAP_HOP_LE.includes(c) ? c : (CAP_HOP_LE.includes(md) ? md : "trung");
  };

  function layStorage(storage) {
    if (storage) return storage;
    try {
      return typeof localStorage !== "undefined" ? localStorage : null;
    } catch (e) {
      return null;
    }
  }

  function docChoPhep(storage) {
    const s = layStorage(storage);
    if (!s || typeof s.getItem !== "function") return true;
    try {
      const v = s.getItem(KHOA_LUU);
      if (v === "0" || v === "false") return false;
      return true;
    } catch (e) {
      return true;
    }
  }

  function luuChoPhep(bat, storage) {
    const val = bat !== false;
    const s = layStorage(storage);
    if (s && typeof s.setItem === "function") {
      try { s.setItem(KHOA_LUU, val ? "1" : "0"); } catch (e) { /* bỏ qua */ }
    }
    return val;
  }

  function taoRng(hat) {
    let x = (Math.floor(Number(hat)) || 0x51f15e5) >>> 0;
    if (!x) x = 2463534242;
    return function () {
      x ^= x << 13; x >>>= 0;
      x ^= x >>> 17; x >>>= 0;
      x ^= x << 5; x >>>= 0;
      return x / 4294967296;
    };
  }

  function chuanCauHinh(chTranDau) {
    const td = chTranDau || {};
    const cv = td.coVan || {};
    const hd = td.hoiDap || {};
    const tr = td.tran || {};
    const cb = td.congBang || {};
    const xs = cv.xacSuatDung || {};
    const nghi = Array.isArray(cv.nghiCauGiay) && cv.nghiCauGiay.length >= 2
      ? [Math.max(0.5, so(cv.nghiCauGiay[0], 5)), Math.max(0.5, so(cv.nghiCauGiay[1], 8))]
      : [5, 8];
    const nghiMin = Math.min(nghi[0], nghi[1]);
    const nghiMax = Math.max(nghi[0], nghi[1]);
    const capMacDinh = chuanCap(cv.capMacDinh, "trung");
    const capCongBang = chuanCap(cb.coVan, "trung");
    return {
      hetNhipGiay: Math.max(1, Math.min(600, Math.round(so(cv.hetNhipGiay, 20)))),
      soLanNoiLai: Math.max(0, Math.min(10, nguyen(cv.soLanNoiLai, 1))),
      capMacDinh,
      capCongBang,
      nghiCauGiay: [nghiMin, nghiMax],
      xacSuatDung: {
        so: Math.max(0.05, Math.min(0.95, so(xs.so, 0.4))),
        trung: Math.max(0.05, Math.min(0.95, so(xs.trung, 0.55))),
        cao: Math.max(0.05, Math.min(0.95, so(xs.cao, 0.7)))
      },
      hoiChieuGiay: Math.max(0.5, Math.min(30, so(hd.hoiChieuGiay, 3))),
      rotMangThuaGiay: Math.max(1, Math.min(600, Math.round(so(tr.rotMangThuaGiay, 60))))
    };
  }

  function xacSuatTheoCap(cap, chTranDau, congBang) {
    const cfg = chuanCauHinh(chTranDau);
    const c = congBang ? cfg.capCongBang : chuanCap(cap, cfg.capMacDinh);
    return cfg.xacSuatDung[c];
  }

  function tao(opts) {
    const o = opts || {};
    const cfgRaw = o.cauHinhTranDau || {};
    const cfg = chuanCauHinh(cfgRaw);
    const congBang = !!o.congBang;
    const nhipMs = Math.max(20, nguyen(o.nhipMs, (cfgRaw.tran && cfgRaw.tran.nhipMs) || 100));
    const hatGiong = Math.floor(Number(o.hatGiong)) || 123456;
    const HU = o.hieuUngMod || goc.KC_DT_HIEU_UNG || null;

    const nghiTick = rng => {
      const giay = cfg.nghiCauGiay[0] + rng() * (cfg.nghiCauGiay[1] - cfg.nghiCauGiay[0]);
      return Math.max(1, Math.ceil((giay * 1000) / nhipMs));
    };
    const hoiChieuTick = Math.max(1, Math.ceil((cfg.hoiChieuGiay * 1000) / nhipMs));

    const theoTen = Object.create(null);
    const theoId = Object.create(null);
    const ds = [];

    (Array.isArray(o.dsBen) ? o.dsBen : []).forEach((b, idx) => {
      if (!b || b.laMay) return;
      const id = b.id != null ? b.id : (idx + 1);
      const tenMc = chuanTen(b.tenMc || b.tenTaiKhoan || b.ten || ("nguoi_" + id));
      const cap = congBang ? cfg.capCongBang : chuanCap(b.capCoVan, cfg.capMacDinh);
      const seed = (hatGiong ^ 0x51f15e5 ^ Math.imul(Number(id) || 1, 2654435761)) >>> 0;
      const st = {
        id,
        tenMc,
        choPhep: b.choPhepCoVan !== false,
        cap,
        dangTiepQuan: false,
        lanNoiLai: 0,
        hetLuotNoiLai: false,
        tickTiepQuan: null,
        tickTraQuyen: null,
        tickKhoaCauDen: 0,
        tickCauTiep: 0,
        soCauDaTraLoi: 0,
        soCauDung: 0,
        rng: taoRng(seed)
      };
      theoTen[tenMc] = st;
      theoId[String(id)] = st;
      ds.push(st);
    });

    function tim(tenHoacId) {
      if (tenHoacId == null) return null;
      if (typeof tenHoacId === "number") return theoId[String(tenHoacId)] || null;
      const s = String(tenHoacId);
      return theoTen[chuanTen(s)] || theoId[s] || null;
    }

    function datChoPhep(tenHoacId, bat) {
      const st = tim(tenHoacId);
      if (!st) return false;
      st.choPhep = bat !== false;
      return st.choPhep;
    }

    function choPhep(tenHoacId) {
      const st = tim(tenHoacId);
      return st ? st.choPhep : false;
    }

    function tiepQuan(tenHoacId, tick, tuyChon) {
      const st = tim(tenHoacId);
      if (!st) return { ok: false, lyDo: "khong_tim_thay" };
      const tc = tuyChon || {};
      if (!st.choPhep && !tc.ep) {
        return { ok: false, lyDo: "khong_cho_phep" };
      }
      if (st.dangTiepQuan) {
        return { ok: true, daTiepQuan: true, ben: st.id, tenMc: st.tenMc, cap: st.cap };
      }
      const t = Math.max(0, nguyen(tick, 0));
      if (congBang) {
        st.cap = cfg.capCongBang;
      } else if (tc.cap) {
        st.cap = chuanCap(tc.cap, st.cap);
      }
      st.dangTiepQuan = true;
      st.tickTiepQuan = t;
      st.tickCauTiep = t + nghiTick(st.rng);
      return { ok: true, ben: st.id, tenMc: st.tenMc, tick: t, cap: st.cap };
    }

    function traQuyen(tenHoacId, tick, hoiChieuGiay) {
      const st = tim(tenHoacId);
      if (!st) return { ok: false, duocTra: false, lyDo: "khong_tim_thay" };
      if (!st.dangTiepQuan) {
        return { ok: true, duocTra: false, lyDo: "khong_tiep_quan", lanNoiLai: st.lanNoiLai };
      }
      const t = Math.max(0, nguyen(tick, 0));
      if (st.lanNoiLai >= cfg.soLanNoiLai) {
        st.hetLuotNoiLai = true;
        return {
          ok: true,
          duocTra: false,
          hetLuotNoiLai: true,
          lanNoiLai: st.lanNoiLai,
          ben: st.id,
          tenMc: st.tenMc
        };
      }
      const hc = hoiChieuGiay != null ? Math.max(0.5, so(hoiChieuGiay, cfg.hoiChieuGiay)) : cfg.hoiChieuGiay;
      st.lanNoiLai++;
      st.dangTiepQuan = false;
      st.tickTraQuyen = t;
      st.hetLuotNoiLai = st.lanNoiLai >= cfg.soLanNoiLai;
      st.tickKhoaCauDen = t + Math.max(1, Math.ceil((hc * 1000) / nhipMs));
      return {
        ok: true,
        duocTra: true,
        lanNoiLai: st.lanNoiLai,
        hetLuotNoiLai: st.hetLuotNoiLai,
        tickKhoaCauDen: st.tickKhoaCauDen,
        ben: st.id,
        tenMc: st.tenMc,
        tuCauSau: true
      };
    }

    function duocTraLoiThuCong(tenHoacId, tick) {
      const st = tim(tenHoacId);
      if (!st) return { choPhep: true, lyDo: "", choGiay: 0 };
      const t = Math.max(0, nguyen(tick, 0));
      if (st.dangTiepQuan) {
        return { choPhep: false, lyDo: "co_van_dang_giu", choGiay: 0 };
      }
      if (t < st.tickKhoaCauDen) {
        return {
          choPhep: false,
          lyDo: "cho_cau_sau",
          choGiay: Math.max(0.1, Math.round(((st.tickKhoaCauDen - t) * nhipMs) / 100) / 10)
        };
      }
      return { choPhep: true, lyDo: "", choGiay: 0 };
    }

    function buoc(tick, dsGiaoChien) {
      const t = Math.max(0, nguyen(tick, 0));
      const ra = [];
      if (!Array.isArray(dsGiaoChien) || !dsGiaoChien.length) return ra;

      const daXet = new Set();
      for (let i = 0; i < dsGiaoChien.length; i++) {
        const gc = dsGiaoChien[i];
        if (!gc) continue;
        const st = tim(gc.tenMc != null ? gc.tenMc : gc.ben);
        if (!st || !st.dangTiepQuan || daXet.has(st.tenMc)) continue;
        daXet.add(st.tenMc);
        if (t < st.tickCauTiep) continue;

        const vaiTro = gc.vaiTro === "thu" ? "thu" : "cong";
        const trongCuaSo = gc.trongCuaSo !== false;
        const xs = xacSuatTheoCap(st.cap, cfgRaw, congBang);
        const dung = st.rng() < xs;
        const roll = st.rng();
        const hieuUng = HU && typeof HU.tinh === "function"
          ? HU.tinh({ vaiTro, trongCuaSo, dung, hetGio: false, xacSuatTung: roll }, cfgRaw)
          : (vaiTro === "cong" && dung ? [{ kieu: "tung_phep" }] : []);

        st.soCauDaTraLoi++;
        if (dung) st.soCauDung++;
        st.tickCauTiep = t + nghiTick(st.rng) + hoiChieuTick;

        ra.push({
          ben: st.id,
          tenMc: st.tenMc,
          tick: t,
          cap: st.cap,
          vaiTro,
          trongCuaSo,
          dung,
          roll,
          hieuUng,
          tuCoVan: true
        });
      }
      return ra;
    }

    function xuat(st) {
      return {
        id: st.id,
        tenMc: st.tenMc,
        choPhep: st.choPhep,
        cap: st.cap,
        dangTiepQuan: st.dangTiepQuan,
        lanNoiLai: st.lanNoiLai,
        hetLuotNoiLai: st.hetLuotNoiLai,
        tickTiepQuan: st.tickTiepQuan,
        tickTraQuyen: st.tickTraQuyen,
        tickKhoaCauDen: st.tickKhoaCauDen,
        tickCauTiep: st.tickCauTiep,
        soCauDaTraLoi: st.soCauDaTraLoi,
        soCauDung: st.soCauDung
      };
    }

    function trangThai(tenHoacId) {
      if (tenHoacId != null) {
        const st = tim(tenHoacId);
        return st ? xuat(st) : null;
      }
      const bang = {};
      for (let i = 0; i < ds.length; i++) bang[ds[i].tenMc] = xuat(ds[i]);
      return bang;
    }

    function bamTrangThai() {
      const chuoi = JSON.stringify(
        ds.slice().sort((a, b) => a.id - b.id).map(st => [
          st.id,
          st.choPhep ? 1 : 0,
          st.cap,
          st.dangTiepQuan ? 1 : 0,
          st.lanNoiLai,
          st.hetLuotNoiLai ? 1 : 0,
          st.tickTiepQuan,
          st.tickTraQuyen,
          st.tickKhoaCauDen,
          st.tickCauTiep,
          st.soCauDaTraLoi,
          st.soCauDung
        ])
      );
      let h = 0x811c9dc5;
      for (let i = 0; i < chuoi.length; i++) {
        h ^= chuoi.charCodeAt(i);
        h = Math.imul(h, 0x01000193) >>> 0;
      }
      return ("00000000" + h.toString(16)).slice(-8);
    }

    return {
      cfg,
      choPhep,
      datChoPhep,
      tiepQuan,
      traQuyen,
      duocTraLoiThuCong,
      buoc,
      trangThai,
      bamTrangThai
    };
  }

  const API = {
    KHOA_LUU,
    docChoPhep,
    luuChoPhep,
    chuanCauHinh,
    xacSuatTheoCap,
    tao
  };

  goc.KC_DT_CO_VAN = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
// 23/12/2026 11:16 - BƯỚC: TC_D12C5e (lõi thuần Cố vấn tiếp quản khi rời mạng, mặc định cho phép, tất định)
