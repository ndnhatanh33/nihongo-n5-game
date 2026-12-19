export default {
  no: 25, topic: 'Điều kiện ～たら, nhượng bộ ～ても',
  vocab: `
かんがえます|考えます|suy nghĩ|v2
つきます|着きます|đến nơi|v1
たります|足ります|đủ|v2
がんばります|頑張ります|cố gắng|v1
いなか|田舎|quê, nông thôn
たいしかん|大使館|đại sứ quán
グループ||nhóm
チャンス||cơ hội
おく|億|trăm triệu
てんきん|転勤|chuyển công tác
もし||nếu|x
いくら||dù bao nhiêu (đi với ～ても)|x
おせわになりました|お世話になりました|cảm ơn đã giúp đỡ|x
とります|取ります|thêm (tuổi) — としを～|v1
いみ|意味|nghĩa, ý nghĩa
もしもし||a-lô|x
`,
  // 会話: câu/từ trong phần hội thoại của sách. Chỉ thêm vào CUỐI để giữ tiến độ.
  kaiwa: `
てんきん|転勤|chuyển nơi làm việc|x|tenkin
こと||việc, chuyện|x|koto
ひま|暇|thời gian rảnh|x|hima
いろいろ おせわに なりました|いろいろ お世話に なりました|Cám ơn anh/chị đã giúp đỡ tôi nhiều|x|iroiro osewa ni narimashita
がんばります|頑張ります|cố, cố gắng|x|ganbarimasu
どうぞ おげんきで|どうぞ お元気で|Chúc anh/chị mạnh khỏe|x|douzo ogenki de
`,
  dialog: {
    title: 'Chia tay trước khi về nước',
    scene: 'Tháng sau Lan về Việt Nam, anh Tanaka chào tạm biệt.',
    roles: { A: 'Tanaka', B: 'Lan' },
    lines: `
A|ランさん、らいげつ ベトナムへ かえりますね。|ランさん、来月ベトナムへ帰りますね。|Chị Lan, tháng sau chị về Việt Nam nhỉ.
B|ええ。 にほんの せいかつは とても たのしかったです。|ええ。日本の生活はとても楽しかったです。|Vâng. Cuộc sống ở Nhật rất vui.
A|かえっても、にほんごの べんきょうを がんばって ください。|帰っても、日本語の勉強を頑張ってください。|Về rồi chị cũng cố gắng học tiếng Nhật nhé.
B|はい。 たなかさんも ベトナムへ きたら、れんらくして ください。|はい。田中さんもベトナムへ来たら、連絡してください。|Vâng. Nếu anh sang Việt Nam thì liên lạc với tôi nhé.
A|ええ、ぜひ。 ハノイを あんないして ください。|ええ、ぜひ。ハノイを案内してください。|Nhất định rồi. Chị dẫn tôi đi tham quan Hà Nội nhé.
B|もちろんです。 おいしい フォーの みせに いきましょう。|もちろんです。おいしいフォーの店に行きましょう。|Tất nhiên. Mình đi quán phở ngon nhé.
A|たのしみです。 おげんきで。|楽しみです。お元気で。|Mong quá. Chúc chị mạnh khỏe.
B|たなかさんも。 ほんとうに ありがとう ございました。|田中さんも。ほんとうにありがとうございました。|Anh cũng vậy. Thật sự cảm ơn anh rất nhiều.
`,
  },
  grammar: [
    { p: '[thể た] ら、～', vi: 'Nếu... thì (giả định). Aい→かったら, Aな/N→だったら.', ex: 'あめ が ふったら、いきません', exVi: 'Nếu trời mưa thì tôi không đi.' },
    { p: 'V たら、～ (khi chắc chắn xảy ra)', vi: 'Sau khi / khi... thì (sự việc chắc chắn sẽ xảy ra).', ex: 'えき に ついたら、でんわして ください', exVi: 'Khi đến ga thì gọi điện cho tôi nhé.' },
    { p: 'V て も / Aい→くても / Aな・N→でも', vi: 'Dù... cũng... (nhượng bộ).', ex: 'あめ が ふって も、いきます', exVi: 'Dù trời mưa tôi cũng đi.' },
    { p: 'もし ～たら / いくら ～ても', vi: 'もし nhấn mạnh giả định; いくら nhấn mạnh "dù bao nhiêu".', ex: 'いくら かんがえて も、わかりません', exVi: 'Dù nghĩ bao nhiêu cũng không hiểu.' },
  ],
  sentences: `
あめ が ふったら いきません|Nếu trời mưa thì tôi không đi.
おかね が あったら いえ を かいたい です|Nếu có tiền tôi muốn mua nhà.
えき に ついたら でんわして ください|Khi đến ga thì gọi điện cho tôi nhé.
いくら かんがえて も わかりません|Dù nghĩ bao nhiêu cũng không hiểu.
あめ が ふって も いきます|Dù trời mưa tôi cũng đi.
もし じかん が あったら いっしょに いきましょう|Nếu có thời gian thì cùng đi nhé.
`,
};
