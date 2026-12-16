// ================================================================
// FILE: dt/3d/dt3d_dieu_khien.js  (ES module) - PHẦN VẼ 3D: ĐIỀU KHIỂN
// CHỨC NĂNG: "Chọn rồi chạm" kiểu Đế Chế: chạm nhân vật -> chọn (vòng vàng dưới chân);
//            đang chọn nông dân + chạm cây / mỏ / bãi cá / bụi -> GỌI LÕI giao việc;
//            đang chọn ai đó + chạm đất -> GỌI LÕI đi tới (vòng xanh chỗ đến). Không tự sửa
//            hình: lõi đổi trạng thái, các phần vẽ tự vẽ theo. Chữ nổi "+10 🪵" khi đồ về
//            kho, dấu "!" trên đầu nông dân đang rảnh.
// HÀM KHAI RA:
//   taoDieuKhien(ctx, cam, lang, taiNguyen, boNhanVat, diaHinh, ui) -> { chon(hinh), dangChon() }
//   ui: { baoGoiY(chu), baoChon(chu), lop (phần tử DOM phủ trên cảnh cho chữ nổi + "!"),
//         (TC_D02B2b, đều không bắt buộc) thayNguon(n) -> false thì coi như chạm đất (nguồn trong
//         vùng đen), loiDi(dv, ô) -> câu báo khi ra lệnh đi, loiChon(hinh) -> câu gợi ý khi chọn,
//         (TC_D02B3b) loiBan(hinh) -> câu báo khi chạm người của bạn khác (dv.laBan: không chọn được),
//         (TC_D03A) chamO(hinh đang chọn | null, ô) -> true nếu phần trang đã xử lý cú chạm đất (móng đang xây;
//         TC_D03B1: Lều trại, gọi cả khi chưa chọn ai),
//         (TC_D06A) trungQuai(tia) -> { q, kc } | null + chamQuai(q, hình đang chọn | null): quái trên bản đồ,
//         (TC_D06D) xemNguon(n): chạm nguồn mà không giao việc -> thanh dưới hiện thông số nguồn,
//         (TC_D06D8) boXem(): chạm đất chỉ để bỏ vật đang xem -> phần trang đóng nút riêng của vật đó }
//   datCheDoCham(fn(ô {x, y, px, pz}, "cham" | "re")): chế độ chạm riêng (soi đất, chọn chỗ dựng)
// LUẬT NỐI: dùng ctx (dt3d_canh.js), cam.khiCham / camera (dt3d_camera.js), taiNguyen.chon
//           (dt3d_tai_nguyen.js), boNhanVat.dsHinh (dt3d_nhan_vat.js), diaHinh.matDat / doCaoDi,
//           lang (lõi: giaoViec, lenhDi, nghe).
// BƯỚC: TC_D02A (tách từ dt_lang_3d.js của TC_D01C); TC_D02B2a (datCheDoCham: chế độ chạm riêng);
//       TC_D02B2b (ô chạm kèm điểm chính xác, nguồn trong vùng đen, lời báo khám phá);
//       TC_D02B3b (người của bạn khác không chọn được, hình đang ẩn không chạm được); TC_D03A (móc chamO);
//       TC_D03B1 (chamO gọi cả khi chưa chọn ai: chạm Lều trại); TC_D06A (chạm quái trên bản đồ)
// NGÀY: 23/10/2026; 26/10/2026; 27/10/2026; 27/10/2026 20:55; 28/10/2026 10:50; 28/10/2026 15:30; 30/10/2026; 25/11/2026 (TC_D06D2: tiếng khi chạm chọn ui.tiengChon(loai, vật); quái sát nông dân: chọn con có tâm gần tia)
// ================================================================
import * as THREE from "three";

const LOI_GIAO = {
  cay: ten => "🪓 " + ten + " đang chặt cây. Gỗ sẽ về lều.",
  mo_da: ten => "⛏️ " + ten + " đang đào đá.",
  mo_vang: ten => "⛏️ " + ten + " đang đào vàng.",
  mo_sat: ten => "⛏️ " + ten + " đang đào sắt.",
  bai_ca: ten => "🎣 " + ten + " đang bắt cá.",
  bui_trai_cay: ten => "🍓 " + ten + " đang hái trái cây."
};

