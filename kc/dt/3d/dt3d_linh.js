// ================================================================
// FILE: dt/3d/dt3d_linh.js  (ES module) - LÍNH Ở THUNG LŨNG + BẢNG NHÀ SINH LÍNH
// CHỨC NĂNG (TC_D12C3; đặc tả repo_rieng dau_truong_tri_thuc/dac_ta_quan.md mục 5 + 6.8):
//   - HÌNH TẠM của lính tới khi có hình thật (TC_D12C2): thân nông dân KayKit, áo màu theo loại, vũ khí đơn giản
//     (bộ binh gậy, cung binh cung, kị binh giáo + ngựa khối, thầy hồi máu tay không). hoSoLinh -> hồ sơ cho boNv.tao.
//   - Cờ ⛳ điểm tập hợp của nhà sinh (cột + lá cờ, cắm ở ct.tapHop).
//   - Bảng nhà sinh ở thanh dưới (nhà của mình đã xong): ô trái = hàng sinh (đơn vị đầu: % + giây còn / chờ chỗ ở) + chỉ số
//     loại đang xem (❤️ ⚔️ 🛡 💨, giá, ⏱); nút: mỗi loại (biến thể) một nút — chạm lần 1 xem, chạm lần 2 xếp 1; ➕5 xếp 5;
//     nút đơn vị đầu hàng (chạm = huỷ, hoàn 100 %); ⏳+n (chạm = huỷ cuối hàng); ⛳ rồi chạm đất = điểm tập hợp.
//     Mọi số (giá, giây, hàng tối đa, chỉ số) đọc từ cấu hình đã trộn Quản trị qua dt_nha_sinh.js + dt_quan.js.
// HÀM KHAI RA:
//   hoSoLinh(NV, loai, chungLoai, so) -> hồ sơ KayKit; themNgua(h) (kị binh)
//   taoCoTapHop(ctx, diaHinh) -> { dat(id, x, z), bo(id) }
//   taoBangNhaSinh(o) -> { tt(ct, tt) (điền ô trái + nút), dangTapHop() }
//     o = { mayChu, ten, lang, cauHinh, cauHinhTranDau, be, baoGoiY, nhanKho, kho(), dk, khiDoi(ct) }
// BƯỚC: TC_D12C3 - NGÀY: 01/12/2026 (sửa 02/12/2026 TC_D12C2: ngựa khối chạy chân + quay theo người, người cưỡi ngồi)
// ================================================================
import * as THREE from "three";

