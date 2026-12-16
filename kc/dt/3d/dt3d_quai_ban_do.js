// ================================================================
// FILE: dt/3d/dt3d_quai_ban_do.js  (ES module) - PHẦN VẼ 3D: QUÁI TRÊN BẢN ĐỒ + VÀO TRẬN
// CHỨC NĂNG: Quái nhỏ lang thang trong Thung Lũng (lõi dt/dt_quai_ban_do.js, hình dt3d_quai.js):
//            - TC_D06C1: QUÁI CHUNG: danh sách quái do máy chủ giữ (vaoVung / layQuanh trả quai[]), mọi bé
//              trong vùng thấy cùng con quái ở cùng chỗ (vị trí tính từ bản ghi + giờ máy chủ)
//            - chỉ hiện khi đứng trong vùng SÁNG của bé; trên đầu có nhãn "Lv n" khung xanh / vàng / đỏ
//              (so với cấp Thủ lĩnh); không đi vào lãnh địa, không tới sát lều
//            - đang chọn Thủ lĩnh + chạm quái: máy chủ GIỮ quái cho bé (bé khác không đánh được con đó),
//              quái đứng lại, Thủ lĩnh tiến tới; tới gần (vaoTranCach) thì báo máy chủ vào trận và MÀN CHIẾN
//              ĐẤU mở phủ lên bản đồ (khung dt/thu_tran_dau.html?nhung=1, trận theo lượt TC_D05, câu hỏi theo
//              trình độ của bé); bản đồ thôi vẽ trong lúc đánh (dân làng vẫn làm)
//            - bé KHÁC đang đánh một quái: quái đứng yên quay về phía Thủ lĩnh bạn, chớp trắng + nảy theo nhịp
//              chém, nhãn "⚔️ Lv n"; Thủ lĩnh bạn (nếu thấy) đứng chém (động tác "danh"); chạm quái đó chỉ báo
//              "đang giao chiến với Thủ lĩnh của <bạn>"
//            - thắng / hòa: quái bỏ chạy (mọi bé thấy), mờ dần rồi mất, hoiSinhGiay sau máy chủ sinh quái mới;
//              thua: Thủ lĩnh về Lều nghỉ (thua.nghiGiay của cau_hinh_tran_dau.json, máy chủ giữ giờ hết nghỉ:
//              đổi máy vẫn nghỉ), nhãn "⛺ m:ss" trên đầu; rút lui giữa trận / thôi đi tới: thả quái, không phạt
//            - chạm quái khi chưa chọn Thủ lĩnh: chỉ báo tên + cấp
//            - mất mạng: vẫn đánh được quái đang thấy (máy chủ không trả lời thì giữ như đã giữ)
//            - TC_D06C2a QUÁI HUNG DỮ (máy chủ đánh dấu lúc sinh, khối quaiBanDo.hung): vòng đỏ dưới chân, nhãn "😠 Lv n"
//              nền đỏ sẫm. Thủ lĩnh rảnh (không đang tới / đánh quái, không nghỉ) vào tầm nhìn quái (hung.tamNhin) thì
//              Thủ lĩnh dừng, KÈN LỆNH (dt3d_am_thanh.js kenLenh), máy chủ khoá quái trạng thái "lao" (mọi bé thấy quái
//              lao tới), tới nơi thì màn chiến đấu tự mở, QUÁI ĐÁNH TRƯỚC (?quaiTruoc=1). Trong lúc quái lao bé cho Thủ
//              lĩnh chạy đi được: quái tới nơi không thấy Thủ lĩnh thì thả. Đánh / rút / thả xong con đó miễn hung.mienGiay giây.
//            - TC_D06C2b NÔNG DÂN ĐÁNH QUÁI (người dùng 04/11/2026): quái hung dữ thấy nông dân của bé (bé đang mở game) thì
//              KÈN LỆNH + lao vào, nông dân đứng lại; tới nơi thì nông dân TỰ ĐÁNH (dt/dt_dan_danh.js: đúng 50%, luật trận
//              dt_tran_dau.js, chỉ số theo tộc cau_hinh_tran_dau.json nongDan) ngay trên bản đồ (động tác chém, quái chớp, nhãn
//              "⚔️ ❤️ máu" trên đầu dân, tiếng chém / trúng khi cảnh nằm trong khung hình). Thanh dưới KHÔNG đổi (bé có thể đang
//              xem thứ khác); góc trên bên phải hiện nút ⚔️ (số trận): bấm là VÀO ĐIỀU KHIỂN trận đó (màn chiến đấu đánh tiếp
//              từ máu + lượt đang có; quái còn đang lao thì vào ngay khi quái tới). Chọn nông dân rồi chạm quái = sai dân đi đánh
//              (tới nơi mở màn chiến đấu). Thắng / hòa: quái bỏ chạy, dân làm tiếp việc cũ, máu còn lại máy chủ giữ (không tự hồi).
//              Thua: dân hết máu BỎ CHẠY khỏi bản đồ = mất hẳn người dân (cả đồ đang vác). Bé ra lệnh cho dân đang đánh đi chỗ
//              khác = rút lui (thả quái, giữ máu).
//            - TC_D06C2d (người dùng 05/11/2026): nút ⚔️ Đánh là BONG BÓNG TRÊN ĐẦU QUÁI (máy tính: rê chuột khi đang chọn người;
//              điện thoại: chạm quái -> bong bóng, chạm bong bóng mới đánh), ghi ai sẽ đánh (người đang chọn, không thì nông dân rảnh
//              gần nhất; không còn ở thanh dưới); từ 2 trận nông dân
//              trở lên, bấm ⚔️ góc trên phải hiện DANH SÁCH TRẬN (quái + nông dân, máu) để bé chọn trận vào điều khiển.
// HÀM KHAI RA:
//   taoQuaiBanDo(the) -> Promise<{ trung(tia) -> { q, kc } | null, cham(q, hinhDangChon), moc }>
//     the = { ctx, lang, diaHinh, banDo, cauHinh, cam, suong?, laLanhDia?(x, y), dvTl, hTl, be: { ten, hoSo, lop },
//             mayChu (dt_may_chu.js / dt_may_chu_sb.js: gio, quaiGiu, quaiDanh, quaiKet),
//             vung ({ quanhDau, ngheQuanh, tlBan, hoiLai } của dt3d_vung.js), lop (DOM phủ cảnh), baoGoiY(chu),
//             (TC_D06D) khiXem(fn): chạm quái -> thanh dưới đọc fn() lấy thông số + nút ⚔️ Đánh; chonTl(): chọn Thủ lĩnh;
//             (TC_D06C2d) dangChon(): người đang chọn -> nút ⚔️ Đánh sai nông dân (đang chọn / rảnh gần nhất), không phải Thủ lĩnh }
//     trả thêm conNghi() (ms còn nghỉ), dongHo(ms) cho thông số Thủ lĩnh ở thanh dưới
//     TC_D06D6: chiSoTl() -> { hp, toiDa, cong, thu, nhanh, phap } (cau_hinh_tran_dau.json thuLinh[tộc] + phần Quản trị sửa:
//       str, def, agi, int); máu = dvTl.mau (bị trụ / quái đánh còn lại, null = đầy); đang nghỉ thì hồi dần theo giờ nghỉ
//       (thua.nghiGiay), hết nghỉ là đầy
//   dt3d_dieu_khien.js gọi trung / cham qua ui.trungQuai / ui.chamQuai.
// LUẬT NỐI: lõi KC_DT_QUAI_BAN_DO, KC_DT_LUOI, KC_DT_BAN_DO (SANG); lang.lenhDi; ctx.nghiVe (dt3d_canh.js).
//   TC_D06C2b: the thêm boNv (bộ vẽ nhân vật: dân bỏ chạy), boChon(dv) (bỏ chọn dân vừa mất); trả thêm mauDan(dv) ->
//     { hp, toiDa } cho thông số nông dân ở thanh dưới; moc thêm danDs(), vaoDan(idDv), laoDan(idQuai, idDv).
//   TC_D06C4: the thêm capNhatKho() (vẽ lại thanh tài nguyên), oKho(ma) -> ô tài nguyên trên thanh (đồ rơi bay tới). Thắng quái gọi
//     mayChu.quaiThang (máy chủ gieo đồ) thay quaiKet "be"; đồ nằm trên đất, nông dân ra nhặt (dt3d_do_roi.js); xem quái thấy "🎁 Có thể rơi".
//   TC_D06C7a (07/11/2026, lỗi quái vượt hàng rào): quái không bước lên ô cổng; tránh cả lãnh địa máy chủ gửi (the.laLanhDia);
//     quái đã có mà bị rào kín thì sống bình thường trong vùng rào (không ra được); bỏ chạy / lao dừng ở chân rào (lõi diThangDuoc).
// BƯỚC: TC_D06C7a (07/11/2026: rào kín an toàn); TC_D06C4 (06/11/2026: quái rơi đồ); TC_D06F (05/11/2026: trang ẩn thì quái hung không lao); TC_D06A; TC_D06C1 (quái chung trên máy chủ, thấy bạn đánh quái, giờ nghỉ ở máy chủ); TC_D06C2a (quái hung dữ); TC_D06C2b (nông dân đánh quái)
// NGÀY: 30/10/2026; 30/10/2026 17:30; 04/11/2026; 04/11/2026 23:xx; 25/11/2026 (TC_D06D2: trung trả thêm vat; the.am bộ tiếng chung)
// ================================================================
import * as THREE from "three";
import { taoQuai3d } from "./dt3d_quai.js";
import { NHIP_DANH } from "./dt3d_nhan_vat.js";
import { taoAmThanh } from "./dt3d_am_thanh.js";
import { taoDoRoi } from "./dt3d_do_roi.js"; // TC_D06C4
import { taoMuiTenBay } from "./dt3d_mui_ten.js"; // TC_D12C4b: mũi tên bay của cung binh
import { taoBangTran } from "./dt3d_bang_tran.js"; // TC_D12C4c: bảng hỏi đáp khi quân đang đánh
import { taoPhepBanDo } from "./dt3d_phep.js";    // TC_D12C4c: hình phép của Thủ lĩnh / hư ảnh

const QB = window.KC_DT_QUAI_BAN_DO, LUOI = window.KC_DT_LUOI, BD = window.KC_DT_BAN_DO;
const QU = window.KC_DT_QUAI, DD = window.KC_DT_DAN_DANH; // TC_D06C2b: nông dân tự đánh (trang phải nạp dt_quai.js, dt_tran_dau.js, dt_dan_danh.js)
const CAO_QUAI = 0.95; // quái trên bản đồ cao chừng này (ô), thấp hơn Thủ lĩnh
const CHU_QUAI = { slime_so: () => String(1 + Math.floor(Math.random() * 9)), nam_chu_cai: () => "ABCDEFGHKLMNPRST"[Math.floor(Math.random() * 16)], dom_dom: () => "?" };
const DAU_MAU = { xanh: "🟢", vang: "🟡", do: "🔴" };
const LOI_DUNG = { dang_danh: 1, quai_mat: 1, dang_nghi: 1 }; // máy chủ từ chối thật (khác lỗi mạng: vẫn đánh trên máy)

