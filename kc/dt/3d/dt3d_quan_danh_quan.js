// ================================================================
// FILE: dt/3d/dt3d_quan_danh_quan.js
// CHỨC NĂNG: QUÂN ĐÁNH QUÂN ở Thung Lũng (TC_D12C4d1; luật repo_rieng dau_truong_tri_thuc/LUAT_DAU_TRUONG.md luật 1).
//   MÁY CHỦ GIỮ TRẬN (SQL kc_dt_tq_*, máy chủ giả dt_may_chu.js tq): bản ghi trận = ai vào / rời lúc nào + phép; trang tính lại trận bằng
//   lõi tất định dt/dt_quan_danh_quan.js (cùng kết quả với máy chủ) rồi VẼ: lính tới gần địch, đánh, thanh máu, người hết máu mất.
//   - LỆNH ĐÁNH: đang chọn lính + chạm lính / nông dân / Thủ lĩnh của bé khác -> mayChu.tqDanh (máy chủ từ chối trong vòng bảo hộ
//     khi chủ vắng mặt, lính ở xa).
//   - TỰ ĐỘNG ĐÁNH (TC_DV2, cả Thung Lũng & Thách đấu): lính đứng rảnh / Tiến đánh / Gác tự đánh quân địch trước,
//     công trình địch sau trong tầm nhìn (ngoài vòng bảo hộ 10 ô khi chủ vắng; Thung Lũng không đánh Lều trại);
//     tự vào trận có người của bé (mayChu.tqVao).
//   - LỆNH ĐÁNH (chamBan / chamCtBan): rút khỏi trận cũ nếu bận trận khác, bỏ chế độ cũ (Gác/Giữ/Theo), bám đuổi tới nơi.
//   - LỆNH CỦA BÉ ƯU TIÊN SỐ 1: bé ra lệnh khác cho lính đang trong trận -> lính rời trận ngay (mayChu.tqRut), không tự vào lại 15 giây.
//   - Hỏi đáp + phép: trận có người của bé thì có nút ❓ (phần bảng câu hỏi + phép của dt3d_quai_ban_do.js, khoá "tq:<id>"); bé trả
//     lời đúng -> máy chủ kiểm câu rồi ghi phép vào trận (mayChu.tqPhep), mọi máy thấy cùng phép.
//   - TC_D12C4e: cung binh trong trận bắn MŨI TÊN BAY (dt3d_mui_ten.js); thanh máu người trong trận: thanh() -> dt3d_chon_quan.js
//     (địch đỏ, mình xanh).
// HÀM KHAI RA: taoQuanDanhQuan(o) -> { chamBan(h) (đang chọn quân + chạm người bé khác -> true nếu đã ra lệnh), thanh(), moc }
//   o = { ctx, lang, vung, mayChu, ten, cauHinh, baoGoiY, quaiBd, quanDs () -> [hình lính đang chọn], am, diaHinh }
// BƯỚC: TC_D12C4d1 - NGÀY: 03/12/2026
// ================================================================
import { taoMuiTenBay } from "./dt3d_mui_ten.js"; // TC_D12C4e

