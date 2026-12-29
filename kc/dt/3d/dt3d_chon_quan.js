// ================================================================
// FILE: dt/3d/dt3d_chon_quan.js  (ES module) - CHỌN QUÂN + RA LỆNH CHO QUÂN Ở THUNG LŨNG
// CHỨC NĂNG (TC_D12C4a; đặc tả repo_rieng dau_truong_tri_thuc/dac_ta_quan.md mục 6.1-6.3, người dùng chốt 02/12/2026):
//   CHỌN (chỉ lính của bé):
//     - chạm / bấm một lính = chọn lính đó; chạm ĐÚP (bấm đúp) lính = mọi lính cùng loại đang trong màn hình
//     - máy tính: kéo chuột trái = khung chọn (dt3d_camera.js khiKhung); Shift + bấm = thêm / bớt
//     - điện thoại (cả máy tính): nút ☑️ CHỌN NHIỀU ở ô chung bật -> chạm từng lính để thêm / bớt; chạm lại nút = tắt
//     - đang chọn ≥ 1 lính: nút 👥 TẠO NHÓM ở thanh dưới -> thêm một ô nhóm ①②③ (tối đa quan.nhom.toiDa); lính đã ở nhóm khác thì
//       chuyển sang nhóm mới; chọn đúng cả một nhóm thì có nút 🗑️ bỏ nhóm. Chạm ô nhóm = chọn cả nhóm (máy nhớ: localStorage).
//     - bỏ chọn: ✕, chuột phải, chạm nông dân / Thủ lĩnh (khi không có lệnh theo)
//   LỆNH (đội = các lính đang chọn, một lính cũng được; lính KHÔNG tự theo Thủ lĩnh):
//     - chạm đất / nguồn = ĐI: đội hình (dt_doi_hinh.js), mỗi lính một ô riêng, đi theo tốc độ lính chậm nhất
//     - ✋ GIỮ CHỖ (đứng lại), 🏠 VỀ (về nhà sinh đúng loại: cờ ⛳ hoặc cửa nhà)
//     - chạm Thủ lĩnh của mình = THEO (đi sau Thủ lĩnh, Thủ lĩnh đi xa quá quan.diChuyen.theoLaiO ô thì theo tiếp)
//     - chạm công trình đã xong của mình = GÁC (đứng quanh công trình; C4b: tự đánh kẻ tới gần)
//     Mỗi lệnh ghi dv.lenhKieu / dv.lenhBia rồi gọi lõi lang.lenhDi -> sự kiện lenh_di -> dt3d_vung.js gửi máy chủ THEO NHÓM.
//   VẼ: vòng vàng dưới chân mỗi lính đang chọn; ô đang xem `🛡️ ×4 🏹 ×3 🐎 ×2 · ❤️ 610/700` (một lính: chỉ số lính);
//       2 thanh trên đầu lính đang chọn: ❤️ máu + 🤝 trung thành (bật / tắt ở ⚙️ Cài đặt: thanhBat / datThanh).
//   ĐIỆN THOẠI chạm giữ 0,5 giây vào lính = thêm / bớt (như Shift; dt3d_dieu_khien.js + dt3d_camera.js khiGiu).
// HÀM KHAI RA:
//   taoChonQuan(o) -> { co(), ds(), chamLinh(h, e), chamDat(o), chamThuLinh(h), chamCt(ct), bo(imLang), tt(), chonNhom(i), taoNhom(),
//                       giu(), ve(), moc }
//   o = { ctx, cam, lang, cauHinh, diaHinh, quan (vung.quan: dsHinh, chiSo, oVe), ten, baoGoiY, chung (ô chung .d3Chung),
//         xem(fn | null) (thanh dưới), dauDich(x, z), dvTl }
// PHỤ THUỘC: dt/dt_doi_hinh.js (KC_DT_DOI_HINH), dt/dt_luoi.js, three
// BƯỚC: TC_D12C4a - NGÀY: 02/12/2026
// ================================================================
import * as THREE from "three";

