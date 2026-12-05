// ================================================================
// FILE: dt/3d/dt3d_cong_trinh.js  (ES module) - PHẦN VẼ 3D: CÔNG TRÌNH
// CHỨC NĂNG: Lều da Đồ đá (dựng bằng hình khối: bộ KayKit chỉ có sạp chợ trung cổ), lửa
//            trại có ngọn lửa + đèn chập chờn (đồ họa Nhẹ bỏ đèn), ruộng (luống cày, có mầm
//            hoặc không), đồ trang trí quanh lều và dưới suối (thùng, bao, xe cút kít, cờ...).
//            Chỗ đứng / ô chặn do LÕI tính (dt_lang.js); phần này chỉ vẽ.
//            Công trình bé dựng (TC_D02B2b, lõi lang.congTrinh): móng gỗ 2 x 2 + lều mọc dần theo
//            ct.tienDo, xong thì nảy nhẹ một cái.
//            TC_D02C: Tường cọc gỗ (mọi ô tường chung một InstancedMesh), Cổng (2 cột, xà, cánh hé mở,
//            xoay theo móng), Tháp canh (4 chân, sàn, lan can, mái rơm); cổng đè tường thì bỏ hình tường.
//            TC_D03B1: Kho gỗ / Kho đá / Kho vàng (lán gỗ mái rơm + đống gỗ / đá / vàng trước cửa), Vựa lương
//            thực (vựa sàn cao trên cột + bao thóc), Nhà ở (nhà tròn vách đất mái rơm nón).
//            TC_D03B2: Ruộng bé xây (đất luống cày + hàng lúa): lúa xanh lớn dần theo giờ thật, chín vàng, vơi dần khi
//            gặt (ruộng của mình), bãi đã gặt còn gốc rạ thấp; ruộng của bạn theo giờ máy chủ trả (lang.ruongGiaiDoan).
//            TC_D03C: Chòi hái lượm (giỏ trái cây + xiên cá), Chòi mỏ (đống đá + vàng, cuốc chim): 4 cọc, mái lá, không vách.
//            TC_D06C2g: Trụ tên (chân đá, sàn có nỏ lớn, mái ngói đỏ, cờ); trụ thua (ct.hongLuc) thành đống gạch.
//            TC_D06C2h (06/11/2026): nỏ của trụ ghi ở nha.userData.no (+ caoNo) để dt3d_tru.js quay nỏ + bắn tên.
// HÀM KHAI RA:
//   taoCongTrinh(ctx, moHinh, diaHinh, banDo, huongCam, lang?) -> { leu, lua, hinhCt(id), datNguoiQuaCong(() => [{ x, z }]) }
//   TC_D06C7a (07/11/2026): cánh cổng đóng, có người tới gần (cách ô cổng <= 1,4 ô) thì mở ra, đi qua rồi tự đóng (hinhCt(id).mo 0..1)
//   TC_D06C7b (08/11/2026): mọi công trình bị bé khác đánh sập (ct.hongLuc) thành đống gạch; ô rào sụp: cọc gãy đổ nghiêng
// LUẬT NỐI: dùng ctx (dt3d_canh.js), moHinh (dt3d_mo_hinh.js), diaHinh.doCao (dt3d_dia_hinh.js),
//           lang (lõi: congTrinh, sự kiện cong_trinh / xay_xong / bo_cong_trinh).
//   TC_D12C3 (01/12/2026): nhà sinh lính (taoNhaSinh): Trại bộ binh, Bãi tập bắn, Chuồng ngựa, Trạm Xá, Xưởng công thành.
//   TC_D12C4e (03/12/2026): opt = { mauPhe(chu | null = chính bé) -> hex, doMai }: lưới đánh dấu userData.phe (mái, vải lều, cờ)
//     nhuộm màu phe của chủ công trình (dt3d_mau_phe.js nhuomNhom). Tường / cổng / ruộng không nhuộm.
// BƯỚC: TC_D02A (tách từ dt_lang_3d.js của TC_D01C); TC_D02B2a (chưa có lều); TC_D02B2b (bé dựng lều);
//       TC_D02C (tường, cổng, tháp canh); TC_D03B1 (4 kho, nhà ở); TC_D03B2 (ruộng); TC_D03C (chòi)
// NGÀY: 23/10/2026; 26/10/2026; 27/10/2026; 28/10/2026; 28/10/2026 15:30; 28/10/2026 19:05; 28/10/2026 23:40
// ================================================================
import * as THREE from "three";
import { bam } from "./dt3d_canh.js";
import { nhuomNhom } from "./dt3d_mau_phe.js"; // TC_D12C4e

const TI_LEU = 3.4; // như lều làng mẫu (móng 2 x 2 ô)

