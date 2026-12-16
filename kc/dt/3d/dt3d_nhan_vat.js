// ================================================================
// FILE: dt/3d/dt3d_nhan_vat.js  (ES module) - PHẦN VẼ 3D: NHÂN VẬT
// CHỨC NĂNG: Nhân vật KayKit (CC0) theo ngoại hình bé chọn (TC_D01): đổi màu da / tóc / áo,
//            phụ kiện chủng loại (sừng Quỷ, tai nhọn + vòng lá Tiên, đuôi tóc bé gái, nón lá
//            nông dân); động tác gói bản đồ (8) + gói trận (tải khi cần); ĐỒ ĐANG MANG thấy
//            được: bó củi trên lưng, ôm tảng đá, cầm cục vàng, xách xâu cá, ôm giỏ trái cây.
//            Mỗi hình đi theo một đơn vị của LÕI (dt_lang.js): vị trí, trạng thái, đồ mang.
// HÀM KHAI RA:
//   taoBoNhanVat(ctx, glbNv, moHinh, diaHinh, NV) -> {
//     tao(dv, vaiTro, hoSo) -> hinh { vo, trung, goc, dv }  (dv: đơn vị lõi, chỉ đọc)
//     xoa(hinh); capNhat(dt) (gọi mỗi khung); dsHinh;
//     dien(hinh, [tên động tác], khiDoi, khiXong, huong?) (diễn động tác trận; huong bỏ trống = nhìn camera), themDongTac(clip[]),
//     reo(hinh, giây) (reo mừng, TC_D02B2b) }
//   Đơn vị đang dựng nhà (trangThai "xay", TC_D02B2b): động tác Interact.
// LUẬT NỐI: dùng ctx (dt3d_canh.js), moHinh.mauGoc / vatLieu (dt3d_mo_hinh.js),
//           diaHinh.doCaoDi (dt3d_dia_hinh.js), NV = window.KC_NV (bảng màu chung).
// BƯỚC: TC_D02A (tách từ dt_lang_3d.js của TC_D01C + đồ mang); TC_D02B2b (dựng nhà, reo mừng);
//       TC_D03B2 (gặt ruộng: cúi gặt; lúa chưa chín thì đứng chờ); TC_D05 (dien nhận hướng nhìn, cho màn đấu)
// NGÀY: 23/10/2026; 27/10/2026; 28/10/2026 19:05
// ================================================================
import * as THREE from "three";
import { clone as nhanBanXuong } from "../../thu_vien/three/utils/SkeletonUtils.js";
import { ganTuiTen } from "./dt3d_mui_ten.js"; // TC_D12C4b: túi tên chibi

const TI_NV = 0.46; // nhân vật KayKit cao ~2,2 -> ~1 ô (tỉ lệ Đế Chế)
const PHU_KIEN_VAI_TRO = { thu_linh: ["Barbarian_Hat", "Barbarian_Cape"], nong_dan: ["1H_Axe"] };
const MAU_NONG_DAN = { nhan: "#a87a4a", quy: "#5c5470", tien: "#7aa35a" };
const MAU_LOAI = { quy: { sung: "#e9dcf5" }, tien: { la: "#5fb04a" } };
// Động tác + vũ khí theo loại nguồn đang làm
// TC_D12C4b: động tác một nhát của lính chibi trong trận đánh quái (theo thứ tự ưu tiên, tên phải có trong nhan_vat.glb hoặc bộ trận)
const DANH_CHIBI = { bo_binh: ["2H_Melee_Attack_Chop", "1H_Melee_Attack_Chop"], cung_binh: ["2H_Ranged_Shoot", "Interact", "1H_Melee_Attack_Chop"],
  ki_binh: ["1H_Melee_Attack_Chop", "2H_Melee_Attack_Chop"], nong_dan: ["2H_Melee_Attack_Chop", "1H_Melee_Attack_Chop"],
  thu_linh: ["1H_Melee_Attack_Slice_Diagonal", "2H_Melee_Attack_Chop", "1H_Melee_Attack_Chop"],
  khac: ["1H_Melee_Attack_Chop", "2H_Melee_Attack_Chop"] };
export const NHIP_DANH = 1.4; // TC_D06C1: giây một nhát khi Thủ lĩnh bạn đánh quái trên bản đồ (quái chớp trắng cùng nhịp)
const VIEC = {
  cay: { dongTac: "1H_Melee_Attack_Chop", vuKhi: "1H_Axe" },
  mo_da: { dongTac: "2H_Melee_Attack_Chop", vuKhi: "2H_Axe" }, mo_vang: { dongTac: "2H_Melee_Attack_Chop", vuKhi: "2H_Axe" }, mo_sat: { dongTac: "2H_Melee_Attack_Chop", vuKhi: "2H_Axe" },
  bai_ca: { dongTac: "1H_Melee_Attack_Chop", vuKhi: "xien" }, bui_trai_cay: { dongTac: "PickUp", vuKhi: null },
  ruong: { dongTac: "PickUp", vuKhi: null } // TC_D03B2: cúi gặt lúa, đi về ôm giỏ
};

