// ================================================================
// FILE: kc/qt_dau_truong.js
// CHỨC NĂNG: Mục "⚔️ Đấu Trường Tri Thức › 🎛️ Thông số" của trang quản trị (quantri_NC.html#dautruong-thongso, TC_D18A).
//   Người lớn sửa MỌI SỐ CÂN BẰNG của game mà không cần lập trình:
//   - 3 file số mặc định trong repo (dt/du_lieu/cau_hinh.json, cau_hinh_tran_dau.json, cau_hinh_trinh_do.json): trang tự
//     dựng ô nhập cho mọi số / bật-tắt / mảng; lưu CHỈ PHẦN KHÁC MẶC ĐỊNH lên Supabase (kc_dt_admin_luu_thong_so). Game
//     (dt/dt_cau_hinh.js) và máy chủ (SQL kc_dt_tron) trộn mặc định + phần sửa -> có hiệu lực ngay, không cần chạy lại SQL.
//   - 3 bảng Supabase: công trình (kc_dt_loai_cong_trinh: máu, công, thủ, giá, giới hạn...), quái rơi đồ (kc_dt_loai_quai),
//     danh mục đồ (kc_dt_vat_pham) -> kc_dt_admin_luu_bang.
//   - Lịch sử mọi lần sửa + ↩ hoàn tác (kc_dt_admin_hoan_tac).
//   Mỗi ô: tên dễ hiểu + mã khoá, số mặc định, nút ↺ về mặc định; ô khác mặc định tô vàng, ô chưa lưu tô xanh.
//   Ô tìm + "chỉ ô đã sửa". Máy tính: lưới nhiều cột + bảng như Excel; điện thoại: một cột, bảng thành thẻ.
//   - TC_D05F (21/11/2026): nhóm 🔊 Âm thanh = file thứ 4 dt/du_lieu/cau_hinh_am_thanh.json (độ to chung, nhạc theo bối cảnh,
//     mỗi tiếng / MỖI CHIÊU một khối: có kêu, độ to, file thu thật, chồng / thay, ▶ nghe thử bằng dt/3d/dt3d_am_thanh.js).
// BƯỚC: TC_D18A - NGÀY: 10/11/2026; KC_06B2 11/11/2026 (nhãn Tụ lực lúc chờ chấm); TC_D05F 21/11/2026 (nhóm Âm thanh);
//   KC_09B1 21/11/2026 (nhóm 🔊 Âm thanh thay bằng khung CÂY NỘI DUNG dùng chung với 🎵 Kho tiếng, qt_kho_tieng.js);
//   TC_D12C1 01/12/2026 (nhóm 🪖 Quân số thô; báo / nghe sự kiện kcDtCauHinhDaLuu với mục 🪖 Quân);
//   TC_D12C5a 07/12/2026 (thông số trận thời gian thực tran.*, vinhQuang.*, hỏi đáp / vai trò / cố vấn / công bằng);
//   TC_D12D 08/12/2026 11:47 (nhãn + hộp chọn độ khó mặc định cho khối may.* bộ não Máy tự chơi Computer AI);
//   TC_D18B 24/12/2026 21:37 (thanh bật / ẩn & khóa link truy cập Đấu Trường Tri Thức cho mọi tài khoản);
//   TC_D12C5e 23/12/2026 16:22 (nhãn 4 cấp theo 4 đời + xử lý đúng kiểu số cho danh sách chọn coVan.capMacDinh & congBang.coVan);
//   TC_D12C5e2 29/12/2026 16:19 (nhóm & nhãn cho khối cau_hinh.coVanTl — Cố vấn phòng thủ Thung Lũng 4 đời)
// PHỤ THUỘC: qt_dt_khung.js (QDT: mục này gắn vào khung, vỏ màn hình dựng ở QDT.dangKyMuc bên dưới), ../admin_NC.js, quantri_NC.js,
//   dt/dt_cau_hinh.js (KC_DT_CAU_HINH: tron, khac), qt_dau_truong.css; SQL repo_rieng SQL/supabase_tc_d18a_thong_so.sql.
// ================================================================

var QD = {
  MAN: "dautruong-thongso",
  URL: { cau_hinh: "dt/du_lieu/cau_hinh.json", cau_hinh_tran_dau: "dt/du_lieu/cau_hinh_tran_dau.json", cau_hinh_trinh_do: "dt/du_lieu/cau_hinh_trinh_do.json",
    cau_hinh_am_thanh: "dt/du_lieu/cau_hinh_am_thanh.json" }, // TC_D05F
  TEN_TEP: { cau_hinh: "Số làng / bản đồ", cau_hinh_tran_dau: "Số trận đấu", cau_hinh_trinh_do: "Độ khó câu hỏi", cau_hinh_am_thanh: "Âm thanh",
    tuong: "🛡️ Sổ tướng", ky_nang: "🛡️ Kỹ năng", hieu_ung: "🛡️ Trình diễn" }, // TC_D05C0c: tên trong 🕘 Lịch sử (sửa ở mục 🛡️ Tướng)
  daTai: false, coMayChu: false, dangLuu: false,
  md: {}, daLuu: {}, ht: {},        // mặc định (file repo) / đã lưu (mặc định + phần sửa trên máy chủ) / đang sửa trên trang
  bang: {}, bangSua: {},            // hàng 3 bảng; bangSua[bảng][khoá hàng] = { cột: giá trị mới }
  lichSu: [], nhom: "lang", tim: "", chiSua: false
};

// ----------------------------------------------------------------
// NHÓM + THẺ: [tệp, khoá khối] ; khối "*": mọi khoá còn lại của tệp; moiCon: mỗi khoá con một thẻ
// ----------------------------------------------------------------
QD.NHOM = [
  { ma: "lang", ten: "🌲 Làng & tài nguyên", the: [["cau_hinh", "lang"], ["cau_hinh", "xay"], ["cau_hinh", "kho"], ["cau_hinh", "danSo"], ["cau_hinh", "banDo"]] },
  { ma: "congtrinh", ten: "🏠 Công trình", the: [["cau_hinh", "congTrinh", { moiCon: true }], ["cau_hinh", "coVanTl"]], bang: ["kc_dt_loai_cong_trinh"] },
  { ma: "quai", ten: "👾 Quái & đồ rơi", the: [["cau_hinh", "quaiBanDo"], ["cau_hinh_tran_dau", "quai"]], bang: ["kc_dt_loai_quai", "kc_dt_vat_pham"] },
  { ma: "tru", ten: "🏹 Trụ, phá & sửa nhà", the: [["cau_hinh", "tru"], ["cau_hinh", "muaCau"], ["cau_hinh", "sua"], ["cau_hinh", "chay"], ["cau_hinh", "thuVien"]] },
  { ma: "quan", ten: "🪖 Quân (số thô)", the: [["cau_hinh", "quan"], ["cau_hinh", "camHoa"], ["cau_hinh", "phe"]] }, // TC_D12C1: bảng đủ ở mục 🪖 Quân (qt_dt_quan.js); TC_D12C4e: + phe (🎨 Màu phe)
  { ma: "tran", ten: "⚔️ Trận đấu", the: [["cau_hinh_tran_dau", "*"]] },
  { ma: "trinhdo", ten: "🎓 Độ khó câu hỏi", the: [["cau_hinh_trinh_do", "*"]] },
  { ma: "khac", ten: "🧩 Số khác", the: [["cau_hinh", "*"]] },
  { ma: "amthanh", ten: "🔊 Âm thanh", the: [["cau_hinh_am_thanh", "*"]], tuVe: qdVeAmThanh, sauVe: qdSauVeAmThanh }, // TC_D05F; KC_09B1: khung cây (qt_kho_tieng.js)
  { ma: "lichsu", ten: "🕘 Lịch sử sửa" }
];

// Ghi chú (khoá _ghiChu* cấp đầu của tệp) hiện ở thẻ nào
QD.GHI_CHU = {
  "cau_hinh.lang": ["_ghiChu", "_ghiChuKhamPha", "_ghiChuVangMat"], "cau_hinh.xay": ["_ghiChuXay"], "cau_hinh.kho": ["_ghiChuKho"],
  "cau_hinh.danSo": ["_ghiChuDanSo"], "cau_hinh.banDo": ["_ghiChuBanDo"], "cau_hinh.congTrinh": ["_ghiChuCongTrinh", "_ghiChuRuong", "_ghiChuChoi"],
  "cau_hinh.quaiBanDo": ["_ghiChuQuaiBanDo"], "cau_hinh.quan": ["_ghiChuQuan"], "cau_hinh.camHoa": ["_ghiChuCamHoa"], "cau_hinh.coVanTl": ["_ghiChuCoVanTl"], "cau_hinh.tru": ["_ghiChuTru", "_ghiChuMauCongTrinh", "_ghiChuDanh"],
  "cau_hinh.muaCau": ["_ghiChuMuaCau"], "cau_hinh.sua": ["_ghiChuSua"], "cau_hinh.chay": ["_ghiChuSua"],
  "cau_hinh_tran_dau.*": ["_ghiChu", "_ghiChuSatThuong"], "cau_hinh_tran_dau.thoiGian": ["_ghiChuLuot"], "cau_hinh_tran_dau.latBaiGiay": ["_ghiChuLatBai"], "cau_hinh_tran_dau.tuLuc": ["_ghiChuTuLuc"],
  "cau_hinh_tran_dau.satThuong": ["_ghiChuSatThuong"], "cau_hinh_tran_dau.luatChan": ["_ghiChuChan"], "cau_hinh_tran_dau.thuLinh": ["_ghiChuThuLinh"],
  "cau_hinh_tran_dau.nongDan": ["_ghiChuNongDan"], "cau_hinh_tran_dau.quai": ["_ghiChuQuai"],
  "cau_hinh_tran_dau.tran": ["_ghiChuTranTgt"], "cau_hinh_tran_dau.vinhQuang": ["_ghiChuVinhQuang"],
  "cau_hinh_tran_dau.hoiDap": ["_ghiChuHoiDapTgt"], "cau_hinh_tran_dau.vaiTro": ["_ghiChuHoiDapTgt"],
  "cau_hinh_tran_dau.phongThu": ["_ghiChuHoiDapTgt"], "cau_hinh_tran_dau.phep": ["_ghiChuHoiDapTgt"],
  "cau_hinh_tran_dau.coVan": ["_ghiChuHoiDapTgt"], "cau_hinh_tran_dau.congBang": ["_ghiChuHoiDapTgt"],
  "cau_hinh_tran_dau.may": ["_ghiChuMayChoi"],
  "cau_hinh_trinh_do.*": ["_ghiChu", "_ghiChuThang"], "cau_hinh_trinh_do.K": ["_ghiChuK"], "cau_hinh_trinh_do.onTap": ["_ghiChuOnTap"],
  "cau_hinh_trinh_do.thuong": ["_ghiChuThuong"], "cau_hinh_trinh_do.thanhThao": ["_ghiChuThanhThao"], "cau_hinh_trinh_do.tiengAnh": ["_ghiChuTiengAnh"]
};

