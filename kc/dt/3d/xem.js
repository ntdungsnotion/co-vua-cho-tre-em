// ================================================================
// FILE: dt/3d/xem.js  (ES module) - TRANG XEM THỬ TỪNG PHẦN 3D (dt/3d/xem.html)
// CHỨC NĂNG: Dựng riêng một phần vẽ trên bản đồ nhỏ, bày đủ mọi trạng thái của phần đó
//            để soi bằng mắt / chụp ảnh so trước - sau khi sửa đồ họa:
//            - tai_nguyen: 4 loài cây x 3 cỡ, mầm 0-75%, gốc, mỏ Đá / Vàng 3 cỡ + mỏ còn nửa,
//              bụi 3 cỡ + bụi còn 1/3, bãi cá 3 cỡ
//            - nhan_vat: Thủ lĩnh 3 chủng loại; nông dân mang gỗ / đá / vàng / cá / trái cây;
//              nông dân đang chặt / đào / bắt cá / hái
//            - cong_trinh: lều, lửa trại, ruộng, trang trí trên bản đồ thử
//            - dia_hinh: đất, suối, cầu, rừng viền của bản đồ thử
// BƯỚC: TC_D02A
// NGÀY: 23/10/2026
// ================================================================
import { taoCanh, docDoHoa, luuDoHoa } from "./dt3d_canh.js";
import { taoCamera } from "./dt3d_camera.js";
import { taiGlb, taoBoMoHinh } from "./dt3d_mo_hinh.js";
import { taoDiaHinh } from "./dt3d_dia_hinh.js";
import { taoCongTrinh } from "./dt3d_cong_trinh.js";
import { taoTaiNguyen } from "./dt3d_tai_nguyen.js";
import { taoBoNhanVat } from "./dt3d_nhan_vat.js";
import { taoLinhThat } from "./dt3d_linh_that.js"; // TC_D12C2
import { hoSoLinh, themNgua, laNgua } from "./dt3d_linh.js"; // TC_D12C2: chibi (Nhẹ)
import { taoMuiTenBay } from "./dt3d_mui_ten.js"; // TC_D12C4b

const NV = window.KC_NV, LANG = window.KC_DT_LANG;
const $ = id => document.getElementById(id);
const duongDan = p => new URL(p, import.meta.url).href;
const phan = new URLSearchParams(location.search).get("phan") || "tai_nguyen";
$("xPhan").value = phan;
$("xPhan").addEventListener("change", e => { location.search = "?phan=" + e.target.value; });

const [cauHinh, banDoThu, glbLang, glbNv] = await Promise.all([
  fetch(duongDan("../du_lieu/cau_hinh.json"), { cache: "no-cache" }).then(r => r.json()),
  fetch(duongDan("../du_lieu/lang_thu_3d.json"), { cache: "no-cache" }).then(r => r.json()),
  taiGlb(duongDan("../mo_hinh/lang.glb")),
  phan === "nhan_vat" ? taiGlb(duongDan("../mo_hinh/nhan_vat.glb")) : null
]);
const ctx = taoCanh($("d3Canh"), { nhe: docDoHoa() === "nhe" });
const moHinh = taoBoMoHinh(ctx, glbLang);
const CO = ["nho", "vua", "to"];
// Bản đồ nhỏ: suối ngang ở mép dưới, lều ở xa (không vẽ) chỉ để lõi có chỗ cất
const banDoNho = them => Object.assign({ rong: 20, cao: 16, hatGiong: 5, suoi: { rong: 2.2, diem: [[-4, 14.2], [24, 14.2]] }, leu: { x: 40, z: 40, ti: 3 }, ruong: [], trangTri: [], batDau: {} }, them);
let banDo, lang, ghiChu = "", camX, camZ, zoom = 1;

