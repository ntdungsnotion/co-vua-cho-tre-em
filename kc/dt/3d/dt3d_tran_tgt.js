// ================================================================
// FILE: dt/3d/dt3d_tran_tgt.js  (ES module)
// CHỨC NĂNG: SẢNH PHÒNG TRỰC TUYẾN, PHÒNG TẠO BẢN ĐỒ KIỂU AOE & ĐIỀU PHỐI TRẬN (TC_D12C5b3):
//            - Tách riêng hoàn toàn khỏi Thung Lũng Khởi Đầu (dt_thung_lung.html).
//            - Sảnh phòng trực tuyến (#tdSanhPhong): tạo phòng, vào bằng mã, danh sách phòng đang mở,
//              tự nối lại phòng / trận dở nếu tải lại trang.
//            - Phòng Tạo bản đồ: chọn Chủ đề thách đấu (môn học, KHÔNG chọn lớp), chế độ thắng,
//              cờ ⚖️ Công bằng (Q19: tối đa 8 bên), bảng 8 dòng Người chơi + Computer, ✅ Sẵn sàng / ▶ Bắt đầu.
//            - Sân 3D: gọi TRỰC TIẾP khoiDongTheGioi3D (dt3d_thu.js) + dt_may_chu_td.js + dt_ban_do_ngau_nhien.js
//              trên bản đồ ngẫu nhiên không mọc lại, quái lang thang, AI máy, đồng bộ nhiều máy (xử thua rớt
//              mạng > 60s), bảng hỏi đáp ❓ lọc 100% theo môn, minimap và kết quả trận.
// BƯỚC: TC_D12C5b3 - NGÀY: 10/12/2026 21:12
// ================================================================
import { taoBangTran } from "./dt3d_bang_tran.js";
import { khoiDongTheGioi3D } from "./dt3d_thu.js";

const $ = id => document.getElementById(id);
const duongDan = p => new URL(p, import.meta.url).href;
const params = new URLSearchParams(location.search);
const LA_THU = params.has("thu");
const CO_MANG_PARAM = params.has("mang");

const BAN_DO_NN = window.KC_DT_BAN_DO_NGAU_NHIEN;
const MAY_CHU_TD = window.KC_DT_MAY_CHU_TD;
const MAU_PHE = window.KC_DT_MAU_PHE;
const PHONG_TD = window.KC_DT_PHONG_TD;
const CO_VAN = window.KC_DT_CO_VAN;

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
  const NV = window.KC_NV;
  const ghepHoSo = (ten, chungLoai, gioi) => {
    const daLuu = ten && window.KC_NV_HO_SO ? window.KC_NV_HO_SO.doc(ten) : null;
    if (daLuu && NV) return NV.chuanHoa(daLuu);
    return NV ? NV.chuanHoa({ chungLoai: chungLoai || "nhan", gioi: gioi || "nam" }) : { chungLoai: chungLoai || "nhan", gioi: gioi || "nam" };
  };
  const tenThuParam = LA_THU ? String(params.get("ten") || "").trim() : "";
  if (tenThuParam) {
    const cl = tenThuParam === "thu-admin" ? "quy" : "nhan";
    return {
      ten: tenThuParam,
      maPhien: "",
      tenThuLinh: tenThuParam === "thu-admin" ? "Admin" : (tenThuParam === "thu" ? "Thủ lĩnh Thu" : tenThuParam),
      chungLoai: cl,
      gioi: "nam",
      hoSo: ghepHoSo(tenThuParam, cl, "nam"),
      lop: 3,
      thoiKy: "do_da",
      laGia: true
    };
  }
  let phien = null;
  if (window.KC_PHIEN && typeof window.KC_PHIEN.doc === "function") phien = window.KC_PHIEN.doc();
  else {
    try {
      const ss = sessionStorage.getItem("coVuaTaiKhoanDangNhap");
      phien = JSON.parse(ss || localStorage.getItem("coVuaTaiKhoanDangNhap") || "null");
    } catch (e) { phien = null; }
  }
  const gia = LA_THU || (function () { try { return sessionStorage.getItem("kc_dt_may_chu_gia") === "1"; } catch (e) { return false; } })();
  if (phien && phien.tenDangNhap) {
    const td = window.KC_DT_TIEN_DO ? window.KC_DT_TIEN_DO.doc(phien.tenDangNhap) : null;
    if (td) {
      const hoSo = ghepHoSo(phien.tenDangNhap, td.chungLoai, td.gioi);
      return {
        ten: phien.tenDangNhap,
        maPhien: phien.maPhien || "",
        tenThuLinh: td.tenThuLinh || phien.tenDangNhap,
        chungLoai: td.chungLoai || "nhan",
        gioi: td.gioi || (hoSo && hoSo.gioi) || "nam",
        hoSo,
        lop: td.lop || 3,
        thoiKy: td.thoiKy || "do_da",
        laGia: gia
      };
    }
    if (gia) {
      return { ten: phien.tenDangNhap, maPhien: phien.maPhien || "", tenThuLinh: "Thủ lĩnh", chungLoai: "nhan", gioi: "nam", hoSo: ghepHoSo(null, "nhan", "nam"), lop: 3, thoiKy: "do_da", laGia: true };
    }
  }
  if (gia) {
    return { ten: "khach", maPhien: "", tenThuLinh: "Gióng", chungLoai: "nhan", gioi: "nam", hoSo: ghepHoSo(null, "nhan", "nam"), lop: 3, thoiKy: "do_da", laGia: true };
  }
  return null;
}

