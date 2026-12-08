// ================================================================
// FILE: dt/3d/dt3d_tran_tgt.js  (ES module)
// CHỨC NĂNG: SẢNH PHÒNG TRỰC TUYẾN, PHÒNG TẠO BẢN ĐỒ KIỂU AOE & TRÌNH VẼ 3D (TC_D12C5b, TC_D12C5d):
//            - Tách riêng hoàn toàn khỏi Thung Lũng Khởi Đầu (dt3d_vung.js / dt_thung_lung.html).
//            - Sảnh phòng trực tuyến (#tdSanhPhong): tạo phòng, vào bằng mã, danh sách phòng đang mở,
//              tự nối lại phòng / trận dở nếu tải lại trang.
//            - Phòng Tạo bản đồ: chọn Chủ đề thách đấu (môn học, KHÔNG chọn lớp), chế độ thắng,
//              cờ ⚖️ Công bằng (Q19: tối đa 8 bên), bảng 8 dòng Người chơi + Computer, ✅ Sẵn sàng / ▶ Bắt đầu.
//            - Sân 3D: chạy lõi mô phỏng tất định dt_tran_tgt.js + dt_may_choi.js đồng bộ nhiều máy
//              qua tickTre (dt_phong_td.js), chạy đuổi khi rớt mạng nối lại, bong bóng ❓ khi giao chiến (Q14).
// BƯỚC: TC_D12C5d - NGÀY: 08/12/2026 21:48
// ================================================================
import * as THREE from "three";
import { taoCanh, docDoHoa, luuDoHoa } from "./dt3d_canh.js";
import { taoCamera } from "./dt3d_camera.js";
import { taoVeSuong } from "./dt3d_suong_mu.js";
import { taoTuiTen, taoMuiTenBay } from "./dt3d_mui_ten.js";
import { taoPhepBanDo } from "./dt3d_phep.js";
import { taoBangTran } from "./dt3d_bang_tran.js";

const $ = id => document.getElementById(id);
const duongDan = p => new URL(p, import.meta.url).href;
const params = new URLSearchParams(location.search);
const LA_THU = params.has("thu");
const CO_MANG_PARAM = params.has("mang");

const BD = window.KC_DT_BAN_DO_TRAN;
const TRAN = window.KC_DT_TRAN_TGT;
const MAY = window.KC_DT_MAY_CHOI;
const PHEP = window.KC_DT_PHEP;
const HIEU_UNG = window.KC_DT_HIEU_UNG;
const MAU_PHE = window.KC_DT_MAU_PHE;
const LUOI = window.KC_DT_LUOI;
const PHONG_TD = window.KC_DT_PHONG_TD;

const MON_MAC_DINH = [
  { ma: "toan", ten: "Toán", bieuTuong: "➗" },
  { ma: "tieng_anh", ten: "Tiếng Anh", bieuTuong: "🔤" },
  { ma: "dia_ly", ten: "Địa lý", bieuTuong: "🌍" },
  { ma: "lich_su", ten: "Lịch sử", bieuTuong: "🏛️" },
  { ma: "khoa_hoc", ten: "Khoa học", bieuTuong: "🔬" },
  { ma: "vat_ly", ten: "Vật lý", bieuTuong: "⚡" },
  { ma: "hoa_hoc", ten: "Hóa học", bieuTuong: "🧪" },
  { ma: "sinh_hoc", ten: "Sinh học", bieuTuong: "🌱" },
  { ma: "tieng_viet", ten: "Tiếng Việt", bieuTuong: "📖" }
];

const TEN_TOC = { nhan: "Nhân tộc", quy: "Quỷ tộc", tien: "Tiên tộc" };
const TEN_CT = {
  leu: "Nhà chính", nha_o: "Nhà ở", ruong: "Ruộng", kho_go: "Kho gỗ",
  kho_da: "Kho đá", kho_vang: "Kho vàng", vua_luong_thuc: "Vựa lương", choi_mo: "Chòi mỏ",
  trai_bo_binh: "Trại bộ binh", bai_tap_ban: "Bãi tập bắn", chuong_ngua: "Chuồng ngựa",
  xuong_cong_thanh: "Xưởng công thành", tram_xa: "Trạm Xá", tru_ten: "Trụ tên",
  hoc_vien: "Học viện", den_tho: "Đền thờ"
};
const TEN_DV = {
  thu_linh: "Thủ lĩnh", nong_dan: "Nông dân", bo_binh: "Bộ binh",
  cung_binh: "Cung binh", ki_binh: "Kị binh", xe_pha_cua: "Xe phá cửa",
  xe_ban_da: "Xe bắn đá", thay_hoi_mau: "Thầy hồi máu"
};

// Bộ câu hỏi dự phòng dùng riêng cho chế độ ?thu=1 / máy chủ giả (cùng khuôn chuẩn, lọc đúng môn)
const KHO_GIA_MAU = {
  toan: [
    { noiDung: "24 + 18 = ?", dapAn: ["42", "32", "44", "52"], dung: 0 },
    { noiDung: "7 × 8 = ?", dapAn: ["54", "56", "48", "63"], dung: 1 },
    { noiDung: "120 : 6 = ?", dapAn: ["15", "25", "20", "30"], dung: 2 },
    { noiDung: "Hình vuông cạnh 5 cm có chu vi là?", dapAn: ["20 cm", "25 cm", "10 cm", "15 cm"], dung: 0 }
  ],
  tieng_anh: [
    { noiDung: "'Mountain' nghĩa là gì?", dapAn: ["Dòng sông", "Ngọn núi", "Khu rừng", "Biển cả"], dung: 1 },
    { noiDung: "She ___ to school every day.", dapAn: ["go", "going", "goes", "went"], dung: 2 },
    { noiDung: "Từ nào chỉ con sư tử?", dapAn: ["Lion", "Tiger", "Wolf", "Bear"], dung: 0 },
    { noiDung: "'Brave' có nghĩa là?", dapAn: ["Nhút nhát", "Dũng cảm", "Lười biếng", "Vui vẻ"], dung: 1 }
  ],
  dia_ly: [
    { noiDung: "Đại dương nào có diện tích lớn nhất Trái Đất?", dapAn: ["Đại Tây Dương", "Ấn Độ Dương", "Thái Bình Dương", "Bắc Băng Dương"], dung: 2 },
    { noiDung: "Dãy núi nào cao nhất thế giới?", dapAn: ["Hi-ma-lay-a", "An-pơ", "An-đét", "Trường Sơn"], dung: 0 },
    { noiDung: "Sông nào dài nhất chảy qua phần lớn nước Ai Cập?", dapAn: ["A-ma-dôn", "Sông Nin", "Mê Kông", "Hoàng Hà"], dung: 1 },
    { noiDung: "Châu lục nào nằm hoàn toàn ở bán cầu Nam và quanh Nam Cực?", dapAn: ["Châu Âu", "Châu Á", "Châu Nam Cực", "Châu Phi"], dung: 2 }
  ],
  lich_su: [
    { noiDung: "Chiến thắng Bạch Đằng năm 938 gắn với vị anh hùng nào?", dapAn: ["Ngô Quyền", "Lý Thường Kiệt", "Trần Hưng Đạo", "Quang Trung"], dung: 0 },
    { noiDung: "Kinh thành Thăng Long được vua Lý Thái Tổ dời đô về năm nào?", dapAn: ["968", "1010", "1075", "1288"], dung: 1 },
    { noiDung: "Khởi nghĩa Hai Bà Trưng bùng nổ vào năm nào?", dapAn: ["40", "248", "542", "938"], dung: 0 },
    { noiDung: "Chiến dịch Điện Biên Phủ giành thắng lợi năm nào?", dapAn: ["1945", "1954", "1968", "1975"], dung: 1 }
  ],
  khoa_hoc: [
    { noiDung: "Quá trình cây xanh tạo ra chất hữu cơ nhờ ánh sáng gọi là gì?", dapAn: ["Hô hấp", "Quang hợp", "Bay hơi", "Ngưng tụ"], dung: 1 },
    { noiDung: "Thành phần khí chiếm tỉ lệ lớn nhất trong không khí là?", dapAn: ["Ô-xi", "Ni-tơ", "Các-bon đi-ô-xít", "Hơi nước"], dung: 1 },
    { noiDung: "Nước tinh khiết sôi ở áp suất chuẩn tại nhiệt độ nào?", dapAn: ["0 °C", "50 °C", "100 °C", "120 °C"], dung: 2 }
  ],
  vat_ly: [
    { noiDung: "Đơn vị đo lực trong hệ SI là gì?", dapAn: ["Jun (J)", "Niu-tơn (N)", "Oát (W)", "Ki-lô-gam (kg)"], dung: 1 },
    { noiDung: "Âm thanh KHÔNG truyền được trong môi trường nào?", dapAn: ["Chất rắn", "Chất lỏng", "Không khí", "Chân không"], dung: 3 }
  ],
  hoa_hoc: [
    { noiDung: "Kí hiệu hóa học của nguyên tố Ô-xi là gì?", dapAn: ["O", "H", "C", "N"], dung: 0 },
    { noiDung: "Công thức hóa học của nước là?", dapAn: ["CO2", "H2O", "NaCl", "O2"], dung: 1 }
  ],
  sinh_hoc: [
    { noiDung: "Bào quan nào là trung tâm điều khiển hoạt động sống của tế bào nhân thực?", dapAn: ["Nhân tế bào", "Không bào", "Thành tế bào", "Lục lạp"], dung: 0 },
    { noiDung: "Hệ cơ quan nào đảm nhiệm việc vận chuyển máu đi khắp cơ thể?", dapAn: ["Hệ tiêu hóa", "Hệ hô hấp", "Hệ tuần hoàn", "Hệ thần kinh"], dung: 2 }
  ],
  tieng_viet: [
    { noiDung: "Từ nào sau đây là từ láy?", dapAn: ["Nhà cửa", "Long lanh", "Sách vở", "Bàn ghế"], dung: 1 },
    { noiDung: "Dấu câu nào dùng để kết thúc một câu hỏi?", dapAn: ["Dấu chấm", "Dấu phẩy", "Dấu chấm hỏi", "Dấu chấm than"], dung: 2 }
  ]
};

function docTaiKhoan() {
  const tenThuParam = LA_THU ? String(params.get("ten") || "").trim() : "";
  if (tenThuParam) {
    return {
      ten: tenThuParam,
      maPhien: "",
      tenThuLinh: tenThuParam === "thu-admin" ? "Admin" : (tenThuParam === "thu" ? "Thủ lĩnh Thu" : tenThuParam),
      chungLoai: tenThuParam === "thu-admin" ? "quy" : "nhan",
      gioi: "nam",
      lop: 3,
      thoiKy: "do_da",
      laGia: true
    };
  }
  let phien = null;
  try { phien = JSON.parse(sessionStorage.getItem("coVuaTaiKhoanDangNhap") || "null"); } catch (e) { phien = null; }
  const gia = LA_THU || (function () { try { return sessionStorage.getItem("kc_dt_may_chu_gia") === "1"; } catch (e) { return false; } })();
  if (phien && phien.tenDangNhap) {
    const td = window.KC_DT_TIEN_DO ? window.KC_DT_TIEN_DO.doc(phien.tenDangNhap) : null;
    if (td) {
      return {
        ten: phien.tenDangNhap,
        maPhien: phien.maPhien || "",
        tenThuLinh: td.tenThuLinh || phien.tenDangNhap,
        chungLoai: td.chungLoai || "nhan",
        gioi: td.gioi || "nam",
        lop: td.lop || 3,
        thoiKy: td.thoiKy || "do_da",
        laGia: gia
      };
    }
    if (gia) {
      return { ten: phien.tenDangNhap, maPhien: phien.maPhien || "", tenThuLinh: "Thủ lĩnh", chungLoai: "nhan", gioi: "nam", lop: 3, thoiKy: "do_da", laGia: true };
    }
  }
  if (gia) {
    return { ten: "khach", maPhien: "", tenThuLinh: "Gióng", chungLoai: "nhan", gioi: "nam", lop: 3, thoiKy: "do_da", laGia: true };
  }
  return null;
}

const be = docTaiKhoan();
if (!be) {
  location.replace("dautruongtrithuc.html");
  await new Promise(() => {});
}

const napJson = ten => {
  const url = duongDan("../du_lieu/" + ten + ".json");
  if (window.KC_DT_CAU_HINH) return window.KC_DT_CAU_HINH.tai(ten, url).catch(() => null);
  return fetch(url, { cache: "no-cache" }).then(r => r.json()).catch(() => null);
};

const [cauHinhRaw, chTranDauRaw, soTuong, dsMonTuSb] = await Promise.all([
  napJson("cau_hinh"),
  napJson("cau_hinh_tran_dau"),
  window.KC_DT_TUONG ? window.KC_DT_TUONG.tai({ napTep: napJson }) : Promise.resolve(null),
  (!be.laGia && window.kcGoiRpc && be.maPhien)
    ? Promise.resolve(window.kcGoiRpc("kc_dt_td_mon", { p_ten: be.ten, p_ma_phien: be.maPhien })).catch(() => null)
    : Promise.resolve(null)
]);

const cauHinh = cauHinhRaw || {};
const chTranDau = chTranDauRaw || {};
const dsMonCo = (dsMonTuSb && dsMonTuSb.thanhCong && Array.isArray(dsMonTuSb.ds) && dsMonTuSb.ds.length)
  ? dsMonTuSb.ds
  : MON_MAC_DINH;

