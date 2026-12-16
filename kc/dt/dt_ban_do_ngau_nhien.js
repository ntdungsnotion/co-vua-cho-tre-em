// ================================================================
// FILE: dt/dt_ban_do_ngau_nhien.js
// CHỨC NĂNG: SINH BẢN ĐỒ THUNG LŨNG NGẪU NHIÊN HỮU HẠN CHO ⚔️ THÁCH ĐẤU (TC_D12C5b3;
//            đặc tả repo_rieng dau_truong_tri_thuc/dac_ta_chien_dau_tgt.md Bản 1.5).
//            - Chạy thuần cả Node lẫn trình duyệt, dùng PRNG hạt giống (xorshift32), không Math.random().
//            - Xuất định dạng khớp 100% vung_dat.json: { rong, cao, hatGiong, kyHieu, cong, cau, o, vien,
//              laThachDau: true, khongMocLai: true } để chạy trực tiếp bộ khung dt_lang + dt3d_thu.
//            - Mỗi trận có hạt giống mới tạo địa hình (suối/hồ, cầu gỗ, cụm rừng, mỏ đá/vàng/sắt,
//              bụi trái cây, bãi cá) khác nhau; quanh căn cứ mọi bên luôn đủ gói tài nguyên khởi đầu
//              công bằng và vùng trống đặt Lều 2×2 + Thủ lĩnh + 3 nông dân không kẹt.
// HÀM KHAI RA (goc.KC_DT_BAN_DO_NGAU_NHIEN):
//   sinhBanDoThachDau({ hatGiong, soBen, cauHinhTranDau }) -> banDo
// BƯỚC: TC_D12C5b3 - NGAY: 09/12/2026 08:28
// ================================================================
(function (goc) {
  "use strict";

  const KY_HIEU = {
    ".": ["co"],
    "~": ["nuoc"],
    "=": ["cau"],
    "a": ["cay", "nho"],
    "b": ["cay", "vua"],
    "c": ["cay", "to"],
    "d": ["mo_da", "nho"],
    "e": ["mo_da", "vua"],
    "f": ["mo_da", "to"],
    "g": ["mo_vang", "nho"],
    "h": ["mo_vang", "vua"],
    "i": ["mo_vang", "to"],
    "j": ["mo_sat", "nho"],
    "k": ["mo_sat", "vua"],
    "l": ["mo_sat", "to"],
    "m": ["bui_trai_cay", "nho"],
    "n": ["bui_trai_cay", "vua"],
    "o": ["bui_trai_cay", "to"],
    "p": ["bai_ca", "nho"],
    "q": ["bai_ca", "vua"],
    "r": ["bai_ca", "to"]
  };

  function taoRng(hat) {
    let x = (Math.floor(Number(hat)) || 1) >>> 0;
    if (!x) x = 2463534242;
    return function () {
      x ^= x << 13; x >>>= 0;
      x ^= x >>> 17; x >>>= 0;
      x ^= x << 5; x >>>= 0;
      return x / 4294967296;
    };
  }

  function kep(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  const CO_BAN_DO_MAC_DINH = { nho: 128, trung_binh: 160, lon: 192 };

  function chuanCoBanDo(v, cauHinhTranDau) {
    const bd = (cauHinhTranDau && cauHinhTranDau.tran && cauHinhTranDau.tran.banDo) || {};
    const def = bd.coMacDinh === "trung_binh" || bd.coMacDinh === "lon" ? bd.coMacDinh : "nho";
    const s = String(v || "").trim().toLowerCase();
    if (s === "nho" || s === "trung_binh" || s === "lon") return s;
    return def;
  }

  function chonCoBanDo(soBen, cauHinhTranDau, coBanDo) {
    const bd = (cauHinhTranDau && cauHinhTranDau.tran && cauHinhTranDau.tran.banDo) || {};
    const cheDo = chuanCoBanDo(coBanDo, cauHinhTranDau);
    const cd = bd.coCheDo || {};
    if (Number.isFinite(Number(coBanDo)) && Number(coBanDo) >= 56) {
      return kep(Math.round(Number(coBanDo)), 56, 256);
    }
    const gCheDo = Number(cd[cheDo]);
    if (Number.isFinite(gCheDo) && gCheDo >= 56) {
      return kep(Math.round(gCheDo), 56, 256);
    }
    if (CO_BAN_DO_MAC_DINH[cheDo]) return CO_BAN_DO_MAC_DINH[cheDo];
    const n = Math.max(2, Math.min(8, Math.floor(Number(soBen)) || 2));
    const cb = bd.coTheoBen || {};
    const muc = n <= 2 ? "2" : n <= 4 ? "4" : n <= 6 ? "6" : "8";
    const md = n <= 2 ? 128 : n <= 4 ? 128 : n <= 6 ? 160 : 192;
    const g = Number(cb[muc]);
    const c = Number.isFinite(g) && g > 0 ? Math.round(g) : md;
    return kep(c, 56, 256);
  }

  function sinhBanDoThachDau(ts) {
    const o = ts || {};
    const hatSo = (Math.floor(Number(o.hatGiong)) || 123456) >>> 0;
    const rng = taoRng(hatSo);
    const soBen = Math.max(2, Math.min(8, Math.floor(Number(o.soBen)) || 2));
    const cheDo = chuanCoBanDo(o.coBanDo, o.cauHinhTranDau);
    const rong = chonCoBanDo(soBen, o.cauHinhTranDau, o.coBanDo);
    const cao = rong;

    // Lưới ký tự kích thước rong x cao
    const luoi = new Array(cao);
    for (let y = 0; y < cao; y++) luoi[y] = new Array(rong).fill(".");

    const trong = (x, y) => x >= 0 && y >= 0 && x < rong && y < cao;
    const trongAnToan = (x, y) => x >= 2 && y >= 2 && x < rong - 2 && y < cao - 2;

    // 1. Đặt soBen căn cứ đối xứng trên đường tròn có góc xoay ngẫu nhiên
    const cx = rong / 2;
    const cz = cao / 2;
    const banKinhDat = Math.max(15, Math.floor(rong * 0.34));
    const gocDau = rng() * Math.PI * 2;
    const cong = [];

    for (let i = 0; i < soBen; i++) {
      const a = gocDau + (Math.PI * 2 * i) / soBen;
      const lx = kep(Math.round(cx + Math.cos(a) * banKinhDat) - 1, 6, rong - 8);
      const lz = kep(Math.round(cz + Math.sin(a) * banKinhDat) - 1, 6, cao - 8);
      cong.push({
        so: i + 1,
        x: lx + 1,
        z: lz + 3,
        leuX: lx,
        leuY: lz
      });
    }

    const kcCanCu = (x, y) => {
      let m = Infinity;
      for (let i = 0; i < cong.length; i++) {
        const bx = cong[i].leuX + 1;
        const by = cong[i].leuY + 1;
        const d = Math.hypot(x + 0.5 - bx, y + 0.5 - by);
        if (d < m) m = d;
      }
      return m;
    };

    // 2. Sinh dòng suối uốn lượn + hồ nhỏ (tránh xa các căn cứ) + cầu gỗ bắc qua
    const cau = [];
    const gocSuoi = gocDau + Math.PI / soBen + (rng() - 0.5) * 0.45;
    const doc = [Math.cos(gocSuoi), Math.sin(gocSuoi)];
    const ngang = [-doc[1], doc[0]];
    const lechTam = (rng() - 0.5) * Math.min(8, rong * 0.12);
    const pha = rng() * Math.PI * 2;
    const bienDo = 2.5 + rng() * 3.5;

    for (let y = 2; y < cao - 2; y++) {
      for (let x = 2; x < rong - 2; x++) {
        if (kcCanCu(x, y) < 8.5) continue;
        const dx = x + 0.5 - (cx + ngang[0] * lechTam);
        const dy = y + 0.5 - (cz + ngang[1] * lechTam);
        const tDoc = dx * doc[0] + dy * doc[1];
        const tNgang = dx * ngang[0] + dy * ngang[1];
        const uon = Math.sin(tDoc * 0.13 + pha) * bienDo;
        if (Math.abs(tNgang - uon) <= 1.2) {
          luoi[y][x] = "~";
        }
      }
    }

    // Đặt 3–4 cầu gỗ ngang dòng suối ở các khoảng cách hợp lý
    const buocCau = Math.max(12, Math.floor(rong * 0.22));
    const dsViTriCau = rong >= 150
      ? [-Math.round(buocCau * 1.6), -Math.round(buocCau * 0.6), Math.round(buocCau * 0.6), Math.round(buocCau * 1.6)]
      : [-buocCau, 0, buocCau];
    for (let k = 0; k < dsViTriCau.length; k++) {
      const tDoc = dsViTriCau[k] + (rng() - 0.5) * 3;
      const uon = Math.sin(tDoc * 0.13 + pha) * bienDo;
      const bx = cx + ngang[0] * (lechTam + uon) + doc[0] * tDoc;
      const by = cz + ngang[1] * (lechTam + uon) + doc[1] * tDoc;
      if (bx < 5 || by < 5 || bx >= rong - 5 || by >= cao - 5) continue;
      if (kcCanCu(bx, by) < 6.5) continue;

      let coNuoc = false;
      for (let ry = -2; ry <= 2 && !coNuoc; ry++) {
        for (let rx = -2; rx <= 2; rx++) {
          const ix = Math.floor(bx) + rx, iy = Math.floor(by) + ry;
          if (trong(ix, iy) && luoi[iy][ix] === "~") { coNuoc = true; break; }
        }
      }
      if (!coNuoc) continue;

      cau.push({
        x: Math.round(bx * 100) / 100,
        z: Math.round(by * 100) / 100,
        doc: [Math.round(doc[0] * 10000) / 10000, Math.round(doc[1] * 10000) / 10000]
      });
      for (let oy = Math.floor(by) - 3; oy <= Math.ceil(by) + 3; oy++) {
        for (let ox = Math.floor(bx) - 3; ox <= Math.ceil(bx) + 3; ox++) {
          if (!trongAnToan(ox, oy)) continue;
          const s = (ox + 0.5 - bx) * doc[1] + (oy + 0.5 - by) * (-doc[0]);
          const w = (ox + 0.5 - bx) * doc[0] + (oy + 0.5 - by) * doc[1];
          if (Math.abs(s) <= 2.7 && Math.abs(w) <= 1.15) {
            if (luoi[oy][ox] === "~" || Math.abs(s) <= 1.8) luoi[oy][ox] = "=";
          }
        }
      }
    }

    // Thêm hồ nhỏ rìa ngoài theo cỡ bản đồ (tạo thêm cảnh quan & bãi cá)
    const soHo = rong >= 160 ? 4 : rong >= 120 ? 3 : (rong >= 64 ? 2 : 1);
    for (let h = 0; h < soHo; h++) {
      const aHo = gocDau + (h + 0.5) * Math.PI + (rng() - 0.5) * 0.7;
      const hx = cx + Math.cos(aHo) * (rong * 0.25);
      const hy = cz + Math.sin(aHo) * (cao * 0.25);
      if (kcCanCu(hx, hy) < 9.5) continue;
      const rHo = 2.0 + rng() * 1.1;
      for (let oy = Math.floor(hy - rHo - 1); oy <= Math.ceil(hy + rHo + 1); oy++) {
        for (let ox = Math.floor(hx - rHo - 1); ox <= Math.ceil(hx + rHo + 1); ox++) {
          if (!trongAnToan(ox, oy) || kcCanCu(ox, oy) < 8.5) continue;
          if (Math.hypot(ox + 0.5 - hx, oy + 0.5 - hy) <= rHo && luoi[oy][ox] === ".") {
            luoi[oy][ox] = "~";
          }
        }
      }
    }

    // Bãi cá trên ô nước tiếp giáp bờ cỏ
    const baiCa = [];
    const maxBaiCa = Math.max(soBen * 2 + 2, Math.round((rong / 64) * (soBen * 2 + 2)));
    for (let y = 3; y < cao - 3 && baiCa.length < maxBaiCa; y++) {
      for (let x = 3; x < rong - 3; x++) {
        if (luoi[y][x] !== "~" || rng() > 0.08) continue;
        let satBo = false;
        for (let dy = -1; dy <= 1 && !satBo; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (luoi[y + dy][x + dx] === ".") satBo = true;
          }
        }
        if (satBo) {
          luoi[y][x] = rng() < 0.5 ? "p" : "q";
          baiCa.push([x, y]);
          if (baiCa.length >= maxBaiCa) break;
        }
      }
    }

    // Hàm đặt một tài nguyên nếu là ô cỏ trống
    const datO = (x, y, ky) => {
      if (!trongAnToan(x, y)) return false;
      if (luoi[y][x] !== ".") return false;
      luoi[y][x] = ky;
      return true;
    };

    const datCum = (tx, ty, kyDs, soLuong, banKinhCum, minKcCanCu) => {
      let daDat = 0;
      for (let thu = 0; thu < soLuong * 8 && daDat < soLuong; thu++) {
        const a = rng() * Math.PI * 2;
        const r = Math.sqrt(rng()) * banKinhCum;
        const ox = Math.floor(tx + Math.cos(a) * r);
        const oy = Math.floor(ty + Math.sin(a) * r);
        if (minKcCanCu > 0 && kcCanCu(ox, oy) < minKcCanCu) continue;
        const ky = kyDs[Math.floor(rng() * kyDs.length)];
        if (datO(ox, oy, ky)) daDat++;
      }
    };

    // 3. Gói tài nguyên khởi đầu công bằng quanh từng căn cứ (bảo đảm không kẹt Lều 2x2)
    for (let i = 0; i < cong.length; i++) {
      const bx = cong[i].leuX + 1;
      const by = cong[i].leuY + 1;
      const g0 = gocDau + (Math.PI * 2 * i) / soBen + (rng() - 0.5) * 0.3;

      // Cụm cây gần nhà (6-8 cây)
      const gCay = g0 + Math.PI * 0.65;
      datCum(bx + Math.cos(gCay) * 6.5, by + Math.sin(gCay) * 6.5, ["a", "b", "c"], 8, 2.6, 4.5);

      // Bụi quả (4 bụi)
      const gQua = g0 - Math.PI * 0.55;
      datCum(bx + Math.cos(gQua) * 5.8, by + Math.sin(gQua) * 5.8, ["m", "n", "o"], 4, 2.0, 4.5);

      // Mỏ đá (2 mỏ vừa)
      const gDa = g0 + Math.PI * 1.15;
      datCum(bx + Math.cos(gDa) * 6.8, by + Math.sin(gDa) * 6.8, ["e", "d"], 2, 1.8, 4.8);

      // Mỏ vàng (2 mỏ vừa)
      const gVang = g0 - Math.PI * 1.05;
      datCum(bx + Math.cos(gVang) * 7.2, by + Math.sin(gVang) * 7.2, ["h", "g"], 2, 1.8, 5.0);

      // Mỏ sắt (1 mỏ nhỏ/vừa)
      const gSat = g0 + Math.PI * 0.15;
      datCum(bx + Math.cos(gSat) * 7.8, by + Math.sin(gSat) * 7.8, ["j", "k"], 1, 1.5, 5.2);
    }

    // 4. Rừng cây, mỏ vàng/đá/sắt, bụi quả ngẫu nhiên khắp vùng trung lập & trung tâm
    const soCumRung = Math.max(8, Math.round((rong * cao) / 420));
    for (let i = 0; i < soCumRung; i++) {
      const rx = 4 + rng() * (rong - 8);
      const ry = 4 + rng() * (cao - 8);
      if (kcCanCu(rx, ry) < 9.5) continue;
      datCum(rx, ry, ["a", "b", "b", "c"], 5 + Math.floor(rng() * 7), 3.0, 7.5);
    }

    const soCumMoTrungTam = Math.max(soBen + 2, Math.round((soBen + 2) * Math.max(1, (rong * cao) / (96 * 96))));
    for (let i = 0; i < soCumMoTrungTam; i++) {
      const a = rng() * Math.PI * 2;
      const d = (0.08 + rng() * 0.22) * rong;
      const mx = cx + Math.cos(a) * d;
      const my = cz + Math.sin(a) * d;
      if (kcCanCu(mx, my) < 9.0) continue;
      datCum(mx, my, ["h", "i"], 2, 1.8, 8.0);
      datCum(mx + (rng() - 0.5) * 6, my + (rng() - 0.5) * 6, ["e", "f"], 2, 1.8, 8.0);
      if (rng() < 0.7) {
        datCum(mx + (rng() - 0.5) * 8, my + (rng() - 0.5) * 8, ["k", "j"], 1, 1.5, 8.0);
      }
      datCum(mx + (rng() - 0.5) * 7, my + (rng() - 0.5) * 7, ["n", "o"], 2, 2.0, 8.0);
    }

    // 5. Dọn sạch vòng 4 ô quanh mỗi Lều để bảo đảm không vật cản kẹt dân/Thủ lĩnh
    for (let i = 0; i < cong.length; i++) {
      const bx = cong[i].leuX + 1;
      const by = cong[i].leuY + 1;
      for (let oy = by - 4; oy <= by + 4; oy++) {
        for (let ox = bx - 4; ox <= bx + 4; ox++) {
          if (!trong(ox, oy)) continue;
          if (Math.hypot(ox + 0.5 - bx, oy + 0.5 - by) <= 4.0) {
            luoi[oy][ox] = ".";
          }
        }
      }
    }

    return {
      phienBan: 1,
      ma: "thach_dau_" + hatSo,
      ten: "Đấu Trường Thách Đấu",
      coBanDo: cheDo,
      rong,
      cao,
      hatGiong: hatSo,
      laThachDau: true,
      khongMocLai: true,
      kyHieu: KY_HIEU,
      cong,
      cau,
      vien: { soCayXa: Math.min(360, Math.round(160 * (rong / 80))), soCayGan: Math.min(110, Math.round(45 * (rong / 80))) },
      o: luoi.map(r => r.join(""))
    };
  }

  const API = { sinhBanDoThachDau, chonCoBanDo, chuanCoBanDo };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  goc.KC_DT_BAN_DO_NGAU_NHIEN = API;
})(typeof window !== "undefined" ? window : globalThis);
// 09/12/2026 08:28 - BƯỚC: TC_D12C5b3
// 16/12/2026 21:25 - BƯỚC: TC_D12C5b4 (3 cỡ bản đồ nho=128, trung_binh=160, lon=192)
