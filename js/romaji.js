// Chuyển kana (hiragana/katakana) sang romaji kiểu Hepburn.
const SINGLE = {
  あ:'a',い:'i',う:'u',え:'e',お:'o',
  か:'ka',き:'ki',く:'ku',け:'ke',こ:'ko',
  さ:'sa',し:'shi',す:'su',せ:'se',そ:'so',
  た:'ta',ち:'chi',つ:'tsu',て:'te',と:'to',
  な:'na',に:'ni',ぬ:'nu',ね:'ne',の:'no',
  は:'ha',ひ:'hi',ふ:'fu',へ:'he',ほ:'ho',
  ま:'ma',み:'mi',む:'mu',め:'me',も:'mo',
  や:'ya',ゆ:'yu',よ:'yo',
  ら:'ra',り:'ri',る:'ru',れ:'re',ろ:'ro',
  わ:'wa',を:'wo',ん:'n',
  が:'ga',ぎ:'gi',ぐ:'gu',げ:'ge',ご:'go',
  ざ:'za',じ:'ji',ず:'zu',ぜ:'ze',ぞ:'zo',
  だ:'da',ぢ:'ji',づ:'zu',で:'de',ど:'do',
  ば:'ba',び:'bi',ぶ:'bu',べ:'be',ぼ:'bo',
  ぱ:'pa',ぴ:'pi',ぷ:'pu',ぺ:'pe',ぽ:'po',
  ゔ:'vu', '～':'~', '〜':'~',
  ぁ:'a',ぃ:'i',ぅ:'u',ぇ:'e',ぉ:'o',ゃ:'ya',ゅ:'yu',ょ:'yo',ゎ:'wa',
};

const YOON_BASE = {
  き:'ky',ぎ:'gy',し:'sh',じ:'j',ち:'ch',ぢ:'j',に:'ny',ひ:'hy',び:'by',ぴ:'py',み:'my',り:'ry',
};
const SMALL_Y = { ゃ:'a', ゅ:'u', ょ:'o' };

const EXTENDED = {
  ふぁ:'fa',ふぃ:'fi',ふぇ:'fe',ふぉ:'fo',
  てぃ:'ti',でぃ:'di',とぅ:'tu',どぅ:'du',
  うぃ:'wi',うぇ:'we',うぉ:'wo',
  しぇ:'she',じぇ:'je',ちぇ:'che',
  ゔぁ:'va',ゔぃ:'vi',ゔぇ:'ve',ゔぉ:'vo',
};

export function toHiragana(str) {
  let out = '';
  for (const ch of str) {
    const c = ch.codePointAt(0);
    out += (c >= 0x30a1 && c <= 0x30f6) ? String.fromCodePoint(c - 0x60) : ch;
  }
  return out;
}

export function toKatakana(str) {
  let out = '';
  for (const ch of str) {
    const c = ch.codePointAt(0);
    out += (c >= 0x3041 && c <= 0x3096) ? String.fromCodePoint(c + 0x60) : ch;
  }
  return out;
}

const VOWEL_RE = /[aeiou]$/;

export function kanaToRomaji(input) {
  const s = [...toHiragana(input)];
  let out = '';
  let doubleNext = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    const next = s[i + 1];
    if (ch === 'っ') { doubleNext = true; continue; }
    if (ch === 'ー') {
      const m = out.match(VOWEL_RE);
      out += m ? m[0] : '-';
      continue;
    }
    let r = null;
    if (next && EXTENDED[ch + next]) { r = EXTENDED[ch + next]; i++; }
    else if (next && SMALL_Y[next] && YOON_BASE[ch]) { r = YOON_BASE[ch] + SMALL_Y[next]; i++; }
    else if (SINGLE[ch] !== undefined) { r = SINGLE[ch]; }
    else { r = ch; }
    if (doubleNext) {
      if (r.startsWith('ch')) r = 't' + r;
      else if (/^[a-z]/.test(r) && !/^[aeiou]/.test(r)) r = r[0] + r;
      doubleNext = false;
    }
    out += r;
  }
  if (doubleNext) out += 't';
  return out;
}

// Romaji cho câu đã tách token bằng khoảng trắng (trợ từ は/へ/を đọc là wa/e/o).
const PARTICLE_READ = { は: 'wa', へ: 'e', を: 'o' };
export function sentenceToRomaji(tokens) {
  return tokens.map(t => PARTICLE_READ[t] ?? kanaToRomaji(t)).join(' ');
}