// ================================================================
// PHẦN 1: SẢNH PHÒNG TRỰC TUYẾN & PHÒNG TẠO BẢN ĐỒ KIỂU AOE
// ================================================================
const ketNoiPhong = PHONG_TD
  ? PHONG_TD.taoKetNoi({ be, laGia: be.laGia, dungKenhLocal: CO_MANG_PARAM })
  : { coMang: false };
const coMang = !!ketNoiPhong.coMang;
const chuanTen = t => String(t || "").trim().toLowerCase();

const LOI_PHONG_CHU = {
  dang_nhap: "Phiên đăng nhập hết hạn, con hãy đăng nhập lại nhé.",
  khong_tim_thay: "Không tìm thấy phòng hoặc phòng đã đóng.",
  da_bat_dau: "Trận trong phòng này đã bắt đầu rồi.",
  phong_day: "Phòng đã đủ 8 người chơi.",
  khong_trong_phong: "Con không còn ở trong phòng này.",
  khong_co_quyen: "Chỉ chủ phòng mới đổi được thiết lập này.",
  chua_san_sang: "Cần tất cả người chơi bấm ✅ Sẵn sàng trước khi bắt đầu.",
  thieu_doi: "Cần ít nhất 2 người chơi ở 2 đội khác nhau mới bắt đầu được.",
  co_may: "Cần bỏ hết ghế Computer mới bật được ⚖️ Công bằng."
};
const dichLoiPhong = (ma, md) => LOI_PHONG_CHU[ma] || md || "Không thực hiện được, thử lại nhé.";

const phong = {
  id: null,
  maPhong: "",
  chuPhong: chuanTen(be.ten),
  trangThai: "cho",
  mon: "tat_ca",
  cheDoThang: "vinh_quang",
  congBang: false,
  hatGiong: null,
  tickTre: 10,
  nhipMs: 100,
  laChuPhong: params.get("tham_gia") !== "1",
  daSanSang: false,
  dsGhe: [
    { kieu: "chu_phong", ten: chuanTen(be.ten), tenHienThi: be.tenThuLinh || be.ten, toc: be.chungLoai || "nhan", doi: "1", mauIdx: 0, sanSang: true, congBang: false },
    { kieu: "may", doKho: "vua", toc: be.chungLoai === "quy" ? "nhan" : "quy", doi: "2", mauIdx: 1 },
    { kieu: "trong", doKho: "vua", toc: "nhan", doi: "3", mauIdx: 2 },
    { kieu: "trong", doKho: "vua", toc: "quy", doi: "4", mauIdx: 3 },
    { kieu: "trong", doKho: "vua", toc: "tien", doi: "2", mauIdx: 4 },
    { kieu: "trong", doKho: "vua", toc: "nhan", doi: "3", mauIdx: 5 },
    { kieu: "trong", doKho: "vua", toc: "quy", doi: "4", mauIdx: 6 },
    { kieu: "trong", doKho: "vua", toc: "tien", doi: "2", mauIdx: 7 }
  ]
};

const bangMau = MAU_PHE ? MAU_PHE.bang(cauHinh) : ["#d93a3a", "#2f6fd6", "#2fa84f", "#e8b820", "#8a4fd0", "#ee7a1f", "#e0559a", "#1fb3b0"];

const bangMauPop = document.createElement("div");
bangMauPop.id = "tdBangMauPop";
bangMauPop.setAttribute("role", "dialog");
bangMauPop.setAttribute("aria-label", "Chọn màu sắc");
bangMauPop.hidden = true;
document.body.appendChild(bangMauPop);
let dangMoMauIdx = -1;
let sanhPollTimer = null;
let phongPollTimer = null;
let chuKyPhongCu = "";
let tranHien = null;

function dungTatCaPollPhong() {
  clearInterval(sanhPollTimer); sanhPollTimer = null;
  clearInterval(phongPollTimer); phongPollTimer = null;
}

function dongBangMau() {
  bangMauPop.hidden = true;
  dangMoMauIdx = -1;
}

function moBangMau(idxGhe, nutEl) {
  if (!bangMauPop.hidden && dangMoMauIdx === idxGhe) {
    dongBangMau();
    return;
  }
  dangMoMauIdx = idxGhe;
  bangMauPop.innerHTML = "";
  const mauDangChon = phong.dsGhe[idxGhe].mauIdx;
  bangMau.forEach((hex, i) => {
    const o = document.createElement("button");
    o.type = "button";
    o.className = "tdOMauChon" + (mauDangChon === i ? " dangChon" : "");
    o.dataset.mauIdx = String(i);
    o.style.background = hex;
    o.textContent = mauDangChon === i ? "✓" : "";
    o.setAttribute("aria-label", "Màu " + (i + 1));
    o.addEventListener("click", e => {
      e.stopPropagation();
      dongBangMau();
      doiMauGhe(idxGhe, i);
    });
    bangMauPop.appendChild(o);
  });

  bangMauPop.style.visibility = "hidden";
  bangMauPop.hidden = false;
  const b = nutEl.getBoundingClientRect();
  const pop = bangMauPop.getBoundingClientRect();
  const left = Math.max(8, Math.min(window.innerWidth - pop.width - 8, Math.round(b.right - pop.width)));
  let top = Math.round(b.bottom + 6);
  if (top + pop.height > window.innerHeight - 8) {
    top = Math.max(8, Math.round(b.top - pop.height - 6));
  }
  bangMauPop.style.left = left + "px";
  bangMauPop.style.top = top + "px";
  bangMauPop.style.visibility = "";
}

document.addEventListener("click", e => {
  if (bangMauPop.hidden) return;
  if (bangMauPop.contains(e.target)) return;
  if (e.target && typeof e.target.closest === "function" && e.target.closest(".tdNutMau")) return;
  dongBangMau();
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && !bangMauPop.hidden) dongBangMau();
});

function gheCuaMinh() {
  const tenMinh = chuanTen(be.ten);
  return phong.dsGhe.find(g => (g.kieu === "chu_phong" || g.kieu === "nguoi") && chuanTen(g.ten) === tenMinh) || null;
}

function napPhongVaoState(p) {
  if (!p) return;
  phong.id = p.id || null;
  phong.maPhong = p.maPhong || "";
  phong.chuPhong = chuanTen(p.chuPhong);
  phong.trangThai = p.trangThai || "cho";
  phong.mon = p.mon || "tat_ca";
  phong.cheDoThang = p.cheDoThang === "chinh_phuc" ? "chinh_phuc" : "vinh_quang";
  phong.congBang = !!p.congBang;
  phong.hatGiong = p.hatGiong || null;
  phong.tickTre = p.tickTre || 10;
  phong.nhipMs = p.nhipMs || 100;
  if (Array.isArray(p.dsGhe) && p.dsGhe.length) {
    phong.dsGhe = p.dsGhe.map(g => Object.assign({}, g));
  }
  phong.laChuPhong = phong.chuPhong === chuanTen(be.ten);
  const gm = gheCuaMinh();
  phong.daSanSang = !!(gm && gm.sanSang);
  chuKyPhongCu = JSON.stringify({
    id: phong.id, tt: phong.trangThai, mon: phong.mon, cd: phong.cheDoThang,
    cb: phong.congBang, cp: phong.chuPhong, ghe: phong.dsGhe
  });
}

async function capNhatLenMayChu(hanhDong, thamSo) {
  if (!coMang || !phong.id) return true;
  try {
    const kq = await ketNoiPhong.capNhatPhong(phong.id, hanhDong, thamSo);
    if (!kq || !kq.thanhCong) {
      $("tdLoiPhong").textContent = dichLoiPhong(kq && kq.ma);
      $("tdLoiPhong").hidden = false;
      return false;
    }
    if (kq.phong) {
      napPhongVaoState(kq.phong);
      veToanBoPhong();
    }
    return true;
  } catch (e) {
    $("tdLoiPhong").textContent = "Mất kết nối máy chủ, thử lại nhé.";
    $("tdLoiPhong").hidden = false;
    return false;
  }
}

function doiMauGhe(idxGhe, mauMoiIdx) {
  const cu = phong.dsGhe[idxGhe].mauIdx;
  if (cu === mauMoiIdx) return;
  if (coMang) {
    capNhatLenMayChu("doi_mau", { ghe: idxGhe + 1, mauIdx: mauMoiIdx });
    return;
  }
  const gheTrung = phong.dsGhe.find((g, j) => j !== idxGhe && g.mauIdx === mauMoiIdx);
  if (gheTrung) gheTrung.mauIdx = cu;
  phong.dsGhe[idxGhe].mauIdx = mauMoiIdx;
  veDsGhe();
}

function veChuDe() {
  const khung = $("tdChuDe");
  khung.innerHTML = "";
  const tatCa = [{ ma: "tat_ca", ten: "Tất cả môn", bieuTuong: "🌐" }].concat(dsMonCo);
  tatCa.forEach(m => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tdChip";
    btn.dataset.mon = m.ma;
    btn.setAttribute("aria-pressed", String(phong.mon === m.ma));
    btn.disabled = coMang && !phong.laChuPhong;
    btn.textContent = (m.bieuTuong ? m.bieuTuong + " " : "") + m.ten;
    btn.addEventListener("click", () => {
      if (coMang) {
        if (phong.laChuPhong && phong.mon !== m.ma) capNhatLenMayChu("doi_mon", { mon: m.ma });
      } else {
        phong.mon = m.ma;
        veChuDe();
      }
    });
    khung.appendChild(btn);
  });
}

function veCheDoThang() {
  document.querySelectorAll("#tdCheDoThang .tdChip").forEach(btn => {
    btn.setAttribute("aria-pressed", String(btn.dataset.cheDo === phong.cheDoThang));
    btn.disabled = coMang && !phong.laChuPhong;
  });
}

function veCongBang() {
  const nut = $("tdCongBangNut");
  const chu = $("tdCongBangChu");
  if (!nut || !chu) return;
  const coMay = phong.dsGhe.some(g => g.kieu === "may");
  const dsNguoi = phong.dsGhe.filter(g => g.kieu === "chu_phong" || g.kieu === "nguoi");
  const soTich = dsNguoi.filter(g => !!g.congBang).length;
  const gm = gheCuaMinh();
  const hieuLuc = PHONG_TD ? PHONG_TD.tinhCongBangHieuLuc(phong.dsGhe) : false;

  if (!coMang) {
    nut.disabled = true;
    nut.setAttribute("aria-pressed", "false");
    chu.textContent = "Dùng cho trận nhiều người qua mạng (tối đa 8 bên)";
    return;
  }
  nut.disabled = coMay;
  nut.setAttribute("aria-pressed", String(!!(gm && gm.congBang)));
  if (coMay) {
    chu.textContent = "Bỏ hết ghế Computer để bật ⚖️ Công bằng";
  } else if (hieuLuc || phong.congBang) {
    chu.textContent = "✅ Đang bật ⚖️ Công bằng (" + dsNguoi.length + "/" + dsNguoi.length + " người đồng ý · tối đa 8 bên)";
  } else {
    chu.textContent = "Đã chọn " + soTich + "/" + dsNguoi.length + " người (đủ 2+ người đều tích sẽ bật, tối đa 8 bên)";
  }
}

function taoSelect(cacMuc, giaTri, khiDoi, lopThem) {
  const s = document.createElement("select");
  s.className = "tdSelect" + (lopThem ? " " + lopThem : "");
  cacMuc.forEach(([val, text]) => {
    const o = document.createElement("option");
    o.value = String(val);
    o.textContent = text;
    if (String(val) === String(giaTri)) o.selected = true;
    s.appendChild(o);
  });
  s.addEventListener("change", () => khiDoi(s.value));
  return s;
}

