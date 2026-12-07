// ================================================================
// FILE: dt/dt_tam_nhin.js
// CHỨC NĂNG: LÕI THUẦN TẦM NHÌN & SƯƠNG MÙ trong trận thời gian thực (TC_D12C5a;
//            đặc tả repo_rieng dau_truong_tri_thuc/dac_ta_chien_dau_tgt.md mục 1.2, 1.3, 7).
//            Tính vùng thấy được riêng cho từng người chơi (2..8 bên):
//              0 = đen (chưa khám phá), 1 = mờ (đã khám phá nhưng hiện không có người soi), 2 = sáng (đang thấy trực tiếp).
//            LUẬT ĐỒNG ĐỘI & HỌC VIỆN:
//              - Mặc định mỗi người CHỈ thấy phần của chính mình (kể cả khi cùng đội).
//              - Chỉ người ĐÃ hoàn thành nâng cấp bản đồ ở Học viện (nangCapBanDo[ben] === true) mới thấy thêm vùng sáng
//                của đồng đội cùng đội (chia sẻ một chiều theo người đã nâng cấp).
//              - Ở chế độ "đánh tất cả" (mỗi bên một đội riêng, hoặc danhTatCa = true): không chia sẻ với bất kỳ ai.
//              - Không bao giờ cho thấy tầm nhìn của đội khác.
//            TỐI ƯU TẤT ĐỊNH: dùng bảng mẫu hình tròn số nguyên (dx*dx + dz*dz <= r*r) tính sẵn theo bán kính.
// BƯỚC: TC_D12C5a - NGÀY: 07/12/2026 16:56
// ================================================================
(function (goc) {
  "use strict";

  const so = (v, md) => (typeof v === "number" && isFinite(v) ? v : md);
  const KHO_HINH_TRON = Object.create(null);

  // Danh sách cặp [dx, dz] nguyên nằm trong bán kính r (tính theo phần tư ô để hỗ trợ r lẻ 0.5)
  function mauHinhTron(banKinh) {
    const r2x4 = Math.max(1, Math.floor(so(banKinh, 4) * 2 + 0.5)); // 2*r làm tròn nguyên
    if (KHO_HINH_TRON[r2x4]) return KHO_HINH_TRON[r2x4];
    const R = Math.ceil(r2x4 / 2);
    const nguong4 = r2x4 * r2x4;
    const ds = [];
    for (let dz = -R; dz <= R; dz++) {
      for (let dx = -R; dx <= R; dx++) {
        if ((dx * dx + dz * dz) * 4 <= nguong4) ds.push(dx, dz);
      }
    }
    KHO_HINH_TRON[r2x4] = Int16Array.from(ds);
    return KHO_HINH_TRON[r2x4];
  }

  function tamNhinCongTrinh(chChung, loaiCt) {
    const tn = (chChung && chChung.banDo && chChung.banDo.tamNhin) || {};
    if (typeof tn[loaiCt] === "number") return tn[loaiCt];
    if (loaiCt === "leu") return so(tn.leu, 6);
    return so(tn.nha, 3);
  }

  function tamNhinDonVi(chChung, dv) {
    if (typeof dv.tamNhin === "number" && dv.tamNhin > 0) return dv.tamNhin;
    const tn = (chChung && chChung.banDo && chChung.banDo.tamNhin) || {};
    const them = dv.toc === "tien" ? so(chChung && chChung.banDo && chChung.banDo.themTien, 0) : 0;
    if (typeof tn[dv.loai] === "number") return tn[dv.loai] + them;
    const ql = chChung && chChung.quan && chChung.quan.loai && chChung.quan.loai[dv.loai];
    if (ql && typeof ql.tamNhin === "number") return ql.tamNhin;
    return so(tn.linh, 5);
  }

  function tao(rong, cao, dsBen, chChung, tuyChon) {
    const W = Math.max(4, Math.floor(rong)), H = Math.max(4, Math.floor(cao)), N = W * H;
    const danhTatCa = !!(tuyChon && tuyChon.danhTatCa);
    const benInfo = Object.create(null);
    const luoiRieng = Object.create(null);  // vùng sáng riêng của từng bên (0 | 2)
    const dsSangRieng = Object.create(null); // danh sách chỉ số ô đang sáng riêng của từng bên
    const luoiTong = Object.create(null);   // vùng tổng từng bên nhìn thấy (0 đen | 1 mờ | 2 sáng)
    const dsSangTong = Object.create(null); // danh sách chỉ số ô đang sáng tổng của từng bên

    (dsBen || []).forEach(b => {
      const k = String(b.id);
      benInfo[k] = { id: b.id, doi: b.doi != null ? b.doi : b.id, nangCapBanDo: !!b.nangCapBanDo };
      luoiRieng[k] = new Uint8Array(N);
      dsSangRieng[k] = [];
      luoiTong[k] = new Uint8Array(N);
      dsSangTong[k] = [];
    });

    function soiDiem(mang, dsChiSo, ox, oz, banKinh) {
      const mau = mauHinhTron(banKinh);
      for (let i = 0; i < mau.length; i += 2) {
        const x = ox + mau[i], z = oz + mau[i + 1];
        if (x >= 0 && z >= 0 && x < W && z < H) {
          const idx = z * W + x;
          if (mang[idx] !== 2) {
            mang[idx] = 2;
            dsChiSo.push(idx);
          }
        }
      }
    }

    function datNangCapBanDo(benId, co) {
      const k = String(benId);
      if (!benInfo[k]) return false;
      if (danhTatCa) return false;
      const coDongDoi = Object.keys(benInfo).some(m => m !== k && benInfo[m].doi === benInfo[k].doi);
      if (!coDongDoi) return false;
      benInfo[k].nangCapBanDo = !!co;
      return true;
    }

    // Cập nhật tầm nhìn từ danh sách đơn vị còn sống và công trình còn đứng (chỉ chạm các ô sáng -> cực nhanh cho 8 bên)
    function capNhat(dsDonVi, dsCongTrinh, mapNangCap) {
      if (mapNangCap) {
        Object.keys(mapNangCap).forEach(k => { if (mapNangCap[k]) datNangCapBanDo(k, true); });
      }
      const keys = Object.keys(benInfo);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i], mang = luoiRieng[k], dsCu = dsSangRieng[k];
        for (let j = 0; j < dsCu.length; j++) mang[dsCu[j]] = 0;
        dsCu.length = 0;
      }

      for (let i = 0; i < (dsDonVi || []).length; i++) {
        const u = dsDonVi[i];
        if (!u || u.hp <= 0) continue;
        const k = String(u.ben), m = luoiRieng[k];
        if (!m) continue;
        const ox = u.ox != null ? u.ox : Math.floor(u.x), oz = u.oz != null ? u.oz : Math.floor(u.z);
        soiDiem(m, dsSangRieng[k], ox, oz, tamNhinDonVi(chChung, u));
      }

      for (let i = 0; i < (dsCongTrinh || []).length; i++) {
        const c = dsCongTrinh[i];
        if (!c || c.hp <= 0) continue;
        const k = String(c.ben), m = luoiRieng[k];
        if (!m) continue;
        const cx = Math.floor(c.ox + (c.rong || 1) / 2), cz = Math.floor(c.oz + (c.sau || 1) / 2);
        const bk = c.xong ? tamNhinCongTrinh(chChung, c.loai) : 2;
        soiDiem(m, dsSangRieng[k], cx, cz, bk);
      }

      for (let i = 0; i < keys.length; i++) {
        const k = keys[i], info = benInfo[k], tong = luoiTong[k], dsTong = dsSangTong[k], dsR = dsSangRieng[k];
        // Hạ các ô đang sáng (2) của tick trước xuống đã khám phá (1)
        for (let j = 0; j < dsTong.length; j++) tong[dsTong[j]] = 1;
        dsTong.length = 0;

        for (let j = 0; j < dsR.length; j++) {
          const idx = dsR[j];
          if (tong[idx] !== 2) { tong[idx] = 2; dsTong.push(idx); }
        }

        if (!danhTatCa && info.nangCapBanDo) {
          for (let m = 0; m < keys.length; m++) {
            const k2 = keys[m];
            if (k2 === k || benInfo[k2].doi !== info.doi) continue;
            const dsR2 = dsSangRieng[k2];
            for (let j = 0; j < dsR2.length; j++) {
              const idx = dsR2[j];
              if (tong[idx] !== 2) { tong[idx] = 2; dsTong.push(idx); }
            }
          }
        }
      }
    }

    function mucO(benId, ox, oz) {
      const m = luoiTong[String(benId)];
      if (!m || ox < 0 || oz < 0 || ox >= W || oz >= H) return 0;
      return m[oz * W + ox];
    }

    const thayO = (benId, ox, oz) => mucO(benId, ox, oz) === 2;
    const daKhamPhaO = (benId, ox, oz) => mucO(benId, ox, oz) >= 1;
    const thayDiem = (benId, x, z) => thayO(benId, Math.floor(x), Math.floor(z));

    function soOSang(benId) {
      const m = luoiTong[String(benId)];
      if (!m) return 0;
      let d = 0;
      for (let i = 0; i < N; i++) if (m[i] === 2) d++;
      return d;
    }

    function luoiCua(benId) {
      return luoiTong[String(benId)] || null;
    }

    function coNangCapBanDo(benId) {
      const b = benInfo[String(benId)];
      return !!(b && b.nangCapBanDo);
    }

    return { capNhat, datNangCapBanDo, coNangCapBanDo, mucO, thayO, daKhamPhaO, thayDiem, soOSang, luoiCua, rong: W, cao: H };
  }

  const API = { tao, mauHinhTron, tamNhinDonVi, tamNhinCongTrinh };
  goc.KC_DT_TAM_NHIN = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
// 07/12/2026 16:56 - BƯỚC: TC_D12C5a
