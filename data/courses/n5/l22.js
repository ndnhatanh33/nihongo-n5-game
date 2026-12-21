export default {
  no: 22, topic: 'Mệnh đề bổ nghĩa cho danh từ',
  vocab: `
きます|着ます|mặc (áo)|v2
はきます||mặc (quần), đi (giày)|v1
かぶります||đội (mũ)|v1
かけます||đeo (kính)|v2
うまれます|生まれます|được sinh ra|v2
コート||áo khoác dài
セーター||áo len
スーツ||com-lê
ぼうし|帽子|mũ
めがね|眼鏡|kính
やちん|家賃|tiền thuê nhà
わしつ|和室|phòng kiểu Nhật
ふとん|布団|chăn đệm
アパート||căn hộ
おめでとうございます||chúc mừng|x
します||đeo (cà vạt) — ネクタイを～|v3
わたしたち||chúng tôi, chúng ta
ケーキ||bánh ngọt
おべんとう|お弁当|cơm hộp
ロボット||rô bốt
ユーモア||sự hài hước
つごう|都合|sự thuận tiện, thích hợp (thời gian)
よく||thường, hay (tần suất)|x
えーと||ừ, à (khi đang nghĩ)|x
`,
  // 会話: câu/từ trong phần hội thoại của sách. Chỉ thêm vào CUỐI để giữ tiến độ.
  kaiwa: `
おさがしですか|お探しですか|Anh/chị tìm ~ à?|x|osagashi desu ka
では||Thế, vậy (nhé)|x|dewa
こちら||đây, cái này (lịch sự của これ)|x|kochira
やちん|家賃|tiền thuê nhà|x|yachin
ダイニングキッチン||bếp kèm phòng ăn|x|dainingu kicchin
わしつ|和室|phòng kiểu Nhật|x|washitsu
おしいれ|押し入れ|tủ để chăn đệm trong phòng kiểu Nhật|x|oshiire
ふとん|布団|chăn, đệm kiểu Nhật|x|futon
`,
  dialog: {
    title: 'Mua cặp đựng máy tính',
    scene: 'Lan tìm một chiếc cặp để đựng máy tính.',
    roles: { A: 'Nhân viên', B: 'Lan' },
    lines: `
A|いらっしゃいませ。|いらっしゃいませ。|Xin chào quý khách.
B|すみません。 パソコンを いれる かばんは ありますか。|すみません。パソコンを入れるかばんはありますか。|Xin lỗi, có cặp để đựng máy tính không?
A|はい。 こちらは いかがですか。 かるくて、じょうぶですよ。|はい。こちらはいかがですか。軽くて、丈夫ですよ。|Có ạ. Cái này thì sao ạ? Nhẹ và bền lắm.
B|いいですね。 でも、もう すこし おおきいのは ありますか。|いいですね。でも、もう少し大きいのはありますか。|Được đấy. Nhưng có cái to hơn một chút không?
A|では、こちらの くろい かばんは どうですか。|では、こちらの黒いかばんはどうですか。|Vậy cái cặp màu đen này thì sao ạ?
B|これは いくらですか。|これはいくらですか。|Cái này bao nhiêu tiền?
A|いちまんにせんえんです。|12,000円です。|12.000 yên ạ.
B|じゃ、これを ください。|じゃ、これをください。|Vậy cho tôi cái này.
`,
  },
  grammar: [
    { p: '[thể thông thường] + N', vi: 'Mệnh đề đứng TRƯỚC danh từ để bổ nghĩa (ngược với tiếng Việt).', ex: 'これ は わたし が とった しゃしん です', exVi: 'Đây là bức ảnh tôi đã chụp.' },
    { p: 'Chủ ngữ trong mệnh đề dùng が', vi: 'Trong mệnh đề bổ nghĩa, chủ ngữ đi với が (không dùng は).', ex: 'ミラーさん が うまれた ところ', exVi: 'Nơi anh Miller sinh ra' },
    { p: 'V(từ điển) じかん / やくそく / ようじ', vi: 'Thời gian / lời hẹn / việc để làm gì.', ex: 'あさごはん を たべる じかん が ありません', exVi: 'Tôi không có thời gian ăn sáng.' },
  ],
  sentences: `
これ は わたし が とった しゃしん です|Đây là bức ảnh tôi đã chụp.
めがね を かけて いる ひと は だれ です か|Người đang đeo kính là ai?
ミラーさん が うまれた ところ は ニューヨーク です|Nơi anh Miller sinh ra là New York.
わたし は あさごはん を たべる じかん が ありません|Tôi không có thời gian ăn sáng.
ぼうし を かぶって いる ひと は わたし の あに です|Người đang đội mũ là anh trai tôi.
きのう かった セーター は あたたかい です|Chiếc áo len hôm qua tôi mua rất ấm.
`,
};
