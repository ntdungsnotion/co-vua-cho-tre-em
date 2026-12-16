// ================================================================
// FILE: dt/dt_doi_hinh.js
// CHỨC NĂNG: LÕI THUẦN ĐỘI HÌNH + TRÁNH CHEN của quân trên bản đồ (TC_D12C4a; đặc tả repo_rieng
//            dau_truong_tri_thuc/dac_ta_quan.md mục 6.3). Không DOM, không Three.js: chạy được trong node.
//            - xepDoiHinh: mỗi lính MỘT ô đích riêng quanh chỗ bé chạm: bộ binh (vai "truoc") hàng trước,
//              cung binh ("sau") lùi hangCung hàng, thầy / xe bắn đá ("cuoi") sau cùng, kị binh ("canh") hai cánh;
//              hàng cách nhau `cach` ô, quay mặt theo hướng đi. Ô bị chặn / đã có người: ô trống gần nhất.
//              Lính được ghép vào chỗ theo thứ tự ngang (trái -> phải) để đường đi ít cắt nhau.
//            - tocDoNhom: đội đi theo tốc độ lính chậm nhất.
//            - tranhChen: mỗi khung đánh dấu lính đang đi phải CHỜ (dv.cho = true) khi có lính khác sát phía
//              trước (< cachNhau ô); chờ quá choCongGiay giây thì đi tiếp (không kẹt mãi ở cổng / đối đầu).
//            Mọi số đọc từ cau_hinh.json khối quan.doiHinh + quan.diChuyen (không viết cứng).
// HÀM KHAI RA (window / globalThis .KC_DT_DOI_HINH):
//   xepDoiHinh(luoi, ds, dich, opt) -> Map(id -> { x, y })
//     ds = [{ id, loai, x, z }] (vị trí thế giới), dich = { x, y } ô đích, opt = { doiHinh (quan.doiHinh), huong? {x, z},
//     choPhep?(x, y) (ô được đứng, vd sương mù), tranh? Set chỉ số ô không được chọn }
//   tocDoNhom(ds) -> số (ds = [{ tocDo }])
//   tranhChen(ds, dt, diChuyen) ; ds = [{ x, z, duong [{x, z}], cho, choGiay }] (lính của bé, lõi làng)
// PHỤ THUỘC: dt/dt_luoi.js (KC_DT_LUOI)
// BƯỚC: TC_D12C4a - NGÀY: 02/12/2026
// ================================================================
(function (goc) {
  "use strict";
  const so = (v, md) => (typeof v === "number" && isFinite(v) ? v : md);

  // Vai trong đội hình: quan.doiHinh.vai[loai]; loại chưa khai: hàng trước
  const vaiCua = (dh, loai) => ((dh && dh.vai) || {})[loai] || "truoc";

  // Chỗ đứng tương đối (u = ngang, sang phải; v = dọc, 0 = hàng đầu ở đích, âm = phía sau) cho từng vai
  function choTuongDoi(dem, dh) {
    const cach = so(dh && dh.cach, 1), lui = so(dh && dh.hangCung, 2), rongMax = Math.max(1, so(dh && dh.rongToiDa, 6));
    const ra = { truoc: [], sau: [], cuoi: [], canh: [] };
    const rongHang = n => Math.min(rongMax, Math.max(1, Math.ceil(Math.sqrt(n * 2))));
    let v = 0, rongNhat = 0, coHang = false;
    function xepKhoi(vai, n, vDau) {
      if (!n) return vDau;
      const w = rongHang(n);
      rongNhat = Math.max(rongNhat, w);
      let con = n, vv = vDau;
      while (con > 0) {
        const k = Math.min(w, con);
        for (let j = 0; j < k; j++) ra[vai].push({ u: (j - (k - 1) / 2) * cach, v: vv });
        con -= k; vv -= cach;
      }
      coHang = true;
      return vv; // hàng kế tiếp (đã lùi một hàng)
    }
    v = xepKhoi("truoc", dem.truoc, 0);
    // Cung lùi hangCung hàng sau hàng cuối của bộ binh (không có bộ binh: cung đứng đầu)
    if (dem.sau) v = xepKhoi("sau", dem.sau, coHang ? v + cach - lui * cach : 0);
    if (dem.cuoi) v = xepKhoi("cuoi", dem.cuoi, coHang ? v : 0);
    // Kị hai cánh, từ hàng đầu lùi dần; không có ai khác: kị xếp như hàng trước
    if (dem.canh) {
      if (!coHang) xepKhoi("canh", dem.canh, 0);
      else {
        const lech = ((rongNhat - 1) / 2 + 1.5) * cach;
        for (let i = 0; i < dem.canh; i++) ra.canh.push({ u: (i % 2 ? 1 : -1) * (lech + Math.floor(i / 4) * cach), v: -Math.floor((i % 4) / 2) * cach * 1.5 });
      }
    }
    return ra;
  }

  // Ô trống gần (x, y) chưa ai lấy, ưu tiên gần điểm (px, pz)
  function oTrong(L, l, x, y, lay, choPhep) {
    const ok = (cx, cy) => L.diDuoc(l, cx, cy) && !lay.has(cy * l.rong + cx) && (!choPhep || choPhep(cx, cy));
    if (ok(x, y)) return { x, y };
    for (let r = 1; r <= 12; r++) {
      let tot = null, kc = Infinity;
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !ok(x + dx, y + dy)) continue;
        const d = Math.hypot(dx, dy); if (d < kc) { kc = d; tot = { x: x + dx, y: y + dy }; }
      }
      if (tot) return tot;
    }
    return null;
  }

  function xepDoiHinh(l, ds, dich, opt) {
    const L = goc.KC_DT_LUOI, o = opt || {}, dh = o.doiHinh || {};
    const kq = new Map();
    if (!ds || !ds.length || !dich) return kq;
    const lay = new Set(o.tranh || []);
    // Một lính: đứng đúng ô chạm (hoặc ô trống gần nhất)
    if (ds.length === 1) {
      const c = oTrong(L, l, dich.x, dich.y, lay, o.choPhep);
      if (c) kq.set(ds[0].id, c);
      return kq;
    }
    // Hướng đi: từ tâm đội tới đích (hoặc o.huong)
    let cx = 0, cz = 0; for (const d of ds) { cx += d.x; cz += d.z; } cx /= ds.length; cz /= ds.length;
    let fx = o.huong ? o.huong.x : dich.x + 0.5 - cx, fz = o.huong ? o.huong.z : dich.y + 0.5 - cz;
    const fl = Math.hypot(fx, fz);
    if (fl < 1e-6) { fx = 0; fz = 1; } else { fx /= fl; fz /= fl; }
    const rx = -fz, rz = fx; // bên phải khi nhìn theo hướng đi
    const nhom = { truoc: [], sau: [], cuoi: [], canh: [] };
    for (const d of ds) { const v = vaiCua(dh, d.loai); (nhom[v] || nhom.truoc).push(d); }
    const cho = choTuongDoi({ truoc: nhom.truoc.length, sau: nhom.sau.length, cuoi: nhom.cuoi.length, canh: nhom.canh.length }, dh);
    const tx = dich.x + 0.5, tz = dich.y + 0.5;
    for (const vai of ["truoc", "sau", "cuoi", "canh"]) {
      const lenh = nhom[vai]; if (!lenh || !lenh.length) continue;
      // Chỗ chia theo hàng (hàng đầu trước); lính gần đích hơn vào hàng đầu, trong mỗi hàng ghép theo thứ tự
      // ngang (lính trái nhất vào chỗ trái nhất) để đường đi ít cắt nhau
      const ngang = d => (d.x - cx) * rx + (d.z - cz) * rz;
      const choXep = cho[vai].slice().sort((a, b) => b.v - a.v || a.u - b.u);
      const hang = []; for (const c of choXep) { const h = hang[hang.length - 1]; if (h && Math.abs(h[0].c.v - c.v) < 1e-6) h.push({ c }); else hang.push([{ c }]); }
      const kcDich = d => Math.hypot(d.x - tx, d.z - tz);
      const theoKc = lenh.slice().sort((a, b) => kcDich(a) - kcDich(b) || a.id - b.id);
      let vt = 0;
      for (let hi = 0; hi < hang.length; hi++) {
        const ai = theoKc.slice(vt, vt + hang[hi].length).sort((a, b) => ngang(a) - ngang(b) || a.id - b.id);
        vt += hang[hi].length;
        for (let j = 0; j < ai.length; j++) {
          const p = hang[hi][j], wx = tx + rx * p.c.u + fx * p.c.v, wz = tz + rz * p.c.u + fz * p.c.v;
          const c = oTrong(L, l, Math.floor(wx), Math.floor(wz), lay, o.choPhep) || oTrong(L, l, dich.x, dich.y, lay, o.choPhep);
          if (!c) continue;
          lay.add(c.y * l.rong + c.x); kq.set(ai[j].id, c);
        }
      }
    }
    return kq;
  }

  const tocDoNhom = ds => ds.reduce((m, d) => Math.min(m, so(d.tocDo, Infinity)), Infinity);

  // Tránh chen: lính đang đi có người sát phía trước thì đứng chờ (tối đa choCongGiay giây rồi đi tiếp)
  function tranhChen(ds, dt, dc) {
    const cach = so(dc && dc.cachNhau, 0.6), choMax = so(dc && dc.choCongGiay, 3);
    for (const a of ds) {
      if (!a.duong || !a.duong.length) { a.cho = false; a.choGiay = 0; continue; }
      const d0 = a.duong[0], hx = d0.x - a.x, hz = d0.z - a.z, hl = Math.hypot(hx, hz) || 1;
      let chan = false, chanDungIm = false;
      for (const b of ds) {
        if (b === a) continue;
        const bx = b.x - a.x, bz = b.z - a.z, kc = Math.hypot(bx, bz);
        if (kc >= cach) continue;
        // Đứng gần như chồng nhau (cùng ra từ một chỗ) mà cùng đi: người id lớn hơn chờ để tách ra thành hàng
        const bDi = !!(b.duong && b.duong.length);
        const chong = kc < cach * 0.5 && bDi && (a.id || 0) > (b.id || 0);
        if (!chong && (kc < 1e-6 || (bx * hx + bz * hz) / hl <= kc * 0.5)) continue; // không ở phía trước (lệch > 60°)
        // người phía trước cũng đang chờ VÌ mình (đối đầu): người có id nhỏ đi trước
        if (b.cho && b.choVi === a && (a.id || 0) < (b.id || 0)) continue;
        chan = true; chanDungIm = !bDi; a.choVi = b; break;
      }
      const hanCho = chanDungIm ? Math.min(choMax, 0.35) : choMax;
      if (chan && (a.choGiay || 0) < hanCho) { a.cho = true; a.choGiay = (a.choGiay || 0) + dt; }
      else { a.cho = false; if (!chan) a.choGiay = 0; a.choVi = null; }
    }
  }

  goc.KC_DT_DOI_HINH = { xepDoiHinh, tocDoNhom, tranhChen, vaiCua };
})(typeof window !== "undefined" ? window : globalThis);
// 02/12/2026 - BƯỚC: TC_D12C4a (tạo file)
// 16/12/2026 17:23 - BƯỚC: TC_D12D2 (tranhChen: giảm thời gian chờ tối đa còn 0.35s khi người chắn phía trước đang đứng yên)