export function taoChonQuan(o) {
  const { ctx, cam, lang, cauHinh, diaHinh, quan, baoGoiY } = o;
  const DH = window.KC_DT_DOI_HINH, Q = cauHinh.quan || {}, DC = Q.diChuyen || {};
  const NHOM_TOI_DA = Math.max(1, (Q.nhom && Q.nhom.toiDa) || 3), DUP_MS = DC.chamDupMs || 350;
  const canvas = ctx.renderer.domElement;
  const chon = new Set(); // hình (h) lính đang chọn
  let nhieu = false;      // chế độ chọn nhiều (nút ☑️)
  const bt = loai => ((Q.loai || {})[loai] || {}).bieuTuong || "🪖";
  const tenLoai = loai => ((Q.loai || {})[loai] || {}).ten || loai;
  const conSong = h => quan.dsHinh().includes(h);
  const dsChon = () => [...chon].filter(conSong);

  // ---------------- Vòng vàng dưới chân lính đang chọn ----------------
  const hinhVong = new THREE.RingGeometry(0.34, 0.46, 28).rotateX(-Math.PI / 2);
  const vlVong = new THREE.MeshBasicMaterial({ color: "#ffd54a", transparent: true, opacity: 0.9, depthWrite: false });
  const vong = [];
  function veVong() {
    const ds = dsChon();
    while (vong.length < ds.length) { const m = new THREE.Mesh(hinhVong, vlVong); m.renderOrder = 3; ctx.canh.add(m); vong.push(m); }
    for (let i = 0; i < vong.length; i++) {
      const m = vong[i], h = ds[i];
      if (!h || !h.vo.visible) { m.visible = false; continue; }
      const p = h.vo.position, co = (h.vo.scale && h.vo.scale.x) || 1;
      m.visible = true; m.position.set(p.x, diaHinh.doCaoDi(p.x, p.z) + 0.04, p.z); m.scale.setScalar(Math.max(0.8, Math.min(1.6, co * (h.dv.vaiTro === "ki_binh" ? 1.4 : 1))));
    }
  }

  // ---------------- 2 thanh trên đầu lính đang chọn: ❤️ máu + 🤝 trung thành (người dùng 02/12/2026) ----------------
  // Bật / tắt ở ⚙️ Cài đặt (máy nhớ localStorage kc_dt_thanh_linh, mặc định bật). Trung thành 0..100 (dv.trungThanh; cảm hoá ở
  // TC_D12C6, Thung Lũng không cảm hoá nên luôn đầy). Máu = dv.mau / chỉ số hp của loại.
  const KHOA_THANH = "kc_dt_thanh_linh";
  let thanhBat = true;
  try { thanhBat = localStorage.getItem(KHOA_THANH) !== "0"; } catch (e) { thanhBat = true; }
  const thanh = new Map(); // h -> phần tử
  const hopDau = new THREE.Box3();
  function caoDau(h) { // chiều cao đỉnh đầu (đo một lần khi hình đã tải xong)
    if (h._caoDau && h._caoDauGoc === h.goc) return h._caoDau;
    if (!h.goc) return 1.4;
    hopDau.setFromObject(h.goc); h._caoDau = Math.max(0.8, hopDau.max.y - h.vo.position.y); h._caoDauGoc = h.goc;
    return h._caoDau;
  }
  // TC_D12C4e: người đang trong trận quân đánh quân (dt3d_quan_danh_quan.js thanh()) cũng có thanh: địch ĐỎ (data-dich), mình xanh;
  // máu / tối đa theo trận (nông dân, Thủ lĩnh, lính bé khác không có chỉ số lính ở đây)
  let thanhTran = null;
  function veThanh(dsChonNay) {
    const con = new Set();
    const them = thanhTran ? thanhTran() : [], tq = new Map(them.map(x => [x.h, x]));
    const ds = dsChonNay.concat(them.map(x => x.h).filter(h => !dsChonNay.includes(h)));
    if (thanhBat && o.lop) for (const h of ds) {
      if (!h.vo || !h.vo.visible) continue;
      const t = tq.get(h);
      con.add(h);
      let el = thanh.get(h);
      if (!el) {
        el = document.createElement("div"); el.className = "d3ThanhLinh"; el.setAttribute("aria-hidden", "true");
        el.innerHTML = '<i class="d3TlMau"><b></b></i><i class="d3TlTrung"><b></b></i>';
        o.lop.appendChild(el); thanh.set(h, el);
      }
      const cs = t ? null : quan.chiSo(h.dv.vaiTro, h.dv.bienThe), hp = t ? Math.max(1, t.toiDa || 1) : cs ? cs.hp : 1;
      const mau = t ? t.hp : h.dv.mau == null ? hp : h.dv.mau;
      const fm = Math.max(0, Math.min(1, mau / hp)), ft = Math.max(0, Math.min(1, (h.dv.trungThanh == null ? 100 : h.dv.trungThanh) / 100));
      const dich = t && t.dich ? "1" : "";
      if (el.dataset.dich !== dich) el.dataset.dich = dich;
      const [bm, bt2] = el.querySelectorAll("b");
      const wm = Math.round(fm * 100) + "%", wt = Math.round(ft * 100) + "%";
      if (bm.style.width !== wm) { bm.style.width = wm; el.dataset.thap = fm < 0.35 ? "1" : ""; }
      if (bt2.style.width !== wt) bt2.style.width = wt;
      const p = h.vo.position, sp = cam.chieu(p.x, p.y + caoDau(h) + 0.15, p.z), r = canvas.getBoundingClientRect();
      el.style.transform = `translate(${sp.x - r.left}px, ${sp.y - r.top}px) translate(-50%, -100%)`;
    }
    for (const [h, el] of thanh) if (!con.has(h)) { el.remove(); thanh.delete(h); }
  }

  // ---------------- Ô chung: ☑️ chọn nhiều + ô nhóm ----------------
  const khoaNhom = "kc_dt_nhom_quan_" + String(o.ten || "").toLowerCase();
  let nhom = [];
  try { nhom = JSON.parse(localStorage.getItem(khoaNhom) || "[]").filter(a => Array.isArray(a)).slice(0, NHOM_TOI_DA); } catch (e) { nhom = []; }
  const luuNhom = () => { try { localStorage.setItem(khoaNhom, JSON.stringify(nhom)); } catch (e) { /* bị chặn: chỉ nhớ trong lượt chơi */ } };
  const oQuan = document.createElement("span"); oQuan.className = "d3OQuan"; oQuan.id = "d3OQuan"; oQuan.hidden = true;
  const nutNhieu = document.createElement("button");
  nutNhieu.type = "button"; nutNhieu.id = "d3ChonNhieu"; nutNhieu.className = "d3Nut d3Khung d3ChonNhieu";
  nutNhieu.setAttribute("aria-pressed", "false"); nutNhieu.setAttribute("aria-label", "Chọn nhiều lính");
  nutNhieu.innerHTML = '🪖<b class="d3ChonNhieuDau" aria-hidden="true">✓</b><span class="d3Chu"> Chọn nhiều</span>';
  oQuan.appendChild(nutNhieu);
  const nutNhom = [];
  const SO = ["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨"];
  for (let i = 0; i < NHOM_TOI_DA; i++) {
    const b = document.createElement("button");
    b.type = "button"; b.id = "d3Nhom" + (i + 1); b.className = "d3Nut d3Khung d3NhomQuan"; b.hidden = true;
    b.addEventListener("click", e => { e.stopPropagation(); chonNhom(i); });
    oQuan.appendChild(b); nutNhom.push(b);
  }
  if (o.chung) o.chung.insertBefore(oQuan, o.chung.firstChild);
  nutNhieu.addEventListener("click", e => {
    e.stopPropagation();
    nhieu = !nhieu; nutNhieu.setAttribute("aria-pressed", String(nhieu));
    baoGoiY(nhieu ? "☑️ Chọn nhiều · bật." : "☑️ Chọn nhiều · tắt."); // giọng game: chỉ kết quả, không chữ hướng dẫn (đặc tả quân 8.6)
  });
  function veO() {
    const coLinh = quan.dsHinh().length > 0;
    if (oQuan.hidden === coLinh) oQuan.hidden = !coLinh;
    const songId = new Set(quan.dsHinh().map(h => h.dv.idMayChu));
    nutNhom.forEach((b, i) => {
      const n = (nhom[i] || []).filter(id => songId.has(id)).length;
      const an = !n;
      if (b.hidden !== an) b.hidden = an;
      const chu = SO[i] + '<span class="d3NhomSo">' + n + "</span>";
      if (b.innerHTML !== chu) b.innerHTML = chu;
      b.setAttribute("aria-label", "Nhóm " + (i + 1) + ": " + n + " lính");
      b.classList.toggle("d3NhomDang", n > 0 && dangLaNhom() === i);
    });
  }

  // ---------------- Chọn ----------------
  function datChon(ds, im) {
    chon.clear(); for (const h of ds) chon.add(h);
    if (o.xem) o.xem(chon.size ? tt : null);
    if (!im) baoChon();
  }
  function baoChon() {
    const ds = dsChon();
    if (!ds.length) return;
    baoGoiY(ds.length === 1 ? bt(ds[0].dv.vaiTro) + " " + ds[0].dv.ten + "." : "🪖 " + ds.length + " lính.");
  }
  const trongManHinh = h => {
    if (!h.vo.visible) return false;
    const p = cam.chieu(h.vo.position.x, h.vo.position.y + 0.5, h.vo.position.z), r = canvas.getBoundingClientRect();
    return p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom;
  };
  let lanTruoc = { h: null, t: 0 };
  function chamLinh(h, e) {
    const bay = performance.now(), dup = lanTruoc.h && lanTruoc.h.dv.vaiTro === h.dv.vaiTro && bay - lanTruoc.t < DUP_MS;
    lanTruoc = dup ? { h: null, t: 0 } : { h, t: bay };
    if (dup) { // chạm đúp: mọi lính cùng loại trong màn hình (đang chọn nhiều thì cộng thêm)
      const cung = quan.dsHinh().filter(x => x.dv.vaiTro === h.dv.vaiTro && trongManHinh(x));
      datChon(nhieu || (e && e.shiftKey) ? [...new Set([...dsChon(), ...cung])] : cung, true);
      baoGoiY(bt(h.dv.vaiTro) + " " + cung.length + " " + tenLoai(h.dv.vaiTro) + ".");
      return true;
    }
    if (nhieu || (e && e.shiftKey)) {
      const ds = dsChon();
      if (chon.has(h)) datChon(ds.filter(x => x !== h)); else datChon(ds.concat(h));
      if (!chon.size) baoGoiY("🪖 0 lính.");
      return true;
    }
    datChon([h]);
    return true;
  }
  // Khung chọn (chuột trái kéo): lính của bé có chân trong khung
  const khung = document.createElement("div"); khung.className = "d3KhungChon"; khung.hidden = true;
  document.body.appendChild(khung);
  cam.khiKhung((x0, y0, x1, y1, xong) => {
    const l = Math.min(x0, x1), t = Math.min(y0, y1), w = Math.abs(x1 - x0), hh = Math.abs(y1 - y0);
    if (!xong) { khung.hidden = false; Object.assign(khung.style, { left: l + "px", top: t + "px", width: w + "px", height: hh + "px" }); return; }
    khung.hidden = true;
    const ds = quan.dsHinh().filter(h => {
      if (!h.vo.visible) return false;
      const p = cam.chieu(h.vo.position.x, h.vo.position.y + 0.3, h.vo.position.z);
      return p.x >= l && p.x <= l + w && p.y >= t && p.y <= t + hh;
    });
    if (!ds.length) return;
    if (o.khiChonQuan) o.khiChonQuan(); // bỏ chọn nông dân / Thủ lĩnh đang chọn
    datChon(nhieu ? [...new Set([...dsChon(), ...ds])] : ds);
  });

  // ---------------- Nhóm ----------------
  function dangLaNhom() {
    const ds = dsChon(); if (!ds.length) return -1;
    const id = new Set(ds.map(h => h.dv.idMayChu)), song = new Set(quan.dsHinh().map(h => h.dv.idMayChu));
    for (let i = 0; i < nhom.length; i++) {
      const n = (nhom[i] || []).filter(x => song.has(x));
      if (n.length === id.size && n.every(x => id.has(x))) return i;
    }
    return -1;
  }
  function ganVaoNhom(i, ds) {
    if (i < 0 || i >= NHOM_TOI_DA || !ds.length) return false;
    const song = new Set(quan.dsHinh().map(h => h.dv.idMayChu));
    const id = ds.map(h => h.dv.idMayChu).filter(x => x != null);
    if (!id.length) return false;
    nhom = nhom.map(a => (a || []).filter(x => song.has(x) && !id.includes(x))); // lính chỉ ở một nhóm
    while (nhom.length <= i) nhom.push([]);
    nhom[i] = id;
    while (nhom.length && !nhom[nhom.length - 1].length) nhom.pop();
    luuNhom(); veO();
    baoGoiY("👥 " + SO[i] + " · " + id.length + " lính.");
    return true;
  }
  function taoNhom() {
    const ds = dsChon(); if (!ds.length) return false;
    const song = new Set(quan.dsHinh().map(h => h.dv.idMayChu));
    const sach = nhom.map(a => (a || []).filter(x => song.has(x)));
    let i = sach.findIndex(a => !a.length);
    if (i < 0) i = sach.length;
    if (i >= NHOM_TOI_DA) { baoGoiY("❌ Đủ " + NHOM_TOI_DA + " nhóm."); return false; }
    return ganVaoNhom(i, ds);
  }
  function datNhom(i) { return ganVaoNhom(i, dsChon()); }
  function chonDs(dsDv) {
    if (!Array.isArray(dsDv) || !dsDv.length) return false;
    const tap = new Set(dsDv);
    const ds = quan.dsHinh().filter(h => tap.has(h.dv));
    if (!ds.length) return false;
    if (o.khiChonQuan) o.khiChonQuan();
    datChon(ds);
    return true;
  }
  function boNhom() {
    const i = dangLaNhom(); if (i < 0) return false;
    nhom[i] = []; while (nhom.length && !nhom[nhom.length - 1].length) nhom.pop();
    luuNhom(); veO(); baoGoiY("🗑️ Bỏ nhóm " + SO[i] + ".");
    return true;
  }
  function chonNhom(i) {
    const id = new Set(nhom[i] || []), ds = quan.dsHinh().filter(h => id.has(h.dv.idMayChu));
    if (!ds.length) return false;
    if (o.khiChonQuan) o.khiChonQuan();
    datChon(ds, true);
    baoGoiY("👥 " + SO[i] + " · " + ds.length + " lính.");
    return true;
  }

  // ---------------- Lệnh ----------------
  // Đội đi tới ô o: mỗi lính một ô theo đội hình, tốc độ lính chậm nhất; kieu / bia ghi vào lính (máy chủ lưu)
  function diDoi(ds, oDich, kieu, bia, huong) {
    if (!ds.length || !oDich) return 0;
    const dsDv = ds.map(h => h.dv);
    const vao = dsDv.map(dv => ({ id: dv.id, loai: dv.vaiTro, x: dv.x, z: dv.z, tocDo: dv.tocRieng }));
    const dich = DH.xepDoiHinh(lang.luoi, vao, oDich, { doiHinh: Q.doiHinh, huong });
    let toc = DH.tocDoNhom(vao); if (!(toc > 0 && toc < Infinity)) toc = null;
    let n = 0;
    for (const dv of dsDv) {
      const c = dich.get(dv.id); if (!c) continue;
      dv.tocDo = ds.length > 1 && toc ? toc : dv.tocRieng || toc; dv.lenhKieu = kieu || "di"; dv.lenhBia = Number.isInteger(bia) ? bia : null;
      dv.cho = false; dv.choGiay = 0;
      dv.lenhLuc = performance.now(); dv.lenhDen = { x: c.x, y: c.y }; // TC_D12C4b: lệnh mới của bé -> lính thôi trận đang đánh; Tiến đánh đánh xong đi tiếp tới lenhDen
      if (lang.lenhDi(dv, c)) n++;
    }
    return n;
  }
  // TC_D12C4b TIẾN ĐÁNH (đặc tả quân 6.2): máy tính A rồi bấm đất; điện thoại nút ⚔️➜ rồi chạm đất. Lính đi tới đó, gặp quái trong
  // tầm nhìn (cả quái hiền) thì đánh (dt3d_quai_ban_do.js, lenhKieu "tien_danh"), đánh xong đi tiếp tới đích.
  let tienDanh = false;
  function datTienDanh(b) {
    tienDanh = !!b && dsChon().length > 0;
    canvas.style.cursor = tienDanh ? "crosshair" : "";
    const nut = document.getElementById("d3QTienDanh"); if (nut) nut.setAttribute("aria-pressed", String(tienDanh));
  }
  function chamDat(oDat) {
    const ds = dsChon(); if (!ds.length) return false;
    const td = tienDanh; datTienDanh(false);
    const n = diDoi(ds, oDat, td ? "tien_danh" : "di");
    if (n && o.dauDich) o.dauDich(oDat.x + 0.5, oDat.y + 0.5);
    baoGoiY(n ? (td ? "⚔️➜ " + n + " lính · tiến đánh." : "🪖 " + n + " lính · đi.") : "❌ Không tới được.");
    return true;
  }
  let phimTruoc = { i: -1, t: 0 };
  const onKeyDown = e => {
    if (e.target && (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable)) return;
    if (document.body.classList.contains("d3DangHoi") || document.querySelector(".d3Tran")) return;
    if ((e.key === "a" || e.key === "A") && !e.ctrlKey && !e.metaKey && !e.altKey && dsChon().length) { datTienDanh(true); baoGoiY("⚔️➜ · bật."); return; }
    if (e.key === "Escape" && tienDanh) { datTienDanh(false); return; }
    const mKey = /^[1-9]$/.test(e.key) ? Number(e.key) : (/^Digit([1-9])$/.test(e.code || "") ? Number(RegExp.$1) : 0);
    if (mKey >= 1 && mKey <= NHOM_TOI_DA) {
      const idx = mKey - 1;
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey) {
        if (dsChon().length) { e.preventDefault(); datNhom(idx); }
        return;
      }
      if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        const ok = chonNhom(idx);
        if (ok) {
          e.preventDefault();
          const bay = performance.now();
          if (phimTruoc.i === idx && bay - phimTruoc.t < DUP_MS) {
            const ds = dsChon();
            if (ds.length) { let x = 0, z = 0; for (const h of ds) { x += h.dv.x; z += h.dv.z; } cam.nhinVe(x / ds.length, z / ds.length); }
            phimTruoc = { i: -1, t: 0 };
          } else phimTruoc = { i: idx, t: bay };
        }
      }
    }
  };
  addEventListener("keydown", onKeyDown);
  function giu() {
    const ds = dsChon(); if (!ds.length) return false;
    for (const h of ds) { const dv = h.dv; dv.lenhKieu = "giu"; dv.lenhBia = null; dv.cho = false; dv.lenhLuc = performance.now(); dv.lenhDen = null; lang.lenhDi(dv, { x: Math.floor(dv.x), y: Math.floor(dv.z) }); }
    baoGoiY("✋ " + ds.length + " lính · giữ chỗ.");
    return true;
  }
  function ve() {
    const ds = dsChon(); if (!ds.length) return false;
    const theoO = new Map(); let khong = 0;
    for (const h of ds) { const c = quan.oVe(h.dv); if (!c) { khong++; continue; } const k = c.x + "," + c.y; if (!theoO.has(k)) theoO.set(k, { c, ds: [] }); theoO.get(k).ds.push(h); }
    let n = 0; for (const { c, ds: d } of theoO.values()) n += diDoi(d, c, "ve");
    baoGoiY(n ? "🏠 " + n + " lính · về." + (khong ? " · ❌ " + khong + " lính không có nhà." : "") : "❌ Chưa có nhà sinh để về.");
    return true;
  }
  // Theo Thủ lĩnh: đứng sau Thủ lĩnh (lùi 2 ô theo hướng nhìn), Thủ lĩnh đi xa quá theoLaiO ô thì theo tiếp
  const oSau = tl => { const hx = Math.sin(tl.huongMuon || 0), hz = Math.cos(tl.huongMuon || 0); return { x: Math.floor(tl.x - hx * 2), y: Math.floor(tl.z - hz * 2) }; };
  function chamThuLinh(h) {
    const ds = dsChon(); if (!ds.length) return false;
    const tl = h.dv;
    const n = diDoi(ds, oSau(tl), "theo", Number.isInteger(tl.idMayChu) ? tl.idMayChu : null, { x: Math.sin(tl.huongMuon || 0), z: Math.cos(tl.huongMuon || 0) });
    for (const x of ds) x.dv.theoTl = { x: tl.x, z: tl.z };
    baoGoiY(n ? "👑 " + n + " lính · theo " + tl.ten + "." : "❌ Không tới được.");
    return true;
  }
  let henTheo = 0;
  function theoTiep(dt) {
    henTheo -= dt; if (henTheo > 0) return;
    henTheo = 0.5;
    const tl = o.dvTl && o.dvTl(); if (!tl) return;
    const ds = quan.dsHinh().filter(h => h.dv.lenhKieu === "theo");
    const xa = DC.theoLaiO || 2.5;
    const can = ds.filter(h => !h.dv.theoTl || Math.hypot(tl.x - h.dv.theoTl.x, tl.z - h.dv.theoTl.z) > xa);
    if (!can.length) return;
    diDoi(can, oSau(tl), "theo", Number.isInteger(tl.idMayChu) ? tl.idMayChu : null, { x: Math.sin(tl.huongMuon || 0), z: Math.cos(tl.huongMuon || 0) });
    for (const h of can) h.dv.theoTl = { x: tl.x, z: tl.z };
  }
  function chamCt(ct) {
    const ds = dsChon(); if (!ds.length || !ct || ct.cuaMinh === false || !ct.xong) return false;
    let cx = 0, cz = 0; for (const h of ds) { cx += h.dv.x; cz += h.dv.z; } cx /= ds.length; cz /= ds.length;
    const c = lang.oQuanh(ct, cx, cz) || { x: Math.floor(ct.x + ct.rong / 2), y: ct.y + ct.sau };
    const n = diDoi(ds, c, "gac", ct.id, { x: c.x + 0.5 - (ct.x + ct.rong / 2), z: c.y + 0.5 - (ct.y + ct.sau / 2) });
    const ten = ((cauHinh.congTrinh || {})[ct.loai] || {}).ten || "công trình";
    baoGoiY(n ? "🛡️ " + n + " lính · gác " + ten + "." : "❌ Không tới được.");
    return true;
  }
  function bo(im) {
    if (tienDanh) datTienDanh(false);
    if (!chon.size) return false;
    chon.clear(); if (o.xem) o.xem(null);
    if (!im) baoGoiY("Đã bỏ chọn.");
    return true;
  }

  // ---------------- Ô đang xem (thanh dưới) ----------------
  function tt() {
    const ds = dsChon();
    if (!ds.length) return null;
    const nut = [
      { id: "d3QTienDanh", chu: '⚔️➜<span class="d3Chu"> Tiến đánh</span>', nhan: "Tiến đánh", bam: () => { datTienDanh(!tienDanh); baoGoiY(tienDanh ? "⚔️➜ · bật." : "⚔️➜ · tắt."); return true; } }, // TC_D12C4b
      { id: "d3QGiu", chu: '✋<span class="d3Chu"> Giữ</span>', nhan: "Giữ chỗ", bam: giu },
      { id: "d3QVe", chu: '🏠<span class="d3Chu"> Về</span>', nhan: "Về nhà sinh", bam: ve }
    ];
    if (dangLaNhom() >= 0) nut.push({ id: "d3QBoNhom", chu: '🗑️<span class="d3Chu"> Bỏ nhóm</span>', nhan: "Bỏ nhóm", bam: boNhom });
    else nut.push({ id: "d3QTaoNhom", chu: '👥<span class="d3Chu"> Tạo nhóm</span>', nhan: "Tạo nhóm", bam: taoNhom,
      lop: nhom.filter(a => a && a.length).length >= NHOM_TOI_DA && !nhom.some(a => !a || !a.length) ? "d3NutMo" : "" });
    if (ds.length === 1 && o.ttLinh) { const t = o.ttLinh(ds[0].dv); return Object.assign(t, { nut }); }
    const dem = {}, thu = [];
    let mau = 0, toiDa = 0;
    for (const h of ds) {
      const l = h.dv.vaiTro; if (!dem[l]) { dem[l] = 0; thu.push(l); } dem[l]++;
      const cs = quan.chiSo(l, h.dv.bienThe), hp = cs ? cs.hp : 0;
      toiDa += hp; mau += h.dv.mau == null ? hp : h.dv.mau;
    }
    return { anh: "🪖", ten: thu.map(l => bt(l) + " ×" + dem[l]).join(" "), dong: "❤️ " + mau + "/" + toiDa, nut };
  }

  ctx.moiKhung(dt => { veVong(); veThanh(dsChon()); theoTiep(dt); if (DH) DH.tranhChen(lang.donVi.filter(d => d.laLinh), dt, DC); });
  const henVeO = setInterval(veO, 300); veO();
  return {
    co: () => dsChon().length > 0, ds: dsChon, chamLinh, chamDat, chamThuLinh, chamCt, bo, tt, chonNhom, taoNhom, datNhom, chonDs, giu, ve,
    tienDanh: () => tienDanh, datTienDanh, // TC_D12C4b
    thanhBat: () => thanhBat,
    datThanh(b) { thanhBat = !!b; try { localStorage.setItem(KHOA_THANH, thanhBat ? "1" : "0"); } catch (e) { /* chỉ nhớ trong lượt */ } },
    datThanhTran(fn) { thanhTran = typeof fn === "function" ? fn : null; }, // TC_D12C4e
    huy() {
      clearInterval(henVeO);
      removeEventListener("keydown", onKeyDown);
      khung.remove();
      for (const el of thanh.values()) el.remove();
      thanh.clear();
    },
    moc: {
      thanh: () => [...thanh.values()].filter(el => el.isConnected).length, // số thanh đang vẽ trên đầu lính
      thanhDich: () => [...thanh.values()].filter(el => el.isConnected && el.dataset.dich === "1").length, // TC_D12C4e: số thanh đỏ (địch)
      nhom: () => nhom.map(a => a.slice()), datNhom, nhieu: () => nhieu, chon: () => dsChon().map(h => h.dv.idMayChu), datNhieu(b) { nhieu = !!b; nutNhieu.setAttribute("aria-pressed", String(nhieu)); } }
  };
}
// 02/12/2026 - BƯỚC: TC_D12C4a (tạo file)
// 02/12/2026 - BƯỚC: TC_D12C4b (nút ⚔️➜ Tiến đánh + phím A, dv.lenhLuc / lenhDen cho trận đánh quái)
// 03/12/2026 22:01 - BƯỚC: TC_D12C4e (thanh máu người trong trận quân đánh quân: datThanhTran, địch đỏ data-dich)
// 04/12/2026 21:46 - BƯỚC: TC_D12C4d3 (phím tắt Ctrl + 1..3 gán nhóm / 1..3 chọn nhóm, chonDs)
// 23/12/2026 17:35 - BƯỚC: TC_D12C5e (thêm huy() xoá setInterval(veO, 300), gỡ keydown & dọn khung/thanh)