// nhipLam(loai nguồn) -> giây cho 1 tài nguyên (cau_hinh.json). Mỗi nhát động tác = 1 tài nguyên
// (người dùng chốt 23/10/2026): động tác làm được tua cho 1 vòng đúng bằng 1 nhịp.
export function taoBoNhanVat(ctx, glbNv, moHinh, diaHinh, NV, opt = {}) {
  const nhipLam = opt.nhipLam;
  const nhe = ctx.nhe;
  // Ảnh tô nhân vật là bảng 8 x 4 ô màu; ô (hàng 0, cột 0) = da, (0,1) = tóc / râu,
  // (1,0) và (1,1) = áo. Đổi màu: giữ độ sáng tối từng điểm, thay sắc màu.
  const anhGoc = (() => { let a; glbNv.scene.traverse(o => { if (o.isMesh && !a) a = o.material.map.image; }); return a; })();
  const boNhoAnh = new Map();
  function anhDaDoiMau(da, toc, ao) {
    const khoa = da + toc + ao;
    if (boNhoAnh.has(khoa)) return boNhoAnh.get(khoa);
    const cv = document.createElement("canvas"); cv.width = anhGoc.width; cv.height = anhGoc.height;
    const g = cv.getContext("2d"); g.drawImage(anhGoc, 0, 0);
    const cw = cv.width / 8, ch = cv.height / 4;
    const doi = (hang, cot, hex) => {
      const anh = g.getImageData(cot * cw, hang * ch, cw, ch), d = anh.data, s = new THREE.Color(hex).convertLinearToSRGB();
      let tb = 0; for (let i = 0; i < d.length; i += 4) tb += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; tb /= d.length / 4;
      for (let i = 0; i < d.length; i += 4) {
        const k = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / (tb || 1);
        d[i] = Math.min(255, s.r * 255 * k); d[i + 1] = Math.min(255, s.g * 255 * k); d[i + 2] = Math.min(255, s.b * 255 * k);
      }
      g.putImageData(anh, cot * cw, hang * ch);
    };
    doi(0, 0, da); doi(0, 1, toc); doi(1, 0, ao); doi(1, 1, ao);
    const t = new THREE.CanvasTexture(cv); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace;
    boNhoAnh.set(khoa, t);
    return t;
  }

  const vl = (() => { const bo = {}; return c => bo[c] || (bo[c] = new THREE.MeshLambertMaterial({ color: c })); })();
  // Gắn các hình vẽ theo toạ độ mô hình lúc đứng thẳng (cao ~2,2, mặt nhìn +z) vào một xương
  function ganVaoXuong(xuong, nhom) {
    xuong.updateWorldMatrix(true, false);
    const nghich = xuong.matrixWorld.clone().invert();
    for (const m of [...nhom.children]) { m.applyMatrix4(nghich); m.castShadow = !nhe; xuong.add(m); }
  }
  function phuKienChungLoai(xuongDau, hoSo, laThuLinh, mauDa, mauToc) {
    const nhom = new THREE.Group();
    if (hoSo.chungLoai === "quy") for (const s of [-1, 1]) {
      const sung = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 6), vl(MAU_LOAI.quy.sung));
      sung.position.set(0.3 * s, 2.2, 0.08); sung.rotation.z = -0.5 * s; nhom.add(sung);
    }
    if (hoSo.chungLoai === "tien") {
      for (const s of [-1, 1]) {
        const tai = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 5), vl(mauDa));
        tai.position.set(0.56 * s, 1.72, -0.02); tai.rotation.z = -1.25 * s; nhom.add(tai);
      }
      if (laThuLinh) {
        const vong = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.06, 6, 18), vl(MAU_LOAI.tien.la));
        vong.position.set(0, 2.08, 0); vong.rotation.x = Math.PI / 2 - 0.15; nhom.add(vong);
        for (let i = 0; i < 6; i++) { const la = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4).scale(1, 0.5, 1.6), vl("#7cc85a")); const a = i / 6 * Math.PI * 2; la.position.set(Math.cos(a) * 0.47, 2.1, Math.sin(a) * 0.47); la.rotation.y = -a; nhom.add(la); }
      }
    }
    if (!laThuLinh) { // nông dân đội nón lá
      const non = new THREE.Mesh(new THREE.ConeGeometry(0.78, 0.42, 14), vl("#e6cf8a"));
      non.position.set(0, 2.2, 0); nhom.add(non);
    }
    if (hoSo.gioi === "nu") {
      const duoi = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6).scale(0.9, 1.5, 0.9), vl(mauToc));
      duoi.position.set(0, 1.55, -0.52); nhom.add(duoi);
    }
    ganVaoXuong(xuongDau, nhom);
  }

  // --- Đồ mang (mỗi nông dân dựng sẵn 5 món, chỉ hiện món đang mang) ---
  const hinhCui = moHinh.mauGoc.resource_lumber.geometry, ktCui = (() => { hinhCui.computeBoundingBox(); return hinhCui.boundingBox.getSize(new THREE.Vector3()); })();
  const hinhDa = moHinh.mauGoc.rock_single_A.geometry;
  const hinhVang = new THREE.IcosahedronGeometry(0.22, 0), vlVang = new THREE.MeshStandardMaterial({ color: "#ffcc33", metalness: 0.75, roughness: 0.28, emissive: "#6b4a00", emissiveIntensity: 0.6 });
  const hinhCa = new THREE.SphereGeometry(0.17, 8, 6).scale(0.6, 0.7, 2.2), vlCa = new THREE.MeshLambertMaterial({ color: "#ff9a3c", emissive: "#6a2a00" });
  const hinhQua = new THREE.SphereGeometry(0.13, 7, 5), hinhGio = new THREE.CylinderGeometry(0.42, 0.3, 0.32, 10, 1, true);
  function taoDoMang(xuongNguc, xuongTay) {
    const mon = {};
    // Bó củi trên lưng: mô hình đống gỗ KayKit, nằm ngang sau lưng
    { const g = new THREE.Group(), m = new THREE.Mesh(hinhCui, moHinh.vatLieu); const s = 1.1 / Math.max(ktCui.x, ktCui.z); m.scale.setScalar(s); m.rotation.set(0, Math.PI / 2, 0.15); m.position.set(0, 1.0, -0.55); g.add(m);
      const day = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.03, 4, 12), vl("#6b4524")); day.position.set(0, 1.25, -0.2); day.rotation.x = 0.4; g.add(day);
      ganVaoXuong(xuongNguc, g); mon.go = [m, day]; }
    // Ôm tảng đá trước ngực
    { const g = new THREE.Group(), m = new THREE.Mesh(hinhDa, moHinh.vatLieu); m.scale.setScalar(2.6); m.position.set(0, 0.85, 0.62); g.add(m); ganVaoXuong(xuongNguc, g); mon.da = [m]; }
    // Cục vàng cầm trước ngực (3 cục)
    { const g = new THREE.Group(); mon.vang = [];
      for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(hinhVang, vlVang); m.position.set((k - 1) * 0.26, 0.95 + (k % 2) * 0.2, 0.6); m.rotation.set(k, k * 2, 0); g.add(m); mon.vang.push(m); }
      ganVaoXuong(xuongNguc, g); }
    // Xâu cá xách ở tay phải
    { const g = new THREE.Group(); xuongTay.updateWorldMatrix(true, false); const p = new THREE.Vector3().setFromMatrixPosition(xuongTay.matrixWorld);
      const day = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 4), vl("#c8b27a")); day.position.set(p.x, p.y - 0.25, p.z); g.add(day); mon.ca = [day];
      for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(hinhCa, vlCa); m.position.set(p.x + (k - 1) * 0.12, p.y - 0.5 - (k % 2) * 0.08, p.z); m.rotation.x = Math.PI / 2; g.add(m); mon.ca.push(m); }
      ganVaoXuong(xuongTay, g); }
    // Giỏ trái cây ôm trước ngực
    { const g = new THREE.Group(), gio = new THREE.Mesh(hinhGio, new THREE.MeshLambertMaterial({ color: "#a8783e", side: THREE.DoubleSide })); gio.position.set(0, 0.85, 0.62); g.add(gio); mon.luong_thuc = [gio];
      for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(hinhQua, vl(k % 3 ? "#e8433a" : "#f2a33a")); const a = k / 7 * Math.PI * 2, r = k ? 0.22 : 0; m.position.set(Math.cos(a) * r, 1.04 + (k ? 0 : 0.08), 0.62 + Math.sin(a) * r * 0.85); g.add(m); mon.luong_thuc.push(m); }
      ganVaoXuong(xuongNguc, g); }
    for (const k in mon) for (const m of mon[k]) m.visible = false;
    return mon;
  }

  // Xiên bắt cá: cán dài + mũi nhọn, đặt cùng chỗ cầm với rìu một tay, dọc theo cán rìu
  function taoXien(riu) {
    const g = riu.geometry; g.computeBoundingBox();
    const bb = g.boundingBox, kt = bb.getSize(new THREE.Vector3()), tam = bb.getCenter(new THREE.Vector3());
    const truc = kt.x >= kt.y && kt.x >= kt.z ? "x" : (kt.y >= kt.z ? "y" : "z");
    const huong = new THREE.Vector3(); huong[truc] = Math.sign(tam[truc]) || 1;
    const L = kt[truc] * 2.2, r = L * 0.022;
    const nhom = new THREE.Group(), trong = new THREE.Group();
    const can = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 6), vl("#8a5a2b")); can.position.y = L * 0.3;
    const mui = new THREE.Mesh(new THREE.ConeGeometry(r * 2.4, L * 0.14, 6), vl("#d5dce2")); mui.position.y = L * 0.8 + L * 0.07;
    can.castShadow = mui.castShadow = !nhe;
    trong.add(can, mui);
    trong.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), huong);
    nhom.add(trong);
    nhom.position.copy(riu.position); nhom.quaternion.copy(riu.quaternion); nhom.scale.copy(riu.scale);
    riu.parent.add(nhom); nhom.visible = false;
    return nhom;
  }

  // TC_D12C3: CUNG (hình tạm của cung binh tới TC_D12C2): cánh cung cong + dây, cầm ở chỗ cầm rìu một tay
  function taoCung(riu) {
    const g = riu.geometry; g.computeBoundingBox();
    // 02/12/2026 (người dùng: "vũ khí cách bàn tay quá xa"): trước đây tay cầm ở TÂM vòng cung; nay chỗ cầm (giữa cánh cung) ở
    // đúng chỗ cầm rìu, dây cung dọc theo cán rìu (trục dài nhất), cánh cung cong ra phía trước
    const kt = g.boundingBox.getSize(new THREE.Vector3());
    const truc = kt.x >= kt.y && kt.x >= kt.z ? "x" : (kt.y >= kt.z ? "y" : "z");
    const L = kt[truc] * 2.1, R = L / (2 * Math.sin(Math.PI / 4)), sau = R * (1 - Math.cos(Math.PI / 4)); // cung 90°, dài L
    const nhom = new THREE.Group(), trong = new THREE.Group();
    const canh = new THREE.Mesh(new THREE.TorusGeometry(R, L * 0.03, 5, 12, Math.PI / 2), vl("#7a4a22"));
    canh.rotation.z = -Math.PI / 4; canh.position.x = -R; // giữa cung ở gốc toạ độ, hai đầu lên / xuống, cong về +x
    const day = new THREE.Mesh(new THREE.CylinderGeometry(L * 0.006, L * 0.006, L, 4), vl("#e8e0c8")); day.position.x = -sau;
    canh.castShadow = !nhe; trong.add(canh, day);
    const huong = new THREE.Vector3(); huong[truc] = 1;
    trong.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), huong);
    nhom.add(trong);
    nhom.position.copy(riu.position); nhom.quaternion.copy(riu.quaternion); nhom.scale.copy(riu.scale);
    riu.parent.add(nhom); nhom.visible = false;
    return nhom;
  }
  // TC_D06D9: GẬY GỖ của nông dân trong trận (người dùng 27/11/2026: "2 tay cầm gậy nện từ trên xuống"): đặt cùng chỗ cầm với
  // rìu hai tay (động tác 2H_Melee_Attack_Chop của KayKit cầm hai tay ở cán), cán dài bằng rìu, đầu gậy to hơn (gậy nện)
  function taoGay(riu) {
    const g = riu.geometry; g.computeBoundingBox();
    const bb = g.boundingBox, kt = bb.getSize(new THREE.Vector3()), tam = bb.getCenter(new THREE.Vector3());
    const truc = kt.x >= kt.y && kt.x >= kt.z ? "x" : (kt.y >= kt.z ? "y" : "z");
    const huong = new THREE.Vector3(); huong[truc] = Math.sign(tam[truc]) || 1;
    const L = kt[truc] * 1.05, r = L * 0.028;
    const nhom = new THREE.Group(), trong = new THREE.Group();
    const can = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.9, L * 0.8, 7), vl("#8a5a2b")); can.position.y = L * 0.28;
    const dau = new THREE.Mesh(new THREE.CylinderGeometry(r * 2.1, r * 1.5, L * 0.3, 8), vl("#6b4422")); dau.position.y = L * 0.8;
    const bit = new THREE.Mesh(new THREE.SphereGeometry(r * 2.1, 8, 6), vl("#6b4422")); bit.position.y = L * 0.95; bit.scale.y = 0.6;
    can.castShadow = dau.castShadow = bit.castShadow = !nhe;
    trong.add(can, dau, bit);
    trong.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), huong);
    nhom.add(trong);
    nhom.position.copy(riu.position); nhom.quaternion.copy(riu.quaternion); nhom.scale.copy(riu.scale);
    riu.parent.add(nhom); nhom.visible = false;
    return nhom;
  }
  // TC_D06D9: cỡ nông dân (× hình gốc). opt.coNongDan: số hoặc hàm trả số (Quản trị › Thông số › Số làng / bản đồ › banDo.nongDan.co)
  const coNongDan = () => { const c = +(typeof opt.coNongDan === "function" ? opt.coNongDan() : opt.coNongDan); return c > 0 ? c : 1; };

  const dsHinh = [];
  const vlTrung = new THREE.MeshBasicMaterial({ visible: false });
  const hinhTrung = new THREE.CylinderGeometry(0.6, 0.6, 1.5, 8).translate(0, 0.75, 0);
  let clipTran = [];

  // TC_D05C0b2: tuong = tướng thật của sổ tướng cho Thủ lĩnh (dt3d_tuong_ban_do.js):
  //   bỏ trống -> KayKit như cũ; { glb, mau } -> tướng thật ngay; Promise<{ glb, mau } | { hoSo } | null> -> CHƯA HIỆN, xong mới hiện
  //   ({ hoSo } / null = KayKit theo hồ sơ đó / hồ sơ ban đầu, vd mẫu không có file, chế độ Nhẹ). Không hiện hình tạm rồi đổi (LUAT_DAU_TRUONG.md luật 4).
  //   TC_D12C2: lính cũng đi đường này: kq.bd = bộ dựng lính thật (dt3d_linh_that.js) thay opt.tuongBd.
  function tao(dv, vaiTro, hoSo, tuong) {
    if (!tuong || (vaiTro === "thu_linh" ? !opt.tuongBd : !dv.laLinh)) return taoKayKit(dv, vaiTro, hoSo);
    const vo = new THREE.Group(), trung = new THREE.Mesh(hinhTrung, vlTrung);
    vo.add(trung); vo.position.set(dv.x, diaHinh.doCaoDi(dv.x, dv.z), dv.z); ctx.canh.add(vo);
    const h = { dv, vaiTro, vo, goc: null, trung, tron: null, dt: {}, dongTac: null, huong: dv.huongMuon, vuKhi: {}, vuKhiMacDinh: null, doMang: null, monDangHien: null, dien: null,
      laTuong: true, tuong: null, kieu: null, cho: true };
    trung.userData.hinh = h; trung.layers.disable(0); // đang chờ: không chạm trúng
    const gan = kq => {
      if (!dsHinh.includes(h)) return; // đã bỏ trong lúc chờ
      if (kq && kq.glb) {
        h.bd = kq.bd || opt.tuongBd;
        const t = h.bd.tao(kq.glb, kq.mau, dv.laLinh ? dv.mauPhe : undefined); // TC_D12C4e: lính người thật nhuộm áo màu phe
        h.goc = new THREE.Group(); h.goc.add(t.vo); vo.add(h.goc); h.tuong = t; h.maTuong = kq.mau.ma;
      } else { // KayKit (kq.hoSo: hồ sơ biết muộn, vd giới của bạn): dựng bằng hàm cũ rồi chuyển phần hình vào vỏ này
        const k = taoKayKit(dv, vaiTro, (kq && kq.hoSo) || hoSo); xoa(k);
        k.vo.remove(k.trung); vo.add(k.goc);
        Object.assign(h, { goc: k.goc, tron: k.tron, dt: k.dt, dongTac: k.dongTac, vuKhi: k.vuKhi, vlRieng: k.vlRieng, mauGoc: k.mauGoc, laTuong: false });
      }
      h.cho = false; trung.layers.enable(0);
    };
    dsHinh.push(h);
    if (typeof tuong.then === "function") tuong.then(gan, () => gan(null)); else gan(tuong);
    return h;
  }
  function taoKayKit(dv, vaiTro, hoSo) {
    const goc = nhanBanXuong(glbNv.scene);
    const laThuLinh = vaiTro === "thu_linh";
    const mauDa = NV.BANG.da[hoSo.mauDa], mauToc = NV.BANG.toc[hoSo.mauToc];
    const aoMacDinh = hoSo.mauLinh || MAU_NONG_DAN[hoSo.chungLoai];
    // TC_D12C3: lính tạm theo màu loại; TC_D12C4e: lính / nông dân có màu phe của chủ (dv.mauPhe) thì áo màu phe (Thủ lĩnh giữ áo bé chọn)
    const anh = anhDaDoiMau(mauDa, mauToc, laThuLinh ? NV.BANG.ao[hoSo.mauAo] : dv.mauPhe || aoMacDinh);
    const mauGoc = laThuLinh ? null : { da: mauDa, toc: mauToc, aoMacDinh };
    let vlRieng = null, xuongDau = null, xuongNguc = null, xuongTay = null;
    const hien = PHU_KIEN_VAI_TRO[vaiTro] || PHU_KIEN_VAI_TRO.nong_dan, vuKhi = {}; // TC_D12C3: lính (vaiTro = mã loại quân) như nông dân
    goc.traverse(o => {
      if (o.isBone && o.name === "head") xuongDau = o;
      if (o.isBone && o.name === "chest") xuongNguc = o;
      if (o.isBone && /^handslot\.?r$/.test(o.name)) xuongTay = o; // GLTFLoader bỏ dấu chấm trong tên
      if (!o.isMesh) return;
      if (!o.isSkinnedMesh) { o.visible = hien.includes(o.name) && !(o.name === "Barbarian_Hat" && hoSo.chungLoai !== "nhan"); if (/Axe$/.test(o.name)) vuKhi[o.name] = o; }
      if (!vlRieng) { vlRieng = o.material.clone(); vlRieng.map = anh; }
      o.material = vlRieng; o.castShadow = !nhe; o.frustumCulled = false;
    });
    phuKienChungLoai(xuongDau, hoSo, laThuLinh, mauDa, mauToc);
    if (!laThuLinh && vuKhi["1H_Axe"]) vuKhi.xien = taoXien(vuKhi["1H_Axe"]);
    if (!laThuLinh && vuKhi["2H_Axe"]) vuKhi.gay = taoGay(vuKhi["2H_Axe"]); // TC_D06D9
    if (hoSo.vuKhiLinh === "cung" && vuKhi["1H_Axe"]) vuKhi.cung = taoCung(vuKhi["1H_Axe"]); // TC_D12C3
    if (hoSo.vuKhiLinh !== undefined) for (const k in vuKhi) vuKhi[k].visible = k === hoSo.vuKhiLinh; // TC_D12C3: lính cầm vũ khí loại mình
    const doMang = laThuLinh || hoSo.vuKhiLinh !== undefined ? null : taoDoMang(xuongNguc, xuongTay);
    goc.scale.setScalar(TI_NV * (laThuLinh ? 1.12 : vaiTro === "nong_dan" ? coNongDan() : coNongDan() * (hoSo.coLinh || 1))); // TC_D06D9: nông dân nhỏ lại cho cân với tướng; TC_D12C3: lính theo cỡ nông dân
    if (hoSo.tuiTen && xuongNguc) ganTuiTen(xuongNguc, hoSo.tuiTen); // TC_D12C4b: túi tên sau lưng cung binh chibi (sau khi co cỡ: bù đúng tỉ lệ)
    const vo = new THREE.Group(); vo.add(goc);
    const trung = new THREE.Mesh(hinhTrung, vlTrung); vo.add(trung);
    vo.position.set(dv.x, diaHinh.doCaoDi(dv.x, dv.z), dv.z);
    ctx.canh.add(vo);
    const tron = new THREE.AnimationMixer(goc), dt = {};
    for (const c of [...glbNv.animations, ...clipTran]) dt[c.name] = tron.clipAction(c);
    const h = { dv, vaiTro, vo, goc, trung, tron, dt, dongTac: null, huong: dv.huongMuon, vuKhi, vuKhiMacDinh: laThuLinh ? null : hoSo.vuKhiLinh !== undefined ? hoSo.vuKhiLinh : "1H_Axe", doMang, monDangHien: null, dien: null, vlRieng, mauGoc };
    trung.userData.hinh = h;
    datDongTac(h, "Idle");
    dsHinh.push(h);
    return h;
  }
  function xoa(h) { ctx.canh.remove(h.vo); dsHinh.splice(dsHinh.indexOf(h), 1); }
  function datDongTac(h, ten, mot, giayMotVong) {
    const moi = h.dt[ten];
    if (moi) moi.timeScale = giayMotVong ? moi.getClip().duration / giayMotVong : 1;
    if (h.dongTac === ten || !moi) return;
    const cu = h.dt[h.dongTac];
    moi.reset(); moi.setLoop(mot ? THREE.LoopOnce : THREE.LoopRepeat); moi.clampWhenFinished = !!mot; moi.play();
    if (cu) moi.crossFadeFrom(cu, 0.2, false);
    h.dongTac = ten;
  }
  function hienVuKhi(h, ten) { for (const k in h.vuKhi) h.vuKhi[k].visible = k === ten; }
  function hienMon(h, loai) {
    if (h.monDangHien === loai) return;
    if (h.monDangHien) for (const m of h.doMang[h.monDangHien]) m.visible = false;
    if (loai) for (const m of h.doMang[loai]) m.visible = true;
    h.monDangHien = loai;
  }
  // Món đang mang -> hình: Lương thực từ cá thì xâu cá, từ trái cây thì giỏ
  function monCua(h) {
    const m = h.dv.mang; if (!m.so) return null;
    if (m.loai === "luong_thuc") return h.monCa ? "ca" : "luong_thuc";
    return m.loai in { go: 1, da: 1, vang: 1 } ? m.loai : (m.loai === "sat" ? "da" : null);
  }

  // TC_D05C0b2: Thủ lĩnh là tướng thật (dt3d_tuong.js): kiểu động tác theo việc; Đi / Chạy tua theo tốc độ thật để chân
  // không trượt (tocChan: ô / giây của động tác ở tướng cao 1 ô, cau_hinh.json banDo.tuongThat);hoạt ảnh theo mức xa gần (muc).
  function capNhatTuong(h, dt) {
    const dv = h.dv, t = h.tuong, TB = h.bd || opt.tuongBd;
    const truoc = h.vo.position.x, truocZ = h.vo.position.z;
    h.vo.position.set(dv.x, diaHinh.doCaoDi(dv.x, dv.z), dv.z);
    const v = dt > 0 ? Math.hypot(dv.x - truoc, dv.z - truocZ) / dt : 0;
    h.vTb = (h.vTb || 0) + (Math.min(v, 8) - (h.vTb || 0)) * Math.min(1, dt * 6);
    h.huongMuon = dv.huongMuon;
    if (h.huongMuon != null) {
      let d = h.huongMuon - h.huong; d = Math.atan2(Math.sin(d), Math.cos(d));
      h.huong += d * Math.min(1, dt * 12);
      h.goc.rotation.y = h.huong;
    }
    let kieu, heSo = 1;
    if (h.reo > 0 && !dv.duong.length) { h.reo -= dt; kieu = "mung"; }
    else if (dv.duong.length) {
      kieu = dv.chay ? "chay" : "di";
      const chan = t.tocChan ? t.tocChan(kieu) : TB.tocChan(kieu) * t.cao; // TC_D12C2: lính / ngựa tự biết tốc chân
      heSo = chan > 0 ? Math.max(0.6, Math.min(2.2, h.vTb / chan)) : 1;
    } else if (dv.trangThai === "danh") kieu = "danh";
    else kieu = "nghi"; // đứng thả lỏng (bộ không có thì đứng thường)
    // TC_D12C4c: Thủ lĩnh tung phép giúp quân (dt3d_phep.js tăng dv.phepSo): đứng yên thì diễn "phep" ~1,1 giây
    if (dv.phepSo != null && h.phepSo !== dv.phepSo) { h.phepSo = dv.phepSo; if (!dv.duong.length && !h.dien) { t.dien("phep"); h.phepCon = 1.1; h.kieu = "phep"; } }
    if (h.phepCon > 0) { h.phepCon -= dt; if (!dv.duong.length && !h.dien) kieu = "phep"; else h.phepCon = 0; }
    if (h.dien) kieu = h.kieu; // trang thử đang diễn động tác trận của tướng (nút ⚔️, dt3d_thu.js): giữ nguyên
    else if (kieu === "phep") { /* đang diễn phép: để động tác chạy hết */ }
    else if (kieu === "danh" && dv.nhatSo != null) { // TC_D12C4b: lính trong trận đánh quái: mỗi đòn lõi trận báo (dv.nhatSo tăng) = một nhát
      h.choNhat = (h.choNhat || 0) + dt;
      if (h.kieu !== "danh") t.dien("dung");
      if (h.nhatSo !== dv.nhatSo) { h.nhatSo = dv.nhatSo; h.choNhat = 0; t.dien("chem"); }
      else if (h.choNhat > 2.6) { dv.nhatSo = null; h.choNhat = 0; t.dien("chem"); h.danhCon = dv.laLinh && t.doDai ? Math.max(NHIP_DANH, t.doDai("chem")) : NHIP_DANH; }
    } else if (kieu === "danh") { // Thủ lĩnh / lính đánh quân: mỗi NHIP_DANH giây một nhát (hoặc đồng bộ nhatTq)
      h.choNhat = 0;
      if (dv.nhatTq != null && h.nhatTq !== dv.nhatTq) {
        h.nhatTq = dv.nhatTq;
        if (!t.dangDien || t.dangDien() === "dung" || t.dangDien() === "nghi") {
          t.dien("chem"); h.danhCon = dv.laLinh && t.doDai ? Math.max(NHIP_DANH, t.doDai("chem")) : NHIP_DANH;
        }
      } else if (h.kieu !== "danh" || (h.danhCon -= dt) <= 0) { // lính: chờ hết động tác (cung bắn 5 giây) mới nhát mới
        t.dien("chem"); h.danhCon = dv.laLinh && t.doDai ? Math.max(NHIP_DANH, t.doDai("chem")) : NHIP_DANH;
      }
    } else { h.choNhat = 0; if (kieu !== h.kieu) t.dien(kieu); }
    h.kieu = kieu;
    // mức hoạt ảnh: 0 gần = mỗi khung; 1 vừa = 1/3 khung; 2 xa / ngoài khung / bị ẩn = dừng
    h.dtCho = (h.dtCho || 0) + dt * heSo;
    if (!h.dien) { // đang diễn (nút thử) thì luôn chạy cho xong chuỗi động tác
      if (h.muc === 2 || !h.vo.visible) return;
      if (h.muc === 1 && ++h.demKhung % 3) return;
    }
    t.capNhat(h.dtCho); h.dtCho = 0;
  }
  const khoiNhin = new THREE.Frustum(), maNhin = new THREE.Matrix4(), cauNhin = new THREE.Sphere(new THREE.Vector3(), 1.2), huongCam = new THREE.Vector3();
  let demMuc = 0;
  // Mỗi ~0,25 giây xếp mức cho các tướng (camera bản đồ trực giao: "gần" = gần tâm màn hình). Ngoài khung hình / bị ẩn -> 2 (dừng);
  // trong khung: dayDu tướng gần tâm nhất -> 0 (mỗi khung), còn lại -> 1 (1 / 3 khung). Thủ lĩnh của bé luôn được tính trước.
  // 02/12/2026 (đo 240 / 400 / 800 lính): hình người tắt frustumCulled (xương động làm khung bao sai) nên trước đây lính NGOÀI
  // màn hình vẫn vẽ (cả bóng). Mỗi khung: cầu bao quanh vỏ (bán kính BK_CAT, rộng cho ngựa / vũ khí) ngoài khối nhìn -> ẩn h.goc
  // (không đụng h.vo.visible: game dùng để ẩn lính trong nhà...), KayKit ẩn thì không tua động tác.
  const khoiCat = new THREE.Frustum(), maCat = new THREE.Matrix4(), cauCat = new THREE.Sphere(new THREE.Vector3(), 1), BK_CAT = 1.6;
  function catKhung() {
    const cam = ctx.camera; if (!cam) return;
    cam.updateMatrixWorld(); maCat.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); khoiCat.setFromProjectionMatrix(maCat);
    cauCat.radius = BK_CAT;
    for (const h of dsHinh) {
      if (!h.goc) continue;
      cauCat.center.copy(h.vo.position); cauCat.center.y += 0.8;
      h.goc.visible = khoiCat.intersectsSphere(cauCat);
    }
  }
  function xepMuc(dt) {
    if ((demMuc -= dt) > 0) return;
    demMuc = 0.25;
    const cam = ctx.camera || null, ds = dsHinh.filter(h => h.tuong);
    if (!ds.length) return;
    for (const h of ds) if (h.demKhung == null) h.demKhung = 0;
    if (!cam) { for (const h of ds) h.muc = 0; return; }
    cam.updateMatrixWorld(); maNhin.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); khoiNhin.setFromProjectionMatrix(maNhin);
    cam.getWorldDirection(huongCam);
    const k = huongCam.y < -1e-3 ? -cam.position.y / huongCam.y : 0, tx = cam.position.x + huongCam.x * k, tz = cam.position.z + huongCam.z * k;
    // TC_D12C2: mỗi bộ dựng (tướng / lính) một hạn mức dayDu riêng
    const nhom = new Map();
    for (const h of ds) { const bd = h.bd || opt.tuongBd; if (!nhom.has(bd)) nhom.set(bd, []); nhom.get(bd).push(h); }
    for (const [bd, dsBd] of nhom) {
      const dayDu = bd ? bd.muc().dayDu : 8;
      const xa = dsBd.map(h => { cauNhin.center.copy(h.vo.position); cauNhin.center.y += 0.8;
        return { h, trong: h.vo.visible && khoiNhin.intersectsSphere(cauNhin), d: h.dv.laBan ? Math.hypot(h.vo.position.x - tx, h.vo.position.z - tz) : -1 }; })
        .sort((a, b) => a.d - b.d);
      let du = 0;
      for (const x of xa) x.h.muc = !x.trong ? 2 : du++ < dayDu ? 0 : 1;
    }
  }

  function capNhatMot(h, dt) {
    const dv = h.dv;
    if (h.cho) { h.vo.position.set(dv.x, diaHinh.doCaoDi(dv.x, dv.z), dv.z); return; } // tướng đang tải: chưa hiện
    if (h.tuong) { capNhatTuong(h, dt); return; }
    if (h.dien) { // diễn động tác trận (nút thử)
      const d = h.dien, ten = d.ds[d.i];
      if (d.t === 0) { datDongTac(h, ten, true); h.huongMuon = d.huong != null ? d.huong : Math.atan2(ctx.camera.position.x - dv.x, ctx.camera.position.z - dv.z); if (d.khiDoi) d.khiDoi(ten); }
      d.t += dt;
      if (d.t >= h.dt[ten].getClip().duration + 0.25) { d.i++; d.t = 0; }
      if (d.i >= d.ds.length) { const xong = d.khiXong; h.dien = null; hienVuKhi(h, h.vuKhiMacDinh); if (xong) xong(); }
    } else {
      h.huongMuon = dv.huongMuon;
      if (dv.viec) h.monCa = dv.viec.loai === "bai_ca"; // nhớ nguồn cuối để biết Lương thực là cá hay trái cây
      const lam = dv.trangThai === "lam" && dv.viec && dv.viec.trangThai !== "mam" && VIEC[dv.viec.loai]; // TC_D03B2: lúa chưa chín thì đứng chờ
      if (h.reo > 0 && !dv.duong.length) { h.reo -= dt; datDongTac(h, "Cheer"); } // reo mừng (dựng lều xong)
      else if (dv.duong.length) datDongTac(h, h.ngua ? "Idle" : dv.chay ? "Running_A" : "Walking_A"); // kị binh chibi: ngựa đi, người ngồi
      else if (lam) datDongTac(h, lam.dongTac, false, nhipLam && nhipLam(dv.viec.loai)); // 1 nhát = 1 tài nguyên
      else if (dv.trangThai === "xay") datDongTac(h, "Interact"); // dựng nhà (TC_D02B2b)
      else if (dv.trangThai === "danh" && dv.nhatSo != null) { // TC_D12C4b: lính chibi trong trận: một nhát mỗi đòn lõi trận báo, giữa các nhát đứng thủ
        // bộ chibi (nhan_vat.glb) chỉ có 1H / 2H_Melee_Attack_Chop, Interact... (lỗi 02/12/2026: gọi tên không có -> lính đứng im): lấy tên đầu tiên có thật
        h.choNhat = (h.choNhat || 0) + dt;
        const ten = (DANH_CHIBI[dv.vaiTro] || DANH_CHIBI.khac).find(t => h.dt[t]) || "Idle";
        if (h.nhatSo !== dv.nhatSo) { h.nhatSo = dv.nhatSo; h.choNhat = 0; if (h.dongTac === ten) h.dt[ten].reset().play(); else datDongTac(h, ten, true); }
        else if (h.choNhat > 2.6) { dv.nhatSo = null; h.choNhat = 0; datDongTac(h, ten, false, NHIP_DANH); }
        else if (h.dongTac === ten && h.dt[ten] && !h.dt[ten].isRunning()) datDongTac(h, h.dt["2H_Melee_Idle"] ? "2H_Melee_Idle" : "Idle");
        else if (h.dongTac !== ten && !/Idle/.test(h.dongTac || "")) datDongTac(h, h.dt["2H_Melee_Idle"] ? "2H_Melee_Idle" : "Idle");
      }
      else if (dv.trangThai === "danh") { // TC_D12D2: đánh quân dùng tên động tác có thật trong nhan_vat.glb (tránh kẹt Idle)
        h.choNhat = 0;
        const tenDanh = (DANH_CHIBI[dv.vaiTro] || DANH_CHIBI.khac).find(t => h.dt[t]) || "Interact";
        if (dv.nhatTq != null && h.nhatTq !== dv.nhatTq) { h.nhatTq = dv.nhatTq; if (h.dongTac === tenDanh && h.dt[tenDanh]) h.dt[tenDanh].reset().play(); else datDongTac(h, tenDanh, false, NHIP_DANH); }
        else datDongTac(h, tenDanh, false, NHIP_DANH);
      }
      else { h.choNhat = 0; datDongTac(h, "Idle"); }
      if (h.doMang) {
        const danh = dv.trangThai === "danh";
        const mon = danh ? null : monCua(h);
        // lúc làm chỉ còn bó củi trên lưng; đồ ôm / xách chỉ hiện khi không làm; khi đánh cất đồ để cầm gậy/rìu
        hienMon(h, lam ? (mon === "go" ? "go" : null) : mon);
        hienVuKhi(h, danh ? (h.vuKhi.gay ? "gay" : (h.vuKhiMacDinh || "1H_Axe")) : lam ? lam.vuKhi : (mon && mon !== "go" ? null : h.vuKhiMacDinh));
      }
    }
    if (h.huongMuon != null) {
      let d = h.huongMuon - h.huong; d = Math.atan2(Math.sin(d), Math.cos(d));
      h.huong += d * Math.min(1, dt * 12);
      h.goc.rotation.y = h.huong;
    }
    h.vo.position.set(dv.x, diaHinh.doCaoDi(dv.x, dv.z), dv.z);
    if (h.goc.visible) h.tron.update(dt); // ngoài màn hình: khỏi tua (catKhung)
    if (h.sauCapNhat) h.sauCapNhat(dt); // kị binh chibi: ngựa chạy chân + người ngồi (dt3d_linh.js themNgua)
  }

  return {
    dsHinh, tao, xoa,
    doiMauPhe(h, hex) { // TC_D12C4e2: đổi màu áo lính / nông dân đang vẽ (Thủ lĩnh giữ áo bé chọn)
      if (!h || !h.dv || h.vaiTro === "thu_linh") return;
      h.dv.mauPhe = hex || null;
      if (h.tuong && h.tuong.doiMauPhe) { h.tuong.doiMauPhe(hex); return; }
      if (!h.tuong && h.vlRieng && h.mauGoc) {
        h.vlRieng.map = anhDaDoiMau(h.mauGoc.da, h.mauGoc.toc, hex || h.mauGoc.aoMacDinh);
        h.vlRieng.needsUpdate = true;
      }
    },
    capNhat(dt) { catKhung(); xepMuc(dt); for (const h of dsHinh) capNhatMot(h, dt); }, // TC_D12C2: cả khi chỉ có lính thật
    reo(h, giay) { h.reo = giay || 2.5; },
    themDongTac(clip) { clipTran = clip; for (const h of dsHinh) if (h.tron) for (const c of clip) if (!h.dt[c.name]) h.dt[c.name] = h.tron.clipAction(c); },
    dien(h, ds, khiDoi, khiXong, huong) {
      if (!h.tron) { if (khiXong) khiXong(); return; } // tướng thật / đang tải: không có động tác KayKit
      const vk = h.vuKhiTran || "1H_Axe"; // TC_D06D9: nông dân trong trận cầm gậy (h.vuKhiTran = "gay")
      hienVuKhi(h, vk); if (h.vuKhi[vk]) h.vuKhi[vk].visible = true; h.dien = { ds, i: 0, t: 0, khiDoi, khiXong, huong };
    }
  };
}
// 28/10/2026 19:05 - BƯỚC: TC_D03B2; 29/10/2026 - TC_D05; 30/10/2026 17:30 - TC_D06C1 (động tác "danh")
// 26/11/2026 - BƯỚC: TC_D05C0b2 (Thủ lĩnh tướng thật: tao(..., tuong) qua opt.tuongBd = dt3d_tuong_ban_do.js; chờ tải thì chưa hiện;
//              Đi / Chạy tua theo tốc độ thật; mức hoạt ảnh theo khung hình, tối đa dayDu tướng chạy đủ)
// 01/12/2026 - BƯỚC: TC_D12C3 (lính tạm: vaiTro = mã loại quân, hoSo.mauLinh / vuKhiLinh (gay | xien | cung | null) / coLinh; taoCung)
// 03/12/2026 - BƯỚC: TC_D12C4e (dv.mauPhe: áo chibi lính / nông dân màu phe; lính người thật bd.tao(glb, mau, mauPhe))
// 27/11/2026 11:xx - BƯỚC: TC_D06D9 (gậy gỗ taoGay theo chỗ cầm rìu hai tay; h.vuKhiTran cho dien; opt.coNongDan = cỡ nông dân)
// 01/12/2026 - BƯỚC: TC_D12C2 (lính người thật: tao(dv có laLinh, ..., tuong) với kq.bd = dt3d_linh_that.js; tocChan theo hình; mức hoạt ảnh theo từng bộ dựng)
// 02/12/2026 05:xx - BƯỚC: TC_D12C2 (sửa sau khi người dùng xem: cung chibi cầm đúng giữa cánh cung; kị binh chibi gọi h.sauCapNhat, người cưỡi Idle khi đi)
// 02/12/2026 06:xx - BƯỚC: TC_D12C2 (catKhung: lính / nông dân ngoài màn hình ẩn h.goc, KayKit khỏi tua; đo 240/400/800 lính)
// 02/12/2026 06:xx - BƯỚC: TC_D12C2 (lính đánh: chờ hết động tác đánh mới nhát mới)
// 02/12/2026 - BƯỚC: TC_D12C4b (lính trong trận đánh quái: một nhát mỗi đòn lõi báo (dv.nhatSo); túi tên chibi)
// 02/12/2026 - BƯỚC: TC_D12C4c (Thủ lĩnh tướng thật diễn "phep" khi dv.phepSo tăng (phép giúp quân))
// 03/12/2026 22:01 - BƯỚC: TC_D12C4e (dv.mauPhe: áo chibi lính / nông dân màu phe; lính người thật bd.tao(glb, mau, mauPhe))
// 05/12/2026 09:12 - BƯỚC: TC_D12C4e2 (doiMauPhe đổi màu sống áo lính người thật & chibi / nông dân)
// 16/12/2026 17:23 - BƯỚC: TC_D12D2 (vá đứng im khi đánh: chọn clip có thật ở KayKit, cất đồ vác để cầm rìu/gậy, gỡ kẹt nhatSo & đồng bộ nhatTq)
