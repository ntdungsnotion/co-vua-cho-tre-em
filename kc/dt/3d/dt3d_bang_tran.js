// ================================================================
// FILE: dt/3d/dt3d_bang_tran.js  (ES module) - BẢNG HỎI ĐÁP KHI QUÂN ĐANG ĐÁNH (Thung Lũng)
// CHỨC NĂNG: TC_D12C4c (người dùng 02/12/2026: "linh hồn của cách đánh là trả lời câu hỏi"; đặc tả repo_rieng
//            dau_truong_tri_thuc/dac_ta_chien_dau_tgt.md mục 3.1): lính của bé đang đánh quái có nút ❓ trên đầu trận
//            (dt3d_quai_ban_do.js vẽ); bé chạm -> bảng câu hỏi nhỏ ở cuối màn hình, TRẬN KHÔNG DỪNG.
//            - Mỗi bé MỘT câu tại một thời điểm. Đóng bảng (✕) không đổi câu, không dừng đồng hồ hanGiay (không né câu khó);
//              mở lại thấy đúng câu đó. Hết giờ = không trả lời (máy chủ ghi như lật bài trong trận), không phép.
//            - Trả lời xong (đúng / sai / hết giờ) chờ hoiChieuGiay mới có câu mới.
//            - Câu trong KHO CÂU CHUNG theo TRÌNH ĐỘ của bé (dt_nguon_kho.js + dt_chon_cau_td.js, như trận quái); máy chủ chấm
//              (chấm nhanh có mã kiểm thì biết đúng / sai ngay). Không thưởng 💎 / 🪙 (phép là phần thưởng) nên không qua chống bấm bừa.
//            - Không chữ hướng dẫn (giọng game LUAT_DAU_TRUONG luật 1): chỉ câu, đáp án, thanh giờ, ✓ / ✗.
//            Điện thoại: bảng sát trên thanh dưới, đáp án lưới 2 × 2, chữ vừa. Máy tính: bảng giữa đáy rộng ≤ 620 px, phím 1-4.
// HÀM KHAI RA:
//   taoBangTran({ mayChu, be, ch (cauHinh.quan.hoTro), lop (phần tử chứa), khiXong({ khoa, dung, hetGio }), khiHien(khoa) (câu vừa hiện) }) -> bt = {
//     mo(khoa)      mở bảng cho trận khoa (id quái); câu đang dở thì hiện lại câu đó, trận nhận phép = trận vừa chạm
//     dong()        ẩn bảng (câu vẫn chạy giờ)
//     trangThai()   -> { co: có câu đang chờ trả lời, conGiay, hoiChieu: giây chờ còn lại, mo: bảng đang mở, khoa }
//     moc           kịch bản thử: { cau(), traLoi(i), dapAnDung() (máy chủ giả), soCau, soDung }
//   }
// BƯỚC: TC_D12C4c - NGÀY: 02/12/2026
// ================================================================