// Khoá của công trình mà bảng kc_dt_loai_cong_trinh giữ (máy chủ chép bảng đè lên) -> sửa ở bảng, ẩn ở thẻ
QD.CT_BANG_GIU = ["ten", "rong", "sau", "giayXay", "gia", "gioiHan", "tru", "danh"];

// Tên dễ hiểu của khoá (khoá lạ: hiện mã)
QD.NHAN = {
  // khối
  hienLink: "Hiện link Đấu Trường trên trang Trò Chơi",
  lang: "Làng & nông dân", xay: "Xây nhà", kho: "Kho chứa", danSo: "Dân số", banDo: "Bản đồ", congTrinh: "Công trình", quaiBanDo: "Quái trên bản đồ",
  tru: "Trụ & trận công trình", muaCau: "Mua câu phòng thủ", sua: "Sửa công trình", chay: "Lửa cháy", thuVien: "Thư viện câu hỏi",
  thoiGian: "Thời gian suy nghĩ", thongTha: "Thong thả (bé nhỏ)", latBaiGiay: "Lật bài (giây)", tuLuc: "Tụ lực lúc chờ chấm", toiThieuGiay: "Thời gian tụ (giây)", manhSauGiay: "Tụ mạnh sau (giây)", choMangGiay: "Báo chờ mạng sau (giây)", satThuong: "Sát thương", combo: "Combo",
  chiMang: "Chí mạng", ne: "Né", luatChan: "Luật chặn đòn", thua: "Khi thua", thuLinh: "Thủ lĩnh", nongDan: "Nông dân", quai: "Quái (trận đấu)",
  K: "Tốc độ đổi trình độ (K)", onTap: "Ôn tập", thuong: "Thưởng theo độ khó", thanhThao: "Thành thạo chủ đề", tiengAnh: "Tiếng Anh",
  // làng
  nguon: "Nguồn tài nguyên", taiNguyen: "Loại tài nguyên", sucMang: "Sức mang mỗi chuyến", khoangTuChuyenO: "Tự chuyển nguồn gần (ô)",
  banKinhChonBia: "Bán kính chọn đích (ô)", tamVoi: "Tầm với (ô)", tocDo: "Tốc độ (ô/giây)", rung: "Rừng", mocLai: "Mọc lại", vangMat: "Vắng mặt",
  khamPhaTuDo: "Tự khám phá", truLuong: "Trữ lượng", nhipLam: "Nhịp làm (đơn vị/giây)", mocLaiGio: "Mọc lại sau (giờ)", tiLeCo: "Tỉ lệ cỡ",
  soLoai: "Số loại cây", ganRungO: "Gần rừng (ô)", cachLeuO: "Cách Lều (ô)", tiLeCoMoi: "Tỉ lệ cỡ cây mới", sauGiay: "Sau (giây)",
  tinhLaiGiay: "Tính lại mỗi (giây)", heSoDuong: "Hệ số đường đi", di: "Đi", chay: "Chạy", chayKhiXaHon: "Chạy khi xa hơn (ô)",
  cay: "Cây", mo_da: "Mỏ đá", mo_vang: "Mỏ vàng", mo_sat: "Mỏ sắt", bai_ca: "Bãi cá", bui_trai_cay: "Bụi trái cây", ruong: "Ruộng",
  go: "Gỗ", da: "Đá", vang: "Vàng mỏ", sat: "Sắt", luong_thuc: "Lương thực", nho: "Nhỏ", vua: "Vừa", to: "To",
  nhan: "Nhân tộc", quy: "Quỷ tộc", tien: "Tiên tộc",
  heSoNguoi: "Hệ số người cùng xây", heSoCap: "Hệ số theo cấp [cấp 1, 2, 3]", treGiay: "Cho trễ (giây)", heSoChungLoai: "Hệ số theo chủng loại",
  tinh: "Loại tính vào dân số", tamNhin: "Tầm nhìn (ô)", themTien: "Tiên tộc nhìn thêm (ô)", banKinhCong: "Sáng sẵn quanh cổng (ô)",
  soBeToiDa: "Số bé tối đa mỗi vùng", chuKyGui: "Gửi máy chủ mỗi (giây)", thayNhaThemO: "Thấy nhà bạn thêm (ô)",
  chuKyLuuKhamPha: "Lưu khám phá mỗi (giây)", cachNhauKhamPha: "Khám phá cách nhau (ô)",
  co: "Cỡ (× hình gốc)", tuongThat: "Thủ lĩnh tướng thật", cao: "Chiều cao (ô)", dayDu: "Số tướng cử động đủ", tocDi: "Sải chân Đi (ô/giây, tướng cao 1 ô)", tocChay: "Sải chân Chạy (ô/giây, tướng cao 1 ô)", // TC_D05C0b2: banDo.tuongThat nong_dan: "Nông dân", thu_linh: "Thủ lĩnh", linh: "Lính",
  leu: "Lều trại", nha: "Nhà", thap_canh: "Tháp canh", tru_ten: "Trụ tên", tuong: "Tường", cong: "Công",
  kho_go: "Kho gỗ", kho_da: "Kho đá", kho_vang: "Kho vàng", vua_luong_thuc: "Vựa lương thực", nha_o: "Nhà ở", choi_hai_luom: "Chòi hái lượm", choi_mo: "Chòi mỏ",
  // công trình
  ten: "Tên", rong: "Rộng (ô)", sau: "Sâu (ô)", giayXay: "Giây xây", nongDanDau: "Nông dân tặng khi dựng", sucChua: "Sức chứa", choO: "Chỗ ở",
  sinh: "Sinh nông dân", gia: "Giá", giay: "Giây", hangToiDa: "Hàng chờ tối đa", doanToiDa: "Đoạn tường tối đa (ô)", gioiHan: "Tối đa mỗi bé",
  danh: "Khi bị đánh", cat: "Nhận cất", chinGiay: "Lúa chín sau (giây)", sanLuong: "Sản lượng [cấp 1, 2, 3]", coSauGiay: "Thành cỏ sau (giây)",
  giaTrongLai: "Giá trồng lại", mauMoiCau: "Máu mỗi câu", thu: "Thủ", soCau: "Số câu (= số lượt)", tiLeDung: "Tỉ lệ trả lời đúng",
  dangCap: "Đẳng cấp", tam: "Tầm (ô)", capTren: "Cấp trên",
  // quái bản đồ
  soQuai: "Số quái hoang cả vùng", quanhLeu: "Quái quanh Lều", so: "Số", tu: "Từ (ô)", den: "Đến (ô)", loai: "Tỉ lệ / loại",
  lvTheoCapLang: "Lv quái theo cấp làng [[cấp làng, Lv cao nhất]]", kcSauNhat: "Xa cổng nhất (ô) = Lv cao nhất", lechLv: "Lệch Lv ±",
  khongGanCong: "Không gần cổng (ô)", khongGanLeu: "Không gần Lều (ô)", cachNhau: "Hai quái cách nhau (ô)", banKinhLangThang: "Bán kính lang thang (ô)",
  tocDoChay: "Tốc độ bỏ chạy", chayGiay: "Chạy bao lâu (giây)", chuKyGiay: "Đổi chỗ mỗi (giây)", diToiDa: "Phần đi tối đa", hoiSinhGiay: "Hồi sinh sau (giây)",
  thuLaiGiay: "Thử lại sau (giây)", lanThuSinh: "Số lần thử chỗ sinh", vaoTranCach: "Vào trận khi cách (ô)", khoaToiGiay: "Giữ quái khi tới tối đa (giây)",
  khoaDanhGiay: "Giữ quái khi đánh tối đa (giây)", giuLechO: "Cho lệch chỗ (ô)", danhCachO: "Đánh khi cách (ô)", buGiay: "Máy chủ bù mỗi (giây)",
  nghiToiDaGiay: "Nghỉ tối đa (giây)", mauKhung: "Màu khung", xanhDenLech: "Xanh đến lệch Lv", vangDenLech: "Vàng đến lệch Lv",
  capThuLinh: "Cấp Thủ lĩnh (tạm)", hung: "Quái hung dữ", tiLe: "Tỉ lệ", dungCach: "Dừng cách (ô)", duoiToiDa: "Đuổi tối đa (ô)", tocDoLao: "Tốc độ lao",
  mienGiay: "Miễn đánh lại (giây)", slime_so: "Slime Số", nam_chu_cai: "Nấm Chữ Cái", dom_dom: "Đom Đóm",
  // trụ
  hpThuLinh: "Máu Thủ lĩnh", tiLeToiDa: "Tỉ lệ đúng tối đa", giayBe: "Giây bé trả lời", giayTru: "Giây trụ nghĩ [ít, nhiều]", hongGiay: "Đống gạch mất sau (giây)",
  phamViLang: "Bảo hộ quanh Lều (ô)", boGiay: "Bỏ trận sau (giây)", nghiGiay: "Về Lều nghỉ (giây)", nhipBanGiay: "Bắn mỗi (giây)", hpNongDan: "Máu nông dân",
  chayThemO: "Nông dân chạy thêm (ô)", giuBanGiay: "Giữ phát bắn (giây)", chamO: "Chạm công trình (ô)", soCauKho: "Số câu lấy từ kho",
  congThuLinh: "Công Thủ lĩnh", congNongDan: "Công nông dân", coSan: "Câu có sẵn khi xây", giaRieng: "Giá riêng theo loại", toiDaMoiLan: "Mua tối đa mỗi lần",
  soGoiY: "Số câu gợi ý", tiLeGia: "Tỉ lệ giá sửa", tiLeGiay: "Tỉ lệ giây sửa", mon: "Môn",
  // trận
  be: "Bé", lv1: "Lv 1", lv10: "Lv 10", giamMoiLv: "Giảm mỗi Lv", toiThieu: "Tối thiểu", nhoHonBe: "Quái nghĩ so với bé", heSoBac: "Hệ số theo bậc quái",
  thuong_bac: "Thường", chuyen_mon: "Chuyên môn", tinh_anh: "Tinh anh", trum: "Trùm", denLop: "Đến lớp", heSoNghi: "Hệ số nghĩ", boSoHo: "Bỏ sơ hở",
  tuaKhiDaBamGiay: "Tua khi đã bấm (giây)", dung: "Đúng", sai: "Sai", heSoDef: "Hệ số thủ (DEF)", soHo: "Hệ số sơ hở", buoc: "Bước", toiDa: "Tối đa",
  heSo: "Hệ số", moiCombo: "Mỗi combo", khiCauKho: "Khi câu khó", goc: "Gốc", moiAgi: "Mỗi điểm AGI", mpPhongThuDung: "MP khi phòng thủ đúng",
  soLuotToiDa: "Số lượt tối đa", hp: "Máu (HP)", mp: "MP", str: "Sức mạnh (STR)", int: "Trí tuệ (INT)", agi: "Nhanh nhẹn (AGI)", def: "Thủ (DEF)",
  uyLuc: "Uy lực", chiSoDanh: "Chỉ số đánh", xacSuatDung: "Xác suất đúng", giayTraLoi: "Giây trả lời [ít, nhiều]", chiSo: "Chỉ số",
  xacSuatGioiHan: "Giới hạn xác suất [thấp, cao]", tanCong: "Khi tấn công", phongThu: "Khi phòng thủ", bac: "Bậc", xacSuat: "Xác suất",
  de: "Dễ", kho_muc: "Khó",
  // độ khó
  batDau: "Trình độ bắt đầu", lopToiDa: "Lớp tối đa", cuoiLop: "Cuối lớp", mucTieu: "Tỉ lệ đúng mục tiêu", vungVuaSuc: "Vùng vừa sức [thấp, cao]",
  doDoc: "Độ dốc", mucDoKho: "Độ khó theo mức", leoNhanh: "K leo nhanh", soCauLeoNhanh: "Số câu leo nhanh", soSaiLeoNhanh: "Số câu sai leo nhanh",
  onDinh: "K ổn định", heSoSaiKhiLeo: "Hệ số sai khi leo", tiLeOnTap: "Tỉ lệ câu ôn tập", soChuDeToiThieu: "Số chủ đề tối thiểu", duoi: "Xác suất dưới",
  soLan: "Số lần gần nhất", trongSo: "Trọng số", batDauCap: "Điểm bắt đầu theo cấp từ", mucCong: "Cộng theo mức", phienBan: "Phiên bản"
};
// Khoá trùng tên mà nghĩa khác theo chỗ (đường dẫn kết thúc bằng ...)
QD.NHAN_THEO_CHO = { "kho.kho": "Kho chứa", "mucDoKho.kho": "Khó", "xacSuat.kho": "Khó", "trongSo.kho": "Khó", "mucCong.kho": "Khó",
  "heSoBac.thuong": "Thường", "bac.thuong": "Thường", "congTrinh.cong": "Cổng", "tamNhin.cong": "Cổng", "giaRieng.cong": "Cổng",
  // TC_D05F: âm thanh
  "amLuong.tieng": "Độ to tiếng hiệu ứng (0-1)", "amLuong.nhac": "Độ to nhạc nền (0-1)", "amLuong.nhacKhiDoc": "Nhạc còn bao nhiêu khi máy đọc câu (0-1)" };
