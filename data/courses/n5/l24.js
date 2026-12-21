export default {
  no: 24, topic: 'Cho – nhận hành động: くれます・～てあげます',
  vocab: `
くれます||cho (tôi)|v2
つれていきます|連れて行きます|dẫn đi|v1
つれてきます|連れて来ます|dẫn đến|v3
おくります|送ります|tiễn, đưa (ai)|v1
しょうかいします|紹介します|giới thiệu|v3
あんないします|案内します|hướng dẫn, dẫn đường|v3
せつめいします|説明します|giải thích|v3
おじいさん||ông
おばあさん||bà
じゅんび|準備|chuẩn bị
ひっこし|引っ越し|chuyển nhà
おかし|お菓子|bánh kẹo
ぜんぶ|全部|toàn bộ|x
じぶんで|自分で|tự mình|x
ほかに||ngoài ra|x
なおします|直します|chữa, sửa|v1
おじいちゃん||ông (thân mật)
おばあちゃん||bà (thân mật)
`,
  // 会話: câu/từ trong phần hội thoại của sách. Chỉ thêm vào CUỐI để giữ tiến độ.
  kaiwa: `
ほかに||ngoài ra, bên cạnh đó|x|hoka ni
`,
  dialog: {
    title: 'Cho và nhận giúp đỡ',
    scene: 'Lan và anh Tanaka nói chuyện về chiếc áo len và bản báo cáo.',
    roles: { A: 'Tanaka', B: 'Lan' },
    lines: `
A|ランさん、すてきな セーターですね。|ランさん、すてきなセーターですね。|Chị Lan, áo len đẹp quá.
B|ありがとう ございます。 ははが おくって くれました。|ありがとうございます。母が送ってくれました。|Cảm ơn anh. Mẹ tôi gửi cho đấy.
A|そうですか。 あ、その にもつ、もちましょうか。|そうですか。あ、その荷物、持ちましょうか。|Thế à. À, để tôi xách đồ giúp nhé?
B|すみません。 おねがいします。|すみません。お願いします。|Phiền anh quá, nhờ anh.
---
B|たなかさん、レポートは だれに みて もらいましたか。|田中さん、レポートはだれに見てもらいましたか。|Anh Tanaka, anh nhờ ai xem báo cáo giúp vậy?
A|やまださんに みて もらいました。|山田さんに見てもらいました。|Tôi nhờ anh Yamada xem giúp.
A|ランさんの レポートは わたしが みて あげますよ。|ランさんのレポートは私が見てあげますよ。|Báo cáo của chị Lan để tôi xem giúp cho.
B|ほんとうですか。 ありがとう ございます。|ほんとうですか。ありがとうございます。|Thật ạ? Cảm ơn anh.
`,
  },
  grammar: [
    { p: '(ひと が) わたし に N を くれます', vi: 'Ai đó cho TÔI (hoặc người nhà tôi) cái gì.', ex: 'ともだち が わたし に ほん を くれました', exVi: 'Bạn đã cho tôi quyển sách.' },
    { p: 'V て あげます', vi: 'Làm gì cho người khác (tránh dùng trực tiếp với người trên).', ex: 'いもうと に しゅくだい を おしえて あげました', exVi: 'Tôi đã dạy bài tập cho em gái.' },
    { p: 'V て もらいます', vi: 'Được ai đó làm cho (người làm đi với に).', ex: 'ともだち に しゃしん を とって もらいました', exVi: 'Tôi được bạn chụp ảnh cho.' },
    { p: 'V て くれます', vi: 'Ai đó làm cho tôi (thể hiện biết ơn, người làm đi với が).', ex: 'はは が セーター を おくって くれました', exVi: 'Mẹ đã gửi áo len cho tôi.' },
  ],
  sentences: `
ともだち が わたし に ほん を くれました|Bạn đã cho tôi quyển sách.
わたし は いもうと に にほんご を おしえて あげました|Tôi đã dạy tiếng Nhật cho em gái.
はは が わたし に セーター を おくって くれました|Mẹ đã gửi cho tôi chiếc áo len.
わたし は ともだち に しゃしん を とって もらいました|Tôi được bạn chụp ảnh cho.
せんせい が えき まで つれていって くれました|Thầy giáo đã dẫn tôi đến nhà ga.
ミラーさん が まち を あんないして くれました|Anh Miller đã dẫn tôi đi tham quan phố.
`,
};