// Hình tạm theo loại quân (chỉ là hình vẽ, không phải số cân bằng; TC_D12C2 thay bằng hình thật)
const HINH_TAM = {
  bo_binh: { mau: "#a1392f", vk: "gay" }, cung_binh: { mau: "#3d7a3a", vk: "cung", tui: { lech: [-0.12, 0, 0], xoay: [-12, 0, 28], co: 1.2 } }, ki_binh: { mau: "#33568f", vk: "xien", ngua: true },
  thay_hoi_mau: { mau: "#efe6d2", vk: null }, xe_pha_cua: { mau: "#6b4524", vk: "gay" }, xe_ban_da: { mau: "#6b4524", vk: "gay" }
};
export function hoSoLinh(NV, loai, chungLoai, so) {
  const t = HINH_TAM[loai] || { mau: "#777777", vk: "gay" };
  return Object.assign({}, NV.hoSoNongDan(chungLoai || "nhan", so || 0), { mauLinh: t.mau, vuKhiLinh: t.vk, coLinh: 1.06, tuiTen: t.tui || null }); // TC_D12C4b: túi tên chibi (gắn ở dt3d_nhan_vat.js)
}
const coNgua = loai => !!(HINH_TAM[loai] && HINH_TAM[loai].ngua);
// Ngựa khối (kị binh): thân, cổ, đầu, 4 chân, đuôi; người ngồi cao lên
const vlNgua = new THREE.MeshLambertMaterial({ color: "#7a4e2a" }), vlBom = new THREE.MeshLambertMaterial({ color: "#3a2616" });
// 02/12/2026 (người dùng: "ngựa không thấy chuyển động; kị binh thì người ngồi, đánh còn ngựa đi"): ngựa quay theo người, 4 chân
// đong đưa theo quãng đường thật (đứng yên thì chân thẳng), thân nhấp nhô; người ngồi (đùi đưa ra trước, gối gập) — dt3d_nhan_vat.js
// gọi h.sauCapNhat(dt) sau mỗi khung và cho người cưỡi dùng Idle thay Walking / Running (ngựa đi, người không bước).
const GOC_DUI = 1.35, GOC_GOI = 1.5, DANG = 0.55, BUOC = 0.9, CAO_YEN = 0.24; // radian; BUOC = quãng đường (ô) một nhịp chân
export function themNgua(h) {
  if (!h || !h.vo || !h.goc) return;
  const g = new THREE.Group(), than = new THREE.Group(), hop = (r, c, s, vl, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(r, c, s), vl); m.position.set(x, y, z); m.castShadow = true; return m; };
  than.add(hop(0.26, 0.26, 0.7, vlNgua, 0, 0.42, 0), hop(0.16, 0.34, 0.16, vlNgua, 0, 0.62, 0.36), hop(0.14, 0.14, 0.3, vlNgua, 0, 0.78, 0.5), hop(0.05, 0.22, 0.12, vlBom, 0, 0.72, 0.28));
  const duoi = hop(0.06, 0.3, 0.06, vlBom, 0, 0.42, -0.4); duoi.rotation.x = 0.5; than.add(duoi);
  const chan = [];
  for (const [x, z] of [[-0.09, -0.26], [0.09, -0.26], [-0.09, 0.26], [0.09, 0.26]]) { // khớp háng ở trên, chân thõng xuống
    const p = new THREE.Group(); p.position.set(x, 0.32, z); p.add(hop(0.07, 0.32, 0.07, vlNgua, 0, -0.16, 0)); g.add(p); chan.push(p);
  }
  g.add(than); h.vo.add(g); h.ngua = g;
  h.goc.position.y += CAO_YEN;
  const ten = n => h.goc.getObjectByName(n) || h.goc.getObjectByName(n.replace(".", ""));
  const xuong = ["upperleg.l", "upperleg.r", "lowerleg.l", "lowerleg.r"].map(ten);
  const nghi = xuong.map(x => x && x.quaternion.clone()), q = new THREE.Quaternion(), e = new THREE.Euler();

  let pha = 0, cu = null;
  h.sauCapNhat = dt => {
    g.rotation.y = h.goc.rotation.y; g.visible = h.goc.visible; // ngoài màn hình thì ẩn cùng người (catKhung)
    const p = h.vo.position, d = cu ? Math.hypot(p.x - cu.x, p.z - cu.z) : 0; cu = { x: p.x, z: p.z };
    const dv = h.dv, vMin = dv && dv.duong && dv.duong.length ? (dv.chay ? 1.6 : 0.8) : 0; // đang có lệnh đi mà chưa nhích (trang xem thử) vẫn bước
    const v = Math.max(vMin, dt > 0 ? Math.min(d / dt, 8) : 0);
    h.vNgua = (h.vNgua || 0) + (v - (h.vNgua || 0)) * Math.min(1, dt * 8);
    const dang = Math.min(1, h.vNgua / 0.3); // 0 đứng yên -> 1 đang đi
    pha += h.vNgua * dt / BUOC * Math.PI * 2;
    const bien = 0.55 * dang;
    chan[0].rotation.x = chan[3].rotation.x = Math.sin(pha) * bien; // chéo cặp: trái sau + phải trước
    chan[1].rotation.x = chan[2].rotation.x = -Math.sin(pha) * bien;
    than.position.y = Math.abs(Math.sin(pha)) * 0.035 * dang;
    h.goc.position.y = CAO_YEN + than.position.y;
    // người ngồi: ghi đè xương chân sau động tác KayKit
    for (let i = 0; i < 2; i++) {
      const u = xuong[i], l = xuong[i + 2];
      const k = h.thamNgua || {}; // trang xem thử chỉnh góc (radian): { dui, goi, dang }
      const dui = k.dui != null ? k.dui : GOC_DUI, goi = k.goi != null ? k.goi : GOC_GOI, da = k.dang != null ? k.dang : DANG;
      if (u) { e.set(-dui, 0, i ? -da : da); u.quaternion.copy(nghi[i]).multiply(q.setFromEuler(e)); }
      if (l) { e.set(goi, 0, 0); l.quaternion.copy(nghi[i + 2]).multiply(q.setFromEuler(e)); }
    }
  };
}
export function quayNgua(h) { if (h && h.ngua && h.goc) h.ngua.rotation.y = h.goc.rotation.y; }
export const laNgua = coNgua;

