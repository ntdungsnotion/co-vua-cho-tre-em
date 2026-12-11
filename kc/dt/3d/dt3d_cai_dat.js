// ================================================================
// FILE: dt/3d/dt3d_cai_dat.js  (ES module) - BẢNG ⚙️ CÀI ĐẶT CỦA BÉ (màn Thung lũng Đấu Trường)
// CHỨC NĂNG: Nút ⚙️ ở thanh trên mở một bảng cài đặt (người dùng 25/11/2026: "di chuyển biểu tượng trong trận
//            đấu thành biểu tượng cài đặt trên trang chủ: trẻ bấm vào có các tùy chọn âm thanh nền, âm thanh
//            trận đấu, độ phân giải game (chất lượng game) và cài đặt khác sau này bổ sung"):
//            - 🎵 Nhạc nền: bật / tắt + to nhỏ (thả thanh trượt thì nghe thử vài giây nhạc trận)
//            - 🔊 Âm thanh trận đấu: tiếng đánh, chiêu, tiếng khi chạm chọn: bật / tắt + to nhỏ (thả thanh: kêu thử)
//            - ⛶ Toàn màn hình: bật / tắt (TC_D06D7, chỉ điện thoại có Fullscreen API; dt3d_toan_man_hinh.js)
//            - ✨ Chất lượng game: Đẹp / Nhẹ (đổi thì tải lại trang)
//            Máy nhớ mọi lựa chọn (localStorage, dt3d_am_thanh.js + dt3d_canh.js đọc); khung trận mở sau đó đọc theo.
//            Thêm mục mới: thêm một khối vào mảng MUC bên dưới (mỗi khối tự vẽ + tự nối).
// HÀM KHAI RA:
//   taoCaiDat({ nut, am, doHoa, luuDoHoa, tmh, ghiCong, congTac, mauPhe }) -> { mo(), dong(), dangMo() }
//     nut: nút ⚙️ (DOM); am: bộ tiếng dt3d_am_thanh.js (có thể null: ẩn 2 mục tiếng);
//     doHoa: "dep" | "nhe" đang dùng; luuDoHoa(chế độ) (dt3d_canh.js);
//     tmh: bộ toàn màn hình dt3d_toan_man_hinh.js (null / hoTro false: ẩn mục ⛶)
//     mauPhe: { bang(), tai(), chon(so) } (tùy chọn, TC_D12C4e2: bảng màu quân & công trình)
// BƯỚC: TC_D06D3; TC_D06D7 (mục ⛶ toàn màn hình); TC_D12C4e2 (bảng màu phe độc quyền)
// NGÀY: 25/11/2026; 26/11/2026
// ================================================================

const phanTram = v => Math.round(v * 100);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function laMauSang(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(hex || ""));
  if (!m) return false;
  const n = parseInt(m[1], 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.66;
}

