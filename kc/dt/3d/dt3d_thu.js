// ================================================================
// FILE: dt/3d/dt3d_thu.js  (ES module) - KHỞI ĐỘNG CẢNH 3D ĐẤU TRƯỜNG
// CHỨC NĂNG: Tải dữ liệu + mô hình, dựng LÕI làng (dt_lang.js) rồi nối các PHẦN VẼ:
//            canh -> camera -> địa hình -> công trình -> tài nguyên -> nhân vật -> điều khiển.
//            Thanh tài nguyên, các nút, móc cho kịch bản thử Chrome (window.__dt3d).
//            BA CHẾ ĐỘ:
//            - trang thử kc/dt_thu_3d.html (mặc định): làng mẫu 44 x 44 (lang_thu_3d.json) có lều,
//              nông dân, tua giờ; không cần đăng nhập (ngoại hình đọc hồ sơ chung có trên máy)
//            - trang thử ?vung (TC_D02B2a): THUNG LŨNG KHỞI ĐẦU 128 x 128 (vung_dat.json), phần
//              riêng ở dt3d_vung.js (máy chủ, sương mù, dựng lều, khám phá) + nút thử
//            - TRANG GAME kc/dt_thung_lung.html (TC_D02B2b, <body data-che-do="game">): thung lũng
//              của bé ĐANG ĐĂNG NHẬP, không có nút thử; chưa đăng nhập / chưa tạo Thủ lĩnh thì về
//              sảnh Đấu Trường
// BƯỚC: TC_D02A (thay dt/dt_lang_3d.js của TC_D01C); TC_D02B2a (chế độ ?vung);
//       TC_D02B2b (thung lũng tách sang dt3d_vung.js, trang game); TC_D02B3a (trang game dùng máy chủ
//       Supabase dt/dt_may_chu_sb.js; kịch bản thử đặt sessionStorage kc_dt_may_chu_gia = "1" để dùng bản giả);
//       TC_D02B3b (đưa capNhatKho cho thung lũng: kho bị trừ phần máy chủ cắt thì vẽ lại thanh);
//       TC_D06A (thung lũng có quái lang thang dt3d_quai_ban_do.js, chạm quái vào trận);
//       KC_06B2 (11/11/2026: trang trận nhờ gọi máy chủ "dt-kho-hoi": câu kho, chấm, số Quản trị);
//       KC_06F1 (16/11/2026: vào thung lũng hiện tin của bé, dt3d_thong_bao.js);
//       KC_06F2 (17/11/2026: 💡 bóng điện thông báo ở thanh trên, dt3d_bong_den.js)
// NGÀY: 23/10/2026; 26/10/2026; 27/10/2026; 27/10/2026 18:55; 27/10/2026 20:55; 30/10/2026; 25/11/2026 (TC_D06D2: tiếng khi chạm chọn, bộ tiếng chung với quái); 25/11/2026 (TC_D06D3: nút ⚙️ Cài đặt thay nút Đồ họa); 26/11/2026 (TC_D06D7: toàn màn hình điện thoại, dt3d_toan_man_hinh.js)
// PHỤ THUỘC: chung/nv_ve.js (KC_NV), dt/dt_luoi.js, dt/dt_lang.js (KC_DT_LANG), các phần dt/3d/*.js;
//            thung lũng thêm dt/dt_ban_do.js, dt/dt_may_chu.js; trang game thêm chung/nv_ho_so.js,
//            dt/dt_tien_do.js (phiên đăng nhập: sessionStorage của kc_auth.js)
// ================================================================
import { taoCanh, docDoHoa, luuDoHoa } from "./dt3d_canh.js";
import { taoCamera } from "./dt3d_camera.js";
import { taiGlb, taoBoMoHinh } from "./dt3d_mo_hinh.js";
import { taiTruoc } from "./dt3d_luu_san.js"; // KC_06B2: tải sẵn cảnh trận, lưu trong trình duyệt
import { taoDiaHinh } from "./dt3d_dia_hinh.js";
import { taoCongTrinh } from "./dt3d_cong_trinh.js";
import { moThongBao } from "./dt3d_thong_bao.js"; // KC_06F1: tin của bé khi vào thung lũng (câu bị trả lại đã được thay)
import { taoBongDen } from "./dt3d_bong_den.js"; // KC_06F2: 💡 bóng điện thông báo ở thanh trên
import { taoCauCuaBe } from "./dt3d_cau_cua_be.js"; // KC_06F2: 💡 mở ✏️ Câu riêng của con
import { taoTaiNguyen } from "./dt3d_tai_nguyen.js";
import { taoBoNhanVat } from "./dt3d_nhan_vat.js";
import { taoDieuKhien } from "./dt3d_dieu_khien.js";
import { vaoThungLung } from "./dt3d_vung.js";
import { taoQuaiBanDo } from "./dt3d_quai_ban_do.js";
import { taoDenChon } from "./dt3d_den_chon.js";
import { taoAmThanh } from "./dt3d_am_thanh.js"; // TC_D06D2: tiếng khi chạm chọn
import { taoCaiDat } from "./dt3d_cai_dat.js"; // TC_D06D3: bảng ⚙️ Cài đặt của bé
import { taoToanManHinh } from "./dt3d_toan_man_hinh.js"; // TC_D06D7: điện thoại chơi toàn màn hình
import { taoThanhDuoi } from "./dt3d_thanh_duoi.js";
import { taoThuGon } from "./dt3d_thu_gon.js"; // TC_D06D6c: điện thoại thu gọn thanh trên / dưới thành nút
import { taoTruBanDo } from "./dt3d_tru.js"; // TC_D06C2g: trụ phòng thủ (05/11/2026)
import { taoNongDan } from "./dt3d_nong_dan.js"; // TC_D06C5: nút tìm nông dân rảnh + báo nông dân bị tấn công
import { taoChonQuan } from "./dt3d_chon_quan.js"; // TC_D12C4a: chọn quân + lệnh đội hình
import { taoQuanDanhQuan } from "./dt3d_quan_danh_quan.js"; // TC_D12C4d1: lính đánh lính / người của bé khác
import "../dt_tuong.js"; // TC_D05C0a: sổ tướng chung (window.KC_DT_TUONG): danh sách tướng tải nền
import { taoTuongBanDo } from "./dt3d_tuong_ban_do.js"; // TC_D05C0b2: Thủ lĩnh trên bản đồ là tướng thật
import { taoLinhThat } from "./dt3d_linh_that.js"; // TC_D12C2: lính người thật
import { taoChay } from "./dt3d_chay.js"; // TC_D06C7e: công trình bị đánh cháy nhỏ / cháy to
import { ganOnSauTran } from "./dt3d_on_sau_tran.js"; // TC_D34B: ôn bắt buộc sau trận

const NV = window.KC_NV, LANG = window.KC_DT_LANG, BD = window.KC_DT_BAN_DO;
const $ = id => document.getElementById(id);
const duongDan = p => new URL(p, import.meta.url).href;

// ---------------- Bé là ai ----------------
function docPhienChung() {
  if (window.KC_PHIEN && typeof window.KC_PHIEN.doc === "function") return window.KC_PHIEN.doc();
  try {
    const ss = sessionStorage.getItem("coVuaTaiKhoanDangNhap");
    if (ss) return JSON.parse(ss);
    return JSON.parse(localStorage.getItem("coVuaTaiKhoanDangNhap") || "null");
  } catch (e) { return null; }
}
// Trang game: bé đang đăng nhập (phiên của kc_auth.js / KC_PHIEN localStorage) + Thủ lĩnh đã tạo ở sảnh (TC_D01)
function docBeDangNhap() {
  const ten = (docPhienChung() || {}).tenDangNhap || null;
  const td = ten && window.KC_DT_TIEN_DO.doc(ten);
  if (!td) return null;
  const hoSo = window.KC_NV_HO_SO.doc(ten) || NV.chuanHoa({ chungLoai: td.chungLoai });
  return { ten, hoSo, tenThuLinh: td.tenThuLinh, tenVuongQuoc: td.tenVuongQuoc, lop: td.lop, thoiKy: td.thoiKy || "do_da" }; // TC_D05C0a: thoiKy
}
// Trang thử: hồ sơ ngoại hình đầu tiên tìm thấy trên máy này (không có thì hình mẫu)
function docHoSoBe() {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("kc_nhan_vat_")) {
        const ten = k.slice("kc_nhan_vat_".length);
        const td = JSON.parse(localStorage.getItem("kc_dt_tien_do_" + ten) || "null");
        return { ten, hoSo: NV.chuanHoa(JSON.parse(localStorage.getItem(k))), tenThuLinh: td && td.tenThuLinh, tenVuongQuoc: td && td.tenVuongQuoc, lop: td && td.lop };
      }
    }
  } catch (e) { /* bộ nhớ bị chặn: dùng hình mẫu */ }
  return { ten: null, hoSo: NV.chuanHoa({ chungLoai: "nhan", gioi: "nam", mauDa: 1, mauToc: 1, mauAo: 3 }), tenThuLinh: null, tenVuongQuoc: null };
}
// Trang game: máy chủ THẬT (Supabase, TC_D02B3a) gọi bằng tên + mã phiên đăng nhập chung.
// Kịch bản thử Chrome đặt sessionStorage kc_dt_may_chu_gia = "1" để dùng máy chủ giả (trả null).
function taoMayChuThat(banDo, cauHinh) {
  const phien = docPhienChung();
  let gia = false;
  try { gia = sessionStorage.getItem("kc_dt_may_chu_gia") === "1"; } catch (e) { /* bị chặn */ }
  if (gia) return null;
  // Lúc rời trang: fetch keepalive thẳng tới RPC (supabase-js không gửi được khi trang đang đóng)
  const goiRpcGiu = (ham, thamSo) => fetch(window.KC_CONFIG_SUPABASE_URL + "/rest/v1/rpc/" + ham, {
    method: "POST", keepalive: true, body: JSON.stringify(thamSo),
    headers: { "Content-Type": "application/json", apikey: window.KC_CONFIG_SUPABASE_ANON_KEY }
  }).then(r => r.json()).catch(() => null);
  return window.KC_DT_MAY_CHU_SB.taoMayChuSupabase({ goiRpc: window.kcGoiRpc, goiRpcGiu, ten: phien && phien.tenDangNhap, maPhien: phien && phien.maPhien, vung: banDo, cauHinh });
}