export async function taoQuaiBanDo(the) {
  const { ctx, lang, diaHinh, cauHinh, cam, suong, dvTl, hTl, be, mayChu, vung } = the;
  const ch = cauHinh.quaiBanDo;
  const urlTran = new URL("../du_lieu/cau_hinh_tran_dau.json", import.meta.url); // TC_D18A: + phần quản trị đã sửa
  const chTran = await (window.KC_DT_CAU_HINH ? window.KC_DT_CAU_HINH.tai("cau_hinh_tran_dau", urlTran)
    : fetch(urlTran, { cache: "no-cache" }).then(r => r.json()));
  const canvas = ctx.renderer.domElement;
  const ten = be.ten || "khach", tenMinh = String(ten).trim().toLowerCase();
  const gio = () => mayChu.gio();

  // ---------- bản ghi máy chủ ----------
  const ghi = new Map();    // id -> bản ghi { id, ma, lv, x, z, hat, sinhLuc, khoa, chay }
  const moiDung = new Map(); // id -> lúc (Date.now) bé vừa giữ / thả / đánh xong: lần hỏi lại gửi đi trước đó có thể cũ hơn
  let nghiDen = vung.quanhDau.nghiDen || 0;
  let dangToi = null;   // bản ghi quái Thủ lĩnh đang tiến tới
  let trongTran = null; // { r, khung, fr, ket, nghiGiay }
  // TC_D06C2a: quái hung dữ
  const hung = ch.hung || null;
  const mien = new Map(); // id quái -> Date.now() hết miễn: vừa đánh / rút / thả thì con đó chưa lao lại ngay
  const datMien = id => { if (hung) mien.set(id, Date.now() + hung.mienGiay * 1000); };
  let am = null; // bộ tiếng (kèn lệnh); tạo một lần, mở ở lần chạm đầu
  try { am = the.am || taoAmThanh(); } catch (e) { am = null; } // TC_D06D2: the.am = bộ tiếng chung của trang
  let soLao = 0; // số lần quái lao vào Thủ lĩnh (kịch bản thử Chrome đọc)
  const danh = new Map(); // TC_D06C2b: id nông dân -> trận của nông dân { dv, r, giai: "toi" | "lao" | "danh" | "be", td, nhan, ... }
  const doi = new Map(); // TC_D12C4b: id quái -> đội lính đang đánh (mục QUÂN ĐÁNH QUÁI cuối file)
  const giuTren = id => (dangToi && dangToi.id === id) || (trongTran && trongTran.r.id === id) || [...danh.values()].some(f => f.r.id === id)
    || doi.has(id); // TC_D12C4b: quân đang đánh con này
  function nhanDs(ds) {
    const con = new Set(), bay = Date.now(), cu = (ch.buGiay + cauHinh.banDo.chuKyGui * 2) * 1000;
    for (const r of ds || []) {
      con.add(r.id);
      const cuCucBo = ghi.get(r.id);
      // Chỉ giữ bản ghi cục bộ khi chính bé đang giữ quái; khóa của bé khác phải
      // được nhận ngay, nếu không trạng thái "đang giao chiến" bị che mất sau lần chạm.
      if (giuTren(r.id) || (bay - (moiDung.get(r.id) || 0) < cu
        && cuCucBo && cuCucBo.khoa && cuCucBo.khoa.ten === tenMinh && !r.khoa)) continue;
      ghi.set(r.id, r);
    }
    for (const id of [...ghi.keys()]) if (!con.has(id) && !giuTren(id) && bay - (moiDung.get(id) || 0) >= cu) ghi.delete(id);
  }
  nhanDs(vung.quanhDau.quai);
  vung.ngheQuanh(q => { nhanDs(q.quai); if (Number.isFinite(q.nghiDen)) nghiDen = q.nghiDen; });
  const dung = id => moiDung.set(id, Date.now());

  // ---------- lõi ----------
  const leuGan = (x, y) => lang.congTrinh.some(c => c.loai === "leu" && Math.hypot(c.x + c.rong / 2 - x - 0.5, c.y + c.sau / 2 - y - 0.5) < ch.khongGanLeu);
  // TC_D06C7a: quái không bước lên ô cổng (ô cổng không chặn lưới để người qua; quái đứng trên cổng trông như vượt rào).
  // Quái ngoài rào không vào lãnh địa của ai. Quái có chỗ ở nằm TRONG lãnh địa (đã có trước khi rào khép kín) vẫn sống bình
  // thường (người dùng 07/11/2026: "Quái đang tồn tại mà bị rào kín thì vẫn tồn tại bình thường, chỉ không xuất hiện mới"):
  // đi lại trong vùng rào, không qua tường / cổng ra ngoài.
  const diDuocNha = (x, y) => LUOI.diDuoc(lang.luoi, x, y) && lang.chuCong(x, y) === null && !lang.ruongTaiO(x, y) && !leuGan(x, y);
  const laLd = (x, y) => !!(the.laLanhDia && the.laLanhDia(x, y));
  const diDuoc = (x, y) => diDuocNha(x, y) && !laLd(x, y);
  const diDuocCua = r => (laLd(Math.floor(r.x), Math.floor(r.z)) ? diDuocNha : diDuoc);
  const viTri = r => QB.viTri(ch, r, gio(), diDuocCua(r));
  const tenLoai = ma => (chTran.quai.loai[ma] || {}).ten || ma;
  // TC_D06C4: bảng rơi đồ (máy chủ thật: bảng Supabase; không đọc được thì số mặc định du_lieu/roi_do.json)
  const RD = window.KC_DT_ROI_DO;
  let bangRoi = null;
  (mayChu.bangRoiDo ? mayChu.bangRoiDo() : Promise.resolve(null)).then(kq => kq && kq.ok ? kq : null).catch(() => null)
    .then(kq => kq || fetch(new URL("../du_lieu/roi_do.json", import.meta.url), { cache: "no-cache" }).then(r => r.json()).catch(() => null))
    .then(b => { bangRoi = b; });
  const coTheRoi = ma => RD && bangRoi ? RD.oRoi(bangRoi, ma).map(o => RD.bieuTuong(bangRoi, o[0])).filter((b, i, a) => a.indexOf(b) === i).join("") : "";
  const capTl = () => ch.capThuLinh;
  const mau = r => QB.mauKhung(ch, r.lv, capTl());
  const cuaBan = r => r.khoa && r.khoa.ten !== tenMinh;

  // ---------- hình ----------
  const hinh = new Map(); // id -> { khoa (id:sinhLuc: quái sinh lại cùng id là hình mới), q3, vo, trung, nhan, chu, mo }
  const hinhTrung = new THREE.CylinderGeometry(0.55, 0.55, 1.2, 8).translate(0, 0.6, 0);
  const vlTrung = new THREE.MeshBasicMaterial({ visible: false });
  function taoHinh(r) {
    const q3 = taoQuai3d(r.ma, { nhe: ctx.nhe });
    q3.nhom.scale.setScalar(CAO_QUAI / q3.cao);
    const chu = CHU_QUAI[r.ma] ? CHU_QUAI[r.ma]() : ""; if (chu) q3.datChu(chu);
    const vo = new THREE.Group(); vo.add(q3.nhom);
    const trung = new THREE.Mesh(hinhTrung, vlTrung); trung.userData.id = r.id; vo.add(trung);
    if (r.hung) { // TC_D06C2a: vòng đỏ dưới chân quái hung dữ
      const vong = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.86, 32).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.85, depthWrite: false }));
      vong.position.y = 0.04; vong.renderOrder = 2; vo.add(vong);
    }
    ctx.canh.add(vo);
    const nhan = document.createElement("div"); nhan.className = "d3LvQuai"; nhan.hidden = true;
    if (r.hung) nhan.dataset.hung = "1";
    the.lop.appendChild(nhan);
    const h = { khoa: r.id + ":" + r.sinhLuc, q3, vo, trung, nhan, chu, mo: 1, nhat: -1 };
    hinh.set(r.id, h);
    return h;
  }
  function xoaHinh(id) {
    const h = hinh.get(id); if (!h) return;
    ctx.canh.remove(h.vo); h.nhan.remove(); hinh.delete(id);
    h.vo.traverse(o => { if (o.isMesh && o.geometry !== hinhTrung) { o.geometry.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); } });
  }
  const thay = p => !suong || suong.muc(Math.floor(p.x), Math.floor(p.z)) === BD.SANG;

  // nhãn "⛺ m:ss" trên đầu Thủ lĩnh khi đang nghỉ
  const nhanNghi = document.createElement("div"); nhanNghi.className = "d3NghiTl"; nhanNghi.hidden = true; the.lop.appendChild(nhanNghi);
  const conNghi = () => Math.max(0, nghiDen - gio());
  const dongHo = ms => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };

  const vt = new THREE.Vector3();
  const raManHinh = (x, y, z) => { vt.set(x, y, z).project(cam.camera); return [(vt.x + 1) / 2 * canvas.clientWidth, (1 - vt.y) / 2 * canvas.clientHeight, vt.z < 1]; };
  const datNhan = (el, x, y, z) => { const [sx, sy, truoc] = raManHinh(x, y, z); el.hidden = !truoc; el.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -100%)`; };

  // ---------- đánh quái ----------
  function giuQuai(r, p, lao) { // lao (TC_D06C2a): quái hung dữ tự lao tới p
    r.khoa = { ten: tenMinh, x: p.x, z: p.z, trang: lao ? "lao" : "toi", luc: gio() }; dung(r.id);
    mayChu.quaiGiu(ten, r.id, p.x, p.z, !!lao).then(kq => {
      if (kq.ok) { if (r.khoa && kq.quai && kq.quai.khoa) r.khoa = kq.quai.khoa; return; }
      if (!LOI_DUNG[kq.ma]) return; // lỗi mạng: đánh trên máy như đã giữ
      r.khoa = null;
      if (kq.ma === "quai_mat") ghi.delete(r.id);
      if (kq.ma === "dang_nghi" && Number.isFinite(kq.nghiDen)) nghiDen = kq.nghiDen;
      if (kq.ma === "dang_danh" && kq.chu) r.khoa = { ten: kq.chu, x: p.x, z: p.z, trang: "danh", luc: gio() };
      if (dangToi === r && !trongTran) { dangToi = null; dungTl(); }
      if (trongTran && trongTran.r === r) return; // đã vào trận trên máy (máy chủ chậm): đánh nốt
      the.baoGoiY(kq.ma === "dang_danh" ? "⚔️ " + tenLoai(r.ma) + " đang giao chiến với Thủ lĩnh của " + kq.chu + "."
        : kq.ma === "dang_nghi" ? "⛺ " + dvTl.ten + " đang nghỉ ở Lều · còn " + dongHo(conNghi()) : "💨 " + tenLoai(r.ma) + " đã chạy mất rồi.");
    });
  }
  function thaQuai(r, ket, giuKetNoi) { // ket: "tha" | "rut"
    if (r.khoa && r.khoa.ten === tenMinh) r.khoa = null;
    dung(r.id); datMien(r.id);
    mayChu.quaiKet(ten, r.id, ket || "tha", null, giuKetNoi);
  }

  // TC_D06D: thông số quái cho ô "đang xem" ở thanh dưới (null: quái đã chạy / mất -> thanh về người đang chọn)
  const SUC = { xanh: "Yếu hơn Thủ lĩnh", vang: "Ngang sức Thủ lĩnh", do: "Mạnh hơn Thủ lĩnh" };
  function thongTin(r) {
    const p = viTri(r);
    if (!ghi.has(r.id) || p.mat || p.trangThai === "chay") return null;
    const roiCo = coTheRoi(r.ma); // TC_D06C4
    const tt = { anh: r.hung ? "😠" : "👾", ten: tenLoai(r.ma) + " · Lv " + r.lv, dong: DAU_MAU[mau(r)] + " " + SUC[mau(r)] + (roiCo ? " · 🎁 " + roiCo : ""), nut: [] };
    if (cuaBan(r)) tt.phu = "⚔️ Đang giao chiến với Thủ lĩnh của " + r.khoa.ten;
    else if (coQuan && doi.has(r.id)) { const f = doi.get(r.id), m = f.td.hp(); tt.phu = "⚔️ " + chuQuan([...f.linh.keys()]) + " · ❤️ " + Math.ceil(m.quai) + "/" + Math.round(m.quaiToiDa); } // TC_D12C4b
    else if (danCuaQuai(r)) tt.phu = "⚔️ Đang giao chiến với " + danCuaQuai(r).dv.ten; // TC_D06C2b
    else if (dangToi === r && r.khoa && r.khoa.trang === "lao") tt.phu = "😠 Đang lao vào " + dvTl.ten + "!";
    else if (dangToi === r) tt.phu = "⚔️ " + dvTl.ten + " đang tiến tới";
    else if (conNghi() > 0) tt.phu = "⛺ " + dvTl.ten + " đang nghỉ · còn " + dongHo(conNghi());
    else {
      tt.phu = r.hung ? "😠 Hung dữ: thấy người là lao tới" : "Đang lang thang";
      // TC_D06C2d (người dùng 05/11/2026): nút ⚔️ Đánh nằm TRÊN ĐẦU QUÁI (bong bóng, xem moDau), không ở thanh dưới
    }
    return tt;
  }

  // TC_D06C2d: nông dân đi đánh khi bấm ⚔️ Đánh: người đang chọn (nếu là nông dân của bé, không đang đánh), không thì nông dân
  // không đang đánh gần quái nhất; null = làng chưa có nông dân rảnh
  function danDiDanhQuai(r) {
    const c = the.dangChon && the.dangChon();
    const ranh = d => !danh.has(d.id) && d.trangThai !== "danh" && !d.chay;
    if (c && c.vaiTro === "nong_dan" && !c.dv.laBan && c.dv.idMayChu != null && ranh(c.dv)) return c.dv;
    const p = viTri(r);
    let tot = null, kc = Infinity;
    for (const d of dsDanMinh()) { if (!ranh(d)) continue; const k = Math.hypot(d.x - p.x, d.z - p.z); if (k < kc) { kc = k; tot = d; } }
    return tot;
  }

  // ===== TC_D06C2d: BONG BÓNG "⚔️ Đánh" TRÊN ĐẦU QUÁI (người dùng 05/11/2026) =====
  // Máy tính: đang chọn Thủ lĩnh / nông dân của bé (sau này cả lính), rê chuột tới quái -> bong bóng hiện trên đầu quái; bấm quái
  //   hoặc bong bóng = người đang chọn đánh. Không chọn ai: bấm quái = chọn quái, thông số ở thanh dưới (không bong bóng).
  // Điện thoại (không rê được), đang chọn người: chạm quái KHÔNG đánh ngay (tránh chạm nhầm khi kéo bản đồ) -> bong bóng hiện trên đầu quái
  //   ghi ai sẽ đánh; chạm bong bóng = đánh. Chạm chỗ khác / quái chạy / quái đã có người đánh -> bong bóng tắt.
  // Ai đánh: đang chọn Thủ lĩnh -> Thủ lĩnh; đang chọn nông dân (rảnh) -> người đó; không chọn ai -> nông dân rảnh gần quái nhất,
  //   làng chưa có nông dân thì Thủ lĩnh (người dùng 05/11/2026: "Vào trận chiến thì nông dân chiến chứ không phải thủ lĩnh").
  const quanChon = () => (coQuan && the.quanDs ? the.quanDs().map(h => h.dv) : []); // TC_D12C4b: lính đang chọn
  function aiDanh(r) {
    const q = quanChon();
    if (q.length) return { quan: q, ten: chuQuan(q) }; // TC_D12C4b: đang chọn lính -> lính đánh
    const c = the.dangChon && the.dangChon();
    if (c && !c.dv.laBan && c.vaiTro === "thu_linh") return { tl: true, ten: dvTl.ten };
    const d = danDiDanhQuai(r);
    return d ? { dv: d, ten: d.ten } : { tl: true, ten: dvTl.ten };
  }
  function danhBang(r, ai) {
    if (ai.quan) { lenhDanh(r, ai.quan); return; } // TC_D12C4b
    if (ai.tl) { if (the.chonTl) the.chonTl(); cham(r, { vaiTro: "thu_linh" }); }
    else cham(r, { vaiTro: "nong_dan", dv: ai.dv });
  }
  const coTheDanh = r => { const p = viTri(r); return ghi.has(r.id) && !p.mat && p.trangThai !== "chay" && !trongTran && thay(p)
    && (!r.khoa || (quanChon().length > 0 && r.khoa.ten === tenMinh && (doi.has(r.id) || !!danCuaQuai(r)))); }; // TC_D12C4b: lính vào cùng đội / đỡ nông dân
  const nutDau = document.createElement("button");
  nutDau.type = "button"; nutDau.className = "d3DanhDau"; nutDau.hidden = true;
  document.body.appendChild(nutDau);
  let dau = null, dauAn = 0; // dau = { r, re: true (rê chuột) | false (chạm) }
  function moDau(r, re) {
    if (!coTheDanh(r)) { anDau(); return; }
    dau = { r, re }; dauAn = 0; veDau();
  }
  function anDau() { dau = null; if (!nutDau.hidden) nutDau.hidden = true; }
  function veDau() {
    if (!dau) return;
    const r = dau.r, h = hinh.get(r.id);
    if (!coTheDanh(r) || !h || !h.vo.visible) { anDau(); return; }
    const ai = aiDanh(r), chu = '⚔️ Đánh<small>' + (ai.quan ? "" : ai.tl ? "👑 " : "🧑‍🌾 ") + ai.ten + "</small>"; // TC_D12C4b: "🪖 n lính"
    if (nutDau.dataset.chu !== chu) { nutDau.dataset.chu = chu; nutDau.innerHTML = chu; nutDau.setAttribute("aria-label", ai.ten + " đánh " + tenLoai(r.ma) + " Lv " + r.lv); }
    const p = h.vo.position, [sx, sy, truoc] = raManHinh(p.x, p.y + CAO_QUAI + 0.95, p.z);
    nutDau.hidden = !truoc;
    nutDau.style.transform = `translate(${Math.round(sx)}px, ${Math.round(sy)}px) translate(-50%, -100%)`;
  }
  nutDau.addEventListener("pointerdown", e => e.stopPropagation());
  nutDau.addEventListener("click", e => {
    e.stopPropagation();
    if (!dau) return;
    const r = dau.r, ai = aiDanh(r);
    anDau();
    if (coTheDanh(r)) danhBang(r, ai);
  });
  nutDau.addEventListener("pointerenter", () => { if (dau) dauAn = 0; });
  nutDau.addEventListener("pointerleave", e => { if (dau && dau.re && e.pointerType === "mouse") dauAn = performance.now() + 350; });
  canvas.addEventListener("pointerdown", e => { if (dau && !(dau.re && e.pointerType === "mouse")) anDau(); });
  // rê chuột: chỉ khi đang chọn người của bé
  const tiaRe = new THREE.Raycaster(), diemRe = new THREE.Vector2();
  canvas.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse" || e.buttons || trongTran) return;
    const c = the.dangChon && the.dangChon();
    if ((!c || c.dv.laBan) && !quanChon().length) { if (dau && dau.re) anDau(); return; } // TC_D12C4b: cả khi đang chọn lính
    const b = canvas.getBoundingClientRect();
    diemRe.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    tiaRe.setFromCamera(diemRe, cam.camera);
    const k = trung(tiaRe);
    if (k && coTheDanh(k.q)) { canvas.style.cursor = "crosshair"; if (!dau || dau.r !== k.q) moDau(k.q, true); else dauAn = 0; }
    else { canvas.style.cursor = ""; if (dau && dau.re && !dauAn) dauAn = performance.now() + 350; } // rời quái: chờ chút để kịp đưa chuột lên bong bóng
  });
  ctx.moiKhung(() => { if (dau && dauAn && performance.now() > dauAn) anDau(); else veDau(); });

  // Chạm / bấm quái từ dt3d_dieu_khien.js (e = sự kiện con trỏ): chuột + đang chọn người -> đánh ngay; còn lại -> xem + bong bóng
  // Không chọn người của bé (người dùng 05/11/2026): bấm quái = chọn quái, thông tin ở thanh dưới, không có bong bóng.
  function chamUi(r, chonH, e) {
    const laChuot = !e || e.pointerType === "mouse", q = quanChon(), coNguoi = !!(chonH && !chonH.dv.laBan) || q.length > 0;
    if (!coNguoi) { anDau(); cham(r, null); return; }
    if (laChuot && q.length) { anDau(); if (the.khiXem) the.khiXem(() => thongTin(r)); lenhDanh(r, q); return; } // TC_D12C4b: lính đánh ngay
    if (laChuot) { anDau(); cham(r, chonH); return; }
    cham(r, null); // điện thoại: xem quái + bong bóng, chạm bong bóng mới đánh
    moDau(r, false);
  }

  function cham(r, chonH) {
    if (trongTran) return;
    const p = viTri(r);
    if (p.mat || p.trangThai === "chay") return;
    if (the.khiXem) the.khiXem(() => thongTin(r)); // TC_D06D
    const hq = hinh.get(r.id); if (hq && the.den) the.den(hq.vo); // TC_D06C2e: đèn chiếu quái đang chọn
    const nhan = DAU_MAU[mau(r)] + " " + tenLoai(r.ma) + " · Lv " + r.lv;
    if (cuaBan(r)) { the.baoGoiY("⚔️ " + nhan + " đang giao chiến với Thủ lĩnh của " + r.khoa.ten + "."); return; }
    const fq = danCuaQuai(r); // TC_D06C2b
    if (fq) { the.baoGoiY("⚔️ " + nhan + " đang giao chiến với " + fq.dv.ten + "."); return; }
    if (chonH && chonH.vaiTro === "nong_dan" && !chonH.dv.laBan) { danDiDanh(r, chonH.dv, p, nhan); return; } // TC_D06C2b: sai dân đi đánh
    if (!chonH || chonH.vaiTro !== "thu_linh") { the.baoGoiY(nhan); return; }
    if (conNghi() > 0) { the.baoGoiY("⛺ " + dvTl.ten + " đang nghỉ ở Lều · còn " + dongHo(conNghi())); return; }
    if (dangToi && dangToi !== r) thaQuai(dangToi);
    if (!(r.khoa && r.khoa.ten === tenMinh)) giuQuai(r, p);
    dangToi = r;
    const k = r.khoa;
    if (Math.hypot(dvTl.x - k.x, dvTl.z - k.z) <= ch.vaoTranCach) return; // đã đứng sát: khung sau vào trận
    if (!lang.lenhDi(dvTl, { x: Math.floor(k.x), y: Math.floor(k.z) })) { thaQuai(r); dangToi = null; the.baoGoiY("❌ Chỗ đó chưa tới được."); return; }
    the.baoGoiY("⚔️ " + dvTl.ten + " tiến về " + nhan);
  }

  function dungTl() { // dừng Thủ lĩnh tại chỗ (gửi lệnh đi tới ô đang đứng để máy chủ nhớ đúng chỗ)
    lang.lenhDi(dvTl, { x: Math.floor(dvTl.x), y: Math.floor(dvTl.z) });
    dvTl.duong.length = 0;
  }

  // Báo máy chủ vào trận (bé khác thấy đánh nhau). Thủ lĩnh trên máy chủ còn cách xa (lệnh vừa gửi chưa tới): thử lại
  function baoDanh(r, lan) {
    mayChu.quaiDanh(ten, r.id).then(kq => {
      if (kq.ok || !trongTran || trongTran.r !== r) return;
      if (kq.ma === "xa_qua" && lan < 3) setTimeout(() => baoDanh(r, lan + 1), 2000);
    });
  }
  function moTran(r) {
    dangToi = null;
    dungTl();
    const k = r.khoa, quaiTruoc = k.trang === "lao"; // TC_D06C2a: quái lao vào thì quái đánh trước
    dvTl.huongMuon = Math.atan2(k.x - dvTl.x, k.z - dvTl.z);
    k.trang = "danh"; dung(r.id);
    baoDanh(r, 0);
    const h = hinh.get(r.id);
    const ts = new URLSearchParams({ nhung: "1", quai: r.ma, lv: String(r.lv), cl: be.hoSo.chungLoai || "nhan", gioi: be.hoSo.gioi || "nam",
      doi: be.thoiKy || "do_da", // TC_D05C0a: đời -> sổ tướng chọn mẫu Thủ lĩnh
      lop: String(be.lop || 2), ten: be.ten || "", tl: dvTl.ten || "", chu: (h && h.chu) || "" });
    if (mayChu.laThachDau && mayChu.monTran) ts.set("mon", mayChu.monTran);
    if (quaiTruoc) ts.set("quaiTruoc", "1");
    if (dvTl.mau != null) ts.set("hp", String(dvTl.mau)); // TC_D06C2g: máu Thủ lĩnh còn lại (không tự hồi)
    const khung = document.createElement("div"); khung.className = "d3Tran";
    const fr = document.createElement("iframe");
    fr.title = "Trận đấu"; fr.allow = "autoplay"; fr.src = new URL("../thu_tran_dau.html?" + ts, import.meta.url).href;
    khung.appendChild(fr); document.body.appendChild(khung);
    trongTran = { r, khung, fr, ket: undefined };
    ctx.nghiVe = true; // bản đồ thôi vẽ, lõi làng vẫn chạy
    fr.focus();
  }

  // thang: "be" | "quai" | null (hòa) | undefined (rút lui)
  function ghiKet(thang, nghiGiay) {
    if (!trongTran || trongTran.ket !== undefined) return;
    trongTran.ket = thang;
    trongTran.nghiGiay = Math.max(0, Number.isFinite(nghiGiay) ? nghiGiay : chTran.thua.nghiGiay);
    if (thang === "quai") nghiDen = gio() + trongTran.nghiGiay * 1000;
  }
  function dongTran() {
    if (!trongTran) return;
    const { r, khung, ket, nghiGiay } = trongTran;
    if (trongTran.dan) { const f = trongTran.dan, hp = trongTran.hpBe; trongTran = null; khung.remove(); ctx.nghiVe = false; xongDanDieuKhien(f, ket, hp); return; } // TC_D06C2b
    const trongTran0Hp = trongTran.hpBe; // TC_D06C2g
    trongTran = null; khung.remove(); ctx.nghiVe = false;
    const ten2 = tenLoai(r.ma), k = r.khoa || { x: r.x, z: r.z };
    dung(r.id); datMien(r.id);
    if (ket === "be" || ket === null) {
      r.chay = { x: k.x, z: k.z, huong: Math.atan2(k.x - dvTl.x, k.z - dvTl.z), luc: gio() }; r.khoa = null;
      const hp = trongTran0Hp; if (Number.isFinite(hp)) dvTl.mau = hp; // TC_D06C2g: máu Thủ lĩnh giữ nguyên sau trận
      const dan = Number.isFinite(hp) ? { mau: hp } : null;
      const loiBao = (ket === "be" ? "🏆 Thắng · " : "🤝 Hòa · ") + ten2 + " bỏ chạy";
      if (ket === "be" && mayChu.quaiThang) mayChu.quaiThang(ten, r.id, dan).then(kq => nhanRoi(kq, loiBao)); // TC_D06C4: đồ rơi trên đất
      else mayChu.quaiKet(ten, r.id, ket === "be" ? "be" : "hoa", null, false, dan);
      the.baoGoiY(loiBao);
    } else if (ket === "quai") {
      r.khoa = null; dvTl.mau = null; // TC_D06C2g: thua -> nghỉ ở Lều, nghỉ xong đủ máu
      mayChu.quaiKet(ten, r.id, "quai", nghiGiay).then(kq => { if (kq.ok && Number.isFinite(kq.nghiDen)) nghiDen = kq.nghiDen; });
      const l = lang.leu;
      if (l) lang.lenhDi(dvTl, { x: Math.floor(l.x), y: l.ct.y + l.ct.sau }); // trước cửa Lều
      the.baoGoiY("⛺ " + dvTl.ten + (l ? " về Lều nghỉ · " : " nghỉ · ") + dongHo(conNghi()));
    } else {
      if (Number.isFinite(trongTran0Hp)) { // TC_D06C2g: rút lui vẫn giữ máu đã mất
        dvTl.mau = Math.min(trongTran0Hp, dvTl.mau == null ? Infinity : dvTl.mau);
        mayChu.quaiKet(ten, -1, "tha", null, false, { mau: dvTl.mau });
      }
      thaQuai(r, "rut"); the.baoGoiY("🏃 " + dvTl.ten + " rút lui");
    }
  }
  const onMsg = e => {
    if (!trongTran || e.source !== trongTran.fr.contentWindow || !e.data) return;
    if (Number.isFinite(e.data.hpBe)) trongTran.hpBe = e.data.hpBe; // TC_D06C2b: máu nông dân lúc kết / rút
    if (e.data.loai === "dt-tran-ket") ghiKet(e.data.thang, e.data.nghiGiay);
    else if (e.data.loai === "dt-tran-dong") dongTran();
  };
  window.addEventListener("message", onMsg);
  // rời trang giữa lúc đang tới / đang đánh: thả quái cho bạn khác (gửi kiểu giữ kết nối)
  const onPageHide1 = () => {
    const r = trongTran && !trongTran.dan ? trongTran.r : dangToi;
    if (r && r.khoa && r.khoa.ten === tenMinh && !r.khoa.dv) mayChu.quaiKet(ten, r.id, "rut", null, true);
    for (const f of danh.values()) mayChu.quaiKet(ten, f.r.id, "rut", null, true, { dv: f.dv.idMayChu, mau: mauHienTai(f) }); // TC_D06C2b
  };
  addEventListener("pagehide", onPageHide1);

  // ---------- mỗi khung ----------
  const tlDangDanh = new Set(); // người của bạn (Thủ lĩnh / nông dân, TC_D06C2b) đang được vẽ đánh quái
  ctx.moiKhung((dt, t) => {
    // tiến tới quái: đủ gần thì vào trận; Thủ lĩnh dừng / đổi hướng khác thì thôi (thả quái)
    if (dangToi && !trongTran) {
      const r = dangToi, k = r.khoa, c = dvTl.duong[dvTl.duong.length - 1];
      if (!k || k.ten !== tenMinh) dangToi = null;
      else if (k.trang === "lao") { // TC_D06C2a: quái hung dữ đang lao tới: tới nơi mà Thủ lĩnh còn đứng gần thì vào trận
        if (viTri(r).trangThai !== "lao") {
          if (Math.hypot(dvTl.x - k.x, dvTl.z - k.z) <= ch.vaoTranCach) moTran(r);
          else { thaQuai(r); dangToi = null; the.baoGoiY("🏃 " + dvTl.ten + " đã thoát khỏi " + tenLoai(r.ma) + "!"); }
        }
      }
      else if (Math.hypot(dvTl.x - k.x, dvTl.z - k.z) <= ch.vaoTranCach) moTran(r);
      else if (dvTl.trangThai !== "di" || (c && Math.hypot(c.x - k.x, c.z - k.z) > 2.5)) {
        thaQuai(r); dangToi = null;
        if (dvTl.trangThai !== "di") the.baoGoiY("❌ Chưa tới được chỗ " + tenLoai(r.ma) + ".");
      }
    }
    // TC_D06C2a: quái hung dữ thấy Thủ lĩnh (rảnh: không đang tới quái, không đánh, không nghỉ) thì kèn lệnh + lao tới
    // TC_D06F: trang đang ẩn (làng chạy nền) thì quái hung dữ không lao vào (bé không thấy để đánh / chạy)
    if (hung && !ctx.chayNen && !dangToi && !trongTran && conNghi() <= 0) laoNeuThay();
    if (hung && !ctx.chayNen) laoVaoDan(); // TC_D06C2b: quái hung dữ thấy nông dân
    capNhatDan(dt); // TC_D06C2b: trận của nông dân (tự đánh trên bản đồ)
    // hình theo bản ghi + giờ máy chủ
    const con = new Set(), danhNay = new Set();
    for (const r of ghi.values()) {
      let p = viTri(r);
      const fq = coQuan ? doi.get(r.id) : null; // TC_D12C4b: quân đang đánh: quái đứng / đuổi ở chỗ trên máy bé
      if (fq && !p.mat) p = Object.assign({}, p, { x: fq.qx, z: fq.qz, trangThai: fq.danh ? "danh" : "giu" });
      let h = hinh.get(r.id);
      if (h && h.khoa !== r.id + ":" + r.sinhLuc) { xoaHinh(r.id); h = null; } // quái mới sinh lại cùng id
      if (p.mat) continue;
      con.add(r.id);
      if (!h) h = taoHinh(r);
      const hien = thay(p);
      h.vo.visible = hien;
      h.p = p;
      let huong = p.huong;
      // bé khác giữ / đánh quái này: quay về phía Thủ lĩnh bạn; đang đánh thì Thủ lĩnh bạn chém, quái chớp + nảy theo nhịp
      const ban = cuaBan(r) ? (r.khoa.dv != null && vung.dvBan ? vung.dvBan(r.khoa.dv) : vung.tlBan(r.khoa.ten)) : null; // TC_D06C2b: nông dân bạn
      if (ban) {
        huong = Math.atan2(ban.dv.x - p.x, ban.dv.z - p.z);
        if (p.trangThai === "danh") { ban.dv.danhQuai = { x: p.x, z: p.z }; danhNay.add(ban); }
      }
      const fm = danCuaQuai(r); // TC_D06C2b: nông dân của mình đang đánh con này
      if (fm) huong = Math.atan2(fm.dv.x - p.x, fm.dv.z - p.z);
      if (fq) { const g = fq.td.ganNhat(id => { const l = fq.linh.get(id); return l ? Math.hypot(l.dv.x - p.x, l.dv.z - p.z) : Infinity; }), lg = g != null && fq.linh.get(g); if (lg) huong = Math.atan2(lg.dv.x - p.x, lg.dv.z - p.z); }
      const dangGiao = p.trangThai === "danh" && (cuaBan(r) || (fm && fm.giai === "danh") || !!fq);
      if (!hien) { h.nhan.hidden = true; continue; }
      let y = diaHinh.doCaoDi(p.x, p.z);
      if (dangGiao) {
        const nhat = Math.floor((t + r.id * 0.37) / NHIP_DANH), pha = (t + r.id * 0.37) / NHIP_DANH - nhat;
        if (nhat !== h.nhat && pha > 0.45) { h.nhat = nhat; h.q3.chop(0.15); }
        if (pha > 0.45 && pha < 0.75) y += Math.sin((pha - 0.45) / 0.3 * Math.PI) * 0.18;
      }
      h.vo.position.set(p.x, y, p.z);
      if (huong != null) {
        const lech = Math.atan2(Math.sin(huong - h.vo.rotation.y), Math.cos(huong - h.vo.rotation.y));
        h.vo.rotation.y += lech * Math.min(1, dt * 8);
      }
      h.q3.capNhat(dt, t + r.id);
      if (p.trangThai === "chay") { if (Math.abs(h.mo - p.mo) > 0.02) { h.mo = p.mo; h.q3.datMo(Math.max(0, p.mo)); } h.nhan.hidden = true; }
      else {
        const mq = fq ? fq.td.hp() : null; // TC_D12C4b: quân đang đánh: máu quái trên nhãn
        const chu = (dangGiao ? "⚔️ " : "") + (r.hung ? "😠 " : "") + "Lv " + r.lv + (mq ? " · ❤️ " + Math.ceil(mq.quai) + "/" + Math.round(mq.quaiToiDa) : ""), m = mau(r);
        if (h.nhan.textContent !== chu) h.nhan.textContent = chu;
        if (h.nhan.dataset.mau !== m) h.nhan.dataset.mau = m;
        const lao = p.trangThai === "lao" ? "1" : ""; if ((h.nhan.dataset.lao || "") !== lao) h.nhan.dataset.lao = lao;
        datNhan(h.nhan, p.x, y + CAO_QUAI + 0.35, p.z);
      }
    }
    for (const id of [...hinh.keys()]) if (!con.has(id)) xoaHinh(id);
    for (const b of tlDangDanh) if (!danhNay.has(b)) b.dv.danhQuai = null;
    tlDangDanh.clear(); for (const b of danhNay) tlDangDanh.add(b);
    // nghỉ ở Lều
    const n = conNghi();
    if (n > 0 && hTl.vo.visible) { nhanNghi.textContent = "⛺ " + dongHo(n); const p = hTl.vo.position; datNhan(nhanNghi, p.x, p.y + 2.1, p.z); }
    else if (!nhanNghi.hidden) nhanNghi.hidden = true;
  });

  // TC_D06C2a: tìm quái hung dữ gần Thủ lĩnh nhất đang thấy Thủ lĩnh (lõi diemLao: trong tầm nhìn quái, không đuổi xa
  // chỗ ở, không vào lãnh địa / sát Lều); có thì dừng Thủ lĩnh, kèn lệnh, máy chủ khoá quái trạng thái "lao"
  function laoNeuThay() {
    if (!hTl.vo.visible) return;
    const bay = Date.now();
    let tot = null;
    for (const r of ghi.values()) {
      if (!r.hung || r.khoa || r.chay || (mien.get(r.id) || 0) > bay) continue;
      const p = viTri(r);
      if (!thay(p)) continue;
      const K = QB.diemLao(ch, r, p, dvTl, diDuocCua(r));
      if (!K) continue;
      const d = Math.hypot(p.x - dvTl.x, p.z - dvTl.z);
      if (!tot || d < tot.d) tot = { r, K, d };
    }
    if (!tot) return;
    const r = tot.r;
    dungTl();
    dvTl.huongMuon = Math.atan2(tot.K.x - dvTl.x, tot.K.z - dvTl.z);
    giuQuai(r, tot.K, true);
    dangToi = r; soLao++;
    if (am) am.kenLenh();
    if (the.khiXem) the.khiXem(() => thongTin(r));
    the.baoGoiY("📯 " + tenLoai(r.ma) + " hung dữ lao vào " + dvTl.ten + "!");
  }

  // ================= TC_D06C2b: NÔNG DÂN ĐÁNH QUÁI =================
  const ND = chTran.nongDan || {};
  const clBe = () => (be.hoSo && be.hoSo.chungLoai) || lang.chungLoai || "nhan";
  function chiSoTl() { // TC_D06D6: ô đang xem của Thủ lĩnh ở thanh dưới
    const ds = chTran.thuLinh || {}, c = ds[clBe()] || ds.nhan || {}, toiDa = c.hp || 0;
    const nghi = Math.max(1, ((chTran.thua && chTran.thua.nghiGiay) || 120) * 1000), con = conNghi();
    const hp = con > 0 ? Math.floor(toiDa * (1 - con / nghi)) : Number.isFinite(dvTl.mau) ? dvTl.mau : toiDa; // TC_D06C2g: dvTl.mau = máu còn (null = đầy)
    return { hp: Math.max(0, Math.min(toiDa, hp)), toiDa, cong: c.str, thu: c.def, nhanh: c.agi, phap: c.int };
  }
  const toiDaDan = () => { const c = (ND.chiSo || {})[clBe()] || (ND.chiSo || {}).nhan; return c ? c.hp : 0; };
  // máu nông dân: dv.mau (máy chủ giữ, null = đầy); không tự hồi (người dùng 04/11/2026: chỉ phù thủy chữa)
  function mauDan(dv) { const toiDa = toiDaDan(); return { hp: dv.mau == null ? toiDa : Math.max(0, Math.min(toiDa, dv.mau)), toiDa }; }
  const mauHienTai = f => (f.td ? f.td.hp().be : mauDan(f.dv).hp);
  const danCuaQuai = r => { if (!r.khoa || r.khoa.ten !== tenMinh || r.khoa.dv == null) return null; for (const f of danh.values()) if (f.r === r) return f; return null; };
  const dsDanMinh = () => lang.donVi.filter(d => d.vaiTro === "nong_dan" && !d.laBan && d.idMayChu != null);
  let soDanMat = 0, soDanThang = 0, kenLuc = 0;
  const keu = () => { if (am && Date.now() - kenLuc > 4000) { kenLuc = Date.now(); am.kenLenh(); } }; // nhiều con lao cùng lúc: một hồi kèn

  // nút ⚔️ ở góc trên bên phải (người dùng 04/11/2026: thanh dưới giữ thứ bé đang xem; kiếm hiện ở góc trên cùng bên phải)
  const nutTran = document.createElement("button");
  nutTran.type = "button"; nutTran.className = "d3Nut d3Khung d3TranNhanh"; nutTran.hidden = true;
  nutTran.setAttribute("aria-label", "Vào trận nông dân đang đánh quái");
  (document.querySelector(".d3Tren") || document.body).appendChild(nutTran);
  const tranDangCo = () => [...danh.values()].filter(f => f.giai === "danh" || f.giai === "lao");
  // TC_D06C2h: trận NGOÀI (dt3d_tru.js: trụ của bạn đang bắn nông dân; TC_D12C4d3: đội lính đánh quái, quân đánh quân)
  // cùng hiện ở nút ⚔️ + bảng trận ⚠️. Mỗi nguồn trả [{ khoa, html, nhan, vao(), xem() }]: hàng có 2 nút ⚔️ Vào trận + 👀 Tới chỗ.
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const dsNgoai = []; let banNgoai = () => false, chonQuanFn = null;
  function dsDoiTran() {
    if (!coQuan) return [];
    const ra = [];
    for (const f of doi.values()) {
      if (!f.linh.size) continue;
      const r = f.r, mq = f.td.hp();
      const hpQ = Math.max(0, Math.round(mq.quai)), toiQ = Math.max(1, Math.round(mq.quaiToiDa || hpQ || 1));
      let hpL = 0, toiL = 0;
      for (const l of f.linh.values()) {
        const cs = csLinh(l.dv), m = cs ? cs.hp : 1;
        toiL += m; hpL += Math.max(0, Math.round(mauLinh(l.dv)));
      }
      const n = f.linh.size;
      ra.push({
        khoa: "doi:" + r.id + ":" + n + ":" + hpL + ":" + hpQ,
        html: '<span class="d3BtQuai"><b>' + (r.hung ? "😠 " : "👾 ") + esc(tenLoai(r.ma)) + " · Lv " + r.lv + '</b><i>❤️ ' + hpQ + "/" + toiQ + "</i></span>"
          + '<span class="d3BtVs">⚔️</span>'
          + '<span class="d3BtDan"><b>🪖 ' + n + ' lính</b><i' + (hpL / Math.max(1, toiL) < 0.3 ? ' class="d3Thap"' : "") + '>❤️ ' + hpL + "/" + toiL + "</i></span>",
        nhan: n + " lính đánh " + tenLoai(r.ma),
        vao: () => {
          if (doi.get(r.id) !== f || !f.linh.size) return;
          const tam = tamDoi(f);
          cam.nhinVe((tam.x + f.qx) / 2, (tam.z + f.qz) / 2);
          if (!moHoi(r.id) && chonQuanFn) chonQuanFn([...f.linh.values()].map(l => l.dv));
        },
        xem: () => {
          if (doi.get(r.id) !== f || !f.linh.size) return;
          const tam = tamDoi(f);
          cam.nhinVe(tam.x, tam.z);
          if (chonQuanFn) chonQuanFn([...f.linh.values()].map(l => l.dv));
        }
      });
    }
    return ra;
  }
  const tranNgoai = () => dsDoiTran().concat(dsNgoai.flatMap(f => f() || []));
  // TC_D06C2d (người dùng 05/11/2026): từ 2 trận trở lên, bấm ⚔️ hiện DANH SÁCH TRẬN nông dân vs quái (thông tin quái + nông dân),
  // bé chọn trận để vào điều khiển; 1 trận thì vào thẳng như cũ
  const bangTran = document.createElement("div");
  bangTran.className = "d3BangTran d3Khung"; bangTran.hidden = true; bangTran.setAttribute("role", "dialog"); bangTran.setAttribute("aria-label", "Chọn trận để vào điều khiển");
  document.body.appendChild(bangTran);
  let khoaBang = "";
  const dongBang = () => { if (!bangTran.hidden) { bangTran.hidden = true; khoaBang = ""; nutTran.setAttribute("aria-expanded", "false"); } };
  function dongTranBang(f) {
    const r = f.r, mq = f.td ? f.td.hp() : null, hpQ = mq ? mq.quai : QU.taoQuai(r.ma, r.lv, chTran).hpToiDa;
    const toiQ = mq ? mq.quaiToiDa : hpQ, md = mauDan(f.dv), hpD = mauHienTai(f);
    return { f, khoa: f.dv.id + ":" + r.id + ":" + f.giai + ":" + hpD + ":" + hpQ,
      html: '<span class="d3BtQuai"><b>' + (r.hung ? "😠 " : "👾 ") + tenLoai(r.ma) + " · Lv " + r.lv + '</b><i>❤️ ' + hpQ + "/" + toiQ + "</i></span>"
        + '<span class="d3BtVs">' + (f.giai === "lao" ? "đang lao tới" : "⚔️") + "</span>"
        + '<span class="d3BtDan"><b>🧑‍🌾 ' + f.dv.ten + '</b><i' + (hpD / Math.max(1, md.toiDa) < 0.3 ? ' class="d3Thap"' : "") + '>❤️ ' + hpD + "/" + md.toiDa + "</i></span>" };
  }
  function veBang() {
    if (bangTran.hidden) return;
    const ds = tranDangCo(), ng = tranNgoai();
    if ((!ds.length && !ng.length) || trongTran || banNgoai()) { dongBang(); return; }
    const dong = ds.map(dongTranBang), khoa = dong.map(d => d.khoa).concat(ng.map(n => n.khoa)).join("|");
    if (khoa === khoaBang) return;
    khoaBang = khoa;
    const dau = document.createElement("div"); dau.className = "d3BtDau";
    dau.innerHTML = "<strong>⚔️ " + (ds.length + ng.length) + " trận đang diễn ra</strong>";
    const dong0 = document.createElement("button"); dong0.type = "button"; dong0.className = "d3Nut d3BtDong"; dong0.textContent = "✖"; dong0.setAttribute("aria-label", "Đóng");
    dong0.addEventListener("click", e => { e.stopPropagation(); dongBang(); });
    dau.appendChild(dong0);
    // TC_D06C2h: hàng trận ngoài: thông tin + nút ⚔️ Đánh + 👀 Xem
    const hangNgoai = n => {
      const h = document.createElement("div"); h.className = "d3BtDong1 d3BtNgoai"; h.innerHTML = n.html;
      const nut = (chu, nhan, fn) => { const b = document.createElement("button"); b.type = "button"; b.className = "d3Nut d3BtNut"; b.textContent = chu; b.setAttribute("aria-label", nhan);
        b.addEventListener("click", e => { e.stopPropagation(); dongBang(); fn(); }); return b; };
      const cum = document.createElement("span"); cum.className = "d3BtCum";
      cum.append(nut("⚔️ Vào trận", "Vào trận: " + n.nhan, n.vao), nut("👀 Tới chỗ", "Tới chỗ " + n.nhan, n.xem)); // TC_D06D6b: cùng chữ với hàng quái
      h.appendChild(cum);
      return h;
    };
    // TC_D06D6b (người dùng 26/11/2026: bấm ⚠️ "mới có tùy chọn vào trận hoặc di chuyển đến quân đang bị tấn công"): hàng trận quái
    // cũng có 2 nút ⚔️ Vào trận + 👀 Tới chỗ như hàng trụ (trước: chạm cả hàng là vào trận)
    bangTran.replaceChildren(dau, ...dong.map(d => hangNgoai({ html: d.html, nhan: d.f.dv.ten + " đánh " + tenLoai(d.f.r.ma),
      vao: () => { if (!trongTran && danh.get(d.f.dv.id) === d.f) vaoDieuKhien(d.f); }, xem: () => toiDan(d.f.dv) })), ...ng.map(hangNgoai));
  }
  nutTran.setAttribute("aria-haspopup", "dialog"); nutTran.setAttribute("aria-expanded", "false");
  nutTran.addEventListener("click", e => {
    e.stopPropagation();
    if (trongTran || banNgoai()) return;
    const ds = tranDangCo();
    if (ds.length >= 2 || tranNgoai().length) { // TC_D06C2h: có trận trụ thì luôn mở danh sách (bé chọn Đánh hay Xem)
      if (!bangTran.hidden) { dongBang(); return; }
      bangTran.hidden = false; khoaBang = ""; nutTran.setAttribute("aria-expanded", "true"); veBang(); return;
    }
    if (ds[0]) vaoDieuKhien(ds[0]);
  });
  // TC_D06D6b: ⚠️ (dt3d_nong_dan.js) mở bảng này cả khi chỉ 1 trận; đang có ⚠️ thì ẩn ⚔️ (một biểu tượng cảnh báo)
  const toiDan = dv => (the.toiDan ? the.toiDan(dv) : cam.nhinVe(dv.x, dv.z));
  let anNut = () => false;
  function moBang() {
    if (trongTran || banNgoai() || (!tranDangCo().length && !tranNgoai().length)) return false;
    bangTran.hidden = false; khoaBang = ""; nutTran.setAttribute("aria-expanded", "true"); veBang(); return true;
  }
  const onKey = e => { if (e.key === "Escape") dongBang(); };
  addEventListener("keydown", onKey);
  canvas.addEventListener("pointerdown", dongBang); // chạm bản đồ: đóng bảng
  function veNut() {
    const n = tranDangCo().length + tranNgoai().length; // TC_D06C2h: cả trận trụ bắn nông dân
    const an = !n || anNut(); // TC_D06D6b
    if (nutTran.hidden !== an) nutTran.hidden = an;
    const chu = "⚔️" + (n > 1 ? " " + n : "");
    if (nutTran.textContent !== chu) nutTran.textContent = chu;
    veBang();
  }

  function moDan(dv, r, giai) {
    const nhan = document.createElement("div"); nhan.className = "d3MauDan"; nhan.hidden = true; the.lop.appendChild(nhan);
    const f = { dv, r, giai, td: null, nhan, quaiTruoc: giai === "lao", muonVao: false };
    danh.set(dv.id, f);
    return f;
  }
  function dongDan(f) { danh.delete(f.dv.id); f.nhan.remove(); veNut(); }

  // giữ quái cho nông dân f trên máy chủ (khoá có dv); bị từ chối thì thôi
  function giuQuaiDan(r, p, lao, f) {
    r.khoa = { ten: tenMinh, dv: f.dv.idMayChu, x: p.x, z: p.z, trang: lao ? "lao" : "toi", luc: gio() }; dung(r.id);
    mayChu.quaiGiu(ten, r.id, p.x, p.z, !!lao, f.dv.idMayChu).then(kq => {
      if (kq.ok) { if (r.khoa && kq.quai && kq.quai.khoa) r.khoa = kq.quai.khoa; return; }
      if (!LOI_DUNG[kq.ma] && kq.ma !== "khong_phai_nguoi") return; // lỗi mạng: đánh trên máy như đã giữ
      if (danh.get(f.dv.id) !== f || f.giai === "be") return;
      r.khoa = kq.ma === "dang_danh" && kq.chu ? { ten: kq.chu, x: p.x, z: p.z, trang: "danh", luc: gio() } : null;
      if (kq.ma === "quai_mat") ghi.delete(r.id);
      lang.thoiDanh(f.dv); dongDan(f);
    });
  }
  function thaDan(f, ket, thongBao) { // ket "rut" | "tha": thả quái, dân giữ máu, làm tiếp việc cũ
    const r = f.r, hp = mauHienTai(f);
    if (r.khoa && r.khoa.ten === tenMinh) r.khoa = null;
    dung(r.id); datMien(r.id);
    f.dv.mau = hp < mauDan(f.dv).toiDa || f.dv.mau != null ? hp : null;
    const xong = mayChu.quaiKet(ten, r.id, ket || "tha", null, false, { dv: f.dv.idMayChu, mau: hp });
    lang.thoiDanh(f.dv); dongDan(f);
    if (thongBao) the.baoGoiY(thongBao);
    return xong; // TC_D12C4b: lính nhận đánh quái sau khi máy chủ đã thả
  }

  // quái hung dữ thấy nông dân: lao vào (mỗi khung nhiều nhất một con mới)
  function laoVaoDan() {
    const bay = Date.now();
    let tot = null;
    for (const r of ghi.values()) {
      if (!r.hung || r.khoa || r.chay || (mien.get(r.id) || 0) > bay) continue;
      const p = viTri(r);
      if (!thay(p)) continue;
      for (const dv of dsDanMinh()) {
        if (danh.has(dv.id) || dv.trangThai === "danh") continue;
        const K = QB.diemLao(ch, r, p, dv, diDuocCua(r));
        if (!K) continue;
        const d = Math.hypot(p.x - dv.x, p.z - dv.z);
        if (!tot || d < tot.d) tot = { r, K, d, dv };
      }
    }
    if (!tot) return;
    const f = moDan(tot.dv, tot.r, "lao");
    lang.dungDanh(tot.dv, tot.K.x, tot.K.z); // dân đứng lại, quay về phía quái
    giuQuaiDan(tot.r, tot.K, true, f);
    soLao++; keu(); veNut();
    the.baoGoiY("📯 " + tenLoai(tot.r.ma) + " hung dữ lao vào " + tot.dv.ten + "!");
  }

  // chọn nông dân rồi chạm quái: dân đi tới, tới nơi mở màn chiến đấu (bé tự chọn đánh)
  function danDiDanh(r, dv, p, nhan) {
    const cu = danh.get(dv.id);
    if (cu) { if (cu.r === r) return; if (cu.giai === "toi") thaDan(cu, "tha"); else { the.baoGoiY("⚔️ " + dv.ten + " đang đánh quái."); return; } }
    if (r.khoa && r.khoa.ten === tenMinh) { the.baoGoiY("⚔️ " + nhan + " đang giao chiến."); return; }
    const f = moDan(dv, r, "toi");
    f.muonVao = true;
    giuQuaiDan(r, p, false, f);
    if (Math.hypot(dv.x - r.khoa.x, dv.z - r.khoa.z) <= ch.vaoTranCach) return; // đã đứng sát
    if (!lang.lenhDi(dv, { x: Math.floor(r.khoa.x), y: Math.floor(r.khoa.z) })) { thaDan(f, "tha", "❌ Chỗ đó chưa tới được."); return; }
    the.baoGoiY("⚔️ " + dv.ten + " tiến về " + nhan);
  }

  function baoDanhDan(f, lan) {
    mayChu.quaiDanh(ten, f.r.id, f.dv.idMayChu).then(kq => {
      if (kq.ok || danh.get(f.dv.id) !== f) return;
      if (kq.ma === "xa_qua" && lan < 3) setTimeout(() => baoDanhDan(f, lan + 1), 2000);
    });
  }
  function batDauDanh(f) {
    const r = f.r, k = r.khoa;
    lang.dungDanh(f.dv, k.x, k.z);
    k.trang = "danh"; dung(r.id);
    f.giai = "danh";
    f.td = DD.taoTuDanh({ ch: chTran, chungLoai: clBe(), quai: QU.taoQuai(r.ma, r.lv, chTran), hp: mauDan(f.dv).hp, quaiTruoc: f.quaiTruoc, t: Date.now() });
    baoDanhDan(f, 0);
    veNut();
    if (f.muonVao) vaoDieuKhien(f);
  }

  // điểm (x, z) có nằm trong khung hình không (tiếng đánh chỉ kêu khi bé đang nhìn thấy cảnh)
  const trongKhung = (x, z) => { const [sx, sy, truoc] = raManHinh(x, diaHinh.doCaoDi(x, z) + 0.6, z); return truoc && sx >= 0 && sy >= 0 && sx <= canvas.clientWidth && sy <= canvas.clientHeight; };
  function tiengLuot(f, k) {
    if (!am || ctx.nghiVe || !trongKhung(f.dv.x, f.dv.z)) return;
    const x = 0;
    if (k.satThuong > 0) { am.chem(x); am.trung(x, k.chiMang, 0.12); }
    else if (k.kieu === "ne") { am.chem(x); am.ne(x, 0.1); }
    else am.hut(x);
  }

  // ===== TC_D06C4: ĐỒ RƠI NẰM TRÊN ĐẤT (dt3d_do_roi.js; người dùng 06/11/2026 chọn: rơi xuống đất, nông dân nhặt) =====
  const doRoi = taoDoRoi({ ctx, cam, canvas, lang, diaHinh, mayChu, ten, cauHinh, baoGoiY: c => the.baoGoiY(c), capNhatKho: the.capNhatKho, oKho: the.oKho,
    lop: the.lop, dangChon: the.dangChon, dangDanh: dv => danh.has(dv.id), tenMinh, ngheQuanh: f => vung.ngheQuanh(f) });
  doRoi.nap();
  let soLanRoi = 0, dsRoiCuoi = []; // kịch bản thử Chrome đọc
  function nhanRoi(kq, loiBao, dvThang) {
    if (!kq || !kq.ok || !Array.isArray(kq.roi) || !kq.roi.length) return;
    soLanRoi++; dsRoiCuoi = kq.roi;
    doRoi.them(kq.roi, dvThang);
    the.baoGoiY(loiBao + " · 🎁 rơi " + kq.roi.map(d => d.bieuTuong + " +" + d.so).join(" ") + (dvThang ? "" : " · chạm đồ để nông dân ra nhặt"));
  }

  function ketThucDan(f, thang, hp) {
    const r = f.r, dv = f.dv, ten2 = tenLoai(r.ma), k = r.khoa || { x: r.x, z: r.z };
    dung(r.id); datMien(r.id);
    if (thang === "quai") { // hết máu: bỏ chạy khỏi bản đồ = mất hẳn người dân
      r.khoa = null;
      mayChu.quaiKet(ten, r.id, "quai", null, false, { dv: dv.idMayChu, mau: 0 });
      dongDan(f); danBoChay(dv, k); soDanMat++;
      the.baoGoiY("💨 " + dv.ten + " hết máu, bỏ chạy khỏi thung lũng · mất 1 dân");
      return;
    }
    r.chay = { x: k.x, z: k.z, huong: Math.atan2(k.x - dv.x, k.z - dv.z), luc: gio() }; r.khoa = null;
    dv.mau = hp;
    const loiBao = (thang === "be" ? "🏆 " + dv.ten + " thắng · " : "🤝 Hòa · ") + ten2 + " bỏ chạy · ❤️ " + hp + "/" + mauDan(dv).toiDa;
    if (thang === "be" && mayChu.quaiThang) mayChu.quaiThang(ten, r.id, { dv: dv.idMayChu, mau: hp }).then(kq => nhanRoi(kq, loiBao, dv)); // TC_D06C4: nông dân thắng tự nhặt
    else mayChu.quaiKet(ten, r.id, thang === "be" ? "be" : "hoa", null, false, { dv: dv.idMayChu, mau: hp });
    lang.thoiDanh(dv); dongDan(f);
    if (thang === "be") soDanThang++;
    the.baoGoiY(loiBao);
  }
  // dân hết máu: bỏ khỏi làng, hình chạy ra xa (ngược phía quái) rồi mất
  const chayDi = [];
  function danBoChay(dv, k) {
    lang.boDonVi(dv);
    if (the.boChon) the.boChon(dv);
    const h = the.boNv && the.boNv.dsHinh.find(x => x.dv === dv);
    if (!h) return;
    const g = Math.atan2(dv.x - k.x, dv.z - k.z);
    dv.trangThai = "dung"; dv.chay = true; dv.duong = [{ x: dv.x + Math.sin(g) * 6, z: dv.z + Math.cos(g) * 6 }]; dv.huongMuon = g;
    chayDi.push({ dv, h, g, con: 2.2 });
    if (am && trongKhung(dv.x, dv.z)) am.chayTron(0);
  }

  function vaoDieuKhien(f) {
    if (trongTran || banNgoai()) return; // TC_D06C2h: đang trong trận trụ
    if (f.giai !== "danh") { f.muonVao = true; the.baoGoiY("⚔️ Vào trận khi " + tenLoai(f.r.ma) + " tới chỗ " + f.dv.ten); return; }
    const c = f.td.chuyen(), r = f.r, h = hinh.get(r.id);
    f.giai = "be"; veNut();
    const quaiTruoc = (c.soLuot % 2 === 0) === f.quaiTruoc; // lượt sau (soLuot + 1) quái đánh trước?
    const ts = new URLSearchParams({ nhung: "1", vai: "nong_dan", quai: r.ma, lv: String(r.lv), cl: clBe(), gioi: "nam",
      lop: String(be.lop || 2), ten: be.ten || "", tl: f.dv.ten || "Nông dân", chu: (h && h.chu) || "",
      hp: String(c.hpBe), hpQuai: String(c.hpQuai), luot: String(c.soLuot), nd: String(f.dv.id) });
    if (quaiTruoc) ts.set("quaiTruoc", "1");
    const khung = document.createElement("div"); khung.className = "d3Tran";
    const fr = document.createElement("iframe");
    fr.title = "Trận đấu"; fr.allow = "autoplay"; fr.src = new URL("../thu_tran_dau.html?" + ts, import.meta.url).href;
    khung.appendChild(fr); document.body.appendChild(khung);
    trongTran = { r, khung, fr, ket: undefined, dan: f, hpBe: c.hpBe };
    ctx.nghiVe = true;
    fr.focus();
  }
  function xongDanDieuKhien(f, ket, hp) {
    if (danh.get(f.dv.id) !== f) return;
    const m = Number.isFinite(hp) ? hp : mauHienTai(f);
    f.td = null;
    if (ket === "be" || ket === null || ket === "quai") ketThucDan(f, ket === "quai" ? "quai" : ket, ket === "quai" ? 0 : m);
    else { f.dv.mau = m; thaDan(f, "rut", "🏃 " + f.dv.ten + " rút lui · ❤️ " + m + "/" + mauDan(f.dv).toiDa); }
  }

  function capNhatDan(dt) {
    const bay = Date.now();
    for (const f of [...danh.values()]) {
      const dv = f.dv, r = f.r, k = r.khoa;
      if (!lang.donVi.includes(dv) || !ghi.has(r.id)) { dongDan(f); continue; }
      if (f.giai === "be") continue; // bé đang điều khiển trong màn chiến đấu
      if (!k || k.ten !== tenMinh) { lang.thoiDanh(dv); dongDan(f); continue; } // máy chủ đã thả
      const gan = Math.hypot(dv.x - k.x, dv.z - k.z) <= ch.vaoTranCach + 0.3;
      if (f.giai === "lao") {
        if (viTri(r).trangThai !== "lao") {
          if (gan && dv.trangThai === "danh") batDauDanh(f);
          else thaDan(f, "tha", "🏃 " + dv.ten + " đã thoát khỏi " + tenLoai(r.ma) + "!");
        }
      } else if (f.giai === "toi") {
        if (gan) batDauDanh(f);
        else if (dv.trangThai !== "di") thaDan(f, "tha", dv.trangThai === "dung" ? "❌ " + dv.ten + " chưa tới được chỗ " + tenLoai(r.ma) + "." : null);
      } else if (f.giai === "danh") {
        if (dv.trangThai !== "danh") { thaDan(f, "rut", "🏃 " + dv.ten + " rút lui · ❤️ " + mauHienTai(f) + "/" + mauDan(dv).toiDa); continue; } // bé sai dân đi chỗ khác
        dv.huongMuon = Math.atan2(k.x - dv.x, k.z - dv.z);
        for (const kq of f.td.capNhat(bay)) {
          tiengLuot(f, kq);
          const h = hinh.get(r.id); if (h && kq.tanCong === "be" && kq.satThuong > 0) h.q3.chop(0.15);
          if (kq.ketThuc) { ketThucDan(f, kq.ketThuc.thang, f.td.hp().be); break; }
        }
      }
    }
    // nhãn máu trên đầu nông dân đang bị tấn công / đang đánh
    for (const f of danh.values()) {
      if (f.giai === "toi" || f.giai === "be" || !thay(f.dv)) { if (!f.nhan.hidden) f.nhan.hidden = true; continue; }
      const m = mauHienTai(f), td = mauDan(f.dv).toiDa, chu = "⚔️ ❤️ " + m + "/" + td;
      if (f.nhan.textContent !== chu) f.nhan.textContent = chu;
      const thap = m / Math.max(1, td) < 0.3 ? "1" : ""; if ((f.nhan.dataset.thap || "") !== thap) f.nhan.dataset.thap = thap;
      datNhan(f.nhan, f.dv.x, diaHinh.doCaoDi(f.dv.x, f.dv.z) + 2.0, f.dv.z);
    }
    // dân bỏ chạy: chạy ra xa rồi mất
    for (let i = chayDi.length - 1; i >= 0; i--) {
      const c = chayDi[i];
      c.con -= dt;
      c.dv.x += Math.sin(c.g) * 3 * dt; c.dv.z += Math.cos(c.g) * 3 * dt;
      c.dv.duong = [{ x: c.dv.x + Math.sin(c.g), z: c.dv.z + Math.cos(c.g) }];
      if (c.con <= 0) { the.boNv.xoa(c.h); chayDi.splice(i, 1); }
    }
    veNut();
  }

  // ================= TC_D12C4b: QUÂN ĐÁNH QUÁI (đặc tả quân 6.2 Phòng vệ, 6.4 hết máu) =================
  // Một "đội" = các lính của bé cùng đánh MỘT con quái (lõi dt/dt_quan_danh_quai.js: chung một thanh máu quái, nhịp thời gian thực
  // theo chỉ số lính, đòn trúng theo xacSuatTrung). Máy chủ khoá quái cho MỘT lính dẫn đầu (f.dau, khoa.dv); lính khác đánh cùng trên
  // máy bé. Cách vào đội:
  //   - PHÒNG VỆ (mặc định, quét mỗi quetGiay): lính rảnh (đứng / gác / giữ chỗ / theo mà đang đứng) thấy quái HUNG hoặc quái đang tấn
  //     công người của bé trong tầm nhìn thì đánh; đuổi xa chỗ đứng quá quan.duoiToiDa ô thì quay về (DQ.chonBia / quaXa).
  //   - TIẾN ĐÁNH (lenhKieu "tien_danh"): cả lúc đang đi, đánh mọi quái trong tầm nhìn; đánh xong đi tiếp tới đích (dv.lenhDen).
  //   - LỆNH ĐÁNH: chọn lính rồi chạm quái (điện thoại: bong bóng ⚔️ trên đầu quái) -> các lính đó tới đánh, không giới hạn đuổi.
  //   Bé ra lệnh mới cho một lính (dv.lenhLuc đổi) -> lính đó rời đội ngay. Giữ chỗ: chỉ đánh khi quái đã trong tầm, không bước.
  // Quái đang đánh nông dân của bé mà lính tới: thả trận nông dân, lính nhận đánh. Quái của bé khác giữ: không đánh (luật Thung Lũng).
  // Lính cận chiến đi tới sát quái; cung dừng ở 80 % tầm bắn. Không lính nào trong quaiTam thì quái tiến về lính gần nhất (tối đa
  // quaiDuoiO ô quanh chỗ bị giữ). Lính hết máu mờ dần moGiay giây rồi mất (máy chủ kc_dt_mau_quan xoá, khoá chuyển lính dẫn đầu mới).
  // Thắng: máy chủ lưu máu các lính (mauQuan) rồi quaiThang (đồ rơi trên đất, nông dân ra nhặt). Thua (hết lính): quái được thả.
  const DQ = window.KC_DT_QUAN_DANH_QUAI, QV = vung.quan || null, QN = QV && QV.Q;
  const CDQ = (cauHinh.quan && cauHinh.quan.danhQuai) || {}, DUOI = (cauHinh.quan && cauHinh.quan.duoiToiDa) || 6;
  const coQuan = !!(DQ && QV && QN);
  // doi (khai báo đầu file): id quái -> đội { r, td, linh: Map(dv.id -> { dv, goc, lenhLuc, kieu, dich, henDi }), dau, qx, qz, gx, gz, danh, baoDanh }
  const linhDoi = new Map(); // dv.id -> đội
  // lính không tới được tầm đánh (quái giữa cây / đá): dv.id -> { q: id quái, den: giờ hết bỏ qua }. Hai số kỹ thuật, không phải số cân bằng.
  const boQua = new Map(), KET_GIAY = 4, BO_QUA_MS = 15000;
  const dangBoQua = (dv, id) => { const b = boQua.get(dv.id); return !!b && b.q === id && b.den > Date.now(); };
  // thử ô quanh quái trong tầm đánh, gần lính trước: đường tới được ô đó (điểm cuối trong tầm) thì đi -> true
  function thuVong(dv, f, l, t) {
    const cs = csLinh(dv), tamToi = (cs ? cs.tam : 1) + (CDQ.banKinhQuai || 0.4), ox = Math.floor(f.qx), oz = Math.floor(f.qz), ds = [];
    for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
      const x = ox + dx, z = oz + dz;
      if (Math.hypot(x + 0.5 - f.qx, z + 0.5 - f.qz) <= tamToi - 0.05) ds.push({ x, y: z, d: Math.hypot(x + 0.5 - dv.x, z + 0.5 - dv.z) });
    }
    ds.sort((a, b) => a.d - b.d);
    for (const o of ds.slice(0, 12)) {
      if (!lang.lenhDi(dv, o) || !dv.duong.length) continue;
      const c = dv.duong[dv.duong.length - 1];
      if (Math.hypot(c.x - f.qx, c.z - f.qz) <= tamToi) { l.dich = { x: f.qx, z: f.qz }; l.henDi = t + 3; return true; }
    }
    return false;
  }
  const muiTen = coQuan ? taoMuiTenBay(ctx) : null;
  const dangMo = [];         // lính hết máu đang mờ dần { h, con, co }
  let soDoiThang = 0, soLinhMat = 0, soTen = 0, henQuet = 0;
  const dsLinhMinh = () => (coQuan ? QV.dsHinh().map(h => h.dv) : []);
  const hinhLinh = dv => (coQuan ? QV.dsHinh().find(h => h.dv === dv) || null : null);
  const csLinh = dv => (coQuan ? QV.chiSo(dv.vaiTro, dv.bienThe) : null);
  const mauLinh = dv => { const cs = csLinh(dv); return dv.mau == null ? (cs ? cs.hp : 1) : dv.mau; };
  const giay = () => Date.now() / 1000;
  const chuQuan = ds => "🪖 " + ds.length + " lính";

  // lính dẫn đầu: ưu tiên lính chưa dẫn đầu đội khác (máy chủ: mỗi người giữ một con)
  const timDauMoi = (f, boQua) => {
    const l = [...f.linh.values()].find(k => k.dv !== boQua && ![...doi.values()].some(g => g !== f && g.dau === k.dv))
      || [...f.linh.values()].find(k => k.dv !== boQua);
    return l ? l.dv : null;
  };
  const chonDau = ds => ds.find(dv => ![...doi.values()].some(g => g.dau === dv)) || ds[0];
  function giuQuaiDoi(f, p) {
    const r = f.r, dvGiu = f.dau;
    r.khoa = { ten: tenMinh, dv: dvGiu.idMayChu, x: p.x, z: p.z, trang: "toi", luc: gio() }; dung(r.id);
    mayChu.quaiGiu(ten, r.id, p.x, p.z, false, dvGiu.idMayChu).then(kq => {
      if (kq.ok) {
        if (doi.get(r.id) === f) {
          if (kq.quai && kq.quai.khoa) r.khoa = kq.quai.khoa;
          if (f.dau && f.dau !== dvGiu && mayChu.quaiChuyenKhoa && Number.isInteger(dvGiu.idMayChu) && Number.isInteger(f.dau.idMayChu)) {
            mayChu.quaiChuyenKhoa(ten, r.id, dvGiu.idMayChu, f.dau.idMayChu, lang.donVi.includes(dvGiu) ? mauLinh(dvGiu) : null)
              .then(ck => { if (ck && ck.ok && doi.get(r.id) === f && ck.quai && ck.quai.khoa) r.khoa = ck.quai.khoa; }).catch(() => null);
          }
        }
        return;
      }
      if (!LOI_DUNG[kq.ma] && kq.ma !== "khong_phai_nguoi") return; // lỗi mạng: đánh trên máy như đã giữ
      if (doi.get(r.id) !== f) return;
      r.khoa = kq.ma === "dang_danh" && kq.chu ? { ten: kq.chu, x: p.x, z: p.z, trang: "danh", luc: gio() } : null;
      if (kq.ma === "quai_mat") ghi.delete(r.id);
      dongDoi(f, null);
    });
  }
  function moDoi(r, dsDv, kieu) {
    let f = doi.get(r.id);
    if (!f) {
      const p = viTri(r), dau = chonDau(dsDv);
      f = { r, td: DQ.tao({ Q: QN, quai: QU.taoQuai(r.ma, r.lv, chTran), ch: CDQ, t: giay() }), linh: new Map(), dau, qx: p.x, qz: p.z, gx: p.x, gz: p.z, danh: false, baoDanh: false };
      doi.set(r.id, f);
      const fd = danCuaQuai(r); // quái đang đánh nông dân của bé: thả trận nông dân trước rồi lính giữ
      if (fd) Promise.resolve(thaDan(fd, "tha")).then(() => { if (doi.get(r.id) === f) giuQuaiDoi(f, p); });
      else giuQuaiDoi(f, p);
    }
    for (const dv of dsDv) themLinhDoi(f, dv, kieu);
    if (!f.linh.size) { dongDoi(f, "rut"); return null; }
    veNut();
    return f;
  }
  function themLinhDoi(f, dv, kieu) {
    const cu = linhDoi.get(dv.id);
    if (cu === f) { const l = f.linh.get(dv.id); if (l && kieu === "lenh") { l.kieu = "lenh"; l.lenhLuc = dv.lenhLuc || 0; } return; }
    if (cu) roiDoi(cu, dv, null);
    const cs = csLinh(dv); if (!cs || !(cs.nhipDanh > 0)) return; // thầy hồi máu không đánh
    if (!f.td.them({ id: dv.id, loai: dv.vaiTro, cs, hp: mauLinh(dv) })) return;
    f.linh.set(dv.id, { dv, goc: { x: dv.x, z: dv.z }, lenhLuc: dv.lenhLuc || 0, kieu, dich: null, henDi: 0 });
    linhDoi.set(dv.id, f);
    dv.nhatSo = dv.nhatSo || 0;
  }
  // lính rời đội (lyDo "xa": đuổi quá xa -> về chỗ cũ; "lenh": bé ra lệnh khác -> làm lệnh đó)
  function roiDoi(f, dv, lyDo) {
    const l = f.linh.get(dv.id);
    f.td.bo(dv.id); f.linh.delete(dv.id); linhDoi.delete(dv.id);
    dv.nhatSo = null;
    if (dv.trangThai === "danh") lang.thoiDanh(dv);
    // lính tự đánh mà đuổi quá xa / không tới được: tiến đánh thì đi tiếp tới đích, phòng vệ thì về chỗ cũ
    if ((lyDo === "xa" || lyDo === "ket") && l && l.kieu === "tu" && lang.donVi.includes(dv))
      lang.lenhDi(dv, dv.lenhKieu === "tien_danh" && dv.lenhDen ? dv.lenhDen : { x: Math.floor(l.goc.x), y: Math.floor(l.goc.z) });
    if (!f.linh.size && doi.get(f.r.id) === f) { dongDoi(f, "rut"); return; }
    if (f.dau === dv && f.linh.size > 0) {
      const moi = timDauMoi(f), tuId = dv.idMayChu;
      if (moi) {
        f.dau = moi;
        if (f.r.khoa && f.r.khoa.ten === tenMinh && f.r.khoa.dv === tuId) f.r.khoa.dv = moi.idMayChu;
        if (mayChu.quaiChuyenKhoa && Number.isInteger(tuId) && Number.isInteger(moi.idMayChu)) {
          mayChu.quaiChuyenKhoa(ten, f.r.id, tuId, moi.idMayChu, lang.donVi.includes(dv) ? mauLinh(dv) : null).then(kq => {
            if (kq && kq.ok && doi.get(f.r.id) === f && kq.quai && kq.quai.khoa) f.r.khoa = kq.quai.khoa;
            else if (kq && kq.ma === "quai_mat" && doi.get(f.r.id) === f) { ghi.delete(f.r.id); dongDoi(f, null); }
          }).catch(() => null);
        }
      }
    }
    veNut();
  }
  // xong trận: lính về chỗ / đi tiếp; ket "linh" | "quai" | "rut" | null (máy chủ từ chối)
  function dongDoi(f, ket) {
    const r = f.r;
    if (doi.get(r.id) !== f) return;
    doi.delete(r.id);
    veNut();
    const con = [...f.linh.values()];
    for (const l of con) {
      const dv = l.dv; linhDoi.delete(dv.id); dv.nhatSo = null;
      if (dv.trangThai === "danh") lang.thoiDanh(dv);
      if (!lang.donVi.includes(dv)) continue;
      if (dv.lenhKieu === "tien_danh" && dv.lenhDen) lang.lenhDi(dv, dv.lenhDen); // tiến đánh: đi tiếp
      else if (l.kieu === "tu" && dv.lenhKieu !== "giu" && Math.hypot(dv.x - l.goc.x, dv.z - l.goc.z) > 1) lang.lenhDi(dv, { x: Math.floor(l.goc.x), y: Math.floor(l.goc.z) }); // phòng vệ: về chỗ
    }
    dung(r.id); datMien(r.id);
    const ten2 = tenLoai(r.ma);
    if (ket === "linh") {
      soDoiThang++;
      r.chay = { x: f.qx, z: f.qz, huong: Math.atan2(f.qx - f.dau.x, f.qz - f.dau.z), luc: gio() }; r.khoa = null;
      const ds = con.filter(l => lang.donVi.includes(l.dv)).map(l => ({ dv: l.dv.idMayChu, mau: mauLinh(l.dv) }));
      const loiBao = "🏆 " + chuQuan(con) + " thắng · " + ten2 + " bỏ chạy";
      const dau = f.dau, mauDau = lang.donVi.includes(dau) ? mauLinh(dau) : 0;
      Promise.resolve(ds.length && mayChu.mauQuan ? mayChu.mauQuan(ten, ds) : null)
        .then(() => (mayChu.quaiThang ? mayChu.quaiThang(ten, r.id, { dv: dau.idMayChu, mau: mauDau }) : mayChu.quaiKet(ten, r.id, "be", null, false, { dv: dau.idMayChu, mau: mauDau })))
        .then(kq => nhanRoi(kq, loiBao));
      the.baoGoiY(loiBao);
    } else if (ket === "quai") {
      r.khoa = null; // máy chủ đã thả khi lính cuối hết máu (mauQuan)
      the.baoGoiY("💨 " + ten2 + " · hết lính");
    } else if (ket === "rut") {
      if (r.khoa && r.khoa.ten === tenMinh) r.khoa = null;
      const dau = f.dau;
      if (lang.donVi.includes(dau)) mayChu.quaiKet(ten, r.id, "rut", null, false, { dv: dau.idMayChu, mau: mauLinh(dau) });
    }
  }
  // vật liệu riêng cho hình lính sắp mờ (vật liệu dùng chung giữa các lính: mờ chung thì cả đội mờ theo) -> [[vật liệu, độ đục gốc]]
  function vlMo(h) {
    const ds = [], daCo = new Map();
    h.vo.traverse(o => {
      if (!o.material || o === h.trung) return;
      const nb = m => { if (!daCo.has(m)) { const k = m.clone(); k.transparent = true; k.depthWrite = false; daCo.set(m, k); ds.push([k, m.opacity == null ? 1 : m.opacity]); } return daCo.get(m); };
      o.material = Array.isArray(o.material) ? o.material.map(nb) : nb(o.material);
      o.castShadow = false;
    });
    return ds;
  }
  // lính hết máu: rời đội, báo máy chủ (khoá quái chuyển lính dẫn đầu mới), mờ dần rồi mất
  function linhHet(f, dv) {
    f.linh.delete(dv.id); linhDoi.delete(dv.id); dv.mau = 0; dv.nhatSo = null; soLinhMat++;
    let moi = null;
    if (f.dau === dv) {
      moi = timDauMoi(f);
      if (moi) { f.dau = moi; if (f.r.khoa && f.r.khoa.ten === tenMinh) f.r.khoa.dv = moi.idMayChu; }
    }
    if (mayChu.mauQuan) mayChu.mauQuan(ten, [{ dv: dv.idMayChu, mau: 0 }], moi ? moi.idMayChu : null);
    const h = QV.mat(dv);
    if (h) dangMo.push({ h, con: CDQ.moGiay || 1, vl: vlMo(h) });
    if (am && thay(dv) && trongKhung(dv.x, dv.z)) am.chayTron(0);
    veNut();
    the.baoGoiY("💨 " + dv.ten + " · hết máu");
  }
  // lệnh Đánh: các lính đang chọn tới đánh quái r
  function lenhDanh(r, dsDv) {
    const p = viTri(r);
    if (!ghi.has(r.id) || p.mat || p.trangThai === "chay") return false;
    const nhan = DAU_MAU[mau(r)] + " " + tenLoai(r.ma) + " · Lv " + r.lv;
    if (cuaBan(r)) { the.baoGoiY("⚔️ " + nhan + " đang giao chiến với Thủ lĩnh của " + r.khoa.ten + "."); return false; }
    if (r.khoa && r.khoa.ten === tenMinh && !doi.has(r.id) && !danCuaQuai(r)) { the.baoGoiY("⚔️ " + nhan + " đang giao chiến."); return false; } // Thủ lĩnh của bé
    const ds = dsDv.filter(dv => { const cs = csLinh(dv); return cs && cs.nhipDanh > 0; });
    if (!ds.length) { the.baoGoiY("❌ Không có lính đánh được."); return false; }
    for (const dv of ds) { boQua.delete(dv.id); dv.lenhLuc = performance.now(); dv.lenhDen = null; if (dv.lenhKieu !== "tien_danh") dv.lenhKieu = "di"; }
    const f = moDoi(r, ds, "lenh");
    if (f) the.baoGoiY("⚔️ " + chuQuan(ds) + " · đánh " + nhan);
    return !!f;
  }

  // mũi tên: người thật bay ra lúc nhả dây (h.tuong.khiNha, bỏ lần "nhả" giả lúc vừa đổi động tác < 0,15 giây); chibi / dự phòng
  // sau nhaTenGiay. Tên tới quái đúng lúc lõi trận trừ máu (e.tTrung).
  function banTen(f, dv, e) {
    if (ctx.nghiVe || ctx.chayNen || (!thay(dv) && !thay({ x: f.qx, z: f.qz }))) return;
    const h = hinhLinh(dv), t0 = giay();
    let xong = false;
    const ban = p => {
      if (xong) return; xong = true;
      muiTen.ban(p, { x: f.qx, y: diaHinh.doCaoDi(f.qx, f.qz) + CAO_QUAI * 0.55, z: f.qz }, Math.max(0.08, e.tTrung - giay()), CDQ.tenVong); soTen++;
    };
    if (h && h.tuong) h.tuong.khiNha = p => { if (giay() - t0 < 0.15) return; h.tuong.khiNha = null; ban(p); };
    const g = dv.huongMuon || 0;
    setTimeout(() => ban({ x: dv.x + Math.sin(g) * 0.3, y: diaHinh.doCaoDi(dv.x, dv.z) + 0.85, z: dv.z + Math.cos(g) * 0.3 }), ((CDQ.nhaTenGiay || 0.3) + 0.15) * 1000);
  }

  // PHÒNG VỆ + TIẾN ĐÁNH: lính rảnh tìm quái để đánh
  function quetPhongVe(dt) {
    henQuet -= dt; if (henQuet > 0) return;
    henQuet = CDQ.quetGiay || 0.3;
    if (ctx.chayNen || trongTran) return;
    const dsQ = [];
    for (const r of ghi.values()) {
      const f = doi.get(r.id);
      if (f) { dsQ.push({ id: r.id, x: f.qx, z: f.qz, hung: true, tanCongMinh: true }); continue; } // đội đang đánh: lính gần vào cùng
      const p = viTri(r);
      if (p.mat || p.trangThai === "chay" || !thay(p) || (mien.get(r.id) || 0) > Date.now()) continue; // vừa đánh / rút xong: chưa đánh lại ngay
      const fd = danCuaQuai(r), cuaMinh = r.khoa && r.khoa.ten === tenMinh;
      if (cuaMinh && !fd) continue; // Thủ lĩnh của bé đang tới / đánh con này
      dsQ.push({ id: r.id, x: p.x, z: p.z, hung: !!r.hung, tanCongMinh: !!(fd && fd.giai !== "toi"), banGiu: !!(r.khoa && r.khoa.ten !== tenMinh) });
    }
    if (!dsQ.length) return;
    const dauDoi = new Set([...doi.values()].map(g => g.dau));
    for (const dv of dsLinhMinh()) {
      if (linhDoi.has(dv.id) || dv.trangThai === "danh") continue;
      if (dauDoi.has(dv)) continue; // lính đã rời mà vẫn đứng tên giữ quái trên máy chủ: tự giữ con khác là máy chủ thả con kia, đội còn lại mất phần thắng
      if (dv.duong.length && dv.lenhKieu !== "tien_danh") continue; // đang đi theo lệnh: không rẽ ngang
      const cs = csLinh(dv); if (!cs || !(cs.nhipDanh > 0)) continue;
      const id = DQ.chonBia({ x: dv.x, z: dv.z, kieu: dv.lenhKieu, tamNhin: cs.tamNhin, tam: cs.tam, goc: { x: dv.x, z: dv.z } }, boQua.has(dv.id) ? dsQ.filter(q => !dangBoQua(dv, q.id)) : dsQ,
        { duoiToiDa: DUOI, banKinhQuai: CDQ.banKinhQuai });
      if (id == null) continue;
      const r = ghi.get(id); if (!r) continue;
      if (moDoi(r, [dv], "tu") && !dsQ.find(q => q.id === id).daBao) {
        dsQ.find(q => q.id === id).daBao = true;
        if (thay(dv)) the.baoGoiY("🛡️ " + dv.ten + " · đánh " + tenLoai(r.ma) + " · Lv " + r.lv);
      }
    }
  }

  function capNhatDoi(dt) {
    if (!coQuan) return;
    quetPhongVe(dt);
    const t = giay();
    for (const f of [...doi.values()]) {
      const r = f.r;
      if (!ghi.has(r.id)) { dongDoi(f, null); continue; }
      // lính: rời đội khi bé ra lệnh khác / đuổi quá xa; trong tầm thì đứng đánh, ngoài tầm thì đi tới
      for (const l of [...f.linh.values()]) {
        const dv = l.dv;
        if (!lang.donVi.includes(dv)) { f.td.bo(dv.id); f.linh.delete(dv.id); linhDoi.delete(dv.id); continue; }
        // LỆNH CỦA BÉ ƯU TIÊN SỐ 1 (người dùng 02/12/2026): bé ra lệnh mới -> bỏ trận tự động ngay, làm lệnh của bé; không tự quay lại
        // đánh con này BO_QUA_MS (bé rút lính khỏi quái mạnh thì lính không tự lao vào lại). Bé chạm lại quái = lệnh Đánh, xoá bỏ qua.
        if ((dv.lenhLuc || 0) !== l.lenhLuc) { boQua.set(dv.id, { q: r.id, den: Date.now() + BO_QUA_MS }); roiDoi(f, dv, "lenh"); continue; }
        if (l.kieu === "tu" && DQ.quaXa({ x: dv.x, z: dv.z, goc: l.goc }, { duoiToiDa: DUOI })) { roiDoi(f, dv, "xa"); continue; }
        const kc = Math.hypot(dv.x - f.qx, dv.z - f.qz);
        if (f.td.trongTam(dv.id, kc)) {
          if (dv.trangThai !== "danh") lang.dungDanh(dv, f.qx, f.qz);
          dv.huongMuon = Math.atan2(f.qx - dv.x, f.qz - dv.z);
          f.danh = true; l.gan = null;
        } else if (l.kieu === "tu" && dv.lenhKieu === "giu") {
          if (dv.trangThai === "danh") lang.thoiDanh(dv); // giữ chỗ: quái ra khỏi tầm thì đứng chờ
        } else {
          if (dv.trangThai === "danh") lang.thoiDanh(dv);
          // không tới được tầm đánh (quái đứng giữa cây / đá: lính đứng mãi cạnh đó, trận không bao giờ xong): KET_GIAY giây không
          // lại gần hơn mà đang đứng -> thử các ô quanh quái một lần; vẫn không được thì:
          //   - lính TỰ đánh (Phòng vệ / gặp quái lúc Tiến đánh): rời đội, làm tiếp lệnh của bé (đi tiếp / về chỗ), bỏ qua con này BO_QUA_MS
          //   - lệnh ĐÁNH của bé: LỆNH CỦA NGƯỜI CHƠI ƯU TIÊN SỐ 1 (người dùng 02/12/2026) -> giữ lệnh, chỉ báo 🚧 để bé ra lệnh khác
          if (l.gan == null || kc < l.gan - 0.1) { l.gan = kc; l.ganLuc = t; }
          else if (t - l.ganLuc > KET_GIAY && !dv.duong.length) {
            if (!l.thuVong && thuVong(dv, f, l, t)) { l.thuVong = true; l.gan = kc; l.ganLuc = t; continue; }
            l.thuVong = true;
            if (l.kieu === "lenh") {
              if (!l.baoKet) { l.baoKet = true; the.baoGoiY("🚧 " + dv.ten + " · không tới gần được " + tenLoai(r.ma) + " · ra lệnh khác cho lính"); }
              l.gan = kc; l.ganLuc = t; continue;
            }
            boQua.set(dv.id, { q: r.id, den: Date.now() + BO_QUA_MS }); roiDoi(f, dv, "ket");
            continue;
          }
          if (!l.dich || Math.hypot(l.dich.x - f.qx, l.dich.z - f.qz) > 0.8 || (!dv.duong.length && t > l.henDi)) {
            const cs = csLinh(dv), xa = cs && cs.tam >= 2.5 ? Math.min(kc, cs.tam * 0.8) : 0.6; // cung dừng ở 80 % tầm
            const ux = kc > 0.01 ? (dv.x - f.qx) / kc : 0, uz = kc > 0.01 ? (dv.z - f.qz) / kc : 1;
            l.dich = { x: f.qx, z: f.qz }; l.henDi = t + 0.8;
            if (!lang.lenhDi(dv, { x: Math.floor(f.qx + ux * xa), y: Math.floor(f.qz + uz * xa) })) lang.lenhDi(dv, { x: Math.floor(f.qx), y: Math.floor(f.qz) });
          }
        }
      }
      if (doi.get(r.id) !== f) continue;
      if (f.danh && !f.baoDanh && r.khoa && r.khoa.ten === tenMinh) { // báo máy chủ vào đánh (bé khác thấy)
        f.baoDanh = true; r.khoa.trang = "danh";
        const lan = n => mayChu.quaiDanh(ten, r.id, f.dau.idMayChu).then(kq => { if (!kq.ok && kq.ma === "xa_qua" && n < 3 && doi.get(r.id) === f) setTimeout(() => lan(n + 1), 2000); });
        lan(0);
      }
      // quái tiến về lính gần nhất khi không ai trong tầm của nó (đuổi cung binh), không quá quaiDuoiO ô quanh chỗ bị giữ
      const kcF = id => { const l = f.linh.get(id); return l ? Math.hypot(l.dv.x - f.qx, l.dv.z - f.qz) : Infinity; };
      const gan = f.td.ganNhat(kcF);
      if (gan != null && f.danh && kcF(gan) > (CDQ.quaiTam || 1.3) + 0.2) {
        const lg = f.linh.get(gan).dv, d = kcF(gan), v = (hung ? hung.tocDoLao * 0.6 : 1.2) * dt;
        const nx = f.qx + (lg.x - f.qx) / d * Math.min(v, d - (CDQ.quaiTam || 1.3)), nz = f.qz + (lg.z - f.qz) / d * Math.min(v, d - (CDQ.quaiTam || 1.3));
        if (Math.hypot(nx - f.gx, nz - f.gz) <= (CDQ.quaiDuoiO || 3) && diDuocCua(r)(Math.floor(nx), Math.floor(nz))) { f.qx = nx; f.qz = nz; }
      }
      // lõi trận
      for (const e of f.td.capNhat(t, kcF)) {
        const l = f.linh.get(e.id), dv = l && l.dv;
        if (e.kieu === "danh" && dv) {
          dv.nhatSo = (dv.nhatSo || 0) + 1;
          if (e.cung) banTen(f, dv, e);
          else if (am && !ctx.nghiVe && trongKhung(dv.x, dv.z)) am.chem(0, 0.15);
        } else if (e.kieu === "trung") {
          const hq = hinh.get(r.id);
          if (e.satThuong > 0 && hq) hq.q3.chop(0.15);
          if (am && !ctx.nghiVe && trongKhung(f.qx, f.qz)) { if (e.satThuong > 0) am.trung(0, false); else am.ne(0); }
        } else if (e.kieu === "quai" && dv) {
          dv.mau = e.hp;
          if (am && !ctx.nghiVe && e.satThuong > 0 && trongKhung(dv.x, dv.z)) am.trung(0, false, 0.1);
        } else if (e.kieu === "het") {
          const lh = [...f.linh.values()].find(k => k.dv.id === e.id);
          if (lh) linhHet(f, lh.dv);
        } else if (e.kieu === "ket") { dongDoi(f, e.thang); break; }
      }
    }
    if (!bangTran.hidden && doi.size > 0) veBang();
    // lính hết máu: MỜ DẦN tại chỗ rồi mất (người dùng 02/12/2026: "mờ dần rồi mất", không co nhỏ)
    for (let i = dangMo.length - 1; i >= 0; i--) {
      const c = dangMo[i]; c.con -= dt;
      const k = Math.max(0, c.con / (CDQ.moGiay || 1));
      for (const [m, o0] of c.vl) m.opacity = o0 * k;
      if (c.con <= 0) {
        if (the.boNv) the.boNv.xoa(c.h); else ctx.canh.remove(c.h.vo);
        for (const [m] of c.vl) m.dispose();
        dangMo.splice(i, 1);
      }
    }
  }
  // ================= TC_D12C4c: PHÉP GIÚP QUÂN (người dùng 02/12/2026: "linh hồn của cách đánh là trả lời câu hỏi") =================
  // Đội lính đang đánh có nút ❓ giữa lính và quái; bé chạm -> bảng câu hỏi nhỏ (dt3d_bang_tran.js, trận không dừng). Đúng -> Thủ lĩnh
  // (cách chỗ đánh ≤ banKinhHienDien ô, đang rảnh) hoặc hư ảnh Thủ lĩnh tung MỘT phép ngẫu nhiên trong bộ kỹ năng gán của tướng
  // (lõi dt/dt_phep.js; số ở ky_nang.json khối phep). Phép vào lõi trận (f.td.phep): tăng công / tăng thủ cả đội, hồi máu, đòn vào quái.
  // Lính tự đánh yếu (cauHinh.quan.danhQuai heSoCong / heSoQuai / heSoMau) nên không trả lời thì khó thắng quái mạnh.
  const PH = window.KC_DT_PHEP;
  const CHT = Object.assign({ hanGiay: 15, hoiChieuGiay: 3, banKinhHienDien: 8, xacSuatChinh: 0.4, huAnhGiay: 1.8 }, (cauHinh.quan && cauHinh.quan.hoTro) || {});
  const coPhep = !!(coQuan && PH && window.KC_DT_NGUON_KHO && window.KC_DT_CHON_TD && mayChu.kho);
  let pb = null, soPhep = 0;
  const dsPhep = []; // kịch bản thử: { ma, kieu, nguoi }
  const tamDoi = f => { let x = 0, z = 0, n = 0; for (const l of f.linh.values()) { x += l.dv.x; z += l.dv.z; n++; } return n ? { x: x / n, z: z / n } : { x: f.qx, z: f.qz }; };
  function tungPhep(khoa) {
    const f = doi.get(khoa);
    if (!f || !pb) return null; // trận đã xong khi bé trả lời xong: không còn ai để giúp
    const kn = PH.chon(PH.boPhep(the.soTuong, the.mauTuong ? the.mauTuong() : null), CHT), hu = PH.hieuUng(kn);
    if (!hu) return null;
    const tam = tamDoi(f);
    const ranh = !trongTran && !dangToi && conNghi() <= 0 && lang.donVi.includes(dvTl) && dvTl.mau !== 0;
    const nguoi = PH.nguoiTung({ tl: { x: dvTl.x, z: dvTl.z, ranh }, tam, ch: CHT });
    const huAp = PH.apHeSoNguoi ? PH.apHeSoNguoi(hu, nguoi, CHT) : hu;
    for (const h of f.td.phep(huAp, giay())) { const l = f.linh.get(h.id); if (l) l.dv.mau = h.hp; } // hồi máu: thanh máu lính lên ngay
    pb.tung({ nguoi, dvTl, tam, kn, hu: huAp, huAnhGiay: CHT.huAnhGiay,
      quai: () => (doi.get(khoa) === f ? { x: f.qx, z: f.qz } : null), linh: () => (doi.get(khoa) === f ? [...f.linh.values()].map(l => l.dv) : []) });
    soPhep++; dsPhep.push({ ma: kn.ma, kieu: huAp.kieu, nguoi, heSoNguoi: huAp.heSoNguoi || 1 });
    the.baoGoiY("✨ " + kn.ten);
    return kn;
  }
  // TC_D12C4d1: trận QUÂN ĐÁNH QUÂN (dt3d_quan_danh_quan.js) dùng chung bảng câu hỏi + phép, khoá "tq:<id>"
  let tqh = null;
  const laTq = k => typeof k === "string" && k.startsWith("tq:");
  // phép trong trận quân đánh quân: máy chủ kiểm câu (maLuot) rồi ghi phép vào trận (mọi máy cùng thấy); ở đây chỉ vẽ
  // kieu: ưu tiên phép có hiệu ứng kiểu đó (TC_D12C4d2: đánh công trình = "sat_thuong" cho hình khớp đòn đánh thẳng); không có thì phép bất kỳ
  function chonPhepTq(kieu) {
    const bo = PH.boPhep(the.soTuong, the.mauTuong ? the.mauTuong() : null), loc = kieu ? bo.filter(k => { const h = PH.hieuUng(k); return h && h.kieu === kieu; }) : [];
    const kn = PH.chon(loc.length ? loc : bo, CHT), hu = PH.hieuUng(kn); return hu ? { kn, hu } : null;
  }
  function tungPhepTq(k) {
    if (!tqh || !pb || !tqh.con(k.khoa)) return null;
    const tam = tqh.tam(k.khoa); if (!tam) return null;
    // TC_D12C4d2: câu phòng thủ của công trình: phép đã chọn trước khi chấm, máy chủ ghi cùng lúc chấm (k.phepChon) -> không gửi lại
    const pc = k.phepChon || chonPhepTq(), kn = pc && pc.kn, hu = pc && pc.hu;
    if (!hu) return null;
    const ranh = !trongTran && !dangToi && conNghi() <= 0 && lang.donVi.includes(dvTl) && dvTl.mau !== 0;
    const nguoi = PH.nguoiTung({ tl: { x: dvTl.x, z: dvTl.z, ranh }, tam, ch: CHT });
    const huAp = !k.phepChon && PH.apHeSoNguoi ? PH.apHeSoNguoi(hu, nguoi, CHT) : hu;
    if (!k.phepChon) tqh.phep(k.khoa, huAp, k.maLuot);
    pb.tung({ nguoi, dvTl, tam, kn, hu: huAp, huAnhGiay: CHT.huAnhGiay, quai: () => tqh.dich(k.khoa), linh: () => tqh.linh(k.khoa) });
    soPhep++; dsPhep.push({ ma: kn.ma, kieu: huAp.kieu, nguoi, heSoNguoi: huAp.heSoNguoi || 1, tq: true });
    the.baoGoiY("✨ " + kn.ten);
    return kn;
  }
  const bt = coPhep ? taoBangTran({ mayChu, be: the.be, ch: CHT, lop: document.body, khiXong: k => { if (k.dung) { if (laTq(k.khoa)) tungPhepTq(k); else tungPhep(k.khoa); } veNutHoi(); }, khiHien: k => traNhin(k),
    // bảng ở tới hết trận (người dùng 02/12/2026): trận xong thì chuyển sang trận khác của bé đang đánh, không còn thì đóng
    conTran: k => { if (laTq(k)) return !!(tqh && tqh.con(k)); const f = doi.get(k); return !!(f && f.linh.size); },
    tranKhac: () => { for (const f of doi.values()) if (f.danh && f.linh.size) return f.r.id; return tqh ? tqh.khac() : null; },
    nguonRieng: k => (laTq(k) && tqh && tqh.nguon ? tqh.nguon(k, chonPhepTq) : null) }) : null; // TC_D12C4d2: câu phòng thủ của công trình
  if (bt) {
    try { pb = taoPhepBanDo({ ctx, diaHinh, nhe: !!ctx.nhe, tuongBd: the.tuongBd || null, tuongBe: the.tuongBe || null, cauHinh, layCamera: () => cam.camera }); }
    catch (e) { console.warn("Chưa dựng được hình phép", e); }
  }
  // bảng mở mà che chỗ đánh (máy tính / màn hình ngang: camera để trận ở giữa) -> dời cảnh để trận (quái, lính, nút ❓) nằm trên bảng
  function traNhin(id) {
    const el = document.querySelector(".d3BangHoi");
    if (!el || el.hidden || !cam.keoMh) return;
    let ds;
    if (laTq(id)) { // TC_D12C4d1
      const a = tqh && tqh.tam(id), b = tqh && tqh.dich(id); if (!a || !b) return;
      ds = [[a.x, a.z, 1.2], [b.x, b.z, 1.2], [(a.x + b.x) / 2, (a.z + b.z) / 2, 1.9]];
    } else {
      const f = doi.get(id); if (!f) return;
      const tam = tamDoi(f);
      ds = [[f.qx, f.qz, CAO_QUAI], [tam.x, tam.z, 1.2], [(tam.x + f.qx) / 2, (tam.z + f.qz) / 2, 1.9]].concat([...f.linh.values()].map(l => [l.dv.x, l.dv.z, 1.2]));
    }
    const tren = el.getBoundingClientRect().top - 12;
    let y = 0; for (const [x, z, c] of ds) { const [, sy] = raManHinh(x, diaHinh.doCaoDi(x, z) + c, z); y = Math.max(y, sy); }
    if (y > tren) cam.keoMh(0, -(y - tren + 30));
  }
  const nutHoi = new Map(); // id quái -> nút ❓ của đội đánh con đó
  function veNutHoi() {
    if (!bt) return;
    const st = bt.trangThai();
    // mỗi trận một nút: đội lính đánh quái (khoá = id quái) + trận quân đánh quân có người của bé (TC_D12C4d1, khoá "tq:<id>")
    const dsNut = [...doi.values()].map(f => ({ id: f.r.id, tam: tamDoi(f), q: { x: f.qx, z: f.qz }, co: f.danh && f.linh.size > 0 }))
      .concat(!mayChu.laThachDau && tqh ? tqh.nut().map(n => ({ id: n.khoa, tam: n.tam, q: n.dich, co: true })) : []);
    const conId = new Set(dsNut.map(n => n.id));
    for (const [id, b] of nutHoi) if (!conId.has(id)) { b.remove(); nutHoi.delete(id); }
    for (const n of dsNut) {
      let b = nutHoi.get(n.id);
      if (!b) {
        b = document.createElement("button"); b.type = "button"; b.className = "d3NutHoi"; b.hidden = true; b.setAttribute("aria-label", "Câu hỏi");
        const id = n.id;
        b.addEventListener("pointerdown", e => e.stopPropagation());
        b.addEventListener("click", e => { e.stopPropagation(); if (bt.mo(id)) veNutHoi(); });
        document.body.appendChild(b); nutHoi.set(id, b);
      }
      const tam = n.tam, x = (tam.x + n.q.x) / 2, z = (tam.z + n.q.z) / 2;
      const [sx, sy, truoc] = raManHinh(x, diaHinh.doCaoDi(x, z) + 1.9, z);
      const hien = n.co && !ctx.chayNen && truoc && (thay(n.q) || thay(tam)) && !(st.mo && st.khoa === n.id);
      if (b.hidden === hien) b.hidden = !hien;
      if (!hien) continue;
      b.style.transform = `translate(${Math.round(sx)}px, ${Math.round(sy)}px) translate(-50%, -100%)`;
      const cho = !st.co && st.hoiChieu > 0, chu = st.co ? "❓<small>" + Math.ceil(st.conGiay) + "</small>" : cho ? "⏳" : "❓";
      if (b.dataset.chu !== chu) { b.dataset.chu = chu; b.innerHTML = chu; }
      b.classList.toggle("cho", cho); b.classList.toggle("dang", st.co);
    }
  }
  if (bt) ctx.moiKhung(veNutHoi);
  function moHoi(id) { if (bt && bt.mo(id)) { veNutHoi(); return true; } return false; }
  // hư ảnh ĐỨNG LẠI sau đội suốt lúc bé mở bảng hỏi đáp trận đó mà Thủ lĩnh ở xa (người dùng 02/12/2026: "hư ảnh luôn hiện";
  // dựng một lần, không dựng lại mỗi phép -> đỡ giật). Thôi hỏi đáp / hết trận thì mờ đi.
  if (bt && pb) ctx.moiKhung(() => {
    const st = bt.trangThai();
    let tam = null, q = null;
    if (st.mo && laTq(st.khoa)) { if (tqh && tqh.con(st.khoa)) { tam = tqh.tam(st.khoa); q = tqh.dich(st.khoa); } } // TC_D12C4d1
    else { const f = st.mo ? doi.get(st.khoa) : null; if (f && f.linh.size) { tam = tamDoi(f); q = { x: f.qx, z: f.qz }; } }
    if (!tam || !q) { pb.datHuAnh(null); return; }
    const ranh = !trongTran && !dangToi && conNghi() <= 0 && lang.donVi.includes(dvTl) && dvTl.mau !== 0;
    pb.datHuAnh(PH.nguoiTung({ tl: { x: dvTl.x, z: dvTl.z, ranh }, tam, ch: CHT }) === "hu_anh" ? { tam, quai: q } : null);
  });

  ctx.moiKhung(capNhatDoi);
  const onPageHide2 = () => {
    for (const f of doi.values()) if (lang.donVi.includes(f.dau)) mayChu.quaiKet(ten, f.r.id, "rut", null, true, { dv: f.dau.idMayChu, mau: mauLinh(f.dau) });
  };
  addEventListener("pagehide", onPageHide2);

  // chạm: tia trúng quái đang hiện (không tính quái đang bỏ chạy)
  function trung(tia) {
    const ds = [...hinh.values()].filter(h => h.vo.visible && h.p && h.p.trangThai !== "chay").map(h => h.trung);
    const k = tia.intersectObjects(ds, false)[0];
    const r = k && ghi.get(k.object.userData.id);
    return r ? { q: r, kc: k.distance, vat: k.object } : null; // TC_D06D2: vat = lưới bấm (dt3d_dieu_khien so tâm với nông dân)
  }

  return {
    trung, cham: chamUi, conNghi, dongHo, mauDan, chiSoTl, // TC_D06D6: chiSoTl; TC_D06C2b: mauDan; TC_D06C2d: chạm quái qua chamUi (bong bóng ⚔️ Đánh)
    huy() {
      window.removeEventListener("message", onMsg);
      removeEventListener("pagehide", onPageHide1);
      removeEventListener("pagehide", onPageHide2);
      removeEventListener("keydown", onKey);
      if (bt && bt.dong) bt.dong();
      if (trongTran) { trongTran.khung.remove(); trongTran = null; ctx.nghiVe = false; }
      if (nutDau && nutDau.remove) nutDau.remove();
      if (nutTran && nutTran.remove) nutTran.remove();
      if (bangTran && bangTran.remove) bangTran.remove();
      for (const b of nutHoi.values()) b.remove();
      nutHoi.clear();
    },
    // TC_D06C2g (trụ phòng thủ, dt3d_tru.js): Thủ lĩnh đang tới / đang đánh quái thì trụ không khai chiến; thua trụ thì nghỉ
    banThuLinh: () => !!(dangToi || (trongTran && !trongTran.dan)), datNghi: ms => { nghiDen = Math.max(nghiDen, ms); }, dungTl,
    // TC_D06C2h (trụ bắn nông dân, dt3d_tru.js): thêm nguồn trận ngoài cho nút ⚔️; báo đang trong trận trụ; màn trận quái đang mở;
    // nông dân hết máu bỏ chạy (hình chạy ra xa rồi mất); vẽ lại nút
    themTranNgoai: fn => { dsNgoai.push(fn); veNut(); }, datBanNgoai: fn => { banNgoai = fn; }, dangTran: () => !!trongTran,
    danBoChay, veNut, dangDanh: dv => danh.has(dv.id),
    // TC_D12C4d1: trận quân đánh quân dùng chung bảng hỏi đáp + phép (h: con, khac, nut, tam, dich, linh, phep); lính hết máu mờ dần
    datTranQuan: h => { tqh = h || null; }, moLinh: h => { if (h) dangMo.push({ h, con: CDQ.moGiay || 1, vl: vlMo(h) }); },
    datChonQuan: fn => { chonQuanFn = typeof fn === "function" ? fn : null; },
    moHoi,
    dsCanhBao: () => {
      const ra = [];
      for (const f of doi.values()) if (f.linh.size) ra.push({ khoa: "doi:" + f.r.id, ten: "🪖 " + f.linh.size + " lính" });
      if (tqh && tqh.canhBao) for (const x of tqh.canhBao()) ra.push(x);
      return ra;
    },
    moBang, datAnNut: fn => { anNut = fn || (() => false); veNut(); }, bangMo: () => !bangTran.hidden, // TC_D06D6b
    // TC_D06C5: nông dân bị quái hung dữ tấn công (quái đang lao tới, hoặc trận do quái lao vào) -> dt3d_nong_dan.js báo ⚠️
    biTanCong: dv => { const f = danh.get(dv.id); return !!(f && (f.giai === "lao" || (f.giai === "danh" && f.quaiTruoc))); },
    moc: { // kịch bản thử Chrome
      ds: () => [...ghi.values()].map(r => { const p = viTri(r), h = hinh.get(r.id);
        return { id: r.id, ma: r.ma, lv: r.lv, x: p.x, z: p.z, nhaX: r.x, nhaZ: r.z, trangThai: p.mat ? "mat" : p.trangThai, hien: !!(h && h.vo.visible), mau: mau(r),
          hung: !!r.hung, khoa: r.khoa && r.khoa.ten, khoaTrang: r.khoa && r.khoa.trang, nhan: h && !h.nhan.hidden ? h.nhan.textContent : null,
          mien: (mien.get(r.id) || 0) > Date.now(), thay: thay(p) }; }), // TC_D12C4b: mien, thay (kịch bản chọn quái thử)
      conNghi, nghiDen: () => nghiDen, dangToi: () => dangToi && dangToi.id, trongTran: () => !!trongTran,
      soLanRoi: () => soLanRoi, dsRoiCuoi: () => dsRoiCuoi, bangRoi: () => bangRoi, doRoi: doRoi.moc, // TC_D06C4
      soLao: () => soLao, kenLenh: () => (am && am.thongKe ? (am.thongKe().daKeu || {}).kenLenh || 0 : 0), // TC_D06C2a
      cham: (id, chonTl) => { const r = ghi.get(id); if (r) cham(r, chonTl ? { vaiTro: "thu_linh" } : null); return !!r; },
      // đặt chỗ ở một quái cách Thủ lĩnh (dx, dz) ô (mặc định 1 ô bên phải; chỉ máy chủ giả: thử nhanh, khỏi đi xa);
      // hung = true / false (TC_D06C2a): đặt luôn quái hung dữ / hiền
      keBen: (id, dx, dz, hungMoi) => {
        const r = ghi.get(id), x = Math.floor(dvTl.x) + 0.5 + (dx == null ? 1 : dx), z = Math.floor(dvTl.z) + 0.5 + (dz || 0);
        if (!r || !mayChu._dichQuai || !mayChu._dichQuai(id, x, z, hungMoi)) return false;
        const hd = hungMoi == null ? r.hung : !!hungMoi;
        if (hd !== !!r.hung) xoaHinh(id); // vẽ lại (vòng đỏ)
        Object.assign(r, { x, z, sinhLuc: gio(), khoa: null, chay: null, hung: hd }); dung(id); mien.delete(id); return true;
      },
      chamDiem: id => { const r = ghi.get(id); if (!r) return null; const p = viTri(r); return cam.chieu(p.x, diaHinh.doCaoDi(p.x, p.z) + 0.5, p.z); },
      hoiLai: () => vung.hoiLai(),
      ghiKet, dongTran, khung: () => trongTran && trongTran.fr,
      // TC_D06C2b: trận nông dân
      dau: () => (dau && !nutDau.hidden ? { id: dau.r.id, re: dau.re, chu: nutDau.textContent } : null), // TC_D06C2d
      chamUi: (id, kieu) => { const r = ghi.get(id); if (r) chamUi(r, the.dangChon ? the.dangChon() : null, { pointerType: kieu || "touch" }); return !!r; },
      reVao: id => { const r = ghi.get(id); if (r) moDau(r, true); return !!r; },
      bangTran: () => (bangTran.hidden ? null : [...bangTran.querySelectorAll(".d3BtDong1")].map(b => b.textContent)), // TC_D06C2d
      danDs: () => [...danh.values()].map(f => ({ dv: f.dv.idMayChu, ten: f.dv.ten, quai: f.r.id, giai: f.giai, hp: mauHienTai(f), toiDa: mauDan(f.dv).toiDa, soLuot: f.td ? f.td.soLuot() : 0 })),
      mauDan, danMat: () => soDanMat, danThang: () => soDanThang, nutTran: () => ({ hien: !nutTran.hidden, so: nutTran.textContent }),
      vaoDan: idDv => { const f = [...danh.values()].find(k => k.dv.idMayChu === idDv); if (f) vaoDieuKhien(f); return !!f; },
      bamNutTran: () => nutTran.click(),
      dsDan: () => lang.donVi.filter(d => d.vaiTro === "nong_dan" && !d.laBan).map(d => ({ id: d.idMayChu, ten: d.ten, x: d.x, z: d.z, trangThai: d.trangThai, mau: d.mau == null ? null : d.mau })),
      // đặt quái (máy chủ giả) cạnh nông dân idDv cách (dx, dz) ô
      keBenDan: (id, idDv, dx, dz, hungMoi) => {
        const r = ghi.get(id), dv = lang.donVi.find(d => d.idMayChu === idDv);
        if (!r || !dv || !mayChu._dichQuai) return false;
        const x = Math.floor(dv.x) + 0.5 + (dx == null ? 2 : dx), z = Math.floor(dv.z) + 0.5 + (dz || 0);
        if (!mayChu._dichQuai(id, x, z, hungMoi)) return false;
        const hd = hungMoi == null ? r.hung : !!hungMoi; if (hd !== !!r.hung) xoaHinh(id);
        Object.assign(r, { x, z, sinhLuc: gio(), khoa: null, chay: null, hung: hd }); dung(id); mien.delete(id); return true;
      },
      // TC_D12C4b: quân đánh quái
      doi: () => [...doi.values()].map(f => ({ quai: f.r.id, dau: f.dau.idMayChu, danh: f.danh, x: f.qx, z: f.qz, hp: f.td.hp(),
        linh: [...f.linh.values()].map(l => ({ id: l.dv.idMayChu, loai: l.dv.vaiTro, kieu: l.kieu, mau: mauLinh(l.dv), trangThai: l.dv.trangThai })) })),
      doiThang: () => soDoiThang, linhMat: () => soLinhMat, tenBan: () => soTen, muiTen: () => (muiTen ? muiTen.moc.daBan() : 0), muiTenBay: () => (muiTen ? muiTen.so() : 0),
      lenhDanh: (id, ids) => { const r = ghi.get(id); const ds = dsLinhMinh().filter(d => ids.includes(d.idMayChu)); return !!(r && ds.length && lenhDanh(r, ds)); },
      // đưa quái của một đội tới (x, z) trên máy (kịch bản "không tới được": quái giữa nhà); lính đang mờ dần -> độ đục
      datDoi: (id, x, z) => { const f = doi.get(id); if (!f) return false; f.qx = f.gx = x; f.qz = f.gz = z; return true; },
      boQua: () => [...boQua.entries()].filter(([, b]) => b.den > Date.now()).map(([id, b]) => ({ dv: (lang.donVi.find(d => d.id === id) || {}).idMayChu, q: b.q })),
      dangMo: () => dangMo.map(c => (c.vl.length ? +c.vl[0][0].opacity.toFixed(2) : 1)),
      // TC_D12C4c: phép giúp quân (bảng hỏi đáp + phép)
      phep: () => ({ co: !!bt, so: soPhep, ds: dsPhep.slice(), bang: bt ? bt.trangThai() : null, cau: bt ? bt.moc.cau() : null,
        soCau: bt ? bt.moc.soCau() : 0, soDung: bt ? bt.moc.soDung() : 0, ve: pb ? pb.soDangVe() : 0, huAnh: pb ? pb.soHuAnh() : 0,
        huAnhHien: pb ? pb.huAnhHien() : false, daNong: pb ? pb.daNong() : false, thanhDuoiAn: document.body.classList.contains('d3DangHoi') }),
      dongHoi: () => { if (bt) bt.dong(); },
      nutHoi: () => [...nutHoi.entries()].filter(([, b]) => !b.hidden).map(([id, b]) => { const r = b.getBoundingClientRect(); return { quai: id, chu: b.textContent, x: r.x + r.width / 2, y: r.y + r.height / 2 }; }),
      moHoi: id => (bt ? bt.mo(id) : false), traLoi: i => (bt ? bt.moc.traLoi(i) : null), dapAnDung: () => (bt ? bt.moc.dapAnDung() : null),
      hetGioCau: () => { if (bt) bt.moc.het(); }, bua: id => { const f = doi.get(id); return f ? f.td.bua() : null; },
      tungPhep: id => { const kn = tungPhep(id); return kn ? kn.ma : null; },
      chamBangDan: (id, idDv) => { const r = ghi.get(id), dv = lang.donVi.find(d => d.idMayChu === idDv); if (!r || !dv) return false; cham(r, { vaiTro: "nong_dan", dv }); return true; }
    }
  };
}
// 30/10/2026 17:30 - BƯỚC: TC_D06C1; 04/11/2026 - TC_D06D (thông số quái + nút ⚔️ Đánh ở thanh dưới); 04/11/2026 - TC_D06C2a (quái hung dữ); 04/11/2026 23:xx - TC_D06C2b (nông dân đánh quái)
// 05/11/2026 - BƯỚC: TC_D06C2d (⚔️ Đánh sai nông dân; danh sách trận khi có từ 2 trận)
// 05/11/2026 - BƯỚC: TC_D06C2g (máu Thủ lĩnh còn lại vào / ra trận quái; banThuLinh, datNghi, dungTl cho trụ phòng thủ)
// 06/11/2026 - BƯỚC: TC_D06C2h (trận ngoài ở nút ⚔️: trụ bắn nông dân, hàng có ⚔️ Đánh + 👀 Xem; themTranNgoai, datBanNgoai, danBoChay)
// 06/11/2026 - BƯỚC: TC_D06C4 (thắng quái -> quaiThang, đồ rơi nằm trên đất cho nông dân nhặt, xem quái thấy có thể rơi gì)
// 06/11/2026 - BƯỚC: TC_D06C5 (biTanCong: nông dân bị quái hung dữ tấn công)
// 07/11/2026 23:5x - BƯỚC: TC_D06C7a (quái không đứng trên cổng, quái bị rào kín sống trong vùng rào)
// 10/11/2026 - BƯỚC: TC_D18A (số cân bằng = mặc định + phần quản trị đã sửa, dt/dt_cau_hinh.js)
// 26/11/2026 - BƯỚC: TC_D06D6 (chiSoTl: máu + công / thủ / nhanh / pháp của Thủ lĩnh cho thanh dưới)
// 26/11/2026 - BƯỚC: TC_D06D6b (⚠️ mở bảng trận: mỗi hàng ⚔️ Vào trận + 👀 Tới chỗ; đang có ⚠️ thì ẩn ⚔️)
// 02/12/2026 - BƯỚC: TC_D12C4b (QUÂN ĐÁNH QUÁI: Phòng vệ, lệnh Đánh, Tiến đánh, mũi tên bay, lính hết máu mờ dần, mauQuan / quaiThang)
// 02/12/2026 17:10 - BƯỚC: TC_D12C4b (lính không tới được tầm đánh: thử ô quanh quái, tự đánh thì bỏ + làm tiếp lệnh; lệnh của bé ưu tiên số 1: chỉ báo 🚧)
// 02/12/2026 - BƯỚC: TC_D12C4c (PHÉP GIÚP QUÂN: nút ❓, bảng câu hỏi, Thủ lĩnh / hư ảnh tung phép, dời camera; nhãn máu số nguyên)
// 03/12/2026 - BƯỚC: TC_D12C4d1 (bảng hỏi đáp + phép dùng chung cho trận quân đánh quân (khoá tq:, datTranQuan), moLinh)
// 03/12/2026 - BƯỚC: TC_D12C4d2 (lính đánh công trình: bảng lấy câu phòng thủ qua tqh.nguon, phép chọn trước khi chấm (chonPhepTq))
// 04/12/2026 21:46 - BƯỚC: TC_D12C4d3 (chuyển khoá quái khi lính dẫn đầu rời trận còn sống; trận của đội lính vào bảng ⚠️ và dsCanhBao)
// 09/12/2026 08:40 - BƯỚC: TC_D12C5b3 (truyền mon cho trận quái Thách đấu, thêm huy() dọn DOM & listener)
// 16/12/2026 21:25 - BƯỚC: TC_D12C5b4 (áp hệ số Hư ảnh 80% qua PH.apHeSoNguoi khi tung phép)
