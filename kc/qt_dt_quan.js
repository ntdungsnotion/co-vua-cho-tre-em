// ================================================================
// FILE: kc/qt_dt_quan.js
// CHỨC NĂNG: Quản trị › ⚔️ Đấu Trường › 🪖 QUÂN (TC_D12C1; đặc tả repo_rieng dau_truong_tri_thuc/dac_ta_quan.md mục 9):
//   người lớn sửa số cân bằng của quân không cần lập trình. Các thẻ:
//   🪖 Loại quân : bảng loại × chỉ số (máu, uy lực, thủ, tầm, tốc, nhịp, tầm nhìn, chỗ ở, khẩu phần, giá, giây sinh) sửa trong ô;
//                  dưới mỗi loại một dòng CHỈ SỐ THẬT theo tộc / cấp / thời kỳ đang chọn (tính bằng lõi dt/dt_quan.js).
//   ⚖️ Hệ số     : tộc, cấp, thời kỳ, khắc, sát thương, chỉ huy, đói, trang bị.
//   🏠 Nhà sinh  : 5 nhà (giá, giây xây, giới hạn theo thời kỳ, hàng chờ, tốc sinh), thầy hồi máu, cảm hoá.
//   📈 Nâng cấp & mẫu: giá / giây / sát hạch nâng cấp, trần quân, quân mẫu.
//   ▶ Xem thử    : 200 trận mô phỏng đội A vs đội B bằng BẢN ĐANG SỬA (kể cả chưa lưu), lõi dt/dt_quan_mo_phong.js.
//   Lưu = phần khác mặc định của cả file cau_hinh (kc_dt_admin_luu_thong_so 'cau_hinh'; giữ nguyên các ô 🎛️ Thông số đã sửa),
//   máy chủ dùng ngay qua kc_dt_tron (hàm SQL kc_dt_chi_so_linh khớp từng số với dt_quan.js). Lịch sử + hoàn tác: 🎛️ Thông số › 🕘.
//   Lưu xong báo sự kiện "kcDtCauHinhDaLuu" để 🎛️ Thông số đọc lại (và ngược lại).
// BƯỚC: TC_D12C1 - NGÀY: 01/12/2026
// PHỤ THUỘC: qt_dt_khung.js (QDT), dt/dt_cau_hinh.js (tron, khac), dt/dt_quan.js, dt/dt_quan_mo_phong.js, ../admin_NC.js
//   (adminGoiRpc, adminBaoTin), qt_dau_truong.css (.qdTrangThai, .qdThanhLuu...), qt_dt_quan.css;
//   SQL repo_rieng SQL/supabase_tc_d18a_thong_so.sql + SQL/supabase_tc_d12c1_chi_so_quan.sql.
// ================================================================

var QQ = {
  MAN: "dautruong-quan",
  THE: [{ ma: "loai", ten: "🪖 Loại quân" }, { ma: "heso", ten: "⚖️ Hệ số" }, { ma: "nha", ten: "🏠 Nhà sinh & thầy" },
    { ma: "nang", ten: "📈 Nâng cấp & mẫu" }, { ma: "phe", ten: "🎨 Màu phe" }, { ma: "thu", ten: "▶ Xem thử" }], // TC_D12C4e: 🎨 Màu phe
  COT: [["hp", "❤️ Máu"], ["uyLuc", "⚔️ Uy lực"], ["str", "Sức mạnh"], ["def", "🛡️ Thủ"], ["agi", "💨 Nhanh"], ["tam", "🎯 Tầm"],
    ["tamToiThieu", "Tầm tối thiểu"], ["tocDo", "👟 Tốc"], ["nhipDanh", "⏱ Nhịp"], ["tamNhin", "👁 Tầm nhìn"], ["choO", "🏠 Chỗ ở"],
    ["khauPhan", "🍖/phút"], ["giaySinh", "⏳ Giây sinh"]],
  TAI: [["luong_thuc", "🍖"], ["go", "🪵"], ["da", "🪨"], ["vang", "🟡"], ["sat", "⛓️"]],
  TOC: [["nhan", "Nhân tộc"], ["quy", "Quỷ tộc"], ["tien", "Tiên tộc"]],
  TK: [["do_da", "Đồ đá"], ["do_dong", "Đồ đồng"], ["do_sat", "Đồ sắt"], ["de_quoc", "Đế quốc"]],
  TEN_NHAN: { bo_binh: "Bộ", cung_binh: "Cung", ki_binh: "Kị", xe_pha_cua: "Xe phá cửa", xe_ban_da: "Xe bắn đá", cong_trinh: "Công trình",
    tuong_cong: "Tường / cổng", quai: "Quái", nong_dan: "Nông dân" },
  md: null, daLuu: null, ht: null, td: null, coMayChu: false, dangLuu: false, daTai: false,
  the: "loai", xem: { toc: "nhan", cap: 1, thoiKy: "do_da" }, thu: null
};

QDT.dangKyMuc({
  ma: "quan", ten: "Quân", bieuTuong: "🪖", tieuDe: "Quân: chỉ số, khắc, giá, nhà sinh",
  moTa: "Bộ binh, cung binh, kị binh, xe công thành, thầy hồi máu. Số ở đây là <strong>mặc định</strong> của file game; chỉ lưu ô bạn sửa. "
    + "Lưu xong máy chủ dùng ngay. Dòng <em>Chỉ số thật</em> dưới mỗi loại tính theo tộc / cấp / thời kỳ chọn ở trên. "
    + "▶ Xem thử chạy 200 trận mô phỏng bằng số đang sửa (chưa cần lưu). Lịch sử + hoàn tác: 🎛️ Thông số › 🕘 Lịch sử sửa.",
  dung: function (than) {
    than.innerHTML = '<div class="qdChips" id="qqChips" role="tablist" aria-label="Thẻ quân"></div>'
      + '<div class="qqChon" id="qqChon"></div>'
      + '<div class="qdTrangThai" id="qqTrangThai"></div>'
      + '<div id="qqNoiDung"><p class="adminDangTai">Đang tải...</p></div>'
      + '<div class="qdThanhLuu" id="qqThanhLuu"><strong id="qqSoChuaLuu">0 ô chưa lưu</strong>'
      + '<input type="text" id="qqGhiChu" maxlength="300" placeholder="Ghi chú lần sửa (không bắt buộc)">'
      + '<button class="adminNut adminNutPhu" id="qqBo" type="button">Bỏ</button>'
      + '<button class="adminNut" id="qqLuu" type="button">💾 Lưu</button></div>';
  },
  mo: function () { qqGanSuKien(); QQ.daTai = true; qqTai(); },
  soChuaLuu: function () { return qqSoChuaLuu(); }
});

