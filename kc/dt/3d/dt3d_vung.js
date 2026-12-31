// ================================================================
// FILE: dt/3d/dt3d_vung.js  (ES module) - THUNG LŨNG THẬT (vào qua lớp máy chủ)
// CHỨC NĂNG: Phần riêng của THUNG LŨNG KHỞI ĐẦU 128 x 128 (vung_dat.json), dùng chung cho trang
//            game kc/dt_thung_lung.html và trang thử kc/dt_thu_3d.html?vung:
//            - vào vùng qua dt_may_chu.js (bản giả localStorage; TC_D02B3 đổi sang Supabase cùng
//              giao diện): Thủ lĩnh ở cổng (lần đầu) hoặc ở chỗ tính từ lệnh cuối; trữ lượng nguồn,
//              công trình, nông dân, kho của bé lấy từ máy chủ
//            - sương mù 3 mức (dt3d_suong_mu.js) nối vào lõi: lệnh đi chỉ qua ô đã biết + mép vùng
//              đen; nguồn còn trong vùng đen thì không chạm chọn được
//            - bé chọn chỗ dựng Lều trại: soi đất xanh / đỏ, chạm lần hai đúng chỗ xanh là dựng (máy
//              tính: rê chuột thấy xanh rồi bấm), Thủ lĩnh tới dựng, xong có nông dân (số trong
//              cau_hinh.json congTrinh.leu), nông dân ra là đi làm ngay
//            - khám phá: chạm nông dân rồi chạm chỗ tối; nút "🔭 Đi khám phá" cho nông dân rảnh
//              (hoặc nông dân đang chọn) tự đi mở vùng đen, mỗi người một hướng
//            - gửi máy chủ: lệnh đi + việc đang làm (lưu "lệnh"), thu hoạch gộp mỗi chuKyGui giây,
//              mặt nạ đã khám phá mỗi chuKyLuuKhamPha giây và lúc rời trang
//            - (TC_D02B3b) gửi thu hoạch xong thì HỎI LẠI máy chủ (cùng nhịp chuKyGui): Thủ lĩnh /
//              nông dân của bạn hiện ra và đi lại (vị trí tính mỗi khung từ lệnh cuối, chỉ hiện khi
//              đứng trong vùng sáng của mình, chạm vào chỉ xem không ra lệnh được); nhà mới của bạn
//              hiện ra, dựng xong thì đổi theo; nguồn cạn máy chủ cho mọc lại thì mọc lại đúng chỗ;
//              máy chủ cắt bớt thu hoạch (bạn lấy trước) thì kho trên máy trừ phần thừa
//            - (TC_D02C) Lều xong thì nút "🔨 Xây" mở menu: Tường cọc gỗ (chạm chỗ đầu rồi chạm 2 lần chỗ
//              cuối đoạn thẳng, kéo tiếp từ chỗ vừa xây), Cổng (3 ô, chạm lên tường dọc thì xoay dọc, đè lên
//              tường của mình được), Tháp canh (2 x 2, nhìn xa 8 ô); giá trừ khỏi kho, giới hạn số; người
//              đang chọn (không thì Thủ lĩnh) đi xây lần lượt; "🔨 Dựng tiếp" cho móng xây dở. Tường + cổng
//              đã xong khép kín = lãnh địa (tô vàng; của bạn tô đỏ): bạn không xây / không vào được
//            - (TC_D03A) chỉ nông dân xây (người đang chọn, không thì nông dân rảnh gần nhất; Thủ lĩnh chỉ Lều
//              trại); chọn nông dân rồi chạm móng đang xây = vào xây cùng (nhiều người nhanh hơn); lệnh đi gửi
//              kèm công trình đang xây để máy chủ giữ tiến độ. Thu hoạch gửi lúc ĐỒ VỀ KHO (sự kiện "cat" kèm
//              nguồn) -> kho máy chủ = kho trên máy, không vượt sức chứa; kho đầy thì báo. Vào lại sau khi vắng
//              mặt: báo phần dân làng đã làm (vao.vang). Ẩn trang quá vangMat.sauGiay giây rồi mở lại: tải lại
//              trang để lấy phần máy chủ đã tính bù. (TC_D06F: nay trang ẩn vẫn chạy nền, chỉ tải lại khi trình duyệt
//              đóng băng trang làm mất liên lạc máy chủ quá vangMat.sauGiay giây.) Lời báo mới theo giọng chuyên nghiệp (Ke_Hoach_Dau_Truong mục 11).
//              Góp ý người dùng thử: đang chọn chỗ xây thì chuột phải / Esc (máy tính), giữ ngón ~0,7 giây (điện
//              thoại) = bỏ chỗ đầu đoạn tường, lần nữa = thôi xây; cổng có nút "🔄 Xoay cổng" (phím R) đổi ngang / dọc.
//              Nút "🔭 Đi khám phá" chỉ hiện khi cau_hinh lang.khamPhaTuDo.mo (người dùng: tự dò đường dành cho
//              quân do thám, tốn lương thực, phải nâng cấp, từ Đồ đồng); Đồ đá khám phá bằng tay.
//            - (TC_D03B1) menu Xây thêm Nhà ở (+3 chỗ ở) + 4 kho riêng (Kho gỗ / đá / vàng / Vựa lương thực, mỗi kho
//              một loại, nông dân về chỗ cất gần nhất đúng loại); chạm Lều trại (cả khi chưa chọn ai) -> nút "🧑‍🌾 Sinh
//              nông dân" (chỉ nhà chính sinh nông dân; giá + giây ở cau_hinh congTrinh.leu.sinh), ô "👥 dân số/chỗ ở";
//              máy chủ ra người theo giờ máy chủ, tới giờ thì hỏi lại ngay để nhận người mới (đứng chờ việc, dấu "!").
//            - (TC_D03B2) menu Xây thêm 🌾 Ruộng (3 x 3, đặt ở bất kỳ chỗ nào hợp lệ; ô xanh gợi ý quanh Lều); chọn nông dân rồi chạm
//              ruộng = ra gặt (lúa chưa chín thì đứng chờ); chạm ruộng khi chưa chọn nông dân = xem ruộng (giây còn lại tới
//              chín / thành cỏ, lúa còn, số người gặt) + nút "🌱 Trồng lại" khi là bãi đã gặt; người vừa gặt ruộng đó
//              đang rảnh thì tự ra lại. Giờ ruộng máy chủ trả đổi sang đồng hồ của lõi (gioLoi); hỏi lại máy chủ thì
//              lúa của ruộng mình theo máy chủ (lang.dongBoRuong). Lời báo vắng mặt có số ruộng gặt xong.
// HÀM KHAI RA:
//   vaoThungLung(the) -> Promise<vung>   (gọi sau khi đã dựng lõi + các phần vẽ, trước khung đầu)
//     the = { ctx, cam, lang, banDo, cauHinh, diaHinh, boNv, dk, uiDk (ui đã đưa cho dk: thêm móc),
//             be: { ten, hoSo, tenThuLinh }, themNongDan(x, z) -> dv, $, baoGoiY, kho (localStorage | null),
//             capNhatKho? () (vẽ lại thanh tài nguyên khi kho bị trừ, TC_D02B3b) }
//     vung = { dvTl, hTl, suong, veSuong, mayChu, vao, batDau() (sau khung đầu), moc (kịch bản thử),
//              laLanhDia(x, y) (TC_D06A, 30/10/2026: ô thuộc lãnh địa của bé bất kỳ, cho quái tránh; TC_D06C7a: gồm cả lãnh địa máy chủ gửi),
//              quanhDau { quai, nghiDen }, ngheQuanh(f(kqLayQuanh)), hoiLai(), tlBan(chu) -> { dv, h } | null (TC_D06C1) }
//   TC_D06C1: Thủ lĩnh của bạn có dv.danhQuai = { x, z } (phần quái đặt) và đã tới nơi -> trangThai "danh" (động tác đánh).
//   Không vào được (thung lũng đầy...): ném lỗi, err.lyDo là câu cho bé.
//     the.mayChu (TC_D02B3a): máy chủ thật dt/dt_may_chu_sb.js (trang game); không có thì máy chủ giả.
//     Có máy chủ thật: nguồn cạn chỉ mọc lại theo máy chủ (lang.datMocTheoMayChu, TC_D02B3b).
// BƯỚC: TC_D02B2b (tách từ chế độ ?vung của dt3d_thu.js, TC_D02B2a); TC_D02B3a (máy chủ Supabase, sửa
//       trữ lượng theo số máy chủ trả, lều của bạn khác không là chỗ cất đồ); TC_D02B3b (hỏi lại máy
//       chủ: thấy bạn đi lại, nhà của bạn, mọc lại theo giờ máy chủ, trừ kho phần máy chủ cắt);
//       TC_D02C (menu Xây: tường, cổng, tháp canh; lãnh địa); TC_D03A (nông dân xây, tiến độ máy chủ, vắng mặt, sức chứa);
//       TC_D03B1 (4 kho, nhà ở, dân số, Lều sinh nông dân); TC_D03B2 (ruộng); TC_D03C (Chòi hái lượm, Chòi mỏ)
// NGÀY (05/11/2026 TC_D06F: chạy nền, chỉ tải lại khi trang bị đóng băng): 27/10/2026; 27/10/2026 18:55; 27/10/2026 20:55; 28/10/2026 00:05; 28/10/2026 10:50; 28/10/2026 12:17; 28/10/2026 15:30; 28/10/2026 19:05; 28/10/2026 23:35
// TC_D06C2g (05/11/2026): menu Xây + 🏹 Trụ tên; vaoVung.congTrinh (bảng kc_dt_loai_cong_trinh) ghi đè số công trình; trụ: máu, đống
//   gạch (hongLuc), câu (chỉ chủ trụ) theo máy chủ; Thủ lĩnh dvTl.mau (máu còn lại, không tự hồi)
// PHỤ THUỘC: dt/dt_ban_do.js (KC_DT_BAN_DO), dt/dt_may_chu.js (KC_DT_MAY_CHU), dt3d_suong_mu.js, dt3d_o_xay.js
// ================================================================
import { taoVeSuong } from "./dt3d_suong_mu.js";
import { taoSoiDat, taoVeLanhDia } from "./dt3d_o_xay.js";
import { hoSoLinh, themNgua, laNgua, taoCoTapHop, taoBangNhaSinh } from "./dt3d_linh.js"; // TC_D12C3

const BD = window.KC_DT_BAN_DO, MC = window.KC_DT_MAY_CHU, NV = window.KC_NV, KC_LANG = window.KC_DT_LANG;
const VIEC_DAU = ["cay", "cay", "bui_trai_cay"]; // nông dân vừa ra: 2 người chặt cây, 1 người hái trái cây
// Menu "🔨 Xây" (TC_D02C): thứ tự nút, biểu tượng. TC_D03B1: 4 kho riêng + Nhà ở
const MENU_XAY = [["tuong", "🧱"], ["cong", "🚪"], ["thap_canh", "🗼"], ["tru_ten", "🏹"], ["nha_o", "🏠"], ["ruong", "🌾"], // TC_D06C2g: + Trụ tên
  ["kho_go", "📦🪵"], ["kho_da", "📦🪨"], ["kho_vang", "📦🟡"], ["vua_luong_thuc", "📦🍖"], // 23/11/2026 KC_03C2: kho vàng mỏ 🟡
  ["choi_hai_luom", "🧺"], ["choi_mo", "⛏️"], // TC_D03B2: + Ruộng; TC_D03C: + 2 chòi
  ["trai_bo_binh", "🛡️"], ["bai_tap_ban", "🎯"], ["chuong_ngua", "🐎"], ["tram_xa", "⚕️"], ["xuong_cong_thanh", "⚙️"]]; // TC_D12C3: nhà sinh lính
const LA_KHO = { kho_go: "go", kho_da: "da", kho_vang: "vang", vua_luong_thuc: "luong_thuc" }; // kho -> loại tài nguyên chứa
const LA_CHOI = { choi_hai_luom: "🧺", choi_mo: "⛏️" }; // TC_D03C: chòi = chỗ cất (congTrinh.*.cat), không thêm sức chứa

