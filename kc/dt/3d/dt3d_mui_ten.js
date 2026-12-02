// ================================================================
// FILE: dt/3d/dt3d_mui_ten.js  (ES module) - TÚI TÊN SAU LƯNG + MŨI TÊN BAY của cung binh
// CHỨC NĂNG (TC_D12C4b; người dùng 02/12/2026 cuối TC_D12C2; đặc tả repo_rieng dau_truong_tri_thuc/dac_ta_quan.md 8.3):
//   - taoTuiTen(): túi tên dựng bằng mã (ống da + 5 mũi tên ló ra, lông đuôi đỏ / trắng), đơn vị = ô thế giới, trục ống theo +Y
//     (miệng túi ở +Y). ganTuiTen(xuong, cfg): gắn vào một xương (người thật Mixamo: Spine2; chibi KayKit: chest), bù tỉ lệ
//     xương để túi luôn đúng cỡ ô; cfg = { lech: [x, y, z] (ô, trong hệ xương), xoay: [x, y, z] (độ), co } đọc ở linh.json
//     (tuiTen / tuiTenChibi) để chỉnh không sửa mã.
//   - taoMuiTenBay(ctx): mũi tên bay ĐƯỜNG CONG từ cung tới mục tiêu; ban(tu, den, giay, vong) -> mũi tên tới đúng `den` sau
//     `giay` giây (lõi trận dt_quan_danh_quai.js tính cùng thời gian: đòn trúng lúc tên chạm), đầu tên luôn hướng theo đường bay,
//     tới nơi thì biến mất. Dùng chung một bộ hình (pool), cả Đẹp lẫn Nhẹ; trận C5a / C5b dùng lại.
// HÀM KHAI RA: taoTuiTen(), ganTuiTen(xuong, cfg), taoMuiTenBay(ctx) -> { ban, so(), moc }
// BƯỚC: TC_D12C4b - NGÀY: 02/12/2026
// ================================================================
import * as THREE from "three";

const vlDa = new THREE.MeshLambertMaterial({ color: "#6b4223" }), vlVien = new THREE.MeshLambertMaterial({ color: "#3e2614" });
const vlCan = new THREE.MeshLambertMaterial({ color: "#c9a46a" }), vlDau = new THREE.MeshLambertMaterial({ color: "#5d6266" });
const vlLong = [new THREE.MeshLambertMaterial({ color: "#d8402f", side: THREE.DoubleSide }), new THREE.MeshLambertMaterial({ color: "#f4efe4", side: THREE.DoubleSide })];

// Một mũi tên dọc trục +Z (đầu nhọn ở +Z, đuôi ở 0), dài L ô
function dungTen(L, coLong) {
  const g = new THREE.Group();
  const can = new THREE.Mesh(new THREE.CylinderGeometry(L * 0.012, L * 0.012, L, 5).rotateX(Math.PI / 2).translate(0, 0, L / 2), vlCan);
  const dau = new THREE.Mesh(new THREE.ConeGeometry(L * 0.035, L * 0.12, 5).rotateX(Math.PI / 2).translate(0, 0, L + L * 0.05), vlDau);
  g.add(can, dau);
  if (coLong) for (let i = 0; i < 2; i++) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(L * 0.07, L * 0.16).translate(0, 0, 0), vlLong[i]);
    l.rotation.set(Math.PI / 2, 0, i * Math.PI / 2); l.position.z = L * 0.1; g.add(l);
  }
  return g;
}