if (phan === "tai_nguyen") {
  banDo = banDoNho({
    cay: [].concat(...[0, 1, 2, 3].map(g => CO.map((c, k) => ({ x: 1.5 + g * 2.5, z: 1.5 + k * 2.5, co: c, giong: g })))),
    moDa: CO.map((c, k) => ({ x: 11.5 + k * 2, z: 1.5, co: c })),
    moVang: CO.map((c, k) => ({ x: 11.5 + k * 2, z: 4.5, co: c })).concat([{ x: 17.5, z: 4.5, co: "to", con: 0.5 }]),
    buiTraiCay: CO.map((c, k) => ({ x: 11.5 + k * 2, z: 7.5, co: c })).concat([{ x: 17.5, z: 7.5, co: "to", con: 0.33 }]),
    baiCa: CO.map((c, k) => ({ x: 3 + k * 5, z: 13.5, co: c }))
  });
  lang = LANG.taoLang({ banDo, cauHinh, chungLoai: "nhan" });
  // Ép loài cây theo hàng, nguồn còn một phần, mầm ở 4 mức lớn, 3 gốc cây
  for (const n of lang.nguon) {
    const goc = [...banDo.cay, ...banDo.moVang, ...banDo.buiTraiCay].find(m => Math.floor(m.x) === n.o.x && Math.floor(m.z) === n.o.y);
    if (!goc) continue;
    if (goc.giong != null) n.giong = goc.giong;
    if (goc.con) n.con = Math.round(n.toiDa * goc.con);
  }
  const bay = lang.bayGio(), gioLon = cauHinh.lang.nguon.cay.mocLaiGio * LANG.GIO_MS;
  [0, 0.25, 0.5, 0.75].forEach((f, k) => {
    const n = { id: 9000 + k, loai: "cay", taiNguyen: "go", co: null, toiDa: 0, con: 0, o: { x: 1 + k * 2, y: 10 }, x: 1.5 + k * 2, z: 10.5, trangThai: "mam", giong: 0, lech: k / 4, lucTrong: bay - f * gioLon, lucLon: bay + (1 - f) * gioLon };
    lang.nguon.push(n);
  });
  CO.forEach((c, k) => lang.gocCay.push({ x: 9.5 + k * 1.5, z: 10.5, o: { x: 9 + k, y: 10 }, giong: k, co: c }));
  ghiChu = "Hàng trên trái: 4 loài cây (thông xanh, thông sẫm, tán tròn, lá vàng cam), mỗi cột nhỏ / vừa / to. Phải: mỏ Đá, mỏ Vàng (cột cuối còn 1/2), bụi trái cây (cột cuối còn 1/3). Giữa: mầm 0 / 25 / 50 / 75%, 3 gốc cây. Dưới: bãi cá nhỏ / vừa / to.";
  camX = 9; camZ = 7.5; zoom = 1.05;
} else if (phan === "nhan_vat") {
  banDo = banDoNho({ suoi: { rong: 2.2, diem: [[-30, -30], [-29, -30]] } });
  lang = LANG.taoLang({ banDo, cauHinh, chungLoai: "nhan" });
  ghiChu = "Hàng sau: Thủ lĩnh Nhân / Quỷ / Tiên. Hàng giữa: nông dân mang Gỗ (bó củi trên lưng), Đá, Vàng, cá, trái cây. Hàng trước: đang chặt cây, đào mỏ, bắt cá, hái quả.";
  camX = 8.5; camZ = 6.2; zoom = 1.75;
} else if (phan === "quan") {
  banDo = banDoNho({ rong: 24, cao: 18, suoi: { rong: 2.2, diem: [[-30, -30], [-29, -30]] } });
  lang = LANG.taoLang({ banDo, cauHinh, chungLoai: "nhan" });
  ghiChu = "Hàng sau: lính Đồ đá (bộ binh rìu đá, cung binh, kị binh, thầy hồi máu). Hàng trước: lính các đời sau. Nút dưới: động tác, thêm 30 lính.";
  camX = 10; camZ = 7.5; zoom = 1.55;
} else {
  banDo = banDoThu;
  lang = LANG.taoLang({ banDo, cauHinh, chungLoai: "nhan" });
  ghiChu = phan === "cong_trinh" ? "Lều da Đồ đá, lửa trại, 2 ruộng, đồ trang trí." : "Mặt đất, suối, cầu, rừng viền (không có cây chặt được, mỏ, nhân vật).";
  camX = phan === "cong_trinh" ? banDo.leu.x : banDo.rong / 2; camZ = phan === "cong_trinh" ? banDo.leu.z + 2 : banDo.cao / 2; zoom = phan === "cong_trinh" ? 1.6 : 0.6;
}

