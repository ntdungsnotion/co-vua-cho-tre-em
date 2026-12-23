// ================================================================
// FILE: dt/dt_phong_td.js
// CHỨC NĂNG: GHÉP PHÒNG & ĐỒNG BỘ TRẬN THÁCH ĐẤU 2–8 BÊN QUA MẠNG (TC_D12C5d;
//            đặc tả repo_rieng dau_truong_tri_thuc/dac_ta_chien_dau_tgt.md mục 6, 7, 8, Q19).
//            - Hàm thuần chạy được cả Node và trình duyệt:
//                + tinhCongBangHieuLuc(dsGhe)
//                + kiemBatDau(dsGhe)
//                + chuanHoaDsBen(dsGhe, bangMau, congBang)
//                + timBenCuaTaiKhoan(dsGhe, tenTaiKhoan)
//                + tinhBamTrangThai(tran)  (FNV-1a 32-bit phát hiện lệch kết quả giữa các máy)
//            - Bộ kết nối taoKetNoi({ be, laGia, dungKenhLocal }):
//                + Gọi 9 RPC Supabase kc_dt_ptd_* khi chạy trực tuyến thật.
//                + Hoặc chạy kênh giả lập dùng chung nhiều tab qua localStorage (?thu=1&mang=1).
// BƯỚC: TC_D12C5d - NGÀY: 08/12/2026 21:42
// ================================================================
(function (goc) {
  "use strict";

  const BANG_MA_PHONG = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const KHOA_GIA = "kc_dt_ptd_gia_v1";
  const TEN_TOC_MD = ["nhan", "quy", "tien"];
  const DOI_MAC_DINH = ["1", "2", "3", "4", "2", "3", "4", "2"];

  const CO_BAN_DO_HOP_LE = ["nho", "trung_binh", "lon"];
  function chuanCoBanDo(v) {
    const s = String(v || "").trim().toLowerCase();
    return CO_BAN_DO_HOP_LE.includes(s) ? s : "nho";
  }

  function chuanCapCoVan(v, md) {
    const macDinh = typeof md === "number" && md >= 1 && md <= 4 ? Math.round(md) : 2;
    if (typeof v === "number" && isFinite(v)) {
      const n = Math.round(v);
      return n >= 1 && n <= 4 ? n : macDinh;
    }
    const s = String(v || "").trim().toLowerCase();
    if (s === "1" || s === "so" || s === "do_da") return 1;
    if (s === "2" || s === "trung" || s === "do_dong") return 2;
    if (s === "3" || s === "cao" || s === "do_sat") return 3;
    if (s === "4" || s === "de_quoc") return 4;
    return macDinh;
  }

  function chuanTen(ten) {
    return String(ten || "").trim().toLowerCase();
  }

  function cloneJson(v) {
    return JSON.parse(JSON.stringify(v));
  }

  function tinhCongBangHieuLuc(dsGhe) {
    if (!Array.isArray(dsGhe)) return false;
    let soNguoi = 0;
    for (let i = 0; i < dsGhe.length; i++) {
      const g = dsGhe[i] || {};
      const k = g.kieu || "trong";
      if (k === "may") return false;
      if (k === "chu_phong" || k === "nguoi") {
        soNguoi++;
        if (!g.congBang) return false;
      }
    }
    return soNguoi >= 2;
  }

  function kiemBatDau(dsGhe) {
    if (!Array.isArray(dsGhe)) return { ok: false, ma: "thieu_doi", thongBao: "Thiếu danh sách ghế." };
    let soBen = 0;
    let tuDoId = 10;
    const dsDoi = new Set();
    for (let i = 0; i < dsGhe.length; i++) {
      const g = dsGhe[i] || {};
      const k = g.kieu || "trong";
      if (k === "trong") continue;
      if (k === "nguoi" && !g.sanSang) {
        return { ok: false, ma: "chua_san_sang", thongBao: "Cần tất cả người chơi bấm ✅ Sẵn sàng trước khi bắt đầu." };
      }
      soBen++;
      dsDoi.add(g.doi === "tu_do" ? ("td_" + (tuDoId++)) : String(g.doi || "1"));
    }
    if (soBen < 2 || dsDoi.size < 2) {
      return { ok: false, ma: "thieu_doi", thongBao: "Cần ít nhất 2 người chơi ở 2 đội khác nhau mới bắt đầu được." };
    }
    return { ok: true, ma: "ok", thongBao: "" };
  }

  function chuanHoaDsBen(dsGhe, bangMau, congBang) {
    const mau = Array.isArray(bangMau) && bangMau.length
      ? bangMau
      : ["#d93a3a", "#2f6fd6", "#2fa84f", "#e8b820", "#8a4fd0", "#ee7a1f", "#e0559a", "#1fb3b0"];
    const cb = typeof congBang === "boolean" ? (congBang && tinhCongBangHieuLuc(dsGhe)) : tinhCongBangHieuLuc(dsGhe);
    const hopLe = (Array.isArray(dsGhe) ? dsGhe : []).filter(g => g && g.kieu && g.kieu !== "trong");
    let tuDoId = 10;
    let soMay = 0;
    const dsBen = hopLe.map((g, idx) => {
      const id = idx + 1;
      const doi = g.doi === "tu_do" ? tuDoId++ : (Number(g.doi) || 1);
      const mauIdx = Number.isInteger(g.mauIdx) ? g.mauIdx : idx;
      const _mauHex = mau[((mauIdx % mau.length) + mau.length) % mau.length];
      if (g.kieu === "chu_phong" || g.kieu === "nguoi") {
        return {
          id,
          ten: g.tenHienThi || g.ten || ("Người chơi " + id),
          tenTaiKhoan: chuanTen(g.ten),
          toc: ["nhan", "quy", "tien"].includes(g.toc) ? g.toc : "nhan",
          doi,
          laMay: false,
          thoiKy: cb ? "do_da" : (g.thoiKy || "do_da"),
          capTuong: cb ? 1 : Math.max(1, Number(g.capTuong) || 1),
          choPhepCoVan: g.choPhepCoVan !== false,
          capCoVan: g.capCoVan || null,
          _mauHex
        };
      }
      soMay++;
      return {
        id,
        ten: "Máy " + soMay,
        toc: ["nhan", "quy", "tien"].includes(g.toc) ? g.toc : "nhan",
        doi,
        laMay: true,
        doKhoMay: ["de", "vua", "kho"].includes(g.doKho) ? g.doKho : "vua",
        thoiKy: "do_da",
        _mauHex
      };
    });
    const danhTatCa = hopLe.length > 0 && hopLe.every(g => g.doi === "tu_do");
    return { dsBen, danhTatCa, congBang: cb };
  }

  function timBenCuaTaiKhoan(dsGhe, tenTaiKhoan) {
    const mucTieu = chuanTen(tenTaiKhoan);
    if (!mucTieu || !Array.isArray(dsGhe)) return 1;
    let benDem = 0;
    for (let i = 0; i < dsGhe.length; i++) {
      const g = dsGhe[i] || {};
      if (!g.kieu || g.kieu === "trong") continue;
      benDem++;
      if ((g.kieu === "chu_phong" || g.kieu === "nguoi") && chuanTen(g.ten) === mucTieu) {
        return benDem;
      }
    }
    return 1;
  }

  function tinhBamTrangThai(tran) {
    if (!tran || !tran.tt) return "00000000";
    const tt = tran.tt;
    const dsDv = (tt.dsDonVi || [])
      .filter(u => u && u.hp > 0)
      .slice()
      .sort((a, b) => a.id - b.id)
      .map(u => [u.id, u.ben, u.ox, u.oz, Math.round(u.hp)]);
    const dsCt = (tt.dsCongTrinh || [])
      .filter(c => c && c.hp > 0)
      .slice()
      .sort((a, b) => a.id - b.id)
      .map(c => [c.id, c.ben, Math.round(c.hp), c.xong ? 1 : 0]);
    const dsBen = (tt.dsBen || [])
      .slice()
      .sort((a, b) => a.id - b.id)
      .map(b => {
        const k = b.kho || {};
        const vq = tran.vinhQuang && tran.vinhQuang.diem ? tran.vinhQuang.diem(b.id) : null;
        return [
          b.id,
          Math.round(k.go || 0),
          Math.round(k.luong_thuc || 0),
          Math.round(k.da || 0),
          Math.round(k.vang || 0),
          Math.round(k.sat || 0),
          vq ? Math.round(vq.tong || 0) : 0
        ];
      });
    const chuoi = JSON.stringify({
      t: typeof tran.tick === "function" ? tran.tick() : 0,
      dv: dsDv,
      ct: dsCt,
      b: dsBen
    });
    let h = 0x811c9dc5;
    for (let i = 0; i < chuoi.length; i++) {
      h ^= chuoi.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return ("00000000" + h.toString(16)).slice(-8);
  }

  // ---------------- KÊNH GIẢ LẬP LOCALSTORAGE (2 TAB CHROME TEST) ----------------
  function taoKenhLocal(be, tuyChon) {
    const tc = tuyChon || {};
    const rotMangMd = Math.max(1, Math.min(600, Math.round(Number(tc.rotMangThuaGiay) || 60)));
    const cvHetNhipMd = Math.max(1, Math.min(600, Math.round(Number(tc.coVanHetNhipGiay) || 20)));
    const cvNoiLaiMd = Math.max(0, Math.min(10, Math.floor(tc.coVanSoLanNoiLai != null ? Number(tc.coVanSoLanNoiLai) : 1)));
    const cvCapMd = chuanCapCoVan(tc.coVanCapMacDinh, 2);
    const hoiChieuMd = Math.max(1, Math.ceil(Number(tc.hoiChieuGiay) || 3));
    const docKho = () => {
      try {
        const raw = goc.localStorage ? goc.localStorage.getItem(KHOA_GIA) : null;
        const parsed = raw ? JSON.parse(raw) : null;
        if (parsed && typeof parsed === "object" && parsed.phong && typeof parsed.phong === "object") return parsed;
      } catch (e) { /* bỏ qua */ }
      return { phong: {}, suKien: {} };
    };
    const luuKho = k => {
      try { if (goc.localStorage) goc.localStorage.setItem(KHOA_GIA, JSON.stringify(k)); } catch (e) { /* bỏ qua */ }
    };
    const taoMa = kho => {
      for (let t = 0; t < 20; t++) {
        let ma = "";
        for (let i = 0; i < 6; i++) ma += BANG_MA_PHONG[Math.floor(Math.random() * BANG_MA_PHONG.length)];
        if (!Object.values(kho.phong).some(p => p.maPhong === ma)) return ma;
      }
      return "TD" + String(Date.now()).slice(-4);
    };
    const taoUuid = () => "gia-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 1e6).toString(36);
    const tenMinh = chuanTen(be.ten);

    return {
      coMang: true,
      laGiaLocal: true,
      async dsPhong() {
        const kho = docKho();
        const luc = Date.now();
        let doi = false;
        Object.keys(kho.phong).forEach(id => {
          const p = kho.phong[id];
          if ((p.trangThai === "cho" && luc - (p.capNhatLuc || 0) > 1800000)
            || (p.trangThai === "ket_thuc" && luc - (p.capNhatLuc || 0) > 300000)) {
            delete kho.phong[id];
            delete kho.suKien[id];
            doi = true;
          }
        });
        if (doi) luuKho(kho);

        let phongDangO = null;
        const ds = [];
        Object.values(kho.phong)
          .sort((a, b) => (b.capNhatLuc || 0) - (a.capNhatLuc || 0))
          .forEach(p => {
            const coMinh = (p.dsGhe || []).some(g => (g.kieu === "chu_phong" || g.kieu === "nguoi") && chuanTen(g.ten) === tenMinh);
            if (coMinh && (p.trangThai === "dang_dau" || p.trangThai === "cho")) {
              if (!phongDangO || p.trangThai === "dang_dau") phongDangO = cloneJson(p);
            }
            if (p.trangThai === "cho") {
              const chuGhe = (p.dsGhe || []).find(g => g.kieu === "chu_phong");
              ds.push({
                id: p.id,
                maPhong: p.maPhong,
                chuPhong: p.chuPhong,
                tenChuPhong: (chuGhe && chuGhe.tenHienThi) || p.chuPhong,
                mon: p.mon,
                cheDoThang: p.cheDoThang,
                coBanDo: chuanCoBanDo(p.coBanDo),
                congBang: !!p.congBang,
                soNguoi: p.dsGhe.filter(g => g.kieu === "chu_phong" || g.kieu === "nguoi").length,
                soMay: p.dsGhe.filter(g => g.kieu === "may").length,
                soChoToiDa: 8
              });
            }
          });
        return { thanhCong: true, phongDangO, ds };
      },
      async taoPhong(ts) {
        const kho = docKho();
        Object.keys(kho.phong).forEach(id => {
          if (kho.phong[id].chuPhong === tenMinh && kho.phong[id].trangThai === "cho") {
            delete kho.phong[id];
            delete kho.suKien[id];
          }
        });
        const id = taoUuid();
        const toc = ["nhan", "quy", "tien"].includes(be.chungLoai) ? be.chungLoai : "nhan";
        const dsGhe = [];
        for (let i = 1; i <= 8; i++) {
          if (i === 1) {
            dsGhe.push({
              ghe: 1, kieu: "chu_phong", ten: tenMinh, tenHienThi: be.tenThuLinh || be.ten,
              toc, thoiKy: be.thoiKy || "do_da", doi: "1", mauIdx: 0, sanSang: true, congBang: false, choPhepCoVan: true
            });
          } else if (i === 2) {
            dsGhe.push({
              ghe: 2, kieu: "may", doKho: "vua", toc: toc === "quy" ? "nhan" : "quy", doi: "2", mauIdx: 1
            });
          } else {
            dsGhe.push({
              ghe: i, kieu: "trong", doKho: "vua", toc: TEN_TOC_MD[i % 3], doi: DOI_MAC_DINH[i - 1], mauIdx: i - 1
            });
          }
        }
        const p = {
          id,
          maPhong: taoMa(kho),
          chuPhong: tenMinh,
          trangThai: "cho",
          mon: (ts && ts.mon) || "tat_ca",
          cheDoThang: (ts && ts.cheDoThang) === "chinh_phuc" ? "chinh_phuc" : "vinh_quang",
          coBanDo: chuanCoBanDo(ts && ts.coBanDo),
          congBang: false,
          dsGhe,
          hatGiong: null,
          tickTre: 10,
          nhipMs: 100,
          rotMangThuaGiay: rotMangMd,
          coVanHetNhipGiay: cvHetNhipMd,
          coVanSoLanNoiLai: cvNoiLaiMd,
          coVanTrangThai: {},
          nhipSong: {},
          batDauLucMs: null,
          ketQua: null,
          capNhatLuc: Date.now()
        };
        kho.phong[id] = p;
        kho.suKien[id] = [];
        luuKho(kho);
        return { thanhCong: true, phong: cloneJson(p) };
      },
      async vaoPhong(maHoacId) {
        const kho = docKho();
        const khoa = String(maHoacId || "").trim();
        const p = kho.phong[khoa] || Object.values(kho.phong).find(x => x.maPhong === khoa.toUpperCase());
        if (!p) return { thanhCong: false, ma: "khong_tim_thay" };
        if (p.dsGhe.some(g => (g.kieu === "chu_phong" || g.kieu === "nguoi") && chuanTen(g.ten) === tenMinh)) {
          return { thanhCong: true, phong: cloneJson(p) };
        }
        if (p.trangThai !== "cho") return { thanhCong: false, ma: "da_bat_dau" };
        const idxTrong = p.dsGhe.findIndex(g => g.kieu === "trong");
        if (idxTrong === -1) return { thanhCong: false, ma: "phong_day" };
        const mauDung = new Set(p.dsGhe.filter(g => g.kieu !== "trong").map(g => g.mauIdx));
        let mauChon = 0;
        for (let m = 0; m < 12; m++) { if (!mauDung.has(m)) { mauChon = m; break; } }
        const chu = p.dsGhe.find(g => g.kieu === "chu_phong");
        const doiChon = (chu && chu.doi === "2") ? "1" : "2";
        p.dsGhe[idxTrong] = {
          ghe: idxTrong + 1, kieu: "nguoi", ten: tenMinh, tenHienThi: be.tenThuLinh || be.ten,
          toc: ["nhan", "quy", "tien"].includes(be.chungLoai) ? be.chungLoai : "nhan",
          thoiKy: be.thoiKy || "do_da", doi: doiChon, mauIdx: mauChon, sanSang: false, congBang: false, choPhepCoVan: true
        };
        p.congBang = tinhCongBangHieuLuc(p.dsGhe);
        p.capNhatLuc = Date.now();
        luuKho(kho);
        return { thanhCong: true, phong: cloneJson(p) };
      },
      async layPhong(phongId) {
        const kho = docKho();
        const p = kho.phong[phongId];
        if (!p) return { thanhCong: false, ma: "khong_tim_thay" };
        return { thanhCong: true, phong: cloneJson(p) };
      },
      async capNhatPhong(phongId, hanhDong, thamSo) {
        const kho = docKho();
        const p = kho.phong[phongId];
        if (!p) return { thanhCong: false, ma: "khong_tim_thay" };
        const gheMinh = p.dsGhe.findIndex(g => (g.kieu === "chu_phong" || g.kieu === "nguoi") && chuanTen(g.ten) === tenMinh);
        if (gheMinh === -1) return { thanhCong: false, ma: "khong_trong_phong" };
        const laChu = p.chuPhong === tenMinh;
        const ts = thamSo || {};

        if (hanhDong === "roi_phong") {
          if (p.trangThai === "dang_dau") return { thanhCong: true, daRoi: true };
          if (laChu) {
            const idxKhac = p.dsGhe.findIndex(g => g.kieu === "nguoi");
            if (idxKhac === -1) {
              delete kho.phong[phongId];
              delete kho.suKien[phongId];
              luuKho(kho);
              return { thanhCong: true, daXoaPhong: true };
            }
            p.dsGhe[gheMinh] = { ghe: gheMinh + 1, kieu: "trong", doKho: "vua", toc: "nhan", doi: "2", mauIdx: p.dsGhe[gheMinh].mauIdx };
            p.dsGhe[idxKhac].kieu = "chu_phong";
            p.dsGhe[idxKhac].sanSang = true;
            p.chuPhong = chuanTen(p.dsGhe[idxKhac].ten);
          } else {
            p.dsGhe[gheMinh] = { ghe: gheMinh + 1, kieu: "trong", doKho: "vua", toc: "nhan", doi: "2", mauIdx: p.dsGhe[gheMinh].mauIdx };
          }
          p.congBang = tinhCongBangHieuLuc(p.dsGhe);
          p.capNhatLuc = Date.now();
          luuKho(kho);
          return { thanhCong: true, phong: cloneJson(p) };
        }
        if (hanhDong === "cho_phep_co_van") {
          if (p.trangThai !== "cho" && p.trangThai !== "dang_dau") return { thanhCong: false, ma: "da_ket_thuc" };
          const bat = ts.choPhep !== false;
          p.dsGhe[gheMinh].choPhepCoVan = bat;
          p.capNhatLuc = Date.now();
          if (p.trangThai === "dang_dau") {
            const list = kho.suKien[phongId] || (kho.suKien[phongId] = []);
            const benMinh = timBenCuaTaiKhoan(p.dsGhe, tenMinh);
            const tickHien = Math.max(0, Math.floor((p.capNhatLuc - (p.batDauLucMs || p.capNhatLuc)) / Math.max(20, p.nhipMs || 100)));
            const maxTick = list.length ? list[list.length - 1].tick : 0;
            const stt = list.length ? (list[list.length - 1].stt + 1) : 1;
            const tick = Math.max(1, tickHien + (p.tickTre || 10), maxTick);
            list.push({
              stt, tick, ben: benMinh,
              duLieu: { kieu: "co_van_cai_dat", ben: benMinh, ten: tenMinh, choPhep: bat }
            });
          }
          luuKho(kho);
          return { thanhCong: true, phong: cloneJson(p) };
        }
        if (p.trangThai !== "cho") return { thanhCong: false, ma: "da_bat_dau" };

        if (hanhDong === "doi_mon") {
          if (!laChu) return { thanhCong: false, ma: "khong_co_quyen" };
          p.mon = ts.mon || "tat_ca";
          p.dsGhe.forEach(g => { if (g.kieu === "nguoi") g.sanSang = false; });
        } else if (hanhDong === "doi_che_do") {
          if (!laChu) return { thanhCong: false, ma: "khong_co_quyen" };
          p.cheDoThang = ts.cheDoThang === "chinh_phuc" ? "chinh_phuc" : "vinh_quang";
          p.dsGhe.forEach(g => { if (g.kieu === "nguoi") g.sanSang = false; });
        } else if (hanhDong === "doi_co_ban_do") {
          if (!laChu) return { thanhCong: false, ma: "khong_co_quyen" };
          p.coBanDo = chuanCoBanDo(ts.coBanDo);
          p.dsGhe.forEach(g => { if (g.kieu === "nguoi") g.sanSang = false; });
        } else if (hanhDong === "dat_may") {
          if (!laChu) return { thanhCong: false, ma: "khong_co_quyen" };
          const idx = (ts.ghe || 0) - 1;
          if (idx < 0 || idx > 7) return { thanhCong: false, ma: "tham_so" };
          if (p.dsGhe[idx].kieu === "chu_phong" || p.dsGhe[idx].kieu === "nguoi") return { thanhCong: false, ma: "ghe_co_nguoi" };
          p.dsGhe[idx].kieu = "may";
          p.dsGhe[idx].doKho = ts.doKho || p.dsGhe[idx].doKho || "vua";
          p.dsGhe[idx].toc = ts.toc || p.dsGhe[idx].toc || "nhan";
          p.dsGhe.forEach(g => { if (g.kieu === "chu_phong" || g.kieu === "nguoi") g.congBang = false; });
        } else if (hanhDong === "xoa_ghe") {
          if (!laChu) return { thanhCong: false, ma: "khong_co_quyen" };
          const idx = (ts.ghe || 0) - 1;
          if (idx < 0 || idx > 7 || idx === gheMinh) return { thanhCong: false, ma: "tham_so" };
          p.dsGhe[idx] = { ghe: idx + 1, kieu: "trong", doKho: "vua", toc: p.dsGhe[idx].toc || "nhan", doi: p.dsGhe[idx].doi || "2", mauIdx: p.dsGhe[idx].mauIdx };
        } else if (hanhDong === "doi_doi") {
          const idx = ts.ghe ? ts.ghe - 1 : gheMinh;
          if (idx < 0 || idx > 7 || (!laChu && idx !== gheMinh)) return { thanhCong: false, ma: "khong_co_quyen" };
          p.dsGhe[idx].doi = ts.doi || "1";
        } else if (hanhDong === "doi_mau") {
          const idx = ts.ghe ? ts.ghe - 1 : gheMinh;
          if (idx < 0 || idx > 7 || (!laChu && idx !== gheMinh)) return { thanhCong: false, ma: "khong_co_quyen" };
          const mauMoi = Number(ts.mauIdx);
          const mauCu = p.dsGhe[idx].mauIdx;
          if (mauMoi !== mauCu) {
            const gTrung = p.dsGhe.find((g, j) => j !== idx && g.mauIdx === mauMoi);
            if (gTrung) gTrung.mauIdx = mauCu;
            p.dsGhe[idx].mauIdx = mauMoi;
          }
        } else if (hanhDong === "san_sang") {
          p.dsGhe[gheMinh].sanSang = typeof ts.sanSang === "boolean" ? ts.sanSang : !p.dsGhe[gheMinh].sanSang;
        } else if (hanhDong === "cong_bang") {
          const coMay = p.dsGhe.some(g => g.kieu === "may");
          if (coMay && (typeof ts.congBang !== "boolean" || ts.congBang)) return { thanhCong: false, ma: "co_may" };
          p.dsGhe[gheMinh].congBang = typeof ts.congBang === "boolean" ? ts.congBang : !p.dsGhe[gheMinh].congBang;
        }
        p.congBang = tinhCongBangHieuLuc(p.dsGhe);
        p.capNhatLuc = Date.now();
        luuKho(kho);
        return { thanhCong: true, phong: cloneJson(p) };
      },
      async batDau(phongId, tuyChon) {
        const kho = docKho();
        const p = kho.phong[phongId];
        if (!p) return { thanhCong: false, ma: "khong_tim_thay" };
        if (p.chuPhong !== tenMinh) return { thanhCong: false, ma: "khong_co_quyen" };
        if (p.trangThai === "dang_dau") return { thanhCong: true, phong: cloneJson(p) };
        const kt = kiemBatDau(p.dsGhe);
        if (!kt.ok) return { thanhCong: false, ma: kt.ma };
        p.trangThai = "dang_dau";
        p.tickTre = (tuyChon && Number.isInteger(tuyChon.tickTre)) ? tuyChon.tickTre : 10;
        p.nhipMs = (tuyChon && Number.isInteger(tuyChon.nhipMs)) ? tuyChon.nhipMs : 100;
        p.rotMangThuaGiay = Math.max(1, Math.min(600, Math.round(Number(tuyChon && tuyChon.rotMangThuaGiay) || p.rotMangThuaGiay || rotMangMd)));
        p.coVanHetNhipGiay = Math.max(1, Math.min(600, Math.round(Number(tuyChon && tuyChon.coVanHetNhipGiay) || p.coVanHetNhipGiay || cvHetNhipMd)));
        p.coVanSoLanNoiLai = Math.max(0, Math.min(10, Math.floor((tuyChon && tuyChon.coVanSoLanNoiLai != null) ? Number(tuyChon.coVanSoLanNoiLai) : (p.coVanSoLanNoiLai != null ? Number(p.coVanSoLanNoiLai) : cvNoiLaiMd))));
        p.coVanTrangThai = {};
        p.hatGiong = (tuyChon && tuyChon.hatGiong) || (Math.floor(Math.random() * 2147483000) + 1);
        p.congBang = tinhCongBangHieuLuc(p.dsGhe);
        p.batDauLucMs = Date.now();
        const nowS = Math.floor(p.batDauLucMs / 1000);
        p.nhipSong = {};
        p.dsGhe.forEach(g => {
          if ((g.kieu === "chu_phong" || g.kieu === "nguoi") && g.ten) p.nhipSong[chuanTen(g.ten)] = nowS;
        });
        p.ketQua = null;
        p.capNhatLuc = Date.now();
        kho.suKien[phongId] = [];
        luuKho(kho);
        return { thanhCong: true, phong: cloneJson(p) };
      },
      async guiSuKien(phongId, duLieu) {
        const kho = docKho();
        const p = kho.phong[phongId];
        if (!p) return { thanhCong: false, ma: "khong_tim_thay" };
        if (p.trangThai !== "dang_dau") return { thanhCong: false, ma: "chua_dau" };
        const ben = timBenCuaTaiKhoan(p.dsGhe, tenMinh);
        const list = kho.suKien[phongId] || (kho.suKien[phongId] = []);
        const tickHien = Math.max(0, Math.floor((Date.now() - (p.batDauLucMs || Date.now())) / Math.max(20, p.nhipMs || 100)));
        const maxTick = list.length ? list[list.length - 1].tick : 0;
        const tick = Math.max(1, tickHien + (p.tickTre || 10), maxTick);
        const stt = list.length ? (list[list.length - 1].stt + 1) : 1;
        const dl = Object.assign({}, duLieu, { ben });
        delete dl.tick;
        list.push({ stt, tick, ben, duLieu: dl });
        p.nhipSong = p.nhipSong || {};
        p.nhipSong[tenMinh] = Math.floor(Date.now() / 1000);
        p.capNhatLuc = Date.now();
        luuKho(kho);
        return { thanhCong: true, stt, tick, ben };
      },
      async dongBo(phongId, sauStt) {
        const kho = docKho();
        const p = kho.phong[phongId];
        if (!p) return { thanhCong: false, ma: "khong_tim_thay" };
        const list = kho.suKien[phongId] || (kho.suKien[phongId] = []);
        const sau = Number(sauStt) || 0;
        const luc = Date.now();
        const nowS = Math.floor(luc / 1000);
        const tickMc = p.batDauLucMs ? Math.max(0, Math.floor((luc - p.batDauLucMs) / Math.max(20, p.nhipMs || 100))) : 0;
        const rotS = Math.max(1, Number(p.rotMangThuaGiay) || rotMangMd);
        const cvS = Math.max(1, Number(p.coVanHetNhipGiay) || cvHetNhipMd);
        const cvNoiLai = Math.max(0, Number(p.coVanSoLanNoiLai != null ? p.coVanSoLanNoiLai : cvNoiLaiMd));
        p.coVanTrangThai = p.coVanTrangThai || {};
        if (p.trangThai === "dang_dau") {
          p.nhipSong = p.nhipSong || {};
          p.nhipSong[tenMinh] = nowS;
          p.capNhatLuc = luc;

          // Xử lý nối lại của chính mình nếu cố vấn đang tiếp quản
          const stMinh = p.coVanTrangThai[tenMinh];
          const benMinh = timBenCuaTaiKhoan(p.dsGhe, tenMinh);
          if (stMinh && stMinh.dangTiepQuan) {
            const daLoaiMinh = list.some(s => s.ben === benMinh && s.duLieu && (s.duLieu.kieu === "mat_ket_noi_thua" || s.duLieu.kieu === "dau_hang"));
            if (!daLoaiMinh) {
              const lan = Number(stMinh.lanNoiLai) || 0;
              if (lan < cvNoiLai) {
                const lanMoi = lan + 1;
                const stt = list.length ? (list[list.length - 1].stt + 1) : 1;
                const maxTick = list.length ? list[list.length - 1].tick : 0;
                const tick = Math.max(1, tickMc + (p.tickTre || 10), maxTick);
                stMinh.dangTiepQuan = false;
                stMinh.lanNoiLai = lanMoi;
                stMinh.tickTraQuyen = tick;
                stMinh.hetLuotNoiLai = lanMoi >= cvNoiLai;
                stMinh.khoaCauDen = nowS + hoiChieuMd;
                list.push({
                  stt, tick, ben: benMinh,
                  duLieu: { kieu: "co_van_tra_quyen", ben: benMinh, ten: tenMinh, lanNoiLai: lanMoi, tuCauSau: true }
                });
              } else {
                stMinh.hetLuotNoiLai = true;
              }
            }
          }

          const soNguoi = p.dsGhe.filter(g => g.kieu === "chu_phong" || g.kieu === "nguoi").length;
          if (soNguoi >= 2) {
            const startS = Math.floor((p.batDauLucMs || luc) / 1000);
            let benDem = 0;
            for (let i = 0; i < p.dsGhe.length; i++) {
              const g = p.dsGhe[i] || {};
              if (!g.kieu || g.kieu === "trong") continue;
              benDem++;
              if (g.kieu !== "chu_phong" && g.kieu !== "nguoi") continue;
              const tenP = chuanTen(g.ten);
              if (!tenP || tenP === tenMinh) continue;
              const lastS = Number(p.nhipSong[tenP]) || startS;
              const vangS = nowS - lastS;
              const daLoai = list.some(s => s.ben === benDem && s.duLieu && (s.duLieu.kieu === "mat_ket_noi_thua" || s.duLieu.kieu === "dau_hang"));
              if (vangS >= rotS) {
                if (!daLoai) {
                  const stt = list.length ? (list[list.length - 1].stt + 1) : 1;
                  const maxTick = list.length ? list[list.length - 1].tick : 0;
                  const tick = Math.max(1, tickMc + (p.tickTre || 10), maxTick);
                  list.push({
                    stt,
                    tick,
                    ben: benDem,
                    duLieu: { kieu: "mat_ket_noi_thua", ben: benDem, ten: tenP, vangGiay: vangS, lyDo: "rot_mang" }
                  });
                }
                if (p.coVanTrangThai[tenP]) p.coVanTrangThai[tenP].dangTiepQuan = false;
              } else if (vangS >= cvS && !daLoai && g.choPhepCoVan !== false) {
                const stP = p.coVanTrangThai[tenP] || { lanNoiLai: 0, dangTiepQuan: false };
                if (!stP.dangTiepQuan) {
                  const capCv = p.congBang ? chuanCapCoVan(tc.coVanCongBang, 2) : chuanCapCoVan(g.capCoVan, cvCapMd);
                  const stt = list.length ? (list[list.length - 1].stt + 1) : 1;
                  const maxTick = list.length ? list[list.length - 1].tick : 0;
                  const tick = Math.max(1, tickMc + (p.tickTre || 10), maxTick);
                  stP.dangTiepQuan = true;
                  stP.tickTiepQuan = tick;
                  stP.cap = capCv;
                  stP.lanNoiLai = Number(stP.lanNoiLai) || 0;
                  p.coVanTrangThai[tenP] = stP;
                  list.push({
                    stt,
                    tick,
                    ben: benDem,
                    duLieu: { kieu: "co_van_tiep_quan", ben: benDem, ten: tenP, cap: capCv, vangGiay: vangS }
                  });
                }
              }
            }
          }
          luuKho(kho);
        }
        return {
          thanhCong: true,
          trangThai: p.trangThai,
          tickMayChu: tickMc,
          tickAnToan: tickMc,
          tickTre: p.tickTre || 10,
          rotMangThuaGiay: rotS,
          coVanHetNhipGiay: cvS,
          coVanSoLanNoiLai: cvNoiLai,
          coVanTrangThai: cloneJson(p.coVanTrangThai || {}),
          nhipSong: cloneJson(p.nhipSong || {}),
          gioMayChu: nowS,
          dsSuKien: cloneJson(list.filter(s => s.stt > sau)),
          ketQua: p.ketQua ? cloneJson(p.ketQua) : null
        };
      },
      async ketThuc(phongId, kq) {
        const kho = docKho();
        const p = kho.phong[phongId];
        if (!p) return { thanhCong: false, ma: "khong_tim_thay" };
        const kqCu = p.ketQua || { baoCao: {}, lechKetQua: false };
        const bc = kqCu.baoCao || {};
        bc[tenMinh] = Object.assign({ luc: Date.now() }, kq || {});
        let lech = false;
        const vals = Object.values(bc);
        if (vals.length > 1) {
          const mau = vals[0];
          for (let i = 1; i < vals.length; i++) {
            if (vals[i].tick === mau.tick && vals[i].bamTrangThai && mau.bamTrangThai && vals[i].bamTrangThai !== mau.bamTrangThai) {
              lech = true;
            }
          }
        }
        p.trangThai = "ket_thuc";
        p.nhipSong = {};
        p.coVanTrangThai = {};
        p.ketQua = {
          trangThai: (kq && kq.trangThai) || kqCu.trangThai || "ket_thuc",
          doiThang: (kq && kq.doiThang != null) ? kq.doiThang : kqCu.doiThang,
          tick: (kq && kq.tick) || kqCu.tick,
          lechKetQua: lech,
          baoCao: bc
        };
        p.capNhatLuc = Date.now();
        kho.suKien[phongId] = [];
        luuKho(kho);
        return { thanhCong: true, lechKetQua: lech, ketQua: cloneJson(p.ketQua) };
      }
    };
  }

  // ---------------- KÊNH SUPABASE THẬT ----------------
  function taoKenhSupabase(be) {
    const goi = (ham, ts) => {
      if (!goc.kcGoiRpc || !be || !be.maPhien) return Promise.reject(new Error("chua_dang_nhap"));
      return Promise.resolve(goc.kcGoiRpc(ham, Object.assign({ p_ten: be.ten, p_ma_phien: be.maPhien }, ts || {})));
    };
    return {
      coMang: true,
      laGiaLocal: false,
      dsPhong() {
        return goi("kc_dt_ptd_ds_phong");
      },
      taoPhong(ts) {
        return goi("kc_dt_ptd_tao_phong", {
          p_mon: (ts && ts.mon) || "tat_ca",
          p_che_do_thang: (ts && ts.cheDoThang) || "vinh_quang",
          p_toc: be.chungLoai || "nhan",
          p_ten_hien_thi: be.tenThuLinh || be.ten,
          p_thoi_ky: be.thoiKy || "do_da",
          p_co_ban_do: chuanCoBanDo(ts && ts.coBanDo)
        });
      },
      vaoPhong(maHoacId) {
        return goi("kc_dt_ptd_vao_phong", {
          p_phong: String(maHoacId || "").trim(),
          p_toc: be.chungLoai || "nhan",
          p_ten_hien_thi: be.tenThuLinh || be.ten,
          p_thoi_ky: be.thoiKy || "do_da"
        });
      },
      layPhong(phongId) {
        return goi("kc_dt_ptd_lay_phong", { p_phong_id: phongId });
      },
      capNhatPhong(phongId, hanhDong, thamSo) {
        return goi("kc_dt_ptd_cap_nhat_phong", {
          p_phong_id: phongId,
          p_hanh_dong: hanhDong,
          p_tham_so: thamSo || {}
        });
      },
      batDau(phongId) {
        return goi("kc_dt_ptd_bat_dau", { p_phong_id: phongId });
      },
      guiSuKien(phongId, duLieu) {
        return goi("kc_dt_ptd_gui_su_kien", { p_phong_id: phongId, p_du_lieu: duLieu });
      },
      dongBo(phongId, sauStt) {
        return goi("kc_dt_ptd_dong_bo", { p_phong_id: phongId, p_sau_stt: Number(sauStt) || 0 });
      },
      ketThuc(phongId, kq) {
        return goi("kc_dt_ptd_ket_thuc", { p_phong_id: phongId, p_ket_qua: kq || {} });
      }
    };
  }

  function taoKetNoi(ts) {
    const o = ts || {};
    const be = o.be || {};
    if (o.laGia) {
      return o.dungKenhLocal ? taoKenhLocal(be, o) : { coMang: false, laGiaLocal: false };
    }
    if (goc.kcGoiRpc && be.maPhien) {
      return taoKenhSupabase(be);
    }
    return { coMang: false, laGiaLocal: false };
  }

  const API = {
    chuanCoBanDo,
    tinhCongBangHieuLuc,
    kiemBatDau,
    chuanHoaDsBen,
    timBenCuaTaiKhoan,
    tinhBamTrangThai,
    taoKetNoi
  };

  if (typeof module !== "undefined" && module.exports) module.exports = API;
  goc.KC_DT_PHONG_TD = API;
})(typeof window !== "undefined" ? window : globalThis);
// 08/12/2026 21:42 - BƯỚC: TC_D12C5d
// 09/12/2026 08:28 - BƯỚC: TC_D12C5b3 (bổ sung nhipSong & rotMangThuaGiay xử thua rớt mạng quá 60 giây trên kênh giả local)
// 16/12/2026 21:25 - BƯỚC: TC_D12C5b4 (hỗ trợ coBanDo nho/trung_binh/lon trong phòng offline & Supabase)
// 23/12/2026 16:22 - BƯỚC: TC_D12C5e (chuẩn hoá cấp Cố vấn số nguyên 1..4 theo 4 đời, tương thích ngược so/trung/cao)
