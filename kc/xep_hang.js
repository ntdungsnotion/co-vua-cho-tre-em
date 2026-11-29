// ================================================================
// FILE: kc/xep_hang.js
// CHỨC NĂNG: Trang 🏆 Bảng xếp hạng (xephang_NC.html): chọn 1 trong 4 bảng, gọi RPC kc_xh_bang, vẽ bảng + dòng khen /
//   "còn bao nhiêu nữa". Bấm tên cột thì hỏi lại máy chủ để xếp theo cột đó (10 bạn đầu thay đổi theo cột).
//   Ô "..." = cột chưa có cách xếp hạng; "—" = bạn chưa chơi / chưa học. Cột "..." dồn về cuối.
//   Trang KHÔNG tự lọc, tự đánh số hạng, và không biết trước có cột nào (Chi_Dan_Xep_Hang.md).
//   Địa chỉ: #ud-th (Ứng dụng thứ hạng), #ud-dh, #ht-th, #ht-dh.
// BƯỚC: KC_00D2-H1 · NGÀY: 29/11/2026
// SQL: repo riêng SQL/supabase_kc00d2_h1_xep_hang.sql
// PHỤ THUỘC: kc_config.js, kc_api.js (kcGoiRpc), kc_auth.js (kcAuthKhoiTao, sự kiện kcSanSang), chung/phien.js (kcMatPhien).
// ================================================================
(function () {
  var MA_LUONG = { ung_dung: "ud", hoc_tap: "ht" };
  var MA_LOAI = { danh_hieu: "dh", thu_hang: "th" };
  var tk = null, luong = "ung_dung", loai = "thu_hang", xep = {}, luot = 0, duLieu = null;

  var $ = function (id) { return document.getElementById(id); };
  function thoat(s) {
    return String(s === null || s === undefined ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function docDiaChi() {
    var m = /^#(ud|ht)-(dh|th)$/.exec(location.hash);
    if (!m) return;
    luong = m[1] === "ud" ? "ung_dung" : "hoc_tap";
    loai = m[2] === "dh" ? "danh_hieu" : "thu_hang";
  }
  function veNutChon() {
    [].forEach.call(document.querySelectorAll("#xhLuong button"), function (n) {
      n.setAttribute("aria-pressed", n.getAttribute("data-luong") === luong ? "true" : "false");
    });
    [].forEach.call(document.querySelectorAll("#xhLoai button"), function (n) {
      n.setAttribute("aria-pressed", n.getAttribute("data-loai") === loai ? "true" : "false");
    });
  }
  function thongBao(chu, thuLai) {
    $("xhToi").hidden = true;
    $("xhGhi").textContent = "";
    $("xhBang").innerHTML = '<div class="xhThongBao">' + thoat(chu) +
      (thuLai ? '<br><button type="button" id="xhThuLai">Thử lại</button>' : "") + "</div>";
    if (thuLai) $("xhThuLai").addEventListener("click", function () { tai(false); });
  }

  /** giuBang = chỉ đổi cột xếp: giữ bảng cũ trên màn trong lúc chờ (khỏi giật, khỏi mất chỗ đang vuốt) */
  function tai(giuBang) {
    if (!tk) return;
    var lanNay = ++luot, khoa = luong + "/" + loai;
    veNutChon();
    if (!giuBang) { duLieu = null; thongBao("Đang xem bảng..."); }
    kcGoiRpc("kc_xh_bang", { p_ten: tk.tenDangNhap, p_ma_phien: tk.maPhien || "", p_luong: luong, p_loai: loai,
      p_xep: xep[khoa] || null }).then(function (kq) {
      if (lanNay !== luot || !tk) return;
      if (!kq || !kq.thanhCong) {
        var hetPhien = !!(kq && kq.ma === "dang_nhap");
        thongBao(hetPhien ? "Phiên đăng nhập đã hết, con đăng nhập lại nhé." : "Chưa xem được bảng, con thử lại nhé.", !hetPhien);
        return;
      }
      duLieu = kq;
      ve();
    });
  }

  function avatar(av) {
    var s = av || "🙂";
    return '<span class="xhAv" aria-hidden="true">' +
      (/^https?:\/\//.test(s) ? '<img src="' + thoat(s) + '" alt="">' : thoat(s)) + "</span>";
  }

  function oDuLieu(c, o) {
    var mo = '<td data-cot="' + thoat(c.ma) + '"';
    if (!c.coNguon) return mo + ' class="xhChuaCo">...</td>';
    if (!o) return mo + ' class="xhChuaCo">—</td>';
    var trong;
    if (duLieu.loai === "danh_hieu") {
      var sao = "";
      for (var i = 0; i < (o.sao || 0) && i < 5; i++) sao += "⭐";
      trong = "<b>" + thoat(o.bieuTuong || "") + " " + thoat(o.chu) + "</b>" + (sao ? "<small>" + sao + "</small>" : "");
    } else {
      var huy = ["🥇 ", "🥈 ", "🥉 "][o.hang - 1] || "";
      trong = "<b>" + huy + thoat(o.hang) + "</b><small>" + thoat(o.chu) + "</small>";
    }
    return mo + ">" + trong + "</td>";
  }

  function cotXep(d) {
    for (var i = 0; i < d.cot.length; i++) if (d.cot[i].ma === d.xep) return d.cot[i];
    return null;
  }

  /** Dòng khen / còn thiếu gì: chỉ cho người được xếp (máy chủ trả toi) */
  function veToi(d) {
    var o = $("xhToi"), c = cotXep(d), t = d.toi;
    if (!t || !c) { o.hidden = true; return; }
    var hoc = d.luong === "hoc_tap";
    var ten = thoat((hoc ? "môn " : "") + c.ten);
    var tenDau = hoc ? "Môn " + thoat(c.ten) : thoat(c.ten);
    var chu;
    if (t.hang === 1) {
      chu = "<strong>Con đang đứng đầu " + ten + ".</strong> Giỏi quá, giữ vững nhé!";
    } else if (t.hang) {
      chu = "<strong>" + tenDau + ": con hạng " + thoat(t.hang) + ".</strong> " +
        (t.con ? "Còn " + thoat(Number(t.con).toLocaleString("vi-VN")) + " " + thoat(t.donVi) + " nữa là bằng bạn đứng trên!"
          : "Cố thêm chút nữa để lên hạng nhé!");
    } else {
      chu = "<strong>" + tenDau + ": con chưa có tên.</strong> " +
        (hoc ? "Học môn này để có tên trên bảng nhé!" : "Vào chơi để có tên trên bảng nhé!");
    }
    var link = c.lienKet ? '<a href="' + thoat(c.lienKet) + '">Vào chơi ' + thoat(c.ten) + " ›</a>" : "";
    o.innerHTML = "<p>" + thoat(c.bieuTuong) + " " + chu + "</p>" + link;
    o.hidden = false;
  }

  function ve() {
    var d = duLieu;
    if (!d.cot.length) {
      thongBao(d.luong === "hoc_tap" ? "Chưa có bạn nào học môn nào. Học một bài để mở bảng này nhé!" : "Bảng này đang được chuẩn bị.");
      return;
    }
    if (!d.hang.length) { thongBao("Chưa có bạn nào trên bảng. Con là người đầu tiên nhé!"); return; }
    var cuonCu = document.querySelector("#xhBang .xhCuon");
    var viTri = cuonCu ? cuonCu.scrollLeft : 0;
    // Cột đã có xếp hạng đứng trước, cột "..." dồn về cuối (giữ thứ tự trong mỗi nhóm)
    var cot = d.cot.filter(function (c) { return c.coNguon; }).concat(d.cot.filter(function (c) { return !c.coNguon; }));
    var dau = cot.map(function (c) {
      var ten = thoat(c.bieuTuong) + " " + thoat(c.ten);
      if (!c.coNguon) return '<th class="xhChuaCo" scope="col" data-cot="' + thoat(c.ma) + '">' + ten + "</th>";
      var dang = c.ma === d.xep;
      return '<th scope="col"' + (dang ? ' class="xhDangXep" aria-sort="descending"' : "") + ' data-cot="' + thoat(c.ma) + '">' +
        '<button type="button" data-xep="' + thoat(c.ma) + '">' + ten + (dang ? " ▼" : "") + "</button></th>";
    }).join("");
    var than = "";
    d.hang.forEach(function (h, i) {
      // Hàng của con nằm ngoài nhóm đứng đầu: ngăn bằng một dòng "⋮"
      if (!d.xemDu && h.toi && i >= d.soDungDau) {
        than += '<tr class="xhCachHang" aria-hidden="true"><td class="xhCotTen">⋮</td><td colspan="' + cot.length + '"></td></tr>';
      }
      than += "<tr" + (h.toi ? ' class="xhMinh"' : "") + '><td class="xhCotTen"><span class="xhTen">' + avatar(h.avatar) +
        '<span class="xhTenChu">' + thoat(h.ten) + "</span>" + (h.toi ? "<span>(con)</span>" : "") + "</span></td>" +
        cot.map(function (c) { return oDuLieu(c, h.o[c.ma]); }).join("") + "</tr>";
    });
    $("xhBang").innerHTML = '<div class="xhCuon"><table class="xhBangDl"><thead><tr><th class="xhCotTen" scope="col">Bạn</th>' +
      dau + "</tr></thead><tbody>" + than + "</tbody></table></div>";
    document.querySelector("#xhBang .xhCuon").scrollLeft = viTri;
    veToi(d);

    var ghi = [];
    if (!d.cot.some(function (c) { return c.coNguon; })) {
      ghi.push('Bảng này đang được chuẩn bị: ô "..." là chỗ chưa xếp hạng, sau này sẽ có.');
    } else {
      ghi.push("Bấm tên cột để xếp theo cột đó.");
      ghi.push('"—" là chưa ' + (d.luong === "hoc_tap" ? "học" : "chơi") + ".");
      if (d.cot.some(function (c) { return !c.coNguon; })) ghi.push('"..." là chỗ chưa xếp hạng, sau này sẽ có.');
    }
    if (d.xemDu) ghi.push("Quản trị thấy đủ " + d.hang.length + " bạn; bé chỉ thấy " + d.soDungDau + " bạn đứng đầu và hàng của mình.");
    else if (d.soBan > d.hang.length) ghi.push("Đang hiện " + d.soDungDau + " bạn đứng đầu" + (d.duocXep ? " và con." : "."));
    $("xhGhi").textContent = ghi.join(" ");
  }

  function doiBang(luongMoi, loaiMoi) {
    if (luongMoi === luong && loaiMoi === loai) return;
    luong = luongMoi; loai = loaiMoi;
    history.replaceState(null, "", "#" + MA_LUONG[luong] + "-" + MA_LOAI[loai]);
    tai(false);
  }

  document.addEventListener("DOMContentLoaded", function () {
    docDiaChi();
    veNutChon();
    $("xhLuong").addEventListener("click", function (su) {
      var n = su.target.closest("button[data-luong]");
      if (n) doiBang(n.getAttribute("data-luong"), loai);
    });
    $("xhLoai").addEventListener("click", function (su) {
      var n = su.target.closest("button[data-loai]");
      if (n) doiBang(luong, n.getAttribute("data-loai"));
    });
    $("xhBang").addEventListener("click", function (su) {
      var n = su.target.closest("button[data-xep]");
      if (!n || !duLieu || n.getAttribute("data-xep") === duLieu.xep) return;
      xep[luong + "/" + loai] = n.getAttribute("data-xep");
      tai(true);
    });
    window.addEventListener("hashchange", function () { docDiaChi(); tai(false); });
    document.addEventListener("kcSanSang", function (su) {
      tk = su.detail.daDangNhap ? su.detail.taiKhoan : null;
      if (tk) tai(false);
    });
    document.addEventListener("kcMatPhien", function () { tk = null; luot++; });
  });
})();
