// ================================================================
// FILE: dt/3d/dt3d_linh_that.js  (ES module) - PHẦN VẼ 3D: LÍNH TỈ LỆ NGƯỜI THẬT (Thung Lũng + trang xem thử)
// CHỨC NĂNG (TC_D12C2; đặc tả repo_rieng dau_truong_tri_thuc/dac_ta_quan.md mục 8):
//   Đồ hoạ Đầy đủ: lính là người thật khung xương Mixamo (dùng chung cách dựng của tướng: dt3d_tuong.js), động tác lính
//   ở dong_tac_linh.glb, vũ khí gắn xương tay, kị binh = ngựa (có xương, động tác riêng) + người ngồi trên yên.
//   Đồ hoạ Nhẹ: KHÔNG dựng ở đây (cua() trả undefined) -> bộ nhân vật vẽ chibi KayKit như cũ (người dùng 01/12/2026).
//   Mọi tên file, động tác, cỡ, vũ khí nằm trong sổ du_lieu/linh.json (không viết trong mã: LUAT_DAU_TRUONG.md luật 3).
//   File nặng tải qua taiTep (dt3d_luu_san.js), mỗi file đọc MỘT lần; chưa tải xong thì lính chưa hiện (luật 4, không hình tạm).
// HÀM KHAI RA:
//   taoLinhThat({ ctx, so, dongTac, taiTep, nhe, cauHinh }) -> lt = {
//     cua(loai, thoiKy) -> undefined (Nhẹ / loại không có hình) | { glb, mau, bd } | Promise<{ glb, mau, bd } | null>
//                          (đối số thứ 4 của boNv.tao; bd = lt để bộ nhân vật gọi bd.tao / bd.tocChan / bd.muc)
//     tao(glb, mau, mauPhe?) -> hình { vo, goc, cao, dien(kieu, khiXong), capNhat(dt), tocChan(kieu) }
//                          (TC_D12C4e: mauPhe "#rrggbb" = nhuộm vùng áo theo màu phe của chủ, dt3d_mau_phe.js)
//     tocChan(kieu), muc() -> { dayDu }, tepCanTai() -> [tên file] (cho tải nền), so }
//   so = linh.json đã đọc; dongTac = gltf dong_tac_linh.glb; taiTep(tep) -> Promise<gltf>
// BƯỚC: TC_D12C2 - NGÀY: 01/12/2026
// ================================================================
import * as THREE from "three";
import { clone as nhanBanXuong } from "../../thu_vien/three/utils/SkeletonUtils.js";
import { taoBoTuong } from "./dt3d_tuong.js";
import { ganTuiTen } from "./dt3d_mui_ten.js"; // TC_D12C4b
import { nhuomVatLieu } from "./dt3d_mau_phe.js"; // TC_D12C4e

// dự phòng khi cau_hinh.json thiếu banDo.linh (Quản trị sửa được): dayDu = số lính chạy hoạt ảnh mỗi khung (điện thoại / máy tính)
const MAC_DINH = { dayDu: 16, dayDuMayTinh: 40, tocDi: 0.77, tocChay: 1.58, tocNguaDi: 0.55, tocNguaPhi: 2.2 };
const LAP = new Set(["dung", "nghi", "di", "chay", "khap", "thu"]);

