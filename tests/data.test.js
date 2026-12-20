import assert from 'node:assert/strict';
import { LESSONS, VOCAB, SENTENCES, KANA, PARTICLES, KAIWA, VOCAB_BY_ID, DIALOGS, DIALOG_LINE_BY_ID, itemById } from '../js/data.js';
import { normalizeJa, similarity, scoreSpeech, gradeOf, levenshtein, bestMatch, diffChars, startRecognition } from '../js/speech.js';
import { readingsOf, numToKana } from '../js/reading.js';
import { parseBookFile } from '../js/dialogs.js';
import { existsSync, readFileSync } from 'node:fs';
import { kanaToRomaji } from '../js/romaji.js';
import { conjugate, distractors } from '../js/conjugate.js';

let fails = 0;
const check = (name, fn) => { try { fn(); } catch (e) { fails++; console.error('✗', name, '-', e.message); } };

// Romaji
const R = { がっこう: 'gakkou', きって: 'kitte', ちょっと: 'chotto', マッチ: 'matchi', エレベーター: 'erebeetaa',
  しゃしん: 'shashin', パーティー: 'paatii', きゃ: 'kya', ふん: 'fun', じてんしゃ: 'jitensha', ファイル: 'fairu' };
for (const [k, v] of Object.entries(R)) check('romaji ' + k, () => assert.equal(kanaToRomaji(k), v));

// Chia động từ
const C = [
  ['かきます','v1',{te:'かいて',ta:'かいた',nai:'かかない',dict:'かく'}],
  ['いそぎます','v1',{te:'いそいで',ta:'いそいだ',nai:'いそがない',dict:'いそぐ'}],
  ['のみます','v1',{te:'のんで',ta:'のんだ',nai:'のまない',dict:'のむ'}],
  ['かいます','v1',{te:'かって',ta:'かった',nai:'かわない',dict:'かう'}],
  ['まちます','v1',{te:'まって',ta:'まった',nai:'またない',dict:'まつ'}],
  ['かえります','v1',{te:'かえって',ta:'かえった',nai:'かえらない',dict:'かえる'}],
  ['はなします','v1',{te:'はなして',ta:'はなした',nai:'はなさない',dict:'はなす'}],
  ['よびます','v1',{te:'よんで',ta:'よんだ',nai:'よばない',dict:'よぶ'}],
  ['いきます','v1',{te:'いって',ta:'いった',nai:'いかない',dict:'いく'}],
  ['もっていきます','v1',{te:'もっていって',ta:'もっていった',nai:'もっていかない',dict:'もっていく'}],
  ['あります','v1',{te:'あって',ta:'あった',nai:'ない',dict:'ある'}],
  ['たべます','v2',{te:'たべて',ta:'たべた',nai:'たべない',dict:'たべる'}],
  ['みます','v2',{te:'みて',ta:'みた',nai:'みない',dict:'みる'}],
  ['します','v3',{te:'して',ta:'した',nai:'しない',dict:'する'}],
  ['べんきょうします','v3',{te:'べんきょうして',ta:'べんきょうした',nai:'べんきょうしない',dict:'べんきょうする'}],
  ['きます','v3',{te:'きて',ta:'きた',nai:'こない',dict:'くる'}],
  ['もってきます','v3',{te:'もってきて',ta:'もってきた',nai:'もってこない',dict:'もってくる'}],
];
for (const [m, t, forms] of C) for (const [f, exp] of Object.entries(forms))
  check(`conj ${m} ${f}`, () => assert.equal(conjugate(m, t, f), exp));

// Mọi động từ trong dữ liệu chia được và có ≥3 đáp án nhiễu
for (const v of VOCAB.filter(v => v.type.startsWith('v')))
  for (const f of ['te','ta','nai','dict']) check(`verb ${v.id} ${v.kana} ${f}`, () => {
    conjugate(v.kana, v.type, f);
    assert.ok(distractors(v.kana, v.type, f).length >= 3, 'thiếu đáp án nhiễu');
    for (const d of distractors(v.kana, v.type, f)) assert.match(d, /^[\u3040-\u30ff]+$/, 'đáp án nhiễu lạ: ' + d);
    assert.match(conjugate(v.kana, v.type, f), /^[\u3040-\u30ff]+$/, 'kết quả chia lạ');
  });