// Romaji cho câu hội thoại: kana đã tách cụm bằng dấu cách, có dấu câu.
// Trợ từ は/へ/を ở cuối cụm đọc là wa/e/o.
const PUNCT_ROMAJI = { '。': '.', '、': ',', '？': '?', '！': '!', '?': '?', '!': '!', '「': '"', '」': '"', '…': '…', '・': ' ', '（': '(', '）': ')' };
const WHOLE_WORD = { こんにちは: 'konnichiwa', こんばんは: 'konbanwa', では: 'dewa' };
export function dialogRomaji(kana) {
  const toks = String(kana).replace(/[。、？！?!「」…・（）]/g, m => ` ${m} `).split(/\s+/).filter(Boolean);
  let quoteOpen = false;
  const out = toks.map(t => {
    if (t === '「' || t === '」') { quoteOpen = t === '「'; return t === '「' ? '"' : '"'; }
    if (t in PUNCT_ROMAJI) return PUNCT_ROMAJI[t];
    if (WHOLE_WORD[t]) return WHOLE_WORD[t];
    const last = t.slice(-1);
    if (t.length > 1 && PARTICLE_READ[last]) return kanaToRomaji(t.slice(0, -1)) + ' ' + PARTICLE_READ[last];
    return kanaToRomaji(t);
  }).join(' ');
  void quoteOpen;
  return out
    .replace(/ ([.,?!…])/g, '$1')
    .replace(/…+/g, '...')
    .replace(/" ([^"]*?) "/g, '"$1"')
    .replace(/\s+/g, ' ').trim();
}

// ---------- Romaji → hiragana (gõ từ bằng bàn phím thường) ----------
// Nhận cả kiểu Hepburn (shi, tsu, ji) lẫn kiểu gõ máy Nhật (si, tu, zi). Phần chưa gõ xong giữ nguyên chữ Latin.
const R2K = (() => {
  const t = {};
  const add = (r, k) => { t[r] ??= k; };
  for (const [k, r] of Object.entries(SINGLE)) if (/^[a-z]+$/.test(r) && !'ぁぃぅぇぉゃゅょゎん'.includes(k)) add(r, k);
  for (const [k, r] of Object.entries(YOON_BASE)) for (const [y, v] of Object.entries(SMALL_Y)) add(r + v, k + y);
  for (const [k, r] of Object.entries(EXTENDED)) if (!['tu', 'du'].includes(r)) add(r, k);
  Object.assign(t, { si: 'し', ti: 'ち', tu: 'つ', hu: 'ふ', zi: 'じ', di: 'ぢ', du: 'づ', thi: 'てぃ', dhi: 'でぃ', twu: 'とぅ' });
  for (const [a, b] of [['sy', 'し'], ['ty', 'ち'], ['cy', 'ち'], ['zy', 'じ'], ['jy', 'じ'], ['dy', 'ぢ']])
    for (const [y, v] of Object.entries(SMALL_Y)) t[a + v] = b + y;
  return t;
})();
export function romajiToKana(input) {
  const s = String(input).normalize('NFKC').toLowerCase().replace(/[āâ]/g, 'aa').replace(/[īî]/g, 'ii').replace(/[ūû]/g, 'uu').replace(/[ēê]/g, 'ee').replace(/[ōô]/g, 'ou').replace(/[’`]/g, "'");
  let out = '', i = 0;
  while (i < s.length) {
    const c = s[i], n = s[i + 1];
    if (c === '-') { out += 'ー'; i++; continue; }
    if (c === ' ') { i++; continue; }
    if (c === 'n' && (n === undefined || n === "'" || n === ' ' || !/[aiueoy]/.test(n))) {
      if (!out.endsWith('ん')) out += 'ん';
      i += n === "'" ? 2 : 1; continue;
    }
    if (/[bcdfghjklmpqrstvwxyz]/.test(c) && (c === n || (c === 't' && s.startsWith('tch', i)))) { out += 'っ'; i++; continue; }
    const len = [4, 3, 2, 1].find(k => R2K[s.slice(i, i + k)] && i + k <= s.length);
    if (len) { out += R2K[s.slice(i, i + len)]; i += len; } else { out += c; i++; }
  }
  return out;
}

// Dạng chuẩn để so hai cách viết: katakana → hiragana, "ー" → nguyên âm kéo dài (コーヒー = こおひい). Số ký tự giữ nguyên.
export function kanaKey(str) {
  let out = '';
  for (const ch of toHiragana(String(str).normalize('NFKC'))) {
    if (ch !== 'ー') { out += ch; continue; }
    const v = kanaToRomaji(out.slice(-1)).slice(-1);
    out += { a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お' }[v] || ch;
  }
  return out;
}

const CLEAN = /[\s、。,.?!？！「」…・~～〜"（）()]/g;
// Người học gõ đúng từ chưa? input: romaji, kana hoặc chữ Hán. target: { kana, kanji, romaji }.
export function typedOK(input, { kana, kanji = '', romaji = '' }) {
  const raw = String(input).normalize('NFKC').replace(CLEAN, '');
  if (!raw) return false;
  const k = kana.normalize('NFKC').replace(CLEAN, '');
  if (kanji && raw === kanji.normalize('NFKC').replace(CLEAN, '')) return true;
  if (!/[a-z]/i.test(raw)) return kanaKey(raw) === kanaKey(k);
  // Gõ romaji: ぢ/じ, づ/ず đọc giống nhau; trợ từ は đọc "wa"; "ん" trước nguyên âm có thể viết không dấu '.
  const loose = x => kanaKey(x).replace(/ぢ/g, 'じ').replace(/づ/g, 'ず');
  const letters = x => x.toLowerCase().replace(/[^a-z]/g, '');
  const got = loose(romajiToKana(raw));
  return got === loose(k) || got === loose(k).replace(/は$/, 'わ') || (!!romaji && letters(raw) === letters(romaji)) || letters(raw) === letters(kanaToRomaji(k));
}