function veDsGhe() {
  dongBangMau();
  const khung = $("tdDsGhe");
  khung.innerHTML = "";
  $("tdLoiPhong").hidden = true;
  const tenMinh = chuanTen(be.ten);

  phong.dsGhe.forEach((g, idx) => {
    const tr = document.createElement("tr");
    tr.dataset.ghe = String(idx + 1);
    const laMinh = (g.kieu === "chu_phong" || g.kieu === "nguoi") && (!coMang ? g.kieu === "chu_phong" : chuanTen(g.ten) === tenMinh);
    tr.className = laMinh ? "laBe" : (g.kieu === "trong" ? "laTrong" : "");
    const coQuyenSuaGhe = !coMang || phong.laChuPhong || laMinh;

    // Cột 1: Người chơi (chủ phòng cố định, người vào hoặc dropdown Trống / Máy)
    const tdNguoi = document.createElement("td");
    if (g.kieu === "chu_phong") {
      const tenHien = coMang ? (g.tenHienThi || g.ten || "Chủ phòng") : be.tenThuLinh;
      const tocHien = TEN_TOC[g.toc || be.chungLoai] || "Nhân tộc";
      tdNguoi.innerHTML = `<div class="tdGheTen"><span>👑 ${tenHien}</span><span class="tdTocChu">${tocHien}${laMinh ? " · Bạn" : ""}</span></div>`;
    } else if (g.kieu === "nguoi") {
      const tenHien = g.tenHienThi || g.ten || ("Người chơi " + (idx + 1));
      const ttSanSang = coMang ? (g.sanSang ? " · ✅ Sẵn sàng" : " · ⏳ Chờ") : "";
      tdNguoi.innerHTML = `<div class="tdGheTen"><span>👤 ${tenHien}</span><span class="tdTocChu">${TEN_TOC[g.toc || "nhan"] || "Nhân tộc"}${laMinh ? " · Bạn" : ""}${ttSanSang}</span></div>`;
    } else {
      const box = document.createElement("div");
      box.className = "tdOChonNguoi";
      const valHien = g.kieu === "may" ? ("may_" + g.doKho) : "trong";
      const chonLoai = taoSelect(
        [
          ["trong", "Trống"],
          ["may_de", "🤖 Máy · Dễ"],
          ["may_vua", "🤖 Máy · Vừa"],
          ["may_kho", "🤖 Máy · Khó"]
        ],
        valHien,
        v => {
          if (coMang) {
            if (v === "trong") capNhatLenMayChu("xoa_ghe", { ghe: idx + 1 });
            else capNhatLenMayChu("dat_may", { ghe: idx + 1, doKho: v.replace("may_", ""), toc: g.toc || "nhan" });
            return;
          }
          if (v === "trong") g.kieu = "trong";
          else { g.kieu = "may"; g.doKho = v.replace("may_", ""); }
          veDsGhe();
        },
        "tdChonLoai"
      );
      chonLoai.setAttribute("aria-label", "Người chơi dòng " + (idx + 1));
      chonLoai.disabled = coMang && !phong.laChuPhong;
      box.appendChild(chonLoai);
      if (g.kieu === "may") {
        const chonToc = taoSelect(
          [["nhan", "Nhân tộc"], ["quy", "Quỷ tộc"], ["tien", "Tiên tộc"]],
          g.toc || "nhan",
          v => {
            if (coMang) capNhatLenMayChu("dat_may", { ghe: idx + 1, doKho: g.doKho || "vua", toc: v });
            else g.toc = v;
          },
          "tdChonToc"
        );
        chonToc.setAttribute("aria-label", "Tộc dòng " + (idx + 1));
        chonToc.disabled = coMang && !phong.laChuPhong;
        box.appendChild(chonToc);
      }
      tdNguoi.appendChild(box);
    }

    // Cột 2: Đội
    const tdDoi = document.createElement("td");
    const chonDoi = taoSelect(
      [["1", "Đội 1"], ["2", "Đội 2"], ["3", "Đội 3"], ["4", "Đội 4"], ["tu_do", "Tự do"]],
      g.doi,
      v => {
        if (coMang) {
          capNhatLenMayChu("doi_doi", { ghe: idx + 1, doi: v });
          return;
        }
        g.doi = v;
        $("tdLoiPhong").hidden = true;
      },
      "tdChonDoi"
    );
    chonDoi.setAttribute("aria-label", "Đội dòng " + (idx + 1));
    chonDoi.disabled = g.kieu === "trong" || !coQuyenSuaGhe;
    tdDoi.appendChild(chonDoi);

    // Cột 3: Màu sắc (nút ô màu -> bấm mở bảng màu kiểu Word, tự hoán đổi tránh trùng)
    const tdMau = document.createElement("td");
    const nutMau = document.createElement("button");
    nutMau.type = "button";
    nutMau.className = "tdNutMau";
    nutMau.dataset.mauIdx = String(g.mauIdx);
    nutMau.setAttribute("aria-label", "Màu sắc dòng " + (idx + 1));
    nutMau.disabled = g.kieu === "trong" || !coQuyenSuaGhe;
    nutMau.innerHTML = `<span class="tdMauCham" style="background:${bangMau[g.mauIdx % bangMau.length]}"></span><span class="tdMuiTenMau">▾</span>`;
    nutMau.addEventListener("click", e => {
      e.stopPropagation();
      if (!nutMau.disabled) moBangMau(idx, nutMau);
    });
    tdMau.appendChild(nutMau);

    // Cột 4: Loại bỏ
    const tdXoa = document.createElement("td");
    const choXoa = (!coMang && (g.kieu === "may" || g.kieu === "nguoi"))
      || (coMang && phong.laChuPhong && (g.kieu === "may" || g.kieu === "nguoi"));
    if (choXoa) {
      const btnXoa = document.createElement("button");
      btnXoa.type = "button";
      btnXoa.className = "tdNutXoaGhe";
      btnXoa.textContent = "✕";
      btnXoa.title = "Loại bỏ";
      btnXoa.setAttribute("aria-label", "Loại bỏ dòng " + (idx + 1));
      btnXoa.addEventListener("click", () => {
        if (coMang) {
          capNhatLenMayChu("xoa_ghe", { ghe: idx + 1 });
          return;
        }
        g.kieu = "trong";
        delete g.ten;
        veDsGhe();
      });
      tdXoa.appendChild(btnXoa);
    }

    tr.append(tdNguoi, tdDoi, tdMau, tdXoa);
    khung.appendChild(tr);
  });
}

function capNhatNutBatDau() {
  const nut = $("tdSanSang");
  if (!nut) return;
  if (phong.laChuPhong) {
    nut.textContent = "▶ Bắt đầu";
    nut.setAttribute("aria-pressed", "false");
  } else {
    nut.textContent = phong.daSanSang ? "✅ Đã sẵn sàng" : "✅ Sẵn sàng";
    nut.setAttribute("aria-pressed", String(phong.daSanSang));
  }
}

function veToanBoPhong() {
  const badge = $("tdMaPhongBadge");
  if (badge) {
    badge.hidden = !coMang || !phong.maPhong;
    badge.textContent = phong.maPhong ? ("Mã: " + phong.maPhong) : "";
  }
  const nutRoi = $("tdRoiPhong");
  if (nutRoi) nutRoi.hidden = !coMang;
  const veSanh = $("tdVeSanhPhong");
  if (veSanh) veSanh.hidden = coMang;
  veChuDe();
  veCheDoThang();
  veCongBang();
  veDsGhe();
  capNhatNutBatDau();
}

function veDanhSachPhongMo(ds) {
  const khung = $("tdDsPhongMo");
  if (!khung) return;
  khung.innerHTML = "";
  if (!Array.isArray(ds) || !ds.length) {
    const empty = document.createElement("div");
    empty.className = "tdPhongMoTrong";
    empty.textContent = "Chưa có phòng nào đang mở. Con hãy bấm ➕ Tạo phòng mới hoặc nhập mã phòng để vào!";
    khung.appendChild(empty);
    return;
  }
  ds.forEach(p => {
    const monObj = dsMonCo.find(m => m.ma === p.mon);
    const tenMon = p.mon === "tat_ca" ? "🌐 Tất cả môn" : (monObj ? ((monObj.bieuTuong ? monObj.bieuTuong + " " : "") + monObj.ten) : p.mon);
    const the = document.createElement("div");
    the.className = "tdThePhongMo";
    the.dataset.maPhong = p.maPhong;
    the.innerHTML = `<div class="tdThePhongThongTin">
      <div class="tdThePhongTieuDe"><span>👑 ${p.tenChuPhong || p.chuPhong}</span><span class="tdThePhongMa">${p.maPhong}</span>${p.congBang ? "<span>⚖️</span>" : ""}</div>
      <div class="tdThePhongPhu">${tenMon} · ${p.cheDoThang === "chinh_phuc" ? "⚔️ Chinh phục" : "🏆 Vinh quang"} · 👥 ${p.soNguoi} người${p.soMay ? (" + " + p.soMay + " 🤖") : ""}</div>
    </div>`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tdChip";
    btn.textContent = "Vào phòng →";
    btn.addEventListener("click", () => vaoPhongQuaMang(p.maPhong));
    the.appendChild(btn);
    khung.appendChild(the);
  });
}

async function taiDsPhong() {
  if (!coMang) return;
  try {
    const kq = await ketNoiPhong.dsPhong();
    if (!kq || !kq.thanhCong) {
      $("tdLoiSanh").textContent = dichLoiPhong(kq && kq.ma);
      $("tdLoiSanh").hidden = false;
      return;
    }
    $("tdLoiSanh").hidden = true;
    if (kq.phongDangO) {
      napPhongVaoState(kq.phongDangO);
      if (kq.phongDangO.trangThai === "dang_dau") {
        dungTatCaPollPhong();
        moSanTran(kq.phongDangO);
        return;
      }
      moPhongVaoGiaoDien(kq.phongDangO);
      return;
    }
    veDanhSachPhongMo(kq.ds || []);
  } catch (e) {
    $("tdLoiSanh").textContent = "Chưa tải được danh sách phòng.";
    $("tdLoiSanh").hidden = false;
  }
}

function hienSanhPhong() {
  dungTatCaPollPhong();
  if (tranHien) { tranHien.huy(); tranHien = null; }
  phong.id = null;
  phong.maPhong = "";
  document.body.className = "tdCheDoPhong";
  document.body.classList.remove("d3DangHoi");
  $("tdSan").hidden = true;
  $("tdPhong").hidden = true;
  $("tdSanhPhong").hidden = false;
  taiDsPhong();
  sanhPollTimer = setInterval(() => {
    if (!$("tdSanhPhong").hidden) taiDsPhong();
  }, 2500);
}

function moPhongVaoGiaoDien(p) {
  dungTatCaPollPhong();
  if (p) napPhongVaoState(p);
  document.body.className = "tdCheDoPhong";
  document.body.classList.remove("d3DangHoi");
  $("tdSan").hidden = true;
  $("tdSanhPhong").hidden = true;
  $("tdPhong").hidden = false;
  veToanBoPhong();

  if (coMang && phong.id) {
    phongPollTimer = setInterval(async () => {
      if ($("tdPhong").hidden || !phong.id) return;
      try {
        const kq = await ketNoiPhong.layPhong(phong.id);
        if (!kq || !kq.thanhCong || !kq.phong) {
          hienSanhPhong();
          return;
        }
        const pMoi = kq.phong;
        if (pMoi.trangThai === "dang_dau") {
          napPhongVaoState(pMoi);
          dungTatCaPollPhong();
          moSanTran(pMoi);
          return;
        }
        const tenMinh = chuanTen(be.ten);
        const conTrongPhong = (pMoi.dsGhe || []).some(g => (g.kieu === "chu_phong" || g.kieu === "nguoi") && chuanTen(g.ten) === tenMinh);
        if (!conTrongPhong) {
          hienSanhPhong();
          return;
        }
        const ckMoi = JSON.stringify({
          id: pMoi.id, tt: pMoi.trangThai, mon: pMoi.mon, cd: pMoi.cheDoThang,
          cb: !!pMoi.congBang, cp: chuanTen(pMoi.chuPhong), ghe: pMoi.dsGhe
        });
        if (ckMoi !== chuKyPhongCu) {
          napPhongVaoState(pMoi);
          veToanBoPhong();
        }
      } catch (e) { /* thử lại ở nhịp sau */ }
    }, 800);
  }
}

async function taoPhongQuaMang(tuyChon) {
  $("tdLoiSanh").hidden = true;
  try {
    const kq = await ketNoiPhong.taoPhong(tuyChon || { mon: "tat_ca", cheDoThang: "vinh_quang" });
    if (!kq || !kq.thanhCong || !kq.phong) {
      $("tdLoiSanh").textContent = dichLoiPhong(kq && kq.ma);
      $("tdLoiSanh").hidden = false;
      return;
    }
    moPhongVaoGiaoDien(kq.phong);
  } catch (e) {
    $("tdLoiSanh").textContent = "Không tạo được phòng mới.";
    $("tdLoiSanh").hidden = false;
  }
}

async function vaoPhongQuaMang(maHoacId) {
  const ma = String(maHoacId || "").trim();
  if (!ma) {
    $("tdLoiSanh").textContent = "Con hãy nhập mã phòng 6 ký tự.";
    $("tdLoiSanh").hidden = false;
    return;
  }
  $("tdLoiSanh").hidden = true;
  try {
    const kq = await ketNoiPhong.vaoPhong(ma);
    if (!kq || !kq.thanhCong || !kq.phong) {
      $("tdLoiSanh").textContent = dichLoiPhong(kq && kq.ma);
      $("tdLoiSanh").hidden = false;
      return;
    }
    if (kq.phong.trangThai === "dang_dau") {
      napPhongVaoState(kq.phong);
      moSanTran(kq.phong);
      return;
    }
    moPhongVaoGiaoDien(kq.phong);
  } catch (e) {
    $("tdLoiSanh").textContent = "Không vào được phòng.";
    $("tdLoiSanh").hidden = false;
  }
}

