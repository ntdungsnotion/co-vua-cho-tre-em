// ================================================================
// FILE: dt/dt_quan_danh_quai.js
// CHỨC NĂNG: LÕI THUẦN "ĐỘI LÍNH ĐÁNH MỘT QUÁI" ở Thung Lũng (TC_D12C4b; đặc tả repo_rieng dau_truong_tri_thuc/dac_ta_quan.md
//            6.2 Phòng vệ, 6.4 hết máu). Không đụng DOM / Three.js / đồng hồ: chạy được trong node (kiem_thu/quan_danh_quai_node.js).
//            Nhiều lính cùng đánh MỘT thanh máu quái theo NHỊP THỜI GIAN THỰC của chỉ số lính (dt_quan.js: công, tầm, nhịp đánh,
//            khắc với "quai"); mỗi đòn của lính trúng với xác suất xacSuatTrung (tương đương "trả lời đúng" của nông dân tự đánh,
//            Quản trị chỉnh). Quái đánh lại lính gần nhất trong tầm quaiTam, mỗi quaiNhipGiay giây, trúng với quaiXacSuatTrung.
//            Sát thương hai chiều: Q.satThuong (công × khắc − hệ số thủ × thủ, tối thiểu 1).
//            Đòn của lính trúng SAU một khoảng trễ (cận chiến: treCanChienGiay; cung: nhaTenGiay + khoảng cách / tenOMoiGiay =
//            lúc mũi tên chạm quái) nên máu quái giảm đúng lúc hình thấy trúng.
//            Lính hết máu: rời đội ngay (sự kiện "het"); hết lính = quái thắng; quái hết máu = lính thắng.
// HÀM KHAI RA (goc.KC_DT_QUAN_DANH_QUAI):
//   tao({ Q (KC_DT_QUAN.tao), quai: { hp, hpToiDa, def, uyLuc } (KC_DT_QUAI.taoQuai), ch (cauHinh.quan.danhQuai), rng, t (giây) })
//     -> { them({ id, loai, cs (Q.chiSoLinh), hp }), bo(id), co(id), so(), ds() -> [{ id, loai, hp, toiDa }],
//          capNhat(t, kc(id) -> khoảng cách tâm lính - tâm quái (ô)) -> [sự kiện],
//          trongTam(id, kc) -> bool, ganNhat(kc) -> id | null, hp() -> { quai, quaiToiDa }, ketThuc() -> null | { thang: "linh" | "quai" } }
//   Sự kiện: { kieu: "danh", id, trung, satThuong, tTrung, kc } (lính ra đòn: bắt đầu động tác / nhả tên)
//            { kieu: "trung", id, satThuong }                   (đòn của lính chạm quái: trừ máu quái)
//            { kieu: "quai", id, trung, satThuong, hp }        (quái đánh lính id)
//            { kieu: "het", id }                                (lính id hết máu, rời đội)
//            { kieu: "ket", thang: "linh" | "quai" }
//   chonBia(linh, dsQuai, ch) -> id quái lính rảnh nên đánh (Phòng vệ / Tiến đánh / Giữ chỗ) | null; quaXa(linh, ch) -> đuổi quá xa
//   TC_D12C4c (PHÉP GIÚP QUÂN): ch.heSoCong (công lính ×), ch.heSoQuai (quái đánh lính ×), ch.heSoMau (máu quái ×) = lính tự đánh yếu;
//     .phep(p, t) áp phép của Thủ lĩnh (tăng công / tăng thủ cả đội có hạn giờ, hồi máu, đòn vào quái; xem chú thích hàm) -> [{ id, hp }];
//     .bua(t) -> { cong?: { heSo, con }, thu?: { heSo, con } } phép đang có. Sự kiện "trung" có id "phep" = đòn phép chạm quái.
// BƯỚC: TC_D12C4b - NGÀY: 02/12/2026; TC_D12C4c 02/12/2026 (phép + hệ số lính yếu)
// ================================================================
(function (goc) {
  "use strict";
  const so = (v, md) => (typeof v === "number" && isFinite(v) ? v : md);

  function tao(o) {
    const Q = o.Q, ch = o.ch || {}, rng = o.rng || Math.random;
    const XS = so(ch.xacSuatTrung, 0.5), QXS = so(ch.quaiXacSuatTrung, 0.8), HS_CONG = Math.max(0, so(ch.heSoCong, 1));
    // TC_D12C4c: hiệu ứng phép đang có trên cả đội: { cong: { heSo, den }, thu: { heSo, den } } (den = giây hết)
    const bua = { cong: null, thu: null };
    const heSoBua = (k, t) => (bua[k] && t < bua[k].den ? bua[k].heSo : 1);
    let tNay = so(o.t, 0);
    const QTAM = so(ch.quaiTam, 1.3), QNHIP = Math.max(0.2, so(ch.quaiNhipGiay, 1.6)), BK = so(ch.banKinhQuai, 0.4);
    const TRE_CC = so(ch.treCanChienGiay, 0.35), NHA = so(ch.nhaTenGiay, 0.6), TEN_V = Math.max(1, so(ch.tenOMoiGiay, 10));
    // TC_D12C4c: máu quái khi đánh với lính × heSoMau (trận đủ dài để bé trả lời câu, phép kịp giúp)
    const HS_MAU = Math.max(0.1, so(ch.heSoMau, 1));
    const quai = { hp: so(o.quai.hp, so(o.quai.hpToiDa, 1)) * HS_MAU, toiDa: so(o.quai.hpToiDa, so(o.quai.hp, 1)) * HS_MAU, def: so(o.quai.def, 0),
      cong: so(o.quai.uyLuc, 0) * Math.max(0, so(ch.heSoQuai, 1)) }; // TC_D12C4c: quái đánh lính × heSoQuai (mặc định 1: lính chỉ yếu ở công, thủ + máu giữ nguyên)
    const linh = new Map(); // id -> { id, loai, cs, hp, toiDa, tiep }
    const cho = [];         // đòn đang bay / đang vung: { id, satThuong, tTrung }
    let tQuai = so(o.t, 0) + QNHIP * 0.5, ket = null;

    const laCung = l => so(l.cs.tamToiThieu, 0) > 0 || so(l.cs.tam, 0) >= 2.5; // bắn xa: có mũi tên bay
    const trongTam = (id, kc) => { const l = linh.get(id); return !!l && so(l.cs.nhipDanh, 0) > 0 && kc <= so(l.cs.tam, 1) + BK; };
    function them(l) {
      if (!l || linh.has(l.id) || ket) return false;
      const toiDa = so(l.cs.hp, 1);
      const hp = Math.max(0, Math.min(toiDa, so(l.hp, toiDa)));
      linh.set(l.id, { id: l.id, loai: l.loai, cs: l.cs, hp, vao: hp, toiDa, tiep: -Infinity }); // vao: máu lúc vào trận (hồi máu không vượt)
      return true;
    }
    function ganNhat(kc) {
      let tot = null, d0 = Infinity;
      for (const l of linh.values()) { const d = kc(l.id); if (d < d0) { d0 = d; tot = l.id; } }
      return tot;
    }
    function capNhat(t, kc) {
      const ra = [];
      tNay = t;
      if (ket) return ra;
      // 1. lính ra đòn (trong tầm, tới nhịp); công = công lính × heSoCong (lính tự đánh yếu, TC_D12C4c) × phép tăng công
      const hsCong = HS_CONG * heSoBua("cong", t), hsThu = heSoBua("thu", t);
      for (const l of linh.values()) {
        const d = kc(l.id);
        if (!trongTam(l.id, d)) continue;
        if (l.tiep === -Infinity) l.tiep = t + rng() * 0.4; // vừa vào tầm: lệch nhau một chút, không đồng loạt
        if (t < l.tiep) continue;
        l.tiep = t + so(l.cs.nhipDanh, 1.5);
        const trung = rng() < XS;
        const st = trung ? Q.satThuong({ cong: l.cs.cong * hsCong, loai: l.loai }, { def: quai.def, loai: "quai" }) : 0;
        const tTrung = t + (laCung(l) ? NHA + d / TEN_V : TRE_CC);
        cho.push({ id: l.id, satThuong: st, tTrung, trung });
        ra.push({ kieu: "danh", id: l.id, trung, satThuong: st, tTrung, kc: d, cung: laCung(l) });
      }
      // 2. đòn chạm quái (kể cả của lính vừa hết máu: mũi tên đã bay)
      for (let i = cho.length - 1; i >= 0; i--) {
        const c = cho[i]; if (c.tTrung > t) continue;
        cho.splice(i, 1);
        if (c.satThuong > 0) quai.hp = Math.max(0, Math.round((quai.hp - c.satThuong) * 10) / 10); // làm tròn 0,1: phép / tăng thủ có số lẻ
        ra.push({ kieu: "trung", id: c.id, satThuong: c.satThuong, trung: c.trung });
        if (quai.hp <= 0) { ket = { thang: "linh" }; ra.push({ kieu: "ket", thang: "linh" }); return ra; }
      }
      // 3. quái đánh lính gần nhất trong tầm
      if (t >= tQuai) {
        const id = ganNhat(kc);
        if (id != null && kc(id) <= QTAM + BK) {
          tQuai = t + QNHIP;
          const l = linh.get(id), trung = rng() < QXS;
          const st0 = trung ? Q.satThuong({ cong: quai.cong, loai: "quai" }, { def: so(l.cs.def, 0), loai: l.loai }) : 0;
          const st = st0 > 0 && hsThu !== 1 ? Math.max(1, Math.round(st0 * hsThu * 10) / 10) : st0; // phép tăng thủ: quái đánh nhẹ đi
          l.hp = Math.max(0, Math.round((l.hp - st) * 10) / 10);
          ra.push({ kieu: "quai", id, trung, satThuong: st, hp: l.hp });
          if (l.hp <= 0) {
            linh.delete(id);
            for (let i = cho.length - 1; i >= 0; i--) if (cho[i].id === id && !laCungId(id)) cho.splice(i, 1); // nhát rìu chưa tới thì thôi
            ra.push({ kieu: "het", id });
          }
        }
      }
      if (!linh.size && !cho.length) { ket = { thang: "quai" }; ra.push({ kieu: "ket", thang: "quai" }); }
      return ra;
    }
    // TC_D12C4c: PHÉP của Thủ lĩnh rơi vào trận (bé trả lời đúng). p = hiệu ứng của kỹ năng (dt_phep.js hieuUng):
    //   { kieu: "tang_cong", heSo, giay }  công cả đội × heSo trong giay giây (tung lại: lấy hệ số lớn hơn, gia hạn)
    //   { kieu: "tang_thu", heSo, giay }   sát thương quái gây cho lính × heSo (< 1) trong giay giây
    //   { kieu: "hoi_mau", tiLe }          mỗi lính còn sống hồi tiLe × máu tối đa, KHÔNG quá máu lúc vào trận (máy chủ chỉ nhận máu
    //                                      giảm: phép hồi lại máu mất trong trận này; thầy hồi máu C6 mới chữa vết cũ)
    //   { kieu: "sat_thuong", tiLe, treGiay } trừ tiLe × máu tối đa của quái, chạm sau treGiay (hình phép bay tới)
    // -> [{ id, hp }] lính được hồi máu (hoi_mau) | [] ; trận đã xong thì không gì.
    function phep(p, t) {
      if (ket || !p) return [];
      t = so(t, tNay);
      if (p.kieu === "tang_cong" || p.kieu === "tang_thu") {
        const k = p.kieu === "tang_cong" ? "cong" : "thu", hs = so(p.heSo, 1), den = t + Math.max(0, so(p.giay, 0));
        const cu = bua[k] && t < bua[k].den ? bua[k] : null;
        bua[k] = { heSo: cu ? (k === "cong" ? Math.max(cu.heSo, hs) : Math.min(cu.heSo, hs)) : hs, den: cu ? Math.max(cu.den, den) : den };
        return [];
      }
      if (p.kieu === "hoi_mau") {
        const ra = [];
        for (const l of linh.values()) { const hp = Math.min(l.vao, Math.round((l.hp + l.toiDa * Math.max(0, so(p.tiLe, 0))) * 10) / 10); if (hp !== l.hp) { l.hp = hp; ra.push({ id: l.id, hp }); } }
        return ra;
      }
      if (p.kieu === "sat_thuong") {
        const st = Math.max(1, Math.round(quai.toiDa * Math.max(0, so(p.tiLe, 0)) * 10) / 10);
        cho.push({ id: "phep", satThuong: st, tTrung: t + Math.max(0, so(p.treGiay, 0)), trung: true });
      }
      return [];
    }
    const buaCon = t => { t = so(t, tNay); const r = {}; for (const k of ["cong", "thu"]) if (bua[k] && t < bua[k].den) r[k] = { heSo: bua[k].heSo, con: bua[k].den - t }; return r; };

    const loaiCu = new Map(); // id -> có phải cung (giữ sau khi lính rời đội)
    function laCungId(id) { return loaiCu.get(id) === true; }
    const them0 = them;
    function themGhi(l) { const ok = them0(l); if (ok) loaiCu.set(l.id, laCung(linh.get(l.id))); return ok; }

    return {
      them: themGhi,
      bo: id => linh.delete(id),
      co: id => linh.has(id),
      so: () => linh.size,
      ds: () => [...linh.values()].map(l => ({ id: l.id, loai: l.loai, hp: l.hp, toiDa: l.toiDa })),
      mau: id => { const l = linh.get(id); return l ? l.hp : null; },
      capNhat, trongTam, ganNhat, phep, bua: buaCon,
      hp: () => ({ quai: quai.hp, quaiToiDa: quai.toiDa }),
      ketThuc: () => ket
    };
  }

  // THÁI ĐỘ TỰ ĐỘNG (đặc tả quân 6.2): lính rảnh chọn quái để đánh.
  //   linh = { x, z, kieu (lenhKieu: "di" | "giu" | "ve" | "theo" | "gac" | "tien_danh" | null), tamNhin, tam, goc: { x, z } (chỗ đứng
  //            trước khi đuổi) }
  //   dsQuai = [{ id, x, z, hung, tanCongMinh (đang lao / đánh người của bé), banGiu (bé khác đang giữ) }]
  //   ch = { duoiToiDa (quan.duoiToiDa), banKinhQuai }
  // Phòng vệ (mặc định ở Thung Lũng): chỉ quái hung dữ hoặc quái đang tấn công người của bé; "tien_danh": mọi quái.
  // Quái trong tầm nhìn lính VÀ cách chỗ đứng gốc không quá duoiToiDa ô; "giu": chỉ quái đã trong tầm đánh (không bước đi).
  // Không đánh quái bé khác đang giữ (luật Thung Lũng giữ nguyên). -> id quái gần nhất | null
  function chonBia(linh, dsQuai, ch) {
    ch = ch || {};
    const DUOI = so(ch.duoiToiDa, 6), BK = so(ch.banKinhQuai, 0.4), g = linh.goc || linh;
    let tot = null, d0 = Infinity;
    for (const q of dsQuai || []) {
      if (q.banGiu) continue;
      if (linh.kieu !== "tien_danh" && !q.hung && !q.tanCongMinh) continue;
      const d = Math.hypot(q.x - linh.x, q.z - linh.z);
      if (linh.kieu === "giu" ? d > so(linh.tam, 1) + BK : d > so(linh.tamNhin, 4)) continue;
      if (Math.hypot(q.x - g.x, q.z - g.z) > DUOI) continue;
      if (d < d0) { d0 = d; tot = q.id; }
    }
    return tot;
  }
  // Lính đang đuổi đã xa chỗ đứng gốc quá duoiToiDa ô -> thôi, quay về
  const quaXa = (linh, ch) => Math.hypot(linh.x - (linh.goc || linh).x, linh.z - (linh.goc || linh).z) > so((ch || {}).duoiToiDa, 6) + 0.5;

  const API = { tao, chonBia, quaXa };
  goc.KC_DT_QUAN_DANH_QUAI = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
// 02/12/2026 - BƯỚC: TC_D12C4b (tạo file); TC_D12C4c (phép, hệ số lính yếu; 23:1x: quái đánh lính × 1; 23:3x: lính yếu = đánh hụt nhiều, máu quái × 1)
