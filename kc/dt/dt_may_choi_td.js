// ================================================================
// FILE: dt/dt_may_choi_td.js
// CHỨC NĂNG: BỘ NÃO COMPUTER DÀNH RIÊNG CHO ⚔️ THÁCH ĐẤU (TC_D12D2;
//            đặc tả repo_rieng dau_truong_tri_thuc/dac_ta_may_choi.md).
//            Chạy trực tiếp trên engine Thung Lũng thật (dt_may_chu.js _thachDau + dt_may_chu_td.js).
//            - Tất định 100% theo hạt giống phòng (xorshift32), không Math.random / Date.now / DOM.
//            - Tuân thủ sương mù thật (suongCua + be.khamPha), chỉ đọc đơn vị ở ô SÁNG & nhà đã thấy.
//            - Đọc trọn tham số từ cau_hinh.json và cau_hinh_tran_dau.json (may.*), không viết cứng.
//            - 5 nhánh quyết định: (1) Kinh tế & dân, (2) Xây dựng & mở rộng, (3) Tuyển quân & khắc chế,
//              (4) Chiến thuật, trinh sát & điều quân tới tầm đánh thật, (5) Hỏi đáp & phép Thủ lĩnh.
// HÀM KHAI RA (goc.KC_DT_MAY_CHOI_TD; node: module.exports):
//   taoBoNao({ mc, cauHinh, cauHinhTranDau, dsBen, phong, vaiTro, tacVu, dangKyMaLuot })
//     -> { buocChuKy(bay), thongKe() }
// BƯỚC: TC_D12D2 - NGÀY: 16/12/2026 14:58
// ================================================================
(function (goc) {
  "use strict";

  const so = (v, md) => (typeof v === "number" && isFinite(v) ? v : md);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  // Bộ sinh số giả ngẫu nhiên tất định xorshift32 (0 <= ra < 1)
  function taoRng(hat) {
    let x = (hat >>> 0) || 0x9e3779b9;
    return function () {
      x ^= x << 13;
      x ^= x >>> 17;
      x ^= x << 5;
      return (x >>> 0) / 4294967296;
    };
  }

  function chuanDoKho(b, macDinh) {
    const k = String((b && (b.doKhoMay || b.doKho)) || macDinh || "vua").toLowerCase();
    if (k === "trung_binh") return "vua";
    return k === "de" || k === "vua" || k === "kho" ? k : "vua";
  }

  function kcToiCt(ct, px, pz) {
    if (!ct) return Infinity;
    const dx = Math.max(ct.x - px, 0, px - (ct.x + (ct.rong || 2)));
    const dz = Math.max(ct.y - pz, 0, pz - (ct.y + (ct.sau || 2)));
    return Math.hypot(dx, dz);
  }

  function duGia(kho, gia, heSo) {
    if (!gia) return true;
    const hs = heSo == null ? 1 : heSo;
    for (const k in gia) {
      const can = Math.ceil(so(gia[k], 0) * hs);
      if ((kho[k] || 0) < can) return false;
    }
    return true;
  }

  function mauKhoChoTn(tn) {
    if (tn === "go") return "kho_go";
    if (tn === "da") return "kho_da";
    if (tn === "vang") return "kho_vang";
    if (tn === "luong_thuc") return "vua_luong_thuc";
    return null;
  }

  function nguonCoKe(LUOI, lang, n) {
    if (!n || !n.o) return null;
    if (n.ma < 0) return { x: n.o.x, y: n.o.y };
    const x = n.o.x, y = n.o.y;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < lang.W && ny < lang.H && LUOI.diDuoc(lang.luoi, nx, ny)) {
          return { x: nx, y: ny };
        }
      }
    }
    return null;
  }

  function taoBoNao(opts) {
    const o = opts || {};
    const mc = o.mc;
    const tdApi = mc && mc._thachDau;
    if (!mc || !tdApi) throw new Error("KC_DT_MAY_CHOI_TD: thieu mc._thachDau");

    const CH = o.cauHinh || {};
    const CTD = o.cauHinhTranDau || {};
    const MAY = CTD.may || {};
    const BAC = MAY.bac || {};
    const CTD_TRAN = CTD.tran || {};
    const CTD_HOI = CTD.hoiDap || {};
    const nhipMs = Math.max(20, Number((o.phong && o.phong.nhipMs) || CTD_TRAN.nhipMs || 100));

    const BD = goc.KC_DT_BAN_DO;
    const LUOI = goc.KC_DT_LUOI;
    const LANG = goc.KC_DT_LANG;
    const NS = goc.KC_DT_NHA_SINH;
    const DH = goc.KC_DT_DOI_HINH;
    const HT = goc.KC_DT_HIEU_UNG;
    const QUAN_MOD = goc.KC_DT_QUAN;
    const QUAN = QUAN_MOD && CH.quan ? QUAN_MOD.tao(QUAN_MOD.gom(CH, CTD)) : null;

    const tacVu = o.tacVu || {};
    const vaiTro = o.vaiTro || null;
    const dangKyMaLuot = typeof o.dangKyMaLuot === "function" ? o.dangKyMaLuot : () => {};
    const dsBen = Array.isArray(o.dsBen) ? o.dsBen : [];
    const phong = o.phong || {};
    const lanhDia = mc._lanhDia || null;

    const trangThai = Object.create(null);

    function layChiSoQuan(loai, bienThe, toc, thoiKy) {
      if (QUAN) return QUAN.chiSoLinh(loai, { bienThe: bienThe || undefined, toc: toc || "nhan", cap: 1, thoiKy: thoiKy || "do_da" });
      const m = (CH.quan && CH.quan.loai && CH.quan.loai[loai]) || {};
      return {
        tam: so(m.tam, 1.2),
        tocDo: so(m.tocDo, 1.4),
        nhipDanh: so(m.nhipDanh, 1.8),
        tamNhin: so(m.tamNhin, 4)
      };
    }

    function laQuanChienDau(loai) {
      if (!tdApi.laQuan(loai)) return false;
      const m = CH.quan && CH.quan.loai && CH.quan.loai[loai];
      return !m || so(m.nhipDanh, 0) > 0;
    }

    function layGiaQuan(loai, toc, bienThe) {
      if (QUAN && typeof QUAN.giaLinh === "function") return QUAN.giaLinh(loai, toc || "nhan", bienThe || undefined);
      const m = (CH.quan && CH.quan.loai && CH.quan.loai[loai]) || {};
      const bt = bienThe && m.bienThe && m.bienThe[bienThe];
      return (bt && bt.gia) || m.gia || {};
    }

    function taoTrangThaiSeat(b, bay, lang) {
      const hatGoc = Number(phong.hatGiong) || 123456;
      const hat = (hatGoc ^ Math.imul((b.id || 1) + 7, 2654435761) ^ Math.imul((b.doi || 1) + 3, 2246822519)) >>> 0;
      const doKho = chuanDoKho(b, MAY.macDinhDoKho);
      const bac = Object.assign({
        chuKyTick: 20, lenhMoiChuKy: 3, danMucTieu: 10, quanCongToiThieu: 5,
        capQuanToiDa: 2, xacSuatDung: 0.6, nghiCauGiay: [6, 9],
        khacChe: false, xayMoRong: true, rutYeuMau: false
      }, BAC[doKho] || BAC.vua || {});
      const chuKyMs = Math.max(100, so(bac.chuKyTick, 10) * nhipMs);

      const thamDo = [];
      if (lang) {
        const W = lang.W || 64, H = lang.H || 64;
        const tt = tdApi.tt();
        const leu = tt.congTrinh.find(c => c.chu === b.tenMc && c.loai === "leu");
        const lx = leu ? leu.x + 1 : Math.floor(W / 4);
        const lz = leu ? leu.y + 1 : Math.floor(H / 4);
        const cx = W / 2, cz = H / 2;
        const rDat = Math.max(15, Math.floor(W * 0.34));
        const gocDoi = Math.atan2(cz - lz, cx - lx);
        const rBien = 7;
        const gocOffsets = [0, Math.PI / 3, -Math.PI / 3, (Math.PI * 2) / 3, -(Math.PI * 2) / 3, Math.PI / 2, -Math.PI / 2, Math.PI];
        for (const dg of gocOffsets) {
          const g = gocDoi + dg;
          thamDo.push({
            x: clamp(Math.round(cx + Math.cos(g) * rDat), rBien, W - 1 - rBien),
            y: clamp(Math.round(cz + Math.sin(g) * rDat), rBien, H - 1 - rBien)
          });
        }
        const dsMoc = [
          [clamp(W - 1 - lx, rBien, W - rBien), clamp(H - 1 - lz, rBien, H - rBien)],
          [clamp(W - 1 - lx, rBien, W - rBien), clamp(lz, rBien, H - rBien)],
          [clamp(lx, rBien, W - rBien), clamp(H - 1 - lz, rBien, H - rBien)],
          [Math.floor(W / 2), Math.floor(H / 2)],
          [Math.floor(W / 2), rBien],
          [Math.floor(W / 2), H - 1 - rBien],
          [rBien, Math.floor(H / 2)],
          [W - 1 - rBien, Math.floor(H / 2)]
        ];
        for (const pt of dsMoc) thamDo.push({ x: pt[0], y: pt[1] });
      }

      return {
        id: b.id,
        tenMc: b.tenMc,
        doKho,
        bac,
        chuKyMs,
        rng: taoRng(hat),
        lanCuoiMs: bay,
        buocChienLuocCuoi: bay - chuKyMs,
        guiThuCuoi: bay - 2000,
        tichThu: Object.create(null),
        nhoDich: {
          ct: Object.create(null),
          dv: Object.create(null),
          coCauDich: Object.create(null)
        },
        rutDen: Object.create(null),
        boQuaDich: Object.create(null),
        ketLinh: Object.create(null),
        thamDo,
        thamDoIdx: 0,
        thamDoMoc: null,
        thamDoHan: 0,
        phepDem: 0,
        cauHoi: { dangNghi: false, xongLuc: 0, hoiChieuDen: bay, tranId: null },
        choXayXong: Object.create(null),
        suongPhienBanCuoi: -1,
        stats: {
          doKho,
          soLenh: 0,
          soCongTrinhXay: 0,
          soQuanTuyen: 0,
          soCauHoi: 0,
          soCauDung: 0,
          soPhepTung: 0,
          soDotCong: 0,
          soLanThuHoach: 0
        }
      };
    }

    function cungDoi(a, b) {
      return mc.cungDoi ? mc.cungDoi(a, b) : String(a || "").toLowerCase() === String(b || "").toLowerCase();
    }

    function timOQuanhChoNg(lang, ct, tuX, tuZ, tenMc, tranhMap) {
      const ds = tdApi.choQuanh(ct) || [];
      let chon = null, best = Infinity;
      for (const p of ds) {
        const ox = Array.isArray(p) ? p[0] : Math.floor(p.x);
        const oy = Array.isArray(p) ? p[1] : Math.floor(p.z);
        if (!Number.isFinite(ox) || !Number.isFinite(oy)) continue;
        if (lanhDia && lanhDia.chuO(ox, oy, tenMc)) continue;
        const key = ox + "," + oy;
        const phat = tranhMap && tranhMap[key] ? tranhMap[key] * 2.5 : 0;
        const d = Math.hypot(ox + 0.5 - tuX, oy + 0.5 - tuZ) + phat;
        if (d < best) { best = d; chon = [ox, oy]; }
      }
      if (chon) return chon;
      const gan = LUOI.oTrongGan(lang.luoi, Math.floor(ct.x + (ct.rong || 2) / 2), Math.floor(ct.y + (ct.sau || 2) / 2), null, 6);
      return gan ? [gan.x, gan.y] : null;
    }

    // ---------------- NHÁNH 0: TÍCH LUỸ KHAI THÁC & NGHIỆM THU ----------------
    async function capNhatThuHoachVaHoanTat(b, st, bay, dtMs) {
      const tenMc = b.tenMc;
      const tt = tdApi.tt(), lang = tdApi.lang(), be = tt.be[tenMc];
      if (!be) return;

      // 1. Dọn lệnh xây/việc đã hết hạn cho nông dân để không kẹt tay
      const cuaMinh = tdApi.cuaBe(tenMc);
      const giayMoiTick = dtMs / 1000;
      const mocGui = Math.max(st.guiThuCuoi, be.guiLuc || be.vaoLuc || 0, be.buLuc || 0);
      const giayTuGuiCuoi = Math.max(0, (bay - mocGui) / 1000);
      const soNdTong = cuaMinh.filter(d => d.loai === "nong_dan").length;

      for (const d of cuaMinh) {
        if (d.loai !== "nong_dan" || !d.lenh) continue;
        if (d.lenh.xay != null) {
          const ctXay = tt.congTrinh.find(c => c.id === d.lenh.xay);
          if (!ctXay || ctXay.hongLuc || (ctXay.xongLuc && !ctXay.sua)) {
            d.lenh = null;
          }
          continue;
        }
        if (d.lenh.viec != null) {
          if (tdApi.toiLuc(d.lenh) > bay) continue;
          const n = lang.nguonTheoMa(d.lenh.viec);
          if (!n || !lang.dangSong(n) || n.con <= 0) {
            d.lenh = null;
            continue;
          }
          let tn = null, nhip = 1;
          if (n.ma < 0) {
            const ctR = tt.congTrinh.find(c => c.id === -n.ma);
            if (!ctR || ctR.hongLuc || !ctR.xongLuc || ctR.gatLuc != null) {
              if (ctR && ctR.gatLuc != null) d.lenh = null;
              continue;
            }
            if (LANG && typeof LANG.giaiDoanRuong === "function" && LANG.giaiDoanRuong(CH, ctR, bay) !== "chin") {
              continue;
            }
            const ruCfg = CH.lang && CH.lang.nguon && CH.lang.nguon.ruong;
            tn = (ruCfg && ruCfg.taiNguyen) || "luong_thuc";
            nhip = so(ruCfg && ruCfg.nhipLam, 1.2);
          } else {
            const ngCfg = CH.lang && CH.lang.nguon && CH.lang.nguon[n.loai];
            tn = ngCfg && ngCfg.taiNguyen;
            nhip = so(ngCfg && ngCfg.nhipLam, 1);
          }
          if (!tn) continue;
          const conTrong = tdApi.sucChua(tenMc, tn) - ((be.kho && be.kho[tn]) || 0);
          if (conTrong <= 0) continue;
          if (giayMoiTick > 0) {
            st.tichThu[n.ma] = (st.tichThu[n.ma] || 0) + giayMoiTick / Math.max(0.2, nhip);
          }
        }
      }

      // 2. Gửi thu hoạch gộp 1 lần mỗi >= 2000ms để không bị Math.floor về 0 và không reset sớm be.guiLuc
      if (tacVu.guiThuHoach && giayTuGuiCuoi >= 2.0 && soNdTong > 0) {
        const ds = [];
        const guiMap = Object.create(null);
        for (const maStr in st.tichThu) {
          const val = st.tichThu[maStr];
          const ma = Number(maStr);
          if (!(val >= 1)) continue;
          const n = lang.nguonTheoMa(ma);
          if (!n || !lang.dangSong(n) || n.con <= 0) { delete st.tichThu[maStr]; continue; }
          let tn = null, nhip = 1;
          if (ma < 0) {
            const ctR = tt.congTrinh.find(c => c.id === -ma);
            if (!ctR || ctR.hongLuc || !ctR.xongLuc || ctR.gatLuc != null) { delete st.tichThu[maStr]; continue; }
            if (LANG && LANG.giaiDoanRuong(CH, ctR, bay) !== "chin") continue;
            const ruCfg = CH.lang && CH.lang.nguon && CH.lang.nguon.ruong;
            tn = (ruCfg && ruCfg.taiNguyen) || "luong_thuc";
            nhip = so(ruCfg && ruCfg.nhipLam, 1.2);
          } else {
            const ngCfg = CH.lang && CH.lang.nguon && CH.lang.nguon[n.loai];
            tn = ngCfg && ngCfg.taiNguyen;
            nhip = so(ngCfg && ngCfg.nhipLam, 1);
          }
          if (!tn) continue;
          const cho = Math.max(0, tdApi.sucChua(tenMc, tn) - ((be.kho && be.kho[tn]) || 0));
          const toiDaMayChu = Math.floor(soNdTong * giayTuGuiCuoi / Math.max(0.2, nhip));
          const soGui = Math.min(Math.floor(val), n.con, cho, toiDaMayChu);
          if (soGui >= 1) {
            ds.push({ ma, so: soGui });
            guiMap[ma] = soGui;
          } else if (cho <= 0) {
            st.tichThu[maStr] = 0;
          }
        }
        if (ds.length) {
          st.guiThuCuoi = bay;
          const kq = await tacVu.guiThuHoach(tenMc, ds);
          if (kq && kq.ok) {
            st.stats.soLanThuHoach++;
            for (const m in guiMap) {
              st.tichThu[m] = Math.max(0, (st.tichThu[m] || 0) - guiMap[m]);
            }
          }
        }
      }

      // 3. Nghiệm thu ngay công trình / sửa chữa đã xong tiến độ
      if (tacVu.xayXong) {
        for (const ct of tt.congTrinh) {
          if (ct.chu !== tenMc || ct.hongLuc || ct.baoXong) continue;
          const daDuXay = !ct.xongLuc && (ct.tienDo || 0) >= 0.99;
          const daDuSua = ct.xongLuc && ct.sua && (ct.sua.tienDo || 0) >= 0.99;
          if (!daDuXay && !daDuSua) continue;
          const thuCuoi = st.choXayXong[ct.id] || 0;
          if (bay - thuCuoi < 800) continue;
          st.choXayXong[ct.id] = bay;
          const kq = await tacVu.xayXong(tenMc, ct.id);
          if (kq && kq.ok) delete st.choXayXong[ct.id];
        }
      }
    }

    // ---------------- QUAN SÁT ĐÚNG LUẬT SƯƠNG MÙ ----------------
    function quanSat(b, st, bay) {
      const tenMc = b.tenMc;
      const tt = tdApi.tt(), lang = tdApi.lang(), be = tt.be[tenMc];
      if (!be) return null;
      const suongRaw = tdApi.suongCua(tenMc);
      const suong = suongRaw && suongRaw.suong ? suongRaw.suong : suongRaw;
      if (suong && typeof suong.xuat === "function" && suong.phienBan !== st.suongPhienBanCuoi) {
        st.suongPhienBanCuoi = suong.phienBan;
        be.khamPha = suong.xuat();
      }

      const nhoCt = st.nhoDich.ct;
      const nhoDv = st.nhoDich.dv;
      const conCtId = new Set();

      // Công trình địch chỉ được thấy nếu ít nhất 1 ô móng không còn sương ĐEN
      for (const ct of tt.congTrinh) {
        if (ct.hongLuc || cungDoi(tenMc, ct.chu)) continue;
        conCtId.add(ct.id);
        let thay = false;
        const r = ct.rong || 2, s = ct.sau || 2;
        for (let oy = ct.y; oy < ct.y + s && !thay; oy++) {
          for (let ox = ct.x; ox < ct.x + r; ox++) {
            if (!suong || suong.muc(ox, oy) !== BD.DEN) { thay = true; break; }
          }
        }
        if (thay) {
          nhoCt[ct.id] = {
            id: ct.id, chu: ct.chu, loai: ct.loai, x: ct.x, y: ct.y, rong: r, sau: s,
            xong: !!ct.xongLuc, mau: ct.mau, thayLuc: bay
          };
        }
      }
      // Nếu vị trí công trình từng thấy đang ở ô SÁNG mà không còn trong tt.congTrinh (đã sụp) -> xoá
      for (const idStr in nhoCt) {
        const c = nhoCt[idStr];
        if (!conCtId.has(c.id)) {
          if (!suong || suong.muc(c.x, c.y) === BD.SANG) delete nhoCt[idStr];
        }
      }

      // Đơn vị địch chỉ thấy khi đứng trong ô SÁNG của phe mình (bỏ qua Thủ lĩnh đang nghỉ / đơn vị đã hết máu)
      const dvSongIds = new Set();
      for (const d of tt.donVi) {
        if (cungDoi(tenMc, d.chu)) continue;
        const dangNghi = d.mau === 0 || (d.loai === "thu_linh" && tt.be[d.chu] && tt.be[d.chu].nghiDen > bay);
        if (dangNghi) continue;
        dvSongIds.add(d.id);
        const p = tdApi.viTri(d);
        if (!suong || suong.muc(Math.floor(p.x), Math.floor(p.z)) === BD.SANG) {
          nhoDv[d.id] = {
            id: d.id, chu: d.chu, loai: d.loai, bienThe: d.bienThe || null,
            x: p.x, z: p.z, hp: d.mau, thayLuc: bay
          };
        }
      }
      const hanNhoMs = Math.max(5, so(MAY.nhoTinhBaoGiay, 30)) * 1000;
      const coCauDich = Object.create(null);
      for (const idStr in nhoDv) {
        const u = nhoDv[idStr];
        if (!dvSongIds.has(u.id)) { delete nhoDv[idStr]; continue; }
        const oSang = !suong || suong.muc(Math.floor(u.x), Math.floor(u.z)) === BD.SANG;
        if (oSang && !tt.donVi.some(x => x.id === u.id)) { delete nhoDv[idStr]; continue; }
        if (bay - u.thayLuc > hanNhoMs) { delete nhoDv[idStr]; continue; }
        if (laQuanChienDau(u.loai)) coCauDich[u.loai] = (coCauDich[u.loai] || 0) + 1;
      }
      st.nhoDich.coCauDich = coCauDich;

      // Dọn cooldown rút máu, bỏ qua địch & trạng thái kẹt lính đã hết
      for (const idStr in st.rutDen) {
        if (st.rutDen[idStr] <= bay) delete st.rutDen[idStr];
      }
      for (const idStr in st.boQuaDich) {
        if (st.boQuaDich[idStr] <= bay) delete st.boQuaDich[idStr];
      }
      for (const uid in st.ketLinh) {
        if (!tt.donVi.some(d => String(d.id) === uid)) { delete st.ketLinh[uid]; continue; }
        const bq = st.ketLinh[uid].boQua;
        for (const k in bq) if (bq[k] <= bay) delete bq[k];
      }

      return { suong, tt, lang, be };
    }

    // ---------------- NHÁNH 5: HỎI ĐÁP & PHÉP HỖ TRỢ ----------------
    async function xuLyHoiDapVaPhep(b, st, bay) {
      if (!tacVu.tqPhep || !HT) return;
      const tenMc = b.tenMc;
      const tt = tdApi.tt();
      const tranCuaPhe = (tt.tranQuan || []).filter(t =>
        !t.ket && (cungDoi(t.benA, tenMc) || cungDoi(t.benB, tenMc)) &&
        t.tv.some(e => e.chu === tenMc && e.roi == null && e.hp > 0)
      );
      if (!tranCuaPhe.length) {
        st.cauHoi.dangNghi = false;
        st.cauHoi.tranId = null;
        return;
      }

      const tranUuTien = tranCuaPhe.find(t => t.id === st.cauHoi.tranId) || tranCuaPhe[0];
      const hoiChieuMs = Math.max(1, so(CTD_HOI.hoiChieuGiay, 3)) * 1000;
      if (bay < st.cauHoi.hoiChieuDen) return;

      if (!st.cauHoi.dangNghi) {
        const khoang = Array.isArray(st.bac.nghiCauGiay) && st.bac.nghiCauGiay.length >= 2
          ? st.bac.nghiCauGiay : [4, 7];
        const giay = so(khoang[0], 4) + st.rng() * Math.max(0.5, so(khoang[1], 7) - so(khoang[0], 4));
        st.cauHoi.dangNghi = true;
        st.cauHoi.xongLuc = bay + giay * 1000;
        st.cauHoi.tranId = tranUuTien.id;
        return;
      }

      if (bay < st.cauHoi.xongLuc) return;
      st.cauHoi.dangNghi = false;
      st.cauHoi.hoiChieuDen = bay + hoiChieuMs;
      st.stats.soCauHoi++;

      const dung = st.rng() < clamp(so(st.bac.xacSuatDung, 0.6), 0, 1);
      if (dung) st.stats.soCauDung++;

      const tick = Math.max(0, Math.floor(bay / nhipMs));
      const vtObj = vaiTro ? vaiTro.xet(b.id, b.doi, tick) : { vaiTro: "cong", trongCuaSo: true };
      const vt = vtObj && vtObj.vaiTro ? vtObj.vaiTro : "cong";
      const trongCuaSo = vtObj ? vtObj.trongCuaSo !== false : true;
      const dsHu = HT.tinh({ vaiTro: vt, trongCuaSo, dung, hetGio: false, xacSuatTung: st.rng() }, CTD);
      if (!dsHu || !dsHu.length) return;

      const t = tranUuTien;
      const huGoc = dsHu[0];
      let tenNhan = tenMc;
      let phepT = null;

      if (huGoc.kieu === "tung_phep") {
        const taSong = t.tv.filter(e => !e.ct && cungDoi(e.chu, tenMc) && e.roi == null && e.hp > 0);
        const dichSong = t.tv.filter(e => !cungDoi(e.chu, tenMc) && e.roi == null && e.hp > 0);
        const coLinhDich = dichSong.some(e => !e.ct);
        const tbMau = taSong.length
          ? taSong.reduce((s, e) => s + e.hp / Math.max(1, e.toiDa || e.hp), 0) / taSong.length
          : 1;
        const coYeu = taSong.some(e => e.hp / Math.max(1, e.toiDa || e.hp) < 0.72);
        if (coLinhDich) {
          if ((tbMau < 0.72 || coYeu) && taSong.length) {
            phepT = { kieu: "hoi_mau", tiLe: 0.35 };
          } else if (st.rng() < 0.5) {
            phepT = { kieu: "sat_thuong", tiLe: 0.25 };
          } else {
            phepT = { kieu: "tang_cong", heSo: 1.8, giay: 10 };
          }
        } else {
          // Đang công công trình: không tung sat_thuong vào nhà, ưu tiên tang_cong hoặc hoi_mau khi trụ bắn
          if ((tbMau < 0.72 || coYeu) && taSong.length) {
            phepT = { kieu: "hoi_mau", tiLe: 0.35 };
          } else {
            phepT = { kieu: "tang_cong", heSo: 1.8, giay: 10 };
          }
        }
      } else if (huGoc.kieu === "bua") {
        if (huGoc.loaiPhep === "tang_thu") {
          phepT = { kieu: "tang_thu", heSo: clamp(1 - so(huGoc.tang, 0.25), 0.35, 0.95), giay: so(huGoc.giay, 8) };
        } else if (huGoc.loaiPhep === "giam_thu") {
          // Thủ sai -> phạt giảm thủ bản thân tương đương tăng công cho bên địch trong trận
          const tenDich = cungDoi(t.benA, tenMc) ? t.benB : t.benA;
          if (tenDich && !cungDoi(tenDich, tenMc)) {
            tenNhan = tenDich;
            phepT = { kieu: "tang_cong", heSo: 1 + clamp(so(huGoc.giam, 0.15), 0.05, 0.5), giay: so(huGoc.giay, 8) };
          }
        }
      }

      if (!phepT) return;
      const beAi = tt.be && tt.be[tenMc];
      const tlAi = (tdApi.cuaBe(tenMc) || []).find(d => d.loai === "thu_linh");
      const pTlAi = tlAi && tlAi.mau !== 0 && (!beAi || (beAi.nghiDen || 0) <= bay) ? tdApi.viTri(tlAi) : null;
      const bkHienDien = so((CTD.phep && CTD.phep.banKinhHienDien), so((CH.quan && CH.quan.hoTro && CH.quan.hoTro.banKinhHienDien), 8));
      const heSoHuAnh = clamp(so((CTD.phep && CTD.phep.heSoHuAnh), so((CH.quan && CH.quan.hoTro && CH.quan.hoTro.heSoHuAnh), 0.8)), 0.1, 1);
      const coMatTl = !!(pTlAi && Math.hypot(pTlAi.x - t.x, pTlAi.z - t.z) <= bkHienDien);
      if (!coMatTl) {
        if (phepT.kieu === "tang_cong" && typeof phepT.heSo === "number") {
          phepT.heSo = Math.round((1 + (phepT.heSo - 1) * heSoHuAnh) * 1000) / 1000;
        } else if (phepT.kieu === "tang_thu" && typeof phepT.heSo === "number") {
          phepT.heSo = Math.round((1 - (1 - phepT.heSo) * heSoHuAnh) * 1000) / 1000;
        } else if ((phepT.kieu === "hoi_mau" || phepT.kieu === "sat_thuong") && typeof phepT.tiLe === "number") {
          phepT.tiLe = Math.round(phepT.tiLe * heSoHuAnh * 1000) / 1000;
        }
      }
      phepT.nguoi = coMatTl ? "thu_linh" : "hu_anh";
      phepT.heSoNguoi = coMatTl ? 1 : heSoHuAnh;
      const ml = "ai_" + b.id + "_" + (++st.phepDem);
      dangKyMaLuot(ml);
      const kq = await tacVu.tqPhep(tenNhan, t.id, ml, phepT);
      if (kq && kq.ok && tenNhan === tenMc) st.stats.soPhepTung++;
    }

    // ---------------- CÁC HÀM CHỌN TÀI NGUYÊN & VỊ TRÍ XÂY ----------------
    function taoTheXay(tt, lang, suong, tenMc) {
      return {
        lang,
        suong,
        coCongTrinh: (x, y) => tt.congTrinh.some(c => !c.hongLuc && x >= c.x && x < c.x + c.rong && y >= c.y && y < c.y + c.sau),
        coDoiThu: (x, y) => tt.donVi.some(d => {
          if (cungDoi(d.chu, tenMc)) return false;
          const p = tdApi.viTri(d);
          return Math.floor(p.x) === x && Math.floor(p.z) === y;
        }),
        laLanhDiaDoiThu: (x, y) => !!(lanhDia && lanhDia.chuO(x, y, tenMc))
      };
    }

    function coHanhLang(tt, x, y, r, s) {
      for (const c of tt.congTrinh) {
        if (c.hongLuc || c.loai === "tuong" || c.loai === "cong") continue;
        if (Math.max(c.x - 1, x) < Math.min(c.x + c.rong + 1, x + r) &&
            Math.max(c.y - 1, y) < Math.min(c.y + c.sau + 1, y + s)) {
          return false;
        }
      }
      return true;
    }

    function timViTriXay(loai, tamX, tamZ, rong, sau, tt, lang, suong, tenMc, huongDich, banKinhMax) {
      if (!BD || typeof BD.oXayDuocVung !== "function") return null;
      const the = taoTheXay(tt, lang, suong, tenMc);
      const rMax = Math.max(6, Math.round(so(banKinhMax, so(MAY.banKinhXay, 10))));
      const laPhongThu = loai === "tru_ten" || loai === "thap_canh";
      const laRuong = loai === "ruong";
      const rDau = laPhongThu ? 4 : 3;

      for (let pass = 0; pass < 2; pass++) {
        const yeuCauHanhLang = pass === 0 && !laRuong;
        let chon = null, diemTot = -Infinity;
        for (let dy = -rMax; dy <= rMax; dy++) {
          for (let dx = -rMax; dx <= rMax; dx++) {
            const x = Math.floor(tamX + dx - rong / 2);
            const y = Math.floor(tamZ + dy - sau / 2);
            const dist = Math.hypot(x + rong / 2 - tamX, y + sau / 2 - tamZ);
            if (dist < rDau || dist > rMax + 1) continue;
            if (!BD.oXayDuocVung(the, x, y, rong, sau).duoc) continue;
            if (yeuCauHanhLang && !coHanhLang(tt, x, y, rong, sau)) continue;

            // Đảm bảo có ít nhất 1 ô quanh móng để nông dân đứng xây & lính ra được
            let oQuanh = 0;
            for (let py = y - 1; py <= y + sau; py++) {
              for (let px = x - 1; px <= x + rong; px++) {
                if (px >= x && px < x + rong && py >= y && py < y + sau) continue;
                if (px >= 0 && py >= 0 && px < lang.W && py < lang.H && LUOI.diDuoc(lang.luoi, px, py)) oQuanh++;
              }
            }
            if (oQuanh < (laRuong ? 1 : 2)) continue;

            let diem = -dist;
            if (laPhongThu && huongDich) {
              const vx = x + rong / 2 - tamX, vz = y + sau / 2 - tamZ;
              const vLen = Math.hypot(vx, vz) || 1;
              const hLen = Math.hypot(huongDich.x - tamX, huongDich.z - tamZ) || 1;
              const cosHuong = (vx / vLen) * ((huongDich.x - tamX) / hLen) + (vz / vLen) * ((huongDich.z - tamZ) / hLen);
              diem += cosHuong * 5 - Math.abs(dist - 6) * 0.5;
            }
            if (diem > diemTot) { diemTot = diem; chon = [x, y]; }
          }
        }
        if (chon) return chon;
      }
      return null;
    }

    function timNguonTotNhat(tn, px, pz, tenMc, tt, lang, suong, banKinhMax, daCoMap) {
      const dsRuong = [];
      if (tn === "luong_thuc") {
        for (const c of tt.congTrinh) {
          if (c.chu !== tenMc || c.loai !== "ruong" || !c.xongLuc || c.hongLuc || c.gatLuc != null) continue;
          const n = lang.nguonTheoMa(-c.id);
          if (!n || n.con <= 0) continue;
          if (LANG && LANG.giaiDoanRuong(CH, c, tt.gioHienTai || 0) === "mam") continue;
          const soNguoi = daCoMap ? (daCoMap[n.ma] || 0) : 0;
          if (soNguoi >= 2) continue;
          const d = Math.hypot(c.x + 1.5 - px, c.y + 1.5 - pz) + soNguoi * 3;
          dsRuong.push({ n, den: [c.x + 1, c.y + 1], d });
        }
        if (dsRuong.length) {
          dsRuong.sort((a, b) => a.d - b.d);
          return dsRuong[0];
        }
      }

      const ngCfg = (CH.lang && CH.lang.nguon) || {};
      const dsLoai = [];
      for (const k in ngCfg) {
        if (k !== "ruong" && ngCfg[k].taiNguyen === tn) dsLoai.push(k);
      }
      let chon = null, best = Infinity;
      const bkMacDinh = Math.max(48, Math.round(lang.W * 0.45));
      for (const loai of dsLoai) {
        const n = lang.nguonGanNhat ? lang.nguonGanNhat(loai, px, pz, banKinhMax || bkMacDinh) : null;
        if (!n || !lang.dangSong(n) || n.con <= 0) continue;
        // Kiểm tra mở sương & có ô kề đi được (không trỏ vào giữa rừng bít)
        const dsUngVien = [n];
        for (const ung of dsUngVien) {
          if (suong && suong.muc(ung.o.x, ung.o.y) === BD.DEN) continue;
          const ke = nguonCoKe(LUOI, lang, ung);
          if (!ke) continue;
          if (lanhDia && lanhDia.chuO(ke.x, ke.y, tenMc)) continue;
          const soNg = daCoMap ? (daCoMap[ung.ma] || 0) : 0;
          const d = Math.hypot(ke.x + 0.5 - px, ke.y + 0.5 - pz) + soNg * 2.5;
          if (d < best) { best = d; chon = { n: ung, den: [ke.x, ke.y], d }; }
        }
      }
      if (chon) return chon;

      // Dự phòng quét tất cả nguồn sống cùng tài nguyên nếu nguồn gần nhất không có ô kề hoặc bị che sương
      const tatCa = Array.isArray(lang.nguon) ? lang.nguon : [];
      for (const u of tatCa) {
        if (!u || !lang.dangSong(u) || u.con <= 0 || u.ma < 0) continue;
        const m = ngCfg[u.loai];
        if (!m || m.taiNguyen !== tn) continue;
        if (suong && suong.muc(u.o.x, u.o.y) === BD.DEN) continue;
        const dThang = Math.hypot(u.o.x - px, u.o.y - pz);
        if (dThang > (banKinhMax || bkMacDinh)) continue;
        const ke = nguonCoKe(LUOI, lang, u);
        if (!ke) continue;
        if (lanhDia && lanhDia.chuO(ke.x, ke.y, tenMc)) continue;
        const soNg = daCoMap ? (daCoMap[u.ma] || 0) : 0;
        const d = dThang + soNg * 3;
        if (d < best) { best = d; chon = { n: u, den: [ke.x, ke.y], d }; }
      }
      return chon;
    }

    function trongSoTaiNguyen(be, tt, tenMc, dsCtMinh, danMucTieu) {
      const kho = be.kho || {};
      const gocTyTrong = MAY.tyTrongTaiNguyen || { luong_thuc: 0.34, go: 0.3, vang: 0.2, da: 0.12, sat: 0.04 };
      const diem = {
        luong_thuc: so(gocTyTrong.luong_thuc, 0.34) * 100,
        go: so(gocTyTrong.go, 0.3) * 100,
        vang: so(gocTyTrong.vang, 0.2) * 100,
        da: so(gocTyTrong.da, 0.12) * 100,
        sat: so(gocTyTrong.sat, 0.04) * 100
      };

      const coTrai = dsCtMinh.some(c => c.loai === "trai_bo_binh");
      const coBaiBan = dsCtMinh.some(c => c.loai === "bai_tap_ban");
      const coNgua = dsCtMinh.some(c => c.loai === "chuong_ngua");
      const coNhaQuan = coTrai || coBaiBan || coNgua;

      if ((kho.go || 0) < 180) diem.go += 55;
      if ((kho.luong_thuc || 0) < 120) diem.luong_thuc += 50;
      if (!coTrai && (kho.da || 0) < 70) diem.da += 28;
      if (coNhaQuan && (kho.vang || 0) < 80) diem.vang += 22;
      if (!coBaiBan && coTrai && (kho.vang || 0) < 40) diem.vang += 18;
      if (!coNgua && coTrai && (kho.da || 0) < 90) diem.da += 16;

      // Kho càng gần đầy thì giảm ưu tiên; đầy 100% -> 0 để chuyển dân ngay
      for (const tn in diem) {
        const maxC = Math.max(1, tdApi.sucChua(tenMc, tn));
        const tiLe = (kho[tn] || 0) / maxC;
        if (tiLe >= 1) diem[tn] = 0;
        else if (tiLe >= 0.85) diem[tn] *= 0.2;
        else if (tiLe >= 0.65) diem[tn] *= 0.6;
      }

      // Không phân dân đi đào sắt nếu chưa có mỏ sắt hoặc đã đủ/chưa cần ngay
      if ((kho.sat || 0) >= 120 && be.thoiKy !== "do_sat" && be.thoiKy !== "de_quoc") diem.sat *= 0.25;
      return diem;
    }

    function chonLoaiQuanTuyen(st, be, nhaSinh, tt) {
      const tenMc = be.ten;
      const danhSach = [];
      if (nhaSinh.loai === "trai_bo_binh") danhSach.push({ loai: "bo_binh", bienThe: null });
      else if (nhaSinh.loai === "bai_tap_ban") danhSach.push({ loai: "cung_binh", bienThe: null });
      else if (nhaSinh.loai === "chuong_ngua") {
        const capMax = so(st.bac.capQuanToiDa, 1);
        const capKi = so(be.capQuan && be.capQuan.ki_binh, 1);
        const coGold = (be.kho && (be.kho.vang || 0) >= 40) || false;
        const bt = capMax >= 2 && capKi >= 2 && coGold ? "chien_dau" : "trinh_sat";
        danhSach.push({ loai: "ki_binh", bienThe: bt });
      } else if (nhaSinh.loai === "xuong_cong_thanh") {
        const coDichCt = Object.keys(st.nhoDich.ct).length > 0;
        if (coDichCt && st.rng() < 0.45) danhSach.push({ loai: "xe_pha_cua", bienThe: null });
        else danhSach.push({ loai: "xe_ban_da", bienThe: null });
      } else if (nhaSinh.loai === "tram_xa") {
        const daCoThay = tdApi.cuaBe(tenMc).some(d => d.loai === "thay_hoi_mau");
        if (!daCoThay && (be.kho.vang || 0) >= 260) danhSach.push({ loai: "thay_hoi_mau", bienThe: null });
      }
      return danhSach[0] || null;
    }

    function tinhTrongSoNhaQuan(st, dsCtMinh, dsLinh, kho) {
      // Nếu bật khacChe (bậc Khó), ưu tiên tuyển từ nhà khắc chế cơ cấu quân địch đã thấy
      const coCauDich = st.nhoDich.coCauDich || {};
      const khacBang = (CH.quan && CH.quan.khac) || {};
      const trongSo = Object.create(null);

      // Mặc định cân bằng + khắc chế
      for (const ct of dsCtMinh) {
        if (!ct.xongLuc || ct.hongLuc) continue;
        const loaiQ = ct.loai === "trai_bo_binh" ? "bo_binh"
          : ct.loai === "bai_tap_ban" ? "cung_binh"
            : ct.loai === "chuong_ngua" ? "ki_binh"
              : ct.loai === "xuong_cong_thanh" ? "xe_ban_da" : null;
        if (!loaiQ) continue;
        let w = 1;
        if (st.bac.khacChe) {
          for (const dLoai in coCauDich) {
            const heSo = so(khacBang[loaiQ] && khacBang[loaiQ][dLoai], 1);
            w += coCauDich[dLoai] * (heSo - 0.85) * 1.4;
          }
        }
        // Tránh spam 1 loại quá lệch nếu không bị áp đảo
        const dangCo = dsLinh.filter(u => u.loai === loaiQ).length + ((ct.hangSinh && ct.hangSinh.ds && ct.hangSinh.ds.length) || 0);
        w = Math.max(0.2, w - dangCo * 0.12);
        trongSo[ct.id] = w;
      }
      return trongSo;
    }

    // ---------------- HÀNH QUÂN / TẤN CÔNG CÓ ĐỘI HÌNH ----------------
    async function hanhQuanDoi(tenMc, st, linhDs, denX, denY, lang, be, kieuLenh, biaId) {
      if (!linhDs.length || !tacVu.lenhQuan) return false;
      const dhMap = DH && typeof DH.xepDoiHinh === "function"
        ? DH.xepDoiHinh(lang.luoi, linhDs.map(u => {
          const p = tdApi.viTri(u);
          return { id: u.id, loai: u.loai, x: p.x, z: p.z };
        }), { x: denX, y: denY }, { doiHinh: CH.quan && CH.quan.doiHinh })
        : null;

      const payload = [];
      for (const u of linhDs) {
        const p = tdApi.viTri(u);
        const oDh = dhMap && dhMap.get(u.id);
        let tx = oDh ? oDh.x : denX;
        let ty = oDh ? oDh.y : denY;
        if (!LUOI.diDuoc(lang.luoi, tx, ty) || (lanhDia && lanhDia.chuO(tx, ty, tenMc))) {
          const alt = LUOI.oTrongGan(lang.luoi, denX, denY, null, 5);
          if (!alt || (lanhDia && lanhDia.chuO(alt.x, alt.y, tenMc))) continue;
          tx = alt.x; ty = alt.y;
        }
        // Không gửi lại y nguyên lệnh đang đi sát đích đó (tránh giật chuyển động & tốn APM)
        if (u.lenh && u.lenh.den && tdApi.viTri(u).xong === false && Math.hypot(u.lenh.den[0] - tx, u.lenh.den[1] - ty) <= 1.8 && u.lenh.kieu === (kieuLenh || "tien_danh")) {
          continue;
        }
        const cs = layChiSoQuan(u.loai, u.bienThe, be.chungLoai, be.thoiKy);
        payload.push({
          id: u.id,
          tu: [p.x, p.z],
          den: [tx, ty],
          toc: cs.tocDo,
          kieu: kieuLenh || "tien_danh",
          bia: biaId != null ? biaId : null
        });
      }
      if (!payload.length) return false;
      for (let i = 0; i < payload.length; i += 60) {
        const kq = await tacVu.lenhQuan(tenMc, payload.slice(i, i + 60));
        if (kq && kq.ok) st.stats.soLenh++;
      }
      return true;
    }

    function mucKeyCua(m) {
      return m.kieu === "ct" ? ("ct:" + m.ct.id) : ("dv:" + m.dv.id);
    }

    async function dieuQuanTanCongMucTieu(tenMc, st, dsLinhRanh, mucTieu, lang, tt, be, dsPhu) {
      if (!dsLinhRanh.length || !mucTieu) return false;
      const bay = tt.gioHienTai || st.lanCuoiMs || 0;
      const cuaMinh = tdApi.cuaBe(tenMc);
      const tranhO = new Set();
      const chanTamBase = new Set();
      for (const d of cuaMinh) {
        if (d.mau === 0) continue;
        const pt = tdApi.viTri(d);
        const oDich = d.lenh && d.lenh.den ? { x: d.lenh.den[0], y: d.lenh.den[1] } : { x: Math.floor(pt.x), y: Math.floor(pt.z) };
        tranhO.add(oDich.y * lang.W + oDich.x);
        if (!d.lenh || pt.xong !== false) {
          chanTamBase.add(Math.floor(pt.z) * lang.W + Math.floor(pt.x));
        }
      }

      const tatCaMuc = [];
      const daThemKey = new Set();
      const pushMuc = (m) => {
        if (!m) return;
        const key = m.key || mucKeyCua(m);
        if (daThemKey.has(key)) return;
        const dichId = m.kieu === "ct" ? -m.ct.id : m.dv.id;
        if ((st.boQuaDich[dichId] || 0) > bay) return;
        daThemKey.add(key);
        tatCaMuc.push(Object.assign({ key, dichId }, m));
      };
      pushMuc(mucTieu);
      if (Array.isArray(dsPhu)) for (const m of dsPhu) pushMuc(m);

      const tranTheoDich = new Map();
      for (const t of tt.tranQuan || []) {
        if (t.ket || (!cungDoi(t.benA, tenMc) && !cungDoi(t.benB, tenMc))) continue;
        for (const e of t.tv) {
          if (e.roi == null && e.hp > 0 && !cungDoi(e.chu, tenMc) && !tranTheoDich.has(e.id)) {
            tranTheoDich.set(e.id, t);
          }
        }
      }

      const tanCongBatches = new Map();
      const lenhDiPayload = [];
      const lenhDiTl = [];
      const dangKyKetLinh = st.ketLinh || (st.ketLinh = Object.create(null));

      for (const u of dsLinhRanh) {
        const p = tdApi.viTri(u);
        const laTl = u.loai === "thu_linh";
        const cs = laTl ? {
          tocDo: (CH.lang && CH.lang.tocDo && CH.lang.tocDo.di) || 3,
          tam: 1.5,
          tamToiThieu: 0,
          tamNhin: BD && typeof BD.tamNhinDv === "function"
            ? BD.tamNhinDv(CH, "thu_linh", be.chungLoai || "nhan")
            : (((CH.banDo && CH.banDo.tamNhin && CH.banDo.tamNhin.thu_linh) || 6) + (be.chungLoai === "tien" ? 1 : 0))
        } : layChiSoQuan(u.loai, u.bienThe, be.chungLoai, be.thoiKy);
        const mLoai = CH.quan && CH.quan.loai && CH.quan.loai[u.loai];
        const chiCt = !laTl && !!(mLoai && mLoai.chiDanhCongTrinh);
        const tamNhin = laTl ? cs.tamNhin : (BD && typeof BD.tamNhinDv === "function" ? BD.tamNhinDv(CH, u.loai, be.chungLoai) : (cs.tamNhin || 5));
        const ketU = dangKyKetLinh[u.id] || (dangKyKetLinh[u.id] = { mucKey: null, kcTot: Infinity, lucTienBo: bay, camO: [], soLan: 0, boQua: Object.create(null) });

        // Ưu tiên mục tiêu chính nếu hợp lệ, rồi tới các đối thủ trong tầm nhìn của lính theo khoảng cách gần nhất, sau đó tới mục tiêu phụ
        const dsChoU = [];
        for (let i = 0; i < tatCaMuc.length; i++) {
          const c = tatCaMuc[i];
          if (chiCt && c.kieu !== "ct") continue;
          if ((ketU.boQua[c.key] || 0) > bay) continue;
          const kc = c.kieu === "ct" ? kcToiCt(c.ct, p.x, p.z) : Math.hypot(p.x - c.p.x, p.z - c.p.z);
          const trongTamNhin = kc <= tamNhin + 0.5;
          const diem = (i === 0 ? -1000 : trongTamNhin ? -200 : 0) + kc;
          dsChoU.push({ c, kc, diem });
        }
        dsChoU.sort((a, z) => a.diem - z.diem);

        for (const item of dsChoU) {
          const c = item.c, kc = item.kc;
          const danhCt = c.kieu === "ct";
          const tamDanh = cs.tam >= 2.5 ? cs.tam + 0.5 : (danhCt ? 2.0 : 2.1);

          if (kc <= tamDanh) {
            ketU.mucKey = c.key; ketU.kcTot = kc; ketU.lucTienBo = bay; ketU.soLan = 0; ketU.camO = [];
            if (!tanCongBatches.has(c.key)) tanCongBatches.set(c.key, { c, ids: [] });
            tanCongBatches.get(c.key).ids.push(u.id);
            break;
          }

          if (ketU.mucKey !== c.key) {
            ketU.mucKey = c.key; ketU.kcTot = kc; ketU.lucTienBo = bay; ketU.camO = []; ketU.soLan = 0;
          } else if (kc < ketU.kcTot - 0.18) {
            ketU.kcTot = kc; ketU.lucTienBo = bay;
          }

          const dangDi = !!(u.lenh && p.xong === false && u.lenh.den &&
            (danhCt ? kcToiCt(c.ct, u.lenh.den[0] + 0.5, u.lenh.den[1] + 0.5) : Math.hypot(u.lenh.den[0] + 0.5 - c.p.x, u.lenh.den[1] + 0.5 - c.p.z)) <= tamDanh + 1.8);
          const biKet = (!dangDi && (bay - ketU.lucTienBo >= Math.max(700, st.chuKyMs))) ||
            (dangDi && (bay - ketU.lucTienBo >= Math.max(1500, st.chuKyMs * 2)));

          if (dangDi && !biKet) break; // đang hành quân tới mục tiêu c rất tốt -> giữ nguyên không tính lại A*

          if (biKet) {
            if (ketU.soLan >= 2) {
              ketU.boQua[c.key] = bay + 10000;
              continue; // Kẹt quá 2 lần -> tự đổi sang đối thủ khác trong tầm nhìn
            }
            const oCur = Math.floor(p.z) * lang.W + Math.floor(p.x);
            if (!ketU.camO.includes(oCur)) ketU.camO.push(oCur);
            if (u.lenh && u.lenh.den) {
              const oCu = u.lenh.den[1] * lang.W + u.lenh.den[0];
              if (!ketU.camO.includes(oCu)) ketU.camO.push(oCu);
            }
            ketU.soLan++; ketU.lucTienBo = bay; ketU.kcTot = kc;
          }

          let dichO = null;
          if (BD && typeof BD.timDuongDanh === "function") {
            const camSet = ketU.camO.length ? new Set(ketU.camO) : null;
            const chanSet = ketU.soLan > 0 ? new Set(chanTamBase) : null;
            if (chanSet) chanSet.delete(Math.floor(p.z) * lang.W + Math.floor(p.x));
            const kq = BD.timDuongDanh(lang, { x: p.x, z: p.z }, danhCt ? { ct: c.ct } : c.p, Math.max(1.5, tamDanh - 0.15), {
              chu: tenMc,
              choPhep: (ox, oy) => !(lanhDia && lanhDia.chuO(ox, oy, tenMc)),
              tranhO,
              camO: camSet,
              chanTam: chanSet,
              tamToiThieu: cs.tamToiThieu || 0,
              buocToiDa: Math.min(lang.W * lang.H, Math.max(4096, lang.W * 64)),
              batBuocDi: true
            });
            if (!kq || !kq.dich || (kq.biNghen && ketU.soLan >= 2)) {
              ketU.boQua[c.key] = bay + 10000;
              continue; // Không có đường tới mục tiêu này -> tìm đối thủ khác trong tầm nhìn
            }
            dichO = [kq.dich.x, kq.dich.y];
          } else if (danhCt) {
            dichO = timOQuanhChoNg(lang, c.ct, p.x, p.z, tenMc, null);
          } else {
            const ux = Math.floor(c.p.x), uz = Math.floor(c.p.z);
            const oGan = LUOI.diDuoc(lang.luoi, ux, uz) ? { x: ux, y: uz } : LUOI.oTrongGan(lang.luoi, ux, uz, null, 5);
            if (oGan) dichO = [oGan.x, oGan.y];
          }
          if (!dichO) {
            ketU.boQua[c.key] = bay + 10000;
            continue;
          }
          tranhO.add(dichO[1] * lang.W + dichO[0]);
          if (laTl) {
            lenhDiTl.push({ id: u.id, tu: [p.x, p.z], den: dichO });
          } else {
            lenhDiPayload.push({
              id: u.id,
              tu: [p.x, p.z],
              den: dichO,
              toc: cs.tocDo,
              kieu: "tien_danh",
              bia: danhCt ? null : c.dv.id
            });
          }
          break;
        }
      }

      let daLenh = false;
      for (const batch of tanCongBatches.values()) {
        const { c, ids } = batch;
        const danhCt = c.kieu === "ct";
        const tranHien = tranTheoDich.get(c.dichId) || null;
        let kq = null;
        if (tranHien && tacVu.tqVao) kq = await tacVu.tqVao(tenMc, tranHien.id, ids);
        else if (danhCt && tacVu.tqDanhCt) kq = await tacVu.tqDanhCt(tenMc, ids, c.ct.id);
        else if (!danhCt && tacVu.tqDanh) kq = await tacVu.tqDanh(tenMc, ids, c.dv.id);
        if (kq && kq.ok) {
          st.stats.soLenh++;
          daLenh = true;
        } else if (kq && (kq.ma === "khong_danh" || kq.ma === "bao_ho" || kq.ma === "dang_tran")) {
          st.boQuaDich[c.dichId] = bay + (kq.ma === "dang_tran" ? 3000 : 12000);
          if (!danhCt) delete st.nhoDich.dv[c.dichId];
        } else if (kq && kq.ma === "xa_qua") {
          for (const uid of ids) {
            const u = cuaMinh.find(x => x.id === uid);
            if (!u) continue;
            const pu = tdApi.viTri(u);
            const ox = danhCt ? timOQuanhChoNg(lang, c.ct, pu.x, pu.z, tenMc, null) : [Math.floor(c.p.x), Math.floor(c.p.z)];
            if (!ox) continue;
            if (u.loai === "thu_linh") {
              lenhDiTl.push({ id: u.id, tu: [pu.x, pu.z], den: ox });
            } else if (tacVu.lenhQuan) {
              const cs = layChiSoQuan(u.loai, u.bienThe, be.chungLoai, be.thoiKy);
              lenhDiPayload.push({ id: u.id, tu: [pu.x, pu.z], den: ox, toc: cs.tocDo, kieu: "tien_danh", bia: danhCt ? null : c.dv.id });
            }
          }
        }
      }

      if (lenhDiTl.length && tacVu.guiLenh) {
        for (const l of lenhDiTl) {
          const kq = await tacVu.guiLenh(tenMc, l.id, { tu: l.tu, den: l.den });
          if (kq && kq.ok) { st.stats.soLenh++; daLenh = true; }
        }
      }

      if (lenhDiPayload.length && tacVu.lenhQuan) {
        for (let i = 0; i < lenhDiPayload.length; i += 60) {
          const kq = await tacVu.lenhQuan(tenMc, lenhDiPayload.slice(i, i + 60));
          if (kq && kq.ok) { st.stats.soLenh++; daLenh = true; }
        }
      }
      return daLenh;
    }

    // ---------------- BƯỚC CHIẾN LƯỢC CHÍNH CỦA 1 BÊN ----------------
    async function buocChienLuoc(b, st, bay, obs) {
      const { suong, tt, lang, be } = obs;
      const tenMc = b.tenMc;
      const cfg = st.bac;
      let lenhCon = Math.max(1, so(cfg.lenhMoiChuKy, 3));

      tt.gioHienTai = bay; // tiện cho kiểm tra giaiDoanRuong chính xác

      const leu = tt.congTrinh.find(c => c.chu === tenMc && c.loai === "leu" && c.xongLuc && !c.hongLuc) || null;
      const dsCtMinh = tt.congTrinh.filter(c => c.chu === tenMc && !c.hongLuc);
      const cuaMinh = tdApi.cuaBe(tenMc);
      const dsNd = cuaMinh.filter(d => d.loai === "nong_dan");
      const dsLinh = cuaMinh.filter(d => laQuanChienDau(d.loai));
      const rTimNguon = Math.max(48, Math.round(lang.W * 0.45));
      const kho = be.kho || {};

      const coXong = loai => dsCtMinh.some(c => c.loai === loai && c.xongLuc);
      const demLoai = loai => dsCtMinh.filter(c => c.loai === loai).length;
      const dangXayLoai = loai => dsCtMinh.some(c => c.loai === loai && !c.xongLuc);
      const tranDanToiDa = Math.max(10, so(CTD_TRAN.toiDaDanLinh, 30));
      const hangNd = (be.hangSinh && be.hangSinh.so) || 0;
      const hangLinhDangCho = dsCtMinh.reduce((s, c) => s + ((c.hangSinh && c.hangSinh.ds && c.hangSinh.ds.length) || 0), 0);

      // ---- 1. Trồng lại ruộng đã gặt ----
      if (lenhCon > 0 && tacVu.trongLai) {
        const ruGia = CH.congTrinh && CH.congTrinh.ruong && CH.congTrinh.ruong.ruong && CH.congTrinh.ruong.ruong.giaTrongLai;
        for (const ct of dsCtMinh) {
          if (lenhCon <= 0) break;
          if (ct.loai !== "ruong" || !ct.xongLuc || ct.gatLuc == null) continue;
          if (!duGia(kho, ruGia)) break;
          const kq = await tacVu.trongLai(tenMc, ct.id);
          if (kq && kq.ok) { lenhCon--; st.stats.soLenh++; }
        }
      }

      // ---- 2. Chỉ giao nông dân đang RẢNH / kho đầy đi khai thác ngay từ giây 0 ----
      let danhSachRebalance = null;
      let demTheoTn = null, nguonDaCo = null, trongSoTn = null, thuTuTn = null;
      if (lenhCon > 0 && tacVu.guiLenh && dsNd.length) {
        trongSoTn = trongSoTaiNguyen(be, tt, tenMc, dsCtMinh, so(cfg.danMucTieu, 10));
        demTheoTn = { luong_thuc: 0, go: 0, da: 0, vang: 0, sat: 0 };
        nguonDaCo = Object.create(null);
        const ndKhaiThac = [];

        for (const d of dsNd) {
          if (d.lenh && d.lenh.xay != null) continue;
          if (d.lenh && d.lenh.viec != null) {
            const n = lang.nguonTheoMa(d.lenh.viec);
            if (n && lang.dangSong(n) && n.con > 0) {
              const ngCfg = n.ma < 0 ? (CH.lang.nguon && CH.lang.nguon.ruong) : (CH.lang.nguon && CH.lang.nguon[n.loai]);
              const tn = ngCfg && ngCfg.taiNguyen;
              if (tn) {
                demTheoTn[tn] = (demTheoTn[tn] || 0) + 1;
                nguonDaCo[n.ma] = (nguonDaCo[n.ma] || 0) + 1;
                ndKhaiThac.push({ d, tn, ma: n.ma });
                continue;
              }
            }
          }
          if (!d.lenh || !d.lenh.khamPha) ndKhaiThac.push({ d, tn: null, ma: null });
        }

        const tongW = Object.values(trongSoTn).reduce((s, v) => s + v, 0);
        thuTuTn = Object.keys(trongSoTn).sort((a, z) => {
          const tiLeA = tongW > 0 ? trongSoTn[a] / tongW : 0;
          const tiLeZ = tongW > 0 ? trongSoTn[z] / tongW : 0;
          const thieuA = tiLeA * Math.max(1, ndKhaiThac.length) - (demTheoTn[a] || 0);
          const thieuZ = tiLeZ * Math.max(1, ndKhaiThac.length) - (demTheoTn[z] || 0);
          return thieuZ - thieuA;
        });

        danhSachRebalance = [];
        let daMoSuongDan = false;
        for (const item of ndKhaiThac) {
          if (!item.tn || trongSoTn[item.tn] <= 0) {
            if (lenhCon <= 0) continue;
            const pt = tdApi.viTri(item.d);
            let daGiao = false;
            for (const tn of thuTuTn) {
              if (trongSoTn[tn] <= 0 || tn === item.tn) continue;
              const tim = timNguonTotNhat(tn, pt.x, pt.z, tenMc, tt, lang, suong, rTimNguon, nguonDaCo);
              if (!tim) continue;
              const kq = await tacVu.guiLenh(tenMc, item.d.id, { tu: [pt.x, pt.z], den: tim.den, viec: tim.n.ma });
              if (kq && kq.ok) {
                if (item.tn) demTheoTn[item.tn] = Math.max(0, demTheoTn[item.tn] - 1);
                demTheoTn[tn] = (demTheoTn[tn] || 0) + 1;
                nguonDaCo[tim.n.ma] = (nguonDaCo[tim.n.ma] || 0) + 1;
                lenhCon--;
                st.stats.soLenh++;
                daGiao = true;
                break;
              }
            }
            if (!daGiao && !item.tn && !daMoSuongDan && lenhCon > 0 && suong && BD && typeof BD.timBienKhamPha === "function") {
              const oKp = BD.timBienKhamPha(lang, suong, pt.x, pt.z, [], 6);
              if (oKp && !(lanhDia && lanhDia.chuO(oKp.x, oKp.y, tenMc))) {
                const kqKp = await tacVu.guiLenh(tenMc, item.d.id, { tu: [pt.x, pt.z], den: [oKp.x, oKp.y], khamPha: true });
                if (kqKp && kqKp.ok) {
                  lenhCon--;
                  st.stats.soLenh++;
                  daMoSuongDan = true;
                }
              }
            }
          } else {
            const mucTieu = Math.max(1, Math.round((trongSoTn[item.tn] / Math.max(1, tongW)) * dsNd.length));
            if ((demTheoTn[item.tn] || 0) > mucTieu + 1) danhSachRebalance.push(item);
          }
        }
      }

      // ---- 3. Phân công thợ xây dựng các móng đang làm (giữ >= 2/3 dân làm kinh tế) ----
      const mongCanTho = dsCtMinh.filter(c => !c.xongLuc || c.sua);
      const maxTongTho = Math.max(1, Math.floor(dsNd.length / 3));
      let tongThoDangXay = dsNd.filter(d => d.lenh && d.lenh.xay != null).length;
      if (lenhCon > 0 && mongCanTho.length && tacVu.guiLenh && tongThoDangXay < maxTongTho) {
        const oDaDung = Object.create(null);
        const thoTheoMong = Object.create(null);
        for (const d of dsNd) {
          if (d.lenh && d.lenh.xay != null) {
            thoTheoMong[d.lenh.xay] = (thoTheoMong[d.lenh.xay] || 0) + 1;
            if (d.lenh.den) oDaDung[d.lenh.den[0] + "," + d.lenh.den[1]] = (oDaDung[d.lenh.den[0] + "," + d.lenh.den[1]] || 0) + 1;
          }
        }
        for (const ct of mongCanTho) {
          if (lenhCon <= 0 || tongThoDangXay >= maxTongTho) break;
          const canTho = dsNd.length >= 6 && (ct.loai === "trai_bo_binh" || ct.loai === "leu") ? 2 : 1;
          if ((thoTheoMong[ct.id] || 0) >= canTho) continue;
          const thoUngVien = dsNd
            .filter(d => !d.lenh || d.lenh.xay == null)
            .sort((a, z) => {
              const ar = !a.lenh || a.lenh.viec == null ? 0 : 1;
              const zr = !z.lenh || z.lenh.viec == null ? 0 : 1;
              if (ar !== zr) return ar - zr;
              const pa = tdApi.viTri(a), pz = tdApi.viTri(z);
              return kcToiCt(ct, pa.x, pa.z) - kcToiCt(ct, pz.x, pz.z);
            })[0];
          if (!thoUngVien) continue;
          const pt = tdApi.viTri(thoUngVien);
          const oX = timOQuanhChoNg(lang, ct, pt.x, pt.z, tenMc, oDaDung);
          if (!oX) continue;
          const kq = await tacVu.guiLenh(tenMc, thoUngVien.id, { tu: [pt.x, pt.z], den: oX, xay: ct.id, hang: [] });
          if (kq && kq.ok) {
            lenhCon--;
            tongThoDangXay++;
            st.stats.soLenh++;
            oDaDung[oX[0] + "," + oX[1]] = (oDaDung[oX[0] + "," + oX[1]] || 0) + 1;
          }
        }
      }

      // ---- 4. Xây nhà thiết yếu ngay: Nhà ở chống kẹt chỗ & Trại bộ binh đầu tiên ----
      const maxMong = Math.max(1, Math.floor(dsNd.length / 3));
      const choHienTai = tdApi.choO(tenMc);
      const canNhaO = choHienTai < tranDanToiDa && !dangXayLoai("nha_o") &&
        (choHienTai <= 5 || tdApi.danSo(tenMc) + hangNd + hangLinhDangCho + 2 >= choHienTai);
      const dsDichCtNho = Object.values(st.nhoDich.ct);
      const huongDich = dsDichCtNho.length
        ? { x: dsDichCtNho[0].x + 1, z: dsDichCtNho[0].y + 1 }
        : { x: Math.floor(lang.W / 2), z: Math.floor(lang.H / 2) };

      async function thuDatMong(loaiCan, tamGoc) {
        const mau = CH.congTrinh && CH.congTrinh[loaiCan];
        if (!mau || !duGia(kho, mau.gia)) return false;
        if (NS) {
          if (NS.mocNha(CH, loaiCan, be.thoiKy || "do_da", coXong)) return false;
          const gh = NS.gioiHan(mau, be.thoiKy || "do_da");
          if (gh != null && demLoai(loaiCan) >= gh) return false;
        }
        const tam = tamGoc || { x: leu.x + 1, z: leu.y + 1 };
        const vitri = timViTriXay(loaiCan, tam.x, tam.z, mau.rong || 2, mau.sau || 2, tt, lang, suong, tenMc, huongDich, MAY.banKinhXay);
        if (!vitri) return false;
        const xk = await tacVu.xay(tenMc, { loai: loaiCan, x: vitri[0], y: vitri[1], xoay: 0 });
        if (!xk || !xk.ok) return false;
        lenhCon--;
        st.stats.soLenh++;
        st.stats.soCongTrinhXay++;
        const ctMoi = tt.congTrinh.find(c => c.id === xk.id) || { id: xk.id, x: vitri[0], y: vitri[1], rong: mau.rong || 2, sau: mau.sau || 2 };
        if (tongThoDangXay < maxTongTho) {
          const tho = dsNd.find(d => !d.lenh || d.lenh.xay == null) || dsNd[0];
          if (tho && tacVu.guiLenh) {
            const pt = tdApi.viTri(tho);
            const oX = timOQuanhChoNg(lang, ctMoi, pt.x, pt.z, tenMc, null);
            if (oX) {
              await tacVu.guiLenh(tenMc, tho.id, { tu: [pt.x, pt.z], den: oX, xay: ctMoi.id, hang: [] });
              tongThoDangXay++;
            }
          }
        }
        if (NS && NS.laNhaSinh(CH, loaiCan) && tacVu.diemTapHop) {
          const vx = huongDich.x - (ctMoi.x + 1.5), vz = huongDich.z - (ctMoi.y + 1.5);
          const vLen = Math.hypot(vx, vz) || 1;
          const rx = clamp(Math.round(ctMoi.x + 1.5 + (vx / vLen) * 5), 2, lang.W - 3);
          const rz = clamp(Math.round(ctMoi.y + 1.5 + (vz / vLen) * 5), 2, lang.H - 3);
          const oTap = LUOI.oTrongGan(lang.luoi, rx, rz, null, 4);
          if (oTap) await tacVu.diemTapHop(tenMc, ctMoi.id, oTap.x + 0.5, oTap.y + 0.5);
        }
        return true;
      }

      if (leu && lenhCon > 0 && tacVu.xay && dsNd.length > 0 && mongCanTho.length < maxMong) {
        if (canNhaO) await thuDatMong("nha_o");
        if (lenhCon > 0 && mongCanTho.length < maxMong && demLoai("trai_bo_binh") === 0) {
          await thuDatMong("trai_bo_binh");
        }
      }

      // ---- 5. ƯU TIÊN TUYỂN QUÂN TRƯỚC KHI XÂY CÔNG TRÌNH PHỤ (tránh Vừa/Khó đói lính 8 phút!) ----
      if (lenhCon > 0 && tacVu.xepLinh && tdApi.danSo(tenMc) < tdApi.choO(tenMc)) {
        const trongSoNha = tinhTrongSoNhaQuan(st, dsCtMinh, dsLinh, kho);
        const maxTrongSo = Math.max(1, ...Object.values(trongSoNha));
        const tapTrungKhacChe = !!(st.bac.khacChe && maxTrongSo >= 2.8);
        const dsNhaSanSang = dsCtMinh
          .filter(c => c.xongLuc && NS && NS.laNhaSinh(CH, c.loai))
          .filter(c => {
            const w = trongSoNha[c.id] || 1;
            const hang = (c.hangSinh && c.hangSinh.ds && c.hangSinh.ds.length) || 0;
            const tranHang = tapTrungKhacChe && w >= maxTrongSo - 0.3 ? 3 : 2;
            if (hang >= tranHang) return false;
            if (tapTrungKhacChe && w < maxTrongSo - 1.2) {
              const lq = c.loai === "trai_bo_binh" ? "bo_binh" : c.loai === "bai_tap_ban" ? "cung_binh" : c.loai === "chuong_ngua" ? "ki_binh" : null;
              const coSan = lq ? dsLinh.filter(u => u.loai === lq).length + hang : 0;
              if (coSan >= 2) return false;
            }
            return true;
          })
          .sort((a, z) => (trongSoNha[z.id] || 1) - (trongSoNha[a.id] || 1));

        for (const nh of dsNhaSanSang) {
          if (lenhCon <= 0 || tdApi.danSo(tenMc) >= tdApi.choO(tenMc)) break;
          const lc = chonLoaiQuanTuyen(st, be, nh, tt);
          if (!lc) continue;
          const giaL = layGiaQuan(lc.loai, be.chungLoai, lc.bienThe);
          if (!duGia(kho, giaL)) continue;
          let kq = await tacVu.xepLinh(tenMc, nh.id, lc.loai, 1, lc.bienThe);
          if ((!kq || !kq.ok) && kq && kq.ma === "chua_mo" && lc.bienThe != null) {
            kq = await tacVu.xepLinh(tenMc, nh.id, lc.loai, 1, null);
          }
          if (kq && kq.ok) {
            lenhCon--;
            st.stats.soLenh++;
            st.stats.soQuanTuyen++;
          }
        }
      }

      // ---- 6. Sinh nông dân tới danMucTieu (nhường cơm khi nhà lính đầu mới dựng chưa có người giữ) ----
      if (leu && lenhCon > 0 && tacVu.sinhNongDan) {
        const giaNd = CH.congTrinh && CH.congTrinh.leu && CH.congTrinh.leu.sinh && CH.congTrinh.leu.sinh.gia;
        const mucTieuNd = so(cfg.danMucTieu, 10);
        const canNhuongQuan = dsNd.length >= 6 && coXong("trai_bo_binh") && dsLinh.length + hangLinhDangCho < 3 && (kho.luong_thuc || 0) < 65;
        if (!canNhuongQuan && dsNd.length + hangNd < mucTieuNd && hangNd < 2 && tdApi.danSo(tenMc) + hangNd < tdApi.choO(tenMc) && duGia(kho, giaNd)) {
          const kq = await tacVu.sinhNongDan(tenMc);
          if (kq && kq.ok) {
            lenhCon--;
            st.stats.soLenh++;
          }
        }
      }

      // ---- 7. Công trình mở rộng & phòng thủ (chỉ dùng tài nguyên sau khi đảm bảo không bít nhà lính đầu) ----
      const coLinhCoBan = !coXong("trai_bo_binh") || dsLinh.length + hangLinhDangCho >= 2 || (kho.go || 0) >= 140;
      if (leu && lenhCon > 0 && tacVu.xay && dsNd.length > 0 && mongCanTho.length < maxMong && coLinhCoBan) {
        const choKho = {};
        for (const tn of ["go", "luong_thuc", "da", "vang"]) {
          const maxC = Math.max(1, tdApi.sucChua(tenMc, tn));
          if ((kho[tn] || 0) >= maxC * 0.8) choKho[tn] = true;
        }
        const dsCongTrinhUuTien = [];
        for (const tn of ["go", "luong_thuc", "da", "vang"]) {
          if (choKho[tn]) {
            const lk = mauKhoChoTn(tn);
            if (lk && !dangXayLoai(lk)) dsCongTrinhUuTien.push(lk);
          }
        }
        const soRuong = demLoai("ruong");
        const maxRuong = cfg.xayMoRong ? so(MAY.ruongToiDa, 4) : Math.min(2, so(MAY.ruongToiDa, 4));
        if (soRuong === 0 && demLoai("trai_bo_binh") > 0) dsCongTrinhUuTien.push("ruong");
        if (cfg.xayMoRong) {
          if (demLoai("bai_tap_ban") === 0 && dsLinh.length + hangLinhDangCho >= 2) dsCongTrinhUuTien.push("bai_tap_ban");
          if (demLoai("tru_ten") === 0 && demLoai("trai_bo_binh") > 0) dsCongTrinhUuTien.push("tru_ten");
          if (so(cfg.capQuanToiDa, 1) >= 2 && demLoai("chuong_ngua") === 0 && dsLinh.length + hangLinhDangCho >= 3) dsCongTrinhUuTien.push("chuong_ngua");
          const maxTru = st.doKho === "kho" ? 3 : 2;
          if (demLoai("tru_ten") < maxTru && demLoai("bai_tap_ban") > 0) dsCongTrinhUuTien.push("tru_ten");
          if (demLoai("thap_canh") === 0 && demLoai("bai_tap_ban") > 0) dsCongTrinhUuTien.push("thap_canh");
          if (demLoai("xuong_cong_thanh") === 0) dsCongTrinhUuTien.push("xuong_cong_thanh");
          if (demLoai("trai_bo_binh") === 1 && dsLinh.length >= 5 && (kho.go || 0) >= 200) dsCongTrinhUuTien.push("trai_bo_binh");
          if (demLoai("bai_tap_ban") === 1 && dsLinh.length >= 7 && (kho.go || 0) >= 220) dsCongTrinhUuTien.push("bai_tap_ban");
          if (demLoai("tram_xa") === 0 && dsLinh.length >= so(cfg.quanCongToiThieu, 5) && (kho.vang || 0) >= 260) dsCongTrinhUuTien.push("tram_xa");
          const kcXa = so(MAY.khoangCachCanKho, 10);
          for (const d of dsNd) {
            if (!d.lenh || d.lenh.viec == null || d.lenh.viec < 0) continue;
            const n = lang.nguonTheoMa(d.lenh.viec);
            if (!n || !n.o) continue;
            const ngCfg = CH.lang && CH.lang.nguon && CH.lang.nguon[n.loai];
            const tn = ngCfg && ngCfg.taiNguyen;
            const loaiChoi = tn === "luong_thuc" ? "choi_hai_luom" : (tn === "da" || tn === "vang" || tn === "sat") ? "choi_mo" : null;
            if (!loaiChoi || dangXayLoai(loaiChoi)) continue;
            const ganCat = dsCtMinh.some(c => LANG && LANG.nhanCat(CH, c.loai, tn) && kcToiCt(c, n.o.x + 0.5, n.o.y + 0.5) < kcXa);
            if (!ganCat) {
              dsCongTrinhUuTien.push({ loai: loaiChoi, tam: { x: n.o.x, z: n.o.y } });
              break;
            }
          }
        }
        if (soRuong < maxRuong && (dsLinh.length >= 3 || (kho.go || 0) >= 180)) dsCongTrinhUuTien.push("ruong");

        for (const muc of dsCongTrinhUuTien) {
          const loai = typeof muc === "string" ? muc : muc.loai;
          const tam = typeof muc === "object" && muc.tam ? muc.tam : null;
          if (await thuDatMong(loai, tam)) break;
        }
      }

      // ---- 7b. Tối đa 1 lần tái cân bằng dân dư thừa + sửa công trình hư hại ----
      if (lenhCon > 1 && danhSachRebalance && danhSachRebalance.length && thuTuTn) {
        const item = danhSachRebalance[0];
        if (!(item.tn && trongSoTn[item.tn] > 0 && (!thuTuTn[0] || thuTuTn[0] === item.tn))) {
          const pt = tdApi.viTri(item.d);
          for (const tn of thuTuTn) {
            if (trongSoTn[tn] <= 0 || tn === item.tn) continue;
            const tim = timNguonTotNhat(tn, pt.x, pt.z, tenMc, tt, lang, suong, rTimNguon, nguonDaCo);
            if (!tim) continue;
            const kq = await tacVu.guiLenh(tenMc, item.d.id, { tu: [pt.x, pt.z], den: tim.den, viec: tim.n.ma });
            if (kq && kq.ok) { lenhCon--; st.stats.soLenh++; break; }
          }
        }
      }
      if (lenhCon > 0 && st.doKho !== "de" && tacVu.suaCt && (kho.go || 0) >= 80) {
        const ctHu = dsCtMinh.find(c =>
          c.xongLuc && !c.sua && c.mau != null && c.mau < (c.mauToiDa || 500) &&
          !(tt.tranQuan || []).some(t => !t.ket && t.tv.some(e => e.id === -c.id))
        );
        if (ctHu) {
          const ks = await tacVu.suaCt(tenMc, ctHu.id);
          if (ks && ks.ok) { lenhCon--; st.stats.soLenh++; }
        }
      }

      // ---- 8. Nhánh 4: Rút máu thấp, tiếp viện, bảo vệ nhà, trinh sát & tổng tiến công ----
      const dangTrongTranSet = new Set();
      for (const t of tt.tranQuan || []) {
        if (t.ket) continue;
        for (const e of t.tv) {
          if (e.roi == null) dangTrongTranSet.add(e.id);
        }
      }

      // 8a. Rút quân yếu máu ở bậc Khó (chỉ rút gần Lều hoặc gần Thầy hồi máu <= 24 ô và khi còn đủ người trụ trận)
      if (cfg.rutYeuMau && tacVu.tqRut) {
        const nguong = clamp(so(MAY.nguongRutMau, 0.25), 0.1, 0.6);
        const dsThay = dsLinh.filter(u => u.loai === "thay_hoi_mau" && u.mau !== 0);
        for (const t of tt.tranQuan || []) {
          if (t.ket) continue;
          const taSong = t.tv.filter(e => e.chu === tenMc && e.roi == null && e.hp > 0);
          if (taSong.length <= 1) continue;
          const dichSong = t.tv.filter(e => !cungDoi(e.chu, tenMc) && !e.ct && e.roi == null && e.hp > 0);
          const ganLeu = !!(leu && Math.hypot(t.x - (leu.x + 1), t.z - (leu.y + 1)) <= 24);
          let thayGan = null, bestThay = Infinity;
          for (const th of dsThay) {
            const pTh = tdApi.viTri(th);
            const kcTh = Math.hypot(t.x - pTh.x, t.z - pTh.z);
            if (kcTh <= 24 && kcTh < bestThay) { bestThay = kcTh; thayGan = pTh; }
          }
          if (!ganLeu && !thayGan) continue;
          const yeu = taSong.filter(e => !e.ct && e.toiDa > 0 && e.hp / e.toiDa <= nguong).map(e => e.id);
          if (!yeu.length || yeu.length >= taSong.length) continue;
          if (taSong.length - yeu.length < dichSong.length) continue;
          const kr = await tacVu.tqRut(tenMc, t.id, yeu);
          if (kr && kr.ok) {
            st.stats.soLenh++;
            for (const uid of yeu) st.rutDen[uid] = bay + 12000;
            const dsVe = yeu.map(id => cuaMinh.find(d => d.id === id)).filter(Boolean);
            const oVe = thayGan
              ? LUOI.oTrongGan(lang.luoi, Math.floor(thayGan.x), Math.floor(thayGan.z), null, 4)
              : (leu ? timOQuanhChoNg(lang, leu, leu.x, leu.y, tenMc, null) : null);
            if (dsVe.length && oVe) {
              const tx = Array.isArray(oVe) ? oVe[0] : oVe.x, ty = Array.isArray(oVe) ? oVe[1] : oVe.y;
              await hanhQuanDoi(tenMc, st, dsVe, tx, ty, lang, be, "ve", null);
            }
          }
        }
      }

      const linhRanh = dsLinh.filter(u => !dangTrongTranSet.has(u.id) && !(st.rutDen[u.id] > bay));
      const tlAi = cuaMinh.find(u => u.loai === "thu_linh") || null;
      const tlRanh = !!(tlAi && !dangTrongTranSet.has(tlAi.id) && (be.nghiDen || 0) <= bay && !(st.rutDen[tlAi.id] > bay));
      const pTl = tlAi ? tdApi.viTri(tlAi) : null;
      const tamNhinTl = BD && typeof BD.tamNhinDv === "function"
        ? BD.tamNhinDv(CH, "thu_linh", be.chungLoai || "nhan")
        : (((CH.banDo && CH.banDo.tamNhin && CH.banDo.tamNhin.thu_linh) || 6) + (be.chungLoai === "tien" ? 1 : 0));

      // 8b. Tiếp viện trận đang diễn ra gần đó (kèm Thủ lĩnh bảo vệ vùng nhà)
      const bkBaoDong = so(MAY.banKinhBaoDong, 14);
      const maxKcTlLeu = bkBaoDong + 4;
      if (lenhCon > 0 && (linhRanh.length > 0 || tlRanh) && tacVu.tqVao) {
        for (const t of tt.tranQuan || []) {
          if (t.ket) continue;
          if (!cungDoi(t.benA, tenMc) && !cungDoi(t.benB, tenMc)) continue;
          const dichTv = t.tv.find(e => !cungDoi(e.chu, tenMc) && e.roi == null && e.hp > 0);
          if (!dichTv) continue;
          let tam = null, ctMuc = null;
          if (dichTv.ct) {
            ctMuc = tt.congTrinh.find(c => c.id === -dichTv.id);
            if (ctMuc) tam = { x: ctMuc.x + ctMuc.rong / 2, z: ctMuc.y + ctMuc.sau / 2 };
          } else {
            const dv = tt.donVi.find(d => d.id === dichTv.id);
            if (dv) tam = tdApi.viTri(dv);
          }
          if (!tam) continue;
          const ganTran = linhRanh.filter(u => {
            const p = tdApi.viTri(u);
            return Math.hypot(p.x - tam.x, p.z - tam.z) <= bkBaoDong + 4;
          });
          const tlTrongVungNha = !leu || Math.hypot(leu.x + 1 - tam.x, leu.y + 1 - tam.z) <= maxKcTlLeu;
          if (tlRanh && pTl && tlTrongVungNha && Math.hypot(pTl.x - tam.x, pTl.z - tam.z) <= tamNhinTl + 4) {
            ganTran.push(tlAi);
          }
          if (ganTran.length) {
            const muc = ctMuc ? { kieu: "ct", ct: ctMuc, p: tam } : { kieu: "dv", dv: { id: dichTv.id }, p: tam };
            if (await dieuQuanTanCongMucTieu(tenMc, st, ganTran, muc, lang, tt, be)) lenhCon--;
            break;
          }
        }
      }

      // 8c. Báo động phòng thủ căn cứ (truyền thêm mọi địch xâm nhập / thấy được để tự đổi mục tiêu nếu 1 đường bị bít)
      let dangPhongThu = false;
      const dsMucDvChung = [];
      for (const idStr in st.nhoDich.dv) {
        const u = st.nhoDich.dv[idStr];
        if ((st.boQuaDich[u.id] || 0) > bay) continue;
        dsMucDvChung.push({ kieu: "dv", dv: { id: u.id }, p: { x: u.x, z: u.z }, u });
      }
      const dsMucCtChung = dsDichCtNho
        .filter(c => (st.boQuaDich[-c.id] || 0) <= bay)
        .map(c => ({ kieu: "ct", ct: c, p: { x: c.x + c.rong / 2, z: c.y + c.sau / 2 } }));

      if (lenhCon > 0 && (linhRanh.length > 0 || tlRanh)) {
        let keXamNhap = null, minKcNha = Infinity;
        for (const item of dsMucDvChung) {
          if (bay - item.u.thayLuc > 4000) continue;
          for (const ct of dsCtMinh) {
            const kc = kcToiCt(ct, item.p.x, item.p.z);
            if (kc <= bkBaoDong && kc < minKcNha) {
              minKcNha = kc;
              keXamNhap = item;
            }
          }
        }
        if (keXamNhap) {
          const tlCoTheThu = tlRanh && (!leu || Math.hypot(leu.x + 1 - keXamNhap.p.x, leu.y + 1 - keXamNhap.p.z) <= maxKcTlLeu);
          const quanThu = tlCoTheThu ? linhRanh.concat([tlAi]) : linhRanh;
          if (quanThu.length) {
            dangPhongThu = true;
            if (await dieuQuanTanCongMucTieu(tenMc, st, quanThu, keXamNhap, lang, tt, be, dsMucDvChung.concat(dsMucCtChung))) lenhCon--;
          }
        }
      }
      if (lenhCon > 0 && tlRanh && pTl && leu && !dangPhongThu && Math.hypot(pTl.x - (leu.x + 1), pTl.z - (leu.y + 1)) > maxKcTlLeu && tacVu.guiLenh) {
        const oVeNha = timOQuanhChoNg(lang, leu, pTl.x, pTl.z, tenMc, null);
        if (oVeNha) {
          const kqVe = await tacVu.guiLenh(tenMc, tlAi.id, { tu: [pTl.x, pTl.z], den: oVeNha });
          if (kqVe && kqVe.ok) { lenhCon--; st.stats.soLenh++; }
        }
      }

      function chonMocThamDo(pQuan) {
        const cur = st.thamDoMoc;
        if (cur && cur.oDi && st.thamDoHan > bay) {
          const conToi = !suong || suong.muc(cur.pt.x, cur.pt.y) === BD.DEN || suong.muc(cur.oDi.x, cur.oDi.y) === BD.DEN;
          const chuaSat = !pQuan || Math.hypot(pQuan.x - (cur.oDi.x + 0.5), pQuan.z - (cur.oDi.y + 0.5)) > 5;
          if (conToi && chuaSat) return cur.oDi;
        }
        for (let i = 0; i < st.thamDo.length; i++) {
          const idx = (st.thamDoIdx + i) % st.thamDo.length;
          const pt = st.thamDo[idx];
          const oDi = LUOI.oTrongGan(lang.luoi, pt.x, pt.y, null, 8);
          if (!oDi) continue;
          const toi = !suong || suong.muc(pt.x, pt.y) === BD.DEN || suong.muc(oDi.x, oDi.y) === BD.DEN;
          const chuaSat = !pQuan || Math.hypot(pQuan.x - (oDi.x + 0.5), pQuan.z - (oDi.y + 0.5)) > 5;
          if (toi && chuaSat) {
            st.thamDoIdx = (idx + 1) % st.thamDo.length;
            st.thamDoMoc = { pt, oDi };
            st.thamDoHan = bay + 45000;
            return oDi;
          }
        }
        st.thamDoMoc = null;
        return null;
      }

      // 8d. Trinh sát sương mù khi chưa thấy căn cứ địch
      if (lenhCon > 0 && !dangPhongThu && !dsDichCtNho.length && st.thamDo.length) {
        const ranhDi = u => !u.lenh || !u.lenh.den || tdApi.viTri(u).xong !== false;
        const quanTrinhSat = linhRanh.find(u => u.loai === "ki_binh" && ranhDi(u)) ||
          (linhRanh.length >= 2 ? linhRanh.find(u => ranhDi(u)) : null);
        if (quanTrinhSat) {
          const pts = tdApi.viTri(quanTrinhSat);
          let oDi = chonMocThamDo(pts);
          if (!oDi && suong && BD && typeof BD.timBienKhamPha === "function") {
            oDi = BD.timBienKhamPha(lang, suong, pts.x, pts.z, [], 4);
          }
          if (oDi && !(lanhDia && lanhDia.chuO(oDi.x, oDi.y, tenMc))) {
            if (await hanhQuanDoi(tenMc, st, [quanTrinhSat], oDi.x, oDi.y, lang, be, "di", null)) lenhCon--;
          }
        }
      }

      // 8e. Đợt tổng tiến công khi đủ quân (hoặc gần kịch trần dân số)
      const mucQuanCong = Math.max(2, Math.min(so(cfg.quanCongToiThieu, 5), tranDanToiDa - 1 - Math.min(dsNd.length, 8)));
      const coTranDangMo = (tt.tranQuan || []).some(t => !t.ket && t.tv.some(e => e.chu === tenMc && e.roi == null));
      if (lenhCon > 0 && !dangPhongThu && linhRanh.length > 0 && (linhRanh.length >= mucQuanCong || (coTranDangMo && linhRanh.length >= 2) || dsMucDvChung.some(m => Math.hypot(m.p.x - tdApi.viTri(linhRanh[0]).x, m.p.z - tdApi.viTri(linhRanh[0]).z) <= 8))) {
        const pGoc = tdApi.viTri(linhRanh[0]);
        // Ưu tiên đánh quân địch chiến đấu (hoặc đơn vị cản sát mặt) trước khi dập Lều / công trình
        let mucDv = null, minD = Infinity;
        for (const item of dsMucDvChung) {
          const laChienDau = laQuanChienDau(item.u.loai);
          const kcThuc = Math.hypot(item.p.x - pGoc.x, item.p.z - pGoc.z);
          if (!laChienDau && dsDichCtNho.length && kcThuc > 4.5) continue;
          const kc = kcThuc - (laChienDau ? 4 : 0);
          if (kc < minD) { minD = kc; mucDv = item; }
        }
        // Ưu tiên Lều địch -> nhà quân -> công trình khác trong trí nhớ sương mù
        let mucCt = null, diemCt = Infinity;
        for (const item of dsMucCtChung) {
          const c = item.ct;
          const uuTien = c.loai === "leu" ? -12 : (c.loai === "tru_ten" || c.loai === "trai_bo_binh" || c.loai === "bai_tap_ban") ? -5 : 0;
          const sc = kcToiCt(c, pGoc.x, pGoc.z) + uuTien;
          if (sc < diemCt) { diemCt = sc; mucCt = item; }
        }

        const mucTieu = (mucDv && (!mucCt || minD <= kcToiCt(mucCt.ct, pGoc.x, pGoc.z) + 4)) ? mucDv : mucCt;
        const dsPhu = dsMucDvChung.concat(dsMucCtChung);
        if (mucTieu) {
          if (await dieuQuanTanCongMucTieu(tenMc, st, linhRanh, mucTieu, lang, tt, be, dsPhu)) {
            lenhCon--;
            st.stats.soDotCong++;
          } else if (mucDv && mucCt && mucTieu === mucDv && lenhCon > 0) {
            if (await dieuQuanTanCongMucTieu(tenMc, st, linhRanh, mucCt, lang, tt, be, dsPhu)) {
              lenhCon--;
              st.stats.soDotCong++;
            }
          }
        } else if (!dsDichCtNho.length && st.thamDo.length) {
          // Chưa tìm thấy căn cứ địch -> dẫn quân sang góc đối diện hoặc quét biên sương mù BD.DEN tìm nốt nhà địch
          let oDi = chonMocThamDo(pGoc);
          if (!oDi && suong && BD && typeof BD.timBienKhamPha === "function") {
            oDi = BD.timBienKhamPha(lang, suong, pGoc.x, pGoc.z, [], 4);
          }
          if (oDi && !(lanhDia && lanhDia.chuO(oDi.x, oDi.y, tenMc))) {
            if (await hanhQuanDoi(tenMc, st, linhRanh, oDi.x, oDi.y, lang, be, "tien_danh", null)) lenhCon--;
          }
        }
      }
    }

    // ---------------- VÒNG LẶP MỖI CHU KỲ SERVER ----------------
    async function buocChuKy(bay) {
      const lang = tdApi.lang();
      for (let i = 0; i < dsBen.length; i++) {
        const b = dsBen[i];
        if (!b || !b.laMay || b.daLoai) continue;
        const st = trangThai[b.tenMc] || (trangThai[b.tenMc] = taoTrangThaiSeat(b, bay, lang));
        const dtMs = Math.max(0, bay - st.lanCuoiMs);
        st.lanCuoiMs = bay;

        await capNhatThuHoachVaHoanTat(b, st, bay, dtMs);
        await xuLyHoiDapVaPhep(b, st, bay);

        if (bay - st.buocChienLuocCuoi >= st.chuKyMs) {
          st.buocChienLuocCuoi = bay;
          const obs = quanSat(b, st, bay);
          if (obs) await buocChienLuoc(b, st, bay, obs);
        }
      }
    }

    function thongKe() {
      const ra = Object.create(null);
      for (const k in trangThai) {
        const st = trangThai[k];
        ra[k] = Object.assign({ id: st.id, chuKyMs: st.chuKyMs }, st.stats);
      }
      return ra;
    }

    return { buocChuKy, thongKe };
  }

  const API = { taoBoNao };
  goc.KC_DT_MAY_CHOI_TD = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
// 16/12/2026 16:13 - BƯỚC: TC_D12D2 (tạo bộ não Computer đầy đủ cho Thách đấu chạy trực tiếp trên Thung Lũng thật: 5 nhánh kinh tế/xây/tuyển/khắc chế/chiến thuật tầm gần/quét biên sương mù/hỏi đáp phép)
// 16/12/2026 17:23 - BƯỚC: TC_D12D2 (dieuQuanTanCongMucTieu dùng BD.timDuongDanh tìm đường vòng khi kẹt và tự chuyển sang đối thủ khác trong tầm nhìn nếu không có đường đến)
// 16/12/2026 21:25 - BƯỚC: TC_D12C5b4 (Thủ lĩnh AI tự bảo vệ căn cứ theo dây xích, Hư ảnh phép 80% khi ở xa, nới rTimNguon & buocToiDa cho bản đồ 128/160/192)
