// ================================================================
// FILE: dt/dt_quan.js
// CHỨC NĂNG: LÕI THUẦN CHỈ SỐ QUÂN của Đấu Trường Tri Thức (TC_D12C1; đặc tả repo_rieng dau_truong_tri_thuc/dac_ta_quan.md
//            mục 3 + 10.1). NGUỒN TÍNH DUY NHẤT cho chỉ số lính, khắc, sát thương, giá, giây sinh: mô phỏng, Quản trị,
//            máy tự chơi, trận đều gọi ở đây. Máy chủ có hàm SQL khớp TỪNG SỐ (repo_rieng SQL/supabase_tc_d12c1_chi_so_quan.sql:
//            kc_dt_chi_so_linh_ch, kc_dt_khac, kc_dt_sat_thuong..., bài đối chiếu kiem_thu/quan_doi_chieu_pg.js).
//            Mọi số đọc từ cấu hình (cau_hinh.json khối quan / camHoa / congTrinh + nông dân Nhân của cau_hinh_tran_dau.json,
//            đã trộn phần Quản trị sửa qua dt_cau_hinh.js). Không có số cân bằng nào viết trong file này.
//            Không đọc giao diện, đồng hồ, ngẫu nhiên: chạy được trong node.
// CÁCH DÙNG:
//   const ch = KC_DT_QUAN.gom(cauHinh, cauHinhTranDau);   // { quan, camHoa, congTrinh, nongDanChuan }
//   const Q = KC_DT_QUAN.tao(ch);
//   Q.chiSoLinh("bo_binh", { toc: "quy", cap: 2, thoiKy: "do_dong" })
//     -> { loai, bienThe, hp, mp, str, int, agi, def, uyLuc, chiSoDanh, cong, tam, tamToiThieu, tocDo, nhipDanh, tamNhin, choO, khauPhan,
//          phamViLan?, hoiMoiGiay?, tamHoi? }
//     tuỳ chọn: bienThe (kị: "trinh_sat" | "chien_dau"), toc ("nhan" | "quy" | "tien"), cap (1..3), thoiKy ("do_da".."de_quoc"),
//               trangBi { uyLuc: bậc, def: bậc }, chiHuy (phần cộng, vd 0.08; tự chặn ở quan.chiHuy.toiDa), doi (true = đang đói)
//   Q.heSoChiHuy(capTuong) -> phần cộng vòng chỉ huy
//   Q.heSoKhac(loaiDanh, loaiNhan) -> số (loaiNhan: mã quân | "cong_trinh" | "tuong_cong" | "quai" | "nong_dan"; không loại = 1)
//   Q.satThuong(benDanh {cong, loai}, benNhan {def, loai}) -> số nguyên (đơn vị nhận)
//   Q.satThuongCt(benDanh {cong, loai}, congTrinh {thu, loai: "tuong" | "cong" | khác}) -> số nguyên (công trình nhận, luật 0B)
//   Q.satThuongLan(xe {cong}) -> số nguyên (đạn lan xe bắn đá, mọi quân như nhau)
//   Q.giaLinh(loai, toc, bienThe) -> { tài nguyên: số }   Q.giaySinh(loai, toc, capNha, bienThe) -> giây   Q.giaNang(loai, capMoi)
//   Q.quanMau(ma, toc) -> [{ loai, bienThe, cap, chiSo }] (mỗi lính một phần tử)
// LÀM TRÒN (giống hệt SQL): tròn(x) = floor(x + 0.5); 1 chữ số = floor(x × 10 + 0.5) / 10. Phép nhân theo đúng thứ tự trong mã
//   (SQL viết cùng thứ tự, số thực 64 bit) nên hai bên ra cùng từng bit.
// BƯỚC: TC_D12C1 - NGÀY: 01/12/2026
// ================================================================
(function (goc) {
  "use strict";

  const r0 = x => Math.floor(x + 0.5);
  const r1 = x => Math.floor(x * 10 + 0.5) / 10;
  const so = (v, md) => (typeof v === "number" && isFinite(v) ? v : md);

  // Gom các khối cần từ 2 file cấu hình đã trộn
  function gom(cauHinh, cauHinhTranDau) {
    const ch = cauHinh || {}, td = cauHinhTranDau || {};
    const congTrinh = {};
    const loai = (ch.quan && ch.quan.loai) || {};
    Object.keys(loai).forEach(k => { const n = loai[k].nha; if (n && ch.congTrinh && ch.congTrinh[n]) congTrinh[n] = ch.congTrinh[n]; });
    return { quan: ch.quan || {}, camHoa: ch.camHoa || {}, congTrinh,
      nongDanChuan: (td.nongDan && td.nongDan.chiSo && td.nongDan.chiSo.nhan) || {} };
  }

  function tao(ch) {
    const Q = ch.quan || {};
    const LOAI = Q.loai || {};

    function heSo(bang, khoa) { return so(bang && bang[khoa], 1); }

    function chiSoLinh(loai, tc) {
      tc = tc || {};
      const L = LOAI[loai];
      if (!L) throw new Error("Không có loại quân: " + loai);
      const khong = L.khongNhan || [];
      const toc = tc.toc || "nhan", cap = tc.cap || 1, thoiKy = tc.thoiKy || "do_da";
      const T = khong.includes("toc") ? {} : ((Q.toc || {})[toc] || {});
      const C = khong.includes("cap") ? {} : ((Q.cap || [])[cap - 1] || {});
      const tk = khong.includes("thoiKy") ? 1 : so((Q.thoiKy || {})[thoiKy], 1);

      // Gốc (Đồ đá, cấp 1, Nhân)
      let bienThe = null;
      let g = { hp: L.hp, uyLuc: L.uyLuc, str: L.str, def: L.def, agi: L.agi, tocDo: L.tocDo, tamNhin: L.tamNhin };
      let tHp = heSo(T, "hp"), tUl = heSo(T, "uyLuc"), tDef = heSo(T, "def");
      if (L.bienThe) {
        bienThe = tc.bienThe || L.bienTheMacDinh || Object.keys(L.bienThe).sort()[0]; // như min() của SQL
        const B = L.bienThe[bienThe];
        if (!B) throw new Error("Không có biến thể: " + loai + "." + bienThe);
        if (B.heSoMauNongDan !== undefined) { // kị trinh sát: từ nông dân Nhân cấp 1 (không nhân tộc nông dân)
          const nd = ch.nongDanChuan || {};
          g.hp = so(nd.hp, 0) * so(B.heSoMauNongDan, 1);
          g.uyLuc = so(nd.uyLuc, 0) * so(B.heSoCongNongDan, 1);
        }
        ["hp", "uyLuc", "str", "def", "agi", "tocDo", "tamNhin"].forEach(k => { if (typeof B[k] === "number") g[k] = B[k]; });
        if (B.heSoToc && !khong.includes("toc")) { // hệ số tộc riêng cho hp, uyLuc, def
          const R = B.heSoToc[toc] || {};
          tHp = heSo(R, "hp"); tUl = heSo(R, "uyLuc"); tDef = heSo(R, "def");
        }
      }

      const tb = tc.trangBi || {}, moiBac = so((Q.trangBi || {}).moiBac, 0);
      const chiHuy = Math.min(so(tc.chiHuy, 0), so((Q.chiHuy || {}).toiDa, 0));
      const doi = tc.doi ? so((Q.doi || {}).heSoDoi, 1) : 1;

      const hp = so(g.hp, 0) * tHp * heSo(C, "hp") * tk;
      const uyLuc = so(g.uyLuc, 0) * tUl * heSo(C, "uyLuc") * tk * (1 + so(tb.uyLuc, 0) * moiBac) * (1 + chiHuy) * doi;
      const def = so(g.def, 0) * tDef * heSo(C, "def") * tk * (1 + so(tb.def, 0) * moiBac) * (1 + chiHuy) * doi;
      const agi = so(g.agi, 0) * heSo(T, "agi") * heSo(C, "agi");
      const chiSoDanh = L.chiSoDanh || "str";
      const diemDanh = chiSoDanh === "int" ? so(L.int, 0) : so(g.str, 0);
      const cong = uyLuc * (1 + diemDanh / 100);
      const tamCong = so(((T.tamCong) || {})[loai], 0);

      const kq = {
        loai, bienThe,
        hp: r0(hp), mp: so(L.mp, 0), str: so(g.str, 0), int: so(L.int, 0), agi: r0(agi), def: r0(def), uyLuc: r0(uyLuc), chiSoDanh,
        cong: r1(cong),
        tam: r1(so(L.tam, 0) + tamCong), tamToiThieu: r1(so(L.tamToiThieu, 0)),
        tocDo: r1(so(g.tocDo, 0) * heSo(T, "tocDo")), nhipDanh: so(L.nhipDanh, 0), tamNhin: r1(so(g.tamNhin, 0)),
        choO: so(L.choO, 0), khauPhan: so(L.khauPhan, 0)
      };
      if (L.phamViLan !== undefined) kq.phamViLan = L.phamViLan;
      if (L.hoiMoiGiay !== undefined) { kq.hoiMoiGiay = L.hoiMoiGiay; kq.tamHoi = L.tamHoi; }
      return kq;
    }

    function heSoChiHuy(capTuong) {
      const H = Q.chiHuy || {};
      return Math.min(so(H.goc, 0) + so(H.moiCap, 0) * so(capTuong, 0), so(H.toiDa, 0));
    }

    function heSoKhac(loaiDanh, loaiNhan) {
      const hang = (Q.khac || {})[loaiDanh];
      if (!hang || !loaiNhan) return 1;
      return so(hang[loaiNhan], 1);
    }

    const ST = () => Q.satThuong || {};

    function satThuong(benDanh, benNhan) {
      const k = heSoKhac(benDanh.loai, benNhan.loai);
      const x = so(benDanh.cong, 0) * k - so(ST().heSoThu, 0.5) * so(benNhan.def, 0);
      return r0(Math.max(so(ST().toiThieu, 1), x));
    }

    function satThuongCt(benDanh, congTrinh) {
      const cot = congTrinh.loai === "tuong" || congTrinh.loai === "cong" ? "tuong_cong" : "cong_trinh";
      const k = heSoKhac(benDanh.loai, cot);
      const x = so(benDanh.cong, 0) * k - so(congTrinh.thu, 0);
      return r0(Math.max(so(ST().toiThieu, 1), x));
    }

    function satThuongLan(xe) {
      return r0(Math.max(so(ST().toiThieu, 1), so(xe.cong, 0)));
    }

    function nguonGia(loai, bienThe) {
      const L = LOAI[loai];
      if (!L) throw new Error("Không có loại quân: " + loai);
      let gia = L.gia || {}, giay = L.giaySinh;
      if (L.bienThe) {
        const B = L.bienThe[bienThe || L.bienTheMacDinh] || {};
        if (B.gia) gia = B.gia;
        if (typeof B.giaySinh === "number") giay = B.giaySinh;
      }
      const khong = L.khongNhan || [];
      return { gia, giay, L, khongToc: khong.includes("toc") };
    }

    function giaLinh(loai, toc, bienThe) {
      const n = nguonGia(loai, bienThe);
      const t = n.khongToc ? 1 : heSo((Q.toc || {})[toc || "nhan"], "gia");
      const kq = {};
      Object.keys(n.gia).forEach(k => { kq[k] = r0(so(n.gia[k], 0) * t); });
      return kq;
    }

    function giaySinh(loai, toc, capNha, bienThe) {
      const n = nguonGia(loai, bienThe);
      const t = n.khongToc ? 1 : heSo((Q.toc || {})[toc || "nhan"], "gia");
      const nha = (ch.congTrinh || {})[n.L.nha] || {};
      const toc2 = so((nha.tocSinh || [])[(capNha || 1) - 1], 1);
      return r0(so(n.giay, 0) * t * toc2);
    }

    function giaNang(loai, capMoi) {
      if (!LOAI[loai]) throw new Error("Không có loại quân: " + loai);
      const N = (Q.nangCap || {})[String(capMoi)];
      return N ? JSON.parse(JSON.stringify(N)) : null;
    }

    function quanMau(ma, toc) {
      const M = (Q.mau || {})[ma];
      if (!M) throw new Error("Không có quân mẫu: " + ma);
      const kq = [];
      (M.doi || []).forEach(d => {
        for (let i = 0; i < (d.so || 0); i++) {
          const cs = chiSoLinh(d.loai, { bienThe: d.bienThe, toc, cap: d.cap || M.cap || 1, thoiKy: d.thoiKy || M.thoiKy });
          kq.push({ loai: d.loai, bienThe: cs.bienThe, cap: d.cap || M.cap || 1, chiSo: cs });
        }
      });
      return kq;
    }

    return { chiSoLinh, heSoChiHuy, heSoKhac, satThuong, satThuongCt, satThuongLan, giaLinh, giaySinh, giaNang, quanMau,
      dsLoai: () => Object.keys(LOAI), ch };
  }

  goc.KC_DT_QUAN = { gom, tao, r0, r1 };
  if (typeof module !== "undefined" && module.exports) module.exports = goc.KC_DT_QUAN;
})(typeof window !== "undefined" ? window : globalThis);
