export default {
  no: 1, topic: 'Giới thiệu bản thân',
  vocab: `
わたし|私|tôi
あなた||anh, chị, ông, bà, bạn (ngôi thứ hai)
あのひと|あの人|người kia
せんせい|先生|thầy, cô (không dùng khi nói nghề của chính mình)
きょうし|教師|giáo viên
がくせい|学生|học sinh, sinh viên
かいしゃいん|会社員|nhân viên công ty
ぎんこういん|銀行員|nhân viên ngân hàng
いしゃ|医者|bác sĩ
けんきゅうしゃ|研究者|nhà nghiên cứu
エンジニア||kỹ sư
だいがく|大学|trường đại học
びょういん|病院|bệnh viện
だれ||ai
なんさい|何歳|mấy tuổi
にほん|日本|Nhật Bản
ベトナム||Việt Nam
ベトナムじん|ベトナム人|người Việt Nam
はい||vâng, có|x
いいえ||không|x
はじめまして||rất hân hạnh (lần đầu gặp)|x
どうぞよろしく||rất mong được giúp đỡ (câu kết khi tự giới thiệu)|x
しゃいん|社員|nhân viên công ty ~ (đi kèm tên công ty)
あのかた|あの方|vị kia (lịch sự của あのひと)
どなた||vị nào (lịch sự của だれ)|x
～さん||anh, chị, ông, bà ~ (gắn sau tên người khác)|x
～ちゃん||bé ~ (gắn sau tên trẻ em)|x
～じん|～人|người nước ~|x
～さい|～歳|~ tuổi|x
おいくつ||bao nhiêu tuổi (lịch sự của なんさい)|x
～からきました|～から来ました|tôi đến từ ~|x
しつれいですが|失礼ですが|xin lỗi, cho hỏi… (khi hỏi tên, địa chỉ)|x
おなまえは|お名前は|tên anh/chị là gì?|x|onamae wa
こちらは～さんです||đây là anh/chị ~|x|kochira wa ~san desu
`,
  dialog: {
    title: 'Làm quen ở buổi gặp mặt',
    scene: 'Lan gặp anh Tanaka lần đầu và tự giới thiệu.',
    roles: { A: 'Tanaka', B: 'Lan' },
    lines: `
A|はじめまして。 たなかです。|はじめまして。田中です。|Rất vui được gặp chị. Tôi là Tanaka.
B|はじめまして。 わたしは ランです。|はじめまして。私はランです。|Rất vui được gặp anh. Tôi là Lan.
B|ベトナムから きました。|ベトナムから来ました。|Tôi đến từ Việt Nam.
A|ランさんは がくせいですか。|ランさんは学生ですか。|Chị Lan là sinh viên phải không?
B|はい、がくせいです。 さくらだいがくの がくせいです。|はい、学生です。さくら大学の学生です。|Vâng, tôi là sinh viên Đại học Sakura.
A|そうですか。 わたしは かいしゃいんです。|そうですか。私は会社員です。|Thế à. Tôi là nhân viên công ty.
B|どうぞ よろしく おねがいします。|どうぞよろしくお願いします。|Rất mong được anh giúp đỡ.
A|こちらこそ、どうぞ よろしく。|こちらこそ、どうぞよろしく。|Tôi cũng vậy, rất mong được giúp đỡ.
`,
  },
  grammar: [
    { p: 'N1 は N2 です', vi: 'N1 là N2. Trợ từ は (đọc "wa") đánh dấu chủ đề câu.', ex: 'わたし は がくせい です', exVi: 'Tôi là sinh viên.' },
    { p: 'N1 は N2 じゃ ありません', vi: 'N1 không phải là N2 (phủ định của です).', ex: 'わたし は いしゃ じゃ ありません', exVi: 'Tôi không phải là bác sĩ.' },
    { p: 'Câu + か', vi: 'Thêm か cuối câu để thành câu hỏi. Trả lời: はい / いいえ.', ex: 'あなた は せんせい です か', exVi: 'Bạn là giáo viên phải không?' },
    { p: 'N も', vi: 'も = "cũng", thay cho は khi thông tin giống câu trước.', ex: 'わたし も がくせい です', exVi: 'Tôi cũng là sinh viên.' },
    { p: '～さん / ～ちゃん', vi: 'Gắn sau họ hoặc tên người khác để lịch sự; không dùng cho chính mình. Với trẻ em dùng ～ちゃん. Khi đã biết tên người nghe, gọi tên + さん thay cho あなた.', ex: 'ミラーさん は がくせい です か', exVi: 'Anh Miller là sinh viên phải không?' },
    { p: 'N1 の N2', vi: 'の nối hai danh từ: N2 thuộc về / của N1.', ex: 'わたし は さくらだいがく の がくせい です', exVi: 'Tôi là sinh viên trường ĐH Sakura.' },
  ],
  sentences: `
わたし は ベトナムじん です|Tôi là người Việt Nam.
ミラーさん は がくせい です か|Anh Miller là sinh viên phải không?
ミラーさん は せんせい じゃ ありません|Anh Miller không phải là giáo viên.
わたし も かいしゃいん です|Tôi cũng là nhân viên công ty.
あの ひと は だれ です か|Người kia là ai vậy?
わたし は さくらだいがく の がくせい です|Tôi là sinh viên trường ĐH Sakura.
`,
};
