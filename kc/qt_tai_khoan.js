// ================================================================
// FILE: kc/qt_tai_khoan.js
// CHỨC NĂNG: Quản trị › 👥 Tài khoản (Thiet_Ke_Tai_Khoan.md mục 5, repo riêng):
//   - Danh sách mọi tài khoản (bé, phụ huynh, quản trị): tìm theo tên đăng nhập / tên hiển thị, lọc vai + trạng thái,
//     đếm, cảnh báo tên trùng hoa thường, phân trang ở máy chủ (RPC kc_tk_admin_ds).
//   - Bấm một tài khoản: khối tài khoản (kc_tk_admin_xem: vai, phiên, liên kết, ghi chú) + với bé thì khối hồ sơ
//     (#khoiChiTietTre: thẻ 🙂 Hồ sơ chung của qt_ho_so.js + thẻ bảng chi tiết của admin_NC.js, chuyển vào đây) + khu thao tác cuối hồ sơ (sửa tên hiển thị,
//     ghi chú quản trị: kc_tk_admin_sua) + 📜 nhật ký của tài khoản (kc_tk_admin_nhat_ky).
//   - Khu thao tác còn có 🔑 đặt lại mật khẩu (bé / phụ huynh; gõ tay hoặc tạo mật khẩu dễ nhớ, hiện một lần:
//     kc_tk_admin_dat_mk) + 🚪 đăng xuất mọi máy (kc_tk_admin_dang_xuat; trên chính mình thì giữ máy đang dùng).
//   - 🔒 Khóa / 🔓 mở (kc_tk_admin_khoa; không khóa tài khoản quản trị); danh sách + hồ sơ đánh dấu tài khoản khóa.
//   - 🔗 Liên kết phụ huynh - con (bé, phụ huynh): xem, tìm rồi thêm, gỡ (có hỏi lại), 🕘 lịch sử
//     (kc_tk_admin_lien_ket_them / _go / _ls); danh sách lọc 🆕 liên kết mới (số ngày: khóa kc_tk_lien_ket_moi_ngay).
//   - 🗑️ Xóa tài khoản chưa có dữ liệu (bé, phụ huynh): bấm kiểm tra (kc_tk_admin_xoa_kiem) -> nêu chỗ còn dữ liệu,
//     hoặc gõ lại tên đăng nhập rồi xóa (kc_tk_admin_xoa). Không xóa tài khoản quản trị.
//     Có dữ liệu + ĐANG KHÓA: xóa cả dữ liệu riêng, dữ liệu dùng chung giữ và ẩn tên, máy chủ giữ bản sao
//     (kc_tk_admin_xoa_het; số ngày giữ: khóa kc_tk_xoa_luu_ngay). Khôi phục chỉ bằng SQL.
//   - Nhật ký mọi tài khoản ở cuối màn.
//   - Bọc adminMoHoSoTre: nơi khác (vd 👥 Người sở hữu ở Cửa hàng) mở hồ sơ bé thì sang màn này.
//   - Khóa cấu hình kc_tk_* vào nhóm "taikhoan" (bảng chung với 🔐 Phiên đăng nhập, qt_phien.js).
// PHỤ THUỘC: ../admin_NC.js (adminGoiRpc, adminThoat, adminDinhDangGio, adminLaDuongDanAnh, adminLaThieuHamSql,
//   adminDemChoTrao, adminXuLyLoi, adminMoHoSoTre, ADMIN_KHOA_LINH_VUC), quantri_NC.js (qtMoManHinh) nạp trước;
//   qt_ghi_nho.js nạp SAU (bọc tiếp adminMoHoSoTre, vẫn chạy đúng).
// SQL: repo riêng SQL/supabase_kc00d2_c1_tai_khoan.sql + supabase_kc00d2_c2_mat_khau.sql + supabase_kc00d2_d1_khoa.sql
//   + supabase_kc00d2_d2_lien_ket.sql + supabase_kc00d2_d3_xoa.sql
//   + supabase_kc00d2_d4_xoa_het.sql.
// BƯỚC: KC_00D2-C1 · NGÀY: 28/11/2026 · KC_00D2-C2, KC_00D2-D1, KC_00D2-D2, KC_00D2-D3, KC_00D2-D4 · NGÀY: 29/11/2026
// ================================================================
(function () {
  if (typeof adminGoiRpc !== "function" || !document.getElementById("tkKhung")) return;

  // Địa chỉ cũ #hosotre (dấu trang) -> màn Tài khoản
  if (window.location.hash === "#hosotre") history.replaceState(null, "", "#taikhoan");

  if (typeof ADMIN_KHOA_LINH_VUC !== "undefined") {
    ["kc_tk_so_dong", "kc_tk_ten_hien_thi_toi_da", "kc_tk_ghi_chu_toi_da",
      "kc_tk_mk_toi_thieu_tre", "kc_tk_mk_toi_thieu_phu_huynh", "kc_tk_lien_ket_moi_ngay",
      "kc_tk_xoa_luu_ngay"].forEach(function (k) { ADMIN_KHOA_LINH_VUC[k] = "taikhoan"; });
  }

  var $ = function (id) { return document.getElementById(id); };
  var T = adminThoat;
  var TEN_VAI = { tre: "👦 Bé", phu_huynh: "👪 Phụ huynh", admin: "🛠️ Quản trị" };
  var TEN_PHIEN = { con: "🟢 Còn phiên", khong: "⚪ Không còn phiên", chua_tung: "✨ Chưa từng đăng nhập" };
  var LY_DO_PHIEN = { may_khac: "đăng nhập máy khác", doi_mk: "đổi mật khẩu", doi_vai: "đổi vai", khoa: "bị khóa",
    dang_xuat: "đăng xuất", het_han: "hết hạn" };
  var TEN_VIEC = { sua_ten_hien_thi: "✏️ Sửa tên hiển thị", sua_ghi_chu: "📝 Sửa ghi chú",
    dat_mat_khau: "🔑 Đặt lại mật khẩu", dang_xuat_moi_may: "🚪 Đăng xuất mọi máy", khoa_tk: "🔒 Khóa", mo_khoa: "🔓 Mở khóa",
    them_lien_ket: "🔗 Thêm liên kết", go_lien_ket: "✂️ Gỡ liên kết", xoa_tk: "🗑️ Xóa tài khoản",
    xoa_het: "🗑️ Xóa tài khoản + dữ liệu", khoi_phuc_tk: "♻️ Khôi phục tài khoản",
    tinh_xep_hang: "🏆 Đổi việc tính xếp hạng" };
  // Chỗ còn dữ liệu (máy chủ trả bảng + cột) -> nhóm chữ dễ hiểu; bảng không khớp mẫu nào -> "Dữ liệu khác"
  var NHOM_VUONG = [
    [/^kc_lien_ket$/, "🔗 Liên kết phụ huynh - con"],
    [/^kc_vi_vang/, "🪙 Ví vàng"],
    [/^(kc_qua_tang|kc_cap_thuong|kc_kim_cuong_kiem_duoc|kc_avatar_chung_da_mua|kc_treo_thuong|lich_su_doi_qua)/, "🎁 Quà, thưởng, đồ đã đổi"],
    [/^(kc_thu($|_loi|_nguoi)|y_tuong|kc_khang_nghi|kc_be_thong_bao)/, "📬 Thư, ý tưởng, thông báo"],
    [/^(lich_su_tran|kc_van_co|phong_cho|kc_phong_co|kc_santu|kc_goi_y|kc_cap_co)/, "🎮 Ván chơi, trò chơi"],
    [/^(kc_dt_|kc_nhan_vat)/, "🏰 Đấu Trường, nhân vật"],
    [/^(kc_ho_so_hoc|kc_ghi_nho|kc_luot|kc_td_|kc_tt_|kc_thu_thach|kc_bb_|kc_the_nho|kc_cau_hoi|kc_nhanh_hoc)/, "📚 Học tập, câu hỏi, thử thách"]
  ];
  var TIN_CAN_SQL_D4 = "❌ Cần chạy SQL supabase_kc00d2_d4_xoa_het.sql trên Supabase trước.";
  var TIN_CAN_SQL_D3 = "❌ Cần chạy SQL supabase_kc00d2_d3_xoa.sql trên Supabase trước.";
  var VIEC_LIEN_KET = { them_lien_ket: true, go_lien_ket: true };
  var VIEC_PHIEN = { dat_mat_khau: true, dang_xuat_moi_may: true, khoa_tk: true };   // nhật ký chỉ có số phiên đã ngắt
  // Mật khẩu dễ nhớ = một từ không dấu + 3 chữ số (thêm số nếu quản trị đặt độ dài tối thiểu cao hơn)
  var TU_MAT_KHAU = ["meocon", "gaucon", "thocon", "caheo", "voicon", "huoucao", "chimsau", "ongmat",
    "saobang", "mattroi", "cauvong", "quatao", "duahau", "hoahong", "tenlua", "canhcut"];
  var TIN_CAN_SQL_C2 = "❌ Cần chạy SQL supabase_kc00d2_c2_mat_khau.sql trên Supabase trước.";
  var TIN_CAN_SQL_D1 = "❌ Cần chạy SQL supabase_kc00d2_d1_khoa.sql trên Supabase trước.";
  var TIN_CAN_SQL_D2 = "❌ Cần chạy SQL supabase_kc00d2_d2_lien_ket.sql trên Supabase trước.";
  var TIN_CAN_SQL = "⚠️ Cần chạy SQL <strong>supabase_kc00d2_c1_tai_khoan.sql</strong> (repo riêng, thư mục SQL) trên Supabase để dùng màn này.";

  var trangThai = { tim: "", vai: "", loc: "", trang: 1 };
  var dsHienTai = [], choTrao = {}, dangXem = null, luotTai = 0, luotXem = 0, nkTrang = 1;
  var gioiHan = { tenHienThi: 30, ghiChu: 500 };
  var luotTimLk = 0, henTimLk = null, dangDoiLk = false;
  var tkDangVe = null;   // tài khoản đã tải xong ở khối thao tác (null = đang tải)

  // ---------- tiện ích ----------
  function avatar(av) {
    return '<span class="tkAv">' + (adminLaDuongDanAnh(av || "") ? '<img src="' + T(av) + '" alt="">' : (av ? T(av) : "🙂")) + "</span>";
  }
  function luc(chuoi) {
    if (!chuoi) return "—";
    var giay = (Date.now() - Date.parse(chuoi)) / 1000;
    if (!(giay >= 0)) return adminDinhDangGio(chuoi);
    if (giay < 60) return "vừa xong";
    if (giay < 3600) return Math.floor(giay / 60) + " phút trước";
    if (giay < 86400) return Math.floor(giay / 3600) + " giờ trước";
    if (giay < 2 * 86400) return "hôm qua";
    if (giay < 30 * 86400) return Math.floor(giay / 86400) + " ngày trước";
    return adminDinhDangGio(chuoi);
  }
  function tenChinh(t) { return t.tenHienThi || t.tenDangNhap; }
  function bao(id, chu, xau) { var o = $(id); o.textContent = chu || ""; o.classList.toggle("xau", !!xau); }

  // ---------- danh sách ----------
  function taiDanhSach() {
    var luot = ++luotTai;
    $("tkDs").innerHTML = '<p class="adminDangTai">Đang tải...</p>';
    Promise.all([
      adminGoiRpc("kc_tk_admin_ds", { p_tim: trangThai.tim || null, p_vai: trangThai.vai || null,
        p_loc: trangThai.loc || null, p_trang: trangThai.trang }),
      trangThai.trang === 1 ? adminGoiRpc("admin_lay_lich_su", {}) : Promise.resolve(null)
    ]).then(function (kq) {
      if (luot !== luotTai) return;
      var ph = kq[0];
      if (kq[1]) choTrao = adminDemChoTrao(kq[1]);
      $("tkCanSql").hidden = true;
      if (!ph || !ph.thanhCong) {
        if (adminLaThieuHamSql(ph)) { $("tkCanSql").innerHTML = TIN_CAN_SQL; $("tkCanSql").hidden = false; }
        else if ((trangThai.loc === "dang_khoa" || trangThai.loc === "lk_moi") && ph && /Bo loc khong hop le/.test(ph.thongBao || "")) {
          $("tkCanSql").textContent = trangThai.loc === "lk_moi" ? TIN_CAN_SQL_D2 : TIN_CAN_SQL_D1; $("tkCanSql").hidden = false;
        }
        else adminXuLyLoi(ph);
        $("tkDs").innerHTML = '<p class="adminRong">Không tải được danh sách.</p>';
        $("tkDem").textContent = ""; $("tkTrang").innerHTML = "";
        return;
      }
      if (ph.lkMoiNgay) $("tkLocLkMoi").textContent = "🆕 Liên kết mới (" + ph.lkMoiNgay + " ngày)";
      var d = ph.dem || {};
      $("tkDem").textContent = (d.tong || 0) + " tài khoản · " + (d.tre || 0) + " bé · " + (d.phuHuynh || 0) + " phụ huynh · " + (d.admin || 0) + " quản trị" + (d.khoa ? " · 🔒 " + d.khoa + " đang khóa" : "");
      var trung = ph.trungHoaThuong || [];
      $("tkTrung").hidden = !trung.length;
      $("tkTrung").innerHTML = trung.length ? "⚠️ <b>Tên trùng nhau khi không kể chữ hoa / thường</b> (cần xử lý): " +
        trung.map(function (nhom) { return nhom.map(T).join(" = "); }).join(" · ") : "";
      dsHienTai = ph.danhSach || [];
      veDanhSach();
      var soTrang = Math.max(1, Math.ceil((ph.soKetQua || 0) / (ph.soDong || 30)));
      $("tkTrang").innerHTML = soTrang <= 1 ? (ph.soKetQua ? '<span class="adminGhiChu">' + ph.soKetQua + " kết quả</span>" : "") :
        '<button class="adminNut adminNutPhu" data-trang="-1" type="button"' + (trangThai.trang <= 1 ? " disabled" : "") + ">‹ Trước</button>" +
        '<span class="adminGhiChu">Trang ' + trangThai.trang + " / " + soTrang + " · " + ph.soKetQua + " kết quả</span>" +
        '<button class="adminNut adminNutPhu" data-trang="1" type="button"' + (trangThai.trang >= soTrang ? " disabled" : "") + ">Sau ›</button>";
    });
  }

  function veDanhSach() {
    if (!dsHienTai.length) {
      $("tkDs").innerHTML = '<p class="adminRong">' + (trangThai.tim || trangThai.vai || trangThai.loc ? "Không có tài khoản nào khớp." : "Chưa có tài khoản nào.") + "</p>";
      return;
    }
    $("tkDs").innerHTML = dsHienTai.map(function (t) {
      var phu = "@" + T(t.tenDangNhap) + " · " + (TEN_VAI[t.vaiTro] || T(t.vaiTro));
      if (t.vaiTro !== "admin") phu += " · 🔗 " + (t.soLienKet || 0) + (t.lkMoi ? " 🆕" : "");
      var qua = (t.soQuaChuaNhan || 0) + (choTrao[t.tenDangNhap] || 0);
      return '<button class="tkDong' + (t.tenDangNhap === dangXem ? " chon" : "") + (t.khoa ? " khoa" : "") + '" role="listitem" type="button" data-ten="' + T(t.tenDangNhap) +
        '" data-vai="' + T(t.vaiTro) + '">' + avatar(t.avatarDaChon) +
        '<span class="tkTen"><b>' + (t.khoa ? "🔒 " : "") + T(tenChinh(t)) + "</b><small>" + phu + "</small></span>" +
        '<span class="tkPhai"><b>' + (TEN_PHIEN[t.phien] || "").split(" ")[0] + " " + luc(t.hoatDongCuoi) + "</b>" +
        (t.vaiTro === "tre" ? (t.diemSo || 0) + " 💎" : "") + (qua ? ' <span class="tkHuy">🎁 ' + qua + "</span>" : "") + "</span></button>";
    }).join("");
  }

  // ---------- một tài khoản ----------
  // vai: vai đã biết (từ danh sách / liên kết) để mở hồ sơ bé song song; daMoBe: nơi gọi đã mở hồ sơ bé rồi
  var dangGoiBe = false;
  function moTaiKhoan(ten, vai, daMoBe) {
    var nut = document.querySelector('.adminNutManHinh[data-manhinh="taikhoan"]');
    if (nut && !nut.classList.contains("dangChon")) adminChuyenManHinh("taikhoan", nut);
    dangXem = ten;
    var luot = ++luotXem;
    $("tkKhung").classList.add("dangXem");
    $("manhinh-taikhoan").classList.add("tkDangXem");
    $("tkTrong").hidden = true; $("tkHoSo").hidden = false;
    $("tkDaXoa").hidden = true;
    var cacDong = $("tkDs").querySelectorAll(".tkDong");
    for (var i = 0; i < cacDong.length; i++) cacDong[i].classList.toggle("chon", cacDong[i].getAttribute("data-ten") === ten);
    $("tkKhoiTk").innerHTML = '<p class="adminDangTai">Đang tải ' + T(ten) + "...</p>";
    $("tkNhatKyMot").innerHTML = "";
    bao("tkTb", "");
    xoaBaoMat();
    $("tkLyDo").value = "";
    var khoiBe = $("khoiChiTietTre");
    var daGoiBe = !!daMoBe;
    if (vai === "tre" && !daMoBe) { goiHoSoBe(ten); daGoiBe = true; }
    else if (vai && vai !== "tre" && khoiBe) khoiBe.style.display = "none";
    if (window.innerWidth < 1024) $("manhinh-taikhoan").scrollIntoView({ block: "start" });

    adminGoiRpc("kc_tk_admin_xem", { p_ten: ten }).then(function (ph) {
      if (luot !== luotXem) return;
      if (!ph || !ph.thanhCong) {
        if (adminLaThieuHamSql(ph)) $("tkKhoiTk").innerHTML = '<p class="adminGhiChu htCanSql">' + TIN_CAN_SQL + "</p>";
        else { adminXuLyLoi(ph); $("tkKhoiTk").innerHTML = '<p class="adminRong">Không tải được tài khoản này.</p>'; }
        return;
      }
      var t = ph.taiKhoan;
      if (t.vaiTro === "tre" && !daGoiBe) goiHoSoBe(ten);
      if (t.vaiTro !== "tre" && khoiBe) khoiBe.style.display = "none";
      veTaiKhoan(t);
    });
    taiNhatKy($("tkNhatKyMot"), ten, 1, false);
  }

  function goiHoSoBe(ten) {
    dangGoiBe = true;
    try { window.adminMoHoSoTre(ten); } finally { dangGoiBe = false; }
  }

  // giuDangGo: vẽ lại sau thao tác bảo mật, không xoá chữ đang gõ dở ở ô tên hiển thị / ghi chú
  function veTaiKhoan(t, giuDangGo) {
    var oTen = $("tkTenHienThi"), oGc = $("tkGhiChu");
    var dangGo = giuDangGo ? [oTen.value !== oTen.getAttribute("data-cu") ? oTen.value : null,
      oGc.value !== oGc.getAttribute("data-cu") ? oGc.value : null] : [null, null];
    gioiHan = t.gioiHan || gioiHan;
    var p = t.phien || {};
    var chuPhien = TEN_PHIEN[t.phienTinhTrang] || "", phuPhien = "";
    if (t.phienTinhTrang === "con") {
      chuPhien = "🟢 " + (p.soCon || 0) + " / " + (p.soMayToiDa || 1) + " máy";
      if ((p.danhSach || [])[0]) phuPhien = "dùng cuối " + luc(p.danhSach[0].dungCuoi);
    } else if (p.lanCuoiKetThuc) phuPhien = "kết thúc " + luc(p.lanCuoiKetThuc.luc) + " (" + (LY_DO_PHIEN[p.lanCuoiKetThuc.lyDo] || T(p.lanCuoiKetThuc.lyDo)) + ")";
    chuPhien = T(chuPhien) + (phuPhien ? '<br><small class="adminGhiChu">' + T(phuPhien) + "</small>" : "");
    var lk = (t.lienKet || []).map(function (l) {
      return '<button class="tkLk" type="button" data-lk="' + T(l.ten) + '" data-vai="' + T(l.vaiTro) + '" title="Liên kết từ ' +
        T(adminDinhDangGio(l.ngayTao)) + '">' + (l.vaiTro === "tre" ? "👦 " : "👪 ") + T(l.ten) + "</button>";
    }).join("");
    $("tkKhoiTk").innerHTML =
      '<div class="tkDau">' + avatar(t.avatarDaChon) + "<div><h3>" + T(tenChinh(t)) + "</h3><small>@" + T(t.tenDangNhap) + "</small> " +
        '<span class="tkVai">' + (TEN_VAI[t.vaiTro] || T(t.vaiTro)) + "</span>" + (t.khoa ? ' <span class="tkNhanKhoa">🔒 Đang khóa</span>' : "") + "</div></div>" +
      (t.khoa ? '<p class="tkKhoaHien">🔒 Khóa ' + T(adminDinhDangGio(t.khoaLuc)) + " bởi " + T(t.khoaBoi || "—") +
        (t.khoaLyDo ? "<br>Lý do: " + T(t.khoaLyDo) : "") + "</p>" : "") +
      '<div class="adminLuoiThe">' +
        (t.vaiTro === "tre" ? adminTheThongTin("Kim cương", (t.diemSo || 0) + " 💎") : "") +
        adminTheThongTin("Phiên đăng nhập", chuPhien) +
        adminTheThongTin(t.vaiTro === "tre" ? "Lần chơi cuối" : "Đăng nhập cuối", t.lanChoiCuoi ? adminDinhDangGio(t.lanChoiCuoi) : "—") +
        adminTheThongTin("Ngày tạo", t.ngayTao ? adminDinhDangGio(t.ngayTao) : "—") +
        (t.vaiTro !== "admin" ? adminTheThongTin(t.vaiTro === "phu_huynh" ? "Con đã liên kết" : "Phụ huynh", lk || "chưa liên kết") : "") +
      "</div>" +
      (t.ghiChu ? '<p class="tkGhiChuHien">📝 ' + T(t.ghiChu) + "</p>" : "");
    $("tkTenHienThi").value = t.tenHienThi || "";
    $("tkTenHienThi").maxLength = gioiHan.tenHienThi;
    $("tkGhiChu").value = t.ghiChu || "";
    $("tkGhiChu").maxLength = gioiHan.ghiChu;
    $("tkTenHienThi").setAttribute("data-cu", t.tenHienThi || "");
    $("tkGhiChu").setAttribute("data-cu", t.ghiChu || "");
    if (dangGo[0] !== null) oTen.value = dangGo[0];
    if (dangGo[1] !== null) oGc.value = dangGo[1];
    demChu();
    veBaoMat(t);
  }

  // ---------- mật khẩu + đăng xuất ----------
  function laChinhMinh(ten) { return !!(adminTaiKhoan && adminTaiKhoan.tenDangNhap === ten); }

  function anMatKhau() {
    $("tkMkKetQua").hidden = true;
    $("tkMkHien").textContent = "";
    $("tkMkCuaAi").textContent = "";
  }

  // Đổi tài khoản đang xem / rời màn: không để mật khẩu còn trên trang
  function xoaBaoMat() {
    tkDangVe = null;
    $("tkBaoMat").hidden = true;
    $("tkMkMoi").value = "";
    anMatKhau();
    bao("tkBmTb", "");
    $("tkKhoaLyDo").value = "";
    xoaTimLk();
    $("tkLkLyDo").value = "";
    $("tkLkLichSu").innerHTML = "";
    bao("tkLkTb", "");
    xoaKhuXoa();
  }

  // ---------- xóa tài khoản chưa có dữ liệu ----------
  var luotKiemXoa = 0, dangXoa = false, xoaCaDuLieu = false;
  function xoaKhuXoa() {
    luotKiemXoa++;
    xoaCaDuLieu = false;
    $("tkXoaMoTa").innerHTML = "";
    $("tkXoaVuong").hidden = true; $("tkXoaVuong").innerHTML = "";
    $("tkXoaXacNhan").hidden = true;
    $("tkXoaGoLai").value = ""; $("tkXoaLyDo").value = "";
    $("tkXoa").disabled = true;
    $("tkXoaKiem").disabled = false;
    bao("tkXoaTb", "");
  }

  // Gọi lại mỗi lần vẽ khối tài khoản: dữ liệu có thể vừa đổi (vd gỡ liên kết) -> phải kiểm tra lại
  function veXoa(t) {
    var duoc = t.vaiTro === "tre" || t.vaiTro === "phu_huynh";
    xoaKhuXoa();
    $("tkXoaKhung").hidden = !duoc;
    $("tkXoaGhiChu").textContent = duoc
      ? "Tài khoản chưa có dữ liệu: xóa được ngay. Đã có dữ liệu (💎 / 🪙, học, chơi, quà, thư, công trình, liên kết): phải 🔒 khóa trước, rồi mới xóa được cả dữ liệu."
      : "Không xóa tài khoản quản trị ở đây.";
  }

  // xh: phần xoaHet máy chủ trả về (không có = chưa chạy SQL D4: chỉ khóa được)
  function veVuong(ds, xh) {
    var nhom = {}, thuTu = [];
    (ds || []).forEach(function (v) {
      var chu = "📦 Dữ liệu khác";
      if (v.bang === "tai_khoan") {
        chu = v.cot === "diem_so" ? "💎 Còn " + v.so + " kim cương"
          : v.cot === "level" ? "♟️ Cờ Vua đã lên cấp " + v.so : "♟️ Cờ Vua đã có " + v.so + " điểm kinh nghiệm";
      } else {
        for (var i = 0; i < NHOM_VUONG.length; i++) if (NHOM_VUONG[i][0].test(v.bang)) { chu = NHOM_VUONG[i][1]; break; }
      }
      if (v.bang === "kc_lien_ket" && !(xh && xh.duoc)) chu += " (gỡ được ở mục 🔗 phía trên)";
      if (!nhom[chu]) { nhom[chu] = []; thuTu.push(chu); }
      if (v.bang !== "tai_khoan") nhom[chu].push(v.bang + "." + v.cot + ": " + v.so);
    });
    var dau = xh && xh.duoc ? "<p>📦 <b>Dữ liệu của tài khoản này:</b></p>"
      : "<p>⛔ <b>Không xóa được</b> vì tài khoản đã có dữ liệu. Muốn ngừng dùng thì 🔒 khóa tài khoản.</p>";
    var tiep = "";
    if (xh && !xh.duoc) {
      if (xh.vuongMac === "trung_ten") tiep = "Có tài khoản khác trùng tên (chỉ khác chữ hoa / thường) nên không xóa được dữ liệu: dễ xóa nhầm của người kia.";
      else if (xh.vuongMac === "ten_dac_biet") tiep = "Tên này trùng chữ máy đang dùng (vd \"may\" = ván đấu với máy) nên không xóa được dữ liệu.";
      else if ((xh.chuaBiet || []).length) tiep = "Có dữ liệu máy chủ chưa biết cách xử lý, báo người làm app: " + xh.chuaBiet.join(", ");
      else tiep = "Muốn xóa luôn cả dữ liệu: bấm 🔒 Khóa tài khoản ở mục phía trên, rồi bấm 🔍 kiểm tra lại.";
    }
    $("tkXoaVuong").innerHTML = dau +
      (thuTu.length ? "<ul>" + thuTu.map(function (c) {
        return "<li>" + T(c) + (nhom[c].length ? " <small>(" + T(nhom[c].join(" · ")) + ")</small>" : "") + "</li>";
      }).join("") + "</ul>" : "") + (tiep ? '<p class="tkXoaTiep">' + T(tiep) + "</p>" : "");
    $("tkXoaVuong").hidden = false;
  }

  function moXacNhanXoa(ten, soNgay) {
    xoaCaDuLieu = !!soNgay;
    $("tkXoaMoTa").innerHTML = soNgay
      ? "<p>⚠️ <b>Xóa tài khoản cùng toàn bộ dữ liệu ở danh sách trên.</b></p><ul>" +
        "<li><b>Xóa hẳn</b> dữ liệu riêng: 💎, 🪙, việc học, ván chơi, quà (kể cả quà đang chờ trao), thư, làng Đấu Trường, liên kết, phòng chơi 2 người.</li>" +
        "<li><b>Giữ lại</b> thứ dùng chung (câu hỏi, thẻ đã góp, ván trong lịch sử của bé khác): tên đổi thành \"(đã xóa)\".</li>" +
        "<li>Máy chủ giữ <b>bản sao " + soNgay + " ngày</b>. Muốn lấy lại phải chạy SQL (chưa có nút).</li></ul>"
      : "<p>✅ Tài khoản này <b>chưa có dữ liệu</b>, xóa được. <b>Xóa rồi không lấy lại được.</b></p>";
    $("tkXoa").textContent = soNgay ? "🗑️ Xóa tài khoản + toàn bộ dữ liệu" : "🗑️ Xóa hẳn tài khoản";
    $("tkXoaTen").textContent = ten;
    $("tkXoaXacNhan").hidden = false;
  }

  function loiXoa(ph, chuaRo) {
    if (ph && ph.ma === "quan_tri") return "❌ Không xóa tài khoản quản trị.";
    if (ph && ph.ma === "khong_co") return "❌ Tài khoản này không còn nữa.";
    if (ph && ph.ma === "sai_ten") return "❌ Tên gõ lại chưa đúng.";
    if (ph && ph.ma === "chua_khoa") return "❌ Tài khoản đã được mở khóa. Khóa lại rồi kiểm tra lại.";
    if (ph && (ph.ma === "trung_ten" || ph.ma === "ten_dac_biet" || ph.ma === "chua_biet")) return "❌ Không xóa được dữ liệu của tên này. Bấm 🔍 kiểm tra lại để xem lý do.";
    if (ph && ph.ma === "loi_xoa") return "❌ " + ph.thongBao;
    if (adminLaThieuHamSql(ph)) return TIN_CAN_SQL_D3;
    adminXuLyLoi(ph);
    return ph && ph.ma === "dang_nhap" ? "❌ Phiên quản trị đã hết, hãy đăng nhập lại." : chuaRo;
  }

  function kiemXoa() {
    if (!tkDangVe || tkDangVe.tenDangNhap !== dangXem) return;
    var ten = dangXem, chuaRo = "❌ Chưa kiểm tra được, thử lại nhé.";
    xoaKhuXoa();
    var luot = luotKiemXoa;
    $("tkXoaKiem").disabled = true;
    bao("tkXoaTb", "Đang kiểm tra mọi dữ liệu...");
    adminGoiRpc("kc_tk_admin_xoa_kiem", { p_ten: ten }).then(function (ph) {
      if (luot !== luotKiemXoa || ten !== dangXem) return;
      $("tkXoaKiem").disabled = false;
      if (!ph || !ph.thanhCong) { bao("tkXoaTb", loiXoa(ph, chuaRo), true); return; }
      bao("tkXoaTb", "");
      if (ph.xoaDuoc) { moXacNhanXoa(ten, 0); return; }
      veVuong(ph.vuong, ph.xoaHet);
      if (ph.xoaHet && ph.xoaHet.duoc) moXacNhanXoa(ten, ph.xoaHet.soNgayLuu);
    }, function () {
      if (luot !== luotKiemXoa) return;
      $("tkXoaKiem").disabled = false;
      bao("tkXoaTb", chuaRo, true);
    });
  }

  function xoaTaiKhoan() {
    if (dangXoa || !tkDangVe || tkDangVe.tenDangNhap !== dangXem) return;
    var ten = dangXem, goLai = $("tkXoaGoLai").value, caDuLieu = xoaCaDuLieu;
    if (goLai !== ten) { bao("tkXoaTb", "❌ Tên gõ lại chưa đúng.", true); return; }
    if (!window.confirm(caDuLieu ? "Xóa tài khoản \"" + ten + "\" CÙNG TOÀN BỘ DỮ LIỆU?\nTrong app không lấy lại được."
      : "Xóa hẳn tài khoản \"" + ten + "\"?\nKhông lấy lại được.")) return;
    var chuaRo = "❌ Chưa chắc đã xóa (lỗi mạng?). Bấm 🔄 tải lại danh sách để xem.";
    dangXoa = true;
    $("tkXoa").disabled = true;
    bao("tkXoaTb", "Đang xóa...");
    function loi(chu) { dangXoa = false; if (ten === dangXem) { $("tkXoa").disabled = $("tkXoaGoLai").value !== ten; bao("tkXoaTb", chu, true); } }
    adminGoiRpc(caDuLieu ? "kc_tk_admin_xoa_het" : "kc_tk_admin_xoa", { p_ten: ten, p_ten_go_lai: goLai, p_ly_do: $("tkXoaLyDo").value.trim() || null }).then(function (kq) {
      if (!kq || !kq.thanhCong) {
        if (kq && kq.ma === "co_du_lieu") {
          dangXoa = false;
          if (ten === dangXem) { xoaKhuXoa(); veVuong(kq.vuong); }
        } else if (caDuLieu && adminLaThieuHamSql(kq) && kq.ma !== "loi_xoa") loi(TIN_CAN_SQL_D4);
        else loi(loiXoa(kq, chuaRo));
        return;
      }
      dangXoa = false;
      taiDanhSach();
      nkTrang = 1; taiNhatKy($("tkNhatKyTatCa"), null, 1, false);
      if (ten !== dangXem) return;
      dongHoSo();
      var xong = "✅ Đã xóa tài khoản " + ten + (caDuLieu ? " cùng dữ liệu (xóa " + kq.soXoa + " dòng, ẩn tên " + kq.soAn +
        " dòng; bản sao số " + kq.dot + ")." : ".");
      $("tkDaXoa").textContent = xong;
      $("tkDaXoa").hidden = false;
      // điện thoại: cột hồ sơ ẩn khi về danh sách, nên báo thêm bằng hộp thoại
      if (window.innerWidth < 1024) window.alert(xong);
    }, function () { loi(chuaRo); });
  }

  // Bỏ chọn tài khoản đang xem (sau khi xóa): về danh sách
  function dongHoSo() {
    dangXem = null; luotXem++;
    xoaBaoMat();
    var khoiBe = $("khoiChiTietTre"); if (khoiBe) khoiBe.style.display = "none";
    $("tkKhung").classList.remove("dangXem");
    $("manhinh-taikhoan").classList.remove("tkDangXem");
    $("tkHoSo").hidden = true; $("tkTrong").hidden = false;
    $("manhinh-taikhoan").scrollIntoView({ block: "start" });
  }

  function veBaoMat(t) {
    tkDangVe = t;
    var duocDatMk = t.vaiTro === "tre" || t.vaiTro === "phu_huynh";
    var toiThieu = (t.gioiHan || {}).matKhau;
    $("tkMkKhung").hidden = !duocDatMk;
    $("tkMkToiThieu").textContent = toiThieu ? "ít nhất " + toiThieu + " ký tự" : "";
    $("tkMkGhiChu").textContent = duocDatMk
      ? "Mật khẩu cũ không xem được. Đặt xong, tài khoản bị đăng xuất khỏi mọi máy."
      : "Không đặt lại mật khẩu tài khoản quản trị ở đây. Quản trị quên mật khẩu thì sửa bằng SQL trên Supabase.";
    var minh = laChinhMinh(t.tenDangNhap);
    $("tkDxTieuDe").textContent = minh ? "🚪 Đăng xuất các máy khác" : "🚪 Đăng xuất mọi máy";
    $("tkDx").textContent = $("tkDxTieuDe").textContent;
    $("tkDxGhiChu").textContent = minh ? "Đây là tài khoản của bạn: máy này vẫn đăng nhập, chỉ các máy khác bị đăng xuất."
      : "Máy đang mở tài khoản này sẽ phải đăng nhập lại (mật khẩu không đổi).";
    veKhoa(t);
    veLienKet(t);
    veXoa(t);
    $("tkBaoMat").hidden = false;
  }

  // Khóa: chỉ tài khoản không phải quản trị. Mở: tài khoản nào đang khóa cũng được.
  function veKhoa(t) {
    var khoa = t.khoa === true;
    var duoc = khoa || t.vaiTro !== "admin";
    $("tkKhoaKhung").hidden = !duoc;
    $("tkKhoaTieuDe").textContent = khoa ? "🔓 Mở khóa tài khoản" : "🔒 Khóa tài khoản";
    $("tkKhoa").textContent = $("tkKhoaTieuDe").textContent;
    $("tkKhoaGhiChu").textContent = !duoc
      ? "Không khóa tài khoản quản trị ở đây (nên không ai tự khóa mình hay khóa hết quản trị)."
      : khoa ? "Mở ra thì đăng nhập lại được bằng mật khẩu hiện tại."
      : "Đang khóa thì không đăng nhập được, máy đang mở bị đăng xuất. Dữ liệu giữ nguyên, mở lại lúc nào cũng được.";
  }


  // ---------- liên kết phụ huynh - con ----------
  function nutTen(ten, vai) {
    return '<button class="tkLk" type="button" data-lk="' + T(ten) + '" data-vai="' + T(vai) + '">' + (vai === "tre" ? "👦 " : "👪 ") + T(ten) + "</button>";
  }
  function vaiBenKia() { return tkDangVe && tkDangVe.vaiTro === "tre" ? "phu_huynh" : "tre"; }

  function xoaTimLk() {
    clearTimeout(henTimLk);
    luotTimLk++;
    $("tkLkTim").value = "";
    $("tkLkKetQua").innerHTML = "";
  }

  function veLienKet(t) {
    var co = t.vaiTro === "tre" || t.vaiTro === "phu_huynh";
    $("tkLienKetKhung").hidden = !co;
    if (!co) return;
    var soNgay = (t.gioiHan || {}).lkMoiNgay;
    $("tkLienKetTieuDe").textContent = t.vaiTro === "tre" ? "🔗 Phụ huynh của bé" : "🔗 Con đã liên kết";
    $("tkLienKetCanSql").hidden = !!soNgay;
    $("tkLienKetNoiDung").hidden = !soNgay;
    if (!soNgay) { $("tkLienKetCanSql").textContent = TIN_CAN_SQL_D2; return; }
    $("tkLkNhanTim").textContent = t.vaiTro === "tre" ? "➕ Thêm phụ huynh cho bé" : "➕ Thêm con cho phụ huynh";
    var ds = t.lienKet || [];
    $("tkLienKetDs").innerHTML = ds.length ? ds.map(function (l) {
      var moi = Date.now() - Date.parse(l.ngayTao) <= soNgay * 86400000;
      return "<li><span>" + nutTen(l.ten, l.vaiTro) + (moi ? ' <span class="tkNhanMoi">🆕 mới</span>' : "") +
        '<small>liên kết ' + T(adminDinhDangGio(l.ngayTao)) + "</small></span>" +
        '<button class="adminNut adminNutPhu" type="button" data-go="' + T(l.ten) + '">✂️ Gỡ</button></li>';
    }).join("") : '<li class="tkLkTrong">Chưa có liên kết nào.</li>';
    taiLichSuLk(t.tenDangNhap, 1, false);
    if ($("tkLkTim").value.trim()) timLienKet();
  }

  function timLienKet() {
    if (!tkDangVe || tkDangVe.tenDangNhap !== dangXem) return;
    var ten = dangXem, chuTim = $("tkLkTim").value.trim(), luot = ++luotTimLk, o = $("tkLkKetQua");
    if (!chuTim) { o.innerHTML = ""; return; }
    var daCo = (tkDangVe.lienKet || []).map(function (l) { return l.ten; });
    var vai = vaiBenKia();
    o.innerHTML = '<li class="tkLkTrong">Đang tìm...</li>';
    adminGoiRpc("kc_tk_admin_ds", { p_tim: chuTim, p_vai: vai, p_loc: null, p_trang: 1, p_so_dong: 8 }).then(function (ph) {
      if (luot !== luotTimLk || ten !== dangXem) return;
      if (!ph || !ph.thanhCong) { o.innerHTML = '<li class="tkLkTrong">Không tìm được, thử lại nhé.</li>'; return; }
      var ds = ph.danhSach || [];
      if (!ds.length) {
        o.innerHTML = '<li class="tkLkTrong">Không có ' + (vai === "tre" ? "bé" : "phụ huynh") + " nào khớp.</li>";
        return;
      }
      o.innerHTML = ds.map(function (d) {
        var roi = daCo.indexOf(d.tenDangNhap) >= 0;
        return '<li><span class="tkLkNguoi">' + avatar(d.avatarDaChon) + "<b>" + T(tenChinh(d)) + "</b><small>@" + T(d.tenDangNhap) +
          (d.khoa ? " · 🔒 đang khóa" : "") + "</small></span>" +
          (roi ? '<small class="adminGhiChu">đã liên kết</small>'
            : '<button class="adminNut" type="button" data-them="' + T(d.tenDangNhap) + '">➕ Liên kết</button>') + "</li>";
      }).join("") + (ph.soKetQua > ds.length ? '<li class="tkLkTrong">Còn ' + (ph.soKetQua - ds.length) + " tài khoản nữa, gõ thêm cho rõ.</li>" : "");
    });
  }

  // them = true: liên kết; false: gỡ. kia = tên bên còn lại
  function doiLienKet(them, kia) {
    if (dangDoiLk || !tkDangVe || tkDangVe.tenDangNhap !== dangXem) return;
    var ten = dangXem, laBe = tkDangVe.vaiTro === "tre";
    var ph = laBe ? kia : ten, be = laBe ? ten : kia;
    var hoi = them
      ? 'Liên kết phụ huynh "' + ph + '" với bé "' + be + '"?\nPhụ huynh này sẽ xem được việc học của bé.'
      : 'Gỡ liên kết giữa phụ huynh "' + ph + '" và bé "' + be + '"?\nPhụ huynh sẽ không còn thấy bé này.';
    if (!window.confirm(hoi)) return;
    var chuaRo = "❌ Chưa chắc đã " + (them ? "liên kết" : "gỡ") + " (lỗi mạng?). Tải lại danh sách để xem.";
    dangDoiLk = true;
    bao("tkLkTb", "Đang làm...");
    function loi(chu) { dangDoiLk = false; if (ten === dangXem) bao("tkLkTb", chu, true); }
    adminGoiRpc(them ? "kc_tk_admin_lien_ket_them" : "kc_tk_admin_lien_ket_go",
      { p_ten: ten, p_ten_kia: kia, p_ly_do: $("tkLkLyDo").value.trim() || null }).then(function (kq) {
      if (!kq || !kq.thanhCong) {
        if (kq && (kq.ma === "da_co" || kq.ma === "khong_co_lk")) {
          loi(kq.ma === "da_co" ? "❌ Hai tài khoản này đã liên kết rồi." : "❌ Liên kết này không còn nữa.");
          if (ten === dangXem) moLaiKhoiTk(ten, true);
        } else if (kq && kq.ma === "sai_vai") loi("❌ Chỉ liên kết một phụ huynh với một bé.");
        else if (kq && kq.ma === "khong_co") loi("❌ Tài khoản này không còn nữa.");
        else if (adminLaThieuHamSql(kq)) loi(TIN_CAN_SQL_D2);
        else { adminXuLyLoi(kq); loi(kq && kq.ma === "dang_nhap" ? "❌ Phiên quản trị đã hết, hãy đăng nhập lại." : chuaRo); }
        return;
      }
      dangDoiLk = false;
      taiDanhSach();
      nkTrang = 1; taiNhatKy($("tkNhatKyTatCa"), null, 1, false);
      if (ten !== dangXem) return;
      if (them) xoaTimLk();
      $("tkLkLyDo").value = "";
      bao("tkLkTb", them ? "✅ Đã liên kết " + ph + " với " + be + "." : "✅ Đã gỡ liên kết " + ph + " và " + be + ".");
      moLaiKhoiTk(ten, true);
      taiNhatKy($("tkNhatKyMot"), ten, 1, false);
    }, function () { loi(chuaRo); });
  }

  function taiLichSuLk(ten, trang, noiThem) {
    var o = $("tkLkLichSu");
    if (!noiThem) o.innerHTML = '<p class="adminDangTai">Đang tải...</p>';
    adminGoiRpc("kc_tk_admin_lien_ket_ls", { p_ten: ten, p_trang: trang, p_so_dong: 20 }).then(function (ph) {
      if (ten !== dangXem) return;
      if (!ph || !ph.thanhCong) { o.innerHTML = '<p class="adminRong">Không tải được lịch sử.</p>'; return; }
      var ds = ph.danhSach || [];
      if (!ds.length && !noiThem) { o.innerHTML = '<p class="adminRong">Chưa có lần thêm / gỡ nào.</p>'; return; }
      var dong = ds.map(function (n) {
        return "<tr><td>" + T(adminDinhDangGio(n.luc)) + "</td><td>" + (n.viec === "go" ? "✂️ Gỡ" : "🔗 Thêm") +
          "</td><td>" + nutTen(n.phuHuynh, "phu_huynh") + " " + nutTen(n.tre, "tre") + "</td><td>" +
          (n.ai ? "🛠️ " + T(n.ai) : '<small class="adminGhiChu">ngoài màn Quản trị</small>') + "</td></tr>";
      }).join("");
      var bang = o.querySelector("tbody");
      if (noiThem && bang) bang.insertAdjacentHTML("beforeend", dong);
      else o.innerHTML = '<div class="adminCuonNgang"><table class="tkNk"><thead><tr><th>Lúc</th><th>Việc</th><th>Phụ huynh · Bé</th><th>Ai làm</th></tr></thead><tbody>' +
        dong + "</tbody></table></div>";
      var cu = o.querySelector(".tkThem"); if (cu) cu.remove();
      if (trang * (ph.soDong || 20) < (ph.tong || 0)) {
        o.insertAdjacentHTML("beforeend", '<p class="tkThem"><button class="adminNut adminNutPhu" type="button">Xem thêm</button></p>');
        o.querySelector(".tkThem button").addEventListener("click", function () { this.disabled = true; taiLichSuLk(ten, trang + 1, true); });
      }
    });
  }

  function soNgauNhien(n) {
    var a = new Uint32Array(1), tran = Math.floor(4294967296 / n) * n;
    do { window.crypto.getRandomValues(a); } while (a[0] >= tran);
    return a[0] % n;
  }

  function taoMatKhau() {
    var toiThieu = (tkDangVe && tkDangVe.gioiHan && tkDangVe.gioiHan.matKhau) || 6;
    var mk = TU_MAT_KHAU[soNgauNhien(TU_MAT_KHAU.length)];
    for (var i = 0; i < 3; i++) mk += soNgauNhien(10);
    while (mk.length < toiThieu) mk += soNgauNhien(10);
    $("tkMkMoi").value = mk;
    anMatKhau();
    bao("tkBmTb", "");
  }

  function loiBaoMat(ph, chuaRo) {
    if (ph && ph.ma === "ngan") return "❌ Mật khẩu cần ít nhất " + ph.toiThieu + " ký tự.";
    if (ph && ph.ma === "qua_dai") return "❌ Mật khẩu tối đa 50 ký tự.";
    if (ph && ph.ma === "khoang_trang") return "❌ Mật khẩu không được có khoảng trắng ở đầu / cuối hoặc ký tự lạ.";
    if (ph && ph.ma === "quan_tri") return "❌ Không làm việc này với tài khoản quản trị ở đây.";
    if (ph && ph.ma === "khong_co") return "❌ Tài khoản này không còn nữa.";
    if (adminLaThieuHamSql(ph)) return TIN_CAN_SQL_C2;
    adminXuLyLoi(ph);
    return ph && ph.ma === "dang_nhap" ? "❌ Phiên quản trị đã hết, hãy đăng nhập lại." : chuaRo;
  }

  // Gọi một thao tác bảo mật cho đúng tài khoản đang vẽ; khoá nút trong lúc chờ
  function goiBaoMat(ham, thamSo, chuaRo, khiXong) {
    var ten = thamSo.p_ten;
    function datNut(tat) { ["tkMkDat", "tkDx", "tkKhoa"].forEach(function (id) { $(id).disabled = tat; }); }
    datNut(true);
    bao("tkBmTb", "Đang làm...");
    function moNut() { datNut(false); }
    adminGoiRpc(ham, thamSo).then(function (ph) {
      moNut();
      if (!ph || !ph.thanhCong) {
        var loi = loiBaoMat(ph, chuaRo);
        if (ten === dangXem) bao("tkBmTb", loi, true);
        return;
      }
      taiDanhSach();
      nkTrang = 1; taiNhatKy($("tkNhatKyTatCa"), null, 1, false);
      if (ten !== dangXem) return;
      khiXong(ph);
      moLaiKhoiTk(ten, true);
      taiNhatKy($("tkNhatKyMot"), ten, 1, false);
    }, function () {
      moNut();
      if (ten === dangXem) bao("tkBmTb", chuaRo, true);
    });
  }

  function datMatKhau() {
    if (!tkDangVe || tkDangVe.tenDangNhap !== dangXem) return;
    var ten = dangXem, mk = $("tkMkMoi").value, toiThieu = (tkDangVe.gioiHan || {}).matKhau;
    anMatKhau();
    if (!toiThieu) { bao("tkBmTb", TIN_CAN_SQL_C2, true); return; }
    if (mk.length < toiThieu) { bao("tkBmTb", "❌ Mật khẩu cần ít nhất " + toiThieu + " ký tự.", true); return; }
    if (mk !== mk.trim()) { bao("tkBmTb", "❌ Mật khẩu không được có khoảng trắng ở đầu / cuối.", true); return; }
    if (!window.confirm("Đặt lại mật khẩu cho tài khoản \"" + ten + "\"?\nMật khẩu cũ sẽ hết dùng và tài khoản bị đăng xuất khỏi mọi máy.")) return;
    goiBaoMat("kc_tk_admin_dat_mk", { p_ten: ten, p_mat_khau_moi: mk, p_ly_do: null },
      "❌ Chưa chắc mật khẩu đã đổi (lỗi mạng?). Bấm đặt lại một lần nữa cho chắc.", function (ph) {
        $("tkMkMoi").value = "";
        $("tkMkCuaAi").textContent = "@" + ten;
        $("tkMkHien").textContent = mk;
        $("tkMkKetQua").hidden = false;
        bao("tkBmTb", ph.soPhien ? "Đã đăng xuất " + ph.soPhien + " phiên đang mở." : "Tài khoản không có phiên nào đang mở.");
      });
  }

  function dangXuatMoiMay() {
    if (!tkDangVe || tkDangVe.tenDangNhap !== dangXem) return;
    var ten = dangXem;
    var hoi = laChinhMinh(ten) ? "Đăng xuất tài khoản của bạn khỏi các máy KHÁC? (Máy này vẫn đăng nhập.)"
      : "Đăng xuất tài khoản \"" + ten + "\" khỏi mọi máy?";
    if (!window.confirm(hoi)) return;
    goiBaoMat("kc_tk_admin_dang_xuat", { p_ten: ten, p_ly_do: null }, "❌ Chưa đăng xuất được, thử lại nhé.", function (ph) {
      bao("tkBmTb", ph.soPhien ? "✅ Đã đăng xuất " + ph.soPhien + " phiên." : "Không có phiên nào để đăng xuất.");
    });
  }

  function khoaHoacMo() {
    if (!tkDangVe || tkDangVe.tenDangNhap !== dangXem) return;
    var ten = dangXem, khoa = tkDangVe.khoa !== true;
    if (tkDangVe.khoa === undefined) { bao("tkBmTb", TIN_CAN_SQL_D1, true); return; }
    var hoi = khoa ? "Khóa tài khoản \"" + ten + "\"?\nKhông đăng nhập được cho tới khi mở khóa. Dữ liệu giữ nguyên."
      : "Mở khóa tài khoản \"" + ten + "\"?";
    if (!window.confirm(hoi)) return;
    anMatKhau();
    goiBaoMat("kc_tk_admin_khoa", { p_ten: ten, p_khoa: khoa, p_ly_do: $("tkKhoaLyDo").value.trim() || null },
      "❌ Chưa chắc đã " + (khoa ? "khóa" : "mở khóa") + " (lỗi mạng?). Tải lại danh sách để xem.", function (ph) {
        $("tkKhoaLyDo").value = "";
        bao("tkBmTb", ph.khoa ? "✅ Đã khóa" + (ph.soPhien ? ", đăng xuất " + ph.soPhien + " phiên." : ".") : "✅ Đã mở khóa.");
      });
  }

  function demChu() {
    $("tkDemTen").textContent = $("tkTenHienThi").value.length + " / " + gioiHan.tenHienThi;
    $("tkDemGhiChu").textContent = $("tkGhiChu").value.length + " / " + gioiHan.ghiChu;
  }

  function luu() {
    if (!dangXem) return;
    var ten = dangXem, nut = $("tkLuu");
    var tenMoi = $("tkTenHienThi").value, gcMoi = $("tkGhiChu").value;
    if (tenMoi === $("tkTenHienThi").getAttribute("data-cu") && gcMoi === $("tkGhiChu").getAttribute("data-cu")) {
      bao("tkTb", "Chưa có gì thay đổi."); return;
    }
    nut.disabled = true; bao("tkTb", "Đang lưu...");
    adminGoiRpc("kc_tk_admin_sua", { p_ten: ten, p_ten_hien_thi: tenMoi, p_ghi_chu: gcMoi, p_ly_do: $("tkLyDo").value || null }).then(function (ph) {
      nut.disabled = false;
      if (!ph || !ph.thanhCong) {
        if (ph && ph.ma === "qua_dai") bao("tkTb", "❌ Dài quá: tên hiển thị tối đa " + gioiHan.tenHienThi + ", ghi chú tối đa " + gioiHan.ghiChu + " ký tự.", true);
        else if (adminLaThieuHamSql(ph)) bao("tkTb", "❌ Cần chạy SQL kc00d2_c1 trước.", true);
        else { bao("tkTb", "❌ Không lưu được.", true); adminXuLyLoi(ph); }
        return;
      }
      if (ten !== dangXem) return;
      bao("tkTb", ph.soThayDoi ? "✅ Đã lưu (" + ph.soThayDoi + " thay đổi)." : "Không có gì thay đổi.");
      $("tkLyDo").value = "";
      dsHienTai.forEach(function (d) { if (d.tenDangNhap === ten) d.tenHienThi = ph.tenHienThi; });
      veDanhSach();
      moLaiKhoiTk(ten);
      if (window.KC_QT_HO_SO) window.KC_QT_HO_SO.taiLai(ten);   // KC_00D2-H3: hồ sơ bé hiện tên hiển thị mới
      taiNhatKy($("tkNhatKyMot"), ten, 1, false);
      nkTrang = 1; taiNhatKy($("tkNhatKyTatCa"), null, 1, false);
    });
  }

  // Vẽ lại khối tài khoản sau khi lưu (không tải lại hồ sơ bé)
  function moLaiKhoiTk(ten, giuDangGo) {
    adminGoiRpc("kc_tk_admin_xem", { p_ten: ten }).then(function (ph) {
      if (ph && ph.thanhCong && ten === dangXem) veTaiKhoan(ph.taiKhoan, giuDangGo);
    });
  }

  // ---------- nhật ký ----------
  function giaTri(v) {
    if (v === null || v === undefined || v === "") return '<i class="adminGhiChu">(trống)</i>';
    return T(typeof v === "string" ? v : JSON.stringify(v));
  }
  function taiNhatKy(o, ten, trang, noiThem) {
    if (!noiThem) o.innerHTML = '<p class="adminDangTai">Đang tải...</p>';
    adminGoiRpc("kc_tk_admin_nhat_ky", { p_ten: ten, p_trang: trang, p_so_dong: 30 }).then(function (ph) {
      if (ten && ten !== dangXem) return;
      if (!ph || !ph.thanhCong) {
        o.innerHTML = adminLaThieuHamSql(ph) ? '<p class="adminGhiChu htCanSql">' + TIN_CAN_SQL + "</p>" : '<p class="adminRong">Không tải được nhật ký.</p>';
        return;
      }
      var ds = ph.danhSach || [];
      if (!ds.length && !noiThem) { o.innerHTML = '<p class="adminRong">Chưa có thao tác nào.</p>'; return; }
      var dong = ds.map(function (n) {
        var cap = n.sau || n.truoc || {};
        var doi = VIEC_LIEN_KET[n.viec] ? "👪 " + T(String(cap.phuHuynh || "")) + " · 👦 " + T(String(cap.tre || ""))
          : n.viec === "xoa_tk" ? T((TEN_VAI[cap.vaiTro] || String(cap.vaiTro || "")) + (cap.tenHienThi ? " · " + cap.tenHienThi : "") +
              (cap.ngayTao ? " · tạo " + adminDinhDangGio(cap.ngayTao) : ""))
          : n.viec === "xoa_het" ? T((TEN_VAI[(n.truoc || {}).vaiTro] || "") + " · xóa " + (n.sau || {}).soXoa + " dòng, ẩn tên " +
              (n.sau || {}).soAn + " dòng · bản sao số " + (n.sau || {}).dot)
          : n.viec === "khoi_phuc_tk" ? T("Bản sao số " + (n.sau || {}).dot + " · " + (n.sau || {}).soDong + " dòng")
          : n.viec === "mo_khoa" ? "—" : VIEC_PHIEN[n.viec] ? "Ngắt " + T(String((n.sau || {}).soPhien || 0)) + " phiên"
          : "<del>" + giaTri(n.truoc) + "</del> → <ins>" + giaTri(n.sau) + "</ins>";
        return "<tr><td>" + T(adminDinhDangGio(n.luc)) + "</td><td>" + T(n.ai) + "</td>" +
          (ten ? "" : '<td><button class="tkLk" type="button" data-lk="' + T(n.taiKhoan) + '">' + T(n.taiKhoan) + "</button></td>") +
          "<td>" + (TEN_VIEC[n.viec] || T(n.viec)) + '</td><td class="tkDoi">' + doi +
          (n.lyDo ? '<br><small class="adminGhiChu">Lý do: ' + T(n.lyDo) + "</small>" : "") + "</td></tr>";
      }).join("");
      var bang = o.querySelector("tbody");
      if (noiThem && bang) bang.insertAdjacentHTML("beforeend", dong);
      else o.innerHTML = '<div class="adminCuonNgang"><table class="tkNk"><thead><tr><th>Lúc</th><th>Ai</th>' + (ten ? "" : "<th>Tài khoản</th>") +
        "<th>Việc</th><th>Trước → Sau</th></tr></thead><tbody>" + dong + "</tbody></table></div>";
      var cu = o.querySelector(".tkThem"); if (cu) cu.remove();
      if (trang * (ph.soDong || 30) < (ph.tong || 0)) {
        o.insertAdjacentHTML("beforeend", '<p class="tkThem"><button class="adminNut adminNutPhu" type="button">Xem thêm</button></p>');
        o.querySelector(".tkThem button").addEventListener("click", function () {
          if (ten) return taiNhatKy(o, ten, trang + 1, true);
          nkTrang = trang + 1; taiNhatKy(o, null, nkTrang, true);
        });
      }
    });
  }

  // ---------- gắn sự kiện ----------
  function khoiTao() {
    var khoiBe = $("khoiChiTietTre");
    if (khoiBe) $("tkChoHoSoBe").appendChild(khoiBe);

    var hen = null;
    $("tkTim").addEventListener("input", function () {
      clearTimeout(hen);
      hen = setTimeout(function () { trangThai.tim = $("tkTim").value.trim(); trangThai.trang = 1; taiDanhSach(); }, 350);
    });
    $("tkVai").addEventListener("change", function () { trangThai.vai = this.value; trangThai.trang = 1; taiDanhSach(); });
    $("tkLocThem").addEventListener("change", function () { trangThai.loc = this.value; trangThai.trang = 1; taiDanhSach(); });
    $("tkLamMoi").addEventListener("click", function () { taiDanhSach(); nkTrang = 1; taiNhatKy($("tkNhatKyTatCa"), null, 1, false); });
    $("tkTrang").addEventListener("click", function (su) {
      var b = su.target.closest("[data-trang]"); if (!b || b.disabled) return;
      trangThai.trang = Math.max(1, trangThai.trang + Number(b.getAttribute("data-trang"))); taiDanhSach();
    });
    $("tkDs").addEventListener("click", function (su) {
      var b = su.target.closest(".tkDong"); if (!b) return;
      moTaiKhoan(b.getAttribute("data-ten"), b.getAttribute("data-vai"));
    });
    $("manhinh-taikhoan").addEventListener("click", function (su) {
      var b = su.target.closest("[data-lk]"); if (!b) return;
      moTaiKhoan(b.getAttribute("data-lk"), b.getAttribute("data-vai") || null);
    });
    $("tkVe").addEventListener("click", function () {
      $("tkKhung").classList.remove("dangXem");
      $("manhinh-taikhoan").classList.remove("tkDangXem");
      $("manhinh-taikhoan").scrollIntoView({ block: "start" });
    });
    $("tkLuu").addEventListener("click", luu);
    $("tkMkTao").addEventListener("click", taoMatKhau);
    $("tkMkDat").addEventListener("click", datMatKhau);
    $("tkMkAn").addEventListener("click", function () { anMatKhau(); bao("tkBmTb", ""); });
    $("tkDx").addEventListener("click", dangXuatMoiMay);
    $("tkKhoa").addEventListener("click", khoaHoacMo);
    $("tkXoaKiem").addEventListener("click", kiemXoa);
    $("tkXoa").addEventListener("click", xoaTaiKhoan);
    $("tkXoaGoLai").addEventListener("input", function () { $("tkXoa").disabled = dangXoa || this.value !== dangXem; bao("tkXoaTb", ""); });
    $("tkLkTim").addEventListener("input", function () { clearTimeout(henTimLk); henTimLk = setTimeout(timLienKet, 350); });
    $("tkLienKetNoiDung").addEventListener("click", function (su) {
      var b = su.target.closest("[data-them], [data-go]"); if (!b) return;
      var them = b.hasAttribute("data-them");
      doiLienKet(them, b.getAttribute(them ? "data-them" : "data-go"));
    });
    $("tkTenHienThi").addEventListener("input", demChu);
    $("tkGhiChu").addEventListener("input", demChu);
    daSan = true;
    if (canTai || $("manhinh-taikhoan").classList.contains("dangHien")) taiLanDau();
  }

  // Màn có thể được mở (theo #taikhoan trên địa chỉ) trước khi khoiTao chạy -> nghe ngay từ lúc nạp file
  var daSan = false, canTai = false, daTai = false;
  function taiLanDau() {
    if (daTai) return;
    daTai = true;
    taiDanhSach();
    taiNhatKy($("tkNhatKyTatCa"), null, 1, false);
  }
  document.addEventListener("adminDaChuyenManHinh", function (su) {
    if (!su.detail || su.detail.ten !== "taikhoan") { if (daSan) { anMatKhau(); $("tkMkMoi").value = ""; } return; }
    if (daSan) taiLanDau(); else canTai = true;
  });

  // Nơi khác mở hồ sơ một bé (vd 👥 Người sở hữu ở Cửa hàng) -> sang màn Tài khoản
  var moBeGoc = window.adminMoHoSoTre;
  window.adminMoHoSoTre = function (ten) {
    if (!dangGoiBe) moTaiKhoan(ten, "tre", true);
    return moBeGoc.apply(this, arguments);
  };

  window.KC_TK = { mo: moTaiKhoan, taiDanhSach: taiDanhSach };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", khoiTao);
  else khoiTao();
})();