export function taoLinhThat({ ctx, so, dongTac, taiTep, nhe, cauHinh }) {
  const S = Object.assign({}, MAC_DINH, ((cauHinh || {}).banDo || {}).linh || {});
  const boTuong = taoBoTuong(ctx, dongTac);
  const daCo = new Map(), dangTai = new Map();
  function tai(tep) {
    if (daCo.has(tep)) return Promise.resolve(daCo.get(tep));
    if (!dangTai.has(tep)) dangTai.set(tep, taiTep(tep).then(g => { daCo.set(tep, g); return g; }, e => { dangTai.delete(tep); throw e; }));
    return dangTai.get(tep);
  }
  // mẫu = loại + thời kỳ (+ mẫu người); mọi file mẫu cần
  function mau(loai, thoiKy) {
    const l = so.loai[loai];
    if (!l) return null;
    let mn = so.thoiKy[thoiKy || "do_da"] || so.thoiKy.do_da;
    if (mn === "@tienSu") mn = so.tienSu;
    const nguoi = so.nguoi[mn];
    if (!nguoi) return null;
    const vk = l.vuKhi ? so.vuKhi[l.vuKhi] : null, ngua = l.ngua ? so.ngua[l.ngua] : null;
    const tep = [nguoi.tep, vk && vk.tep, ngua && ngua.tep].filter(Boolean);
    return { ma: loai + "|" + mn, loai, l, nguoi, vk, ngua, tep };
  }
  const boMau = new Map();
  function cua(loai, thoiKy) {
    if (nhe) return undefined;
    const m = mau(loai, thoiKy);
    if (!m) return undefined;
    if (!boMau.has(m.ma)) boMau.set(m.ma, m);
    const mm = boMau.get(m.ma);
    if (mm.tep.every(t => daCo.has(t))) return { glb: daCo.get(mm.nguoi.tep), mau: mm, bd: lt };
    return Promise.all(mm.tep.map(tai)).then(() => ({ glb: daCo.get(mm.nguoi.tep), mau: mm, bd: lt }), () => null);
  }

  // ---- vũ khí: file .glb (thân theo +Y) hoặc dựng bằng mã; gốc ở chỗ cầm (tỉ lệ `nam` tính từ đầu dưới)
  const vlGo = new Map();
  const vlMau = c => { if (!vlGo.has(c)) vlGo.set(c, new THREE.MeshLambertMaterial({ color: c })); return vlGo.get(c); };
  function dungVuKhi(vk) {
    let o;
    if (vk.tep) {
      o = daCo.get(vk.tep).scene.clone(true);
    } else if (vk.dung === "cung") { // cung gỗ: thân cong + dây
      o = new THREE.Group();
      const cong = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, -0.5, 0), new THREE.Vector3(0, 0, 0.32), new THREE.Vector3(0, 0.5, 0));
      o.add(new THREE.Mesh(new THREE.TubeGeometry(cong, 12, 0.028, 5), vlMau(vk.mau || "#8a5a2b")));
      const quan = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.16, 6), vlMau("#4a3220")); quan.position.z = 0.16; o.add(quan);
      o.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -0.5, 0), new THREE.Vector3(0, 0.5, 0)]), new THREE.LineBasicMaterial({ color: "#e8dcc0" })));
    } else if (vk.dung === "giao") { // giáo cán gỗ, mũi đá ghè
      o = new THREE.Group();
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1, 6), vlMau(vk.mau || "#7a5230"));
      const mui = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 5), vlMau("#6d6a64")); mui.position.y = 0.56;
      o.add(can, mui);
    } else return null;
    // đo dài theo Y, dời chỗ cầm về gốc, thu về chiều dài muốn (ô)
    const hop = new THREE.Box3().setFromObject(o), dai = Math.max(1e-4, hop.max.y - hop.min.y);
    const bo = new THREE.Group(), trong = new THREE.Group();
    trong.add(o); o.position.y -= hop.min.y + dai * (vk.nam || 0);
    // 02/12/2026 (người dùng: "rìu vẫn xa tay, khoảng cách nắm tay và thân rìu bằng một cánh tay"): trục cán trong file
    // không nằm ở x = z = 0 (riu_da.glb lệch ~13 cm) -> dời theo tâm phần dưới (30% dưới = cán, gần chỗ cầm), cán đi qua gốc
    const tc = tamCan(vk.tep || vk.dung, o, hop.min.y, dai);
    o.position.x -= tc.x; o.position.z -= tc.y;
    trong.scale.setScalar((vk.dai || 0.5) / dai);
    const r = vk.xoay || [0, 0, 0]; trong.rotation.set(r[0] * Math.PI / 180, r[1] * Math.PI / 180, r[2] * Math.PI / 180);
    bo.add(trong);
    bo.traverse(c => { if (c.isMesh) { c.castShadow = !nhe; c.frustumCulled = false; } });
    return bo;
  }
  // tâm (x, z) của cán: hộp bao các đỉnh nằm ở 30% dưới của vũ khí (gần chỗ cầm; đo một lần mỗi loại)
  const boTamCan = new Map();
  function tamCan(ma, o, y0, dai) {
    if (boTamCan.has(ma)) return boTamCan.get(ma);
    const hc = new THREE.Box3(), v = new THREE.Vector3();
    o.updateWorldMatrix(true, true);
    const mGoc = new THREE.Matrix4().copy(o.matrixWorld).invert(), m = new THREE.Matrix4();
    o.traverse(c => {
      if (!c.isMesh) return;
      const p = c.geometry.attributes.position; m.multiplyMatrices(mGoc, c.matrixWorld);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); if (v.y <= y0 + dai * 0.3) hc.expandByPoint(v); }
    });
    const tc = hc.isEmpty() ? new THREE.Vector2() : new THREE.Vector2((hc.min.x + hc.max.x) / 2, (hc.min.z + hc.max.z) / 2);
    boTamCan.set(ma, tc);
    return tc;
  }
  function ganTay(goc, ten, vatTheGioi) {
    const xuong = goc.getObjectByName("mixamorig" + ten) || goc.getObjectByName("mixamorig:" + ten);
    if (!xuong) return;
    goc.updateWorldMatrix(true, true);
    const s = new THREE.Vector3(); xuong.getWorldScale(s);
    vatTheGioi.scale.divideScalar(s.x || 1); // vật đo theo ô thế giới; xương đã co theo tỉ lệ người
    xuong.add(vatTheGioi);
  }
  // ---- vũ khí MỘT TAY nằm TRONG NẮM TAY (02/12/2026, người dùng: "bộ binh cầm vũ khí cách xa"): trước đây gốc vũ khí đặt ở
  // khớp cổ tay -> cán hở khỏi bàn tay. Nay tính nắm tay từ chính xương ngón (vị trí gốc ngón không đổi theo động tác):
  //   f = cổ tay -> gốc ngón giữa; a = ngón út -> ngón trỏ (cán chạy dọc theo đây, đầu vũ khí phía ngón cái);
  //   n = phía lòng bàn tay (phía ngón cái). Cán nằm dưới đốt ngón đầu, lưỡi quay theo f (hướng nắm đấm, như cầm búa).
  //   vk.lechNam = [dọc f, dọc n] (tỉ lệ dài bàn tay) chỉnh tay trong linh.json nếu cần; vk.xoayCan = độ xoay quanh cán.
  function ganNamTay(goc, ben, vk, vat) {
    const xuong = tim(goc, ben + "Hand"), giua = tim(goc, ben + "HandMiddle1"), tro = tim(goc, ben + "HandIndex1"), ut = tim(goc, ben + "HandPinky1"), cai = tim(goc, ben + "HandThumb1");
    if (!xuong || !giua || !tro || !ut) return ganTay(goc, ben + "Hand", vat);
    const L = giua.position.length() || 1, f = giua.position.clone().normalize();
    const a = new THREE.Vector3().subVectors(tro.position, ut.position); a.addScaledVector(f, -a.dot(f)).normalize();
    const n = new THREE.Vector3().crossVectors(f, a);
    if (cai && cai.position.dot(n) < 0) n.negate();
    const lech = vk.lechNam || [0.3, 0.32];
    goc.updateWorldMatrix(true, true);
    const s = new THREE.Vector3(); xuong.getWorldScale(s);
    vat.scale.divideScalar(s.x || 1);
    vat.position.copy(giua.position).addScaledVector(f, L * lech[0]).addScaledVector(n, L * lech[1]);
    const x = new THREE.Vector3().crossVectors(a, f).normalize(), z = new THREE.Vector3().crossVectors(x, a);
    vat.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, a, z));
    if (vk.xoayCan) vat.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(TRUC_Y, vk.xoayCan * Math.PI / 180));
    xuong.add(vat);
  }

  // ---- vũ khí BÁM HAI TAY (02/12/2026, người dùng: "cung phải để dọc, dây cung kéo vào trong lòng lính"; "kỵ binh đánh,
  // lính cần cầm thương đâm"): gắn cứng vào một xương tay thì cổ tay xoay theo động tác làm vũ khí lệch. Thay vào đó mỗi lần
  // tua động tác đặt lại vũ khí theo vị trí hai lòng bàn tay (trong hệ toạ độ người, gốc người đã co theo cỡ):
  //   huong "tay_kia": giáo / thương nằm trên đường từ tay cầm tới tay kia (như cầm lưỡi lê hai tay)
  //   cung: thân cung luôn DỌC ở tay cầm cung, mặt cong quay theo hướng ngắm (ngực -> tay cầm cung, nằm ngang);
  //         dây cung: giữa dây bám tay kéo khi tay ấy ở sau thân cung (đang giương) + mũi tên; không thì dây thẳng.
  const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3(), qA = new THREE.Quaternion(), mA = new THREE.Matrix4(), TRUC_Y = new THREE.Vector3(0, 1, 0);
  function tim(goc, ten) { return goc.getObjectByName("mixamorig" + ten) || goc.getObjectByName("mixamorig:" + ten); }
  function long(goc, ben, ra) { // lòng bàn tay (giữa cổ tay và gốc ngón giữa), toạ độ trong goc
    const a = tim(goc, ben + "Hand"), b = tim(goc, ben + "HandMiddle1");
    (b || a).updateWorldMatrix(true, false);
    a.getWorldPosition(ra); if (b) ra.add(b.getWorldPosition(vC)).multiplyScalar(0.5);
    return goc.worldToLocal(ra);
  }
  function ganHaiTay(nguoi, vk) {
    const goc = nguoi.goc, s = goc.scale.x || 1, benCam = vk.tay === "trai" ? "Left" : "Right", benKia = benCam === "Left" ? "Right" : "Left";
    if (!tim(goc, benCam + "Hand") || !tim(goc, benKia + "Hand")) return null;
    const pCam = new THREE.Vector3(), pKia = new THREE.Vector3(), huong = new THREE.Vector3(0, 0, 1);
    let vat, capNhat;
    if (vk.dung === "cung") {
      const L = vk.dai || 0.62, d = L * 0.13, vl = vlMau(vk.mau || "#8a5a2b");
      vat = new THREE.Group();
      const cong = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, -L / 2, -d), new THREE.Vector3(0, 0, d), new THREE.Vector3(0, L / 2, -d));
      vat.add(new THREE.Mesh(new THREE.TubeGeometry(cong, 12, L * 0.022, 5), vl));
      const day = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, L / 2, -d), new THREE.Vector3(0, 0, -d), new THREE.Vector3(0, -L / 2, -d)]);
      vat.add(new THREE.Line(day, new THREE.LineBasicMaterial({ color: "#efe6cf" })));
      const ten = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, 1)]), new THREE.LineBasicMaterial({ color: "#5a3a1c" }));
      vat.add(ten);
      const pDay = day.attributes.position, pTen = ten.geometry.attributes.position, nguc = new THREE.Vector3();
      let keoTruoc = false; // TC_D12C4b: dây đang kéo -> thả = lúc NHẢ TÊN: gọi nguoi.khiNha(vị trí cung, thế giới) để mũi tên bay ra đúng lúc
      capNhat = () => {
        long(goc, benCam, pCam); long(goc, benKia, pKia);
        const ng = tim(goc, "Spine2"); ng.updateWorldMatrix(true, false); goc.worldToLocal(ng.getWorldPosition(nguc));
        vA.subVectors(pCam, nguc).setY(0);
        if (vA.lengthSq() * s * s > 0.0025) huong.copy(vA.normalize()); // tay cầm cung đưa ra xa ngực: hướng ngắm
        vat.position.copy(pCam);
        mA.makeBasis(vB.crossVectors(TRUC_Y, huong).normalize(), TRUC_Y, huong); vat.quaternion.setFromRotationMatrix(mA);
        // tay kéo trong hệ của cung (đơn vị thế giới)
        vC.subVectors(pKia, pCam).multiplyScalar(s).applyQuaternion(qA.copy(vat.quaternion).invert());
        const keo = vC.z < -d * 0.3 && vC.z > -L * 0.9 && Math.abs(vC.y) < L * 0.3 && Math.abs(vC.x) < L * 0.3;
        if (keo) pDay.setXYZ(1, vC.x, vC.y, vC.z); else pDay.setXYZ(1, 0, 0, -d);
        pDay.needsUpdate = true;
        ten.visible = keo;
        if (keo) { pTen.setXYZ(0, vC.x, vC.y, vC.z); pTen.setXYZ(1, 0, 0, d + L * 0.12); pTen.needsUpdate = true; }
        if (keoTruoc && !keo && nguoi.khiNha) { vat.updateWorldMatrix(true, false); nguoi.khiNha(vat.getWorldPosition(new THREE.Vector3())); }
        keoTruoc = keo;
      };
    } else {
      vat = dungVuKhi(Object.assign({}, vk, { xoay: [0, 0, 0] }));
      if (!vat) return null;
      capNhat = () => {
        long(goc, benCam, pCam); long(goc, benKia, pKia);
        vA.subVectors(pKia, pCam);
        if (vA.lengthSq() * s * s > 0.0025) huong.copy(vA.normalize()); // hai tay quá gần: giữ hướng cũ
        vat.position.copy(pCam); vat.quaternion.setFromUnitVectors(TRUC_Y, huong);
      };
    }
    vat.scale.setScalar(1 / s); // vật dựng theo ô thế giới, người đã co
    vat.traverse(c => { if (c.isMesh) { c.castShadow = !nhe; c.frustumCulled = false; } else if (c.isLine) c.frustumCulled = false; });
    goc.add(vat);
    capNhat();
    return capNhat;
  }

  // ---- ngựa: mỗi con một bản sao xương + bộ trộn động tác riêng
  function dungNgua(cfg) {
    const g = daCo.get(cfg.tep);
    const goc = nhanBanXuong(g.scene);
    goc.traverse(o => { if (o.isMesh) { o.castShadow = !nhe; o.frustumCulled = false; } });
    const hop = new THREE.Box3().setFromObject(goc), dai = Math.max(hop.max.x - hop.min.x, hop.max.z - hop.min.z) || 1;
    goc.scale.setScalar((cfg.dai || 1.25) / dai);
    const hop2 = new THREE.Box3().setFromObject(goc); goc.position.y -= hop2.min.y;
    const tron = new THREE.AnimationMixer(goc), dt = {};
    for (const c of g.animations) dt[c.name] = tron.clipAction(c);
    let dang = null, kieuDang = null;
    function dien(kieu) {
      const ten = (cfg.dongTac || {})[kieu] || (cfg.dongTac || {}).dung, a = dt[ten];
      if (!a || kieuDang === kieu) return;
      const lap = LAP.has(kieu);
      a.reset(); a.setLoop(lap ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = false; a.play();
      if (dang && dang !== a) a.crossFadeFrom(dang, 0.2, false);
      dang = a; kieuDang = kieu;
      if (!lap) tron.addEventListener("finished", function xong(e) { if (e.action === a) { tron.removeEventListener("finished", xong); kieuDang = null; dien("dung"); } });
    }
    dien("dung");
    return { goc, dien, capNhat: d => tron.update(d) };
  }

  // ---- dựng một lính
  function tao(glb, m, mauPhe) {
    const l = m.l, bang = {};
    for (const [kieu, clip] of Object.entries(so.bo[l.bo] || {}))
      bang[kieu] = clip === "@cuoi" ? { clip: "Cuoi", lap: true } : clip === "@cuoiDanh" ? { clip: "CuoiDanh", lap: false } : { clip, lap: LAP.has(kieu) };
    const nguoi = boTuong.tao(glb, { bangRieng: bang, theCuoi: m.ngua ? (m.ngua.theCuoi || true) : false, cuoiDanh: l.cuoiDanh }, l.cao || 0.95);
    ctx.canh.remove(nguoi.vo);
    // TC_D12C4e + TC_D12C4e2: nhuộm vùng áo theo màu phe của chủ (sổ linh.json nguoi.<mẫu>.nhuom); chỉ lưới người, không vũ khí / ngựa; doiMauPhe đổi sống
    const doiMauPhe = hex => {
      if (!m.nguoi.nhuom) return;
      nguoi.goc.traverse(o => {
        if (!o.isMesh) return;
        if (!o.userData.vlGocPhe && o.material && o.material.map) o.userData.vlGocPhe = o.material;
        if (o.userData.vlGocPhe) o.material = hex ? nhuomVatLieu(o.userData.vlGocPhe, m.nguoi.nhuom, hex) : o.userData.vlGocPhe;
      });
    };
    if (m.nguoi.nhuom) doiMauPhe(mauPhe || null);
    if (m.vk && (m.vk.dung === "cung" || m.vk.huong === "tay_kia")) { // bám hai tay, đặt lại sau mỗi lần tua động tác
      const theoTay = ganHaiTay(nguoi, m.vk);
      if (theoTay) { const cn = nguoi.capNhat; nguoi.capNhat = d => { cn(d); theoTay(); }; }
    } else if (m.vk) { const v = dungVuKhi(Object.assign({}, m.vk, { xoay: [0, 0, 0] })); if (v) ganNamTay(nguoi.goc, m.vk.tay === "trai" ? "Left" : "Right", m.vk, v); }
    if (l.tuiTen && so.tuiTen) ganTuiTen(tim(nguoi.goc, so.tuiTen.xuong || "Spine2"), so.tuiTen); // TC_D12C4b: túi tên sau lưng cung binh
    if (!m.ngua) return Object.assign(nguoi, { tocChan: k => (k === "chay" ? S.tocChay : S.tocDi) * nguoi.cao, doiMauPhe });
    // kị binh: ngựa + người trên yên
    const vo = new THREE.Group(), ngua = dungNgua(m.ngua);
    vo.add(ngua.goc);
    const yen = m.ngua.yen || [0, 0.6, 0];
    // 02/12/2026 (người dùng: "khi chạy, người đang bị cố định trong khi mình ngựa nhấp nhô"): người ngồi trong nhóm `lung`
    // bám xương lưng ngựa (Torso): mỗi khung lấy độ lệch của xương ấy so với lúc ngựa đứng yên, áp cho cả người (nhấp nhô + chúi)
    const lung = new THREE.Group(); lung.matrixAutoUpdate = false; vo.add(lung);
    nguoi.vo.position.set(yen[0], yen[1], yen[2]); lung.add(nguoi.vo);
    const xLung = ngua.goc.getObjectByName(m.ngua.xuongLung || "Torso");
    const mNghi = new THREE.Matrix4(), mG = new THREE.Matrix4(), mGi = new THREE.Matrix4(), mX = new THREE.Matrix4();
    const lungNgua = () => { // vị trí xương lưng trong hệ ngua.goc
      ngua.goc.updateMatrix(); ngua.goc.updateMatrixWorld(true);
      return mX.copy(ngua.goc.matrixWorld).invert().multiply(xLung.matrixWorld);
    };
    if (xLung) { ngua.capNhat(0); mNghi.copy(lungNgua()).invert(); }
    function theoLung() {
      if (!xLung) return;
      mG.copy(ngua.goc.matrix); mGi.copy(mG).invert();
      lung.matrix.copy(mG).multiply(lungNgua()).multiply(mNghi).multiply(mGi); // G · (lưng bây giờ · lưng lúc đứng⁻¹) · G⁻¹
      lung.matrixWorldNeedsUpdate = true;
    }
    return {
      vo, goc: nguoi.goc, cao: nguoi.cao + yen[1],
      // đánh: ngựa đứng / đi tiếp, người ngồi đâm thương (CuoiDanh); kiểu khác người ngồi yên
      dien(kieu, khiXong) { ngua.dien(kieu === "chem" ? "dung" : kieu); nguoi.dien(kieu === "chem" ? "chem" : "dung"); if (khiXong) setTimeout(khiXong, 600); },
      capNhat(d) { ngua.capNhat(d); theoLung(); nguoi.capNhat(d); }, doDai: k => nguoi.doDai(k),
      tocChan: k => (k === "chay" ? S.tocNguaPhi : S.tocNguaDi) * (m.ngua.dai || 1.25),
      doiMauPhe
    };
  }
  const mayTinh = () => !(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  const lt = {
    so, cua, tao, mau,
    tocChan: k => (k === "chay" ? S.tocChay : S.tocDi),
    muc: () => ({ dayDu: mayTinh() ? S.dayDuMayTinh : S.dayDu }),
    // 02/12/2026: chỉ người thật sự dùng ở các thời kỳ 
    tepCanTai: () => [so.dongTac, ...[...new Set(Object.values(so.thoiKy).map(k => (k === "@tienSu" ? so.tienSu : k)))].map(k => so.nguoi[k] && so.nguoi[k].tep), ...Object.values(so.vuKhi).map(v => v.tep), ...Object.values(so.ngua).map(n => n.tep)].filter(Boolean)
  };
  return lt;
}
// 01/12/2026 - BƯỚC: TC_D12C2 (tạo mới)
// 02/12/2026 06:xx - BƯỚC: TC_D12C2 (vũ khí bám hai tay: giáo huong tay_kia, cung dọc + dây kéo theo tay kia + mũi tên; kị binh đánh = người đâm thương, ngựa đứng)
// 02/12/2026 06:xx - BƯỚC: TC_D12C2 (người dùng chọn Tripo cho người tiền sử; tải nền chỉ người đang dùng)
// 02/12/2026 08:xx - BƯỚC: TC_D12C2 (rìu nằm trong nắm tay tính từ xương ngón: ganNamTay; kị binh: người bám xương lưng ngựa khi ngựa nhấp nhô)
// 02/12/2026 08:5x - BƯỚC: TC_D12C2 (rìu: dời trục cán trong file về gốc, tamCan, người dùng báo rìu vẫn xa tay)
// 02/12/2026 - BƯỚC: TC_D12C4b (túi tên sau lưng (linh.json tuiTen), khiNha lúc nhả dây cung)
// 03/12/2026 22:01 - BƯỚC: TC_D12C4e (tao(glb, m, mauPhe): nhuộm áo theo màu phe, linh.json nguoi.*.nhuom)
// 05/12/2026 09:12 - BƯỚC: TC_D12C4e2 (doiMauPhe đổi màu sống lính người thật + kị binh)