function ganSuKienPhong() {
  document.querySelectorAll("#tdCheDoThang .tdChip").forEach(btn => {
    btn.addEventListener("click", () => {
      if (coMang) {
        if (phong.laChuPhong && phong.cheDoThang !== btn.dataset.cheDo) {
          capNhatLenMayChu("doi_che_do", { cheDoThang: btn.dataset.cheDo });
        }
        return;
      }
      phong.cheDoThang = btn.dataset.cheDo;
      veCheDoThang();
    });
  });

  if ($("tdCongBangNut")) {
    $("tdCongBangNut").addEventListener("click", () => {
      if (!coMang) return;
      const gm = gheCuaMinh();
      capNhatLenMayChu("cong_bang", { congBang: !(gm && gm.congBang) });
    });
  }

  $("tdSanSang").addEventListener("click", async () => {
    if (coMang) {
      if (phong.laChuPhong) {
        const kt = PHONG_TD ? PHONG_TD.kiemBatDau(phong.dsGhe) : { ok: true };
        if (!kt.ok) {
          $("tdLoiPhong").textContent = kt.thongBao;
          $("tdLoiPhong").hidden = false;
          return;
        }
        try {
          const kq = await ketNoiPhong.batDau(phong.id);
          if (!kq || !kq.thanhCong || !kq.phong) {
            $("tdLoiPhong").textContent = dichLoiPhong(kq && kq.ma);
            $("tdLoiPhong").hidden = false;
            return;
          }
          napPhongVaoState(kq.phong);
          dungTatCaPollPhong();
          moSanTran(kq.phong);
        } catch (e) {
          $("tdLoiPhong").textContent = "Không bắt đầu được trận, thử lại nhé.";
          $("tdLoiPhong").hidden = false;
        }
      } else {
        capNhatLenMayChu("san_sang", { sanSang: !phong.daSanSang });
      }
      return;
    }

    if (phong.laChuPhong) {
      moSanTran();
    } else {
      phong.daSanSang = !phong.daSanSang;
      capNhatNutBatDau();
    }
  });

  if ($("tdTaoPhongMoi")) $("tdTaoPhongMoi").addEventListener("click", () => taoPhongQuaMang());
  if ($("tdVaoBangMa")) $("tdVaoBangMa").addEventListener("click", () => vaoPhongQuaMang($("tdNhapMaPhong").value));
  if ($("tdNhapMaPhong")) {
    $("tdNhapMaPhong").addEventListener("keydown", e => {
      if (e.key === "Enter") vaoPhongQuaMang($("tdNhapMaPhong").value);
    });
  }
  if ($("tdLamMoiPhong")) $("tdLamMoiPhong").addEventListener("click", () => taiDsPhong());
  if ($("tdRoiPhong")) {
    $("tdRoiPhong").addEventListener("click", async () => {
      if (coMang && phong.id) {
        try { await ketNoiPhong.capNhatPhong(phong.id, "roi_phong"); } catch (e) { /* bỏ qua */ }
      }
      hienSanhPhong();
    });
  }
  if ($("tdMaPhongBadge")) {
    $("tdMaPhongBadge").addEventListener("click", () => {
      if (phong.maPhong && navigator.clipboard) {
        navigator.clipboard.writeText(phong.maPhong).catch(() => {});
      }
    });
  }
}

ganSuKienPhong();
if (coMang) {
  hienSanhPhong();
} else {
  $("tdSanhPhong").hidden = true;
  $("tdPhong").hidden = false;
  veToanBoPhong();
}
$("d3Tai").hidden = true;

// ================================================================
// PHẦN 2: SÂN 3D CHIẾN ĐẤU THỜI GIAN THỰC
// ================================================================

function taoHinhHocDungChung() {
  return {
    than: new THREE.CylinderGeometry(0.16, 0.2, 0.45, 8).translate(0, 0.45, 0),
    dau: new THREE.SphereGeometry(0.16, 10, 8).translate(0, 0.84, 0),
    mu: new THREE.ConeGeometry(0.18, 0.16, 8).translate(0, 1.0, 0),
    tay: new THREE.BoxGeometry(0.08, 0.3, 0.08),
    khien: new THREE.BoxGeometry(0.06, 0.34, 0.26),
    kiem: new THREE.BoxGeometry(0.05, 0.42, 0.06).translate(0, 0.2, 0),
    cung: new THREE.TorusGeometry(0.24, 0.025, 5, 10, Math.PI).rotateZ(-Math.PI / 2),
    nguathan: new THREE.BoxGeometry(0.32, 0.28, 0.72).translate(0, 0.45, 0),
    nguadau: new THREE.BoxGeometry(0.16, 0.22, 0.3).translate(0, 0.76, 0.42),
    nguachan: new THREE.BoxGeometry(0.08, 0.34, 0.08).translate(0, -0.17, 0),
    giao: new THREE.CylinderGeometry(0.02, 0.02, 0.95, 6).rotateX(Math.PI / 4).translate(0, 0.3, 0.25),
    vong: new THREE.RingGeometry(0.38, 0.48, 24).rotateX(-Math.PI / 2).translate(0, 0.04, 0),
    thanhNen: new THREE.PlaneGeometry(0.84, 0.11),
    thanhMau: new THREE.PlaneGeometry(0.8, 0.08),
    cayThan: new THREE.CylinderGeometry(0.12, 0.16, 0.75, 7).translate(0, 0.37, 0),
    cayTan: new THREE.ConeGeometry(0.48, 1.05, 7).translate(0, 1.15, 0),
    bui: new THREE.DodecahedronGeometry(0.42, 0).translate(0, 0.32, 0),
    qua: new THREE.SphereGeometry(0.08, 6, 6),
    mo: new THREE.DodecahedronGeometry(0.5, 0).translate(0, 0.34, 0),
    thanhVat: new THREE.OctahedronGeometry(0.42, 0).translate(0, 0.85, 0)
  };
}

