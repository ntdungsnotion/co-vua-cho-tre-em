// ================================================================
// FILE: kc/qt_ho_so.js
// CHỨC NĂNG: Quản trị › 👥 Tài khoản › bấm một bé › thẻ "🙂 Hồ sơ": đúng hồ sơ bé thấy (bộ vẽ dùng chung ho_so.js,
//   dữ liệu RPC kc_ho_so_xem), bản chỉ xem; nút trong hồ sơ mở thẻ bảng chi tiết cạnh bên (admin_NC.js,
//   qt_ghi_nho.js, kc_hoc_cua_be.js). Phụ huynh liên kết không vẽ lại ở đây (đã có ở khối tài khoản phía trên).
//   Cách gắn: bọc hàm adminMoHoSoTre như qt_ghi_nho.js.
// BƯỚC: KC_00D2-H3 · NGÀY: 30/11/2026
// SQL: không mới (dùng supabase_kc00d2_h2_ho_so.sql, repo riêng).
// PHỤ THUỘC: nạp SAU ../admin_NC.js (adminMoHoSoTre, adminChonTieuMucHoSo, adminTaiKhoan, adminThoat), qt_tai_khoan.js,
//   qt_ghi_nho.js, ho_so.js (KC_HO_SO.ve); ../api.js (apiGoiRpc); quantri_NC.html có #htHoSo > #htHoSoVe.
// ================================================================
(function () {
  if (typeof adminMoHoSoTre !== "function" || !window.KC_HO_SO || !document.getElementById("htHoSoVe")) return;

  var TUY_CHON = {
    nhung: true,
    nutDong: { co_vua: [["covua", "📋 Trận, vật phẩm"]], meo_con: [["santu", "📋 Các màn gần đây"]] },
    nutKhoi: { hoc: [["ghinho", "📒 Sổ ghi nhớ"], ["hocthe", "🎓 Học & thẻ nhớ"]], qua: [["chung", "📋 Bảng quà & 💎"]] }
  };
  var lanGoi = 0, dangXem = null;

  function thongBao(o, chu, thuLai) {
    o.classList.remove("hoSo");
    o.innerHTML = '<div class="hsThongBao">' + adminThoat(chu) +
      (thuLai ? '<br><button type="button" data-hs-thu-lai>Thử lại</button>' : "") + "</div>";
  }

  function tai(ten) {
    var o = document.getElementById("htHoSoVe"), so = ++lanGoi;
    dangXem = ten;
    thongBao(o, "Đang mở hồ sơ " + ten + "...");
    // RPC này nhận người gọi ở p_nguoi nên không đi qua adminGoiRpc
    apiGoiRpc("kc_ho_so_xem", { p_nguoi: adminTaiKhoan.tenDangNhap, p_ma_phien: adminTaiKhoan.maPhien, p_be: ten })
      .then(function (kq) {
        if (so !== lanGoi) return;
        if (!kq || !kq.thanhCong) {
          thongBao(o, kq && kq.ma === "dang_nhap" ? "Phiên đăng nhập đã hết, đăng nhập lại nhé."
            : kq && kq.ma === "quyen" ? "Không xem được hồ sơ này." : "❌ Chưa mở được hồ sơ.", !(kq && kq.ma));
          return;
        }
        delete kq.phuHuynh;
        window.KC_HO_SO.ve(o, kq, TUY_CHON);
      });
  }

  document.getElementById("htHoSo").addEventListener("click", function (su) {
    if (su.target.closest("[data-hs-thu-lai]")) { tai(dangXem); return; }
    var nut = su.target.closest("[data-trang-con]");
    if (!nut) return;
    adminChonTieuMucHoSo(nut.getAttribute("data-trang-con"));
    document.getElementById("khoiChiTietTre").scrollIntoView({ block: "start" });
  });

  var moCu = adminMoHoSoTre;
  window.adminMoHoSoTre = function (ten) {
    var kq = moCu.apply(this, arguments);
    tai(ten);
    return kq;
  };

  // Sau khi sửa tên hiển thị (qt_tai_khoan.js): vẽ lại nếu đang xem đúng bé đó
  window.KC_QT_HO_SO = { taiLai: function (ten) { if (ten === dangXem) tai(ten); } };
})();
