// ================================================================
// FILE: dt/3d/dt3d_the_gioi_tran.js  (ES module) - CẦU NỐI THẾ GIỚI 3D THUNG LŨNG CHO ⚔️ THÁCH ĐẤU
// CHỨC NĂNG (TC_D12C5b2):
//   Dựng sân chiến đấu 3D của ⚔️ Thách đấu bằng CHÍNH BỘ 3D THẬT CỦA THUNG LŨNG:
//   - Mô hình & địa hình: dt3d_mo_hinh.js (lang.glb), dt3d_dia_hinh.js (mặt đất cỏ gợn, vách đồi, rừng viền).
//   - Tài nguyên thiên nhiên: dt3d_tai_nguyen.js (cây 4 loài rung khi chặt + gốc cây, mỏ đá/vàng/sắt + cục vàng, bụi quả).
//   - Công trình & cháy: dt3d_cong_trinh.js (Lều, nhà sinh lính, kho, ruộng, nhà ở, trụ tên có nỏ xoay), dt3d_chay.js, dt3d_mau_phe.js.
//   - Nhân vật & Quân: dt3d_nhan_vat.js (nông dân vác củi/đá/vàng/quả thật), dt3d_tuong_ban_do.js (Thủ lĩnh 3D thật),
//     dt3d_linh_that.js (TC_D12C2 lính người thật nhuộm màu phe ở chế độ Đẹp) & dt3d_linh.js (lính chibi + ngựa ở chế độ Nhẹ).
//   Không sửa bất kỳ file nào của Thung Lũng; chỉ bọc lõi tran (dt_tran_tgt.js) qua langAo + đồng bộ mỗi khung.
// BƯỚC: TC_D12C5b2 - NGÀY: 08/12/2026 22:39
// ================================================================
import * as THREE from "three";
import { taiGlb, taoBoMoHinh } from "./dt3d_mo_hinh.js";
import { taoDiaHinh } from "./dt3d_dia_hinh.js";
import { taoTaiNguyen } from "./dt3d_tai_nguyen.js";
import { taoCongTrinh } from "./dt3d_cong_trinh.js";
import { taoChay } from "./dt3d_chay.js";
import { taoBoNhanVat } from "./dt3d_nhan_vat.js";
import { taoTuongBanDo } from "./dt3d_tuong_ban_do.js";
import { taoLinhThat } from "./dt3d_linh_that.js";
import { hoSoLinh, themNgua, laNgua, taoCoTapHop } from "./dt3d_linh.js";
import "../dt_tuong.js";

const duongDan = p => new URL(p, import.meta.url).href;

function taoThanhMau3d(rong) {
  const g = new THREE.Group();
  const nen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.11),
    new THREE.MeshBasicMaterial({ color: "#121828", depthTest: false })
  );
  const day = new THREE.Mesh(
    new THREE.PlaneGeometry(0.8, 0.08),
    new THREE.MeshBasicMaterial({ color: "#5be37a", depthTest: false })
  );
  day.position.z = 0.004;
  nen.userData.khongSuong = true;
  day.userData.khongSuong = true;
  nen.renderOrder = 15;
  day.renderOrder = 16;
  g.add(nen, day);
  g.scale.set(rong || 1, 1, 1);
  return { g, day };
}

function hoSoCuaBen(NV, benObj, laBe, beHoSo, idSeed) {
  const toc = (benObj && benObj.toc) || "nhan";
  if (laBe && beHoSo) {
    return Object.assign({}, NV.chuanHoa(beHoSo), { thoiKy: (benObj && benObj.thoiKy) || beHoSo.thoiKy || "do_da" });
  }
  const gioi = (idSeed % 2 === 1) ? "nam" : "nu";
  return Object.assign({}, NV.chuanHoa({ chungLoai: toc, gioi }), { thoiKy: (benObj && benObj.thoiKy) || "do_da" });
}

