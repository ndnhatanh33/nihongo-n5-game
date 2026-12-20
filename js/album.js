// Album & nhật ký Mochi: các mốc đáng nhớ (phần thuần, test được bằng Node).
// ctx: { streak, best3, level, bought, cmds, cmdTotal, questDays, bday, lessonsDone, quizPerfect }
export const MILESTONES = [
  { id: 'hello', title: 'Ngày đầu gặp nhau', jp: 'はじめまして、ごしゅじんさま！', vi: 'Rất vui được gặp {chu} ạ!', pose: 'wave', test: () => true },
  { id: 'star3', title: 'Lần đầu đạt 3 sao', jp: 'すごい！ まんてん！', vi: '{Chu} giỏi quá! Điểm tuyệt đối!', pose: 'jump', test: c => c.best3 },
  { id: 'quiz', title: 'Đố đúng hết 3 câu', jp: 'せいかい！ ごほうびの ほね！', vi: 'Đúng rồi! Xương thưởng nè!', pose: 'eat', test: c => c.quizPerfect },
  { id: 'streak3', title: 'Học 3 ngày liền', jp: 'みっかれんぞく！', vi: '3 ngày liên tiếp!', pose: 'happy', test: c => c.streak >= 3 },
  { id: 'streak7', title: 'Học 7 ngày liền', jp: 'いっしゅうかん がんばったね！', vi: '{Chu} cố gắng cả tuần rồi!', pose: 'jump', test: c => c.streak >= 7 },
  { id: 'streak30', title: 'Học 30 ngày liền', jp: 'いっかげつ！ ほんとうに えらい！', vi: 'Một tháng liền! {Chu} giỏi thật đó!', pose: 'jump', test: c => c.streak >= 30 },
  { id: 'lv2', title: 'Mochi lên cấp 2', jp: 'おなか いっぱい！', vi: 'No căng bụng!', pose: 'eat', test: c => c.level >= 2 },
  { id: 'lv4', title: 'Mochi lên cấp 4', jp: 'おおきく なったよ！', vi: 'Mochi lớn rồi nè!', pose: 'happy', test: c => c.level >= 4 },
  { id: 'buy1', title: 'Món đồ đầu tiên', jp: 'にあう？', vi: 'Hợp với Mochi không {chu}?', pose: 'paw', test: c => c.bought >= 1 },
  { id: 'buy10', title: 'Tủ đồ 10 món', jp: 'おしゃれ でしょう？', vi: 'Mochi sành điệu chưa?', pose: 'wave', test: c => c.bought >= 10 },
  { id: 'cmd1', title: 'Lệnh đầu tiên', jp: 'できた！', vi: 'Mochi làm được rồi!', pose: 'paw', test: c => c.cmds >= 1 },
  { id: 'cmdall', title: 'Thuộc hết các lệnh', jp: 'ぜんぶ わかるよ！', vi: 'Mochi hiểu hết rồi!', pose: 'jump', test: c => c.cmdTotal > 0 && c.cmds >= c.cmdTotal },
  { id: 'quest7', title: '7 ngày nhiệm vụ', jp: 'ミッション クリア！', vi: 'Hoàn thành nhiệm vụ!', pose: 'happy', test: c => c.questDays >= 7 },
  { id: 'lesson1', title: 'Xong bài học đầu tiên', jp: 'だい いっか クリア！', vi: 'Xong bài 1 rồi!', pose: 'happy', test: c => c.lessonsDone >= 1 },
  { id: 'lesson5', title: 'Xong 5 bài', jp: 'ごか クリア！', vi: 'Xong 5 bài!', pose: 'jump', test: c => c.lessonsDone >= 5 },
  { id: 'lesson13', title: 'Xong nửa chặng (13 bài)', jp: 'はんぶん きたね！', vi: 'Đi được nửa đường rồi!', pose: 'run', test: c => c.lessonsDone >= 13 },
  { id: 'lesson25', title: 'Xong cả 25 bài', jp: 'N5 ごうかく めざして！', vi: 'Tiến tới đỗ N5 thôi!', pose: 'jump', test: c => c.lessonsDone >= 25 },
  { id: 'bday', title: 'Sinh nhật cùng Mochi', jp: 'おたんじょうび おめでとう！', vi: 'Chúc mừng sinh nhật {chu}!', pose: 'wave', test: c => c.bday },
];
export const MILESTONE_BY_ID = Object.fromEntries(MILESTONES.map(m => [m.id, m]));

// Ghi các mốc mới đạt (kèm bộ đồ đang mặc lúc đó). Trả về danh sách mã vừa ghi.
export function checkAlbum(p, ctx, now = Date.now()) {
  const album = { ...(p.album || {}) }, fresh = [];
  for (const m of MILESTONES) {
    if (album[m.id]) continue;
    let ok = false;
    try { ok = !!m.test(ctx); } catch { ok = false; }
    if (ok) { album[m.id] = { t: now, equip: { ...(p.equip || {}) } }; fresh.push(m.id); }
  }
  if (fresh.length) p.album = album;
  return fresh;
}