export function taoCaiDat({ nut, am, doHoa, luuDoHoa, tmh, ghiCong, congTac, mauPhe, nutThem }) {
  const nen = document.createElement("div");
  nen.className = "d3CaiDat"; nen.hidden = true;
  nen.innerHTML = '<div class="d3CaiDatHop d3Khung" role="dialog" aria-modal="true" aria-labelledby="d3CaiDatTen">'
    + '<div class="d3CaiDatDau"><h2 id="d3CaiDatTen">⚙️ Cài đặt</h2>'
    + '<button class="d3Nut d3Khung" type="button" data-cd="dong" aria-label="Đóng cài đặt">✖</button></div>'
    + '<div class="d3CaiDatRuot"></div></div>';
  document.body.appendChild(nen);
  const ruot = nen.querySelector(".d3CaiDatRuot");

  // mục âm thanh: một hàng bật / tắt + thanh to nhỏ
  function mucTieng({ ma, bieuTuong, ten, phu, bat, datBat, to, datTo, nghe }) {
    const k = document.createElement("section");
    k.className = "d3CdMuc"; k.dataset.muc = ma;
    k.innerHTML = '<div class="d3CdHang"><span class="d3CdTen"><b>' + bieuTuong + " " + ten + "</b><small>" + phu + "</small></span>"
      + '<button class="d3CdBat" type="button" role="switch" data-cd="bat"></button></div>'
      + '<label class="d3CdTo"><span aria-hidden="true">🔈</span><input type="range" min="0" max="100" step="5" data-cd="to" aria-label="' + ten + ' to nhỏ">'
      + '<span aria-hidden="true">🔊</span><output></output></label>';
    const nb = k.querySelector("[data-cd=bat]"), tt = k.querySelector("[data-cd=to]"), ra = k.querySelector("output");
    const ve = () => {
      const b = bat();
      nb.setAttribute("aria-checked", b ? "true" : "false"); nb.textContent = b ? "Bật" : "Tắt";
      nb.setAttribute("aria-label", ten + (b ? ": đang bật, chạm để tắt" : ": đang tắt, chạm để bật"));
      tt.value = phanTram(to()); ra.textContent = phanTram(to()) + "%";
      tt.disabled = !b; k.classList.toggle("d3CdTat", !b);
    };
    nb.addEventListener("click", () => { datBat(!bat()); ve(); if (bat()) nghe(); else nghe(true); });
    tt.addEventListener("input", () => { datTo(Number(tt.value) / 100); ra.textContent = tt.value + "%"; });
    tt.addEventListener("change", () => nghe());
    ve();
    return { k, ve };
  }

  let henTat = null;
  const dungNghe = () => { clearTimeout(henTat); henTat = null; if (am) try { am.dungNhac(0.6); } catch (e) { /* thôi */ } };
  const MUC = [];
  if (am) {
    MUC.push(mucTieng({ ma: "nhac", bieuTuong: "🎵", ten: "Nhạc nền", phu: "Nhạc chơi trong trận đấu",
      bat: () => am.nhacBat(), datBat: b => am.datNhac(b), to: () => am.toNhac(), datTo: v => am.datToNhac(v),
      nghe: tat => { // nghe thử 4 giây nhạc trận (chưa có bài thì im)
        dungNghe(); if (tat || !am.nhacBat()) return;
        try { am.moKhoa(); am.phatNhac({ boiCanh: "tran" }); } catch (e) { return; }
        henTat = setTimeout(dungNghe, 4000);
      } }));
    MUC.push(mucTieng({ ma: "tieng", bieuTuong: "🔊", ten: "Âm thanh trận đấu", phu: "Tiếng đánh, chiêu, tiếng khi chạm chọn",
      bat: () => am.dangBat(), datBat: b => am.datBat(b), to: () => am.toTieng(), datTo: v => am.datToTieng(v),
      nghe: tat => { if (tat) return; try { am.moKhoa(); am.chem(0); am.trung(0, false, 0.12); } catch (e) { /* thôi */ } } }));
  }
  // chất lượng game: 2 nút lớn; đổi thì tải lại trang (cảnh 3D dựng lại theo chế độ mới)
  const cl = document.createElement("section");
  cl.className = "d3CdMuc"; cl.dataset.muc = "chat_luong";
  cl.innerHTML = '<div class="d3CdHang"><span class="d3CdTen"><b>✨ Chất lượng game</b><small>Máy chạy chậm, giật thì chọn Nhẹ</small></span></div>'
    + '<div class="d3CdChon" role="radiogroup" aria-label="Chất lượng game">'
    + '<button type="button" role="radio" data-cl="dep">✨ Đẹp<small>Bóng, ánh sáng đầy đủ</small></button>'
    + '<button type="button" role="radio" data-cl="nhe">🪶 Nhẹ<small>Mượt hơn trên máy yếu</small></button></div>'
    + '<p class="d3CdBao" hidden>Đang tải lại trò chơi…</p>';
  for (const b of cl.querySelectorAll("[data-cl]")) {
    b.setAttribute("aria-checked", b.dataset.cl === doHoa ? "true" : "false");
    b.addEventListener("click", () => {
      if (b.dataset.cl === doHoa) return;
      luuDoHoa(b.dataset.cl); cl.querySelector(".d3CdBao").hidden = false;
      setTimeout(() => location.reload(), 300);
    });
  }
  // TC_D06D7: ⛶ toàn màn hình (chỉ điện thoại có Fullscreen API; máy tính / iPhone không hiện dòng này)
  if (tmh && tmh.hoTro) {
    const k = document.createElement("section");
    k.className = "d3CdMuc"; k.dataset.muc = "toan_man_hinh";
    k.innerHTML = '<div class="d3CdHang"><span class="d3CdTen"><b>⛶ Toàn màn hình</b><small>Ẩn thanh địa chỉ trình duyệt</small></span>'
      + '<button class="d3CdBat" type="button" role="switch" data-cd="bat"></button></div>';
    const nb = k.querySelector("[data-cd=bat]");
    const ve = () => {
      const b = tmh.batChon();
      nb.setAttribute("aria-checked", b ? "true" : "false"); nb.textContent = b ? "Bật" : "Tắt";
      nb.setAttribute("aria-label", "Toàn màn hình" + (b ? ": đang bật, chạm để tắt" : ": đang tắt, chạm để bật"));
      k.classList.toggle("d3CdTat", !b);
    };
    nb.addEventListener("click", () => { tmh.datBat(!tmh.batChon()); ve(); });
    ve();
    MUC.push({ k, ve });
  }
  // TC_D12C4a: mục bật / tắt thêm (vd 🪖 Thanh trên đầu lính): congTac = [{ ma, bieuTuong, ten, phu, bat(), datBat(b) }]
  for (const c of congTac || []) {
    const k = document.createElement("section");
    k.className = "d3CdMuc"; k.dataset.muc = c.ma;
    k.innerHTML = '<div class="d3CdHang"><span class="d3CdTen"><b>' + c.bieuTuong + " " + c.ten + "</b><small>" + c.phu + "</small></span>"
      + '<button class="d3CdBat" type="button" role="switch" data-cd="bat"></button></div>';
    const nb = k.querySelector("[data-cd=bat]");
    const ve = () => {
      const b = c.bat();
      nb.setAttribute("aria-checked", b ? "true" : "false"); nb.textContent = b ? "Bật" : "Tắt";
      nb.setAttribute("aria-label", c.ten + (b ? ": đang bật, chạm để tắt" : ": đang tắt, chạm để bật"));
      k.classList.toggle("d3CdTat", !b);
    };
    nb.addEventListener("click", () => { c.datBat(!c.bat()); ve(); });
    ve();
    MUC.push({ k, ve });
  }
  // TC_D12C4e2: bảng chọn màu quân & công trình (khóa màu người khác trong vùng đã chọn)
  let dangLuuMau = false, veMau = () => {};
  if (mauPhe) {
    const km = document.createElement("section");
    km.className = "d3CdMuc"; km.dataset.muc = "mau_phe";
    km.innerHTML = '<div class="d3CdHang"><span class="d3CdTen"><b>🎨 Màu quân &amp; công trình</b><small>Áo lính, nông dân và mái nhà · mỗi tài khoản một màu</small></span></div>'
      + '<div class="d3CdBangMau" role="radiogroup" aria-label="Chọn màu quân và công trình"></div>'
      + '<p class="d3CdMauTrang" role="status" aria-live="polite"></p>';
    const luoi = km.querySelector(".d3CdBangMau"), trang = km.querySelector(".d3CdMauTrang");
    veMau = (thongBao, laLoi) => {
      const ds = mauPhe.bang() || [];
      luoi.innerHTML = ds.map(o => {
        const sang = laMauSang(o.hex) ? " sang" : "";
        const daChon = o.daChon ? " daChon" : "";
        const khoa = o.daChon || dangLuuMau ? " disabled" : "";
        const chu = o.daChon ? "🔒" : o.cuaToi ? "✓" : "";
        const nhan = o.daChon ? "Màu " + o.so + ", đã có " + (o.chu || "người khác") + " chọn, không chọn được"
          : o.cuaToi ? "Màu " + o.so + (o.tuChon ? ", đang dùng" : ", đang dùng tự gán")
          : "Chọn màu " + o.so;
        const tieuDe = o.daChon ? "Màu " + o.so + " — đã có " + (o.chu || "người khác") + " chọn" : "Màu " + o.so;
        return '<button type="button" role="radio" class="d3CdMauO' + sang + daChon + '" data-mau="' + o.so + '"'
          + ' style="--mau:' + esc(o.hex) + '" aria-checked="' + (o.cuaToi ? "true" : "false") + '"'
          + ' aria-label="' + esc(nhan) + '" title="' + esc(tieuDe) + '"' + khoa + ">" + chu + "</button>";
      }).join("");
      trang.classList.toggle("loi", !!laLoi);
      if (thongBao) trang.textContent = thongBao;
      else {
        const dung = ds.find(o => o.cuaToi);
        trang.textContent = dung ? ("Đang dùng: Màu " + dung.so + (dung.tuChon ? " (đã giữ)" : " (tự gán · chạm để giữ)")) : "";
      }
    };
    luoi.addEventListener("click", async e => {
      const b = e.target.closest("[data-mau]");
      if (!b || b.disabled || dangLuuMau) return;
      const so = Math.floor(Number(b.dataset.mau));
      const o = (mauPhe.bang() || []).find(x => x.so === so);
      if (!o || o.daChon || (o.cuaToi && o.tuChon)) return;
      dangLuuMau = true;
      veMau("Đang lưu…");
      let kq = null;
      try { kq = await mauPhe.chon(so); } catch (er) { kq = null; }
      dangLuuMau = false;
      if (kq && kq.ok) veMau("✓ Đã đổi sang Màu " + so + ".");
      else if (kq && kq.ma === "mau_da_chon") veMau("🔒 Màu " + so + " đã có " + (kq.chu || "người khác") + " chọn.", true);
      else veMau("❌ " + ((kq && kq.lyDo) || "Không lưu được, thử lại nhé."), true);
    });
    veMau();
    MUC.push({ k: km, ve: () => veMau() });
  }
  for (const m of MUC) ruot.appendChild(m.k);
  ruot.appendChild(cl);
  // TC_D12C2: ghi công tác giả hình 3D (giấy phép CC BY bắt buộc), danh sách ở sổ du_lieu/linh.json `ghiCong`
  const gc = document.createElement("section");
  gc.className = "d3CdMuc"; gc.dataset.muc = "ghi_cong"; gc.hidden = true;
  ruot.appendChild(gc);
  const veGhiCong = () => {
    const ds = typeof ghiCong === "function" ? ghiCong() || [] : [];
    gc.hidden = !ds.length;
    if (!ds.length) return;
    gc.innerHTML = '<div class="d3CdHang"><span class="d3CdTen"><b>ℹ️ Nguồn hình</b><small>'
      + ds.map(g => esc(g.vat) + ": " + esc(g.tacGia) + " (" + esc(g.giayPhep) + ")").join(" · ") + "</small></span></div>";
  };

  if (Array.isArray(nutThem) && nutThem.length) {
    const kt = document.createElement("section");
    kt.className = "d3CdMuc"; kt.dataset.muc = "thach_dau";
    kt.innerHTML = '<div class="d3CdHang"><span class="d3CdTen"><b>⚔️ Trận Thách đấu</b></span></div><div class="d3CdChon"></div>';
    const hop = kt.querySelector(".d3CdChon");
    for (const nt of nutThem) {
      const b = document.createElement("button");
      b.type = "button";
      if (nt.id) b.id = nt.id;
      b.textContent = nt.nhan;
      if (nt.nguy) b.style.color = "#ffb4b4";
      b.addEventListener("click", () => { dong(); if (nt.khiBam) nt.khiBam(); });
      hop.appendChild(b);
    }
    ruot.appendChild(kt);
  }

  let truoc = null;
  function mo() {
    for (const m of MUC) m.ve();
    veGhiCong();
    truoc = document.activeElement; nen.hidden = false; nut.setAttribute("aria-expanded", "true");
    const dau = nen.querySelector("[data-cd=dong]"); if (dau) dau.focus();
    if (mauPhe && typeof mauPhe.tai === "function") {
      Promise.resolve(mauPhe.tai()).then(() => { if (!nen.hidden && !dangLuuMau) veMau(); }).catch(() => {});
    }
  }
  function dong() {
    if (nen.hidden) return;
    dungNghe(); nen.hidden = true; nut.setAttribute("aria-expanded", "false");
    if (truoc && truoc.focus) truoc.focus();
  }
  nut.setAttribute("aria-haspopup", "dialog"); nut.setAttribute("aria-expanded", "false");
  nut.addEventListener("click", () => (nen.hidden ? mo() : dong()));
  nen.addEventListener("click", e => { if (e.target === nen || e.target.closest("[data-cd=dong]")) dong(); });
  const onKey = e => { if (e.key === "Escape" && !nen.hidden) dong(); };
  document.addEventListener("keydown", onKey);
  // chạm trong bảng không lọt xuống cảnh 3D (không chọn / ra lệnh nhầm)
  for (const ev of ["pointerdown", "pointerup", "wheel"]) nen.addEventListener(ev, e => e.stopPropagation());
  return { mo, dong, dangMo: () => !nen.hidden, huy() { dong(); document.removeEventListener("keydown", onKey); nen.remove(); } };
}
// 01/12/2026 - BƯỚC: TC_D12C2 (mục ℹ️ Nguồn hình: ghi công tác giả hình 3D, opt.ghiCong)
// 02/12/2026 - BƯỚC: TC_D12C4a (opt.congTac: mục bật / tắt thêm, vd 🪖 Thanh trên đầu lính)
// 05/12/2026 09:12 - BƯỚC: TC_D12C4e2 (mục 🎨 Màu quân & công trình: chọn màu độc quyền theo vùng)
// 09/12/2026 08:40 - BƯỚC: TC_D12C5b3 (hỗ trợ nutThem cho Thách đấu & huy())