// Dữ liệu từ vựng
const TYPES = ['n','v1','v2','v3','i','na','x'];
for (const v of VOCAB) check('vocab ' + v.id, () => {
  assert.ok(v.kana && v.vi, 'thiếu kana/nghĩa');
  assert.ok(TYPES.includes(v.type), 'type lạ: ' + v.type);
  assert.match(v.romaji, /^[a-z\-'~ ]+$/, 'romaji lạ: ' + v.romaji);
  if (v.type.startsWith('v')) assert.ok(v.kana.endsWith('ます'), 'động từ phải ở thể ます');
  if (v.type === 'i') assert.ok(v.kana.endsWith('い'), 'tính từ い phải kết thúc bằng い');
});
check('không trùng từ trong một bài', () => { for (const l of LESSONS) { const k = l.vocab.map(v => v.kana + '|' + v.vi); assert.equal(new Set(k).size, k.length, 'bài ' + l.no); } });
check('25 bài', () => assert.equal(LESSONS.length, 25));
for (const v of KAIWA) check('会話 ' + v.id, () => {
  assert.ok(v.kana && v.vi && v.kaiwa, 'thiếu kana/nghĩa');
  assert.match(v.romaji, /^[a-z\-'~ ]+$/, 'romaji lạ: ' + v.romaji);
  assert.equal(VOCAB_BY_ID[v.id], v, 'id trùng');
});
check('会話 có ở các bài 2–22, 24, 25', () => { for (const l of LESSONS) assert.equal(l.kaiwa.length > 0, ![1, 23].includes(l.no), 'bài ' + l.no); });
check('id từ vựng + 会話 không trùng', () => assert.equal(Object.keys(VOCAB_BY_ID).length, VOCAB.length + KAIWA.length));
for (const l of LESSONS) check('bài ' + l.no, () => {
  assert.ok(l.vocab.length >= 12, 'ít từ vựng'); assert.ok(l.grammar.length >= 3); assert.ok(l.sentences.length >= 5);
  assert.ok(l.sentences.some(s => s.tokens.some(t => PARTICLES.includes(t))), 'không có câu có trợ từ');
});
for (const s of SENTENCES) check('câu ' + s.id, () => {
  assert.ok(s.tokens.length >= 2 && s.vi);
  s.alts.forEach((a, i) => a.forEach(x => assert.ok(PARTICLES.includes(x) && PARTICLES.includes(s.tokens[i]), 'alt chỉ dành cho trợ từ')));
});
check('kana', () => { assert.equal(KANA.filter(k => k.script === 'h').length, 46 + 25 + 33); });

// Hội thoại tự soạn
const KANA_LINE = /^[\u3040-\u30ff\s。、？！「」…・ー]+$/;
check('25 bài đều có hội thoại', () => assert.equal(DIALOGS.length, 25));
for (const d of DIALOGS) check('hội thoại ' + d.id, () => {
  assert.ok(d.title && d.lines.length >= 6 && d.lines.length <= 12, 'số câu ' + d.lines.length);
  assert.deepEqual(d.roleKeys, ['A', 'B']);
  assert.ok(d.lines.some(l => l.role === 'A') && d.lines.some(l => l.role === 'B'), 'thiếu một vai');
  for (const l of d.lines) {
    assert.ok(['A', 'B'].includes(l.role), 'vai lạ ' + l.role);
    assert.match(l.kana, KANA_LINE, `${l.id} kana có ký tự lạ: ${l.kana}`);
    assert.ok(l.text && l.vi, l.id + ' thiếu chữ Hán/nghĩa');
    assert.match(l.romaji, /^[a-z0-9 .,?!"'\-]+$/, `${l.id} romaji lạ: ${l.romaji}`);
    assert.equal(itemById(l.id), l);
  }
});
check('id dòng hội thoại không trùng', () => assert.equal(Object.keys(DIALOG_LINE_BY_ID).length, DIALOGS.reduce((a, d) => a + d.lines.length, 0)));

// Chấm điểm nói
check('normalize katakana', () => assert.equal(normalizeJa('シツレイシマス。'), 'しつれいします'));
check('normalize toàn góc', () => assert.equal(normalizeJa('２，５００円です'), normalizeJa('2,500円です')));
check('levenshtein', () => { assert.equal(levenshtein('かき', 'かく'), 1); assert.equal(levenshtein('', 'abc'), 3); });
check('giống hệt = 100%', () => assert.equal(similarity('シツレイシマス', 'しつれい します。'), 1));
check('khác hẳn < 50%', () => assert.ok(similarity('こんにちは', 'ありがとうございます') < 0.5));
check('so cả dạng chữ Hán', () => assert.equal(scoreSpeech(['失礼します'], { kana: 'しつれいします。', text: '失礼します。' }), 1));
check('thiếu một chữ vẫn gần đúng', () => assert.equal(gradeOf(scoreSpeech(['いただきま'], { kana: 'いただきます。', text: 'いただきます。' })), 'good'));
check('sai nhiều = thử lại', () => assert.equal(gradeOf(scoreSpeech(['さようなら'], { kana: 'いただきます。' })), 'retry'));

// File hội thoại sách (chỉ có trên máy làm, không có trong repo)
check('kiểm tra file sách lỗi', () => {
  assert.throws(() => parseBookFile('{'), /JSON/);
  assert.throws(() => parseBookFile('{"format":"x"}'), /định dạng/);
  assert.throws(() => parseBookFile(JSON.stringify({ format: 'n5game-dialogs', dialogs: [{ lesson: 3, roles: { A: 'a' }, lines: [{ role: 'B', kana: 'あ' }] }] })), /vai/);
});
check('file mẫu docs/dialog-template.json hợp lệ', () => {
  const d = parseBookFile(readFileSync(new URL('../docs/dialog-template.json', import.meta.url), 'utf8'));
  assert.ok(d.dialogs.length >= 1);
});
const BOOK = new URL('../private/hoi-thoai-minna.json', import.meta.url);
if (existsSync(BOOK)) check('file hội thoại sách', () => {
  const d = parseBookFile(readFileSync(BOOK, 'utf8'));
  assert.equal(d.dialogs.length, 25);
  for (const x of d.dialogs) for (const l of x.lines) {
    assert.match(l.kana, KANA_LINE, `bài ${x.lesson}: ${l.kana}`);
    assert.ok(l.text && l.vi, `bài ${x.lesson} thiếu text/vi`);
  }
});


// Đổi câu nghe được về kana để chấm
check('đọc số', () => { assert.equal(numToKana(3800), 'さんぜんはっぴゃく'); assert.equal(numToKana(12000), 'いちまんにせん'); });
check('đọc số + đơn vị', () => {
  for (const [a, b] of [['4時', 'よじ'], ['8,000円', 'はっせんえん'], ['3階', 'さんがい'], ['1つ', 'ひとつ'], ['20歳', 'はたち'], ['6分', 'ろっぷん'], ['2人', 'ふたり']])
    assert.ok(readingsOf(a).includes(b), `${a} → ${readingsOf(a)} (cần ${b})`);
});
check('chữ Hán → kana theo từ vựng', () => assert.ok(readingsOf('私は日本語を勉強しています').includes('わたしはにほんごをべんきょうしています')));
check('máy viết chữ Hán, câu mẫu viết kana vẫn 100%', () =>
  assert.equal(scoreSpeech(['私は学生です'], { kana: 'わたしは がくせいです。', text: 'わたしは がくせいです。' }), 1));
check('mọi câu hội thoại: nghe đúng dạng chữ Hán → ≥ 95%', () => {
  for (const d of DIALOGS) for (const l of d.lines) { const sc = bestMatch([l.text.replace(/[、。]/g, '')], l).score; assert.ok(sc >= 0.95, `${l.id} ${sc}`); }
});
check('tô màu chỗ thiếu', () => assert.equal(diffChars('いらっしゃいませ', 'いらっしゃいませ。なにを').filter(x => !x.ok).map(x => x.ch).join(''), 'なにを'));

// Nút dừng: stop() phải kết thúc ngay cả khi máy không tự gọi onend (iPhone)
{
  let inst;
  globalThis.window = { SpeechRecognition: class { start() { inst = this; this.onaudiostart?.(); setTimeout(() => this.onresult?.({ results: [Object.assign([{ transcript: 'はい' }], { isFinal: false })] }), 5); } stop() {} abort() {} } };
  const r = startRecognition({ timeout: 60000 });
  const t = Date.now();
  setTimeout(() => r.stop(), 30);
  await r.result.then(h => check('dừng nghe trả kết quả tạm', () => { assert.deepEqual(h, ['はい']); assert.ok(Date.now() - t < 3000, 'dừng quá chậm'); }),
    e => check('dừng nghe', () => assert.fail(e.message)));
  delete globalThis.window;
}


// Ảnh chụp thật: đủ file, đủ thông tin tác giả/giấy phép, mã hợp lệ
{
  const { existsSync } = await import('node:fs');
  const { PHOTOS } = await import('../data/photos.js');
  check('ảnh: có file, tác giả, giấy phép tự do, link gốc', () => {
    for (const [k, p] of Object.entries(PHOTOS)) {
      assert.ok(existsSync(new URL('../img/ph/' + p.f, import.meta.url)), `thiếu file ${p.f}`);
      assert.ok(p.a && p.u && /^https:\/\/(www\.flickr\.com|pixabay\.com)\//.test(p.u), `${k} thiếu tác giả/link`);
      assert.ok(/^https:\/\/(creativecommons\.org|pixabay\.com)\//.test(p.lu || ''), `${k} link giấy phép`);
      assert.ok(/CC0|Public domain|PD|CC BY|^Pixabay Content License$/i.test(p.l) && !/NC|ND/.test(p.l), `${k} giấy phép ${p.l}`);
    }
  });
  {
    const { readFileSync } = await import('node:fs');
    const list = JSON.parse(readFileSync(new URL('../img/ph/list.json', import.meta.url), 'utf8'));
    const used = [...new Set(Object.values(PHOTOS).map(p => p.f))].sort();
    check('ảnh: list.json đủ file để tải offline', () => assert.deepEqual([...list].sort(), used));
  }
  check('ảnh: mã từ/câu/bài tồn tại', () => {
    for (const k of Object.keys(PHOTOS)) assert.ok(VOCAB_BY_ID[k] || SENTENCES.some(s => s.id === k) || /^B(0[1-9]|1\d|2[0-5])$/.test(k), k);
  });
}


// iPhone: lượt nghe tắt ngay không thu tiếng → tự bật lại 1 lần
{
  let n = 0;
  globalThis.window = { SpeechRecognition: class { start() { n++; setTimeout(() => n === 1 ? this.onend?.() : this.onresult?.({ results: [Object.assign([{ transcript: 'はい' }], { isFinal: true })] }), 5); } stop() {} abort() {} } };
  const r = startRecognition({ minGap: 50 });
  await r.result.then(h => check('tự bật lại micro khi lượt đầu tắt ngay', () => { assert.deepEqual(h, ['はい']); assert.equal(n, 2); }),
    e => check('tự bật lại micro khi lượt đầu tắt ngay', () => assert.fail(e.code)));
  delete globalThis.window;
}

// Mochi: ví XP, cho ăn, mua/mặc đồ, độ vui
{
  const P = await import('../js/pet.js');
  const fresh = () => ({ spent: 0, owned: {}, equip: {}, happy: 70, t: 0, fed: {}, fedTotal: 0, lastFed: 0 });
  const now = new Date(2026, 11, 20, 10).getTime();
  check('pet: ví = XP tổng − đã tiêu, không âm', () => {
    assert.equal(P.wallet(100, { spent: 30 }), 70); assert.equal(P.wallet(5, { spent: 30 }), 0);
  });
  check('pet: cho ăn trừ 10 XP, tối đa 5 lần/ngày, thiếu XP thì từ chối', () => {
    const p = fresh();
    assert.equal(P.feed(p, 5, now).reason, 'money');
    for (let i = 0; i < P.FEED_PER_DAY; i++) assert.ok(P.feed(p, 1000, now).ok);
    assert.equal(P.feed(p, 1000, now).reason, 'full');
    assert.equal(p.spent, P.FEED_PER_DAY * P.BONE_PRICE);
    assert.equal(P.levelOf(p), 2);
    assert.ok(P.feed(p, 1000, now + 86400000).ok, 'sang ngày mới cho ăn tiếp được');
    assert.ok(!P.isHungry(p, now + 86400000 + 3600000));
  });
  check('pet: mua tự mặc, cùng nhóm thì thay, chạm lại để cởi', () => {
    const p = fresh();
    assert.equal(P.buy(p, 50, 'hp-black').reason, 'money');
    assert.ok(P.buy(p, 500, 'hp-pink').ok); assert.equal(p.equip.hp, 'hp-pink');
    assert.equal(P.buy(p, 500, 'hp-pink').reason, 'owned');
    assert.ok(P.buy(p, 500, 'hp-red').ok); assert.equal(p.equip.hp, 'hp-red');
    P.equip(p, 'hp-red'); assert.equal(p.equip.hp, undefined);
    assert.equal(P.equip(p, 'gl-sun'), false, 'chưa mua thì không mặc được');
    assert.equal(p.spent, 120);
  });
  check('pet: độ vui giảm theo giờ, trong 0–100, tăng khi học', () => {
    const p = fresh(); p.t = now; p.happy = 70;
    const later = P.happyNow(p, now + 10 * 3.6e6);
    assert.ok(later < 70 && later >= 0, String(later));
    assert.equal(P.happyNow(p, now + 1000 * 3.6e6), 0);
    P.onXP(p, 500, now); assert.equal(P.happyNow(p, now), 100);
    assert.equal(P.moodOf(80), 'happy'); assert.equal(P.moodOf(50), 'idle'); assert.equal(P.moodOf(10), 'sad');
  });
  check('pet: món nào trong SHOP cũng có nhóm hợp lệ, giá > 0, id không trùng', () => {
    const cats = new Set(P.CATS.map(c => c.id));
    assert.equal(new Set(P.SHOP.map(i => i.id)).size, P.SHOP.length);
    for (const it of P.SHOP) { assert.ok(cats.has(it.cat), it.id); assert.ok(it.price > 0 && it.name, it.id); }
  });
}

console.log(`Hội thoại: ${DIALOGS.length} bài, ${Object.keys(DIALOG_LINE_BY_ID).length} câu`);
console.log(`Từ vựng: ${VOCAB.length}, 会話: ${KAIWA.length}, câu: ${SENTENCES.length}, kana: ${KANA.length}`);
if (fails) { console.error(`${fails} lỗi`); process.exit(1); } else console.log('✓ Tất cả kiểm tra đều qua');