function qqEl(id) { return document.getElementById(id); }
function qqChep(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
function qqLay(o, d) { for (var i = 0; i < d.length; i++) { if (o === null || o === undefined) return undefined; o = o[d[i]]; } return o; }
function qqDat(o, d, v) { for (var i = 0; i < d.length - 1; i++) { if (o[d[i]] === undefined || o[d[i]] === null) o[d[i]] = typeof d[i + 1] === "number" ? [] : {}; o = o[d[i]]; } o[d[d.length - 1]] = v; }
function qqSo(v) { return typeof v === "number" ? String(v).replace(".", ",") : "—"; }
function qqHtml(s) { return QDT.html(s); }

// ----------------------------------------------------------------
// TẢI
// ----------------------------------------------------------------
function qqTai() {
  qqBao("Đang tải số mặc định và phần đã sửa…", "");
  var nap = function (u) { return fetch(u, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(u + ": HTTP " + r.status); return r.json(); }); };
  return Promise.all([nap("dt/du_lieu/cau_hinh.json"), nap("dt/du_lieu/cau_hinh_tran_dau.json"), adminGoiRpc("kc_dt_admin_thong_so", {})]).then(function (kq) {
    var may = kq[2] || {};
    QQ.coMayChu = !!may.thanhCong;
    var sua = (QQ.coMayChu && may.sua) || {};
    QQ.md = kq[0];
    QQ.daLuu = KC_DT_CAU_HINH.tron(kq[0], sua.cau_hinh);
    QQ.ht = qqChep(QQ.daLuu);
    QQ.td = KC_DT_CAU_HINH.tron(kq[1], sua.cau_hinh_tran_dau);
    if (!QQ.md.quan) qqBao("❌ File cau_hinh.json chưa có khối 'quan' (trang cũ trong bộ nhớ đệm?). Tải lại trang.", "loi");
    else if (QQ.coMayChu) qqBao("", "");
    else qqBao("⚠️ Chưa đọc được máy chủ (" + (may.thongBao || "lỗi không rõ") + "). Trang đang hiện SỐ MẶC ĐỊNH, chưa lưu được.", "loi");
    qqVe();
  }).catch(function (e) { qqBao("❌ Không tải được số mặc định: " + e.message, "loi"); });
}

function qqBao(chu, kieu) {
  var o = qqEl("qqTrangThai");
  o.textContent = chu;
  o.className = "qdTrangThai" + (chu ? " hien" : "") + (kieu ? " " + kieu : "");
}

// Sổ lõi tính trên BẢN ĐANG SỬA
function qqLoi() { return KC_DT_QUAN.tao(KC_DT_QUAN.gom(QQ.ht, QQ.td)); }
function qqQ() { return QQ.ht.quan || {}; }

// ----------------------------------------------------------------
// Ô NHẬP SỐ: data-d = đường trong file cau_hinh (JSON)
// ----------------------------------------------------------------
function qqO(d, nhan, tuyChon) {
  tuyChon = tuyChon || {};
  var v = qqLay(QQ.ht, d), md = qqLay(QQ.md, d);
  var lop = "qqO" + (JSON.stringify(v) !== JSON.stringify(md) ? " daSua" : "") + (JSON.stringify(v) !== JSON.stringify(qqLay(QQ.daLuu, d)) ? " chuaLuu" : "");
  var gt = v === undefined || v === null ? "" : String(v);
  return '<label class="' + lop + '"' + (nhan ? "" : ' title="' + qqHtml(d.join(".")) + '"') + ">"
    + (nhan ? '<span class="qqNhan">' + qqHtml(nhan) + "</span>" : "")
    + '<input class="qqNhap" type="number" step="any" inputmode="decimal" data-d="' + qqHtml(JSON.stringify(d)) + '" value="' + qqHtml(gt) + '"'
    + ' aria-label="' + qqHtml(tuyChon.aria || nhan || d.join(".")) + '">'
    + (md !== undefined && JSON.stringify(v) !== JSON.stringify(md) ? '<small class="qqMd">mặc định ' + qqSo(md) + "</small>" : "")
    + "</label>";
}

// Ô mảng số (vd giới hạn theo thời kỳ [1, 1, 2, 2])
function qqOMang(d, nhan) {
  var v = qqLay(QQ.ht, d) || [], md = qqLay(QQ.md, d);
  var lop = "qqO" + (JSON.stringify(v) !== JSON.stringify(md) ? " daSua" : "") + (JSON.stringify(v) !== JSON.stringify(qqLay(QQ.daLuu, d)) ? " chuaLuu" : "");
  return '<label class="' + lop + '"><span class="qqNhan">' + qqHtml(nhan) + '</span><input class="qqNhap qqMang" type="text" inputmode="decimal" data-mang="1" data-d="'
    + qqHtml(JSON.stringify(d)) + '" value="' + qqHtml(v.join(" ; ")) + '" aria-label="' + qqHtml(nhan) + '">'
    + (JSON.stringify(v) !== JSON.stringify(md) && md ? '<small class="qqMd">mặc định ' + qqHtml(md.join(" ; ")) + "</small>" : "") + "</label>";
}

// ----------------------------------------------------------------
// VẼ
// ----------------------------------------------------------------
function qqVe() {
  qqEl("qqChips").innerHTML = QQ.THE.map(function (t) {
    return '<button type="button" class="qdChip' + (t.ma === QQ.the ? " dangChon" : "") + '" data-the="' + t.ma + '" role="tab" aria-selected="' + (t.ma === QQ.the) + '">' + qqHtml(t.ten) + "</button>";
  }).join("");
  var sel = function (id, ds, gt) { return '<select id="' + id + '">' + ds.map(function (x) { return '<option value="' + x[0] + '"' + (String(x[0]) === String(gt) ? " selected" : "") + ">" + qqHtml(x[1]) + "</option>"; }).join("") + "</select>"; };
  qqEl("qqChon").innerHTML = QQ.the === "loai" ? '<span>Chỉ số thật theo:</span>' + sel("qqXemToc", QQ.TOC, QQ.xem.toc)
    + sel("qqXemCap", [[1, "Cấp 1"], [2, "Cấp 2"], [3, "Cấp 3"]], QQ.xem.cap) + sel("qqXemTk", QQ.TK, QQ.xem.thoiKy) : "";
  if (!QQ.ht || !QQ.ht.quan) { qqEl("qqNoiDung").innerHTML = ""; qqCapNhatDem(); return; }
  var html = "";
  if (QQ.the === "loai") html = qqVeLoai();
  else if (QQ.the === "heso") html = qqVeHeSo();
  else if (QQ.the === "nha") html = qqVeNha();
  else if (QQ.the === "nang") html = qqVeNang();
  else if (QQ.the === "phe") html = qqVePhe(); // TC_D12C4e
  else html = qqVeThu();
  qqEl("qqNoiDung").innerHTML = html;
  qqCapNhatThat();
  qqCapNhatDem();
}

// Hàng của bảng loại quân: [nhãn, mã loại, biến thể, đường gốc]
function qqHang() {
  var L = qqQ().loai || {}, ds = [];
  Object.keys(L).forEach(function (l) {
    var B = L[l].bienThe;
    if (B) Object.keys(B).forEach(function (b) { ds.push({ ten: (L[l].bieuTuong || "") + " " + (B[b].ten || l + " " + b), loai: l, bt: b }); });
    else ds.push({ ten: (L[l].bieuTuong || "") + " " + (L[l].ten || l), loai: l, bt: null });
  });
  return ds;
}

