// ================================================================
// FILE: dt/dt_co_van.js
// CHỨC NĂNG: MODULE LÕI THUẦN CỐ VẤN ĐỘC LẬP 4 CẤP THEO 4 ĐỜI (TC_D12C5e;
//            đặc tả repo_rieng dau_truong_tri_thuc/dac_ta_co_van.md bản 1.0,
//            dac_ta_chien_dau_tgt.md mục 2.3).
//            - Dùng chung qua adapter cho: ⚔️ Thách đấu (TC_D12C5e),
//              🏞️ Thung Lũng (TC_D12C5e2), 🛡️ Thử thách (TC_D12C5f).
//            - Hệ 4 cấp theo 4 đời (tương thích ngược so/trung/cao -> 1/2/3):
//                + Cấp 0 (chỉ Thung Lũng): chưa nâng cấp -> quyetDinhDieuQuan trả [].
//                + Cấp 1 (Đồ đá):    đúng 0,40 · tiếp viện gần (1 lệnh / 4,0s, r=10).
//                + Cấp 2 (Đồ đồng):  đúng 0,55 · thêm kết liễu & khắc chế (2 lệnh / 3,0s, r=14).
//                + Cấp 3 (Đồ sắt):   đúng 0,70 · thêm rút máu thấp & bảo vệ trọng yếu (3 lệnh / 2,2s, r=18).
//                + Cấp 4 (Đế quốc):  đúng 0,82 · thêm phối hợp Thủ lĩnh (8 ô) & chia hướng (4 lệnh / 1,5s, r=24).
//            - Bất biến: tất định 100% (xorshift32), không DOM, không Math.random, không Date.now,
//              không sửa chienTruong đầu vào, tôn trọng sương mù dichThay, không đổi chỉ số quân,
//              không xây nhà / mua dân / tiêu tài nguyên, không ghi Sổ Ghi Nhớ của bé.
// HÀM KHAI RA (goc.KC_DT_CO_VAN; node: module.exports):
//   KHOA_LUU, chuanCap(cap, md), docChoPhep(storage?), luuChoPhep(bat, storage?),
//   chuanCauHinh(chTranDau), xacSuatTheoCap(cap, chTranDau, congBang),
//   quyetDinhDieuQuan(chienTruong, cap, tuyChon),
//   tao({ hatGiong, cauHinhTranDau, congBang, nhipMs, dsBen, hieuUngMod }) -> {
//     cfg, choPhep, datChoPhep, tiepQuan, traQuyen, duocTraLoiThuCong,
//     buoc, dieuQuan, trangThai, bamTrangThai
//   }
// BƯỚC: TC_D12C5e - NGÀY: 23/12/2026 16:22 · sửa TC_D12C5e2 29/12/2026 16:19 (hàm tất định cho Thung Lũng: chuanCauHinhThungLung, hoSoPhepThungLung, taoBoPhepThungLung)
// ================================================================
(function (goc) {
  "use strict";

  const KHOA_LUU = "kc_dt_co_van_cho_phep";

  const CAP_MAC_DINH_BANG = {
    "1": {
      tenDoi: "Đồ đá",
      chuKyDieuQuanGiay: 4.0,
      banKinhTiepVien: 10,
      lenhMoiChuKy: 1,
      uuTienKhacChe: false,
      rutMauThap: false,
      nguongRutMau: 0.25,
      phoiHopThuLinh: false,
      chiaHuong: false
    },
    "2": {
      tenDoi: "Đồ đồng",
      chuKyDieuQuanGiay: 3.0,
      banKinhTiepVien: 14,
      lenhMoiChuKy: 2,
      uuTienKhacChe: true,
      rutMauThap: false,
      nguongRutMau: 0.25,
      phoiHopThuLinh: false,
      chiaHuong: false
    },
    "3": {
      tenDoi: "Đồ sắt",
      chuKyDieuQuanGiay: 2.2,
      banKinhTiepVien: 18,
      lenhMoiChuKy: 3,
      uuTienKhacChe: true,
      rutMauThap: true,
      nguongRutMau: 0.25,
      phoiHopThuLinh: false,
      chiaHuong: false
    },
    "4": {
      tenDoi: "Đế quốc",
      chuKyDieuQuanGiay: 1.5,
      banKinhTiepVien: 24,
      lenhMoiChuKy: 4,
      uuTienKhacChe: true,
      rutMauThap: true,
      nguongRutMau: 0.25,
      phoiHopThuLinh: true,
      chiaHuong: true
    }
  };

  const XAC_SUAT_MD = { "1": 0.4, "2": 0.55, "3": 0.7, "4": 0.82 };

  // Bảng tương khắc mặc định khớp cau_hinh.json quan.khac (dùng khi chienTruong không truyền heSoKhac)
  const KHAC_MAC_DINH = {
    bo_binh:    { bo_binh: 1.0, cung_binh: 0.8, ki_binh: 1.5, xe_pha_cua: 1.5, xe_ban_da: 1.2, cong_trinh: 0.7, tuong_cong: 0.7, quai: 1.0, nong_dan: 1.0 },
    cung_binh:  { bo_binh: 1.5, cung_binh: 1.0, ki_binh: 0.8, xe_pha_cua: 0.4, xe_ban_da: 0.8, cong_trinh: 0.35, tuong_cong: 0.35, quai: 1.1, nong_dan: 1.0 },
    ki_binh:    { bo_binh: 0.8, cung_binh: 1.5, ki_binh: 1.0, xe_pha_cua: 1.0, xe_ban_da: 1.5, cong_trinh: 0.7, tuong_cong: 0.7, quai: 1.0, nong_dan: 1.2 },
    xe_pha_cua: { bo_binh: 0.2, cung_binh: 0.2, ki_binh: 0.2, xe_pha_cua: 0.3, xe_ban_da: 0.3, cong_trinh: 2.5, tuong_cong: 4.0, quai: 0.5, nong_dan: 0.2 },
    xe_ban_da:  { bo_binh: 1.0, cung_binh: 1.0, ki_binh: 1.0, xe_pha_cua: 1.0, xe_ban_da: 1.0, cong_trinh: 2.0, tuong_cong: 2.0, quai: 1.0, nong_dan: 1.0 }
  };

  const UU_TIEN_BAO_VE = {
    thu_linh: 100,
    nha_chinh: 90,
    tram_xa: 75,
    tru: 60,
    khac: 30
  };

  const so = (v, md) => (typeof v === "number" && isFinite(v) ? v : md);
  const nguyen = (v, md) => Math.floor(so(v, md));
  const chuanTen = t => String(t || "").trim().toLowerCase();
  const lamTron2 = v => Math.round(v * 100) / 100;

  function chuanCap(cap, md) {
    const mdSo = (() => {
      if (typeof md === "number" && isFinite(md)) {
        const n = Math.round(md);
        if (n >= 1 && n <= 4) return n;
      }
      if (typeof md === "string") {
        const s = md.trim().toLowerCase();
        if (s === "so" || s === "do_da" || s === "1") return 1;
        if (s === "trung" || s === "do_dong" || s === "2") return 2;
        if (s === "cao" || s === "do_sat" || s === "3") return 3;
        if (s === "de_quoc" || s === "4") return 4;
      }
      return 2;
    })();
    if (typeof cap === "number" && isFinite(cap)) {
      const n = Math.round(cap);
      return n >= 1 && n <= 4 ? n : mdSo;
    }
    if (cap == null || cap === "") return mdSo;
    const s = String(cap).trim().toLowerCase();
    if (s === "1" || s === "so" || s === "do_da") return 1;
    if (s === "2" || s === "trung" || s === "do_dong") return 2;
    if (s === "3" || s === "cao" || s === "do_sat") return 3;
    if (s === "4" || s === "de_quoc") return 4;
    return mdSo;
  }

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
    const phep = td.phep || {};
    const xs = cv.xacSuatDung || {};
    const capRaw = cv.cap || {};

    const nghi = Array.isArray(cv.nghiCauGiay) && cv.nghiCauGiay.length >= 2
      ? [Math.max(0.5, so(cv.nghiCauGiay[0], 5)), Math.max(0.5, so(cv.nghiCauGiay[1], 8))]
      : [5, 8];
    const nghiMin = Math.min(nghi[0], nghi[1]);
    const nghiMax = Math.max(nghi[0], nghi[1]);

    const capMacDinh = chuanCap(cv.capMacDinh, 2);
    const capCongBang = chuanCap(cb.coVan, 2);

    // Đọc xác suất đúng 4 cấp (giữ tương thích ngược nếu JSON cũ chỉ có so / trung / cao)
    const kepXs = (v, md) => Math.max(0.05, Math.min(0.95, so(v, md)));
    const xacSuatDung = {
      "1": kepXs(xs["1"] !== undefined ? xs["1"] : xs.so, XAC_SUAT_MD["1"]),
      "2": kepXs(xs["2"] !== undefined ? xs["2"] : xs.trung, XAC_SUAT_MD["2"]),
      "3": kepXs(xs["3"] !== undefined ? xs["3"] : xs.cao, XAC_SUAT_MD["3"]),
      "4": kepXs(xs["4"], XAC_SUAT_MD["4"])
    };

    const cap = {};
    for (let i = 1; i <= 4; i++) {
      const k = String(i);
      const md = CAP_MAC_DINH_BANG[k];
      const r = capRaw[k] || {};
      cap[k] = {
        tenDoi: typeof r.tenDoi === "string" && r.tenDoi.trim() ? r.tenDoi.trim() : md.tenDoi,
        chuKyDieuQuanGiay: Math.max(0.5, Math.min(30, so(r.chuKyDieuQuanGiay, md.chuKyDieuQuanGiay))),
        banKinhTiepVien: Math.max(4, Math.min(120, so(r.banKinhTiepVien, md.banKinhTiepVien))),
        lenhMoiChuKy: Math.max(1, Math.min(12, nguyen(r.lenhMoiChuKy, md.lenhMoiChuKy))),
        uuTienKhacChe: r.uuTienKhacChe !== undefined ? !!r.uuTienKhacChe : md.uuTienKhacChe,
        rutMauThap: r.rutMauThap !== undefined ? !!r.rutMauThap : md.rutMauThap,
        nguongRutMau: Math.max(0.05, Math.min(0.6, so(r.nguongRutMau, md.nguongRutMau))),
        phoiHopThuLinh: r.phoiHopThuLinh !== undefined ? !!r.phoiHopThuLinh : md.phoiHopThuLinh,
        chiaHuong: r.chiaHuong !== undefined ? !!r.chiaHuong : md.chiaHuong
      };
    }

    return {
      hetNhipGiay: Math.max(1, Math.min(600, Math.round(so(cv.hetNhipGiay, 20)))),
      soLanNoiLai: Math.max(0, Math.min(10, nguyen(cv.soLanNoiLai, 1))),
      capMacDinh,
      capCongBang,
      nghiCauGiay: [nghiMin, nghiMax],
      banKinhHienDien: Math.max(2, Math.min(30, so(cv.banKinhHienDien, so(phep.banKinhHienDien, 8)))),
      xacSuatDung,
      cap,
      hoiChieuGiay: Math.max(0.5, Math.min(30, so(hd.hoiChieuGiay, 3))),
      rotMangThuaGiay: Math.max(1, Math.min(600, Math.round(so(tr.rotMangThuaGiay, 60))))
    };
  }

  function xacSuatTheoCap(cap, chTranDau, congBang) {
    const cfg = chuanCauHinh(chTranDau);
    const c = congBang ? cfg.capCongBang : chuanCap(cap, cfg.capMacDinh);
    return cfg.xacSuatDung[String(c)];
  }

  // ---------------- NHÁNH B: ĐIỀU QUÂN CHIẾN ĐẤU (THUẦN, TẤT ĐỊNH) ----------------
  function taoHamKhac(heSoKhacVao) {
    if (typeof heSoKhacVao === "function") {
      return (loaiTa, dich) => {
        const cot = dich.laCongTrinh
          ? ((dich.loai === "tuong" || dich.loai === "cong") ? "tuong_cong" : "cong_trinh")
          : dich.loai;
        const v = heSoKhacVao(loaiTa, cot);
        return typeof v === "number" && isFinite(v) ? v : 1;
      };
    }
    const bang = heSoKhacVao && typeof heSoKhacVao === "object" ? heSoKhacVao : KHAC_MAC_DINH;
    return (loaiTa, dich) => {
      const cot = dich.laCongTrinh
        ? ((dich.loai === "tuong" || dich.loai === "cong") ? "tuong_cong" : "cong_trinh")
        : dich.loai;
      const hang = bang[loaiTa];
      if (!hang) return 1;
      const v = hang[cot];
      return typeof v === "number" && isFinite(v) ? v : 1;
    };
  }

  function laThuLinhDv(d) {
    return !!(d && (d.laThuLinh || d.loai === "thu_linh"));
  }

  function laDonViChienDau(d) {
    if (!d) return false;
    if (laThuLinhDv(d)) return false;
    if (d.loai === "nong_dan" || d.loai === "thay_hoi_mau") return false;
    return true;
  }

  function laChiCongTrinh(d) {
    return !!(d && (d.chiDanhCongTrinh || d.loai === "xe_pha_cua"));
  }

  function hopLeMucTieuCho(dv, dich) {
    if (!dv || !dich) return false;
    if (laChiCongTrinh(dv) && !dich.laCongTrinh) return false;
    return true;
  }

  function tiLeMau(u) {
    if (!u || typeof u.hp !== "number" || typeof u.hpToiDa !== "number" || u.hpToiDa <= 0) return 1;
    return Math.max(0, Math.min(1, u.hp / u.hpToiDa));
  }

  function khoangCach(a, b) {
    return Math.hypot(so(a.x, 0) - so(b.x, 0), so(a.z, 0) - so(b.z, 0));
  }

  function trongVongGioiHan(pt, vong) {
    if (!vong || typeof vong.duoiToiDa !== "number" || !(vong.duoiToiDa > 0)) return true;
    return Math.hypot(so(pt.x, 0) - so(vong.tamX, 0), so(pt.z, 0) - so(vong.tamZ, 0)) <= vong.duoiToiDa;
  }

  function diemKhacChe(hamKhac, dv, dich) {
    let hs = hamKhac(dv.loai, dich);
    if (dv.loai === "ki_binh" && (dich.loai === "thay_hoi_mau" || dich.loai === "cung_binh")) {
      hs = Math.max(hs, 1.45);
    }
    return hs;
  }

  function xepCumDich(dichDs, tamX, tamZ) {
    // Gom các địch thấy được thành cụm tách biệt nếu cách nhau >= 8 ô hoặc góc nhìn từ căn cứ lệch >= 60°
    const cum = [];
    const sorted = dichDs.slice().sort((a, b) => a.id - b.id);
    for (let i = 0; i < sorted.length; i++) {
      const e = sorted[i];
      const gx = so(e.x, 0) - tamX;
      const gz = so(e.z, 0) - tamZ;
      const gocE = Math.atan2(gz, gx);
      let gan = null;
      for (let j = 0; j < cum.length; j++) {
        const c = cum[j];
        const kc = Math.hypot(so(e.x, 0) - c.x, so(e.z, 0) - c.z);
        const lechGoc = Math.abs(Math.atan2(Math.sin(gocE - c.goc), Math.cos(gocE - c.goc)));
        if (kc < 8 && lechGoc < Math.PI / 3) {
          gan = c;
          break;
        }
      }
      if (!gan) {
        cum.push({ x: so(e.x, 0), z: so(e.z, 0), goc: gocE, ds: [e] });
      } else {
        gan.ds.push(e);
        const n = gan.ds.length;
        gan.x = (gan.x * (n - 1) + so(e.x, 0)) / n;
        gan.z = (gan.z * (n - 1) + so(e.z, 0)) / n;
        gan.goc = Math.atan2(gan.z - tamZ, gan.x - tamX);
      }
    }
    cum.sort((a, b) => {
      if (b.ds.length !== a.ds.length) return b.ds.length - a.ds.length;
      return a.ds[0].id - b.ds[0].id;
    });
    return cum;
  }

  function tinhViTriThuLinh(tamTran, diemRut, bkHienDien) {
    const kcAnToan = Math.min(5, Math.max(2, bkHienDien - 2));
    if (diemRut && isFinite(diemRut.x) && isFinite(diemRut.z)) {
      const vx = diemRut.x - tamTran.x;
      const vz = diemRut.z - tamTran.z;
      const len = Math.hypot(vx, vz);
      if (len > 0.5) {
        return {
          x: lamTron2(tamTran.x + (vx / len) * Math.min(kcAnToan, len)),
          z: lamTron2(tamTran.z + (vz / len) * Math.min(kcAnToan, len))
        };
      }
    }
    return { x: lamTron2(tamTran.x), z: lamTron2(tamTran.z) };
  }

  function quyetDinhDieuQuan(chienTruong, cap, tuyChon) {
    if (cap === 0 || cap === "0") return [];
    const ct = chienTruong || {};
    const tc = tuyChon || {};
    const cfg = chuanCauHinh(tc.cauHinhTranDau);
    const capSo = tc.congBang ? cfg.capCongBang : chuanCap(cap, cfg.capMacDinh);
    const capCfg = cfg.cap[String(capSo)];
    if (!capCfg) return [];

    const maxLenh = capCfg.lenhMoiChuKy;
    const bkTiepVien = capCfg.banKinhTiepVien;
    const nguongRut = capCfg.nguongRutMau;
    const bkHienDien = cfg.banKinhHienDien;
    const vong = ct.vongGioiHan || null;
    const diemRut = ct.diemRut && isFinite(ct.diemRut.x) && isFinite(ct.diemRut.z)
      ? { x: so(ct.diemRut.x, 0), z: so(ct.diemRut.z, 0) }
      : (vong && isFinite(vong.tamX) && isFinite(vong.tamZ) ? { x: so(vong.tamX, 0), z: so(vong.tamZ, 0) } : null);

    // Tôn trọng sương mù: chỉ nhìn thấy danh sách dichThay do adapter truyền vào
    const dichGoc = Array.isArray(ct.dichThay) ? ct.dichThay : [];
    const dichThay = dichGoc
      .filter(e => e && (e.hp == null || e.hp > 0) && trongVongGioiHan(e, vong))
      .slice()
      .sort((a, b) => (Number(a.id) || 0) - (Number(b.id) || 0));

    if (!dichThay.length) return [];

    const taGoc = Array.isArray(ct.donViTa) ? ct.donViTa : [];
    const donViTa = taGoc
      .filter(u => u && (u.hp == null || u.hp > 0))
      .slice()
      .sort((a, b) => (Number(a.id) || 0) - (Number(b.id) || 0));

    if (!donViTa.length) return [];

    const hamKhac = taoHamKhac(ct.heSoKhac);
    const daGiao = new Set();
    const lenh = [];
    const conCho = () => lenh.length < maxLenh;
    const themLenh = item => {
      if (!conCho() || !item || !Array.isArray(item.ids) || !item.ids.length) return false;
      lenh.push(item);
      for (let i = 0; i < item.ids.length; i++) daGiao.add(item.ids[i]);
      return true;
    };

    const thuLinh = donViTa.find(laThuLinhDv) || null;
    const dsChienDau = donViTa.filter(laDonViChienDau);
    const laRanh = u => (u.ranh !== undefined ? !!u.ranh : !u.dangDanh);
    const tamGocX = vong && isFinite(vong.tamX) ? so(vong.tamX, 0) : (diemRut ? diemRut.x : so(donViTa[0].x, 0));
    const tamGocZ = vong && isFinite(vong.tamZ) ? so(vong.tamZ, 0) : (diemRut ? diemRut.z : so(donViTa[0].z, 0));
    const dichQuan = dichThay.filter(e => !e.laCongTrinh);
    const cacCum = xepCumDich(dichQuan.length ? dichQuan : dichThay, tamGocX, tamGocZ);

    // 1. Cấp >= 3: Rút lính (và thầy hồi máu) gần hết máu về điểm an toàn
    if (capCfg.rutMauThap && diemRut && conCho()) {
      const dsRut = donViTa
        .filter(u => !laThuLinhDv(u) && u.loai !== "nong_dan" && !daGiao.has(u.id))
        .filter(u => {
          if (tiLeMau(u) > nguongRut) return false;
          if (khoangCach(u, diemRut) <= 2.5) return false;
          return !!u.dangDanh || dichThay.some(e => !e.laCongTrinh && khoangCach(u, e) <= 6);
        })
        .sort((a, b) => tiLeMau(a) - tiLeMau(b) || a.id - b.id);
      if (dsRut.length) {
        themLenh({
          kieu: "rut",
          ids: dsRut.map(u => u.id),
          x: lamTron2(diemRut.x),
          z: lamTron2(diemRut.z),
          lyDo: "rut_mau_thap"
        });
      }
    }

    // 2. Cấp 4: Phối hợp Thủ lĩnh (tự rút khi máu thấp; giữ trong vòng banKinhHienDien=8 ô để phép 100%)
    if (capCfg.phoiHopThuLinh && thuLinh && !daGiao.has(thuLinh.id) && conCho()) {
      const tlBiDeDoa = !!thuLinh.dangDanh || dichThay.some(e => !e.laCongTrinh && khoangCach(thuLinh, e) <= 8);
      if (diemRut && tiLeMau(thuLinh) <= nguongRut && tlBiDeDoa && khoangCach(thuLinh, diemRut) > 2.5) {
        themLenh({
          kieu: "rut",
          ids: [thuLinh.id],
          x: lamTron2(diemRut.x),
          z: lamTron2(diemRut.z),
          lyDo: "ho_tro_thu_linh"
        });
      } else {
        // Tìm tâm giao chiến đang diễn ra (ưu tiên vị trí đồng minh đang đánh)
        const dongMinhDanh = dsChienDau.filter(u => u.dangDanh && !daGiao.has(u.id));
        const dsMocDanh = dongMinhDanh.length ? dongMinhDanh : (cacCum.length ? [{ x: cacCum[0].x, z: cacCum[0].z }] : []);
        if (dsMocDanh.length) {
          let tx = 0, tz = 0;
          for (let i = 0; i < dsMocDanh.length; i++) { tx += so(dsMocDanh[i].x, 0); tz += so(dsMocDanh[i].z, 0); }
          const tamTran = { x: tx / dsMocDanh.length, z: tz / dsMocDanh.length };
          const kcTl = khoangCach(thuLinh, tamTran);
          if (kcTl > Math.max(1, bkHienDien - 1) && trongVongGioiHan(tamTran, vong)) {
            const dichAnToan = tinhViTriThuLinh(tamTran, diemRut, bkHienDien);
            themLenh({
              kieu: "ho_tro_thu_linh",
              ids: [thuLinh.id],
              x: dichAnToan.x,
              z: dichAnToan.z,
              lyDo: "ho_tro_thu_linh"
            });
          }
        }
      }
    }

    // 3. Cấp >= 3: Bảo vệ mục tiêu trọng yếu đang bị đánh hoặc bị áp sát
    if (capCfg.rutMauThap && conCho()) {
      const dsDiem = Array.isArray(ct.diemBaoVe) ? ct.diemBaoVe : [];
      const diemNguy = [];
      for (let i = 0; i < dsDiem.length; i++) {
        const dp = dsDiem[i];
        if (!dp) continue;
        const dichGan = dichThay
          .filter(e => !e.laCongTrinh && (khoangCach(dp, e) <= 8 || (dp.id != null && e.mucTieuId === dp.id)))
          .sort((a, b) => khoangCach(dp, a) - khoangCach(dp, b));
        if (!dp.biDanh && !dichGan.length) continue;
        const dichChon = dichGan[0] || dichThay.slice().sort((a, b) => khoangCach(dp, a) - khoangCach(dp, b))[0];
        if (!dichChon) continue;
        const diemUuTien = (so(UU_TIEN_BAO_VE[dp.loai], 30)) + so(dp.uuTien, 0) + (dp.biDanh ? 40 : 0);
        diemNguy.push({ dp, dich: dichChon, diemUuTien });
      }
      diemNguy.sort((a, b) => b.diemUuTien - a.diemUuTien || (Number(a.dp.id) || 0) - (Number(b.dp.id) || 0));

      if (diemNguy.length) {
        const mucBv = diemNguy[0];
        let ungVien = dsChienDau.filter(u =>
          !daGiao.has(u.id) && laRanh(u) && hopLeMucTieuCho(u, mucBv.dich) && khoangCach(u, mucBv.dp) <= bkTiepVien
        );
        if (!ungVien.length) {
          // Trường hợp khẩn cấp: không còn quân rảnh gần nhà -> gọi lính chưa nhận lệnh gần nhất
          ungVien = dsChienDau.filter(u =>
            !daGiao.has(u.id) && hopLeMucTieuCho(u, mucBv.dich) && khoangCach(u, mucBv.dp) <= bkTiepVien
          );
        }
        ungVien.sort((a, b) => khoangCach(a, mucBv.dich) - khoangCach(b, mucBv.dich) || a.id - b.id);
        if (ungVien.length) {
          // Nếu Cấp 4 có >= 2 hướng tách biệt thì chỉ trích phần quân vừa đủ giữ điểm trọng yếu
          const soGiu = (capCfg.chiaHuong && cacCum.length >= 2 && ungVien.length >= 2)
            ? Math.max(1, Math.ceil(ungVien.length / cacCum.length))
            : ungVien.length;
          themLenh({
            kieu: "danh",
            ids: ungVien.slice(0, soGiu).map(u => u.id),
            mucTieuId: mucBv.dich.id,
            lyDo: "bao_ve_trong_yeu"
          });
        }
      }
    }

    // 4. Cấp 4: Chia quân chặn nhiều hướng khi có >= 2 cụm địch tách biệt
    if (capCfg.chiaHuong && cacCum.length >= 2 && conCho()) {
      const dsRanhCh = dsChienDau.filter(u => !daGiao.has(u.id) && laRanh(u));
      if (dsRanhCh.length >= 2 || (dsRanhCh.length >= 1 && lenh.some(x => x.lyDo === "bao_ve_trong_yeu"))) {
        const daNhanMuc = new Set(lenh.filter(x => x.kieu === "danh" && x.mucTieuId != null).map(x => x.mucTieuId));
        const cumChuaCo = cacCum.filter(c => !c.ds.some(e => daNhanMuc.has(e.id)));
        const cumDaCo = cacCum.filter(c => c.ds.some(e => daNhanMuc.has(e.id)));
        const thuTuCum = cumChuaCo.concat(cumDaCo);
        const soCumMax = Math.min(thuTuCum.length, Math.max(1, maxLenh - lenh.length));
        const cumCho = cumChuaCo.length ? cumChuaCo.slice(0, soCumMax) : thuTuCum.slice(0, soCumMax);
        const gomTheoDich = new Map();
        const daChia = new Set();

        for (let ci = 0; ci < cumCho.length; ci++) {
          const c = cumCho[ci];
          const dichCum = c.ds.slice().sort((a, b) => a.id - b.id);
          // Ưu tiên lính đang rảnh gần cụm và khắc chế tốt nhất (mỗi hướng chưa có quân ít nhất 1 đơn vị)
          const chonU = dsRanhCh
            .filter(u => !daChia.has(u.id) && dichCum.some(e => hopLeMucTieuCho(u, e) && khoangCach(u, e) <= bkTiepVien))
            .map(u => {
              let bestE = dichCum[0], bestScore = -Infinity;
              for (let ei = 0; ei < dichCum.length; ei++) {
                const e = dichCum[ei];
                if (!hopLeMucTieuCho(u, e)) continue;
                const sc = diemKhacChe(hamKhac, u, e) * 10 - khoangCach(u, e) * 0.4;
                if (sc > bestScore) { bestScore = sc; bestE = e; }
              }
              return { u, bestE, score: bestScore };
            })
            .sort((a, b) => b.score - a.score || a.u.id - b.u.id)[0];

          if (chonU) {
            daChia.add(chonU.u.id);
            const k = chonU.bestE.id;
            if (!gomTheoDich.has(k)) gomTheoDich.set(k, []);
            gomTheoDich.get(k).push(chonU.u.id);
          }
        }

        // Phân bổ các đơn vị còn lại về cụm gần nhất / khắc chế tốt nhất
        const conLai = dsRanhCh.filter(u => !daChia.has(u.id));
        for (let i = 0; i < conLai.length; i++) {
          const u = conLai[i];
          let bestDich = null, bestScore = -Infinity;
          for (let ci = 0; ci < cumCho.length; ci++) {
            const c = cumCho[ci];
            for (let ei = 0; ei < c.ds.length; ei++) {
              const e = c.ds[ei];
              if (!hopLeMucTieuCho(u, e)) continue;
              const kc = khoangCach(u, e);
              if (kc > bkTiepVien) continue;
              const sc = diemKhacChe(hamKhac, u, e) * 10 - kc * 0.5;
              if (sc > bestScore) { bestScore = sc; bestDich = e; }
            }
          }
          if (bestDich) {
            if (!gomTheoDich.has(bestDich.id)) gomTheoDich.set(bestDich.id, []);
            gomTheoDich.get(bestDich.id).push(u.id);
          }
        }

        const cacMucDich = Array.from(gomTheoDich.entries()).sort((a, b) => a[0] - b[0]);
        for (let i = 0; i < cacMucDich.length && conCho(); i++) {
          themLenh({
            kieu: "danh",
            ids: cacMucDich[i][1].sort((a, b) => a - b),
            mucTieuId: cacMucDich[i][0],
            lyDo: "chia_huong"
          });
        }
      }
    }

    // 5. Cấp >= 2: Kết liễu địch gần hết máu & chọn mục tiêu khắc chế
    if (capCfg.uuTienKhacChe && conCho()) {
      const dsRanh = dsChienDau.filter(u => !daGiao.has(u.id) && laRanh(u));
      if (dsRanh.length) {
        // 5a. Kết liễu địch <= 35% máu (ưu tiên quân sống trước công trình)
        const dichYeu = dichThay
          .filter(e => e.hp != null && e.hpToiDa > 0 && tiLeMau(e) <= 0.35)
          .sort((a, b) => {
            const ctA = a.laCongTrinh ? 1 : 0;
            const ctB = b.laCongTrinh ? 1 : 0;
            if (ctA !== ctB) return ctA - ctB;
            return tiLeMau(a) - tiLeMau(b) || a.id - b.id;
          });
        for (let i = 0; i < dichYeu.length && conCho(); i++) {
          const e = dichYeu[i];
          const gan = dsRanh
            .filter(u => !daGiao.has(u.id) && hopLeMucTieuCho(u, e) && khoangCach(u, e) <= bkTiepVien)
            .sort((a, b) => khoangCach(a, e) - khoangCach(b, e) || a.id - b.id);
          if (gan.length) {
            themLenh({
              kieu: "danh",
              ids: gan.map(u => u.id),
              mucTieuId: e.id,
              lyDo: "ket_lieu"
            });
            break;
          }
        }

        // 5b. Khắc chế binh chủng (Bộ chặn Kị, Cung tỉa Bộ, Kị áp sát Cung/Thầy)
        if (conCho()) {
          const conRanh = dsChienDau.filter(u => !daGiao.has(u.id) && laRanh(u));
          const nhomKhac = new Map();
          for (let i = 0; i < conRanh.length; i++) {
            const u = conRanh[i];
            let bestDich = null, bestHs = 1.05, bestKc = Infinity;
            for (let j = 0; j < dichThay.length; j++) {
              const e = dichThay[j];
              if (!hopLeMucTieuCho(u, e)) continue;
              const kc = khoangCach(u, e);
              if (kc > bkTiepVien) continue;
              const hs = diemKhacChe(hamKhac, u, e);
              if (hs > bestHs + 0.01 || (Math.abs(hs - bestHs) <= 0.01 && hs > 1.05 && kc < bestKc)) {
                bestHs = hs;
                bestKc = kc;
                bestDich = e;
              }
            }
            if (bestDich) {
              if (!nhomKhac.has(bestDich.id)) nhomKhac.set(bestDich.id, { hs: bestHs, ids: [] });
              nhomKhac.get(bestDich.id).ids.push(u.id);
            }
          }
          const dsNhom = Array.from(nhomKhac.entries())
            .sort((a, b) => b[1].hs - a[1].hs || b[1].ids.length - a[1].ids.length || a[0] - b[0]);
          for (let i = 0; i < dsNhom.length && conCho(); i++) {
            themLenh({
              kieu: "danh",
              ids: dsNhom[i][1].ids.sort((a, b) => a - b),
              mucTieuId: dsNhom[i][0],
              lyDo: "khac_che"
            });
          }
        }
      }
    }

    // 6. Mọi cấp (1..4): Tiếp viện gần — gọi lính rảnh gần nhất đánh địch đang tấn công / gần nhất
    if (conCho()) {
      const conRanh = dsChienDau.filter(u => !daGiao.has(u.id) && laRanh(u));
      if (conRanh.length) {
        const dichXep = dichThay.slice().sort((a, b) => {
          const tcA = a.dangTanCong ? 1 : 0;
          const tcB = b.dangTanCong ? 1 : 0;
          if (tcA !== tcB) return tcB - tcA;
          const ctA = a.laCongTrinh ? 1 : 0;
          const ctB = b.laCongTrinh ? 1 : 0;
          if (ctA !== ctB) return ctA - ctB;
          const kcA = Math.min(...conRanh.map(u => khoangCach(u, a)));
          const kcB = Math.min(...conRanh.map(u => khoangCach(u, b)));
          return kcA - kcB || a.id - b.id;
        });

        for (let i = 0; i < dichXep.length && conCho(); i++) {
          const e = dichXep[i];
          const ung = conRanh
            .filter(u => !daGiao.has(u.id) && hopLeMucTieuCho(u, e) && khoangCach(u, e) <= bkTiepVien)
            .sort((a, b) => khoangCach(a, e) - khoangCach(b, e) || a.id - b.id);
          if (ung.length) {
            themLenh({
              kieu: "danh",
              ids: ung.map(u => u.id),
              mucTieuId: e.id,
              lyDo: "tiep_vien"
            });
          }
        }
      }
    }

    return lenh;
  }

  // ---------------- BỘ ĐIỀU KHIỂN PHIÊN TRẬN ----------------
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
    const chuKyDieuQuanTick = capSo => {
      const c = cfg.cap[String(chuanCap(capSo, cfg.capMacDinh))];
      const giay = c ? c.chuKyDieuQuanGiay : 3.0;
      return Math.max(1, Math.ceil((giay * 1000) / nhipMs));
    };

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
        tickDieuQuanTiep: 0,
        soCauDaTraLoi: 0,
        soCauDung: 0,
        soLenhDieuQuan: 0,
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
      } else if (tc.cap != null) {
        st.cap = chuanCap(tc.cap, st.cap);
      }
      st.dangTiepQuan = true;
      st.tickTiepQuan = t;
      st.tickCauTiep = t + nghiTick(st.rng);
      st.tickDieuQuanTiep = t;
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

    function buoc(tick, dsGiaoChien, rngNgoai) {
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

        const r = typeof rngNgoai === "function" ? rngNgoai : st.rng;
        const vaiTro = gc.vaiTro === "thu" ? "thu" : "cong";
        const trongCuaSo = gc.trongCuaSo !== false;
        const xs = xacSuatTheoCap(st.cap, cfgRaw, congBang);
        const dung = r() < xs;
        const roll = r();
        const hieuUng = HU && typeof HU.tinh === "function"
          ? HU.tinh({ vaiTro, trongCuaSo, dung, hetGio: false, xacSuatTung: roll }, cfgRaw)
          : (vaiTro === "cong" && dung ? [{ kieu: "tung_phep" }] : []);

        st.soCauDaTraLoi++;
        if (dung) st.soCauDung++;
        st.tickCauTiep = t + nghiTick(r) + hoiChieuTick;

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

    function dieuQuan(tenHoacId, tickHoacChienTruong, chienTruongTuy) {
      const st = tim(tenHoacId);
      if (!st) return [];
      const coTick = typeof tickHoacChienTruong === "number";
      const tick = coTick ? Math.max(0, nguyen(tickHoacChienTruong, 0)) : null;
      const chienTruong = coTick ? chienTruongTuy : tickHoacChienTruong;
      if (!chienTruong) return [];
      if (!st.dangTiepQuan && !chienTruong._ep) return [];
      if (coTick && !chienTruong._ep && tick < st.tickDieuQuanTiep) return [];

      const dsLenh = quyetDinhDieuQuan(chienTruong, st.cap, {
        cauHinhTranDau: cfgRaw,
        congBang,
        rng: st.rng
      });
      if (coTick) {
        st.tickDieuQuanTiep = tick + chuKyDieuQuanTick(st.cap);
      }
      st.soLenhDieuQuan += dsLenh.length;
      return dsLenh;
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
        tickDieuQuanTiep: st.tickDieuQuanTiep,
        soCauDaTraLoi: st.soCauDaTraLoi,
        soCauDung: st.soCauDung,
        soLenhDieuQuan: st.soLenhDieuQuan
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
          st.tickDieuQuanTiep,
          st.soCauDaTraLoi,
          st.soCauDung,
          st.soLenhDieuQuan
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
      dieuQuan,
      trangThai,
      bamTrangThai
    };
  }

  const PHEP_CO_SO_MD = {
    tang_cong: { heSo: 1.35, giay: 7 },
    tang_thu: { heSo: 0.72, giay: 7 },
    hoi_mau: { tiLe: 0.22 },
    sat_thuong: { tiLe: 0.22 }
  };

  const NANG_CAP_TL_MD = {
    "1": { tenDoi: "Đồ đá", moTu: "do_da", gia: { go: 80, luong_thuc: 50 }, giay: 30 },
    "2": { tenDoi: "Đồ đồng", moTu: "do_dong", gia: { go: 150, da: 100, vang: 60 }, giay: 60 },
    "3": { tenDoi: "Đồ sắt", moTu: "do_sat", gia: { go: 250, da: 180, vang: 120, sat: 80 }, giay: 90 },
    "4": { tenDoi: "Đế quốc", moTu: "de_quoc", gia: { go: 400, da: 300, vang: 220, sat: 150 }, giay: 120 }
  };

  // ---------------- TC_D12C5e2: BỘ HÀM TẤT ĐỊNH CHO THUNG LŨNG ----------------
  function chuanCauHinhThungLung(cauHinh) {
    const raw = (cauHinh && cauHinh.coVanTl) || {};
    const pcRaw = raw.phepCoSo || {};
    const phepCoSo = {
      tang_cong: {
        heSo: Math.max(1, Math.min(2, so(pcRaw.tang_cong && pcRaw.tang_cong.heSo, PHEP_CO_SO_MD.tang_cong.heSo))),
        giay: Math.max(1, Math.min(20, so(pcRaw.tang_cong && pcRaw.tang_cong.giay, PHEP_CO_SO_MD.tang_cong.giay)))
      },
      tang_thu: {
        heSo: Math.max(0.3, Math.min(1, so(pcRaw.tang_thu && pcRaw.tang_thu.heSo, PHEP_CO_SO_MD.tang_thu.heSo))),
        giay: Math.max(1, Math.min(20, so(pcRaw.tang_thu && pcRaw.tang_thu.giay, PHEP_CO_SO_MD.tang_thu.giay)))
      },
      hoi_mau: {
        tiLe: Math.max(0.01, Math.min(0.5, so(pcRaw.hoi_mau && pcRaw.hoi_mau.tiLe, PHEP_CO_SO_MD.hoi_mau.tiLe)))
      },
      sat_thuong: {
        tiLe: Math.max(0.01, Math.min(0.5, so(pcRaw.sat_thuong && pcRaw.sat_thuong.tiLe, PHEP_CO_SO_MD.sat_thuong.tiLe)))
      }
    };
    const ncRaw = raw.nangCap || {};
    const nangCap = {};
    for (let c = 1; c <= 4; c++) {
      const k = String(c), md = NANG_CAP_TL_MD[k], m = ncRaw[k] || {};
      const gia = {};
      const nguonGia = m.gia && typeof m.gia === "object" ? m.gia : md.gia;
      for (const tn in nguonGia) if (so(nguonGia[tn], 0) > 0) gia[tn] = Math.floor(so(nguonGia[tn], 0));
      nangCap[k] = {
        tenDoi: typeof m.tenDoi === "string" && m.tenDoi.trim() ? m.tenDoi.trim() : md.tenDoi,
        moTu: typeof m.moTu === "string" && m.moTu.trim() ? m.moTu.trim() : md.moTu,
        gia,
        giay: Math.max(1, Math.floor(so(m.giay, md.giay)))
      };
    }
    return {
      batMacDinh: raw.batMacDinh !== false,
      heSoPhepOffline: Math.max(0, Math.min(1, so(raw.heSoPhepOffline, 0.5))),
      phepCoSo,
      nangCap
    };
  }

  function hoSoPhepThungLung(cap, cauHinh, cauHinhTranDau, coMat) {
    const c = Math.floor(so(cap, 0));
    if (c < 1) return null;
    const capSo = Math.min(4, c);
    const chCv = chuanCauHinh(cauHinhTranDau || {});
    const chTl = chuanCauHinhThungLung(cauHinh || {});
    return {
      cap: capSo,
      xs: so(chCv.xacSuatDung[String(capSo)], XAC_SUAT_MD[String(capSo)]),
      nghiTu: so(chCv.nghiCauGiay[0], 5),
      nghiDen: so(chCv.nghiCauGiay[1], 8),
      hoiMs: Math.max(0, Math.round(so(chCv.hoiChieuGiay, 3) * 1000)),
      hsOff: chTl.heSoPhepOffline,
      hsHu: so(chCv.heSoHuAnh, 0.8),
      coMat: !!coMat,
      phep: chTl.phepCoSo
    };
  }

  // RNG xorshift32 tach biet voi RNG don danh (khop bit-for-bit voi PL/pgSQL kc_dt_tq_tinh)
  function taoBoPhepThungLung(hat, ben, hoSo, b0) {
    if (!hoSo || !(so(hoSo.cap, 0) >= 1)) return null;
    const mask = ben === "a" ? 1597334677 : 2654435761;
    let s = ((Math.floor(so(hat, 1)) ^ mask) >>> 0) || 1;
    const rng = () => {
      s ^= (s << 13) >>> 0; s >>>= 0;
      s ^= s >>> 17;
      s ^= (s << 5) >>> 0; s >>>= 0;
      return s / 4294967296;
    };
    const nghiTu = so(hoSo.nghiTu, 5);
    const nghiDen = Math.max(nghiTu, so(hoSo.nghiDen, 8));
    const hoiMs = Math.max(0, Math.floor(so(hoSo.hoiMs, 3000)));
    const xs = so(hoSo.xs, XAC_SUAT_MD[String(Math.min(4, Math.max(1, Math.floor(so(hoSo.cap, 1)))))] || 0.4);
    const hsOff = Math.max(0, Math.min(1, so(hoSo.hsOff, 0.5)));
    const hsHu = Math.max(0, Math.min(1, so(hoSo.hsHu, 0.8)));
    const phep = hoSo.phep || PHEP_CO_SO_MD;
    const tcHs = so(phep.tang_cong && phep.tang_cong.heSo, PHEP_CO_SO_MD.tang_cong.heSo);
    const tcGiay = so(phep.tang_cong && phep.tang_cong.giay, PHEP_CO_SO_MD.tang_cong.giay);
    const ttHs = so(phep.tang_thu && phep.tang_thu.heSo, PHEP_CO_SO_MD.tang_thu.heSo);
    const ttGiay = so(phep.tang_thu && phep.tang_thu.giay, PHEP_CO_SO_MD.tang_thu.giay);
    const hmTiLe = so(phep.hoi_mau && phep.hoi_mau.tiLe, PHEP_CO_SO_MD.hoi_mau.tiLe);
    const stTiLe = so(phep.sat_thuong && phep.sat_thuong.tiLe, PHEP_CO_SO_MD.sat_thuong.tiLe);

    let tiep = Math.floor(so(b0, 0)) + Math.floor((nghiTu + rng() * (nghiDen - nghiTu)) * 1000);
    const P4 = ["tang_cong", "tang_thu", "hoi_mau", "sat_thuong"];
    const P3 = ["tang_cong", "tang_thu", "sat_thuong"];

    return {
      buoc(tMs, coQuanSong, coBiThuong, coMatHienTai) {
        if (!coQuanSong || tMs < tiep) return null;
        tiep = tMs + hoiMs + Math.floor((nghiTu + rng() * (nghiDen - nghiTu)) * 1000);
        const dung = rng() < xs;
        if (!dung) return null;
        const rChon = rng();
        const kieu = coBiThuong ? P4[Math.min(3, Math.floor(rChon * 4))] : P3[Math.min(2, Math.floor(rChon * 3))];
        const coMat = !!(hoSo.coMat || coMatHienTai);
        const hs = hsOff * (coMat ? 1 : hsHu);
        let heSo = 1, giay = 0, tiLe = 0;
        if (kieu === "tang_cong") {
          heSo = 1 + Math.max(0, tcHs - 1) * hs;
          giay = tcGiay;
        } else if (kieu === "tang_thu") {
          heSo = Math.max(0.3, 1 - Math.max(0, 1 - ttHs) * hs);
          giay = ttGiay;
        } else if (kieu === "hoi_mau") {
          tiLe = Math.max(0.01, hmTiLe * hs);
        } else {
          tiLe = Math.max(0.01, stTiLe * hs);
        }
        return {
          t: tMs,
          ben,
          kieu,
          heSo,
          giay,
          tiLe,
          nguoi: coMat ? "thu_linh" : "hu_anh",
          cv: Math.floor(so(hoSo.cap, 1))
        };
      }
    };
  }

  const API = {
    KHOA_LUU,
    chuanCap,
    docChoPhep,
    luuChoPhep,
    chuanCauHinh,
    chuanCauHinhThungLung,
    hoSoPhepThungLung,
    taoBoPhepThungLung,
    xacSuatTheoCap,
    quyetDinhDieuQuan,
    tao
  };

  goc.KC_DT_CO_VAN = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
// 23/12/2026 16:22 - BƯỚC: TC_D12C5e (nâng module Cố vấn độc lập 4 cấp theo 4 đời: Nhánh A hỏi đáp + Nhánh B quyetDinhDieuQuan, tương thích ngược so/trung/cao)
// 29/12/2026 16:19 - BƯỚC: TC_D12C5e2 (bổ sung chuanCauHinhThungLung, hoSoPhepThungLung, taoBoPhepThungLung tất định cho Thung Lũng)
