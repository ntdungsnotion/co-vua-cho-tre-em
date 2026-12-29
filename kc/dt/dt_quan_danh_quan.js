// ================================================================
// FILE: dt/dt_quan_danh_quan.js
// CHỨC NĂNG: LÕI THUẦN "QUÂN ĐÁNH QUÂN" ở Thung Lũng (TC_D12C4d1; luật repo_rieng dau_truong_tri_thuc/LUAT_DAU_TRUONG.md luật 1,
//            dac_ta_quan.md 6.2). Lính / nông dân / Thủ lĩnh của HAI bé (bên "a" = bên tấn công, bên "b" = bên bị đánh) đánh nhau
//            theo nhịp thời gian thực. Trận TẤT ĐỊNH: cùng bản ghi trận (máy chủ giữ) -> cùng kết quả trên mọi máy và trên máy chủ
//            (hàm SQL kc_dt_tq_tinh chép đúng từng bước của file này; bài repo_rieng kiem_thu/quan_danh_quan_pg.js so 2 bên).
//            Không đụng DOM / Three.js / đồng hồ; không phụ thuộc vị trí trên bản đồ (hình chỉ để xem).
//   Bản ghi trận (máy chủ trả, kc_dt_tq_xem):
//     { id, batDau (ms giờ máy chủ), hat (số nguyên > 0), vang: { a: bool, b: bool } (máy chủ quyết lúc mở trận),
//       tv: [{ id, ben: "a" | "b", chu, loai, hp, toiDa, cong, def, nhip (ms), xa (1 = bắn xa), vao (ms), roi (ms | null) }],
//       sk: [{ t (ms), ben, kieu: "tang_cong" | "tang_thu" | "hoi_mau" | "sat_thuong", heSo, giay, tiLe }] }  (phép của bé trả lời đúng)
//   Luật mỗi nhịp T = ch.nhipMs (100 ms), từ batDau:
//     1. phép có t <= nhịp này (theo thứ tự): tăng công / tăng thủ cả bên có hạn giờ (tung lại: hệ số mạnh hơn, gia hạn); hồi máu
//        (không quá máu lúc vào trận); đòn phép vào lính địch đang nhiều máu nhất (tiLe × máu tối đa của nó).
//     2. mỗi người còn sống, đã vào, chưa rời (thứ tự id tăng), nhịp > 0: tới lượt (lần đầu = vao + rng × 400 ms) thì đánh MỘT địch:
//        địch cận chiến (xa = 0) id nhỏ nhất trước (bộ binh che cung), không còn thì địch id nhỏ nhất. Trúng với xác suất
//        ch.xacSuatTrung (bên có bé đang chơi; không trả lời câu thì rất yếu) hoặc ch.vangMat.xacSuatTrung (bên VẮNG MẶT: ngang
//        đội có bé trả lời đúng ~70 %, người dùng 02/12/2026). Sát thương = max(toiThieu, làm tròn(công × khắc × bùa công − heSoThu
//        × thủ)); bên nhận có bùa thủ thì × hệ số (tối thiểu 1). Máu số nguyên.
//     3. kết: sau lúc vào muộn nhất, một bên không còn ai -> bên kia thắng; cả hai -> hoà; quá ch.toiDaGiay -> hoà.
//   rng = xorshift32 (chỉ dịch bit + XOR: SQL chép đúng).
// HÀM KHAI RA (goc.KC_DT_QUAN_DANH_QUAN):
//   tao(tran, ch) -> { chayToi(tMs) -> [sự kiện { t, kieu: "danh", tu, den, trung, st } | { t, kieu: "phep", ben, ... } | { t, kieu: "het", id }
//                      | { t, kieu: "ket", thang }], hp(id), song(id), ds() -> [{ id, ben, hp, toiDa, song }], ket(), t() }
//   tinh(tran, ch, tMs) -> { hp: { id: máu }, ket: null | { thang, t } } (chạy một mạch; máy chủ giả + bài thử)
//   ch = cauHinh.quan.danhQuan + { khac: cauHinh.quan.khac, heSoThu, toiThieu (cauHinh.quan.satThuong) } (xem chuanCh)
//   TC_D12C4d2 (03/12/2026): CÔNG TRÌNH là một thành viên tv { ct: 1, lct: loại công trình, loai: "cong_trinh" | "tuong_cong" (cột khắc),
//     hp = máu còn, toiDa = số câu × máu mỗi câu, mc = máu mỗi câu, def = thủ công trình, xa = 1; trụ có cong + nhip, công trình thường nhip 0 }.
//     Đòn vào công trình: max(toiThieu, làm tròn(công × khắc × bùa công − thủ)) (trừ trọn thủ). Phép đòn nhắm người trước; chỉ còn
//     công trình thì mất làm tròn(tiLe × mc). tran.ct = id công trình BÉ RA LỆNH đánh: chọn địch = cận chiến id nhỏ nhất -> công trình
//     đó -> id nhỏ nhất (lính không quay sang trụ bên cạnh trước).
// BƯỚC: TC_D12C4d1 - NGÀY: 03/12/2026 · sửa TC_D12C4d2 03/12/2026 · sửa TC_D12C5e2 29/12/2026 16:19 (cắm bộ phép tất định Cố vấn Thung Lũng qua tran.coVan)
// ================================================================
(function (goc) {
  "use strict";
  const so = (v, md) => (typeof v === "number" && isFinite(v) ? v : md);
  const lam = x => Math.floor(x + 0.5); // làm tròn nửa lên (SQL: floor(x + 0.5), không dùng round)

  // gộp số cân bằng từ cauHinh.quan (máy bé, máy chủ giả)
  function chuanCh(quan) {
    quan = quan || {};
    const d = quan.danhQuan || {}, st = quan.satThuong || {}, dc = quan.danhCt || {};
    return {
      nhipMs: Math.max(20, Math.floor(so(d.nhipMs, 100))), toiDaGiay: so(d.toiDaGiay, 300),
      xacSuatTrung: so(d.xacSuatTrung, 0.07), vangMat: { xacSuatTrung: so((d.vangMat || {}).xacSuatTrung, 0.4) },
      khac: quan.khac || {}, heSoThu: so(st.heSoThu, 0.5), toiThieu: so(st.toiThieu, 1),
      // TC_D12C4d2 (người dùng 03/12/2026): đánh CÔNG TRÌNH: không đánh trượt (xacSuatTrung), công lính × heSoCong (mọi công trình khắc lính),
      // trừ loại trong khongGiam (xe công thành: đã tăng ở bảng khắc)
      ct: { heSoCong: so(dc.heSoCong, 1), xacSuatTrung: typeof dc.xacSuatTrung === "number" ? dc.xacSuatTrung : null,
        khongGiam: Array.isArray(dc.khongGiam) ? dc.khongGiam : ["xe_pha_cua", "xe_ban_da"] }
    };
  }

  function tao(tran, ch) {
    const T = ch.nhipMs, B0 = Math.floor(so(tran.batDau, 0)), HET = B0 + Math.floor(ch.toiDaGiay * 1000);
    let s = (Math.floor(so(tran.hat, 1)) >>> 0) || 1;
    const rng = () => { s ^= (s << 13) >>> 0; s >>>= 0; s ^= s >>> 17; s ^= (s << 5) >>> 0; s >>>= 0; return s / 4294967296; };
    const tv = (tran.tv || []).map(u => ({ id: u.id, ben: u.ben, chu: u.chu, loai: u.loai, hp: Math.max(0, Math.floor(so(u.hp, 1))),
      vaoHp: Math.max(0, Math.floor(so(u.hp, 1))), toiDa: Math.max(1, Math.floor(so(u.toiDa, so(u.hp, 1)))), cong: so(u.cong, 0), def: so(u.def, 0),
      nhip: Math.max(0, Math.floor(so(u.nhip, 0))), xa: u.xa ? 1 : 0, vao: Math.floor(so(u.vao, B0)), roi: u.roi == null ? null : Math.floor(u.roi), tiep: null,
      ct: u.ct ? 1 : 0, lct: u.lct, mc: Math.max(1, Math.floor(so(u.mc, 1))), tl: typeof u.tl === "number" ? u.tl : null }))
      .sort((a, b) => a.id - b.id);
    const sk = (tran.sk || []).map((e, i) => Object.assign({ i }, e, { t: Math.floor(so(e.t, B0)) })).sort((a, b) => a.t - b.t || a.i - b.i);
    const vaoCuoi = tv.reduce((m, u) => Math.max(m, u.vao), B0);
    const bua = { a: { cong: null, thu: null }, b: { cong: null, thu: null } };
    const hsBua = (ben, k, t) => { const b = bua[ben] && bua[ben][k]; return b && t < b.den ? b.heSo : 1; };
    const xs = ben => ((tran.vang || {})[ben] ? ch.vangMat.xacSuatTrung : ch.xacSuatTrung);
    const khac = (a, b) => { const h = ch.khac[a]; return h && typeof h[b] === "number" ? h[b] : 1; };
    const song = (u, t) => u.hp > 0 && u.vao <= t && (u.roi == null || t < u.roi);
    let tNay = B0 - T, iSk = 0, ket = null;

    // TC_D12C5e2: bo phep tat dinh cua Co van Thung Lung (goi truc tiep KC_DT_CO_VAN.taoBoPhepThungLung; fallback noi tuyen neu chay rieng)
    function taoBoPhepDuPhong(hat, ben, hoSo) {
      if (!hoSo || !(so(hoSo.cap, 0) >= 1)) return null;
      const mask = ben === "a" ? 1597334677 : 2654435761;
      let sc = ((Math.floor(so(hat, 1)) ^ mask) >>> 0) || 1;
      const rcv = () => { sc ^= (sc << 13) >>> 0; sc >>>= 0; sc ^= sc >>> 17; sc ^= (sc << 5) >>> 0; sc >>>= 0; return sc / 4294967296; };
      const nghiTu = so(hoSo.nghiTu, 5), nghiDen = Math.max(nghiTu, so(hoSo.nghiDen, 8));
      const hoiMs = Math.max(0, Math.floor(so(hoSo.hoiMs, 3000)));
      const xsCv = so(hoSo.xs, 0.4), hsOff = Math.max(0, Math.min(1, so(hoSo.hsOff, 0.5))), hsHu = Math.max(0, Math.min(1, so(hoSo.hsHu, 0.8)));
      const p = hoSo.phep || {};
      const tcHs = so(p.tang_cong && p.tang_cong.heSo, 1.35), tcGiay = so(p.tang_cong && p.tang_cong.giay, 7);
      const ttHs = so(p.tang_thu && p.tang_thu.heSo, 0.72), ttGiay = so(p.tang_thu && p.tang_thu.giay, 7);
      const hmTiLe = so(p.hoi_mau && p.hoi_mau.tiLe, 0.22), stTiLe = so(p.sat_thuong && p.sat_thuong.tiLe, 0.22);
      let tiep = B0 + Math.floor((nghiTu + rcv() * (nghiDen - nghiTu)) * 1000);
      const P4 = ["tang_cong", "tang_thu", "hoi_mau", "sat_thuong"], P3 = ["tang_cong", "tang_thu", "sat_thuong"];
      return {
        buoc(tMs, coQuanSong, coBiThuong, coMatHienTai) {
          if (!coQuanSong || tMs < tiep) return null;
          tiep = tMs + hoiMs + Math.floor((nghiTu + rcv() * (nghiDen - nghiTu)) * 1000);
          if (!(rcv() < xsCv)) return null;
          const rc = rcv(), kieu = coBiThuong ? P4[Math.min(3, Math.floor(rc * 4))] : P3[Math.min(2, Math.floor(rc * 3))];
          const coMat = !!(hoSo.coMat || coMatHienTai), hs = hsOff * (coMat ? 1 : hsHu);
          let heSo = 1, giay = 0, tiLe = 0;
          if (kieu === "tang_cong") { heSo = 1 + Math.max(0, tcHs - 1) * hs; giay = tcGiay; }
          else if (kieu === "tang_thu") { heSo = Math.max(0.3, 1 - Math.max(0, 1 - ttHs) * hs); giay = ttGiay; }
          else if (kieu === "hoi_mau") { tiLe = Math.max(0.01, hmTiLe * hs); }
          else { tiLe = Math.max(0.01, stTiLe * hs); }
          return { t: tMs, ben, kieu, heSo, giay, tiLe, nguoi: coMat ? "thu_linh" : "hu_anh", cv: Math.floor(so(hoSo.cap, 1)) };
        }
      };
    }
    const CV_MOD = goc.KC_DT_CO_VAN;
    const boCoVan = [];
    if (tran.coVan && typeof tran.coVan === "object") {
      for (const b of ["a", "b"]) {
        const hs = tran.coVan[b];
        if (!hs || !(so(hs.cap, 0) >= 1)) continue;
        const bo = CV_MOD && typeof CV_MOD.taoBoPhepThungLung === "function"
          ? CV_MOD.taoBoPhepThungLung(tran.hat, b, hs, B0)
          : taoBoPhepDuPhong(tran.hat, b, hs);
        if (bo) boCoVan.push({ ben: b, bo });
      }
    }

    // TC_D12C4d2: trận đánh công trình: bên a đánh CÔNG TRÌNH BÉ RA LỆNH (tran.ct) ngay sau người cận chiến che trước
    const chinh = tran.ct != null ? tv.find(u => u.id === -tran.ct && u.ct) || null : null;
    function chonDich(ben, t) {
      let can = null, bat = null;
      for (const u of tv) {
        if (u.ben === ben || !song(u, t)) continue;
        if (!u.xa && !can) can = u;
        if (!bat) bat = u;
      }
      return can || (chinh && chinh.ben !== ben && song(chinh, t) ? chinh : null) || bat;
    }
    function apPhep(e, t, ra) {
      const ben = e.ben === "b" ? "b" : "a";
      if (e.kieu === "tang_cong" || e.kieu === "tang_thu") {
        const k = e.kieu === "tang_cong" ? "cong" : "thu", hs = so(e.heSo, 1), den = t + Math.floor(Math.max(0, so(e.giay, 0)) * 1000);
        const cu = bua[ben][k] && t < bua[ben][k].den ? bua[ben][k] : null;
        bua[ben][k] = { heSo: cu ? (k === "cong" ? Math.max(cu.heSo, hs) : Math.min(cu.heSo, hs)) : hs, den: cu ? Math.max(cu.den, den) : den };
      } else if (e.kieu === "hoi_mau") {
        for (const u of tv) if (u.ben === ben && song(u, t)) u.hp = Math.min(u.vaoHp, u.hp + lam(u.toiDa * Math.max(0, so(e.tiLe, 0))));
      } else if (e.kieu === "dap_ct") {
        // TC_D12C4d2: bé trả lời đúng câu phòng thủ -> Thủ lĩnh / hư ảnh đánh THẲNG công trình (st máy chủ tính: × đòn Thủ lĩnh)
        let d = chinh && chinh.ben !== ben && song(chinh, t) ? chinh : null;
        if (!d) for (const u of tv) if (u.ct && u.ben !== ben && song(u, t)) { d = u; break; }
        if (d) { d.hp = Math.max(0, d.hp - Math.max(1, lam(so(e.st, 0)))); if (d.hp <= 0) ra.push({ t, kieu: "het", id: d.id }); }
      } else if (e.kieu === "sat_thuong") {
        // TC_D12C4d2: nhắm NGƯỜI trước (máu nhiều nhất); chỉ còn công trình thì công trình mất tiLe × máu MỘT câu (mc)
        let d = null;
        for (const u of tv) if (u.ben !== ben && song(u, t) && (!d || (d.ct && !u.ct) || (d.ct === u.ct && u.hp > d.hp))) d = u;
        if (d) {
          d.hp = Math.max(0, d.hp - Math.max(1, lam((d.ct ? d.mc : d.toiDa) * Math.max(0, so(e.tiLe, 0)))));
          if (d.hp <= 0) ra.push({ t, kieu: "het", id: d.id });
        }
      }
      ra.push(Object.assign({}, e, { t, kieu: "phep", loai: e.kieu }));
    }
    function buoc(t, ra) {
      while (iSk < sk.length && sk[iSk].t <= t) apPhep(sk[iSk++], t, ra);
      // TC_D12C5e2: phep ho tro tat dinh cua Co van Thung Lung (khong ghi So Ghi Nho)
      for (const item of boCoVan) {
        let coSong = false, coThuong = false, coTl = false;
        for (const u of tv) {
          if (u.ben !== item.ben || !song(u, t)) continue;
          coSong = true;
          if (!u.ct && u.hp < u.vaoHp) coThuong = true;
          if (u.loai === "thu_linh") coTl = true;
        }
        const ep = item.bo.buoc(t, coSong, coThuong, coTl);
        if (ep) apPhep(ep, t, ra);
      }
      for (const u of tv) {
        if (!song(u, t) || u.nhip <= 0) continue;
        if (u.tiep == null) u.tiep = Math.max(u.vao, B0) + Math.floor(rng() * 400);
        if (t < u.tiep) continue;
        const d = chonDich(u.ben, t);
        if (!d) continue;
        u.tiep = t + u.nhip;
        // TC_D12C4d2: trụ bắn theo tỉ lệ đúng của trụ (tl); đánh công trình không trượt (ch.ct.xacSuatTrung, null = như đánh người)
        const pTrung = u.ct && u.tl != null ? u.tl : d.ct && ch.ct && ch.ct.xacSuatTrung != null ? ch.ct.xacSuatTrung : xs(u.ben);
        const trung = rng() < pTrung;
        let st = 0;
        if (trung) {
          // công trình nhận công × heSoCong − TRỌN thủ (dac_ta_quan.md 3.8); đơn vị nhận công − heSoThu × thủ
          const hc = d.ct && ch.ct && ch.ct.khongGiam.indexOf(u.loai) < 0 ? ch.ct.heSoCong : 1;
          st = Math.max(ch.toiThieu, lam(u.cong * khac(u.loai, d.loai) * hc * hsBua(u.ben, "cong", t) - (d.ct ? 1 : ch.heSoThu) * d.def));
          const ht = hsBua(d.ben, "thu", t);
          if (ht !== 1) st = Math.max(1, lam(st * ht));
          d.hp = Math.max(0, d.hp - st);
        }
        ra.push({ t, kieu: "danh", tu: u.id, den: d.id, trung, st });
        if (trung && d.hp <= 0) ra.push({ t, kieu: "het", id: d.id });
      }
      if (t >= vaoCuoi) {
        let a = 0, b = 0;
        for (const u of tv) if (song(u, t)) { if (u.ben === "a") a++; else b++; }
        if (!a || !b) ket = { thang: !a && !b ? "hoa" : a ? "a" : "b", t };
      }
      if (!ket && t >= HET) ket = { thang: "hoa", t };
      if (ket) ra.push({ t, kieu: "ket", thang: ket.thang });
    }
    function chayToi(tDen) {
      const ra = [];
      while (!ket && tNay + T <= tDen) { tNay += T; buoc(tNay, ra); }
      return ra;
    }
    const tim = id => tv.find(u => u.id === id);
    return {
      chayToi,
      hp: id => { const u = tim(id); return u ? u.hp : null; },
      song: id => { const u = tim(id); return !!u && song(u, tNay); },
      ds: () => tv.map(u => ({ id: u.id, ben: u.ben, chu: u.chu, loai: u.loai, hp: u.hp, toiDa: u.toiDa, song: song(u, tNay), roi: u.roi, ct: u.ct, lct: u.lct })),
      bua: ben => { const r = {}; for (const k of ["cong", "thu"]) { const b = bua[ben] && bua[ben][k]; if (b && tNay < b.den) r[k] = { heSo: b.heSo, con: (b.den - tNay) / 1000 }; } return r; },
      ket: () => ket, t: () => tNay
    };
  }

  function tinh(tran, ch, tMs) {
    const td = tao(tran, ch);
    td.chayToi(tMs);
    const hp = {};
    for (const u of td.ds()) hp[u.id] = u.hp;
    return { hp, ket: td.ket() };
  }

  const API = { tao, tinh, chuanCh };
  goc.KC_DT_QUAN_DANH_QUAN = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
// 03/12/2026 - BƯỚC: TC_D12C4d1 (tạo file)
// 03/12/2026 - BƯỚC: TC_D12C4d2 (công trình là thành viên trận: trừ trọn thủ, phép đòn nhắm người trước)
// 29/12/2026 16:19 - BƯỚC: TC_D12C5e2 (tích hợp bộ phép tất định Cố vấn Thung Lũng qua tran.coVan)