// Đường của một ô cho hàng h: kị trinh sát lấy máu / uy lực từ nông dân (hệ số), kị chiến đấu có gốc riêng một số ô
function qqDuongO(h, k) {
  var goc = ["quan", "loai", h.loai];
  if (!h.bt) return { d: goc.concat([k]) };
  var B = qqLay(QQ.ht, goc.concat(["bienThe", h.bt])) || {};
  if (B.heSoMauNongDan !== undefined && (k === "hp" || k === "uyLuc"))
    return { d: goc.concat(["bienThe", h.bt, k === "hp" ? "heSoMauNongDan" : "heSoCongNongDan"]), heSo: true };
  if (h.bt === "chien_dau" && ["hp", "uyLuc", "str", "def", "agi", "tocDo", "tamNhin", "giaySinh"].indexOf(k) >= 0) return { d: goc.concat(["bienThe", h.bt, k]) };
  if (h.bt !== (qqLay(QQ.ht, goc.concat(["bienTheMacDinh"])) || "trinh_sat")) return { d: goc.concat([k]), chung: true };
  return { d: goc.concat([k]) };
}

function qqVeLoai() {
  var hang = qqHang();
  var th = "<th>Loại</th>" + QQ.COT.map(function (c) { return "<th>" + qqHtml(c[1]) + "</th>"; }).join("") + "<th>Giá</th>";
  var tr = hang.map(function (h) {
    var td = QQ.COT.map(function (c) {
      var o = qqDuongO(h, c[0]);
      if (o.chung) return '<td data-nhan="' + qqHtml(c[1]) + '"><span class="qqChung" title="Dùng chung với kị trinh sát">= kị TS</span></td>';
      return '<td data-nhan="' + qqHtml(c[1] + (o.heSo ? " (× nông dân)" : "")) + '"' + (o.heSo ? ' class="qqHeSoNd"' : "") + ">" + qqO(o.d, "", { aria: h.ten + " · " + c[1] }) + (o.heSo ? '<small class="qqNd">× nông dân</small>' : "") + "</td>";
    }).join("");
    var dGia = h.bt === "chien_dau" ? ["quan", "loai", h.loai, "bienThe", h.bt, "gia"] : ["quan", "loai", h.loai, "gia"];
    var gia = qqLay(QQ.ht, dGia) || {};
    var oGia = QQ.TAI.filter(function (t) { return gia[t[0]] !== undefined; }).map(function (t) { return qqO(dGia.concat([t[0]]), t[1], { aria: h.ten + " · giá " + t[1] }); }).join("");
    return '<tr><th class="qdTenHang" scope="row">' + qqHtml(h.ten) + "</th>" + td + '<td data-nhan="Giá" class="qqGia">' + oGia + "</td></tr>"
      + '<tr class="qqDongThat"><td colspan="' + (QQ.COT.length + 2) + '"><div class="qqThat" data-loai="' + h.loai + '" data-bt="' + (h.bt || "") + '"></div></td></tr>';
  }).join("");
  var nd = (QQ.td.nongDan && QQ.td.nongDan.chiSo && QQ.td.nongDan.chiSo.nhan) || {};
  return '<div class="qdThe qqTheRong"><h4>🪖 Chỉ số gốc (Đồ đá, cấp 1, Nhân tộc, chưa trang bị)</h4>'
    + '<p class="qqGhi">Kị trinh sát lấy máu / uy lực của <b>nông dân Nhân tộc</b> (máu ' + qqSo(nd.hp) + ", uy lực " + qqSo(nd.uyLuc)
    + ', sửa ở 🎛️ Thông số › ⚔️ Trận đấu) nhân hệ số. Công = uy lực × (1 + sức mạnh / 100). Tầm, tốc, tầm nhìn tính bằng ô.</p>'
    + '<div class="qdCuonBang"><table class="qdBang qqBangLoai"><thead><tr>' + th + "</tr></thead><tbody>" + tr + "</tbody></table></div></div>";
}

// Dòng chỉ số thật dưới mỗi loại
function qqCapNhatThat() {
  var o = document.querySelectorAll(".qqThat");
  if (!o.length) return;
  var Q;
  try { Q = qqLoi(); } catch (e) { o.forEach(function (x) { x.textContent = "⚠️ " + e.message; }); return; }
  o.forEach(function (x) {
    var l = x.getAttribute("data-loai"), bt = x.getAttribute("data-bt") || undefined;
    try {
      var c = Q.chiSoLinh(l, { bienThe: bt, toc: QQ.xem.toc, cap: +QQ.xem.cap, thoiKy: QQ.xem.thoiKy });
      var g = Q.giaLinh(l, QQ.xem.toc, bt), giay = Q.giaySinh(l, QQ.xem.toc, 1, bt);
      var gia = QQ.TAI.filter(function (t) { return g[t[0]] !== undefined; }).map(function (t) { return t[1] + g[t[0]]; }).join(" ");
      x.innerHTML = "<b>Chỉ số thật:</b> ❤️ " + c.hp + " · ⚔️ " + qqSo(c.cong) + " · 🛡️ " + c.def + " · 💨 " + c.agi + " · 🎯 " + qqSo(c.tam)
        + " · 👟 " + qqSo(c.tocDo) + " · 👁 " + qqSo(c.tamNhin) + " · " + qqHtml(gia) + " · ⏳ " + giay + " giây";
    } catch (e) { x.textContent = "⚠️ " + e.message; }
  });
}

