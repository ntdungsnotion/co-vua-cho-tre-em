// ================================================================
// FILE: dt/3d/dt3d_mau_phe.js  (ES module) - NHUỘM MÀU PHE (TC_D12C4e)
// CHỨC NĂNG: người dùng 03/12/2026 chọn "nhuộm áo + mái nhà" (kiểu Đế Chế) để nhận ra quân / nhà của mỗi bé. Màu lấy ở lõi
//            dt/dt_mau_phe.js (KC_DT_MAU_PHE.mau(cauHinh, tên)).
//   - nhuomVatLieu(vl, vung, hex): lính NGƯỜI THẬT (một lưới, một ảnh màu Tripo): bản sao vật liệu có ảnh màu đã nhuộm các điểm ảnh
//     thuộc VÙNG ÁO (sổ linh.json nguoi.<mẫu>.nhuom = [[sắc từ, sắc tới (độ), sáng từ, sáng tới, độ đậm tối thiểu], ...]): giữ độ
//     sáng tối từng điểm (nếp vải), đổi sắc sang màu phe. Ảnh nhuộm dựng MỘT lần mỗi (ảnh, màu), mọi lính cùng phe dùng chung.
//   - vlMai(vl, hex, do): vật liệu mái nhà / vải lều / cờ nhuộm màu phe (do 0..1; có ảnh thì nhuộm nhẹ hơn để còn hoa văn).
//   - nhuomNhom(nhom, hex, do): mọi lưới đánh dấu userData.phe trong một nhà (dt3d_cong_trinh.js) -> vlMai.
//   Chibi KayKit (đồ hoạ Nhẹ, nông dân): áo đổi màu bằng ảnh bảng ô sẵn có (dt3d_nhan_vat.js anhDaDoiMau, dv.mauPhe).
// HÀM KHAI RA: nhuomVatLieu, vlMai, nhuomNhom, soAnhDaNhuom()
// BƯỚC: TC_D12C4e - NGÀY: 03/12/2026 22:01
// ================================================================
import * as THREE from "three";

const boAnh = new Map(), boVl = new Map(), boMai = new Map();
const hexRgb = hex => { const n = parseInt(String(hex).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

function trongVung(r, g, b, vung) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), L = (mx + mn) / 510;
  if (mx === mn) return false;
  const d = (mx - mn) / 255, S = L > 0.5 ? d / (2 - mx / 255 - mn / 255) : d / (mx / 255 + mn / 255);
  let H = mx === r ? ((g - b) / (mx - mn)) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4;
  H *= 60; if (H < 0) H += 360;
  for (const v of vung) if (H >= v[0] && H <= v[1] && L >= v[2] && L <= v[3] && S >= v[4]) return true;
  return false;
}

// ảnh màu (Image / ImageBitmap / canvas) -> CanvasTexture đã nhuộm vùng áo
function nhuomAnh(anh, vung, hex, khoa) {
  const k = khoa + "|" + hex;
  if (boAnh.has(k)) return boAnh.get(k);
  const w = anh.width, h = anh.height, cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const g = cv.getContext("2d", { willReadFrequently: true }); g.drawImage(anh, 0, 0);
  const du = g.getImageData(0, 0, w, h), d = du.data, n = w * h;
  const trong = new Uint8Array(n);
  let tong = 0, dem = 0;
  for (let i = 0, p = 0; p < n; p++, i += 4) {
    if (!trongVung(d[i], d[i + 1], d[i + 2], vung)) continue;
    trong[p] = 1; const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; tong += l; dem++;
  }
  const tb = dem ? tong / dem : 128, [mr, mg, mb] = hexRgb(hex);
  for (let i = 0, p = 0; p < n; p++, i += 4) {
    if (!trong[p]) continue;
    const kk = Math.min(1.6, (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / tb);
    d[i] = Math.min(255, mr * kk); d[i + 1] = Math.min(255, mg * kk); d[i + 2] = Math.min(255, mb * kk);
  }
  g.putImageData(du, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace;
  boAnh.set(k, t);
  return t;
}

// vật liệu lính người thật -> bản sao có ảnh nhuộm (dùng chung theo vật liệu gốc + màu)
export function nhuomVatLieu(vl, vung, hex) {
  if (!vl || !vl.map || !vl.map.image || !Array.isArray(vung) || !vung.length || !hex) return vl;
  const k = vl.uuid + "|" + hex;
  if (boVl.has(k)) return boVl.get(k);
  let moi = vl;
  try {
    const t = nhuomAnh(vl.map.image, vung, hex, vl.map.uuid);
    moi = vl.clone(); moi.map = t;
    t.wrapS = vl.map.wrapS; t.wrapT = vl.map.wrapT; t.channel = vl.map.channel;
  } catch (e) { console.warn("Chưa nhuộm được màu phe", e); moi = vl; }
  boVl.set(k, moi);
  return moi;
}

// mái / vải lều / cờ: màu gốc pha màu phe; vật liệu có ảnh: nhân màu (ảnh vẫn hiện hoa văn)
export function vlMai(vl, hex, doNhuom) {
  if (!vl || !hex) return vl;
  const k = vl.uuid + "|" + hex + "|" + doNhuom;
  if (boMai.has(k)) return boMai.get(k);
  const moi = vl.clone(), dich = new THREE.Color(hex), dm = Math.max(0, Math.min(1, doNhuom == null ? 0.85 : doNhuom));
  if (vl.map) moi.color.set("#ffffff").lerp(dich, dm * 0.75);
  else moi.color.copy(vl.color).lerp(dich, dm);
  boMai.set(k, moi);
  return moi;
}

export function nhuomNhom(nhom, hex, doNhuom) {
  if (!nhom || !hex) return;
  nhom.traverse(o => { if (o.isMesh && o.userData.phe) { if (!o.userData.vlGoc) o.userData.vlGoc = o.material; o.material = vlMai(o.userData.vlGoc, hex, doNhuom); } });
}

export const soAnhDaNhuom = () => boAnh.size;
