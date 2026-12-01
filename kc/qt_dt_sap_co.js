// ================================================================
// FILE: kc/qt_dt_sap_co.js
// CHỨC NĂNG: Các mục ĐẶT CHỖ TRƯỚC của nhóm "⚔️ Đấu Trường Tri Thức" trong trang quản trị (TC_D18A): mới chỉ có tên trên
//   thanh bên + thẻ "sắp có". Khi làm thật một mục: viết file riêng (vd qt_dt_cau_hoi.js) gọi QDT.dangKyMuc với dung / mo,
//   thêm dòng <script> vào quantri_NC.html và XOÁ dòng đặt chỗ tương ứng ở đây.
// BƯỚC: TC_D18A - NGÀY: 10/11/2026
// CẬP NHẬT: 12/11/2026 - KC_06C: mục Câu hỏi trỏ sang Quản trị chung › ❓ Kho câu hỏi (kho chung toàn app).
//           26/11/2026 - TC_D05C0c: "Tướng & lính" thành "Lính & cấp" (tướng sang mục 🛡️ Tướng, qt_dt_tuong.js).
//           01/12/2026 - TC_D12C1: "Lính & cấp" thành "Cấp Thủ lĩnh" (lính sang mục 🪖 Quân, qt_dt_quan.js).
// PHỤ THUỘC: qt_dt_khung.js (QDT).
// ================================================================

QDT.dangKyMuc({
  ma: "cauhoi", ten: "Câu hỏi", bieuTuong: "❓", sapCo: true,
  moTa: "Câu hỏi nằm ở kho chung toàn app: Quản trị chung › ❓ Kho câu hỏi (duyệt, sửa, nhập câu, từ cấm). Ở đây sau này chỉ còn phần riêng của Đấu Trường.",
  seCo: ["Bật / tắt từng dạng câu sinh tự động", "Xem trình độ từng bé", "Xem trước câu ở cả khổ điện thoại"]
});
QDT.dangKyMuc({ // TC_D05C0c: phần tướng + kỹ năng đã thành mục 🛡️ Tướng (qt_dt_tuong.js)
  ma: "quandoi", ten: "Cấp Thủ lĩnh", bieuTuong: "🧙", sapCo: true, // TC_D12C1: chỉ số + giá lính đã thành mục 🪖 Quân (qt_dt_quan.js)
  moTa: "Cấp Thủ lĩnh và chiêu mộ tướng. Tướng, kỹ năng, trình diễn: mục 🛡️ Tướng. Chỉ số, giá lính: mục 🪖 Quân.",
  seCo: ["Giá chiêu mộ tướng (Quán Anh Hùng)", "Cấp (Lv) Thủ lĩnh: điểm cần cho mỗi cấp"]
});
QDT.dangKyMuc({
  ma: "thoiky", ten: "Thời kỳ", bieuTuong: "🏛️", sapCo: true,
  moTa: "Bốn thời kỳ và điều kiện lên thời kỳ.",
  seCo: ["Tài nguyên cần để lên thời kỳ", "Tên, danh hiệu, phát minh của từng thời kỳ"]
});