function qqVeHeSo() {
  var Q = qqQ(), h = "";
  // Tộc
  var kTocDs = [["hp", "❤️ Máu"], ["uyLuc", "⚔️ Uy lực"], ["def", "🛡️ Thủ"], ["agi", "💨 Nhanh"], ["tocDo", "👟 Tốc"], ["gia", "💰 Giá + giây sinh"]];
  h += qqTheBang("🧬 Hệ số tộc", "Nhân mọi loại quân (trừ xe, thầy). Kị chiến đấu có hệ số máu / uy lực / thủ riêng (thẻ dưới).",
    QQ.TOC.map(function (t) { return { ten: t[1], o: kTocDs.map(function (k) { return [["quan", "toc", t[0], k[0]], k[1]]; }).concat([[["quan", "toc", t[0], "tamCong", "cung_binh"], "🎯 Cung + tầm"]]) }; }));
  var B = qqLay(QQ.ht, ["quan", "loai", "ki_binh", "bienThe", "chien_dau", "heSoToc"]);
  if (B) h += qqTheBang("🐎 Tộc riêng của kị chiến đấu", "Thay hệ số tộc chung cho máu, uy lực, thủ.",
    QQ.TOC.map(function (t) { return { ten: t[1], o: [["hp", "❤️"], ["uyLuc", "⚔️"], ["def", "🛡️"]].map(function (k) { return [["quan", "loai", "ki_binh", "bienThe", "chien_dau", "heSoToc", t[0], k[0]], k[1]]; }) }; }));
  h += qqTheBang("⭐ Hệ số cấp loại quân", "Cả loại lên cấp (nâng ở nhà sinh).",
    (Q.cap || []).map(function (_, i) { return { ten: "Cấp " + (i + 1), o: [["hp", "❤️"], ["uyLuc", "⚔️"], ["def", "🛡️"], ["agi", "💨"]].map(function (k) { return [["quan", "cap", i, k[0]], k[1]]; }) }; }));
  h += qqTheBang("🏛️ Hệ số thời kỳ", "Nhân máu, uy lực, thủ.", [{ ten: "Thời kỳ", o: QQ.TK.map(function (t) { return [["quan", "thoiKy", t[0]], t[1]]; }) }]);
  // Khắc
  var dsDanh = Object.keys(Q.khac || {}), dsNhan = [];
  dsDanh.forEach(function (a) { Object.keys(Q.khac[a]).forEach(function (b) { if (dsNhan.indexOf(b) < 0) dsNhan.push(b); }); });
  h += '<div class="qdThe qqTheRong"><h4>⚔️ Khắc (bên đánh ↓ · bên nhận →)</h4><p class="qqGhi">Nhân vào sát thương. Trên 1 = khắc, dưới 1 = bị khắc. Thủ lĩnh, tướng, thầy không có loại (1).</p>'
    + '<div class="qdCuonBang"><table class="qdBang qqBangKhac"><thead><tr><th>Đánh \\ Nhận</th>' + dsNhan.map(function (b) { return "<th>" + qqHtml(QQ.TEN_NHAN[b] || b) + "</th>"; }).join("") + "</tr></thead><tbody>"
    + dsDanh.map(function (a) {
      return '<tr><th class="qdTenHang" scope="row">' + qqHtml(QQ.TEN_NHAN[a] || a) + "</th>" + dsNhan.map(function (b) {
        return '<td data-nhan="' + qqHtml(QQ.TEN_NHAN[b] || b) + '" class="' + ((qqLay(QQ.ht, ["quan", "khac", a, b]) || 1) > 1 ? "qqKhac" : "") + '">' + qqO(["quan", "khac", a, b], "", { aria: (QQ.TEN_NHAN[a] || a) + " đánh " + (QQ.TEN_NHAN[b] || b) }) + "</td>";
      }).join("") + "</tr>";
    }).join("") + "</tbody></table></div></div>";
  h += qqTheO("💥 Sát thương", "Đơn vị nhận: max(tối thiểu, công × khắc − hệ số thủ × thủ). Công trình nhận: max(tối thiểu, công × khắc − thủ công trình); máu công trình vẫn = số câu × máu mỗi câu.",
    [[["quan", "satThuong", "heSoThu"], "Hệ số thủ (đơn vị)"], [["quan", "satThuong", "toiThieu"], "Sát thương tối thiểu"]]);
  h += qqTheO("🎖️ Chỉ huy · đói · trang bị", "Lính trong vòng chỉ huy của Thủ lĩnh / tướng được cộng uy lực + thủ. Hết lương thực: nhân hệ số đói.",
    [[["quan", "chiHuy", "banKinh"], "Bán kính (ô)"], [["quan", "chiHuy", "goc"], "Cộng gốc"], [["quan", "chiHuy", "moiCap"], "Thêm mỗi cấp tướng"],
      [["quan", "chiHuy", "toiDa"], "Tối đa"], [["quan", "doi", "heSoDoi"], "Hệ số đói"], [["quan", "trangBi", "moiBac"], "Mỗi bậc rèn (Xưởng rèn)"]]);
  return '<div class="qqLuoi">' + h + "</div>";
}

function qqTheBang(tieuDe, ghi, hang) {
  return '<div class="qdThe"><h4>' + qqHtml(tieuDe) + '</h4><p class="qqGhi">' + qqHtml(ghi) + "</p>"
    + hang.map(function (r) { return '<div class="qqHangO"><span class="qqTenHang">' + qqHtml(r.ten) + '</span><div class="qqCacO">' + r.o.map(function (o) { return qqO(o[0], o[1]); }).join("") + "</div></div>"; }).join("") + "</div>";
}
function qqTheO(tieuDe, ghi, ds) {
  return '<div class="qdThe"><h4>' + qqHtml(tieuDe) + '</h4><p class="qqGhi">' + qqHtml(ghi) + '</p><div class="qqCacO">' + ds.map(function (o) { return qqO(o[0], o[1]); }).join("") + "</div></div>";
}

function qqVeNha() {
  var Q = qqQ(), h = "";
  var dsNha = [];
  Object.keys(Q.loai || {}).forEach(function (l) { var n = Q.loai[l].nha; if (n && dsNha.indexOf(n) < 0 && QQ.ht.congTrinh && QQ.ht.congTrinh[n]) dsNha.push(n); });
  dsNha.forEach(function (n) {
    var N = QQ.ht.congTrinh[n], gia = N.gia || {};
    h += '<div class="qdThe"><h4>' + qqHtml(N.ten || n) + ' <span class="qdTep">' + qqHtml(n) + "</span></h4>"
      + '<p class="qqGhi">Sinh: ' + qqHtml((N.sinh || []).map(function (l) { return (Q.loai[l] && Q.loai[l].ten) || l; }).join(", ")) + ". Mở từ " + qqHtml((QQ.TK.find(function (t) { return t[0] === N.moTu; }) || [0, N.moTu])[1]) + ". Bé chưa xây được (bước TC_D12C3).</p>"
      + '<div class="qqCacO">' + QQ.TAI.filter(function (t) { return gia[t[0]] !== undefined; }).map(function (t) { return qqO(["congTrinh", n, "gia", t[0]], "Giá " + t[1]); }).join("")
      + qqO(["congTrinh", n, "giayXay"], "⏳ Giây xây") + qqOMang(["congTrinh", n, "gioiHan"], "Số nhà tối đa (Đá ; Đồng ; Sắt ; Đế quốc)")
      + qqOMang(["congTrinh", n, "hang"], "Hàng chờ theo cấp nhà") + qqOMang(["congTrinh", n, "tocSinh"], "Hệ số giây sinh theo cấp nhà")
      + qqO(["congTrinh", n, "danh", "soCau"], "Số câu chặn (N)") + qqO(["congTrinh", n, "danh", "mauMoiCau"], "Máu mỗi câu (M)") + "</div></div>";
  });
  h += qqTheO("⚕️ Thầy hồi máu", "Sinh ở Trạm Xá. Hồi máu khi đi sát mục tiêu (làm ở TC_D12C6). Không chữa Thủ lĩnh.",
    [[["quan", "loai", "thay_hoi_mau", "hoiMoiGiay"], "Hồi máu / giây"], [["quan", "loai", "thay_hoi_mau", "tamHoi"], "Tầm hồi (ô)"],
      [["quan", "loai", "thay_hoi_mau", "vinhQuang"], "Điểm Vinh quang"]]);
  h += qqTheO("🙏 Cảm hoá (Thách đấu, Thử thách)", "Giây cần = giây gốc × (điểm Vinh quang của mục tiêu) ^ mũ. Thung Lũng không cảm hoá. Luật làm ở TC_D12C6.",
    [[["camHoa", "giayGoc"], "Giây gốc"], [["camHoa", "mu"], "Mũ"], [["camHoa", "tam"], "Tầm đọc (ô)"], [["camHoa", "tutMoiGiay"], "Thanh tụt mỗi giây"]]);
  return '<div class="qqLuoi">' + h + "</div>";
}

