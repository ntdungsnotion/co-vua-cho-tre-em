// ================================================================
// FILE: dt/3d/dt3d_tuong.js  (ES module) - PHẦN VẼ 3D: TƯỚNG TỈ LỆ NGƯỜI THẬT (sân đấu)
// CHỨC NĂNG: Thủ lĩnh trên sân đấu là tướng dáng người thật (nhân vật Mixamo, Blender chuyển
//            FBX -> GLB). MỖI TỘC LÀ NHÂN VẬT RIÊNG (người dùng 29/10/2026: "chủng tộc khác là nhân vật
//            khác chứ không phải đội mũ lên đầu"), mỗi tộc có nam + nữ. Danh sách tướng + file ở
//            sổ tướng chung (dt/dt_tuong.js: du_lieu/tuong.json + Quản trị); dt3d_tran.js hỏi sổ rồi tải file.
//            Một bộ động tác dùng chung (dong_tac_tuong.glb): mỗi động tác chỉ giữ phần xoay khớp + độ
//            cao hông (bỏ phần đi tới vì sân tự dời nhân vật; hông nhân theo tỉ lệ chân của từng tướng).
//            Mỗi BỘ động tác (BO_DONG_TAC, mẫu tướng chọn bằng dongTac.bo) có thể thay vài động tác: bộ "quy" đứng
//            thủ kiếm hai tay + phòng thủ đứng tấn; bộ "tien" đứng niệm phép + kết giới + chí mạng giáng phép xuống đất.
// HÀM KHAI RA:
//   taoBoTuong(ctx, dongTac) -> { tao(glb, hoSo, cao) -> tuong }   (hoSo.boDongTac = dongTac.bo của mẫu; dungTay, dungTran)
//   tuong = { vo, goc, cao, vlPhatSang[], dien(kieu, khiXong), capNhat(dt), dangDien() }
//   kieu: dung, thu (giữ thế thủ), chem, chemLon (chí mạng), phep, phepLon (chí mạng Tiên), trung,
//         do (đỡ được), ne, thua, mung, nghi (đứng thả lỏng: chỉ tướng có dungTay; dành cho bản đồ, trận không gọi),
//         di, chay (TC_D05C0b1: đi / chạy tại chỗ, dành cho bản đồ; trận không gọi).
//         Kiểu mà tộc không có động tác (do của Quỷ / Tiên) thì giữ nguyên thế.
//   Mỗi động tác đánh được dời + tua để lúc vũ khí chạm đúng 0,3 giây (phép: 0,22 giây) sau khi bắt đầu,
//   khớp hiệu ứng của dt3d_tran.js (đo bằng repo_rieng dau_truong_tri_thuc/cong_cu/do_nhip_dong_tac.py).
// LUẬT NỐI: chỉ dùng ctx (dt3d_canh.js); không biết gì về trận (dt3d_tran.js gọi dien()).
// BƯỚC: TC_D05B1 (người dùng 29/10/2026: "đồ hoạ hiện tại chỉ phù hợp trẻ 4-5 tuổi" -> tướng người thật;
//        góp ý cùng ngày: nhân vật riêng cho Quỷ / Tiên, phòng thủ theo tộc)
//        TC_D05B4: tướng có `dungTay` (độ, tuong.json) có thêm kiểu "nghi" = thế tự dựng dungDangTay (tay dang
//        khỏi thân, không đâm vào quần phùng). Người dùng 10/11/2026: thả lỏng chỉ ở bản đồ, vào trận là thế
//        sẵn sàng chiến đấu -> "dung" trong trận lấy `dungTran` (tên động tác, tuong.json) nếu tướng có
// NGÀY: 29/10/2026 19:00; 29/10/2026 23:40; 09/11/2026 22:45; 10/11/2026
// ================================================================
import * as THREE from "three";
import { clone as nhanBanXuong } from "../../thu_vien/three/utils/SkeletonUtils.js";