// Cờ ⛳ điểm tập hợp
export function taoCoTapHop(ctx, diaHinh) {
  const ds = new Map();
  const vlCot = new THREE.MeshLambertMaterial({ color: "#6b4524" }), vlCo = new THREE.MeshLambertMaterial({ color: "#e0402f", side: THREE.DoubleSide });
  function dat(id, x, z) {
    let c = ds.get(id);
    if (!c) {
      c = new THREE.Group();
      const cot = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.3, 6), vlCot); cot.position.y = 0.65;
      const co = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.3), vlCo); co.position.set(0.23, 1.12, 0);
      c.add(cot, co); ctx.canh.add(c); ds.set(id, c);
    }
    c.position.set(x, diaHinh.doCaoDi ? diaHinh.doCaoDi(x, z) : 0, z);
  }
  function bo(id) { const c = ds.get(id); if (c) { ctx.canh.remove(c); ds.delete(id); } }
  return { dat, bo, ds: () => [...ds.keys()] };
}

// Bảng nhà sinh (thanh dưới)
export function taoBangNhaSinh(o) {
  const NS = window.KC_DT_NHA_SINH, KQ = window.KC_DT_QUAN;
  const CH = o.cauHinh, TN = (CH.lang && CH.lang.taiNguyen) || {};
  let Q = KQ.tao(KQ.gom(CH, o.cauHinhTranDau || {}));
  const chon = new Map(); // id nhà -> khoá loại đang xem "loai|bienThe"
  let dangGui = false, tapHopCho = null; // nhà đang chờ chạm đất đặt ⛳
  const L = l => CH.quan.loai[l] || {};
  const tk = () => o.be.thoiKy || "do_da";
  const capQuan = () => 1; // TC_D12C7 ghi cấp quân thật
  const giaGon = gia => Object.keys(gia || {}).map(t => gia[t] + ((TN[t] || {}).bieuTuong || t)).join(" ");
  const giaChu = gia => Object.keys(gia || {}).map(t => gia[t] + " " + ((TN[t] || {}).bieuTuong || t)).join(" + ");
  const giayChu = s => (s >= 60 ? Math.floor(s / 60) + "p" + (s % 60 ? s % 60 + "s" : "") : s + "s");
  // các lựa chọn của nhà: [{ khoa, loai, bt, ten, bieuTuong, khoa (lý do) }]
  function luaChon(ct) {
    const m = CH.congTrinh[ct.loai] || {}, ds = [];
    for (const l of m.sinh || []) {
      if (!CH.quan.loai[l]) continue;
      const Lq = L(l), moTk = NS.moDuoc(Lq.moTu, tk());
      const bts = Lq.bienThe ? Object.keys(Lq.bienThe) : [null];
      for (const bt of bts) {
        const B = bt ? Lq.bienThe[bt] : null, khoaCap = B && typeof B.moTuCap === "number" && capQuan() < B.moTuCap ? B.moTuCap : null;
        const tenTk = (Lq.tenThoiKy && Lq.tenThoiKy[tk()]) || Lq.ten || l;
        ds.push({ khoa: l + "|" + (bt || ""), loai: l, bt, ten: B && B.ten ? B.ten : tenTk, bieuTuong: Lq.bieuTuong || "🪖",
          khoaLy: !moTk ? "chua_mo" : khoaCap ? "cap" : null, capCan: khoaCap, moTu: Lq.moTu });
      }
    }
    return ds;
  }
  const chuoiChiSo = (lc, ct) => {
    const c = Q.chiSoLinh(lc.loai, { toc: o.lang.chungLoai, cap: 1, thoiKy: tk(), bienThe: lc.bt });
    const gia = Q.giaLinh(lc.loai, o.lang.chungLoai, lc.bt), giay = Q.giaySinh(lc.loai, o.lang.chungLoai, ct.cap || 1, lc.bt);
    const p = ["❤️" + c.hp];
    if (c.cong) p.push("⚔️" + c.cong);
    if (c.def) p.push("🛡" + c.def);
    if (lc.loai === "thay_hoi_mau" && L(lc.loai).hoiMoiGiay) p.push("💚" + L(lc.loai).hoiMoiGiay + "/s");
    p.push("💨" + c.tocDo, "·", giaGon(gia), "⏱" + giayChu(giay));
    if (c.choO > 1) p.push("👥" + c.choO);
    return { chu: p.join(" "), gia, giay };
  };
  const thieu = gia => { const k = o.kho(); return Object.keys(gia).sort().find(t => (k[t] || 0) < gia[t]) || null; };

  async function xep(ct, lc, so) {
    if (dangGui) return;
    if (lc.khoaLy === "chua_mo") { o.baoGoiY("🔒 " + lc.ten + " · " + (window.KC_DT_BAN_DO.LY_DO.chua_mo(lc.moTu))); return; }
    if (lc.khoaLy === "cap") { o.baoGoiY("🔒 " + lc.ten + " · cần cấp " + lc.capCan + "."); return; }
    dangGui = true;
    const kq = await o.mayChu.xepLinh(o.ten, ct.id, lc.loai, so, lc.bt).catch(() => ({ ok: false, lyDo: "Mất kết nối." }));
    dangGui = false;
    if (!kq.ok) {
      const t = kq.ma === "thieu" && kq.thieu && TN[kq.thieu];
      o.baoGoiY("❌ " + (t ? "Thiếu " + t.ten + " (cần " + giaChu(kq.gia || {}) + ")." : kq.lyDo || "Chưa xếp được."));
      return;
    }
    ct.hangSinh = kq.hang; ct.hangDoiLuc = Date.now();
    if (kq.kho) o.nhanKho(kq.kho);
    o.baoGoiY("⏳ +" + kq.so + " " + lc.bieuTuong + " " + lc.ten + " · hàng " + kq.hang.ds.length + "/" + NS.hangToiDa(CH, ct.loai, ct.cap) + (kq.so < so ? " (xếp được " + kq.so + ")" : "") + ".");
    if (o.khiDoi) o.khiDoi(ct);
  }
  async function huy(ct, viTri) {
    if (dangGui || !ct.hangSinh) return;
    dangGui = true;
    const pt = ct.hangSinh.ds[viTri == null ? ct.hangSinh.ds.length - 1 : viTri];
    const kq = await o.mayChu.huyLinh(o.ten, ct.id, viTri).catch(() => ({ ok: false, lyDo: "Mất kết nối." }));
    dangGui = false;
    if (!kq.ok) { o.baoGoiY("❌ " + (kq.lyDo || "Chưa huỷ được.")); return; }
    ct.hangSinh = kq.hang; ct.hangDoiLuc = Date.now();
    if (kq.kho) o.nhanKho(kq.kho);
    o.baoGoiY("↩️ Huỷ " + ((L(pt && pt.l).bieuTuong) || "") + " · hoàn " + giaChu(pt && pt.g) + ".");
    if (o.khiDoi) o.khiDoi(ct);
  }
  function batTapHop(ct) {
    if (tapHopCho === ct) { tapHopCho = null; o.dk.datCheDoCham(null); o.baoGoiY("Đã thôi đặt ⛳."); return; }
    tapHopCho = ct;
    o.baoGoiY("⛳ Chạm chỗ trên bản đồ làm điểm tập hợp của " + (CH.congTrinh[ct.loai] || {}).ten + ". Chạm lại ⛳ để về cạnh nhà.");
    o.dk.datCheDoCham(async (oDat, kieu) => {
      if (kieu !== "cham" || tapHopCho !== ct) return;
      tapHopCho = null; o.dk.datCheDoCham(null);
      const kq = await o.mayChu.diemTapHop(o.ten, ct.id, oDat.px != null ? oDat.px : oDat.x + 0.5, oDat.pz != null ? oDat.pz : oDat.y + 0.5).catch(() => ({ ok: false, lyDo: "Mất kết nối." }));
      if (!kq.ok) { o.baoGoiY("❌ " + (kq.lyDo || "Chưa đặt được.")); return; }
      ct.tapHop = kq.tapHop; ct.hangDoiLuc = Date.now();
      o.baoGoiY("⛳ Điểm tập hợp mới: lính ra sẽ tới đó.");
      if (o.khiDoi) o.khiDoi(ct);
    });
  }
  async function boTapHop(ct) {
    const kq = await o.mayChu.diemTapHop(o.ten, ct.id, null, null).catch(() => ({ ok: false }));
    if (kq.ok) { ct.tapHop = null; ct.hangDoiLuc = Date.now(); o.baoGoiY("⛳ Lính ra cạnh cửa nhà."); if (o.khiDoi) o.khiDoi(ct); }
  }

  function tt(ct, t) {
    const ds = luaChon(ct);
    if (!ds.length) return t;
    let k = chon.get(ct.id);
    if (!ds.some(x => x.khoa === k)) { k = (ds.find(x => !x.khoaLy) || ds[0]).khoa; chon.set(ct.id, k); }
    const lc = ds.find(x => x.khoa === k), cs = chuoiChiSo(lc, ct);
    const h = ct.hangSinh, toiDa = NS.hangToiDa(CH, ct.loai, ct.cap), td = NS.tienDo(h, o.mayChu.gio());
    if (td) {
      const dau = L(h.ds[0].l);
      t.dong = "⏳ " + (dau.bieuTuong || "") + " " + Math.round(td.muc * 100) + "%" + (h.cho ? " · 🏠 chờ chỗ ở" : td.conGiay > 0 ? " · " + td.conGiay + "s" : " · sắp ra") + " · " + h.ds.length + "/" + toiDa;
      t.muc = td.muc;
    } else { t.dong = "Hàng trống · 0/" + toiDa; t.muc = null; }
    t.phu = cs.chu + (lc.khoaLy ? " · 🔒" : "");
    const nut = [];
    for (const x of ds) {
      const dangXem = x.khoa === k, mo = !!x.khoaLy || !!thieu(Q.giaLinh(x.loai, o.lang.chungLoai, x.bt));
      nut.push({ id: "d3Ns_" + x.loai + (x.bt ? "_" + x.bt : ""), lop: (dangXem ? "d3NutChon" : "") + (mo ? " d3NutMo" : ""),
        chu: x.bieuTuong + (x.bt ? "<span class=\"d3NsBt\">" + (x.bt === (L(x.loai).bienTheMacDinh) ? "" : "+") + "</span>" : "") + "<span class=\"d3Chu\"> " + x.ten + "</span>",
        nhan: x.ten + (dangXem ? ", chạm để xếp 1" : ", chạm để xem"),
        bam: () => { if (chon.get(ct.id) !== x.khoa) { chon.set(ct.id, x.khoa); o.baoGoiY(x.bieuTuong + " " + x.ten + " · chạm lần nữa để xếp 1."); } else xep(ct, x, 1); } });
    }
    if (!lc.khoaLy) nut.push({ id: "d3NsThem5", chu: "➕5", nhan: "Xếp 5 " + lc.ten, bam: () => xep(ct, lc, 5) });
    if (h && h.ds.length) {
      nut.push({ id: "d3NsDau", lop: "d3NutHang", chu: (L(h.ds[0].l).bieuTuong || "") + "<span class=\"d3NsPt\">" + Math.round((td ? td.muc : 0) * 100) + "%</span>", nhan: "Huỷ đơn vị đang sinh", bam: () => huy(ct, 0) });
      if (h.ds.length > 1) nut.push({ id: "d3NsCuoi", lop: "d3NutHang", chu: "⏳+" + (h.ds.length - 1), nhan: "Huỷ một đơn vị cuối hàng", bam: () => huy(ct, h.ds.length - 1) });
    }
    nut.push({ id: "d3NsTapHop", lop: tapHopCho === ct ? "d3NutChon" : "", chu: "⛳<span class=\"d3Chu\"> Tập hợp</span>", nhan: "Đặt điểm tập hợp",
      bam: () => batTapHop(ct) });
    if (ct.tapHop) nut.push({ id: "d3NsBoTapHop", chu: "🏠", nhan: "Bỏ điểm tập hợp, lính ra cạnh nhà", bam: () => boTapHop(ct) });
    t.nut.unshift(...nut);
    return t;
  }
  return { tt, dangTapHop: () => !!tapHopCho, thoiTapHop: () => { if (tapHopCho) { tapHopCho = null; o.dk.datCheDoCham(null); } }, datCauHinhTranDau: td => { Q = KQ.tao(KQ.gom(CH, td || {})); } };
}
// 01/12/2026 - BƯỚC: TC_D12C3 (tạo)
// 02/12/2026 - BƯỚC: TC_D12C4b (túi tên chibi cung binh (HINH_TAM.cung_binh.tui))
