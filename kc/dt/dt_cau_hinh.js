// ================================================================
// FILE: dt/dt_cau_hinh.js
// CHỨC NĂNG: NẠP SỐ CÂN BẰNG của Đấu Trường Tri Thức = SỐ MẶC ĐỊNH (file JSON trong du_lieu/) + PHẦN QUẢN TRỊ ĐÃ SỬA
//            (Supabase, RPC kc_dt_cau_hinh_qt; trang Quản trị › Đấu Trường › Thông số, TC_D18A). Máy chủ Supabase trộn
//            cùng một luật (SQL kc_dt_tron) nên máy bé và máy chủ thấy cùng số.
//            Chưa có Supabase / mất mạng / chưa chạy SQL TC_D18A -> dùng số mặc định (game vẫn chạy).
// HÀM KHAI RA (goc.KC_DT_CAU_HINH):
//   tai(ten, url) -> Promise<json>   ten: "cau_hinh" | "cau_hinh_tran_dau" | "cau_hinh_trinh_do" | "cau_hinh_am_thanh" (TC_D05F); url: đường tới file mặc định
//   layPhanSua() -> Promise<{ ten: phần sửa }>  (hỏi máy chủ MỘT lần mỗi trang, chờ tối đa 5 giây)
//   gameDangMo() -> Promise<boolean>  (TC_D18B: false khi cau_hinh.hienLink === false)
//   chanNeuKhoa() -> Promise<boolean> (TC_D18B: khóa toàn bộ trang bằng màn hình khóa khi game đang ẩn)
//   tron(macDinh, sua) -> json        object trộn từng khoá (đệ quy); mảng / số / chữ: sua thay trọn
//   khac(macDinh, hienTai) -> phần sửa (chỉ các ô khác mặc định; undefined = không khác)
//   TEP: danh sách file quản trị sửa được (TC_D05C0a: + 3 file sổ tướng tuong / ky_nang / hieu_ung, đọc qua dt_tuong.js)
// Không đụng DOM: chạy được trong node (kiểm thử).
// BƯỚC: TC_D18A - NGÀY: 10/11/2026
// ================================================================
(function (goc) {
  "use strict";

  const TEP = ["cau_hinh", "cau_hinh_tran_dau", "cau_hinh_trinh_do", "cau_hinh_am_thanh", "tuong", "ky_nang", "hieu_ung"]; // TC_D05F: + âm thanh; TC_D05C0a: + sổ tướng
  const CHO_TOI_DA_MS = 5000;
  const laObj = v => v !== null && typeof v === "object" && !Array.isArray(v);

  function tron(a, b) {
    if (b === undefined || b === null) return a;
    if (!laObj(a) || !laObj(b)) return b;
    const kq = Object.assign({}, a);
    Object.keys(b).forEach(k => { kq[k] = tron(a[k], b[k]); });
    return kq;
  }

  function giong(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

  function khac(macDinh, hienTai) {
    if (laObj(macDinh) && laObj(hienTai)) {
      const kq = {};
      Object.keys(hienTai).forEach(k => {
        const d = khac(macDinh[k], hienTai[k]);
        if (d !== undefined) kq[k] = d;
      });
      return Object.keys(kq).length ? kq : undefined;
    }
    return giong(macDinh, hienTai) ? undefined : hienTai;
  }

  let hoaSua = null;
  function layPhanSua() {
    if (hoaSua) return hoaSua;
    const sb = goc.kcSupabaseClient || goc.supabaseClient;
    if (!sb || typeof sb.rpc !== "function") return (hoaSua = Promise.resolve({}));
    const hoi = Promise.resolve(sb.rpc("kc_dt_cau_hinh_qt")).then(kq => {
      const d = kq && !kq.error ? kq.data : null;
      return d && d.thanhCong && laObj(d.sua) ? d.sua : {};
    }).catch(() => ({}));
    const hetGio = new Promise(xong => setTimeout(() => xong({}), CHO_TOI_DA_MS));
    return (hoaSua = Promise.race([hoi, hetGio]));
  }

  function tai(ten, url) {
    const md = fetch(url, { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
    return Promise.all([md, layPhanSua()]).then(([m, sua]) => tron(m, sua[ten]));
  }

  function gameDangMo() {
    return layPhanSua().then(sua => !(sua && laObj(sua.cau_hinh) && sua.cau_hinh.hienLink === false));
  }

  function chanNeuKhoa() {
    return gameDangMo().then(mo => {
      if (mo) return false;
      if (typeof document !== "undefined" && document.body && !document.getElementById("dtManKhoaGame")) {
        Array.prototype.forEach.call(document.body.children, el => {
          el.setAttribute("aria-hidden", "true");
          el.inert = true;
          el.style.display = "none";
        });
        const man = document.createElement("div");
        man.id = "dtManKhoaGame";
        man.setAttribute("role", "alertdialog");
        man.setAttribute("aria-modal", "true");
        man.setAttribute("aria-labelledby", "dtKhoaTieuDe");
        man.style.cssText = "position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;background:linear-gradient(160deg,#14204a,#26377a);color:#fff6dc;font-family:'Be Vietnam Pro',system-ui,sans-serif;text-align:center;";
        man.innerHTML = '<div style="max-width:440px;width:100%;background:rgba(20,32,74,0.92);border:2px solid rgba(255,194,75,0.65);border-radius:20px;padding:28px 22px;box-shadow:0 16px 40px rgba(0,0,0,0.4);">'
          + '<div style="font-size:3rem;line-height:1.1;margin-bottom:10px;" aria-hidden="true">🔒</div>'
          + '<h1 id="dtKhoaTieuDe" style="margin:0 0 10px;font-family:\'Baloo 2\',system-ui,sans-serif;font-size:1.55rem;line-height:1.25;color:#ffc24b;">Đấu Trường Tri Thức đang tạm khóa</h1>'
          + '<p style="margin:0 0 20px;font-size:0.98rem;line-height:1.55;color:#dbe2ff;">Game hiện đang được ẩn trong Quản trị, link truy cập đã khóa cho mọi tài khoản.</p>'
          + '<a href="trochoi_NC.html" style="display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:10px 22px;border-radius:999px;background:#ffc24b;color:#4a2a00;font-weight:700;text-decoration:none;box-shadow:0 4px 0 #c48f00;">← Về trang Trò Chơi</a>'
          + '</div>';
        document.body.style.overflow = "hidden";
        document.body.style.background = "#14204a";
        document.body.appendChild(man);
      }
      return true;
    });
  }

  goc.KC_DT_CAU_HINH = { TEP, tai, layPhanSua, tron, khac, gameDangMo, chanNeuKhoa };
})(typeof window !== "undefined" ? window : globalThis);
// 21/11/2026 - BƯỚC: TC_D05F (thêm tệp cau_hinh_am_thanh)
// 25/11/2026 - BƯỚC: TC_D05C0a (thêm tệp sổ tướng: tuong, ky_nang, hieu_ung)
// 24/12/2026 21:37 - BƯỚC: TC_D18B (thêm gameDangMo, chanNeuKhoa: khóa link truy cập Đấu Trường cho mọi tài khoản)