function qqVeNang() {
  var Q = qqQ(), h = "";
  ["2", "3"].forEach(function (c) {
    var N = (Q.nangCap || {})[c]; if (!N) return;
    h += qqTheO("📈 Nâng lên cấp " + c, "Cả loại quân lên cấp; trượt sát hạch không mất tài nguyên (làm ở TC_D12C7).",
      QQ.TAI.filter(function (t) { return (N.gia || {})[t[0]] !== undefined; }).map(function (t) { return [["quan", "nangCap", c, "gia", t[0]], "Giá " + t[1]]; })
        .concat([[["quan", "nangCap", c, "giay"], "⏳ Giây nghiên cứu"], [["quan", "nangCap", c, "satHach", "soCau"], "Số câu sát hạch"],
          [["quan", "nangCap", c, "satHach", "canDung"], "Cần đúng"], [["quan", "nangCap", c, "satHach", "canKho"], "Cần câu Khó"]]));
  });
  h += qqTheO("🪖 Trần quân + học nhanh", "Trần chỗ cho quân ở Thung Lũng (không phải dân số).",
    [[["quan", "nangCap", "choLaiGiay"], "Trượt sát hạch: chờ (giây)"], [["quan", "toiDa"], "Trần chỗ cho quân"], [["quan", "duoiToiDa"], "Đuổi tối đa (ô)"],
      [["quan", "hocNhanh", "tiLe"], "Học nhanh: tỉ lệ"], [["quan", "hocNhanh", "toiDa"], "Học nhanh: tối đa"]]);
  // TC_D12C4b: lính đánh quái ở Thung Lũng (lõi dt/dt_quan_danh_quai.js)
  h += qqTheO("⚔️ Lính đánh quái (Thung Lũng)", "Phòng vệ: lính tự đánh quái hung tới gần; lệnh Đánh / Tiến đánh. Đuổi tối đa ở thẻ trên.",
    [[["quan", "danhQuai", "xacSuatTrung"], "Lính trúng mỗi đòn (0-1)"], [["quan", "danhQuai", "quaiXacSuatTrung"], "Quái trúng mỗi đòn (0-1)"],
      [["quan", "danhQuai", "quaiNhipGiay"], "Quái: giây một đòn"], [["quan", "danhQuai", "quaiTam"], "Quái: tầm đánh (ô)"],
      [["quan", "danhQuai", "quaiDuoiO"], "Quái đuổi cung tối đa (ô)"], [["quan", "danhQuai", "banKinhQuai"], "Bán kính quái (ô)"],
      [["quan", "danhQuai", "treCanChienGiay"], "Cận chiến: giây tới lúc trúng"], [["quan", "danhQuai", "nhaTenGiay"], "Cung: giây tới lúc nhả tên"],
      [["quan", "danhQuai", "tenOMoiGiay"], "Tên bay (ô / giây)"], [["quan", "danhQuai", "tenVong"], "Tên: độ cao vòng cung"],
      [["quan", "danhQuai", "quetGiay"], "Phòng vệ: giây một lần tìm quái"], [["quan", "danhQuai", "moGiay"], "Hết máu: giây mờ dần"],
      // TC_D12C4c: lính không có phép giúp thì yếu (mặc định: đội 3 bộ + 2 cung ≈ quái Lv 2)
      [["quan", "danhQuai", "heSoCong"], "Công lính × (khi đánh quái)"], [["quan", "danhQuai", "heSoQuai"], "Quái đánh lính ×"],
      [["quan", "danhQuai", "heSoMau"], "Máu quái khi đánh lính ×"]]);
  // TC_D12C4c: phép giúp quân (bé trả lời câu khi lính đang đánh -> Thủ lĩnh / hư ảnh tung phép). Số từng phép: 🛡️ Tướng › ✨ Kỹ năng › 🪄
  h += qqTheO("🪄 Phép giúp quân (Thung Lũng)", "Lính đang đánh quái có nút ❓; đúng thì Thủ lĩnh (đứng gần) hoặc hư ảnh tung một phép trong bộ kỹ năng gán của tướng.",
    [[["quan", "hoTro", "hanGiay"], "Giây trả lời một câu"], [["quan", "hoTro", "hoiChieuGiay"], "Chờ sau mỗi câu (giây)"],
      [["quan", "hoTro", "banKinhHienDien"], "Thủ lĩnh tự tung khi cách ≤ (ô)"], [["quan", "hoTro", "xacSuatChinh"], "Phép chính ra (0-1)"],
      [["quan", "hoTro", "huAnhGiay"], "Hư ảnh hiện (giây)"], [["quan", "hoTro", "heSoHuAnh"], "Hệ số phép Hư ảnh (0-1)"]]);
  // TC_D12C4d1: quân đánh quân (lõi dt/dt_quan_danh_quan.js = SQL kc_dt_tq_tinh; máy chủ đọc cùng số)
  h += qqTheO("🤺 Quân đánh quân (Thung Lũng)", "Lính đánh lính / người của bé khác ngoài vòng bảo hộ. Bé vắng mặt (Thung Lũng › lang.vangMat.sauGiay) thì quân đánh với số 'Bé vắng'. Chọn số vắng bằng mô phỏng repo_rieng kiem_thu/quan_danh_quan_node.js --quet (ngang đội có bé đúng ~70 %).",
    [[["quan", "danhQuan", "xacSuatTrung"], "Bé đang chơi: trúng mỗi đòn (0-1)"], [["quan", "danhQuan", "vangMat", "xacSuatTrung"], "Bé vắng: trúng mỗi đòn (0-1)"],
      [["quan", "danhQuan", "toiDaGiay"], "Trận dài tối đa (giây, quá thì hoà)"], [["quan", "danhQuan", "nhipMs"], "Bước tính trận (ms)"],
      [["quan", "danhQuan", "nguoi", "thu_linh", "nhipGiay"], "Thủ lĩnh: giây một đòn"], [["quan", "danhQuan", "nguoi", "nong_dan", "nhipGiay"], "Nông dân: giây một đòn"],
      [["quan", "danhQuan", "keoO"], "Đồng đội gần (ô) tự vào chống trả"], [["quan", "danhQuan", "cachO"], "Lính tấn công: tầm nhìn + (ô)"],
      [["quan", "danhQuan", "gacO"], "Gác: đánh người tới gần (ô)"], [["quan", "danhQuan", "hanPhepGiay"], "Câu đúng dùng tung phép trong (giây)"],
      [["quan", "danhQuan", "phepToiDa", "heSoCong"], "Phép: tăng công tối đa ×"], [["quan", "danhQuan", "phepToiDa", "heSoThu"], "Phép: tăng thủ tối thiểu ×"],
      [["quan", "danhQuan", "phepToiDa", "giay"], "Phép: tối đa (giây)"], [["quan", "danhQuan", "phepToiDa", "tiLe"], "Phép: hồi / đòn tối đa (tỉ lệ)"],
      [["quan", "danhQuan", "xemGiay"], "Trang hỏi trận mỗi (giây)"]]);
  // TC_D12C4d2: lính đánh công trình (cùng trận với quân đánh quân; máu công trình = số câu × máu mỗi câu ở thẻ công trình)
  h += qqTheO("🧱 Lính đánh công trình (Thung Lũng)", "Lính đánh nhà / trụ / rào của bé khác ngoài vòng bảo hộ. Mỗi đòn trúng: công lính × khắc 'công trình' − thủ công trình. Bé tấn công trả lời câu phòng thủ của công trình, đúng thì có phép. Bảng cân bằng: repo_rieng kiem_thu/quan_danh_ct_node.js.",
    [[["quan", "danhCt", "cachO"], "Lính tấn công: tầm nhìn + (ô, tới mép)"], [["quan", "danhCt", "truNhipGiay"], "Trụ của chủ: giây một phát"],
      [["quan", "danhCt", "keoTru"], "Trụ gần tự bắn trả (1 = có, 0 = không)"],
      [["quan", "danhCt", "xacSuatTrung"], "Lính đánh công trình: trúng (0-1, 1 = không trượt)"], [["quan", "danhCt", "heSoCong"], "Lính đánh công trình: công × (thêm, ngoài bảng khắc)"],
      [["quan", "danhCt", "phepHuAnh"], "Trả lời đúng: hư ảnh đánh × đòn Thủ lĩnh"], [["quan", "danhCt", "phepThuLinh"], "Trả lời đúng: Thủ lĩnh có mặt đánh × đòn Thủ lĩnh"],
      [["tru", "heSoPhaCt"], "Thủ lĩnh / nông dân đánh công trình: công ×"]]);
  Object.keys(Q.mau || {}).forEach(function (m) {
    var M = Q.mau[m];
    h += qqTheO("👥 Quân mẫu: " + (M.ten || m), "Dùng cho máy tự chơi, ▶ Xem thử, mô phỏng. Chỉ ghi số + cấp; chỉ số luôn tính bằng lõi.",
      [[["quan", "mau", m, "cap"], "Cấp"]].concat((M.doi || []).map(function (d, i) {
        var L = Q.loai[d.loai] || {}, bt = d.bienThe && L.bienThe && L.bienThe[d.bienThe];
        return [["quan", "mau", m, "doi", i, "so"], "Số " + ((bt && bt.ten) || L.ten || d.loai)];
      })));
  });
  return '<div class="qqLuoi">' + h + "</div>";
}