// tu: giây bắt đầu trong động tác gốc; toc: tua nhanh; lap: lặp mãi; giu: dừng ở khung cuối
const KIEU = {
  dung: { clip: "Idle", lap: true },
  thu: { clip: "BlockIdle", lap: true },
  chem: { clip: "Slash", tu: 0.35, toc: 1.6 },          // tay vươn xa nhất ở giây 0,8 gốc
  chemLon: { clip: "PowerSlash", tu: 0.6, toc: 2.5 },   // nện xuống ở giây 1,35 gốc
  phep: { clip: "Spell", tu: 0.45, toc: 1.6 },          // tay đẩy phép ở giây 0,8 gốc
  phepLon: { clip: "Spell", tu: 0.45, toc: 1.6 },
  trung: { clip: "Hit", toc: 1.1 },
  do: { clip: "BlockHit" },
  ne: { clip: "Dodge", tu: 0.15, toc: 2.2 },
  thua: { clip: "Defeated", toc: 1.6, giu: true },
  mung: { clip: "Victory", toc: 1.15 },
  // TC_D05C0b1: đi / chạy tại chỗ (Mixamo "Walking" / "Running" bản In Place) cho bản đồ Thung Lũng (TC_D05C0b2); trận không gọi
  di: { clip: "Walking", lap: true },
  chay: { clip: "Running", lap: true }
};
// BỘ ĐỘNG TÁC (TC_D05C0a: chọn theo `dongTac.bo` của mẫu tướng trong sổ tướng dt_tuong.js, không theo tộc).
// null = bộ này không có động tác cho kiểu đó: giữ nguyên thế đang đứng. Thêm bộ mới = thêm ở đây + KC_DT_TUONG.HO_TRO.bo.
const BO_DONG_TAC = {
  can_chien: {},
  quy: { dung: { clip: "QuyIdle", lap: true }, thu: { clip: "QuyStance", lap: true }, do: null },
  tien: { dung: { clip: "TienIdle", lap: true }, thu: { clip: "TienShield", lap: true }, do: null,
          phepLon: { clip: "TienArea", tu: 0.7, toc: 2.5 } } // hai tay giáng xuống ở giây 1,28 gốc
};
const HONG = "mixamorigHips";
const SANG = 0.45;