// Túi tên: ống cao 0,3 ô, bán kính 0,045; 5 mũi tên ló ra miệng túi (chỉ thấy cán + lông)
export function taoTuiTen() {
  const g = new THREE.Group(), cao = 0.3, r = 0.045;
  const ong = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.85, cao, 8, 1, true).translate(0, cao / 2, 0), vlDa);
  const day = new THREE.Mesh(new THREE.CircleGeometry(r * 0.85, 8).rotateX(Math.PI / 2), vlVien);
  const vien = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.12, 4, 10).rotateX(Math.PI / 2).translate(0, cao, 0), vlVien);
  g.add(ong, day, vien);
  for (let i = 0; i < 5; i++) {
    const t = dungTen(0.36, true); // đuôi tên (lông) ló ra miệng túi
    t.rotation.x = -Math.PI / 2; // +Z -> +Y
    const a = i / 5 * Math.PI * 2, rr = i ? r * 0.5 : 0;
    t.position.set(Math.cos(a) * rr, cao + 0.07, Math.sin(a) * rr);
    t.rotation.z = (i - 2) * 0.06;
    t.scale.z = -1; // lật: lông ở trên, đầu tên nằm trong túi
    g.add(t);
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.frustumCulled = false; } });
  g.name = "tuiTen";
  return g;
}

// Gắn túi vào xương, bù tỉ lệ thế giới của xương (người đã co theo cỡ lính) để túi luôn cùng cỡ ô
export function ganTuiTen(xuong, cfg) {
  if (!xuong) return null;
  cfg = cfg || {};
  const tui = taoTuiTen(), s = new THREE.Vector3();
  xuong.updateWorldMatrix(true, false); xuong.getWorldScale(s);
  const k = 1 / (s.x || 1), co = cfg.co || 1, l = cfg.lech || [0.05, 0.02, -0.13], x = cfg.xoay || [-12, 0, 28];
  tui.scale.setScalar(k * co);
  tui.position.set(l[0] * k, l[1] * k, l[2] * k);
  tui.rotation.set(x[0] * Math.PI / 180, x[1] * Math.PI / 180, x[2] * Math.PI / 180);
  xuong.add(tui);
  return tui;
}

// Mũi tên bay: quỹ đạo parabol (đỉnh cao vong × khoảng cách), mỗi khung đặt chỗ + quay đầu theo hướng bay
export function taoMuiTenBay(ctx) {
  const bay = [], kho = [];
  const L = 0.42, v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  let daBan = 0;
  function layTen() {
    const t = kho.pop() || dungTen(L, true);
    if (!t.parent) ctx.canh.add(t);
    t.visible = true;
    return t;
  }
  const diem = (b, u, ra) => { // vị trí lúc u (0..1)
    ra.lerpVectors(b.tu, b.den, u); ra.y += 4 * b.dinh * u * (1 - u);
    return ra;
  };
  // tu, den = { x, y, z } (ô); giay = thời gian bay; vong = độ cao vòng cung theo khoảng cách
  function ban(tu, den, giay, vong) {
    const b = { tu: new THREE.Vector3(tu.x, tu.y, tu.z), den: new THREE.Vector3(den.x, den.y, den.z), giay: Math.max(0.05, giay || 0.4), t: 0 };
    b.dinh = (vong == null ? 0.18 : vong) * b.tu.distanceTo(b.den);
    b.ten = layTen(); daBan++;
    datCho(b);
    bay.push(b);
    return b;
  }
  function datCho(b) {
    const u = Math.min(1, b.t / b.giay);
    diem(b, u, v1); diem(b, Math.min(1, u + 0.02), v2);
    if (u >= 0.98) diem(b, u - 0.02, v2).sub(v1).negate().add(v1); // cuối đường: hướng theo đoạn trước
    b.ten.position.copy(v1);
    b.ten.lookAt(v2);
  }
  ctx.moiKhung(dt => {
    for (let i = bay.length - 1; i >= 0; i--) {
      const b = bay[i];
      b.t += dt;
      if (b.t >= b.giay) { b.ten.visible = false; kho.push(b.ten); bay.splice(i, 1); continue; }
      datCho(b);
    }
  });
  return { ban, so: () => bay.length, moc: { daBan: () => daBan, dangBay: () => bay.map(b => ({ x: b.ten.position.x, y: b.ten.position.y, z: b.ten.position.z, u: b.t / b.giay })) } };
}
// 02/12/2026 - BƯỚC: TC_D12C4b (tạo file)