// ----------------------------------------------------------------
// ▶ XEM THỬ: 200 trận mô phỏng bằng bản đang sửa
// ----------------------------------------------------------------
function qqDsDoi() {
  var Q = qqQ(), ds = [];
  Object.keys(Q.mau || {}).forEach(function (m) { ds.push(["mau:" + m, "👥 " + (Q.mau[m].ten || m) + " (mẫu)"]); });
  qqHang().forEach(function (h) { if ((qqLay(QQ.ht, ["quan", "loai", h.loai, "uyLuc"]) || 0) > 0 || h.loai === "ki_binh") ds.push(["don:" + h.loai + (h.bt ? ":" + h.bt : ""), "Chỉ " + h.ten.trim() + " (theo ngân sách)"]); });
  return ds;
}
function qqVeThu() {
  var t = QQ.thu || (QQ.thu = { a: "don:bo_binh", b: "don:cung_binh", tocA: "nhan", tocB: "nhan", capA: 1, capB: 1, ns: 600, kq: null });
  var ds = qqDsDoi();
  var sel = function (id, list, gt) { return '<select id="' + id + '">' + list.map(function (x) { return '<option value="' + qqHtml(x[0]) + '"' + (String(x[0]) === String(gt) ? " selected" : "") + ">" + qqHtml(x[1]) + "</option>"; }).join("") + "</select>"; };
  var ben = function (k, ten) {
    return '<fieldset class="qqBen"><legend>' + ten + "</legend>" + sel("qqThu" + k, ds, t[k.toLowerCase()]) + sel("qqThuToc" + k, QQ.TOC, t["toc" + k])
      + sel("qqThuCap" + k, [[1, "Cấp 1"], [2, "Cấp 2"], [3, "Cấp 3"]], t["cap" + k]) + "</fieldset>";
  };
  return '<div class="qdThe qqTheRong qqThu"><h4>▶ Xem thử 200 trận</h4><p class="qqGhi">Mô phỏng đơn giản (bãi phẳng, mỗi lính tự nhắm địch gần nhất, không câu hỏi / phép) bằng <b>số đang sửa</b>. '
    + "Đội “theo ngân sách”: số lính tối đa mua được bằng ngân sách (tổng mọi tài nguyên). Quân mẫu dùng cấp riêng của mẫu.</p>"
    + '<div class="qqHaiBen">' + ben("A", "Đội A") + '<span class="qqVs">VS</span>' + ben("B", "Đội B") + "</div>"
    + '<div class="qqChayThu"><label>Ngân sách mỗi đội <input id="qqThuNs" type="number" min="50" step="50" value="' + t.ns + '"></label>'
    + '<button class="adminNut" id="qqThuChay" type="button">▶ Chạy 200 trận</button></div>'
    + '<div id="qqThuKq" class="qqThuKq">' + (t.kq ? qqKqHtml(t.kq) : "") + "</div></div>";
}
function qqTaoDoi(ma, toc, cap, ns, Q) {
  var M = KC_DT_QUAN_MO_PHONG, p = ma.split(":");
  if (p[0] === "mau") return M.tuMau(Q, p[1], toc);
  return M.theoNganSach(Q, p.slice(1).join(":"), ns, { toc: toc, cap: +cap });
}
function qqChayThu() {
  var t = QQ.thu, Q;
  try { Q = qqLoi(); } catch (e) { adminBaoTin("❌ " + e.message, false); return; }
  var A = qqTaoDoi(t.a, t.tocA, t.capA, t.ns, Q), B = qqTaoDoi(t.b, t.tocB, t.capB, t.ns, Q);
  var kq = KC_DT_QUAN_MO_PHONG.nhieuTran(Q, A, B, 200, { hat: 1 });
  var ten = function (D) { return D.ds.map(function (d) { var L = Q.ch.quan.loai[d.loai] || {}; var bt = d.bienThe && L.bienThe && L.bienThe[d.bienThe]; return d.so + " " + ((bt && bt.ten) || L.ten || d.loai); }).join(" + "); };
  kq.tenA = ten(A); kq.tenB = ten(B);
  t.kq = kq;
  qqEl("qqThuKq").innerHTML = qqKqHtml(kq);
}
function qqKqHtml(k) {
  var pt = function (x) { return Math.round(x * 100) + " %"; };
  return '<div class="qqThanhKq" role="img" aria-label="A thắng ' + pt(k.A) + ", B thắng " + pt(k.B) + ", hoà " + pt(k.hoa) + '">'
    + '<span class="qqA" style="flex:' + k.A + '"></span><span class="qqHoa" style="flex:' + k.hoa + '"></span><span class="qqB" style="flex:' + k.B + '"></span></div>'
    + '<div class="qqSoKq"><div><b>Đội A thắng ' + pt(k.A) + "</b><small>" + qqHtml(k.tenA) + " · giá " + k.giaA + " · mất " + pt(k.matA) + "</small></div>"
    + "<div><b>Hoà " + pt(k.hoa) + "</b><small>trận TB " + k.giayTb.toFixed(1).replace(".", ",") + " giây</small></div>"
    + '<div><b>Đội B thắng ' + pt(k.B) + "</b><small>" + qqHtml(k.tenB) + " · giá " + k.giaB + " · mất " + pt(k.matB) + "</small></div></div>";
}