export function taoBangTran({ mayChu, be, ch, lop, khiXong, khiHien }) {
  const C = Object.assign({ hanGiay: 15, hoiChieuGiay: 3 }, ch || {});
  const NK = window.KC_DT_NGUON_KHO, CTD = window.KC_DT_CHON_TD;
  const lopBe = () => Math.max(1, Math.min(12, Math.floor(be.lop) || 2));
  const bayGio = () => performance.now();

  // ---------- giao diện ----------
  const bang = document.createElement("div");
  bang.className = "d3BangHoi"; bang.hidden = true; bang.setAttribute("role", "dialog"); bang.setAttribute("aria-label", "Câu hỏi");
  bang.innerHTML = '<div class="d3BhDau"><div class="d3BhGio"><i></i></div><button type="button" class="d3BhDong" aria-label="Đóng">✕</button></div>'
    + '<div class="d3BhCau"><span class="d3BhHinh" hidden></span><span class="d3BhChu"></span><button type="button" class="d3BhNghe" aria-label="Nghe" hidden>🔊</button></div>'
    + '<div class="d3BhDap"></div><div class="d3BhKq" aria-live="polite"></div>';
  (lop || document.body).appendChild(bang);
  const $ = s => bang.querySelector(s);
  const thanhGio = $(".d3BhGio i"), oDap = $(".d3BhDap"), oKq = $(".d3BhKq");
  // chạm trong bảng không lọt xuống bản đồ (chọn / bỏ chọn quân)
  ["pointerdown", "pointerup", "click", "wheel", "touchstart"].forEach(k => bang.addEventListener(k, e => e.stopPropagation(), { passive: k !== "click" }));
  $(".d3BhDong").addEventListener("click", () => dong());
  $(".d3BhNghe").addEventListener("click", () => { if (cauNay && window.KC_AM_THANH) window.KC_AM_THANH.docCau(cauNay.cau, { goc: "" }); });
  addEventListener("keydown", e => {
    if (bang.hidden || !cauNay || cauNay.daChon != null) return;
    const i = "1234".indexOf(e.key); if (i >= 0 && i < cauNay.cau.dapAn.length) { e.preventDefault(); bam(i); }
    if (e.key === "Escape") dong();
  });

  // ---------- kho câu (dựng lần đầu mở bảng) ----------
  let kho = null, bo = null, hs = null, dangDung = null;
  function dung() {
    if (dangDung) return dangDung;
    dangDung = (async () => {
      if (!NK || !CTD || !mayChu.kho) throw new Error("thiếu kho câu");
      kho = NK.tao({ goi: (h, ts) => mayChu.kho(h, ts || {}), gapO: "dau_truong_quai" });
      for (let lan = 0; !(await kho.batDau()); lan++) { if (lan >= 2) throw new Error("chưa lấy được câu"); await new Promise(r => setTimeout(r, 1500)); }
      const kq = await Promise.resolve(mayChu.kho("hoSo", {})).catch(() => null);
      hs = CTD.hoSo(kq && kq.ok ? kq : null, lopBe());
      bo = CTD.taoBoChon(hs, kho.nguon);
    })();
    dangDung.catch(() => { dangDung = null; });
    return dangDung;
  }

  // ---------- trạng thái câu ----------
  let cauNay = null;      // { cau, han (ms), tMo, khoa, daChon, ket }
  let hoiChieuDen = 0, khoa = null, soCau = 0, soDung = 0, dangLay = false;
  async function layCau() {
    if (dangLay) return; dangLay = true;
    oKq.textContent = "…"; oDap.innerHTML = ""; $(".d3BhChu").textContent = ""; $(".d3BhHinh").hidden = true; $(".d3BhNghe").hidden = true;
    try {
      await dung();
      const ds = kho.mon.length ? kho.mon : Object.keys(kho.nguon), mon = ds[Math.floor(Math.random() * ds.length)];
      const x = await kho.cauTiep(bo, hs, mon);
      if (!x || !x.cau) throw new Error("không có câu");
      const t = bayGio();
      cauNay = { cau: x.cau, tMo: t, han: t + C.hanGiay * 1000, khoa, daChon: null, ket: null };
      soCau++;
      veCau();
    } catch (e) {
      oKq.textContent = "⚠️ 📶";
      setTimeout(() => { if (!cauNay && !bang.hidden) dong(); }, 1500);
    } finally { dangLay = false; }
  }
  function veCau() {
    const c = cauNay.cau;
    $(".d3BhHinh").textContent = c.hinhChu || ""; $(".d3BhHinh").hidden = !c.hinhChu;
    $(".d3BhChu").textContent = c.noiDung || "";
    const nghe = !!(window.KC_AM_THANH && window.KC_AM_THANH.coAmThanh(c));
    $(".d3BhNghe").hidden = !nghe;
    oDap.innerHTML = ""; oKq.textContent = "";
    (c.dapAn || []).forEach((d, i) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "d3BhNut"; b.textContent = d;
      b.addEventListener("click", () => bam(i)); oDap.appendChild(b);
    });
    oDap.classList.toggle("d3BhDai", (c.dapAn || []).some(d => String(d).length > 18));
    if (nghe && lopBe() <= 3) window.KC_AM_THANH.docCau(c, { goc: "" });
    if (khiHien) requestAnimationFrame(() => khiHien(cauNay && cauNay.khoa)); // bảng đã đủ cao: trang dời trận lên trên bảng
  }
  async function bam(i) {
    const cn = cauNay;
    if (!cn || cn.daChon != null || cn.ket) return;
    cn.daChon = i;
    const nut = oDap.children; for (const b of nut) b.disabled = true;
    if (nut[i]) nut[i].classList.add("d3BhChon");
    const kq = await cham(cn, i);
    if (cauNay !== cn) return;
    xong(cn, !!(kq && kq.dung), false, kq);
  }
  function cham(cn, chon) {
    return kho.cham(cn.cau, chon, Math.max(0, (bayGio() - cn.tMo) / 1000), {}).then(kq => {
      if (kq && !kq.loi && bo) { try { bo.ghiKetQua(hs, cn.cau, !!kq.dung); } catch (e) { /* bản tạm trình độ: bỏ qua */ } }
      return kq;
    }).catch(() => null);
  }
  function xong(cn, dung, hetGio, kq) {
    if (cn.ket) return;
    cn.ket = { dung, hetGio };
    if (dung) soDung++;
    hoiChieuDen = bayGio() + C.hoiChieuGiay * 1000;
    const nut = oDap.children, dd = kq && Number.isInteger(kq.dapAnDung) ? kq.dapAnDung : null;
    for (let j = 0; j < nut.length; j++) { nut[j].disabled = true; if (j === dd) nut[j].classList.add("d3BhDung"); else if (j === cn.daChon) nut[j].classList.add("d3BhSai"); }
    oKq.textContent = hetGio ? "⌛" : dung ? "✓" : "✗";
    oKq.className = "d3BhKq " + (dung ? "dung" : "sai");
    bang.classList.toggle("d3BhXongDung", dung);
    try { const T = window.KC_AM_THANH && window.KC_AM_THANH.tieng; if (T && !hetGio) (dung ? T.dung : T.sai)(); } catch (e) { /* thiếu tiếng: vẫn chơi */ }
    if (khiXong) khiXong({ khoa: cn.khoa, dung, hetGio });
    setTimeout(() => { if (cauNay === cn) { cauNay = null; dong(); bang.classList.remove("d3BhXongDung"); oKq.className = "d3BhKq"; } }, dung ? 700 : 1300);
  }
  // đồng hồ: thanh giờ + hết giờ (kể cả khi bảng đóng)
  function nhip() {
    const cn = cauNay;
    if (cn && !cn.ket && cn.daChon == null) {
      const con = Math.max(0, cn.han - bayGio());
      thanhGio.style.transform = "scaleX(" + (con / (C.hanGiay * 1000)).toFixed(3) + ")";
      bang.classList.toggle("d3BhGap", con < 4000);
      if (con <= 0) { cn.daChon = -1; cham(cn, null); xong(cn, false, true, null); }
    }
    requestAnimationFrame(nhip);
  }
  requestAnimationFrame(nhip);

  // đặt bảng sát trên thanh dưới (thanh cao thấp theo khổ / đang gọn): không che bản đồ nhiều hơn cần
  function datCho() {
    const d = document.querySelector(".d3Duoi"), r = d && d.getClientRects().length ? d.getBoundingClientRect() : null;
    const tren = r && r.height > 0 ? Math.min(innerHeight, r.top) : innerHeight - 8;
    bang.style.bottom = Math.max(6, Math.round(innerHeight - tren + 6)) + "px";
  }
  function mo(k) {
    khoa = k;
    if (cauNay && !cauNay.ket) { cauNay.khoa = k; datCho(); bang.hidden = false; if (khiHien) requestAnimationFrame(() => khiHien(k)); return true; }
    if (bayGio() < hoiChieuDen || cauNay) return false;
    datCho(); bang.hidden = false; thanhGio.style.transform = "scaleX(1)";
    layCau();
    return true;
  }
  function dong() { // KC_AM_THANH.dung() = thôi đọc câu (module chung)
    bang.hidden = true;
    try { if (window.KC_AM_THANH && window.KC_AM_THANH.dangDoc()) window.KC_AM_THANH.dung(); } catch (e) { /* thiếu module */ }
  }
  function trangThai() {
    const t = bayGio(), co = !!(cauNay && !cauNay.ket);
    return { co, conGiay: co ? Math.max(0, (cauNay.han - t) / 1000) : 0, hoiChieu: Math.max(0, (hoiChieuDen - t) / 1000), mo: !bang.hidden, khoa: cauNay ? cauNay.khoa : khoa, dangLay };
  }
  return {
    mo, dong, trangThai,
    moc: {
      cau: () => (cauNay ? { noiDung: cauNay.cau.noiDung, dapAn: cauNay.cau.dapAn.slice(), id: cauNay.cau.id, ket: cauNay.ket } : null),
      traLoi: i => bam(i),
      dapAnDung: () => (cauNay && window.__khoGia && window.__khoGia.dap ? window.__khoGia.dap(cauNay.cau.id) : null),
      soCau: () => soCau, soDung: () => soDung, het: () => { if (cauNay) cauNay.han = bayGio() - 1; }
    }
  };
}
// 02/12/2026 - BƯỚC: TC_D12C4c (tạo file)
