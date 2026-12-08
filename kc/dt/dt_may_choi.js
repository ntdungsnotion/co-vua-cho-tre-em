// ================================================================
// FILE: dt/dt_may_choi.js
// CHỨC NĂNG: BỘ NÃO MÁY TỰ CHƠI (Computer AI) cho trận thời gian thực 2-8 bên (TC_D12D;
//            đặc tả repo_rieng dau_truong_tri_thuc/dac_ta_may_choi.md bản 1.0;
//            dac_ta_quan.md mục 11; dac_ta_chien_dau_tgt.md mục 2, 4, 7).
//            - Điều phối đầy đủ chu trình AOE cho các bên Computer (3 bậc de | vua | kho):
//                1) Kinh tế: mua nông dân, chống nghẽn Nhà ở sớm, chia dân khai thác 5 nguồn,
//                   chuyển sang xây Ruộng khi bụi quả vơi, dựng Kho sát mỏ xa, cân đối lại dân.
//                2) Quy hoạch xây dựng: tìm ô xoắn ốc chừa hành lang đi lại quanh căn cứ, mở
//                   Trại bộ binh -> Bãi tập bắn -> Chuồng ngựa -> Trụ tên / Trạm Xá / Học viện / Đền thờ.
//                3) Huấn luyện & khắc chế: ghi nhớ tình báo quân địch nhìn thấy để sinh binh chủng
//                   khắc chế (Cung khắc Bộ, Kị khắc Cung, Bộ khắc Kị), nâng cấp quân & bản đồ đồng đội.
//                4) Chiến thuật điều quân: báo động phòng thủ căn cứ, trinh sát mở sương mù, giữ Thánh vật,
//                   tập hợp đủ đội mới tổng công kích (kèm vòng chỉ huy Thủ lĩnh), rút quân yếu máu về
//                   gần thầy hồi máu và đọc kinh cảm hoá ở bậc Khó.
//                5) Hỏi đáp tung phép: suy nghĩ theo bậc độ khó khi mở cửa sổ Công / Thủ, áp đúng xác suất.
//            - RÀNG BUỘC CÔNG BẰNG & TẤT ĐỊNH:
//                + Tuyệt đối KHÔNG dùng Math.random, Date.now, performance.now (chỉ dùng xorshift32).
//                + Tuyệt đối KHÔNG sửa trực tiếp trạng thái tran.tt; chỉ phát lệnh chuẩn vào tran.guiSuKien.
//                + Tuyệt đối KHÔNG nhìn xuyên sương mù: đơn vị địch chỉ thấy ở ô sáng (mucO === 2),
//                  công trình địch chỉ ghi nhớ sau khi đã từng nằm trong ô sáng (mucO === 2),
//                  mỏ tài nguyên chỉ khai thác ở ô đã mở (mucO >= 1).
// BƯỚC: TC_D12D - NGÀY: 08/12/2026 11:47
// ================================================================
(function (goc) {
  "use strict";

  const so = (v, md) => (typeof v === "number" && isFinite(v) ? v : md);
  const nguyen = (v, md) => Math.floor(so(v, md));
  const r0 = x => Math.floor(x + 0.5);

  const LOAI_QUAN_CHIEN_DAU = ["bo_binh", "cung_binh", "ki_binh", "xe_pha_cua", "xe_ban_da"];
  const NHA_SINH_CUA_LOAI = {
    bo_binh: "trai_bo_binh",
    cung_binh: "bai_tap_ban",
    ki_binh: "chuong_ngua",
    xe_pha_cua: "xuong_cong_thanh",
    xe_ban_da: "xuong_cong_thanh",
    thay_hoi_mau: "tram_xa"
  };
  const KHO_CUA_TAI_NGUYEN = {
    go: "kho_go",
    da: "kho_da",
    vang: "kho_vang",
    sat: "choi_mo",
    luong_thuc: "vua_luong_thuc"
  };

  function layPhuThuoc() {
    if (!goc.KC_DT_LUOI && typeof require === "function") require("./dt_luoi.js");
    const L = goc.KC_DT_LUOI || null;
    const BD = goc.KC_DT_BAN_DO_TRAN || (typeof require === "function" ? require("./dt_ban_do_tran.js") : null);
    const NS = goc.KC_DT_NHA_SINH || (typeof require === "function" ? require("./dt_nha_sinh.js") : null);
    return { L, BD, NS };
  }

  function cauHinhBac(chMay, doKho) {
    const macDinh = {
      de: {
        chuKyTick: 35, lenhMoiChuKy: 2, danMucTieu: 7, quanCongToiThieu: 3, capQuanToiDa: 1,
        xacSuatDung: 0.42, nghiCauGiay: [7, 11], heSoTaiNguyenDau: 1.0,
        khacChe: false, xayMoRong: false, rutYeuMau: false, dungCamHoa: false
      },
      vua: {
        chuKyTick: 20, lenhMoiChuKy: 3, danMucTieu: 10, quanCongToiThieu: 5, capQuanToiDa: 2,
        xacSuatDung: 0.60, nghiCauGiay: [6, 9], heSoTaiNguyenDau: 1.0,
        khacChe: false, xayMoRong: true, rutYeuMau: false, dungCamHoa: false
      },
      kho: {
        chuKyTick: 10, lenhMoiChuKy: 6, danMucTieu: 13, quanCongToiThieu: 7, capQuanToiDa: 3,
        xacSuatDung: 0.80, nghiCauGiay: [3, 5], heSoTaiNguyenDau: 1.0,
        khacChe: true, xayMoRong: true, rutYeuMau: true, dungCamHoa: true
      }
    };
    const ma = ["de", "vua", "kho"].includes(doKho)
      ? doKho
      : (["de", "vua", "kho"].includes(chMay && chMay.macDinhDoKho) ? chMay.macDinhDoKho : "vua");
    const gocBac = macDinh[ma];
    const tuJson = (chMay && chMay.bac && chMay.bac[ma]) || {};
    return {
      ma,
      chuKyTick: Math.max(4, nguyen(tuJson.chuKyTick, gocBac.chuKyTick)),
      lenhMoiChuKy: Math.max(1, nguyen(tuJson.lenhMoiChuKy, gocBac.lenhMoiChuKy)),
      danMucTieu: Math.max(3, nguyen(tuJson.danMucTieu, gocBac.danMucTieu)),
      quanCongToiThieu: Math.max(1, nguyen(tuJson.quanCongToiThieu, gocBac.quanCongToiThieu)),
      capQuanToiDa: Math.min(3, Math.max(1, nguyen(tuJson.capQuanToiDa, gocBac.capQuanToiDa))),
      xacSuatDung: Math.min(1, Math.max(0, so(tuJson.xacSuatDung, gocBac.xacSuatDung))),
      nghiCauGiay: Array.isArray(tuJson.nghiCauGiay) && tuJson.nghiCauGiay.length >= 2
        ? [Math.max(0.5, so(tuJson.nghiCauGiay[0], gocBac.nghiCauGiay[0])), Math.max(0.5, so(tuJson.nghiCauGiay[1], gocBac.nghiCauGiay[1]))]
        : gocBac.nghiCauGiay.slice(),
      heSoTaiNguyenDau: Math.max(0.2, so(tuJson.heSoTaiNguyenDau, gocBac.heSoTaiNguyenDau)),
      khacChe: typeof tuJson.khacChe === "boolean" ? tuJson.khacChe : gocBac.khacChe,
      xayMoRong: typeof tuJson.xayMoRong === "boolean" ? tuJson.xayMoRong : gocBac.xayMoRong,
      rutYeuMau: typeof tuJson.rutYeuMau === "boolean" ? tuJson.rutYeuMau : gocBac.rutYeuMau,
      dungCamHoa: typeof tuJson.dungCamHoa === "boolean" ? tuJson.dungCamHoa : gocBac.dungCamHoa
    };
  }

  function duGia(kho, gia) {
    if (!gia) return true;
    const ks = Object.keys(gia);
    for (let i = 0; i < ks.length; i++) {
      const k = ks[i];
      if (gia[k] > 0 && (kho[k] || 0) < gia[k]) return false;
    }
    return true;
  }

  function truTamKho(kho, gia) {
    if (!gia) return;
    const ks = Object.keys(gia);
    for (let i = 0; i < ks.length; i++) {
      const k = ks[i];
      if (gia[k] > 0) kho[k] = Math.max(0, (kho[k] || 0) - gia[k]);
    }
  }

  // Tạo bộ điều khiển cho MỘT bên Computer
  function taoBen(tran, tuyChon, chChung, chTranDau) {
    const { L, BD, NS } = layPhuThuoc();
    if (!tran || !tran.tt || !L || !BD) throw new Error("Thiếu đối tượng trận hoặc module phụ thuộc cho dt_may_choi.js");

    const tt = tran.tt;
    const Q = tran.Q;
    const kinhTe = tran.kinhTe;
    const tamNhin = tran.tamNhin;
    const DON_VI_O = BD.DON_VI_O;
    const isqrt = BD.isqrt;

    const tc = tuyChon || {};
    const benId = tc.benId != null ? tc.benId : 2;
    const ch = chChung || {};
    const td = chTranDau || {};
    const chTran = td.tran || {};
    const chKt = chTran.kinhTe || {};
    const chMay = td.may || {};

    const benGoc = tt.dsBen.find(b => b.id === benId);
    if (!benGoc) throw new Error("Không tìm thấy bên " + benId + " trong trận");

    const bac = cauHinhBac(chMay, tc.doKho || benGoc.doKhoMay);
    const nhipMs = tran.nhipMs();
    const tickTre = Math.max(0, nguyen(chTran.tickTre, 10));
    const toiDaDanLinh = Math.max(5, nguyen(chTran.toiDaDanLinh, 30));
    const banKinhXay = Math.max(5, nguyen(chMay.banKinhXay, 10));
    const banKinhBaoDong = Math.max(6, nguyen(chMay.banKinhBaoDong, 14));
    const khoangCachCanKho = Math.max(6, nguyen(chMay.khoangCachCanKho, 10));
    const ruongToiDa = Math.max(1, nguyen(chMay.ruongToiDa, 4));
    const duPhongSuatQuan = Math.max(4, nguyen(chMay.duPhongSuatQuan, 8));
    const nhoTinhBaoTick = Math.max(20, Math.floor((so(chMay.nhoTinhBaoGiay, 30) * 1000) / nhipMs));
    const nguongRutMau = Math.min(0.6, Math.max(0.1, so(chMay.nguongRutMau, 0.25)));
    const tyTrongChuan = Object.assign(
      { luong_thuc: 0.34, go: 0.30, vang: 0.20, da: 0.12, sat: 0.04 },
      chMay.tyTrongTaiNguyen || {}
    );

    const hatCoSo = (tc.hatGiong != null ? tc.hatGiong : (tt.hatGiong || 1)) >>> 0;
    const hatRieng = ((hatCoSo ^ Math.imul(benId + 23, 2654435761)) >>> 0) || 1;
    const rng = BD.taoRng(hatRieng);

    // Bộ nhớ nội bộ tất định của riêng bên Máy này (tuyệt đối không đọc thông tin nằm trong sương đen)
    const nhaDichDaThay = Object.create(null); // ctId -> { id, ben, loai, ox, oz, rong, sau }
    let tinhBao = { tick: -99999, bo_binh: 0, cung_binh: 0, ki_binh: 0, xe: 0, tong: 0 };
    const khoaXayDenTick = Object.create(null);  // loaiCt -> tick mở lại đặt móng
    const khoaCtDenTick = Object.create(null);   // ctId -> tick mở lại xếp sinh / nâng cấp
    const khoaLenhDvTick = Object.create(null);  // dvId -> tick mở lại điều quân
    let dangTongCong = false;
    let chiSoDiemTrinhSat = 0;
    let chuKyDem = 0;

    // Trạng thái nghĩ câu hỏi khi giao chiến
    let dangNghiCau = false;
    let chamCauTick = 0;
    let tiepHoiDapTick = 0;

    // Thống kê quyết định (phục vụ kiểm thử & chẩn đoán cân bằng)
    const tk = {
      tongLenh: 0,
      theoKieu: Object.create(null),
      xayTheoLoai: Object.create(null),
      sinhTheoLoai: Object.create(null),
      hoiDapTong: 0,
      hoiDapDung: 0,
      phepTung: 0
    };

    const tamX = Math.floor(tt.rong / 2);
    const tamZ = Math.floor(tt.cao / 2);
    const canCuOx = benGoc.canCu ? benGoc.canCu.ox : tamX;
    const canCuOz = benGoc.canCu ? benGoc.canCu.oz : tamZ;

    // Điểm tập kết quân: đứng trước căn cứ 4 ô hướng về tâm bản đồ
    const huongTamDx = tamX - canCuOx;
    const huongTamDz = tamZ - canCuOz;
    const doDaiTam = Math.max(1, isqrt(huongTamDx * huongTamDx + huongTamDz * huongTamDz));
    const tapKetGocOx = Math.max(2, Math.min(tt.rong - 3, canCuOx + r0((huongTamDx * 4) / doDaiTam)));
    const tapKetGocOz = Math.max(2, Math.min(tt.cao - 3, canCuOz + r0((huongTamDz * 4) / doDaiTam)));

    // Danh sách toạ độ trinh sát tính thuần từ hình học bản đồ & vị trí căn cứ mình (không đọc nhà địch / vùng ẩn)
    const dsDiemTrinhSat = (function taoDiemTrinhSat() {
      const ds = [];
      const kepO = (v, maxV) => Math.max(3, Math.min(maxV - 4, Math.floor(v)));
      // 1. Vòng 8 ô quanh căn cứ để mở hết các mỏ đá / vàng / sắt quanh nhà
      const vongNha = [[8, 0], [0, 8], [-8, 0], [0, -8], [6, 6], [-6, 6], [-6, -6], [6, -6]];
      for (let i = 0; i < vongNha.length; i++) {
        ds.push({ ox: kepO(canCuOx + vongNha[i][0], tt.rong), oz: kepO(canCuOz + vongNha[i][1], tt.cao), vongNha: true });
      }
      // 2. Khu vực giữa bản đồ và 4 hướng đối xứng căn cứ (nơi có mỏ tranh chấp, thánh vật và nhà các bên khác)
      const vx = canCuOx - tamX, vz = canCuOz - tamZ;
      ds.push({ ox: kepO(tamX + Math.floor(vx / 2), tt.rong), oz: kepO(tamZ + Math.floor(vz / 2), tt.cao) });
      ds.push({ ox: kepO(tamX, tt.rong), oz: kepO(tamZ, tt.cao) });
      ds.push({ ox: kepO(tamX - vz, tt.rong), oz: kepO(tamZ + vx, tt.cao) });
      ds.push({ ox: kepO(tamX + vz, tt.rong), oz: kepO(tamZ - vx, tt.cao) });
      ds.push({ ox: kepO(tamX - vx, tt.rong), oz: kepO(tamZ - vz, tt.cao) });
      // Thêm 4 góc vòng tròn bán kính căn cứ cho trận 3-8 bên
      const bk = Math.max(10, isqrt(vx * vx + vz * vz));
      for (let g = 0; g < 8; g++) {
        const g10 = g * 450;
        const ox = kepO(tamX + r0((bk * BD.cos10000(g10)) / 10000), tt.rong);
        const oz = kepO(tamZ + r0((bk * BD.sin10000(g10)) / 10000), tt.cao);
        ds.push({ ox, oz });
      }
      return ds;
    })();

    function timBen(id) {
      for (let i = 0; i < tt.dsBen.length; i++) if (tt.dsBen[i].id === id) return tt.dsBen[i];
      return null;
    }

    function cungDoi(aId, bId) {
      if (aId === bId) return true;
      const a = timBen(aId), b = timBen(bId);
      return !!(a && b && a.doi === b.doi);
    }

    function kcBinhPhuongO(x1, z1, x2, z2) {
      const dx = x1 - x2, dz = z1 - z2;
      return dx * dx + dz * dz;
    }

    // Kiểm tra bên Máy có ĐANG NHÌN THẤY TRỰC TIẾP (ô sáng mucO === 2) công trình c hay không
    function thayTrucTiepCt(c) {
      for (let dz = 0; dz < c.sau; dz++) {
        for (let dx = 0; dx < c.rong; dx++) {
          if (tamNhin.thayO(benId, c.ox + dx, c.oz + dz)) return true;
        }
      }
      return false;
    }

    // Thu thập bức tranh chiến trường hợp lệ dưới sương mù hiện tại của bên Máy
    function quanSat(tick) {
      const ben = timBen(benId);
      const danTa = [];
      const linhChienTa = [];
      const trinhSatTa = [];
      const thayTa = [];
      let thuLinhTa = null;

      const ctTa = [];
      const ctTaTheoLoai = Object.create(null);
      let nhaChinh = null;

      const dichThay = []; // Chỉ đơn vị địch đang ở ô sáng (mucO === 2)
      let demBo = 0, demCung = 0, demKi = 0, demXe = 0;

      for (let i = 0; i < tt.dsDonVi.length; i++) {
        const u = tt.dsDonVi[i];
        if (u.hp <= 0) continue;
        if (u.ben === benId) {
          if (u.loai === "nong_dan") danTa.push(u);
          else if (u.loai === "thu_linh") thuLinhTa = u;
          else if (u.loai === "thay_hoi_mau") thayTa.push(u);
          else if (u.loai === "ki_binh" && u.bienThe === "trinh_sat") trinhSatTa.push(u);
          else if (LOAI_QUAN_CHIEN_DAU.includes(u.loai)) linhChienTa.push(u);
        } else if (!cungDoi(benId, u.ben)) {
          // RÀNG BUỘC SƯƠNG MÙ: đơn vị địch chỉ thấy khi đứng trên ô đang SÁNG (mucO === 2)
          if (tamNhin.thayO(benId, u.ox, u.oz)) {
            dichThay.push(u);
            if (u.loai === "bo_binh") demBo++;
            else if (u.loai === "cung_binh") demCung++;
            else if (u.loai === "ki_binh") demKi++;
            else if (u.loai === "xe_pha_cua" || u.loai === "xe_ban_da") demXe++;
          }
        }
      }

      const tongQuanDichThay = demBo + demCung + demKi + demXe;
      if (tongQuanDichThay > 0) {
        tinhBao = { tick, bo_binh: demBo, cung_binh: demCung, ki_binh: demKi, xe: demXe, tong: tongQuanDichThay };
      }

      // Cập nhật sổ nhớ công trình: công trình ta biết hết; công trình địch CHỈ ghi nhớ khi đã lọt vào ô SÁNG (mucO === 2)
      for (let i = 0; i < tt.dsCongTrinh.length; i++) {
        const c = tt.dsCongTrinh[i];
        if (c.ben === benId) {
          if (c.hp <= 0) continue;
          ctTa.push(c);
          if (!ctTaTheoLoai[c.loai]) ctTaTheoLoai[c.loai] = [];
          ctTaTheoLoai[c.loai].push(c);
          if (c.loai === "leu" && c.xong && !nhaChinh) nhaChinh = c;
        } else if (!cungDoi(benId, c.ben)) {
          if (c.hp <= 0) {
            if (nhaDichDaThay[c.id] && thayTrucTiepCt(c)) delete nhaDichDaThay[c.id];
          } else if (thayTrucTiepCt(c)) {
            nhaDichDaThay[c.id] = { id: c.id, ben: c.ben, loai: c.loai, ox: c.ox, oz: c.oz, rong: c.rong, sau: c.sau };
          }
        }
      }

      // Xoá công trình địch trong sổ nhớ nếu ô đó hiện đang sáng mà công trình đã sập
      const dsIdNho = Object.keys(nhaDichDaThay);
      const nhaDichBiet = [];
      for (let i = 0; i < dsIdNho.length; i++) {
        const nho = nhaDichDaThay[dsIdNho[i]];
        const ctThat = tt.dsCongTrinh.find(x => x.id === nho.id);
        if (!ctThat || ctThat.hp <= 0) {
          if (tamNhin.thayO(benId, nho.ox, nho.oz)) {
            delete nhaDichDaThay[nho.id];
            continue;
          }
        }
        // Nếu công trình địch bị cảm hoá về cùng đội mình thì bỏ khỏi mục tiêu địch
        if (ctThat && cungDoi(benId, ctThat.ben)) {
          delete nhaDichDaThay[nho.id];
          continue;
        }
        nhaDichBiet.push(nho);
      }

      // Nguồn tài nguyên đã khám phá (mucO >= 1) và còn trữ lượng
      const nguonTheoLoai = { luong_thuc: [], go: [], da: [], vang: [], sat: [] };
      for (let i = 0; i < tt.dsNguon.length; i++) {
        const ng = tt.dsNguon[i];
        if (ng.truLuong <= 0) continue;
        if (!tamNhin.daKhamPhaO(benId, ng.ox, ng.oz)) continue;
        if (nguonTheoLoai[ng.taiNguyen]) nguonTheoLoai[ng.taiNguyen].push(ng);
      }

      return {
        ben,
        nhaChinh,
        ctTa,
        ctTaTheoLoai,
        danTa,
        linhChienTa,
        trinhSatTa,
        thayTa,
        thuLinhTa,
        dichThay,
        nhaDichBiet,
        nguonTheoLoai
      };
    }

    // Kiểm tra vị trí (ox, oz) có đặt được móng công trình cỡ (w, h) có chừa hành lang di chuyển không
    function oHopLeDeXay(ox, oz, w, h, chuaHanhLang, boQuaKhamPha) {
      if (ox < 1 || oz < 1 || ox + w >= tt.rong - 1 || oz + h >= tt.cao - 1) return false;
      for (let dz = 0; dz < h; dz++) {
        for (let dx = 0; dx < w; dx++) {
          const x = ox + dx, z = oz + dz;
          if (!boQuaKhamPha && !tamNhin.daKhamPhaO(benId, x, z)) return false;
          if (!L.diDuoc(tt.luoi, x, z)) return false;
        }
      }
      const dem = chuaHanhLang ? 1 : 0;
      for (let i = 0; i < tt.dsCongTrinh.length; i++) {
        const c = tt.dsCongTrinh[i];
        if (c.hp <= 0) continue;
        // Chỉ cho phép đặt khi chưa biết công trình địch trong sương? Ta đã kiểm daKhamPhaO ở trên.
        const d = (c.loai === "ruong" && !chuaHanhLang) ? 0 : dem;
        if (ox < c.ox + c.rong + d && ox + w + d > c.ox && oz < c.oz + c.sau + d && oz + h + d > c.oz) {
          return false;
        }
      }
      // Tránh đè sát mỏ tài nguyên đang còn trữ lượng
      for (let i = 0; i < tt.dsNguon.length; i++) {
        const ng = tt.dsNguon[i];
        if (ng.truLuong <= 0) continue;
        if (ng.ox >= ox && ng.ox < ox + w && ng.oz >= oz && ng.oz < oz + h) return false;
      }
      return true;
    }

    function timViTriXay(loaiCt, tamTimOx, tamTimOz, bkToiDa) {
      const m = kinhTe.mauCongTrinh(loaiCt);
      if (!m) return null;
      const w = m.rong, h = m.sau;
      const gx = Math.floor(tamTimOx), gz = Math.floor(tamTimOz);
      const R = Math.max(4, bkToiDa || banKinhXay);
      const laRuong = loaiCt === "ruong";
      // Thử có hành lang 1 ô trước để đường đi thông thoáng; nếu chật mới hạ xuống sát cạnh cho ruộng
      const cacCheDo = laRuong ? [true, false] : [true];
      for (let cd = 0; cd < cacCheDo.length; cd++) {
        const hanhLang = cacCheDo[cd];
        for (let r = 2; r <= R; r++) {
          for (let dz = -r; dz <= r; dz++) {
            for (let dx = -r; dx <= r; dx++) {
              if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
              const ox = gx + dx - Math.floor(w / 2);
              const oz = gz + dz - Math.floor(h / 2);
              if (oHopLeDeXay(ox, oz, w, h, hanhLang, false)) {
                return { ox, oz };
              }
            }
          }
        }
      }
      return null;
    }

    function chonNongDanGan(dsDan, ox, oz, soNguoi, chiLayRanh) {
      const ungVien = [];
      for (let i = 0; i < dsDan.length; i++) {
        const u = dsDan[i];
        const ranh = !u.viec && !u.lenh;
        if (chiLayRanh && !ranh) continue;
        // Không giật nông dân đang xây dở nhà khác
        if (u.viec && u.viec.kieu === "xay") continue;
        ungVien.push({ u, ranh: ranh ? 0 : 1, d2: kcBinhPhuongO(u.ox, u.oz, ox, oz) });
      }
      ungVien.sort((a, b) => (a.ranh - b.ranh) || (a.d2 - b.d2) || (a.u.id - b.u.id));
      const kq = [];
      for (let i = 0; i < ungVien.length && kq.length < soNguoi; i++) kq.push(ungVien[i].u.id);
      return kq;
    }

    function demSoCt(qs, loaiCt, chiDaXong) {
      const ds = qs.ctTaTheoLoai[loaiCt] || [];
      if (!chiDaXong) return ds.length;
      let d = 0;
      for (let i = 0; i < ds.length; i++) if (ds[i].xong) d++;
      return d;
    }

    function coTheXayThem(qs, loaiCt, tick, khoTam) {
      if (khoaXayDenTick[loaiCt] && tick < khoaXayDenTick[loaiCt]) return false;
      const m = kinhTe.mauCongTrinh(loaiCt);
      if (!m) return false;
      if (NS && !NS.moDuoc(m.moTu, qs.ben.thoiKy)) return false;
      if (m.canCo && demSoCt(qs, m.canCo, true) === 0) return false;
      const gh = NS ? NS.gioiHan(m, qs.ben.thoiKy) : (typeof m.gioiHan === "number" ? m.gioiHan : null);
      if (gh != null && demSoCt(qs, loaiCt, false) >= gh) return false;
      return duGia(khoTam, m.gia);
    }

    // Xác định loại quân ưu tiên huấn luyện theo tình báo & bậc độ khó
    function bangTrongSoQuan(qs, tick) {
      const coTraiBo = demSoCt(qs, "trai_bo_binh", true) > 0;
      const coBaiBan = demSoCt(qs, "bai_tap_ban", true) > 0;
      const coChuongNgua = demSoCt(qs, "chuong_ngua", true) > 0;
      const capKi = (qs.ben.capQuan && qs.ben.capQuan.ki_binh) || 1;

      const w = { bo_binh: coTraiBo ? 50 : 0, cung_binh: coBaiBan ? 45 : 0, ki_binh: (coChuongNgua && capKi >= 2) ? 20 : 0 };

      if (bac.khacChe && tinhBao.tong >= 2 && (tick - tinhBao.tick) <= nhoTinhBaoTick) {
        const tlBo = tinhBao.bo_binh / tinhBao.tong;
        const tlCung = tinhBao.cung_binh / tinhBao.tong;
        const tlKi = tinhBao.ki_binh / tinhBao.tong;
        if (tlBo >= 0.45 && coBaiBan) {
          // Cung binh khắc Bộ binh 1.5x
          w.cung_binh = 75;
          w.bo_binh = coTraiBo ? 20 : 0;
          w.ki_binh = (coChuongNgua && capKi >= 2) ? 5 : 0;
        } else if (tlCung >= 0.45) {
          // Kị binh khắc Cung binh 1.5x
          if (coChuongNgua && capKi >= 2) {
            w.ki_binh = 70;
            w.bo_binh = coTraiBo ? 20 : 0;
            w.cung_binh = coBaiBan ? 10 : 0;
          } else if (coTraiBo) {
            w.bo_binh = 65;
            w.cung_binh = coBaiBan ? 35 : 0;
          }
        } else if (tlKi >= 0.40 && coTraiBo) {
          // Bộ binh khắc Kị binh 1.5x
          w.bo_binh = 75;
          w.cung_binh = coBaiBan ? 20 : 0;
          w.ki_binh = 5;
        }
      }
      return w;
    }

    // Nhánh 5: xử lý trả lời câu hỏi & tung phép khi có cửa sổ giao chiến Công / Thủ (chỉ gọi layQs khi thật sự tung phép Công)
    function xuLyHoiDapGiaoChien(tick, layQs, phatLenh) {
      const vt = tran.vaiTro(benId);
      if (!vt) {
        dangNghiCau = false;
        return;
      }
      if (tick < tiepHoiDapTick) return;

      const chHd = td.hoiDap || {};
      const hanGiay = Math.max(3, so(chHd.hanGiay, 15));
      const hoiChieuGiay = Math.max(0.5, so(chHd.hoiChieuGiay, 3));

      if (!dangNghiCau) {
        const tMin = Math.min(bac.nghiCauGiay[0], bac.nghiCauGiay[1]);
        const tMax = Math.max(bac.nghiCauGiay[0], bac.nghiCauGiay[1]);
        const giayNghi = Math.min(hanGiay, tMin + rng.tiLe() * Math.max(0, tMax - tMin));
        dangNghiCau = true;
        chamCauTick = tick + Math.max(1, Math.floor((giayNghi * 1000) / nhipMs));
        return;
      }

      if (tick < chamCauTick) return;

      dangNghiCau = false;
      tiepHoiDapTick = tick + Math.max(1, Math.floor((hoiChieuGiay * 1000) / nhipMs));

      const dung = rng.tiLe() < bac.xacSuatDung;
      tk.hoiDapTong++;
      if (dung) tk.hoiDapDung++;

      if (vt === "cong") {
        if (!dung) return; // Luật 4.2: Công sai không bị phản phệ, không được phép
        const qs = layQs();
        let sx = 0, sz = 0, nDich = 0;
        let dongMinhMatMau = 0;
        const quanTa = qs.linhChienTa.concat(qs.thuLinhTa ? [qs.thuLinhTa] : []);
        for (let i = 0; i < quanTa.length; i++) {
          const u = quanTa[i];
          if (u.hp < u.toiDa * 0.7) dongMinhMatMau++;
        }
        for (let i = 0; i < qs.dichThay.length; i++) {
          const e = qs.dichThay[i];
          const ganTa = quanTa.some(u => kcBinhPhuongO(u.ox, u.oz, e.ox, e.oz) <= 64);
          if (ganTa) {
            sx += e.xm / DON_VI_O;
            sz += e.zm / DON_VI_O;
            nDich++;
          }
        }
        if (dongMinhMatMau >= 3 && rng.tiLe() < 0.45) {
          let tx = 0, tz = 0;
          for (let i = 0; i < quanTa.length; i++) { tx += quanTa[i].xm / DON_VI_O; tz += quanTa[i].zm / DON_VI_O; }
          const cx = quanTa.length ? tx / quanTa.length : canCuOx;
          const cz = quanTa.length ? tz / quanTa.length : canCuOz;
          phatLenh({ kieu: "phep", ben: benId, loaiPhep: "hoi_mau", tiLe: 0.25, phamVi: 6, x: cx, z: cz }, true);
          tk.phepTung++;
        } else if (nDich > 0 && (nDich >= 2 || rng.tiLe() < 0.6)) {
          phatLenh({ kieu: "phep", ben: benId, loaiPhep: "sat_thuong", satThuong: 35, phamVi: 3, x: sx / nDich, z: sz / nDich }, true);
          tk.phepTung++;
        } else {
          phatLenh({ kieu: "phep", ben: benId, loaiPhep: "tang_cong", heSo: 1.3, giay: 8 }, true);
          tk.phepTung++;
        }
      } else if (vt === "thu") {
        const chPt = td.phongThu || {};
        if (dung) {
          if (rng.tiLe() < so(chPt.xacSuatTang, 0.6)) {
            phatLenh({ kieu: "phep", ben: benId, loaiPhep: "tang_thu", tang: so(chPt.tang, 0.25), giay: so(chPt.giay, 8) }, true);
            tk.phepTung++;
          }
        } else if (rng.tiLe() < so(chPt.xacSuatXau, 0.3)) {
          phatLenh({ kieu: "phep", ben: benId, loaiPhep: "giam_thu", giam: so(chPt.giam, 0.15), giay: so(chPt.giayXau, 8) }, true);
        }
      }
    }

    // Thực hiện suy nghĩ ở tick hiện tại; trả danh sách sự kiện phát sinh ở tick này
    function quyetDinhTick(tuGui) {
      if (tran.ketQua()) return [];
      const ben = timBen(benId);
      if (!ben || ben.daLoai || ben.dauHang) return [];

      const tick = tran.tick();
      const dsRa = [];
      let conLenh = bac.lenhMoiChuKy;

      function phatLenh(sk, khongTinhTranChuKy) {
        if (!khongTinhTranChuKy && conLenh <= 0) return false;
        if (!khongTinhTranChuKy) conLenh--;
        if (tuGui !== false) tran.guiSuKien(sk);
        dsRa.push(sk);
        tk.tongLenh++;
        tk.theoKieu[sk.kieu] = (tk.theoKieu[sk.kieu] || 0) + 1;
        if (sk.kieu === "xay" && sk.loaiCt) tk.xayTheoLoai[sk.loaiCt] = (tk.xayTheoLoai[sk.loaiCt] || 0) + 1;
        if (sk.kieu === "xep_sinh" && sk.loaiDv) tk.sinhTheoLoai[sk.loaiDv] = (tk.sinhTheoLoai[sk.loaiDv] || 0) + (sk.soLuong || 1);
        return true;
      }

      // Kiểm hỏi đáp giao chiến mỗi 5 tick (0.5 giây) — chỉ quét bản đồ nếu thật sự tung phép Công
      let qs = null;
      const layQs = () => (qs || (qs = quanSat(tick)));
      if ((tick % 5) === (benId % 5)) {
        xuLyHoiDapGiaoChien(tick, layQs, phatLenh);
      }

      // Chu kỳ điều hành kinh tế & chiến thuật lệch pha theo benId
      if ((tick % bac.chuKyTick) !== (benId % bac.chuKyTick)) return dsRa;
      chuKyDem++;
      qs = layQs();

      // Kho tạm trong chu kỳ để không đặt 2 lệnh tiêu cùng một số tài nguyên đang trên đường tickTre
      const khoTam = Object.assign({}, ben.kho);
      const ncOx = qs.nhaChinh ? qs.nhaChinh.ox : canCuOx;
      const ncOz = qs.nhaChinh ? qs.nhaChinh.oz : canCuOz;

      // Đếm tổng suất hiện có + đang nằm trong hàng đợi sinh
      const suatHien = kinhTe.suatHienCo(benId);
      const gioiHanHien = kinhTe.gioiHanSuat(benId);
      let hangDan = 0, hangQuan = 0;
      for (let i = 0; i < qs.ctTa.length; i++) {
        const c = qs.ctTa[i];
        for (let j = 0; j < c.hangSinh.length; j++) {
          if (c.hangSinh[j].loai === "nong_dan") hangDan++;
          else hangQuan++;
        }
      }
      const tongSuatDuKien = suatHien + hangDan + hangQuan;
      const nhaODangXay = (qs.ctTaTheoLoai.nha_o || []).filter(c => !c.xong).length;
      const choOMoiNhaO = Math.max(1, nguyen(chKt.choONhaO, 3));
      const gioiHanDuKien = Math.min(toiDaDanLinh, gioiHanHien + nhaODangXay * choOMoiNhaO);

      // ============================================================
      // NHÁNH 1A: TIẾP SỨC MÓNG NHÀ ĐANG XÂY DỞ & CHỐNG KẸT NHÀ Ở
      // ============================================================
      for (let i = 0; i < qs.ctTa.length && conLenh > 0; i++) {
        const c = qs.ctTa[i];
        if (c.xong) continue;
        const soTho = qs.danTa.filter(u => u.viec && u.viec.kieu === "xay" && u.viec.ctId === c.id).length;
        if (soTho === 0 && qs.danTa.length > 0) {
          const tho = chonNongDanGan(qs.danTa, c.ox, c.oz, c.loai === "nha_o" ? 1 : 2, false);
          if (tho.length > 0) phatLenh({ kieu: "giao_xay", ben: benId, ctId: c.id, dsNongDanId: tho });
        }
      }

      // Đặt xây Nhà ở ngay trước khi kẹt suất
      if (conLenh > 0 && chKt.canNhaO !== false && gioiHanDuKien < toiDaDanLinh && tongSuatDuKien + 2 >= gioiHanDuKien) {
        if (coTheXayThem(qs, "nha_o", tick, khoTam) && qs.danTa.length > 0) {
          const vt = timViTriXay("nha_o", ncOx, ncOz, banKinhXay);
          const tho = vt ? chonNongDanGan(qs.danTa, vt.ox, vt.oz, 1, false) : [];
          if (vt && tho.length > 0) {
            const mNo = kinhTe.mauCongTrinh("nha_o");
            if (phatLenh({ kieu: "xay", ben: benId, loaiCt: "nha_o", ox: vt.ox, oz: vt.oz, dsNongDanId: tho })) {
              truTamKho(khoTam, mNo.gia);
              khoaXayDenTick.nha_o = tick + tickTre + 6;
            }
          }
        } else {
          // Chừa lại 30 gỗ cho Nhà ở để không tiêu hết gỗ vào việc khác làm kẹt dân số
          khoTam.go = Math.max(0, (khoTam.go || 0) - 30);
        }
      }

      // Mua nông dân đều đặn ở Nhà chính (giữ hàng đợi <= 2 để không giam lương thực)
      const mucTieuDanThuc = Math.min(bac.danMucTieu, Math.max(3, toiDaDanLinh - duPhongSuatQuan));
      if (
        conLenh > 0 &&
        qs.nhaChinh &&
        (!khoaCtDenTick[qs.nhaChinh.id] || tick >= khoaCtDenTick[qs.nhaChinh.id]) &&
        qs.nhaChinh.hangSinh.length < 2 &&
        (qs.danTa.length + hangDan) < mucTieuDanThuc &&
        tongSuatDuKien < toiDaDanLinh
      ) {
        const giaDan = (chKt.nhaChinh && chKt.nhaChinh.sinhDan && chKt.nhaChinh.sinhDan.gia) || { luong_thuc: 25 };
        if (duGia(khoTam, giaDan)) {
          if (phatLenh({ kieu: "xep_sinh", ben: benId, ctId: qs.nhaChinh.id, loaiDv: "nong_dan", soLuong: 1 })) {
            truTamKho(khoTam, giaDan);
            khoaCtDenTick[qs.nhaChinh.id] = tick + tickTre + 3;
          }
        }
      }

      // ============================================================
      // NHÁNH 2: QUY HOẠCH XÂY DỰNG CÔNG TRÌNH QUÂN SỰ / KINH TẾ / VINH QUANG
      // ============================================================
      if (conLenh > 0 && qs.danTa.length > 0) {
        const dsRuongCon = (qs.ctTaTheoLoai.ruong || []).filter(r => !r.xong || r.truLuongRuong > 0);
        const soBuiQuaGan = qs.nguonTheoLoai.luong_thuc.filter(ng => kcBinhPhuongO(ng.ox, ng.oz, ncOx, ncOz) <= 196).length;
        const ruongToiDaBac = bac.ma === "de" ? Math.min(2, ruongToiDa) : ruongToiDa;
        const coDongDoi = !tt.danhTatCa && tt.dsBen.some(b => b.id !== benId && !b.daLoai && b.doi === ben.doi);
        const dangChoiVinhQuang = tran.trangThai ? (chTran.cheDoThang !== "chinh_phuc") : true;

        let ungVienXay = null;
        let tamXayOx = ncOx, tamXayOz = ncOz;

        if (demSoCt(qs, "trai_bo_binh", false) === 0 && qs.danTa.length >= 4) {
          ungVienXay = "trai_bo_binh";
        } else if ((soBuiQuaGan === 0 || (soBuiQuaGan <= 1 && qs.danTa.length >= 6)) && dsRuongCon.length < ruongToiDaBac) {
          ungVienXay = "ruong";
        } else if (demSoCt(qs, "bai_tap_ban", false) === 0 && demSoCt(qs, "trai_bo_binh", true) > 0 && qs.danTa.length >= 5) {
          ungVienXay = "bai_tap_ban";
        } else if (bac.xayMoRong && demSoCt(qs, "chuong_ngua", false) === 0 && qs.danTa.length >= 7) {
          ungVienXay = "chuong_ngua";
        } else if (bac.xayMoRong && demSoCt(qs, "tru_ten", false) < (bac.ma === "kho" ? 2 : 1) && qs.danTa.length >= 8) {
          ungVienXay = "tru_ten";
          tamXayOx = tapKetGocOx;
          tamXayOz = tapKetGocOz;
        } else if (bac.ma === "kho" && demSoCt(qs, "tram_xa", false) === 0 && demSoCt(qs, "trai_bo_binh", true) > 0 && qs.linhChienTa.length >= 7 && (khoTam.vang || 0) >= 180) {
          ungVienXay = "tram_xa";
        } else if (bac.xayMoRong && coDongDoi && !ben.nangCapBanDo && demSoCt(qs, "hoc_vien", false) === 0 && qs.danTa.length >= 9) {
          ungVienXay = "hoc_vien";
        } else if (bac.ma === "kho" && dangChoiVinhQuang && demSoCt(qs, "den_tho", false) === 0 && qs.danTa.length >= 11 && qs.linhChienTa.length >= 7 && (khoTam.go || 0) >= 240) {
          ungVienXay = "den_tho";
        }

        // Xây thêm Kho cất sát mỏ xa (hoặc khi kho hiện tại sắp đầy >= 90% sức chứa) ở bậc Vừa / Khó
        if (!ungVienXay && bac.xayMoRong) {
          const cacTnKho = ["go", "vang", "da", "luong_thuc"];
          for (let i = 0; i < cacTnKho.length; i++) {
            const tn = cacTnKho[i];
            const loaiKho = KHO_CUA_TAI_NGUYEN[tn];
            const sc = kinhTe.sucChua(benId, tn);
            const sapDay = sc > 0 && (ben.kho[tn] || 0) >= Math.floor(sc * 0.9);
            // Tìm dân đang khai thác tài nguyên này quá xa mọi chỗ nhận cất
            let moXa = null;
            for (let j = 0; j < qs.danTa.length; j++) {
              const nd = qs.danTa[j];
              if (nd.viec && nd.viec.kieu === "khai_thac") {
                const ng = tt.dsNguon.find(x => x.id === nd.viec.nguonId);
                if (ng && ng.taiNguyen === tn && kcBinhPhuongO(ng.ox, ng.oz, ncOx, ncOz) >= khoangCachCanKho * khoangCachCanKho) {
                  const daCoKhoGan = qs.ctTa.some(c => (c.loai === loaiKho || c.loai === "leu") && kcBinhPhuongO(c.ox, c.oz, ng.ox, ng.oz) <= 36);
                  if (!daCoKhoGan) { moXa = ng; break; }
                }
              }
            }
            if ((sapDay || moXa) && demSoCt(qs, loaiKho, false) < 2 && coTheXayThem(qs, loaiKho, tick, khoTam)) {
              ungVienXay = loaiKho;
              if (moXa) { tamXayOx = moXa.ox; tamXayOz = moXa.oz; }
              break;
            }
          }
        }

        if (ungVienXay && coTheXayThem(qs, ungVienXay, tick, khoTam)) {
          const vt = timViTriXay(ungVienXay, tamXayOx, tamXayOz, ungVienXay.startsWith("kho_") ? 6 : banKinhXay);
          const soTho = (ungVienXay === "ruong" || ungVienXay === "nha_o") ? 1 : (bac.ma === "kho" ? 2 : 1);
          const tho = vt ? chonNongDanGan(qs.danTa, vt.ox, vt.oz, soTho, false) : [];
          if (vt && tho.length > 0) {
            const mCt = kinhTe.mauCongTrinh(ungVienXay);
            if (phatLenh({ kieu: "xay", ben: benId, loaiCt: ungVienXay, ox: vt.ox, oz: vt.oz, dsNongDanId: tho })) {
              truTamKho(khoTam, mCt.gia);
              khoaXayDenTick[ungVienXay] = tick + tickTre + 10;
            }
          }
        }
      }

      // ============================================================
      // NHÁNH 1B: PHÂN BỔ NÔNG DÂN RẢNH & CÂN ĐỐI TÀI NGUYÊN
      // ============================================================
      if (conLenh > 0 && qs.danTa.length > 0) {
        const demDanTn = { luong_thuc: 0, go: 0, vang: 0, da: 0, sat: 0 };
        const danRanh = [];
        for (let i = 0; i < qs.danTa.length; i++) {
          const nd = qs.danTa[i];
          if (!nd.viec && !nd.lenh) {
            danRanh.push(nd);
          } else if (nd.viec) {
            if (nd.viec.kieu === "ruong") {
              demDanTn.luong_thuc++;
            } else if (nd.viec.kieu === "khai_thac") {
              const ng = tt.dsNguon.find(x => x.id === nd.viec.nguonId);
              if (ng && ng.truLuong > 0 && demDanTn[ng.taiNguyen] !== undefined) demDanTn[ng.taiNguyen]++;
              else danRanh.push(nd);
            }
          }
        }

        // Ở bậc Vừa / Khó, mỗi 6 chu kỳ rút bớt 1 dân ở tài nguyên quá dư (> 360) sang tài nguyên đang cạn (< 50)
        if (danRanh.length === 0 && bac.ma !== "de" && (chuKyDem % 6) === 0 && qs.danTa.length >= 6) {
          const dsTn = ["luong_thuc", "go", "vang", "da"];
          let tnDu = null, tnThieu = null;
          for (let i = 0; i < dsTn.length; i++) {
            const t = dsTn[i];
            if ((khoTam[t] || 0) >= 360 && demDanTn[t] >= 3) tnDu = t;
            if ((khoTam[t] || 0) < 50 && (qs.nguonTheoLoai[t].length > 0 || (t === "luong_thuc" && demSoCt(qs, "ruong", true) > 0))) tnThieu = t;
          }
          if (tnDu && tnThieu && tnDu !== tnThieu) {
            const ndChuyen = qs.danTa.find(nd => {
              if (!nd.viec || nd.viec.kieu !== "khai_thac") return false;
              const ng = tt.dsNguon.find(x => x.id === nd.viec.nguonId);
              return ng && ng.taiNguyen === tnDu;
            });
            if (ndChuyen) {
              danRanh.push(ndChuyen);
              demDanTn[tnDu]--;
            }
          }
        }

        // Xác định tỷ trọng mục tiêu theo giai đoạn
        const chuaCoQuan = demSoCt(qs, "trai_bo_binh", false) === 0;
        const canSat = bac.capQuanToiDa >= 3 && qs.linhChienTa.length >= 5 && qs.nguonTheoLoai.sat.length > 0;
        const tyTrong = chuaCoQuan
          ? { luong_thuc: 0.48, go: 0.44, vang: 0.04, da: 0.04, sat: 0 }
          : {
              luong_thuc: so(tyTrongChuan.luong_thuc, 0.34),
              go: so(tyTrongChuan.go, 0.30),
              vang: so(tyTrongChuan.vang, 0.20),
              da: so(tyTrongChuan.da, 0.12),
              sat: canSat ? Math.max(0.08, so(tyTrongChuan.sat, 0.04)) : 0
            };

        const ruongRanh = (qs.ctTaTheoLoai.ruong || []).filter(r => {
          if (!r.xong || r.truLuongRuong <= 0) return false;
          const soNguoiLam = qs.danTa.filter(u => u.viec && u.viec.kieu === "ruong" && u.viec.ctId === r.id).length;
          return soNguoiLam < 2;
        });

        for (let i = 0; i < danRanh.length && conLenh > 0; i++) {
          const nd = danRanh[i];
          // Chọn tài nguyên có (hiện tại / mục tiêu) thấp nhất mà đang có nguồn khả dụng
          const tongDangLam = Math.max(1, demDanTn.luong_thuc + demDanTn.go + demDanTn.vang + demDanTn.da + demDanTn.sat + 1);
          let tnChon = null, diemThieuMax = -999;
          const dsTn = ["luong_thuc", "go", "vang", "da", "sat"];
          for (let k = 0; k < dsTn.length; k++) {
            const t = dsTn[k];
            if (tyTrong[t] <= 0) continue;
            const coNguon = qs.nguonTheoLoai[t].length > 0 || (t === "luong_thuc" && ruongRanh.length > 0);
            if (!coNguon) continue;
            // Không gửi thêm dân vào kho đã đầy 100% sức chứa
            const sc = kinhTe.sucChua(benId, t);
            if (sc > 0 && (ben.kho[t] || 0) >= sc) continue;
            const mucTieuSoDan = tyTrong[t] * tongDangLam;
            const diemThieu = mucTieuSoDan - demDanTn[t] + ((khoTam[t] || 0) < 60 ? 0.6 : 0);
            if (diemThieu > diemThieuMax) {
              diemThieuMax = diemThieu;
              tnChon = t;
            }
          }

          if (!tnChon) {
            // Không còn nguồn đã mở nào -> cho nông dân đi mở vòng 8 ô quanh căn cứ
            const diemMo = dsDiemTrinhSat[nd.id % 8];
            if (diemMo) phatLenh({ kieu: "di", ben: benId, dsDv: [nd.id], x: diemMo.ox + 0.5, z: diemMo.oz + 0.5 });
            continue;
          }

          if (tnChon === "luong_thuc" && ruongRanh.length > 0 && (qs.nguonTheoLoai.luong_thuc.length === 0 || kcBinhPhuongO(qs.nguonTheoLoai.luong_thuc[0].ox, qs.nguonTheoLoai.luong_thuc[0].oz, ncOx, ncOz) > 225)) {
            const rg = ruongRanh[0];
            if (phatLenh({ kieu: "khai_thac", ben: benId, dsNongDanId: [nd.id], ruongId: rg.id })) {
              demDanTn.luong_thuc++;
            }
            continue;
          }

          // Chọn mỏ gần căn cứ + gần nông dân nhất của loại tài nguyên đó
          const dsMo = qs.nguonTheoLoai[tnChon];
          let moTot = null, chiPhiMin = Infinity;
          for (let m = 0; m < dsMo.length; m++) {
            const ng = dsMo[m];
            const cp = kcBinhPhuongO(ng.ox, ng.oz, ncOx, ncOz) + Math.floor(kcBinhPhuongO(ng.ox, ng.oz, nd.ox, nd.oz) / 2);
            if (cp < chiPhiMin) { chiPhiMin = cp; moTot = ng; }
          }
          if (moTot) {
            if (phatLenh({ kieu: "khai_thac", ben: benId, dsNongDanId: [nd.id], nguonId: moTot.id })) {
              demDanTn[tnChon]++;
            }
          } else if (tnChon === "luong_thuc" && ruongRanh.length > 0) {
            if (phatLenh({ kieu: "khai_thac", ben: benId, dsNongDanId: [nd.id], ruongId: ruongRanh[0].id })) {
              demDanTn.luong_thuc++;
            }
          }
        }
      }

      // ============================================================
      // NHÁNH 3: NÂNG CẤP QUÂN / BẢN ĐỒ & HUẤN LUYỆN BINH CHỦNG KHẮC CHẾ
      // ============================================================
      // 3A. Nâng cấp bản đồ đồng đội ở Học viện
      if (conLenh > 0 && bac.xayMoRong && !tt.danhTatCa && !ben.nangCapBanDo && !ben.daNangCapBanDo) {
        const coDongDoi = tt.dsBen.some(b => b.id !== benId && !b.daLoai && b.doi === ben.doi);
        const hv = (qs.ctTaTheoLoai.hoc_vien || []).find(c => c.xong && !c.nghienCuu);
        if (coDongDoi && hv && (!khoaCtDenTick[hv.id] || tick >= khoaCtDenTick[hv.id])) {
          const giaNcBd = (chKt.hocVien && chKt.hocVien.nangCapBanDo && chKt.hocVien.nangCapBanDo.gia) || { go: 100, vang: 100 };
          if (duGia(khoTam, giaNcBd)) {
            if (phatLenh({ kieu: "nang_cap_ban_do", ben: benId, ctId: hv.id })) {
              truTamKho(khoTam, giaNcBd);
              khoaCtDenTick[hv.id] = tick + tickTre + 10;
            }
          }
        }
      }

      // 3B. Nâng cấp cấp quân chủ lực (Vừa: cấp 2; Khó: cấp 2 & 3)
      if (conLenh > 0 && bac.capQuanToiDa >= 2 && (qs.linhChienTa.length >= 4 || (bac.ma === "kho" && qs.danTa.length >= 9))) {
        const wQuan = bangTrongSoQuan(qs, tick);
        // Nếu địch nhiều cung binh và đã có chuồng ngựa, ưu tiên nâng Kị binh lên cấp 2 để mở Kị chiến đấu!
        const dichNhieuCung = bac.khacChe && tinhBao.tong >= 2 && (tick - tinhBao.tick) <= nhoTinhBaoTick && (tinhBao.cung_binh / tinhBao.tong) >= 0.45;
        const thuTuUuTien = dichNhieuCung
          ? ["ki_binh", "bo_binh", "cung_binh"]
          : ["bo_binh", "cung_binh", "ki_binh"].sort((a, b) => (wQuan[b] || 0) - (wQuan[a] || 0));

        for (let i = 0; i < thuTuUuTien.length && conLenh > 0; i++) {
          const loaiQ = thuTuUuTien[i];
          const capHien = (ben.capQuan && ben.capQuan[loaiQ]) || 1;
          if (capHien >= bac.capQuanToiDa) continue;
          const loaiNha = NHA_SINH_CUA_LOAI[loaiQ];
          const nha = (qs.ctTaTheoLoai[loaiNha] || []).find(c => c.xong && !c.nghienCuu);
          if (!nha || (khoaCtDenTick[nha.id] && tick < khoaCtDenTick[nha.id])) continue;
          const gn = Q.giaNang(loaiQ, capHien + 1);
          if (gn && duGia(khoTam, gn.gia)) {
            if (phatLenh({ kieu: "nang_cap_quan", ben: benId, ctId: nha.id, loaiQuan: loaiQ })) {
              truTamKho(khoTam, gn.gia);
              khoaCtDenTick[nha.id] = tick + tickTre + 10;
              break;
            }
          }
        }
      }

      // 3C. Xếp hàng sinh quân khắc chế (bao gồm 1 Kị trinh sát & Thầy hồi máu ở bậc Khó)
      if (conLenh > 0 && tongSuatDuKien < toiDaDanLinh) {
        // Bậc Khó: sinh 1-2 Thầy hồi máu khi có Trạm Xá và đội quân >= 4
        if (bac.ma === "kho" && qs.thayTa.length < 2 && qs.linhChienTa.length >= 4) {
          const tramXa = (qs.ctTaTheoLoai.tram_xa || []).find(c => c.xong && c.hangSinh.length < 1);
          if (tramXa && (!khoaCtDenTick[tramXa.id] || tick >= khoaCtDenTick[tramXa.id])) {
            const giaThay = Q.giaLinh("thay_hoi_mau", ben.toc);
            if (duGia(khoTam, giaThay)) {
              if (phatLenh({ kieu: "xep_sinh", ben: benId, ctId: tramXa.id, loaiDv: "thay_hoi_mau", soLuong: 1 })) {
                truTamKho(khoTam, giaThay);
                khoaCtDenTick[tramXa.id] = tick + tickTre + 4;
              }
            }
          }
        }

        // Bậc Vừa / Khó: giữ 1 Kị trinh sát mở bản đồ khi chưa biết nhà địch và Kị binh còn ở cấp 1
        const capKi = (ben.capQuan && ben.capQuan.ki_binh) || 1;
        if (conLenh > 0 && bac.ma !== "de" && capKi === 1 && qs.trinhSatTa.length === 0 && qs.nhaDichBiet.length === 0) {
          const cn = (qs.ctTaTheoLoai.chuong_ngua || []).find(c => c.xong && c.hangSinh.length === 0);
          if (cn && (!khoaCtDenTick[cn.id] || tick >= khoaCtDenTick[cn.id])) {
            const giaTs = Q.giaLinh("ki_binh", ben.toc, "trinh_sat");
            if (duGia(khoTam, giaTs)) {
              if (phatLenh({ kieu: "xep_sinh", ben: benId, ctId: cn.id, loaiDv: "ki_binh", bienThe: "trinh_sat", soLuong: 1 })) {
                truTamKho(khoTam, giaTs);
                khoaCtDenTick[cn.id] = tick + tickTre + 4;
              }
            }
          }
        }

        // Sinh quân chiến đấu chủ lực theo trọng số khắc chế
        const wQuan = bangTrongSoQuan(qs, tick);
        const coUuTienKhacChe = (wQuan.bo_binh >= 70 || wQuan.cung_binh >= 70 || wQuan.ki_binh >= 70);
        const dsUngVien = ["bo_binh", "cung_binh", "ki_binh"].filter(l => (wQuan[l] || 0) >= (coUuTienKhacChe ? 15 : 1));
        dsUngVien.sort((a, b) => ((wQuan[b] || 0) + (coUuTienKhacChe ? 0 : rng.nguyen(0, 12))) - ((wQuan[a] || 0) + (coUuTienKhacChe ? 0 : rng.nguyen(0, 12))));

        let suatCon = toiDaDanLinh - tongSuatDuKien;
        for (let i = 0; i < dsUngVien.length && conLenh > 0 && suatCon > 0; i++) {
          const loaiQ = dsUngVien[i];
          const trongSo = wQuan[loaiQ] || 0;
          const gioiHanHang = trongSo >= 70 ? 3 : (coUuTienKhacChe ? 1 : 2);
          const bienThe = loaiQ === "ki_binh" ? (capKi >= 2 ? "chien_dau" : "trinh_sat") : null;
          if (loaiQ === "ki_binh" && bienThe === "trinh_sat" && qs.trinhSatTa.length >= 1) continue;
          const loaiNha = NHA_SINH_CUA_LOAI[loaiQ];
          const dsNha = (qs.ctTaTheoLoai[loaiNha] || []).filter(c => c.xong && c.hangSinh.length < gioiHanHang);
          const soMoiLan = (trongSo >= 70 && suatCon >= 2) ? 2 : 1;
          for (let j = 0; j < dsNha.length && conLenh > 0 && suatCon > 0; j++) {
            const nha = dsNha[j];
            if (khoaCtDenTick[nha.id] && tick < khoaCtDenTick[nha.id]) continue;
            const giaQ = Q.giaLinh(loaiQ, ben.toc, bienThe);
            if (duGia(khoTam, giaQ)) {
              const slDat = Math.min(soMoiLan, gioiHanHang - nha.hangSinh.length, suatCon);
              if (slDat > 0 && phatLenh({ kieu: "xep_sinh", ben: benId, ctId: nha.id, loaiDv: loaiQ, bienThe, soLuong: slDat })) {
                for (let s = 0; s < slDat; s++) truTamKho(khoTam, giaQ);
                khoaCtDenTick[nha.id] = tick + tickTre + 4;
                suatCon -= slDat;
              }
            }
          }
        }
      }

      // ============================================================
      // NHÁNH 4: CHIẾN THUẬT ĐIỀU QUÂN (PHÒNG THỦ · TRINH SÁT · THÁNH VẬT · TỔNG CÔNG)
      // ============================================================
      // 4A. Báo động phòng thủ căn cứ khi có quân địch lọt vào bán kính báo động quanh Nhà chính / công trình ta
      let keXamNhapGan = null, d2XamNhap = Infinity;
      const bkBd2 = banKinhBaoDong * banKinhBaoDong;
      for (let i = 0; i < qs.dichThay.length; i++) {
        const e = qs.dichThay[i];
        const d2 = kcBinhPhuongO(e.ox, e.oz, ncOx, ncOz);
        if (d2 <= bkBd2 && d2 < d2XamNhap) {
          d2XamNhap = d2;
          keXamNhapGan = e;
        }
      }

      if (conLenh > 0 && keXamNhapGan) {
        const doiThuNha = [];
        for (let i = 0; i < qs.linhChienTa.length; i++) {
          const u = qs.linhChienTa[i];
          if (!khoaLenhDvTick[u.id] || tick >= khoaLenhDvTick[u.id]) doiThuNha.push(u.id);
        }
        if (qs.thuLinhTa && qs.thuLinhTa.hp > qs.thuLinhTa.toiDa * 0.35) doiThuNha.push(qs.thuLinhTa.id);
        if (doiThuNha.length > 0) {
          if (phatLenh({ kieu: "tien_danh", ben: benId, dsDv: doiThuNha, x: keXamNhapGan.xm / DON_VI_O, z: keXamNhapGan.zm / DON_VI_O })) {
            for (let i = 0; i < doiThuNha.length; i++) khoaLenhDvTick[doiThuNha[i]] = tick + 15;
          }
        }
      } else {
        // 4B. Bậc Khó: rút đơn vị yếu máu về gần Thầy hồi máu (hoặc về căn cứ) để bảo toàn suất
        const daDieuRieng = Object.create(null);
        if (conLenh > 0 && bac.rutYeuMau) {
          const diemLuiOx = qs.thayTa.length > 0 ? qs.thayTa[0].ox : tapKetGocOx;
          const diemLuiOz = qs.thayTa.length > 0 ? qs.thayTa[0].oz : tapKetGocOz;
          for (let i = 0; i < qs.linhChienTa.length && conLenh > 0; i++) {
            const u = qs.linhChienTa[i];
            if (u.hp <= u.toiDa * nguongRutMau && u.biDanhTick && (tick - u.biDanhTick) <= 15) {
              if (!khoaLenhDvTick[u.id] || tick >= khoaLenhDvTick[u.id]) {
                if (kcBinhPhuongO(u.ox, u.oz, diemLuiOx, diemLuiOz) > 4) {
                  phatLenh({ kieu: "di", ben: benId, dsDv: [u.id], x: diemLuiOx + 0.5, z: diemLuiOz + 0.5 });
                  khoaLenhDvTick[u.id] = tick + 25;
                  daDieuRieng[u.id] = true;
                }
              }
            }
          }
        }

        // Thủ lĩnh yếu máu (< 30%) tự lùi về Nhà chính
        if (conLenh > 0 && qs.thuLinhTa && qs.thuLinhTa.hp <= qs.thuLinhTa.toiDa * 0.3) {
          if (!khoaLenhDvTick[qs.thuLinhTa.id] || tick >= khoaLenhDvTick[qs.thuLinhTa.id]) {
            if (kcBinhPhuongO(qs.thuLinhTa.ox, qs.thuLinhTa.oz, ncOx, ncOz) > 9) {
              phatLenh({ kieu: "ve", ben: benId, dsDv: [qs.thuLinhTa.id] });
              khoaLenhDvTick[qs.thuLinhTa.id] = tick + 30;
            }
          }
          daDieuRieng[qs.thuLinhTa.id] = true;
        }

        // 4C. Trinh sát mở sương mù (dùng Kị trinh sát nếu có, hoặc 1 lính lẻ đầu tiên khi chưa tổng công)
        let dvTrinhSat = qs.trinhSatTa.length > 0 ? qs.trinhSatTa[0] : null;
        if (!dvTrinhSat && qs.nhaDichBiet.length === 0 && qs.linhChienTa.length > 0 && !dangTongCong) {
          dvTrinhSat = qs.linhChienTa[0];
        }
        // Đầu trận (60 giây đầu), nếu Thủ lĩnh đang đứng rảnh ở nhà, cho Thủ lĩnh đi tuần vòng 8 ô quanh nhà để mở hết mỏ đá/vàng/sắt
        if (!dvTrinhSat && tick <= 600 && qs.thuLinhTa && !daDieuRieng[qs.thuLinhTa.id] && !qs.thuLinhTa.lenh) {
          dvTrinhSat = qs.thuLinhTa;
        }

        if (conLenh > 0 && dvTrinhSat && !daDieuRieng[dvTrinhSat.id] && (!dvTrinhSat.lenh || (!khoaLenhDvTick[dvTrinhSat.id] || tick >= khoaLenhDvTick[dvTrinhSat.id]))) {
          // Tìm điểm trinh sát tiếp theo chưa được mở sương mù (mucO === 0)
          let diemChon = null;
          for (let k = 0; k < dsDiemTrinhSat.length; k++) {
            const idx = (chiSoDiemTrinhSat + k) % dsDiemTrinhSat.length;
            const d = dsDiemTrinhSat[idx];
            if (dvTrinhSat.loai === "thu_linh" && !d.vongNha) continue;
            if (!tamNhin.daKhamPhaO(benId, d.ox, d.oz)) {
              diemChon = d;
              chiSoDiemTrinhSat = (idx + 1) % dsDiemTrinhSat.length;
              break;
            }
          }
          if (diemChon && L.diDuoc(tt.luoi, diemChon.ox, diemChon.oz)) {
            const kieuDi = dvTrinhSat.bienThe === "trinh_sat" ? "di" : "tien_danh";
            if (phatLenh({ kieu: kieuDi, ben: benId, dsDv: [dvTrinhSat.id], x: diemChon.ox + 0.5, z: diemChon.oz + 0.5 })) {
              khoaLenhDvTick[dvTrinhSat.id] = tick + 40;
              daDieuRieng[dvTrinhSat.id] = true;
            }
          }
        }

        // 4D. Giữ Thánh vật đã khám phá ở bậc Vừa / Khó
        if (conLenh > 0 && bac.ma !== "de" && tt.dsThanhVat && tt.dsThanhVat.length > 0 && qs.linhChienTa.length >= 3 && !dangTongCong) {
          for (let i = 0; i < tt.dsThanhVat.length; i++) {
            const tv = tt.dsThanhVat[i];
            if (!tamNhin.daKhamPhaO(benId, tv.ox, tv.oz)) continue;
            if (tv.chuBen != null && cungDoi(benId, tv.chuBen)) continue;
            const doiGiu = [];
            for (let j = 0; j < qs.linhChienTa.length && doiGiu.length < 2; j++) {
              const u = qs.linhChienTa[j];
              if (!daDieuRieng[u.id] && (!khoaLenhDvTick[u.id] || tick >= khoaLenhDvTick[u.id])) {
                doiGiu.push(u.id);
                daDieuRieng[u.id] = true;
              }
            }
            if (doiGiu.length > 0) {
              phatLenh({ kieu: "tien_danh", ben: benId, dsDv: doiGiu, x: tv.ox + 0.5, z: tv.oz + 0.5 });
              for (let j = 0; j < doiGiu.length; j++) khoaLenhDvTick[doiGiu[j]] = tick + 45;
            }
            break;
          }
        }

        // 4E. Tập hợp đoàn quân & Tổng tấn công theo đợt
        const quanSanSang = qs.linhChienTa.filter(u => !daDieuRieng[u.id]);
        if (!dangTongCong && (quanSanSang.length >= bac.quanCongToiThieu || suatHien >= toiDaDanLinh - 2)) {
          dangTongCong = true;
        } else if (dangTongCong && quanSanSang.length < Math.max(1, Math.floor(bac.quanCongToiThieu / 2))) {
          dangTongCong = false;
        }

        if (conLenh > 0 && quanSanSang.length > 0) {
          if (dangTongCong) {
            // Tính tâm đoàn quân hiện tại
            let qx = 0, qz = 0;
            for (let i = 0; i < quanSanSang.length; i++) { qx += quanSanSang[i].ox; qz += quanSanSang[i].oz; }
            qx = Math.floor(qx / quanSanSang.length);
            qz = Math.floor(qz / quanSanSang.length);

            // Chọn đích tổng công kích: 1) Quân địch nhìn thấy gần đoàn quân · 2) Công trình địch đã biết · 3) Quét góc đối xứng chưa mở
            let dichX = null, dichZ = null;
            let d2Min = Infinity;
            for (let i = 0; i < qs.dichThay.length; i++) {
              const e = qs.dichThay[i];
              const d2 = kcBinhPhuongO(e.ox, e.oz, qx, qz);
              if (d2 < d2Min) { d2Min = d2; dichX = e.xm / DON_VI_O; dichZ = e.zm / DON_VI_O; }
            }
            if (dichX == null && qs.nhaDichBiet.length > 0) {
              for (let i = 0; i < qs.nhaDichBiet.length; i++) {
                const c = qs.nhaDichBiet[i];
                const cx = c.ox + c.rong / 2, cz = c.oz + c.sau / 2;
                // Ưu tiên phá trụ / nhà quân / nhà chính gần đoàn quân
                const uuTien = (c.loai === "tru_ten" || c.loai === "leu" || c.loai === "trai_bo_binh" || c.loai === "bai_tap_ban" || c.loai === "chuong_ngua") ? 0 : 64;
                const d2 = kcBinhPhuongO(cx, cz, qx, qz) + uuTien;
                if (d2 < d2Min) { d2Min = d2; dichX = cx; dichZ = cz; }
              }
            }
            if (dichX == null) {
              // Chưa biết nhà địch ở đâu -> kéo đoàn quân đi càn quét điểm đối xứng chưa mở
              for (let k = 0; k < dsDiemTrinhSat.length; k++) {
                const d = dsDiemTrinhSat[(chiSoDiemTrinhSat + k) % dsDiemTrinhSat.length];
                if (!d.vongNha && !tamNhin.daKhamPhaO(benId, d.ox, d.oz)) {
                  dichX = d.ox + 0.5;
                  dichZ = d.oz + 0.5;
                  break;
                }
              }
              if (dichX == null) {
                dichX = Math.max(3, Math.min(tt.rong - 4, tt.rong - canCuOx));
                dichZ = Math.max(3, Math.min(tt.cao - 4, tt.cao - canCuOz));
              }
            }

            const dsCanLenh = [];
            for (let i = 0; i < quanSanSang.length; i++) {
              const u = quanSanSang[i];
              if (khoaLenhDvTick[u.id] && tick < khoaLenhDvTick[u.id]) continue;
              // Đang chém mục tiêu trong tầm thì để yên cho nhịp đòn không ngắt
              if (u.mucTieuDoId != null) continue;
              dsCanLenh.push(u.id);
            }
            // Ở bậc Vừa / Khó, Thủ lĩnh khoẻ mạnh đi cùng đoàn quân để cấp hào quang chỉ huy (+uyLuc / +def)
            if (bac.ma !== "de" && qs.thuLinhTa && !daDieuRieng[qs.thuLinhTa.id] && qs.thuLinhTa.hp > qs.thuLinhTa.toiDa * 0.45) {
              if (!khoaLenhDvTick[qs.thuLinhTa.id] || tick >= khoaLenhDvTick[qs.thuLinhTa.id]) {
                dsCanLenh.push(qs.thuLinhTa.id);
              }
            }

            if (dsCanLenh.length > 0) {
              if (phatLenh({ kieu: "tien_danh", ben: benId, dsDv: dsCanLenh, x: dichX, z: dichZ })) {
                for (let i = 0; i < dsCanLenh.length; i++) khoaLenhDvTick[dsCanLenh[i]] = tick + 25;
              }
            }
          } else {
            // Đang tích quân: gom những lính đứng quá xa điểm tập kết về điểm tập kết trước cửa căn cứ
            const dsGom = [];
            for (let i = 0; i < quanSanSang.length; i++) {
              const u = quanSanSang[i];
              if (khoaLenhDvTick[u.id] && tick < khoaLenhDvTick[u.id]) continue;
              if (!u.lenh && kcBinhPhuongO(u.ox, u.oz, tapKetGocOx, tapKetGocOz) > 25) dsGom.push(u.id);
            }
            if (dsGom.length > 0) {
              if (phatLenh({ kieu: "tien_danh", ben: benId, dsDv: dsGom, x: tapKetGocOx + 0.5, z: tapKetGocOz + 0.5 })) {
                for (let i = 0; i < dsGom.length; i++) khoaLenhDvTick[dsGom[i]] = tick + 30;
              }
            }
          }
        }

        // 4F. Điều phối Thầy hồi máu (đi theo đoàn quân & đọc kinh cảm hoá ở bậc Khó)
        if (conLenh > 0 && qs.thayTa.length > 0) {
          let tamQuanOx = tapKetGocOx, tamQuanOz = tapKetGocOz;
          if (qs.linhChienTa.length > 0) {
            let sx = 0, sz = 0;
            for (let i = 0; i < qs.linhChienTa.length; i++) { sx += qs.linhChienTa[i].ox; sz += qs.linhChienTa[i].oz; }
            tamQuanOx = Math.floor(sx / qs.linhChienTa.length);
            tamQuanOz = Math.floor(sz / qs.linhChienTa.length);
          }
          const chCh = ch.camHoa || {};
          const mienTru = chCh.mienTru || ["den_tho", "tuong", "cong", "nha_chinh", "tuong_linh", "thu_linh", "hu_anh"];
          const tamCamHoa2 = Math.pow(so(chCh.tam, 7) + 1, 2);

          for (let i = 0; i < qs.thayTa.length && conLenh > 0; i++) {
            const thay = qs.thayTa[i];
            if (khoaLenhDvTick[thay.id] && tick < khoaLenhDvTick[thay.id]) continue;
            if (thay.lenh && thay.lenh.kieu === "doc_kinh") continue;

            // Kiểm đồng đội gần thầy có ai đang nguy kịch (< 55% máu) cần ưu tiên đứng chữa không
            const coNguoiCanChuaGap = qs.linhChienTa.some(u => u.hp < u.toiDa * 0.55 && kcBinhPhuongO(u.ox, u.oz, thay.ox, thay.oz) <= 49);

            if (bac.dungCamHoa && !coNguoiCanChuaGap && qs.dichThay.length > 0) {
              // Chọn đơn vị địch đắt giá nhất trong tầm đọc kinh để cảm hoá
              let mucTieuCh = null, giaTriMax = -1;
              for (let j = 0; j < qs.dichThay.length; j++) {
                const e = qs.dichThay[j];
                if (mienTru.includes(e.loai)) continue;
                if (kcBinhPhuongO(e.ox, e.oz, thay.ox, thay.oz) > tamCamHoa2) continue;
                const gt = (e.loai === "ki_binh" || e.loai === "xe_ban_da" || e.loai === "xe_pha_cua") ? 3 : (e.loai === "bo_binh" || e.loai === "cung_binh" ? 2 : 1);
                if (gt > giaTriMax) { giaTriMax = gt; mucTieuCh = e; }
              }
              if (mucTieuCh) {
                phatLenh({ kieu: "doc_kinh", ben: benId, thayId: thay.id, mucTieuDvId: mucTieuCh.id });
                khoaLenhDvTick[thay.id] = tick + 35;
                continue;
              }
            }

            // Nếu đứng cách đoàn quân quá 5 ô thì tiến lại gần đoàn quân (đến nơi lenh tự xoá để tự động hồi máu)
            if (!thay.lenh && kcBinhPhuongO(thay.ox, thay.oz, tamQuanOx, tamQuanOz) > 25) {
              phatLenh({ kieu: "di", ben: benId, dsDv: [thay.id], x: tamQuanOx + 0.5, z: tamQuanOz + 0.5 });
              khoaLenhDvTick[thay.id] = tick + 25;
            }
          }
        }
      }

      return dsRa;
    }

    function thongKe() {
      return {
        benId,
        doKho: bac.ma,
        tongLenh: tk.tongLenh,
        theoKieu: Object.assign({}, tk.theoKieu),
        xayTheoLoai: Object.assign({}, tk.xayTheoLoai),
        sinhTheoLoai: Object.assign({}, tk.sinhTheoLoai),
        hoiDapTong: tk.hoiDapTong,
        hoiDapDung: tk.hoiDapDung,
        phepTung: tk.phepTung,
        soNhaDichDaBiet: Object.keys(nhaDichDaThay).length
      };
    }

    return {
      benId,
      doKho: bac.ma,
      bac,
      quyetDinhTick,
      thongKe,
      _nhaDichDaThay: () => Object.assign({}, nhaDichDaThay),
      _tinhBao: () => Object.assign({}, tinhBao)
    };
  }

  // Quản lý đồng thời nhiều ghế Computer trong một trận (1..8 ghế)
  function taoNhieuBen(tran, dsCauHinhMay, chChung, chTranDau) {
    if (!tran || !tran.tt) throw new Error("Thiếu đối tượng trận cho taoNhieuBen");
    const dsGhe = Array.isArray(dsCauHinhMay) && dsCauHinhMay.length > 0
      ? dsCauHinhMay
      : tran.tt.dsBen.filter(b => !!b.laMay).map(b => ({ benId: b.id, doKho: b.doKhoMay }));

    // Sắp xếp cố định theo benId tăng dần để đảm bảo thứ tự đẩy sự kiện tất định 100%
    const dsSap = dsGhe.slice().sort((a, b) => a.benId - b.benId);
    const boMay = dsSap.map(g => taoBen(tran, g, chChung, chTranDau));

    function buocTick(tuGui) {
      const moiLenh = [];
      for (let i = 0; i < boMay.length; i++) {
        const ra = boMay[i].quyetDinhTick(tuGui);
        for (let j = 0; j < ra.length; j++) moiLenh.push(ra[j]);
      }
      return moiLenh;
    }

    function thongKe() {
      const kq = Object.create(null);
      for (let i = 0; i < boMay.length; i++) kq[boMay[i].benId] = boMay[i].thongKe();
      return kq;
    }

    return {
      dsMay: boMay,
      buocTick,
      thongKe
    };
  }

  const API = { cauHinhBac, taoBen, taoNhieuBen };
  goc.KC_DT_MAY_CHOI = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
// 08/12/2026 11:47 - BƯỚC: TC_D12D
