import assert from 'node:assert/strict';
import { useCourse } from '../js/data.js';
import { LESSONS, VOCAB, SENTENCES, KANA, PARTICLES, KAIWA, VOCAB_BY_ID, DIALOGS, DIALOG_LINE_BY_ID, itemById } from '../js/data.js';
await useCourse('n5');
import { normalizeJa, similarity, scoreSpeech, gradeOf, levenshtein, bestMatch, diffChars, startRecognition } from '../js/speech.js';
import { readingsOf, numToKana } from '../js/reading.js';
import { parseBookFile } from '../js/dialogs.js';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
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


// Dùng ask() / formDialog() trong js/form-dialog.js, không dùng hộp thoại mặc định của trình duyệt.
check('không dùng confirm / alert / prompt của trình duyệt', () => {
  for (const dir of ['../js/', '../js/games/']) for (const f of readdirSync(new URL(dir, import.meta.url)).filter(f => f.endsWith('.js'))) {
    const src = readFileSync(new URL(dir + f, import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    if (/function prompt\(|const prompt =/.test(src)) continue; // drill.js có hàm prompt riêng
    assert.ok(!/\b(confirm|alert|prompt)\(/.test(src), f);
  }
});
// CSS có gắn phiên bản: tăng VERSION trong sw.js thì phải đổi ?v= trong index.html, tránh máy dùng JS mới với CSS cũ.
check('phiên bản CSS trong index.html khớp VERSION của sw.js', () => {
  const v = readFileSync(new URL('../sw.js', import.meta.url), 'utf8').match(/VERSION = 'n5-v(\d+)'/)[1];
  const links = [...readFileSync(new URL('../index.html', import.meta.url), 'utf8').matchAll(/href="css\/[a-z]+\.css(?:\?v=(\d+))?"/g)];
  assert.ok(links.length >= 2); for (const l of links) assert.equal(l[1], v, l[0]);
});

// Luyện từ vựng: gõ romaji/kana và câu điền từ
{
  const { typedOK, romajiToKana } = await import('../js/romaji.js');
  const C = await import('../js/cloze.js');
  const { APPROVED } = await import('../data/courses/n5/cloze/index.js');
  const { buildRound, kanaTiles } = await import('../js/drill.js');
  check('romaji → kana: kiểu Hepburn và kiểu gõ máy Nhật', () => {
    for (const [a, b] of Object.entries({ gakkou: 'がっこう', si: 'し', shi: 'し', tuti: 'つち', zassi: 'ざっし', tyotto: 'ちょっと', matchi: 'まっち', honn: 'ほん', onna: 'おんな', "kin'en": 'きんえん', 'ko-hi-': 'こーひー', hudou: 'ふどう' }))
      assert.equal(romajiToKana(a), b, a);
  });
  check('gõ từ: romaji, hiragana, katakana, chữ Hán; sai thì không nhận', () => {
    const cf = { kana: 'コーヒー', romaji: 'koohii' }, sch = { kana: 'がっこう', kanji: '学校', romaji: 'gakkou' };
    for (const x of ['koohii', 'ko-hi-', 'コーヒー', 'こーひー', 'ＫＯＯＨＩＩ']) assert.ok(typedOK(x, cf), x);
    for (const x of ['学校', 'がっこう', 'gakkou', ' Gakkou ']) assert.ok(typedOK(x, sch), x);
    for (const x of ['', 'gakou', 'がこう', 'gakko', '学生']) assert.ok(!typedOK(x, sch), x);
  });
  for (const v of VOCAB.filter(v => !C.isTemplate(v))) check('gõ được ' + v.id, () => {
    const k = C.bare(v.kana);
    assert.ok(typedOK(k, { ...v, kana: k }), 'kana'); assert.ok(typedOK(kanaToRomaji(k), { ...v, kana: k }), 'romaji');
    assert.equal(kanaTiles(v.kana).join(''), k.replace(/[\s、]/g, '')); assert.ok(kanaTiles(v.kana).length <= 8, 'quá nhiều ô');
  });
  let total = 0; const missing = [];
  for (const l of LESSONS) {
    const file = new URL(`../data/courses/n5/cloze/l${String(l.no).padStart(2, '0')}.js`, import.meta.url);
    const rows = existsSync(file) ? C.parseCloze(l.no, (await import(file)).default) : [];
    total += rows.length;
    if (APPROVED.includes(l.no)) check(`câu bài ${l.no} đã duyệt phải có file và nằm trong ASSETS của sw.js`, () => {
      assert.ok(rows.length); assert.ok(readFileSync(new URL('../sw.js', import.meta.url), 'utf8').includes(`cloze/l${String(l.no).padStart(2, '0')}.js`));
    });
    if (rows.length) missing.push(...l.vocab.filter(v => !rows.some(r => r.v === v)).map(v => v.id + ' ' + v.kana));
    for (const r of [...rows, ...[...C.clozeOf(l).values()].flat()]) check(`điền câu bài ${l.no}: ${r.line || r.before + r.answer + r.after}`, () => {
      assert.ok(r.ok, 'sai định dạng hoặc không có từ này trong bài');
      assert.ok(C.formOf(r.v, r.answer) != null, 'đáp án không phải dạng của từ');
      const w = C.clozeWrong(r, x => x);
      assert.equal(new Set([...w, r.answer]).size, 4, 'cần đúng 3 đáp án nhiễu khác nhau: ' + w);
      if (r.line) assert.match(r.before + r.after, /^[\u3040-\u30ff\s。、？「」]*$/, 'câu chỉ viết bằng kana');
    });
  }
  check('dựng lượt luyện: mọi bài, mọi dạng; luyện trộn gặp mỗi từ ít nhất 1 lần ngoài nối cặp', () => {
    globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
    for (const l of LESSONS) { const cz = C.clozeOf(l);
      for (const m of ['mix', 'match', 'tiles', 'type']) assert.ok(buildRound(l, m, cz).length >= 2, `bài ${l.no} ${m}`);
      const mix = buildRound(l, 'mix', cz), solo = mix.filter(q => q.v);
      assert.ok(solo.filter(q => q.kind === 'cloze').length >= Math.min(2, cz.size), 'thiếu câu điền'); assert.ok(solo.some(q => q.kind === 'tiles') && solo.some(q => q.kind === 'type'), 'thiếu dạng');
      assert.equal(solo.length, 8); assert.equal(new Set(solo.map(q => q.v.id)).size, 8);
      for (const q of mix.filter(q => q.words)) assert.equal(new Set(q.words.map(v => v.vi)).size, q.words.length);
    }
  });
  console.log(`Câu điền từ soạn riêng: ${total}; từ chưa có câu (trong các bài đã soạn): ${missing.join(', ') || 'không'}`);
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

// Hana: ví XP, cho ăn, mua/mặc đồ, độ vui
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
  check('pet: xoa đầu +2 vui, tối đa 5 lần/ngày', () => {
    const p = fresh(); p.t = now; p.happy = 50;
    for (let i = 0; i < P.PAT_PER_DAY; i++) assert.equal(P.pat(p, now).gain, 2);
    assert.equal(P.pat(p, now).gain, 0);
    assert.equal(P.happyNow(p, now), 60);
    assert.equal(P.pat(p, now + 86400000).gain, 2, 'sang ngày mới xoa tiếp được');
  });
  check('pet: đố vui cố định theo ngày, ưu tiên từ đến hạn, đúng hết được xương không trừ ví', () => {
    const ids = Array.from({ length: 30 }, (_, i) => 'L01-' + i);
    const due = new Set(['L01-7', 'L01-21']);
    const a = P.quizPick(ids, due, '2026-12-20'), b = P.quizPick(ids, due, '2026-12-20');
    assert.deepEqual(a, b); assert.equal(a.length, 3);
    assert.deepEqual(new Set(a.slice(0, 2)), due);
    const p = fresh();
    P.quizToday(p, ids, due, now);
    assert.ok(!P.quizDone(p, now));
    P.quizAnswer(p, true, now); P.quizAnswer(p, true, now);
    const r = P.quizAnswer(p, true, now);
    assert.ok(r.done && r.perfect); assert.ok(P.quizDone(p, now));
    assert.equal(p.spent, 0); assert.equal(p.fedTotal, 1);
    assert.equal(P.quizAnswer(p, true, now).perfect, false, 'không nhận xương 2 lần');
    const p2 = fresh(); P.quizToday(p2, ids, due, now);
    P.quizAnswer(p2, true, now); P.quizAnswer(p2, false, now);
    assert.equal(P.quizAnswer(p2, true, now).perfect, false); assert.equal(p2.fedTotal, 0);
  });
  check('pet: nhiệm vụ ngày cố định, có 1 nhiệm vụ chung, tính tiến độ đúng', () => {
    const q1 = P.questsFor('2026-12-20');
    assert.deepEqual(q1.map(q => q.id), P.questsFor('2026-12-20').map(q => q.id));
    assert.equal(new Set(q1.map(q => q.id)).size, 3);
    assert.ok(['play2', 'right15', 'xp20'].includes(q1[0].id));
    const ctx = { sessions: [{ game: 'listen', score: 10, total: 10 }, { game: 'roleplay', score: 6, total: 9 }], xp: 25, steps: 1, quiz: true };
    for (const q of P.QUESTS) assert.equal(q.prog(ctx) >= q.goal, !['flash', 'sentence', 'particle'].includes(q.id), q.id);
  });
  check('pet: nhận thưởng nhiệm vụ 1 lần; xong 7 ngày thì mở đồ hiếm, không mua được bằng XP', () => {
    const p = fresh();
    const all = { sessions: P.QUESTS.map(() => ({ game: 'x', score: 10, total: 10 })).concat(['listen', 'flashcard', 'roleplay', 'sentence', 'particle'].map(g => ({ game: g, score: 9, total: 10 }))), xp: 99, steps: 3, quiz: true };
    assert.equal(P.buy(p, 9999, 'nk-gold').reason, 'quest');
    for (let d = 0; d < 7; d++) {
      const t = now + d * 86400000;
      const qs = P.questState(p, all, t);
      let last;
      for (const q of qs) { last = P.claimQuest(p, all, q.id, t); assert.ok(last.ok); assert.equal(last.xp, P.QUEST_XP); }
      assert.ok(!P.claimQuest(p, all, qs[0].id, t).ok, 'không nhận lại');
      assert.ok(last.allDone);
      if (d === 6) assert.deepEqual(last.unlocked, ['nk-gold']); else assert.deepEqual(last.unlocked, []);
    }
    assert.equal(P.questDayCount(p), 7);
    assert.ok(p.owned['nk-gold'] && !p.owned['hp-rainbow']);
    const none = { sessions: [], xp: 0, steps: 0, quiz: false };
    const q0 = P.questsFor('x')[0];
    assert.ok(!P.claimQuest(fresh(), none, q0.id, now).ok, 'chưa xong thì không nhận');
  });
  {
    const { matchCommand, COMMANDS } = await import('../js/commands.js');
    check('lệnh Hana: nhận đúng kana, katakana, chữ Hán, câu dài chứa lệnh', () => {
      assert.equal(matchCommand(['おすわり']).cmd.id, 'sit');
      assert.equal(matchCommand(['お座り']).cmd.id, 'sit');
      assert.equal(matchCommand(['オテ']).cmd.id, 'paw');
      assert.equal(matchCommand(['伏せ']).cmd.id, 'down');
      assert.equal(matchCommand(['じゃんぷ']).cmd.id, 'jump');
      assert.equal(matchCommand(['モチ、回って！']).cmd.id, 'spin');
      assert.equal(matchCommand(['ばんざーい']).cmd.id, 'banzai');
      assert.equal(matchCommand(['こんにちは']).cmd, null);
      assert.equal(matchCommand([]).cmd, null);
      assert.equal(new Set(COMMANDS.map(c => c.id)).size, COMMANDS.length);
    });
    check('lệnh Hana: dạy lần đầu mới tính là lệnh mới', () => {
      const p = fresh();
      assert.ok(P.learnCommand(p, 'sit', now).fresh);
      assert.ok(!P.learnCommand(p, 'sit', now).fresh);
      assert.equal(P.commandCount(p), 1);
    });
  }
  {
    const { eventsOn, EVENTS } = await import('../js/events.js');
    const { checkAlbum, MILESTONES } = await import('../js/album.js');
    const ids = d => eventsOn(d).map(e => e.id);
    check('sự kiện: đúng dịp theo ngày (dương lịch và âm lịch)', () => {
      assert.deepEqual(ids(new Date(2026, 11, 24)), ['xmas']);
      assert.deepEqual(ids(new Date(2027, 6, 7)), ['tanabata']);
      assert.deepEqual(ids(new Date(2027, 1, 6)), ['tet'], 'Tết 2027 = 6/2');
      assert.deepEqual(ids(new Date(2030, 1, 2)), ['tet'], 'Tết 2030 = 2/2 (giờ VN)');
      assert.deepEqual(ids(new Date(2028, 9, 3)), ['trungthu'], 'Trung thu 2028 = 3/10');
      assert.deepEqual(ids(new Date(2027, 2, 30)), ['hanami']);
      assert.deepEqual(ids(new Date(2027, 0, 3)), ['shogatsu']);
      assert.deepEqual(ids(new Date(2027, 5, 15)), []);
      assert.deepEqual(eventsOn(new Date(2027, 5, 15), '6-15').map(e => e.id), ['bday']);
      assert.deepEqual(eventsOn(new Date(2027, 5, 16), '6-15').map(e => e.id), []);
      for (const e of EVENTS) assert.ok(e.jp && e.deco.length === 2, e.id);
    });
    check('cửa hàng: đồ theo mùa chỉ bán trong dịp, quà sinh nhật không bán', () => {
      const p = fresh();
      assert.equal(P.buy(p, 999, 'hd-santa', []).reason, 'season');
      assert.ok(P.buy(p, 999, 'hd-santa', ['xmas']).ok);
      assert.equal(P.buy(p, 999, 'hd-party', ['bday']).reason, 'gift');
      assert.ok(P.buy(p, 999, 'bg-fuji').ok); assert.equal(p.equip.bg, 'bg-fuji');
      for (const it of P.SHOP) if (it.season) assert.ok(it.season === 'bday' || EVENTS.some(e => e.id === it.season), it.id);
      assert.ok(P.birthdayGift(p, 2027)); assert.ok(!P.birthdayGift(p, 2027)); assert.ok(p.owned['hd-party']);
    });
    check('cửa hàng: món nào cũng có hình, mã không trùng', () => {
      assert.equal(new Set(P.SHOP.map(i => i.id)).size, P.SHOP.length);
      const src = ['mochi', 'room'].map(f => readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8')).join('');
      for (const it of P.SHOP) if (it.cat !== 'hp') assert.ok(new RegExp(`'${it.id}': ['\`]<svg`).test(src), `${it.id} chưa có hình`);
    });
    check('album: ghi mốc mới một lần, lưu bộ đồ lúc đạt', () => {
      const p = fresh(); p.equip = { glasses: 'gl-sun' };
      const ctx = { streak: 3, best3: true, level: 1, bought: 1, cmds: 0, cmdTotal: 8, questDays: 0, bday: false, lessonsDone: 0, quizPerfect: false };
      const a = checkAlbum(p, ctx, now);
      assert.deepEqual(a.sort(), ['buy1', 'hello', 'star3', 'streak3']);
      assert.equal(p.album.star3.equip.glasses, 'gl-sun');
      assert.deepEqual(checkAlbum(p, ctx, now), []);
      assert.equal(new Set(MILESTONES.map(m => m.id)).size, MILESTONES.length);
    });
  }
  check('pet: món nào trong SHOP cũng có nhóm hợp lệ, giá > 0, id không trùng', () => {
    const cats = new Set(P.CATS.map(c => c.id));
    assert.equal(new Set(P.SHOP.map(i => i.id)).size, P.SHOP.length);
    for (const it of P.SHOP) { assert.ok(cats.has(it.cat), it.id); assert.ok((it.quest || it.gift ? it.price === 0 : it.price > 0) && it.name, it.id); }
  });
}

console.log(`Hội thoại: ${DIALOGS.length} bài, ${Object.keys(DIALOG_LINE_BY_ID).length} câu`);
console.log(`Từ vựng: ${VOCAB.length}, 会話: ${KAIWA.length}, câu: ${SENTENCES.length}, kana: ${KANA.length}`);
if (fails) { console.error(`${fails} lỗi`); process.exit(1); } else console.log('✓ Tất cả kiểm tra đều qua');

// Đổi giáo trình ngay trong app: live binding của data.js cập nhật cho mọi module.
{
  const { setCourseData, COURSE: _c, onCourseChange } = await import('../js/data.js');
  const data = await import('../js/data.js');
  const fake = [{ no: 26, topic: 'Thử', vocab: 'みる|見る|xem|v2', kaiwa: '', grammar: [], sentences: 'わたし は みます|Tôi xem' }];
  let fired = 0; const off = onCourseChange(() => fired++);
  setCourseData({ id: 'test', level: 'N4', name: 'Thử', range: 'Bài 26' }, fake);
  assert.equal(data.LESSONS.length, 1); assert.equal(data.VOCAB[0].id, 'L26-01'); assert.equal(data.COURSE.id, 'test');
  const { readingsOf } = await import('../js/reading.js');
  await useCourse('n5');
  assert.equal(data.LESSONS.length, 25); assert.equal(data.COURSE.id, 'n5'); assert.equal(fired, 2); off();
  console.log('✓ Đổi giáo trình: dữ liệu cập nhật tại chỗ');
}
