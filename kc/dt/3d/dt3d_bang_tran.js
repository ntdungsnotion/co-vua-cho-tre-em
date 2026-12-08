// ================================================================
// FILE: dt/3d/dt3d_bang_tran.js  (ES module) - BẢNG HỎI ĐÁP KHI QUÂN ĐANG ĐÁNH (Thung Lũng)
// CHỨC NĂNG: TC_D12C4c (người dùng 02/12/2026: "linh hồn của cách đánh là trả lời câu hỏi"; đặc tả repo_rieng
//            dau_truong_tri_thuc/dac_ta_chien_dau_tgt.md mục 3.1): lính của bé đang đánh quái có nút ❓ trên trận
//            (dt3d_quai_ban_do.js vẽ); bé chạm -> bảng câu hỏi, TRẬN KHÔNG DỪNG.
//            - (người dùng thử 02/12/2026) Bảng THAY THANH DƯỚI: mở thì thanh dưới ẩn (lớp `d3DangHoi` trên body), bảng nằm ở đáy
//              màn hình và Ở LẠI TỚI HẾT TRẬN: trả lời xong thấy đúng / sai (đáp án đúng tô xanh), chờ hoiChieuGiay rồi câu mới tự hiện.
//              Hết trận: còn trận khác của bé đang đánh thì bảng chuyển sang trận đó, không thì tự đóng. ✕ (hoặc Esc) = thoát giữa
//              chừng, thanh dưới hiện lại; nút ❓ trên trận vẫn còn để vào lại.
//            - Mỗi bé MỘT câu tại một thời điểm. Thoát bảng không đổi câu, không dừng đồng hồ hanGiay (không né câu khó);
//              vào lại thấy đúng câu đó. Hết giờ = không trả lời (máy chủ ghi như lật bài trong trận), không phép.
//            - Câu trong KHO CÂU CHUNG theo TRÌNH ĐỘ của bé (dt_nguon_kho.js + dt_chon_cau_td.js, như trận quái); máy chủ chấm
//              (chấm nhanh có mã kiểm thì biết đúng / sai ngay). Không thưởng 💎 / 🪙 (phép là phần thưởng) nên không qua chống bấm bừa.
//            - Không chữ hướng dẫn (giọng game LUAT_DAU_TRUONG luật 1): chỉ câu, đáp án, thanh giờ, ✓ / ✗, ⏳.
//            Điện thoại: bảng hết bề ngang, đáp án lưới 2 × 2. Máy tính: bảng giữa đáy rộng ≤ 620 px, phím 1-4.
// HÀM KHAI RA:
//   taoBangTran({ mayChu, be, ch (cauHinh.quan.hoTro), lop, khiXong({ khoa, dung, hetGio }), khiHien(khoa) (bảng / câu vừa hiện),
//                 conTran(khoa) -> bool (trận còn đánh), tranKhac() -> khoa trận khác đang đánh | null }) -> bt = {
//     mo(khoa)      mở bảng cho trận khoa (id quái); câu đang dở thì hiện lại câu đó, phép rơi vào trận vừa chạm
//     dong()        thoát bảng (câu vẫn chạy giờ), thanh dưới hiện lại
//     trangThai()   -> { co: có câu đang chờ trả lời, conGiay, hoiChieu: giây chờ còn lại, mo: bảng đang mở, khoa }
//     moc           kịch bản thử: { cau(), traLoi(i), dapAnDung() (máy chủ giả), soCau, soDung, het() }
//   }
// BƯỚC: TC_D12C4c - NGÀY: 02/12/2026 (sửa 22:xx: bảng thay thanh dưới, ở tới hết trận)
// ================================================================

