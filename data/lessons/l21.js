export default {
  no: 21, topic: 'Ý kiến & trích dẫn: ～と思います・～と言いました',
  vocab: `
おもいます|思います|nghĩ|v1
いいます|言います|nói|v1
かちます|勝ちます|thắng|v1
まけます|負けます|thua|v2
やくにたちます|役に立ちます|có ích|v1
むだ|無駄|lãng phí|na
ふべん|不便|bất tiện|na
すごい||giỏi, tuyệt|i
せいじ|政治|chính trị
ニュース||tin tức
スピーチ||bài phát biểu
しあい|試合|trận đấu
アルバイト||việc làm thêm
いけん|意見|ý kiến
はなし|話|câu chuyện
こうつう|交通|giao thông
さいきん|最近|gần đây|x
たぶん||có lẽ|x
きっと||chắc chắn|x
ほんとうに||thật sự|x
あります||(lễ hội) được tổ chức — おまつりが～|v1
うごきます|動きます|chuyển động, chạy (máy)|v1
やめます||bỏ, thôi (việc công ty) — かいしゃを～|v2
きをつけます|気をつけます|chú ý, cẩn thận|v2|ki o tsukemasu
りゅうがくします|留学します|du học|v3
ほんとう||sự thật
うそ||sự giả dối, nói dối
じどうしゃ|自動車|ô tô
ぶっか|物価|vật giá, giá cả
ほうそう|放送|phát thanh, truyền hình
アニメ||phim hoạt hình (Nhật)
マンガ||truyện tranh
デザイン||thiết kế
ゆめ|夢|giấc mơ
てんさい|天才|thiên tài
ちきゅう|地球|trái đất
つき|月|mặt trăng
そんなに||(không) ~ lắm, đến mức đó|x
～について||về ~|x
`,
  // 会話: câu/từ trong phần hội thoại của sách. Chỉ thêm vào CUỐI để giữ tiến độ.
  kaiwa: `
ひさしぶりですね|久しぶりですね|Đã lâu không gặp anh/chị|x|hisashiburi desu ne
～でも のみませんか|～でも 飲みませんか|Anh/chị uống ~ nhé?|x|~demo nomimasen ka
もちろん||tất nhiên, dĩ nhiên|x|mochiron
もう かえらないと…|もう 帰らないと…|Tôi phải về bây giờ không thì…|x|mou kaeranai to
`,
  dialog: {
    title: 'Ngày mai trời có mưa không?',
    scene: 'Anh Tanaka định đi dã ngoại, hỏi Lan về thời tiết.',
    roles: { A: 'Tanaka', B: 'Lan' },
    lines: `
A|ランさん、あしたは あめが ふると おもいますか。|ランさん、あしたは雨が降ると思いますか。|Chị Lan nghĩ mai trời có mưa không?
B|ニュースで あしたは はれると いって いましたよ。|ニュースであしたは晴れると言っていましたよ。|Bản tin nói mai trời nắng đấy.
A|よかった。 あした ハイキングに いきますから。|よかった。あしたハイキングに行きますから。|Tốt quá. Vì mai tôi đi dã ngoại leo núi.
B|いいですね。 やまは すずしいでしょう？|いいですね。山は涼しいでしょう？|Hay nhỉ. Trên núi chắc mát phải không?
A|ええ、すずしいと おもいます。 ランさんも いっしょに どうですか。|ええ、涼しいと思います。ランさんも一緒にどうですか。|Ừ, tôi nghĩ là mát. Chị Lan đi cùng không?
B|ざんねんですが、あしたは しごとが あります。|残念ですが、あしたは仕事があります。|Tiếc quá, mai tôi có việc.
A|そうですか。 じゃ、こんど いきましょう。|そうですか。じゃ、今度行きましょう。|Vậy à. Thế lần sau cùng đi nhé.
`,
  },
  grammar: [
    { p: '[thể thông thường] と おもいます', vi: 'Tôi nghĩ là... (phỏng đoán hoặc ý kiến).', ex: 'あした は あめ が ふる と おもいます', exVi: 'Tôi nghĩ mai trời sẽ mưa.' },
    { p: 'N について どう おもいます か', vi: 'Hỏi ý kiến về N.', ex: 'にほん の こうつう に ついて どう おもいます か', exVi: 'Bạn nghĩ sao về giao thông Nhật?' },
    { p: '「câu」/ [thể thông thường] と いいました', vi: 'Trích dẫn trực tiếp hoặc gián tiếp lời ai đó.', ex: 'せんせい は あした しけん が ある と いいました', exVi: 'Thầy nói mai có bài kiểm tra.' },
    { p: '[thể thông thường] でしょう?', vi: 'Xác nhận sự đồng tình của người nghe: "...nhỉ?"', ex: 'あした パーティー に いく でしょう?', exVi: 'Mai bạn đi tiệc chứ nhỉ?' },
  ],
  sentences: `
あした は あめ が ふる と おもいます|Tôi nghĩ ngày mai trời sẽ mưa.
にほん は ぶっか が たかい と おもいます|Tôi nghĩ vật giá ở Nhật đắt.
せんせい は あした しけん が ある と いいました|Thầy giáo nói ngày mai có bài kiểm tra.
かれ は たぶん こない と おもいます|Tôi nghĩ có lẽ anh ấy sẽ không đến.
にほん の こうつう に ついて どう おもいます か|Bạn nghĩ sao về giao thông của Nhật?
この ほん は やくにたつ と おもいます|Tôi nghĩ quyển sách này có ích.
`,
};
