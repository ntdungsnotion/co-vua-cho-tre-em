// ================================================================
// FILE: dt/dt_may_chu_td.js
// CHỨC NĂNG: MÁY CHỦ TRẬN ⚔️ THÁCH ĐẤU CHẠY TRÊN ENGINE THUNG LŨNG (TC_D12C5b3;
//            đặc tả repo_rieng dau_truong_tri_thuc/dac_ta_chien_dau_tgt.md Bản 1.5).
//            - Chạy hoàn toàn trong RAM (không ghi dữ liệu vĩnh viễn vào Thung lũng thật).
//            - Bọc dt_may_chu.js với chế độ thachDau: bản đồ ngẫu nhiên không mọc lại tài nguyên,
//              khởi tạo 2..8 bên (1 Thủ lĩnh + 1 Lều + 3 nông dân), cho phép đánh Lều, tổ đội
//              cùng đội không đánh nhau, trần dân+lính moiQuanMotSuat.
//            - Tích hợp AI Máy chơi (de / vua / kho từ cau_hinh_tran_dau.may.bac).
//            - Đồng bộ nhiều máy qua mạng (ketNoi: kc_dt_ptd_*) + tự xử thua rớt mạng > 60s.
//            - Phát & chấm câu hỏi lọc 100% theo môn đã chọn ở sảnh phòng qua RPC thật
//              kc_dt_td_phat_cau / kc_dt_td_cham_cau (hoặc kho giả theo môn khi ?thu=1).
//            - Xét thắng/thua/hoà theo KC_DT_VINH_QUANG + KC_DT_LUAT_THANG + #tdMini + 🏳️ Đầu hàng.
// BƯỚC: TC_D12C5b3 - NGÀY: 09/12/2026 08:36 · TC_D12C5e - NGÀY: 23/12/2026 16:22
// ================================================================
(function (goc) {
  "use strict";

  const chuanTen = t => String(t || "").trim().toLowerCase();
  const so = (v, md) => (typeof v === "number" && isFinite(v) ? v : md);

  function taoRng(hat) {
    let x = (Math.floor(Number(hat)) || 123456) >>> 0;
    if (!x) x = 2463534242;
    return function () {
      x ^= x << 13; x >>>= 0;
      x ^= x >>> 17; x >>>= 0;
      x ^= x << 5; x >>>= 0;
      return x / 4294967296;
    };
  }

  // Kho câu dự phòng sạch lọc đúng theo từng môn (chỉ dùng khi ?thu=1 / không có RPC máy chủ)
  const NGAN_HANG_MON = {
    toan: [
      { noiDung: "7 × 8 = ?", dapAn: ["54", "56", "48", "63"], dung: 1, loiGiai: "7 × 8 = 56." },
      { noiDung: "125 + 275 = ?", dapAn: ["390", "400", "410", "380"], dung: 1, loiGiai: "125 + 275 = 400." },
      { noiDung: "Chu vi hình vuông cạnh 9 cm là:", dapAn: ["18 cm", "27 cm", "36 cm", "81 cm"], dung: 2, loiGiai: "9 × 4 = 36 cm." },
      { noiDung: "3/4 của 80 là bao nhiêu?", dapAn: ["50", "60", "64", "45"], dung: 1, loiGiai: "80 : 4 × 3 = 60." },
      { noiDung: "144 : 12 = ?", dapAn: ["11", "12", "13", "14"], dung: 1, loiGiai: "12 × 12 = 144." }
    ],
    tieng_viet: [
      { noiDung: "Từ nào viết đúng chính tả?", dapAn: ["sáng sủa", "xáng xủa", "sáng xủa", "xáng sủa"], dung: 0, loiGiai: "\"sáng sủa\" viết đúng âm s." },
      { noiDung: "Từ nào đồng nghĩa với \"dũng cảm\"?", dapAn: ["nhút nhát", "can đảm", "chậm chạp", "lười biếng"], dung: 1, loiGiai: "can đảm = dũng cảm." },
      { noiDung: "Câu \"Mặt trời đỏ rực như quả cầu lửa\" dùng biện pháp gì?", dapAn: ["So sánh", "Điệp từ", "Câu hỏi", "Câu khiến"], dung: 0, loiGiai: "Có từ so sánh \"như\"." },
      { noiDung: "Thành ngữ \"Có công mài sắt, có ngày nên kim\" khuyên điều gì?", dapAn: ["Kiên trì vượt khó", "Ngủ sớm dậy muộn", "Thích chơi hơn học", "Chi tiêu tiết kiệm"], dung: 0, loiGiai: "Khuyên đức tính kiên trì." }
    ],
    tieng_anh: [
      { noiDung: "Choose the correct translation of \"thư viện\":", dapAn: ["library", "hospital", "market", "bridge"], dung: 0, loiGiai: "library = thư viện." },
      { noiDung: "She ___ to school by bus every morning.", dapAn: ["go", "goes", "going", "went"], dung: 1, loiGiai: "Thì hiện tại đơn với \"She\" chia \"goes\"." },
      { noiDung: "What is the opposite of \"ancient\"?", dapAn: ["modern", "heavy", "quiet", "clever"], dung: 0, loiGiai: "ancient (cổ đại) trái nghĩa với modern (hiện đại)." },
      { noiDung: "There ___ five apples on the table.", dapAn: ["is", "am", "are", "was"], dung: 2, loiGiai: "Số nhiều \"five apples\" đi với \"are\"." }
    ],
    khoa_hoc: [
      { noiDung: "Cây xanh tự tạo chất hữu cơ nhờ quá trình nào?", dapAn: ["Quang hợp", "Bay hơi", "Đông đặc", "Ngưng tụ"], dung: 0, loiGiai: "Quang hợp dưới ánh sáng mặt trời tạo tinh bột." },
      { noiDung: "Nước chuyển từ thể lỏng sang thể hơi ở nhiệt độ sôi tiêu chuẩn là:", dapAn: ["0 °C", "50 °C", "100 °C", "120 °C"], dung: 2, loiGiai: "Ở áp suất 1 atm, nước sôi ở 100 °C." },
      { noiDung: "Bộ phận nào bơm máu đi khắp cơ thể người?", dapAn: ["Phổi", "Tim", "Dạ dày", "Thận"], dung: 1, loiGiai: "Tim co bóp bơm máu tuần hoàn." },
      { noiDung: "Chất khí chiếm tỉ lệ lớn nhất trong không khí là:", dapAn: ["Ô-xi", "Ni-tơ", "Các-bô-níc", "Hê-li"], dung: 1, loiGiai: "Ni-tơ chiếm khoảng 78%." }
    ],
    lich_su: [
      { noiDung: "Chiến thắng Bạch Đằng năm 938 do ai lãnh đạo?", dapAn: ["Ngô Quyền", "Lý Thường Kiệt", "Trần Hưng Đạo", "Quang Trung"], dung: 0, loiGiai: "Ngô Quyền đánh tan quân Nam Hán năm 938." },
      { noiDung: "Vị vua nào dời đô từ Hoa Lư ra thành Đại La (Thăng Long) năm 1010?", dapAn: ["Lý Thái Tổ", "Lê Lợi", "Đinh Tiên Hoàng", "Trần Nhân Tông"], dung: 0, loiGiai: "Lý Công Uẩn (Lý Thái Tổ) ban Chiếu dời đô năm 1010." },
      { noiDung: "Cuộc khởi nghĩa Hai Bà Trưng nổ ra vào năm nào?", dapAn: ["Năm 40", "Năm 248", "Năm 542", "Năm 981"], dung: 0, loiGiai: "Mùa xuân năm 40 sau Công nguyên." }
    ],
    dia_ly: [
      { noiDung: "Đỉnh núi nào cao nhất Việt Nam?", dapAn: ["Phan-xi-păng", "Ngọc Linh", "Bà Đen", "Lang Biang"], dung: 0, loiGiai: "Phan-xi-păng (3.147 m) được mệnh danh là Nóc nhà Đông Dương." },
      { noiDung: "Sông Hồng chảy qua vùng đồng bằng nào?", dapAn: ["Đồng bằng Bắc Bộ", "Đồng bằng sông Cửu Long", "Tây Nguyên", "Đông Nam Bộ"], dung: 0, loiGiai: "Bồi đắp nên Đồng bằng Bắc Bộ." },
      { noiDung: "Việt Nam nằm ở khu vực nào của châu Á?", dapAn: ["Đông Nam Á", "Nam Á", "Trung Á", "Tây Á"], dung: 0, loiGiai: "Việt Nam thuộc khu vực Đông Nam Á." }
    ],
    tin_hoc: [
      { noiDung: "Thiết bị nào là \"bộ não\" xử lý của máy tính?", dapAn: ["CPU", "Màn hình", "Bàn phím", "Máy in"], dung: 0, loiGiai: "CPU thực hiện tính toán và điều khiển." },
      { noiDung: "Trong hệ nhị phân, các chữ số được dùng là:", dapAn: ["0 và 1", "0 đến 7", "0 đến 9", "A và F"], dung: 0, loiGiai: "Hệ nhị phân chỉ gồm 0 và 1." },
      { noiDung: "1 Kilobyte (KB) theo hệ nhị phân bằng bao nhiêu Byte?", dapAn: ["100", "512", "1024", "2048"], dung: 2, loiGiai: "1 KB = 1024 Byte." }
    ],
    gdcd: [
      { noiDung: "Khi thấy bạn bị ngã xe đạp, em nên làm gì trước tiên?", dapAn: ["Đỡ bạn dậy và hỏi thăm", "Cười rồi bỏ đi", "Quay phim trêu chọc", "Làm ngơ không quan tâm"], dung: 0, loiGiai: "Biết quan tâm, giúp đỡ người gặp khó khăn." },
      { noiDung: "Hành vi nào thể hiện trung thực trong học tập?", dapAn: ["Tự làm bài kiểm tra", "Chép bài bạn", "Mượn vở chép lời giải", "Nói dối điểm số"], dung: 0, loiGiai: "Tự giác, không gian lận." }
    ],
    tu_nhien_xa_hoi: [
      { noiDung: "Khi qua đường ở nơi có vạch kẻ và đèn tín hiệu, em đi khi đèn:", dapAn: ["Đỏ", "Vàng", "Xanh dành cho người đi bộ", "Tắt hoàn toàn"], dung: 2, loiGiai: "Đèn xanh người đi bộ bật sáng mới sang đường." },
      { noiDung: "Cơ quan nào giúp cây hút nước và muối khoáng từ đất?", dapAn: ["Rễ", "Lá", "Hoa", "Quả"], dung: 0, loiGiai: "Rễ cây hút nước và khoáng chất." }
    ]
  };

  function chonDsBen(phong, ch, cauHinhTranDau) {
    const P = goc.KC_DT_PHONG_TD;
    const bangMau = (ch && ch.phe && ch.phe.bangMau) || [];
    const dsGhe = Array.isArray(phong && phong.dsGhe) && phong.dsGhe.length
      ? phong.dsGhe
      : [
          { kieu: "chu_phong", ten: "thu", tenHienThi: "Người chơi 1", doi: "1", mauIdx: 0, toc: "nhan", thoiKy: "do_da" },
          { kieu: "may", doKho: "vua", doi: "2", mauIdx: 1, toc: "quy" }
        ];
    const da = P && P.chuanHoaDsBen
      ? P.chuanHoaDsBen(dsGhe, bangMau, phong && phong.congBang)
      : {
          dsBen: dsGhe.map((g, idx) => ({
            id: idx + 1,
            ten: g.tenHienThi || g.ten || ("Bên " + (idx + 1)),
            tenTaiKhoan: g.kieu !== "may" ? chuanTen(g.ten) : null,
            toc: g.toc || "nhan",
            doi: g.doi === "tu_do" ? (10 + idx) : (Number(g.doi) || (idx + 1)),
            laMay: g.kieu === "may",
            doKhoMay: g.doKho || "vua",
            thoiKy: g.thoiKy || "do_da",
            capTuong: 1,
            _mauHex: bangMau[idx % bangMau.length] || "#d93a3a"
          })),
          congBang: !!(phong && phong.congBang)
        };
    const daDungTen = new Set();
    return da.dsBen.map((b, idx) => {
      let tenMc = !b.laMay && b.tenTaiKhoan ? chuanTen(b.tenTaiKhoan) : ("may_" + b.id);
      if (daDungTen.has(tenMc)) tenMc = (b.laMay ? "may_" : "nguoi_") + b.id;
      daDungTen.add(tenMc);
      const mauIdxBang = bangMau.indexOf(b._mauHex);
      return Object.assign({}, b, {
        stt: idx,
        tenMc,
        mauIdx: mauIdxBang >= 0 ? mauIdxBang : (idx % Math.max(1, bangMau.length)),
        dauHang: false,
        daLoai: false,
        matKetNoiThua: false
      });
    });
  }

  function taoMayChuThachDau(opt) {
    const o = opt || {};
    const CH = o.cauHinh;
    const CTD = o.cauHinhTranDau || {};
    const banDo = o.banDo;
    const phong = Object.assign({ mon: "toan", cheDoThang: "vinh_quang", hatGiong: 123456, nhipMs: 100, tickTre: 10, rotMangThuaGiay: 60 }, o.phong || {});
    const MC = goc.KC_DT_MAY_CHU;
    const VQ = goc.KC_DT_VINH_QUANG;
    const LT = goc.KC_DT_LUAT_THANG;
    const VT = goc.KC_DT_VAI_TRO;
    const HU = goc.KC_DT_HIEU_UNG;
    const BD = goc.KC_DT_BAN_DO;
    const QUAN = goc.KC_DT_QUAN ? goc.KC_DT_QUAN.tao(goc.KC_DT_QUAN.gom(CH, CTD)) : null;

    if (!MC || !banDo || !CH) throw new Error("Thiếu dt_may_chu.js / banDo / cauHinh cho Thách đấu.");

    const gio = () => (typeof o.dongHo === "function" ? o.dongHo() : Date.now());
    const rng = taoRng(phong.hatGiong || 123456);
    const rngAi = taoRng((phong.hatGiong || 123456) ^ 0x9e3779b9);

    const dsBen = chonDsBen(phong, CH, CTD);
    const benTheoTen = Object.create(null);
    const benTheoId = Object.create(null);
    dsBen.forEach(b => { benTheoTen[b.tenMc] = b; benTheoId[b.id] = b; });

    const tenTaiKhoan = chuanTen(o.benMinh || o.tenTaiKhoan);
    const benMinhObj = dsBen.find(b => b.tenMc === tenTaiKhoan) || dsBen.find(b => !b.laMay) || dsBen[0];
    const tenMinh = benMinhObj.tenMc;
    const laChuPhong = !o.ketNoi || !phong.chuPhong || chuanTen(phong.chuPhong) === chuanTen(phong.chuPhong) && chuanTen(phong.chuPhong) === tenMinh;
    const soNguoiThat = dsBen.filter(b => !b.laMay).length;

    const cungDoi = (a, b) => {
      const ba = benTheoTen[chuanTen(a)], bb = benTheoTen[chuanTen(b)];
      if (!ba || !bb) return chuanTen(a) === chuanTen(b);
      return ba.doi === bb.doi;
    };

    const boNhoRam = Object.create(null);
    const khoRam = {
      getItem: k => (k in boNhoRam ? boNhoRam[k] : null),
      setItem: (k, v) => { boNhoRam[k] = String(v); }
    };

    const tranCfg = CTD.tran || {};
    const vq = VQ ? VQ.tao(CTD, dsBen.map(b => ({ id: b.id, doi: b.doi }))) : null;
    const nhipMs = Math.max(20, Number(phong.nhipMs) || tranCfg.nhipMs || 100);
    const vaiTro = VT ? VT.tao(CTD, nhipMs) : null;

    const maLuotHopLe = new Set();
    const mc = MC.taoMayChuGia({
      vung: banDo,
      cauHinh: CH,
      cauHinhTranDau: CTD,
      kho: khoRam,
      dongHo: gio,
      thachDau: {
        khongMocLai: true,
        khongBaoHo: true,
        choDanhLeu: true,
        tatNongDanMienPhi: true,
        moiQuanMotSuat: true,
        toiDaDanLinh: tranCfg.toiDaDanLinh || 30,
        soCauLeu: (CH.congTrinh && CH.congTrinh.leu && CH.congTrinh.leu.soCau) || 15,
        mauMoiCauLeu: 100,
        soQuai: Math.max(5, Math.min(20, Math.round(8 * ((banDo.rong * banDo.cao) / (128 * 128))))),
        quanhLeuSo: 0,
        rng,
        cungDoi,
        kiemMaLuot: ma => maLuotHopLe.has(ma),
        khiSuKien: sk => {
          if (!vq || !sk) return;
          if (sk.kieu === "xay_xong" || sk.kieu === "sinh_xong" || sk.kieu === "khai_thac") {
            const b = benTheoTen[chuanTen(sk.ben)];
            if (b) vq.apSuKien(Object.assign({}, sk, { ben: b.id }));
          } else if (sk.kieu === "bi_diet" || sk.kieu === "bi_pha") {
            const bm = benTheoTen[chuanTen(sk.benMat)];
            const bg = sk.benGayRa ? benTheoTen[chuanTen(sk.benGayRa)] : null;
            if (bm) vq.apSuKien({ kieu: sk.kieu, loai: sk.loai, benMat: bm.id, benGayRa: bg ? bg.id : null });
          }
        }
      }
    });

    // Khởi tạo toàn bộ 2..8 căn cứ từ banDo.cong
    const kt = tranCfg.kinhTe || {};
    const tnDau = kt.taiNguyenDau || { luong_thuc: 200, go: 200, da: 100, vang: 100, sat: 0 };
    const ndDau = Number.isInteger(kt.nongDanDau) ? kt.nongDanDau : 3;
    const bacMay = (CTD.may && CTD.may.bac) || {};

    mc._thachDau.datCanCu(dsBen.map((b, i) => {
      const c = (banDo.cong && banDo.cong[i]) || { so: i + 1, x: 10 + i * 10, z: 10 + i * 10 };
      const leuX = Number.isInteger(c.leuX) ? c.leuX : Math.max(2, Math.floor(c.x) - 1);
      const leuY = Number.isInteger(c.leuY) ? c.leuY : Math.max(2, Math.floor(c.z) - 3);
      const heSo = b.laMay ? so((bacMay[b.doKhoMay] || bacMay.vua || {}).heSoTaiNguyenDau, 1) : 1;
      const kho = {};
      for (const k in tnDau) kho[k] = Math.round(so(tnDau[k], 0) * heSo);
      return {
        so: c.so || (i + 1),
        ten: b.tenMc,
        leuX,
        leuY,
        chungLoai: b.toc,
        thoiKy: b.thoiKy,
        mauPhe: b.mauIdx + 1,
        kho,
        soNongDan: ndDau
      };
    }));

    const batDauMs = gio();
    const tickHienTai = () => Math.max(0, Math.floor((gio() - batDauMs) / nhipMs));
    let daHuy = false;
    let ketQuaTran = null;
    let sauStt = 0;
    let dangDongBo = false;
    let dongBoThanhCongCuoi = gio();
    let lanDongBoLoi = 0;
    let trangThaiMang = "tot";
    let timerDongBo = null;
    let timerMoPhong = null;
    const suKienThongBao = [];
    let chuKyVqCuoi = gio();
    const hoatDongCuoi = { luc: gio(), tongKho: 0 };

    function laQuanLoai(loai) {
      return !!(CH.quan && CH.quan.loai && CH.quan.loai[loai]);
    }

    function capNhatVaiTroVaVq(bay) {
      const tt = mc._thachDau.tt();
      const tick = tickHienTai();
      if (vaiTro) {
        for (const t of tt.tranQuan || []) {
          if (t.ket) continue;
          const bA = benTheoTen[chuanTen(t.benA)], bB = benTheoTen[chuanTen(t.benB)];
          if (bA && bB) vaiTro.ghiNhan(bA.id, bA.doi, bB.id, bB.doi, tick);
        }
        vaiTro.dongCuaSoHetHan(tick);
      }
      if (vq) {
        const chuKyVqMs = Math.max(1000, ((CTD.vinhQuang && CTD.vinhQuang.chuKyGiay) || 3) * 1000);
        if (bay - chuKyVqCuoi >= chuKyVqMs) {
          chuKyVqCuoi = bay;
          const dsDenTho = tt.congTrinh
            .filter(c => c.loai === "den_tho" && c.xongLuc && !c.hongLuc)
            .map(c => (benTheoTen[chuanTen(c.chu)] || {}).id)
            .filter(id => id != null);
          if (dsDenTho.length) vq.apSuKien({ kieu: "chu_ky", dsDenTho, dsThanhVat: [] });
        }
      }
    }

    function xetThangThua(bay) {
      if (ketQuaTran || !LT) return ketQuaTran;
      const tt = mc._thachDau.tt();
      let tongKho = 0;
      const dsVao = dsBen.map(b => {
        const be = tt.be[b.tenMc] || {};
        for (const k in be.kho || {}) tongKho += so(be.kho[k], 0);
        let soLinh = 0, soDan = 0, soNhaSinhDan = 0;
        for (const d of tt.donVi) {
          if (d.chu !== b.tenMc) continue;
          if (d.loai === "nong_dan") soDan++;
          else if (laQuanLoai(d.loai)) soLinh++;
        }
        for (const c of tt.congTrinh) {
          if (c.chu === b.tenMc && c.loai === "leu" && c.xongLuc && !c.hongLuc) soNhaSinhDan++;
        }
        const diem = vq ? vq.diem(b.id) : { hienHuu: 0, tichLuy: 0, tong: 0 };
        return {
          id: b.id,
          doi: b.doi,
          soLinh,
          soDan,
          soNhaSinhDan,
          diem,
          dauHang: !!b.dauHang || !!b.matKetNoiThua,
          daLoai: !!b.daLoai
        };
      });

      const dangGiaoChien = (tt.tranQuan || []).some(t => !t.ket);
      if (tongKho !== hoatDongCuoi.tongKho || dangGiaoChien) {
        hoatDongCuoi.tongKho = tongKho;
        hoatDongCuoi.luc = bay;
      }
      const beTacGiay = Number(tranCfg.beTacGiay) || 120;
      const beTac = (phong.cheDoThang === "chinh_phuc") && !dangGiaoChien && (bay - hoatDongCuoi.luc >= beTacGiay * 1000)
        && dsVao.filter(x => !x.daLoai).every(x => x.soLinh === 0);

      const kq = LT.xet({
        dsBen: dsVao,
        cheDoThang: phong.cheDoThang || "vinh_quang",
        nguongVinhQuang: (CTD.vinhQuang && CTD.vinhQuang.nguong) || 880,
        beTac
      }, CTD);

      if (kq.dsBenLoaiMoi && kq.dsBenLoaiMoi.length) {
        kq.dsBenLoaiMoi.forEach(id => {
          const b = benTheoId[id];
          if (b && !b.daLoai) {
            b.daLoai = true;
            mc._thachDau.loaiBen(b.tenMc);
          }
        });
      }

      if (kq.trangThai === "thang" || kq.trangThai === "hoa") {
        const bangDiem = vq ? vq.tatCa() : {};
        ketQuaTran = {
          ketThuc: true,
          trangThai: kq.trangThai,
          doiThang: kq.doiThang,
          dsBenThang: kq.dsBenThang || [],
          lyDo: kq.lyDo,
          cheDo: kq.cheDo,
          phut: Math.max(1, Math.round((bay - batDauMs) / 60000)),
          vinhQuang: bangDiem
        };
        if (o.ketNoi && phong.id && typeof o.ketNoi.ketThuc === "function") {
          Promise.resolve(o.ketNoi.ketThuc(phong.id, ketQuaTran)).catch(() => null);
        }
      }
      return ketQuaTran;
    }

    // ---------------- AI MÁY CHƠI (de / vua / kho -> KC_DT_MAY_CHOI_TD) & CỐ VẤN (TC_D12C5e) ----------------
    if (!goc.KC_DT_MAY_CHOI_TD && typeof require === "function") {
      try { goc.KC_DT_MAY_CHOI_TD = require("./dt_may_choi_td.js"); } catch (e) {}
    }
    if (!goc.KC_DT_CO_VAN && typeof require === "function") {
      try { goc.KC_DT_CO_VAN = require("./dt_co_van.js"); } catch (e) {}
    }
    const coVan = goc.KC_DT_CO_VAN && typeof goc.KC_DT_CO_VAN.tao === "function"
      ? goc.KC_DT_CO_VAN.tao({
        hatGiong: phong.hatGiong || 123456,
        cauHinhTranDau: CTD,
        congBang: !!phong.congBang,
        nhipMs,
        dsBen,
        hieuUngMod: HU
      })
      : null;
    const phatMangCan = () => !!(o.ketNoi && phong.id && soNguoiThat > 1 && laChuPhong);
    const goiAi = (kieuSk, taoDl, fn) => async function (ten) {
      const kq = await fn.apply(mc, arguments);
      if (kq && kq.ok && phatMangCan()) {
        const dl = taoDl.apply(null, arguments);
        if (dl) guiMang(ten, kieuSk, dl);
      }
      return kq;
    };
    const tacVuAi = {
      guiLenh: goiAi("gui_lenh", (t, idDonVi, lenh) => ({ idDonVi, lenh }), mc.guiLenh),
      lenhQuan: goiAi("lenh_quan", (t, ds) => ({ ds }), mc.lenhQuan),
      xay: goiAi("xay", (t, yeuCau) => ({ yeuCau }), mc.xay),
      xayXong: goiAi("xay_xong", (t, id) => ({ id }), mc.xayXong),
      sinhNongDan: goiAi("sinh_nong_dan", () => ({}), mc.sinhNongDan),
      xepLinh: goiAi("xep_linh", (t, id, loai, so, bienThe) => ({ id, loai, so, bienThe }), mc.xepLinh),
      diemTapHop: goiAi("diem_tap_hop", (t, id, x, z) => ({ id, x, z }), mc.diemTapHop),
      guiThuHoach: goiAi("thu_hoach", (t, ds) => ({ ds }), mc.guiThuHoach),
      trongLai: goiAi("trong_lai", (t, id) => ({ id }), mc.trongLai),
      suaCt: goiAi("sua_ct", (t, id) => ({ id }), mc.suaCt),
      tqDanh: goiAi("tq_danh", (t, ds, dich) => ({ ds, dich }), mc.tqDanh),
      tqVao: goiAi("tq_vao", (t, tran, ds) => ({ tran, ds }), mc.tqVao),
      tqRut: goiAi("tq_rut", (t, tran, ds) => ({ tran, ds }), mc.tqRut),
      tqDanhCt: goiAi("tq_danh_ct", (t, ds, ct) => ({ ds, ct }), mc.tqDanhCt),
      tqPhep: goiAi("tq_phep", (t, tran, maLuot, hu) => ({ tran, maLuot, hu }), mc.tqPhep)
    };
    const boNaoAi = goc.KC_DT_MAY_CHOI_TD && typeof goc.KC_DT_MAY_CHOI_TD.taoBoNao === "function"
      ? goc.KC_DT_MAY_CHOI_TD.taoBoNao({
        mc,
        cauHinh: CH,
        cauHinhTranDau: CTD,
        dsBen,
        phong,
        vaiTro,
        tacVu: tacVuAi,
        dangKyMaLuot: ml => maLuotHopLe.add(ml)
      })
      : null;

    const goiCv = (kieuSk, taoDl, fn) => async function (ten) {
      const kq = await fn.apply(mc, arguments);
      if (kq && kq.ok && o.ketNoi && phong.id && soNguoiThat > 1) {
        const dl = taoDl.apply(null, arguments);
        if (dl) guiMang(ten, kieuSk, dl);
      }
      return kq;
    };
    const tacVuCv = {
      guiLenh: goiCv("gui_lenh", (t, idDonVi, lenh) => ({ idDonVi, lenh }), mc.guiLenh),
      lenhQuan: goiCv("lenh_quan", (t, ds) => ({ ds }), mc.lenhQuan),
      tqDanh: goiCv("tq_danh", (t, ds, dich) => ({ ds, dich }), mc.tqDanh),
      tqVao: goiCv("tq_vao", (t, tran, ds) => ({ tran, ds }), mc.tqVao),
      tqRut: goiCv("tq_rut", (t, tran, ds) => ({ tran, ds }), mc.tqRut),
      tqDanhCt: goiCv("tq_danh_ct", (t, ds, ct) => ({ ds, ct }), mc.tqDanhCt)
    };
    const lanhDia = mc._lanhDia || null;

    function kcToiCt(ct, px, pz) {
      if (!ct) return Infinity;
      const dx = Math.max(ct.x - px, 0, px - (ct.x + (ct.rong || 2)));
      const dz = Math.max(ct.y - pz, 0, pz - (ct.y + (ct.sau || 2)));
      return Math.hypot(dx, dz);
    }

    function laQuanChienDauCv(loai) {
      if (!laQuanLoai(loai)) return false;
      const m = CH.quan && CH.quan.loai && CH.quan.loai[loai];
      return !m || so(m.nhipDanh, 0) > 0;
    }

    function layChiSoDv(d, benObj) {
      const toc = (benObj && benObj.toc) || "nhan";
      const thoiKy = (benObj && benObj.thoiKy) || "do_da";
      if (d.loai === "thu_linh") {
        const tl = (CTD.thuLinh && CTD.thuLinh[toc]) || { hp: 100 };
        return { hp: so(tl.hp, 100), tam: 1.5, tamToiThieu: 0, tocDo: (CH.lang && CH.lang.tocDo && CH.lang.tocDo.di) || 3 };
      }
      if (d.loai === "nong_dan") {
        const nd = (CTD.nongDan && CTD.nongDan.chiSo && CTD.nongDan.chiSo[toc]) || { hp: 60 };
        return { hp: so(nd.hp, 60), tam: 1.2, tamToiThieu: 0, tocDo: (CH.lang && CH.lang.tocDo && CH.lang.tocDo.di) || 3 };
      }
      if (QUAN) return QUAN.chiSoLinh(d.loai, { bienThe: d.bienThe || undefined, toc, cap: 1, thoiKy });
      const m = (CH.quan && CH.quan.loai && CH.quan.loai[d.loai]) || {};
      return { hp: so(m.hp, 60), tam: so(m.tam, 1.2), tamToiThieu: so(m.tamToiThieu, 0), tocDo: so(m.tocDo, 1.4) };
    }

    function nguoiDieuHanhCoVan() {
      if (soNguoiThat <= 1) return true;
      const stMinh = coVan ? coVan.trangThai(tenMinh) : null;
      if (stMinh && stMinh.dangTiepQuan) return false;
      if (laChuPhong) return true;
      const online = dsBen
        .filter(x => !x.laMay && !x.daLoai && !(coVan && coVan.trangThai(x.tenMc)?.dangTiepQuan))
        .sort((a, z) => a.id - z.id);
      return online.length > 0 && online[0].tenMc === tenMinh;
    }

    function taoChienTruongCoVan(b, bay, tt) {
      const tenMc = b.tenMc;
      const lang = mc._thachDau.lang();
      const suongRaw = mc._thachDau.suongCua(tenMc);
      const suong = suongRaw && suongRaw.suong ? suongRaw.suong : suongRaw;
      const tranMap = new Map();
      const ctBiDanhSet = new Set();
      const dvBiDanhSet = new Set();
      for (const tr of tt.tranQuan || []) {
        if (tr.ket) continue;
        const lienQuanTa = cungDoi(tr.benA, tenMc) || cungDoi(tr.benB, tenMc);
        for (const e of tr.tv || []) {
          if (e.roi != null) continue;
          if (!tranMap.has(e.id)) tranMap.set(e.id, { tr, e, lienQuanTa });
          if (lienQuanTa && cungDoi(e.chu, tenMc)) {
            if (e.ct) ctBiDanhSet.add(-e.id);
            else dvBiDanhSet.add(e.id);
          }
        }
      }

      const cuaMinh = mc._thachDau.cuaBe(tenMc);
      const donViTa = [];
      for (const d of cuaMinh) {
        if (d.mau === 0) continue;
        if (d.loai === "thu_linh" && tt.be[tenMc] && tt.be[tenMc].nghiDen > bay) continue;
        const p = mc._thachDau.viTri(d);
        const cs = layChiSoDv(d, b);
        const tvInfo = tranMap.get(d.id);
        const hpToiDa = (tvInfo && tvInfo.e.toiDa) || cs.hp || 60;
        const hp = tvInfo ? tvInfo.e.hp : (typeof d.mau === "number" ? d.mau : hpToiDa);
        if (hp <= 0) continue;
        const dangDanh = !!(tvInfo && tvInfo.lienQuanTa);
        let mucTieuId = null;
        if (dangDanh) {
          const dichTrongTran = (tvInfo.tr.tv || []).find(x => x.roi == null && x.hp > 0 && !cungDoi(x.chu, tenMc));
          if (dichTrongTran) mucTieuId = dichTrongTran.id;
        }
        const ranh = !dangDanh && (!d.lenh || !d.lenh.den || p.xong !== false);
        const mLoai = CH.quan && CH.quan.loai && CH.quan.loai[d.loai];
        donViTa.push({
          id: d.id,
          loai: d.loai,
          laThuLinh: d.loai === "thu_linh",
          chiDanhCongTrinh: !!(mLoai && mLoai.chiDanhCongTrinh),
          x: p.x,
          z: p.z,
          hp,
          hpToiDa,
          tamDanh: cs.tam >= 2.5 ? cs.tam + 0.5 : 2.1,
          dangDanh,
          mucTieuId,
          ranh
        });
      }

      // Tôn trọng sương mù thật: chỉ đưa địch ở ô SÁNG (công trình không ở ô ĐEN)
      const dichThay = [];
      for (const d of tt.donVi) {
        if (cungDoi(d.chu, tenMc) || d.mau === 0) continue;
        if (d.loai === "thu_linh" && tt.be[d.chu] && tt.be[d.chu].nghiDen > bay) continue;
        const p = mc._thachDau.viTri(d);
        if (suong && suong.muc(Math.floor(p.x), Math.floor(p.z)) !== BD.SANG) continue;
        const bDich = benTheoTen[chuanTen(d.chu)];
        const cs = layChiSoDv(d, bDich);
        const tvInfo = tranMap.get(d.id);
        const hpToiDa = (tvInfo && tvInfo.e.toiDa) || cs.hp || 60;
        const hp = tvInfo ? tvInfo.e.hp : (typeof d.mau === "number" ? d.mau : hpToiDa);
        if (hp <= 0) continue;
        const dangTanCong = !!(tvInfo && tvInfo.lienQuanTa);
        let mucTieuId = null;
        if (dangTanCong) {
          const taTrongTran = (tvInfo.tr.tv || []).find(x => x.roi == null && x.hp > 0 && cungDoi(x.chu, tenMc));
          if (taTrongTran) mucTieuId = taTrongTran.id;
        }
        dichThay.push({
          id: d.id,
          loai: d.loai,
          laCongTrinh: false,
          laThuLinh: d.loai === "thu_linh",
          x: p.x,
          z: p.z,
          hp,
          hpToiDa,
          mucTieuId,
          dangTanCong
        });
      }
      for (const c of tt.congTrinh) {
        if (c.hongLuc || cungDoi(c.chu, tenMc)) continue;
        let thay = false;
        const r = c.rong || 2, s = c.sau || 2;
        for (let oy = c.y; oy < c.y + s && !thay; oy++) {
          for (let ox = c.x; ox < c.x + r; ox++) {
            if (!suong || suong.muc(ox, oy) !== BD.DEN) { thay = true; break; }
          }
        }
        if (!thay) continue;
        const tvInfo = tranMap.get(-c.id);
        const hpToiDa = (tvInfo && tvInfo.e.toiDa) || c.mauToiDa || 500;
        const hp = tvInfo ? tvInfo.e.hp : (typeof c.mau === "number" ? c.mau : hpToiDa);
        if (hp <= 0) continue;
        dichThay.push({
          id: -c.id,
          loai: c.loai,
          laCongTrinh: true,
          laThuLinh: false,
          x: c.x + r / 2,
          z: c.y + s / 2,
          hp,
          hpToiDa,
          mucTieuId: null,
          dangTanCong: false
        });
      }

      const diemBaoVe = [];
      let leu = null, tramXa = null;
      for (const c of tt.congTrinh) {
        if (c.chu !== tenMc || c.hongLuc || !c.xongLuc) continue;
        const loaiBv = c.loai === "leu" ? "nha_chinh"
          : c.loai === "tram_xa" ? "tram_xa"
            : (c.loai === "tru_ten" || c.loai === "thap_canh") ? "tru" : "khac";
        if (c.loai === "leu" && !leu) leu = c;
        if (c.loai === "tram_xa" && !ctBiDanhSet.has(c.id) && !tramXa) tramXa = c;
        diemBaoVe.push({
          id: -c.id,
          loai: loaiBv,
          x: c.x + (c.rong || 2) / 2,
          z: c.y + (c.sau || 2) / 2,
          uuTien: loaiBv === "nha_chinh" ? 10 : loaiBv === "tram_xa" ? 6 : 0,
          biDanh: ctBiDanhSet.has(c.id)
        });
      }
      const tlTa = donViTa.find(u => u.laThuLinh);
      if (tlTa) {
        diemBaoVe.push({
          id: tlTa.id,
          loai: "thu_linh",
          x: tlTa.x,
          z: tlTa.z,
          uuTien: 20,
          biDanh: dvBiDanhSet.has(tlTa.id)
        });
      }

      const ctRut = tramXa || leu;
      const diemRut = ctRut ? { x: ctRut.x + (ctRut.rong || 2) / 2, z: ctRut.y + (ctRut.sau || 2) / 2 } : null;

      return {
        donViTa,
        dichThay,
        diemBaoVe,
        vongGioiHan: null,
        diemRut,
        heSoKhac: QUAN ? ((a, z) => QUAN.heSoKhac(a, z)) : undefined,
        _lang: lang
      };
    }

    async function thucThiLenhCoVan(b, dsLenh, bay, tt) {
      if (!Array.isArray(dsLenh) || !dsLenh.length) return 0;
      const tenMc = b.tenMc;
      const lang = mc._thachDau.lang();
      const LUOI = goc.KC_DT_LUOI;
      const cuaMinh = mc._thachDau.cuaBe(tenMc);
      const mapDv = new Map(cuaMinh.map(d => [d.id, d]));
      const tranTheoDv = new Map();
      const tranTheoDich = new Map();
      for (const tr of tt.tranQuan || []) {
        if (tr.ket) continue;
        const lienQuanTa = cungDoi(tr.benA, tenMc) || cungDoi(tr.benB, tenMc);
        for (const e of tr.tv || []) {
          if (e.roi != null || e.hp <= 0) continue;
          if (cungDoi(e.chu, tenMc)) tranTheoDv.set(e.id, tr);
          else if (lienQuanTa && !tranTheoDich.has(e.id)) tranTheoDich.set(e.id, tr);
        }
      }
      const timODich = (tx, tz) => {
        const ox = Math.max(0, Math.min(lang.W - 1, Math.floor(tx)));
        const oz = Math.max(0, Math.min(lang.H - 1, Math.floor(tz)));
        if (LUOI && LUOI.diDuoc(lang.luoi, ox, oz) && !(lanhDia && lanhDia.chuO(ox, oz, tenMc))) return [ox, oz];
        if (LUOI && typeof LUOI.oTrongGan === "function") {
          const g = LUOI.oTrongGan(lang.luoi, ox, oz, null, 6);
          if (g && !(lanhDia && lanhDia.chuO(g.x, g.y, tenMc))) return [g.x, g.y];
        }
        return null;
      };

      let soDaAp = 0;
      for (const lenh of dsLenh) {
        if (!lenh || !Array.isArray(lenh.ids) || !lenh.ids.length) continue;
        const dsDv = lenh.ids.map(id => mapDv.get(id)).filter(d => d && d.mau !== 0);
        if (!dsDv.length) continue;

        if (lenh.kieu === "rut" || lenh.kieu === "di" || lenh.kieu === "ho_tro_thu_linh") {
          if (lenh.kieu === "rut") {
            const gomTran = new Map();
            for (const d of dsDv) {
              const tr = tranTheoDv.get(d.id);
              if (tr) {
                if (!gomTran.has(tr.id)) gomTran.set(tr.id, []);
                gomTran.get(tr.id).push(d.id);
              }
            }
            for (const [tid, idsRut] of gomTran.entries()) {
              await tacVuCv.tqRut(tenMc, tid, idsRut);
            }
          }
          const oDich = timODich(lenh.x, lenh.z);
          if (!oDich) continue;
          const payloadLinh = [];
          for (const d of dsDv) {
            const p = mc._thachDau.viTri(d);
            if (d.loai === "thu_linh") {
              const kq = await tacVuCv.guiLenh(tenMc, d.id, { tu: [p.x, p.z], den: oDich });
              if (kq && kq.ok) soDaAp++;
            } else {
              const cs = layChiSoDv(d, b);
              payloadLinh.push({
                id: d.id,
                tu: [p.x, p.z],
                den: oDich,
                toc: cs.tocDo,
                kieu: lenh.kieu === "rut" ? "ve" : "di",
                bia: null
              });
            }
          }
          if (payloadLinh.length) {
            const kq = await tacVuCv.lenhQuan(tenMc, payloadLinh);
            if (kq && kq.ok) soDaAp++;
          }
          continue;
        }

        if (lenh.kieu === "danh" && lenh.mucTieuId != null) {
          const danhCt = lenh.mucTieuId < 0;
          const ctMuc = danhCt ? tt.congTrinh.find(c => c.id === -lenh.mucTieuId && !c.hongLuc) : null;
          const dvMuc = !danhCt ? tt.donVi.find(d => d.id === lenh.mucTieuId && d.mau !== 0) : null;
          if (!ctMuc && !dvMuc) continue;
          const tamDich = danhCt
            ? { x: ctMuc.x + (ctMuc.rong || 2) / 2, z: ctMuc.y + (ctMuc.sau || 2) / 2 }
            : mc._thachDau.viTri(dvMuc);
          const idsTrongTam = [];
          const payloadDi = [];
          const diTl = [];

          for (const d of dsDv) {
            const p = mc._thachDau.viTri(d);
            const cs = layChiSoDv(d, b);
            const tamDanh = cs.tam >= 2.5 ? cs.tam + 0.5 : (danhCt ? 2.0 : 2.1);
            const kc = danhCt ? kcToiCt(ctMuc, p.x, p.z) : Math.hypot(p.x - tamDich.x, p.z - tamDich.z);
            if (kc <= tamDanh) {
              idsTrongTam.push(d.id);
              continue;
            }
            let oDich = null;
            if (BD && typeof BD.timDuongDanh === "function") {
              const kqD = BD.timDuongDanh(lang, { x: p.x, z: p.z }, danhCt ? { ct: ctMuc } : tamDich, Math.max(1.5, tamDanh - 0.15), {
                chu: tenMc,
                choPhep: (ox, oy) => !(lanhDia && lanhDia.chuO(ox, oy, tenMc)),
                tamToiThieu: cs.tamToiThieu || 0,
                buocToiDa: Math.min(lang.W * lang.H, Math.max(2048, lang.W * 48)),
                batBuocDi: true
              });
              if (kqD && kqD.dich) oDich = [kqD.dich.x, kqD.dich.y];
            }
            if (!oDich) oDich = timODich(tamDich.x, tamDich.z);
            if (!oDich) continue;
            if (d.loai === "thu_linh") diTl.push({ id: d.id, tu: [p.x, p.z], den: oDich });
            else payloadDi.push({ id: d.id, tu: [p.x, p.z], den: oDich, toc: cs.tocDo, kieu: "tien_danh", bia: danhCt ? null : dvMuc.id });
          }

          if (idsTrongTam.length) {
            const tranHien = tranTheoDich.get(lenh.mucTieuId) || null;
            let kq = null;
            if (tranHien) kq = await tacVuCv.tqVao(tenMc, tranHien.id, idsTrongTam);
            else if (danhCt) kq = await tacVuCv.tqDanhCt(tenMc, idsTrongTam, ctMuc.id);
            else kq = await tacVuCv.tqDanh(tenMc, idsTrongTam, dvMuc.id);
            if (kq && kq.ok) soDaAp++;
            else if (kq && kq.ma === "xa_qua") {
              const oDich = timODich(tamDich.x, tamDich.z);
              if (oDich) {
                for (const uid of idsTrongTam) {
                  const d = mapDv.get(uid);
                  if (!d) continue;
                  const p = mc._thachDau.viTri(d);
                  if (d.loai === "thu_linh") diTl.push({ id: d.id, tu: [p.x, p.z], den: oDich });
                  else {
                    const cs = layChiSoDv(d, b);
                    payloadDi.push({ id: d.id, tu: [p.x, p.z], den: oDich, toc: cs.tocDo, kieu: "tien_danh", bia: danhCt ? null : dvMuc.id });
                  }
                }
              }
            }
          }
          for (const l of diTl) {
            const kq = await tacVuCv.guiLenh(tenMc, l.id, { tu: l.tu, den: l.den });
            if (kq && kq.ok) soDaAp++;
          }
          if (payloadDi.length) {
            const kq = await tacVuCv.lenhQuan(tenMc, payloadDi);
            if (kq && kq.ok) soDaAp++;
          }
        }
      }
      return soDaAp;
    }

    async function chayChuKy() {
      if (daHuy || ketQuaTran) return;
      const bay = gio();
      const tt = mc._thachDau.tt();
      for (const b of dsBen) {
        if (!b.daLoai && tt.be[b.tenMc]) mc._thachDau.songLai(b.tenMc, bay);
      }
      mc._thachDau.boTranCu(bay);
      mc._thachDau.quaiBu(bay);
      if (boNaoAi && (soNguoiThat <= 1 || laChuPhong)) {
        await boNaoAi.buocChuKy(bay);
      }
      capNhatVaiTroVaVq(bay);
      if (coVan && nguoiDieuHanhCoVan()) {
        const tick = tickHienTai();
        const dsGc = [];
        for (const b of dsBen) {
          if (b.laMay || b.daLoai) continue;
          const stCv = coVan.trangThai(b.tenMc);
          if (!stCv || !stCv.dangTiepQuan) continue;

          // Nhánh B: điều quân chiến đấu theo cấp Cố vấn (tôn trọng sương mù thật, không hiện thông báo)
          if (typeof coVan.dieuQuan === "function") {
            const ctCv = taoChienTruongCoVan(b, bay, tt);
            const lenhCv = coVan.dieuQuan(b.tenMc, tick, ctCv);
            if (lenhCv && lenhCv.length) {
              await thucThiLenhCoVan(b, lenhCv, bay, tt);
            }
          }

          // Nhánh A: trả lời câu hỏi thay khi quân đang giao chiến
          const tr = (tt.tranQuan || []).find(t => !t.ket && (cungDoi(t.benA, b.tenMc) || cungDoi(t.benB, b.tenMc)));
          if (!tr) continue;
          const ttVt = vaiTro ? vaiTro.xet(b.id, b.doi, tick) : null;
          const vai = (ttVt && ttVt.vaiTro) || (cungDoi(tr.benA, b.tenMc) ? "cong" : "thu");
          dsGc.push({
            ben: b.id,
            tenMc: b.tenMc,
            vaiTro: vai,
            trongCuaSo: ttVt && ttVt.vaiTro ? ttVt.trongCuaSo : true
          });
        }
        if (dsGc.length) {
          const dsKqCv = coVan.buoc(tick, dsGc);
          for (const kqCv of dsKqCv) {
            await apHieuUngChoBen(kqCv.tenMc, kqCv);
          }
        }
      }
      xetThangThua(bay);
    }

    // ---------------- ĐỒNG BỘ MẠNG & XỬ THUA RỚT MẠNG ----------------
    async function guiMang(tenNguoi, kieu, duLieu) {
      if (!o.ketNoi || !phong.id || typeof o.ketNoi.guiSuKien !== "function") return null;
      try {
        return await o.ketNoi.guiSuKien(phong.id, Object.assign({ kieu, tenMc: chuanTen(tenNguoi), nguoiGui: tenMinh }, duLieu || {}));
      } catch (e) {
        return null;
      }
    }

    async function apSuKienMang(sk) {
      const dl = sk && sk.duLieu ? sk.duLieu : sk;
      if (!dl || !dl.kieu) return;
      const benId = sk.ben || dl.ben;
      const bGui = (dl.tenMc && benTheoTen[chuanTen(dl.tenMc)]) || (benId && benTheoId[benId]) || null;
      const tenGui = bGui ? bGui.tenMc : chuanTen(dl.tenMc);

      if (dl.kieu === "mat_ket_noi_thua") {
        const bThua = benTheoId[benId] || benTheoTen[chuanTen(dl.ten)];
        if (bThua && !bThua.daLoai) {
          bThua.matKetNoiThua = true;
          bThua.daLoai = true;
          mc._thachDau.loaiBen(bThua.tenMc);
          suKienThongBao.push(bThua.ten + " mất kết nối quá " + (phong.rotMangThuaGiay || 60) + "s — xử thua.");
        }
        return;
      }
      if (dl.kieu === "co_van_cai_dat") {
        const tenCv = chuanTen(dl.ten || dl.tenMc || (bGui && bGui.tenMc));
        if (coVan && tenCv) coVan.datChoPhep(tenCv, dl.choPhep !== false);
        return;
      }
      if (dl.kieu === "co_van_tiep_quan") {
        const tenCv = chuanTen(dl.ten || dl.tenMc || (bGui && bGui.tenMc));
        if (coVan && tenCv) coVan.tiepQuan(tenCv, sk.tick != null ? sk.tick : tickHienTai(), { cap: dl.cap, ep: true });
        return;
      }
      if (dl.kieu === "co_van_tra_quyen") {
        const tenCv = chuanTen(dl.ten || dl.tenMc || (bGui && bGui.tenMc));
        if (coVan && tenCv) coVan.traQuyen(tenCv, sk.tick != null ? sk.tick : tickHienTai());
        return;
      }
      if (dl.kieu === "dau_hang") {
        if (bGui && !bGui.daLoai) {
          bGui.dauHang = true;
          bGui.daLoai = true;
          mc._thachDau.loaiBen(bGui.tenMc);
          suKienThongBao.push(bGui.ten + " đã đầu hàng.");
        }
        return;
      }
      // Lệnh của chính máy mình gửi lên đã áp cục bộ rồi (nhưng nhận lệnh AI từ chủ phòng & hiệu ứng đánh ngược đối thủ)
      if (!tenGui) return;
      if (dl.nguoiGui ? chuanTen(dl.nguoiGui) === tenMinh : tenGui === tenMinh) return;

      if (dl.kieu === "gui_lenh") await mc.guiLenh(tenGui, dl.idDonVi, dl.lenh);
      else if (dl.kieu === "lenh_quan") await mc.lenhQuan(tenGui, dl.ds);
      else if (dl.kieu === "xay") await mc.xay(tenGui, dl.yeuCau);
      else if (dl.kieu === "xay_tuong") await mc.xayTuong(tenGui, dl.dsO);
      else if (dl.kieu === "xay_xong") await mc.xayXong(tenGui, dl.id);
      else if (dl.kieu === "sinh_nong_dan") await mc.sinhNongDan(tenGui);
      else if (dl.kieu === "xep_linh") await mc.xepLinh(tenGui, dl.id, dl.loai, dl.so, dl.bienThe);
      else if (dl.kieu === "huy_linh") await mc.huyLinh(tenGui, dl.id, dl.viTri);
      else if (dl.kieu === "diem_tap_hop") await mc.diemTapHop(tenGui, dl.id, dl.x, dl.z);
      else if (dl.kieu === "thu_hoach") await mc.guiThuHoach(tenGui, dl.ds);
      else if (dl.kieu === "trong_lai") await mc.trongLai(tenGui, dl.id);
      else if (dl.kieu === "pha_huy") await mc.phaHuy(tenGui, dl.id);
      else if (dl.kieu === "sua_ct") await mc.suaCt(tenGui, dl.id);
      else if (dl.kieu === "tq_danh") await mc.tqDanh(tenGui, dl.ds, dl.dich);
      else if (dl.kieu === "tq_vao") await mc.tqVao(tenGui, dl.tran, dl.ds);
      else if (dl.kieu === "tq_rut") await mc.tqRut(tenGui, dl.tran, dl.ds);
      else if (dl.kieu === "tq_danh_ct") await mc.tqDanhCt(tenGui, dl.ds, dl.ct);
      else if (dl.kieu === "tq_phep") { maLuotHopLe.add(dl.maLuot); await mc.tqPhep(tenGui, dl.tran, dl.maLuot, dl.hu); }
    }

    async function dongBoMang() {
      if (daHuy || ketQuaTran || !o.ketNoi || !phong.id || dangDongBo) return;
      dangDongBo = true;
      try {
        const kq = await o.ketNoi.dongBo(phong.id, sauStt);
        if (!kq || !kq.thanhCong) {
          lanDongBoLoi++;
          if (lanDongBoLoi >= 2) trangThaiMang = "mat_mang";
          return;
        }
        lanDongBoLoi = 0;
        dongBoThanhCongCuoi = gio();
        trangThaiMang = "tot";
        for (const sk of kq.dsSuKien || []) {
          if (sk.stt > sauStt) sauStt = sk.stt;
          await apSuKienMang(sk);
        }
        if (kq.trangThai === "ket_thuc" && kq.ketQua && !ketQuaTran) {
          ketQuaTran = Object.assign({ ketThuc: true }, kq.ketQua);
        }
        xetThangThua(gio());
      } catch (e) {
        lanDongBoLoi++;
        if (lanDongBoLoi >= 2) trangThaiMang = "mat_mang";
      } finally {
        dangDongBo = false;
      }
    }

    if (typeof o.tuDongChay !== "boolean" || o.tuDongChay) {
      timerMoPhong = setInterval(() => { chayChuKy(); }, 500);
      if (o.ketNoi && phong.id) {
        timerDongBo = setInterval(() => { dongBoMang(); }, Math.max(450, nhipMs * 5));
      }
    }

    // ---------------- HỎI ĐÁP TRONG TRẬN & KHO CÂU QUÁI LỌC THEO MÔN ----------------
    const daHoiIds = [];
    let cauGia = null;
    let chamLucGia = 0;
    let khoMonGia = null;
    const maTranKhoa = String(phong.id || ("td_" + (phong.hatGiong || 123456)));

    async function damBaoKhoMonGia() {
      if (khoMonGia) return khoMonGia;
      await MC.napBoSinh();
      const NK = goc.KC_DT_NGUON_KHO;
      const mon = phong.mon && phong.mon !== "tat_ca" ? phong.mon : "toan";
      const nguonSinh = {};
      if (mon === "toan" && goc.KC_DT_SINH_TOAN) nguonSinh.toan = goc.KC_DT_SINH_TOAN;
      else if (mon === "tieng_anh" && goc.KC_DT_SINH_TA) nguonSinh.tieng_anh = goc.KC_DT_SINH_TA.tao ? goc.KC_DT_SINH_TA.tao() : goc.KC_DT_SINH_TA;
      else if (phong.mon === "tat_ca") {
        if (goc.KC_DT_SINH_TOAN) nguonSinh.toan = goc.KC_DT_SINH_TOAN;
        if (goc.KC_DT_SINH_TA) nguonSinh.tieng_anh = goc.KC_DT_SINH_TA.tao ? goc.KC_DT_SINH_TA.tao() : goc.KC_DT_SINH_TA;
      }
      if (NK && Object.keys(nguonSinh).length) {
        khoMonGia = NK.khoGia(nguonSinh, { soMoiO: 10 });
        if (goc) goc.__tdKhoGiaQuai = khoMonGia;
        return khoMonGia;
      }
      // Dự phòng các môn còn lại (Khoa học, Lịch sử, Địa lí...) chưa có bộ sinh JS
      const dsMau = NGAN_HANG_MON[mon] || NGAN_HANG_MON.toan;
      const daCham = new Map();
      khoMonGia = {
        goi: async (ham, ts) => {
          const h = ts || {};
          if (ham === "o") {
            return { ok: true, o: [1, 2, 3, 4, 5].map(lop => ({ mon, chuDe: mon, lop, muc: "vua", n: dsMau.length })) };
          }
          if (ham === "lo") {
            const ra = dsMau.map((c, idx) => ({
              id: 80000 + idx + 1,
              mon,
              chuDe: mon,
              lopTu: 3,
              lopDen: 3,
              muc: "vua",
              noiDung: c.noiDung,
              dapAn: c.dapAn.slice()
            }));
            return { ok: true, cau: ra };
          }
          if (ham === "cham") {
            const idx = (Number(h.id) - 80001);
            const c = dsMau[idx];
            if (!c) return { ok: false, ma: "cau" };
            const cu = daCham.get(h.maLuot);
            const dung = cu != null ? cu : Number.isInteger(h.chon) && h.chon === c.dung;
            daCham.set(h.maLuot, dung);
            return { ok: true, dung, dapAnDung: c.dung, loiGiai: c.loiGiai || "", cu: cu != null };
          }
          return { ok: false, ma: "lenh" };
        },
        dap: id => {
          const c = dsMau[Number(id) - 80001];
          return c ? c.dung : null;
        },
        daCham: ma => (daCham.has(ma) ? daCham.get(ma) : null)
      };
      if (goc) goc.__tdKhoGiaQuai = khoMonGia;
      return khoMonGia;
    }

    async function apHieuUngChoBen(tenBenMucTieu, kqCham) {
      if (!kqCham || !HU || !Array.isArray(kqCham.hieuUng) || !kqCham.hieuUng.length) return [];
      const bAp = benTheoTen[chuanTen(tenBenMucTieu)] || benMinhObj;
      const tenAp = bAp.tenMc;
      const tt = mc._thachDau.tt();
      const maLuot = "td_" + Date.now().toString(36) + "_" + Math.floor(rng() * 1e6).toString(36) + (kqCham.tuCoVan ? "_cv" : "");
      const suKien = HU.taoSuKienTran(bAp.id, kqCham.hieuUng, {});
      if (!suKien.length) return [];
      const hu = suKien[0];
      const phepGoc = hu.loaiPhep === "tang_cong"
        ? { kieu: "tang_cong", heSo: hu.heSo || 1.3, giay: hu.giay || 8 }
        : hu.loaiPhep === "tang_thu"
          ? { kieu: "tang_thu", heSo: Math.max(0.4, 1 - (hu.tang || 0.25)), giay: hu.giay || 8 }
          : hu.loaiPhep === "giam_thu"
            ? { kieu: "tang_cong", heSo: 1 + (hu.giam || 0.15), giay: hu.giay || 8 }
            : null;
      if (!phepGoc) return suKien;

      const bay = gio();
      const beAp = tt.be && tt.be[tenAp];
      const tlAp = tt.donVi.find(d => d.chu === tenAp && d.loai === "thu_linh");
      const pTl = tlAp && tlAp.mau !== 0 && (!beAp || (beAp.nghiDen || 0) <= bay)
        ? mc._thachDau.viTri(tlAp)
        : null;
      const bk = ((CTD.phep || {}).banKinhHienDien) || ((CH.quan && CH.quan.hoTro && CH.quan.hoTro.banKinhHienDien) || 8);
      const heSoHuAnh = Math.max(0.1, Math.min(1, so(((CTD.phep || {}).heSoHuAnh), so((CH.quan && CH.quan.hoTro && CH.quan.hoTro.heSoHuAnh), 0.8))));

      const dsTran = (tt.tranQuan || []).filter(t => !t.ket && (cungDoi(t.benA, tenAp) || cungDoi(t.benB, tenAp)));
      maLuotHopLe.add(maLuot);
      for (let i = 0; i < dsTran.length; i++) {
        const tr = dsTran[i];
        const ml = maLuot + "_" + i;
        maLuotHopLe.add(ml);
        const tenDich = cungDoi(tr.benA, tenAp) ? tr.benB : tr.benA;
        if (hu.loaiPhep === "giam_thu" && (!tenDich || cungDoi(tenDich, tenAp))) continue;
        const tenNhan = hu.loaiPhep === "giam_thu" ? tenDich : tenAp;
        const coMat = !!(pTl && Math.hypot(pTl.x - tr.x, pTl.z - tr.z) <= bk);
        const hs = coMat ? 1 : heSoHuAnh;
        const phepT = { kieu: phepGoc.kieu, giay: phepGoc.giay, nguoi: coMat ? "thu_linh" : "hu_anh", heSoNguoi: hs };
        if (phepGoc.kieu === "tang_cong") {
          phepT.heSo = Math.round((1 + (phepGoc.heSo - 1) * hs) * 1000) / 1000;
        } else if (phepGoc.kieu === "tang_thu") {
          phepT.heSo = Math.round((1 - (1 - phepGoc.heSo) * hs) * 1000) / 1000;
        }
        if (i === 0) {
          hu.nguoi = phepT.nguoi;
          hu.heSoNguoi = hs;
        }
        await mc.tqPhep(tenNhan, tr.id, ml, phepT);
        await guiMang(tenNhan, "tq_phep", { tran: tr.id, maLuot: ml, hu: phepT });
      }
      return suKien;
    }

    function apHieuUngVaoTran(kqCham) {
      return apHieuUngChoBen(tenMinh, kqCham);
    }

    async function tdPhatCau(ts) {
      const p = ts || {};
      const tick = tickHienTai();
      const ttVt = vaiTro ? vaiTro.xet(benMinhObj.id, benMinhObj.doi, tick) : { vaiTro: "cong", trongCuaSo: true };
      const vt = p.vaiTro || ttVt.vaiTro || "cong";
      const trongCuaSo = p.trongCuaSo != null ? !!p.trongCuaSo : ttVt.trongCuaSo;
      const goiRpc = o.goiRpc || (goc && goc.kcGoiRpc);
      const ktCv = coVan ? coVan.duocTraLoiThuCong(tenMinh, tick) : { choPhep: true, lyDo: "", choGiay: 0 };
      if (!ktCv.choPhep && ktCv.lyDo === "co_van_dang_giu") {
        throw new Error("co_van_dang_giu");
      }

      if (!o.laGia && goiRpc && o.maPhien && tenTaiKhoan) {
        const kq = await goiRpc("kc_dt_td_phat_cau", {
          p_ten: tenTaiKhoan,
          p_ma_phien: o.maPhien,
          p_ma_tran: maTranKhoa,
          p_mon: phong.mon === "tat_ca" ? null : phong.mon,
          p_vai_tro: vt,
          p_trong_cua_so: trongCuaSo,
          p_bo_qua: daHoiIds.slice(-30)
        });
        if (!kq || !kq.thanhCong) {
          if (kq && kq.ma === "hoi_chieu") return { hoiChieu: kq.choGiay || 3, vaiTro: vt };
          throw new Error((kq && kq.ma) || "mang");
        }
        const cau = Object.assign({}, kq.cau, { maLuot: kq.maLuot });
        if (cau.id != null && !daHoiIds.includes(cau.id)) daHoiIds.push(cau.id);
        return { cau, conGiay: kq.conGiay, hanGiay: kq.hanGiay, hoiChieuGiay: kq.hoiChieuGiay, vaiTro: kq.vaiTro || vt };
      }

      const now = gio();
      const hd = CTD.hoiDap || {};
      const hanGiay = hd.hanGiay || 15;
      const hoiChieuGiay = hd.hoiChieuGiay || 3;
      if (cauGia && !cauGia.daCham && now < cauGia.hanMs) {
        return { cau: cauGia.cau, conGiay: Math.max(0.2, (cauGia.hanMs - now) / 1000), hanGiay, hoiChieuGiay, vaiTro: vt };
      }
      if (!ktCv.choPhep && ktCv.lyDo === "cho_cau_sau") {
        return { hoiChieu: Math.max(0.1, ktCv.choGiay || hoiChieuGiay), hoiChieuGiay, vaiTro: vt };
      }
      if (cauGia && !cauGia.daCham && now >= cauGia.hanMs) {
        cauGia.daCham = true;
        chamLucGia = cauGia.hanMs;
      }
      if (chamLucGia && now < chamLucGia + hoiChieuGiay * 1000) {
        return { hoiChieu: Math.max(0.1, (chamLucGia + hoiChieuGiay * 1000 - now) / 1000), hoiChieuGiay, vaiTro: vt };
      }
      const monDs = Object.keys(NGAN_HANG_MON);
      const monDung = phong.mon === "tat_ca"
        ? monDs[daHoiIds.length % monDs.length]
        : (NGAN_HANG_MON[phong.mon] ? phong.mon : "toan");
      const dsMau = NGAN_HANG_MON[monDung] || NGAN_HANG_MON.toan;
      const mau = dsMau[daHoiIds.length % dsMau.length];
      const id = 91000 + daHoiIds.length + 1;
      daHoiIds.push(id);
      const cau = {
        id,
        mon: monDung,
        chuDe: monDung,
        lop: 3,
        noiDung: mau.noiDung,
        dapAn: mau.dapAn.slice(),
        maLuot: "gia-" + id
      };
      cauGia = { cau, dapAnDung: mau.dung, loiGiai: mau.loiGiai || "", hanMs: now + hanGiay * 1000, daCham: false, vaiTro: vt, trongCuaSo };
      if (goc) goc.__tdKhoGia = { dap: qId => (cauGia && cauGia.cau.id === qId ? cauGia.dapAnDung : null) };
      return { cau, conGiay: hanGiay, hanGiay, hoiChieuGiay, vaiTro: vt };
    }

    async function tdChamCau(ts) {
      const p = ts || {};
      const tick = tickHienTai();
      const ttVt = vaiTro ? vaiTro.xet(benMinhObj.id, benMinhObj.doi, tick) : { vaiTro: "cong", trongCuaSo: true };
      const vt = p.vaiTro || (cauGia && cauGia.vaiTro) || ttVt.vaiTro || "cong";
      const trongCuaSo = p.trongCuaSo != null ? !!p.trongCuaSo : ttVt.trongCuaSo;
      const goiRpc = o.goiRpc || (goc && goc.kcGoiRpc);
      let kq;

      if (!o.laGia && goiRpc && o.maPhien && tenTaiKhoan && p.cau) {
        kq = await goiRpc("kc_dt_td_cham_cau", {
          p_ten: tenTaiKhoan,
          p_ma_phien: o.maPhien,
          p_ma_tran: maTranKhoa,
          p_ma_luot: p.cau.maLuot,
          p_chon: Number.isInteger(p.chon) ? p.chon : null,
          p_vai_tro: vt,
          p_trong_cua_so: trongCuaSo
        });
        if (!kq || !kq.thanhCong) throw new Error((kq && kq.ma) || "mang");
      } else {
        const now = gio();
        const hd = CTD.hoiDap || {};
        const hanGiay = hd.hanGiay || 15;
        const hoiChieuGiay = hd.hoiChieuGiay || 3;
        const hetGio = p.chon == null || (cauGia && now > cauGia.hanMs + 1500);
        const dapAnDung = cauGia ? cauGia.dapAnDung : 0;
        const dung = !hetGio && Number.isInteger(p.chon) && p.chon === dapAnDung;
        if (cauGia) cauGia.daCham = true;
        chamLucGia = now;
        const roll = rng();
        const hieuUng = HU ? HU.tinh({ vaiTro: vt, trongCuaSo, dung, hetGio, xacSuatTung: roll }, CTD) : [];
        kq = { thanhCong: true, dung, hetGio, dapAnDung, loiGiai: cauGia ? cauGia.loiGiai : "", vaiTro: vt, trongCuaSo, roll, hieuUng, hoiChieuGiay, hanGiay };
      }

      const daAp = await apHieuUngVaoTran(kq);
      return Object.assign({}, kq, { daAp });
    }

    // ---------------- HÀM BỌC CHO ENGINE THUNG LŨNG + SẢNH THÁCH ĐẤU ----------------
    const wrapGhi = (tenHam, kieuSk, taoDl, fnGoc) => async function () {
      const kq = await fnGoc.apply(mc, arguments);
      if (kq && kq.ok) {
        const dl = taoDl.apply(null, arguments);
        if (dl) guiMang(arguments[0], kieuSk, dl);
      }
      return kq;
    };

    const api = Object.assign({}, mc, {
      laThachDau: true,
      cungDoi,
      monTran: phong.mon || "toan",
      tenMinh,
      benMinh: () => benMinhObj,
      dsBen: () => dsBen.slice(),
      mauPheTatCa: () => dsBen.map(b => ({
        id: b.id,
        ten: b.tenMc,
        tenHienThi: b.ten,
        doi: b.doi,
        laMay: b.laMay,
        mauHex: b._mauHex,
        mauIdx: b.mauIdx
      })),
      mauPheDs: async ten => ({
        ok: true,
        cuaToi: (benTheoTen[chuanTen(ten)] || benMinhObj).mauIdx + 1,
        soMau: ((CH.phe && CH.phe.bangMau) || []).length || 12,
        ds: dsBen.map(b => ({ ten: b.tenMc, mau: b.mauIdx + 1, mauHex: b._mauHex })),
        gio: gio()
      }),
      chonMauPhe: async () => ({ ok: false, ma: "khong_doi", lyDo: "Màu phe được chọn trước ở phòng Tạo bản đồ." }),
      thuLinhVung: async () => ({
        ok: true,
        ds: dsBen.map(b => ({ ten: b.tenMc, chungLoai: b.toc || "nhan", gioi: "nam", thoiKy: b.thoiKy || "do_da" }))
      }),
      khoBen: ten => {
        const t = chuanTen(ten || tenMinh);
        const be = mc._thachDau.tt().be[t];
        const r = {};
        for (const k in CH.lang.taiNguyen) r[k] = (be && be.kho && be.kho[k]) || 0;
        return r;
      },
      danSoBen: ten => ({
        dan: mc._thachDau.danSo(chuanTen(ten || tenMinh)),
        toiDa: mc._thachDau.choToiDa(chuanTen(ten || tenMinh)),
        choO: mc._thachDau.choO(chuanTen(ten || tenMinh))
      }),
      vinhQuangCua: id => (vq ? vq.diem(id == null ? benMinhObj.id : id) : { hienHuu: 0, tichLuy: 0, tong: 0 }),
      vinhQuangTatCa: () => (vq ? vq.tatCa() : {}),
      coGiaoChien: () => {
        const tt = mc._thachDau.tt();
        return (tt.tranQuan || []).some(t => !t.ket && (cungDoi(t.benA, tenMinh) || cungDoi(t.benB, tenMinh)));
      },
      trangThaiMang: () => ({ trangThai: trangThaiMang, vangCuoiMs: gio() - dongBoThanhCongCuoi }),
      thongBaoMoi: () => suKienThongBao.splice(0),
      trangThaiTran: () => {
        const kq = xetThangThua(gio());
        const dMinh = vq ? vq.diem(benMinhObj.id).tong : 0;
        let dDich = 0;
        if (vq) {
          for (const b of dsBen) {
            if (b.doi === benMinhObj.doi) continue;
            const d = vq.diem(b.id).tong;
            if (d > dDich) dDich = d;
          }
        }
        return {
          ketThuc: !!ketQuaTran,
          ketQua: ketQuaTran,
          tick: tickHienTai(),
          diemTa: dMinh,
          diemDichCaoNhat: dDich,
          nguongVinhQuang: (CTD.vinhQuang && CTD.vinhQuang.nguong) || 880,
          cheDoThang: phong.cheDoThang || "vinh_quang",
          dsBen: dsBen.map(b => ({ id: b.id, ten: b.ten, tenMc: b.tenMc, doi: b.doi, daLoai: b.daLoai, dauHang: b.dauHang, mauHex: b._mauHex }))
        };
      },
      duLieuMinimap: () => {
        const tt = mc._thachDau.tt(), lang = mc._thachDau.lang();
        const s = BD.taoSuongMu(banDo.rong, banDo.cao);
        const be = tt.be[tenMinh];
        if (be && be.khamPha) s.nap(be.khamPha);
        const nguonSoi = [];
        for (const d of tt.donVi) if (cungDoi(tenMinh, d.chu)) { const p = mc._thachDau.viTri(d); nguonSoi.push({ x: p.x, z: p.z, r: 8 }); }
        for (const c of tt.congTrinh) if (cungDoi(tenMinh, c.chu) && c.xongLuc && !c.hongLuc) nguonSoi.push({ x: c.x + c.rong / 2, z: c.y + c.sau / 2, r: 8 });
        s.soi(nguonSoi);
        return {
          rong: banDo.rong,
          cao: banDo.cao,
          nuoc: banDo.o,
          kyHieu: banDo.kyHieu,
          suong: s,
          congTrinh: tt.congTrinh.filter(c => !c.hongLuc && (cungDoi(tenMinh, c.chu) || s.muc(c.x, c.y) !== BD.DEN)).map(c => ({
            x: c.x + c.rong / 2, z: c.y + c.sau / 2, mau: (benTheoTen[c.chu] || {})._mauHex || "#ffffff"
          })),
          donVi: tt.donVi.filter(d => {
            const p = mc._thachDau.viTri(d);
            return cungDoi(tenMinh, d.chu) || s.muc(Math.floor(p.x), Math.floor(p.z)) === BD.SANG;
          }).map(d => {
            const p = mc._thachDau.viTri(d);
            return { x: p.x, z: p.z, mau: (benTheoTen[d.chu] || {})._mauHex || "#ffffff" };
          })
        };
      },
      async layQuanh(ten) {
        await chayChuKy();
        return mc.layQuanh(ten);
      },
      async dauHang() {
        if (benMinhObj.daLoai || ketQuaTran) return { ok: false };
        benMinhObj.dauHang = true;
        benMinhObj.daLoai = true;
        mc._thachDau.loaiBen(tenMinh);
        await guiMang(tenMinh, "dau_hang", { ten: tenMinh });
        const kq = xetThangThua(gio());
        return { ok: true, ketQua: kq };
      },
      guiLenh: wrapGhi("guiLenh", "gui_lenh", (ten, idDonVi, lenh) => ({ idDonVi, lenh }), mc.guiLenh),
      lenhQuan: wrapGhi("lenhQuan", "lenh_quan", (ten, ds) => ({ ds }), mc.lenhQuan),
      xay: wrapGhi("xay", "xay", (ten, yeuCau) => ({ yeuCau }), mc.xay),
      xayTuong: wrapGhi("xayTuong", "xay_tuong", (ten, dsO) => ({ dsO }), mc.xayTuong),
      xayXong: wrapGhi("xayXong", "xay_xong", (ten, id) => ({ id }), mc.xayXong),
      sinhNongDan: wrapGhi("sinhNongDan", "sinh_nong_dan", () => ({}), mc.sinhNongDan),
      xepLinh: wrapGhi("xepLinh", "xep_linh", (ten, id, loai, soLinh, bienThe) => ({ id, loai, so: soLinh, bienThe }), mc.xepLinh),
      huyLinh: wrapGhi("huyLinh", "huy_linh", (ten, id, viTri) => ({ id, viTri }), mc.huyLinh),
      diemTapHop: wrapGhi("diemTapHop", "diem_tap_hop", (ten, id, x, z) => ({ id, x, z }), mc.diemTapHop),
      guiThuHoach: wrapGhi("guiThuHoach", "thu_hoach", (ten, ds) => ({ ds }), mc.guiThuHoach),
      trongLai: wrapGhi("trongLai", "trong_lai", (ten, id) => ({ id }), mc.trongLai),
      phaHuy: wrapGhi("phaHuy", "pha_huy", (ten, id) => ({ id }), mc.phaHuy),
      suaCt: wrapGhi("suaCt", "sua_ct", (ten, id) => ({ id }), mc.suaCt),
      tqDanh: wrapGhi("tqDanh", "tq_danh", (ten, ds, dich) => ({ ds, dich }), mc.tqDanh),
      tqVao: wrapGhi("tqVao", "tq_vao", (ten, tran, ds) => ({ tran, ds }), mc.tqVao),
      tqRut: wrapGhi("tqRut", "tq_rut", (ten, tran, ds) => ({ tran, ds }), mc.tqRut),
      tqDanhCt: wrapGhi("tqDanhCt", "tq_danh_ct", (ten, ds, ct) => ({ ds, ct }), mc.tqDanhCt),
      async kho(ham, ts) {
        const mon = phong.mon || "toan";
        if (!o.laGia && o.sb && typeof o.sb.kho === "function") {
          if (ham === "lo") {
            const tham = Object.assign({}, ts || {});
            if (mon !== "tat_ca") tham.mon = mon;
            return o.sb.kho("lo", tham);
          }
          if (ham === "o") {
            const kq = await o.sb.kho("o", ts);
            if (kq && kq.ok && Array.isArray(kq.o) && mon !== "tat_ca") {
              kq.o = kq.o.filter(x => x.mon === mon);
            }
            return kq;
          }
          return o.sb.kho(ham, ts);
        }
        const kg = await damBaoKhoMonGia();
        const tham = Object.assign({}, ts || {});
        if (ham === "lo" && mon !== "tat_ca") tham.mon = mon;
        const kq = await kg.goi(ham, tham);
        if (ham === "o" && kq && kq.ok && Array.isArray(kq.o) && mon !== "tat_ca") {
          kq.o = kq.o.filter(x => x.mon === mon);
        }
        return kq;
      },
      tdPhatCau,
      tdChamCau,
      choPhepCoVan: () => (coVan ? coVan.choPhep(tenMinh) : true),
      datChoPhepCoVan: bat => {
        const val = bat !== false;
        if (coVan) coVan.datChoPhep(tenMinh, val);
        if (o.ketNoi && phong.id && typeof o.ketNoi.capNhatPhong === "function") {
          Promise.resolve(o.ketNoi.capNhatPhong(phong.id, "cho_phep_co_van", { choPhep: val })).catch(() => null);
        }
        return val;
      },
      trangThaiCoVan: ten => (coVan ? coVan.trangThai(ten) : null),
      _coVan: coVan,
      thongKeAi: () => (boNaoAi ? boNaoAi.thongKe() : null),
      _buocChuKy: chayChuKy,
      _dongBoMang: dongBoMang,
      _apSuKienMang: apSuKienMang,
      huy() {
        daHuy = true;
        if (timerDongBo) { clearInterval(timerDongBo); timerDongBo = null; }
        if (timerMoPhong) { clearInterval(timerMoPhong); timerMoPhong = null; }
      }
    });

    return api;
  }

  const API = { taoMayChuThachDau, NGAN_HANG_MON };
  goc.KC_DT_MAY_CHU_TD = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
// 09/12/2026 08:36 - BƯỚC: TC_D12C5b3
// 16/12/2026 15:01 - BƯỚC: TC_D12D2 (nối bộ não KC_DT_MAY_CHOI_TD, đồng bộ mạng lệnh AI và sửa lỗi giam_thu áp đúng sang địch)
// 16/12/2026 21:25 - BƯỚC: TC_D12C5b4 (apHieuUngVaoTran chia Thủ lĩnh 100% / Hư ảnh 80% theo banKinhHienDien, tỷ lệ soQuai theo diện tích bản đồ)
// 23/12/2026 16:22 - BƯỚC: TC_D12C5e (nối cả Nhánh A hỏi đáp & Nhánh B điều quân chiến đấu của dt_co_van.js 4 cấp theo 4 đời vào Thách đấu, tôn trọng sương mù thật, không hiện thông báo)
