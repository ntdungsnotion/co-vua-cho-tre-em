// ================================================================
// FILE: dt/3d/dt3d_phep.js  (ES module) - PHẦN VẼ 3D: PHÉP CỦA THỦ LĨNH GIÚP QUÂN Ở THUNG LŨNG
// CHỨC NĂNG: TC_D12C4c (đặc tả repo_rieng dau_truong_tri_thuc/dac_ta_chien_dau_tgt.md mục 5): bé trả lời đúng khi lính đánh quái
//            -> người tung (Thủ lĩnh thật diễn động tác "phep", hoặc HƯ ẢNH Thủ lĩnh trong suốt hiện cạnh đội rồi tan) + tên phép
//            + hình phép. Hình theo `phep.hinh` của kỹ năng (ky_nang.json, không viết tên phép trong mã):
//              hao_quang  vòng phù quang + cột sáng quanh chân từng lính suốt thời gian phép (tăng công)
//              khien      bóng khiên trong suốt quanh từng lính (tăng thủ)
//              hoi_mau    hạt xanh bay lên từng lính + chớp sáng (hồi máu)
//              set        sét giáng xuống quái
//              thien_thach cầu lửa từ trời lao xuống quái, nổ
//              dam_dat    sóng đất toả từ quái + đá văng
//            Dùng bộ hiệu ứng dt3d_hieu_ung.js (chớp, tia, sét, cầu phép, khói, chữ tên chiêu); vòng trên đất tự vẽ theo độ cao địa hình.
// HÀM KHAI RA:
//   taoPhepBanDo({ ctx, diaHinh, nhe, tuongBd, tuongBe ({ glb, mau } | null), cauHinh, layCamera }) -> pb = {
//     datHuAnh({ tam, quai } | null) mỗi khung: hư ảnh đứng sau đội suốt lúc bé hỏi đáp trận đó (dựng 1 lần, biên dịch sẵn lúc rảnh)
//     lamNong() biên dịch sẵn (tự gọi ~2,5 giây sau khi vào); huAnhHien(), daNong() (kịch bản thử)
//     tung({ nguoi: "thu_linh" | "hu_anh", dvTl, tam: { x, z } (giữa đội), quai: () => { x, z } | null, linh: () => [{ x, z }],
//            kn (kỹ năng), hu (KC_DT_PHEP.hieuUng(kn)), huAnhGiay }) -> void
//     soDangVe() -> số hình phép đang sống (kịch bản thử)
//   }
// BƯỚC: TC_D12C4c - NGÀY: 02/12/2026
// ================================================================
import * as THREE from "three";
import { taoHieuUng } from "./dt3d_hieu_ung.js";

