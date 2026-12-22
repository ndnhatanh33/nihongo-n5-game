// Xuất câu điền từ ra file cho giáo viên duyệt: node tests/export-cloze.mjs 1 5  → docs/cau-dien-tu-bai-1-5.md
import { writeFileSync } from 'node:fs';
import { useCourse, LESSONS } from '../js/data.js';
import { parseCloze, clozeWrong } from '../js/cloze.js';
await useCourse('n5');
const [a, b] = process.argv.slice(2).map(Number);
let out = `# Câu điền từ bài ${a}–${b} ${b > 5 ? '(chờ cô Hân góp ý)' : '(cô Hân đã duyệt)'}

Các câu này do AI soạn và đang dùng trong app. Mỗi câu có một chỗ trống, người học chọn 1 trong 4 từ.

Khi xem, cô để ý giúp 4 điểm:
1. Câu tiếng Nhật có tự nhiên không.
2. Nghĩa tiếng Việt có đúng không.
3. Có từ hoặc ngữ pháp nào học viên chưa học tới bài đó không.
4. Trong 3 từ gây nhiễu, có từ nào điền vào cũng đúng không.

Câu ổn thì để trống cột **Góp ý**. Câu cần sửa thì ghi câu cô muốn vào cột đó.
`;
for (let no = a; no <= b; no++) {
  const l = LESSONS.find(x => x.no === no), rows = parseCloze(no, (await import(`../data/courses/n5/cloze/l${String(no).padStart(2, '0')}.js`)).default);
  out += `\n## Bài ${no} (${rows.length} câu)\n\n| # | Từ | Câu (đáp án in đậm) | Nghĩa | Từ gây nhiễu | Góp ý |\n|---|---|---|---|---|---|\n`;
  rows.forEach((r, i) => { out += `| ${i + 1} | ${r.v.kana}${r.v.kanji ? `（${r.v.kanji}）` : ''} | ${r.before}**${r.answer}**${r.after} | ${r.vi} | ${r.wrong ? r.wrong.join(', ') : clozeWrong(r, x => x).join(', ') + ' *(app tự chọn)*'} | |\n`; });
  const none = l.vocab.filter(v => !rows.some(r => r.v === v));
  if (none.length) out += `\nKhông có câu (mục là khuôn mẫu): ${none.map(v => v.kana).join(', ')}\n`;
}
writeFileSync(new URL(`../docs/cau-dien-tu-bai-${a}-${b}.md`, import.meta.url), out);