export function taoDieuKhien(ctx, cam, lang, taiNguyen, boNhanVat, diaHinh, ui) {
  const tia = new THREE.Raycaster(), diem = new THREE.Vector2();
  const canvas = ctx.renderer.domElement;
  let dangChon = null;
  // TC_D06D2: bình phương khoảng cách từ tia chạm tới tâm một lưới bấm (so quái với nông dân đứng sát)
  const hopT = new THREE.Box3(), tamT = new THREE.Vector3();
  const lechTia = o => { hopT.setFromObject(o); hopT.getCenter(tamT); return tia.ray.distanceSqToPoint(tamT); };

  const vongDich = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.32, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#7dff9a", transparent: true, depthWrite: false }));
  vongDich.visible = false; ctx.canh.add(vongDich);
  let tDich = 0;
  function dauDich(x, z) { vongDich.position.set(x, diaHinh.doCaoDi(x, z) + 0.05, z); vongDich.visible = true; tDich = 0; }

  function chon(h) {
    dangChon = h;
    if (!h) { ui.baoChon("Chưa chọn ai"); return; }
    const laTl = h.vaiTro === "thu_linh";
    ui.baoChon((laTl ? "👑 " : "🧑‍🌾 ") + h.dv.ten);
    ui.baoGoiY((ui.loiChon && ui.loiChon(h)) || (laTl ? "Chạm đất để Thủ lĩnh đi." : "Chạm cây, mỏ, cá hoặc bụi quả để giao việc. Chạm đất để đi."));
    if (ui.den) ui.den.dat(h.vo); // TC_D06C2e: đèn chiếu người đang chọn (baoChon ở trên đã tắt đèn cũ)
  }

  // Chế độ chạm riêng (TC_D02B2a: "🔍 Soi đất"): chạm đất -> gọi fn(ô) thay cho ra lệnh đi
  let cheDoRieng = null;
  const oDuoiTay = e => {
    const r = canvas.getBoundingClientRect();
    diem.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    tia.setFromCamera(diem, cam.camera);
    const t = tia.intersectObject(diaHinh.matDat, false)[0];
    return t ? { x: Math.floor(t.point.x), y: Math.floor(t.point.z), px: t.point.x, pz: t.point.z } : null;
  };

  cam.khiCham(e => {
    if (cheDoRieng) { const o = oDuoiTay(e); if (o) cheDoRieng(o, "cham"); return; }
    const r = canvas.getBoundingClientRect();
    diem.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    tia.setFromCamera(diem, cam.camera);
    // 1) chạm nhân vật -> chọn (người của bạn khác: chỉ xem, không ra lệnh; ẩn trong sương: bỏ qua)
    // TC_D12C4a: lính đứng sát nhau (cách 1 ô) -> tia hay trúng người đứng trước; trong các người cùng trúng, lấy người có TÂM gần tia nhất
    const dsTrungNv = tia.intersectObjects(boNhanVat.dsHinh.filter(h => h.vo.visible).map(h => h.trung), false);
    let trungNv = dsTrungNv[0];
    if (dsTrungNv.length > 1) { let kc = Infinity; for (const t of dsTrungNv) { const d = lechTia(t.object); if (d < kc) { kc = d; trungNv = t; } } }
    // TC_D06A: chạm quái (gần mắt hơn nhân vật) -> phần quái xử lý (đánh / xem cấp)
    const trungQuai = ui.trungQuai && ui.trungQuai(tia);
    // TC_D06D2: quái đứng sát nông dân -> tia hay trúng nông dân trước (nông dân cao hơn) nên chọn nhầm nông dân.
    // Cả hai cùng trúng thì lấy con có TÂM gần tia nhất (bé chạm vào giữa con nào thì chọn con đó).
    if (trungQuai && (!trungNv || (trungQuai.vat ? lechTia(trungQuai.vat) < lechTia(trungNv.object) : trungQuai.kc < trungNv.distance))) {
      if (ui.tiengChon) ui.tiengChon("quai", trungQuai.q);
      ui.chamQuai(trungQuai.q, dangChon, e); return; // TC_D06C2d: e (chuột / ngón tay)
    }
    if (trungNv) {
      const h = trungNv.object.userData.hinh;
      if (h.dv.laBan && ui.chamBan && ((ui.quan && ui.quan.co()) || (dangChon && dangChon.vaiTro === "thu_linh")) && ui.chamBan(h, dangChon)) return; // TC_D12C4d1 + TC_D12C5b4: lính hoặc Thủ lĩnh + chạm người bé khác = lệnh Đánh
      if (h.dv.laBan) { ui.baoGoiY((ui.loiBan && ui.loiBan(h)) || "Đây là người của bạn khác."); return; }
      // TC_D12C4a: lính của bé -> phần chọn quân (chọn / đúp / chọn nhiều); đang chọn quân + chạm Thủ lĩnh = theo
      if (ui.quan && h.dv.laLinh) {
        if (dangChon) { dangChon = null; if (ui.den) ui.den.dat(null); }
        if (ui.tiengChon) ui.tiengChon("nguoi", h);
        ui.quan.chamLinh(h, e); return;
      }
      if (ui.quan && ui.quan.co() && h.vaiTro === "thu_linh" && ui.quan.chamThuLinh(h)) return;
      if (ui.quan) ui.quan.bo(true); // chọn nông dân / Thủ lĩnh: thôi chọn quân
      if (h === dangChon && !(ui.den && ui.den.dangChieu() !== h.vo)) { boChonTatCa(); return; } // chạm lại người đang chọn: bỏ chọn (điện thoại)
      if (ui.tiengChon) ui.tiengChon("nguoi", h); // TC_D06D2: "Ngài sai việc gì?"
      chon(h); return;
    }
    // TC_D06C1: chạm công trình -> mở bảng điều khiển kiểu AoE (chạm chỗ khác: đóng). KHÔNG dừng ở đây:
    // Lều vẫn hiện nút sinh nông dân, móng vẫn gọi nông dân vào xây, ruộng vẫn báo... như bước 3 dưới (03/11/2026)
    // TC_D06C2e: đang chiếu một vật PHỤ (công trình / quái / cây / mỏ, không phải người đang chọn) -> chạm đất chỉ để BỎ vật đó
    // (không ra lệnh đi); người đang chọn vẫn còn. Chạm đất lần nữa mới ra lệnh đi. Chuột phải: bỏ chọn tất cả.
    // TC_D12C4a: ĐANG CHỌN QUÂN: chạm công trình đã xong của mình = gác; chạm nguồn / đất = đi (đội hình)
    if (ui.quan && ui.quan.co()) {
      const ctQ = ui.chamCongTrinh ? ui.chamCongTrinh(tia) : null;
      if (ctQ && !ctQ.cuaMinh && ui.chamCtBan && ui.chamCtBan(ctQ)) return; // TC_D12C4d2: công trình bé khác = lệnh Đánh
      if (ctQ && ui.quan.chamCt(ctQ)) return;
      const nQ = taiNguyen.chon(tia);
      if (nQ && (!ui.thayNguon || ui.thayNguon(nQ))) { ui.quan.chamDat({ x: nQ.o.x, y: nQ.o.y }); return; }
      const datQ = tia.intersectObject(diaHinh.matDat, false)[0];
      if (datQ) { ui.quan.chamDat({ x: Math.floor(datQ.point.x), y: Math.floor(datQ.point.z) }); return; }
    }
    if (dangChon && dangChon.vaiTro === "thu_linh" && ui.chamCtBanTl) {
      const ctTl = ui.chamCongTrinh ? ui.chamCongTrinh(tia) : null;
      if (ctTl && !ctTl.cuaMinh && ui.chamCtBanTl(ctTl, dangChon)) return; // TC_D12C5b4: đang chọn Thủ lĩnh + chạm công trình địch (Thách đấu) = lệnh Đánh
    }
    const phuTruoc = !!(ui.den && ui.den.dangChieu() && ui.den.dangChieu() !== (dangChon && dangChon.vo));
    let ct = null;
    if (ui.chamCongTrinh && ui.chonCongTrinh) {
      ct = ui.chamCongTrinh(tia) || null;
      if (ct && ui.tiengChon) ui.tiengChon("ct", ct); // TC_D06D2
      ui.chonCongTrinh(ct);
      if (ui.den) { // chạm công trình -> đèn chiếu công trình; chạm chỗ khác -> đèn về người đang chọn (hoặc tắt)
        const hct = ct && ui.hinhCongTrinh && ui.hinhCongTrinh(ct);
        ui.den.dat(hct ? hct.nhom : (dangChon ? dangChon.vo : null));
      }
    }
    if (phuTruoc && !ct && !taiNguyen.chon(tia) && tia.intersectObject(diaHinh.matDat, false)[0]) {
      if (ui.boXem) ui.boXem(); // TC_D06D8: nhánh này thoát trước chamO -> đóng luôn nút của Lều / Ruộng đang xem
      ui.baoGoiY(dangChon ? "Đã bỏ chọn. Chạm đất lần nữa để " + dangChon.dv.ten + " đi." : "Đã bỏ chọn.");
      return;
    }
    // 2) chạm nguồn tài nguyên
    let n = taiNguyen.chon(tia);
    if (n && ui.thayNguon && !ui.thayNguon(n)) n = null; // nguồn còn trong sương đen: bé chưa thấy
    if (n) {
      if (dangChon && dangChon.vaiTro === "nong_dan") {
        const that = lang.giaoViec(dangChon.dv, n);
        if (that) { dauDich(that.x, that.z); ui.baoGoiY(LOI_GIAO[that.loai](dangChon.dv.ten)); }
        else ui.baoGoiY("Chưa tới chỗ đó được. Chọn chỗ khác nhé.");
        return;
      }
      if (ui.tiengChon) ui.tiengChon("nguon", n); // TC_D06D2
      if (ui.xemNguon) ui.xemNguon(n); // TC_D06D: thông số cây / mỏ / bãi cá ở thanh dưới (Thủ lĩnh vẫn đi tới đó)
      if (!dangChon) { ui.baoGoiY("Chạm nông dân 🧑‍🌾 trước, rồi chạm vào đây để giao việc nhé!"); return; }
    }
    // 3) chạm đất -> đi tới
    const trungDat = tia.intersectObject(diaHinh.matDat, false)[0];
    const oDat = trungDat && { x: Math.floor(trungDat.point.x), y: Math.floor(trungDat.point.z) };
    // TC_D03A: chạm móng đang xây -> vào xây cùng; TC_D03B1: chạm Lều trại (cả khi chưa chọn ai) -> sinh nông dân
    if (oDat && ui.chamO && ui.chamO(dangChon, oDat)) return;
    if (trungDat && dangChon) {
      const o = oDat;
      if (lang.lenhDi(dangChon.dv, o)) {
        dangChon.dv.lenhLuc = performance.now();
        dangChon.dv.mucTieuTq = null;
        if (dangChon.vaiTro === "thu_linh") dangChon.dv._gocBaoVe = { x: o.x + 0.5, z: o.y + 0.5 };
        const c = dangChon.dv.duong[dangChon.dv.duong.length - 1];
        if (c) dauDich(c.x, c.z); else dauDich(trungDat.point.x, trungDat.point.z);
        ui.baoGoiY((ui.loiDi && ui.loiDi(dangChon.dv, o)) || dangChon.dv.ten + " đang đi.");
      } else ui.baoGoiY("Không đi tới chỗ đó được.");
    } else if (!dangChon) ui.baoGoiY("Chạm Thủ lĩnh hoặc nông dân để chọn.");
  });

  // TC_D12C4a (người dùng 02/12/2026: "máy tính giữ Shift để chọn nhiều, điện thoại có cách nào tương tự?"): ĐIỆN THOẠI chạm giữ
  // 0,5 giây vào lính của bé = thêm / bớt lính đó (như Shift + bấm), không cần bật nút 🪖 Chọn nhiều
  if (cam.khiGiu) cam.khiGiu(e => {
    if (cheDoRieng || !ui.quan) return;
    const r = canvas.getBoundingClientRect();
    diem.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    tia.setFromCamera(diem, cam.camera);
    const ds = tia.intersectObjects(boNhanVat.dsHinh.filter(h => h.vo.visible && h.dv.laLinh && !h.dv.laBan).map(h => h.trung), false);
    if (!ds.length) return;
    let t = ds[0], kc = Infinity; for (const x of ds) { const d = lechTia(x.object); if (d < kc) { kc = d; t = x; } }
    if (dangChon) { dangChon = null; if (ui.den) ui.den.dat(null); }
    if (ui.tiengChon) ui.tiengChon("nguoi", t.object.userData.hinh);
    ui.quan.chamLinh(t.object.userData.hinh, { shiftKey: true });
    if (navigator.vibrate) try { navigator.vibrate(15); } catch (loi) { /* máy không rung */ }
  });

  // Chuột phải (máy tính): bỏ chọn tất cả (đang đặt công trình thì phần đó tự lùi một bước, không bỏ chọn)
  canvas.addEventListener("contextmenu", e => {
    e.preventDefault();
    setTimeout(() => { if (cheDoRieng) return; boChonTatCa(); }, 0);
  });
  function boChonTatCa() {
    if (ui.quan) ui.quan.bo(true); // TC_D12C4a
    chon(null);
    if (ui.chonCongTrinh) ui.chonCongTrinh(null);
    if (ui.den) ui.den.dat(null);
    ui.baoGoiY("Đã bỏ chọn.");
  }

  // --- Chữ nổi "+10 🪵" + dấu "!" ---
  const dsNoi = [], dauRanh = new Map(), vt = new THREE.Vector3();
  const bieuTuong = lang.CH.taiNguyen;
  lang.nghe(su => {
    if (su.loai !== "cat") return;
    const el = document.createElement("div"); el.className = "d3Noi"; el.textContent = "+" + su.so + " " + bieuTuong[su.taiNguyen].bieuTuong;
    ui.lop.appendChild(el); dsNoi.push({ el, x: su.dv.x, y: diaHinh.doCaoDi(su.dv.x, su.dv.z) + 1.6, z: su.dv.z, t: 0 });
  });
  const raManHinh = (x, y, z) => { vt.set(x, y, z).project(cam.camera); return [(vt.x + 1) / 2 * canvas.clientWidth, (1 - vt.y) / 2 * canvas.clientHeight]; };

  ctx.moiKhung((dt, t) => {
    if (vongDich.visible) { tDich += dt; const k = 1 + tDich * 3; vongDich.scale.set(k, 1, k); vongDich.material.opacity = 1 - tDich * 1.6; if (tDich > 0.6) vongDich.visible = false; }
    for (let i = dsNoi.length - 1; i >= 0; i--) {
      const u = dsNoi[i]; u.t += dt;
      const [x, y] = raManHinh(u.x, u.y + u.t * 0.9, u.z);
      u.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      u.el.style.opacity = String(Math.max(0, 1 - u.t / 1.4));
      if (u.t > 1.4) { u.el.remove(); dsNoi.splice(i, 1); }
    }
    for (const h of boNhanVat.dsHinh) {
      let el = dauRanh.get(h);
      if (!h.dv.ranh) { if (el) el.hidden = true; continue; }
      if (!el) { el = document.createElement("div"); el.className = "d3Ranh"; el.textContent = "!"; el.setAttribute("aria-hidden", "true"); ui.lop.appendChild(el); dauRanh.set(h, el); }
      const p = h.vo.position, [x, y] = raManHinh(p.x, p.y + 1.5, p.z);
      el.hidden = false; el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    }
  });

  // Máy tính: rê chuột (không bấm) cũng báo ô dưới tay cho chế độ riêng
  canvas.addEventListener("pointermove", e => {
    if (!cheDoRieng || e.pointerType !== "mouse" || e.buttons) return;
    const o = oDuoiTay(e); if (o) cheDoRieng(o, "re");
  });

  return { chon, boChonTatCa, dangChon: () => dangChon, datCheDoCham(fn) { cheDoRieng = fn || null; },
    coQuan: () => !!(ui.quan && ui.quan.co()), dauDich, // TC_D12C4a
    boChonNguoi() { if (dangChon) { dangChon = null; if (ui.den) ui.den.dat(null); } } };
}
// 30/10/2026 - BƯỚC: TC_D06A; 03/11/2026 23:2x - TC_D06C1 (chạm công trình mở bảng mà không chặn Lều / móng / ruộng)
// 04/11/2026 - BƯỚC: TC_D06D (xemNguon: chạm nguồn hiện thông số ở thanh dưới)
// 05/11/2026 - BƯỚC: TC_D06C2d (chamQuai nhận sự kiện con trỏ: điện thoại chạm quái -> bong bóng ⚔️ Đánh)
// 26/11/2026 - BƯỚC: TC_D06D8 (boXem: chạm đất bỏ vật đang xem thì đóng luôn nút của Lều / Ruộng)
// 02/12/2026 - BƯỚC: TC_D12C4a (ui.quan = dt3d_chon_quan.js: chạm lính -> chọn quân; đang chọn quân: chạm đất / nguồn = đi theo đội hình,
//   chạm công trình của mình = gác, chạm Thủ lĩnh = theo; bỏ chọn tất cả bỏ cả quân)
// 03/12/2026 - BƯỚC: TC_D12C4d1 (đang chọn lính + chạm người bé khác = lệnh Đánh (ui.chamBan))
// 03/12/2026 - BƯỚC: TC_D12C4d2 (đang chọn lính + chạm công trình bé khác = lệnh Đánh (ui.chamCtBan))
// 16/12/2026 21:25 - BƯỚC: TC_D12C5b4 (đang chọn Thủ lĩnh: chạm người/công trình địch = Đánh; dời Thủ lĩnh đặt lenhLuc rút trận)
