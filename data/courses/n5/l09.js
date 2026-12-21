export default {
  no: 9, topic: 'Sở thích, khả năng, lý do',
  vocab: `
わかります|分かります|hiểu|v1
あります||có (sở hữu)|v1
すき|好き|thích|na
きらい|嫌い|ghét|na
じょうず|上手|giỏi|na
へた|下手|kém|na
のみもの|飲み物|đồ uống
りょうり|料理|món ăn, nấu ăn
スポーツ||thể thao
やきゅう|野球|bóng chày
サッカー||bóng đá
おんがく|音楽|âm nhạc
うた|歌|bài hát
え|絵|tranh
かんじ|漢字|chữ Hán
ひらがな||chữ Hiragana
カタカナ||chữ Katakana
じかん|時間|thời gian
ようじ|用事|việc bận
やくそく|約束|lời hẹn
おっと|夫|chồng (tôi)
つま|妻|vợ (tôi)
こども|子ども|trẻ con, con cái
よく||tốt, rõ|x
だいたい||đại khái|x
たくさん||nhiều|x
すこし|少し|một chút|x
ぜんぜん|全然|hoàn toàn (không)|x
どうして||tại sao|x
ダンス||nhảy, khiêu vũ
りょこう|旅行|du lịch
クラシック||nhạc cổ điển
ジャズ||nhạc jazz
コンサート||buổi hòa nhạc
カラオケ||karaoke
かぶき|歌舞伎|Kabuki (ca kịch truyền thống Nhật)
じ|字|chữ
ローマじ|ローマ字|chữ La Mã (romaji)
こまかいおかね|細かいお金|tiền lẻ
チケット||vé
アルバイト||việc làm thêm
ごしゅじん|ご主人|chồng (người khác)
しゅじん|主人|chồng (tôi)
おくさん|奥さん|vợ (người khác)
かない|家内|vợ (tôi)
はやく|早く|sớm, nhanh|x
～から||vì ~|x
かしてください|貸してください|hãy cho tôi mượn|x
いいですよ||được chứ, được ạ|x
ざんねんです|残念です|tiếc quá, đáng tiếc là…|x
`,
  // 会話: câu/từ trong phần hội thoại của sách. Chỉ thêm vào CUỐI để giữ tiến độ.
  kaiwa: `
ああ||À, ôi|x|aa
いっしょに いかがですか|一緒に いかがですか|Anh/chị cùng ~ với tôi không?|x|issho ni ikaga desu ka
～は ちょっと…||~ thì có lẽ không được rồi (từ chối khéo)|x|~wa chotto
だめですか||Không được à?|x|dame desu ka
また こんど おねがいします|また 今度 お願いします|Hẹn anh/chị lần sau vậy (từ chối khéo)|x|mata kondo onegaishimasu
`,
  dialog: {
    title: 'Từ chối lời mời',
    scene: 'Anh Tanaka rủ Lan xem bóng đá, nhưng chủ nhật Lan bận.',
    roles: { A: 'Tanaka', B: 'Lan' },
    lines: `
A|ランさん、サッカーが すきですか。|ランさん、サッカーが好きですか。|Chị Lan có thích bóng đá không?
B|ええ、だいすきです。|ええ、大好きです。|Có, tôi rất thích.
A|にちようびに サッカーの しあいが あります。 いっしょに みませんか。|日曜日にサッカーの試合があります。一緒に見ませんか。|Chủ nhật có trận bóng đá. Mình cùng xem không?
B|にちようびですか。 にちようびは ちょっと……。|日曜日ですか。日曜日はちょっと……。|Chủ nhật à? Chủ nhật thì hơi...
B|ははが ベトナムから きますから、……。|母がベトナムから来ますから、……。|Vì mẹ tôi từ Việt Nam sang...
A|そうですか。 ざんねんですね。|そうですか。残念ですね。|Vậy à. Tiếc quá nhỉ.
B|すみません。 また こんど おねがいします。|すみません。また今度お願いします。|Xin lỗi anh. Hẹn anh lần sau nhé.
`,
  },
  grammar: [
    { p: 'N が すき / きらい / じょうず / へた です', vi: 'Đối tượng của thích, ghét, giỏi, kém đi với が.', ex: 'わたし は おんがく が すき です', exVi: 'Tôi thích âm nhạc.' },
    { p: 'N が わかります / あります', vi: 'Hiểu cái gì, có cái gì cũng dùng が.', ex: 'かんじ が わかります', exVi: 'Tôi hiểu chữ Hán.' },
    { p: 'よく / だいたい / すこし / ぜんぜん', vi: 'Mức độ: rõ – đại khái – một chút – hoàn toàn không (ぜんぜん đi với phủ định).', ex: 'えいご が ぜんぜん わかりません', exVi: 'Tôi hoàn toàn không hiểu tiếng Anh.' },
    { p: 'Câu1 から、Câu2', vi: 'から = vì (lý do đứng trước). Hỏi lý do: どうして.', ex: 'じかん が ありません から、いきません', exVi: 'Vì không có thời gian nên tôi không đi.' },
  ],
  sentences: `
わたし は おんがく が すき です|Tôi thích âm nhạc.
ミラーさん は りょうり が じょうず です|Anh Miller nấu ăn giỏi.
わたし は かんじ が すこし わかります|Tôi hiểu chữ Hán một chút.
わたし は きょう じかん が ありません|Hôm nay tôi không có thời gian.
ようじ が あります から かえります|Vì có việc bận nên tôi về.
わたし は カタカナ が よく わかります|Tôi hiểu rõ chữ Katakana.
`,
};
