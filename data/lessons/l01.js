export default {
  no: 1, topic: 'Giới thiệu bản thân',
  vocab: `
わたし|私|tôi
あなた||bạn, anh, chị
あのひと|あの人|người kia
せんせい|先生|thầy, cô giáo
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
どうぞよろしく||rất mong được giúp đỡ|x
`,
  grammar: [
    { p: 'N1 は N2 です', vi: 'N1 là N2. Trợ từ は (đọc "wa") đánh dấu chủ đề câu.', ex: 'わたし は がくせい です', exVi: 'Tôi là sinh viên.' },
    { p: 'N1 は N2 じゃ ありません', vi: 'N1 không phải là N2 (phủ định của です).', ex: 'わたし は いしゃ じゃ ありません', exVi: 'Tôi không phải là bác sĩ.' },
    { p: 'Câu + か', vi: 'Thêm か cuối câu để thành câu hỏi. Trả lời: はい / いいえ.', ex: 'あなた は せんせい です か', exVi: 'Bạn là giáo viên phải không?' },
    { p: 'N も', vi: 'も = "cũng", thay cho は khi thông tin giống câu trước.', ex: 'わたし も がくせい です', exVi: 'Tôi cũng là sinh viên.' },
    { p: 'N1 の N2', vi: 'の nối hai danh từ: N2 thuộc về / của N1.', ex: 'わたし は さくらだいがく の がくせい です', exVi: 'Tôi là sinh viên trường ĐH Sakura.' },
  ],
  sentences: `
わたし は ベトナムじん です|Tôi là người Việt Nam.
ハンさん は がくせい です か|Bạn Hân là sinh viên phải không?
ミラーさん は せんせい じゃ ありません|Anh Miller không phải là giáo viên.
わたし も かいしゃいん です|Tôi cũng là nhân viên công ty.
あの ひと は だれ です か|Người kia là ai vậy?
わたし は さくらだいがく の がくせい です|Tôi là sinh viên trường ĐH Sakura.
`,
};
