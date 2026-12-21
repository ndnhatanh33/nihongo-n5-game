// Danh mục giáo trình. Thêm giáo trình mới: tạo data/courses/<id>/index.js (export default mảng bài)
// rồi đặt ready: true. ID mục (L26-01, S26-01, D26…) dựa theo số bài nên Minna II (bài 26–50)
// không trùng N5; giáo trình khác cần số bài không trùng hoặc tiền tố riêng.
export const COURSES = [
  { id: 'n5', level: 'N5', name: 'Minna no Nihongo I', range: 'Bài 1–25', ready: true },
  { id: 'n4', level: 'N4', name: 'Minna no Nihongo II', range: 'Bài 26–50', ready: false },
  { id: 'n3', level: 'N3', name: 'Giáo trình N3', range: '', ready: false },
];
export const DEFAULT_COURSE = 'n5';
export const courseById = id => COURSES.find(c => c.id === id) || null;