// TC_D05F: ô của một dòng âm thanh
Object.assign(QD.NHAN, { bat: "Có kêu", amLuong: "Độ to cả dòng (0-2)", amTep: "Độ to file thu", tre: "File chờ (giây)" });
// TC_D12C5a: thông số trận thời gian thực (Thách đấu / Thử thách)
Object.assign(QD.NHAN, {
  tran: "Trận thời gian thực (Thách đấu)", vinhQuang: "Điểm Vinh quang", hoiDap: "Hỏi đáp trong trận", vaiTro: "Vai trò Công / Thủ",
  phep: "Phép trong trận", coVan: "Cố vấn tiếp quản", congBang: "Chế độ Công bằng",
  nhipMs: "Nhịp mô phỏng (ms)", tickTre: "Số nhịp đệm đồng bộ", rotMangThuaGiay: "Rớt mạng quá (giây) xử thua", toiDaDanLinh: "Trần dân + lính mỗi bên",
  moiQuanMotSuat: "Mỗi quân tính 1 suất", mucTieuPhut: "Mục tiêu thời lượng [ít, nhiều] (phút)",
  cheDoThang: "Chế độ thắng mặc định", beTacGiay: "Xét bế tắc sau (giây)", soBenToiDa: "Số bên tối đa", soDoiToiDa: "Số đội tối đa",
  coMacDinh: "Chế độ cỡ bản đồ mặc định", coCheDo: "Kích thước bản đồ theo chế độ (ô)",
  coTheoBen: "Cỡ bản đồ theo số bên (ô)", banKinhNha: "Bán kính đặt căn cứ (ô)", banKinhSachQuanhNha: "Vùng trống quanh nhà (ô)",
  cayQuanhNha: "Cây quanh nhà", traiCayQuanhNha: "Bụi trái cây quanh nhà", moDaQuanhNha: "Mỏ đá quanh nhà",
  moVangQuanhNha: "Mỏ vàng quanh nhà", moSatQuanhNha: "Mỏ sắt quanh nhà", cachNha: "Cách nhà (ô)",
  moVangGiua: "Mỏ vàng vùng giữa", moDaGiua: "Mỏ đá vùng giữa", cayGiua: "Cây vùng giữa", soMoiBen: "Số cụm mỗi bên",
  banKinhTiLe: "Bán kính tỉ lệ bản đồ", soThanhVat: "Số thánh vật", vungKhamPhaMoiBen: "Vùng khám phá mỗi bên",
  banKinhVungKhamPha: "Bán kính vùng khám phá (ô)", kinhTe: "Kinh tế trận", taiNguyenDau: "Tài nguyên đầu trận",
  coThuLinh: "Có Thủ lĩnh đầu trận", canNhaO: "Cần Nhà ở để tăng chỗ", sucChuaNhaChinh: "Sức chứa Nhà chính",
  choONhaChinh: "Chỗ ở Nhà chính", choONhaO: "Chỗ ở mỗi Nhà ở", tamLam: "Tầm khai thác / xây (ô)",
  banKinhTuChuyen: "Tự chuyển nguồn gần (ô)", nhipKhaiThac: "Nhịp khai thác (đơn vị/giây)", tongTruLuong: "Tổng trữ lượng ruộng",
  nhaChinh: "Nhà chính trong trận", sinhDan: "Sinh nông dân", hocVien: "Học viện", nangCapBanDo: "Nâng cấp bản đồ đồng đội",
  denTho: "Đền thờ", nguong: "Ngưỡng thắng Vinh quang", hienHuu: "Điểm hiện hữu", donVi: "Đơn vị",
  nong_dan: "Nông dân", thu_linh: "Thủ lĩnh", linh: "Lính",
  bo_binh: "Bộ binh", cung_binh: "Cung binh", ki_binh: "Kị binh", xe_pha_cua: "Xe phá cửa", xe_ban_da: "Xe bắn đá",
  thay_hoi_mau: "Thầy hồi máu", trai_bo_binh: "Trại bộ binh", bai_tap_ban: "Bãi tập bắn", chuong_ngua: "Chuồng ngựa",
  xuong_cong_thanh: "Xưởng công thành", tram_xa: "Trạm Xá", hoc_vien: "Học viện", den_tho: "Đền thờ",
  moiLuong: "Mỗi lượng tài nguyên", diem: "Điểm cộng", nangCap: "Điểm nâng cấp", co_ban: "Cơ bản", trung_cap: "Trung cấp",
  cao_cap: "Cao cấp", dac_biet: "Đặc biệt", xayXong: "Điểm xây xong", moiChuKy: "Điểm mỗi chu kỳ", thanhVat: "Thánh vật",
  banKinhGiu: "Bán kính chiếm giữ (ô)", khamPha: "Khám phá vùng", diemMoiVung: "Điểm mỗi vùng",
  hanGiay: "Hạn trả lời (giây)", hoiChieuGiay: "Hồi chiêu câu hỏi (giây)", pMucTieu: "Xác suất đúng mục tiêu",
  danhTruocLaCong: "Lính đánh trước là bên Công", ngatGiaoChienGiay: "Ngắt giao chiến sau (giây)",
  xacSuatTang: "Xác suất tăng thủ", tang: "Mức tăng thủ", xacSuatXau: "Xác suất giảm thủ", giam: "Mức giảm thủ",
  giayXau: "Thời gian giảm thủ (giây)", toiDaChong: "Số tầng chồng tối đa", phanPhe: "Phản phệ khi sai",
  chon: "Chọn phép", xacSuatChinh: "Xác suất phép chính", banKinhHienDien: "Bán kính tướng hiện diện (ô)", heSoHuAnh: "Hệ số phép Hư ảnh (0..1)",
  hetNhipGiay: "Cố vấn tiếp quản sau (giây)", soLanNoiLai: "Số lần nối lại tối đa", capMacDinh: "Cấp cố vấn mặc định", trung: "Trung cấp", cao: "Cao cấp",
  chuKyDieuQuanGiay: "Chu kỳ điều quân (giây)", banKinhTiepVien: "Bán kính tiếp viện (ô)",
  uuTienKhacChe: "Ưu tiên khắc chế & kết liễu", rutMauThap: "Rút lính gần hết máu",
  phoiHopThuLinh: "Phối hợp giữ Thủ lĩnh (8 ô)", chiaHuong: "Chia quân chặn nhiều hướng",
  capTuong: "Cấp tướng gốc", capQuan: "Cấp quân gốc", soToiDaCapQuanTrongTran: "Cấp quân tối đa nâng trong trận",
  // TC_D12D: bộ não Máy tự chơi (Computer AI)
  may: "Bộ não Máy tự chơi (Computer)", macDinhDoKho: "Độ khó mặc định của Máy",
  banKinhXay: "Bán kính tìm ô xây (ô)", banKinhBaoDong: "Bán kính báo động phòng thủ (ô)",
  khoangCachCanKho: "Khoảng cách mỏ cần xây Kho (ô)", ruongToiDa: "Số ruộng tối đa của Máy",
  duPhongSuatQuan: "Suất chừa tối thiểu cho quân", nhoTinhBaoGiay: "Nhớ tình báo quân địch (giây)",
  nguongRutMau: "Ngưỡng máu rút lui chữa trị", tyTrongTaiNguyen: "Tỷ trọng phân dân khai thác",
  chuKyTick: "Chu kỳ suy nghĩ (nhịp 100ms)", lenhMoiChuKy: "Số lệnh tối đa mỗi chu kỳ",
  danMucTieu: "Số nông dân mục tiêu", quanCongToiThieu: "Số lính tập hợp trước khi công",
  capQuanToiDa: "Cấp quân nâng tối đa", nghiCauGiay: "Giây nghĩ câu hỏi [ít, nhiều]",
  heSoTaiNguyenDau: "Hệ số tài nguyên đầu trận", khacChe: "Tự sinh quân khắc chế địch",
  xayMoRong: "Xây mở rộng (Trụ / Trạm Xá / Đền)", rutYeuMau: "Rút quân yếu máu về chữa",
  dungCamHoa: "Dùng thầy đọc kinh cảm hoá"
});
Object.assign(QD.NHAN_THEO_CHO, {
  "phongThu.phongThu": "Hiệu ứng phòng thủ", "xacSuatDung.so": "Sơ cấp", "vinhQuang.taiNguyen": "Khai thác tài nguyên",
  "vinhQuang.chuKyGiay": "Chu kỳ Đền thờ / Thánh vật (giây)",
  "coTheoBen.2": "2 bên", "coTheoBen.4": "3–4 bên", "coTheoBen.6": "5–6 bên", "coTheoBen.8": "7–8 bên",
  "coCheDo.nho": "Nhỏ (ô)", "coCheDo.trung_binh": "Trung bình (ô)", "coCheDo.lon": "Lớn (ô)",
  "may.bac": "Cấu hình theo bậc độ khó", "bac.de": "Bậc Dễ", "bac.vua": "Bậc Vừa", "bac.kho": "Bậc Khó",
  "congBang.coVan": "Cấp cố vấn chế độ Công bằng",
  "coVan.cap": "Chiến thuật điều quân theo 4 đời",
  "coVan.xacSuatDung": "Xác suất trả lời đúng theo cấp",
  "coVan.banKinhHienDien": "Bán kính giữ Thủ lĩnh (ô)",
  "xacSuatDung.1": "Cấp 1 — Đồ đá", "xacSuatDung.2": "Cấp 2 — Đồ đồng", "xacSuatDung.3": "Cấp 3 — Đồ sắt", "xacSuatDung.4": "Cấp 4 — Đế quốc",
  "cap.1": "Cấp 1 — Đồ đá", "cap.2": "Cấp 2 — Đồ đồng", "cap.3": "Cấp 3 — Đồ sắt", "cap.4": "Cấp 4 — Đế quốc",
  "coVanTl.nangCap": "Tiến trình nâng cấp 4 đời tại Lều trại",
  "nangCap.1": "Cấp 1 — Đồ đá", "nangCap.2": "Cấp 2 — Đồ đồng", "nangCap.3": "Cấp 3 — Đồ sắt", "nangCap.4": "Cấp 4 — Đế quốc"
});
Object.assign(QD.NHAN, {
  coVanTl: "🧠 Cố vấn phòng thủ Thung Lũng",
  batMacDinh: "Mặc định bật khi vắng mặt",
  heSoPhepOffline: "Hệ số hiệu lực phép Cố vấn offline (0..1)",
  phepCoSo: "Phép hỗ trợ cơ sở của Cố vấn",
  tang_cong: "Tăng công",
  tang_thu: "Tăng thủ (nhân sát thương nhận)",
  hoi_mau: "Hồi máu (tỉ lệ HP)",
  sat_thuong: "Đòn phép (tỉ lệ HP)",
  tenDoi: "Tên thời kỳ",
  moTu: "Mở từ thời kỳ"
});
QD.CHON = {
  "cau_hinh_tran_dau.tran.cheDoThang": [["vinh_quang", "Vinh quang"], ["chinh_phuc", "Chinh phục"]],
  "cau_hinh_tran_dau.tran.banDo.coMacDinh": [["nho", "Nhỏ (128×128)"], ["trung_binh", "Trung bình (160×160)"], ["lon", "Lớn (192×192)"]],
  "cau_hinh_tran_dau.may.macDinhDoKho": [["de", "Dễ"], ["vua", "Vừa"], ["kho", "Khó"]],
  "cau_hinh_tran_dau.coVan.capMacDinh": [[1, "Cấp 1 — Đồ đá"], [2, "Cấp 2 — Đồ đồng"], [3, "Cấp 3 — Đồ sắt"], [4, "Cấp 4 — Đế quốc"]],
  "cau_hinh_tran_dau.congBang.coVan": [[1, "Cấp 1 — Đồ đá"], [2, "Cấp 2 — Đồ đồng"], [3, "Cấp 3 — Đồ sắt"], [4, "Cấp 4 — Đế quốc"]],
  "cau_hinh.coVanTl.nangCap.1.moTu": [["do_da", "Đồ đá"], ["do_dong", "Đồ đồng"], ["do_sat", "Đồ sắt"], ["de_quoc", "Đế quốc"]],
  "cau_hinh.coVanTl.nangCap.2.moTu": [["do_da", "Đồ đá"], ["do_dong", "Đồ đồng"], ["do_sat", "Đồ sắt"], ["de_quoc", "Đế quốc"]],
  "cau_hinh.coVanTl.nangCap.3.moTu": [["do_da", "Đồ đá"], ["do_dong", "Đồ đồng"], ["do_sat", "Đồ sắt"], ["de_quoc", "Đế quốc"]],
  "cau_hinh.coVanTl.nangCap.4.moTu": [["do_da", "Đồ đá"], ["do_dong", "Đồ đồng"], ["do_sat", "Đồ sắt"], ["de_quoc", "Đế quốc"]]
};

