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
