// Chọn giáo trình: đổi ngay trong app (không tải lại trang).
import * as store from './storage.js';
import { useCourse, COURSE, LESSONS } from './data.js';

// Giữ "bài đang ôn" hợp lệ với giáo trình hiện tại (mỗi giáo trình nhớ lựa chọn riêng).
export function fixLessons(prefer) {
  const s = store.settings();
  const valid = new Set(LESSONS.map(l => l.no));
  let ls = (prefer ?? s.lessons ?? []).filter(n => valid.has(n));
  if (!ls.length) ls = [LESSONS[0].no];
  if (JSON.stringify(ls) !== JSON.stringify(s.lessons)) store.setSetting('lessons', ls);
}

export async function startCourse() {
  const c = await useCourse(store.settings().course || 'n5');
  fixLessons();
  return c;
}

export async function switchCourse(id) {
  const s = store.settings();
  if (COURSE?.id === id) return COURSE;
  const by = { ...(s.lessonsBy || {}) };
  if (COURSE) by[COURSE.id] = s.lessons;
  const c = await useCourse(id);
  store.setSetting('lessonsBy', by);
  store.setSetting('course', c.id);
  fixLessons(by[c.id]);
  return c;
}