const cam = taoCamera(ctx, $("d3Canh"), banDo);
const diaHinh = taoDiaHinh(ctx, moHinh, phan === "dia_hinh" || phan === "cong_trinh" ? banDo : Object.assign({}, banDo, { vien: null }), lang);
if (phan === "cong_trinh") taoCongTrinh(ctx, moHinh, diaHinh, banDo, cam.huong);
if (phan === "tai_nguyen") taoTaiNguyen(ctx, moHinh, diaHinh, lang);
if (phan === "nhan_vat") {
  const boNv = taoBoNhanVat(ctx, glbNv, moHinh, diaHinh, NV, { nhipLam: loai => cauHinh.lang.nguon[loai].nhipLam, coNongDan: () => ((cauHinh.banDo || {}).nongDan || {}).co });
  const huong = Math.atan2(cam.huong.x, cam.huong.z); // nhìn về phía camera
  const dv = (x, z, them) => Object.assign({ ten: "", x, z, huongMuon: huong, trangThai: "dung", duong: [], viec: null, mang: { loai: null, so: 0 }, chay: false, ranh: false }, them);
  ["nhan", "quy", "tien"].forEach((cl, k) => boNv.tao(dv(5 + k * 2, 5 - k * 0.0), "thu_linh", NV.chuanHoa({ chungLoai: cl, gioi: k === 1 ? "nu" : "nam", mauDa: k, mauToc: k + 1, mauAo: k + 2 })));
  const mang = [["go", "cay"], ["da", "mo_da"], ["vang", "mo_vang"], ["luong_thuc", "bai_ca"], ["luong_thuc", "bui_trai_cay"]];
  mang.forEach(([loai, nguon], k) => boNv.tao(dv(4 + k * 1.6, 7.5, { mang: { loai, so: 10 }, viec: { loai: nguon } }), "nong_dan", NV.hoSoNongDan("nhan", k)));
  ["cay", "mo_da", "bai_ca", "bui_trai_cay"].forEach((nguon, k) => boNv.tao(dv(4.8 + k * 1.8, 10, { trangThai: "lam", viec: { loai: nguon }, mang: { loai: nguon === "cay" ? "go" : null, so: nguon === "cay" ? 4 : 0 } }), "nong_dan", NV.hoSoNongDan(["nhan", "quy", "tien", "nhan"][k], k + 5)));
  boNv.tao(dv(12.4, 7.5, { huongMuon: huong + Math.PI, mang: { loai: "go", so: 10 } }), "nong_dan", NV.hoSoNongDan("nhan", 9)); // quay lưng: thấy bó củi
  ctx.moiKhung(dt => boNv.capNhat(dt));
}
if (phan === "quan") await dungQuan();
// TC_D12C2: lính người thật (dt3d_linh_that.js) (người tiền sử Tripo), động tác, 30 lính, FPS. Đồ hoạ Nhẹ: chibi KayKit.
async function dungQuan() {
  const qs = new URLSearchParams(location.search);
  const so = await fetch(duongDan("../du_lieu/linh.json"), { cache: "no-cache" }).then(r => r.json());
  if (qs.get("tienSu")) so.tienSu = qs.get("tienSu");
  // chỉnh nhanh khi soi: ?xoay_riu_da=0,90,0 · ?yen=0,0.55,0 (chỉ trang này, không lưu)
  for (const [k, v] of qs) {
    if (k.startsWith("xoay_") && so.vuKhi[k.slice(5)]) so.vuKhi[k.slice(5)].xoay = v.split(",").map(Number);
    if (k.startsWith("nam_") && so.vuKhi[k.slice(4)]) so.vuKhi[k.slice(4)].nam = +v;
    if (k.startsWith("lech_") && so.vuKhi[k.slice(5)]) so.vuKhi[k.slice(5)].lechNam = v.split(",").map(Number); // 02/12/2026: rìu trong nắm tay
    if (k.startsWith("can_") && so.vuKhi[k.slice(4)]) so.vuKhi[k.slice(4)].xoayCan = +v;
    if (k === "yen") for (const n of Object.values(so.ngua)) n.yen = v.split(",").map(Number);
    if (k === "daiNgua") for (const n of Object.values(so.ngua)) n.dai = +v;
    if (k === "tui" && so.tuiTen) so.tuiTen.lech = v.split(",").map(Number); // TC_D12C4b: túi tên (ô, hệ xương Spine2)
    if (k === "tuiXoay" && so.tuiTen) so.tuiTen.xoay = v.split(",").map(Number);
    if (k === "cuoi") { const [tay, dui, dang, goi] = v.split(",").map(Number); for (const n of Object.values(so.ngua)) n.theCuoi = { tay, dui, dang, goi }; }
  }
  const nhe = docDoHoa() === "nhe";
  const glbNv = await taiGlb(duongDan("../mo_hinh/nhan_vat.glb"));
  const dongTac = nhe ? null : await taiGlb(duongDan("../mo_hinh/" + so.dongTac));
  const lt = nhe ? null : taoLinhThat({ ctx, so, dongTac, nhe, cauHinh, taiTep: tep => taiGlb(duongDan("../mo_hinh/" + tep)) });
  const boNv = taoBoNhanVat(ctx, glbNv, moHinh, diaHinh, NV, { coNongDan: () => ((cauHinh.banDo || {}).nongDan || {}).co });
  ctx.moiKhung(dt => boNv.capNhat(dt));
  const huong = Math.atan2(cam.huong.x, cam.huong.z);
  const dsDv = [];
  let soVe = 0;
  async function them(loai, thoiKy, x, z) {
    const dv = { laLinh: true, ten: loai, vaiTro: loai, x, z, huongMuon: huong, trangThai: "dung", duong: [], viec: null, mang: { loai: null, so: 0 }, chay: false, ranh: false };
    const tuong = lt ? lt.cua(loai, thoiKy) : undefined;
    const hs = hoSoLinh(NV, loai, "nhan", soVe++);
    if (hs.tuiTen && qs.get("tui")) hs.tuiTen = Object.assign({}, hs.tuiTen, { lech: qs.get("tui").split(",").map(Number) }); // TC_D12C4b: soi túi chibi
    if (hs.tuiTen && qs.get("tuiXoay")) hs.tuiTen = Object.assign({}, hs.tuiTen, { xoay: qs.get("tuiXoay").split(",").map(Number) });
    const h = boNv.tao(dv, loai, hs, tuong);
    if (!tuong && laNgua(loai)) themNgua(h);
    dsDv.push(dv);
    if (tuong && tuong.then) await tuong;
    return h;
  }
  const LOAI = ["bo_binh", "cung_binh", "ki_binh", "thay_hoi_mau"];
  await Promise.all([...LOAI.map((l, k) => them(l, "do_da", 5 + k * 3, 5)), ...LOAI.slice(0, 3).map((l, k) => them(l, "do_sat", 6.5 + k * 3, 8.5))]);
  // nút điều khiển
  const thanh = document.createElement("div");
  thanh.className = "xKhung"; thanh.id = "xQuan";
  thanh.style.cssText = "position:fixed;left:8px;right:8px;bottom:8px;display:flex;flex-wrap:wrap;gap:6px";
  const nut = (chu, fn) => { const b = document.createElement("button"); b.textContent = chu; b.style.cssText = "min-height:40px;padding:4px 10px;border-radius:8px;border:1px solid #ffc24b;background:#1f2f6b;color:#fff6dc;font:inherit"; b.onclick = fn; thanh.appendChild(b); return b; };
  let ttCuoi = ["dung", false];
  const datTrangThai = (tt, chay) => { ttCuoi = [tt, chay]; for (const dv of dsDv) { dv.duong = tt === "di" ? [{}] : []; dv.chay = !!chay; dv.trangThai = tt === "danh" ? "danh" : "dung"; } };
  nut("🧍 Đứng", () => datTrangThai("dung"));
  nut("🚶 Đi", () => datTrangThai("di"));
  nut("🏃 Chạy", () => datTrangThai("di", true));
  nut("⚔️ Đánh", () => datTrangThai("danh"));
  nut("🎉 Reo", () => { for (const h of boNv.dsHinh) boNv.reo(h, 2.5); });
  // TC_D12C4b: 🏹 Bắn = mỗi cung binh một nhát (dv.nhatSo), mũi tên bay ra lúc nhả dây (người thật: h.tuong.khiNha; chibi: sau
  // nhaTenGiay) tới điểm 4 ô trước mặt; nha[] = số giây từ lúc ra đòn tới lúc nhả (đo để chỉnh quan.danhQuai.nhaTenGiay)
  const muiTen = taoMuiTenBay(ctx), nha = [];
  const nhaGiay = ((cauHinh.quan || {}).danhQuai || {}).nhaTenGiay || 0.6;
  nut("🏹 Bắn", () => {
    for (const h of boNv.dsHinh) {
      const dv = h.dv; if (dv.vaiTro !== "cung_binh") continue;
      const t0 = performance.now(), den = { x: dv.x + Math.sin(dv.huongMuon) * 4, y: diaHinh.doCaoDi(dv.x, dv.z) + 0.5, z: dv.z + Math.cos(dv.huongMuon) * 4 };
      const banTu = p => { nha.push((performance.now() - t0) / 1000); muiTen.ban(p, den, 0.4); };
      if (h.tuong) h.tuong.khiNha = p => { h.tuong.khiNha = null; banTu(p); };
      else setTimeout(() => banTu({ x: dv.x, y: diaHinh.doCaoDi(dv.x, dv.z) + 0.6, z: dv.z }), nhaGiay * 1000);
      dv.duong = []; dv.trangThai = "danh"; dv.nhatSo = (dv.nhatSo || 0) + 1;
    }
  });
  // 02/12/2026: bấm nhiều lần tới 240 lính (8 người chơi × 30, người dùng chốt), lính mới xếp tiếp hàng sau, cùng động tác đang chọn
  // 02/12/2026 (người dùng: "đo thêm mức 400, 800 lính"): trang thử cho tới 800 (game giữ 240), thêm nút ➕100; hàng 30 lính
  const TOI_DA = 800;
  const themNhieu = async soMuon => {
    const dau = dsDv.length, so = Math.min(soMuon, TOI_DA + 7 - dau);
    const ds = [];
    for (let i = 0; i < so; i++) { const n = dau - 7 + i; ds.push(them(LOAI[n % 3], "do_da", 0 + (n % 30) * 1.3, 11 + Math.floor(n / 30) * 1.3)); }
    $("xSoLinh").textContent = dsDv.length + " lính";
    await Promise.all(ds); datTrangThai(...ttCuoi);
  };
  nut("➕ 30 lính", () => themNhieu(30));
  nut("➕ 100 lính", () => themNhieu(100));
  const nhe0 = docDoHoa() === "nhe"; // điện thoại màn nhỏ, điểm ảnh dày tự vào Nhẹ (dt3d_canh.js) -> nút đổi để xem lính người thật
  nut("Đồ hoạ: " + (nhe0 ? "🪶 Nhẹ → ✨ Đẹp" : "✨ Đẹp → 🪶 Nhẹ"), () => { luuDoHoa(nhe0 ? "dep" : "nhe"); location.reload(); });
  const dem = document.createElement("span"); dem.id = "xSoLinh"; dem.textContent = dsDv.length + " lính"; dem.style.alignSelf = "center"; thanh.appendChild(dem);
  document.body.appendChild(thanh);
  window.__xemQuan = { boNv, lt, dsDv, datTrangThai, them, so, cam, nha, muiTen }; // TC_D12C4b: nha, muiTen
  if (qs.get("gan")) { const [x, z, zm] = qs.get("gan").split(",").map(Number); camX = x; camZ = z; zoom = zm; }
}
cam.nhinVe(camX, camZ); cam.datZoom(zoom);
$("xGhiChu").textContent = ghiChu;
ctx.khiDo(so => { $("xFps").textContent = so.fps + " khung/giây · " + so.lenhVe + " lệnh vẽ"; window.__xem.fps = so.fps; });
window.__xem = { xong: true, fps: 0, phan };
ctx.batDau(cam.camera);
// 23/10/2026 19:00 - BƯỚC: TC_D02A
// 27/11/2026 11:xx - BƯỚC: TC_D06D9 (cỡ nông dân = cauHinh.banDo.nongDan.co)
// 01/12/2026 - BƯỚC: TC_D12C2 (phần 🪖 Quân: lính người thật, Tripo / Meshy, động tác, 30 lính, FPS; tham số chỉnh nhanh xoay_ / yen / cuoi / gan)
// 02/12/2026 05:xx - BƯỚC: TC_D12C2 (nút Đồ hoạ Nhẹ ⇄ Đẹp; ➕30 lính xếp tiếp hàng tới 240 lính = 8 người chơi × 30)
// 02/12/2026 06:xx - BƯỚC: TC_D12C2 (trang thử tới 800 lính, nút ➕100, hàng 30)
// 02/12/2026 08:xx - BƯỚC: TC_D12C2 (bỏ nút đổi Tripo / Meshy: người dùng chọn Tripo, bản Meshy ra khỏi repo; ?lech_ / ?can_ chỉnh rìu trong nắm tay)
// 02/12/2026 - BƯỚC: TC_D12C4b (nút 🏹 Bắn, tham số tui / tuiXoay soi túi tên)