function moSanTran(phongTrucTuyen) {
  if (phongTrucTuyen) napPhongVaoState(phongTrucTuyen);
  dungTatCaPollPhong();

  const chuan = PHONG_TD
    ? PHONG_TD.chuanHoaDsBen(phong.dsGhe, bangMau, coMang ? phong.congBang : false)
    : null;
  const dsBen = chuan ? chuan.dsBen : [];
  const danhTatCa = chuan ? chuan.danhTatCa : false;
  const congBangHieuLuc = chuan ? chuan.congBang : false;

  const doiKhac = new Set(dsBen.map(b => b.doi));
  if (dsBen.length < 2 || doiKhac.size < 2) {
    $("tdLoiPhong").textContent = "Cần ít nhất 2 người chơi ở 2 đội khác nhau mới bắt đầu được.";
    $("tdLoiPhong").hidden = false;
    return;
  }
  $("tdLoiPhong").hidden = true;

  if (tranHien) tranHien.huy();
  document.body.className = "tdCheDoSan";
  $("tdSanhPhong").hidden = true;
  $("tdPhong").hidden = true;
  $("tdSan").hidden = false;
  $("tdKetQua").hidden = true;
  $("tdHopCaiDat").hidden = true;
  $("tdMenuXay").hidden = true;
  if ($("tdNhanCongBang")) $("tdNhanCongBang").hidden = !congBangHieuLuc;
  if ($("tdTrangThaiMang")) $("tdTrangThaiMang").hidden = true;

  const monChonObj = dsMonCo.find(m => m.ma === phong.mon);
  $("tdNhanChuDeTren").textContent = phong.mon === "tat_ca"
    ? "🌐 Tất cả"
    : ((monChonObj ? monChonObj.bieuTuong + " " + monChonObj.ten : phong.mon));

  const hatParam = Number(params.get("hat"));
  const hatGiong = coMang && phong.hatGiong
    ? Number(phong.hatGiong)
    : (Number.isFinite(hatParam) && hatParam > 0 ? Math.floor(hatParam) : ((Date.now() & 0xffffff) || 17));
  const maTranKhoa = coMang && phong.id ? ("td_" + phong.id) : ("td_" + hatGiong);

  const tran = TRAN.tao({
    dsBen,
    cheDoThang: phong.cheDoThang,
    danhTatCa,
    hatGiong,
    congBang: congBangHieuLuc
  }, cauHinh, chTranDau);
  const boMay = MAY.taoNhieuBen(tran, null, cauHinh, chTranDau);
  const tt = tran.tt;
  const benTaId = (coMang && PHONG_TD) ? PHONG_TD.timBenCuaTaiKhoan(phong.dsGhe, be.ten) : 1;
  const DON_VI_O = BD.DON_VI_O;

  let giaLapMatMang = false;
  let sauStt = 0;
  let tickAnToan = 0;
  let sanSangChayTick = !coMang;
  let dangDongBo = false;
  let daGuiKetThuc = false;
  const mauCuaBen = {};
  tt.dsBen.forEach((b, idx) => { mauCuaBen[b.id] = b._mauHex || bangMau[idx % bangMau.length]; });

  const guiNgay = sk => {
    if (!coMang) {
      tran.guiSuKien(Object.assign({ tick: tran.tick() + 1 }, sk), true);
      return;
    }
    if (giaLapMatMang) {
      if ($("tdTrangThaiMang")) $("tdTrangThaiMang").hidden = false;
      return;
    }
    ketNoiPhong.guiSuKien(phong.id, sk).then(kq => {
      if (!kq || !kq.thanhCong) {
        if ($("tdTrangThaiMang")) $("tdTrangThaiMang").hidden = false;
      }
    }).catch(() => {
      if ($("tdTrangThaiMang")) $("tdTrangThaiMang").hidden = false;
    });
  };

  // Cài đặt 3D
  const oCanh = $("tdCanh");
  oCanh.innerHTML = "";
  let cheDoDoHoa = docDoHoa();
  let ctx = taoCanh(oCanh, { nhe: cheDoDoHoa === "nhe" });
  const cam = taoCamera(ctx, oCanh, { rong: tt.rong, cao: tt.cao });
  cam.coKhung();
  const khiResize = () => cam.coKhung();
  window.addEventListener("resize", khiResize);

  const ncTa = tt.dsCongTrinh.find(c => c.ben === benTaId && c.loai === "leu");
  if (ncTa) cam.nhinVe(ncTa.ox + 1, ncTa.oz + 1);

  // Mặt đất + lưới ô nhẹ
  const vlDat = new THREE.MeshLambertMaterial({ color: "#4e9248" });
  const dat = new THREE.Mesh(new THREE.PlaneGeometry(tt.rong, tt.cao).rotateX(-Math.PI / 2), vlDat);
  dat.position.set(tt.rong / 2, 0, tt.cao / 2);
  dat.receiveShadow = true;
  ctx.canh.add(dat);

  const luoiMat = new THREE.GridHelper(tt.rong, tt.rong, "#3f7d3a", "#448640");
  luoiMat.position.set(tt.rong / 2, 0.012, tt.cao / 2);
  luoiMat.material.transparent = true;
  luoiMat.material.opacity = 0.22;
  ctx.canh.add(luoiMat);

  // Sương mù 3 mức
  const suongDu = { W: tt.rong, H: tt.cao, sang: new Uint8Array(tt.rong * tt.cao), daKham: new Uint8Array(tt.rong * tt.cao) };
  function dongBoSuongMang() {
    for (let z = 0; z < tt.cao; z++) {
      for (let x = 0; x < tt.rong; x++) {
        const i = z * tt.rong + x;
        suongDu.sang[i] = tran.tamNhin.thayO(benTaId, x, z) ? 1 : 0;
        suongDu.daKham[i] = tran.tamNhin.daKhamPhaO(benTaId, x, z) ? 1 : 0;
      }
    }
  }
  dongBoSuongMang();
  const veSuong = taoVeSuong(ctx, suongDu);

  // Mũi tên bay + Phép + Hư ảnh
  const diaHinhPhang = { doCaoDi: () => 0 };
  const muiTen = taoMuiTenBay(ctx);
  const mauTuongBe = soTuong ? soTuong.thuLinh({ chungLoai: be.chungLoai, gioi: be.gioi, thoiKy: be.thoiKy }) : null;
  const boPhepTuong = soTuong && PHEP ? PHEP.boPhep(soTuong, mauTuongBe) : [];
  const phep3d = taoPhepBanDo({
    ctx,
    diaHinh: diaHinhPhang,
    nhe: cheDoDoHoa === "nhe",
    tuongBd: null,
    tuongBe: null,
    cauHinh,
    layCamera: () => cam.camera
  });

  // Hình học + vật liệu dùng chung
  const H = taoHinhHocDungChung();
  const vlDa = new THREE.MeshLambertMaterial({ color: "#7f868f" });
  const vlVang = new THREE.MeshLambertMaterial({ color: "#ffd24d" });
  const vlSat = new THREE.MeshLambertMaterial({ color: "#5e6a7c" });
  const vlGo = new THREE.MeshLambertMaterial({ color: "#6d4827" });
  const vlLa = new THREE.MeshLambertMaterial({ color: "#2d7c37" });
  const vlQua = new THREE.MeshLambertMaterial({ color: "#e84a3c" });
  const vlNgua = new THREE.MeshLambertMaterial({ color: "#7a4e2a" });
  const vlKim = new THREE.MeshLambertMaterial({ color: "#b6c2cf" });
  const vlTuong = new THREE.MeshLambertMaterial({ color: "#b89060" });
  const vlThanhVat = new THREE.MeshLambertMaterial({ color: "#ffe066", emissive: "#b87600" });
  [vlDat, vlDa, vlVang, vlSat, vlGo, vlLa, vlQua, vlNgua, vlKim, vlTuong, vlThanhVat].forEach(v => veSuong.apVao(v));

  const vlBenMap = {};
  const layVlBen = benId => {
    if (!vlBenMap[benId]) {
      const vl = new THREE.MeshLambertMaterial({ color: mauCuaBen[benId] || "#d93a3a" });
      veSuong.apVao(vl);
      vlBenMap[benId] = vl;
    }
    return vlBenMap[benId];
  };

  // Vẽ nguồn tài nguyên + thánh vật
  const mapNguon = new Map();
  tt.dsNguon.forEach(ng => {
    const g = new THREE.Group();
    if (ng.loai === "cay") {
      g.add(new THREE.Mesh(H.cayThan, vlGo), new THREE.Mesh(H.cayTan, vlLa));
    } else if (ng.loai === "bui_trai_cay") {
      g.add(new THREE.Mesh(H.bui, vlLa));
      [[-0.18, 0.45, 0.25], [0.22, 0.4, -0.15], [0.05, 0.62, 0.08]].forEach(([x, y, z]) => {
        const q = new THREE.Mesh(H.qua, vlQua);
        q.position.set(x, y, z);
        g.add(q);
      });
    } else {
      const vl = ng.loai === "mo_vang" ? vlVang : (ng.loai === "mo_sat" ? vlSat : vlDa);
      g.add(new THREE.Mesh(H.mo, vl));
    }
    g.position.set(ng.ox + 0.5, 0, ng.oz + 0.5);
    g.userData.chon = { kieu: "nguon", id: ng.id };
    ctx.canh.add(g);
    mapNguon.set(ng.id, { nhom: g, ng });
  });

  const mapTv = new Map();
  (tt.dsThanhVat || []).forEach(tv => {
    const g = new THREE.Group();
    const beDe = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.72, 0.3, 8).translate(0, 0.15, 0), vlDa);
    const ngoc = new THREE.Mesh(H.thanhVat, vlThanhVat);
    g.add(beDe, ngoc);
    g.position.set(tv.ox + 0.5, 0, tv.oz + 0.5);
    ctx.canh.add(g);
    mapTv.set(tv.id, { nhom: g, ngoc, tv });
  });

  // Thanh máu sprite/mesh không bị tối sương
  function taoThanhMau(rong) {
    const g = new THREE.Group();
    const nen = new THREE.Mesh(H.thanhNen, new THREE.MeshBasicMaterial({ color: "#121828", depthTest: false }));
    const day = new THREE.Mesh(H.thanhMau, new THREE.MeshBasicMaterial({ color: "#5be37a", depthTest: false }));
    day.position.z = 0.004;
    [nen, day].forEach(m => { m.userData.khongSuong = true; m.renderOrder = 15; });
    g.add(nen, day);
    g.scale.set(rong || 1, 1, 1);
    return { g, day };
  }

  const mapCt = new Map();
  function taoHoacCapNhatCt3d(c) {
    let o = mapCt.get(c.id);
    if (!o) {
      const g = new THREE.Group();
      const vlPhe = layVlBen(c.ben);
      const w = c.rong || 2, s = c.sau || 2;
      const cao = c.loai === "tru_ten" ? 2.2 : (c.loai === "leu" ? 1.5 : (c.loai === "ruong" ? 0.12 : 1.15));
      const than = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, cao * 0.65, s * 0.84).translate(0, cao * 0.325, 0), c.loai === "ruong" ? vlGo : vlTuong);
      const mai = new THREE.Mesh(
        c.loai === "tru_ten" || c.loai === "leu"
          ? new THREE.ConeGeometry(Math.max(w, s) * 0.56, cao * 0.55, 4).rotateY(Math.PI / 4).translate(0, cao * 0.9, 0)
          : new THREE.BoxGeometry(w * 0.9, cao * 0.3, s * 0.9).translate(0, cao * 0.8, 0),
        vlPhe
      );
      if (c.loai === "ruong") mai.visible = false;
      const vong = new THREE.Mesh(new THREE.RingGeometry(Math.max(w, s) * 0.52, Math.max(w, s) * 0.6, 28).rotateX(-Math.PI / 2).translate(0, 0.04, 0),
        new THREE.MeshBasicMaterial({ color: "#ffd36b", side: THREE.DoubleSide }));
      vong.userData.khongSuong = true;
      vong.visible = false;
      const tm = taoThanhMau(Math.max(1.2, w * 0.65));
      tm.g.position.set(0, cao + 0.55, 0);
      g.add(than, mai, vong, tm.g);
      g.position.set(c.ox + w / 2, 0, c.oz + s / 2);
      g.traverse(m => { if (m.isMesh && !m.userData.khongSuong) m.userData.chon = { kieu: "ct", id: c.id }; });
      ctx.canh.add(g);
      o = { nhom: g, than, mai, vong, tm, c };
      mapCt.set(c.id, o);
    }
    o.c = c;
    o.nhom.visible = (c.ben === benTaId || tran.tamNhin.daKhamPhaO(benTaId, Math.floor(c.ox + c.rong / 2), Math.floor(c.oz + c.sau / 2)));
    o.than.scale.y = c.xong ? 1 : (0.25 + 0.75 * (c.tienDo || 0));
    o.mai.visible = c.xong && c.loai !== "ruong";
    const tiLe = Math.max(0, Math.min(1, c.hp / Math.max(1, c.toiDa)));
    o.tm.day.scale.x = Math.max(0.01, tiLe);
    o.tm.day.position.x = -0.4 * (1 - tiLe);
    o.tm.day.material.color.set(c.ben === benTaId ? (tiLe < 0.3 ? "#ffa726" : "#5be37a") : "#ff5252");
    o.tm.g.visible = tiLe < 0.999 || ctChonId === c.id;
    o.vong.visible = ctChonId === c.id;
    o.tm.g.quaternion.copy(cam.camera.quaternion);
  }

  const mapDv = new Map();
  const dangMoDan = [];
  function taoHoacCapNhatDv3d(u) {
    let o = mapDv.get(u.id);
    if (!o) {
      const g = new THREE.Group();
      const vlPhe = layVlBen(u.ben);
      const thanGroup = new THREE.Group();
      const laThuLinh = u.loai === "thu_linh";
      const co = laThuLinh ? 1.32 : (u.loai === "xe_pha_cua" || u.loai === "xe_ban_da" ? 1.45 : 1.0);
      thanGroup.scale.setScalar(co);

      if (u.loai === "ki_binh") {
        thanGroup.add(new THREE.Mesh(H.nguathan, vlNgua), new THREE.Mesh(H.nguadau, vlNgua));
        const nguoi = new THREE.Mesh(H.than, vlPhe); nguoi.position.set(0, 0.38, 0);
        const dau = new THREE.Mesh(H.dau, vlTuong); dau.position.set(0, 0.38, 0);
        const giao = new THREE.Mesh(H.giao, vlKim); giao.position.set(0.22, 0.55, 0.05);
        thanGroup.add(nguoi, dau, giao);
      } else if (u.loai === "xe_pha_cua" || u.loai === "xe_ban_da") {
        const khung = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.42, 0.85).translate(0, 0.25, 0), vlGo);
        const maiXe = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.88).translate(0, 0.52, 0), vlPhe);
        thanGroup.add(khung, maiXe);
      } else {
        thanGroup.add(new THREE.Mesh(H.than, vlPhe), new THREE.Mesh(H.dau, vlTuong));
        if (u.loai === "cung_binh") {
          const cung = new THREE.Mesh(H.cung, vlGo); cung.position.set(0.22, 0.52, 0.12);
          const tui = taoTuiTen(); tui.scale.setScalar(0.9); tui.position.set(-0.08, 0.35, -0.18); tui.rotation.set(-0.2, 0, 0.35);
          thanGroup.add(cung, tui);
        } else if (u.loai === "bo_binh" || laThuLinh) {
          const kiem = new THREE.Mesh(H.kiem, vlKim); kiem.position.set(0.24, 0.45, 0.12);
          const khien = new THREE.Mesh(H.khien, vlPhe); khien.position.set(-0.22, 0.48, 0.08);
          thanGroup.add(kiem, khien);
          if (laThuLinh) {
            const mu = new THREE.Mesh(H.mu, vlVang);
            thanGroup.add(mu);
          }
        } else if (u.loai === "thay_hoi_mau") {
          const gay = new THREE.Mesh(H.kiem, vlVang); gay.position.set(0.22, 0.5, 0.1);
          thanGroup.add(gay);
        } else {
          const riu = new THREE.Mesh(H.tay, vlKim); riu.position.set(0.22, 0.5, 0.12);
          thanGroup.add(riu);
        }
      }

      const vong = new THREE.Mesh(H.vong, new THREE.MeshBasicMaterial({ color: laThuLinh ? "#ffc24b" : "#7fe3a0", side: THREE.DoubleSide }));
      vong.userData.khongSuong = true;
      vong.visible = false;
      const tm = taoThanhMau(laThuLinh ? 1.2 : 0.9);
      tm.g.position.set(0, 1.38 * co, 0);

      g.add(thanGroup, vong, tm.g);
      g.position.set(u.xm / DON_VI_O, 0, u.zm / DON_VI_O);
      g.traverse(m => { if (m.isMesh && !m.userData.khongSuong) m.userData.chon = { kieu: "dv", id: u.id }; });
      ctx.canh.add(g);
      o = { nhom: g, thanGroup, vong, tm, u, cuX: u.xm / DON_VI_O, cuZ: u.zm / DON_VI_O };
      mapDv.set(u.id, o);
    }
    o.u = u;
    const x = u.xm / DON_VI_O, z = u.zm / DON_VI_O;
    const dx = x - o.cuX, dz = z - o.cuZ;
    if (dx * dx + dz * dz > 0.0001) {
      o.thanGroup.rotation.y = Math.atan2(dx, dz);
      o.cuX = x; o.cuZ = z;
    }
    o.nhom.position.set(x, 0, z);
    o.nhom.visible = (u.ben === benTaId || tran.tamNhin.thayO(benTaId, u.ox, u.oz));
    const tiLe = Math.max(0, Math.min(1, u.hp / Math.max(1, u.toiDa)));
    o.tm.day.scale.x = Math.max(0.01, tiLe);
    o.tm.day.position.x = -0.4 * (1 - tiLe);
    o.tm.day.material.color.set(u.ben === benTaId ? (tiLe < 0.3 ? "#ffa726" : "#5be37a") : "#ff5252");
    const dangChon = dsChonDv.includes(u.id);
    o.tm.g.visible = tiLe < 0.999 || dangChon;
    o.vong.visible = dangChon;
    o.tm.g.quaternion.copy(cam.camera.quaternion);
  }

  function dongBoToanBo3d() {
    tt.dsNguon.forEach(ng => {
      const m = mapNguon.get(ng.id);
      if (!m) return;
      const thay = ng.truLuong > 0 && tran.tamNhin.daKhamPhaO(benTaId, ng.ox, ng.oz);
      m.nhom.visible = thay;
      if (thay) {
        const s = 0.55 + 0.45 * Math.min(1, ng.truLuong / Math.max(1, ng.banDau || 1));
        m.nhom.scale.setScalar(s);
      }
    });
    const ctSongIds = new Set();
    tt.dsCongTrinh.forEach(c => { ctSongIds.add(c.id); taoHoacCapNhatCt3d(c); });
    for (const [id, o] of mapCt.entries()) {
      if (!ctSongIds.has(id)) { ctx.canh.remove(o.nhom); mapCt.delete(id); }
    }
    const dvSongIds = new Set();
    tt.dsDonVi.forEach(u => { dvSongIds.add(u.id); taoHoacCapNhatDv3d(u); });
    for (const [id, o] of mapDv.entries()) {
      if (!dvSongIds.has(id)) {
        // Giữ vỏ mờ dần ~1 giây theo luật 0.9
        dangMoDan.push({ nhom: o.nhom, con: 1.0 });
        mapDv.delete(id);
      }
    }
  }

  // Trạng thái lựa chọn & điều khiển
  let dsChonDv = [];
  let ctChonId = null;
  let dangDatLoai = null;
  let cheDoLenh = null; // null | "tien_danh"
  let chonNhieu = false;
  let chamCuoi = { id: null, luc: 0 };
  let khoaThanhDuoi = "";
  const daHoiIds = [];
  let cauGia = null;
  let chamLucGia = 0;
  let tbTimer = null;

  function baoNgan(chu) {
    const el = $("tdThongBao");
    el.textContent = chu;
    el.hidden = false;
    clearTimeout(tbTimer);
    tbTimer = setTimeout(() => { el.hidden = true; }, 2200);
  }

  function timDvTa(id) { return tt.dsDonVi.find(u => u.id === id && u.hp > 0 && u.ben === benTaId) || null; }
  function timCtTa(id) { return tt.dsCongTrinh.find(c => c.id === id && c.hp > 0 && c.ben === benTaId) || null; }

  // Tâm cụm quân của bé đang giao chiến (dùng đặt bong bóng ❓ & phép)
  function tamGiaoChienTa() {
    const ds = tt.dsDonVi.filter(u => u.hp > 0 && u.ben === benTaId && u.loai !== "nong_dan");
    const dangDanh = ds.filter(u => u.mucTieuDoId != null || (u.biDanhTick && tran.tick() - u.biDanhTick <= 40));
    const nguon = dangDanh.length ? dangDanh : (ds.length ? ds : tt.dsDonVi.filter(u => u.hp > 0 && u.ben === benTaId));
    if (!nguon.length) {
      const nc = tt.dsCongTrinh.find(c => c.ben === benTaId && c.hp > 0);
      return nc ? { x: nc.ox + nc.rong / 2, z: nc.oz + nc.sau / 2 } : { x: tt.rong / 2, z: tt.cao / 2 };
    }
    let sx = 0, sz = 0;
    nguon.forEach(u => { sx += u.xm / DON_VI_O; sz += u.zm / DON_VI_O; });
    return { x: sx / nguon.length, z: sz / nguon.length };
  }

  // Nguồn hỏi đáp cho dt3d_bang_tran.js
  const nguonHoiDap = {
    vaiTro: () => tran.vaiTro(benTaId),
    async lay() {
      const vt = tran.vaiTro(benTaId) || "cong";
      if (!be.laGia && window.kcGoiRpc && be.maPhien) {
        const kq = await window.kcGoiRpc("kc_dt_td_phat_cau", {
          p_ten: be.ten,
          p_ma_phien: be.maPhien,
          p_ma_tran: maTranKhoa,
          p_mon: phong.mon === "tat_ca" ? null : phong.mon,
          p_vai_tro: vt,
          p_trong_cua_so: true,
          p_bo_qua: daHoiIds.slice(-30)
        });
        if (!kq || !kq.thanhCong) {
          if (kq && kq.ma === "hoi_chieu") return { hoiChieu: kq.choGiay || 3, vaiTro: vt };
          throw new Error((kq && kq.ma) || "mang");
        }
        const cau = Object.assign({}, kq.cau, { maLuot: kq.maLuot });
        if (!daHoiIds.includes(cau.id)) daHoiIds.push(cau.id);
        return { cau, conGiay: kq.conGiay, hanGiay: kq.hanGiay, hoiChieuGiay: kq.hoiChieuGiay, vaiTro: kq.vaiTro || vt };
      }

      // Chế độ thử giả (?thu=1): tái lập chuẩn hành vi RPC máy chủ
      const now = performance.now();
      const hanGiay = (chTranDau.hoiDap && chTranDau.hoiDap.hanGiay) || 15;
      const hoiChieuGiay = (chTranDau.hoiDap && chTranDau.hoiDap.hoiChieuGiay) || 3;
      if (cauGia && !cauGia.daCham && now < cauGia.hanMs) {
        return {
          cau: cauGia.cau,
          conGiay: Math.max(0.2, (cauGia.hanMs - now) / 1000),
          hanGiay,
          hoiChieuGiay,
          vaiTro: vt
        };
      }
      if (cauGia && !cauGia.daCham && now >= cauGia.hanMs) {
        cauGia.daCham = true;
        chamLucGia = cauGia.hanMs;
      }
      if (chamLucGia && now < chamLucGia + hoiChieuGiay * 1000) {
        return { hoiChieu: Math.max(0.1, (chamLucGia + hoiChieuGiay * 1000 - now) / 1000), hoiChieuGiay, vaiTro: vt };
      }

      const monDung = phong.mon === "tat_ca"
        ? Object.keys(KHO_GIA_MAU)[(daHoiIds.length) % Object.keys(KHO_GIA_MAU).length]
        : (KHO_GIA_MAU[phong.mon] ? phong.mon : "toan");
      const dsMau = KHO_GIA_MAU[monDung] || KHO_GIA_MAU.toan;
      const mau = dsMau[daHoiIds.length % dsMau.length];
      const id = 90000 + daHoiIds.length + 1;
      daHoiIds.push(id);
      const cau = {
        id,
        mon: monDung,
        chuDe: monDung,
        lop: be.lop || 3,
        noiDung: mau.noiDung,
        dapAn: mau.dapAn.slice(),
        maLuot: "gia-" + id
      };
      cauGia = { cau, dapAnDung: mau.dung, hanMs: now + hanGiay * 1000, daCham: false, vaiTro: vt };
      if (LA_THU) window.__khoGia = window.__tdKhoGia = { dap: qId => (cauGia && cauGia.cau.id === qId ? cauGia.dapAnDung : null) };
      return { cau, conGiay: hanGiay, hanGiay, hoiChieuGiay, vaiTro: vt };
    },
    async cham(cau, chon) {
      const vt = tran.vaiTro(benTaId) || (cauGia && cauGia.vaiTro) || "cong";
      if (!be.laGia && window.kcGoiRpc && be.maPhien) {
        const kq = await window.kcGoiRpc("kc_dt_td_cham_cau", {
          p_ten: be.ten,
          p_ma_phien: be.maPhien,
          p_ma_tran: maTranKhoa,
          p_ma_luot: cau.maLuot,
          p_chon: Number.isInteger(chon) ? chon : null,
          p_vai_tro: vt,
          p_trong_cua_so: true
        });
        if (!kq || !kq.thanhCong) throw new Error((kq && kq.ma) || "mang");
        return kq;
      }
      const now = performance.now();
      const hanGiay = (chTranDau.hoiDap && chTranDau.hoiDap.hanGiay) || 15;
      const hoiChieuGiay = (chTranDau.hoiDap && chTranDau.hoiDap.hoiChieuGiay) || 3;
      const hetGio = chon == null || (cauGia && now > cauGia.hanMs + 1500);
      const dapAnDung = cauGia ? cauGia.dapAnDung : 0;
      const dung = !hetGio && Number.isInteger(chon) && chon === dapAnDung;
      if (cauGia) cauGia.daCham = true;
      chamLucGia = now;
      const roll = Math.random();
      const hieuUng = HIEU_UNG ? HIEU_UNG.tinh({ vaiTro: vt, trongCuaSo: true, dung, hetGio, xacSuatTung: roll }, chTranDau) : [];
      return { thanhCong: true, dung, hetGio, dapAnDung, vaiTro: vt, trongCuaSo: true, roll, hieuUng, hoiChieuGiay, hanGiay };
    }
  };

  const bangTran = taoBangTran({
    mayChu: {},
    be,
    ch: chTranDau.hoiDap || { hanGiay: 15, hoiChieuGiay: 3 },
    nguonRieng: () => nguonHoiDap,
    conTran: () => !tran.ketQua(),
    khiHien: () => {
      const bangEl = document.querySelector(".d3BangHoi");
      if (!bangEl || bangEl.hidden) return;
      const tam = tamGiaoChienTa();
      const p = cam.chieu(tam.x, 1, tam.z);
      const topBang = bangEl.getBoundingClientRect().top;
      if (p.y > topBang - 36) cam.keoMh(0, -(p.y - (topBang - 54)));
    },
    khiXong: kq => {
      if (!kq) return;
      if (kq.hetGio) { baoNgan("⌛ Hết giờ trả lời"); return; }
      const dsHu = Array.isArray(kq.hieuUng) ? kq.hieuUng : [];
      if (!dsHu.length) {
        baoNgan(kq.dung ? "✓ Đúng!" : "✗ Chưa đúng");
        return;
      }
      const tam = tamGiaoChienTa();
      const kn = PHEP && boPhepTuong.length ? PHEP.chon(boPhepTuong, (chTranDau.phep && chTranDau.phep.chon) || {}, Math.random) : null;
      const hu = PHEP && kn ? PHEP.hieuUng(kn) : null;
      const dsSk = HIEU_UNG ? HIEU_UNG.taoSuKienTran(benTaId, dsHu, { phepChon: hu, x: tam.x, z: tam.z }) : [];
      dsSk.forEach(sk => guiNgay(sk));

      // Diễn 3D phép hoặc hiệu ứng khiên
      if (dsHu[0].kieu === "tung_phep" && hu) {
        const tl = tt.dsDonVi.find(u => u.hp > 0 && u.ben === benTaId && u.loai === "thu_linh");
        const nguoi = PHEP ? PHEP.nguoiTung({ tl: tl ? { x: tl.xm / DON_VI_O, z: tl.zm / DON_VI_O, ranh: true } : null, tam, ch: chTranDau.phep }) : "hu_anh";
        phep3d.tung({
          nguoi,
          dvTl: null,
          tam,
          quai: () => {
            const dich = tt.dsDonVi.find(u => u.hp > 0 && u.ben !== benTaId);
            return dich ? { x: dich.xm / DON_VI_O, z: dich.zm / DON_VI_O } : { x: tam.x + 1, z: tam.z + 1 };
          },
          linh: () => tt.dsDonVi.filter(u => u.hp > 0 && u.ben === benTaId).map(u => ({ x: u.xm / DON_VI_O, z: u.zm / DON_VI_O })),
          kn: kn || { ten: "Hiệu Lệnh" },
          hu
        });
        baoNgan("✨ " + (kn ? kn.ten : "Tung phép"));
      } else if (dsHu[0].loaiPhep === "tang_thu") {
        phep3d.tung({
          nguoi: "hu_anh", tam, quai: null,
          linh: () => tt.dsDonVi.filter(u => u.hp > 0 && u.ben === benTaId).map(u => ({ x: u.xm / DON_VI_O, z: u.zm / DON_VI_O })),
          kn: { ten: "🛡️ +25% Thủ" },
          hu: { kieu: "tang_thu", heSo: 0.75, giay: dsHu[0].giay || 8, hinh: "khien", mau: "#72c4ff" }
        });
        baoNgan("🛡️ Tăng thủ +" + Math.round((dsHu[0].tang || 0.25) * 100) + "%");
      } else if (dsHu[0].loaiPhep === "giam_thu") {
        baoNgan("⚠️ Giảm thủ −" + Math.round((dsHu[0].giam || 0.15) * 100) + "%");
      }
    }
  });

  $("tdNutHoi").addEventListener("click", () => {
    bangTran.mo(benTaId);
  });

  // Cập nhật bong bóng ❓ trên cụm giao chiến
  function capNhatNutHoi() {
    const nut = $("tdNutHoi");
    const vt = tran.vaiTro(benTaId);
    const btTrangThai = bangTran.trangThai();
    if (!vt || tran.ketQua()) {
      nut.hidden = true;
      return;
    }
    nut.hidden = false;
    nut.className = "d3NutHoi " + vt + (btTrangThai.hoiChieu > 0 ? " cho" : "");
    nut.innerHTML = "❓<small>" + (vt === "cong" ? "⚔️" : "🛡️") + "</small>";
    const tam = tamGiaoChienTa();
    const p = cam.chieu(tam.x, 2.1, tam.z);
    const w = window.innerWidth, h = window.innerHeight;
    nut.style.left = Math.max(40, Math.min(w - 40, p.x)) + "px";
    nut.style.top = Math.max(105, Math.min(h - 125, p.y)) + "px";
  }

  // Menu xây cho nông dân
  const CAC_NHA_XAY = ["nha_o", "ruong", "kho_go", "vua_luong_thuc", "trai_bo_binh", "bai_tap_ban", "chuong_ngua", "tram_xa", "tru_ten", "hoc_vien", "den_tho"];
  function taoMenuXay() {
    const m = $("tdMenuXay");
    m.innerHTML = "";
    CAC_NHA_XAY.forEach(loai => {
      const mCt = tran.kinhTe.mauCongTrinh(loai);
      if (!mCt) return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tdNutXay";
      const giaChu = Object.entries(mCt.gia || {}).map(([k, v]) => (k === "go" ? "🪵" : k === "luong_thuc" ? "🍖" : k === "da" ? "🪨" : k === "vang" ? "🟡" : "⛏️") + v).join(" ");
      btn.innerHTML = `<span>${TEN_CT[loai] || loai}</span><small>${giaChu}</small>`;
      btn.addEventListener("click", () => {
        dangDatLoai = loai;
        m.hidden = true;
        baoNgan("Chạm bãi đất trống để xây " + (TEN_CT[loai] || loai));
      });
      m.appendChild(btn);
    });
  }
  taoMenuXay();

  // Thanh dưới (chỉ vẽ lại nút khi chữ ký lựa chọn thay đổi để không nuốt click)
  function capNhatThanhDuoi(ep) {
    const benTa = tt.dsBen.find(b => b.id === benTaId);
    let khoa = "";
    if (dsChonDv.length) {
      const u = timDvTa(dsChonDv[0]);
      khoa = u ? ("dv:" + dsChonDv.length + ":" + u.loai + ":" + cheDoLenh + ":" + (benTa ? benTa.thoiKy : "")) : "trong";
    } else if (ctChonId) {
      const c = tt.dsCongTrinh.find(x => x.id === ctChonId && x.hp > 0);
      khoa = c ? ("ct:" + c.id + ":" + c.loai + ":" + (c.xong ? 1 : 0) + ":" + c.hangSinh.length + ":" + (benTa && benTa.nangCapBanDo ? 1 : 0)) : "trong";
    } else {
      khoa = "trong";
    }

    // Luôn cập nhật con số HP / tiến độ nhẹ nhàng
    if (dsChonDv.length) {
      const u = timDvTa(dsChonDv[0]);
      if (u) {
        $("tdBangAnh").textContent = u.loai === "nong_dan" ? "🧑‍🌾" : u.loai === "thu_linh" ? "👑" : u.loai === "cung_binh" ? "🏹" : u.loai === "ki_binh" ? "🐎" : "🛡️";
        $("tdBangTen").textContent = dsChonDv.length > 1 ? (dsChonDv.length + " đơn vị") : (TEN_DV[u.loai] || u.loai);
        $("tdBangDong").hidden = false;
        $("tdBangDong").textContent = "❤️ " + Math.ceil(u.hp) + "/" + u.toiDa;
        $("tdBangMuc").hidden = false;
        $("tdBangMucDay").style.width = Math.round(100 * u.hp / Math.max(1, u.toiDa)) + "%";
      }
    } else if (ctChonId) {
      const c = tt.dsCongTrinh.find(x => x.id === ctChonId && x.hp > 0);
      if (c) {
        $("tdBangAnh").textContent = c.loai === "leu" ? "🏰" : "🏛️";
        $("tdBangTen").textContent = TEN_CT[c.loai] || c.loai;
        $("tdBangDong").hidden = false;
        $("tdBangDong").textContent = c.xong ? ("❤️ " + Math.ceil(c.hp) + "/" + c.toiDa) : ("🔨 " + Math.round((c.tienDo || 0) * 100) + "%");
        $("tdBangMuc").hidden = false;
        $("tdBangMucDay").style.width = Math.round(100 * c.hp / Math.max(1, c.toiDa)) + "%";
      }
    } else {
      $("tdBangAnh").textContent = "⚔️";
      $("tdBangTen").textContent = "Thách đấu";
      $("tdBangDong").hidden = true;
      $("tdBangMuc").hidden = true;
    }

    if (!ep && khoa === khoaThanhDuoi) return;
    khoaThanhDuoi = khoa;

    const oLenh = $("tdLenhRieng");
    oLenh.innerHTML = "";
    const themNut = (nhan, fn, nhanPressed) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "d3Nut";
      if (nhanPressed != null) b.setAttribute("aria-pressed", String(nhanPressed));
      b.textContent = nhan;
      b.addEventListener("click", fn);
      oLenh.appendChild(b);
    };

    if (dsChonDv.length) {
      const ds = dsChonDv.map(timDvTa).filter(Boolean);
      const coDan = ds.some(u => u.loai === "nong_dan");
      if (coDan) {
        themNut("🔨 Xây nhà", () => { $("tdMenuXay").hidden = !$("tdMenuXay").hidden; });
      }
      themNut("⚔️ Tiến đánh", () => {
        cheDoLenh = cheDoLenh === "tien_danh" ? null : "tien_danh";
        capNhatThanhDuoi(true);
      }, cheDoLenh === "tien_danh");
      themNut("🛡️ Giữ", () => {
        guiNgay({ kieu: "giu", ben: benTaId, dsDv: dsChonDv.slice() });
        cheDoLenh = null;
      });
      themNut("🏠 Về", () => {
        guiNgay({ kieu: "ve", ben: benTaId, dsDv: dsChonDv.slice() });
        cheDoLenh = null;
      });
    } else if (ctChonId) {
      const c = timCtTa(ctChonId);
      if (c && c.xong) {
        if (c.loai === "leu") {
          themNut("🧑‍🌾 +Dân (25🍖)", () => guiNgay({ kieu: "xep_sinh", ben: benTaId, ctId: c.id, loaiDv: "nong_dan", soLuong: 1 }));
        } else if (c.loai === "hoc_vien" && !danhTatCa && benTa && !benTa.nangCapBanDo) {
          themNut("🗺️ Bản đồ đội", () => guiNgay({ kieu: "nang_cap_ban_do", ben: benTaId, ctId: c.id }));
        } else {
          const m = (cauHinh.congTrinh || {})[c.loai];
          if (m && Array.isArray(m.sinh)) {
            m.sinh.forEach(loaiDv => {
              themNut("➕ " + (TEN_DV[loaiDv] || loaiDv), () => {
                const bt = loaiDv === "ki_binh" && benTa && (benTa.capQuan.ki_binh || 1) >= 2 ? "chien_dau" : null;
                guiNgay({ kieu: "xep_sinh", ben: benTaId, ctId: c.id, loaiDv, bienThe: bt, soLuong: 1 });
              });
              if (loaiDv !== "thay_hoi_mau" && benTa && (benTa.capQuan[loaiDv] || 1) < 3) {
                themNut("⬆️ Cấp " + ((benTa.capQuan[loaiDv] || 1) + 1), () => {
                  guiNgay({ kieu: "nang_cap_quan", ben: benTaId, ctId: c.id, loaiQuan: loaiDv });
                });
              }
            });
          }
        }
      }
    }
  }

  // Cập nhật thanh trên + minimap + kết quả
  function capNhatThanhTren() {
    const benTa = tt.dsBen.find(b => b.id === benTaId);
    if (!benTa) return;
    $("tdGo").textContent = Math.floor(benTa.kho.go || 0);
    $("tdLt").textContent = Math.floor(benTa.kho.luong_thuc || 0);
    $("tdDa").textContent = Math.floor(benTa.kho.da || 0);
    $("tdVang").textContent = Math.floor(benTa.kho.vang || 0);
    $("tdSat").textContent = Math.floor(benTa.kho.sat || 0);
    $("tdSuat").textContent = tran.kinhTe.suatHienCo(benTaId) + "/" + tran.kinhTe.gioiHanSuat(benTaId);
    $("tdVqTa").textContent = tran.vinhQuang.diem(benTaId).tong;
    let maxDich = 0;
    tt.dsBen.forEach(b => {
      if (b.doi !== benTa.doi) maxDich = Math.max(maxDich, tran.vinhQuang.diem(b.id).tong);
    });
    $("tdVqDich").textContent = maxDich;
  }

  function veMinimap() {
    const cv = $("tdMini"), g = cv.getContext("2d");
    const w = cv.width, h = cv.height;
    g.fillStyle = "#0a0e1a";
    g.fillRect(0, 0, w, h);
    const sx = w / tt.rong, sy = h / tt.cao;
    for (let z = 0; z < tt.cao; z += 2) {
      for (let x = 0; x < tt.rong; x += 2) {
        const m = tran.tamNhin.mucO(benTaId, x, z);
        if (m > 0) {
          g.fillStyle = m === 2 ? "#356634" : "#1d3326";
          g.fillRect(x * sx, z * sy, Math.ceil(sx * 2), Math.ceil(sy * 2));
        }
      }
    }
    tt.dsCongTrinh.forEach(c => {
      if (c.hp <= 0) return;
      if (c.ben !== benTaId && !tran.tamNhin.daKhamPhaO(benTaId, c.ox, c.oz)) return;
      g.fillStyle = mauCuaBen[c.ben] || "#fff";
      g.fillRect(c.ox * sx, c.oz * sy, Math.max(3, c.rong * sx), Math.max(3, c.sau * sy));
    });
    tt.dsDonVi.forEach(u => {
      if (u.hp <= 0) return;
      if (u.ben !== benTaId && !tran.tamNhin.thayO(benTaId, u.ox, u.oz)) return;
      g.fillStyle = u.loai === "thu_linh" ? "#ffd36b" : (mauCuaBen[u.ben] || "#fff");
      g.fillRect((u.xm / DON_VI_O) * sx - 1, (u.zm / DON_VI_O) * sy - 1, u.loai === "thu_linh" ? 4 : 2.5, u.loai === "thu_linh" ? 4 : 2.5);
    });
    g.strokeStyle = "#ffffff";
    g.lineWidth = 1.5;
    g.strokeRect(cam.dich.x * sx - 10, cam.dich.z * sy - 10, 20, 20);
  }

  $("tdMini").addEventListener("click", e => {
    const r = $("tdMini").getBoundingClientRect();
    const ox = ((e.clientX - r.left) / r.width) * tt.rong;
    const oz = ((e.clientY - r.top) / r.height) * tt.cao;
    cam.nhinVe(ox, oz);
  });

  // Raycast chạm / nhấp phải / kéo khung chọn quân
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), matPhang = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), diemDat = new THREE.Vector3();
  const diemTrenDat = (cx, cy) => {
    const r = ctx.renderer.domElement.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, cam.camera);
    const hits = ray.intersectObjects(ctx.canh.children, true);
    let tim = null;
    for (let i = 0; i < hits.length; i++) {
      let o = hits[i].object;
      while (o && !o.userData.chon) o = o.parent;
      if (o && o.userData.chon && o.visible) { tim = o.userData.chon; break; }
    }
    const coDat = ray.ray.intersectPlane(matPhang, diemDat);
    return { tim, x: coDat ? diemDat.x : tt.rong / 2, z: coDat ? diemDat.z : tt.cao / 2 };
  };

  function raLenhChoQuan(x, z, tim) {
    if (!dsChonDv.length) return false;
    const benTa = tt.dsBen.find(b => b.id === benTaId);
    if (tim && tim.kieu === "dv") {
      const e = tt.dsDonVi.find(u => u.id === tim.id && u.hp > 0);
      if (e && benTa && e.doi !== benTa.doi) {
        guiNgay({ kieu: "danh", ben: benTaId, dsDv: dsChonDv.slice(), mucTieuDvId: e.id });
        return true;
      }
    }
    if (tim && tim.kieu === "ct") {
      const c = tt.dsCongTrinh.find(k => k.id === tim.id && k.hp > 0);
      if (c) {
        const bDich = tt.dsBen.find(b => b.id === c.ben);
        if (bDich && benTa && bDich.doi !== benTa.doi) {
          guiNgay({ kieu: "danh", ben: benTaId, dsDv: dsChonDv.slice(), mucTieuCtId: c.id });
          return true;
        }
        if (c.ben === benTaId && !c.xong) {
          const dsDan = dsChonDv.filter(id => { const u = timDvTa(id); return u && u.loai === "nong_dan"; });
          if (dsDan.length) { guiNgay({ kieu: "giao_xay", ben: benTaId, dsNongDanId: dsDan, ctId: c.id }); return true; }
        }
        if (c.ben === benTaId && c.loai === "ruong" && c.xong) {
          const dsDan = dsChonDv.filter(id => { const u = timDvTa(id); return u && u.loai === "nong_dan"; });
          if (dsDan.length) { guiNgay({ kieu: "khai_thac", ben: benTaId, dsNongDanId: dsDan, ruongId: c.id }); return true; }
        }
      }
    }
    if (tim && tim.kieu === "nguon") {
      const dsDan = dsChonDv.filter(id => { const u = timDvTa(id); return u && u.loai === "nong_dan"; });
      if (dsDan.length) { guiNgay({ kieu: "khai_thac", ben: benTaId, dsNongDanId: dsDan, nguonId: tim.id }); return true; }
    }
    const kieu = cheDoLenh === "tien_danh" ? "tien_danh" : "di";
    guiNgay({ kieu, ben: benTaId, dsDv: dsChonDv.slice(), x, z });
    cheDoLenh = null;
    return true;
  }

  cam.khiCham(e => {
    const { tim, x, z } = diemTrenDat(e.clientX, e.clientY);
    if (dangDatLoai) {
      const ox = Math.max(1, Math.min(tt.rong - 4, Math.floor(x)));
      const oz = Math.max(1, Math.min(tt.cao - 4, Math.floor(z)));
      const dsDan = dsChonDv.filter(id => { const u = timDvTa(id); return u && u.loai === "nong_dan"; });
      guiNgay({ kieu: "xay", ben: benTaId, loaiCt: dangDatLoai, ox, oz, dsNongDanId: dsDan });
      dangDatLoai = null;
      return;
    }

    if (tim && tim.kieu === "dv") {
      const uTa = timDvTa(tim.id);
      if (uTa) {
        ctChonId = null;
        const tNow = performance.now();
        if (chamCuoi.id === uTa.id && tNow - chamCuoi.luc < 380) {
          dsChonDv = tt.dsDonVi.filter(k => k.hp > 0 && k.ben === benTaId && k.loai === uTa.loai).map(k => k.id);
        } else if (chonNhieu || e.shiftKey) {
          const i = dsChonDv.indexOf(uTa.id);
          if (i >= 0) dsChonDv.splice(i, 1); else dsChonDv.push(uTa.id);
        } else {
          dsChonDv = [uTa.id];
        }
        chamCuoi = { id: uTa.id, luc: tNow };
        capNhatThanhDuoi(true);
        return;
      }
    }

    if (tim && tim.kieu === "ct" && timCtTa(tim.id) && !dsChonDv.length) {
      ctChonId = tim.id;
      capNhatThanhDuoi(true);
      return;
    }

    if (dsChonDv.length && !chonNhieu) {
      if (raLenhChoQuan(x, z, tim)) { capNhatThanhDuoi(true); return; }
    }

    if (tim && tim.kieu === "ct" && timCtTa(tim.id)) {
      dsChonDv = [];
      ctChonId = tim.id;
      capNhatThanhDuoi(true);
      return;
    }

    dsChonDv = [];
    ctChonId = null;
    $("tdMenuXay").hidden = true;
    capNhatThanhDuoi(true);
  });

  ctx.renderer.domElement.addEventListener("contextmenu", e => {
    e.preventDefault();
    if (dangDatLoai) { dangDatLoai = null; return; }
    if (dsChonDv.length) {
      const { tim, x, z } = diemTrenDat(e.clientX, e.clientY);
      raLenhChoQuan(x, z, tim);
    } else {
      dsChonDv = [];
      ctChonId = null;
      capNhatThanhDuoi(true);
    }
  });

  const khungEl = $("tdKhungChon");
  cam.khiKhung((x0, y0, x1, y1, xong) => {
    const l = Math.min(x0, x1), t = Math.min(y0, y1), w = Math.abs(x1 - x0), h = Math.abs(y1 - y0);
    if (!xong) {
      khungEl.hidden = false;
      Object.assign(khungEl.style, { left: l + "px", top: t + "px", width: w + "px", height: h + "px" });
      return;
    }
    khungEl.hidden = true;
    const dChon = [];
    tt.dsDonVi.forEach(u => {
      if (u.hp <= 0 || u.ben !== benTaId) return;
      const p = cam.chieu(u.xm / DON_VI_O, 0.5, u.zm / DON_VI_O);
      if (p.x >= l && p.x <= l + w && p.y >= t && p.y <= t + h) dChon.push(u);
    });
    const chiLinh = dChon.filter(u => u.loai !== "nong_dan");
    dsChonDv = (chiLinh.length ? chiLinh : dChon).map(u => u.id);
    if (dsChonDv.length) ctChonId = null;
    capNhatThanhDuoi(true);
  });

  // Các nút nhanh dưới sân + cài đặt
  const khiChonNhieu = () => {
    chonNhieu = !chonNhieu;
    $("tdChonNhieu").setAttribute("aria-pressed", String(chonNhieu));
  };
  const khiChonHetQuan = () => {
    dsChonDv = tt.dsDonVi.filter(u => u.hp > 0 && u.ben === benTaId && u.loai !== "nong_dan").map(u => u.id);
    ctChonId = null;
    capNhatThanhDuoi(true);
  };
  const khiVeNha = () => {
    const nc = tt.dsCongTrinh.find(c => c.ben === benTaId && c.hp > 0 && c.loai === "leu") || tt.dsCongTrinh.find(c => c.ben === benTaId && c.hp > 0);
    if (nc) cam.nhinVe(nc.ox + 1, nc.oz + 1);
  };
  const khiNutCaiDat = () => { $("tdHopCaiDat").hidden = !$("tdHopCaiDat").hidden; };
  const khiDoiDoHoa = () => {
    cheDoDoHoa = cheDoDoHoa === "nhe" ? "dep" : "nhe";
    luuDoHoa(cheDoDoHoa);
    $("tdNutDoHoa").textContent = "✨ Đồ họa: " + (cheDoDoHoa === "nhe" ? "Nhẹ" : "Đẹp");
  };
  const khiDauHang = () => {
    $("tdHopCaiDat").hidden = true;
    guiNgay({ kieu: "dau_hang", ben: benTaId });
  };
  const khiVePhong = () => {
    if (coMang) {
      hienSanhPhong();
      return;
    }
    if (tranHien) tranHien.huy();
    $("tdSan").hidden = true;
    $("tdPhong").hidden = false;
    document.body.className = "tdCheDoPhong";
    document.body.classList.remove("d3DangHoi");
  };

  $("tdChonNhieu").onclick = khiChonNhieu;
  $("tdChonHetQuan").onclick = khiChonHetQuan;
  $("tdVeNha").onclick = khiVeNha;
  $("tdNutCaiDat").onclick = khiNutCaiDat;
  $("tdNutDoHoa").textContent = "✨ Đồ họa: " + (cheDoDoHoa === "nhe" ? "Nhẹ" : "Đẹp");
  $("tdNutDoHoa").onclick = khiDoiDoHoa;
  $("tdNutDauHang").onclick = khiDauHang;
  $("tdNutVePhong").onclick = khiVePhong;
  $("tdDauLai").onclick = () => {
    if (coMang) {
      taoPhongQuaMang({ mon: phong.mon, cheDoThang: phong.cheDoThang });
      return;
    }
    moSanTran();
  };

  // Kết xuất kết thúc trận (xoá trạng thái sau Thách đấu)
  function hienKetQua(kq) {
    if (coMang && !daGuiKetThuc && phong.id) {
      daGuiKetThuc = true;
      ketNoiPhong.ketThuc(phong.id, {
        tick: tran.tick(),
        trangThai: kq && kq.trangThai,
        doiThang: kq ? kq.doiThang : null,
        bamTrangThai: PHONG_TD ? PHONG_TD.tinhBamTrangThai(tran) : ""
      }).catch(() => {});
    }
    const benTa = tt.dsBen.find(b => b.id === benTaId);
    const taThang = kq && benTa && kq.doiThang === benTa.doi;
    $("tdKqTieuDe").textContent = kq.trangThai === "hoa" ? "🤝 Hòa trận!" : (taThang ? "🏆 Chiến thắng!" : "⚔️ Trận kết thúc");
    $("tdKqLyDo").textContent = (kq.cheDoThang === "vinh_quang" ? "Vinh quang" : "Chinh phục") + " · " + (kq.phut || 0) + " phút" + (congBangHieuLuc ? " · ⚖️ Công bằng" : "");
    const bang = $("tdKqBang");
    bang.innerHTML = "";
    tt.dsBen.forEach(b => {
      const dong = document.createElement("div");
      dong.className = "tdKqDong";
      const d = (kq.vinhQuang && kq.vinhQuang[b.id]) || { tong: 0 };
      const icon = b.id === benTaId ? "👑 " : (b.laMay ? "🤖 " : "👤 ");
      const nhanDoi = b.doi >= 10 ? "Tự do" : ("Đội " + b.doi);
      dong.innerHTML = `<span>${icon}${b.ten || ("Bên " + b.id)} (${nhanDoi})</span><b>🏆 ${d.tong}</b>`;
      bang.appendChild(dong);
    });
    $("tdKetQua").hidden = false;
    $("tdNutHoi").hidden = true;
    bangTran.dong();
  }

  // Xử lý hiệu ứng hình ảnh cho các sự kiện từ dt_tran_tgt
  function xuLySuKien3d(sk) {
    if (sk.kieu === "danh_dv" || sk.kieu === "tru_ban") {
      const dich = tt.dsDonVi.find(u => u.id === sk.dichDvId);
      if (!dich || !tran.tamNhin.thayO(benTaId, dich.ox, dich.oz)) return;
      if (sk.kieu === "tru_ban") {
        const c = tt.dsCongTrinh.find(k => k.id === sk.nguonCtId);
        if (c) muiTen.ban({ x: c.ox + c.rong / 2, y: 2.0, z: c.oz + c.sau / 2 }, { x: dich.xm / DON_VI_O, y: 0.6, z: dich.zm / DON_VI_O }, 0.35);
      } else {
        const ng = tt.dsDonVi.find(u => u.id === sk.nguonDvId);
        if (ng && (ng.loai === "cung_binh" || ng.loai === "xe_ban_da")) {
          muiTen.ban({ x: ng.xm / DON_VI_O, y: 0.9, z: ng.zm / DON_VI_O }, { x: dich.xm / DON_VI_O, y: 0.6, z: dich.zm / DON_VI_O }, 0.35);
        }
      }
    } else if (sk.kieu === "ket_thuc") {
      hienKetQua(sk);
    }
  }

  // Vòng tick cố định 100 ms + vòng đồng bộ mạng + vòng vẽ Three.js
  dongBoToanBo3d();
  capNhatThanhTren();
  capNhatThanhDuoi(true);
  veMinimap();

  let daHuy = false;
  async function dongBoTuMayChu() {
    if (!coMang || daHuy || tran.ketQua() || dangDongBo || !phong.id) return;
    if (giaLapMatMang) {
      if ($("tdTrangThaiMang")) $("tdTrangThaiMang").hidden = false;
      return;
    }
    dangDongBo = true;
    try {
      const kq = await ketNoiPhong.dongBo(phong.id, sauStt);
      if (!kq || !kq.thanhCong) {
        if ($("tdTrangThaiMang")) $("tdTrangThaiMang").hidden = false;
        return;
      }
      if ($("tdTrangThaiMang")) $("tdTrangThaiMang").hidden = true;
      if (Array.isArray(kq.dsSuKien)) {
        for (let i = 0; i < kq.dsSuKien.length; i++) {
          const ev = kq.dsSuKien[i];
          if (ev.stt > sauStt) {
            sauStt = ev.stt;
            tran.guiSuKien(Object.assign({}, ev.duLieu || {}, { tick: ev.tick, ben: ev.ben }), true);
          }
        }
      }
      tickAnToan = Math.max(tickAnToan, Number(kq.tickAnToan) || 0);
      sanSangChayTick = true;
      if (kq.trangThai === "ket_thuc" && kq.ketQua && !tran.ketQua() && tran.tick() >= tickAnToan) {
        hienKetQua(Object.assign({ phut: Math.round((tran.tick() * tran.nhipMs()) / 60000), vinhQuang: {} }, kq.ketQua));
      }
    } catch (e) {
      if ($("tdTrangThaiMang")) $("tdTrangThaiMang").hidden = false;
    } finally {
      dangDongBo = false;
    }
  }

  if (coMang) dongBoTuMayChu();
  const boDongBo = coMang ? setInterval(dongBoTuMayChu, 350) : null;

  const boTick = setInterval(() => {
    if (daHuy || tran.ketQua()) return;
    let soBuoc = 1;
    if (coMang) {
      if (!sanSangChayTick) return;
      const conLai = tickAnToan - tran.tick();
      if (conLai <= 0) return;
      soBuoc = Math.min(15, conLai);
    }
    for (let i = 0; i < soBuoc; i++) {
      if (tran.ketQua()) break;
      boMay.buocTick(true);
      const dsSk = tran.buocMotTick();
      dsSk.forEach(xuLySuKien3d);
    }
    dongBoSuongMang();
    veSuong.capNhat();
    dongBoToanBo3d();
    capNhatThanhTren();
    capNhatThanhDuoi(false);
    veMinimap();
  }, tran.nhipMs());

  ctx.moiKhung(dt => {
    for (let i = dangMoDan.length - 1; i >= 0; i--) {
      const m = dangMoDan[i];
      m.con -= dt;
      if (m.con <= 0) {
        ctx.canh.remove(m.nhom);
        dangMoDan.splice(i, 1);
      } else {
        m.nhom.scale.y = Math.max(0.05, m.con);
      }
    }
    capNhatNutHoi();
  });
  ctx.batDau(cam.camera);

  tranHien = {
    huy() {
      daHuy = true;
      clearInterval(boTick);
      if (boDongBo) clearInterval(boDongBo);
      clearTimeout(tbTimer);
      $("tdThongBao").hidden = true;
      if ($("tdTrangThaiMang")) $("tdTrangThaiMang").hidden = true;
      window.removeEventListener("resize", khiResize);
      if (bangTran.huy) bangTran.huy(); else bangTran.dong();
      try { ctx.renderer.setAnimationLoop(null); ctx.renderer.dispose(); } catch (e) { /* bỏ qua */ }
      oCanh.innerHTML = "";
    }
  };

  // Móc kiểm thử cho kịch bản Chrome (không ảnh hưởng sản phẩm thật)
  window.__tdTest = {
    tick: () => tran.tick(),
    vaiTro: () => tran.vaiTro(benTaId),
    monChon: () => phong.mon,
    trangThai: () => tran.trangThai(),
    bangHoi: () => bangTran.trangThai(),
    mocBang: () => bangTran.moc,
    nutHoiHien: () => !$("tdNutHoi").hidden,
    bamNutHoi: () => { if (!$("tdNutHoi").hidden) $("tdNutHoi").click(); },
    bamTrangThai: () => (PHONG_TD ? PHONG_TD.tinhBamTrangThai(tran) : ""),
    benTaId: () => benTaId,
    coMang: () => coMang,
    congBang: () => congBangHieuLuc,
    tickAnToan: () => tickAnToan,
    tenTaiKhoan: () => be.ten,
    giaLapMatMang: bat => {
      giaLapMatMang = !!bat;
      if ($("tdTrangThaiMang")) $("tdTrangThaiMang").hidden = !giaLapMatMang;
    },
    // Đẩy quân hai bên ra giữa bản đồ (xa tầm bắn 6 ô của Nhà chính) để kích hoạt giao chiến thật theo vai Công / Thủ
    epGiaoChien(vai) {
      const ta = tt.dsDonVi.find(u => u.hp > 0 && u.ben === benTaId && u.loai !== "nong_dan");
      const dich = tt.dsDonVi.find(u => u.hp > 0 && u.ben !== benTaId && u.loai !== "nong_dan")
        || tt.dsDonVi.find(u => u.hp > 0 && u.ben !== benTaId);
      if (!ta || !dich) return false;
      const tamX = Math.floor(tt.rong / 2), tamZ = Math.floor(tt.cao / 2);
      const datViTri = (u, xO, zO) => {
        u.xm = Math.floor(xO * DON_VI_O);
        u.zm = Math.floor(zO * DON_VI_O);
        u.ox = Math.floor(u.xm / DON_VI_O);
        u.oz = Math.floor(u.zm / DON_VI_O);
        u.lenh = null;
      };
      datViTri(ta, tamX - 0.45, tamZ);
      datViTri(dich, tamX + 0.45, tamZ);
      const tNay = tran.tick();
      if (vai === "thu") {
        ta.tiepDanhTick = tNay + 10;
        dich.tiepDanhTick = tNay;
        dich.daKhoiNhip = true;
        guiNgay({ kieu: "danh", ben: dich.ben, dsDv: [dich.id], mucTieuDvId: ta.id });
      } else {
        dich.tiepDanhTick = tNay + 10;
        ta.tiepDanhTick = tNay;
        ta.daKhoiNhip = true;
        guiNgay({ kieu: "danh", ben: benTaId, dsDv: [ta.id], mucTieuDvId: dich.id });
      }
      const mapNc = {};
      tt.dsBen.forEach(b => { mapNc[b.id] = !!b.nangCapBanDo; });
      tran.tamNhin.capNhat(tt.dsDonVi, tt.dsCongTrinh, mapNc);
      dongBoSuongMang();
      veSuong.capNhat();
      dongBoToanBo3d();
      cam.nhinVe(tamX, tamZ);
      return true;
    }
  };
}
// 08/12/2026 21:48 - BƯỚC: TC_D12C5d (ghép phòng 2-8 bên qua mạng + đồng bộ tickTre + ⚖️ Công bằng Q19)