export async function khoiDongTheGioi3D(tuyChon = null) {
const TD = !!(tuyChon && tuyChon.cheDo === "thach_dau");
const biHuy = () => !!(tuyChon && typeof tuyChon.daHuy === "function" && tuyChon.daHuy());
const t0 = performance.now();
const GAME = !TD && document.body.dataset.cheDo === "game";
if (GAME && window.KC_DT_CAU_HINH && typeof window.KC_DT_CAU_HINH.chanNeuKhoa === "function") {
  if (await window.KC_DT_CAU_HINH.chanNeuKhoa()) await new Promise(() => {});
}
const VUNG = TD || GAME || new URLSearchParams(location.search).has("vung");
const chuTai = $("d3TaiChu");
if ($("d3Tai")) $("d3Tai").hidden = false;
if (chuTai) chuTai.textContent = TD ? "Đang dựng bản đồ Thách đấu…" : "Đang dựng làng…";
if ($("d3Canh")) $("d3Canh").innerHTML = "";
if ($("d3ChuNoi")) $("d3ChuNoi").innerHTML = "";
const be = TD
  ? Object.assign({ ten: "thu", hoSo: NV.chuanHoa({ chungLoai: "nhan", gioi: "nam", mauDa: 1, mauToc: 1, mauAo: 3 }), tenThuLinh: "Thủ lĩnh", tenVuongQuoc: (tuyChon.be && tuyChon.be.tenHienThi) || "Thách đấu", lop: 3, thoiKy: "do_da" }, tuyChon.be || {})
  : (GAME ? docBeDangNhap() : docHoSoBe());
if (!be) { location.replace("dautruongtrithuc.html"); await new Promise(() => {}); } // chưa đăng nhập / chưa tạo Thủ lĩnh: về sảnh

// ---------------- Tải ----------------
const tienTai = {};
function baoTai(ten, da, tong) {
  tienTai[ten] = [da, tong];
  let a = 0, b = 0; for (const k in tienTai) { a += tienTai[k][0]; b += tienTai[k][1]; }
  if (chuTai) chuTai.textContent = (TD ? "Đang dựng bản đồ… " : "Đang dựng làng… ") + Math.round(100 * a / Math.max(b, 1)) + "%";
}
// TC_D05C0a / TC_D05C0b2: file sổ tướng + số cài đặt (đã trộn phần Quản trị sửa); trang trận trong khung cũng xin qua đây
const boNhoCh = {};
const napCh = ten => {
  const url = duongDan("../du_lieu/" + ten + ".json");
  return boNhoCh[ten] || (boNhoCh[ten] = (window.KC_DT_CAU_HINH ? window.KC_DT_CAU_HINH.tai(ten, url) : fetch(url, { cache: "no-cache" }).then(r => r.json())).catch(() => null));
};
const [banDo, cauHinh, glbLang, glbNv, soTuong, glbDongTacTuong] = await Promise.all([
  tuyChon && tuyChon.banDo ? Promise.resolve(tuyChon.banDo)
    : fetch(duongDan(VUNG ? "../du_lieu/vung_dat.json" : "../du_lieu/lang_thu_3d.json"), { cache: "no-cache" }).then(r => r.json()),
  tuyChon && tuyChon.cauHinh ? Promise.resolve(tuyChon.cauHinh)
    // TC_D18A: số mặc định + phần quản trị đã sửa (dt/dt_cau_hinh.js); trang không nạp file đó thì chỉ số mặc định
    : (window.KC_DT_CAU_HINH ? window.KC_DT_CAU_HINH.tai("cau_hinh", duongDan("../du_lieu/cau_hinh.json"))
      : fetch(duongDan("../du_lieu/cau_hinh.json"), { cache: "no-cache" }).then(r => r.json())),
  taiGlb(duongDan("../mo_hinh/lang.glb"), baoTai),
  taiGlb(duongDan("../mo_hinh/nhan_vat.glb"), baoTai),
  // TC_D05C0b2: Thủ lĩnh trên bản đồ là tướng thật (sổ tướng + bộ động tác); lỗi thì Thủ lĩnh KayKit như cũ
  window.KC_DT_TUONG.tai({ napTep: napCh }).catch(() => null),
  taiGlb(duongDan("../mo_hinh/dong_tac_tuong.glb"), baoTai).catch(() => null)
]).catch(e => { if (chuTai) chuTai.textContent = "Chưa tải được làng. Kiểm tra mạng rồi tải lại trang nhé!"; throw e; });
if (biHuy()) return { huy() {} };

// ---------------- Lõi + các phần vẽ ----------------
const doHoa = docDoHoa(), NHE = doHoa === "nhe";
const lang = LANG.taoLang({ banDo, cauHinh, chungLoai: be.hoSo.chungLoai, khongMocLai: TD });
const CH = lang.CH;
const vungVe = $("d3Canh");
const ctx = taoCanh(vungVe, { nhe: NHE });
// TC_D05C0b2: Thủ lĩnh trên bản đồ là tướng thật (dt3d_tuong_ban_do.js). Luật tải nền (LUAT_DAU_TRUONG.md luật 4): lần đầu trên
// máy này màn tải CHỜ tướng của chính bé (~1 MB) rồi mới vào, không hình tạm. Thiếu sổ / bộ động tác thì KayKit như cũ.
const tuongBd = soTuong && glbDongTacTuong ? taoTuongBanDo({ ctx, so: soTuong, dongTac: glbDongTacTuong, cauHinh, nhe: NHE,
  taiTep: tep => taiGlb(duongDan("../mo_hinh/" + tep), baoTai) }) : null;
const hoSoTuong = (hoSo, thoiKy) => Object.assign({ thoiKy: thoiKy || "do_da" }, hoSo);
// TC_D12C2: lính người thật (dt3d_linh_that.js, sổ du_lieu/linh.json). Không chặn màn tải: lính chưa có file thì chưa hiện,
// tải xong mới hiện (luật tải nền, không hình tạm). Đồ hoạ Nhẹ: không dựng, lính chibi KayKit.
let linhThat = null;
const linhSan = NHE ? Promise.resolve(null) : Promise.all([
  fetch(duongDan("../du_lieu/linh.json"), { cache: "no-cache" }).then(r => r.json()),
  taiGlb(duongDan("../mo_hinh/dong_tac_linh.glb"), baoTai)
]).then(([so, dongTac]) => (linhThat = taoLinhThat({ ctx, so, dongTac, nhe: NHE, cauHinh, taiTep: tep => taiGlb(duongDan("../mo_hinh/" + tep), baoTai) })))
  .catch(e => { console.warn("Chưa tải được lính người thật, dùng chibi", e); return null; });
const linhBan = NHE ? null : (loai, thoiKy) => linhThat ? linhThat.cua(loai, thoiKy) : linhSan.then(l => (l ? l.cua(loai, thoiKy) : null));
const tuongBe = tuongBd ? await tuongBd.choBe(hoSoTuong(be.hoSo, be.thoiKy)) : null; // { glb, mau } | null (KayKit)
if (biHuy()) { if (ctx && ctx.huy) ctx.huy(); return { huy() {} }; }
let soByte = 0; for (const k in tienTai) soByte += tienTai[k][1];
ctx.moiKhung(dt => lang.capNhat(dt)); // lõi chạy trước, các phần vẽ theo sau
const moHinh = taoBoMoHinh(ctx, glbLang);
const cam = taoCamera(ctx, vungVe, banDo);
const diaHinh = taoDiaHinh(ctx, moHinh, banDo, lang);
// TC_D12C4e + TC_D12C4e2: màu phe mỗi bé (dt/dt_mau_phe.js): chu = null -> chính bé; đổi sống khi chọn màu ở ⚙️ Cài đặt
let mauDaChon = {}, mauDaChonChu = "";
const mauHexTheoTen = Object.create(null);
if (TD && tuyChon.mayChu && typeof tuyChon.mayChu.mauPheTatCa === "function") {
  for (const p of tuyChon.mayChu.mauPheTatCa()) mauHexTheoTen[String(p.ten || "").trim().toLowerCase()] = p.mauHex;
}
const mauPheCua = chu => {
  const k = String(chu || be.ten || "khach").trim().toLowerCase();
  if (TD && mauHexTheoTen[k]) return mauHexTheoTen[k];
  return window.KC_DT_MAU_PHE ? KC_DT_MAU_PHE.mau(cauHinh, k, mauDaChon) : null;
};
const congTrinhVe = taoCongTrinh(ctx, moHinh, diaHinh, banDo, cam.huong, lang, { mauPhe: mauPheCua, doMai: (cauHinh.phe || {}).doMai });
let chayBd = null; // TC_D06C7e
try { if (window.KC_DT_TRU_TRAN) chayBd = taoChay({ ctx, lang, cauHinh, doCao: diaHinh.doCao, hinhCt: id => congTrinhVe.hinhCt(id) }); } catch (e) { console.warn("Chưa dựng được lửa cháy", e); }
const taiNguyen = taoTaiNguyen(ctx, moHinh, diaHinh, lang);
const boNv = taoBoNhanVat(ctx, glbNv, moHinh, diaHinh, NV, { nhipLam: loai => CH.nguon[loai].nhipLam, tuongBd, coNongDan: () => ((cauHinh.banDo || {}).nongDan || {}).co }); // TC_D06D9: cỡ nông dân (Quản trị)
function capNhatMauPhe(ds) {
  const MP = window.KC_DT_MAU_PHE; if (!MP) return false;
  const moi = MP.tuDs(ds), chuMoi = JSON.stringify(moi);
  if (chuMoi === mauDaChonChu) return false;
  mauDaChon = moi; mauDaChonChu = chuMoi;
  congTrinhVe.capNhatMauPhe();
  for (const h of boNv.dsHinh) boNv.doiMauPhe(h, mauPheCua(h.dv.laBan ? h.dv.chu : null));
  return true;
}
ctx.moiKhung(dt => boNv.capNhat(dt));
const goiY = $("d3GoiY");
const baoGoiY = chu => { goiY.textContent = chu; };
let thanh = null; // TC_D06D: thanh điều khiển cuối màn hình (dt3d_thanh_duoi.js), dựng ngay sau dk
const denChon = taoDenChon(ctx, diaHinh.doCaoDi); // TC_D06C2e
const uiDk = { baoGoiY, lop: $("d3ChuNoi"), chamCongTrinh: tia => congTrinhVe.chon(tia), den: denChon, hinhCongTrinh: ct => congTrinhVe.hinhCt(ct.id) || (congTrinhVe.diemTuong(ct) && { nhom: congTrinhVe.diemTuong(ct) }),
  // chọn người -> ô "đang xem" về người đó; phần Lều / ruộng đang mở thì đóng (nút của chúng thôi hiện)
  baoChon: () => { if (thanh) thanh.xem(null); if (vung) { vung.dongXem(); vung.moc.capNhatNut(); } } };
// TC_D06D2: tiếng riêng khi bé chạm chọn (người / công trình / quái / nguồn), cài đặt ở cau_hinh_am_thanh.json nhóm "chon"
let amChon = null; try { amChon = taoAmThanh(); } catch (e) { amChon = null; }
const khoaChon = (loai, v) => loai === "nguoi" ? (v.vaiTro === "thu_linh" ? "thu_linh_" + ((be.hoSo || {}).chungLoai || "nhan") : "nong_dan")
  : loai === "ct" ? "ct_" + v.loai : loai === "quai" ? "quai_" + v.ma : "nguon_" + v.loai;
uiDk.tiengChon = (loai, v) => { try { if (amChon && v) amChon.chon(khoaChon(loai, v)); } catch (e) { /* thiếu tiếng vẫn chơi được */ } };
const dk = taoDieuKhien(ctx, cam, lang, taiNguyen, boNv, diaHinh, uiDk);

let soNongDan = 0;
function themNongDan(x, z) {
  const i = soNongDan++;
  const dv = lang.themDonVi("nong_dan", x, z, "Nông dân " + (i + 1));
  dv.mauPhe = mauPheCua(null); // TC_D12C4e: áo nông dân màu phe của bé
  boNv.tao(dv, "nong_dan", NV.hoSoNongDan(lang.chungLoai, i));
  $("d3SoNd").textContent = soNongDan;
  return dv;
}

// Thủ lĩnh + nông dân: làng mẫu đặt sẵn; thung lũng thật lấy từ máy chủ (dt3d_vung.js)
let hoSoTl = be.hoSo, dvTl, hTl, vung = null, quaiBd = null, truBd = null, nongDanBd = null, chonQuan = null, quanDq = null; // TC_D12C4a: chonQuan; TC_D12C4d1: quanDq
let timerThongBao = 0, timerOn = 0, timerBongDen = 0, timerTaiSan = 0;
if (VUNG) {
  let kho = null; if (!TD) try { localStorage.setItem("kc_dt_thu", "1"); kho = localStorage; } catch (e) { /* bị chặn: giữ trong bộ nhớ */ }
  const mayChu = TD ? tuyChon.mayChu : (GAME ? taoMayChuThat(banDo, cauHinh) : null); // trang thử ?vung: máy chủ giả trên máy
  const chTdVung = (tuyChon && tuyChon.cauHinhTranDau) || (!TD ? await napCh("cau_hinh_tran_dau") : null); // TC_D12C5e2: cấu hình Cố vấn Thung Lũng
  try {
    vung = await vaoThungLung({ ctx, cam, lang, banDo, cauHinh, cauHinhTranDau: chTdVung, diaHinh, boNv, dk, uiDk, be: { ...be, ten: be.ten || "khach" }, themNongDan, $, baoGoiY, kho, mayChu, capNhatKho: () => capNhatKho(),
      mauPheCua, capNhatMauPhe, // TC_D12C4e2: đồng bộ + đổi màu sống
      tuongBe: tuongBe || undefined, tuongBan: tuongBd ? hoSo => tuongBd.cua(hoSo, false) : null, // TC_D05C0b2: Thủ lĩnh bé + bạn là tướng thật
      linhBan }); // TC_D12C2: lính người thật
  } catch (e) { if (chuTai) chuTai.textContent = e.lyDo || "Chưa vào được làng. Tải lại trang nhé!"; throw e; }
  if (biHuy()) { if (vung && vung.huy) vung.huy(); if (ctx && ctx.huy) ctx.huy(); return { huy() {} }; }
  dvTl = vung.dvTl; hTl = vung.hTl;
  congTrinhVe.datNguoiQuaCong(vung.dsDvBan); // TC_D06C7a: người của bạn đi qua cổng thì cổng mở
  // TC_D06A: quái lang thang; chạm quái khi đang chọn Thủ lĩnh -> màn chiến đấu
  try {
    quaiBd = await taoQuaiBanDo({ ctx, cam, lang, diaHinh, banDo, cauHinh, suong: vung.suong, laLanhDia: vung.laLanhDia, dvTl, hTl,
      be: { ...be, ten: be.ten || "khach" }, lop: $("d3ChuNoi"), baoGoiY, den: o => denChon.dat(o), mayChu: vung.mayChu, vung, // TC_D06C1: quái chung từ máy chủ
      khiXem: fn => { if (thanh) thanh.xem(fn); }, chonTl: () => dk.chon(hTl), dangChon: () => dk.dangChon(), // TC_D06D; TC_D06C2d: ⚔️ Đánh sai nông dân
      quanDs: () => (chonQuan ? chonQuan.ds() : []), // TC_D12C4b: lính đang chọn -> chạm quái = lệnh Đánh
      capNhatKho: () => capNhatKho(), oKho: ma => $(O_KHO[ma] || "") && $(O_KHO[ma]).closest(".d3Tn"), // TC_D06C4: đồ rơi bay vào kho
      am: amChon, // TC_D06D2: dùng chung một bộ tiếng
      boNv, boChon: dv => { const c = dk.dangChon(); if (c && c.dv === dv) dk.chon(null); }, // TC_D06C2b: dân hết máu bỏ chạy
      // TC_D12C4c: phép giúp quân: bộ phép = kỹ năng gán của tướng của bé (sổ tướng); hư ảnh dựng từ tướng của bé
      soTuong, mauTuong: () => (soTuong ? soTuong.thuLinh(hoSoTuong(be.hoSo, be.thoiKy)) : null), tuongBd, tuongBe,
      toiDan: dv => { cam.nhinVe(dv.x, dv.z); const h = boNv.dsHinh.find(k => k.dv === dv); if (h) dk.chon(h); } }); // TC_D06D6b: 👀 Tới chỗ
    uiDk.trungQuai = quaiBd.trung; uiDk.chamQuai = quaiBd.cham;
  } catch (e) { console.warn("Chưa dựng được quái trên bản đồ", e); } // thiếu quái vẫn chơi làng được
  if (biHuy()) { if (quaiBd && quaiBd.huy) quaiBd.huy(); if (vung && vung.huy) vung.huy(); if (ctx && ctx.huy) ctx.huy(); return { huy() {} }; }
  // TC_D06C2g: trụ phòng thủ (trụ của bạn khai chiến Thủ lĩnh trong tầm; trụ của mình tự chọn câu)
  try {
    if (window.KC_DT_TRU_TRAN && vung.mayChu.truKhai) truBd = taoTruBanDo({ ctx, lang, cauHinh, mayChu: vung.mayChu, dvTl, vung, quaiBd, be: { ...be, ten: be.ten || "khach" }, baoGoiY,
      // TC_D06C2h: trụ bắn nông dân (nhãn máu, nỏ quay, mũi tên; 👀 Xem: camera tới nông dân + chọn)
      lop: $("d3ChuNoi"), cam, diaHinh, hinhCt: id => congTrinhVe.hinhCt(id), nhinVe: (x, z) => cam.nhinVe(x, z),
      chonDv: dv => { const h = boNv.dsHinh.find(k => k.dv === dv); if (h) dk.chon(h); } });
  } catch (e) { console.warn("Chưa dựng được trụ phòng thủ", e); }
  // TC_D06C5 (người dùng 06/11/2026): nút 🧑‍🌾 tìm nông dân rảnh + nút ⚠️ nông dân bị tấn công (chạm: màn hình tới người đó)
  try {
    nongDanBd = taoNongDan({ ctx, lang, boNv, dk, cam, baoGoiY, chung: document.querySelector(".d3Chung"), truocNut: $("d3VeLang"),
      biTanCong: dv => (quaiBd && quaiBd.biTanCong && quaiBd.biTanCong(dv) ? "quai" : truBd && truBd.biBan && truBd.biBan(dv) ? "tru" : null),
      tranKhac: () => (quaiBd && quaiBd.dsCanhBao ? quaiBd.dsCanhBao() : []), // TC_D12C4d3: trận của lính hiện ở ⚠️
      moBangTran: () => !!(quaiBd && quaiBd.moBang && quaiBd.moBang()), doiBao: () => { if (quaiBd && quaiBd.veNut) quaiBd.veNut(); } }); // TC_D06D6b
    if (quaiBd && quaiBd.datAnNut) quaiBd.datAnNut(() => !!(nongDanBd && nongDanBd.moc.dangBao())); // TC_D06D6b: có ⚠️ thì ẩn ⚔️
  } catch (e) { console.warn("Chưa dựng được nút nông dân", e); }
  // TC_D12C4a: chọn quân + lệnh cho quân (chọn / đúp / khung / ☑️ chọn nhiều / nhóm; đi theo đội hình, giữ, về, theo, gác)
  try {
    if (vung.quan && window.KC_DT_DOI_HINH) {
      chonQuan = taoChonQuan({ ctx, cam, lang, cauHinh, diaHinh, quan: vung.quan, ten: be.ten || "khach", baoGoiY, chung: document.querySelector(".d3Chung"), lop: $("d3ChuNoi"),
        xem: fn => { if (thanh) thanh.xem(fn); }, dauDich: (x, z) => dk.dauDich(x, z), dvTl: () => dvTl, ttLinh: dv => vung.ttLinh(dv),
        khiChonQuan: () => dk.boChonNguoi() });
      uiDk.quan = chonQuan;
      if (quaiBd && quaiBd.datChonQuan) quaiBd.datChonQuan(ds => chonQuan.chonDs(ds)); // TC_D12C4d3
    }
  } catch (e) { console.warn("Chưa dựng được phần chọn quân", e); }
  // TC_D12C4d1: QUÂN ĐÁNH QUÂN: đang chọn lính + chạm người của bé khác = lệnh Đánh; tự vào trận, Gác, Tiến đánh; máy chủ giữ trận
  try {
    if (chonQuan && quaiBd && vung.mayChu.tqXem && window.KC_DT_QUAN_DANH_QUAN) {
      quanDq = taoQuanDanhQuan({ ctx, lang, vung, mayChu: vung.mayChu, ten: be.ten || "khach", cauHinh, baoGoiY, quaiBd, am: amChon,
        quanDs: () => chonQuan.ds(), diaHinh, cam,
        dvTl: () => dvTl, hTl: () => hTl, laThachDau: TD,
        chonQuanDs: ds => chonQuan && chonQuan.chonDs(ds),
        chonDv: dv => { const h = boNv.dsHinh.find(k => k.dv === dv); if (h) dk.chon(h); } });
      if (quanDq && chonQuan.datThanhTran) chonQuan.datThanhTran(() => quanDq.thanh()); // TC_D12C4e: thanh máu người trong trận (địch đỏ)
      if (quanDq) uiDk.chamBan = (h, chonH) => quanDq.chamBan(h, chonH);
      if (quanDq) uiDk.chamCtBan = ct => quanDq.chamCtBan(ct); // TC_D12C4d2: đang chọn lính + chạm công trình bé khác = lệnh Đánh
      if (quanDq && TD) uiDk.chamCtBanTl = (ct, chonH) => quanDq.chamCtBan(ct, chonH); // TC_D12C5b4: Thủ lĩnh đánh công trình địch ở Thách đấu
    }
  } catch (e) { console.warn("Chưa dựng được phần quân đánh quân", e); }
  // KC_06F1: tin chưa đọc của bé (câu bị trả lại đã được thay câu khác ở công trình); không chặn việc vào làng
  if (GAME && !TD) timerThongBao = setTimeout(() => moThongBao({ mayChu: vung.mayChu }).catch(() => null), 1200);
  // TC_D34B: hết trận có câu hỏi -> màn "Ôn lại trận vừa rồi" (bắt buộc ở Thung Lũng; KHÔNG dùng ở Thách đấu)
  if (!TD) timerOn = setTimeout(() => { try { const on = ganOnSauTran({ mayChu: vung.mayChu, be, baoGoiY }); if (window.__dt3d && on) window.__dt3d.onSauTran = on; } catch (e) { console.warn("Chưa gắn được màn ôn", e); } }, 900);
  // KC_06F2: 💡 bóng điện ở thanh trên (Cô Cú chấm ngầm xong / cô chú duyệt / câu bị trả lại); máy chủ chưa có hàm thì không hiện
  if (GAME && !TD) timerBongDen = setTimeout(() => {
    try {
      const cauBe = taoCauCuaBe({ mayChu: vung.mayChu, lopBe: () => Math.max(1, Math.min(12, Math.floor(be.lop) || 2)), baoGoiY });
      const bd = taoBongDen({ mayChu: vung.mayChu, cauBe, baoGoiY });
      if (window.__dt3d) window.__dt3d.bongDen = bd;
    } catch (e) { console.warn("Chưa dựng được 💡", e); }
  }, 1500);
} else {
  dvTl = lang.themDonVi("thu_linh", banDo.batDau.thuLinh.x, banDo.batDau.thuLinh.z, be.tenThuLinh || "Thủ lĩnh");
  hTl = boNv.tao(dvTl, "thu_linh", hoSoTl, tuongBe || undefined);
  for (const p of banDo.batDau.nongDan || []) themNongDan(p.x, p.z);
}

// ---------------- KC_06B2: trang trận (khung dt/thu_tran_dau.html) nhờ gọi máy chủ: câu kho + chấm + số Quản trị ----------------
// { loai: "dt-kho-hoi", so, ham: "o" | "lo" | "cham" | "cauHinh", ts } -> { loai: "dt-kho-dap", so, kq }. Máy chủ thật / giả đều có kho().
const SO_QT = ["cau_hinh_tran_dau", "cau_hinh_trinh_do", "cau_hinh_am_thanh", "tuong", "ky_nang", "hieu_ung"]; // TC_D05F: + âm thanh; TC_D05C0a: + sổ tướng (bộ nhớ boNhoCh ở đầu file)
const onKhoHoi = async e => {
  const d = e.data;
  if (e.origin !== location.origin || !d || d.loai !== "dt-kho-hoi" || !e.source) return;
  let kq;
  try {
    if (d.ham === "cauHinh") {
      const ten = SO_QT.indexOf(d.ts && d.ts.ten) >= 0 ? d.ts.ten : null;
      const ch = !ten ? null : await napCh(ten);
      kq = ch ? { ok: true, ch } : { ok: false, ma: "mang" };
    } else {
      const mc = vung && vung.mayChu;
      kq = mc && mc.kho ? await mc.kho(d.ham, d.ts || {}) : { ok: false, ma: "mang" };
    }
  } catch (er) { kq = { ok: false, ma: "mang" }; }
  try { e.source.postMessage({ loai: "dt-kho-dap", so: d.so, kq }, location.origin); } catch (er) { /* khung đã đóng */ }
};
window.addEventListener("message", onKhoHoi);

// ---------------- KC_06B2 (12/11/2026, người dùng): TẢI SẴN CẢNH TRẬN khi mở game ----------------
// Bản đồ tải xong mới tải ở nền (từng file, lúc rảnh). File lưu trong trình duyệt (dt3d_luu_san.js); lần sau chỉ ping
// xem có bản mới. TC_D05C0a (luật tải nền, LUAT_DAU_TRUONG.md luật 4): danh sách tướng lấy từ SỔ TƯỚNG (dt_tuong.js):
// tướng của bé trước, cảnh trận, rồi MỌI tướng còn lại trong sổ (bạn khác gặp lần đầu đã có sẵn trong trình duyệt).
let dangTaiSan = false; // đang tải sẵn ở nền: khung hình tụt tạm thời, không báo "Máy hơi chậm"
if (!TD) timerTaiSan = setTimeout(async () => {
  dangTaiSan = true;
  try {
    const so = soTuong || await window.KC_DT_TUONG.tai({ napTep: napCh });
    // TC_D05C0b2 (dac_ta_tuong.md mục 8): tướng của bé trước, rồi tướng của các bé đang ở vùng, rồi phần còn lại
    const [tepBe, ...tepKhac] = so.tepCanTai([hoSoTuong(be.hoSo, be.thoiKy), ...(vung && vung.hoSoBan ? vung.hoSoBan() : [])]);
    const moHinh = t => duongDan("../mo_hinh/" + t);
    // mô hình (kho bền) + mã của cảnh trận: chiêu thức, hiệu ứng, âm thanh, quái, trang trận (bộ nhớ đệm thường)
    const TV = "../../thu_vien/three/";
    await taiTruoc([tepBe && moHinh(tepBe), duongDan("../mo_hinh/dong_tac_tuong.glb"), duongDan("../mo_hinh/dong_tac_tran.glb"),
      ...["dt3d_tran.js", "dt3d_tuong.js", "dt3d_hieu_ung.js", "dt3d_chieu_vung.js", "dt3d_chieu_them.js", "dt3d_hat.js", "dt3d_quai.js", "dt3d_am_thanh.js"].map(f => duongDan("./" + f)),
      ...["postprocessing/EffectComposer.js", "postprocessing/OutputPass.js", "postprocessing/RenderPass.js", "postprocessing/UnrealBloomPass.js", "postprocessing/Pass.js",
        "postprocessing/ShaderPass.js", "postprocessing/MaskPass.js", "shaders/CopyShader.js", "shaders/LuminosityHighPassShader.js", "shaders/OutputShader.js"].map(f => duongDan(TV + f)),
      ...["../thu_tran_dau.html", "../dt_tran_dau.js", "../dt_quai.js", "../dt_ve_quai.js", "../dt_nguon_kho.js", "../dt_chon_cau_td.js", "../../chung/trinh_do.js", "../../chung/am_thanh.js", "../../chung/kho_tieng.js", "../du_lieu/cau_hinh_tran_dau.json", "../du_lieu/cau_hinh_am_thanh.json",
        "../dt_tuong.js", "../du_lieu/tuong.json", "../du_lieu/ky_nang.json", "../du_lieu/hieu_ung.json"].map(duongDan),
      ...tepKhac.map(moHinh), // TC_D05C0a: mọi tướng còn lại trong sổ
      ...(linhThat ? linhThat.tepCanTai().map(moHinh) : []) // TC_D12C2: lính người thật (bé chưa có nhà sinh vẫn thấy lính bé khác)
    ].filter(Boolean));
  } catch (e) { /* tải sẵn hỏng: vào trận sẽ tải */ }
  setTimeout(() => { dangTaiSan = false; }, 3000);
}, 5000);

// ---------------- Thanh điều khiển cuối màn hình (TC_D06D) ----------------
// Ô "đang xem": thứ vừa chạm (nhà, Lều, ruộng, cây / mỏ, quái); chạm đất / chọn người thì về người đang chọn.
const TEN_CL = { nhan: "Nhân tộc", quy: "Quỷ tộc", tien: "Tiên tộc" };
const bieuTuongCt = { leu: "🏕️", tuong: "🧱", cong: "🚪", thap_canh: "🗼", tru_ten: "🏹", nha_o: "🏠", ruong: "🌾", kho_go: "📦", kho_da: "📦", kho_vang: "📦", vua_luong_thuc: "🍖", choi_hai_luom: "🧺", choi_mo: "⛏️",
  trai_bo_binh: "🛡️", bai_tap_ban: "🎯", chuong_ngua: "🐎", tram_xa: "⚕️", xuong_cong_thanh: "⚙️" }; // TC_D12C3: nhà sinh lính
const BT_NGUON = { cay: "🌳", mo_da: "🪨", mo_vang: "🟡", mo_sat: "⛓️", bai_ca: "🐟", bui_trai_cay: "🍓", ruong: "🌾" }; // 23/11/2026 KC_03C2: mỏ vàng 🟡 (🪙 là xu vàng ví chung)
const LAM = { cay: "🪓 Đang chặt cây", mo_da: "⛏️ Đang đào đá", mo_vang: "⛏️ Đang đào vàng", mo_sat: "⛏️ Đang đào sắt", bai_ca: "🎣 Đang bắt cá", bui_trai_cay: "🍓 Đang hái trái cây", ruong: "🌾 Đang gặt lúa" };
const TRANG_DV = { di: "🚶 Đang đi", dung: "Đứng chờ", toi_viec: "🚶 Đang tới chỗ làm", toi_xay: "🚶 Đang tới chỗ xây", ve_kho: "🎒 Đang mang đồ về kho" };
const pt = so => Math.round((so || 0) * 100) + "%";
const tenCt = ct => (cauHinh.congTrinh[ct.loai] || {}).ten || ct.loai;
const thoiGian = ms => { const p = Math.max(1, Math.ceil(ms / 60000)); return p >= 60 ? Math.floor(p / 60) + " giờ " + (p % 60) + " phút" : p + " phút"; };
function ttDonVi(h) {
  if (h.dv.laLinh && vung && vung.ttLinh) { const t = vung.ttLinh(h.dv); if (h.dv.cuaMinh === false || h.dv.laBan && !h.dv.cuaMinh) t.dong = [t.dong, "của " + h.dv.chu].filter(Boolean).join(" · "); return t; } // TC_D12C3
  const dv = h.dv, laTl = h.vaiTro === "thu_linh", xay = dv.trangThai === "xay" && dv.xay;
  const sua = xay && dv.xay.xong && dv.xay.sua; // TC_D06C7e: nông dân đang sửa công trình bị đánh
  const tt = { anh: laTl ? "👑" : "🧑‍🌾", ten: dv.ten, muc: sua ? sua.tienDo || 0 : xay ? dv.xay.tienDo : null };
  const nghi = laTl && !dv.laBan && quaiBd ? quaiBd.conNghi() : 0;
  tt.phu = nghi > 0 ? "⛺ Đang nghỉ ở Lều · còn " + quaiBd.dongHo(nghi)
    : dv.trangThai === "danh" ? "⚔️ Đang đánh quái" // TC_D06C2b
    : sua ? "🔧 Đang sửa " + tenCt(dv.xay) + " · " + pt(sua.tienDo)
    : xay ? "🔨 Đang xây " + tenCt(dv.xay) + " · " + pt(dv.xay.tienDo)
      : dv.ranh ? "💤 Đang rảnh" : dv.trangThai === "lam" && dv.viec ? LAM[dv.viec.loai] || "Đang làm" : TRANG_DV[dv.trangThai] || "";
  // TC_D06D6 (người dùng 26/11/2026): ô đang xem gọn. Nông dân chỉ ❤️ máu (bỏ chữ "Nông dân", bỏ "mang x/y");
  // Thủ lĩnh (thay "Thủ lĩnh · <tộc>"): dòng 1 ❤️ máu (+ việc đáng chú ý: nghỉ, đánh, xây), dòng 2 ⚔️ công 🛡️ thủ 💨 nhanh nhẹn
  // ✨ pháp lực. Bỏ "Đứng chờ / Đang đi" (nhìn bản đồ đã thấy) cho vừa khổ 360.
  const phan = [];
  if (laTl) {
    const c = !dv.laBan && quaiBd && quaiBd.chiSoTl ? quaiBd.chiSoTl() : null;
    if (c) {
      phan.push("❤️ " + c.hp + "/" + c.toiDa);
      if (nghi > 0) phan.push("⛺ còn " + quaiBd.dongHo(nghi));
      else if (dv.trangThai === "danh") phan.push("⚔️ Đang đánh");
      else if (xay) phan.push("🔨 " + pt(dv.xay.tienDo));
      tt.phu = "⚔️ " + c.cong + " 🛡️ " + c.thu + " 💨 " + c.nhanh + " ✨ " + c.phap;
    } else if (!dv.laBan) phan.push(TEN_CL[lang.chungLoai]); // trang thử không có quái bản đồ
  } else {
    const mau = !dv.laBan && quaiBd && quaiBd.mauDan ? quaiBd.mauDan(dv) : null; // TC_D06C2b: máu nông dân (không tự hồi)
    if (mau) phan.push("❤️ " + mau.hp + "/" + mau.toiDa);
  }
  if (dv.laBan) phan.push("của " + dv.chu);
  tt.dong = phan.join(" · ");
  return tt;
}
function ttCongTrinh(ct) {
  if (!lang.congTrinh.includes(ct)) return null; // đã mất (phá hủy, ruộng thành cỏ)
  const cuaMinh = ct.cuaMinh !== false, nguoi = lang.donVi.filter(d => d.xay === ct).length;
  const tt = { anh: bieuTuongCt[ct.loai] || "🏗️", ten: tenCt(ct), nut: [] };
  if (ct.phaHuyLuc != null) {
    const con = Math.max(0, Math.ceil(((vung ? vung.PHA_HUY_GIAY : 30) * 1000 - (lang.bayGio() - ct.phaHuyLuc)) / 1000));
    tt.dong = con ? "Đang hư hỏng · biến mất sau " + con + " giây" : "Đã biến mất";
  } else if (!ct.xong) { tt.dong = "🔨 Đang xây · " + pt(ct.tienDo) + (nguoi ? " · 🧑‍🌾 " + nguoi : ""); tt.muc = ct.tienDo || 0; }
  else tt.dong = "Đã hoàn thành";
  tt.phu = !cuaMinh ? "Của " + (ct.chu || "bạn") : vung ? vung.thongTinCt(ct) : null;
  // TC_D12C5e2: dòng chính + thanh tiến độ nâng cấp Cố vấn tại Lều trại ở Thung Lũng
  if (!TD && cuaMinh && ct.loai === "leu" && ct.xong && ct.phaHuyLuc == null && vung && vung.coVan && vung.coVan.ttLeu) {
    const cvTt = vung.coVan.ttLeu();
    if (cvTt) { tt.dong = cvTt.dong; if (cvTt.muc != null) tt.muc = cvTt.muc; }
  }
  // TC_D06D8: đang sụp (phá hủy) thì giữ dòng đếm ngược, không hiện máu / câu / nút cập nhật, mua câu
  const ttTru = truBd && ct.phaHuyLuc == null ? truBd.thongTin(ct) : null; // TC_D06C2g: máu, tầm, câu của trụ; đống gạch
  if (ttTru) { if (ttTru.dong) tt.dong = ttTru.dong; if (ttTru.phu) tt.phu = ttTru.phu; if (ttTru.muc != null) tt.muc = ttTru.muc; tt.nut.push(...ttTru.nut); if (ct.hongLuc != null) return tt; } // TC_D06C7e: muc = tiến độ sửa
  // TC_D06C2d: nút Phá hủy bật lại (máy chủ ghi nhận). TC_D06C7c: Lều trại của mình cũng phá được (dời làng), lời hỏi riêng
  const laLeu = ct.loai === "leu";
  if (vung && vung.duocPhaHuy(ct)) tt.nut.push({ id: "d3PhaHuy", lop: "d3NutPhaHuy", chu: laLeu ? "💥<span class=\"d3Chu\"> Phá Lều</span>" : "✖<span class=\"d3Chu\"> Phá hủy</span>", nhan: laLeu ? "Phá Lều trại để dời làng" : "Phá hủy " + tenCt(ct), bam: () => {
    if (!confirm(laLeu ? "Phá Lều trại để dời làng? Lều sụp dần rồi biến mất sau " + vung.PHA_HUY_GIAY + " giây.\n\nChưa có Lều thì: không sinh được nông dân, nông dân không cất đồ vào Lều, nhà gần Lều mất vòng bảo hộ khi con vắng.\nKho, nông dân, nhà cũ vẫn giữ nguyên. Lều mới dựng MIỄN PHÍ: cho Thủ lĩnh 👑 tới chỗ con thích rồi bấm 🏕️ Dựng lều."
      : "Phá hủy " + tenCt(ct) + "? Công trình sụp dần rồi biến mất sau " + vung.PHA_HUY_GIAY + " giây, không hoàn lại tài nguyên." + (ct.hangSinh && ct.hangSinh.ds && ct.hangSinh.ds.length ? "\nLính đang chờ sinh được hoàn tài nguyên." : ""))) return;
    vung.phaHuy(ct).then(ok => { if (ok) baoGoiY(laLeu ? "💥 Lều trại đang sụp. Cho Thủ lĩnh 👑 đi tới chỗ con thích rồi bấm 🏕️ Dựng lều để dời làng (miễn phí)." : "💥 " + tenCt(ct) + " đang sụp dần."); });
  } });
  return vung && vung.nhaSinh ? vung.nhaSinh(ct, tt) : tt; // TC_D12C3: bảng nhà sinh lính
}
function ttNguon(n) {
  if (!lang.dangSong(n) && n.trangThai !== "mam") return null; // cạn rồi
  const t = CH.taiNguyen[n.taiNguyen] || {}, nguoi = lang.donVi.filter(d => d.viec === n).length;
  const tt = { anh: BT_NGUON[n.loai] || "🌿", ten: (CH.nguon[n.loai] || {}).ten || n.loai };
  if (n.trangThai === "mam") { tt.dong = "🌱 Mầm cây · lớn sau " + thoiGian(n.lucLon - lang.bayGio()); return tt; }
  tt.dong = "Còn " + n.con + "/" + n.toiDa + " " + (t.bieuTuong || "");
  tt.muc = n.con / Math.max(1, n.toiDa);
  tt.phu = nguoi ? "🧑‍🌾 " + nguoi + " người đang làm" : "Chưa ai làm";
  return tt;
}
// Không xem gì: người đang chọn; không chọn ai: cả làng
function ttMacDinh() {
  const c = dk.dangChon();
  if (c) return ttDonVi(c);
  const nd = lang.donVi.filter(d => d.vaiTro === "nong_dan" && !d.laBan).length;
  return { anh: "🏰", ten: $("d3TenVuong").textContent, dong: "🧑‍🌾 " + nd + " nông dân" };
}
thanh = taoThanhDuoi($, ttMacDinh);
// TC_D06D6c: thanh dưới đang gọn (điện thoại) mà bé chạm thứ có thông số / chọn người -> mở tạm; bỏ chọn, không xem gì -> gọn lại
const thuGon = taoThuGon();
{
  const xem0 = thanh.xem, xemTruoc0 = thanh.xemTruoc;
  thanh.xem = fn => { xem0(fn); if (fn || dk.dangChon()) thuGon.moTam(); else thuGon.dongTam(); };
  thanh.xemTruoc = fn => { xemTruoc0(fn); if (fn) thuGon.moTam(); };
}
uiDk.chonCongTrinh = ct => thanh.xem(ct ? () => ttCongTrinh(ct) : null);
uiDk.xemCt = ct => thanh.xem(() => ttCongTrinh(ct));
uiDk.boXem = () => { if (vung) vung.dongXem(); }; // TC_D06D8: bỏ vật đang xem -> đóng nút Sinh nông dân / Trồng lại
uiDk.xemXay = fn => thanh.xemTruoc(fn); uiDk.dangXemXay = () => thanh.dangXemTruoc(); // TC_D06D6: menu 🔨 Xây chạm 1 lần -> ô trái xem trước công trình (dt3d_vung.js), giữ nút menu
uiDk.xemNguon = n => { thanh.xem(() => ttNguon(n)); denChon.dat({ x: n.x, z: n.z, r: n.loai === "bui_trai_cay" ? 0.7 : 0.9 }); }; // TC_D06C2e: vòng sáng dưới cây / mỏ
if (vung) {
  const loiBanCu = uiDk.loiBan; // chạm người của bạn: xem thông số (không ra lệnh được)
  uiDk.loiBan = h => { thanh.xem(() => ttDonVi(h)); return loiBanCu ? loiBanCu(h) : null; };
}
if ($("d3TenVuong")) $("d3TenVuong").textContent = TD
  ? (be.tenVuongQuoc || banDo.ten || "⚔️ Thách đấu")
  : (be.tenVuongQuoc ? "Vương quốc " + be.tenVuongQuoc : VUNG ? banDo.ten + " · Cổng " + vung.vao.cong.so : "Thung lũng khởi đầu");

// ---------------- Thanh tài nguyên ----------------
const O_KHO = { go: "d3Go", da: "d3Da", vang: "d3Vang", luong_thuc: "d3Lt", sat: "d3Sat" }; // TC_D06C4: Sắt (quái rơi) hiện khi bé có
// TC_D06D4 (người dùng 25/11/2026: "nếu còn dạng 3 số xxx thì để, nhưng nếu lên 4 số, như 3674 => viết 3,7K, lên triệu thì x,xM"):
// mọi khổ màn hình. Dưới 1.000 giữ nguyên; 3674 -> "3,7K", 12345 -> "12,3K", 250000 -> "250K", 2500000 -> "2,5M"; ",0" bỏ (3000 -> "3K").
// Số đủ nằm ở title của ô (rê chuột trên máy tính).
function soGon(n) {
  if (n < 1000) return String(n);
  const [d, c] = n < 999950 ? [1e3, "K"] : [1e6, "M"];
  const v = n / d;
  return (v < 100 ? (Math.round(v * 10) / 10).toFixed(1) : String(Math.round(v))).replace(".", ",").replace(/,0$/, "") + c;
}
function capNhatKho() {
  for (const k in O_KHO) {
    const el = $(O_KHO[k]); if (!el) continue;
    const n = lang.kho[k] || 0, chu = soGon(n), o = el.parentNode;
    if (el.textContent !== chu) el.textContent = chu;
    if (o) { if (!o.dataset.ten) o.dataset.ten = o.title || ""; o.dataset.so = n; o.title = o.dataset.ten + ": " + n.toLocaleString("vi-VN"); }
  }
  const oSat = $("d3SatO"); if (oSat) oSat.hidden = !((lang.kho.sat || 0) > 0);
}
lang.nghe(su => { if (su.loai === "cat") capNhatKho(); });

// ---------------- Nút ----------------
// TC_D06D3: nút ⚙️ Cài đặt (nhạc nền, âm thanh trận đấu, chất lượng game) thay nút "✨ Đồ họa" cũ ở thanh dưới
// TC_D06D7: điện thoại tự vào toàn màn hình ở cú chạm đầu (⛶ Bật / Tắt trong Cài đặt)
const tmh = $("d3CaiDat") ? taoToanManHinh() : null;
const caiDat = $("d3CaiDat") ? taoCaiDat({ nut: $("d3CaiDat"), am: amChon, doHoa, luuDoHoa, tmh,
  ghiCong: () => (linhThat ? linhThat.so.ghiCong : null), // TC_D12C2: ℹ️ Nguồn hình (CC BY)
  // TC_D12C4e2: bảng chọn màu phe quân & công trình trong ⚙️ Cài đặt (khóa màu người khác đã chọn)
  mauPhe: !TD && vung && vung.mauPhe && window.KC_DT_MAU_PHE ? {
    bang: () => KC_DT_MAU_PHE.bangTrangThai(cauHinh, be.ten || "khach", mauDaChon),
    tai: () => vung.mauPhe.tai(),
    chon: so => vung.mauPhe.chon(so)
  } : null,
  nutThem: TD ? (tuyChon.nutCaiDat || null) : null,
  // TC_D12C4a (người dùng 02/12/2026): bật / tắt 2 thanh ❤️ máu + 🤝 trung thành trên đầu lính đang chọn; TC_D12C5e: + congTacCaiDat
  congTac: (() => {
    const ds = [];
    if (chonQuan) ds.push({ ma: "thanh_linh", bieuTuong: "🪖", ten: "Thanh trên đầu lính", phu: "Máu ❤️ và trung thành 🤝 của lính đang chọn",
      bat: () => chonQuan.thanhBat(), datBat: b => chonQuan.datThanh(b) });
    if (!TD && vung && vung.coVan) ds.push({ ma: "co_van_tl", bieuTuong: "🧠", ten: "Cố vấn phòng thủ khi vắng mặt",
      phu: "Tự điều quân & tung phép hỗ trợ ngoài vòng bảo hộ khi offline",
      bat: () => vung.coVan.bat(), datBat: b => vung.coVan.datBat(b) }); // TC_D12C5e2
    if (TD && tuyChon && Array.isArray(tuyChon.congTacCaiDat)) ds.push(...tuyChon.congTacCaiDat);
    return ds.length ? ds : null;
  })() }) : null;
if (GAME || TD) {
  for (const id of ["d3DoiHinh", "d3ThuTran", "d3Tua", "d3ThemNd", "d3LamLai"]) if ($(id)) $(id).hidden = true; // nút thử: chỉ trang thử
} else if (VUNG) {
  $("d3Tua").hidden = $("d3ThemNd").hidden = true;
  $("d3LamLai").hidden = false;
  $("d3LamLai").addEventListener("click", async () => {
    if (!confirm("Xoá lều, nông dân, chỗ đã khám phá và vào lại làng từ đầu?")) return;
    await vung.mayChu.xoaHet(); location.reload();
  });
} else $("d3VeLang").addEventListener("click", () => cam.nhinVe(banDo.leu.x, banDo.leu.z + 2));
const VIEC_LAN_LUOT = ["cay", "cay", "mo_da", "mo_vang", "bai_ca", "bui_trai_cay"];
if (!(GAME || TD) && $("d3ThemNd")) $("d3ThemNd").addEventListener("click", () => {
  if (soNongDan >= 40) { baoGoiY("Chỉ thử được tối đa 40 nông dân."); return; }
  const dv = themNongDan(banDo.leu.x + 1, banDo.leu.z + 2);
  const n = lang.nguonGanNhat(VIEC_LAN_LUOT[soNongDan % VIEC_LAN_LUOT.length], dv.x, dv.z, 60);
  if (n) lang.giaoViec(dv, n);
});
if (!(GAME || TD) && $("d3Tua")) $("d3Tua").addEventListener("click", () => {
  lang.tuaNhanh(3 * LANG.GIO_MS);
  taiNguyen.veLaiMam();
  const g = Math.round(lang.lechGio / LANG.GIO_MS), ng = CH.nguon;
  baoGoiY("⏩ Đã tua 3 giờ. Cây: " + ng.cay.mocLaiGio + " giờ · cá: " + ng.bai_ca.mocLaiGio + " giờ · trái cây: " + ng.bui_trai_cay.mocLaiGio + " giờ · mỏ: " + ng.mo_da.mocLaiGio + " giờ.");
});
if (!(GAME || TD) && $("d3DoiHinh")) $("d3DoiHinh").addEventListener("click", () => {
  // Thử ngoại hình: đổi lần lượt chủng loại / giới / màu (chỉ trong trang thử, không lưu)
  const h = { ...hoSoTl }, thuTu = ["nhan", "quy", "tien"], k = (thuTu.indexOf(h.chungLoai) + 1) % 3;
  h.chungLoai = thuTu[k]; if (k === 0) h.gioi = h.gioi === "nam" ? "nu" : "nam";
  h.mauAo = (h.mauAo + 1) % NV.BANG.ao.length; h.mauToc = (h.mauToc + 2) % NV.BANG.toc.length; h.mauDa = (h.mauDa + 1) % NV.BANG.da.length;
  hoSoTl = NV.chuanHoa(h);
  const dangChonTl = dk.dangChon() === hTl, huong = hTl.huong;
  boNv.xoa(hTl); hTl = boNv.tao(dvTl, "thu_linh", hoSoTl, tuongBd ? tuongBd.cua(hoSoTuong(hoSoTl, be.thoiKy), true) : undefined); hTl.huong = huong; // TC_D05C0b2
  if (dangChonTl) dk.chon(hTl);
  lang.datChungLoai(hoSoTl.chungLoai);
  baoGoiY("Đang xem " + TEN_CL[hoSoTl.chungLoai] + ", " + (hoSoTl.gioi === "nu" ? "bé gái" : "bé trai") + ". " +
    (VUNG ? (hoSoTl.chungLoai === "tien" ? "Tiên tộc nhìn xa hơn 1 ô." : "Thủ lĩnh nhìn xa " + BD.tamNhin(cauHinh.banDo, "thu_linh", hoSoTl.chungLoai) + " ô.")
      : "Nông dân " + TEN_CL[hoSoTl.chungLoai] + " mang mỗi chuyến " + lang.sucMang() + "."));
});
// Động tác chia 2 gói theo bối cảnh: gói BẢN ĐỒ 8 động tác đi kèm nhân vật; gói TRẬN ĐẤU
// (33 động tác) chỉ tải khi vào trận. Không có động tác "chết" (phi bạo lực).
const TEN_DONG_TAC = { "1H_Melee_Attack_Slice_Diagonal": "Chém chéo", "Spellcast_Shoot": "Phóng phép", "Block_Hit": "Đỡ đòn",
  "Dodge_Right": "Né sang phải", "2H_Melee_Attack_Spin": "Xoay vòng", "Hit_A": "Trúng đòn", "1H_Ranged_Shoot": "Bắn", "Cheer": "Reo mừng chiến thắng" };
let goiTran = null;
// TC_D05C0b2: Thủ lĩnh là tướng thật -> diễn lần lượt động tác trận của tướng (dt3d_tuong.js), không dùng gói KayKit
const TEN_KIEU_TUONG = { chem: "Chém", chemLon: "Chí mạng", phep: "Phóng phép", thu: "Thế thủ", do: "Đỡ đòn", ne: "Né", trung: "Trúng đòn", mung: "Reo mừng chiến thắng" };
if (!(GAME || TD) && $("d3ThuTran")) $("d3ThuTran").addEventListener("click", async () => {
  if (hTl.dien) return;
  if (hTl.tuong) {
    const ds = Object.keys(TEN_KIEU_TUONG); let i = 0;
    dvTl.duong.length = 0; hTl.dien = { tuong: true }; // capNhatTuong bỏ qua kiểu theo việc trong lúc diễn
    const tiep = () => {
      if (i >= ds.length) { hTl.dien = null; hTl.kieu = null; baoGoiY("Tướng có " + ds.length + " động tác trận; trận đấu thật chọn theo đúng / sai của câu trả lời."); return; }
      const k = ds[i++]; baoGoiY("⚔️ " + TEN_KIEU_TUONG[k]);
      hTl.tuong.dien(k, () => setTimeout(tiep, 250));
      if (k === "thu") setTimeout(tiep, 1200); // thế thủ lặp mãi: tự sang động tác sau
    };
    tiep();
    return;
  }
  baoGoiY("Đang tải động tác trận…");
  try { goiTran = goiTran || (await taiGlb(duongDan("../mo_hinh/dong_tac_tran.glb"))).animations; } catch (e) { baoGoiY("Chưa tải được động tác trận."); return; }
  boNv.themDongTac(goiTran);
  dvTl.duong.length = 0;
  boNv.dien(hTl, Object.keys(TEN_DONG_TAC), ten => baoGoiY("⚔️ " + (TEN_DONG_TAC[ten] || ten)),
    () => baoGoiY("Gói động tác trận có " + Object.keys(hTl.dt).length + " động tác; trận đấu thật sẽ chọn theo đúng / sai của câu trả lời."));
});

// ---------------- Đo + móc cho kịch bản thử ----------------
const fpsEl = $("d3Fps");
let chamLien = 0;
const gocNguon = () => (lang.leu ? { x: lang.leu.x, z: lang.leu.z } : { x: dvTl.x, z: dvTl.z });
window.__dt3d = { cauHinh, fps: 0, lenhVe: 0, tamGiac: 0, taiMs: 0, soByte, doHoa, soNongDan: () => soNongDan, kho: lang.kho, chon: () => dk.dangChon() && dk.dangChon().dv.ten,
  chamDiem: (x, z) => cam.chieu(x, diaHinh.doCaoDi(x, z) + 0.5, z),
  quan: () => chonQuan && chonQuan.moc, // TC_D12C4a: nhóm, chọn nhiều, lính đang chọn (kịch bản thử)
  diemDat: (x, z) => cam.chieu(x, diaHinh.doCaoDi(x, z), z), // TC_D12C4a: điểm màn hình của chỗ trên đất (chạm đất / kéo khung)
  camDich: () => ({ x: +cam.dich.x.toFixed(3), z: +cam.dich.z.toFixed(3) }), // TC_D12C4a: kéo khung không được trôi bản đồ
  tiengChon: () => amChon && { goi: amChon.thongKe().daGoi, noi: amChon.daNoi() }, // TC_D06D2
  caiDat: () => caiDat && { mo: caiDat.dangMo(), tieng: amChon && { bat: amChon.dangBat(), to: amChon.toTieng(), nhac: amChon.nhacBat(), toNhac: amChon.toNhac() }, doHoa }, // TC_D06D3
  toanManHinh: () => tmh && { hoTro: tmh.hoTro, bat: tmh.batChon(), dang: tmh.dangToan() }, // TC_D06D7
  coNongDan: () => boNv.dsHinh.filter(h => h.vaiTro === "nong_dan" && h.goc).map(h => +h.goc.scale.x.toFixed(4)), // TC_D06D9: cỡ hình nông dân (kịch bản thử)
  denChieu: () => { const o = denChon.dangChieu(); return o ? (o.isObject3D ? "vat" : "diem") : null; },
  chamNguon: (x, z, y) => cam.chieu(x, diaHinh.doCao(x, z) + (y || 0.5), z),
  tenThuLinh: () => dvTl.ten,
  viTri: ten => { const d = lang.donVi.find(v => v.ten === ten); return d && { x: d.x, z: d.z, viec: d === dvTl && hTl.dien ? "dien" : d.trangThai, mang: d.mang.so, loai: d.mang.loai, ranh: d.ranh, nguon: d.viec && d.viec.loai }; },
  nguonGan: loai => { const g = gocNguon(), n = lang.nguonGanNhat(loai, g.x, g.z, 99); return n && { x: n.x, z: n.z, id: n.id, con: n.con }; },
  demNguon: (loai, trangThai) => lang.nguon.filter(n => n.loai === loai && (!trangThai || n.trangThai === trangThai)).length,
  lechGio: () => lang.lechGio / LANG.GIO_MS,
  nhinVe: (x, z) => cam.nhinVe(x, z),
  zoom: z => cam.datZoom(z),
  lang, // kịch bản thử đọc / chỉnh trạng thái lõi (vd làm cạn nhanh một cây)
  boNv, // TC_D12C2: kịch bản thử đếm lính người thật / chibi
  chonDv: id => { const h = boNv.dsHinh.find(k => k.dv.idMayChu === id || k.dv === dvTl && id === 'tl'); dk.chon(h || null); return !!h; }, // TC_D06C2d: thử chọn người
  vung: vung && vung.moc, // thung lũng thật
  quai: quaiBd && quaiBd.moc, // TC_D06A: quái trên bản đồ
  get quanDq() { return quanDq && quanDq.moc; }, // TC_D12C4d1
  tru: truBd && truBd.moc, // TC_D06C2g: trụ phòng thủ
  nongDan: nongDanBd && nongDanBd.moc, // TC_D06C5: nút nông dân rảnh + báo bị tấn công
  thuGon: thuGon.moc, // TC_D06D6c
  ttCt: id => { const ct = lang.congTrinh.find(c => c.id === id); return ct ? ttCongTrinh(ct) : null; }, // thông số thanh dưới của công trình
  xemCt: id => { const ct = lang.congTrinh.find(c => c.id === id); if (ct) uiDk.xemCt(ct); return !!ct; }, // TC_D06C7d: mở thanh dưới như bé chạm công trình
  mauTl: () => dvTl.mau,
  // TC_D05C0b2: Thủ lĩnh của bé trên bản đồ: mã tướng thật (null = KayKit), kiểu động tác, mức hoạt ảnh (0 đủ / 1 thưa / 2 dừng)
  tuongTl: () => ({ tuong: hTl.maTuong || null, cho: !!hTl.cho, kieu: hTl.kieu || null, muc: hTl.muc == null ? null : hTl.muc,
    soTuong: boNv.dsHinh.filter(h => h.tuong).length, nhe: NHE }),
  hinhTl: () => hTl, // bài thử đo sải chân (tc_d05c0b2_sai_chan_chrome.mjs)
  moCong: id => { const h = congTrinhVe.hinhCt(id); return h ? (h.mo || 0) : null; }, // TC_D06C7a: độ mở cánh cổng 0..1
  // TC_D12C4e + TC_D12C4e2: màu các lưới nhuộm phe (mái, vải lều, cờ) của một công trình; ảnh áo của một người; bảng màu phe
  mauPhe: () => ({ chon: { ...mauDaChon }, cuaToi: mauPheCua(null),
    bang: window.KC_DT_MAU_PHE ? KC_DT_MAU_PHE.bangTrangThai(cauHinh, be.ten || "khach", mauDaChon) : [] }),
  maiCt: id => { const h = congTrinhVe.hinhCt(id); if (!h || !h.nha) return null; const ds = []; h.nha.traverse(o => { if (o.isMesh && o.userData.phe) ds.push("#" + o.material.color.getHexString()); }); return ds; },
  aoNguoi: id => { const h = boNv.dsHinh.find(k => k.dv.idMayChu === id || k.dv.idBan === id); if (!h || !h.goc) return null; let m = null;
    h.goc.traverse(o => { if (!m && o.isMesh && o.material && o.material.map) m = o.material.map; });
    return { mauPhe: h.dv.mauPhe || null, tuong: !!h.tuong, map: m && m.uuid, canvas: !!(m && m.isCanvasTexture) }; },
  chay: id => (chayBd ? (id == null ? chayBd.so() : chayBd.muc(id)) : null) // TC_D06C7e: mức lửa đang vẽ (0 / 1 nhỏ / 2 to), không id: số công trình đang cháy
};
ctx.khiDo(so => {
  Object.assign(window.__dt3d, so);
  fpsEl.textContent = so.fps + " khung/giây";
  if (!NHE && so.fps < 24 && !dangTaiSan) { if (++chamLien === 4) baoGoiY("Máy hơi chậm. Bấm ⚙️ rồi chọn Chất lượng game: Nhẹ nhé."); } else chamLien = 0;
});

capNhatKho();
if (biHuy()) { huy(); return { huy }; }
const ndThem = VUNG ? 0 : Number(new URLSearchParams(location.search).get("nd")) || 0; // thử nhiều nông dân: ?nd=20
for (let i = 0; i < Math.min(ndThem, 39); i++) $("d3ThemNd").click();
if (vung) vung.veSuong.quet(); // áp sương mù cho mọi vật liệu trước khung đầu (khỏi dịch shader hai lần)
ctx.batDau(cam.camera);
window.__dt3d.taiMs = Math.round(performance.now() - t0);
if ($("d3Tai")) $("d3Tai").hidden = true;
if (vung) vung.batDau();
else baoGoiY("Chạm nông dân, rồi chạm cây hoặc mỏ để giao việc. Chạm đất để đi.");

let daHuy = false;
function huy() {
  if (daHuy) return;
  daHuy = true;
  clearTimeout(timerThongBao);
  clearTimeout(timerOn);
  clearTimeout(timerBongDen);
  clearTimeout(timerTaiSan);
  window.removeEventListener("message", onKhoHoi);
  if (quaiBd && quaiBd.huy) quaiBd.huy();
  if (chonQuan && chonQuan.huy) chonQuan.huy();
  if (nongDanBd && nongDanBd.huy) nongDanBd.huy();
  if (vung && vung.huy) vung.huy();
  if (thanh && thanh.huy) thanh.huy();
  if (thuGon && thuGon.huy) thuGon.huy();
  if (caiDat && caiDat.huy) caiDat.huy();
  if (ctx && ctx.huy) ctx.huy();
  if ($("d3ChuNoi")) $("d3ChuNoi").innerHTML = "";
}
return {
  huy,
  nhinVe: (x, z) => cam.nhinVe(x, z),
  capNhatKho,
  cam,
  lang,
  vung,
  quaiBd,
  quanDq,
  caiDat,
  dk,
  boNv,
  __dt3d: window.__dt3d
};
}

