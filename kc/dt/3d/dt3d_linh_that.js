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
//     tao(glb, mau) -> hình { vo, goc, cao, dien(kieu, khiXong), capNhat(dt), tocChan(kieu) }
//     tocChan(kieu), muc() -> { dayDu }, tepCanTai() -> [tên file] (cho tải nền), so }
//   so = linh.json đã đọc; dongTac = gltf dong_tac_linh.glb; taiTep(tep) -> Promise<gltf>
// BƯỚC: TC_D12C2 - NGÀY: 01/12/2026
// ================================================================
import * as THREE from "three";
import { clone as nhanBanXuong } from "../../thu_vien/three/utils/SkeletonUtils.js";
import { taoBoTuong } from "./dt3d_tuong.js";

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
    trong.scale.setScalar((vk.dai || 0.5) / dai);
    const r = vk.xoay || [0, 0, 0]; trong.rotation.set(r[0] * Math.PI / 180, r[1] * Math.PI / 180, r[2] * Math.PI / 180);
    bo.add(trong);
    bo.traverse(c => { if (c.isMesh) { c.castShadow = !nhe; c.frustumCulled = false; } });
    return bo;
  }
  function ganTay(goc, ten, vatTheGioi) {
    const xuong = goc.getObjectByName("mixamorig" + ten) || goc.getObjectByName("mixamorig:" + ten);
    if (!xuong) return;
    goc.updateWorldMatrix(true, true);
    const s = new THREE.Vector3(); xuong.getWorldScale(s);
    vatTheGioi.scale.divideScalar(s.x || 1); // vật đo theo ô thế giới; xương đã co theo tỉ lệ người
    xuong.add(vatTheGioi);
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
  function tao(glb, m) {
    const l = m.l, bang = {};
    for (const [kieu, clip] of Object.entries(so.bo[l.bo] || {})) bang[kieu] = clip === "@cuoi" ? { clip: "Cuoi", lap: true } : { clip, lap: LAP.has(kieu) };
    const nguoi = boTuong.tao(glb, { bangRieng: bang, theCuoi: m.ngua ? (m.ngua.theCuoi || true) : false }, l.cao || 0.95);
    ctx.canh.remove(nguoi.vo);
    if (m.vk) { const v = dungVuKhi(m.vk); if (v) ganTay(nguoi.goc, m.vk.tay === "trai" ? "LeftHand" : "RightHand", v); }
    if (!m.ngua) return Object.assign(nguoi, { tocChan: k => (k === "chay" ? S.tocChay : S.tocDi) * nguoi.cao });
    // kị binh: ngựa + người trên yên
    const vo = new THREE.Group(), ngua = dungNgua(m.ngua);
    vo.add(ngua.goc);
    const yen = m.ngua.yen || [0, 0.6, 0];
    nguoi.vo.position.set(yen[0], yen[1], yen[2]); vo.add(nguoi.vo);
    return {
      vo, goc: nguoi.goc, cao: nguoi.cao + yen[1],
      dien(kieu, khiXong) { ngua.dien(kieu); nguoi.dien("dung"); if (khiXong) setTimeout(khiXong, 600); },
      capNhat(d) { ngua.capNhat(d); nguoi.capNhat(d); },
      tocChan: k => (k === "chay" ? S.tocNguaPhi : S.tocNguaDi) * (m.ngua.dai || 1.25)
    };
  }
  const mayTinh = () => !(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  const lt = {
    so, cua, tao, mau,
    tocChan: k => (k === "chay" ? S.tocChay : S.tocDi),
    muc: () => ({ dayDu: mayTinh() ? S.dayDuMayTinh : S.dayDu }),
    tepCanTai: () => [so.dongTac, ...Object.values(so.nguoi).map(n => n.tep), ...Object.values(so.vuKhi).map(v => v.tep), ...Object.values(so.ngua).map(n => n.tep)].filter(Boolean)
  };
  return lt;
}
// 01/12/2026 - BƯỚC: TC_D12C2 (tạo mới)
