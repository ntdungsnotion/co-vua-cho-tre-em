// ================================================================
// FILE: dt/dt_ban_do_tran.js
// CHỨC NĂNG: LÕI THUẦN DỰNG TRẠNG THÁI ĐẦU CỦA TRẬN THỜI GIAN THỰC 2-8 BÊN (TC_D12C5a;
//            đặc tả repo_rieng dau_truong_tri_thuc/dac_ta_chien_dau_tgt.md mục 1.1, 1.2, 2.1, 2.4, 7).
//            - Sinh bản đồ đối xứng cân bằng cho 2..8 bên từ một hạt giống số nguyên (xorshift32 + lượng giác số nguyên,
//              KHÔNG dùng Math.random hay Math.sin/Math.cos để khớp từng số trên mọi trình duyệt và Node).
//            - Mỗi bên có Nhà chính (máu = soCau × mauMoiCau theo luật 0B), nông dân đầu, Thủ lĩnh, kho tài nguyên đầu,
//              cụm cây / trái cây / mỏ đá / mỏ vàng / mỏ sắt hữu hạn đối xứng quanh nhà, cộng mỏ tranh chấp,
//              thánh vật và vùng khám phá ở khu vực giữa bản đồ.
//            - Chế độ Công bằng vs Thông thường:
//                + Công bằng chỉ hiệu lực khi người đấu người (không có bên laMay = true, trừ khi epCongBang = true cho bài thử);
//                  đưa cấp tướng, cấp quân, thời kỳ, tài nguyên đầu, cố vấn về cùng mức gốc nhưng GIỮ khác biệt tộc.
//                + Không đọc dữ liệu làng Thung Lũng, không ghi dữ liệu lâu dài.
// BƯỚC: TC_D12C5a - NGÀY: 07/12/2026 16:58; TC_D12D - NGÀY: 08/12/2026 11:47 (doKhoMay + heSoTaiNguyenDau của Máy)
// ================================================================
(function (goc) {
  "use strict";

  const DON_VI_O = 1000; // 1 ô = 1000 đơn vị điểm cố định
  const so = (v, md) => (typeof v === "number" && isFinite(v) ? v : md);
  const nguyen = (v, md) => Math.floor(so(v, md));
  const r0 = x => Math.floor(x + 0.5);

  function layPhuThuoc() {
    if (!goc.KC_DT_LUOI && typeof require === "function") require("./dt_luoi.js");
    const L = goc.KC_DT_LUOI || null;
    const Q = goc.KC_DT_QUAN || (typeof require === "function" ? require("./dt_quan.js") : null);
    return { L, Q };
  }

  // Bộ ngẫu nhiên xorshift32 tất định (khớp SQL / mọi trình duyệt)
  function taoRng(hatGiong) {
    let s = (Math.floor(so(hatGiong, 1)) >>> 0) || 1;
    function u32() {
      s ^= (s << 13) >>> 0; s >>>= 0;
      s ^= s >>> 17;
      s ^= (s << 5) >>> 0; s >>>= 0;
      return s;
    }
    return {
      u32,
      trangThai: () => s,
      datTrangThai: v => { s = (v >>> 0) || 1; },
      tiLe: () => u32() / 4294967296,
      nguyen: (tu, den) => {
        if (den <= tu) return tu;
        return tu + (u32() % (den - tu + 1));
      }
    };
  }

  // Căn bậc hai nguyên dưới: r lớn nhất thoả r * r <= n (không lệ thuộc sai số dấu phẩy động)
  function isqrt(n) {
    if (n <= 0) return 0;
    let r = Math.floor(Math.sqrt(n));
    while ((r + 1) * (r + 1) <= n) r++;
    while (r * r > n) r--;
    return r;
  }

  // Lượng giác số nguyên Bhaskara I trên góc phần mười độ (0..3599), trả giá trị nhân 10000 (-10000..10000)
  // Hoàn toàn chỉ dùng cộng/trừ/nhân/chia số nguyên -> mọi máy tính ra cùng một số nguyên tuyệt đối.
  function sin10000(goc10) {
    let g = ((Math.floor(goc10) % 3600) + 3600) % 3600;
    let dau = 1;
    if (g >= 1800) { g -= 1800; dau = -1; }
    // g trong [0..1800] tương ứng x = g / 10 độ trong [0..180]
    // 4 * x * (180 - x) / (40500 - x * (180 - x)) => nhân tử & mẫu với 100: p = g * (1800 - g)
    const p = g * (1800 - g);
    const tu = 4 * p * 10000;
    const mau = 4050000 - p;
    return dau * Math.floor((tu + Math.floor(mau / 2)) / mau);
  }

  function cos10000(goc10) {
    return sin10000(goc10 + 900);
  }

  function chonCoBanDo(chBd, soBen) {
    const bang = (chBd && chBd.coTheoBen) || { "2": 56, "4": 68, "6": 80, "8": 92 };
    if (soBen <= 2) return nguyen(bang["2"], 56);
    if (soBen <= 4) return nguyen(bang["4"], 68);
    if (soBen <= 6) return nguyen(bang["6"], 80);
    return nguyen(bang["8"], 92);
  }

  function chiSoThuLinh(chTranDau, toc, capTuong) {
    const g = (chTranDau && chTranDau.thuLinh && chTranDau.thuLinh[toc]) || { hp: 100, mp: 50, str: 12, int: 12, agi: 10, def: 6, uyLuc: 18, chiSoDanh: "str" };
    const cap = Math.max(1, nguyen(capTuong, 1));
    const hs = 1 + (cap - 1) * 0.1;
    const hp = r0(so(g.hp, 100) * hs);
    const uyLuc = r0(so(g.uyLuc, 18) * hs);
    const def = r0(so(g.def, 6) * hs);
    const chiSoDanh = g.chiSoDanh || "str";
    const diem = chiSoDanh === "int" ? so(g.int, 12) : so(g.str, 12);
    const cong = Math.floor(uyLuc * (1 + diem / 100) * 10 + 0.5) / 10;
    return {
      loai: "thu_linh",
      hp, mp: so(g.mp, 50), str: so(g.str, 12), int: so(g.int, 12), agi: so(g.agi, 10), def, uyLuc, chiSoDanh,
      cong, tam: 1.3, tamToiThieu: 0, tocDo: 1.7, nhipDanh: 1.6, tamNhin: 6, choO: 0, khauPhan: 0
    };
  }

  function chiSoNongDan(chChung, chTranDau, toc) {
    const g = (chTranDau && chTranDau.nongDan && chTranDau.nongDan.chiSo && chTranDau.nongDan.chiSo[toc]) || { hp: 60, mp: 20, str: 5, int: 5, agi: 4, def: 2, uyLuc: 12, chiSoDanh: "str" };
    const tocDi = so(chChung && chChung.lang && chChung.lang.tocDo && chChung.lang.tocDo.di, 1.5);
    const tn = so(chChung && chChung.banDo && chChung.banDo.tamNhin && chChung.banDo.tamNhin.nong_dan, 4);
    const chiSoDanh = g.chiSoDanh || "str";
    const diem = chiSoDanh === "int" ? so(g.int, 5) : so(g.str, 5);
    const cong = Math.floor(so(g.uyLuc, 12) * (1 + diem / 100) * 10 + 0.5) / 10;
    return {
      loai: "nong_dan",
      hp: r0(so(g.hp, 60)), mp: so(g.mp, 20), str: so(g.str, 5), int: so(g.int, 5), agi: so(g.agi, 4), def: r0(so(g.def, 2)),
      uyLuc: r0(so(g.uyLuc, 12)), chiSoDanh, cong,
      tam: 1.1, tamToiThieu: 0, tocDo: tocDi, nhipDanh: 2.0, tamNhin: tn, choO: 1, khauPhan: 0
    };
  }

  // Dựng trạng thái đầu của trận
  function dung(tuyChon, chChung, chTranDau) {
    const { L } = layPhuThuoc();
    if (!L) throw new Error("Thiếu module KC_DT_LUOI (dt_luoi.js)");
    const tc = tuyChon || {};
    const td = chTranDau || {};
    const chTran = td.tran || {};
    const chBd = chTran.banDo || {};
    const chKt = chTran.kinhTe || {};
    const chCb = td.congBang || {};

    const soBenToiDa = Math.max(2, nguyen(chTran.soBenToiDa, 8));
    const dsBenGoc = Array.isArray(tc.dsBen) && tc.dsBen.length ? tc.dsBen : [
      { id: 1, toc: "nhan", doi: 1 },
      { id: 2, toc: "quy", doi: 2 }
    ];
    if (dsBenGoc.length < 2 || dsBenGoc.length > soBenToiDa) {
      throw new Error("Số bên trong trận phải từ 2 đến " + soBenToiDa);
    }

    const coMay = dsBenGoc.some(b => !!b.laMay);
    // Mục 1.1: Công bằng chỉ có khi người đấu người (trừ khi bài thử truyền epCongBang: true)
    const congBang = tc.epCongBang ? !!tc.congBang : (!!tc.congBang && !coMay);
    const danhTatCa = !!tc.danhTatCa;

    const hatGiong = (Math.floor(so(tc.hatGiong, 1)) >>> 0) || 1;
    const rng = taoRng(hatGiong);
    const soBen = dsBenGoc.length;
    const co = Math.max(32, nguyen(tc.coBanDo, chonCoBanDo(chBd, soBen)));
    const rong = co, cao = co;
    const luoi = L.taoLuoi(rong, cao);
    const oDaDung = new Uint8Array(rong * cao);

    function danhDauVung(ox, oz, w, h, chanLuoi) {
      for (let dz = 0; dz < h; dz++) {
        for (let dx = 0; dx < w; dx++) {
          const x = ox + dx, z = oz + dz;
          if (x >= 0 && z >= 0 && x < rong && z < cao) {
            oDaDung[z * rong + x] = 1;
            if (chanLuoi) L.datChan(luoi, x, z, true);
          }
        }
      }
    }

    function vungTrong(ox, oz, w, h) {
      if (ox < 1 || oz < 1 || ox + w >= rong - 1 || oz + h >= cao - 1) return false;
      for (let dz = 0; dz < h; dz++) {
        for (let dx = 0; dx < w; dx++) {
          if (oDaDung[(oz + dz) * rong + (ox + dx)]) return false;
        }
      }
      return true;
    }

    function timOTrongQuanh(gx, gz, w, h, banKinhToiDa) {
      const R = banKinhToiDa || 12;
      if (vungTrong(gx, gz, w, h)) return { ox: gx, oz: gz };
      for (let r = 1; r <= R; r++) {
        for (let dz = -r; dz <= r; dz++) {
          for (let dx = -r; dx <= r; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
            if (vungTrong(gx + dx, gz + dz, w, h)) return { ox: gx + dx, oz: gz + dz };
          }
        }
      }
      return null;
    }

    const tamX = Math.floor(rong / 2), tamZ = Math.floor(cao / 2);
    const banKinhCanCu = Math.min(Math.floor(co * 0.36), Math.max(12, nguyen(chBd.banKinhNha, Math.floor(co * 0.34))));
    const gocXoayDau = rng.nguyen(0, 359) * 10; // góc xoay đối xứng chung từ hạt giống

    const dsBen = [];
    const dsCongTrinh = [];
    const dsDonVi = [];
    const dsNguon = [];
    const dsThanhVat = [];
    const dsVungKhamPha = [];
    let nextCtId = 1, nextDvId = 1, nextNguonId = 1;

    // 1. Tạo từng bên, Nhà chính, nông dân đầu và Thủ lĩnh đối xứng vòng tròn
    const gocBen = [];
    for (let i = 0; i < soBen; i++) {
      const bGoc = dsBenGoc[i];
      const id = bGoc.id != null ? bGoc.id : (i + 1);
      const toc = ["nhan", "quy", "tien"].includes(bGoc.toc) ? bGoc.toc : "nhan";
      const doi = danhTatCa ? id : (bGoc.doi != null ? Math.min(Math.max(1, nguyen(bGoc.doi, i + 1)), nguyen(chTran.soDoiToiDa, 4)) : (i + 1));
      const thoiKy = congBang ? "do_da" : (bGoc.thoiKy || tc.thoiKy || "do_da");
      const capTuong = congBang ? nguyen(chCb.capTuong, 1) : Math.max(1, nguyen(bGoc.capTuong, 1));
      const capQuanMacDinh = congBang ? nguyen(chCb.capQuan, 1) : Math.max(1, nguyen(bGoc.capQuanMacDinh, 1));
      const capQuan = {
        bo_binh: capQuanMacDinh,
        cung_binh: capQuanMacDinh,
        ki_binh: capQuanMacDinh,
        xe_pha_cua: capQuanMacDinh,
        xe_ban_da: capQuanMacDinh,
        thay_hoi_mau: 1
      };
      if (!congBang && bGoc.capQuan && typeof bGoc.capQuan === "object") {
        Object.keys(bGoc.capQuan).forEach(k => {
          if (capQuan[k] !== undefined) capQuan[k] = Math.min(3, Math.max(1, nguyen(bGoc.capQuan[k], 1)));
        });
      }

      const laMay = !!bGoc.laMay;
      const chMay = td.may || {};
      const doKhoMay = laMay
        ? (["de", "vua", "kho"].includes(bGoc.doKhoMay) ? bGoc.doKhoMay : (["de", "vua", "kho"].includes(chMay.macDinhDoKho) ? chMay.macDinhDoKho : "vua"))
        : null;
      const hsTnMay = (laMay && !congBang && !bGoc.taiNguyenDau && chMay.bac && chMay.bac[doKhoMay])
        ? Math.max(0, so(chMay.bac[doKhoMay].heSoTaiNguyenDau, 1))
        : 1;
      const tnGoc = (!congBang && bGoc.taiNguyenDau) ? bGoc.taiNguyenDau : (chKt.taiNguyenDau || { luong_thuc: 200, go: 200, da: 100, vang: 100, sat: 0 });
      const tinhTnDau = (v, md) => Math.max(0, r0(nguyen(v, md) * hsTnMay));
      const kho = {
        luong_thuc: tinhTnDau(tnGoc.luong_thuc, 200),
        go: tinhTnDau(tnGoc.go, 200),
        da: tinhTnDau(tnGoc.da, 100),
        vang: tinhTnDau(tnGoc.vang, 100),
        sat: tinhTnDau(tnGoc.sat, 0)
      };

      const g10 = (gocXoayDau + Math.floor((3600 * i) / soBen)) % 3600;
      gocBen.push(g10);
      const cx = tamX + r0((banKinhCanCu * cos10000(g10)) / 10000);
      const cz = tamZ + r0((banKinhCanCu * sin10000(g10)) / 10000);

      const chNc = chKt.nhaChinh || {};
      const wNc = nguyen(chNc.rong, 2), hNc = nguyen(chNc.sau, 2);
      const viTriNc = timOTrongQuanh(cx - Math.floor(wNc / 2), cz - Math.floor(hNc / 2), wNc, hNc, 8) || { ox: cx, oz: cz };
      danhDauVung(viTriNc.ox, viTriNc.oz, wNc, hNc, true);

      // Máu công trình BẮT BUỘC = soCau × mauMoiCau (luật 0B dac_ta_cong_trinh.md)
      const soCauNc = Math.max(1, nguyen(chNc.soCau, 8));
      const mauMoiCauNc = Math.max(1, nguyen(chNc.mauMoiCau, 100));
      const mauNc = soCauNc * mauMoiCauNc;
      const nhaChinhId = nextCtId++;
      dsCongTrinh.push({
        id: nhaChinhId,
        ben: id,
        loai: "leu",
        cap: 1,
        ox: viTriNc.ox,
        oz: viTriNc.oz,
        rong: wNc,
        sau: hNc,
        soCau: soCauNc,
        mauMoiCau: mauMoiCauNc,
        hp: mauNc,
        toiDa: mauNc,
        thu: nguyen(chNc.thu, 5),
        cong: nguyen(chNc.cong, 15),
        tam: so(chNc.tam, 6),
        nhipBanMs: Math.floor(so(chNc.nhipBanGiay, 2) * 1000),
        tiepBanTick: 0,
        xong: true,
        tienDoMs: 0,
        canMs: Math.floor(so(chNc.giayXay, 40) * 1000),
        giaDaTra: {},
        hangSinh: [],
        tapHop: { ox: viTriNc.ox + wNc, oz: viTriNc.oz + 1 },
        nghienCuu: null
      });

      dsBen.push({
        id,
        ten: bGoc.ten || ("Ben_" + id),
        toc,
        doi,
        laMay,
        doKhoMay,
        thoiKy,
        capTuong,
        capQuan,
        coVanCap: congBang
          ? ((td.congBang && td.congBang.coVan != null) ? td.congBang.coVan : 2)
          : (bGoc.coVanCap != null ? bGoc.coVanCap : ((td.coVan && td.coVan.capMacDinh != null) ? td.coVan.capMacDinh : 2)),
        kho,
        nangCapBanDo: false,
        daNangCapBanDo: false,
        dauHang: false,
        daLoai: false,
        canCu: { ox: viTriNc.ox, oz: viTriNc.oz, g10 }
      });

      // Sinh nông dân đầu trận quanh Nhà chính
      const soNd = Math.max(0, nguyen(chKt.nongDanDau, 3));
      const csNd = chiSoNongDan(chChung, td, toc);
      for (let n = 0; n < soNd; n++) {
        const oNd = L.oTrongGan(luoi, viTriNc.ox + (n % 2 ? wNc : -1), viTriNc.oz + n, { x: tamX, y: tamZ }, 6) || { x: viTriNc.ox, y: viTriNc.oz };
        dsDonVi.push({
          id: nextDvId++,
          ben: id,
          toc,
          loai: "nong_dan",
          bienThe: null,
          cap: 1,
          xm: oNd.x * DON_VI_O + 500,
          zm: oNd.y * DON_VI_O + 500,
          ox: oNd.x,
          oz: oNd.y,
          hp: csNd.hp,
          toiDa: csNd.hp,
          chiSo: Object.assign({}, csNd),
          tiepDanhTick: 0,
          lenh: null,
          viec: null,
          tui: { loai: null, so: 0, leMili: 0 },
          trungThanh: 100
        });
      }

      // Sinh Thủ lĩnh đầu trận
      if (chKt.coThuLinh !== false) {
        const csTl = chiSoThuLinh(td, toc, capTuong);
        const oTl = L.oTrongGan(luoi, viTriNc.ox + wNc, viTriNc.oz, { x: tamX, y: tamZ }, 6) || { x: viTriNc.ox, y: viTriNc.oz };
        dsDonVi.push({
          id: nextDvId++,
          ben: id,
          toc,
          loai: "thu_linh",
          bienThe: null,
          cap: capTuong,
          xm: oTl.x * DON_VI_O + 500,
          zm: oTl.y * DON_VI_O + 500,
          ox: oTl.x,
          oz: oTl.y,
          hp: csTl.hp,
          toiDa: csTl.hp,
          chiSo: Object.assign({}, csTl),
          tiepDanhTick: 0,
          lenh: null,
          viec: null,
          trungThanh: 100
        });
      }
    }

    // 2. Đặt cụm nguồn tài nguyên hữu hạn quanh từng căn cứ (cùng góc lệch tương đối => cân bằng tuyệt đối cho mọi bên)
    function datCumQuanhNha(loaiNguon, taiNguyen, cauHinhCum, gocLechCoSo10, buocGoc10) {
      const soLuong = Math.max(0, nguyen(cauHinhCum && cauHinhCum.so, 0));
      const truLuong = Math.max(1, nguyen(cauHinhCum && cauHinhCum.truLuong, 150));
      const cach = Math.max(4, nguyen(cauHinhCum && cauHinhCum.cachNha, 6));
      for (let m = 0; m < soLuong; m++) {
        const lech = gocLechCoSo10 + m * buocGoc10;
        for (let i = 0; i < soBen; i++) {
          const b = dsBen[i];
          const g10 = (b.canCu.g10 + lech + 3600) % 3600;
          const gx = b.canCu.ox + 1 + r0((cach * cos10000(g10)) / 10000);
          const gz = b.canCu.oz + 1 + r0((cach * sin10000(g10)) / 10000);
          const vt = timOTrongQuanh(gx, gz, 1, 1, 6);
          if (!vt) continue;
          danhDauVung(vt.ox, vt.oz, 1, 1, true);
          dsNguon.push({
            id: nextNguonId++,
            loai: loaiNguon,
            taiNguyen,
            ox: vt.ox,
            oz: vt.oz,
            truLuong,
            banDau: truLuong,
            ganBen: b.id
          });
        }
      }
    }

    datCumQuanhNha("bui_trai_cay", "luong_thuc", chBd.traiCayQuanhNha || { so: 5, truLuong: 150, cachNha: 5 }, -500, 140);
    datCumQuanhNha("cay", "go", chBd.cayQuanhNha || { so: 8, truLuong: 160, cachNha: 6 }, 350, 130);
    datCumQuanhNha("mo_da", "da", chBd.moDaQuanhNha || { so: 2, truLuong: 280, cachNha: 7 }, 1550, 220);
    datCumQuanhNha("mo_vang", "vang", chBd.moVangQuanhNha || { so: 2, truLuong: 260, cachNha: 8 }, -1450, 220);
    datCumQuanhNha("mo_sat", "sat", chBd.moSatQuanhNha || { so: 1, truLuong: 240, cachNha: 9 }, 1800, 200);

    // 3. Đặt tài nguyên tranh chấp ở vùng giữa bản đồ (nằm trên tia phân giác giữa các bên)
    function datCumGiua(loaiNguon, taiNguyen, cauHinhGiua, lechGoc10) {
      const soMoiBen = Math.max(0, nguyen(cauHinhGiua && cauHinhGiua.soMoiBen, 1));
      const truLuong = Math.max(1, nguyen(cauHinhGiua && cauHinhGiua.truLuong, 300));
      const bk = Math.max(4, r0(co * so(cauHinhGiua && cauHinhGiua.banKinhTiLe, 0.24)));
      for (let i = 0; i < soBen; i++) {
        const gGiua = (gocBen[i] + Math.floor(1800 / soBen) + lechGoc10 + 3600) % 3600;
        for (let m = 0; m < soMoiBen; m++) {
          const bkM = bk + (m % 2 === 0 ? m : -m);
          const gx = tamX + r0((bkM * cos10000(gGiua)) / 10000);
          const gz = tamZ + r0((bkM * sin10000(gGiua)) / 10000);
          const vt = timOTrongQuanh(gx, gz, 1, 1, 6);
          if (!vt) continue;
          danhDauVung(vt.ox, vt.oz, 1, 1, true);
          dsNguon.push({
            id: nextNguonId++,
            loai: loaiNguon,
            taiNguyen,
            ox: vt.ox,
            oz: vt.oz,
            truLuong,
            banDau: truLuong,
            ganBen: null
          });
        }
      }
    }

    datCumGiua("mo_vang", "vang", chBd.moVangGiua || { soMoiBen: 1, truLuong: 400, banKinhTiLe: 0.25 }, 0);
    datCumGiua("mo_da", "da", chBd.moDaGiua || { soMoiBen: 1, truLuong: 320, banKinhTiLe: 0.32 }, 120);
    datCumGiua("cay", "go", chBd.cayGiua || { soMoiBen: 3, truLuong: 180, banKinhTiLe: 0.2 }, -120);

    // 4. Thánh vật (ở tâm bản đồ hoặc đối xứng quanh tâm, không chặn ô đi)
    const soTv = Math.max(0, nguyen(chBd.soThanhVat, 1));
    for (let t = 0; t < soTv; t++) {
      let tx = tamX, tz = tamZ;
      if (t > 0) {
        const g10 = (gocXoayDau + Math.floor((3600 * t) / soTv)) % 3600;
        tx = tamX + r0((5 * cos10000(g10)) / 10000);
        tz = tamZ + r0((5 * sin10000(g10)) / 10000);
      }
      const oTv = L.oTrongGan(luoi, tx, tz, null, 6) || { x: tamX, y: tamZ };
      dsThanhVat.push({ id: t + 1, ox: oTv.x, oz: oTv.y, chuBen: null });
    }

    // 5. Vùng khám phá đối xứng (mỗi bên mở lần đầu nhận điểm khám phá)
    const soVungMoiBen = Math.max(0, nguyen(chBd.vungKhamPhaMoiBen, 1));
    const bkVung = Math.max(2, nguyen(chBd.banKinhVungKhamPha, 5));
    let vungId = 1;
    for (let m = 0; m < soVungMoiBen; m++) {
      const bkDat = r0(banKinhCanCu * 0.58) + m * 4;
      for (let i = 0; i < soBen; i++) {
        const g10 = (gocBen[i] + Math.floor(1800 / soBen)) % 3600;
        const vx = tamX + r0((bkDat * cos10000(g10)) / 10000);
        const vz = tamZ + r0((bkDat * sin10000(g10)) / 10000);
        dsVungKhamPha.push({ id: vungId++, ox: vx, oz: vz, banKinh: bkVung });
      }
    }

    return {
      hatGiong,
      trangThaiRng: rng.trangThai(),
      congBang,
      danhTatCa,
      rong,
      cao,
      luoi,
      dsBen,
      dsCongTrinh,
      dsDonVi,
      dsNguon,
      dsThanhVat,
      dsVungKhamPha,
      demId: { ct: nextCtId, dv: nextDvId, nguon: nextNguonId }
    };
  }

  const API = { DON_VI_O, taoRng, isqrt, sin10000, cos10000, chiSoThuLinh, chiSoNongDan, dung };
  goc.KC_DT_BAN_DO_TRAN = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
// 07/12/2026 16:58 - BƯỚC: TC_D12C5a
// 08/12/2026 11:47 - BƯỚC: TC_D12D (doKhoMay + heSoTaiNguyenDau cho ghế Computer)
// 23/12/2026 16:22 - BƯỚC: TC_D12C5e (coVanCap số nguyên 1..4 đọc từ cau_hinh_tran_dau, mặc định 2)