//   TC_D12C4d2: nguonRieng(khoa) -> null (kho câu chung) | { lay() -> Promise<câu | null>, cham(câu, chon | null) -> Promise<{ dung, dapAnDung, phepChon }> }
//     = câu PHÒNG THỦ của công trình đang bị lính đánh (máy chủ giữ đáp án, chấm, ghi phép); khiXong trả thêm phepChon.
export function taoBangTran({ mayChu, be, ch, lop, khiXong, khiHien, conTran, tranKhac, nguonRieng }) {
  const C = Object.assign({ hanGiay: 15, hoiChieuGiay: 3 }, ch || {});
  const NK = window.KC_DT_NGUON_KHO, CTD = window.KC_DT_CHON_TD;
  const lopBe = () => Math.max(1, Math.min(12, Math.floor(be.lop) || 2));
  const bayGio = () => performance.now();

  // ---------- giao diện ----------
  const bang = document.createElement("div");
  bang.className = "d3BangHoi"; bang.hidden = true; bang.setAttribute("role", "dialog"); bang.setAttribute("aria-label", "Câu hỏi");
  bang.innerHTML = '<div class="d3BhDau"><span class="d3BhVai" hidden></span><div class="d3BhGio"><i></i></div><button type="button" class="d3BhDong" aria-label="Thoát">✕</button></div>'
    + '<div class="d3BhCau"><span class="d3BhHinh" hidden></span><span class="d3BhChu"></span><button type="button" class="d3BhNghe" aria-label="Nghe" hidden>🔊</button></div>'
    + '<div class="d3BhDap"></div><div class="d3BhKq" aria-live="polite"></div>';
  (lop || document.body).appendChild(bang);
  const $ = s => bang.querySelector(s);
  const oVai = $(".d3BhVai"), thanhGio = $(".d3BhGio i"), oDap = $(".d3BhDap"), oKq = $(".d3BhKq");
  function hienVaiTro(vt) {
    if (!oVai) return;
    if (vt === "cong") { oVai.hidden = false; oVai.className = "d3BhVai cong"; oVai.textContent = "⚔️ Công"; }
    else if (vt === "thu") { oVai.hidden = false; oVai.className = "d3BhVai thu"; oVai.textContent = "🛡️ Thủ"; }
    else { oVai.hidden = true; oVai.textContent = ""; }
  }
  // chạm trong bảng không lọt xuống bản đồ (chọn / bỏ chọn quân)
  ["pointerdown", "pointerup", "click", "wheel", "touchstart"].forEach(k => bang.addEventListener(k, e => e.stopPropagation(), { passive: k !== "click" }));
  $(".d3BhDong").addEventListener("click", () => dong());
  $(".d3BhNghe").addEventListener("click", () => { if (cauNay && window.KC_AM_THANH) window.KC_AM_THANH.docCau(cauNay.cau, { goc: "" }); });
  const onKeyDown = e => {
    if (bang.hidden) return;
    if (e.key === "Escape") { dong(); return; }
    if (!cauNay || cauNay.daChon != null || cauNay.ket) return;
    const i = "1234".indexOf(e.key); if (i >= 0 && i < cauNay.cau.dapAn.length) { e.preventDefault(); bam(i); }
  };
  addEventListener("keydown", onKeyDown);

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
  let cauNay = null;      // { cau, han (ms), hanTongMs, hoiChieuMs, tMo, khoa, daChon, ket, vaiTro }
  let hoiChieuDen = 0, hoiChieuTongMs = C.hoiChieuGiay * 1000, khoa = null, soCau = 0, soDung = 0, dangLay = false, loiLuc = 0;
  async function layCau() {
    if (dangLay) return; dangLay = true;
    oKq.textContent = "…"; oKq.className = "d3BhKq"; oDap.innerHTML = ""; $(".d3BhChu").textContent = ""; $(".d3BhHinh").hidden = true; $(".d3BhNghe").hidden = true;
    thanhGio.style.transform = "scaleX(1)";
    try {
      const nr = nguonRieng ? nguonRieng(khoa) : null; // TC_D12C4d2: câu phòng thủ của công trình; TC_D12C5b: hỏi đáp Thách đấu
      let x;
      if (nr) {
        const kqLay = await nr.lay();
        if (kqLay && Number.isFinite(kqLay.hoiChieu)) {
          hoiChieuTongMs = Math.max(500, (kqLay.hoiChieuGiay || C.hoiChieuGiay) * 1000);
          hoiChieuDen = bayGio() + kqLay.hoiChieu * 1000;
          hienVaiTro(kqLay.vaiTro || (typeof nr.vaiTro === "function" ? nr.vaiTro() : null));
          oKq.textContent = "";
          return;
        }
        x = (kqLay && kqLay.cau) ? kqLay : { cau: kqLay };
      } else {
        await dung();
        const ds = kho.mon.length ? kho.mon : Object.keys(kho.nguon), mon = ds[Math.floor(Math.random() * ds.length)];
        x = await kho.cauTiep(bo, hs, mon);
      }
      if (!x || !x.cau) throw new Error("không có câu");
      const t = bayGio();
      const hanGiay = Number.isFinite(x.conGiay) ? Math.max(0.1, x.conGiay) : (Number.isFinite(x.hanGiay) ? x.hanGiay : C.hanGiay);
      const hanTongMs = (Number.isFinite(x.hanGiay) ? x.hanGiay : C.hanGiay) * 1000;
      const hoiChieuMs = (Number.isFinite(x.hoiChieuGiay) ? x.hoiChieuGiay : C.hoiChieuGiay) * 1000;
      cauNay = { cau: x.cau, tMo: t, han: t + hanGiay * 1000, hanTongMs, hoiChieuMs, khoa, daChon: null, ket: null, nr, vaiTro: x.vaiTro || null };
      soCau++;
      if (!bang.hidden) veCau();
    } catch (e) {
      oKq.textContent = "⚠️ 📶"; loiLuc = bayGio(); // mất mạng: thử lại sau 3 giây (nhip)
    } finally { dangLay = false; }
  }
  function veCau() {
    const c = cauNay.cau;
    const vt = (cauNay.nr && typeof cauNay.nr.vaiTro === "function" ? cauNay.nr.vaiTro() : null) || cauNay.vaiTro;
    hienVaiTro(vt);
    $(".d3BhHinh").textContent = c.hinhChu || ""; $(".d3BhHinh").hidden = !c.hinhChu;
    $(".d3BhChu").textContent = c.noiDung || "";
    const nghe = !!(window.KC_AM_THANH && window.KC_AM_THANH.coAmThanh(c));
    $(".d3BhNghe").hidden = !nghe;
    oDap.innerHTML = ""; oKq.textContent = ""; oKq.className = "d3BhKq"; bang.classList.remove("d3BhXongDung");
    (c.dapAn || []).forEach((d, i) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "d3BhNut"; b.textContent = d;
      b.addEventListener("click", () => bam(i)); oDap.appendChild(b);
    });
    oDap.classList.toggle("d3BhDai", (c.dapAn || []).some(d => String(d).length > 18));
    if (nghe && lopBe() <= 3) window.KC_AM_THANH.docCau(c, { goc: "" });
    if (khiHien) requestAnimationFrame(() => khiHien(khoa)); // bảng đã đủ cao: trang dời trận lên trên bảng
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
    if (cn.nr) return Promise.resolve(cn.nr.cham(cn.cau, chon)).catch(() => null); // TC_D12C4d2 / TC_D12C5b: máy chủ chấm
    return kho.cham(cn.cau, chon, Math.max(0, (bayGio() - cn.tMo) / 1000), {}).then(kq => {
      if (kq && !kq.loi && bo) { try { bo.ghiKetQua(hs, cn.cau, !!kq.dung); } catch (e) { /* bản tạm trình độ: bỏ qua */ } }
      return kq;
    }).catch(() => null);
  }
  // xong một câu: hiện kết quả (đáp án đúng tô xanh) trong lúc chờ hồi chiêu; câu mới tự hiện khi hết chờ (nhip)
  function xong(cn, dung, hetGio, kq) {
    if (cn.ket) return;
    cn.ket = { dung, hetGio };
    if (dung) soDung++;
    hoiChieuTongMs = (kq && Number.isFinite(kq.hoiChieuGiay) ? kq.hoiChieuGiay * 1000 : null) || cn.hoiChieuMs || C.hoiChieuGiay * 1000;
    hoiChieuDen = bayGio() + hoiChieuTongMs;
    const nut = oDap.children, dd = kq && Number.isInteger(kq.dapAnDung) ? kq.dapAnDung : null;
    for (let j = 0; j < nut.length; j++) { nut[j].disabled = true; if (j === dd) nut[j].classList.add("d3BhDung"); else if (j === cn.daChon) nut[j].classList.add("d3BhSai"); }
    oKq.className = "d3BhKq " + (dung ? "dung" : "sai");
    bang.classList.toggle("d3BhXongDung", dung);
    try { const T = window.KC_AM_THANH && window.KC_AM_THANH.tieng; if (T && !hetGio && !bang.hidden) (dung ? T.dung : T.sai)(); } catch (e) { /* thiếu tiếng: vẫn chơi */ }
    if (khiXong) khiXong({
      khoa: cn.khoa, dung, hetGio,
      maLuot: (cn.cau && cn.cau.maLuot) || null, // TC_D12C4d1: maLuot cho máy chủ kiểm phép trận quân đánh quân
      phepChon: (kq && kq.phepChon) || null, // TC_D12C4d2: phép máy chủ đã ghi cùng câu phòng thủ
      hieuUng: (kq && kq.hieuUng) || null, // TC_D12C5b: hiệu ứng Công / Thủ từ máy chủ
      vaiTro: (kq && kq.vaiTro) || cn.vaiTro || null,
      trongCuaSo: kq ? kq.trongCuaSo : undefined,
      roll: kq && Number.isFinite(kq.roll) ? kq.roll : undefined,
      dapAnDung: dd
    });
    cauNay = null; // câu đã xong: kết quả còn trên bảng tới khi câu mới hiện
    ketCu = { dung, hetGio };
  }
  let ketCu = null, daHuy = false, rafId = 0;
  // nhịp mỗi khung: thanh giờ, hết giờ (kể cả khi bảng đóng), đếm chờ, câu mới tự hiện, hết trận thì chuyển / đóng
  function nhip() {
    if (daHuy) return;
    const t = bayGio(), cn = cauNay;
    if (cn && !cn.ket && cn.daChon == null) {
      const con = Math.max(0, cn.han - t);
      const mauSo = cn.hanTongMs || (C.hanGiay * 1000);
      if (!bang.hidden) {
        thanhGio.style.transform = "scaleX(" + Math.min(1, con / mauSo).toFixed(3) + ")";
        bang.classList.toggle("d3BhGap", con < 4000);
        if (cn.nr && typeof cn.nr.vaiTro === "function") hienVaiTro(cn.nr.vaiTro());
      }
      if (con <= 0) { cn.daChon = -1; cham(cn, null); xong(cn, false, true, null); }
    }
    if (!bang.hidden) {
      if (conTran && khoa != null && !conTran(khoa)) { // trận của bảng đã xong
        const k2 = tranKhac ? tranKhac() : null;
        if (k2 != null) { khoa = k2; if (cauNay) cauNay.khoa = k2; } else dong();
      }
      if (!bang.hidden && !cauNay && !dangLay) {
        const cho = Math.max(0, hoiChieuDen - t);
        if (cho > 0) {
          const chu = (ketCu ? (ketCu.hetGio ? "⌛" : ketCu.dung ? "✓" : "✗") + " · " : "") + "⏳ " + Math.ceil(cho / 1000);
          if (oKq.textContent !== chu) oKq.textContent = chu;
          thanhGio.style.transform = "scaleX(" + Math.max(0, Math.min(1, 1 - cho / hoiChieuTongMs)).toFixed(3) + ")";
        } else if (!loiLuc || t - loiLuc > 3000) { loiLuc = 0; layCau(); }
      }
    }
    if (!daHuy) rafId = requestAnimationFrame(nhip);
  }
  rafId = requestAnimationFrame(nhip);

  function mo(k) {
    khoa = k;
    if (cauNay) cauNay.khoa = k;
    const moi = bang.hidden;
    bang.hidden = false; document.body.classList.add("d3DangHoi"); // thanh dưới ẩn (dt3d.css), bảng thế chỗ
    if (cauNay && !cauNay.ket) veCau();
    else if (moi && bayGio() >= hoiChieuDen && !dangLay) layCau();
    else if (khiHien) requestAnimationFrame(() => khiHien(khoa));
    return true;
  }
  function dong() { // thoát giữa chừng: câu vẫn chạy giờ; KC_AM_THANH.dung() = thôi đọc câu (module chung)
    if (bang.hidden) return;
    bang.hidden = true; document.body.classList.remove("d3DangHoi");
    try { if (window.KC_AM_THANH && window.KC_AM_THANH.dangDoc()) window.KC_AM_THANH.dung(); } catch (e) { /* thiếu module */ }
  }
  function huy() {
    daHuy = true;
    if (rafId) cancelAnimationFrame(rafId);
    removeEventListener("keydown", onKeyDown);
    dong();
    bang.remove();
  }
  function trangThai() {
    const t = bayGio(), co = !!(cauNay && !cauNay.ket);
    return { co, conGiay: co ? Math.max(0, (cauNay.han - t) / 1000) : 0, hoiChieu: Math.max(0, (hoiChieuDen - t) / 1000), mo: !bang.hidden, khoa: cauNay ? cauNay.khoa : khoa, dangLay };
  }
  return {
    mo, dong, huy, trangThai,
    moc: {
      cau: () => (cauNay ? { noiDung: cauNay.cau.noiDung, dapAn: cauNay.cau.dapAn.slice(), id: cauNay.cau.id, ket: cauNay.ket } : null),
      traLoi: i => bam(i),
      dapAnDung: () => (cauNay && window.__khoGia && window.__khoGia.dap ? window.__khoGia.dap(cauNay.cau.id) : null),
      soCau: () => soCau, soDung: () => soDung, het: () => { if (cauNay) cauNay.han = bayGio() - 1; }
    }
  };
}
// 02/12/2026 - BƯỚC: TC_D12C4c (tạo file); 22:xx (người dùng thử: bảng thay thanh dưới, ở tới hết trận, ✕ thoát; câu mới tự hiện)
// 03/12/2026 - BƯỚC: TC_D12C4d1 (khiXong trả maLuot (máy chủ kiểm câu trước khi nhận phép))
// 03/12/2026 - BƯỚC: TC_D12C4d2 (nguonRieng: câu phòng thủ của công trình khi lính đánh công trình; khiXong trả phepChon)
// 08/12/2026 - BƯỚC: TC_D12C5b (nguonRieng mở rộng: badge Công/Thủ .d3BhVai, conGiay câu cũ máy chủ, hoiChieu từ máy chủ, trả hieuUng/vaiTro trong khiXong; giữ nguyên 100% hành vi Thung Lũng)