export function taoCongTrinh(ctx, moHinh, diaHinh, banDo, huongCam, lang, opt = {}) {
  const nhe = ctx.nhe, doCao = diaHinh.doCao;
  const gocCua = Math.atan2(huongCam.x, huongCam.z) + 0.35; // cửa lều quay về phía camera

  // Lều da hình nón, cọc gỗ ló trên đỉnh, cửa tối, dải hoa văn
  let anhVaiLeu = null;
  function taoLeu(ti) {
    const leu = new THREE.Group();
    const R = ti * 0.32, C = ti * 0.62;
    if (!anhVaiLeu) {
      const cv = document.createElement("canvas"); cv.width = 256; cv.height = 64; const g = cv.getContext("2d");
      g.fillStyle = "#c9a476"; g.fillRect(0, 0, 256, 64);
      for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(110,70,35,${0.08 + bam(i, 3) * 0.12})`; g.fillRect(bam(i, 1) * 256, bam(i, 2) * 64, 18, 3); }
      g.fillStyle = "#9b4a2c"; g.fillRect(0, 40, 256, 6); for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(i * 16, 40); g.lineTo(i * 16 + 8, 32); g.lineTo(i * 16 + 16, 40); g.fill(); }
      anhVaiLeu = new THREE.CanvasTexture(cv); anhVaiLeu.colorSpace = THREE.SRGBColorSpace; anhVaiLeu.wrapS = THREE.RepeatWrapping; anhVaiLeu.repeat.x = 3;
    }
    const vai = new THREE.Mesh(new THREE.ConeGeometry(R, C, 9, 1, true), new THREE.MeshLambertMaterial({ map: anhVaiLeu, side: THREE.DoubleSide }));
    vai.position.y = C / 2; vai.castShadow = vai.receiveShadow = !nhe; vai.userData.phe = true; leu.add(vai); // TC_D12C4e: vải lều nhuộm màu phe
    const vlGo = new THREE.MeshLambertMaterial({ color: "#6b4524" });
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2, coc = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, C * 1.25, 5), vlGo);
      coc.position.set(Math.cos(a) * R * 0.5, C * 0.62, Math.sin(a) * R * 0.5); coc.lookAt(0, C * 1.6, 0); coc.rotateX(Math.PI / 2);
      coc.castShadow = !nhe; leu.add(coc);
    }
    const cua = new THREE.Mesh(new THREE.CircleGeometry(R * 0.42, 3), new THREE.MeshBasicMaterial({ color: "#2a1a10" }));
    cua.position.set(0, R * 0.36, R * 0.72); cua.rotation.set(-0.42, 0, Math.PI / 2); leu.add(cua);
    leu.rotation.y = gocCua;
    return leu;
  }
  // Lều của làng mẫu (vùng đất thật: bé tự dựng, xem dưới)
  const leu = banDo.leu ? taoLeu(banDo.leu.ti) : new THREE.Group();
  if (banDo.leu) {
    leu.position.set(banDo.leu.x, doCao(banDo.leu.x, banDo.leu.z) - 0.05, banDo.leu.z);
    if (opt.mauPhe) nhuomNhom(leu, opt.mauPhe(null), opt.doMai);
    ctx.canh.add(leu);
  }

  // Công trình bé dựng (TC_D02B2b): móng gỗ (khung 4 cọc + sàn đất nện) + nhà mọc dần theo tiến độ
  const dsCt = new Map(); // id -> { ct, nhom, nha, mong, nay }
  const laNhaSinh = loai => !!(window.KC_DT_NHA_SINH && lang && lang.CHF && window.KC_DT_NHA_SINH.laNhaSinh(lang.CHF, loai));  // TC_D12C3: congTrinh.*.sinh
  const vlMong = new THREE.MeshLambertMaterial({ color: "#9a7448" }), vlCoc = new THREE.MeshLambertMaterial({ color: "#6b4524" });
  const vlGoSang = new THREE.MeshLambertMaterial({ color: "#8a5a30" }), vlRom = new THREE.MeshLambertMaterial({ color: "#c9a050" });
  const hop = (r, c, s, vl, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(r, c, s), vl); m.position.set(x, y, z); m.castShadow = !nhe; return m; };
  const cot = (rt, rd, c, vl, x, y, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rd, c, 6), vl); m.position.set(x, y, z); m.castShadow = !nhe; return m; };
  // Cổng cọc gỗ (TC_D02C): 2 cột, xà ngang, 2 cánh cửa; dài theo cạnh dài của móng. TC_D06C7a: cánh đóng, có người tới gần thì
  // mở ra (g.userData.canh: [{ canh, s }], xoay canh.rotation.y = s x MO_GOC x độ mở), đi qua rồi tự đóng
  function taoCong(ct) {
    const g = new THREE.Group(), L = Math.max(ct.rong, ct.sau);
    g.userData.canh = [];
    for (const s of [-1, 1]) {
      g.add(cot(0.12, 0.14, 1.9, vlCoc, s * (L / 2 - 0.2), 0.95, 0));
      g.add(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 6), vlCoc).translateX(s * (L / 2 - 0.2)).translateY(2.0));
      const canh = new THREE.Group(); canh.position.set(s * (L / 2 - 0.3), 0, 0);
      const van = hop(L / 2 - 0.35, 1.15, 0.08, vlGoSang, -s * (L / 4 - 0.17), 0.65, 0);
      canh.add(van,hop(L / 2 - 0.4, 0.1, 0.1, vlCoc, -s * (L / 4 - 0.17), 0.95, 0.03), hop(L / 2 - 0.4, 0.1, 0.1, vlCoc, -s * (L / 4 - 0.17), 0.35, 0.03));
      g.userData.canh.push({ canh, s }); // TC_D06C7a: đóng (trước đây hé mở cố định 0,55)
      g.add(canh);
    }
    g.add(hop(L - 0.1, 0.16, 0.18, vlCoc, 0, 1.7, 0));
    if (ct.sau > ct.rong) g.rotation.y = Math.PI / 2;
    return g;
  }
  // Tháp canh (Chòi canh Đồ đá): 4 chân cao, sàn, lan can, mái rơm chóp
  function taoThap(ct) {
    const g = new THREE.Group(), a = Math.min(ct.rong, ct.sau) * 0.33, C = 2.4;
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(cot(0.07, 0.09, C, vlCoc, sx * a, C / 2, sz * a));
    g.add(hop(a * 2.6, 0.12, a * 2.6, vlGoSang, 0, C, 0));
    for (const [sx, sz, r, s] of [[0, -1, 2.5, 0.06], [0, 1, 2.5, 0.06], [-1, 0, 0.06, 2.5], [1, 0, 0.06, 2.5]]) g.add(hop(a * r, 0.35, a * s, vlCoc, sx * a * 1.25, C + 0.25, sz * a * 1.25));
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(cot(0.04, 0.04, 0.8, vlCoc, sx * a * 1.2, C + 0.45, sz * a * 1.2));
    const mai = new THREE.Mesh(new THREE.ConeGeometry(a * 2.1, 0.8, 4), vlRom); mai.position.y = C + 1.2; mai.rotation.y = Math.PI / 4; mai.castShadow = !nhe; mai.userData.phe = true; g.add(mai);
    for (let i = 0; i < 3; i++) g.add(hop(a * 1.4, 0.05, 0.05, vlCoc, 0, 0.5 + i * 0.6, a)); // thang
    return g;
  }
  // TC_D06C2g - Trụ tên: chân đá tròn, 4 cột gỗ, sàn + lan can, cây nỏ lớn trên sàn, mái ngói đỏ nhọn, cờ đỏ (khác Tháp canh mái rơm)
  const vlDaTru = new THREE.MeshLambertMaterial({ color: "#8d8a86" }), vlMaiDo = new THREE.MeshLambertMaterial({ color: "#8a3324" });
  const vlCoDo = new THREE.MeshLambertMaterial({ color: "#d8332a", side: THREE.DoubleSide });
  function taoTru(ct) {
    const g = new THREE.Group(), a = Math.min(ct.rong, ct.sau) * 0.3, C = 2.2;
    g.add(cot(a * 1.5, a * 1.7, 0.6, vlDaTru, 0, 0.3, 0));
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(cot(0.07, 0.09, C - 0.5, vlCoc, sx * a, 0.6 + (C - 0.6) / 2, sz * a));
    g.add(hop(a * 2.8, 0.12, a * 2.8, vlGoSang, 0, C, 0));
    for (const [sx, sz, r2, s2] of [[0, -1, 2.8, 0.07], [0, 1, 2.8, 0.07], [-1, 0, 0.07, 2.8], [1, 0, 0.07, 2.8]]) g.add(hop(a * r2, 0.32, a * s2, vlCoc, sx * a * 1.37, C + 0.22, sz * a * 1.37));
    const no = new THREE.Group(); no.position.set(0, C + 0.3, 0);
    const cung = new THREE.Mesh(new THREE.TorusGeometry(a * 1.1, 0.04, 5, 14, Math.PI), vlCoc); cung.rotation.z = Math.PI; cung.position.z = a * 0.6; no.add(cung);
    no.add(hop(0.1, 0.1, a * 2.2, vlGoSang, 0, 0, 0));
    no.rotation.y = Math.atan2(huongCam.x, huongCam.z); g.add(no);
    g.userData.no = no; g.userData.caoNo = C + 0.3; // TC_D06C2h: dt3d_tru.js quay nỏ về phía người bị bắn, tên bay ra từ đây
    const mai = new THREE.Mesh(new THREE.ConeGeometry(a * 2.2, 0.9, 4), vlMaiDo); mai.position.y = C + 1.05; mai.rotation.y = Math.PI / 4; mai.castShadow = !nhe; mai.userData.phe = true; g.add(mai);
    g.add(cot(0.025, 0.025, 0.8, vlCoc, a * 0.9, C + 1.65, -a * 0.9));
    const co = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.26), vlCoDo); co.position.set(a * 0.9 + 0.21, C + 1.9, -a * 0.9); co.userData.phe = true; g.add(co);
    return g;
  }
  // Đống gạch khi trụ thua (máy chủ xoá sau tru.hongGiay giây): đá vụn + gỗ gãy + khói nhẹ là mảng xám thấp
  function taoGach(ct) {
    const g = new THREE.Group(), a = Math.min(ct.rong, ct.sau) * 0.42;
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12 + bam(ct.id + i, 3) * 0.12), i % 3 ? vlDaTru : vlMaiDo);
      const goc = bam(ct.id, i) * Math.PI * 2, r = bam(i, ct.id) * a;
      m.position.set(Math.cos(goc) * r, 0.08 + bam(i, 5) * 0.25 * (1 - r / a), Math.sin(goc) * r); m.castShadow = !nhe; g.add(m);
    }
    for (let i = 0; i < 4; i++) { const k = cot(0.05, 0.06, 0.9, vlCoc, (bam(i, 9) - 0.5) * a, 0.12, (bam(i, 11) - 0.5) * a); k.rotation.z = Math.PI / 2 - 0.3 + bam(i, 2) * 0.6; k.rotation.y = bam(i, 4) * 3; g.add(k); }
    return g;
  }
  // TC_D03B1 - Kho riêng (Kho gỗ / đá / vàng: lán gỗ mái rơm 2 mái + đống hàng trước cửa nói rõ kho chứa gì;
  // Vựa lương thực: vựa sàn cao trên cột, mái rơm, bao thóc dưới sàn) + Nhà ở (nhà tròn vách đất, mái rơm nón)
  const vlDa = new THREE.MeshLambertMaterial({ color: "#8f8f96" }), vlVang = new THREE.MeshLambertMaterial({ color: "#f2c230" });
  const vlDat = new THREE.MeshLambertMaterial({ color: "#b98a5a" }), vlBao = new THREE.MeshLambertMaterial({ color: "#d8c49a" });
  function maiHai(r, s, c, y) { // mái 2 mái (lăng trụ tam giác) dài theo trục x
    const hinh = new THREE.Shape(); hinh.moveTo(-s / 2, 0); hinh.lineTo(0, c); hinh.lineTo(s / 2, 0); hinh.lineTo(-s / 2, 0);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(hinh, { depth: r, bevelEnabled: false }), vlRom);
    m.rotation.y = Math.PI / 2; m.position.set(-r / 2, y, 0); m.castShadow = !nhe; m.userData.phe = true; return m; // TC_D12C4e: mái nhuộm màu phe
  }
  function dongHang(loai, g, z) { // đống hàng trước cửa kho
    if (loai === "kho_go") for (let i = 0; i < 5; i++) { const k = cot(0.11, 0.11, 0.9, vlCoc, -0.3 + (i % 3) * 0.24 + (i > 2 ? 0.12 : 0), 0.12 + (i > 2 ? 0.2 : 0), z); k.rotation.z = Math.PI / 2; g.add(k); }
    else if (loai === "kho_da" || loai === "kho_vang") for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13 + bam(i, 7) * 0.06), loai === "kho_da" ? vlDa : vlVang);
      m.position.set(-0.3 + (i % 3) * 0.3, 0.12 + (i > 2 ? 0.18 : 0), z + (bam(i, 8) - 0.5) * 0.15); m.castShadow = !nhe; g.add(m);
    }
  }
  function taoKho(ct) {
    const g = new THREE.Group(), r = ct.rong * 0.72, s = ct.sau * 0.62;
    if (ct.loai === "vua_luong_thuc") {
      const C = 0.75;
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1]]) g.add(cot(0.06, 0.07, C, vlCoc, sx * r * 0.42, C / 2, sz * s * 0.42));
      g.add(hop(r, 0.1, s, vlGoSang, 0, C, 0));
      g.add(hop(r * 0.9, 0.7, s * 0.85, vlGoSang, 0, C + 0.4, 0));
      g.add(maiHai(r * 1.15, s * 1.25, 0.75, C + 0.75));
      for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 5), vlBao); b.scale.y = 1.3; b.position.set(-0.3 + i * 0.3, 0.2, 0.05); b.castShadow = !nhe; g.add(b); }
      return g;
    }
    g.add(hop(r, 0.95, s, vlGoSang, 0, 0.48, -0.1));
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(cot(0.06, 0.07, 1.0, vlCoc, sx * r / 2, 0.5, sz * s / 2 - 0.1));
    g.add(hop(0.45, 0.65, 0.04, new THREE.MeshBasicMaterial({ color: "#2a1a10" }), 0, 0.33, s / 2 - 0.08)); // cửa
    g.add(maiHai(r * 1.15, s * 1.3, 0.7, 0.95));
    dongHang(ct.loai, g, s / 2 + 0.3);
    g.rotation.y = gocCua;
    return g;
  }
  function taoNhaO(ct) {
    const g = new THREE.Group(), R = Math.min(ct.rong, ct.sau) * 0.34;
    const vach = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 1.05, 0.85, 12), vlDat); vach.position.y = 0.43; vach.castShadow = vach.receiveShadow = !nhe; g.add(vach);
    const mai = new THREE.Mesh(new THREE.ConeGeometry(R * 1.35, 1.05, 12), vlRom); mai.position.y = 0.85 + 0.5; mai.castShadow = !nhe; mai.userData.phe = true; g.add(mai);
    const cua = hop(0.32, 0.55, 0.05, new THREE.MeshBasicMaterial({ color: "#2a1a10" }), 0, 0.3, R * 1.0); g.add(cua);
    g.add(cot(0.04, 0.04, 0.35, vlCoc, 0, 1.95, 0)); // cọc chóp mái
    g.rotation.y = gocCua;
    return g;
  }
  // TC_D12C3 - NHÀ SINH LÍNH (móng 3 x 3): Trại bộ binh (hàng rào cọc nhọn, nhà dài mái rơm, giá khiên, cờ đỏ), Bãi tập bắn
  // (rào thấp, 2 bia rơm vòng đỏ trắng, lán nhỏ), Chuồng ngựa (chuồng mái 2 mái, rào quây, đống cỏ khô, máng), Trạm Xá (lều vải
  // trắng, cờ chữ thập xanh lá, chum thuốc), Xưởng công thành (lán lớn, bánh xe gỗ, khúc gỗ). Theo mã loại nhà (cau_hinh congTrinh.*.sinh).
  const vlVai = new THREE.MeshLambertMaterial({ color: "#ece6d6", side: THREE.DoubleSide }), vlXanhLa = new THREE.MeshLambertMaterial({ color: "#2f9a4a", side: THREE.DoubleSide });
  const vlBiaDo = new THREE.MeshLambertMaterial({ color: "#c8362c" }), vlCoKhien = new THREE.MeshLambertMaterial({ color: "#2e5aa8" });
  function raoCoc(g, r, s, cao, thua) { // hàng rào cọc quanh móng, chừa lối vào phía trước
    const n = Math.round((r + s) * 2 / thua);
    for (let i = 0; i < n; i++) {
      const t = i / n * 2 * (r + s); let x, z;
      if (t < r) { x = -r / 2 + t; z = -s / 2; } else if (t < r + s) { x = r / 2; z = -s / 2 + (t - r); }
      else if (t < 2 * r + s) { x = r / 2 - (t - r - s); z = s / 2; } else { x = -r / 2; z = s / 2 - (t - 2 * r - s); }
      if (z > s / 2 - 0.01 && Math.abs(x) < 0.45) continue; // lối vào
      g.add(cot(0.045, 0.055, cao, vlCoc, x, cao / 2, z));
      if (cao > 0.6) g.add(new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 5), vlCoc).translateX(x).translateY(cao + 0.07).translateZ(z));
    }
  }
  function coCam(g, x, z, cao, vl) { g.add(cot(0.025, 0.025, cao, vlCoc, x, cao / 2, z)); const co = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.3), vl); co.position.set(x + 0.25, cao - 0.2, z); co.userData.phe = true; g.add(co); }
  function taoNhaSinh(ct) {
    const g = new THREE.Group(), r = ct.rong * 0.92, s = ct.sau * 0.92, L = ct.loai;
    if (L === "trai_bo_binh") {
      raoCoc(g, r, s, 0.75, 0.2);
      g.add(hop(r * 0.62, 0.8, s * 0.4, vlGoSang, 0, 0.4, -s * 0.15));
      g.add(maiHai(r * 0.7, s * 0.52, 0.65, 0.8).translateZ(-s * 0.15));
      g.add(hop(0.4, 0.55, 0.04, new THREE.MeshBasicMaterial({ color: "#2a1a10" }), 0, 0.28, -s * 0.15 + s * 0.2 + 0.01));
      for (let i = 0; i < 3; i++) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 10), i === 1 ? vlBiaDo : vlCoKhien); k.rotation.x = Math.PI / 2; k.position.set(-r * 0.3 + i * 0.34, 0.45, s * 0.2); k.castShadow = !nhe; g.add(k); }
      g.add(hop(1.1, 0.05, 0.05, vlCoc, -r * 0.3 + 0.34, 0.66, s * 0.18));
      coCam(g, r * 0.38, -s * 0.38, 1.9, vlCoDo);
    } else if (L === "bai_tap_ban") {
      raoCoc(g, r, s, 0.35, 0.3);
      for (const [x, z] of [[-r * 0.22, -s * 0.28], [r * 0.24, -s * 0.3]]) {
        g.add(cot(0.04, 0.04, 0.9, vlCoc, x, 0.45, z - 0.08));
        for (let i = 0; i < 3; i++) { const v = new THREE.Mesh(new THREE.CylinderGeometry(0.36 - i * 0.12, 0.36 - i * 0.12, 0.08 + i * 0.01, 14), i % 2 ? vlVai : (i ? vlBiaDo : vlRom)); v.rotation.x = Math.PI / 2; v.position.set(x, 0.75, z); g.add(v); }
      }
      g.add(hop(r * 0.34, 0.6, s * 0.22, vlGoSang, -r * 0.24, 0.3, s * 0.25), maiHai(r * 0.4, s * 0.3, 0.4, 0.6).translateX(-r * 0.24).translateZ(s * 0.25));
      for (let i = 0; i < 4; i++) { const t = cot(0.012, 0.012, 0.7, vlCoc, r * 0.2 + i * 0.07, 0.35, s * 0.28); t.rotation.z = 0.15; g.add(t); } // giá tên
    } else if (L === "chuong_ngua") {
      raoCoc(g, r, s, 0.45, 0.32);
      g.add(hop(r * 0.7, 0.85, s * 0.42, vlGoSang, 0, 0.43, -s * 0.2), maiHai(r * 0.8, s * 0.56, 0.6, 0.85).translateZ(-s * 0.2));
      for (let i = 0; i < 3; i++) g.add(hop(0.04, 0.6, 0.04, vlCoc, -r * 0.2 + i * r * 0.2, 0.3, -s * 0.2 + s * 0.21 + 0.02)); // vách ô chuồng
      const co = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.42, 10), vlRom); co.rotation.z = Math.PI / 2; co.position.set(r * 0.28, 0.28, s * 0.22); co.castShadow = !nhe; g.add(co);
      g.add(hop(0.8, 0.18, 0.24, vlCoc, -r * 0.22, 0.12, s * 0.22)); // máng
    } else if (L === "tram_xa") {
      const leu = new THREE.Mesh(new THREE.ConeGeometry(r * 0.38, 1.5, 8, 1, true), vlVai); leu.position.y = 0.75; leu.castShadow = !nhe; g.add(leu);
      g.add(cot(0.035, 0.035, 1.8, vlCoc, 0, 0.9, 0));
      const cua = new THREE.Mesh(new THREE.CircleGeometry(0.28, 3), new THREE.MeshBasicMaterial({ color: "#3a2a1a" })); cua.position.set(0, 0.26, r * 0.3); cua.rotation.set(-0.35, 0, Math.PI / 2); g.add(cua);
      const coTram = new THREE.Group(); coTram.add(hop(0.5, 0.32, 0.02, vlVai, 0, 0, 0), hop(0.08, 0.24, 0.03, vlXanhLa, 0, 0, 0.01), hop(0.24, 0.08, 0.03, vlXanhLa, 0, 0, 0.01));
      g.add(cot(0.025, 0.025, 1.9, vlCoc, r * 0.36, 0.95, -s * 0.3)); coTram.position.set(r * 0.36 + 0.26, 1.7, -s * 0.3); g.add(coTram);
      for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), vlDat); c.scale.y = 1.25; c.position.set(-r * 0.32 + i * 0.22, 0.15, s * 0.32); c.castShadow = !nhe; g.add(c); }
    } else { // xưởng công thành (và nhà sinh khác chưa có hình riêng)
      g.add(hop(r * 0.8, 1.0, s * 0.5, vlGoSang, 0, 0.5, -s * 0.18), maiHai(r * 0.9, s * 0.62, 0.7, 1.0).translateZ(-s * 0.18));
      const banh = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 6, 12), vlCoc); banh.position.set(r * 0.25, 0.36, s * 0.25); banh.castShadow = !nhe; g.add(banh);
      for (let i = 0; i < 3; i++) { const k = cot(0.1, 0.1, 1.1, vlCoc, -r * 0.25, 0.1 + i * 0.18, s * 0.2 + (i % 2) * 0.12); k.rotation.z = Math.PI / 2; g.add(k); }
    }
    g.rotation.y = gocCua;
    return g;
  }
  const LA_KHO = { kho_go: 1, kho_da: 1, kho_vang: 1, vua_luong_thuc: 1 };
  // TC_D03C - Chòi (Chòi hái lượm / Chòi mỏ): 4 cọc, mái lá 2 mái, không vách (chỗ cất, không phải kho); dưới mái
  // hái lượm: giỏ trái cây đỏ + xiên cá dựng cọc; mỏ: đống đá xám + vài cục vàng + cuốc chim dựng cọc
  const vlLa = new THREE.MeshLambertMaterial({ color: "#7d9a3a" }), vlQua = new THREE.MeshLambertMaterial({ color: "#d8423a" });
  const vlGio = new THREE.MeshLambertMaterial({ color: "#b07a3c" }), vlSat = new THREE.MeshLambertMaterial({ color: "#5c6068" });
  function taoChoi(ct) {
    const g = new THREE.Group(), r = ct.rong * 0.7, s = ct.sau * 0.6, C = 1.15;
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(cot(0.06, 0.08, C, vlCoc, sx * r / 2, C / 2, sz * s / 2));
    g.add(hop(r, 0.08, 0.08, vlCoc, 0, C, -s / 2), hop(r, 0.08, 0.08, vlCoc, 0, C, s / 2));
    const mai = maiHai(r * 1.2, s * 1.35, 0.6, C); mai.material = vlLa; g.add(mai);
    if (ct.loai === "choi_hai_luom") {
      const gio = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.24, 9), vlGio); gio.position.set(-0.15, 0.12, 0.05); gio.castShadow = !nhe; g.add(gio);
      for (let i = 0; i < 6; i++) { const q = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), vlQua); q.position.set(-0.15 + (bam(i, 11) - 0.5) * 0.3, 0.27 + (i > 3 ? 0.07 : 0), 0.05 + (bam(i, 12) - 0.5) * 0.3); g.add(q); }
      const gio2 = gio.clone(); gio2.position.set(0.3, 0.12, -0.15); g.add(gio2);
      const xien = cot(0.025, 0.025, 1.3, vlCoc, r / 2 - 0.12, 0.65, s / 2 + 0.1); xien.rotation.z = 0.12; g.add(xien);
      const mui = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 5), vlSat); mui.position.set(r / 2 - 0.04, 1.36, s / 2 + 0.1); mui.rotation.z = 0.12; g.add(mui);
    } else {
      for (let i = 0; i < 7; i++) {
        const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12 + bam(i, 13) * 0.07), i % 3 === 2 ? vlVang : vlDa);
        m.position.set(-0.3 + (i % 4) * 0.2, 0.12 + (i > 3 ? 0.17 : 0), (bam(i, 14) - 0.5) * 0.35); m.castShadow = !nhe; g.add(m);
      }
      const can = cot(0.03, 0.03, 1.1, vlCoc, r / 2 - 0.1, 0.55, s / 2 + 0.08); can.rotation.z = -0.15; g.add(can);
      const luoi = hop(0.5, 0.06, 0.06, vlSat, r / 2 - 0.18, 1.08, s / 2 + 0.08); luoi.rotation.z = 0.25; g.add(luoi); // lưỡi cuốc chim
    }
    g.rotation.y = gocCua;
    return g;
  }
  // TC_D03B2 - Ruộng: đất luống cày (một ảnh dùng chung) + hàng lúa (InstancedMesh, mỗi ruộng một vật liệu để đổi màu):
  // lúa xanh lớn dần -> chín vàng -> vơi dần theo lượng còn (ruộng của mình) -> gốc rạ thấp khi là bãi đã gặt
  let anhRuong = null;
  const hinhLua = new THREE.ConeGeometry(0.05, 0.55, 4).translate(0, 0.275, 0);
  const MAU_LUA = { mam: new THREE.Color("#6dbb3c"), chin: new THREE.Color("#e8c040"), bai: new THREE.Color("#e2cd86") };
  function taoRuong(ct) {
    const g = new THREE.Group();
    if (!anhRuong) {
      const cv = document.createElement("canvas"); cv.width = 128; cv.height = 128; const c2 = cv.getContext("2d");
      c2.fillStyle = "#8a6038"; c2.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 8; i++) { c2.fillStyle = "#6e4a2a"; c2.fillRect(0, i * 16 + 9, 128, 5); c2.fillStyle = "#a57a4c"; c2.fillRect(0, i * 16 + 3, 128, 3); }
      c2.strokeStyle = "#5b3d22"; c2.lineWidth = 6; c2.strokeRect(0, 0, 128, 128);
      anhRuong = new THREE.CanvasTexture(cv); anhRuong.colorSpace = THREE.SRGBColorSpace;
    }
    const dat = new THREE.Mesh(new THREE.PlaneGeometry(ct.rong * 0.96, ct.sau * 0.96).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: anhRuong }));
    dat.position.y = 0.1; dat.receiveShadow = !nhe; g.add(dat);
    const hang = ct.sau * 2, moiHang = ct.rong * 3, lua = new THREE.InstancedMesh(hinhLua, new THREE.MeshLambertMaterial({ color: MAU_LUA.mam }), hang * moiHang);
    const m4 = new THREE.Matrix4();
    let k = 0;
    for (let i = 0; i < hang; i++) for (let j = 0; j < moiHang; j++) {
      const x = (j + 0.5) / moiHang * ct.rong * 0.9 - ct.rong * 0.45 + (bam(ct.id * 7 + k, 3) - 0.5) * 0.08, z = (i + 0.5) / hang * ct.sau * 0.9 - ct.sau * 0.45;
      lua.setMatrixAt(k++, m4.makeTranslation(x, 0.1, z).multiply(new THREE.Matrix4().makeRotationY(bam(k, 5) * 3)));
    }
    lua.castShadow = !nhe; lua.visible = false;
    g.add(lua);
    g.userData.lua = lua;
    return g;
  }
  function veRuong(h) {
    const lua = h.nha.userData.lua;
    if (!h.ct.xong) { lua.visible = false; return; }
    const { gd, f } = lang.ruongGiaiDoan(h.ct), n = lang.nguonTheoMa(-h.ct.id);
    lua.visible = true;
    lua.material.color.copy(gd === "mam" ? MAU_LUA.mam : gd === "chin" ? MAU_LUA.chin : MAU_LUA.bai);
    lua.scale.y = gd === "mam" ? 0.25 + 0.75 * f : gd === "chin" ? 1 : 0.32;
    const tong = lua.instanceMatrix.count; // chín: vơi dần theo lượng còn (ruộng của mình)
    lua.count = gd === "chin" && n && n.toiDa ? Math.max(1, Math.ceil(tong * n.con / n.toiDa)) : tong;
  }
  // Tường cọc gỗ (TC_D02C): MỘT InstancedMesh cho mọi ô tường (mỗi ô 5 cọc nhọn cụm chữ thập) -> vài
  // trăm ô tường vẫn chỉ 1 lệnh vẽ. Ô đang dựng: cọc mọc dần theo tiến độ.
  const dsTuong = new Map(); // id -> ct
  const hinhCoc = new THREE.LatheGeometry([new THREE.Vector2(0.075, 0), new THREE.Vector2(0.075, 0.82), new THREE.Vector2(0, 1.02)], 6);
  const CHO_COC = [[0, 0], [0.27, 0], [-0.27, 0], [0, 0.27], [0, -0.27]];
  let coc = null, tuongDoi = true;
  const mt = new THREE.Matrix4(), vtT = new THREE.Vector3(), qT = new THREE.Quaternion(), sT = new THREE.Vector3(), vtGay = new THREE.Vector3();
  function veTuong() {
    tuongDoi = false;
    const can = dsTuong.size * CHO_COC.length;
    if (!coc || coc.instanceMatrix.count < can) {
      if (coc) { ctx.canh.remove(coc); coc.dispose(); }
      coc = new THREE.InstancedMesh(hinhCoc, vlCoc, Math.max(100, can * 2));
      coc.castShadow = !nhe; coc.receiveShadow = !nhe; coc.frustumCulled = false;
      ctx.canh.add(coc);
    }
    let k = 0;
    for (const ct of dsTuong.values()) {
      const p = ct.xong ? 1 : Math.max(0.08, ct.tienDo || 0), gay = ct.hongLuc != null; // TC_D06C7b: ô rào bị đánh sập: cọc gãy đổ nghiêng
      ct.hongVe = gay;
      if (!ct.xong) tuongDoi = true;
      CHO_COC.forEach(([dx, dz], j) => {
        const x = ct.x + 0.5 + dx, z = ct.y + 0.5 + dz, cao = (0.95 + bam(ct.x * 31 + ct.y * 17 + j, 4) * 0.35) * (j ? 1 : 1.12);
        vtT.set(x, doCao(x, z) - 0.05, z); sT.set(1, gay ? cao * (0.25 + bam(ct.id + j, 7) * 0.25) : cao * p, 1);
        if (gay) qT.setFromAxisAngle(vtGay.set(Math.cos(j * 1.7 + ct.id), 0, Math.sin(j * 1.7 + ct.id)), 0.9 + bam(j, ct.id) * 0.6);
        coc.setMatrixAt(k++, mt.compose(vtT, qT, sT));
        if (gay) qT.identity();
      });
    }
    coc.count = k; coc.instanceMatrix.needsUpdate = true;
  }
  function themCt(ct) {
    if (dsCt.has(ct.id) || dsTuong.has(ct.id)) return;
    if (ct.loai === "tuong") { dsTuong.set(ct.id, ct); tuongDoi = true; return; }
    const cx = ct.x + ct.rong / 2, cz = ct.y + ct.sau / 2;
    let y = -Infinity; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]) y = Math.max(y, doCao(ct.x + a * ct.rong, ct.y + b * ct.sau));
    const nhom = new THREE.Group(); nhom.position.set(cx, y, cz);
    const mong = new THREE.Group();
    const san = new THREE.Mesh(new THREE.BoxGeometry(ct.rong * 0.96, 0.08, ct.sau * 0.96), vlMong);
    san.position.y = 0.0; san.receiveShadow = !nhe; mong.add(san);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const coc = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.55, 5), vlCoc);
      coc.position.set(a * ct.rong * 0.44, 0.27, b * ct.sau * 0.44); coc.castShadow = !nhe; mong.add(coc);
    }
    nhom.add(mong);
    const nha = ct.loai === "cong" ? taoCong(ct) : ct.loai === "thap_canh" ? taoThap(ct) : /^tru_/.test(ct.loai) ? taoTru(ct) : LA_KHO[ct.loai] ? taoKho(ct) // TC_D06C2g: trụ
      : ct.loai === "nha_o" ? taoNhaO(ct) : ct.loai === "ruong" ? taoRuong(ct) : /^choi_/.test(ct.loai) ? taoChoi(ct)
      : laNhaSinh(ct.loai) ? taoNhaSinh(ct) // TC_D12C3
      : taoLeu(TI_LEU * Math.min(ct.rong, ct.sau) / 2); // TC_D03B1: kho + nhà ở; TC_D03B2: ruộng; TC_D03C: chòi
    nha.position.y = -0.05; nhom.add(nha);
    if (opt.mauPhe) nhuomNhom(nha, opt.mauPhe(ct.cuaMinh === false ? ct.chu : null), opt.doMai); // TC_D12C4e: mái / vải lều / cờ màu phe của chủ
    nhom.userData.congTrinh = ct;
    ctx.canh.add(nhom);
    const h = { ct, nhom, nha, mong, nay: 0, laRuong: ct.loai === "ruong" };
    dsCt.set(ct.id, h);
    datTienDo(h);
  }
  function datTienDo(h) {
    const p = h.ct.xong ? 1 : h.ct.tienDo;
    h.nha.visible = p > 0.02;
    if (h.laRuong) { h.nha.scale.set(0.75 + 0.25 * p, 1, 0.75 + 0.25 * p); veRuong(h); } // ruộng phẳng: không kéo cao theo tiến độ
    else h.nha.scale.set(0.75 + 0.25 * p, Math.max(0.02, p), 0.75 + 0.25 * p);
    h.mong.visible = !h.ct.xong;
  }
  let datNguoi = () => {}; // TC_D06C7a
  if (lang) {
    for (const ct of lang.congTrinh) themCt(ct);
    lang.nghe(su => {
      if (su.loai === "cong_trinh") themCt(su.ct);
      if (su.loai === "xay_xong") { const h = dsCt.get(su.ct.id); if (h) { datTienDo(h); h.nay = 0.5; } else if (dsTuong.has(su.ct.id)) tuongDoi = true; }
      if (su.loai === "bo_cong_trinh") { // TC_D02C: cổng đè lên tường
        if (dsTuong.delete(su.ct.id)) tuongDoi = true;
        const h = dsCt.get(su.ct.id); if (h) { ctx.canh.remove(h.nhom); dsCt.delete(su.ct.id); }
      }
    });
    // TC_D06C7a: cổng mở khi có người (của mình + của bạn, nguoiThem) đứng cách ô cổng không quá MO_CACH ô, đóng khi đi qua
    const MO_CACH = 1.4, MO_GOC = 1.45, MO_NHANH = 5;
    let nguoiThem = () => [];
    const kcO = (ct, x, z) => Math.hypot(Math.max(ct.x - x, 0, x - ct.x - ct.rong), Math.max(ct.y - z, 0, z - ct.y - ct.sau));
    const coNguoiGan = ct => lang.donVi.some(d => kcO(ct, d.x, d.z) <= MO_CACH) || nguoiThem().some(d => kcO(ct, d.x, d.z) <= MO_CACH);
    function moCong(h, dt) {
      const muon = coNguoiGan(h.ct) ? 1 : 0;
      if (h.mo === undefined) h.mo = 0;
      if (Math.abs(h.mo - muon) < 0.001) return;
      h.mo += Math.sign(muon - h.mo) * Math.min(Math.abs(muon - h.mo), dt * MO_NHANH * (muon ? 1 : 0.6)); // mở nhanh, đóng chậm hơn
      const k = h.mo * h.mo * (3 - 2 * h.mo); // êm đầu êm cuối
      for (const c of h.nha.userData.canh) c.canh.rotation.y = c.s * MO_GOC * k;
    }
    datNguoi = f => { nguoiThem = f || (() => []); };
    let demRuong = 0;
    ctx.moiKhung((dt, t) => { // TC_D06C2d: thêm t (nhà sụp rung theo thời gian; trước đây t chưa khai báo -> lỗi mỗi khung khi phá hủy)
      if (tuongDoi) veTuong();
      const veLaiRuong = (demRuong += dt) >= 0.25;
      if (veLaiRuong) { demRuong = 0; for (const c of dsTuong.values()) if (!!c.hongVe !== (c.hongLuc != null)) { tuongDoi = true; break; } } // TC_D06C7b
      for (const h of dsCt.values()) {
        if (h.ct.hongLuc != null) { // TC_D06C2g: trụ thua -> đống gạch (lõi bỏ công trình khi máy chủ xoá)
          if (!h.gach) { h.gach = taoGach(h.ct); h.nhom.add(h.gach); h.nha.visible = false; h.mong.visible = false; }
          continue;
        }
        if (h.nha.userData.canh && h.ct.xong && h.ct.phaHuyLuc == null) moCong(h, dt); // TC_D06C7a
        if (!h.ct.xong) datTienDo(h);
        else if (h.ct.phaHuyLuc != null) {
          const con = Math.max(0, 30000 - (lang.bayGio() - h.ct.phaHuyLuc));
          const p = con / 30000;
          h.nha.visible = p > 0;
          h.mong.visible = p > 0;
          h.nha.scale.setScalar(0.42 + p * 0.58);
          h.nha.rotation.z = Math.sin(t * 18 + h.ct.id) * (1 - p) * 0.16;
          h.nha.position.y = -0.05 - (1 - p) * 0.25;
          if (p <= 0) { ctx.canh.remove(h.nhom); dsCt.delete(h.ct.id); }
        }
        else if (h.nay > 0) { h.nay = Math.max(0, h.nay - dt); const k = 1 + Math.sin((0.5 - h.nay) / 0.5 * Math.PI) * 0.12; h.nha.scale.set(k, h.laRuong ? 1 : k, k); }
        else if (h.laRuong && veLaiRuong) veRuong(h); // TC_D03B2: lúa lớn / chín / vơi / bãi theo giờ thật
      }
    });
  }

  // Ruộng: tấm phẳng sát đất, luống cày vẽ bằng canvas ('mam' = có mầm xanh). TC_D03: vòng đời ruộng
  for (const r of banDo.ruong || []) {
    const cv = document.createElement("canvas"); cv.width = 128; cv.height = 128; const g = cv.getContext("2d");
    g.fillStyle = "#8a6038"; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 8; i++) { g.fillStyle = "#6e4a2a"; g.fillRect(0, i * 16 + 9, 128, 5); g.fillStyle = "#a57a4c"; g.fillRect(0, i * 16 + 3, 128, 3); }
    if (r.mam) for (let i = 0; i < 90; i++) { g.fillStyle = bam(i, 9) < 0.5 ? "#7cc24a" : "#5ea83a"; g.beginPath(); g.ellipse(bam(i, 5) * 128, Math.floor(bam(i, 6) * 8) * 16 + 4, 3, 2, 0, 0, 7); g.fill(); }
    g.strokeStyle = "#5b3d22"; g.lineWidth = 6; g.strokeRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const tam = new THREE.Mesh(new THREE.PlaneGeometry(r.rong, r.dai).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: t }));
    tam.position.set(r.x, 0.13, r.z); tam.rotation.y = THREE.MathUtils.degToRad(r.goc || 0); tam.receiveShadow = !nhe;
    ctx.canh.add(tam);
  }

  // Trang trí
  const boTrangTri = {};
  for (const t of banDo.trangTri || []) {
    if (!boTrangTri[t.mo]) boTrangTri[t.mo] = new moHinh.BoNhieuBan(t.mo, 8);
    const y = t.mo.startsWith("water") ? diaHinh.MUC_NUOC : doCao(t.x, t.z);
    boTrangTri[t.mo].them(t.x, y, t.z, t.ti, t.goc);
  }

  // Lửa trại: củi + ngọn lửa phát sáng + đèn chập chờn
  const lua = new THREE.Group();
  if (banDo.lua) {
    const cui = moHinh.mauGoc.resource_lumber;
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(cui.geometry, moHinh.vatLieu); m.scale.setScalar(0.9); m.rotation.y = i * Math.PI / 3; m.castShadow = !nhe; lua.add(m); }
    const ngon = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.6, 7).translate(0, 0.3, 0), new THREE.MeshBasicMaterial({ color: "#ffb03a" }));
    const loi = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.36, 7).translate(0, 0.18, 0), new THREE.MeshBasicMaterial({ color: "#fff2a8" }));
    ngon.position.y = loi.position.y = 0.1; lua.add(ngon, loi);
    let den = null;
    if (!nhe) { den = new THREE.PointLight("#ff9a3a", 4, 6, 1.6); den.position.y = 0.9; lua.add(den); }
    lua.position.set(banDo.lua.x, doCao(banDo.lua.x, banDo.lua.z), banDo.lua.z);
    ctx.canh.add(lua);
    ctx.moiKhung((dt, t) => {
      const nhap = 1 + Math.sin(t * 13) * 0.08 + Math.sin(t * 7.3) * 0.06;
      ngon.scale.set(1, nhap, 1); loi.scale.set(1, 2 - nhap, 1);
      if (den) den.intensity = 5 + Math.sin(t * 11) * 1.2 + Math.sin(t * 17) * 0.8;
    });
  }
  // TC_D06C2f: chạm hàng rào (tường cọc gỗ) — cọc nằm trong 1 InstancedMesh nên không có nhóm riêng: bắn tia vào cọc
  // (mỗi ô 5 cọc liền nhau, cùng thứ tự với vòng lặp veTuong), không trúng cọc thì xét ô đất dưới tia
  const chonTuong = tia => {
    if (coc && coc.count) {
      const t = tia.intersectObject(coc, false)[0];
      if (t && t.instanceId != null) { const ct = [...dsTuong.values()][Math.floor(t.instanceId / CHO_COC.length)]; if (ct) return ct; }
    }
    const d = diaHinh.matDat && tia.intersectObject(diaHinh.matDat, false)[0];
    if (d) { const x = Math.floor(d.point.x), y = Math.floor(d.point.z); for (const ct of dsTuong.values()) if (ct.x === x && ct.y === y) return ct; }
    return null;
  };
  return { leu, lua, hinhCt: id => dsCt.get(id) || null,
    capNhatMauPhe(chu) {
      if (!opt.mauPhe) return;
      if (banDo.leu && !chu) nhuomNhom(leu, opt.mauPhe(null), opt.doMai);
      for (const h of dsCt.values()) {
        const c = h.ct.cuaMinh === false ? h.ct.chu : null;
        if (!chu || c === chu) nhuomNhom(h.nha, opt.mauPhe(c), opt.doMai);
      }
    },
    datNguoiQuaCong: f => datNguoi(f), // TC_D06C7a: người của bạn (ngoài lang.donVi) cũng mở cổng
    diemTuong: ct => (ct && dsTuong.has(ct.id) ? { x: ct.x + 0.5, z: ct.y + 0.5, r: 0.8 } : null), // điểm cho đèn chiếu
    chon: tia => {
      const ctN = [...dsCt.values()].map(h => h.nhom), hs0 = ctN.length ? tia.intersectObjects(ctN, true) : [];
      if (!hs0.length) return chonTuong(tia);
      for (const x of hs0) {
        let o = x.object;
        while (o && !o.userData.congTrinh) o = o.parent;
        if (o && o.userData.congTrinh) return o.userData.congTrinh;
      }
      return chonTuong(tia);
    } };
}
// 01/11/2026 17:53 - BƯỚC: TC_D06C1 giao diện công trình + trạng thái phá hủy
// 05/11/2026 - BƯỚC: TC_D06C2d (sửa lỗi t chưa khai báo ở hiệu ứng nhà sụp)
// 07/11/2026 23:5x - BƯỚC: TC_D06C7a (cổng mở khi có người đi qua)
// 08/11/2026 - BƯỚC: TC_D06C7b (ô rào bị đánh sập: cọc gãy)
// 03/12/2026 22:01 - BƯỚC: TC_D12C4e (nhuộm màu phe mái nhà / vải lều / cờ theo chủ công trình)
// 05/12/2026 09:12 - BƯỚC: TC_D12C4e2 (capNhatMauPhe đổi màu sống mái nhà / vải lều / cờ)
