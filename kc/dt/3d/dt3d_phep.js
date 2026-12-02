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
//   taoPhepBanDo({ ctx, diaHinh, nhe, tuongBd, tuongBe ({ glb, mau } | null), cauHinh }) -> pb = {
//     tung({ nguoi: "thu_linh" | "hu_anh", dvTl, tam: { x, z } (giữa đội), quai: () => { x, z } | null, linh: () => [{ x, z }],
//            kn (kỹ năng), hu (KC_DT_PHEP.hieuUng(kn)), huAnhGiay }) -> void
//     soDangVe() -> số hình phép đang sống (kịch bản thử)
//   }
// BƯỚC: TC_D12C4c - NGÀY: 02/12/2026
// ================================================================
import * as THREE from "three";
import { taoHieuUng } from "./dt3d_hieu_ung.js";

export function taoPhepBanDo({ ctx, diaHinh, nhe, tuongBd, tuongBe, cauHinh }) {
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
  // hư ảnh: bản sao tướng của bé, trong suốt ánh màu phép, diễn "phep" rồi tan; không có tướng thật (KayKit) thì cột sáng
  function huAnh(tam, quai, mau, giay) {
    soHu++;
    const q = quai || tam, huong = Math.atan2(q.x - tam.x, q.z - tam.z);
    // đứng lùi sau đội 1,2 ô (không đứng giữa lính)
    const x = tam.x - Math.sin(huong) * 1.2, z = tam.z - Math.cos(huong) * 1.2, y = doCao(x, z);
    hu.chop(V(x, y + 1, z), mau, 2.2, 0.35, 0.7); vong(x, z, mau, 1.6, 0.6);
    if (!tuongBd || !tuongBe || !tuongBe.glb) { hu.khoi(V(x, y + 0.6, z), mau, 14, 1); return { x, y, z }; }
    const tg = tuongBd.tao(tuongBe.glb, tuongBe.mau), g = new THREE.Group(), vls = [], mauC = new THREE.Color(mau);
    g.add(tg.vo); g.position.set(x, y, z); g.rotation.y = huong; ctx.canh.add(g);
    // thân hư ảnh: sáng rực màu phép, trong suốt, vẽ sau cảnh (bé thấy rõ cả khi đứng sau cây / lính)
    tg.vo.traverse(o => {
      if (!o.isMesh || !o.material) return;
      const doi = m => { const k = m.clone(); k.transparent = true; k.depthWrite = false; k.opacity = 0;
        if (k.color) k.color.lerp(mauC, 0.35); if (k.emissive) { k.emissive.copy(mauC); k.emissiveIntensity = 1.3; } vls.push(k); return k; };
      o.material = Array.isArray(o.material) ? o.material.map(doi) : doi(o.material);
      o.castShadow = false; o.renderOrder = 11;
    });
    // cột sáng + đĩa sáng dưới chân hư ảnh
    const vlCot = new THREE.MeshBasicMaterial({ color: mau, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const cot = new THREE.Mesh(hinhOng, vlCot); cot.scale.set(1.5, 1.9, 1.5); g.add(cot);
    const vlDia = vlCot.clone(), dia = new THREE.Mesh(hinhDia, vlDia); dia.scale.setScalar(1.8); dia.position.y = 0.04; g.add(dia);
    tg.dien("phep");
    let con = giay, hat = 0;
    song.push({
      cap(dt) {
        con -= dt; tg.capNhat(dt);
        const k = Math.min(1, (giay - con) / 0.25, Math.max(0, con) / 0.5);
        for (const m of vls) m.opacity = 0.8 * k;
        vlCot.opacity = 0.22 * k; vlDia.opacity = 0.5 * k; dia.rotation.y += dt * 2;
        if ((hat -= dt) <= 0) { hat = nhe ? 0.2 : 0.08; hu.chop(V(x + (Math.random() - 0.5) * 0.8, y + 0.2 + Math.random() * 1.6, z + (Math.random() - 0.5) * 0.8), mau, 0.4, 0.45, 0.9); }
        return con > 0;
      },
      xoa() { ctx.canh.remove(g); for (const m of vls) m.dispose(); vlCot.dispose(); vlDia.dispose(); }
    });
    return { x, y, z };
  }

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
    } else nguon = huAnh(tam, qd, mau, Math.max(0.8, o.huAnhGiay || 1.8));
    hu.chuChieu(o.kn && o.kn.ten ? o.kn.ten : "", V(nguon.x, nguon.y + 2.3, nguon.z), mau, 1.4);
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

  return { tung, soDangVe: () => song.length, soHuAnh: () => soHu };
}
// 02/12/2026 - BƯỚC: TC_D12C4c (tạo file)
