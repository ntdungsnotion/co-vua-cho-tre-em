// ================================================================
// FILE: dt/dt_quan_mo_phong.js
// CHỨC NĂNG: MÔ PHỎNG CÂN BẰNG QUÂN ĐƠN GIẢN (TC_D12C1; dac_ta_quan.md mục 10.3). KHÔNG phải trận thật (trận thật: TC_D12C5a):
//            hai đội đứng trên bãi phẳng 2 chiều, mỗi lính tự nhắm địch gần nhất, đi tới tầm rồi đánh theo nhịp; cung giữ
//            tầm tối thiểu (lùi khi địch quá sát). Không tường, không cổng, không câu hỏi, không phép.
//            Chỉ số + sát thương lấy từ lõi duy nhất dt_quan.js (không có số cân bằng nào ở đây).
//            Dùng ở: Quản trị › 🪖 Quân (▶ Xem thử 200 trận) và repo_rieng kiem_thu/quan_can_bang_node.js (≥ 2.000 trận / cặp).
//            Ngẫu nhiên có hạt giống (cùng hạt = cùng kết quả): lệch vị trí đứng + nhịp đòn đầu. Không đọc DOM / đồng hồ.
// HÀM KHAI RA (goc.KC_DT_QUAN_MO_PHONG):
//   doi(ds, tc) -> đội { ds: [{ loai, bienThe, so }], toc, cap, thoiKy }      ds dạng [["bo_binh", 5], ["ki_binh:chien_dau", 2]]
//   theoNganSach(Q, loai, nganSach, tc) -> đội một loại, số lính tối đa trong ngân sách (giá = tổng mọi tài nguyên)
//   theoChoO(Q, loai, cho, tc) -> đội một loại, số lính tối đa trong số chỗ ở
//   tuMau(Q, ma, toc) -> đội từ quân mẫu quan.mau
//   tran(Q, A, B, tuyChon) -> { thang: "A" | "B" | "hoa", giay, conA, conB, giaMatA, giaMatB, giaA, giaB }
//   nhieuTran(Q, A, B, soTran, tuyChon) -> { soTran, A, B, hoa (tỉ lệ thắng 0-1), giayTb, matA, matB (phần giá mất), giaA, giaB }
//   tuyChon: { hat (số), khoangCach (ô, 10), giayToiDa (300), xepHang (true: cung đứng sau bộ binh), nhip (giây mỗi bước, 0.1) }
// BƯỚC: TC_D12C1 - NGÀY: 01/12/2026
// ================================================================
(function (goc) {
  "use strict";

  function ngauNhien(h) { // Mulberry32
    return () => { h |= 0; h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  function tachMa(ma) { const p = String(ma).split(":"); return { loai: p[0], bienThe: p[1] }; }

  function doi(ds, tc) {
    tc = tc || {};
    return { toc: tc.toc || "nhan", cap: tc.cap || 1, thoiKy: tc.thoiKy || "do_da",
      ds: ds.map(d => Array.isArray(d) ? Object.assign(tachMa(d[0]), { so: d[1] }) : d) };
  }

  function giaMot(Q, loai, bienThe, toc) {
    const g = Q.giaLinh(loai, toc, bienThe);
    return Object.keys(g).reduce((s, k) => s + g[k], 0);
  }

  function theoNganSach(Q, ma, nganSach, tc) {
    const m = tachMa(ma), toc = (tc && tc.toc) || "nhan";
    return doi([[ma, Math.max(1, Math.floor(nganSach / giaMot(Q, m.loai, m.bienThe, toc)))]], tc);
  }

  function theoChoO(Q, ma, cho, tc) {
    const m = tachMa(ma), cs = Q.chiSoLinh(m.loai, { bienThe: m.bienThe });
    return doi([[ma, Math.max(1, Math.floor(cho / Math.max(1, cs.choO)))]], tc);
  }

  function tuMau(Q, ma, toc) {
    const M = (Q.ch.quan.mau || {})[ma];
    if (!M) throw new Error("Không có quân mẫu: " + ma);
    return { toc: toc || "nhan", cap: M.cap || 1, thoiKy: M.thoiKy || "do_da", ds: M.doi.map(d => Object.assign({}, d)) };
  }

  // Dựng lính của một đội: hàng trước = cận chiến, cung lùi sau hangCung ô (xepHang) hoặc lẫn trong hàng
  function dungDoi(Q, D, ben, tuyChon, r) {
    const dh = (Q.ch.quan.doiHinh || {}), cach = dh.cach || 1, hangCung = tuyChon.xepHang === false ? 0 : (dh.hangCung || 2);
    const huong = ben === "A" ? 1 : -1, goc0 = ben === "A" ? 0 : tuyChon.khoangCach;
    const linh = [];
    D.ds.forEach(d => {
      const cap = d.cap || D.cap;
      const cs = Q.chiSoLinh(d.loai, { bienThe: d.bienThe, toc: D.toc, cap, thoiKy: D.thoiKy });
      for (let i = 0; i < d.so; i++) linh.push({ ben, cs, loai: d.loai, hp: cs.hp, gia: giaMot(Q, d.loai, d.bienThe, D.toc), xa: cs.tamToiThieu > 0 || cs.tam >= 2 });
    });
    const truoc = linh.filter(l => !l.xa || hangCung === 0), sau = linh.filter(l => l.xa && hangCung > 0);
    [truoc, sau].forEach((hang, h) => {
      const moiCot = Math.max(5, Math.ceil(Math.sqrt(hang.length * 2)));
      hang.forEach((l, i) => {
        const cot = i % moiCot, dong = Math.floor(i / moiCot);
        l.x = goc0 - huong * ((h ? hangCung : 0) + dong * cach) + (r() - 0.5) * 0.2;
        l.y = (cot - (Math.min(moiCot, hang.length) - 1) / 2) * cach + (r() - 0.5) * 0.2;
        l.cho = r() * l.cs.nhipDanh; // nhịp đòn đầu lệch nhau
      });
    });
    return linh;
  }

  function tran(Q, A, B, tuyChon) {
    const tc = Object.assign({ hat: 1, khoangCach: 10, giayToiDa: 300, xepHang: true, nhip: 0.1 }, tuyChon || {});
    const r = ngauNhien(tc.hat);
    const ds = dungDoi(Q, A, "A", tc, r).concat(dungDoi(Q, B, "B", tc, r));
    const giaA = ds.filter(l => l.ben === "A").reduce((s, l) => s + l.gia, 0), giaB = ds.filter(l => l.ben === "B").reduce((s, l) => s + l.gia, 0);
    const dt = tc.nhip, buocToiDa = Math.round(tc.giayToiDa / dt);
    let buoc = 0;
    const con = b => ds.some(l => l.hp > 0 && l.ben === b);
    for (; buoc < buocToiDa && con("A") && con("B"); buoc++) {
      for (let i = 0; i < ds.length; i++) {
        const l = ds[i];
        if (l.hp <= 0 || l.cs.cong <= 0) continue;
        if (!l.dich || l.dich.hp <= 0 || buoc % 5 === 0) { // nhắm địch gần nhất (đổi mục tiêu mỗi 0,5 giây)
          let tot = null, d2 = Infinity;
          for (let j = 0; j < ds.length; j++) {
            const e = ds[j];
            if (e.hp <= 0 || e.ben === l.ben) continue;
            const d = (e.x - l.x) * (e.x - l.x) + (e.y - l.y) * (e.y - l.y);
            if (d < d2) { d2 = d; tot = e; }
          }
          l.dich = tot;
        }
        const e = l.dich;
        if (!e) continue;
        const dx = e.x - l.x, dy = e.y - l.y, kc = Math.sqrt(dx * dx + dy * dy) || 1e-9;
        l.cho -= dt;
        if (kc < l.cs.tamToiThieu) { // quá sát: lùi
          const s = Math.min(l.cs.tocDo * dt, l.cs.tamToiThieu - kc + 0.05);
          l.x -= dx / kc * s; l.y -= dy / kc * s;
        } else if (kc > l.cs.tam) { // chưa tới tầm: đi tới
          const s = Math.min(l.cs.tocDo * dt, kc - l.cs.tam * 0.95);
          l.x += dx / kc * s; l.y += dy / kc * s;
        } else if (l.cho <= 0) { // trong tầm: đánh
          e.hp -= Q.satThuong({ cong: l.cs.cong, loai: l.loai }, { def: e.cs.def, loai: e.loai });
          l.cho = l.cs.nhipDanh;
        }
      }
    }
    const conA = ds.filter(l => l.ben === "A" && l.hp > 0), conB = ds.filter(l => l.ben === "B" && l.hp > 0);
    return {
      thang: conA.length && !conB.length ? "A" : conB.length && !conA.length ? "B" : "hoa",
      giay: Math.round(buoc * dt * 10) / 10, conA: conA.length, conB: conB.length,
      giaMatA: giaA - conA.reduce((s, l) => s + l.gia, 0), giaMatB: giaB - conB.reduce((s, l) => s + l.gia, 0), giaA, giaB
    };
  }

  function nhieuTran(Q, A, B, soTran, tuyChon) {
    const tc = Object.assign({ hat: 1 }, tuyChon || {});
    const kq = { soTran, A: 0, B: 0, hoa: 0, giayTb: 0, matA: 0, matB: 0, giaA: 0, giaB: 0 };
    for (let i = 0; i < soTran; i++) {
      // nửa số trận đổi bên đứng (A bên phải) để không lệch vì thứ tự xử lý
      const doiBen = i % 2 === 1;
      const t = doiBen ? tran(Q, B, A, Object.assign({}, tc, { hat: tc.hat * 100003 + i })) : tran(Q, A, B, Object.assign({}, tc, { hat: tc.hat * 100003 + i }));
      const thang = doiBen ? (t.thang === "A" ? "B" : t.thang === "B" ? "A" : "hoa") : t.thang;
      kq[thang]++; kq.giayTb += t.giay;
      kq.matA += (doiBen ? t.giaMatB / t.giaB : t.giaMatA / t.giaA); kq.matB += (doiBen ? t.giaMatA / t.giaA : t.giaMatB / t.giaB);
      kq.giaA = doiBen ? t.giaB : t.giaA; kq.giaB = doiBen ? t.giaA : t.giaB;
    }
    ["A", "B", "hoa", "giayTb", "matA", "matB"].forEach(k => { kq[k] = kq[k] / soTran; });
    return kq;
  }

  goc.KC_DT_QUAN_MO_PHONG = { doi, theoNganSach, theoChoO, tuMau, tran, nhieuTran, giaMot };
  if (typeof module !== "undefined" && module.exports) module.exports = goc.KC_DT_QUAN_MO_PHONG;
})(typeof window !== "undefined" ? window : globalThis);