// ----------------------------------------------------------------
// SỬA, ĐẾM, LƯU
// ----------------------------------------------------------------
function qqCacDuongKhac(a, b, d, kq) {
  d = d || []; kq = kq || [];
  var laObj = function (v) { return v !== null && typeof v === "object" && !Array.isArray(v); };
  if (laObj(a) && laObj(b)) {
    var ks = {}; Object.keys(a).concat(Object.keys(b)).forEach(function (k) { ks[k] = 1; });
    Object.keys(ks).forEach(function (k) { qqCacDuongKhac(a[k], b[k], d.concat([k]), kq); });
  } else if (JSON.stringify(a) !== JSON.stringify(b)) kq.push(d);
  return kq;
}
function qqSoChuaLuu() { return QQ.ht && QQ.daLuu ? qqCacDuongKhac(QQ.daLuu, QQ.ht).length : 0; }
function qqCapNhatDem() {
  var n = qqSoChuaLuu();
  qqEl("qqSoChuaLuu").textContent = n + " ô chưa lưu";
  qqEl("qqThanhLuu").classList.toggle("hien", n > 0);
  qqEl("qqLuu").disabled = QQ.dangLuu || !QQ.coMayChu;
}

// ----------------------------------------------------------------
// TC_D12C4e: 🎨 MÀU PHE: bảng màu (áo lính / nông dân, mái nhà mỗi bé), màu riêng khi hai bé trùng, độ nhuộm mái; thử tên
// ----------------------------------------------------------------
function qqPhe() { if (!QQ.ht.phe) QQ.ht.phe = {}; return QQ.ht.phe; } // khối phe ở gốc file cau_hinh (không trong quan)
function qqRiengChu(r) { return Object.keys(r || {}).map(function (k) { return k + " = " + r[k]; }).join("\n"); }
function qqVePhe() {
  var p = qqPhe(), md = QQ.md.phe || {}, dl = (QQ.daLuu && QQ.daLuu.phe) || {}, MP = window.KC_DT_MAU_PHE;
  var bang = MP ? MP.bang(QQ.ht) : (p.bangMau || []);
  var bangDl = MP ? MP.bang(QQ.daLuu) : (dl.bangMau || []);
  var lopO = function (a, b, c) {
    return "qqO" + (JSON.stringify(a) !== JSON.stringify(b) ? " daSua" : "")
      + (JSON.stringify(a) !== JSON.stringify(c) ? " chuaLuu" : "");
  };
  var html = '<div class="qdThe qqTheRong"><h4>🎨 Màu phe của mỗi bé</h4>'
    + '<p class="qqGhi">Lính, nông dân (áo) và nhà (mái, vải lều, cờ) của mỗi bé tô một màu. Bé tự chọn màu trong ⚙️ Cài đặt (màu đã có người chọn thì người khác không chọn lại được). '
    + 'Bé chưa chọn thì máy tự gán theo tên đăng nhập, tránh màu đã có người giữ. Thủ lĩnh giữ áo bé chọn.</p>'
    + '<div class="qqCacO">' + bang.map(function (m, i) {
      return '<label class="' + lopO(m, (md.bangMau || [])[i], bangDl[i]) + '"><span class="qqNhan">Màu ' + (i + 1) + '</span>'
        + '<input type="color" class="qqPhe" data-kieu="mau" data-i="' + i + '" value="' + qqHtml(m) + '" aria-label="Màu phe số ' + (i + 1) + '"></label>';
    }).join("") + "</div>"
    + '<div class="qqPheNut"><button type="button" class="adminNut phu" id="qqPheThem"' + (bang.length >= 24 ? " disabled" : "") + '>➕ Thêm màu</button>'
    + '<button type="button" class="adminNut phu" id="qqPheBot"' + (bang.length <= 8 ? " disabled" : "") + '>✖ Bớt màu cuối</button>'
    + '<span class="qqGhi" style="margin:0">' + bang.length + '/24 màu</span></div>'
    + '<div class="qqCacO">' + qqO(["phe", "doMai"], "Độ nhuộm mái (0-1)") + "</div>"
    + '<label class="' + lopO(p.rieng || {}, md.rieng || {}, dl.rieng || {}) + '" style="margin-top:8px"><span class="qqNhan">Màu riêng (mỗi dòng: tên đăng nhập = số màu 1-' + bang.length + ')</span>'
    + '<textarea class="qqPhe" data-kieu="rieng" rows="3" style="width:100%;max-width:28em" aria-label="Màu riêng từng bé">' + qqHtml(qqRiengChu(p.rieng)) + "</textarea></label>"
    + '<div class="qqCacO"><label class="qqO"><span class="qqNhan">Thử tên</span><input type="text" class="qqPhe" data-kieu="thu" id="qqPheThu" placeholder="vd minh" aria-label="Thử tên đăng nhập"></label>'
    + '<span id="qqPheKq" class="qqGhi"></span></div></div>';
  return html;
}
function qqSuaPhe(o) {
  var p = qqPhe(), md = QQ.md.phe || {}, dl = (QQ.daLuu && QQ.daLuu.phe) || {}, MP = window.KC_DT_MAU_PHE, k = o.getAttribute("data-kieu");
  var bangLen = (MP ? MP.bang(QQ.ht) : (p.bangMau || [])).length;
  var nhan = o.closest(".qqO");
  if (k === "mau") {
    var i = +o.getAttribute("data-i");
    var b = (MP ? MP.bang(QQ.ht) : (p.bangMau || [])).slice(); b[i] = o.value; p.bangMau = b;
    var bDl = MP ? MP.bang(QQ.daLuu) : (dl.bangMau || []);
    if (nhan) {
      nhan.classList.toggle("daSua", o.value !== (md.bangMau || [])[i]);
      nhan.classList.toggle("chuaLuu", o.value !== bDl[i]);
    }
  } else if (k === "rieng") {
    var r = {}, loi = false;
    o.value.split(/\n/).forEach(function (dong) {
      if (!dong.trim()) return;
      var m = dong.split("="); var ten = (m[0] || "").trim().toLowerCase(), so = Math.floor(Number((m[1] || "").trim()));
      if (!ten || !(so >= 1 && so <= bangLen)) { loi = true; return; } r[ten] = so;
    });
    if (nhan) {
      nhan.classList.toggle("loi", loi);
      nhan.classList.toggle("daSua", JSON.stringify(r) !== JSON.stringify(md.rieng || {}));
      nhan.classList.toggle("chuaLuu", JSON.stringify(r) !== JSON.stringify(dl.rieng || {}));
    }
    p.rieng = r;
  }
  var t = qqEl("qqPheThu"), kq = qqEl("qqPheKq");
  if (t && kq && MP) {
    var ten = t.value.trim();
    kq.innerHTML = ten ? 'Màu của <strong>' + qqHtml(ten) + '</strong>: số ' + (MP.so(QQ.ht, ten) + 1)
      + ' <span style="display:inline-block;width:1.2em;height:1.2em;vertical-align:middle;border-radius:4px;background:' + qqHtml(MP.mau(QQ.ht, ten)) + '"></span>' : "";
  }
  qqCapNhatDem();
}

