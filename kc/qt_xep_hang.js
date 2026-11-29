// ================================================================
// FILE: kc/qt_xep_hang.js
// CHỨC NĂNG: Quản trị › 🏆 Bảng xếp hạng:
//   - 👁️ Xem trang; số bạn đứng đầu bé thấy (khóa kc_xh_so_dung_dau);
//   - bật / tắt từng cột của 4 bảng (ghi rõ cột đã có số liệu / chưa nối / đang lỗi);
//   - tài khoản nào được xếp (bé + quản trị; mặc định bé có, quản trị không; tài khoản khóa không xếp).
//   Mỗi ô tích lưu ngay; lỗi thì trả ô về như cũ.
// PHỤ THUỘC: ../admin_NC.js (adminGoiRpc, adminThoat, adminXuLyLoi, adminLaThieuHamSql, ADMIN_KHOA_LINH_VUC),
//   quantri_NC.js nạp trước.
// SQL: repo riêng SQL/supabase_kc00d2_h1_xep_hang.sql
// BƯỚC: KC_00D2-H1 · NGÀY: 29/11/2026
// ================================================================
(function () {
  var goc = document.getElementById("xhqGoc");
  if (typeof adminGoiRpc !== "function" || !goc) return;
  if (typeof ADMIN_KHOA_LINH_VUC !== "undefined") ADMIN_KHOA_LINH_VUC.kc_xh_so_dung_dau = "xephang";

  var T = adminThoat;
  var TIN_CAN_SQL = "⚠️ Cần chạy SQL supabase_kc00d2_h1_xep_hang.sql (repo riêng, thư mục SQL) trên Supabase để dùng màn này.";
  var BANG = [
    ["ung_dung", "danh_hieu", "🎮 Ứng dụng · 🏅 Danh hiệu"], ["ung_dung", "thu_hang", "🎮 Ứng dụng · 🥇 Thứ hạng"],
    ["hoc_tap", "danh_hieu", "📚 Học tập · 🏅 Danh hiệu"], ["hoc_tap", "thu_hang", "📚 Học tập · 🥇 Thứ hạng"]
  ];
  var NGUON = { co: ["✅ có số liệu", "co"], chua_noi: ["chưa nối (...)", "chua"], loi: ["⚠️ đang lỗi (...)", "loi"] };
  var luot = 0;

  var kieu = document.createElement("style");
  kieu.textContent =
    ".xhqLuoi{display:grid;gap:12px}" +
    ".xhqO{border:1px solid #dbe3ec;border-radius:12px;padding:10px 12px;background:#fff}" +
    ".xhqO h4{margin:0 0 6px}" +
    ".xhqDong{display:flex;align-items:center;gap:10px;min-height:44px;border-top:1px solid #eef2f6;cursor:pointer}" +
    ".xhqDong input{width:22px;height:22px;flex:0 0 auto}" +
    ".xhqDong .xhqTen{flex:1;min-width:0;overflow-wrap:anywhere}" +
    ".xhqNhan{font-size:.78rem;color:#6b7a8c;text-align:right}.xhqNhan.loi{color:#a93226;font-weight:700}.xhqNhan.co{color:#1e8449}" +
    ".xhqSo{display:flex;flex-wrap:wrap;align-items:center;gap:10px}.xhqSo input{width:90px;min-height:44px;padding:6px 10px;font-size:1rem}" +
    ".xhqTk{display:grid;column-gap:20px}" +
    "@media (min-width:1024px){.xhqLuoi{grid-template-columns:1fr 1fr}.xhqTk{grid-template-columns:repeat(3,1fr)}}";
  document.head.appendChild(kieu);

  function tai() {
    var lanNay = ++luot;
    goc.innerHTML = '<p class="adminDangTai">Đang tải...</p>';
    adminGoiRpc("kc_xh_admin_doc", {}).then(function (ph) {
      if (lanNay !== luot) return;
      var canSql = document.getElementById("xhqCanSql");
      canSql.hidden = true;
      if (!ph || !ph.thanhCong) {
        if (adminLaThieuHamSql(ph)) { canSql.textContent = TIN_CAN_SQL; canSql.hidden = false; }
        else adminXuLyLoi(ph);
        goc.innerHTML = '<p class="adminRong">Không tải được.</p>';
        return;
      }
      ve(ph);
    });
  }

  function ve(ph) {
    var bang = BANG.map(function (b) {
      var cot = (ph.cot || []).filter(function (c) { return c.luong === b[0] && c.loai === b[1]; });
      return '<div class="xhqO"><h4>' + b[2] + "</h4>" + (cot.length ? cot.map(function (c) {
        var n = NGUON[c.nguon] || NGUON.chua_noi;
        return '<label class="xhqDong"><input type="checkbox" data-cot="' + T(c.luong + "|" + c.loai + "|" + c.ma) + '"' +
          (c.hien ? " checked" : "") + '><span class="xhqTen">' + T(c.bieuTuong) + " " + T(c.ten) + "</span>" +
          '<span class="xhqNhan ' + n[1] + '">' + n[0] + "</span></label>";
      }).join("") : '<p class="adminRong">Chưa có bạn nào học môn nào.</p>') + "</div>";
    }).join("");
    var tk = (ph.taiKhoan || []).map(function (t) {
      var nhan = (t.vaiTro === "admin" ? "🛠️ quản trị" : "👦 bé") + (t.khoa ? " · 🔒 đang khóa: không xếp" : "");
      return '<label class="xhqDong"><input type="checkbox" data-tk="' + T(t.ten) + '"' + (t.tinh ? " checked" : "") + ">" +
        '<span class="xhqTen">' + T(t.tenHienThi ? t.tenHienThi + " (" + t.ten + ")" : t.ten) + "</span>" +
        '<span class="xhqNhan">' + nhan + "</span></label>";
    }).join("");

    goc.innerHTML =
      '<div class="adminKhoi"><div class="xhqSo"><label for="xhqSoO">Bé và phụ huynh thấy số bạn đứng đầu:</label>' +
      '<input id="xhqSoO" type="number" min="3" max="100" value="' + T(ph.soDungDau) + '">' +
      '<button class="adminNut" id="xhqSoLuu" type="button">💾 Lưu</button>' +
      '<a class="adminNut adminNutPhu" href="xephang_NC.html" style="text-decoration:none">👁️ Xem bảng</a></div></div>' +
      '<div class="adminKhoi"><h3>Cột của 4 bảng</h3><p class="adminGhiChu">Bỏ tích = cột đó biến mất khỏi bảng. Lưu ngay khi bấm.</p>' +
      '<div class="xhqLuoi">' + bang + "</div></div>" +
      '<div class="adminKhoi"><h3>Tài khoản được xếp hạng</h3><p class="adminGhiChu">Mặc định: bé được xếp, quản trị không. Phụ huynh không có trong danh sách. Lưu ngay khi bấm, có ghi vào 📜 nhật ký tài khoản.</p>' +
      '<div class="xhqTk">' + tk + "</div></div>";

    document.getElementById("xhqSoLuu").addEventListener("click", luuSo);
  }

  function luuSo() {
    var nut = this, so = Number(document.getElementById("xhqSoO").value);
    if (!(so >= 3 && so <= 100 && Math.floor(so) === so)) { adminBaoTin("❌ Nhập số từ 3 đến 100.", false); return; }
    nut.disabled = true;
    adminGoiRpc("kc_xh_admin_so", { p_so: so }).then(function (ph) {
      nut.disabled = false;
      if (!ph || !ph.thanhCong) { adminXuLyLoi(ph); return; }
      adminBaoTin("✅ Đã lưu: " + so + " bạn đứng đầu.", true);
    });
  }

  goc.addEventListener("change", function (su) {
    var o = su.target;
    if (!o.matches || !o.matches('input[type="checkbox"]')) return;
    var cot = o.getAttribute("data-cot"), ten = o.getAttribute("data-tk"), moi = o.checked, viec;
    if (cot) {
      var p = cot.split("|");
      viec = adminGoiRpc("kc_xh_admin_cot", { p_luong: p[0], p_loai: p[1], p_ma: p[2], p_hien: moi });
    } else if (ten) {
      viec = adminGoiRpc("kc_xh_admin_tai_khoan", { p_ten: ten, p_tinh: moi });
    } else return;
    o.disabled = true;
    viec.then(function (ph) {
      o.disabled = false;
      if (!ph || !ph.thanhCong) { o.checked = !moi; adminXuLyLoi(ph); return; }
      adminBaoTin(cot ? (moi ? "✅ Đã bật cột." : "✅ Đã tắt cột.") : "✅ " + ten + (moi ? ": được xếp hạng." : ": không xếp hạng."), true);
    });
  });

  // Mỗi lần mở màn đều lấy mới (môn mới, tài khoản mới)
  document.addEventListener("adminDaChuyenManHinh", function (su) { if (su.detail.ten === "xephang") tai(); });
})();
