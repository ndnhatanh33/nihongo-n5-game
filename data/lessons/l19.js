export default {
  no: 19, topic: 'Thể た: kinh nghiệm, liệt kê, thay đổi',
  vocab: `
のぼります|登ります|leo|v1
とまります|泊まります|trọ, nghỉ lại|v1
そうじします|掃除します|dọn dẹp|v3
せんたくします|洗濯します|giặt giũ|v3
なります||trở nên|v1
ねむい|眠い|buồn ngủ|i
つよい|強い|mạnh|i
よわい|弱い|yếu|i
れんしゅう|練習|luyện tập
ゴルフ||golf
すもう|相撲|vật sumo
ちょうし|調子|tình trạng
いちど|一度|một lần|x
いちども|一度も|chưa lần nào (+phủ định)|x
だんだん||dần dần|x
もうすぐ||sắp|x
でも||nhưng|x
ダイエット||ăn kiêng
おちゃ|お茶|trà đạo
ひ|日|ngày
おかげさまで||nhờ trời / nhờ anh chị mà... (cảm ơn sự giúp đỡ)|x
`,
  // 会話: câu/từ trong phần hội thoại của sách. Chỉ thêm vào CUỐI để giữ tiến độ.
  kaiwa: `
かんぱい|乾杯|Cạn chén! Nâng cốc!|x|kanpai
ダイエット||ăn kiêng, giảm cân|x|daietto
むり|無理|không thể, quá sức|x|muri
からだに いい|体に いい|tốt cho sức khỏe|x|karada ni ii
`,
  dialog: {
    title: 'Đã từng xem sumo chưa?',
    scene: 'Anh Tanaka hỏi Lan về sumo và ngày nghỉ.',
    roles: { A: 'Tanaka', B: 'Lan' },
    lines: `
A|ランさん、すもうを みた ことが ありますか。|ランさん、相撲を見たことがありますか。|Chị Lan đã từng xem sumo chưa?
B|いいえ、まだ ありません。|いいえ、まだありません。|Chưa, tôi chưa xem lần nào.
A|おもしろいですよ。 らいげつ おおさかで しあいが あります。|おもしろいですよ。来月大阪で試合があります。|Thú vị lắm đấy. Tháng sau có giải đấu ở Osaka.
B|そうですか。 ぜひ みたいです。|そうですか。ぜひ見たいです。|Thế à. Tôi rất muốn xem.
A|やすみの ひは なにを しますか。|休みの日は何をしますか。|Ngày nghỉ chị thường làm gì?
B|そうじを したり、かいものに いったり します。|掃除をしたり、買い物に行ったりします。|Tôi dọn dẹp, đi mua sắm, v.v.
A|にほんごの べんきょうは どうですか。|日本語の勉強はどうですか。|Việc học tiếng Nhật thế nào?
B|すこし おもしろく なりました。|少しおもしろくなりました。|Đã thấy thú vị hơn một chút rồi.
`,
  },
  grammar: [
    { p: 'Thể た', vi: 'Cách tạo giống thể て, chỉ đổi て→た, で→だ: かいて→かいた, のんで→のんだ.', ex: 'いきます → いった、 します → した', exVi: '' },
    { p: 'V た こと が あります', vi: 'Đã từng làm gì (kinh nghiệm).', ex: 'ふじさん に のぼった こと が あります', exVi: 'Tôi đã từng leo núi Phú Sĩ.' },
    { p: 'V1 たり、V2 たり します', vi: 'Liệt kê vài hành động tiêu biểu: lúc thì..., lúc thì...', ex: 'にちようび は そうじしたり、せんたくしたり します', exVi: 'Chủ nhật tôi dọn dẹp, giặt giũ...' },
    { p: 'Aい→く / Aな・N→に なります', vi: 'Trở nên, trở thành.', ex: 'さむく なりました', exVi: 'Trời đã trở lạnh.' },
  ],
  sentences: `
わたし は ふじさん に のぼった こと が あります|Tôi đã từng leo núi Phú Sĩ.
にちようび は そうじしたり せんたくしたり します|Chủ nhật tôi dọn dẹp, giặt giũ...
だんだん さむく なりました|Trời dần dần trở lạnh.
ミラーさん は にほんご が じょうず に なりました|Tiếng Nhật của anh Miller đã giỏi lên.
わたし は すもう を みた こと が ありません|Tôi chưa từng xem sumo.
らいねん だいがくせい に なります|Năm sau tôi sẽ thành sinh viên.
`,
};