if (window.KC_DT_CAU_HINH && typeof window.KC_DT_CAU_HINH.chanNeuKhoa === "function") {
  if (await window.KC_DT_CAU_HINH.chanNeuKhoa()) await new Promise(() => {});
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
  ? PHONG_TD.taoKetNoi({
    be,
    laGia: be.laGia,
    dungKenhLocal: CO_MANG_PARAM,
    rotMangThuaGiay: (chTranDau.tran && chTranDau.tran.rotMangThuaGiay) || 60,
    coVanHetNhipGiay: (chTranDau.coVan && chTranDau.coVan.hetNhipGiay) || 20,
    coVanSoLanNoiLai: (chTranDau.coVan && chTranDau.coVan.soLanNoiLai != null) ? chTranDau.coVan.soLanNoiLai : 1,
    coVanCapMacDinh: (chTranDau.coVan && chTranDau.coVan.capMacDinh) || "trung",
    hoiChieuGiay: (chTranDau.hoiDap && chTranDau.hoiDap.hoiChieuGiay) || 3
  })
  : { coMang: false };
let choPhepCoVanMinh = CO_VAN && typeof CO_VAN.docChoPhep === "function" ? CO_VAN.docChoPhep() : true;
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

const NHAN_CO_BD = { nho: "🗺️ Nhỏ", trung_binh: "🗺️ Trung bình", lon: "🗺️ Lớn" };
const chuanCoBanDo = v => (v === "trung_binh" || v === "lon" ? v : "nho");

const phong = {
  id: null,
  maPhong: "",
  chuPhong: chuanTen(be.ten),
  trangThai: "cho",
  mon: "tat_ca",
  cheDoThang: "vinh_quang",
  coBanDo: "nho",
  congBang: false,
  hatGiong: null,
  tickTre: 10,
  nhipMs: 100,
  laChuPhong: params.get("tham_gia") !== "1",
  daSanSang: false,
  dsGhe: [
    { kieu: "chu_phong", ten: chuanTen(be.ten), tenHienThi: be.tenThuLinh || be.ten, toc: be.chungLoai || "nhan", doi: "1", mauIdx: 0, sanSang: true, congBang: false, choPhepCoVan: choPhepCoVanMinh },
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
let phienSan = 0, dangMoSan = false, dangBatDau = false, phongMoId = null;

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
  phong.coBanDo = chuanCoBanDo(p.coBanDo);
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
    bd: phong.coBanDo, cb: phong.congBang, cp: phong.chuPhong, ghe: phong.dsGhe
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

function veCoBanDo() {
  document.querySelectorAll("#tdCoBanDo .tdChip").forEach(btn => {
    btn.setAttribute("aria-pressed", String(btn.dataset.coBanDo === phong.coBanDo));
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

function veCoVanPhong() {
  const chk = $("tdChoPhepCoVan");
  if (!chk) return;
  const gm = gheCuaMinh();
  const bat = coMang && gm && typeof gm.choPhepCoVan === "boolean" ? gm.choPhepCoVan : choPhepCoVanMinh;
  choPhepCoVanMinh = bat !== false;
  chk.checked = choPhepCoVanMinh;
}

function dongBoChoPhepCoVanVaoPhong() {
  if (!coMang || !phong.id) return;
  const gm = gheCuaMinh();
  const luuLocal = CO_VAN && typeof CO_VAN.docChoPhep === "function" ? CO_VAN.docChoPhep() : true;
  if (!luuLocal && gm && gm.choPhepCoVan !== false) {
    choPhepCoVanMinh = false;
    capNhatLenMayChu("cho_phep_co_van", { choPhep: false });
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
  veCoBanDo();
  veCongBang();
  veCoVanPhong();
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
      <div class="tdThePhongPhu">${tenMon} · ${p.cheDoThang === "chinh_phuc" ? "⚔️ Chinh phục" : "🏆 Vinh quang"} · ${NHAN_CO_BD[chuanCoBanDo(p.coBanDo)]} · 👥 ${p.soNguoi} người${p.soMay ? (" + " + p.soMay + " 🤖") : ""}</div>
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
  if (!coMang || dangBatDau || dangMoSan || tranHien) return;
  try {
    const kq = await ketNoiPhong.dsPhong();
    if (dangBatDau || dangMoSan || tranHien || $("tdSanhPhong").hidden) return;
    if (!kq || !kq.thanhCong) {
      $("tdLoiSanh").textContent = dichLoiPhong(kq && kq.ma);
      $("tdLoiSanh").hidden = false;
      return;
    }
    $("tdLoiSanh").hidden = true;
    if (kq.phongDangO) {
      napPhongVaoState(kq.phongDangO);
      if (kq.phongDangO.trangThai === "dang_dau") {
        if (dangBatDau || dangMoSan || tranHien || $("tdSanhPhong").hidden) return;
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
      if ($("tdPhong").hidden || !phong.id || dangBatDau || dangMoSan || tranHien) return;
      try {
        const kq = await ketNoiPhong.layPhong(phong.id);
        if ($("tdPhong").hidden || !phong.id || dangBatDau || dangMoSan || tranHien) return;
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
          bd: chuanCoBanDo(pMoi.coBanDo), cb: !!pMoi.congBang, cp: chuanTen(pMoi.chuPhong), ghe: pMoi.dsGhe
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
    const kq = await ketNoiPhong.taoPhong(tuyChon || { mon: "tat_ca", cheDoThang: "vinh_quang", coBanDo: "nho" });
    if (!kq || !kq.thanhCong || !kq.phong) {
      $("tdLoiSanh").textContent = dichLoiPhong(kq && kq.ma);
      $("tdLoiSanh").hidden = false;
      return;
    }
    moPhongVaoGiaoDien(kq.phong);
    dongBoChoPhepCoVanVaoPhong();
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
    dongBoChoPhepCoVanVaoPhong();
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

  document.querySelectorAll("#tdCoBanDo .tdChip").forEach(btn => {
    btn.addEventListener("click", () => {
      const cheDo = chuanCoBanDo(btn.dataset.coBanDo);
      if (coMang) {
        if (phong.laChuPhong && phong.coBanDo !== cheDo) {
          capNhatLenMayChu("doi_co_ban_do", { coBanDo: cheDo });
        }
        return;
      }
      phong.coBanDo = cheDo;
      veCoBanDo();
    });
  });

  if ($("tdCongBangNut")) {
    $("tdCongBangNut").addEventListener("click", () => {
      if (!coMang) return;
      const gm = gheCuaMinh();
      capNhatLenMayChu("cong_bang", { congBang: !(gm && gm.congBang) });
    });
  }

  if ($("tdChoPhepCoVan")) {
    $("tdChoPhepCoVan").addEventListener("change", () => {
      const bat = !!$("tdChoPhepCoVan").checked;
      choPhepCoVanMinh = CO_VAN && typeof CO_VAN.luuChoPhep === "function" ? CO_VAN.luuChoPhep(bat) : bat;
      const gm = gheCuaMinh();
      if (gm) gm.choPhepCoVan = choPhepCoVanMinh;
      if (coMang && phong.id) capNhatLenMayChu("cho_phep_co_van", { choPhep: choPhepCoVanMinh });
    });
  }

  $("tdSanSang").addEventListener("click", async () => {
    if (coMang) {
      if (phong.laChuPhong) {
        if (dangBatDau || dangMoSan || tranHien) return;
        const kt = PHONG_TD ? PHONG_TD.kiemBatDau(phong.dsGhe) : { ok: true };
        if (!kt.ok) {
          $("tdLoiPhong").textContent = kt.thongBao;
          $("tdLoiPhong").hidden = false;
          return;
        }
        dangBatDau = true;
        dungTatCaPollPhong();
        try {
          const kq = await ketNoiPhong.batDau(phong.id);
          if (!kq || !kq.thanhCong || !kq.phong) {
            dangBatDau = false;
            $("tdLoiPhong").textContent = dichLoiPhong(kq && kq.ma);
            $("tdLoiPhong").hidden = false;
            moPhongVaoGiaoDien();
            return;
          }
          dangBatDau = false;
          napPhongVaoState(kq.phong);
          moSanTran(kq.phong);
        } catch (e) {
          dangBatDau = false;
          $("tdLoiPhong").textContent = "Không bắt đầu được trận, thử lại nhé.";
          $("tdLoiPhong").hidden = false;
          moPhongVaoGiaoDien();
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

const MAU_SAN_HTML = $("tdSan") ? $("tdSan").innerHTML : "";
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
// PHẦN 2: SÂN 3D CHIẾN ĐẤU THỜI GIAN THỰC (CHẠY ENGINE THUNG LŨNG THẬT)
// ================================================================

async function moSanTran(phongTrucTuyen) {
  const idMuc = (phongTrucTuyen && phongTrucTuyen.id) || (coMang ? phong.id : null);
  if (dangMoSan && ((idMuc && phongMoId === idMuc) || (!idMuc && !phongMoId))) return;
  if (phongTrucTuyen) napPhongVaoState(phongTrucTuyen);
  dungTatCaPollPhong();

  const chuan = PHONG_TD
    ? PHONG_TD.chuanHoaDsBen(phong.dsGhe, bangMau, coMang ? phong.congBang : false)
    : null;
  const dsBen = chuan ? chuan.dsBen : [];
  const congBangHieuLuc = chuan ? chuan.congBang : false;

  const doiKhac = new Set(dsBen.map(b => b.doi));
  if (dsBen.length < 2 || doiKhac.size < 2) {
    $("tdLoiPhong").textContent = "Cần ít nhất 2 người chơi ở 2 đội khác nhau mới bắt đầu được.";
    $("tdLoiPhong").hidden = false;
    return;
  }
  $("tdLoiPhong").hidden = true;

  const maPhien = ++phienSan;
  dangMoSan = true;
  phongMoId = idMuc;

  if (tranHien) {
    tranHien.huy();
    tranHien = null;
  }

  document.body.className = "tdCheDoSan";
  document.body.classList.remove("d3DangHoi", "d3TrenGon", "d3DuoiGon");
  $("tdSanhPhong").hidden = true;
  $("tdPhong").hidden = true;
  $("tdSan").hidden = false;
  $("tdKetQua").hidden = true;
  $("tdThongBao").hidden = true;
  if ($("tdNhanCongBang")) $("tdNhanCongBang").hidden = !congBangHieuLuc;
  if ($("tdTrangThaiMang")) $("tdTrangThaiMang").hidden = true;

  const monChonObj = dsMonCo.find(m => m.ma === phong.mon);
  const tenChuDe = phong.mon === "tat_ca"
    ? "🌐 Tất cả"
    : ((monChonObj ? monChonObj.bieuTuong + " " + monChonObj.ten : phong.mon));
  if ($("tdNhanChuDeTren")) $("tdNhanChuDeTren").textContent = tenChuDe;

  const hatParam = Number(params.get("hat"));
  const hatGiong = coMang && phong.hatGiong
    ? Number(phong.hatGiong)
    : (Number.isFinite(hatParam) && hatParam > 0 ? Math.floor(hatParam) : ((Date.now() & 0xffffff) || 17));

  if (!BAN_DO_NN || !MAY_CHU_TD) {
    $("tdLoiPhong").textContent = "Thiếu module bản đồ / máy chủ Thách đấu.";
    $("tdLoiPhong").hidden = false;
    document.body.className = "tdCheDoPhong";
    $("tdSan").hidden = true;
    $("tdPhong").hidden = false;
    return;
  }

  const banDo = BAN_DO_NN.sinhBanDoThachDau({
    hatGiong,
    soBen: dsBen.length,
    coBanDo: phong.coBanDo,
    cauHinhTranDau: chTranDau
  });

  const sbKho = (!be.laGia && window.kcGoiRpc && window.KC_DT_MAY_CHU_SB && be.maPhien)
    ? window.KC_DT_MAY_CHU_SB.taoMayChuSupabase({
        goiRpc: window.kcGoiRpc,
        ten: be.ten,
        maPhien: be.maPhien,
        vung: banDo,
        cauHinh
      })
    : null;

  const mcTd = MAY_CHU_TD.taoMayChuThachDau({
    phong: Object.assign({}, phong, { hatGiong }),
    benMinh: be.ten,
    banDo,
    cauHinh,
    cauHinhTranDau: chTranDau,
    ketNoi: coMang ? ketNoiPhong : null,
    sb: sbKho,
    goiRpc: window.kcGoiRpc,
    tenTaiKhoan: be.ten,
    maPhien: be.maPhien,
    laGia: be.laGia
  });

  let daHuy = false;
  let timerHud = null;
  let tbTimer = null;
  let theGioi = null;
  let bangTran = null;
  let ketQuaDaHien = false;
  let giaLapMatMang = false;

  const baoNgan = chu => {
    const el = $("tdThongBao");
    if (!el || !chu) return;
    el.textContent = chu;
    el.hidden = false;
    clearTimeout(tbTimer);
    tbTimer = setTimeout(() => { if (el) el.hidden = true; }, 2200);
  };

  const huySach = () => {
    if (daHuy) return;
    daHuy = true;
    if (timerHud) { clearInterval(timerHud); timerHud = null; }
    clearTimeout(tbTimer);
    if (bangTran) {
      if (typeof bangTran.huy === "function") bangTran.huy();
      else if (typeof bangTran.dong === "function") bangTran.dong();
      bangTran = null;
    }
    document.querySelectorAll(".d3BangHoi").forEach(el => el.remove());
    try { mcTd.huy(); } catch (e) { /* bỏ qua */ }
    try { if (theGioi && typeof theGioi.huy === "function") theGioi.huy(); } catch (e) { /* bỏ qua */ }
    theGioi = null;
    if (maPhien === phienSan) { dangMoSan = false; phongMoId = null; }
    document.body.classList.remove("d3DangHoi", "d3TrenGon", "d3DuoiGon");
    if ($("tdSan") && MAU_SAN_HTML) $("tdSan").innerHTML = MAU_SAN_HTML;
    window.__tdTest = { monChon: () => phong.mon, nutHoiHien: () => false, bangHoi: () => ({ mo: false }) };
  };

  tranHien = { huy: huySach };

  const vePhong = () => {
    huySach();
    tranHien = null;
    if (coMang) {
      hienSanhPhong();
      return;
    }
    $("tdSan").hidden = true;
    $("tdPhong").hidden = false;
    document.body.className = "tdCheDoPhong";
    veToanBoPhong();
  };

  const nutCaiDat = [
    {
      id: "tdNutDauHang",
      nhan: "🏳️ Đầu hàng",
      nguy: true,
      khiBam: async () => {
        const res = await mcTd.dauHang();
        if (res && res.ketQua) hienKetQua(res.ketQua);
      }
    },
    {
      id: "tdNutVePhong",
      nhan: "🗺️ Về Tạo bản đồ",
      khiBam: vePhong
    },
    {
      id: "tdNutVeSanhChinh",
      nhan: "← Về sảnh Đấu Trường",
      khiBam: () => {
        huySach();
        location.href = "dautruongtrithuc.html";
      }
    }
  ];

  const chTd3d = Object.assign({}, cauHinh, {
    banDo: Object.assign({}, cauHinh.banDo || {}, { chuKyGui: 1.2 }),
    quan: Object.assign({}, cauHinh.quan || {}, {
      danhQuan: Object.assign({}, (cauHinh.quan && cauHinh.quan.danhQuan) || {}, { xemGiay: 0.8 })
    })
  });
  try {
    theGioi = await khoiDongTheGioi3D({
      cheDo: "thach_dau",
      banDo,
      cauHinh: chTd3d,
      cauHinhTranDau: chTranDau,
      mayChu: mcTd,
      daHuy: () => daHuy || maPhien !== phienSan,
      be: Object.assign({}, be, {
        tenVuongQuoc: phong.mon === "tat_ca" ? "⚔️ Thách đấu" : ("⚔️ " + (monChonObj ? monChonObj.ten : phong.mon))
      }),
      nutCaiDat,
      congTacCaiDat: [{
        ma: "co_van_roi_mang",
        bieuTuong: "🧠",
        ten: "Cố vấn tiếp quản khi rời mạng",
        phu: "Tự điều quân & trả lời câu hỏi thay nếu mất mạng quá " + ((chTranDau && chTranDau.coVan && chTranDau.coVan.hetNhipGiay) || 20) + " giây",
        bat: () => mcTd.choPhepCoVan(),
        datBat: b => {
          const val = CO_VAN && typeof CO_VAN.luuChoPhep === "function" ? CO_VAN.luuChoPhep(b) : (b !== false);
          choPhepCoVanMinh = val;
          mcTd.datChoPhepCoVan(val);
        }
      }]
    });
  } catch (e) {
    if (daHuy || maPhien !== phienSan) return;
    if ($("d3Tai")) $("d3Tai").hidden = true;
    vePhong();
    if ($("tdLoiPhong")) {
      $("tdLoiPhong").textContent = (e && (e.lyDo || e.message)) || "Không dựng được bản đồ 3D.";
      $("tdLoiPhong").hidden = false;
    }
    return;
  } finally {
    if (maPhien === phienSan) dangMoSan = false;
  }

  if (daHuy || maPhien !== phienSan) {
    if (theGioi && theGioi.huy) theGioi.huy();
    return;
  }

  const benMinh = mcTd.benMinh();
  const vaiTroMinh = () => {
    const tt = mcTd._thachDau && mcTd._thachDau.tt ? mcTd._thachDau.tt() : null;
    if (!tt) return null;
    const tr = (tt.tranQuan || []).find(t => !t.ket && (mcTd.cungDoi(t.benA, mcTd.tenMinh) || mcTd.cungDoi(t.benB, mcTd.tenMinh)));
    if (!tr) return null;
    return mcTd.cungDoi(tr.benA, mcTd.tenMinh) ? "cong" : "thu";
  };
  const tamGiaoChien = () => {
    const tt = mcTd._thachDau && mcTd._thachDau.tt ? mcTd._thachDau.tt() : null;
    const tr = tt && (tt.tranQuan || []).find(t => !t.ket && (mcTd.cungDoi(t.benA, mcTd.tenMinh) || mcTd.cungDoi(t.benB, mcTd.tenMinh)));
    if (tr) return { x: tr.x, z: tr.z };
    const tl = theGioi && theGioi.lang && theGioi.lang.donVi.find(d => d.vaiTro === "thu_linh" && !d.laBan);
    return tl ? { x: tl.x, z: tl.z } : { x: banDo.rong / 2, z: banDo.cao / 2 };
  };

  bangTran = taoBangTran({
    mayChu: mcTd,
    be,
    ch: chTranDau.hoiDap || { hanGiay: 15, hoiChieuGiay: 3 },
    nguonRieng: () => ({
      vaiTro: vaiTroMinh,
      lay: () => mcTd.tdPhatCau({ vaiTro: vaiTroMinh() || "cong" }),
      cham: (cau, chon) => mcTd.tdChamCau({ cau, chon, vaiTro: vaiTroMinh() || "cong" })
    }),
    conTran: () => !daHuy && !mcTd.trangThaiTran().ketThuc,
    khiHien: () => {
      const bangEl = document.querySelector(".d3BangHoi");
      if (!bangEl || bangEl.hidden || !theGioi || !theGioi.cam) return;
      const tam = tamGiaoChien();
      const p = theGioi.cam.chieu(tam.x, 1, tam.z);
      const topBang = bangEl.getBoundingClientRect().top;
      if (p.y > topBang - 36) theGioi.cam.keoMh(0, -(p.y - (topBang - 54)));
    },
    khiXong: kq => {
      if (!kq) return;
      if (kq.hetGio) { baoNgan("⌛ Hết giờ trả lời"); return; }
      const dsHu = Array.isArray(kq.hieuUng) ? kq.hieuUng : [];
      if (!dsHu.length) {
        baoNgan(kq.dung ? "✓ Đúng!" : "✗ Chưa đúng");
        return;
      }
      const tiLe = dsHu[0].nguoi === "hu_anh" ? "👻 Hư ảnh (80%) · " : "✨ Thủ lĩnh · ";
      if (dsHu[0].kieu === "tung_phep") baoNgan(tiLe + "Tăng công hỗ trợ quân!");
      else if (dsHu[0].loaiPhep === "tang_thu") baoNgan(tiLe + "Tăng thủ +" + Math.round((dsHu[0].tang || 0.25) * 100) + "%");
      else if (dsHu[0].loaiPhep === "giam_thu") baoNgan(tiLe + "Giảm thủ −" + Math.round((dsHu[0].giam || 0.15) * 100) + "%");
    }
  });

  if ($("tdNutHoi")) {
    $("tdNutHoi").addEventListener("click", () => {
      if (bangTran) bangTran.mo(benMinh.id);
    });
  }

  function veMinimap() {
    const cv = $("tdMini");
    if (!cv || !theGioi) return;
    const g = cv.getContext("2d"), w = cv.width, h = cv.height;
    const dl = mcTd.duLieuMinimap();
    g.fillStyle = "#0a0e1a";
    g.fillRect(0, 0, w, h);
    const sx = w / dl.rong, sy = h / dl.cao;
    for (let z = 0; z < dl.cao; z += 2) {
      for (let x = 0; x < dl.rong; x += 2) {
        const m = dl.suong.muc(x, z);
        if (m > 0) {
          const ky = dl.nuoc && dl.nuoc[z] ? dl.nuoc[z][x] : ".";
          g.fillStyle = ky === "~" ? (m === 2 ? "#276a96" : "#163b56") : (m === 2 ? "#3a6e39" : "#1d3326");
          g.fillRect(x * sx, z * sy, Math.ceil(sx * 2), Math.ceil(sy * 2));
        }
      }
    }
    dl.congTrinh.forEach(c => {
      g.fillStyle = c.mau || "#fff";
      g.fillRect(c.x * sx - 2, c.z * sy - 2, 4.5, 4.5);
    });
    dl.donVi.forEach(u => {
      g.fillStyle = u.mau || "#fff";
      g.fillRect(u.x * sx - 1.5, u.z * sy - 1.5, 3, 3);
    });
    if (theGioi.cam && theGioi.cam.dich) {
      g.strokeStyle = "#ffffff";
      g.lineWidth = 1.5;
      g.strokeRect(theGioi.cam.dich.x * sx - 10, theGioi.cam.dich.z * sy - 10, 20, 20);
    }
  }

  if ($("tdMini")) {
    $("tdMini").addEventListener("click", e => {
      if (!theGioi) return;
      const r = $("tdMini").getBoundingClientRect();
      const ox = ((e.clientX - r.left) / r.width) * banDo.rong;
      const oz = ((e.clientY - r.top) / r.height) * banDo.cao;
      theGioi.nhinVe(ox, oz);
    });
  }

  function hienKetQua(kq) {
    if (ketQuaDaHien || daHuy) return;
    ketQuaDaHien = true;
    mcTd.huy();
    if (timerHud) { clearInterval(timerHud); timerHud = null; }
    if (bangTran) bangTran.dong();
    if ($("tdNutHoi")) $("tdNutHoi").hidden = true;

    const taThang = kq && kq.doiThang === benMinh.doi;
    $("tdKqTieuDe").textContent = kq && kq.trangThai === "hoa"
      ? "🤝 Hòa trận!"
      : (taThang ? "🏆 Chiến thắng!" : "⚔️ Trận kết thúc");
    $("tdKqLyDo").textContent = (kq && kq.cheDo === "chinh_phuc" ? "Chinh phục" : "Vinh quang")
      + " · " + ((kq && kq.phut) || 1) + " phút" + (congBangHieuLuc ? " · ⚖️ Công bằng" : "");
    const bang = $("tdKqBang");
    bang.innerHTML = "";
    mcTd.dsBen().forEach(b => {
      const dong = document.createElement("div");
      dong.className = "tdKqDong";
      const d = (kq && kq.vinhQuang && kq.vinhQuang[b.id]) || mcTd.vinhQuangCua(b.id) || { tong: 0 };
      const icon = b.id === benMinh.id ? "👑 " : (b.laMay ? "🤖 " : "👤 ");
      const nhanDoi = b.doi >= 10 ? "Tự do" : ("Đội " + b.doi);
      dong.innerHTML = `<span>${icon}${b.ten || ("Bên " + b.id)} (${nhanDoi})</span><b>🏆 ${d.tong}</b>`;
      bang.appendChild(dong);
    });
    $("tdKetQua").hidden = false;
    if ($("tdDauLai")) {
      $("tdDauLai").onclick = () => {
        if (coMang) {
          vePhong();
          taoPhongQuaMang({ mon: phong.mon, cheDoThang: phong.cheDoThang, coBanDo: phong.coBanDo });
          return;
        }
        moSanTran();
      };
    }
  }

  function capNhatHud() {
    if (daHuy || ketQuaDaHien) return;
    const st = mcTd.trangThaiTran();
    if ($("tdVqTa")) $("tdVqTa").textContent = st.diemTa;
    if ($("tdVqDich")) $("tdVqDich").textContent = st.diemDichCaoNhat;
    const ds = mcTd.danSoBen();
    if ($("d3DanSo")) $("d3DanSo").hidden = false;
    if ($("d3DanSoSo")) $("d3DanSoSo").textContent = ds.dan + "/" + ds.toiDa;

    const mang = mcTd.trangThaiMang();
    if ($("tdTrangThaiMang")) {
      $("tdTrangThaiMang").hidden = !giaLapMatMang && mang.trangThai === "tot";
    }
    for (const tb of mcTd.thongBaoMoi()) baoNgan(tb);

    const nutHoi = $("tdNutHoi");
    if (nutHoi && theGioi && theGioi.cam) {
      const vt = vaiTroMinh();
      const btSt = bangTran ? bangTran.trangThai() : { hoiChieu: 0 };
      if (!vt || st.ketThuc) {
        nutHoi.hidden = true;
      } else {
        const tam = tamGiaoChien();
        const p = theGioi.cam.chieu(tam.x, 2.1, tam.z);
        nutHoi.hidden = false;
        nutHoi.className = "d3NutHoi " + vt + (btSt.hoiChieu > 0 ? " cho" : "");
        nutHoi.innerHTML = "❓<small>" + (vt === "cong" ? "⚔️" : "🛡️") + "</small>";
        nutHoi.style.left = Math.max(40, Math.min(window.innerWidth - 40, p.x)) + "px";
        nutHoi.style.top = Math.max(105, Math.min(window.innerHeight - 125, p.y)) + "px";
      }
    }

    veMinimap();
    if (st.ketThuc && st.ketQua) hienKetQua(st.ketQua);
  }

  capNhatHud();
  timerHud = setInterval(capNhatHud, 250);

  // Móc kiểm thử cho kịch bản Chrome (không ảnh hưởng sản phẩm thật)
  window.__tdTest = {
    monChon: () => phong.mon,
    coBanDo: () => phong.coBanDo,
    banDoRong: () => banDo.rong,
    hatGiong: () => hatGiong,
    benMinh: () => benMinh,
    dsBen: () => mcTd.dsBen(),
    trangThai: () => mcTd.trangThaiTran(),
    coGiaoChien: () => mcTd.coGiaoChien(),
    nutHoiHien: () => !!($("tdNutHoi") && !$("tdNutHoi").hidden),
    bamNutHoi: () => { if ($("tdNutHoi") && !$("tdNutHoi").hidden) $("tdNutHoi").click(); },
    bangHoi: () => (bangTran ? bangTran.trangThai() : { mo: false }),
    mocBang: () => (bangTran ? bangTran.moc : null),
    dauHang: async () => { const r = await mcTd.dauHang(); if (r && r.ketQua) hienKetQua(r.ketQua); return r; },
    duLieuMinimap: () => mcTd.duLieuMinimap(),
    coMang: () => coMang,
    congBang: () => congBangHieuLuc,
    tenTaiKhoan: () => be.ten,
    theGioi: () => theGioi,
    mcTd: () => mcTd,
    choPhepCoVan: () => mcTd.choPhepCoVan(),
    trangThaiCoVan: ten => mcTd.trangThaiCoVan(ten),
    giaLapCoVanTiepQuan: (ten, cap) => {
      if (!mcTd._coVan) return null;
      return mcTd._coVan.tiepQuan(ten || mcTd.tenMinh, mcTd.trangThaiTran().tick, cap ? { cap } : undefined);
    },
    giaLapCoVanTraQuyen: ten => {
      if (!mcTd._coVan) return null;
      return mcTd._coVan.traQuyen(ten || mcTd.tenMinh, mcTd.trangThaiTran().tick);
    },
    giaLapMatMang: bat => {
      giaLapMatMang = !!bat;
      if ($("tdTrangThaiMang")) $("tdTrangThaiMang").hidden = !giaLapMatMang;
    },
    async epTinhHuongDieuQuan() {
      const tt = mcTd._thachDau.tt();
      const benDich = mcTd.dsBen().find(b => b.doi !== benMinh.doi);
      if (!benDich) return false;
      const tl = tt.donVi.find(d => d.chu === mcTd.tenMinh && d.loai === "thu_linh");
      const pTl = tl ? mcTd._thachDau.viTri(tl) : { x: 20, z: 20 };
      const uTa = { id: ++tt.soId, chu: mcTd.tenMinh, loai: "bo_binh", x: Math.floor(pTl.x) + 1.5, z: Math.floor(pTl.z) + 0.5, lenh: null };
      const uDich = { id: ++tt.soId, chu: benDich.tenMc, loai: "ki_binh", x: Math.floor(pTl.x) + 5.5, z: Math.floor(pTl.z) + 0.5, lenh: null };
      tt.donVi.push(uTa, uDich);
      if (theGioi && theGioi.nhinVe) theGioi.nhinVe(uTa.x + 2, uTa.z);
      if (theGioi && theGioi.vung && theGioi.vung.hoiLai) await theGioi.vung.hoiLai();
      return { ok: true, idTa: uTa.id, idDich: uDich.id };
    },
    async epGiaoChien(vai) {
      const tt = mcTd._thachDau.tt();
      const benDich = mcTd.dsBen().find(b => b.doi !== benMinh.doi);
      if (!benDich) return false;
      const mx = Math.floor(banDo.rong / 2) + 0.5, mz = Math.floor(banDo.cao / 2) + 0.5;
      const uTa = { id: ++tt.soId, chu: mcTd.tenMinh, loai: "bo_binh", x: mx - 0.5, z: mz, lenh: null };
      const uDich = { id: ++tt.soId, chu: benDich.tenMc, loai: "bo_binh", x: mx + 0.5, z: mz, lenh: null };
      tt.donVi.push(uTa, uDich);
      const kq = vai === "thu"
        ? await mcTd.tqDanh(benDich.tenMc, [uDich.id], uTa.id)
        : await mcTd.tqDanh(mcTd.tenMinh, [uTa.id], uDich.id);
      if (theGioi && theGioi.nhinVe) theGioi.nhinVe(mx, mz);
      if (theGioi && theGioi.vung && theGioi.vung.hoiLai) await theGioi.vung.hoiLai();
      capNhatHud();
      return !!(kq && kq.ok);
    }
  };
}
// 10/12/2026 21:12 - BƯỚC: TC_D12C5b3 (Thách đấu chạy trực tiếp trên engine Thung Lũng thật khoiDongTheGioi3D + dt_may_chu_td)
// 16/12/2026 15:01 - BƯỚC: TC_D12D2 (tăng nhịp đồng bộ chuKyGui 1.2s và xemGiay 0.8s cho bản sao cauHinh Thách đấu)
// 16/12/2026 21:25 - BƯỚC: TC_D12C5b4 (chọn 3 cỡ bản đồ nho/trung_binh/lon đồng bộ phòng & hiện báo phép Thủ lĩnh 100% / Hư ảnh 80%)
// 23/12/2026 16:22 - BƯỚC: TC_D12C5e (cập nhật mô tả phụ công tắc Cố vấn gồm điều quân & trả lời thay, thêm móc __tdTest.epTinhHuongDieuQuan)
// 23/12/2026 17:20 - BƯỚC: TC_D12C5e (chặn moSanTran chạy chồng khi bấm Bắt đầu trùng poll phong, truyền daHuy cho khoiDongTheGioi3D)
// 24/12/2026 21:37 - BƯỚC: TC_D18B (khóa truy cập dt_thach_dau.html khi game đang ẩn)
// 24/12/2026 21:55 - BƯỚC: KC_00D2-B3 (đọc phiên đăng nhập chung qua KC_PHIEN / localStorage)
