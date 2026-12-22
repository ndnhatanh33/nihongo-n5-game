// Các bài bật câu điền từ soạn riêng. Bài không có ở đây thì app chỉ dùng câu mẫu sẵn có.
// Bài 1–5: giáo viên đã duyệt. Bài 6–25: bật trước theo yêu cầu, giáo viên góp ý sau (docs/cau-dien-tu-bai-6-25.md).
// Khi thêm một bài: thêm luôn file l??.js của bài đó vào ASSETS trong sw.js để dùng được khi không có mạng.
export const APPROVED = Array.from({ length: 25 }, (_, i) => i + 1);