export function taoPhepBanDo({ ctx, diaHinh, nhe, tuongBd, tuongBe, cauHinh, layCamera }) {
  const hu = taoHieuUng(ctx, { nhe });
  const doCao = (x, z) => diaHinh.doCaoDi(x, z);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const song = []; // { cap(dt, t) -> false khi xong, xoa() }
  let t = 0, soHu = 0;
  ctx.moiKhung(dt => {
    t += dt; hu.capNhat(dt, t);
    for (let i = song.length - 1; i >= 0; i--) if (song[i].cap(dt, t) === false) { song[i].xoa(); song.splice(i, 1); }
  });

  // vòng sáng nằm trên đất (theo độ cao địa hình), to dần rồi mờ
  const hinhVong = new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2);
  function vong(x, z, mau, r, giay, day) {
    const m = new THREE.Mesh(day ? new THREE.RingGeometry(1 - day, 1, 40).rotateX(-Math.PI / 2) : hinhVong,
      new THREE.MeshBasicMaterial({ color: mau, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    m.position.set(x, doCao(x, z) + 0.06, z); m.renderOrder = 9; ctx.canh.add(m);
    let con = giay;
    song.push({ cap(dt) { con -= dt; const k = 1 - Math.max(0, con) / giay; const s = 0.2 + r * (1 - (1 - k) * (1 - k)); m.scale.set(s, 1, s); m.material.opacity = 1 - k; return con > 0; },
      xoa() { ctx.canh.remove(m); m.material.dispose(); if (day) m.geometry.dispose(); } });
  }

  // ---------- hiệu ứng kéo dài trên từng lính ----------
  // hao_quang: đĩa sáng xoay + ống sáng mờ quanh chân mỗi lính; khien: bóng khiên quanh mỗi lính. Theo lính suốt giay giây.
  const hinhDia = new THREE.CircleGeometry(0.55, 32).rotateX(-Math.PI / 2);
  const hinhOng = new THREE.CylinderGeometry(0.42, 0.5, 1.3, 24, 1, true).translate(0, 0.65, 0);
  const hinhCau = new THREE.SphereGeometry(0.6, 20, 14);
  function bamLinh(linh, kieu, mau, giay) {
    const nhom = new THREE.Group(); ctx.canh.add(nhom);
    const vls = [];
    const moi = () => {
      const g = new THREE.Group();
      if (kieu === "khien") {
        const vl = hu.taoVlKhien(mau); vls.push(vl); const c = new THREE.Mesh(hinhCau, vl); c.position.y = 0.6; c.scale.set(1, 1.15, 1); g.add(c);
      } else {
        const vl1 = new THREE.MeshBasicMaterial({ color: mau, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
        const vl2 = new THREE.MeshBasicMaterial({ color: mau, transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
        vl1.userData.goc = 0.55; vl2.userData.goc = 0.16; vls.push(vl1, vl2);
        const d = new THREE.Mesh(hinhVong, vl1); d.scale.setScalar(0.55); d.position.y = 0.05; g.add(d);
        g.add(new THREE.Mesh(hinhOng, vl2)); g.userData.dia = d;
      }
      nhom.add(g); return g;
    };
    const ds = [];
    let con = giay, hat = 0;
    song.push({
      cap(dt, tt) {
        con -= dt;
        const p = linh() || [];
        while (ds.length < p.length) ds.push(moi());
        const hien = Math.min(1, (giay - con) / 0.25, Math.max(0, con) / 0.6);
        ds.forEach((g, i) => {
          g.visible = i < p.length; if (!g.visible) return;
          g.position.set(p[i].x, doCao(p[i].x, p[i].z), p[i].z);
          if (g.userData.dia) { g.userData.dia.rotation.y += dt * 1.6; }
        });
        for (const vl of vls) { if (vl.uniforms) vl.uniforms.uMo.value = 0.9 * hien; else vl.opacity = vl.userData.goc * hien * (0.85 + 0.15 * Math.sin(tt * 6)); }
        if (kieu !== "khien" && (hat -= dt) <= 0 && p.length) { // vài tia sáng bay lên
          hat = nhe ? 0.35 : 0.15; const q = p[Math.floor(Math.random() * p.length)];
          hu.chop(V(q.x + (Math.random() - 0.5) * 0.6, doCao(q.x, q.z) + 0.3 + Math.random() * 0.9, q.z + (Math.random() - 0.5) * 0.6), mau, 0.35, 0.4, 0.8);
        }
        return con > 0;
      },
      xoa() { ctx.canh.remove(nhom); for (const vl of vls) vl.dispose(); }
    });
  }

  // ---------- người tung ----------
  // HƯ ẢNH (TC_D12C4c sửa sau khi người dùng thử 02/12/2026: phép làm game giật; đo dt390: phép đầu đứng hình ~0,5 giây):
  // dựng MỘT LẦN trong bộ nhớ lúc máy rảnh sau khi vào Thung Lũng (chép xương tướng + vật liệu phát sáng), card đồ hoạ biên dịch sẵn
  // (renderer.compile) cùng mọi vật liệu phép; sau đó chỉ hiện / ẩn / dời chỗ / đổi màu (không dựng lại, không biên dịch lại).
  // Hư ảnh ĐỨNG LẠI sau đội suốt lúc bé đang hỏi đáp trận đó (datHuAnh), mỗi phép diễn "phep" một lần; thôi hỏi đáp thì mờ đi.
  // Lưu hư ảnh thành file riêng trên repo KHÔNG giảm thêm: hình tướng đã là .glb lưu trình duyệt; giật là do chép xương + biên dịch vật liệu.
  // Không có tướng thật (KayKit): cột sáng thay thân.
  let HA = null;
  function dungHuAnh() {
    if (HA) return HA;
    const g = new THREE.Group(), vls = [], mauC = new THREE.Color("#9fe4ff");
    let tg = null;
    if (tuongBd && tuongBe && tuongBe.glb) {
      tg = tuongBd.tao(tuongBe.glb, tuongBe.mau); g.add(tg.vo);
      tg.vo.traverse(o => {
        if (!o.isMesh || !o.material) return;
        const doi = m => { const k = m.clone(); k.transparent = true; k.depthWrite = false; k.opacity = 0;
          k.userData.mauGoc = k.color ? k.color.clone() : null; if (k.emissive) k.emissiveIntensity = 1.3; vls.push(k); return k; };
        o.material = Array.isArray(o.material) ? o.material.map(doi) : doi(o.material);
        o.castShadow = false; o.renderOrder = 11;
      });
      tg.dien("dung");
    }
    const vlCot = new THREE.MeshBasicMaterial({ color: mauC, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const cot = new THREE.Mesh(hinhOng, vlCot); cot.scale.set(1.5, 1.9, 1.5); g.add(cot);
    const vlDia = vlCot.clone(), dia = new THREE.Mesh(hinhDia, vlDia); dia.scale.setScalar(1.8); dia.position.y = 0.04; g.add(dia);
    g.visible = false; ctx.canh.add(g);
    HA = { g, tg, vls, vlCot, vlDia, dia, hien: 0, muon: false, x: 0, z: 0, huong: 0, mauC, hat: 0, daDat: false, tuGiu: 0 };
    return HA;
  }
  function toMau(mau) {
    const h = dungHuAnh(); h.mauC.set(mau); h.vlCot.color.copy(h.mauC); h.vlDia.color.copy(h.mauC);
    for (const k of h.vls) { if (k.color && k.userData.mauGoc) k.color.copy(k.userData.mauGoc).lerp(h.mauC, 0.35); if (k.emissive) k.emissive.copy(h.mauC); }
  }
  // chỗ đứng: lùi sau đội 1,2 ô (không đứng giữa lính), quay về phía quái
  function choHuAnh(tam, quai) {
    const q = quai || tam, huong = Math.atan2(q.x - tam.x, q.z - tam.z);
    return { x: tam.x - Math.sin(huong) * 1.2, z: tam.z - Math.cos(huong) * 1.2, huong };
  }
  // trang gọi mỗi khung: o = { tam, quai } (bé đang hỏi đáp trận này, Thủ lĩnh ở xa) | null (thôi giữ)
  function datHuAnh(o) {
    if (!o && !HA) return;
    const h = dungHuAnh();
    if (!o) { h.muon = h.tuGiu > 0; return; }
    h.muon = true;
    const c = choHuAnh(o.tam, o.quai);
    if (!h.daDat || h.hien < 0.05) { h.x = c.x; h.z = c.z; h.daDat = true; }
    else { h.x += (c.x - h.x) * 0.08; h.z += (c.z - h.z) * 0.08; } // đội di chuyển: hư ảnh trôi theo, không nhảy
    h.huong = c.huong;
  }
  ctx.moiKhung(dt => {
    if (!HA) return;
    const h = HA;
    if (h.tuGiu > 0) { h.tuGiu -= dt; if (h.tuGiu <= 0) h.muon = false; }
    h.hien = Math.max(0, Math.min(1, h.hien + (h.muon ? dt / 0.3 : -dt / 0.5)));
    const thay = h.hien > 0.01;
    if (h.g.visible !== thay) h.g.visible = thay;
    if (!thay) { if (!h.muon) h.daDat = false; return; }
    h.g.position.set(h.x, doCao(h.x, h.z), h.z); h.g.rotation.y = h.huong;
    if (h.tg) { h.tg.capNhat(dt); for (const m of h.vls) m.opacity = 0.8 * h.hien; }
    h.vlCot.opacity = 0.22 * h.hien; h.vlDia.opacity = 0.5 * h.hien; h.dia.rotation.y += dt * 2;
    if ((h.hat -= dt) <= 0) { h.hat = nhe ? 0.35 : 0.15; hu.chop(V(h.x + (Math.random() - 0.5) * 0.8, h.g.position.y + 0.2 + Math.random() * 1.6, h.z + (Math.random() - 0.5) * 0.8), "#" + h.mauC.getHexString(), 0.4, 0.45, 0.9 * h.hien); }
  });
  // hư ảnh tung: hiện (nếu trang chưa giữ thì tự giữ ~2,5 giây) + diễn "phep"; trả chỗ người tung
  function huAnh(tam, quai, mau) {
    soHu++;
    const h = dungHuAnh(); toMau(mau);
    if (!h.muon || !h.daDat) { const c = choHuAnh(tam, quai); h.x = c.x; h.z = c.z; h.huong = c.huong; h.daDat = true; h.muon = true; h.tuGiu = 2.5; }
    if (h.tg) h.tg.dien("phep", () => { if (h.tg) h.tg.dien("dung"); });
    const y = doCao(h.x, h.z);
    hu.chop(V(h.x, y + 1, h.z), mau, 2.2, 0.35, 0.7); vong(h.x, h.z, mau, 1.6, 0.6);
    if (!h.tg) hu.khoi(V(h.x, y + 0.6, h.z), mau, 14, 1);
    return { x: h.x, y, z: h.z };
  }

  // ---------- chữ tên phép: mỗi tên vẽ MỘT lần (không tạo hình chữ mới mỗi lần tung) ----------
  const khoChu = new Map();
  function chuPhep(ten, p, mau) {
    if (!ten) return;
    let c = khoChu.get(ten + mau);
    if (!c) {
      const cv = document.createElement("canvas"); cv.width = 512; cv.height = 96;
      const g = cv.getContext("2d");
      g.font = "italic 900 56px 'Segoe UI', system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      const r = g.measureText(ten).width; if (r > 480) g.font = "italic 900 " + Math.floor(56 * 480 / r) + "px 'Segoe UI', system-ui, sans-serif";
      g.lineJoin = "round"; g.lineWidth = 10; g.strokeStyle = "rgba(20,8,0,.85)"; g.strokeText(ten, 256, 50);
      g.fillStyle = mau; g.fillText(ten, 256, 50);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
      sp.renderOrder = 12; sp.visible = false; ctx.canh.add(sp);
      c = { sp, con: 0, y: 0 }; khoChu.set(ten + mau, c);
      const cc = c;
      song.push({ cap(dt) {
        if (cc.con > 0) { cc.con -= dt; const k = 1 - Math.max(0, cc.con) / 1.4, s = 2.4 * (1 + Math.max(0, 0.1 - k) * 3);
          cc.sp.scale.set(s, s * 96 / 512, 1); cc.sp.position.y = cc.y + k * 0.25;
          cc.sp.material.opacity = k < 0.75 ? Math.min(1, k / 0.1) : 1 - (k - 0.75) / 0.25; cc.sp.visible = cc.con > 0; }
        return true; }, xoa() {} });
    }
    c.sp.position.copy(p); c.y = p.y; c.con = 1.4; c.sp.visible = true;
  }

  // ---------- biên dịch sẵn lúc rảnh (sau khi vào Thung Lũng): hư ảnh + vật liệu phép, để lần tung đầu không đứng hình ----------
  let daNong = false;
  function lamNong() {
    if (daNong) return;
    try {
      const h = dungHuAnh(), cam = layCamera ? layCamera() : null;
      if (!cam) return;
      const dir = new THREE.Vector3(); cam.getWorldDirection(dir);
      const tam = cam.position.clone().addScaledVector(dir, 20); // trước camera, gần như trong suốt
      h.g.position.copy(tam); h.g.visible = true;
      for (const m of h.vls) m.opacity = 0.001;
      const tam2 = [];
      const vk = hu.taoVlKhien("#7fc8ff"), mk = new THREE.Mesh(hinhCau, vk); mk.position.copy(tam); tam2.push(mk);
      const vb = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.001, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      for (const gh of [hinhVong, hinhOng, hinhDia]) { const m = new THREE.Mesh(gh, vb); m.position.copy(tam); tam2.push(m); }
      for (const m of tam2) ctx.canh.add(m);
      ctx.renderer.compile(ctx.canh, cam);
      for (const m of tam2) ctx.canh.remove(m);
      vk.dispose(); vb.dispose();
      h.g.visible = false; h.hien = 0;
      daNong = true;
    } catch (e) { console.warn("Chưa biên dịch sẵn được hình phép", e); }
  }
  if (typeof requestIdleCallback === "function") setTimeout(() => requestIdleCallback(lamNong, { timeout: 4000 }), 2500);
  else setTimeout(lamNong, 3000);

  function tung(o) {
    const P = o.hu; if (!P) return;
    const mau = P.mau || "#ffd36b", tam = o.tam, qd = o.quai ? o.quai() : null;
    let nguon;
    if (o.nguoi === "thu_linh" && o.dvTl) {
      const tl = o.dvTl, q = qd || tam;
      tl.huongMuon = Math.atan2(q.x - tl.x, q.z - tl.z);
      tl.phepSo = (tl.phepSo || 0) + 1; // dt3d_nhan_vat.js: Thủ lĩnh tướng thật diễn "phep"
      nguon = { x: tl.x, y: doCao(tl.x, tl.z), z: tl.z };
      vong(tl.x, tl.z, mau, 1.4, 0.6);
    } else nguon = huAnh(tam, qd, mau);
    chuPhep(o.kn && o.kn.ten ? o.kn.ten : "", V(nguon.x, nguon.y + 2.3, nguon.z), mau);
    const tre = Math.max(0, P.treGiay || 0) * 1000;
    const tay = V(nguon.x, nguon.y + 1.2, nguon.z);
    if (P.kieu === "tang_cong" || P.kieu === "tang_thu") {
      bamLinh(o.linh, P.hinh === "khien" ? "khien" : "hao_quang", mau, Math.max(0.5, P.giay || 0));
      vong(tam.x, tam.z, mau, 3, 0.8);
      return;
    }
    if (P.kieu === "hoi_mau") {
      for (const l of (o.linh() || [])) {
        const y = doCao(l.x, l.z);
        hu.khoi(V(l.x, y + 0.5, l.z), mau, 8, 1.1); hu.chop(V(l.x, y + 0.9, l.z), mau, 1.1, 0.4, 0.6); vong(l.x, l.z, mau, 0.8, 0.7);
      }
      return;
    }
    // đòn phép vào quái: hình chạm đúng lúc lõi trận trừ máu (treGiay)
    if (!qd) return;
    const y = doCao(qd.x, qd.z), dich = V(qd.x, y + 0.5, qd.z);
    if (P.hinh === "thien_thach") {
      const tu = V(qd.x - 3, y + 9, qd.z - 2);
      hu.phong(tu, dich, { mau, mau2: "#fff3c4", giay: Math.max(0.2, tre / 1000), co: 0.8, cong: 0, hinh: "lua",
        khiToi: p => { hu.chop(p, mau, 3, 0.35, 0.8); hu.tia(p, "#ffb35a", 22, 6, 0.6); hu.khoi(p, "#5a2a10", 10, 1, false); vong(qd.x, qd.z, mau, 2.4, 0.7); } });
    } else if (P.hinh === "dam_dat") {
      setTimeout(() => { for (let i = 0; i < 3; i++) setTimeout(() => vong(qd.x, qd.z, mau, 1.6 + i * 0.9, 0.7, 0.3), i * 120);
        hu.tia(V(qd.x, y + 0.2, qd.z), "#c9a27a", 20, 5, 0.6); hu.khoi(V(qd.x, y + 0.2, qd.z), "#8a6a4a", 10, 0.9, false); }, tre);
    } else if (P.hinh === "set") {
      setTimeout(() => { hu.set(dich, mau, 0.45); vong(qd.x, qd.z, mau, 1.8, 0.6); }, tre);
    } else { // hình lạ / chưa đặt: cầu phép bay từ tay người tung
      hu.phong(tay, dich, { mau, giay: Math.max(0.2, tre / 1000), co: 0.5, khiToi: p => { hu.chop(p, mau, 2, 0.3, 0.7); hu.tia(p, mau, 14, 5, 0.5); } });
    }
  }

  return { tung, datHuAnh, lamNong, soDangVe: () => song.length, soHuAnh: () => soHu, huAnhHien: () => !!(HA && HA.g.visible), daNong: () => daNong };
}
// 02/12/2026 - BƯỚC: TC_D12C4c (tạo file)