function qqGanSuKien() {
  var noi = qqEl("qqNoiDung");
  qqEl("qqChips").addEventListener("click", function (su) {
    var n = su.target.closest("[data-the]"); if (!n) return;
    QQ.the = n.getAttribute("data-the"); qqVe();
  });
  qqEl("qqChon").addEventListener("change", function (su) {
    if (su.target.id === "qqXemToc") QQ.xem.toc = su.target.value;
    if (su.target.id === "qqXemCap") QQ.xem.cap = +su.target.value;
    if (su.target.id === "qqXemTk") QQ.xem.thoiKy = su.target.value;
    qqCapNhatThat();
  });
  noi.addEventListener("input", function (su) {
    if (su.target.matches(".qqPhe")) { qqSuaPhe(su.target); return; } // TC_D12C4e
    var o = su.target; if (!o.matches(".qqNhap")) return;
    var d = JSON.parse(o.getAttribute("data-d")), v;
    if (o.getAttribute("data-mang")) {
      v = o.value.split(/[;\s]+/).filter(Boolean).map(function (x) { return Number(x.replace(",", ".")); });
      if (v.some(function (x) { return !isFinite(x); })) { o.closest(".qqO").classList.add("loi"); return; }
    } else {
      if (o.value.trim() === "") { o.closest(".qqO").classList.add("loi"); return; }
      v = Number(o.value.replace(",", "."));
      if (!isFinite(v)) { o.closest(".qqO").classList.add("loi"); return; }
    }
    qqDat(QQ.ht, d, v);
    var nhan = o.closest(".qqO");
    nhan.classList.remove("loi");
    nhan.classList.toggle("daSua", JSON.stringify(v) !== JSON.stringify(qqLay(QQ.md, d)));
    nhan.classList.toggle("chuaLuu", JSON.stringify(v) !== JSON.stringify(qqLay(QQ.daLuu, d)));
    qqCapNhatThat(); qqCapNhatDem();
  });
  noi.addEventListener("change", function (su) {
    var t = QQ.thu, id = su.target.id; if (!t) return;
    if (id === "qqThuA") t.a = su.target.value; if (id === "qqThuB") t.b = su.target.value;
    if (id === "qqThuTocA") t.tocA = su.target.value; if (id === "qqThuTocB") t.tocB = su.target.value;
    if (id === "qqThuCapA") t.capA = +su.target.value; if (id === "qqThuCapB") t.capB = +su.target.value;
    if (id === "qqThuNs") t.ns = Math.max(50, +su.target.value || 600);
  });
  noi.addEventListener("click", function (su) {
    if (su.target.id === "qqThuChay") { qqChayThu(); return; }
    if (su.target.id === "qqPheThem" || su.target.id === "qqPheBot") {
      var MP = window.KC_DT_MAU_PHE, p = qqPhe(), b = (MP ? MP.bang(QQ.ht) : (p.bangMau || [])).slice();
      if (su.target.id === "qqPheThem" && b.length < 24) {
        var THEM = ["#4b9b50", "#c47f2b", "#6f4e37", "#008080", "#b284be", "#ff6b6b", "#4ecdc4", "#ffd166", "#06d6a0", "#118ab2", "#7b2cbf", "#a3c9a8"];
        var moi = THEM.find(function (c) { return b.indexOf(c) < 0; }) || "#78909c";
        b.push(moi);
        p.bangMau = b; qqVe();
      } else if (su.target.id === "qqPheBot" && b.length > 8) {
        b.pop();
        p.bangMau = b; qqVe();
      }
    }
  });
  qqEl("qqBo").addEventListener("click", function () { QQ.ht = qqChep(QQ.daLuu); qqVe(); });
  qqEl("qqLuu").addEventListener("click", qqLuu);
  window.addEventListener("kcDtCauHinhDaLuu", function (su) {
    if (su.detail && su.detail.tu === "quan") return;
    if (QQ.daTai && !QQ.dangLuu && qqSoChuaLuu() === 0) qqTai();
  });
}

function qqLuu() {
  if (QQ.dangLuu || !qqSoChuaLuu()) return;
  if (document.querySelector("#qqNoiDung .qqO.loi")) { adminBaoTin("❌ Còn ô sai (đỏ): sửa trước khi lưu.", false); return; }
  try { qqLoi().chiSoLinh("bo_binh"); } catch (e) { adminBaoTin("❌ " + e.message, false); return; }
  var sua = KC_DT_CAU_HINH.khac(QQ.md, QQ.ht) || {};
  var giu = qqChep(QQ.ht), ghiChu = qqEl("qqGhiChu").value.trim() || null;
  QQ.dangLuu = true; qqCapNhatDem(); qqEl("qqLuu").textContent = "Đang lưu…";
  adminGoiRpc("kc_dt_admin_luu_thong_so", { p_ten: "cau_hinh", p_sua: sua, p_ghi_chu: ghiChu ? "🪖 Quân: " + ghiChu : "🪖 Quân" }).then(function (kq) {
    QQ.dangLuu = false; qqEl("qqLuu").textContent = "💾 Lưu";
    if (kq && kq.thanhCong) {
      qqEl("qqGhiChu").value = "";
      window.dispatchEvent(new CustomEvent("kcDtCauHinhDaLuu", { detail: { tu: "quan" } }));
      return qqTai().then(function () { adminBaoTin("✅ Đã lưu số quân. Máy chủ dùng ngay.", true); });
    }
    return qqTai().then(function () { QQ.ht = giu; qqVe(); adminBaoTin("❌ " + ((kq && kq.thongBao) || "Không lưu được"), false); });
  });
}
// 01/12/2026 - BƯỚC: TC_D12C1 (tạo mới)
// 02/12/2026 - BƯỚC: TC_D12C4b (thẻ ⚔️ Lính đánh quái (quan.danhQuai))
// 02/12/2026 - BƯỚC: TC_D12C4c (3 ô hệ số lính yếu + thẻ 🪄 Phép giúp quân)
// 03/12/2026 - BƯỚC: TC_D12C4d1 (thẻ 🤺 Quân đánh quân (quan.danhQuan))
// 03/12/2026 - BƯỚC: TC_D12C4d2 (thẻ 🧱 Lính đánh công trình (quan.danhCt))
// 16/12/2026 21:25 - BƯỚC: TC_D12C5b4 (thêm ô quan.hoTro.heSoHuAnh)
// 03/12/2026 22:01 - BƯỚC: TC_D12C4e (thẻ 🎨 Màu phe (phe.bangMau, phe.doMai, phe.rieng))
// 05/12/2026 09:12 - BƯỚC: TC_D12C4e2 (thêm/bớt ô màu trong bảng màu phe)