QD.BANG = {
  kc_dt_loai_cong_trinh: {
    ten: "🏠 Bảng công trình (mỗi hàng = loại x cấp)", khoa: ["loai", "cap"],
    ghiChu: "Máu công trình = số câu x máu mỗi câu. Mỗi câu bé đánh đúng, công trình mất max(1, công người đánh - thủ). Công = công trình đánh trúng thì người đánh mất bấy nhiêu máu. Tầm có số = trụ (tự bắn); trống = công trình thường. Cấp 2, 3 của trụ là số nâng cấp (bước sau).",
    tieuDe: function (r) { return (r.ten || r.loai) + " · cấp " + r.cap + (r.mo ? "" : " (chưa mở)"); },
    cot: [["ten", "Tên", "chu"], ["mo", "Cho bé xây", "bool"], ["rong", "Rộng (ô)", "so"], ["sau", "Sâu (ô)", "so"], ["giay_xay", "Giây xây", "so"],
      ["gia_go", "Giá 🪵", "so"], ["gia_da", "Giá 🪨", "so"], ["gia_vang", "Giá 🟡", "so"], ["gia_sat", "Giá ⛓️", "so"], // 23/11/2026 KC_03C2: vàng mỏ 🟡
      ["gioi_han", "Tối đa mỗi bé", "soTrong"], ["mau_moi_cau", "Máu mỗi câu", "soTrong"], ["thu", "Thủ", "soTrong"], ["cong", "Công", "soTrong"],
      ["tam", "Tầm (ô)", "soTrong"], ["so_cau", "Số câu", "soTrong"], ["ti_le_dung", "Tỉ lệ đúng (0-1)", "soTrong"]]
  },
  kc_dt_loai_quai: {
    ten: "👾 Bảng quái rơi đồ", khoa: ["ma"],
    ghiChu: "Mỗi quái 7 ô đồ: mã đồ + % rơi (0-100). Ô để trống = không rơi gì. Số lượng mỗi lần rơi ở bảng danh mục đồ.",
    tieuDe: function (r) { return r.ten + " (" + r.ma + ")"; },
    cot: [["ten", "Tên", "chu"]].concat([1, 2, 3, 4, 5, 6, 7].reduce(function (a, i) {
      return a.concat([["vat_pham_" + i, "Đồ ô " + i, "do"], ["ti_le_" + i, "% rơi ô " + i, "so"]]);
    }, []))
  },
  kc_dt_vat_pham: {
    ten: "🎒 Danh mục đồ rơi", khoa: ["ma"],
    ghiChu: "Mỗi lần rơi: từ … đến … cái (quái Lv 1), mỗi Lv trên 1 cộng thêm \"thêm mỗi Lv\". Đồ nằm trên đất \"giây mất\" giây thì biến mất.",
    tieuDe: function (r) { return (r.bieu_tuong || "") + " " + r.ten + " (" + r.ma + ")"; },
    cot: [["ten", "Tên", "chu"], ["bieu_tuong", "Biểu tượng", "chu"], ["so_tu", "Số từ", "so"], ["so_den", "Số đến", "so"],
      ["them_moi_lv", "Thêm mỗi Lv", "so"], ["giay_mat", "Giây mất", "so"]]
  }
};

// ================================================================
// KHỞI ĐỘNG
// ================================================================
// TC_D18A (khung): mục này gắn vào khung QDT (qt_dt_khung.js) thay vì tự dựng; vỏ màn hình nằm ở đây, không còn trong HTML.
QDT.dangKyMuc({
  ma: "thongso", ten: "Thông số", bieuTuong: "🎛️", tieuDe: "Thông Số Đấu Trường Tri Thức",
  moTa: "Mọi số cân bằng của game. Số trong file của game chỉ là <strong>mặc định</strong>; ở đây chỉ lưu các ô bạn sửa khác mặc định. "
    + "Lưu xong là máy chủ dùng ngay, bé mở lại trang là thấy số mới (không phải chạy lại SQL). Bấm ↺ để về mặc định, "
    + "xem / hoàn tác các lần sửa ở 🕘 Lịch sử sửa. Kim cương thưởng (nếu có) nằm ở ⚙️ Cấu hình chung.",
  dung: function (than) {
    than.innerHTML = '<div class="qdHienLinkHop" id="qdHienLinkHop" hidden></div>'
      + '<div class="qdChips" id="qdChips" role="tablist" aria-label="Nhóm thông số"></div>'
      + '<div class="qdThanhCongCu"><input type="search" id="qdTim" placeholder="🔍 Tìm ô (vd: máu, tốc độ, giây...)" aria-label="Tìm ô">'
      + '<label class="qdChonSua"><input type="checkbox" id="qdChiSua"> Chỉ ô đã sửa</label>'
      + '<button class="adminNut adminNutPhu" id="qdLamMoi" type="button">🔄 Tải lại</button></div>'
      + '<div class="qdChuGiai"><span class="cgSua">khác mặc định</span><span class="cgLuu">chưa lưu</span></div>'
      + '<div class="qdTrangThai" id="qdTrangThai"></div>'
      + '<div class="qdLuoi" id="qdNoiDung"><p class="adminDangTai">Đang tải...</p></div>'
      + '<div class="qdThanhLuu" id="qdThanhLuu"><strong id="qdSoChuaLuu">0 ô chưa lưu</strong>'
      + '<input type="text" id="qdGhiChuLuu" maxlength="300" placeholder="Ghi chú lần sửa (không bắt buộc)">'
      + '<button class="adminNut adminNutPhu" id="qdBo" type="button">Bỏ</button>'
      + '<button class="adminNut" id="qdLuu" type="button">💾 Lưu</button></div>';
  },
  mo: function () { qdGanSuKien(); QD.daTai = true; qdTai(); },
  soChuaLuu: function () { return qdSoChuaLuu(); }
});

