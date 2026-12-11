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
// BƯỚC: TC_D12C5b3 - NGÀY: 09/12/2026 08:36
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
        soQuai: Math.max(4, Math.min(10, banDo.rong >= 80 ? 8 : 5)),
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

    // ---------------- AI MÁY CHƠI (de / vua / kho) ----------------
    const trangThaiAi = Object.create(null);
    function layAiCauHinh(b) {
      const k = b.doKhoMay === "trung_binh" ? "vua" : (b.doKhoMay || "vua");
      return bacMay[k] || bacMay.vua || {
        chuKyTick: 20, lenhMoiChuKy: 3, danMucTieu: 10, quanCongToiThieu: 5,
        capQuanToiDa: 2, xacSuatDung: 0.6, xayMoRong: true, rutYeuMau: false
      };
    }

    function chayAiThuHoach(tenMc, dtGiay, bay) {
      const tt = mc._thachDau.tt(), lang = mc._thachDau.lang();
      const be = tt.be[tenMc];
      if (!be || dtGiay <= 0) return;
      const ds = [];
      for (const d of mc._thachDau.cuaBe(tenMc)) {
        if (d.loai !== "nong_dan" || !d.lenh || d.lenh.viec == null || d.lenh.xay != null) continue;
        const tDen = d.lenh.batDau + Math.hypot(d.lenh.den[0] + 0.5 - d.lenh.tu[0], d.lenh.den[1] + 0.5 - d.lenh.tu[1]) / CH.lang.tocDo.di * 1000;
        if (bay < tDen) continue;
        const n = lang.nguonTheoMa(d.lenh.viec);
        if (!n || !lang.dangSong(n)) { d.lenh = null; continue; }
        const nhip = (CH.lang.nguon[n.loai] && CH.lang.nguon[n.loai].nhipLam) || 1;
        const soLay = Math.max(1, Math.min(n.con, Math.floor(dtGiay / nhip)));
        ds.push({ ma: n.ma, so: soLay });
      }
      if (ds.length) mc.guiThuHoach(tenMc, ds);
    }

    function timOTrongXay(tenMc, leu, rong, sau) {
      const tt = mc._thachDau.tt(), lang = mc._thachDau.lang();
      const r = (CTD.may && CTD.may.banKinhXay) || 10;
      const cx = leu.x + 1, cy = leu.y + 1;
      for (let d = 3; d <= r; d++) {
        for (let a = 0; a < 12; a++) {
          const g = (a / 12) * Math.PI * 2 + (rngAi() - 0.5) * 0.25;
          const ox = Math.floor(cx + Math.cos(g) * d);
          const oy = Math.floor(cy + Math.sin(g) * d);
          let duoc = true;
          for (let py = oy; py < oy + sau && duoc; py++) {
            for (let px = ox; px < ox + rong; px++) {
              if (!goc.KC_DT_LUOI.diDuoc(lang.luoi, px, py) || lang.nguonTaiO(px, py)) { duoc = false; break; }
            }
          }
          if (duoc && !tt.congTrinh.some(c => Math.max(c.x, ox) < Math.min(c.x + c.rong, ox + rong) && Math.max(c.y, oy) < Math.min(c.y + c.sau, oy + sau))) {
            return [ox, oy];
          }
        }
      }
      return null;
    }

    async function buocAiBen(b, bay) {
      if (!b.laMay || b.daLoai || ketQuaTran) return;
      const cfg = layAiCauHinh(b);
      const chuKyMs = Math.max(600, (cfg.chuKyTick || 20) * nhipMs);
      const st = trangThaiAi[b.id] || (trangThaiAi[b.id] = { cuoiLuc: batDauMs, lanDanh: 0 });
      const dt = bay - st.cuoiLuc;
      if (dt < chuKyMs) return;
      st.cuoiLuc = bay;
      chayAiThuHoach(b.tenMc, dt / 1000, bay);

      const tt = mc._thachDau.tt(), lang = mc._thachDau.lang(), be = tt.be[b.tenMc];
      if (!be) return;
      const leu = tt.congTrinh.find(c => c.chu === b.tenMc && c.loai === "leu" && c.xongLuc && !c.hongLuc);
      const cuaMinh = mc._thachDau.cuaBe(b.tenMc);
      const dsNd = cuaMinh.filter(d => d.loai === "nong_dan");
      const dsLinh = cuaMinh.filter(d => laQuanLoai(d.loai));
      let lenhCon = cfg.lenhMoiChuKy || 3;

      // 1. Hoàn tất công trình đang chờ nghiệm thu (nông dân đứng xây xong)
      for (const ct of tt.congTrinh) {
        if (ct.chu === b.tenMc && !ct.xongLuc && !ct.hongLuc && (ct.tienDo || 0) >= 0.99) {
          await mc.xayXong(b.tenMc, ct.id);
        }
      }

      // 2. Nông dân rảnh -> xây công trình đang dang dở hoặc đi khai thác
      const mongDangXay = tt.congTrinh.find(c => c.chu === b.tenMc && !c.xongLuc && !c.hongLuc);
      for (const nd of dsNd) {
        if (lenhCon <= 0) break;
        if (nd.lenh && (nd.lenh.xay != null || nd.lenh.viec != null)) continue;
        const p = mc._thachDau.viTri(nd);
        if (mongDangXay) {
          await mc.guiLenh(b.tenMc, nd.id, { tu: [p.x, p.z], den: [mongDangXay.x, mongDangXay.y], xay: mongDangXay.id, hang: [] });
          lenhCon--;
          continue;
        }
        const thuTu = (be.kho.luong_thuc || 0) < 120
          ? ["bui_trai_cay", "cay", "mo_da", "mo_vang"]
          : (be.kho.go || 0) < 150
            ? ["cay", "bui_trai_cay", "mo_vang", "mo_da"]
            : ["mo_vang", "mo_da", "cay", "bui_trai_cay"];
        let chonNguon = null;
        for (const l of thuTu) {
          const n = lang.nguonGanNhat(l, p.x, p.z, 36);
          if (n && lang.dangSong(n)) { chonNguon = n; break; }
        }
        if (chonNguon) {
          await mc.guiLenh(b.tenMc, nd.id, { tu: [p.x, p.z], den: [chonNguon.o.x, chonNguon.o.y], viec: chonNguon.ma });
          lenhCon--;
        }
      }

      if (!leu) return;
      const kho = be.kho || {};

      // 3. Sinh thêm nông dân tới danMucTieu
      const hangNd = (be.hangSinh && be.hangSinh.so) || 0;
      if (lenhCon > 0 && dsNd.length + hangNd < (cfg.danMucTieu || 10) && mc._thachDau.danSo(b.tenMc) < mc._thachDau.choToiDa(b.tenMc)) {
        const res = await mc.sinhNongDan(b.tenMc);
        if (res.ok) lenhCon--;
      }

      // 4. Xây nhà ở khi sắp đầy chỗ ở, hoặc xây nhà lính nếu chưa có
      if (lenhCon > 0 && mc._thachDau.danSo(b.tenMc) + 2 >= mc._thachDau.choO(b.tenMc) && mc._thachDau.choO(b.tenMc) < mc._thachDau.choToiDa(b.tenMc)) {
        const mNhaO = CH.congTrinh.nha_o;
        if (mNhaO && (kho.go || 0) >= ((mNhaO.gia && mNhaO.gia.go) || 0) && !tt.congTrinh.some(c => c.chu === b.tenMc && c.loai === "nha_o" && !c.xongLuc)) {
          const oXay = timOTrongXay(b.tenMc, leu, mNhaO.rong || 2, mNhaO.sau || 2);
          if (oXay) {
            const xk = await mc.xay(b.tenMc, { loai: "nha_o", x: oXay[0], y: oXay[1] });
            if (xk.ok && dsNd[0]) {
              const p = mc._thachDau.viTri(dsNd[0]);
              await mc.guiLenh(b.tenMc, dsNd[0].id, { tu: [p.x, p.z], den: oXay, xay: xk.id, hang: [] });
              lenhCon--;
            }
          }
        }
      }

      const dsNhaQuan = ["trai_bo_binh", "bai_tap_ban", "chuong_ngua"];
      const coNhaQuan = dsNhaQuan.find(l => tt.congTrinh.some(c => c.chu === b.tenMc && c.loai === l && !c.hongLuc));
      if (lenhCon > 0 && (!coNhaQuan || (cfg.xayMoRong && dsLinh.length >= 3 && !tt.congTrinh.some(c => c.chu === b.tenMc && c.loai === "bai_tap_ban" && !c.hongLuc)))) {
        const loaiCan = !coNhaQuan ? "trai_bo_binh" : "bai_tap_ban";
        const mNq = CH.congTrinh[loaiCan];
        if (mNq && (kho.go || 0) >= ((mNq.gia && mNq.gia.go) || 0) && (kho.da || 0) >= ((mNq.gia && mNq.gia.da) || 0)) {
          const oXay = timOTrongXay(b.tenMc, leu, mNq.rong || 2, mNq.sau || 2);
          if (oXay) {
            const xk = await mc.xay(b.tenMc, { loai: loaiCan, x: oXay[0], y: oXay[1] });
            if (xk.ok && dsNd[0]) {
              const p = mc._thachDau.viTri(dsNd[0]);
              await mc.guiLenh(b.tenMc, dsNd[0].id, { tu: [p.x, p.z], den: oXay, xay: xk.id, hang: [] });
              lenhCon--;
            }
          }
        }
      }

      // 5. Sinh lính ở các nhà sinh đã xong
      for (const ct of tt.congTrinh) {
        if (lenhCon <= 0) break;
        if (ct.chu !== b.tenMc || !ct.xongLuc || ct.hongLuc) continue;
        const hang = (ct.hangSinh && ct.hangSinh.ds) ? ct.hangSinh.ds.length : 0;
        if (hang >= 2) continue;
        if (ct.loai === "trai_bo_binh") { await mc.xepLinh(b.tenMc, ct.id, "bo_binh", 1); lenhCon--; }
        else if (ct.loai === "bai_tap_ban") { await mc.xepLinh(b.tenMc, ct.id, "cung_binh", 1); lenhCon--; }
        else if (ct.loai === "chuong_ngua") { await mc.xepLinh(b.tenMc, ct.id, "ki_binh", 1); lenhCon--; }
      }

      // 6. Rút quân yếu máu ở bậc khó
      if (cfg.rutYeuMau) {
        const nguong = (CTD.may && CTD.may.nguongRutMau) || 0.25;
        for (const t of tt.tranQuan || []) {
          if (t.ket) continue;
          const yeu = t.tv.filter(e => e.chu === b.tenMc && e.roi == null && e.toiDa > 0 && e.hp / e.toiDa <= nguong).map(e => e.id);
          if (yeu.length) await mc.tqRut(b.tenMc, t.id, yeu);
        }
      }

      // 7. Điều quân đi đánh địch khi đủ quanCongToiThieu
      if (lenhCon > 0 && dsLinh.length >= (cfg.quanCongToiThieu || 4)) {
        const linhRanh = dsLinh.filter(u => !(tt.tranQuan || []).some(t => !t.ket && t.tv.some(e => e.id === u.id && e.roi == null)));
        if (linhRanh.length >= Math.max(2, (cfg.quanCongToiThieu || 4) - 1)) {
          const dichDv = tt.donVi.filter(d => !cungDoi(b.tenMc, d.chu) && (laQuanLoai(d.loai) || d.loai === "nong_dan"));
          const dichCt = tt.congTrinh.filter(c => !cungDoi(b.tenMc, c.chu) && c.xongLuc && !c.hongLuc);
          const pGoc = mc._thachDau.viTri(linhRanh[0]);
          let mucDv = null, minD = Infinity;
          for (const d of dichDv) {
            const p = mc._thachDau.viTri(d), kc = Math.hypot(p.x - pGoc.x, p.z - pGoc.z);
            if (kc < minD) { minD = kc; mucDv = { dv: d, p }; }
          }
          let mucCt = null, minC = Infinity;
          for (const c of dichCt) {
            const cx = c.x + c.rong / 2, cz = c.y + c.sau / 2, kc = Math.hypot(cx - pGoc.x, cz - pGoc.z);
            if (kc < minC) { minC = kc; mucCt = { ct: c, p: { x: cx, z: cz } }; }
          }
          const dich = (mucDv && (!mucCt || minD <= minC + 4)) ? mucDv : mucCt;
          if (dich) {
            const dsIds = linhRanh.map(u => u.id);
            const kqDanh = mucDv && dich === mucDv
              ? await mc.tqDanh(b.tenMc, dsIds, mucDv.dv.id)
              : await mc.tqDanhCt(b.tenMc, dsIds, mucCt.ct.id);
            if (!kqDanh.ok && kqDanh.ma === "xa_qua") {
              await mc.lenhQuan(b.tenMc, linhRanh.map(u => {
                const p = mc._thachDau.viTri(u);
                return { id: u.id, tu: [p.x, p.z], den: [Math.floor(dich.p.x), Math.floor(dich.p.z)], kieu: "tien_danh" };
              }));
            }
          }
        }
      }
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
      if (soNguoiThat <= 1 || laChuPhong) {
        for (const b of dsBen) {
          if (b.laMay && !b.daLoai) await buocAiBen(b, bay);
        }
      }
      capNhatVaiTroVaVq(bay);
      xetThangThua(bay);
    }

    // ---------------- ĐỒNG BỘ MẠNG & XỬ THUA RỚT MẠNG ----------------
    async function guiMang(tenNguoi, kieu, duLieu) {
      if (!o.ketNoi || !phong.id || typeof o.ketNoi.guiSuKien !== "function") return null;
      try {
        return await o.ketNoi.guiSuKien(phong.id, Object.assign({ kieu, tenMc: chuanTen(tenNguoi) }, duLieu || {}));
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
      if (dl.kieu === "dau_hang") {
        if (bGui && !bGui.daLoai) {
          bGui.dauHang = true;
          bGui.daLoai = true;
          mc._thachDau.loaiBen(bGui.tenMc);
          suKienThongBao.push(bGui.ten + " đã đầu hàng.");
        }
        return;
      }
      // Lệnh của chính máy mình gửi lên đã áp cục bộ rồi (tránh áp 2 lần trừ khi đến từ máy khác)
      if (!tenGui || tenGui === tenMinh) return;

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

    async function apHieuUngVaoTran(kqCham) {
      if (!kqCham || !HU || !Array.isArray(kqCham.hieuUng) || !kqCham.hieuUng.length) return [];
      const tt = mc._thachDau.tt();
      const maLuot = "td_" + Date.now().toString(36) + "_" + Math.floor(rng() * 1e6).toString(36);
      const suKien = HU.taoSuKienTran(benMinhObj.id, kqCham.hieuUng, {});
      if (!suKien.length) return [];
      const hu = suKien[0];
      const phepT = hu.loaiPhep === "tang_cong"
        ? { kieu: "tang_cong", heSo: hu.heSo || 1.3, giay: hu.giay || 8 }
        : hu.loaiPhep === "tang_thu"
          ? { kieu: "tang_thu", heSo: Math.max(0.4, 1 - (hu.tang || 0.25)), giay: hu.giay || 8 }
          : hu.loaiPhep === "giam_thu"
            ? { kieu: "tang_cong", heSo: 1 + (hu.giam || 0.15), giay: hu.giay || 8 }
            : null;
      if (!phepT) return suKien;

      const dsTran = (tt.tranQuan || []).filter(t => !t.ket && (cungDoi(t.benA, tenMinh) || cungDoi(t.benB, tenMinh)));
      maLuotHopLe.add(maLuot);
      for (let i = 0; i < dsTran.length; i++) {
        const ml = maLuot + "_" + i;
        maLuotHopLe.add(ml);
        await mc.tqPhep(tenMinh, dsTran[i].id, ml, phepT);
        await guiMang(tenMinh, "tq_phep", { tran: dsTran[i].id, maLuot: ml, hu: phepT });
      }
      return suKien;
    }

    async function tdPhatCau(ts) {
      const p = ts || {};
      const tick = tickHienTai();
      const ttVt = vaiTro ? vaiTro.xet(benMinhObj.id, benMinhObj.doi, tick) : { vaiTro: "cong", trongCuaSo: true };
      const vt = p.vaiTro || ttVt.vaiTro || "cong";
      const trongCuaSo = p.trongCuaSo != null ? !!p.trongCuaSo : ttVt.trongCuaSo;
      const goiRpc = o.goiRpc || (goc && goc.kcGoiRpc);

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