export async function taoTheGioiTran({ ctx, cam, tran, cauHinh, be, benTaId, mauBen, baoTai, nhe, donViO }) {
  const NV = window.KC_NV;
  const DON_VI_O = donViO || 1000;
  const tt = tran.tt;

  const boNhoCh = {};
  const napCh = ten => {
    const url = duongDan("../du_lieu/" + ten + ".json");
    return boNhoCh[ten] || (boNhoCh[ten] = (window.KC_DT_CAU_HINH ? window.KC_DT_CAU_HINH.tai(ten, url) : fetch(url, { cache: "no-cache" }).then(r => r.json())).catch(() => null));
  };
  const taiTep = tep => taiGlb(duongDan("../mo_hinh/" + tep), baoTai);

  // 1. Tải tài nguyên 3D thật giống hệt Thung Lũng (tận dụng cache IndexedDB của dt3d_luu_san.js)
  const [glbLang, glbNv, soTuong, glbDongTacTuong] = await Promise.all([
    taiGlb(duongDan("../mo_hinh/lang.glb"), baoTai),
    taiGlb(duongDan("../mo_hinh/nhan_vat.glb"), baoTai),
    window.KC_DT_TUONG ? window.KC_DT_TUONG.tai({ napTep: napCh }).catch(() => null) : Promise.resolve(null),
    taiGlb(duongDan("../mo_hinh/dong_tac_tuong.glb"), baoTai).catch(() => null)
  ]);

  const tuongBd = soTuong && glbDongTacTuong
    ? taoTuongBanDo({ ctx, so: soTuong, dongTac: glbDongTacTuong, cauHinh, nhe, taiTep })
    : null;

  // Chế độ Đẹp: tải nền bộ lính người thật (TC_D12C2), không chặn vào trận
  let linhThat = null;
  const linhSan = nhe ? Promise.resolve(null) : Promise.all([
    fetch(duongDan("../du_lieu/linh.json"), { cache: "no-cache" }).then(r => r.json()),
    taiGlb(duongDan("../mo_hinh/dong_tac_linh.glb"), baoTai)
  ]).then(([so, dongTac]) => (linhThat = taoLinhThat({ ctx, so, dongTac, nhe, cauHinh, taiTep })))
    .catch(e => { console.warn("Chưa tải được lính người thật, dùng chibi", e); return null; });
  const linhBan = nhe ? null : (loai, thoiKy) => (linhThat ? linhThat.cua(loai, thoiKy) : linhSan.then(l => (l ? l.cua(loai, thoiKy) : null)));

  // Chờ sẵn tướng của chính bé để xuất hiện ngay khi vào sân
  const benTaObj = tt.dsBen.find(b => b.id === benTaId);
  const tuongBe = tuongBd ? await tuongBd.choBe(hoSoCuaBen(NV, benTaObj, true, be && be.hoSo, benTaId)) : null;

  // 2. Adapter langAo & banDoAo truyền thẳng vào các module 3D của Thung Lũng
  const dsNghe = [];
  const phat = su => { for (const fn of dsNghe) fn(su); };
  const banDoAo = {
    rong: tt.rong,
    cao: tt.cao,
    hatGiong: tt.hatGiong || 2026,
    vien: { soCayXa: Math.round(tt.rong * 3.2), soCayGan: Math.round(tt.rong * 0.7) },
    leu: null,
    ruong: [],
    trangTri: [],
    lua: null
  };

  const coNguon = ng => (ng.banDau >= 300 ? "to" : ng.banDau >= 180 ? "vua" : "nho");
  const lechNguon = id => ((id * 9301 + 49297) % 233280) / 233280;
  const mapNguonAo = new Map();
  const dsNguonAo = tt.dsNguon.map(ng => {
    const nAo = {
      id: ng.id,
      loai: ng.loai,
      x: ng.ox + 0.5,
      z: ng.oz + 0.5,
      o: { x: ng.ox, y: ng.oz },
      giong: ng.id,
      co: coNguon(ng),
      lech: lechNguon(ng.id),
      con: ng.truLuong,
      toiDa: ng.banDau || 1,
      trangThai: "chin"
    };
    mapNguonAo.set(ng.id, nAo);
    return nAo;
  });

  const chuyenCtAo = c => {
    const can = Math.max(1, c.canMs || 1);
    return {
      id: c.id,
      loai: c.loai,
      x: c.ox,
      y: c.oz,
      rong: c.rong || 2,
      sau: c.sau || 2,
      xong: !!c.xong,
      tienDo: c.xong ? 1 : Math.max(0.02, Math.min(1, (c.tienDoMs || 0) / can)),
      mau: c.hp,
      mauToiDa: c.toiDa || c.hp || 1,
      cuaMinh: c.ben === benTaId,
      chu: String(c.ben),
      hongLuc: null,
      phaHuyLuc: null
    };
  };

  const mapCtAo = new Map();
  const dsCtAo = [];
  for (const c of tt.dsCongTrinh) {
    const ca = chuyenCtAo(c);
    mapCtAo.set(c.id, ca);
    dsCtAo.push(ca);
  }

  const langAo = {
    CHF: cauHinh,
    kcSuoi: () => 999,
    nuaSuoi: 0,
    cau: [],
    nguon: dsNguonAo,
    gocCay: [],
    congTrinh: dsCtAo,
    donVi: [],
    nghe(fn) { dsNghe.push(fn); },
    bayGio: () => Date.now(),
    dangSong: n => !!(n && n.con > 0),
    nguonTheoMa: id => mapNguonAo.get(id) || null,
    ruongGiaiDoan: () => ({ gd: "chin", f: 1 })
  };

  // 3. Khởi tạo các lớp 3D thật của Thung Lũng
  const moHinh = taoBoMoHinh(ctx, glbLang);
  const diaHinh = taoDiaHinh(ctx, moHinh, banDoAo, langAo);
  const taiNguyen = taoTaiNguyen(ctx, moHinh, diaHinh, langAo);
  const congTrinhVe = taoCongTrinh(ctx, moHinh, diaHinh, banDoAo, cam.huong, langAo, {
    mauPhe: chu => mauBen(Number(chu)),
    doMai: (cauHinh && cauHinh.phe && cauHinh.phe.doMai)
  });

  let chayBd = null;
  try {
    if (window.KC_DT_TRU_TRAN) {
      chayBd = taoChay({ ctx, lang: langAo, cauHinh, doCao: diaHinh.doCao, hinhCt: id => congTrinhVe.hinhCt(id) });
    }
  } catch (e) { console.warn("Chưa dựng được lửa cháy", e); }

  const boNv = taoBoNhanVat(ctx, glbNv, moHinh, diaHinh, NV, {
    nhipLam: () => 1.5,
    tuongBd,
    coNongDan: () => ((cauHinh && cauHinh.banDo && cauHinh.banDo.nongDan && cauHinh.banDo.nongDan.co))
  });
  const coTapHop = taoCoTapHop(ctx, diaHinh);

  // Thánh vật trên bản đồ
  const mapTv = new Map();
  const vlBeTv = new THREE.MeshLambertMaterial({ color: "#8d8a86" });
  const vlNgocTv = new THREE.MeshLambertMaterial({ color: "#ffe066", emissive: "#b87600" });
  for (const tv of tt.dsThanhVat || []) {
    const g = new THREE.Group();
    const x = tv.ox + 0.5, z = tv.oz + 0.5;
    const beDe = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.74, 0.3, 8).translate(0, 0.15, 0), vlBeTv);
    const ngoc = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0).translate(0, 0.85, 0), vlNgocTv);
    beDe.castShadow = !nhe;
    g.add(beDe, ngoc);
    g.position.set(x, diaHinh.doCao(x, z), z);
    ctx.canh.add(g);
    mapTv.set(tv.id, { nhom: g, ngoc, tv });
  }

  // Overlay vòng chọn + thanh máu cho Công trình và Đơn vị (tách ngoài nhom nhà để không ảnh hưởng raycast/cháy)
  const mapCtUi = new Map(); // ct.id -> { nhom, vong, tm }
  const mapDvState = new Map(); // u.id -> { dvAo, h, uiNhom, vong, tm, laThuLinh, cuXm, cuZm, cuTiepDanh, danhDen, mauPhe }
  const hinhVongDv = new THREE.RingGeometry(0.38, 0.48, 24).rotateX(-Math.PI / 2).translate(0, 0.05, 0);
  const hinhNgocHocVien = new THREE.OctahedronGeometry(0.18, 0);
  const vlHocVien = new THREE.MeshLambertMaterial({ color: "#5fb8ff", emissive: "#154678" });
  const vlDenTho = new THREE.MeshLambertMaterial({ color: "#ffe26a", emissive: "#9a6500" });

  function ganDauHieuRiengCt(ctAo) {
    if (ctAo.loai !== "hoc_vien" && ctAo.loai !== "den_tho") return;
    const h = congTrinhVe.hinhCt(ctAo.id);
    if (!h || !h.nha || h.nha.userData.daGanDau) return;
    h.nha.userData.daGanDau = true;
    const dau = new THREE.Mesh(hinhNgocHocVien, ctAo.loai === "den_tho" ? vlDenTho : vlHocVien);
    dau.position.set(0, 2.35, 0);
    h.nha.add(dau);
  }

  function taoHoacLayCtUi(c) {
    let ui = mapCtUi.get(c.id);
    if (!ui) {
      const w = c.rong || 2, s = c.sau || 2;
      const nhom = new THREE.Group();
      const vong = new THREE.Mesh(
        new THREE.RingGeometry(Math.max(w, s) * 0.54, Math.max(w, s) * 0.62, 28).rotateX(-Math.PI / 2).translate(0, 0.05, 0),
        new THREE.MeshBasicMaterial({ color: "#ffd36b", side: THREE.DoubleSide })
      );
      vong.userData.khongSuong = true;
      vong.visible = false;
      const cao = c.loai === "tru_ten" ? 3.5 : (c.loai === "ruong" ? 0.9 : 2.35);
      const tm = taoThanhMau3d(Math.max(1.2, w * 0.65));
      tm.g.position.set(0, cao, 0);
      nhom.add(vong, tm.g);
      const cx = c.ox + w / 2, cz = c.oz + s / 2;
      nhom.position.set(cx, diaHinh.doCao(cx, cz), cz);
      ctx.canh.add(nhom);
      ui = { nhom, vong, tm };
      mapCtUi.set(c.id, ui);
    }
    return ui;
  }

  function taoDvMoi(u) {
    const benObj = tt.dsBen.find(b => b.id === u.ben);
    const thoiKy = (benObj && benObj.thoiKy) || "do_da";
    const chungLoai = (benObj && benObj.toc) || "nhan";
    const mauHex = mauBen(u.ben);
    const laThuLinh = u.loai === "thu_linh";
    const laNongDan = u.loai === "nong_dan";
    const laLinh = !laThuLinh && !laNongDan;
    const x = u.xm / DON_VI_O, z = u.zm / DON_VI_O;

    const dvAo = {
      id: u.id,
      x,
      z,
      huongMuon: 0,
      duong: [],
      chay: false,
      trangThai: "dung",
      viec: null,
      mang: { loai: u.tui && u.tui.loai ? u.tui.loai : null, so: u.tui ? (u.tui.so || 0) : 0 },
      laBan: u.ben !== benTaId,
      chu: String(u.ben),
      laLinh,
      loaiLinh: u.loai,
      vaiTro: u.loai,
      mauPhe: mauHex,
      nhatSo: 0,
      phepSo: 0
    };

    let h;
    if (laThuLinh) {
      const hs = hoSoCuaBen(NV, benObj, u.ben === benTaId, be && be.hoSo, u.ben);
      const tuong = u.ben === benTaId && tuongBe
        ? tuongBe
        : (tuongBd ? tuongBd.cua(hs, u.ben === benTaId) : undefined);
      h = boNv.tao(dvAo, "thu_linh", hs, tuong);
    } else if (laNongDan) {
      h = boNv.tao(dvAo, "nong_dan", NV.hoSoNongDan(chungLoai, u.id));
    } else {
      const lt = linhBan ? linhBan(u.loai, thoiKy) : undefined;
      h = boNv.tao(dvAo, u.loai, hoSoLinh(NV, u.loai, chungLoai, u.id), lt);
      if (laNgua(u.loai)) {
        if (!lt) themNgua(h);
        else if (lt.then) lt.then(k => { if ((!k || !k.glb) && mapDvState.has(u.id)) themNgua(h); }, () => { if (mapDvState.has(u.id)) themNgua(h); });
      }
    }

    const uiNhom = new THREE.Group();
    const vong = new THREE.Mesh(
      hinhVongDv,
      new THREE.MeshBasicMaterial({ color: laThuLinh ? mauHex : "#7fe3a0", side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    vong.userData.khongSuong = true;
    vong.visible = laThuLinh;
    const tm = taoThanhMau3d(laThuLinh ? 1.25 : 0.9);
    tm.g.position.set(0, laThuLinh ? 1.85 : 1.4, 0);
    uiNhom.add(vong, tm.g);
    uiNhom.position.set(x, diaHinh.doCaoDi(x, z), z);
    ctx.canh.add(uiNhom);

    mapDvState.set(u.id, {
      dvAo,
      h,
      uiNhom,
      vong,
      tm,
      laThuLinh,
      mauPhe: mauHex,
      cuXm: u.xm,
      cuZm: u.zm,
      cuTiepDanh: u.tiepDanhTick || 0,
      danhDen: 0
    });
  }

  // Khởi tạo ngay đơn vị & dấu hiệu công trình ban đầu
  for (const c of dsCtAo) ganDauHieuRiengCt(c);
  for (const u of tt.dsDonVi) {
    if (u.hp > 0) taoDvMoi(u);
  }

  // 4. Đồng bộ mỗi khung / mỗi tick
  let danhSachChonDv = [];
  let idChonCt = null;
  const dsCoTapHopId = new Set();

  function datChon({ dsChonDv, ctChonId }) {
    danhSachChonDv = dsChonDv || [];
    idChonCt = ctChonId || null;
  }

  function dongBo(dt, luc) {
    const tMs = luc != null ? luc : performance.now();

    // 4a. Nguồn tài nguyên
    for (const ng of tt.dsNguon) {
      const nAo = mapNguonAo.get(ng.id);
      if (!nAo || nAo.con === ng.truLuong) continue;
      const cu = nAo.con;
      nAo.con = ng.truLuong;
      if (ng.truLuong <= 0 && cu > 0) {
        if (nAo.loai === "cay") langAo.gocCay.push({ o: nAo.o, x: nAo.x, z: nAo.z, co: nAo.co, giong: nAo.giong });
        phat({ loai: "het_nguon", n: nAo });
      } else if (ng.truLuong < cu) {
        phat({ loai: "lay", n: nAo });
      }
    }

    // 4b. Công trình + cháy + vòng chọn + cờ tập hợp
    const ctSong = new Set();
    for (const c of tt.dsCongTrinh) {
      if (c.hp <= 0) continue;
      ctSong.add(c.id);
      let ca = mapCtAo.get(c.id);
      if (!ca) {
        ca = chuyenCtAo(c);
        mapCtAo.set(c.id, ca);
        dsCtAo.push(ca);
        phat({ loai: "cong_trinh", ct: ca });
        ganDauHieuRiengCt(ca);
      } else {
        const xongCu = ca.xong;
        const can = Math.max(1, c.canMs || 1);
        ca.xong = !!c.xong;
        ca.tienDo = c.xong ? 1 : Math.max(0.02, Math.min(1, (c.tienDoMs || 0) / can));
        ca.mau = c.hp;
        ca.mauToiDa = c.toiDa || c.hp || 1;
        ca.cuaMinh = c.ben === benTaId;
        if (ca.chu !== String(c.ben)) {
          ca.chu = String(c.ben);
          congTrinhVe.capNhatMauPhe(ca.chu);
        }
        if (!xongCu && ca.xong) phat({ loai: "xay_xong", ct: ca });
      }

      const thay = c.ben === benTaId || tran.tamNhin.daKhamPhaO(benTaId, Math.floor(c.ox + (c.rong || 2) / 2), Math.floor(c.oz + (c.sau || 2) / 2));
      const hCt = congTrinhVe.hinhCt(c.id);
      if (hCt && hCt.nhom) hCt.nhom.visible = thay;

      const ui = taoHoacLayCtUi(c);
      ui.nhom.visible = thay;
      if (thay) {
        const tiLe = Math.max(0, Math.min(1, c.hp / Math.max(1, c.toiDa)));
        ui.tm.day.scale.x = Math.max(0.01, tiLe);
        ui.tm.day.position.x = -0.4 * (1 - tiLe);
        ui.tm.day.material.color.set(c.ben === benTaId ? (tiLe < 0.3 ? "#ffa726" : "#5be37a") : "#ff5252");
        ui.tm.g.visible = tiLe < 0.999 || idChonCt === c.id;
        ui.vong.visible = idChonCt === c.id;
        if (cam.camera) ui.tm.g.quaternion.copy(cam.camera.quaternion);
      }
    }

    // Công trình bị phá hủy: cho hiệu ứng sập đổ ~1.5s rồi xóa hẳn
    for (const [id, ca] of mapCtAo.entries()) {
      if (ctSong.has(id)) continue;
      if (ca.phaHuyLuc == null) {
        ca.mau = 0;
        ca.phaHuyLuc = langAo.bayGio() - 28500;
        const ui = mapCtUi.get(id);
        if (ui) { ctx.canh.remove(ui.nhom); mapCtUi.delete(id); }
      } else if (langAo.bayGio() - ca.phaHuyLuc >= 30000) {
        phat({ loai: "bo_cong_trinh", ct: ca });
        mapCtAo.delete(id);
        const idx = dsCtAo.indexOf(ca);
        if (idx >= 0) dsCtAo.splice(idx, 1);
      }
    }

    // Cờ ⛳ điểm tập hợp khi đang chọn nhà sinh lính của mình
    const canCo = new Set();
    if (idChonCt) {
      const ctChon = tt.dsCongTrinh.find(c => c.id === idChonCt && c.hp > 0 && c.ben === benTaId && c.xong && c.tapHop);
      if (ctChon) {
        canCo.add(ctChon.id);
        coTapHop.dat(ctChon.id, ctChon.tapHop.ox + 0.5, ctChon.tapHop.oz + 0.5);
        dsCoTapHopId.add(ctChon.id);
      }
    }
    for (const id of [...dsCoTapHopId]) {
      if (!canCo.has(id)) { coTapHop.bo(id); dsCoTapHopId.delete(id); }
    }

    // 4c. Đơn vị
    const dvSong = new Set();
    langAo.donVi.length = 0;
    for (const u of tt.dsDonVi) {
      if (u.hp <= 0) continue;
      dvSong.add(u.id);
      if (!mapDvState.has(u.id)) taoDvMoi(u);
      const st = mapDvState.get(u.id);
      const { dvAo, h, uiNhom, vong, tm } = st;

      const x = u.xm / DON_VI_O, z = u.zm / DON_VI_O;
      langAo.donVi.push({ x, z });

      const dxMuc = x - dvAo.x, dzMuc = z - dvAo.z;
      const kcMuc = Math.hypot(dxMuc, dzMuc);
      if (kcMuc > 3.5) {
        dvAo.x = x; dvAo.z = z;
      } else if (kcMuc > 0.002) {
        const buoc = Math.min(1, (dt || 0.05) * 16);
        dvAo.x += dxMuc * buoc;
        dvAo.z += dzMuc * buoc;
      }

      const dxLenh = u.xm - st.cuXm, dzLenh = u.zm - st.cuZm;
      const dangDiLenh = (dxLenh * dxLenh + dzLenh * dzLenh > 4) || (kcMuc > 0.06);
      if (dxLenh * dxLenh + dzLenh * dzLenh > 4) {
        dvAo.huongMuon = Math.atan2(dxLenh, dzLenh);
        st.cuXm = u.xm;
        st.cuZm = u.zm;
      } else if (kcMuc > 0.03) {
        dvAo.huongMuon = Math.atan2(dxMuc, dzMuc);
      }

      if ((u.tiepDanhTick || 0) !== st.cuTiepDanh) {
        st.cuTiepDanh = u.tiepDanhTick || 0;
        dvAo.nhatSo++;
        st.danhDen = tMs + 950;
      }

      dvAo.duong = dangDiLenh ? [{ x, z }] : [];
      dvAo.chay = !!(dangDiLenh && u.loai === "ki_binh");

      if (tMs < st.danhDen) {
        dvAo.trangThai = "danh";
        dvAo.viec = null;
      } else if (u.viec && u.viec.kieu === "xay" && !dangDiLenh) {
        dvAo.trangThai = "xay";
        dvAo.viec = null;
      } else if (u.viec && (u.viec.kieu === "khai_thac" || u.viec.kieu === "lam") && !dangDiLenh) {
        const ng = u.viec.nguonId ? mapNguonAo.get(u.viec.nguonId) : null;
        dvAo.trangThai = "lam";
        dvAo.viec = { loai: ng ? ng.loai : (u.viec.ruongId ? "ruong" : "cay"), trangThai: "chin" };
      } else {
        dvAo.trangThai = "dung";
        dvAo.viec = null;
      }

      dvAo.mang = {
        loai: u.tui && u.tui.loai ? u.tui.loai : null,
        so: u.tui ? (u.tui.so || 0) : 0
      };

      const mauMoi = mauBen(u.ben);
      if (st.mauPhe !== mauMoi) {
        st.mauPhe = mauMoi;
        boNv.doiMauPhe(h, mauMoi);
      }

      const thay = u.ben === benTaId || tran.tamNhin.thayO(benTaId, u.ox, u.oz);
      h.vo.visible = thay;
      uiNhom.visible = thay;

      if (thay) {
        uiNhom.position.set(dvAo.x, diaHinh.doCaoDi(dvAo.x, dvAo.z), dvAo.z);
        const tiLe = Math.max(0, Math.min(1, u.hp / Math.max(1, u.toiDa)));
        tm.day.scale.x = Math.max(0.01, tiLe);
        tm.day.position.x = -0.4 * (1 - tiLe);
        tm.day.material.color.set(u.ben === benTaId ? (tiLe < 0.3 ? "#ffa726" : "#5be37a") : "#ff5252");
        const dangChon = danhSachChonDv.includes(u.id);
        tm.g.visible = tiLe < 0.999 || dangChon;
        if (dangChon) {
          vong.visible = true;
          vong.material.color.set(st.laThuLinh ? "#ffc24b" : "#7fe3a0");
          vong.material.opacity = 0.95;
        } else if (st.laThuLinh) {
          vong.visible = true;
          vong.material.color.set(mauMoi);
          vong.material.opacity = 0.55;
        } else {
          vong.visible = false;
        }
        if (cam.camera) tm.g.quaternion.copy(cam.camera.quaternion);
      }
    }

    for (const [id, st] of mapDvState.entries()) {
      if (dvSong.has(id)) continue;
      boNv.xoa(st.h);
      ctx.canh.remove(st.uiNhom);
      mapDvState.delete(id);
    }

    // Quay nhẹ ngọc Thánh vật
    for (const o of mapTv.values()) {
      o.ngoc.rotation.y += (dt || 0.016) * 0.9;
    }
  }

  // Cho boNv tự cập nhật hoạt ảnh mỗi khung hình + đồng bộ nội suy di chuyển
  ctx.moiKhung((dt) => {
    dongBo(dt);
    boNv.capNhat(dt);
  });

  // 5. Raycast chọn đơn vị -> công trình -> nguồn -> mặt đất thật
  function chonTai(tia) {
    const dsTrung = [];
    for (const st of mapDvState.values()) {
      if (st.h && st.h.vo && st.h.vo.visible && st.h.trung) dsTrung.push(st.h.trung);
    }
    const trungDv = dsTrung.length ? tia.intersectObjects(dsTrung, false)[0] : null;
    if (trungDv && trungDv.object.userData.hinh) {
      const id = trungDv.object.userData.hinh.dv.id;
      const hitDat = diaHinh.matDat ? tia.intersectObject(diaHinh.matDat, false)[0] : null;
      return {
        tim: { kieu: "dv", id },
        x: hitDat ? hitDat.point.x : trungDv.point.x,
        z: hitDat ? hitDat.point.z : trungDv.point.z
      };
    }

    const ct = congTrinhVe.chon(tia);
    if (ct) {
      const hCt = congTrinhVe.hinhCt(ct.id);
      if (!hCt || !hCt.nhom || hCt.nhom.visible) {
        const hitDat = diaHinh.matDat ? tia.intersectObject(diaHinh.matDat, false)[0] : null;
        return {
          tim: { kieu: "ct", id: ct.id },
          x: hitDat ? hitDat.point.x : (ct.x + ct.rong / 2),
          z: hitDat ? hitDat.point.z : (ct.y + ct.sau / 2)
        };
      }
    }

    const ng = taiNguyen.chon(tia);
    if (ng && tran.tamNhin.daKhamPhaO(benTaId, Math.floor(ng.x), Math.floor(ng.z))) {
      const hitDat = diaHinh.matDat ? tia.intersectObject(diaHinh.matDat, false)[0] : null;
      return {
        tim: { kieu: "nguon", id: ng.id },
        x: hitDat ? hitDat.point.x : ng.x,
        z: hitDat ? hitDat.point.z : ng.z
      };
    }

    const hitDat = diaHinh.matDat ? tia.intersectObject(diaHinh.matDat, false)[0] : null;
    return {
      tim: null,
      x: hitDat ? hitDat.point.x : tt.rong / 2,
      z: hitDat ? hitDat.point.z : tt.cao / 2
    };
  }

  return {
    diaHinh,
    moHinh,
    taiNguyen,
    congTrinhVe,
    chayBd,
    boNv,
    tuongBd,
    linhSan,
    datChon,
    dongBo,
    chonTai,
    doCaoDi: diaHinh.doCaoDi,
    huy() {
      for (const id of [...dsCoTapHopId]) coTapHop.bo(id);
      dsCoTapHopId.clear();
      for (const o of mapTv.values()) ctx.canh.remove(o.nhom);
      mapTv.clear();
      for (const ui of mapCtUi.values()) ctx.canh.remove(ui.nhom);
      mapCtUi.clear();
      for (const st of [...mapDvState.values()]) {
        boNv.xoa(st.h);
        ctx.canh.remove(st.uiNhom);
      }
      mapDvState.clear();
    },
    thongKe() {
      return {
        coDiaHinh: !!diaHinh.matDat,
        soCt3d: mapCtAo.size,
        soDv3d: mapDvState.size,
        soNguon: mapNguonAo.size,
        coTuongBd: !!tuongBd,
        coTuongBe: !!tuongBe,
        coLinhThat: !!linhThat,
        coChay: !!chayBd
      };
    }
  };
}
// 08/12/2026 22:39 - BƯỚC: TC_D12C5b2 (cầu nối thế giới 3D Thung Lũng cho ⚔️ Thách đấu)