function qdEl(id) { return document.getElementById(id); }
function qdLaObj(v) { return v !== null && typeof v === "object" && !Array.isArray(v); }
function qdChep(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
function qdGiong(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
function qdLay(o, duong) { for (var i = 0; i < duong.length; i++) { if (o === null || o === undefined) return undefined; o = o[duong[i]]; } return o; }
function qdDat(o, duong, v) { for (var i = 0; i < duong.length - 1; i++) o = o[duong[i]]; o[duong[duong.length - 1]] = v; }
function qdHtml(s) { return String(s === null || s === undefined ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function qdChuSo(v) {
  if (v === undefined) return "(không có)";
  if (v === null) return "(trống)";
  if (typeof v === "boolean") return v ? "Bật" : "Tắt";
  if (Array.isArray(v) || qdLaObj(v)) return JSON.stringify(v).replace(/,/g, ", ");
  return String(v);
}

function qdNhan(duong) {
  var k = duong[duong.length - 1];
  if (typeof k === "number") return "#" + (k + 1);
  var truoc = duong.length > 1 ? duong[duong.length - 2] : "";
  return QD.NHAN_THEO_CHO[truoc + "." + k] || QD.NHAN[k] || k;
}

// ================================================================
// TẢI
// ================================================================
// KC_09B1: nhóm 🔊 Âm thanh do khung cây qt_kho_tieng.js tự tải + tự lưu (lịch sử chung với Thông số). Cây lưu xong thì
// chép bản đã lưu vào đây, để Thông số không giữ bản cũ của cài đặt âm thanh.
window.addEventListener("kcAmThanhDaLuu", function (su) {
  var ch = su.detail && su.detail.ch;
  if (!ch || !QD.daTai || !QD.md.cau_hinh_am_thanh) return;
  QD.daLuu.cau_hinh_am_thanh = qdChep(ch); QD.ht.cau_hinh_am_thanh = qdChep(ch);
  if (!QD.dangLuu && qdSoChuaLuu() === 0) qdTai(); // không có ô khác đang sửa: đọc lại để 🕘 Lịch sử có lần lưu này
});

// TC_D12C1: mục 🪖 Quân (qt_dt_quan.js) lưu file cau_hinh -> đọc lại nếu ở đây không có ô đang sửa
window.addEventListener("kcDtCauHinhDaLuu", function (su) {
  if (su.detail && su.detail.tu === "thongso") return;
  if (QD.daTai && !QD.dangLuu && qdSoChuaLuu() === 0) qdTai();
});

function qdTai() {
  qdBaoTrangThai("Đang tải số mặc định và phần đã sửa…", "");
  var md = Object.keys(QD.URL).map(function (t) {
    return fetch(QD.URL[t], { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(t + ": HTTP " + r.status); return r.json(); });
  });
  return Promise.all([Promise.all(md), adminGoiRpc("kc_dt_admin_thong_so", {})]).then(function (kq) {
    var dsMd = kq[0], may = kq[1] || {};
    QD.coMayChu = !!may.thanhCong;
    var sua = (QD.coMayChu && may.sua) || {};
    Object.keys(QD.URL).forEach(function (t, i) {
      QD.md[t] = dsMd[i];
      QD.daLuu[t] = KC_DT_CAU_HINH.tron(dsMd[i], sua[t]);
      QD.ht[t] = qdChep(QD.daLuu[t]);
    });
    QD.bang = { kc_dt_loai_cong_trinh: may.congTrinh || [], kc_dt_loai_quai: may.quai || [], kc_dt_vat_pham: may.vatPham || [] };
    QD.bangSua = { kc_dt_loai_cong_trinh: {}, kc_dt_loai_quai: {}, kc_dt_vat_pham: {} };
    QD.lichSu = may.lichSu || [];
    if (QD.coMayChu) {
      qdBaoTrangThai("", "");
    } else {
      qdBaoTrangThai("⚠️ Chưa đọc được máy chủ (" + (may.thongBao || "lỗi không rõ") + "). Trang đang hiện SỐ MẶC ĐỊNH, chưa lưu được. "
        + "Nếu chưa chạy SQL TC_D18A (repo_rieng SQL/supabase_tc_d18a_thong_so.sql) thì chạy trong Supabase rồi bấm 🔄.", "loi");
    }
    qdVe();
  }).catch(function (e) {
    qdBaoTrangThai("❌ Không tải được file số mặc định: " + e.message, "loi");
  });
}

function qdBaoTrangThai(chu, kieu) {
  var o = qdEl("qdTrangThai");
  o.textContent = chu;
  o.className = "qdTrangThai" + (chu ? " hien" : "") + (kieu ? " " + kieu : "");
}

// ================================================================
// VẼ
// ================================================================
function qdVe() {
  qdVeHienLink();
  var chips = QD.NHOM.map(function (n) {
    return '<button type="button" class="qdChip' + (n.ma === QD.nhom ? " dangChon" : "") + '" data-nhom="' + n.ma + '">' + qdHtml(n.ten)
      + '<span class="qdSoChip" data-so-nhom="' + n.ma + '"></span></button>';
  }).join("");
  qdEl("qdChips").innerHTML = chips;
  var nhom = QD.NHOM.find(function (n) { return n.ma === QD.nhom; }) || QD.NHOM[0];
  var html = "";
  if (nhom.ma === "lichsu") {
    html = qdVeLichSu();
  } else if (nhom.tuVe) {
    html = nhom.tuVe();
  } else {
    (nhom.the || []).forEach(function (t) { html += qdVeThe(t[0], t[1], t[2] || {}); });
    (nhom.bang || []).forEach(function (b) { html += qdVeBang(b); });
    if (!html) html = '<p class="adminGhiChu">Không có số nào ở nhóm này.</p>';
  }
  qdEl("qdNoiDung").innerHTML = html;
  if (nhom.sauVe) nhom.sauVe(); // KC_09B1: gắn khung cây âm thanh
  else if (window.QKT_CAY) window.QKT_CAY.dungNghe();
  qdLoc();
  qdCapNhatDem();
}

/** Các khoá được dùng ở thẻ riêng (để khối "*" bỏ qua) */
function qdKhoaDaDung(tep) {
  var kq = {};
  QD.NHOM.forEach(function (n) { (n.the || []).forEach(function (t) { if (t[0] === tep && t[1] !== "*") kq[t[1]] = true; }); });
  return kq;
}

function qdGhiChuThe(tep, khoa, giaTri) {
  var ds = (QD.GHI_CHU[tep + "." + khoa] || []).map(function (k) { return QD.md[tep][k]; }).filter(Boolean);
  if (qdLaObj(giaTri)) Object.keys(giaTri).forEach(function (k) { if (k.indexOf("_ghiChu") === 0) ds.push(giaTri[k]); });
  if (!ds.length) return "";
  return '<details class="qdGiaiThich"><summary>ℹ️ Giải thích</summary>' + ds.map(function (g) { return "<p>" + qdHtml(g) + "</p>"; }).join("") + "</details>";
}

function qdVeThe(tep, khoa, tuyChon) {
  var ht = QD.ht[tep];
  if (!ht) return "";
  if (khoa === "*") {
    var daDung = qdKhoaDaDung(tep), le = [], html = "";
    Object.keys(ht).forEach(function (k) {
      if (k.charAt(0) === "_" || daDung[k] || k === "phienBan" || k === "hienLink") return;
      if (qdLaObj(ht[k])) html += qdTheHtml(tep, [k], qdNhan([k]), qdGhiChuThe(tep, k, ht[k]));
      else le.push(k);
    });
    if (le.length) {
      var dong = le.map(function (k) { return qdDongHtml(tep, [k]); }).join("");
      html = qdTheBoc(tep, "Chung", qdGhiChuThe(tep, "*", null), dong) + html;
    }
    return html;
  }
  if (!(khoa in ht)) return "";
  if (tuyChon.moiCon && qdLaObj(ht[khoa])) {
    var dau = '<div class="qdGhiChuNhom">' + qdGhiChuThe(tep, khoa, ht[khoa]) + "</div>";
    return dau + Object.keys(ht[khoa]).filter(function (k) { return k.charAt(0) !== "_"; }).map(function (k) {
      return qdTheHtml(tep, [khoa, k], qdNhan([khoa, k]), "");
    }).join("");
  }
  if (!qdLaObj(ht[khoa])) return qdTheBoc(tep, qdNhan([khoa]), "", qdDongHtml(tep, [khoa]));
  return qdTheHtml(tep, [khoa], qdNhan([khoa]), qdGhiChuThe(tep, khoa, ht[khoa]));
}

function qdTheBoc(tep, tieuDe, ghiChu, ruot) {
  return '<section class="qdThe" data-the><h4>' + qdHtml(tieuDe) + ' <span class="qdTep">' + qdHtml(QD.TEN_TEP[tep]) + "</span></h4>"
    + ghiChu + '<div class="qdDsO">' + ruot + "</div></section>";
}

function qdTheHtml(tep, duong, tieuDe, ghiChu) {
  var ruot = qdKhoiHtml(tep, duong, qdLay(QD.ht[tep], duong));
  // công trình có hàng trong bảng: các số bảng giữ ẩn ở đây
  if (tep === "cau_hinh" && duong[0] === "congTrinh" && duong.length === 2 && qdCoTrongBang(duong[1])) {
    ghiChu += '<p class="qdNhacBang">Tên, cỡ móng, giá, giây xây, giới hạn và số trận của nhà này sửa ở <strong>Bảng công trình</strong> cuối trang.</p>';
  }
  return qdTheBoc(tep, tieuDe, ghiChu, ruot || '<p class="adminGhiChu">Không có số riêng.</p>');
}

function qdCoTrongBang(loai) {
  return (QD.bang.kc_dt_loai_cong_trinh || []).some(function (r) { return r.loai === loai; });
}

function qdKhoiHtml(tep, duong, gt) {
  var html = "";
  var anBang = tep === "cau_hinh" && duong[0] === "congTrinh" && duong.length === 2 && qdCoTrongBang(duong[1]);
  var cacKhoa = Array.isArray(gt) ? gt.map(function (_, i) { return i; }) : Object.keys(gt);
  cacKhoa.forEach(function (k) {
    if (typeof k === "string" && k.charAt(0) === "_") return;
    if (anBang && QD.CT_BANG_GIU.indexOf(k) >= 0) return;
    var p = duong.concat([k]), v = gt[k];
    if (qdLaObj(v) || (Array.isArray(v) && v.some(qdLaObj))) {
      html += '<div class="qdCon"><div class="qdTenCon">' + qdHtml(qdNhan(p)) + ' <code>' + qdHtml(k) + "</code></div>" + qdKhoiHtml(tep, p, v) + "</div>";
    } else if (QD.CHON[tep + "." + p.join(".")] || typeof (qdLay(QD.md[tep], p) === undefined ? v : qdLay(QD.md[tep], p)) !== "string") {
      html += qdDongHtml(tep, p); // chữ (tên, biểu tượng, mã) không phải thông số: không hiện (trừ ô có danh sách chọn QD.CHON)
    }
  });
  return html;
}

function qdKieuO(v, k, tep, duong) {
  if (tep && duong && QD.CHON[tep + "." + duong.join(".")]) return "chon";
  if (typeof v === "number" || v === null) return "so";
  if (typeof v === "boolean") return "bool";
  if (Array.isArray(v)) return "mang";
  if (typeof v === "string") return (k === "ten" || k === "bieuTuong") ? "chu" : "doc";
  return "doc";
}

function qdChuanCapCoVanCu(v) {
  if (typeof v === "string") {
    var s = v.trim().toLowerCase();
    if (s === "so" || s === "do_da") return 1;
    if (s === "trung" || s === "do_dong") return 2;
    if (s === "cao" || s === "do_sat") return 3;
    if (s === "de_quoc") return 4;
  }
  return v;
}

function qdGiaTriChon(v, dsChon, khoa) {
  var val = (khoa === "cau_hinh_tran_dau.coVan.capMacDinh" || khoa === "cau_hinh_tran_dau.congBang.coVan")
    ? qdChuanCapCoVanCu(v) : v;
  for (var i = 0; i < dsChon.length; i++) {
    if (String(dsChon[i][0]) === String(val)) return dsChon[i][0];
  }
  return val;
}

function qdDongHtml(tep, duong) {
  var v = qdLay(QD.ht[tep], duong), md = qdLay(QD.md[tep], duong), k = duong[duong.length - 1];
  var kieu = qdKieuO(md === undefined ? v : md, k, tep, duong), o;
  var thuoc = ' data-tep="' + tep + '" data-duong="' + qdHtml(JSON.stringify(duong)) + '" data-kieu="' + kieu + '"';
  if (kieu === "so") o = '<input type="number" step="any" inputmode="decimal" class="qdNhap"' + thuoc + ' value="' + (v === null || v === undefined ? "" : v) + '">';
  else if (kieu === "bool") o = '<select class="qdNhap"' + thuoc + '><option value="true"' + (v ? " selected" : "") + '>Bật</option><option value="false"' + (v ? "" : " selected") + ">Tắt</option></select>";
  else if (kieu === "chon") {
    var khoaChon = tep + "." + duong.join(".");
    var dsChon = QD.CHON[khoaChon];
    var vChon = qdGiaTriChon(v, dsChon, khoaChon);
    o = '<select class="qdNhap"' + thuoc + ">" + dsChon.map(function (c) {
      return '<option value="' + qdHtml(c[0]) + '"' + (String(c[0]) === String(vChon) ? " selected" : "") + ">" + qdHtml(c[1]) + "</option>";
    }).join("") + "</select>";
  }
  else if (kieu === "mang") o = '<input type="text" class="qdNhap qdMang" spellcheck="false"' + thuoc + ' value="' + qdHtml(JSON.stringify(v)) + '">';
  else if (kieu === "chu") o = '<input type="text" class="qdNhap"' + thuoc + ' value="' + qdHtml(v) + '">';
  else o = '<span class="qdChiDoc" title="Mã dùng trong code, không sửa ở đây">' + qdHtml(qdChuSo(v)) + "</span>";
  var tim = (qdNhan(duong) + " " + duong.join(" ")).toLowerCase();
  return '<div class="qdO' + qdLopO(tep, duong) + '" data-o data-tim="' + qdHtml(tim) + '">'
    + '<div class="qdTen" title="' + qdHtml(tep + ": " + duong.join(".")) + '">' + qdHtml(qdNhan(duong)) + ' <code>' + qdHtml(k) + "</code></div>"
    + '<div class="qdO_nhap">' + o + "</div>"
    + '<div class="qdMd">mặc định <b>' + qdHtml(qdChuSo(md)) + "</b>"
    + (kieu === "doc" ? "" : ' <button type="button" class="qdVe" data-ve title="Về số mặc định">↺</button>') + "</div></div>";
}

function qdLopO(tep, duong) {
  var v = qdLay(QD.ht[tep], duong);
  return (qdGiong(v, qdLay(QD.md[tep], duong)) ? "" : " daSua") + (qdGiong(v, qdLay(QD.daLuu[tep], duong)) ? "" : " chuaLuu");
}

// ----- bảng Supabase -----
function qdKhoaHang(bang, r) { return QD.BANG[bang].khoa.map(function (k) { return r[k]; }).join("|"); }

function qdVeBang(bang) {
  var def = QD.BANG[bang], hang = QD.bang[bang] || [];
  var dau = '<section class="qdThe qdTheBang" data-the><h4>' + qdHtml(def.ten) + ' <span class="qdTep">Supabase</span></h4>'
    + '<p class="adminGhiChu">' + qdHtml(def.ghiChu) + "</p>";
  if (!QD.coMayChu) return dau + '<p class="adminGhiChu">Chưa đọc được máy chủ nên chưa hiện bảng.</p></section>';
  if (!hang.length) return dau + '<p class="adminGhiChu">Bảng chưa có hàng nào.</p></section>';
  var dsDo = (QD.bang.kc_dt_vat_pham || []).map(function (v) { return v.ma; });
  var th = "<th>" + (bang === "kc_dt_loai_cong_trinh" ? "Công trình" : "Mã") + "</th>" + def.cot.map(function (c) { return "<th>" + qdHtml(c[1]) + "</th>"; }).join("");
  var tr = hang.map(function (r) {
    var kh = qdKhoaHang(bang, r), sua = QD.bangSua[bang][kh] || {};
    var tim = (def.tieuDe(r) + " " + kh).toLowerCase();
    var td = def.cot.map(function (c) {
      var ten = c[0], v = (ten in sua) ? sua[ten] : r[ten], thuoc = ' data-bang="' + bang + '" data-khoa="' + qdHtml(kh) + '" data-cot="' + ten + '" data-kieu="' + c[2] + '"';
      var o;
      if (c[2] === "bool") o = '<select class="qdNhapBang"' + thuoc + '><option value="true"' + (v ? " selected" : "") + '>Có</option><option value="false"' + (v ? "" : " selected") + ">Không</option></select>";
      else if (c[2] === "do") o = '<select class="qdNhapBang"' + thuoc + '><option value="">—</option>' + dsDo.map(function (m) {
        return '<option value="' + qdHtml(m) + '"' + (m === v ? " selected" : "") + ">" + qdHtml(m) + "</option>"; }).join("") + "</select>";
      else if (c[2] === "chu") o = '<input type="text" class="qdNhapBang"' + thuoc + ' value="' + qdHtml(v) + '">';
      else o = '<input type="number" step="any" inputmode="decimal" class="qdNhapBang"' + thuoc + ' value="' + (v === null || v === undefined ? "" : v) + '"' + (c[2] === "soTrong" ? ' placeholder="trống"' : "") + ">";
      return '<td data-nhan="' + qdHtml(c[1]) + '" class="' + ((ten in sua) ? "chuaLuu" : "") + '">' + o + "</td>";
    }).join("");
    return '<tr data-o data-tim="' + qdHtml(tim) + '" class="' + (Object.keys(sua).length ? "chuaLuu" : "") + '"><th class="qdTenHang">' + qdHtml(def.tieuDe(r)) + "</th>" + td + "</tr>";
  }).join("");
  return dau + '<div class="qdCuonBang"><table class="qdBang"><thead><tr>' + th + "</tr></thead><tbody>" + tr + "</tbody></table></div></section>";
}

// ----- lịch sử -----
function qdPhang(o, tien, kq) {
  kq = kq || {};
  if (qdLaObj(o)) Object.keys(o).forEach(function (k) { if (k.charAt(0) !== "_") qdPhang(o[k], tien ? tien + "." + k : k, kq); });
  else kq[tien] = o;
  return kq;
}

function qdKhacNhau(a, b) {
  var pa = qdPhang(a, ""), pb = qdPhang(b, ""), ds = [];
  Object.keys(Object.assign({}, pa, pb)).forEach(function (k) {
    if (!qdGiong(pa[k], pb[k])) ds.push({ k: k, cu: pa[k], moi: pb[k] });
  });
  return ds;
}

function qdVeLichSu() {
  if (!QD.coMayChu) return '<p class="adminGhiChu">Chưa đọc được máy chủ nên chưa có lịch sử.</p>';
  if (!QD.lichSu.length) return '<p class="adminGhiChu">Chưa có lần sửa nào.</p>';
  return '<section class="qdThe qdTheBang"><h4>🕘 60 lần sửa gần nhất</h4><p class="adminGhiChu">↩ Hoàn tác = trả lại số trước lần sửa đó (ghi thành một lần sửa mới, hoàn tác tiếp được).</p>'
    + '<ul class="qdLichSu">' + QD.lichSu.map(function (l) {
      var ds, tieuDe;
      if (l.loai === "tep") {
        tieuDe = QD.TEN_TEP[l.ten] || l.ten;
        var md = QD.md[l.ten] || {};
        ds = qdKhacNhau(KC_DT_CAU_HINH.tron(md, l.cu), KC_DT_CAU_HINH.tron(md, l.moi));
      } else if (l.loai === "tai_khoan") {
        tieuDe = "👤 Tài khoản › " + l.ten;
        ds = qdKhacNhau(l.cu || {}, l.moi || {});
      } else {
        tieuDe = (QD.BANG[l.ten] ? QD.BANG[l.ten].ten : l.ten) + " › " + (l.moi && QD.BANG[l.ten] ? QD.BANG[l.ten].tieuDe(l.moi) : JSON.stringify(l.khoa));
        ds = qdKhacNhau(l.cu || {}, l.moi || {});
      }
      var dong = ds.slice(0, 8).map(function (d) { return "<li><code>" + qdHtml(d.k) + "</code>: " + qdHtml(qdChuSo(d.cu)) + " → <b>" + qdHtml(qdChuSo(d.moi)) + "</b></li>"; }).join("")
        + (ds.length > 8 ? "<li>… và " + (ds.length - 8) + " ô khác</li>" : "") + (ds.length ? "" : "<li>(về như cũ)</li>");
      return '<li class="qdMucLs"><div class="qdDauLs"><span>#' + l.id + " · " + qdHtml(typeof adminDinhDangGio === "function" ? adminDinhDangGio(l.luc) : l.luc)
        + " · " + qdHtml(l.boi || "") + "</span><strong>" + qdHtml(tieuDe) + "</strong>"
        + '<button type="button" class="adminNut adminNutPhu" data-hoan-tac="' + l.id + '">↩ Hoàn tác</button></div>'
        + (l.ghi_chu ? '<div class="qdGhiChuLs">“' + qdHtml(l.ghi_chu) + "”</div>" : "") + "<ul>" + dong + "</ul></li>";
    }).join("") + "</ul></section>";
}

// ================================================================
// SỬA, LỌC, ĐẾM
// ================================================================
function qdGanSuKien() {
  var man = qdEl("manhinh-" + QD.MAN);
  man.addEventListener("click", function (su) {
    var t = su.target;
    var chip = t.closest("[data-nhom]");
    if (chip) { QD.nhom = chip.getAttribute("data-nhom"); qdVe(); return; }
    if (t.closest("[data-ve]")) { qdVeMacDinh(t.closest("[data-o]")); return; }
    var ht = t.closest("[data-hoan-tac]");
    if (ht) { qdHoanTac(Number(ht.getAttribute("data-hoan-tac"))); return; }
  });
  man.addEventListener("change", function (su) {
    if (su.target.classList.contains("qdNhap")) qdNhan_O(su.target);
    if (su.target.classList.contains("qdNhapBang")) qdNhan_Bang(su.target);
  });
  man.addEventListener("input", function (su) {
    if (su.target.classList.contains("qdNhap") && su.target.tagName === "INPUT") qdNhan_O(su.target, true);
  });
  qdEl("qdTim").addEventListener("input", function () { QD.tim = this.value.trim().toLowerCase(); qdLoc(); });
  qdEl("qdChiSua").addEventListener("change", function () { QD.chiSua = this.checked; qdLoc(); });
  qdEl("qdLamMoi").addEventListener("click", function () {
    if (qdSoChuaLuu() > 0 && !confirm("Bỏ " + qdSoChuaLuu() + " ô chưa lưu và tải lại?")) return;
    qdTai();
  });
  qdEl("qdLuu").addEventListener("click", qdLuu);
  qdEl("qdBo").addEventListener("click", function () {
    if (!confirm("Bỏ mọi ô chưa lưu?")) return;
    Object.keys(QD.ht).forEach(function (t) { QD.ht[t] = qdChep(QD.daLuu[t]); });
    Object.keys(QD.bangSua).forEach(function (b) { QD.bangSua[b] = {}; });
    qdVe();
  });
}

/** Đọc ô nhập -> giá trị; undefined = chưa hợp lệ */
function qdDocO(el) {
  var kieu = el.getAttribute("data-kieu"), s = el.value;
  if (kieu === "bool") return s === "true";
  if (kieu === "chu") return s;
  if (kieu === "mang") { try { var v = JSON.parse(s); return Array.isArray(v) ? v : undefined; } catch (e) { return undefined; } }
  if (kieu === "so" || kieu === "soTrong") {
    if (s.trim() === "") return kieu === "soTrong" ? null : undefined;
    var n = Number(s);
    return isFinite(n) ? n : undefined;
  }
  if (kieu === "chon") {
    var tepC = el.getAttribute("data-tep"), duongC = el.getAttribute("data-duong");
    var dsC = tepC && duongC ? QD.CHON[tepC + "." + JSON.parse(duongC).join(".")] : null;
    if (dsC) {
      for (var i = 0; i < dsC.length; i++) {
        if (String(dsC[i][0]) === String(s)) return dsC[i][0];
      }
    }
    return s;
  }
  if (kieu === "do") return s === "" ? null : s;
  return s;
}

function qdNhan_O(el, dangGo) {
  var tep = el.getAttribute("data-tep"), duong = JSON.parse(el.getAttribute("data-duong"));
  var v = qdDocO(el), dong = el.closest("[data-o]");
  if (v === undefined) {
    // ô số đang gõ dở ("", "-") hoặc mảng chưa đúng dạng: báo, chưa ghi
    dong.classList.add("loi");
    return;
  }
  dong.classList.remove("loi");
  if (v === null && qdLay(QD.md[tep], duong) !== null) { dong.classList.add("loi"); return; }
  qdDat(QD.ht[tep], duong, v);
  dong.className = "qdO" + qdLopO(tep, duong);
  qdCapNhatDem();
  if (!dangGo) qdLoc();
}

function qdNhan_Bang(el) {
  var bang = el.getAttribute("data-bang"), kh = el.getAttribute("data-khoa"), cot = el.getAttribute("data-cot");
  var v = qdDocO(el), td = el.closest("td"), tr = el.closest("tr");
  var goc = (QD.bang[bang] || []).find(function (r) { return qdKhoaHang(bang, r) === kh; });
  if (v === undefined) { td.classList.add("loi"); return; }
  td.classList.remove("loi");
  var sua = QD.bangSua[bang][kh] || (QD.bangSua[bang][kh] = {});
  if (goc && qdGiong(goc[cot], v)) delete sua[cot]; else sua[cot] = v;
  if (!Object.keys(sua).length) delete QD.bangSua[bang][kh];
  td.classList.toggle("chuaLuu", cot in sua);
  tr.classList.toggle("chuaLuu", !!QD.bangSua[bang][kh]);
  qdCapNhatDem();
}

function qdVeMacDinh(dong) {
  var el = dong.querySelector(".qdNhap");
  var tep = el.getAttribute("data-tep"), duong = JSON.parse(el.getAttribute("data-duong"));
  var md = qdChep(qdLay(QD.md[tep], duong));
  qdDat(QD.ht[tep], duong, md);
  var kieu = el.getAttribute("data-kieu");
  if (kieu === "bool") el.value = md ? "true" : "false";
  else if (kieu === "mang") el.value = JSON.stringify(md);
  else el.value = md === null ? "" : String(md);
  dong.className = "qdO" + qdLopO(tep, duong);
  qdCapNhatDem();
}

function qdLoc() {
  var tim = QD.tim, chiSua = QD.chiSua;
  var cacThe = qdEl("qdNoiDung").querySelectorAll("[data-the]");
  for (var i = 0; i < cacThe.length; i++) {
    var dsO = cacThe[i].querySelectorAll("[data-o]"), hien = 0;
    for (var j = 0; j < dsO.length; j++) {
      var o = dsO[j];
      var ok = (!tim || o.getAttribute("data-tim").indexOf(tim) >= 0)
        && (!chiSua || o.classList.contains("daSua") || o.classList.contains("chuaLuu"));
      o.style.display = ok ? "" : "none";
      if (ok) hien++;
    }
    var cacCon = cacThe[i].querySelectorAll(".qdCon");
    for (var c = cacCon.length - 1; c >= 0; c--) {
      var coO = Array.prototype.some.call(cacCon[c].querySelectorAll("[data-o]"), function (x) { return x.style.display !== "none"; });
      cacCon[c].style.display = coO ? "" : "none";
    }
    cacThe[i].style.display = (hien || (!tim && !chiSua && !dsO.length)) ? "" : "none";
  }
}

function qdSoChuaLuuTep(t) {
  if (!QD.ht[t]) return 0;
  return qdKhacNhau(QD.daLuu[t], QD.ht[t]).length;
}

function qdSoChuaLuu() {
  var so = 0;
  Object.keys(QD.ht).forEach(function (t) { so += qdSoChuaLuuTep(t); });
  Object.keys(QD.bangSua).forEach(function (b) { Object.keys(QD.bangSua[b]).forEach(function (k) { so += Object.keys(QD.bangSua[b][k]).length; }); });
  return so;
}

function qdCapNhatDem() {
  var so = qdSoChuaLuu();
  var thanh = qdEl("qdThanhLuu");
  thanh.classList.toggle("hien", so > 0);
  qdEl("qdSoChuaLuu").textContent = so + " ô chưa lưu";
  qdEl("qdLuu").disabled = QD.dangLuu || !QD.coMayChu;
  // số ô khác mặc định theo nhóm (chip)
  QD.NHOM.forEach(function (n) {
    var o = document.querySelector('[data-so-nhom="' + n.ma + '"]');
    if (!o) return;
    var dem = 0;
    (n.the || []).forEach(function (t) {
      var tep = t[0];
      if (!QD.ht[tep]) return;
      if (t[1] === "*") {
        var daDung = qdKhoaDaDung(tep);
        Object.keys(QD.ht[tep]).forEach(function (k) { if (k.charAt(0) !== "_" && !daDung[k] && k !== "phienBan" && k !== "hienLink") dem += qdKhacNhau(QD.md[tep][k], QD.ht[tep][k]).length; });
      } else {
        dem += qdKhacNhau(QD.md[tep][t[1]], QD.ht[tep][t[1]]).length;
      }
    });
    (n.bang || []).forEach(function (b) { dem += Object.keys(QD.bangSua[b] || {}).length; });
    o.textContent = dem ? String(dem) : "";
  });
}

// ================================================================
// LƯU, HOÀN TÁC
// ================================================================
function qdLuu() {
  if (QD.dangLuu || !QD.coMayChu) return;
  var loi = qdEl("qdNoiDung").querySelector(".loi");
  if (loi) { adminBaoTin("❌ Còn ô chưa đúng dạng (tô đỏ). Sửa lại rồi lưu.", false); return; }
  var ghiChu = qdEl("qdGhiChuLuu").value.trim() || null;
  var viec = [];
  Object.keys(QD.ht).forEach(function (t) {
    if (!qdSoChuaLuuTep(t)) return;
    var sua = KC_DT_CAU_HINH.khac(QD.md[t], QD.ht[t]) || {};
    var giu = qdChep(QD.ht[t]);
    viec.push({ ten: QD.TEN_TEP[t], giu: function () { QD.ht[t] = giu; }, goi: function () { return adminGoiRpc("kc_dt_admin_luu_thong_so", { p_ten: t, p_sua: sua, p_ghi_chu: ghiChu }); } });
  });
  Object.keys(QD.bangSua).forEach(function (b) {
    var ds = Object.keys(QD.bangSua[b]).map(function (kh) {
      var goc = QD.bang[b].find(function (r) { return qdKhoaHang(b, r) === kh; }), khoa = {};
      QD.BANG[b].khoa.forEach(function (k) { khoa[k] = goc[k]; });
      return { khoa: khoa, moi: QD.bangSua[b][kh] };
    });
    var giuB = qdChep(QD.bangSua[b]);
    if (ds.length) viec.push({ ten: QD.BANG[b].ten, giu: function () { QD.bangSua[b] = giuB; }, goi: function () { return adminGoiRpc("kc_dt_admin_luu_bang", { p_bang: b, p_ds: ds, p_ghi_chu: ghiChu }); } });
  });
  if (!viec.length) return;
  QD.dangLuu = true; qdCapNhatDem();
  qdEl("qdLuu").textContent = "Đang lưu…";
  var loiDs = [], hong = [];
  viec.reduce(function (p, v) {
    return p.then(function () { return v.goi().then(function (kq) {
      if (!kq || !kq.thanhCong) { loiDs.push(v.ten + ": " + ((kq && kq.thongBao) || "lỗi")); hong.push(v); }
    }); });
  }, Promise.resolve()).then(function () {
    QD.dangLuu = false;
    qdEl("qdLuu").textContent = "💾 Lưu";
    if (!loiDs.length) qdEl("qdGhiChuLuu").value = "";
    window.dispatchEvent(new CustomEvent("kcDtCauHinhDaLuu", { detail: { tu: "thongso" } })); // TC_D12C1: mục 🪖 Quân đọc lại
    return qdTai();
  }).then(function () {
    // phần lưu hỏng: giữ lại các ô chưa lưu để sửa tiếp (phần lưu được đã nạp lại từ máy chủ)
    if (hong.length) { hong.forEach(function (v) { v.giu(); }); qdVe(); adminBaoTin("❌ " + loiDs.join(" · "), false); }
    else adminBaoTin("✅ Đã lưu. Game dùng số mới từ lần bé mở trang kế tiếp.", true);
  });
}

// ================================================================
// TC_D05F: NHÓM 🔊 ÂM THANH (cau_hinh_am_thanh.json + phần sửa; người dùng 21/11/2026: "Chuyển mọi âm thanh
// trong đấu trường vào cài đặt, bao gồm âm thanh tướng phát chiêu. Mỗi kỹ năng đều có âm thanh riêng")
// Mỗi tiếng / mỗi chiêu một khối: có kêu, độ to, file thu thật (thư viện), độ to file, chồng / thay, file chờ, ▶ nghe.
// Ô dùng chung luật của trang (vàng = khác mặc định, xanh = chưa lưu, ↺, đếm, tìm); lưu chung nút 💾.
// ================================================================
QD.NHOM_AM = [
  { ma: "chieu", ten: "✨ Tiếng chiêu của tướng (mỗi chiêu một tiếng)",
    ghiChu: "Kêu khi tên chiêu hiện chữ to trên sân. Chưa gắn file thì mỗi chiêu một tiếng trống tự tạo, cao độ riêng. Tiếng bên trong chiêu (lửa rơi, gió hú...) ở nhóm \"Tiếng trong chiêu vùng\"." },
  { ma: "don", ten: "⚔️ Đòn đánh, đỡ, né, di chuyển" },
  { ma: "vung", ten: "🌪️ Tiếng trong chiêu vùng" },
  { ma: "ket", ten: "🏁 Thắng, thua, kèn lệnh" }
];
QD.TEN_NHAC = { tran: "Trận thường", trum: "Trận trùm", thang: "Đoạn kết khi thắng", thua: "Đoạn kết khi thua" };

function qdChonHtml(tep, duong, nhan, luaChon) {
  var v = qdLay(QD.ht[tep], duong), md = qdLay(QD.md[tep], duong);
  var co = luaChon.some(function (l) { return l[0] === v; });
  if (!co) luaChon = luaChon.concat([[v, v + " (không có trong thư viện)"]]);
  var thuoc = ' data-tep="' + tep + '" data-duong="' + qdHtml(JSON.stringify(duong)) + '" data-kieu="chon"';
  var tenMd = (luaChon.find(function (l) { return l[0] === md; }) || [md, md])[1];
  var tim = (nhan + " " + duong.join(" ")).toLowerCase();
  return '<div class="qdO' + qdLopO(tep, duong) + '" data-o data-tim="' + qdHtml(tim) + '">'
    + '<div class="qdTen" title="' + qdHtml(tep + ": " + duong.join(".")) + '">' + qdHtml(nhan) + ' <code>' + qdHtml(duong[duong.length - 1]) + "</code></div>"
    + '<div class="qdO_nhap"><select class="qdNhap"' + thuoc + ">" + luaChon.map(function (l) {
      return '<option value="' + qdHtml(l[0]) + '"' + (l[0] === v ? " selected" : "") + ">" + qdHtml(l[1]) + "</option>"; }).join("") + "</select></div>"
    + '<div class="qdMd">mặc định <b>' + qdHtml(tenMd || "(trống)") + '</b> <button type="button" class="qdVe" data-ve title="Về mặc định">↺</button></div></div>';
}

// KC_09B1 (người dùng 21/11/2026: "kho âm thanh trong đấu trường tri thức cũng nên chỉnh lại theo hình thức này"):
// nhóm 🔊 Âm thanh = khung CÂY NỘI DUNG dùng chung với Quản trị › 🎵 Kho tiếng (qt_kho_tieng.js, chỉ nhánh Đấu Trường).
// Khung tự tải, tự lưu (kc_dt_admin_luu_thong_so 'cau_hinh_am_thanh', vẫn vào lịch sử + hoàn tác ở đây).
function qdVeAmThanh() {
  return window.QKT_CAY ? '<div class="qdAmCayCho" id="qdAmCayCho"></div>' : '<p class="adminGhiChu">Chưa nạp được khung âm thanh (qt_kho_tieng.js).</p>';
}
function qdSauVeAmThanh() {
  var o = qdEl("qdAmCayCho");
  if (o && window.QKT_CAY) window.QKT_CAY.gan(o, { nhanh: "dt" });
}

// ================================================================
// TC_D18B: BẬT / ẨN & KHÓA LINK ĐẤU TRƯỜNG CHO MỌI TÀI KHOẢN (lưu ngay vào cau_hinh.hienLink)
// ================================================================
function qdVeHienLink() {
  var hop = qdEl("qdHienLinkHop");
  if (!hop) return;
  if (!QD.daLuu.cau_hinh) { hop.hidden = true; return; }
  var hien = QD.daLuu.cau_hinh.hienLink !== false;
  hop.hidden = false;
  hop.className = "qdHienLinkHop" + (hien ? "" : " dangAn");
  hop.innerHTML = '<div class="qdHienLinkThongTin">'
    + '<strong>🏰 Link Đấu Trường Tri Thức ở trang Trò Chơi</strong>'
    + '<span class="qdHienLinkNhan ' + (hien ? "dangHien" : "dangAn") + '">'
    + (hien ? "🟢 Đang mở (mọi tài khoản truy cập được)" : "🔒 Đang ẩn & khóa truy cập (mọi tài khoản)")
    + '</span></div>'
    + '<button type="button" id="qdNutHienLink" class="adminNut ' + (hien ? "adminNutPhu" : "adminNutThanhCong") + '"'
    + (!QD.coMayChu || QD.dangLuu ? " disabled" : "") + '>'
    + (QD.dangLuu ? "Đang lưu…" : (hien ? "🔒 Ẩn & khóa game" : "👁️ Mở lại game")) + '</button>';
  var nut = qdEl("qdNutHienLink");
  if (nut) nut.addEventListener("click", qdDoiHienLink);
}

function qdDoiHienLink() {
  if (!QD.coMayChu || QD.dangLuu || !QD.daLuu.cau_hinh || !QD.md.cau_hinh) return;
  var moi = !(QD.daLuu.cau_hinh.hienLink !== false);
  var banLuu = qdChep(QD.daLuu.cau_hinh);
  banLuu.hienLink = moi;
  var sua = KC_DT_CAU_HINH.khac(QD.md.cau_hinh, banLuu) || {};
  var ghiChu = moi ? "Mở lại link Đấu Trường Tri Thức" : "Ẩn và khóa link Đấu Trường Tri Thức";
  QD.dangLuu = true;
  qdVeHienLink();
  qdCapNhatDem();
  adminGoiRpc("kc_dt_admin_luu_thong_so", { p_ten: "cau_hinh", p_sua: sua, p_ghi_chu: ghiChu }).then(function (kq) {
    QD.dangLuu = false;
    if (!kq || !kq.thanhCong) {
      qdVeHienLink();
      qdCapNhatDem();
      adminBaoTin("❌ " + ((kq && kq.thongBao) || "Không lưu được trạng thái ẩn / hiện link."), false);
      return;
    }
    QD.daLuu.cau_hinh.hienLink = moi;
    if (QD.ht.cau_hinh) QD.ht.cau_hinh.hienLink = moi;
    qdVeHienLink();
    qdCapNhatDem();
    window.dispatchEvent(new CustomEvent("kcDtCauHinhDaLuu", { detail: { tu: "thongso" } }));
    adminBaoTin(moi
      ? "✅ Đã mở lại link truy cập Đấu Trường Tri Thức."
      : "✅ Đã ẩn và khóa link truy cập Đấu Trường Tri Thức cho mọi tài khoản.", true);
    if (qdSoChuaLuu() === 0) qdTai();
  });
}

function qdHoanTac(id) {
  if (qdSoChuaLuu() > 0) { adminBaoTin("❌ Đang có ô chưa lưu: lưu hoặc bỏ trước khi hoàn tác.", false); return; }
  if (!confirm("Hoàn tác lần sửa #" + id + "?")) return;
  adminGoiRpc("kc_dt_admin_hoan_tac", { p_id: id }).then(function (kq) {
    if (kq && kq.thanhCong) adminBaoTin("✅ Đã hoàn tác lần sửa #" + id + ".", true);
    else adminBaoTin("❌ " + ((kq && kq.thongBao) || "Không hoàn tác được"), false);
    qdTai();
    if (window.QKT_CAY) window.QKT_CAY.taiLai(); // KC_09B1: khung cây âm thanh đọc lại bản sau hoàn tác
  });
}
// 27/11/2026 11:xx - BƯỚC: TC_D06D9 (nhãn "co": Cỡ nông dân ở Bản đồ + Trận đấu › Nông dân)
// 03/12/2026 22:01 - BƯỚC: TC_D12C4e (đưa khối "phe" vào nhóm Quân (số thô) khỏi mục Số khác)
// 16/12/2026 21:25 - BƯỚC: TC_D12C5b4 (nhãn & chọn coMacDinh/coCheDo bản đồ và heSoHuAnh)
// 07/12/2026 16:55 - BƯỚC: TC_D12C5a (nhãn + hộp chọn chế độ thắng cho thông số trận thời gian thực và Vinh quang)
// 08/12/2026 11:47 - BƯỚC: TC_D12D (nhãn + hộp chọn độ khó mặc định cho khối may.* bộ não Máy tự chơi Computer AI)
// 09/12/2026 08:27 - BƯỚC: TC_D12C5b3 (nhãn rotMangThuaGiay: rớt mạng quá số giây xử thua ở trận Thách đấu)
// 24/12/2026 21:37 - BƯỚC: TC_D18B (đổi nhãn thành ẩn & khóa link truy cập Đấu Trường cho mọi tài khoản)
// 23/12/2026 16:22 - BƯỚC: TC_D12C5e (nhãn 4 cấp theo 4 đời, sửa kiểu số cho QD.CHON & tương thích ngược so/trung/cao)
// 29/12/2026 16:19 - BƯỚC: TC_D12C5e2 (nhóm 🏠 Công trình thêm thẻ cau_hinh.coVanTl, nhãn & hộp chọn thời kỳ mở)
