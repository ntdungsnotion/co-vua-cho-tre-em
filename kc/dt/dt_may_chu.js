// ================================================================
// FILE: dt/dt_may_chu.js
// CHỨC NĂNG: LỚP MÁY CHỦ của bản đồ chung Đấu Trường Tri Thức (dac_ta_ban_do.md mục 9-10).
//            Trang game CHỈ gọi máy chủ qua lớp này. Bản đầu (TC_D02B2a) là MÁY CHỦ GIẢ lưu
//            localStorage trên máy bé (một hoặc vài bé cùng máy); TC_D02B3 thay bằng bản gọi
//            RPC Supabase CÙNG GIAO DIỆN (cùng tên hàm, cùng tham số, cùng dạng kết quả, đều
//            trả Promise) -> phần vẽ + lõi không phải sửa.
//            Máy chủ giữ luật (bé sửa mã trên máy cũng không gian lận được ở bản Supabase):
//            - xếp bé vào vùng + cấp cổng thung lũng trống, mở sẵn vùng quanh cổng
//            - chỉ trả đơn vị đối thủ đứng trong vùng SÁNG của bé (chống xem trộm, mục 8)
//            - kiểm lại ô xây được (mục 4), ai tới trước được
//            - thu hoạch gộp: cắt theo trữ lượng còn lại + tốc độ tối đa (mục 6)
//            - mặt nạ khám phá chỉ thêm, không bớt
// HÀM KHAI RA (goc.KC_DT_MAY_CHU):
//   taoMayChuGia({ vung, cauHinh, kho?, dongHo? }) -> máy chủ có các hàm (đều async):
//     vaoVung(ten)                 -> { ok, maVung, banSao, cong, lanDau, khamPha, donVi[], kho, gio }
//     layQuanh(ten)                -> { ok, gio, nguon[{ma, con}], congTrinh[], donVi[] }
//     guiLenh(ten, idDonVi, lenh)  -> { ok, batDau, tu }
//         lenh = { tu: [x, z], den: [ô x, ô y], viec?: mã nguồn đang làm, khamPha?: đang tự khám phá }
//     guiThuHoach(ten, [{ma, so}]) -> { ok, ds[{ma, duoc}], kho }
//     xay(ten, { loai, x, y, xoay? }) -> { ok, id, boTuong[], kho } | { ok: false, ma, lyDo }   (đặt móng)
//     xayTuong(ten, [[x, y]...])   -> { ok, ds[{id, x, y}], kho } | { ok: false, ma, lyDo, o }   (TC_D02C)
//     xayXong(ten, id)             -> { ok, donVi[] } (Lều trại: kèm nông dân đầu tiên) | { ok: false, lyDo }
//     luuKhamPha(ten, chuoiBase64) -> { ok }
//     phaHuy(ten, id)              -> { ok, id, kho, hang } | { ok: false, ma: khong_phai_nha | chua_xong } (TC_D06C2d; TC_D06C7c: cả Lều trại)
//     xepLinh(ten, id, loai, so, bienThe) / huyLinh(ten, id, viTri) / diemTapHop(ten, id, x, z) (TC_D12C3: nhà sinh lính; dt_nha_sinh.js;
//       công trình trả hangSinh { ds[{l, b, g, s}], batDau, cho } + tapHop [x, z]; lính ra theo giờ máy chủ cả khi vắng: vang.linh { loại: số })
//     lenhQuan(ten, [{ id, tu, den, toc, kieu, bia }]) -> { ok, gio, ds[{ id, batDau, tu, toc }] } (TC_D12C4a: lệnh cả nhóm lính)
//     mauQuan(ten, [{ dv, mau }], giu) -> { ok, mat: [id] } (TC_D12C4b: máu lính sau trận đánh quái; quaiGiu / quaiDanh / quaiKet nhận cả lính; lenhQuan kiểu tien_danh)
//     gio()                        -> giờ máy chủ (ms)
// Cập nhật: 29/12/2026 10:50 (TC_D12C5e: sửa bước thời gian buocMs tránh lỗi làm tròn float8 trong tinhXay); 29/12/2026 16:19 (TC_D12C5e2: Cố vấn phòng thủ Thung Lũng 4 đời)
//   kho: giống localStorage (getItem / setItem); không có thì giữ trong bộ nhớ.
//   TC_D02C: trừ giá khi đặt móng + giới hạn số mỗi bé; lãnh địa (tường + cổng đã xong khép kín):
//   bé khác không xây trong đó, lệnh đi không vào đó; tháp canh / tường / cổng soi sương theo tầm nhìn riêng.
//   TC_D03A - MÁY CHỦ GIỮ TIẾN ĐỘ XÂY + TÍNH BÙ KHI BÉ VẮNG MẶT (SQL làm y hệt):
//   - lenh có thêm xay (id công trình đang tới xây) + hang (id móng xây tiếp). tinhXay(bé): mô phỏng từ lần
//     tính trước tới giờ: mỗi công trình tiến theo số người ĐÃ TỚI nơi (KC_DT_LANG.tocDoXay), xong thì người
//     xây sang móng kế trong hàng, hết hàng thì nghỉ. Gọi trước mọi việc đổi lệnh + khi hỏi lại -> điều người
//     đi thì công trình dừng đúng chỗ. xayXong chỉ nhận khi máy chủ thấy đã xong (cho sớm tối đa xay.treGiay giây).
//   - bé không liên lạc quá lang.vangMat.sauGiay giây = vắng mặt: tinhVang(bé) tính bù việc nông dân đang
//     làm (chuyến đi về lều theo khoảng cách + sức mang + nhịp làm), nguồn cạn thì sang nguồn sát bên, kho
//     đầy thì dừng; không giới hạn số giờ. Bé khác đang chơi: tính bù tối đa mỗi tinhLaiGiay giây (nguồn
//     chung vơi đúng). vaoVung trả vang = { giay, thu{tài nguyên: số}, xong[loại], day{tài nguyên} }.
//   - guiThuHoach: kho mỗi loại không quá sức chứa (congTrinh.*.sucChua của công trình đã xong).
//   TC_D03B1 - KHO RIÊNG + DÂN SỐ + SINH NÔNG DÂN (SQL làm y hệt):
//   - sức chứa theo cấp + chủng loại (KC_DT_LANG.sucChuaCt); tính bù vắng mặt: chuyến đi về chỗ cất GẦN NHẤT nhận
//     loại tài nguyên đó (Lều trại hoặc kho đúng loại).
//   - sinhNongDan(ten) -> { ok, hang{so, batDau}, kho, danSo, choO } | { ok: false, ma: chua_leu | hang_day | cho_o | thieu }:
//     xếp hàng ở Lều trại, trả giá lúc xếp; tinhSinh(bé) ra từng người mỗi congTrinh.leu.sinh.giay giây theo giờ máy
//     chủ (cả khi bé vắng mặt; vang.sinh = số người ra lúc vắng). vaoVung + layQuanh trả hang (null = không có ai chờ).
//   TC_D03B2 - RUỘNG (SQL làm y hệt): ruộng xong (hoanThanh) có trongLuc / con (sanLuong theo cấp) / gatLuc; chín sau
//     chinGiay giây giờ máy chủ. Lệnh viec < 0 = gặt ruộng id -viec: guiThuHoach nhận khi chín, gặt hết -> gatLuc (bãi);
//     tinhVang gặt bù khi vắng mặt (chờ chín, chuyến về chỗ cất gần nhất như hái quả; vang.gat = số ruộng gặt hết);
//     donRuong: bãi quá coSauGiay giây thành cỏ (bỏ ruộng); ruộng xây ở bất kỳ chỗ nào hợp lệ như mọi công trình;
//     trongLai(ten, id) -> { ok, id, trongLuc, con, kho } | { ok: false, ma: het_bai | chua_gat | thieu }.
//   TC_D06C1 - QUÁI CHUNG (SQL làm y hệt): vaoVung / layQuanh trả quai[] (bản ghi: id, ma, lv, x, z, hat, sinhLuc, khoa, chay;
//     đường đi tính ở máy bé bằng KC_DT_QUAI_BAN_DO.viTri) + nghiDen (giờ hết nghỉ của Thủ lĩnh); quaiGiu(ten, id, x, z),
//     quaiDanh(ten, id), quaiKet(ten, id, ket, nghiGiay): khoá quái cho một bé, kết quả, giờ nghỉ khi thua. quaiBu sinh quái hoang
//     (quaiBanDo.soQuai) + quái quanh mỗi Lều trại (quanhLeu), thả khoá quá hạn, sinh lại sau hoiSinhGiay.
//   TC_D06C2a - QUÁI HUNG DỮ: quái sinh ở ô ngoài vùng sáng của mọi bé thì hung (tỉ lệ quaiBanDo.hung.tiLe), bản ghi có hung;
//     quaiGiu(ten, id, x, z, lao): lao = quái hung tự lao vào Thủ lĩnh (khoá trang "lao", được xa chỗ ở tới hung.duoiToiDa + giuLechO).
//   TC_D06C2b - NÔNG DÂN ĐÁNH QUÁI: quaiGiu(ten, id, x, z, lao, dv) / quaiDanh(ten, id, dv) / quaiKet(ten, id, ket, nghiGiay, giu, dan)
//     với dv = id nông dân của bé (không có = Thủ lĩnh): khoá quái ghi thêm khoa.dv; mỗi người (Thủ lĩnh / từng nông dân) giữ một
//     con; Thủ lĩnh đang nghỉ không cản nông dân. dan = { dv, mau }: mau = máu nông dân còn (chỉ giảm, không tự hồi; donVi[].mau,
//     null = đầy); ket "quai" với nông dân = nông dân bỏ chạy -> XOÁ người dân đó (mất cả đồ đang vác), Thủ lĩnh không nghỉ.
//   TC_D06C2g - TRỤ PHÒNG THỦ (SQL làm y hệt, luật dt/dt_tru_tran.js): truCau(ten, id, ds) chủ trụ gắn soCau câu; truKhai(ten, id) trụ
//     của bé khác khai chiến Thủ lĩnh trong tầm (không chính chủ, chưa câu, đang nghỉ, miễn mienGiay, làng vắng mặt có bảo hộ);
//     truLuot / truTra(ten, idTran, { chon, beDung }) / truRut: lượt trụ / lượt bé, máy chủ giữ đáp án; máu ghi ngay; trụ thua -> hongLuc
//     (đống gạch, xoá sau hongGiay giây); Thủ lĩnh thua -> nghỉ, nghỉ xong đủ máu. layQuanh: câu chỉ trả cho chủ trụ (coCau cho bé khác).
//     quaiKet(..., dan = { mau }) không có dv: máu Thủ lĩnh còn lại (chỉ giảm); thua quái -> đủ máu sau nghỉ.
//   TC_D06C2h: truBan(ten, id, dv): trụ tự bắn một phát nông dân dv (máy chủ quyết trúng, nhịp tru.nhipBanGiay); truKhai(ten, id, dv):
//     nông dân vào trận câu hỏi với trụ (thua = mất nông dân); ct.ban = [{ luc, dv, trung }] phát bắn gần nhất (cả lượt trụ trong trận).
//   TC_D06C4 - QUÁI RƠI ĐỒ (SQL kc_dt_quai_thang / kc_dt_doc_roi_do làm y hệt; repo_rieng dac_ta_roi_do.md): opt.roiDo = bảng rơi đồ
//     (du_lieu/roi_do.json; không có = không rơi). quaiThang(ten, id, dan) = quaiKet(..., "be", ...) + chỉ khi chính người đó đang giữ
//     quái thì gieo đồ (dt_roi_do.js gieo): đồ NẰM TRÊN ĐẤT chỗ quái, chỉ bé thắng thấy, mất sau giayMat giây -> thêm { roi[] }.
//     nhatDo(ten, id, dv): nông dân tới sát món đồ nhặt -> CẦM TRÊN TAY (TC_D06C5). catDo(ten, dv): nông dân cầm đồ tới Lều / kho -> kho (không quá
//     sức chứa) / túi đồ. TC_D06D6b: vutDo(ten, dv, giu): vứt đồ rơi tài nguyên đang cầm trừ loại giu. nongDanMienPhi(ten): làng hết nông dân -> tặng 1 người. doRoiDs(ten): đồ trên đất trong vùng (của bé + bé khác) + đồ bé đang cầm.
//     bangRoiDo() -> { ok, vatPham, quai, macDinh }.
//   TC_D06C7a (07/11/2026): vaoVung / layQuanh trả lanhDia [{ chu, mat (base64, BD.maHoaLanhDia) }] lãnh địa của MỌI bé; quái không đứng trên ô cổng;
//     quái đã có mà bị rào kín vẫn sống trong vùng rào (không bị dọn), chỉ không sinh mới trong lãnh địa.
//   TC_D06C7b (08/11/2026): cauKho(ten, ds) kho câu của bé; danhKhai(ten, id, duPhong) Thủ lĩnh đánh công trình thường của bé khác (trận
//     dùng truLuot / truTra / truRut như trụ, câu giữ trong trận tr.cau); vaoVung trả soCauKho; thua -> đống gạch, rào / cổng thôi là
//     lãnh địa ngay; bảo hộ khi chủ vắng = cách Lều không quá tru.phamViLang ô (bỏ "trong lãnh địa").
//   TC_D06C7d (08/11/2026): SỐ CÂU RIÊNG từng công trình (ct.soCau; xây mới có sẵn muaCau.coSan câu): muaCau(ten, id, so) bé mua câu bằng
//     vàng (+ máu), suaCt(ten, id) sửa = mua lại máu đã mất; trận (danhKhai / truKhai) theo TT.soCt; trận trụ giữ đủ câu trong tr.cau
//     (câu của trụ + bù từ kho câu của chủ).
//   TC_D06C7e (08/11/2026): muaCau(ten, id, so, cau) câu bé tự chọn gắn vào công trình (trận hỏi trước, thiếu bù kho câu của chủ);
//   TC_D06E (09/11/2026): doiCau(ten, id, viTri, cau) bé đổi từng câu bằng thư viện câu hỏi, miễn phí;
//     suaCt(ten, id) trừ tài nguyên (không vàng), ct.sua = { tienDo, giay }: nông dân tới sửa như xây (tinhXay, guiLenh, xayXong báo sửa xong).
// BƯỚC: KC_06B2 (kho: câu kho giả cho trận quái); TC_D02B2a; TC_D02B2b (dựng lều + nông dân đầu tiên, kho tài nguyên, lệnh nhớ việc); TC_D02C; TC_D03A; TC_D03B1; TC_D03B2; TC_D06C1; TC_D06C2a; TC_D06C2b
// NGÀY: 26/10/2026; 27/10/2026; 28/10/2026 00:05; 28/10/2026 10:50; 28/10/2026 15:10; 28/10/2026 19:05; 30/10/2026 17:30; 04/11/2026; 04/11/2026 23:xx
// PHỤ THUỘC: dt/dt_luoi.js, dt/dt_lang.js (KC_DT_LANG), dt/dt_ban_do.js (KC_DT_BAN_DO), dt/dt_quai_ban_do.js (KC_DT_QUAI_BAN_DO, TC_D06C1),
//   dt/dt_roi_do.js (KC_DT_ROI_DO, TC_D06C4: chỉ cần khi có opt.roiDo)
// ================================================================
(function (goc) {
  "use strict";
  const PHIEN_BAN = 1;
  const khoaLuu = maVung => "kc_dt_may_chu_gia_" + maVung;
  const tenChuan = t => String(t || "").trim().toLowerCase();
  // KC_06B2: trang game không nạp bộ sinh câu nữa; máy chủ GIẢ (kịch bản thử) cần thì tự nạp bộ sinh + kho giả (cùng thư mục dt/)
  const GOC_JS = typeof document !== "undefined" && document.currentScript ? document.currentScript.src : null;
  let hoaSinh = null;
  function napBoSinh() {
    if (goc.KC_DT_SINH_TOAN && goc.KC_DT_SINH_TA && goc.KC_DT_NGUON_KHO) return Promise.resolve(true);
    if (!GOC_JS || typeof document === "undefined") return Promise.resolve(!!goc.KC_DT_SINH_TOAN);
    if (hoaSinh) return hoaSinh;
    const nap = f => goc[f[1]] ? Promise.resolve() : new Promise(x => { const sc = document.createElement("script"); sc.src = new URL(f[0], GOC_JS).href; sc.onload = sc.onerror = () => x(); document.head.appendChild(sc); });
    return (hoaSinh = Promise.all([["dt_sinh_toan.js", "KC_DT_SINH_TOAN"], ["dt_sinh_tieng_anh.js", "KC_DT_SINH_TA"], ["dt_nguon_kho.js", "KC_DT_NGUON_KHO"]].map(nap)).then(() => !!goc.KC_DT_SINH_TOAN));
  }

  function taoMayChuGia(opt) {
    const TD = opt.thachDau || null; // TC_D12C5b3: móc Thách đấu (RAM, không mọc lại, Lều/tổ đội/cấm miễn phí)
    const tdRng = TD && typeof TD.rng === "function" ? TD.rng : Math.random;
    const tdSuKien = sk => { if (TD && typeof TD.khiSuKien === "function") TD.khiSuKien(sk); };
    const LANG = goc.KC_DT_LANG, BD = goc.KC_DT_BAN_DO, NS = goc.KC_DT_NHA_SINH; // TC_D12C3: lõi nhà sinh lính
    const QUAN = goc.KC_DT_QUAN ? goc.KC_DT_QUAN.tao(goc.KC_DT_QUAN.gom(opt.cauHinh, opt.cauHinhTranDau || {})) : null;
    const vung = opt.vung, CH = opt.cauHinh, CB = CH.banDo;
    const gio = () => (opt.dongHo ? opt.dongHo() : Date.now());
    const boNho = {};
    const kho = opt.kho || { getItem: k => (k in boNho ? boNho[k] : null), setItem: (k, v) => { boNho[k] = String(v); } };

    // Trạng thái chung (bản Supabase: các bảng kc_dt_vung / _nguon / _cong_trinh / _don_vi / _kham_pha)
    function docTrangThai() {
      try {
        const t = JSON.parse(kho.getItem(khoaLuu(vung.ma)) || "null");
        if (t && t.phienBan === PHIEN_BAN) return t;
      } catch (e) { /* dữ liệu hỏng: làm lại từ đầu */ }
      return { phienBan: PHIEN_BAN, be: {}, donVi: [], congTrinh: [], nguon: {}, soId: 0 };
    }
    let tt = docTrangThai();
    const luu = () => { try { kho.setItem(khoaLuu(vung.ma), JSON.stringify(tt)); } catch (e) { /* bộ nhớ đầy / bị chặn */ } };

    // Lõi làng của máy chủ: giữ trữ lượng nguồn chung + lưới đường đi để tính vị trí từ lệnh
    const lang = LANG.taoLang({ banDo: vung, cauHinh: CH, dongHo: gio, khongMocLai: !!(TD && TD.khongMocLai) });
    if (TD && TD.khongMocLai) lang.datMocTheoMayChu(true);
    for (const ma in tt.nguon) {
      const n = lang.nguonTheoMa(Number(ma));
      if (n) { n.con = Math.min(n.con, tt.nguon[ma].con); }
    }
    // Lãnh địa từng bé (TC_D02C): tường + cổng ĐÃ DỰNG XONG
    const lanhDia = BD.taoBoLanhDia(vung.rong, vung.cao);
    const LUOI = goc.KC_DT_LUOI;
    const oCua = (ct, f) => { for (let oy = ct.y; oy < ct.y + ct.sau; oy++) for (let ox = ct.x; ox < ct.x + ct.rong; ox++) if (ox >= 0 && oy >= 0 && ox < vung.rong && oy < vung.cao) f(ox, oy); };
    const datCt = ct => {
      lang.datMong(ct.x, ct.y, ct.rong, ct.sau);
      if (ct.loai === "cong") lang.datCong(ct.x, ct.y, ct.rong, ct.sau, ct.chu, true);
      if (ct.loai === "ruong") oCua(ct, (ox, oy) => LUOI.datChan(lang.luoi, ox, oy, false)); // TC_D03B2: ô ruộng đi được
      if (ct.xongLuc && !ct.hongLuc && BD.LA_RAO[ct.loai]) lanhDia.dat(ct.chu, ct.x, ct.y, ct.rong, ct.sau, true); // TC_D06C7b: rào đã sụp không tính
    };
    for (const ct of tt.congTrinh) datCt(ct);
    // TC_D06C7a: lãnh địa của MỌI bé (cả chỗ bé chưa khám phá) để quái trên máy bé tránh đúng như máy chủ: [{ chu, mat (base64) }]
    const lanhDiaRa = () => lanhDia.dsChu().map(chu => { const m = lanhDia.cua(chu); return m ? { chu, mat: BD.maHoaLanhDia(m) } : null; }).filter(Boolean);

    const nhoDuong = new WeakMap();
    const viTri = dv => dv.lenh ? BD.viTriTuLenh(lang, dv.lenh, gio(), nhoDuong, dv.chu) : { x: dv.x, z: dv.z };
    const khoCua = be => { const k = {}; for (const t in CH.lang.taiNguyen) k[t] = (be.kho && be.kho[t]) || 0; return k; };
    const hangCua = be => (be && be.hangSinh && be.hangSinh.so ? { so: be.hangSinh.so, batDau: be.hangSinh.batDau } : null); // TC_D03B1
    const cuaBe = ten => tt.donVi.filter(d => d.chu === ten);
    const cungPhe = ten => chu => chu === ten; // đồng minh: TC_D17B
    const cungDoi = (a, b) => a === b || !!(TD && typeof TD.cungDoi === "function" && TD.cungDoi(a, b));
    const conSongCt = c => !TD || !c.hongLuc;
    const trongCt = (c, x, y) => x >= c.x && x < c.x + c.rong && y >= c.y && y < c.y + c.sau;
    const laRaoCua = (ten, loai) => (x, y) => tt.congTrinh.some(c => c.chu === ten && (loai ? c.loai === loai : BD.LA_RAO[c.loai]) && trongCt(c, x, y));
    // Tài nguyên còn thiếu cho giá x n (null = đủ)
    const thieuGia = (be, gia, n) => { for (const t in gia || {}) if (((be.kho && be.kho[t]) || 0) < gia[t] * n) return t; return null; };
    const truGia = (be, gia, n) => { be.kho = be.kho || {}; for (const t in gia || {}) be.kho[t] = (be.kho[t] || 0) - gia[t] * n; };
    const loiThieu = t => ({ ok: false, ma: "thieu", lyDo: BD.LY_DO.thieu(CH.lang.taiNguyen[t].ten.toLowerCase()) });

    // ---------------- TC_D03A: tiến độ xây + tính bù khi vắng mặt ----------------
    const VM = CH.lang.vangMat, TOC = CH.lang.tocDo;
    const mauCt = loai => (CH.congTrinh && CH.congTrinh[loai]) || { giayXay: 0 };
    // Giây đi hết lệnh theo đường thẳng (như SQL kc_dt_giay_di; Thủ lĩnh chạy khi xa, như viTriTuLenh)
    function giayDi(l) {
      const L = Math.hypot(l.den[0] + 0.5 - l.tu[0], l.den[1] + 0.5 - l.tu[1]);
      if (l.vaiTro === "thu_linh" && L > TOC.chayKhiXaHon) return (L - TOC.chayKhiXaHon) / TOC.chay + TOC.chayKhiXaHon / TOC.di;
      return L / (l.toc > 0 ? l.toc : TOC.di); // TC_D12C4a: lệnh lính mang tốc độ riêng
    }
    const toiLuc = l => l.batDau + giayDi(l) * 1000;
    // Sức chứa mỗi loại tài nguyên của bé: tổng sucChua công trình đã xong (lõi: lang.sucChua; TC_D03B1: theo cấp + chủng loại)
    function sucChua(ten, t) {
      const cl = tt.be[ten] && tt.be[ten].chungLoai;
      let s = 0;
      for (const c of tt.congTrinh) if (c.chu === ten && c.xongLuc && conSongCt(c)) s += LANG.sucChuaCt(CH, c.loai, c.cap, cl, t);
      return s;
    }
    // TC_D03B1: chỗ ở (Lều 5, Nhà ở 3 mỗi nhà đã xong) + dân số (đơn vị chiếm chỗ ở: nông dân)
    const choO = ten => tt.congTrinh.reduce((s, c) => s + (c.chu === ten && c.xongLuc && conSongCt(c) ? LANG.choOCt(CH, c.loai) : 0), 0);
    const choToiDa = ten => TD && TD.toiDaDanLinh ? Math.min(choO(ten), TD.toiDaDanLinh) : choO(ten);
    const suatDv = loai => (TD && TD.moiQuanMotSuat) ? 1 : LANG.choODv(CH, loai);
    // TC_D12C3: dân số theo chỗ ở từng loại (nông dân 1, kị 2, xe 3: dt_nha_sinh.js choODv); quân riêng để so trần quan.toiDa
    const danSo = ten => tt.donVi.reduce((s, d) => s + (d.chu === ten ? suatDv(d.loai) : 0), 0);
    const laQuan = loai => !!(CH.quan && CH.quan.loai && CH.quan.loai[loai]);
    const choQuan = ten => tt.donVi.reduce((s, d) => s + (d.chu === ten && laQuan(d.loai) ? suatDv(d.loai) : 0), 0);
    const leuXongCua = ten => tt.congTrinh.find(c => c.chu === ten && c.loai === "leu" && c.xongLuc && conSongCt(c)) || null;
    // Ô quanh lều đi được, gần cửa (phía nam) trước (SQL: kc_dt_cho_quanh)
    function choQuanh(ct) {
      const cho = [], cx = ct.x + ct.rong / 2, cz = ct.y + ct.sau + 1;
      for (let oy = ct.y - 1; oy <= ct.y + ct.sau; oy++) for (let ox = ct.x - 1; ox <= ct.x + ct.rong; ox++) {
        if (oy >= ct.y && oy < ct.y + ct.sau && ox >= ct.x && ox < ct.x + ct.rong) continue;
        if (goc.KC_DT_LUOI.diDuoc(lang.luoi, ox, oy)) cho.push({ x: ox + 0.5, z: oy + 0.5, d: Math.hypot(ox + 0.5 - cx, oy + 0.5 - cz) });
      }
      cho.sort((a, b) => a.d - b.d);
      return cho.length ? cho : [{ x: cx, z: cz }];
    }
    // Công trình xong (mô phỏng hoặc báo xong): tường / cổng tính lại lãnh địa; Lều trại sinh nông dân đầu tiên
    function hoanThanh(ct, luc) {
      ct.xongLuc = luc; ct.tienDo = 1;
      if (BD.LA_RAO[ct.loai]) lanhDia.dat(ct.chu, ct.x, ct.y, ct.rong, ct.sau, true);
      if (ct.loai === "ruong") { ct.trongLuc = luc; ct.con = LANG.sanLuongRuong(CH, ct.cap); ct.gatLuc = null; } // TC_D03B2: xong là trồng
      tdSuKien({ kieu: "xay_xong", ben: ct.chu, loai: ct.loai, id: ct.id });
      if (ct.loai !== "leu") return;
      if (tt.be[ct.chu] && tt.be[ct.chu].doiLeu) return; // TC_D06C7c: Lều dựng lại sau khi tự phá không tặng thêm nông dân
      const cho = choQuanh(ct); // mỗi người một ô
      for (let i = 0; i < (mauCt("leu").nongDanDau || 0); i++) {
        const p = cho[i % cho.length];
        tt.donVi.push({ id: ++tt.soId, chu: ct.chu, loai: "nong_dan", x: p.x, z: p.z, lenh: null });
        tdSuKien({ kieu: "sinh_xong", ben: ct.chu, loai: "nong_dan" });
      }
    }
    // TC_D03B1: hàng sinh nông dân ở Lều trại (be.hangSinh = { so, batDau }: batDau = lúc người đầu hàng bắt đầu).
    // Mỗi sinh.giay giây ra một người ở ô quanh lều (theo giờ máy chủ, cả khi bé vắng mặt). Trả số người vừa ra.
    function tinhSinh(ten, bay) {
      const be = tt.be[ten], h = be.hangSinh, leu = leuXongCua(ten);
      if (!h || !h.so || !leu) return 0;
      const ms = mauCt("leu").sinh.giay * 1000, cho = choQuanh(leu);
      let ra = 0;
      while (h.so > 0 && h.batDau + ms <= bay) {
        if (danSo(ten) >= choToiDa(ten)) break; // hết chỗ ở (chỉ khi cài đặt đổi): chờ, có chỗ thì ra ngay
        const p = cho[danSo(ten) % cho.length];
        tt.donVi.push({ id: ++tt.soId, chu: ten, loai: "nong_dan", x: p.x, z: p.z, lenh: null });
        tdSuKien({ kieu: "sinh_xong", ben: ten, loai: "nong_dan" });
        h.so--; h.batDau += ms; ra++;
      }
      if (!h.so) be.hangSinh = null;
      return ra;
    }
    // TC_D12C3: hàng sinh lính ở từng nhà sinh (ct.hangSinh, dt_nha_sinh.js tinhRa; SQL kc_dt_ns_tinh). Lính ra ở ô quanh ⛳ điểm tập
    // hợp (ct.tapHop) hoặc quanh nhà (gần cửa trước); hết chỗ ở / quá trần quân quan.toiDa thì dừng ở 100 %. Trả { loại: số vừa ra }.
    function choQuanhDiem(x, z) { // ô đi được quanh điểm (x, z), gần trước (SQL kc_dt_ns_cho_diem)
      const cx = Math.floor(x), cz = Math.floor(z), cho = [];
      for (let oy = cz - 2; oy <= cz + 2; oy++) for (let ox = cx - 2; ox <= cx + 2; ox++)
        if (goc.KC_DT_LUOI.diDuoc(lang.luoi, ox, oy)) cho.push({ x: ox + 0.5, z: oy + 0.5, d: Math.hypot(ox + 0.5 - x, oy + 0.5 - z) });
      cho.sort((a, b) => a.d - b.d || a.z - b.z || a.x - b.x);
      return cho.length ? cho : [{ x, z }];
    }
    function tinhSinhLinh(ten, bay) {
      const ra = {};
      if (!NS) return ra;
      const toiDa = (CH.quan && CH.quan.toiDa) || Infinity;
      for (const ct of tt.congTrinh) {
        if (ct.chu !== ten || !ct.hangSinh || !ct.xongLuc || ct.hongLuc) continue;
        const cho = ct.tapHop ? choQuanhDiem(ct.tapHop[0], ct.tapHop[1]) : choQuanh(ct);
        const coCho = loai => { const c = suatDv(loai); return danSo(ten) + c <= choToiDa(ten) && choQuan(ten) + c <= toiDa; };
        ct.hangSinh = NS.tinhRa(ct.hangSinh, bay, coCho, (pt) => {
          const p = cho[cuaBe(ten).filter(d => laQuan(d.loai)).length % cho.length];
          tt.donVi.push(Object.assign({ id: ++tt.soId, chu: ten, loai: pt.l, x: p.x, z: p.z, lenh: null }, pt.b ? { bienThe: pt.b } : null));
          tdSuKien({ kieu: "sinh_xong", ben: ten, loai: pt.l });
          ra[pt.l] = (ra[pt.l] || 0) + 1;
        });
      }
      return ra;
    }
    // TC_D06C7e (người dùng 08/11/2026: nông dân tới sửa): công trình đã xong bị đánh, bé bấm Sửa -> ct.sua = { tienDo, giay } (giay = TT.giaySua:
    // giây 1 người sửa xong). Nông dân sửa như xây móng (lệnh xay = id, tốc độ theo số người + hệ số cấp); xong thì máu đầy.
    const dangLam = c => !c.xongLuc || (!!c.sua && !c.hongLuc);
    const tienLam = c => (c.sua ? c.sua.tienDo || 0 : c.tienDo || 0);
    const tocDoLam = (c, n) => LANG.tocDoXay(CH, { giayXay: c.sua ? c.sua.giay : mauCt(c.loai).giayXay, cap: c.cap }, n);
    function suaXong(c) {
      c.sua = null; c.mau = null;
      if (!Number.isInteger(c.soCau) && TT) c.soCau = TT.soCt(CH, c).soCau; // công trình xây trước TC_D06C7d: ghi số câu ra
      for (const d of tt.donVi) if (d.lenh && d.lenh.xay === c.id) d.lenh = Object.assign({}, d.lenh, { xay: null }); // người sửa thôi lệnh sửa
    }
    // Mô phỏng xây của bé từ be.xayBuLuc tới bay (SQL: kc_dt_tinh_xay). Trả các công trình vừa xong.
    function tinhXay(ten, bay) {
      const be = tt.be[ten];
      const tu = be.xayBuLuc != null ? be.xayBuLuc : be.vaoLuc;
      be.xayBuLuc = Math.max(tu, bay);
      const ct = new Map();
      for (const c of tt.congTrinh) if (c.chu === ten && dangLam(c)) ct.set(c.id, c);
      const tho = [];
      for (const d of tt.donVi) if (d.chu === ten && d.lenh && d.lenh.xay != null) {
        const c = ct.get(d.lenh.xay);
        tho.push({ d, dich: c && LANG.duocXay(d.loai, c.loai) ? c.id : null, hang: (d.lenh.hang || []).slice(), toi: toiLuc(d.lenh), doi: false });
      }
      if (!ct.size || !tho.length || bay <= tu) return [];
      const conXay = (t, id) => { const c = ct.get(id); return !!c && dangLam(c) && LANG.duocXay(t.d.loai, c.loai); };
      const sangTiep = (t, luc) => { // đích xong / không xây được: sang móng kế (ngay tại chỗ), hết thì nghỉ
        t.dich = null; t.doi = true;
        while (t.hang.length) { const id = t.hang.shift(); if (conXay(t, id)) { t.dich = id; t.toi = luc; break; } }
      };
      for (const t of tho) if (t.dich == null && (t.d.lenh.xay != null)) sangTiep(t, Math.max(tu, t.toi));
      const xong = [];
      let t0 = tu;
      for (let vong = 0; vong < 2000 && t0 < bay; vong++) {
        const so = new Map(); let toiSau = Infinity;
        for (const t of tho) if (t.dich != null) { if (t.toi <= t0) so.set(t.dich, (so.get(t.dich) || 0) + 1); else toiSau = Math.min(toiSau, t.toi); }
        if (!so.size && toiSau === Infinity) break;
        let buocMs = Math.max(0, Math.min(bay - t0, toiSau === Infinity ? Infinity : toiSau - t0));
        const toc = new Map();
        for (const [id, n] of so) {
          const c = ct.get(id), v = tocDoLam(c, n);
          toc.set(id, v);
          const canMs = Math.max(0, (1 - tienLam(c)) / v * 1000);
          if (canMs < buocMs) buocMs = canMs;
        }
        const t1 = Math.min(bay, t0 + buocMs);
        let coXong = false;
        for (const [id] of so) {
          const c = ct.get(id), v = toc.get(id), canMs = Math.max(0, (1 - tienLam(c)) / v * 1000);
          const xongNgay = canMs <= buocMs + 1e-6 || tienLam(c) + v * buocMs / 1000 >= 1 - 1e-6;
          const p = xongNgay ? 1 : Math.min(1, tienLam(c) + v * buocMs / 1000);
          if (c.sua) { c.sua.tienDo = p; if (xongNgay) { suaXong(c); coXong = true; } continue; } // TC_D06C7e: sửa xong không tính là "xây xong"
          c.tienDo = p;
          if (xongNgay) { hoanThanh(c, Math.round(t1)); xong.push(c); coXong = true; }
        }
        for (const t of tho) if (t.dich != null && !dangLam(ct.get(t.dich))) sangTiep(t, t1);
        if (!coXong && buocMs <= 0) break;
        t0 = t1 > t0 ? t1 : (buocMs > 0 ? Math.min(bay, t0 + Math.max(buocMs, 0.001)) : t0);
      }
      // người đã sang móng khác / thôi xây: chỉ đổi phần xây của lệnh, GIỮ chỗ đứng (lệnh kế của máy bé so tốc độ
      // với chỗ thật; móng kế liền bên nên coi như đã tới)
      for (const t of tho) if (t.doi) {
        const c = t.dich != null ? ct.get(t.dich) : null;
        t.d.lenh = Object.assign({}, t.d.lenh, c ? { xay: c.id, hang: t.hang, viec: null } : { xay: null, hang: [] });
      }
      return xong;
    }
    // Số món một nông dân mang về mỗi mili giây ở nguồn n (đi về chỗ cất + làm đủ một lần vác).
    // TC_D03B1: chỗ cất = công trình đã xong của bé GẦN NHẤT nhận loại tài nguyên đó (Lều trại hoặc kho đúng loại);
    // quãng = từ nguồn tới tâm công trình trừ (nửa cạnh dài + 1) ô (Lều 2 x 2: trừ 2 như TC_D03A)
    function nhipThu(n, ten, cl) {
      const sm = CH.lang.sucMang[cl] || CH.lang.sucMang.nhan;
      let d = Infinity;
      for (const c of tt.congTrinh) if (c.chu === ten && c.xongLuc && conSongCt(c) && LANG.nhanCat(CH, c.loai, n.taiNguyen))
        d = Math.min(d, Math.hypot(n.x - (c.x + c.rong / 2), n.z - (c.y + c.sau / 2)) - (Math.max(c.rong, c.sau) / 2 + 1));
      if (d === Infinity) return 0;
      d = Math.max(0.5, d);
      return sm / (2 * d * VM.heSoDuong / TOC.di + sm * CH.lang.nguon[n.loai].nhipLam) / 1000;
    }
    // ---------------- TC_D03B2: ruộng (công trình có thêm trongLuc, con, gatLuc) ----------------
    const MR = LANG.mauRuong(CH);
    const ruongCua = (ten, id) => tt.congTrinh.find(c => c.id === id && c.chu === ten && c.loai === "ruong" && c.xongLuc) || null;
    const chinLuc = ct => ct.trongLuc + MR.chinGiay * 1000;
    const tamRuong = ct => ({ x: ct.x + ct.rong / 2, z: ct.y + ct.sau / 2, taiNguyen: CH.lang.nguon.ruong.taiNguyen, loai: "ruong" });
    // Bãi gặt hết bỏ quá coSauGiay giây thành cỏ: bỏ ruộng, trả ô (SQL: kc_dt_don_ruong)
    function donRuong(ten, bay) {
      tt.congTrinh = tt.congTrinh.filter(c => {
        if (c.chu !== ten || c.loai !== "ruong" || c.gatLuc == null || LANG.giaiDoanRuong(CH, c, bay) !== "co") return true;
        oCua(c, (ox, oy) => { lang.danh[oy * vung.rong + ox] = 0; LUOI.datChan(lang.luoi, ox, oy, false); });
        return false;
      });
    }
    // Tính bù việc nông dân lúc bé vắng mặt (SQL: kc_dt_tinh_vang)
    function tinhVang(ten, bay, bao) {
      const be = tt.be[ten];
      const tu = Math.max(be.songLuc || be.vaoLuc, be.buLuc || 0);
      be.buLuc = Math.max(tu, bay);
      const leu = leuXongCua(ten);
      if (!leu || bay <= tu) return;
      be.kho = be.kho || {};
      for (const d of cuaBe(ten)) {
        const l = d.lenh;
        if (d.loai !== "nong_dan" || !l || l.viec == null || l.xay != null) continue;
        if (l.viec < 0) { // TC_D03B2: gặt ruộng: chờ lúa chín, gánh về chỗ cất gần nhất; gặt hết thì thành bãi (không tự trồng lại)
          const ct = ruongCua(ten, -l.viec);
          if (!ct || ct.gatLuc != null) continue;
          const nr = tamRuong(ct), tn = nr.taiNguyen, cho = sucChua(ten, tn) - (be.kho[tn] || 0);
          const t = Math.max(tu, toiLuc(l), leu.xongLuc, chinLuc(ct));
          if (t >= bay) continue;
          if (cho <= 0) { bao.day[tn] = true; continue; }
          const v = nhipThu(nr, ten, be.chungLoai), lay = v > 0 ? Math.min(Math.floor(v * (bay - t)), ct.con, cho) : 0;
          if (lay <= 0) continue;
          ct.con -= lay;
          be.kho[tn] = (be.kho[tn] || 0) + lay;
          bao.thu[tn] = (bao.thu[tn] || 0) + lay;
          tdSuKien({ kieu: "khai_thac", ben: ten, taiNguyen: tn, soLuong: lay });
          if (ct.con <= 0) { ct.gatLuc = Math.round(t + lay / v); bao.gat = (bao.gat || 0) + 1; }
          if (lay === cho) bao.day[tn] = true;
          continue;
        }
        let n = lang.nguonTheoMa(l.viec), doi = false, t = Math.max(tu, toiLuc(l), leu.xongLuc);
        while (n && lang.dangSong(n) && t < bay) {
          const tn = n.taiNguyen, cho = sucChua(ten, tn) - (be.kho[tn] || 0);
          if (cho <= 0) { bao.day[tn] = true; break; }
          const v = nhipThu(n, ten, be.chungLoai), lay = v > 0 ? Math.min(Math.floor(v * (bay - t)), n.con, cho) : 0;
          if (lay <= 0) break;
          n.con -= lay;
          tt.nguon[n.ma] = { con: n.con, hetLuc: n.con <= 0 ? bay : null };
          be.kho[tn] = (be.kho[tn] || 0) + lay;
          bao.thu[tn] = (bao.thu[tn] || 0) + lay;
          tdSuKien({ kieu: "khai_thac", ben: ten, taiNguyen: tn, soLuong: lay });
          t += lay / v;
          if (lay === cho) { bao.day[tn] = true; break; } // vừa đầy kho
          if (n.con > 0) break; // hết giờ hoặc kho đầy
          const tiep = lang.nguonSatBen(n);
          if (!tiep) break;
          n = tiep; doi = true;
        }
        if (doi) d.lenh = Object.assign({}, l, { tu: [l.den[0] + 0.5, l.den[1] + 0.5], den: [n.o.x, n.o.y], batDau: Math.round(t), viec: n.ma });
      }
    }
    // TC_D12C5e2: Cố vấn phòng thủ Thung Lũng 4 đời (nâng tại Lều trại bằng tài nguyên + thời gian chờ, chạy cả khi offline)
    const TK_THU_TU = ["do_da", "do_dong", "do_sat", "de_quoc"];
    const coVanCfg = () => (goc.KC_DT_CO_VAN && typeof goc.KC_DT_CO_VAN.chuanCauHinhThungLung === "function"
      ? goc.KC_DT_CO_VAN.chuanCauHinhThungLung(CH)
      : Object.assign({ batMacDinh: true, heSoPhepOffline: 0.5, nangCap: {} }, CH.coVanTl || {}));
    const moThoiKyCv = (moTu, tk) => {
      if (NS && typeof NS.mo === "function") return NS.mo(moTu, tk || "do_da");
      const i = TK_THU_TU.indexOf(moTu || "do_da"), j = TK_THU_TU.indexOf(tk || "do_da");
      return (i < 0 ? 0 : i) <= (j < 0 ? 0 : j);
    };
    const coVanRa = be => {
      const cfg = coVanCfg();
      return {
        cap: Math.max(0, Math.min(4, Math.floor((be && be.coVanCap) || 0))),
        bat: !be || be.coVanBat == null ? cfg.batMacDinh !== false : !!be.coVanBat,
        nang: be && be.coVanNang ? Object.assign({}, be.coVanNang) : null
      };
    };
    function tinhCoVan(ten, bay) {
      const be = tt.be[ten];
      if (!be || !be.coVanNang) return 0;
      const n = be.coVanNang;
      if (bay < (n.batDau || 0) + (n.giay || 0) * 1000) return 0;
      const capMoi = Math.max(be.coVanCap || 0, Math.min(4, Math.floor(n.cap || 0)));
      be.coVanCap = capMoi;
      be.coVanNang = null;
      return capMoi;
    }

    // Tính bù cho một bé trước khi trả lời: xây (luôn) + việc nông dân (khi bé vắng mặt; bé khác hỏi thì
    // tối đa mỗi tinhLaiGiay giây). Ghi lời báo vắng mặt vào be.baoVang (vaoVung trả rồi xoá).
    function tinhBu(ten, bay, laChinh) {
      const be = tt.be[ten];
      const vang = bay - (be.songLuc || be.vaoLuc) > VM.sauGiay * 1000;
      if (!laChinh && vang && bay - (be.buLuc || 0) < VM.tinhLaiGiay * 1000) return;
      const bao = vang ? (be.baoVang = be.baoVang || { tu: be.songLuc || be.vaoLuc, thu: {}, xong: [], day: {} }) : null;
      const xong = tinhXay(ten, bay);
      const sinh = tinhSinh(ten, bay); // TC_D03B1: sau xây (Nhà ở vừa xong thì có chỗ)
      const linh = tinhSinhLinh(ten, bay); // TC_D12C3
      const cvXong = tinhCoVan(ten, bay); // TC_D12C5e2: nâng cấp Cố vấn hoàn thành cả khi offline
      donRuong(ten, bay); // TC_D03B2
      if (!bao) return;
      for (const c of xong) bao.xong.push(c.loai);
      if (sinh) bao.sinh = (bao.sinh || 0) + sinh;
      if (cvXong > 0) bao.coVan = cvXong; // TC_D12C5e2
      for (const l in linh) { bao.linh = bao.linh || {}; bao.linh[l] = (bao.linh[l] || 0) + linh[l]; } // TC_D12C3
      tinhVang(ten, bay, bao);
      donRuong(ten, bay); // ruộng gặt hết lúc vắng mặt mà đã quá hạn bãi
    }
    const songLai = (ten, bay) => { tinhBu(ten, bay, true); tt.be[ten].songLuc = bay; };

    // Sương mù của một bé, tính tại máy chủ: đã khám phá (lưu) + sáng (đơn vị + công trình đã xong của phe)
    function suongCua(ten) {
      const s = BD.taoSuongMu(vung.rong, vung.cao), be = tt.be[ten];
      if (be && be.khamPha) s.nap(be.khamPha);
      // TC_D12C4d1: lính soi theo quan.loai.*.tamNhin (như SQL kc_dt_tam_nhin TC_D12C4a; trước đây bản giả để lính không soi)
      const nguonSoi = [];
      for (const d of tt.donVi) {
        if (!cungDoi(ten, d.chu)) continue;
        const cl = tt.be[d.chu] && tt.be[d.chu].chungLoai, p = viTri(d);
        nguonSoi.push({ x: p.x, z: p.z, r: BD.tamNhinDv ? BD.tamNhinDv(CH, d.loai, cl) : BD.tamNhin(CB, d.loai, cl) });
      }
      for (const ct of tt.congTrinh) if (cungDoi(ten, ct.chu) && ct.xongLuc && conSongCt(ct)) {
        const cl = tt.be[ct.chu] && tt.be[ct.chu].chungLoai;
        nguonSoi.push({ x: ct.x + ct.rong / 2, z: ct.y + ct.sau / 2, r: BD.tamNhinCt(CB, ct.loai, cl) });
      }
      s.soi(nguonSoi);
      s.nguonSoi = nguonSoi; // TC_D06C2i: layQuanh trả cả nhà của bạn ngay ngoài tầm nhìn (banDo.thayNhaThemO)
      return s;
    }
    // Điều kiện ô xây được của bé (mục 4): sương, đơn vị đối thủ, lãnh địa đối thủ; cổng được đè tường của bé
    function theXay(ten, loai) {
      const oDoiThu = new Set();
      for (const d of tt.donVi) if (!cungDoi(ten, d.chu)) { const p = viTri(d); oDoiThu.add(Math.floor(p.z) * vung.rong + Math.floor(p.x)); }
      return { lang, suong: suongCua(ten), coDoiThu: (ox, oy) => oDoiThu.has(oy * vung.rong + ox),
        laLanhDiaDoiThu: (ox, oy) => !!lanhDia.chuO(ox, oy, ten), deLen: loai === "cong" ? laRaoCua(ten, "tuong") : null };
    }

    // ---------------- TC_D06C1: QUÁI CHUNG (SQL kc_dt_quai làm y hệt) ----------------
    // Mỗi quái một bản ghi { id, leu (id Lều trại nếu là quái quanh làng), ma, lv, x, z (chỗ ở), hat, sinhLuc, khoa, chay };
    // đường lang thang mọi máy tự tính (KC_DT_QUAI_BAN_DO.viTri). quaiBu tối đa mỗi buGiay giây: thả khoá quá hạn,
    // bỏ quái của lều đã mất, chỗ ở bị chặn thì quái đi mất, tới hẹn thì sinh lại chỗ mới, sinh thêm cho đủ số.
    const QB = goc.KC_DT_QUAI_BAN_DO, CQ = CH.quaiBanDo;
    const dsLeu = () => tt.congTrinh.filter(c => c.loai === "leu" && conSongCt(c)).map(c => ({ id: c.id, chu: c.chu, x: c.x + c.rong / 2, z: c.y + c.sau / 2, xong: !!c.xongLuc }));
    const laRuong = (x, y) => tt.congTrinh.some(c => c.loai === "ruong" && trongCt(c, x, y));
    // Ô quái đứng / đi được: như lõi trang (dt3d_quai_ban_do.js): không chặn, không ruộng, không lãnh địa, không sát lều
    // TC_D06C7a: ô cổng không đứng được; quaiNhaDuoc = chỗ ở còn dùng được: như trên nhưng KHÔNG xét lãnh địa (người dùng 07/11/2026:
    // quái đã có mà bị rào kín thì vẫn sống bình thường trong vùng rào, chỉ không sinh quái mới trong đó)
    const quaiNhaDuoc = leu => (x, y) => LUOI.diDuoc(lang.luoi, x, y) && !laRuong(x, y) && lang.chuCong(x, y) === null
      && !leu.some(l => Math.hypot(l.x - x - 0.5, l.z - y - 0.5) < CQ.khongGanLeu);
    const quaiDiDuoc = leu => { const nha = quaiNhaDuoc(leu); return (x, y) => nha(x, y) && !lanhDia.chuO(x, y, null); };
    const banGhiQuai = q => ({ id: q.id, ma: q.ma, lv: q.lv, x: q.x, z: q.z, hat: q.hat, sinhLuc: q.sinhLuc, hung: !!q.hung, khoa: q.khoa ? { ...q.khoa } : null, chay: q.chay ? { ...q.chay } : null });
    // Quái còn trên bản đồ hoặc vừa bỏ chạy (máy bé vẽ nốt lúc chạy); quái chờ sinh lại thì không trả
    const dsQuai = bay => (tt.quai || []).filter(q => !q.chay || bay < q.chay.luc + CQ.chayGiay * 1000 + 10000).map(banGhiQuai);
    // TC_D06C2a: ô (x, y) có nằm trong vùng sáng của bé nào không (đơn vị + công trình đã xong của mọi bé, như SQL kc_dt_soi)
    function sangAi() {
      const soi = [];
      for (const d of tt.donVi) { const p = viTri(d), be = tt.be[d.chu]; soi.push({ x: p.x, z: p.z, r: BD.tamNhinDv(CH, d.loai, be && be.chungLoai) }); } // TC_D12C4a: + lính
      for (const ct of tt.congTrinh) if (ct.xongLuc && conSongCt(ct)) { const be = tt.be[ct.chu]; soi.push({ x: ct.x + ct.rong / 2, z: ct.y + ct.sau / 2, r: BD.tamNhinCt(CB, ct.loai, be && be.chungLoai) }); }
      return (x, y) => soi.some(n => (x + 0.5 - n.x) ** 2 + (y + 0.5 - n.z) ** 2 <= n.r * n.r);
    }
    let sangNay = null; // sangAi() của lần quaiBu đang chạy
    function datQuai(q, c, bay) {
      q.ma = QB.chonLoai(CQ, tdRng()); q.lv = c.lv; q.x = c.x + 0.5; q.z = c.y + 0.5;
      q.hung = QB.coHung(CQ, !!(sangNay && sangNay(c.x, c.y)), tdRng()); // TC_D06C2a
      q.hat = Math.floor(tdRng() * 2147483647); q.sinhLuc = bay; q.khoa = null; q.chay = null;
    }
    function quaiBu(bay) {
      if (!QB || !CQ) return;
      if (!tt.quai) { tt.quai = []; tt.soIdQuai = 0; }
      if (tt.quaiBuLuc && bay - tt.quaiBuLuc < CQ.buGiay * 1000) return;
      tt.quaiBuLuc = bay;
      const leu = dsLeu(), dd = quaiDiDuoc(leu);
      sangNay = sangAi();
      for (const q of tt.quai) if (q.khoa && bay - q.khoa.luc > (q.khoa.trang === "danh" ? CQ.khoaDanhGiay : CQ.khoaToiGiay) * 1000) q.khoa = null;
      tt.quai = tt.quai.filter(q => q.leu == null || leu.some(l => l.id === q.leu && l.xong));
      const henLai = q => { q.chay = { x: q.x, z: q.z, huong: 0, luc: bay + (CQ.thuLaiGiay - CQ.hoiSinhGiay) * 1000 }; }; // mất ngay, sinh lại sau thuLaiGiay
      const ddNha = quaiNhaDuoc(leu); // TC_D06C7a: chỗ ở bị rào kín không tính là bị chặn
      for (const q of tt.quai) if (!q.chay && !q.khoa && !ddNha(Math.floor(q.x), Math.floor(q.z))) henLai(q);
      // cấp làng cao nhất vùng = cấp Lều trại đã dựng cao nhất (chưa có Lều nào: 1) -> Lv quái mới tối đa (lvTheoCapLang)
      const capLang = Math.max(1, ...tt.congTrinh.filter(c => c.loai === "leu" && c.xongLuc && conSongCt(c)).map(c => c.cap || 1));
      const sinh = leuId => QB.chonCho({ ch: CQ, W: vung.rong, H: vung.cao, diDuoc: dd, cong: vung.cong, leu, capLang, rng: tdRng,
        nha: tt.quai.filter(q => !q.chay).map(q => ({ x: q.x, z: q.z })), quanh: leuId != null ? leu.find(l => l.id === leuId) : null });
      for (const q of tt.quai) if (q.chay && bay >= q.chay.luc + CQ.hoiSinhGiay * 1000) { const c = sinh(q.leu); if (c) datQuai(q, c, bay); else henLai(q); }
      const them = leuId => { const c = sinh(leuId); if (!c) return false; const q = { id: ++tt.soIdQuai, leu: leuId }; datQuai(q, c, bay); tt.quai.push(q); return true; };
      const soQuaiChung = TD && Number.isInteger(TD.soQuai) ? TD.soQuai : CQ.soQuai;
      const quanhLeuSo = TD && Number.isInteger(TD.quanhLeuSo) ? TD.quanhLeuSo : CQ.quanhLeu.so;
      while (tt.quai.filter(q => q.leu == null).length < soQuaiChung) if (!them(null)) break;
      for (const l of leu) if (l.xong) while (tt.quai.filter(q => q.leu === l.id).length < quanhLeuSo) if (!them(l.id)) break;
    }
    const tlCua = ten => cuaBe(ten).find(d => d.loai === "thu_linh");
    // TC_D06C2b: người đánh quái: nông dân id dv của bé (dv không có = Thủ lĩnh)
    // TC_D12C4b: cả LÍNH của bé (khoá quái cho lính dẫn đầu đội; như SQL kc_dt_la_nguoi_danh)
    const nguoiDanh = (ten, dv) => dv == null ? tlCua(ten) : cuaBe(ten).find(d => d.id === Number(dv) && d.loai !== "thu_linh") || null;
    const laLinhLoai = l => !!(CH.quan && CH.quan.loai && CH.quan.loai[l]);
    const banGhiDo = d => { const vp = (opt.roiDo && opt.roiDo.vatPham[d.ma]) || {}; return { id: d.id, chu: d.chu, camDv: d.camDv == null ? null : d.camDv, ma: d.ma, so: d.so, x: d.x, z: d.z, roiLuc: d.roiLuc, hetLuc: d.hetLuc, ten: vp.ten || d.ma, bieuTuong: vp.bieuTuong || "🎁", nhom: vp.nhom || "tai_nguyen" }; }; // TC_D06C4
    const cungNguoi = (k, ten, dv) => k && k.ten === ten && (k.dv == null ? dv == null : k.dv === Number(dv));

    // ---------------- TC_D06C2g: trụ phòng thủ ----------------
    const TT = goc.KC_DT_TRU_TRAN, LECH_O = 1.5; // Thủ lĩnh (vị trí máy chủ tính) được xa tầm trụ thêm bấy nhiêu ô
    // Câu bé gắn cho trụ: đúng n câu, mỗi câu có nội dung, 2-6 đáp án, đáp án đúng nằm trong số đó (giống SQL kc_dt_cau_sach)
    function chuanCau(ds, n) {
      if (!Array.isArray(ds) || ds.length !== n) return null;
      const chu = (s, max) => (typeof s === "string" ? s.slice(0, max) : "");
      const ra = [];
      for (const c of ds) {
        if (!c || typeof c.noiDung !== "string" || !c.noiDung.trim() || !Array.isArray(c.dapAn) || c.dapAn.length < 2 || c.dapAn.length > 6) return null;
        const dung = (Array.isArray(c.dung) ? c.dung : []).filter(i => Number.isInteger(i) && i >= 0 && i < c.dapAn.length);
        if (!dung.length) return null;
        ra.push({ noiDung: chu(c.noiDung, 300), dapAn: c.dapAn.map(d => chu(String(d), 80)), dung, loiGiai: chu(c.loiGiai, 300),
          mon: chu(c.mon, 20), doKho: chu(c.doKho, 10), hinhChu: chu(c.hinhChu, 20), amThanh: chu(c.amThanh, 120) });
      }
      return ra;
    }
    // Trụ / công trình trong vùng bảo hộ: cách Lều trại của chủ không quá phamViLang ô (TC_D06C7b, người dùng 08/11/2026:
    // bỏ "hoặc nằm trong lãnh địa của chủ")
    const truTrongLang = ct => TT.trongBaoHo(CH, ct, tt.congTrinh.find(c => c.chu === ct.chu && c.loai === "leu"));
    // TC_D06C7b: chủ vắng mặt + công trình trong vùng bảo hộ -> không đánh được
    const baoHo = (ct, bay) => (TD && TD.khongBaoHo) ? false : (truTrongLang(ct) && !(tt.be[ct.chu] && (tt.be[ct.chu].songLuc || 0) >= bay - VM.sauGiay * 1000));
    // ---- TC_D12C4d1: QUÂN ĐÁNH QUÂN (bản giả của SQL kc_dt_tq_*; cùng luật, cùng lõi tất định) ----
    const tq = (() => {
      const DQN = goc.KC_DT_QUAN_DANH_QUAN, QC = CH.quan || {}, DQ = QC.danhQuan || {};
      const chQ = DQN ? DQN.chuanCh(QC) : null;
      const ds = () => (tt.tranQuan = tt.tranQuan || []);
      const song = (chu, bay) => (TD && TD.khongBaoHo) ? true : !!(tt.be[chu] && (tt.be[chu].songLuc || 0) >= bay - VM.sauGiay * 1000);
      const trongLang = (chu, x, z) => (TD && TD.khongBaoHo) ? false : tt.congTrinh.some(l => l.chu === chu && l.loai === "leu"
        && Math.hypot(x - (l.x + l.rong / 2), z - (l.y + l.sau / 2)) <= CH.tru.phamViLang);
      const dang = id => ds().find(t => !t.ket && t.tv.some(e => e.id === id && e.roi == null)) || null;
      const json = t => {
        const r = { id: t.id, benA: t.benA, benB: t.benB, x: t.x, z: t.z, batDau: t.batDau, hat: t.hat, vang: t.vang, tv: t.tv, sk: t.sk, ket: t.ket || null,
          ct: t.ct == null ? null : t.ct, coCau: !!(t.cau && t.cau.length) };
        if (t.coVan && Object.keys(t.coVan).length) r.coVan = t.coVan; // TC_D12C5e2
        return r;
      };
      const loi = (ma, lyDo) => ({ ok: false, ma, lyDo });
      function nguoi(u, ben, bay) {
        const be = tt.be[u.chu] || {}, cl = be.chungLoai || "nhan";
        if (laLinhLoai(u.loai)) {
          if (!QUAN) return null;
          const cs = QUAN.chiSoLinh(u.loai, { bienThe: u.bienThe || undefined, toc: cl, cap: 1, thoiKy: be.thoiKy });
          if (!cs || !(cs.hp > 0)) return null;
          const nhipDanh = cs.nhipDanh > 0 ? cs.nhipDanh : 0; // TC_DV2 đợt 2: cho phép thay_hoi_mau (nhipDanh = 0) làm mục tiêu bị đánh
          return { id: u.id, ben, chu: u.chu, loai: u.loai, hp: Math.min(u.mau == null ? cs.hp : u.mau, cs.hp), toiDa: cs.hp, cong: cs.cong || 0, def: cs.def || 0,
            nhip: nhipDanh > 0 ? Math.floor(nhipDanh * 1000 + 0.5) : 0, xa: cs.tam >= 2.5 || nhipDanh <= 0 ? 1 : 0, vao: bay, roi: null };
        }
        if (u.loai !== "thu_linh" && u.loai !== "nong_dan") return null;
        if (u.loai === "thu_linh" && (be.nghiDen || 0) > bay) return null;
        const tl = u.loai === "thu_linh", T0 = CH.tru;
        const toiDa = tl ? (T0.hpThuLinh[cl] || T0.hpThuLinh.nhan || 100) : (T0.hpNongDan[cl] || T0.hpNongDan.nhan || 60);
        const cong = tl ? (T0.congThuLinh[cl] || T0.congThuLinh.nhan || 20) : (T0.congNongDan[cl] || T0.congNongDan.nhan || 13);
        const n = (DQ.nguoi || {})[u.loai] || {};
        return { id: u.id, ben, chu: u.chu, loai: u.loai, hp: Math.min(u.mau == null ? toiDa : u.mau, toiDa), toiDa, cong, def: 0,
          nhip: Math.floor((n.nhipGiay || 2) * 1000 + 0.5), xa: 0, vao: bay, roi: null };
      }
      // TC_D12C4d2: công trình vào trận (= SQL kc_dt_tq_ct_tv): id âm, máu = số câu × máu mỗi câu, trụ bắn trả
      function ctTv(c, ben, bay) {
        const danhLeu = !!(TD && TD.choDanhLeu && c && c.loai === "leu");
        if (!c || !TT || (!danhLeu && c.loai === "leu") || !c.xongLuc || c.hongLuc || (!danhLeu && !TT.danhDuoc(CH, c.loai))) return null;
        if (danhLeu) {
          const leuCfg = (CH.congTrinh && CH.congTrinh.leu) || {};
          const sc = (TD.soCauLeu != null ? TD.soCauLeu : leuCfg.soCau) || 15;
          const mc = (TD.mauMoiCauLeu != null ? TD.mauMoiCauLeu : 100);
          const toiDa = sc * mc;
          return { id: -c.id, ben, chu: c.chu, loai: "cong_trinh", lct: c.loai, ct: 1,
            hp: Math.min(c.mau == null ? toiDa : c.mau, toiDa), toiDa, mc, cong: 0, def: 3, nhip: 0, xa: 1, vao: bay, roi: null, tl: null };
        }
        const s = TT.soCt(CH, c), tru = TT.laTru(CH, c.loai), DC = QC.danhCt || {};
        return { id: -c.id, ben, chu: c.chu, loai: c.loai === "tuong" || c.loai === "cong" ? "tuong_cong" : "cong_trinh", lct: c.loai, ct: 1,
          hp: Math.min(c.mau == null ? s.mauToiDa : c.mau, s.mauToiDa), toiDa: s.mauToiDa, mc: s.mauMoiCau, cong: tru ? (s.cong || 0) : 0, def: s.thu || 0,
          nhip: tru ? Math.floor((DC.truNhipGiay == null ? 2 : DC.truNhipGiay) * 1000 + 0.5) : 0, xa: 1, vao: bay, roi: null, tl: tru ? s.tiLe : null };
      }
      const dangCt = id => ds().find(t => !t.ket && t.tv.some(e => e.id === -id && e.roi == null)) || null;
      const veLeuTl = u => {
        const beU = tt.be[u.chu] || {};
        const leu = leuXongCua(u.chu);
        const cg = (vung.cong || []).find(k => k.so === beU.cong) || (vung.cong || [])[0] || {};
        u.x = leu ? leu.x + 1 : (cg.x != null ? cg.x : u.x);
        u.z = leu ? leu.y + 3 : (cg.z != null ? cg.z : u.z);
        u.lenh = null;
      };
      function ghiMau(t, hp, bay, chi) {
        for (const e of t.tv) {
          if (chi && !chi.includes(e.id)) continue;
          const m = hp[e.id]; if (m == null) continue;
          const gayRa = e.ben === "b" ? t.benA : t.benB;
          if (e.id < 0) { // TC_D12C4d2: công trình: máu chỉ giảm, hết máu -> đống gạch
            const c = tt.congTrinh.find(x => x.id === -e.id); if (!c || c.hongLuc) continue;
            if (m > 0) { if (c.mau == null || m < c.mau) c.mau = m; } else { c.mau = 0; sup(c, bay); tdSuKien({ kieu: "bi_pha", loai: c.loai, benMat: c.chu, benGayRa: gayRa }); }
            continue;
          }
          const u = tt.donVi.find(d => d.id === e.id); if (!u) continue;
          if (m > 0) { if (u.mau == null || m < u.mau) u.mau = m; continue; }
          if (u.loai === "thu_linh") { u.mau = null; tt.be[u.chu].nghiDen = Math.max(tt.be[u.chu].nghiDen || 0, bay + CH.tru.nghiGiay * 1000); veLeuTl(u); continue; }
          for (const q of tt.quai || []) if (q.khoa && q.khoa.ten === u.chu && q.khoa.dv === u.id) q.khoa = null;
          tt.donVi = tt.donVi.filter(d => d !== u);
          tdSuKien({ kieu: "bi_diet", loai: u.loai, benMat: u.chu, benGayRa: gayRa });
        }
      }
      function ghiChet(t, hp, bay) {
        for (const e of t.tv) {
          const m = hp[e.id]; if (m == null || m > 0) continue;
          const gayRa = e.ben === "b" ? t.benA : t.benB;
          if (e.id < 0) {
            const c = tt.congTrinh.find(x => x.id === -e.id); if (!c || c.hongLuc) continue;
            c.mau = 0; sup(c, bay); tdSuKien({ kieu: "bi_pha", loai: c.loai, benMat: c.chu, benGayRa: gayRa }); continue;
          }
          const u = tt.donVi.find(d => d.id === e.id); if (!u) continue;
          if (u.loai === "thu_linh") { u.mau = null; tt.be[u.chu].nghiDen = Math.max(tt.be[u.chu].nghiDen || 0, bay + CH.tru.nghiGiay * 1000); veLeuTl(u); continue; }
          for (const q of tt.quai || []) if (q.khoa && q.khoa.ten === u.chu && q.khoa.dv === u.id) q.khoa = null;
          tt.donVi = tt.donVi.filter(d => d !== u);
          tdSuKien({ kieu: "bi_diet", loai: u.loai, benMat: u.chu, benGayRa: gayRa });
        }
      }
      // TC_D12C5e2: cắm trực tiếp KC_DT_CO_VAN (dt_co_van.js) để điều quân phòng thủ khi bé offline
      function hoSoCoVanBen(chuB, tx, tz, bay) {
        if (TD || !goc.KC_DT_CO_VAN || typeof goc.KC_DT_CO_VAN.hoSoPhepThungLung !== "function") return null;
        const beB = tt.be[chuB];
        if (!beB) return null;
        const cv = coVanRa(beB);
        if (!cv.bat || cv.cap < 1) return null;
        const chTd = opt.cauHinhTranDau || {};
        const bk = ((chTd.coVan || {}).banKinhHienDien) || ((CH.quan && CH.quan.hoTro && CH.quan.hoTro.banKinhHienDien) || 8);
        const tl = tlCua(chuB), pTl = tl && viTri(tl);
        const coMat = !!(pTl && (beB.nghiDen || 0) <= bay && Math.hypot(pTl.x - tx, pTl.z - tz) <= bk);
        return goc.KC_DT_CO_VAN.hoSoPhepThungLung(cv.cap, CH, chTd, coMat);
      }
      function capNhatCoMatCoVan(t, bay) {
        if (TD || !t || !t.coVan || !t.coVan.b) return;
        const beB = tt.be[t.benB];
        if (!beB) return;
        const chTd = opt.cauHinhTranDau || {};
        const bk = ((chTd.coVan || {}).banKinhHienDien) || ((CH.quan && CH.quan.hoTro && CH.quan.hoTro.banKinhHienDien) || 8);
        const tl = tlCua(t.benB), pTl = tl && viTri(tl);
        t.coVan.b.coMat = !!(pTl && (beB.nghiDen || 0) <= bay && Math.hypot(pTl.x - t.x, pTl.z - t.z) <= bk);
      }
      function dieuQuanCoVanTl(chuB, bay, boQuaChuKy) {
        if (TD || !DQN || !goc.KC_DT_CO_VAN || typeof goc.KC_DT_CO_VAN.quyetDinhDieuQuan !== "function") return;
        const beB = tt.be[chuB];
        if (!beB || song(chuB, bay)) return;
        const cv = coVanRa(beB);
        if (!cv.bat || cv.cap < 1) return;
        const tranMo = ds().filter(t => !t.ket && t.benB === chuB && t.coVan && t.coVan.b);
        if (!tranMo.length) return;
        const chTd = opt.cauHinhTranDau || {};
        const cfgCv = goc.KC_DT_CO_VAN.chuanCauHinh(chTd);
        const capCfg = cfgCv.cap[String(cv.cap)] || cfgCv.cap["1"];
        const chuKyMs = Math.max(200, Math.round((capCfg.chuKyDieuQuanGiay || 3) * 1000));
        if (!boQuaChuKy && tranMo.every(t => bay - (t.cvDieuLuc || 0) < chuKyMs)) return;
        for (const t of tranMo) t.cvDieuLuc = bay;

        // Máu hiện tại của từng thành viên đang giao chiến (để C3+ rút máu thấp & C2+ kết liễu)
        const hpSong = new Map();
        const trongTran = new Map();
        const dichTrongTran = new Set();
        for (const t of tranMo) {
          const r = DQN.tinh(t, chQ, bay);
          for (const e of t.tv) {
            if (e.roi != null) continue;
            if (e.id > 0) {
              const hp = r.hp[e.id] != null ? r.hp[e.id] : e.hp;
              hpSong.set(e.id, hp);
              if (e.chu === chuB) trongTran.set(e.id, t);
              else if (hp > 0) dichTrongTran.add(e.id);
            }
          }
        }
        const sB = suongCua(chuB);
        const donViTa = [];
        for (const u of cuaBe(chuB)) {
          if (!(laLinhLoai(u.loai) || u.loai === "thu_linh")) continue;
          if (u.loai === "thu_linh" && (beB.nghiDen || 0) > bay) continue;
          const p = viTri(u);
          let hpToiDa = 100;
          if (laLinhLoai(u.loai) && QUAN) {
            hpToiDa = QUAN.chiSoLinh(u.loai, { bienThe: u.bienThe || undefined, toc: beB.chungLoai, cap: 1, thoiKy: beB.thoiKy }).hp;
          } else if (u.loai === "thu_linh") {
            const T0 = CH.tru || {};
            hpToiDa = (T0.hpThuLinh && (T0.hpThuLinh[beB.chungLoai] || T0.hpThuLinh.nhan)) || 100;
          }
          const hp = hpSong.has(u.id) ? hpSong.get(u.id) : (u.mau == null ? hpToiDa : Math.min(hpToiDa, u.mau));
          if (hp <= 0) continue;
          const dangDanh = trongTran.has(u.id);
          const dangDi = u.lenh && toiLuc(u.lenh) > bay && u.lenh.kieu !== "gac";
          donViTa.push({ id: u.id, loai: u.loai, x: p.x, z: p.z, hp, hpToiDa, dangDanh, ranh: !dangDanh && !dangDi, mucTieuId: null });
        }
        const dichThay = [];
        for (const u of tt.donVi) {
          if (u.chu === chuB || !(laLinhLoai(u.loai) || u.loai === "thu_linh" || u.loai === "nong_dan")) continue;
          const p = viTri(u);
          const thay = dichTrongTran.has(u.id) || sB.muc(Math.floor(p.x), Math.floor(p.z)) === BD.SANG;
          if (!thay) continue;
          const beU = tt.be[u.chu] || {};
          let hpToiDa = 60;
          if (laLinhLoai(u.loai) && QUAN) {
            hpToiDa = QUAN.chiSoLinh(u.loai, { bienThe: u.bienThe || undefined, toc: beU.chungLoai, cap: 1, thoiKy: beU.thoiKy }).hp;
          } else {
            const T0 = CH.tru || {};
            const bang = u.loai === "thu_linh" ? T0.hpThuLinh : T0.hpNongDan;
            hpToiDa = (bang && (bang[beU.chungLoai] || bang.nhan)) || (u.loai === "thu_linh" ? 100 : 60);
          }
          const hp = hpSong.has(u.id) ? hpSong.get(u.id) : (u.mau == null ? hpToiDa : Math.min(hpToiDa, u.mau));
          if (hp <= 0) continue;
          dichThay.push({ id: u.id, loai: u.loai, x: p.x, z: p.z, hp, hpToiDa, laCongTrinh: false, dangTanCong: dichTrongTran.has(u.id) });
        }
        if (!donViTa.length || !dichThay.length) return;

        const diemBaoVe = [];
        let diemRut = null;
        const leu = leuXongCua(chuB);
        if (leu) {
          diemRut = { x: leu.x + leu.rong / 2, z: leu.y + leu.sau + 0.5 };
          diemBaoVe.push({ id: -leu.id, loai: "nha_chinh", x: leu.x + leu.rong / 2, z: leu.y + leu.sau / 2, biDanh: !!dangCt(leu.id) });
        }
        for (const c of tt.congTrinh) {
          if (c.chu !== chuB || !c.xongLuc || c.hongLuc) continue;
          if (c.loai === "tram_xa") {
            diemRut = { x: c.x + c.rong / 2, z: c.y + c.sau + 0.5 };
            diemBaoVe.push({ id: -c.id, loai: "tram_xa", x: c.x + c.rong / 2, z: c.y + c.sau / 2, biDanh: !!dangCt(c.id) });
          } else if (TT && TT.laTru(CH, c.loai)) {
            diemBaoVe.push({ id: -c.id, loai: "tru", x: c.x + c.rong / 2, z: c.y + c.sau / 2, biDanh: !!dangCt(c.id) });
          } else if (dangCt(c.id)) {
            diemBaoVe.push({ id: -c.id, loai: "khac", x: c.x + c.rong / 2, z: c.y + c.sau / 2, biDanh: true });
          }
        }
        const khacBang = (CH.quan && CH.quan.khac) || null;
        const lenh = goc.KC_DT_CO_VAN.quyetDinhDieuQuan({ donViTa, dichThay, diemBaoVe, diemRut, heSoKhac: khacBang }, cv.cap, chTd.coVan || null);
        const keo = DQ.keoO == null ? 4 : DQ.keoO;
        const tocCua = u => {
          if (u.loai === "thu_linh") return TOC.di;
          if (laLinhLoai(u.loai) && QUAN) return QUAN.chiSoLinh(u.loai, { bienThe: u.bienThe || undefined, toc: beB.chungLoai, cap: 1, thoiKy: beB.thoiKy }).tocDo;
          return TOC.di;
        };
        const diChuyen = (u, dx, dz) => {
          const ox = Math.max(0, Math.min(vung.rong - 1, Math.floor(dx)));
          const oy = Math.max(0, Math.min(vung.cao - 1, Math.floor(dz)));
          if (lanhDia.chuO(ox, oy, chuB)) return false;
          const pu = viTri(u);
          u.x = pu.x; u.z = pu.z;
          u.lenh = { tu: [pu.x, pu.z], den: [ox, oy], batDau: bay, vaiTro: u.loai, toc: tocCua(u), kieu: "di", bia: null, viec: null, khamPha: false, xay: null, hang: [] };
          return true;
        };
        for (const l of lenh) {
          if (l.kieu === "rut") {
            for (const uid of l.ids || []) {
              const u = tt.donVi.find(d => d.id === uid && d.chu === chuB);
              if (!u) continue;
              const tCu = trongTran.get(uid);
              if (tCu && !tCu.ket) {
                const hpR = DQN.tinh(tCu, chQ, bay).hp;
                ghiMau(tCu, hpR, bay, [uid]);
                tCu.tv = tCu.tv.map(e => (e.id === uid ? Object.assign({}, e, { roi: bay }) : e));
                trongTran.delete(uid);
              }
              diChuyen(u, l.x, l.z);
            }
          } else if (l.kieu === "ho_tro_thu_linh") {
            for (const uid of l.ids || []) {
              const u = tt.donVi.find(d => d.id === uid && d.chu === chuB);
              if (!u || trongTran.has(uid)) continue;
              diChuyen(u, l.x, l.z);
            }
          } else if (l.kieu === "danh") {
            const tMuc = tranMo.find(t => t.tv.some(e => e.id === l.mucTieuId && e.roi == null)) || tranMo[0];
            const dichU = tt.donVi.find(d => d.id === l.mucTieuId);
            const dichP = dichU ? viTri(dichU) : { x: tMuc.x, z: tMuc.z };
            for (const uid of l.ids || []) {
              const u = tt.donVi.find(d => d.id === uid && d.chu === chuB);
              if (!u || trongTran.has(uid)) continue;
              const pu = viTri(u);
              if (Math.hypot(pu.x - tMuc.x, pu.z - tMuc.z) <= keo + 1.5) {
                if (them(tMuc, [uid], "b", bay) > 0) {
                  u.x = pu.x; u.z = pu.z; u.lenh = null;
                  trongTran.set(uid, tMuc);
                }
              } else {
                diChuyen(u, dichP.x, dichP.z);
              }
            }
          }
        }
        for (const t of tranMo) capNhatCoMatCoVan(t, bay);
      }
      function chot(t, bay) {
        if (!t || t.ket) return t;
        const r = DQN.tinh(t, chQ, bay);
        t.thuLuc = bay;
        if (!r.ket) {
          ghiChet(t, r.hp, bay);
          if (!TD && t.coVan && t.coVan.b && !song(t.benB, bay)) dieuQuanCoVanTl(t.benB, bay, false); // TC_D12C5e2
          return t;
        } // TC_D12C4f: người/công trình về 0 máu giữa trận cũng chốt chết/sập ngay
        ghiMau(t, r.hp, bay); t.ket = r.ket; t.ketLuc = bay;
        return t;
      }
      function chotTatCa(bay) {
        if (DQN) for (const t of ds()) if (!t.ket) chot(t, bay);
      }
      function coDuongTd(px, pz, tx, tz, tamDanh, chu) {
        if (!TD || !BD || typeof BD.timDuongDanh !== "function") return true;
        return !!BD.timDuongDanh(lang, { x: px, z: pz }, { x: tx, z: tz }, tamDanh || 2.1, {
          chu, choPhep: (ox, oy) => !lanhDia.chuO(ox, oy, chu), buocToiDa: 1200
        });
      }
      function apSatTranTd(t, bay) {
        if (!TD) return;
        const tvSong = (t.tv || []).filter(e => e.roi == null && e.hp > 0);
        const nguonViTri = new Map();
        for (const e of tvSong) {
          if (e.ct) {
            const c = tt.congTrinh.find(k => k.id === -e.id);
            if (c) nguonViTri.set(e.id, { ct: c, x: c.x + c.rong / 2, z: c.y + c.sau / 2 });
          } else {
            const u = tt.donVi.find(k => k.id === e.id);
            if (u) nguonViTri.set(e.id, Object.assign({ u }, viTri(u)));
          }
        }
        for (const e of tvSong) {
          if (e.ct || !(e.nhip > 0)) continue; // TC_DV2 đợt 2: đơn vị không có đòn đánh (thay_hoi_mau) không tự lao áp sát
          const cur = nguonViTri.get(e.id);
          if (!cur || !cur.u) continue;
          const u = cur.u;
          let muc = null, minKc = Infinity;
          for (const o of tvSong) {
            if (o.ben === e.ben) continue;
            const op = nguonViTri.get(o.id);
            if (!op) continue;
            const d = op.ct
              ? Math.hypot(Math.max(op.ct.x - cur.x, 0, cur.x - (op.ct.x + op.ct.rong)), Math.max(op.ct.y - cur.z, 0, cur.z - (op.ct.y + op.ct.sau)))
              : Math.hypot(op.x - cur.x, op.z - cur.z);
            if (d < minKc) { minKc = d; muc = op; }
          }
          const nguongDung = e.xa ? 4.2 : 1.9;
          if (!muc || minKc <= nguongDung) {
            if (u.lenh) { u.x = cur.x; u.z = cur.z; u.lenh = null; }
            continue;
          }
          const tamTim = e.xa ? 3.8 : 1.75;
          const kq = BD && typeof BD.timDuongDanh === "function"
            ? BD.timDuongDanh(lang, { x: cur.x, z: cur.z }, muc.ct ? { ct: muc.ct } : { x: muc.x, z: muc.z }, tamTim, {
              chu: u.chu, choPhep: (ox, oy) => !lanhDia.chuO(ox, oy, u.chu), buocToiDa: 1200
            })
            : null;
          if (kq && !kq.taiCho && kq.dich) {
            const beU = tt.be[u.chu] || {};
            const toc = u.loai === "thu_linh" ? TOC.di : laLinhLoai(u.loai) && QUAN
              ? QUAN.chiSoLinh(u.loai, { bienThe: u.bienThe || undefined, toc: beU.chungLoai, cap: 1, thoiKy: beU.thoiKy }).tocDo
              : TOC.di;
            u.x = cur.x; u.z = cur.z;
            u.lenh = { tu: [cur.x, cur.z], den: [kq.dich.x, kq.dich.y], batDau: bay, vaiTro: u.loai, toc, kieu: "di", bia: null, viec: null, khamPha: false, xay: null, hang: [] };
          } else {
            u.x = cur.x; u.z = cur.z; u.lenh = null;
          }
        }
      }
      function them(t, ids, ben, bay) {
        let so = 0;
        for (const id of ids) {
          const u = tt.donVi.find(d => d.id === id); if (!u || dang(u.id)) continue;
          const n = nguoi(u, ben, bay); if (!n || n.hp <= 0) continue;
          if (TD && u.lenh) { const q = viTri(u); u.x = q.x; u.z = q.z; u.lenh = null; }
          t.tv = t.tv.filter(e => e.id !== u.id).concat([n]); so++;
        }
        return so;
      }
      const tamNhin = (u, be) => {
        const cl = (be || {}).chungLoai || "nhan";
        if (u.loai === "thu_linh") {
          if (BD && typeof BD.tamNhinDv === "function") return BD.tamNhinDv(CH, "thu_linh", cl);
          return ((CH.banDo && CH.banDo.tamNhin && CH.banDo.tamNhin.thu_linh) || 6) + (cl === "tien" ? 1 : 0);
        }
        if (laLinhLoai(u.loai) && QUAN) return QUAN.chiSoLinh(u.loai, { bienThe: u.bienThe || undefined, toc: cl, cap: 1, thoiKy: (be || {}).thoiKy }).tamNhin;
        return (CH.quan.loai[u.loai] || {}).tamNhin || (CH.banDo && CH.banDo.tamNhin && CH.banDo.tamNhin.thu_linh) || 6;
      };
      return {
        chotTatCa,
        danh(ten, dsId, dich) {
          const bay = gio(), be = tt.be[ten];
          if (!be) return loi("chua_vao", "Con chưa vào thung lũng.");
          if (!DQN || !Array.isArray(dsId) || !dsId.length || dsId.length > 60) return loi("lenh", "Lệnh không đúng.");
          be.songLuc = Math.max(be.songLuc || 0, bay);
          chotTatCa(bay); // TC_D12C4f: chốt trận xong trước khi tìm mục tiêu / trận mở
          const d = tt.donVi.find(x => x.id === dich);
          if (!d || cungDoi(ten, d.chu) || !(laLinhLoai(d.loai) || d.loai === "thu_linh" || d.loai === "nong_dan")) return loi("khong_danh", "Không đánh được người này.");
          const p = viTri(d), bSong = song(d.chu, bay);
          if (!bSong && trongLang(d.chu, p.x, p.z)) return loi("bao_ho", "Làng đang có vòng sáng bảo hộ.");
          const mine = [];
          for (const id of dsId) {
            const u = cuaBe(ten).find(x => x.id === id);
            const laTl = u && u.loai === "thu_linh";
            if (!u || !(laLinhLoai(u.loai) || laTl) || dang(u.id)) continue;
            if (laTl) {
              if ((be.nghiDen || 0) > bay) continue;
            } else {
              if (!QUAN) continue;
              const cs = QUAN.chiSoLinh(u.loai, { bienThe: u.bienThe || undefined, toc: be.chungLoai, cap: 1, thoiKy: be.thoiKy });
              if (!(cs.nhipDanh > 0)) continue;
            }
            const pu = viTri(u);
            if (Math.hypot(pu.x - p.x, pu.z - p.z) > tamNhin(u, be) + (DQ.cachO == null ? 2 : DQ.cachO)) continue;
            mine.push(u.id);
          }
          if (!mine.length) return loi("xa_qua", "Lính chưa tới gần.");
          let t = dang(d.id);
          if (t) {
            const ben = cungDoi(d.chu, t.benA) ? "b" : "a";
            if (!cungDoi(ben === "a" ? t.benA : t.benB, ten)) return loi("dang_tran", "Đang giao chiến với bạn khác.");
            them(t, mine, ben, bay);
          } else {
            const n = nguoi(d, "b", bay);
            if (!n || n.hp <= 0) return loi("khong_danh", "Không đánh được người này.");
            const hsCv = !TD && !bSong ? hoSoCoVanBen(d.chu, p.x, p.z, bay) : null; // TC_D12C5e2
            tt.soIdTq = (tt.soIdTq || 0) + 1;
            t = { id: tt.soIdTq, benA: ten, benB: d.chu, x: p.x, z: p.z, batDau: bay, hat: 1 + Math.floor(tdRng() * 2147483646), vang: { a: false, b: !bSong }, tv: [n], sk: [] };
            if (hsCv) { t.coVan = { b: hsCv }; t.cvDieuLuc = bay; }
            ds().push(t);
            them(t, mine, "a", bay);
            const keo = DQ.keoO == null ? 4 : DQ.keoO;
            them(t, tt.donVi.filter(w => w.id !== d.id && cungDoi(d.chu, w.chu) && (laLinhLoai(w.loai) || w.loai === "thu_linh")).filter(w => {
              const q = viTri(w);
              if (Math.hypot(q.x - p.x, q.z - p.z) > keo) return false;
              if (!TD) return true;
              const nw = nguoi(w, "b", bay);
              return !!(nw && (nw.xa || coDuongTd(q.x, q.z, p.x, p.z, 2.2, w.chu)));
            }).map(w => w.id).sort((a, b) => a - b), "b", bay);
            if (!bSong || TD) for (const e of t.tv) if (TD || e.ben === "b") { const u = tt.donVi.find(x => x.id === e.id); if (u && u.lenh) { const q = viTri(u); u.x = q.x; u.z = q.z; u.lenh = null; } }
            if (hsCv) dieuQuanCoVanTl(d.chu, bay, true); // TC_D12C5e2
          }
          apSatTranTd(t, bay);
          luu();
          return { ok: true, tran: json(t), gio: bay };
        },
        vao(ten, id, dsId) {
          const bay = gio(), be = tt.be[ten];
          if (!be) return loi("chua_vao", "Con chưa vào thung lũng.");
          const t = chot(ds().find(x => x.id === id), bay);
          if (!t || t.ket) return loi("het_tran", "Trận đã kết thúc.");
          const ben = cungDoi(t.benA, ten) ? "a" : cungDoi(t.benB, ten) ? "b" : null;
          if (!ben) return loi("dang_tran", "Đang giao chiến với bạn khác.");
          const xa = (DQ.cachO == null ? 2 : DQ.cachO) + (DQ.keoO == null ? 4 : DQ.keoO);
          const mine = (dsId || []).map(i => cuaBe(ten).find(u => u.id === i))
            .filter(u => u && (u.loai === "thu_linh" || (laLinhLoai(u.loai) && (((CH.quan.loai[u.loai] || {}).nhipDanh) > 0))))
            .filter(u => { const q = viTri(u); return Math.hypot(q.x - t.x, q.z - t.z) <= tamNhin(u, be) + xa; }).map(u => u.id);
          const so = them(t, mine, ben, bay);
          if (so > 0) apSatTranTd(t, bay);
          luu();
          return { ok: true, so, tran: json(t), gio: bay };
        },
        rut(ten, id, dsId) {
          const bay = gio();
          if (!tt.be[ten]) return loi("chua_vao", "Con chưa vào thung lũng.");
          const t = chot(ds().find(x => x.id === id), bay);
          if (!t || t.ket) return loi("het_tran", "Trận đã kết thúc.");
          const ids = t.tv.filter(e => e.chu === ten && e.roi == null && (dsId || []).includes(e.id)).map(e => e.id);
          if (ids.length) {
            ghiMau(t, DQN.tinh(t, chQ, bay).hp, bay, ids);
            t.tv = t.tv.map(e => (ids.includes(e.id) ? Object.assign({}, e, { roi: bay }) : e));
            const hetBen = !t.tv.some(e => e.chu === ten && e.roi == null);
            chot(t, bay + (hetBen ? (chQ.nhipMs || 100) : 0)); // TC_D12C4f: rút xong chốt trận ngay nếu một bên hết người
            luu();
          }
          return { ok: true, tran: json(t), gio: bay };
        },
        phep(ten, id, maLuot, hu) {
          const bay = gio();
          if (!tt.be[ten]) return loi("chua_vao", "Con chưa vào thung lũng.");
          const t = chot(ds().find(x => x.id === id), bay);
          if (!t || t.ket) return loi("het_tran", "Trận đã kết thúc.");
          const ben = cungDoi(t.benA, ten) ? "a" : cungDoi(t.benB, ten) ? "b" : null;
          if (!ben) return loi("dang_tran", "Đang giao chiến với bạn khác.");
          if (ben === "a" && t.ct != null && t.cau && t.cau.length) return loi("cau", "Câu này không dùng được nữa."); // TC_D12C4d2: bên tấn công trả lời câu phòng thủ
          const hopLeTd = !!(TD && typeof TD.kiemMaLuot === "function" && TD.kiemMaLuot(maLuot));
          if (!maLuot || (!hopLeTd && (!khoGia || khoGia.daCham(maLuot) !== true)) || ds().some(k => k.sk.some(e => e.ml === maLuot))) return loi("cau", "Câu này không dùng được nữa.");
          const K = ["tang_cong", "tang_thu", "hoi_mau", "sat_thuong"], M = DQ.phepToiDa || {};
          if (!hu || K.indexOf(hu.kieu) < 0) return loi("lenh", "Lệnh không đúng.");
          const so = (v, d) => (typeof v === "number" && isFinite(v) ? v : d);
          const e = { t: bay, ben, kieu: hu.kieu, ml: maLuot,
            heSo: hu.kieu === "tang_cong" ? Math.min(Math.max(so(hu.heSo, 1), 1), so(M.heSoCong, 2)) : hu.kieu === "tang_thu" ? Math.min(Math.max(so(hu.heSo, 1), so(M.heSoThu, 0.3)), 1) : 1,
            giay: Math.min(Math.max(so(hu.giay, 0), 0), so(M.giay, 20)), tiLe: Math.min(Math.max(so(hu.tiLe, 0), 0), so(M.tiLe, 0.5)) };
          if (hu.nguoi === "thu_linh" || hu.nguoi === "hu_anh") e.nguoi = hu.nguoi;
          if (typeof hu.heSoNguoi === "number" && isFinite(hu.heSoNguoi)) e.heSoNguoi = hu.heSoNguoi;
          t.sk = t.sk.concat([e]); luu();
          return { ok: true, phep: e, tran: json(t), gio: bay };
        },
        // TC_D12C4d2 (= SQL kc_dt_tq_danh_ct): lính đánh công trình ct của bé khác
        danhCt(ten, dsId, ctId) {
          const bay = gio(), be = tt.be[ten];
          if (!be) return loi("chua_vao", "Con chưa vào thung lũng.");
          if (!DQN || !Array.isArray(dsId) || !dsId.length || dsId.length > 60) return loi("lenh", "Lệnh không đúng.");
          be.songLuc = Math.max(be.songLuc || 0, bay);
          chotTatCa(bay); // TC_D12C4f: chốt trận xong trước khi tìm mục tiêu / trận mở
          const c = tt.congTrinh.find(x => x.id === ctId);
          if (!c || cungDoi(ten, c.chu)) return loi("khong_danh", "Không đánh được công trình này.");
          const n = ctTv(c, "b", bay);
          if (!n || n.hp <= 0) return loi("khong_danh", "Không đánh được công trình này.");
          if (baoHo(c, bay)) return loi("bao_ho", "Làng đang có vòng sáng bảo hộ.");
          if ((tt.truTran || []).some(t => t.truId === c.id && !t.ket)) return loi("dang_tran", "Đang giao chiến với bạn khác.");
          const DC = QC.danhCt || {}, mine = [];
          for (const id of dsId) {
            const u = cuaBe(ten).find(x => x.id === id);
            const laTl = u && u.loai === "thu_linh";
            if (!u || !((laLinhLoai(u.loai)) || (TD && laTl)) || dang(u.id)) continue;
            if (laTl) {
              if ((be.nghiDen || 0) > bay) continue;
            } else {
              if (!QUAN) continue;
              const cs = QUAN.chiSoLinh(u.loai, { bienThe: u.bienThe || undefined, toc: be.chungLoai, cap: 1, thoiKy: be.thoiKy });
              if (!(cs.nhipDanh > 0)) continue;
            }
            const pu = viTri(u);
            if (TT.kcMep(c, pu.x, pu.z) > tamNhin(u, be) + (DC.cachO == null ? 2 : DC.cachO)) continue;
            mine.push(u.id);
          }
          if (!mine.length) return loi("xa_qua", "Lính chưa tới gần.");
          let t = dangCt(c.id);
          if (t) {
            if (!cungDoi(t.benA, ten)) return loi("dang_tran", "Đang giao chiến với bạn khác.");
            them(t, mine, "a", bay);
          } else {
            const cx = c.x + c.rong / 2, cz = c.y + c.sau / 2, bSong = song(c.chu, bay);
            const s = (TD && TD.choDanhLeu && c.loai === "leu") ? { soCau: 0, mauToiDa: n.toiDa, mauMoiCau: n.mc } : TT.soCt(CH, c);
            const kho = (tt.be[c.chu] && tt.be[c.chu].cauKho) || [];
            const cau = s.soCau > 0 && !(TD && TD.choDanhLeu) ? TT.cauDu(c.cau, kho, s.soCau) : [];
            const hsCv = !TD && !bSong ? hoSoCoVanBen(c.chu, cx, cz, bay) : null; // TC_D12C5e2
            tt.soIdTq = (tt.soIdTq || 0) + 1;
            t = { id: tt.soIdTq, benA: ten, benB: c.chu, x: cx, z: cz, batDau: bay, hat: 1 + Math.floor(tdRng() * 2147483646), vang: { a: false, b: !bSong },
              tv: [n], sk: [], ct: c.id, cau: cau && cau.length ? cau : null, cauSo: 0, cauMo: null };
            if (hsCv) { t.coVan = { b: hsCv }; t.cvDieuLuc = bay; }
            ds().push(t);
            them(t, mine, "a", bay);
            const keo = DQ.keoO == null ? 4 : DQ.keoO;
            them(t, tt.donVi.filter(w => cungDoi(c.chu, w.chu) && (laLinhLoai(w.loai) || w.loai === "thu_linh")).filter(w => {
              const q = viTri(w);
              if (Math.hypot(q.x - cx, q.z - cz) > keo) return false;
              if (!TD) return true;
              const nw = nguoi(w, "b", bay);
              return !!(nw && (nw.xa || !BD || typeof BD.timDuongDanh !== "function" || BD.timDuongDanh(lang, { x: q.x, z: q.z }, { ct: c }, 2.2, { chu: w.chu, choPhep: (ox, oy) => !lanhDia.chuO(ox, oy, w.chu), buocToiDa: 1200 })));
            }).map(w => w.id).sort((a, b) => a - b), "b", bay);
            if (Number(DC.keoTru == null ? 1 : DC.keoTru) !== 0) for (const w of tt.congTrinh.filter(x => cungDoi(c.chu, x.chu) && x.id !== c.id && conSongCt(x) && TT.laTru(CH, x.loai)).sort((a, b) => a.id - b.id)) {
              const st = TT.soTru(CH, w.loai, w.cap);
              if (Math.hypot(w.x + w.rong / 2 - cx, w.y + w.sau / 2 - cz) > (st.tam || 0) || dangCt(w.id) || (tt.truTran || []).some(k => k.truId === w.id && !k.ket)) continue;
              const tw = ctTv(w, "b", bay); if (tw && tw.hp > 0) t.tv = t.tv.concat([tw]);
            }
            if (!bSong || TD) for (const e of t.tv) if (e.ben === "b" && e.id > 0) { const u = tt.donVi.find(x => x.id === e.id); if (u && u.lenh) { const q = viTri(u); u.x = q.x; u.z = q.z; u.lenh = null; } }
            if (hsCv) dieuQuanCoVanTl(c.chu, bay, true); // TC_D12C5e2
          }
          apSatTranTd(t, bay);
          luu();
          return { ok: true, tran: json(t), gio: bay };
        },
        // TC_D12C4d2 (= SQL kc_dt_tq_cau): câu phòng thủ kế tiếp cho bé tấn công (không đáp án)
        cau(ten, id) {
          const bay = gio();
          if (!tt.be[ten]) return loi("chua_vao", "Con chưa vào thung lũng.");
          const t = chot(ds().find(x => x.id === id), bay);
          if (!t || t.ket) return loi("het_tran", "Trận đã kết thúc.");
          if (t.ct == null || t.benA !== ten) return loi("dang_tran", "Đang giao chiến với bạn khác.");
          if (!t.cau || !t.cau.length) return loi("chua_cau", "Công trình chưa có câu hỏi.");
          const han = ((QC.hoTro || {}).hanGiay || 15), tre = CH.tru.treGiay || 4;
          if (t.cauMo == null || bay - t.cauMo > (han + tre) * 1000) { if (t.cauMo != null) t.cauSo++; t.cauMo = bay; luu(); }
          const q = t.cau[t.cauSo % t.cau.length] || {};
          return { ok: true, gio: bay, cau: { so: t.cauSo, moLuc: t.cauMo, han, noiDung: q.noiDung, dapAn: q.dapAn, mon: q.mon, doKho: q.doKho, hinhChu: q.hinhChu, amThanh: q.amThanh, id: q.id } };
        },
        // TC_D12C4d2 (= SQL kc_dt_tq_tl): chấm câu phòng thủ; đúng -> phép vào bên tấn công
        tl(ten, id, soCau, chon, hu) {
          const bay = gio();
          if (!tt.be[ten]) return loi("chua_vao", "Con chưa vào thung lũng.");
          const t = chot(ds().find(x => x.id === id), bay);
          if (!t || t.ket) return loi("het_tran", "Trận đã kết thúc.");
          if (t.ct == null || t.benA !== ten) return loi("dang_tran", "Đang giao chiến với bạn khác.");
          if (t.cauMo == null || soCau !== t.cauSo || !t.cau) return loi("cau", "Câu này không dùng được nữa.");
          const han = ((QC.hoTro || {}).hanGiay || 15), tre = CH.tru.treGiay || 4;
          const q = t.cau[t.cauSo % t.cau.length] || {}, dung = Array.isArray(q.dung) ? q.dung : [];
          const c = bay - t.cauMo > (han + tre) * 1000 ? null : (Number.isInteger(chon) ? chon : null);
          const ok = c != null && dung.indexOf(c) >= 0;
          t.cauSo++; t.cauMo = null;
          // đúng -> Thủ lĩnh (có mặt: cách chỗ đánh ≤ banKinhHienDien, không nghỉ) / hư ảnh đánh THẲNG công trình (= SQL kc_dt_tq_tl)
          let e = null;
          if (ok) {
            const c = tt.congTrinh.find(x => x.id === t.ct), DC = QC.danhCt || {}, be = tt.be[ten] || {};
            const tl = tlCua(ten), p = tl && viTri(tl), R = ((QC.hoTro || {}).banKinhHienDien || 8);
            const coMat = !!(p && Math.hypot(p.x - t.x, p.z - t.z) <= R && (be.nghiDen || 0) <= bay);
            const st = c && TT ? Math.max(1, Math.floor(TT.beDanhCt(CH, TT.soCt(CH, c), be.chungLoai || "nhan", false) * (coMat ? (DC.phepThuLinh == null ? 1 : DC.phepThuLinh) : (DC.phepHuAnh == null ? 0.8 : DC.phepHuAnh)) + 0.5)) : 1;
            e = { t: bay, ben: "a", kieu: "dap_ct", st, coMat, ct: t.cauSo };
            t.sk = t.sk.concat([e]);
          }
          luu();
          return { ok: true, dung: ok, dapAnDung: dung[0], loiGiai: q.loiGiai || "", phep: e, tran: json(t), gio: bay };
        },
        xem(ten) {
          const bay = gio();
          if (!tt.be[ten]) return loi("chua_vao", "Con chưa vào thung lũng.");
          chotTatCa(bay); // TC_D12C4f: chốt ngay các trận mở (bỏ trễ 3 giây để lính offline về 0 máu biến mất tức thì)
          tt.tranQuan = ds().filter(t => !t.ket || t.ketLuc >= bay - 600000);
          luu();
          return { ok: true, gio: bay, ds: ds().filter(t => !t.ket || t.ketLuc >= bay - 15000).map(json) };
        }
      };
    })();
    // TC_D06C7b: công trình sụp: hàng rào / cổng thôi tính lãnh địa ngay (ô vẫn là đống gạch tới khi máy chủ dọn)
    function sup(ct, bay) {
      ct.hongLuc = bay; ct.sua = null; // TC_D06C7e: đang sửa mà sụp thì thôi sửa
      if (TD && ct.loai === "leu" && tt.be[ct.chu]) { tt.be[ct.chu].doiLeu = true; tt.be[ct.chu].hangSinh = null; }
      if (BD.LA_RAO[ct.loai] && ct.xongLuc) lanhDia.dat(ct.chu, ct.x, ct.y, ct.rong, ct.sau, false);
    }
    // Trận bỏ dở quá boGiay giây (bé đóng trang): coi như rút lui; đống gạch quá hongGiay giây thì dọn
    function boTranCu(bay) {
      for (const t of tt.truTran || []) if (!t.ket && bay - t.moLuc > CH.tru.boGiay * 1000) { t.ket = "rut"; t.ben = null; t.ketLuc = bay; }
      tt.truTran = (tt.truTran || []).filter(t => !t.ketLuc || bay - t.ketLuc < CH.tru.mienGiay * 1000 * 2);
      const con = tt.congTrinh.filter(c => !(c.hongLuc && bay - c.hongLuc > CH.tru.hongGiay * 1000));
      for (const c of tt.congTrinh) if (!con.includes(c)) lang.boO(c.x, c.y, c.rong, c.sau);
      tt.congTrinh = con;
    }
    // Máu sau mỗi lượt ghi ngay (bé đóng trang giữa trận vẫn mất máu); kết thúc: trụ thua thành đống gạch, Thủ lĩnh thua về Lều
    function ghiMauTran(tr, ct, bay) {
      if (tr.dv != null) return ghiMauDan(tr, ct, bay); // TC_D06C2h: nông dân đánh trụ
      const tl = tlCua(tr.ten);
      if (tl) tl.mau = tr.mauBe;
      if (ct) ct.mau = tr.mauTru;
      if (!tr.ket) return;
      tr.ketLuc = bay;
      if (tr.ket === "be" && ct) sup(ct, bay);
      if (tr.ket === "tru") { tt.be[tr.ten].nghiDen = bay + CH.tru.nghiGiay * 1000; if (tl) tl.mau = null; } // nghỉ xong đủ máu
    }
    // TC_D06C2h: trận trụ của NÔNG DÂN (tr.dv): máu ghi vào nông dân; thua = nông dân bỏ chạy (mất hẳn, thả quái nó giữ)
    function boDan(ten, nd) {
      tt.donVi = tt.donVi.filter(d => d !== nd);
      for (const q of tt.quai || []) if (q.khoa && q.khoa.ten === ten && q.khoa.dv === nd.id) q.khoa = null;
    }
    function ghiMauDan(tr, ct, bay) {
      const nd = cuaBe(tr.ten).find(d => d.id === tr.dv);
      if (nd) nd.mau = tr.mauBe;
      if (ct) ct.mau = tr.mauTru;
      if (!tr.ket) return;
      tr.ketLuc = bay;
      if (tr.ket === "be" && ct) sup(ct, bay);
      if (tr.ket === "tru" && nd) boDan(tr.ten, nd);
    }
    // TC_D06C2h: các phát trụ bắn gần nhất (máy chủ trụ vẽ lại mũi tên): { luc, dv, trung }, giữ tru.giuBanGiay giây
    function ghiBan(ct, b, bay) {
      ct.banLuc = bay;
      ct.ban = (ct.ban || []).filter(x => bay - x.luc < CH.tru.giuBanGiay * 1000).concat([b]).slice(-8);
    }
    // Câu của lượt bé đang mở: trận công trình thường giữ câu trong trận (tr.cau, TC_D06C7b); trận trụ dùng câu của trụ
    const cauTran = (t, ct) => { const ds = t.cau || (ct && ct.cau); return ds ? ds[t.so / 2 - 1] || null : null; };
    const tranRa = t => ({ id: t.id, truId: t.truId, dv: t.dv == null ? null : t.dv, chu: t.chu, loai: t.loai, cap: t.cap, soCau: t.soCau, tiLe: t.tiLe, cong: t.cong, beDanh: t.beDanh,
      mauBe: t.mauBe, mauBeToiDa: t.mauBeToiDa, mauTru: t.mauTru, mauTruToiDa: t.mauTruToiDa, so: t.so, ket: t.ket });
    // KC_06B3: như kc_dt_tru_luot_json (SQL kc06b3): số trận (beDanh, cong, soCau, mau) + lượt trụ có truDung; câu lượt bé kèm
    // id + muoi + k (12 ký tự đầu sha256 "muoi:id:vị trí đúng") + lời giải -> trang trận chấm ngay, máy chủ chấm lại khi truTra
    async function luotRa(t) {
      const so = { beDanh: t.beDanh, cong: t.cong, soCau: t.soCau, mau: { be: t.mauBe, tru: t.mauTru } };
      if (t.ben === "tru") return Object.assign(so, { so: t.so, ben: "tru", giayTru: t.giayTru, moLuc: t.moLuc, truDung: !!t.truDung });
      const c = cauTran(t, tt.congTrinh.find(k => k.id === t.truId));
      const cau = c ? { noiDung: c.noiDung, dapAn: c.dapAn, mon: c.mon, doKho: c.doKho, hinhChu: c.hinhChu, amThanh: c.amThanh } : null; // không có đáp án
      const subtle = goc.crypto && goc.crypto.subtle;
      if (cau && subtle && Array.isArray(c.dung) && c.dung.length) {
        cau.id = Number.isInteger(c.id) ? c.id : 900000 + t.so; cau.muoi = Math.random().toString(36).slice(2) + t.moLuc.toString(36);
        const b = await subtle.digest("SHA-256", new TextEncoder().encode(cau.muoi + ":" + cau.id + ":" + c.dung[0]));
        cau.k = Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, "0")).join("").slice(0, 12);
        cau.loiGiai = c.loiGiai || "";
      }
      return Object.assign(so, { so: t.so, ben: "be", han: CH.tru.giayBe, moLuc: t.moLuc, cau });
    }
    // TC_D06C7d: công trình mới xây (đánh được, trừ Lều) có sẵn muaCau.coSan câu (ct.soCau); bé mua thêm bằng vàng (muaCau)
    const soCauMoi = loai => (TT && TT.danhDuoc(CH, loai) ? { soCau: TT.coSan(CH) } : null);
    // TC_D06C7d: công trình đang trong trận (chưa xong) thì chưa mua câu / sửa được (trận giữ máu riêng, cuối trận ghi đè)
    const dangBiDanh = id => (tt.truTran || []).some(t => t.truId === id && !t.ket);
    // Công trình trả cho bé: câu của trụ chỉ chủ trụ thấy (bé khác chỉ biết trụ đã có câu)
    function ctRa(ct, ten) {
      const r = Object.assign({}, ct);
      if (ct.chu !== ten) delete r.cau;
      if (TT && TT.laTru(CH, ct.loai)) r.coCau = Array.isArray(ct.cau) && ct.cau.length > 0;
      return r;
    }

    const api = {
      gio: () => gio(),
      __tt: () => tt, // TC_D12C3: móc kiểm thử node (kiem_thu/nha_sinh_node.js): trạng thái máy chủ giả

      async vaoVung(ten, chungLoai) {
        ten = tenChuan(ten);
        if (!ten) return { ok: false, lyDo: "Chưa có tên đăng nhập." };
        let be = tt.be[ten], lanDau = false;
        if (!be) {
          const daDung = new Set(Object.values(tt.be).map(b => b.cong));
          if (daDung.size >= Math.min(CB.soBeToiDa, vung.cong.length)) return { ok: false, lyDo: "Thung lũng đã đủ bạn rồi." }; // bản sao: TC_D02B3
          const cong = vung.cong.find(c => !daDung.has(c.so));
          const s = BD.taoSuongMu(vung.rong, vung.cao);
          s.khamPha(cong.x, cong.z, CB.banKinhCong);
          be = tt.be[ten] = { cong: cong.so, vaoLuc: gio(), khamPha: s.xuat(), chungLoai: chungLoai || "nhan", kho: {} };
          tt.donVi.push({ id: ++tt.soId, chu: ten, loai: "thu_linh", x: cong.x, z: cong.z, lenh: null });
          lanDau = true;
        } else if (chungLoai && be.chungLoai !== chungLoai) be.chungLoai = chungLoai;
        // TC_D03A: tính bù lúc vắng mặt rồi mới trả trạng thái; lời báo trả một lần
        const bay = gio();
        songLai(ten, bay);
        quaiBu(bay); // TC_D06C1
        if (tq && tq.chotTatCa) tq.chotTatCa(bay); // TC_D12C4f: chốt trận quân/công trình trước khi trả vào vùng
        const b = be.baoVang;
        delete be.baoVang;
        luu();
        const vang = b ? { giay: Math.round((bay - b.tu) / 1000), thu: b.thu, xong: b.xong, day: Object.keys(b.day), sinh: b.sinh || 0, gat: b.gat || 0, linh: b.linh || {}, coVan: b.coVan || 0 } : null; // TC_D12C3: linh; TC_D12C5e2: coVan
        const cong = vung.cong.find(c => c.so === be.cong);
        return { ok: true, maVung: vung.ma, banSao: 1, cong: { so: cong.so, x: cong.x, z: cong.z }, lanDau, khamPha: be.khamPha,
          donVi: cuaBe(ten).map(d => ({ id: d.id, loai: d.loai, x: d.x, z: d.z, lenh: d.lenh, mau: d.mau == null ? null : d.mau, bienThe: d.bienThe || null })), kho: khoCua(be), vang, gio: bay, hang: hangCua(be),
          coVan: coVanRa(be), // TC_D12C5e2
          quai: dsQuai(bay), nghiDen: be.nghiDen || 0, lanhDia: lanhDiaRa(), soCauKho: (be.cauKho || []).length }; // TC_D06C7b
      },

      async layQuanh(ten) {
        ten = tenChuan(ten);
        if (!tt.be[ten]) return { ok: false, lyDo: "Con chưa vào thung lũng." };
        const bay = gio(); // TC_D03A: bé này còn đang chơi; tính bù xây mọi bé + việc của bé vắng mặt
        tt.be[ten].songLuc = bay;
        for (const k in tt.be) tinhBu(k, bay, false);
        quaiBu(bay); // TC_D06C1
        if (tq && tq.chotTatCa) tq.chotTatCa(bay); // TC_D12C4f: chốt trận quân/công trình trước khi lọc đơn vị & lưu
        luu();
        const s = suongCua(ten);
        const thay = BD.locDonViThayDuoc(tt.donVi, TD ? chu => cungDoi(ten, chu) : cungPhe(ten), s, viTri);
        const nguon = Object.keys(tt.nguon).map(ma => ({ ma: Number(ma), con: tt.nguon[ma].con }));
        if (TT) boTranCu(bay); // TC_D06C2g: dọn đống gạch quá hạn, trận bỏ dở
        const them = CB.thayNhaThemO || 0, gan = (x, y) => s.nguonSoi.some(n => (x + 0.5 - n.x) ** 2 + (y + 0.5 - n.z) ** 2 <= (n.r + them) ** 2);
        const congTrinh = tt.congTrinh.filter(ct => cungDoi(ten, ct.chu) || s.muc(ct.x, ct.y) !== BD.DEN || gan(ct.x, ct.y)).map(ct => ctRa(ct, ten));
        return { ok: true, gio: gio(), nguon, congTrinh, donVi: thay.map(d => ({ id: d.id, chu: d.chu, loai: d.loai, x: d.x, z: d.z, lenh: d.lenh, mau: d.mau == null ? null : d.mau, bienThe: d.bienThe || null })),
          hang: hangCua(tt.be[ten]), coVan: coVanRa(tt.be[ten]), quai: dsQuai(bay), nghiDen: tt.be[ten].nghiDen || 0, lanhDia: lanhDiaRa() };
      },

      // TC_D06C1: bé chạm quái (Thủ lĩnh bắt đầu tiến tới): giữ quái đứng ở (x, z) cho mọi bé thấy; mỗi bé giữ một con.
      // -> { ok, quai } | { ok: false, ma: dang_nghi (nghiDen) | quai_mat | dang_danh (chu) }
      // TC_D06C2a: lao = true: quái hung dữ tự lao vào Thủ lĩnh (khoá trang "lao"; chỗ đứng được xa chỗ ở tới hung.duoiToiDa + giuLechO)
      async quaiGiu(ten, id, x, z, lao, dv) {
        ten = tenChuan(ten);
        const be = tt.be[ten];
        if (!be) return { ok: false, lyDo: "Con chưa vào thung lũng." };
        const bay = gio();
        quaiBu(bay);
        dv = dv == null ? null : Number(dv); // TC_D06C2b
        if (dv != null && !nguoiDanh(ten, dv)) return { ok: false, ma: "khong_phai_nguoi", lyDo: "Đây không phải người của con." };
        if (dv == null && (be.nghiDen || 0) > bay) return { ok: false, ma: "dang_nghi", nghiDen: be.nghiDen, lyDo: "Thủ lĩnh đang nghỉ ở Lều." };
        const q = (tt.quai || []).find(k => k.id === id);
        if (!q || q.chay) return { ok: false, ma: "quai_mat", lyDo: "Quái đã chạy mất rồi." };
        if (q.khoa && q.khoa.ten !== ten) return { ok: false, ma: "dang_danh", chu: q.khoa.ten, lyDo: "Quái này đang giao chiến với bạn khác." };
        if (q.khoa && !cungNguoi(q.khoa, ten, dv)) return { ok: false, ma: "dang_danh", chu: q.khoa.ten, lyDo: "Quái này đang giao chiến với người khác." }; // TC_D06C2b
        for (const k of tt.quai) if (k !== q && cungNguoi(k.khoa, ten, dv)) k.khoa = null; // mỗi người giữ một con
        let px = Number(x), pz = Number(z);
        const laoDuoc = !!(lao && q.hung && CQ.hung && !q.khoa); // TC_D06C2a
        const xa = laoDuoc ? CQ.hung.duoiToiDa + CQ.giuLechO : CQ.banKinhLangThang + CQ.giuLechO;
        if (!Number.isFinite(px) || !Number.isFinite(pz) || Math.hypot(px - q.x, pz - q.z) > xa) { px = q.x; pz = q.z; }
        if (!q.khoa) q.khoa = Object.assign({ ten, x: px, z: pz, trang: laoDuoc ? "lao" : "toi", luc: bay }, dv != null ? { dv } : null);
        luu();
        return { ok: true, quai: banGhiQuai(q), gio: bay };
      },
      // TC_D06C1: Thủ lĩnh đã tới sát quái đang giữ -> vào trận (bé khác thấy hoạt ảnh đánh nhau). -> { ok, quai } | { ok: false, ma: khong_giu | xa_qua }
      async quaiDanh(ten, id, dv) {
        ten = tenChuan(ten);
        if (!tt.be[ten]) return { ok: false, lyDo: "Con chưa vào thung lũng." };
        dv = dv == null ? null : Number(dv); // TC_D06C2b
        const bay = gio(), q = (tt.quai || []).find(k => k.id === id);
        if (!q || q.chay || !cungNguoi(q.khoa, ten, dv)) return { ok: false, ma: "khong_giu", lyDo: "Quái đã đi chỗ khác." };
        const tl = nguoiDanh(ten, dv), p = tl && viTri(tl);
        const themTam = tl && laLinhLoai(tl.loai) ? Number(CH.quan.loai[tl.loai].tam) || 0 : 0; // TC_D12C4b: cung bắn từ xa
        if (!p || Math.hypot(p.x - q.khoa.x, p.z - q.khoa.z) > CQ.danhCachO + themTam) return { ok: false, ma: "xa_qua", lyDo: "Thủ lĩnh chưa tới chỗ quái." };
        q.khoa.trang = "danh"; q.khoa.luc = bay;
        luu();
        return { ok: true, quai: banGhiQuai(q), gio: bay };
      },
      // TC_D06C1: kết quả trận / thôi đánh. ket: "be" | "hoa" (quái bỏ chạy) | "quai" (thua: Thủ lĩnh nghỉ nghiGiay giây,
      // tối đa nghiToiDaGiay) | "rut" | "tha" (thả quái). -> { ok, nghiDen, quai }
      async quaiKet(ten, id, ket, nghiGiay, giuKetNoi, dan) {
        ten = tenChuan(ten);
        const be = tt.be[ten];
        if (!be) return { ok: false, lyDo: "Con chưa vào thung lũng." };
        const dv = dan && dan.dv != null ? Number(dan.dv) : null, nd = dv != null ? nguoiDanh(ten, dv) : null; // TC_D06C2b
        const bay = gio(), q = (tt.quai || []).find(k => k.id === id);
        const giu = q && !q.chay && cungNguoi(q.khoa, ten, dv);
        if (nd && Number.isFinite(Number(dan.mau))) { // máu nông dân chỉ giảm (không tự hồi)
          const m = Math.max(0, Math.round(Number(dan.mau)));
          nd.mau = nd.mau == null ? m : Math.min(nd.mau, m);
        }
        const tlMau = dv == null && dan && dan.mau != null && Number.isFinite(Number(dan.mau)) ? tlCua(ten) : null; // TC_D06C2g: máu Thủ lĩnh giữ nguyên
        if (tlMau) { const m = Math.max(0, Math.round(Number(dan.mau))); tlMau.mau = tlMau.mau == null ? m : Math.min(tlMau.mau, m); }
        if (dv == null && ket === "quai") { const tl = tlCua(ten); if (tl) tl.mau = null; } // thua: về Lều nghỉ, nghỉ xong đủ máu
        if (nd && ket === "quai") { tt.donVi = tt.donVi.filter(d => d !== nd); if (giu) q.khoa = null; luu(); return { ok: true, mat: true, nghiDen: be.nghiDen || 0, quai: q ? banGhiQuai(q) : null, gio: bay }; }
        if (ket === "be" || ket === "hoa") {
          if (giu) {
            const tl = dv != null ? nd : tlCua(ten), p = tl ? viTri(tl) : { x: q.khoa.x, z: q.khoa.z };
            q.chay = { x: q.khoa.x, z: q.khoa.z, huong: Math.atan2(q.khoa.x - p.x, q.khoa.z - p.z), luc: bay }; q.khoa = null;
          }
        } else {
          if (giu) q.khoa = null;
          if (ket === "quai" && dv == null) be.nghiDen = bay + Math.min(Math.max(Number(nghiGiay) || 0, 0), CQ.nghiToiDaGiay) * 1000;
        }
        luu();
        return { ok: true, nghiDen: be.nghiDen || 0, quai: q ? banGhiQuai(q) : null, gio: bay };
      },

      // TC_D06C4: bé (Thủ lĩnh / nông dân dan.dv) THẮNG quái đang giữ: quái bỏ chạy như quaiKet "be" + đồ rơi NẰM TRÊN ĐẤT ở giữa ô
      // quái đứng (các món tỏa quanh, cách 0,3 ô), mất sau giayMat giây (chỉ khi chính người đó đang giữ quái: gọi lại không rơi nữa).
      // -> quaiKet + { roi: [{ id, ma, ten, bieuTuong, nhom, so, x, z, roiLuc, hetLuc }] }
      // TC_D12C4b: máu nhiều lính sau trận đánh quái (như SQL kc_dt_mau_quan): chỉ lính của bé; máu chỉ giảm; 0 = hết máu: xoá lính,
      // quái lính đó giữ chuyển sang giu (lính dẫn đầu mới còn sống) hoặc thả. -> { ok, mat: [id] }
      async mauQuan(ten, ds, giu) {
        ten = tenChuan(ten);
        if (!tt.be[ten]) return { ok: false, lyDo: "Con chưa vào thung lũng." };
        if (!Array.isArray(ds) || !ds.length || ds.length > 60) return { ok: false, ma: "lenh", lyDo: "Lệnh không đúng." };
        const hetId = new Set(ds.filter(d => Number(d.mau) <= 0).map(d => Number(d.dv)));
        const g = cuaBe(ten).find(d => d.id === Number(giu) && laLinhLoai(d.loai) && !hetId.has(d.id)) || null;
        const mat = [];
        for (const m of ds) {
          const dv = cuaBe(ten).find(d => d.id === Number(m.dv) && laLinhLoai(d.loai));
          if (!dv || !Number.isFinite(Number(m.mau))) continue;
          const v = Math.max(0, Math.floor(Number(m.mau)));
          if (v > 0) { dv.mau = dv.mau == null ? v : Math.min(dv.mau, v); continue; }
          for (const q of tt.quai || []) if (q.khoa && q.khoa.ten === ten && q.khoa.dv === dv.id) {
            if (g && !(tt.quai || []).some(k => k.khoa && k.khoa.ten === ten && k.khoa.dv === g.id)) q.khoa.dv = g.id; else q.khoa = null;
          }
          tt.donVi = tt.donVi.filter(d => d !== dv); mat.push(dv.id);
        }
        luu();
        return { ok: true, mat, gio: gio() };
      },
      // TC_D12C4d3: lính dẫn đầu rời trận còn sống -> chuyển khoá quái sang lính khác của bé (cùng luật SQL kc_dt_quai_chuyen_khoa)
      async quaiChuyenKhoa(ten, id, tu, sang, mau) {
        ten = tenChuan(ten);
        if (!tt.be[ten]) return { ok: false, lyDo: "Con chưa vào thung lũng." };
        const bay = gio(), pTu = Number(tu), pSang = Number(sang);
        if (id == null || !Number.isFinite(pTu) || !Number.isFinite(pSang) || pTu === pSang) return { ok: false, ma: "lenh", lyDo: "Lệnh không đúng." };
        const q = (tt.quai || []).find(k => k.id === id);
        if (!q || q.chay) return { ok: false, ma: "quai_mat", lyDo: "Quái đã chạy mất rồi." };
        if (!cungNguoi(q.khoa, ten, pTu)) return { ok: false, ma: "khong_giu", lyDo: "Quái đã đi chỗ khác." };
        const g = cuaBe(ten).find(d => d.id === pSang && laLinhLoai(d.loai));
        if (!g) return { ok: false, ma: "khong_phai_nguoi", lyDo: "Đây không phải lính của con." };
        if ((tt.quai || []).some(k => k !== q && k.khoa && k.khoa.ten === ten && k.khoa.dv === g.id)) {
          return { ok: false, ma: "dang_giu_khac", lyDo: "Lính này đang giữ quái khác." };
        }
        if (mau != null && Number.isFinite(Number(mau))) {
          const dvTu = cuaBe(ten).find(d => d.id === pTu && laLinhLoai(d.loai));
          if (dvTu) {
            const m = Math.max(1, Math.floor(Number(mau)));
            dvTu.mau = dvTu.mau == null ? m : Math.min(dvTu.mau, m);
          }
        }
        q.khoa.dv = g.id;
        q.khoa.luc = bay;
        luu();
        return { ok: true, quai: banGhiQuai(q), gio: bay };
      },
      // TC_D12C4d1: QUÂN ĐÁNH QUÂN (như SQL supabase_tc_d12c4d1_quan_danh_quan.sql; lõi tất định dt_quan_danh_quan.js)
      async tqDanh(ten, ds, dich) { return tq.danh(tenChuan(ten), ds, dich); },
      async tqVao(ten, tran, ds) { return tq.vao(tenChuan(ten), tran, ds); },
      async tqRut(ten, tran, ds) { return tq.rut(tenChuan(ten), tran, ds); },
      async tqPhep(ten, tran, maLuot, hu) { return tq.phep(tenChuan(ten), tran, maLuot, hu); },
      async tqXem(ten) { return tq.xem(tenChuan(ten)); },
      async tqDanhCt(ten, ds, ct) { return tq.danhCt(tenChuan(ten), ds, ct); },
      async tqCau(ten, tran) { return tq.cau(tenChuan(ten), tran); },
      async tqTl(ten, tran, so, chon, hu) { return tq.tl(tenChuan(ten), tran, so, chon, hu); },
      async quaiThang(ten, id, dan) {
        const t = tenChuan(ten), be = tt.be[t];
        const dv = dan && dan.dv != null ? Number(dan.dv) : null, q = (tt.quai || []).find(k => k.id === id);
        const giu = !!(be && q && !q.chay && cungNguoi(q.khoa, t, dv));
        const kx = giu ? q.khoa.x : 0, kz = giu ? q.khoa.z : 0;
        const kq = await api.quaiKet(ten, id, "be", null, false, dan);
        if (!kq.ok || !giu || !opt.roiDo || !goc.KC_DT_ROI_DO) return Object.assign(kq, { roi: [] });
        const B = opt.roiDo, bay = gio(), ds = goc.KC_DT_ROI_DO.gieo(B, q.ma, q.lv), cx = Math.floor(kx) + 0.5, cz = Math.floor(kz) + 0.5;
        tt.doRoi = (tt.doRoi || []).filter(d => d.camDv != null || d.hetLuc > bay);
        const roi = ds.map((d, i) => {
          const vp = B.vatPham[d.ma], g = 2 * Math.PI * i / ds.length, xa = ds.length > 1 ? 0.3 : 0;
          const m = { id: ++tt.soId, chu: t, ma: d.ma, so: d.so, x: cx + xa * Math.cos(g), z: cz + xa * Math.sin(g), roiLuc: bay, hetLuc: bay + (vp.giayMat || 300) * 1000 };
          tt.doRoi.push(m);
          return banGhiDo(m);
        });
        luu();
        return Object.assign(kq, { roi });
      },
      // TC_D06C4 + TC_D06C5 (người dùng chọn "Nông dân mang đồ về kho"): nông dân dv của bé tới sát món đồ id (cách không quá
      // lang.tamVoi + quaiBanDo.giuLechO ô) -> đồ CẦM TRÊN TAY (camDv), chưa vào kho. -> { ok, id, ma, so, camDv }
      // | { ok: false, ma: do_mat | khong_cua_ban | khong_phai_nguoi | xa_qua }
      async nhatDo(ten, id, dv) {
        const t = tenChuan(ten), be = tt.be[t], bay = gio();
        if (!be) return { ok: false, lyDo: "Con chưa vào thung lũng." };
        tt.doRoi = (tt.doRoi || []).filter(d => d.camDv != null || d.hetLuc > bay);
        const d = tt.doRoi.find(k => k.id === id);
        if (!d || d.camDv != null) return { ok: false, ma: "do_mat", lyDo: "Đồ đã mất rồi." };
        if (d.chu !== t) return { ok: false, ma: "khong_cua_ban", lyDo: "Đây không phải đồ của bạn" }; // bé khác thấy nhưng không nhặt được
        const nd = tt.donVi.find(u => u.id === Number(dv) && u.chu === t && u.loai === "nong_dan");
        if (!nd) return { ok: false, ma: "khong_phai_nguoi", lyDo: "Chỉ nông dân của con mới nhặt được." };
        const p = viTri(nd);
        if (Math.hypot(p.x - d.x, p.z - d.z) > CH.lang.tamVoi + CQ.giuLechO) return { ok: false, ma: "xa_qua", lyDo: "Nông dân chưa tới chỗ đồ." };
        d.camDv = nd.id; luu();
        return { ok: true, id: d.id, ma: d.ma, so: d.so, camDv: nd.id, gio: bay };
      },
      // TC_D06C5: nông dân dv đang cầm đồ tới sát Lều / kho của bé (công trình xong nhận cất loại đồ đó; vật phẩm: Lều trại) ->
      // tài nguyên vào kho (không quá sức chứa, phần còn lại vẫn cầm), vật phẩm vào túi đồ.
      // -> { ok, cat: [{ id, ma, duoc, con }], kho } | { ok: false, ma: khong_phai_nguoi | khong_cam | xa_qua | kho_day }
      async catDo(ten, dv) {
        const t = tenChuan(ten), be = tt.be[t], bay = gio();
        if (!be) return { ok: false, lyDo: "Con chưa vào thung lũng." };
        const nd = tt.donVi.find(u => u.id === Number(dv) && u.chu === t && u.loai === "nong_dan");
        if (!nd) return { ok: false, ma: "khong_phai_nguoi", lyDo: "Chỉ nông dân của con mới làm được." };
        const cam = (tt.doRoi || []).filter(d => d.camDv === nd.id);
        if (!cam.length) return { ok: false, ma: "khong_cam", lyDo: "Nông dân không cầm đồ." };
        const p = viTri(nd), tam = CH.lang.tamVoi + CQ.giuLechO, LG = goc.KC_DT_LANG;
        const loaiDo = d => (opt.roiDo && opt.roiDo.vatPham[d.ma]) || { nhom: "tai_nguyen" };
        const gan = (c, d) => {
          const nhan = loaiDo(d).nhom === "tai_nguyen" ? !!(LG && LG.nhanCat(CH, c.loai, d.ma)) : c.loai === "leu";
          const dx = Math.max(c.x - p.x, 0, p.x - (c.x + c.rong)), dz = Math.max(c.y - p.z, 0, p.z - (c.y + c.sau));
          return nhan && Math.hypot(dx, dz) <= tam;
        };
        const ct = tt.congTrinh.filter(c => c.chu === t && c.xongLuc && conSongCt(c));
        const cat = []; let coGan = false;
        for (const d of cam) {
          if (!ct.some(c => gan(c, d))) continue;
          coGan = true;
          let duoc = d.so;
          if (loaiDo(d).nhom === "tai_nguyen") {
            duoc = d.ma in CH.lang.taiNguyen ? Math.max(0, Math.min(d.so, sucChua(t, d.ma) - (be.kho[d.ma] || 0))) : 0;
            if (duoc > 0) { be.kho[d.ma] = (be.kho[d.ma] || 0) + duoc; tdSuKien({ kieu: "khai_thac", ben: t, taiNguyen: d.ma, soLuong: duoc }); }
          } else {
            tt.tuiDo = tt.tuiDo || {}; tt.tuiDo[t] = tt.tuiDo[t] || {};
            tt.tuiDo[t][d.ma] = (tt.tuiDo[t][d.ma] || 0) + duoc;
          }
          if (duoc <= 0) continue;
          d.so -= duoc;
          cat.push({ id: d.id, ma: d.ma, duoc, con: d.so });
        }
        tt.doRoi = tt.doRoi.filter(d => d.so > 0);
        if (!coGan) return { ok: false, ma: "xa_qua", lyDo: "Nông dân chưa tới Lều / kho." };
        if (!cat.length) return { ok: false, ma: "kho_day", lyDo: "Kho đầy rồi." };
        luu();
        return { ok: true, cat, kho: khoCua(be), gio: bay };
      },
      // TC_D06D6b (người dùng 26/11/2026): giao lấy tài nguyên khác -> vứt mọi đồ rơi TÀI NGUYÊN đang cầm trừ loại giu (mất luôn,
      // không vào kho); vật phẩm (túi đồ) giữ. -> { ok, vut: [{ id, ma, so }] } | { ok: false, ma: khong_phai_nguoi }
      async vutDo(ten, dv, giu) {
        const t = tenChuan(ten), be = tt.be[t];
        if (!be) return { ok: false, lyDo: "Con chưa vào thung lũng." };
        const nd = tt.donVi.find(u => u.id === Number(dv) && u.chu === t && u.loai === "nong_dan");
        if (!nd) return { ok: false, ma: "khong_phai_nguoi", lyDo: "Chỉ nông dân của con mới làm được." };
        const laTn = d => ((opt.roiDo && opt.roiDo.vatPham[d.ma]) || { nhom: "tai_nguyen" }).nhom === "tai_nguyen";
        const vut = (tt.doRoi || []).filter(d => d.camDv === nd.id && laTn(d) && d.ma !== giu);
        if (vut.length) { tt.doRoi = tt.doRoi.filter(d => !vut.includes(d)); luu(); }
        return { ok: true, vut: vut.map(d => ({ id: d.id, ma: d.ma, so: d.so })) };
      },
      // TC_D05C0b2: tộc / giới / đời Thủ lĩnh mọi bé cùng vùng -> { ok, ds: [{ ten, chungLoai, gioi, thoiKy }] }
      // (bản giả: bé không lưu giới / đời thì nam / do_da; kịch bản thử đặt tt.be[ten].gioi / thoiKy)
      async thuLinhVung(ten) {
        if (!tt.be[tenChuan(ten)]) return { ok: false, ma: "chua_vao", lyDo: "Con chưa vào thung lũng." };
        return { ok: true, ds: Object.keys(tt.be).map(t => ({ ten: t, chungLoai: tt.be[t].chungLoai || "nhan", gioi: tt.be[t].gioi === "nu" ? "nu" : "nam", thoiKy: tt.be[t].thoiKy || "do_da" })) };
      },
      // TC_D12C4e2: danh sách & chọn màu phe độc quyền trong vùng (khớp SQL kc_dt_mau_phe_ds / kc_dt_chon_mau_phe)
      async mauPheDs(ten) {
        const t = tenChuan(ten), be = tt.be[t];
        if (!be) return { ok: false, ma: "chua_vao", lyDo: "Con chưa vào thung lũng." };
        const b = CH.phe && Array.isArray(CH.phe.bangMau) ? CH.phe.bangMau.filter(v => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)) : [];
        const soMau = b.length ? Math.min(32, b.length) : 12;
        const ds = Object.keys(tt.be).filter(k => Number.isInteger(tt.be[k].mauPhe)).map(k => ({ ten: k, mau: tt.be[k].mauPhe }));
        return { ok: true, cuaToi: Number.isInteger(be.mauPhe) ? be.mauPhe : null, soMau, ds, gio: gio() };
      },
      async chonMauPhe(ten, mau) {
        const t = tenChuan(ten), be = tt.be[t];
        if (!be) return { ok: false, ma: "chua_vao", lyDo: "Con chưa vào thung lũng." };
        const b = CH.phe && Array.isArray(CH.phe.bangMau) ? CH.phe.bangMau.filter(v => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)) : [];
        const soMau = b.length ? Math.min(32, b.length) : 12;
        const m = mau == null ? NaN : Math.floor(Number(mau));
        const ds = () => Object.keys(tt.be).filter(k => Number.isInteger(tt.be[k].mauPhe)).map(k => ({ ten: k, mau: tt.be[k].mauPhe }));
        if (!Number.isFinite(m) || m < 1 || m > soMau) return { ok: false, ma: "mau_khong_hop_le", lyDo: "Màu không hợp lệ." };
        const chu = Object.keys(tt.be).find(k => k !== t && tt.be[k].mauPhe === m);
        if (chu) return { ok: false, ma: "mau_da_chon", chu, lyDo: "Màu này đã có bạn khác chọn.", ds: ds(), gio: gio() };
        be.mauPhe = m; luu();
        return { ok: true, mau: m, cuaToi: m, soMau, ds: ds(), gio: gio() };
      },
      // TC_D06C5 (người dùng 06/11/2026: "tài khoản không còn nông dân thì có một nông dân miễn phí"): bé đã có Lều trại xong mà
      // không còn nông dân nào -> máy chủ tặng một người ở ô quanh Lều (không trả giá). -> { ok, donVi: { id, x, z } } | { ok: false, ma: con_nong_dan | chua_co_leu }
      async nongDanMienPhi(ten) {
        const t = tenChuan(ten), be = tt.be[t];
        if (!be) return { ok: false, lyDo: "Con chưa vào thung lũng." };
        if (TD && TD.tatNongDanMienPhi) return { ok: false, ma: "con_nong_dan", lyDo: "Chế độ Thách đấu không tặng thêm nông dân." };
        const leu = leuXongCua(t);
        if (!leu) return { ok: false, ma: "chua_co_leu", lyDo: "Chưa có Lều trại." };
        if (tt.donVi.some(u => u.chu === t && u.loai === "nong_dan")) return { ok: false, ma: "con_nong_dan", lyDo: "Còn nông dân rồi." };
        const p = choQuanh(leu)[0], u = { id: ++tt.soId, chu: t, loai: "nong_dan", x: p.x, z: p.z, lenh: null };
        tt.donVi.push(u); luu();
        return { ok: true, donVi: { id: u.id, x: u.x, z: u.z }, gio: gio() };
      },
      async doRoiDs(ten) { // TC_D06C5: + đồ nông dân của bé đang cầm (camDv); người cầm không còn thì đồ mất
        const t = tenChuan(ten), bay = gio();
        tt.doRoi = (tt.doRoi || []).filter(d => d.camDv != null ? tt.donVi.some(u => u.id === d.camDv) : d.hetLuc > bay);
        return { ok: true, ds: tt.doRoi.filter(d => d.camDv == null || d.chu === t).map(banGhiDo), gio: bay };
      },
      async bangRoiDo() { const B = opt.roiDo || {}; return { ok: true, vatPham: B.vatPham || {}, quai: B.quai || {}, macDinh: B.macDinh || [], gio: gio() }; },
      tuiDo(ten) { return Object.assign({}, (tt.tuiDo || {})[tenChuan(ten)]); }, // TC_D06C4: kiểm thử

      // TC_D03B1: xếp một nông dân vào hàng sinh ở Lều trại (chỉ nhà chính sinh nông dân). Trả giá lúc xếp; cần
      // lều xong, hàng chưa đủ sinh.hangToiDa, dân số + hàng chờ < chỗ ở. -> { ok, hang, kho, danSo, choO }
      async sinhNongDan(ten) {
        ten = tenChuan(ten);
        const be = tt.be[ten];
        if (!be) return { ok: false, lyDo: "Con chưa vào thung lũng." };
        const bay = gio();
        songLai(ten, bay);
        if (!leuXongCua(ten)) return { ok: false, ma: "chua_leu", lyDo: BD.LY_DO.chua_leu() };
        const S = mauCt("leu").sinh, h = be.hangSinh || { so: 0, batDau: bay };
        if (h.so >= S.hangToiDa) return { ok: false, ma: "hang_day", lyDo: BD.LY_DO.hang_day(S.hangToiDa) };
        const co = danSo(ten) + h.so, toiDa = choToiDa(ten);
        if (co >= toiDa) return { ok: false, ma: "cho_o", co, toiDa, lyDo: BD.LY_DO.cho_o(co, toiDa) };
        const thieu = thieuGia(be, S.gia, 1);
        if (thieu) return loiThieu(thieu);
        truGia(be, S.gia, 1);
        if (!h.so) h.batDau = bay;
        h.so++; be.hangSinh = h;
        luu();
        return { ok: true, hang: hangCua(be), kho: khoCua(be), danSo: danSo(ten), choO: toiDa, gio: bay };
      },

      // TC_D12C5e2: nâng cấp Cố vấn phòng thủ Thung Lũng 4 đời tại Lều trại (tài nguyên + thời gian chờ, chạy cả khi offline)
      async nangCoVan(ten) {
        ten = tenChuan(ten);
        const be = tt.be[ten];
        if (!be) return { ok: false, ma: "chua_vao", lyDo: "Con chưa vào thung lũng." };
        const bay = gio();
        songLai(ten, bay);
        if (!leuXongCua(ten)) return { ok: false, ma: "chua_leu", lyDo: BD.LY_DO.chua_leu() };
        if (be.coVanNang) return { ok: false, ma: "dang_nang", lyDo: "Cố vấn đang được nâng cấp rồi." };
        const capKe = (be.coVanCap || 0) + 1;
        if (capKe > 4) return { ok: false, ma: "toi_da", lyDo: "Cố vấn đã đạt cấp tối đa." };
        const cfg = coVanCfg(), muc = cfg.nangCap && cfg.nangCap[String(capKe)];
        if (!muc) return { ok: false, ma: "toi_da", lyDo: "Cố vấn đã đạt cấp tối đa." };
        const tk = be.thoiKy || "do_da";
        if (!moThoiKyCv(muc.moTu, tk)) return { ok: false, ma: "chua_mo", moTu: muc.moTu, cap: capKe, lyDo: BD.LY_DO.chua_mo(muc.moTu) };
        const thieu = thieuGia(be, muc.gia, 1);
        if (thieu) return loiThieu(thieu);
        truGia(be, muc.gia, 1);
        be.coVanNang = { cap: capKe, batDau: bay, giay: muc.giay, gia: Object.assign({}, muc.gia) };
        luu();
        return { ok: true, coVan: coVanRa(be), kho: khoCua(be), gio: bay };
      },

      // TC_D12C5e2: công tắc bật/tắt Cố vấn phòng thủ khi vắng mặt ở Thung Lũng (lưu theo tài khoản trên máy chủ)
      async datCoVanTl(ten, bat) {
        ten = tenChuan(ten);
        const be = tt.be[ten];
        if (!be) return { ok: false, ma: "chua_vao", lyDo: "Con chưa vào thung lũng." };
        be.coVanBat = !!bat;
        luu();
        return { ok: true, coVan: coVanRa(be), gio: gio() };
      },

      // TC_D12C3: NHÀ SINH LÍNH (dac_ta_quan.md 5.2; SQL kc_dt_xep_linh / kc_dt_huy_linh / kc_dt_diem_tap_hop y hệt)
      // xepLinh(ten, id nhà, loai, so = 1, bienThe) -> { ok, id, hang, kho, so } | { ok: false, ma: khong_sinh | chua_xong | hong | chua_mo | hang_day | thieu }
      //   trả giá lúc xếp (giá + giây ghi vào phần tử); xếp được ít hơn so khi thiếu tài nguyên / hàng gần đầy.
      async xepLinh(ten, id, loai, so, bienThe) {
        ten = tenChuan(ten);
        const be = tt.be[ten];
        if (!be) return { ok: false, lyDo: "Con chưa vào thung lũng." };
        const bay = gio();
        songLai(ten, bay);
        const ct = tt.congTrinh.find(c => c.id === id);
        if (!ct || ct.chu !== ten) return { ok: false, ma: "khong_phai_nha", lyDo: "Đây không phải nhà của con." };
        const k = NS.kiemXep({ CH, Q: QUAN, ct, loai, bienThe, toc: be.chungLoai, thoiKy: be.thoiKy, capQuan: ((be.capQuan || {})[loai]) || 1, kho: be.kho, so });
        if (!k.ok) return Object.assign({ ok: false, lyDo: k.ma === "thieu" ? loiThieu(k.thieu).lyDo : BD.LY_DO[k.ma] ? BD.LY_DO[k.ma](k.toiDa) : "Chưa sinh được." }, k);
        truGia(be, k.gia, k.so);
        const h = ct.hangSinh || { ds: [], batDau: bay, cho: false };
        if (!h.ds.length) { h.batDau = bay; h.cho = false; }
        for (let i = 0; i < k.so; i++) h.ds.push({ l: loai, b: k.bienThe, g: k.gia, s: k.giay });
        ct.hangSinh = h;
        luu();
        return { ok: true, id, hang: ct.hangSinh, kho: khoCua(be), so: k.so, gio: bay };
      },
      // huyLinh(ten, id nhà, viTri = cuối hàng) -> { ok, id, hang, kho } (hoàn 100 % giá đã trả)
      async huyLinh(ten, id, viTri) {
        ten = tenChuan(ten);
        const be = tt.be[ten];
        if (!be) return { ok: false, lyDo: "Con chưa vào thung lũng." };
        const bay = gio();
        songLai(ten, bay);
        const ct = tt.congTrinh.find(c => c.id === id);
        if (!ct || ct.chu !== ten) return { ok: false, ma: "khong_phai_nha", lyDo: "Đây không phải nhà của con." };
        const kq = NS.huy(ct.hangSinh, Number.isInteger(viTri) ? viTri : null, bay);
        if (!kq) return { ok: false, ma: "khong_hang", lyDo: BD.LY_DO.khong_hang() };
        truGia(be, kq.phanTu.g, -1);
        ct.hangSinh = kq.hang;
        luu();
        return { ok: true, id, hang: ct.hangSinh, kho: khoCua(be), gio: bay };
      },
      // diemTapHop(ten, id nhà, x, z | null) -> { ok, id, tapHop } : ô đi được bé đã khám phá; null = về cạnh cửa nhà
      async diemTapHop(ten, id, x, z) {
        ten = tenChuan(ten);
        const be = tt.be[ten];
        if (!be) return { ok: false, lyDo: "Con chưa vào thung lũng." };
        const ct = tt.congTrinh.find(c => c.id === id);
        if (!ct || ct.chu !== ten || !NS.laNhaSinh(CH, ct.loai)) return { ok: false, ma: "khong_phai_nha", lyDo: "Đây không phải nhà của con." };
        if (x == null) { ct.tapHop = null; luu(); return { ok: true, id, tapHop: null, gio: gio() }; }
        const ox = Math.floor(Number(x)), oz = Math.floor(Number(z)), s = BD.taoSuongMu(vung.rong, vung.cao);
        s.nap(be.khamPha);
        if (!Number.isFinite(ox) || !Number.isFinite(oz) || !goc.KC_DT_LUOI.diDuoc(lang.luoi, ox, oz) || s.muc(ox, oz) === BD.DEN) return { ok: false, ma: "o_tap_hop", lyDo: BD.LY_DO.o_tap_hop() };
        ct.tapHop = [ox + 0.5, oz + 0.5];
        luu();
        return { ok: true, id, tapHop: ct.tapHop, gio: gio() };
      },

      // TC_D03B2: trồng lại trên bãi đã gặt (chưa thành cỏ), trả congTrinh.ruong.ruong.giaTrongLai
      // -> { ok, id, trongLuc, con, kho } | { ok: false, ma: het_bai | chua_gat | thieu }
      async trongLai(ten, id) {
        ten = tenChuan(ten);
        const be = tt.be[ten];
        if (!be) return { ok: false, lyDo: "Con chưa vào thung lũng." };
        const bay = gio();
        songLai(ten, bay); // bãi quá hạn thì đã thành cỏ
        const ct = tt.congTrinh.find(c => c.id === id && c.chu === ten && c.loai === "ruong");
        if (!ct) return { ok: false, ma: "het_bai", lyDo: BD.LY_DO.het_bai() };
        if (!ct.xongLuc || ct.gatLuc == null) return { ok: false, ma: "chua_gat", lyDo: BD.LY_DO.chua_gat() };
        const thieu = thieuGia(be, MR.giaTrongLai, 1);
        if (thieu) return loiThieu(thieu);
        truGia(be, MR.giaTrongLai, 1);
        ct.trongLuc = bay; ct.con = LANG.sanLuongRuong(CH, ct.cap); ct.gatLuc = null;
        luu();
        return { ok: true, id: ct.id, trongLuc: bay, con: ct.con, kho: khoCua(be), gio: bay };
      },

      async guiLenh(ten, idDonVi, lenh) {
        ten = tenChuan(ten);
        const dv = tt.donVi.find(d => d.id === idDonVi);
        if (!dv || dv.chu !== ten) return { ok: false, lyDo: "Đây không phải người của con." };
        const den = lenh && lenh.den, tu = lenh && lenh.tu;
        if (!Array.isArray(den) || !Array.isArray(tu) || !den.every(Number.isFinite) || !tu.every(Number.isFinite)) return { ok: false, lyDo: "Lệnh không đúng." };
        // TC_D02C: không đi vào lãnh địa của bé khác (đường đi máy bé đã vòng qua tường; đây là chốt chặn)
        if (lanhDia.chuO(Math.floor(den[0]), Math.floor(den[1]), ten)) return { ok: false, ma: "vao_lanh_dia", lyDo: "Đây là lãnh địa của bạn khác, không vào được." };
        // TC_D03A: chốt tiến độ xây tới giờ này TRƯỚC khi đổi lệnh (người rời móng thì móng dừng đúng chỗ)
        const batDau = gio();
        songLai(ten, batDau);
        // Chỗ xuất phát: tin máy bé nếu không xa hơn tốc độ tối đa cho phép từ lệnh trước (như SQL kc_dt_gui_lenh,
        // TC_D03A: máy chủ tính "tới nơi xây" theo chỗ này), xa quá thì dùng vị trí máy chủ tính
        const cu = dv.lenh, goc0 = cu ? cu.tu : [dv.x, dv.z], tGiay = cu ? Math.max(0, (batDau - cu.batDau) / 1000) : 0;
        const vMax = dv.loai === "thu_linh" ? TOC.chay : TOC.di;
        const tinDuoc = Math.hypot(tu[0] - goc0[0], tu[1] - goc0[1]) <= vMax * tGiay + 2;
        const p = tinDuoc ? { x: Math.min(Math.max(tu[0], 0), vung.rong), z: Math.min(Math.max(tu[1], 0), vung.cao) } : viTri(dv);
        // xay: chỉ công trình chưa xong của chính bé mà người này được xây; hang: tối đa doanToiDa móng như thế
        const laMong = id => Number.isInteger(id) && tt.congTrinh.some(c => c.id === id && c.chu === ten && dangLam(c) && LANG.duocXay(dv.loai, c.loai)); // TC_D06C7e: + đang sửa
        const xay = laMong(lenh.xay) ? lenh.xay : null;
        dv.lenh = { tu: [p.x, p.z], den: [Math.floor(den[0]), Math.floor(den[1])], batDau, vaiTro: dv.loai,
          viec: xay == null && Number.isInteger(lenh.viec) ? lenh.viec : null, khamPha: !!lenh.khamPha,
          xay, hang: xay != null && Array.isArray(lenh.hang) ? lenh.hang.filter(laMong).slice(0, CH.congTrinh.tuong.doanToiDa) : [] };
        luu();
        return { ok: true, batDau, tu: dv.lenh.tu };
      },

      // TC_D12C4a: lệnh của nhiều lính một lần (như SQL kc_dt_lenh_quan): chỉ lính của bé; toc chặn trong [0,1 ; tốc độ loại];
      // chỗ xuất phát tin máy bé nếu không xa hơn tốc độ cho phép; đích trong lãnh địa bạn khác thì bỏ lính đó
      async lenhQuan(ten, ds) {
        ten = tenChuan(ten);
        const be = tt.be[ten];
        if (!be) return { ok: false, lyDo: "Con chưa vào thung lũng." };
        if (!Array.isArray(ds) || !ds.length || ds.length > 60) return { ok: false, ma: "lenh", lyDo: "Lệnh không đúng." };
        const batDau = gio(), ra = [];
        const KIEU = ["di", "giu", "ve", "theo", "gac", "tien_danh"]; // TC_D12C4b: tien_danh
        for (const m of ds) {
          const dv = tt.donVi.find(d => d.id === m.id);
          if (!dv || dv.chu !== ten || !(CH.quan && CH.quan.loai && CH.quan.loai[dv.loai])) continue;
          const den = m.den, tu = m.tu;
          if (!Array.isArray(den) || !Array.isArray(tu) || den.length !== 2 || tu.length !== 2 || !den.every(Number.isFinite) || !tu.every(Number.isFinite)) continue;
          const dx = Math.min(Math.max(Math.floor(den[0]), 0), vung.rong - 1), dy = Math.min(Math.max(Math.floor(den[1]), 0), vung.cao - 1);
          if (lanhDia.chuO(dx, dy, ten)) continue;
          const vMax = QUAN ? QUAN.chiSoLinh(dv.loai, { bienThe: dv.bienThe || undefined, toc: be.chungLoai, cap: 1, thoiKy: be.thoiKy }).tocDo : TOC.di;
          const cu = dv.lenh, goc0 = cu ? cu.tu : [dv.x, dv.z], tGiay = cu ? Math.max(0, (batDau - cu.batDau) / 1000) : 0;
          const tinDuoc = Math.hypot(tu[0] - goc0[0], tu[1] - goc0[1]) <= vMax * tGiay + 2;
          const p = tinDuoc ? { x: Math.min(Math.max(tu[0], 0), vung.rong), z: Math.min(Math.max(tu[1], 0), vung.cao) } : viTri(dv);
          const toc = Math.min(Math.max(Number.isFinite(m.toc) ? m.toc : vMax, 0.1), vMax);
          dv.lenh = { tu: [p.x, p.z], den: [dx, dy], batDau, vaiTro: dv.loai, toc, kieu: KIEU.includes(m.kieu) ? m.kieu : "di", bia: Number.isInteger(m.bia) ? m.bia : null,
            viec: null, khamPha: false, xay: null, hang: [] };
          ra.push({ id: dv.id, batDau, tu: dv.lenh.tu, toc });
        }
        luu();
        return { ok: true, gio: batDau, ds: ra };
      },

      async guiThuHoach(ten, ds) {
        ten = tenChuan(ten);
        const be = tt.be[ten];
        if (!be) return { ok: false, lyDo: "Con chưa vào thung lũng." };
        const bay = gio();
        songLai(ten, bay);
        // TC_D03A: phần máy chủ đã tính bù lúc vắng mặt không tính lại (từ max(guiLuc, buLuc))
        const giay = Math.max(0, (bay - Math.max(be.guiLuc || be.vaoLuc, be.buLuc || 0)) / 1000);
        const soNd = cuaBe(ten).filter(d => d.loai === "nong_dan").length;
        const ra = [];
        be.kho = be.kho || {};
        for (const { ma, so } of ds || []) {
          if (ma < 0) { // TC_D03B2: ruộng của chính bé, chỉ khi chín (cho sớm xay.treGiay giây: giờ máy bé lệch); gặt hết thì thành bãi
            const ct = ruongCua(ten, -ma);
            if (!ct || ct.gatLuc != null || bay + CH.xay.treGiay * 1000 < chinLuc(ct) || !(so > 0)) { ra.push({ ma, duoc: 0 }); continue; }
            const tn = CH.lang.nguon.ruong.taiNguyen;
            const toiDa = Math.floor(soNd * giay / CH.lang.nguon.ruong.nhipLam), cho = Math.max(0, sucChua(ten, tn) - (be.kho[tn] || 0));
            const duoc = Math.max(0, Math.min(Math.floor(so), ct.con, toiDa, cho));
            ct.con -= duoc;
            if (ct.con <= 0) ct.gatLuc = bay;
            be.kho[tn] = (be.kho[tn] || 0) + duoc;
            if (duoc > 0) tdSuKien({ kieu: "khai_thac", ben: ten, taiNguyen: tn, soLuong: duoc });
            ra.push({ ma, duoc, con: ct.con });
            continue;
          }
          const n = lang.nguonTheoMa(ma);
          if (!n || !lang.dangSong(n) || !(so > 0)) { ra.push({ ma, duoc: 0 }); continue; }
          // tốc độ tối đa: mọi nông dân của bé cùng làm nguồn loại này trong suốt khoảng giờ đó
          const toiDa = Math.floor(soNd * giay / lang.CH.nguon[n.loai].nhipLam);
          const cho = Math.max(0, sucChua(ten, n.taiNguyen) - (be.kho[n.taiNguyen] || 0)); // TC_D03A: sức chứa
          const duoc = Math.max(0, Math.min(Math.floor(so), n.con, toiDa, cho));
          n.con -= duoc;
          tt.nguon[ma] = { con: n.con, hetLuc: n.con <= 0 ? bay : null };
          be.kho[n.taiNguyen] = (be.kho[n.taiNguyen] || 0) + duoc; // kho của bé giữ ở máy chủ
          if (duoc > 0) tdSuKien({ kieu: "khai_thac", ben: ten, taiNguyen: n.taiNguyen, soLuong: duoc });
          ra.push({ ma, duoc, con: n.con });
        }
        be.guiLuc = bay;
        luu();
        return { ok: true, ds: ra, kho: khoCua(be) };
      },

      // xoay (TC_D02C): cổng dọc 1 x 3. Trừ giá (cau_hinh congTrinh.*.gia) khỏi kho của bé; giới hạn số mỗi bé.
      // Cổng đè lên tường của chính bé: các ô tường đó bị bỏ (kq.boTuong = id tường đã bỏ).
      async xay(ten, yeuCau) {
        ten = tenChuan(ten);
        const be = tt.be[ten];
        if (!be) return { ok: false, lyDo: "Con chưa vào thung lũng." };
        songLai(ten, gio());
        const { loai, x, y } = yeuCau, mau = CH.congTrinh && CH.congTrinh[loai];
        let rong = mau ? mau.rong : yeuCau.rong || 1, sau = mau ? mau.sau : yeuCau.sau || 1; // cỡ theo cau_hinh, không tin máy bé
        if (yeuCau.xoay) [rong, sau] = [sau, rong];
        if (loai === "tuong") return { ok: false, ma: "lenh", lyDo: "Lệnh không đúng." }; // tường: xayTuong
        if (loai === "leu" && tt.congTrinh.some(ct => ct.chu === ten && ct.loai === "leu" && conSongCt(ct))) return { ok: false, ma: "da_co", lyDo: "Con đã có Lều trại rồi." };
        const gh = NS ? NS.gioiHan(mau, be.thoiKy) : mau && mau.gioiHan; // TC_D12C3: nhà sinh giới hạn theo thời kỳ (mảng)
        if (mau && gh != null && tt.congTrinh.filter(ct => ct.chu === ten && ct.loai === loai && conSongCt(ct)).length >= gh) return { ok: false, ma: "gioi_han", lyDo: BD.LY_DO.gioi_han(mau.ten) };
        const moc = NS && mau ? NS.mocNha(CH, loai, be.thoiKy, l => tt.congTrinh.some(c => c.chu === ten && c.loai === l && c.xongLuc && conSongCt(c))) : null;
        if (moc) return { ok: false, ma: moc.ma, lyDo: BD.LY_DO[moc.ma] ? BD.LY_DO[moc.ma](moc.can ? (CH.congTrinh[moc.can] || {}).ten : moc.moTu) : "Chưa xây được." };
        const thieu = thieuGia(be, mau && mau.gia, 1);
        if (thieu) return loiThieu(thieu);
        const kq = BD.oXayDuocVung(theXay(ten, loai), x, y, rong, sau);
        if (!kq.duoc) return { ok: false, lyDo: kq.lyDo, ma: kq.ma };
        const boTuong = [];
        if (loai === "cong") tt.congTrinh = tt.congTrinh.filter(c => {
          let de = false;
          for (let oy = y; oy < y + sau && !de; oy++) for (let ox = x; ox < x + rong; ox++) if (trongCt(c, ox, oy)) { de = true; break; }
          if (!de || c.chu !== ten || c.loai !== "tuong") return true;
          boTuong.push(c.id);
          if (c.xongLuc) lanhDia.dat(ten, c.x, c.y, c.rong, c.sau, false);
          return false;
        });
        truGia(be, mau && mau.gia, 1);
        const ct = Object.assign({ id: ++tt.soId, chu: ten, loai, x, y, rong, sau, cap: 1, tienDo: 0, xayLuc: gio(), xongLuc: null }, soCauMoi(loai));
        tt.congTrinh.push(ct);
        datCt(ct);
        luu();
        return { ok: true, id: ct.id, boTuong, kho: khoCua(be) };
      },

      // Đoạn tường (TC_D02C): dsO = [[x, y], ...] tối đa doanToiDa ô; ô đã có tường / cổng của bé thì bỏ qua
      // (nối góc); mọi ô còn lại phải xây được, không thì không xây ô nào. -> { ok, ds[{id, x, y}], kho }
      async xayTuong(ten, dsO) {
        ten = tenChuan(ten);
        const be = tt.be[ten], mau = CH.congTrinh.tuong;
        if (!be) return { ok: false, lyDo: "Con chưa vào thung lũng." };
        if (!Array.isArray(dsO) || !dsO.length || dsO.length > mau.doanToiDa || !dsO.every(o => Array.isArray(o) && o.every(Number.isInteger))) return { ok: false, ma: "lenh", lyDo: "Lệnh không đúng." };
        songLai(ten, gio());
        const raoMinh = laRaoCua(ten), daCo = new Set(), moi = [];
        for (const [ox, oy] of dsO) { const k = oy * vung.rong + ox; if (!daCo.has(k) && !raoMinh(ox, oy)) moi.push([ox, oy]); daCo.add(k); }
        if (!moi.length) return { ok: true, ds: [], kho: khoCua(be) };
        const thieu = thieuGia(be, mau.gia, moi.length);
        if (thieu) return loiThieu(thieu);
        const the = theXay(ten, "tuong");
        for (const [ox, oy] of moi) { const k = BD.oXayDuoc(the, ox, oy); if (!k.duoc) return { ok: false, ma: k.ma, lyDo: k.lyDo, o: [ox, oy] }; }
        truGia(be, mau.gia, moi.length);
        const ds = moi.map(([ox, oy]) => {
          const ct = Object.assign({ id: ++tt.soId, chu: ten, loai: "tuong", x: ox, y: oy, rong: 1, sau: 1, cap: 1, tienDo: 0, xayLuc: gio(), xongLuc: null }, soCauMoi("tuong"));
          tt.congTrinh.push(ct); datCt(ct);
          return { id: ct.id, x: ox, y: oy };
        });
        luu();
        return { ok: true, ds, kho: khoCua(be) };
      },

      // Dựng xong (máy bé báo khi người đứng sát móng làm đủ). TC_D03A: máy chủ tự mô phỏng tiến độ theo
      // người đã tới xây (tinhXay); chỉ nhận khi còn lại không quá xay.treGiay giây. Báo lần đầu thì trả
      // nông dân đầu tiên (Lều trại; máy chủ có thể đã sinh sẵn khi mô phỏng thấy xong), lần sau: da_xong.
      async xayXong(ten, id) {
        ten = tenChuan(ten);
        const ct = tt.congTrinh.find(c => c.id === id);
        if (!ct || ct.chu !== ten) return { ok: false, lyDo: "Đây không phải nhà của con." };
        const bay = gio();
        songLai(ten, bay);
        if (ct.sua && !ct.hongLuc) { // TC_D06C7e: máy bé báo sửa xong (như dựng xong: chỉ nhận khi còn lại không quá xay.treGiay giây)
          const n = tt.donVi.filter(d => d.chu === ten && d.lenh && d.lenh.xay === ct.id && toiLuc(d.lenh) <= bay).length;
          if (!n || (1 - tienLam(ct)) / tocDoLam(ct, n) > CH.xay.treGiay) return { ok: false, ma: "chua_xong", lyDo: "Chưa sửa xong đâu, con chờ thêm chút nhé." };
          suaXong(ct); luu();
          return { ok: true, donVi: [], sua: true };
        }
        if (ct.baoXong) return { ok: false, ma: "da_xong", lyDo: "Nhà này dựng xong rồi." };
        if (!ct.xongLuc) {
          const n = tt.donVi.filter(d => d.chu === ten && d.lenh && d.lenh.xay === ct.id && toiLuc(d.lenh) <= bay).length;
          const v = LANG.tocDoXay(CH, { giayXay: mauCt(ct.loai).giayXay, cap: ct.cap }, Math.max(1, n));
          if ((ct.tienDo || 0) < 1 - 1e-9 && (!n || (1 - (ct.tienDo || 0)) / v > CH.xay.treGiay)) return { ok: false, ma: "chua_xong", lyDo: "Chưa dựng xong đâu, con chờ thêm chút nhé." };
          hoanThanh(ct, bay);
        }
        ct.baoXong = true;
        luu();
        const moi = ct.loai === "leu" ? cuaBe(ten).filter(d => d.loai === "nong_dan").map(d => ({ id: d.id, loai: d.loai, x: d.x, z: d.z, lenh: d.lenh, mau: d.mau == null ? null : d.mau })) : [];
        return { ok: true, donVi: moi };
      },

      // TC_D06C2d: phá hủy công trình ĐÃ XONG của chính bé (SQL: kc_dt_pha_huy). Xoá ngay, không hoàn tài nguyên.
      // Tường / cổng: lãnh địa tính lại. Ruộng: người đang gặt ở đó thôi việc (ruongCua không còn).
      // TC_D06C7c (người dùng 07/11/2026: tự phá Lều, dời làng): chủ phá được Lều trại của mình (bé khác vẫn không: danhDuoc);
      // hàng chờ sinh nông dân hoàn lương thực; be.doiLeu = Lều dựng lại không tặng nông dân đầu. Kho, nông dân, nhà cũ giữ nguyên.
      async phaHuy(ten, id) {
        ten = tenChuan(ten);
        const be = tt.be[ten];
        if (!be) return { ok: false, ma: "chua_vao", lyDo: "Con chưa vào thung lũng." };
        songLai(ten, gio()); // tính bù trước: hàng sinh ra người tới lúc phá
        const ct = tt.congTrinh.find(c => c.id === id);
        if (!ct || ct.chu !== ten) return { ok: false, ma: "khong_phai_nha", lyDo: "Đây không phải nhà của con." };
        if (!ct.xongLuc) return { ok: false, ma: "chua_xong", lyDo: "Chưa dựng xong đâu, con chờ thêm chút nhé." };
        tt.congTrinh = tt.congTrinh.filter(c => c !== ct);
        lang.boO(ct.x, ct.y, ct.rong, ct.sau);
        if (BD.LA_RAO[ct.loai]) lanhDia.dat(ct.chu, ct.x, ct.y, ct.rong, ct.sau, false);
        if (ct.hangSinh) for (const pt of ct.hangSinh.ds) truGia(be, pt.g, -1); // TC_D12C3: phá nhà sinh -> hoàn lính đang chờ
        if (ct.loai === "leu") {
          const h = be.hangSinh;
          if (h && h.so > 0) truGia(be, mauCt("leu").sinh.gia, -h.so);
          be.hangSinh = null; be.doiLeu = true;
          // TC_D12C5e2: phá Lều dời làng giữ nguyên cấp/công tắc Cố vấn; đang nâng dở thì hoàn 100% tài nguyên
          if (be.coVanNang && be.coVanNang.gia) {
            truGia(be, be.coVanNang.gia, -1);
            be.coVanNang = null;
          }
        }
        luu();
        return { ok: true, id, kho: khoCua(be), hang: hangCua(be), coVan: coVanRa(be), gio: gio() };
      },

      async luuKhamPha(ten, chuoi) {
        ten = tenChuan(ten);
        const be = tt.be[ten];
        if (!be) return { ok: false, lyDo: "Con chưa vào thung lũng." };
        const s = BD.taoSuongMu(vung.rong, vung.cao);
        s.nap(be.khamPha);
        if (!s.nap(chuoi)) return { ok: false, lyDo: "Mặt nạ không đúng." };
        be.khamPha = s.xuat();
        be.songLuc = Math.max(be.songLuc || 0, gio());
        luu();
        return { ok: true };
      },

      // TC_D06C2g - TRỤ PHÒNG THỦ (luật ở dt/dt_tru_tran.js; SQL làm y hệt)
      // truCau(ten, id, ds): chủ trụ gắn soCau câu cho trụ của mình (máy bé chọn ngẫu nhiên trong kho; TC_D06E: thư viện)
      async truCau(ten, id, ds) {
        ten = tenChuan(ten);
        const ct = tt.congTrinh.find(c => c.id === id);
        if (!ct || ct.chu !== ten || !TT.laTru(CH, ct.loai)) return { ok: false, ma: "khong_phai_nha", lyDo: "Đây không phải trụ của con." };
        const sach = chuanCau(ds, TT.soTru(CH, ct.loai, ct.cap).soCau);
        if (!sach) return { ok: false, ma: "cau", lyDo: "Câu hỏi không đúng." };
        ct.cau = sach; luu();
        return { ok: true, id, gio: gio() };
      },
      // TC_D06C7b - cauKho(ten, ds): KHO CÂU của bé (1..60 câu, máy bé chọn theo trình độ của bé): trận công trình thường của bé
      // lấy câu ngẫu nhiên trong kho này (máy chủ giữ đáp án)
      async cauKho(ten, ds) {
        ten = tenChuan(ten);
        const be = tt.be[ten];
        if (!be) return { ok: false, ma: "chua_vao", lyDo: "Con chưa vào thung lũng." };
        const sach = Array.isArray(ds) && ds.length >= 1 && ds.length <= 60 ? chuanCau(ds, ds.length) : null;
        if (!sach) return { ok: false, ma: "cau", lyDo: "Câu hỏi không đúng." };
        be.cauKho = sach; luu();
        return { ok: true, so: sach.length, gio: gio() };
      },
      // TC_D06C7b - danhKhai(ten, id, duPhong): Thủ lĩnh của ten (đứng sát công trình thường id của bé khác) bấm ⚔️ Tấn công ->
      // { ok, tran } (trận y luật trụ, số theo congTrinh.<loai>.danh) | { ok: false, ma: khong_danh | dang_nghi | dang_tran | mien | xa_qua
      // | bao_ho | chua_cau }. Câu: soCau câu ngẫu nhiên trong kho câu của chủ; chủ chưa có kho thì dùng duPhong (câu máy ten chọn).
      async danhKhai(ten, id, duPhong) {
        ten = tenChuan(ten);
        const be = tt.be[ten];
        if (!be) return { ok: false, ma: "chua_vao", lyDo: "Con chưa vào thung lũng." };
        const bay = gio(), C = CH.tru;
        boTranCu(bay);
        const ct = tt.congTrinh.find(c => c.id === id);
        if (!ct || !TT.laDanh(CH, ct.loai) || !ct.xongLuc || ct.hongLuc || ct.chu === ten) return { ok: false, ma: "khong_danh", lyDo: "Không đánh được công trình này." };
        if ((be.nghiDen || 0) > bay) return { ok: false, ma: "dang_nghi", nghiDen: be.nghiDen, lyDo: "Thủ lĩnh đang nghỉ ở Lều." };
        const dang = (tt.truTran || []).find(t => t.ten === ten && !t.ket);
        if (dang) return dang.truId === id && dang.dv == null ? { ok: true, tran: tranRa(dang), gio: bay } : { ok: false, ma: "dang_tran", lyDo: "Đang giao chiến." };
        if ((tt.truTran || []).some(t => t.ten === ten && t.truId === id && t.dv == null && t.ketLuc && bay - t.ketLuc < C.mienGiay * 1000)) return { ok: false, ma: "mien", lyDo: "Vừa giao chiến xong." };
        const s = TT.soCt(CH, ct), tl = tlCua(ten), p = tl && viTri(tl); // TC_D06C7d: số câu riêng của công trình
        if (!p || TT.kcMep(ct, p.x, p.z) > C.chamO + LECH_O) return { ok: false, ma: "xa_qua", lyDo: "Thủ lĩnh chưa tới sát công trình." };
        if (baoHo(ct, bay)) return { ok: false, ma: "bao_ho", lyDo: "Làng đang có vòng sáng bảo hộ." };
        const kho = (tt.be[ct.chu] && tt.be[ct.chu].cauKho) || null;
        const nen = kho && kho.length ? kho : (Array.isArray(duPhong) && duPhong.length ? chuanCau(duPhong.slice(0, 60), Math.min(60, duPhong.length)) : null);
        const cau = TT.cauDu(ct.cau, nen || [], s.soCau); // TC_D06C7e: câu bé chủ tự chọn hỏi trước, thiếu mới bù
        if (!cau) return { ok: false, ma: "chua_cau", lyDo: "Chưa có câu hỏi." };
        const toiDa = TT.hpThuLinh(CH, be.chungLoai);
        const tr = { id: ++tt.soId, truId: id, dv: null, chu: ct.chu, ten, loai: ct.loai, cap: ct.cap || 1, soCau: s.soCau, tiLe: s.tiLe, cong: s.cong, beDanh: TT.beDanhCt(CH, s, be.chungLoai, false),
          mauBe: tl.mau == null ? toiDa : Math.min(toiDa, tl.mau), mauBeToiDa: toiDa, mauTru: ct.mau == null ? s.mauToiDa : Math.min(ct.mau, s.mauToiDa), mauTruToiDa: s.mauToiDa,
          so: 0, ben: null, moLuc: bay, ket: null, taoLuc: bay, cau };
        (tt.truTran = tt.truTran || []).push(tr); luu();
        return { ok: true, tran: tranRa(tr), gio: bay };
      },
      // truKhai(ten, id, dv?): trụ id (của bé khác) khai chiến Thủ lĩnh của ten -> { ok, tran } | { ok: false, ma }
      // TC_D06C2h: dv = id nông dân của ten (bé bấm ⚔️ vào đánh trụ đang bắn nông dân đó)
      async truKhai(ten, id, dv) {
        ten = tenChuan(ten);
        const be = tt.be[ten];
        if (!be) return { ok: false, ma: "chua_vao", lyDo: "Con chưa vào thung lũng." };
        const bay = gio(), C = CH.tru;
        boTranCu(bay);
        const ct = tt.congTrinh.find(c => c.id === id);
        if (!ct || !TT.laTru(CH, ct.loai) || !ct.xongLuc || ct.hongLuc || ct.chu === ten) return { ok: false, ma: "khong_tru", lyDo: "Không có trụ ở đây." };
        if (!Array.isArray(ct.cau) || !ct.cau.length) return { ok: false, ma: "chua_cau", lyDo: "Trụ chưa có câu hỏi." };
        const nd = dv != null ? nguoiDanh(ten, dv) : null; // TC_D06C2h
        if (dv != null && !nd) return { ok: false, ma: "khong_phai_nguoi", lyDo: "Đây không phải người của con." };
        if (!nd && (be.nghiDen || 0) > bay) return { ok: false, ma: "dang_nghi", nghiDen: be.nghiDen, lyDo: "Thủ lĩnh đang nghỉ ở Lều." };
        const dvSo = nd ? nd.id : null, cungDv = t => (t.dv == null ? null : t.dv) === dvSo;
        const dang = (tt.truTran || []).find(t => t.ten === ten && !t.ket);
        if (dang) return dang.truId === id && cungDv(dang) ? { ok: true, tran: tranRa(dang), gio: bay } : { ok: false, ma: "dang_tran", lyDo: "Đang giao chiến." };
        if ((tt.truTran || []).some(t => t.ten === ten && t.truId === id && cungDv(t) && t.ketLuc && bay - t.ketLuc < C.mienGiay * 1000)) return { ok: false, ma: "mien", lyDo: "Trụ vừa giao chiến." };
        const s = TT.soCt(CH, ct), tl = nd || tlCua(ten), p = tl && viTri(tl); // TC_D06C7d: số câu riêng của trụ
        if (!p || Math.hypot(p.x - (ct.x + ct.rong / 2), p.z - (ct.y + ct.sau / 2)) > s.tam + LECH_O) return { ok: false, ma: "xa_qua", lyDo: "Thủ lĩnh ngoài tầm trụ." };
        if (truTrongLang(ct) && !(tt.be[ct.chu] && (tt.be[ct.chu].songLuc || 0) >= bay - VM.sauGiay * 1000)) return { ok: false, ma: "bao_ho", lyDo: "Làng đang có vòng sáng bảo hộ." };
        const toiDa = nd ? TT.hpNongDan(CH, be.chungLoai) : TT.hpThuLinh(CH, be.chungLoai);
        // TC_D06C7d: trận giữ đủ soCau câu: câu chủ trụ gắn + bù từ kho câu của chủ (trụ mua thêm câu)
        const cau = TT.cauDu(ct.cau, tt.be[ct.chu] && tt.be[ct.chu].cauKho, s.soCau);
        const tr = { id: ++tt.soId, truId: id, dv: dvSo, chu: ct.chu, ten, loai: ct.loai, cap: ct.cap || 1, soCau: cau.length, tiLe: s.tiLe, cong: s.cong, beDanh: TT.beDanhCt(CH, s, be.chungLoai, !!nd), // TC_D06C7b: công - thủ
          mauBe: tl.mau == null ? toiDa : Math.min(toiDa, tl.mau), mauBeToiDa: toiDa, mauTru: TT.mauCt(CH, ct, s), mauTruToiDa: s.mauToiDa,
          so: 0, ben: null, moLuc: bay, ket: null, taoLuc: bay, cau };
        (tt.truTran = tt.truTran || []).push(tr); luu();
        return { ok: true, tran: tranRa(tr), gio: bay };
      },
      // truLuot(ten, idTran): mở lượt kế -> { ok, luot { so, ben, giayTru? | han, cau (không có đáp án) } }
      async truLuot(ten, idTran) {
        ten = tenChuan(ten);
        const tr = (tt.truTran || []).find(t => t.id === idTran && t.ten === ten);
        if (!tr || tr.ket) return { ok: false, ma: "het_tran", lyDo: "Trận đã kết thúc." };
        const bay = gio();
        if (tr.ben) return { ok: true, luot: await luotRa(tr), gio: bay }; // lượt đang mở (trang tải lại): trả lại đúng lượt đó
        TT.moLuot(tr, CH, bay); luu();
        return { ok: true, luot: await luotRa(tr), gio: bay };
      },
      // truTra(ten, idTran, { chon, maLuot, id }) -> { ok, kq (dt_tru_tran traLoi; lượt bé có dapAnDung + loiGiai) }
      // KC_06B3: lượt trụ (bé phòng thủ câu kho): máy chủ tự chấm chon theo mã câu id (kho giả), thôi tin beDung trang gửi
      async truTra(ten, idTran, tl) {
        ten = tenChuan(ten);
        const tr = (tt.truTran || []).find(t => t.id === idTran && t.ten === ten);
        if (!tr || tr.ket || !tr.ben) return { ok: false, ma: "het_tran", lyDo: "Trận đã kết thúc." };
        const bay = gio(), ct = tt.congTrinh.find(c => c.id === tr.truId);
        const cau = tr.ben === "be" ? cauTran(tr, ct) : null;
        const t2 = { chon: tl && Number.isInteger(tl.chon) ? tl.chon : null, beDung: !!(tl && tl.beDung) }; // không có mã câu (bài thử cũ): như cũ
        if (tr.ben === "tru" && tl && tl.maLuot && tl.id != null && khoGia) t2.beDung = t2.chon != null && khoGia.dap(tl.id) === t2.chon;
        const kq = TT.traLoi(tr, CH, bay, t2, cau);
        if (cau) kq.loiGiai = cau.loiGiai || "";
        if (ct && kq.ben === "tru" && TT.laTru(CH, tr.loai)) { const ai = tr.dv != null ? tr.dv : (tlCua(ten) || {}).id; if (ai != null) ghiBan(ct, { luc: bay, dv: ai, trung: kq.kieu === "trung" }, bay); } // TC_D06C2h; TC_D06C7b: chỉ trụ ghi phát bắn
        ghiMauTran(tr, ct, bay);
        luu();
        return { ok: true, kq, gio: bay };
      },
      // TC_D06C2h - truBan(ten, id, dv): trụ id (của bé khác) tự bắn MỘT PHÁT vào nông dân dv của ten (máy bé ten hỏi khi nông
      // dân đứng trong tầm). Máy chủ quyết trúng / trượt, mỗi trụ nhiều nhất một phát mỗi tru.nhipBanGiay giây. Hết máu: nông dân bỏ
      // chạy (mất hẳn). -> { ok, trung, satThuong, mau, toiDa, mat } | { ok: false, ma: khong_tru | khong_phai_nguoi | dang_tran |
      // xa_qua | bao_ho | cho (con = ms còn chờ) }
      async truBan(ten, id, dv) {
        ten = tenChuan(ten);
        const be = tt.be[ten];
        if (!be) return { ok: false, ma: "chua_vao", lyDo: "Con chưa vào thung lũng." };
        const bay = gio(), C = CH.tru;
        boTranCu(bay);
        const ct = tt.congTrinh.find(c => c.id === id);
        if (!ct || !TT.laTru(CH, ct.loai) || !ct.xongLuc || ct.hongLuc || ct.chu === ten) return { ok: false, ma: "khong_tru", lyDo: "Không có trụ ở đây." };
        const nd = dv != null ? nguoiDanh(ten, dv) : null;
        if (!nd) return { ok: false, ma: "khong_phai_nguoi", lyDo: "Đây không phải người của con." };
        if ((tt.truTran || []).some(t => t.ten === ten && !t.ket && t.dv === nd.id)) return { ok: false, ma: "dang_tran", lyDo: "Đang giao chiến." };
        const s = TT.soTru(CH, ct.loai, ct.cap), p = viTri(nd);
        if (Math.hypot(p.x - (ct.x + ct.rong / 2), p.z - (ct.y + ct.sau / 2)) > s.tam + LECH_O) return { ok: false, ma: "xa_qua", lyDo: "Ngoài tầm trụ." };
        if (truTrongLang(ct) && !(tt.be[ct.chu] && (tt.be[ct.chu].songLuc || 0) >= bay - VM.sauGiay * 1000)) return { ok: false, ma: "bao_ho", lyDo: "Làng đang có vòng sáng bảo hộ." };
        if (ct.banLuc && bay - ct.banLuc < C.nhipBanGiay * 1000) return { ok: false, ma: "cho", con: C.nhipBanGiay * 1000 - (bay - ct.banLuc), lyDo: "Trụ đang nạp tên." };
        const toiDa = TT.hpNongDan(CH, be.chungLoai), mau = nd.mau == null ? toiDa : Math.min(toiDa, nd.mau);
        const k = TT.banMot(s, mau);
        ghiBan(ct, { luc: bay, dv: nd.id, trung: k.trung }, bay);
        const mat = k.mau <= 0;
        if (mat) boDan(ten, nd); else if (k.trung) nd.mau = k.mau;
        luu();
        return { ok: true, trung: k.trung, satThuong: k.satThuong, mau: k.mau, toiDa, mat, gio: bay };
      },
      // TC_D06C7d - muaCau(ten, id, so, cau): bé mua so câu phòng thủ cho công trình của mình (đã xong, chưa sụp, không đang bị đánh) bằng vàng
      // (TT.giaCau x so, mỗi lần 1..muaCau.toiDaMoiLan): số câu + so, máu tối đa + so x mauMoiCau, máu đang có cũng + chừng ấy.
      // TC_D06C7e: cau = so câu BÉ TỰ CHỌN (kho chung theo trình độ) gắn vào công trình (TT.ganCauMua); đang sửa thì chưa mua.
      // -> { ok, id, soCau, mau (null = đầy), mauToiDa, kho } | { ok: false, ma: chua_vao | khong_phai_nha | chua_xong | hong | so | dang_tran
      //    | dang_sua | cau | thieu }
      async muaCau(ten, id, so, cau) {
        ten = tenChuan(ten);
        const be = tt.be[ten];
        if (!be) return { ok: false, ma: "chua_vao", lyDo: "Con chưa vào thung lũng." };
        const bay = gio();
        songLai(ten, bay); boTranCu(bay);
        const ct = tt.congTrinh.find(c => c.id === id), M = CH.muaCau || {};
        if (!ct || ct.chu !== ten || !TT.danhDuoc(CH, ct.loai)) return { ok: false, ma: "khong_phai_nha", lyDo: "Đây không phải nhà của con." };
        if (!ct.xongLuc) return { ok: false, ma: "chua_xong", lyDo: "Chưa dựng xong đâu, con chờ thêm chút nhé." };
        if (ct.hongLuc) return { ok: false, ma: "hong", lyDo: "Công trình đã sụp rồi." };
        if (!Number.isInteger(so) || so < 1 || so > (M.toiDaMoiLan || 10)) return { ok: false, ma: "so", lyDo: "Số câu không đúng." };
        if (dangBiDanh(id)) return { ok: false, ma: "dang_tran", lyDo: "Công trình đang bị đánh, chờ trận xong nhé." };
        if (ct.sua) return { ok: false, ma: "dang_sua", lyDo: "Nông dân đang sửa, sửa xong rồi mua câu nhé." };
        const sach = chuanCau(cau, so);
        if (!sach) return { ok: false, ma: "cau", lyDo: "Con chọn câu hỏi trước nhé." };
        const gia = TT.giaCau(CH, ct.loai), thieu = thieuGia(be, gia, so);
        if (thieu) return loiThieu(thieu);
        truGia(be, gia, so);
        const s = TT.soCt(CH, ct);
        if (ct.mau != null) ct.mau = TT.mauCt(CH, ct, s) + so * s.mauMoiCau;
        ct.cau = TT.ganCauMua(ct.cau, s.soCau, sach);
        ct.soCau = s.soCau + so;
        luu();
        const s2 = TT.soCt(CH, ct);
        return { ok: true, id, soCau: ct.soCau, mau: ct.mau == null ? null : ct.mau, mauToiDa: s2.mauToiDa, kho: khoCua(be), gio: bay };
      },
      // TC_D06E - doiCau(ten, id, viTri, cau): bé đổi câu thứ viTri (0..soCau-1) của công trình của mình bằng 1 câu chọn trong thư viện
      // (TT.doiCau), MIỄN PHÍ, số câu / máu giữ nguyên; đang sửa / đang bị đánh vẫn đổi được (trận đang đánh giữ bản câu riêng).
      // -> { ok, id, soDaGan (số câu đã gắn) } | { ok: false, ma: chua_vao | khong_phai_nha | chua_xong | hong | vi_tri | cau }
      async doiCau(ten, id, viTri, cau) {
        ten = tenChuan(ten);
        const be = tt.be[ten];
        if (!be) return { ok: false, ma: "chua_vao", lyDo: "Con chưa vào thung lũng." };
        const ct = tt.congTrinh.find(c => c.id === id);
        if (!ct || ct.chu !== ten || !TT.danhDuoc(CH, ct.loai)) return { ok: false, ma: "khong_phai_nha", lyDo: "Đây không phải nhà của con." };
        if (!ct.xongLuc) return { ok: false, ma: "chua_xong", lyDo: "Chưa dựng xong đâu, con chờ thêm chút nhé." };
        if (ct.hongLuc) return { ok: false, ma: "hong", lyDo: "Công trình đã sụp rồi." };
        if (!Number.isInteger(viTri) || viTri < 0 || viTri >= TT.soCt(CH, ct).soCau) return { ok: false, ma: "vi_tri", lyDo: "Không có câu số này." };
        const sach = chuanCau(cau, 1);
        if (!sach) return { ok: false, ma: "cau", lyDo: "Con chọn câu hỏi trước nhé." };
        ct.cau = TT.doiCau(ct.cau, viTri, sach[0]);
        luu();
        return { ok: true, id, soDaGan: ct.cau.length, gio: gio() };
      },
      // TC_D06C7e (người dùng 08/11/2026: thay cách TC_D06C7d "mua lại máu bằng vàng") - suaCt(ten, id): sửa công trình bị đánh mất máu
      // KHÔNG tốn vàng: trừ tài nguyên TT.giaSua (giá xây x tiLeGia x phần máu mất) rồi ghi ct.sua = { tienDo 0, giay TT.giaySua }: NÔNG DÂN
      // tới sửa (lệnh xay = id như xây móng), xong thì máu đầy. -> { ok, id, sua, gia, kho } | { ok: false, ma: chua_vao | khong_phai_nha
      // | chua_xong | hong | dang_tran | dang_sua | khong_hu | thieu }
      async suaCt(ten, id) {
        ten = tenChuan(ten);
        const be = tt.be[ten];
        if (!be) return { ok: false, ma: "chua_vao", lyDo: "Con chưa vào thung lũng." };
        const bay = gio();
        songLai(ten, bay); boTranCu(bay);
        const ct = tt.congTrinh.find(c => c.id === id);
        if (!ct || ct.chu !== ten || !TT.danhDuoc(CH, ct.loai)) return { ok: false, ma: "khong_phai_nha", lyDo: "Đây không phải nhà của con." };
        if (!ct.xongLuc) return { ok: false, ma: "chua_xong", lyDo: "Chưa dựng xong đâu, con chờ thêm chút nhé." };
        if (ct.hongLuc) return { ok: false, ma: "hong", lyDo: "Công trình đã sụp rồi." };
        if (dangBiDanh(id)) return { ok: false, ma: "dang_tran", lyDo: "Công trình đang bị đánh, chờ trận xong nhé." };
        if (ct.sua) return { ok: false, ma: "dang_sua", lyDo: "Nông dân đang sửa rồi.", sua: ct.sua };
        if (!(TT.phanMat(CH, ct) > 0)) return { ok: false, ma: "khong_hu", lyDo: "Công trình còn nguyên, không cần sửa." };
        const gia = TT.giaSua(CH, ct), thieu = thieuGia(be, gia, 1);
        if (thieu) return loiThieu(thieu);
        truGia(be, gia, 1);
        ct.sua = { tienDo: 0, giay: Math.max(0.5, Math.round(TT.giaySua(CH, ct) * 100) / 100) };
        luu();
        return { ok: true, id, sua: ct.sua, gia, kho: khoCua(be), gio: bay };
      },
      // truRut(ten, idTran): rút lui giữa trận (giữ máu hai bên)
      async truRut(ten, idTran) {
        ten = tenChuan(ten);
        const tr = (tt.truTran || []).find(t => t.id === idTran && t.ten === ten);
        if (tr && !tr.ket) { tr.ket = "rut"; tr.ben = null; tr.ketLuc = gio(); luu(); }
        return { ok: true, gio: gio() };
      },

      // Chỉ trang thử + kiểm thử (bản Supabase không có): xoá hết để bé vào lại từ đầu (tải lại
      // trang sau khi gọi); đọc trạng thái thô
      async xoaHet() { tt = { phienBan: PHIEN_BAN, be: {}, donVi: [], congTrinh: [], nguon: {}, soId: 0 }; luu(); return { ok: true }; },
      _trangThai: () => tt, _lanhDia: lanhDia,
      laThachDau: !!TD,
      cungDoi,
      _thachDau: TD ? {
        tt: () => tt,
        lang: () => lang,
        viTri,
        choO,
        choToiDa,
        danSo,
        cuaBe,
        quaiBu,
        boTranCu,
        songLai,
        choQuanh,
        suongCua,
        sucChua,
        toiLuc,
        laQuan,
        datCanCu(dsCanCu) {
          const bay = gio();
          for (const c of tt.congTrinh) if (c.xongLuc && !c.hongLuc && BD.LA_RAO[c.loai]) lanhDia.dat(c.chu, c.x, c.y, c.rong, c.sau, false);
          tt = { phienBan: PHIEN_BAN, be: {}, donVi: [], congTrinh: [], nguon: {}, soId: 0, soIdTq: 0, quai: [], soIdQuai: 0 };
          for (let i = 0; i < (dsCanCu || []).length; i++) {
            const b = dsCanCu[i], ten = tenChuan(b.ten);
            if (!ten) continue;
            const lx = b.leuX, ly = b.leuY;
            const s = BD.taoSuongMu(vung.rong, vung.cao);
            s.khamPha(lx + 1, ly + 1, CB.banKinhCong);
            const khoBd = {};
            for (const tn in CH.lang.taiNguyen) khoBd[tn] = Math.max(0, Math.floor(Number((b.kho && b.kho[tn]) || 0)));
            tt.be[ten] = {
              cong: b.so || (i + 1),
              vaoLuc: bay,
              songLuc: bay,
              khamPha: s.xuat(),
              chungLoai: b.chungLoai || "nhan",
              gioi: b.gioi === "nu" ? "nu" : "nam",
              thoiKy: b.thoiKy || "do_da",
              mauPhe: Number.isInteger(b.mauPhe) ? b.mauPhe : (i + 1),
              kho: khoBd
            };
            const ct = {
              id: ++tt.soId, chu: ten, loai: "leu", x: lx, y: ly, rong: 2, sau: 2, cap: 1,
              tienDo: 1, xayLuc: bay, xongLuc: bay, baoXong: true
            };
            tt.congTrinh.push(ct);
            datCt(ct);
            tdSuKien({ kieu: "xay_xong", ben: ten, loai: "leu", id: ct.id });
            const cho = choQuanh(ct);
            const pTl = cho[0] || { x: lx + 1.5, z: ly + 2.5 };
            tt.donVi.push({ id: ++tt.soId, chu: ten, loai: "thu_linh", x: pTl.x, z: pTl.z, lenh: null });
            const soNd = Math.max(0, Number.isInteger(b.soNongDan) ? b.soNongDan : 3);
            for (let k = 0; k < soNd; k++) {
              const p = cho[(k + 1) % cho.length] || pTl;
              tt.donVi.push({ id: ++tt.soId, chu: ten, loai: "nong_dan", x: p.x, z: p.z, lenh: null });
              tdSuKien({ kieu: "sinh_xong", ben: ten, loai: "nong_dan" });
            }
          }
          quaiBu(bay);
          luu();
          return { ok: true, gio: bay };
        },
        loaiBen(ten) {
          ten = tenChuan(ten);
          const bay = gio(), be = tt.be[ten];
          if (!be || be.daLoai) return false;
          be.daLoai = true;
          be.hangSinh = null;
          for (const ct of tt.congTrinh) {
            if (ct.chu === ten && !ct.hongLuc) {
              ct.mau = 0;
              ct.hangSinh = null;
              sup(ct, bay);
              tdSuKien({ kieu: "bi_pha", loai: ct.loai, benMat: ten, benGayRa: null });
            }
          }
          for (const d of tt.donVi) {
            if (d.chu === ten) tdSuKien({ kieu: "bi_diet", loai: d.loai, benMat: ten, benGayRa: null });
          }
          tt.donVi = tt.donVi.filter(d => d.chu !== ten);
          for (const q of tt.quai || []) if (q.khoa && q.khoa.ten === ten) q.khoa = null;
          for (const t of tt.tranQuan || []) {
            if (t.ket) continue;
            for (const e of t.tv) if (e.chu === ten && e.roi == null) e.roi = bay;
          }
          luu();
          return true;
        }
      } : null,
      // TC_D06C1 (chỉ kiểm thử): dời chỗ ở một quái tới (x, z), lang thang lại từ bây giờ; buộc quaiBu chạy ở lần gọi tới
      // TC_D06C2a: hung = true / false thì đặt luôn quái hung dữ / hiền (không truyền: giữ nguyên)
      _dichQuai(id, x, z, hung) { const q = (tt.quai || []).find(k => k.id === id); if (!q) return false; q.x = x; q.z = z; q.sinhLuc = gio(); q.khoa = null; q.chay = null; if (hung != null) q.hung = !!hung; luu(); return true; },
      _buNgay() { tt.quaiBuLuc = 0; },
      // KC_06B2: câu kho cho trận quái (như dt_may_chu_sb.js kho("o" | "lo" | "cham")): máy chủ giả dựng KHO GIẢ từ bộ sinh câu
      // có trên trang thử (dt_nguon_kho.js khoGia), giữ đáp án trong bộ nhớ. Trang không có bộ sinh: báo lỗi mạng.
      async kho(ham, ts) {
        await napBoSinh();
        const NK = goc.KC_DT_NGUON_KHO;
        if (!khoGia && NK && goc.KC_DT_SINH_TOAN) goc.__khoGia = khoGia = NK.khoGia({ toan: goc.KC_DT_SINH_TOAN }, { soMoiO: 8 }); // __khoGia.dap(id): kịch bản thử bấm đúng
        const kq = khoGia ? await khoGia.goi(ham, ts) : { ok: false, ma: "mang" };
        if (ham === "cham" && kq && kq.ok && !kq.cu) ttGia.daTra.push({ luc: gio(), dung: !!kq.dung }); // TC_D34B: ôn sau trận giả đọc câu trong trận
        return kq;
      },
      // TC_D34B: ÔN SAU TRẬN GIẢ (trang thử, như dt_may_chu_sb.js ttOnTao / ttLuotDang / ttTraLoi / ttKetThuc; máy chủ thật: SQL TC_D34A).
      // Bộ câu mẫu cố định; trận có câu trả lời (kho "cham") từ tuLuc thì có lượt ôn: câu sai + bù đủ 6 câu, sai câu gốc thì hỏi lại 1 câu.
      // _ttThu(soSai): tạo lượt ôn ngay (kịch bản thử / chụp ảnh)
      async ttOnTao(tuLuc) {
        const tu = Math.max(tuLuc ? Date.parse(tuLuc) : gio() - 3600e3, ttGia.denLuc, gio() - 864e5);
        const tra = ttGia.daTra.filter(x => x.luc >= tu);
        ttGia.denLuc = gio();
        const l = ttGia.luot.find(x => x.trangThai === "dang");
        if (l) return { ok: true, can: true, gop: false, luot: ttJson(l) };
        if (!tra.length) return { ok: true, can: false, ma: "khong_co_cau" };
        return { ok: true, can: true, luot: ttJson(ttTaoLuot(tra.filter(x => !x.dung).length)) };
      },
      async ttLuotDang() { return { ok: true, luot: ttGia.luot.filter(x => x.trangThai === "dang").map(ttJson) }; },
      // TC_D34D: bé bỏ lượt ôn (Để sau / ✕), như SQL kc_tt_on_sau_tran_bo
      async ttOnBo(id, lyDo) {
        const l = ttGia.luot.find(x => x.id === id);
        if (!l) return { ok: false, ma: "luot" };
        if (l.trangThai !== "dang") return { ok: true, bo: false, ma: "da_xong" };
        l.trangThai = "bo"; l.beBo = lyDo === "thoat" ? "thoat" : "de_sau";
        return { ok: true, bo: true };
      },
      async ttTraLoi(id, viTri, chon, giay) {
        const l = ttGia.luot.find(x => x.id === id);
        if (!l) return { ok: false, ma: "luot" };
        if (viTri < l.traLoi.length) { const t = l.traLoi[viTri], c = l.cau[viTri]; return { ok: true, cu: true, dung: t.dung, dapAnDung: c.hv.indexOf(c.q.dung), chon: t.chon, loiGiai: c.q.lg, viTri: l.traLoi.length, tong: l.cau.length, xong: l.traLoi.length >= l.cau.length, cau: ttCau(l) }; }
        if (l.trangThai !== "dang") return { ok: false, ma: "da_xong" };
        if (viTri !== l.traLoi.length) return { ok: false, ma: "vi_tri", luot: ttJson(l) };
        const c = l.cau[viTri], dap = c.hv.indexOf(c.q.dung), dung = chon === dap;
        l.traLoi.push({ chon, dung, giay: Math.max(0, Math.min(3600, Number(giay) || 0)) });
        let hoiLai = false;
        if (!dung && !c.hoiLai && l.cau.filter(x => x.hoiLai).length < 3) {
          const q = TT_BO.find(x => x.kt === c.q.kt && x !== c.q) || c.q;
          l.cau.splice(Math.min(viTri + 1 + 4, l.cau.length), 0, { q, hv: ttDao(q), hoiLai: true }); hoiLai = true;
        }
        return { ok: true, cu: false, dung, dapAnDung: dap, chon, loiGiai: c.q.lg, hoiLai, viTri: l.traLoi.length, tong: l.cau.length, xong: l.traLoi.length >= l.cau.length, cau: ttCau(l) };
      },
      async ttKetThuc(id) {
        const l = ttGia.luot.find(x => x.id === id);
        if (!l) return { ok: false, ma: "luot" };
        if (l.ketQua) return { ok: true, cu: true, ketQua: l.ketQua };
        if (l.traLoi.length < l.cau.length) return { ok: false, ma: "chua_xong", luot: ttJson(l) };
        const goc2 = l.cau.map((c, i) => ({ c, t: l.traLoi[i] })).filter(x => !x.c.hoiLai), n = goc2.length, d = goc2.filter(x => x.t.dung).length;
        // TC_D34B sửa (như SQL tc_d34b): tối đa 3 / câu − 3 × sai; 0 → t0 không trừ, t0 → a vào khoảng (a − t0) / tối đa nào trừ 1, sau a = 0
        const ty = n ? Math.floor(100 * d / n) : 0, gio = ttGio(l), T = gio.a, G = gio.t0, dungGiay = l.traLoi.reduce((a, t) => a + t.giay, 0);
        const toiDa = 3 * n, tru = window.KC_GIO_BAI.truSai(toiDa, n) * (n - d), truocGio = Math.max(0, toiDa - tru);
        const tongKc = window.KC_GIO_BAI.kcSauGio(truocGio, toiDa, dungGiay, G, T);
        l.trangThai = "xong";
        l.ketQua = { soCauGoc: n, dungGoc: d, tyLe: ty, khoan: [{ ma: "toi_da", kc: toiDa }, { ma: "sai", so: n - d, kc: -Math.min(tru, toiDa) },
          { ma: "thoi_gian", giay: Math.round(dungGiay * 10) / 10, giayTong: T, giayGioi: G, kc: tongKc - truocGio }], giayTong: T, giayGioi: G, gio, giayDaDung: Math.round(dungGiay * 10) / 10,
          tongKc, kc: tongKc, vang: 0, catTran: false, daNhanHomNay: tongKc, tranNgay: 600, khongPhaiBe: false, tienBo: d, thuocMoi: 0 };
        return { ok: true, cu: false, ketQua: l.ketQua };
      },
      _ttThu(soSai) { ttGia.luot.forEach(x => { if (x.trangThai === "dang") x.trangThai = "bo"; }); return ttJson(ttTaoLuot(soSai || 2)); }
    };
    let khoGia = null;
    const ttGia = { daTra: [], denLuc: 0, luot: [], so: 0 };
    function ttDao(q) { const hv = q.da.map((_, i) => i); if (q.da.length > 2) { for (let i = hv.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [hv[i], hv[j]] = [hv[j], hv[i]]; } if (hv.every((v, i) => v === i)) hv.push(hv.shift()); } return hv; }
    function ttTaoLuot(soSai) {
      const ds = TT_BO.slice().sort(() => Math.random() - 0.5).slice(0, 6);
      const l = { id: "gia-" + (++ttGia.so), cheDo: "on_sau_tran", trangThai: "dang", cau: ds.map(q => ({ q, hv: ttDao(q), hoiLai: false })), traLoi: [], ketQua: null, soSai };
      ttGia.luot.push(l); return l;
    }
    function ttCau(l) {
      const i = l.traLoi.length; if (i >= l.cau.length) return null;
      const c = l.cau[i], q = c.q;
      return { viTri: i, tong: l.cau.length, hoiLai: c.hoiLai, noiDung: q.nd, khuon: "trac_nghiem", muc: "de", mon: q.mon, monTen: q.mon === "toan" ? "Toán" : "Tiếng Anh",
        monBieuTuong: q.mon === "toan" ? "🔢" : "🔤", hinhChu: q.hc || "", hinh: "", amThanh: q.am || "", dapAn: c.hv.map(k => q.da[k]) };
    }
    // giờ cả bài như kc_tt_gio_bai (số mặc định, bé lớp 2, câu dễ): t0 = P90 bé giỏi; a = t0 + max((P90 khá − t0) / 0,3, (P90 TB − t0) / 0,5)
    function ttGio(l) { // module chung chung/gio_bai.js (bé giả lớp 2, câu dễ)
      return window.KC_GIO_BAI.tinh(l.cau.filter(c => !c.hoiLai).map(c => ({ noiDung: c.q.nd, dapAn: c.q.da, muc: "de", coHinh: !!c.q.hc })), 2);
    }
    function ttJson(l) {
      return { id: l.id, cheDo: l.cheDo, trangThai: l.trangThai, tong: l.cau.length, viTri: l.traLoi.length, soGoc: l.cau.filter(c => !c.hoiLai).length,
        daTraLoi: l.traLoi.map((t, i) => ({ dung: t.dung, hoiLai: l.cau[i].hoiLai })), cau: l.trangThai === "dang" ? ttCau(l) : null, ketQua: l.ketQua,
        giayTong: ttGio(l).a, giayGioi: ttGio(l).t0, giayDaDung: Math.round(l.traLoi.reduce((a, t) => a + t.giay, 0) * 10) / 10,
        kcToiDa: 3 * l.cau.filter(c => !c.hoiLai).length, truMoiSai: window.KC_GIO_BAI.truSai(3 * l.cau.filter(c => !c.hoiLai).length, l.cau.filter(c => !c.hoiLai).length) };
    }
    return api;
  }

  // TC_D34B: bộ câu mẫu cho ôn sau trận giả (kt: kiến thức, để câu hỏi lại cùng kiến thức)
  const TT_BO = [
    { kt: "c7x8", mon: "toan", nd: "7 × 8 = ?", da: ["56", "54", "48", "63"], dung: 0, lg: "7 × 8 = 56 (bảy tám năm mươi sáu)." },
    { kt: "c7x8", mon: "toan", nd: "56 : 7 = ?", da: ["8", "7", "9", "6"], dung: 0, lg: "Vì 7 × 8 = 56 nên 56 : 7 = 8." },
    { kt: "c9x6", mon: "toan", nd: "9 × 6 = ?", da: ["54", "56", "45", "63"], dung: 0, lg: "9 × 6 = 54." },
    { kt: "cv", mon: "toan", nd: "Hình nào có 4 cạnh bằng nhau và 4 góc vuông?", da: ["Hình vuông", "Hình tam giác", "Hình tròn", "Hình chữ nhật dài"], dung: 0, lg: "Hình vuông có 4 cạnh bằng nhau và 4 góc vuông." },
    { kt: "cat", mon: "tieng_anh", nd: "Con mèo trong tiếng Anh là gì?", hc: "🐱", am: "doc:en:cat", da: ["cat", "dog", "cow", "bird"], dung: 0, lg: "cat = con mèo." },
    { kt: "cat", mon: "tieng_anh", nd: "\"cat\" nghĩa là gì?", da: ["Con mèo", "Con chó", "Con gà", "Con cá"], dung: 0, lg: "cat = con mèo." },
    { kt: "apple", mon: "tieng_anh", nd: "Quả táo trong tiếng Anh là gì?", hc: "🍎", am: "doc:en:apple", da: ["apple", "banana", "orange", "grape"], dung: 0, lg: "apple = quả táo." },
    { kt: "c100", mon: "toan", nd: "Số liền sau của 99 là số nào?", da: ["100", "98", "90", "101"], dung: 0, lg: "99 + 1 = 100." },
    { kt: "dsai", mon: "toan", nd: "Đúng hay sai: 5 + 5 = 11", da: ["Đúng", "Sai"], dung: 1, lg: "5 + 5 = 10, nên câu này sai." }
  ];

  goc.KC_DT_MAY_CHU = { taoMayChuGia, napBoSinh };
})(typeof window !== "undefined" ? window : globalThis);
// 30/10/2026 17:30 - BƯỚC: TC_D06C1; 04/11/2026 - TC_D06C2a (quái hung dữ); 04/11/2026 23:xx - TC_D06C2b (nông dân đánh quái)
// 05/11/2026 - BƯỚC: TC_D06C2d (phaHuy: phá hủy công trình đã xong của bé)
// 05/11/2026 - BƯỚC: TC_D06C2g (trụ phòng thủ: truCau / truKhai / truLuot / truTra / truRut; máu Thủ lĩnh sau trận quái)
// 06/11/2026 - BƯỚC: TC_D06C2h (truBan: trụ tự bắn nông dân; truKhai(..., dv): nông dân vào trận với trụ; ct.ban: phát bắn gần nhất)
// 06/11/2026 - BƯỚC: TC_D06C4 (quaiThang: quái rơi đồ vào kho / túi đồ; bangRoiDo)
// 06/11/2026 - BƯỚC: TC_D06C5 (nhatDo cầm trên tay, catDo, nongDanMienPhi)
// 08/11/2026 - BƯỚC: TC_D06C7b (cauKho, danhKhai: mọi công trình bị bé khác đánh sập; rào sụp tính lại lãnh địa; bảo hộ = vòng quanh Lều)
// 07/11/2026 23:5x - BƯỚC: TC_D06C7a (lanhDia mọi bé, quái không đứng trên cổng)
// 08/11/2026 16:xx - BƯỚC: TC_D06C7e (muaCau kèm câu bé chọn; suaCt bằng tài nguyên + nông dân sửa ct.sua; danhKhai hỏi câu bé chọn trước)
// 08/11/2026 22:xx - BƯỚC: TC_D06C7c (phaHuy nhận Lều của chủ: hoàn hàng sinh, be.doiLeu; Lều dựng lại không tặng nông dân đầu)
// 09/11/2026 - BƯỚC: TC_D06E (doiCau: bé đổi từng câu của công trình bằng thư viện câu hỏi)
// 11/11/2026 - BƯỚC: KC_06B2 (kho: câu kho giả cho trận quái, máy chủ giả chấm)
// 12/11/2026 - BƯỚC: KC_06B3 (truLuot kèm số trận + mã kiểm câu; truTra tự chấm câu phòng thủ theo mã câu)
// 20/11/2026 - BƯỚC: TC_D34B (ôn sau trận giả: ttOnTao / ttLuotDang / ttTraLoi / ttKetThuc, _ttThu); sửa 12:xx: đồng hồ + luật 💎 mới
// 26/11/2026 - BƯỚC: TC_D06D6b (vutDo: giao lấy tài nguyên khác thì vứt đồ rơi đang cầm)
// 26/11/2026 - BƯỚC: TC_D05C0b2 (thuLinhVung: tộc / giới / đời Thủ lĩnh các bé cùng vùng)
// 27/11/2026 - BƯỚC: TC_D34D (ttOnBo: bé bỏ lượt ôn sau trận, Để sau / ✕)
// 02/12/2026 - BƯỚC: TC_D12C4a (lenhQuan: lệnh nhiều lính một lần, tốc độ riêng trong lệnh; lính soi sáng theo tầm nhìn loại)
// 02/12/2026 - BƯỚC: TC_D12C4b (mauQuan, lính giữ / đánh quái, lệnh tien_danh)
// 03/12/2026 - BƯỚC: TC_D12C4d1 (máy chủ giả: tqDanh / tqVao / tqRut / tqPhep / tqXem (quân đánh quân); lính soi sương theo quan.loai.tamNhin như SQL)
// 03/12/2026 - BƯỚC: TC_D12C4d2 (máy chủ giả: tqDanhCt / tqCau / tqTl: lính đánh công trình, câu phòng thủ, công trình sụp)
// 04/12/2026 21:46 - BƯỚC: TC_D12C4d3 (máy chủ giả: quaiChuyenKhoa chuyển khoá quái khi lính dẫn đầu rời trận còn sống)
// 05/12/2026 09:12 - BƯỚC: TC_D12C4e2 (máy chủ giả: mauPheDs / chonMauPhe độc quyền theo vùng)
// 05/12/2026 13:49 - BƯỚC: TC_D12C4f (máy chủ giả tq: ghiChet giữa trận, chotTatCa, bỏ trễ 3s trong xem, layQuanh + rut + danh + danhCt chốt trận ngay)
// 09/12/2026 08:32 - BƯỚC: TC_D12C5b3 (móc opt.thachDau: RAM, không mọc lại, tổ đội cùng đội, đánh Lều, sự kiện Vinh quang, datCanCu / loaiBen)
// 16/12/2026 10:41 - BƯỚC: TC_D12C5b3 (tq.them chốt vị trí & xoá lệnh đi cũ của đơn vị khi vào trận Thách đấu)
// 16/12/2026 17:23 - BƯỚC: TC_D12D2 (mở suongCua/sucChua/toiLuc/laQuan, cache nhoDuong, apSatTranTd & lọc keoO theo đường đi ở Thách đấu)
// 16/12/2026 21:25 - BƯỚC: TC_D12C5b4 (tq.danh / TD tq.danhCt nhận Thủ lĩnh, Thủ lĩnh thua về Lều nghỉ, phepHuAnh mặc định 0.8)
// 29/12/2026 10:50 - BƯỚC: TC_D12C5e (vá lỗi làm tròn float8 ULP trong tinhXay bằng bước thời gian buocMs, đồng bộ SQL kc_dt_tinh_xay)
// 29/12/2026 16:19 - BƯỚC: TC_D12C5e2 (Cố vấn phòng thủ Thung Lũng 4 đời: nangCoVan, datCoVanTl, tinhCoVan, hoàn tài nguyên khi phá Lều, dieuQuanCoVanTl gọi trực tiếp KC_DT_CO_VAN)
// 31/12/2026 13:04 - BƯỚC: TC_DV2 (đợt 2: nguoi() cho phép thay_hoi_mau nhipDanh = 0 làm mục tiêu xa = 1; vao() chặn nhipDanh <= 0; apSatTranTd bỏ qua nhip <= 0)
