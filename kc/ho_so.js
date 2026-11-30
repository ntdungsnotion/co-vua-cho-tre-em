// ================================================================
// FILE: kc/ho_so.js
// CHỨC NĂNG: HỒ SƠ CỦA CON (một hồ sơ, nhiều cách xem). Hai phần:
//   (1) window.KC_HO_SO.ve(khung, duLieu[, tuyChon]): tuyChon chỉ dùng khi NHÚNG vào trang khác (Quản trị, qt_ho_so.js):
//       { nhung: true (bỏ liên kết rời trang), nutDong: { <mã ứng dụng>: [[thẻ con, chữ]] }, nutKhoi: { hoc, qua } }.
//       VẼ hồ sơ từ kết quả RPC kc_ho_so_xem (dùng chung, không tự gọi máy chủ).
//       duLieu.nguoiXem = 'be' (có nút vào chơi / cửa hàng / nhận quà) | 'phu_huynh' | 'admin' (chỉ xem).
//   (2) Trang ho_so_NC.html: ho_so_NC.html (hồ sơ của mình) hoặc ho_so_NC.html?be=<tên> (phụ huynh liên kết / quản trị).
//   Khối: nhân vật · 🧭 Hành trình của con · 📚 Học và ghi nhớ · 🎁 Quà · 👪 Phụ huynh (chỉ quản trị có).
//   Nội dung chưa có cách xếp hạng ghi "..." và dồn về cuối. Hồ sơ không tự tính hạng (máy chủ lấy từ bảng xếp hạng).
// BƯỚC: KC_00D2-H2 · NGÀY: 29/11/2026 · KC_00D2-H3 · NGÀY: 30/11/2026 (nhúng vào Quản trị)
// SQL: repo riêng SQL/supabase_kc00d2_h2_ho_so.sql
// PHỤ THUỘC: ho_so.css; phần trang: kc_config.js, kc_api.js (kcGoiRpc), kc_auth.js (sự kiện kcSanSang, kcMatPhien).
// ================================================================
(function () {
  "use strict";
  var THOI_KY = { do_da: "Đồ Đá", do_dong: "Đồ Đồng", do_sat: "Đồ Sắt", de_quoc: "Đế Quốc" };
  var LOAI_NHO = { the: "🗂️ Thẻ nhớ", tu: "🔤 Từ vựng", cau: "❓ Câu hỏi" };

  // Danh hiệu cờ theo cấp, chép từ appTinhDanhHieu (app.js Cờ Vua): hàm máy chủ trả chữ KHÔNG DẤU nên không dùng
  function danhHieuCo(cap) {
    var ds = [[20, "Vua Kỳ Thủ"], [17, "Hậu Quyền Lực"], [13, "Xe Tiên Phong"], [9, "Tượng Thông Thái"], [5, "Mã Tốc Độ"], [1, "Tốt Chăm Chỉ"]];
    for (var i = 0; i < ds.length; i++) if (cap >= ds[i][0]) return ds[i][1];
    return "";
  }

  function thoat(s) {
    return String(s === null || s === undefined ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function so(n) { return thoat((Number(n) || 0).toLocaleString("vi-VN")); }
  function ngay(s) {
    var d = new Date(s);
    if (!s || isNaN(d.getTime())) return "";
    return ("0" + d.getDate()).slice(-2) + "/" + ("0" + (d.getMonth() + 1)).slice(-2) + "/" + d.getFullYear();
  }
  function avatar(av) {
    var s = av || "🙂";
    return '<span class="hsAvatar" aria-hidden="true">' +
      (/^https?:\/\//.test(s) ? '<img src="' + thoat(s) + '" alt="">' : thoat(s)) + "</span>";
  }
  function sao(n) {
    var s = "";
    for (var i = 0; i < (n || 0) && i < 5; i++) s += "⭐";
    return s;
  }
  var KHOI_LOI = '<p class="hsTrong">Phần này chưa xem được, lát nữa thử lại nhé.</p>';
  function khoi(lop, tieuDe, trong) {
    return '<section class="hsKhoi ' + lop + '"><h3>' + tieuDe + "</h3>" + trong + "</section>";
  }

  // ---------- nhân vật ----------
  function veNhanVat(d) {
    var n = d.nhanVat || {};
    if (n.loi) return '<section class="hsKhoi hsNhanVat">' + KHOI_LOI + "</section>";
    var noiBat = Array.isArray(d.monHoc) ? d.monHoc.slice(0, 3).map(function (m) {
      return "<li>" + thoat(m.bieuTuong) + " <b>" + thoat(m.ten) + "</b> môn " + thoat(m.tenMon) + "</li>";
    }).join("") : "";
    return '<section class="hsKhoi hsNhanVat">' + avatar(n.avatar) + "<h2>" + thoat(n.tenHien) + "</h2>" +
      '<p class="hsTui"><span title="Kim cương">💎 ' + so(n.kimCuong) + '</span><span title="Xu vàng">🪙 ' + so(n.vang) + "</span></p>" +
      (noiBat ? '<ul class="hsNoiBat">' + noiBat + "</ul>" : "") +
      (ngay(n.ngayTao) ? '<p class="hsPhu">Tham gia từ ' + ngay(n.ngayTao) + "</p>" : "") + "</section>";
  }

  // ---------- hành trình ----------
  /** Số chính của một ứng dụng (chữ ngắn ở dòng đóng) */
  function chuChinh(x) {
    var t = x.tomTat;
    if (!t || !t.daChoi) return "";
    if (x.ma === "co_vua") return "Cấp " + so(t.cap);
    if (x.ma === "caro" || x.ma === "co_tuong") return "Cấp " + so(t.cap);
    if (x.ma === "meo_con") return so(t.sao) + " ⭐";
    if (x.ma === "thu_thach") return t.chuoi > 0 ? "Chuỗi " + so(t.chuoi) + " ngày" : so(t.soNgayChoi) + " ngày đã chơi";
    if (x.ma === "dau_truong") return "Thời kỳ " + thoat(THOI_KY[t.thoiKy] || t.thoiKy);
    return "";
  }
  function dongSo(nhan, giaTri) { return "<li><span>" + nhan + "</span><b>" + giaTri + "</b></li>"; }
  function chiTiet(x) {
    var t = x.tomTat;
    if (!t || !t.daChoi) return "";
    var d = [];
    if (x.ma === "co_vua") {
      if (danhHieuCo(t.cap)) d.push(dongSo("Danh hiệu cờ", danhHieuCo(t.cap)));
      d.push(dongSo("Kinh nghiệm", so(t.exp) + " EXP"), dongSo("Ván đã chơi", so(t.soVan)), dongSo("Ván thắng", so(t.thang)));
    } else if (x.ma === "caro" || x.ma === "co_tuong") {
      d.push(dongSo("Ván đã chơi", so(t.soVan)), dongSo("Ván thắng", so(t.thang)));
    } else if (x.ma === "meo_con") {
      d.push(dongSo("Tổng sao", so(t.sao)), dongSo("Màn đã mở", so(t.manDaMo)), dongSo("Đường đua đã chơi", so(t.soDuong)));
    } else if (x.ma === "thu_thach") {
      d.push(dongSo("Chuỗi đang giữ", so(t.chuoi) + " ngày"), dongSo("Số ngày đã chơi", so(t.soNgayChoi)));
      if (t.huyHieu !== undefined) d.push(dongSo("Huy hiệu", so(t.huyHieu)));
    } else if (x.ma === "dau_truong") {
      d.push(dongSo("Vương quốc", thoat(t.vuongQuoc)), dongSo("Thủ lĩnh", thoat(t.thuLinh)),
        dongSo("Thời kỳ", thoat(THOI_KY[t.thoiKy] || t.thoiKy)));
    }
    return d.length ? '<ul class="hsSo">' + d.join("") + "</ul>" : "";
  }

  /** Có cách xếp hạng (thứ hạng hoặc danh hiệu) đang nối */
  function coXep(x) {
    return !!((x.thuHang && x.thuHang.coNguon) || (x.danhHieu && x.danhHieu.coNguon));
  }

  /** Nút mở thẻ con của trang đang nhúng hồ sơ */
  function nutTrangCon(ds) {
    return (ds || []).map(function (n) {
      return '<button type="button" data-trang-con="' + thoat(n[0]) + '">' + thoat(n[1]) + " ›</button>";
    });
  }
  function hangNutCon(ds) {
    var nut = nutTrangCon(ds);
    return nut.length ? '<p class="hsNut">' + nut.join("") + "</p>" : "";
  }

  function veDong(x, laBe, tc) {
    var t = x.tomTat, th = x.thuHang, dh = x.danhHieu;
    var loi = !!(t && t.loi);
    var daChoi = !!(t && t.daChoi);
    var phai = [];
    if (loi) phai.push("<small>Chưa xem được</small>");
    else {
      if (daChoi) phai.push("<b>" + chuChinh(x) + "</b>");
      if (dh && dh.coNguon && dh.chu) phai.push("<small>" + thoat(dh.bieuTuong || "") + " " + thoat(dh.chu) + " " + sao(dh.sao) + "</small>");
      if (th && th.hang) phai.push('<span class="hsHang">' + (["🥇", "🥈", "🥉"][th.hang - 1] || "🏅") + " Hạng " + so(th.hang) + " / " + so(th.tong) + "</span>");
      else if (!coXep(x)) phai.push('<span class="hsChuaXep">...</span>');
      if (!daChoi && coXep(x)) phai.push("<small>Chưa chơi</small>");
    }
    var trong = loi ? "" : chiTiet(x);
    var ghi = [];
    if (th && th.loi) ghi.push("Thứ hạng chưa xem được, lát nữa thử lại nhé.");
    else if (th && th.con) ghi.push("Còn " + so(th.con) + " " + thoat(th.donVi) + " nữa là bằng bạn đứng trên!");
    else if (th && th.hang === 1) ghi.push(laBe ? "Con đang đứng đầu. Giỏi quá!" : "Đang đứng đầu.");
    if (th && !th.coNguon) ghi.push("Chỗ này chưa xếp hạng, sau này sẽ có.");
    if (!daChoi && t && !loi) ghi.push(laBe ? "Con chưa chơi. Vào chơi thử nhé!" : "Chưa chơi.");
    var nut = [];
    if (laBe && x.lienKet) nut.push('<a href="' + thoat(x.lienKet) + '">Vào ' + thoat(x.ten) + " ›</a>");
    if (th && th.coNguon && !tc.nhung) nut.push('<a href="xephang_NC.html#ud-th">🏆 Xem bảng ›</a>');
    nut = nut.concat(nutTrangCon(tc.nutDong && tc.nutDong[x.ma]));
    return '<details class="hsDong" data-ma="' + thoat(x.ma) + '"><summary><span class="hsTenDong"><span class="hsHinh" aria-hidden="true">' +
      thoat(x.bieuTuong) + "</span>" + thoat(x.ten) + '</span><span class="hsPhai">' + phai.join("") + "</span></summary>" +
      '<div class="hsMo">' + trong + ghi.map(function (g) { return "<p>" + g + "</p>"; }).join("") +
      (nut.length ? '<p class="hsNut">' + nut.join("") + "</p>" : "") + "</div></details>";
  }

  function veHanhTrinh(d, laBe, tc) {
    var ds = d.hanhTrinh, trong;
    if (!Array.isArray(ds)) trong = KHOI_LOI;
    else if (!ds.length) trong = '<p class="hsTrong">Chưa có nội dung nào.</p>';
    else {
      trong = ds.filter(coXep).concat(ds.filter(function (x) { return !coXep(x); }))
        .map(function (x) { return veDong(x, laBe, tc); }).join("") +
        '<p class="hsPhu">Bấm một dòng để xem thêm.</p>';
    }
    return khoi("hsHanhTrinh", "🧭 " + (laBe ? "Hành trình của con" : "Hành trình"), trong);
  }

  // ---------- học và ghi nhớ ----------
  function veHoc(d, laBe, tc) {
    var mon;
    if (!Array.isArray(d.monHoc)) mon = KHOI_LOI;
    else if (!d.monHoc.length) mon = '<p class="hsTrong">' + (laBe ? "Con trả lời câu hỏi môn nào thì danh hiệu môn đó hiện ở đây." : "Chưa trả lời câu hỏi môn nào.") + "</p>";
    else {
      mon = '<ul class="hsSo hsMon">' + d.monHoc.map(function (m) {
        return dongSo(thoat(m.bieuTuongMon) + " " + thoat(m.tenMon),
          thoat(m.bieuTuong) + " " + thoat(m.ten) + ' <span class="hsSao">' + sao(m.sao) + "</span>");
      }).join("") + "</ul>";
    }
    var nho;
    if (!Array.isArray(d.ghiNho)) nho = KHOI_LOI;
    else if (!d.ghiNho.length) nho = '<p class="hsTrong">Chưa có gì trong sổ ghi nhớ.</p>';
    else {
      nho = '<table class="hsNho"><thead><tr><th scope="col"></th><th scope="col">✅ Đã nhớ</th><th scope="col">🌱 Đang luyện thêm</th></tr></thead><tbody>' +
        d.ghiNho.map(function (g) {
          return '<tr><th scope="row">' + (LOAI_NHO[g.loai] || thoat(g.loai)) + "</th><td>" + so(g.daNho) + "</td><td>" + so(g.dangLuyen) + "</td></tr>";
        }).join("") + "</tbody></table>";
    }
    return khoi("hsHoc", "📚 Học và ghi nhớ", "<h4>Danh hiệu môn học</h4>" + mon + "<h4>🧠 Ghi nhớ</h4>" + nho + hangNutCon(tc.nutKhoi && tc.nutKhoi.hoc));
  }

  // ---------- quà ----------
  function dsQua(tieuDe, ds, ve) {
    if (!ds.length) return "";
    return "<h4>" + tieuDe + '</h4><ul class="hsSo">' + ds.map(ve).join("") + "</ul>";
  }
  function veQua(d, laBe, tc) {
    var q = d.qua, trong;
    if (!q || q.loi) trong = KHOI_LOI;
    else {
      trong = dsQua("🎁 Quà tặng chưa nhận", q.chuaNhan || [], function (x) { return dongSo(thoat(x.tieuDe), "💎 " + so(x.kimCuong)); }) +
        ((q.chuaNhan || []).length && laBe ? '<p class="hsNut"><a href="../index.html">Về Trang chủ nhận quà ›</a></p>' : "") +
        dsQua("⏳ Quà đã đổi, đang chờ trao", q.choTrao || [], function (x) { return dongSo(thoat(x.ten), "đổi " + ngay(x.ngay)); }) +
        dsQua("📦 Quà đã nhận gần đây", q.daTrao || [], function (x) { return dongSo(thoat(x.ten), ngay(x.ngay)); });
      if (!trong) trong = '<p class="hsTrong">' + (laBe ? "Con chưa có quà nào đang chờ." : "Chưa có quà nào đang chờ.") + "</p>";
      if (q.soDaNhan) trong += '<p class="hsPhu">Đã nhận ' + so(q.soDaNhan) + " món quà tặng.</p>";
      if (laBe) trong += '<p class="hsNut"><a href="cuahang_NC.html">🛍️ Vào Cửa Hàng ›</a></p>';
    }
    return khoi("hsQua", "🎁 Quà", trong + hangNutCon(tc.nutKhoi && tc.nutKhoi.qua));
  }

  function ve(khung, d, tuyChon) {
    var tc = tuyChon || {};
    var laBe = d.nguoiXem === "be";
    var phuHuynh = Array.isArray(d.phuHuynh)
      ? khoi("hsPhuHuynh", "👪 Phụ huynh liên kết", d.phuHuynh.length
        ? "<p>" + d.phuHuynh.map(thoat).join(", ") + "</p>" : '<p class="hsTrong">Chưa liên kết.</p>')
      : "";
    khung.classList.add("hoSo");
    khung.innerHTML = '<div class="hsCot">' + veNhanVat(d) + veHoc(d, laBe, tc) + "</div>" +
      '<div class="hsCot">' + veHanhTrinh(d, laBe, tc) + veQua(d, laBe, tc) + phuHuynh + "</div>";
  }

  window.KC_HO_SO = { ve: ve };

  // ---------- trang ho_so_NC.html ----------
  if (!document.getElementById("hsTrang")) return;
  var tk = null, luot = 0;
  var $ = function (id) { return document.getElementById(id); };
  var beXem = "";
  try { beXem = new URLSearchParams(location.search).get("be") || ""; } catch (e) { /* trình duyệt cũ */ }

  function thongBao(chu, thuLai) {
    var o = $("hsTrang");
    o.classList.remove("hoSo");
    o.innerHTML = '<div class="hsThongBao">' + thoat(chu) + (thuLai ? '<br><button type="button" id="hsThuLai">Thử lại</button>' : "") +
      '<br><a href="../index.html">Về Trang chủ</a></div>';
    if (thuLai) $("hsThuLai").addEventListener("click", tai);
  }

  function tai() {
    if (!tk) return;
    var cuaMinh = !beXem || beXem === tk.tenDangNhap;
    if (cuaMinh && tk.vaiTro === "phu_huynh") { thongBao("Bố mẹ bấm vào tên con ở Trang chủ để xem hồ sơ của con."); return; }
    var lanNay = ++luot;
    thongBao("Đang mở hồ sơ...");
    kcGoiRpc("kc_ho_so_xem", { p_nguoi: tk.tenDangNhap, p_ma_phien: tk.maPhien || "", p_be: cuaMinh ? null : beXem }).then(function (kq) {
      if (lanNay !== luot || !tk) return;
      if (!kq || !kq.thanhCong) {
        if (kq && kq.ma === "dang_nhap") thongBao("Phiên đăng nhập đã hết, đăng nhập lại nhé.");
        else if (kq && kq.ma === "quyen") thongBao("Không xem được hồ sơ này.");
        else thongBao("Chưa mở được hồ sơ, thử lại nhé.", true);
        return;
      }
      var ten = (kq.nhanVat && kq.nhanVat.tenHien) || beXem;
      $("hsTieuDe").textContent = kq.nguoiXem === "be" ? "🙂 Hồ sơ của con" : "🙂 Hồ sơ của " + ten;
      document.title = (kq.nguoiXem === "be" ? "Hồ sơ của con" : "Hồ sơ của " + ten) + " - Kids Challenge";
      ve($("hsTrang"), kq);
    });
  }

  document.addEventListener("kcSanSang", function (su) {
    tk = su.detail.daDangNhap ? su.detail.taiKhoan : null;
    if (tk) tai();
  });
  document.addEventListener("kcMatPhien", function () { tk = null; luot++; });
})();