export function taoQuanDanhQuan(o) {
  const { ctx, lang, vung, mayChu, cauHinh, baoGoiY } = o;
  const DQN = window.KC_DT_QUAN_DANH_QUAN, QV = vung.quan || null, BD = window.KC_DT_BAN_DO || null;
  if (!DQN || !QV || !mayChu.tqXem) return null;
  const ten = o.ten, tenMinh = String(ten || "").trim().toLowerCase();
  const Q = cauHinh.quan || {}, D = Q.danhQuan || {}, CH = DQN.chuanCh(Q);
  const XEM_MS = (D.xemGiay || 2) * 1000, GAC = D.gacO == null ? 5 : D.gacO, BO_QUA_MS = 15000;
  const tran = new Map();   // id -> { rec, td, sig, ben, dich: Map(id -> id), lenh: Map(id dv -> lenhLuc lúc vào), daHet: Set, xong }
  const boQua = new Map();  // id lính của bé -> giờ (ms) hết bỏ qua (vừa rút / vừa bị từ chối)
  const boQuaRieng = new Map(); // id lính -> Map(dichKey -> hanMs) khi đối thủ không có đường đến
  const theoKet = new Map();    // id lính -> { mucKey, kcTot, lucTienBo, camO: Set, soLan }
  const daChetBan = new Map(); // TC_D12C4f: id người bạn vừa chết -> giờ hết giữ (tránh hoiLai chưa kịp về vẫn vẽ lại)
  const tuChoi = new Map(), dangGui = new Map(), henThu = new Map(); // id người bé khác -> giờ hết từ chối / số lần đang gửi / hẹn thử lại xa_qua
  const tuChoiCt = new Map(), dangGuiCt = new Map(), henThuCt = new Map(); // TC_DV2: tách riêng công trình (tránh đụng id với đơn vị)
  const soXaQua = new Map(), dangRut = new Set(); // TC_DV2: đếm xa_qua + id lính đang chờ tqRut khi đổi mục tiêu
  let henXem = 0, dangXem = false, canXemLai = false, henQuet = 0, henHoiKhongDanh = 0, soThang = 0, soThua = 0, soLenh = 0;
  let dsThanh = []; // TC_D12C4e: [{ h, hp, toiDa, dich }] người đang trong trận (vẽ thanh máu)
  const gio = () => mayChu.gio();
  const sig = r => r.tv.length + "|" + r.tv.map(e => e.roi || 0).join(",") + "|" + r.sk.length + "|" + JSON.stringify(r.ket || null);
  const linhMinh = () => QV.dsHinh().map(h => h.dv);
  const dvTlMinh = () => (typeof o.dvTl === "function" ? o.dvTl() : null);
  const hTlMinh = () => (typeof o.hTl === "function" ? o.hTl() : null);
  const tlSanSang = () => {
    const tl = dvTlMinh();
    if (!tl || tl.mau === 0 || !Number.isInteger(tl.idMayChu)) return null;
    if (o.quaiBd && typeof o.quaiBd.conNghi === "function" && o.quaiBd.conNghi() > 0) return null;
    return tl;
  };
  const dvMinh = id => lang.donVi.find(d => d.idMayChu === id) || null;
  const banCua = id => (vung.dvBan ? vung.dvBan(id) : null);
  const csLinh = dv => QV.chiSo(dv.vaiTro, dv.bienThe);
  const tamDanhLinh = dv => { const cs = dv.laLinh ? csLinh(dv) : null; return cs ? (cs.tam >= 2.5 ? cs.tam + 0.45 : Math.max(cs.tam || 1.2, 1.2) + 0.85) : 2.1; };
  const tamNhinLinh = dv => {
    if (dv && dv.vaiTro === "thu_linh") {
      if (BD && typeof BD.tamNhinDv === "function") return BD.tamNhinDv(cauHinh, "thu_linh", lang.chungLoai || "nhan");
      return (((cauHinh.banDo && cauHinh.banDo.tamNhin && cauHinh.banDo.tamNhin.thu_linh) || 6) + (lang.chungLoai === "tien" ? 1 : 0));
    }
    return BD && BD.tamNhinDv ? BD.tamNhinDv(cauHinh, dv.vaiTro, lang.chungLoai) : ((csLinh(dv) || {}).tamNhin || 4);
  };
  const coBoQua = (dvId, key, bay) => { const m = boQuaRieng.get(dvId); return !!(m && (m.get(key) || 0) > bay); };
  const datBoQua = (dvId, key, han) => { let m = boQuaRieng.get(dvId); if (!m) { m = new Map(); boQuaRieng.set(dvId, m); } m.set(key, han); };
  const datLaiKet = dvId => theoKet.delete(dvId);
  function gomTranhO(truDv) {
    const s = new Set(), W = lang.W;
    for (const d of lang.donVi) {
      if (d === truDv || d.mau === 0) continue;
      const p = d._dichTq || d.lenhDen || { x: Math.floor(d.x), y: Math.floor(d.z) };
      s.add(p.y * W + p.x);
    }
    return s;
  }
  function gomChanTam(truDv, rQuet) {
    const s = new Set(), W = lang.W;
    for (const d of lang.donVi) {
      if (d === truDv || d.mau === 0 || (d.duong && d.duong.length)) continue;
      if (Math.hypot(d.x - truDv.x, d.z - truDv.z) <= (rQuet || 2.5)) s.add(Math.floor(d.z) * W + Math.floor(d.x));
    }
    return s;
  }
  function kiemKetVaTimDuong(dv, mucTieu, mucKey, tamDanh, tranhO, bay, laCt) {
    const p = laCt ? mucTieu : { x: mucTieu.x, z: mucTieu.z };
    const kc = kcToi(p, dv.x, dv.z);
    if (kc <= tamDanh) { datLaiKet(dv.id); return { taiCho: true, kc }; }
    let k = theoKet.get(dv.id);
    if (!k || k.mucKey !== mucKey) {
      k = { mucKey, kcTot: kc, lucTienBo: bay, camO: new Set(), soLan: 0 };
      theoKet.set(dv.id, k);
    } else if (kc < k.kcTot - 0.18) {
      k.kcTot = kc; k.lucTienBo = bay;
    }
    const dangDung = !dv.duong || !dv.duong.length;
    const canGoKet = (!dangDung && (bay - k.lucTienBo >= 1100)) || (dangDung && (bay - k.lucTienBo >= 450 || k.soLan > 0));
    const dichTruoc = dv._dichTq || dv.lenhDen;
    if (!dangDung && !canGoKet && dichTruoc && kcToi(p, dichTruoc.x + 0.5, dichTruoc.y + 0.5) <= tamDanh + 0.7) {
      return { dangDiTot: true, kc };
    }
    if (canGoKet) {
      if (k.soLan >= 2) return { ketCung: true, kc };
      k.camO.add(Math.floor(dv.z) * lang.W + Math.floor(dv.x));
      if (dichTruoc) k.camO.add(dichTruoc.y * lang.W + dichTruoc.x);
      k.soLan++; k.lucTienBo = bay; k.kcTot = kc;
    }
    const cs = dv.laLinh ? csLinh(dv) : null;
    const kq = BD && typeof BD.timDuongDanh === "function"
      ? BD.timDuongDanh(lang, { x: dv.x, z: dv.z }, laCt ? { ct: mucTieu.ct || mucTieu } : { x: p.x, z: p.z }, Math.max(1.5, tamDanh - 0.1), {
          chu: tenMinh,
          tranhO,
          camO: k.camO,
          chanTam: k.soLan > 0 ? gomChanTam(dv, 3) : null,
          tamToiThieu: cs && cs.tamToiThieu ? cs.tamToiThieu : 0,
          batBuocDi: true
        })
      : null;
    if (!kq) return { khongDuong: true, kc };
    if (kq.biNghen && k.soLan >= 2) return { ketCung: true, kc };
    return { kq, canDi: canGoKet || dangDung || !dichTruoc || kcToi(p, dichTruoc.x + 0.5, dichTruoc.y + 0.5) > tamDanh + 0.7, kc };
  }
  // TC_D12C4d2: công trình trong trận có id = −id công trình
  const ctCua = id => (id < 0 ? lang.congTrinh.find(c => c.id === -id) || null : null);
  const tamCt = c => ({ x: c.x + c.rong / 2, z: c.y + c.sau / 2, ct: c });
  const tenCt = c => ((cauHinh.congTrinh || {})[c.loai] || {}).ten || "Công trình";
  const tenNguoi = e => (e.ct ? tenCt({ loai: e.lct }) : e.loai === "thu_linh" ? "Thủ lĩnh" : e.loai === "nong_dan" ? "Nông dân" : ((Q.loai || {})[e.loai] || {}).ten || "Lính");
  const viTri = id => { if (id < 0) { const c = ctCua(id); return c ? tamCt(c) : null; } const m = dvMinh(id); if (m) return m; const b = banCua(id); return b ? b.dv : null; };
  // khoảng cách từ (x, z) tới chỗ đánh: công trình = tới MÉP móng (lính đứng sát tường), người = tới tâm
  const kcToi = (p, x, z) => (p && p.ct ? Math.hypot(Math.max(p.ct.x - x, 0, x - (p.ct.x + p.ct.rong)), Math.max(p.ct.y - z, 0, z - (p.ct.y + p.ct.sau))) : Math.hypot(x - p.x, z - p.z));
  const trongTranNao = id => { for (const T of tran.values()) if (!T.xong && T.rec.tv.some(e => e.id === id && e.roi == null) && T.td.song(id)) return T; return null; };

  // ---------- nhận bản ghi máy chủ ----------
  function xoaBanChet(u) {
    if (!u || u.ct || u.chu === tenMinh || u.loai === "thu_linh") return;
    daChetBan.set(u.id, Date.now() + 15000);
    if (vung.boDvBan) vung.boDvBan(u.id);
  }
  function nhan(rec) {
    if (!rec || rec.id == null) return null;
    let T = tran.get(rec.id);
    const s = sig(rec);
    if (T && T.sig === s) return T;
    const cu = T;
    T = { rec, sig: s, td: DQN.tao(rec, CH), ben: rec.benA === tenMinh ? "a" : rec.benB === tenMinh ? "b" : null, dich: cu ? cu.dich : new Map(),
      lenh: cu ? cu.lenh : new Map(), daHet: cu ? cu.daHet : new Set(), xong: false };
    const mocGio = rec.ket && Number.isFinite(rec.ket.t) ? Math.max(gio(), rec.ket.t) : gio();
    const ev0 = T.td.chayToi(mocGio); // trận đã chạy tới giờ này: không diễn lại đòn cũ (TC_D12C4f: máy chủ đã kết thì chốt luôn tới ket.t)
    for (const e of ev0) if (e.kieu === "danh") { T.dich.set(e.tu, e.den); if (!T.dich.has(e.den)) T.dich.set(e.den, e.tu); }
    for (const u of T.td.ds()) if (u.hp <= 0 && !T.daHet.has(u.id)) het(T, u.id, !cu);
    for (const e of rec.tv) if (e.chu === tenMinh && !T.lenh.has(e.id)) { const dv = dvMinh(e.id); if (dv) T.lenh.set(e.id, dv.lenhLuc || 0); }
    tran.set(rec.id, T);
    const ket = T.td.ket() || rec.ket || null;
    if (ket) {
      if (cu && cu.xong) { T.xong = true; for (const u of T.td.ds()) if (u.hp <= 0) xoaBanChet(u); }
      else ketThuc(T, rec.ket);
    }
    if (o.quaiBd && o.quaiBd.veNut) o.quaiBd.veNut();
    return T;
  }
  function xem(sauKet) {
    if (sauKet) canXemLai = true;
    if (dangXem) return; dangXem = true;
    const goiLai = canXemLai; canXemLai = false;
    Promise.resolve(mayChu.tqXem(ten)).then(kq => {
      if (!kq || !kq.ok) return;
      const con = new Set();
      for (const r of kq.ds || []) { con.add(r.id); nhan(r); }
      for (const [id, T] of tran) if (!con.has(id)) { if (!T.xong) ketThuc(T); tran.delete(id); }
      if (goiLai && vung.hoiLai) vung.hoiLai();
    }).catch(() => null).then(() => {
      dangXem = false;
      if (canXemLai) xem(false);
    });
  }

  // ---------- người hết máu / hết trận ----------
  function het(T, id, im) {
    T.daHet.add(id);
    const e = T.rec.tv.find(x => x.id === id); if (!e) return;
    if (e.ct) { // TC_D12C4d2 / TC_D12C4f: công trình sụp -> hiện đống gạch + cập nhật lãnh địa ngay (không đợi hoiLai)
      const c = ctCua(id);
      if (c) {
        c.mau = 0;
        if (c.hongLuc == null) c.hongLuc = gio();
        if (vung.hongCt) vung.hongCt(c);
      }
      if (!im) baoGoiY("🧱 " + tenNguoi(e) + (e.chu === tenMinh ? " của con" : " của " + e.chu) + " · sụp");
      return;
    }
    if (e.chu === tenMinh) {
      const dv = dvMinh(id);
      if (dv) {
        dv.mau = 0;
        if (dv.laLinh) { const h = QV.mat ? QV.mat(dv) : null; if (h && o.quaiBd && o.quaiBd.moLinh) o.quaiBd.moLinh(h); } // mờ dần rồi mất (luật 1)
        else if (dv.vaiTro === "nong_dan" && o.quaiBd && o.quaiBd.danBoChay) o.quaiBd.danBoChay(dv, "het");
        else if (dv.vaiTro === "thu_linh") {
          if (dv.trangThai === "danh") lang.thoiDanh(dv);
          dv.duong = []; dv.lenhDen = null; dv.mucTieuTq = null; dv._dichTq = null; dv._gocBaoVe = null;
          const leu = lang.congTrinh.find(c => c.cuaMinh && c.loai === "leu" && c.xong && c.hongLuc == null);
          if (leu) { dv.x = leu.x + 1; dv.z = leu.y + 3; }
          if (o.quaiBd && o.quaiBd.datNghi) o.quaiBd.datNghi(gio() + ((cauHinh.tru || {}).nghiGiay || 120) * 1000);
        }
      }
      if (!im) baoGoiY("💨 " + tenNguoi(e) + " · hết máu");
    } else {
      const b = banCua(id);
      if (b) { b.dv.chet = true; b.dv.danhQuai = null; }
      xoaBanChet(e); // TC_D12C4f: lính/nông dân bạn hết máu -> xoá ngay khỏi cảnh (trừ Thủ lĩnh có thời gian nghỉ)
    }
  }
  function ketThuc(T, ketNgoai) {
    if (T.xong) return; T.xong = true;
    for (const u of T.td.ds()) if (u.hp <= 0) xoaBanChet(u);
    for (const e of T.rec.tv) {
      const b = banCua(e.id); if (b) b.dv.danhQuai = null;
      const dv = e.chu === tenMinh ? dvMinh(e.id) : null;
      if (dv && dv.trangThai === "danh") lang.thoiDanh(dv);
      // TC_DV2: xong trận mà lính đang Tiến đánh chưa tới đích thì tiếp tục đi để quét tiếp
      if (dv && dv.laLinh && dv.mau !== 0 && dv.lenhKieu === "tien_danh" && dv.lenhDen && !(dv.duong && dv.duong.length)
        && Math.hypot(dv.x - (dv.lenhDen.x + 0.5), dv.z - (dv.lenhDen.y + 0.5)) > 1.5) {
        lang.lenhDi(dv, dv.lenhDen);
      }
    }
    const k = T.td.ket() || ketNgoai || null;
    if (T.ben && k) {
      const doi = T.ben === "a" ? T.rec.benB : T.rec.benA;
      const c = T.rec.ct != null ? ctCua(-T.rec.ct) : null, chu = c ? tenCt(c) + " của " + (T.ben === "a" ? doi : "con") : "quân của " + doi; // TC_D12C4d2
      if (k.thang === T.ben) { soThang++; baoGoiY("🏆 Thắng · " + chu); }
      else if (k.thang === "hoa") baoGoiY("🤝 Hoà · " + chu);
      else { soThua++; baoGoiY("💨 Thua · " + chu); }
    }
    henXem = 0;
    if (o.quaiBd && o.quaiBd.veNut) o.quaiBd.veNut();
    xem(true); // TC_D12C4f: chốt trận trên máy chủ xong rồi mới hỏi lại vùng
  }

  // ---------- lệnh (TC_DV2: tách bộ đệm quân/công trình, rút trận cũ khi đổi mục tiêu, tự đánh quân trước công trình sau) ----------
  const cachCtO = (Q.danhCt && Q.danhCt.cachO != null) ? Q.danhCt.cachO : 2;
  const ctCoBan = c => {
    if (!mayChu.tqDanhCt || !c || c.cuaMinh || !c.xong || c.hongLuc != null || !Number.isInteger(c.id)) return false;
    if (mayChu.cungDoi && mayChu.cungDoi(tenMinh, c.chu)) return false;
    const TT = window.KC_DT_TRU_TRAN;
    return !TT || TT.danhDuoc(cauHinh, c.loai) || (mayChu.laThachDau && c.loai === "leu");
  };
  const thayCt = c => {
    if (!vung.suong) return true;
    const SANG = window.KC_DT_BAN_DO.SANG, r = c.rong || 1, s = c.sau || 1;
    for (let oy = c.y; oy < c.y + s; oy++) for (let ox = c.x; ox < c.x + r; ox++) {
      if (vung.suong.muc(ox, oy) === SANG) return true;
    }
    return false;
  };
  const dangNhan = (map, id) => (map.get(id) || 0) > 0;
  const tangNhan = (map, id) => map.set(id, (map.get(id) || 0) + 1);
  const giamNhan = (map, id) => { const n = (map.get(id) || 0) - 1; if (n > 0) map.set(id, n); else map.delete(id); };
  const dungNeuTuDong = (dv, kieu, id) => {
    if (!dv || !dv.mucTieuTq) return;
    const khop = kieu === "ban" ? (dv.mucTieuTq.kieu !== "ct" && dv.mucTieuTq.idBan === id) : (dv.mucTieuTq.kieu === "ct" && dv.mucTieuTq.ctId === id);
    if (!khop) return;
    const tuDong = !dv.mucTieuTq.tuBe;
    dv.mucTieuTq = null;
    if (tuDong && dv.duong && dv.duong.length) {
      dv._dichTq = null;
      lang.lenhDi(dv, { x: Math.floor(dv.x), y: Math.floor(dv.z) });
    }
  };
  function chuanBiLenhDanh(ds, mucIdTrongTran) {
    const rutTheoTran = new Map(), giuTrongTran = new Set();
    for (const dv of ds) {
      dv.lenhLuc = performance.now();
      if (dv.laLinh) { dv.lenhKieu = "di"; dv.lenhBia = null; dv.lenhDen = null; dv.cho = false; }
      boQua.delete(dv.id); boQuaRieng.delete(dv.id); datLaiKet(dv.id);
      dv.mucTieuTq = null; dv._dichTq = null;
      const T = trongTranNao(dv.idMayChu);
      if (!T) continue;
      const cungTran = T.td.ds().some(u => u.id === mucIdTrongTran && u.song && u.ben !== T.ben);
      if (cungTran) {
        T.lenh.set(dv.idMayChu, dv.lenhLuc);
        T.dich.set(dv.idMayChu, mucIdTrongTran);
        giuTrongTran.add(dv.idMayChu);
      } else {
        // Rời trận cũ để đánh mục tiêu mới: xoá T.lenh trước để moiKhung không gán boQua 15 giây
        T.lenh.delete(dv.idMayChu);
        if (dv.trangThai === "danh") lang.thoiDanh(dv);
        if (!rutTheoTran.has(T.rec.id)) rutTheoTran.set(T.rec.id, []);
        rutTheoTran.get(T.rec.id).push(dv.idMayChu);
      }
    }
    const choRut = rutTheoTran.size ? Promise.all([...rutTheoTran.entries()].map(([tid, idsRut]) => {
      for (const id of idsRut) dangRut.add(id);
      return Promise.resolve(mayChu.tqRut(ten, tid, idsRut))
        .then(kq => { if (kq && kq.ok) nhan(kq.tran); })
        .catch(() => null)
        .finally(() => { for (const id of idsRut) dangRut.delete(id); });
    })) : Promise.resolve();
    return { choRut, giuTrongTran };
  }
  function guiDanh(ids, idBan, tuBe) {
    if (!ids.length) return Promise.resolve(false);
    const bay0 = Date.now(), key = "ban:" + idBan;
    if (!tuBe && ((tuChoi.get(idBan) || 0) > bay0 || (henThu.get(idBan) || 0) > bay0 || dangNhan(dangGui, idBan))) return Promise.resolve(false);
    tangNhan(dangGui, idBan);
    return Promise.resolve(mayChu.tqDanh(ten, ids, idBan)).finally(() => giamNhan(dangGui, idBan)).then(kq => {
      if (kq && kq.ok) {
        soLenh++; soXaQua.delete(key); henThu.delete(idBan);
        const T = nhan(kq.tran);
        for (const id of ids) {
          const dv = dvMinh(id);
          if (dv) {
            if (T) T.lenh.set(id, dv.lenhLuc || 0);
            if (dv.mucTieuTq && dv.mucTieuTq.kieu !== "ct" && dv.mucTieuTq.idBan === idBan) dv.mucTieuTq = null;
          }
        }
        return true;
      }
      const ma = kq && kq.ma, bay = Date.now();
      if (ma === "xa_qua") {
        const lan = (soXaQua.get(key) || 0) + 1; soXaQua.set(key, lan);
        const conDi = ids.some(id => { const dv = dvMinh(id); return dv && dv.mucTieuTq && dv.mucTieuTq.kieu !== "ct" && dv.mucTieuTq.idBan === idBan && dv.duong && dv.duong.length; });
        if (conDi || lan < 2) { henThu.set(idBan, bay + 700); return false; }
        soXaQua.delete(key);
        for (const id of ids) { const dv = dvMinh(id); if (dv && dv.mucTieuTq && dv.mucTieuTq.kieu !== "ct" && dv.mucTieuTq.idBan === idBan) dv.mucTieuTq = null; }
        if (tuBe) baoGoiY("🚧 Lính ở xa quá · đưa lính tới gần rồi đánh");
        return false;
      }
      soXaQua.delete(key); henThu.delete(idBan);
      tuChoi.set(idBan, bay + (ma === "dang_tran" ? 2000 : BO_QUA_MS));
      for (const id of ids) dungNeuTuDong(dvMinh(id), "ban", idBan);
      if (ma === "khong_danh" && vung.hoiLai && bay >= henHoiKhongDanh) {
        henHoiKhongDanh = bay + 3000;
        vung.hoiLai(); // TC_DV2 đợt 2: đồng bộ lại vùng ngay nếu có bóng quân địch vừa hết máu từ trận khác
      }
      if (tuBe) {
        const b = banCua(idBan), chu = b ? b.dv.chu : "bạn";
        baoGoiY(ma === "bao_ho" ? "🛡️ " + chu + " vắng mặt · làng đang có vòng sáng bảo hộ"
          : ma === "dang_tran" ? "⚔️ Đang giao chiến với bạn khác"
          : ma === "khong_danh" ? "❌ Chưa đánh được " + ((b && b.dv && b.dv.ten) || "người này") + " · đang nghỉ ở Lều hoặc đã hết máu" // TC_DV2 đợt 2: b.dv.ten
          : "❌ " + ((kq && kq.lyDo) || "Không đánh được"));
      }
      return false;
    }).catch(() => false);
  }
  function guiDanhCt(ids, ctId, tuBe) {
    if (!mayChu.tqDanhCt || !ids.length) return Promise.resolve(false);
    const bay0 = Date.now(), key = "ct:" + ctId;
    if (!tuBe && ((tuChoiCt.get(ctId) || 0) > bay0 || (henThuCt.get(ctId) || 0) > bay0 || dangNhan(dangGuiCt, ctId))) return Promise.resolve(false);
    tangNhan(dangGuiCt, ctId);
    return Promise.resolve(mayChu.tqDanhCt(ten, ids, ctId)).finally(() => giamNhan(dangGuiCt, ctId)).then(kq => {
      if (kq && kq.ok) {
        soLenh++; soXaQua.delete(key); henThuCt.delete(ctId);
        const T = nhan(kq.tran);
        for (const id of ids) {
          const dv = dvMinh(id);
          if (dv) {
            if (T) T.lenh.set(id, dv.lenhLuc || 0);
            if (dv.mucTieuTq && dv.mucTieuTq.kieu === "ct" && dv.mucTieuTq.ctId === ctId) dv.mucTieuTq = null;
          }
        }
        return true;
      }
      const ma = kq && kq.ma, bay = Date.now();
      if (ma === "xa_qua") {
        const lan = (soXaQua.get(key) || 0) + 1; soXaQua.set(key, lan);
        const conDi = ids.some(id => { const dv = dvMinh(id); return dv && dv.mucTieuTq && dv.mucTieuTq.kieu === "ct" && dv.mucTieuTq.ctId === ctId && dv.duong && dv.duong.length; });
        if (conDi || lan < 2) { henThuCt.set(ctId, bay + 700); return false; }
        soXaQua.delete(key);
        for (const id of ids) { const dv = dvMinh(id); if (dv && dv.mucTieuTq && dv.mucTieuTq.kieu === "ct" && dv.mucTieuTq.ctId === ctId) dv.mucTieuTq = null; }
        if (tuBe) baoGoiY("🚧 Ở xa quá · đưa tới gần rồi đánh");
        return false;
      }
      soXaQua.delete(key); henThuCt.delete(ctId);
      tuChoiCt.set(ctId, bay + (ma === "dang_tran" ? 2000 : BO_QUA_MS));
      for (const id of ids) dungNeuTuDong(dvMinh(id), "ct", ctId);
      if (tuBe) {
        const c = ctCua(-ctId), chu = c ? c.chu : "bạn", tenC = c ? tenCt(c) : "công trình";
        baoGoiY(ma === "bao_ho" ? "🛡️ " + chu + " vắng mặt · làng đang có vòng sáng bảo hộ"
          : ma === "dang_tran" ? "⚔️ " + tenC + " đang giao chiến với bạn khác"
          : ma === "khong_danh" ? "❌ Chưa đánh được " + tenC
          : "❌ " + ((kq && kq.lyDo) || "Không đánh được"));
      }
      return false;
    }).catch(() => false);
  }
  // đang chọn lính hoặc Thủ lĩnh + chạm người của bé khác -> lệnh Đánh
  function chamBan(h, chonH) {
    let ds = (o.quanDs ? o.quanDs() : []).map(x => x.dv).filter(dv => { const cs = csLinh(dv); return cs && cs.nhipDanh > 0; });
    let chiTl = false;
    if (!ds.length && chonH && chonH.vaiTro === "thu_linh") {
      const tl = tlSanSang();
      if (!tl) { baoGoiY("⏳ Thủ lĩnh đang nghỉ ở Lều, chờ hồi phục nhé."); return true; }
      ds = [tl];
      chiTl = true;
    }
    if (!ds.length || !h || !h.dv || !h.dv.laBan) return false;
    const b = [...(vung.dsDvBan ? vung.dsDvBan() : [])].includes(h.dv) ? h.dv : null;
    if (!b || b.idBan == null || b.chet || (mayChu.cungDoi && mayChu.cungDoi(tenMinh, b.chu))) return false;
    const bay = Date.now(), cachO = D.cachO == null ? 2 : D.cachO;
    tuChoi.delete(b.idBan); henThu.delete(b.idBan); soXaQua.delete("ban:" + b.idBan);
    const { choRut, giuTrongTran } = chuanBiLenhDanh(ds, b.idBan);
    const dsBan = (vung.dsDvBan ? vung.dsDvBan() : []).filter(d => d.idBan != null && !d.chet && !(mayChu.cungDoi && mayChu.cungDoi(tenMinh, d.chu)) && thayDv(d));
    const tranhO = gomTranhO(null), guiNgay = [];
    let mucBao = b, soDi = 0, soGiu = 0;
    for (const dv of ds) {
      if (dv.vaiTro === "thu_linh") dv._gocBaoVe = { x: b.x, z: b.z };
      if (giuTrongTran.has(dv.idMayChu)) { soGiu++; continue; }
      const tam = tamDanhLinh(dv), tn = tamNhinLinh(dv), kc = Math.hypot(dv.x - b.x, dv.z - b.z);
      let chon = b;
      let kq = BD && BD.timDuongDanh ? BD.timDuongDanh(lang, { x: dv.x, z: dv.z }, { x: b.x, z: b.z }, Math.max(1.5, tam - 0.1), { chu: tenMinh, tranhO, batBuocDi: false }) : { taiCho: false, dich: { x: Math.floor(b.x), y: Math.floor(b.z) } };
      if (!kq) {
        if (kc <= tam + 0.45) kq = { taiCho: true, kc };
        else if (BD && BD.timDuongDanh) kq = BD.timDuongDanh(lang, { x: dv.x, z: dv.z }, { x: b.x, z: b.z }, Math.max(tam + 2, tn), { chu: tenMinh, tranhO, batBuocDi: false });
      }
      if (!kq && !mayChu.laThachDau && kc <= tn + cachO) kq = { taiCho: true, kc };
      if (!kq) {
        // Mục tiêu bấm vào bị bít kín đường -> tự tìm đối thủ khác trong tầm nhìn đi tới được
        const phuDs = dsBan.filter(d => d.idBan !== b.idBan && Math.hypot(d.x - dv.x, d.z - dv.z) <= tn + cachO).sort((x, z) => Math.hypot(x.x - dv.x, x.z - dv.z) - Math.hypot(z.x - dv.x, z.z - dv.z));
        for (const d of phuDs) {
          const k2 = BD && BD.timDuongDanh ? BD.timDuongDanh(lang, { x: dv.x, z: dv.z }, { x: d.x, z: d.z }, Math.max(1.5, tam - 0.1), { chu: tenMinh, tranhO, batBuocDi: false }) : null;
          if (k2) { chon = d; kq = k2; mucBao = d; break; }
        }
      }
      if (!kq) continue;
      dv.mucTieuTq = { kieu: "ban", idBan: chon.idBan, tuBe: chon === b, han: bay + 60000, lenhLuc: dv.lenhLuc || 0 };
      if (kq.dich) tranhO.add(kq.dich.y * lang.W + kq.dich.x);
      if (!kq.taiCho && kq.dich) {
        dv._dichTq = { x: kq.dich.x, y: kq.dich.y };
        if (lang.lenhDi(dv, dv._dichTq, false, kq.duong)) soDi++;
      }
      if ((kc <= tn + cachO && chon === b) || (chon !== b && Math.hypot(dv.x - chon.x, dv.z - chon.z) <= tn + cachO) || kq.taiCho) {
        if (Number.isInteger(dv.idMayChu)) guiNgay.push({ id: dv.idMayChu, idBan: chon.idBan, tuBe: chon === b, lenhLuc: dv.lenhLuc });
      }
    }
    if (!soDi && !guiNgay.length && !soGiu) { baoGoiY("🚧 Không có đường tới đối thủ hoặc đối thủ khác trong tầm nhìn."); return true; }
    if (guiNgay.length) {
      const theoB = new Map();
      for (const g of guiNgay) { if (!theoB.has(g.idBan)) theoB.set(g.idBan, { tuBe: g.tuBe, muc: [] }); theoB.get(g.idBan).muc.push(g); }
      choRut.then(() => {
        for (const [idBan, info] of theoB) {
          const ids = info.muc.filter(m => { const dv = dvMinh(m.id); return dv && dv.mau !== 0 && dv.lenhLuc === m.lenhLuc; }).map(m => m.id);
          if (!ids.length) continue;
          guiDanh(ids, idBan, info.tuBe).then(ok => {
            if (ok) baoGoiY(chiTl ? ("⚔️ 👑 Thủ lĩnh · đánh " + mucBao.ten) : ("⚔️ 🪖 " + ids.length + " lính · đánh " + mucBao.ten));
          });
        }
      });
    }
    if (!guiNgay.length && soDi) baoGoiY(chiTl ? ("⚔️ 👑 Thủ lĩnh · tiến đánh " + mucBao.ten) : ("⚔️ 🪖 " + soDi + " lính · tiến đánh " + mucBao.ten));
    else if (!guiNgay.length && !soDi && soGiu) baoGoiY(chiTl ? ("⚔️ 👑 Thủ lĩnh · chuyển mục tiêu sang " + b.ten) : ("⚔️ 🪖 " + soGiu + " lính · chuyển mục tiêu sang " + b.ten));
    return true;
  }
  // TC_D12C4d2 + TC_DV2: đang chọn lính (hoặc Thủ lĩnh ở Thách đấu) + chạm công trình của bé khác -> lệnh Đánh công trình (mayChu.tqDanhCt)
  function chamCtBan(c, chonH) {
    if (!ctCoBan(c)) return false;
    let ds = (o.quanDs ? o.quanDs() : []).map(x => x.dv).filter(dv => { const cs = csLinh(dv); return cs && cs.nhipDanh > 0; });
    let chiTl = false;
    if (!ds.length && mayChu.laThachDau && chonH && chonH.vaiTro === "thu_linh") {
      const tl = tlSanSang();
      if (!tl) { baoGoiY("⏳ Thủ lĩnh đang nghỉ ở Lều, chờ hồi phục nhé."); return true; }
      ds = [tl];
      chiTl = true;
    }
    if (!ds.length) return false;
    const bay = Date.now(), p = tamCt(c);
    tuChoiCt.delete(c.id); henThuCt.delete(c.id); soXaQua.delete("ct:" + c.id);
    const { choRut, giuTrongTran } = chuanBiLenhDanh(ds, -c.id);
    const tranhO = gomTranhO(null), guiNgay = [];
    let soDi = 0, soGiu = 0;
    for (const dv of ds) {
      if (dv.vaiTro === "thu_linh") dv._gocBaoVe = { x: p.x, z: p.z };
      if (giuTrongTran.has(dv.idMayChu)) { soGiu++; continue; }
      const tam = tamDanhLinh(dv), tn = tamNhinLinh(dv), kc = kcToi(p, dv.x, dv.z);
      let kq = BD && BD.timDuongDanh ? BD.timDuongDanh(lang, { x: dv.x, z: dv.z }, { ct: c }, Math.max(1.5, tam - 0.1), { chu: tenMinh, tranhO, batBuocDi: false }) : null;
      if (!kq) {
        if (kc <= tam + 0.45) kq = { taiCho: true, kc };
        else if (BD && BD.timDuongDanh) kq = BD.timDuongDanh(lang, { x: dv.x, z: dv.z }, { ct: c }, Math.max(tam + 2, tn), { chu: tenMinh, tranhO, batBuocDi: false });
      }
      if (!kq && kc <= tn + cachCtO) kq = { taiCho: true, kc };
      if (!kq) {
        const dKc = Math.hypot(dv.x - p.x, dv.z - p.z) || 1, r = Math.max(c.rong, c.sau) / 2 + 0.8;
        const ox = Math.floor(p.x + (dv.x - p.x) / dKc * r), oy = Math.floor(p.z + (dv.z - p.z) / dKc * r);
        kq = { taiCho: false, dich: { x: ox, y: oy }, duong: null };
      }
      dv.mucTieuTq = { kieu: "ct", ctId: c.id, tuBe: true, han: bay + 60000, lenhLuc: dv.lenhLuc || 0 };
      if (kq.dich) tranhO.add(kq.dich.y * lang.W + kq.dich.x);
      if (!kq.taiCho && kq.dich) {
        dv._dichTq = { x: kq.dich.x, y: kq.dich.y };
        if (lang.lenhDi(dv, dv._dichTq, false, kq.duong)) soDi++;
      }
      if ((kc <= tn + cachCtO || kq.taiCho) && Number.isInteger(dv.idMayChu)) guiNgay.push({ id: dv.idMayChu, lenhLuc: dv.lenhLuc });
    }
    if (guiNgay.length) {
      choRut.then(() => {
        const ids = guiNgay.filter(m => { const dv = dvMinh(m.id); return dv && dv.mau !== 0 && dv.lenhLuc === m.lenhLuc; }).map(m => m.id);
        if (!ids.length) return;
        guiDanhCt(ids, c.id, true).then(ok => {
          if (ok) baoGoiY(chiTl ? ("⚔️ 👑 Thủ lĩnh · đánh " + tenCt(c)) : ("⚔️ 🪖 " + ids.length + " lính · đánh " + tenCt(c)));
        });
      });
    }
    if (!guiNgay.length && soDi) baoGoiY(chiTl ? ("⚔️ 👑 Thủ lĩnh · tiến đánh " + tenCt(c)) : ("⚔️ 🪖 " + soDi + " lính · tiến đánh " + tenCt(c)));
    else if (!guiNgay.length && !soDi && soGiu) baoGoiY(chiTl ? ("⚔️ 👑 Thủ lĩnh · chuyển mục tiêu sang " + tenCt(c)) : ("⚔️ 🪖 " + soGiu + " lính · chuyển mục tiêu sang " + tenCt(c)));
    return true;
  }

  // ---------- quét: tự vào trận, gác, tiến đánh, gỡ kẹt & tự đổi mục tiêu ----------
  function quet() {
    const bay = Date.now(), cachO = D.cachO == null ? 2 : D.cachO;
    for (const [dvId, m] of boQuaRieng) {
      for (const [k, han] of m) if (han <= bay) m.delete(k);
      if (!m.size) boQuaRieng.delete(dvId);
    }
    const ranh = dv => {
      if (!Number.isInteger(dv.idMayChu) || dv.mau === 0 || trongTranNao(dv.idMayChu)) return false;
      if ((boQua.get(dv.id) || 0) > bay) return false;
      if (o.quaiBd && o.quaiBd.moc && o.quaiBd.moc.doi && o.quaiBd.moc.doi().some(f => f.linh.some(l => l.id === dv.idMayChu))) return false; // đang đánh quái
      const cs = csLinh(dv); return !!(cs && cs.nhipDanh > 0);
    };
    const tl = tlSanSang();
    const gocBaoVeTl = () => {
      if (!tl) return null;
      if (tl._gocBaoVe) return tl._gocBaoVe;
      const leu = lang.congTrinh.find(c => c.cuaMinh && c.loai === "leu" && c.xong && c.hongLuc == null);
      tl._gocBaoVe = leu ? { x: leu.x + 1, z: leu.y + 3 } : { x: tl.x, z: tl.z };
      return tl._gocBaoVe;
    };
    const tlCoTheTuVao = tl && !trongTranNao(tl.idMayChu) && (boQua.get(tl.id) || 0) <= bay && !(tl.duong && tl.duong.length && !tl.mucTieuTq)
      && !(o.quaiBd && o.quaiBd.moc && o.quaiBd.moc.dangBanTl && o.quaiBd.moc.dangBanTl());
    const maxDuoiTl = tl ? (((cauHinh.quan && cauHinh.quan.duoiToiDa) || 6) + tamNhinLinh(tl)) : 12;
    const tranhO = gomTranhO(null);
    // 1. trận có người của bé: lính rảnh + Thủ lĩnh rảnh trong tầm nhìn & tới được thì vào bên mình (cả Thách đấu & Thung Lũng)
    for (const T of tran.values()) {
      if (T.xong || !T.ben || (T.henVao || 0) > bay) continue;
      const dich = T.td.ds().filter(u => u.ben !== T.ben && u.song);
      if (!dich.length) continue;
      const mucT = dich.map(u => viTri(u.id)).filter(Boolean);
      const vaoNgay = [];
      for (const dv of linhMinh()) {
        if (!ranh(dv) || (dv.duong.length && dv.lenhKieu !== "tien_danh") || dv.lenhKieu === "giu") continue;
        if (coBoQua(dv.id, "t:" + T.rec.id, bay)) continue;
        const tn = tamNhinLinh(dv), pT = mucT[0] || { x: T.rec.x, z: T.rec.z };
        if (Math.hypot(dv.x - pT.x, dv.z - pT.z) > tn + 1.5) continue;
        const kt = kiemKetVaTimDuong(dv, pT, "t:" + T.rec.id, Math.max(1.6, tamDanhLinh(dv) - 0.1), tranhO, bay, !!(pT && pT.ct));
        if (kt.khongDuong || kt.ketCung) { datBoQua(dv.id, "t:" + T.rec.id, bay + 5000); continue; }
        vaoNgay.push(dv);
      }
      if (tlCoTheTuVao && !coBoQua(tl.id, "t:" + T.rec.id, bay)) {
        const tnTl = tamNhinLinh(tl), pT = mucT[0] || { x: T.rec.x, z: T.rec.z };
        const goc = gocBaoVeTl();
        const trongDayXich = !mayChu.laThachDau || !!tl.mucTieuTq || !goc || Math.hypot(pT.x - goc.x, pT.z - goc.z) <= maxDuoiTl;
        if (trongDayXich && Math.hypot(tl.x - pT.x, tl.z - pT.z) <= tnTl + 1.5) {
          const ktTl = kiemKetVaTimDuong(tl, pT, "t:" + T.rec.id, 1.9, tranhO, bay, !!(pT && pT.ct));
          if (ktTl.khongDuong || ktTl.ketCung) datBoQua(tl.id, "t:" + T.rec.id, bay + 5000);
          else vaoNgay.push(tl);
        }
      }
      if (!vaoNgay.length) continue;
      T.henVao = bay + 2000;
      Promise.resolve(mayChu.tqVao(ten, T.rec.id, vaoNgay.map(dv => dv.idMayChu))).then(kq => {
        if (kq && kq.ok) {
          nhan(kq.tran);
          for (const dv of vaoNgay) T.lenh.set(dv.idMayChu, dv.lenhLuc || 0);
          if (kq.so) {
            const coTl = vaoNgay.some(dv => dv.vaiTro === "thu_linh");
            const soL = vaoNgay.filter(dv => dv.vaiTro !== "thu_linh").length;
            baoGoiY(soL ? ("🛡️ 🪖 " + soL + (coTl ? " lính + Thủ lĩnh" : " lính") + " · vào trận") : "🛡️ 👑 Thủ lĩnh · vào trận bảo vệ");
          }
        }
      }).catch(() => null);
    }
    // 2. mục tiêu địch trong tầm (TC_DV2, cả Thung Lũng & Thách đấu):
    //    lính (rảnh / Gác / Tiến đánh / Giữ chỗ trong tầm đánh / lệnh bấm) tự đánh quân địch trước, công trình địch sau;
    //    Thủ lĩnh (lệnh bấm đánh hoặc tự bảo vệ ở Thách đấu).
    const dsBan = (vung.dsDvBan ? vung.dsDvBan() : []).filter(d => d.idBan != null && !d.chet && !(mayChu.cungDoi && mayChu.cungDoi(tenMinh, d.chu)) && (tuChoi.get(d.idBan) || 0) <= bay && thayDv(d));
    const dsCtBan = lang.congTrinh.filter(c => ctCoBan(c) && (tuChoiCt.get(c.id) || 0) <= bay);
    const theoDich = new Map(), theoCt = new Map();
    const dsDonViQuet = linhMinh().filter(dv => ranh(dv));
    if (tlCoTheTuVao) dsDonViQuet.push(tl);
    let tlCoDich = false;
    for (const dv of dsDonViQuet) {
      const laTl = dv.vaiTro === "thu_linh";
      if (dv.mucTieuTq && dv.mucTieuTq.lenhLuc != null && (dv.lenhLuc || 0) !== dv.mucTieuTq.lenhLuc) dv.mucTieuTq = null;
      const mucBan = dv.mucTieuTq && dv.mucTieuTq.kieu !== "ct" ? dsBan.find(d => d.idBan === dv.mucTieuTq.idBan) || null : null;
      const mucCt = dv.mucTieuTq && dv.mucTieuTq.kieu === "ct"
        ? dsCtBan.find(c => c.id === dv.mucTieuTq.ctId && (dv.mucTieuTq.tuBe || thayCt(c))) || null
        : null;
      if (dv.mucTieuTq && (mucBan || mucCt) && dv.duong && dv.duong.length) dv.mucTieuTq.han = Math.max(dv.mucTieuTq.han || 0, bay + 15000);
      if (dv.mucTieuTq && (dv.mucTieuTq.han <= bay || (!mucBan && !mucCt))) dv.mucTieuTq = null;
      const coMucBan = !!(dv.mucTieuTq && dv.mucTieuTq.kieu !== "ct" && mucBan);
      const coMucCt = !!(dv.mucTieuTq && dv.mucTieuTq.kieu === "ct" && mucCt);
      const coMuc = coMucBan || coMucCt;
      if (laTl) {
        const tuDongTl = mayChu.laThachDau && !(dv.duong && dv.duong.length);
        if (!coMuc && !tuDongTl) continue;
      } else {
        const dangRanh = !(dv.duong && dv.duong.length) && dv.lenhKieu !== "giu" && dv.lenhKieu !== "theo";
        const tuTim = coMuc || dv.lenhKieu === "gac" || dv.lenhKieu === "tien_danh" || dangRanh;
        if (!tuTim && dv.lenhKieu !== "giu") continue;
        if (!coMuc && dv.lenhKieu === "gac" && dv.duong.length) continue; // chỉ chờ tới chỗ gác khi chưa có lệnh bấm đánh
      }
      const tn = tamNhinLinh(dv), tamD = tamDanhLinh(dv), cs = dv.laLinh ? csLinh(dv) : null;
      const gocTl = laTl ? gocBaoVeTl() : null;
      const g = laTl ? dv : (dv.lenhKieu === "gac" ? (dv.lenhDen ? { x: dv.lenhDen.x + 0.5, z: dv.lenhDen.y + 0.5 } : dv) : dv);
      const xa = laTl ? tn : (dv.lenhKieu === "giu" ? tamD : dv.lenhKieu === "gac" ? GAC : tn);
      // 2a) Nếu bé chủ động bấm đánh một công trình cụ thể: bám đúng công trình đó trước
      if (coMucCt && dv.mucTieuTq.tuBe) {
        const c = mucCt, pc = tamCt(c), kcC = kcToi(pc, dv.x, dv.z);
        if (kcC <= Math.max(tamD, Math.min(tn + cachCtO, tamD + 0.4))) {
          if (!theoCt.has(c.id)) theoCt.set(c.id, []);
          theoCt.get(c.id).push(dv);
          continue;
        }
        const ktC = kiemKetVaTimDuong(dv, pc, "ct:" + c.id, Math.max(1.5, tamD - 0.1), tranhO, bay, true);
        if (ktC.khongDuong || ktC.ketCung) {
          datBoQua(dv.id, "ct:" + c.id, bay + 8000);
          dv.mucTieuTq = null;
        } else if (ktC.taiCho) {
          if (!theoCt.has(c.id)) theoCt.set(c.id, []);
          theoCt.get(c.id).push(dv);
          continue;
        } else if (ktC.kq && ktC.kq.dich) {
          tranhO.add(ktC.kq.dich.y * lang.W + ktC.kq.dich.x);
          if (ktC.canDi) { dv._dichTq = { x: ktC.kq.dich.x, y: ktC.kq.dich.y }; lang.lenhDi(dv, dv._dichTq, false, ktC.kq.duong); }
          continue;
        } else if (ktC.dangDiTot) {
          continue;
        }
      }
      // 2b) Ưu tiên quân địch trước (trừ xe phá cửa khi không có lệnh bấm tay vào quân)
      let daXuLy = false;
      if (coMucBan || !(cs && cs.chiDanhCongTrinh)) {
        const dsUngVien = dsBan.filter(b => {
          if (coBoQua(dv.id, "ban:" + b.idBan, bay)) return false;
          if (coMucBan && b.idBan === dv.mucTieuTq.idBan) return true;
          if (laTl && gocTl && Math.hypot(b.x - gocTl.x, b.z - gocTl.z) > maxDuoiTl) return false;
          return Math.hypot(b.x - g.x, b.z - g.z) <= xa;
        }).sort((a, z) => {
          const am = coMucBan && a.idBan === dv.mucTieuTq.idBan ? -1000 : 0;
          const zm = coMucBan && z.idBan === dv.mucTieuTq.idBan ? -1000 : 0;
          return (Math.hypot(a.x - dv.x, a.z - dv.z) + am) - (Math.hypot(z.x - dv.x, z.z - dv.z) + zm);
        });
        if (dsUngVien.length) {
          if (laTl) tlCoDich = true;
          let chonDich = null, daDatDuong = false;
          for (const b of dsUngVien) {
            const kc = Math.hypot(b.x - dv.x, b.z - dv.z);
            if (!laTl && dv.lenhKieu === "giu") { if (kc <= tamD) { chonDich = b; break; } continue; }
            if (kc <= Math.max(tamD, Math.min(tn + cachO, tamD + 0.4))) { chonDich = b; break; }
            const kt = kiemKetVaTimDuong(dv, { x: b.x, z: b.z }, "ban:" + b.idBan, Math.max(1.5, tamD - 0.1), tranhO, bay, false);
            if (kt.khongDuong || kt.ketCung) {
              datBoQua(dv.id, "ban:" + b.idBan, bay + 8000);
              if (coMucBan && dv.mucTieuTq.idBan === b.idBan) dv.mucTieuTq = null;
              continue; // Đối thủ bị kẹt / không có đường -> tự tìm đối thủ kế tiếp trong tầm nhìn
            }
            if (kt.taiCho) { chonDich = b; break; }
            if (kt.dangDiTot) { daDatDuong = true; break; }
            if (kt.kq && kt.kq.dich) {
              tranhO.add(kt.kq.dich.y * lang.W + kt.kq.dich.x);
              daDatDuong = true;
              if (kt.canDi) {
                dv._dichTq = { x: kt.kq.dich.x, y: kt.kq.dich.y };
                lang.lenhDi(dv, dv._dichTq, false, kt.kq.duong);
                if (!coMucBan) dv.mucTieuTq = { kieu: "ban", idBan: b.idBan, tuBe: false, han: bay + 10000, lenhLuc: dv.lenhLuc || 0 };
              }
            }
            break;
          }
          // Thung Lũng gốc (!laThachDau): lính đang Gác gặp địch trong tầm nhưng đứng sau hàng cây/hốc không có đối thủ nào khác tới được -> vẫn nổ trận Gác như TC_D12C4d1
          if (!laTl && !chonDich && !daDatDuong && !mayChu.laThachDau && dv.lenhKieu === "gac") {
            const bGac = dsUngVien.find(b => Math.hypot(b.x - dv.x, b.z - dv.z) <= tn + cachO);
            if (bGac) {
              const mBq = boQuaRieng.get(dv.id);
              if (mBq) mBq.delete("ban:" + bGac.idBan);
              chonDich = bGac;
            }
          }
          if (chonDich) {
            if (!theoDich.has(chonDich.idBan)) theoDich.set(chonDich.idBan, []);
            theoDich.get(chonDich.idBan).push(dv);
            daXuLy = true;
          } else if (daDatDuong) {
            daXuLy = true;
          }
        }
      }
      if (daXuLy || laTl || !dsCtBan.length) continue;
      // 2c) TC_DV2: không có quân địch trong tầm -> tự đánh công trình địch hợp lệ trong tầm nhìn (tôn trọng Giữ chỗ / Gác / bảo hộ)
      const dsUngVienCt = dsCtBan.filter(c => {
        if (coBoQua(dv.id, "ct:" + c.id, bay)) return false;
        if (coMucCt && c.id === dv.mucTieuTq.ctId) return true;
        if (!thayCt(c)) return false;
        return kcToi(tamCt(c), g.x, g.z) <= xa;
      }).sort((a, z) => {
        const am = coMucCt && a.id === dv.mucTieuTq.ctId ? -1000 : 0;
        const zm = coMucCt && z.id === dv.mucTieuTq.ctId ? -1000 : 0;
        return (kcToi(tamCt(a), dv.x, dv.z) + am) - (kcToi(tamCt(z), dv.x, dv.z) + zm);
      });
      if (!dsUngVienCt.length) continue;
      let chonCt = null;
      for (const c of dsUngVienCt) {
        const pc = tamCt(c), kc = kcToi(pc, dv.x, dv.z);
        if (dv.lenhKieu === "giu") { if (kc <= tamD) { chonCt = c; break; } continue; }
        if (kc <= Math.max(tamD, Math.min(tn + cachCtO, tamD + 0.4))) { chonCt = c; break; }
        const kt = kiemKetVaTimDuong(dv, pc, "ct:" + c.id, Math.max(1.5, tamD - 0.1), tranhO, bay, true);
        if (kt.khongDuong || kt.ketCung) {
          datBoQua(dv.id, "ct:" + c.id, bay + 8000);
          if (coMucCt && dv.mucTieuTq.ctId === c.id) dv.mucTieuTq = null;
          continue;
        }
        if (kt.taiCho) { chonCt = c; break; }
        if (kt.dangDiTot) break;
        if (kt.kq && kt.kq.dich) {
          tranhO.add(kt.kq.dich.y * lang.W + kt.kq.dich.x);
          if (kt.canDi) {
            dv._dichTq = { x: kt.kq.dich.x, y: kt.kq.dich.y };
            lang.lenhDi(dv, dv._dichTq, false, kt.kq.duong);
            if (!coMucCt) dv.mucTieuTq = { kieu: "ct", ctId: c.id, tuBe: false, han: bay + 10000, lenhLuc: dv.lenhLuc || 0 };
          }
        }
        break;
      }
      if (!chonCt) continue;
      if (!theoCt.has(chonCt.id)) theoCt.set(chonCt.id, []);
      theoCt.get(chonCt.id).push(dv);
    }
    if (mayChu.laThachDau && tlCoTheTuVao && !tlCoDich && !tl.mucTieuTq && !(tl.duong && tl.duong.length)) {
      const goc = gocBaoVeTl();
      if (goc && Math.hypot(tl.x - goc.x, tl.z - goc.z) > maxDuoiTl) {
        const kqVe = BD && BD.timDuongDanh ? BD.timDuongDanh(lang, { x: tl.x, z: tl.z }, { x: goc.x, z: goc.z }, 2.0, { chu: tenMinh, batBuocDi: true }) : null;
        if (kqVe && !kqVe.taiCho && kqVe.dich) {
          tl._dichTq = { x: kqVe.dich.x, y: kqVe.dich.y };
          lang.lenhDi(tl, tl._dichTq, false, kqVe.duong);
        }
      }
    }
    for (const [idBan, ds] of theoDich) {
      if ((henThu.get(idBan) || 0) > bay) continue;
      const tuBe = ds.some(d => d.mucTieuTq && d.mucTieuTq.kieu !== "ct" && d.mucTieuTq.tuBe && d.mucTieuTq.idBan === idBan);
      guiDanh(ds.map(dv => dv.idMayChu), idBan, tuBe).then(ok => {
        if (ok) {
          const coTl = ds.some(d => d.vaiTro === "thu_linh");
          const soL = ds.filter(d => d.vaiTro !== "thu_linh").length;
          const tenGoc = ds[0].vaiTro === "thu_linh" ? "Thủ lĩnh" : ds[0].ten.split(" ")[0];
          const nhan = !soL ? "⚔️ 👑 Thủ lĩnh · đánh địch"
            : (ds[0].lenhKieu === "gac" ? "🛡️ Gác · " : "⚔️ ") + "🪖 " + soL + (coTl ? " lính + Thủ lĩnh" : " lính") + " · đánh " + tenGoc;
          baoGoiY(nhan);
        }
      });
    }
    for (const [ctId, ds] of theoCt) {
      if ((henThuCt.get(ctId) || 0) > bay) continue;
      const tuBe = ds.some(d => d.mucTieuTq && d.mucTieuTq.kieu === "ct" && d.mucTieuTq.tuBe && d.mucTieuTq.ctId === ctId);
      const c = ctCua(-ctId);
      guiDanhCt(ds.map(dv => dv.idMayChu), ctId, tuBe).then(ok => {
        if (ok) {
          const tenC = c ? tenCt(c) : "công trình";
          baoGoiY((ds[0].lenhKieu === "gac" ? "🛡️ Gác · " : "⚔️ ") + "🪖 " + ds.length + " lính · đánh " + tenC);
        }
      });
    }
  }
  const thayDv = d => (vung.suong ? vung.suong.muc(Math.floor(d.x), Math.floor(d.z)) === window.KC_DT_BAN_DO.SANG : true);

  // ---------- TC_D12C4e: mũi tên bay khi người đánh xa (cung binh: tầm ≥ 2,5 ô) đánh trong trận ----------
  // Lõi trận trừ máu ngay lúc đòn (sự kiện "danh"); tên bay ngắn (0,15-0,5 giây) từ người bắn tới mục tiêu, cả đòn trượt (tên cắm đất cạnh).
  let muiTen = null, soTenBay = 0;
  function banTen(T, e, a, d) {
    if (ctx.nghiVe || ctx.chayNen || !o.diaHinh) return;
    const tv = T.rec.tv.find(x => x.id === e.tu);
    if (!tv || tv.ct || tv.loai === "thu_linh" || tv.loai === "nong_dan") return; // trụ: dt3d_tru.js tự vẽ; Thủ lĩnh / nông dân không bắn tên
    const cs = QV.chiSo(tv.loai, tv.bienThe);
    if (!cs || !(cs.tam >= 2.5)) return;
    const dich = d;
    if (!thayDv(a) && !thayDv(dich)) return;
    if (!muiTen) muiTen = taoMuiTenBay(ctx);
    const g = Math.atan2(dich.x - a.x, dich.z - a.z), dh = o.diaHinh.doCaoDi;
    const tu = { x: a.x + Math.sin(g) * 0.3, y: dh(a.x, a.z) + 0.85, z: a.z + Math.cos(g) * 0.3 };
    const lech = e.trung ? 0 : 0.6; // trượt: cắm đất cạnh mục tiêu
    const den = { x: dich.x + lech * Math.cos(g), y: dh(dich.x, dich.z) + (e.trung ? (d.ct ? 0.9 : 0.6) : 0.05), z: dich.z - lech * Math.sin(g) };
    const kc = Math.hypot(den.x - tu.x, den.z - tu.z);
    const DQ = Q.danhQuai || {}; // tốc độ + vòng cung tên dùng chung với lính đánh quái (Quản trị › 🪖 Quân)
    muiTen.ban(tu, den, Math.max(0.15, Math.min(0.5, kc / (DQ.tenOMoiGiay || 10))), DQ.tenVong); soTenBay++;
  }

  // ---------- mỗi khung ----------
  function chonDichTrongTran(T, u, px, pz) {
    const dichId = T.dich.get(u.id);
    const uDich = dichId != null ? T.td.ds().find(x => x.id === dichId && x.song && x.ben !== u.ben) : null;
    if (uDich) {
      const vd = viTri(uDich.id);
      if (vd) return { id: uDich.id, p: vd.ct ? vd : { x: vd.x, z: vd.z }, ct: !!vd.ct };
    }
    let tot = null, minKc = Infinity;
    for (const o2 of T.td.ds()) {
      if (!o2.song || o2.ben === u.ben) continue;
      const vo = viTri(o2.id);
      if (!vo) continue;
      const po = vo.ct ? vo : { x: vo.x, z: vo.z };
      const d = kcToi(po, px, pz);
      if (d < minKc) { minKc = d; tot = { id: o2.id, p: po, ct: !!vo.ct }; }
    }
    return tot || { id: null, p: { x: T.rec.x, z: T.rec.z }, ct: false };
  }
  function moiKhung(dt) {
    const bay = Date.now();
    for (const [id, han] of daChetBan) {
      if (bay >= han) daChetBan.delete(id);
      else if (vung.dvBan && vung.dvBan(id) && vung.boDvBan) vung.boDvBan(id);
    }
    if (bay >= henXem) { henXem = bay + (tran.size ? XEM_MS : XEM_MS * 2); xem(); }
    if (bay >= henQuet) { henQuet = bay + 250; if (!ctx.chayNen) quet(); }
    const t = gio();
    dsThanh = []; // TC_D12C4e: người đang trong trận -> thanh máu trên đầu (dt3d_chon_quan.js): địch đỏ, mình xanh
    const hMinh = new Map(QV.dsHinh().map(h => [h.dv, h]));
    const hT = hTlMinh();
    if (hT && hT.dv) hMinh.set(hT.dv, hT);
    const tranhO = gomTranhO(null);
    for (const T of tran.values()) {
      if (T.xong) continue;
      for (const e of T.td.chayToi(t)) {
        if (e.kieu === "danh") {
          T.dich.set(e.tu, e.den);
          if (!T.dich.has(e.den)) T.dich.set(e.den, e.tu);
          const a = viTri(e.tu), d = viTri(e.den);
          if (a) a.nhatTq = (a.nhatTq || 0) + 1;
          const tvA = T.rec.tv.find(x => x.id === e.tu);
          const csA = a && tvA && !tvA.ct && tvA.loai !== "thu_linh" && tvA.loai !== "nong_dan" ? QV.chiSo(tvA.loai, tvA.bienThe) : null;
          if (a && d && o.am && !ctx.nghiVe && ((a.cuaMinh || !a.laBan) || thayDv(a))) {
            if (!(csA && csA.tam >= 2.5) && o.am.chem) o.am.chem(0, 0.12);
            if (e.trung) o.am.trung(0, false, 0.1); else o.am.ne && o.am.ne(0);
          }
          if (a && d) banTen(T, e, a, d); // TC_D12C4e: cung binh bắn mũi tên bay
        } else if (e.kieu === "phep") {
          if (T.ben && e.ben && e.ben !== T.ben) {
            const doi = T.ben === "a" ? T.rec.benB : T.rec.benA;
            const tenP = e.loai === "hoi_mau" ? "hồi máu"
              : e.loai === "tang_thu" ? "tăng phòng thủ"
                : e.loai === "sat_thuong" ? "giáng đòn phép"
                  : "tăng sức đánh";
            baoGoiY("✨ " + doi + " tung phép " + tenP + "!");
          }
        } else if (e.kieu === "het") het(T, e.id, false);
        else if (e.kieu === "ket") { ketThuc(T); break; }
      }
      if (T.xong) continue;
      // vẽ: người của bé tới gần địch (vây quanh, gỡ kẹt) rồi đánh; người của bé khác quay về & giữ trạng thái đánh địch
      for (const u of T.td.ds()) {
        if (!u.song) continue;
        if (u.ct) { const c = ctCua(u.id); if (c && c.hongLuc == null) c.mau = u.hp; continue; } // TC_D12C4d2: thanh máu / lửa cháy theo trận
        if (u.chu === tenMinh) {
          const dv = dvMinh(u.id); if (!dv) continue;
          dv.mau = u.hp;
          { const h = hMinh.get(dv); if (h) dsThanh.push({ h, hp: u.hp, toiDa: u.toiDa, dich: false }); }
          if (dangRut.has(u.id)) continue; // TC_DV2: đang rút trận cũ để đánh mục tiêu mới -> không kéo quay lại
          // LỆNH CỦA BÉ ƯU TIÊN SỐ 1: bé ra lệnh khác -> rời trận ngay
          if (T.lenh.has(u.id) && (dv.lenhLuc || 0) !== T.lenh.get(u.id)) {
            T.lenh.delete(u.id); boQua.set(dv.id, bay + BO_QUA_MS); datLaiKet(dv.id); dv.mucTieuTq = null;
            if (dv.trangThai === "danh") lang.thoiDanh(dv);
            Promise.resolve(mayChu.tqRut(ten, T.rec.id, [u.id])).then(kq => { if (kq && kq.ok) nhan(kq.tran); }).catch(() => null);
            continue;
          }
          const muc = chonDichTrongTran(T, u, dv.x, dv.z), p = muc.p;
          const tam = dv.laLinh ? tamDanhLinh(dv) : 2.1;
          const kc = kcToi(p, dv.x, dv.z);
          if (!dv.laLinh) {
            // Thủ lĩnh / nông dân của bé trong trận: đứng gần thì đánh ngay; xa chút có đường thì áp sát rồi đánh
            if (kc <= tam || (!dv.duong.length && (dv.henDiTq || 0) > bay)) {
              if (dv.trangThai !== "danh") lang.dungDanh(dv, p.x, p.z);
              dv.huongMuon = Math.atan2(p.x - dv.x, p.z - dv.z);
            } else if ((dv.henDiTq || 0) <= bay) {
              const kt = kiemKetVaTimDuong(dv, p, "tqd:" + T.rec.id + ":" + (muc.id || 0), 1.9, null, bay, muc.ct);
              dv.henDiTq = bay + 700;
              if (kt.kq && !kt.taiCho && kt.kq.dich) {
                if (dv.trangThai === "danh") lang.thoiDanh(dv);
                dv._dichTq = { x: kt.kq.dich.x, y: kt.kq.dich.y };
                lang.lenhDi(dv, dv._dichTq, false, kqDuong(kt));
                T.lenh.set(u.id, dv.lenhLuc || 0);
              } else {
                if (dv.trangThai !== "danh") lang.dungDanh(dv, p.x, p.z);
                dv.huongMuon = Math.atan2(p.x - dv.x, p.z - dv.z);
              }
            }
            continue;
          }
          if (kc <= tam || (dv.duong.length === 0 && kc <= tam + 0.9 && (dv.henDiTq || 0) > bay)) {
            datLaiKet(dv.id);
            if (dv.trangThai !== "danh") lang.dungDanh(dv, p.x, p.z);
            dv.huongMuon = Math.atan2(p.x - dv.x, p.z - dv.z);
          } else if ((dv.henDiTq || 0) <= bay && !(dv.duong.length === 0 && dv.trangThai === "danh" && kc <= tam + 0.5)) {
            if (dv.trangThai === "danh") lang.thoiDanh(dv);
            const kt = kiemKetVaTimDuong(dv, p, "tql:" + T.rec.id + ":" + (muc.id || 0), Math.max(1.5, tam - 0.1), tranhO, bay, muc.ct);
            dv.henDiTq = bay + 450;
            if (kt.khongDuong || kt.ketCung) {
              if (!mayChu.laThachDau || (kc <= tam + 1.4 && (!kt.khongDuong || muc.id == null))) {
                if (dv.trangThai !== "danh") lang.dungDanh(dv, p.x, p.z);
                dv.huongMuon = Math.atan2(p.x - dv.x, p.z - dv.z);
              } else {
                if (muc.id != null) datBoQua(dv.id, muc.id > 0 ? "ban:" + muc.id : "ct:" + (-muc.id), bay + 8000);
                datBoQua(dv.id, "t:" + T.rec.id, bay + 5000);
                datLaiKet(dv.id);
                Promise.resolve(mayChu.tqRut(ten, T.rec.id, [u.id])).then(kq => { if (kq && kq.ok) nhan(kq.tran); }).catch(() => null);
                continue;
              }
            } else if (kt.taiCho) {
              if (dv.trangThai !== "danh") lang.dungDanh(dv, p.x, p.z);
              dv.huongMuon = Math.atan2(p.x - dv.x, p.z - dv.z);
            } else if (kt.canDi && kt.kq && kt.kq.dich) {
              tranhO.add(kt.kq.dich.y * lang.W + kt.kq.dich.x);
              dv._dichTq = { x: kt.kq.dich.x, y: kt.kq.dich.y };
              lang.lenhDi(dv, dv._dichTq, false, kt.kq.duong);
              T.lenh.set(u.id, dv.lenhLuc || 0);
            }
          }
        } else {
          const b = banCua(u.id); if (!b) continue;
          const tvU = T.rec.tv.find(e => e.id === u.id);
          const muc = chonDichTrongTran(T, u, b.dv.x, b.dv.z);
          b.dv.mau = u.hp;
          b.dv.danhQuai = tvU && tvU.nhip > 0 ? { x: muc.p.x, z: muc.p.z } : null; // TC_DV2 đợt 2: thay_hoi_mau (nhip <= 0) đứng nhận sát thương, không vung đánh
          if (b.h) dsThanh.push({ h: b.h, hp: u.hp, toiDa: u.toiDa, dich: true }); // TC_D12C4e: người bé khác trong trận = địch, thanh đỏ
        }
      }
    }
    if (tran.size > 0 && o.quaiBd && o.quaiBd.bangMo && o.quaiBd.bangMo() && o.quaiBd.veNut) o.quaiBd.veNut();
  }
  const kqDuong = kt => (kt && kt.kq ? kt.kq.duong : null);
  ctx.moiKhung(moiKhung);

  // ---------- hỏi đáp + phép (bảng của dt3d_quai_ban_do.js, khoá "tq:<id>") ----------
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const khoa = T => "tq:" + T.rec.id;
  const tuKhoa = k => tran.get(Number(String(k).slice(3))) || null;
  const minhCon = T => !!(T && !T.xong && T.ben && T.td.ds().some(u => u.ben === T.ben && u.song) && T.td.ds().some(u => u.ben !== T.ben && u.song));
  const tamBen = (T, minh) => {
    let x = 0, z = 0, n = 0;
    for (const u of T.td.ds()) if (u.song && (u.ben === T.ben) === minh) { const p = viTri(u.id); if (p) { x += p.x; z += p.z; n++; } }
    return n ? { x: x / n, z: z / n } : { x: T.rec.x, z: T.rec.z };
  };
  function tenMinhTran(T) {
    const ta = T.td.ds().filter(u => u.song && u.ben === T.ben);
    if (T.rec.ct != null && T.ben === "b") {
      const c = ctCua(-T.rec.ct) || { loai: (ta.find(u => u.ct) || {}).lct };
      return "🧱 " + tenCt(c) + (ta.length > 1 ? " +" + (ta.length - 1) : "");
    }
    const soLinh = ta.filter(u => !u.ct && u.loai !== "nong_dan" && u.loai !== "thu_linh").length;
    if (soLinh) return "🪖 " + soLinh + " lính";
    return ta.length === 1 ? "🛡️ " + tenNguoi(ta[0]) : "🛡️ Đội " + ta.length;
  }
  function hangBang(T) {
    const song = T.td.ds().filter(u => u.song);
    const ta = song.filter(u => u.ben === T.ben), dich = song.filter(u => u.ben !== T.ben);
    const hpTa = ta.reduce((s, u) => s + Math.max(0, Math.round(u.hp)), 0);
    const toiTa = ta.reduce((s, u) => s + Math.max(1, Math.round(u.toiDa || 1)), 0);
    const hpD = dich.reduce((s, u) => s + Math.max(0, Math.round(u.hp)), 0);
    const toiD = dich.reduce((s, u) => s + Math.max(1, Math.round(u.toiDa || 1)), 0);
    const doiTen = T.ben === "a" ? T.rec.benB : T.rec.benA;
    const ctD = T.rec.ct != null && T.ben === "a" ? (ctCua(-T.rec.ct) || { loai: (dich.find(u => u.ct) || {}).lct }) : null;
    const tenD = ctD ? "🧱 " + tenCt(ctD) + " · " + doiTen : "⚔️ " + doiTen + (dich.length > 1 ? " (" + dich.length + ")" : "");
    const tenTa = tenMinhTran(T);
    return {
      khoa: khoa(T) + ":" + hpTa + ":" + hpD,
      html: '<span class="d3BtQuai"><b>' + esc(tenD) + '</b><i>❤️ ' + hpD + "/" + toiD + "</i></span>"
        + '<span class="d3BtVs">⚔️</span>'
        + '<span class="d3BtDan"><b>' + esc(tenTa) + '</b><i' + (hpTa / Math.max(1, toiTa) < 0.3 ? ' class="d3Thap"' : "") + '>❤️ ' + hpTa + "/" + toiTa + "</i></span>",
      nhan: tenTa + " vs " + doiTen,
      vao: () => {
        if (!minhCon(T)) return;
        const a = tamBen(T, true), b = tamBen(T, false);
        if (o.cam) o.cam.nhinVe((a.x + b.x) / 2, (a.z + b.z) / 2);
        if (o.quaiBd && o.quaiBd.moHoi) o.quaiBd.moHoi(khoa(T));
      },
      xem: () => {
        if (!minhCon(T)) return;
        const a = tamBen(T, true);
        if (o.cam) o.cam.nhinVe(a.x, a.z);
        const tatCa = T.td.ds().filter(u => u.ben === T.ben && u.song).map(u => dvMinh(u.id)).filter(Boolean);
        const linh = tatCa.filter(dv => dv.laLinh);
        if (linh.length && o.chonQuanDs) o.chonQuanDs(linh);
        else if (tatCa[0] && o.chonDv) o.chonDv(tatCa[0]);
      }
    };
  }
  if (o.quaiBd && o.quaiBd.themTranNgoai) o.quaiBd.themTranNgoai(() => [...tran.values()].filter(minhCon).map(hangBang));
  if (o.quaiBd && o.quaiBd.datTranQuan) o.quaiBd.datTranQuan({
    con: k => minhCon(tuKhoa(k)),
    khac: () => { for (const T of tran.values()) if (minhCon(T)) return khoa(T); return null; },
    nut: () => [...tran.values()].filter(minhCon).map(T => ({ khoa: khoa(T), tam: tamBen(T, true), dich: tamBen(T, false) })),
    canhBao: () => [...tran.values()].filter(minhCon).map(T => ({ khoa: khoa(T), ten: tenMinhTran(T) })),
    tam: k => { const T = tuKhoa(k); return T ? tamBen(T, true) : null; },
    dich: k => { const T = tuKhoa(k); return T && minhCon(T) ? tamBen(T, false) : null; },
    linh: k => { const T = tuKhoa(k); return T && minhCon(T) ? T.td.ds().filter(u => u.ben === T.ben && u.song).map(u => dvMinh(u.id)).filter(Boolean) : []; },
    // bé trả lời đúng: máy chủ kiểm câu (kc_luot_tra_loi) rồi ghi phép; chấm nhanh trên máy thì máy chủ có thể chưa ghi kịp -> thử lại
    phep: (k, hu, maLuot) => {
      const T = tuKhoa(k); if (!T || !maLuot) return;
      const lan = n => Promise.resolve(mayChu.tqPhep(ten, T.rec.id, maLuot, hu)).then(kq => {
        if (kq && kq.ok) { nhan(kq.tran); return; }
        if (kq && kq.ma === "cau" && n < 4) setTimeout(() => lan(n + 1), 1200);
      }).catch(() => null);
      lan(0);
    },
    // TC_D12C4d2: lính của bé đang đánh CÔNG TRÌNH bé khác (bên a) và công trình có câu phòng thủ -> bảng hỏi đúng câu đó;
    // máy chủ chấm (kc_dt_tq_tl), đúng thì máy chủ ghi đòn THẲNG vào công trình (dap_ct: hư ảnh 75 % / Thủ lĩnh có mặt 100 % đòn Thủ lĩnh);
    // trang chỉ diễn hình phép kiểu đòn đánh (chonPhep("sat_thuong")). Không có câu -> null (kho câu chung như C4d1).
    nguon: (k, chonPhep) => {
      const T = tuKhoa(k);
      if (!T || T.rec.ct == null || T.ben !== "a" || !T.rec.coCau || !mayChu.tqCau) return null;
      return {
        lay: () => Promise.resolve(mayChu.tqCau(ten, T.rec.id)).then(kq => (kq && kq.ok && kq.cau ? kq.cau : null)),
        cham: (cau, chon) => {
          const pc = chon == null ? null : chonPhep("sat_thuong");
          return Promise.resolve(mayChu.tqTl(ten, T.rec.id, cau.so, chon, pc && pc.hu)).then(kq => {
            if (!kq || !kq.ok) return null;
            if (kq.tran) nhan(kq.tran);
            return { dung: !!kq.dung, dapAnDung: kq.dapAnDung, phepChon: kq.dung && kq.phep ? pc : null };
          });
        }
      };
    }
  });

  return {
    chamBan, chamCtBan,
    thanh: () => dsThanh, // TC_D12C4e
    moc: {
      thanh: () => dsThanh.map(x => ({ id: x.h.dv.idMayChu != null ? x.h.dv.idMayChu : x.h.dv.idBan, chu: x.h.dv.chu, hp: x.hp, toiDa: x.toiDa, dich: x.dich })),
      tenBay: () => soTenBay,
      ds: () => [...tran.values()].map(T => ({ id: T.rec.id, benA: T.rec.benA, benB: T.rec.benB, ben: T.ben, vang: T.rec.vang, xong: T.xong, ket: T.td.ket(),
        ct: T.rec.ct == null ? null : T.rec.ct, coCau: !!T.rec.coCau,
        tv: T.td.ds().map(u => ({ id: u.id, ben: u.ben, chu: u.chu, loai: u.loai, hp: u.hp, toiDa: u.toiDa, song: u.song, roi: u.roi, ct: u.ct, lct: u.lct })), sk: T.rec.sk.length })),
      ctBan: () => lang.congTrinh.filter(c => !c.cuaMinh).map(c => ({ id: c.id, chu: c.chu, loai: c.loai, x: c.x, y: c.y, rong: c.rong, sau: c.sau, xong: !!c.xong,
        mau: c.mau == null ? null : c.mau, hongLuc: c.hongLuc == null ? null : c.hongLuc })),
      chamCt: id => { const c = lang.congTrinh.find(x => x.id === id); return c ? chamCtBan(c) : false; },
      ban: () => (vung.dsDvBan ? vung.dsDvBan() : []).filter(d => d.idBan != null).map(d => ({ id: d.idBan, chu: d.chu, loai: d.vaiTro, x: d.x, z: d.z, mau: d.mau == null ? null : d.mau, chet: !!d.chet })),
      thang: () => soThang, thua: () => soThua, soLenh: () => soLenh, xem: () => { henXem = 0; },
      danh: (ids, idBan) => guiDanh(ids, idBan, true),
      chamBan: (idBan, chonH) => { const d = (vung.dsDvBan ? vung.dsDvBan() : []).find(x => x.idBan === idBan); return d ? chamBan({ dv: d }, chonH) : false; },
      chamCtTl: id => { const c = lang.congTrinh.find(x => x.id === id); return c ? chamCtBan(c, hTlMinh()) : false; },
      tlSanSang: () => !!tlSanSang()
    }
  };
}
// 03/12/2026 - BƯỚC: TC_D12C4d1 (tạo file)
// 03/12/2026 - BƯỚC: TC_D12C4d2 (lính đánh CÔNG TRÌNH bé khác: chamCtBan -> tqDanhCt, công trình là thành viên id âm (thanh máu, sụp),
//   lính đứng sát mép móng, bảng hỏi câu phòng thủ (nguon -> tqCau / tqTl))
// 03/12/2026 22:01 - BƯỚC: TC_D12C4e (mũi tên bay của cung binh trong trận; thanh() máu người trong trận: địch đỏ / mình xanh)
// 04/12/2026 21:46 - BƯỚC: TC_D12C4d3 (đưa trận quân đánh quân / công trình vào bảng ⚠️ và dsCanhBao)
// 05/12/2026 13:49 - BƯỚC: TC_D12C4f (lính bạn hết máu -> boDvBan xoá ngay; công trình hết máu -> sụp + lãnh địa ngay; ket -> chốt xem trước hoiLai; xử lý bản ghi đã có rec.ket)
// 09/12/2026 08:40 - BƯỚC: TC_D12C5b3 (bỏ qua đồng đội mayChu.cungDoi, cho đánh Lều địch trong Thách đấu)
// 14/12/2026 23:05 - BƯỚC: TC_D12C5b3 (banTen bỏ qua thu_linh / nong_dan tránh ném lỗi khi gọi chiSo)
// 16/12/2026 10:41 - BƯỚC: TC_D12C5b3 (nới tầm cận chiến và giữ dungDanh khi đã sát đích tránh nhảy lại thao tác đi)
// 16/12/2026 15:01 - BƯỚC: TC_D12D2 (báo gợi ý khi đối phương / Computer tung phép hỗ trợ trong trận)
// 16/12/2026 17:23 - BƯỚC: TC_D12D2 (lấy dich sau chayToi, Thủ lĩnh/nông dân/địch luôn đánh thật, giữ mucTieuTq khi áp sát, timDuongDanh gỡ kẹt & tự đổi đối thủ trong tầm nhìn, giữ Gác Thung Lũng)
// 16/12/2026 21:25 - BƯỚC: TC_D12C5b4 (Thủ lĩnh tự bảo vệ/điều đánh địch trong tầm nhìn + đánh công trình ở Thách đấu, dây xích _gocBaoVe, về Lều khi hết máu, thanh máu chiến đấu)
// 31/12/2026 08:18 - BƯỚC: TC_DV2 (thống nhất Thung Lũng + Thách đấu: lính đứng rảnh/Tiến đánh/Gác tự đánh quân địch trước rồi công trình địch sau; chamBan/chamCtBan rút trận cũ, xoá lệnh cũ Gác/Giữ/Theo và bỏ qua tạm, tách bộ đệm quân/công trình, thử lại xa_qua, tiếp tục Tiến đánh sau trận)
// 31/12/2026 13:04 - BƯỚC: TC_DV2 (đợt 2: sửa b.dv.ten khi khong_danh, tự gọi hoiLai có giãn cách 3s khi khong_danh, không diễn vung đánh cho thay_hoi_mau nhip <= 0)