if (typeof document !== "undefined" && document.body && document.body.dataset.cheDo !== "thach_dau") {
  khoiDongTheGioi3D();
}
// 30/10/2026 - BƯỚC: TC_D06A; 30/10/2026 17:30 - TC_D06C1 (quái nhận mayChu + vung); 03/11/2026 23:3x - TC_D06C1 (tạm ẩn nút Phá hủy)
// 04/11/2026 - BƯỚC: TC_D06D (thanh điều khiển cuối màn hình: ô đang xem người / nhà / nguồn / quái, nút theo thứ đang xem)
// 04/11/2026 23:xx - BƯỚC: TC_D06C2b (nông dân đánh quái: boNv / boChon cho quái, máu nông dân ở thanh dưới)
// 05/11/2026 - BƯỚC: TC_D06C2d (nút Phá hủy bật lại qua máy chủ; ⚔️ Đánh ở thanh dưới sai nông dân)
// 05/11/2026 - BƯỚC: TC_D06C2g (trụ phòng thủ dt3d_tru.js: thanh dưới trụ, móc __dt3d.tru / ttCt / mauTl)
// 06/11/2026 - BƯỚC: TC_D06C4 (ô Sắt khi có; quái nhận capNhatKho + oKho cho đồ rơi)
// 06/11/2026 - BƯỚC: TC_D06C5 (nút 🧑‍🌾 tìm nông dân rảnh + nút ⚠️ nông dân bị tấn công: dt3d_nong_dan.js)
// 07/11/2026 23:5x - BƯỚC: TC_D06C7a (người của bạn mở cổng; móc __dt3d.moCong)
// 08/11/2026 16:xx - BƯỚC: TC_D06C7e (lửa cháy dt3d_chay.js; thanh dưới: nông dân / công trình đang sửa; móc __dt3d.chay)
// 08/11/2026 22:xx - BƯỚC: TC_D06C7c (nút 💥 Phá Lều ở thanh dưới Lều trại của mình, lời hỏi riêng: dời làng)
// 10/11/2026 - BƯỚC: TC_D18A (số cân bằng = mặc định + phần quản trị đã sửa, dt/dt_cau_hinh.js)
// 11/11/2026 - BƯỚC: KC_06B2 (cầu nối dt-kho-hoi cho trang trận)
// 12/11/2026 - BƯỚC: KC_06B2 (tải sẵn cảnh trận khi mở game: tướng của bé + động tác, lưu trong trình duyệt)
// 20/11/2026 - BƯỚC: TC_D34B (ôn bắt buộc sau trận: dt3d_on_sau_tran.js + khối câu hỏi chung kc/tt_tri_thuc/)
// 20/11/2026 - BƯỚC: KC_08D (tải sẵn dt_chon_cau_td.js + kc/chung/trinh_do.js cho trận theo trình độ máy chủ)
// 21/11/2026 - BƯỚC: TC_D05F (trang trận hỏi được cài đặt âm thanh cau_hinh_am_thanh qua "cauHinh"; tải sẵn file mặc định)
// 21/11/2026 - BƯỚC: KC_09A (tải sẵn chung/am_thanh.js cho trang trận)
// 25/11/2026 - BƯỚC: TC_D05C0a (sổ tướng: tải nền tướng của bé + MỌI tướng của sổ; trang trận xin được tuong / ky_nang / hieu_ung; be.thoiKy)
// 25/11/2026 - BƯỚC: TC_D06D4 (điện thoại viết số tài nguyên gọn từ 10.000: 12,3K / 2,5M)
// 01/12/2026 - BƯỚC: TC_D12C3 (bảng nhà sinh lính ở thanh dưới: vung.nhaSinh; ô xem lính: vung.ttLinh)
// 26/11/2026 - BƯỚC: TC_D06D6 (ô đang xem gọn: nông dân chỉ ❤️; Thủ lĩnh ❤️ + công / thủ / nhanh / pháp; móc xemXay cho menu Xây)
// 26/11/2026 - BƯỚC: TC_D06D6c (thu gọn thanh trên / dưới trên điện thoại: dt3d_thu_gon.js; chạm thứ có thông số thì thanh dưới mở tạm)
// 26/11/2026 - BƯỚC: TC_D06D8 (công trình đang sụp giữ dòng đếm ngược; nối uiDk.boXem)
// 26/11/2026 - BƯỚC: TC_D05C0b2 (Thủ lĩnh trên bản đồ là tướng thật: màn tải chờ sổ tướng + bộ động tác + tướng của bé;
//              dt3d_tuong_ban_do.js; tải nền theo thứ tự bé -> bạn cùng vùng -> còn lại; móc __dt3d.tuongTl / hinhTl)
// 27/11/2026 11:xx - BƯỚC: TC_D06D9 (cỡ nông dân = cauHinh.banDo.nongDan.co; móc __dt3d.coNongDan cho kịch bản thử)
// 01/12/2026 - BƯỚC: TC_D12C2 (lính người thật: linh.json + dong_tac_linh.glb không chặn màn tải, linhBan cho Thung Lũng, tải nền file lính, ℹ️ Nguồn hình, __dt3d.boNv)
// 02/12/2026 - BƯỚC: TC_D12C4a (dt3d_chon_quan.js: chọn quân + lệnh đội hình, uiDk.quan; móc __dt3d.quan / diemDat)
// 02/12/2026 - BƯỚC: TC_D12C4b (quanDs cho phần quái (chạm quái khi đang chọn lính = lệnh Đánh))
// 02/12/2026 - BƯỚC: TC_D12C4c (đưa sổ tướng + tướng của bé cho quái trên bản đồ (bộ phép, hư ảnh); móc thử __dt3d.cauHinh)
// 03/12/2026 - BƯỚC: TC_D12C4d1 (dựng phần quân đánh quân (dt3d_quan_danh_quan.js), __dt3d.quanDq)
// 03/12/2026 22:01 - BƯỚC: TC_D12C4e (màu phe nông dân + nhà, nối thanh() địch đỏ & mũi tên bay, móc maiCt / aoNguoi)
// 04/12/2026 21:46 - BƯỚC: TC_D12C4d3 (nối ⚠️ trận của lính cho nongDanBd / quaiBd / quanDq)
// 05/12/2026 09:12 - BƯỚC: TC_D12C4e2 (bảng màu phe trong ⚙️ Cài đặt, capNhatMauPhe đổi màu sống, __dt3d.mauPhe)
// 09/12/2026 08:40 - BƯỚC: TC_D12C5b3 (bọc khoiDongTheGioi3D cho Thách đấu dùng chung 100% engine Thung Lũng; giữ nguyên dt_thung_lung.html)
// 16/12/2026 21:25 - BƯỚC: TC_D12C5b4 (nối dvTl, hTl, laThachDau, chamBan(chonH) & chamCtBanTl vào taoQuanDanhQuan)
// 23/12/2026 11:16 - BƯỚC: TC_D12C5e (nối tuyChon.congTacCaiDat vào mảng congTac của taoCaiDat)
// 23/12/2026 17:35 - BƯỚC: TC_D12C5e (thêm biHuy() sau mỗi await; gọi thanh.huy(), thuGon.huy(), chonQuan.huy(), nongDanBd.huy() khi huỷ sân)
// 24/12/2026 21:37 - BƯỚC: TC_D18B (khóa truy cập dt_thung_lung.html khi game đang ẩn)
// 24/12/2026 21:55 - BƯỚC: KC_00D2-B3 (đọc phiên đăng nhập chung qua KC_PHIEN / localStorage)
// 29/12/2026 16:19 - BƯỚC: TC_D12C5e2 (nạp cau_hinh_tran_dau cho Thung Lũng, hiện Cố vấn ở thanh dưới Lều trại & thêm công tắc ⚙️ Cài đặt co_van_tl)