export async function vaoThungLung(the) {
  const { ctx, cam, lang, banDo, cauHinh, boNv, dk, uiDk, be, $, baoGoiY, themNongDan } = the;
  const CB = cauHinh.banDo, CT = cauHinh.congTrinh, W = banDo.rong, H = banDo.cao;
  const ten = be.ten, tenChuan = String(ten).trim().toLowerCase();
  const mauPhe = chu => (the.mauPheCua ? the.mauPheCua(chu) : (window.KC_DT_MAU_PHE ? KC_DT_MAU_PHE.mau(cauHinh, chu) : null)); // TC_D12C4e + TC_D12C4e2
  const R = CT.leu.rong, S = CT.leu.sau;
  // TC_D12C3: nhà sinh lính + lính (dt_nha_sinh.js; cấu hình quan.loai.*)
  const NS = window.KC_DT_NHA_SINH;
  const laQuan = l => !!(cauHinh.quan && cauHinh.quan.loai && cauHinh.quan.loai[l]);
  const laNhaSinhL = l => !!NS && NS.laNhaSinh(cauHinh, l);
  const tenLinh = l => { const L = (cauHinh.quan && cauHinh.quan.loai[l]) || {}; return (L.tenThoiKy && L.tenThoiKy[be.thoiKy || "do_da"]) || L.ten || l; };
  // Phá hủy công trình của mình (Codex TC_D06C1; TC_D06C2d: máy chủ ghi nhận trước, bạn khác thấy mất, tải lại không hiện lại).
  // Máy chủ xoá ngay (không hoàn tài nguyên); máy bé cho công trình sụp dần PHA_HUY_GIAY giây rồi mới bỏ.
  // TC_D06C7c: phá được cả Lều trại của mình (dời làng): bỏ Lều ngay khỏi làng (nút 🏕️ Dựng lều hiện lại, chỗ cất / sức chứa / chỗ ở
  // của Lều thôi tính: dt_lang.js dungDuoc), hàng chờ sinh được hoàn lương thực (kho máy chủ trả).
  const PHA_HUY_GIAY = 30;
  const duocPhaHuy = ct => !!ct && ct.cuaMinh !== false && ct.xong && ct.phaHuyLuc == null && !ct.dangPha;
  const phaHuy = async ct => {
    if (!duocPhaHuy(ct) || !mayChu.phaHuy) return false;
    ct.dangPha = true;
    const kq = await mayChu.phaHuy(ten, ct.id);
    ct.dangPha = false;
    if (!kq.ok) { baoGoiY("❌ " + kq.lyDo); return false; }
    ct.phaHuyLuc = lang.bayGio();
    if (ct === leuBe) { leuBe = null; leuMo = false; hang = kq.hang || null; if (kq.coVan) coVan = chuanCoVan(kq.coVan); nhanKho(kq.kho); }
    else if (kq.kho && ct.hangSinh) { nhanKho(kq.kho); ct.hangSinh = null; } // TC_D12C3: lính đang chờ sinh được hoàn
    setTimeout(() => { if (lang.congTrinh.includes(ct)) lang.boCongTrinh(ct); capNhatNut(); }, PHA_HUY_GIAY * 1000);
    return true;
  };

  // ---------------- Vào vùng: trạng thái chung từ máy chủ ----------------
  // TC_D06C4: máy chủ thử trên máy dùng bảng rơi đồ mặc định du_lieu/roi_do.json (máy chủ thật đọc bảng Supabase)
  const roiDo = the.mayChu ? null : await fetch(new URL("../du_lieu/roi_do.json", import.meta.url), { cache: "no-cache" }).then(r => r.json()).catch(() => null);
  const mayChu = the.mayChu || MC.taoMayChuGia({ vung: banDo, cauHinh, cauHinhTranDau: the.cauHinhTranDau || {}, kho: the.kho, roiDo });
  const vao = await mayChu.vaoVung(ten, be.hoSo.chungLoai);
  if (!vao.ok) throw Object.assign(new Error(vao.lyDo), { lyDo: vao.lyDo });
  // TC_D06C2g: số công trình từ bảng kc_dt_loai_cong_trinh (máy chủ Supabase trả congTrinh): ghi đè số mặc định của cau_hinh.json;
  // trụ máy chủ không trả (chưa mở) thì bỏ khỏi menu
  if (vao.congTrinh && typeof vao.congTrinh === "object") {
    for (const loai in vao.congTrinh) CT[loai] = vao.congTrinh[loai];
    for (const loai in CT) if (CT[loai] && CT[loai].tru && !vao.congTrinh[loai]) delete CT[loai];
  }
  if (the.mayChu) lang.datMocTheoMayChu(true); // bản đồ chung: cây / mỏ cạn chỉ mọc lại theo máy chủ
  // TC_D12C4e2: màu phe đã chọn trong vùng (đồng bộ lúc vào và mỗi chu kỳ)
  async function hoiMauPhe() {
    if (!mayChu.mauPheDs) return null;
    const kq = await mayChu.mauPheDs(ten).catch(() => null);
    if (kq && kq.ok && the.capNhatMauPhe) the.capNhatMauPhe(kq.ds);
    return kq;
  }
  async function chonMauPhe(soMau) {
    if (!mayChu.chonMauPhe) return { ok: false, ma: "mang", lyDo: "Chưa hỗ trợ đổi màu." };
    const kq = await mayChu.chonMauPhe(ten, soMau).catch(() => ({ ok: false, ma: "mang", lyDo: "Không kết nối được máy chủ." }));
    if (kq && Array.isArray(kq.ds) && the.capNhatMauPhe) the.capNhatMauPhe(kq.ds);
    return kq;
  }
  let [quanh] = await Promise.all([mayChu.layQuanh(ten), hoiMauPhe()]);
  if (!quanh || !quanh.ok) {
    await new Promise(r => setTimeout(r, 600));
    quanh = await mayChu.layQuanh(ten).catch(() => null);
  }
  if (!quanh || !quanh.ok) {
    const lyDo = (quanh && quanh.lyDo) || "Chưa tải được dữ liệu thung lũng. Con kiểm tra mạng rồi tải lại trang nhé!";
    throw Object.assign(new Error(lyDo), { lyDo });
  }
  for (const n of quanh.nguon || []) lang.capNhatNguon(n.ma, n.con);
  for (const k in vao.kho) if (k in lang.kho) lang.kho[k] = vao.kho[k];

  // ---------------- Sương mù -> lõi ----------------
  const suong = BD.taoSuongMu(W, H);
  suong.nap(vao.khamPha);
  const veSuong = taoVeSuong(ctx, suong);
  const soiLai = () => {
    const ds = lang.donVi.map(d => ({ x: d.x, z: d.z, r: BD.tamNhinDv(cauHinh, d.vaiTro, lang.chungLoai) })); // TC_D12C4a: lính soi theo tầm nhìn loại
    for (const c of lang.congTrinh) if (c.xong && c.chu === tenChuan) ds.push({ x: c.x + c.rong / 2, z: c.y + c.sau / 2, r: BD.tamNhinCt(CB, c.loai, lang.chungLoai) });
    if (suong.soi(ds)) { veSuong.capNhat(); moiSang = true; }
  };
  // TC_D06C2i: vừa soi sáng chỗ mới -> hỏi máy chủ sớm (tối đa HOI_SOM_MS một lần) để thấy tường / nhà của bạn kịp tránh
  let moiSang = false, hoiSomLuc = 0;
  const HOI_SOM_MS = 2000;
  const daBiet = (x, y) => suong.daKham[y * W + x] === 1;
  lang.datBiet(daBiet, soiLai, dv => BD.timBienKhamPha(lang, suong, dv.x, dv.z,
    lang.donVi.filter(d => d !== dv && d.tuKhamPha && d.dich).map(d => d.dich), CB.cachNhauKhamPha));

  // ---------------- Lãnh địa (TC_D02C) ----------------
  // Tường + cổng ĐÃ XONG của mỗi bé (của mình + của bạn máy chủ đã cho thấy) -> loang ô tính lãnh địa
  const lanhDia = BD.taoBoLanhDia(W, H), veLd = taoVeLanhDia(ctx, the.diaHinh, W, H);
  const oRaoMinh = new Map(); // ô -> công trình tường / cổng của mình (cả móng): cổng đè tường, đoạn tường nối góc
  let ldDoi = false, soOLd = -1;
  lang.nghe(su => {
    const ct = su.ct;
    if (!ct || !BD.LA_RAO[ct.loai]) return;
    const co = su.loai !== "bo_cong_trinh";
    if (su.loai === "cong_trinh" || su.loai === "bo_cong_trinh") {
      if (ct.cuaMinh !== false) for (let oy = ct.y; oy < ct.y + ct.sau; oy++) for (let ox = ct.x; ox < ct.x + ct.rong; ox++) { if (co) oRaoMinh.set(oy * W + ox, ct); else oRaoMinh.delete(oy * W + ox); }
      if (co && !ct.xong) return;
    } else if (su.loai !== "xay_xong") return;
    lanhDia.dat(ct.chu, ct.x, ct.y, ct.rong, ct.sau, co);
    ldDoi = true;
  });
  // TC_D06C7a: lãnh địa MỌI bé do máy chủ gửi (lanhDia [{ chu, mat }], cả rào bé chưa khám phá / chưa tải): quái tránh đúng như máy chủ,
  // không lọt vào làng bạn chỉ vì máy này chưa biết đủ tường. Máy chủ cũ (chưa chạy SQL TC_D06C7a) không gửi thì giữ cách cũ.
  let ldMayChu = null; // gộp mọi bé: 1 = ô trong lãnh địa của ai đó
  function nhanLdMayChu(ds) {
    if (!Array.isArray(ds)) return;
    let gop = null;
    for (const d of ds) {
      const m = d && typeof d.mat === "string" ? BD.giaiMaLanhDia(d.mat, W, H) : null;
      if (!m) continue;
      if (!gop) gop = m; else for (let i = 0; i < m.length; i++) gop[i] |= m[i];
    }
    ldMayChu = gop;
  }
  nhanLdMayChu(quanh.lanhDia || vao.lanhDia);
  const laLdMayChu = (x, y) => !!ldMayChu && x >= 0 && y >= 0 && x < W && y < H && ldMayChu[y * W + x] === 1;
  const laTuongMinh = (x, y) => { const c = oRaoMinh.get(y * W + x); return !!c && c.loai === "tuong" && x >= 0 && y >= 0 && x < W && y < H; };
  const laRaoMinh = (x, y) => x >= 0 && y >= 0 && x < W && y < H && oRaoMinh.has(y * W + x);
  // Vẽ lại lãnh địa + báo bé khi lãnh địa của mình vừa khép / rộng ra / bị hở
  function capNhatLd(im) {
    if (!ldDoi) return;
    ldDoi = false;
    const khac = [];
    for (const chu of new Set([...ctBan.values()].map(c => c.chu))) { const m = lanhDia.cua(chu); if (m) khac.push(m); }
    veLd.ve(lanhDia.cua(tenChuan), khac);
    const so = lanhDia.soO(tenChuan);
    if (!im && soOLd >= 0 && so !== soOLd) {
      if (so > 0 && soOLd === 0) baoGoiY("🎉 Con đã rào kín làng! Lãnh địa có " + so + " ô (tô vàng): bạn khác không vào được, không xây được trong đó.");
      else if (so > soOLd) baoGoiY("🎉 Lãnh địa rộng ra: " + so + " ô.");
      else if (so === 0) baoGoiY("⚠️ Tường đang hở nên chưa có lãnh địa. Con rào kín lại nhé!");
    }
    soOLd = so;
  }

  // ---------------- Công trình ----------------
  let leuBe = null;
  const ctBan = new Map(); // nhà của bạn: id máy chủ -> công trình lõi (TC_D02B3b)
  const suaXongMinh = new Map(); // TC_D06C7e: id -> lúc máy này sửa xong (máy chủ còn trả sua cũ thì bỏ qua một lúc)
  // TC_D03B2: giờ ruộng máy chủ trả (giờ máy chủ) -> đồng hồ của lõi (máy bé lệch giờ vẫn chín đúng lúc)
  const gioLoi = t => (t == null ? null : t - (mayChu.gio() - lang.bayGio()));
  const ruongMc = c => ({ trongLuc: gioLoi(c.trongLuc), gatLuc: gioLoi(c.gatLuc), con: c.con });
  function nhanCongTrinh(c) {
    const ct = lang.themCongTrinh(Object.assign({ id: c.id, chu: c.chu, cuaMinh: c.chu === tenChuan, loai: c.loai, x: c.x, y: c.y, rong: c.rong, sau: c.sau, xong: !!c.xongLuc,
      giayXay: (CT[c.loai] || CT.leu).giayXay, cap: c.cap || 1, tienDo: Number.isFinite(c.tienDo) ? c.tienDo : 0, xayLuc: c.xayLuc }, // TC_D03A: tiến độ máy chủ giữ
      c.loai === "ruong" && Number.isFinite(c.trongLuc) ? ruongMc(c) : {}, // TC_D03B2: lúa theo máy chủ
      truMc(c), // TC_D06C2g: máu, đống gạch, câu của trụ
      laNhaSinhL(c.loai) ? { hangSinh: c.hangSinh || null, tapHop: c.tapHop || null } : {})); // TC_D12C3
    if (c.chu !== tenChuan) ctBan.set(c.id, ct);
    else if (c.loai === "leu") leuBe = ct;
    apHong(ct); // TC_D06C7b: rào đã sụp không tính lãnh địa
    return ct;
  }
  for (const c of quanh.congTrinh || []) nhanCongTrinh(c);
  capNhatLd(true);
  // TC_D06C2g: phần trụ trong bản ghi máy chủ (máu còn, lúc thành đống gạch, có câu chưa; câu + đáp án chỉ chủ trụ nhận)
  function truMc(c) {
    if (!CT[c.loai] || !(CT[c.loai].tru || CT[c.loai].danh || (mayChu.laThachDau && c.loai === "leu"))) return {}; // TC_D06C7b; TC_D12C5b3: Lều Thách đấu đồng bộ máu/sụp
    return { mau: Number.isFinite(c.mau) ? c.mau : null, hongLuc: Number.isFinite(c.hongLuc) ? c.hongLuc : null, coCau: !!c.coCau, cau: Array.isArray(c.cau) ? c.cau : null,
      ban: Array.isArray(c.ban) ? c.ban : null, // TC_D06C2h: phát bắn gần nhất [{ luc (giờ máy chủ), dv (id máy chủ), trung }]
      soCau: Number.isInteger(c.soCau) ? c.soCau : null, // TC_D06C7d: số câu riêng (bé mua bằng vàng; null = số của loại)
      sua: suaMc(c) }; // TC_D06C7e: đang được nông dân sửa { tienDo, giay }
  }
  function suaMc(c) { return c.sua && Number.isFinite(c.sua.giay) ? { tienDo: Number(c.sua.tienDo) || 0, giay: c.sua.giay } : null; }
  // TC_D06C7e: công trình của mình đang sửa: tiến độ máy này tự chạy (nông dân đứng sửa); máy chủ chỉ sửa khi đi trước, hoặc báo đã xong
  function hopSua(ct, c) {
    const m = suaMc(c);
    if (m && Date.now() - (suaXongMinh.get(ct.id) || 0) < 15000) return null; // vừa sửa xong ở máy này: chờ máy chủ chốt
    if (!m || !ct.sua) return m;
    return { tienDo: Math.max(ct.sua.tienDo || 0, m.tienDo), giay: m.giay };
  }
  // TC_D06C7b: hàng rào / cổng vừa thành đống gạch (bé khác đánh sập) thì thôi tính lãnh địa ngay (ô vẫn là đống gạch tới khi máy chủ dọn)
  function apHong(ct) {
    if (!ct || ct.hongLuc == null || ct.boLd || !BD.LA_RAO[ct.loai] || !ct.xong) return;
    ct.boLd = true;
    lanhDia.dat(ct.chu, ct.x, ct.y, ct.rong, ct.sau, false);
    ldDoi = true;
  }
  function dongBoCongTrinh(ds) {
    const con = new Set(), conMinh = new Set();
    for (const c of ds || []) {
      if (c.chu === tenChuan && laNhaSinhL(c.loai)) { // TC_D12C3: hàng sinh + ⛳ theo máy chủ (vừa đổi ở máy này thì chờ một lúc)
        const ct = lang.congTrinh.find(x => x.id === c.id);
        if (ct && Date.now() - (ct.hangDoiLuc || 0) > 2500) { ct.hangSinh = c.hangSinh || null; ct.tapHop = c.tapHop || null; }
      }
      if (c.chu === tenChuan && CT[c.loai] && (CT[c.loai].tru || ((CT[c.loai].danh || (mayChu.laThachDau && c.loai === "leu")) && (c.hongLuc != null || c.mau != null || c.soCau != null)))) { // TC_D06C7d: + số câu riêng; TC_D12C5b3: + Lều Thách đấu
        // TC_D06C2g: trụ của mình: máu / đống gạch / câu theo máy chủ; TC_D06C7b: công trình của mình bị bé khác đánh (máu, đống gạch)
        conMinh.add(c.id);
        const ct = lang.congTrinh.find(x => x.id === c.id);
        if (ct) {
          const sua = hopSua(ct, c), mau = ct.mau; Object.assign(ct, truMc(c), { sua }); if (suaXongMinh.has(ct.id) && !sua && c.sua) ct.mau = mau; apHong(ct);
          if (mayChu.laThachDau && ct === leuBe && ct.hongLuc != null) { leuBe = null; leuMo = false; capNhatNut(); }
        }
        continue;
      }
      if (c.chu === tenChuan) { // nhà của mình: máy này tự giữ; TC_D03B2: lúa của ruộng theo máy chủ (trồng muộn hơn / đã gặt hết / máy khác trồng lại)
        if (c.loai === "ruong" && Number.isFinite(c.trongLuc)) lang.dongBoRuong(c.id, ruongMc(c));
        continue;
      }
      con.add(c.id);
      const ct = ctBan.get(c.id);
      if (!ct) nhanCongTrinh(c);
      else {
        if (c.xongLuc) lang.xongCongTrinh(ct);
        else if (Number.isFinite(c.tienDo)) ct.tienDo = c.tienDo; // TC_D03A: nhà bạn lớn theo tiến độ máy chủ
        if (c.loai === "ruong" && Number.isFinite(c.trongLuc)) Object.assign(ct, ruongMc(c)); // TC_D03B2: ruộng bạn chín / gặt theo máy chủ
        Object.assign(ct, truMc(c)); // TC_D06C2g
        apHong(ct); // TC_D06C7b
      }
    }
    // Máy chủ trả mọi nhà ở vùng đã khám phá (chỉ thêm, không bớt): nhà bạn đã thấy mà nay không còn
    // là đã bị bỏ (TC_D02C: bạn đặt cổng đè lên tường)
    for (const [id, ct] of ctBan) if (!con.has(id)) { lang.boCongTrinh(ct); ctBan.delete(id); }
    // TC_D06C2g: trụ của mình đã thành đống gạch mà máy chủ thôi trả (quá hongGiay giây) thì bỏ
    if (ds) for (const ct of lang.congTrinh.filter(c => c.cuaMinh !== false && c.hongLuc != null && !conMinh.has(c.id))) lang.boCongTrinh(ct);
  }

  // ---------------- Thủ lĩnh + nông dân ----------------
  let dangNap = true; // đang dựng lại theo máy chủ: không gửi lại lệnh cũ
  const viTriCua = d => (d.lenh ? BD.viTriTuLenh(lang, d.lenh, mayChu.gio(), null, tenChuan) : { x: d.x, z: d.z, xong: true });
  const dvMcTl = vao.donVi.find(d => d.loai === "thu_linh");
  const pTl = viTriCua(dvMcTl);
  const dvTl = lang.themDonVi("thu_linh", pTl.x, pTl.z, be.tenThuLinh || "Thủ lĩnh");
  dvTl.idMayChu = dvMcTl.id;
  dvTl.mau = Number.isFinite(dvMcTl.mau) ? dvMcTl.mau : null; // TC_D06C2g: máu Thủ lĩnh máy chủ giữ (null = đầy, không tự hồi)
  const hTl = boNv.tao(dvTl, "thu_linh", be.hoSo, the.tuongBe); // TC_D05C0b2: tướng thật (đã tải ở màn tải đầu) hoặc KayKit
  soiLai();
  // Lều đang dựng dở: Thủ lĩnh dựng tiếp SAU khi nạp xong (gửi lại lệnh kèm công trình để máy chủ tính tiến độ)
  if (!(leuBe && !leuBe.xong) && !pTl.xong) lang.lenhDi(dvTl, { x: dvMcTl.lenh.den[0], y: dvMcTl.lenh.den[1] }); // đang đi dở: đi tiếp

  const dsNd = [];
  // TC_D03A (người dùng): tự dò đường dành cho quân do thám từ Đồ đồng; Đồ đá chỉ khám phá bằng tay
  const coTuKham = !!(cauHinh.lang.khamPhaTuDo && cauHinh.lang.khamPhaTuDo.mo);
  const ctMinh = id => lang.congTrinh.find(c => c.id === id && c.cuaMinh !== false && !c.xong) || null;
  function nhanNongDan(d) {
    const cu = dsNd.find(x => x.idMayChu === d.id);
    if (cu) return cu; // đã có (báo xong lều sau khi máy chủ đã sinh sẵn nông dân)
    const p = viTriCua(d), l = d.lenh;
    const dv = themNongDan(p.x, p.z);
    dv.idMayChu = d.id; dsNd.push(dv);
    dv.mau = Number.isFinite(d.mau) ? d.mau : null; // TC_D06C2b: máu nông dân máy chủ giữ (null = đầy, không tự hồi)
    const n = l && l.viec != null ? lang.nguonTheoMa(l.viec) : null;
    const ctXay = l && Number.isInteger(l.xay) ? ctMinh(l.xay) : null;
    if (ctXay) lang.lenhXay(dv, ctXay, (l.hang || []).map(ctMinh).filter(Boolean)); // TC_D03A: đang xây thì xây tiếp
    else if (n && (lang.dangSong(n) || lang.choRuong(n))) lang.giaoViec(dv, n); // TC_D03B2: ruộng đang lớn: ra đứng chờ
    else if (l && l.khamPha) { if (!coTuKham || !lang.khamPhaTuDo(dv)) dv.ranh = true; }
    else if (l && !p.xong) lang.lenhDi(dv, { x: l.den[0], y: l.den[1] });
    else if (l && l.viec != null) dv.ranh = true; // nguồn đang làm đã hết: đứng chờ việc
    else if (!l || (l.xay == null && !l.khamPha)) dv.ranh = true; // TC_D03A: không có việc (xây xong lúc vắng mặt...): dấu "!"
    return dv;
  }
  for (const d of vao.donVi) if (d.loai === "nong_dan") nhanNongDan(d);

  // TC_D12C3: LÍNH của bé: máy chủ sinh ở nhà sinh (cả lúc vắng). TC_D12C4a: lính VÀO LÕI LÀNG (lang.themDonVi, vaiTro = loại quân)
  // như nông dân: đi theo đường A* + sương mù, tốc độ riêng dv.tocDo (đội: lính chậm nhất), soi sáng theo tầm nhìn loại, chỗ ở tính
  // trong lang.danSo. Lệnh gửi máy chủ THEO NHÓM (guiQuan -> mayChu.lenhQuan, một lần gọi cho cả đội). Đang đi dở lúc tải trang:
  // đi tiếp tới đích máy chủ giữ; dv.lenhKieu / dv.lenhBia = kiểu lệnh (di, giu, ve, theo, gac) + mục tiêu (C4b đánh dùng lại).
  // Hình: dt3d_linh_that.js (Đẹp) / chibi dt3d_linh.js (Nhẹ).
  const linhMinh = new Map(); // id máy chủ -> { d, dv, h }
  const QN = window.KC_DT_QUAN ? KC_DT_QUAN.tao(KC_DT_QUAN.gom(cauHinh, the.cauHinhTranDau || {})) : null;
  const chiSoLinh = (loai, bienThe) => (QN && laQuan(loai) ? QN.chiSoLinh(loai, { bienThe: bienThe || undefined, toc: lang.chungLoai, cap: 1, thoiKy: be.thoiKy || "do_da" }) : null);
  // TC_D12C2: kị binh vẽ chibi (Nhẹ, hoặc hình thật hỏng) thì thêm ngựa khối; hình thật đã có ngựa
  const nguaKhiChibi = (h, loai, lt) => { if (!laNgua(loai)) return; if (!lt) themNgua(h); else if (lt.then) lt.then(kq => { if (!kq || !kq.glb) themNgua(h); }, () => themNgua(h)); };
  let soLinhVe = 0;
  const linhMat = new Set(); // TC_D12C4b: lính vừa hết máu (đã báo máy chủ): lần đồng bộ sau còn thấy thì cũng không vẽ lại
  function nhanLinh(d, moi) {
    if (linhMinh.has(d.id)) return linhMinh.get(d.id);
    if (linhMat.has(d.id)) return null;
    const p = viTriCua(d), l = d.lenh;
    const dv = lang.themDonVi(d.loai, p.x, p.z, tenLinh(d.loai));
    const cs = chiSoLinh(d.loai, d.bienThe);
    Object.assign(dv, { laLinh: true, cuaMinh: true, chu: d.chu, idMayChu: d.id, bienThe: d.bienThe || null, tocRieng: cs ? cs.tocDo : null,
      tocDo: l && l.toc > 0 ? l.toc : cs ? cs.tocDo : null, hpToiDa: cs ? cs.hp : null, mau: Number.isFinite(d.mau) ? d.mau : null,
      lenhKieu: (l && l.kieu) || null, lenhBia: l && Number.isInteger(l.bia) ? l.bia : null, mauPhe: mauPhe(d.chu || ten) }); // TC_D12C4e
    if (!p.xong) dv.x = p.x, dv.z = p.z; // đang đi dở: đứng đúng chỗ máy chủ tính (themDonVi đã dời về tâm ô)
    dv.huongMuon = p.huong != null && !p.xong ? p.huong : Math.atan2(cam.camera ? cam.camera.position.x - dv.x : 0, cam.camera ? cam.camera.position.z - dv.z : 1);
    // TC_D12C2: đồ hoạ Đầy đủ = lính người thật (the.linhBan -> dt3d_linh_that.js); Nhẹ / không có hình = chibi KayKit
    const lt = the.linhBan ? the.linhBan(d.loai, be.thoiKy) : undefined;
    const h = boNv.tao(dv, d.loai, hoSoLinh(NV, d.loai, lang.chungLoai, soLinhVe++), lt);
    nguaKhiChibi(h, d.loai, lt);
    if (moi) boNv.reo(h, 2);
    if (l && !p.xong) lang.lenhDi(dv, { x: l.den[0], y: l.den[1] }); // đang đi dở: đi tiếp (đang nạp: không gửi lại)
    const b = { d, dv, h };
    linhMinh.set(d.id, b);
    return b;
  }
  for (const d of vao.donVi) if (laQuan(d.loai)) nhanLinh(d, false);
  function boLinh(id, b) { boNv.xoa(b.h); lang.boDonVi(b.dv); linhMinh.delete(id); if (the.khiBoLinh) the.khiBoLinh(b.dv); }
  function dongBoLinh(ds) {
    if (!Array.isArray(ds)) return;
    const con = new Set(), moi = {};
    for (const d of ds) {
      if (d.chu !== tenChuan || !laQuan(d.loai)) continue;
      con.add(d.id);
      const b = linhMinh.get(d.id);
      if (!b) { if (nhanLinh(d, true)) moi[d.loai] = (moi[d.loai] || 0) + 1; }
      // TC_D12C4b (người dùng 02/12/2026: thanh máu lính lúc đỏ lúc xanh, không tụt đều): đang đánh quái thì máu mới nhất ở máy bé,
      // máy chủ chỉ biết lúc xong trận -> chỉ nhận số NHỎ hơn (máu lính không tự hồi; thầy hồi máu C6 sẽ sửa lại chỗ này)
      else if (Number.isFinite(d.mau)) b.dv.mau = b.dv.mau == null ? d.mau : Math.min(b.dv.mau, d.mau);
    }
    for (const [id, b] of linhMinh) if (!con.has(id)) boLinh(id, b);
    const ten2 = Object.keys(moi).map(l => "+" + moi[l] + " " + ((cauHinh.quan.loai[l] || {}).bieuTuong || "") + " " + tenLinh(l));
    if (ten2.length) { baoGoiY(ten2.join(" · ") + " · 👥 " + lang.danSo() + "/" + lang.choO() + "."); capNhatNut(); }
  }

  // ---------------- Bạn trong thung lũng (TC_D02B3b) ----------------
  // Quân bạn KHÔNG vào lõi (không soi sương của mình, không chắn đường, không nhận lệnh): mỗi người
  // một "đơn vị đọc" cho bộ vẽ nhân vật, vị trí tính lại mỗi khung từ lệnh cuối máy chủ trả.
  const DANG_DI = [{}]; // đường không rỗng: bộ vẽ cho động tác đi
  const ban = new Map(); // id máy chủ -> { d (đơn vị máy chủ), dv, h }
  const nhoDuong = new WeakMap();
  let soNdBan = 0;
  // TC_D05C0b2 (dac_ta_tuong.md mục 5.3): tộc / giới / đời Thủ lĩnh các bé cùng vùng (RPC riêng kc_dt_thu_linh_vung) -> sổ tướng
  // chọn đúng tướng của bạn. Hỏi lúc vào vùng và khi thấy chủ mới (tối đa 5 giây một lần). Máy chủ chưa có hàm (chưa chạy SQL):
  // tộc theo donVi, giới nam.
  const tlVung = new Map(); // tên bé -> { chungLoai, gioi, thoiKy }
  let hoiTl = null, hoiTlLuc = 0;
  function hoiThuLinh() {
    if (!mayChu.thuLinhVung) return Promise.resolve();
    if (!hoiTl) hoiTl = Promise.resolve().then(() => mayChu.thuLinhVung(ten))
      .then(kq => { if (kq && kq.ok && Array.isArray(kq.ds)) for (const d of kq.ds) if (d && d.ten) tlVung.set(String(d.ten).toLowerCase(), d); })
      .catch(() => {}).then(() => { hoiTl = null; hoiTlLuc = Date.now(); });
    return hoiTl;
  }
  await hoiThuLinh();
  const hoSoTl = (chu, cl) => { const t = tlVung.get(String(chu).toLowerCase()) || {};
    return { chungLoai: cl || t.chungLoai || "nhan", gioi: t.gioi === "nu" ? "nu" : "nam", thoiKy: t.thoiKy || "do_da" }; };
  function hoSoTlBan(chu, cl) { // Promise<hồ sơ> (đợi lần hỏi mới nếu chưa biết chủ này)
    if (tlVung.has(String(chu).toLowerCase()) || !mayChu.thuLinhVung) return Promise.resolve(hoSoTl(chu, cl));
    const doi = Math.max(0, 5000 - (Date.now() - hoiTlLuc));
    return new Promise(ok => setTimeout(ok, doi)).then(() => (tlVung.has(String(chu).toLowerCase()) ? null : hoiThuLinh())).then(() => hoSoTl(chu, cl));
  }
  function themBan(d) {
    const laTl = d.loai === "thu_linh", cl = d.chungLoai || "nhan", laLinh = laQuan(d.loai); // TC_D12C3: lính của bạn
    const dv = { laBan: true, laLinh, idBan: d.id, chu: d.chu, vaiTro: d.loai, bienThe: d.bienThe || null, ten: (laTl ? "Thủ lĩnh" : laLinh ? tenLinh(d.loai) : "Nông dân") + " của " + d.chu,
      x: d.x, z: d.z, huongMuon: 0, duong: [], trangThai: "dung", viec: null, mang: { loai: null, so: 0 }, ranh: false, chay: false,
      mauPhe: laTl ? null : mauPhe(d.chu) }; // TC_D12C4e: áo lính / nông dân của bạn màu phe của bạn ấy
    // TC_D05C0b2: Thủ lĩnh bạn = tướng thật của sổ tướng (chế độ Nhẹ: KayKit đúng giới); chưa biết hồ sơ / chưa có file thì CHƯA HIỆN
    const tuong = laTl && the.tuongBan ? hoSoTlBan(d.chu, cl).then(hs => Promise.resolve(the.tuongBan(hs)).then(kq => kq || { hoSo: NV.chuanHoa({ chungLoai: hs.chungLoai, gioi: hs.gioi }) })) : undefined;
    // TC_D12C2: lính của bạn: hình theo thời kỳ của chủ (biết qua kc_dt_thu_linh_vung)
    const linh = laLinh && the.linhBan ? hoSoTlBan(d.chu, cl).then(hs => the.linhBan(d.loai, hs.thoiKy)) : undefined;
    const h = boNv.tao(dv, laTl ? "thu_linh" : laLinh ? d.loai : "nong_dan", laTl ? NV.chuanHoa({ chungLoai: cl, gioi: hoSoTl(d.chu, cl).gioi })
      : laLinh ? hoSoLinh(NV, d.loai, cl, soNdBan++) : NV.hoSoNongDan(cl, soNdBan++), tuong || linh);
    if (laLinh) nguaKhiChibi(h, d.loai, linh);
    h.vo.visible = false;
    return { d, dv, h };
  }
  function boDvBan(id) {
    const b = ban.get(id); if (!b) return false;
    boNv.xoa(b.h); ban.delete(id); return true;
  }
  function dongBoBan(ds) {
    const con = new Set();
    for (const d of ds || []) {
      if (d.chu === tenChuan) continue;
      if (d.loai !== "thu_linh" && Number.isFinite(d.mau) && d.mau <= 0) { boDvBan(d.id); continue; } // TC_D12C4f: lính/nông dân bạn đã 0 máu không hiện lại
      con.add(d.id);
      const b = ban.get(d.id);
      if (!b) ban.set(d.id, themBan(d));
      else {
        if (d.loai === "thu_linh" && Number.isFinite(d.mau) && d.mau > 0) b.dv.chet = false; // TC_DV2: Thủ lĩnh địch hồi sinh -> bấm đánh lại được
        if (JSON.stringify(b.d.lenh) !== JSON.stringify(d.lenh)) b.d = d; // lệnh mới: tìm đường lại
      }
    }
    for (const [id, b] of ban) if (!con.has(id)) { boNv.xoa(b.h); ban.delete(id); } // ra khỏi vùng sáng: máy chủ thôi trả
  }
  function veBan() {
    const bay = mayChu.gio();
    for (const b of ban.values()) {
      const l = b.d.lenh, dv = b.dv;
      const pLenh = l ? BD.viTriTuLenh(lang, l, bay, nhoDuong, b.d.chu) : { x: b.d.x, z: b.d.z, huong: dv.huongMuon, xong: true };
      const csBan = dv.laLinh ? chiSoLinh(dv.vaiTro, dv.bienThe) : null;
      const tamBan = dv.vaiTro === "thu_linh" || dv.vaiTro === "nong_dan" ? 2.1 : ((csBan && csBan.tam >= 2.5) ? csBan.tam + 0.5 : 2.1);
      const kcDanh = dv.danhQuai ? Math.hypot(pLenh.x - dv.danhQuai.x, pLenh.z - dv.danhQuai.z) : Infinity;
      const dangApSat = !!(mayChu.laThachDau && dv.danhQuai && l && !pLenh.xong && kcDanh > tamBan);
      const dungDanh = mayChu.laThachDau && dv.danhQuai && !dangApSat;
      const p = dungDanh
        ? { x: Number.isFinite(dv.x) ? dv.x : b.d.x, z: Number.isFinite(dv.z) ? dv.z : b.d.z, huong: dv.huongMuon, xong: true }
        : pLenh;
      dv.x = p.x; dv.z = p.z; dv.huongMuon = p.huong; dv.chay = !!p.chay;
      dv.duong = p.xong ? [] : DANG_DI;
      const n = p.xong && l && l.viec != null && l.viec >= 0 ? lang.nguonTheoMa(l.viec) : null;
      const ctXay = p.xong && l && l.xay != null ? lang.congTrinh.find(c => c.id === l.xay) : null;
      const ctRuong = p.xong && l && l.viec != null && l.viec < 0 ? lang.congTrinh.find(c => c.id === -l.viec) : null;
      if (dv.danhQuai && !dangApSat && (p.xong || mayChu.laThachDau)) { dv.duong = []; dv.trangThai = "danh"; dv.viec = null; dv.huongMuon = Math.atan2(dv.danhQuai.x - dv.x, dv.danhQuai.z - dv.z); } // TC_D06C1 + TC_D12C5b3: đang đánh quái / đánh nhau
      else if (ctXay && !ctXay.hong && (!ctXay.xong || ctXay.sua)) { dv.trangThai = "xay"; dv.viec = null; dv.huongMuon = Math.atan2((ctXay.x + (ctXay.rong || 2) / 2) - dv.x, (ctXay.y + (ctXay.sau || 2) / 2) - dv.z); } // TC_D12D2: nông dân bạn/máy đang dựng hoặc sửa móng
      else if (n && lang.dangSong(n)) { dv.trangThai = "lam"; dv.viec = n; dv.huongMuon = Math.atan2(n.x - dv.x, n.z - dv.z); }
      else if (ctRuong && !ctRuong.hong && ctRuong.xong && ctRuong.gatLuc == null) { dv.trangThai = "lam"; dv.viec = { loai: "ruong", trangThai: ctRuong.giaiDoan || "chin", x: ctRuong.x + (ctRuong.rong || 3) / 2, z: ctRuong.y + (ctRuong.sau || 3) / 2 }; dv.huongMuon = Math.atan2(dv.viec.x - dv.x, dv.viec.z - dv.z); } // TC_D12D2: gặt ruộng ngoại
      else { dv.trangThai = "dung"; dv.viec = null; }
      b.h.vo.visible = !dv.chet && suong.muc(Math.floor(dv.x), Math.floor(dv.z)) === BD.SANG; // TC_D12C4d1: hết máu trong trận quân đánh quân thì ẩn
    }
  } // TC_D03A: nhà bạn đang dựng lớn theo tiến độ máy chủ trả (dongBoCongTrinh), không đoán theo giờ đặt móng
  dongBoBan(quanh.donVi);

  // ---------------- Gửi máy chủ ----------------
  let daDongBang = false; // TC_D06F: trang vừa bị đóng băng lâu -> chờ tải lại, không gửi gì nữa
  const gui = (dv, lenh) => { if (!dangNap && !daDongBang && dv.idMayChu) mayChu.guiLenh(ten, dv.idMayChu, lenh); };
  // TC_D12C4a: lệnh của LÍNH gom lại, cuối lượt xử lý hiện tại gửi MỘT lần cho cả đội (mayChu.lenhQuan, tối đa 60 lính một lần).
  // Máy chủ chưa có hàm (chưa chạy SQL TC_D12C4a): gửi từng lính như nông dân (tốc độ máy chủ tính theo nông dân).
  let hangQuan = new Map(), henQuan = false;
  function guiQuan(dv, tu, den) {
    if (dangNap || daDongBang || !dv.idMayChu) return;
    hangQuan.set(dv.idMayChu, { id: dv.idMayChu, tu: [tu.x, tu.z], den: [den.x, den.y], toc: dv.tocDo > 0 ? dv.tocDo : null,
      kieu: dv.lenhKieu || "di", bia: Number.isInteger(dv.lenhBia) ? dv.lenhBia : null });
    if (henQuan) return;
    henQuan = true;
    setTimeout(() => {
      henQuan = false;
      const ds = [...hangQuan.values()]; hangQuan = new Map();
      for (let i = 0; i < ds.length; i += 60) {
        const phan = ds.slice(i, i + 60);
        Promise.resolve(mayChu.lenhQuan ? mayChu.lenhQuan(ten, phan) : null).then(kq => {
          if (kq && kq.ok) return;
          if (!kq || kq.ma === "mang" || /lenh_quan/.test(kq.lyDo || "")) for (const m of phan) mayChu.guiLenh(ten, m.id, { tu: m.tu, den: m.den });
        }).catch(() => {});
      }
    }, 0);
  }
  let gom = {};
  // Phần máy chủ cắt bớt (bạn lấy trước / nhanh quá tốc độ): trừ dần khỏi kho trên máy (đồ còn đang
  // vác thì trừ khi về kho) -> kho trên máy luôn khớp máy chủ, không phải chờ tải lại
  const no = {};
  const taiNguyenO = ma => { if (ma < 0) return lang.CH.nguon.ruong.taiNguyen; const x = ma % W, k = banDo.kyHieu[banDo.o[(ma - x) / W][x]], ng = k && lang.CH.nguon[k[0]]; return ng ? ng.taiNguyen : null; };
  function truNo() {
    let doi = false;
    for (const k in no) { const t = Math.min(no[k], lang.kho[k] || 0); if (t > 0) { lang.kho[k] -= t; no[k] -= t; doi = true; } }
    if (doi && the.capNhatKho) the.capNhatKho();
  }
  const guiThuHoach = giu => {
    const ds = Object.keys(gom).map(ma => ({ ma: Number(ma), so: gom[ma] }));
    if (!ds.length || daDongBang) return Promise.resolve();
    gom = {};
    // máy chủ thật trả trữ lượng còn lại: bạn khác lấy trước thì cây / mỏ trên máy mình vơi theo
    return mayChu.guiThuHoach(ten, ds, giu).then(kq => {
      if (!kq || !kq.ok) return;
      const daGui = new Map(ds.map(d => [d.ma, d.so]));
      for (const d of kq.ds) {
        if (Number.isFinite(d.con)) lang.capNhatNguon(d.ma, d.con);
        const thua = (daGui.get(d.ma) || 0) - (d.duoc || 0), tn = thua > 0 && taiNguyenO(d.ma);
        if (tn) no[tn] = (no[tn] || 0) + thua;
      }
      truNo();
    });
  };
  // Trữ lượng theo máy chủ: vơi theo bạn chặt; nguồn đã cạn mà máy chủ còn trữ lượng (mọc lại theo
  // giờ máy chủ: máy chủ bỏ dòng = đầy lại) thì mọc lại đúng chỗ
  function dongBoNguon(ds) {
    const con = new Map((ds || []).map(n => [n.ma, n.con]));
    for (const [ma, c] of con) lang.capNhatNguon(ma, c);
    for (const ma of lang.nguonDaCan()) {
      if (ma in gom) continue; // vừa chặt hết trên máy này, máy chủ chưa nhận
      const c = con.has(ma) ? con.get(ma) : Infinity;
      if (c > 0) lang.mocLaiNguon(ma, c);
    }
  }
  // Mỗi chuKyGui giây: gửi thu hoạch, CHỜ xong rồi mới hỏi lại (khỏi lấy trạng thái cũ hơn lần gửi)
  let dangHoi = false;
  const ngheQuanh = []; // TC_D06C1: phần quái nhận quai[] + nghiDen mỗi lần hỏi lại
  async function chuKy() {
    if (dangHoi || daDongBang) return;
    dangHoi = true;
    try {
      await guiThuHoach();
      for (const { ct, dv } of [...choBaoXong.values()]) await xongCt(ct, dv, true); // TC_D03A
      const [q] = await Promise.all([mayChu.layQuanh(ten), hoiMauPhe()]);
      if (q && q.ok) { lienLac = Date.now(); nhanLdMayChu(q.lanhDia); dongBoNguon(q.nguon); dongBoCongTrinh(q.congTrinh); dongBoBan(q.donVi); dongBoMinh(q); for (const f of ngheQuanh) f(q); }
      if (q && q.ok) await tangNongDan(q); // TC_D06C5
    } finally { dangHoi = false; }
    if (hoiNgay) { hoiNgay = false; chuKy(); }
  }
  // TC_D06C5 (người dùng 06/11/2026: "tài khoản không còn nông dân thì có một nông dân miễn phí"): đã có Lều trại mà máy chủ báo
  // không còn nông dân nào (mất hết vì quái / trụ) -> xin máy chủ tặng một người, hỏi lại ngay để người đó hiện ra
  let hoiNgay = false, tangLuc = 0;
  async function tangNongDan(q) {
    if (mayChu.laThachDau || !leuDaNhan || !mayChu.nongDanMienPhi || Date.now() - tangLuc < 30000) return;
    if ((q.donVi || []).some(d => d.chu === tenChuan && d.loai === "nong_dan")) return;
    tangLuc = Date.now();
    const kq = await mayChu.nongDanMienPhi(ten).catch(() => null);
    if (kq && kq.ok) { hoiNgay = true; baoGoiY("🎁 Làng không còn nông dân nào · tặng con 1 nông dân miễn phí!"); }
  }
  // TC_D03B1: nông dân Lều trại vừa sinh (máy chủ tạo theo giờ máy chủ) -> thêm vào làng, đứng chờ việc (dấu "!")
  function dongBoMinh(q) {
    if (q.hang !== undefined) hang = q.hang;
    if (q.coVan !== undefined) { // TC_D12C5e2: đồng bộ cấp / công tắc / tiến trình nâng Cố vấn
      const cvMoi = chuanCoVan(q.coVan);
      if (cvMoi.cap > coVan.cap) {
        boNv.reo(hTl, 2);
        baoGoiY("🧠 Cố vấn đã lên Cấp " + cvMoi.cap + " (" + tenDoiCv(cvMoi.cap) + ")! Khi vắng mặt sẽ hỗ trợ điều quân và tung phép phòng thủ.");
      }
      coVan = cvMoi;
      capNhatNut();
    }
    dongBoLinh(q.donVi); // TC_D12C3
    if (!leuDaNhan) return; // lều vừa xong: nông dân đầu tiên nhận qua leuXong (giao việc đầu)
    let moi = 0;
    for (const d of q.donVi || []) {
      if (d.chu !== tenChuan || d.loai !== "nong_dan" || dsNd.some(x => x.idMayChu === d.id)) continue;
      nhanNongDan(d); moi++;
    }
    if (moi) { boNv.reo(hTl, 1.5); baoGoiY("🧑‍🌾 +" + moi + " nông dân · dân số " + lang.danSo() + "/" + lang.choO() + "."); capNhatNut(); }
  }
  const daBaoDay = {}; // kho đầy: báo một lần mỗi loại tới khi kho có chỗ lại
  const daBaoChan = new WeakMap(); // TC_D06C2i: người -> lúc báo "🚧" gần nhất
  lang.nghe(su => {
    switch (su.loai) {
      case "cat": // TC_D03A: gửi thu hoạch lúc đồ về kho (đúng số đã cất, đúng nguồn)
        for (const ma in su.tu || {}) gom[ma] = (gom[ma] || 0) + su.tu[ma];
        if (lang.kho[su.taiNguyen] < lang.sucChua(su.taiNguyen)) daBaoDay[su.taiNguyen] = false;
        truNo(); break;
      case "kho_day": {
        const t = su.taiNguyen, tn = lang.CH.taiNguyen[t];
        if (!daBaoDay[t]) baoGoiY("📦 Kho " + tn.ten + " đầy (" + lang.kho[t] + "/" + lang.sucChua(t) + " " + tn.bieuTuong + ").");
        daBaoDay[t] = true; break;
      }
      case "lenh_di":
        if (su.dv.laLinh) { guiQuan(su.dv, su.tu, su.den); break; } // TC_D12C4a: lính gửi theo nhóm
        gui(su.dv, { tu: [su.tu.x, su.tu.z], den: [su.den.x, su.den.y], khamPha: su.khamPha, xay: su.xay, hang: su.hang }); break;
      case "giao_viec": gui(su.dv, { tu: [su.dv.x, su.dv.z], den: [su.n.o.x, su.n.o.y], viec: su.n.ma }); break;
      case "xay_xong": if (su.ct === leuBe) leuXong(); else if (su.dv && su.ct.cuaMinh !== false) xongCt(su.ct, su.dv); break;
      case "sua_xong": if (su.ct.cuaMinh !== false) xongSua(su.ct, su.dv); break; // TC_D06C7e
      case "xay_ket":
        if (su.ct === leuBe) { if (su.dv === dvTl) baoGoiY("👑 " + dvTl.ten + " chưa tới được chỗ dựng lều. Con bấm 🔨 Dựng tiếp nhé."); }
        else baoGoiY((su.dv === dvTl ? "👑 " : "🧑‍🌾 ") + su.dv.ten + " chưa tới được một chỗ xây (cây hoặc tường chắn lối). Con bấm 🔨 Xây → Dựng tiếp nhé.");
        capNhatNut(); break;
      case "het_kham_pha": baoGoiY("🔭 " + su.dv.ten + " đã khám phá hết chỗ đi được quanh đây!"); break;
      case "bi_chan": { // TC_D06C2i: hàng rào / nhà của bạn vừa hiện ra chắn đường (mỗi người báo tối đa 4 giây một lần)
        if (!su.ct || su.ct.cuaMinh !== false || (daBaoChan.get(su.dv) || 0) > Date.now() - 4000) break;
        daBaoChan.set(su.dv, Date.now());
        const ten2 = (CT[su.ct.loai] || {}).ten || "Công trình", chu = su.ct.chu ? " của " + su.ct.chu : "";
        baoGoiY("🚧 " + su.dv.ten + " gặp " + ten2 + chu + (su.vong ? " · đi vòng." : " · không qua được, đứng lại sát rào."));
        break;
      }
    }
  });

  // ---------------- Chọn chỗ xây: Lều trại (TC_D02B2b); Tường / Cổng / Tháp canh (TC_D02C) ----------------
  // cheDo: null | "leu" | "tuong" | "cong" | "thap_canh". Chạm 2 lần đúng chỗ xanh là xây (máy tính: rê
  // chuột thấy xanh rồi bấm). Tường: chạm chỗ đầu, rồi chạm 2 lần chỗ cuối đoạn; xong đoạn thì kéo tiếp
  // từ chỗ vừa xây.
  // Điều kiện ô xây được trên máy bé: sương, người của bạn đang đứng (đang thấy), lãnh địa bạn, cổng đè tường mình
  const coBanDung = (x, y) => { for (const b of ban.values()) if (b.h.vo.visible && Math.floor(b.dv.x) === x && Math.floor(b.dv.z) === y) return true; return false; };
  const MR = CT.ruong.ruong; // TC_D03B2
  const theXay = loai => ({ lang, suong, coDoiThu: coBanDung, laLanhDiaDoiThu: (x, y) => !!lanhDia.chuO(x, y, tenChuan), deLen: loai === "cong" ? laTuongMinh : null });
  const soiDat = taoSoiDat(ctx, the.diaHinh, (x, y, r, s) => BD.oXayDuocVung(theXay(cheDo), x, y, r, s));
  let cheDo = null, choXem = null, dangGui = false, menuMo = false, dauTuong = null;
  const TN = lang.CH.taiNguyen;
  const thieuGia = (gia, n) => { for (const t in gia || {}) if ((lang.kho[t] || 0) < gia[t] * n) return t; return null; };
  const giaChu = (gia, n) => Object.keys(gia || {}).map(t => gia[t] * n + " " + TN[t].bieuTuong).join(" + ") || "miễn phí";
  const catChu = loai => (CT[loai].cat || []).filter(t => TN[t]).map(t => TN[t].bieuTuong).join(" "); // TC_D03C: loại chòi nhận cất
  const loiThieu = (gia, n) => { const t = thieuGia(gia, n); return t ? "❌ " + BD.LY_DO.thieu(TN[t].ten.toLowerCase()) + " (cần " + giaChu(gia, n) + ")" : null; };
  function truKho(gia, n) { for (const t in gia || {}) lang.kho[t] = Math.max(0, (lang.kho[t] || 0) - gia[t] * n); if (the.capNhatKho) the.capNhatKho(); }
  // TC_D06C7d: kho máy chủ trả sau khi mua câu / sửa (dt3d_tru.js); công trình mới xây có sẵn muaCau.coSan câu (máy chủ ghi giống)
  function nhanKho(kho) { for (const k in kho || {}) if (k in lang.kho) lang.kho[k] = kho[k]; if (the.capNhatKho) the.capNhatKho(); }
  const TTR = window.KC_DT_TRU_TRAN;
  const soCauMoi = loai => (TTR && TTR.danhDuoc(cauHinh, loai) ? { soCau: TTR.coSan(cauHinh) } : null);
  const cuaMinh = loai => lang.congTrinh.filter(c => c.cuaMinh !== false && c.loai === loai);
  // TC_D12C3: giới hạn số nhà theo thời kỳ (mảng) + nhà chưa mở (thời kỳ) / cần nhà khác trước (dt_nha_sinh.js, máy chủ kiểm y hệt)
  const ghCua = m => (NS ? NS.gioiHan(m, be.thoiKy) : typeof m.gioiHan === "number" && m.gioiHan > 0 ? m.gioiHan : null);
  const mocCua = loai => (NS ? NS.mocNha(cauHinh, loai, be.thoiKy, l => cuaMinh(l).some(c => c.xong)) : null);
  const khoaNgan = moc => "🔒 " + (moc.ma === "can_co" ? "cần " + ((CT[moc.can] || {}).ten || "") : "từ " + ((BD.TEN_TK || {})[moc.moTu] || moc.moTu));
  const loiMoc = moc => (moc.ma === "can_co" ? BD.LY_DO.can_co((CT[moc.can] || {}).ten) : BD.LY_DO.chua_mo(moc.moTu));
  const bangNs = taoBangNhaSinh({ mayChu, ten, lang, cauHinh, be, baoGoiY, nhanKho, kho: () => lang.kho, dk, khiDoi: () => { capNhatNut(); veCoTapHop(); } });
  if (window.KC_DT_CAU_HINH) Promise.resolve(window.KC_DT_CAU_HINH.tai("cau_hinh_tran_dau", new URL("../du_lieu/cau_hinh_tran_dau.json", import.meta.url)))
    .then(td => { if (td) bangNs.datCauHinhTranDau(td); }).catch(() => {}); // chỉ số kị trinh sát theo nông dân (cau_hinh_tran_dau)
  const coTapHop = taoCoTapHop(ctx, the.diaHinh);
  function veCoTapHop() {
    const con = new Set();
    for (const c of lang.congTrinh) if (c.cuaMinh !== false && Array.isArray(c.tapHop)) { con.add(c.id); coTapHop.dat(c.id, c.tapHop[0], c.tapHop[1]); }
    for (const id of coTapHop.ds()) if (!con.has(id)) coTapHop.bo(id);
  }
  // Móng nằm giữa chỗ chạm; cổng: 3 x 1, chạm lên tường dọc của mình thì xoay dọc. TC_D03A (góp ý người dùng):
  // nút "🔄 Xoay cổng" / phím R chọn hẳn ngang / dọc (xoayTay); chưa bấm thì tự theo hướng tường.
  let xoayTay = null, oCongXem = null;
  function choDat(loai, o) {
    const m = CT[loai];
    if (loai === "cong") {
      const a = BD.choCong(o.x, o.y, m.rong, m.sau, laTuongMinh);
      if (xoayTay == null || a.xoay === xoayTay) return a;
      return xoayTay ? { x: o.x - Math.floor(m.sau / 2), y: o.y - Math.floor(m.rong / 2), rong: m.sau, sau: m.rong, xoay: true }
        : { x: o.x - Math.floor(m.rong / 2), y: o.y - Math.floor(m.sau / 2), rong: m.rong, sau: m.sau, xoay: false };
    }
    return { x: Math.round(o.px - m.rong / 2), y: Math.round(o.pz - m.sau / 2), rong: m.rong, sau: m.sau, xoay: false };
  }
  // Chỗ xây được gần Thủ lĩnh nhất: hiện sẵn ô xanh để bé thấy ngay "chỗ xanh" là gì
  function choGoiY(loai) {
    const m = CT[loai], the2 = theXay(loai), goc = loai === "ruong" && leuBe ? { x: leuBe.x + R / 2, z: leuBe.y + S / 2 } : dvTl; // TC_D03B2: ruộng quanh Lều
    const cx = Math.floor(goc.x - m.rong / 2 + 0.5), cy = Math.floor(goc.z - m.sau / 2 + 0.5);
    for (let r = 2; r <= 10; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      if (BD.oXayDuocVung(the2, cx + dx, cy + dy, m.rong, m.sau).duoc) return { x: cx + dx, y: cy + dy, rong: m.rong, sau: m.sau, xoay: false };
    }
    return null;
  }
  // Đoạn tường từ chỗ đầu tới ô o: ô đã có tường / cổng của mình bỏ qua (nối góc), còn lại phải xây được
  function kiemDoan(ds) {
    const the2 = theXay("tuong"), hong = new Map();
    let moi = 0, dau = null;
    for (const c of ds) {
      if (laRaoMinh(c.x, c.y)) continue;
      moi++;
      const k = BD.oXayDuoc(the2, c.x, c.y);
      if (!k.duoc) { hong.set(c.y * W + c.x, k); if (!dau) dau = k; }
    }
    return { moi, hong, dau };
  }
  function chamTuong(o, kieu) {
    if (!dauTuong) { // chỗ đầu đoạn
      const k = laRaoMinh(o.x, o.y) ? { duoc: true } : BD.oXayDuoc(theXay("tuong"), o.x, o.y);
      soiDat.hienO([o], () => !k.duoc);
      if (kieu === "re") return;
      if (!k.duoc) { baoGoiY("❌ " + k.lyDo); return; }
      dauTuong = { x: o.x, y: o.y }; choXem = null;
      baoGoiY("🧱 Giờ chạm chỗ CUỐI của đoạn tường (thẳng ngang hoặc dọc, tối đa " + CT.tuong.doanToiDa + " ô), chạm 2 lần để xây.");
      return;
    }
    const ds = BD.doanTuong(dauTuong, o, CT.tuong.doanToiDa), kq = kiemDoan(ds), cuoi = ds[ds.length - 1];
    soiDat.hienO(ds, (x, y) => kq.hong.has(y * W + x));
    const thieu = kq.moi ? loiThieu(CT.tuong.gia, kq.moi) : null, duoc = !kq.dau && !thieu && kq.moi > 0;
    if (kieu === "re") { choXem = duoc ? cuoi : null; return; }
    if (kq.dau) { choXem = null; baoGoiY("❌ " + kq.dau.lyDo); return; }
    if (!kq.moi) { choXem = null; baoGoiY("Chỗ này đã có tường rồi. Con chạm chỗ khác để kéo tường tiếp nhé."); return; }
    if (thieu) { choXem = null; baoGoiY(thieu); return; }
    if (!(choXem && choXem.x === cuoi.x && choXem.y === cuoi.y)) { choXem = cuoi; baoGoiY("✅ Đoạn tường " + kq.moi + " ô, giá " + giaChu(CT.tuong.gia, kq.moi) + ". Chạm lần nữa vào chỗ cuối để xây nhé."); return; }
    xayDoan(ds);
  }
  function chamCho(o, kieu) {
    if (cheDo === "cong") oCongXem = o;
    const a = choDat(cheDo, o), kq = soiDat.hien(a.x, a.y, a.rong, a.sau);
    const cungCho = choXem && choXem.x === a.x && choXem.y === a.y && !!choXem.xoay === !!a.xoay;
    if (kieu === "re") { choXem = kq.duoc ? a : null; return; }
    if (!kq.duoc) { choXem = null; baoGoiY("❌ " + kq.lyDo); return; }
    if (!cungCho) {
      choXem = a;
      baoGoiY(cheDo === "leu" ? "✅ Chỗ này dựng được Lều trại! Chạm lần nữa vào chỗ xanh để dựng nhé."
        : "✅ Chỗ này xây được " + CT[cheDo].ten + " (" + giaChu(CT[cheDo].gia, 1) + "). Chạm lần nữa vào chỗ xanh để xây nhé.");
      return;
    }
    if (cheDo === "leu") dungLeu(a); else dungCt(cheDo, a);
  }
  function batCheDo(loai) {
    cheDo = loai || null; choXem = null; dauTuong = null; xoayTay = null; oCongXem = null; soiDat.an();
    if (!cheDo) xemXay = null; // TC_D06D6: thôi chọn chỗ / xây xong thì ô trái về người đang chọn
    if (!cheDo) { dk.datCheDoCham(null); capNhatNut(); return; }
    menuMo = false;
    if (cheDo !== "tuong" && cheDo !== "cong") { const g = choGoiY(cheDo); if (g) { soiDat.hien(g.x, g.y, g.rong, g.sau); choXem = g; } } // chạm đúng ô xanh này là xây luôn
    dk.datCheDoCham((o, kieu) => (cheDo === "tuong" ? chamTuong(o, kieu) : chamCho(o, kieu)));
    capNhatNut();
  }
  const batChonCho = bat => batCheDo(bat ? "leu" : null);
  // Xoay cổng ngang <-> dọc rồi soi lại chỗ đang xem (chạm lần nữa vào đúng chỗ là xây theo hướng mới)
  function xoayCong() {
    if (cheDo !== "cong") return;
    xoayTay = !(choXem ? choXem.xoay : xoayTay);
    if (oCongXem) chamCho(oCongXem, "re");
    baoGoiY("🔄 Cổng " + (xoayTay ? "dọc (1 × 3)" : "ngang (3 × 1)") + ".");
    capNhatNut();
  }
  // TC_D03A (góp ý người dùng): đang chọn chỗ xây thì lùi một bước: đoạn tường đã có chỗ đầu -> bỏ chỗ đầu; còn lại
  // -> thôi xây. Máy tính: chuột phải. Điện thoại: giữ ngón ~0,7 giây (chạm nhanh vẫn là chạm; kéo / 2 ngón thì không tính).
  const laMay = typeof matchMedia === "function" && matchMedia("(hover: hover) and (pointer: fine)").matches;
  function luiMotBuoc() {
    if (!cheDo) return false;
    if (cheDo === "tuong" && dauTuong) {
      dauTuong = null; choXem = null; soiDat.an();
      baoGoiY("↩️ Đã bỏ chỗ đầu đoạn tường.");
      return true;
    }
    batCheDo(null);
    baoGoiY("Đã thôi xây.");
    return true;
  }
  {
    const cv = ctx.renderer.domElement;
    cv.addEventListener("contextmenu", e => { if (cheDo) { e.preventDefault(); luiMotBuoc(); } });
    let giu = null;
    const thoiGiu = () => { if (giu) { clearTimeout(giu.t); giu = null; } };
    cv.addEventListener("pointerdown", e => {
      if (e.pointerType === "mouse" || !cheDo) return;
      if (giu) { thoiGiu(); return; } // ngón thứ hai (phóng to): không tính
      giu = { x: e.clientX, y: e.clientY, t: setTimeout(() => { giu = null; luiMotBuoc(); }, 700) };
    });
    cv.addEventListener("pointermove", e => { if (giu && Math.hypot(e.clientX - giu.x, e.clientY - giu.y) > 12) thoiGiu(); });
    cv.addEventListener("pointerup", thoiGiu);
    cv.addEventListener("pointercancel", thoiGiu);
  }
  const onKeyDown = e => {
    if (!cheDo || (e.target.closest && e.target.closest("input, textarea"))) return;
    if (e.key === "Escape") luiMotBuoc();
    else if ((e.key === "r" || e.key === "R") && cheDo === "cong") xoayCong();
  };
  addEventListener("keydown", onKeyDown);
  // TC_D03A - Ai xây: nông dân đang chọn; không thì nông dân rảnh gần móng nhất; không ai rảnh thì nông dân gần
  // nhất (bỏ việc đang làm). Thủ lĩnh không xây (trừ Lều trại). Đang xây dở thì xếp thêm vào hàng.
  function chonTho(ct) {
    const c = dk.dangChon();
    if (c && !c.dv.laBan && lang.duocXay(c.dv.vaiTro, ct.loai)) return c.dv;
    const gan = ds => ds.sort((a, b) => Math.hypot(a.x - ct.x, a.z - ct.y) - Math.hypot(b.x - ct.x, b.z - ct.y))[0] || null;
    return gan(dsNd.filter(d => d.ranh || (d.trangThai === "dung" && !d.viec && !d.xay))) || gan(dsNd.slice());
  }
  function giaoXay(ds) {
    const dv = chonTho(ds[0]);
    if (!dv) return null;
    const dangLam = dv.xay && !dv.xay.xong && dv.trangThai !== "dung";
    const hang = (dangLam ? (dv.hangXay || []) : []).concat(ds.filter(ct => ct !== dv.xay));
    if (dangLam) { dv.hangXay = hang; return dv; }
    dv.hangXay = hang;
    return lang.xayTiep(dv) ? dv : null;
  }
  const loiGiao = (dv, ten2) => (dv ? (dv === dvTl ? "👑 " : "🧑‍🌾 ") + dv.ten + " đang tới xây " + ten2 + "."
    : !dsNd.length ? "❌ Chưa có nông dân để xây." : "❌ Chưa có lối tới chỗ xây.");
  // Chọn nông dân rồi chạm móng đang xây của mình: vào xây cùng (TC_D03A). Trả true nếu đã xử lý cú chạm.
  // TC_D03B1: chạm Lều trại đã xong (cả khi chưa chọn ai; tính rộng thêm 1 ô vì chạm mái lều tia rơi sau lều)
  // -> mở phần Lều: dân số + nút sinh nông dân; chạm chỗ khác thì đóng.
  uiDk.chamO = (h, o) => {
    // TC_D06C6 (người dùng 07/11/2026: "Bấm vào kho, lều thì phải chuyển tài nguyên vào kho"): đang chọn nông dân đang mang
    // tài nguyên / cầm đồ rơi + chạm Lều hoặc kho đã xong của mình -> nông dân đi cất (cất xong quay lại việc đang làm)
    if (h && !h.dv.laBan && h.vaiTro === "nong_dan" && ((h.dv.mang && h.dv.mang.so > 0) || h.dv.camDo)) {
      const ctCat = lang.congTrinh.find(c => c.cuaMinh !== false && c.xong && o.x >= c.x - 1 && o.x < c.x + c.rong + 1
        && o.y >= c.y - 1 && o.y < c.y + c.sau + 1 && (c.loai === "leu" || (cauHinh.congTrinh[c.loai] || {}).sucChua || (cauHinh.congTrinh[c.loai] || {}).cat));
      if (ctCat) {
        const tn = h.dv.mang && h.dv.mang.so > 0 ? (lang.CH.taiNguyen[h.dv.mang.loai] || {}).bieuTuong + " " + h.dv.mang.so : "đồ đang cầm";
        const di = lang.lenhCat(h.dv, ctCat, true) || h.dv.camDo;
        const nhan = !(h.dv.mang && h.dv.mang.so > 0) || !window.KC_DT_LANG || window.KC_DT_LANG.nhanCat(cauHinh, ctCat.loai, h.dv.mang.loai);
        baoGoiY(di ? "📦 " + h.dv.ten + " mang " + tn + " về " + (nhan ? (CT[ctCat.loai] || {}).ten || "kho" : "chỗ cất gần nhất (" + ((CT[ctCat.loai] || {}).ten || "kho này") + " không nhận loại này)") + " cất." : "❌ Chưa có chỗ cất loại này.");
        return true;
      }
    }
    if (leuBe && leuBe.xong && o.x >= leuBe.x - 1 && o.x <= leuBe.x + R && o.y >= leuBe.y - 1 && o.y <= leuBe.y + S) {
      moLeu(true); return true;
    }
    if (leuMo) moLeu(false);
    // TC_D03B2: chạm ruộng của mình: đang chọn nông dân -> ra gặt (lúa chưa chín thì đứng chờ trên ruộng);
    // không -> xem ruộng (bãi đã gặt: nút trồng lại)
    const nr = lang.ruongTaiO(o.x, o.y);
    if (nr) {
      if (h && !h.dv.laBan && h.vaiTro === "nong_dan" && nr.trangThai !== "het") {
        if (lang.giaoViec(h.dv, nr)) { moRuong(null); baoGoiY("🌾 " + h.dv.ten + " · Ruộng · " + loiLua(nr) + "."); }
        else baoGoiY("❌ Chưa có lối tới ruộng.");
        return true;
      }
      moRuong(nr); return true;
    }
    if (ruongMo) moRuong(null);
    if (!h) return false;
    const ct = lang.congTrinh.find(c => c.cuaMinh !== false && lang.conLam(c) && o.x >= c.x && o.x < c.x + c.rong && o.y >= c.y && o.y < c.y + c.sau); // TC_D06C7e: + đang sửa
    if (!ct || h.dv.laBan) return false;
    if (ct.xong) { // TC_D06C7e: nông dân đang chọn tới sửa cùng
      const n = lang.donVi.filter(d => d.xay === ct).length + (h.dv.xay === ct ? 0 : 1);
      const dangDoMinh = [h.dv.xay, ...(h.dv.hangXay || [])].filter(c => c && c !== ct && lang.conLam(c));
      baoGoiY(lang.lenhXay(h.dv, ct, dangDoMinh) ? "🔧 " + h.dv.ten + " vào sửa " + (CT[ct.loai] || {}).ten + " (" + Math.round((ct.sua.tienDo || 0) * 100) + " %, " + n + " người)." : "❌ Chưa có lối tới công trình này.");
      capNhatNut();
      return true;
    }
    if (!lang.duocXay(h.dv.vaiTro, ct.loai)) { baoGoiY("❌ Thủ lĩnh không xây công trình."); return true; }
    const n = lang.donVi.filter(d => d.xay === ct).length + (h.dv.xay === ct ? 0 : 1);
    const dangDoMinh = [h.dv.xay, ...(h.dv.hangXay || [])].filter(c => c && c !== ct && !c.xong); // xong chỗ này thì quay lại phần đang dở
    baoGoiY(lang.lenhXay(h.dv, ct, dangDoMinh) ? "🔨 " + h.dv.ten + " vào xây " + (CT[ct.loai] || {}).ten + " (" + Math.round(ct.tienDo * 100) + " %, " + n + " người)." : "❌ Chưa có lối tới móng này.");
    capNhatNut();
    return true;
  };
  async function xayDoan(ds) {
    if (dangGui) return { ok: false, lyDo: "đang gửi" };
    dangGui = true;
    const kq = await mayChu.xayTuong(ten, ds.map(c => [c.x, c.y]));
    dangGui = false;
    if (!kq.ok) { choXem = null; baoGoiY("❌ " + kq.lyDo); return kq; }
    const moi = kq.ds.map(c => lang.themCongTrinh(Object.assign({ id: c.id, chu: tenChuan, loai: "tuong", x: c.x, y: c.y, rong: 1, sau: 1, xong: false, giayXay: CT.tuong.giayXay }, soCauMoi("tuong"))));
    truKho(CT.tuong.gia, moi.length);
    const cuoi = ds[ds.length - 1];
    if (cheDo === "tuong") { dauTuong = { x: cuoi.x, y: cuoi.y }; choXem = null; soiDat.hienO([dauTuong], () => false); }
    const dv = moi.length ? giaoXay(moi) : dvTl;
    baoGoiY(loiGiao(dv, moi.length + " ô tường") + " Chạm tiếp để kéo đoạn mới từ chỗ vừa xây, hoặc bấm ✋ Thôi xây.");
    capNhatNut();
    return kq;
  }
  async function dungCt(loai, a) {
    if (dangGui) return { ok: false, lyDo: "đang gửi" };
    dangGui = true;
    const kq = await mayChu.xay(ten, { loai, x: a.x, y: a.y, xoay: a.xoay });
    dangGui = false;
    if (!kq.ok) { choXem = null; baoGoiY("❌ " + kq.lyDo); return kq; }
    for (const id of kq.boTuong || []) { const c = lang.congTrinh.find(t => t.id === id && t.cuaMinh !== false); if (c) lang.boCongTrinh(c); } // cổng đè tường
    const ct = lang.themCongTrinh(Object.assign({ id: kq.id, chu: tenChuan, loai, x: a.x, y: a.y, rong: a.rong, sau: a.sau, xong: false, giayXay: CT[loai].giayXay }, soCauMoi(loai)));
    truKho(CT[loai].gia, 1);
    batCheDo(null);
    baoGoiY(loiGiao(giaoXay([ct]), CT[loai].ten));
    capNhatNut();
    return kq;
  }
  async function dungLeu(a) {
    if (dangGui) return;
    dangGui = true;
    const kq = await mayChu.xay(ten, { loai: "leu", x: a.x, y: a.y, rong: R, sau: S });
    dangGui = false;
    if (!kq.ok) { choXem = null; baoGoiY("❌ " + kq.lyDo); return; }
    leuBe = lang.themCongTrinh({ id: kq.id, chu: tenChuan, loai: "leu", x: a.x, y: a.y, rong: R, sau: S, xong: false, giayXay: CT.leu.giayXay });
    batChonCho(false);
    dk.chon(hTl);
    baoGoiY(lang.lenhXay(dvTl, leuBe) ? "👑 " + dvTl.ten + " đang tới dựng Lều trại…" : "👑 " + dvTl.ten + " chưa tới được chỗ dựng lều. Con bấm 🔨 Dựng tiếp nhé.");
    capNhatNut();
  }
  // Tường / cổng / tháp dựng xong trên máy bé: báo máy chủ (TC_D03A: máy chủ tự tính tiến độ theo người xây; chưa
  // khớp thì giữ lại, báo lại ở mỗi lần hỏi máy chủ tới khi được nhận)
  const choBaoXong = new Map(); // id -> { ct, dv }
  const daXongRoi = kq => kq.ma === "da_xong" || /xong rồi/.test(kq.lyDo || "");
  async function xongCt(ct, dv, im) {
    let kq = await mayChu.xayXong(ten, ct.id);
    if (!kq.ok && !daXongRoi(kq) && !im) { await new Promise(r => setTimeout(r, 1000)); kq = await mayChu.xayXong(ten, ct.id); }
    if (!kq.ok) { if (!daXongRoi(kq) && kq.ma !== "khong_phai_nha") choBaoXong.set(ct.id, { ct, dv }); else choBaoXong.delete(ct.id); return; }
    choBaoXong.delete(ct.id);
    if (im) return;
    if (ct.loai === "thap_canh") baoGoiY("🗼 Tháp canh dựng xong! Từ trên tháp nhìn xa " + BD.tamNhinCt(CB, "thap_canh", lang.chungLoai) + " ô trong sương mù.");
    else if (ct.loai === "cong") baoGoiY("🚪 Cổng dựng xong! Người của con đi qua cổng được, bạn khác thì không.");
    else if (ct.loai === "tuong" && !(dv.hangXay || []).length && !dv.xay) baoGoiY("🧱 " + dv.ten + " dựng xong đoạn tường!");
    else if (LA_KHO[ct.loai]) { const t = LA_KHO[ct.loai]; baoGoiY("📦 " + CT[ct.loai].ten + " hoàn thành · sức chứa " + TN[t].ten + " " + lang.sucChua(t) + " " + TN[t].bieuTuong + "."); } // TC_D03B1
    else if (ct.loai === "nha_o") baoGoiY("🏠 Nhà ở hoàn thành · chỗ ở " + lang.danSo() + "/" + lang.choO() + ".");
    else if (ct.loai === "ruong") baoGoiY("🌾 Ruộng hoàn thành · chín sau " + MR.chinGiay + " giây · " + KC_LANG.sanLuongRuong(cauHinh, ct.cap) + " " + TN.luong_thuc.bieuTuong + "/vụ."); // TC_D03B2
    else if (LA_CHOI[ct.loai]) baoGoiY(LA_CHOI[ct.loai] + " " + CT[ct.loai].ten + " hoàn thành · cất " + catChu(ct.loai) + "."); // TC_D03C
    capNhatNut();
  }
  // TC_D06C7e: nông dân sửa xong trên máy bé -> báo máy chủ (xayXong nhận cả "sửa xong"; chưa khớp thì thử lại vài lần)
  async function xongSua(ct, dv, lan) {
    suaXongMinh.set(ct.id, Date.now());
    if (!lan) baoGoiY("🔧 " + (dv ? dv.ten + " sửa xong " : "Đã sửa xong ") + ((CT[ct.loai] || {}).ten || "công trình") + "! Hết cháy rồi.");
    let kq;
    try { kq = await mayChu.xayXong(ten, ct.id); } catch (e) { kq = { ok: false }; }
    if (!kq.ok && !daXongRoi(kq) && kq.ma !== "khong_phai_nha" && (lan || 0) < 6) setTimeout(() => xongSua(ct, dv, (lan || 0) + 1), 1500);
    capNhatNut();
  }
  // TC_D06C7e: bé bấm 🔧 Sửa (máy chủ đã ghi ct.sua): nông dân đang chọn / rảnh gần nhất tới sửa. Trả người được gửi (null: không ai tới được)
  function guiSua(ct) {
    if (!ct.sua) return null;
    const dv = chonTho(ct);
    if (!dv || dv.xay === ct) return dv || null;
    const dangDoMinh = [dv.xay, ...(dv.hangXay || [])].filter(c => c && c !== ct && lang.conLam(c));
    return lang.lenhXay(dv, ct, dangDoMinh) ? dv : null;
  }
  // Móng của mình chưa xong mà không ai đang dựng (tải lại trang, người xây bị gọi đi việc khác)
  const dangDo = () => lang.congTrinh.filter(c => c.cuaMinh !== false && !c.xong && c !== leuBe && !lang.donVi.some(d => d.xay === c || (d.hangXay || []).includes(c)));
  async function leuXong(lan) {
    if (!lan) boNv.reo(hTl, 2.5);
    const kq = await mayChu.xayXong(ten, leuBe.id);
    if (!kq.ok && !daXongRoi(kq) && (lan || 0) < 10) { setTimeout(() => leuXong((lan || 0) + 1), 2000); return; } // máy chủ chưa thấy đủ: thử lại
    if (!kq.ok) { if (!daXongRoi(kq)) baoGoiY("❌ " + kq.lyDo); else leuDaNhan = true; return; }
    const goc = { x: leuBe.x + R / 2, z: leuBe.y + S / 2 };
    let moi = 0; // TC_D06C7c: Lều dựng lại (dời làng): máy chủ trả nông dân đang có, không ai mới
    kq.donVi.forEach((d, i) => {
      if (dsNd.some(x => x.idMayChu === d.id)) return;
      const dv = nhanNongDan(d); moi++;
      const n = lang.nguonGanNhat(VIEC_DAU[i % VIEC_DAU.length], goc.x, goc.z, 16) || lang.nguonGanNhat("cay", goc.x, goc.z, 40);
      if (n) lang.giaoViec(dv, n); else dv.ranh = true;
    });
    leuDaNhan = true; // TC_D03B1: từ giờ nông dân mới (sinh ở lều) nhận qua dongBoMinh
    // TC_D06C7c: nông dân đang đứng ôm đồ vì làng không có chỗ cất -> mang về Lều mới
    if (!moi) for (const d of dsNd) if (d.mang && d.mang.so > 0 && (d.ranh || d.trangThai === "dung")) lang.lenhCat(d, leuBe, true);
    capNhatNut();
    baoGoiY(moi ? "🏕️ Lều trại dựng xong: +" + moi + " nông dân." : "🏕️ Lều trại mới dựng xong! Làng đã dời về đây: nông dân mang đồ về Lều mới, sinh nông dân ở Lều mới.");
  }

  // ---------------- Lều trại: dân số + sinh nông dân (TC_D03B1) ----------------
  // Chỉ Lều trại (nhà chính) sinh nông dân. hang = { so, batDau } máy chủ trả (null: không ai chờ). Máy chủ ra người
  // theo giờ máy chủ; máy bé thấy tới giờ thì hỏi lại máy chủ ngay (chuKy) để nhận người mới.
  const SINH = CT.leu.sinh;
  let hang = vao.hang || null, leuMo = false, leuDaNhan = !!(leuBe && leuBe.xong), hoiSinh = 0;
  const conGiaySinh = () => (hang ? Math.max(0, Math.ceil((hang.batDau + SINH.giay * 1000 - mayChu.gio()) / 1000)) : 0);
  const loiLeu = () => "🏕️ Lều trại · 👥 " + lang.danSo() + "/" + lang.choO() + (hang ? " · ⏳ " + hang.so + " người, người kế sau " + conGiaySinh() + " giây" : "")
    + " · 🧑‍🌾 " + giaChu(SINH.gia, 1) + " / " + SINH.giay + " giây.";
  function moLeu(mo) {
    leuMo = !!mo;
    if (leuMo) { menuMo = false; ruongMo = null; baoGoiY(loiLeu()); if (uiDk.xemCt) uiDk.xemCt(leuBe); } // TC_D06D: thanh dưới xem Lều
    capNhatNut();
  }

  // ---------------- Ruộng (TC_D03B2) ----------------
  // Chạm ruộng của mình (không chọn nông dân): dòng báo giai đoạn bằng số + nút "🌱 Trồng lại" khi là bãi đã gặt.
  // Người vừa gặt ruộng thành bãi (dv.ruongCu) đang rảnh thì trồng lại xong tự ra ruộng lại.
  let ruongMo = null;
  const giayGon = g => (g >= 60 ? Math.floor(g / 60) + "p" + (g % 60 ? g % 60 + "s" : "") : g + "s");
  const giayChu = g => (g >= 60 ? Math.floor(g / 60) + " phút " + (g % 60) + " giây" : g + " giây");
  const conGiay = luc => Math.max(0, Math.ceil((luc - lang.bayGio()) / 1000));
  function loiLua(n) {
    const ct = n.ct, bt = TN.luong_thuc.bieuTuong;
    if (ct.gatLuc != null) return "đã gặt · thành cỏ sau " + giayChu(conGiay(ct.gatLuc + MR.coSauGiay * 1000));
    if (n.trangThai === "mam") return "chín sau " + giayChu(conGiay(ct.trongLuc + MR.chinGiay * 1000)) + " · " + n.con + " " + bt;
    return "chín · còn " + n.con + "/" + n.toiDa + " " + bt;
  }
  const loiRuong = n => "🌾 Ruộng · " + loiLua(n) + " · 🧑‍🌾 " + lang.donVi.filter(d => d.viec === n).length
    + (n.ct.gatLuc != null ? " · 🌱 " + giaChu(MR.giaTrongLai, 1) : "") + ".";
  function moRuong(n) {
    ruongMo = n || null;
    if (ruongMo) { menuMo = false; leuMo = false; baoGoiY(loiRuong(ruongMo)); if (uiDk.xemCt) uiDk.xemCt(ruongMo.ct); } // TC_D06D
    capNhatNut();
  }
  async function trongLai() {
    const n = ruongMo;
    if (!n || dangGui) return { ok: false, lyDo: "đang gửi" };
    const t = thieuGia(MR.giaTrongLai, 1);
    if (t) { baoGoiY("❌ Thiếu " + TN[t].ten + " (" + (lang.kho[t] || 0) + "/" + MR.giaTrongLai[t] + " " + TN[t].bieuTuong + ")."); return { ok: false, ma: "thieu" }; }
    dangGui = true;
    const kq = await mayChu.trongLai(ten, n.ct.id);
    dangGui = false;
    if (!kq.ok) { baoGoiY("❌ " + kq.lyDo); return kq; }
    truKho(MR.giaTrongLai, 1);
    lang.trongLaiRuong(n.ct, gioLoi(kq.trongLuc));
    for (const d of dsNd) if (d.ruongCu === n && !d.xay && (d.ranh || !d.viec)) lang.giaoViec(d, n);
    baoGoiY("🌱 Ruộng trồng lại · chín sau " + MR.chinGiay + " giây · " + n.con + " " + TN.luong_thuc.bieuTuong + ".");
    capNhatNut();
    return kq;
  }
  lang.nghe(su => {
    if (su.loai !== "ruong" || dangNap || !su.ct || su.ct.cuaMinh === false) return;
    if (su.ct.giaiDoan === "chin" && su.n.trangThai === "song") baoGoiY("🌾 Ruộng chín · " + su.n.con + " " + TN.luong_thuc.bieuTuong + ".");
    else if (su.ct.giaiDoan === "bai") {
      for (const d of dsNd) if (d.viec === su.n) d.ruongCu = su.n;
      baoGoiY("🌾 Ruộng gặt xong · 🌱 trồng lại " + giaChu(MR.giaTrongLai, 1) + " trong " + giayChu(MR.coSauGiay) + ".");
    }
  });
  const nutTrong = document.createElement("button");
  nutTrong.className = "d3Nut d3Khung"; nutTrong.type = "button"; nutTrong.id = "d3TrongLai"; nutTrong.hidden = true;
  nutTrong.addEventListener("click", () => trongLai());
  $("d3SoiDat").parentNode.insertBefore(nutTrong, $("d3SoiDat"));
  async function sinhNd() {
    if (dangGui) return { ok: false, lyDo: "đang gửi" };
    const t = thieuGia(SINH.gia, 1);
    if (t) { baoGoiY("❌ Thiếu " + TN[t].ten + " (" + (lang.kho[t] || 0) + "/" + SINH.gia[t] + " " + TN[t].bieuTuong + ")."); return { ok: false, ma: "thieu" }; }
    dangGui = true;
    const kq = await mayChu.sinhNongDan(ten);
    dangGui = false;
    if (!kq.ok) { baoGoiY("❌ " + kq.lyDo); return kq; }
    truKho(SINH.gia, 1);
    hang = kq.hang;
    baoGoiY(loiLeu());
    capNhatNut();
    return kq;
  }
  // 👥 dân + quân / tối đa ở THANH TRÊN cạnh tài nguyên (TC_D06C2d, người dùng 05/11/2026: không ở thanh dưới)
  const chipDan = $("d3DanSo"), soDan = $("d3DanSoSo");
  const nutSinh = document.createElement("button");
  nutSinh.className = "d3Nut d3Khung"; nutSinh.type = "button"; nutSinh.id = "d3SinhNd"; nutSinh.hidden = true;
  nutSinh.addEventListener("click", () => sinhNd());
  $("d3SoiDat").parentNode.insertBefore(nutSinh, $("d3SoiDat"));

  // ---------------- Cố vấn phòng thủ Thung Lũng 4 đời (TC_D12C5e2) ----------------
  const CV_MOD = window.KC_DT_CO_VAN;
  const TK_THU_TU = ["do_da", "do_dong", "do_sat", "de_quoc"];
  const cvCfg = () => (CV_MOD && typeof CV_MOD.chuanCauHinhThungLung === "function"
    ? CV_MOD.chuanCauHinhThungLung(cauHinh)
    : Object.assign({ batMacDinh: true, heSoPhepOffline: 0.5, nangCap: {} }, cauHinh.coVanTl || {}));
  function chuanCoVan(raw) {
    const cfg = cvCfg(), r = raw && typeof raw === "object" ? raw : {};
    return {
      cap: Math.max(0, Math.min(4, Math.floor(Number(r.cap) || 0))),
      bat: r.bat == null ? cfg.batMacDinh !== false : !!r.bat,
      nang: r.nang && typeof r.nang === "object" ? Object.assign({}, r.nang) : null
    };
  }
  let coVan = chuanCoVan(vao.coVan), hoiCoVan = 0;
  const tenDoiCv = cap => {
    const cfg = cvCfg(), m = cfg.nangCap && cfg.nangCap[String(cap)];
    return (m && m.tenDoi) || ["Chưa nâng", "Đồ đá", "Đồ đồng", "Đồ sắt", "Đế quốc"][cap] || "";
  };
  const giaGonCv = gia => Object.keys(gia || {}).map(t => gia[t] + (TN[t] ? TN[t].bieuTuong : "")).join(" ");
  const moThoiKyCv = (moTu, tk) => {
    if (NS && typeof NS.mo === "function") return NS.mo(moTu, tk || "do_da");
    const i = TK_THU_TU.indexOf(moTu || "do_da"), j = TK_THU_TU.indexOf(tk || "do_da");
    return (i < 0 ? 0 : i) <= (j < 0 ? 0 : j);
  };
  const conGiayCv = () => (coVan.nang ? Math.max(0, Math.ceil((coVan.nang.batDau + coVan.nang.giay * 1000 - mayChu.gio()) / 1000)) : 0);
  const tienDoCv = () => {
    if (!coVan.nang || !(coVan.nang.giay > 0)) return null;
    return Math.max(0, Math.min(1, (mayChu.gio() - coVan.nang.batDau) / (coVan.nang.giay * 1000)));
  };
  function ttLeu() {
    if (coVan.nang) return { dong: "⏳🧠 Cấp " + coVan.nang.cap + " · " + conGiayCv() + "s", muc: tienDoCv() };
    if (coVan.cap >= 1) return { dong: "🧠 Cấp " + coVan.cap + " · " + tenDoiCv(coVan.cap) + (coVan.bat ? "" : " (Tắt)"), muc: null };
    return { dong: "🧠 Cố vấn: Chưa nâng", muc: null };
  }
  async function nangCoVan() {
    if (mayChu.laThachDau || dangGui) return { ok: false, lyDo: "đang gửi" };
    if (coVan.nang) { baoGoiY("⏳🧠 Cố vấn đang lên Cấp " + coVan.nang.cap + " · còn " + conGiayCv() + " giây."); return { ok: false, ma: "dang_nang" }; }
    const capKe = coVan.cap + 1;
    if (capKe > 4) { baoGoiY("✅🧠 Cố vấn đã đạt cấp tối đa (Cấp 4 — Đế quốc)."); return { ok: false, ma: "toi_da" }; }
    const muc = cvCfg().nangCap[String(capKe)];
    if (!muc) return { ok: false, ma: "toi_da" };
    if (!moThoiKyCv(muc.moTu, be.thoiKy || "do_da")) {
      baoGoiY("🔒🧠 Cố vấn Cấp " + capKe + " (" + muc.tenDoi + ") mở từ thời kỳ " + ((BD.TEN_TK && BD.TEN_TK[muc.moTu]) || muc.tenDoi) + ".");
      return { ok: false, ma: "chua_mo" };
    }
    const t = thieuGia(muc.gia, 1);
    if (t) {
      baoGoiY("❌ Thiếu " + TN[t].ten + " (" + (lang.kho[t] || 0) + "/" + muc.gia[t] + " " + TN[t].bieuTuong + ").");
      return { ok: false, ma: "thieu" };
    }
    if (!mayChu.nangCoVan) return { ok: false, ma: "mang" };
    dangGui = true;
    const kq = await mayChu.nangCoVan(ten);
    dangGui = false;
    if (!kq || !kq.ok) { baoGoiY("❌ " + ((kq && kq.lyDo) || "Chưa nâng được Cố vấn.")); return kq || { ok: false }; }
    if (kq.kho) nhanKho(kq.kho); else truKho(muc.gia, 1);
    coVan = chuanCoVan(kq.coVan);
    hoiCoVan = 0;
    baoGoiY("⏳🧠 Bắt đầu nâng Cố vấn lên Cấp " + capKe + " (" + muc.tenDoi + ") · xong sau " + muc.giay + " giây (chạy cả khi tắt game).");
    capNhatNut();
    return kq;
  }
  async function datCoVanBat(bat) {
    const moi = !!bat;
    coVan.bat = moi;
    if (!mayChu.datCoVanTl) return { ok: true, coVan: Object.assign({}, coVan) };
    const kq = await mayChu.datCoVanTl(ten, moi).catch(() => null);
    if (kq && kq.ok && kq.coVan) coVan = chuanCoVan(kq.coVan);
    capNhatNut();
    return kq || { ok: false };
  }
  const nutCv = document.createElement("button");
  nutCv.className = "d3Nut d3Khung"; nutCv.type = "button"; nutCv.id = "d3NangCoVan"; nutCv.hidden = true;
  nutCv.addEventListener("click", () => nangCoVan());
  $("d3SoiDat").parentNode.insertBefore(nutCv, $("d3SoiDat"));

  // ---------------- Nút ----------------
  // Menu "🔨 Xây" (TC_D02C): hiện sau khi Lều trại xong; mỗi nút ghi giá, nút có giới hạn ghi số đã xây
  const nutXay = {};
  const datNut = (nut, html, nhan) => { if (nut.innerHTML !== html) nut.innerHTML = html; nut.setAttribute("aria-label", nhan); };
  for (const [loai] of MENU_XAY.concat([["tiep"], ["xoay"]])) {
    const b = document.createElement("button");
    b.className = "d3Nut d3Khung"; b.type = "button"; b.id = "d3Xay_" + loai; b.hidden = true;
    b.addEventListener("click", () => chonMenu(loai));
    $("d3SoiDat").parentNode.insertBefore(b, $("d3KhamPhaNut"));
    nutXay[loai] = b;
  }
  // TC_D06D6: thông số xem trước của công trình định xây (ô đang xem ở thanh dưới). Máu khi mới xây = câu có sẵn x máu mỗi câu
  // (soCauMoi, dac_ta_cong_trinh.md mục 0B); trụ thêm công + tầm. Số đọc từ cấu hình (đã trộn phần Quản trị sửa).
  const BT_XAY = Object.fromEntries(MENU_XAY);
  let xemXay = null;
  function ttXay(loai) {
    const m = CT[loai];
    if (!m) return null;
    const gh = ghCua(m), so = gh != null ? cuaMinh(loai).length + "/" + gh : null, thieu = thieuGia(m.gia, 1), moc = mocCua(loai);
    const gon = laNhaSinhL(loai); // TC_D12C3: nhà sinh giá 3 loại -> viết gọn cho vừa khổ 360
    const dong = [(gon ? Object.keys(m.gia || {}).map(t => m.gia[t] + TN[t].bieuTuong).join(" ") : giaChu(m.gia, 1)) + (loai === "tuong" ? "/ô" : "") + (thieu ? " ❌" : "")];

    if (m.giayXay) dong.push("⏱ " + (gon ? giayGon(m.giayXay) : giayChu(m.giayXay))); // TC_D12C3: nhà sinh giá dài -> giờ gọn
    const phu = [];
    if (TTR && TTR.danhDuoc(cauHinh, loai)) {
      const d = TTR.soDanh(cauHinh, loai, 1);
      phu.push("❤️ " + TTR.coSan(cauHinh) * d.mauMoiCau);
      if (d.thu) phu.push("🛡️ " + d.thu);
      if (m.tru) phu.push("⚔️ " + d.cong, "🎯 tầm " + d.tam + " ô");
    }
    const kho = LA_KHO[loai];
    if (kho) phu.push("+" + KC_LANG.sucChuaCt(cauHinh, loai, 1, lang.chungLoai, kho) + " " + TN[kho].bieuTuong + " sức chứa");
    else if (loai === "ruong") phu.push(KC_LANG.sanLuongRuong(cauHinh, 1) + " " + TN.luong_thuc.bieuTuong + "/vụ", "🌱 " + giayChu(MR.chinGiay)); // 🌱 = chín sau
    else if (LA_CHOI[loai]) phu.push("cất " + catChu(loai));
    else if (loai === "thap_canh") phu.push("👁️ nhìn xa " + BD.tamNhinCt(CB, "thap_canh", lang.chungLoai) + " ô");
    else if (m.choO) phu.push("+" + m.choO + " chỗ ở");
    else if (laNhaSinhL(loai)) phu.push("sinh " + m.sinh.filter(laQuan).map(l => cauHinh.quan.loai[l].bieuTuong + " " + tenLinh(l)).join(", ")); // TC_D12C3
    return { anh: BT_XAY[loai] || "🏗️", ten: m.ten + (so ? " · " + so : ""), dong: dong.join(" · "), phu: moc ? [khoaNgan(moc)].concat(phu.filter(x => /❤️/.test(x))).join(" · ") : phu.join(" · ") || null }; // TC_D12C3: khoá thay chỉ số
  }
  function chonMenu(loai) {
    if (loai === "xoay") { xoayCong(); return; }
    if (loai === "tiep") {
      const ds = dangDo();
      if (!ds.length) { baoGoiY("Không còn chỗ nào xây dở."); capNhatNut(); return; }
      menuMo = false;
      baoGoiY(loiGiao(giaoXay(ds), ds.length + " chỗ xây dở"));
      capNhatNut(); return;
    }
    const m = CT[loai];
    // TC_D06D6 (người dùng 26/11/2026): menu chỉ có biểu tượng; chạm 1 lần -> ô trái thanh dưới xem trước (hình + tài nguyên
    // cần + chỉ số), chạm LẠI đúng biểu tượng đó mới chọn chỗ xây (người dùng chọn "chạm 2 lần")
    if (xemXay !== loai || !(uiDk.dangXemXay && uiDk.dangXemXay())) {
      xemXay = loai;
      if (uiDk.xemXay) uiDk.xemXay(() => (xemXay && (cheDo ? cheDo === xemXay : menuMo) ? ttXay(xemXay) : null));
      baoGoiY(BT_XAY[loai] + " " + m.ten + " · chạm lần nữa để chọn chỗ xây.");
      capNhatNut(); return;
    }
    const gh = ghCua(m), moc = mocCua(loai); // TC_D12C3: giới hạn theo thời kỳ, nhà chưa mở / cần nhà khác trước
    if (gh != null && cuaMinh(loai).length >= gh) { baoGoiY("❌ " + BD.LY_DO.gioi_han(m.ten) + " (tối đa " + gh + ")"); return; }
    if (moc) { baoGoiY("🔒 " + m.ten + " · " + loiMoc(moc)); return; }
    const thieu = loiThieu(m.gia, 1);
    if (thieu) { baoGoiY(thieu); return; }
    batCheDo(loai);
    // TC_D03B1: kho + nhà ở báo thông tin bằng số (giọng chuyên nghiệp, không hướng dẫn)
    const kho = LA_KHO[loai];
    baoGoiY(loai === "tuong" ? "🧱 Chạm chỗ ĐẦU của đoạn tường. Rào kín quanh làng (chừa chỗ đặt Cổng) thì thành lãnh địa của con!"
      : loai === "cong" ? "🚪 Chạm lên tường của con (hoặc chỗ trống) để đặt Cổng 3 ô. Người của con đi qua cổng được, bạn khác thì không."
        : loai === "thap_canh" ? "🗼 Ô vuông XANH là chỗ xây được Tháp canh: chạm vào đó để xây. Từ tháp nhìn xa " + BD.tamNhinCt(CB, "thap_canh", lang.chungLoai) + " ô."
          : m.tru ? "🏹 " + m.ten + " · " + giaChu(m.gia, 1) + " · tầm " + m.tru.tam + " ô · " + m.tru.soCau + " câu phòng thủ · chỉ khai chiến Thủ lĩnh bạn khác." // TC_D06C2g
          : kho ? "📦 " + m.ten + " · " + giaChu(m.gia, 1) + " · +" + KC_LANG.sucChuaCt(cauHinh, loai, 1, lang.chungLoai, kho) + " " + TN[kho].bieuTuong + " sức chứa."
            : loai === "ruong" ? "🌾 Ruộng · " + giaChu(m.gia, 1) + " · " + KC_LANG.sanLuongRuong(cauHinh, 1) + " " + TN.luong_thuc.bieuTuong + "/vụ · chín sau " + MR.chinGiay + " giây." // TC_D03B2
            : LA_CHOI[loai] ? LA_CHOI[loai] + " " + m.ten + " · " + giaChu(m.gia, 1) + " · cất " + catChu(loai) + "." // TC_D03C
            : "🏠 " + m.ten + " · " + giaChu(m.gia, 1) + " · +" + (m.choO || 0) + " chỗ ở (👥 " + lang.danSo() + "/" + lang.choO() + ").");
  }
  function capNhatNut() {
    const nut = $("d3SoiDat"), xongLeu = !!(leuBe && leuBe.xong);
    const dangChon = dk.dangChon();
    const nongDanDangChon = !!(dangChon && dangChon.vaiTro === "nong_dan" && !dangChon.dv.laBan);
    if (xongLeu) {
      // Xây là kỹ năng của nông dân đang chọn, không phải nút chung của cả làng.
      nut.hidden = !nongDanDangChon;
      if (!nongDanDangChon && (menuMo || cheDo)) { menuMo = false; batCheDo(null); }
      const dang = !!cheDo || menuMo;
      datNut(nut, cheDo ? "✋<span class=\"d3Chu\"> Thôi xây</span>" : menuMo ? "✋<span class=\"d3Chu\"> Đóng</span>" : "🔨<span class=\"d3Chu\"> Xây</span>",
        cheDo ? "Thôi chọn chỗ xây" : menuMo ? "Đóng menu xây" : "Mở menu xây");
      nut.setAttribute("aria-pressed", String(dang));
    } else if (leuBe) { nut.hidden = !!dvTl.xay; nut.innerHTML = "🔨<span class=\"d3Chu\"> Dựng tiếp</span>"; nut.setAttribute("aria-label", "Thủ lĩnh dựng tiếp Lều trại"); }
    else {
      nut.hidden = false;
      nut.innerHTML = cheDo ? "✋<span class=\"d3Chu\"> Thôi chọn</span>" : "🏕️<span class=\"d3Chu\"> Dựng lều</span>";
      nut.setAttribute("aria-label", cheDo ? "Thôi chọn chỗ dựng lều" : "Chọn chỗ dựng Lều trại");
      nut.setAttribute("aria-pressed", String(!!cheDo));
    }
    const hienMenu = xongLeu && menuMo && !cheDo;
    for (const [loai, bt] of MENU_XAY) {
      if (!CT[loai]) { nutXay[loai].hidden = true; continue; } // TC_D06C2g: loại máy chủ chưa mở
      const m = CT[loai], gh = ghCua(m), so = gh != null ? " (" + cuaMinh(loai).length + "/" + gh + ")" : "";
      nutXay[loai].hidden = !hienMenu;
      if (hienMenu) { // TC_D06D6: chỉ biểu tượng (giá + chỉ số ở ô trái khi chạm); mờ khi chưa xây được, sáng khi đang xem
        datNut(nutXay[loai], bt, m.ten + ", giá " + giaChu(m.gia, 1) + (loai === "tuong" ? " mỗi ô" : "") + so);
        nutXay[loai].classList.toggle("d3NutMo", !!thieuGia(m.gia, 1) || !!(gh != null && cuaMinh(loai).length >= gh) || !!mocCua(loai));
        nutXay[loai].setAttribute("aria-pressed", String(xemXay === loai));
      }
    }
    nutXay.xoay.hidden = cheDo !== "cong"; // TC_D03A: xoay cổng trước khi đặt
    if (cheDo === "cong") {
      const doc = choXem ? choXem.xoay : !!xoayTay;
      datNut(nutXay.xoay, "🔄<span class=\"d3Chu\"> Xoay cổng</span> " + (doc ? "↕" : "↔"), "Xoay cổng, đang " + (doc ? "dọc" : "ngang") + (laMay ? " (phím R)" : ""));
    }
    // TC_D03B1: dân số luôn hiện khi có lều; nút sinh nông dân khi mở Lều (chạm Lều trại)
    chipDan.hidden = !xongLeu;
    if (xongLeu) {
      const c = lang.danSo() + "/" + lang.choO();
      if (soDan.textContent !== c) { soDan.textContent = c; chipDan.setAttribute("aria-label", "Dân và quân " + lang.danSo() + " trên tối đa " + lang.choO()); }
      chipDan.dataset.day = lang.danSo() >= lang.choO() ? "1" : ""; // hết chỗ ở: số đỏ
    }
    if (!xongLeu || cheDo || menuMo) leuMo = false;
    // TC_D03B2: ruộng đang xem đã thành cỏ (mất) / đang xây / mở menu thì đóng; bãi thì có nút trồng lại
    if (ruongMo && (cheDo || menuMo || leuMo || !lang.ruong().includes(ruongMo))) ruongMo = null;
    const coBai = !!ruongMo && ruongMo.ct.gatLuc != null;
    nutTrong.hidden = !coBai;
    if (coBai) datNut(nutTrong, "🌱<span class=\"d3Chu\"> Trồng lại</span> " + giaChu(MR.giaTrongLai, 1), "Trồng lại ruộng, giá " + giaChu(MR.giaTrongLai, 1));
    nutSinh.hidden = !leuMo;
    if (leuMo) datNut(nutSinh, "🧑‍🌾<span class=\"d3Chu\"> Sinh nông dân</span> " + giaChu(SINH.gia, 1) + (hang ? " · ⏳" + hang.so : ""),
      "Sinh nông dân, giá " + giaChu(SINH.gia, 1) + (hang ? ", đang chờ " + hang.so : ""));
    // TC_D12C5e2: nút nâng Cố vấn 4 đời cạnh nút Sinh nông dân trong Lều trại (ẩn ở Thách đấu)
    const hienCv = leuMo && !mayChu.laThachDau;
    nutCv.hidden = !hienCv;
    if (hienCv) {
      if (coVan.nang) {
        const g = conGiayCv();
        datNut(nutCv, "⏳🧠<span class=\"d3Chu\"> Cố vấn</span> C" + coVan.nang.cap + " · " + g + "s",
          "Đang nâng Cố vấn lên Cấp " + coVan.nang.cap + ", còn " + g + " giây");
        nutCv.classList.add("d3NutMo");
      } else if (coVan.cap >= 4) {
        datNut(nutCv, "✅🧠<span class=\"d3Chu\"> Cố vấn</span> C4", "Cố vấn đã đạt cấp tối đa Cấp 4");
        nutCv.classList.add("d3NutMo");
      } else {
        const capKe = coVan.cap + 1, muc = cvCfg().nangCap[String(capKe)];
        const mo = !muc || moThoiKyCv(muc.moTu, be.thoiKy || "do_da");
        if (!mo) {
          datNut(nutCv, "🔒🧠<span class=\"d3Chu\"> Cố vấn</span> C" + capKe + "<span class=\"d3Chu\"> · " + muc.tenDoi + "</span>",
            "Cố vấn Cấp " + capKe + " mở từ thời kỳ " + muc.tenDoi);
          nutCv.classList.add("d3NutMo");
        } else {
          const thieu = !!thieuGia(muc.gia, 1);
          datNut(nutCv, "🧠<span class=\"d3Chu\"> Nâng Cố vấn</span> C" + capKe + " · " + giaGonCv(muc.gia),
            "Nâng Cố vấn lên Cấp " + capKe + " (" + muc.tenDoi + "), giá " + giaChu(muc.gia, 1) + ", " + muc.giay + " giây");
          nutCv.classList.toggle("d3NutMo", thieu);
        }
      }
    }
    const soDo = hienMenu ? dangDo().length : 0;
    nutXay.tiep.hidden = !soDo;
    if (soDo) datNut(nutXay.tiep, "🔨<span class=\"d3Chu\"> Dựng tiếp</span> " + soDo, "Dựng tiếp " + soDo + " chỗ xây dở");
    $("d3KhamPhaNut").hidden = !coTuKham || !dsNd.length;
    const ve = leuBe ? "🏕️<span class=\"d3Chu\"> Về lều</span>" : "👑<span class=\"d3Chu\"> Về Thủ lĩnh</span>";
    if ($("d3VeLang").innerHTML !== ve) { $("d3VeLang").innerHTML = ve; $("d3VeLang").setAttribute("aria-label", leuBe ? "Về lều" : "Về chỗ Thủ lĩnh"); }
  }
  $("d3SoiDat").addEventListener("click", () => {
    if (leuBe && !leuBe.xong) {
      dk.chon(hTl);
      baoGoiY(lang.lenhXay(dvTl, leuBe) ? "👑 " + dvTl.ten + " đang tới dựng Lều trại…" : "Chưa có lối tới móng lều. Con cho nông dân chặt bớt cây quanh đó nhé.");
      capNhatNut(); return;
    }
    if (leuBe) { // Lều đã xong: menu Xây (TC_D02C)
      if (cheDo) { batCheDo(null); baoGoiY("Đã thôi xây. Bấm 🔨 Xây khi muốn xây tiếp nhé."); return; }
      menuMo = !menuMo;
      xemXay = null; // TC_D06D6
      if (menuMo) leuMo = false; // TC_D03B1
      capNhatNut();
      if (menuMo) baoGoiY("🔨 Xây gì? Tường cọc gỗ rào kín làng thành lãnh địa, Cổng cho người của mình đi qua, Tháp canh nhìn thật xa. " + (dk.dangChon() ? dk.dangChon().dv.ten : "Nông dân") + " sẽ đi xây."); // TC_D06D: chỉ nông dân đang chọn mở được menu
      return;
    }
    batChonCho(!cheDo);
    baoGoiY(cheDo ? "🏕️ Ô vuông XANH là chỗ dựng được Lều trại: chạm vào đó để dựng, hoặc chạm chỗ khác để xem thử. Ô đỏ là chưa dựng được."
      : "Chạm mặt đất để Thủ lĩnh 👑 đi khám phá. Muốn dựng lều thì bấm 🏕️.");
  });
  $("d3VeLang").addEventListener("click", () => (leuBe ? cam.nhinVe(leuBe.x + R / 2, leuBe.y + S / 2 + 2) : cam.nhinVe(dvTl.x, dvTl.z)));
  $("d3KhamPhaNut").addEventListener("click", () => {
    if (!coTuKham) return;
    if (!dsNd.length) { baoGoiY("Dựng Lều trại xong mới có nông dân đi khám phá con nhé."); return; }
    const chon = dk.dangChon();
    const ds = chon && chon.vaiTro === "nong_dan" ? [chon.dv] : dsNd.filter(d => !d.tuKhamPha && (d.ranh || (d.trangThai === "dung" && !d.viec)));
    if (!ds.length) { baoGoiY("Nông dân nào cũng đang bận. Con chạm một nông dân 🧑‍🌾 rồi bấm 🔭 để gọi bạn ấy đi khám phá nhé."); return; }
    const di = ds.filter(d => lang.khamPhaTuDo(d));
    baoGoiY(di.length ? "🔭 " + (di.length === 1 ? di[0].ten : di.length + " nông dân") + " đi khám phá! Chỗ tối sẽ sáng dần ra." : "Quanh đây đã khám phá hết chỗ đi được rồi!");
  });

  // Móc cho phần điều khiển: nguồn trong vùng đen không chọn được, lời báo khi đi / khi chọn
  uiDk.thayNguon = n => suong.muc(n.o.x, n.o.y) !== BD.DEN;
  uiDk.loiDi = (dv, o) => (suong.muc(o.x, o.y) === BD.DEN ? "🔭 " + dv.ten + " đi khám phá chỗ tối." : null);
  uiDk.loiBan = h => (h.dv.laLinh && h.dv.cuaMinh ? ((cauHinh.quan.loai[h.dv.vaiTro] || {}).bieuTuong || "") + " " + h.dv.ten + " của con." // TC_D12C3
    : "👋 Đây là " + h.dv.ten + ". Con chỉ xem thôi, không ra lệnh cho người của bạn được nhé.");
  uiDk.loiChon = h => (h.vaiTro === "nong_dan" ? "Chạm cây, mỏ, bãi cá hoặc bụi trái cây để giao việc; chạm chỗ tối để đi khám phá."
    : leuBe ? "Chạm mặt đất để " + h.dv.ten + " đi tới đó." : "Chạm mặt đất để " + h.dv.ten + " đi khám phá. Bấm 🏕️ để chọn chỗ dựng Lều trại.");

  // ---------------- Mỗi khung: soi sương, lưu, gửi, báo tiến độ dựng ----------------
  // TC_D06C2d (người dùng 05/11/2026): bỏ ô "🗺️ Đã khám phá n%"
  let demSoi = 0, demLuu = 0, demGui = 0, demNut = 0, demXay = 0, daLuu = -1;
  const luuKhamPha = giu => {
    if (suong.phienBan === daLuu || daDongBang) return;
    daLuu = suong.phienBan;
    mayChu.luuKhamPha(ten, suong.xuat(), giu);
  };
  const roiTrang = () => { luuKhamPha(true); guiThuHoach(true); }; // rời trang: gửi kiểu giữ kết nối
  // TC_D03A: lâu không liên lạc máy chủ thì máy chủ coi bé vắng mặt và tính bù phần việc: phải tải lại trang để lấy.
  // TC_D06F (05/11/2026): lúc trang ẩn game vẫn CHẠY NỀN (dt3d_canh.js) nên vẫn hỏi máy chủ đều -> quay lại chơi tiếp
  // ngay. Chỉ tải lại khi trình duyệt đã đóng băng trang (điện thoại khoá máy / sang ứng dụng khác lâu) quá vangMat.sauGiay.
  const SAU_GIAY = cauHinh.lang.vangMat.sauGiay;
  ctx.chayNenDuoc = true; ctx.buToiDa = SAU_GIAY; // đóng băng lâu hơn: máy chủ đã coi là vắng, tải lại
  let lienLac = Date.now(), anLuc = 0, khoAn = null;
  const matLienLac = () => daDongBang || Date.now() - lienLac >= (SAU_GIAY - 2) * 1000;
  // Trang bị đóng băng lâu (thức dậy có khi còn đang ẩn): thôi gửi / hỏi máy chủ (máy chủ sẽ tính bù lúc vắng), hiện lại thì tải lại
  ctx.khiDongBang = () => { daDongBang = true; if (!document.hidden) taiLai(); };
  const taiLai = () => { baoGoiY("⏳ Đang cập nhật phần dân làng làm khi vắng mặt…"); location.reload(); };
  const hoiLinh = new Set(); // TC_D12C3
  ctx.moiKhung(dt => {
    if ((demSoi += dt) >= 0.2) { demSoi = 0; soiLai(); capNhatLd(); }
    if ((demLuu += dt) >= CB.chuKyLuuKhamPha) { demLuu = 0; luuKhamPha(); }
    if (moiSang && !dangHoi && Date.now() - hoiSomLuc >= HOI_SOM_MS && demGui < CB.chuKyGui - 1) { // TC_D06C2i
      moiSang = false; hoiSomLuc = Date.now(); luuKhamPha(); demGui = CB.chuKyGui;
    }
    if ((demGui += dt) >= CB.chuKyGui) { demGui = 0; chuKy(); }
    veBan();
    if ((demNut += dt) >= 0.5) {
      demNut = 0; capNhatNut(); veCoTapHop(); // TC_D12C3
      if (leuMo && $("d3GoiY").textContent.startsWith("🏕️ Lều trại")) baoGoiY(loiLeu()); // đếm giây sinh; không đè lời báo khác
      if (ruongMo && $("d3GoiY").textContent.startsWith("🌾 Ruộng ·")) baoGoiY(loiRuong(ruongMo)); // TC_D03B2: đếm giây chín / thành cỏ
    }
    // TC_D03B1: tới giờ người đầu hàng ra (giờ máy chủ) -> hỏi lại máy chủ ngay để nhận nông dân mới
    if (hang && !dangHoi && hoiSinh !== hang.batDau && mayChu.gio() >= hang.batDau + SINH.giay * 1000) { hoiSinh = hang.batDau; chuKy(); }
    // TC_D12C5e2: tới giờ nâng Cố vấn xong (giờ máy chủ) -> hỏi lại máy chủ ngay để chốt cấp mới
    if (coVan.nang && !dangHoi && hoiCoVan !== coVan.nang.batDau && mayChu.gio() >= coVan.nang.batDau + coVan.nang.giay * 1000) { hoiCoVan = coVan.nang.batDau; chuKy(); }
    // TC_D12C3: tới giờ lính đầu hàng của một nhà sinh ra -> hỏi lại máy chủ (mỗi đơn vị một lần; đang chờ chỗ ở thì thôi)
    if (!dangHoi) for (const c of lang.congTrinh) {
      const hs = c.cuaMinh !== false && c.hangSinh;
      if (!hs || hs.cho || !hs.ds || !hs.ds.length) continue;
      const k = c.id + ":" + hs.batDau;
      if (!hoiLinh.has(k) && mayChu.gio() >= hs.batDau + hs.ds[0].s * 1000) { hoiLinh.add(k); chuKy(); break; }
    }
    if (leuBe && !leuBe.xong && dvTl.trangThai === "xay" && (demXay += dt) >= 0.25) { demXay = 0; baoGoiY("🔨 " + dvTl.ten + " đang dựng Lều trại… " + Math.round(leuBe.tienDo * 100) + "%"); }
  });
  const onPageHide = () => roiTrang();
  const onVis = () => {
    if (document.hidden) { anLuc = Date.now(); khoAn = { ...lang.kho }; roiTrang(); return; }
    if (mayChu.laThachDau) { chuKy(); anLuc = 0; khoAn = null; return; }
    if (matLienLac()) { taiLai(); return; }
    // TC_D06F: ẩn lâu mà làng vẫn chạy nền: báo phần dân làng làm được
    const giay = anLuc ? Math.round((Date.now() - anLuc) / 1000) : 0;
    if (giay >= 60 && khoAn) {
      const thu = Object.keys(TN).filter(t => (lang.kho[t] || 0) > (khoAn[t] || 0)).map(t => "+" + (lang.kho[t] - (khoAn[t] || 0)) + " " + TN[t].bieuTuong);
      const tg = giay >= 3600 ? Math.floor(giay / 3600) + " giờ " + Math.floor((giay % 3600) / 60) + " phút" : Math.floor(giay / 60) + " phút";
      baoGoiY("⏳ Vắng mặt " + tg + ", dân làng vẫn làm việc" + (thu.length ? ": " + thu.join(" · ") : "") + ".");
    }
    anLuc = 0; khoAn = null;
  };
  addEventListener("pagehide", onPageHide);
  document.addEventListener("visibilitychange", onVis);
  $("d3SoiDat").hidden = false;
  capNhatNut();
  dangNap = false;
  if (leuBe && !leuBe.xong) lang.lenhXay(dvTl, leuBe); // Lều dựng dở: dựng tiếp (lệnh gửi máy chủ kèm công trình)

  // TC_D03A: lời báo phần dân làng làm được lúc bé vắng mặt (nói rõ số; giọng chuyên nghiệp)
  function loiVang(v) {
    if (!v) return null;
    const g = v.giay, tg = g >= 3600 ? Math.floor(g / 3600) + " giờ " + Math.floor((g % 3600) / 60) + " phút" : g >= 60 ? Math.floor(g / 60) + " phút" : g + " giây";
    const thu = Object.keys(v.thu || {}).filter(t => v.thu[t] > 0 && TN[t]).map(t => "+" + v.thu[t] + " " + TN[t].bieuTuong);
    const dem = {}; for (const l of v.xong || []) dem[l] = (dem[l] || 0) + 1;
    const xong = Object.keys(dem).map(l => (l === "tuong" ? dem[l] + " ô " : dem[l] > 1 ? dem[l] + " " : "") + ((CT[l] || {}).ten || l));
    const day = (v.day || []).filter(t => TN[t]).map(t => "Kho " + TN[t].ten + " đầy");
    const sinh = v.sinh > 0 ? "+" + v.sinh + " nông dân" : ""; // TC_D03B1: hàng sinh ở lều chạy cả lúc vắng
    const gat = v.gat > 0 ? v.gat + " Ruộng gặt xong" : ""; // TC_D03B2
    const linh = Object.keys(v.linh || {}).filter(l => v.linh[l] > 0).map(l => "+" + v.linh[l] + " " + ((cauHinh.quan && cauHinh.quan.loai[l]) || {}).bieuTuong).join(" · "); // TC_D12C3
    const cv = v.coVan > 0 ? "🧠 Cố vấn lên Cấp " + v.coVan : ""; // TC_D12C5e2
    if (!thu.length && !xong.length && !day.length && !sinh && !gat && !linh && !cv) return null;
    return "⏳ Khi vắng mặt (" + tg + "): " + [thu.join(" · "), sinh, linh, cv, xong.length ? "hoàn thành " + xong.join(", ") : "", gat, day.join(", ")].filter(Boolean).join(" · ") + ".";
  }
  function batDau() {
    dk.chon(hTl);
    const vang = loiVang(vao.vang);
    if (leuBe && leuBe.xong) {
      cam.nhinVe(leuBe.x + R / 2, leuBe.y + S / 2 + 2);
      baoGoiY(vang || "");
    } else if (leuBe) {
      cam.nhinVe(leuBe.x + R / 2, leuBe.y + S / 2);
      baoGoiY("👑 " + dvTl.ten + " đang dựng tiếp Lều trại…");
    } else {
      cam.nhinVe(dvTl.x, dvTl.z);
      batChonCho(true);
      baoGoiY((vao.lanDau ? "Chào mừng tới " + banDo.ten + "! " : "Chào mừng con quay lại! ") +
        "Chạm vào ô vuông XANH để Thủ lĩnh 👑 dựng Lều trại 🏕️ (chạm chỗ khác để xem chỗ đó dựng được không). Muốn đi xem quanh trước thì bấm ✋.");
    }
  }

  return {
    dvTl, hTl, suong, veSuong, mayChu, vao, batDau,
    huy() {
      removeEventListener("pagehide", onPageHide);
      document.removeEventListener("visibilitychange", onVis);
      removeEventListener("keydown", onKeyDown);
      ngheQuanh.length = 0;
    },
    mauPhe: { tai: hoiMauPhe, chon: chonMauPhe }, // TC_D12C4e2
    coVan: { lay: () => Object.assign({}, coVan), bat: () => !!coVan.bat, datBat: datCoVanBat, nang: nangCoVan, ttLeu }, // TC_D12C5e2
    laLanhDia: (x, y) => !!lanhDia.chuO(x, y, null) || laLdMayChu(x, y), // TC_D06A: quái không vào lãnh địa của ai; TC_D06C7a: + lãnh địa máy chủ gửi
    // TC_D06C1: quái chung: kết quả vào vùng + hỏi lại đầu tiên, nghe các lần hỏi lại sau, Thủ lĩnh của bạn (vẽ đánh quái)
    quanhDau: { quai: quanh.quai || vao.quai || [], nghiDen: vao.nghiDen || 0 },
    ngheQuanh: f => ngheQuanh.push(f), hoiLai: () => chuKy(),
    tlBan: chu => { for (const b of ban.values()) if (b.dv.chu === chu && b.dv.vaiTro === "thu_linh") return b; return null; },
    dvBan: id => ban.get(id) || null, // TC_D06C2b: nông dân của bạn đang đánh quái (id máy chủ)
    boDvBan, // TC_D12C4f: xoá ngay người bạn đã hết máu trong trận (tránh chờ tới lần hoiLai sau)
    dsDvBan: () => [...ban.values()].map(b => b.dv), // TC_D06C7a: người của bạn đi qua cổng của bạn ấy -> cổng mở
    // TC_D05C0b2: hồ sơ Thủ lĩnh (tộc / giới / đời) của bé khác: trận công trình vẽ đúng tướng đối thủ; tải nền tướng các bạn trước
    thuLinhCua: (chu, cl) => hoSoTl(chu, cl),
    hoSoBan: () => [...tlVung.entries()].filter(([t]) => t !== tenChuan).map(([t, d]) => hoSoTl(t, d.chungLoai)),
    phaHuy, duocPhaHuy, PHA_HUY_GIAY,
    hongCt: ct => { apHong(ct); capNhatLd(); }, // TC_D06C7b: công trình vừa bị đánh sập (dt3d_tru.js)
    nhanKho, // TC_D06C7d: mua câu / sửa xong (dt3d_tru.js)
    guiSua, // TC_D06C7e: nông dân tới sửa (dt3d_tru.js)
    // TC_D06D: thông số riêng của công trình cho ô "đang xem" ở thanh dưới; chọn người khác thì đóng phần Lều / ruộng
    thongTinCt(ct) {
      if (ct.cuaMinh === false || !ct.xong) return null;
      if (ct === leuBe) return "👥 " + lang.danSo() + "/" + lang.choO() + (hang ? " · ⏳🧑‍🌾 " + hang.so + " (" + conGiaySinh() + "s)" : " · 🧑‍🌾 " + giaGonCv(SINH.gia) + "/" + SINH.giay + "s");
      if (ct.loai === "ruong") { const n = lang.ruong().find(r => r.ct === ct); return n ? loiLua(n) + " · 🧑‍🌾 " + lang.donVi.filter(d => d.viec === n).length : null; }
      if (LA_KHO[ct.loai]) { const t = LA_KHO[ct.loai]; return "Sức chứa " + TN[t].ten + " " + lang.sucChua(t) + " " + TN[t].bieuTuong; }
      if (ct.loai === "nha_o") return "+" + (CT.nha_o.choO || 0) + " chỗ ở · 👥 " + lang.danSo() + "/" + lang.choO();
      if (ct.loai === "thap_canh") return "Nhìn xa " + BD.tamNhinCt(CB, "thap_canh", lang.chungLoai) + " ô";
      if (CT[ct.loai] && CT[ct.loai].tru) return null; // TC_D06C2g: thông số trụ do dt3d_tru.js trả (dt3d_thu.js ttCongTrinh)
      if (LA_CHOI[ct.loai]) return "Cất " + catChu(ct.loai);
      if (ct.loai === "cong") return "Người của mình đi qua được";
      return null;
    },
    dongXem() { if (leuMo || ruongMo) { leuMo = false; ruongMo = null; capNhatNut(); } },
    // TC_D12C3: bảng nhà sinh ở thanh dưới (nhà của mình đã xong, chưa sập); ô xem lính của mình / của bạn
    nhaSinh: (ct, tt) => (ct.cuaMinh !== false && ct.xong && ct.hongLuc == null && ct.phaHuyLuc == null && laNhaSinhL(ct.loai) ? bangNs.tt(ct, tt) : tt),
    // TC_D12C4a: lính của mình thêm dòng chỉ số `❤️ máu/tối đa ⚔️ công 🛡 thủ` (đặc tả quân 6.1)
    ttLinh: dv => {
      const L = (cauHinh.quan && cauHinh.quan.loai[dv.vaiTro]) || {};
      const bt = dv.bienThe && L.bienThe ? (L.bienThe[dv.bienThe] || {}).ten || "" : "";
      const cs = dv.cuaMinh && !dv.laBan ? chiSoLinh(dv.vaiTro, dv.bienThe) : null;
      return { anh: L.bieuTuong || "🪖", ten: dv.ten, dong: cs ? "❤️ " + (dv.mau == null ? cs.hp : Math.ceil(dv.mau)) + "/" + cs.hp + " ⚔️ " + cs.cong + " 🛡 " + cs.def : bt, phu: cs ? bt : "" };
    },
    // TC_D12C4a: quân của bé cho phần chọn quân (dt3d_chon_quan.js): hình lính, chỉ số, ô "Về" (nhà sinh đúng loại: cờ ⛳ hoặc cửa nhà)
    quan: {
      dsHinh: () => [...linhMinh.values()].map(b => b.h),
      chiSo: chiSoLinh,
      Q: QN, // TC_D12C4b: lõi chỉ số quân (sát thương lính / quái)
      // TC_D12C4b: lính hết máu: rời lõi làng + danh sách lính của bé (không nhận lệnh, không bị chọn), KHÔNG xoá hình (bên gọi cho
      // hình mờ dần rồi boNv.xoa). -> hình | null
      mat(dv) {
        for (const [id, b] of linhMinh) if (b.dv === dv) {
          linhMinh.delete(id); linhMat.add(id); lang.boDonVi(dv); if (the.khiBoLinh) the.khiBoLinh(dv);
          capNhatNut(); return b.h;
        }
        return null;
      },
      oVe(dv) {
        const nha = ((cauHinh.quan.loai[dv.vaiTro] || {}).nha) || null;
        let tot = null, kc = Infinity;
        for (const c of lang.congTrinh) {
          if (c.cuaMinh === false || c.loai !== nha || !c.xong || c.hongLuc != null || c.phaHuyLuc != null) continue;
          const d = Math.hypot(c.x + c.rong / 2 - dv.x, c.y + c.sau / 2 - dv.z); if (d < kc) { kc = d; tot = c; }
        }
        if (!tot) return null;
        if (Array.isArray(tot.tapHop)) return { x: Math.floor(tot.tapHop[0]), y: Math.floor(tot.tapHop[1]) };
        return lang.oQuanh(tot, tot.x + tot.rong / 2, tot.y + tot.sau + 1);
      }
    },
    moc: {
      // TC_D12C3: lính của mình, nhà sinh (hàng + ⛳), bảng nhà sinh; TC_D12C4a: + trạng thái đi, tốc độ, kiểu lệnh
      linh: () => [...linhMinh.values()].map(b => ({ id: b.d.id, loai: b.d.loai, bienThe: b.d.bienThe || null, x: b.dv.x, z: b.dv.z,
        di: b.dv.duong.length > 0, cho: !!b.dv.cho, tocDo: b.dv.tocDo, kieu: b.dv.lenhKieu || null, bia: b.dv.lenhBia == null ? null : b.dv.lenhBia })),
      nhaSinh: () => lang.congTrinh.filter(c => c.cuaMinh !== false && laNhaSinhL(c.loai)).map(c => ({ id: c.id, loai: c.loai, x: c.x, y: c.y, xong: c.xong, hangSinh: c.hangSinh || null, tapHop: c.tapHop || null })),
      bangNs, coTapHop: () => coTapHop.ds(),
      cong: vao.cong, lanDau: vao.lanDau, mayChu,
      mauPheDs: hoiMauPhe, // TC_D12C4e2
      muc: (x, z) => suong.muc(Math.floor(x), Math.floor(z)), demDaKham: () => suong.demDaKham(),
      soiDat: (x, y) => BD.oXayDuocVung(theXay("leu"), x, y, R, S),
      dangSoi: () => !!cheDo, choDangXem: () => choXem,
      // TC_D02C: xây như bé bấm (đi qua đúng đường code của nút), công trình của mình, lãnh địa
      cheDo: () => cheDo, menuMo: () => menuMo, chonMenu, batCheDo,
      xayDoan: (a, b) => xayDoan(BD.doanTuong(a, b, CT.tuong.doanToiDa)),
      xayCt: (loai, x, y) => dungCt(loai, choDat(loai, { x, y, px: x + 0.5, pz: y + 0.5 })),
      congTrinh: () => lang.congTrinh.filter(c => c.cuaMinh !== false).map(c => ({ id: c.id, loai: c.loai, x: c.x, y: c.y, rong: c.rong, sau: c.sau, xong: c.xong, tienDo: c.tienDo })),
      lanhDia: chu => lanhDia.soO(chu || tenChuan), chuLanhDia: (x, y) => lanhDia.chuO(x, y, null),
      dangDo: () => dangDo().length,
      leu: () => leuBe && { id: leuBe.id, x: leuBe.x, y: leuBe.y, xong: leuBe.xong, tienDo: leuBe.tienDo },
      nongDan: () => dsNd.map(d => ({ ten: d.ten, x: d.x, z: d.z, viec: d.trangThai, nguon: d.viec && d.viec.loai, tuKhamPha: d.tuKhamPha, ranh: d.ranh })),
      capNhatNut,
      // TC_D02B3b: quân + nhà của bạn đang thấy, hỏi lại máy chủ ngay, phần kho còn phải trừ
      ban: () => [...ban.values()].map(b => ({ id: b.d.id, chu: b.dv.chu, vaiTro: b.dv.vaiTro, x: b.dv.x, z: b.dv.z, hien: b.h.vo.visible, viec: b.dv.trangThai, di: b.dv.duong.length > 0,
        tuong: b.h.maTuong || null, cho: !!b.h.cho, kieu: b.h.kieu || null, cl: b.d.chungLoai || null, gioi: hoSoTl(b.dv.chu, b.d.chungLoai).gioi })), // TC_D05C0b2
      nhaBan: () => [...ctBan.values()].map(c => ({ id: c.id, chu: c.chu, x: c.x, y: c.y, xong: c.xong, tienDo: c.tienDo })),
      hoiLai: chuKy, no: () => ({ ...no }),
      // TC_D03A: lời báo vắng mặt, kho + sức chứa, ai đang xây gì, chạm móng như bé (chọn nông dân rồi chạm)
      vang: () => vao.vang, loiVang: () => loiVang(vao.vang), kho: () => ({ ...lang.kho }), sucChua: t => lang.sucChua(t),
      tho: () => lang.donVi.filter(d => d.xay).map(d => ({ ten: d.ten, vaiTro: d.vaiTro, xay: d.xay.id, dang: d.trangThai })),
      chamMong: (iNd, x, y) => { const d = dsNd[iNd]; return !!d && uiDk.chamO({ dv: d, vaiTro: d.vaiTro }, { x, y }); },
      choBaoXong: () => choBaoXong.size, dauTuong: () => dauTuong, xoayCong, luiMotBuoc,
      // TC_D03B1: dân số, hàng sinh, mở Lều + bấm sinh như bé, chỗ cất của nông dân (kho riêng)
      danSo: () => lang.danSo(), choO: () => lang.choO(), hang: () => hang, leuMo: () => leuMo, moLeu, sinhNd,
      chamLeu: () => !!leuBe && uiDk.chamO(null, { x: leuBe.x, y: leuBe.y }),
      // TC_D03B2: ruộng của mình (giai đoạn, lúa còn, số người gặt), chạm ruộng như bé (iNd: nông dân thứ mấy, null: chưa chọn ai), trồng lại
      ruong: () => lang.ruong().map(n => ({ id: n.ct.id, x: n.ct.x, y: n.ct.y, gd: n.ct.giaiDoan, con: n.con, toiDa: n.toiDa, nguoi: lang.donVi.filter(d => d.viec === n).length })),
      chamRuong: (iNd, x, y) => { const d = iNd == null ? null : dsNd[iNd]; return uiDk.chamO(d ? { dv: d, vaiTro: d.vaiTro } : null, { x, y }); },
      ruongMo: () => ruongMo && ruongMo.ct.id, trongLai,
      // TC_D12C5e2: móc kiểm thử Cố vấn Thung Lũng
      coVan: () => Object.assign({}, coVan), nangCoVan, datCoVanBat
    }
  };
}
// 30/10/2026 13:56 - BƯỚC: TC_D06A (khai laLanhDia cho quái tránh lãnh địa); 30/10/2026 17:30 - TC_D06C1 (quái chung: quanhDau, ngheQuanh, tlBan, Thủ lĩnh bạn đánh quái); 04/11/2026 23:xx - TC_D06C2b (dv.mau, dvBan)
// 04/11/2026 - BƯỚC: TC_D06D (thongTinCt + dongXem cho thanh dưới; câu menu Xây: chỉ nông dân đang chọn đi xây)
// 05/11/2026 - BƯỚC: TC_D06C2d (👥 lên thanh trên, bỏ % khám phá, phá hủy công trình qua máy chủ)
// 06/11/2026 - BƯỚC: TC_D06C4 (máy chủ thử nhận bảng rơi đồ roi_do.json)
// 06/11/2026 - BƯỚC: TC_D06C5 (không còn nông dân: máy chủ tặng một người, nongDanMienPhi)
// 07/11/2026 - BƯỚC: TC_D06C6 (chạm Lều / kho khi chọn nông dân đang mang: đi cất)
// 07/11/2026 23:5x - BƯỚC: TC_D06C7a (lãnh địa mọi bé từ máy chủ cho quái tránh)
// 08/11/2026 16:xx - BƯỚC: TC_D06C7e (ct.sua theo máy chủ; guiSua: nông dân tới sửa; chạm công trình đang sửa khi chọn nông dân; báo sửa xong)
// 08/11/2026 22:xx - BƯỚC: TC_D06C7c (tự phá Lều, dời làng: phaHuy nhận Lều, bỏ leuBe ngay; Lều dựng lại không thêm nông dân, ai ôm đồ mang về Lều mới)
// 26/11/2026 - BƯỚC: TC_D06D6 (menu Xây chỉ biểu tượng; chạm 1 lần xem trước ở ô trái: hình + tài nguyên cần + chỉ số; chạm lại mới chọn chỗ)
// 26/11/2026 - BƯỚC: TC_D05C0b2 (Thủ lĩnh bé + bạn là tướng thật: the.tuongBe / the.tuongBan; RPC thuLinhVung -> giới / đời bạn;
//              thuLinhCua, hoSoBan cho trận công trình + tải nền; moc.ban có tuong / cho / kieu / gioi)
// 01/12/2026 - BƯỚC: TC_D12C2 (lính của bé + bạn: the.linhBan -> lính người thật theo thời kỳ chủ; chibi + ngựa khối khi Nhẹ / hình hỏng)
// 02/12/2026 - BƯỚC: TC_D12C4a (lính của bé vào lõi làng: đi theo đường + tốc độ riêng, đi tiếp lệnh máy chủ khi tải lại; guiQuan gửi lệnh
//              theo nhóm mayChu.lenhQuan; soi sáng tamNhinDv; ttLinh có ❤️ ⚔️ 🛡; vung.quan cho dt3d_chon_quan.js; moc.linh + di / kieu)
// 02/12/2026 - BƯỚC: TC_D12C4b (vung.quan.Q + mat(dv) (lính hết máu rời làng, không vẽ lại))
// 02/12/2026 - BƯỚC: TC_D12C4c (máu lính ở ô xem là số nguyên)
// 03/12/2026 - BƯỚC: TC_D12C4d1 (dv.idBan cho người của bạn; người bạn hết máu trong trận (dv.chet) thì ẩn)
// 03/12/2026 22:01 - BƯỚC: TC_D12C4e (gán mauPhe cho lính của mình và người của bạn lúc tạo hình)
// 05/12/2026 09:12 - BƯỚC: TC_D12C4e2 (đồng bộ màu phe vùng hoiMauPhe / chonMauPhe, dùng mauPheCua / capNhatMauPhe)
// 05/12/2026 13:49 - BƯỚC: TC_D12C4f (boDvBan + dongBoBan bỏ qua đơn vị bạn đã 0 máu)
// 09/12/2026 08:40 - BƯỚC: TC_D12C5b3 (chế độ mayChu.laThachDau: đồng bộ máu/sụp Lều, tắt nông dân miễn phí, bỏ reload tab, thêm huy())
// 14/12/2026 23:05 - BƯỚC: TC_D12C5b3 (chiSoLinh kiểm tra laQuan(loai) tránh ném lỗi với Thủ lĩnh / nông dân)
// 16/12/2026 10:41 - BƯỚC: TC_D12C5b3 (veBan ưu tiên trạng thái đánh & xoá dv.duong khi lính địch vào trận Thách đấu)
// 16/12/2026 17:23 - BƯỚC: TC_D12D2 (veBan hiện động tác xây/gặt ruộng ngoại và cho đơn vị địch áp sát tầm đánh rồi chuyển sang đánh thật)
// 23/12/2026 17:20 - BƯỚC: TC_D12C5e (kiểm quanh.ok + thử lại 1 lần khi vào vùng, tránh dựng làng trống giả khi layQuanh lỗi; gỡ keydown trong huy())
// 29/12/2026 16:19 - BƯỚC: TC_D12C5e2 (Cố vấn 4 đời tại Lều trại: nút #d3NangCoVan, đồng hồ đếm ngược gọn, tự gọi chuKy khi xong, loiVang & vung.coVan)
// 31/12/2026 08:18 - BƯỚC: TC_DV2 (dongBoBan: đặt lại b.dv.chet = false khi Thủ lĩnh địch đã hồi sinh có mau > 0)