export function taoBoTuong(ctx, dongTac) {
  const nhe = ctx.nhe;
  // xương của bộ động tác: lấy độ cao hông gốc để nhân tỉ lệ cho từng tướng
  let hongGoc = null;
  dongTac.scene.traverse(o => { if (o.name === HONG) hongGoc = o.position.clone(); });

  // Chép động tác cho một tướng: bỏ phần dời (trừ hông), hông chỉ giữ trục cao, nhân tỉ lệ chân
  function chepDongTac(goc) {
    const ten = new Set(); let hong = null;
    goc.traverse(o => { if (o.isBone) { ten.add(o.name); if (o.name === HONG) hong = o; } });
    const truc = ["x", "y", "z"].reduce((a, k) => Math.abs(hongGoc[k]) > Math.abs(hongGoc[a]) ? k : a, "x");
    const iTruc = "xyz".indexOf(truc), tiLe = hong && hongGoc[truc] ? hong.position[truc] / hongGoc[truc] : 1;
    const ds = {};
    for (const c of dongTac.animations) {
      const tracks = [];
      for (const t of c.tracks) {
        const [nut, thuocTinh] = t.name.split(".");
        if (!ten.has(nut) || thuocTinh === "scale") continue;
        if (thuocTinh === "position") {
          if (nut !== HONG) continue;
          const v = t.values.slice();
          for (let i = 0; i < v.length; i += 3) for (let k = 0; k < 3; k++) v[i + k] = k === iTruc ? v[i + k] * tiLe : hong.position["xyz"[k]];
          tracks.push(new THREE.VectorKeyframeTrack(t.name, t.times, v));
        } else tracks.push(t);
      }
      ds[c.name] = new THREE.AnimationClip(c.name, c.duration, tracks);
    }
    return ds;
  }
  const boNhoClip = new Map();

  // TC_D05B4: thế đứng thường tự dựng từ tư thế chữ T của chính tướng: hai cánh tay hạ xuống `ha` độ nhưng vẫn
  // dang khỏi thân (tướng quần phùng: tay sát người sẽ đâm vào quần), khuỷu hơi co, tay đung đưa nhẹ như thở.
  function dungDangTay(goc, ha) {
    goc.updateWorldMatrix(true, true);
    const qGoc = new THREE.Quaternion(); goc.getWorldQuaternion(qGoc); qGoc.invert();
    const truc = new THREE.Vector3(0, 0, 1), tracks = [], T = [0, 1.6, 3.2];
    // local' = local * (Qw^-1 * R * Qw): quay xương quanh trục thế giới (trong khung của tướng)
    const quay = (xuong, goc_, deg) => {
      const qw = new THREE.Quaternion(); xuong.getWorldQuaternion(qw); qw.premultiply(goc_);
      const r = new THREE.Quaternion().setFromAxisAngle(truc, THREE.MathUtils.degToRad(deg));
      return xuong.quaternion.clone().multiply(qw.clone().invert().multiply(r).multiply(qw));
    };
    for (const [ben, dau] of [["Left", -1], ["Right", 1]]) {
      const tay = goc.getObjectByName("mixamorig" + ben + "Arm"), khuyu = goc.getObjectByName("mixamorig" + ben + "ForeArm");
      if (!tay || !khuyu) continue;
      const k = [ha, ha - 4, ha].map(d => quay(tay, qGoc, dau * d));
      tracks.push(new THREE.QuaternionKeyframeTrack(tay.name + ".quaternion", T, k.flatMap(q => q.toArray())));
      const c = quay(khuyu, qGoc, -dau * 12); // khuỷu co nhẹ ra ngoài cho tay không thẳng đuột
      tracks.push(new THREE.QuaternionKeyframeTrack(khuyu.name + ".quaternion", T, [c, c, c].flatMap(q => q.toArray())));
    }
    // mọi xương khác giữ đúng tư thế gốc (không thì còn sót thế của động tác trước)
    const coRoi = new Set(tracks.map(t => t.name.split(".")[0]));
    goc.traverse(o => {
      if (!o.isBone || coRoi.has(o.name)) return;
      tracks.push(new THREE.QuaternionKeyframeTrack(o.name + ".quaternion", [0], o.quaternion.toArray()));
      if (o.name === HONG) tracks.push(new THREE.VectorKeyframeTrack(o.name + ".position", [0], o.position.toArray()));
    });
    return new THREE.AnimationClip("DungTay", T[2], tracks);
  }

  // TC_D12C2: thế NGỒI NGỰA của kị binh (người thật): dựng từ tư thế chữ T như dungDangTay: tay hạ cầm cương,
  // đùi đưa ra trước + dạng ra hai bên, cẳng chân gập xuống. Góc ở cau hinh của mẫu (hoSo.theCuoi = true dùng mặc định).
  function theCuoi(goc, g) {
    g = Object.assign({ tay: 62, dui: 78, dang: 24, goi: 88 }, typeof g === "object" ? g : {});
    const clip = dungDangTay(goc, g.tay);
    goc.updateWorldMatrix(true, true);
    const qGoc = new THREE.Quaternion(); goc.getWorldQuaternion(qGoc); qGoc.invert();
    const quay = (xuong, r) => {
      const qw = new THREE.Quaternion(); xuong.getWorldQuaternion(qw); qw.premultiply(qGoc);
      return xuong.quaternion.clone().multiply(qw.clone().invert().multiply(r).multiply(qw));
    };
    const rad = THREE.MathUtils.degToRad, X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
    const thay = new Map();
    for (const [ben, dau] of [["Left", 1], ["Right", -1]]) {
      const dui = goc.getObjectByName("mixamorig" + ben + "UpLeg"), cang = goc.getObjectByName("mixamorig" + ben + "Leg");
      if (!dui || !cang) continue;
      const rDui = new THREE.Quaternion().setFromAxisAngle(Z, rad(dau * g.dang)).multiply(new THREE.Quaternion().setFromAxisAngle(X, rad(-g.dui)));
      thay.set(dui.name, quay(dui, rDui));
      thay.set(cang.name, quay(cang, new THREE.Quaternion().setFromAxisAngle(X, rad(g.goi))));
    }
    const tracks = clip.tracks.filter(t => !thay.has(t.name.split(".")[0]));
    for (const [ten, q] of thay) tracks.push(new THREE.QuaternionKeyframeTrack(ten + ".quaternion", [0], q.toArray()));
    return new THREE.AnimationClip("Cuoi", clip.duration, tracks);
  }

  function tao(glb, hoSo, cao) {
    const goc = nhanBanXuong(glb.scene);
    // TC_D12C2: lính đưa bảng kiểu -> động tác riêng (sổ du_lieu/linh.json qua dt3d_linh_that.js) thay KIEU / BO_DONG_TAC
    const bang = hoSo.bangRieng ? Object.assign({}, hoSo.bangRieng) : Object.assign({}, KIEU, BO_DONG_TAC[hoSo.boDongTac] || {});
    const vlPhatSang = [];
    goc.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = !nhe; o.frustumCulled = false;
      // chất liệu thường (không kim loại, không ảnh môi trường), tự sáng nhẹ theo ảnh màu cho bé nhìn rõ trên sân
      const g = o.material, m = new THREE.MeshStandardMaterial({ map: g.map, normalMap: g.normalMap, metalness: 0, roughness: 0.72, side: g.side, color: new THREE.Color(1.5, 1.5, 1.5), emissiveMap: g.map });
      m.emissive.setScalar(SANG); m.userData.sangGoc = SANG;
      o.material = m; vlPhatSang.push(m);
    });
    // đo cao ở tư thế gốc (xương cao nhất) rồi thu về đúng chiều cao muốn
    goc.updateWorldMatrix(true, true);
    let dinh = 0; goc.traverse(o => { if (o.isBone) dinh = Math.max(dinh, new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).y); });
    goc.scale.multiplyScalar(cao / (dinh || 1.8));
    const vo = new THREE.Group(); vo.add(goc); ctx.canh.add(vo);

    if (!boNhoClip.has(glb)) {
      const ds = chepDongTac(goc);
      if (hoSo.dungTay) ds.DungTay = dungDangTay(goc, hoSo.dungTay);
      boNhoClip.set(glb, ds);
    }
    const clip = boNhoClip.get(glb);
    if (hoSo.theCuoi && !clip.Cuoi) clip.Cuoi = theCuoi(goc, hoSo.theCuoi);
    // 02/12/2026 (người dùng: "kỵ binh đánh, lính cần cầm thương đâm"): CuoiDanh = nửa trên của động tác đánh (vd DamGiao)
    // + hông, chân của thế ngồi Cuoi (người vẫn ngồi yên trên yên)
    //   Ngồi yên cũng cầm thương ở thế thủ = khung đầu của động tác đánh (cùng một cách cầm, nên một góc gắn thương đúng cả hai)
    if (clip.Cuoi && hoSo.cuoiDanh && clip[hoSo.cuoiDanh] && !clip.CuoiDanh) {
      const duoi = /(Hips|UpLeg|Leg|Foot|ToeBase|Toe_End)$/, tenX = t => t.name.split(".")[0];
      const tren = clip[hoSo.cuoiDanh].tracks.filter(t => !duoi.test(tenX(t)));
      const coTren = new Set(tren.map(t => t.name)), chan = clip.Cuoi.tracks.filter(t => !coTren.has(t.name));
      clip.CuoiDanh = new THREE.AnimationClip("CuoiDanh", clip[hoSo.cuoiDanh].duration, [...tren, ...chan]);
      const dau = tren.map(t => { const n = t.getValueSize(); return new t.constructor(t.name, [0], Array.from(t.values.slice(0, n))); });
      clip.Cuoi = new THREE.AnimationClip("Cuoi", clip.Cuoi.duration, [...dau, ...chan]);
    }
    if (clip.DungTay && !hoSo.bangRieng) bang.nghi = { clip: "DungTay", lap: true };
    if (hoSo.dungTran && clip[hoSo.dungTran]) bang.dung = { clip: hoSo.dungTran, lap: true };
    const tron = new THREE.AnimationMixer(goc), dt = {};
    for (const k in clip) dt[k] = tron.clipAction(clip[k]);
    let dang = null, xong = null, kieuDang = null;
    function dien(kieu, khiXong) {
      const k = bang[kieu] === undefined ? bang.dung : bang[kieu];
      const moi = k && dt[k.clip];
      if (!moi) { if (khiXong) khiXong(); return; } // tộc không có động tác này: giữ thế đang đứng
      if (kieuDang === kieu && k.lap) return;
      const cu = dang;
      moi.reset(); moi.setLoop(k.lap ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); moi.clampWhenFinished = !!k.giu;
      moi.timeScale = k.toc || 1; moi.time = k.tu || 0; moi.play();
      if (cu && cu !== moi) moi.crossFadeFrom(cu, k.tu ? 0.1 : 0.2, false);
      dang = moi; kieuDang = kieu; xong = khiXong || null;
    }
    tron.addEventListener("finished", e => {
      if (e.action !== dang) return;
      const k = bang[kieuDang], f = xong; xong = null;
      if (!k.giu) dien("dung");
      if (f) f();
    });
    dien("dung");
    // doDai(kieu): giây của động tác kiểu đó (02/12/2026: lính đánh chờ hết động tác mới nhát mới — CungBan 5 giây)
    const doDai = kieu => { const k = bang[kieu]; const c = k && clip[k.clip]; return c ? c.duration / (k.toc || 1) : 0; };
    return { vo, goc, cao, vlPhatSang, dien, doDai, capNhat(d) { tron.update(d); }, dangDien: () => kieuDang };
  }
  return { tao };
}
// 29/10/2026 23:40 - BƯỚC: TC_D05B1
// 25/11/2026 - BƯỚC: TC_D05C0a (KIEU_TOC -> BO_DONG_TAC chọn theo dongTac.bo của mẫu tướng, không theo tộc)
// 25/11/2026 - BƯỚC: TC_D05C0b1 (kiểu di / chay: động tác Walking / Running mới trong dong_tac_tuong.glb)
// 01/12/2026 - BƯỚC: TC_D12C2 (lính người thật dùng chung: hoSo.bangRieng = bảng kiểu -> động tác của sổ lính; hoSo.theCuoi = thế ngồi ngựa dựng bằng mã)
// 02/12/2026 06:xx - BƯỚC: TC_D12C2 (hoSo.cuoiDanh: CuoiDanh = nửa trên động tác đánh + chân thế ngồi, Cuoi = thế thủ khung đầu; doDai(kieu))
