// ================================================================
// FILE: dt/dt_luat_thang.js
// CHỨC NĂNG: LÕI THUẦN LUẬT LOẠI & THẮNG/HOÀ trong trận thời gian thực (TC_D12C5a;
//            đặc tả repo_rieng dau_truong_tri_thuc/dac_ta_chien_dau_tgt.md mục 2.2 + 7).
//            LUẬT CHỦ DỰ ÁN ĐÃ CHỐT (07/12/2026):
//              - Mọi chế độ: một bên bị loại khi đầu hàng HOẶC ĐỒNG THỜI hết lính (bộ, cung, kị, xe, thầy hồi máu;
//                Thủ lĩnh/tướng không tính), hết nông dân VÀ hết nhà sinh nông dân đã xây xong.
//                Còn ít nhất 1 trong 3 thứ đó thì CHƯA thua.
//              - Q8: hai chế độ thắng: "vinh_quang" (mặc định: chạm ngưỡng hoặc đối thủ bị loại; chấp nhận bí danh "ket_hop")
//                    và "chinh_phuc" (đối thủ bị loại).
//              - Q9: ở "chinh_phuc", khi rơi vào bế tắc (beTac = true: hết tài nguyên & quân chiến đấu, không còn giao chiến)
//                    thì phân định thắng thua theo tổng điểm Vinh quang của các đội còn sống (bằng điểm nhau -> hoà).
//              - Q10: so ngưỡng thắng vinhQuang.nguong bằng tổng điểm (hienHuu + tichLuy).
//              - Hai đội cùng bị loại hết hoặc cùng chạm ngưỡng Vinh quang trong cùng một tick -> hoà.
//            RÀNG BUỘC HỢP ĐỒNG: không dùng đồng hồ, không tự đổi trạng thái trận.
// BƯỚC: TC_D12C5a - NGÀY: 07/12/2026 16:56
// ================================================================
(function (goc) {
  "use strict";

  const so = (v, md) => (typeof v === "number" && isFinite(v) ? v : md);

  function chuanCheDo(cd) {
    if (cd === "chinh_phuc") return "chinh_phuc";
    return "vinh_quang"; // Q8: ket_hop cho cùng kết quả với vinh_quang
  }

  // Xét trạng thái thắng / thua ở một tick
  // dauVao: {
  //   dsBen: [{ id, doi, soLinh, soDan, soNhaSinhDan, diem: { hienHuu, tichLuy, tong } | số, dauHang, daLoai }],
  //   cheDoThang?: "vinh_quang" | "chinh_phuc",
  //   nguongVinhQuang?: số,
  //   beTac?: boolean
  // }
  function xet(dauVao, chTranDau) {
    const td = chTranDau || {};
    const cheDo = chuanCheDo((dauVao && dauVao.cheDoThang) || (td.tran && td.tran.cheDoThang));
    const nguong = Math.max(1, Math.floor(so(dauVao && dauVao.nguongVinhQuang, so(td.vinhQuang && td.vinhQuang.nguong, 520))));
    const dsBen = (dauVao && dauVao.dsBen) || [];

    const dsBenDaLoai = [];
    const dsBenLoaiMoi = [];
    const dsBenConSong = [];
    const doiConSongMap = Object.create(null);

    for (let i = 0; i < dsBen.length; i++) {
      const b = dsBen[i];
      const doi = b.doi != null ? b.doi : b.id;
      const tongDiem = typeof b.diem === "number" ? b.diem : so(b.diem && b.diem.tong, so(b.diem && b.diem.hienHuu, 0) + so(b.diem && b.diem.tichLuy, 0));
      const hetCaBa = (b.soLinh || 0) <= 0 && (b.soDan || 0) <= 0 && (b.soNhaSinhDan || 0) <= 0;
      const biLoai = !!b.daLoai || !!b.dauHang || hetCaBa;
      if (biLoai) {
        dsBenDaLoai.push(b.id);
        if (!b.daLoai) dsBenLoaiMoi.push(b.id);
      } else {
        dsBenConSong.push({ id: b.id, doi, diem: tongDiem });
        if (!doiConSongMap[String(doi)]) doiConSongMap[String(doi)] = { doi, dsBen: [], diemCaoNhat: -Infinity };
        const dObj = doiConSongMap[String(doi)];
        dObj.dsBen.push(b.id);
        if (tongDiem > dObj.diemCaoNhat) dObj.diemCaoNhat = tongDiem;
      }
    }

    const dsDoiConSong = Object.keys(doiConSongMap).map(k => doiConSongMap[k]);

    // 1. Mọi đội đều bị loại hết (cùng bị loại trong tick này) -> hoà
    if (dsDoiConSong.length === 0) {
      return {
        cheDo,
        dsBenDaLoai,
        dsBenLoaiMoi,
        trangThai: "hoa",
        doiThang: null,
        dsBenThang: [],
        lyDo: "cung_loai"
      };
    }

    // 2. Chỉ còn đúng 1 đội sống sót (khi trận ban đầu có >= 2 đội)
    const tongSoDoiBanDau = new Set(dsBen.map(b => String(b.doi != null ? b.doi : b.id))).size;
    if (tongSoDoiBanDau >= 2 && dsDoiConSong.length === 1) {
      const d = dsDoiConSong[0];
      return {
        cheDo,
        dsBenDaLoai,
        dsBenLoaiMoi,
        trangThai: "thang",
        doiThang: d.doi,
        dsBenThang: dsBen.filter(b => (b.doi != null ? b.doi : b.id) === d.doi).map(b => b.id),
        lyDo: "loai_het"
      };
    }

    // 3. Chế độ Vinh quang: kiểm tra chạm ngưỡng vinhQuang.nguong
    if (cheDo === "vinh_quang") {
      const doiCham = dsDoiConSong.filter(d => d.diemCaoNhat >= nguong);
      if (doiCham.length > 1) {
        // Hai hay nhiều đội cùng chạm ngưỡng trong cùng một tick -> hoà (dac_ta_chien_dau_tgt.md 2.2)
        return {
          cheDo,
          dsBenDaLoai,
          dsBenLoaiMoi,
          trangThai: "hoa",
          doiThang: null,
          dsBenThang: [],
          lyDo: "cung_cham_nguong"
        };
      }
      if (doiCham.length === 1) {
        const d = doiCham[0];
        return {
          cheDo,
          dsBenDaLoai,
          dsBenLoaiMoi,
          trangThai: "thang",
          doiThang: d.doi,
          dsBenThang: dsBen.filter(b => (b.doi != null ? b.doi : b.id) === d.doi).map(b => b.id),
          lyDo: "vinh_quang"
        };
      }
    }

    // 4. Bế tắc ở Chinh phục (Q9): phân định bằng điểm Vinh quang cao nhất giữa các đội còn sống
    if (cheDo === "chinh_phuc" && dauVao && dauVao.beTac) {
      let maxDiem = -Infinity;
      for (let i = 0; i < dsDoiConSong.length; i++) {
        if (dsDoiConSong[i].diemCaoNhat > maxDiem) maxDiem = dsDoiConSong[i].diemCaoNhat;
      }
      const doiDanDau = dsDoiConSong.filter(d => d.diemCaoNhat === maxDiem);
      if (doiDanDau.length === 1) {
        const d = doiDanDau[0];
        return {
          cheDo,
          dsBenDaLoai,
          dsBenLoaiMoi,
          trangThai: "thang",
          doiThang: d.doi,
          dsBenThang: dsBen.filter(b => (b.doi != null ? b.doi : b.id) === d.doi).map(b => b.id),
          lyDo: "be_tac_vinh_quang"
        };
      }
      return {
        cheDo,
        dsBenDaLoai,
        dsBenLoaiMoi,
        trangThai: "hoa",
        doiThang: null,
        dsBenThang: [],
        lyDo: "be_tac_hoa"
      };
    }

    return {
      cheDo,
      dsBenDaLoai,
      dsBenLoaiMoi,
      trangThai: "dang_choi",
      doiThang: null,
      dsBenThang: [],
      lyDo: null
    };
  }

  const API = { xet, chuanCheDo };
  goc.KC_DT_LUAT_THANG = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
// 07/12/2026 16:56 - BƯỚC: TC_D12C5a
